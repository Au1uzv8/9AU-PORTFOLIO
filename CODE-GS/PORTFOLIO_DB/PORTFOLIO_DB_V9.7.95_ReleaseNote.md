# Release Note — PORTFOLIO_DB v9.7.95 (D24 Stop-Loss alert ชัดเจน + Gatekeeper ครอบ IPO + SL12 วันละครั้ง)

- วันที่: 2026-12-29 · ต่อจาก 9.7.94 · อนุมัติพี่อู A+B+C
- ที่มา: ONSENS รับ Stop-Loss 3 ข้อความในวันเดียว (09:34 SL15, 10:39 SL12, 14:35 SL12 ซ้ำ) — ตัวเลขถูกต้องแต่ถ้อยคำ "เตรียมแผน" กำกวม + SL12 ยิงซ้ำหลังราคาเด้ง; ไม้ IPO BUY 24/12 สร้างก่อน Gatekeeper 9.7.89 ขึ้นระบบ

## สิ่งที่แก้

| # | เรื่อง | รายละเอียด |
|---|---|---|
| A | ถ้อยคำ Stop-Loss | ทุกข้อความ SL ขึ้นต้น "⚠ คำเตือนขาดทุน — ไม่ใช่สัญญาณซื้อหรือซื้อเพิ่ม" · SL20 "พิจารณาตัดขาดทุน/ลดความเสี่ยง" · SL15 "ทบทวนแผน/พิจารณาลดความเสี่ยง" · SL12 "เฝ้าระวังใกล้ชิด/เตรียมพิจารณาลดความเสี่ยง" |
| B | Gatekeeper G7 | fundamentals signal จาก FUNDAMENTALS ขึ้นต้น RISK → ไม่ผ่าน (เฉพาะ BUY) · gateKeeperEnv_ เพิ่ม fund map · gateKeeper_ มี 7 ด่านแล้ว |
| C | SL12 ซ้ำ | ยิงระดับ SL12 ได้ไม่เกิน 1 ครั้ง/วัน ต่อ ticker — property `SL12_DAY_<date>_<ticker>` · prune key ของวันเก่า · SL15/SL20 ยังเหมือนเดิม |

## ผลกับ ONSENS

- Gatekeeper (shadow) ยังไม่บล็อก — เพียงประทับตรา ⚠ WARN
- ถ้าไม้ IPO แบบเดียวกันเกิดหลัง 9.7.95: MOAT 0 → ตก G2 · ราคา 0.63 > TARGET_BUY 0.45 → ตก G4 · fundamentals "RISK: Oversold in Downtrend" → ตก G7 → WARN 4/7 (ไม่ผ่าน)
- ข้อความ SL12 จะไม่ยิงซ้ำในวันเดียวอีก (ครั้งแรกของวันยังแจ้ง)

## ผลทดสอบ

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js` | 133 passed · 0 failed |
| `tools/test_v9764.js V9.7.95` | 37 passed · 0 failed |
| `node --check` | ผ่าน |
| commit | `5f0e7bd` |
