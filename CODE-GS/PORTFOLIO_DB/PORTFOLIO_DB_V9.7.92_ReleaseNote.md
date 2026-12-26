# Release Note — PORTFOLIO_DB v9.7.92 (D23 ยุบ Watchlist เข้า REALTIME)

- วันที่: 2026-12-26 · ต่อจาก 9.7.91 · อนุมัติพี่อู "ใช้ค่าแนะนำ"
- สำรองข้อมูล: `_runtime/watchlist_backup_20261226.json` (WATCHLIST 21 แถว ก่อนย้าย)

## โครงสร้างใหม่ (ต่อท้าย ไม่แตะคอลัมน์เดิม)

| ตลาด | บล็อกราคาเดิม | บล็อก watchlist ใหม่ (7 คอลัมน์) |
|---|---|---|
| US | K2:O20 | W1:AC20 — TARGET_BUY, TARGET_SELL, MOAT, PRIORITY, ACTIVE, NOTE, UPDATED_AT |
| TH | Q2:U20 | AE1:AK20 — เหมือนกัน |

- GROUP ใช้คอลัมน์ GROUP ในบล็อกราคาเดิม (K/Q)
- PriceSync / allocation H6:I9 / misc I1:I4 / forex A1:F17 ไม่แตะ
- เพดานเดิม 19 แถว/ตลาด

## โค้ดที่เปลี่ยน

| ฟังก์ชัน | เปลี่ยน |
|---|---|
| `rtWatchlistRaw_` / `listWatchlist_` | อ่าน watchlist fields จาก REALTIME (เดิม readTable_ WATCHLIST) |
| `rtWatchlistWrite_` | เขียนเฉพาะฟิลด์ที่ส่งลง REALTIME · สร้างแถวราคาให้ถ้าไม่มี |
| `watchlistAdd_` / `watchlistRemove_` | อ่าน/เขียน REALTIME fields (เพิ่มซ้ำยังคง merge semantics D19) |
| `watchlistRestoreTargets_` / `seedWatchlistTargets_` | updateRow_('WATCHLIST'…) → rtWatchlistWrite_ |
| `setTargetPrice_` | อัปเดต ALERT_TARGETS + watchlist fields ใน REALTIME |
| `syncWatchlist_` | MOAT sync เขียนลง REALTIME (เดิม WATCHLIST sheet) |
| `watchlistImport_` | import จาก ALERT_TARGETS เข้า REALTIME |
| `rtWatchlistMigrate_` + action `rtWatchlistMigrate` | ย้าย WATCHLIST → REALTIME (dry-run ก่อน; `{apply:true}` จึงเขียน) |

## ลำดับหลัง deploy

1. `rtWatchlistMigrate` (dry) → ตรวจ 21 แถว matches
2. `rtWatchlistMigrate {apply:true}` → เขียนหัว + ข้อมูล
3. `watchlistList` → 21 แถว ตรง snapshot เดิม
4. `syncWatchlist_` (ทางอ้อมจาก action ใด ๆ) → ALERT_TARGETS ไม่เปลี่ยน

## ผลทดสอบ

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js` | 135 passed · 0 failed |
| `tools/test_v9764.js V9.7.92` | 37 passed · 0 failed |
| `node --check` | ผ่าน |

## หมายเหตุ/ความเสี่ยง

- ช่วงหลัง deploy ก่อน migrate: listWatchlist_ ว่างชั่วคราว (ต้อง migrate ทันที ก่อน cron 20:15)
- WATCHLIST เดิมยังอยู่ (ยังไม่ซ่อน/ลบ) จนกว่าจะตรวจสอบผ่าน 1 สัปดาห์
- ถ้าต้อง rollback: deploy 9.7.91 กลับ และข้อมูล WATCHLIST เดิมยังครบ
