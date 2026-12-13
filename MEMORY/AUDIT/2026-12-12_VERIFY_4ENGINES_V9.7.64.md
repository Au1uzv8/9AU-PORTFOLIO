# VERIFY — 4 Engine บน 9.7.64 (ระยะ B1)

> วันที่: 2026-12-12 19:50 · Session CODE-06 · scope code
> ขอบเขต: ตรวจซ้ำทุก logic หลังงานแก้ 9.7.56–9.7.64 เพื่อใช้เป็นแผนแม่บทตัดสินใจเทรด
> หลักฐาน: โค้ดจริงในเครื่อง · API จริง · ค่าจริงบนชีต (อ่านด้วย token)
> เอกสารคู่เครื่อง: `verify_4engines_v9764.json`

## 0) ค่าที่วัดได้ตอนตรวจ

| รายการ | ค่า | ที่มา |
|---|---|---|
| version | 9.7.64 | `action=version` 19:43 |
| engineInfo | fund 9.7.56 · signals 9.7.56 | `action=engineInfo` |
| ipoRule | fibMin 40 · fibDeep 61.8 · peakWin 40 · rsiP 9 · rsiOS 30 · rsiCF 35 · rsiLB 10 · pivot 3 | `action=ipoRule` |
| ipoState | 24 ตัว · ZONE 5 · WATCH 9 · NONE 10 · สแกน 19:40:47 | `action=ipoState` |
| deploy gate | ไม่มี version ค้าง | `tools/deploy_gate.py status` |

## 1) Engine 1 — เทคนิค (ENGINE_Signals.gs + ENGINE_Output.gs)

| ข้อ | กติกาจริงในโค้ด | ตรวจ |
|---|---|---|
| ข้อมูล | ตัดแท่งที่ยังไม่ปิด (`dropInProgressBar_`) · ต้องมีแท่ง ≥ 37 | ถูก |
| EMA | seed ด้วย SMA ของ period แรก · k = 2/(n+1) | ถูก |
| RSI | Wilder 14 | ถูก |
| MACD | EMA12 − EMA26 · signal EMA9 · hist = line − signal | ถูก |
| BB | SMA20 ± 2×SD population | ถูก |
| ATR | Wilder 14 รวม gap | ถูก |
| Confluence 5 ข้อ | Trend (close>EMA50 · EMA20>EMA50 · EMA50>EMA200 ถ้ามี) · RSI 50–<70 · hist>0 และ hist>แท่งก่อน · close≥BB mid · vol ≥1.0×SMA20 | ตรง |
| ลำดับตัดสิน | Death cross → SELL · score5 → BUY_CONFIRMED · score4+trend → BUY_PENDING · SetupA → SETUP_A_V2 · RSI≥70 → OVERBOUGHT_TRAIL · RSI≤35 เหนือ EMA200 → OVERSOLD_WATCH · ใต้ EMA200 → OVERSOLD_DOWNTREND · ใต้ EMA200+hist>0 ขึ้น → REVERSAL_WATCH · เหนือ EMA50+hist<0 → MOMENTUM_FADING | ตรง |
| SL/TP | SL = ราคา − 1.5×ATR · TP = ราคา + 2R | ตรง |
| Cooldown | 5 วันต่อ ticker+code | ตรง |

### 1.1 ค่าที่ส่งอัตโนมัติ (Auto)

| เส้นทาง | สิ่งที่เกิด |
|---|---|
| FE กด "สั่งสแกน & อัปเดตชีต" | เรียก BE `action=refresh` → BE คำนวณและเขียนแท็บ `SIGNALS` เอง (FE ไม่ได้เป็นผู้คำนวณ) |
| FE อ่านผล | gviz แท็บ SIGNALS หรือ `action=summary` · ถ้าอ่านไม่ได้จึงใช้ `buildOfflineFallback()` (สูตรประมาณ ไม่ใช่ค่าจริง) |
| planner | อ่านแท็บ SIGNALS ผ่าน `signalsTechMap_()` เป็นเงื่อนไขเสริม (9.7.58) |

### 1.2 ข้อสังเกตที่ต้องรู้ก่อนใช้ตัดสิน

| # | เรื่อง | ผลต่อการตัดสิน |
|---|---|---|
| T1 | `BUY_PENDING` (4/5) ถูกตั้ง priority = P1 ไม่ใช่ P2 (ทั้ง FE และ BE) | ตัว 4/5 ถูกจัดชั้นเท่า 5/5 ใน planner sort · เอกสาร AUDIT ฉบับ 12-11 เขียน P2 จึงไม่ตรงโค้ดปัจจุบัน |
| T2 | Vol ratio หารด้วย SMA20 ที่รวมแท่งปัจจุบัน | ค่าถูกบีบเมื่อ volume ผิดปกติ |
| T3 | EMA200 ต้องมี 200 แท่ง แต่เริ่มตัดสินที่ 37 แท่ง | ช่วง 37–199 แท่ง Trend ไม่ตรวจ EMA200 |
| T4 | RSI ขอบ 70 อยู่สองฝั่งเงื่อนไข (`<70` ใน score · `>=70` เป็น overbought) | ราคาที่ RSI = 70.00 พอดีจะตกไป overbought |

## 2) Engine 2 — พื้นฐาน/MOAT (ENGINE_Fundamental.gs 9.7.56)

| ประเภท | 5 เงื่อนไข | ระดับ |
|---|---|---|
| หุ้น | EPS>0 · 0<P/E≤25 · 0<Beta<1.0 · 0<P/B≤3 · DivYield≥1% | 4–5 Wide · 3 Narrow · 2 Mixed · ≤1 Weak |
| ETF | 1Y>0 · 1Y>Category · 3Y>0 · 3Y>Category · 3Y>5% | เหมือนกัน |

| ข้อ | สถานะ |
|---|---|
| แหล่งจริง | แท็บ `FUNDAMENTALS` ที่เดียว · planner อ่านผ่าน `fundMoatMap_()` |
| Override มือ | `action=fundamentalsSetMoat` · MOAT Source = MANUAL · 17 ตัว |
| CLOSED | 7 แถว · planner และหน้าเว็บกรองออก (9.7.61) |
| กันค่าเสื่อม | ห้ามลด MOAT เป็น 0 เมื่อดึงข้อมูลไม่ได้ (9.7.55) · carry-forward (9.7.52) |
| ข้อจำกัด | ETF ใช้ผลตอบแทนเทียบคู่แข่ง เรียกว่า MOAT ไม่ตรงความหมาย · หุ้นไทย Beta ว่างทำให้เพดาน 4/5 |

## 3) Engine 3 — IPO (PORTFOLIO_DB 9.7.62–64)

| เงื่อนไข | กติกาในโค้ด |
|---|---|
| F3 | ยอดอ้างอิง = high สูงสุดใน 40 แท่งแรกหลังวัน IPO (ตัดแท่งก่อน IPO ออก) · fib50 = ยอด×(1−0.50) · fib618 = ยอด×(1−0.618) |
| C1 | ราคาปัจจุบัน < ราคา IPO |
| C2 | dd จากยอดอ้างอิง ≥ fibMin (40%) |
| C3 | RSI(9) เคย < 30 ใน 10 แท่งล่าสุด และตอนนี้ > 35 และสูงกว่าแท่งก่อน |
| C4 | Pivot low 2 จุดล่าสุด · low ต่ำลง · MACD line ที่จุดหลังสูงกว่าจุดก่อน · ต้องสดภายใน 3+5 แท่ง |
| C5 | low 3 แท่งล่าสุด ≥ low 10 แท่งก่อน และปิดสูงกว่าแท่งก่อน |
| ระดับ | WATCH = C1 · ZONE = C1+C2 · SETUP = +C3 หรือ C4 · TRIGGER = ครบ C1–C5 |
| ค่าปรับได้ | ชีต CONFIG: ipoFibMin · ipoFibDeep · ipoPeakWin · ipoRsiP · ipoRsiOS · ipoRsiCF · ipoRsiLB · ipoPivot |
| ผู้เขียนสถานะ | BE เท่านั้น (`ipoSaveState_`) · หน้าเว็บอ่านอย่างเดียว |

## 4) Engine 4 — HS และ RR (9.7.59–60)

| ระดับ | เงื่อนไขจริง |
|---|---|
| P1 | MOAT≥4 · RSI>0 และ ≤45 · ราคา < EMA50 · MACD < Signal · RSI > RSI แท่งก่อน · dd ≤ −5% |
| P2 | MOAT≥4 · RSI≤45 · ราคา < EMA50 |
| P3 | RSI≥70 (OVERBOUGHT) หรือ ราคา ≤ EMA200 และ RSI ≤35 (DOWNTREND) |
| ตัวตัดสิน | `hsEvalItem_` ตัวเดียว ใช้ทั้ง planner และ payload หน้าเว็บ · FE ถอยไปคำนวณเองเฉพาะเมื่อไม่มี verdict |
| dd | คำนวณจากราคาเทียบทุนเฉลี่ย (avgCost) ไม่ใช่เทียบยอดสูง |
| RR | เปิดใช้ Fibo (9.7.57) โซน 50–68% ของขาเด้งล่าสุด · ใช้ไม่ได้ถอยไปใช้ราคาชีต · ต้องต่ำกว่าราคาขายอย่างน้อย 5% |

## 5) การรวมเงื่อนไข 1+2+3+4 (planner)

ลำดับใน `rebalancePlan_` (BE เป็นผู้ตัดสิน):

```text
[1] ถ้า netWorth = 0 → หยุด
[2] US: RR (ขายแล้วซื้อคืน) จาก HOLYSHIT + Fibo → แผน EXIT+BUY (กินคิว 2)
[3] ถ้าสัดส่วนตลาดไม่เกินเป้า → IPO picker (ZONE ขึ้นไป)
      กรอง: ตลาดตรง · ราคา>0 · ไม่หยุดเทรด · ≤1 ไม้/สัปดาห์ · ≤2 ตัวถือพร้อมกัน
      ตัด RSI>70 · ต้องมี ADV20 · ไม้ ≤5% ADV20 · เรียงระดับแล้ว dd
[4] ถ้ายังขาดเป้าและ IPO ไม่เกิด → Rebalance BUY จาก WATCHLIST
      ต้อง: ราคา ≤ TARGET_BUY · ไม่ใช่แถว CLOSED · เทคนิคไม่ใช่ SELL
      MOAT จาก FUNDAMENTALS (ถ้าไม่มีค่อยใช้ WATCHLIST) · เรียง MOAT → tech rank → priority → gap
[5] ถ้าเกินเป้า → TRIM ตัวมูลค่ามากสุด
[6] เพดาน: 3 แผน/รอบ · EXIT ≤2/วัน · กันแผนซ้ำ 7 วันต่อ ticker
```

| ข้อ | ผลตรวจ |
|---|---|
| MOAT ถึง planner | ถึง ผ่าน FUNDAMENTALS เท่านั้น |
| เทคนิคถึง planner | ถึงบางส่วน — ใช้เป็นตัวตัด SELL และตัวเรียงลำดับ ไม่ใช่เงื่อนไขบังคับซื้อ |
| IPO กับ MOAT | IPO picker ไม่ตรวจ MOAT และไม่ตรวจเทคนิคเลย ใช้ระดับ C1–C5 กับ ADV/RSI เท่านั้น |
| HS กับคิว | HS P1 เข้าคิวผ่าน `agentPlan_` ในรอบสแกน ไม่ได้อยู่ในลำดับเดียวกับ IPO ใน `rebalancePlan_` · ทั้งสองใช้เพดานร่วม 3 แผน |
| ช่องว่าง | ยังไม่มี test ที่พิสูจน์ว่าเมื่อ IPO กับ HS P1 พร้อมกัน ผู้ชนะเป็นไปตามกติกาที่ตั้งใจ |

## 6) ข้อขัดกับสิ่งที่พี่อูระบุ (ต้องตัดสิน)

| # | สิ่งที่ระบุ | สิ่งที่โค้ดทำ | ต้องตัดสิน |
|---|---|---|---|
| Q1 | HS คัดกรองด้วย "Fib −50% + MACD" | HS ใช้ dd เทียบทุน ≤ −5% + RSI + EMA50 + MACD · Fibo 50–68% อยู่ที่ RR · Fib 50% อยู่ที่ IPO C2 | จะเพิ่ม Fib −50% (จากยอดสูง) เป็นเงื่อนไข HS หรือคงตามโค้ด |
| Q2 | Tab เทคนิค "ส่งค่าที่คัดกรองไป" | ค่าที่เขียนชีตคือทั้งหมดที่สแกน ไม่ใช่เฉพาะที่ผ่าน 5 ข้อ | ต้องการเขียนเฉพาะตัวที่ผ่านหรือไม่ |
| Q3 | เอกสาร AUDIT 12-11 ใช้เป็นแผนแม่บท | เอกสารอ้าง 9.7.47 และเขียน BUY_PENDING = P2 · โค้ดปัจจุบัน = P1 | ให้ยึดเอกสารฉบับนี้ (9.7.64) แทน |

## 7) งานที่ยังเหลือของคำขอเดิม

| # | งาน | สถานะ |
|---|---|---|
| 1 | เอกสารเงื่อนไขเป็นขั้นครบ 4 แท็บ ณ 9.7.64 | เอกสารนี้ครอบ section 1–4 แล้ว · ยังต้องทำฉบับอ่านง่ายสำหรับใช้หน้างาน |
| 2 | ผัง Flow + จุดตัดสินใจ | ยังไม่ทำ |
| 3 | Integration test: IPO + HS + RB พร้อมกัน | ยังไม่ทำ |
