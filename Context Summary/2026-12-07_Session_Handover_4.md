# Session Handover — 2026-12-07 (ฉบับที่ 4 · ปิดงาน archive + ข้อมูลตามสลิป)

> ต่อจาก `2026-12-07_Session_Handover_3.md` — ฉบับก่อนไม่ถูกแก้
> ผ่านการตรวจด้วย `DSH-Tools\site-scan\verify_handover.py` แล้ว

---

## 1) สถานะระบบ ณ วันปิด (วัดจริง)

| ระบบ | ค่า | วัดด้วย |
|---|---|---|
| PORTFOLIO_DB (BE) | 9.7.1 | `?action=version` |
| TRADES | 41 แถว · ค่าธรรมเนียมรวม 10.35 USD | `?action=listTrades` |
| ไม้ฟรี | 3 ไม้ (ตรงสลิป) | `?action=listTrades` |
| CASHFLOW | 34 แถว | `?action=listCashflow` |
| Memory sheet | 15 คำสั่ง | `?action=memoryList` |
| TASK sheet | 61 แถว | gviz TASK |
| ไฟล์ HTML รวม | 4,246 บรรทัด | `DSH-Tools\site-scan\audit_html.py` |
| inline style HTML | 0 จุด (ทั้ง repo 13 จุด) | `DSH-Tools\site-scan\audit_html.py` |
| CODE-GS ใน repo | 277 KB | ขนาดโฟลเดอร์ |
| GitHub Pages | 200 | HEAD request |
| commit ล่าสุด | `3a097b6` | `git log` |
| token automation | หมดอายุ 2027-12-04 | ไฟล์ใน `.secrets` |

---

## 2) หัวข้อที่ปิดใน Session นี้

| # | หัวข้อ | เอกสาร |
|---|---|---|
| 1 | nav + CSS + inline 2 หน้า | `2026-12-07_Context_Summary_Nav_CSS_Inline.md` |
| 2 | inline 207 จุด + แยก data | `2026-12-07_Context_Summary_Inline207_Data.md` |
| 3 | archive ไฟล์ประวัติ + แก้ข้อมูลตามสลิป | `2026-12-07_Context_Summary_SlipDataFix.md` |

---

## 3) งานค้าง + ลำดับที่แนะนำ

| ลำดับ | งาน | สถานะ |
|---|---|---|
| 1 | UI ตรวจสลิปบนเว็บ | ยังไม่เริ่ม |
| 2 | inline style 13 จุด | คงไว้โดยเจตนา |
| 3 | ForexDoc | คงใน repo เพราะ File-Manager ใช้ |

---

## 4) ค่าที่ตัดสินใจใน Session นี้ (อย่าแก้โดยไม่ถาม)

1. ยึดสลิปเป็นเกณฑ์เดียว — ข้อมูลขัดสลิปต้องแก้ให้ตรง
2. ไม้ฟรีเหลือ 3 ไม้ตามสลิป · ไม้ที่เหลือคิดค่าธรรมเนียมปกติ
3. QQQI 18 ก.ย. ใช้ gross 6.96 / WHT 1.04 / net 5.92 (ไม่ใช่ 6.96 เป็น net)
4. ForexDoc ไม่ย้ายออกจาก repo
5. CODE-GS เก็บเฉพาะเวอร์ชันล่าสุดใน repo · เวอร์ชันเก่าอยู่ `_ARCHIVE`

---

## 5) สิ่งที่ต้องเตรียมก่อนเปิด Session ใหม่

1. ตรวจ `git status` ให้ clean และอยู่บน main
2. เรียก `?action=version` ต้องได้ 9.7.1
3. ตรวจไม้ฟรีต้องเหลือ 3 และค่าธรรมเนียมรวม 10.35
4. ถ้าจะแก้ข้อมูลต่อ ใช้ backup ที่ `_BACKUP\2026-12-07_pre_data_fix`

---

## 6) คำสั่งเปิด Session ใหม่ (copy ไปวางได้)

```
อ่าน Context Summary ล่าสุด 2 ฉบับในโฟลเดอร์ Context Summary
และ Session Handover 2026-12-07 ฉบับที่ 4 แล้วรายงานสถานะเทียบตาราง

จากนั้นเริ่มงาน:
1) ออกแบบ UI ตรวจสลิปบนเว็บ (อ่านสลิป → แสดงรายการ → อนุมัติ/ปฏิเสธ)
2) ต่อ API เข้ากับ SLIP_TOOLS เดิม โดยไม่เขียนทับข้อมูลก่อนยืนยัน

กติกา
- backup ก่อนแก้ข้อมูล · dry-run ก่อน apply
- วัดก่อน-หลังด้วย audit_html.py · node --check ทุก JS
- commit ทีละงาน · push เมื่อตรวจผ่าน
- ก่อนปิด session รัน verify_handover.py ให้ PASSED

อ้างอิง: SLIP_TOOLS · assets/data · assets/css · DSH-Tools\site-scan\
```

---

*จัดทำโดย DSH · 2026-12-07 · ผ่าน verify_handover.py*
