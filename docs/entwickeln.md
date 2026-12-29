# Entwickeln

Tauri 2 (Rust), Svelte 5 und TypeScript. Regeln für den Code stehen in [`CLAUDE.md`](../CLAUDE.md): Sie gelten
für Menschen genauso. Texte, Kommentare und Commits sind auf Deutsch, Commits im Format
[Conventional Commits](https://www.conventionalcommits.org/de/).

```sh
npm install
npm run dev                 # nur die Oberfläche im Browser (Anfragen an den Hub blockiert evtl. CORS)
npm run check               # Typprüfung
npm test                    # Tests
npm run tauri android dev   # App auf Gerät oder Emulator (braucht Android SDK, NDK und Rust)
npm run tauri dev           # Desktop-Fenster (braucht Rust und webkit2gtk)
cargo test -p hub-companion-core --manifest-path src-tauri/Cargo.toml   # Rust-Logik
```

Ohne Android-SDK geht es auch: Jeder Push auf `main` und jeder Pull Request baut eine Test-APK
(Actions → „Build“ → *Artifacts* → `hub-companion-android`). Builds von `main` lassen sich über die Version aus
F-Droid installieren. Andere sind mit dem Entwickler-Schlüssel aus `android/dev-release.jks` signiert, dafür muss
die installierte App erst weg.

## Aufbau

```
src/
  main.ts                  Start: Einstellungen laden, Module registrieren
  App.svelte               Rahmen: Leiste, Menü, aktive Seite
  lib/
    api/                   Hub-API v2: client.ts (HTTP), hub.ts (Endpunkte), types.ts
    config/                Veranstaltungen und Menüs, Nachladen aus config/remote.json
    core/                  Router, Einstellungen, Übersetzung, Netzwerk (net.ts), Fehlertexte, Konto
    hub/                   Wissen über den Hub: Links, Menü, Wiki und Tauschbörsen (HTML), Listen, c3nav
    schedule/              Fahrplan: schedule.json lesen, mit Hub-Events mischen, vergleichen, Favoriten
    notify/                Erinnerungen, Änderungsmeldungen, Popup
    native/                Brücke zu Android
    storage/idb.ts         IndexedDB für Offline-Daten
    ui/                    Bausteine: Button, Async, ListEntry, PageHeader …
  modules/                 eine Seite je Ordner, Liste in index.ts
  themes/                  Designs: base.css (Variablen und Grundstile), components.css (gemeinsame Bausteine), hub/ (aus dem Hub kopiert), eigene Dateien
src-tauri/
  src/                     Fenster, Plugins
  core/                    Logik ohne Tauri mit Tests: erlaubte Adressen, Absturzbericht
  capabilities/            Rechte der App-Oberfläche
  gen/android/             Android-Projekt, von Hand gepflegt: Hintergrundprüfung, Token-Tresor, Teilen, Badge-Links
config/                    Veranstaltungen und Menüeinträge, die die App nachlädt
fdroid/                    Texte, Bilder und Webseite für das F-Droid-Repo
scripts/                   Version setzen, F-Droid-Repo erzeugen, Test im Emulator
```

## Neue Seite

Ordner `src/modules/<name>/` mit `module.ts` und einer Svelte-Komponente anlegen (Vorlage: `assemblies/`) und in
`src/modules/index.ts` eintragen. Mit `section` erscheint sie im Seitenmenü. Icons sind Namen von
[Bootstrap Icons](https://icons.getbootstrap.com). Eine Hub-Seite, die im Browser öffnet, ist eine Zeile `webModule({ … })`
in derselben Datei.

Damit Links aus dem Hub in der App landen, die Adresse in `linkTarget()` (`src/lib/hub/wiki.ts`) auf die Seite abbilden.

## Neues Design

**Aus dem Hub:** die Datei des Designs nach `src/themes/hub/themes/` kopieren, fertig. Es geht der Quelltext (`.scss`) oder
die fertige Datei (`.css`), siehe [`src/themes/hub/README.md`](../src/themes/hub/README.md). Heißt das Design wie die
Veranstaltung (`41c3`), gilt es für sie von selbst. Sonst als `defaultTheme` eintragen (`config/remote.json` und
`src/lib/config/events.ts`). Was in der App anders sein soll, kommt in `src/themes/hub.css`.

**Eigenes:** `src/themes/<id>.css` anlegen, nur die nötigen Variablen aus `base.css` überschreiben und in
`src/themes/index.ts` eintragen (`OWN`).

Komponenten benutzen nur die Variablen, nie feste Farben. Schriften nur mitliefern, wenn ihre Lizenz das erlaubt, und die
Lizenz daneben legen.

## Neue Veranstaltung

In [`config/remote.json`](../config/README.md) eintragen und auf `main` pushen, die App lädt das beim Start nach.
Zusätzlich in `src/lib/config/events.ts`, damit sie auch beim ersten Start ohne Netz da ist. In der App selbst lässt sich
unter *Veranstaltung* jede Hub-Adresse unter `ccc.de` hinzufügen.

## Abhängigkeiten

Renovate läuft täglich und legt Pull Requests an. Nötig ist das Secret `RENOVATE_TOKEN` (Fine-grained Token nur für
dieses Repo mit Contents, Pull requests, Issues, Workflows: Read and write).
