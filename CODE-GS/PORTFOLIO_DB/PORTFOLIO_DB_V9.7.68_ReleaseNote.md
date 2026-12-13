# Release Note — PORTFOLIO_DB v9.7.68 (D5 คิวแจ้งเตือน + preview ครบ 4 ชุด)

> วันที่: 2026-12-12 · ต่อจาก 9.7.67 (ยังไม่ deploy) · ไฟล์: `PORTFOLIO_DB_Code_V9.7.68.gs`
> ไฟล์นี้รวม D2/D3 (9.7.66) และ D4 (9.7.67) ไว้แล้ว จึง deploy ครั้งเดียว

## 1) สิ่งที่แก้

| # | เรื่อง | ก่อน | หลัง |
|---|---|---|---|
| D5.1 | preview ไม่มีท่อนค้างส่ง | `previewRound_` ไม่แตะคิว เพราะ `drainQueue_` เปลี่ยนสถานะแถว | เพิ่ม `peekQueue_` อ่านคิวแบบไม่เปลี่ยนสถานะ แล้วแสดงใน preview |
| D5.2 | งบคิวถูกตัดจนเหลือน้อย | `qBudget` ต่ำสุด 150 ตัวอักษร และคิวต่อท้ายสุดจึงถูกตัด | งบคิวขั้นต่ำ 600 · คิวมาก่อน agent · ตัด agent ก่อน |
| D5.3 | ลำดับความสำคัญของ 4 ชุด | digest → แผนอัตโนมัติ → agent → คิว (คิวโดนตัดก่อน) | digest → แผนอัตโนมัติ → คิว → agent (agent ถูกตัดก่อน) |

## 2) ข้อความ 4 ชุดที่ต้องครบในรอบเดียว

| # | ชุด | แหล่ง |
|---|---|---|
| 1 | digest รอบ | `dtDigest_` |
| 2 | แผนอัตโนมัติ / ไม่ทำ | `rebalancePlan_` |
| 3 | ค้างส่ง (รวม 52W High · Breakout · WATCH10 ฯลฯ) | `drainQueue_` (จริง) · `peekQueue_` (preview) |
| 4 | Agent (Alert Agent + HS + Sizing) | `runAlertAgent_` |

## 3) ผลทดสอบ

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js V9.7.68` | 27 passed · 0 failed |
| `tools/test_v9764.js V9.7.68` | 37 passed · 0 failed |
| `node --check` | ผ่าน |

## 4) ข้อเท็จจริงที่แก้ให้ถูก

- BRK.B เป็นหุ้น ไม่ใช่ ETF
- ETF ในระบบมี 4 ตัว: SCHD · SPGP · QQQI · JEPI (จาก FUNDAMENTALS 27 แถว)
- คิว ณ 12/12 22:40 มี 2 รายการ: R-WATCH10 QQQI · R-DTDL SPCX (ยังไม่มี 52W เพราะยังไม่มีตัวชนเงื่อนไข)
