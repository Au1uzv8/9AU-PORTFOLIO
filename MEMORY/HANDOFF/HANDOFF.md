# Handoff — T01-012

> scope: code · from: code_05 · to: code_05 · at: 2026-12-12T09:15+07:00
> system version: 9.7.58 (deploy แล้ว) · engine fund 9.7.56 · engine signals 9.7.56

## 1) Headline

1. Deploy gate ใช้งานได้แล้ว: `tools/deploy_gate.py` (check · status · ack) + กฎใน `AGENTS.md` §15
2. Code.gs 9.7.58 ขึ้นเซิร์ฟเวอร์แล้ว · `deploy_gate check` = NO DEPLOY NEEDED
3. MOAT แหล่งเดียว = FUNDAMENTALS · 27 แถว · override 17 ตัวรอดข้าม sync · สถานะปิดติดธง CLOSED
4. N2 ทำงานจริงแล้ว: planner ตัดตัวที่ SIGNALS เป็น SELL · เรียงด้วย P1–P3 · note บันทึก score/RSI
5. N4 อยู่ใน 9.7.58 แล้ว แต่ RR Fibo ยังปิด (`rrFiboEnabled = false`)
6. N5 ปิดงาน · N7 ปิดงาน · O26 ตรวจแล้วเหลือการตัดสิน

## 2) งานถัดไป (เรียงลำดับ)

| id | งาน | ตรวจ | เกณฑ์ผ่าน |
|---|---|---|---|
| P1 | ตัดสินทิศทาง O26 (ค่าคอมสหรัฐ) | QQQ SELL 2026-09-04 | ตรงกับสลิป |
| P2 | ตัดสินใจเปิด `rrFiboEnabled` | note ของแผน RR | มี Fibo หรือราคาชีต |
| P3 | N3 รวม HS ให้เหลือสูตรเดียว (FE = BE) | เทียบ P1 สองฝั่ง | P1 ตรงกัน |
| P4 | แก้แถว HOLYSHIT ของ SPCX | ช่องจำนวนหุ้นเดิม | 3.83032 |

## 3) คำถามค้าง

1. O26: engine ควรคำนวณค่าคอมใหม่ หรือยึดค่าที่สลิปบันทึกจริง
2. จะเปิด `rrFiboEnabled` เมื่อใด

## 4) ค่าที่วัดได้ ณ ปิด

| รายการ | ค่า |
|---|---|
| api version | 9.7.58 |
| engineInfo.fund / signals | 9.7.56 / 9.7.56 |
| FUNDAMENTALS | 27 แถว (ACTIVE 20 · CLOSED 7) |
| MOAT MANUAL | 17 ตัว |
| SIGNALS | 19 แถว |
| O26 ค่าเดิม / ใหม่ | 174.64 / 183.48 |
| O26 สหรัฐ / ไทย | 8.84 / 0.00 |
| deploy gate | NO DEPLOY NEEDED |
| git head | 83ecb89 |

## 5) กับดัก

- ฟีเจอร์ปิด (feature flag) ไม่เท่ากับ ไฟล์ยังไม่ต้อง deploy — ห้ามใช้เหตุผลนี้ปิดงาน
- ห้ามมี version ค้างเกิน 1 ตัว · ถ้าค้างให้แก้ไฟล์เดิม ไม่ bump ใหม่
- `engineInfo` บอกว่ามี build ครบไหม ไม่ได้บอกว่าชื่อไฟล์ใดให้ค่า
- `writeFundamentalsSheet_` เรียก `sheet.clear()` · ค่าที่ไม่เก็บเป็น override จะหาย
- สูตร MOAT ให้ต่ำกว่าที่ตรวจด้วยมือ · ต้องใช้ override
- `FUNDAMENTALS` พหูพจน์ · Beta ไทยว่าง → เพดาน 4
- GoogleFinance ดึง BKK ไม่ได้
- `feeRecalc` ไม่ใส่ `apply` = dry-run
- SIGNALS ว่าง = planner ไม่ตัดใคร (เงื่อนไขเสริมไม่บล็อกเมื่อไม่มีข้อมูล)

## 6) ไฟล์ที่แตะ

- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.58.gs`
- `CODE-GS/PORTFOLIO_DB/ENGINE_Fundamental.gs`
- `CODE-GS/PORTFOLIO_DB/ENGINE_Signals_Code.gs`
- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_V9.7.58_ReleaseNote.md`
- `CODE-GS/PORTFOLIO_DB/portfolio_db_v9_7_58_release.json`
- `MEMORY/DEPLOY_STATE.json`
- `MEMORY/2026-12-12_MOAT_FIBO_DECISIONS.md`
- `MEMORY/moat_fibo_decisions.json`
- `Context Summary/2026-12-12_Context_Summary_MOAT_SingleSource_RRFibo.md`
- `tools/deploy_gate.py` · `tools/test_v9758.js` · `tools/test_n5_engine.js`
- `D:\#DEV_BOT\DSH\AGENTS.md` (เพิ่ม §15 Deploy Gate)

## 7) Pickup checks

1. `python tools\deploy_gate.py check` ต้องได้ NO DEPLOY NEEDED
2. `action=version` = 9.7.58
3. `action=engineInfo` ตอบ fund และ signals = 9.7.56
4. `action=fundamentals` 27 แถว · QQQ CLOSED · MANUAL 17
5. งานถัดไปข้อแรกคือ P1 (ตัดสิน O26)
