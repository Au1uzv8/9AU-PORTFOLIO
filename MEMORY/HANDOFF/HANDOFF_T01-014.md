# Handoff — T01-014

> scope: code · from: code_06 · to: code_06 · at: 2026-12-12T23:10+07:00
> system version: 9.7.69 (deploy + ack แล้ว 23:00) · engine fund 9.7.56 · engine signals 9.7.56 · FE `8236bd7`

## 1) Headline

1. ตรวจซ้ำ 4 engine บน 9.7.64 และแก้ต่อเนื่องถึง 9.7.69 — D1 ถึง D6 ปิดครบ มี unit test คุมทุกข้อ
2. ข้อความ Telegram เหลือ 4 ชุดเท่ากันทั้ง 2 ตลาด: digest · แผนอัตโนมัติ · ค้างส่ง · agent
3. ตลาดถึงเป้าแล้วไม่ซื้อเพิ่ม (รวม IPO) · ซื้อเมื่อขาดเป้าเกิน tol 5 จุด
4. คิวแจ้งเตือน (52W High · Breakout · WATCH) ไม่ถูกตัดหาย และเวลาแสดงถูกต้อง
5. ผัง SOP 6 ส่วน + playbook เงื่อนไขเป็นขั้น พร้อมใช้เป็นแผนแม่บท
6. hook gate-core เตือน deploy ครั้งเดียวต่อ version (ต้องรีสตาร์ต DSH)

## 2) งานถัดไป (เรียงลำดับ)

| id | งาน | ตรวจ | เกณฑ์ผ่าน |
|---|---|---|---|
| P1 | ตัดสินใจ ETF DCA (ทางเข้าแผนแยกจากกฎสัดส่วน) | เทียบทางเลือกกับพี่อู | มีคำตัดสินเป็นลายลักษณ์ |
| P2 | ยกเลิกแผน FOIL BUY 35.5038 ที่ค้างถึง 2026-12-14 ถ้าไม่ใช้ | ชีต DAY_TRADE | ไม่มีแถว PLANNED ค้าง |
| P3 | รีสตาร์ต DSH ให้ hook ใช้ค่าใหม่ | ดูจำนวนข้อความเตือนรอบถัดไป | เตือน 1 ครั้ง/version |
| P4 | commit ไฟล์ 9.7.65–9.7.69 + เอกสารรอบนี้ | `git status` | ไม่มีไฟล์ค้าง |
| P5 | ทบทวน ipoFibMin 40 หลังครบสัปดาห์ | เทียบ ZONE ที่เกิดจริง | มีบันทึกผล |

## 3) คำถามค้าง

1. ETF ควรมีทางเข้าแผนแยก (DCA รายเดือน) หรือคงกติกาเดิมที่ต้องรอราคาถึง TARGET_BUY
2. จะคง `ipoFibMin = 40` หรือปรับตามช่วงตลาด

## 4) ค่าที่วัดได้ ณ ปิด

| รายการ | ค่า |
|---|---|
| api version | 9.7.69 |
| engineInfo fund / signals | 9.7.56 / 9.7.56 |
| deploy gate | NO DEPLOY NEEDED |
| test_planner_merge | 31 passed · 0 failed |
| test_v9764 | 37 passed · 0 failed |
| เงินสด Telegram (จริง) | Group-1 0 + กระเป๋า 46,889 = 46,889 บาท |
| สัดส่วน | ไทย 15.9% · US 63.8% (เป้า 12/25/63) |
| คิวค้าง | 2 รายการ (R-WATCH10 QQQI · R-DTDL SPCX) |
| git head | 3f7dcf6 |

## 5) กับดัก

- `agentPlan_` กันซ้ำด้วย `TICKER|ACTION` — ถ้าแก้กลับเป็น ticker เดียว คู่ RR จะขาดอีก
- `ipoPick` ถูกเรียกเฉพาะเมื่อ `dev <= -tol` — อย่าเปลี่ยนกลับเป็น `dev <= tol`
- `previewRound_` ใช้ `peekQueue_` ห้ามใช้ `drainQueue_` (จะกินสถานะคิวจริง)
- คิวต้องมาก่อน agent ในลำดับข้อความ ไม่งั้น 52W ถูกตัดเมื่อข้อความยาว
- `queueTimeStr_` จำเป็นเพราะชีตคืน TIME เป็น Date ไม่ใช่ string
- Header บรรทัด "Full Version" ต้องเท่ากับ `APP_VERSION` — มี unit check บังคับแล้ว
- ค่า FX มาจากชีต REALTIME MISC I1 (ปัจจุบัน 33.90) และ push ขึ้น Firebase ค่าเดียวกัน · ถ้าหน้าเว็บโชว์ต่าง ให้เช็ก snapshot เก่า

## 6) ไฟล์ที่แตะ

- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.69.gs`
- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_V9.7.69_ReleaseNote.md`
- `CODE-GS/PORTFOLIO_DB/portfolio_db_v9_7_69_release.json`
- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_V9.7.68_ReleaseNote.md`
- `MEMORY/AUDIT/2026-12-12_VERIFY_4ENGINES_V9.7.64.md`
- `MEMORY/AUDIT/2026-12-12_PLAYBOOK_Filters_Steps.md`
- `tools/test_planner_merge.js`
- `tools/sim_planner_telegram.js`
- `tools/gen_sop_flow.py`
- `tools/svg_scene.py`
- `tools/render_scene.ps1`
- `SVG/2026-12-12_SOP_Trading_Logic_V9.7.65.svg`
- `Context Summary/2026-12-12_Context_Summary_4Engine_Audit_SOP.md`

## 7) Pickup checks

1. `python tools\deploy_gate.py check` = NO DEPLOY NEEDED
2. `action=version` = 9.7.69
3. `action=engineInfo` fund และ signals = 9.7.56
4. `node tools\test_planner_merge.js` = 31 passed
5. `action=previewRound {round:'PM'}` เห็นท่อนค้างส่งพร้อมเวลา `[dd/MM HH:mm]`
6. งานถัดไปข้อแรกคือ P1 ตัดสินใจ ETF DCA
