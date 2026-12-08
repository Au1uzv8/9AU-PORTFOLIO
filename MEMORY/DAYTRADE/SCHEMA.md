# DAY TRADE — SCHEMA

## ชีต DAY_TRADE (20 คอลัมน์)

| คอลัมน์ | ความหมาย |
|---|---|
| PLAN_ID | รหัสแผน `J-…` (สร้างอัตโนมัติ) |
| DATE | วันที่สร้างแผน |
| MARKET | TH / US |
| **DONE** | checkbox — พี่อูติ๊กเมื่อทำใน Dime (อยู่หน้า TICKER) |
| TICKER | เช่น BKK:BDMS หรือ SPCX |
| ACTION | BUY · SELL · TRIM · EXIT · HOLD |
| SHARES | จำนวนหุ้น |
| PRICE_REF | ราคาอ้างอิง |
| AMOUNT_THB | มูลค่าโดยประมาณ |
| STOP / TARGET | จุดตัด / เป้า |
| DEADLINE | วันสุดท้าย (ข้อมูล Phase-I · บังคับ Phase-II) |
| MOAT / VERDICT | พื้นฐาน + คำตัดสิน |
| REASON | เหตุผลสั้น |
| STATUS | PLANNED → RECORDED / CANCELLED |
| DONE_DATE | วันที่ติ๊ก |
| SLIP_FILE | ชื่อไฟล์สลิปที่บันทึกแล้ว |
| SCORE | 0–10 (Phase-I ใช้อ้างอิง) |
| NOTE | หมายเหตุ |

## การจับคู่สลิปกับแผน

- ใช้ **ticker + วันที่** เทียบกับแถวที่ DONE = TRUE และ STATUS = PLANNED
- ไม่ต้องตั้งชื่อไฟล์ตาม PLAN_ID
- ถ้าพบหลายแผน ticker เดียวกันในวันเดียว → เลือกแถวที่ยังไม่ RECORDED และวันที่ใกล้ที่สุด
- เมื่อบันทึกสำเร็จ: `STATUS = RECORDED`, `SLIP_FILE = <ชื่อไฟล์>`, `SCORE` ตามผลจริง

## สถานะ

| สถานะ | ความหมาย |
|---|---|
| PLANNED | แผนใหม่ รอทำ |
| RECORDED | บันทึกไม้จริง + สลิปแล้ว |
| CANCELLED | ยกเลิกแผน |

## Action ที่มี

```
listDayTrade
addDayTrade      {ticker, market, action, shares, priceRef, stop, target, deadline, moat, verdict, reason}
updateDayTrade   {planId, done, doneDate, status, slipFile, score, note, ...}
clearDayTrade    (ลบข้อมูลทั้งหมด เก็บหัวตาราง)
```
