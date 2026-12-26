# Release Note — PORTFOLIO_DB v9.7.93 (D23.1 ย้ายบล็อก watchlist ไปคอลัมน์ว่างจริง)

- วันที่: 2026-12-26 · ต่อจาก 9.7.92
- พบระหว่าง dry-run/gviz: คอลัมน์ W:AA ของ REALTIME มีข้อมูล **IPO** (Name, US-TH-Ticker, ราคา, IPO Date, ราคาล่าสุด) — ถ้าใช้ layout เดิม (W:AC / AE:AK) จะเขียนทับข้อมูล IPO
- แก้: บล็อก watchlist ใหม่ย้ายไปคอลัมน์ว่างจริง
  - US: **AB1:AH20** (28–34)
  - TH: **AJ1:AP20** (36–42)
- W:AA (IPO) ไม่ถูกแตะ · บล็อกราคา K:O / Q:U และโซนอื่นไม่แตะ
- ยังไม่ได้ apply migration (9.7.92 ไม่ได้เขียนข้อมูลใด ๆ) — WATCHLIST เดิมยังครบ 21 แถว

## ผลทดสอบ

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js` | 135 passed · 0 failed |
| `tools/test_v9764.js V9.7.93` | 37 passed · 0 failed |
| `node --check` | ผ่าน |
