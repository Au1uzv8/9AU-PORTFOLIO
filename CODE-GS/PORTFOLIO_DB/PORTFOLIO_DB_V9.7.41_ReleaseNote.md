# Release Note — PORTFOLIO_DB v9.7.41 (Cron Fast Path + โหมดทดสอบข้อความ)

> วันที่: 2026-12-11 · ฐานจาก v9.7.40 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.41.gs`
> ที่มา: `CRON_SLOW` 70.4 วิ (holding 47.2) + ต้องการทดสอบข้อความ Telegram ในเวลาตลาดจริง
> คู่เครื่องอ่าน: `portfolio_db_v9_7_41_release.json`

## 1) ต้นเหตุที่วัดได้ (14:05)

| ช่วง | เวลา |
|---|---|
| targets | 0.0 วิ |
| holding | 47.2 วิ |
| watchlist | 4.4 วิ |
| portfolio | 3.4 วิ |
| รวม | 70.4 วิ |

holding เรียก `upsertHoldingAlert_` ต่อ position → `ensureAlertsSheet_` + `readTable_` เต็มตารางทุกครั้ง

## 2) สิ่งที่เปลี่ยน

| # | งาน | รายละเอียด |
|---|---|---|
| 1 | Cache ต่อรอบ | ส่ง `rt` · `targets` · `openMk` เข้า holding และ watchlist |
| 2 | Index targets | สร้าง map ครั้งเดียว · `upsert` เฉพาะ ticker ที่ยังไม่มีแถว |
| 3 | ตลาดเปิดครั้งเดียว | คำนวณ TH/US ครั้งเดียวต่อรอบ |
| 4 | `previewRound` | สร้างข้อความรอบแบบทดสอบ (dry) · `send:true` ส่งจริงทาง Telegram |

## 3) previewRound ใช้อย่างไร

```
?action=previewRound&payload={"round":"AM","send":true}
```

- `apply:false` ทั้ง agent และ rebalance → **ไม่สร้างแผน**
- ไม่แตะคิว (ไม่ใช้ `alertSend_`)
- ส่งด้วย `sendTelegram_` kind=TEST → ลง TELEGRAM_LOG
- คืน `text` มาด้วยเพื่อตรวจก่อนส่งได้ (`send:false`)

## 4) ผลทดสอบ

| ชุด | ผล |
|---|---|
| v9.7.41 `tools/test_v9741.js` | 21/21 |
| v9736 · v9738 · v9740 รันกับ 9.7.41 | 56 · 20 · 19 ผ่าน (fail เฉพาะ version pin) |
| syntax | ผ่าน |

## 5) หลัง deploy — ลำดับ

1. `?action=version` = 9.7.41
2. `?action=previewRound&payload={"round":"AM","send":false}` — ตรวจข้อความก่อน
3. `?action=previewRound&payload={"round":"AM","send":true}` — ส่งทดสอบจริงช่วงตลาดไทย
4. รอรอบ 5 นาทีถัดไป → ดู `cronStatus.cron.ms` ว่าลดจาก 70 วิ

## 6) ยังไม่ทำ

- O26 ค่าธรรมเนียม engine
- MOAT 8 หุ้นไทยรอยืนยัน
- IPO score 6 องค์ประกอบ
