# Context Summary — 2026-12-07 · HTML Assets Cleanup

> หัวข้อ: แยก CSS/JS ที่ฝังใน HTML ออกเป็น `assets/` เพื่อลดขนาดไฟล์หลัก
> Branch: `cleanup/html-assets` → merge เข้า main
> Commits: `7d6440d` (แยกไฟล์) · `32ba00b` (merge)

---

## 1) ขอบเขต

| ข้อ | ค่า |
|---|---|
| ไฟล์ที่ประมวลผล | 17 ไฟล์ HTML ทั้งหมดใน `9AU-PORTFOLIO` |
| ปลายทาง | `assets/css/` · `assets/js/` |
| บันทึกผล (TASK/Summary) | เฉพาะกลุ่ม MyAssets 11 หน้า |

## 2) วิธีทำ

เครื่องมือ `DSH-Tools\site-scan\extract_assets.py`

| กฎ | เหตุผล |
|---|---|
| รวมทุก `<style>` เป็น `.css` ไฟล์เดียว วาง `<link>` ที่ตำแหน่งบล็อกแรก | รักษาลำดับ cascade |
| `<script>` ที่ไม่มี src → แยกทีละบล็อกเป็น `<page>.js`, `<page>-2.js` … | รักษาลำดับการโหลด ไม่ให้ตัวแปรหาย |
| ไม่แตะ `<script type="text/babel">` หรือ type อื่นที่ไม่ใช่ JS ธรรมดา | กัน Babel/JSX พัง |
| ลบ `<link>` Google Fonts ที่ซ้ำ เก็บตัวแรก | ลด request |
| ตัด `@import url(fonts.googleapis…)` ออกจาก CSS ที่แยกมา | ซ้ำกับ `<link>` เดิม |

## 3) ผลลัพธ์

| ไฟล์ | ก่อน | หลัง | ลด |
|---|---|---|---|
| MyAssets_Analysis.html | 2,750 | 435 | 84% |
| CKD_Lab_Tracker.html | 1,794 | 161 | 91% |
| MyAssets_HolyShit.html | 1,545 | 360 | 77% |
| MyAssets.html | 1,169 | 301 | 74% |
| MyAssets_README.html | 1,155 | 580 | 50% |
| 9AU_File-Manager.html | 1,109 | 181 | 84% |
| MyAssets_IPO.html | 1,104 | 126 | 89% |
| MyAssets_Cashflow.html | 934 | 377 | 60% |
| M1M_Saving.html | 892 | 116 | 87% |
| MyAssets_EA.html | 777 | 126 | 84% |
| MyAssets_Thai.html | 660 | 261 | 60% |
| MyAssets_US.html | 657 | 264 | 60% |
| 9AU_Logic_&_System_Memory.html | 532 | 491 | 8% |
| MyAssets_Forex.html | 437 | 186 | 57% |
| Future.html | 394 | 45 | 89% |
| 9AU_Analysis_Introvert_Type.html | 359 | 151 | 58% |
| index.html | 304 | 135 | 56% |
| **รวม** | **16,572** | **4,296** | **−74%** |

ไฟล์ที่แยกออก: 16 CSS + 24 JS = 41 ไฟล์ รวม 656 KB

## 4) การตรวจสอบ (ผ่านทุกข้อ)

| ด่าน | ผล |
|---|---|
| อ้างอิงไฟล์ที่มีจริง | 0 รายการขาด |
| `<style>` ค้างใน HTML | 0 |
| inline `<script>` ค้าง | 0 (เหลือเฉพาะ type พิเศษ 4 ไฟล์) |
| `node --check` ไฟล์ JS ทั้ง 24 | ผ่านหมด |
| GitHub Pages สด | หน้า 200 · `assets/css|js` ทุกไฟล์ 200 |

## 5) สิ่งที่ยังไม่ทำ (ตัดสินใจไม่ทำในรอบนี้)

| # | งาน | เหตุผล |
|---|---|---|
| 1 | `nav.js` แหล่งเดียว | ต้องรื้อ nav ทุกหน้า เสี่ยงพังโดยไม่มีเวลาเปิดดูทีละหน้า · ปัจจุบันทุกหน้ามี nav ครบอยู่แล้ว |
| 2 | Dedupe CSS แบบ pattern | วัดแล้วมี rule ซ้ำตรงตัวอักษรเพียง 1 จุด · ที่เหลือเป็น "คล้ายกันแต่selector ต่าง" ต้องตัดสินใจเชิงออกแบบ |
| 3 | inline style → class (335 จุด) | ต้องเพิ่มคลาสและตรวจทีละหน้า |
| 4 | แยก data (portfolio-data.js) | ข้อมูลฝังใน JS ที่แยกออกแล้ว · แยกต่อต้องตัดฟังก์ชันด้วยมือ |

## 6) บทเรียน

- การนับบรรทัดรวมลดลงไม่ใช่เพราะลบโค้ด แต่ย้ายที่ — ไฟล์ที่ต้องแก้บ่อยเล็กลงจริง 74%
- ตัวเลขจากผลวิเคราะห์เดิม (3,150 บรรทัด) คลาดจากจริง (2,750) จึงต้องวัดเองทุกครั้ง
- ต้องตรวจ `node --check` ทุกไฟล์หลังแยก เพราะ syntax ที่พังจะเงียบ

*สร้างโดย DSH · 2026-12-07*
