# Release Note — PORTFOLIO_DB v9.7.73 (Phase 3: FE ตั้ง DONE / PARTIAL / IGNORE)

> วันที่: 2026-12-13 · ต่อจาก 9.7.72 (deploy 11:09) · ไฟล์: `PORTFOLIO_DB_Code_V9.7.73.gs`
> ขอบเขต: ให้ตั้งธงได้จากหน้าเว็บ/มือถือ ไม่ต้องเปิด Google Sheet

## 1) สิ่งที่เพิ่ม

| # | เรื่อง | รายละเอียด |
|---|---|---|
| D9.1 | action ใหม่ | `dayTradeUpdate {id, done?, flag?}` · ตรวจสิทธิ์ด้วย token เหมือน action อื่น |
| D9.2 | กติกา | `flag` รับเฉพาะ `''`, `PARTIAL`, `IGNORE` · `PARTIAL` ต้องมี `DONE` = true |
| D9.3 | DONE | ตั้ง/ล้าง DONE พร้อมอัปเดต `DONE_DATE` อัตโนมัติ |
| D9.4 | หน้าเว็บ | `MyAssets_DayTrade.html` · การ์ดแผน · checkbox DONE · dropdown 3 ค่า · ใช้บนมือถือ |

## 2) วิธีใช้

1. เข้าหน้า `MyAssets_DayTrade.html` (ต้องล็อกอินที่ MyAssets ก่อนเพื่อให้มี token)
2. เลือกมุมมอง "แผนเปิด" หรือ "ทั้งหมด"
3. ติ๊ก DONE เมื่อทำแล้ว · จากนั้นเลือก PARTIAL หรือ IGNORE
4. ระบบบันทึกทันทีและแสดง badge บนการ์ด

## 3) ผลทดสอบ

| ชุด | ผล |
|---|---|
| `tools/test_planner_merge.js` | 54 passed · 0 failed |
| `tools/test_v9764.js V9.7.73` | 37 passed · 0 failed |
| `node --check` | ผ่าน |

## 4) ต้อง deploy 2 ด้าน

| ด้าน | ไฟล์ | วิธี |
|---|---|---|
| BE | `PORTFOLIO_DB_Code_V9.7.73.gs` | วางใน Apps Script → Deploy → New version |
| FE | `MyAssets_DayTrade.html` | push ขึ้น GitHub Pages |

หน้าเว็บยังไม่ถูกเพิ่มในเมนูหลัก — เปิดด้วย URL ตรงก่อน ถ้าต้องการปุ่มในหน้า MyAssets ค่อยเพิ่มรอบถัดไป
