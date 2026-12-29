# Context Summary — บทเรียนระบบแจ้งเตือน (Alert) และการกู้ความเชื่อมั่น

> วันที่: 2026-12-29 · โดย: CODE-06 · ประเภท: บทเรียนระหว่างทาง (checkpoint lesson)
> ขอบเขต: Telegram alerts · Day Trade plans · Gatekeeper · R-WEIGHT · IPO BUY · outcome tracking
> สถานะระบบ: Code.gs 9.8.0 (deploy ack 2026-12-29 23:00) · deploy gate: NO DEPLOY NEEDED

---

## 1) ทำไมต้องเขียนเอกสารนี้

ช่วง 22–29 ธ.ค. 2569 มีการแก้ระบบแจ้งเตือน/แผนต่อเนื่องกันกว่า 20 เวอร์ชัน (9.7.76 → 9.8.0) แต่ละครั้งมีเงื่อนไขซ้อนหลายชั้น (digest, queue, gatekeeper, R-WEIGHT, Stop-Loss, IPO, outcome) และมีการตัดสินใจของเจ้าของระบบแทรกอยู่หลายจุด เอกสารนี้ย่อยองการเรียนรู้ไว้เพื่อกัน loss context และเป็นจุดอ้างอิงก่อนแก้ครั้งถัดไป

---

## 2) ลำดับเหตุการณ์และเวอร์ชัน (22–29 ธ.ค.)

| เวอร์ชัน | เรื่อง | ผลที่จำต้องรู้ |
|---|---|---|
| 9.7.76–77 | สัญญาณชีพ (heartbeat) | ตรวจ ROUND_SENT · trigger 09:15 / 20:45 · force:true สำหรับทดสอบ |
| 9.7.78 | ด่านราคาเก่า | PRICE_SYNC_MS จาก PriceSync · เก่า >15 นาที = หยุดรอบ + แจ้ง Telegram |
| 9.7.79 | กันแผนซ้ำ | กุญแจ TICKER|ACTION|DATE · addDayTrade_ ปฏิเสธแผนซ้ำ |
| 9.7.80–81 | Lean digest (แบบ B) | digest สั้น · ตัด "ไม่ทำ" · ต่อด้วยคำว่า "แผนค้าง" |
| 9.7.82 | Dashboard P/L | nwPnl = nw − walletsTHB − totalCostNw (หักเงินในกระเป๋า) · README health เหลือ 4 บรรทัด · FE_VERSION/FE_DATE |
| 9.7.83–84 | POSTPONE flag | ค่าใหม่ใน PARTIAL/IGNORE · IS_VOID รวม POSTPONE · หน้า Day Trade เลือกได้ |
| 9.7.85–86 | สลิปคือความจริง (feeOverride) | updateThaiTrade_ รับ feeOverride · ค่า feeRule ขึ้นต้น `slip` ติดถาวร (ไม่ถูกคำนวณทับ) |
| 9.7.87 | WATCHLIST เป้าซื้อว่าง | กู้เป้าจาก ALERT_TARGETS/52W · syncWatchlist_ ไม่ทับเป้าด้วย 0 · เตือน WATCHLIST_NO_TARGETS |
| 9.7.88 | watchlistAdd_ เขียนทับเป้า | เพิ่ม ticker ซ้ำต้อง merge เฉพาะฟิลด์ที่ส่ง · toast "มีอยู่แล้ว" |
| 9.7.89 | Gatekeeper (shadow) | 6 ด่าน G1–G6 · ประทับใน digest + AUDIT GATEKEEPER · ยังไม่บล็อก |
| 9.7.90 | กระเป๋าเงินจริง | walletBalances_ · walletFundsWarnings_ · walletNegGuard_ · FE ปุ่ม "แลกตามส่วนขาด" |
| 9.7.91 | US Weighted Average ตั้งแต่ 1/1/2027 | US_WA_FROM_='2027-01-01' · ก่อนนั้น FIFO เดิม · หุ้นไทยไม่เปลี่ยน |
| 9.7.92–93 | ยุบ Watchlist เข้า REALTIME | (ถูก rollback) · พบ W:AA เป็นข้อมูล IPO · ย้ายไป AB:AH/AJ:AP |
| 9.7.94 | ROLLBACK D23 | กลับไปใช้ WATCHLIST เป็น master · rtWatchlistRollback_ ล้างคอลัมน์ที่เพิ่ม · คืน BKK:SAT |
| 9.7.95 | SL alert ชัดเจน + G7 + SL12 วันละครั้ง | ข้อความ "ไม่ใช่สัญญาณซื้อหรือซื้อเพิ่ม" · G7 fundamentals RISK · property SL12_DAY_date_ticker |
| 9.7.96–97 | ลด noise | R1 supersede · R2 compact queue · R3 focus digest · R4 gate 1 บรรทัด |
| 9.7.98 | กันความขัดแย้ง | ปิด IPO BUY อัตโนมัติ · gate บังคับใช้กับ IPO · ครอบแผน Alert Agent · R-WEIGHT ปล่อยกำไรวิ่ง/ตัดเฉพาะส่วนเกิน |
| 9.7.99 | planHitRate_ | hit-rate ต่อ VERDICT (snapshot ราคาปัจจุบัน vs PRICE_REF) |
| 9.8.0 | PLAN_OUTCOME (horizon) | planOutcomeUpdate_ · H5/H10 · ชีต PLAN_OUTCOME 23 แถว (apply แล้ว 29/12 23:00) |

commit สำคัญ: `b1b281c` (9.7.95) · `6651538` (9.7.96) · `6954225` (9.7.97) · `9ddf0ba` (9.7.98) · `e4411e5` (9.7.99) · `1611f8e` (9.8.0) · `9a47539` (docs 9.8.0)

---

## 3) ปัญหาที่พบ (root causes)

1. **Digest ยาวเกินโฟกัส** — แผนค้างซ้ำจากหลายวัน (QQQI 23/12 & 24/12 · JEPI TRIM ซ้อน · SPGP 28/12) + queue ข้อความดิบ 3 รายการ + gate 2 บรรทัด ⛔
2. **แผนเก่าไม่ถูกปิด** — dedupe กุญแจมีวันที่ → วันใหม่สร้างแผนใหม่ซ้ำได้ ขณะที่แผนเก่ายัง PLANNED
3. **R-WEIGHT ตัด 50% ทุกครั้งที่น้ำหนักเกิน 10%** — ราคาขึ้นยิ่งไม่หลุดเกณฑ์ → ตัดซ้ำ (SPCX 7/12 5.27 · 10/12 2 · 11/12 1.9152) · ไม่ดูเทรนด์
4. **IPO BUY ไม่มีด่านคุณภาพ** — เลือกจาก SETUP (c1+c2+(c3 หรือ c4)) · RSI 9.71 (oversold ลึก) ผ่านเพราะกรองแค่ RSI>70 · เรียง dd มากก่อน · ไม่เช็ก MOAT / fundamentals / TARGET_BUY
5. **ONSENS 24/12** — J-261224085043-922 IPO BUY 17,200 @0.63 DONE · MOAT 0 (N/A) · signal RISK: Oversold in Downtrend · targetBuy 0.45 → ซื้อสูงกว่าเป้า 40% → 29/12 ขาดทุน −15.87% → R-SL15 สร้าง EXIT 17,200 (J-261229201842-959)
6. **Gatekeeper ไม่ครอบแผน Alert Agent** — ประทับเฉพาะ rb.created (rebalancePlan_) → แผน EXIT จาก SL15 ไม่ผ่านด่าน
7. **Gatekeeper เป็น shadow** — ⛔ ขึ้นแต่ยังสร้างแผน · deploy 9.7.89 หลัง IPO plan (24/12 08:50 vs 22:02)
8. **MACD/MOAT ไม่ได้ "พัง"** — ทั้งสองไม่ถูกใช้เป็นด่าน IPO: MACD ใช้เฉพาะ c4 (higher MACD momentum) ของ IPO และ HS P1; MOAT ใช้ gate G2 / HS P1 · ไม่มีด่านบังคับใน ipoPick
9. **SL12 ยิงซ้ำในวันเดียว** — รีเซ็ตเมื่อขาดทุนน้อยกว่า −10% แล้วกลับมาตก −12.70% → ยิงอีก (09:34 SL15 · 10:39 SL12 · 14:35 SL12) ตามกติกา ไม่ใช่ bug
10. **WATCHLIST เป้าซื้อว่างทั้งตาราง** (9.7.87) — watchlistAdd_ เขียนทับค่า default 0 เมื่อ ticker ซ้ำ → rebalance ไม่มี candidate ซื้อได้เลยหลายวัน
11. **ไม่มี feedback loop** — ไม่เคยวัดว่าคำแนะนำแต่ละกฎถูก/ผิดกี่ %
12. **สลิป/กระเป๋าไม่ตรงจริง** — ขาดบันทึกคู่แลก USD 350 → THB 11,868.50 (24/12) → sell_thb ติดลบ −5,392.63

---

## 4) สิ่งที่แก้แล้ว (สรุปสั้น)

| ด้าน | แก้ |
|---|---|
| noise | R1 auto-supersede แผนเก่า → STATUS `SUPERSEDED` · R2 compactQueueLines_ · R3 digest โฟกัสแผนวันนี้ (แผนเก่าแค่จำนวน) · R4 gate 1 บรรทัด |
| SL wording | ข้อความ SL ทุกตัวระบุ "⚠ คำเตือนขาดทุน — ไม่ใช่สัญญาณซื้อหรือซื้อเพิ่ม" |
| Gatekeeper | 7 ด่าน: G1 ราคาสด · G2 MOAT≥3 · G3 เทรนด์ · G4 ราคา vs เป้า · G5 ช่วง 52W · G6 แผนค้างขัดแย้ง · G7 fundamentals signal ขึ้นต้น RISK (BUY) · ครอบทุกแผนวันนี้ (รวม Alert Agent) |
| IPO | `IPO_AUTO_BUY_ENABLED_ = false` (ปิดถาวรจนกว่าจะเปิด) · ipoPick ตรวจ gateKeeper_ (fail → ไม่สร้าง) |
| R-WEIGHT | ข้ามถ้า fundamentals signal BUY/RE-ENTRY/STRONG BUY (WEIGHT_TREND_SKIP) · ตัดเฉพาะส่วนเกินเพดาน (ไม่ตัด 50%) |
| SL12 | ยิงซ้ำไม่เกิน 1 ครั้ง/วัน ต่อ ticker (`SL12_DAY_<date>_<ticker>`) · SL15/SL20 เหมือนเดิม |
| Outcome | `planHitRate_` (snapshot) + `planOutcomeUpdate_` (PLAN_OUTCOME · H5/H10 ราคาปิด) |
| Watchlist | 9.7.87 restore เป้า · 9.7.88 merge semantics · 9.7.92–94 พยายามยุบเข้า REALTIME แล้ว **rollback ตามคำสั่งพี่อู** |
| Cash Flow | walletBalances_ · funds warning · negative wallet guard (Telegram วันละครั้ง) · ปุ่ม "แลกตามส่วนขาด" · บันทึก exchange 350 USD → 11,868.50 THB @33.91 |
| ต้นทุน US | Weighted Average ตาม Dime ตั้งแต่ 1/1/2027 (US_WA_FROM_) · ก่อนนั้น FIFO เดิม |

---

## 5) ค่าที่ตัดสินแล้ว (ห้ามแก้โดยไม่ถาม)

- POSTPONE = รับทราบและข้ามรายการ ไม่ถือเป็นงานค้าง (ไม่ต้อง DONE) · PARTIAL ต้อง DONE · IGNORE = ยกเลิก/เพิกเฉย
- สลิปคือความจริงสูงสุด — feeOverride ใช้ได้และติดถาวร (`feeRule` ขึ้นต้น slip)
- รอบ digest แบบ B: Lean + สรุป Agent 1 บรรทัด · ตัด "ไม่ทำ" · ใช้ "แผนค้าง/แผนวันนี้" ตามที่ตกลง
- **Rollback D23**: เก็บ WATCHLIST เป็น master ตามเดิม (ไม่ยุบเข้า REALTIME) — พี่อูตัดสิน 26/12
- **ปิด IPO BUY อัตโนมัติ** (`IPO_AUTO_BUY_ENABLED_ = false`) หลัง ONSENS — พี่อูอนุมัติ 29/12
- **R-WEIGHT**: ปล่อยกำไรวิ่งถ้า signal BUY/RE-ENTRY/STRONG BUY · ตัดเฉพาะส่วนเกิน
- Gatekeeper: ยัง shadow — ห้ามอ้างว่าบล็อกแล้ว (ยกเว้น IPO ที่ปิดแยก)
- Dime: ใช้ Weighted Average ตั้งแต่ 1/1/2027 เฉพาะหุ้น US และไม่ย้อนหลัง
- เงินปันผล/ภาษีเล็กน้อย 14/12, 19/12 ยังไม่บันทึก — พี่อูสั่งรอรวม Audit ครั้งเดียว
- REALTIME W:AA เป็นข้อมูล IPO — ห้ามเขียนทับ (บทเรียนจาก 9.7.92)

---

## 6) บทเรียน (Lessons Learned)

1. **กฎแยกสมอง = คำแนะนำขัดแย้ง** — IPO (bottom-fish) · SL (ราคา−ทุน) · R-WEIGHT (น้ำหนัก) ต่างคนต่างตัดสิน ไม่มี verdict กลางร่วม → ต้องมีด่านคุณภาพกลางก่อนสร้างทุกแผน
2. **"มี indicator" ไม่เท่ากับ "ใช้เป็นด่าน"** — MACD/MOAT มีในโค้ดแต่ไม่ผูกกับ IPO picker → เวลาผู้ใช้ถามให้ตอบด้วยหลักฐานว่าใช้ที่ไหน
3. **Gatekeeper ต้องบังคับใช้ + ครอบทุกเส้นทาง** — shadow ไม่หยุดคำแนะนำแย่ · rb.created ไม่ครอบแผนจาก Alert Agent
4. **ค่า default ที่เขียนทับได้ = ระเบิดเวลา** — watchlistAdd_ เขียน 0 ทับ targets/MOAT ทำให้เป้าหายทั้งตารางและไม่มีคำแนะนำซื้อหลายวัน (เจอ 22/12) · ต้อง merge เฉพาะฟิลด์ที่ส่ง
5. **กุญแจ dedupe ที่มีวันที่ ทำให้แผนเก่าค้างสะสม** — ต้อง supersede แผนเก่าเมื่อมีแผนใหม่ ticker+action เดียวกัน
6. **ข้อความยาว = ผู้ใช้ไม่โฟกัส** — เป้า 1 หน้าจอ → ~450 ตัวอักษร · เลือกแสดงเฉพาะ "แผนวันนี้" + เตือนที่ต้องแก้ + บรรทัดสรุปเดียว
7. **ความกำกวมของถ้อยคำทำลายความเชื่อมั่น** — "prepare plan / ราคาใกล้ SL Zone" อ่านเป็นคำแนะนำซื้อ · ต้องเขียน "คำเตือนขาดทุน ไม่ใช่สัญญาณซื้อ"
8. **บอกข้อจำกัดของ metric เอง** — hit-rate snapshot ≠ ผลจริง · ต้องระบุ horizon & sample · ตัวเลขที่ยังไม่ครบ horizon ต้องแสดง "—" ไม่ใช่ 0%
9. **ตรวจก่อนเขียนเสมอ** — ก่อน migrate Watchlist→REALTIME ตรวจ gviz พบ W:AA เป็นข้อมูล IPO → เปลี่ยนคอลัมน์เป็น AB:AH/AJ:AP · (ภายหลัง rollback)
10. **การตัดสินเชิงสถาปัตยกรรมเป็นของผู้ใช้** — แม้จะ "ลดความซ้ำซ้อน" แต่ถ้าทำแล้วสับสน ต้อง rollback ทันทีและบันทึกบทเรียน (9.7.94)
11. **ทุกเวอร์ชันต้องมี deploy gate + Release Note + test** — หลายรอบ push ชนกับ session อื่น · ใช้ `git pull --rebase --autostash` พร้อมเก็บ งานของ session อื่นไว้
12. **ตัวเลขต้องตรงความจริงจากหลักฐาน** —ใช้สลิป Dime จริง (350 USD→11,868.50 @33.91) แทนการเดา FX · แต่อย่าลืมว่ากระเป๋าเหลือต่าง USD +13.42 / THB −185.49 จากปันผล+ภาษีที่ยังไม่บันทึก

---

## 7) สถานะตัวเลข/ผลลัพธ์ล่าสุด (29/12/2569)

| เรื่อง | ค่า |
|---|---|
| Code.gs | 9.8.0 (ack 23:00) |
| แผนค้าง (ไม่ void, ไม่ DONE) หลัง supersede | QQQI EXIT/BUY 24/12 (2) · JEPI TRIM 29/12 · SPGP EXIT/BUY 29/12 (2) = 5 |
| ONSENS | IPO BUY 17,200 @0.63 DONE · EXIT 17,200 (R-SL15, 29/12) · ราคาล่าสุด 0.57 · −9.53% |
| SPCX TRIM | 7/12 5.27 · 10/12 2 · 11/12 1.9152 IGNORE — ราคาหลังจากนั้นขึ้นต่อ |
| SL flags ONSENS | SL12 false (รีเซ็ตแล้ว) · SL15 false · WATCH_FLAG true |
| PLAN_OUTCOME | 23 แถว (apply 29/12 23:00) |
| hit@5 | P3 RISK 2/2 · ALERT 1/5 · TRIM-CAP 0/1 · RR/IPO ยังไม่ครบ horizon |
| hit@10 | P3 RISK 0/2 · ALERT 1/4 · TRIM-CAP 0/1 |
| กระเป๋า CASHFLOW | USD 924.63 (sell 888.65 + div 35.98) · THB 6,475.87 · Dime 911.21 / 6,661.36 |
| WATCHLIST | 21 แถว (TH 14 · US 7) · master ตามเดิม (rollback) |
| REALTIME | TH 19 · US 12?? (ดูล่าสุด) · คอลัมน์ AB:AH/AJ:AP ถูกล้างแล้ว (rollback) |

---

## 8) ไฟล์/action ที่เกี่ยวข้อง

| ไฟล์ | เรื่อง |
|---|---|
| `9AU-PORTFOLIO/CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.8.0.gs` | โค้ดล่าสุด |
| `PORTFOLIO_DB_V9.7.98_ReleaseNote.md` / `portfolio_db_v9_7_98_release.json` | D26 safeguards |
| `PORTFOLIO_DB_V9.7.99_ReleaseNote.md` / `portfolio_db_v9_7_99_release.json` | D27 planHitRate |
| `PORTFOLIO_DB_V9.8.0_ReleaseNote.md` / `portfolio_db_v9_8_0_release.json` | D28 PLAN_OUTCOME |
| `MEMORY/2026-12-06_CASHFLOW_DESIGN.md` (+ `.json`) | D7 Weighted Average |

Actions สำคัญ: `dayTradeExpireOld` · `planHitRate` · `planOutcomeUpdate` · `rtWatchlistRollback` · `watchlistRestoreTargets` · `rebalance` (dry) · `previewRound` · `version` · `systemLog`

---

## 9) วิธีตรวจสอบเร็ว (runbook)

```powershell
cd D:\#DEV_BOT\DSH\9AU-PORTFOLIO
python tools\deploy_gate.py check
python tools\api.py version
python tools\api.py previewRound   # ต้องเพิ่ม payload round AM/PM send false (ดู tools\api.py)
```

- `systemLog` limit 80 → ดู GATEKEEPER / ROUND_SENT / WALLET_NEGATIVE / PLANS_SUPERSEDED / WEIGHT_TREND_SKIP
- `planOutcomeUpdate` dry → `{apply:true}` → ตรวจ hit-rate hit-rate
- `planHitRate` snapshot → ตรวจทิศทางราคาปัจจุบัน

---

## 10) งานค้าง/ขั้นถัดไป

| # | เรื่อง | หมายเหตุ |
|---|---|---|
| 1 | เปิด IPO BUY อีกครั้ง | ต้องเพิ่มด่านคุณภาพ + ตัดสินเกณฑ์ (MOAT/fundamentals/target/MACD) — ปัจจุบันปิดอยู่ |
| 2 | เปลี่ยน Gatekeeper เป็น enforcing เต็มรูปแบบ | หลัง shadow ครบกำหนด (ตั้งเป้า 7/1/2570) |
| 3 | ทบทวน R-WEIGHT เพิ่มเติม / trailing stop | ทำ trend skip + excess-only แล้ว (9.7.98) |
| 4 | Outcome tracking อัตโนมัติรายวัน | ตอนนี้เรียก manual · ควรมี trigger/สรุปรายวัน |
| 5 | กระทบยอดปันผล+ภาษี 14/12, 19/12 | รอสลิป Audit ครั้งเดียว (พี่อูสั่ง) |
| 6 | ทบทวนค่า Slip/looks | — |
| 7 | ตรวจ REALTIME group ที่ถูกเขียนระหว่าง D23 | ไม่มี snapshot ค่าเดิม (บันทึกไว้) |

---

*เอกสารนี้เป็น checkpoint ระหว่างทาง — ไม่ได้ปิด session · จัดทำโดย CODE-06 · 2026-12-29*
