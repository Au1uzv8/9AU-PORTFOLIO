# -*- coding: utf-8 -*-
"""Backfill ชีต Memory 14 คำสั่ง + ทดสอบ ACTIVE"""
import io, json, ssl, time, urllib.request, urllib.parse

SEC = r"D:\#DEV_BOT\DSH\.secrets\portfolio_token.txt"
API = ("https://script.google.com/macros/s/"
       "AKfycbw_P74pybIzkQ0SSa0RuO8lFgjbgDh5KSerIoL9NcNR1IVAOJ0Jyz3Vb4-khVlsEfNN/exec")
TOK = [l.strip() for l in io.open(SEC, encoding="utf-8") if l.strip() and not l.startswith("#")][0]

def call(action, payload=None):
    q = {"action": action, "token": TOK}
    if payload is not None:
        q["payload"] = json.dumps(payload, ensure_ascii=False)
    u = API + "?" + urllib.parse.urlencode(q)
    req = urllib.request.Request(u, headers={"User-Agent": "DSH-memory/1.0"})
    with urllib.request.urlopen(req, timeout=90, context=ssl.create_default_context()) as r:
        d = json.loads(r.read().decode("utf-8"))
    if not d.get("ok"):
        raise RuntimeError(d.get("error"))
    return d.get("data")

CMDS = [
    ("End Topic", "ปิดหัวข้อ: Context Summary + แถวงาน", "AGENTS §8"),
    ("End Session", "Handover + งานค้าง + ปิด session", "AGENTS §8"),
    ("บันทึกลง Memory", "เขียนความรู้ลง MEMORY/ (.md+.json)", "MEMORY"),
    ("Pin", "ล็อกกฎ/ข้อห้ามลง AGENTS.md", "AGENTS §10"),
    ("Unpin", "ปลดกฎที่เลิกใช้ + mark inactive", "ใหม่"),
    ("Review Memory", "ตรวจกฎซ้ำ/ล้าสมัย เสนอปรับ", "ใหม่"),
    ("ตรวจสลิป", "OCR สลิปใหม่ + เขียน PENDING", "SLIP_TOOLS"),
    ("ปิดงานตรวจ", "ยืนยัน PENDING + rotation", "SLIP_TOOLS"),
    ("เทียบ Dime", "กระทบยอดหุ้น/ต้นทุน/ปันผล", "ใหม่"),
    ("ทบทวนค่าธรรมเนียม", "เทียบ fee engine กับสลิป", "ใหม่"),
    ("Snapshot", "บันทึกมูลค่าพอร์ตวันนี้", "UI"),
    ("Backup", "สำรองข้อมูลก่อนงานเสี่ยง", "DSH-Tools"),
    ("ตรวจเวอร์ชัน", "ตรวจ FE/BE ที่ deploy จริง", "V9.7.0"),
    ("Ensure Columns", "สร้างคอลัมน์ที่ระบบต้องใช้", "V9.7.0"),
]

print("version:", call("version")["version"])
added = skipped = 0
for cmd, desc, src in CMDS:
    r = call("memoryAdd", {"command": cmd, "description": desc, "source": src})
    if r.get("added"):
        added += 1
    else:
        skipped += 1
        print("  ซ้ำ:", cmd)
    time.sleep(0.25)
print("เพิ่ม %d · ซ้ำ %d" % (added, skipped))

rows = call("memoryList") or []
print("\nทะเบียน Memory: %d แถว" % len(rows))
for r in rows:
    print("  %-22s %-18s %-6s %-12s %s" % (
        r.get("ID"), str(r.get("COMMAND"))[:18],
        "ACTIVE" if r.get("ACTIVE") is True or str(r.get("ACTIVE")).upper() == "TRUE" else "OFF",
        str(r.get("CAPTURED AT"))[:10], str(r.get("SOURCE"))[:20]))

# ทดสอบปิด/เปิด
print("\nทดสอบ: ปิดใช้งาน 'Review Memory'")
r = call("memorySetActive", {"command": "Review Memory", "active": False, "reason": "ทดสอบระบบ"})
print("  ->", r)
rows2 = call("memoryList") or []
row = [x for x in rows2 if str(x.get("COMMAND")) == "Review Memory"][0]
print("  สถานะหลังปิด:", row.get("ACTIVE"), "· DEACTIVATED:", row.get("DEACTIVATED AT"), "· REASON:", row.get("REASON"))

print("ทดสอบ: เปิดกลับ")
r = call("memorySetActive", {"command": "Review Memory", "active": True})
print("  ->", r)
rows3 = call("memoryList") or []
row3 = [x for x in rows3 if str(x.get("COMMAND")) == "Review Memory"][0]
print("  สถานะสุดท้าย:", row3.get("ACTIVE"), "· จำนวนแถวยังเป็น", len(rows3))
