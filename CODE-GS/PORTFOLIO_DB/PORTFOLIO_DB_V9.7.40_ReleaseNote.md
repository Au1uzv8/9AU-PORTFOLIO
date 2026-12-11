# Release Note — PORTFOLIO_DB v9.7.40 (สแกน IPO ฝั่งเซิร์ฟเวอร์)

> วันที่: 2026-12-11 · ฐานจาก v9.7.39 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.40.gs`
> ที่มา: คำถามพี่อู — สแกน IPO ต้องกดมือทุกครั้งหรือไม่ · เลือกทาง B (BE สแกนเอง 2 รอบ/วัน)
> คู่เครื่องอ่าน: `portfolio_db_v9_7_40_release.json`

## 1) ปัญหา

| ช่องทาง | ทำงานเมื่อไร | ข้อจำกัด |
|---|---|---|
| ปุ่มสแกนทันที | กดเอง | manual |
| Auto-scan 15 นาที | แท็บหน้า IPO เปิดอยู่ | ปิดแท็บ = หยุด |
| เปิดหน้าใหม่ | 1 รอบ | ต้องมีคนเปิด |

ผลคือ planner ของ BE ไม่มีข้อมูล IPO ถ้าไม่มีใครเปิดเบราว์เซอร์นานเกิน 24 ชั่วโมง

## 2) สิ่งที่เปลี่ยน

| # | งาน | รายละเอียด |
|---|---|---|
| 1 | `ipoScanServer_()` | อ่าน 24 symbols จาก REALTIME W2:Z31 · ดึงกราฟ Yahoo เอง · คำนวณ c1/c2 |
| 2 | ระดับที่ได้ | ZONE (c1+c2) หรือ NONE · dd เป็นเปอร์เซ็นต์ |
| 3 | Merge | เก็บระดับสูงสุดต่อ ticker · FE (SETUP/TRIGGER) ชนะ BE · คง rsi จาก FE |
| 4 | Trigger | `installIpoTriggers_()` ตั้ง 08:15 และ 19:45 ก่อนรอบเทรด |
| 5 | Manual | `?action=ipoScanNow` |
| 6 | ตลาดไทย | `BKK:X` → `X.BK` ผ่าน `yahooSymbol_` |

## 3) ข้อจำกัดที่ยังคงอยู่

- BE คำนวณได้ถึง ZONE เท่านั้น (ไม่พอร์ต RSI/MACD/Volume)
- SETUP/TRIGGER ยังมาจากหน้าเว็บ — ถ้าไม่มี FE รอบนั้น ระดับจะหยุดที่ ZONE
- ถ้า Yahoo ล้มบางตัว จะถูกข้ามและนับใน `failed`

## 4) ผลทดสอบ

| ชุด | ผล |
|---|---|
| v9.7.40 `tools/test_v9740.js` | 20/20 |
| v9736 · v9738 · v9739 รันกับ 9.7.40 | 56 · 20 · 30 ผ่าน (fail เฉพาะ version pin) |
| syntax | ผ่าน |

## 5) หลัง deploy — ลำดับ

1. `?action=version` = 9.7.40
2. `?action=installIpoTriggers` — สร้าง trigger 08:15 / 19:45
3. `?action=ipoScanNow` — สแกนทันที 1 รอบ (รอ 30–60 วิ)
4. `?action=ipoState` — ต้อง `fresh:true` และ `source:'BE'`
5. รอบ 20:15 ใช้ state นี้ได้ทันที

## 6) ยังไม่ทำ

- O26 ค่าธรรมเนียม engine
- MOAT 8 หุ้นไทยรอยืนยัน
- Score 6 องค์ประกอบของ IPO
