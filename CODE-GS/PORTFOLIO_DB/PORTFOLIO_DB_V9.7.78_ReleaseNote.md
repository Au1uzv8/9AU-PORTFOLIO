# Release Note — PORTFOLIO_DB v9.7.78 (D12 ด่านราคาเก่า)

> วันที่: 2026-12-22 · ต่อจาก 9.7.77 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.78.gs`
> ที่มา: ไม้ T01-015 ข้อ 2 — ถ้าราคาที่ใช้คำนวณเก่าเกิน 15 นาที ให้ปฏิเสธการสร้างแผน

## 1) กติกาที่ตกลง

| ข้อ | ตัวเลือก | ความหมาย |
|---|---|---|
| 1 | C | ใช้เวลา sync จาก PriceSync เป็นเวลาของราคา |
| 2 | C | ตรวจเฉพาะรอบเทรด (dayTradeCron) ไม่ตรวจตลอดเวลา |
| 3 | C | ราคาเก่า = หยุดทั้งรอบ ไม่สร้างแผนใด ๆ และแจ้ง Telegram |

## 2) สิ่งที่เพิ่ม

| # | รายการ | รายละเอียด |
|---|---|---|
| D12.1 | บันทึกเวลา sync | `pushToFirebase_` เก็บ `PRICE_SYNC_MS` / `PRICE_SYNC_AT` เมื่อ `refreshRealtimePrices_` คืน us+th > 0 |
| D12.2 | `priceFreshness_` | คำนวณอายุราคาเป็นนาที · สดเมื่อ ≤ 15 นาที · ไม่มีบันทึก = ไม่ผ่าน |
| D12.3 | ด่านใน `dayTradeCron` | ตรวจหลังเช็กวันหยุด ก่อนเรียก Agent/Rebalance · ไม่ผ่าน → แจ้ง Telegram + `sysLog_('PRICE_STALE_HALT')` + return `halted:'stale_price'` |
| D12.4 | `priceGateStatus_` | action `priceGateStatus` ดู freshness ปัจจุบัน (อ่านอย่างเดียว) |

## 3) ข้อความที่ส่งเมื่อราคาเก่า

```text
⛔ หยุดรอบ เช้า · ตลาดไทย · 2026-12-22
ราคาที่ใช้คำนวณเก่าเกิน 15 นาที
อายุราคา 20.3 นาที · sync ล่าสุด 2026-12-22 10:00:00
ไม่สร้างแผนใด ๆ ในรอบนี้
```

## 4) ผลทดสอบ

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js` | 99 passed · 0 failed |
| `tools/test_v9764.js V9.7.78` | 37 passed · 0 failed |
| `node --check` | ผ่าน |

## 5) ข้อจำกัด

- ถ้า `pushToFirebase_` ไม่ทำงานเลย → ไม่มี `PRICE_SYNC_MS` → ทุกรอบจะถูกหยุด (ตั้งใจให้ fail-closed)
- ด่านนี้อยู่ใน `dayTradeCron` เท่านั้น · การเรียก `rebalancePlan_`/`alertAgent` ด้วยมือไม่ผ่านด่าน
- ขั้นทดสอบจริง: รอ cron 5 นาทีให้ `PRICE_SYNC_MS` ถูกตั้งก่อน แล้วดู `priceGateStatus`
