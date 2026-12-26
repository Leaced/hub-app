package de.leaced.hubcompanion

import android.app.Activity
import android.os.Bundle
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    // Abstürze merken, damit die App sie beim nächsten Start anzeigen kann
    CrashReporter.install(this)
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    // Hintergrundprüfung einplanen (prüft selbst, ob sie etwas tun soll).
    ScheduleWatchWorker.enqueue(this, replace = false)
  }

  /** Anmeldung am Hub sofort sichern – Android beendet Apps im Hintergrund oft ohne Vorwarnung. */
  override fun onPause() {
    super.onPause()
    CookieManager.getInstance().flush()
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    // window.HubCompanionSystem: nur fontScale() (System-Schriftgröße). Diese Schnittstelle
    // sehen auch Hub-Seiten – sie gibt deshalb nichts außer einer Zahl preis.
    webView.addJavascriptInterface(SystemSettingsBridge(this), "HubCompanionSystem")
    // window.hubCompanionNative: Zustand, Token, Hintergrundprüfung – nur für App-Seiten.
    NativeBridge.install(this, webView)
  }
}

class SystemSettingsBridge(private val activity: Activity) {
  /** Schriftgrößen-Faktor aus den Android-Einstellungen (1.0 = Standard). */
  @JavascriptInterface
  fun fontScale(): Float = activity.resources.configuration.fontScale
}
