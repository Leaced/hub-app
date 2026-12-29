#!/usr/bin/env bash
# Erzeugt F-Droid-Repo und Webseite aus fertigen APKs.
# Aufruf: scripts/fdroid.sh <ordner mit apks> <zielordner>
#   KEYSTORE_B64      PKCS12 mit dem Schlüssel „repo“ (base64)
#   FDROID_KEY_PASS   Passwort dazu
set -euo pipefail
APKS=$(realpath "$1")
OUT=$(realpath -m "$2")
ROOT=$(cd "$(dirname "$0")/.." && pwd)
WORK=$(mktemp -d)
trap 'rm -rf "$WORK"' EXIT

python3 -m venv "$WORK/venv"
"$WORK/venv/bin/pip" install --quiet --disable-pip-version-check fdroidserver==2.4.6
# apksigner aus den neuesten Build-Tools, damit der Index zeitgemäß signiert ist
if [ -n "${ANDROID_HOME:-}" ]; then PATH="$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1):$PATH"; fi

cd "$WORK"
cp -r "$ROOT/fdroid/config.yml" "$ROOT/fdroid/metadata" .
chmod 600 config.yml
(umask 077 && base64 -d <<< "$KEYSTORE_B64" > keystore.p12)
# Den Text einer Version („Was gibt es Neues?“) nimmt fdroidserver nur auf, wenn sie unter Builds steht
{
  echo "Builds:"
  for f in metadata/de.leaced.hubcompanion/en-US/changelogs/*.txt; do
    c=$(basename "$f" .txt)
    printf '  - versionName: "%d.%d.%d"\n    versionCode: %d\n' $((c / 1000000)) $((c / 1000 % 1000)) $((c % 1000)) "$c"
  done
} >> metadata/de.leaced.hubcompanion.yml
mkdir -p repo
cp "$ROOT/src-tauri/icons/128x128@2x.png" icon.png
cp "$APKS"/*.apk repo/
export FDROID_KEY_PASS
venv/bin/fdroid update --pretty
# Fehlt der Text der neuesten Version, zeigt F-Droid nur einen Link
venv/bin/python - <<'PY'
import json
versions = json.load(open("repo/index-v2.json"))["packages"]["de.leaced.hubcompanion"]["versions"].values()
newest = max(versions, key=lambda v: v["manifest"]["versionCode"])
assert {"de-DE", "en-US"} <= newest.get("whatsNew", {}).keys(), "Neuerungen fehlen im Index"
PY

FP=$(keytool -list -v -keystore keystore.p12 -storepass:env FDROID_KEY_PASS -alias repo 2> /dev/null | sed -n 's/^.*SHA256: //p' | tr -d ': ')
test ${#FP} -eq 64
mkdir -p "$OUT/fdroid"
cp -r repo "$OUT/fdroid/repo"
rm -rf "$OUT/fdroid/repo/status"
venv/bin/python "$ROOT/scripts/site.py" "$ROOT/fdroid/site/index.html" "$OUT" "$FP"
echo "Fingerabdruck des Repos: $FP"
