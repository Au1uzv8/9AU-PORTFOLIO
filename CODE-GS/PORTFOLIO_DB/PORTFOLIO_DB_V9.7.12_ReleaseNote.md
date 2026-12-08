# PORTFOLIO_DB V9.7.12 — Release Note

วันที่: 2026-12-08
สถานะ: โค้ดพร้อม · **รอ deploy**

## ปัญหาที่แก้

1. `updateThaiTrade_` ไม่รับ `reviewStatus` → approve สลิปไทยแล้วธงยังเป็น PENDING
2. `slip_review.py` ตรวจ rotation ผิดฟิลด์ (ใช้ amountUSD กับไม้ไทย) → สร้าง rotation ซ้ำ

## สิ่งที่เปลี่ยน

| # | รายการ |
|---|---|
| 1 | `updateThaiTrade_` เรียก `ensureReviewColumns_` และรับ `reviewStatus` |
| 2 | `slip_review.py` เลือกฟิลด์ `amountUSD`/`amountTHB` ตามชนิดไม้ |
| 3 | bump version เป็น 9.7.12 |

## หลัง deploy

- ตั้ง `reviewStatus=OK` ให้ `TH-261208121724-241` (DELTA)
- ตรวจว่าไม่มี rotation ซ้ำ (ลบแถวซ้ำไปแล้ว 1 แถว)
- ทดสอบ `slip_review --approve` กับไม้ไทยครั้งถัดไป
