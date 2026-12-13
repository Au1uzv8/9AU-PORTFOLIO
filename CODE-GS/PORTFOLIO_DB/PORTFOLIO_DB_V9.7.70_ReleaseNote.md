# Release Note — PORTFOLIO_DB v9.7.70 (Phase 0: คอลัมน์ PARTIAL/IGNORE)

> วันที่: 2026-12-13 · ต่อจาก 9.7.69 (deploy 12/12 23:00) · ไฟล์: `PORTFOLIO_DB_Code_V9.7.70.gs`
> ขอบเขต: เตรียมโครงให้ DAY_TRADE รับธง PARTIAL/IGNORE · ยังไม่แตะเงินและยังไม่ให้ planner ใช้

## 1) สิ่งที่แก้

| # | เรื่อง | รายละเอียด |
|---|---|---|
| D7.1 | คอลัมน์ใหม่ | `PARTIAL/IGNORE` อยู่ลำดับ 5 ต่อจาก `DONE` ใน `DAYTRADE_COLS` |
| D7.2 | dropdown | เลือกได้ `PARTIAL` หรือ `IGNORE` · เว้นว่างได้ · ตั้ง `setAllowInvalid(false)` |
| D7.3 | ระเบียนใหม่ | `dayTradeRec_` ใส่ฟิลด์ `'PARTIAL/IGNORE': ''` |
| D7.4 | ความกว้าง | `widths` เพิ่มเป็น 29 ช่อง (110 px ที่ตำแหน่งใหม่) |
| D7.5 | onEdit | ถ้าเลือก PARTIAL แต่ `DONE` ยังไม่ติ๊ก → ล้างค่าและติด note "PARTIAL ต้องติ๊ก DONE ก่อน" |

## 2) วิธีขึ้นคอลัมน์บนชีต (สำคัญ)

ห้ามแทรกคอลัมน์เอง — ให้ deploy โค้ดก่อน แล้วเรียก API หนึ่งครั้ง
`ensureDayTradeSheet_` จะเขียน header ใหม่ตาม `DAYTRADE_COLS` และย้ายข้อมูลเดิมตามชื่อคอลัมน์ให้อัตโนมัติ

## 3) ผลทดสอบ

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js` | 36 passed · 0 failed |
| `tools/test_v9764.js V9.7.70` | 37 passed · 0 failed |
| `node --check` | ผ่าน |

## 4) ยังไม่ทำ (รอบถัดไป)

- Phase 1: ให้ planner / digest / risk อ่านธงและข้ามแผน IGNORE
- Phase 2: คืนเงินเข้ากระเป๋าต้นทาง — รอตัดสินว่าจะใช้แบบ A (ไม่ลงบัญชี), B (ลง CASHFLOW) หรือ C (ตัดเงินตอนสร้างแผน)
- Phase 3: FE รับค่าจากมือถือ
