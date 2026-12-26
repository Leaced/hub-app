package de.leaced.hubcompanion

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge

class MainActivity : TauriActivity() {
  private var webView: WebView? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    // Abstürze merken, damit die App sie beim nächsten Start anzeigen kann
    CrashReporter.install(this)
    enableEdgeToEdge()
    // Über eine Benachrichtigung gestartet: Die Oberfläche fragt gleich danach (main.ts)
    if (savedInstanceState == null) NotificationRoute.from(intent)?.let { NotificationRoute.remember(it) }
    super.onCreate(savedInstanceState)
    // Hintergrundprüfung einplanen (prüft selbst, ob sie etwas tun soll).
    ScheduleWatchWorker.enqueue(this, replace = false)
  }

  /** App läuft schon und eine Benachrichtigung wurde angetippt → direkt zur Seite */
  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    val route = NotificationRoute.from(intent) ?: return
    val view = webView
    when {
      view?.url == null -> NotificationRoute.remember(route)
      // route stammt aus einer festen Liste, muss also nicht maskiert werden
      Uri.parse(view.url).host == APP_HOST -> view.evaluateJavascript("location.hash='#/$route'", null)
      // gerade eine Hub-Seite in der Webansicht → zurück zur App
      else -> view.loadUrl("http://$APP_HOST/#/$route")
    }
  }

  /** Anmeldung am Hub sofort sichern – Android beendet Apps im Hintergrund oft ohne Vorwarnung. */
  override fun onPause() {
    super.onPause()
    CookieManager.getInstance().flush()
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    this.webView = webView
    // window.HubCompanionSystem: nur fontScale() (System-Schriftgröße). Diese Schnittstelle
    // sehen auch Hub-Seiten – sie gibt deshalb nichts außer einer Zahl preis.
    webView.addJavascriptInterface(SystemSettingsBridge(this), "HubCompanionSystem")
    // window.hubCompanionNative: Zustand, Token, Hintergrundprüfung – nur für App-Seiten.
    NativeBridge.install(this, webView)
  }

  private companion object {
    /** Adresse der App-Oberfläche in der Webansicht (Tauri, siehe app_origin in lib.rs) */
    const val APP_HOST = "tauri.localhost"
  }
}

class SystemSettingsBridge(private val activity: Activity) {
  /** Schriftgrößen-Faktor aus den Android-Einstellungen (1.0 = Standard). */
  @JavascriptInterface
  fun fontScale(): Float = activity.resources.configuration.fontScale
}
