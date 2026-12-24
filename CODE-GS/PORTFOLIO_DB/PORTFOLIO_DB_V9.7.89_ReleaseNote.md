# Release Note — PORTFOLIO_DB v9.7.89 (D20 Gatekeeper shadow)

- วันที่: 2026-12-24 · ต่อจาก 9.7.88
- ที่มา: พี่อูสูญเสียความมั่นใจหลัง RR EXIT SPCX 144.76 ถูกยิงซ้ำและราคาขึ้นต่อ → ต้องการ "Agent เฝ้าประตู" คัดกรองคุณภาพการแจ้งเตือน
- เลือก: โหมด Shadow 2 สัปดาห์ (ติดตรา ยังไม่บล็อก) · ขอบเขต RR EXIT/BUY + R-WEIGHT TRIM · MOAT ขั้นต่ำ 3 · Stop-Loss ไม่ถูกบล็อก

## ด่านคุณภาพ 6 ข้อ (gateKeeper_)

| ด่าน | ตรวจ | ผ่านเมื่อ |
|---|---|---|
| G1 ราคาสด | priceFreshness_ | fresh = true |
| G2 MOAT | fundMoatMap_ | moat ≥ 3 |
| G3 เทรนด์ | signalsTechMap_ | EXIT: signal ไม่ขึ้นต้น BUY · BUY: ไม่ขึ้นต้น SELL · TRIM: n/a |
| G4 ราคาเทียบเป้า | WATCHLIST TARGET_BUY/SELL | BUY: price ≤ buy · EXIT: price ≥ sell · TRIM: n/a |
| G5 ช่วง 52W | REALTIME stats52 | BUY: price ≥ low52 · EXIT: price ≤ high52 |
| G6 แผนค้างขัดแย้ง | DAY_TRADE | ไม่มีแผนค้าง ticker เดียวกันคนละวันที่plan (ไม่ void/ไม่ DONE) |

- ผลลัพธ์: PASS (ผ่านครบ) · WARN (ตกด่านปกติ) · BLOCK (ตก G5/G6)
- Shadow: ไม่บล็อกแผนจริง — เพิ่มบรรทัด `🔎 TICKER ACTION · ด่าน x/6 ⚠ ✗...` ต่อท้าย digest
- บันทึก AUDIT: `GATEKEEPER` {plan_id, ticker, action, verdict, pass, total, fails}
- ทำงานเฉพาะแผนที่สร้างใหม่ในรอบนั้น (rb.created) ไม่รวม SL (Stop-Loss)

## ไฟล์/ค่า

- เพิ่ม `gateKeeper_`, `gateKeeperEnv_` ก่อน `rbCtx_`
- dayTradeCron: คำนวณหลังสร้างแผน → `gateText` ต่อท้าย `msg + rbText + gateText`
- qBudget หักความยาว gateText

## ผลทดสอบ

| ชุด | ผล |
|---|---|
| tools/test_planner_merge.js | 121 passed · 0 failed |
| tools/test_v9764.js V9.7.89 | 37 passed · 0 failed |
| node --check | ผ่าน |

กรณีทดสอบ QQQI: EXIT 50.27 < เป้าขาย 54.95 → WARN · BUY 43.83 < 52W low 45.31 → BLOCK · แผนค้างวันก่อน → conflict BLOCK
