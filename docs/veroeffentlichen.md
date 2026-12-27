# Veröffentlichen

Die App erscheint als GitHub-Release und in einem eigenen F-Droid-Repo auf GitHub Pages:
<https://leaced.github.io/hub-app/>. Beides macht der Workflow [„Veröffentlichen“](../.github/workflows/release.yml),
sobald auf `main` eine neue Versionsnummer steht.

## Neue Version

1. Nummer setzen (ändert alle Dateien, in denen sie steht):
   ```sh
   node scripts/version.mjs 0.3.0
   ```
2. Neuerungen eintragen. Der Dateiname ist der versionCode, das Skript nennt ihn (0.3.0 → 3000), höchstens 500 Zeichen:
   ```
   fdroid/metadata/de.leaced.hubcompanion/de-DE/changelogs/3000.txt
   fdroid/metadata/de.leaced.hubcompanion/en-US/changelogs/3000.txt
   ```
3. Als `chore(release): 0.3.0` committen und auf `main` pushen.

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
