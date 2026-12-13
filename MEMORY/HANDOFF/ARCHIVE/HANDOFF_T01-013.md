# Handoff — T01-013

> scope: code · from: code_05 · to: code_05 · at: 2026-12-12T14:50+07:00
> system version: 9.7.64 (deploy แล้ว) · engine fund 9.7.56 · engine signals 9.7.56 · FE `8236bd7`

## 1) Headline

1. MOAT แหล่งเดียวใน FUNDAMENTALS · CLOSED flag · override 17 ตัว · RR Fibo เปิดใช้ (SPCX 126.82)
2. P1/P2 ปิดด้วยคำตัดสิน: สลิปเป็นความจริง (เกณฑ์ US ±0.02 · TH ±0.10) · RR ใช้ F1 บนขาเด้งล่าสุด
3. IPO ย้ายมาใช้โมเดลต้นทาง F3 + C1–C5 · merge ให้ BE ชนะ · ระดับปัจจุบัน ZONE 5 · WATCH 9 · NONE 10
4. กติกา IPO ปรับได้จากชีต CONFIG (`ipoFibMin` ตั้งไว้ 40) · หน้าเว็บอ่านค่าจริงแล้ว
5. Deploy Gate ใช้งานจริง: `deploy_gate.py` + `AGENTS.md` §15 + guard `deploy` ใน `gate-core`
6. FE แก้ 3 ครั้ง: HS ค้าง (setupAReentry) · IPO ค้าง (prevRank/curRank + timeout) · token หายทำให้ไม่เคยอ่านค่าจาก BE

## 2) งานถัดไป (เรียงลำดับ)

| id | งาน | ตรวจ | เกณฑ์ผ่าน |
|---|---|---|---|
| P1 | ยืนยัน trigger สแกน IPO ทำงานทุกวัน | `action=engineTriggersList` + `ipoState.at` | อัปเดตเองภายใน 24 ชม. |
| P2 | ทบทวน `ipoFibMin = 40` หลังครบสัปดาห์ | เทียบ ZONE ที่เกิดจริง | มีบันทึกผล |
| P3 | ตรวจแผงรายละเอียดหน้า IPO ว่า Fib 61.8 ครบ | เปิดหน้า + เทียบ `ipoState` | ตัวเลขตรงกัน |
| P4 | push ไฟล์ DAYTRADE ที่ค้างของ session อื่น | `git status` | ไม่มีไฟล์ค้าง |

## 3) คำถามค้าง

1. `ipoFibMin` จะคงที่ 40 หรือปรับตามช่วงตลาด

## 4) ค่าที่วัดได้ ณ ปิด

| รายการ | ค่า |
|---|---|
| api version | 9.7.64 |
| engineInfo.fund / signals | 9.7.56 / 9.7.56 |
| FUNDAMENTALS | 27 แถว (ACTIVE 20 · CLOSED 7) |
| MOAT MANUAL | 17 ตัว |
| ipoFibMin | 40 |
| IPO levels | ZONE 5 · WATCH 9 · NONE 10 |
| ค่าธรรมเนียม OVER | 12 แถวสหรัฐ |
| RR SPCX | ซื้อคืน 126.82 |
| deploy gate | NO DEPLOY NEEDED |
| git head | 8236bd7 |

## 5) กับดัก

- `ipoState` และ `ipoRule` ต้องมี token · ถ้าไม่แนบจะได้ `ok:false` และหน้าเว็บดูเหมือนสูตรผิด
- หน้าเว็บเคยเขียนระดับทับ BE · ตอนนี้ BE เป็นผู้เขียนฝ่ายเดียว ห้ามเปิด `pushIpoState` กลับมา
- `node --check` ไม่จับตัวแปรที่ถูกลบแต่ยังเรียกใช้ · ต้องรัน `tools/test_fe_scope.js`
- `ipoSaveState_` merge ทุกครั้ง ล้างสถานะด้วย `items: []` ไม่ได้
- หน้าต่าง Fibo ของ FE กับ BE ต่างกันถ้าไม่ตัดแท่งก่อนวัน IPO
- เปลี่ยนค่าในชีตแล้วต้อง `ipoScanNow` หนึ่งครั้ง ระดับจึงเปลี่ยน
- `freePerMonth` คง 0 · ห้ามรัน `feeRecalc apply` เขียนทับสลิป
- แคชของเบราว์เซอร์: เปลี่ยน LS key เป็น v2 แล้ว ค่าเก่าจะถูกทิ้ง

## 6) ไฟล์ที่แตะ

- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.60.gs` … `_V9.7.64.gs`
- `assets/js/MyAssets_IPO.js`
- `assets/js/MyAssets_HolyShit.js`
- `MEMORY/2026-12-12_DECISIONS_P1_P2.md`
- `MEMORY/AUDIT/2026-12-12_ANALYSIS_P2_Fibo.md`
- `MEMORY/AUDIT/2026-12-12_SPEC_HS_Parity.md`
- `Context Summary/2026-12-12_Context_Summary_IPO_Model_And_Fixes.md`
- `Context Summary/2026-12-12_Session_Handover.md`
- `tools/deploy_gate.py`
- `tools/test_v9760.js` · `test_v9761.js` · `test_v9762.js` · `test_v9763.js` · `test_v9764.js`
- `tools/test_fe_scope.js` · `test_hs_parity.js`

## 7) Pickup checks

1. `python tools\deploy_gate.py check` = NO DEPLOY NEEDED
2. `action=version` = 9.7.64
3. `action=engineInfo` fund และ signals = 9.7.56
4. `action=ipoRule` fibMin = 40
5. `action=ipoState` ZONE = 5 (FOIL · ADRX · ATTO · ETRA · MDRN)
6. งานถัดไปข้อแรกคือ P1 ตรวจ trigger
