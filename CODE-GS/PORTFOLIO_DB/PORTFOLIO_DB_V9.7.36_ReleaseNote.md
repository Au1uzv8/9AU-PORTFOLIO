# Release Note — PORTFOLIO_DB v9.7.36 (Watchlist Master + Rebalance 2 ทาง)

> วันที่: 2026-12-11 · ฐานจาก v9.7.35 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.36.gs`
> ที่มา: คำตัดสินพี่อู 2026-12-11 — WATCHLIST เป็น master · เงินสดรวมกระเป๋า · ต้องมีทางออกของเงินทุกครั้งที่ขาย
> คู่เครื่องอ่าน: `portfolio_db_v9_7_36_release.json`

## 1) โครงสร้างข้อมูลใหม่

| ชีต | บทบาท | ใครเขียน |
|---|---|---|
| `WATCHLIST` | master รายการเฝ้า + เป้าราคา + MOAT | มนุษย์ (ผ่านหน้าเว็บหรือชีต) |
| `ALERT_TARGETS` | ปลายทางของ engine (สร้างจาก master) | ระบบ (`watchlistSync`) |
| `REALTIME` | แคชราคา K–O (US) · Q–U (TH) แถว 2–20 | ระบบ (`ensureRealtimeRow_`) + `PriceSync.gs` |

เพิ่มที่เดียวคือ `WATCHLIST` — ระบบสร้างแถว REALTIME ให้เอง แก้ปัญหา ticker ไม่มีราคา

## 2) สิ่งที่เปลี่ยน

| # | เรื่อง | รายละเอียด |
|---|---|---|
| 1 | `WATCHLIST` + sync | 10 คอลัมน์ · `watchlistSync` ทางเดียว · ลบเฉพาะ type WATCHLIST |
| 2 | คืน `addTicker_` | `ensureRealtimeRow_` เติมช่องว่าง L (US) / R (TH) · เต็ม 19 แถวคืน error ชัด |
| 3 | ฟอร์มเพิ่ม Watchlist | modal ไทย/สหรัฐ มีช่องกรอก + ปุ่ม → `watchlistAdd` |
| 4 | `setTargetPrice` | แก้เป้าจากหน้าเว็บสะท้อนกลับ `WATCHLIST` |
| 5 | [FIX] เงินสดใน digest | = Group-1 + กระเป๋าชั้นใน + แสดงที่มาแยกบรรทัด |
| 6 | [FIX] `summary.watchlist` | ยึด type เป็นหลัก (เดิมหุ้นที่ถือและตั้ง WATCHLIST หลุด) |
| 7 | Rebalance 2 ทาง | `rebalancePlan_` 6 สถานะ · สร้าง PLANNED อัตโนมัติ · แจ้งเหตุผลทุกกรณี |
| 8 | RR ฝั่ง US | ใช้ sell/rebuy จาก `HOLYSHIT` + จำนวนหุ้นสด · ต้อง rebuy ต่ำกว่า sell ≥5% |
| 9 | GUARD_ALLOC | underweight เกิน 5 จุด → ไม่สร้างแผน TRIM ของตลาดนั้น (ยกเว้น SL20/SL15) |
| 10 | action ใหม่ | `watchlistList` · `watchlistAdd` · `watchlistRemove` · `watchlistImport` · `watchlistSync` · `watchlistSeedTargets` · `realtimeEnsure` · `refreshPrices` · `rebalance` |

## 3) เงื่อนไข 6 สถานะ

| สถานะ | เงื่อนไข | ผล |
|---|---|---|
| RISK_OVERRIDE | SL -20% / -15% | ขายทันที ข้ามทุกเงื่อนไข |
| GUARD_ALLOC | ตลาดขาดเป้าเกิน 5 จุด | ห้ามสร้าง TRIM ของตลาดนั้น |
| RR_PAIR (US) | ราคา ≥ HS sell · ถืออยู่ · rebuy < sell×0.95 | ขาย + ซื้อคืน (สร้าง 2 แผน) |
| REBAL_BUY | เงินสด > เป้า+5 · ตลาดขาดเป้า >5 · ราคา ≤ เป้าซื้อ | BUY ตาม lot/เศษหุ้น |
| ROTATE_SELL | ตลาดเกินเป้า >5 และเงินสด < 17% | TRIM ตัวใหญ่สุด |
| HOLD | ไม่เข้าเงื่อนไข | พิมพ์เหตุผล + ตัวใกล้สุด |

เพดาน: 3 แผน/รอบ · `SIZE_CFG_.maxPlans` · TH lot 100 · US ทศนิยม 4

## 4) ผลทดสอบ

| ชุด | ผล |
|---|---|
| v9.7.36 `tools/test_v9736.js` | 55/55 |
| v9731 · v9732 · v9733 รันกับ 9.7.36 | 35 · 15 · 19 ผ่าน |
| v9735 รันกับ 9.7.36 | 53/55 (fail 2 = version pin + ข้อความ budget คิว เปลี่ยนตาม rbText) |
| syntax | `node --check` ผ่านทั้ง .gs และ JS ฝั่ง FE |

## 5) ลำดับเปิดใช้หลัง deploy

1. `?action=watchlistImport` — ยก 12 รายการเดิมขึ้น master (ต้องทำก่อน ไม่งั้น sync จะเคลียร์)
2. ลบ 4 ตัว: `watchlistRemove` BKK:PYLON · EWY · NBIS · `deleteAlert` RKLB
3. `watchlistAdd` 8 หุ้นไทย (ADVANC · AOT · CPALL · KBANK · PTT · GPSC · CPN · WHA) พร้อม MOAT
4. `?action=refreshPrices` — เติมราคา + 52W ให้แถวใหม่
5. `?action=watchlistSeedTargets` — เป้าซื้อ = low×1.05 · เป้าขาย = high×0.95
6. `?action=watchlistSync` แล้วตรวจ `watchlistList` / `summary` / `rebalance` (dry-run)

## 6) rev2 — แก้หลัง dry-run รอบแรก (ต้อง deploy ไฟล์ล่าสุด)

| # | อาการที่เจอ | แก้ |
|---|---|---|
| 1 | รอบ US สร้างคู่ RR ให้หุ้นไทย (SVT · BDMS · TISCO · IVL) | ข้าม ticker ที่ขึ้นต้น `BKK:` — RR เฉพาะสหรัฐ |
| 2 | ถ้าโควตา 3 แผนไม่พอ อาจได้แผนขายโดยไม่มีแผนซื้อคืน | บังคับ `created + 2 ≤ max` ก่อนสร้างคู่ |
| 3 | ข้อความ blocked ไม่บอกส่วนต่าง | เพิ่ม "ขาดเป้า n จุด" |
| 4 | ไม่มีทางลบแถว REALTIME ที่ค้าง | action `realtimeClear` |
| 5 | ข้อความ "RR คิวเต็ม" ขึ้นแม้ไม่มีตัวเข้าเงื่อนไข | ย้ายด่านโควตาไปหลังการคัดกรองผู้สมัคร |

## 6.1 rev3 — ข้อมูลตั้งต้นที่รันจริงแล้ว

| รายการ | ผล |
|---|---|
| WATCHLIST | 18 รายการ (10 เดิม + 8 หุ้นไทย) |
| REALTIME | ปลด `BKK:DELTA` (ขายแล้ว) แล้วเพิ่ม `BKK:WHA` ได้ |
| ราคาที่ดึงได้ | ADVANC 330 · AOT 53 · CPALL 50.75 · KBANK 252 · PTT 38.4 · GPSC 49.3 · CPN 65.25 · WHA 4.38 |
| เป้าที่ seed | buy = 52W low × 1.05 · sell = 52W high × 0.95 |
| dry-run US | RR เฉพาะ SPCX (2 แผน) · ไม่มีหุ้นไทยหลุดเข้ามา |
| dry-run TH | HOLD — ขาดเป้า 8.99 จุด ไม่มีตัวถึงเป้าซื้อ (ใกล้สุด ADVANC ห่าง 3.38%) |
| DAY_TRADE | 5 แผนเท่าเดิม (dry-run ไม่เขียน) |

## 7) สถานะ FE (push แล้ว)

- commit `7deddd2` ขึ้น `origin/main` แล้ว
- GitHub Pages ยืนยัน: `MyAssets_Thai.html` มีช่อง `thaiWLNew` · `addThaiWatchlist` ครบ

## 8) ยังไม่ทำ

- ยังไม่ deploy — อัปโหลดไฟล์แล้วตรวจ `?action=version`
- ยังไม่ push FE (Thai/US html+js) — ต้องขออนุมัติ push GitHub Pages
- MOAT 8 หุ้นไทยเป็นค่าตั้งต้นตามคำแนะนำ ต้องให้พี่อูตรวจ
- O26 fee engine ยังค้าง
