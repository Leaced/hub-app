# Designs aus dem Hub

Dieser Ordner entspricht `src/plainui/styles/` im [Hub-Quellcode](https://git.cccv.de/hub/hub), Stand
`prod-2026-12-26_12-40`. Dateien des Hubs passen unverändert hinein.

**Lizenz:** Anders als der Rest der App (MIT) steht dieser Ordner wie der Hub unter der
[EUPL 1.2](LICENCE.txt). Für die Schriften in `static/` gelten die Lizenzen, die daneben liegen.

## Design hinzufügen

Eine der beiden Dateien nach `themes/` kopieren:

| | Aus dem Quellcode | Fertige Datei |
| --- | --- | --- |
| Datei | `src/plainui/styles/themes/41c3.scss` und der Ordner `41c3/` daneben | `static/plainui/themes/41c3.css`, wie der Hub sie ausliefert |
| Ziel | `themes/41c3.scss`, `themes/41c3/` | `themes/41c3.css` |

Beide ergeben dasselbe. Liegen beide da, zählt der Quellcode. Der Dateiname ist die ID des Designs, daraus wird auch
der Name in der Auswahl.

Schriften, wenn ihre Lizenz es erlaubt (Lizenztext dazulegen): `src/plainui/static/plainui/41c3/fonts/` nach
`static/41c3/fonts/`, `.woff2` genügt. Fehlt eine Datei, nimmt die App eine Ersatzschrift. So ist es bei Inter
(Hub dunkel/hell, 350 kB) und bei den Schriften der 39C3 (nur für die 39C3 freigegeben).

## Was die App daraus macht

`vite.hub-designs.ts` übersetzt die Datei beim Bauen, `../hub-design.ts` liest daraus Farben, Schriften und Rundungen.
Farben, die auf dem Grund schlecht lesbar wären, hellt sie auf oder dunkelt sie ab. Hintergrundbilder und besondere
Regeln einzelner Hub-Seiten übernimmt sie nicht. Ergänzungen von Hand gehören in `../hub.css`.

## Was hier liegt

- Unverändert aus dem Hub: `_base.scss`, `_helpers.scss`, `_variables-*.scss`, `components/`, `utils/`, `themes/`. Kennt ein neues
  Design eine Variable nicht, diese Dateien aus derselben Hub-Version mitkopieren.
- Eigene, kürzere Fassungen: `_bootstrap.scss`, `_components.scss`, `_utils.scss`. **Nicht überschreiben.**
