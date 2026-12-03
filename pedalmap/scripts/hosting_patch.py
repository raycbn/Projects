"""Patch the LIVE Firebase Hosting release with a few static files, without rebuilding.

Clones the current live version (excluding the paths to replace), uploads the new
files, finalizes and releases. Usage: python hosting_patch.py <local_root> <file>...
Env: FIREBASE_SERVICE_ACCOUNT (JSON), SITE (default pedalmap-79b3a).
"""
import gzip, hashlib, json, os, re, sys, time
import requests
from google.oauth2 import service_account
from google.auth.transport.requests import Request

SITE = os.environ.get("SITE", "pedalmap-79b3a")
API = "https://firebasehosting.googleapis.com/v1beta1"
creds = service_account.Credentials.from_service_account_info(
    json.loads(os.environ["FIREBASE_SERVICE_ACCOUNT"]),
    scopes=["https://www.googleapis.com/auth/firebase.hosting"])
creds.refresh(Request())
H = {"Authorization": f"Bearer {creds.token}", "Content-Type": "application/json"}

def call(method, url, **kw):
    r = requests.request(method, url, headers=H, timeout=120, **kw)
    if r.status_code >= 300:
        sys.exit(f"{method} {url} -> {r.status_code} {r.text[:500]}")
    return r.json() if r.text else {}

root, files = sys.argv[1], sys.argv[2:]
if not files:
    print("Nada que desplegar."); sys.exit(0)
paths = {"/" + os.path.relpath(f, root).replace(os.sep, "/"): f for f in files if os.path.isfile(f)}
print("Archivos:", *paths, sep="\n  ")

live = call("GET", f"{API}/sites/{SITE}/channels/live")["release"]["version"]["name"]
print("Versión en producción:", live)
excl = [f"^{re.escape(p)}$" for p in paths]
op = call("POST", f"{API}/sites/{SITE}/versions:clone",
          json={"sourceVersion": live, "finalize": False, "exclude": {"regexes": excl}})
while not op.get("done"):
    time.sleep(3); op = call("GET", f"{API}/{op['name']}")
if "error" in op:
    sys.exit(f"Clone falló: {op['error']}")
version = op["response"]["name"]
print("Nueva versión:", version)

blobs = {}
for p, f in paths.items():
    gz = gzip.compress(open(f, "rb").read(), mtime=0)
    blobs[p] = (hashlib.sha256(gz).hexdigest(), gz)
res = call("POST", f"{API}/{version}:populateFiles", json={"files": {p: h for p, (h, _) in blobs.items()}})
need = set(res.get("uploadRequiredHashes", []))
for p, (h, gz) in blobs.items():
    if h in need:
        r = requests.post(f"{res['uploadUrl']}/{h}", data=gz, timeout=120,
                          headers={"Authorization": H["Authorization"], "Content-Type": "application/octet-stream"})
        if r.status_code >= 300:
            sys.exit(f"Upload {p} -> {r.status_code} {r.text[:300]}")
call("PATCH", f"{API}/{version}?update_mask=status", json={"status": "FINALIZED"})
call("POST", f"{API}/sites/{SITE}/releases?versionName={version}", json={"message": "Patch estático desde GitHub Actions"})
print("Publicado ✔")
