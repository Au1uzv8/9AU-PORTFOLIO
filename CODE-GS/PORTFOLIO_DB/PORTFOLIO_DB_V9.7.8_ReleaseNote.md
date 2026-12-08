# PORTFOLIO_DB V9.7.8 — Release Note

วันที่: 2026-12-08
สถานะ: โค้ดพร้อม · **รอ deploy**

## P1 — Net Worth รวมกระเป๋าชั้นใน

| # | รายการ |
|---|---|
| 1 | summary เพิ่ม `walletsTotalUSD`, `walletsTotalTHB`, `netWorthTHB`, `netWorthUSD` |
| 2 | คง `grandTotalTHB` ความหมายเดิม (Group-1 + ไทย + US + forex) |
| 3 | กรอง `reviewStatus=PENDING` ออกจาก TRADES/THAI_TRADES/CASHFLOW ใน summary |
| 4 | SNAPSHOT เพิ่มคอลัมน์ `grandTotalTHB` · `netWorthTHB` เก็บค่ารวมกระเป๋า |
| 5 | `dayTradeCron` ใช้ `netWorthTHB` เป็นฐาน % |
| 6 | FE `MyAssets.html/js`: NW ใหม่ · donut 5 สไลซ์ · บรรทัด "ในกระเป๋า" |
| 7 | POLICY ตาราง §2 เปลี่ยนเป้าเป็น 12/25/63 |

## เกณฑ์ผ่าน

- `netWorthTHB` = `grandTotalTHB` + `walletsTotalTHB` (±1 บาท)
- Donut 5 สไลซ์รวม 100%
- PENDING ไม่ถูกนับใน positions/สรุป
- หน้า Dashboard แสดงบรรทัด "ในกระเป๋า"

## ขั้นตอน deploy

1. วาง `PORTFOLIO_DB_Code_V9.7.8.gs` → Deploy New version
2. `?action=version` ต้องได้ 9.7.8
3. ตรวจ `?action=summary` มี `netWorthTHB`
4. เปิด Dashboard ตรวจ NW + donut

## ความเสี่ยง

- ตัวเลข NW จะเพิ่มขึ้นทันที ~23,5xx บาท (ถูกต้องตามนิยามใหม่)
- SNAPSHOT แถวเก่า 6 แถวยังไม่มี `grandTotalTHB` — ปล่อยว่าง ไม่ backfill
