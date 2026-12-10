# HANDOFF — ไม้ปัจจุบัน

> จาก: `CODE-03` → ไป: `CODE-03` (session ถัดไป)
> ไม้เลขที่: `T01-006` · เขียนเมื่อ: 2026-12-11 00:05 · ระบบ version: 9.7.34 (deploy แล้ว)
> scope: `code` — SYNC ใน session นี้รับเฉพาะไม้ฝั่ง CODE
> สั่งด้วยคำว่า `SYNC` เพื่อรับไม้ · ไม้ใบนี้ใช้ได้ครั้งเดียว
> ไม้ก่อนหน้า: `MEMORY/HANDOFF/ARCHIVE/HANDOFF_T01-005.md`
> เอกสารเต็ม: `Context Summary/2026-12-10_Context_Summary_HolidayGate_SlipRules.md`

## 0) อ่าน 3 บรรทัดนี้ก่อน

1. 9.7.34 deploy แล้ว · 3 ไม้ · Telegram 1 ข้อความต่อรอบ · HS scan ก่อนวันหยุด
2. ตรวจสลิปต้องดู Check Box DONE ใน DAY_TRADE ก่อน + เติม 10 ฟิลด์ให้ครบก่อนย้ายไฟล์
3. รอบ 20:15 ของ 10/12 ยังไม่ได้ตรวจข้อความ — งานแรกของ session ถัดไปคือ N5

## 1) งานที่ต้องทำต่อ

| # | งาน | วิธีตรวจ | เกตผ่าน |
|---|---|---|---|
| N5 | ตรวจข้อความ Telegram รอบ 20:15 (10/12) | `action=listTelegramLog` หรืออ่าน TELEGRAM_LOG | 1 ข้อความ · มี HS line · ไม่มีข้อความซ้ำจาก Agent |
| N1 | เฝ้า advisory 3 รอบ | `action=alertAgent` payload `{"apply":false,"withHs":true}` ดู `sizing.runs` | `ready = true` |
| N2 | ตรวจแผนเขียนจริงเทียบ advisory | DAY_TRADE: `TIER` · `SHARES` · `STOP` · `RISK_THB` · `SIZE_STATUS` | ตรงทุกช่อง |
| O25 | `R-H52` วันละครั้ง → 9.7.35 | cooldown 1,440 นาที หรือ guard ต่อวัน | ยิงไม่เกิน 1 ครั้ง/วัน |
| O26 | ปรับ fee engine ให้ตรงสลิป | เก็บสลิปเพิ่ม 2–3 ใบ · เทียบ commission/VAT/market/TAF | ต่าง ≤ 0.01 |

## 2) ค่าที่วัดได้ ณ วันเขียนไม้

| ค่า | ตัวเลข |
|---|---|
| `action=version` | 9.7.34 (10/12 11:17:37) |
| `alertDiagnostics.version` | 9.7.34 (ยืนยันแล้ว) |
| DAY_TRADE | 5 แผน · 4 RECORDED + 1 RECORDED วันนี้ |
| SPCX คงเหลือ | 3.8303 หุ้น |
| sellUSD | 1,238.65 |
| netWorthTHB | 232,066.60 |
| ชุดทดสอบ | 192 เคส (v9727–v9734) |
| git HEAD | `bf0676c` |
| SLIP INBOX / VALID | 0 / 25 |

## 3) กติกาที่ตัดสินแล้ว (ห้ามแก้โดยไม่ถาม)

| # | เรื่อง | คำตอบ |
|---|---|---|
| 1 | จำนวนไม้พร้อมกัน | 3 (exposure 70% ยังคุม) |
| 2 | Telegram | 1 ข้อความต่อรอบ · ตัด 4,000 ตัวอักษร |
| 3 | วันหยุด | HS scan ก่อนเช็ควันหยุด · ไม่ส่ง digest |
| 4 | หน้าต่างแจ้งเตือน US | 90 นาที (21:30–23:00 / 20:30–22:00) |
| 5 | R_MULTIPLE | เว้นว่าง (O31) |
| 6 | ตรวจสลิป | DAY_TRADE DONE ก่อน · ครบ 10 ฟิลด์ก่อนย้ายไฟล์ |
| 7 | O30 | ปิด WONTFIX |

## 4) กับดัก

| กับดัก | รายละเอียด |
|---|---|
| อ่านสลิปผิดฝั่ง | ตัวแดง = ขาย · ถ้าไม่ชัดให้ถามก่อนบันทึก |
| ค่าธรรมเนียม | engine ปัดขึ้น + TAF 0.01 ทำให้ต่างสลิป 0.02 |
| `sheetRows limit` | ตัดแถวท้ายชีต · DAY_TRADE มีแถวว่างต่อท้าย |
| `action=dayTrade` | ไม่มีใน route · ใช้ `listDayTrade` |
| วันหยุดไทย | รอบเช้าข้ามทั้งรอบ แต่ HS scan ยังทำงาน |
| R-H52 | ยังย้ำได้หลายครั้ง/วันจนแก้ O25 |

## 5) ไฟล์ที่แตะรอบนี้

- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.32.gs` · `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.33.gs` · `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.34.gs`
- `POLICY/VERDICT_SIZING_2026-12-09.md` · `POLICY/verdict_sizing_2026-12-09.json`
- `MEMORY/BACKLOG.md` · `MEMORY/DAYTRADE/RULES.md`
- `SLIP_TOOLS/README.md` · `SLIP_TOOLS/README.json`
- `Context Summary/2026-12-10_Context_Summary_HolidayGate_SlipRules.md` · `Context Summary/INDEX.md`

## 6) คำถามที่รอคำตอบ

ไม่มี

## 7) ตรวจรับไม้ 4 ข้อ

- [ ] `?action=version` = 9.7.34 หรือใหม่กว่า
- [ ] ไฟล์ใน §5 มีอยู่จริง
- [ ] คำถามค้าง = 0
- [ ] งานถัดไป = N5 ตรวจข้อความ Telegram รอบ 20:15

---

*ไม้จาก CODE-03 · 2026-12-11 00:05*
