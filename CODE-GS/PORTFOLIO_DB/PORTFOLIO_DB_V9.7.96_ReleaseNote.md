# Release Note — PORTFOLIO_DB v9.7.96 (D25 ลด noise ข้อความ Telegram)

- วันที่: 2026-12-29 · ต่อจาก 9.7.95 · อนุมัติพี่อู "ทำทั้งหมด R1–R4"
- ที่มา: ข้อความรอบค่ำ 29/12 ยาวเกิน 1 หน้าจอ — แผนค้างซ้ำ 6 แถว (ชุด 23/12, 24/12, 28/12) + ค้างส่ง 3 รายการข้อความเต็ม + Gatekeeper 2 บรรทัด ⛔

## สิ่งที่ทำ

| # | เรื่อง | รายละเอียด |
|---|---|---|
| R1 | Auto-supersede | `supersedeOldPlans_(ticker, action, newDateKey)` เรียกหลัง agentPlan_ สร้างแผนสำเร็จ → แผน PLANNED วันก่อนของ ticker+action เดียวกันถูกตั้ง STATUS = `SUPERSEDED` · เพิ่ม `dayTradeExpireOld_` (route `dayTradeExpireOld`) สำหรับเก็บกวาดครั้งเดียว: เก็บแผนใหม่สุดต่อ ticker+action แล้วปิดที่เหลือ |
| R2 | ย่อคิว | `compactQueueLines_` — ค้างส่งเหลือ `• JEPI R-H52: ใกล้ 52W High — เตรียม Partial TP` (ตัด HTML, ตัดส่วนราคา, จำกัด 64 ตัวอักษร) ใช้ทั้ง cron และ previewRound |
| R3 | โฟกัส digest | `dtDigest_` แสดง `📋 แผนวันนี้ N รายการ` (เฉพาะ DATE = วันนี้ สูงสุด 4) · แผนเก่าแสดงแค่ `📋 ค้างก่อนหน้า N รายการยังไม่ปิด` · cron/preview ไม่ต่อ rbLines ซ้ำอีก |
| R4 | Gatekeeper 1 บรรทัด | `🔎 ด่านคุณภาพ (shadow ยังไม่บล็อก): SPGP EXIT 5/6 ✗ (G6) · SPGP BUY 5/7 ✗ (G4,G6)` — เลิกใช้ ⛔ ในโหมด shadow (ใช้ ✗) |

## หลัง deploy ต้องทำ

1. `dayTradeExpireOld` → ปิดแผนซ้ำเก่าเป็น SUPERSEDED (คาด 5 แถว: QQQI EXIT/BUY 23/12, JEPI TRIM 24/12+28/12, SPGP EXIT/BUY 28/12)
2. `previewRound PM` → ดูข้อความใหม่
3. ตรวจ listDayTrade: คงเหลือ PLANNED = QQQI EXIT/BUY 24/12 · JEPI TRIM 29/12 · SPGP EXIT/BUY 29/12 (5)

## ผลทดสอบ

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js` | 138 passed · 0 failed |
| `tools/test_v9764.js V9.7.96` | 37 passed · 0 failed |
| `node --check` | ผ่าน |

## ความเสี่ยง

- STATUS ใหม่ `SUPERSEDED` — ตัวกรอง open ของ digest/gate ใช้ STATUS PLANNED จึงตัดออกถูกต้อง · หน้าเว็บ Day Trade แสดง badge ตามค่า STATUS ตรง ๆ
- ถ้าแผนเก่าถูกปิด=SUPERSEDED จะไม่ถูกนับเป็นแผนค้าง/โควตา แต่ยังเก็บประวัติในชีต
