# Release Note — PORTFOLIO_DB v9.7.44 (ADV Persist)

> วันที่: 2026-12-11 · ฐานจาก v9.7.43 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.44.gs`
> ที่มา: ตรวจรอบทดสอบ 14:58 พบ `IPO BKK:PHAT: ไม่มีข้อมูลสภาพคล่อง (ADV20)` ทั้งที่ BE เพิ่งคำนวณได้ 238,991
> คู่เครื่องอ่าน: `portfolio_db_v9_7_44_release.json`

## 1) อาการ

| เวลา | เหตุการณ์ |
|---|---|
| 14:38 | BE scan เขียน adv20 = 238,991 ให้ PHAT |
| ~14:45 | FE auto-scan push state ใหม่ (มีราคา/rsi แต่ไม่มี adv20) |
| 14:58 | planner เห็น PHAT แต่ adv20 = 0 → ข้าม |

## 2) ต้นเหตุ

`ipoSaveState_` เขียนทับ `IPO_STATE` ทั้งก้อนด้วยข้อมูลจาก FE ทำให้
- `adv20` ที่ BE คำนวณไว้หาย
- ticker ที่ BE สแกนแต่ FE ไม่ได้สแกนรอบนั้นหายไปด้วย

## 3) สิ่งที่เปลี่ยน

| # | จุด | รายละเอียด |
|---|---|---|
| 1 | `ipoSaveState_` | รวมกับของเดิม · พา `adv20` จากรายการเดิม · ไม่ทิ้งตัวที่ FE ไม่ได้ส่ง |
| 2 | merge ใน `ipoScanServer_` | พา `adv20` ต่อทุกกรณี (FE ชนะ/เสมอ/แพ้) |
| 3 | คืนค่า | เพิ่ม `total` = จำนวนรายการหลังรวม |

## 4) ผลทดสอบ

| ชุด | ผล |
|---|---|
| v9.7.44 `tools/test_v9744.js` | 11/11 |
| syntax | ผ่าน |

## 5) หลัง deploy — ลำดับ

1. `?action=version` = 9.7.44
2. `?action=ipoScanNow` — เติม adv20 กลับเข้า state
3. `?action=ipoState` — PHAT ต้องมี adv20 238,991
4. `?action=previewRound&payload={"round":"AM","send":false}` — ต้องไม่ขึ้น "ไม่มีข้อมูลสภาพคล่อง"
5. `send:true` ทดสอบ Telegram ก่อนตลาดไทยปิด

## 6) ยังไม่ทำ

- 9.7.45 MACD divergence + Volume dry-up ฝั่ง BE
- O26 ค่าธรรมเนียม engine
- MOAT 8 หุ้นไทยรอยืนยัน
