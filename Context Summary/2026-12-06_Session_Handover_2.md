# Session Handover — 2026-12-06 (ฉบับที่ 2)

> ปิด Session หลังทำงาน 9 หัวข้อ · Session ยังมี session ก่อนหน้าในวันเดียวกัน (Handover ฉบับที่ 1 เวลา 08:26)
> Handover นี้ไม่ทับฉบับเดิม

---

## 1) สถานะระบบ ณ วันปิด

| ระบบ | สถานะ |
|---|---|
| PORTFOLIO_DB (BE) | **V9.7.1** · deploy แล้ว (ตรวจด้วย `?action=version` = 9.7.1) |
| MyAssets_Signals (BE) | V3.1 (ไม่แตะ) |
| FE (GitHub Pages) | 9.6.1 · แก้ป้าย version เป็น 9.6.2 แล้ว (commit `f246aee`) |
| Token automation | หมดอายุ 2027-12-04 · เก็บที่ `D:\#DEV_BOT\DSH\.secrets\portfolio_token.txt` |
| TRADES | 41 แถว · ตรงกับ KB สลิป 41/41 |
| THAI_TRADES | 17 แถว |
| CASHFLOW | 34 แถว |
| fee รวม TRADES | 10.16 USD (ซื้อ 9.92 · ขาย 0.24) |
| ต้นทุน US / ไทย | 5,766.39 / 40,359.44 (Dime 5,766.46 / 40,357.99) |
| git | ทำงานบน `main` · push ล่าสุด `a87d3a5` |

## 2) หัวข้อที่ปิดใน Session นี้

| # | หัวข้อ | เอกสาร |
|---|---|---|
| 1 | OCR Engine 2.2.1: ติดตั้ง + วัดความแม่น + นำเข้า KB | `2026-12-06_Context_Summary_OCR_Engine_Validation.md` |
| 2 | ค่าธรรมเนียม & ต้นทุน (V9.5.9 → V9.6.1) | `2026-12-06_Context_Summary_FeeCost_FIFO.md` |
| 3 | SLIP Pipeline + Memory Sheet + SITE_MAP | `2026-12-06_Context_Summary_SlipPipeline_Memory.md` |
| 4 | End Topic: OCR validation | เขียนแล้ว (ข้อ 1) |

ค่าที่ตัดสินใจวันนี้ (ห้ามแก้โดยไม่ถาม)

| # | เรื่อง | ค่า |
|---|---|---|
| D1–D4 | การออกแบบกระแสเงินสด | ดู `MEMORY\2026-12-06_CASHFLOW_DESIGN.md` |
| D5 | ต้นทุนหุ้นสหรัฐ | FIFO gross |
| D6 | ลำดับคำนวณ | เรียง date → createdAt → id |
| — | ค่าคอมขาย US | 0 · เหลือ TAF + ตลาด |
| — | เงินสด Dime | **ไม่บันทึก** |
| — | ชีต Memory | ACTIVE=true เสมอ · เลิกใช้ให้ปิด ไม่ลบ |

## 3) งานค้าง + ลำดับที่แนะนำ

| ลำดับ | งาน | สถานะ |
|---|---|---|
| 1 | **HTML Assets Cleanup** (17 ไฟล์) | อนุมัติแผนแล้ว · ยังไม่เริ่ม · ต้อง full access |
| 2 | Folder บวม (ย้ายของเก่าไป ARCHIVE) | งานที่ 2 · ยังไม่เริ่ม |
| 3 | ปันผล QQQ 10 ก.ค. บันทึกเป็น 10 ส.ค. | รอแก้ข้อมูล |
| 4 | ปันผล QQQI 18 ก.ย. net 5.92 vs slip 6.96 | รอตัดสิน |
| 5 | ไม้ฟรี 8 ไม้ vs สลิปยืนยัน 3 ไม้ | รอตัดสิน (~0.19 USD) |
| 6 | ค่าธรรมเนียมตลาดขาย 0.24 vs 0.20 | รอตัดสิน (~0.04) |
| 7 | UI ตรวจสลิปบนเว็บ (แทน CLI) | ยังไม่ทำ |

## 4) ค่าที่ตัดสินใจใน Session นี้ (อย่าแก้โดยไม่ถาม)

1. ต้นทุน US = FIFO gross · ไทย = FIFO netTHB (D5)
2. ค่าคอมขาย US = 0 (Dime ไม่คิด) · TAF/ตลาดคิดตามจริง
3. เงินสด Dime ไม่บันทึก · ห้ามเทียบกับ Group-1
4. `reviewStatus` เป็นตัวปักหมุด · ว่าง = อนุมัติ · PENDING = รอตรวจ · OK = ตรวจแล้ว
5. rotation สร้างตอน "ปิดงานตรวจ" เท่านั้น
6. ชีต `Memory` ไม่ผูก gviz
7. HTML cleanup: ปลายทาง `assets/{css,js,data}` · nav แหล่งเดียวที่ `assets/js/nav.js`
8. งาน cleanup ทำบน branch `cleanup/html-assets` · merge main เมื่อตรวจผ่านเท่านั้น

## 5) สิ่งที่ต้องเตรียมก่อนเปิด Session ใหม่

| # | เตรียม |
|---|---|
| 1 | เปิด permission mode เป็น **full access** (จำเป็นสำหรับ `git push` และ Edge headless) |
| 2 | ตรวจว่า working tree สะอาด (`git status`) |
| 3 | ตรวจ `?action=version` = 9.7.1 |
| 4 | ยืนยันว่าไม่มีไฟล์ใหม่ค้างใน `SLIP_INBOX` ที่ยังไม่ได้ตรวจ |

## 6) คำสั่งเปิด Session ใหม่ (copy ไปวางได้)

```
เริ่มงาน HTML Assets Cleanup ตามแผนที่อนุมัติไว้

ขอบเขต
- ประมวลผลทุกไฟล์ .html ใน D:\#DEV_BOT\DSH\9AU-PORTFOLIO (17 ไฟล์)
- บันทึกผลลง TASK/Context Summary เฉพาะกลุ่ม MyAssets 11 หน้า
- ปลายทาง: assets/css, assets/js, assets/data
- แถบนำทาง: แหล่งเดียวที่ assets/js/nav.js + สไตล์ใน assets/css/common.css
- ทุกหน้าต้องเห็นปุ่ม nav ครบ 7 ปุ่ม และเห็นแท็บของหน้านั้นครบ

ลำดับที่อนุมัติ
0) branch cleanup/html-assets + commit สถานะ
1) audit เก็บตัวเลขก่อนแก้
2) แยก CSS 17 หน้า
3) แยก JS 17 หน้า (รักษาลำดับ script)
4) แยก data + common.css + nav.js
5) Dedupe CSS (MyAssets) + inline style (Analysis, HolyShit)
6) verify + push + merge main เมื่อผ่านทุกข้อ

กติกา
- commit ทีละเฟส · ไม่ลบไฟล์เก่า · ไม่แตะ API/ชีต
- ถ้าเฟสใดล้มเกิน 2 ไฟล์ ให้หยุด คง branch ไว้ ไม่ merge main
- รายงาน before/after + commit hash เมื่อจบ

อ้างอิง
- SITE_MAP.md / SITE_MAP.json
- DSH-Tools\site-scan\audit_html.py (วัดขนาดก่อน-หลัง)
- Context Summary\2026-12-06_Context_Summary_SlipPipeline_Memory.md
```

---

*จัดทำโดย DSH · 2026-12-06 · ปิด Session ตามคำสั่งของผู้ใช้*
