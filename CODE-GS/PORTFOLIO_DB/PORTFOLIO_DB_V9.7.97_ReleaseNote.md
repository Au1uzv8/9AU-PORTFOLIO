# Release Note — PORTFOLIO_DB v9.7.97 (D25.1 แก้ข้อความค้างส่งมี ticker ซ้ำ)

- วันที่: 2026-12-29 · ต่อจาก 9.7.96
- พบหลัง deploy 9.7.96: ข้อความค้างส่งที่ย่อแล้วมี ticker ซ้ำ เช่น `• JEPI R-H52: JEPI] ใกล้ 52W High — เตรียม Partial TP` (วงเล็บ [ ถูกตัดก่อน ทำ regex เดิมไม่จับ)
- แก้: `compactQueueLines_` — ถ้าไม่มี `[` เหลือแต่ `] ` ต่อท้ายชื่อ ให้ตัดส่วนก่อน `] ` ออก → `• JEPI R-H52: ใกล้ 52W High — เตรียม Partial TP`
- ผลทดสอบ: test_planner_merge 138 passed · test_v9764 37 passed · node --check ผ่าน
