# Release Note — PORTFOLIO_DB v9.7.65 (D1 merge fix)

> วันที่: 2026-12-12 · ต่อจาก 9.7.64 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.65.gs`
> ที่มา: integration test `tools/test_planner_merge.js` พบว่าแผนคู่ RR ถูกตัดครึ่ง

## 1) สิ่งที่แก้

| # | เรื่อง | ก่อน | หลัง |
|---|---|---|---|
| D1 | `agentPlan_` กันแผนซ้ำด้วย ticker อย่างเดียว | RR สร้าง EXIT แล้ว BUY ของ ticker เดียวกันถูกมองเป็นแผนซ้ำ → เหลือขายอย่างเดียว | กันซ้ำด้วย `TICKER|ACTION` → EXIT และ BUY อยู่ร่วมกันได้ · BUY ซ้ำยังถูกกัน |

## 2) ผลทดสอบ

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js` | 15 passed · 0 failed · 0 known defect |
| `tools/test_v9764.js V9.7.65` | 37 passed · 0 failed |
| `node --check` | ผ่าน |

กรณีที่ยืนยัน: RR ได้ครบคู่ · IPO ชนะ Rebalance · เทคนิค SELL ตัดสิทธิ์ · CLOSED ถูกตัด · เพดาน 3 แผน (RR 2 + IPO 1) · กันซ้ำวันเดียวกัน

## 3) ผลข้างเคียงที่ต้องรู้

- แผน EXIT กับ BUY ของหุ้นตัวเดียวกันในวันเดียวกันจะถูกบันทึกได้ทั้งคู่ (ตามกติกา RR)
- HS ยังกันซ้ำ 7 วันเหมือนเดิม (`dedupeDays = 7`)
- planner ยังกันซ้ำเฉพาะวันเดียวกัน ไม่ได้เปลี่ยนเป็น 7 วัน

## 4) ต้อง deploy

ไฟล์ใหม่ 9.7.65 ยังไม่ถึงเซิร์ฟเวอร์ · ต้อง deploy ก่อนใช้งาน
