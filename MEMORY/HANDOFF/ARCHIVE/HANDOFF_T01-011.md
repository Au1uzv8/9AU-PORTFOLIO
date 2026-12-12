# Handoff — T01-011

> scope: code · from: code_05 · to: code_05 · at: 2026-12-12T09:05+07:00
> system version: 9.7.58 (โค้ด) · deploy จริง 9.7.56 · engine fund/signals 9.7.56

## 1) Headline

1. MOAT แหล่งเดียว = FUNDAMENTALS · 27 แถว · override 17 ตัวรอดข้าม sync · สถานะปิดติดธง CLOSED
2. N5 ปิดงาน: engineInfo fund/signals = 9.7.56 · signalsRefresh 10.5 วินาที
3. N4 ใน 9.7.57: RR เป็น Fibo 38.2–61.8 + เงื่อนไขกลับตัว · ค่าเริ่มต้นปิด
4. N2 ใน 9.7.58: planner ใช้ SIGNALS เป็นเงื่อนไขเสริม (ตัด SELL · เรียงด้วย P1–P3 · note บันทึก score/RSI)
5. N7 ปิดงาน: ลบ token ชั่วคราวใน `_runtime` แล้ว
6. O26 ตรวจแล้ว: ไทยผ่าน (ต่าง 0.00) · สหรัฐยังไม่ผ่าน (ต่าง 8.84) — รอตัดสินทิศทาง

## 2) งานถัดไป (เรียงลำดับ)

| id | งาน | ตรวจ | เกณฑ์ผ่าน |
|---|---|---|---|
| P1 | deploy `PORTFOLIO_DB_Code_V9.7.58.gs` | `action=version` | 9.7.58 |
| P2 | ตัดสินทิศทาง O26 (ค่าคอมสหรัฐ) | QQQ SELL 2026-09-04 | ตรงกับสลิป |
| P3 | ตัดสินใจเปิด `rrFiboEnabled` | note ของแผน RR | มี Fibo หรือราคาชีต |
| P4 | N3 รวม HS ให้เหลือสูตรเดียว (FE = BE) | เทียบ P1 สองฝั่ง | P1 ตรงกัน |
| P5 | แก้แถว HOLYSHIT ของ SPCX | ช่องจำนวนหุ้นเดิม | 3.83032 |

## 3) คำถามค้าง

1. O26: engine ควรคำนวณค่าคอมใหม่ หรือยึดค่าที่สลิปบันทึกจริง
2. จะเปิด `rrFiboEnabled` เมื่อใด

## 4) ค่าที่วัดได้ ณ ปิด

| รายการ | ค่า |
|---|---|
| api version (deploy) | 9.7.56 |
| โค้ดล่าสุดในเครื่อง | 9.7.58 |
| engineInfo.fund / signals | 9.7.56 / 9.7.56 |
| FUNDAMENTALS | 27 แถว (ACTIVE 20 · CLOSED 7) |
| MOAT MANUAL | 17 ตัว |
| SIGNALS | 19 แถว · refresh 10.5 วินาที |
| O26 ค่าเดิม / ใหม่ | 174.64 / 183.48 |
| O26 สหรัฐ | 11.36 → 20.20 (ต่าง 8.84) |
| O26 ไทย | 163.28 → 163.28 (ต่าง 0.00) |
| git head | 83ecb89 |

## 5) กับดัก

- `engineInfo` บอกว่ามี build ครบไหม ไม่ได้บอกว่าชื่อไฟล์ใดให้ค่า
- `writeFundamentalsSheet_` เรียก `sheet.clear()` · ค่าที่ไม่เก็บเป็น override จะหาย
- สูตร MOAT ให้ต่ำกว่าที่ตรวจด้วยมือ · ต้องใช้ override
- `FUNDAMENTALS` พหูพจน์ · Beta ไทยว่าง → เพดาน 4
- GoogleFinance ดึง BKK ไม่ได้
- วางไฟล์แล้วไม่ New version เว็บยังรันโค้ดเก่า
- `rrFiboEnabled` ค่าเริ่มต้น false
- `feeRecalc` ไม่ใส่ `apply` = dry-run
- SIGNALS ว่าง = planner ไม่ตัดใคร (เงื่อนไขเสริมไม่บล็อกเมื่อไม่มีข้อมูล)

## 6) ไฟล์ที่แตะ

- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.58.gs`
- `CODE-GS/PORTFOLIO_DB/ENGINE_Fundamental.gs`
- `CODE-GS/PORTFOLIO_DB/ENGINE_Signals_Code.gs`
- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_V9.7.58_ReleaseNote.md`
- `CODE-GS/PORTFOLIO_DB/portfolio_db_v9_7_58_release.json`
- `MEMORY/2026-12-12_MOAT_FIBO_DECISIONS.md`
- `MEMORY/moat_fibo_decisions.json`
- `Context Summary/2026-12-12_Context_Summary_MOAT_SingleSource_RRFibo.md`
- `tools/test_v9758.js` · `tools/test_v9757.js` · `tools/test_n5_engine.js`

## 7) Pickup checks

1. `action=version` = 9.7.56 ถึง 9.7.58
2. `action=engineInfo` ตอบ fund และ signals = 9.7.56
3. `action=fundamentals` 27 แถว · QQQ CLOSED · MANUAL 17
4. `action=rebalance` (dry-run) note ต้องมีคำว่า `tech`
5. งานถัดไปข้อแรกคือ P1 (deploy 9.7.58)
