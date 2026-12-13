# Release Note — PORTFOLIO_DB v9.7.76 (D11 สัญญาณชีพ)

> วันที่: 2026-12-13 · ต่อจาก 9.7.75 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.76.gs`
> ที่มา: ไม้ T01-015 ข้อ 1 — ระบบไม่รู้ตัวเมื่อตัวเองหยุดทำงาน

## 1) หลักการ

ทุกวันทำการ ระบบจะตรวจว่ามีหลักฐานว่า "รอบนั้นส่งข้อความจริง" หรือไม่ โดยดูจาก AUDIT `ROUND_SENT`

| รอบ | ตลาด | เวลาตรวจ | เงื่อนไขผ่าu |
|---|---|---|---|
| เช้า | ไทย | 09:15 | ต้องมี ROUND_SENT ของวันนี้ภายใน 09:00 |
| ค่ำ | สหรัฐ | 20:45 | ต้องมี ROUND_SENT ของวันนี้ |

ถ้าไม่พบ → ส่ง Telegram แจ้งเตือนซ้ำทันที (แม้ระบบแจ้งเตือนปกติจะเงียบ) และบันทึก AUDIT `HEARTBEAT_ALERT`

## 2) สิ่งที่เพิ่ม

| # | รายการ | รายละเอียด |
|---|---|---|
| D11.1 | `lastRoundSent_` | สแกน AUDIT 400 แถวล่าสุด หา ROUND_SENT ของวัน/รอบ/ตลาด |
| D11.2 | `heartbeatCheck_` | ตรวจ + แจ้ง + กันซ้ำด้วย property `HEARTBEAT_AM_DATE` / `HEARTBEAT_PM_DATE` |
| D11.3 | `heartbeatStatus_` | ดูสถานะ: รอบเข้า/ค่ำพบหรือไม่ · cron ล่าสุด · วันแจ้งล่าสุด |
| D11.4 | `installHeartbeatTriggers_` | สร้าง trigger 09:15 และ 20:45 ทุกวัน |
| D11.5 | action | `heartbeatCheck` · `heartbeatStatus` · `installHeartbeatTriggers` |

## 3) ข้อความที่ส่ง

```text
🚨 สัญญาณชีพ · 2026-12-13
ไม่พบข้อความรอบเช้า (08:45) ของตลาดไทย ภายในเวลาที่กำหนด
ระบบอาจหยุดทำงาน — ตรวจ trigger dayTradeCron · deploy · สิทธิ์ชีต
```

## 4) วินิจฉัย

| อยากรู้ | เรียก |
|---|---|
| วันนี้รอบเข้า/ค่ำส่งแล้วหรือยัง | `heartbeatStatus` |
| ระบบเคยแจ้งเตือนซ้ำวันไหน | property `HEARTBEAT_*_DATE` และ AUDIT `HEARTBEAT_ALERT` |

## 5) การทดสอบ (ทำหลัง deploy)

1. ติดตั้ง trigger: `installHeartbeatTriggers` → ได้ 2 trigger
2. ยิงทดสอบจริง: `heartbeatCheck {round:'AM', force:true}` → ต้องได้ข้อความ Telegram
3. ตรวจ `heartbeatStatus` → `lastAlertAM` ต้องว่าง (force ไม่เขียน property)

## 6) ผลทดสอบอัตโนมัติ

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js` | 92 passed · 0 failed |
| `tools/test_v9764.js V9.7.76` | 37 passed · 0 failed |
| `node --check` | ผ่าน |
