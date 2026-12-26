# Release Note — PORTFOLIO_DB v9.7.94 (ROLLBACK D23: กลับไปใช้ WATCHLIST)

- วันที่: 2026-12-26 · ต่อจาก 9.7.93
- คำสั่งพี่อู: "ไม่ใช่สิ่งที่ผมต้องการ … ข้อมูลกระจัดกระจาย เพิ่มเวลาในการตรวจสอบ … อยากจะ Rollback กลับไปที่เดิม"
- การตัดสิน: ยกเลิกการยุบ Watchlist เข้า REALTIME (D23/D23.1) ทั้งหมด

## สิ่งที่ทำ

| # | รายการ |
|---|---|
| R1 | โค้ด 9.7.94 = โค้ด 9.7.91 ทุกอย่าง (WATCHLIST เป็น master เหมือนเดิม: listWatchlist_, watchlistAdd_/Remove_, seed/restore, setTargetPrice_, syncWatchlist_, watchlistImport_) |
| R2 | เพิ่ม action `rtWatchlistRollback_` — ล้างบล็อกที่เคยเพิ่มใน REALTIME: AB1:AH20 (US) และ AJ1:AP20 (TH) |
| R3 | หลัง deploy: เรียก rtWatchlistRollback → ล้างคอลัมน์ที่เพิ่ม; WATCHLIST เดิม (21 แถว) ยังอยู่ครบและกลับมาเป็นแหล่งข้อมูลหลักทันที |
| R4 | คืนแถว BKK:SAT ที่เคยเคลียร์เพื่อเปิดช่องให้ AOT: เรียก realtimeEnsure + refreshPrices |

## สิ่งที่ยังเหลือต่างจากก่อนเริ่ม D23 (บันทึกไว้)

- GROUP ในบล็อกราคา REALTIME ของ 21 watchlist ticker ถูกเขียนเป็นค่า GROUP จาก WATCHLIST ระหว่าง migrate (ไม่มี snapshot ค่าเดิมของคอลัมน์ GROUP) — ค่าเดียวกันกับที่ watchlist ใช้อยู่
- แถว BKK:SAT ถูกเติมกลับ (ticker + ราคา) แต่ลำดับแถวอาจไม่เหมือนเดิม
- ไม่มีการแตะข้อมูล IPO (W:AA) · allocation · misc · forex

## ผลทดสอบ

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js` | 130 passed · 0 failed |
| `tools/test_v9764.js V9.7.94` | 37 passed · 0 failed |
| `node --check` | ผ่าน |
