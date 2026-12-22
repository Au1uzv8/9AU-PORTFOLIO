# Release Note — PORTFOLIO_DB v9.7.85 (D17 feeOverride จากสลิป)

- วันที่: 2026-12-22 · ต่อจาก 9.7.84
- ที่มา: สลิป BDMS 21/12 มีคูปองค่าคอมฟรี 6.09 → จ่ายจริง 4,060.30 แต่ระบบคิด 4,066.82 · กฎ: สลิปถูกต้องเสมอและอยู่ชั้นบนสุด
- แก้: updateThaiTrade_ รับ payload.feeOverride {commission, clearingFee, setFee, tsdFee, regFee, vat, totalFee, netTHB, isFreeTrade, feeRule} → ใช้แทนสูตร
- ใช้เมื่อไหน: ค่าธรรมเนียมในสลิปต่างจากสูตร (คูปอง/โปรโมชัน)
- ผลทดสอบ: test_planner_merge 111 passed · 0 failed · node --check ผ่าน
