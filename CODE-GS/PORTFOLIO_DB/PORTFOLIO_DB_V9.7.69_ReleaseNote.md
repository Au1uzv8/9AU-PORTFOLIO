# Release Note — PORTFOLIO_DB v9.7.69 (D6 เวลาในคิว)

> วันที่: 2026-12-12 · ต่อจาก 9.7.68 (deploy แล้ว 22:52) · ไฟล์: `PORTFOLIO_DB_Code_V9.7.69.gs`
> ที่มา: preview หลัง deploy แสดงเวลาเป็น `[Fri Dec 11 2026 ]` และรายการหมดอายุไม่ถูกคัดออก

## 1) สิ่งที่แก้

| # | เรื่อง | ก่อน | หลัง |
|---|---|---|---|
| D6.1 | เวลาในคิว | ชีตคืนค่าเป็น Date → `shortStamp_` อ่านไม่ได้ แสดง `Fri Dec 11 2026` | เพิ่ม `queueTimeStr_` แปลงเป็น `yyyy-MM-dd HH:mm:ss` ใช้ทั้ง `drainQueue_` และ `peekQueue_` |
| D6.2 | TTL ของคิว | `new Date(String(Date))` ได้ NaN → รายการหมดอายุไม่ถูกคัดออก | แปลงเวลาก่อนคำนวณ TTL ทุกครั้ง |
| D6.3 | Header | บรรทัด "Full Version" ค้างที่ 9.7.59 | ตั้งเป็น 9.7.69 และมี unit check บังคับให้ตรงกับ `APP_VERSION` |

## 2) ผลทดสอบ

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js` | 31 passed · 0 failed |
| `tools/test_v9764.js V9.7.69` | 37 passed · 0 failed |
| `node --check` | ผ่าน |

เพิ่ม check: Header Version = APP_VERSION · queueTimeStr_ ถูกใช้ทั้งสองฟังก์ชัน

## 3) ข้อค้างที่พบระหว่างตรวจ

- แผน `FOIL BUY 35.5038 @ 16` ที่สร้างไว้ก่อนแก้ gate ยังค้างใน DAY_TRADE ถึง 2026-12-14 · ระบบจะไม่สร้างใหม่แล้ว แต่แผนเดิมยังอยู่ ต้องยกเลิกในชีตเองถ้าไม่ต้องการ
