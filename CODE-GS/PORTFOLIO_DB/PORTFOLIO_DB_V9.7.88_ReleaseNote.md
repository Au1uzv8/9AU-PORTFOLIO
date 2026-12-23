# Release Note — PORTFOLIO_DB v9.7.88 (D19 watchlistAdd_ ไม่ลบเป้า/MOAT)

- วันที่: 2026-12-23 · ต่อจาก 9.7.87
- ที่มา: พี่อูถามว่าเป้าซื้อ/ขาย และ MOAT มาจากไหน · พบว่า Dialog Watchlist ส่งแค่ ticker+market แต่ watchlistAdd_ ถ้า ticker มีอยู่แล้วเขียนทับทั้งแถวด้วย default 0/blank → เป้าหายทั้งตาราง (น่าจะเกิดจากการเพิ่ม ticker ซ้ำ)
- แก้:
  - watchlistAdd_: มีอยู่แล้ว = updateRow_ เฉพาะฟิลด์ที่ส่งมา (group/buy/sell/moat/priority/active/note) · ticker ใหม่ = ค่า default เดิม
  - หน้าไทย/US: ถ้า existed → toast "มีอยู่แล้ว — แก้ราคาเป้าโดยดับเบิลคลิกแถว" ไม่เขียนทับ
- แหล่งข้อมูล: WATCHLIST.TARGET_BUY/SELL ← modal ตั้งราคาเป้า (setTargetPrice) + ALERTS · MOAT ← FUNDAMENTALS (syncWatchlist_) · Dialog มีแค่ ticker
- ผลทดสอบ: test_planner_merge 116 passed · 0 failed
