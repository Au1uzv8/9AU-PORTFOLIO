# -*- coding: utf-8 -*-
"""วัด OCR หนึ่งรุ่น: เวลา · confidence · ความตรงของฟิลด์ · ปันผลปลายทาง

ใช้: python bench_one.py <label> <model_dir> <out_json> [reps]
"""
import os, sys, io, json, glob, re, time, statistics

LABEL, MODEL, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
REPS = int(sys.argv[4]) if len(sys.argv) > 4 else 3

OCRDIR = r"D:\#DEV_BOT\DSH\DSH-Tools\ocr"
sys.path.insert(0, os.path.join(OCRDIR, "pylibs"))
sys.path.insert(0, MODEL)
os.environ.setdefault("OPENVINO_TELEMETRY_DISABLED", "1")

from runtime.line_engine import LineOCR

SRC = r"D:\#DEV_BOT\DSH\9AU-PORTFOLIO\Dime_Slip"
KB = json.load(io.open(os.path.join(SRC, "KB", "dime_slips.json"), encoding="utf-8"))

MON = ["", "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]

def date_token(iso):
    y, m, d = int(iso[:4]), int(iso[5:7]), int(iso[8:10])
    return "%d %s %d" % (d, MON[m], y + 543 - 2500)   # 69

def norm(s):
    s = s.replace(",", "").replace(" ", "").replace("\u200b", "")
    s = s.replace("น.", "").replace("u.", "").replace("น", "")
    return s

def trim_num(x, nd):
    t = ("%." + str(nd) + "f") % x
    if "." in t:
        t = t.rstrip("0").rstrip(".")
    return t

# ---- สร้างชุดตรวจจาก KB ----
checks = {}
for row in KB["rows"]:
    for img in str(row["source_images"]).split(","):
        img = img.strip()
        c = checks.setdefault(img, {"shares": [], "price": [], "amount": [], "date": [], "status": []})
        if row.get("shares"):
            c["shares"].append(trim_num(row["shares"], 7))
        if row.get("price"):
            c["price"].append(trim_num(row["price"], 4))
        if row.get("amount"):
            c["amount"].append(trim_num(abs(row["amount"]), 2))
        c["date"].append(date_token(row["datetime"][:10]))
        if row["status"] != "FILLED":
            c["status"].append("ยกเลิก" if row["status"] == "CANCELLED" else "หมดอายุ")
for img in checks:
    for k in checks[img]:
        checks[img][k] = sorted(set(checks[img][k]))

# ---- รัน OCR ----
t0 = time.time()
ocr = LineOCR(MODEL, threads=1)
load_s = time.time() - t0

files = sorted(glob.glob(os.path.join(SRC, "86*_0.jpg")))
per_image, texts = [], {}
times_all = []

for p in files:
    name = os.path.basename(p).split("_")[0]
    rep_times, last = [], None
    for _ in range(REPS):
        a = time.time()
        last = ocr.read(p)
        rep_times.append(time.time() - a)
    times_all.extend(rep_times)
    txt = "\n".join(ln["text"] for ln in last["lines"])
    texts[name] = txt
    ntxt = norm(txt)
    conf = [ln.get("confidence", 0) for ln in last["lines"]]

    res = {"image": name, "median_seconds": round(statistics.median(rep_times), 3),
           "runs": [round(x, 3) for x in rep_times],
           "lines": len(last["lines"]),
           "avg_conf": round(sum(conf) / len(conf), 3) if conf else 0,
           "min_conf": round(min(conf), 3) if conf else 0,
           "low_conf": sum(1 for c in conf if c < 0.8),
           "fields": {}}
    for kind, vals in checks[name].items():
        hit = sum(1 for v in vals if norm(v) in ntxt)
        res["fields"][kind] = {"hit": hit, "total": len(vals),
                               "miss": [v for v in vals if norm(v) not in ntxt]}
    per_image.append(res)

# ---- end-to-end: ดึงปันผล/ภาษีจากข้อความ OCR แล้วเทียบยอดที่บันทึกจริง ----
def extract_div(text):
    lines = [l.strip() for l in text.splitlines() if l.strip()]
    out = []
    for i, ln in enumerate(lines):
        m = re.match(r"^(?:ปันผล|เงินปันผล)\s*([A-Z][A-Z\.]{0,6})$", ln)
        kind = None
        if m:
            kind = "DIV"
            tk = m.group(1)
        else:
            m2 = re.match(r"^ภาษีหัก.*?(?:ปันผล|เงินปันผล)\s*([A-Z][A-Z\.]{0,6})$", ln)
            if m2:
                kind, tk = "WHT", m2.group(1)
        if not kind:
            continue
        amt = dt = tm = None
        for j in range(i, min(i + 6, len(lines))):
            s = lines[j]
            if amt is None:
                a = re.search(r"([\d,]+\.\d{2})\s*USD", s)
                if a and not re.match(r"^ราคา", s):
                    amt = a.group(1).replace(",", "")
            d = re.search(r"(\d{1,2})\s*(ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.)\s*(\d{2})\s*-\s*(\d{1,2}:\d{2}:\d{2})", s)
            if d and dt is None:
                dt = "%s %s %s" % (d.group(1), d.group(2), d.group(3))
                tm = d.group(4)
        if amt and dt:
            out.append((kind, tk, dt, tm, float(amt)))
    return out

pool = {}
for name, txt in texts.items():
    for rec in extract_div(txt):
        pool[rec] = True        # key = (kind,tk,date,time,amount) → ตัดซ้ำข้ามภาพ

divs = [k for k in pool if k[0] == "DIV"]
whts = [k for k in pool if k[0] == "WHT"]
gross = round(sum(k[4] for k in divs), 2)
tax = round(sum(k[4] for k in whts), 2)

# ---- สรุป ----
tot = {"shares": [0, 0], "price": [0, 0], "amount": [0, 0], "date": [0, 0], "status": [0, 0]}
for r in per_image:
    for k, v in r["fields"].items():
        tot[k][0] += v["hit"]; tot[k][1] += v["total"]

doc = {
    "label": LABEL, "model_dir": MODEL, "reps": REPS,
    "load_seconds": round(load_s, 2),
    "images": len(files),
    "seconds_median_per_image": round(statistics.median([r["median_seconds"] for r in per_image]), 3),
    "seconds_mean_per_image": round(statistics.mean(times_all), 3),
    "seconds_total": round(sum(times_all), 1),
    "avg_conf": round(statistics.mean([r["avg_conf"] for r in per_image]), 3),
    "low_conf_lines": sum(r["low_conf"] for r in per_image),
    "field_totals": {k: {"hit": v[0], "total": v[1],
                         "pct": round(100.0 * v[0] / v[1], 2) if v[1] else None} for k, v in tot.items()},
    "dividends_found": len(divs), "wht_found": len(whts),
    "gross_usd": gross, "wht_usd": tax, "net_usd": round(gross - tax, 2),
    "per_image": per_image,
}
io.open(OUT, "w", encoding="utf-8").write(json.dumps(doc, ensure_ascii=False, indent=2))

print("%s: %.2fs/ภาพ (median) · load %.1fs · conf %.3f · ปันผล %d รายการ = %.2f USD · WHT %.2f" % (
    LABEL, doc["seconds_median_per_image"], load_s, doc["avg_conf"], len(divs), gross, tax))
for k, v in doc["field_totals"].items():
    print("   %-7s %4d/%-4d  %.2f%%" % (k, v["hit"], v["total"], v["pct"] or 0))
