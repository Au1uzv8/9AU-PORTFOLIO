# PORTFOLIO_DB V9.7.13 — Release Note

วันที่: 2026-12-08
สถานะ: โค้ดพร้อม · **รอ deploy**

## ต้นเหตุ

`DONE_DATE` ไม่ได้ผูกกับการติ๊ก checkbox โดยตรง
- ติ๊กในชีต → ไม่มี trigger เขียนวันที่
- `updateDayTrade` ตั้งวันที่เฉพาะเมื่อส่ง `doneDate` มาเท่านั้น

จึงเกิดแถว RECORDED ที่ DONE_DATE ว่าง (DELTA)

## สิ่งที่เปลี่ยน

| # | รายการ |
|---|---|
| 1 | `onEdit(e)` ประทับ `DONE_DATE` เมื่อติ๊ก DONE และล้างเมื่อยกเลิก |
| 2 | `updateDayTrade` ตั้งวันนี้อัตโนมัติเมื่อ `done=true` และยังไม่มีวันที่ |
| 3 | `updateDayTrade` ล้างวันที่เมื่อ `done=false` |
| 4 | bump version เป็น 9.7.13 |

## ข้อมูลที่แก้แล้ว

- `J-261207153000-996` (DELTA) ตั้ง `DONE_DATE = 2026-12-08` ผ่าน API แล้ว

## หลัง deploy

1. `?action=version` ต้องได้ 9.7.13
2. ติ๊กแผนใหม่ → DONE_DATE ขึ้นทันที
3. ยกเลิกติ๊ก → DONE_DATE ถูกล้าง
