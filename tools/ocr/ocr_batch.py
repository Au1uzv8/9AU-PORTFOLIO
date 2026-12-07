# -*- coding: utf-8 -*-
"""รัน OCR ทั้งโฟลเดอร์สลิป -> ข้อความดิบต่อภาพ + ตัวชี้วัดคุณภาพ"""
import os, sys, time, io, json, glob, re

OCRDIR = r"D:\#DEV_BOT\DSH\DSH-Tools\ocr"
MODEL = os.path.join(OCRDIR, "models", "OpenThai2.2-OCR-Text")
sys.path.insert(0, os.path.join(OCRDIR, "pylibs"))
sys.path.insert(0, MODEL)
os.environ.setdefault("OPENVINO_TELEMETRY_DISABLED", "1")

from runtime.line_engine import LineOCR

SRC = r"D:\#DEV_BOT\DSH\9AU-PORTFOLIO\Dime_Slip"
OUT = os.path.join(SRC, "KB", "ocr_raw")
os.makedirs(OUT, exist_ok=True)

KB = json.load(io.open(os.path.join(SRC, "KB", "dime_slips.json"), encoding="utf-8"))

ocr = LineOCR(MODEL, threads=1)
files = sorted(glob.glob(os.path.join(SRC, "86*_0.jpg")))
times, report = [], []
alltext = {}

for p in files:
    name = os.path.basename(p).split("_")[0]
    t0 = time.time()
    r = ocr.read(p)
    dt = time.time() - t0
    times.append(dt)
    lines = r["lines"]
    txt = "\n".join(ln["text"] for ln in lines)
    alltext[name] = txt
    io.open(os.path.join(OUT, name + ".txt"), "w", encoding="utf-8").write(
        "\n".join("%.2f\t%s" % (ln.get("confidence", 0), ln["text"]) for ln in lines))
    conf = [ln.get("confidence", 0) for ln in lines]
    report.append({
        "image": name, "lines": len(lines), "seconds": round(dt, 2),
        "avg_confidence": round(sum(conf) / len(conf), 3) if conf else 0,
        "min_confidence": round(min(conf), 3) if conf else 0,
        "low_conf_lines": sum(1 for c in conf if c < 0.80),
    })
    print("%s  %4d บรรทัด  %5.2fs  avg=%.3f  ต่ำกว่า0.80=%d" % (
        name, len(lines), dt, report[-1]["avg_confidence"], report[-1]["low_conf_lines"]))

# ตรวจว่าเลขหุ้นจาก KB ปรากฏในข้อความ OCR ของภาพต้นทางหรือไม่
hits = miss = 0
misses = []
for row in KB["rows"]:
    if not row.get("shares"):
        continue
    imgs = str(row["source_images"]).split(",")
    s = ("%.7f" % row["shares"]).rstrip("0").rstrip(".")
    found = any(s in alltext.get(i, "") or s.replace(".", ",") in alltext.get(i, "") for i in imgs)
    if found:
        hits += 1
    else:
        miss += 1
        misses.append("%s %s %s" % (row["id"], row["ticker"], s))

summary = {
    "images": len(files),
    "total_seconds": round(sum(times), 2),
    "avg_seconds_per_image": round(sum(times) / len(times), 2),
    "max_seconds": round(max(times), 2),
    "share_number_hits": hits,
    "share_number_miss": miss,
    "miss_list": misses[:20],
}
io.open(os.path.join(OUT, "_ocr_quality.json"), "w", encoding="utf-8").write(
    json.dumps({"summary": summary, "per_image": report}, ensure_ascii=False, indent=2))

print("\nรวม %.2fs · เฉลี่ย %.2fs/ภาพ · เลขหุ้นตรง %d / พลาด %d" % (
    summary["total_seconds"], summary["avg_seconds_per_image"], hits, miss))
for m in misses:
    print("  miss:", m)
