# Release Note — PORTFOLIO_DB v9.8.5 (D31.1 ack ไม่มีวันหมดอายุ)

- วันที่: 2026-12-30 · ต่อจาก 9.8.4
- หลัง deploy 9.8.4: `bootstrap.dayTradeAck` = ['BKK:ONSENS'] — BKK:RCL ไม่ถูกนับเพราะธง POSTPONE อยู่ที่แถว DATE 22/12 (เกิน 7 วันจาก 30/12)
- แก้: `ackTickers_()` ตัดเงื่อนไข 7 วันออก → ticker ใดมีแถว DAY_TRADE ธง POSTPONE หรือ IGNORE อยู่ = รับทราบแล้ว ไปจนกว่าจะล้างธง
- ผล: dayTradeAck จะรวม BKK:RCL, BKK:ONSENS, TSLA, SPCX (ตามธงที่มีอยู่)
- FE ไม่เปลี่ยน (ใช้ dayTradeAck เดิม) — FE_VERSION 9.8.4 เหมือนเดิม
- ทดสอบ: test_planner_merge 158 passed · test_v9764 37 passed · node --check ผ่าน
