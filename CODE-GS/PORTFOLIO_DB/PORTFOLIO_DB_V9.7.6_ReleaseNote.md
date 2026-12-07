# PORTFOLIO_DB V9.7.6 — Release Note

วันที่: 2026-12-07
สถานะ: โค้ดพร้อม · **รอ deploy**

## ปัญหาที่แก้

`clearDayTrade` ใน 9.7.5 ใช้ `deleteRows` ลบทุกแถวข้อมูล → Google Sheets ปฏิเสธ
`Sorry, it is not possible to delete all non-frozen rows.`

## สิ่งที่เปลี่ยน

| # | รายการ |
|---|---|
| 1 | `clearDayTrade` เปลี่ยนเป็น `clearContent` (ล้างค่า ไม่ลบแถว) |
| 2 | `listDayTrade` กรองเฉพาะแถวที่มี `PLAN_ID` |
| 3 | bump version เป็น 9.7.6 |

## ขั้นตอน deploy

1. แทน Code.gs ด้วย `PORTFOLIO_DB_Code_V9.7.6.gs`
2. Deploy → New version
3. เรียก `?action=version` ต้องได้ 9.7.6
4. แจ้งกลับ → เจมส์จะ clear + เพิ่มแผน + ทดสอบ cron

## หลัง deploy

- ชีต DAY_TRADE จะว่าง (เหลือหัวตาราง 20 คอลัมน์)
- เพิ่มแผน SPCX / IREN / DELTA พร้อม checkbox ว่าง
- ทดสอบ `dayTradeCron` หนึ่งครั้ง
