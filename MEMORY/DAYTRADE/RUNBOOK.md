# DAY TRADE — RUNBOOK

## วงจรทำงาน (Phase-I)

```
1) พี่อูสั่ง "ตรวจหุ้น"
2) เจมส์วิเคราะห์ (เทคนิค + MOAT) แล้ว addDayTrade เป็นแถว PLANNED (checkbox ว่าง)
3) พี่อูทำรายการใน Dime → ติ๊ก DONE
4) พี่อูวางสลิปใน SLIP_INBOX แล้วแจ้ง
5) เจมส์ OCR + บันทึกไม้จริง → updateDayTrade: STATUS=RECORDED, SLIP_FILE, SCORE
6) จบ Process
```

## เที่ยวรอบประจำวัน

| เวลา | ระบบทำอะไร |
|---|---|
| 08:45 | Telegram: แผนค้าง + สัดส่วน + อายุถือไทย |
| 20:15 | Telegram: สรุปฝั่ง US + แผนค้าง |

## งานของเจมส์เมื่อได้สลิป

1. ตรวจไฟล์ใน `SLIP_INBOX`
2. `python SLIP_TOOLS\slip_scan.py --apply`
3. ตรวจผลใน `SLIP_TOOLS\last_scan.json` (ต้องไม่มี rejected/unknown ที่ผิด)
4. `python SLIP_TOOLS\slip_review.py --approve <id>` (ถ้าต้องอนุมัติ)
5. `updateDayTrade` แถวที่ตรง ticker+วันที่ → RECORDED
6. รายงานสัดส่วนใหม่

## Deploy / Trigger (ครั้งเดียว)

1. วาง `PORTFOLIO_DB_Code_V9.7.5.gs` ใน Apps Script
2. Deploy → New version
3. Run ฟังก์ชัน `installDayTradeTriggers`
4. ตรวจ Triggers: `dayTradeCron` 08:45 และ 20:15
5. ทดสอบ `dayTradeCron` หนึ่งครั้ง → ต้องได้รับ Telegram

## ข้อห้าม

- ห้ามลบแถว DAY_TRADE ที่ RECORDED (ใช้ประวัติ/สถิติ)
- ห้ามแก้ข้อมูลจริงโดยไม่มีสลิป
- ห้ามใช้ PowerShell เขียนไฟล์ที่มีข้อความไทย
