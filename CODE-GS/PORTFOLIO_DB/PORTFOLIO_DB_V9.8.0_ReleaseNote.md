# Release Note — PORTFOLIO_DB v9.8.0 (D28 Outcome tracking ลงชีต PLAN_OUTCOME)

- วันที่: 2026-12-29 · ต่อจาก 9.7.99
- เพิ่ม planOutcomeUpdate_(p) + action planOutcomeUpdate
  - ดึงแท่งเทียนรายวัน Yahoo ผ่าน getIPOChartData_ (ไม่ต้องมีข้อมูลкраниаль كثير) · cache ต่อ ticker ในคำเรียก
  - BASE = close ของแท่งแรกที่ date >= PLAN.DATE
  - H5/H10 = close ที่ +5/+10 แท่งจาก base → RET% และ OUTCOME (HIT/MISS ตามทิศทางของ ACTION: BUY ขึ้น = HIT · EXIT/TRIM ลง = HIT)
  - เขียนชีต PLAN_OUTCOME (14 คอลัมน์) เมื่อ {apply:true} · ค่าเริ่มต้น dry-run
  - คืน groups ต่อ VERDICT: n, h5n, h5hit, h5rate, h10n, h10hit, h10rate
- ข้อจำกัด: ใช้ daily close · แท่งยังไม่ถึง horizon → ช่องว่าง · ใช้ Yahoo (ถ้าดึงไม่ได้จะข้าม ticker นั้น)
- ผลทดสอบ: test_planner_merge 147 passed · test_v9764 37 passed
