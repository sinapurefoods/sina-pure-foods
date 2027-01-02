#!/usr/bin/env python3
"""Patch the Android package identity in a freshly generated Flutter scaffold."""
from pathlib import Path
import re
import sys

if len(sys.argv) != 2:
    raise SystemExit("usage: configure_android_id.py <application-id>")

application_id = sys.argv[1]
if not re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_]*(\\.[a-zA-Z][a-zA-Z0-9_]*)+", application_id):
    raise SystemExit("invalid Android application ID")

candidates = [Path("android/app/build.gradle.kts"), Path("android/app/build.gradle")]
gradle = next((p for p in candidates if p.exists()), None)
if gradle is None:
    raise SystemExit("Flutter Android Gradle file not found")

source = gradle.read_text(encoding="utf-8")
if gradle.suffix == ".kts":
    source, n1 = re.subn(r'(?m)^\\s*namespace\\s*=\\s*"[^"]+"', f'    namespace = "{application_id}"', source, count=1)
    source, n2 = re.subn(r'(?m)^\\s*applicationId\\s*=\\s*"[^"]+"', f'        applicationId = "{application_id}"', source, count=1)
else:
    source, n1 = re.subn(r"(?m)^\\s*namespace\\s+['\"][^'\"]+['\"]", f"    namespace '{application_id}'", source, count=1)
    source, n2 = re.subn(r"(?m)^\\s*applicationId\\s+['\"][^'\"]+['\"]", f"        applicationId '{application_id}'", source, count=1)
if n1 != 1 or n2 != 1:
    raise SystemExit(f"could not safely patch namespace/applicationId (matches: {n1}, {n2})")
gradle.write_text(source, encoding="utf-8")
print(f"Configured Android namespace and applicationId: {application_id}")
