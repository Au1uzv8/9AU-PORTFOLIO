# Handoff — T01-008

> scope: code · from: code_04 · to: code_04 · at: 2026-12-12T07:10+07:00
> system version: 9.7.55 (main) · engine fundamental build 9.7.53b · deployed: yes

## 1) Headline

1. Engine merged into PORTFOLIO_DB project: 7 token routes, engine Telegram off, single MOAT rule
2. FUNDAMENTALS repair complete: 30-column writer, ISO date, dividend percent, carry-forward, no zero downgrade
3. Audit document done: `MEMORY/AUDIT/2026-12-11_AUDIT_Trading_Logic.md`

## 2) งานถัดไป (เรียงลำดับ)

| id | งาน | ตรวจ | เกณฑ์ผ่าน |
|---|---|---|---|
| N1 | 48b planner ใช้ MOAT จาก FUNDAMENTALS แทน HOLYSHIT | เปรียบ MOAT ที่ planner ใช้กับชีต | ตรง 100% |
| N2 | 48b planner รับ SIGNALS เป็นเงื่อนไขเสริม | DAY_TRADE note + test | มี field ระบุ signal/score |
| N3 | 48c รวม HS ให้เหลือสูตรเดียว (FE = BE) | เทียบ P1 ทั้งสองฝั่ง | จำนวน P1 ตรงกัน |
| N4 | 48c RR เปลี่ยนเป็น Fibo 38.2–61.8 + reversal + momentum | เอกสาร + test | สูตรใหม่ผ่าน test |
| N5 | deploy ENGINE_Signals_Code ที่มี ENGINE_SIGNALS_BUILD | engineInfo.signals | ไม่ใช่ missing-file |
| N6 | บันทึกพื้นฐาน QQQ/SGOV/NVDA ผ่านหน้าเว็บ | fundamentals | MOAT ไม่เป็น 0 |
| N7 | ลบ token ชั่วคราวใน `_runtime` | folder listing | ไม่มีไฟล์ |
| O26 | align fee engine กับสลิป | diff ค่าธรรมเนียม | ≤ 0.01 |

## 3) คำถามค้าง

1. MOAT 8 หุ้นไทย (ADVANC 5 · AOT 5 · CPALL 4 · KBANK 4 · PTT 4 · GPSC 4 · CPN 4 · WHA 3) อนุมัติหรือไม่
2. RR แบบ Fibo ใช้จุดอ้างอิงใด: swing low–high ล่าสุด 40 แท่ง หรือรอบ IPO

## 4) ค่าที่วัดได้ ณ ปิด

| รายการ | ค่า |
|---|---|
| api version | 9.7.55 |
| engineInfo.fund | 9.7.53b |
| FUNDAMENTALS rows | 19 |
| SIGNALS rows | 19 |
| signalsRefresh | 16 วินาที |
| fundamentalsSync | 21 วินาที · 14/14 คงอยู่ |
| git head | 83ecb89 |

## 5) กับดัก

- `FUNDAMENTALS` พหูพจน์ (ไม่ใช่ FUNDAMENTAL)
- GoogleFinance ดึง BKK: ไม่ได้ → ค่าไทยมาจากหน้าเว็บเท่านั้น
- ETF ห้ามคิด MOAT ด้วยกฎหุ้น
- engine มี `doGet` ไม่ได้ — ต้องผ่าน `route_` + token เท่านั้น
- ถ้า paste ไฟล์ engine แล้วไม่ New version เว็บยังรันโค้ดเก่า
- `engineInfo` ใช้ยืนยันว่า deploy ถึงจริง

## 6) ไฟล์ที่แตะ

- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.42.gs` … `_V9.7.55.gs`
- `CODE-GS/PORTFOLIO_DB/ENGINE_Signals_Code.gs`
- `CODE-GS/PORTFOLIO_DB/ENGINE_Signals.gs`
- `CODE-GS/PORTFOLIO_DB/ENGINE_Output.gs`
- `CODE-GS/PORTFOLIO_DB/ENGINE_Fundamental.gs`
- `assets/js/MyAssets_Analysis.js`
- `tools/test_v9742.js` … `tools/test_v9753.js`
- `MEMORY/AUDIT/2026-12-11_AUDIT_Trading_Logic.md`
- `Context Summary/2026-12-12_Context_Summary_Engine_Merge_Audit.md`

## 7) Pickup checks

1. `action=version` = 9.7.55 หรือใหม่กว่า
2. `action=engineInfo` ตอบ fund = 9.7.53b
3. `action=fundamentals` มี 19 แถว และ SCHD = 5
4. เอกสาร audit อ่านได้
5. งานถัดไปข้อแรกคือ N1
