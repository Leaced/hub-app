# Hinweise für die Arbeit an diesem Repo

- Sprache in Code-Kommentaren, Texten und Commits: Deutsch. Commits im Format Conventional Commits (`feat:`, `fix:`, `ci:` …), später semantic-release. UI-Texte immer zweisprachig über `t({ de, en })`.
- Neue Seiten nur als Modul (`src/modules/…` + Eintrag in `src/modules/index.ts`), nie direkt in `App.svelte`.
- Farben/Abstände/Schriften nur über CSS-Variablen aus `src/themes/base.css`. Keine festen Farbwerte in Komponenten.
- Hub-API-Aufrufe nur über `src/lib/api/` (Endpunkte in `hub.ts`). Typen aus dem Hub-Code `src/apiv2/schemas` ableiten.
- Neue Domains für API oder Webansicht: `src-tauri/capabilities/default.json` bzw. `src-tauri/src/navigation.rs` anpassen und begründen.
- Vor dem Commit: `npm run check && npm test && npm run build`. Rust-Logik in `navigation.rs` hat Unit-Tests.
- Gebaut wird in GitHub Actions (`.github/workflows/build.yml`); lokal fehlen meist Android-SDK und webkit2gtk.
- `src-tauri/gen/android` liegt im Repo und wird von Hand gepflegt (Manifest-Rechte, MainActivity.kt, ProGuard-Regeln). Nicht mit `tauri android init` überschreiben.
- Offline-Daten (Fahrplan, Favoriten) über `src/lib/storage/idb.ts`.
- Der Fingerabdruck für Fahrplanänderungen (schedule.json und Hub-Events) existiert doppelt: `src/lib/notify/diff.ts` und `ScheduleWatchWorker.kt` – immer beide gleich ändern.
- Android-Schnittstellen: `window.HubCompanionSystem` (JavascriptInterface, auch für Hub-Seiten sichtbar → nur Harmloses wie fontScale) und `window.hubCompanionNative` (NativeBridge.kt, nur für App-Seiten → Zustand, Token). Nichts Sensibles über die erste.
- Hub-Adressen nur über `src/lib/hub/links.ts`, Hub-Bezeichnungen (Event-Arten, Raumtypen …) über `src/lib/hub/labels.ts`.
- Leitlinie: Die App soll sich wie der Hub anfühlen. Bei jeder Design-/Strukturentscheidung zuerst im Hub-Code nachsehen (plainui/jinja2, styles, create_conference.py) und für Mobilgeräte anpassen.
- Priorität: Android-APK. Linux-Build ist vorerst auskommentiert (Ziel: Flatpak), F-Droid-Repo und Flatpak sind im Workflow skizziert.
- Barrierefreiheit ist Pflicht: semantisches HTML, alle Bedienelemente beschriftet (auch Icon-Knöpfe), Größen nur in rem (Schriftgröße ist einstellbar), Touch-Ziele ≥ 44 px, Fokus sichtbar, `prefers-reduced-motion` beachten, neue Dialoge mit Fokusführung und Escape.
- Abhängigkeiten aktualisiert Renovate (täglich, `.github/workflows/renovate.yml`, Secret `RENOVATE_TOKEN`).
