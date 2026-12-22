# Release Note — PORTFOLIO_DB v9.7.83 (D16 POSTPONE)

> วันที่: 2026-12-22 · ต่อจาก 9.7.81 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.83.gs`
> ที่มา: พี่อูเพิ่มค่า POSTPONE ในคอลัมน์ PARTIAL/IGNORE — รับทราบและข้ามรายการ ไม่ถือเป็นงานค้าง

## 1) ความหมาย

| ค่า | ความหมาย | ต้องมี DONE |
|---|---|---|
| (ว่าง) | ปกติ | - |
| PARTIAL | ทำบางส่วนแล้วหยุด | ต้องติ๊ก DONE |
| IGNORE | ยกเลิกและเพิกเฉย | ไม่ต้อง |
| POSTPONE | รับทราบและข้ามรายการนี้ ไม่ถือเป็นงานค้าง | ไม่ต้อง |

## 2) สิ่งที่แก้

| # | จุด | รายละเอียด |
|---|---|---|
| D16.1 | `voidFlagOf_` | รับ POSTPONE เป็นธงปิดรายการ (เหมือน IGNORE) |
| D16.2 | dropdown ในชีต | รายการเป็น ว่าง / PARTIAL / IGNORE / POSTPONE |
| D16.3 | `dayTradeUpdate_` | ตรวจค่าธงใหม่ ยอมรับ POSTPONE |
| D16.4 | หน้า Day Trade | เพิ่มตัวเลือก POSTPONE + badge + คำอธิบาย |

ผลต่อ planner/digest: POSTPONE ถูกมองเป็นแผนปิดเหมือน IGNORE — ไม่ขึ้นแผนค้าง ไม่กินโควตา และกันสร้าง ticker+action เดิมซ้ำ 7 วัน

## 3) ผลทดสอบ

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js` | 110 passed · 0 failed |
| `tools/test_v9764.js V9.7.83` | 37 passed · 0 failed |
| `node --check` | ผ่าน |
