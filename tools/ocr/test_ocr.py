# -*- coding: utf-8 -*-
"""ทดสอบ OpenThai OCR กับภาพสลิป Dime (backend: OpenVINO)"""
import os, sys, time, io

OCRDIR = r"D:\#DEV_BOT\DSH\DSH-Tools\ocr"
MODEL = os.path.join(OCRDIR, "models", "OpenThai2.2-OCR-Text")
sys.path.insert(0, os.path.join(OCRDIR, "pylibs"))
sys.path.insert(0, MODEL)
os.environ.setdefault("OPENVINO_TELEMETRY_DISABLED", "1")

from runtime.line_engine import LineOCR

img = sys.argv[1] if len(sys.argv) > 1 else r"D:\#DEV_BOT\DSH\9AU-PORTFOLIO\Dime_Slip\86241_0.jpg"

t0 = time.time()
ocr = LineOCR(MODEL, threads=1)
t1 = time.time()
r = ocr.read(img)
t2 = time.time()

print("load=%.2fs  read=%.2fs  lines=%d" % (t1 - t0, t2 - t1, len(r.get("lines", []))))
print("-" * 60)
out = ["%.2f\t%s" % (ln.get("confidence", 0), ln.get("text", "")) for ln in r["lines"]]
txt = "\n".join(out)
io.open(r"D:\#DEV_BOT\DSH\_tmp_ocr_test.txt", "w", encoding="utf-8").write(txt)
print(txt)
