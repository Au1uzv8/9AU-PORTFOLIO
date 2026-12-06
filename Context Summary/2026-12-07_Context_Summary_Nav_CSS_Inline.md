# Context Summary — 2026-12-07 · Nav แหล่งเดียว, Dedupe CSS, Inline Style

> หัวข้อ: รวม nav เป็นแหล่งเดียว · ตัดสินใจเรื่อง CSS ซ้ำ · แปลง inline style 2 หน้าเป็น class
> Commits: `c0dec0a` (nav) · `b62c6c6` (inline style) · push แล้วทั้งคู่
> สถานะ: ปิดหัวข้อ · Session ยังเปิด

---

## 1) Nav แหล่งเดียว

### 1.1 ผลวิเคราะห์ 11 หน้า (วัดจากโค้ดจริง)

| หน้า | nav ก่อน | ลักษณะ |
|---|---|---|
| MyAssets.html | มี | `.nav-tab` 7 ปุ่ม · inline style 2 จุด |
| MyAssets_Analysis.html | มี | 7 ปุ่มแบบ Tailwind · ปุ่ม active เป็น `span` · ไม่มี `.nav-tab` |
| MyAssets_Cashflow.html | มี | `.nav-tab` 7 ปุ่ม |
| MyAssets_Thai.html | มี | `.nav-tab` 7 ปุ่ม |
| MyAssets_US.html | มี | `.nav-tab` 7 ปุ่ม |
| MyAssets_Forex.html | มี | `.nav-tab` 7 ปุ่ม |
| MyAssets_README.html | มี | `.nav-tab` 7 ปุ่ม |
| MyAssets_IPO.html | ไม่มี | ใช้ใน iframe เท่านั้น |
| MyAssets_HolyShit.html | ไม่มี | ปุ่มกลับอยู่ใน PIN overlay |
| MyAssets_EA.html | ไม่มี | มี topbar ของตัวเอง + ซ่อนใน iframe |

ข้อเท็จจริงที่แก้จาก SITE_MAP เดิม: ข้อความ "ทุกหน้าใช้ nav 7 ปุ่ม" ไม่จริง — จริงคือ 7 หน้า main
ส่วน `SITE_MAP.json` ระบุถูกอยู่แล้ว (nav true 7 / false 3)

### 1.2 แบบที่เลือก

| ทางเลือก | ข้อดี | ข้อเสีย | สรุป |
|---|---|---|---|
| A. `nav.js` สร้างตอนโหลด | แก้ที่เดียว มีผลทันที · active ตามชื่อไฟล์ | ต้องพึ่ง JS · ต้องมี placeholder ทุกหน้า | **เลือก** |
| B. build script สร้าง HTML | ไม่พึ่ง JS | ต้องรัน build ทุกครั้ง · ลืมง่าย | ไม่เลือก |
| C. คง HTML ซ้ำ | ไม่เสี่ยง | แก้ 7 ที่ · เพี้ยนง่าย | ไม่เลือก |

### 1.3 สิ่งที่ทำ

| ไฟล์ | บทบาท |
|---|---|
| `assets/js/nav.js` | รายการ 7 ปุ่ม · เลือก active จากชื่อไฟล์ · ไม่แสดงเมื่ออยู่ใน iframe |
| `assets/css/nav.css` | `.nav-tab` ชุดเดียว · ความกว้าง 80rem · `--nav-accent` ต่อหน้า |
| HTML 7 หน้า | เหลือ `<div id="siteNav" class="nav-bar"></div>` + script 1 บรรทัด |
| CSS 6 ไฟล์ | ลบ `.nav-tab` ที่ซ้ำ 24 บรรทัด · เติม `--nav-accent` |
| `SITE_MAP.md` / `SITE_MAP.json` | ระบุแหล่ง nav + ขอบเขต 7 หน้า / 3 iframe |

ผลวัด: HTML รวม 4,296 → 4,240 บรรทัด · inline style 162 → 151 · nav active ตรงทุกหน้า (ทดสอบ DOM)
หน้า Analysis เรนเดอร์ได้ปกติ (ทดสอบ Edge headless)

---

## 2) Dedupe CSS เชิง pattern — วัดแล้วไม่คุ้ม

| ตัวชี้วัด | ค่า |
|---|---|
| ไฟล์ CSS | 17 ไฟล์ · 1,183 rule · 128,003 ไบต์ |
| rule ที่เหมือนกันทุกตัวอักษรภายในไฟล์ | 4 จุด — เป็น step ของ `@keyframes` ไม่ใช่ rule จริง |
| rule ที่เหมือนกันข้ามไฟล์ | 71 กลุ่ม · ซ้ำเกิน 119 ชุด |
| selector ชื่อเดียวกันแต่ body ต่าง | 132 ตัว |
| ไบต์ที่ประหยัดได้ถ้ารวมของซ้ำ | 6,009 ไบต์ (4.7%) |

ตัวอย่างที่ซ้ำมาก: `.fb` 6 ไฟล์ · `.fn` 6 ไฟล์ · `.no-print` 6 ไฟล์ · `.pulse-dot` 5 ไฟล์ · `.nav-tab` 5 ไฟล์

**ตัดสินใจ: ไม่ทำ dedupe เต็มรูปแบบ** เพราะประหยัด 4.7% แต่ต้องย้ายลำดับ cascade ทั้ง 17 หน้า เสี่ยงกว่าผลที่ได้
ทำเฉพาะส่วนที่จำเป็นต่องาน nav (`.nav-tab`) ซึ่งรวมเข้า `nav.css` แล้ว
มาตราวัดซ้ำไว้ใช้ซ้ำ: `DSH-Tools\site-scan\css_dup_report.py`

---

## 3) Inline style → class (Analysis + HolyShit)

### 3.1 ตัวเลขก่อน-หลัง

| ขอบเขต | ก่อน | หลัง | ลด |
|---|---|---|---|
| MyAssets_Analysis.html | 25 | 0 | 25 |
| MyAssets_HolyShit.html | 45 | 0 | 45 |
| MyAssets_Analysis.js | 27 | 0 | 27 |
| MyAssets_HolyShit.js | 20 | 0 | 20 |
| **รวม 2 หน้า** | **117** | **0** | **117** |
| HTML inline ทั้ง repo (audit_html) | 162 | 81 | 81 |
| inline ทั้ง repo (HTML+JS+CSS) | 335 | 207 | 128 (nav 11 + หน้า 2 = 117) |

### 3.2 วิธีทำ

| ชนิด | วิธี |
|---|---|
| ค่าสี/ขนาดคงที่ | class `an-*` (Analysis) และ `hs-*` (HolyShit) ใน CSS ของหน้านั้น |
| สีที่คำนวณจากข้อมูล (RSI, MACD, DD, ETF) | class ตามเงื่อนไข เช่น `an-rsi-hot` / `an-hist-up` / `hs-rsi-low` |
| `display:none` ที่ JS เปิด/ปิด | `.an-hidden` + เปลี่ยน JS เป็น `classList.add/remove` (Analysis) |
| overlay/queue ที่ JS ตั้ง `display` เอง | คงการตั้ง `style.display` ไว้ ใช้ class เพื่อซ่อนเริ่มต้นเท่านั้น |

### 3.3 การตรวจ

| ด่าน | ผล |
|---|---|
| `node --check` 2 ไฟล์ JS | ผ่าน |
| class ที่ใช้ vs ที่ประกาศ | ไม่ขาด (เหลือเฉพาะ class ที่ประกอบจาก template) |
| หน้า Analysis บนเบราว์เซอร์ | ตาราง 19 แถว · สี RSI/MACD ถูก · KPI/legend ปกติ |
| หน้า HolyShit | PIN overlay เรนเดอร์ถูก · หน้าใน iframe ไม่กระทบ |

---

## 4) ข้อผิดพลาดใน Session นี้ (กันซ้ำ)

| # | อาการ | สาเหตุ | แก้ |
|---|---|---|---|
| 1 | ข้อความไทยใน `MyAssets_Analysis.js` เพี้ยนเป็น mojibake | ใช้ PowerShell `Set-Content` เขียนไฟล์ไทย | `git checkout` ไฟล์ แล้วทำใหม่ด้วย Python UTF-8 |
| 2 | SITE_MAP.md เขียนว่า nav มีทุกหน้า | เขียนจากความจำ ไม่ได้วัด | วัดจริง 7 หน้า main + 3 iframe แล้วแก้เอกสาร |
| 3 | แก้ตาราง SITE_MAP แล้วบรรทัดตารางรวมกัน | edit ลบ newline โดยไม่ตั้งใจ | ตรวจด้วย read แล้วแก้กลับ |

---

## 5) งานค้างต่อจากนี้

| ลำดับ | งาน | หมายเหตุ |
|---|---|---|
| 1 | แยก data ออกจาก JS (`portfolio-data.js`) | ยังไม่เริ่ม |
| 2 | Folder บวม — ย้ายของเก่า | ยังไม่เริ่ม |
| 3 | ปันผล QQQ 10 ก.ค. → บันทึก 10 ส.ค. | รอแก้ข้อมูล |
| 4 | ปันผล QQQI 18 ก.ย. net 5.92 vs slip 6.96 | รอตัดสิน |
| 5 | ไม้ฟรี 8 ไม้ vs สลิปยืนยัน 3 ไม้ | รอตัดสิน |
| 6 | UI ตรวจสลิปบนเว็บ | ยังไม่ทำ |
| 7 | inline style ที่เหลือ 81 จุด (HTML หน้าอื่น) | ยังไม่แปลง |

*สร้างโดย DSH · 2026-12-07*
