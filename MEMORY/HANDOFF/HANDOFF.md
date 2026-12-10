# HANDOFF — ไม้ปัจจุบัน

> จาก: `CODE-04` → ไป: `CODE-04` (session ถัดไป)
> ไม้เลขที่: `T01-007` · เขียนเมื่อ: 2026-12-11 03:25 · ระบบ version: 9.7.36 (deploy แล้ว)
> scope: `code` — SYNC ใน session นี้รับเฉพาะไม้ฝั่ง CODE
> สั่งด้วยคำว่า `SYNC` เพื่อรับไม้ · ไม้ใบนี้ใช้ได้ครั้งเดียว
> ไม้ก่อนหน้า: `MEMORY/HANDOFF/ARCHIVE/HANDOFF_T01-006.md`
> เอกสารเต็ม: `Context Summary/2026-12-11_Context_Summary_AlertQueue_Watchlist_Rebalance.md`

## 0) อ่าน 3 บรรทัดนี้ก่อน

1. 9.7.36 rev3 deploy แล้ว · Telegram 2 ข้อความ/วัน · Watchlist master 18 ตัว · Rebalance 2 ทาง
2. รอบ 08:45 และ 20:15 ของ 11/12 ยังไม่ได้ตรวจ — งานแรกคือ N6
3. RR รอบค่ำจะเสนอ SPCX เป็นคู่ขาย+ซื้อคืนใน DAY_TRADE (รออนุมัติ ไม่ได้ทำเอง)

## 1) งานที่ต้องทำต่อ

| # | งาน | วิธีตรวจ | เกตผ่าน |
|---|---|---|---|
| N6 | ตรวจรอบเช้า 08:45 (ไทย) | `action=listTelegramLog` แถวล่าสุด | 1 ข้อความ · เงินสด ~20.3% · ไม่มี RR ไทย |
| N7 | ตรวจรอบค่ำ 20:15 (สหรัฐ) | `action=listDayTrade` + TELEGRAM_LOG | 1 ข้อความ · มีคู่ RR SPCX (EXIT+BUY) |
| N8 | ยืนยัน MOAT 8 หุ้นไทย | `action=watchlistList` | ค่า MOAT ตรงกับที่พี่อูอนุมัติ |
| N9 | จัดการไฟล์ PAT | ตรวจโฟลเดอร์ `.secrets` | ลบหรือเก็บต่อตามคำสั่งพี่อู |
| O26 | ปรับ fee engine ให้ตรงสลิป | เทียบ commission/VAT/market/TAF | ต่าง ≤ 0.01 |
| O25 | R-H52 วันละครั้ง | cooldown 1,440 หรือ guard ต่อวัน | ยิงไม่เกิน 1 ครั้ง/วัน (ทำแล้วใน 9.7.35 — รอตรวจ) |

## 2) ค่าที่วัดได้ ณ วันเขียนไม้

| ค่า | ตัวเลข |
|---|---|
| `action=version` | 9.7.36 (11/12 03:20:26) |
| WATCHLIST | 18 รายการ |
| ALERT_TARGETS | 20 แถว |
| DAY_TRADE | 5 แผน (ทั้งหมด RECORDED) |
| เงินสด (G-1 + กระเป๋า) | 47,054.96 บาท · 20.3% |
| ไทย | 37,015.00 บาท · 16.0% |
| US + ETF | 147,208.34 บาท · 63.6% |
| Net Worth | 231,278.30 บาท |
| คิวแจ้งเตือน | 0 |
| git HEAD | `09881a1` |
| ชุดทดสอบ | 57 เคส (v9736) + 69 regression |

## 3) กติกาที่ตัดสินแล้ว (ห้ามแก้โดยไม่ถาม)

| # | เรื่อง | คำตอบ |
|---|---|---|
| 1 | Telegram | 2 ข้อความ/วัน · 1 ข้อความต่อรอบ · ไทย 08:45 · สหรัฐ 20:15 |
| 2 | ชั้น acción | SL20/SL15/SL12 · TP40/50/60 · BUYHIT/SELLHIT · TEST · AGENT = ทันที |
| 3 | ชั้นข้อมูล | H52 · WATCH10 · WEIGHT · ALLOC · DTDL · WL · BREAK52 · HS = เข้าคิว |
| 4 | คิว | อยู่ใน TELEGRAM_LOG · TTL 72 ชม. · ท่อนละ 1,200 ตัวอักษร · รวมไม่เกิน 4,000 |
| 5 | WATCHLIST | master ที่มนุษย์แก้ · sync ลง ALERT_TARGETS ทางเดียว |
| 6 | REALTIME | ระบบสร้าง/ลบแถวเอง · 19 แถว/ตลาด |
| 7 | ซื้อหุ้นไทย | เฉพาะราคา ≤ เป้าซื้อ (ไม่ซื้อที่ราคาตลาด) |
| 8 | RR | เฉพาะสหรัฐ · sell/rebuy จากชีต HS · rebuy ต่ำกว่า sell ≥5% |
| 9 | แผนอัตโนมัติ | สร้าง PLANNED + แจ้งในข้อความรอบ |
| 10 | ทางตัน | ต้องพิมพ์เหตุผลทุกครั้ง (ขาดกี่จุด · ใกล้สุดห่างเท่าไร) |
| 11 | MOAT ขั้นซื้อ | `hsMinMoat = 4` (WHA MOAT 3 ยังไม่เข้าเงื่อนไข) |

## 4) กับดัก

| กับดัก | รายละเอียด |
|---|---|
| REALTIME เต็ม | 19 แถว/ตลาด · เพิ่มหุ้นใหม่ต้อง `realtimeClear` ตัวที่ขายแล้วก่อน |
| HOLYSHIT ค้างจำนวนหุ้น | SPCX 5.8303 แต่ของจริง 3.8303 — RR ใช้ position สดแล้ว อย่าอ่านจำนวนจากชีต |
| dry-run ไม่เขียน | `apply:false` ไม่สร้างแผน — ตรวจด้วยจำนวน DAY_TRADE ไม่ใช่ข้อความ |
| RR ต้องผูกคู่ | ถ้าโควตา 3 แผนไม่พอ ระบบจะไม่สร้างทั้งคู่ (กันขายลอย) |
| แถว QQQ/RKLB ในชีต HS | เป็นขยะจาก position ที่ปิดแล้ว ห้ามนำมาคิด |
| `sheetRows` REALTIME | header row เยื้อง — ห้ามอ่านด้วยชื่อคอลัมน์ ให้ใช้ action ตรง |
| R-ALLOC เดิม | ส่ง 7 อาร์กิวเมนต์ (แก้แล้ว 9.7.35) — ถ้าเห็นข้อความเป็นตัวเลขลอย แปลว่า deploy เก่า |

## 5) ไฟล์ที่แตะรอบนี้

- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.35.gs` · `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.36.gs`
- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_V9.7.35_ReleaseNote.md` · `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_V9.7.36_ReleaseNote.md`
- `CODE-GS/PORTFOLIO_DB/portfolio_db_v9_7_35_release.json` · `CODE-GS/PORTFOLIO_DB/portfolio_db_v9_7_36_release.json`
- `tools/test_v9735.js` · `tools/test_v9736.js`
- `MyAssets_Thai.html` · `MyAssets_US.html` · `assets/js/MyAssets_Thai.js` · `assets/js/MyAssets_US.js`
- `Context Summary/2026-12-11_Context_Summary_AlertQueue_Watchlist_Rebalance.md` · `Context Summary/INDEX.md`

## 6) คำถามที่รอคำตอบ

1. MOAT 8 หุ้นไทยใช้ค่าที่เสนอได้ไหม — ADVANC 5 · AOT 5 · CPALL 4 · KBANK 4 · PTT 4 · GPSC 4 · CPN 4 · WHA 3

## 7) ตรวจรับไม้ 4 ข้อ

- [ ] `?action=version` = 9.7.36 หรือใหม่กว่า
- [ ] ไฟล์ใน §5 มีอยู่จริง
- [ ] คำถามค้าง = 1 (MOAT)
- [ ] งานถัดไป = N6 ตรวจรอบเช้า 08:45

---

*ไม้จาก CODE-04 · 2026-12-11 03:25*
