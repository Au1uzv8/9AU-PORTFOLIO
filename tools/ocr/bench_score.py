# -*- coding: utf-8 -*-
"""ให้คะแนน OCR จากข้อความที่เก็บไว้ — เทียบแบบตัวเลข (float) และแบบตัวอักษร"""
import io, json, os, re, math, glob

OCRDIR = r"D:\#DEV_BOT\DSH\DSH-Tools\ocr"
TXT = os.path.join(OCRDIR, "bench", "texts")
SRC = r"D:\#DEV_BOT\DSH\9AU-PORTFOLIO\Dime_Slip"
KB = json.load(io.open(os.path.join(SRC, "KB", "dime_slips.json"), encoding="utf-8"))

MON = ["", "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."]

def date_token(iso):
    y, m, d = int(iso[:4]), int(iso[5:7]), int(iso[8:10])
    return "%d %s %d" % (d, MON[m], y + 543 - 2500)

def ocr_norm(s):
    s = s.replace("O", "0").replace("o", "0").replace("I", "1").replace("l", "1")
    return s.replace("−", "-").replace("–", "-").replace("—", "-")

def dec_floats(text, normalize):
    s = ocr_norm(text) if normalize else text
    s = s.replace("−", "-").replace("–", "-")
    toks = re.findall(r"-?\d[\d,]*\.\d{1,7}", s)
    return {round(float(t.replace(",", "")), 7) for t in toks}

texts = {}
for p in sorted(glob.glob(os.path.join(TXT, "*.txt"))):
    texts[os.path.basename(p)[:-4]] = io.open(p, encoding="utf-8").read()

exp = {}
for row in KB["rows"]:
    for img in str(row["source_images"]).split(","):
        img = img.strip()
        e = exp.setdefault(img, {"shares": set(), "price": set(), "amount": set(), "date": set(), "status": set()})
        if row.get("shares"):
            e["shares"].add(round(float(row["shares"]), 7))
        if row.get("price"):
            e["price"].add(round(float(row["price"]), 7))
        if row.get("amount"):
            e["amount"].add(round(abs(float(row["amount"])), 7))
        e["date"].add(date_token(row["datetime"][:10]))
        if row["status"] != "FILLED":
            e["status"].add("ยกเลิก" if row["status"] == "CANCELLED" else "หมดอายุ")

def score(normalize):
    tot = {k: [0, 0] for k in ("shares", "price", "amount", "date", "status")}
    misses, per = [], {}
    for img, e in sorted(exp.items()):
        txt = texts.get(img, "")
        dec = dec_floats(txt, normalize)
        nt = ocr_norm(txt) if normalize else txt
        ns = nt.replace(" ", "").replace(",", "")
        r = {}
        for kind, vals in e.items():
            hit = 0
            for v in vals:
                if kind in ("date", "status"):
                    ok = v.replace(" ", "") in ns
                elif kind == "amount":
                    ok = any(abs(abs(f) - v) < 5e-7 for f in dec)
                elif kind == "shares":
                    ok = any(abs(f - v) < 5e-7 for f in dec) or \
                         re.search(r"(?<![\d.])" + re.escape(("%g" % v)) + r"(?![\d.])", nt) is not None
                else:
                    ok = any(abs(f - v) < 5e-7 for f in dec)
                if ok:
                    hit += 1
                else:
                    misses.append((img, kind, v))
            r[kind] = {"hit": hit, "total": len(vals)}
            tot[kind][0] += hit
            tot[kind][1] += len(vals)
        per[img] = r
    return per, tot, misses

per_raw, tot_raw, miss_raw = score(False)
per_norm, tot_norm, miss_norm = score(True)

def extract(text):
    lines = [l.split("\t", 1)[-1].strip() for l in text.splitlines() if l.strip()]
    out = []
    for i, ln in enumerate(lines):
        is_wht = "ภาษี" in ln
        is_div = (not is_wht) and ln.startswith("ป") and "ผล" in ln
        if not (is_div or is_wht):
            continue
        amt = dt = tm = None
        for j in range(i, min(i + 6, len(lines))):
            s = lines[j]
            s2 = ocr_norm(s)
            if amt is None and not s.startswith("ราคา"):
                a = re.search(r"(-?\d[\d,]*\.\d{2})\s*(USD|บาท)", s2)
                if a:
                    amt = float(a.group(1).replace(",", ""))
            d = re.search(r"(\d{1,2})\s*(ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.)\s*(\d{2})\s*-\s*(\d{1,2}:?\d{2}:?\d{2})", s)
            if d and dt is None:
                dt = "%s %s %s" % (d.group(1), d.group(2), d.group(3))
                tm = d.group(4).replace(":","")
        if amt is not None and dt:
            out.append(("WHT" if is_wht else "DIV", dt, tm, amt))
    return out

pool = {}
for t in texts.values():
    for rec in extract(t):
        pool[rec] = True
divs = [k for k in pool if k[0] == "DIV"]
whts = [k for k in pool if k[0] == "WHT"]
gross = round(sum(k[3] for k in divs), 2)
tax = round(sum(abs(k[3]) for k in whts), 2)

def wilson(k, n, z=1.96):
    if n == 0: return (0, 0)
    p = k / n
    dd = 1 + z * z / n
    c = (p + z * z / (2 * n)) / dd
    h = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / dd
    return (max(0, c - h), min(1, c + h))

out = {
    "texts": len(texts),
    "raw": {k: {"hit": v[0], "total": v[1]} for k, v in tot_raw.items()},
    "normalized": {k: {"hit": v[0], "total": v[1]} for k, v in tot_norm.items()},
    "raw_total": [sum(v[0] for v in tot_raw.values()), sum(v[1] for v in tot_raw.values())],
    "norm_total": [sum(v[0] for v in tot_norm.values()), sum(v[1] for v in tot_norm.values())],
    "misses_raw": miss_raw,
    "misses_normalized": miss_norm,
    "per_image": per_norm,
    "dividends": {"found": len(divs), "gross_usd": gross, "wht_found": len(whts),
                  "wht_usd": tax, "net_usd": round(gross - tax, 2),
                  "items": sorted([list(k) for k in pool])},
}
io.open(os.path.join(OCRDIR, "bench", "score.json"), "w", encoding="utf-8").write(
    json.dumps(out, ensure_ascii=False, indent=2))

print("RAW  %d/%d = %.2f%%" % (out["raw_total"][0], out["raw_total"][1], 100 * out["raw_total"][0] / out["raw_total"][1]))
print("NORM %d/%d = %.2f%%" % (out["norm_total"][0], out["norm_total"][1], 100 * out["norm_total"][0] / out["norm_total"][1]))
for k in ("shares", "price", "amount", "date", "status"):
    r1, r2 = tot_raw[k], tot_norm[k]
    print("  %-7s raw %3d/%-3d  norm %3d/%-3d" % (k, r1[0], r1[1], r2[0], r2[1]))
print("DIV %d gross=%.2f | WHT %d tax=%.2f | net=%.2f" % (len(divs), gross, len(whts), tax, gross - tax))
print("misses (normalized):")
for m in miss_norm:
    print("   ", m[0], m[1], m[2])
