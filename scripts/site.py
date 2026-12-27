"""Webseite zum F-Droid-Repo: setzt Adresse, Fingerabdruck, Version und QR-Code in die Vorlage ein.

Aufruf: site.py <vorlage> <zielordner> <fingerabdruck>
"""
import json
import pathlib
import shutil
import sys

import qrcode
import qrcode.image.svg

template, out, fingerprint = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), sys.argv[3]
index = json.loads((out / "fdroid/repo/index-v2.json").read_text())
address = index["repo"]["address"]
(package,) = index["packages"].values()
newest = max(package["versions"].values(), key=lambda v: v["manifest"]["versionCode"])

link = f"{address}?fingerprint={fingerprint}"
qr = qrcode.make(link, image_factory=qrcode.image.svg.SvgPathImage, border=2)
html = template.read_text()
for key, value in {
    "ADDRESS": address,
    "LINK": link,
    "APP_LINK": link.replace("https://", "fdroidrepos://"),
    "FINGERPRINT": " ".join(fingerprint[i : i + 4] for i in range(0, len(fingerprint), 4)),
    "VERSION": newest["manifest"]["versionName"],
    "APK": address + newest["file"]["name"],
    "QR": qr.to_string(encoding="unicode"),
}.items():
    html = html.replace("{{" + key + "}}", value)
assert "{{" not in html
(out / "index.html").write_text(html)
shutil.copy(template.parent / "icon.png", out / "icon.png")
