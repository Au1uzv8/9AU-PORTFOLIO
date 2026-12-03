# Context Summary: 9AU Portfolio Dashboard
**Date:** 2026-11-14
**Session:** MyAssets Full Bug-Fix & Feature Development

---

## 1. Project Overview

**ชื่อโปรเจค:** 9AU Portfolio Dashboard
**Technology Stack:**
- Frontend: HTML + Tailwind CSS + Firebase Realtime DB + Chart.js
- Backend: Google Apps Script (`Code.gs`) → Google Sheets
- Deployment: GitHub Pages (static files)
- DB: Google Sheets (TRADES, THAI_TRADES, CASHFLOW, ACCOUNTS, ALERTS, MARKET, REALTIME, SNAPSHOT)

**ไฟล์หลักทั้งหมด:**
| ไฟล์ | บทบาท |
|------|-------|
| `MyAssets.html` | Dashboard (PIN login, Net Worth, Risk Monitor, Charts) |
| `MyAssets_Thai.html` | หุ้นไทย (Holdings, Trade Log, Watchlist) |
| `MyAssets_US.html` | หุ้นสหรัฐ (Holdings, Trade Log, Watchlist) |
| `MyAssets_Forex.html` | ตลาดค่าเงิน|
| `MyAssets_Cashflow.html` | สภาพคล่อง & กระเป๋ากลาง |
| `Code.gs` | Apps Script v9.2.1 (Bootstrap, Trade, Cashflow API) |
| `i18n.js` | ภาษาไทย/อังกฤษ |

---

## 2. Architecture — Central Wallet System

### กระเป๋ากลาง (Wallet Keys ใน CASHFLOW Sheet)
```
sell_usd  → ซื้อ/ขายหุ้นสหรัฐ (USD)
div_usd   → ปันผล USD
sell_thb  → ซื้อ/ขายหุ้นไทย (฿)
div_thb   → ปันผล ฿
general   → ทั่วไป / Group-1 liquidity
```

### Flow อัตโนมัติ (Code.gs v9.2.1)
- **BUY US** → auto `out` จาก `sell_usd`
- **SELL US** → auto `in` เข้า `sell_usd`
- **BUY Thai** → auto `out` จาก `sell_thb`
- **SELL Thai** → auto `in` เข้า `sell_thb`

### Backward Compat (สำคัญมาก)
Code.gs เก็บ **ทั้ง** `amountUSD` และ `amount_usd` พร้อมกัน เพราะ CASHFLOW Sheet เก่าอาจมี header snake_case หรือ camelCase

### CASHFLOW Sheet Column Order (ปัจจุบัน)
`id | date | type | category | account | amountTHB | note | createdAt | wallet | ticker | amountUSD`

---

## 3. สิ่งที่แก้ไขทั้งหมดใน Session นี้

### Phase 1–4: Bug Fix (ไฟล์ที่เสียจากการ Clone)
- ลบ Cashflow content ออกจาก Dashboard
- เพิ่ม PIN overlay + Firebase auth ใน Dashboard
- เพิ่ม `openThaiTradeModal`, `exportThaiCSV`, `openThaiWatchlist`, `openThaiTargetModal` (ทั้งหมด missing)
- เพิ่ม `openUSTradeModal`, `exportUSCSV`, `openUSWatchlist`, `openUSTargetModal`
- แก้ CSV key bug: `replace('_','')` → explicit `KEY_MAP = {amount_usd:'amountUSD', amount_thb:'amountTHB'}`
- ลบ `จัดการบัญชี Group-1` button ออกจาก Dashboard → ย้ายไป Cashflow

### Phase 5: Dashboard Rebuild
- เปลี่ยน Dashboard จาก Cashflow clone → Real Dashboard (ใช้ file จาก Document 3)
- Net Worth Hero box 3 ช่อง
- Risk Monitor Panel
- Top Gainers/Losers (D-6)
- Allocation Pie Chart
- Group 1–4 summary sections
- Forex + Trend Charts
- logout = `location.reload()` (ไม่ใช่ redirect)

### Phase: Cashflow Rebuild
**Dialog ใหม่:**
- กระเป๋า: USD / ฿ / ทั่วไป (3 ตัวเลือก แทนที่ 5 wallets เดิม)
- หมวดหมู่: ปรับตามกระเป๋าที่เลือก (dynamic)
- Amount label: $ หรือ ฿ ตามกระเป๋า
- Auto-interlock ทิศทาง (dirMap)
- WALLET_MAP: UI wallet + category → backend wallet key

**Wallet Cards: 4 → 2:**
- กระเป๋า USD (div_usd + sell_usd รวม) + breakdown
- กระเป๋า ฿ (div_thb + sell_thb รวม) + breakdown
- แสดง FX rate Realtime + THB equivalent

**ปุ่ม ⇄ แลกเปลี่ยนสกุลเงิน:**
- FROM → TO (USD ⇄ ฿)
- FX rate จาก `rtData.fxRate` real-time
- คำนวณ 2 ทิศทางอัตโนมัติ
- สร้าง 2 CASHFLOW records (sequential apiCall)
- แสดง direction indicator label
- ปุ่ม "⇄ สลับทิศทาง"

**Double-click Wallet Card → Manual Adjust:**
- กดค้างที่ card → modal ปรับยอด Manual
- เลือก รับเข้า/จ่ายออก + จำนวน
- สร้าง record `category: 'ปรับยอด Manual'`

### หุ้นสหรัฐ (US) Changes
- กลุ่มหุ้น: `<input>` → `<select>` (Satellite / Dividend / Core)
- Wallet sync: **hardcode** `useWallet: 'sell_usd'` เสมอ (ไม่มี toggle)
- BUY → `<select>` กลุ่มหุ้น; SELL → read-only จาก `positions[ticker].group`
- `onUSTickerInput()`: auto-lookup กลุ่มจาก appData
- Toast notification แทน alert (success/error)
- Trade Log: BUY = blue highlight, SELL = rose highlight

### หุ้นไทย (Thai) Changes — เหมือน US concept
- กลุ่มหุ้น: `<select>` (Satellite / Dividend / Core)
- Wallet sync: hardcode `useWallet: 'sell_thb'` เสมอ
- BUY → `<select>`; SELL → read-only จาก `thaiPositions[ticker].group`
- `onThTickerInput()`: auto-lookup จาก appData.summary.thaiPositions
- Toast notification

### Dashboard Additions
- **Net Worth boxes**: เพิ่ม USD equivalent ทุก box
  - `valNwCostUSD`, `valNwPnlUSD` elements ใหม่
- **Risk Monitor Pause Mode**: `isMarketOpen()` function
  - Weekend (Sat/Sun) → pause
  - นอกเวลา: ไทย 10:00–16:30 / สหรัฐ 20:30–04:00 (Bangkok time) → pause
  - แสดงข้อความแจ้ง + เวลาทำการ

---

## 4. Code.gs v9.2.1 — สิ่งที่เปลี่ยน

### Backward Compat (Critical)
ทุก CASHFLOW record เก็บ **4 fields** พร้อมกัน:
```javascript
amountUSD:  cfUSD,
amountTHB:  cfTHB,
amount_usd: cfUSD,  // backward compat
amount_thb: cfTHB,  // backward compat
```

### Auto-sync เมื่อ Trade
- BUY/SELL US → `addCashflow_()` ใน `addTrade_()`
- BUY/SELL Thai → `addCashflow_()` ใน `addThaiTrade_()`
- รองรับ `p.useWallet` (override wallet) และ `p.syncWallet: false` (skip sync)

---

## 5. Data Field Names (สำคัญ — ห้ามสับสน)

### US Positions (sum.positions[])
```
ticker, shares, avgCost, costUSD,
currentPrice, marketUSD, diffUSD, diffPct
```
_(ไม่มี marketValueUSD หรือ unrealizedPnLTHB)_

### Thai Positions (sum.thaiPositions[])
```
ticker, shares, group, avgCost, costTHB,
currentPrice, marketTHB, diffTHB, diffPct
```

### Summary Fields
```
sum.totalGroup1THB    — G1 liquidity รวม
sum.cashTHB / bankTHB / emergencyTHB
sum.usInvestUSD / usInvestTHB
sum.usCostUSD / usPnlUSD / usPnlTHB / usPnlPct
sum.thaiMarketTHB / thaiCostTHB / thaiPnlTHB / thaiPnlPct
sum.grandTotalTHB     — G1+US+Forex+Thai (ไม่รวม Wallet)
sum.wallets.{divUSD, divTHB, sellUSD, sellTHB}
sum.fxRate
```

### Bootstrap Returns
```javascript
appData = {
  summary: { ...all above },
  trades: [...],       // US TRADES sheet
  thaiTrades: [...],   // THAI_TRADES sheet
  cashflow: [...],     // CASHFLOW sheet
  accounts: [...],     // ACCOUNTS sheet
  alerts: [...],       // ALERTS sheet
  snapshot: [...]      // SNAPSHOT sheet
}
```

---

## 6. Known Issues / Pending

| # | รายการ | สถานะ |
|---|--------|-------|
| 1 | Print PDF บน US/Thai: canvas 0-dim ใน file:// protocol | พักไว้ (ใช้งานได้บน server) |
| 2 | กระเป๋า USD แสดง $-1,000.21 (จาก transfer ทิศทางผิดครั้งแรก) | ใช้ Double-click Adjust reset ได้ทันที |
| 3 | Auto-deduct เงินสด Group-1 เมื่อซื้อหุ้น | ตามแผน: ผู้ใช้บันทึกเองผ่าน Cashflow Dialog (ทั่วไป → โอนเข้าลงทุน) |

---

## 7. UI/UX Decisions & Patterns

### Modal Pattern (ทุกหน้า)
- `openModal(id)` / `closeModal(id)` — shared utility
- Toast แทน alert: `showToast(msg, 'ok'|'err')`
- Submit button: disabled ระหว่าง API call, re-enable ใน both `.then()` และ `.catch()`

### Trade Modal Pattern (US & Thai)
- BUY: `<select>` กลุ่มหุ้น (Satellite/Dividend/Core)
- SELL: read-only div ดึงกลุ่มจาก positions อัตโนมัติ
- `useWallet` hardcode เสมอ (ไม่มี toggle)
- Info badge แสดง "BUY → หักจากกระเป๋า USD" / "SELL → นำเงินเข้า..."

### CSS Classes ที่ใช้บ่อย
```
cd = background:#161b22; border:1px solid #30363d
fn = JetBrains Mono (monospace numbers)
fb = Chakra Petch (headers)
no-print = hidden when printing
pulse-dot = animated status indicator
```

### Auth Flow (Dashboard)
1. DOMContentLoaded → `tryLocalUnlock()`
2. มี cached PIN → แสดง PIN overlay (verify local)
3. ไม่มี PIN → แสดง PIN overlay (verify server)
4. `submitPin()` → verify → `unlockApp()` → `startFirebaseListen()` + `bootstrapOnce()`
5. Session TTL = 72h, PIN TTL = 12h, Cache TTL = 5min

### Firebase Pattern
- `db.ref('realtime').once('value', ...)` + `setInterval` ทุก 5 นาที
- `rtData.fxRate` = live FX rate
- `rtData.terminals` = Forex MT5 terminal data
