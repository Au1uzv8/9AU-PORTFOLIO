# -*- coding: utf-8 -*-
"""ดึงชื่อแท็บจริงจากหน้า HTML (อ่านเท่านั้น)"""
import io, os, re

ROOT = r"D:\#DEV_BOT\DSH\9AU-PORTFOLIO"
FILES = ["MyAssets_Analysis.html", "MyAssets_Cashflow.html", "MyAssets_Thai.html",
         "MyAssets_US.html", "MyAssets_README.html", "MyAssets.html", "MyAssets_HolyShit.html"]

for f in FILES:
    s = io.open(os.path.join(ROOT, f), encoding="utf-8", errors="replace").read()
    cls = sorted(set(re.findall(r'class="([^"]*tab[^"]*)"', s, re.I)))
    # ป้ายที่อยู่ในแท็บ: หา element ที่มี class มี tab แล้วตามด้วยข้อความ
    labels = []
    for m in re.finditer(r'<[^>]*class="[^"]*tab[^"]*"[^>]*>(.*?)<', s, re.S | re.I):
        txt = re.sub(r'<[^>]+>', ' ', m.group(1))
        txt = re.sub(r'\s+', ' ', txt).strip()
        if txt and len(txt) < 40 and txt not in labels:
            labels.append(txt)
    print("\n== %s" % f)
    print("   classes:", cls[:6])
    print("   labels :", labels[:10])
