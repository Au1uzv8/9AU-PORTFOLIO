# -*- coding: utf-8 -*-
"""ดึง action ที่แต่ละหน้าเรียก + การใช้ Firebase (อ่านเท่านั้น)"""
import io, os, re

ROOT = r"D:\#DEV_BOT\DSH\9AU-PORTFOLIO"
PAGES = ["index.html", "MyAssets.html", "MyAssets_Analysis.html", "MyAssets_Cashflow.html",
         "MyAssets_Thai.html", "MyAssets_US.html", "MyAssets_Forex.html",
         "MyAssets_IPO.html", "MyAssets_HolyShit.html", "MyAssets_README.html", "MyAssets_EA.html"]

def actions(s):
    pats = [
        r"action=([a-zA-Z]+)",
        r"action:\s*'([a-zA-Z]+)'",
        r"action\s*=\s*'([a-zA-Z]+)'",
        r"['\"]action['\"]\s*,\s*['\"]([a-zA-Z]+)['\"]",
    ]
    out = set()
    for p in pats:
        out |= set(re.findall(p, s))
    return sorted(out)

for f in PAGES:
    p = os.path.join(ROOT, f)
    if not os.path.exists(p): continue
    s = io.open(p, encoding="utf-8", errors="replace").read()
    a = actions(s)
    fb = "firebase" in s.lower()
    gv = "gviz" in s
    api = re.findall(r"(AKfycb[A-Za-z0-9_\-]{20,})", s)
    print("%-26s actions=%s" % (f, a[:12]))
    print("   firebase=%s gviz=%s be_keys=%d" % (fb, gv, len(set(api))))
