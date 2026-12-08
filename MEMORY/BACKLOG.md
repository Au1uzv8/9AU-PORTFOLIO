# BACKLOG — 9AU PORTFOLIO (แหล่งเดียวของงานค้าง)

> อัปเดต: 2026-12-07 · ใช้ไฟล์นี้เป็นหลักก่อนเสนอหรือเริ่มงานทุกครั้ง
> คู่เครื่องอ่าน: `backlog.json`

## กติกา

| สถานะ | ความหมาย |
|---|---|
| DONE | ทำเสร็จและมีหลักฐาน (commit/ตัวเลข/ไฟล์) |
| OPEN | ยังต้องทำ |
| CLOSED | ปิดประเด็นด้วยการตัดสินใจ ไม่ต้องทำโค้ด |
| DROPPED | ยกเลิกแล้ว ห้ามรื้อกลับโดยไม่ถาม |

ห้ามเปิดงานที่อยู่สถานะ CLOSED/DROPPED ซ้ำ เว้นแต่ผู้ใช้สั่งชัดเจน
ก่อนปิดหัวข้อใดที่ไม่มีการแก้โค้ด ต้องเพิ่มบรรทัดใน §Decisions ทุกครั้ง

---

## 1) DONE

| ID | งาน | หลักฐาน |
|---|---|---|
| D1 | แยก CSS/JS 17 หน้าไป `assets/` (−74%) | `32ba00b` |
| D2 | Fee engine + FIFO US/TH ตรง Dime | BE 9.6.1 · ส่วนต่าง 0.006% |
| D3 | OCR OpenThai 2.2.1 + วัด 229 ฟิลด์ | 100% หลัง normalize |
| D4 | SLIP pipeline + ชีต Memory + SITE_MAP | `2a1586f` · Memory 15 คำสั่ง |
| D5 | nav แหล่งเดียว 7 หน้า main | `c0dec0a` · `assets/js/nav.js` |
| D6 | วัด CSS ซ้ำ — สรุปไม่คุ้ม dedupe เต็ม | `assets/css` 128 KB · ซ้ำ 4.7% |
| D7 | inline style 207 จุด → class (เหลือ 13 ค่าคำนวณสด) | `a534fcd` – `85142b1` |
| D8 | แยก data CKD + Analysis | `assets/data/ckd-data.js` · `analysis-data.js` |
| D9 | ย้าย CODE-GS เวอร์ชันเก่า 18 ไฟล์ | `3a097b6` · 1.61 MB → 277 KB |
| D10 | แก้ข้อมูลตามสลิป (QQQ 10 ก.ค. · ไม้ฟรี 8→3) | fee 10.16 → 10.35 · free 3 |
| D11 | README รู้จัก HolyShit แล้ว | พบ 15 จุดใน `MyAssets_README.html` |
| D12 | PriceSync + REALTIME ราคาสด | `PriceSync.gs` · ใช้งานใน BE 9.7.x |
| D13 | BE เก่า `AKfycbzG2N9` เลิกใช้ | ระบุใน README ว่าเลิกใช้แล้ว |
| D14 | clone ที่ 2 ถูกลบแล้ว | ไม่พบโฟลเดอร์ `GitHubDesktop\9AU-PORTFOLIO` |
| D15 | ลบ `.verify-playwright` (36.6 MB) | ลบแล้ว 2026-12-07 · 193 ไฟล์ |
| D16 | ลบชีตเก่า `MyAssets_HolyShit` | ผู้ใช้ลบแล้ว 2026-12-07 |
| D17 | สำเนาสคริปต์ OCR ขึ้น git | `9AU-PORTFOLIO/tools/ocr` 13 ไฟล์ · ไม่มีข้อมูลสลิป |
| D18 | SNAPSHOT backfill หลักทรัพย์ US 66 แถว | 2026-12-07 · TH คงเดิม · backup ก่อนแก้ |
| D19 | BE 9.7.2 deploy (action updateSnapshot) | deployment 56 · `?action=version` = 9.7.2 |
| D20 | ตัดประวัติ SNAPSHOT ก่อน ธ.ค. | 2026-12-07 · ลบ 60 แถว เหลือ 6 แถว (1–6 ธ.ค.) |
| D21 | ด่าน REJECT "รอจับคู่" | `slip_scan.py` ปฏิเสธสลิปสถานะรอจับคู่ + ทดสอบ parse ผ่าน |
| D22 | รองรับ screenshot หน้ารายการหลายแถว | ทดสอบ 86488_0.jpg: OCR 41 บรรทัด → parse 7 รายการ (FILLED 3 / CANCELLED 4) |
| D23 | ยืนยันรูปแบบไฟล์ Folder Dime | PNG · 1 ไฟล์ = 1 รายการ · FX receipt ได้ 0 rows (NO_ROWS ปลอดภัย) |
| D24 | ชีต AUDIT + auditAdd/List/Delete deploy | 9.7.4 · ทดสอบเพิ่ม/อ่าน/ลบผ่าน · slip_review เรียก auditAdd |
| D25 | แก้ราคา IVL 22.00 → 22.60 | 2026-12-07 · netTHB 2,263.79 · thaiCost +60.10 |
| D26 | P1 Net Worth รวมกระเป๋า + กรอง PENDING | 9.7.8 · netWorth 243,491.76 · wallets 696 USD |
| D27 | O18 ด่านตรวจ DEADLINE + ปฏิทินวันหยุด | 9.7.10 · ไทย 21 วัน · สหรัฐ 11+2 · ทดสอบปฏิเสธ 10/25 ธ.ค. ผ่าน |
| D28 | P3 parser Dime หน้า "รายละเอียดคำสั่ง" + DELTA slip | date/price/amount ถูก · SPCX recheck dup 1 unknown 0 · DELTA net 3,679.30 |
| D29 | P2.2 gate `slip_scan` ตาม DONE/CANCELLED/PARTIAL | DONE=FALSE → PENDING `DONE_NOT_TICKED` · CANCELLED skip · PARTIAL/OVER_FILL flag |

## 2) OPEN

| ID | งาน | รายละเอียด | ต้องยืนยัน |
|---|---|---|---|
| O11 | เพิ่มคอลัมน์ DAY_TRADE: MODE / ENTRY / EXIT / R_MULTIPLE / RULE_BREAK | อนุมัติแล้ว 2026-12-08 · ต้องทำก่อนขึ้น P1 | Session เทคนิค |
| O12 | action `dayTradeStats` (PF / win rate / expectancy / maxDD) | อนุมัติแล้ว · แยกสถิติ MODE=PAPER | Session เทคนิค |
| O13 | บรรทัดวงเงินเสี่ยงคงเหลือใน Telegram 08:45 | อนุมัติแล้ว · งานเล็ก | Session เทคนิค |
| O19 | Paper 20 ไม้ก่อนใช้เงินจริง | ทำหลัง Phase-I · แยก MODE=PAPER · ต้องมี expectancy เป็นบวกก่อนใช้เงินจริง | พี่อู |
| O20 | TELEGRAM_LOG ให้ Session อ่านข้อความที่บอทส่ง | `sendTelegram_` บันทึกทุกข้อความ + action `listTelegramLog` · ทำพร้อม P5 | Session เทคนิค |

## 3) CLOSED (ปิดด้วยการตัดสินใจ)

| ID | เรื่อง | คำตัดสิน | วันที่ |
|---|---|---|---|
| C1 | UI Upload Slip บนมือถือ | ปิดประเด็นแล้วใน Session ก่อน — ห้ามเปิดใหม่โดยไม่ถาม รายละเอียดไม่ได้บันทึกใน KB (ช่องว่างที่ต้องปิด) | 2026-12-07 |
| C2 | ไม่เพิ่มหน้าใหม่ให้ตรวจสลิป | จำนวนหน้าเยอะแล้ว ใช้ปุ่มบนหน้า Thai/US แทน | 2026-12-07 |
| C3 | ไม่ย้าย ForexDoc | File-Manager ใช้ `ForexDoc` เป็น repository | 2026-12-07 |
| C4 | inline style 13 จุดที่เหลือ | เป็น width/CSS var ที่คำนวณสด คงไว้ | 2026-12-07 |
| C5 | ไม่ทำ dedupe CSS เต็มรูปแบบ | ประหยัด 4.7% แต่เสี่ยง cascade | 2026-12-07 |
| C6 | QQQI 6.96 คือ gross | WHT 1.04 · net 5.92 · ไม่แก้ตัวเลข | 2026-12-07 |
| C7 | สัดส่วนเป้า 12/22/66 → 12/25/63 | พี่อูอนุมัติ 2026-12-08 · แก้ POLICY + JSON แล้ว | 2026-12-08 |
| C8 | ต้นทุนรอบ/ไม้ 0.337% → 0.636% · เป้ากำไร 1.5% → 3.0% | รวม slippage · RR 1:2 · อนุมัติแล้ว | 2026-12-08 |
| C9 | หุ้นไทยถือกี่วัน | นอก sleeve = 1-3 วัน · ใน sleeve = intraday ปิด 16:25 · เขียนใน POLICY แล้ว | 2026-12-08 |

## 4) DROPPED

| ID | เรื่อง | เหตุผล |
|---|---|---|
| X1 | หน้า `MyAssets_Task.html` แยกต่างหาก | ยุบรวมเข้า README แล้ว |
| X2 | merge clone ที่ 2 | โฟลเดอร์ถูกลบแล้ว |
| X3 | ส่งสรุป P1–P3 เข้า Telegram | ยังไม่เคยมี P1–P3 · คงพฤติกรรมเดิม |
| X4 | ทดสอบ dewarp ภาพเอียง | ผู้ใช้ไม่เคยถ่ายรูปสลิป |
| X5 | ทดสอบตัวเลขไทย ๐–๙ | Dime แสดงเลขอารบิกทั้งหมด |

---

## 5) ข้อเข้าใจผิดที่พบบ่อย (สำคัญ)

- ตัวเลข "OCR 229/229 = 100%" ใน `2026-12-06_Context_Summary_OCR_Engine_Validation.md`
  หมายถึง **การอ่านฟิลด์จากภาพ 17 ภาพ** ไม่ได้แปลว่า parser, ด่าน REJECT, dewarp, เลขไทย หรือ audit ผ่าน
- งานอ่านฟิลด์ (OCR) กับงานแปลงเป็นรายการ (parser) เป็นคนละชั้น: อ่านถูก but อาจสร้างรายการผิดได้ถ้าไม่มีด่าน REJECT
- การทดสอบที่มีอยู่ใช้ภาพหน้าจอแอปที่คมชัด ไม่ใช่ภาพถ่ายเอียงหรือเลขไทย

---

## 6) วิธีกันความสับสนในอนาคต

1. เปิด session ใหม่ → อ่าน `BACKLOG.md` + Handover ล่าสุด ก่อนเสนออะไร
2. งานที่จบด้วย "ตกลงกันในแชท" ต้องมีบรรทัดใน §3 ทันที (หนึ่งบรรทัดพอ)
3. Handover §3 ต้องดึงจาก OPEN เท่านั้น ห้ามคัดลอกงานที่ CLOSED/DROPPED
4. งานใหม่ต้องมี ID ใน BACKLOG ก่อนเริ่ม
5. เอกสารเก่าที่ถูกแทนที่ (`NOTES\PENDING_NOTES.md`) ต้องมี banner ชี้มาที่ไฟล์นี้
6. กฎนี้ผูกไว้ที่ `AGENTS.md` §12 และทะเบียน Memory `M-261207105644-224`

*สร้างโดย DSH · 2026-12-07*
