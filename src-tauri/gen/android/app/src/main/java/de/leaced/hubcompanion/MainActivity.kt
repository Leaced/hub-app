package de.leaced.hubcompanion

import android.app.Activity
import android.content.Context
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    // Hintergrundprüfung des Fahrplans einplanen (prüft selbst, ob sie etwas tun soll).
    ScheduleWatchWorker.enqueue(this)
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    // Schnittstelle für die Weboberfläche als window.HubCompanionSystem:
    //  - fontScale(): System-Schriftgröße (Barrierefreiheit)
    //  - get/setWatchState(): Vergleichsbasis für Fahrplan-Benachrichtigungen, geteilt mit
    //    ScheduleWatchWorker. Enthält nur Fahrplan-IDs und Einstellungen, keine Tokens.
    // Auch Hub-Seiten sehen die Schnittstelle; sie können damit höchstens die eigene
    // Benachrichtigungs-Basis der App verändern, nichts sonst.
    webView.addJavascriptInterface(SystemSettingsBridge(this), "HubCompanionSystem")
  }
}

class SystemSettingsBridge(private val activity: Activity) {
  /** Schriftgrößen-Faktor aus den Android-Einstellungen (1.0 = Standard). */
  @JavascriptInterface
  fun fontScale(): Float = activity.resources.configuration.fontScale

  @JavascriptInterface
  fun getWatchState(): String = ScheduleWatchWorker.prefs(activity).getString(ScheduleWatchWorker.KEY_STATE, "") ?: ""

  @JavascriptInterface
  fun setWatchState(json: String) {
    if (json.length > 512_000) return
    ScheduleWatchWorker.prefs(activity).edit().putString(ScheduleWatchWorker.KEY_STATE, json).apply()
  }
}
