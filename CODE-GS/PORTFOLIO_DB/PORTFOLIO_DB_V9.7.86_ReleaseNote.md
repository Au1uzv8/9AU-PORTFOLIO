# Release Note — PORTFOLIO_DB v9.7.86 (D17.1 ค่าธรรมเนียมจากสลิปติดถาวร)

- วันที่: 2026-12-22 · ต่อจาก 9.7.85
- ปัญหา: updateThaiTrade_ คำนวณค่าธรรมเนียมใหม่ทุกครั้งที่เรียก ทำให้ค่าจากสลิป (feeRule slip-promo) ถูกทับ เช่นตอนอนุมัติสลิป
- แก้: ถ้าแถวเดิมมี feeRule ขึ้นต้นด้วย slip และผู้เรียกไม่ส่ง feeOverride → คงค่า commission, clearingFee, setFee, tsdFee, regFee, vat, totalFee, netTHB, isFreeTrade, feeRule เดิมไว้
- ส่ง feeOverride ใหม่ได้เสมอเมื่อต้องการเปลี่ยนค่าจากสลิป
- ผลทดสอบ: test_planner_merge 111 passed · test_v9764 37 passed · node --check ผ่าน
