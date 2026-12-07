# -*- coding: utf-8 -*-
"""ดาวน์โหลดชุดโมเดลตาม revision (เช่น v2.1.4) เพื่อทดสอบเทียบรุ่น"""
import io, json, os, ssl, sys, urllib.request, urllib.parse

REPO = "iapp/OpenThai2.2-OCR-Text-20261127"
rev = sys.argv[1]
DEST = sys.argv[2]
CTX = ssl.create_default_context()
UA = {"User-Agent": "DSH-ocr-installer/1.0"}

def api(path):
    req = urllib.request.Request("https://huggingface.co/api/models/%s/%s" % (REPO, path), headers=UA)
    with urllib.request.urlopen(req, timeout=120, context=CTX) as r:
        return json.loads(r.read().decode("utf-8"))

files = []
def walk(path):
    for it in api("tree/%s/%s" % (rev, path)):
        if it["type"] == "directory":
            walk(it["path"])
        else:
            files.append(it["path"])

walk("")
print("rev", rev, "files", len(files))
for f in files:
    if f.endswith(".pt") or f == ".gitattributes":      # ข้ามไฟล์ pytorch 2.4MB
        continue
    out = os.path.join(DEST, *f.split("/"))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    if os.path.exists(out) and os.path.getsize(out) > 0:
        continue
    url = "https://huggingface.co/%s/resolve/%s/%s" % (REPO, rev, urllib.parse.quote(f))
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=600, context=CTX) as r, open(out, "wb") as fh:
        fh.write(r.read())
    print("dl %-38s %d" % (f, os.path.getsize(out)))
print("done ->", DEST)
