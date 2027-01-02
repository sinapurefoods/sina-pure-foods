#!/usr/bin/env python3
"""Install the two original, distinct product icons into generated Flutter projects."""
from pathlib import Path
import base64
import io
import sys
from PIL import Image

if len(sys.argv) != 2 or sys.argv[1] not in {"accounts", "daily"}:
    raise SystemExit("usage: install_app_icon.py accounts|daily")

kind = sys.argv[1]
encoded = Path(f"assets/app_icons/{kind}.png.b64").read_text(encoding="ascii").strip()
raw = base64.b64decode(encoded, validate=True)
source = Image.open(io.BytesIO(raw)).convert("RGBA")

# Android launcher icon resources. Keep both normal and round names distinct per app.
android = Path("android/app/src/main/res")
for folder, size in {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}.items():
    target = android / folder
    target.mkdir(parents=True, exist_ok=True)
    icon = source.resize((size, size), Image.Resampling.LANCZOS)
    icon.save(target / "ic_launcher.png", format="PNG")
    icon.save(target / "ic_launcher_round.png", format="PNG")

# Windows executable icon resource.
resource = Path("windows/runner/resources")
resource.mkdir(parents=True, exist_ok=True)
source.save(
    resource / "app_icon.ico",
    format="ICO",
    sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
)
print(f"Installed distinct {kind} icons for Android and Windows")
