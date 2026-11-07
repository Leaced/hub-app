package de.leaced.hubcompanion

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.SharedPreferences
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

/**
 * Hintergrundprüfung (WorkManager, nur mit Internet, Intervall einstellbar):
 *
 *  1. Fahrplan (schedule.json): Änderungen an Favoriten, neue Fahrplan-Version
 *  2. Hub-Events (/events/?id=…): Änderungen an favorisierten Self-organized Sessions und
 *     anderen Events, die nur im Hub stehen
 *  3. Nachrichten (/messages/): neue ungelesene Nachrichten (braucht Token mit Scope "messages")
 *
 * Vergleichsbasis und Einstellungen schreibt die App-Oberfläche über NativeBridge in dieselben
 * SharedPreferences (src/lib/notify/watch.ts). Fingerabdrücke müssen mit src/lib/notify/diff.ts
 * übereinstimmen:
 *   schedule.json: "<date>|<Dauer in Minuten>|<Raum>|<Titel>"
 *   Hub-Event:     "<schedule_start>|<schedule_end>|<room_id oder location>|<name>"
 */
class ScheduleWatchWorker(context: Context, params: WorkerParameters) : Worker(context, params) {

  companion object {
    const val PREFS = "hub_watch"
    const val KEY_STATE = "state"
    const val KEY_MESSAGES = "messages"
    const val KEY_INTERVAL = "interval_minutes"
    const val KEY_LAST_RUN = "last_run"
    const val KEY_LAST_RESULT = "last_result"
    private const val WORK_NAME = "schedule-watch"
    private const val CHANNEL_CHANGES = "changes"
    private const val CHANNEL_MESSAGES = "messages"

    fun prefs(ctx: Context): SharedPreferences = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    private fun constraints() = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()

    /** Plant die regelmäßige Prüfung ein (Intervall aus den Einstellungen, 0 = aus). */
    fun enqueue(ctx: Context, replace: Boolean) {
      val wm = WorkManager.getInstance(ctx)
      val minutes = prefs(ctx).getInt(KEY_INTERVAL, 30)
      if (minutes <= 0) {
        wm.cancelUniqueWork(WORK_NAME)
        return
      }
      val request = PeriodicWorkRequestBuilder<ScheduleWatchWorker>(maxOf(15, minutes).toLong(), TimeUnit.MINUTES)
        .setConstraints(constraints())
        .build()
      val policy = if (replace) ExistingPeriodicWorkPolicy.UPDATE else ExistingPeriodicWorkPolicy.KEEP
      wm.enqueueUniquePeriodicWork(WORK_NAME, policy, request)
    }

    fun runOnce(ctx: Context) {
      WorkManager.getInstance(ctx).enqueue(OneTimeWorkRequestBuilder<ScheduleWatchWorker>().setConstraints(constraints()).build())
    }

    fun durationMinutes(v: String): Int {
      val m = Regex("^(\\d+):(\\d{2})(?::\\d{2})?$").find(v) ?: return 0
      return m.groupValues[1].toInt() * 60 + m.groupValues[2].toInt()
    }

    /** Nur https und *.ccc.de – gleiche Regel wie in der App. */
    fun allowedUrl(url: String): Boolean {
      if (!url.startsWith("https://")) return false
      val host = try { URL(url).host } catch (e: Exception) { return false }
      return host == "ccc.de" || host.endsWith(".ccc.de")
    }

    /** JSON-Feld als Text; null/fehlend → "" (optString liefert sonst "null"). */
    fun str(o: JSONObject?, key: String): String = if (o == null || !o.has(key) || o.isNull(key)) "" else o.optString(key, "")
  }

  private class Response(val code: Int, val body: String?, val etag: String?)

  private fun get(url: String, headers: Map<String, String> = emptyMap()): Response? {
    if (!allowedUrl(url)) return null
    return try {
      val conn = URL(url).openConnection() as HttpURLConnection
      conn.connectTimeout = 15_000
      conn.readTimeout = 60_000
      conn.setRequestProperty("Accept", "application/json")
      for ((k, v) in headers) conn.setRequestProperty(k, v)
      val code = conn.responseCode
      val body = if (code == 200) conn.inputStream.bufferedReader().use { it.readText() } else null
      val etag = conn.getHeaderField("ETag")
      conn.disconnect()
      Response(code, body, etag)
    } catch (e: Exception) {
      null
    }
  }

  override fun doWork(): Result {
    CrashReporter.install(applicationContext)
    val prefs = prefs(applicationContext)
    val results = ArrayList<String>()
    var retry = false

    val rawState = prefs.getString(KEY_STATE, null)
    val state = try { if (rawState.isNullOrEmpty()) null else JSONObject(rawState) } catch (e: Exception) { null }
    if (state != null) {
      val de = state.optString("lang", "de") == "de"
      when (checkSchedule(state, de)) {
        null -> retry = true
        else -> results.add("schedule")
      }
      if (checkHubEvents(state, de)) results.add("events")
      prefs.edit().putString(KEY_STATE, state.toString()).apply()
    }

    val rawMsg = prefs.getString(KEY_MESSAGES, null)
    val msgState = try { if (rawMsg.isNullOrEmpty()) null else JSONObject(rawMsg) } catch (e: Exception) { null }
    if (msgState != null && checkMessages(msgState)) {
      results.add("messages")
      prefs.edit().putString(KEY_MESSAGES, msgState.toString()).apply()
    }

    prefs.edit()
      .putLong(KEY_LAST_RUN, System.currentTimeMillis())
      .putString(KEY_LAST_RESULT, results.joinToString(","))
      .apply()
    return if (retry && results.isEmpty()) Result.retry() else Result.success()
  }

  // --- 1. schedule.json ------------------------------------------------------------

  private data class Ev(val date: String, val minutes: Int, val room: String, val title: String) {
    val fp: String get() = "$date|$minutes|$room|$title"
  }

  /** null = Netzfehler, true = geprüft */
  private fun checkSchedule(state: JSONObject, de: Boolean): Boolean? {
    val notifyFav = state.optBoolean("notifyFavoriteChanges", false)
    val notifyVersion = state.optBoolean("notifyScheduleChanges", false)
    if (!notifyFav && !notifyVersion) return true
    val urls = state.optJSONArray("scheduleUrls") ?: return true
    val lastUrl = str(state, "url")
    val etag = str(state, "etag")

    var res: Response? = null
    var usedUrl = ""
    for (i in 0 until urls.length()) {
      val url = urls.optString(i)
      val headers = if (etag.isNotEmpty() && url == lastUrl) mapOf("If-None-Match" to etag) else emptyMap()
      val r = get(url, headers) ?: continue
      if (r.code == 304) return true
      if (r.code == 200 && r.body != null) {
        res = r
        usedUrl = url
        break
      }
    }
    val response = res ?: return null
    val body = response.body ?: return null

    val events = HashMap<String, Ev>()
    var version = ""
    try {
      val schedule = JSONObject(body).getJSONObject("schedule")
      version = str(schedule, "version")
      val days = schedule.optJSONObject("conference")?.optJSONArray("days") ?: schedule.optJSONArray("days")
      if (days != null) {
        for (d in 0 until days.length()) {
          val rooms = days.optJSONObject(d)?.optJSONObject("rooms") ?: continue
          val names = rooms.keys()
          while (names.hasNext()) {
            val roomName = names.next()
            val list = rooms.optJSONArray(roomName) ?: continue
            for (j in 0 until list.length()) {
              val e = list.optJSONObject(j) ?: continue
              val guid = str(e, "guid")
              if (guid.isEmpty() || events.containsKey(guid)) continue
              events[guid] = Ev(str(e, "date"), durationMinutes(str(e, "duration")), str(e, "room").ifEmpty { roomName }, str(e, "title").ifEmpty { "?" })
            }
          }
        }
      }
    } catch (e: Exception) {
      return true
    }

    val fps = state.optJSONObject("fps") ?: JSONObject()
    val newFps = JSONObject()
    val keys = fps.keys()
    while (keys.hasNext()) {
      val guid = keys.next()
      val old = fps.optString(guid)
      val p = old.split("|")
      val oldTitle = if (p.size >= 4) p.subList(3, p.size).joinToString("|") else old
      val ev = events[guid]
      if (ev == null) {
        if (notifyFav) notify("chg:$guid", CHANNEL_CHANGES, if (de) "Fahrplanänderung" else "Schedule change", (if (de) "Entfällt: " else "Cancelled: ") + oldTitle)
        continue
      }
      newFps.put(guid, ev.fp)
      if (notifyFav && ev.fp != old && p.size >= 4) {
        val what = ArrayList<String>()
        if (ev.date != p[0] || ev.minutes.toString() != p[1]) what.add(if (de) "neue Zeit" else "new time")
        if (ev.room != p[2]) what.add((if (de) "neuer Raum: " else "new room: ") + ev.room)
        if (ev.title != oldTitle) what.add(if (de) "Titel geändert" else "title changed")
        notify("chg:$guid", CHANNEL_CHANGES, if (de) "Fahrplanänderung" else "Schedule change",
          (if (de) "Geändert: " else "Changed: ") + ev.title + " – " + what.joinToString(", "))
      }
    }

    val oldVersion = str(state, "version")
    if (notifyVersion && oldVersion.isNotEmpty() && version.isNotEmpty() && version != oldVersion) {
      notify("version:" + str(state, "eventId"), CHANNEL_CHANGES,
        if (de) "Fahrplan aktualisiert" else "Schedule updated", (if (de) "Neue Version: " else "New version: ") + version)
    }

    state.put("version", version)
    state.put("fps", newFps)
    state.put("url", usedUrl)
    val newEtag = response.etag
    if (newEtag != null) state.put("etag", newEtag) else state.remove("etag")
    return true
  }

  // --- 2. Hub-Events (z. B. Self-organized Sessions) -----------------------------------

  private fun checkHubEvents(state: JSONObject, de: Boolean): Boolean {
    if (!state.optBoolean("notifyFavoriteChanges", false)) return false
    val apiV2 = str(state, "apiV2")
    val hubFps = state.optJSONObject("hubFps") ?: return false
    if (apiV2.isEmpty() || hubFps.length() == 0) return false

    val ids = ArrayList<String>()
    hubFps.keys().forEach { ids.add(it) }
    val current = HashMap<String, Pair<String, String>>() // id → (fp, name)
    // in Blöcken abfragen, damit die URL nicht zu lang wird
    for (chunk in ids.chunked(40)) {
      val q = chunk.joinToString("&") { "id=" + URLEncoder.encode(it, "UTF-8") }
      val r = get("$apiV2/events/?$q&pageSize=100") ?: return false
      if (r.code != 200 || r.body == null) return false
      val data: JSONArray = try { JSONObject(r.body).optJSONArray("data") ?: JSONArray() } catch (e: Exception) { return false }
      for (i in 0 until data.length()) {
        val e = data.optJSONObject(i) ?: continue
        val room = str(e, "room_id").ifEmpty { str(e, "location") }
        val fp = str(e, "schedule_start") + "|" + str(e, "schedule_end") + "|" + room + "|" + str(e, "name")
        current[str(e, "id")] = fp to str(e, "name")
      }
    }

    val next = JSONObject()
    for (id in ids) {
      val old = hubFps.optString(id)
      val p = old.split("|")
      val oldTitle = if (p.size >= 4) p.subList(3, p.size).joinToString("|") else old
      val cur = current[id]
      if (cur == null) {
        notify("chg:$id", CHANNEL_CHANGES, if (de) "Änderung" else "Change", (if (de) "Entfällt: " else "Cancelled: ") + oldTitle)
        continue
      }
      next.put(id, cur.first)
      if (cur.first != old && p.size >= 4) {
        val n = cur.first.split("|")
        val what = ArrayList<String>()
        if (n[0] != p[0] || n[1] != p[1]) what.add(if (de) "neue Zeit" else "new time")
        if (n[2] != p[2]) what.add(if (de) "neuer Ort" else "new location")
        if (cur.second != oldTitle) what.add(if (de) "Titel geändert" else "title changed")
        notify("chg:$id", CHANNEL_CHANGES, if (de) "Änderung" else "Change",
          (if (de) "Geändert: " else "Changed: ") + cur.second + " – " + what.joinToString(", "))
      }
    }
    state.put("hubFps", next)
    return true
  }

  // --- 3. Nachrichten -----------------------------------------------------------------

  private fun checkMessages(msg: JSONObject): Boolean {
    if (!msg.optBoolean("enabled", false)) return false
    val token = str(msg, "token")
    val apiV2 = str(msg, "apiV2")
    if (token.isEmpty() || apiV2.isEmpty()) return false
    val de = msg.optString("lang", "de") == "de"

    val r = get("$apiV2/messages/?received=true&read=false&sortBy=timestamp&sortOrder=desc&pageSize=50", mapOf("Authorization" to "Bearer $token"))
      ?: return false
    if (r.code != 200 || r.body == null) return false
    val data = try { JSONObject(r.body).optJSONArray("data") ?: JSONArray() } catch (e: Exception) { return false }

    val seenArr = msg.optJSONArray("seen") ?: JSONArray()
    val seen = HashSet<String>()
    for (i in 0 until seenArr.length()) seen.add(seenArr.optString(i))
    val firstRun = !msg.optBoolean("initialized", false)

    val unreadIds = ArrayList<String>()
    for (i in 0 until data.length()) {
      val m = data.optJSONObject(i) ?: continue
      val id = str(m, "id")
      unreadIds.add(id)
      if (!firstRun && !seen.contains(id)) {
        val from = str(m.optJSONObject("sender"), "username").ifEmpty { "?" }
        notify("msg:$id", CHANNEL_MESSAGES, (if (de) "Neue Nachricht von " else "New message from ") + from, str(m, "subject"))
      }
    }
    // gemerkte IDs: bisherige + aktuelle ungelesene (begrenzt)
    val merged = LinkedHashSet<String>(unreadIds)
    for (i in 0 until seenArr.length()) merged.add(seenArr.optString(i))
    msg.put("seen", JSONArray(merged.take(500)))
    msg.put("initialized", true)
    return true
  }

  // --- Benachrichtigung ---------------------------------------------------------------

  private fun notify(key: String, channel: String, title: String, text: String) {
    val ctx = applicationContext
    if (Build.VERSION.SDK_INT >= 33 &&
      ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
    if (Build.VERSION.SDK_INT >= 26) {
      val nm = ctx.getSystemService(NotificationManager::class.java)
      if (nm.getNotificationChannel(channel) == null) {
        val name = if (channel == CHANNEL_MESSAGES) "Nachrichten / Messages" else "Fahrplanänderungen / Schedule changes"
        nm.createNotificationChannel(NotificationChannel(channel, name, NotificationManager.IMPORTANCE_DEFAULT))
      }
    }
    val launch = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)
    val pending = launch?.let {
      PendingIntent.getActivity(ctx, 0, it, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
    val n = NotificationCompat.Builder(ctx, channel)
      .setSmallIcon(android.R.drawable.ic_popup_reminder)
      .setContentTitle(title)
      .setContentText(text)
      .setStyle(NotificationCompat.BigTextStyle().bigText(text))
      .setAutoCancel(true)
      .apply { if (pending != null) setContentIntent(pending) }
      .build()
    try {
      NotificationManagerCompat.from(ctx).notify(key.hashCode() and 0x7fffffff, n)
    } catch (e: SecurityException) {
      // Berechtigung entzogen
    }
  }
}
