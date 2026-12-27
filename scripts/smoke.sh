#!/usr/bin/env bash
# Startet die App im Emulator und prüft, dass sie läuft und die Anmeldeseite zeigt.
# Aufruf: scripts/smoke.sh <apk>   (adb muss ein Gerät sehen)
set -euo pipefail
APK=$1
PKG=de.leaced.hubcompanion
mkdir -p smoke

adb install -r "$APK"
adb logcat -c
adb shell am start -W -n "$PKG/.MainActivity"

ok=""
for _ in $(seq 1 24); do
  sleep 5
  if [ -z "$(adb shell pidof $PKG || true)" ]; then echo "App läuft nicht (mehr)"; break; fi
  adb shell uiautomator dump /sdcard/ui.xml > /dev/null 2>&1 || true
  adb shell cat /sdcard/ui.xml > smoke/ui.xml 2> /dev/null || true
  if grep -qiE 'Mit Hub verbinden|Connect|Anmelden|Log in|Willkommen|Welcome' smoke/ui.xml; then ok=1; break; fi
done

adb exec-out screencap -p > smoke/start.png
adb logcat -d > smoke/logcat.txt
grep -oE '(text|content-desc)="[^"]+"' smoke/ui.xml | sort -u | head -40 || true
# Nur Abstürze der App zählen: uiautomator selbst stürzt im Emulator gern ab
if grep -E "Process: $PKG|Fatal signal .*(leaced|hubcompanion)|>>> $PKG <<<" smoke/logcat.txt; then ok=""; fi

# Brücke zu Android und Tresor: Der Nachrichten-Zustand muss verschlüsselt angekommen sein (Vault.kt)
if [ -n "$ok" ] && adb root > /dev/null 2>&1; then
  adb wait-for-device
  for _ in 1 2 3 4 5 6; do
    adb shell "cat /data/data/$PKG/shared_prefs/*.xml" > smoke/prefs.xml 2> /dev/null || true
    grep -q '"messages">v1:' smoke/prefs.xml && break
    sleep 5
  done
  if ! grep -q '"messages">v1:' smoke/prefs.xml; then
    echo "::error::Die Oberfläche erreicht Android nicht oder der Keystore geht nicht."
    cut -c1-300 smoke/prefs.xml
    exit 1
  fi
  echo "Brücke und Tresor gehen."
fi
if [ -z "$ok" ]; then
  echo "::error::Die App startet nicht richtig."
  grep -iE 'leaced|tauri|chromium|AndroidRuntime|DEBUG' smoke/logcat.txt | tail -80
  exit 1
fi
echo "App läuft."
