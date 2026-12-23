# Release Note — PORTFOLIO_DB v9.7.87 (D18 WATCHLIST เป้าซื้อว่าง)

- วันที่: 2026-12-23 · ต่อจาก 9.7.86
- อาการ: 10 วันไม่มีคำแนะนำซื้อหุ้นไทยเลย
- ต้นเหตุ: WATCHLIST master ทั้ง 19 แถว TARGET_BUY/TARGET_SELL ว่าง → rebalancePlan_ filter uy > 0 ไม่ผ่านเลย → ไม่มีผู้สมัคร
- แก้:
  - watchlistRestoreTargets_({apply:true}) กู้เป้าจาก ALERT_TARGETS (targetBuyPrice/targetSellPrice) หรือ 52W
  - syncWatchlist_ ส่ง buy/sell เป็น undefined เมื่อ 0 → ไม่ทับเป้าใน ALERTS
  - 
ebalancePlan_ แยกข้อความ "WATCHLIST ไม่มี TARGET_BUY (เป้าซื้อว่าง)" + sysLog_ WATCHLIST_NO_TARGETS
  - digest เตือน "⚠ WATCHLIST ไม่มีเป้าซื้อ — การแนะนำซื้อหยุดอยู่" เมื่อพบ
- ผลทดสอบ: test_planner_merge 114 passed · 0 failed
