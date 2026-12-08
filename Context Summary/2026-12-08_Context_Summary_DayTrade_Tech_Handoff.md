# Context Summary — DAY TRADE: งานส่งต่อ Session เทคนิค

> วันที่: 2026-12-08 · ที่มา: Session DAY_TRADE (ไม่มีการแก้โค้ดใน session นี้)
> ใช้เป็นเอกสารตั้งต้นของ Session เทคนิค · คู่เครื่องอ่าน: `2026-12-08_daytrade_tech_backlog.json`
> ไฟล์บริบทที่ควรอ่านคู่กัน: `MEMORY/DAYTRADE/RUNBOOK.md` · `SCHEMA.md` · `MEMORY/BACKLOG.md`

---

## 0) สรุปส่งต่อ 6 บรรทัด

1. Net Worth บน Dashboard ไม่นับกระเป๋าชั้นใน 4 ใบ ทำให้ยอดหายทุกครั้งที่ขาย (ล่าสุดหาย 696 USD)
2. Checkbox DONE ต้องเป็นแหล่งความจริงเดียว: ไม่ติ๊ก = ยังไม่สมบูรณ์ ห้ามบันทึกไม้ และต้องเลื่อน deadline เอง
3. ต้องมีกลไกดัก "ยกเลิก/เปลี่ยนแปลง" ก่อนบันทึกไม้จริง
4. parser อ่านสลิปหน้าจอ "รายละเอียดคำสั่ง" ของ Dime ไม่ได้ (date/price = null)
5. ต้องเพิ่มคอลัมน์วัดผล 5 ตัว + action สถิติ เพื่อให้ Phase-I วัด PF/expectancy ได้
6. TradingView ติดตั้งแล้ว แต่ยังต้องสอนพี่อูตั้งค่าแบบจับมือทำ (ไม่ใช่โค้ด)

---

## 1) สถานะระบบ ณ วันส่ง

| รายการ | ค่า |
|---|---|
| BE ที่ deploy | 9.7.7 (repo: `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.7.gs`) |
| API | `https://script.google.com/macros/s/AKfycbw_P74pybIzkQ0SSa0RuO8lFgjbgDh5KSerIoL9NcNR1IVAOJ0Jyz3Vb4-khVlsEfNN/exec` |
| Token | `D:\#DEV_BOT\DSH\.secrets\portfolio_token.txt` (หมดอายุ 2027-12-04) |
| ชีตที่เกี่ยวข้อง | DAY_TRADE · TRADES · THAI_TRADES · CASHFLOW · SNAPSHOT · AUDIT |
| Trigger | `dayTradeCron` 08:45 / 20:15 |
| หน้าจอ | `MyAssets_Dashboard.html` · `MyAssets_Thai.html` · `MyAssets_US.html` · `MyAssets_Cashflow.html` |
| Version rule | bump header + เก็บไฟล์ `_V<version>.gs` ห้ามลบของเก่า (AGENTS §1) |

### ตัวเลขจริง ณ 2026-12-08 (จาก screenshot ของพี่อู)

| ก้อน | ค่า |
|---|---|
| Net Worth ที่หน้าเว็บแสดง | 219,539.55 บาท |
| กระเป๋า sell_usd | 660.02 USD |
| กระเป๋า div_usd | 35.98 USD |
| รวมกระเป๋า | 696.00 USD ≈ 23,552.64 บาท (fx 33.84) |
| Net Worth ที่ถูกต้อง (เชิงเศรษฐกิจ) | 243,092.19 บาท |

สัดส่วนที่ถูกต้อง vs ที่หน้าเว็บแสดง

| หมวด | บาท | % ถูกต้อง | หน้าเว็บแสดง |
|---|---|---|---|
| เงินสด Group-1 | 12,024.00 | 4.95 | 5.5 (ฐานผิด) |
| กระเป๋าชั้นใน | 23,552.64 | 9.69 | ไม่แสดง |
| หุ้นไทย | 40,703.00 | 16.74 | 18.5 |
| US + ETF | 166,812.55 | 68.62 | 76.0 |
| รวม | 243,092.19 | 100 | 100 |

---

## 2) P1 — Net Worth ต้องนับกระเป๋าชั้นใน 4 ใบ

### อาการ
ขาย SPCX 5 หุ้น ได้ 660.02 USD เงินเข้า `sell_usd` แต่ Net Worth ลดลง 22,415 บาทและ cash ไม่ขึ้น — เพราะ `grandTotalTHB` คำนวณจาก Group-1 + หุ้นไทย + หุ้น US เท่านั้น

### หลักฐาน
- CASHFLOW มีแถว `2026-12-07 sell_usd +$660.02 / +฿22,414.96` (rotation จาก `T-261208080222-859`)
- หน้า Cashflow แสดง "กระเป๋า USD $696.00 ≈ ฿23,552.64"
- หน้า Dashboard แสดง Net Worth 219,539.55 = 12,024 + 40,703 + 166,812.55

### สาเหตุ
`API_computeSummary_()` รวม `totalGroup1THB + thaiMarketTHB + usInvestTHB` ไม่มีเทอมของ `wallets`

### สิ่งที่ต้องทำ

| # | งาน | รายละเอียด |
|---|---|---|
| 1 | เพิ่มฟิลด์ `walletsTotalUSD`, `walletsTotalTHB` | `(sellUSD+divUSD)` และ `(sellTHB+divTHB) + USD*fx` |
| 2 | เพิ่มฟิลด์ `netWorthTHB` | `grandTotalTHB + walletsTotalTHB` |
| 3 | คง `grandTotalTHB` ไว้ | เพื่อไม่ให้หน้าอื่นพัง — แต่ห้ามใช้เป็นฐานสัดส่วนอีก |
| 4 | เปลี่ยนฐานคิด % ทุกหน้า | ใช้ `netWorthTHB` เป็นตัวหาร |
| 5 | Dashboard | การ์ด Net Worth แสดง `netWorthTHB` + บรรทัดย่อย "ในกระเป๋า ฿23,552.64 (9.7%)" |
| 6 | Donut | เพิ่มสไลซ์ "เงินรอลงทุน (Wallet)" แยกจาก "เงินสด Group-1" |

### ข้อกำหนดการตั้งชื่อ (สำคัญ — อย่าละเมิด)
- ห้ามเรียกกระเป๋าชั้นในว่า "เงินสดคงเหลือ" (AGENTS §10) — ใช้คำว่า "เงินรอลงทุน (Wallet)"
- ห้ามเอา `netWorthTHB` ไปเทียบกับยอดรวมในแอป Dime โดยตรง
- Group-1 ยังต้องแยกเป็นก้อนของตัวเอง ไม่ยุบรวมกับกระเป๋า

### เกณฑ์ผ่าน
- `netWorthTHB` = 219,539.55 + 23,552.64 = 243,092.19 (±1 บาท จาก fx)
- Donut รวม 100.0% และมี 4 สไลซ์
- หน้า Thai/US/Cashflow ใช้ฐานเดียวกัน ไม่มีตัวเลขขัดกัน

---

## 3) P2 — Checkbox = แหล่งความจริงเดียว + Deadline เลื่อนเอง

### กฎที่พี่อูอนุมัติ (ถ้อยคำเดิม)
> ให้ยึดถือ Action จากผม "Check Box" เป็นเกณฑ์ หมายความว่า "ติ๊กถูก" ซื้อ-ขาย สมบูรณ์ และไปดูสลิปต่อไป ถ้าในวันนั้นแม้มีรายการและ DEADLINE แต่หาก Check Box ว่าง แปลความอย่างเดียวว่า "ไม่สมบูรณ์" ให้เลื่อน DEADLINE ไปวันทำการถัดไปอัตโนมัติ หรือหากมีคำสั่ง "ยกเลิก" หรือ "เปลี่ยนแปลง" ให้สร้างกลไกตรวจจับก่อนบันทึก จนกว่าการซื้อ-ขายจะสมบูรณ์

### State machine ที่ต้องบังคับ

```
PLANNED ──(พี่อูติ๊ก DONE)──► DONE ──(พบสลิป+ยอดตรง)──► RECORDED
   │                                                      ▲
   ├──(เลย deadline ยังไม่ติ๊ก)──► EFFECTIVE_DEADLINE +1 วันทำการ (วนได้)
   ├──(STATUS=CANCELLED)──► CANCELLED (ห้ามจับสลิป)
   └──(พบสลิปแต่ยังไม่ติ๊ก)──► PENDING_REVIEW (เหตุผล DONE_NOT_TICKED)
```

### กติกาที่ต้องเขียนลงโค้ด

| ID | กติกา | จุดที่แก้ |
|---|---|---|
| R1 | `DONE=FALSE` → ห้ามเขียน `STATUS=RECORDED` และห้ามเพิ่มแถวใน TRADES/THAI_TRADES จากสลิป | `updateDayTrade_`, `slip_scan` gate |
| R2 | `DONE=FALSE` + เลย deadline → `EFFECTIVE_DEADLINE` = วันทำการถัดไป (คำนวณสด ไม่ทับค่า DEADLINE เดิม) | `listDayTrade_` |
| R3 | ต้องข้ามวันหยุดตลาดไทย ไม่ใช่แค่เสาร์-อาทิตย์ (ของเดิม `tradingDaysBetween_` ข้ามแค่ ส/อา) | ฟังก์ชันใหม่ `nextTradingDay_` + ตารางวันหยุด |
| R4 | `STATUS=CANCELLED` → หยุดทุก pipeline ของแถวนั้น | `slip_scan`, `dayTradeCron` |
| R5 | พบสลิปแต่ `DONE=FALSE` → เขียน TRADES ด้วย `reviewStatus=PENDING` + note `DONE_NOT_TICKED` + แจ้ง Telegram | `slip_scan` |
| R6 | `DONE=TRUE` แต่ไม่มีสลิปเกิน 24 ชม. → เตือนใน Telegram 08:45 | `dayTradeCron` |
| R7 | ยอดสลิปน้อยกว่าแผน (เช่น แผน 5.27 ขายจริง 5) → บันทึกจริงตามสลิป + `PARTIAL=TRUE` + note | `slip_scan` / manual |
| R8 | ยอดสลิปมากกว่าแผน → `OVER_FILL=TRUE` ต้องรีวิว ห้าม auto-approve | `slip_review` |
| R9 | แถวที่ `RECORDED` แล้วห้ามลบ (ใช้ประวัติ) | `deleteRow_` guard |

### หมายเหตุดีไซน์
- เลือกคำนวณ `EFFECTIVE_DEADLINE` ตอนอ่าน (read-time) ไม่เขียนทับ เพื่อไม่ให้เกิด write churn ทุกคืน
- ถ้าต้องการ audit ให้เขียน log ลงชีต AUDIT วันละครั้ง ไม่ใช่ทุกครั้งที่อ่าน

---

## 4) P3 — parser อ่านสลิปหน้าจอ "รายละเอียดคำสั่ง" ไม่ได้

### อาการ
สลิป `SELL SPCX_5_SHARE.jpg` (Dime หน้า "รายละเอียดคำสั่ง") → parse ได้ row SELL SPCX 5 หุ้น แต่ `date=null`, `price=null` → state = `unknown` ทุกครั้ง แม้บันทึก TRADES แล้ว

### หลักฐาน
`SLIP_TOOLS/last_scan.json` → `{"kind":"SELL","ticker":"SPCX","date":null,"shares":5.0,"price":null,...}`

### รูปแบบข้อความจริงในสลิป
```
ขาย SPCX        5 หุ้น
ราคาที่คุณตั้ง   ราคาที่ได้จริง
132.01 USD       132.01 USD
ยอดที่จะได้รับ  660.03 USD
ค่าคอมมิชชั่น   -0.99 USD
รายการฟรีของเดือน  0.99 USD
ภาษีมูลค่าเพิ่ม 7%  0.00 USD
ค่าธรรมเนียมตลาดหลักทรัพย์ -0.02 USD
วันที่สั่ง      7 ธ.ค. 69 - 21:35 น.
วันที่คำสั่งสำเร็จ 7 ธ.ค. 69 - 21:50 น.
```

### สิ่งที่ต้องแก้
1. `find_date` รับรูปแบบ `7 ธ.ค. 69 - 21:50 น.` (มีขีดและเวลา) — ปัจจุบันจึงได้ null
2. `find_price` รับราคาแบบสองคอลัมน์: บรรทัดที่มี `ราคาที่ได้จริง` แล้วค่าอยู่บรรทัดถัดไป หรือบรรทัดเดียวกันแบบมีช่องว่างมาก
3. `find_shares` รับ `5 หุ้น` ที่อยู่บรรทัดเดียวกับ ticker (ตอนนี้ได้ 5 ถูกแล้ว)
4. หลังแก้ ต้องได้ `date=2026-12-07`, `price=132.01` และ state = `dup` (เพราะมี T-261208080222-859 อยู่แล้ว)

### เกณฑ์ผ่าน
รัน `python SLIP_TOOLS\slip_scan.py --recheck` แล้วรายงาน: สลิป SPCX = **ซ้ำ 1** (ไม่ใช่ "ไม่ชัด 1")

### ข้อควรระวัง
คอมมิชชั่นในสลิป 0.99 ถูก offset ด้วย "รายการฟรีของเดือน" → fee สุทธิ 0 ห้ามให้ parser บวกคอมเข้าไปเป็นต้นทุนจริงโดยไม่หักส่วนลด

---

## 5) P4 — คอลัมน์วัดผล + action สถิติ (อนุมัติแล้ว 2026-12-08)

### เพิ่มคอลัมน์ DAY_TRADE (ต่อท้าย 20 คอลัมน์เดิม)

| # | คอลัมน์ | ชนิด | ความหมาย |
|---|---|---|---|
| 21 | MODE | PAPER / LIVE | แยกไม้ซ้อมกับไม้จริง |
| 22 | ENTRY | number | ราคาที่เข้าได้จริง |
| 23 | EXIT | number | ราคาที่ออกได้จริง |
| 24 | R_MULTIPLE | number | R = กำไรสุทธิ ÷ (shares × (entry − stop)) |
| 25 | RULE_BREAK | Y / N | ฝ่ากฎหรือไม่ |

### action ใหม่ `dayTradeStats`

| พารามิเตอร์ | ค่า |
|---|---|
| `{mode: "PAPER"\|"LIVE"\|"ALL", from, to}` | ช่วงวันที่ |

| ผลลัพธ์ | นิยาม |
|---|---|
| trades | จำนวนไม้ RECORDED |
| winRate | ไม้ R>0 ÷ ทั้งหมด |
| avgR | ค่าเฉลี่ย R |
| expectancy | winRate×avgWinR − (1−winRate)×avgLossR |
| profitFactor | กำไรรวม ÷ ขาดทุนรวม (เป็นเงินบาท) |
| maxDrawdownPct | จาก equity curve ของ sleeve |
| ruleBreaks | จำนวน RULE_BREAK=Y |

### เกณฑ์ผ่าน
เรียกด้วย `mode=PAPER` ตอนนี้ได้ 0 ไม้ (ยังไม่มีไม้กระดาษ) และไม่ error

---

## 6) P5 — Telegram 08:45 เพิ่มบรรทัดวงเงินเสี่ยง

ข้อความที่ต้องเพิ่มท้ายข้อความเดิม

```
วงเงินเสี่ยงวันนี้: <X> บาท (ใช้ไป <Y> · เหลือ <Z>)
```
- X = 0.75% ของ sleeve (P2) หรือ 0.5% (P1) ตาม config
- Y = ผลรวม R ที่ขาดทุนของวันนี้
- ถ้าใช้ครบ → ขึ้น "ครบแล้ว หยุดเทรดวันนี้"

---

## 7) P6 — Deadline ที่แสดงใน Telegram เพี้ยน

ของเดิมแสดง `2026-12-08 00:00:00` ควรเหลือ `2026-12-08`

---

## 8) งานสอน (ไม่ใช่โค้ด) — TradingView แบบจับมือทำ

Session เทคนิคต้องพาพี่อูทำทีละขั้น และตรวจทีละขั้น

| ขั้น | สิ่งที่ทำ | จุดตรวจ |
|---|---|---|
| 1 | เปิด TradingView Desktop (`C:\Program Files\WindowsApps\TradingView.Desktop_3.0.0.7652_x64__n534cwy3pjxzj\TradingView.exe`) | เปิดได้ ไม่เด้งอัปเดตค้าง |
| 2 | เพิ่มหุ้น SET เช่น BDMS — ต้องเลือกตลาด SET ไม่ใช่ SET50 index | ชื่อบนหัวกราฟขึ้น "SET:BDMS" |
| 3 | ตั้ง 4 ชาร์ต: D / 60 / 15 / 5 (Layout 4 ช่อง) | เห็น 4 TF พร้อมกัน |
| 4 | ใส่ VWAP (session) | เส้น VWAP เริ่มใหม่ทุกวัน |
| 5 | ใส่ EMA 9 / 21 / 50 | เห็น 3 เส้น แยกสีชัด |
| 6 | Volume + MA 20 | แท่งเทียบเส้นค่าเฉลี่ยได้ |
| 7 | บันทึก Layout ชื่อ `DT-SET-4TF` | เปิดใหม่แล้วค่าครบ |
| 8 | สร้าง Watchlist 10 ตัวตาม universe | ครบ 10 ตัว |
| 9 | ตั้ง Alert ORB: ราคาเบรก high 30 นาทีแรก | Alert เด้งจริง 1 ครั้งตอนทดสอบ |
| 10 | ทวนกับพี่อู 1 รอบ: ชี้ว่า Daily bias / 60m zone / 15m trigger / 5m confirm อยู่ตรงไหน | พี่อูชี้ถูกทั้ง 4 จุด |

หมายเหตุ SET มีพักเที่ยง 12:30-14:00 — VWAP ของ TradingView จะไม่รีเซ็ตกลางวัน ต้องบอกพี่อูว่าช่วงบ่ายเส้น VWAP อาจเพี้ยน ให้ยึด EMA/VWAP ร่วมกัน

---

## 9) ลำดับทำงานที่แนะนำ

| ลำดับ | งาน | เหตุผล | ขนาด |
|---|---|---|---|
| 1 | P1 Net Worth + กระเป๋า | พี่อูเห็นตัวเลขผิดทุกวัน ถ้าไม่แก้จะตัดสินใจบนข้อมูลผิด | M |
| 2 | P2 Checkbox gate + deadline roll | กันบันทึกไม้ผีและ deadline ค้าง | M |
| 3 | P3 parser สลิป | ลดงานมือทุกครั้งที่ขาย | S |
| 4 | P4 คอลัมน์ + dayTradeStats | จำเป็นก่อนเริ่ม P0 paper | M |
| 5 | P5 + P6 Telegram | งานเล็ก ปิดทีหลังได้ | S |

รวมประมาณ 2-3 session เทคนิค · P1 กับ P2 ควรแยก deploy คนละรอบ

---

## 10) Test cases ที่ต้องผ่านก่อน deploy

| # | สถานการณ์ | ผลที่คาด |
|---|---|---|
| T1 | เรียก `summary` | มี `netWorthTHB` = 243,092 ±1 และ `walletsTotalTHB` = 23,552.64 |
| T2 | หน้า Dashboard | Donut 4 สไลซ์ รวม 100% · การ์ดแสดง "ในกระเป๋า" |
| T3 | แถว DONE=FALSE เลย deadline 1 วัน | `EFFECTIVE_DEADLINE` เลื่อน 1 วันทำการ และ Telegram แสดงวันใหม่ |
| T4 | แถว DONE=FALSE + วางสลิปใหม่ | เกิด TRADES `PENDING` note `DONE_NOT_TICKED` · ไม่เป็น RECORDED |
| T5 | ติ๊ก DONE แล้วรันสลิปซ้ำ | เปลี่ยนเป็น RECORDED ปกติ |
| T6 | แถว CANCELLED + มีสลิปค้าง | ไม่เกิดรายการใหม่ |
| T7 | `--recheck` สลิป SPCX | ได้ "ซ้ำ 1" ไม่ใช่ "ไม่ชัด 1" |
| T8 | `dayTradeStats mode=ALL` | คืน 1 ไม้ (SPCX) · R คำนวณได้ |
| T9 | วันหยุด 10 ธ.ค. | deadline ไม่เลื่อนไปวันหยุด |

---

## 11) ข้อห้ามและข้อตกลง

- ห้ามแก้ค่า `grandTotalTHB` ให้เปลี่ยนความหมายเดิม (หน้าอื่นพัง) — เพิ่มฟิลด์ใหม่แทน
- ห้ามลบแถว DAY_TRADE ที่ RECORDED หรือ TRADES ที่อนุมัติแล้ว
- ทุกการแก้ Code.gs ต้อง bump version + เก็บไฟล์ `_V<version>.gs` + `node --check`
- ห้ามใช้ PowerShell เขียนไฟล์ที่มีข้อความไทย (encoding เพี้ยน) — ใช้ editor ที่เป็น UTF-8
- ก่อน deploy: dry-run ทุก action ที่เขียนข้อมูล + ถ่าย snapshot ชีตก่อน
- ห้ามใส่ token ในไฟล์ที่ commit

---

## 12) ไฟล์อ้างอิง

| ไฟล์ | ใช้ทำอะไร |
|---|---|
| `MEMORY/DAYTRADE/SCHEMA.md` | โครง 20 คอลัมน์เดิม + การจับคู่สลิป |
| `MEMORY/DAYTRADE/RUNBOOK.md` | ขั้นตอนทำงาน/deploy/trigger |
| `MEMORY/DAYTRADE/2026-12-08_Action_Plan_Hybrid.md` | แผนผสม + อัตราส่วน + เกต |
| `MEMORY/BACKLOG.md` | O11-O15 คือรายการที่อนุมัติแล้ว |
| `SLIP_TOOLS/slip_scan.py` | parser + apply pipeline |
| `SLIP_TOOLS/slip_review.py` | approve/reject + สร้าง rotation |
| `POLICY/POLICY_Portfolio_2026-12-05.md` | เป้าหมาย 12/25/63 (อนุมัติ 2026-12-08) |

---

## 13) คำตัดสิน 8 ข้อ (2026-12-08) — ใช้แทนข้อความที่ขัดกันในเอกสารนี้

| # | เรื่อง | คำตัดสิน |
|---|---|---|
| 1 | DONE=FALSE แต่มีสลิป | เขียน TRADES เป็น PENDING + `DONE_NOT_TICKED` (ไม่บล็อก) **แต่ต้องกรอง PENDING ออกจาก summary/positions/สถิติพร้อมกัน** · R1 แก้ความหมายเป็น "ห้าม RECORDED" ไม่ใช่ "ห้ามเขียน TRADES" |
| 2 | กฎถือหุ้นไทย | นอก sleeve = 1-3 วัน · ใน sleeve = intraday 16:25 (เขียน POLICY แล้ว) |
| 3 | ไฟล์วันหยุด | ใช้ไฟล์ `POLICY/*_market_holidays_*.json` เป็นแหล่งเดียว ต้องมี `verified` + `source` · `verified=false` ให้ fallback ข้าม ส/อา |
| 4 | ฐาน sleeve | 25% ของ `netWorthTHB` · เสี่ยง 0.5% (P1) / 0.75% (P2) · วงเงินเสี่ยงวัน = 2% ของ sleeve |
| 5 | maxDD | จากกำไร/ขาดทุนสะสมของไม้ RECORDED (บาท) ใช้ได้เพราะ sleeve ปิดทุกวัน |
| 6 | SNAPSHOT | เพิ่มคอลัมน์ `netWorthTHB` ห้ามเขียนทับ `grandTotalTHB` |
| 7 | ค่าคอม | engine คำนวณ · สลิปตรวจ · คูปองบันทึก `couponUSD`/`feeWaived` |
| 8 | ลำดับ | P1 → P6 (snapshot) → P2 → P3/P4/P5 |

### เพิ่มงานใหม่: ด่านตรวจ DEADLINE (O18)

ก่อนรับแผนซื้อ-ขาย ต้องตรวจว่า DEADLINE เป็นวันทำการจริงของตลาดนั้น (ไทย + สหรัฐ)

| องค์ประกอบ | รายละเอียด |
|---|---|
| ไฟล์ | `POLICY/thai_market_holidays_2026_2027.json` · `POLICY/us_market_holidays_2026_2027.json` |
| ฟิลด์ | `date`, `name`, `market`, `verified`, `source` |
| จุดตรวจ | `addDayTrade` (ขาเข้า) และ `EFFECTIVE_DEADLINE` (ขาเลื่อน) |
| ถ้าไม่ผ่าน | ปฏิเสธแผน + คืนข้อความ "DEADLINE ตรงวันหยุด <ชื่อ> · ควรเป็น <วันทำการถัดไป>" |
| ถ้า `verified=false` | เตือนแต่ยอมรับ และแสดงหมายเหตุใน Telegram |
| เกณฑ์ผ่าน | สร้างแผนที่ DEADLINE=2026-12-10 (วันรัฐธรรมนูญ) ต้องถูกปฏิเสธ |

---

*สรุปโดย DSH · 2026-12-08 · Session DAY_TRADE ไม่ได้แก้โค้ดใด ๆ*
