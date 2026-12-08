# PORTFOLIO_DB V9.7.10 — Release Note

วันที่: 2026-12-08
สถานะ: โค้ดพร้อม · **รอ deploy**

## O18 — ด่านตรวจ DEADLINE / วันหยุด

| # | รายการ |
|---|---|
| 1 | ฝังปฏิทินวันหยุดไทย 21 วัน + สหรัฐ 11 วันเต็ม / 2 วันปิดเร็ว |
| 2 | `addDayTrade` ตรวจ DEADLINE ว่าเป็นวันทำการของตลาดนั้น |
| 3 | ถ้าตรงวันหยุด → ปฏิเสธ พร้อมบอกวันทำการถัดไป |
| 4 | `listDayTrade` เพิ่ม `EFFECTIVE_DEADLINE`, `IS_OVERDUE`, `DEADLINE_HOLIDAY` |
| 5 | แหล่งจริง: `POLICY/thai_market_holidays_2026_2027.json` + US |

## P2 (ฝั่ง BE)

| # | รายการ |
|---|---|
| 1 | `EFFECTIVE_DEADLINE` คำนวณตอนอ่าน ไม่เขียนทับ DEADLINE เดิม |
| 2 | `clearDayTrade` ห้ามล้างถ้ามีแถว RECORDED (ต้องส่ง `force=true`) |
| 3 | `dayTradeCron` เตือน "ติ๊ก DONE แล้วแต่ยังไม่มีสลิป >24 ชม." |
| 4 | `dayTradeCron` แจ้งแผนที่ DEADLINE ตกวันหยุด |

## ยังไม่รวมในรุ่นนี้

- gate ฝั่ง `slip_scan.py` (DONE=FALSE → PENDING `DONE_NOT_TICKED`) จะทำพร้อม P3
  เพราะการจับคู่ต้องใช้ parser วันที่ที่ยังแก้ไม่เสร็จ

## ขั้นตอน deploy

1. วาง `PORTFOLIO_DB_Code_V9.7.10.gs` → Deploy New version
2. `?action=version` ต้องได้ 9.7.10
3. ทดสอบ: `addDayTrade` ที่ DEADLINE=2026-12-10 ต้องถูกปฏิเสธ
4. `listDayTrade` ต้องมี `EFFECTIVE_DEADLINE`
5. `clearDayTrade` ต้องปฏิเสธเพราะมี SPCX RECORDED

## ความเสี่ยง

- วันหยุดแก้ได้ที่ JSON + ฝังใน Code.gs (ต้องอัปเดตทั้งคู่)
- ถ้า `verified=false` ในอนาคต ให้ fallback ข้ามเสาร์–อาทิตย์ (ยังไม่ใช้ในรุ่นนี้)
