# -*- coding: utf-8 -*-
"""ดาวน์โหลดโมเดล OpenThai OCR (Text) จาก Hugging Face"""
import io, json, os, ssl, sys, urllib.request, urllib.parse

REPO = "iapp/OpenThai2.2-OCR-Text-20261127"
DEST = r"D:\#DEV_BOT\DSH\DSH-Tools\ocr\models\OpenThai2.2-OCR-Text"
CTX = ssl.create_default_context()
UA = {"User-Agent": "DSH-ocr-installer/1.0"}

def api(path):
    url = "https://huggingface.co/api/models/%s/%s" % (REPO, path)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120, context=CTX) as r:
        return json.loads(r.read().decode("utf-8"))

files = []
def walk(path):
    for it in api("tree/main/%s" % path):
        if it["type"] == "directory":
            walk(it["path"])
        else:
            files.append(it["path"])

walk("")
print("files:", len(files))
for f in files:
    print("  ", f)

for f in files:
    out = os.path.join(DEST, *f.split("/"))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    if os.path.exists(out) and os.path.getsize(out) > 0:
        continue
    url = "https://huggingface.co/%s/resolve/main/%s" % (REPO, urllib.parse.quote(f))
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=600, context=CTX) as r, open(out, "wb") as fh:
        fh.write(r.read())
    print("dl %-40s %d bytes" % (f, os.path.getsize(out)))

print("done ->", DEST)
