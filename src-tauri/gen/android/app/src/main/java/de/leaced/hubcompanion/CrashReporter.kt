package de.leaced.hubcompanion

import android.content.Context
import android.os.Build
import java.io.PrintWriter
import java.io.StringWriter

/**
 * Absturzberichte aus Kotlin/Java: Ein Handler für nicht abgefangene Ausnahmen speichert
 * Meldung und Stacktrace in eigenen SharedPreferences, bevor Android die App beendet.
 * Die Oberfläche holt den Bericht beim nächsten Start über NativeBridge (cmd "takeCrash")
 * ab und zeigt ihn an. Es wird nichts automatisch verschickt.
 */
object CrashReporter {
  private const val PREFS = "hub_crash"
  private const val KEY = "report"
  private const val MAX_LEN = 32 * 1024

  @Volatile private var installed = false

  fun install(context: Context) {
    if (installed) return
    installed = true
    val app = context.applicationContext
    val previous = Thread.getDefaultUncaughtExceptionHandler()
    Thread.setDefaultUncaughtExceptionHandler { thread, error ->
      try {
        val trace = StringWriter().also { error.printStackTrace(PrintWriter(it)) }.toString()
        val text = buildString {
          append("time=").append(System.currentTimeMillis() / 1000).append('\n')
          append("thread=").append(thread.name).append('\n')
          append("android=").append(Build.VERSION.SDK_INT).append('\n')
          append(trace)
        }.take(MAX_LEN)
        // commit() statt apply(): Der Prozess endet gleich danach.
        app.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, text).commit()
      } catch (_: Throwable) {
        // Beim Absturz nichts weiter riskieren
      }
      previous?.uncaughtException(thread, error)
    }
  }

  /** Gespeicherten Bericht abholen und löschen ("" = keiner). */
  fun take(context: Context): String {
    val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
    val text = prefs.getString(KEY, "") ?: ""
    if (text.isNotEmpty()) prefs.edit().remove(KEY).apply()
    return text
  }
}
