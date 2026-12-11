# Release Note — PORTFOLIO_DB v9.7.37 (Cron Hardening + แยกข้อความวินิจฉัย)

> วันที่: 2026-12-11 · ฐานจาก v9.7.36 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.37.gs`
> ที่มา: อีเมล Google แจ้ง `checkPriceAlertsCron` ล้ม 3 ครั้ง (10/12) + คำสั่งพี่อู 11/12
> คู่เครื่องอ่าน: `portfolio_db_v9_7_37_release.json`

## 1) ปัญหาที่แก้

| # | อาการ | หลักฐาน | ต้นเหตุ |
|---|---|---|---|
| 1 | `checkPriceAlertsCron` เกินเวลา 6 นาที / server error | อีเมล Google 3 ครั้ง · 00:49 · 06:29 · 18:19 ของ 10/12 | trigger ทุก 5 นาที + งานหนักซ้ำในรอบ + รอบทับกัน |
| 2 | ข้อความ "ยิงบ่อยแต่ไม่มีแผนตาม — ยืด cooldown หรือปิด" | ข้อความรอบ 08:50 | ข้อความวินิจฉัยระบบปนช่องเทรด |
| 3 | แผนข้ามตลาด | รอบไทยสร้าง `SPCX TRIM` | ไม่จำกัดตลาดตามรอบ |
| 4 | EXIT ไม่มีเพดานรายวัน | — | ไม่มีตัวคุมความเสี่ยงสะสม |

## 2) สิ่งที่เปลี่ยน

| # | งาน | รายละเอียด |
|---|---|---|
| 1 | Single-flight lock | `tryLock(8000)` · รอบซ้อนถูกข้ามและบันทึก `CRON_SKIP` |
| 2 | Time budget | 180 วิ · ตัดช่วงที่เหลือถ้าใกล้เพดาน |
| 3 | Phase isolation | targets · holding · watchlist · portfolio แยก try/catch |
| 4 | Summary gate | คำนวณพอร์ตหนักไม่ถี่กว่า 15 นาที (`LAST_SUMMARY_AT`) |
| 5 | Heartbeat | `LAST_CRON_AT/MS/OK/NOTE` + แสดงใน `alertDiagnostics` |
| 6 | ข้อความวินิจฉัย | ย้ายไป `AUDIT` KIND=SYSTEM (`AGENT_MATRIX`) |
| 7 | ข้อความเทรด | Agent block เหลือเฉพาะกฎที่มีแผนเกิดขึ้นจริง |
| 8 | Market scoping | TRIM เฉพาะตลาดของรอบ · EXIT ทำได้ทุกตลาดตามเพดาน |
| 9 | EXIT cap | 2 แผน/วัน · ครั้งถัดไป → `TRADING_HALT` หยุดเทรดทั้งวัน |
| 10 | หน้าเว็บ | การ์ด "สุขภาพระบบ" ใน README อ่าน `cronStatus` + `systemLog` |
| 11 | action ใหม่ | `systemLog` · `cronStatus` · `cronReset` (force) · `installAlertsTrigger` |

## 3) พฤติกรรมที่ควรเห็น

| กรณี | ก่อน | หลัง |
|---|---|---|
| trigger 5 นาที | รอบทับกันจนล้ม | รอบซ้อนถูกข้าม · มี log |
| รอบช้า | เงียบจน timeout | บันทึก `CRON_SLOW` พร้อมเวลาแต่ละช่วง |
| ข้อความรอบ | มีบรรทัดยิง/ซ้ำ/advice | เหลือเฉพาะแผน + เหตุผล + HS |
| EXIT ที่ 3 ของวัน | สร้างได้ | หยุดทั้งวัน + แจ้งในข้อความรอบ |
| ข้อความระบบ | ปนใน Telegram | หน้าเว็บ README + ชีต AUDIT เท่านั้น |

## 4) ผลทดสอบ

| ชุด | ผล |
|---|---|
| v9.7.37 `tools/test_v9737.js` | 40/40 |
| v9731 · v9732 · v9733 · v9736 รันกับ 9.7.37 | 35 · 15 · 19 · 56 ผ่าน (fail เฉพาะ version pin) |
| syntax | `node --check` ผ่าน .gs และ README JS |

## 5) หลัง deploy — ลำดับตรวจ

1. `?action=version` = 9.7.37
2. `?action=cronStatus` ต้องเห็น `cron.ms` และ `exits_today`
3. `?action=systemLog&payload={"limit":5}` ต้องมี `ROUND_SENT` หรือ `CRON_SLOW`
4. รอบ 20:15: ข้อความต้องไม่มีบรรทัด "ยิงบ่อยแต่ไม่มีแผนตาม"
5. หน้า README: การ์ดสุขภาพระบบแสดงเวลารอบล่าสุด

## 6) ค่าที่ต้องตัดสินต่อ

- รอบสแกนยังใช้ trigger 5 นาทีเดิม · ถ้าต้องการลดภาระ ให้เรียก `?action=installAlertsTrigger&payload={"minutes":10}`
- `TRADING_HALT` ปลดได้ด้วย `?action=cronReset&payload={"force":true}` (ต้องสั่งมือเท่านั้น)

## 7) ยังไม่ทำ

- O26 ค่าธรรมเนียม engine
- MOAT 8 หุ้นไทยรอยืนยัน
