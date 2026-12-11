# Release Note — PORTFOLIO_DB v9.7.45 (Cleanup P1)

> วันที่: 2026-12-11 · ฐานจาก v9.7.44 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.45.gs`
> ที่มา: คำสั่งพี่อูให้ทำความสะอาดโค้ด · เลือกทาง A (P1 เท่านั้น)
> คู่เครื่องอ่าน: `portfolio_db_v9_7_45_release.json`

## 1) สิ่งที่ทำ

| # | งาน | ผล |
|---|---|---|
| 1 | `API_computeSummary_` เลิกอ่านชีต REALTIME ซ้ำ | ใช้ `rt.priceMap` / `rt.stats52` ที่ `readRealtime_` เตรียมไว้ (กรอง GUARD แล้ว) |
| 2 | รวมตัวอ่านราคา | fallback ของ holding และ watchlist เรียก `readRealtime_` แทนการเขียนช่วงอ่านเอง |
| 3 | memo `getSettings_` | อ่าน CONFIG ครั้งเดียวต่อคำขอ · reset อัตโนมัติเมื่อเขียน CONFIG (appendObj_ / updateRow_ / setConfig_) |
| 4 | `seedConfigRows_` | `seedMarketHours` และ `seedFeeSettingsV952_` ใช้ scaffolding ชุดเดียว |
| 5 | ไม่ลบฟังก์ชัน manual | `setupSSID` · `seedMarketHours` ยังอยู่ (งานตั้งค่าระบบ) |

## 2) ตัวเลข

| รายการ | ก่อน | หลัง |
|---|---|---|
| บรรทัดทั้งไฟล์ | 6,111 | 6,063 |
| ตัวอ่าน REALTIME | 3 ชุด | 1 ชุด (`readRealtime_`) |
| อ่าน CONFIG ต่อคำขอ (สูงสุด) | 12 | 1 |
| การอ่านชีต REALTIME ใน summary | 1 ครั้ง/รอบ | 0 |

## 3) ผลทดสอบ

| ชุด | ผล |
|---|---|
| v9.7.45 `tools/test_v9745.js` | 18/18 |
| v9736 · v9740 · v9741 · v9742 · v9743 · v9744 รันกับ 9.7.45 | ผ่านทั้งหมด (fail เฉพาะ version pin) |
| syntax | ผ่าน |

## 4) หลัง deploy — ตรวจ

1. `?action=version` = 9.7.45
2. `?action=cronStatus` — รอบปกติควรใกล้ 5 วิ
3. `?action=systemLog` — ดูว่า `CRON_SLOW` ที่เกิดจาก portfolio ยังเท่าเดิมหรือดีขึ้น
4. `?action=summary` — ตัวเลข netWorth/สัดส่วนต้องเท่าเดิม (ไม่เปลี่ยนพฤติกรรม)

## 5) ยังไม่ทำ (P2/P3)

- เพิ่มเวลาแต่ละช่วงใน `API_computeSummary_` เพื่อหาว่าอะไรกิน 70 วิในรอบที่ผ่าน gate
- memo `readTable_` สำหรับชีต config ที่อ่านบ่อย
- เปลี่ยน catch ว่างบนเส้นทางสำคัญเป็น `sysLog_`
- แยก `runAlertAgent_` / `rebalancePlan_` เป็นฟังก์ชันย่อย
