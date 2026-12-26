package de.leaced.hubcompanion

import android.content.SharedPreferences
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.GeneralSecurityException
import java.security.KeyStore
import javax.crypto.AEADBadTagException
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Verschlüsselte Einträge in den SharedPreferences: die API-Tokens und alles, was einen enthält.
 *
 * Der Schlüssel (AES-256-GCM) entsteht im Android Keystore und verlässt ihn nie, auf den meisten
 * Geräten liegt er in eigener Hardware. Eine Kopie der App-Daten (Backup, ausgelesener Speicher)
 * ist ohne dieses Gerät wertlos. Kein Schutz gegen jemanden, der das entsperrte Handy bedient.
 * Bewusst ohne Nachfrage nach PIN oder Finger: Die Hintergrundprüfung braucht den Token auch bei
 * gesperrtem Bildschirm.
 */
object Vault {
  /** Eintrag der App-Oberfläche: Tokens je Veranstaltung als JSON (settings.svelte.ts) */
  const val KEY_TOKENS = "tokens"

  private const val STORE = "AndroidKeyStore"
  private const val ALIAS = "hub-companion"
  private const val PREFIX = "v1:"
  private const val IV_BYTES = 12
  private const val TAG_BITS = 128

  private fun key(): SecretKey {
    val store = KeyStore.getInstance(STORE).apply { load(null) }
    (store.getKey(ALIAS, null) as? SecretKey)?.let { return it }
    val spec = KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
      .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
      .setKeySize(256)
      .build()
    return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, STORE).apply { init(spec) }.generateKey()
  }

  private fun cipher() = Cipher.getInstance("AES/GCM/NoPadding")

  /** Wirft, wenn der Keystore nicht mitspielt – dann ist nichts gespeichert. "" löscht den Eintrag. */
  @Synchronized
  fun put(prefs: SharedPreferences, name: String, value: String) {
    if (value.isEmpty()) {
      prefs.edit().remove(name).commit()
      return
    }
    val c = cipher()
    c.init(Cipher.ENCRYPT_MODE, key())
    // Der Name gehört zur Prüfsumme: Einträge lassen sich nicht gegeneinander austauschen
    c.updateAAD(name.toByteArray())
    val data = c.iv + c.doFinal(value.toByteArray())
    prefs.edit().putString(name, PREFIX + Base64.encodeToString(data, Base64.NO_WRAP)).commit()
  }

  /**
   * "" = nichts da oder nicht mehr lesbar (Schlüssel weg, z. B. Daten von einem anderen Gerät).
   * Wirft bei Störungen des Keystores, die vorübergehen können.
   */
  @Synchronized
  fun get(prefs: SharedPreferences, name: String): String {
    val raw = prefs.getString(name, "") ?: ""
    if (!raw.startsWith(PREFIX)) return raw // von einer Version ohne Verschlüsselung
    return try {
      val data = Base64.decode(raw.substring(PREFIX.length), Base64.NO_WRAP)
      val c = cipher()
      c.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(TAG_BITS, data, 0, IV_BYTES))
      c.updateAAD(name.toByteArray())
      String(c.doFinal(data, IV_BYTES, data.size - IV_BYTES))
    } catch (e: AEADBadTagException) {
      ""
    } catch (e: IllegalArgumentException) {
      ""
    }
  }

  /** Für den Hintergrunddienst: Störung = diesmal ohne */
  fun getOrEmpty(prefs: SharedPreferences, name: String): String =
    try { get(prefs, name) } catch (e: GeneralSecurityException) { "" } catch (e: RuntimeException) { "" }
}
