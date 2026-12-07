# Context Summary — 2026-12-07 · Inline Style 207 จุด + แยก Data

> หัวข้อ: เก็บงานโค้ดต่อจากหัวข้อ nav/CSS — แปลง inline style ทั้ง repo และแยก dataset ออกจาก JS
> Commits: `a534fcd` · `a3c197e` · `41bf4e9` · `649321f` · `fd7b452` · `85142b1` · `1755625` · `0e209a9`
> สถานะ: ปิดหัวข้อ · Session ยังเปิด

---

## 1) Inline style — ผลรวมทั้ง repo

| รอบ | ขอบเขต | จุดที่แปลง | commit |
|---|---|---|---|
| A1 | MyAssets 7 หน้า (HTML 14 + JS 16) | 30 | `a534fcd` |
| A2 | index + Future | 13 | `a3c197e` |
| A3 | Introvert | 26 | `41bf4e9` |
| A4 | File-Manager | 18 | `649321f` |
| A5 | M1M Saving | 18 | `fd7b452` |
| A6 | CKD Lab Tracker | 90 | `85142b1` |

ตัวเลขวัดด้วย `DSH-Tools\site-scan\audit_html.py`

| ตัวชี้วัด | ก่อน | หลัง |
|---|---|---|
| inline style ใน HTML | 81 | **0** |
| inline style ทั้ง repo (HTML+JS) | 207 | **13** |
| บรรทัด HTML รวม | 4,240 | 4,246 |

13 จุดที่เหลือเป็นค่าที่คำนวณสดตอนรัน ไม่ควรแทนด้วย class

| ไฟล์ | จำนวน | ลักษณะ |
|---|---|---|
| `assets/js/MyAssets_Thai.js` | 2 | width % + left ของแถบความคืบหน้า |
| `assets/js/MyAssets_US.js` | 2 | width % + left ของแถบความคืบหน้า |
| `assets/js/MyAssets_README.js` | 1 | width % ของ progress bar |
| `assets/js/M1M_Saving.js` | 6 | CSS var ธีมสี (`--sc`, `--gc`, `--cc`) จากสี runtime |
| `assets/js/Future.js` | 2 | CSS var ธีมสี (`--gc`, `--cc`) จากสี runtime |

หลักที่ใช้: ค่าคงที่ → class · ค่าสีตามเงื่อนไข enum → class ตามเงื่อนไข · ค่าตัวเลข/สีที่คำนวณสด → คง inline

### 1.1 ไฟล์ CSS ใหม่

| ไฟล์ | หน้าที่ |
|---|---|
| `assets/css/palette.css` | สีกราฟวงกลม/เส้นตาม index (`pie-bg-*`, `pie-fg-*`, `term-bg-*`, `term-fg-*`) ใช้ 4 หน้า |
| `assets/css/nav.css` | nav กลาง (จากหัวข้อก่อน) |

---

## 2) แยก data ออกจาก JS

| งาน | ไฟล์ข้อมูล | ขนาด | ไฟล์ต้นทาง |
|---|---|---|---|
| B1 | `assets/data/ckd-data.js` | 12.4 KB | `assets/js/CKD_Lab_Tracker.js` |
| B2 | `assets/data/analysis-data.js` | 4.6 KB | `assets/js/MyAssets_Analysis.js` |

| ชุดข้อมูล | ที่เก็บใหม่ |
|---|---|
| CKD `LABS` + `ADV` | `window.CKD_DATA` |
| Analysis `THEME` + `TICKER_NAMES` + `FALLBACK` | `window.ANALYSIS_DATA` |

รูปแบบ: โหลด data script ก่อน page script แล้วประกาศตัวแปรด้วยค่าจาก window
ตรวจแล้ว DOM เท่าเดิม: CKD 33 แถว/61 การ์ด · Analysis 19 แถว KPI 19

---

## 3) Folder บวม — วัดแล้ว ยังไม่ย้าย

| โฟลเดอร์ | ขนาด |
|---|---|
| Dime_Slip | 4.55 MB (gitignored) |
| SLIP_INBOX | 2.22 MB (gitignored) |
| ForexDoc | 2.17 MB |
| CODE-GS | 1.61 MB |
| assets | 0.64 MB |

ข้อเสนอ (รออนุมัติ): ย้าย `ForexDoc` และ `CODE-GS` เวอร์ชันเก่าไป `_ARCHIVE` นอก repo โดยเก็บเวอร์ชันล่าสุดไว้ — ยังไม่ดำเนินการเพราะเป็นไฟล์ประวัติ

---

## 4) หลักการใหม่: สลิปเป็นเกณฑ์เดียว

ผู้ใช้กำหนดว่าให้ยึดสลิปเป็นเกณฑ์เท่านั้น สิ่งใดขัดแย้งกับสลิปต้องปรับให้ตรงกับสลิป มีผลกับงานข้อมูลที่ยังค้าง

| เรื่อง | สิ่งที่ต้องทำ |
|---|---|
| ปันผล QQQ | แก้ 10 ส.ค. → 10 ก.ค. ตามสลิป |
| ปันผล QQQI 18 ก.ย. | ตั้ง gross 6.96 · WHT 1.04 · net 5.92 ให้ตรงสลิป |
| ไม้ฟรี 8 vs 3 | ตัดสิทธิ์ฟรี 5 ไม้ที่ไม่ปรากฏในสลิป แล้ว recalc (backup ก่อน) |

---

## 5) TASK ที่บันทึกในรอบนี้

| DESCRIPTION | HARD | STATUS |
|---|---|---|
| FE: inline style 207 จุด → class (13 หน้า) | 7 | DONE |
| FE: แยก data CKD+Analysis → assets/data | 5 | DONE |

---

## 6) งานค้าง

| ลำดับ | งาน | หมายเหตุ |
|---|---|---|
| 1 | Folder บวม — ตัดสินรายการย้าย | รออนุมัติ |
| 2 | งานข้อมูลตามหลักสลิป (QQQ/QQQI/ไม้ฟรี) | ต้อง backup ชีตก่อน |
| 3 | UI ตรวจสลิปบนเว็บ | ฟีเจอร์ใหม่ |
| 4 | inline 13 จุดที่เหลือ | คงไว้โดยเจตนา |

*สร้างโดย DSH · 2026-12-07*
