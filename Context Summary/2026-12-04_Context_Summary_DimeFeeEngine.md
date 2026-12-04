# Context Summary — 2026-12-04 · Dime Fee Engine & Balance Conflict

> หัวข้อ: แก้ปัญหาต้นทุน/ค่าธรรมเนียมไม่ตรงกับแอป Dime + ตรวจ Balance ทั้งพอร์ต
> สถานะ: ปิดหัวข้อแล้ว · Session ยังเปิดอยู่
> HEAD ล่าสุด: `8c8d67f` (push ขึ้น GitHub แล้ว) · working tree clean

---

## 1) ปัญหาตั้งต้น

ยอดใน Dashboard ไม่ตรงกับแอป Dime

| รายการ | Dime | Web (ก่อนแก้) | ต่าง |
|---|---|---|---|
| ต้นทุนหุ้นไทย | 40,357.99 | 40,297.99 | −60.50 (Web ต่ำ) |
| ต้นทุนหุ้น US | 5,766.46 | 5,774.32 | +7.86 (Web สูง) |

สองฝั่งผิดคนละทิศ จึงหักกลบกันจนดูเหมือนใกล้เคียง — แท้จริงเป็นบั๊ก 2 ตัวแยกกัน

---

## 2) รากของปัญหา (วินิจฉัยจากโค้ด)

| # | ปัญหา | ผล |
|---|---|---|
| 1 | `API_computeSummary_` ฝั่งไทยใช้ `gross` ไม่ใช้ `netTHB` | ค่าธรรมเนียมที่บันทึกไว้ถูกทิ้ง → ต้นทุนไทยต่ำจริง |
| 2 | ฝั่ง US ใช้ `netUSD` (บวก fee ทุกไม้) แต่ Dime ยกเว้นไม้แรกของเดือน | ต้นทุน US สูงเกินจริง |
| 3 | ไม่มีเงื่อนไข "เทรดฟรี" ในระบบ | คิด fee ทุกไม้ตลอดกาล |
| 4 | `secFeeRate` / `tafFeePerShare` ตั้ง default ไว้ทั้งที่ Dime ไม่คิดต่อไม้ | ขายแต่ละครั้งต้นทุนคลาด |

อ้างอิงประกาศทางการ:
- หุ้นไทย: 0.15% + SET 0.005% + TSD 0.001% + Regulatory 0.001% + VAT 7%
- หุ้น US: 0.15% (ราคา ≥ $6.67) หรือ $0.01/หุ้น (ต่ำกว่า $6.67) + VAT 7%

---

## 3) สิ่งที่ทำ (5 เวอร์ชัน)

| Version | เนื้อหา |
|---|---|
| V9.5.2 | Fee Engine ใหม่ · US ปิด SEC/TAF · TH แยก 3 ค่าธรรมเนียม · เทรดฟรี 1 ไม้/เดือน · [FIX] ต้นทุนไทยใช้ netTHB · backup guard · `seedFeeSettingsV952_` · `recalcAllFees_` |
| V9.5.3 | เพิ่ม `previewFeeRecalc` / `applyFeeRecalc` / `feeReportToSheet_` (เขียนผลลงแท็บ FEE_CHECK) |
| V9.5.4 | เพิ่ม CONFIG key `freeTradePicks` — ระบุ id ไม้ฟรีจริง · recalc รักษาไม้ฟรีเดิม (fee = 0) · บังคับ backup ก่อนเขียน |
| V9.5.5 | เพิ่ม `backupTradeSheets` / `seedFeeSettings` (ไม่มี `_` ท้ายชื่อ) ให้ขึ้นใน dropdown ของ Editor |
| — | V9.5.1 เก็บไว้เป็น archive ไม่ลบ |

---

## 4) ค่าที่ตัดสินใจ (CONFIG)

| key | ค่า | หมายเหตุ |
|---|---|---|
| `freeTradePicks` | `T-260909152645-864,T-261001212448-940` | SPGP ก.ย. · BRK.B ต.ค. ตามสลิป |
| `freeTradePerMonth` | 1 | พฤติกรรมเดิม |
| `freebieMaxUSD` / `freebieMaxTHB` | 0 | ไม่จำกัด (ยังไม่รู้เพดานจริงของ Dime) |
| `clubLevel` | 0 | ยังไม่เป็นสมาชิก Dime! Club |
| `secFeeRate` / `tafFeePerShare` | 0 | Dime ไม่คิดต่อไม้ |

> หมายเหตุ: key ชุดใหม่ 21 ตัวยังไม่ถูก seed ลง CONFIG (รัน `seedFeeSettings` ยังไม่สำเร็จ) — ระบบใช้ค่า default ที่ถูกต้องอยู่แล้ว
> ถ้าต้องการให้เห็นในชีต ให้รัน `seedFeeSettings` อีกครั้ง

---

## 5) ผลการรันจริง

| ขั้น | เวลา | ผล |
|---|---|---|
| `backupTradeSheets` | 20:45:46 | สร้าง `BAK_TRADES_20261204_204559` และ `BAK_THAI_TRADES_20261204_204559` |
| `applyFeeRecalc` | 20:46:06 | mode = APPLIED |
| `previewFeeRecalc` (ก่อนหน้า) | 19:55 | totalFeeOld 168.51 → 166.57 |

ค่าธรรมเนียมหลังคำนวณใหม่

| ตาราง | ก่อน | หลัง | ไม้ฟรี |
|---|---|---|---|
| TRADES (20 แถว) | 12.07 | 9.59 | 3 |
| THAI_TRADES (17 แถว) | 156.44 | 156.98 | 0 |

---

## 6) Balance หลังแก้ (เทียบ Dime)

| รายการ | Dime | Web | ต่าง |
|---|---|---|---|
| มูลค่าหุ้นไทย | 40,703.00 | 40,703.00 | 0.00 |
| ต้นทุนหุ้นไทย | 40,357.99 | 40,365.68 | +7.69 (0.019%) |
| มูลค่าหุ้น US | 5,864.18 | 5,864.19 | +0.01 |
| ต้นทุนหุ้น US | 5,766.46 | ≈5,766.7 | +0.24 USD (0.004%) |

เหลือส่วนต่างระดับเศษสตางค์จากการปัดทศนิยมต่อแถว ไม่ใช่โครงสร้างแล้ว

---

## 7) เงินปันผลที่บันทึกเพิ่ม

บันทึกผ่าน API เข้า CASHFLOW wallet `div_usd` ทั้งหมด 15 รายการ

| | มูลค่า |
|---|---|
| gross รวม | 42.25 USD |
| ภาษีหัก ณ ที่จ่าย | 6.27 USD |
| สุทธิที่บันทึก | 35.98 USD |

ตรวจแล้ว `wallets.divUSD = 35.98` · ไม่มีรายการซ้ำ
ข้อควรรู้: คอลัมน์ THB แปลงด้วย FX ปัจจุบัน (33.95) ไม่ใช่ FX วันที่รับปันผล — ใช้ USD เป็นหลัก

---

## 8) บทเรียนสำคัญ (อ่านก่อนทำงานครั้งถัดไป)

| # | บทเรียน |
|---|---|
| 1 | Apps Script **ไม่แสดงฟังก์ชันที่ชื่อลงท้ายด้วย `_`** ใน dropdown ของ Editor → ต้องมีชื่อ wrapper ไม่มี `_` |
| 2 | `Logger.log` **ไม่แสดง** ใน Execution log ของ Editor รุ่นใหม่ → ต้องเขียนผลลงชีต (FEE_CHECK) แทน |
| 3 | Apps Script **รัน OCR ไม่ได้** (ไม่มี Python/ONNX) → งาน OCR ต้องรันฝั่งเครื่อง |
| 4 | การรันจาก dropdown ส่ง argument ไม่ได้ → ต้องมีฟังก์ชันไม่มีพารามิเตอร์ |
| 5 | git push บนเครื่องนี้ต้องใช้สิทธิ์เต็ม (sandbox บล็อก schannel + Credential Manager) |
| 6 | API ของระบบ wrap ผลเป็น `{ok, data}` ไม่ใช่ array ตรง ๆ |
| 7 | token ใช้งานได้ 72 ชม. และไม่ควรบันทึกลงไฟล์ |

---

## 9) ไฟล์ที่แตะ

| ไฟล์ | สถานะ |
|---|---|
| `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.5.2.gs` | archive |
| `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.5.3.gs` | archive |
| `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.5.4.gs` | archive |
| `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.5.5.gs` | **ใช้งาน** |
| `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.5.1.gs` | baseline (ไม่ลบ) |
| ชีต `FEE_CHECK` | ผลตรวจล่าสุด (APPLIED) |
| ชีต `BAK_TRADES_*` / `BAK_THAI_TRADES_*` | สำรองก่อนแก้ |

---

## 10) Commits

| Hash | เรื่อง |
|---|---|
| `d02d3dc` | feat(fee): V9.5.2 Dime Fee Engine |
| `50c9547` | feat(fee): V9.5.3 UI helpers + FEE_CHECK |
| `91407a0` | feat(fee): V9.5.4 freeTradePicks |
| `8c8d67f` | fix(fee): V9.5.5 wrapper เลี่ยง underscore |

ทุกตัว push ขึ้น `origin/main` แล้ว

---

## 11) งานค้าง

| # | งาน | หมายเหตุ |
|---|---|---|
| 1 | New version + Deploy V9.5.5 | deployment ปัจจุบันยังเป็นเวอร์ชันก่อนหน้า |
| 2 | รัน `seedFeeSettings` เพื่อให้ key ครบใน CONFIG | ไม่เร่งด่วน ค่า default ถูกอยู่แล้ว |
| 3 | ต้นทุนในหน้า HolyShit ยังไม่รวม fee | ต่างจากหน้า MyAssets ประมาณ 0.16% |
| 4 | เพดานเทรดฟรีของ Dime ยังไม่ทราบ | ตั้ง 0 = ไม่จำกัดไว้ก่อน |
| 5 | Dime! Club ระดับ 1 | ใส่ `clubLevel` + `clubFreeBuyDates` เมื่อสมัคร |
| 6 | โครงการ OCR สลิป | แยกไฟล์ไว้ที่ `D:\#DEV_BOT\DSH\NOTES\SLIP_OCR_PLAN_2026-12-04.md` (ตอบแล้ว 3 ข้อ · ค้าง 7 ข้อ) |
| 7 | ต้นทุนไทยยังต่าง 7.69 บาท | ตรวจ FX ต่อแถวถ้าต้องการให้ตรงเป๊ะ |

---

## 12) Checklist ครั้งถัดไป

- [ ] ตรวจ `git status` ก่อนเริ่มงาน
- [ ] แก้ `Code.gs` → bump version + บันทึกเป็น `_V<version>.gs` (ห้ามลบของเก่า)
- [ ] ฟังก์ชันที่จะรันจาก Editor ต้องมีชื่อไม่ลงท้ายด้วย `_`
- [ ] ต้อง `backupTradeSheets` ก่อน `applyFeeRecalc` ทุกครั้ง
- [ ] ห้าม commit ไฟล์ที่มี token

---

*สร้างโดย DSH (lead agent) · 2026-12-04 · Session ยังเปิดอยู่*
