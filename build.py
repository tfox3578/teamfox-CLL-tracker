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
ORDER = ["head.html", "app1.js", "app2.js", "app3.js", "app4.js", "app5.js", "app7.js", "app8.js", "app9.js", "app10.js", "app11.js", "app6.js"]

html = "".join((ROOT / "src" / f).read_text() for f in ORDER)
(ROOT / "new.html").write_text(html)
code = base64.b32encode(hashlib.sha256(html.encode()).digest()).decode()[:6]
(ROOT / "index.html").write_text(html.replace("XXXXXX", code))
print("Build", code)

# GitHub Pages demo: the same app running on made-up data with an in-memory stand-in for the
# Claude runtime (no sign-in, nothing saved). Served from docs/.
import json, shutil
docs = ROOT / "docs"
docs.mkdir(exist_ok=True)
data = (ROOT / "test" / "data_demo.json").read_text()
mock = (ROOT / "test" / "mock.js").read_text()
banner = (ROOT / "demo" / "banner.js").read_text()
shim = f"<script>{banner}\nwindow.__DATA={data};\n{mock}</script>"
page = html.replace("XXXXXX", code).replace("<head>", "<head>\n" + shim, 1)
page = page.replace("<title>Field Tracker", "<title>Field Tracker demo", 1)
(docs / "index.html").write_text(page)
for f in ["servpro-logo.png", "thumb.png", "icon-32.png", "icon-180.png", "icon-192.png", "icon-512.png", "manifest.json"]:
    shutil.copy(ROOT / f, docs / f)
(docs / ".nojekyll").write_text("")
print("Demo written to docs/")

# Local build (step 2 of the Azure move): the same app on the local platform (platform/local.js),
# which saves to this browser's IndexedDB instead of Claude. Run it with:  npx serve local
local = ROOT / "local"
local.mkdir(exist_ok=True)
page = html.replace("XXXXXX", code).replace("<head>", '<head>\n<script src="msal-browser.min.js"></script>\n<script src="local.js"></script>', 1)
page = page.replace("<title>Field Tracker", "<title>Field Tracker (local)", 1)
(local / "index.html").write_text(page)
for f in ["local.js", "sw.js"]:
    shutil.copy(ROOT / "platform" / f, local / f)
shutil.copy(ROOT / "platform" / "vendor" / "msal-browser.min.js", local / "msal-browser.min.js")
shutil.copy(ROOT / "test" / "data_demo.json", local / "sample.json")
for f in ["servpro-logo.png", "thumb.png", "icon-32.png", "icon-180.png", "icon-192.png", "icon-512.png", "manifest.json"]:
    shutil.copy(ROOT / f, local / f)
print("Local build written to local/  (run: npx serve local)")
