# Release Note — PORTFOLIO_DB v9.8.3 (D30.1 EMA50 เทียบราคาแผน)

- วันที่: 2026-12-29 · ต่อจาก 9.8.2 · พี่อูเลือก "ใช้ค่าแนะนำ"
- ที่มา: QQQI BUY ถูก block เพราะราคาตลาด 50.3701 < EMA50 50.37 (ต่าง 0.0001 = borderline)
- แก้: lossGuardCheck_ → EMA50 ใช้ `price` (PRICE_REF/ราคาแผน) เป็นตัวเทียบ ไม่ใช่ราคาปิดล่าสุด
  - ก่อน: `closes[last] < EMA50` → block
  - หลัง: `Number(price) < EMA50` → block (เช่น QQQI BUY limit 43.83 < EMA50 50.37 → ยัง block แต่เหตุผลชัดเจน)
- MACD ยังคงใช้ closes (trend) เหมือนเดิม
- ผลทดสอบ: test_planner_merge 155 passed · test_v9764 37 passed
