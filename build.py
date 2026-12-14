"""Build Field Tracker into one page.

Joins the files in src/ into new.html (used by the tests), then stamps the
build code into index.html. The build code is the first 6 characters of the
base32 SHA-256 of new.html, so the same source always gets the same code.

Run from the repo root:  python3 build.py
"""
import base64
import hashlib
from pathlib import Path

ROOT = Path(__file__).parent
# app7 (map) loads before app6 (subscriptions and startup) on purpose
ORDER = ["head.html", "app1.js", "app2.js", "app3.js", "app4.js", "app5.js", "app7.js", "app6.js"]

html = "".join((ROOT / "src" / f).read_text() for f in ORDER)
(ROOT / "new.html").write_text(html)
code = base64.b32encode(hashlib.sha256(html.encode()).digest()).decode()[:6]
(ROOT / "index.html").write_text(html.replace("XXXXXX", code))
print("Build", code)
