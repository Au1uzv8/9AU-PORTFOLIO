# Context Summary — MOAT แหล่งเดียว + RR Fibo + ปิด N5

> วันที่: 2026-12-12 · Session: CODE-05 · Version สุดท้าย: 9.7.56 (deploy) · 9.7.57 (โค้ดรอ deploy)
> หัวข้อ: ปิดคำถามค้าง 2 ข้อของไม้ T01-008 · รวม MOAT ให้เหลือแหล่งเดียว · พิสูจน์ N5

## 1) งานที่ทำ

| Version | สาระ |
|---|---|
| 9.7.56 | MOAT แหล่งเดียว = FUNDAMENTALS · เพิ่ม 3 คอลัมน์ (`MOAT Source` · `MOAT Override` · `Status`) · รายชื่อแถวรวม WATCHLIST · override ชนะสูตรและรอดข้าม sync · planner 4 จุดใช้แหล่งเดียว · route `fundamentalsSetMoat` |
| 9.7.57 | RR เป็น Fibo 38.2–61.8 ของ swing 40 แท่ง + เงื่อนไขกลับตัว · ค่าเริ่มต้นปิด (`rrFiboEnabled = false`) |
| ENGINE_Signals_Code | bump `ENGINE_SIGNALS_BUILD = 9.7.56` แล้ว deploy → ปิด N5 |

## 2) คำตัดสินที่ปิดในหัวข้อนี้

| # | เรื่อง | คำตัดสิน |
|---|---|---|
| D1 | MOAT 8 หุ้นไทย | อนุมัติ ADVANC 5 · AOT 5 · CPALL 4 · KBANK 4 · PTT 4 · GPSC 4 · CPN 4 · WHA 3 และเก็บเป็น manual override |
| D2 | จุดอ้างอิง Fibo ของ RR | swing 40 แท่งล่าสุด ไม่ใช้รอบ IPO |
| D3 | สถานะที่ปิดแล้ว | เก็บแถวไว้แต่ติดธง `CLOSED` ให้ planner มองข้าม |
| D4 | SPCX | ใช้ MOAT 2 · เป็นเคสอ้างอิงของ HolyShit ไม่ใช่หุ้นเป้าซื้อ |
| D5 | MOAT หุ้นสหรัฐ | เติม override ตาม MOAT DRAFT: BRK.B 5 · SPGP 4 · QQQI 3 · TSLA 4 |

รายละเอียด: `MEMORY/2026-12-12_MOAT_FIBO_DECISIONS.md` + `moat_fibo_decisions.json`

## 3) ผลตรวจที่วัดได้

| รายการ | ค่า |
|---|---|
| api version | 9.7.56 |
| engineInfo.fund / signals | 9.7.56 / 9.7.56 |
| FUNDAMENTALS | 27 แถว · ACTIVE 20 · CLOSED 7 |
| MOAT ที่ยืนยันด้วยมือ | 17 ตัว · AUTO 10 |
| override รอด sync | 17/17 (รัน sync ซ้ำ 3 รอบ) |
| WATCHLIST ตรงกับ FUNDAMENTALS | 18/18 · mismatch 0 |
| hsScan | สแกน 13 · ข้าม QQQ · P2 3 ตัว (SCHD · TSLA · SPGP) |
| signalsRefresh | 10.5 วินาที · 19 แถว |
| rebalance ไทย | HOLD · ไม่มีแถว CLOSED หลุด |
| rebalance สหรัฐ | ACT · คู่ RR SPCX |

## 4) ข้อสรุปที่ผิดและแก้แล้ว (สำคัญ)

| เรื่อง | ที่เคยสรุปผิด | ข้อเท็จจริง |
|---|---|---|
| ไฟล์ signals | มี `Signals_Code.gs` รุ่นเก่าในโปรเจกต์และต้องลบ | โปรเจกต์มี 8 ไฟล์พอดี ไม่มีไฟล์ซ้ำ · สาเหตุจริงคือเนื้อหา `ENGINE_Signals_Code.gs` ที่วางไว้ยังไม่มีบรรทัด `var ENGINE_SIGNALS_BUILD` |

บทเรียน: `engineInfo` บอกได้แค่ว่ามีไฟล์/ตัวแปรครบไหม ไม่ได้บอกว่าชื่อไฟล์ผู้ให้ค่าคืออะไร — ก่อนสรุปว่าต้องลบไฟล์ ต้องดูรายการไฟล์จริงก่อน

## 5) ไฟล์ที่แตะ

- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.56.gs`
- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.57.gs`
- `CODE-GS/PORTFOLIO_DB/ENGINE_Fundamental.gs`
- `CODE-GS/PORTFOLIO_DB/ENGINE_Signals_Code.gs`
- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_V9.7.56_ReleaseNote.md` + `portfolio_db_v9_7_56_release.json`
- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_V9.7.57_ReleaseNote.md` + `portfolio_db_v9_7_57_release.json`
- `MEMORY/2026-12-12_MOAT_FIBO_DECISIONS.md` + `moat_fibo_decisions.json`
- `tools/test_v9756.js` · `tools/test_v9757.js` · `tools/test_n5_engine.js` · `tools/seed_moat_v9756.py`
- `_BACKUP/fundamentals_2026-12-12_pre_sync_9756.json` · `_after_9756_deploy.json` · `_final_9756.json`

## 6) ผลทดสอบ

| ชุด | ผล |
|---|---|
| `test_v9757.js` | 29/29 |
| `test_v9756.js` กับ 9.7.56 | 42/42 |
| `test_v9756.js` กับ 9.7.57 | 42/42 (ไม่ regress) |
| `test_n5_engine.js` | 10/10 |
| `node --check` 5 ไฟล์ | ผ่าน |

## 7) งานค้าง

| # | งาน | หมายเหตุ |
|---|---|---|
| 1 | deploy `PORTFOLIO_DB_Code_V9.7.57.gs` ทับ `Code.gs` | RR Fibo ยังไม่ถึงระบบ |
| 2 | ตัดสินใจเปิด `rrFiboEnabled` | ปิดอยู่โดยเจตนา |
| 3 | N2 planner รับ SIGNALS เป็นเงื่อนไขเสริม | ยังไม่เริ่ม |
| 4 | N3 รวม HS ให้เหลือสูตรเดียว (FE = BE) | ยังไม่เริ่ม |
| 5 | N7 ลบ token ชั่วคราวใน `_runtime` | ปิดแล้ว · ลบ `api_ticket.txt` และ `api_portfolio.txt` |
| 6 | O26 fee engine ให้ตรงกับสลิป | ตรวจแล้ว · ไทยผ่าน · สหรัฐยังไม่ผ่าน ต่าง 8.84 |
| 7 | แก้แถว HOLYSHIT ของ SPCX เป็น 3.83032 | ไม่มี API ต้องแก้ช่องด้วยมือ |

### 7.1 ผลตรวจ O26 (feeRecalc dry-run)

| ชีต | แถว | ค่าเดิม | ค่าใหม่ | ผล |
|---|---|---|---|---|
| TRADES (สหรัฐ) | 45 | 11.36 | 20.20 | ไม่ผ่าน · ต่าง 8.84 |
| THAI_TRADES | 18 | 163.28 | 163.28 | ผ่าน · ต่าง 0.00 |

สาเหตุหลัก: engine คิดค่าคอมมิชชัน สหรัฐ 0.15% ให้ไม้ที่สลิปจริงคิดค่าคอมเป็น 0 (รอบเทรดฟรี) · ตัวอย่าง QQQ SELL 2026-09-04 สลิปคิด 0.05 (SEC 0.04 + TAF 0.01) แต่ engine คิด 0.19

ยังไม่แก้สูตรค่าธรรมเนียม เพราะเป็นการเปลี่ยนตัวเลขเงินที่บันทึกไว้ ต้องให้พี่อูเลือกทิศทางก่อน

## 8) ค่าที่ตัดสินใจแล้ว ห้ามแก้โดยไม่ถาม

- MOAT source of truth = `FUNDAMENTALS` ที่เดียว · HOLYSHIT และ WATCHLIST เป็นเพียงผู้ใช้ค่า
- WATCHLIST.MOAT เป็นสำเนาที่ sync มาจาก FUNDAMENTALS ไม่ใช่แหล่งจริง
- สถานะที่ปิดให้ติดธง `CLOSED` ห้ามลบแถว
- RR ใช้ swing 40 แท่ง · เกณฑ์ส่วนต่าง 5% คงเดิม
- ค่าเริ่มต้น RR Fibo = ปิด

## 9) Git

`main` ล่าสุด: 83ecb89 · ไฟล์ 9.7.56/9.7.57 และเอกสารคู่ยังไม่ commit
