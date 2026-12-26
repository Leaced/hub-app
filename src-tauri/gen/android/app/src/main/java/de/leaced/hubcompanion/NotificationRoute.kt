package de.leaced.hubcompanion

import android.content.Intent

/**
 * Seite der App, die beim Antippen einer Benachrichtigung aufgeht.
 *
 * MainActivity ist (als Startseite) für andere Apps aufrufbar. Deshalb gelten nur die Seiten
 * dieser Liste – sonst könnte eine fremde App beliebige Routen öffnen, z. B. die Übergabe
 * eines Tokens. Gleiche Liste: NotifyRoute in src/lib/notify/notify.ts.
 */
object NotificationRoute {
  const val EXTRA = "hub_companion_route"
  const val CHANGES = "schedule/changes"
  const val CHANGES_FAVORITES = "schedule/changes/favorites"
  const val MESSAGES = "messages"
  private val ALLOWED = setOf(CHANGES, CHANGES_FAVORITES, MESSAGES)

  /** Wartet, bis die Oberfläche gestartet ist und danach fragt (Kaltstart). */
  @Volatile private var pending = ""

  /** Seite aus dem Intent oder null. Ein Start aus „Letzte Apps“ wiederholt den alten Intent → nichts. */
  fun from(intent: Intent?): String? {
    if (intent == null || intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return null
    return try { intent.getStringExtra(EXTRA) } catch (e: Exception) { null }?.takeIf { it in ALLOWED }
  }

  fun remember(route: String) {
    pending = route
  }

  fun take(): String {
    val route = pending
    pending = ""
    return route
  }
}
