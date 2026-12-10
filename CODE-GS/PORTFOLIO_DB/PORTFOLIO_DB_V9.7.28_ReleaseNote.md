# Release Note — PORTFOLIO_DB v9.7.28 (S3 Sizing Advisory)

> วันที่: 2026-12-09 · ฐานจาก v9.7.27 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.28.gs`
> ที่มา: `POLICY/VERDICT_SIZING_2026-12-09.md` · ไม้ `T01-002` งาน S3
> คู่เครื่องอ่าน: `portfolio_db_v9_7_28_release.json`

## 1) สิ่งที่เพิ่ม

| รายการ | ลักษณะ |
|---|---|
| `sizeAdvisoryBuild_()` | คำนวณขนาดไม้จาก P1 ผ่าน `sizePlan_` — pure ไม่แตะชีต |
| `sizeAdvBump_()` | นับรอบ advisory · `apply=true` เท่านั้นที่ขยับ · ครบ 3 = `ready` |
| `sizeAdvStore_()` | ที่เก็บตัวนับ `SIZE_ADV_RUNS` ใน Script Properties |
| `runAlertAgent_` | คืน field `sizing` + ต่อท้าย digest ด้วยตาราง advisory |
| `SIZE_ADV_LIMIT_` | 3 รอบ |

## 2) หลักประกัน "ไม่มีแผนผี"

- บล็อก `S3-ADVISORY-BEGIN … END` ไม่เรียก `agentPlan_` / `addDayTrade_` / `appendRow` / `setValues` เลย
- เทสต์สแกนซอร์สช่วงนี้ทุกครั้ง (5 ตัวห้าม) และบังคับให้มีเฉพาะ `sizeAdvisoryBuild_` + `sizeAdvBump_`
- จำนวนแผน DAY_TRADE ไม่เปลี่ยนจากรอบ advisory

## 3) พฤติกรรมใหม่ของ runAlertAgent_

| โหมด | เดิม | ใหม่ |
|---|---|---|
| `apply=false` (dry-run) | ไม่คำนวณ summary | คำนวณ summary เมื่อมี P1 เพื่อโชว์ sizing (ไม่เขียนอะไร) |
| `apply=true` | สร้างแผน EXIT/TRIM/BUY ตามเดิม | + advisory sizing + นับรอบ |
| digest | HS Scan / HolyShit P1 | + บล็อก `Sizing · advisory รอบ n/3` |

ตัวนับขยับเฉพาะรอบที่ `withHs=true` และมี P1 อย่างน้อย 1 ตัว — คืนว่างไม่นับ

## 4) ผลทดสอบ

`tools/test_v9728.js` ผ่าน 25/25 · `tools/test_v9727.js` บนไฟล์ 9.7.28 ผ่าน 29/29 (ไม่ถอย)

| กลุ่ม | ตัวอย่างที่ตรวจ |
|---|---|
| คำนวณ | BDMS 600 หุ้น risk 191 · DELTA WARN_LOT · SPCX เศษหุ้น stop 4% |
| ด่านเงิน | `sell_usd` = 0 → BLOCKED 0 หุ้น |
| ด่านฐาน | base = 0 → BLOCKED ไม่ throw |
| ตัวนับ | รอบ 1/2/3 → ready ที่รอบ 3 · dry-run ไม่ขยับ · รอบ 4 นับต่อ |
| เกตแผนผี | บล็อก advisory ไม่มีคำสั่งเขียนแผน 5 ตัว |

## 5) วิธีเดินให้ครบ 3 รอบ

1. ปล่อย cron 20:15 ตามปกติ (นับเฉพาะคืนที่มี P1) หรือ
2. สั่งมือ `?action=alertAgent&payload={"apply":true,"withHs":true}` วันละครั้ง
3. หลังรอบที่ 3 `sizing.ready = true` — S4 จึงเปิดเขียนแผนจริง

## 6) ยังไม่ทำ

- S4: เขียน `TIER` · `SHARES` · `STOP` · `RISK_THB` · `SIZE_STATUS` ลง DAY_TRADE
- ยังไม่ deploy ขึ้น Apps Script — ต้องอัปโหลดไฟล์ก่อน แล้ว `?action=version` ต้องได้ 9.7.28
