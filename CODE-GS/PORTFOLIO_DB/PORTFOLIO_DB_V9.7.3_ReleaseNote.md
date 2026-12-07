# PORTFOLIO_DB V9.7.3 — Release Note

วันที่: 2026-12-07
สถานะ: **deploy แล้ว** (2026-12-07 · `?action=version` = 9.7.3)

## สิ่งที่เปลี่ยน

| # | รายการ |
|---|---|
| 1 | เพิ่ม action `clearSnapshotBefore` รับ `{date:'YYYY-MM-DD'}` |
| 2 | ลบทุกแถว SNAPSHOT ที่ `date` น้อยกว่าวันตัด (ลบจากล่างขึ้นบน) |
| 3 | คืนค่า `{deleted, kept, cutoff}` |
| 4 | bump version เป็น 9.7.3 |

## ใช้ครั้งเดียว

```
?action=clearSnapshotBefore&payload={"date":"2026-12-01"}
```

ผลที่คาด: ลบ 60 แถว (ต.ค.–พ.ย.) เหลือ 6 แถว (1–6 ธ.ค.)

## ขั้นตอน deploy

1. เปิด Apps Script ของ PORTFOLIO_DB
2. แทน Code.gs ด้วย `PORTFOLIO_DB_Code_V9.7.3.gs`
3. Deploy → Manage deployments → Edit → Version: New version → Deploy
4. เรียก `?action=version` ต้องได้ 9.7.3
5. แจ้งกลับเพื่อรันคำสั่งตัดประวัติ (มี backup ก่อนแล้ว)

## ความเสี่ยง

- เป็นการลบถาวร — backup SNAPSHOT 66 แถวเก็บที่ `_BACKUP\2026-12-07_snapshot_cutoff\snapshot_before_cut.json`
- ถ้าต้องการเก็บประวัติไว้ดูภายหลัง ให้ใช้ไฟล์ backup ก่อนลบ
