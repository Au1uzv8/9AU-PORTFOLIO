# Release Note — PORTFOLIO_DB v9.7.29 (S4 Plan Writer)

> วันที่: 2026-12-09 · ฐานจาก v9.7.28 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.29.gs`
> ที่มา: `POLICY/VERDICT_SIZING_2026-12-09.md` · ไม้ `T01-002` งาน S4
> คู่เครื่องอ่าน: `portfolio_db_v9_7_29_release.json`

## 1) สิ่งที่เปลี่ยน

| จุด | เดิม (9.7.28) | ใหม่ (9.7.29) |
|---|---|---|
| DAY_TRADE | 25 คอลัมน์ | 28 คอลัมน์ (+`TIER` · `RISK_THB` · `SIZE_STATUS` ต่อท้าย) |
| `addDayTrade_` | ไม่รับขนาดจาก sizing | รับ 3 ฟิลด์ใหม่ · แยกตัวสร้างระเบียนเป็น `dayTradeRec_` |
| `updateDayTrade_` | แก้ได้ 25 ฟิลด์ | +`tier` · `riskTHB` · `sizeStatus` |
| HS P1 | สร้าง BUY ด้วยจำนวนหุ้นที่ถืออยู่ | สร้าง BUY ด้วยผล `sizePlan_` ตรงกับ S3 |
| จังหวะเขียน | เขียนทุกครั้งที่มี P1 | เขียนเฉพาะเมื่อ advisory ครบ 3 รอบ (`sizing.ready`) |

## 2) กติกาการเขียนแผน

1. ข้ามแถวที่ `status = BLOCKED`
2. เต็มโควตา `SIZE_CFG_.maxPlans` (2 ไม้เมื่อรวมของวันนี้) → ไม่เขียนเพิ่ม
3. ข้อยกเว้น 1 lot ใช้ได้วันละครั้ง — ตัวที่สองถูกข้าม
4. กันซ้ำ 7 วันตาม `agentPlan_` เดิม
5. ฟิลด์ที่เขียน: `SHARES` · `PRICE_REF` · `AMOUNT_THB` · `STOP` · `TIER` · `RISK_THB` · `SIZE_STATUS` · `VERDICT = HS` · `MODE = ALERT`

## 3) การย้ายชีตเดิม

`ensureDayTradeSheet_` เทียบหัวตารางกับ `DAYTRADE_COLS` — ถ้าไม่ตรงจะอ่านของเดิมเป็น object ตามชื่อหัว แล้วเขียนกลับตามลำดับใหม่
แถวเก่าได้ 3 คอลัมน์ใหม่เป็นค่าว่าง ไม่มีการลบข้อมูล · ความกว้างคอลัมน์ขยายเป็น 28 ช่อง

## 4) ผลทดสอบ

| ชุด | ผล |
|---|---|
| S4 `tools/test_v9729.js` | 39/39 |
| S3 `tools/test_v9728.js` | 25/25 |
| S2 `tools/test_v9727.js` | 29/29 |

เกตหลัก "ตรงกับ S3": `sizePlanRow_(advisory)` → `dayTradeRec_()` ให้ `SHARES` · `PRICE_REF` · `STOP` · `TIER` · `RISK_THB` · `SIZE_STATUS` · `AMOUNT_THB` เท่ากับผล advisory ทุกช่อง (ทดสอบด้วย DELTA: 100 หุ้น · 1.5% · A · 275 · WARN_LOT · 18,300)

## 5) ยังไม่ทำ

- ยังไม่ deploy — อัปโหลดไฟล์ขึ้น Apps Script แล้ว `?action=version` ต้องได้ 9.7.29
- ยังไม่ปรับ `ctx.max` ของ `agentPlan_` (คง 3) — โควตาไม้จริงบังคับที่บล็อก S4 และผ่าน `SIZE_STATUS`
- ยังไม่แก้ตัวเลข TISCO 128 ใน POLICY §7
