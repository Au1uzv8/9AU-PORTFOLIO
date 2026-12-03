---
title: IPO_Context_Summary
date: 2026-11-23
project: 9AU Portfolio — MyAssets_IPO
version: Code.gs v9.4.0 / MyAssets_IPO.html (post-fix)
tags: [IPO, MARKET-cleanup, LightweightCharts, Fibonacci, C2-patch]
---

# IPO Context Summary — Session 2026-11-23

---

## 1. MARKET Tab Investigation

### ผลการตรวจสอบ
| จุดตรวจ | ผล |
|---|---|
| Cross-sheet formula | ไม่มี — 0 formula อ้างถึง MARKET |
| REALTIME / RSI-BAK | ใช้ `=GOOGLEFINANCE()` โดยตรง ไม่ผ่าน MARKET |
| Code.gs readTable_('MARKET') | พบ 6 จุด — ทั้งหมดเป็น write หรือ fallback read |
| HTML files | ไม่อ้างถึง MARKET tab โดยตรง |

### Root Cause
`addTicker_()` ใช้ `appendRow` เขียนราคา ณ วันที่ add ครั้งแรกเท่านั้น
ไม่มี function ใดใน Code.gs อัปเดตราคาใน MARKET ภายหลัง
→ MARKET tab เป็น **write-only stale cache** ที่ fallback reads ใช้ราคาเก่า

### Format Date Bug
Spreadsheet locale = `en_US` → `nowStr_()` แสดงผลเป็น MM/DD/YYYY
หุ้น BKK stocks มีวันที่เก่าตั้งแต่ Sep–Oct 2026 (ไม่เคย refresh)

### การตัดสินใจ
ลบ MARKET tab — รวม cleanup เข้า Code.gs v9.4.0

---

## 2. Code.gs v9.3.0 → v9.4.0

### การเปลี่ยนแปลงทั้งหมด (12 จุด)

| # | รายการ | บรรทัด |
|---|---|---|
| 1 | เพิ่ม `jsonResp_()` helper | 32 |
| 2 | IPO if-block `getIPOList` ใน doGet() | 43 |
| 3 | IPO if-block `getIPOChart` ใน doGet() | 47 |
| 4 | IPO if-block `sendIPOAlert` ใน doGet() | 54 |
| 5 | `addTicker_()` → no-op (ลบ MARKET write) | 629 |
| 6 | `deleteAlert_()` → ลบ MARKET block | 772 |
| 7 | `checkPriceAlertsCron()` → ลบ MARKET fallback | — |
| 8 | `checkHoldingAutoAlerts_()` → ลบ MARKET fallback | — |
| 9 | `checkWatchlistProximity_()` → ลบ MARKET fallback | — |
| 10 | `bootstrap_()` → `market: []` | 1107 |
| 11 | `API_computeSummary_()` → ลบ MARKET fallback | — |
| 12 | `case 'listMarket'` → return `[]` | 105 |
| + | เพิ่ม `getIPOList_()` | 1490 |
| + | เพิ่ม `getIPOChartData_()` | 1517 |
| + | เพิ่ม `sendIPOTelegramAlert_()` | 1571 |
| + | Version string → `9.4.0` (8 ตำแหน่ง) | — |

### IPO Endpoints (ไม่ผ่าน requireToken_)
Auth ถูก handle ที่ FE G-Sheet (Readonly)
```
GET ?action=getIPOList    → [{cat, ticker, ipoPrice, ipoDate}]  ← REALTIME W2:Z11
GET ?action=getIPOChart&ticker=SPCX  → OHLCV 1y จาก Yahoo Finance v8
POST action=sendIPOAlert  → Telegram alert ทุก Level
```

---

## 3. MyAssets_IPO.html — Bug Fixes

### Fix 1: Failed to fetch
**สาเหตุ:** `WEB_APP_URL = 'YOUR_WEB_APP_URL_HERE'` — placeholder ไม่ถูก replace
**วิธีแก้:** พี่อูแก้ URL เองในไฟล์

### Fix 2: Tab หุ้นพื้นฐาน หายไป
**สาเหตุ:** James ตัด tab ออกโดยไม่แจ้ง — ผิดพลาด
**วิธีแก้:** Restore `<a href="#" class="nav-link disabled">` พร้อม `.cs-badge` CSS

### Fix 3: LightweightCharts is not defined
**สาเหตุ:** cdnjs ไม่มี v4.1.3 (URL 404)
**วิธีแก้:** เปลี่ยนเป็น jsDelivr v4.2.0
```html
<!-- เดิม (404) -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/lightweight-charts/4.1.3/..."></script>

<!-- ใหม่ (verified) -->
<script src="https://cdn.jsdelivr.net/npm/lightweight-charts@4.2.0/dist/lightweight-charts.standalone.production.min.js"></script>
```

---

## 4. C2 Fibonacci Logic — IPO_Price → InitialMax

### เหตุผล
Fib base `0 → InitialMax` ไม่มีความหมาย fundamental
มาตรฐาน institutional (O'Neil / IBD) ใช้ `IPO_Price → InitialMax`
เพราะ IPO_Price = ต้นทุนฐานของ institutional investor

### Logic ใหม่
```javascript
const fibRange   = (ipoPrice > 0 && initMax > ipoPrice)
                   ? initMax - ipoPrice : initMax;
const fib50      = initMax - fibRange * P.fibMin;    // Fib 50%
const fib618     = initMax - fibRange * P.fibDeep;   // Fib 61.8%

// Edge case: price ≤ IPO_Price = complete round-trip → C2 PASS
const c2EdgeCase = ipoPrice > 0 && price <= ipoPrice;
const c2         = ipoPrice > 0 && (c2EdgeCase || price <= fib50);
```

### เปรียบเทียบผลลัพธ์ SPCX
| | 0 → Max (เดิม) | IPO → Max (ใหม่) |
|---|---|---|
| Fib 50% | 112.82 | 180.32 |
| Fib 61.8% | 86.19 | 169.62 |
| C2 ณ ราคา 127.79 | ยังไม่ผ่าน | PASS (edge case) |
| Level | WATCH | ZONE |

### Alert Levels
```
NONE → WATCH (C1) → ZONE (C1+C2) → SETUP (C1+C2+C3||C4) → TRIGGER (C1+C2+C3+C4+C5+C6)
```

---

## 5. Parameters ปัจจุบัน (const P)

```javascript
peakWin    : 40,      // แท่งแรกหลัง IPO สำหรับหา Initial Max
rsiP       : 9,       // RSI Period
rsiLB      : 10,      // RSI Lookback (C3)
rsiOS      : 30,      // RSI Oversold
rsiCF      : 35,      // RSI Confirm (ม้วนหัวกลับ)
fibMin     : 0.50,    // Fib 50%
fibDeep    : 0.618,   // Fib 61.8%
mf         : 12,      // MACD Fast
ms         : 26,      // MACD Slow
mg         : 9,       // MACD Signal
piv        : 3,       // Pivot wing
divSrc     : 'macd',  // 'macd' | 'hist'
// C6 Volume Dry-up
volSmaSht  : 5,
volSmaLng  : 30,
volDryRatio: 0.60,
volDryWin  : 15,
volExpMin  : 1.5
```

---

## 6. IPO Watchlist ณ 2026-11-23

| Ticker | IPO Price | IPO Date | Level |
|---|---|---|---|
| SPCX | $135.00 | 12 มิ.ย. 2026 | ZONE |
| ANT | $83.00 | 19 พ.ย. 2569 | NONE |
| QUICK | $5.65 | 21 ต.ค. 2569 | NONE |
| TIPAK | $1.65 | 5 ต.ค. 2569 | NONE |
| FLE | $1.10 | 1 ก.ย. 2569 | NONE |
| PHAT | $1.82 | 20 ส.ค. 2569 | NONE |
| UNIX | $1.94 | 1 เม.ย. 2569 | NONE |

---

## 7. Files ที่ส่งมอบ Session นี้

| ไฟล์ | Version | สถานะ |
|---|---|---|
| Code_v9.4.0.gs | v9.4.0 | Deploy แล้ว |
| MyAssets_IPO_fix.html | post-fix | ใช้งานได้ปกติ |
| IPO_Context_Summary_2026-11-23.md | — | ไฟล์นี้ |

---

## 8. Known Limitations

- `getIPOChartData_()` รองรับ US stocks เท่านั้น (Yahoo Finance v8)
- หุ้นไทย (BKK:xxx) ใน IPO list จะ error หาก fetch chart
- Auto-scan ทุก 15 นาที — ถ้า page ปิด Telegram alert ยังทำงานผ่าน Cron ใน Code.gs
- Fib edge case ครอบคลุมเฉพาะ `price ≤ IPO_Price`; ถ้า InitialMax < IPO_Price (ไม่เคยขึ้น) `fibRange` จะ fallback เป็น `initMax`
