# Context Summary — 2026-12-06 · SLIP Pipeline, Memory Sheet, SITE_MAP

> หัวข้อ: ระบบอ่านสลิป Dime จากโฟลเดอร์ + ทะเบียนคำสั่ง + แผนผังเว็บ + แก้ป้าย version
> Versions: BE 9.7.0 · 9.7.1 (deploy ครบ) · FE badge patch
> Commits: `2a1586f` · `682ebb4` · `9c69387` · `23cdad3` · `a87d3a5` · `f246aee`

---

## 1) SLIP_INBOX — วงจรอ่านสลิปบน PC

```
วางไฟล์ใน 9AU-PORTFOLIO\SLIP_INBOX (แบน ไม่มีโฟลเดอร์ย่อย)
   → "ตรวจสลิป"   python SLIP_TOOLS\slip_scan.py --apply
   → "ปิดงานตรวจ" python SLIP_TOOLS\slip_review.py --approve-all
```

| ไฟล์ | หน้าที่ |
|---|---|
| `slip_scan.py` | สแกน → OCR → parse → dedupe → เขียนแถว `reviewStatus=PENDING` |
| `slip_review.py` | แสดงรายการค้าง · ยืนยัน · ปฏิเสธ · สร้าง rotation |
| `.slip_state.json` | ทะเบียน hash ไฟล์ที่ประมวลผลแล้ว |
| `last_scan.json` · `slip_scan.log` · `review_log.jsonl` | ผลละเอียด · ประวัติ · audit |

## 2) กันซ้ำ 3 ชั้น (ทดสอบจริง 24 ไฟล์ → ใหม่ 0)

| ชั้น | วิธี |
|---|---|
| ไฟล์ | SHA-256 เทียบ state |
| รายการเทรด | วันที่ ±1 วัน + จำนวนหุ้นคลาด ≤ 1e-7 |
| ชื่อ ticker | เทียบรายชื่อที่รู้จัก + ใช้จำนวนหุ้น/ยอดเงินเป็นหลักฐาน (แก้ OQQQl→QQQI ได้) |
| ปันผล | gross − WHT = net เทียบ CASHFLOW · ยอมรับวันที่ต่าง 62 วัน พร้อมติดธง |

## 3) V9.7.0 — reviewStatus + action ใหม่

| # | รายการ |
|---|---|
| 1 | คอลัมน์ `reviewStatus` ใน TRADES · THAI_TRADES · CASHFLOW (ว่าง = อนุมัติ · PENDING · OK) |
| 2 | `ensureReviewColumns_` + `ensureColumnsAll_` |
| 3 | action `version` · `ensureColumns` |
| 4 | `ping` แก้จาก 9.5.0 → 9.7.x |

## 4) V9.7.1 — ชีต Memory (ทะเบียนคำสั่ง)

| รายการ | รายละเอียด |
|---|---|
| ชีต | `Memory` 9 คอลัมน์ · ไม่ผูก gviz · ไม่แสดงบนเว็บ |
| action | `memoryAdd` (กันซ้ำด้วย COMMAND) · `memoryList` · `memorySetActive` |
| กฎ | ACTIVE = true เมื่อสร้าง · เลิกใช้ให้ active:false + reason · **ห้ามลบแถว** |
| Backfill | 14 คำสั่งที่ใช้ซ้ำได้ (ตัดงานครั้งเดียวออก) |
| กฎใน AGENTS | §11 — ทุกครั้งที่สั่ง "บันทึกลง Memory" ต้องเรียก `memoryAdd` |

## 5) แก้ป้าย version (FE)

พบ 2 บั๊กในตัวอ่านค่า

| # | ปัญหา | ผล | แก้ |
|---|---|---|---|
| 1 | `MyAssets.html` อ่านหัวตารางจาก `rows[0]` | หา VERSION ไม่เจอ → ใช้ default | อ่านจาก `table.cols[].label` |
| 2 | ตรวจ BE ด้วย `/code\.gs/` | ไฟล์ `..._Code_V9.6.1.gs` ไม่เข้าเงื่อนไข → BE ค้าง | ใช้ `/\.gs\b/` + ตัด prefix V |

ป้าย version อ่านจาก **แท็บ TASK** ไม่ใช่ git → ต้องมีแถว TASK ทุกครั้งที่ออกเวอร์ชัน

## 6) SITE_MAP

| ไฟล์ | เนื้อหา |
|---|---|
| `SITE_MAP.md` | แผนผังข้อความ index → 11 หน้า + 8 แท็บ + 3 iframe + ชั้นข้อมูล |
| `SITE_MAP.json` | pages · tabs · iframes · nav · api ต่อหน้า |
| `DSH-Tools\site-scan\` | `scan_site.py` · `scan_tabs.py` · `scan_api.py` · `audit_html.py` |

ข้อเท็จจริงที่ยืนยัน: ทุกหน้าใช้ nav 7 ปุ่มร่วมกัน · `MyAssets_Task.html` เป็นข้อความอธิบาย ไม่ใช่ link ตาย

## 7) ข้อมูลคลาดที่ระบบตรวจพบ (ยังไม่แก้)

| # | เรื่อง |
|---|---|
| 1 | ปันผล QQQ 10 ก.ค. → CASHFLOW บันทึก 10 ส.ค. |
| 2 | ปันผล QQQI 18 ก.ย. → net 5.92 vs slip gross 6.96 (ภาษีอยู่คนละภาพ) |
| 3 | 1 แถวอ่านไม่ครบ (TSLA ใน 86248 ถูกตัดขอบจอ) — ไม่เขียนลงชีต |

## 8) งานค้างของหัวข้อนี้

| # | งาน |
|---|---|
| 1 | HTML Assets Cleanup — อนุมัติแผนแล้ว ยังไม่เริ่ม (รอ full access) |
| 2 | Folder บวม — งานที่ 2 แยกต่างหาก |
| 3 | ถ้าต้องการ UI ตรวจสลิปบนเว็บ (ไม่ใช้ CLI) |

*สร้างโดย DSH · 2026-12-06*
