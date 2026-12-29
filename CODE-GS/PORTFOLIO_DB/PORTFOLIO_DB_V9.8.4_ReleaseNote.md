# Release Note — PORTFOLIO_DB / FE v9.8.4 (D31 POSTPONE/IGNORE = รับทราบแล้ว → ซ่อน Risk Monitor + งด alert)

- วันที่: 2026-12-29 · ต่อจาก 9.8.3 · ตามที่พี่อูสั่ง

## BE (Code.gs 9.8.4)

| เรื่อง | รายละเอียด |
|---|---|
| `ackTickers_()` | รวบรวม ticker ที่มีแถว DAY_TRADE ธง POSTPONE หรือ IGNORE ภายใน 7 วัน (PARTIAL ไม่นับ) |
| `ackSkip_(ticker)` | true = รับทราบแล้ว |
| `alertSend_` | ต้นฟังก์ชัน: ถ้า ackSkip → `ALERT_ACK_SKIP` + return false (ครอบทุกช่องทาง alert) |
| `checkPriceAlertsCron` targets loop | skip ticker ที่ ack แล้ว (ไม่ส่ง R-BUYHIT/R-SELLHIT) |
| `processPos` (holding SL/TP alerts) | skip ก่อนคำนวณ diff/flags → ไม่ยิง alert และไม่เซ็ต flag |
| `bootstrap_` | เพิ่ม `dayTradeAck: ackTickers_()` |

## FE (assets/js/MyAssets.js + MyAssets_README.js · FE_VERSION 9.8.4 / 2026-12-29)

- `renderRiskMonitor`: สร้าง `ackSet` จาก `appData.dayTradeAck` → ตัด ticker ที่ ack แล้วออกจาก chips (ทั้ง positions และ watchlist proximity)
- FE_VERSION/FE_DATE bump

## ผลทดสอบ

| ชุด | ผล |
|---|---|
| tools/test_planner_merge.js | 158 passed · 0 failed |
| tools/test_v9764.js V9.8.4 | 37 passed · 0 failed |
| node --check (BE/FE) | ผ่าน |

## หมายเหตุ

- ผลกับหน้าจอ: BKK:ONSENS และ BKK:RCL (flagged ใน DAY_TRADE) จะหายจาก Risk Monitor หลัง bootstrap ใหม่ (FE cache อาจต้อง refresh)
- ระยะเวลา: suppression 7 วันนับจาก DATE ของแถวที่ติดธง (เหมือนกติกา D16)
- PARTIAL ยังไม่ suppress (ไม่ใช่การรับทราบ)
