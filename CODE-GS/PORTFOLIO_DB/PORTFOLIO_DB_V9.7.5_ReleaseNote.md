# PORTFOLIO_DB V9.7.5 — Release Note

วันที่: 2026-12-07
สถานะ: โค้ดพร้อม · **รอ deploy**

## สิ่งที่เปลี่ยน (Phase-I Day Trade · background ไม่มี FE)

| # | รายการ |
|---|---|
| 1 | ชีต `DAY_TRADE` 20 คอลัมน์ + checkbox คอลัมน์ DONE |
| 2 | `listDayTrade` · `addDayTrade` · `updateDayTrade` · `clearDayTrade` |
| 3 | `dayTradeCron()` — แผนค้าง + สัดส่วน + อายุถือไทย → Telegram |
| 4 | `installDayTradeTriggers()` — ตั้ง trigger 08:45 / 20:15 วันทำการ |
| 5 | bump version เป็น 9.7.5 |

## ขั้นตอน deploy

1. แทน Code.gs ด้วย `PORTFOLIO_DB_Code_V9.7.5.gs`
2. Deploy → Manage deployments → Edit → New version → Deploy
3. เรียก `?action=version` ต้องได้ 9.7.5
4. ใน Apps Script Editor เลือกฟังก์ชัน `installDayTradeTriggers` แล้ว Run หนึ่งครั้ง
5. ตรวจ Triggers ว่ามี `dayTradeCron` 2 รายการ (08:45, 20:15)

## หลัง deploy

- เจมส์จะ archive 3 แถวเดิมของ DAY_TRADE แล้วสั่ง `clearDayTrade` เริ่มนับ 0
- เพิ่มแผน rebalance (SPCX/IREN/DELTA) เป็นแถวแรก ๆ
- ทดสอบ Telegram ด้วย `dayTradeCron` หนึ่งครั้ง
