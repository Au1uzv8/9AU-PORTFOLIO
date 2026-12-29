# Release Note — PORTFOLIO_DB v9.7.98 (D26 กันความขัดแย้ง + ปิด IPO BUY + R-WEIGHT ปล่อยกำไรวิ่ง)

- วันที่: 2026-12-29 · ต่อจาก 9.7.97 · อนุมัติพี่อู "ทำครบทุกข้อ"
- ที่มา: ONSENS ถูก IPO BUY 24/12 (SETUP, RSI 9.71, dd 49.6) ทั้งที่ MOAT 0 / signal RISK Oversold in Downtrend / ราคา 0.63 > TARGET_BUY 0.45 → 29/12 โดน EXIT ที่ R-SL15 → ขาดทุน · SPCX ถูก R-WEIGHT TRIM ซ้ำระหว่างราคาขึ้น

## สิ่งที่ทำ

| # | เรื่อง | รายละเอียด |
|---|---|---|
| A | ปิด IPO BUY อัตโนมัติ | `IPO_AUTO_BUY_ENABLED_ = false` ใน rebalancePlan_ · ถ้ามี dev ≤ −tol จะ blocked note "IPO: ปิดซื้ออัตโนมัติชั่วคราว (D26)" — ไม่มี IPO BUY ใหม่จนกว่าจะเปิดหลังปรับ |
| B | บังคับใช้ Gatekeeper กับ IPO | ใน ipoPick ก่อน makePlan สร้าง probe → `gateKeeper_` → ถ้า verdict !== PASS → `GATEKEEPER_BLOCK_IPO` + ไม่สร้างแผน (เตรียมไว้เมื่อเปิดใช้) |
| C | Gate ครอบทุกแผนวันนี้ | dayTradeCron ตรวจ plansForDigest ที่ STATUS PLANNED/RECORDED · DATE = วันนี้ · ไม่ void/ไม่ DONE → รวมแผนที่ Alert Agent สร้าง เช่น ONSENS EXIT (R-SL15) · บรรทัด "🔎 ด่านคุณภาพแผนวันนี้:" |
| D | R-WEIGHT | 1) ข้าม TRIM ถ้า fundamentals signal ขึ้นต้น BUY / RE-ENTRY / STRONG BUY (log `WEIGHT_TREND_SKIP`) — ปล่อยกำไรวิ่ง · 2) ถ้าตัด: ตัดเฉพาะส่วนที่เกินเพดาน (excess = value − cap%) → หุ้น = shares × excess/value (เดิมตัด 50% เสมอ) |
| E | Outcome tracking / hit-rate | ยังไม่ได้ทำในเวอร์ชันนี้ — ต้องออกแบบตารางผลย้อนหลัง (แผนต่อกฎ → ราคาเป้า vs ราคาจริง) แนะนำทำเป็นขั้นถัดไป |

## ผลทดสอบ

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js` | 142 passed · 0 failed |
| `tools/test_v9764.js V9.7.98` | 37 passed · 0 failed |
| `node --check` | ผ่าน |

ปรับ legacy tests: tests เดิมคาด IPO BUY ถูกสร้าง — เปลี่ยนเป็นการยืนยันว่า IPO ถูกปิดและได้ RB แทน

## หมายเหตุ

- IPO BUY อัตโนมัติหยุดทันที (ทั้ง TH/US) · manual/other paths unaffected
- R-WEIGHT ถ้า signal เป็น Normal(Hold) ยัง trim ส่วนเกินตามปกติ (เช่น JEPI ปัจจุบัน Normal Hold → ยัง trim)
- ยังไม่ทำ E (outcome tracking) — จะสรุปข้อเสนอต่อ
