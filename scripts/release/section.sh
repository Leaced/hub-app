#!/usr/bin/env bash
# Gibt den Abschnitt einer Version aus der CHANGELOG.md aus: scripts/release/section.sh 0.4.0
set -euo pipefail
awk -v v="$1" '/^## /{p=($2==v || index($2,"["v"]")==1);next} p' "$(dirname "$0")/../../CHANGELOG.md"
