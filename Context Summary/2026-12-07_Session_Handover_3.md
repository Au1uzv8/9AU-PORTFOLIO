# Session Handover — 2026-12-07 (ฉบับที่ 3 · ปิดงาน inline style + data)

> ต่อจาก `2026-12-07_Session_Handover_2.md` — ฉบับก่อนไม่ถูกแก้
> ผ่านการตรวจด้วย `DSH-Tools\site-scan\verify_handover.py` แล้ว

---

## 1) สถานะระบบ ณ วันปิด (วัดจริง)

| ระบบ | ค่า | วัดด้วย |
|---|---|---|
| PORTFOLIO_DB (BE) | 9.7.1 | `?action=version` |
| TRADES | 41 แถว | `?action=listTrades` |
| CASHFLOW | 34 แถว | `?action=listCashflow` |
| Memory sheet | 15 คำสั่ง | `?action=memoryList` |
| TASK sheet | 59 แถว | gviz TASK |
| ไฟล์ HTML รวม | 4,246 บรรทัด | `DSH-Tools\site-scan\audit_html.py` |
| inline style ใน HTML | 0 จุด | `DSH-Tools\site-scan\audit_html.py` |
| inline style ทั้ง repo | 13 จุด (ค่าคำนวณสด) | นับ `style="` ใน HTML+JS |
| ไฟล์ JS ตรวจ syntax | 27 ไฟล์ ผ่านหมด | `node --check` |
| GitHub Pages | ทุกหน้า + assets 200 | HEAD request |
| commit ล่าสุด | `0e209a9` | `git log` |
| token automation | หมดอายุ 2027-12-04 | ไฟล์ใน `.secrets` |

---

## 2) หัวข้อที่ปิดใน Session นี้

| # | หัวข้อ | เอกสาร |
|---|---|---|
| 1 | nav แหล่งเดียว + วัด CSS ซ้ำ + inline 2 หน้า | `2026-12-07_Context_Summary_Nav_CSS_Inline.md` |
| 2 | inline style 207 จุด ทั้ง repo + แยก data | `2026-12-07_Context_Summary_Inline207_Data.md` |

---

## 3) งานค้าง + ลำดับที่แนะนำ

| ลำดับ | งาน | สถานะ |
|---|---|---|
| 1 | Folder บวม — เลือกรายการย้ายออกนอก repo | รออนุมัติ |
| 2 | ปันผล QQQ 10 ก.ค. — แก้ให้ตรงสลิป | รอลงมือ (backup ก่อน) |
| 3 | ปันผล QQQI 18 ก.ย. — gross 6.96 / WHT 1.04 / net 5.92 | รอลงมือ |
| 4 | ไม้ฟรี 8 ไม้ vs สลิป 3 ไม้ — ตัดสิทธิ์ 5 ไม้ | รอลงมือ |
| 5 | UI ตรวจสลิปบนเว็บ | ยังไม่เริ่ม |
| 6 | inline 13 จุดที่เหลือ | คงไว้โดยเจตนา |

---

## 4) ค่าที่ตัดสินใจใน Session นี้ (อย่าแก้โดยไม่ถาม)

1. **ยึดสลิปเป็นเกณฑ์เดียว** — ข้อมูลใดขัดกับสลิป ต้องปรับให้ตรงสลิป
2. ค่าคงที่ใน HTML/JS → class · ค่าสีตามเงื่อนไข enum → class ตามเงื่อนไข
3. ค่าตัวเลข/สีที่คำนวณสด (width %, CSS var ธีม) คง inline ไว้ 13 จุด
4. dataset แยกเป็น `assets/data/` และโหลดก่อน page script
5. nav 7 หน้า main · 3 หน้า iframe ไม่แสดง
6. ยังไม่ย้ายโฟลเดอร์ประวัติ (`CODE-GS`, `ForexDoc`) จนกว่าจะอนุมัติ

---

## 5) สิ่งที่ต้องเตรียมก่อนเปิด Session ใหม่

1. ตรวจ `git status` ให้ clean และอยู่บน main
2. เรียก `?action=version` ต้องได้ 9.7.1
3. รัน `DSH-Tools\site-scan\audit_html.py` ต้องได้ inline style 0
4. ถ้าจะแก้ข้อมูล ต้อง backup ชีตก่อนทุกครั้ง

---

## 6) คำสั่งเปิด Session ใหม่ (copy ไปวางได้)

```
อ่าน Context Summary 2 ฉบับล่าสุดในโฟลเดอร์ Context Summary
และ Session Handover 2026-12-07 ฉบับที่ 3 แล้วรายงานสถานะเทียบตาราง

จากนั้นทำงานตามลำดับ:
1) Folder บวม — เสนอรายการย้าย CODE-GS เวอร์ชันเก่า + ForexDoc ออกนอก repo
2) งานข้อมูลตามหลักสลิป: QQQ 10 ก.ค. · QQQI gross/net · ไม้ฟรี 8 vs 3
3) UI ตรวจสลิปบนเว็บ

กติกา
- backup ชีตก่อนแก้ข้อมูลทุกครั้ง · dry-run ก่อน apply
- วัดก่อน-หลังด้วย audit_html.py · node --check ทุก JS
- ห้ามใช้ PowerShell เขียนไฟล์ที่มีข้อความไทย
- commit ทีละงาน · push เมื่อตรวจผ่าน
- ก่อนปิด session รัน verify_handover.py ให้ PASSED

อ้างอิง: SITE_MAP.md · assets/data · assets/css · DSH-Tools\site-scan\
```

---

*จัดทำโดย DSH · 2026-12-07 · ผ่าน verify_handover.py*
