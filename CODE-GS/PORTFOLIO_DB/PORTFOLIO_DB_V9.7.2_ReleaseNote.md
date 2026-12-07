# PORTFOLIO_DB V9.7.2 — Release Note

วันที่: 2026-12-07
สถานะ: **deploy แล้ว** (Apps Script deployment version 56 · `?action=version` = 9.7.2)

## สิ่งที่เปลี่ยน

| # | รายการ |
|---|---|
| 1 | เพิ่ม action `updateSnapshot` → `updateRow_('SNAPSHOT', payload)` |
| 2 | ใช้สำหรับ backfill ค่าหลักทรัพย์ใน SNAPSHOT (O7 ทางเลือก B) |
| 3 | ไม่แตะ cashTHB · forex · ต้นทุน · fxRate |

## เหตุผล

SNAPSHOT 66 แถว ถูกบันทึกด้วยราคา priceMap ที่ค้างในบางช่วง จึงต้องแก้ย้อนหลัง
แต่ BE 9.7.1 ไม่มี action สำหรับแก้แถว SNAPSHOT (มีแต่ `saveSnapshot` ที่เขียนวันปัจจุบัน)

## ขั้นตอน deploy

1. เปิด Apps Script ของ PORTFOLIO_DB
2. แทนที่ Code.gs ด้วย `PORTFOLIO_DB_Code_V9.7.2.gs`
3. Deploy → Manage deployments → Edit (ไอคอนดินสอ) → Version: **New version** → Deploy
4. เรียก `?action=version` ต้องได้ `9.7.2`
5. แจ้งกลับเพื่อรัน backfill ด้วย `snapshot_backfill.py --apply`

## ทดสอบหลัง deploy

```
?action=version
?action=updateSnapshot&payload={"id":"<id ของแถวทดสอบ>","marketUSD":0}
```

ให้ทดสอบกับแถวที่ต้องการแก้จริงเพียงแถวเดียว แล้วตรวจด้วย `listSnapshot` ก่อนรันทั้งหมด

## ความเสี่ยง

- `updateRow_` เขียนทับเฉพาะคอลัมน์ที่ส่งมา — ต้องส่ง id ให้ถูก
- ถ้า deploy ไม่สำเร็จ action ใหม่จะไม่ทำงาน (FE ไม่ได้เรียก action นี้)

## หมายเหตุหลัง deploy ครั้งแรก (2026-12-07)

- action `updateSnapshot` ทำงานแล้ว (ทดสอบเขียนแถวเดิมแบบ no-op ผ่าน)
- แต่ `?action=version` ยังรายงาน 9.7.1 เพราะไฟล์ที่ deploy ยังไม่ได้ bump ค่าคงที่
- แก้ค่าคงที่ใน `PORTFOLIO_DB_Code_V9.7.2.gs` แล้ว — ต้อง deploy ซ้ำอีกครั้งเพื่อให้ version ตรง
