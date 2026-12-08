# PORTFOLIO_DB V9.7.11 — Release Note

วันที่: 2026-12-08
สถานะ: โค้ดพร้อม · **รอ deploy**

## ปัญหาที่แก้

1. `clearDayTrade` ไม่ได้รับ `payload` เพราะ router เรียก `clearDayTrade_()` → `force=true` ไม่มีผล
2. ไม่มี action ลบแผนทีละแถว ทำให้ลบแถวทดสอบ/แถวซ้ำไม่ได้

## สิ่งที่เปลี่ยน

| # | รายการ |
|---|---|
| 1 | router: `clearDayTrade` ส่ง `payload` (รับ `force=true`) |
| 2 | เพิ่ม action `deleteDayTrade {id}` |
| 3 | `deleteDayTrade` ปฏิเสธการลบแถว `STATUS=RECORDED` |
| 4 | bump version เป็น 9.7.11 |

## หลัง deploy — ล้างข้อมูลทดสอบ

ลบ 4 แถวที่เกิดจากการทดสอบ (ไม่ใช่แผนจริง)

```
J-261208115754-249  (BKK:TEST2)
J-261208115832-773  (SPCX ซ้ำ)
J-261208115839-907  (IREN ซ้ำ)
J-261208115845-178  (BKK:DELTA ซ้ำ)
```

เก็บ 3 แถวเดิม: `J-261207152954-608` (SPCX RECORDED) · `J-261207152957-967` (IREN) · `J-261207153000-996` (DELTA)

## ขั้นตอน deploy

1. วาง `PORTFOLIO_DB_Code_V9.7.11.gs` → Deploy New version
2. `?action=version` ต้องได้ 9.7.11
3. แจ้งกลับ → เจมส์ลบ 4 แถวทดสอบและตรวจเหลือ 3 แถว
