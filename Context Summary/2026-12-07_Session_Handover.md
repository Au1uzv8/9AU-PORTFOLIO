# Session Handover — 2026-12-07

> ฉบับนี้ผ่านการตรวจด้วย `DSH-Tools\site-scan\verify_handover.py` แล้ว (ทุก path ที่อยู่ใน backtick มีอยู่จริง)
> Handover ฉบับ 2026-12-06 ทั้งสองฉบับยังอยู่ครบ ไม่ถูกแก้

---

## 0) บันทึกข้อบกพร่องของ Handover ฉบับก่อน

ตรวจ `2026-12-06_Session_Handover_2.md` ด้วยเครื่องมือใหม่ พบ 5 จุดที่ไม่ผ่าน

| # | ปัญหา | ผลกระทบ |
|---|---|---|
| 1 | อ้างชื่อ Context Summary แบบไม่มีโฟลเดอร์ | คนเปิดใหม่หาไม่เจอทันที |
| 2 | อ้างไฟล์ nav.js ซึ่งยังไม่ถูกสร้าง | เข้าใจว่ามีแล้ว แต่ไม่มีจริง |
| 3 | อ้างชื่อ branch ที่ยังไม่สร้าง | สับสนตอนเริ่มงาน |
| 4 | ไม่มีตัวเลขยืนยันสถานะ (version/จำนวนแถว) | ตรวจสอบย้อนไม่ได้ |
| 5 | คำสั่งเปิด session ยาวแต่ไม่มีจุดตรวจ | เริ่มแล้วหลงทางง่าย |

มาตรการแก้ถาวร

1. ทุก path ใน handover ต้องอยู่ใน backtick และ **ต้องมีอยู่จริง**
2. ของที่ยังไม่มี ให้เขียนเป็นข้อความธรรมดา ไม่ใส่ backtick
3. ก่อนปิด session ต้องรัน `DSH-Tools\site-scan\verify_handover.py` ให้ขึ้น PASSED
4. handover ต้องมีตารางสถานะระบบที่วัดได้จริง

## 1) สถานะระบบ ณ วันปิด

| ระบบ | ค่า | วัดด้วย |
|---|---|---|
| PORTFOLIO_DB (BE) | 9.7.1 | `?action=version` |
| FE (GitHub Pages) | assets แยกไฟล์แล้ว | เปิดหน้าได้ 200 ทุกหน้า |
| TRADES | 41 แถว | `?action=listTrades` |
| CASHFLOW | 34 แถว | `?action=listCashflow` |
| Memory sheet | 15 คำสั่ง | `?action=memoryList` |
| commit merge ของงาน cleanup | `32ba00b` | `git log` |
| token automation | หมดอายุ 2027-12-04 | ไฟล์ `portfolio_token.txt` |
| ไฟล์ HTML รวม | 4,296 บรรทัด (เดิม 16,572) | `audit_html.py` |

## 2) หัวข้อที่ปิดใน Session นี้

| # | หัวข้อ | เอกสาร |
|---|---|---|
| 1 | OCR Engine 2.2.1 + วัดความแม่น 229 ฟิลด์ | `2026-12-06_Context_Summary_OCR_Engine_Validation.md` |
| 2 | ค่าธรรมเนียม + ต้นทุน FIFO (BE 9.5.9 → 9.6.1) | `2026-12-06_Context_Summary_FeeCost_FIFO.md` |
| 3 | SLIP pipeline + ชีต Memory + SITE_MAP | `2026-12-06_Context_Summary_SlipPipeline_Memory.md` |
| 4 | HTML Assets Cleanup (17 หน้า −74%) | `2026-12-07_Context_Summary_HTML_Assets_Cleanup.md` |

## 3) งานค้าง + ลำดับที่แนะนำ

| ลำดับ | งาน | สถานะ |
|---|---|---|
| 1 | nav แหล่งเดียว (nav.js) | ยังไม่ทำ · ต้องรื้อ nav ทุกหน้า |
| 2 | Dedupe CSS เชิง pattern | ยังไม่ทำ · ต้องตัดสินใจเชิงออกแบบ |
| 3 | inline style 335 จุด → class | ยังไม่ทำ |
| 4 | แยก data ออกจาก JS | ยังไม่ทำ |
| 5 | Folder บวม (ย้ายของเก่า) | งานที่ 2 · ยังไม่เริ่ม |
| 6 | ปันผล QQQ 10 ก.ค. บันทึกเป็น 10 ส.ค. | รอแก้ข้อมูล |
| 7 | ปันผล QQQI 18 ก.ย. net 5.92 vs slip 6.96 | รอตัดสิน |
| 8 | ไม้ฟรี 8 ไม้ vs สลิปยืนยัน 3 ไม้ | รอตัดสิน |
| 9 | UI ตรวจสลิปบนเว็บ | ยังไม่ทำ |

## 4) ค่าที่ตัดสินใจใน Session นี้ (อย่าแก้โดยไม่ถาม)

1. ต้นทุน US = FIFO gross · ไทย = FIFO netTHB
2. ค่าคอมขาย US = 0 · เหลือ TAF + ตลาด
3. เงินสด Dime ไม่บันทึก · ห้ามเทียบ Group-1
4. reviewStatus: ว่าง = อนุมัติ · PENDING = รอตรวจ · OK = ตรวจแล้ว
5. rotation สร้างตอนปิดงานตรวจเท่านั้น
6. ชีต Memory: ACTIVE=true เสมอ · เลิกใช้ให้ปิด ไม่ลบแถว
7. โครงสร้าง FE: HTML ที่ root + `assets/css` + `assets/js`
8. ไฟล์ JS ที่แยกมาแยกทีละบล็อกตามลำดับเดิม (ห้ามรวมข้ามบล็อก)

## 5) สิ่งที่ต้องเตรียมก่อนเปิด Session ใหม่

1. ตรวจ `git status` ว่า clean และอยู่บน main
2. เรียก `?action=version` ต้องได้ 9.7.1
3. ตรวจว่าไม่มีไฟล์ค้างใน `SLIP_INBOX`
4. เปิด full access ถ้าต้อง push หรือรันเบราว์เซอร์

## 6) คำสั่งเปิด Session ใหม่ (copy ไปวางได้)

```
อ่าน Context Summary ล่าสุด 4 ฉบับในโฟลเดอร์ Context Summary
แล้วรายงานสถานะระบบเทียบกับตารางใน Session Handover 2026-12-07

จากนั้นเริ่มงานตามลำดับ:
1) nav แหล่งเดียว — วิเคราะห์โครงสร้าง nav ของ 11 หน้า MyAssets ก่อน แล้วเสนอแบบ
2) Dedupe CSS เชิง pattern — วัดก่อนว่าซ้ำกี่จุด คุ้มหรือไม่
3) inline style 335 จุด — แปลงเป็น class เฉพาะหน้า Analysis และ HolyShit

กติกา
- วัดตัวเลขก่อน-หลังทุกครั้งด้วย audit_html.py
- ตรวจ node --check ทุกไฟล์ JS ที่แก้
- commit ทีละงาน · push เมื่อตรวจผ่าน
- ก่อนปิด session ต้องรัน verify_handover.py ให้ PASSED

อ้างอิง: SITE_MAP.md · assets/css · assets/js · DSH-Tools\site-scan\
```

---

*จัดทำโดย DSH · 2026-12-07 · ผ่าน verify_handover.py*
