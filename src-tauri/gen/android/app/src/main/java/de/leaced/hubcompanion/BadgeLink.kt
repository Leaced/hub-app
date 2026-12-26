package de.leaced.hubcompanion

import android.content.Context
import android.content.Intent
import android.content.pm.verify.domain.DomainVerificationManager
import android.content.pm.verify.domain.DomainVerificationUserState
import android.os.Build

/**
 * Badge-Codes, die mit einer Kamera-App außerhalb gescannt wurden (Intent-Filter im Manifest:
 * nur die Einlöse-Adressen des Hubs, alle anderen Hub-Seiten bleiben im Browser).
 *
 * Auch jede andere App oder Webseite kann so einen Link öffnen. Deshalb wird hier nur die Adresse
 * weitergereicht; eingelöst wird erst nach Bestätigung (src/modules/badges).
 */
object BadgeLink {
  const val ROUTE = "badges/link"
  private const val HOST = "events.ccc.de"
  private const val MAX_LENGTH = 500

  /** Wartet, bis die Badge-Seite danach fragt */
  private var pending = ""

  /** Gibt zurück, ob der Intent ein Badge-Link ist. Ein Start aus „Letzte Apps“ wiederholt den alten Intent → nichts. */
  fun receive(intent: Intent?): Boolean {
    if (intent?.action != Intent.ACTION_VIEW) return false
    if (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) return false
    val uri = intent.data ?: return false
    val path = uri.path.orEmpty()
    if (uri.scheme != "https" || uri.host != HOST || uri.toString().length > MAX_LENGTH) return false
    if ("/redeem_badge/" !in path && "/manage_badges/redeem/" !in path) return false
    pending = uri.toString()
    return true
  }

  fun take(): String {
    val link = pending
    pending = ""
    return link
  }

  /**
   * Öffnet Android solche Links in der App? "on"/"off"; "ask" = Android fragt selbst nach (vor
   * Android 12). Ab Android 12 muss man es einmal einschalten, weil der CCC die App nicht auf
   * events.ccc.de bestätigt (assetlinks.json).
   */
  fun state(ctx: Context): String {
    if (Build.VERSION.SDK_INT < 31) return "ask"
    return try {
      val state = ctx.getSystemService(DomainVerificationManager::class.java).getDomainVerificationUserState(ctx.packageName)
      val host = state?.hostToStateMap?.get(HOST) ?: DomainVerificationUserState.DOMAIN_STATE_NONE
      if (state?.isLinkHandlingAllowed == true && host != DomainVerificationUserState.DOMAIN_STATE_NONE) "on" else "off"
    } catch (e: Exception) {
      "ask"
    }
  }
}
