# Release Note — PORTFOLIO_DB v9.7.59 + FE HolyShit

> วันที่: 2026-12-12 · สถานะ: เขียนโค้ดเสร็จ · ยังไม่ deploy
> คู่เครื่องอ่าน: `portfolio_db_v9_7_59_release.json`
> ที่มา: งาน N3 · audit 2026-12-11 จัดความเสี่ยง "สูง" — FE HS กับ BE HS ตัดสินคนละเกณฑ์
> ข้อกำหนดก่อนลงมือ: `MEMORY/AUDIT/2026-12-12_SPEC_HS_Parity.md`

## 1) แก้อะไร

เดิมหน้าเว็บและ planner คำนวณ HolyShit คนละสูตร ต่างกัน 5 จุด (MOAT, เพดาน RSI, RSI ต้องขึ้น, dd, ป้ายชื่อ)

ใหม่: BE เป็นผู้ตัดสินฝ่ายเดียว หน้าเว็บแสดงผลที่ได้ ไม่คำนวณซ้ำเว้นแต่ payload ไม่มีผลมา

## 2) กลไกใหม่ฝั่ง BE

| ของใหม่ | หน้าที่ |
|---|---|
| `hsRuleInfo_()` | ค่าคงที่ HS แหล่งเดียว: minMoat 4 · rsiMax 45 · ddMax −5 · momentum true · rsiDip 35 · ddConfirmed −10 |
| `hsEvalItem_(h, cfg)` | ตัวตัดสิน P1–P3 ตัวเดียว ใช้ทั้ง planner และ payload |
| `hsSummaryDecorated_()` | เติม `verdict` · `signal` · `ruleReason` · `ruleId` · `rsiPrev` · `dd` ลงทุก item |
| route `hsSummary` | เปลี่ยนไปเรียกตัว decorated |

`runHsScan_` เลิกคำนวณเอง เรียก `hsEvalItem_` แทน — สูตรเดียวจริง

## 3) กลไกใหม่ฝั่ง FE

| ของใหม่ | หน้าที่ |
|---|---|
| `HS_RULE` | ค่าคงที่ชุดเดียวกับ BE ใช้เฉพาะทางถอย |
| `evaluateItem` | ใช้ `raw.verdict` ก่อน · แปลง P1→BUY_CONFIRMED · P2→BUY_PENDING · P3→ตาม signal |
| ทางถอย | ถ้าไม่มี verdict ให้คำนวณด้วยกติกาเดียวกับ BE (รวม RSI ต้องขึ้น) |

## 4) ตัวกันเพี้ยน

`tools/test_hs_parity.js` ดึงค่าคงที่ 5 ตัวจากทั้งสองไฟล์มาเทียบ ถ้าใครแก้ข้างเดียว test fail ทันที

## 5) ผลทดสอบ

| ชุด | ผล |
|---|---|
| `test_hs_parity.js` | 27/27 |
| `test_v9756.js` กับ 9.7.59 | 42/42 |
| `test_v9757.js` กับ 9.7.59 | 29/29 |
| `test_v9758.js` กับ 9.7.59 | 31/31 |
| `test_n5_engine.js` | 10/10 |
| `node --check` BE + FE | ผ่าน |
| รวม | 139 ข้อ |

## 6) พฤติกรรมที่จะเปลี่ยน

| เรื่อง | ก่อน | หลัง |
|---|---|---|
| P1 ของ planner | RSI ≤ 45 · dd ≤ −5 · RSI ต้องขึ้น | เท่าเดิม (BE เป็นหลัก) |
| P1 ของหน้าเว็บ | RSI ≤ 35 · ไม่บังคับ dd ตอน pending · ไม่ตรวจ RSI ขึ้น | ตรงกับ BE แล้ว |
| ป้ายชื่อ | 2 แบบ (confirmed/pending) | ยังคง 2 ป้าย แต่มาจาก verdict เดียว |
| SIGNAL ที่หายไป | — | `SETUP_A_V2` และ `OVERSOLD_WATCH` ไม่ถูกสร้างจากสูตรแล้ว (BE ไม่มีสองระดับนี้) |

ข้อสุดท้ายคือสิ่งที่จะเห็นชัดบนหน้าเว็บ — ถ้าพี่อูยังต้องการสองสถานะนี้ บอกได้ ผมจะเพิ่มเป็น P2/P3 ฝั่ง BE เพื่อให้กลับมา

## 7) ขั้น deploy — ต้องทำทั้งสองฝั่ง

| # | ฝั่ง | งาน |
|---|---|---|
| 1 | BE | วาง `PORTFOLIO_DB_Code_V9.7.59.gs` ทับ `Code.gs` แล้ว Deploy → New version |
| 2 | BE | ตรวจ `action=version` = 9.7.59 และ `action=hsSummary` มีคำว่า `verdict` ทุก item |
| 3 | FE | commit + push `assets/js/MyAssets_HolyShit.js` ขึ้น GitHub Pages |
| 4 | FE | เปิดหน้า HolyShit ตรวจว่า P1 ตรงกับ `action=hsScan` |
| 5 | ทั้งคู่ | `python tools\deploy_gate.py ack` หลังยืนยัน |

ถ้า push FE ก่อน BE หน้าเว็บจะยังคำนวณเองด้วย `HS_RULE` (ทางถอย) จึงไม่พัง แต่ผลอาจต่างจาก planner จนกว่า BE จะขึ้น

*จัดทำโดย DSH · CODE-05 · 2026-12-12*
