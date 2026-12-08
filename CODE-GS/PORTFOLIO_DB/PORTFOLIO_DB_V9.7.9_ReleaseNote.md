# PORTFOLIO_DB V9.7.9 — Release Note

วันที่: 2026-12-08
สถานะ: โค้ดพร้อม · **รอ deploy**

## สิ่งที่เปลี่ยน

| # | รายการ |
|---|---|
| 1 | ย้ายคอลัมน์ `DONE` จากตำแหน่ง O มาเป็นคอลัมน์ D (ก่อน `TICKER`) |
| 2 | `DONE_DATE` ย้ายไปหลัง `STATUS` |
| 3 | `ensureDayTradeSheet_` migrate คอลัมน์เดิมโดยรักษาข้อมูล + checkbox |
| 4 | bump version เป็น 9.7.9 |

ลำดับใหม่ 20 คอลัมน์

```
PLAN_ID · DATE · MARKET · DONE · TICKER · ACTION · SHARES · PRICE_REF ·
AMOUNT_THB · STOP · TARGET · DEADLINE · MOAT · VERDICT · REASON ·
STATUS · DONE_DATE · SLIP_FILE · SCORE · NOTE
```

## ขั้นตอน deploy

1. วาง `PORTFOLIO_DB_Code_V9.7.9.gs` → Deploy New version
2. `?action=version` ต้องได้ 9.7.9
3. เรียก `?action=listDayTrade` หนึ่งครั้งเพื่อให้ migrate
4. เปิดชีต DAY_TRADE ตรวจ: DONE อยู่คอลัมน์ D · ข้อมูล 3 แถวครบ · checkbox ใช้งานได้

## ความเสี่ยง

- การ migrate จะอ่าน/เขียนทั้งชีต — ต้องไม่มีคนแก้ชีตระหว่างนั้น (มี LockService กัน)
- ถ้า header ไม่ตรง ระบบจะเรียงใหม่ทุกครั้งที่เรียก — หลัง migrate แล้วจะตรงและไม่ทำซ้ำ
