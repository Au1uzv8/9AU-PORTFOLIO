# Release Note — PORTFOLIO_DB v9.7.91 (D22 US Weighted Average from 2027-01-01)

- วันที่: 2026-12-25 · ต่อจาก 9.7.90
- ที่มา: บทความ Dime 23/12/2569 — ต้นทุนหุ้นสหรัฐเปลี่ยน Compressed FIFO → Weighted Average ตั้งแต่ 1 ม.ค. 2570 (2027-01-01) เฉพาะรายการใหม่ ไม่ย้อนหลัง
- อนุมัติ: พี่อู "เริ่มแก้ไข ตามคำแนะนำ"

## สิ่งที่แก้

| # | จุด | รายละเอียด |
|---|---|---|
| D22.1 | `US_WA_FROM_` | ค่าคงที่ `'2027-01-01'` |
| D22.2 | `fifoPositions_` | ก่อนวันนั้น = FIFO เดิม (ไม่เปลี่ยน) · ตั้งแต่วันนั้น = Weighted Average |
| D22.3 | WA BUY | `costUSD += shares × price` · `shares += shares` → avg ใหม่ถัวเฉลี่ย |
| D22.4 | WA SELL | ตัดต้นทุนด้วย avg เดิม → avg คงเดิม · ขายหมด shares=0, cost=0 |
| D22.5 | เอกสาร | เพิ่ม D7 ใน `MEMORY/2026-12-06_CASHFLOW_DESIGN.md` + `cashflow_design.json` (`cost_method_update_2027`) |

- คง gross (ไม่รวมค่าธรรมเนียม) · เฉพาะหุ้นสหรัฐ · หุ้นไทยไม่เปลี่ยน
- ก่อน 2027 ตัวเลขทุกอย่างเหมือนเดิม (ไม่ retroactive)

## ผลทดสอบ (ตัวเลขจากบทความ)

| กรณี | ผล |
|---|---|
| ขาย 120 ก่อน 2027 (FIFO) | shares 60 · cost 810 · avg 13.50 |
| ขาย 120 วันที่ 2/1/2027 (WA) | shares 60 · cost 683.33 · avg 11.39 |
| WA buy 20@20 + sell 40 | shares 40 · cost 541.66 · avg ~13.54 |

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js` | 130 passed · 0 failed |
| `tools/test_v9764.js V9.7.91` | 37 passed · 0 failed |
| `node --check` | ผ่าน |

## ผลกระทบที่รับรู้

- avgCost, costUSD, unrealized P/L, diffPct จะเปลี่ยนตามวิธี WA ตั้งแต่ 2027 — total P/L เท่าเดิม
- Stop-loss / take-profit alerts (R-SL*, R-TP*) ใช้ diffPct จึงอาจเปลี่ยนจังหวะ — จะตรงกับ Dime มากขึ้น
- R-WEIGHT / allocation ไม่กระทบ (ใช้ market value)
