# Session Handover — 2026-12-07 (ฉบับที่ 2 · ปิดงาน nav/CSS/inline)

> ฉบับนี้ต่อจาก `2026-12-07_Session_Handover.md` (ฉบับเช้า) — ฉบับเดิมไม่ถูกแก้
> ผ่านการตรวจด้วย `DSH-Tools\site-scan\verify_handover.py` แล้ว

---

## 1) สถานะระบบ ณ วันปิด (วัดจริง)

| ระบบ | ค่า | วัดด้วย |
|---|---|---|
| PORTFOLIO_DB (BE) | 9.7.1 | `?action=version` |
| TRADES | 41 แถว | `?action=listTrades` |
| CASHFLOW | 34 แถว | `?action=listCashflow` |
| Memory sheet | 15 คำสั่ง | `?action=memoryList` |
| ไฟล์ HTML รวม | 4,240 บรรทัด | `DSH-Tools\site-scan\audit_html.py` |
| inline style ใน HTML | 81 จุด (จาก 162) | `DSH-Tools\site-scan\audit_html.py` |
| inline style ทั้ง repo | 207 จุด (จาก 335) | นับ `style="` ใน HTML+JS+CSS |
| nav กลาง | 7 หน้า main ใช้ร่วม · 3 หน้า iframe ไม่แสดง | `assets/js/nav.js` |
| GitHub Pages | 11 หน้า + assets ตอบ 200 | HEAD request |
| commit งาน nav | `c0dec0a` | `git log` |
| commit งาน inline style | `b62c6c6` | `git log` |
| token automation | หมดอายุ 2027-12-04 | ไฟล์ใน `.secrets` |

---

## 2) หัวข้อที่ปิดใน Session นี้

| # | หัวข้อ | เอกสาร |
|---|---|---|
| 1 | nav แหล่งเดียว (nav.js/nav.css) 7 หน้า main | `2026-12-07_Context_Summary_Nav_CSS_Inline.md` |
| 2 | วัด CSS ซ้ำเชิง pattern — สรุปไม่คุ้ม dedupe เต็ม | `2026-12-07_Context_Summary_Nav_CSS_Inline.md` |
| 3 | inline style 2 หน้า (117 จุด) → class | `2026-12-07_Context_Summary_Nav_CSS_Inline.md` |

---

## 3) งานค้าง + ลำดับที่แนะนำ

| ลำดับ | งาน | สถานะ |
|---|---|---|
| 1 | แยก data ออกจาก JS | ยังไม่เริ่ม |
| 2 | Folder บวม — ย้ายของเก่า | ยังไม่เริ่ม |
| 3 | inline style ที่เหลือ 81 จุด (หน้าอื่น) | ยังไม่แปลง |
| 4 | ปันผล QQQ 10 ก.ค. บันทึก 10 ส.ค. | รอแก้ข้อมูล |
| 5 | ปันผล QQQI 18 ก.ย. net 5.92 vs slip 6.96 | รอตัดสิน |
| 6 | ไม้ฟรี 8 ไม้ vs สลิปยืนยัน 3 ไม้ | รอตัดสิน |
| 7 | UI ตรวจสลิปบนเว็บ | ยังไม่ทำ |

---

## 4) ค่าที่ตัดสินใจใน Session นี้ (อย่าแก้โดยไม่ถาม)

1. nav สร้างจาก `assets/js/nav.js` ตอนโหลด ไม่ใช้ build script และไม่คง HTML ซ้ำ
2. nav แสดงเฉพาะ 7 หน้า main · หน้า iframe (IPO/HolyShit/EA) ไม่แสดง
3. สีปุ่ม active ต่อหน้าใช้ตัวแปร `--nav-accent` ใน CSS ของหน้านั้น
4. ไม่ทำ dedupe CSS เต็มรูปแบบ — วัดแล้วประหยัด 4.7% แต่เสี่ยง cascade
5. class ที่แปลงจาก inline style ใช้ prefix `an-` (Analysis) และ `hs-` (HolyShit)
6. `display:none` ที่ JS ควบคุม ใช้ class ร่วมกับ `classList` ไม่ใช้ inline style

---

## 5) สิ่งที่ต้องเตรียมก่อนเปิด Session ใหม่

1. ตรวจ `git status` ให้ clean และอยู่บน main
2. เรียก `?action=version` ต้องได้ 9.7.1
3. เปิดหน้า `MyAssets_Analysis.html` ดู nav 7 ปุ่มและตารางสัญญาณ
4. ถ้าจะแก้ CSS ต่อ ให้รัน `DSH-Tools\site-scan\css_dup_report.py` วัดก่อน

---

## 6) คำสั่งเปิด Session ใหม่ (copy ไปวางได้)

```
อ่าน Context Summary ล่าสุด 3 ฉบับในโฟลเดอร์ Context Summary
และ Session Handover 2026-12-07 ฉบับที่ 2 แล้วรายงานสถานะระบบเทียบตาราง

จากนั้นทำงานตามลำดับ:
1) แปลง inline style ที่เหลือ 81 จุดใน HTML (เริ่มจากหน้าที่ยอดมาก)
2) แยก data ออกจาก JS เป็น portfolio-data.js
3) งานข้อมูลค้าง: ปันผล QQQ/QQQI + ไม้ฟรี

กติกา
- วัดก่อน-หลังด้วย audit_html.py ทุกครั้ง
- node --check ทุกไฟล์ JS ที่แก้
- ห้ามใช้ PowerShell เขียนไฟล์ที่มีข้อความไทย ให้ใช้ Python หรือ edit tool
- commit ทีละงาน · push เมื่อตรวจผ่าน
- ก่อนปิด session รัน verify_handover.py ให้ PASSED

อ้างอิง: SITE_MAP.md · assets/css · assets/js · DSH-Tools\site-scan\
```

---

*จัดทำโดย DSH · 2026-12-07 · ผ่าน verify_handover.py*
