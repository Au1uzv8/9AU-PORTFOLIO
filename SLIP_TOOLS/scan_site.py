# -*- coding: utf-8 -*-
"""สแกนโครงสร้างหน้าเว็บ: ลิงก์, iframe, tab (อ่านเท่านั้น)"""
import io, os, re

ROOT = r"D:\#DEV_BOT\DSH\9AU-PORTFOLIO"
PAGES = ["index.html", "MyAssets.html", "MyAssets_Analysis.html", "MyAssets_Cashflow.html",
         "MyAssets_Thai.html", "MyAssets_US.html", "MyAssets_Forex.html",
         "MyAssets_IPO.html", "MyAssets_HolyShit.html", "MyAssets_README.html", "MyAssets_EA.html"]

for f in PAGES:
    p = os.path.join(ROOT, f)
    if not os.path.exists(p):
        print("MISSING", f); continue
    s = io.open(p, encoding="utf-8", errors="replace").read()
    refs = sorted(set(re.findall(r'(MyAssets[A-Za-z_]*\.html)', s)))
    frames = re.findall(r'<iframe[^>]*>', s)
    dp = sorted(set(re.findall(r'data-page="([^"]+)"', s)))
    dt = sorted(set(re.findall(r'data-tab="([^"]+)"', s)))
    show = sorted(set(re.findall(r"showTab\(\s*'([^']+)'", s)))
    switch = sorted(set(re.findall(r"switchTab\(\s*'([^']+)'", s)))
    labels = re.findall(r'<button[^>]*class="[^"]*tab[^"]*"[^>]*>\s*([^<]{1,30})', s)
    print("\n== %s  (%d bytes)" % (f, len(s)))
    print("   refs:", refs)
    print("   iframes:", len(frames))
    for fr in frames[:4]:
        print("      ", fr[:120])
    print("   data-page:", dp, "· data-tab:", dt)
    print("   showTab:", show, "· switchTab:", switch)
    print("   tab labels:", [x.strip() for x in labels][:10])
