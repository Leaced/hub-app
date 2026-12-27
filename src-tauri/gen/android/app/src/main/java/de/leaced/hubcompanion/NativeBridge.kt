package de.leaced.hubcompanion

import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.webkit.WebView
import androidx.core.view.WindowCompat
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import org.json.JSONObject

/**
 * Nachrichtenkanal zwischen App-Oberfläche und Android (window.hubCompanionNative).
 *
 * Anders als eine JavascriptInterface wird er NUR in Seiten der App selbst eingefügt
 * (Ursprung http(s)://tauri.localhost) – Hub-Webseiten in derselben Webansicht sehen ihn
 * nicht. Deshalb dürfen hierüber auch der API-Token für die Hintergrundprüfung und die
 * Vergleichsbasis laufen.
 *
 * Protokoll (JSON-Strings): {id, cmd, key?, value?, minutes?} → Antwort {id, ok, value?, error?}
 *   get/set key ∈ {watch, messages, snapshot}: gespeicherter Zustand (siehe ScheduleWatchWorker)
 *     („messages“ enthält den Token und liegt verschlüsselt, siehe Vault)
 *   vaultGet/vaultSet value: API-Tokens je Veranstaltung (JSON), verschlüsselt
 *   interval minutes: Hintergrundprüfung alle N Minuten (0 = aus)
 *   runNow: Hintergrundprüfung sofort einmal ausführen
 *   exactAlarmSettings: Systemeinstellung "Wecker & Erinnerungen" öffnen (Android 12+)
 *   notificationSettings: Benachrichtigungs-Einstellungen der App öffnen
 *   notify key, title, body, channel, route: sofort melden (route = Seite beim Antippen)
 *   takeRoute: Seite, die über eine Benachrichtigung geöffnet werden soll (einmalig)
 *   takeImport: von einer anderen App geteilte Favoriten abholen (einmalig, siehe SharedImport)
 *   takeBadge: Adresse eines außerhalb gescannten Badge-Codes abholen (einmalig, siehe BadgeLink)
 *   openByDefaultSettings: Systemseite „Standardmäßig öffnen“ der App (Android 12+)
 *   openC3nav url: Ort in der c3nav-App öffnen → true, false = App fehlt oder kennt die Adresse nicht
 *   bars light: helles Design → dunkle Symbole in Status- und Navigationsleiste
 *   share title, text: Teilen-Menü von Android öffnen
 *   takeCrash: gespeicherten Absturzbericht abholen und löschen (siehe CrashReporter)
 */
object NativeBridge {
  private val KEYS = mapOf(
    "watch" to ScheduleWatchWorker.KEY_STATE,
    "messages" to ScheduleWatchWorker.KEY_MESSAGES,
    "snapshot" to ScheduleWatchWorker.KEY_SNAPSHOT,
  )
  private val ORIGINS = setOf("http://tauri.localhost", "https://tauri.localhost")

  fun install(activity: Activity, webView: WebView) {
    if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return
    WebViewCompat.addWebMessageListener(webView, "hubCompanionNative", ORIGINS) { _, message, _, isMainFrame, reply ->
      if (!isMainFrame) return@addWebMessageListener
      val raw = message.data ?: return@addWebMessageListener
      val res = JSONObject()
      try {
        val req = JSONObject(raw)
        res.put("id", req.optInt("id"))
        if (req.getString("cmd") == "bars") bars(activity, req.optBoolean("light")) else handle(activity.applicationContext, req, res)
        res.put("ok", true)
      } catch (e: Exception) {
        res.put("ok", false)
        res.put("error", e.message ?: e.javaClass.simpleName)
      }
      reply.postMessage(res.toString())
    }
  }

  /** Symbole der Systemleisten passend zum Design der App, nicht zu dem des Systems */
  private fun bars(activity: Activity, light: Boolean) {
    WindowCompat.getInsetsController(activity.window, activity.window.decorView).apply {
      isAppearanceLightStatusBars = light
      isAppearanceLightNavigationBars = light
    }
  }

  private fun openC3nav(ctx: Context, url: String): Boolean {
    val uri = Uri.parse(url)
    val host = uri.host ?: return false
    if (uri.scheme != "https" || !host.endsWith(".c3nav.de")) return false
    return try {
      ctx.startActivity(
        Intent(Intent.ACTION_VIEW, uri)
          .addCategory(Intent.CATEGORY_BROWSABLE)
          .setPackage("de.c3nav.droid")
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      )
      true
    } catch (e: ActivityNotFoundException) {
      false
    }
  }

  private fun share(ctx: Context, title: String, text: String) {
    val send = Intent(Intent.ACTION_SEND)
      .setType("text/plain")
      .putExtra(Intent.EXTRA_SUBJECT, title)
      .putExtra(Intent.EXTRA_TEXT, text)
    ctx.startActivity(
      Intent.createChooser(send, null)
        // Die App nimmt selbst geteilten Text an (Favoriten-Import) – hier ergäbe sie keinen Sinn
        .putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS, arrayOf(ComponentName(ctx, MainActivity::class.java)))
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    )
  }

  private fun handle(ctx: Context, req: JSONObject, res: JSONObject) {
    val prefs = ScheduleWatchWorker.prefs(ctx)
    when (req.getString("cmd")) {
      "get" -> {
        val key = KEYS[req.getString("key")] ?: throw IllegalArgumentException("unbekannter Schlüssel")
        res.put("value", if (key == ScheduleWatchWorker.KEY_MESSAGES) Vault.get(prefs, key) else prefs.getString(key, "") ?: "")
      }
      "set" -> {
        val key = KEYS[req.getString("key")] ?: throw IllegalArgumentException("unbekannter Schlüssel")
        val value = req.optString("value", "")
        if (value.length > 1_000_000) throw IllegalArgumentException("zu groß")
        if (key == ScheduleWatchWorker.KEY_MESSAGES) Vault.put(prefs, key, value) else prefs.edit().putString(key, value).apply()
      }
      "vaultGet" -> res.put("value", Vault.get(prefs, Vault.KEY_TOKENS))
      "vaultSet" -> {
        val value = req.optString("value", "")
        if (value.length > 100_000) throw IllegalArgumentException("zu groß")
        Vault.put(prefs, Vault.KEY_TOKENS, value)
        if (Vault.get(prefs, Vault.KEY_TOKENS) != value) throw IllegalStateException("nicht lesbar gespeichert")
      }
      "interval" -> {
        val minutes = req.optInt("minutes", 30)
        prefs.edit().putInt(ScheduleWatchWorker.KEY_INTERVAL, minutes).apply()
        ScheduleWatchWorker.enqueue(ctx, replace = true)
      }
      "runNow" -> ScheduleWatchWorker.runOnce(ctx)
      "notify" -> ScheduleWatchWorker.notify(
        ctx, req.getString("key"), req.getString("channel"), req.getString("title"), req.optString("body"), req.optString("route"),
      )
      "takeRoute" -> res.put("value", NotificationRoute.take())
      "takeImport" -> res.put("value", SharedImport.take())
      "takeBadge" -> res.put("value", BadgeLink.take())
      "openByDefaultSettings" -> {
        val action = if (Build.VERSION.SDK_INT >= 31) Settings.ACTION_APP_OPEN_BY_DEFAULT_SETTINGS else Settings.ACTION_APPLICATION_DETAILS_SETTINGS
        ctx.startActivity(Intent(action, Uri.parse("package:" + ctx.packageName)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
      "openC3nav" -> res.put("value", openC3nav(ctx, req.getString("url")))
      "share" -> share(ctx, req.getString("title"), req.getString("text"))
      "takeCrash" -> res.put("value", CrashReporter.take(ctx))
      "exactAlarmSettings" -> {
        if (Build.VERSION.SDK_INT >= 31) {
          ctx.startActivity(
            Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + ctx.packageName))
              .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          )
        }
      }
      "notificationSettings" -> {
        val intent = if (Build.VERSION.SDK_INT >= 26) {
          Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, ctx.packageName)
        } else {
          Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + ctx.packageName))
        }
        ctx.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
      "status" -> {
        val st = JSONObject()
        st.put("badgeLinks", BadgeLink.state(ctx))
        st.put("intervalMinutes", prefs.getInt(ScheduleWatchWorker.KEY_INTERVAL, 30))
        st.put("lastRun", prefs.getLong(ScheduleWatchWorker.KEY_LAST_RUN, 0))
        st.put("lastResult", prefs.getString(ScheduleWatchWorker.KEY_LAST_RESULT, "") ?: "")
        if (Build.VERSION.SDK_INT >= 31) {
          val am = ctx.getSystemService(android.app.AlarmManager::class.java)
          st.put("exactAlarms", am.canScheduleExactAlarms())
        } else {
          st.put("exactAlarms", true)
        }
        res.put("value", st.toString())
      }
      else -> throw IllegalArgumentException("unbekannter Befehl")
    }
  }
}
