# -*- coding: utf-8 -*-
"""เก็บข้อความ OCR ของทุกภาพไว้ใช้วิเคราะห์ซ้ำโดยไม่ต้องรัน OCR ใหม่"""
import os, sys, glob, io
OCRDIR = r"D:\#DEV_BOT\DSH\DSH-Tools\ocr"
MODEL = os.path.join(OCRDIR, "models", "OpenThai2.2-OCR-Text")
sys.path.insert(0, os.path.join(OCRDIR, "pylibs"))
sys.path.insert(0, MODEL)
os.environ.setdefault("OPENVINO_TELEMETRY_DISABLED", "1")
from runtime.line_engine import LineOCR

SRC = r"D:\#DEV_BOT\DSH\9AU-PORTFOLIO\Dime_Slip"
OUT = os.path.join(OCRDIR, "bench", "texts")
os.makedirs(OUT, exist_ok=True)
ocr = LineOCR(MODEL, threads=1)
for p in sorted(glob.glob(os.path.join(SRC, "86*_0.jpg"))):
    n = os.path.basename(p).split("_")[0]
    r = ocr.read(p)
    io.open(os.path.join(OUT, n + ".txt"), "w", encoding="utf-8").write(
        "\n".join("%.2f\t%s" % (l.get("confidence", 0), l["text"]) for l in r["lines"]))
    print(n, len(r["lines"]))
print("done")
