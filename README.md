# Hub Companion

Inoffizielle App für den [Hub](https://events.ccc.de/congress/2026/hub) des Chaos Communication Congress.
Nicht vom CCC. Läuft auf **Android** und **Linux** (Tauri 2, Svelte 5).

- Aufbau, Menü und Bezeichnungen wie im Hub: Kategorien Konferenz / Besucher / Mein Congress, sechs Kacheln, Logo der Veranstaltung aus `/conference/`
- **Willkommen** mit Logo, Daten, dem Inhalt der Hub-Startseite (bereinigt; Links öffnen
  möglichst die passende App-Seite) und der Meta-Navigation des Hubs (`/metanav/`, mit Grafiken)
- **Wiki** nativ lesbar: Seiten, Seitenliste mit Suche, Sprungmarken, Hinweiskästen; Wiki-Links öffnen in der App.
  Gelesene Seiten bleiben offline verfügbar. Bearbeiten, Verlauf und Seiten nur für Angemeldete öffnen im Hub
  (dafür gibt es keine API – die App liest die öffentlichen Seiten des Hubs)
- **Streams** und **Aufzeichnungen**: Links zu streaming.media.ccc.de und media.ccc.de, am Vortrag und am Raum
  direkt zum passenden Livestream (Zuordnung über die Raum-ID) bzw. zur Aufzeichnung
- **Assemblies** und **Projekte** nativ, mit Favoriten (Hub-Konto)
- **Räume** nativ (`/rooms/`): Typ, Plätze, Aufzeichnung, Beschreibung, nächste Einträge
- **Nachrichten** nativ (`/messages/`): Posteingang/-ausgang, lesen, antworten, löschen, neue DN mit Empfänger-Vorschlägen, Zähler für ungelesene
- **Profile** nativ (`/profiles/`, `/users/`: Pronomen, Links, Rollen, Veranstaltungen) und **Mein Dashboard** (`/auth/me/`; Bearbeiten im Hub)
- **Tauschbörsen** nativ lesbar mit Suche und Filtern; Anlegen im Hub
- **Vortragende** anklickbar: Text, Bild und alle Veranstaltungen der Person, auch offline aus dem Fahrplan
- **Badges**: eigene Sammlung, alle Badges mit Kategorien und Detailseite, **QR-Scanner** zum Einlösen (ohne Google-Dienste, jsQR), Link einfügen (überall)
  Codes aus einer Kamera-App öffnen die App ebenfalls (ab Android 12 einmal unter „Standardmäßig öffnen“ einschalten)
- **Fahrplan** nativ und offline: schedule.json + Events-API (Self-organized Sessions, Events ohne Raum), Filter nach Tag/Raum/Art, Suche, Favoriten, „Jetzt“
- **Einrichtung in drei Schritten** (einfache Sprache): Konto vorhanden oder neu anlegen → „Mit Hub verbinden“
  (der Hub öffnet die Token-Seite, die App füllt sie aus, nach „Erstellen“ übernimmt sie den Schlüssel selbst)
  → bestätigen. Schlüssel von Hand einfügen geht weiterhin. Ohne Konto zeigt das Menü nur „Anmelden“
- **Favoriten** gehören zum Hub-Konto (Hub ist führend, Änderungen offline per Warteschlange)
- **Menü wie im Hub**: Die App liest das Seitenmenü aus der Hub-Startseite (Kategorien, Einträge, Symbole) und
  zeigt genau das; was es nativ gibt, öffnet die App-Seite. Ohne Netz/beim ersten Start: eingebautes Menü,
  gefiltert nach Hub-Funktionen (Wiki, Brett, Tauschbörsen) und Inhalten der API
- **Weitere Veranstaltungen**: Hub-Adresse eingeben (z. B. Easterhegg, Camp) oder nach üblichen Adressen suchen lassen
- **Fehlerberichte**: Abstürze aus Oberfläche, Rust und Android werden gespeichert und angezeigt
  (kopieren oder als GitHub-Issue melden, nichts wird automatisch verschickt)
- **Sprache** folgt dem System (änderbar)
- **Benachrichtigungen**: Erinnerung vor Favoriten, Meldung bei Änderungen an Favoriten und bei neuen Fahrplan-Versionen;
  Android prüft auch bei geschlossener App (WorkManager, Intervall einstellbar): Fahrplan, Änderungen an
  Favoriten inkl. Self-organized Sessions, neue Nachrichten. Eigener Abschnitt „Benachrichtigen“ in den Einstellungen
- **Brett, Tauschbörsen, Bearbeiten**: Hub-Seiten im Browser-Tab des Systems; dort meldet man sich einmal an
- **Designs**: 40C3 dunkel/hell (nach offiziellem Styleguide), Hub dunkel/hell/hoher Kontrast, 39C3
- **Seitenmenü** links wie im Hub: sechs Kacheln (Design, Erstellen, Nachrichten, Veranstaltung, Sprache, Konto), Suche, Abschnitte

## Installieren (Testversion)

Jeder Push auf `main` baut automatisch (GitHub → Actions → letzter Lauf → *Artifacts*):

- `hub-companion-android` → `hub-companion-arm64.apk` (64-bit ARM)

Linux ist vorerst aus (Ziel: Flatpak), ein F-Droid-Repo über GitHub Pages ist geplant –
beides ist im Workflow bereits skizziert.

> Die APK ist mit einem **Entwickler-Schlüssel** aus diesem Repo signiert (`android/dev-release.jks`).
> Für eine öffentliche Veröffentlichung einen eigenen Schlüssel als GitHub-Secret anlegen und diesen
> Schlüssel löschen.

## API-Token

Die Einrichtung legt den Token im Hub selbst an (Skript `src-tauri/core/src/hub_page.js` auf der Token-Seite:
Formular ausfüllen, nach dem Erstellen den einmalig angezeigten Token an die App übergeben; die App zeigt
vor dem Speichern, zu welchem Konto er gehört). Von Hand: pro Veranstaltung ein Token aus dem Hub mit den Scopes
`profile`, `read_private`, `interact`, `read_favorites`, `write_favorites`, `messages`. Ohne Token gibt es nur die
Anmeldeseite (Menüeintrag „Anmelden“), die das Schritt für Schritt erklärt. Abmelden: Einstellungen → Konto.

## Aufbau

```
src/
  main.ts                 Start: Einstellungen laden, Module registrieren
  App.svelte              Rahmen: Navigation + aktive Seite
  lib/
    config/events.ts      Veranstaltungen (URLs, Standard-Design) ← neue Congresse hier
    core/modules.ts       Modul-Typen (native Seite / Hub-Webseite)
    core/router.svelte.ts Hash-Router (#/modul/param)
    core/settings.svelte.ts Einstellungen (Tauri-Store bzw. localStorage)
    core/i18n.ts          t({ de, en })
    api/                  Hub-API v2: client.ts (HTTP), hub.ts (Endpunkte), types.ts
    hub/                  Links öffnen, Badge-Token aus QR-URL lesen
    ui/                   Bausteine: Button, Card, Async, Icon, Nav, …
  modules/
    index.ts              ← Liste aller Seiten
    home/ assemblies/ badges/ settings/
  themes/
    base.css              Design-Tokens (CSS-Variablen) + Grundstile
    hub.css 39c3.css 40c3.css
    index.ts              ← Liste aller Designs
    schedule/             Fahrplan: Parser (schedule.json), Offline-Speicher, Favoriten
    storage/idb.ts        IndexedDB für Offline-Daten
    notify/               Erinnerungen, Änderungserkennung (diff.ts), Vergleichsbasis (watch.ts)
    hub/links.ts          Adressen von Hub-Seiten (Backoffice, Konto, Nachrichten …)
    hub/site.svelte.ts    Seitenmenü und Startseite aus dem Hub (kein API dafür: HTML lesen)
    hub/pages.ts wiki.ts  Wiki lesen, HTML bereinigen, Links in App-Seiten umschreiben
    core/net.ts           alle Netzwerkzugriffe (HTTP-Plugin, Zeitüberschreitung)
src-tauri/
  gen/android/            Android-Projekt (im Repo): MainActivity.kt (Schriftgröße, Bridge),
                          ScheduleWatchWorker.kt (Hintergrundprüfung des Fahrplans)
  src/lib.rs              Fenster, Plugins
  core/                   Logik ohne Tauri, mit Tests (laufen auch in der CI):
    src/navigation.rs     welche URLs in der App laden dürfen
    src/hub_page.js       Skript für Hub-Seiten ("App"-Knopf, Token-Übernahme)
    src/crash.rs          Format der Absturzberichte
  capabilities/           Rechte (nur für die App-Oberfläche, nicht für Hub-Seiten)
```

### Neue Seite

**Hub-Seite** (eine Zeile in `src/modules/index.ts`):

```ts
webModule({ id: "map", title: { de: "Karte", en: "Map" }, icon: "map", path: "map/", nav: "more" }),
```

**Native Seite**: Ordner `src/modules/<name>/` mit `module.ts` + Svelte-Komponente anlegen
(Vorlage: `assemblies/`) und in `src/modules/index.ts` eintragen. Mit `section`
(`congress`, `community`, `personal`) erscheint sie automatisch im Seitenmenü. Icons: Namen von [Bootstrap Icons](https://icons.getbootstrap.com).

### Neues Design

1. `src/themes/<id>.css` anlegen und nur die nötigen Variablen aus `base.css` überschreiben:
   ```css
   [data-theme="<id>"] { --c-bg: #101010; --c-primary: #ff00aa; --font-heading: "…"; }
   ```
2. In `src/themes/index.ts` importieren und in `THEMES` eintragen.
3. Optional als `defaultTheme` einer Veranstaltung in `events.ts` setzen.

Komponenten benutzen nur die Variablen, nie feste Farben – so wirkt jedes Design überall.

**40C3:** umgesetzt nach dem [Styleguide](https://events.ccc.de/congress/2026/infos/styleguide/) und wie die Hub-Themes:
schwarzer Hintergrund, zwei Akzentfarben (Primärgrün, Orange wie im Logo) im Wechsel wie Grün/Lila bei 39C3,
Jersey 10 nur für Seitenköpfe, Hack für Zwischenüberschriften/Metadaten, Fließtext serifenlos.
Das Logo kommt vom Hub (`/conference/` → `logo`)
(Design: mcgraw, CC0). Schriften Jersey 10 (OFL) und Hack (MIT/Bitstream Vera) liegen mit Lizenz
in `src/themes/fonts/40c3/`. Schriften nur mitliefern, wenn ihre Lizenz das erlaubt
(Kario war z. B. nur für die 39C3 freigegeben).

### Neue Veranstaltung / neuer Menüeintrag (ohne App-Update)

In `config/remote.json` eintragen und auf `main` pushen – die App lädt die Datei beim Start nach
(Details: `config/README.md`). Die Einstellung „Automatisch“ folgt `defaultEvent`.
Eingebaute Fallback-Werte stehen in `src/lib/config/events.ts` und `src/modules/index.ts`.
Der Pfad der API v2 kann sich ändern (39C3: `…/congress/2025/v2`, aktueller Hub-Code: direkt unter `…/congress/<jahr>`).

Eine zentrale Liste aller Hubs gibt es nicht. Nutzer können unter *Veranstaltung → Veranstaltung hinzufügen*
eine Hub-Adresse eintragen (`https://events.ccc.de/<pfad>/hub` → API `https://api.events.ccc.de/<pfad>`,
geprüft über `/conference/`) oder die üblichen Adressen (congress/camp/easterhegg) absuchen lassen
(`src/lib/config/discover.ts`). Nur Adressen unter `ccc.de`.

## Entwickeln

```sh
npm install
npm run dev          # nur Oberfläche im Browser (API-Aufrufe ggf. durch CORS blockiert)
npm run check        # Typprüfung
npm test             # Tests
npm run tauri dev    # Desktop-App (braucht Rust + webkit2gtk)
npm run tauri android dev   # braucht Android SDK/NDK
```

## Barrierefreiheit

- Schriftgröße in den Einstellungen (87,5–200 %), alle Größen in rem
- Screenreader: beschriftete Bedienelemente, Seitenwechsel wird angesagt und fokussiert,
  „Zum Inhalt springen“, Menü mit Fokusführung (Escape schließt)
- Designs „Hub hoher Kontrast“ und hell/dunkel; Animationen respektieren „Bewegung reduzieren“
- Android-Systemschriftgröße wird übernommen (App und Hub-Seiten), die App-Einstellung kommt obendrauf

## Abhängigkeiten

Renovate läuft täglich per GitHub Actions und legt PRs an (Conventional Commits).
Einmalig nötig: Secret `RENOVATE_TOKEN` (Fine-grained Token nur für dieses Repo mit
Contents, Pull requests, Issues, Workflows: Read and write).

## Sicherheit

- Die eigene Webansicht öffnet nur die Einrichtung (Anmeldung und Token-Seite des Hubs). Diese Seiten haben **keinen**
  Zugriff auf App-Funktionen. Alle anderen Links öffnen im Browser-Tab des Systems (Custom Tab).
- API-Anfragen nur an `https://*.ccc.de` und die Konfigurationsdatei im Repo (siehe `capabilities/default.json`).
- Inhalte aus dem Hub-Wiki werden vor der Anzeige bereinigt (nur Text, Links und Bilder;
  keine Skripte, Stile, Formulare).
- Nachgeladene Konfiguration wird streng geprüft: nur `https://*.ccc.de`, Menüpfade nur innerhalb des Hubs.
- Android: Der API-Token liegt verschlüsselt auf dem Gerät (AES-256-GCM, Schlüssel im Android Keystore, `Vault.kt`); App-Daten werden
  weder gesichert noch auf andere Geräte übertragen. Linux: unverschlüsselt im App-Datenordner.

## Lizenz & Quellen

MIT. Farbwerte der Hub-Designs aus dem [Hub-Quellcode](https://git.cccv.de/hub/hub) (MIT).
40C3-Design: mcgraw (CC0). 39C3-Design: Nina Bender und Bernd Volmer. QR-Erkennung: jsQR (Apache-2.0). Icons: [Bootstrap Icons](https://icons.getbootstrap.com) (MIT).
