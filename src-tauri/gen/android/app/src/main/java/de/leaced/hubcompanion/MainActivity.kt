package de.leaced.hubcompanion

import android.app.Activity
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    // Barrierefreiheit: Die Android-WebView übernimmt die System-Schriftgröße nicht
    // von selbst. Wir stellen sie der Oberfläche als window.HubCompanionSystem bereit;
    // App und eingefügtes Skript auf Hub-Seiten skalieren damit die Schrift (rem).
    // Gibt nur eine Zahl zurück – unbedenklich, auch wenn Hub-Seiten sie lesen.
    webView.addJavascriptInterface(SystemSettingsBridge(this), "HubCompanionSystem")
  }
}

class SystemSettingsBridge(private val activity: Activity) {
  /** Schriftgrößen-Faktor aus den Android-Einstellungen (1.0 = Standard). */
  @JavascriptInterface
  fun fontScale(): Float = activity.resources.configuration.fontScale
}
