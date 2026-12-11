# Release Note — PORTFOLIO_DB v9.7.38 (Soft Lease แทน LockService)

> วันที่: 2026-12-11 · ฐานจาก v9.7.37 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.38.gs`
> ที่มา: ตรวจหลัง deploy 9.7.37 แล้วพบ `cronStatus` timeout
> คู่เครื่องอ่าน: `portfolio_db_v9_7_38_release.json`

## 1) อาการที่พบ

| คำสั่ง | ผล | ตีความ |
|---|---|---|
| `version` | 9.7.37 ปกติ | สคริปต์ทำงาน |
| `systemLog` | `[]` | ยังไม่มีรอบช้า/ผิดพลาดตั้งแต่ deploy 12:34 (ถูกต้อง) |
| `cronStatus` | timeout หมดเวลารอเชื่อมต่อ | ถูกบล็อกระหว่างรอ lock |

## 2) ต้นเหตุ

`checkPriceAlertsCron` ใน 9.7.37 ใช้ `LockService.getScriptLock()` ซึ่งเป็น lock ระดับสคริปต์

`cronStatus` → `exitsToday_` → `listDayTrade_` → `ensureDayTradeSheet_` ซึ่งก็ใช้ lock เดียวกัน → รอจน timeout

สรุป: lock ที่ตั้งใจกันรอบ cron กลับไปกัน API ของผู้ใช้

## 3) สิ่งที่เปลี่ยน

| # | งาน | รายละเอียด |
|---|---|---|
| 1 | Soft lease | `CRON_LEASE_UNTIL` ใน Script Properties · กันรอบซ้อนโดยไม่บล็อกฟังก์ชันอื่น |
| 2 | Lease หมดอายุเอง | `CRON_BUDGET_MS_ + 60s` (4 นาที) ถ้าสคริปต์ตายกลางทาง |
| 3 | `exitsToday_` อ่านตรง | `readTable_('DAY_TRADE')` ไม่ผ่าน `ensureDayTradeSheet_` |
| 4 | `cronStatus` เบา | เพิ่ม `lease` โดยไม่แตะ lock |
| 5 | `CRON_SKIP` | ระบุ `reason: 'lease'` |

## 4) ผลทดสอบ

| ชุด | ผล |
|---|---|
| v9.7.38 `tools/test_v9738.js` | 21/21 |
| v9731 · v9733 · v9736 · v9737 รันกับ 9.7.38 | 35 · 19 · 56 · 38 ผ่าน (fail เฉพาะ version pin) |
| syntax | `node --check` ผ่าน |

## 5) หลัง deploy

1. `tools/check_system.ps1` ต้องได้ `cronStatus` ภายในไม่กี่วินาที (ไม่ timeout)
2. `cron.lease.active` ต้องเป็น `false` เมื่อไม่มีรอบทำงาน
3. `cron.at` ต้องขยับทุก 5 นาที
4. `systemLog` ต้องว่างหรือมีเฉพาะ `CRON_SLOW`/`ROUND_SENT`

## 6) ยังไม่ทำ

- O26 ค่าธรรมเนียม engine
- MOAT 8 หุ้นไทยรอยืนยัน
