# Hub Companion

Der [Hub](https://events.ccc.de/congress/2026/hub) des Chaos Communication Congress als Android-App:
aufgebaut wie im Hub, angepasst für das Handy, auch ohne Netz brauchbar.

**Inoffiziell, nicht vom CCC.** Freie Software (EUPL 1.2), ohne Werbung, Tracking und Google-Dienste.
[English summary below.](#english)

<p>
  <img src="fdroid/metadata/de.leaced.hubcompanion/de-DE/images/phoneScreenshots/1.png" alt="Fahrplan als Liste" width="200" />
  <img src="fdroid/metadata/de.leaced.hubcompanion/de-DE/images/phoneScreenshots/2.png" alt="Fahrplan als Kalender" width="200" />
  <img src="fdroid/metadata/de.leaced.hubcompanion/de-DE/images/phoneScreenshots/3.png" alt="Seite eines Vortrags mit Live-Übersetzung" width="200" />
  <img src="fdroid/metadata/de.leaced.hubcompanion/de-DE/images/phoneScreenshots/4.png" alt="Badges" width="200" />
</p>

*Die Bilder zeigen erfundene Vorträge und Namen.*

## Installieren

Am einfachsten über F-Droid, dann kommen Updates von selbst. Auf dem Handy
**[diese Seite öffnen](https://leaced.github.io/hub-app/)** und „Repo in F-Droid öffnen“ antippen.
Oder die Adresse in F-Droid unter *Einstellungen → Paketquellen* eintragen:

```
https://leaced.github.io/hub-app/fdroid/repo?fingerprint=9A6100C51613BA53ECE25308B0018B2A82C9681EA17F29C167CA62181FC3E01D
```

Ohne F-Droid: APK von der [Release-Seite](https://github.com/Leaced/hub-app/releases). Nötig sind Android 7
oder neuer und ein Gerät mit 64-Bit-ARM (fast alle seit 2017).

**Vorher eine Testversion benutzt?** Die hatte einen anderen Schlüssel. Einmal deinstallieren und danach neu
anmelden. Die Favoriten liegen im Hub und bleiben erhalten.

## Was die App kann

- **Fahrplan** als Liste und Kalender: alle Vorträge, Self-organized Sessions und Events ohne Raum, mit Suche und
  Filtern (Tag, Raum, Art, Track, Sprache, Aufzeichnung)
- **Live-Übersetzungen** und Gebärdensprache stehen am Vortrag, danach lässt sich filtern
- **Favoriten** aus dem Hub-Konto, auch ohne Netz änderbar. Import aus EventFahrplan über „Teilen“ oder als Datei
- **Benachrichtigungen**: Erinnerung vor Favoriten, Änderungen am Fahrplan, neue Nachrichten, auch bei geschlossener App
- **Assemblies**, **Projekte** und **Räume** mit Links, nächsten Einträgen und c3nav
- **Profile** der Beteiligten mit Rollen, Links und allen Veranstaltungen
- **Badges**: eigene Sammlung, alle Badges nach Kategorie, Einlösen per QR-Code, Link oder Kamera-App
- **Nachrichten** lesen, schreiben und beantworten
- **Wiki** und **Tauschbörsen** zum Lesen
- **Livestreams und Aufzeichnungen**: Link direkt am Vortrag
- **Designs**: 40C3 dunkel und hell, Hub dunkel, hell und mit hohem Kontrast, 39C3. Deutsch und Englisch

Was es noch nicht gibt, weil dem Hub die Schnittstelle fehlt: das eigene Profil bearbeiten, Badges annehmen,
im Wiki oder in den Tauschbörsen schreiben. Die App öffnet dafür die passende Seite im Browser.

## Anmelden

Die App braucht ein Konto im Hub. Beim ersten Start führt sie dich zur Seite „API Tokens“ im Hub.
Dort legst du einen Token an, kopierst ihn und fügst ihn in der App ein. Nötig sind die Berechtigungen `profile`,
`read_private`, `read_favorites` (vorausgewählt) sowie `interact`, `messages` und `write_favorites`.
Fehlt eine, sagt die App es dir. Beim Abmelden widerruft sie den Token.

## Datenschutz und Sicherheit

- Der Token liegt verschlüsselt auf dem Gerät (AES-256-GCM, Schlüssel im Android Keystore). App-Daten landen nicht im Backup.
- Daten holt die App nur von `https://*.ccc.de`, `https://*.c3nav.de` und aus diesem Repo (Liste der Veranstaltungen).
  Bilder auf Wiki-Seiten können auch von anderen Adressen kommen.
- Vor fremden Links fragt die App nach, wie der Hub. Seiten öffnen im Browser, nicht in der App.
- Inhalte aus dem Hub (Wiki, Tauschbörsen) zeigt die App bereinigt, ohne Skripte und Formulare.
- Fehlerberichte bleiben auf dem Gerät, bis du sie selbst verschickst.

## Barrierefreiheit

Schriftgröße bis 200 % (zusätzlich zur Einstellung des Systems), beschriftete Bedienelemente und Fokusführung für
Screenreader und Tastatur, ein Design mit hohem Kontrast, Rücksicht auf „Bewegung reduzieren“.
Etwas klappt nicht? [Bitte melden](https://github.com/Leaced/hub-app/issues).

## Mitmachen

Fehler und Wünsche: [Issues](https://github.com/Leaced/hub-app/issues). Abstürze zeigt die App unter „Fehlerberichte“, von dort
geht es direkt zu einem Issue.

- [Entwickeln](docs/entwickeln.md): Aufbau, neue Seiten, Designs und Veranstaltungen
- [Veröffentlichen](docs/veroeffentlichen.md): neue Version, F-Droid-Repo, Schlüssel
- [Konfiguration](config/README.md): Veranstaltungen und Menüeinträge ohne App-Update

## English

Hub Companion is an unofficial Android app for the Hub of the Chaos Communication Congress. It is not made by the CCC.
It covers the schedule (offline, with self-organized sessions, live translations and sign language), favourites,
notifications, assemblies, projects, profiles, badges, messages, the wiki and exchanges. The app speaks German and English.

Install it through F-Droid: open [this page](https://leaced.github.io/hub-app/) on your phone and add the repo, or download the
APK from the [releases](https://github.com/Leaced/hub-app/releases). You need Android 7 or later, a 64-bit ARM device and a Hub account.
If you used a test build before, uninstall it once, as it was signed with a different key.

Free software, licensed under the [EUPL 1.2](LICENSE).

## Lizenz und Quellen

Copyright © 2026 Leaced und Mitwirkende. Lizenziert unter der [EUPL 1.2](LICENSE) (bis Version 0.2.2: MIT). Es gibt
sie [in 23 Amtssprachen der EU](https://interoperable-europe.ec.europa.eu/collection/eupl/eupl-text-eupl-12), alle gleich gültig.

Die Dateien in [`src/themes/hub/`](src/themes/hub/README.md) stammen aus dem
[Hub-Quellcode](https://git.cccv.de/hub/hub), ebenfalls EUPL 1.2. Für Inhalte Dritter gelten deren Lizenzen:
40C3-Design: mcgraw (CC0). 39C3-Design: Nina Bender und Bernd Volmer. Schriften: Jersey 10 und Oxanium (OFL), Hack (MIT/Bitstream Vera).
QR-Erkennung: jsQR (Apache-2.0). Icons: [Bootstrap Icons](https://icons.getbootstrap.com) (MIT).
