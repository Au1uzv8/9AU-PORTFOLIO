# Release Note — PORTFOLIO_DB v9.7.56

> วันที่: 2026-12-12 · สถานะ: deploy แล้ว และตรวจผ่านครบ
> คู่เครื่องอ่าน: `portfolio_db_v9_7_56_release.json`
> ที่มา: คำตัดสิน D1–D5 ใน `MEMORY/2026-12-12_MOAT_FIBO_DECISIONS.md`

## 1) แก้อะไร

| # | เรื่อง | ก่อน | หลัง |
|---|---|---|---|
| 1 | แหล่ง MOAT ที่ planner ใช้ | HOLYSHIT และ WATCHLIST | FUNDAMENTALS เท่านั้น |
| 2 | สถานะที่ปิดแล้ว | ถูกคำนวณทุกวันเหมือนยังถือ | ติดธง `CLOSED` และ planner มองข้าม |
| 3 | รายชื่อแถวใน FUNDAMENTALS | TRADES + THAI_TRADES (19 ตัว) | เพิ่ม WATCHLIST ที่ ACTIVE (27 ตัว) |
| 4 | MOAT ที่ยืนยันด้วยมือ | ไม่มีที่เก็บ ค่าถูกทับทุก sync | คอลัมน์ `MOAT Override` + `MOAT Source = MANUAL` คงอยู่ข้าม sync |
| 5 | จำนวนคอลัมน์ FUNDAMENTALS | 30 | 33 |

## 2) คอลัมน์ใหม่ 3 ตัว

| ลำดับ | ชื่อ | ค่า |
|---|---|---|
| 31 | MOAT Source | `AUTO` หรือ `MANUAL` |
| 32 | MOAT Override | ตัวเลข 0–5 หรือว่าง |
| 33 | Status | `ACTIVE` หรือ `CLOSED` |

กติกา Status: อยู่ใน WATCHLIST ที่ ACTIVE หรือมีสถานะ HOLDING = `ACTIVE` · นอกนั้น = `CLOSED`

## 3) ไฟล์ที่แก้

| ไฟล์ | สิ่งที่แก้ |
|---|---|
| `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.56.gs` | ไฟล์ใหม่ · `APP_VERSION = 9.7.56` · `fundMoatMap_()` · route `fundamentalsSetMoat` · planner ใช้แหล่งเดียว |
| `CODE-GS/PORTFOLIO_DB/ENGINE_Fundamental.gs` | `ENGINE_FUND_BUILD = 9.7.56` · 33 คอลัมน์ · `readWatchlistMap_()` · `moatLevelOf_()` · `setFundamentalMoat_()` · universe ใหม่ |
| `tools/test_v9756.js` | ชุดทดสอบใหม่ 42 ข้อ |

ไฟล์ `PORTFOLIO_DB_Code_V9.7.55.gs` ยังอยู่ครบ ใช้ rollback ได้

## 4) จุดที่เปลี่ยนพฤติกรรม planner

| จุด | เดิม | ใหม่ |
|---|---|---|
| `rrMap_` | MOAT จากคอลัมน์ HOLYSHIT | MOAT จาก FUNDAMENTALS · sell/rebuy ยังมาจาก HOLYSHIT |
| `rebalancePlan_` | `w.MOAT` จาก WATCHLIST | `fundMoatMap_()` · ข้ามแถว CLOSED |
| `runHsScan_` | `h.moat` จาก HOLYSHIT | `fundMoatMap_()` · ข้ามแถว CLOSED |
| `syncWatchlist_` | ไม่เคยแก้ MOAT | เขียน MOAT กลับเป็นสำเนาจาก FUNDAMENTALS |

ยังมีทางถอย: ถ้า FUNDAMENTALS ยังไม่มีแถวของ ticker นั้น planner จะใช้ `WATCHLIST.MOAT` และกำกับใน note ว่า `(wl fallback)` เพื่อไม่ให้ระบบหยุดกลางทาง

## 5) ขั้นตอน deploy

| ลำดับ | งาน | ตรวจว่าได้ |
|---|---|---|
| 1 | วาง `ENGINE_Fundamental.gs` ทับไฟล์เดิมในโปรเจกต์ Apps Script PORTFOLIO_DB | บันทึกผ่าน |
| 2 | วาง `PORTFOLIO_DB_Code_V9.7.56.gs` ทับ `Code.gs` | บันทึกผ่าน |
| 3 | Deploy → New version | `?action=version` ตอบ 9.7.56 |
| 4 | `?action=engineInfo` | `fund` = 9.7.56 |
| 5 | `?action=fundamentalsSync` | แถวเพิ่มเป็น 27 · มีคอลัมน์ Source/Override/Status |
| 6 | `?action=fundamentalsSetMoat` ด้วย payload ในหัวข้อ 6 | `written` = 12 |
| 7 | `?action=fundamentals` | 8 หุ้นไทยมี `moatSource = MANUAL` และ `status = ACTIVE` |
| 8 | `?action=fundamentalsSync` อีกรอบ | ค่า override ยังอยู่ · QQQ `status = CLOSED` |
| 9 | `?action=watchlistSync` | WATCHLIST.MOAT ตรงกับ FUNDAMENTALS |
| 10 | `?action=rebalance&market=TH` (dry-run ไม่ใส่ apply) | ไม่มีหุ้น CLOSED หลุดเข้ามา |

ขั้นที่ 8 สำคัญที่สุด — เป็นข้อพิสูจน์ว่า sync ไม่ลบค่า override

## 6) Payload สำหรับขั้นที่ 6

```json
{"items":[
 {"ticker":"BKK:ADVANC","moat":5},{"ticker":"BKK:AOT","moat":5},
 {"ticker":"BKK:CPALL","moat":4},{"ticker":"BKK:KBANK","moat":4},
 {"ticker":"BKK:PTT","moat":4},{"ticker":"BKK:GPSC","moat":4},
 {"ticker":"BKK:CPN","moat":4},{"ticker":"BKK:WHA","moat":3},
 {"ticker":"BKK:BDMS","moat":4},{"ticker":"BKK:TISCO","moat":3},
 {"ticker":"BKK:SVT","moat":2},{"ticker":"BKK:RCL","moat":2},
 {"ticker":"SPCX","moat":2},
 {"ticker":"BRK.B","moat":5},{"ticker":"SPGP","moat":4},
 {"ticker":"QQQI","moat":3},{"ticker":"TSLA","moat":4}
]}
```

12 ตัวแรก = หุ้นไทย (อนุมัติใหม่ 8 · ปิดข้อขัดแย้ง 4) · `SPCX` = เคสอ้างอิง · 4 ตัวท้าย = หุ้นสหรัฐที่สูตรมองไม่เห็น MOAT เชิงคุณภาพ

## 6.1 ผลตรวจหลัง deploy (2026-12-12)

| # | ตรวจ | ผล |
|---|---|---|
| 1 | `action=version` | 9.7.56 |
| 2 | `engineInfo.fund` | 9.7.56 |
| 3 | `fundamentalsSync` | 27 แถว · `ACTIVE 20 · CLOSED 7` |
| 4 | seed รอบแรก | 13 ตัว |
| 5 | sync ซ้ำหลัง seed | override รอด 13/13 |
| 6 | seed เพิ่มหุ้นสหรัฐ | รวมเป็น 17 ตัว · `MANUAL 17 · AUTO 10` |
| 7 | sync ซ้ำอีกรอบ | override รอด 17/17 |
| 8 | `watchlistSync` | MOAT ตรงกัน 18/18 |
| 9 | `hsScan` | สแกน 13 · ข้าม QQQ · ได้ P2 3 ตัว (SCHD · TSLA · SPGP) |
| 10 | `rebalance` ไทย | HOLD · ไม่มีหุ้น CLOSED หลุด |

ค่าที่ตรวจได้สุดท้าย: QQQ = `CLOSED` · หุ้นไทย 8 ตัว = `MANUAL` ครบ · WATCHLIST ไม่มี mismatch

## 7) ผลทดสอบ

| ชุด | ผล |
|---|---|
| `tools/test_v9756.js` | 42/42 ผ่าน |
| `node --check` ทั้ง 2 ไฟล์ | ผ่าน |
| regression ของ v9.7.53 (carry-forward, ETF guard) | 10/10 ผ่าน |

## 8) ยังไม่ทำในรอบนี้

| # | งาน | เหตุผล |
|---|---|---|
| 1 | N4 RR เป็น Fibo 38.2–61.8 + reversal + momentum | คนละก้อน · รอหลังยืนยันว่า MOAT ใหม่นิ่งแล้ว |
| 2 | N5 deploy ENGINE_Signals_Code | ต้องมีไฟล์ `ENGINE_SIGNALS_BUILD` ก่อน |
| 3 | แถว HOLYSHIT ของ SPCX | ยังค้างที่ 5.8303 หุ้น ทั้งที่ถือจริง 3.83032 |

*จัดทำโดย DSH · CODE-05 · 2026-12-12*
