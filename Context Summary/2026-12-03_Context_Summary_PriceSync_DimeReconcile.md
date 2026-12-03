# Context Summary — 2026-12-03 · PriceSync & Dime Reconciliation

> Session งานใหญ่ 1 วัน: ซ่อมหน้า Analysis → รวม HolyShit เข้า PORTFOLIO_DB → PIN gate → ราคา/Dime
> สถานะปิด session: `HEAD = origin/main = b403da8` · working tree clean · ทุกอย่าง deploy แล้ว

---

## 1. ภาพรวมสิ่งที่ทำใน session นี้ (8 งาน)

| # | งาน | ผล |
|---|---|---|
| 1 | หน้า `MyAssets_Analysis.html` ตายทั้งหน้า | แก้ SyntaxError (ขาด `)` 1 ตัว บรรทัด 2520) |
| 2 | แท็บ "หุ้น HolyShit" ไม่แสดง | แก้ class `page-tab-content` → `tab-panel` + เอา `iframe src=""` ออก |
| 3 | ปุ่ม Save ขึ้น `Script error` | merge ผิดฝั่ง (guard เช็ค URL เก่า) → แก้เป็นเช็ค placeholder |
| 4 | ข้อมูลไม่ขึ้นสด (ค้าง 20 วิ) | timeout 20s < API 23–26s → ขยาย 45s + คง callback เป็น no-op |
| 5 | ย้าย HolyShit → PORTFOLIO_DB | BE: `hsSummary/hsSavePlan/hsSendSummary` · FE: ชี้ BE ใหม่ + token |
| 6 | PIN gate แบบ inline | overlay ในหน้า (ไม่ redirect) ใช้ `portfolio_token` ร่วมกับ Dashboard 72 ชม. |
| 7 | Dialog ถูกตัดขอบจอ | ตรึง header/footer + scroll เฉพาะ body + `iframe min-height 640→420` |
| 8 | **ราคาไม่ตรงกับแอป Dime** | Firebase หยุดอัปเดตตั้งแต่ 23 พ.ย. → ซ่อม + เพิ่ม PriceSync |

---

## 2. สถาปัตยกรรมปัจจุบัน (หลัง session นี้)

### BE (Apps Script) — 2 โปรเจกต์
| BE | ใช้โดย | Auth |
|---|---|---|
| **PORTFOLIO_DB** (v9.5.1) | MyAssets, Thai, US, Cashflow, Forex, README, IPO, **HolyShit** | token (ยกเว้น `getIPOList/getIPOChart/sendIPOAlert`) |
| **MyAssets_Signals** (v3.0) | MyAssets_Analysis | ไม่มี |

> BE เก่า `AKfycbzG2N9` (HolyShit) — **ไม่มีไฟล์ใดเรียกแล้ว** รอปิดใน 1–2 สัปดาห์

### ชีต PORTFOLIO_DB
```
TASK · TRADES · THAI_TRADES · HOLYSHIT(ใหม่) · ALERTS · REALTIME
CASHFLOW · ACCOUNTS · SNAPSHOT · CONFIG · SIGNALS · FUNDAMENTALS
```
- Sheet ID: `1R4UnNH7iz4fhRXghF61kk3W8HHkU6Hn6Lxhqz4uxa1A`
- แท็บ HOLYSHIT `gid=1749919303` (17 คอลัมน์ A–Q, Q = "วันที่บันทึกแผน")

### Auth (ใช้ร่วมทุกหน้า)
```
localStorage.portfolio_token    = token (รูปแบบ "exp.sig")
localStorage.9au_sess_expiry    = เวลาหมดอายุ
TOKEN_HOURS = 72 (3 วัน) · renewToken มี grace 24 ชม.
PIN 6 หลัก → action=login (BE ตรวจ hash(pin+PIN_SALT))
```

---

## 3. ปัญหา/บทเรียนสำคัญ (อ่านก่อนทำงานต่อ)

### 3.1 Merge mis-resolution ทำบั๊กกลับมา
ไฟล์ `MyAssets_HolyShit.html` เคยถูก merge ผิดฝั่ง ทำให้ guard กลับไปเช็ค URL เก่า → Save พัง
**และในการ merge รอบถัดมา remote ก็ push บรรทัดเดิมกลับมาอีก** → ต้องใช้ "ของเรา" ตลอด
> ตรวจทุกครั้งหลัง merge: `savePlanAndNotify()` ต้องไม่มี `AKfycbzG2N9`

### 3.2 `catch` ที่กลืน error ทำให้ดูเหมือนสำเร็จ
```js
function sendTelegramText(text) {
  if (!TOKEN || !CHAT) return;    // ← เงียบ แต่ caller ได้ ok:true
}
```
บทเรียน: อย่า `return` เงียบ ๆ ในฟังก์ชันที่ผู้เรียกต้องการผล — ให้ `throw` หรือคืน `telegramError`

### 3.3 GOOGLEFINANCE กับหุ้นไทย
`GOOGLEFINANCE("BKK:BDMS")` **ใช้ไม่ได้** → คืนว่าง → ระบบ fallback ไปใช้ "ต้นทุน" เป็นราคา
ผลลัพธ์: RSI = 50, EMA = ต้นทุน, ไม่มีสัญญาณ P1–P3 เลย
> ใช้ Yahoo แทน: TH = `<ticker>.BK` · US = `<ticker>` (`.` → `-` เช่น BRK.B → BRK-B)

### 3.4 Firebase push ล้มแบบเงียบ
`pushToFirebase_()` มี `if (!url) return;` — ถ้า CONFIG ไม่มี `firebaseUrl` จะจบแบบ "Completed" แต่ไม่เขียนอะไร
ตรวจสุขภาพระบบด้วย: `GET https://au-portfolio-7d687-default-rtdb.asia-southeast1.firebasedatabase.app/realtime.json` → ดู `updatedAt`
> Firebase Rules: เขียนได้เฉพาะใต้ `/realtime` · เขียนที่ root ได้ 401

### 3.5 ตัวเลขที่ต้องแยกให้ออก
- **ราคา** ต่าง → แก้ที่ price feed
- **ต้นทุน** ต่าง → เรื่อง fee (ยังค้าง ~0.14%)
- **เวลา snapshot** ต่าง → ไม่ใช่บั๊ก (Dime 20:56 เมื่อวาน vs Web วันนี้)

---

## 4. ไฟล์ที่แตะใน session นี้

### FE (repo root)
- `MyAssets_Analysis.html` — SyntaxError, แท็บ HolyShit, `min-height: 420px`, ETF `pick()`
- `MyAssets_HolyShit.html` — ชี้ PORTFOLIO_DB, `hs*`, PIN overlay, dialog layout, ลิงก์ชีต `gid`
- `MyAssets_IPO.html` — จาก merge (เนื้อหาเท่าเดิม ต่าง line-ending)

### BE (`CODE-GS/`)
| ไฟล์ | สถานะ |
|---|---|
| `PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.5.0.gs` | baseline (archive) |
| `PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.5.1.gs` | **ใช้งาน** — hook `refreshRealtimePrices_()` ใน `pushToFirebase_` |
| `PORTFOLIO_DB/PriceSync.gs` | **ใหม่** — Yahoo → REALTIME (US/TH/52W/FX) |
| `PORTFOLIO_DB/HolyShit.gs` | `hsTechnical_()` → Yahoo, 17 คอลัมน์, Telegram via Script Properties |
| `PORTFOLIO_DB/Setup.gs` | ไม่แตะ |
| `MyAssets_Signals/Signals_Code_V3.0.gs` | baseline (rename) |
| `MyAssets_Signals/{Signals,Fundamental,Output}.gs` | ไม่แตะ |

### เอกสาร
- `D:\#DEV_BOT\DSH\AGENTS.md` — **Memory ถาวร** (version rule, End Session, context 75%)
- `Context Summary/` — จัดชื่อใหม่ตามรูปแบบ `YYYY-MM-DD_Context_Summary_<short>.md`
- `MEMORY/` — โฟลเดอร์บันทึก (persona + memory request)

---

## 5. Commits วันนี้

| Hash | เรื่อง |
|---|---|
| `730d397` | merge: รวมงาน HolyShit + ย้าย BE เข้า PORTFOLIO_DB |
| `ffd0879` | merge: รวม origin/main (แก้ conflict HolyShit/IPO) |
| `b403da8` | fix(price): ราคาไม่ตรงกับ Dime — Firebase หยุดอัปเดตตั้งแต่ 23 พ.ย. |

---

## 6. ผลตรวจสุดท้าย (เทียบ Dime 12:50)

| | Dime | Web | ต่าง |
|---|---|---|---|
| US มูลค่า | 5,870.08 | 5,870.11 | **$0.03 (0.001%)** |
| TH มูลค่า | 40,761.00 | 40,821.50 | ฿60.50 (0.15%) |
| US ต้นทุน | 5,766.46 | 5,774.32 | $7.86 (0.14%) |
| TH ต้นทุน | 40,357.99 | 40,297.99 | ฿60.00 (0.15%) |

Firebase `updatedAt` กลับมาสด · cron 5 นาทีทำงาน · `priceMap` 23 keys

---

## 7. งานค้าง (สำหรับ session ถัดไป)

| # | งาน | หมายเหตุ |
|---|---|---|
| 1 | **ต้นทุน/fee ต่าง ~0.14%** | US +$7.86 · TH +฿60 — ต้องดูว่า avgCost รวม commission+VAT ไหม |
| 2 | ปิด BE เก่า `AKfycbzG2N9` | ไม่มีใครเรียกแล้ว รอ 1–2 สัปดาห์ |
| 3 | ลบชีตเก่า `MyAssets_HolyShit` (`1dPyGG...`) | มีแท็บ TH/US/Calculator ค้าง |
| 4 | อัปเดต `MyAssets_README.html` | ยังไม่รู้จักหน้า HolyShit / แท็บ HOLYSHIT / PriceSync |
| 5 | clone ที่ 2 `D:\#DEV_BOT\GitHubDesktop\9AU-PORTFOLIO` | HEAD `0a175d6` · merge ค้าง 3 ไฟล์ · ahead 3 / behind 10 — **เสี่ยงถ้าเผลอ push** |
| 6 | `MEMORY/` ในโปรเจกต์ ซ้ำกับ `AGENTS.md` | ตัดสินใจว่าจะรวมหรือแยก |
| 7 | ปุ่ม "ส่งสรุป P1–P3" | ยังไม่เคยส่งจริง (ยังไม่มีสัญญาณ P1–P3) — กลไกพิสูจน์แล้วจาก save |
| 8 | อัปเดต SNAPSHOT ย้อนหลัง | ประวัติบางช่วงบันทึกด้วยราคาค้าง |

---

## 8. Checklist ก่อนทำงานครั้งถัดไป

- [ ] อ่าน `AGENTS.md` (version rule + End Session + context 75%)
- [ ] แก้ `Code.gs` → bump version + บันทึกเป็น `_V<version>.gs` (ห้ามลบของเก่า)
- [ ] ตรวจ `git status` — อย่าให้มีไฟล์ค้างจาก session ก่อน
- [ ] อย่าแตะ clone ที่ `GitHubDesktop`
- [ ] อย่า commit `TG+Web Apps URL.txt` (มี bot token)
- [ ] หลัง deploy Apps Script → ต้อง **New version** ทุกครั้ง
- [ ] ตรวจสุขภาพระบบ: Firebase `updatedAt` ต้องเป็นเวลาปัจจุบัน

---

*สร้างโดย DSH (lead agent) · 2026-12-03*
