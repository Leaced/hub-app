# Nachladbare Konfiguration

Die App lädt beim Start `remote.json` aus diesem Ordner (über
`raw.githubusercontent.com`, Branch `main`). Änderungen wirken also ohne App-Update –
sobald das Repo öffentlich ist. Bis dahin nutzt die App die eingebauten Werte.

## Felder

- `version`: immer `1`
- `defaultEvent`: Veranstaltung für die Einstellung „Automatisch“
- `events[]`: `id` (a-z, 0-9, -), `name`, `motto`, `hubBase`, `apiBase`
  (nur `https://…ccc.de`), `apiV2Prefix` (`""` oder z. B. `"/v2"`),
  `scheduleUrl` (optional, schedule.json; sonst `<apiBase>/schedule.json`),
  `backofficeBase`, `authBase` (optional, sonst unter `hubBase`),
  `defaultTheme` (ID eines eingebauten Designs), `start`/`end` (`JJJJ-MM-TT`)
- `menu[]`: Hub-Webseiten im Seitenmenü
  - `id`, `title` `{de, en}`, `icon` (Bootstrap-Icon-Name), `path` (relativ zum Hub der
    Veranstaltung, keine fremden Domains), `section` (`conference`, `visitors`, `mycongress` – wie im Hub: Konferenz, Besucher, Mein Congress),
    `order`, `localized` (Sprachpräfix, Standard `true`), `events` (nur für diese IDs)
  - `{ "id": "wiki", "hidden": true }` blendet einen eingebauten Web-Eintrag aus

Ungültige Einträge ignoriert die App. Designs und eigene App-Seiten sind nicht nachladbar.
