# Release Note — PORTFOLIO_DB v9.7.99 (D27 Outcome tracking)

- วันที่: 2026-12-29 · ต่อจาก 9.7.98
- เพิ่ม planHitRate_() + action planHitRate: hit-rate ต่อ VERDICT
  - ใช้ราคาปัจจุบันเทียบ PRICE_REF ของแผน: BUY (ขึ้น)=hit · EXIT/TRIM (ลง)=hit
  - คืน groups: verdict, n, hit, hitRatePct, avgAlignedPct · plansUsed · asOf
  - แผนที่ไม่มี PRICE_REF (เช่น TRIM) ถูกตัดออกจากการคำนวณ
- ข้อจำกัด: เป็น snapshot ณ วันนี้ ไม่ได้คำนวณ ณ วันครบกำหนด/ horizons · ยังไม่บันทึกลงชีต новый
- test_planner_merge 144 passed · test_v9764 37 passed
