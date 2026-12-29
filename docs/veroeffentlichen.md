# Veröffentlichen

Die App erscheint als GitHub-Release und in einem eigenen F-Droid-Repo auf GitHub Pages:
<https://leaced.github.io/hub-app/>. Beides macht der Workflow [„Veröffentlichen“](../.github/workflows/release.yml),
sobald auf `main` eine neue Versionsnummer steht.

## Neue Version

Actions → [„Neue Version“](../.github/workflows/version.yml) → *Run workflow*. Mit „Nur ansehen“ zeigt er Nummer und
Changelog, ohne etwas zu ändern.

1. [semantic-release](https://semantic-release.gitbook.io/) bestimmt die Nummer aus den Commits seit der letzten Version:
   `feat` erhöht die mittlere Stelle, `fix`, `perf` und `refactor` die letzte. Solange die App Beta ist, bleibt es bei 0.x,
   auch bei inkompatiblen Änderungen (`feat!`).
2. `scripts/release/changelog.mjs` erzeugt aus denselben Commits die `CHANGELOG.md` und die Neuerungen für F-Droid.
3. Beides landet als `chore(release): x.y.z` auf `main`, danach startet „Veröffentlichen“.

Im Changelog (GitHub und F-Droid auf Englisch) steht die Betreffzeile des Commits. Für F-Droid auf Deutsch gilt die Zeile
`Changelog-de:` am Ende des Commits; fehlt sie, steht dort auch die englische:

```
feat(exchanges): multi-select filters with counts per type and category

Changelog-de: Mehrfachauswahl mit Anzahl je Art und Kategorie
```

Die Rubriken sind die üblichen von Conventional Commits (Features, Bug Fixes, …). F-Droid zeigt denselben Text wie GitHub,
nur ohne Links; die sonst übliche Grenze von 500 Zeichen ist in `fdroid/config.yml` angehoben. Die Commits bis 0.4.0 sind deutsch,
ihre englische Fassung steht in `scripts/release/en.json`. Hat sich am Changelog alter Versionen etwas geändert, übernimmt
Actions → „Release-Texte erneuern“ ihn in die GitHub-Releases.

Lokal ansehen oder eine Nummer von Hand setzen (z. B. 1.0.0), dann als `chore(release): 1.0.0` auf `main` pushen:

```sh
npm ci --prefix scripts/release && node scripts/release/next.mjs   # nächste Nummer
node scripts/version.mjs 1.0.0 && node scripts/release/changelog.mjs 1.0.0
```

## Was „Veröffentlichen“ macht

Der Workflow baut die APK mit R8, signiert sie, startet sie im Emulator, legt das Release `v0.3.0` an und erzeugt das
F-Droid-Repo neu. Klappt ein Schritt nicht, erscheint nichts. Danach lässt er sich unter Actions neu starten.

Texte und Bilder für F-Droid liegen in `fdroid/metadata/`. Ändern sie sich ohne neue Version, wird nur das Repo neu erzeugt.

## Einmalig einrichten

1. **Secrets** unter *Settings → Secrets and variables → Actions → New repository secret*:

   | Name | Inhalt |
   | --- | --- |
   | `RELEASE_KEYSTORE_B64` | Schlüsseldatei, base64 in einer Zeile |
   | `RELEASE_KEYSTORE_PASS` | Passwort der Schlüsseldatei |

2. **Pages** unter *Settings → Pages → Build and deployment → Source*: „GitHub Actions“.
3. Actions → „Veröffentlichen“ → *Run workflow*.

## Der Schlüssel

Die Datei (PKCS12) enthält zwei Schlüssel: `app` signiert die APK, `repo` das Verzeichnis des F-Droid-Repos.

- **Gut aufheben, an zwei Orten.** GitHub zeigt Secrets nicht wieder an. Ohne `app` gibt es keine Updates mehr:
  Alle müssten die App deinstallieren. Ohne `repo` müssten alle das Repo neu hinzufügen.
- **Nie ins Repo.** Wer den Schlüssel hat, kann der App falsche Updates unterschieben.
- Im Workflow kommt er nur in den Schritt, der signiert, und nur auf `main`.

So entsteht ein neuer (nur, solange noch nichts veröffentlicht ist):

```sh
for a in app repo; do
  keytool -genkeypair -keystore release.p12 -storetype PKCS12 -alias $a \
    -keyalg RSA -keysize 4096 -validity 14600 -dname "CN=Hub Companion ($a), O=Leaced"
done
base64 -w0 release.p12        # → RELEASE_KEYSTORE_B64
keytool -list -v -keystore release.p12 -alias repo | grep SHA256   # Fingerabdruck für die README
```

`android/dev-release.jks` ist ein öffentlicher Entwickler-Schlüssel für Forks und Pull Requests, nie für Veröffentlichungen.
