# Release Note — PORTFOLIO_DB v9.8.2 (D30 Loss Guard เพิ่ม EMA50/MACD + auto-mute บังคับ + sweep)

- วันที่: 2026-12-29 · ต่อจาก 9.8.1 · ตามคำสั่ง "ทำงานค้างส่วนที่เหลือให้เสร็จ"

## สิ่งที่ทำ

| # | เรื่อง | รายละเอียด |
|---|---|---|
| 1 | EMA50 / MACD gate | `lossGuardCheck_` ดึง daily bars ผ่าน getIPOChartData_ (ถ้าได้ ≥50 แท่ง) → ราคา < EMA50 หรือ MACD(12,26) < 0 → veto BUY |
| 2 | auto-mute บังคับ | verdict ที่ `ruleAutoMute_()` คืน muted (sample ≥10 และ hit<50%) → lossGuardCheck_ บล็อก BUY ของ verdict นั้นทันที |
| 3 | lossGuardSweep_ | action `lossGuardSweep` (dry-run default) ตรวจแผน BUY ที่ยัง PLANNED กับด่านใหม่ → `{apply:true}` ตั้ง STATUS = `BLOCKED` (ปิดแผนค้างที่ไม่ผ่าน) |
| 4 | route | `lossGuardSweep` |

## ผลทดสอบ

| ชุด | ผล |
|---|---|
| tools/test_planner_merge.js | 153 passed · 0 failed |
| tools/test_v9764.js V9.8.2 | 37 passed · 0 failed |
| node --check | ผ่าน |

## ข้อจำกัด

- EMA/MACD ใช้ได้เมื่อดึงแท่งเทียนได้ (ถ้าดึงไม่ได้จะข้ามเงื่อนไขนี้)
- auto-mute ปัจจุบันยังไม่มี verdict ไหนเข้าเกณฑ์ (sample ยังน้อย)
- หลัง deploy ควรเรียก lossGuardSweep dry → apply เพื่อจัดการแผน BUY ค้าง
