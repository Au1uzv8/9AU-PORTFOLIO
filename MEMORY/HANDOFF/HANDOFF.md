# HANDOFF — ไม้ปัจจุบัน

> จาก: `CODE-01` → ไป: `CODE-01` (session ถัดไป)
> ไม้เลขที่: `T01-005` · เขียนเมื่อ: 2026-12-10 08:05 · ระบบ version: 9.7.31 (deploy แล้ว)
> scope: `code` — SYNC ใน session นี้รับเฉพาะไม้ฝั่ง CODE
> สั่งด้วยคำว่า `SYNC` เพื่อรับไม้ · ไม้ใบนี้ใช้ได้ครั้งเดียว
> ไม้ก่อนหน้า: `MEMORY/HANDOFF/ARCHIVE/HANDOFF_T01-004.md`
> ไม้ฝั่ง KB แยกที่: `MEMORY/HANDOFF/KB/HANDOFF_K01-001.md`
> เอกสารเต็ม: `Context Summary/2026-12-09_Context_Summary_VerdictSizing_S2-S4.md`

## 0) อ่าน 3 บรรทัดนี้ก่อน

1. 9.7.31 deploy แล้วจริง (`?action=version` = 9.7.31) · advisory ยัง 0/3
2. ไม้ KB `K01-001` แยกออกไปที่ `MEMORY/HANDOFF/KB/` แล้ว — ไฟล์นี้เป็นของ CODE เท่านั้น
3. วันนี้ 2026-12-10 ตลาดไทยหยุด (วันรัฐธรรมนูญ) → รอบเช้า 08:45 จะไม่ส่งข้อความ

## 1) งานที่ต้องทำต่อ

| # | งาน | วิธีตรวจ | เกตผ่าน |
|---|---|---|---|
| N1 | เฝ้า advisory 3 รอบ (รอบที่มี P1 เท่านั้น) | `action=alertAgent` payload `{"apply":false,"withHs":true}` ดู `sizing.runs` / `sizing.ready` | `ready = true` |
| N2 | ตรวจแผนที่เขียนจริงครั้งแรก เทียบ digest advisory | DAY_TRADE: `TIER` · `SHARES` · `STOP` · `RISK_THB` · `SIZE_STATUS` | ตรงกันทุกช่อง |
| N5 | O29 Telegram แยกรอบ — โค้ด 9.7.31 deploy แล้ว | ข้อความรอบ 20:15 วันนี้ | หัวข้อบอกตลาด · 747/1,733 · HS scan |

N4 (POLICY TISCO 128→191) ปิดแล้ว 2026-12-10 · O31 (R_MULTIPLE เว้นว่าง) บันทึกใน BACKLOG แล้ว

## 2) ค่าคงที่ที่วัดได้ ณ วันเขียนไม้

| ค่า | ตัวเลข |
|---|---|
| `action=version` | 9.7.31 (2026-12-10 00:32:16) |
| `action=ping` | 9.7.31 (00:32:18) |
| DAY_TRADE | 4 แผน RECORDED · 28 คอลัมน์ |
| HS_SCAN 09/12 | 2 แถว · QQQ P2 · TSLA P2 · ไม่มี P1 |
| advisory | 0/3 (`sizing = null`) |
| ชุดทดสอบ | 141 เคส (29 + 25 + 39 + 13 + 35) |
| git HEAD 9AU-PORTFOLIO | `30ef5ac` (docs เท่านั้น — ไฟล์ .gs ยัง untracked) |
| ไม้ KB | `MEMORY/HANDOFF/KB/HANDOFF_K01-001.md` แยกแล้ว |

## 3) กติกาที่ตัดสินแล้ว (ห้ามแก้โดยไม่ถาม)

| # | เรื่อง | คำตอบ |
|---|---|---|
| 1 | `WARN_COUNT` | นับ "เต็มโควตา" |
| 2 | ลำดับ status | BLOCKED → WARN_LOT → WARN_COUNT → WARN_EXPOSURE → WARN_TIER → OK |
| 3 | เพดาน Tier | ปัดลงเป็นบาท · risk budget ปัดเป็นบาท |
| 4 | stop | ไทย 1.5% · สหรัฐ 4% |
| 5 | เขียนแผนเมื่อ | `sizing.ready` = advisory ครบ 3 รอบ |
| 6 | version | `APP_VERSION` ที่เดียว |
| 7 | Telegram | แยกรอบไทย 08:45 / สหรัฐ 20:15 · HS scan ทั้งสองรอบ |
| 8 | SYNC | ใช้เฉพาะ CODE↔TRADE · ไม้แยกตาม scope (2026-12-10) |
| 9 | R_MULTIPLE | เว้นว่างจนมีสูตร R (O31) |

## 4) กับดัก

| กับดัก | รายละเอียด |
|---|---|
| SYNC ผิด scope | ถ้าไม้ที่อ่านมี `scope` ไม่ใช่ code → หยุด รายงาน ไม่ประกาศรับไม้ |
| `sheetRows limit` | ตัดแถวท้ายชีต · DAY_TRADE มีแถวว่างต่อท้าย ใช้ limit สูงหรือ `listDayTrade` |
| `action=dayTrade` | ไม่มีใน route · ใช้ `listDayTrade` / `dayTradeStats` |
| push ≠ โค้ดขึ้น | commit ที่มีแต่ docs ทำให้เข้าใจผิด · ต้องเช็คว่าไฟล์ .gs ถูก track |
| รัน apply รัว | สร้างแผนจริงและนับรอบโดยไม่มีการเฝ้า |
| วันหยุดไทย | รอบเช้าข้ามทั้งรอบ รวม HS scan |

## 5) ไฟล์ที่แตะรอบนี้

- `MEMORY/HANDOFF/HANDOFF.md` · `MEMORY/HANDOFF/handoff.json` · `MEMORY/HANDOFF/HANDOFF_LOG.md`
- `MEMORY/HANDOFF/KB/HANDOFF_K01-001.md` · `MEMORY/HANDOFF/KB/handoff_K01-001.json`
- `D:\#DEV_BOT\DSH\AGENTS.md` (§14 — scope ของ SYNC อยู่ที่ workspace root ไม่ใช่ใน repo)
- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.31.gs` (+ release note/json)

## 6) คำถามที่รอคำตอบ

ไม่มี

## 7) ตรวจรับไม้ 4 ข้อ

- [ ] `?action=version` = 9.7.31 หรือใหม่กว่า
- [ ] ไฟล์ใน §5 มีอยู่จริง
- [ ] คำถามค้าง = 0
- [ ] งานถัดไป = N1 (0/3) · วันนี้ตลาดไทยหยุด รอรอบ 20:15

---

*ไม้จาก CODE-01 · 2026-12-10 08:05*
