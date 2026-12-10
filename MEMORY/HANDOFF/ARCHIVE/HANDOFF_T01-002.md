# HANDOFF — ไม้ปัจจุบัน

> จาก: `TRADE-01` → ไป: `CODE-01` (หรือ CODE-xx ที่เปิดอยู่)
> ไม้เลขที่: `T01-002` · เขียนเมื่อ: 2026-12-09 12:58 · ระบบ version: 9.7.26
> สั่งด้วยคำว่า `SYNC` เพื่อรับไม้ · ไม้ใบนี้ใช้ได้ครั้งเดียว
> เอกสารเต็ม: `POLICY/VERDICT_SIZING_2026-12-09.md` + `Context Summary/2026-12-09_Context_Summary_VerdictSizing_Handoff.md`

## 0) อ่าน 3 บรรทัดนี้ก่อน

1. Policy Verdict Sizing อนุมัติครบแล้ว ไม่มีคำถามค้าง — งานคือทำให้มันทำงานจริง
2. เริ่มที่ S2: ฟังก์ชัน `sizePlan_()` แบบ pure + ทดสอบ 7 เคส ตาม §1 ด้านล่าง
3. ห้ามแตะ `grandTotalTHB` · ห้ามแก้จำนวนไม้ 2 · ห้ามรวมเพดานขาดทุนวันไทยกับสหรัฐ

## 1) งานที่ต้องทำต่อ

| # | งาน | จุดที่แก้ | เกตผ่าน |
|---|---|---|---|
| S2 | `sizePlan_(verdict, price, stop, tier, base)` คืน `{tier, shares, value, risk, status}` | `PORTFOLIO_DB_Code_V9.7.27.gs` | ทดสอบ 7 เคสผ่าน |
| S3 | Alert Agent เรียก `sizePlan_` แบบ advisory 3 รอบ ยังไม่เขียนแผน | `alertAgent` | ไม่มีแผนผี |
| S4 | เขียนแผนพร้อม `TIER` · `SHARES` · `STOP` · `RISK_THB` · `SIZE_STATUS` | `addDayTrade` + คอลัมน์ใหม่ | ตรงกับ S3 |

## 2) ค่าคงที่ (ห้ามคำนวณใหม่)

| ค่า | ตัวเลข |
|---|---|
| ฐานไทย (market value) | 37,330 · ตรึง 08:45 |
| netWorth | 231,099 |
| Tier A / B / C | 35% = 13,065 · 20% = 7,466 · 10% = 3,733 |
| exposure รวม | 70% = 26,131 |
| จำนวนไม้ | 2 |
| risk budget ไทย | 0.75% ของฐาน = 280 |
| US เพดานรายตัว | 10% netWorth = 23,110 |
| US risk budget | 0.75% netWorth = 1,733 |
| เพดานขาดทุนวัน | ไทย 747 · สหรัฐ 1,733 (แยกกัน) |

## 3) ลำดับคำนวณ 9 ขั้น (ห้ามสลับ)

1. universe + HS verdict
2. verdict → Tier
3. เทคนิคปรับ ±1 (RR ≥ 2.5 และ volume ≥ 1.5x = ขึ้น · RR < 2.5 หรือ volume < 1x = ลง)
4. ตรวจ lot + ข้อยกเว้น 1 lot (risk ≤ 1% ของฐาน · วันละครั้ง)
5. risk budget จากฐานที่ตรึงแล้ว
6. position = min(risk ÷ stop%, เพดาน Tier)
7. ปัดลงเป็น board lot (ไทย) · เศษหุ้นได้ (US)
8. ตรวจพอร์ต: 2 ไม้ · exposure 70% · ขาดทุนวันแยกตลาด
9. ออกแผน + `SIZE_STATUS`

## 4) ชุดทดสอบ 7 เคส

| # | เคส | คาดหวัง |
|---|---|---|
| T1 | HS-P1 + RR 3 + vol 2x ที่ Tier B | ปรับขึ้นเป็น A |
| T2 | HS-P1 + vol 0.8x | ปรับลงเป็น B |
| T3 | HS-P3 | BLOCKED |
| T4 | DELTA 183 · Tier A | WARN_LOT · 1 lot = 18,300 · risk 275 |
| T5 | มีไม้ A อยู่ 1 ไม้ แล้วเสนอ A อีก | WARN_COUNT |
| T6 | US BUY แต่ `sell_usd` = 0 | BLOCKED |
| T7 | ฐานเปลี่ยนระหว่างวัน | ยังใช้ค่าเดิมจนจบวัน |

## 5) กับดัก

| กับดัก | รายละเอียด |
|---|---|
| เพดานบังคับก่อน risk | risk 0.75% แทบไม่เคยเป็นตัวตัดสิน เพราะ cap บังคับก่อน |
| ฐานต้องตรึงต้นวัน | ถ้าคำนวณใหม่ทุกไม้ งบไม้ที่สองจะโตเอง |
| US ต้องมีเงินในกระเป๋า | ไม่พอ = BLOCKED ไม่ใช่แค่เตือน |
| วันหยุดต้องข้ามให้ถูก | ใช้ไฟล์วันหยุดไทย + สหรัฐ ไม่ใช่แค่ ส/อา |
| ไม้ PENDING | ต้องกรองออกจาก summary/positions/สถิติ |

## 6) ไฟล์ที่แตะรอบนี้ (ฝั่ง TRADE)

- `POLICY/VERDICT_SIZING_2026-12-09.md` + `.json`
- `Context Summary/2026-12-09_Context_Summary_VerdictSizing_Handoff.md`
- `MEMORY/HANDOFF/README.md`
- `MEMORY/DAYTRADE/STATUS.md`
- `AGENTS.md` (§2 · §6 · §8 · §13 · §14)
- แผน `J-261209085037-772` (RKLB) และ `J-261209085039-596` (SPCX) → CANCELLED

## 7) คำถามที่รอคำตอบ

ไม่มี

## 8) ตรวจรับไม้ 4 ข้อ

- [ ] `?action=version` = 9.7.26 หรือใหม่กว่า
- [ ] ไฟล์ใน §6 มีอยู่จริง
- [ ] คำถามค้าง = 0
- [ ] งานถัดไป = S2 `sizePlan_()`

---

*ไม้จาก TRADE-01 · 2026-12-09 12:58*
