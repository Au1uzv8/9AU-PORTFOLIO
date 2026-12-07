# PORTFOLIO_DB V9.7.4 — Release Note

วันที่: 2026-12-07
สถานะ: **deploy แล้ว** (2026-12-07 · `?action=version` = 9.7.4 · ทดสอบ auditAdd/List/Delete ผ่าน)

## สิ่งที่เปลี่ยน

| # | รายการ |
|---|---|
| 1 | สร้างชีต `AUDIT` อัตโนมัติ 9 คอลัมน์: ID · AT · ACTION · KIND · REF_ID · TICKER · DETAIL · SOURCE · ACTOR |
| 2 | action `auditAdd` — เขียน log หนึ่งแถว |
| 3 | action `auditList` — อ่าน log ทั้งหมด |
| 4 | action `auditDelete` — ลบแถวตาม id (ใช้แก้ mistaken log) |
| 5 | bump version เป็น 9.7.4 |
| 6 | `SLIP_TOOLS/slip_review.py` เรียก `auditAdd` ทุกครั้งที่อนุมัติ/ปฏิเสธ |

## ขั้นตอน deploy

1. เปิด Apps Script ของ PORTFOLIO_DB
2. แทน Code.gs ด้วย `PORTFOLIO_DB_Code_V9.7.4.gs`
3. Deploy → Manage deployments → Edit → Version: New version → Deploy
4. เรียก `?action=version` ต้องได้ 9.7.4
5. แจ้งกลับเพื่อทดสอบ auditAdd/auditList/auditDelete

## ทดสอบหลัง deploy

```
?action=auditAdd&payload={"action":"self_test","kind":"system","detail":"deploy test"}
?action=auditList
?action=auditDelete&payload={"id":"<id ที่ทดสอบ>"}
```

## ความเสี่ยง

- `auditDelete` เป็นการลบถาวร ใช้เฉพาะแก้แถวที่สร้างผิด
- ชีต AUDIT ไม่ผูก gviz และไม่แสดงบนหน้าเว็บ
