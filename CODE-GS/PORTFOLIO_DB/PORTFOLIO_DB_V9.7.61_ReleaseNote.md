# Release Note — PORTFOLIO_DB v9.7.61

> วันที่: 2026-12-12 · สถานะ: เขียนโค้ดเสร็จ · ยังไม่ deploy
> คู่เครื่องอ่าน: `portfolio_db_v9_7_61_release.json`
> ที่มา: งานค้าง O32 ใน `MEMORY/BACKLOG.md`

## 1) แก้อะไร

`hsSummaryDecorated_` เติม verdict ให้ทุก item แต่ไม่กรองแถวที่ `Status = CLOSED` ทำให้หน้าเว็บยังเห็น QQQ เป็น P2 ทั้งที่ planner ข้ามไปแล้ว

รอบนี้เพิ่มการกรองให้หน้าเว็บเห็นชุดเดียวกับ planner

## 2) สิ่งที่เปลี่ยน

| # | เปลี่ยน | ผล |
|---|---|---|
| 1 | อ่าน `fundMoatMap_({ includeClosed: true })` เพื่อรู้สถานะของทุก ticker | รู้ว่าแถวไหนปิดแล้ว |
| 2 | ข้าม item ที่ `status === 'CLOSED'` | QQQ ไม่ปรากฏบนหน้าเว็บอีก |
| 3 | เติมฟิลด์ `status` ให้ item ที่เหลือ | หน้าเว็บตรวจสอบได้ |
| 4 | นับจำนวนที่กรองใน `closedSkipped` | ตรวจย้อนหลังได้ว่าเคยมีกี่ตัว |
| 5 | ถ้า input เป็น array ให้คืน array ที่กรองแล้ว | รองรับทั้งสองรูปแบบ |

## 3) พฤติกรรมที่เปลี่ยน

| ก่อน | หลัง |
|---|---|
| หน้า HolyShit เห็น QQQ เป็น P2 WATCH_BUY | ไม่เห็น QQQ |
| planner ข้าม QQQ | เหมือนเดิม |
| ไม่มีตัวนับ | มี `closedSkipped` |

## 4) ผลทดสอบ

| ชุด | ผล |
|---|---|
| `test_v9761.js` | 13/13 |
| `test_v9760.js` กับ 9.7.61 | 25/25 |
| `test_v9756.js` กับ 9.7.61 | 42/42 |
| `test_v9757.js` กับ 9.7.61 | 29/29 |
| `test_v9758.js` กับ 9.7.61 | 31/31 |
| `test_hs_parity.js` กับ 9.7.61 | 27/27 |
| `test_n5_engine.js` | 10/10 |
| `node --check` | ผ่าน |
| รวม | 177 ข้อ |

## 5) ขั้น deploy

| # | งาน | ตรวจ |
|---|---|---|
| 1 | วาง `PORTFOLIO_DB_Code_V9.7.61.gs` ทับ `Code.gs` → New version | `action=version` = 9.7.61 |
| 2 | `action=hsSummary` | ไม่มี QQQ · `closedSkipped` = 1 |
| 3 | `deploy_gate.py ack` | ผ่าน |

*จัดทำโดย DSH · CODE-05 · 2026-12-12*
