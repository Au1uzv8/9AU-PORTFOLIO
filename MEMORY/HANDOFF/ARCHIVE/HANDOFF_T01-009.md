# Handoff — T01-009

> scope: code · from: code_05 · to: code_05 · at: 2026-12-12T08:50+07:00
> system version: 9.7.57 (โค้ด) · deploy จริง 9.7.56 · engine fund 9.7.56 · engine signals 9.7.56

## 1) Headline

1. MOAT เหลือแหล่งเดียว = FUNDAMENTALS · เพิ่ม 3 คอลัมน์ (`MOAT Source` · `MOAT Override` · `Status`) · 27 แถว · override 17 ตัวรอดข้าม sync
2. ปิดสถานะที่ขายหมดด้วยธง `CLOSED` แทนการลบแถว · QQQ ถูก planner ข้ามแล้ว
3. N5 ปิดงาน: `engineInfo.fund` และ `engineInfo.signals` = 9.7.56 ทั้งคู่ และ `signalsRefresh` รันได้ 10.5 วินาที
4. N4 เขียนเสร็จใน 9.7.57: RR เป็น Fibo 38.2–61.8 ของ swing 40 แท่ง + เงื่อนไขกลับตัว · ค่าเริ่มต้นปิด

## 2) งานถัดไป (เรียงลำดับ)

| id | งาน | ตรวจ | เกณฑ์ผ่าน |
|---|---|---|---|
| P1 | deploy `PORTFOLIO_DB_Code_V9.7.57.gs` ทับ `Code.gs` | `action=version` | 9.7.57 |
| P2 | ตัดสินใจเปิด `rrFiboEnabled` | ผล `rebalance` สหรัฐ | มี note Fibo หรือยังใช้ราคาชีต |
| P3 | N2 planner รับ SIGNALS เป็นเงื่อนไขเสริม | `DAY_TRADE` note | มี field ระบุ signal/score |
| P4 | N3 รวม HS ให้เหลือสูตรเดียว (FE = BE) | เทียบ P1 สองฝั่ง | จำนวน P1 ตรงกัน |
| P5 | N7 ลบ token ชั่วคราวใน `_runtime` | folder listing | ไม่มีไฟล์ |
| P6 | O26 fee engine ให้ตรงกับสลิป | diff ค่าธรรมเนียม | ≤ 0.01 |
| P7 | แก้แถว HOLYSHIT ของ SPCX | ช่องจำนวนหุ้นเดิม | 3.83032 |

## 3) คำถามค้าง

1. จะเปิด `rrFiboEnabled` เมื่อใด — ปัจจุบันปิดอยู่ พฤติกรรม RR เหมือน 9.7.56 ทุกอย่าง

## 4) ค่าที่วัดได้ ณ ปิด

| รายการ | ค่า |
|---|---|
| api version (deploy) | 9.7.56 |
| โค้ดล่าสุดในเครื่อง | 9.7.57 |
| engineInfo.fund | 9.7.56 |
| engineInfo.signals | 9.7.56 |
| FUNDAMENTALS rows | 27 (ACTIVE 20 · CLOSED 7) |
| MOAT MANUAL | 17 ตัว |
| SIGNALS rows | 19 |
| signalsRefresh | 10.5 วินาที |
| git head | 83ecb89 |

## 5) กับดัก

- `engineInfo` บอกว่ามี build ครบไหม ไม่ได้บอกว่าชื่อไฟล์ใดให้ค่า · ก่อนสรุปว่าต้องลบไฟล์ ให้ดูรายการไฟล์ในโปรเจกต์ก่อน
- `writeFundamentalsSheet_` เรียก `sheet.clear()` ทุกครั้ง · แถวที่เพิ่มด้วยมือจะหายถ้าไม่เก็บเป็น override ในแถว
- ค่า MOAT จากสูตรต่ำกว่าที่ตรวจด้วยมือสำหรับหุ้นที่มี moat เชิงคุณภาพ · ต้องใช้ override ไม่ใช่ปล่อยให้สูตรตัดสิน
- `FUNDAMENTALS` พหูพจน์ และหุ้นไทย Beta ว่างทุกตัว → สูตรติดเพดาน 4
- GoogleFinance ดึง BKK ไม่ได้ · ค่าไทยมาจากหน้าเว็บหรือ override
- วางไฟล์แล้วไม่ New version เว็บยังรันโค้ดเก่า
- `rrFiboEnabled` ค่าเริ่มต้น false · ถ้าลืมเปิดจะไม่เห็นผลของ N4

## 6) ไฟล์ที่แตะ

- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.56.gs`
- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.57.gs`
- `CODE-GS/PORTFOLIO_DB/ENGINE_Fundamental.gs`
- `CODE-GS/PORTFOLIO_DB/ENGINE_Signals_Code.gs`
- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_V9.7.57_ReleaseNote.md`
- `CODE-GS/PORTFOLIO_DB/portfolio_db_v9_7_57_release.json`
- `MEMORY/2026-12-12_MOAT_FIBO_DECISIONS.md`
- `MEMORY/moat_fibo_decisions.json`
- `tools/test_v9757.js` · `tools/test_n5_engine.js` · `tools/seed_moat_v9756.py`

## 7) Pickup checks

1. `action=version` = 9.7.56 หรือ 9.7.57
2. `action=engineInfo` ตอบ fund และ signals = 9.7.56 ทั้งคู่
3. `action=fundamentals` มี 27 แถว · QQQ `status = CLOSED` · MANUAL 17 ตัว
4. `action=hsScan` ข้าม QQQ
5. งานถัดไปข้อแรกคือ P1 (deploy 9.7.57)
