# Release Note — PORTFOLIO_DB v9.8.1 (D29 Loss Guard)

- วันที่: 2026-12-29 · ต่อจาก 9.8.0 · อนุมัติพี่อู "ทำครบ 1+2+3"

## Layer 1 — hard veto คำแนะนำ BUY ที่เสี่ยงขาดทุน

`lossGuardCheck_(ticker, price)` เรียกใน `agentPlan_` ก่อนสร้างแผน BUY ทุกทาง (IPO/RR/RB/Alert)

| เงื่อนไข veto | หลักฐาน |
|---|---|
| MOAT < 3 | ONSENS MOAT 0 |
| fundamentals.signal ขึ้นต้น RISK | ONSENS RISK: Oversold in Downtrend |
| ราคา > TARGET_BUY | ONSENS 0.63 > 0.45 |
| technical signal ขึ้นต้น SELL | SIGNALS |
| RSI < 30 และ trend เป็น BEAR/DOWN | กัน falling knife |

-blocked → `LOSS_GUARD_BLOCK` audit + return null (ไม่สร้างแผน / ไม่ขึ้น digest)

## Layer 2 — Stop-Loss แจ้งเตือนอย่างเดียว

`PLAN_RULES` ของ runAlertAgent_ ตัด R-SL20 / R-SL15 ออก → ไม่สร้างแผน EXIT อัตโนมัติจาก SL อีก (กันการล็อกขาดทุนแบบ ONSENS) · R-WEIGHT trend skip (BUY/RE-ENTRY) มีแล้วจาก 9.7.98

## Layer 3 — ruleAutoMute_

อ่าน PLAN_OUTCOME: verdict ที่ sample ≥10 และ hit <50% → `muted:true` (เป็น read-only list ยังไม่บังคับปิดคำแนะนำอัตโนมัติ)

## ผลทดสอบ

| ชุด | ผล |
|---|---|
| tools/test_planner_merge.js | 150 passed · 0 failed |
| tools/test_v9764.js V9.8.1 | 37 passed · 0 failed |
| node --check | ผ่าน |

## ข้อจำกัด

- auto-mute ยังไม่บังคับใช้ (แค่รายการให้ตัดสินใจ)
- EMA50/MACD gate ยังไม่เพิ่ม — ใช้ fundamentals/technical maps ที่มีอยู่
- การ block เป็นการไม่สร้าง計画ใหม่ — แผนเก่าที่ค้างอยู่ไม่ถูกปิดย้อนหลัง
