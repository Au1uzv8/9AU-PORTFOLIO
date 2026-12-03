# Context Summary — 9AU-PORTFOLIO MyAssets v9 Re-Design
**Date:** 2026-10-09  
**Status:** Design finalized — ready to build  
**Next Session Goal:** สร้าง 9AU_Trade_Import.html + Re-architect MyAssets ให้ตัด Google Sheets ออก

---

## 1. สรุปปัญหาของระบบ v8.x ที่นำมาสู่การ Re-Design

| ปัญหา | สาเหตุ |
|---|---|
| Dashboard หน่วง / timeout | Firebase + Google Sheets ทำงานซ้อน, Apps Script latency 1-2s ต่อ call |
| ราคาหุ้น SPCX / RCL ผิด | GOOGLEFINANCE bug + IMPORTXML ล้าช้า; API_computeSummary_() ดึงราคาจากแหล่งผิด |
| ป้อนข้อมูลซ้ำซ้อน | ซื้อ/ขายในแอป Dime แล้วต้องป้อน Web App ซ้ำด้วยมือ |
| Thai vs Web App P/L ไม่ตรง | REALTIME sheet IMPORTXML ให้ค่าล้าช้า / Dime แสดง daily change แต่ Web แสดง total P/L |

---

## 2. หัวใจหลักของ v9

> **"ทำน้อย ได้มาก"** — Minimum Manual Entry + Single Source of Truth

```
แอป Dime → Screenshot Slip → OCR → ตรวจสอบ → บันทึก LocalStorage
                                                        ↓
                                            MyAssets.html (Monitor only)
                                            + FOREX MT5 (ยังดึงจาก Sheets)
                                            + Telegram Auto-Alert (คงเดิม)
```

**การแบ่งหน้าที่:**
- **Dime App:** ทำรายการซื้อ-ขาย-รับปันผล
- **9AU_Trade_Import.html:** OCR Slip → บันทึก LocalStorage (หน้าใหม่)
- **MyAssets.html:** Monitor รวบรวมสินทรัพย์ทั้งหมด + Alert — ดึงจาก LocalStorage

---

## 3. Architecture ใหม่ — v9

### Data Storage
| ข้อมูล | แหล่งเก่า (v8) | แหล่งใหม่ (v9) |
|---|---|---|
| TRADES (US) | Google Sheets | LocalStorage |
| THAI_TRADES | Google Sheets | LocalStorage |
| CASHFLOW | Google Sheets | LocalStorage |
| ACCOUNTS / SETTINGS | Google Sheets | LocalStorage |
| FOREX MT5 | Google Sheets (IMPORTMT5) | Google Sheets (คงเดิม) |
| ราคาหุ้น Realtime | REALTIME sheet (IMPORTXML) | ดึงตรงจาก REALTIME sheet (คงเดิม) |
| ALERTS | Google Sheets | LocalStorage (ย้าย) |
| SNAPSHOT | Google Sheets | LocalStorage |

### ไฟล์ที่เปลี่ยนแปลง
| ไฟล์ | สถานะ |
|---|---|
| `9AU_Trade_Import.html` | **สร้างใหม่** — OCR Slip + Backup/Restore |
| `MyAssets.html` | **แก้ไข** — ตัด Apps Script calls ออก, ดึงจาก LocalStorage |
| `MyAssets_US.html` | **แก้ไข** — ตัด Sheets, ดึงจาก LocalStorage |
| `MyAssets_Thai.html` | **แก้ไข** — ตัด Sheets, ดึงจาก LocalStorage |
| `MyAssets_Cashflow.html` | **แก้ไข** — ตัด Sheets |
| `Code.gs` | **ลดบทบาท** — เหลือเฉพาะ FOREX MT5, REALTIME price, Telegram Alert |

---

## 4. 9AU_Trade_Import.html — Spec ละเอียด

### Flow
```
[Upload หลาย Slip พร้อมกัน]
        ↓
[OCR via Tesseract.js — browser-side]
        ↓
[Auto-classify: US Buy / US Sell / Thai Buy / Thai Sell / Dividend]
        ↓
[Review Screen — แสดงทีละ slip, แก้ไขได้]
        ↓
[Commit → LocalStorage]
```

### Field Map — US Slip (Dime)
| Field | OCR Label (ไทย) | ตัวอย่าง |
|---|---|---|
| side | ซื้อ / ขาย | ซื้อ |
| ticker | ชื่อหุ้น | QQQI |
| exchange | NASDAQ / NYSE Arca | NASDAQ |
| shares | จำนวนหุ้น | 4.2246582 |
| price | ราคาที่ได้จริง | 74.87 USD |
| gross | มูลค่าหุ้น | 3,020.08 USD |
| commission | ค่าคอมมิชชัน | 4.53 USD |
| free_trade | คูปองส่วนลด / รายการฟรีของเดือน | -4.53 USD |
| vat | ภาษีมูลค่าเพิ่ม 7% | 0.00 USD |
| sec_fee | ค่าธรรมเนียมการจัดการตลาด | -0.03 USD (ขาย) |
| taf_fee | ค่าธรรมเนียมตลาดหลักทรัพย์ | -0.02 USD (ขาย) |
| net | จำนวนเงิน (USD) / ยอดรวม | 3,020.08 USD |
| fx_rate | อัตราแลกเปลี่ยน | 33.12 THB |
| date | วันที่ส่งคำสั่ง | 30 ก.ย. 69 |

### Field Map — Thai Slip (Dime / InnovestX layout)
| Field | OCR Label | ตัวอย่าง |
|---|---|---|
| side | ซื้อ / ขาย | ซื้อ |
| ticker | ชื่อหุ้น | BDMS |
| exchange | SET | SET |
| shares | จำนวนหุ้น | 400 |
| price | ราคาที่ได้จริง | 19.00 THB |
| gross | มูลค่าหุ้น | 7,600.00 THB |
| commission | ค่าคอมมิชชัน | 11.40 THB |
| clearing_fee | ค่าธรรมเนียมอื่นๆ | 0.54 THB |
| vat | ภาษีมูลค่าเพิ่ม 7% | 0.84 THB |
| net | ยอดที่ต้องชำระ / ยอดที่ได้รับคืน | 7,612.78 THB |
| date | วันที่ส่งคำสั่ง | 7 ต.ค. 69 |

### Field Map — Dividend (Dime)
| Field | OCR Label | ตัวอย่าง |
|---|---|---|
| type | "ปันผล" | ปันผล |
| ticker | ชื่อหุ้น | JEPI |
| amount | ยอดเงิน | 4.49 USD |
| date | วันที่รับปันผล | 5 ต.ค. 69 |
| destination | → Cashflow (Re-investment pool) | — |

### Fee Logic
```
US BUY:   net = gross + commission - free_trade + VAT
US SELL:  net = gross - commission - SEC_fee - TAF_fee - VAT (ถ้า commission > 0)
Thai BUY:  net = gross + commission + clearing_fee + VAT
Thai SELL: net = gross - commission - clearing_fee - VAT (withholding 0.1% ของ gross)
Free Trade: commission line = 0, free_trade coupon offset commission ให้เป็น 0
```

### Confidence & Review Rules
- Confidence ≥ 90%: auto-fill, user ยืนยันรวดเดียว
- Confidence 70-89%: highlight สีเหลือง, user ต้องแตะยืนยัน
- Confidence < 70%: block, user ต้องพิมพ์เอง
- OCR ไม่เจอ ticker หรือ date: block ทั้ง slip

### Backup / Restore (ในหน้าเดียวกัน)
- Export JSON ทั้งหมด (TRADES + THAI_TRADES + CASHFLOW + ALERTS)
- Import JSON กู้คืน
- รองรับ Migration จากข้อมูล Google Sheets เดิม (paste JSON แล้ว import)

---

## 5. LocalStorage Schema

```json
{
  "9au_trades": [...],       // US orders
  "9au_thai_trades": [...],  // Thai orders
  "9au_cashflow": [...],     // Cash in/out + Dividends
  "9au_accounts": [...],     // Group-1 balances
  "9au_alerts": [...],       // Price alerts
  "9au_settings": {...},     // FX rate override, etc.
  "9au_snapshot": [...]      // Daily net worth history
}
```

### Trade Record Schema (US)
```json
{
  "id": "T-261007...",
  "date": "2026-10-07",
  "source": "ocr",
  "source_image": "slip_QQQI_20261007.jpg",
  "side": "BUY",
  "ticker": "QQQI",
  "exchange": "NASDAQ",
  "shares": 4.2246582,
  "price": 74.87,
  "gross": 3020.08,
  "commission": 4.53,
  "free_trade": 4.53,
  "vat": 0.00,
  "sec_fee": 0,
  "taf_fee": 0,
  "total_fee": 0.00,
  "net_usd": 3020.08,
  "fx_rate": 33.12,
  "net_thb": 100025.05
}
```

---

## 6. MyAssets.html — การเปลี่ยนแปลงหลัก

### ตัด (Remove)
- `apiCall()` function ทั้งหมด
- PIN lock overlay (ถ้า LocalStorage ไม่ต้องการ auth เพิ่ม)
- Google Sheets JSONP bootstrap

### เพิ่ม (Add)
- `loadFromLocalStorage()` แทน `loadDashboardData()`
- `computeSummary()` คำนวณ client-side จาก LocalStorage data
- ราคา realtime ยังดึงจาก REALTIME sheet ผ่าน Code.gs (FOREX only endpoint)
- Risk Monitor Panel (คงเดิม)
- Telegram Alert ยังทำงานผ่าน Code.gs (คงเดิม)

### Performance Target
| | v8 | v9 |
|---|---|---|
| Dashboard load | 1.5-3s (Apps Script) | < 0.3s (LocalStorage) |
| Refresh ราคา | manual trigger | auto ทุก 5 นาที (REALTIME) |

---

## 7. สิ่งที่คงเดิมใน Code.gs (ไม่แตะ)

- `pushToFirebase_()` + Time Trigger 5 นาที
- `readRealtime_()` → ราคาหุ้น US/Thai
- `checkPriceAlertsCron()` + `checkHoldingAutoAlerts_()` → Telegram Alert
- `readDynamicMT5_()` → FOREX MT5 data
- ALERTS sheet ยังใช้ได้ถ้ายังไม่ migrate

---

## 8. Slip Edge Cases ที่ต้อง Handle

| กรณี | การจัดการ |
|---|---|
| Free Trade (คูปองส่วนลด) | commission net = 0; บันทึก free_trade = amount |
| SPGP 99.90 THB (DCA-style) | อ่าน FX Rate จาก slip แล้วแปลงเป็น USD อัตโนมัติ |
| Thai ขาย: withholding tax 0.1% | คำนวณจาก gross อัตโนมัติ ถ้าไม่อยู่ใน slip |
| Dividend | type=dividend, บันทึกเข้า cashflow แยก |
| หลาย Slip พร้อมกัน | OCR ทีละใบ queue, แสดง progress, review ทีละใบ |
| OCR date เป็น พ.ศ. | แปลง → ค.ศ. อัตโนมัติ (2569 → 2026) |

---

## 9. Prompt สำหรับ Session ถัดไป

```
James — อ่าน Context Summary 2026-10-09_Context_Summary_9AU_MyAssets_v9_ReDesign.md นี้ครับ

วันนี้จะเริ่ม Build:
1. 9AU_Trade_Import.html — OCR Slip + Review + Commit to LocalStorage + Backup/Restore
2. ใช้ Tesseract.js (browser OCR) เหมือน CKD_Lab_Tracker.html เป็น reference architecture

ไฟล์ที่ต้องการก่อนเริ่ม:
- CKD_Lab_Tracker.html (reference สำหรับ OCR flow)
- Code.gs outputs ล่าสุด (1,208 บรรทัด — สำหรับดู schema เดิม)

กฎ: ห้ามส่ง code เป็น block ใน chat, ส่งเป็นไฟล์แนบเสมอ
```

---

## 10. Files ในโปรเจกต์ที่เกี่ยวข้อง

```
9AU-PORTFOLIO/
├── index.html                    (Dashboard hub — ไม่เปลี่ยน)
├── MyAssets.html                 (แก้ไข — ตัด Sheets)
├── MyAssets_US.html              (แก้ไข — ตัด Sheets)
├── MyAssets_Thai.html            (แก้ไข — ตัด Sheets)
├── MyAssets_Cashflow.html        (แก้ไข — ตัด Sheets)
├── MyAssets_README.html          (v8.3 — อัปเดตได้ทีหลัง)
├── 9AU_Trade_Import.html         *** สร้างใหม่ ***
├── Code.gs                       (ลดบทบาท — FOREX+Alert เท่านั้น)
└── i18n.js                       (ไม่เปลี่ยน)
```
