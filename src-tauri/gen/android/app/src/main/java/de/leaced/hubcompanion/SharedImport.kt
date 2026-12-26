package de.leaced.hubcompanion

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import java.io.ByteArrayOutputStream

/**
 * Von einer anderen App geteilte Favoriten („Teilen“ → Hub Companion, z. B. aus EventFahrplan).
 *
 * Jede App kann hier etwas hineingeben. Deshalb: nur Text, höchstens MAX_BYTES, und die
 * Oberfläche (src/modules/import) zeigt ihn nur als Vorschau – übernommen wird erst nach
 * Bestätigung.
 */
object SharedImport {
  const val ROUTE = "import"
  /** Ereignis für die schon offene Import-Seite */
  const val EVENT = "hub-companion-import"
  private const val MAX_BYTES = 5 * 1024 * 1024

  /** Wartet, bis die Import-Seite danach fragt */
  private var pending = ""

  /**
   * Übernimmt geteilten Inhalt. Gibt zurück, ob der Intent überhaupt einer ist; onReady läuft auf
   * dem UI-Thread, sobald der Inhalt bereitliegt (Dateien werden im Hintergrund gelesen).
   */
  fun receive(activity: Activity, intent: Intent?, onReady: () -> Unit): Boolean {
    if (intent?.action != Intent.ACTION_SEND) return false
    if (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return false
    val text = try { intent.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString() } catch (e: Exception) { null }
    if (!text.isNullOrBlank()) {
      if (text.length > MAX_BYTES) return false
      pending = text
      onReady()
      return true
    }
    val uri = stream(intent) ?: return false
    // Nur Inhalte anderer Apps: file: oder der eigene FileProvider könnten auf private Dateien dieser App zeigen
    if (uri.scheme != "content" || uri.authority.orEmpty().startsWith(activity.packageName)) return false
    Thread {
      val content = read(activity, uri)
      activity.runOnUiThread {
        if (content != null) {
          pending = content
          onReady()
        }
      }
    }.start()
    return true
  }

  fun take(): String {
    val text = pending
    pending = ""
    return text
  }

  private fun stream(intent: Intent): Uri? = try {
    if (Build.VERSION.SDK_INT >= 33) {
      intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
    } else {
      @Suppress("DEPRECATION")
      intent.getParcelableExtra<Uri>(Intent.EXTRA_STREAM)
    }
  } catch (e: Exception) {
    null
  }

  private fun read(activity: Activity, uri: Uri): String? = try {
    activity.contentResolver.openInputStream(uri)?.use { input ->
      val out = ByteArrayOutputStream()
      val buffer = ByteArray(16 * 1024)
      while (true) {
        val n = input.read(buffer)
        if (n < 0) break
        out.write(buffer, 0, n)
        if (out.size() > MAX_BYTES) return null
      }
      out.toString("UTF-8")
    }
  } catch (e: Exception) {
    null
  }
}
