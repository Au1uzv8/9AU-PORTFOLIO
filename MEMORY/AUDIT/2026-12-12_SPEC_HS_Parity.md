# N3 — รวมสูตร HolyShit ให้ FE = BE (ข้อกำหนดก่อนลงมือ)

> วันที่: 2026-12-12 · สถานะ: ข้อกำหนด · ยังไม่แก้โค้ด
> คู่เครื่องอ่าน: `hs_parity_spec.json`
> ที่มา: audit 2026-12-11 จัดระดับความเสี่ยง "สูง" — FE HS กับ BE HS ตัดสินคนละเกณฑ์

## 1) สูตรที่ใช้อยู่จริงตอนนี้

| ฝั่ง | ไฟล์ | ฟังก์ชัน |
|---|---|---|
| FE | `assets/js/MyAssets_HolyShit.js` | `evaluateItem()` |
| BE | `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.58.gs` | `runHsScan_()` |

### FE

```text
setupAReentry = price < EMA50 AND RSI <= 35 AND MACD < Signal

BUY_CONFIRMED (P1) = moat == 5 AND setupAReentry AND dd <= -10
BUY_PENDING   (P1) = moat >= 4 AND setupAReentry
SETUP_A_V2         = setupAReentry            (เมื่อ moat < 4)
```

### BE

```text
okMoat    = moat >= cfg.minMoat          (ค่าเริ่มต้น 4)
okRsi     = 0 < rsi <= cfg.rsiMax
okTrend   = price < EMA50
okMacd    = macd < signal
okMom     = RSI > RSI แท่งก่อน
okDd      = dd <= cfg.ddMax

P1 = okMoat AND okRsi AND okTrend AND okMacd AND okMom AND okDd
P2 = okMoat AND okRsi AND okTrend
P3 = RSI >= 70 หรือ downtrend
```

## 2) จุดที่ต่างกัน 5 จุด

| # | เกณฑ์ | FE | BE | ผล |
|---|---|---|---|---|
| 1 | MOAT ของ P1 | ต้อง = 5 (confirmed) หรือ ≥ 4 (pending) | ≥ 4 ตัวเดียว | FE แยกสองระดับ BE ไม่แยก |
| 2 | RSI | ≤ 35 | ≤ rsiMax (45) | BE กว้างกว่า → BE ออก P1 มากกว่า |
| 3 | RSI ต้องขึ้น | ไม่ตรวจ | ตรวจ | BE เข้มกว่า |
| 4 | dd ของ P1 | confirmed ≤ −10 · pending ไม่กำหนด | ≤ ddMax | FE เข้มกว่าตอน confirmed แต่หลวมกว่าตอน pending |
| 5 | ป้ายชื่อ P1 | มี 2 แบบ (confirmed/pending) | มีแบบเดียว | หน้าเว็บกับแผนพูดคนละคำ |

สรุป: หน้าเว็บกับแผนไม่ตรงกันได้ทั้งสองทิศ ไม่ได้มีฝั่งใดเข้มกว่าฝั่งใดเสมอ

## 3) ทางเลือกในการรวม

| ทาง | วิธี | ข้อดี | ข้อเสีย |
|---|---|---|---|
| A | BE คำนวณฝ่ายเดียว · FE แสดงค่าที่ได้จาก `hsSummary` | ไม่มีทางเพี้ยนอีก · แก้ที่เดียว | FE ต้องรอ payload · ถ้า payload ไม่มี verdict ต้องมีทางถอย |
| B | คงสูตรไว้สองที่ แต่ใช้ค่าคงที่ชุดเดียวกัน + test เทียบค่า | FE ทำงานได้แม้ API ช้า | ยังเพี้ยนได้ถ้ามีคนแก้ข้างเดียว |
| C | BE เปิด action `hsRule` ให้ FE ดึงเกณฑ์ไปใช้ | ค่าเดียวจริง | เพิ่มรอบเรียก API ตอนโหลด |

### ข้อเสนอ: A + ทางถอยแบบ B

1. BE เพิ่ม `verdict`, `signal`, `reason`, `ruleId` ลงทุก item ของ `hsSummary`
2. FE ใช้ verdict จาก BE เมื่อมี · ถ้าไม่มีให้คำนวณด้วยค่าคงที่ชุดเดียวกับ BE
3. เพิ่ม `tools/test_hs_parity.js` ดึงค่าคงที่จากทั้งสองไฟล์มาเทียบ ถ้าไม่ตรงให้ fail

## 4) งานที่ต้องแก้

| # | ไฟล์ | สิ่งที่แก้ |
|---|---|---|
| 1 | `PORTFOLIO_DB_Code_V9.7.59.gs` | `hsBuildSummary_` เพิ่ม verdict/signal/reason ต่อ item · เพิ่ม `hsRuleInfo_()` คืนค่าคงที่ |
| 2 | `assets/js/MyAssets_HolyShit.js` | `evaluateItem` ใช้ verdict จาก payload ก่อน · fallback ใช้ค่าคงที่ชุดเดียว |
| 3 | `tools/test_hs_parity.js` | เทียบค่าคงที่ 6 ตัวระหว่าง FE กับ BE |
| 4 | release note คู่ md + json | ตามกฎ §9 |

## 5) เกณฑ์ผ่าน

| # | ตรวจ | เกณฑ์ |
|---|---|---|
| 1 | parity test | ค่าคงที่ตรงกันทุกตัว |
| 2 | ชุดข้อมูลเดียวกัน | FE กับ BE ให้ P1 ตรงกัน 100% |
| 3 | payload | `hsSummary` มี verdict ทุก item |
| 4 | ถอยหลังได้ | ถ้า verdict ว่าง FE ยังคำนวณเองได้ |

## 6) ความเสี่ยง

| # | เรื่อง | ทางรับมือ |
|---|---|---|
| 1 | เปลี่ยนแล้ว P1 เพิ่ม/ลดทันที | คงค่า BE เป็นหลัก (BE เป็นผู้สร้างแผนจริง) |
| 2 | FE cache เก่า | bump query string ของ js |
| 3 | `hsSummary` หนักขึ้น | เพิ่ม 3 ฟิลด์สั้น ๆ ต่อ item |

*จัดทำโดย DSH · CODE-05 · 2026-12-12*
