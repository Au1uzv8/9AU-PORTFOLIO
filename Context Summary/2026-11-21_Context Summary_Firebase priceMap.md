สรุป Session นี้ครับ — แบ่งเป็น 4 งานหลัก:

---

**งาน 1 — MyAssets HTML: Cross-Page Consistency Fix**

ปัญหา: Dashboard ใช้ Code.gs/Sheet prices, หน้า Thai/US ใช้ Firebase priceMap → ตัวเลขไม่ตรงกัน

สิ่งที่แก้ไข (3 ไฟล์):
- เพิ่ม `applyLivePrices(positions, priceMap, isTHB)` — copy-based, ไม่ mutate `appData`
- Dashboard: `.once()` → `.on()` (live listener), Group-4/Group-2 ใช้ Firebase priceMap เหมือนหน้าย่อย
- เพิ่มป้าย "ราคาสด Firebase • อัปเดต hh:mm:ss" ใต้การ์ดแต่ละใบ
- Fix renderD6 signature + setBar Thai + Gainers/Losers loop (strict mode bug)

---

**งาน 2 — Code.gs: priceMap Push + Market Hours Guard**

priceMap fix: แก้ `pushToFirebase_()` ให้ push ราคาจาก REALTIME sheet → Firebase เพื่อให้ HTML pages ใช้ราคาที่ถูกต้อง (US: dot→underscore, Thai: BKK: prefix as-is)

Market hours guard: เพิ่ม `isMarketOpen_(market)` — RKLB ส่ง alert ทุก 15-20 นาที 24/7 → แก้ใน 3 จุด:

| จุด | ครอบคลุม |
|---|---|
| `processPos()` | Holding SL/TP alerts (US + TH) |
| `checkPriceAlertsCron()` loop | Watchlist Buy/Sell target |
| `checkWatchlistProximity_()` | Proximity alerts |

US hours: Mon-Fri 20:00-04:00 BKK / TH hours: Mon-Fri 10:00-17:30 BKK

---

**งาน 3 — MyAssets_Cashflow.html: Set Balance Mode**

ปัญหา: ปรับยอด Modal เป็น Delta (+/-) → ผู้ใช้เลือก direction ผิด ยอดยิ่งเพี้ยน

เพิ่ม mode toggle "ตั้งยอดตรง (Set)": กรอกยอดเป้าหมาย → ระบบแสดง preview และ auto-fill direction + amount → กด บันทึก ทันที

---

**งาน 4 — Version Tracking Protocol (บันทึกลง Memory)**

- MyAssets_README.html แท็บ "รายการแก้ไข" = แหล่ง version log ของ FE และ BE
- Version ล่าสุด: FE v8.4.3 / BE v9.3.0 (21/11/2026)
- Protocol: ก่อนแก้ไขทุกครั้ง → ตรวจ version จากแท็บนี้ก่อน → ระบุใน comment ของ code

---

**ไฟล์ที่ส่งออกในSession นี้:**

| ไฟล์ | งาน |
|---|---|
| MyAssets_Thai.html | applyLivePrices, price label |
| MyAssets_US.html | applyLivePrices, price label |
| MyAssets.html | live listener, applyLivePrices, renderD6 fix |
| Code.gs | priceMap push + market hours guard |
| MyAssets_Cashflow.html | Set Balance mode |