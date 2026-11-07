package de.leaced.hubcompanion

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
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
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.TimeUnit

/**
 * Prüft im Hintergrund (ca. alle 30 Minuten, nur mit Internet) den Fahrplan und meldet
 * Änderungen an Favoriten bzw. neue Fahrplan-Versionen.
 *
 * Vergleichsbasis ist derselbe "Watch State", den die App-Oberfläche schreibt
 * (src/lib/notify/watch.ts). Der Fingerabdruck muss mit src/lib/notify/diff.ts
 * übereinstimmen: "<date>|<Dauer in Minuten>|<Raum>|<Titel>".
 */
class ScheduleWatchWorker(context: Context, params: WorkerParameters) : Worker(context, params) {

  companion object {
    const val PREFS = "hub_watch"
    const val KEY_STATE = "state"
    private const val WORK_NAME = "schedule-watch"
    private const val CHANNEL_ID = "changes"

    fun prefs(ctx: Context): SharedPreferences = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    fun enqueue(ctx: Context) {
      val request = PeriodicWorkRequestBuilder<ScheduleWatchWorker>(30, TimeUnit.MINUTES)
        .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
        .build()
      WorkManager.getInstance(ctx).enqueueUniquePeriodicWork(WORK_NAME, ExistingPeriodicWorkPolicy.KEEP, request)
    }

    fun durationMinutes(v: String): Int {
      val m = Regex("^(\\d+):(\\d{2})(?::\\d{2})?$").find(v) ?: return 0
      return m.groupValues[1].toInt() * 60 + m.groupValues[2].toInt()
    }
  }

  private data class Ev(val guid: String, val date: String, val minutes: Int, val room: String, val title: String) {
    val fp get() = "$date|$minutes|$room|$title"
  }

  override fun doWork(): Result {
    val prefs = prefs(applicationContext)
    val raw = prefs.getString(KEY_STATE, null) ?: return Result.success()
    val state = try { JSONObject(raw) } catch (e: Exception) { return Result.success() }
    val notifyFav = state.optBoolean("notifyFavoriteChanges", false)
    val notifyVersion = state.optBoolean("notifyScheduleChanges", false)
    if (!notifyFav && !notifyVersion) return Result.success()
    val de = state.optString("lang", "de") == "de"

    // Fahrplan holen (ETag → bei unverändertem Stand kaum Datenverkehr)
    val urls = state.optJSONArray("scheduleUrls") ?: return Result.success()
    val lastUrl = state.optString("url", "")
    val etag = state.optString("etag", "")
    var body: String? = null
    var usedUrl = ""
    var newEtag: String? = null
    for (i in 0 until urls.length()) {
      val url = urls.optString(i)
      // Nur Hub-/CCC-Server (gleiche Regel wie in der App: https und *.ccc.de)
      val host = try { URL(url).host } catch (e: Exception) { "" }
      if (!url.startsWith("https://") || !(host == "ccc.de" || host.endsWith(".ccc.de"))) continue
      try {
        val conn = URL(url).openConnection() as HttpURLConnection
        conn.connectTimeout = 15_000
        conn.readTimeout = 60_000
        conn.setRequestProperty("Accept", "application/json")
        if (etag.isNotEmpty() && etag != "null" && url == lastUrl) conn.setRequestProperty("If-None-Match", etag)
        val code = conn.responseCode
        if (code == 304) { conn.disconnect(); return Result.success() }
        if (code == 200) {
          body = conn.inputStream.bufferedReader().use { it.readText() }
          newEtag = conn.getHeaderField("ETag")
          usedUrl = url
          conn.disconnect()
          break
        }
        conn.disconnect()
      } catch (e: Exception) {
        // nächste URL probieren
      }
    }
    if (body == null) return Result.retry()

    // Einträge einlesen
    val events = HashMap<String, Ev>()
    var version = ""
    try {
      val schedule = JSONObject(body).getJSONObject("schedule")
      version = schedule.optString("version", "")
      val conference = schedule.optJSONObject("conference")
      val days = conference?.optJSONArray("days") ?: schedule.optJSONArray("days")
      if (days != null) {
        for (d in 0 until days.length()) {
          val rooms = days.optJSONObject(d)?.optJSONObject("rooms") ?: continue
          val names = rooms.keys()
          while (names.hasNext()) {
            val roomName = names.next()
            val list = rooms.optJSONArray(roomName) ?: continue
            for (j in 0 until list.length()) {
              val e = list.optJSONObject(j) ?: continue
              val guid = e.optString("guid", "")
              if (guid.isEmpty() || events.containsKey(guid)) continue
              val room = e.optString("room", "").ifEmpty { roomName }
              events[guid] = Ev(guid, e.optString("date", ""), durationMinutes(e.optString("duration", "")), room, e.optString("title", "?"))
            }
          }
        }
      }
    } catch (e: Exception) {
      return Result.success()
    }

    // Vergleichen
    val fps = state.optJSONObject("fps") ?: JSONObject()
    val newFps = JSONObject()
    val messages = ArrayList<Pair<String, String>>() // guid → Text
    val keys = fps.keys()
    while (keys.hasNext()) {
      val guid = keys.next()
      val old = fps.optString(guid)
      val parts = old.split("|")
      val oldTitle = if (parts.size >= 4) parts.subList(3, parts.size).joinToString("|") else old
      val ev = events[guid]
      if (ev == null) {
        messages.add(guid to ((if (de) "Entfällt: " else "Cancelled: ") + oldTitle))
        continue
      }
      newFps.put(guid, ev.fp)
      if (ev.fp != old && parts.size >= 4) {
        val what = ArrayList<String>()
        if (ev.date != parts[0] || ev.minutes.toString() != parts[1]) what.add(if (de) "neue Zeit" else "new time")
        if (ev.room != parts[2]) what.add((if (de) "neuer Raum: " else "new room: ") + ev.room)
        if (ev.title != oldTitle) what.add(if (de) "Titel geändert" else "title changed")
        messages.add(guid to ((if (de) "Geändert: " else "Changed: ") + ev.title + " – " + what.joinToString(", ")))
      }
    }

    if (notifyFav) for ((guid, text) in messages) notify(("chg:$guid").hashCode() and 0x7fffffff, if (de) "Fahrplanänderung" else "Schedule change", text)
    val oldVersion = state.optString("version", "")
    if (notifyVersion && oldVersion.isNotEmpty() && version.isNotEmpty() && version != oldVersion) {
      notify(("version:" + state.optString("eventId")).hashCode() and 0x7fffffff,
        if (de) "Fahrplan aktualisiert" else "Schedule updated",
        (if (de) "Neue Version: " else "New version: ") + version)
    }

    // Neue Basis speichern (gleiches Format wie watch.ts)
    state.put("version", version)
    state.put("fps", newFps)
    state.put("url", usedUrl)
    if (newEtag != null) state.put("etag", newEtag) else state.remove("etag")
    prefs.edit().putString(KEY_STATE, state.toString()).apply()
    return Result.success()
  }

  private fun notify(id: Int, title: String, text: String) {
    val ctx = applicationContext
    if (Build.VERSION.SDK_INT >= 33 &&
      ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
    if (Build.VERSION.SDK_INT >= 26) {
      val nm = ctx.getSystemService(NotificationManager::class.java)
      if (nm.getNotificationChannel(CHANNEL_ID) == null) {
        nm.createNotificationChannel(NotificationChannel(CHANNEL_ID, "Fahrplanänderungen / Schedule changes", NotificationManager.IMPORTANCE_DEFAULT))
      }
    }
    val launch = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)
    val pending = launch?.let {
      android.app.PendingIntent.getActivity(ctx, 0, it, android.app.PendingIntent.FLAG_IMMUTABLE or android.app.PendingIntent.FLAG_UPDATE_CURRENT)
    }
    val n = NotificationCompat.Builder(ctx, CHANNEL_ID)
      .setSmallIcon(android.R.drawable.ic_popup_reminder)
      .setContentTitle(title)
      .setContentText(text)
      .setStyle(NotificationCompat.BigTextStyle().bigText(text))
      .setAutoCancel(true)
      .apply { if (pending != null) setContentIntent(pending) }
      .build()
    try {
      NotificationManagerCompat.from(ctx).notify(id, n)
    } catch (e: SecurityException) {
      // Berechtigung entzogen
    }
  }
}
