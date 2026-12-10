# Release Note — PORTFOLIO_DB v9.7.30 (Version Source Fix)

> วันที่: 2026-12-09 · ฐานจาก v9.7.29 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.30.gs`
> คู่เครื่องอ่าน: `portfolio_db_v9_7_30_release.json`

## 1) ปัญหาที่เจอตอนตรวจ deploy

หลัง deploy 9.7.29 แล้ว `?action=version` ยังตอบ `9.7.26`
สาเหตุ: เลข version ถูกเขียนตายตัวไว้ใน `route_` สองที่ (`ping` และ `version`) ไม่ได้ผูกกับ header ของไฟล์
ผลคือเลขที่ API รายงานค้างอยู่ที่ 9.7.26 ตั้งแต่ก่อนหน้า และใช้ตรวจรับไม้ไม่ได้จริง

## 2) สิ่งที่แก้

| จุด | เดิม | ใหม่ |
|---|---|---|
| `const APP_VERSION` | ไม่มี | `'9.7.30'` ประกาศที่เดียวใต้ `TZ` |
| `action=ping` | `version: '9.7.26'` | `version: APP_VERSION` |
| `action=version` | `version: '9.7.26'` | `version: APP_VERSION` |

ไม่แตะตรรกะ sizing · advisory · plan writer · ไม่แตะคอลัมน์ DAY_TRADE

## 3) หลักฐานว่า 9.7.29 ทำงานจริงบนคลาวด์

เรียก `?action=alertAgent` ด้วย `{"apply":false,"withHs":true}` แล้วผลตอบกลับมี field `sizing`
ฟิลด์นี้มีตั้งแต่ 9.7.28 — ยืนยันว่าโค้ดชุดใหม่อยู่บน deployment แล้วจริง เลข version เท่านั้นที่รายงานผิด

## 4) ผลทดสอบ

| ชุด | ผล |
|---|---|
| v9.7.30 `tools/test_v9730.js` | 12/12 |
| S4 `tools/test_v9729.js` | 39/39 |
| S3 `tools/test_v9728.js` | 25/25 |
| S2 `tools/test_v9727.js` | 29/29 |

## 5) ขั้นตอนหลัง deploy

1. อัปโหลด `PORTFOLIO_DB_Code_V9.7.30.gs` เป็น Code.gs บน Apps Script
2. ตั้ง deployment เป็นเวอร์ชันใหม่ (New version) ไม่ใช่แค่ Save
3. เรียก `?action=version` ต้องได้ `9.7.30`
4. ถ้ายังได้ 9.7.26 → deployment ยังชี้เวอร์ชันเก่า ไม่ใช่ปัญหาที่โค้ด

## 6) กฎที่ควรถือต่อจากนี้

ทุกครั้งที่ bump version ต้องแก้ `APP_VERSION` และ header พร้อมกัน
ห้ามเขียนเลข version เป็น string ในฟังก์ชันอื่นอีก
