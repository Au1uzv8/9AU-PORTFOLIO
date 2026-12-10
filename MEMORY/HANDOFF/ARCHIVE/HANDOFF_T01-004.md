# HANDOFF — ไม้ปัจจุบัน

> จาก: `CODE-01` → ไป: `CODE-01` (session ถัดไป)
> ไม้เลขที่: `T01-004` · เขียนเมื่อ: 2026-12-10 00:17 · ระบบ version: 9.7.30 (deploy แล้ว)
> สั่งด้วยคำว่า `SYNC` เพื่อรับไม้ · ไม้ใบนี้ใช้ได้ครั้งเดียว
> ไม้ก่อนหน้า: `MEMORY/HANDOFF/ARCHIVE/HANDOFF_T01-003.md`
> เอกสารเต็ม: `Context Summary/2026-12-09_Context_Summary_VerdictSizing_S2-S4.md`

## 0) อ่าน 3 บรรทัดนี้ก่อน

1. 9.7.30 ทำงานจริงแล้ว แต่ advisory ยังนับได้ 0 รอบ — HS_SCAN 09/12 มีแต่ P2 ไม่มี P1
2. DAY_TRADE ไม่เคยว่าง: 4 แผน RECORDED อยู่ครบ · คำถามเดิมปิดแล้ว (อ่านพลาดเพราะ limit 10 ตัดแถวว่างท้ายชีต)
3. งานใหม่ O29 จากฝั่ง TRADE ยืนยันแล้ว 3 ข้อ · ห้ามใช้สูตร `netWorth × 25% × 2%` อีก

## 1) งานที่ต้องทำต่อ

| # | งาน | วิธีตรวจ | เกตผ่าน |
|---|---|---|---|
| N1 | เฝ้า advisory 3 รอบ (cron 20:15 · นับเฉพาะรอบที่มี P1) | `action=alertAgent` payload `{"apply":false,"withHs":true}` ดู `sizing.runs` / `sizing.ready` | `ready = true` |
| N2 | ตรวจแผนที่เขียนจริงครั้งแรก เทียบกับ digest advisory | DAY_TRADE: `TIER` · `SHARES` · `STOP` · `RISK_THB` · `SIZE_STATUS` | ตรงกันทุกช่อง |
| N4 | แก้ POLICY §7 TISCO risk 128 → 191 | เอกสาร | ตัวเลขตรงสูตร 12,750 × 1.5% |
| N5 | O29 — Telegram แยกรอบตามตลาด (ดู §1.1) | ข้อความ Telegram 2 รอบ | หัวข้อบอกตลาด · ตัวเลขตรง 747/1,733 |

### 1.1 N5 — O29 Telegram แยกรอบ (ยืนยันโดยพี่อู 2026-12-10 00:10)

ยืนยันแล้ว 3 ข้อ: `R_MULTIPLE` ปล่อยว่าง · แยกรอบตามตาราง · HS scan ต้องมีทั้งสองรอบ

| รอบ | เวลา | เนื้อหาหลัก | ตัดออก |
|---|---|---|---|
| เช้า · ตลาดไทย | 08:45 | แผนไทยค้าง · อายุถือหุ้นไทย · deadline วันนี้ · วงเงินเสี่ยงไทย 747 · HS scan | P/L US |
| ค่ำ · ตลาดสหรัฐ | 20:15 | แผน US ค้าง · P/L US · HS scan · วงเงินเสี่ยงสหรัฐ 1,733 | อายุถือหุ้นไทย |

กติกา: หัวข้อบอกตลาดของรอบ · อีกฝั่งแสดงบรรทัดเดียว · ข้ามวันหยุดของตลาดนั้น · เลิกใช้สูตร `netWorth × 25% × 2%` (ได้ ~1,159 ซึ่งไม่ตรงทั้ง 747 และ 1,733)

รายละเอียดเต็ม: `MEMORY/BACKLOG.md` หัวข้อ O29

## 2) ค่าคงที่ที่วัดได้ ณ วันเขียนไม้

| ค่า | ตัวเลข |
|---|---|
| `action=version` | 9.7.30 (2026-12-10 00:11:50) |
| DAY_TRADE | 4 แผน RECORDED · header 28 คอลัมน์ |
| แผนที่มี | SPCX 07/12 · IREN 07/12 · BKK:DELTA 07/12 · RKLB 09/12 |
| HS_SCAN 2026-12-09 | 2 แถว · QQQ P2 · TSLA P2 · ไม่มี P1 |
| advisory รอบที่นับแล้ว | 0/3 (`sizing = null` เพราะไม่มี P1) |
| ฐานไทยที่ตรึง | ยังไม่มี — รอบแรกที่มี P1 จะเขียน `DT_BASE_DATE` / `DT_BASE_THB` |
| ชุดทดสอบ | 105 เคสผ่าน (29 + 25 + 39 + 12) |
| TASK rows ที่เพิ่ม 09/12 | 4 (9.7.27 · 9.7.28 · 9.7.29 · 9.7.30) |

## 3) กติกาที่ตัดสินแล้ว (ห้ามแก้โดยไม่ถาม)

| # | เรื่อง | คำตอบ |
|---|---|---|
| 1 | `WARN_COUNT` | นับ "เต็มโควตา" — ไม้ที่ทำให้รวมครบ 2 ขึ้นป้ายทันที |
| 2 | ลำดับ status | BLOCKED → WARN_LOT → WARN_COUNT → WARN_EXPOSURE → WARN_TIER → OK |
| 3 | เพดาน Tier | ปัดลงเป็นบาท (13,065) · risk budget ปัดเป็นบาท (280) |
| 4 | stop | ไทย 1.5% · สหรัฐ 4% · เก็บเป็นเปอร์เซ็นต์ |
| 5 | เขียนแผนเมื่อ | `sizing.ready` = advisory ครบ 3 รอบ |
| 6 | เลข version | `APP_VERSION` ที่เดียว |
| 7 | Telegram | แยกรอบไทย 08:45 / สหรัฐ 20:15 · HS scan ทั้งสองรอบ · `R_MULTIPLE` ปล่อยว่าง |
| 8 | วงเงินเสี่ยงวัน | ไทย 747 · สหรัฐ 1,733 แยกกัน ห้ามใช้สูตร 25% × 2% |

## 4) กับดัก

| กับดัก | รายละเอียด |
|---|---|
| `sheetRows limit` | ตัดแถว "ท้าย" ของชีต · ชีตมีแถวว่างต่อท้าย ใช้ limit สูงหรือ `listDayTrade` |
| `action=dayTrade` | ไม่มีใน route — ของจริงคือ `listDayTrade` / `dayTradeStats` |
| รัน apply รัว | แต่ละรอบสร้างแผน EXIT/TRIM จริง และนับรอบโดยไม่มีการเฝ้า |
| version เก่า | ถ้าได้ 9.7.26 = deployment ชี้เวอร์ชันเดิม ไม่ใช่โค้ดผิด |
| ตัวนับไม่ขยับ | รอบที่ไม่มี P1 ไม่นับ — ต้องรอคืนที่มีสัญญาณ |
| ฐานตอน dry-run | dry-run ไม่เขียนฐานลง Properties (ตั้งใจ) |
| ไม้ PENDING | ต้องกรองออกจาก summary/positions/สถิติ |

## 5) ไฟล์ที่แตะรอบนี้

- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.27.gs` · `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.28.gs` · `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.29.gs` · `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.30.gs`
- `tools/test_v9727.js` · `tools/test_v9728.js` · `tools/test_v9729.js` · `tools/test_v9730.js`
- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_V9.7.30_ReleaseNote.md` · `CODE-GS/PORTFOLIO_DB/portfolio_db_v9_7_30_release.json`
- `Context Summary/2026-12-09_Context_Summary_VerdictSizing_S2-S4.md`
- `MEMORY/BACKLOG.md` (O29)

## 6) คำถามที่รอคำตอบ

ไม่มี — ข้อ DAY_TRADE ปิดแล้ว (ข้อมูลอยู่ครบ 4 แผน · เกิดจาก `limit 10` อ่านแถวว่างท้ายชีต)

## 7) ตรวจรับไม้ 4 ข้อ

- [ ] `?action=version` = 9.7.30 หรือใหม่กว่า
- [ ] ไฟล์ใน §5 มีอยู่จริง
- [ ] คำถามค้าง = 0
- [ ] งานถัดไป = N1 advisory (0/3) หรือ N5 ถ้าพี่อูสั่งสลับลำดับ

---

*ไม้จาก CODE-01 · 2026-12-10 00:17*
