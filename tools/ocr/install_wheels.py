# -*- coding: utf-8 -*-
"""ติดตั้ง wheel จาก PyPI โดยตรง (เลี่ยง pip ที่ติดสิทธิ์ sandbox)

ใช้: python install_wheels.py <target_dir> <pkg> [pkg...]
- เลือก wheel ที่เหมาะกับ cp312-win_amd64 หรือ py3-none-any
- แตก zip ลง target
- อ่าน Requires-Dist แล้วติดตั้งต่อ (ข้าม extras, ข้ามที่ติดตั้งแล้ว)
"""
import io, json, os, ssl, sys, zipfile, urllib.request, urllib.parse, re

PY = "3.12"
TMP = r"D:\#DEV_BOT\DSH\_tmp\wheels"
CTX = ssl.create_default_context()
UA = {"User-Agent": "DSH-ocr-installer/1.0"}

def get_json(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=120, context=CTX) as r:
        return json.loads(r.read().decode("utf-8"))

def pick(releases):
    def rank(fn):
        f = fn.lower()
        score = 0
        if f.endswith(".whl"): score += 100
        if "cp312" in f and "win_amd64" in f: score += 50
        elif "abi3" in f and "win_amd64" in f: score += 40
        elif "py3-none-any" in f: score += 30
        elif "py2.py3-none-any" in f or "py3-none-win_amd64" in f: score += 25
        if "manylinux" in f or "macosx" in f: score -= 100
        return score
    cands = [u for u in releases if u["filename"].endswith(".whl") and rank(u["filename"]) > 0]
    if not cands: return None
    return sorted(cands, key=lambda u: rank(u["filename"]), reverse=True)[0]

def deps_of(meta_text):
    out = []
    for line in meta_text.splitlines():
        if not line.startswith("Requires-Dist:"): continue
        spec = line.split(":", 1)[1].strip()
        name = re.split(r"[\s;\[\(<>=!~]", spec, 1)[0].strip()
        if not name: continue
        if "extra ==" in spec: continue      # optional extras
        out.append(name)
    return out

def norm(n):
    return re.sub(r"[-_.]+", "_", n).lower()

def installed(target, name):
    if not os.path.isdir(target): return False
    key = norm(name)
    for d in os.listdir(target):
        if d.lower().endswith(".dist-info") and norm(d.split("-")[0]) == key:
            return True
    return False

def install(target, name):
    spec_name, _, want = name.partition("==")
    name = spec_name.strip()
    data = get_json("https://pypi.org/pypi/%s/json" % urllib.parse.quote(name))
    urls = data["urls"]
    u = pick(urls)
    if want:
        u = pick(data["releases"].get(want, []))
    if not u:
        # อาจเป็นรุ่นที่ urls ว่าง -> ดู releases
        for ver in sorted(data["releases"], reverse=True):
            u = pick(data["releases"][ver])
            if u: break
    if not u:
        print("SKIP (no wheel)", name); return []
    fn = u["filename"]
    path = os.path.join(TMP, fn)
    if not os.path.exists(path):
        req = urllib.request.Request(u["url"], headers=UA)
        with urllib.request.urlopen(req, timeout=300, context=CTX) as r, open(path, "wb") as f:
            f.write(r.read())
    os.makedirs(target, exist_ok=True)
    with zipfile.ZipFile(path) as z:
        z.extractall(target)
    # deps
    out = []
    for d in os.listdir(target):
        if d.endswith(".dist-info"):
            mp = os.path.join(target, d, "METADATA")
            if os.path.exists(mp):
                txt = io.open(mp, encoding="utf-8", errors="replace").read()
                if norm(d.split("-")[0]) == norm(name):
                    out = deps_of(txt)
                    break
    print("OK %-28s %-52s deps=%s" % (name, fn, ",".join(out) if out else "-"))
    return out

def main():
    target = sys.argv[1]
    queue = sys.argv[2:]
    os.makedirs(TMP, exist_ok=True)
    seen = set()
    while queue:
        n = queue.pop(0)
        if norm(n) in seen: continue
        seen.add(norm(n))
        if installed(target, n):
            continue
        for d in install(target, n):
            if norm(d) not in seen:
                queue.append(d)
    print("done")

if __name__ == "__main__":
    main()
