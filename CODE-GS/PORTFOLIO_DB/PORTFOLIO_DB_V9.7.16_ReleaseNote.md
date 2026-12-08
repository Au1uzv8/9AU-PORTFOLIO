# PORTFOLIO_DB V9.7.16 — Release Note

วันที่: 2026-12-08
สถานะ: โค้ดพร้อม · **รอ deploy**

## O20 — TELEGRAM_LOG

| # | รายการ |
|---|---|
| 1 | ชีต `TELEGRAM_LOG`: TIME · CHAT_ID · KIND · TEXT · SOURCE · OK |
| 2 | `sendTelegram_` บันทึกทุกข้อความ ทั้งสำเร็จและล้มเหลว |
| 3 | action `listTelegramLog {limit}` ให้ Session อื่นอ่านข้อความได้ |
| 4 | ข้อความยาวตัดที่ 4,000 ตัวอักษร |

## P5 — วงเงินเสี่ยงใน Telegram

คำนวณ
- sleeve = 25% ของ `netWorthTHB`
- วงเงินเสี่ยงวัน = 2% ของ sleeve
- ใช้ไป = ผลขาดทุนของไม้ RECORDED ที่ปิดวันนี้
- แสดง: `วงเงินเสี่ยงวันนี้: X บาท (ใช้ไป Y · เหลือ Z)`

## แก้ maxDrawdown

เดิมคิด % จาก peak ของกำไรสะสม ทำให้ตัวเลขเกินจริง (3,459%)
ใหม่
- `maxDrawdownTHB` = เม็ดเงิน drawdown
- `maxDrawdownPct` = maxDD ÷ sleeve × 100

## หลัง deploy

1. `?action=version` ต้องได้ 9.7.16
2. รัน `dayTradeCron` 1 ครั้ง → ข้อความมีบรรทัดวงเงินเสี่ยง
3. `?action=listTelegramLog` ต้องเห็นข้อความล่าสุด
4. `dayTradeStats` ต้องมี `maxDrawdownTHB` และ % ไม่เกิน 100
