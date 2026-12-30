/* ============================================================
 *  Code.gs — Full Version 9.8.6
 *  รวม: REALTIME HUB + Thai Stocks (Group-4 Gross Cost) + US Stocks Average Cost
 *       + Central Wallet Auto-Hook (TRADES/THAI_TRADES -> CASHFLOW)
 *       + SNAPSHOT NaN Fix + pushToFirebase_ + ss_ SSID Fix
 *       + IPO: getIPOList / getIPOChart / sendIPOAlert (v9.4.0)
 *       + MARKET tab cleanup: ลบ fallback reads ทั้ง 4 จุด
 *  วันที่: 2026-12-12
 *
 *  ── ประวัติเวอร์ชัน ──────────────────────────────────────────
 *  v9.8.6 (2026-12-30): D32 — เปิด IPO BUY อัตโนมัติโดยผ่านด่านคุณภาพเท่านั้น (ไม่ต้องเปิดมือ)
 *                        · ipoPick gateKeeper_ PASS + lossGuardCheck_ (MOAT, fundamentals, target, EMA50/MACD, auto-mute)
 *  v9.8.5 (2026-12-30): D31.1 — ackTickers_ ไม่มีวันหมดอายุ: มีธง POSTPONE/IGNORE เมื่อไร = รับทราบจนกว่าจะล้างธง
 *  v9.8.4 (2026-12-29): D31 — POSTPONE/IGNORE = รับทราบแล้ว: งด alert 7 วัน + bootstrap dayTradeAck ให้ FE ซ่อน Risk Monitor
 *  v9.8.3 (2026-12-29): D30.1 — Loss Guard EMA50 เทียบกับราคาแผน (limit price) แทนราคาตลาดล่าสุด
 *  v9.8.2 (2026-12-29): D30 — Loss Guard เพิ่ม EMA50/MACD gate · auto-mute บังคับ · sweep แผน BUY ค้าง
 *  v9.8.1 (2026-12-29): D29 — Loss Guard: hard block BUY ที่เสี่ยงขาดทุน (MOAT<3, fundamentals RISK, ราคา>target, tech SELL/downtrend)
 *                        · Stop-Loss แจ้งเตือนอย่างเดียว ไม่สร้างแผน EXIT อัตโนมัติ
 *                        · ruleAutoMute_: rule hit-rate <50% (n>=10) → เสนอ mute
 *  v9.8.0 (2026-12-29): D28 — Outcome tracking ลงชีต PLAN_OUTCOME · horizon 5/10 แท่ง
 *                        · planOutcomeUpdate_ (dry-run default, {apply:true} เขียนชีต)
 *  v9.7.99 (2026-12-29): D27 — Outcome tracking: planHitRate_ (hit-rate ต่อ VERDICT จาก PRICE_REF → ราคาปัจจุบัน)
 *  v9.7.98 (2026-12-29): D26 — กันความขัดแย้ง: ปิด IPO BUY อัตโนมัติ + gate บังคับ + R-WEIGHT ปล่อยกำไรวิ่ง
 *                        · IPO_AUTO_BUY_ENABLED_ = false · ipoPick ตรวจ gateKeeper_ ก่อนสร้าง (fail -> ไม่สร้าง)
 *                        · gate ครอบแผนเปิดวันนี้ทั้งหมด (รวม Alert Agent EXIT)
 *                        · R-WEIGHT: ข้ามถ้า fundamentals signal BUY/RE-ENTRY · ตัดเฉพาะส่วนเกินเพดาน
 *  v9.7.97 (2026-12-29): D25.1 — แก้ compactQueueLines_ ตัด ticker ซ้ำหลังวงเล็บ (JEPI] → ")
 *  v9.7.96 (2026-12-29): D25 — ลด noise ข้อความ Telegram
 *                        · R1 supersedeOldPlans_/dayTradeExpireOld_ (แผนเก่า → SUPERSEDED)
 *                        · R2 compactQueueLines_ ย่อข้อความค้างส่ง
 *                        · R3 digest: แผนวันนี้เท่านั้น + จำนวนแผนค้างเก่า · ไม่ต่อ rbLines ซ้ำ
 *                        · R4 gate 1 บรรทัด · ใช้ ✗ แทน ⛔ ในโหมด shadow
 *  v9.7.95 (2026-12-29): D24 — Stop-Loss alert ชัดเจน + Gatekeeper ครอบ IPO BUY + SL12 วันละครั้ง
 *                        · ข้อความ SL ระบุ "คำเตือนขาดทุน — ไม่ใช่สัญญาณซื้อ"
 *                        · Gatekeeper G7: fundamentals signal ขึ้นต้น RISK → ไม่ผ่าน (BUY)
 *                        · SL12 ยิงซ้ำได้ไม่เกิน 1 ครั้ง/วัน ต่อ ticker (property SL12_DAY_...)
 *  v9.7.94 (2026-12-26): ROLLBACK D23 — กลับไปใช้ WATCHLIST เป็น master ตามเดิม
 *                        · พี่อูตัดสิน: การยุบเข้า REALTIME เพิ่มความสับสน ไม่คุ้ม
 *                        · โค้ดกลับเป็น 9.7.91 ทั้งหมด + rtWatchlistRollback_ เพื่อล้างคอลัมน์ AB:AH / AJ:AP
 *  v9.7.91 (2026-12-25): D22 — ต้นทุนหุ้น US เปลี่ยนเป็น Weighted Average ตาม Dime ตั้งแต่ 1/1/2027
 *                        · fifoPositions_: ก่อน 2027-01-01 = FIFO เดิม · ตั้งแต่วันนั้น = WA (ขายแล้ว avg คงเดิม)
 *                        · คง gross (ไม่รวมค่าธรรมเนียม) · หุ้นไทยไม่เปลี่ยน
 *  v9.7.90 (2026-12-25): D21 — กระเป๋าเงินจริง: เตือนเงินไม่พอก่อนซื้อ + เตือนกระเป๋าติดลบหลังบันทึก
 *                        · walletBalances_, walletFundsWarnings_, walletNegGuard_
 *                        · addCashflow_/addTrade_/addThaiTrade_ เรียก walletNegGuard_
 *  v9.7.89 (2026-12-24): D20 — Gatekeeper shadow (ด่านคุณภาพแผน RR EXIT/BUY · R-WEIGHT TRIM)
 *                        · gateKeeper_: G1 ราคาสด G2 MOAT>=3 G3 เทรนด์ G4 ราคา vs เป้า G5 ช่วง 52W G6 แผนค้างขัดแย้ง
 *                        · shadow = ติดตราใน digest + AUDIT GATEKEEPER ยังไม่บล็อกแผน
 *  v9.7.88 (2026-12-23): D19 — watchlistAdd_ เพิ่ม ticker ซ้ำต้องไม่ลบเป้า/MOAT
 *                        · มีอยู่แล้ว = อัปเดตเฉพาะฟิลด์ที่ส่งมา · ใหม่ = ค่า default เดียวกัน
 *  v9.7.87 (2026-12-23): D18 — ซ่อมเป้าซื้อ WATCHLIST ว่าง (ต้นเหตุไม่มีคำแนะนำซื้อ)
 *                        · watchlistRestoreTargets_: กู้เป้าจาก ALERT_TARGETS / 52W
 *                        · syncWatchlist_: เป้า 0 ต้องไม่ทับเป้าที่ ALERTS
 *                        · rebalancePlan_: เตือน/บันทึกเมื่อ WATCHLIST ไม่มี TARGET_BUY
 *  v9.7.86 (2026-12-22): D17.1 — ค่าธรรมเนียมจากสลิปติดถาวร
 *                        · updateThaiTrade_: แถวที่ feeRule ขึ้นต้น slip คง قيمةเดิมเมื่อไม่ส่ง feeOverride
 *  v9.7.85 (2026-12-22): D17 — สลิปคือความจริง: updateThaiTrade_ รับ feeOverride จากสลิปได้
 *                        · ใช้เมื่อค่าธรรมเนียมในสลิปต่างจากสูตร (เช่น คูปองค่าคอมฟรี)
 *  v9.7.84 (2026-12-22): D16.1 — IS_VOID ของ listDayTrade_ ต้องรวม POSTPONE ด้วย
 *  v9.7.83 (2026-12-22): D16 — เพิ่มธง POSTPONE (รับทราบ + ข้าม ไม่นับเป็นงานค้าง)
 *                        · dropdown ใน DAY_TRADE: ว่าง/PARTIAL/IGNORE/POSTPONE
 *                        · voidFlagOf_ และ dayTradeUpdate_ ยอมรับ POSTPONE
 *  v9.7.81 (2026-12-22): D14.1 — ถ้อยคำ "แผนค้าง" แทน "แผนวันนี้"
 *                        · แผนใหม่ของรอบต่อท้ายแล้วอ่านลื่นขึ้นไม่ขัดกับบรรทัดก่อน
 *  v9.7.80 (2026-12-22): D14 — ข้อความ Telegram แบบ Lean + สรุป 1 บรรทัด (แบบ B)
 *                        · หัวรอบ · สัดส่วน · แผนวันนี้ · เตือนเฉพาะที่ต้องแก้ · สรุป Agent 1 บรรทัด
 *                        · ตัดท่อน ไม่ทำ · ตัดข้อความวินิจฉัยและข้อความประจำ
 *  v9.7.79 (2026-12-22): D13 — กันแผนซ้ำด้วยกุญแจ หุ้น + การกระทำ + วันที่
 *                        · planKeyOf_ สร้างคีย์ TICKER|ACTION|DATE
 *                        · addDayTrade_ ปฏิเสธแผนซ้ำ (PLANNED/RECORDED) ทุกเส้นทาง
 *                        · agentPlan_ ใช้ row จากผลลัพธ์ addDayTrade_ ให้ถูกต้อง
 *  v9.7.78 (2026-12-22): D12 — ด่านราคาเก่า (price freshness gate)
 *                        · pushToFirebase_ บันทึก PRICE_SYNC_MS เมื่อ refreshRealtimePrices_ สำเร็จ
 *                        · dayTradeCron ตรวจก่อนสร้างแผน · เก่าเกิน 15 นาที = หยุดทั้งรอบ + แจ้ง Telegram
 *                        · action priceGateStatus อ่านสถานะ
 *  v9.7.77 (2026-12-13): D11.1 — force ต้องข้ามวันหยุดได้ เพื่อทดสอบจริง
 *                        · heartbeatCheck_ {force:true} ข้ามการเช็กวันทำการ
 *  v9.7.76 (2026-13-12): D11 — สัญญาณชีพ (heartbeat)
 *                        · ตรวจ AUDIT ROUND_SENT ของวัน · ไม่มี = แจ้ง Telegram ซ้ำ
 *                        · กันแจ้งซ้ำด้วย property ต่อรอบต่อวัน · trigger 09:15 และ 20:45
 *  v9.7.75 (2026-12-13): D10.1 — รองรับสัดส่วนที่ชีตเก็บเป็นเศษส่วน (0.15/0.25/0.60)
 *                        · ถ้าผลรวม <= 1.5 ถือเป็นเศษส่วน คูณ 100 ก่อนตรวจ/ใช้
 *                        · tol ที่ <= 1 และ > 0 ก็คูณ 100 เช่นกัน
 *  v9.7.74 (2026-12-13): D10 — สัดส่วนเป้าจาก REALTIME H6:I9 (ไม่ hardcode)
 *                        · H6:I8 = เงินสด/ไทย/สหรัฐ · H9:I9 = tolerance
 *                        · ผลรวมไม่ครบ 100 ปรับให้ครบอัตโนมัติ · ค่าเสียใช้ 12/25/63 + เตือน
 *                        · planner · agent guard · R-ALLOC · digest ใช้ค่าเดียวกัน · action allocInfo
 *  v9.7.73 (2026-12-13): D9 Phase 3 — FE ตั้ง DONE / PARTIAL / IGNORE ได้
 *                        · action dayTradeUpdate {id, done?, flag?} ตรวจกติกา PARTIAL ต้องมี DONE
 *                        · หน้า MyAssets_DayTrade.html ใช้บนมือถือ
 *  v9.7.72 (2026-12-13): D8 Phase 1b — คิวข้ามรายการของ ticker ที่ติดธง
 *                        · voidTickerSet_ รวม ticker จากแผน PARTIAL/IGNORE
 *                        · drainQueue_ ตั้ง EXPIRED และไม่ส่ง · peekQueue_ ข้ามแบบอ่านอย่างเดียว
 *  v9.7.71 (2026-12-13): D7 Phase 1 — planner/digest/risk ใช้ธง PARTIAL/IGNORE
 *                        · isVoidRow_ อ่านธงจากคอลัมน์ PARTIAL/IGNORE
 *                        · แผนที่ติดธงไม่นับเป็นแผนเปิด · ไม่กินโควตา IPO/EXIT/sizing
 *                        · agentPlan_ กันสร้างซ้ำ ticker+action เดิมภายใน 7 วันเมื่อมีธง
 *  v9.7.70 (2026-12-13): D7 Phase 0 — คอลัมน์ PARTIAL/IGNORE ใน DAY_TRADE
 *                        · เพิ่มคอลัมน์ที่ 5 (ต่อจาก DONE) แบบ dropdown ว่าง/PARTIAL/IGNORE
 *                        · dayTradeRec_ ใส่ฟิลด์ว่าง · widths + validation ครบ
 *                        · onEdit: PARTIAL ต้องมี DONE มิฉะนั้นล้างค่าและติด note
 *  v9.7.69 (2026-12-12): D6 — เวลาในคิวแบบ Date + TTL ไม่ทำงาน
 *                        · ชีตคืนค่า TIME เป็น Date ทำให้ shortStamp_ แสดง 'Fri Dec 11 2026'
 *                          และการเช็ค TTL ได้ NaN (รายการหมดอายุไม่ถูกคัดออก)
 *                        · เพิ่ม queueTimeStr_ แปลง Date เป็น yyyy-MM-dd HH:mm:ss ใช้ทั้ง drainQueue_ และ peekQueue_
 *  v9.7.68 (2026-12-12): D5 — คิวแจ้งเตือน (รวม 52W) ไม่ถูกตัดหาย + preview ครบ 4 ชุด
 *                        · เพิ่ม peekQueue_ อ่านคิวแบบไม่เปลี่ยนสถานะ ใช้กับ previewRound_
 *                        · previewRound_ แสดงท่อน "— ค้างส่ง —" เหมือนข้อความจริง
 *                        · cron: กันงบคิวขั้นต่ำ 600 ตัวอักษร แล้วตัด agent ก่อน (คิวมาก่อน)
 *  v9.7.67 (2026-12-12): D4 — รูปแบบข้อความเดียวกัน 2 ตลาด + ห้ามซื้อเมื่อตลาดถึงเป้าแล้ว
 *                        · ตัดท่อน "อายุถือหุ้นไทย" ออกจาก digest
 *                        · "ครบกำหนดวันนี้" แสดงตามตลาดของรอบ (เดิมเฉพาะรอบเช้า/ไทย)
 *                        · IPO ซื้อเฉพาะเมื่อตลาดขาดเป้าเกิน tol (เดิมยอมซื้อเมื่อเกินเป้าไม่เกิน tol)
 *  v9.7.66 (2026-12-12): D2 — ข้อความ Telegram แสดงแผนที่เพิ่งสร้าง
 *                        · dayTradeCron อ่าน listDayTrade_ ก่อน rebalance และส่งรายการเดิมเข้า dtDigest_
 *                          ทำให้ "แผนค้าง" ไม่มีแผนซื้อ/ขายที่เพิ่งสร้างในรอบนั้น
 *                        · อ่านรายการใหม่หลัง rebalance เมื่อมีแผนเกิดใหม่ แล้วส่งเข้า digest
 *                        · rbBlocked แสดงหัวข้อ "— ไม่ทำ —" เสมอ ไม่ปนกับ "— แผนอัตโนมัติ —"
 *  v9.7.65 (2026-12-12): D1 — กันซ้ำด้วย ticker + action
 *                        · agentPlan_ เดิมกันซ้ำด้วย ticker อย่างเดียว ทำให้คู่ RR (EXIT แล้ว BUY)
 *                          ถูกตัด BUY ทิ้ง เหลือขายอย่างเดียว
 *                        · เปลี่ยนกุญแจกันซ้ำเป็น TICKER|ACTION · BUY ซ้ำยังถูกกันตามเดิม
 *  v9.7.64 (2026-12-12): กติกา IPO ปรับได้จากชีต + รักษาข้อมูล BE
 *                        · ipoRule_() อ่าน CONFIG: ipoFibMin · ipoFibDeep · ipoPeakWin · ipoRsiP · ipoRsiOS · ipoRsiCF · ipoRsiLB · ipoPivot
 *                        · action ipoRule ให้หน้าเว็บดึงกติกาจริงไปใช้ (ไม่ hardcode)
 *                        · ipoState_ แนบ rule มาด้วย
 *                        · ipoSaveState_ พา initMax/fib50/fib618/c1–c5/pivotLow ต่อ ไม่ให้ FE เขียนทับจนหาย
 *  v9.7.63 (2026-12-12): IPO merge — BE เป็นเจ้าของข้อมูล
 *                        · ผลสแกนใหม่ทับของเดิมเสมอ ไม่เก็บระดับที่สูงกว่าไว้
 *                        · เหตุผล: ของเดิมทำให้ผลใหม่ที่เข้มกว่าถูกทิ้ง ข้อมูลค้าง 9 ตัว
 *                        · adv20 ยังถูกพาต่อถ้าผลใหม่ไม่มี
 *  v9.7.62 (2026-12-12): IPO ตามโมเดลต้นทาง (ข้อค้างข้อ 1)
 *                        · ipoServerLevel_ ใช้ F3 = initMax × (1 − p) แทน (ยอด − IPO)
 *                        · ยอดอ้างอิงมาจาก 40 แท่งแรกหลัง IPO ไม่ใช่ 40 แท่งท้าย
 *                        · เพิ่มเงื่อนไข C1–C5 ครบ · ระดับ WATCH → ZONE → SETUP → TRIGGER
 *                        · เพิ่ม fib618 · pivotLow · rsi · divInfo · anchor ใน ipoState
 *  v9.7.61 (2026-12-12): O32 — hsSummary กรองแถว Status CLOSED ออก
 *                        · หน้าเว็บเลิกเห็นหุ้นที่ปิดสถานะแล้ว (เดิมเห็น QQQ เป็น P2)
 *                        · เพิ่มฟิลด์ status ให้ทุก item · นับจำนวนที่ถูกกรองใน closedSkipped
 *  v9.7.60 (2026-12-12): คำตัดสิน P1 + P2
 *                        · P1 feeAudit_ — สลิปคือความจริงสูงสุด · engine คำนวณเทียบเท่านั้น
 *                        · เกณฑ์คลาดเคลื่อน US ±0.02 USD · TH ±0.10 บาท (feeTolUSD/feeTolTHB)
 *                        · ไม่เขียนทับค่าที่บันทึกไว้ · เกินเกณฑ์ = flag OVER · ไม่มีค่า = MISSING
 *                        · P2 rrFiboCore_ หาขาเด้งล่าสุด (ยอดก่อน แล้วหาก้นก่อนยอด) ไม่ข้าม SPCX อีก
 *                        · โซนเริ่มต้น 50–68 · ถ้า Fibo บอกให้ข้ามให้ถอยไปใช้ราคาชีต
 *  v9.7.59 (2026-12-12): N3 — HS สูตรเดียว FE = BE
 *                        · hsRuleInfo_() = แหล่งเดียวของค่าคงที่ HS
 *                        · hsEvalItem_() = ตัวตัดสิน P1–P3 ตัวเดียว ใช้ทั้ง planner และ payload
 *                        · runHsScan_ เรียก hsEvalItem_ แทนการคำนวณเอง
 *                        · action hsSummary เติม verdict/signal/ruleReason/ruleId ทุก item
 *                        · หน้าเว็บใช้ verdict จาก BE ก่อน ถ้าไม่มีจึงคำนวณด้วยค่าคงที่ชุดเดียว
 *  v9.7.58 (2026-12-12): N2 — planner ใช้ SIGNALS เป็นเงื่อนไขเสริม
 *                        · signalsTechMap_() อ่าน Signal Status / Priority / Score / RSI / Trend
 *                        · คัดออกผู้สมัครที่สัญญาณขึ้นต้น SELL พร้อมบันทึกเหตุผล
 *                        · เรียง: MOAT มากก่อน → เทคนิค P1 ก่อน → PRIORITY → gap
 *                        · note ของแผนบันทึก tech P? score rsi ไว้ตรวจย้อนหลัง
 *  v9.7.57 (2026-12-12): RR FIBO ZONE (คำตัดสิน D2) — ค่าเริ่มต้นปิดอยู่
 *                        · rrFiboCore_/rrFiboPlan_ — โซนซื้อคืน Fibo 38.2–61.8 ของ swing 40 แท่ง
 *                        · เงื่อนไขกลับตัว: ต้องเป็นขาขึ้น (low มาก่อน high) และ RSI 30–70
 *                        · ซื้อคืนต้องต่ำกว่าราคาขาย ≥ 5% (กติกาเดิม) และไม่ต่ำกว่าขอบลึกของโซน
 *                        · เปิดด้วย CONFIG: rrFiboEnabled = true (ปิด = พฤติกรรมเดิมทุกอย่าง)
 *  v9.7.56 (2026-12-12): MOAT SINGLE SOURCE (คำตัดสินพี่อู 12/12)
 *                        · MOAT ที่ planner ใช้มาจาก FUNDAMENTALS เท่านั้น (เดิม HOLYSHIT / WATCHLIST)
 *                        · fundMoatMap_() = แหล่งเดียว + กรองแถว Status CLOSED ออก
 *                        · rebalancePlan_ / runHsScan_ / watchlistImport_ / syncWatchlist_ ใช้แหล่งเดียวกัน
 *                        · action fundamentalsSetMoat — ตั้ง MOAT แบบ MANUAL (override)
 *                        · WATCHLIST.MOAT กลายเป็นสำเนาที่ sync มาจาก FUNDAMENTALS (ไม่ใช่แหล่งจริง)
 *  v9.7.55 (2026-12-11): engineInfo + MOAT Downgrade Guard
 *                        · whitelist + FUNDAMENTALS (คง FUNDAMENTAL ไว้กันของเก่า)
 *                        · ยืนยัน TARGET ของ engine = 1R4UnN…uxa1A (ไฟล์เดียวกัน)
 *  v9.7.46 (2026-12-11): AUDIT READ ACCESS (คำสั่งพี่อู Q1 = a)
 *                        · whitelist + SIGNALS + FUNDAMENTAL (อ่านอย่างเดียว)
 *                        · action sheetFormulas — อ่านสูตรจริงของชีตใน whitelist
 *                        · ไม่แตะ logic การเทรด
 *  v9.7.45 (2026-12-11): CLEANUP P1 — ลดงานซ้ำ ไม่เปลี่ยนพฤติกรรม
 *                        · API_computeSummary_ ใช้ priceMap/stats52 จาก readRealtime_ (เลิกอ่านชีตซ้ำ)
 *                        · fallback ของ holding/watchlist เรียก readRealtime_ แทนเขียนตัวอ่านเอง
 *                        · getSettings_ memo ต่อคำขอ + reset เมื่อเขียน CONFIG
 *                        · seedMarketHours / seedFeeSettingsV952_ ใช้ seedConfigRows_ ร่วมกัน
 *  v9.7.44 (2026-12-11): [FIX] FE scan เขียนทับ adv20 ของ BE
 *                        · merge พา adv20 จากรายการเดิมมาทุกกรณี (FE ชนะ/เสมอ/แพ้)
 *                        · ipoSaveState ไม่ลบ adv20 ที่ BE คำนวณไว้
 *  v9.7.43 (2026-12-11): IPO QUALITY FILTER (คำตัดสินพี่อู 11/12 — ทาง A)
 *                        · RSI > 70 → ข้าม (RSI 0 = ไม่มีข้อมูล ยังใช้ได้)
 *                        · จัดลำดับ: ระดับสูงสุด → dd มากก่อน (ซื้อของถูกลง ไม่ใช่ใกล้ยอด)
 *                        · แจ้งจำนวนตัวที่ถูกคัดออกเพราะ RSI ในข้อความรอบ
 *  v9.7.42 (2026-12-11): IPO LIQUIDITY GATE (คำตัดสินพี่อู 11/12)
 *                        · ADV20 = ค่ามัธยฐาน volume×close 20 แท่ง (ไม่ใช้ค่าเฉลี่ย)
 *                        · ขนาดไม้ ≤ 5% ของ ADV20 · ถ้า 5% < 1 lot → ข้าม
 *                        · ข้อมูล ADV ไม่พอ (<20 แท่ง) → ไม่ซื้อ + แจ้งเหตุผล
 *                        · ipoScanServer_ เก็บ adv20 ใน IPO_STATE · merge ส่ง adv20 ข้ามฝั่ง
 *                        · ข้อความรอบแสดง ADV20 และสัดส่วน order/ADV
 *  v9.7.41 (2026-12-11): [PERF] ลดเวลารอบสแกน + เพิ่มโหมดทดสอบข้อความ
 *                        · holding: ใช้ priceMap/stats52/targets/openMk จาก cron (ไม่ re-read)
 *                        · upsert เฉพาะ ticker ที่ยังไม่มีแถว (index ครั้งเดียว)
 *                        · watchlist: ใช้ cache เดียวกัน
 *                        · action previewRound {round, send} — ส่งข้อความทดสอบโดยไม่สร้างแผน
 *                        · ผลคาด: holding 47 วิ → ไม่กี่วินาที
 *  v9.7.40 (2026-12-11): สแกน IPO ฝั่งเซิร์ฟเวอร์ (ไม่ต้องเปิดเบราว์เซอร์)
 *                        · ipoScanServer_ ดึงกราฟ Yahoo เอง คำนวณ c1/c2 → ZONE/WATCH + dd
 *                        · merge กับ state ของ FE: เก็บระดับสูงสุดต่อ ticker
 *                        · trigger 08:15 และ 19:45 ก่อนรอบเทรด · action ipoScanNow / installIpoTriggers
 *                        · TH: BKK:X → X.BK ผ่าน yahooSymbol_
 *  v9.7.39 (2026-12-11): IPO เป็นแหล่งผู้สมัครซื้อ (คำตัดสินพี่อู 11/12)
 *                        · ipoSaveState (FE push หลังสแกน) + ipoState (อ่าน · TTL 24 ชม.)
 *                        · ipoCandidates_ รับ ZONE ขึ้นไป · ไม่เพิ่มชีต (Script Properties)
 *                        · ลำดับผู้สมัครซื้อ: IPO → HS P1 → WATCHLIST → HS P2
 *                        · เพดาน IPO: 1 ไม้/รอบ · 1 ใหม่/สัปดาห์ · ถือพร้อมกัน ≤2 · Tier C 10% nw
 *                        · FE: MyAssets_IPO.js push ระดับหลัง scanAll()
 *  v9.7.38 (2026-12-11): [FIX] lock ของ cron ไปบล็อก API อื่น
 *                        · LockService (script-wide) → soft lease ใน Script Properties
 *                        · cronStatus/exitsToday_ อ่าน DAY_TRADE ตรง ๆ ไม่แตะ lock
 *                        · lease หมดอายุเองใน 4 นาทีถ้าสคริปต์ตายกลางทาง
 *                        · เพิ่ม cron.lease ใน cronStatus
 *  v9.7.37 (2026-12-11): CRON HARDENING + ตัดข้อความวินิจฉัยออกจากช่องเทรด
 *                        · checkPriceAlertsCron: single-flight lock + budget 180 วิ + แยกช่วง try/catch
 *                        · gate API_computeSummary_ ในตัวสแกนให้ห่างกัน ≥15 นาที
 *                        · heartbeat LAST_CRON_* ใน Script Properties + alertDiagnostics
 *                        · ข้อความวินิจฉัย (ยิง/ซ้ำ%/cooldown advice) → AUDIT KIND=SYSTEM เท่านั้น
 *                        · ข้อความเทรดเหลือเฉพาะกฎที่มีแผนเกิดขึ้นจริง
 *                        · แผน BUY/TRIM จำกัดตามตลาดของรอบ
 *                        · EXIT ได้ไม่เกิน 2 แผน/วัน · ครั้งที่ 3 = HALT เทรดทั้งวัน
 *                        · action systemLog (อ่าน AUDIT KIND=SYSTEM) + installAlertsTrigger
 *  v9.7.36 (2026-12-11): WATCHLIST MASTER + REBALANCE 2 ทาง (คำตัดสินพี่อู 11/12)
 *                        · ชีต WATCHLIST เป็น master · watchlistSync ลง ALERT_TARGETS ทางเดียว
 *                        · addTicker_ คืนชีพ: สร้างแถว REALTIME ให้เอง (K–O US · Q–U TH · 19 แถว)
 *                        · action: watchlistList/watchlistAdd/watchlistRemove/watchlistSync
 *                          /watchlistSeedTargets/realtimeEnsure/refreshPrices/rebalance
 *                        · rebalancePlan_: 6 สถานะ (RISK_OVERRIDE · GUARD_ALLOC · RR_PAIR ·
 *                          REBAL_BUY · ROTATE_SELL · HOLD_NO_CAND/HOLD_NO_SOURCE) สร้าง PLANNED อัตโนมัติ
 *                        · RR ฝั่ง US ใช้ sell/rebuy จากชีต HOLYSHIT + จำนวนหุ้นสด
 *                        · [FIX] digest เงินสด = Group-1 + กระเป๋าชั้นใน (เดิมนับแค่ Group-1)
 *                        · [FIX] summary.watchlist กรองตาม type ไม่ผูกกับสถานะถือ
 *                        · SHEET_READ_WHITELIST_ + REALTIME + WATCHLIST
 *  v9.7.35 (2026-12-11): ALERT QUEUE — Telegram 2 ข้อความ/วัน (คำตัดสินพี่อู 11/12 ทาง B)
 *                        · แยกชั้น acción (SL20/SL15/SL12 · TP40/50/60 · BUYHIT/SELLHIT · TEST)
 *                          ส่งทันที · ชั้นข้อมูล (H52 · WATCH10 · WEIGHT · ALLOC · DTDL · WL · BREAK52 · HS)
 *                          เขียนเป็น PENDING ใน TELEGRAM_LOG รอรอบถัดไปของตลาดนั้น
 *                        · TELEGRAM_LOG +STATUS/SENT_AT/MARKET (ไม่เพิ่มชีตใหม่)
 *                        · dayTradeCron ต่อท้ายท่อน "ค้างส่ง" (เพดาน 1,200 ตัวอักษร) แล้วปิดสถานะ
 *                        · คิวเกิน 72 ชั่วโมง → EXPIRED (กันข้ามวันหยุดยาว)
 *                        · [FIX] R-ALLOC ส่ง 7 อาร์กิวเมนต์ → ข้อความเดิมกลายเป็น meta (ส่งแค่ "-9.1")
 *                        · [FIX] HS scan กรองตามตลาดของรอบ (AM=TH · PM=US)
 *                        · [FIX] ตาราง Agent ใน <pre> เยื้อง (R-H52 โชว์ 757.14% = 7 ครั้ง + 57.14%)
 *                        · ALERTS: R-SL20 cooldown 60→240 · R-H52 60→1440 (ปิด O25)
 *                        · action alertQueueSetup / alertQueueList
 *  v9.7.34 (2026-12-10): C1+C2+C3+B4 (คำตัดสินพี่อู 10/12)
 *                        · C1 เพดานไม้พร้อมกัน 2 → 3 (SIZE_CFG_.maxPlans)
 *                        · C2 รวมข้อความ Agent + digest รอบ เป็นข้อความเดียว (ตัดที่ 4,000 ตัวอักษร)
 *                        · C3 สแกน HS ก่อนเช็ควันหยุด (เขียน HS_SCAN แม้วันหยุด ไม่ส่ง digest)
 *                        · B4 alertDiagnostics ใช้ APP_VERSION (เดิม hardcode 9.7.18)
 *  v9.7.33 (2026-12-10): [FIX] วันปิดครึ่งวัน US ถูกนับเป็นวันหยุดเต็มวัน
 *                        · เอา 24/12/2026 และ 26/11/2027 ออกจาก US_HOLIDAYS (เหลือ early close)
 *                        · usNotifyWindowCalc_ ตัดเวลาตามปิดครึ่งวัน (00:00 DST · 01:00 STD)
 *                        · เทสต์กันข้อมูลซ้ำ: วัน early close ห้ามอยู่ใน holidays
 *  v9.7.32 (2026-12-10): [FIX] แจ้งเตือน Telegram ออกวันหยุดตลาด
 *                        · marketOpenAt_ เช็คปฏิทินวันหยุด (TH/US) ไม่ใช่แค่ ส/อา
 *                        · แยก marketOpenOn_(market, date, hhmm, rules) เป็น pure เพื่อทดสอบ
 *                        · ครอบทุกเส้นทาง: price alerts · holding alerts · watchlist proximity
 *  v9.7.31 (2026-12-10): O29 — Telegram แยกรอบตามตลาด
 *                        · รอบเช้า 08:45 = ไทย (แผนไทย · อายุถือ · deadline · วงเงิน 747 · HS scan)
 *                        · รอบค่ำ 20:15 = สหรัฐ (แผน US · P/L US · วงเงิน 1,733 · HS scan)
 *                        · เลิกใช้สูตร netWorth × 25% × 2% (ได้ ~1,159 ไม่ตรงทั้งสองเพดาน)
 *                        · ข้ามวันหยุดตามตลาดของรอบนั้น · HS scan ทำทั้งสองรอบ
 *                        · digest สร้างจาก dtDigest_() แบบ pure เพื่อทดสอบได้
 *  v9.7.30 (2026-12-09): [FIX] action=version เคย hardcode ค้างที่ 9.7.26
 *                        · เพิ่ม const APP_VERSION = '9.7.30' ที่เดียว
 *                        · ping / version อ่านจาก APP_VERSION
 *                        · ไม่แตะตรรกะ sizing/plan writer
 *  v9.7.29 (2026-12-09): S4 PLAN WRITER (POLICY/VERDICT_SIZING_2026-12-09)
 *                        · DAY_TRADE +TIER · RISK_THB · SIZE_STATUS (ต่อท้าย 3 คอลัมน์)
 *                        · addDayTrade_/updateDayTrade_ รับ 3 ค่าใหม่
 *                        · HS P1 เขียนแผน BUY ด้วยผล sizing (ไม่ใช้จำนวนหุ้นเดิม)
 *                        · เขียนเฉพาะเมื่อ advisory ครบ 3 รอบ (sizing.ready)
 *  v9.7.28 (2026-12-09): S3 SIZING ADVISORY (POLICY/VERDICT_SIZING_2026-12-09)
 *                        · runAlertAgent_ คำนวณขนาดไม้ด้วย sizePlan_ แบบ advisory
 *                        · ครบ 3 รอบ (SIZE_ADV_RUNS) → ready = true สำหรับ S4
 *                        · ยังไม่เขียนแผน/ไม่แตะ DAY_TRADE — เกต: ไม่มีแผนผี
 *  v9.7.27 (2026-12-09): S2 VERDICT → SIZING (POLICY/VERDICT_SIZING_2026-12-09)
 *                        · sizePlan_() pure function + SIZE_CFG_ (Tier A/B/C · risk 0.75% · lot · US)
 *                        · dtBaseResolve_ / dtBaseToday_ ล็อกฐานไทยต้นวัน (T7)
 *                        · ยังไม่ต่อสายเข้า runAlertAgent_/addDayTrade (S3/S4)
 *  v9.7.26 (2026-12-09): action อ่านอย่างเดียว 3 ตัว (ไม่มีการเขียนข้อมูล)
 *                        · hsScanRows  — อ่านชีต HS_SCAN
 *                        · hsPlans     — อ่านชีต HOLYSHIT (ค่าที่สูตรคำนวณแล้ว)
 *                        · sheetRows   — อ่านชีตใน whitelist เท่านั้น
 *  v9.7.25 (2026-12-09): HS Scan Log — บันทึก verdict P1–P3 ลงชีต HS_SCAN
 *                        · SIGNAL: BUY / WATCH_BUY / OVERBOUGHT / DOWNTREND
 *                        · VERDICT: P1 / P2 / P3 · 1 แถว/หุ้น/วัน (อัปเดตทับ)
 *                        · สร้างแผน DAY_TRADE เฉพาะ P1 · action hsScan
 *  v9.7.24 (2026-12-09): HolyShit P1 ตรวจด้วยเงื่อนไขของเราเอง (ไม่พึ่ง signalKey)
 *                        · เกณฑ์: MOAT>=4 · RSI<=hsRsiMax · ราคา<EMA50 · MACD<Signal
 *                          · RSI กำลังขึ้น · dd<=hsDdMax
 *                        · dedupe แผน 7 วัน (เดิมกันแค่วันเดียว)
 *  v9.7.23 (2026-12-09): แก้บั๊กจากของจริง
 *                        · hsBuildSummary_ คืน {ok, items} — Agent เคยอ่านเป็น array จึงเงียบ
 *                        · ตัด R-TEST ออกจากเมทริกซ์แม้แถวเก่าไม่มี IS_TEST
 *  v9.7.22 (2026-12-09): Alert Agent + HolyShit P1 (WO-HS-01)
 *                        · กฎ R-HS · ตรวจ HS P1 (BUY_CONFIRMED/BUY_PENDING) รอบ 20:15
 *                        · สร้างแผน BUY ใน DAY_TRADE · digan เข้าเมทริกซ์ชุดเดียว
 *  v9.7.21 (2026-12-09): Alert Agent — เฝ้าพฤติกรรมแจ้งเตือน
 *                        · TELEGRAM_LOG +PRICE/COOLDOWN_MIN/MARKET_OPEN/IS_TEST
 *                        · runAlertAgent_() วิเคราะห์ 7 วัน + สร้างแผน PLANNED ใน DAY_TRADE
 *                        · เรียกอัตโนมัติท้าย dayTradeCron (08:45 / 20:15)
 *                        · action alertAgent {apply,days} สำหรับสั่งมือ/dry-run
 *  v9.7.20 (2026-12-08): แก้ตัวเลขวัดผลและค่าธรรมเนียม
 *                        · O22 dayTradeStats แปลง PNL เป็นบาททุกแถว (US × FX)
 *                        · O21 เปิดให้ไม้ขายใช้สิทธิ์เทรดฟรีรายเดือนได้ (ตามสลิป Dime จริง)
 *                        · action feeRecalc {apply} — สำรองชีตอัตโนมัติก่อนเขียนจริง
 *  v9.7.19 (2026-12-08): แก้ 2 จุดจากของจริง
 *                        · R-ALLOC นับเงินสด = Group-1 + กระเป๋าชั้นใน (เงินรอลงทุน)
 *                        · alertRules อ่านชีตครั้งเดียว (19.2 วิ → ~4 วิ)
 *  v9.7.18 (2026-12-08): ALERT RULES 2 ชีต + DST อัตโนมัติ + log RULE_ID
 *                        · แยก ALERTS (ทะเบียนกฎ 20 ข้อ) / ALERT_TARGETS (เป้ารายตัว)
 *                        · เงื่อนไขใหม่ R-BREAK52 R-WEIGHT R-ALLOC R-DTDL
 *                        · หน้าต่างตลาด US คำนวณจากกฎ DST (usDstAuto)
 *                        · TELEGRAM_LOG +RULE_ID/TICKER/VALUE
 *                        · action: alertRules/saveAlertRule/alertTargets/saveAlertTarget
 *                          /setTargetPrice/alertDiagnostics/testAlertRule/migrateAlerts
 *                        · data-safety: migrateAlerts เก็บ snapshot ก่อนล้าง
 *  v9.7.17 (2026-12-08): แก้ข้อความเป้าสัดส่วนใน dayTradeCron ให้ตรง POLICY (C7)
 *                        · เปลี่ยน "(เป้า 12/22/66)" → "(เป้า 12/25/63)"
 *                        · ไม่แตะตรรกะคำนวณสัดส่วน/ฐาน netWorth
 *  v9.7.16 (2026-12-08): O20 TELEGRAM_LOG + P5 วงเงินเสี่ยง + maxDD
 *                        · บันทึกทุกข้อความ Telegram ลงชีต TELEGRAM_LOG
 *                        · action listTelegramLog ให้ Session อื่นอ่านได้
 *                        · dayTradeCron แสดงวงเงินเสี่ยงวันนี้
 *                        · maxDrawdown คิดจาก sleeve 25% ของ netWorth
 *  v9.7.15 (2026-12-08): P4 คอลัมน์วัดผล + dayTradeStats
 *                        · DAY_TRADE +MODE/ENTRY/EXIT/R_MULTIPLE/RULE_BREAK
 *                        · action dayTradeStats (PAPER/LIVE/ALL)
 *                        · คำนวณ winRate/avgR/expectancy/PF/maxDD
 *  v9.7.14 (2026-12-08): มาตรฐานวันที่ DAY_TRADE = yyyy-mm-dd
 *                        · DATE / DEADLINE / DONE_DATE ตั้ง number format
 *                        · ใช้ ISO 8601 เพื่อเรียงและเทียบข้ามระบบ
 *  v9.7.13 (2026-12-08): DONE_DATE อัตโนมัติ
 *                        · onEdit: ติ๊ก DONE → ประทับวันที่ · ยกเลิก → ล้าง
 *                        · updateDayTrade: done=true + ไม่มีวันที่ → วันนี้
 *  v9.7.12 (2026-12-08): updateThaiTrade_ รับ reviewStatus
 *                        · ensureReviewColumns_('THAI_TRADES')
 *                        · map reviewStatus จาก payload
 *  v9.7.11 (2026-12-08): fix router clearDayTrade ส่ง payload + deleteDayTrade
 *                        · clearDayTrade_(payload) เพื่อรับ force=true ได้จริง
 *                        · action deleteDayTrade {id} · ห้ามลบ RECORDED
 *  v9.7.10 (2026-12-08): O18 + P2
 *                        · ปฏิทินวันหยุดไทย/สหรัฐ (2026-12-08..2027-12-31)
 *                        · addDayTrade ปฏิเสธ DEADLINE ที่ตรงวันหยุด
 *                        · listDayTrade เพิ่ม EFFECTIVE_DEADLINE / IS_OVERDUE
 *                        · clearDayTrade ห้ามลบถ้ามี RECORDED (ต้อง force)
 *                        · cron เตือน DONE แล้วแต่ยังไม่มีสลิป + แผนตกวันหยุด
 *  v9.7.9 (2026-12-08): ย้าย checkbox DONE ไว้หน้า TICKER
 *                        · DAYTRADE_COLS เรียงใหม่: DONE อยู่คอลัมน์ D
 *                        · ensureDayTradeSheet_ migrate คอลัมน์เดิมโดยรักษาข้อมูล
 *                        · checkbox validation ที่คอลัมน์ D
 *  v9.7.8 (2026-12-08): P1 Net Worth รวมกระเป๋าชั้นใน + กรอง PENDING
 *                        · summary เพิ่ม walletsTotalUSD/THB, netWorthTHB/USD
 *                        · กรอง reviewStatus=PENDING ออกจาก positions/สรุป
 *                        · SNAPSHOT เพิ่ม grandTotalTHB และเก็บ netWorthTHB ใหม่
 *                        · dayTradeCron ใช้ netWorthTHB เป็นฐาน %
 *  v9.7.7 (2026-12-07): fix DAY_TRADE แผนใหม่ไปอยู่ท้ายชีต
 *                        · addDayTrade เขียนแถวว่างแรก (คอลัมน์ A ว่าง) ไม่ใช้ lastRow
 *                        · ลด checkbox เป็น 200 แถว กันแถวผี
 *                        · Telegram แสดง deadline เฉพาะวันที่
 *  v9.7.6 (2026-12-07): fix clearDayTrade — Sheets ห้ามลบแถวที่ไม่ frozen ทั้งหมด
 *                        · เปลี่ยนจาก deleteRows เป็น clearContent
 *                        · listDayTrade กรองเฉพาะแถวที่มี PLAN_ID
 *  v9.7.5 (2026-12-07): Phase-I Day Trade (background ไม่มี FE)
 *                        · ชีต DAY_TRADE 20 คอลัมน์ + checkbox DONE
 *                        · actions: listDayTrade / addDayTrade / updateDayTrade / clearDayTrade
 *                        · dayTradeCron(): แผนค้าง + สัดส่วน + อายุถือไทย → Telegram
 *                        · installDayTradeTriggers(): 08:45 / 20:15 วันทำการ
 *  v9.7.4 (2026-12-07): Audit log ฝั่งเซิร์ฟเวอร์ (ชีต AUDIT)
 *                        · ensureAuditSheet_() สร้างชีต AUDIT 9 คอลัมน์
 *                        · actions: auditAdd / auditList / auditDelete
 *                        · slip_review.py เรียก auditAdd ทุกครั้งที่อนุมัติ/ปฏิเสธ
 *  v9.7.3 (2026-12-07): เพิ่ม action clearSnapshotBefore สำหรับตัดประวัติ SNAPSHOT
 *                        · payload {date:'YYYY-MM-DD'} ลบทุกแถวที่ date น้อยกว่าค่านั้น
 *                        · ใช้ครั้งเดียวเพื่อเริ่มนับ SNAPSHOT ใหม่ตั้งแต่ ธ.ค. 2026
 *                        · คืนค่า {deleted, kept, cutoff}
 *  v9.7.2 (2026-12-07): เพิ่ม action updateSnapshot สำหรับ backfill SNAPSHOT (เลือก B)
 *                        · case 'updateSnapshot' → updateRow_('SNAPSHOT', payload)
 *                        · ใช้แก้เฉพาะ marketUSD / pnlUSD / thaiMarketTHB / thaiPnlTHB / netWorthTHB
 *                        · ไม่แตะ cashTHB / forex / ต้นทุน / fxRate
 *  v9.5.9 (2026-12-06): แยกอัตราค่าคอมขาย US ออกจากขาซื้อ + ไม้ฟรีเฉพาะ BUY + setConfig API
 *                        · feeRules_ อ่าน usSellCommissionRate (ว่าง = ใช้ stdUS เดิม)
 *                        · calcFeeCore_ ไม่ให้สิทธิ์ไม้ฟรีกับฝั่ง SELL
 *                        · recalcAllFees_ ไม่รักษาสถานะฟรีของไม้ขาย
 *                        · action setConfig {key,value} เขียน CONFIG (SETTINGS)
 *                        · action feeRulesInfo อ่านค่าที่ระบบใช้จริง
 *  v9.6.1 (2026-12-06): ต้นทุนหุ้นไทยเปลี่ยนเป็น FIFO netTHB ให้ตรง Dime (เดิม avg)
 *  v9.7.1 (2026-12-06): ชีต Memory — ทะเบียนคำสั่งที่บันทึกลงหน่วยความจำ
 *                        · ensureMemorySheet_() สร้างชีต Memory (ไม่ลิงก์กับหน้าเว็บ)
 *                        · memoryAdd / memoryList / memorySetActive
 *  v9.7.0 (2026-12-06): เฟส 1 ของ SLIP_INBOX — คอลัมน์ reviewStatus
 *                        · ensureReviewColumns_() เพิ่มคอลัมน์ใน TRADES / THAI_TRADES / CASHFLOW
 *                        · addTrade / addThaiTrade / addCashflow รับค่า reviewStatus
 *                        · ค่าว่าง = อนุมัติแล้ว · "PENDING" = รอตรวจจากสลิป
 *  v9.6.0 (2026-12-06): แก้ต้นทุน US ให้ตรง Dime
 *                        · เรียงรายการตามวันที่ก่อนคำนวณ (กันบั๊กลำดับแถวจาการนำเข้า)
 *                        · เปลี่ยนต้นทุน US จาก average cost+ค่าธรรมเนียม เป็น FIFO gross
 *                        · THAI_TRADES เรียงตามวันที่เช่นกัน (ค่าคงเดิมถ้าข้อมูลเรียงอยู่แล้ว)
 *  v9.5.8 (2026-12-05): ปรับช่วงเวลาแจ้งเตือนให้ตรงเวลาเปิดทำการ
 *                       · ไทย 09:30–16:30 · สหรัฐ 20:00–22:00 · จันทร์–ศุกร์
 *                       · อ่านค่าจาก CONFIG: mktTHStart/mktTHEnd/mktUSStart/mktUSEnd (HHMM)
 *                       · แยก marketOpenAt_(market, date) เพื่อทดสอบได้
 *                       · มีผลทั้ง 3 ระบบ: ราคาเป้าหมาย / SL-TP อัตโนมัติ / ใกล้เป้า
 *  v9.5.7 (2026-12-05): เพิ่มระบบ Automation Key สำหรับงานอัตโนมัติ
 *                       · ตั้ง AUTOMATION_KEY ใน Script Properties (ครั้งเดียว)
 *                       · action=loginKey&key=... คืน token อายุ 365 วัน (ไม่ต้องกรอก PIN)
 *                       · makeToken_(days) รองรับกำหนดอายุเอง
 *                       · เปลี่ยน AUTOMATION_KEY = token เก่าใช้ไม่ได้ทันที (rotate ได้)
 *  v9.5.6 (2026-12-05): เพิ่ม action "addTask" เขียนแถวลงแท็บ TASK (Task Tracker)
 *                       ใช้บันทึกงานอัตโนมัติตอน End Session · กันซ้ำด้วย ADD DATE + DESCRIPTION
 *                       payload: addDate, priority, description, hardLevel, effected, version, aiEditor, finishDate, status
 *  v9.5.5 (2026-12-04): เพิ่มชื่อฟังก์ชันแบบไม่มี underscore ท้ายชื่อ เพราะ Apps Script
 *                       ไม่แสดงฟังก์ชันที่ลงท้ายด้วย "_" ใน dropdown ของหน้า Editor
 *                       · backupTradeSheets() → เรียก backupTradeSheets_()
 *                       · seedFeeSettings()   → เรียก seedFeeSettingsV952_()
 *  v9.5.4 (2026-12-04): เพิ่ม CONFIG key "freeTradePicks" — ระบุ id ของไม้ที่ได้เทรดฟรีจริง
 *                       คั่นด้วยจุลภาค เช่น T-260909152645-864,T-261001212448-940
 *                       ไม้ที่ระบุจะถูกบังคับเป็นฟรี (feeRule = free-manual) และกินโควต้าเดือนนั้น
 *  v9.5.3 (2026-12-04): เพิ่มตัวช่วยรันจากหน้า Editor (รับ argument ไม่ได้จาก UI)
 *                       · previewFeeRecalc()  = dry-run แล้วเขียนผลลงแท็บ FEE_CHECK
 *                       · applyFeeRecalc()    = เขียนจริง (บังคับ backup ก่อน)
 *                       · feeReportToSheet_() = แปลง report เป็นตารางในชีต
 *  v9.5.2 (2026-12-04): Dime Fee Engine — ค่าธรรมเนียมตรงตามประกาศ KKP Dime
 *                       · US: 0.15% (ราคา ≥ $6.67) หรือ $0.01/หุ้น (ราคา < $6.67) · ปิด SEC/TAF
 *                       · TH: แยก SET Trading 0.005% + TSD Clearing 0.001% + Regulatory 0.001%
 *                       · เทรดฟรีไม้แรกของเดือน (auto-detect จากประวัติ) + เพดาน Freebie
 *                       · Dime! Club: ระดับ 1 ฟรีค่าคอมขาซื้อตาม clubFreeBuyDates (Mid-Month/Payday)
 *                         ระดับ 2-3 ใช้อัตราซื้อพิเศษ clubBuyUSRate/clubBuyTHRate · ขายคง 0.15%
 *                       · [FIX] ต้นทุนหุ้นไทยใช้ netTHB (เดิมใช้ gross → ต่ำกว่าจริง ~0.15%)
 *                       · recalcAllFees_(false) บังคับต้อง backupTradeSheets_() ภายใน 24 ชม. ก่อนเขียน
 *                       · recalc รักษาไม้ฟรีเดิม (แถวที่ fee = 0 อยู่แล้ว) ไม่ย้ายสิทธิ์ไปไม้ใหม่
 *                       · เพิ่ม seedFeeSettingsV952_() / backupTradeSheets_() / recalcAllFees_()
 *  v9.5.1 (2026-12-03): pushToFirebase_() เรียก refreshRealtimePrices_() ก่อนอ่านชีต
 *                       เพื่อดึงราคาตลาดจริงจาก Yahoo (PriceSync.gs) แทนราคาที่ค้าง
 *  v9.5.0 (2026-11-25): baseline — CONFIG Tab Consolidation
 * ============================================================ */

const TZ           = 'Asia/Bangkok';
const TOKEN_HOURS  = 72;   /* re-login ทุก 3 วัน — Local PIN verify ใช้ hash แทน */
const MAX_ATTEMPT  = 5;
const LOCK_MINUTES = 15;
const APP_VERSION  = '9.8.6';   /* แหล่งเดียวของเลข version ที่ API รายงาน — bump ทุกครั้งที่แก้ */

const RT = {
  SHEET:           'REALTIME',
  FOREX_RANGE:     'A1:F17',
  FOREX_TERM_ROWS: [2, 6, 10, 14],
  FOREX_TERM_KEY:  ['Terminal-01','Terminal-02','Terminal-03','Terminal-04'],
  FOREX_START:     '2026-08-01',
  ALLOC_RANGE:     'H6:I9',   /* v9.7.74 — H6:I8 สัดส่วนเป้า · H9:I9 tolerance */
  MISC_RANGE:      'I1:I4',   // I1=fxRate, I2=BTC/USD, I3=Gold Spot (USD/oz), I4=Thai Gold (THB/baht-weight)
  US_RANGE:        'K2:O20',
  US_COL:          { GROUP:0, TICKER:1, PRICE:2, LOW52:3, HIGH52:4 },
  THAI_RANGE:      'Q2:U20',
  THAI_COL:        { GROUP:0, TICKER:1, PRICE:2, LOW52:3, HIGH52:4 },
  GUARD_USD:       1.0,
  GUARD_THB:       0.1
};

/* ── doGet / doPost ──────────────────────────────────────── */
function jsonResp_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
                       .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const p      = (e && e.parameter) || {};
  const cb     = p.callback || '';
  const action = p.action   || '';

  /* ── IPO endpoints: ไม่ผ่าน requireToken_ (auth ที่ FE G-Sheet) ── */
  if (action === 'getIPOList') {
    try   { return jsonResp_({ ok: true, items: getIPOList_() }); }
    catch (err) { return jsonResp_({ ok: false, error: err.message }); }
  }
  if (action === 'getIPOChart') {
    try {
      const ticker = String(e.parameter.ticker || '').trim().toUpperCase();
      if (!ticker) return jsonResp_({ ok: false, error: 'ticker required' });
      return jsonResp_({ ok: true, data: getIPOChartData_(ticker) });
    } catch (err) { return jsonResp_({ ok: false, error: err.message }); }
  }
  if (action === 'sendIPOAlert') {
    try {
      sendIPOTelegramAlert_(
        String(e.parameter.symbol || ''),
        String(e.parameter.level  || ''),
        String(e.parameter.msg    || '')
      );
      return jsonResp_({ ok: true });
    } catch (err) { return jsonResp_({ ok: false, error: err.message }); }
  }

  let out;
  try { out = { ok: true, data: route_(p) }; }
  catch (err) { out = { ok: false, error: String(err && err.message ? err.message : err) }; }
  const body = JSON.stringify(out);
  if (cb) return ContentService.createTextOutput(cb + '(' + body + ');')
                               .setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}
function doPost(e) { return doGet(e); }

/* ── Router ──────────────────────────────────────────────── */
function route_(p) {
  const action  = p.action || '';
  const payload = p.payload ? JSON.parse(p.payload) : {};

  if (action === 'ping')        return { time: nowStr_(), version: APP_VERSION };
  if (action === 'version')     return { version: APP_VERSION, time: nowStr_() };
  if (action === 'pinStatus')   return { hasPin: !!prop_().getProperty('PIN_HASH') };
  if (action === 'login')       return login_(payload.pin);
  if (action === 'loginKey')    return loginKey_(payload.key || p.key);  /* automation key */
  if (action === 'renewToken')  return renewToken_(p.token);   /* ต้องอยู่ก่อน requireToken_ */

  requireToken_(p.token);

  switch (action) {
    case 'bootstrap':         return bootstrap_();
    case 'summary':           return API_computeSummary_();
    case 'ensureColumns':     return ensureColumnsAll_();
    case 'memoryAdd':         return memoryAdd_(payload);
    case 'memoryList':        return readTable_('Memory') || [];
    case 'memorySetActive':   return memorySetActive_(payload);
    case 'setConfig':         return setConfig_(payload);
    case 'feeRulesInfo':      return feeRules_();
    case 'listTrades':        return readTable_('TRADES');
    case 'addTrade':          return addTrade_(payload);
    case 'executeOrder':      return executeOrder_(payload.id);
    case 'updateTrade':       return updateRow_('TRADES', payload);
    case 'deleteTrade':       return deleteRow_('TRADES', payload.id);
    case 'addThaiTrade':      return addThaiTrade_(payload);
    case 'updateThaiTrade':   return updateThaiTrade_(payload);
    case 'deleteThaiTrade':   return deleteRow_('THAI_TRADES', payload.id);
    case 'listCashflow':      return readTable_('CASHFLOW');
    case 'addCashflow':       return addCashflow_(payload);
    case 'updateCashflow':    return updateRow_('CASHFLOW', payload);
    case 'deleteCashflow':    return deleteRow_('CASHFLOW', payload.id);
    case 'listAccounts':      return readTable_('ACCOUNTS');
    case 'updateAccount':     return updateRow_('ACCOUNTS', payload);
    case 'addAccount':        return addAccount_(payload);
    case 'listMarket':        return [];  /* MARKET tab removed v9.4.0 */
    case 'addTicker':         return addTicker_(payload.ticker);
    case 'listSnapshot':      return readTable_('SNAPSHOT');
    case 'saveSnapshot':      return saveDailySnapshot();
    case 'updateSnapshot':    return updateRow_('SNAPSHOT', payload);   /* v9.7.2 backfill */
    case 'clearSnapshotBefore': return clearSnapshotBefore_(String((payload || {}).date || ''));   /* v9.7.3 */
    case 'listDayTrade':      return listDayTrade_();               /* v9.7.5 */
    case 'addDayTrade':       return addDayTrade_(payload);         /* v9.7.5 */
    case 'updateDayTrade':    return updateDayTrade_(payload);      /* v9.7.5 */
    case 'dayTradeUpdate':    return dayTradeUpdate_(payload);      /* v9.7.73 */
    case 'dayTradeStats':     return dayTradeStats_(payload);       /* v9.7.15 */
    case 'listTelegramLog':   return listTelegramLog_(payload);     /* v9.7.16 */
    case 'clearDayTrade': return clearDayTrade_(payload);              /* v9.7.5 */
    case 'deleteDayTrade':    return deleteDayTrade_(payload);     /* v9.7.11 */
    case 'auditAdd':          return auditAdd_(payload);          /* v9.7.4 */
    case 'auditList':         return auditList_();                 /* v9.7.4 */
    case 'auditDelete':       return deleteRow_('AUDIT', payload.id); /* v9.7.4 */
    case 'listAlerts':        return listAlertTargets_();             /* v9.7.18: เป้ารายตัว */
    case 'alertRules':        return alertRulesMerged_();            /* v9.7.18 */
    case 'saveAlertRule':     return saveAlertRule_(payload);        /* v9.7.18 */
    case 'alertTargets':      return listAlertTargets_();            /* v9.7.18 */
    case 'saveAlertTarget':   return saveAlertTarget_(payload);      /* v9.7.18 */
    case 'setTargetPrice':    return setTargetPrice_(payload);       /* v9.7.18 */
    case 'alertDiagnostics':  return alertDiagnostics_();            /* v9.7.18 */
    case 'testAlertRule':     return testAlertRule_(payload);        /* v9.7.18 */
    case 'migrateAlerts':     return migrateAlerts_(payload);        /* v9.7.18 */
    case 'saveAlert':         return saveAlert_(payload);
    case 'deleteAlert':       return deleteAlert_(payload.id);
    case 'testTelegram':      return testTelegramAlert_(payload);
    case 'previewFee':        return calcFee_(payload);
    case 'feeRecalc':         return feeRecalc_(payload);           /* v9.7.20 */
    case 'feeAudit':          return feeAudit_(payload);            /* v9.7.60 — P1 อ่านอย่างเดียว */
    case 'alertAgent':        return runAlertAgent_(payload);       /* v9.7.21 */
    case 'alertQueueList':    return alertQueueList_(payload);      /* v9.7.35 */
    case 'alertQueueSetup':   return alertQueueSetup_();            /* v9.7.35 */
    case 'systemLog':         return systemLog_(payload);           /* v9.7.37 */
    case 'cronStatus':        return { cron: lastCronInfo_(), halted: tradingHalted_(),
                                       exits_today: exitsToday_(), cap: EXIT_DAILY_CAP_,
                                       lease: cronLeaseInfo_() }; /* v9.7.37-38 */
    case 'cronReset':         return cronReset_(payload);           /* v9.7.37 */
    case 'installAlertsTrigger': return installAlertsTrigger_(payload); /* v9.7.37 */
    case 'ipoState':          return ipoState_();                   /* v9.7.39 */
    case 'ipoRule':           return ipoRuleInfo_();                /* v9.7.64 — กติกาให้หน้าเว็บ */
    case 'allocInfo':         return allocConfig_(readRealtime_());  /* v9.7.74 */
    case 'heartbeatCheck':    return heartbeatCheck_(payload);        /* v9.7.76 */
    case 'heartbeatStatus':   return heartbeatStatus_();              /* v9.7.76 */
    case 'priceGateStatus':   return priceGateStatus_();              /* v9.7.78 */
    case 'installHeartbeatTriggers': return installHeartbeatTriggers_(); /* v9.7.76 */
    case 'ipoSaveState':      return ipoSaveState_(payload);        /* v9.7.39 */
    case 'ipoScanNow':        return ipoScanServer_();              /* v9.7.40 */
    case 'previewRound':      return previewRound_(payload);         /* v9.7.41 */
    case 'installIpoTriggers': return installIpoTriggers_();        /* v9.7.40 */
    case 'watchlistList':     return listWatchlist_();              /* v9.7.36 */
    case 'watchlistAdd':      return watchlistAdd_(payload);        /* v9.7.36 */
    case 'watchlistRemove':   return watchlistRemove_(payload);     /* v9.7.36 */
    case 'watchlistSync':     return syncWatchlist_();              /* v9.7.36 */
    case 'watchlistImport':   return watchlistImport_();            /* v9.7.36 */
    case 'watchlistSeedTargets': return seedWatchlistTargets_();    /* v9.7.36 */
    case 'watchlistRestoreTargets': return watchlistRestoreTargets_(payload); /* v9.7.87 */
    case 'dayTradeExpireOld': return dayTradeExpireOld_(payload);         /* v9.7.96 */
    case 'planHitRate': return planHitRate_();                            /* v9.7.99 */
    case 'planOutcomeUpdate': return planOutcomeUpdate_(payload);           /* v9.8.0 */
    case 'ruleAutoMute': return ruleAutoMute_();                            /* v9.8.1 */
    case 'lossGuardSweep': return lossGuardSweep_(payload);                   /* v9.8.2 */
    case 'rtWatchlistRollback': return rtWatchlistRollback_();          /* v9.7.94 rollback */
    case 'realtimeEnsure':    return ensureRealtimeRow_(payload.ticker); /* v9.7.36 */
    case 'realtimeClear':     return { cleared: clearRealtimeRow_(payload.ticker) }; /* v9.7.36 */
    case 'refreshPrices':     return (typeof refreshRealtimePrices_ === 'function')
                                     ? refreshRealtimePrices_() : { ok:false, error:'ไม่พบ PriceSync.gs' }; /* v9.7.36 */
    case 'rebalance':         return rebalancePlan_({                     /* v9.7.36 */
                                apply: payload.apply, market: payload.market,
                                summary: API_computeSummary_(readRealtime_()),
                                realtime: readRealtime_(),
                                plans: listDayTrade_() });
    case 'hsScan':            return runHsScan_(payload);           /* v9.7.25 */
    case 'hsScanRows':        return hsScanRows_(payload);          /* v9.7.26 */
    case 'hsPlans':           return hsPlans_(payload);             /* v9.7.26 */
    case 'sheetRows':         return sheetRows_(payload);           /* v9.7.26 */
    case 'sheetFormulas':     return sheetFormulas_(payload);       /* v9.7.46 */
    /* ── v9.7.48 ENGINE ROUTES (มาจากไฟล์ ENGINE_*.gs) ── */
    case 'signals': {
      if (typeof getSummaryPayload_ !== 'function') throw new Error('ไม่พบ ENGINE_Signals_Code.gs ในโปรเจกต์');
      return getSummaryPayload_();
    }
    case 'signalsRefresh': {
      if (typeof buildAndSyncSignalsSheet !== 'function') throw new Error('ไม่พบ ENGINE_Signals_Code.gs ในโปรเจกต์');
      buildAndSyncSignalsSheet();
      return getSummaryPayload_();
    }
    case 'candles': {
      if (typeof getTickerChartPayload_ !== 'function') throw new Error('ไม่พบ ENGINE_Output.gs ในโปรเจกต์');
      return getTickerChartPayload_(payload.ticker);
    }
    case 'fundamentals': {
      if (typeof getFundamentalsPayload_ !== 'function') throw new Error('ไม่พบ ENGINE_Fundamental.gs ในโปรเจกต์');
      return getFundamentalsPayload_();
    }
    case 'fundamentalsSync': {
      if (typeof buildAndSyncFundamentalsSheet !== 'function') throw new Error('ไม่พบ ENGINE_Fundamental.gs ในโปรเจกต์');
      buildAndSyncFundamentalsSheet();
      return getFundamentalsPayload_();
    }
    case 'savefundamental': {
      if (typeof saveFundamental_ !== 'function') throw new Error('ไม่พบ ENGINE_Fundamental.gs ในโปรเจกต์');
      return saveFundamental_(payload);
    }
    case 'fundamentalsSetMoat': {                                    /* v9.7.56 */
      if (typeof setFundamentalMoat_ !== 'function') throw new Error('ไม่พบ setFundamentalMoat_ ใน ENGINE_Fundamental.gs');
      return setFundamentalMoat_(payload);
    }
    case 'sendfantong': {
      if (typeof sendFanTong_ !== 'function') throw new Error('ไม่พบ ENGINE_Fundamental.gs ในโปรเจกต์');
      return sendFanTong_(payload);
    }
    case 'engineTriggersInstall': {                                  /* v9.7.49 */
      const out = { signals: null, fundamentals: null };
      if (typeof enableAutoSyncTriggers === 'function') { enableAutoSyncTriggers(); out.signals = 'ok'; }
      else out.signals = 'missing enableAutoSyncTriggers';
      if (typeof enableFundamentalTrigger === 'function') { enableFundamentalTrigger(); out.fundamentals = 'ok'; }
      else out.fundamentals = 'missing enableFundamentalTrigger';
      out.triggers = ScriptApp.getProjectTriggers().map(function(t) { return t.getHandlerFunction(); });
      sysLog_('ENGINE_TRIGGERS_INSTALL', out);
      return out;
    }
    case 'engineInfo': {                                             /* v9.7.54 */
      return {
        fund: (typeof ENGINE_FUND_BUILD !== 'undefined') ? ENGINE_FUND_BUILD : 'missing-file',
        signals: (typeof ENGINE_SIGNALS_BUILD !== 'undefined') ? ENGINE_SIGNALS_BUILD : 'missing-file',
        hasSigVar: (typeof buildAndSyncFundamentalsSheet === 'function')
      };
    }
    case 'engineTriggersList': {                                     /* v9.7.49 */
      return ScriptApp.getProjectTriggers().map(function(t) {
        return { handler: t.getHandlerFunction(), id: t.getUniqueId() };
      });
    }
    case 'changePin':         return changePin_(payload.oldPin, payload.newPin);
    case 'hsSummary':         return hsSummaryDecorated_();   /* v9.7.59 — เติม verdict จาก BE */
    case 'hsSavePlan':        return hsAppendPlan_(payload);
    case 'hsSendSummary':     return hsSendSummaryTelegram_();
    case 'listTasks':         return readTable_('TASK');
    case 'addTask':           return addTask_(payload);
    default: throw new Error('ไม่รู้จักคำสั่ง: ' + action);
  }
}

/* ── Auth Helpers ────────────────────────────────────────── */
function prop_() { return PropertiesService.getScriptProperties(); }

function hash_(txt) {
  return Utilities.base64Encode(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, txt, Utilities.Charset.UTF_8)
  );
}

function login_(pin) {
  const ps  = prop_();
  const now = Date.now();
  const until = Number(ps.getProperty('LOCK_UNTIL') || 0);
  if (now < until) throw new Error('ถูกระงับชั่วคราว กรุณารออีก ' + Math.ceil((until - now) / 60000) + ' นาที');
  if (!/^\d{6}$/.test(String(pin || ''))) throw new Error('รูปแบบรหัสไม่ถูกต้อง');

  const ok = hash_(pin + ps.getProperty('PIN_SALT')) === ps.getProperty('PIN_HASH');
  if (!ok) {
    const fail = Number(ps.getProperty('FAIL_COUNT') || 0) + 1;
    ps.setProperty('FAIL_COUNT', String(fail));
    if (fail >= MAX_ATTEMPT) {
      ps.setProperty('LOCK_UNTIL', String(now + LOCK_MINUTES * 60000));
      ps.setProperty('FAIL_COUNT', '0');
      throw new Error('กรอกผิดครบ ' + MAX_ATTEMPT + ' ครั้ง ระงับ ' + LOCK_MINUTES + ' นาที');
    }
    throw new Error('รหัสไม่ถูกต้อง เหลืออีก ' + (MAX_ATTEMPT - fail) + ' ครั้ง');
  }
  ps.setProperty('FAIL_COUNT', '0');
  return { token: makeToken_(), expiresIn: TOKEN_HOURS * 3600 };
}

function makeToken_(days) {
  const hours = Number(days) > 0 ? Number(days) * 24 : TOKEN_HOURS;
  const exp = Date.now() + hours * 3600000;
  return exp + '.' + hash_(exp + '|' + prop_().getProperty('APP_SECRET')).slice(0, 32);
}

/* ── Automation Key (สำหรับงานอัตโนมัติ ไม่ต้องกรอก PIN) ──────
 *  ตั้งค่า: Project Settings → Script Properties → AUTOMATION_KEY = <ข้อความสุ่มยาว>
 *  เรียก:   action=loginKey&payload={"key":"<AUTOMATION_KEY>"}  → token อายุ 365 วัน
 *  เปลี่ยน key = token ที่ออกไปแล้วยังใช้ได้จนหมดอายุ ถ้าต้องตัดสิทธิ์ทันทีให้เปลี่ยน APP_SECRET
 * ───────────────────────────────────────────────────────────── */
const AUTO_TOKEN_DAYS = 365;

function loginKey_(key) {
  const expected = String(prop_().getProperty('AUTOMATION_KEY') || '').trim();
  if (!expected) {
    throw new Error('ยังไม่ได้ตั้ง AUTOMATION_KEY ใน Script Properties — ตั้งก่อนใช้งาน');
  }
  if (String(key || '').trim() !== expected) {
    throw new Error('Automation key ไม่ถูกต้อง');
  }
  return { token: makeToken_(AUTO_TOKEN_DAYS), expiresIn: AUTO_TOKEN_DAYS * 86400, kind: 'automation' };
}

function requireToken_(token) {
  if (!token) throw new Error('กรุณาเข้าสู่ระบบ');
  const parts = String(token).split('.');
  const exp   = Number(parts[0]);
  const sig   = parts[1];
  if (!exp || Date.now() > exp) throw new Error('บัตรผ่านหมดอายุ กรุณาเข้าสู่ระบบใหม่');
  if (sig !== hash_(exp + '|' + prop_().getProperty('APP_SECRET')).slice(0, 32))
    throw new Error('บัตรผ่านไม่ถูกต้อง');
  return true;
}

function renewToken_(oldToken) {
  if (!oldToken) throw new Error('ไม่มี token — กรุณาเข้าสู่ระบบ');

  const parts = String(oldToken).split('.');
  if (parts.length !== 2) throw new Error('รูปแบบ token ไม่ถูกต้อง');

  const exp = Number(parts[0]);
  const sig = parts[1];
  if (!exp) throw new Error('token ไม่มีข้อมูลวันหมดอายุ');

  const secret  = prop_().getProperty('APP_SECRET');
  const expect  = hash_(exp + '|' + secret).slice(0, 32);
  if (sig !== expect) throw new Error('token signature ไม่ถูกต้อง');

  const GRACE_MS = 24 * 3600 * 1000;
  const now      = Date.now();
  if (now > exp + GRACE_MS) {
    throw new Error('token หมดอายุเกิน 24 ชั่วโมง — กรุณาเข้าสู่ระบบใหม่');
  }

  return { token: makeToken_(), expiresIn: TOKEN_HOURS * 3600 };
}

function changePin_(oldPin, newPin) {
  const ps = prop_();
  if (hash_(oldPin + ps.getProperty('PIN_SALT')) !== ps.getProperty('PIN_HASH'))
    throw new Error('รหัสเดิมไม่ถูกต้อง');
  if (!/^\d{6}$/.test(String(newPin))) throw new Error('รหัสใหม่ต้องเป็นตัวเลข 6 หลัก');
  const salt = Utilities.getUuid();
  ps.setProperties({ PIN_SALT: salt, PIN_HASH: hash_(newPin + salt), APP_SECRET: Utilities.getUuid() });
  return { changed: true };
}

/* ── Sheet Utilities ─────────────────────────────────────── */
function ss_() {
  const ssid = PropertiesService.getScriptProperties().getProperty('SSID');
  return ssid ? SpreadsheetApp.openById(ssid) : SpreadsheetApp.getActiveSpreadsheet();
}

function setupSSID() {
  const id = SpreadsheetApp.getActiveSpreadsheet().getId();
  PropertiesService.getScriptProperties().setProperty('SSID', id);
  Logger.log('SSID saved: ' + id);
}

function ensureAlertsSheet_() {
  const ssc = ss_();

  /* ── v9.7.18: ALERT_TARGETS = เป้าราคารายตัว (ชื่อคอลัมน์เดิมเพื่อ FE compat) ── */
  let tg = ssc.getSheetByName('ALERT_TARGETS');
  if (!tg) {
    tg = ssc.insertSheet('ALERT_TARGETS');
    tg.appendRow(ALERT_TARGET_COLS_);
    tg.getRange(1, 1, 1, ALERT_TARGET_COLS_.length).setFontWeight('bold');
    tg.setFrozenRows(1);
  } else {
    const head = tg.getRange(1, 1, 1, Math.max(tg.getLastColumn(), 1)).getValues()[0]
                   .map(function(h) { return String(h || '').trim(); });
    let changed = false;
    ALERT_TARGET_COLS_.forEach(function(col) {
      if (head.indexOf(col) === -1) { tg.getRange(1, head.length + 1).setValue(col); head.push(col); changed = true; }
    });
    if (changed) tg.getRange(1, 1, 1, head.length).setFontWeight('bold');
  }

  /* ── ALERTS = ทะเบียนกฎ (ต้องมีคอลัมน์ RULE_ID) ── */
  const sh = ssc.getSheetByName('ALERTS');
  if (!sh) {
    const n = ssc.insertSheet('ALERTS');
    n.appendRow(ALERT_RULE_COLS_);
    n.getRange(1, 1, 1, ALERT_RULE_COLS_.length).setFontWeight('bold');
    n.setFrozenRows(1);
    return;
  }
  const rh = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0]
               .map(function(h) { return String(h || '').trim(); });
  if (rh.indexOf('RULE_ID') === -1) {
    /* ชีตแบบเก่า (รายหุ้น) — ห้ามล้างเอง ต้องรัน migrateAlerts */
    Logger.log('[ensureAlertsSheet_] ALERTS ยังเป็น schema เก่า — ต้องรัน action migrateAlerts');
    return;
  }
  let ch = false;
  ALERT_RULE_COLS_.forEach(function(col) {
    if (rh.indexOf(col) === -1) { sh.getRange(1, rh.length + 1).setValue(col); rh.push(col); ch = true; }
  });
  if (ch) sh.getRange(1, 1, 1, rh.length).setFontWeight('bold');

  /* v9.7.21 — เติมกฎที่ยังไม่มีในชีต (เช่น R-AGENT) ให้อัตโนมัติ */
  try {
    const last = sh.getLastRow();
    const ids  = last > 1
      ? sh.getRange(2, 1, last - 1, 1).getDisplayValues().map(function(r) { return String(r[0] || '').trim(); })
      : [];
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
                   .map(function(h) { return String(h || '').trim(); });
    ALERT_RULES_DEF_().forEach(function(d) {
      if (ids.indexOf(d.RULE_ID) > -1) return;
      sh.appendRow(head.map(function(h) { return d[h] === undefined ? '' : d[h]; }));
      resetRuleCache_();
    });
  } catch (e) {}
}

/* ══════════════════════════════════════════════════════════════
 *  ALERT RULES v9.7.18
 *  ALERTS = ทะเบียนกฎ (1 แถว = 1 เงื่อนไข) · ALERT_TARGETS = เป้ารายตัว
 *  แก้ค่าในชีตแล้วมีผลรอบถัดไป · ช่องว่าง = ใช้ default ในโค้ด
 * ══════════════════════════════════════════════════════════════ */

const ALERT_RULE_COLS_ = ['RULE_ID','CATEGORY','CONDITION','APPLY_TO','TICKER','THRESHOLD',
                          'COMPARE','COOLDOWN_MIN','REPEAT','ENABLED','SENT_7D','LAST_SENT_AT','NOTE'];

const ALERT_TARGET_COLS_ = ['id','ticker','type','targetBuyPrice','targetSellPrice',
                            'isBuyAlertActive','isSellAlertActive','pauseAutoAlert','note',
                            'lastAlertSentAt','updatedAt',
                            'SL20_AT','SL15_FLAG','SL12_FLAG','WATCH_FLAG','TP_AT','WL_AT','BRK52_AT'];

/* รายชื่อที่คงไว้ตอน migrate (16 ตัว: ถืออยู่ 13 + เฝ้าอยู่ 3) */
const ALERT_KEEP_TARGETS_ = ['BRK.B','SCHD','SPGP','QQQI','TSLA','SPCX','JEPI','RKLB',
                             'BKK:BDMS','BKK:TISCO','BKK:SVT','BKK:RCL','BKK:IVL',
                             'BKK:PYLON','EWY','NBIS'];

function ALERT_RULES_DEF_() {
  function r(id, cat, cond, applyTo, th, cmp, cd, rep, note) {
    return { RULE_ID: id, CATEGORY: cat, CONDITION: cond, APPLY_TO: applyTo, TICKER: '',
             THRESHOLD: th, COMPARE: cmp, COOLDOWN_MIN: cd, REPEAT: rep, ENABLED: true,
             NOTE: note || '' };
  }
  return [
    r('R-SL20',    'STOP_LOSS',    'SL_20',            'ALL_HOLDINGS',  -20, '<=', 240,  'REPEAT', 'ตัดขาดทุน -20% · ย้ำทุก 240 นาที (v9.7.35)'),
    r('R-SL15',    'STOP_LOSS',    'SL_15',            'ALL_HOLDINGS',  -15, '<=', 0,    'ONCE',   'ตัดขาดทุน -15% · ครั้งเดียว (rearm > -12%)'),
    r('R-SL12',    'STOP_LOSS',    'SL_12',            'ALL_HOLDINGS',  -12, '<=', 0,    'ONCE',   'ตัดขาดทุน -12% · ครั้งเดียว (rearm > -10%)'),
    r('R-WATCH10', 'STOP_LOSS',    'WATCH_10',         'ALL_HOLDINGS',  -10, '<=', 0,    'ONCE',   'เฝ้าระวัง -10% · ครั้งเดียว (rearm > -8%)'),
    r('R-TP40',    'TAKE_PROFIT',  'TP_40',            'ALL_HOLDINGS',   40, '>=', 60,   'REPEAT', 'ทำกำไร +40%'),
    r('R-TP50',    'TAKE_PROFIT',  'TP_50',            'ALL_HOLDINGS',   50, '>=', 60,   'REPEAT', 'ทำกำไร +50%'),
    r('R-TP60',    'TAKE_PROFIT',  'TP_60',            'ALL_HOLDINGS',   60, '>=', 60,   'REPEAT', 'ทำกำไร +60%'),
    r('R-H52',     'TAKE_PROFIT',  'NEAR_52W_HIGH',    'ALL_HOLDINGS',    5, '<=', 1440, 'REPEAT', 'ห่าง 52W High ≤5% และกำไร <40% (วันละครั้ง v9.7.35)'),
    r('R-BUYHIT',  'TARGET',       'BUY_TARGET_HIT',   'ALL_WATCHLIST',   0, '<=', 1440, 'REPEAT', 'ราคาถึงเป้าซื้อ'),
    r('R-SELLHIT', 'TARGET',       'SELL_TARGET_HIT',  'ALL_WATCHLIST',   0, '>=', 1440, 'REPEAT', 'ราคาถึงเป้าขาย'),
    r('R-WLBUY',   'WATCHLIST',    'WL_NEAR_BUY',      'ALL_WATCHLIST',   5, '<=', 60,   'REPEAT', 'เหนือเป้าซื้อไม่เกิน 5%'),
    r('R-WLSELL',  'WATCHLIST',    'WL_NEAR_SELL',     'ALL_WATCHLIST',   5, '<=', 60,   'REPEAT', 'ต่ำกว่าเป้าขายไม่เกิน 5%'),
    r('R-BREAK52', 'BREAKOUT',     'BREAK_52W_HIGH',   'ALL_HOLDINGS',    0, '>=', 1440, 'REPEAT', 'ราคาทะลุ 52W High'),
    r('R-WEIGHT',  'ALLOCATION',   'POSITION_WEIGHT',  'ALL_HOLDINGS',   10, '>=', 1440, 'REPEAT', 'น้ำหนักหุ้นตัวเดียว ≥10% ของ grandTotal'),
    r('R-ALLOC',   'ALLOCATION',   'BAND_BREACH',      'SYSTEM',          5, '>=', 1440, 'REPEAT', 'สัดส่วนเบี่ยงจาก 12/25/63 เกิน 5 จุด'),
    r('R-DTDL',    'DEADLINE',     'DAYTRADE_DUE_SOON','SYSTEM',          1, '<=', 1440, 'REPEAT', 'แผน Day Trade ครบกำหนด ≤1 วันทำการ'),
    r('R-DTAM',    'DIGEST',       'DAYTRADE_AM',      'SYSTEM',       null, null, 1440, 'REPEAT', 'สรุป Day Trade 08:45'),
    r('R-DTPM',    'DIGEST',       'DAYTRADE_PM',      'SYSTEM',       null, null, 1440, 'REPEAT', 'สรุป Day Trade 20:15'),
    r('R-IPO',     'SYSTEM',       'IPO_ALERT',        'SYSTEM',       null, null, 0,    'REPEAT', 'IPO Alert 5 ระดับ'),
    r('R-AGENT',   'SYSTEM',       'ALERT_AGENT',      'SYSTEM',       null, null, 720,  'REPEAT', 'สรุปพฤติกรรม Alert (Agent)'),
    r('R-HS',      'SIGNAL',       'HOLYSHIT_P1',      'ALL_HOLDINGS', null, null, 720,  'REPEAT', 'HolyShit P1 — MOAT>=4 · RSI<=45 · ใต้ EMA50 · MACD<Signal · RSI ขึ้น · dd<=-5%'),
    r('R-TEST',    'SYSTEM',       'TELEGRAM_TEST',    'SYSTEM',       null, null, 0,    'REPEAT', 'ทดสอบ Telegram')
  ];
}

function isTrueRaw_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }

let RULE_STATE_CACHE_ = null;
function resetRuleCache_() { RULE_STATE_CACHE_ = null; }

/** อ่านกฎจากชีต + เติม default · คืนเป็น map RULE_ID -> rule */
function ruleState_() {
  if (RULE_STATE_CACHE_) return RULE_STATE_CACHE_;
  const out = {};
  ALERT_RULES_DEF_().forEach(function(d) { out[d.RULE_ID] = d; });
  const rows = readTable_('ALERTS') || [];
  rows.forEach(function(r) {
    const id = String(r.RULE_ID || '').trim();
    if (!id || !out[id]) return;
    const d = out[id];
    const has = function(v) { return v !== '' && v !== null && v !== undefined; };
    if (has(r.THRESHOLD))   d.THRESHOLD   = Number(r.THRESHOLD);
    if (has(r.COOLDOWN_MIN)) d.COOLDOWN_MIN = Number(r.COOLDOWN_MIN);
    if (has(r.REPEAT) && r.REPEAT) d.REPEAT = String(r.REPEAT).toUpperCase();
    if (has(r.ENABLED))     d.ENABLED     = isTrueRaw_(r.ENABLED);
    if (has(r.APPLY_TO) && r.APPLY_TO) d.APPLY_TO = String(r.APPLY_TO).toUpperCase();
    if (has(r.TICKER) && r.TICKER)     d.TICKER = String(r.TICKER).toUpperCase().trim();
    if (has(r.NOTE) && r.NOTE)         d.NOTE = r.NOTE;
  });
  RULE_STATE_CACHE_ = out;
  return out;
}

function ruleOn_(r) { return !!r && isTrueRaw_(r.ENABLED); }
function ruleTh_(r, dflt) { const v = Number(r && r.THRESHOLD); return isNaN(v) ? dflt : v; }

function ruleCooldownOk_(rule, lastAt, nowMs) {
  const cd = Number(rule && rule.COOLDOWN_MIN);
  if (!cd || cd <= 0) return true;
  const t = lastAt ? new Date(lastAt).getTime() : 0;
  if (!t || isNaN(t)) return true;
  return (nowMs - t) > cd * 60000;
}

/** เขียนค่าลงคอลัมน์ของกฎ (ชีต ALERTS ใช้ RULE_ID เป็นคอลัมน์ A) */
function setRuleField_(ruleId, field, value) {
  try {
    const sh = ss_().getSheetByName('ALERTS');
    if (!sh) return false;
    const row = findRow_('ALERTS', ruleId);
    if (row < 0) return false;
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
                   .map(function(h) { return String(h || '').trim(); });
    const i = head.indexOf(field);
    if (i < 0) return false;
    sh.getRange(row, i + 1).setValue(value);
    return true;
  } catch (e) { return false; }
}

function bumpRuleSent_(ruleId) { setRuleField_(ruleId, 'LAST_SENT_AT', nowStr_()); }

/** ส่งข้อความพร้อมติด RULE_ID/TICKER/VALUE/PRICE/COOLDOWN ลง TELEGRAM_LOG */
function alertSend_(ruleId, category, ticker, value, message, meta) {
  /* v9.8.4 (D31) — รับทราบแล้ว (POSTPONE/IGNORE) → งดยิง alert */
  try { if (ackSkip_(ticker)) { sysLog_('ALERT_ACK_SKIP', { rule: ruleId, ticker: ticker }); return false; } } catch (e) {}
  const m    = meta || {};
  const rule = (RULE_STATE_CACHE_ || {})[ruleId] || {};
  const mkt  = queueMarket_(ruleId, ticker);
  const opts = {
    kind: category || 'alert', source: ruleId, ruleId: ruleId,
    ticker: ticker || '',
    value: (value === undefined || value === null) ? '' : String(value),
    price: (m.price === undefined || m.price === null) ? '' : m.price,
    cooldownMin: rule.COOLDOWN_MIN === undefined ? '' : rule.COOLDOWN_MIN,
    marketOpen: (m.marketOpen === undefined) ? null : !!m.marketOpen,
    isTest: !!m.isTest,
    market: mkt
  };
  if (opts.marketOpen === null) delete opts.marketOpen;

  /* v9.7.35 — ALERT QUEUE (ทาง B): acción ส่งทันที · ข้อมูลเข้าคิวรอรอบของตลาดนั้น */
  const immediate = !!m.isTest || !!m.immediate ||
                    !!IMMEDIATE_RULES_[String(ruleId || '').toUpperCase()];
  if (immediate) {
    sendTelegram_(message, opts);
    return true;
  }
  queueTelegram_(message, opts, mkt);
  return true;
}

/* ══════════════════════════════════════════════════════════════
 *  ALERT QUEUE v9.7.35 — outbox อยู่ใน TELEGRAM_LOG (ไม่เพิ่มชีต)
 *  คอลัมน์: 1 TIME · 4 TEXT · 6 OK · 7 RULE_ID · 8 TICKER · 9 VALUE
 *           14 STATUS (PENDING/SENT/EXPIRED/MERGED) · 15 SENT_AT · 16 MARKET (TH/US/ALL)
 * ══════════════════════════════════════════════════════════════ */

const TG_COL_STATUS_   = 14;
const TG_COL_SENT_AT_  = 15;
const TG_COL_MARKET_   = 16;
const TG_QUEUE_TTL_H_  = 72;      /* ค้างเกิน 3 วัน = EXPIRED */
const TG_QUEUE_CHARS_  = 1200;    /* เพดานท่อน "ค้างส่ง" ต่อรอบ */

/* กฎที่ต้องรู้ทันที (actionable) — นอกนั้นรอรอบ */
const IMMEDIATE_RULES_ = {
  'R-SL20': 1, 'R-SL15': 1, 'R-SL12': 1,
  'R-TP40': 1, 'R-TP50': 1, 'R-TP60': 1,
  'R-BUYHIT': 1, 'R-SELLHIT': 1, 'R-TEST': 1,
  'R-AGENT': 1   /* สั่งมือ/รายงานเฉพาะกิจ — ส่งทันที ไม่เข้า queue */
};

/** ตลาดของคิว: TH · US · ALL (ระบบ/พอร์ตทั้งก้อนไปรอบค่ำ) */
function queueMarket_(ruleId, ticker) {
  const id = String(ruleId || '').toUpperCase();
  if (id === 'R-DTDL' || id === 'R-ALLOC' || id === 'R-HS' || id === 'R-AGENT') return 'ALL';
  const t = String(ticker || '').toUpperCase();
  if (t.indexOf('BKK:') === 0) return 'TH';
  return t ? 'US' : 'ALL';
}

function queueTelegram_(message, opts, market) {
  try {
    const s  = getSettings_();
    const sh = ensureTelegramLogSheet_();
    const m  = opts || {};
    const ts = nowStr_();
    sh.appendRow([
      ts,
      String(s.telegramChatId || s.InpChatID || ''),
      String(m.kind || 'alert'),
      String(message || '').slice(0, 4000),
      String(m.source || ''),
      '',
      String(m.ruleId || ''),
      String(m.ticker || ''),
      (m.value === undefined || m.value === null) ? '' : String(m.value),
      (m.price === undefined || m.price === null) ? '' : Number(m.price),
      (m.cooldownMin === undefined || m.cooldownMin === null) ? '' : Number(m.cooldownMin),
      (m.marketOpen === undefined) ? '' : (m.marketOpen ? 'TRUE' : 'FALSE'),
      m.isTest ? 'TRUE' : 'FALSE',
      'PENDING', '', String(market || 'ALL')
    ]);
    return true;
  } catch (e) { return false; }
}

function shortStamp_(t) {
  const s = String(t || '');
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}:\d{2})/);
  return m ? (m[3] + '/' + m[2] + ' ' + m[4]) : s.slice(0, 16);
}

/** ตัด HTML/บรรทัด/เวลา ⏰ ออกจากข้อความเดิม ให้เหลือบรรทัดเดียวสั้น ๆ */
function cleanQueueText_(s) {
  return String(s || '')
    .replace(/<\/?[a-zA-Z][^>]*>/g, '')
    .replace(/⏰[^\n]*/g, '')
    .replace(/\s*\n\s*/g, ' · ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/(·\s*)+/g, '· ')
    .replace(/·\s*•\s*/g, '· ')
    .replace(/\s*·\s*$/, '')
    .trim()
    .slice(0, 220);
}

/** v9.7.69 (D6) — แปลงเวลาในชีต (Date หรือ string) เป็น yyyy-MM-dd HH:mm:ss */
function queueTimeStr_(v) {
  try {
    if (v instanceof Date && !isNaN(v.getTime())) {
      return Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm:ss');
    }
    const s = String(v || '').trim();
    if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
      const d = new Date(s);
      if (!isNaN(d.getTime())) return Utilities.formatDate(d, TZ, 'yyyy-MM-dd HH:mm:ss');
    }
    return s.slice(0, 19);
  } catch (e) { return String(v || '').slice(0, 19); }
}

/**
 * ดึงรายการ PENDING ของรอบ · คืน { text, ids, count, expired }
 * AM รับ TH · PM รับ US + ALL · รายการซ้ำ (กฎ+หุ้น+ค่าเดิม) เก็บตัวล่าสุด
 */
function drainQueue_(market, maxChars) {
  const out = { text: '', ids: [], count: 0, expired: 0 };
  let sh;
  try { sh = ensureTelegramLogSheet_(); } catch (e) { return out; }
  const last = sh.getLastRow();
  if (last < 2) return out;

  const vals = sh.getRange(2, 1, last - 1, TG_COL_MARKET_).getValues();
  const mk   = String(market || '').toUpperCase();
  const want = mk === 'TH' ? { TH: 1 } : { US: 1, ALL: 1 };
  const voidSet = voidTickerSet_();   /* v9.7.72 (D8) */
  const nowMs = Date.now();
  const ttlMs = TG_QUEUE_TTL_H_ * 3600000;
  const pick  = {};
  const order = [];
  const merged = [];

  vals.forEach(function(r, i) {
    if (String(r[13] || '').toUpperCase() !== 'PENDING') return;
    const m = String(r[15] || 'ALL').toUpperCase();
    if (!want[m]) return;
    const vt = String(r[7] || '').toUpperCase().trim();
    if (vt && voidSet[vt]) { out.expired++; try { sh.getRange(i + 2, TG_COL_STATUS_).setValue('EXPIRED'); } catch (e) {} return; }
    const row = i + 2;
    const t = new Date(queueTimeStr_(r[0]).replace(' ', 'T') + '+07:00').getTime();
    if (!isNaN(t) && nowMs - t > ttlMs) {
      out.expired++;
      try { sh.getRange(row, TG_COL_STATUS_).setValue('EXPIRED'); } catch (e) {}
      return;
    }
    const key = String(r[6] || '') + '|' + String(r[7] || '') + '|' + String(r[8] || '');
    if (pick[key]) merged.push(pick[key].row);       /* แถวเก่ากว่า = ทับด้วยตัวล่าสุด */
    else order.push(key);
    pick[key] = { row: row, time: queueTimeStr_(r[0]), rule: String(r[6] || ''),
                  ticker: String(r[7] || ''), text: String(r[3] || '') };
  });

  merged.forEach(function(row) {
    try {
      sh.getRange(row, TG_COL_STATUS_).setValue('MERGED');
      sh.getRange(row, TG_COL_SENT_AT_).setValue(nowStr_());
    } catch (e) {}
  });

  const lim = Number(maxChars) > 0 ? Number(maxChars) : TG_QUEUE_CHARS_;
  order.forEach(function(k) {
    const it   = pick[k];
    const body = cleanQueueText_(it.text);
    const line = '• [' + shortStamp_(it.time) + '] ' + it.rule +
                 (it.ticker ? ' ' + it.ticker : '') + (body ? ' — ' + body : '');
    if (out.text.length + line.length + 1 > lim) return;
    out.text += (out.text ? '\n' : '') + line;
    out.ids.push(it.row);
  });
  out.count = out.ids.length;
  return out;
}

/**
 * v9.7.68 (D5) — อ่านคิวแบบไม่เปลี่ยนสถานะ (ใช้กับ preview เท่านั้น)
 * คืน { text, count } · ตัดรายการหมดอายุออกโดยไม่เขียน EXPIRED
 */
function peekQueue_(market, maxChars) {
  const out = { text: '', count: 0 };
  let sh;
  try { sh = ensureTelegramLogSheet_(); } catch (e) { return out; }
  const last = sh.getLastRow();
  if (last < 2) return out;
  const vals = sh.getRange(2, 1, last - 1, TG_COL_MARKET_).getValues();
  const mk = String(market || '').toUpperCase();
  const want = mk === 'TH' ? { TH: 1 } : { US: 1, ALL: 1 };
  const voidSet = voidTickerSet_();   /* v9.7.72 (D8) */
  const nowMs = Date.now();
  const ttlMs = TG_QUEUE_TTL_H_ * 3600000;
  const pick = {}, order = [];
  vals.forEach(function(r) {
    if (String(r[13] || '').toUpperCase() !== 'PENDING') return;
    const m = String(r[15] || 'ALL').toUpperCase();
    if (!want[m]) return;
    const vt = String(r[7] || '').toUpperCase().trim();
    if (vt && voidSet[vt]) { out.expired++; return; }
    const t = new Date(queueTimeStr_(r[0]).replace(' ', 'T') + '+07:00').getTime();
    if (!isNaN(t) && nowMs - t > ttlMs) return;
    const key = String(r[6] || '') + '|' + String(r[7] || '') + '|' + String(r[8] || '');
    if (!pick[key]) order.push(key);
    pick[key] = { time: queueTimeStr_(r[0]), rule: String(r[6] || ''),
                  ticker: String(r[7] || ''), text: String(r[3] || '') };
  });
  const lim = Number(maxChars) > 0 ? Number(maxChars) : TG_QUEUE_CHARS_;
  order.forEach(function(k) {
    const it = pick[k];
    const body = cleanQueueText_(it.text);
    const line = '• [' + shortStamp_(it.time) + '] ' + it.rule +
                 (it.ticker ? ' ' + it.ticker : '') + (body ? ' — ' + body : '');
    if (out.text.length + line.length + 1 > lim) return;
    out.text += (out.text ? '\n' : '') + line;
    out.count++;
  });
  return out;
}

function markQueueSent_(rows) {
  if (!rows || !rows.length) return 0;
  let sh;
  try { sh = ensureTelegramLogSheet_(); } catch (e) { return 0; }
  const ts = nowStr_();
  rows.forEach(function(row) {
    try {
      sh.getRange(row, TG_COL_STATUS_).setValue('SENT');
      sh.getRange(row, TG_COL_SENT_AT_).setValue(ts);
      sh.getRange(row, 6).setValue('TRUE');
    } catch (e) {}
  });
  return rows.length;
}

/** action alertQueueList — ดูของที่ยังค้างในคิว (อ่านอย่างเดียว) */
function alertQueueList_(p) {
  const sh = ensureTelegramLogSheet_();
  const last = sh.getLastRow();
  if (last < 2) return [];
  const vals = sh.getRange(2, 1, last - 1, TG_COL_MARKET_).getValues();
  const out = [];
  vals.forEach(function(r) {
    if (String(r[13] || '').toUpperCase() !== 'PENDING') return;
    out.push({ TIME: r[0], RULE_ID: r[6], TICKER: r[7], VALUE: r[8],
               MARKET: r[15], TEXT: String(r[3] || '').slice(0, 200) });
  });
  return out.slice(-50);
}

/** action alertQueueSetup — ตั้ง cooldown ที่ตกลงกัน (รันครั้งเดียวหลัง deploy) */
function alertQueueSetup_() {
  ensureTelegramLogSheet_();
  const targets = { 'R-SL20': 240, 'R-H52': 1440, 'R-WEIGHT': 1440, 'R-ALLOC': 1440, 'R-DTDL': 1440 };
  const done = {};
  Object.keys(targets).forEach(function(id) {
    done[id] = setRuleField_(id, 'COOLDOWN_MIN', targets[id]);
  });
  resetRuleCache_();
  return { ok: true, cooldowns: targets, written: done };
}


/* ══════════════════════════════════════════════════════════════
 *  WATCHLIST MASTER + REBALANCE 2 ทาง (v9.7.36)
 *  WATCHLIST      = ชีตที่มนุษย์แก้ (ต้นทางเดียว)
 *  ALERT_TARGETS  = ปลายทางของระบบ (สร้างจาก WATCHLIST)
 *  REALTIME       = แคชราคา — ระบบสร้าง/ลบแถวให้เอง ไม่ต้องกรอกซ้ำ
 * ══════════════════════════════════════════════════════════════ */

const WATCHLIST_COLS_ = ['TICKER', 'MARKET', 'GROUP', 'TARGET_BUY', 'TARGET_SELL',
                         'MOAT', 'PRIORITY', 'ACTIVE', 'NOTE', 'UPDATED_AT'];
const RT_CAPACITY_ = 19;   /* REALTIME แถว 2..20 ต่อตลาด */

function ensureWatchlistSheet_() {
  const ssc = ss_();
  let sh = ssc.getSheetByName('WATCHLIST');
  if (!sh) {
    sh = ssc.insertSheet('WATCHLIST');
    sh.appendRow(WATCHLIST_COLS_);
    sh.getRange(1, 1, 1, WATCHLIST_COLS_.length).setFontWeight('bold');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 110);
    return sh;
  }
  const head = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0]
                 .map(function(h) { return String(h || '').trim(); });
  let changed = false;
  WATCHLIST_COLS_.forEach(function(col) {
    if (head.indexOf(col) === -1) { sh.getRange(1, head.length + 1).setValue(col); head.push(col); changed = true; }
  });
  if (changed) sh.getRange(1, 1, 1, head.length).setFontWeight('bold');
  return sh;
}

function listWatchlist_() {
  ensureWatchlistSheet_();
  return readTable_('WATCHLIST') || [];
}

function rtCols_(isTH) {
  return isTH ? { group: 17, ticker: 18, price: 19, low: 20, high: 21 }
              : { group: 11, ticker: 12, price: 13, low: 14, high: 15 };
}

/** สร้างแถว REALTIME ให้ ticker ถ้ายังไม่มี (PriceSync จะเติมราคารอบถัดไป) */
function ensureRealtimeRow_(ticker) {
  const t = String(ticker || '').toUpperCase().trim();
  if (!t) return { ok: false, error: 'ticker ว่าง' };
  const isTH = t.indexOf('BKK:') === 0;
  const c = rtCols_(isTH);
  const sh = ss_().getSheetByName(RT.SHEET);
  if (!sh) return { ok: false, error: 'ไม่พบชีต REALTIME' };
  const vals = sh.getRange(2, c.ticker, RT_CAPACITY_, 1).getDisplayValues();
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim().toUpperCase() === t) return { ok: true, row: i + 2, created: false };
  }
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim()) continue;
    sh.getRange(i + 2, c.ticker).setValue(t);
    return { ok: true, row: i + 2, created: true };
  }
  return { ok: false, error: 'REALTIME เต็ม ' + RT_CAPACITY_ + ' แถว (' + (isTH ? 'TH' : 'US') + ') — ลบตัวที่ไม่ใช้ก่อน' };
}

function clearRealtimeRow_(ticker) {
  const t = String(ticker || '').toUpperCase().trim();
  if (!t) return false;
  const isTH = t.indexOf('BKK:') === 0;
  const c = rtCols_(isTH);
  const sh = ss_().getSheetByName(RT.SHEET);
  if (!sh) return false;
  const vals = sh.getRange(2, c.ticker, RT_CAPACITY_, 1).getDisplayValues();
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim().toUpperCase() !== t) continue;
    sh.getRange(i + 2, c.group, 1, 5).clearContent();
    return true;
  }
  return false;
}

function heldSet_() {
  const out = {};
  try {
    const s = API_computeSummary_(readRealtime_());
    (s.positions || []).forEach(function(p) { out[String(p.ticker).toUpperCase()] = 1; });
    (s.thaiPositions || []).forEach(function(p) { out[String(p.ticker).toUpperCase()] = 1; });
  } catch (e) {}
  return out;
}

/** นำเข้าจาก ALERT_TARGETS ที่เป็น type WATCHLIST ขึ้นเป็น master (รันครั้งเดียวตอนเปิดใช้) */
function watchlistImport_() {
  ensureWatchlistSheet_();
  const rr = rrMap_();
  const tg = readTable_('ALERT_TARGETS') || [];
  let n = 0;
  tg.forEach(function(a) {
    const t = String(a.ticker || '').toUpperCase().trim();
    if (!t) return;
    if (String(a.type || '').toUpperCase() !== 'WATCHLIST') return;
    if (findRow_('WATCHLIST', t) > 0) return;
    appendObj_('WATCHLIST', {
      TICKER: t,
      MARKET: t.indexOf('BKK:') === 0 ? 'TH' : 'US',
      GROUP: '',
      TARGET_BUY:  Number(a.targetBuyPrice) || 0,
      TARGET_SELL: Number(a.targetSellPrice) || 0,
      MOAT: (rr[t] && rr[t].moat) || 0,
      PRIORITY: 0,
      ACTIVE: true,
      NOTE: String(a.note || ''),
      UPDATED_AT: nowStr_()
    });
    n++;
  });
  return { imported: n, total: listWatchlist_().length };
}

/** WATCHLIST → ALERT_TARGETS (ทางเดียว) · สร้าง/ลบแถว REALTIME ให้เอง */
function syncWatchlist_() {
  ensureAlertsSheet_();
  const wl = listWatchlist_().filter(function(w) { return isTrueRaw_(w.ACTIVE); });
  const keep = {};
  let added = 0, updated = 0, removed = 0;
  let rtError = '';

  wl.forEach(function(w) {
    const t = String(w.TICKER || '').toUpperCase().trim();
    if (!t) return;
    keep[t] = true;
    const rt = ensureRealtimeRow_(t);
    if (rt.ok === false && !rtError) rtError = rt.error;
    const before = findTarget_(t);
    saveAlertTarget_({
      ticker: t, type: 'WATCHLIST',
      /* v9.7.87 — เป้า 0/ว่าง ต้องไม่ทับเป้าเดิมใน ALERTS */
      buy: (Number(w.TARGET_BUY) > 0) ? Number(w.TARGET_BUY) : undefined,
      sell: (Number(w.TARGET_SELL) > 0) ? Number(w.TARGET_SELL) : undefined,
      note: String(w.NOTE || '')
    });
    if (before) updated++; else added++;
  });

  const held = heldSet_();
  (readTable_('ALERT_TARGETS') || []).forEach(function(a) {
    const t = String(a.ticker || '').toUpperCase().trim();
    if (String(a.type || '').toUpperCase() !== 'WATCHLIST') return;
    if (keep[t]) return;
    deleteRow_('ALERT_TARGETS', a.id);
    removed++;
    if (!held[t]) clearRealtimeRow_(t);
  });

  /* v9.7.56 — WATCHLIST.MOAT เป็นสำเนาที่ sync จาก FUNDAMENTALS (แหล่งจริงเพียงแหล่งเดียว) */
  let moatSynced = 0;
  try {
    const fm = fundMoatMap_();
    const wsh = ss_().getSheetByName('WATCHLIST');
    if (wsh && wsh.getLastRow() > 1) {
      const wrows = wsh.getRange(1, 1, wsh.getLastRow(), wsh.getLastColumn()).getValues();
      const wh = wrows.shift().map(function(h) { return String(h).trim().toUpperCase(); });
      const iT = wh.indexOf('TICKER'), iM = wh.indexOf('MOAT');
      if (iT > -1 && iM > -1) {
        wrows.forEach(function(r, i) {
          const t = String(r[iT] || '').toUpperCase().trim();
          if (!t || !fm[t]) return;
          const want = Number(fm[t].moat) || 0;
          if ((Number(r[iM]) || 0) === want) return;
          wsh.getRange(i + 2, iM + 1).setValue(want);
          moatSynced++;
        });
      }
    }
  } catch (e) {}

  return { synced: Object.keys(keep).length, added: added, updated: updated,
           removed: removed, moat_updated: moatSynced, realtime_error: rtError };
}

/** เพิ่ม/แก้หุ้นใน WATCHLIST แล้ว sync ทันที */
function watchlistAdd_(p) {
  p = p || {};
  let t = String(p.ticker || '').trim().toUpperCase();
  if (!t) throw new Error('ต้องระบุ ticker');
  const wantTH = String(p.market || '').toUpperCase() === 'TH' || t.indexOf('BKK:') === 0;
  if (wantTH && t.indexOf('BKK:') !== 0) t = 'BKK:' + t;
  const market = wantTH ? 'TH' : 'US';
  ensureWatchlistSheet_();
  const exist = findRow_('WATCHLIST', t) > 0;
  const row = {
    id: t,
    TICKER: t, MARKET: market, GROUP: String(p.group || ''),
    TARGET_BUY: Number(p.buy) || 0, TARGET_SELL: Number(p.sell) || 0,
    MOAT: Number(p.moat) || 0, PRIORITY: Number(p.priority) || 0,
    ACTIVE: (p.active === undefined) ? true : isTrueRaw_(p.active),
    NOTE: String(p.note || ''), UPDATED_AT: nowStr_()
  };
  if (exist) {
    /* v9.7.88 (D19) — เพิ่ม ticker ซ้ำต้องไม่ลบเป้า/MOAT/GROUP/NOTE: เขียนเฉพาะฟิลด์ที่ส่งมาจริง */
    const has = function(v) { return v !== undefined && v !== null && v !== ''; };
    const upd = { id: t, TICKER: t, UPDATED_AT: nowStr_() };
    if (has(p.group))    upd.GROUP = String(p.group);
    if (has(p.buy))      upd.TARGET_BUY = Number(p.buy) || 0;
    if (has(p.sell))     upd.TARGET_SELL = Number(p.sell) || 0;
    if (has(p.moat))     upd.MOAT = Number(p.moat) || 0;
    if (has(p.priority)) upd.PRIORITY = Number(p.priority) || 0;
    if (p.active !== undefined) upd.ACTIVE = isTrueRaw_(p.active);
    if (has(p.note))     upd.NOTE = String(p.note);
    updateRow_('WATCHLIST', upd);
  } else {
    appendObj_('WATCHLIST', row);
  }
  const rt = ensureRealtimeRow_(t);
  /* p.sync=false = เตรียมข้อมูลหลายตัวแล้วค่อย sync ครั้งเดียว (ประหยัดเวลา) */
  const doSync = (p.sync === undefined) ? true : isTrueRaw_(p.sync);
  const syn = doSync ? syncWatchlist_() : { synced: 0, added: 0, updated: 0, removed: 0 };
  return { ok: rt.ok !== false, ticker: t, existed: exist, realtime: rt,
           synced: syn.synced, error: rt.ok === false ? rt.error : undefined };
}

function watchlistRemove_(p) {
  p = p || {};
  const t = String(p.ticker || '').trim().toUpperCase();
  if (!t) throw new Error('ต้องระบุ ticker');
  ensureWatchlistSheet_();
  const row = findRow_('WATCHLIST', t);
  if (row > 0) ss_().getSheetByName('WATCHLIST').deleteRow(row);
  const syn = syncWatchlist_();
  return { removed: row > 0, ticker: t, synced: syn.synced, cleaned: syn.removed };
}

/**
 * v9.7.87 (D18) — กู้เป้าซื้อ/ขายของ WATCHLIST ที่ว่าง
 * ลำดับ: 1) ALERT_TARGETS ของ ticker เดิม  2) 52W low x 1.05 / high x 0.95
 * payload {apply:true} เท่านั้นจึงเขียนชีต · ไม่ส่ง = dry-run
 */
function watchlistRestoreTargets_(p) {
  p = p || {};
  const apply = isTrueRaw_(p.apply);
  const al = readTable_('ALERT_TARGETS') || [];
  const at = {};
  al.forEach(function(a) {
    const t = String(a.ticker || '').toUpperCase().trim();
    if (t) at[t] = a;
  });
  let rt = {};
  try { rt = readRealtime_(); } catch (e) {}
  const stats = rt.stats52 || {};
  const rowsOut = [];
  listWatchlist_().forEach(function(w) {
    const t = String(w.TICKER || '').toUpperCase().trim();
    if (!t) return;
    const curBuy = Number(w.TARGET_BUY) || 0, curSell = Number(w.TARGET_SELL) || 0;
    let buy = curBuy, sell = curSell, srcBuy = '', srcSell = '';
    const a = at[t] || {};
    if (!buy && Number(a.targetBuyPrice) > 0) { buy = Number(a.targetBuyPrice); srcBuy = 'alert'; }
    if (!sell && Number(a.targetSellPrice) > 0) { sell = Number(a.targetSellPrice); srcSell = 'alert'; }
    const st = stats[t] || {};
    if (!buy && Number(st.low52) > 0) { buy = r2_(Number(st.low52) * 1.05); srcBuy = 'low52x1.05'; }
    if (!sell && Number(st.high52) > 0) { sell = r2_(Number(st.high52) * 0.95); srcSell = 'high52x0.95'; }
    if (buy !== curBuy || sell !== curSell) {
      if (apply) updateRow_('WATCHLIST', { id: t, TARGET_BUY: buy, TARGET_SELL: sell, UPDATED_AT: nowStr_() });
      rowsOut.push({ ticker: t, beforeBuy: curBuy, afterBuy: buy, srcBuy: srcBuy,
                     beforeSell: curSell, afterSell: sell, srcSell: srcSell });
    }
  });
  if (apply) { try { syncWatchlist_(); } catch (e) {} }
  return { applied: apply, wouldUpdate: rowsOut.length, rows: rowsOut };
}

/** เติมเป้าซื้อ/ขายจาก 52W เมื่อยังว่าง: buy = low×1.05 · sell = high×0.95 */
function seedWatchlistTargets_() {
  const rt = readRealtime_();
  const out = [];
  listWatchlist_().forEach(function(w) {
    const t = String(w.TICKER || '').toUpperCase().trim();
    if (!t) return;
    const st = (rt.stats52 || {})[t] || {};
    const px = Number((rt.priceMap || {})[t]) || 0;
    const low = Number(st.low52) || 0, high = Number(st.high52) || 0;
    let buy  = Number(w.TARGET_BUY) || 0;
    let sell = Number(w.TARGET_SELL) || 0;
    if (!buy  && low  > 0) buy  = r2_(low * 1.05);
    if (!sell && high > 0) sell = r2_(high * 0.95);
    const changed = (buy !== (Number(w.TARGET_BUY) || 0)) || (sell !== (Number(w.TARGET_SELL) || 0));
    if (changed) {
      updateRow_('WATCHLIST', {
        id: t, TICKER: t, MARKET: String(w.MARKET || (t.indexOf('BKK:') === 0 ? 'TH' : 'US')),
        TARGET_BUY: buy, TARGET_SELL: sell, UPDATED_AT: nowStr_()
      });
    }
    out.push({ ticker: t, price: r2_(px), low52: r2_(low), high52: r2_(high),
               targetBuy: buy, targetSell: sell, changed: changed });
  });
  syncWatchlist_();
  return out;
}

/* ── REBALANCE 2 ทาง (6 สถานะ) ─────────────────────────────── */

const RB_CFG_ = { cashPct: 12, thPct: 25, usPct: 63, tol: 5, minBuyTHB: 1000 };

/* v9.7.39 — IPO: ระดับที่ใช้ได้ + เพดาน */
const IPO_LEVEL_RANK_     = { WATCH: 0, ZONE: 1, SETUP: 2, TRIGGER: 3 };
const IPO_STATE_MAX_MS_   = 24 * 3600 * 1000;
const IPO_MAX_PER_WEEK_   = 1;
const IPO_MAX_CONCURRENT_ = 2;

function ipoSaveState_(p) {
  p = p || {};
  const items = Array.isArray(p.items) ? p.items.slice(0, 60) : [];
  const clean = items.map(function(x) {
    const t = String(x.ticker || '').toUpperCase().trim();
    return { ticker: t,
             market: t.indexOf('BKK:') === 0 ? 'TH' : 'US',
             level: String(x.level || 'NONE').toUpperCase(),
             price: Number(x.price) || 0, rsi: Number(x.rsi) || 0, dd: Number(x.dd) || 0 };
  }).filter(function(x) { return x.ticker; });

  /* v9.7.44 — รวมกับของเดิม: ไม่ลบ adv20 ที่ BE คำนวณไว้ และไม่ทิ้งตัวที่ FE ไม่ได้สแกนรอบนี้ */
  const prev = ipoState_();
  const map = {};
  (prev.items || []).forEach(function(x) {
    const k = String(x.ticker || '').toUpperCase();
    if (k) map[k] = x;
  });
  clean.forEach(function(x) {
    const old = map[x.ticker];
    if (old) {
      /* v9.7.64 — หน้าเว็บส่งมาแค่ 6 ฟิลด์: พาค่าที่ BE คำนวณไว้ต่อ ไม่ให้หาย */
      ['adv20', 'initMax', 'fib50', 'fib618', 'pivotLow', 'ipoPrice',
       'c1', 'c2', 'c3', 'c4', 'c5', 'divInfo', 'anchor'].forEach(function(k) {
        const v = x[k];
        if ((v === undefined || v === null || v === '') && old[k] !== undefined) x[k] = old[k];
      });
      if (!x.adv20 && old.adv20) x.adv20 = old.adv20;
      if (!x.src && old.src === 'BE') x.src = 'BE';
    }
    map[x.ticker] = x;
  });
  const all = Object.keys(map).map(function(k) { return map[k]; });

  const rec = { ts: Date.now(), at: nowStr_(), items: all };
  try { prop_().setProperty('IPO_STATE', JSON.stringify(rec)); } catch (e) {}
  return { saved: clean.length, total: all.length, at: rec.at };
}

function ipoState_() {
  let rec = null;
  try { rec = JSON.parse(prop_().getProperty('IPO_STATE') || 'null'); } catch (e) { rec = null; }
  const rule = ipoRuleInfo_();   /* v9.7.64 — ให้หน้าเว็บอ่านกติกาจริงไปใช้ */
  if (!rec || !Array.isArray(rec.items)) return { fresh: false, at: '', ts: 0, age_ms: null, items: [], rule: rule };
  const age = Date.now() - (Number(rec.ts) || 0);
  return { fresh: age <= IPO_STATE_MAX_MS_, at: rec.at || '', ts: Number(rec.ts) || 0,
           age_ms: age, items: rec.items, rule: rule };
}

/** v9.7.72 (D8) — ticker ที่มีแผนติดธง PARTIAL/IGNORE · ใช้กรองคิวแจ้งเตือน */
function voidTickerSet_() {
  const out = {};
  try {
    (readTable_('DAY_TRADE') || []).forEach(function(p) {
      if (!isVoidRow_(p)) return;
      const t = String(p.TICKER || '').toUpperCase().trim();
      if (t) out[t] = 1;
    });
  } catch (e) {}
  return out;
}

/** v9.7.71 — อ่านธง PARTIAL/IGNORE ของแถว DAY_TRADE · คืน 'PARTIAL' | 'IGNORE' | '' */
function voidFlagOf_(p) {
  const v = String((p && p['PARTIAL/IGNORE']) || '').toUpperCase().trim();
  return (v === 'PARTIAL' || v === 'IGNORE' || v === 'POSTPONE') ? v : '';
}

/** true = แถวนี้ถูกปิดด้วยธง (ไม่ดำเนินการต่อ) */
function isVoidRow_(p) { return voidFlagOf_(p) !== ''; }

/** v9.8.4 (D31) — ticker ที่พี่อู POSTPONE/IGNORE (7 วัน) = รับทราบแล้ว → งดแสดง Risk Monitor + งด alert */
function ackTickers_() {
  const out = {};
  try {
    (readTable_('DAY_TRADE') || []).forEach(function(p) {
      const f = voidFlagOf_(p);
      if (f !== 'POSTPONE' && f !== 'IGNORE') return;
      const t = String(p.TICKER || '').toUpperCase().trim();
      if (t) out[t] = 1;
    });
  } catch (e) {}
  return Object.keys(out);
}
function ackSkip_(ticker) {
  const t = String(ticker || '').toUpperCase().trim();
  return !!t && ackTickers_().indexOf(t) > -1;
}

function ipoCountSince_(ms) {  const cut = Date.now() - ms;
  let rows = [];
  try { rows = readTable_('DAY_TRADE') || []; } catch (e) { rows = []; }
  return rows.filter(function(p) {
    if (String(p.NOTE || '').indexOf('[AUTO:IPO]') === -1) return false;
    const st = String(p.STATUS || '').toUpperCase();
    if (st !== 'PLANNED' && st !== 'RECORDED') return false;
    if (isVoidRow_(p)) return false;   /* v9.7.71 — ธงปิดแล้วไม่กินโควตา */
    const t = new Date(String(p.DATE || '').replace(' ', 'T') + '+07:00').getTime();
    return !isNaN(t) && t >= cut;
  });
}

function ipoOpenCount_() { return ipoCountSince_(7 * 86400000).length; }

/* ── v9.7.40 — สแกน IPO ฝั่งเซิร์ฟเวอร์ (ไม่ต้องเปิดเบราว์เซอร์) ── */

const IPO_SCAN_PEAK_ = 40;   /* แท่งย้อนหลังสำหรับหา peak */
const IPO_ADV_WIN_    = 20;   /* จำนวนแท่งสำหรับ ADV20 */
const IPO_ADV_MAX_PCT_ = 5;   /* ไม้ต้องไม่เกิน 5% ของ ADV20 */
const IPO_RSI_MAX_    = 70;   /* v9.7.43 — RSI เกินนี้ = overbought ข้าม */

/** ค่ามัธยฐานของมูลค่าซื้อขายต่อแท่ง (volume × close) */
function ipoAdv20_(bars, win) {
  const n = Array.isArray(bars) ? bars.length : 0;
  const w = Number(win) > 0 ? Number(win) : IPO_ADV_WIN_;
  if (n < w) return 0;
  const vals = [];
  for (let i = n - w; i < n; i++) {
    const v = Number(bars[i].volume) || 0;
    const c = Number(bars[i].close) || 0;
    if (v > 0 && c > 0) vals.push(v * c);
  }
  if (vals.length < Math.ceil(w * 0.8)) return 0;   /* ข้อมูลไม่พอ 80% ของหน้าต่าง */
  vals.sort(function(a, b) { return a - b; });
  const mid = Math.floor(vals.length / 2);
  return vals.length % 2 ? vals[mid] : (vals[mid - 1] + vals[mid]) / 2;
}

/* ============================================================================
 * v9.7.62 — IPO ตามโมเดลต้นทาง `NOTES/MyAssets_IPO.html`
 * F3: fib = initMax × (1 − p) · ยอดมาจาก 40 แท่งแรกหลัง IPO (ไม่ใช่ 40 แท่งท้าย)
 * เงื่อนไข C1–C5 · ระดับ WATCH → ZONE → SETUP → TRIGGER
 * ============================================================================ */

const IPO_RULE_ = {
  fibMin: 0.50, fibDeep: 0.618, rsiP: 9, rsiOS: 30, rsiCF: 35,
  rsiLB: 10, piv: 3, mf: 12, ms: 26, mg: 9, peakWin: 40
};

/**
 * v9.7.64 — อ่านกติกา IPO จากชีต CONFIG (section SETTINGS)
 * คีย์: ipoFibMin · ipoFibDeep · ipoPeakWin · ipoRsiP · ipoRsiOS · ipoRsiCF · ipoRsiLB · ipoPivot
 * รับค่าเปอร์เซ็นต์ได้ทั้งแบบ 50 และ 0.5
 */
function ipoRule_() {
  const s = getSettings_() || {};
  const num = function(k, d) {
    const n = Number(s[k]);
    return (s[k] === undefined || s[k] === null || String(s[k]).trim() === '' || isNaN(n)) ? d : n;
  };
  const pct = function(k, d) { const v = num(k, d); return v > 1 ? v / 100 : v; };
  return {
    fibMin:  pct('ipoFibMin',  IPO_RULE_.fibMin),
    fibDeep: pct('ipoFibDeep', IPO_RULE_.fibDeep),
    peakWin: num('ipoPeakWin', IPO_RULE_.peakWin),
    rsiP:    num('ipoRsiP',    IPO_RULE_.rsiP),
    rsiOS:   num('ipoRsiOS',   IPO_RULE_.rsiOS),
    rsiCF:   num('ipoRsiCF',   IPO_RULE_.rsiCF),
    rsiLB:   num('ipoRsiLB',   IPO_RULE_.rsiLB),
    piv:     num('ipoPivot',   IPO_RULE_.piv),
    mf: IPO_RULE_.mf, ms: IPO_RULE_.ms, mg: IPO_RULE_.mg
  };
}

/** ค่าที่ใช้แสดงผล/ส่งให้หน้าเว็บ — เปอร์เซ็นต์แบบอ่านง่าย */
function ipoRuleInfo_() {
  const r = ipoRule_();
  return { fibMin: r2_(r.fibMin * 100), fibDeep: r2_(r.fibDeep * 100),
           peakWin: r.peakWin, rsiP: r.rsiP, rsiOS: r.rsiOS, rsiCF: r.rsiCF,
           rsiLB: r.rsiLB, pivot: r.piv };
}

/** RSI แบบ Wilder คืนเป็นรายแท่ง (null ช่วงต้น) */
function ipoRsiSeries_(closes, n) {
  const out = new Array(closes.length).fill(null);
  if (closes.length <= n) return out;
  let g = 0, l = 0;
  for (let i = 1; i <= n; i++) {
    const d = closes[i] - closes[i - 1];
    if (d > 0) g += d; else l -= d;
  }
  g /= n; l /= n;
  out[n] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
  for (let i = n + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    g = (g * (n - 1) + (d > 0 ? d : 0)) / n;
    l = (l * (n - 1) + (d < 0 ? -d : 0)) / n;
    out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
  }
  return out;
}

function ipoEmaSeries_(arr, n) {
  const out = new Array(arr.length).fill(null);
  if (arr.length < n) return out;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += arr[i];
  let prev = sum / n;
  out[n - 1] = prev;
  const k = 2 / (n + 1);
  for (let i = n; i < arr.length; i++) {
    prev = arr[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

/** เส้น MACD (ไม่มี signal/hist เพราะ C4 ใช้เส้น MACD ตามโมเดล) */
function ipoMacdLine_(closes, f, s) {
  const ef = ipoEmaSeries_(closes, f);
  const es = ipoEmaSeries_(closes, s);
  return closes.map(function(_, i) {
    return (ef[i] !== null && es[i] !== null) ? ef[i] - es[i] : null;
  });
}

/** Pivot low แบบต้องมี k แท่งซ้าย-ขวายืนยัน (ช้ากว่าจริง k แท่ง ตามโมเดล) */
function ipoPivotLows_(bars, k) {
  const out = [];
  for (let i = k; i < bars.length - k; i++) {
    const l = Number(bars[i].low) || 0;
    if (!(l > 0)) continue;
    let ok = true;
    for (let j = i - k; j <= i + k; j++) {
      if (j === i) continue;
      if ((Number(bars[j].low) || 0) < l) { ok = false; break; }
    }
    if (ok) out.push(i);
  }
  return out;
}

/** คำนวณระดับ IPO ตามโมเดล: คืนระดับ + เงื่อนไข C1–C5 + ระดับราคา */
function ipoServerLevel_(bars, ipoPrice, ipoDate) {
  const all = Array.isArray(bars) ? bars : [];
  if (!all.length || !(ipoPrice > 0)) return null;

  /* ตัดแท่งก่อนวัน IPO ออก เพื่อให้ยอดอ้างอิงเป็นยอดหลัง IPO จริง */
  let list = all;
  const dk = String(ipoDate || '').slice(0, 10);
  if (dk) {
    const filtered = all.filter(function(b) {
      const t = String(b.time || b.date || '').slice(0, 10);
      return t === '' || t >= dk;
    });
    if (filtered.length >= 30) list = filtered;
  }

  const n = list.length;
  if (!n) return null;
  const price = Number(list[n - 1].close) || 0;
  if (!(price > 0)) return null;

  const rule = ipoRule_();   /* v9.7.64 — อ่านจาก CONFIG ไม่ hardcode */
  const wn = Math.min(rule.peakWin, n);
  let pk = 0;
  for (let i = 1; i < wn; i++) {
    if ((Number(list[i].high) || 0) > (Number(list[pk].high) || 0)) pk = i;
  }
  const initMax = Number(list[pk].high) || 0;
  if (!(initMax > 0)) return null;

  const c1 = price < ipoPrice;
  const ddPct = (initMax - price) / initMax;          /* 0..1 */
  const fib50  = initMax * (1 - rule.fibMin);
  const fib618 = initMax * (1 - rule.fibDeep);
  const c2 = ddPct >= rule.fibMin;

  const closes = list.map(function(b) { return Number(b.close) || 0; });
  const R = ipoRsiSeries_(closes, rule.rsiP);
  const L = closes.length - 1;
  const rNow = R[L], rPrev = R[L - 1];
  const recentOS = R.slice(Math.max(0, closes.length - rule.rsiLB))
                    .some(function(v) { return v !== null && v < rule.rsiOS; });
  const c3 = recentOS && rNow !== null && rNow > rule.rsiCF &&
             rNow > (rPrev === null ? -1 : rPrev);

  const macdLine = ipoMacdLine_(closes, rule.mf, rule.ms);
  const pl = ipoPivotLows_(list, rule.piv).filter(function(i) { return i > pk; });
  let c4 = false, divInfo = 'ยังไม่พบ Pivot Low ครบ 2 จุด';
  if (pl.length >= 2) {
    const a = pl[pl.length - 2], b = pl[pl.length - 1];
    const lowerLow = (Number(list[b].low) || 0) < (Number(list[a].low) || 0);
    const higherMom = macdLine[b] !== null && macdLine[a] !== null && macdLine[b] > macdLine[a];
    const fresh = (L - b) <= rule.piv + 5;
    c4 = lowerLow && higherMom && fresh;
    divInfo = 'Low ' + r2_(list[a].low) + '→' + r2_(list[b].low) +
              ' | MACD ' + (macdLine[a] === null ? '-' : r2_(macdLine[a])) +
              '→' + (macdLine[b] === null ? '-' : r2_(macdLine[b])) +
              (fresh ? '' : ' (เก่าเกินไป)');
  }
  const lastPivotLow = pl.length ? (Number(list[pl[pl.length - 1]].low) || 0) : 0;

  let recentLow = Infinity, priorLow = Infinity;
  for (let i = Math.max(0, n - 3); i < n; i++) recentLow = Math.min(recentLow, Number(list[i].low) || Infinity);
  for (let i = Math.max(0, n - 13); i < n - 3; i++) priorLow = Math.min(priorLow, Number(list[i].low) || Infinity);
  const c5 = isFinite(recentLow) && isFinite(priorLow) && recentLow >= priorLow &&
             price > (Number(list[n - 2].close) || 0);

  let level = 'NONE';
  if (c1) level = 'WATCH';
  if (c1 && c2) level = 'ZONE';
  if (c1 && c2 && (c3 || c4)) level = 'SETUP';
  if (c1 && c2 && c3 && c4 && c5) level = 'TRIGGER';

  return {
    price: r2_(price), dd: r2_(ddPct * 100), initMax: r2_(initMax),
    fib50: r2_(fib50), fib618: r2_(fib618), ipoPrice: r2_(ipoPrice),
    level: level, c1: c1, c2: c2, c3: c3, c4: c4, c5: c5,
    rsi: rNow === null ? 0 : r2_(rNow),
    rsiPrev: rPrev === null ? 0 : r2_(rPrev),
    pivotLow: r2_(lastPivotLow), divInfo: divInfo,
    peakIdx: pk, bars: n, anchor: dk || 'all'
  };
}

/** สแกนทั้ง IPO list · merge กับ state เดิมโดยเก็บระดับสูงสุดต่อ ticker */
function ipoScanServer_() {
  const list = getIPOList_() || [];
  const prev = ipoState_();
  const rank = IPO_LEVEL_RANK_;
  const merged = {};
  (prev.items || []).forEach(function(x) { merged[String(x.ticker).toUpperCase()] = x; });

  let ok = 0;
  const failed = [];
  const fresh = [];

  list.forEach(function(it) {
    const t = String(it.ticker || '').toUpperCase().trim();
    const ipoPrice = Number(it.ipoPrice) || 0;
    if (!t || !(ipoPrice > 0)) return;
    const market = t.indexOf('BKK:') === 0 ? 'TH' : 'US';
    let bars = null;
    try {
      const sym = (typeof yahooSymbol_ === 'function') ? yahooSymbol_(t, market) : t;
      bars = getIPOChartData_(sym);
    } catch (e) { failed.push(t); return; }
    const lv = ipoServerLevel_(bars, ipoPrice, it.ipoDate);   /* v9.7.62 — ส่งวัน IPO */
    if (!lv) { failed.push(t); return; }
    ok++;
    const adv = ipoAdv20_(bars, IPO_ADV_WIN_);
    fresh.push({ ticker: t, market: market, level: lv.level, price: lv.price,
                 rsi: lv.rsi, dd: lv.dd, src: 'BE', adv20: r2_(adv),
                 initMax: lv.initMax, fib50: lv.fib50, fib618: lv.fib618,
                 ipoPrice: ipoPrice, pivotLow: lv.pivotLow,
                 c1: lv.c1, c2: lv.c2, c3: lv.c3, c4: lv.c4, c5: lv.c5,
                 divInfo: lv.divInfo, anchor: lv.anchor });
  });

  fresh.forEach(function(x) {
    const old = merged[x.ticker];
    if (old) {
      /* v9.7.63 — BE เป็นเจ้าของข้อมูล: ผลสแกนใหม่ทับของเดิมเสมอ
         ของเดิมเก็บระดับที่สูงกว่าไว้ ทำให้ผลใหม่ที่เข้มกว่าถูกทิ้งและข้อมูลค้าง */
      if (!x.adv20 && old.adv20) x.adv20 = old.adv20;   /* ไม่ให้ adv20 หาย */
    }
    merged[x.ticker] = x;
  });

  const items = Object.keys(merged).map(function(k) { return merged[k]; });
  const rec = { ts: Date.now(), at: nowStr_(), source: 'BE', items: items };
  try { prop_().setProperty('IPO_STATE', JSON.stringify(rec)); } catch (e) {}

  const zone = items.filter(function(x) { return (rank[x.level] || 0) >= 1; }).length;
  sysLog_('IPO_SCAN', { scanned: list.length, ok: ok, failed: failed.length, zone: zone });
  return { scanned: list.length, ok: ok, failed: failed, total: items.length, zone: zone };
}

/** ตั้ง trigger สแกน IPO 08:15 และ 19:45 (ก่อนรอบเทรด) */
function installIpoTriggers_() {
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (t.getHandlerFunction() === 'ipoScanServer_') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('ipoScanServer_').timeBased().atHour(8).nearMinute(15).everyDays(1).inTimezone(TZ).create();
  ScriptApp.newTrigger('ipoScanServer_').timeBased().atHour(19).nearMinute(45).everyDays(1).inTimezone(TZ).create();
  sysLog_('IPO_TRIGGER_INSTALL', { at: ['08:15', '19:45'] });
  return { installed: 2, at: ['08:15', '19:45'] };
}

function rbState_(s) {
  s = s || {};
  const nw   = Number(s.netWorthTHB) || 0;
  const cash = (Number(s.totalGroup1THB) || 0) + (Number(s.walletsTotalTHB) || 0);
  const th   = Number(s.thaiMarketTHB) || 0;
  const us   = Number(s.usInvestTHB) || 0;
  const p    = function(v) { return nw > 0 ? v / nw * 100 : 0; };
  return { nw: nw, cash: cash, th: th, us: us, pCash: p(cash), pTH: p(th), pUS: p(us) };
}

/* ============================================================================
 * v9.7.58 — N2: SIGNALS เป็นเงื่อนไขเสริมของ planner
 * ============================================================================ */

/** อ่านแท็บ SIGNALS เป็น { TICKER: {signal, priority, score, rsi, trend} } */
function signalsTechMap_() {
  const out = {};
  try {
    const sh = ss_().getSheetByName('SIGNALS');
    if (!sh || sh.getLastRow() < 2) return out;
    const values = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
    const head = values.shift().map(function(h) { return String(h).trim(); });
    const iT  = head.indexOf('Ticker');
    const iS  = head.indexOf('Signal Status');
    const iP  = head.indexOf('Priority');
    const iC  = head.indexOf('Score (x/5)');
    const iR  = head.indexOf('RSI (14)');
    const iTr = head.indexOf('Trend (EMA)');
    if (iT < 0) return out;
    values.forEach(function(r) {
      const t = String(r[iT] || '').toUpperCase().trim();
      if (!t) return;
      out[t] = {
        signal:   String(iS  > -1 ? r[iS]  : ''),
        priority: String(iP  > -1 ? r[iP]  : '').toUpperCase().trim(),
        score:    iC  > -1 ? (Number(r[iC]) || 0) : 0,
        rsi:      iR  > -1 ? (Number(r[iR]) || 0) : 0,
        trend:    String(iTr > -1 ? r[iTr] : '')
      };
    });
  } catch (e) {}
  return out;
}

/** ลำดับความสำคัญทางเทคนิค: P1=1 · P2=2 · P3=3 · อื่น ๆ=9 (น้อย = ดีกว่า) */
function techRank_(priority) {
  const p = String(priority || '').toUpperCase().trim();
  return p === 'P1' ? 1 : p === 'P2' ? 2 : p === 'P3' ? 3 : 9;
}

/** สัญญาณเทคนิคที่ห้ามซื้อ: ขึ้นต้นด้วย SELL */
function techIsSell_(signal) {
  return /^SELL/i.test(String(signal || '').trim());
}

/**
 * v9.7.56 — MOAT แหล่งเดียว = ชีต FUNDAMENTALS
 * คืน { TICKER: { moat, status, source } } · ตัดแถว Status CLOSED ออกโดยปริยาย
 * opts.includeClosed = true เมื่อต้องเห็นทุกแถว
 */
function fundMoatMap_(opts) {
  const o = opts || {};
  const out = {};
  try {
    if (typeof listFundamentals_ !== 'function') return out;
    const res = listFundamentals_() || {};
    (res.items || []).forEach(function(it) {
      const t = String(it.ticker || '').toUpperCase().trim();
      if (!t) return;
      const status = String(it.status || 'ACTIVE').toUpperCase();
      if (!o.includeClosed && status === 'CLOSED') return;
      out[t] = {
        moat:   Number(it.moatScore) || 0,
        status: status,
        source: String(it.moatSource || 'AUTO').toUpperCase()
      };
    });
  } catch (e) {}
  return out;
}

/** RR จากชีต HOLYSHIT: sell/rebuy · MOAT ดึงจาก FUNDAMENTALS (v9.7.56) */
function rrMap_() {
  const out = {};
  const fm = fundMoatMap_();
  try {
    (sheetRows_({ sheet: 'HOLYSHIT', limit: 200 }) || []).forEach(function(r) {
      const t = String(r['ชื่อหุ้น (Ticker)'] || '').toUpperCase().trim();
      if (!t) return;
      out[t] = {
        moat:  (fm[t] ? fm[t].moat : 0),
        sell:  Number(r['ราคาขายออก']) || 0,
        rebuy: Number(r['ราคาซื้อคืนเป้าหมาย']) || 0
      };
    });
  } catch (e) {}
  return out;
}

/* ══════════════════════════════════════════════════════════════
 *  v9.7.89 (D20) — GATEKEEPER (shadow) : ด่านคุณภาพแผนก่อนส่ง
 *  ใช้กับ RR EXIT / RR BUY / R-WEIGHT TRIM · shadow = ติดตรา ยังไม่บล็อก
 * ══════════════════════════════════════════════════════════════ */
function gateKeeper_(plan, env) {
  env = env || {};
  const p = plan || {};
  const ticker = String(p.TICKER || '').toUpperCase();
  const action = String(p.ACTION || '').toUpperCase();
  const price = Number(p.PRICE_REF) || Number((env.priceMap || {})[ticker]) || 0;
  const tgt = (env.targets || {})[ticker] || {};
  const st = (env.stats52 || {})[ticker] || {};
  const low52 = Number(st.low52) || 0, high52 = Number(st.high52) || 0;
  const moat = Number(((env.moat || {})[ticker] || {}).moat) || 0;
  const tech = (env.tech || {})[ticker] || null;
  const sig = String((tech && tech.signal) || '').toUpperCase();
  const checks = [];
  const add = function(id, ok, label) { checks.push({ id: id, ok: ok, label: label }); };

  /* G1 ข้อมูลราคาสด */
  add('G1', env.priceFresh === true, 'ราคาสด');
  /* G2 MOAT */
  add('G2', moat >= 3, 'MOAT ' + moat);
  /* G3 เทรนด์/เทคนิค */
  if (action === 'EXIT') add('G3', !!tech && sig.indexOf('BUY') !== 0, 'เทรนด์ ' + (sig || 'n/a'));
  else if (action === 'BUY') add('G3', !!tech && !/^SELL/.test(sig), 'เทรนด์ ' + (sig || 'n/a'));
  else add('G3', null, 'เทรนด์ n/a');
  /* G4 ราคาเทียบเป้า */
  if (action === 'BUY') add('G4', Number(tgt.buy) > 0 ? price <= Number(tgt.buy) : null,
    'ราคา≤เป้าซื้อ ' + (tgt.buy || '-'));
  else if (action === 'EXIT') add('G4', Number(tgt.sell) > 0 ? price >= Number(tgt.sell) : null,
    'ราคา≥เป้าขาย ' + (tgt.sell || '-'));
  else add('G4', null, 'เป้าราคา n/a');
  /* G5 เป้าอยู่ในช่วง 52W */
  if (action === 'BUY') add('G5', low52 > 0 ? price >= low52 : null, '≥52W low ' + (low52 || '-'));
  else if (action === 'EXIT') add('G5', high52 > 0 ? price <= high52 : null, '≤52W high ' + (high52 || '-'));
  else add('G5', null, '52W n/a');
  /* G6 แผนค้างซ้ำ/ขัดแย้ง (คนละวันที่แผน) */
  const others = (env.openPlans || []).filter(function(x) {
    if (String(x.PLAN_ID || '') === String(p.PLAN_ID || '')) return false;
    if (String(x.TICKER || '').toUpperCase() !== ticker) return false;
    const s = String(x.STATUS || 'PLANNED').toUpperCase();
    if (s !== 'PLANNED' && s !== 'RECORDED') return false;
    if (isTrue_(x.DONE)) return false;
    if (typeof isVoidRow_ === 'function' && isVoidRow_(x)) return false;
    return dateKey_(x.DATE) !== dateKey_(p.DATE);
  });
  add('G6', others.length === 0, 'แผนค้างขัดแย้ง ' + others.length);
  /* G7 (v9.7.95) — สัญญาณพื้นฐานจาก FUNDAMENTALS ห้ามขึ้นต้น RISK (เฉพาะ BUY) */
  const fsig = String(((env.fund || {})[ticker] || {}).signal || '').toUpperCase();
  if (action === 'BUY') add('G7', fsig ? !/^RISK/.test(fsig) : null, 'พื้นฐาน ' + (fsig ? fsig.slice(0, 24) : 'n/a'));
  else add('G7', null, 'พื้นฐาน n/a');

  const fails = checks.filter(function(c) { return c.ok === false; });
  const total = checks.filter(function(c) { return c.ok !== null && c.ok !== undefined; }).length;
  const pass  = checks.filter(function(c) { return c.ok === true; }).length;
  const critical = fails.some(function(c) { return c.id === 'G5' || c.id === 'G6'; });
  const gv = fails.length === 0 ? 'PASS' : (critical ? 'BLOCK' : 'WARN');
  const text = '🔎 ' + ticker + ' ' + action + ' · ด่าน ' + pass + '/' + total + ' ' +
    (gv === 'PASS' ? '✅' : gv === 'WARN' ? '⚠' : '⛔') + ' ' +
    (fails.length ? fails.map(function(c) { return '✗' + c.label; }).join(' · ') : '✓ ผ่านครบ');
  return { ticker: ticker, action: action, verdict: gv, pass: pass, total: total,
           fails: fails.map(function(c) { return c.id + ' ' + c.label; }), text: text };
}

/** ข้อมูลแวดล้อมของ gatekeeper อ่านจากแหล่งจริง (ใช้ใน dayTradeCron) */
function gateKeeperEnv_(rt, plans) {
  rt = rt || {};
  const tg = {};
  try {
    (listWatchlist_() || []).forEach(function(w) {
      const t = String(w.TICKER || '').toUpperCase();
      if (t) tg[t] = { buy: Number(w.TARGET_BUY) || 0, sell: Number(w.TARGET_SELL) || 0 };
    });
  } catch (e) {}
  let fresh = false;
  try { fresh = priceFreshness_(Date.now()).fresh === true; } catch (e) {}
  return {
    priceFresh: fresh,
    targets: tg,
    moat: fundMoatMap_(),
    tech: signalsTechMap_(),
    stats52: rt.stats52 || {},
    priceMap: rt.priceMap || {},
    openPlans: plans || [],
    fund: (function() {
      const fm = {};
      try { (listFundamentals_().items || []).forEach(function(it) { const t = String(it.ticker || '').toUpperCase(); if (t) fm[t] = { signal: String(it.signal || ''), verdict: String(it.verdict || '') }; }); } catch (e) {}
      return fm;
    })()
  };
}

/** v9.7.94 — ROLLBACK: ล้างบล็อก watchlist ที่เคยเพิ่มใน REALTIME (AB:AH US · AJ:AP TH) */
function rtWatchlistRollback_() {
  const sh = ss_().getSheetByName(RT.SHEET);
  if (!sh) return { ok: false, error: 'ไม่พบ REALTIME' };
  sh.getRange(1, 28, 20, 7).clearContent();
  sh.getRange(1, 36, 20, 7).clearContent();
  return { ok: true, cleared: ['AB1:AH20', 'AJ1:AP20'] };
}

function rbCtx_(s, plans) {
  const ctx = {
    plans: (plans || []).slice(), created: [], max: SIZE_CFG_.maxPlans,
    today: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), marketOf: {}
  };
  (s.positions || []).forEach(function(p) { ctx.marketOf[String(p.ticker).toUpperCase()] = 'US'; });
  (s.thaiPositions || []).forEach(function(p) { ctx.marketOf[String(p.ticker).toUpperCase()] = 'TH'; });
  return ctx;
}

/* ============================================================================
 * v9.7.57 — RR FIBO ZONE (คำตัดสิน D2: ใช้ swing 40 แท่งล่าสุด ไม่ใช้รอบ IPO)
 * ปิดไว้โดยค่าเริ่มต้น · เปิดด้วย CONFIG (section SETTINGS) rrFiboEnabled = true
 * ============================================================================ */

const RR_FIBO_DEFAULT_ = {
  enabled: false, swingBars: 40, fibShallow: 0.50, fibDeep: 0.68,
  minGapPct: 5, rsiFloor: 30, rsiCeil: 70
};

/** อ่านค่าตั้งจากชีต CONFIG (section SETTINGS) · ไม่มีค่า = ใช้ค่าเริ่มต้น */
function rrFiboConfig_() {
  const s = getSettings_() || {};
  const bool = function(v, d) { return (v === undefined || v === null || v === '') ? d : isTrueRaw_(v); };
  const num  = function(v, d) { const x = Number(v); return isFinite(x) ? x : d; };
  return {
    enabled:    bool(s.rrFiboEnabled, RR_FIBO_DEFAULT_.enabled),
    swingBars:  num(s.rrFiboBars,      RR_FIBO_DEFAULT_.swingBars),
    fibShallow: num(s.rrFiboShallow, 50) / 100,
    fibDeep:    num(s.rrFiboDeep,    68) / 100,
    minGapPct:  num(s.rrFiboMinGapPct, RR_FIBO_DEFAULT_.minGapPct),
    rsiFloor:   num(s.rrFiboRsiFloor,  RR_FIBO_DEFAULT_.rsiFloor),
    rsiCeil:    num(s.rrFiboRsiCeil,   RR_FIBO_DEFAULT_.rsiCeil)
  };
}

/**
 * rrFiboCore_(bars, cfg) — โครง swing + โซน Fibo (ฟังก์ชันบริสุทธิ์ ทดสอบแยกได้)
 * คืน { ok, reason, hi, lo, hiIdx, loIdx, upLeg, fibShallow, fibDeep, bars }
 */
function rrFiboCore_(bars, cfg) {
  const c = cfg || RR_FIBO_DEFAULT_;
  const list = Array.isArray(bars) ? bars.filter(function(b) {
    return b && Number(b.high) > 0 && Number(b.low) > 0;
  }) : [];
  const need = Math.max(30, Number(c.swingBars) || 40);
  if (list.length < need) return { ok: false, reason: 'แท่งไม่พอ ' + list.length + '/' + need };
  const win = list.slice(list.length - need);

  /* v9.7.60 — หาขาเด้งล่าสุด: ก้นล่าสุดก่อน แล้วหายอดสูงสุดหลังก้นนั้น
     ของเดิมหายอดและก้นจากทั้งหน้าต่างพร้อมกัน ทำให้ก้นที่อยู่หลังยอดสรุปผิดว่าข้าม */
  let lo = Infinity, loIdx = -1;
  win.forEach(function(b, i) {
    const l = Number(b.low);
    if (l > 0 && l <= lo) { lo = l; loIdx = i; }   /* ใช้ <= เพื่อเอาก้นที่เกิดล่าสุด */
  });
  if (!(lo > 0)) return { ok: false, reason: 'ไม่พบก้นที่ใช้เป็นฐาน' };

  let hi = 0, hiIdx = -1;
  for (let k = loIdx + 1; k < win.length; k++) {
    const h = Number(win[k].high);
    if (h > hi) { hi = h; hiIdx = k; }
  }
  if (!(hi > 0)) return { ok: false, reason: 'ยังไม่มีขาเด้งหลังก้นล่าสุด' };
  if (hi <= lo) return { ok: false, reason: 'ยอดไม่สูงกว่าก้น' };

  const range = hi - lo;
  return {
    ok: true, hi: hi, lo: lo, hiIdx: hiIdx, loIdx: loIdx,
    upLeg: loIdx < hiIdx,
    fibShallow: hi - range * Number(c.fibShallow),   /* ตื้น = ราคาสูง */
    fibDeep:    hi - range * Number(c.fibDeep),      /* ลึก = ราคาต่ำ */
    bars: win
  };
}

/**
 * rrFiboPickRebuy_(core, sell, cfg) — เลือกราคาซื้อคืนจากโซน (ฟังก์ชันบริสุทธิ์)
 * กติกา: เอาระดับตื้นของโซน แต่ต้องต่ำกว่าราคาขาย ≥ minGapPct
 *        และต้องไม่ต่ำกว่าขอบลึกของโซน (ถ้าต่ำกว่า = โซนให้ส่วนต่างไม่พอ)
 */
function rrFiboPickRebuy_(core, sell, cfg) {
  const c = cfg || RR_FIBO_DEFAULT_;
  if (!core || !core.ok) return { skip: true, reason: (core && core.reason) || 'swing ไม่ถูกต้อง' };
  if (!(sell > 0)) return { skip: true, reason: 'ไม่มีราคาขายอ้างอิง' };
  if (!core.upLeg) return { skip: true, reason: 'swing ไม่ใช่ขาขึ้น (low อยู่หลัง high)' };

  const capByGap = sell * (1 - (Number(c.minGapPct) || 0) / 100);
  const rebuy = Math.min(core.fibShallow, capByGap);
  if (rebuy < core.fibDeep) {
    return { skip: true, reason: 'โซน Fibo ให้ส่วนต่างไม่ถึง ' + (Number(c.minGapPct) || 0) + '%' };
  }
  return { skip: false, rebuy: rebuy };
}

/**
 * rrFiboPlan_(ticker, sell, cfg) — เลือกจุดซื้อคืนจากโซน Fibo + เงื่อนไขกลับตัว
 * คืน { skip:false, rebuy, hi, lo, fibShallow, fibDeep, rsi } หรือ { skip:true, reason }
 */
function rrFiboPlan_(ticker, sell, cfg) {
  const c = cfg || rrFiboConfig_();
  let bars = null;
  try {
    const sym = (typeof yahooSymbol_ === 'function') ? yahooSymbol_(ticker, 'US') : ticker;
    bars = getIPOChartData_(sym);
  } catch (e) {
    return { skip: true, reason: 'ดึงแท่งเทียนไม่ได้: ' + e.message };
  }

  const core = rrFiboCore_(bars, c);
  if (!core.ok) return { skip: true, reason: core.reason };

  const pick = rrFiboPickRebuy_(core, sell, c);
  if (pick.skip) return pick;

  const closes = core.bars.map(function(b) { return Number(b.close) || 0; })
                          .filter(function(x) { return x > 0; });
  const rsi = (typeof hsRsi14_ === 'function' && closes.length > 15) ? hsRsi14_(closes) : 0;
  if (rsi && (rsi < c.rsiFloor || rsi > c.rsiCeil)) {
    return { skip: true, reason: 'RSI ' + r2_(rsi) + ' นอกช่วง ' + c.rsiFloor + '–' + c.rsiCeil };
  }

  return {
    skip: false, rebuy: r2_(pick.rebuy), hi: r2_(core.hi), lo: r2_(core.lo),
    fibShallow: r2_(core.fibShallow), fibDeep: r2_(core.fibDeep), rsi: r2_(rsi)
  };
}

/**
 * สร้างแผนตามสัดส่วน 12/25/63 + RR (US)
 * opts = { apply, market:'TH'|'US', summary, realtime, plans }
 * คืน { market, state, pct, created, lines, blocked, rr }
 */
function rebalancePlan_(opts) {
  const o      = opts || {};
  const apply  = isTrueRaw_(o.apply);
  const s      = o.summary || {};
  const rt     = o.realtime || {};
  const priceMap = rt.priceMap || {};
  const fx     = Number(s.fxRate) || getFxRate_();
  const mk     = String(o.market || 'TH').toUpperCase() === 'US' ? 'US' : 'TH';
  const st     = rbState_(s);
  const out    = { market: mk, state: 'HOLD', pct: st, created: [], lines: [], blocked: [], rr: [] };
  if (!(st.nw > 0)) { out.blocked.push('ไม่คำนวณสัดส่วน: netWorth = 0'); return out; }

  /* v9.7.74 (D10) — เป้าสัดส่วนอ่านจาก REALTIME ไม่ hardcode */
  const alc       = allocConfig_(o.realtime || readRealtime_());
  const cfg       = { cashPct: alc.cash, thPct: alc.th, usPct: alc.us, tol: alc.tol, minBuyTHB: RB_CFG_.minBuyTHB };
  const targetPct = mk === 'TH' ? cfg.thPct : cfg.usPct;
  const curPct    = mk === 'TH' ? st.pTH : st.pUS;
  const dev       = curPct - targetPct;
  const cashFree  = Math.max(0, (st.pCash - cfg.cashPct) / 100 * st.nw);

  const ctx = rbCtx_(s, o.plans || listDayTrade_());
  const makePlan = function(ticker, action, shares, priceRef, verdict, reason, note) {
    if (!apply) {
      ctx.created.push({ plan_id: '(dry)', ticker: ticker, action: action, rule: verdict });
      return { dry: true };
    }
    return agentPlan_(ctx, ticker, action, shares, priceRef, verdict, reason, note);
  };

  /* v9.7.39 — IPO picker (ZONE ขึ้นไป) · ใช้ state ที่ FE push */
  const ipoPick = function(mk, budgetTHB) {
    const outI = { made: false, line: '', note: '', ticker: '' };
    const s = ipoState_();
    const all = (s.items || []).filter(function(x) { return (IPO_LEVEL_RANK_[x.level] || 0) >= 1; });
    if (!all.length) {
      outI.note = s.fresh ? 'IPO: ไม่มีตัว ZONE ขึ้นไป'
                          : 'IPO: ไม่มีข้อมูลสแกนจากหน้าเว็บ (fallback = ไม่ซื้อ)';
      return outI;
    }
    const inMk = all.filter(function(x) { return x.market === mk && Number(x.price) > 0; });
    if (!inMk.length) { outI.note = 'IPO: ไม่มีตัวในตลาด' + (mk === 'TH' ? 'ไทย' : 'สหรัฐ'); return outI; }
    if (tradingHalted_()) { outI.note = 'IPO: หยุดเทรดวันนี้'; return outI; }
    if (ipoCountSince_(7 * 86400000).length >= IPO_MAX_PER_WEEK_) { outI.note = 'IPO: ครบเพดาน 1 ไม้/สัปดาห์'; return outI; }
    if (ipoOpenCount_() >= IPO_MAX_CONCURRENT_) { outI.note = 'IPO: ถือครบ ' + IPO_MAX_CONCURRENT_ + ' ตัว'; return outI; }
    if (!(budgetTHB > 0)) { outI.note = 'IPO: งบไม่พอ'; return outI; }

    /* v9.7.43 — คัดออกตัว overbought (RSI > 70) · RSI 0 = ไม่มีข้อมูล ยังใช้ได้ */
    const hot  = inMk.filter(function(x) { return Number(x.rsi) > IPO_RSI_MAX_; });
    const list = inMk.filter(function(x) { return !(Number(x.rsi) > IPO_RSI_MAX_); });
    if (!list.length) {
      outI.note = 'IPO: ตัวเลือกทั้งหมด RSI > ' + IPO_RSI_MAX_ + ' (' +
                  hot.map(function(x) { return x.ticker; }).join(' · ') + ')';
      return outI;
    }

    list.sort(function(a, b) {
      return (IPO_LEVEL_RANK_[b.level] - IPO_LEVEL_RANK_[a.level]) || (b.dd - a.dd);
    });
    const c = list[0];

    /* v9.7.42 — ด่านสภาพคล่อง: ไม้ต้องไม่เกิน 5% ของ ADV20 */
    const adv = Number(c.adv20) || 0;
    if (!(adv > 0)) {
      outI.note = 'IPO ' + c.ticker + ': ไม่มีข้อมูลสภาพคล่อง (ADV20) — ข้าม';
      return outI;
    }
    const advCapTHB = adv * IPO_ADV_MAX_PCT_ / 100 * (mk === 'TH' ? 1 : fx);
    const capTHB    = Math.min(budgetTHB, advCapTHB);
    const sh = (mk === 'TH')
      ? Math.floor(capTHB / c.price / SIZE_CFG_.lotSize) * SIZE_CFG_.lotSize
      : r4_(capTHB / fx / c.price);
    if ((mk === 'TH' && sh < SIZE_CFG_.lotSize) || (mk === 'US' && !(sh > 0))) {
      outI.note = 'IPO ' + c.ticker + ': สภาพคล่องต่ำ — 5% ADV20 = ' + dtFmt_(advCapTHB) +
                  ' บาท ไม่ถึง 1 lot (ADV20 ' + dtFmt_(adv * (mk === 'TH' ? 1 : fx)) + ' บาท)';
      return outI;
    }
    const orderTHB = (mk === 'TH') ? (sh * c.price) : (sh * c.price * fx);
    const advPct   = adv > 0 ? (orderTHB / (adv * (mk === 'TH' ? 1 : fx)) * 100) : 0;
    const reason = 'IPO ' + c.level + ': ราคา ' + r2_(c.price) + ' · RSI ' + r2_(c.rsi) +
                   ' · dd ' + r2_(c.dd) + '% · Tier C · order ' + r2_(advPct) + '% of ADV20';
    /* v9.7.98 (D26) — บังคับใช้ Gatekeeper กับ IPO BUY (fail → ไม่สร้างแผน) */
    try {
      const probe = { PLAN_ID: '(ipo-probe)', TICKER: c.ticker, ACTION: 'BUY', MARKET: mk,
                      SHARES: sh, PRICE_REF: c.price, DATE: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'),
                      STATUS: 'PLANNED', VERDICT: 'IPO', DONE: false };
      const gProbe = gateKeeper_(probe, gateKeeperEnv_(readRealtime_(), listDayTrade_()));
      if (gProbe.verdict !== 'PASS') {
        outI.note = 'IPO ' + c.ticker + ': ไม่ผ่านด่านคุณภาพ (' + gProbe.verdict + ' ' + (gProbe.fails || []).join(' · ') + ')';
        sysLog_('GATEKEEPER_BLOCK_IPO', { ticker: c.ticker, verdict: gProbe.verdict, fails: gProbe.fails });
        return outI;
      }
    } catch (e) {}
    const made = makePlan(c.ticker, 'BUY', sh, r2_(c.price), 'IPO', reason,
      '[AUTO:IPO] ' + c.level + ' · rsi ' + r2_(c.rsi) + ' · dd ' + r2_(c.dd) +
      ' · adv20 ' + Math.round(adv) + ' · order ' + r2_(advPct) + '%');
    if (made) {
      outI.made = true;
      outI.ticker = c.ticker;
      outI.line = 'BUY ' + c.ticker + ' ' + sh + ' หุ้น @ ≤ ' + r2_(c.price) +
                  ' · IPO ' + c.level + ' · งบ ' + dtFmt_(orderTHB) + ' บาท' +
                  ' · ' + r2_(advPct) + '% ของ ADV20' +
                  (hot.length ? ' · ข้าม RSI>70 ' + hot.length + ' ตัว' : '');
    } else {
      outI.note = 'IPO ' + c.ticker + ': มีแผนซ้ำใน 7 วัน';
    }
    return outI;
  };
  const wl  = listWatchlist_().filter(function(w) {
    return isTrueRaw_(w.ACTIVE) && String(w.TICKER || '').trim();
  });

  const held = {};
  (s.positions || []).forEach(function(p) { held[String(p.ticker).toUpperCase()] = Number(p.shares) || 0; });
  (s.thaiPositions || []).forEach(function(p) { held[String(p.ticker).toUpperCase()] = Number(p.shares) || 0; });

  /* RR_PAIR — เฉพาะ US · sell จากชีต HS · rebuy จากชีต หรือจากโซน Fibo (v9.7.57) */
  if (mk === 'US' && !tradingHalted_()) {
    const rr = rrMap_();
    const rrFibo = rrFiboConfig_();
    const rrSkipped = [];
    Object.keys(held).forEach(function(t) {
      if (t.indexOf('BKK:') === 0) return;            /* RR ฝั่งสหรัฐเท่านั้น */
      const h = rr[t], px = Number(priceMap[t]) || 0, sh = held[t];
      if (!h || !(px > 0) || !(sh > 0)) return;
      if (!(h.sell > 0)) return;
      if (px < h.sell) return;

      let rebuy = Number(h.rebuy) || 0;
      let rrTag = '';
      if (rrFibo.enabled) {
        const fp = rrFiboPlan_(t, h.sell, rrFibo);
        if (fp.skip) {
          /* v9.7.60 (P2-6) — Fibo บอกให้ข้าม: ถอยไปใช้ราคาชีต ไม่ให้ RR หยุดเงียบ */
          if (Number(h.rebuy) > 0) {
            rrTag = ' · fibo skip → sheet (' + fp.reason + ')';
          } else {
            rrSkipped.push(t + ': ' + fp.reason);
            return;
          }
        } else {
          rebuy = fp.rebuy;
          rrTag = ' · Fibo ' + fp.fibShallow + '–' + fp.fibDeep +
                  ' (hi ' + fp.hi + ' lo ' + fp.lo + ')' +
                  (fp.rsi ? ' RSI ' + fp.rsi : '');
        }
      }
      if (!(rebuy > 0)) return;
      if (rebuy > h.sell * 0.95) {
        rrSkipped.push(t + ': ซื้อคืนไม่ต่ำกว่าราคาขาย 5%');
        return;
      }
      if (!exitAllowed_()) {                          /* v9.7.37 — EXIT ไม่เกิน 2/วัน */
        if (out.blocked.indexOf('หยุด: EXIT ครบ ' + EXIT_DAILY_CAP_ + ' แผน/วัน') === -1) {
          out.blocked.push('หยุด: EXIT ครบ ' + EXIT_DAILY_CAP_ + ' แผน/วัน');
        }
        return;
      }
      if (ctx.created.length + 2 > ctx.max) {         /* คู่ขาย+ซื้อต้องเข้าด้วยกันเสมอ */
        if (out.blocked.indexOf('RR คิวเต็ม (เพดาน ' + ctx.max + ' แผน/รอบ)') === -1) {
          out.blocked.push('RR คิวเต็ม (เพดาน ' + ctx.max + ' แผน/รอบ)');
        }
        return;
      }
      const proceeds = sh * px;
      const buySh    = r4_(proceeds / rebuy);
      const madeSell = makePlan(t, 'EXIT', r4_(sh), r2_(px), 'RR',
        'RR: ราคา ' + r2_(px) + ' ≥ sell ' + r2_(h.sell) + ' · ซื้อคืนเป้า ' + r2_(rebuy) + rrTag, '[AUTO:RR]');
      const madeBuy  = makePlan(t, 'BUY', buySh, r2_(rebuy), 'RR',
        'RR ซื้อคืน: เป้า ' + r2_(rebuy) + rrTag + ' · เงินจากขาย ' + Math.round(proceeds) + ' USD', '[AUTO:RR]');
      if (madeSell || madeBuy) {
        out.rr.push(t);
        out.lines.push('RR ' + t + ': ' + r2_(px) + ' ≥ ' + r2_(h.sell) + ' · ขาย ' + r4_(sh) +
                       ' → ซื้อคืน ' + buySh + ' @ ' + r2_(rebuy) + rrTag);
      }
    });
    rrSkipped.forEach(function(m) { out.blocked.push('RR ข้าม ' + m); });
  }

  /* v9.7.67 (D4) — IPO ซื้อเฉพาะเมื่อตลาดขาดเป้าเกิน tol (เดิมซื้อได้เมื่อเกินเป้าไม่เกิน tol)
     v9.7.39 — IPO เป็นผู้สมัครลำดับ 1 (ZONE ขึ้นไป) */
  let ipoMade = false;
  /* v9.8.6 (D32) — เปิด IPO BUY อัตโนมัติอีกครั้ง แต่สร้างแผนได้เฉพาะเมื่อผ่านด่านคุณภาพทุกข้อ (gateKeeper_ PASS + lossGuardCheck_) */
  const IPO_AUTO_BUY_ENABLED_ = true;
  if (!IPO_AUTO_BUY_ENABLED_) {
    if (dev <= -cfg.tol) out.blocked.push('IPO: ปิดซื้ออัตโนมัติชั่วคราว (D26)');
  } else if (dev <= -cfg.tol) {
    const ipoBudget = Math.min(cashFree, st.nw * 0.10, (-dev / 100) * st.nw);
    const p = ipoPick(mk, ipoBudget);
    if (p.made) { out.lines.push(p.line); out.ipo = p.ticker; ipoMade = true; }
    else if (p.note) out.blocked.push(p.note);
  }

  /* REBAL_BUY — ตลาดขาดเป้าเกิน tol */
  if (dev <= -cfg.tol && !ipoMade) {
    const shortfallTHB = (-dev / 100) * st.nw;
    const budget = Math.min(shortfallTHB, cashFree);
    if (budget < cfg.minBuyTHB) {
      out.blocked.push('ไม่ซื้อ' + (mk === 'TH' ? 'ไทย' : 'สหรัฐ') + ': เงินสดส่วนเกิน ' +
        dtFmt_(cashFree) + ' บาท ต่ำกว่าเกณฑ์ ' + dtFmt_(cfg.minBuyTHB));
    } else {
      /* v9.7.56 — MOAT อ่านจาก FUNDAMENTALS · แถว CLOSED ถูกตัดออก */
      /* v9.7.58 — SIGNALS เป็นเงื่อนไขเสริม (N2) */
      const fmMap = fundMoatMap_();
      const fmAll = fundMoatMap_({ includeClosed: true });
      const techMap = signalsTechMap_();
      const sellBlocked = [];
      const cands = wl.filter(function(w) {
        const t = String(w.TICKER).toUpperCase();
        const m = String(w.MARKET || '').toUpperCase() === 'TH' ? 'TH' : 'US';
        if (m !== mk) return false;
        if (fmAll[t] && fmAll[t].status === 'CLOSED') return false;
        const px = Number(priceMap[t]) || 0;
        const buy = Number(w.TARGET_BUY) || 0;
        return px > 0 && buy > 0 && px <= buy;
      }).map(function(w) {
        const t  = String(w.TICKER).toUpperCase();
        const px = Number(priceMap[t]) || 0;
        const buy = Number(w.TARGET_BUY) || 0;
        const row = fmMap[t];
        const tech = techMap[t] || null;
        return { ticker: t, price: px, buy: buy,
                 moat: row ? row.moat : (Number(w.MOAT) || 0),
                 moatSrc: row ? row.source : 'WATCHLIST',
                 tech: tech,
                 techRank: techRank_(tech && tech.priority),
                 techScore: tech ? tech.score : 0,
                 techSignal: tech ? tech.signal : '',
                 priority: Number(w.PRIORITY) || 0, gap: (buy - px) / buy * 100 };
      }).filter(function(c) {
        /* v9.7.58 — ไม่ซื้อตัวที่เทคนิคบอก SELL */
        if (techIsSell_(c.techSignal)) { sellBlocked.push(c.ticker + ' (' + c.techSignal + ')'); return false; }
        return true;
      }).sort(function(a, b) {
        return (b.moat - a.moat) || (a.techRank - b.techRank) ||
               (a.priority - b.priority) || (b.gap - a.gap);
      });

      if (!cands.length) {
        let near = null;
        wl.forEach(function(w) {
          const t = String(w.TICKER).toUpperCase();
          const m = String(w.MARKET || '').toUpperCase() === 'TH' ? 'TH' : 'US';
          if (m !== mk) return;
          const px = Number(priceMap[t]) || 0, buy = Number(w.TARGET_BUY) || 0;
          if (!(px > 0) || !(buy > 0)) return;
          const d = (px - buy) / buy * 100;
          if (!near || d < near.d) near = { ticker: t, d: d };
        });
        /* v9.7.87 — ไม่มี TARGET_BUY = ตัวกรองไม่มีวันผ่าน ต้องแยกจากกรณีราคาไม่ถึงเป้า */
        const withTarget = wl.filter(function(w) {
          const m = String(w.MARKET || '').toUpperCase() === 'TH' ? 'TH' : 'US';
          return m === mk && (Number(w.TARGET_BUY) || 0) > 0;
        });
        if (!withTarget.length) {
          out.blocked.push('ไม่ซื้อ' + (mk === 'TH' ? 'ไทย' : 'สหรัฐ') + ': WATCHLIST ไม่มี TARGET_BUY (เป้าซื้อว่าง)');
          if (apply) { try { sysLog_('WATCHLIST_NO_TARGETS', { market: mk, watchlist: wl.length }); } catch (e) {} }
        } else {
          out.blocked.push('ไม่ซื้อ' + (mk === 'TH' ? 'ไทย' : 'สหรัฐ') + ': ขาดเป้า ' + r2_(-dev) +
            ' จุด · ไม่มีตัวถึงเป้าซื้อ' +
            (near ? ' (ใกล้สุด ' + near.ticker + ' ห่าง ' + r2_(near.d) + '%)' : ''));
        }
      } else {
        const c = cands[0];
        const sh = (mk === 'TH')
          ? Math.floor(budget / c.price / SIZE_CFG_.lotSize) * SIZE_CFG_.lotSize
          : r4_(budget / fx / c.price);
        if ((mk === 'TH' && sh < SIZE_CFG_.lotSize) || (mk === 'US' && !(sh > 0))) {
          out.blocked.push('ไม่ซื้อ ' + c.ticker + ': งบ ' + dtFmt_(budget) + ' บาท ไม่ถึง 1 lot');
        } else {
          /* v9.7.58 — note บันทึก MOAT และสถานะเทคนิคไว้ตรวจย้อนหลัง (N2) */
          const techNote = c.tech
            ? 'tech ' + (c.tech.priority || '-') + ' ' + c.techScore + '/5 rsi ' + r2_(c.tech.rsi)
            : 'tech n/a';
          const note = '[AUTO:RB] moat ' + c.moat +
            (c.moatSrc === 'WATCHLIST' ? ' (wl fallback)' : '') +
            ' · ' + techNote + ' · gap ' + r2_(c.gap) + '%';
          const made = makePlan(c.ticker, 'BUY', sh, r2_(c.price), 'RB',
            'Rebalance: ' + (mk === 'TH' ? 'ไทย' : 'สหรัฐ') + 'ขาดเป้า ' + r2_(-dev) + ' จุด · ราคา ' +
            r2_(c.price) + ' ≤ เป้าซื้อ ' + r2_(c.buy) + ' · ' + techNote, note);
          if (made) out.lines.push('BUY ' + c.ticker + ' ' + sh + ' หุ้น @ ≤ ' + r2_(c.price) + ' · งบ ' + dtFmt_(budget) + ' บาท');
          else out.blocked.push('ไม่ซื้อ ' + c.ticker + ': มีแผนซ้ำภายใน 7 วัน');
        }
      }
      /* v9.7.58 — แจ้งตัวที่ถูกตัดเพราะเทคนิคเป็น SELL */
      if (sellBlocked.length) {
        out.blocked.push('ไม่ซื้อ' + (mk === 'TH' ? 'ไทย' : 'สหรัฐ') + ': เทคนิคเป็น SELL ' +
          sellBlocked.length + ' ตัว · ' + sellBlocked.join(' · '));
      }
    }
  }

  /* ROTATE_SELL — ตลาดเกินเป้าเกิน tol */
  if (dev >= cfg.tol) {
    if (st.pCash >= cfg.cashPct + cfg.tol) {
      out.blocked.push('ไม่ขาย' + (mk === 'TH' ? 'ไทย' : 'สหรัฐ') + ': เงินสด ' + r2_(st.pCash) +
        '% สูงกว่าเป้าแล้ว และไม่มีแผนซื้อรองรับ');
    } else {
      const list = (mk === 'TH' ? (s.thaiPositions || []) : (s.positions || [])).map(function(p) {
        const px = Number(priceMap[String(p.ticker).toUpperCase()]) || 0;
        const val = mk === 'TH' ? Number(p.marketTHB) || 0 : (Number(p.marketUSD) || 0) * fx;
        return { ticker: String(p.ticker).toUpperCase(), shares: Number(p.shares) || 0, value: val, price: px };
      }).sort(function(a, b) { return b.value - a.value; });
      const top = list[0];
      if (top && top.shares > 0 && top.price > 0) {
        const excessTHB = (dev / 100) * st.nw;
        const sh = (mk === 'TH')
          ? Math.max(SIZE_CFG_.lotSize, Math.floor(excessTHB / top.price / SIZE_CFG_.lotSize) * SIZE_CFG_.lotSize)
          : r4_(excessTHB / fx / top.price);
        if (sh < top.shares) {
          const made = makePlan(top.ticker, 'TRIM', sh, top.price, 'RB',
            'Rebalance: ' + (mk === 'TH' ? 'ไทย' : 'สหรัฐ') + 'เกินเป้า ' + r2_(dev) + ' จุด · ขายส่วนเกิน',
            '[AUTO:RB]');
          if (made) out.lines.push('TRIM ' + top.ticker + ' ' + sh + ' หุ้น · เกินเป้า ' + r2_(dev) + ' จุด');
        }
      }
    }
  }

  if (!out.lines.length && !out.blocked.length) {
    out.lines.push((mk === 'TH' ? 'ไทย' : 'สหรัฐ') + 'อยู่ในกรอบ ' + r2_(curPct) + '% (เป้า ' + targetPct + '%)');
  }
  out.state   = ctx.created.length ? 'ACT' : 'HOLD';
  out.created = ctx.created;
  return out;
}


/* ── ALERT_TARGETS helpers ───────────────────────────────── */
function listAlertTargets_() {
  ensureAlertsSheet_();
  return readTable_('ALERT_TARGETS') || [];
}

function findTarget_(ticker) {
  const t = String(ticker || '').toUpperCase().trim();
  return listAlertTargets_().filter(function(a) {
    return String(a.ticker || '').toUpperCase().trim() === t;
  })[0] || null;
}

function saveAlertTarget_(p) {
  p = p || {};
  const ticker = String(p.ticker || '').toUpperCase().trim();
  if (!ticker) throw new Error('ต้องระบุ ticker');
  ensureAlertsSheet_();
  const exist = findTarget_(ticker);
  const isTH  = ticker.indexOf('BKK:') === 0;
  const has   = function(v) { return v !== undefined && v !== null && v !== ''; };
  const base  = {
    ticker: ticker,
    type: has(p.type) ? p.type : (exist && exist.type ? exist.type : (isTH ? 'HOLDING_TH' : 'HOLDING_US')),
    targetBuyPrice:  has(p.buy)  ? Number(p.buy)  || 0 : (Number(exist && exist.targetBuyPrice)  || 0),
    targetSellPrice: has(p.sell) ? Number(p.sell) || 0 : (Number(exist && exist.targetSellPrice) || 0),
    isBuyAlertActive:  has(p.isBuy)  ? isTrueRaw_(p.isBuy)  : (exist ? isTrueRaw_(exist.isBuyAlertActive)  : false),
    isSellAlertActive: has(p.isSell) ? isTrueRaw_(p.isSell) : (exist ? isTrueRaw_(exist.isSellAlertActive) : false),
    pauseAutoAlert:    has(p.pause)  ? isTrueRaw_(p.pause)  : (exist ? isTrueRaw_(exist.pauseAutoAlert)    : false),
    note: has(p.note) ? p.note : (exist && exist.note ? exist.note : ''),
    updatedAt: nowStr_()
  };
  if (exist) {
    base.id = exist.id;
    base.lastAlertSentAt = exist.lastAlertSentAt || '';
    return updateRow_('ALERT_TARGETS', base);
  }
  base.id = newId_('ALT');
  base.lastAlertSentAt = '';
  ['SL20_AT','SL15_FLAG','SL12_FLAG','WATCH_FLAG','TP_AT','WL_AT','BRK52_AT'].forEach(function(k) { base[k] = ''; });
  return appendObj_('ALERT_TARGETS', base);
}

/** action สำหรับหน้าเว็บ (เดิมเรียก setTargetPrice แต่ BE ไม่มี — v9.7.18 เพิ่มให้) */
function setTargetPrice_(p) {
  p = p || {};
  const ticker = String(p.ticker || '').toUpperCase().trim();
  if (!ticker) throw new Error('ต้องระบุ ticker');
  const buy  = Number(p.targetBuyPrice)  || 0;
  const sell = Number(p.targetSellPrice) || 0;
  const exist = findTarget_(ticker);
  const payload = { ticker: ticker, buy: buy, sell: sell };
  if (!exist) {
    if (buy  > 0) payload.isBuy  = true;
    if (sell > 0) payload.isSell = true;
  }
  const saved = saveAlertTarget_(payload);
  /* v9.7.36 — WATCHLIST เป็น master: แก้เป้าจากหน้าเว็บต้องสะท้อนกลับ master ด้วย */
  try {
    if (findRow_('WATCHLIST', ticker) > 0) {
      updateRow_('WATCHLIST', { id: ticker, TICKER: ticker,
        MARKET: ticker.indexOf('BKK:') === 0 ? 'TH' : 'US',
        TARGET_BUY: buy, TARGET_SELL: sell, UPDATED_AT: nowStr_() });
    }
  } catch (e) {}
  return saved;
}

function saveAlertRule_(p) {
  p = p || {};
  const ruleId = String(p.ruleId || p.RULE_ID || '').trim();
  if (!ruleId) throw new Error('ต้องระบุ ruleId');
  const def = ALERT_RULES_DEF_().filter(function(d) { return d.RULE_ID === ruleId; })[0];
  if (!def) throw new Error('ไม่รู้จักกฎ: ' + ruleId);
  ensureAlertsSheet_();
  const row = findRow_('ALERTS', ruleId);
  const has = function(v) { return v !== undefined && v !== null && v !== ''; };
  const patch = {};
  if (has(p.threshold))   patch.THRESHOLD   = Number(p.threshold);
  if (has(p.cooldownMin)) patch.COOLDOWN_MIN = Number(p.cooldownMin);
  if (has(p.repeat))      patch.REPEAT      = String(p.repeat).toUpperCase();
  if (has(p.enabled))     patch.ENABLED     = isTrueRaw_(p.enabled);
  if (has(p.note))        patch.NOTE        = p.note;
  if (row > 0) {
    const sh   = ss_().getSheetByName('ALERTS');
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
                   .map(function(h) { return String(h || '').trim(); });
    const cur  = sh.getRange(row, 1, 1, head.length).getValues()[0];
    Object.keys(patch).forEach(function(k) {
      const i = head.indexOf(k);
      if (i > -1) cur[i] = patch[k];
    });
    sh.getRange(row, 1, 1, head.length).setValues([cur]);
    resetRuleCache_();
    return objFromHead_(head, cur);
  }
  const rec = Object.assign({}, def, patch);
  appendObj_('ALERTS', rec);
  resetRuleCache_();
  return rec;
}

/** กฎทั้งหมด + จำนวนที่ส่งใน 7 วันล่าสุด (v9.7.19: อ่านชีตครั้งเดียว) */
function alertRulesMerged_() {
  ensureAlertsSheet_();
  const rules = ruleState_();
  const lastAt = {}, counts = {};
  try {
    (readTable_('ALERTS') || []).forEach(function(r) {
      const id = String(r.RULE_ID || '').trim();
      if (id) lastAt[id] = r.LAST_SENT_AT || '';
    });
  } catch (e) {}
  try {
    const cutoff = Date.now() - 7 * 24 * 3600 * 1000;
    (readTable_('TELEGRAM_LOG') || []).forEach(function(r) {
      if (String(r.STATUS || '').toUpperCase() === 'PENDING') return;   /* v9.7.35 */
      const id = String(r.RULE_ID || '').trim();
      if (!id) return;
      const t = new Date(String(r.TIME || '').replace(' ', 'T') + '+07:00').getTime();
      if (!isNaN(t) && t >= cutoff) counts[id] = (counts[id] || 0) + 1;
    });
  } catch (e) {}
  return Object.keys(rules).map(function(id) {
    const r = rules[id];
    r.SENT_7D = counts[id] || 0;
    r.LAST_SENT_AT = lastAt[id] || '';
    return r;
  });
}

/* ── DST (Daylight Saving Time) — คำนวณจากกฎ ไม่ hardcode ปี ── */
function nthSundayUtc_(year, month, n, hourUtc) {
  const first = new Date(Date.UTC(year, month - 1, 1, hourUtc, 0, 0));
  const dow   = first.getUTCDay();               // 0 = อาทิตย์
  const day   = 1 + ((7 - dow) % 7) + 7 * (n - 1);
  return new Date(Date.UTC(year, month - 1, day, hourUtc, 0, 0));
}
function usDstStartUtc_(y) { return nthSundayUtc_(y, 3, 2, 7); }   // อาทิตย์ที่ 2 มี.ค. 02:00 EST
function usDstEndUtc_(y)   { return nthSundayUtc_(y, 11, 1, 6); }  // อาทิตย์แรก พ.ย. 02:00 EDT

function usIsDst_(d) {
  const when = (d || new Date()).getTime();
  const y    = new Date(when).getUTCFullYear();
  const s    = usDstStartUtc_(y).getTime();
  const e    = usDstEndUtc_(y).getTime();
  if (when < s) return false;
  if (when < e) return true;
  const s2 = usDstStartUtc_(y + 1).getTime();
  return when < s2 ? false : true;
}

/** หน้าต่างแจ้งเตือนตลาด US (เวลาไทย) · DST 20:30–22:00 · STD 21:30–23:00 */
function usNotifyWindow_() {
  const s    = getSettings_();
  const auto = !(s.usDstAuto === false || String(s.usDstAuto).toUpperCase() === 'FALSE');
  if (!auto) {
    const hm = function(key, dflt) {
      const raw = String(s[key] === undefined || s[key] === null ? '' : s[key]).replace(/[^0-9]/g, '');
      if (!raw) return dflt;
      const v = Number(raw);
      return (v >= 0 && v <= 2359) ? v : dflt;
    };
    return { auto: false, dst: null, start: hm('mktUSStart', 2000), end: hm('mktUSEnd', 2200) };
  }
  const winMin = Number(s.usNotifyWindowMin) > 0 ? Number(s.usNotifyWindowMin) : 90;
  const dst    = usIsDst_(new Date());
  const todayKey = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const early  = US_EARLY_CLOSE.indexOf(todayKey) > -1;   /* v9.7.33 */
  const calc   = usNotifyWindowCalc_(dst, winMin, early);
  return { auto: true, dst: dst, start: calc.start, end: calc.end,
           openIct: calc.openIct, closeIct: calc.closeIct,
           windowMin: winMin, earlyClose: early };
}

/**
 * v9.7.33 — คำนวณหน้าต่างแจ้งเตือน US แบบ pure
 * dst = true → เปิด 20:30 ไทย · false → 21:30 ไทย
 * earlyClose = true → ปิด 13:00 ET = 00:00 (DST) / 01:00 (STD) เวลาไทย
 */
function usNotifyWindowCalc_(dst, winMin, earlyClose) {
  const openMin = dst ? (20 * 60 + 30) : (21 * 60 + 30);
  let endMin = openMin + (Number(winMin) > 0 ? Number(winMin) : 90);
  const earlyEndAbs = 24 * 60 + (dst ? 0 : 60);   /* 1440 หรือ 1500 นาทีจากเที่ยงคืน */
  if (earlyClose && endMin > earlyEndAbs) endMin = earlyEndAbs;
  const toHHMM = function(m) {
    const v = m % 1440;
    return Math.floor(v / 60) * 100 + (v % 60);
  };
  return {
    start: toHHMM(openMin),
    end: toHHMM(endMin),
    openIct: dst ? '20:30' : '21:30',
    closeIct: earlyClose ? (dst ? '00:00' : '01:00') : (dst ? '03:00' : '04:00'),
    earlyClose: !!earlyClose,
    endAbsMin: endMin
  };
}

/* ── Migration: ALERTS(เก่า, รายหุ้น) → ALERT_TARGETS + ALERTS(กฎ 20 ข้อ) ── */
function migrateAlerts_(p) {
  p = p || {};
  const ssc   = ss_();
  const oldSh = ssc.getSheetByName('ALERTS');
  if (!oldSh) throw new Error('ไม่พบชีต ALERTS');
  const head = oldSh.getRange(1, 1, 1, Math.max(oldSh.getLastColumn(), 1)).getValues()[0]
                 .map(function(h) { return String(h || '').trim(); });
  if (head.indexOf('RULE_ID') > -1 && !isTrueRaw_(p.force)) {
    return { already: true, note: 'ALERTS เป็น schema ใหม่แล้ว', rules: (readTable_('ALERTS') || []).length };
  }

  const oldRows = readTable_('ALERTS') || [];
  const oldByTicker = {};
  oldRows.forEach(function(r) {
    const t = String(r.ticker || '').toUpperCase().trim();
    if (t) oldByTicker[t] = r;
  });

  /* 1) สร้าง ALERT_TARGETS (ensureAlertsSheet_ จะข้าม ALERTS ที่ยัง schema เก่า) */
  ensureAlertsSheet_();
  const tgSh = ssc.getSheetByName('ALERT_TARGETS');
  if (!tgSh) throw new Error('สร้างชีต ALERT_TARGETS ไม่สำเร็จ');
  if (tgSh.getLastRow() > 1) {
    tgSh.getRange(2, 1, tgSh.getLastRow() - 1, Math.max(tgSh.getLastColumn(), ALERT_TARGET_COLS_.length)).clearContent();
  }

  const written = [];
  ALERT_KEEP_TARGETS_.forEach(function(t) {
    const o    = oldByTicker[t] || {};
    const isTH = t.indexOf('BKK:') === 0;
    appendObj_('ALERT_TARGETS', {
      id: o.id || newId_('ALT'),
      ticker: t,
      type: o.type || (isTH ? 'HOLDING_TH' : 'HOLDING_US'),
      targetBuyPrice:  Number(o.targetBuyPrice)  || 0,
      targetSellPrice: Number(o.targetSellPrice) || 0,
      isBuyAlertActive:  isTrueRaw_(o.isBuyAlertActive),
      isSellAlertActive: isTrueRaw_(o.isSellAlertActive),
      pauseAutoAlert:    isTrueRaw_(o.pauseAutoAlert),
      note: o.note || '',
      lastAlertSentAt: '',
      updatedAt: nowStr_(),
      SL20_AT: '', SL15_FLAG: '', SL12_FLAG: '', WATCH_FLAG: '', TP_AT: '', WL_AT: '', BRK52_AT: ''
    });
    written.push(t);
  });

  /* 2) เขียน ALERTS ใหม่ = 20 กฎ */
  const width = Math.max(oldSh.getLastColumn(), ALERT_RULE_COLS_.length);
  if (oldSh.getLastRow() > 1) oldSh.getRange(2, 1, oldSh.getLastRow() - 1, width).clearContent();
  oldSh.getRange(1, 1, 1, width).clearContent();
  oldSh.getRange(1, 1, 1, ALERT_RULE_COLS_.length).setValues([ALERT_RULE_COLS_])
       .setFontWeight('bold').setBackground('#1A1F26').setFontColor('#E6EDF3');
  oldSh.setFrozenRows(1);
  /* ตัดคอลัมน์เก่าที่เกิน schema ใหม่ออก เพื่อไม่ให้ appendRow เจอหัวตารางว่าง */
  if (oldSh.getLastColumn() > ALERT_RULE_COLS_.length) {
    oldSh.deleteColumns(ALERT_RULE_COLS_.length + 1, oldSh.getLastColumn() - ALERT_RULE_COLS_.length);
  }
  const rules = ALERT_RULES_DEF_();
  rules.forEach(function(rec) { appendObj_('ALERTS', rec); });
  resetRuleCache_();

  try {
    auditAdd_({ action: 'migrate_alerts', kind: 'alert', refId: 'ALERTS', ticker: '',
                detail: { old_rows: oldRows.length, targets: written.length, rules: rules.length },
                source: 'migrateAlerts', actor: 'CLI' });
  } catch (e) {}

  return { migrated: true, old_rows: oldRows.length, targets: written.length, rules: rules.length,
           dropped: Object.keys(oldByTicker).filter(function(t) { return ALERT_KEEP_TARGETS_.indexOf(t) === -1; }) };
}

function alertDiagnostics_() {
  let triggers = [];
  try {
    triggers = ScriptApp.getProjectTriggers().map(function(t) {
      let when = '';
      try { when = String(t.getTriggerSource ? t.getTriggerSource() : ''); } catch (e) {}
      return { handler: t.getHandlerFunction(), source: when, id: t.getUniqueId() };
    });
  } catch (e) {}
  const w    = usNotifyWindow_();
  const now  = new Date();
  const y    = now.getUTCFullYear();
  const fmt  = function(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); };
  const nowMs = now.getTime();
  const pickNext = function(gen) {
    for (var k = 0; k <= 2; k++) {
      const d = gen(y + k);
      if (d.getTime() >= nowMs) return fmt(d);
    }
    return '';
  };
  const rules = ruleState_();
  const enabled = Object.keys(rules).filter(function(k) { return ruleOn_(rules[k]); }).length;
  return {
    version: APP_VERSION,
    server_time: nowStr_(),
    triggers: triggers,
    market: {
      th:  { start: '09:30', end: '16:30', open_now: marketOpenAt_('TH', now) },
      us:  { mode: w.auto ? 'auto_dst' : 'manual', dst: w.dst,
             notify: [w.start, w.end], open_ict: w.openIct || null, close_ict: w.closeIct || null,
             open_now: marketOpenAt_('US', now) },
      next_dst_start: pickNext(usDstStartUtc_),
      next_dst_end:   pickNext(usDstEndUtc_)
    },
    rules: { total: Object.keys(rules).length, enabled: enabled },
    targets: listAlertTargets_().length,
    cron: lastCronInfo_(),
    trading_halted: tradingHalted_(),
    exits_today: exitsToday_(),
    exit_cap: EXIT_DAILY_CAP_,
    config: { usDstAuto: getSettings_().usDstAuto, usNotifyWindowMin: getSettings_().usNotifyWindowMin }
  };
}

function testAlertRule_(p) {
  p = p || {};
  const ruleId = String(p.ruleId || p.id || 'R-TEST').trim();
  const rules  = ruleState_();
  const rule   = rules[ruleId];
  if (!rule) throw new Error('ไม่รู้จักกฎ: ' + ruleId);
  const ticker = String(p.ticker || 'TEST').toUpperCase().trim();
  const msg = '🧪 <b>ทดสอบกฎ ' + ruleId + '</b>\n'
            + 'หมวด: ' + rule.CATEGORY + '\n'
            + 'เงื่อนไข: ' + rule.CONDITION + ' · เกณฑ์ ' + (rule.THRESHOLD === null ? '-' : rule.THRESHOLD) + '\n'
            + 'Cooldown: ' + rule.COOLDOWN_MIN + ' นาที · ' + rule.REPEAT + '\n'
            + 'Ticker: ' + ticker + '\n⏰ ' + nowStr_();
  alertSend_(ruleId, rule.CATEGORY, ticker, 'TEST', msg, { isTest: true, marketOpen: isMarketOpen_('US') });
  bumpRuleSent_(ruleId);
  return { sent: true, ruleId: ruleId, ticker: ticker };
}


function ensureCashflowSheet_() {
  const sh = ss_().getSheetByName('CASHFLOW');
  if (!sh) {
    const n = ss_().insertSheet('CASHFLOW');
    n.appendRow(['id','date','type','wallet','category','account','ticker','amountUSD','amountTHB','note','createdAt']);
    return;
  }
  const head    = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0];
  const reqCols = ['wallet','ticker','amountUSD','amountTHB','createdAt'];
  reqCols.forEach(function(col) {
    if (head.indexOf(col) === -1) {
      sh.getRange(1, head.length + 1).setValue(col);
      head.push(col);
    }
  });
}

function readTable_(name) {
  if (name === 'ALERTS' || name === 'ALERT_TARGETS') ensureAlertsSheet_();
  if (name === 'CASHFLOW') ensureCashflowSheet_();
  const sh = ss_().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  const values = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  const head   = values.shift();
  return values.map(function(r) {
    const o = {};
    head.forEach(function(h, i) {
      let v = r[i];
      if (v instanceof Date) v = Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm:ss');
      o[h] = v;
    });
    return o;
  }).filter(function(o) { return String(o[head[0]]).trim() !== ''; });
}

function appendObj_(name, obj) {
  if (name === 'ALERTS' || name === 'ALERT_TARGETS') ensureAlertsSheet_();
  if (name === 'CASHFLOW') ensureCashflowSheet_();
  if (name === 'CONFIG') resetSettingsCache_();   /* v9.7.45 */
  const sh = ss_().getSheetByName(name);
  if (!sh) throw new Error('ไม่พบแท็บชีต ' + name);
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  sh.appendRow(head.map(function(h) { return obj[h] === undefined ? '' : obj[h]; }));
  return obj;
}

function findRow_(name, id) {
  const sh = ss_().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return -1;
  const ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getDisplayValues().flat();
  const i   = ids.indexOf(String(id));
  return i > -1 ? i + 2 : -1;
}

function updateRow_(name, obj) {
  if (name === 'CONFIG') resetSettingsCache_();   /* v9.7.45 */
  const row = findRow_(name, obj.id);
  if (row < 0) throw new Error('ไม่พบรายการที่ต้องการแก้ไข');
  if (name === 'TRADES' || name === 'THAI_TRADES') ensureFeeColumns_(name);
  ensureReviewColumns_(name);   /* v9.7.0 */
  const sh   = ss_().getSheetByName(name);
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const old  = sh.getRange(row, 1, 1, head.length).getValues()[0];
  const next = head.map(function(h, i) { return obj[h] !== undefined ? obj[h] : old[i]; });
  if (name === 'TRADES') {
    const f = calcFee_(objFromHead_(head, next));
    ['commission','vat','secFee','tafFee','totalFee','netUSD','netTHB','isFreeTrade','feeRule']
      .forEach(function(k) {
        const idx = head.indexOf(k);
        if (idx > -1) next[idx] = f[k];
      });
  }
  sh.getRange(row, 1, 1, head.length).setValues([next]);
  return objFromHead_(head, next);
}

/** v9.7.20 — recalc ค่าธรรมเนียมทั้งตารางผ่าน API · apply=true จะสำรองชีตก่อนเขียนเสมอ */
function feeRecalc_(p) {
  p = p || {};
  const apply = isTrueRaw_(p.apply);
  if (apply) backupTradeSheets_();
  const report = recalcAllFees_(!apply);
  return report;
}

function objFromHead_(head, arr) {
  const o = {};
  head.forEach(function(h, i) { o[h] = arr[i]; });
  return o;
}

function deleteRow_(name, id) {
  const row = findRow_(name, id);
  if (row < 0) throw new Error('ไม่พบรายการที่ต้องการลบ');
  ss_().getSheetByName(name).deleteRow(row);
  return { deleted: id };
}

/* ── Helpers ─────────────────────────────────────────────── */
function nowStr_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function newId_(prefix) {
  return prefix + '-' + Utilities.formatDate(new Date(), TZ, 'yyMMddHHmmss') + '-' + Math.floor(Math.random() * 900 + 100);
}
function r2_(n) { return Math.round((Number(n) + Number.EPSILON) * 100) / 100; }
function r4_(n) { return Math.round((Number(n) + Number.EPSILON) * 10000) / 10000; }

/* v9.7.45 — memo ค่า SETTINGS ต่อการเรียกหนึ่งครั้ง (ลดการอ่าน CONFIG 12 ครั้ง/คำขอ) */
let SETTINGS_MEMO_ = null;
function resetSettingsCache_() { SETTINGS_MEMO_ = null; }

function getSettings_() {
  if (SETTINGS_MEMO_) return SETTINGS_MEMO_;
  const o = {};
  // v9.5.0: SETTINGS rows now live in CONFIG tab (section='SETTINGS')
  readTable_('CONFIG')
    .filter(function(r) { return String(r.section || '').toUpperCase() === 'SETTINGS'; })
    .forEach(function(r) { o[r.key] = r.value; });
  SETTINGS_MEMO_ = o;
  return o;
}

function getFxRate_() {
  const fx = Number(getSettings_().fxRate);
  return fx > 0 ? fx : 33.14;
}

/* ── Fee Engine v9.5.2 — KKP Dime (ค่าธรรมเนียมจริง + เทรดฟรี) ────
 *  แหล่งอ้างอิง:
 *    TH: 0.15% + SET Trading 0.005% + TSD Clearing 0.001% + Regulatory 0.001% + VAT 7%
 *    US: 0.15% (ราคา ≥ $6.67) หรือ $0.01/หุ้น (ราคา < $6.67) + VAT 7% · ไม่มี SEC/TAF
 *    เทรดฟรีไม้แรกของเดือน (ซื้อหรือขาย) — auto-detect จากประวัติในชีต
 *    freebieMaxUSD / freebieMaxTHB = เพดานมูลค่ายกเว้น (0 = ไม่จำกัด) ส่วนที่เกินคิดปกติ
 *  ค่าทั้งหมดแก้ได้ในชีต CONFIG (section = SETTINGS)
 * ─────────────────────────────────────────────────────────────── */
/** v9.5.9: เขียนค่า CONFIG (section SETTINGS) ผ่าน API — ใช้ปรับ law โดยไม่ต้องเปิดชีต */
function setConfig_(p) {
  const key = String(p.key || '').trim();
  if (!key) throw new Error('ต้องระบุ key');
  if (/^id$|^date$|^amount$/i.test(key) && false) throw new Error('key นี้สงวนไว้');
  const sh = ss_().getSheetByName('CONFIG');
  if (!sh) throw new Error('ไม่พบแท็บ CONFIG');
  const head = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0]
                 .map(function(h) { return String(h).trim(); });
  const iKey = head.indexOf('key'), iVal = head.indexOf('value');
  if (iKey < 0 || iVal < 0) throw new Error('CONFIG ไม่มีคอลัมน์ key/value');
  const last = sh.getLastRow();
  const keys = last >= 2 ? sh.getRange(2, iKey + 1, last - 1, 1).getDisplayValues().flat() : [];
  const row = keys.indexOf(key) + 2;
  const val = (p.value === undefined || p.value === null) ? '' : p.value;
  if (row >= 2) {
    sh.getRange(row, iVal + 1).setValue(val);
    const iL = head.indexOf('labelTh'), iN = head.indexOf('note');
    if (iL > -1 && p.labelTh) sh.getRange(row, iL + 1).setValue(p.labelTh);
    if (iN > -1 && p.note) sh.getRange(row, iN + 1).setValue(p.note);
  } else {
    appendObj_('CONFIG', {
      key: key, value: val,
      labelTh: p.labelTh || key, labelEn: p.labelEn || key,
      note: p.note || '', section: p.section || 'SETTINGS'
    });
  }
  resetSettingsCache_();   /* v9.7.45 */
  return { key: key, value: val, updated: (row >= 2) };
}

function feeRules_() {
  const s = getSettings_();
  function num(key, dflt) {
    const raw = s[key];
    if (raw === undefined || raw === null || String(raw).trim() === '') return dflt;
    const v = Number(String(raw).replace(/[฿$,\s%]/g, ''));
    return isFinite(v) ? v : dflt;
  }
  function str(key) {
    return String(s[key] === undefined || s[key] === null ? '' : s[key]).trim();
  }
  const clubUS = num('clubBuyUSRate', 0);
  const clubTH = num('clubBuyTHRate', 0);
  const stdUS  = num('usCommissionRate', num('commissionRate', 0.0015));
  const stdTH  = num('thCommissionRate', num('thaiCommissionRate', 0.0015));

  /* Dime! Club ระดับ 1 = ฟรีค่าคอม "ขาซื้อ" 2 ชั่วโมงในวัน Mid-Month / Payday
     → ใส่วันที่จัดโปรใน clubFreeBuyDates (คั่นด้วยจุลภาค)
     ระดับ 2-3 = อัตราพิเศษขาซื้อ (0.10% / 0.05% US, 0.10% / 0.02% TH) → clubBuyUSRate / clubBuyTHRate
     ขาขายทุกกรณียังเป็น 0.15% ตามประกาศ */
  const freeBuyDates = str('clubFreeBuyDates').split(',')
    .map(function(v) { return v.trim().slice(0, 10); })
    .filter(function(v) { return /^\d{4}-\d{2}-\d{2}$/.test(v); });

  return {
    clubLevel:        num('clubLevel', 0),
    usBuyRate:        clubUS > 0 ? clubUS : stdUS,
    thBuyRate:        clubTH > 0 ? clubTH : stdTH,
    usSellRate:       num('usSellCommissionRate', stdUS),   /* v9.5.9: แยกจากขาซื้อ */
    thSellRate:       stdTH,
    freeBuyDates:     freeBuyDates,
    usSmallThreshold: num('usSmallPriceThreshold', 6.67),
    usPerShareFee:    num('usPerShareFee', 0.01),
    setRate:          num('setTradingFeeRate', 0.00005),
    tsdRate:          num('tsdClearingFeeRate', 0.00001),
    regRate:          num('regulatoryFeeRate', 0.00001),
    vatRate:          num('vatRate', 0.07),
    secRate:          num('secFeeRate', 0),
    tafPerShare:      num('tafFeePerShare', 0),
    tafMin:           num('tafFeeMin', 0),
    freePerMonth:     num('freeTradePerMonth', 1),
    freebieMaxUSD:    num('freebieMaxUSD', 0),
    freebieMaxTHB:    num('freebieMaxTHB', 0),
    freebieStart:     str('freebieStart'),
    freebieEnd:       str('freebieEnd'),
    /* ไม้ที่ผู้ใช้ระบุเองว่าได้เทรดฟรีจริง (id คั่นด้วยจุลภาค) */
    freeTradePicks:   str('freeTradePicks').split(',')
                        .map(function(v) { return v.trim(); })
                        .filter(function(v) { return v.length > 0; })
  };
}

function monthKeyOf_(dateStr) {
  const m = String(dateKey_(dateStr) || '').match(/^(\d{4})-(\d{2})/);
  return m ? (m[1] + '-' + m[2]) : Utilities.formatDate(new Date(), TZ, 'yyyy-MM');
}

/* แปลง date ที่อาจเป็น Date / string ให้เป็น YYYY-MM-DD */
function dateKey_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  return String(v === undefined || v === null ? '' : v).trim().slice(0, 10);
}

function isWithinFreebieWindow_(dateStr, rules) {
  const d = dateKey_(dateStr);
  if (!d || d.length < 10) return true;
  if (rules.freebieStart && d < rules.freebieStart.slice(0, 10)) return false;
  if (rules.freebieEnd   && d > rules.freebieEnd.slice(0, 10))   return false;
  return true;
}

/* นับจำนวนไม้ที่ได้เทรดฟรีในเดือนเดียวกัน (ทั้ง TRADES และ THAI_TRADES) */
function countFreeTradesInMonth_(monthKey, excludeId) {
  let n = 0;
  ['TRADES', 'THAI_TRADES'].forEach(function(name) {
    readTable_(name).forEach(function(r) {
      if (excludeId && String(r.id) === String(excludeId)) return;
      if (String(r.isFreeTrade).toUpperCase() === 'TRUE' && monthKeyOf_(r.date) === monthKey) n++;
    });
  });
  return n;
}

function isFreeTradeSlot_(dateStr, rules, excludeId) {
  if (!(rules.freePerMonth > 0)) return false;
  if (!isWithinFreebieWindow_(dateStr, rules)) return false;
  return countFreeTradesInMonth_(monthKeyOf_(dateStr), excludeId) < rules.freePerMonth;
}

function calcFee_(t) {
  const s      = feeRules_();
  const date   = t.date || Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const manual = (s.freeTradePicks || []).indexOf(String(t.id || '')) > -1;
  const free   = manual || isFreeTradeSlot_(date, s, t.id);
  return calcFeeCore_(t, free, s, manual);
}

/* คำนวณค่าธรรมเนียม US — รับธง freeSlot จากภายนอกได้ (ใช้ตอน recompute) */
function calcFeeCore_(t, freeSlot, rules, manualFree) {
  const s      = rules || feeRules_();
  const shares = Number(t.shares) || 0;
  const price  = Number(t.price)  || 0;
  const gross  = r2_(shares * price);
  const side   = String(t.side || 'BUY').toUpperCase().trim();
  const isSell = (side === 'SELL' || side === 'W-SELL');
  /* v9.7.20 — Dime ให้สิทธิ์เทรดฟรีรายเดือนกับไม้ขายด้วย (หลักฐาน: สลิป SELL SPCX 7 ธ.ค.
   *           ค่าคอม 0.99 ถูกหักด้วย "รายการฟรีช้องเดือน" · IREN 8 ธ.ค. จ่าย 0.10 เพราะสิทธิ์ถูกใช้ไปแล้ว) */

  /* Dime! Club ระดับ 1 — ฟรีค่าคอมขาซื้อตามวันที่จัดโปร (ไม่กินสิทธิ์ไม้ฟรีรายเดือน) */
  const clubFreeBuy = (!isSell) && (s.freeBuyDates || []).indexOf(dateKey_(t.date)) > -1;

  let isFree = false, feeRule = 'std', chargeable = gross;

  if (clubFreeBuy) {
    chargeable = 0;
    feeRule    = 'free-clubbuy';
  } else if (freeSlot) {
    isFree  = true;
    feeRule = manualFree ? 'free-manual' : 'free-monthly';
    /* เพดานยกเว้น: 0 = ยกเว้นทั้งรายการ · > 0 = ยกเว้นไม่เกินเพดาน ส่วนที่เกินคิดปกติ */
    if (s.freebieMaxUSD > 0) {
      chargeable = r2_(Math.max(0, gross - s.freebieMaxUSD));
      if (chargeable <= 0) { feeRule = 'free-monthly-capped'; }
      else                 { feeRule = 'free-partial'; isFree = false; }
    } else {
      chargeable = 0;
    }
  }
  const fullyFree = (chargeable <= 0);

  const rate     = isSell ? s.usSellRate : s.usBuyRate;
  const perShare = price > 0 && price < s.usSmallThreshold;
  let commission;
  if (fullyFree) {
    commission = 0;
  } else if (perShare) {
    const chShares = gross > 0 ? shares * (chargeable / gross) : 0;
    commission = r2_(chShares * s.usPerShareFee);
  } else {
    commission = r2_(chargeable * rate);
  }

  const vat      = r2_(commission * s.vatRate);
  const secFee   = (isSell && !fullyFree) ? r2_(chargeable * s.secRate) : 0;
  const tafFee   = (isSell && !fullyFree && s.tafPerShare > 0)
                     ? Math.max(s.tafMin, r2_(shares * s.tafPerShare)) : 0;
  const totalFee = r2_(commission + vat + secFee + tafFee);
  const netUSD   = isSell ? r2_(gross - totalFee) : r2_(gross + totalFee);
  const fx       = Number(t.fxRate) > 0 ? Number(t.fxRate) : getFxRate_();

  return { gross, commission, vat, secFee, tafFee, totalFee, netUSD,
           fxRate: fx, netTHB: r2_(netUSD * fx),
           isFreeTrade: fullyFree, feeRule: feeRule,
           freeSlotUsed: (!!freeSlot && !clubFreeBuy) };
}

function calcThaiFee_(p) {
  const s      = feeRules_();
  const date   = p.date || Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const manual = (s.freeTradePicks || []).indexOf(String(p.id || '')) > -1;
  const free   = manual || isFreeTradeSlot_(date, s, p.id);
  return calcThaiFeeCore_(p, free, s, manual);
}

/* คำนวณค่าธรรมเนียมหุ้นไทย — แยก SET Trading / TSD Clearing / Regulatory ตามประกาศ Dime */
function calcThaiFeeCore_(p, freeSlot, rules, manualFree) {
  const s      = rules || feeRules_();
  const shares = Number(p.shares) || 0;
  const price  = Number(p.price)  || 0;
  const gross  = r2_(shares * price);
  const side   = String(p.side || 'BUY').toUpperCase().trim();

  /* Dime! Club ระดับ 1 — ฟรีค่าคอมขาซื้อตามวันที่จัดโปร (ไม่กินสิทธิ์ไม้ฟรีรายเดือน) */
  const isBuy       = side.indexOf('BUY') > -1;
  const clubFreeBuy = isBuy && (s.freeBuyDates || []).indexOf(dateKey_(p.date)) > -1;

  let isFree = false, feeRule = 'std', chargeable = gross;

  if (clubFreeBuy) {
    chargeable = 0;
    feeRule    = 'free-clubbuy';
  } else if (freeSlot) {
    isFree  = true;
    feeRule = manualFree ? 'free-manual' : 'free-monthly';
    if (s.freebieMaxTHB > 0) {
      chargeable = r2_(Math.max(0, gross - s.freebieMaxTHB));
      if (chargeable <= 0) { feeRule = 'free-monthly-capped'; }
      else                 { feeRule = 'free-partial'; isFree = false; }
    } else {
      chargeable = 0;
    }
  }
  const fullyFree = (chargeable <= 0);

  const rate        = isBuy ? s.thBuyRate : s.thSellRate;
  const commission  = fullyFree ? 0 : r2_(chargeable * rate);
  const setFee      = fullyFree ? 0 : r2_(chargeable * s.setRate);
  const tsdFee      = fullyFree ? 0 : r2_(chargeable * s.tsdRate);
  const regFee      = fullyFree ? 0 : r2_(chargeable * s.regRate);
  const clearingFee = r2_(setFee + tsdFee + regFee);
  const vat         = fullyFree ? 0 : r2_((commission + clearingFee) * s.vatRate);
  const totalFee    = r2_(commission + clearingFee + vat);
  const netTHB      = side.includes('BUY') ? r2_(gross + totalFee) : r2_(gross - totalFee);

  return { gross, commission, clearingFee, setFee, tsdFee, regFee, vat, totalFee, netTHB,
           isFreeTrade: fullyFree, feeRule: feeRule,
           freeSlotUsed: (!!freeSlot && !clubFreeBuy) };
}

/* ── Trade Actions + Central Wallet Auto-Hook ────────────── */
function addTrade_(p) {
  if (!p.ticker)               throw new Error('กรุณาระบุ Ticker เช่น TSLA');
  if (!(Number(p.shares) > 0)) throw new Error('จำนวนหุ้นต้องมากกว่าศูนย์');
  if (!(Number(p.price)  > 0)) throw new Error('ราคาต่อหุ้น ($) ต้องมากกว่าศูนย์');

  const ticker = String(p.ticker).toUpperCase().trim();
  const side   = String(p.side || 'BUY').toUpperCase().trim();
  const date   = p.date || Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  ensureFeeColumns_('TRADES');
  ensureReviewColumns_('TRADES');   /* v9.7.0 */
  const f      = calcFee_(Object.assign({}, p, { ticker, side, date }));

  const tradeRow = appendObj_('TRADES', {
    id:         newId_('T'),
    date:       date,
    group:      p.group || '',
    side:       side,
    ticker:     ticker,
    shares:     Number(p.shares),
    price:      Number(p.price),
    commission: f.commission,
    vat:        f.vat,
    secFee:     f.secFee,
    tafFee:     f.tafFee,
    totalFee:   f.totalFee,
    netUSD:     f.netUSD,
    fxRate:     f.fxRate,
    netTHB:     f.netTHB,
    isFreeTrade: f.isFreeTrade ? 'TRUE' : 'FALSE',
    feeRule:     f.feeRule,
    note:       p.note || '',
    reviewStatus: p.reviewStatus || '',   /* v9.7.0 */
    createdAt:  nowStr_()
  });

  /* Auto-Hook เข้ากระเป๋ากลาง (CASHFLOW) ทันทีเมื่อ SELL หรือ BUY */
  if (side === 'SELL' && p.syncWallet !== false) {
    appendObj_('CASHFLOW', {
      id:         newId_('C'),
      date:       date,
      type:       'in',
      wallet:     'sell_usd',
      category:   'พักเงินขายหุ้น (USD)',
      account:    '',
      ticker:     ticker,
      amountUSD:  f.netUSD,  amountTHB:  f.netTHB,
      amount_usd: f.netUSD,  amount_thb: f.netTHB,
      note:       'ขายหุ้น ' + ticker + ' (' + p.shares + ' หุ้น @ $' + p.price + ')',
      createdAt:  nowStr_()
    });
  } else if (side === 'BUY' && p.syncWallet !== false) {
    const useWallet = p.useWallet || 'sell_usd';
    if (useWallet !== 'none') {
      appendObj_('CASHFLOW', {
        id:         newId_('C'),
        date:       date,
        type:       'out',
        wallet:     useWallet,
        category:   'ซื้อหุ้น (USD)',
        account:    '',
        ticker:     ticker,
        amountUSD:  f.netUSD,  amountTHB:  f.netTHB,
        amount_usd: f.netUSD,  amount_thb: f.netTHB,
        note:       'ซื้อหุ้น ' + ticker + ' (' + p.shares + ' หุ้น @ $' + p.price + ')',
        createdAt:  nowStr_()
      });
    }
  }

  try { walletNegGuard_(); } catch (e) {}
  return tradeRow;
}

function addThaiTrade_(p) {
  if (!p.ticker) throw new Error('กรุณาระบุ Ticker หุ้นไทย เช่น BKK:AS');
  if (!(Number(p.shares) > 0)) throw new Error('จำนวนหุ้นต้องมากกว่าศูนย์');
  if (!(Number(p.price)  > 0)) throw new Error('ราคาต่อหุ้น (THB) ต้องมากกว่าศูนย์');

  const ticker = String(p.ticker).toUpperCase().trim();
  const side   = String(p.side || 'BUY').toUpperCase().trim();
  const date   = p.date || Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  ensureFeeColumns_('THAI_TRADES');
  ensureReviewColumns_('THAI_TRADES');   /* v9.7.0 */
  const f      = calcThaiFee_(Object.assign({}, p, { ticker, side, date }));

  const tradeRow = appendObj_('THAI_TRADES', {
    id: newId_('TH'),
    date: date,
    group: p.group || '', side: side, ticker: ticker,
    shares: Number(p.shares), price: Number(p.price),
    commission: f.commission, clearingFee: f.clearingFee, vat: f.vat,
    setFee: f.setFee, tsdFee: f.tsdFee, regulatoryFee: f.regFee,
    totalFee: f.totalFee, netTHB: f.netTHB,
    isFreeTrade: f.isFreeTrade ? 'TRUE' : 'FALSE', feeRule: f.feeRule,
    note: p.note || '', reviewStatus: p.reviewStatus || '',   /* v9.7.0 */ createdAt: nowStr_()
  });

  /* Auto-Hook เข้ากระเป๋ากลาง (CASHFLOW) ทันทีเมื่อ SELL หรือ BUY หุ้นไทย */
  if (side === 'SELL' && p.syncWallet !== false) {
    appendObj_('CASHFLOW', {
      id:         newId_('C'),
      date:       date,
      type:       'in',
      wallet:     'sell_thb',
      category:   'พักเงินขายหุ้น (฿)',
      account:    '',
      ticker:     ticker,
      amountUSD:  0,  amountTHB:  f.netTHB,
      amount_usd: 0,  amount_thb: f.netTHB,
      note:       'ขายหุ้นไทย ' + ticker + ' (' + p.shares + ' หุ้น @ ฿' + p.price + ')',
      createdAt:  nowStr_()
    });
  } else if (side === 'BUY' && p.syncWallet !== false) {
    const useWallet = p.useWallet || 'sell_thb';
    if (useWallet !== 'none') {
      appendObj_('CASHFLOW', {
        id:         newId_('C'),
        date:       date,
        type:       'out',
        wallet:     useWallet,
        category:   'ซื้อหุ้น (฿)',
        account:    '',
        ticker:     ticker,
        amountUSD:  0,  amountTHB:  f.netTHB,
        amount_usd: 0,  amount_thb: f.netTHB,
        note:       'ซื้อหุ้นไทย ' + ticker + ' (' + p.shares + ' หุ้น @ ฿' + p.price + ')',
        createdAt:  nowStr_()
      });
    }
  }

  try { walletNegGuard_(); } catch (e) {}
  return tradeRow;
}

function updateThaiTrade_(p) {
  if (!p.id)                   throw new Error('กรุณาระบุ id ของรายการที่ต้องการแก้ไข');
  if (!p.ticker)               throw new Error('กรุณาระบุ Ticker');
  if (!(Number(p.shares) > 0)) throw new Error('จำนวนหุ้นต้องมากกว่าศูนย์');
  if (!(Number(p.price)  > 0)) throw new Error('ราคาต่อหุ้น (THB) ต้องมากกว่าศูนย์');

  const row = findRow_('THAI_TRADES', p.id);
  if (row < 0) throw new Error('ไม่พบรายการ id: ' + p.id);
  ensureReviewColumns_('THAI_TRADES');

  const sh   = ss_().getSheetByName('THAI_TRADES');
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const old  = sh.getRange(row, 1, 1, head.length).getValues()[0];

  const ticker = String(p.ticker).toUpperCase().trim();
  const side   = String(p.side || old[head.indexOf('side')] || 'BUY').toUpperCase();
  const date   = p.date || (old[head.indexOf('date')] instanceof Date
                    ? Utilities.formatDate(old[head.indexOf('date')], TZ, 'yyyy-MM-dd')
                    : String(old[head.indexOf('date')] || ''));
  let f        = calcThaiFee_(Object.assign({}, p, { ticker, side, date, id: p.id }));
  /* v9.7.86 (D17.1) — สลิปคือความจริงถาวร: แถวที่ feeRule ขึ้นต้น slip จะคงค่าธรรมเนียมเดิม
     เมื่อไม่มีการส่ง feeOverride มาใหม่ (กันการคำนวณทับจาก updateThaiTrade) */
  if (!p.feeOverride) {
    const iRule = head.indexOf('feeRule');
    const oldRule = iRule >= 0 ? String(old[iRule] || '') : '';
    if (oldRule.indexOf('slip') === 0) {
      const col = function(name) { const i = head.indexOf(name); return i >= 0 ? old[i] : ''; };
      f = Object.assign({}, f, {
        commission: Number(col('commission')) || 0,
        clearingFee: Number(col('clearingFee')) || 0,
        setFee: Number(col('setFee')) || 0,
        tsdFee: Number(col('tsdFee')) || 0,
        regFee: Number(col('regulatoryFee')) || 0,
        vat: Number(col('vat')) || 0,
        totalFee: Number(col('totalFee')) || 0,
        netTHB: Number(col('netTHB')) || 0,
        isFreeTrade: String(col('isFreeTrade')).toUpperCase() === 'TRUE',
        feeRule: oldRule
      });
    }
  }
  /* v9.7.85 (D17) — สลิปคือความจริง: ค่าธรรมเนียมจากสลิปแทนสูตรได้ (คูปอง/โปรโมชัน) */
  if (p.feeOverride && typeof p.feeOverride === 'object') {
    const fo = p.feeOverride;
    const pickNum = function(k) { return (fo[k] !== undefined && fo[k] !== '' && isFinite(Number(fo[k]))) ? Number(fo[k]) : f[k]; };
    f = Object.assign({}, f, {
      commission: pickNum('commission'),
      clearingFee: pickNum('clearingFee'),
      setFee: pickNum('setFee'),
      tsdFee: pickNum('tsdFee'),
      regFee: pickNum('regFee'),
      vat: pickNum('vat'),
      totalFee: pickNum('totalFee'),
      netTHB: pickNum('netTHB'),
      isFreeTrade: fo.isFreeTrade === undefined ? f.isFreeTrade : (fo.isFreeTrade === true || String(fo.isFreeTrade).toUpperCase() === 'TRUE'),
      feeRule: fo.feeRule ? String(fo.feeRule) : 'slip'
    });
  }

  const next = head.map(function(h, i) {
    const map = {
      date: p.date, group: p.group, side,
      ticker, shares: Number(p.shares), price: Number(p.price),
      commission: f.commission, clearingFee: f.clearingFee,
      setFee: f.setFee, tsdFee: f.tsdFee, regulatoryFee: f.regFee,
      vat: f.vat, totalFee: f.totalFee, netTHB: f.netTHB,
      isFreeTrade: f.isFreeTrade ? 'TRUE' : 'FALSE', feeRule: f.feeRule,
      reviewStatus: p.reviewStatus,
      note: p.note !== undefined ? p.note : old[i]
    };
    return map[h] !== undefined ? map[h] : old[i];
  });

  sh.getRange(row, 1, 1, head.length).setValues([next]);
  return objFromHead_(head, next);
}

function executeOrder_(id) {
  const row = findRow_('TRADES', id);
  if (row < 0) throw new Error('ไม่พบคำสั่งที่ต้องการจับคู่');
  const sh      = ss_().getSheetByName('TRADES');
  const head    = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const rowVals = sh.getRange(row, 1, 1, head.length).getValues()[0];
  const tObj    = objFromHead_(head, rowVals);
  const sideCol = head.indexOf('side') + 1;
  const curSide = String(tObj.side || '').toUpperCase();
  const target  = curSide === 'W-BUY' ? 'BUY' : curSide === 'W-SELL' ? 'SELL' : curSide;
  sh.getRange(row, sideCol).setValue(target);

  /* Auto-Hook เมื่อจับคู่คำสั่ง W-BUY / W-SELL สำเร็จ */
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  if (target === 'SELL') {
    appendObj_('CASHFLOW', {
      id:        newId_('C'),
      date:      today,
      type:      'in',
      wallet:    'sell_usd',
      category:  'พักเงินขายหุ้น (USD)',
      account:   '',
      ticker:    tObj.ticker || '',
      amountUSD: Number(tObj.netUSD) || 0,
      amountTHB: Number(tObj.netTHB) || 0,
      note:      'จับคู่ขายหุ้น ' + (tObj.ticker || ''),
      createdAt: nowStr_()
    });
  } else if (target === 'BUY') {
    appendObj_('CASHFLOW', {
      id:        newId_('C'),
      date:      today,
      type:      'out',
      wallet:    'sell_usd',
      category:  'ซื้อหุ้น (USD)',
      account:   '',
      ticker:    tObj.ticker || '',
      amountUSD: Number(tObj.netUSD) || 0,
      amountTHB: Number(tObj.netTHB) || 0,
      note:      'จับคู่ซื้อหุ้น ' + (tObj.ticker || ''),
      createdAt: nowStr_()
    });
  }

  return { id, newSide: target };
}

/* ══════════════════════════════════════════════════════════════
 *  v9.7.90 (D21) — กระเป๋าเงินจริง
 *  Dime ให้แลก USD<->THB ภายในได้ทันที และใช้เงินจากขายต่อได้ทันที
 *  → ระบบต้องเตือนถ้าเงินสกุลที่จะซื้อไม่พอ (ต้องแลกก่อน)
 *  → และเตือนถ้ากระเป๋าติดลบหลังบันทึกการซื้อ/ขาย (ลืมบันทึกแลกเงิน)
 * ══════════════════════════════════════════════════════════════ */

/** ยอดคงเหลือกระเป๋า 4 ช่อง จาก CASHFLOW (in = +, out = -) */
function walletBalances_() {
  const out = { sell_usd: 0, sell_thb: 0, div_usd: 0, div_thb: 0 };
  let rows = [];
  try { rows = readTable_('CASHFLOW') || []; } catch (e) { rows = []; }
  rows.forEach(function(r) {
    const w = String(r.wallet || '').trim();
    if (!(w in out)) return;
    const sign = String(r.type || 'in').toLowerCase() === 'in' ? 1 : -1;
    const amt = w.indexOf('_usd') >= 0 ? (Number(r.amountUSD) || 0) : (Number(r.amountTHB) || 0);
    out[w] += sign * amt;
  });
  Object.keys(out).forEach(function(k) { out[k] = Math.round(out[k] * 100) / 100; });
  return out;
}

/** เตือนล่วงหน้าจากแผน BUY ใหม่ ว่าเงินในกระเป๋าสกุลนั้นไม่พอ ต้องแลกเท่าไร */
function walletFundsWarnings_(plans, wallets, fx) {
  const w = wallets || {};
  const r = Number(fx) > 0 ? Number(fx) : getFxRate_();
  const thb = (Number(w.sellTHB) || 0) + (Number(w.divTHB) || 0);
  const usd = (Number(w.sellUSD) || 0) + (Number(w.divUSD) || 0);
  let needTHB = 0, needUSD = 0;
  (plans || []).forEach(function(p) {
    if (String(p.STATUS || 'PLANNED').toUpperCase() !== 'PLANNED') return;
    if (isTrue_(p.DONE)) return;
    if (typeof isVoidRow_ === 'function' && isVoidRow_(p)) return;
    if (String(p.ACTION || '').toUpperCase() !== 'BUY') return;
    const amt = (Number(p.SHARES) || 0) * (Number(p.PRICE_REF) || 0);
    if (!(amt > 0)) return;
    const isTH = String(p.TICKER || '').indexOf('BKK:') === 0 ||
                 String(p.MARKET || '').toUpperCase() === 'TH';
    if (isTH) needTHB += amt; else needUSD += amt;
  });
  const out = [];
  if (needTHB > thb + 0.005) {
    const shortTHB = r2_(needTHB - thb);
    out.push('⚠ เงิน ฿ ไม่พอ: แผนใช้ ฿' + Math.round(needTHB).toLocaleString('en-US') +
             ' · กระเป๋า ฿' + Math.round(thb).toLocaleString('en-US') +
             ' → ขาด ฿' + Math.round(shortTHB).toLocaleString('en-US') +
             ' → แลก USD ≈ $' + r2_(shortTHB / r));
  }
  if (needUSD > usd + 0.005) {
    const shortUSD = r2_(needUSD - usd);
    out.push('⚠ เงิน $ ไม่พอ: แผนใช้ $' + needUSD.toFixed(2) + ' · กระเป๋า $' + usd.toFixed(2) +
             ' → ขาด $' + shortUSD.toFixed(2) + ' → แลก ฿ ≈ ' +
             Math.round(shortUSD * r).toLocaleString('en-US'));
  }
  return out;
}

/** หลังบันทึกการซื้อ/ขาย: ถ้ากระเป๋าติดลบ = ลืมบันทึกการแลกเงิน → เตือน Telegram วันละครั้ง */
function walletNegGuard_() {
  let bal = null;
  try { bal = walletBalances_(); } catch (e) { return; }
  const neg = Object.keys(bal).filter(function(k) { return bal[k] < -0.005; });
  if (!neg.length) return;
  const p = prop_();
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const key = 'WALLET_NEG_ALERT_' + today;
  if (p.getProperty(key) === today) return;
  const parts = neg.map(function(k) {
    return '• ' + k + ' : ' + (k.indexOf('_usd') >= 0 ? '$' + bal[k].toFixed(2) : '฿' + Math.round(bal[k]).toLocaleString('en-US'));
  });
  const msg = '⚠️ <b>กระเป๋าติดลบ — อาจลืมบันทึกการแลกเงิน</b>\n' + parts.join('\n') +
    '\n\nเปิดหน้า Cashflow → ปุ่ม "แลกตามส่วนขาด" → บันทึกคู่แลกเงินตามรายการ Dime (FX ณ จุดแลก)';
  try {
    sendTelegram_(msg, { kind: 'ALERT', source: 'walletGuard' });
    p.setProperty(key, today);
    sysLog_('WALLET_NEGATIVE', { balances: bal });
  } catch (e) {}
}

function addCashflow_(p) {
  ensureReviewColumns_('CASHFLOW');   /* v9.7.0 */
  const fx     = Number(p.fxRate) > 0 ? Number(p.fxRate) : getFxRate_();
  const wallet = String(p.wallet || 'general').trim();
  const ticker = String(p.ticker || '').toUpperCase().trim();
  let amtUSD   = Number(p.amountUSD !== undefined ? p.amountUSD : p.amount_usd) || 0;
  let amtTHB   = Number(p.amountTHB !== undefined ? p.amountTHB : p.amount_thb) || 0;

  if (wallet.indexOf('_usd') > -1 && amtUSD > 0 && amtTHB <= 0) {
    amtTHB = r2_(amtUSD * fx);
  } else if (wallet.indexOf('_usd') > -1 && amtTHB > 0 && amtUSD <= 0) {
    amtUSD = r2_(amtTHB / fx);
  }

  if (amtTHB <= 0 && amtUSD <= 0) throw new Error('จำนวนเงินต้องมากกว่าศูนย์');

  // Backward compat: เก็บทั้ง camelCase (amountUSD) และ snake_case (amount_usd)
  // เพื่อรองรับ CASHFLOW Sheet ที่อาจยังมี header เก่าหรือใหม่
  const cfUSD = r2_(amtUSD);
  const cfTHB = r2_(amtTHB);
  const cfRec = appendObj_('CASHFLOW', {
    id:         newId_('C'),
    date:       p.date || Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'),
    type:       p.type || 'in',
    wallet:     wallet,
    category:   p.category || '',
    account:    wallet === 'general' ? (p.account || '') : '',
    ticker:     ticker,
    amountUSD:  cfUSD,
    amountTHB:  cfTHB,
    amount_usd: cfUSD,
    amount_thb: cfTHB,
    note:       p.note || '',
    reviewStatus: p.reviewStatus || '',   /* v9.7.0 */
    createdAt:  nowStr_()
  });
  try { walletNegGuard_(); } catch (e) {}
  return cfRec;
}

function addAccount_(p) {
  if (!p.name) throw new Error('กรุณาระบุชื่อบัญชี');
  return appendObj_('ACCOUNTS', {
    id: newId_('A'), name: p.name, nameEn: p.nameEn || p.name,
    type: p.type || 'bank', currency: p.currency || 'THB',
    openingBalance: Number(p.openingBalance) || 0,
    bank: p.bank || '', active: true
  });
}

/* ── Task Tracker (แท็บ TASK) ──────────────────────────────
 *  ใช้บันทึกงานอัตโนมัติตอน End Session
 *  คอลัมน์จริงในชีต: ADD DATE | PRIORITY | DESCRIPTION | HARD LEVEL | EFFECTED |
 *                   VERSION (FE/BE) | A.I. EDITOR | FINISH DATE | STATUS
 * ─────────────────────────────────────────────────────────── */
function addTask_(p) {
  const desc = String(p.description || '').trim();
  if (!desc) throw new Error('กรุณาระบุ DESCRIPTION');
  if (desc.length > 120) throw new Error('DESCRIPTION ยาวเกิน 120 ตัวอักษร');

  const prio = String(p.priority || 'MID').toUpperCase().trim();
  if (['HIGH', 'MID', 'LOW'].indexOf(prio) === -1) {
    throw new Error('PRIORITY ต้องเป็น HIGH / MID / LOW');
  }

  const today      = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const addDate    = String(p.addDate || today).slice(0, 10);
  const finishDate = String(p.finishDate || addDate).slice(0, 10);

  const sh = ss_().getSheetByName('TASK');
  if (!sh) throw new Error('ไม่พบแท็บ TASK');
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
                 .map(function(h) { return String(h).trim(); });

  /* กันบันทึกซ้ำ: ADD DATE + DESCRIPTION ตรงกันถือว่ามีแล้ว */
  if (sh.getLastRow() > 1) {
    const rows  = sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getValues();
    const iAdd  = head.indexOf('ADD DATE');
    const iDesc = head.indexOf('DESCRIPTION');
    for (let i = 0; i < rows.length; i++) {
      const d    = String(rows[i][iDesc] === undefined ? '' : rows[i][iDesc]).trim();
      const raw  = rows[i][iAdd];
      const dStr = (raw instanceof Date)
        ? Utilities.formatDate(raw, TZ, 'yyyy-MM-dd')
        : String(raw || '').trim().slice(0, 10);
      if (d === desc && dStr === addDate) {
        return { added: false, skipped: true, reason: 'มีรายการนี้อยู่แล้ว', addDate: addDate, description: desc };
      }
    }
  }

  const rec = {};
  rec['ADD DATE']        = addDate;
  rec['PRIORITY']        = prio;
  rec['DESCRIPTION']     = desc;
  rec['HARD LEVEL']      = String(p.hardLevel || '').trim();
  rec['EFFECTED']        = String(p.effected || '').trim();
  rec['VERSION (FE/BE)'] = String(p.version || 'N/A').trim();
  rec['A.I. EDITOR']     = String(p.aiEditor || '').trim();
  rec['FINISH DATE']     = finishDate;
  rec['STATUS']          = String(p.status || 'DONE').toUpperCase().trim();

  sh.appendRow(head.map(function(h) { return rec[h] === undefined ? '' : rec[h]; }));
  return { added: true, row: rec };
}

function addTicker_(ticker) {
  /* MARKET tab removed v9.4.0 — function kept for API compatibility */
  const t = String(ticker || '').toUpperCase().trim();
  if (!t) return { added: false };
  return { added: true, ticker: t };
}

/* ── REALTIME Sheet Reader ───────────────────────────────── */
function readRealtime_() {
  const sh = ss_().getSheetByName(RT.SHEET);
  if (!sh) { Logger.log('[readRealtime_] sheet not found — using fallback'); return _rtFallback_(); }

  try {
    const misc      = sh.getRange(RT.MISC_RANGE).getValues();
    const fxRate    = parseFloat(misc[0][0]) || 33.14;
    const btcUSD    = parseFloat(String(misc[1][0]).replace(/[,\s$]/g,''))  || 0;
    const goldWorld = parseFloat(String(misc[2][0]).replace(/[,\s$]/g,''))  || 0;
    const goldTH    = parseFloat(String(misc[3][0]).replace(/[,\s฿]/g,''))  || 0;

    const fxData    = sh.getRange(RT.FOREX_RANGE).getValues();
    const terminals = {};
    RT.FOREX_TERM_ROWS.forEach(function(rowNum, i) {
      const r = fxData[rowNum - 1];
      const nameFull  = String(r[1] || '');
      const growthRaw = Number(r[5]) || 0;
      const growth    = (growthRaw > 0 && growthRaw < 1) ? r2_(growthRaw * 100) : r2_(growthRaw);
      terminals[RT.FOREX_TERM_KEY[i]] = {
        terminalCode:   RT.FOREX_TERM_KEY[i],
        terminalTitle:  (nameFull.split('—')[0] || nameFull).trim(),
        terminalDetail: nameFull,
        balanceUSD: Number(r[2]) || 0,
        equityUSD:  Number(r[3]) || 0,
        pnlUSD:     Number(r[4]) || 0,
        growth, sinc: RT.FOREX_START
      };
    });

    const usData  = sh.getRange(RT.US_RANGE).getValues();
    const priceMap = {}, stats52 = {}, groupMap = {};
    usData.forEach(function(r) {
      const ticker = String(r[RT.US_COL.TICKER] || '').trim().toUpperCase();
      if (!ticker) return;
      const price  = Number(r[RT.US_COL.PRICE])  || 0;
      const low52  = Number(r[RT.US_COL.LOW52])  || r2_(price * 0.7);
      const high52 = Number(r[RT.US_COL.HIGH52]) || r2_(price * 1.3);
      if (price > RT.GUARD_USD) priceMap[ticker] = price;
      stats52[ticker]  = { low52, high52 };
      groupMap[ticker] = String(r[RT.US_COL.GROUP] || '');
    });

    const thaiData = sh.getRange(RT.THAI_RANGE).getValues();
    const strip    = function(v) { return String(v || '0').replace(/[฿,\s]/g,''); };
    thaiData.forEach(function(r) {
      const ticker = String(r[RT.THAI_COL.TICKER] || '').trim().toUpperCase();
      if (!ticker) return;
      const price  = parseFloat(strip(r[RT.THAI_COL.PRICE]))  || 0;
      const low52  = parseFloat(strip(r[RT.THAI_COL.LOW52]))  || r2_(price * 0.7);
      const high52 = parseFloat(strip(r[RT.THAI_COL.HIGH52])) || r2_(price * 1.3);
      if (price > RT.GUARD_THB) priceMap[ticker] = price;
      stats52[ticker]  = { low52, high52 };
      groupMap[ticker] = String(r[RT.THAI_COL.GROUP] || '');
    });

    /* v9.7.74 (D10) — สัดส่วนเป้า H6:I8 + tolerance H9:I9 */
    let allocRaw = null;
    try {
      const arows = sh.getRange(RT.ALLOC_RANGE).getValues();
      const toNum = function(v) { const n = parseFloat(String(v == null ? '' : v).replace(/[%฿,\s]/g, '')); return isFinite(n) ? n : null; };
      allocRaw = { cash: toNum(arows[0] && arows[0][1]), th: toNum(arows[1] && arows[1][1]),
                   us: toNum(arows[2] && arows[2][1]), tol: toNum(arows[3] && arows[3][1]) };
    } catch (e) { allocRaw = null; }

    return { fxRate, btcUSD, goldTH, goldWorld, terminals, priceMap, stats52, groupMap, allocRaw };
  } catch(err) {
    Logger.log('[readRealtime_] Error: ' + err.message + ' — fallback');
    return _rtFallback_();
  }
}

function _rtFallback_() {
  return {
    fxRate: 33.14, btcUSD: 0, goldTH: 0, goldWorld: 0, allocRaw: null,
    terminals: {
      'Terminal-01': { terminalCode:'Terminal-01', terminalTitle:'Terminal A', terminalDetail:'Terminal A', balanceUSD:400,  equityUSD:436,  pnlUSD:36,  growth:9.00,  sinc:'2026-08-01' },
      'Terminal-02': { terminalCode:'Terminal-02', terminalTitle:'Terminal B', terminalDetail:'Terminal B', balanceUSD:600,  equityUSD:648,  pnlUSD:48,  growth:8.00,  sinc:'2026-08-01' },
      'Terminal-03': { terminalCode:'Terminal-03', terminalTitle:'Terminal C', terminalDetail:'Terminal C', balanceUSD:1000, equityUSD:1162, pnlUSD:162, growth:16.20, sinc:'2026-08-01' },
      'Terminal-04': { terminalCode:'Terminal-04', terminalTitle:'Terminal D', terminalDetail:'Terminal D', balanceUSD:650,  equityUSD:712,  pnlUSD:62,  growth:9.54,  sinc:'2026-08-01' }
    },
    priceMap: {}, stats52: {}, groupMap: {}
  };
}

/* ── v9.7.74 (D10) สัดส่วนเป้าจาก REALTIME ────────────────── */
const ALLOC_DEFAULT_ = { cash: 12, th: 25, us: 63, tol: 5 };

/**
 * แปลง rt.allocRaw เป็นสัดส่วนที่ใช้จริง
 * - ค่าครบและรวมได้ → ปรับให้รวม 100 (ถ้าจำเป็น) แล้วคืน adjusted=true
 * - ค่าเสีย/รวม <= 0 → ใช้ค่าเดิม 12/25/63 + warning
 * คืน { cash, th, us, tol, sum, adjusted, source, warning }
 */
function allocConfig_(rt) {
  const d = ALLOC_DEFAULT_;
  const raw = (rt && rt.allocRaw) || null;
  const num = function(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; };
  const c = num(raw && raw.cash), t = num(raw && raw.th), u = num(raw && raw.us);
  const tolRaw = num(raw && raw.tol);

  if (c === null || t === null || u === null || !(c + t + u > 0)) {
    return { cash: d.cash, th: d.th, us: d.us, tol: d.tol, sum: d.cash + d.th + d.us,
             adjusted: false, source: 'default',
             warning: 'อ่านสัดส่วนจาก REALTIME ไม่ได้ — ใช้ค่าเดิม ' + d.cash + '/' + d.th + '/' + d.us };
  }

  let cc = c, tt = t, uu = u;
  let sum0 = c + t + u;
  /* v9.7.75 — ชีตอาจเก็บเป็นเศษส่วน (0.15/0.25/0.60) จากรูปแบบเปอร์เซ็นต์ */
  let scaled = false;
  if (sum0 > 0 && sum0 <= 1.5) {
    cc = c * 100; tt = t * 100; uu = u * 100;
    sum0 = cc + tt + uu;
    scaled = true;
  }
  let adjusted = false;
  if (Math.abs(sum0 - 100) > 0.05) {
    const k = 100 / sum0;
    const r1 = function(v) { return Math.round(v * 10) / 10; };
    cc = r1(cc * k); tt = r1(tt * k); uu = r1(uu * k);
    uu = r1(uu + (100 - (cc + tt + uu)));   /* เก็บเศษให้ครบ 100 */
    adjusted = true;
  }

  let tol = (tolRaw === null) ? d.tol : tolRaw;
  if (tol > 0 && tol <= 1) tol = tol * 100;   /* v9.7.75 — tol ที่เก็บเป็นเศษส่วน */
  if (!(tol > 0)) tol = d.tol;
  if (tol > 20) tol = 20;

  return { cash: cc, th: tt, us: uu, tol: tol, sum: r2_(cc + tt + uu),
           adjusted: adjusted, scaled: scaled, source: 'sheet',
           warning: adjusted ? ('ปรับสัดส่วนให้รวม 100 อัตโนมัติ จาก ' + c + '/' + t + '/' + u) : '' };
}

/* ══════════════════════════════════════════════════════════════
 *  v9.7.76 (D11) — สัญญาณชีพ (heartbeat)
 *  ถ้าไม่มี ROUND_SENT ของรอบภายในเวลาที่กำหนด = แจ้ง Telegram ซ้ำ
 * ══════════════════════════════════════════════════════════════ */

/** หา ROUND_SENT ของวันนั้นใน AUDIT (สแกนย้อนหลัง 400 แถว) */
function lastRoundSent_(round, market, dayKey) {
  let rows = [];
  try { rows = auditList_() || []; } catch (e) { rows = []; }
  const stop = Math.max(0, rows.length - 400);
  for (let i = rows.length - 1; i >= stop; i--) {
    const r = rows[i] || {};
    if (String(r.ACTION || '').toUpperCase() !== 'ROUND_SENT') continue;
    if (String(r.AT || '').slice(0, 10) !== dayKey) continue;
    let d = {};
    try { d = JSON.parse(String(r.DETAIL || '{}')); } catch (e) { d = {}; }
    if (String(d.round || '').toUpperCase() !== round) continue;
    if (market && String(d.market || '').toUpperCase() !== market) continue;
    return { found: true, at: String(r.AT || ''), detail: d };
  }
  return { found: false };
}

/**
 * ตรวจสัญญาณชีพของรอบ · payload {round?, force?}
 * force = true ใช้ทดสอบ (ข้ามการกันซ้ำและไม่เขียน property)
 */
function heartbeatCheck_(p) {
  p = p || {};
  const now  = new Date();
  const hh   = Number(Utilities.formatDate(now, TZ, 'HH'));
  const round = String(p.round || (hh < 12 ? 'AM' : 'PM')).toUpperCase() === 'AM' ? 'AM' : 'PM';
  const market = round === 'AM' ? 'TH' : 'US';
  const today = Utilities.formatDate(now, TZ, 'yyyy-MM-dd');
  const force = isTrueRaw_(p.force);

  if (!force && !isTradingDay_(market, today)) {
    return { ok: true, skipped: 'holiday', round: round, market: market, date: today };
  }

  const hit = lastRoundSent_(round, market, today);
  if (hit.found && !force) {
    return { ok: true, alive: true, round: round, market: market, at: hit.at };
  }

  const key = 'HEARTBEAT_' + round + '_DATE';
  if (!force && prop_().getProperty(key) === today) {
    return { ok: true, alerted: false, duplicate: true, round: round, market: market };
  }

  const label = round === 'AM' ? 'รอบเช้า (08:45)' : 'รอบค่ำ (20:15)';
  const msg = '🚨 <b>สัญญาณชีพ</b> · ' + today + '\n'
    + 'ไม่พบข้อความ' + label + ' ของตลาด' + (market === 'TH' ? 'ไทย' : 'สหรัฐ')
    + ' ภายในเวลาที่กำหนด\n'
    + 'ระบบอาจหยุดทำงาน — ตรวจ trigger dayTradeCron · deploy · สิทธิ์ชีต';

  let sent = false, err = '';
  try { sendTelegram_(msg, { kind: 'ALERT', source: 'heartbeat' }); sent = true; }
  catch (e) { err = String((e && e.message) || e); }

  if (!force) { try { prop_().setProperty(key, today); } catch (e) {} }
  sysLog_('HEARTBEAT_ALERT', { round: round, market: market, sent: sent, error: err, forced: force }, { kind: 'SYSTEM' });

  return { ok: sent, round: round, market: market, date: today, sent: sent, error: err, forced: force };
}

/** สถานะสัญญาณชีพสำหรับตรวจด้วยมือ */
function heartbeatStatus_() {
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  return {
    today: today,
    am: lastRoundSent_('AM', 'TH', today),
    pm: lastRoundSent_('PM', 'US', today),
    cron: lastCronInfo_(),
    lastAlertAM: prop_().getProperty('HEARTBEAT_AM_DATE') || '',
    lastAlertPM: prop_().getProperty('HEARTBEAT_PM_DATE') || ''
  };
}

/** ติดตั้ง trigger 09:15 (ไทย) และ 20:45 (สหรัฐ) */
function installHeartbeatTriggers_() {
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (t.getHandlerFunction() === 'heartbeatCheck_') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('heartbeatCheck_').timeBased().atHour(9).nearMinute(15).everyDays(1).inTimezone(TZ).create();
  ScriptApp.newTrigger('heartbeatCheck_').timeBased().atHour(20).nearMinute(45).everyDays(1).inTimezone(TZ).create();
  return { installed: 2, at: ['09:15', '20:45'] };
}

/* ── Telegram ────────────────────────────────────────────── */
function ensureTelegramLogSheet_() {
  const ssc = ss_();
  let sh = ssc.getSheetByName('TELEGRAM_LOG');
  if (!sh) sh = ssc.insertSheet('TELEGRAM_LOG');
  const head = ['TIME', 'CHAT_ID', 'KIND', 'TEXT', 'SOURCE', 'OK', 'RULE_ID', 'TICKER', 'VALUE',
                'PRICE', 'COOLDOWN_MIN', 'MARKET_OPEN', 'IS_TEST', 'STATUS', 'SENT_AT', 'MARKET'];
  const cur = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), head.length))
                .getValues()[0].map(function(h) { return String(h || '').trim(); });
  let changed = false;
  head.forEach(function(h, i) { if (cur[i] !== h) { sh.getRange(1, i + 1).setValue(h); changed = true; } });
  if (sh.getLastRow() === 0) sh.appendRow(head);
  if (changed || sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, head.length).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function logTelegram_(chatId, text, opts, ok) {
  try {
    const sh = ensureTelegramLogSheet_();
    sh.appendRow([
      Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'),
      String(chatId || ''),
      String((opts && opts.kind) || 'general'),
      String(text || '').slice(0, 4000),
      String((opts && opts.source) || ''),
      ok ? 'TRUE' : 'FALSE',
      String((opts && opts.ruleId) || ''),
      String((opts && opts.ticker) || ''),
      (opts && opts.value !== undefined && opts.value !== null) ? String(opts.value) : '',
      (opts && opts.price !== undefined && opts.price !== null) ? Number(opts.price) : '',
      (opts && opts.cooldownMin !== undefined && opts.cooldownMin !== null) ? Number(opts.cooldownMin) : '',
      (opts && opts.marketOpen !== undefined) ? (opts.marketOpen ? 'TRUE' : 'FALSE') : '',
      (opts && opts.isTest) ? 'TRUE' : 'FALSE',
      'SENT',
      Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'),
      String((opts && opts.market) || 'ALL')
    ]);
  } catch (e) {}
}

function sendTelegram_(message, opts) {
  const s      = getSettings_();
  const token  = s.telegramToken  || s.InpToken  || '';
  const chatId = s.telegramChatId || s.InpChatID || '';
  if (!token || !chatId) throw new Error('ยังไม่ได้ตั้งค่า telegramToken หรือ telegramChatId');

  try {
    const res     = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'post', contentType: 'application/json',
      payload: JSON.stringify({ chat_id: chatId, text: message, parse_mode: 'HTML' }),
      muteHttpExceptions: true
    });
    const resData = JSON.parse(res.getContentText());
    if (!resData.ok) throw new Error(resData.description || 'ส่ง Telegram ไม่สำเร็จ');
    logTelegram_(chatId, message, opts, true);
    return { ok: true, sent: true };
  } catch (e) {
    logTelegram_(chatId, message, opts, false);
    throw e;
  }
}

function listTelegramLog_(p) {
  const rows = readTable_('TELEGRAM_LOG') || [];
  const limit = Math.max(1, Math.min(Number((p && p.limit) || 200), 1000));
  return rows.slice(-limit);
}

function testTelegramAlert_(p) {
  const ticker = String(p.ticker || 'TEST').toUpperCase().trim();
  const msg    = '🔔 <b>ทดสอบการแจ้งเตือนพอร์ตการลงทุน</b>\n'
               + '📈 สัญลักษณ์: <b>' + ticker + '</b>\n'
               + '💵 ข้อความ: เชื่อมต่อระบบ Telegram Bot สำเร็จแล้ว!\n'
               + '⏰ เวลา: ' + nowStr_();
  alertSend_('R-TEST', 'SYSTEM', ticker, ticker, msg, { isTest: true });
  bumpRuleSent_('R-TEST');
  return { ok: true, sent: true };
}

/* v9.7.18 — saveAlert เขียนลง ALERT_TARGETS (ชีตเป้าราคา) */
function saveAlert_(p) {
  p = p || {};
  const ticker = String(p.ticker || '').toUpperCase().trim();
  if (!ticker) throw new Error('ต้องระบุ ticker');
  try { addTicker_(ticker); } catch (e) {}
  return saveAlertTarget_({
    ticker: ticker,
    type: p.type || '',
    buy:  p.targetBuyPrice,
    sell: p.targetSellPrice,
    isBuy:  p.isBuyAlertActive,
    isSell: p.isSellAlertActive,
    pause: p.pauseAutoAlert,
    note: p.note
  });
}

function deleteAlert_(id) {
  return deleteRow_('ALERT_TARGETS', id);
}

/* ── Market Hours Guard (v9.5.8) ────────────────────────────────
 *  อ่านช่วงเวลาจาก CONFIG (section = SETTINGS) หน่วย HHMM
 *    mktTHStart 0930 · mktTHEnd 1630
 *    mktUSStart 2000 · mktUSEnd 2200
 *  เงื่อนไข: จันทร์–ศุกร์ เท่านั้น · นอกช่วง = ไม่ส่ง alert ทุกประเภท
 *  ยังไม่กันวันหยุดนักขัตฤกษ์ (ตามที่ผู้ใช้ยืนยัน)
 * ─────────────────────────────────────────────────────────────── */
let MARKET_RULES_CACHE_ = null;

function marketRules_() {
  if (MARKET_RULES_CACHE_) return MARKET_RULES_CACHE_;
  const s = getSettings_();
  function hm(key, dflt) {
    const raw = String(s[key] === undefined || s[key] === null ? '' : s[key]).replace(/[^0-9]/g, '');
    if (!raw) return dflt;
    const v = Number(raw);
    return (v >= 0 && v <= 2359) ? v : dflt;
  }
  /* v9.7.18 — US ใช้หน้าต่างที่คำนวณจาก DST อัตโนมัติ (usDstAuto) */
  const usw = usNotifyWindow_();
  MARKET_RULES_CACHE_ = {
    thStart: hm('mktTHStart', 930),
    thEnd:   hm('mktTHEnd', 1630),
    usStart: usw.start,
    usEnd:   usw.end,
    usAuto:  usw.auto,
    usDst:   usw.dst
  };
  return MARKET_RULES_CACHE_;
}

/** ตรวจว่าเวลา `when` อยู่ในช่วงเปิดทำการของตลาดนั้นหรือไม่ (แยกไว้เพื่อทดสอบ) */
function marketOpenAt_(market, when) {
  const r  = marketRules_();
  const dt = when || new Date();
  const dateKey = Utilities.formatDate(dt, TZ, 'yyyy-MM-dd');
  const hm  = Number(Utilities.formatDate(dt, TZ, 'HHmm')); // เช่น 2130
  return marketOpenOn_(market, dateKey, hm, r);
}

/**
 * v9.7.32 — ตรรกะเปิดตลาดแบบ pure: วันทำการ + ไม่ใช่วันหยุด + อยู่ในช่วงเวลา
 * market: 'TH' | 'US' · dateKey: yyyy-MM-dd (เวลาไทย) · hhmm: 930 / 2130
 */
function marketOpenOn_(market, dateKey, hhmm, rules) {
  const m = String(market || '').toUpperCase();
  const r = rules || {};
  const dt = new Date(String(dateKey || '') + 'T12:00:00+07:00');
  if (isNaN(dt.getTime())) return false;
  const dow = dt.getDay();                 // 0 = อาทิตย์, 6 = เสาร์
  if (dow === 0 || dow === 6) return false;
  if (isMarketHoliday_(m, dateKey)) return false;   // v9.7.32

  const h = Number(hhmm) || 0;
  if (m === 'TH') return h >= Number(r.thStart || 0) && h <= Number(r.thEnd || 0);
  if (m === 'US') return h >= Number(r.usStart || 0) && h <= Number(r.usEnd || 0);
  return true;
}

function isMarketOpen_(market) {
  return marketOpenAt_(market, new Date());
}

/** v9.7.45 — เติมแถว CONFIG (section SETTINGS) แบบไม่ทับของเดิม ใช้ร่วมกันทุก seed */
function seedConfigRows_(rows) {
  const sh = ss_().getSheetByName('CONFIG');
  if (!sh) throw new Error('ไม่พบแท็บ CONFIG');
  const head = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0]
                 .map(function(h) { return String(h || '').trim(); });
  ['key', 'value', 'section'].forEach(function(k) {
    if (head.indexOf(k) === -1) throw new Error('แท็บ CONFIG ไม่มีคอลัมน์ "' + k + '" — ตรวจก่อนรัน');
  });
  const cur = {};
  readTable_('CONFIG').forEach(function(r) {
    if (String(r.section || '').toUpperCase() === 'SETTINGS') cur[String(r.key).trim()] = true;
  });
  let added = 0;
  rows.forEach(function(row) {
    if (cur[row[0]]) return;
    appendObj_('CONFIG', {
      key: row[0], value: row[1], labelTh: row[2], labelEn: row[3],
      note: row[4], section: 'SETTINGS'
    });
    added++;
  });
  resetSettingsCache_();
  return { added: added, existed: rows.length - added };
}

/** เติม key ช่วงเวลาตลาดลง CONFIG (รันครั้งเดียวจากหน้า Editor) */
function seedMarketHours() {
  const rows = [
    ['mktTHStart', '0930', 'เวลาเปิดทำการหุ้นไทย', 'TH Market Open',  'HHMM เช่น 0930'],
    ['mktTHEnd',   '1630', 'เวลาปิดทำการหุ้นไทย',  'TH Market Close', 'HHMM เช่น 1630'],
    ['mktUSStart', '2000', 'เวลาเปิดทำการหุ้น US', 'US Market Open',  'HHMM เช่น 2000'],
    ['mktUSEnd',   '2200', 'เวลาปิดทำการหุ้น US',  'US Market Close', 'HHMM เช่น 2200']
  ];
  const res = seedConfigRows_(rows);
  MARKET_RULES_CACHE_ = null;
  const msg = 'เพิ่มช่วงเวลาตลาด ' + res.added + ' รายการ · มีอยู่แล้ว ' + res.existed;
  Logger.log(msg);
  return msg;
}

/* ══════════════════════════════════════════════════════════════
 *  v9.7.37 — SYSTEM LOG + CRON GUARDS
 *  ข้อความวินิจฉัยระบบไม่ปนกับข้อความเทรด: เก็บใน AUDIT (KIND=SYSTEM)
 * ══════════════════════════════════════════════════════════════ */

const CRON_BUDGET_MS_     = 180000;   /* 3 นาที — ต่ำกว่าเพดาน 6 นาทีของ Apps Script */
const CRON_SLOW_MS_       = 60000;
const SUMMARY_MIN_GAP_MS_ = 900000;   /* คำนวณพอร์ตหนักได้ถี่สุด 15 นาที */
const EXIT_DAILY_CAP_     = 2;        /* แผน EXIT สูงสุด 2/วัน */

function sysLog_(action, detail, opts) {
  try {
    const o = opts || {};
    auditAdd_({
      action: String(action || 'SYSTEM'),
      kind: String(o.kind || 'SYSTEM'),
      detail: (detail && typeof detail === 'object') ? detail : { msg: String(detail || '') },
      source: String(o.source || ''),
      actor: 'system'
    });
  } catch (e) {}
}

function cronBeat_(ms, ok, note) {
  try {
    const p = prop_();
    p.setProperty('LAST_CRON_AT', nowStr_());
    p.setProperty('LAST_CRON_MS', String(Math.round(ms)));
    p.setProperty('LAST_CRON_OK', ok ? 'TRUE' : 'FALSE');
    p.setProperty('LAST_CRON_NOTE', note ? String(note).slice(0, 180) : '');
  } catch (e) {}
}

function lastCronInfo_() {
  try {
    const p = prop_();
    return { at: p.getProperty('LAST_CRON_AT') || '',
             ms: Number(p.getProperty('LAST_CRON_MS') || 0),
             ok: p.getProperty('LAST_CRON_OK') === 'TRUE',
             note: p.getProperty('LAST_CRON_NOTE') || '' };
  } catch (e) { return { at: '', ms: 0, ok: false, note: '' }; }
}

/** ฐานคำนวณพอร์ต (หนัก) — จำกัดให้ไม่ถี่กว่า 15 นาที เว้นแต่สั่ง force */
function summaryGate_(force) {
  try {
    const p = prop_();
    const last = Number(p.getProperty('LAST_SUMMARY_AT') || 0);
    const now  = Date.now();
    if (!force && last && (now - last) < SUMMARY_MIN_GAP_MS_) return null;
    p.setProperty('LAST_SUMMARY_AT', String(now));
  } catch (e) {}
  return API_computeSummary_(readRealtime_());
}

/* ── EXIT cap + halt รายวัน ─────────────────────────────── */
function exitsToday_() {
  const t = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  /* v9.7.38 — อ่านชีตตรง ๆ (ไม่ผ่านตัวช่วยที่ใช้ lock) กัน cronStatus ค้างระหว่าง cron ทำงาน */
  let rows = [];
  try { rows = readTable_('DAY_TRADE') || []; } catch (e) { rows = []; }
  return rows.filter(function(p) {
    if (voidFlagOf_(p) === 'IGNORE') return false;   /* v9.7.71 — ยกเลิกแล้วไม่นับ */
    return String(p.ACTION || '').toUpperCase() === 'EXIT' && dateKey_(p.DATE) === t;
  }).length;
}

function tradingHalted_() {
  try {
    return prop_().getProperty('TRADING_HALT') === Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  } catch (e) { return false; }
}

function haltTrading_(why) {
  const t = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  try { prop_().setProperty('TRADING_HALT', t); } catch (e) {}
  sysLog_('TRADING_HALT', { date: t, reason: String(why || '') });
}

/** คืน true ถ้าสร้าง EXIT ได้ · false ถ้าครบเพดาน (และสั่ง halt) */
function exitAllowed_() {
  if (tradingHalted_()) return false;
  if (exitsToday_() >= EXIT_DAILY_CAP_) {
    haltTrading_('EXIT ครบ ' + EXIT_DAILY_CAP_ + ' แผน/วัน');
    return false;
  }
  return true;
}

/** action systemLog — อ่าน AUDIT เฉพาะ KIND=SYSTEM (หน้าเว็บเท่านั้น) */
function systemLog_(p) {
  p = p || {};
  const n = Math.max(1, Math.min(Number(p.limit) || 20, 200));
  const rows = (auditList_() || []).filter(function(r) {
    return String(r.KIND || '').toUpperCase() === 'SYSTEM';
  });
  return rows.slice(-n).reverse();
}

/** action cronReset — ปลด halt รายวัน (ต้องส่ง force:true) */
function cronReset_(p) {
  p = p || {};
  if (!isTrueRaw_(p.force)) throw new Error('ต้องส่ง force:true เพื่อปลด halt');
  try { prop_().deleteProperty('TRADING_HALT'); } catch (e) {}
  sysLog_('HALT_RESET', { by: 'manual', force: true });
  return { ok: true, halted: tradingHalted_() };
}

/** action installAlertsTrigger — ตั้ง trigger สแกนใหม่ (ทุก N นาที) */
function installAlertsTrigger_(p) {
  p = p || {};
  const mins = Math.max(5, Math.min(Number(p.minutes) || 10, 30));
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (t.getHandlerFunction() === 'checkPriceAlertsCron') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('checkPriceAlertsCron').timeBased().everyMinutes(mins).create();
  sysLog_('TRIGGER_INSTALL', { handler: 'checkPriceAlertsCron', minutes: mins });
  return { ok: true, minutes: mins };
}

/** v9.7.38 — soft lease แทน LockService: ไม่บล็อก API อื่นที่ใช้ lock เดียวกัน */
function cronLeaseAcquire_() {
  try {
    const p = prop_();
    const until = Number(p.getProperty('CRON_LEASE_UNTIL') || 0);
    if (until && Date.now() < until) return false;
    p.setProperty('CRON_LEASE_UNTIL', String(Date.now() + CRON_BUDGET_MS_ + 60000));
    return true;
  } catch (e) { return true; }
}

function cronLeaseRelease_() {
  try { prop_().setProperty('CRON_LEASE_UNTIL', '0'); } catch (e) {}
}

function cronLeaseInfo_() {
  try {
    const until = Number(prop_().getProperty('CRON_LEASE_UNTIL') || 0);
    return { active: !!until && Date.now() < until, until_ms_left: Math.max(0, until - Date.now()) };
  } catch (e) { return { active: false, until_ms_left: 0 }; }
}

function checkPriceAlertsCron() {
  const t0 = Date.now();
  if (!cronLeaseAcquire_()) {
    sysLog_('CRON_SKIP', { reason: 'lease' });
    cronBeat_(Date.now() - t0, true, 'skipped: lease');
    return { skipped: 'lease' };
  }
  const marks = {};
  const phase = function(name, fn, budgetLeft) {
    if (Date.now() - t0 > CRON_BUDGET_MS_ - budgetLeft) { marks[name] = 'skipped'; return; }
    const s = Date.now();
    try { fn(); } catch (e) {
      sysLog_('CRON_PHASE_ERROR', { phase: name, error: String(e && e.message || e) });
    }
    marks[name] = Date.now() - s;
  };
  try {
    ensureAlertsSheet_();
    const rt       = readRealtime_();
    const priceMap = Object.assign({}, rt.priceMap);
    const targets  = readTable_('ALERT_TARGETS') || [];
    const R        = ruleState_();
    const now      = Date.now();
    const sentHit  = {};
    const openMk   = { TH: isMarketOpen_('TH'), US: isMarketOpen_('US') };

    phase('targets', function() {
      targets.forEach(function(a) {
        const ticker = String(a.ticker || '').toUpperCase().trim();
        if (ackSkip_(ticker)) return;   /* v9.8.4 (D31) — รับทราบแล้ว */
        const curP   = priceMap[ticker] || 0;
        if (!curP) return;
        const _mkt = (ticker.indexOf('BKK:') === 0 || String(a.type || '').indexOf('_TH') >= 0) ? 'TH' : 'US';
        if (!openMk[_mkt]) return;

        const buyP    = Number(a.targetBuyPrice)  || 0;
        const sellP   = Number(a.targetSellPrice) || 0;
        const isBuy   = isTrueRaw_(a.isBuyAlertActive);
        const isSell  = isTrueRaw_(a.isSellAlertActive);
        const lastSent = a.lastAlertSentAt ? new Date(a.lastAlertSentAt).getTime() : 0;
        const rBuy    = R['R-BUYHIT'], rSell = R['R-SELLHIT'];
        let msg = '', rule = null;

        if (isBuy && buyP > 0 && curP <= buyP && ruleOn_(rBuy) && ruleCooldownOk_(rBuy, lastSent, now)) {
          rule = rBuy;
          msg = '🟢 <b>แจ้งเตือนราคาถึงเป้าหมายอยากซื้อ!</b>\n🎯 <b>' + ticker + '</b>\n'
              + '💵 ราคาปัจจุบัน: <b>$' + curP.toFixed(2) + '</b>\n'
              + '🎯 เป้าหมายซื้อ: <b>$' + buyP.toFixed(2) + '</b>\n'
              + '📝 ' + (a.note || '-') + '\n⏰ ' + nowStr_();
        } else if (isSell && sellP > 0 && curP >= sellP && ruleOn_(rSell) && ruleCooldownOk_(rSell, lastSent, now)) {
          rule = rSell;
          msg = '🔴 <b>แจ้งเตือนราคาถึงเป้าหมายอยากขายออก!</b>\n🚀 <b>' + ticker + '</b>\n'
              + '💵 ราคาปัจจุบัน: <b>$' + curP.toFixed(2) + '</b>\n'
              + '🎯 เป้าหมายขาย: <b>$' + sellP.toFixed(2) + '</b>\n'
              + '📝 ' + (a.note || '-') + '\n⏰ ' + nowStr_();
        }

        if (msg && rule) {
          try {
            alertSend_(rule.RULE_ID, rule.CATEGORY, ticker, curP, msg, { price: curP, marketOpen: true });
            a.lastAlertSentAt = nowStr_();
            a.updatedAt = nowStr_();
            updateRow_('ALERT_TARGETS', a);
            bumpRuleSent_(rule.RULE_ID);
            sentHit[ticker] = Date.now();
          } catch (e) {}
        }
      });
    }, 0);

    phase('holding', function() { checkHoldingAutoAlerts_({ rt: rt, targets: targets, openMk: openMk }); }, 60000);
    phase('watchlist', function() { checkWatchlistProximity_(sentHit, { rt: rt, targets: targets, openMk: openMk }); }, 60000);
    phase('portfolio', function() { checkPortfolioAlerts_(); }, 60000);

    const total = Date.now() - t0;
    if (total >= CRON_SLOW_MS_) {
      sysLog_('CRON_SLOW', { total_ms: total, phases: marks });
    }
    cronBeat_(total, true, 'ok');
    return { ok: true, ms: total, phases: marks };
  } catch (e) {
    sysLog_('CRON_ERROR', { error: String(e && e.message || e), phases: marks });
    cronBeat_(Date.now() - t0, false, String(e && e.message || e));
    throw e;
  } finally {
    cronLeaseRelease_();
  }
}

/* ── กฎระดับพอร์ต: น้ำหนัก / สัดส่วน / deadline แผน ── */
function checkPortfolioAlerts_(sumIn) {
  /* v9.7.32 — ไม่ยิงข้อความเมื่อทั้งสองตลาดปิด (เสาร์-อาทิตย์/วันหยุด) */
  if (!isMarketOpen_('TH') && !isMarketOpen_('US')) return;
  const R = ruleState_();
  const now = Date.now();
  const rW = R['R-WEIGHT'], rA = R['R-ALLOC'], rD = R['R-DTDL'];
  if (!ruleOn_(rW) && !ruleOn_(rA) && !ruleOn_(rD)) return;

  /* v9.7.37 — คำนวณพอร์ตหนักไม่เกินทุก 15 นาที (summaryGate_) */
  let sum = sumIn || null;
  if ((ruleOn_(rW) || ruleOn_(rA)) && !sum) sum = summaryGate_(false);
  const nowMs = now;

  /* R-WEIGHT — น้ำหนักหุ้นตัวเดียวต่อ grandTotal */
  if (sum && ruleOn_(rW)) {
    const base  = Number(sum.grandTotalTHB) || 0;
    const limit = ruleTh_(rW, 10);
    const last  = (readTable_('ALERTS') || []).filter(function(x) { return String(x.RULE_ID) === 'R-WEIGHT'; })[0];
    const lastAt = last && last.LAST_SENT_AT ? new Date(last.LAST_SENT_AT).getTime() : 0;
    if (base > 0 && ruleCooldownOk_(rW, lastAt, nowMs)) {
      const heavy = (sum.positions || []).map(function(p) {
        return { ticker: p.ticker, thb: Number(p.marketUSD) * Number(sum.fxRate), pct: Number(p.marketUSD) * Number(sum.fxRate) / base * 100 };
      }).concat((sum.thaiPositions || []).map(function(p) {
        return { ticker: p.ticker, thb: Number(p.marketTHB), pct: Number(p.marketTHB) / base * 100 };
      })).filter(function(p) { return p.pct >= limit; })
         .sort(function(a, b) { return b.pct - a.pct; });
      if (heavy.length) {
        const top = heavy[0];
        const msg = '⚖️ <b>[' + top.ticker + '] น้ำหนักเกิน ' + limit + '%</b>\n'
                  + 'น้ำหนัก: ' + r2_(top.pct).toFixed(2) + '% (' + r2_(top.thb).toFixed(2) + ' บาท)\n'
                  + 'ฐานคิด: grandTotal ' + r2_(base).toFixed(2) + ' บาท\n'
                  + (heavy.length > 1 ? 'ตัวอื่นที่เกิน: ' + heavy.slice(1, 5).map(function(x) { return x.ticker + ' ' + r2_(x.pct).toFixed(1) + '%'; }).join(' · ') + '\n' : '')
                  + '⏰ ' + nowStr_();
        try { alertSend_('R-WEIGHT', rW.CATEGORY, top.ticker, r2_(top.pct), msg); bumpRuleSent_('R-WEIGHT'); } catch (e) {}
      }
    }
  }

  /* R-ALLOC — สัดส่วนเบี่ยงจากเป้า 12/25/63 */
  if (sum && ruleOn_(rA)) {
    const tol  = ruleTh_(rA, 5);
    const last = (readTable_('ALERTS') || []).filter(function(x) { return String(x.RULE_ID) === 'R-ALLOC'; })[0];
    const lastAt = last && last.LAST_SENT_AT ? new Date(last.LAST_SENT_AT).getTime() : 0;
    if (ruleCooldownOk_(rA, lastAt, nowMs)) {
      const nw = Number(sum.netWorthTHB) || 0;
      if (nw > 0) {
        /* v9.7.19 — ก้อนเงินสด = Group-1 (บัญชีภายนอก) + กระเป๋าชั้นใน (เงินรอลงทุน) */
        const cashBucket = (Number(sum.totalGroup1THB) || 0) + (Number(sum.walletsTotalTHB) || 0);
        const alcR = allocConfig_(readRealtime_());   /* v9.7.74 */
        const rows = [
          { name: 'เงินรอลงทุน (Group-1+กระเป๋า)', v: cashBucket, target: alcR.cash },
          { name: 'หุ้นไทย',         v: Number(sum.thaiMarketTHB) || 0, target: alcR.th },
          { name: 'US + ETF',        v: Number(sum.usInvestTHB)   || 0, target: alcR.us }
        ].map(function(r) { r.pct = r.v / nw * 100; r.dev = r.pct - r.target; return r; });
        const bad = rows.filter(function(r) { return Math.abs(r.dev) >= tol; });
        if (bad.length) {
          let msg = '🧭 <b>สัดส่วนพอร์ตเบี่ยงเป้าเกิน ' + tol + ' จุด</b>\n';
          rows.forEach(function(r) {
            msg += '• ' + r.name + ': ' + r2_(r.pct).toFixed(1) + '% (เป้า ' + r.target + '%)\n';
          });
          msg += 'Net Worth ' + r2_(nw).toFixed(0) + ' บาท\n⏰ ' + nowStr_();
          try { alertSend_('R-ALLOC', rA.CATEGORY, '', r2_(bad[0].dev), msg, { marketOpen: true }); bumpRuleSent_('R-ALLOC'); } catch (e) {}
        }
      }
    }
  }

  /* R-DTDL — แผน Day Trade ใกล้ครบกำหนด */
  if (ruleOn_(rD)) {
    const last = (readTable_('ALERTS') || []).filter(function(x) { return String(x.RULE_ID) === 'R-DTDL'; })[0];
    const lastAt = last && last.LAST_SENT_AT ? new Date(last.LAST_SENT_AT).getTime() : 0;
    if (ruleCooldownOk_(rD, lastAt, nowMs)) {
      const soon = (listDayTrade_() || []).filter(function(p) {
        if (isTrue_(p.DONE)) return false;
        if (String(p.STATUS || '').toUpperCase() !== 'PLANNED') return false;
        const dl = p.EFFECTIVE_DEADLINE || dateKey_(p.DEADLINE);
        if (!dl) return false;
        const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
        const span  = tradingDaysBetween_(today, dl);
        if (span === null) return false;
        const remain = Math.max(0, span - 1);   /* วันทำการที่เหลือหลังวันนี้ */
        return remain <= ruleTh_(rD, 1);
      });
      if (soon.length) {
        let msg = '⏳ <b>แผน Day Trade ใกล้ครบกำหนด</b>\n';
        soon.slice(0, 8).forEach(function(p) {
          msg += '• ' + p.TICKER + ' ' + p.ACTION + ' ' + (p.SHARES || '') + ' · ภายใน ' + (p.EFFECTIVE_DEADLINE || dateKey_(p.DEADLINE)) + '\n';
        });
        msg += '⏰ ' + nowStr_();
        try { alertSend_('R-DTDL', rD.CATEGORY, soon[0].TICKER, soon.length, msg, { marketOpen: true }); bumpRuleSent_('R-DTDL'); } catch (e) {}
      }
    }
  }
}

function upsertHoldingAlert_(ticker, market) {
  ensureAlertsSheet_();
  const t      = String(ticker).toUpperCase().trim();
  const exist  = findTarget_(t);
  if (exist) return exist;

  const row = {
    id: newId_('ALT'), ticker: t,
    type: market === 'TH' ? 'HOLDING_TH' : 'HOLDING_US',
    targetBuyPrice: 0, targetSellPrice: 0,
    isBuyAlertActive: false, isSellAlertActive: false,
    pauseAutoAlert: false,
    note: '', lastAlertSentAt: '',
    updatedAt: nowStr_(),
    SL20_AT: '', SL15_FLAG: '', SL12_FLAG: '', WATCH_FLAG: '', TP_AT: '', WL_AT: '', BRK52_AT: ''
  };
  appendObj_('ALERT_TARGETS', row);
  return row;
}

function checkHoldingAutoAlerts_(ctx) {
  ctx = ctx || {};
  const trades     = readTable_('TRADES');
  const thaiTrades = readTable_('THAI_TRADES');
  const priceMap   = {};
  const stats52    = {};

  /* v9.7.41 — ใช้ cache จาก cron เมื่อมี (ลดการอ่าน REALTIME ซ้ำ) */
  if (ctx.rt && ctx.rt.priceMap && Object.keys(ctx.rt.priceMap).length) {
    Object.keys(ctx.rt.priceMap).forEach(function(k) { priceMap[k] = ctx.rt.priceMap[k]; });
    Object.keys(ctx.rt.stats52 || {}).forEach(function(k) { stats52[k] = ctx.rt.stats52[k]; });
  } else {
    /* v9.7.45 — ใช้ตัวอ่านราคาเดียว (readRealtime_) แทนการเขียนช่วงอ่านซ้ำ */
    try {
      const rr = readRealtime_();
      Object.keys(rr.priceMap || {}).forEach(function(k) { priceMap[k] = rr.priceMap[k]; });
      Object.keys(rr.stats52  || {}).forEach(function(k) { stats52[k]  = rr.stats52[k]; });
    } catch (e) {}
  }

  const now = Date.now();
  const R      = ruleState_();
  const rSL20  = R['R-SL20'],  rSL15 = R['R-SL15'], rSL12 = R['R-SL12'], rW10 = R['R-WATCH10'];
  const rTP40  = R['R-TP40'],  rTP50 = R['R-TP50'], rTP60 = R['R-TP60'], rH52 = R['R-H52'];
  const rBRK   = R['R-BREAK52'];
  const sl20Pct = ruleTh_(rSL20, -20), sl15Pct = ruleTh_(rSL15, -15);
  const sl12Pct = ruleTh_(rSL12, -12), w10Pct  = ruleTh_(rW10, -10);
  const tp1 = ruleTh_(rTP40, 40), tp2 = ruleTh_(rTP50, 50), tp3 = ruleTh_(rTP60, 60);
  const near52 = ruleTh_(rH52, 5);

  const usPos = fifoPositions_(trades);

  const thPos = fifoPositionsTH_(thaiTrades);

  /* v9.7.41 — cache ตลาดที่เปิด + index ตาราง target ครั้งเดียวต่อรอบ */
  const openMk = ctx.openMk || { TH: isMarketOpen_('TH'), US: isMarketOpen_('US') };
  const tmap   = {};
  (ctx.targets || readTable_('ALERT_TARGETS') || []).forEach(function(a) {
    const k = String(a.ticker || '').toUpperCase().trim();
    if (k) tmap[k] = a;
  });

  /* v9.7.95 — SL12 แจ้งเตือนระดับเดิมซ้ำได้ไม่เกิน 1 ครั้ง/วัน ต่อ ticker */
  function sl12SentToday_(ticker) {
    try {
      return prop_().getProperty('SL12_DAY_' + dateKey_(new Date()) + '_' + String(ticker).toUpperCase()) === '1';
    } catch (e) { return false; }
  }
  function markSl12Sent_(ticker) {
    try {
      const p = prop_();
      const today = dateKey_(new Date());
      const all = p.getProperties() || {};
      Object.keys(all).forEach(function(k) {
        if (k.indexOf('SL12_DAY_') === 0 && k.indexOf('SL12_DAY_' + today + '_') !== 0) p.deleteProperty(k);
      });
      p.setProperty('SL12_DAY_' + today + '_' + String(ticker).toUpperCase(), '1');
    } catch (e) {}
  }

  function processPos(ticker, avgCost, curP, shares, market, group) {
    if (shares <= 0 || avgCost <= 0 || curP <= 0) return;
    if (!openMk[market]) return;  // ไม่แจ้งเตือนนอกเวลาซื้อ-ขาย

    if (ackSkip_(ticker)) return;   /* v9.8.4 (D31) — POSTPONE/IGNORE = รับทราบแล้ว ไม่ต้อง alert ซ้ำ */
    const key = String(ticker).toUpperCase().trim();
    let row = tmap[key];
    if (!row) { row = upsertHoldingAlert_(ticker, market); tmap[key] = row; }
    if (row.pauseAutoAlert === true || row.pauseAutoAlert === 'TRUE') return;

    const diffPct = ((curP - avgCost) / avgCost) * 100;
    const pfx     = market === 'TH' ? '฿' : '$';
    const pnlAmt  = r2_((curP - avgCost) * shares);
    const sign    = pnlAmt >= 0 ? '+' : '';

    const sl15At  = isTrueRaw_(row.SL15_FLAG);
    const sl12At  = isTrueRaw_(row.SL12_FLAG);
    const watchAt = isTrueRaw_(row.WATCH_FLAG);
    const sl20At  = row.SL20_AT ? new Date(row.SL20_AT).getTime() : 0;
    const tpAt    = row.TP_AT   ? new Date(row.TP_AT).getTime()   : 0;
    const brkAt   = row.BRK52_AT ? new Date(row.BRK52_AT).getTime() : 0;

    let msg = '', upd = {}, fired = null;
    const line2 = 'ราคา: ' + pfx + r2_(curP).toFixed(2) + ' | ต้นทุน: ' + pfx + r2_(avgCost).toFixed(2) + '\n'
                + 'P/L: ' + sign + pfx + Math.abs(pnlAmt).toFixed(2) + ' (' + r2_(diffPct).toFixed(2) + '%) | ' + r2_(shares).toFixed(4) + ' หุ้น\n';

    if (ruleOn_(rSL20) && diffPct <= sl20Pct && ruleCooldownOk_(rSL20, sl20At, now)) {
      fired = rSL20;
      msg = '🚨 <b>[' + ticker + '] URGENT — Stop Loss ' + sl20Pct + '%</b>\n' + line2
          + '⚠ คำเตือนขาดทุน — ไม่ใช่สัญญาณซื้อหรือซื้อเพิ่ม\nพิจารณาตัดขาดทุน/ลดความเสี่ยง\n⏰ ' + nowStr_();
      upd.SL20_AT = nowStr_();
    } else if (ruleOn_(rSL15) && diffPct <= sl15Pct && diffPct > sl20Pct && !sl15At) {
      fired = rSL15;
      msg = '⚠️ <b>[' + ticker + '] Stop Loss ' + sl15Pct + '% Triggered</b>\n' + line2
          + '⚠ คำเตือนขาดทุน — ไม่ใช่สัญญาณซื้อหรือซื้อเพิ่ม\nทบทวนแผน/พิจารณาลดความเสี่ยง (ราคาหลุด SL15 Zone)\n⏰ ' + nowStr_();
      upd.SL15_FLAG = true;
    } else if (ruleOn_(rSL12) && diffPct <= sl12Pct && diffPct > sl15Pct && !sl12At && !sl12SentToday_(ticker)) {
      fired = rSL12;
      msg = '🔶 <b>[' + ticker + '] Stop Loss ' + sl12Pct + '% — เฝ้าระวังสูง</b>\n' + line2
          + '⚠ คำเตือนขาดทุน — ไม่ใช่สัญญาณซื้อหรือซื้อเพิ่ม\nเฝ้าระวังใกล้ชิด/เตรียมพิจารณาลดความเสี่ยง (ราคาเข้า SL12 Zone)\n⏰ ' + nowStr_();
      upd.SL12_FLAG = true;
      markSl12Sent_(ticker);
    } else if (ruleOn_(rW10) && diffPct <= w10Pct && diffPct > sl12Pct && !watchAt) {
      fired = rW10;
      msg = '👀 <b>[' + ticker + '] Watch ' + w10Pct + '% — ติดตามใกล้ชิด</b>\n' + line2
          + 'แนะนำ: ติดตามใกล้ชิด — ราคาเข้า Watch Zone\n⏰ ' + nowStr_();
      upd.WATCH_FLAG = true;
    }

    if (diffPct > (w10Pct + 2) && watchAt) upd.WATCH_FLAG = false;
    if (diffPct > (sl12Pct + 2) && sl12At)  upd.SL12_FLAG  = false;
    if (diffPct > (sl15Pct + 3) && sl15At)  upd.SL15_FLAG  = false;

    const isNavGrowth = String(group || '').indexOf('เสถียร') >= 0;

    /* ใกล้ 52W High */
    if (!msg && ruleOn_(rH52) && !isNavGrowth && ruleCooldownOk_(rH52, tpAt, now)) {
      const s52  = stats52[ticker] || {};
      const h52  = Number(s52.high52) || 0;
      const prox = h52 > 0 ? ((h52 - curP) / h52) * 100 : 999;
      if (h52 > 0 && prox <= near52 && diffPct < tp1) {
        fired = rH52;
        const label = prox <= 2
          ? '🔴 <b>[' + ticker + '] ราคาแตะ 52W High — Partial TP ทันที</b>'
          : '🟡 <b>[' + ticker + '] ใกล้ 52W High — เตรียม Partial TP</b>';
        msg = label + '\nราคา: ' + pfx + r2_(curP).toFixed(2) + ' | 52W High: ' + pfx + r2_(h52).toFixed(2) + '\n⏰ ' + nowStr_();
        upd.TP_AT = nowStr_();
      }
    }

    /* ทะลุ 52W High (breakout) */
    if (!msg && ruleOn_(rBRK) && ruleCooldownOk_(rBRK, brkAt, now)) {
      const h52 = Number((stats52[ticker] || {}).high52) || 0;
      if (h52 > 0 && curP >= h52) {
        fired = rBRK;
        msg = '🚀 <b>[' + ticker + '] ทะลุ 52W High</b>\n'
            + 'ราคา: ' + pfx + r2_(curP).toFixed(2) + ' | 52W High เดิม: ' + pfx + r2_(h52).toFixed(2) + '\n'
            + 'P/L: ' + sign + pfx + Math.abs(pnlAmt).toFixed(2) + ' (' + r2_(diffPct).toFixed(2) + '%)\n⏰ ' + nowStr_();
        upd.BRK52_AT = nowStr_();
      }
    }

    /* ทำกำไรขั้นบันได */
    if (!msg && diffPct >= tp1) {
      const rt = diffPct >= tp3 ? rTP60 : (diffPct >= tp2 ? rTP50 : rTP40);
      if (ruleOn_(rt) && ruleCooldownOk_(rt, tpAt, now)) {
        fired = rt;
        const lvl = rt.RULE_ID === 'R-TP60' ? 'Full TP — กำไร +' + tp3 + '%+'
                  : (rt.RULE_ID === 'R-TP50' ? 'Partial TP — กำไร +' + tp2 + '-' + tp3 + '%'
                                             : 'Watch TP — กำไร +' + tp1 + '-' + tp2 + '%');
        msg = '💰 <b>[' + ticker + '] ' + lvl + '</b>\n'
            + 'ราคา: ' + pfx + r2_(curP).toFixed(2) + ' | P/L: +' + pfx + Math.abs(pnlAmt).toFixed(2)
            + ' (+' + r2_(diffPct).toFixed(2) + '%)\n⏰ ' + nowStr_();
        upd.TP_AT = nowStr_();
      }
    }

    if (msg) {
      try {
        alertSend_(fired ? fired.RULE_ID : 'R-SL20', fired ? fired.CATEGORY : 'ALERT', ticker, r2_(diffPct), msg,
                   { price: curP, marketOpen: true });
        if (fired) bumpRuleSent_(fired.RULE_ID);
      } catch (e) {}
    }
    if (Object.keys(upd).length > 0) {
      try {
        Object.keys(upd).forEach(function(k) { row[k] = upd[k]; });
        row.updatedAt = nowStr_();
        updateRow_('ALERT_TARGETS', row);
      } catch (e) {}
    }
  }

  Object.keys(usPos).forEach(function(ticker) {
    const p = usPos[ticker];
    if (p.shares <= 0) return;
    processPos(ticker, r4_(p.costUSD / p.shares), priceMap[ticker] || 0, p.shares, 'US', p.group);
  });
  Object.keys(thPos).forEach(function(ticker) {
    const p = thPos[ticker];
    if (p.shares <= 0) return;
    processPos(ticker, r4_(p.costTHB / p.shares), priceMap[ticker] || 0, p.shares, 'TH', p.group);
  });
}

function checkWatchlistProximity_(sentHit, ctx) {
  ctx = ctx || {};
  const R     = ruleState_();
  const rBuy  = R['R-WLBUY'], rSell = R['R-WLSELL'];
  if (!ruleOn_(rBuy) && !ruleOn_(rSell)) return;
  const proxBuy  = ruleTh_(rBuy, 5) / 100;
  const proxSell = ruleTh_(rSell, 5) / 100;
  const now      = Date.now();
  const hitMap   = sentHit || {};

  const priceMap = {};
  /* v9.7.41 — ใช้ราคาจาก cache ของ cron ก่อน */
  if (ctx.rt && ctx.rt.priceMap && Object.keys(ctx.rt.priceMap).length) {
    Object.keys(ctx.rt.priceMap).forEach(function(k) { priceMap[k] = ctx.rt.priceMap[k]; });
  } else {
    /* v9.7.45 — ใช้ readRealtime_ เป็นตัวอ่านเดียว */
    try {
      const rr = readRealtime_();
      Object.keys(rr.priceMap || {}).forEach(function(k) { priceMap[k] = rr.priceMap[k]; });
    } catch (e) {}
  }

  (ctx.targets || readTable_('ALERT_TARGETS') || []).forEach(function(alert) {
    const ticker     = String(alert.ticker||'').toUpperCase().trim();
    const buyTarget  = Number(alert.targetBuyPrice)  || 0;
    const sellTarget = Number(alert.targetSellPrice) || 0;
    const isBuyOn    = isTrueRaw_(alert.isBuyAlertActive);
    const isSellOn   = isTrueRaw_(alert.isSellAlertActive);
    const curP       = priceMap[ticker] || 0;
    const wlAt       = alert.WL_AT ? new Date(alert.WL_AT).getTime() : 0;

    if (!ticker || curP <= 0 || (!isBuyOn && !isSellOn)) return;
    const _wMkt = (ticker.indexOf('BKK:') === 0) ? 'TH' : 'US';
    const _open = ctx.openMk ? !!ctx.openMk[_wMkt] : isMarketOpen_(_wMkt);
    if (!_open) return;
    /* ระงับเมื่อ R-BUYHIT/R-SELLHIT เพิ่งยิงหุ้นตัวเดียวกัน */
    if (hitMap[ticker] && (Date.now() - hitMap[ticker]) < 60 * 60000) return;

    let msg = '', rule = null;
    if (isBuyOn && buyTarget > 0 && ruleOn_(rBuy) && ruleCooldownOk_(rBuy, wlAt, now)) {
      const distPct = (curP - buyTarget) / buyTarget;
      if (distPct >= 0 && distPct <= proxBuy) {
        rule = rBuy;
        msg = '🟢 <b>[' + ticker + '] Watchlist — ใกล้ราคาเป้าหมายซื้อ</b>\nราคาปัจจุบัน: $' + r2_(curP).toFixed(2)
            + ' | เป้าซื้อ: $' + r2_(buyTarget).toFixed(2) + ' (ห่าง ' + r2_(distPct*100).toFixed(2) + '%)\n⏰ ' + nowStr_();
      }
    }
    if (!msg && isSellOn && sellTarget > 0 && ruleOn_(rSell) && ruleCooldownOk_(rSell, wlAt, now)) {
      const distPct = (sellTarget - curP) / sellTarget;
      if (distPct >= 0 && distPct <= proxSell) {
        rule = rSell;
        msg = '🔴 <b>[' + ticker + '] Watchlist — ใกล้ราคาเป้าหมายขาย</b>\nราคาปัจจุบัน: $' + r2_(curP).toFixed(2)
            + ' | เป้าขาย: $' + r2_(sellTarget).toFixed(2) + ' (ห่าง ' + r2_(distPct*100).toFixed(2) + '%)\n⏰ ' + nowStr_();
      }
    }

    if (msg && rule) {
      try { alertSend_(rule.RULE_ID, rule.CATEGORY, ticker, curP, msg, { price: curP, marketOpen: true }); bumpRuleSent_(rule.RULE_ID); } catch(e) {}
      try {
        alert.WL_AT           = nowStr_();
        alert.lastAlertSentAt = nowStr_();
        alert.updatedAt       = nowStr_();
        updateRow_('ALERT_TARGETS', alert);
      } catch(e) {}
    }
  });
}

function bootstrap_() {
  const rt = readRealtime_();
  return {
    settings:   getSettings_(),
    // v9.5.0: GROUPS rows in CONFIG tab
    groups:     readTable_('CONFIG').filter(function(r){ return String(r.section||'').toUpperCase()==='GROUPS'; }),
    accounts:   readTable_('ACCOUNTS'),
    // v9.5.0: CATEGORIES rows in CONFIG tab
    categories: readTable_('CONFIG').filter(function(r){ return String(r.section||'').toUpperCase()==='CATEGORIES'; }),
    market:     [],  /* MARKET tab removed v9.4.0 */
    trades:     readTable_('TRADES'),
    thaiTrades: readTable_('THAI_TRADES'),
    cashflow:   readTable_('CASHFLOW'),
    alerts:     readTable_('ALERT_TARGETS'),   /* v9.7.18: เป้ารายตัว */
    snapshot:   readTable_('SNAPSHOT'),
    summary:    API_computeSummary_(rt),
    dayTradeAck: ackTickers_(),   /* v9.8.4 (D31) — ticker ที่ POSTPONE/IGNORE แล้ว */
    serverTime: nowStr_()
  };
}

/* ── Summary Engine (Updated: Central Wallet + Group-1 Isolation) ── */
/** v9.6.0: เรียงรายการตามวันที่ (date → createdAt → id) ไม่แก้ array เดิม */
function sortByDate_(rows) {
  return (rows || []).slice().sort(function(a, b) {
    const da = String(a.date || '').slice(0, 10), db = String(b.date || '').slice(0, 10);
    if (da !== db) return da < db ? -1 : 1;
    const ca = String(a.createdAt || ''), cb = String(b.createdAt || '');
    if (ca !== cb) return ca < cb ? -1 : 1;
    const ia = String(a.id || ''), ib = String(b.id || '');
    return ia < ib ? -1 : (ia > ib ? 1 : 0);
  });
}

/* v9.7.91 (D22) — Dime เปลี่ยนต้นทุนหุ้นสหรัฐเป็น Weighted Average ตั้งแต่ 1 ม.ค. 2570 (2027-01-01)
 * ใช้เฉพาะรายการตั้งแต่วันนั้น · รายการก่อนหน้าใช้ FIFO เหมือนเดิม (ไม่ย้อนหลัง) */
const US_WA_FROM_ = '2027-01-01';

/** v9.6.0: ต้นทุน US แบบ FIFO gross (ไม่รวมค่าธรรมเนียม) ตามวิธีที่แอป Dime ใช้
 *  v9.7.91: ตั้งแต่ 2027-01-01 ใช้ Weighted Average — ขายบางส่วน avg คงเดิม
 *  คืน { TICKER: {ticker, group, shares, costUSD, totalFeeUSD, lots} }
 */
function fifoPositions_(trades) {
  const out = {};
  sortByDate_(trades).forEach(function(t) {
    const side = String(t.side || '').toUpperCase().trim();
    if (side === 'W-BUY' || side === 'W-SELL') return;
    const k  = String(t.ticker || '').toUpperCase().trim();
    const sh = Number(t.shares) || 0;
    if (!k || !(sh > 0)) return;
    if (!out[k]) out[k] = { ticker: k, group: '', shares: 0, costUSD: 0, totalFeeUSD: 0, lots: [] };
    const p = out[k];
    const wa = dateKey_(t.date) >= US_WA_FROM_;   /* v9.7.91 — หุ้น US วิธี Weighted Average */
    if (t.group) p.group = t.group;
    if (side === 'BUY') {
      const unit = Number(t.price) || ((Number(t.netUSD) || 0) / sh);
      if (wa) {
        p.lots = [];
        p.costUSD = r2_(p.costUSD + sh * unit);
        p.shares += sh;
      } else {
        p.lots.push([sh, unit]);
        p.shares  += sh;
        p.costUSD  = r2_(p.costUSD + sh * unit);
      }
    } else if (side === 'SELL') {
      if (wa) {
        /* Dime Weighted Average: ขายบางส่วนตัดที่ต้นทุนเฉลี่ย → avg คงเดิม */
        const avg  = p.shares > 0 ? p.costUSD / p.shares : 0;
        const take = Math.min(sh, p.shares);
        p.costUSD = r2_(p.costUSD - take * avg);
        p.shares -= take;
        p.lots = [];
      } else {
        let need = sh;
        while (need > 1e-9 && p.lots.length) {
          const lot  = p.lots[0];
          const take = Math.min(need, lot[0]);
          lot[0] -= take; need -= take;
          p.shares  -= take;
          p.costUSD  = r2_(p.costUSD - take * lot[1]);
          if (lot[0] <= 1e-9) p.lots.shift();
        }
      }
      if (p.shares < 1e-5) { p.shares = 0; p.costUSD = 0; p.lots = []; }
    }
    p.totalFeeUSD = r2_(p.totalFeeUSD + (Number(t.totalFee) || 0));
  });
  return out;
}

/** v9.6.1: ต้นทุนหุ้นไทยแบบ FIFO โดยใช้ netTHB (รวมค่าธรรมเนียม) ตามที่ Dime แสดง */
function fifoPositionsTH_(trades) {
  const out = {};
  sortByDate_(trades).forEach(function(t) {
    const side = String(t.side || '').toUpperCase().trim();
    if (side === 'W-BUY' || side === 'W-SELL') return;
    const k  = String(t.ticker || '').toUpperCase().trim();
    const sh = Number(t.shares) || 0;
    if (!k || !(sh > 0)) return;
    if (!out[k]) out[k] = { ticker: k, group: '', shares: 0, costTHB: 0, totalFeeTHB: 0, lots: [] };
    const p    = out[k];
    const netT = Number(t.netTHB) || 0;
    const gross = r2_(sh * (Number(t.price) || 0));
    if (t.group) p.group = t.group;
    if (side === 'BUY') {
      const cost = netT > 0 ? netT : gross;
      p.lots.push([sh, cost / sh]);
      p.shares  += sh;
      p.costTHB  = r2_(p.costTHB + cost);
    } else if (side === 'SELL') {
      let need = sh;
      while (need > 1e-9 && p.lots.length) {
        const lot  = p.lots[0];
        const take = Math.min(need, lot[0]);
        lot[0] -= take; need -= take;
        p.shares  -= take;
        p.costTHB  = r2_(p.costTHB - take * lot[1]);
        if (lot[0] <= 1e-9) p.lots.shift();
      }
      if (p.shares < 1e-4) { p.shares = 0; p.costTHB = 0; p.lots = []; }
    }
    p.totalFeeTHB = r2_(p.totalFeeTHB + (Number(t.totalFee) || 0));
  });
  return out;
}

function isPendingRow_(r) {
  return String((r && r.reviewStatus) || '').trim().toUpperCase() === 'PENDING';
}

function API_computeSummary_(rt) {
  if (!rt) rt = readRealtime_();

  const fx         = rt.fxRate;
  const keepRow    = function(r) { return !isPendingRow_(r); };
  const trades     = (readTable_('TRADES') || []).filter(keepRow);
  const thaiTrades = (readTable_('THAI_TRADES') || []).filter(keepRow);
  const cash       = (readTable_('CASHFLOW') || []).filter(keepRow);
  const acc        = readTable_('ACCOUNTS');
  const alerts     = readTable_('ALERT_TARGETS');   /* v9.7.18 */
  const terminals  = rt.terminals;

  const priceOf = Object.assign({}, rt.priceMap);
  const stats52 = Object.assign({}, rt.stats52);
  /* v9.7.45 — rt มี priceMap/stats52 พร้อมแล้ว (กรอง GUARD ที่ readRealtime_) ไม่ต้องอ่านชีตซ้ำ */

  let valCash = 0, valBank = 0, valEmergency = 0;
  acc.forEach(function(a) {
    if (a.active === false || a.active === 'FALSE') return;
    const bal = Number(a.openingBalance)||0, name = String(a.name||'').trim();
    if      (name.includes('เงินสด')        || a.id === 'A1') valCash      += bal;
    else if (name.includes('สำรองฉุกเฉิน') || a.id === 'A3') valEmergency += bal;
    else if (a.currency === 'THB')                             valBank      += bal;
  });

  let wDivUSD = 0, wDivTHB = 0, wSellUSD = 0, wSellTHB = 0;
  cash.forEach(function(c) {
    const w      = String(c.wallet || 'general').trim();
    const cat    = String(c.category || '').trim();
    const amtTHB = Number(c.amountTHB || c.amount_thb || 0);
    const amtUSD = Number(c.amountUSD || c.amount_usd || 0);
    const sign   = (String(c.type) === 'in') ? 1 : -1;

    if (w === 'div_usd')       wDivUSD  += (amtUSD > 0 ? amtUSD : r2_(amtTHB / fx)) * sign;
    else if (w === 'div_thb')  wDivTHB  += amtTHB * sign;
    else if (w === 'sell_usd') wSellUSD += (amtUSD > 0 ? amtUSD : r2_(amtTHB / fx)) * sign;
    else if (w === 'sell_thb') wSellTHB += amtTHB * sign;
    else if (cat.indexOf('ปันผล') > -1 && !c.account) {
      /* รองรับรายการเก่าที่บันทึกด้วย wallet='general' แต่เป็นหมวดรับโอนปันผล */
      if (amtUSD > 0 && amtTHB <= 0) wDivUSD += amtUSD * sign;
      else                           wDivTHB += amtTHB * sign;
    } else {
      /* เฉพาะรายการที่เกี่ยวกับสภาพคล่องทั่วไปเท่านั้นที่จะกระทบยอด Group-1 */
      const tgt = String(c.account||'').trim();
      if (!tgt) return;
      if      (tgt.includes('เงินสด'))        valCash      += (amtTHB * sign);
      else if (tgt.includes('สำรองฉุกเฉิน')) valEmergency += (amtTHB * sign);
      else                                      valBank      += (amtTHB * sign);
    }
  });
  const totalGroup1THB = r2_(valCash + valBank + valEmergency);

  const pos = fifoPositions_(trades);
  const pending = []; let reservedCashUSD = 0;
  trades.forEach(function(t) {
    const side = String(t.side||'').toUpperCase().trim();
    if (side !== 'W-BUY' && side !== 'W-SELL') return;
    pending.push(t);
    if (side === 'W-BUY') reservedCashUSD += Number(t.netUSD)||0;
  });

  let totalCostUSD = 0, totalMarketUSD = 0;
  const positions = Object.keys(pos).map(function(k) {
    const p = pos[k];
    if (p.shares <= 0.00001) return null;
    const curP    = priceOf[k]||0;
    const mkt     = r2_(p.shares * curP);
    const costU   = r2_(p.costUSD);
    const avgCost = p.shares > 0 ? r4_(costU / p.shares) : 0;
    const pnlU    = r2_(mkt - costU);
    const pnlP    = costU > 0 ? r2_((pnlU / costU) * 100) : 0;
    const st52    = stats52[k] || { low52:r2_(curP*0.7), high52:r2_(curP*1.3) };
    const alt     = alerts.find(function(a){return String(a.ticker).toUpperCase().trim()===k;})||{};
    totalCostUSD   += costU;
    totalMarketUSD += mkt;
    return {
      ticker:k, group:p.group||rt.groupMap[k]||'', shares:r4_(p.shares), avgCost,
      costUSD:costU, currentPrice:curP, marketUSD:mkt, diffUSD:pnlU, diffPct:pnlP,
      totalFeeUSD:r2_(p.totalFeeUSD), low52:st52.low52, high52:st52.high52,
      targetBuyPrice:Number(alt.targetBuyPrice)||0, targetSellPrice:Number(alt.targetSellPrice)||0,
      isBuyAlertActive:(alt.isBuyAlertActive===true||alt.isBuyAlertActive==='TRUE'),
      isSellAlertActive:(alt.isSellAlertActive===true||alt.isSellAlertActive==='TRUE'),
      alertNote:alt.note||''
    };
  }).filter(Boolean);

  const usInvestUSD       = r2_(totalMarketUSD);
  const usInvestTHB       = r2_(totalMarketUSD * fx);
  const usCostUSD         = r2_(totalCostUSD);
  const usTotalNetTHBCost = r2_(usCostUSD * fx);
  const usPnlUSD          = r2_(totalMarketUSD - totalCostUSD);
  const usPnlTHB          = r2_(usPnlUSD * fx);
  const usPnlPct          = totalCostUSD > 0 ? r2_(usPnlUSD / totalCostUSD * 100) : 0;

  const thaiPos = fifoPositionsTH_(thaiTrades);

  let thaiTotalCostTHB = 0, thaiTotalMarketTHB = 0;
  const thaiPositions = Object.keys(thaiPos).map(function(k) {
    const p = thaiPos[k];
    if (p.shares <= 0.0001) return null;
    const curP    = priceOf[k]||0;
    const mkt     = r2_(p.shares * curP);
    const costT   = r2_(p.costTHB);
    const avgCost = p.shares > 0 ? r4_(costT / p.shares) : 0;
    const pnlT    = r2_(mkt - costT);
    const pnlP    = costT > 0 ? r2_((pnlT / costT) * 100) : 0;
    const st52    = stats52[k] || { low52:r2_(curP*0.7), high52:r2_(curP*1.3) };
    thaiTotalCostTHB   += costT;
    thaiTotalMarketTHB += mkt;
    return {
      ticker:k, group:p.group||rt.groupMap[k]||'', shares:r4_(p.shares),
      avgCost, costTHB:costT, currentPrice:curP, marketTHB:mkt,
      diffTHB:pnlT, diffPct:pnlP, totalFeeTHB:r2_(p.totalFeeTHB), low52:st52.low52, high52:st52.high52
    };
  }).filter(Boolean);

  const thaiPnlTHB = r2_(thaiTotalMarketTHB - thaiTotalCostTHB);
  const thaiPnlPct = thaiTotalCostTHB > 0 ? r2_(thaiPnlTHB / thaiTotalCostTHB * 100) : 0;

  const holdingTickers = positions.map(function(p){return p.ticker;}).concat(thaiPositions.map(function(p){return p.ticker;}));
  const watchlist = alerts.filter(function(a){
    /* v9.7.36 — ยึด type เป็นหลัก: หุ้นที่ถือและตั้ง WATCHLIST ต้องไม่หลุด */
    return String(a.type || '').toUpperCase() === 'WATCHLIST';
  }).map(function(a) {
    const curP=priceOf[a.ticker]||0, st52=stats52[a.ticker]||{low52:r2_(curP*0.7),high52:r2_(curP*1.3)};
    return { id:a.id, ticker:a.ticker, currentPrice:curP, low52:st52.low52, high52:st52.high52,
      targetBuyPrice:Number(a.targetBuyPrice)||0, targetSellPrice:Number(a.targetSellPrice)||0,
      isBuyAlertActive:(a.isBuyAlertActive===true||a.isBuyAlertActive==='TRUE'),
      isSellAlertActive:(a.isSellAlertActive===true||a.isSellAlertActive==='TRUE'), note:a.note||'' };
  });

  let forexEquityUSD=0, forexBalanceUSD=0, forexPnlUSD=0;
  Object.keys(terminals).forEach(function(k){
    forexEquityUSD  += terminals[k].equityUSD;
    forexBalanceUSD += terminals[k].balanceUSD;
    forexPnlUSD     += terminals[k].pnlUSD;
  });
  const forexBalanceTHB = r2_(forexBalanceUSD*fx), forexEquityTHB = r2_(forexEquityUSD*fx);
  const forexPnlTHB     = r2_(forexPnlUSD*fx),     forexPnlPct    = forexBalanceUSD>0?r2_(forexPnlUSD/forexBalanceUSD*100):0;

  const grandTotalTHB = r2_(totalGroup1THB + usInvestTHB + forexEquityTHB + thaiTotalMarketTHB);
  const grandTotalUSD = r2_(grandTotalTHB / fx);

  /* v9.7.8 — กระเป๋าชั้นใน 4 ใบ + Net Worth ที่รวมกระเป๋า */
  const walletsTotalUSD = r2_(wSellUSD + wDivUSD);
  const walletsTotalTHB = r2_(walletsTotalUSD * fx + wSellTHB + wDivTHB);
  const netWorthTHB     = r2_(grandTotalTHB + walletsTotalTHB);
  const netWorthUSD     = r2_(netWorthTHB / fx);

  return {
    fxRate:fx, btcUSD:rt.btcUSD, goldTH:rt.goldTH, goldWorld:rt.goldWorld,
    cashTHB:r2_(valCash), bankTHB:r2_(valBank), emergencyTHB:r2_(valEmergency), totalGroup1THB,
    wallets: {
      divUSD:  r2_(wDivUSD),
      divTHB:  r2_(wDivTHB),
      sellUSD: r2_(wSellUSD),
      sellTHB: r2_(wSellTHB)
    },
    usInvestUSD, usInvestTHB, usCostUSD, usTotalNetTHBCost,
    usPnlUSD, usPnlTHB, usPnlPct, positions, watchlist, pendingOrders:pending,
    reservedCashUSD:r2_(reservedCashUSD),
    thaiPositions, thaiCostTHB:r2_(thaiTotalCostTHB), thaiMarketTHB:r2_(thaiTotalMarketTHB), thaiPnlTHB, thaiPnlPct,
    terminals, forexBalanceUSD:r2_(forexBalanceUSD), forexBalanceTHB, forexEquityUSD:r2_(forexEquityUSD),
    forexEquityTHB, forexPnlUSD:r2_(forexPnlUSD), forexPnlTHB, forexPnlPct,
    walletsTotalUSD, walletsTotalTHB, netWorthTHB, netWorthUSD,
    grandTotalTHB, grandTotalUSD
  };
}

/* ── pushToFirebase_ ─────────────────────────────────────── */
function pushToFirebase_() {
  const s   = getSettings_();
  const url = (s.firebaseUrl || s.FIREBASE_URL || '').trim();
  if (!url) return;

  /* ดึงราคาตลาดจริงก่อน push (PriceSync.gs) — ล้มเหลวไม่ให้ block การ push */
  let priceRes = null;
  try { priceRes = refreshRealtimePrices_(); } catch (e) { Logger.log('[priceRefresh] ' + e.message); }
  /* v9.7.78 (D12) — บันทึกเวลา sync ราคาล่าสุดเมื่อรีเฟรชสำเร็จ */
  try {
    if (priceRes && ((Number(priceRes.us) || 0) + (Number(priceRes.th) || 0)) > 0) {
      const p = PropertiesService.getScriptProperties();
      p.setProperty('PRICE_SYNC_MS', String(Date.now()));
      p.setProperty('PRICE_SYNC_AT', nowStr_());
    }
  } catch (e) {}

  const rt  = readRealtime_();
  const n   = function(v) { const x = Number(v); return isFinite(x) ? x : 0; };

  const terminals = {};
  Object.keys(rt.terminals || {}).forEach(function(k) {
    const t = rt.terminals[k];
    terminals[k] = {
      terminalCode:   t.terminalCode,
      terminalTitle:  t.terminalTitle,
      terminalDetail: t.terminalDetail,
      balanceUSD: n(t.balanceUSD),
      equityUSD:  n(t.equityUSD),
      pnlUSD:     n(t.pnlUSD),
      growth:     n(t.growth),
      sinc:       t.sinc || RT.FOREX_START
    };
  });

  /* ── priceMap: ราคาจาก REALTIME sheet (US: dot→_, Thai: as-is) ── */
  const sheetPriceMap = {};
  try {
    const rtSh = ss_().getSheetByName(RT.SHEET);
    if (rtSh && rtSh.getLastRow() > 1) {
      const maxRow = rtSh.getLastRow();
      const maxCol = Math.min(rtSh.getLastColumn(), 21);
      const raw    = rtSh.getRange(2, 1, maxRow - 1, maxCol).getValues();
      const stripB = function(v) { return parseFloat(String(v||'0').replace(/[฿$,\s]/g,''))||0; };
      raw.forEach(function(row) {
        var usT = String(row[11]||'').trim().toUpperCase();   // col L = TICKER (US)
        var usP = Number(row[12])||0;                          // col M = PRICE  (US)
        if (usT && usP > RT.GUARD_USD)  sheetPriceMap[usT.replace(/\./g,'_')] = usP;
        var thT = String(row[17]||'').trim().toUpperCase();   // col R = TICKER (Thai)
        var thP = stripB(row[18]);                             // col S = PRICE  (Thai)
        if (thT && thP > RT.GUARD_THB)  sheetPriceMap[thT] = thP;
      });
    }
  } catch(e) {}

  const payload = {
    fxRate:    n(rt.fxRate),
    btcUSD:    n(rt.btcUSD),
    goldWorld: n(rt.goldWorld),
    goldTH:    n(rt.goldTH),
    terminals: terminals,
    priceMap:  sheetPriceMap,
    updatedAt: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss')
  };

  UrlFetchApp.fetch(url, {
    method: 'PATCH', contentType: 'application/json',
    payload: JSON.stringify(payload), muteHttpExceptions: true
  });
}

/* ── Snapshot ────────────────────────────────────────────── */
const SNAPSHOT_CORE_COLS = [
  'date','netWorthTHB','grandTotalTHB','cashTHB',
  'thaiCostTHB','thaiMarketTHB','thaiPnlTHB',
  'costUSD','marketUSD','pnlUSD',
  'forexEquityTHB','forexBalanceTHB','forexPnlTHB','fxRate'
];

/* v9.7.3 — ลบแถว SNAPSHOT ที่เก่ากว่าวันตัด (ใช้ครั้งเดียวตอนเริ่มนับใหม่) */
function clearSnapshotBefore_(cutoff) {
  const c = dateKey_(cutoff);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c)) throw new Error('ต้องระบุ date รูปแบบ YYYY-MM-DD');
  const sh = ss_().getSheetByName('SNAPSHOT');
  if (!sh) throw new Error('ไม่พบแท็บ SNAPSHOT');
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(h) { return String(h || '').trim(); });
  const di = head.indexOf('date');
  if (di < 0) throw new Error('ไม่พบคอลัมน์ date');
  const last = sh.getLastRow();
  if (last < 2) return { deleted: 0, kept: 0, cutoff: c };
  const vals = sh.getRange(2, di + 1, last - 1, 1).getValues();
  let deleted = 0;
  for (let i = vals.length - 1; i >= 0; i--) {
    const d = dateKey_(vals[i][0]);
    if (d && d < c) { sh.deleteRow(i + 2); deleted++; }
  }
  return { deleted: deleted, kept: sh.getLastRow() - 1, cutoff: c };
}

function saveDailySnapshot() {
  const sh = ss_().getSheetByName('SNAPSHOT');
  if (!sh) throw new Error('ไม่พบแท็บชีต SNAPSHOT');

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sum   = API_computeSummary_(readRealtime_());
    const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
    const n     = function(v) { const x = Number(v); return isFinite(x) ? x : 0; };

    let head = sh.getRange(1, 1, 1, Math.max(sh.getLastColumn(), 1)).getValues()[0]
      .map(function(h) { return String(h || '').trim(); });
    SNAPSHOT_CORE_COLS.forEach(function(col) {
      if (head.indexOf(col) === -1) {
        head.push(col);
        sh.getRange(1, head.length).setValue(col);
      }
    });

    const data = {
      date:            today,
      netWorthTHB:     n(sum.netWorthTHB || sum.grandTotalTHB),
      grandTotalTHB:   n(sum.grandTotalTHB),
      cashTHB:         n(sum.totalGroup1THB),
      thaiCostTHB:     n(sum.thaiCostTHB),
      thaiMarketTHB:   n(sum.thaiMarketTHB),
      thaiPnlTHB:      n(sum.thaiPnlTHB),
      costUSD:         n(sum.usCostUSD),
      marketUSD:       n(sum.usInvestUSD),
      pnlUSD:          n(sum.usPnlUSD),
      forexEquityTHB:  n(sum.forexEquityTHB),
      forexBalanceTHB: n(sum.forexBalanceTHB),
      forexPnlTHB:     n(sum.forexPnlTHB),
      fxRate:          n(sum.fxRate),
      marketTHB:       n(sum.usInvestUSD),
      usPnlTHB:        n(sum.usPnlTHB),
      usPnlPct:        n(sum.usPnlPct),
      thaiPnlPct:      n(sum.thaiPnlPct),
      forexPnlPct:     n(sum.forexPnlPct),
      btcUSD:          n(sum.btcUSD),
      goldTH:          n(sum.goldTH),
      goldWorld:       n(sum.goldWorld)
    };
    const createOnly = { id: newId_('S'), createdAt: nowStr_() };

    const dateCol = head.indexOf('date') + 1;
    const lastRow = sh.getLastRow();
    let rowIdx = -1;
    if (lastRow > 1) {
      const dates = sh.getRange(2, dateCol, lastRow - 1, 1).getDisplayValues().flat();
      rowIdx = dates.indexOf(today);
    }

    if (rowIdx > -1) {
      const rowNum = rowIdx + 2;
      const old    = sh.getRange(rowNum, 1, 1, head.length).getValues()[0];
      const next   = head.map(function(h, i) {
        return Object.prototype.hasOwnProperty.call(data, h) ? data[h] : old[i];
      });
      sh.getRange(rowNum, 1, 1, head.length).setValues([next]);
      return { status: 'updated', date: today };
    }

    const row = head.map(function(h) {
      if (Object.prototype.hasOwnProperty.call(data, h))       return data[h];
      if (Object.prototype.hasOwnProperty.call(createOnly, h)) return createOnly[h];
      return '';
    });
    sh.appendRow(row);
    return { status: 'created', date: today };
  } finally {
    lock.releaseLock();
  }
}
/* ════════════════════════════════════════════════════════════
 *  IPO Alert Module — BE v9.4.0
 *  getIPOList_ / getIPOChartData_ / sendIPOTelegramAlert_
 * ════════════════════════════════════════════════════════════ */

/**
 * getIPOList_()
 * อ่าน Tab REALTIME ช่วง W2:Z31
 * col W = Category  col X = US-TH-Ticker
 * col Y = price_manual (IPO Price)  col Z = กำหนดการ (IPO Date)
 * @return {Array<{cat,ticker,ipoPrice,ipoDate}>}
 */
function getIPOList_() {
  const ss   = SpreadsheetApp.openById(
    PropertiesService.getScriptProperties().getProperty('SSID')
  );
  const sh   = ss.getSheetByName('REALTIME');
  const rows = sh.getRange('W2:Z31').getValues();

  return rows
    .map(function(r) {
      return {
        cat     : String(r[0] || '').trim(),
        ticker  : String(r[1] || '').trim(),
        ipoPrice: parseFloat(r[2]) || 0,
        ipoDate : String(r[3] || '').trim()
      };
    })
    .filter(function(r) {
      return r.ticker !== '' && r.ticker !== 'N/A';
    });
}

/**
 * getIPOChartData_(ticker)
 * ดึง OHLCV ย้อนหลัง 1 ปี จาก Yahoo Finance v8
 * @param  {string} ticker
 * @return {Array<{time,open,high,low,close,volume}>}
 */
function getIPOChartData_(ticker) {
  const url =
    'https://query1.finance.yahoo.com/v8/finance/chart/' +
    encodeURIComponent(ticker) +
    '?interval=1d&range=1y&includePrePost=false';

  var resp = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (resp.getResponseCode() !== 200) {
    throw new Error('Yahoo Finance HTTP ' + resp.getResponseCode() + ' สำหรับ ' + ticker);
  }

  var json   = JSON.parse(resp.getContentText());
  var result = json && json.chart && json.chart.result;
  if (!result || !result[0]) {
    throw new Error('Yahoo Finance: ไม่พบข้อมูลสำหรับ ' + ticker);
  }

  var chart  = result[0];
  var ts     = chart.timestamp  || [];
  var quote  = (chart.indicators && chart.indicators.quote && chart.indicators.quote[0]) || {};
  var opens  = quote.open   || [];
  var highs  = quote.high   || [];
  var lows   = quote.low    || [];
  var closes = quote.close  || [];
  var vols   = quote.volume || [];

  var candles = [];
  for (var i = 0; i < ts.length; i++) {
    if (closes[i] == null) continue;
    var d  = new Date(ts[i] * 1000);
    var yy = d.getUTCFullYear();
    var mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    var dd = String(d.getUTCDate()).padStart(2, '0');
    candles.push({
      time  : yy + '-' + mm + '-' + dd,
      open  : +(opens[i]  != null ? opens[i]  : closes[i]).toFixed(4),
      high  : +(highs[i]  != null ? highs[i]  : closes[i]).toFixed(4),
      low   : +(lows[i]   != null ? lows[i]   : closes[i]).toFixed(4),
      close : +closes[i].toFixed(4),
      volume: vols[i] || 0
    });
  }

  if (!candles.length) {
    throw new Error('Yahoo Finance: ได้ข้อมูล 0 แท่งสำหรับ ' + ticker);
  }

  return candles;
}

/**
 * sendIPOTelegramAlert_(symbol, level, msg)
 * Level: WATCH / ZONE / SETUP / TRIGGER / INVALID
 */
function sendIPOTelegramAlert_(symbol, level, msg) {
  var props  = PropertiesService.getScriptProperties();
  var token  = props.getProperty('TELEGRAM_TOKEN');
  var chatId = props.getProperty('TELEGRAM_CHAT_ID');
  if (!token || !chatId) return;

  var icons = { WATCH: '\u{1F441}', ZONE: '\u{1F4CD}', SETUP: '\u2699\uFE0F', TRIGGER: '\u{1F680}', INVALID: '\u274C' };
  var ic    = icons[level] || '\u2022';

  var text =
    ic + ' *IPO Alert \u2014 ' + level + '*\n' +
    'Symbol: `' + symbol + '`\n' +
    msg + '\n' +
    '\u{1F550} ' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/yyyy HH:mm');

  UrlFetchApp.fetch(
    'https://api.telegram.org/bot' + token + '/sendMessage',
    {
      method            : 'post',
      contentType       : 'application/json',
      payload           : JSON.stringify({ chat_id: chatId, text: text, parse_mode: 'Markdown' }),
      muteHttpExceptions: true
    }
  );
}

/* ══════════════════════════════════════════════════════════════
 *  v9.5.2 — Fee Maintenance Utilities (รันด้วยมือจาก Apps Script)
 *    seedFeeSettingsV952_()  เติม key ค่าธรรมเนียมลงแท็บ CONFIG
 *    backupTradeSheets_()    สำรอง TRADES / THAI_TRADES ก่อนแก้
 *    recalcAllFees_()        คำนวณค่าธรรมเนียมใหม่ทั้งตาราง (dry-run ก่อนเสมอ)
 *  ลำดับที่แนะนำ: seed → backup → recalcAllFees_(true) → ตรวจ → recalcAllFees_(false)
 * ══════════════════════════════════════════════════════════════ */

/** เติมคอลัมน์ที่ต้องใช้ในแท็บเทรด (ทำอัตโนมัติเมื่อบันทึกรายการใหม่) */
/** v9.7.0: เติมคอลัมน์ reviewStatus ให้ชีตที่ต้องรองรับการปักหมุดรอตรวจ */
/** v9.7.0: สร้างคอลัมน์ที่ระบบต้องใช้ให้ครบ (เรียกครั้งเดียวหลัง deploy) */
function ensureColumnsAll_() {
  const out = {};
  ['TRADES', 'THAI_TRADES'].forEach(function(n) { ensureFeeColumns_(n); ensureReviewColumns_(n); out[n] = 'ok'; });
  ensureReviewColumns_('CASHFLOW'); out['CASHFLOW'] = 'ok';
  return out;
}

/* ── v9.7.1 Memory Registry ─────────────────────────────── */
/** สร้างชีต Memory ถ้ายังไม่มี (ไม่ผูกกับ gviz/หน้าเว็บ) */
function ensureMemorySheet_() {
  const ssc = ss_();
  if (ssc.getSheetByName('Memory')) return ssc.getSheetByName('Memory');
  const sh = ssc.insertSheet('Memory');
  const head = ['ID', 'COMMAND', 'DESCRIPTION', 'SOURCE', 'CAPTURED AT',
                'ACTIVE', 'DEACTIVATED AT', 'REASON', 'REMARK'];
  sh.getRange(1, 1, 1, head.length).setValues([head])
    .setFontWeight('bold').setBackground('#1A1F26').setFontColor('#E6EDF3');
  sh.setFrozenRows(1);
  const widths = [150, 180, 320, 170, 120, 80, 130, 240, 240];
  widths.forEach(function(w, i) { sh.setColumnWidth(i + 1, w); });
  return sh;
}

/** เพิ่มคำสั่งเข้าทะเบียน (กันซ้ำด้วย COMMAND) */
function memoryAdd_(p) {
  const sh  = ensureMemorySheet_();
  const cmd = String(p.command || '').trim();
  if (!cmd) throw new Error('ต้องระบุ command');
  const rows = readTable_('Memory') || [];
  const low  = cmd.toLowerCase();
  const dup  = rows.filter(function(r) {
    return String(r.COMMAND || '').trim().toLowerCase() === low;
  })[0];
  if (dup) return { added: false, skipped: true, id: dup.ID, active: dup.ACTIVE,
                    reason: 'มีคำสั่งนี้อยู่แล้ว' };
  const rec = {
    ID: newId_('M'),
    COMMAND: cmd,
    DESCRIPTION: String(p.description || '').trim(),
    SOURCE: String(p.source || '').trim(),
    'CAPTURED AT': Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'),
    ACTIVE: true,
    'DEACTIVATED AT': '',
    REASON: '',
    REMARK: String(p.remark || '').trim()
  };
  appendObj_('Memory', rec);
  return { added: true, row: rec };
}

/** เปิด/ปิดการใช้งาน (ไม่ลบแถว — เก็บเป็น records) */
function memorySetActive_(p) {
  const sh = ensureMemorySheet_();
  const key = String(p.id || p.command || '').trim();
  if (!key) throw new Error('ต้องระบุ id หรือ command');
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
                 .map(function(h) { return String(h).trim(); });
  const iId = head.indexOf('ID'), iCmd = head.indexOf('COMMAND');
  let row = findRow_('Memory', key);
  if (row < 0) {
    const vals = sh.getRange(2, iCmd + 1, Math.max(sh.getLastRow() - 1, 1), 1).getDisplayValues().flat();
    const i = vals.map(function(v) { return v.trim().toLowerCase(); }).indexOf(key.toLowerCase());
    if (i > -1) row = i + 2;
  }
  if (row < 0) throw new Error('ไม่พบคำสั่ง: ' + key);
  const active = (p.active === undefined) ? true : !!p.active;
  const set = function(name, val) {
    const i = head.indexOf(name);
    if (i > -1) sh.getRange(row, i + 1).setValue(val);
  };
  set('ACTIVE', active);
  set('DEACTIVATED AT', active ? '' : Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'));
  if (!active && p.reason) set('REASON', String(p.reason).trim());
  return { id: sh.getRange(row, iId + 1).getValue(), active: active,
           command: sh.getRange(row, iCmd + 1).getValue() };
}

/* ── v9.7.4 AUDIT LOG ────────────────────────────────────── */
function ensureAuditSheet_() {
  const ssc = ss_();
  let sh = ssc.getSheetByName('AUDIT');
  if (!sh) {
    sh = ssc.insertSheet('AUDIT');
    const head = ['ID', 'AT', 'ACTION', 'KIND', 'REF_ID', 'TICKER', 'DETAIL', 'SOURCE', 'ACTOR'];
    sh.getRange(1, 1, 1, head.length).setValues([head])
      .setFontWeight('bold').setBackground('#1A1F26').setFontColor('#E6EDF3');
    sh.setFrozenRows(1);
    [150, 150, 140, 80, 190, 90, 420, 150, 110].forEach(function(w, i) { sh.setColumnWidth(i + 1, w); });
  }
  return sh;
}

function auditAdd_(p) {
  p = p || {};
  const action = String(p.action || '').trim();
  if (!action) throw new Error('ต้องระบุ action');
  ensureAuditSheet_();
  const detail = (p.detail && typeof p.detail === 'object')
    ? JSON.stringify(p.detail) : String(p.detail || '');
  const rec = {
    ID: newId_('A'),
    AT: nowStr_(),
    ACTION: action,
    KIND: String(p.kind || '').trim(),
    REF_ID: String(p.refId || p.ref_id || '').trim(),
    TICKER: String(p.ticker || '').trim(),
    DETAIL: detail,
    SOURCE: String(p.source || '').trim(),
    ACTOR: String(p.actor || 'system').trim()
  };
  appendObj_('AUDIT', rec);
  return { added: true, row: rec };
}

function auditList_() {
  ensureAuditSheet_();
  return readTable_('AUDIT') || [];
}

/* ── v9.7.5 DAY TRADE (Phase-I background) ─────────────── */
const DAYTRADE_COLS = ['PLAN_ID','DATE','MARKET','DONE','PARTIAL/IGNORE','TICKER','ACTION','SHARES',
  'PRICE_REF','AMOUNT_THB','STOP','TARGET','DEADLINE','MOAT','VERDICT','REASON',
  'STATUS','DONE_DATE','SLIP_FILE','SCORE','NOTE',
  'MODE','ENTRY','EXIT','R_MULTIPLE','RULE_BREAK',
  'TIER','RISK_THB','SIZE_STATUS'];   /* v9.7.70 — D7 เพิ่ม PARTIAL/IGNORE ที่ลำดับ 5 */

function ensureDayTradeSheet_() {
  const ssc = ss_();
  let sh = ssc.getSheetByName('DAY_TRADE');
  if (!sh) sh = ssc.insertSheet('DAY_TRADE');
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const last  = sh.getLastRow();
    const width = Math.max(sh.getLastColumn(), DAYTRADE_COLS.length);
    const head  = sh.getRange(1, 1, 1, width).getValues()[0]
                    .map(function(h) { return String(h || '').trim(); });
    const same  = DAYTRADE_COLS.every(function(c, i) { return head[i] === c; });

    if (!same) {
      const rows = (last > 1)
        ? sh.getRange(2, 1, last - 1, width).getValues()
        : [];
      const objs = rows.map(function(row) {
        const o = {};
        head.forEach(function(h, i) { if (h) o[h] = row[i]; });
        return o;
      });
      sh.getRange(2, 1, Math.max(last - 1, 1), width).clearContent();
      sh.getRange(1, 1, 1, DAYTRADE_COLS.length).setValues([DAYTRADE_COLS]);
      if (objs.length) {
        sh.getRange(2, 1, objs.length, DAYTRADE_COLS.length).setValues(
          objs.map(function(o) {
            return DAYTRADE_COLS.map(function(c) {
              return o[c] !== undefined ? o[c] : '';
            });
          })
        );
      }
    }

    sh.getRange(1, 1, 1, DAYTRADE_COLS.length)
      .setFontWeight('bold').setBackground('#1A1F26').setFontColor('#E6EDF3');
    sh.setFrozenRows(1);

    sh.getRange(2, 1, 200, DAYTRADE_COLS.length).clearDataValidations();
    const doneCol = DAYTRADE_COLS.indexOf('DONE') + 1;
    const rule = SpreadsheetApp.newDataValidation().requireCheckbox().build();
    sh.getRange(2, doneCol, 200, 1).setDataValidation(rule);

    /* v9.7.70 — dropdown PARTIAL/IGNORE (เว้นว่างได้) */
    const piCol = DAYTRADE_COLS.indexOf('PARTIAL/IGNORE') + 1;
    if (piCol > 0) {
      const piRule = SpreadsheetApp.newDataValidation()
        .requireValueInList(['PARTIAL', 'IGNORE', 'POSTPONE'], true)
        .setAllowInvalid(false)
        .build();
      sh.getRange(2, piCol, 200, 1).setDataValidation(piRule);
    }

    const widths = [110,100,70,60,110,80,80,90,110,80,80,100,60,120,260,100,100,180,60,260,70,90,90,90,110,60,90,110,110];
    widths.forEach(function(w, i) { sh.setColumnWidth(i + 1, w); });

    ['DATE', 'DEADLINE', 'DONE_DATE'].forEach(function(c) {
      const ci = DAYTRADE_COLS.indexOf(c) + 1;
      if (ci > 0) sh.getRange(2, ci, 200, 1).setNumberFormat('yyyy-mm-dd');
    });
    return sh;
  } finally {
    lock.releaseLock();
  }
}

/* ── v9.7.10 ปฏิทินวันหยุด (แหล่งจริง: POLICY/*_market_holidays_*.json) ── */
const TH_HOLIDAYS = {"2026-12-10": "วันรัฐธรรมนูญ", "2026-12-16": "วันหยุดพิเศษ พระราชพิธีถวายพระเพลิงพระบรมศพ สมเด็จพระพันปีหลวง", "2026-12-31": "วันสิ้นปี", "2027-01-01": "วันขึ้นปีใหม่", "2027-02-22": "ชดเชยวันมาฆบูชา", "2027-04-06": "วันจักรี", "2027-04-13": "วันสงกรานต์", "2027-04-14": "วันสงกรานต์", "2027-04-15": "วันสงกรานต์", "2027-05-03": "ชดเชยวันแรงงานแห่งชาติ", "2027-05-04": "วันฉัตรมงคล", "2027-05-20": "วันวิสาขบูชา", "2027-06-03": "วันเฉลิมพระชนมพรรษา สมเด็จพระนางเจ้าสุทิดา", "2027-07-19": "ชดเชยวันอาสาฬหบูชา", "2027-07-28": "วันเฉลิมพระชนมพรรษา พระบาทสมเด็จพระเจ้าอยู่หัว", "2027-08-12": "วันแม่แห่งชาติ", "2027-10-13": "วันนวมินทรมหาราช", "2027-10-25": "ชดเชยวันปิยมหาราช", "2027-12-06": "ชดเชยวันพ่อแห่งชาติ", "2027-12-10": "วันรัฐธรรมนูญ", "2027-12-31": "วันสิ้นปี"};
const US_HOLIDAYS = {"2026-12-25": "Christmas Day", "2027-01-01": "New Year's Day", "2027-01-18": "Martin Luther King, Jr. Day", "2027-02-15": "Washington's Birthday", "2027-03-26": "Good Friday", "2027-05-31": "Memorial Day", "2027-06-18": "Juneteenth (observed)", "2027-07-05": "Independence Day (observed)", "2027-09-06": "Labor Day", "2027-11-25": "Thanksgiving Day", "2027-12-24": "Christmas Day (observed)"};
const US_EARLY_CLOSE = ["2026-12-24", "2027-11-26"];

function holidayName_(market, d) {
  const m = String(market || '').toUpperCase() === 'TH' ? TH_HOLIDAYS : US_HOLIDAYS;
  return m[d] || '';
}
function isMarketHoliday_(market, d) { return !!holidayName_(market, d); }
function isTradingDay_(market, d) {
  const dt = new Date(d + 'T00:00:00+07:00');
  if (isNaN(dt.getTime())) return false;
  const w = dt.getDay();
  if (w === 0 || w === 6) return false;
  return !isMarketHoliday_(market, d);
}
function nextTradingDay_(market, d) {
  const dt = new Date(d + 'T00:00:00+07:00');
  for (let i = 0; i < 30; i++) {
    dt.setDate(dt.getDate() + 1);
    const k = Utilities.formatDate(dt, TZ, 'yyyy-MM-dd');
    if (isTradingDay_(market, k)) return k;
  }
  return d;
}

function onEdit(e) {
  try {
    if (!e || !e.range) return;
    const sh = e.range.getSheet();
    if (!sh || sh.getName() !== 'DAY_TRADE') return;
    const row = e.range.getRow();
    if (row < 2) return;
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
                   .map(function(h) { return String(h || '').trim(); });
    const doneCol = head.indexOf('DONE') + 1;
    const ddCol   = head.indexOf('DONE_DATE') + 1;
    const piCol   = head.indexOf('PARTIAL/IGNORE') + 1;
    /* v9.7.70 — PARTIAL ต้องติ๊กคู่กับ DONE · IGNORE ไม่ต้อง */
    if (piCol > 0 && e.range.getColumn() === piCol) {
      const val = String(e.range.getValue() || '').trim().toUpperCase();
      if (val === 'PARTIAL' && doneCol > 0 && !isTrue_(sh.getRange(row, doneCol).getValue())) {
        e.range.setValue('');
        e.range.setNote('PARTIAL ต้องติ๊ก DONE ก่อน');
      } else {
        e.range.setNote('');
      }
      return;
    }
    if (!doneCol || !ddCol) return;
    if (e.range.getColumn() !== doneCol) return;
    const cell = sh.getRange(row, ddCol);
    if (isTrue_(e.range.getValue())) {
      if (!cell.getValue()) cell.setValue(Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'));
    } else {
      cell.setValue('');
    }
  } catch (err) {}
}

function dayTradeStats_(p) {
  p = p || {};
  const mode = String(p.mode || 'ALL').toUpperCase();
  const from = p.from ? dateKey_(p.from) : '';
  const to   = p.to   ? dateKey_(p.to)   : '';
  let rows = listDayTrade_().filter(function(r) {
    return String(r.STATUS || '').toUpperCase() === 'RECORDED';
  });
  if (mode !== 'ALL') rows = rows.filter(function(r) {
    return String(r.MODE || 'LIVE').toUpperCase() === mode;
  });
  if (from) rows = rows.filter(function(r) { return dateKey_(r.DONE_DATE || r.DATE) >= from; });
  if (to)   rows = rows.filter(function(r) { return dateKey_(r.DONE_DATE || r.DATE) <= to; });
  rows.sort(function(a, b) { return dateKey_(a.DONE_DATE || a.DATE).localeCompare(dateKey_(b.DONE_DATE || b.DATE)); });

  let wins = 0, losses = 0, gp = 0, gl = 0, sumR = 0, nR = 0, ruleBreaks = 0;
  const trades = [];
  const fxNow = getFxRate_();   /* v9.7.20: ใช้แปลง P/L ของแผน US เป็นบาท */
  rows.forEach(function(r) {
    const sh = Number(r.SHARES) || 0;
    const en = Number(r.ENTRY) || 0;
    const ex = Number(r.EXIT) || 0;
    const isUS = String(r.MARKET || 'TH').toUpperCase() === 'US';
    const mult = isUS ? fxNow : 1;
    const pnlCcy = (sh > 0 && en > 0 && ex > 0) ? r2_((ex - en) * sh) : null;
    const pnl    = (pnlCcy === null) ? null : r2_(pnlCcy * mult);
    if (pnl !== null) {
      if (pnl > 0) { wins++; gp += pnl; }
      else if (pnl < 0) { losses++; gl += Math.abs(pnl); }
    }
    const R = Number(r.R_MULTIPLE);
    if (isFinite(R) && r.R_MULTIPLE !== '') { sumR += R; nR++; }
    if (String(r.RULE_BREAK || '').trim()) ruleBreaks++;
    trades.push({ PLAN_ID: r.PLAN_ID, TICKER: r.TICKER, DATE: dateKey_(r.DONE_DATE || r.DATE),
      MARKET: isUS ? 'US' : 'TH', FX: isUS ? fxNow : 1,
      MODE: r.MODE || 'LIVE', PNL_CCY: pnlCcy, PNL_THB: pnl, R_MULTIPLE: (isFinite(R) ? R : null),
      RULE_BREAK: r.RULE_BREAK || '' });
  });

  let cum = 0, peak = 0, maxDD = 0;
  trades.forEach(function(t) {
    if (t.PNL_THB === null) return;
    cum += t.PNL_THB;
    if (cum > peak) peak = cum;
    if (peak - cum > maxDD) maxDD = peak - cum;
  });

  const closed = wins + losses;
  return {
    mode: mode, from: from, to: to, trades: trades.length,
    closed: closed, wins: wins, losses: losses,
    winRate: closed ? r2_(wins / closed * 100) : 0,
    avgR: nR ? r2_(sumR / nR) : 0,
    expectancy: nR ? r2_(sumR / nR) : 0,
    profitFactor: gl > 0 ? r2_(gp / gl) : null,
    maxDrawdownTHB: r2_(maxDD),
    maxDrawdownPct: (function() {
      const nw = Number((API_computeSummary_() || {}).netWorthTHB) || 0;
      const sleeve = nw * 0.25;
      return sleeve > 0 ? r2_(maxDD / sleeve * 100) : 0;
    })(),
    ruleBreaks: ruleBreaks,
    rows: trades
  };
}

function listDayTrade_() {
  ensureDayTradeSheet_();
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  return (readTable_('DAY_TRADE') || []).filter(function(r) {
    return String(r.PLAN_ID || '').trim() !== '';
  }).map(function(r) {
    const m   = String(r.MARKET || 'TH').toUpperCase();
    const dl  = dateKey_(r.DEADLINE);
    const done = isTrue_(r.DONE);
    let eff = dl;
    if (dl && !done) {
      while (eff < today) eff = nextTradingDay_(m, eff);
      if (!isTradingDay_(m, eff)) eff = nextTradingDay_(m, eff);
    }
    r.EFFECTIVE_DEADLINE = eff;
    r.IS_OVERDUE = !!(dl && !done && dl < today);
    r.DEADLINE_HOLIDAY = holidayName_(m, dl);
    r.IS_PARTIAL = voidFlagOf_(r) === 'PARTIAL';
    r.IS_IGNORE  = voidFlagOf_(r) === 'IGNORE';
    r.IS_VOID    = voidFlagOf_(r) !== '';   /* v9.7.84 - includes POSTPONE */
    return r;
  });
}

/** สร้างระเบียน DAY_TRADE (pure — ยังไม่เขียนชีต) · v9.7.29 แยกออกเพื่อทดสอบได้ */
function dayTradeRec_(p) {
  p = p || {};
  const ticker = String(p.ticker || '').trim().toUpperCase();
  if (!ticker) throw new Error('ต้องระบุ ticker');
  const rec = {
    PLAN_ID: p.planId || newId_('J'),
    DATE: p.date || Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'),
    MARKET: String(p.market || (ticker.indexOf('BKK:') === 0 ? 'TH' : 'US')).toUpperCase(),
    TICKER: ticker,
    ACTION: String(p.action || 'HOLD').toUpperCase(),
    SHARES: p.shares === undefined || p.shares === '' ? '' : Number(p.shares),
    PRICE_REF: p.priceRef === undefined || p.priceRef === '' ? '' : Number(p.priceRef),
    AMOUNT_THB: p.amountTHB === undefined || p.amountTHB === '' ? '' : Number(p.amountTHB),
    STOP: p.stop === undefined ? '' : p.stop,
    TARGET: p.target === undefined ? '' : p.target,
    DEADLINE: p.deadline || '',
    MOAT: p.moat === undefined ? '' : p.moat,
    VERDICT: p.verdict || '',
    REASON: p.reason || '',
    DONE: false,
    'PARTIAL/IGNORE': '',
    DONE_DATE: '',
    STATUS: 'PLANNED',
    SLIP_FILE: '',
    SCORE: '',
    NOTE: p.note || '',
    MODE: String(p.mode || 'LIVE').toUpperCase(),
    ENTRY: p.entry === undefined || p.entry === '' ? '' : Number(p.entry),
    EXIT: p.exit === undefined || p.exit === '' ? '' : Number(p.exit),
    R_MULTIPLE: p.rMultiple === undefined ? '' : p.rMultiple,
    RULE_BREAK: p.ruleBreak || '',
    TIER: p.tier === undefined ? '' : String(p.tier).toUpperCase(),
    RISK_THB: p.riskTHB === undefined || p.riskTHB === '' ? '' : Number(p.riskTHB),
    SIZE_STATUS: p.sizeStatus === undefined ? '' : String(p.sizeStatus).toUpperCase()
  };
  if (rec.DEADLINE) {
    const dl = dateKey_(rec.DEADLINE);
    const hn = holidayName_(rec.MARKET, dl);
    if (hn) throw new Error('DEADLINE ตรงวันหยุด ' + hn + ' · ควรเป็น ' + nextTradingDay_(rec.MARKET, dl));
    rec.DEADLINE = dl;
  }
  return rec;
}

function addDayTrade_(p) {
  p = p || {};
  const rec = dayTradeRec_(p);
  const sh = ensureDayTradeSheet_();
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
                 .map(function(h) { return String(h || '').trim(); });
  /* v9.7.79 (D13) — กันแผนซ้ำทุกเส้นทางด้วยกุญแจ หุ้น|การกระทำ|วันที่ (PLANNED/RECORDED) */
  try {
    const key = planKeyOf_(rec);
    const existing = readTable_('DAY_TRADE') || [];
    const dupRow = existing.filter(function(x) {
      const st = String(x.STATUS || '').toUpperCase();
      if (st !== 'PLANNED' && st !== 'RECORDED') return false;
      return planKeyOf_(x) === key;
    })[0];
    if (dupRow) return { added: false, duplicate: true, row: rec, existing: dupRow };
  } catch (e) {}
  const last = sh.getLastRow();
  let target = 0;
  if (last >= 2) {
    const colA = sh.getRange(2, 1, last - 1, 1).getValues();
    for (let i = 0; i < colA.length; i++) {
      if (!String(colA[i][0] || '').trim()) { target = i + 2; break; }
    }
  }
  if (!target) target = Math.max(2, last + 1);
  const arr = head.map(function(h) { return rec[h] !== undefined ? rec[h] : ''; });
  sh.getRange(target, 1, 1, head.length).setValues([arr]);
  return { added: true, row: rec, sheetRow: target };
}

/** v9.7.73 (D9) — FE ตั้ง DONE และ/หรือธง PARTIAL/IGNORE พร้อมตรวจกติกา */
function dayTradeUpdate_(p) {
  p = p || {};
  const id = String(p.id || '').trim();
  if (!id) throw new Error('ต้องระบุ id ของแผน');
  const sh = ensureDayTradeSheet_();
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
                 .map(function(h) { return String(h || '').trim(); });
  const colOf = function(name) { return head.indexOf(name) + 1; };
  const cDone = colOf('DONE'), cDate = colOf('DONE_DATE'), cFlag = colOf('PARTIAL/IGNORE');
  if (cFlag < 1) throw new Error('ชีตยังไม่มีคอลัมน์ PARTIAL/IGNORE');
  const row = findRow_('DAY_TRADE', id);
  if (row < 0) throw new Error('ไม่พบแผน ' + id);

  if (p.done !== undefined) {
    const done = isTrueRaw_(p.done);
    sh.getRange(row, cDone).setValue(done);
    if (cDate > 0) {
      sh.getRange(row, cDate).setValue(done ? Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd') : '');
    }
  }

  const doneNow = isTrue_(sh.getRange(row, cDone).getValue());

  if (p.flag !== undefined) {
    const f = String(p.flag || '').toUpperCase().trim();
    if (f !== '' && f !== 'PARTIAL' && f !== 'IGNORE' && f !== 'POSTPONE') throw new Error('ธงต้องเป็น PARTIAL, IGNORE หรือ POSTPONE');
    if (f === 'PARTIAL' && !doneNow) throw new Error('PARTIAL ต้องติ๊ก DONE ก่อน');
    sh.getRange(row, cFlag).setValue(f);
  }

  return { id: id, done: doneNow, flag: String(sh.getRange(row, cFlag).getValue() || '').toUpperCase() };
}

function updateDayTrade_(p) {
  p = p || {};
  const id = String(p.planId || p.id || '').trim();
  if (!id) throw new Error('ต้องระบุ planId');
  const sh = ensureDayTradeSheet_();
  const row = findRow_('DAY_TRADE', id);
  if (row < 0) throw new Error('ไม่พบแผน: ' + id);
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(h) { return String(h || '').trim(); });
  const next = sh.getRange(row, 1, 1, head.length).getValues()[0];
  const map = { date:'DATE', market:'MARKET', ticker:'TICKER', action:'ACTION', shares:'SHARES',
    priceRef:'PRICE_REF', amountTHB:'AMOUNT_THB', stop:'STOP', target:'TARGET', deadline:'DEADLINE',
    moat:'MOAT', verdict:'VERDICT', reason:'REASON', done:'DONE', doneDate:'DONE_DATE',
    status:'STATUS', slipFile:'SLIP_FILE', score:'SCORE', note:'NOTE',
    mode:'MODE', entry:'ENTRY', exit:'EXIT', rMultiple:'R_MULTIPLE', ruleBreak:'RULE_BREAK',
    tier:'TIER', riskTHB:'RISK_THB', sizeStatus:'SIZE_STATUS' };
  Object.keys(map).forEach(function(k) {
    if (p[k] === undefined) return;
    const i = head.indexOf(map[k]);
    if (i < 0) return;
    let v = p[k];
    if (map[k] === 'DONE') v = (v === true || String(v).toUpperCase() === 'TRUE');
    next[i] = v;
  });
  const doneIdx = head.indexOf('DONE');
  const ddIdx   = head.indexOf('DONE_DATE');
  if (doneIdx >= 0 && ddIdx >= 0) {
    if (isTrue_(next[doneIdx]) && !next[ddIdx]) {
      next[ddIdx] = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
    } else if (!isTrue_(next[doneIdx])) {
      next[ddIdx] = '';
    }
  }
  sh.getRange(row, 1, 1, head.length).setValues([next]);
  return objFromHead_(head, next);
}

function deleteDayTrade_(p) {
  const id = String((p && (p.id || p.planId)) || '').trim();
  if (!id) throw new Error('ต้องระบุ id');
  const rows = listDayTrade_();
  const row = rows.filter(function(r) { return String(r.PLAN_ID) === id; })[0];
  if (!row) throw new Error('ไม่พบแผน: ' + id);
  if (String(row.STATUS || '').toUpperCase() === 'RECORDED') {
    throw new Error('ห้ามลบแผน RECORDED: ' + id);
  }
  deleteRow_('DAY_TRADE', id);
  return { deleted: id, ticker: row.TICKER };
}

function clearDayTrade_(p) {
  const rows = listDayTrade_();
  const recorded = rows.filter(function(r) {
    return String(r.STATUS || '').toUpperCase() === 'RECORDED';
  });
  if (recorded.length && !(p && p.force)) {
    throw new Error('มีแผน RECORDED ' + recorded.length + ' รายการ · ต้องส่ง force=true หากต้องการลบ');
  }
  const sh = ensureDayTradeSheet_();
  const last = sh.getLastRow();
  const n = Math.max(0, last - 1);
  if (n > 0) sh.getRange(2, 1, n, DAYTRADE_COLS.length).clearContent();
  return { cleared: n, keptHeader: true, recorded: recorded.length };
}

function isTrue_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }

function tradingDaysBetween_(fromKey, toKey) {
  if (!fromKey || !toKey) return null;
  const a = new Date(fromKey + 'T00:00:00+07:00');
  const b = new Date(toKey + 'T00:00:00+07:00');
  if (isNaN(a.getTime()) || isNaN(b.getTime()) || b < a) return 0;
  let n = 0;
  for (let d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) {
    const w = d.getDay();
    if (w !== 0 && w !== 6) n++;
  }
  return n;
}

function thaiHoldingAges_() {
  const rows = (readTable_('THAI_TRADES') || []).slice().sort(function(a, b) {
    return dateKey_(a.date).localeCompare(dateKey_(b.date));
  });
  const lots = {};
  rows.forEach(function(r) {
    const tk = String(r.ticker || '').toUpperCase();
    const q = Number(r.shares) || 0;
    const side = String(r.side || '').toUpperCase();
    if (!lots[tk]) lots[tk] = [];
    if (side === 'BUY') lots[tk].push({ date: dateKey_(r.date), qty: q });
    else {
      let need = q;
      while (need > 0 && lots[tk].length) {
        const l = lots[tk][0];
        const take = Math.min(l.qty, need);
        l.qty -= take; need -= take;
        if (l.qty <= 0.0000001) lots[tk].shift();
      }
    }
  });
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const out = [];
  Object.keys(lots).forEach(function(tk) {
    const qty = lots[tk].reduce(function(s, l) { return s + l.qty; }, 0);
    if (qty <= 0.0000001) return;
    const first = lots[tk][0].date;
    out.push({ ticker: tk, shares: Math.round(qty * 1e6) / 1e6, firstDate: first,
               days: tradingDaysBetween_(first, today) });
  });
  return out;
}

/* ══════════════════════════════════════════════════════════════
 *  READ-ONLY SHEET ACCESS (v9.7.26)
 *  ใช้สำหรับตรวจสอบข้อมูลจากภายนอกโดยไม่ต้องเปิดชีต
 *  ห้ามเขียนข้อมูลใด ๆ · จำกัดชื่อชีตด้วย whitelist
 * ══════════════════════════════════════════════════════════════ */

const SHEET_READ_WHITELIST_ = [
  'HS_SCAN', 'HOLYSHIT', 'ALERTS', 'ALERT_TARGETS', 'DAY_TRADE',
  'TELEGRAM_LOG', 'TRADES', 'THAI_TRADES', 'CASHFLOW', 'SNAPSHOT',
  'AUDIT', 'CONFIG', 'ACCOUNTS', 'Memory', 'REALTIME', 'WATCHLIST',
  'SIGNALS', 'FUNDAMENTAL', 'FUNDAMENTALS'
];

/** action sheetFormulas — อ่านสูตรจริงของชีตใน whitelist (read-only · ใช้ตรวจสอบ) */
function sheetFormulas_(p) {
  p = p || {};
  const name = String(p.sheet || '').trim();
  if (!name) throw new Error('ต้องระบุ sheet');
  if (SHEET_READ_WHITELIST_.indexOf(name) === -1) throw new Error('ไม่อนุญาตให้อ่านชีตนี้: ' + name);
  const sh = ss_().getSheetByName(name);
  if (!sh) throw new Error('ไม่พบชีต ' + name);
  const lastRow = Math.min(sh.getLastRow(), Math.max(1, Number(p.maxRows) || 120));
  const lastCol = Math.min(sh.getLastColumn(), Math.max(1, Number(p.maxCols) || 30));
  const rng      = sh.getRange(1, 1, lastRow, lastCol);
  const formulas = rng.getFormulas();
  const values   = rng.getDisplayValues();
  const head     = (values[0] || []).map(function(h) { return String(h || '').trim(); });
  const limit    = Math.max(1, Math.min(Number(p.limit) || 40, 200));
  const out = [];
  for (let i = 1; i < values.length; i++) {
    const o = {};
    let any = false;
    head.forEach(function(h, c) {
      if (!h) return;
      const f = formulas[i][c] || '';
      const v = values[i][c] || '';
      if (f) { o[h] = { v: v, f: f }; any = true; }
      else if (v !== '') { o[h] = v; any = true; }
    });
    if (any) out.push(o);
    if (out.length >= limit) break;
  }
  return { sheet: name, head: head, rows: out.length, data: out };
}

/** อ่านแถวท้าย ๆ ของชีตใน whitelist (อ่านอย่างเดียว) */
function sheetRows_(p) {
  p = p || {};
  const name = String(p.sheet || '').trim();
  if (!name) throw new Error('ต้องระบุ sheet');
  if (SHEET_READ_WHITELIST_.indexOf(name) === -1) {
    throw new Error('ไม่อนุญาตให้อ่านชีตนี้: ' + name);
  }
  const sh = ss_().getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  const lastCol = Math.max(sh.getLastColumn(), 1);
  const head = sh.getRange(1, 1, 1, lastCol).getValues()[0]
                 .map(function(h) { return String(h || '').trim(); });
  const limit = Math.max(1, Math.min(Number(p.limit) || 100, 2000));
  const all = sh.getRange(2, 1, sh.getLastRow() - 1, lastCol).getValues();
  return all.slice(-limit).map(function(r) {
    const o = {};
    head.forEach(function(h, i) {
      if (!h) return;
      const v = r[i];
      o[h] = (v instanceof Date) ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm:ss') : v;
    });
    return o;
  });
}

/** อ่านชีต HS_SCAN */
function hsScanRows_(p) {
  return sheetRows_({ sheet: 'HS_SCAN', limit: (p || {}).limit });
}

/** อ่านชีต HOLYSHIT (K–O เป็นค่าที่สูตรคำนวณแล้ว) */
function hsPlans_(p) {
  return sheetRows_({ sheet: 'HOLYSHIT', limit: (p || {}).limit });
}

/* ══════════════════════════════════════════════════════════════
 *  HS SCAN LOG (v9.7.25)
 *  สแกน HolyShit ทุกตัว → แปลงเป็น SIGNAL / VERDICT → เขียนชีต HS_SCAN
 *  เขียนเฉพาะ P1–P3 · 1 แถวต่อหุ้นต่อวัน (สแกนซ้ำ = อัปเดตทับ)
 * ══════════════════════════════════════════════════════════════ */

const HS_SCAN_TAB_  = 'HS_SCAN';
const HS_SCAN_COLS_ = ['DATE', 'TIME', 'TICKER', 'MARKET', 'MOAT', 'RSI', 'RSI_PREV',
                       'DD_PCT', 'PRICE', 'EMA50', 'SIGNAL', 'VERDICT', 'PLAN_ID', 'NOTE'];

function ensureHsScanSheet_() {
  const ssc = ss_();
  let sh = ssc.getSheetByName(HS_SCAN_TAB_);
  if (!sh) {
    sh = ssc.insertSheet(HS_SCAN_TAB_);
    sh.getRange(1, 1, 1, HS_SCAN_COLS_.length).setValues([HS_SCAN_COLS_])
      .setFontWeight('bold').setBackground('#1A1F26').setFontColor('#E6EDF3');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 95);
    sh.setColumnWidth(3, 110);
    sh.setColumnWidth(11, 120);
  }
  return sh;
}

/** อ่านผลสแกนของวันนี้ (ticker -> rowIndex) */
function hsScanTodayIndex_(sh, todayKey) {
  const idx = {};
  if (sh.getLastRow() < 2) return idx;
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, HS_SCAN_COLS_.length).getValues();
  rows.forEach(function(r, i) {
    const d = dateKey_(r[0]);
    const t = String(r[2] || '').toUpperCase().trim();
    if (d === todayKey && t) idx[t] = i + 2;
  });
  return idx;
}

/**
 * สแกน HolyShit 1 รอบ
 * opts.apply = true → เขียนชีต · false = dry-run
 * opts.createPlan = true → สร้างแผน DAY_TRADE สำหรับ P1
 */
function runHsScan_(opts) {
  opts = opts || {};
  const apply  = isTrueRaw_(opts.apply);
  const mkPlan = isTrueRaw_(opts.createPlan);
  const cfg    = hsAgentConfig_();
  const today  = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const nowStr = Utilities.formatDate(new Date(), TZ, 'HH:mm:ss');

  const res  = hsBuildSummary_() || {};
  const raw  = Array.isArray(res) ? res : (res.items || []);
  /* v9.7.35 — กรองตามตลาดของรอบ (AM=TH · PM=US) · ไม่ระบุ = ทั้งหมด */
  const onlyMarket = String(opts.market || '').toUpperCase();
  const list = onlyMarket
    ? raw.filter(function(h) { return String(h.market || '').toUpperCase() === onlyMarket; })
    : raw;

  const out = [], skipped = [];
  const fmScan = fundMoatMap_({ includeClosed: true });   /* v9.7.56 — MOAT จาก FUNDAMENTALS */
  const hsCfg  = hsRuleInfo_(cfg);                        /* v9.7.59 — กติกาเดียวกันกับหน้าเว็บ */
  list.forEach(function(h) {
    const closes = Array.isArray(h.closes) ? h.closes : [];
    if (closes.length < 30) { skipped.push(h.ticker); return; }
    const tkScan = String(h.ticker || '').toUpperCase().trim();
    const fmEntry = fmScan[tkScan];
    if (fmEntry && fmEntry.status === 'CLOSED') { skipped.push(tkScan); return; }

    /* v9.7.59 — ใช้ hsEvalItem_ ตัวเดียว ไม่คำนวณซ้ำ */
    const item = Object.assign({}, h, { close: h.close,
      moat: fmEntry ? fmEntry.moat : (Number(h.moat) || 0) });
    const e = hsEvalItem_(item, hsCfg);
    if (!e.verdict) return;   /* ไม่ใช่ P1–P3 ไม่บันทึก */

    out.push({
      ticker: tkScan,
      market: h.market, moat: e.moat, rsi: e.rsi, rsiPrev: e.rsiPrev, dd: e.dd,
      price: e.price, ema50: e.ema50, signal: e.signal, verdict: e.verdict,
      shares: e.shares, avgCost: e.avgCost, reason: e.reason
    });
  });

  /* เขียนชีต */
  const written = [];
  if (apply && out.length) {
    const sh   = ensureHsScanSheet_();
    const idx  = hsScanTodayIndex_(sh, today);
    out.forEach(function(x) {
      const row = [today, nowStr, x.ticker, x.market, x.moat, x.rsi, x.rsiPrev,
                   x.dd, x.price, x.ema50, x.signal, x.verdict, '', ''];
      try {
        if (idx[x.ticker]) {
          sh.getRange(idx[x.ticker], 1, 1, HS_SCAN_COLS_.length).setValues([row]);
        } else {
          sh.appendRow(row);
        }
        written.push(x.ticker);
      } catch (e) {}
    });
  }

  return { apply: apply, scanned: list.length, skipped: skipped,
           hits: out, written: written,
           counts: out.reduce(function(a, x) { a[x.verdict] = (a[x.verdict] || 0) + 1; return a; }, {}) };
}

/* ══════════════════════════════════════════════════════════════
 *  ALERT AGENT (v9.7.22)
 *  เฝ้าพฤติกรรม Telegram Alert + สัญญาณ HolyShit P1 → เมทริกซ์ → ข้อเสนอ
 *  ทำงานท้าย dayTradeCron (08:45 / 20:15) · HolyShit ตรวจเฉพาะรอบ 20:15
 * ══════════════════════════════════════════════════════════════ */

/** สร้างแผน PLANNED พร้อมด่านกันซ้ำ/เพดาน */
/** v9.7.79 (D13) — กุญแจกันแผนซ้ำ = หุ้น | การกระทำ | วันที่ (yyyy-MM-dd) */
function planKeyOf_(p) {
  const t = String((p && p.TICKER) || '').toUpperCase().trim();
  const a = String((p && p.ACTION) || '').toUpperCase().trim();
  const d = dateKey_((p && p.DATE) || '');
  return t + '|' + a + '|' + d;
}

/** v9.7.96 (D25) — แผนเก่า ticker+action เดียวกันที่ยังไม่ปิด ถูกแทนที่ด้วยแผนใหม่ → SUPERSEDED */
function supersedeOldPlans_(ticker, action, newDateKey) {
  const out = [];
  try {
    const sh = ensureDayTradeSheet_();
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(h) { return String(h || '').trim(); });
    const iStatus = head.indexOf('STATUS') + 1;
    if (iStatus < 1) return out;
    (readTable_('DAY_TRADE') || []).forEach(function(r) {
      if (!r || !r.PLAN_ID) return;
      if (String(r.TICKER || '').toUpperCase().trim() !== String(ticker).toUpperCase().trim()) return;
      if (String(r.ACTION || '').toUpperCase().trim() !== String(action).toUpperCase().trim()) return;
      if (String(r.STATUS || '').toUpperCase() !== 'PLANNED') return;
      if (isTrue_(r.DONE)) return;
      if (isVoidRow_(r)) return;
      if (dateKey_(r.DATE) >= newDateKey) return;
      const row = findRow_('DAY_TRADE', r.PLAN_ID);
      if (row > 0) { sh.getRange(row, iStatus).setValue('SUPERSEDED'); out.push(r.PLAN_ID); }
    });
  } catch (e) {}
  return out;
}

/** v9.7.96 (D25) — หนึ่งครั้ง: เก็บแผนที่ใหม่สุดต่อ ticker+action ที่ยังค้าง แต่ละกลุ่ม แล้วปิดที่เหลือเป็น SUPERSEDED */
function dayTradeExpireOld_(p) {
  const rows = listDayTrade_() || [];
  const best = {};
  rows.forEach(function(r) {
    if (!r || !r.PLAN_ID) return;
    if (String(r.STATUS || '').toUpperCase() !== 'PLANNED') return;
    if (isTrue_(r.DONE)) return;
    if (isVoidRow_(r)) return;
    const k = String(r.TICKER || '').toUpperCase() + '|' + String(r.ACTION || '').toUpperCase();
    const dk = dateKey_(r.DATE);
    if (!best[k] || dk > best[k].dk || (dk === best[k].dk && String(r.PLAN_ID) > best[k].id)) best[k] = { dk: dk, id: String(r.PLAN_ID) };
  });
  const out = [];
  const sh = ensureDayTradeSheet_();
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(h) { return String(h || '').trim(); });
  const iStatus = head.indexOf('STATUS') + 1;
  rows.forEach(function(r) {
    if (!r || !r.PLAN_ID) return;
    if (String(r.STATUS || '').toUpperCase() !== 'PLANNED') return;
    if (isTrue_(r.DONE)) return;
    if (isVoidRow_(r)) return;
    const k = String(r.TICKER || '').toUpperCase() + '|' + String(r.ACTION || '').toUpperCase();
    if (best[k] && best[k].id !== String(r.PLAN_ID) && iStatus > 0) {
      const row = findRow_('DAY_TRADE', r.PLAN_ID);
      if (row > 0) { sh.getRange(row, iStatus).setValue('SUPERSEDED'); out.push(r.PLAN_ID); }
    }
  });
  if (out.length) sysLog_('PLANS_SUPERSEDED', { count: out.length, ids: out.slice(0, 20) });
  return { superseded: out.length, ids: out };
}

/** v9.8.1 (D29) — Loss Guard: บล็อกคำแนะนำ BUY ที่มีโอกาสขาดทุนสูง (hard veto) */
function lossGuardCheck_(ticker, price, verdictOpt) {
  const t = String(ticker || '').toUpperCase();
  const out = { blocked: false, reasons: [] };
  try {
    const fm = fundMoatMap_() || {};
    const m = fm[t];
    if (m && Number(m.moat) < 3) out.reasons.push('MOAT ' + (Number(m.moat) || 0) + ' < 3');
  } catch (e) {}
  try {
    const it = (listFundamentals_().items || []).filter(function(x) { return String(x.ticker || '').toUpperCase() === t; })[0];
    if (it) {
      const sig = String(it.signal || '').toUpperCase();
      if (sig.indexOf('RISK') === 0) out.reasons.push('fundamentals ' + sig);
    }
  } catch (e) {}
  try {
    const w = (listWatchlist_() || []).filter(function(x) { return String(x.TICKER || x.ticker || '').toUpperCase() === t; })[0];
    const tb = w ? Number(w.TARGET_BUY !== undefined ? w.TARGET_BUY : w.targetBuyPrice) : 0;
    if (tb > 0 && Number(price) > tb) out.reasons.push('ราคา ' + price + ' > TARGET_BUY ' + tb);
  } catch (e) {}
  try {
    const tech = (signalsTechMap_() || {})[t];
    if (tech) {
      const sig = String(tech.signal || '').toUpperCase();
      if (sig.indexOf('SELL') === 0) out.reasons.push('technical ' + sig);
      if (Number(tech.rsi) > 0 && Number(tech.rsi) < 30 && /BEAR|DOWN/i.test(String(tech.trend || ''))) {
        out.reasons.push('RSI ' + tech.rsi + ' trend ' + tech.trend);
      }
    }
  } catch (e) {}
  /* v9.8.2 (D30) — EMA50/MACD gate (ถ้าดึงแท่งเทียนได้) */
  try {
    if (typeof getIPOChartData_ === 'function') {
      const mk = t.indexOf('BKK:') === 0 ? 'TH' : 'US';
      const sym = (typeof yahooSymbol_ === 'function') ? yahooSymbol_(t, mk) : t;
      const bars = getIPOChartData_(sym) || [];
      const closes = bars.map(function(x) { return Number(x.close) || 0; }).filter(function(x) { return x > 0; });
      if (closes.length >= 50) {
        const ema50 = ipoEmaSeries_(closes, 50);
        const lastC = closes[closes.length - 1];
        const refP = Number(price) > 0 ? Number(price) : lastC;
        const e50 = ema50[ema50.length - 1];
        if (e50 !== null && refP < e50) out.reasons.push('ราคาแผน ' + refP + ' < EMA50 ' + (Math.round(e50 * 100) / 100));
        const macd = ipoMacdLine_(closes, 12, 26);
        const mL = macd[macd.length - 1];
        if (mL !== null && mL < 0) out.reasons.push('MACD ' + (Math.round(mL * 1000) / 1000) + ' < 0');
      }
    }
  } catch (e) {}
  try {
    const muted = ruleAutoMute_().filter(function(x) { return x.muted; }).map(function(x) { return x.verdict; });
    if (verdictOpt && muted.indexOf(String(verdictOpt).toUpperCase()) > -1) out.reasons.push('rule muted: ' + verdictOpt);
  } catch (e) {}
  out.blocked = out.reasons.length > 0;
  return out;
}

/** v9.8.2 (D30) — Loss Guard sweep แผน BUY ที่ค้างอยู่: ตรวจซ้ำกับด่านใหม่ (dry-run default) */
function lossGuardSweep_(p) {
  p = p || {};
  const apply = isTrueRaw_(p.apply);
  const rows = listDayTrade_() || [];
  const out = [];
  const sh = ensureDayTradeSheet_();
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function(h) { return String(h || '').trim(); });
  const iStatus = head.indexOf('STATUS') + 1;
  rows.forEach(function(r) {
    if (String(r.ACTION || '').toUpperCase() !== 'BUY') return;
    if (String(r.STATUS || '').toUpperCase() !== 'PLANNED') return;
    if (isTrue_(r.DONE)) return;
    if (typeof isVoidRow_ === 'function' && isVoidRow_(r)) return;
    const g = lossGuardCheck_(String(r.TICKER || '').toUpperCase(), Number(r.PRICE_REF) || 0, r.VERDICT);
    if (!g.blocked) return;
    out.push({ plan_id: r.PLAN_ID, ticker: r.TICKER, reasons: g.reasons });
    if (apply) { const row = findRow_('DAY_TRADE', r.PLAN_ID); if (row > 0 && iStatus > 0) sh.getRange(row, iStatus).setValue('BLOCKED'); }
  });
  if (apply && out.length) { try { sysLog_('LOSS_GUARD_SWEEP', { count: out.length }); } catch (e) {} }
  return { applied: apply, blocked: out.length, rows: out };
}

/** v9.8.1 (D29) — rule ที่ hit-rate ต่ำกว่าเกณฑ์จาก PLAN_OUTCOME (n>=10) → ควรปิดการแสดงคำแนะนำ */
function ruleAutoMute_() {
  let rows = [];
  try { rows = readTable_('PLAN_OUTCOME') || []; } catch (e) { rows = []; }
  const agg = {};
  rows.forEach(function(r) {
    const v = String(r.VERDICT || '?');
    if (!agg[v]) agg[v] = { verdict: v, n: 0, h5n: 0, h5hit: 0, h10n: 0, h10hit: 0 };
    const a = agg[v];
    if (String(r.H5_OUTCOME || '') !== '') { a.h5n++; if (r.H5_OUTCOME === 'HIT') a.h5hit++; }
    if (String(r.H10_OUTCOME || '') !== '') { a.h10n++; if (r.H10_OUTCOME === 'HIT') a.h10hit++; }
  });
  return Object.keys(agg).map(function(k) {
    const a = agg[k];
    const n = Math.max(a.h5n, a.h10n);
    const hit = a.h10n >= a.h5n ? (a.h10n ? a.h10hit / a.h10n : 0) : (a.h5n ? a.h5hit / a.h5n : 0);
    return { verdict: a.verdict, samples: n, hitRate: n ? Math.round(hit * 1000) / 10 : null,
             muted: n >= 10 && hit < 0.5 };
  });
}

function agentPlan_(ctx, ticker, action, shares, priceRef, verdict, reason, note, dedupeDays, extra) {
  if (ctx.created.length >= ctx.max) return null;
  const tk = String(ticker || '').toUpperCase().trim();
  if (!tk) return null;
  const win = Math.max(0, Number(dedupeDays) || 0);
  const cut = new Date(Date.now() - win * 86400000);
  const cutKey = Utilities.formatDate(cut, TZ, 'yyyy-MM-dd');
  /* v9.7.65 (D1) — กันซ้ำด้วย ticker + action เพื่อให้คู่ RR (EXIT แล้ว BUY) อยู่ร่วมกันได้ */
  const act = String(action || '').toUpperCase().trim();
  /* v9.7.71 — แถวที่ติดธงถือเป็นคำสั่งสุดท้าย: กันสร้างซ้ำ ticker+action เดิม 7 วัน */
  const cutKey7 = Utilities.formatDate(new Date(Date.now() - 7 * 86400000), TZ, 'yyyy-MM-dd');
  const dup = ctx.plans.some(function(p) {
    const st = String(p.STATUS || '').toUpperCase();
    if (st !== 'PLANNED' && st !== 'RECORDED') return false;
    /* v9.7.79 — เทียบกุญแจ หุ้น|การกระทำ|วันที่ แล้วดูช่วงวันที่กันซ้ำ */
    const k = planKeyOf_(p);
    if (k.indexOf(tk + '|' + act + '|') !== 0) return false;
    if (isVoidRow_(p)) return dateKey_(p.DATE) >= cutKey7;
    return dateKey_(p.DATE) >= cutKey;
  });
  if (dup) return null;
  try {
    const payload = {
      ticker: tk, market: ctx.marketOf[tk] || (tk.indexOf('BKK:') === 0 ? 'TH' : 'US'),
      action: action, shares: shares, priceRef: priceRef,
      deadline: ctx.today, verdict: verdict, reason: reason, note: note, mode: 'ALERT'
    };
    if (extra && typeof extra === 'object') {
      Object.keys(extra).forEach(function(k) {
        if (payload[k] === undefined && extra[k] !== undefined) payload[k] = extra[k];
      });
    }
    /* v9.8.1 (D29) — Loss Guard hard veto: คำแนะนำ BUY ที่เสี่ยงขาดทุนสูงจะไม่ถูกสร้าง/แสดง */
    if (String(action || '').toUpperCase().trim() === 'BUY') {
      const lg = lossGuardCheck_(tk, Number(payload.priceRef) || Number(payload.price) || 0, verdict);
      if (lg.blocked) {
        try { sysLog_('LOSS_GUARD_BLOCK', { ticker: tk, price: payload.priceRef, reasons: lg.reasons }); } catch (e) {}
        return null;
      }
    }
    const res = addDayTrade_(payload);
    const row = (res && res.row) ? res.row : res;   /* v9.7.79 — addDayTrade_ คืน {added,row} */
    if (!row || !row.PLAN_ID) return null;
    ctx.plans.push(row);
    ctx.created.push({ plan_id: row.PLAN_ID, ticker: tk, action: action, rule: verdict });
    try { supersedeOldPlans_(tk, act, dateKey_(row.DATE)); } catch (e) {}
    return row;
  } catch (e) {
    return null;
  }
}

/** เกณฑ์ HolyShit P1 — แก้ได้ใน CONFIG (SETTINGS) */
function hsAgentConfig_() {
  const s = getSettings_();
  const num = function(k, d) {
    const raw = s[k];
    if (raw === undefined || raw === null || String(raw).trim() === '') return d;
    const v = Number(String(raw).replace(/[^0-9.\-]/g, ''));
    return isNaN(v) ? d : v;
  };
  const flag = function(k, d) {
    const raw = s[k];
    if (raw === undefined || raw === null || String(raw).trim() === '') return d;
    return !(String(raw).toUpperCase() === 'FALSE' || String(raw) === '0');
  };
  return {
    minMoat:   num('hsMinMoat', 4),
    rsiMax:    num('hsRsiMax', 45),
    ddMax:     num('hsDdMax', -5),
    momentum:  flag('hsMomentum', true)
  };
}

/**
 * v9.7.59 (N3) — ค่าคงที่ของ HolyShit แหล่งเดียว
 * หน้าเว็บต้องประกาศค่าเดียวกันใน HS_RULE และ tools/test_hs_parity.js เป็นตัวกันเพี้ยน
 */
function hsRuleInfo_(cfg) {
  const c = cfg || hsAgentConfig_();
  const numOr = function(v, d) {
    const n = Number(v);
    return (v === null || v === undefined || v === '' || isNaN(n)) ? d : n;
  };
  return {
    minMoat:     numOr(c.minMoat, 4),
    rsiMax:      numOr(c.rsiMax, 45),
    ddMax:       numOr(c.ddMax, -5),
    momentum:    c.momentum !== false,
    rsiDip:      35,      /* เกณฑ์เดิมฝั่งหน้าเว็บ ใช้เป็นระดับ "จุ่ม" เท่านั้น */
    ddConfirmed: -10      /* ระดับยืนยันของ P1 เดิมฝั่งหน้าเว็บ */
  };
}

/**
 * v9.7.59 (N3) — ตัวตัดสิน HS ตัวเดียว ใช้ทั้ง planner และ payload ของหน้าเว็บ
 * คืน { verdict, signal, reason, moat, rsi, rsiPrev, dd, price, ema50, avgCost, shares }
 * verdict = 'P1' | 'P2' | 'P3' | ''
 */
function hsEvalItem_(h, cfg) {
  const r = hsRuleInfo_(cfg);
  const item = h || {};
  const closes = Array.isArray(item.closes) ? item.closes : [];
  const px     = Number(item.price) || 0;
  const ema50  = Number(item.ema50) || 0;
  const ema200 = Number(item.ema200) || 0;
  const macd   = Number(item.macd) || 0;
  const sig    = Number(item.macdSignal) || 0;
  const rsi    = Number(item.rsi) || 0;
  const rsiPrev = closes.length > 1 ? r2_(hsRsi14_(closes.slice(0, closes.length - 1))) : 0;
  const avg    = Number(item.avgCost) || 0;
  const dd     = avg > 0 ? r2_((px - avg) / avg * 100) : 0;
  const moat   = Number(item.moat) || 0;

  const base = { moat: moat, rsi: rsi, rsiPrev: rsiPrev, dd: dd, price: px,
                 ema50: ema50, avgCost: avg, shares: Number(item.shares) || 0 };

  if (closes.length < 30) {
    return Object.assign(base, { verdict: '', signal: '', reason: 'แท่งไม่พอ ' + closes.length + '/30' });
  }

  const okMoat  = moat >= r.minMoat;
  const okRsi   = rsi > 0 && rsi <= r.rsiMax;
  const okTrend = px > 0 && ema50 > 0 && px < ema50;
  const okMacd  = macd < sig;
  const okMom   = !r.momentum || (rsi > rsiPrev);
  const okDd    = dd <= r.ddMax;

  let verdict = '', signal = '', reason = '';
  if (okMoat && okRsi && okTrend && okMacd && okMom && okDd) {
    verdict = 'P1'; signal = 'BUY';
    reason = 'MOAT ' + moat + '≥' + r.minMoat + ' · RSI ' + r2_(rsi) + '≤' + r.rsiMax +
             ' · ใต้ EMA50 · MACD<Signal · RSI ขึ้น · dd ' + r2_(dd) + '≤' + r.ddMax;
  } else if (okMoat && okRsi && okTrend) {
    verdict = 'P2'; signal = 'WATCH_BUY';
    reason = 'MOAT ≥' + r.minMoat + ' · RSI ≤' + r.rsiMax + ' · ใต้ EMA50';
  } else if (rsi >= 70) {
    verdict = 'P3'; signal = 'OVERBOUGHT';
    reason = 'RSI ' + r2_(rsi) + ' ≥ 70';
  } else if (px > 0 && ema200 > 0 && px <= ema200 && rsi > 0 && rsi <= r.rsiDip) {
    verdict = 'P3'; signal = 'DOWNTREND';
    reason = 'ใต้ EMA200 · RSI ' + r2_(rsi) + ' ≤ ' + r.rsiDip;
  } else {
    return Object.assign(base, { verdict: '', signal: '', reason: 'ไม่ถึงเกณฑ์ P1–P3' });
  }

  return Object.assign(base, { verdict: verdict, signal: signal, reason: reason });
}

/**
 * v9.7.59 (N3) — เติมผลตัดสินลง payload ที่หน้าเว็บเรียก (action=hsSummary)
 * เพื่อให้หน้าเว็บแสดงผลเดียวกับ planner ไม่ต้องคำนวณซ้ำคนละสูตร
 */
function hsSummaryDecorated_() {
  const res  = hsBuildSummary_() || {};
  const list = Array.isArray(res) ? res : (res.items || []);
  const cfg  = hsAgentConfig_();
  const fm   = fundMoatMap_({ includeClosed: true });   /* v9.7.61 — O32 */
  const kept = [];
  let closed = 0;

  list.forEach(function(h) {
    const tk    = String(h.ticker || '').toUpperCase().trim();
    const entry = fm[tk] || null;
    const status = entry ? String(entry.status || 'ACTIVE').toUpperCase() : 'ACTIVE';
    /* v9.7.61 — สถานะปิดแล้ว planner ข้ามอยู่แล้ว หน้าเว็บต้องไม่เห็นด้วย */
    if (status === 'CLOSED') { closed++; return; }

    const e = hsEvalItem_(h, cfg);
    h.verdict    = e.verdict;
    h.signal     = e.signal || h.signal || '';
    h.ruleReason = e.reason;
    h.ruleId     = e.verdict ? 'HS-' + e.verdict : '';
    h.rsiPrev    = e.rsiPrev;
    h.dd         = e.dd;
    h.moat       = e.moat;
    h.rsi        = e.rsi;
    h.status     = status;
    kept.push(h);
  });

  if (Array.isArray(res)) return kept;
  res.items = kept;
  res.closedSkipped = closed;
  res.rule = hsRuleInfo_(cfg);
  return res;
}

function runAlertAgent_(opts) {
  opts = opts || {};
  const apply  = isTrueRaw_(opts.apply);
  const withHs = isTrueRaw_(opts.withHs) || isTrueRaw_(opts.hs);
  const rndMkt = String(opts.market || '').toUpperCase();   /* v9.7.35 — HS ตามตลาดของรอบ */
  const R      = ruleState_() || {};
  /* สวิตช์ปิดทั้ง agent: ตั้ง ENABLED=FALSE ที่กฎ R-AGENT ในชีต ALERTS */
  if (apply && !ruleOn_(R['R-AGENT'])) {
    return { skipped: 'R-AGENT ปิดอยู่ (ENABLED=FALSE)' };
  }
  const days   = Math.max(1, Math.min(Number(opts.days) || 7, 30));
  const nowMs  = Date.now();
  const cutoff = nowMs - days * 86400000;

  /* 1) เหตุการณ์จาก log */
  const events = [];
  (readTable_('TELEGRAM_LOG') || []).forEach(function(r) {
    const rule = String(r.RULE_ID || '').trim();
    if (!rule || rule === 'R-TEST') return;   /* v9.7.23: ตัดข้อความทดสอบเสมอ */
    if (String(r.STATUS || '').toUpperCase() === 'PENDING') return;   /* v9.7.35: นับเฉพาะที่ส่งแล้ว */
    if (isTrueRaw_(r.IS_TEST)) return;
    const t = new Date(String(r.TIME || '').replace(' ', 'T') + '+07:00').getTime();
    if (isNaN(t) || t < cutoff) return;
    events.push({ t: t, rule: rule, ticker: String(r.TICKER || '').trim().toUpperCase(),
                  value: String(r.VALUE || ''), price: Number(r.PRICE) || 0 });
  });

  /* 2) เมทริกซ์ต่อกฎ */
  const byRule = {};
  ALERT_RULES_DEF_().forEach(function(d) {
    byRule[d.RULE_ID] = { rule_id: d.RULE_ID, category: d.CATEGORY, count: 0,
                          tickers: {}, dup: 0, last: 0 };
  });
  const seen = {};
  events.forEach(function(e) {
    const b = byRule[e.rule];
    if (!b) return;
    b.count++;
    if (e.ticker) b.tickers[e.ticker] = true;
    b.last = Math.max(b.last, e.t);
    const key = e.rule + '|' + e.ticker + '|' + e.value;
    if (seen[key] && (e.t - seen[key]) < 24 * 3600 * 1000) b.dup++;
    seen[key] = e.t;
  });

  /* 3) อัตราแปลงจากแผนที่ Agent สร้าง */
  const plans = listDayTrade_() || [];
  const conv  = {};
  plans.forEach(function(p) {
    const m = String(p.NOTE || '').match(/\[AUTO:([A-Za-z0-9\-]+)\]/);
    if (!m) return;
    const t = new Date(String(p.DATE).replace(' ', 'T') + '+07:00').getTime();
    if (!isNaN(t) && t < cutoff) return;
    conv[m[1]] = (conv[m[1]] || 0) + 1;
  });

  /* 4) ข้อเสนอจากพฤติกรรม */
  const recs = [];
  Object.keys(byRule).forEach(function(id) {
    const b = byRule[id];
    if (!b.count) return;
    const dupRate = b.count ? b.dup / b.count : 0;
    const c = conv[id] || 0;
    let advice;
    if (b.count >= 3 && c === 0)      advice = 'ยิงบ่อยแต่ไม่มีแผนตาม — ยืด cooldown หรือปิด';
    else if (dupRate >= 0.5)          advice = 'ข้อความซ้ำสูง — เพิ่ม dedupe ตามค่า';
    else if (c > 0)                   advice = 'แปลงเป็นแผน ' + c + ' ครั้ง — คงไว้';
    else                              advice = 'ปกติ';
    recs.push({ rule_id: id, category: b.category, count: b.count,
                tickers: Object.keys(b.tickers), dup: b.dup,
                dup_rate: r2_(dupRate * 100), plans: c,
                last: b.last ? Utilities.formatDate(new Date(b.last), TZ, 'yyyy-MM-dd HH:mm') : '',
                advice: advice });
  });
  recs.sort(function(a, b) { return b.count - a.count; });

  /* 5) HolyShit P1 (เฉพาะรอบที่สั่ง) */
  let hsItems = [];
  let hsSkipped = [];
  let hsScanned = 0;
  let hsScanResult = null;
  const hsRule = R['R-HS'];
  if (withHs && ruleOn_(hsRule)) {
    try {
      hsScanResult = runHsScan_({ apply: apply, createPlan: false, market: rndMkt });
      hsScanned = hsScanResult.scanned || 0;
      hsSkipped = hsScanResult.skipped || [];
      /* สร้างแผนเฉพาะ P1 */
      hsItems = (hsScanResult.hits || []).filter(function(x) { return x.verdict === 'P1'; });
    } catch (e) {
      hsScanResult = { error: String(e && e.message || e) };
    }
  }

  /* 6) สร้างแผน (เมื่อ apply) */
  const ctx = { plans: plans, created: [], max: 3, today: Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'),
                marketOf: {} };
  const guardSkipped = [];   /* v9.7.36 — ticker ที่ไม่สร้างแผนขายเพราะ underweight */
  const haltedNote   = [];   /* v9.7.37 — เหตุผลที่หยุดสร้างแผน (HALT / EXIT cap) */
  let sum = null;
  if (apply || (withHs && hsItems.length)) {
    try { sum = API_computeSummary_(readRealtime_()); } catch (e) { sum = null; }
  }
  if (apply) {
    sum = sum || { positions: [], thaiPositions: [] };
    const held = {};
    (sum.positions || []).forEach(function(p) { held[p.ticker] = { shares: p.shares, mkt: 'US' }; });
    (sum.thaiPositions || []).forEach(function(p) { held[p.ticker] = { shares: p.shares, mkt: 'TH' }; });
    Object.keys(held).forEach(function(tk) { ctx.marketOf[tk] = held[tk].mkt; });

    /* v9.7.36 — GUARD_ALLOC: ตลาดที่ underweight เกิน tol ห้ามสร้างแผนขาย (กันขายทำลายสัดส่วน)
       ยกเว้น R-SL20/R-SL15 ซึ่งเป็นความปลอดภัย */
    let underMk = {};
    try {
      const st0 = rbState_(sum);
      const alcG = allocConfig_(readRealtime_());   /* v9.7.74 */
      if (st0.pTH < alcG.th - alcG.tol) underMk.TH = true;
      if (st0.pUS < alcG.us - alcG.tol) underMk.US = true;
    } catch (e) {}

    /* v9.8.1 (D29) — Stop-Loss แจ้งเตือนอย่างเดียว ไม่สร้างแผน EXIT อัตโนมัติ (กันล็อกขาดทุน) */
    const PLAN_RULES = { 'R-TP40': 'TRIM', 'R-TP50': 'TRIM', 'R-TP60': 'TRIM',
                         'R-WEIGHT': 'TRIM' };
    /* v9.7.98 (D26) — R-WEIGHT: ปล่อยตัวที่เทรนด์ยังขึ้นให้กำไรวิ่ง · ตัดเฉพาะส่วนเกินเพดาน */
    const fSigMap = {};
    try { (listFundamentals_().items || []).forEach(function(it) { fSigMap[String(it.ticker || '').toUpperCase()] = String(it.signal || '').toUpperCase(); }); } catch (e) {}
    recs.forEach(function(rec) {
      const act = PLAN_RULES[rec.rule_id];
      if (!act) return;
      rec.tickers.forEach(function(tk) {
        const pos = held[tk];
        if (!pos || !(pos.shares > 0)) return;
        /* v9.7.37 — BUY/TRIM ทำเฉพาะตลาดของรอบ (EXIT ยังทำได้ทุกตลาด) */
        if (act === 'TRIM' && rndMkt && pos.mkt !== rndMkt) return;
        if (underMk[pos.mkt] && act === 'TRIM') {
          if (guardSkipped.indexOf(tk) === -1) guardSkipped.push(tk);
          return;
        }
        /* v9.7.37 — EXIT ไม่เกิน 2 แผน/วัน · เกิน = halt เทรดทั้งวัน */
        if (act === 'EXIT' && !exitAllowed_()) {
          if (haltedNote.indexOf('EXIT') === -1) haltedNote.push('EXIT');
          return;
        }
        if (tradingHalted_() && act !== 'EXIT') {
          if (haltedNote.indexOf('HALT') === -1) haltedNote.push('HALT');
          return;
        }
        let sh = 0;
        if (act === 'EXIT') sh = r4_(pos.shares);
        else if (rec.rule_id === 'R-WEIGHT') {
          const sigW = fSigMap[String(tk).toUpperCase()] || '';
          if (/^(BUY|RE-ENTRY|STRONG BUY)/.test(sigW)) {
            try { sysLog_('WEIGHT_TREND_SKIP', { ticker: tk, signal: sigW }); } catch (e) {}
            return;   /* v9.7.98 — เทรนด์ยังขึ้น: ปล่อยกำไรวิ่ง */
          }
          let valTHB = 0;
          if (pos.mkt === 'US') {
            const pp = (sum.positions || []).filter(function(x) { return String(x.ticker).toUpperCase() === tk; })[0];
            valTHB = (Number(pp && pp.marketUSD) || 0) * (Number(sum.fxRate) || 0);
          } else {
            const qq = (sum.thaiPositions || []).filter(function(x) { return String(x.ticker).toUpperCase() === tk; })[0];
            valTHB = Number(qq && qq.marketTHB) || 0;
          }
          const baseW = Number(sum.grandTotalTHB) || 0;
          const limW = ruleTh_(R['R-WEIGHT'], 10);
          const excess = valTHB - baseW * limW / 100;
          if (excess > 0 && valTHB > 0) sh = r4_(pos.shares * (excess / valTHB));
          if (!(sh > 0)) return;
        } else sh = r4_(pos.shares * 0.5);
        agentPlan_(ctx, tk, act, sh, '', 'ALERT',
          'Alert Agent: ' + rec.rule_id + ' ยิง ' + rec.count + ' ครั้งใน ' + days + ' วัน',
          '[AUTO:' + rec.rule_id + '] ' + rec.advice);
      });
    });
  }

  /* S3-ADVISORY-BEGIN — คำนวณขนาดไม้เท่านั้น ห้ามสร้างแผนในบล็อกนี้ */
  let sizing = null;
  if (withHs && hsItems.length) {
    const todayKey = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
    const s        = sum || {};
    const liveBase = Number(s.thaiMarketTHB) || 0;
    const baseInfo = apply
      ? dtBaseResolve_(sizeAdvStore_(), todayKey, function() { return liveBase; })
      : { base: liveBase, frozen: false };
    const openPlans = (plans || []).filter(function(p) {
      const st = String(p.STATUS || '').toUpperCase();
      if (st !== 'PLANNED' && st !== 'RECORDED') return false;
      if (isVoidRow_(p)) return false;   /* v9.7.71 */
      return dateKey_(p.DATE) === todayKey;
    }).map(function(p) {
      const v = Number(p.AMOUNT_THB) ||
                (Number(p.SHARES) || 0) * (Number(p.PRICE_REF) || 0);
      return { tier: String(p.TIER || '').toUpperCase(), valueTHB: v };
    });

    const runs = sizeAdvBump_(sizeAdvStore_(), apply);
    const lotUsed = (plans || []).some(function(p) {
      return dateKey_(p.DATE) === todayKey &&
             String(p.SIZE_STATUS || '').toUpperCase() === 'WARN_LOT';
    });
    const rows = sizeAdvisoryBuild_(hsItems, {
      base:        baseInfo.base,
      fx:          Number(s.fxRate) || 0,
      netWorthTHB: Number(s.netWorthTHB) || 0,
      walletUsd:   Number(s.wallets && s.wallets.sellUSD) || 0,
      openPlans:   openPlans,
      lotUsedToday: lotUsed
    });
    sizing = {
      mode: 'ADVISORY', runs: runs.runs, limit: runs.limit, ready: runs.ready,
      base: baseInfo.base, frozen: !!baseInfo.frozen, lotUsedToday: lotUsed,
      slots: openPlans.length,
      items: rows, phantom_plans: 0
    };
  }
  /* S3-ADVISORY-END */

  /* S4-WRITE-BEGIN — เขียนแผน BUY จากผล sizing (เฉพาะเมื่อ advisory ครบรอบ) */
  if (apply && sizing && sizing.ready && sizing.items.length && !tradingHalted_()) {
    const hsMap = {};
    hsItems.forEach(function(h) { hsMap[String(h.ticker || '').toUpperCase()] = h; });
    let exemptUsed = sizing.lotUsedToday === true;
    let slots = Number(sizing.slots) || 0;
    sizing.items.forEach(function(x) {
      if (x.status === 'BLOCKED') return;
      if (slots >= SIZE_CFG_.maxPlans) return;   /* ห้ามเปิดไม้พร้อมกันเกิน 2 */
      if (x.status === 'WARN_LOT') {
        if (exemptUsed) return;          /* ข้อยกเว้นใช้ได้วันละครั้ง */
        exemptUsed = true;
      }
      const h = hsMap[x.ticker] || {};
      const row = sizePlanRow_(x);
      const made = agentPlan_(ctx, x.ticker, 'BUY', row.shares, row.priceRef, 'HS',
        'HolyShit P1: MOAT ' + (h.moat === undefined ? '-' : h.moat) + '/5 · RSI ' + r2_(h.rsi) +
        ' · Tier ' + row.tier + ' · risk ' + row.riskTHB + ' บาท',
        '[AUTO:R-HS] ' + row.sizeStatus + ' · stop ' + row.stopPct + '% · budget ' +
        Math.round(row.amountTHB) + ' บาท · sizing v9.7.29',
        7, row.extra);
      if (made) slots++;
    });
  }
  /* S4-WRITE-END */

  /* 7) ข้อความสรุป — v9.7.37 เหลือเฉพาะข้อมูลที่ใช้ตัดสินใจ
     ตัวเลขวินิจฉัย (ยิง/ซ้ำ%/advice) ไป AUDIT KIND=SYSTEM แทน */
  const lines = [];
  lines.push('🤖 <b>Alert Agent</b> · ' + Utilities.formatDate(new Date(), TZ, 'dd/MM/yyyy HH:mm'));
  const withPlans = recs.filter(function(r) { return (r.plans || 0) > 0; });
  if (withPlans.length) {
    withPlans.slice(0, 6).forEach(function(r) {
      lines.push('• ' + r.rule_id + ' → แผน ' + r.plans + ' ครั้งใน ' + days + ' วัน');
    });
  }
  /* v9.7.37 — เขียนเมทริกซ์เต็มลง AUDIT (ช่องทางระบบ ไม่ปนเทรด) */
  try {
    if (apply && recs.length) {
      sysLog_('AGENT_MATRIX', {
        days: days, events: events.length,
        rules: recs.map(function(r) {
          return { rule: r.rule_id, count: r.count, dup: r.dup_rate, plans: r.plans, advice: r.advice };
        })
      }, { source: 'runAlertAgent_' });
    }
  } catch (e) {}
  if (withHs) {
    if (hsScanResult && hsScanResult.counts) {
      const c = hsScanResult.counts;
      lines.push('\n<b>HS Scan</b> ' + hsScanned + ' ตัว · P1 ' + (c.P1 || 0) +
                 ' · P2 ' + (c.P2 || 0) + ' · P3 ' + (c.P3 || 0) +
                 (hsScanResult.written && hsScanResult.written.length ? ' · บันทึก ' + hsScanResult.written.length + ' แถว' : ''));
    }
    if (hsItems.length) {
      lines.push('<b>HolyShit P1</b> ' + hsItems.length + ' ตัว');
      hsItems.slice(0, 5).forEach(function(h) {
        lines.push('• ' + h.ticker + ' · MOAT ' + h.moat + '/5 · RSI ' + r2_(h.rsi) +
                   '↑' + r2_(h.rsiPrev) + ' · dd ' + r2_(h.dd) + '% · ราคา ' + r2_(h.price));
      });
    } else {
      lines.push('\nHolyShit P1: ไม่มีสัญญาณ (สแกน ' + hsScanned + ' ตัว)');
    }
    if (hsSkipped.length) lines.push('ข้ามเพราะข้อมูลราคาไม่พอ: ' + hsSkipped.join(', '));
  }
  if (sizing && sizing.items.length) {
    lines.push('\n<b>Sizing · advisory รอบ ' + sizing.runs + '/' + sizing.limit + '</b>' +
               (sizing.ready ? ' ครบแล้ว' : '') +
               ' · ฐาน ' + Math.round(sizing.base).toLocaleString('en-US'));
    sizing.items.slice(0, 5).forEach(function(x) {
      lines.push('• ' + x.ticker + ' · ' + (x.tier || '-') + ' · ' + x.shares + ' หุ้น · ' +
                 Math.round(x.value).toLocaleString('en-US') + ' บาท · risk ' + x.risk + ' · ' + x.status +
                 (x.reason ? ' (' + x.reason + ')' : ''));
    });
    lines.push(sizing.ready
      ? 'โหมดเขียนแผน — advisory ครบ ' + sizing.limit + ' รอบแล้ว'
      : 'โหมด advisory — ยังไม่เขียนแผน');
  }
  if (apply) {
    lines.push('สร้างแผน PLANNED: ' + ctx.created.length
      + (ctx.created.length ? ' (' + ctx.created.map(function(c) { return c.ticker + ' ' + c.action; }).join(' · ') + ')' : ''));
  }
  if (guardSkipped.length) {
    lines.push('ไม่สร้างแผนขาย: ' + guardSkipped.join(', ') + ' — ตลาด underweight (สัดส่วนต้องได้ก่อน)');
  }
  if (haltedNote.length) {
    lines.push('หยุดสร้างแผน: EXIT ครบ ' + EXIT_DAILY_CAP_ + ' แผน/วัน — บังคับหยุดเทรดวันนี้');
  }
  const digest = lines.join('\n');

  let sent = false;
  if (apply && opts.send !== false && (recs.length || ctx.created.length || hsItems.length)) {
    try { alertSend_('R-AGENT', 'SYSTEM', '', recs.length, digest); bumpRuleSent_('R-AGENT'); sent = true; } catch (e) {}
  }

  return { apply: apply, days: days, events: events.length,
           rules: recs, hs: hsItems, hsScanned: hsScanned, hsSkipped: hsSkipped,
           hsScan: hsScanResult, sizing: sizing,
           created: ctx.created, sent: sent, digest: digest };
}

/* ══════════════════════════════════════════════════════════════
 *  O29 — SPLIT ROUNDS (v9.7.31)
 *  รอบเช้า 08:45 = ตลาดไทย · รอบค่ำ 20:15 = ตลาดสหรัฐ
 *  digest สร้างจาก dtDigest_() แบบ pure — ไม่แตะชีต/เวลา
 *  เพดานขาดทุนวัน: ไทย 2% ของฐานที่ตรึง · สหรัฐ 0.75% ของ netWorth
 * ══════════════════════════════════════════════════════════════ */

const DT_ROUND_CFG_ = {
  AM: { market: 'TH', slot: '08:45', title: 'รอบเช้า · ตลาดไทย' },
  PM: { market: 'US', slot: '20:15', title: 'รอบค่ำ · ตลาดสหรัฐ' },
  thRiskPct: 2.0,
  usRiskPct: 0.75,
  thRiskCapFallback: 747,
  usRiskCapFallback: 1733
};

function dtFmt_(v) {
  const n = Math.round(Number(v) || 0);
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** P/L ของแผนเป็นบาท (US แปลงด้วย fx) · คืน null ถ้าข้อมูลไม่ครบ */
function dtPlanPnlTHB_(p, fx) {
  const sh = Number(p.SHARES) || 0;
  const en = Number(p.ENTRY) || 0;
  const ex = Number(p.EXIT) || 0;
  if (!(sh > 0) || !(en > 0) || !(ex > 0)) return null;
  const ccy = (ex - en) * sh;
  const isUS = String(p.MARKET || 'TH').toUpperCase() === 'US';
  return r2_(isUS ? ccy * (Number(fx) || 1) : ccy);
}

/**
 * สร้างข้อความ Telegram ของรอบ
 * ctx: { round, today, dateLabel, nowMs, fx, summary, plans, ages, hs,
 *        baseTH, slots:{th,us} }
 */
/** v9.7.96 (D25) — ย่อข้อความค้างส่งเหลือบรรทัดสั้น อ่านง่าย */
function compactQueueLines_(text) {
  return String(text || '').split('\n').map(function(l) {
    const m = l.match(/^• \[[^\]]+\] (\S+) (\S+) — (.*)$/);
    if (!m) return l.slice(0, 90);
    const rule = m[1], tk = m[2];
    let bod = m[3].replace(/<[^>]+>/g, '').split(' · ')[0];
    bod = bod.replace(/^[^A-Za-z0-9ก-๙]+/, '').replace(/^\\[[^\\]]+\\]\\s*/, '').replace(/^[^\\]]*\\]\\s*/, '').trim();
    if (bod.indexOf('[') === -1) { const ixb = bod.indexOf('] '); if (ixb > -1) bod = bod.slice(ixb + 2); }
    return '• ' + (tk && tk !== '-' ? tk + ' ' : '') + rule + ': ' + bod.slice(0, 64);
  }).join('\n');
}

/** v9.7.99 (D27) — hit-rate ต่อ VERDICT: ทิศทางราคาปัจจุบันเทียบ PRICE_REF (BUY ต้องขึ้น · EXIT/TRIM ต้องลง) */
function planHitRate_() {
  const rt = readRealtime_() || {};
  const pm = rt.priceMap || {};
  const rows = listDayTrade_() || [];
  const g = {};
  let used = 0;
  rows.forEach(function(p) {
    const tk = String(p.TICKER || '').toUpperCase();
    const px = Number(pm[tk]) || 0;
    const ref = Number(p.PRICE_REF) || 0;
    if (!(px > 0) || !(ref > 0)) return;
    const act = String(p.ACTION || '').toUpperCase();
    const dir = act === 'BUY' ? 1 : -1;
    const ret = (px / ref - 1) * 100;
    const aligned = ret * dir;
    const hit = aligned > 0;
    const v = String(p.VERDICT || '').toUpperCase() || '?';
    if (!g[v]) g[v] = { verdict: v, n: 0, hit: 0, sumAligned: 0 };
    g[v].n++; if (hit) g[v].hit++; g[v].sumAligned += aligned;
    used++;
  });
  const groups = Object.keys(g).map(function(k) {
    const x = g[k];
    return { verdict: x.verdict, n: x.n, hit: x.hit,
             hitRatePct: x.n ? Math.round(x.hit / x.n * 1000) / 10 : 0,
             avgAlignedPct: x.n ? Math.round(x.sumAligned / x.n * 100) / 100 : 0 };
  });
  return { asOf: nowStr_(), plansUsed: used, note: 'hit = ราคาปัจจุบันไปทางเดียวกับคำแนะนำ (BUY ขึ้น / EXIT-TRIM ลง) เทียบ PRICE_REF', groups: groups };
}

/** v9.8.0 (D28) — Outcome tracking ลงชีต PLAN_OUTCOME · วัดที่ horizon 5 และ 10 แท่งเทียน (daily close)
 *  BASE = close ของแท่งแรกที่ date >= PLAN.DATE
 *  OUTCOME = HIT ถ้าราคาไปทางเดียวกับคำแนะนำ (BUY ขึ้น · EXIT/TRIM ลง) ณ horizon */
function planOutcomeUpdate_(p) {
  p = p || {};
  const apply = isTrueRaw_(p.apply);
  const PLAN = listDayTrade_() || [];
  const cache = {};
  function barsFor(t) {
    if (cache[t] !== undefined) return cache[t];
    let b = null;
    try {
      const mk = t.indexOf('BKK:') === 0 ? 'TH' : 'US';
      const sym = (typeof yahooSymbol_ === 'function') ? yahooSymbol_(t, mk) : t;
      b = getIPOChartData_(sym);
    } catch (e) { b = null; }
    cache[t] = b; return b;
  }
  const out = [];
  PLAN.forEach(function(pl) {
    const t = String(pl.TICKER || '').toUpperCase();
    const dk = dateKey_(pl.DATE);
    if (!t || !dk) return;
    const bars = barsFor(t);
    if (!bars || !bars.length) return;
    let ib = -1;
    for (let i = 0; i < bars.length; i++) if (String(bars[i].time) >= dk) { ib = i; break; }
    if (ib < 0) return;
    const base = Number(bars[ib].close) || 0; if (!(base > 0)) return;
    const dir = String(pl.ACTION || '').toUpperCase() === 'BUY' ? 1 : -1;
    const h = function(k) {
      const j = ib + k;
      if (j >= bars.length) return { ret: '', oc: '' };
      const px = Number(bars[j].close) || 0; if (!(px > 0)) return { ret: '', oc: '' };
      const r = Math.round((px / base - 1) * 10000) / 100;
      return { ret: r, oc: (dir * r > 0 ? 'HIT' : 'MISS') };
    };
    const h5 = h(5), h10 = h(10);
    out.push([pl.PLAN_ID, t, pl.ACTION, pl.VERDICT, dk, (Number(pl.PRICE_REF) || ''),
              String(bars[ib].time), base, h5.ret, h5.oc, h10.ret, h10.oc, dateKey_(new Date()), nowStr_()]);
  });
  const head = ['PLAN_ID','TICKER','ACTION','VERDICT','PLAN_DATE','PRICE_REF','BASE_DATE','BASE_PRICE','H5_RET','H5_OUTCOME','H10_RET','H10_OUTCOME','EVAL_DATE','UPDATED_AT'];
  if (apply) {
    const ss = ss_();
    const sh = ss.getSheetByName('PLAN_OUTCOME') || ss.insertSheet('PLAN_OUTCOME');
    sh.clear();
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    if (out.length) sh.getRange(2, 1, out.length, head.length).setValues(out);
  }
  const agg = {};
  out.forEach(function(r) {
    const v = String(r[3] || '?');
    if (!agg[v]) agg[v] = { verdict: v, n: 0, h5n: 0, h5hit: 0, h10n: 0, h10hit: 0 };
    const a = agg[v]; a.n++;
    if (r[8] !== '') { a.h5n++; if (r[9] === 'HIT') a.h5hit++; }
    if (r[10] !== '') { a.h10n++; if (r[11] === 'HIT') a.h10hit++; }
  });
  const groups = Object.keys(agg).map(function(k) {
    const a = agg[k];
    return { verdict: a.verdict, n: a.n,
      h5n: a.h5n, h5hit: a.h5hit, h5rate: a.h5n ? Math.round(a.h5hit / a.h5n * 1000) / 10 : null,
      h10n: a.h10n, h10hit: a.h10hit, h10rate: a.h10n ? Math.round(a.h10hit / a.h10n * 1000) / 10 : null };
  });
  return { applied: apply, rows: out.length, groups: groups };
}

function dtDigest_(ctx) {
  ctx = ctx || {};
  const round = String(ctx.round || 'AM').toUpperCase() === 'PM' ? 'PM' : 'AM';
  const cfg   = DT_ROUND_CFG_[round];
  const market = cfg.market;
  const s     = ctx.summary || {};
  const plans = ctx.plans || [];
  const today = String(ctx.today || '');
  const nowMs = Number(ctx.nowMs) || 0;
  const nw    = Number(s.netWorthTHB || s.grandTotalTHB) || 0;

  const mktOf = function(p) {
    return String(p.MARKET || 'TH').toUpperCase() === 'US' ? 'US' : 'TH';
  };
  const pct = function(v) { return nw ? (Number(v) / nw * 100).toFixed(1) : '0.0'; };
  const pctNum = function(v) { return nw ? Math.round((Number(v) / nw * 100) * 10) / 10 : 0; };
  const dd = today.slice(8, 10) + '/' + today.slice(5, 7);

  const lines = [];
  /* v9.7.80 (D14) — แบบ B: Head · สัดส่วน · แผนวันนี้ · เตือน · Agent 1 บรรทัด */
  lines.push((round === 'AM' ? '🇹🇭 รอบเช้า' : '🇺🇸 รอบค่ำ') + ' · ' + dd);

  const cashAll = (Number(s.totalGroup1THB) || 0) + (Number(s.walletsTotalTHB) || 0);
  const alcD = ctx.alloc || allocConfig_(readRealtime_());
  lines.push('💰 เงินสด ' + pct(cashAll) + '% · ไทย ' + pct(s.thaiMarketTHB) +
             '% · US ' + pct(s.usInvestTHB) + '% (เป้า ' + alcD.cash + '/' + alcD.th + '/' + alcD.us + ')');

  const open = plans.filter(function(p) {
    if (isVoidRow_(p)) return false;
    return String(p.STATUS || 'PLANNED').toUpperCase() === 'PLANNED' && !isTrue_(p.DONE);
  });
  const mineAll = open.filter(function(p) { return mktOf(p) === market; });
  /* v9.7.96 (D25) — โฟกัสแผนวันนี้ · แผนเก่าแสดงแค่จำนวน ไม่ลิสต์ */
  const mineToday = mineAll.filter(function(p) { return dateKey_(p.DATE) === today; }).slice(0, 4);
  const mineOld = mineAll.filter(function(p) { return dateKey_(p.DATE) !== today; });

  if (mineToday.length) {
    lines.push('📋 แผนวันนี้ ' + mineToday.length + ' รายการ');
    mineToday.forEach(function(p) {
      const due = String(p.EFFECTIVE_DEADLINE || '').slice(0, 10) === today;
      lines.push('• ' + p.TICKER + ' ' + (p.ACTION || '') + ' ' +
        (p.SHARES === '' ? '-' : p.SHARES) + ' หุ้น' +
        (due ? ' · ครบกำหนดวันนี้' : (p.EFFECTIVE_DEADLINE ? ' · ภายใน ' + String(p.EFFECTIVE_DEADLINE).slice(8, 10) + '/' + String(p.EFFECTIVE_DEADLINE).slice(5, 7) : '')) +
        (p.PRICE_REF === '' || p.PRICE_REF === undefined ? '' : ' @ ' + p.PRICE_REF));
    });
  } else {
    lines.push('📋 ไม่มีแผนใหม่วันนี้');
  }
  if (mineOld.length) lines.push('📋 ค้างก่อนหน้า ' + mineOld.length + ' รายการยังไม่ปิด');

  /* เตือนเฉพาะที่ต้องแก้ */
  const stuck = plans.filter(function(p) {
    if (!isTrue_(p.DONE) || String(p.STATUS || '').toUpperCase() !== 'PLANNED' || p.SLIP_FILE) return false;
    if (mktOf(p) !== market) return false;
    const dt = new Date(p.DONE_DATE);
    return nowMs > 0 && !isNaN(dt.getTime()) && (nowMs - dt.getTime()) > 24 * 3600 * 1000;
  });
  if (stuck.length) {
    lines.push('⚠ DONE แล้วยังไม่มีสลิป: ' + stuck.slice(0, 3).map(function(p) {
      return p.TICKER + ' (' + String(dateKey_(p.DONE_DATE)).slice(8, 10) + '/' + String(dateKey_(p.DONE_DATE)).slice(5, 7) + ')';
    }).join(' · '));
  }

  /* สัดส่วนเบี่ยงเกิน tol */
  const devRows = [
    { n: 'เงินสด', dev: pctNum(cashAll) - alcD.cash },
    { n: 'ไทย', dev: pctNum(s.thaiMarketTHB) - alcD.th },
    { n: 'US', dev: pctNum(s.usInvestTHB) - alcD.us }
  ].filter(function(x) { return Math.abs(x.dev) >= alcD.tol; });
  if (devRows.length) {
    lines.push('⚠ สัดส่วนเบี่ยง: ' + devRows.map(function(x) {
      return x.n + ' ' + (x.dev > 0 ? '+' : '') + x.dev.toFixed(1);
    }).join(' · ') + ' จุด');
  }
  if (alcD.warning) lines.push('⚠ ' + alcD.warning);

  /* สรุป Agent 1 บรรทัด */
  const hs = ctx.hs || {};
  if (hs.scanned !== undefined) {
    const c = hs.counts || {};
    const p1 = Number(c.P1) || 0;
    lines.push('ℹ️ Agent ' + (p1 > 0 ? 'มี P1 ' + p1 + ' ตัว' : 'ปกติ') +
               ' · HS ' + (Number(hs.scanned) || 0) + ' ตัว · P1 ' + p1);
  }

  return lines.join('\n');
}

/** C2 — รวม digest ของ Agent เข้ากับข้อความรอบ และตัดไม่ให้เกิน limit */
function mergeAgentDigest_(base, extra, limit) {
  const b = String(base || '');
  const e = String(extra || '');
  const lim = Number(limit) > 0 ? Number(limit) : 4000;
  if (!e) return b;
  const head = '\n\n— Agent —\n';
  const room = lim - b.length - head.length;
  if (room <= 200) return b;
  return b + head + (e.length > room ? e.slice(0, room - 1) + '…' : e);
}

/**
 * v9.7.41 — previewRound {round:'AM'|'PM', send:true|false}
 * สร้างข้อความรอบแบบทดสอบ (ไม่สร้างแผน ไม่แตะคิว) · send=true จะส่งเข้า Telegram จริง
 */
function previewRound_(p) {
  p = p || {};
  const now  = new Date();
  const hh   = Number(Utilities.formatDate(now, TZ, 'HH'));
  const want = String(p.round || (hh < 12 ? 'AM' : 'PM')).toUpperCase();
  const round  = want === 'AM' ? 'AM' : 'PM';
  const market = DT_ROUND_CFG_[round].market;
  const todayKey = Utilities.formatDate(now, TZ, 'yyyy-MM-dd');

  let agent = null;
  try { agent = runAlertAgent_({ apply: false, withHs: true, send: false, market: market }); }
  catch (e) { agent = { error: String(e && e.message || e) }; }

  const plans = listDayTrade_();
  const rt    = readRealtime_();
  const s     = API_computeSummary_(rt);

  let rb = null;
  try { rb = rebalancePlan_({ apply: false, market: market, plans: plans, summary: s, realtime: rt }); }
  catch (e) { rb = { lines: [], blocked: ['Rebalance ผิดพลาด: ' + String(e && e.message || e)] }; }

  const msg = dtDigest_({
    round: round, today: todayKey,
    dateLabel: Utilities.formatDate(now, TZ, 'dd/MM/yyyy'),
    nowMs: now.getTime(),
    fx: Number(s.fxRate) || getFxRate_(),
    summary: s, plans: plans,
    hs: (agent && agent.hsScan) ? { scanned: agent.hsScanned, counts: agent.hsScan.counts || {}, items: agent.hs || [] } : {},
    baseTH: 0
  });

  /* v9.7.80 (D14) — preview ใช้รูปแบบเดียวกับข้อความจริง */
  const rbLines   = [];   /* v9.7.96 (D25) — preview ใช้รูปแบบเดียวกับ digest ใหม่ */
  const rbText = '';

  const head = '🧪 <b>ทดสอบข้อความรอบ</b> · ' + round + ' · ' + nowStr_() + '\n';
  /* v9.7.68 (D5) — preview ต้องเห็นท่อนค้างส่งเหมือนข้อความจริง (อ่านอย่างเดียว) */
  let qText = '';
  try {
    const pq = peekQueue_(market, 900);
    if (pq.text && pq.text.indexOf('R-ALLOC') > -1) {
      pq.text = pq.text.split('\n').filter(function(l) { return l.indexOf('R-ALLOC') === -1; }).join('\n');
      pq.count = pq.text ? pq.text.split('\n').length : 0;
    }
    try { if (pq.text) pq.text = compactQueueLines_(pq.text); } catch (e) {}
    if (pq.text) qText = '\n\n— ค้างส่ง (' + pq.count + ') —\n' + pq.text;
  } catch (e) {}
  const full = head + msg + rbText + qText;
  const send = isTrueRaw_(p.send);
  if (send) sendTelegram_(full, { kind: 'TEST', source: 'previewRound' });
  return { round: round, market: market, sent: !!send, chars: full.length, text: full };
}

/* ══════════════════════════════════════════════════════════════
 *  v9.7.78 (D12) — ด่านราคาเก่า
 *  ตรวจเฉพาะในรอบ dayTradeCron ของวันทำการ · เก่าเกิน 15 นาที = หยุดทั้งรอบ
 * ══════════════════════════════════════════════════════════════ */
const PRICE_MAX_AGE_MIN_ = 15;

function priceFreshness_(nowMs) {
  const p = prop_();
  const ms = Number(p.getProperty('PRICE_SYNC_MS') || 0);
  const at = p.getProperty('PRICE_SYNC_AT') || '';
  if (!(ms > 0)) {
    return { fresh: false, ageMin: null, at: at, reason: 'ยังไม่มีบันทึกเวลา sync ราคา' };
  }
  const ageMin = Math.max(0, Math.round((nowMs - ms) / 6000) / 10);
  return { fresh: ageMin <= PRICE_MAX_AGE_MIN_, ageMin: ageMin, at: at,
           reason: ageMin <= PRICE_MAX_AGE_MIN_ ? '' : ('ราคาเก่า ' + ageMin + ' นาที') };
}

function priceGateStatus_() {
  const nowMs = Date.now();
  return Object.assign(priceFreshness_(nowMs),
    { limitMin: PRICE_MAX_AGE_MIN_, now: nowStr_() });
}

function dayTradeCron() {
  const t0  = Date.now();
  const now = new Date();
  const w = Number(Utilities.formatDate(now, TZ, 'u'));
  if (w > 5) return { skipped: 'weekend' };

  const hour   = Number(Utilities.formatDate(now, TZ, 'HH'));
  const round  = hour < 12 ? 'AM' : 'PM';
  const market = DT_ROUND_CFG_[round].market;
  const todayKey = Utilities.formatDate(now, TZ, 'yyyy-MM-dd');
  if (!isTradingDay_(market, todayKey)) {
    /* C3 — สแกน HS ก่อนเช็ควันหยุด: เขียน HS_SCAN ได้ แต่ไม่สร้างแผน/ไม่ส่ง digest */
    let hs = null;
    try {
      const r = runHsScan_({ apply: true, createPlan: false });
      hs = { scanned: r.scanned || 0, counts: r.counts || {} };
    } catch (e) {
      hs = { error: String(e && e.message || e) };
    }
    return { skipped: 'holiday', round: round, market: market, date: todayKey,
             holiday: holidayName_(market, todayKey), hs: hs };
  }

  /* v9.7.78 (D12) — ด่านราคาเก่า: ตรวจก่อนสร้างแผนในรอบนี้ · เก่าเกิน 15 นาที = หยุดทั้งรอบ */
  try {
    const pf = priceFreshness_(Date.now());
    if (!pf.fresh) {
      const msg = '⛔ <b>หยุดรอบ ' + (round === 'AM' ? 'เช้า · ตลาดไทย' : 'ค่ำ · ตลาดสหรัฐ') + '</b> · ' + todayKey + '\n'
        + 'ราคาที่ใช้คำนวณเก่าเกิน ' + PRICE_MAX_AGE_MIN_ + ' นาที\n'
        + (pf.ageMin === null ? (pf.reason || 'ยังไม่มีเวลา sync ราคา') : ('อายุราคา ' + pf.ageMin + ' นาที · sync ล่าสุด ' + (pf.at || '-')))
        + '\nไม่สร้างแผนใด ๆ ในรอบนี้';
      let sent = false;
      try { sendTelegram_(msg, { kind: 'ALERT', source: 'priceGate' }); sent = true; } catch (e) {}
      sysLog_('PRICE_STALE_HALT', { round: round, market: market, ageMin: pf.ageMin, at: pf.at, sent: sent });
      return { sent: sent, halted: 'stale_price', round: round, market: market,
               ageMin: pf.ageMin, at: pf.at };
    }
  } catch (e) {}

  /* v9.7.31 — Alert Agent ก่อน เพื่อให้ HS scan ของรอบถูกใช้ใน digest เดียว
     v9.7.34 (C2) — send:false รวมข้อความ Agent เข้ากับ digest ของรอบ เป็นข้อความเดียว */
  let agent = null;
  try { agent = runAlertAgent_({ apply: true, withHs: true, send: false, market: market }); }
  catch (e) { agent = { error: String(e && e.message || e) }; }

  const plans = listDayTrade_();
  const rt    = readRealtime_();
  const s     = API_computeSummary_(rt);

  /* v9.7.36 — Rebalance 2 ทาง: สร้าง PLAN อัตโนมัติเมื่อสัดส่วนหลุดกรอบ (AM=ไทย · PM=US+RR) */
  let rb = null;
  try {
    rb = rebalancePlan_({ apply: true, market: market, plans: plans, summary: s, realtime: rt });
  } catch (e) {
    rb = { market: market, lines: [], blocked: ['Rebalance ผิดพลาด: ' + String(e && e.message || e)] };
  }

  /* v9.7.66 (D2) — มีแผนเกิดใหม่ = อ่านรายการอีกรอบ เพื่อให้ digest เห็นแผนของรอบนี้ */
  let plansForDigest = plans;
  if (rb && rb.created && rb.created.length) {
    try { plansForDigest = listDayTrade_(); } catch (e) { plansForDigest = plans; }
  }

  /* ฐานไทยที่ตรึงไว้ ถ้ามี — ใช้คิดเพดานขาดทุนไทย 2% */
  let baseTH = 0;
  try {
    const props = PropertiesService.getScriptProperties();
    const dKey  = String(props.getProperty('DT_BASE_DATE') || '');
    const vBase = Number(props.getProperty('DT_BASE_THB')) || 0;
    if (dKey === todayKey) baseTH = vBase;
  } catch (e) {}

  const hsInfo = (agent && agent.hsScan)
    ? { scanned: agent.hsScanned, counts: agent.hsScan.counts || {}, items: agent.hs || [] }
    : {};

  let msg = dtDigest_({
    round: round,
    today: todayKey,
    dateLabel: Utilities.formatDate(now, TZ, 'dd/MM/yyyy'),
    nowMs: now.getTime(),
    fx: Number(s.fxRate) || getFxRate_(),
    summary: s,
    plans: plansForDigest,
    ages: thaiHoldingAges_(),
    hs: hsInfo,
    baseTH: baseTH
  });

  /* v9.7.87 — เตือนเมื่อ WATCHLIST ไม่มีเป้าซื้อ (ไม่เงียบ) */
  if (rb && rb.blocked && rb.blocked.some(function(x) { return x.indexOf('TARGET_BUY ว่าง') > -1; })) {
    msg += '\n⚠ WATCHLIST ไม่มีเป้าซื้อ — การแนะนำซื้อหยุดอยู่ (ตรวจหน้า WATCHLIST)';
  }

  /* C2 — ต่อท้ายด้วยสรุปของ Agent แล้วส่งครั้งเดียว
     v9.7.35 — เพิ่มท่อน "ค้างส่ง" จากคิว แล้วจึงปิดสถานะเป็น SENT
     v9.7.36 — เพิ่มท่อน "แผนอัตโนมัติ" (Rebalance/RR) ก่อนคิว
     เพดานท่อนคิวหดตามความยาว digest+แผน เพื่อไม่ให้รวมแล้วเกิน 4,000 */
  /* v9.7.80 (D14) — แบบ B: แผนใหม่เป็นบรรทัด 📋 · ไม่มีท่อน "ไม่ทำ" · ไม่ต่อ digest ของ Agent */
  const rbLines = [];   /* v9.7.96 (D25) — แผนวันนี้แสดงใน digest แล้ว ไม่ต่อท้ายซ้ำ */
  const rbText = '';
  /* v9.7.89 (D20) — GATEKEEPER shadow: ประทับตราคุณภาพให้แผนที่เพิ่งสร้าง (ยังไม่บล็อก) */
  let gateText = '';
  const gateResults = [];
  try {
    /* v9.7.98 (D26) — ครอบคลุมทุกแผนที่ยังเปิดของวันนี้ (รวมแผนจาก Alert Agent เช่น EXIT SL15) */
    const gateRows = (plansForDigest || []).filter(function(x) {
      const st = String(x.STATUS || 'PLANNED').toUpperCase();
      if (st !== 'PLANNED' && st !== 'RECORDED') return false;
      if (isTrue_(x.DONE)) return false;
      if (typeof isVoidRow_ === 'function' && isVoidRow_(x)) return false;
      return dateKey_(x.DATE) === todayKey;
    });
    const gEnv = gateKeeperEnv_(rt, plansForDigest);
    gateRows.forEach(function(row) {
      const g = gateKeeper_(row, gEnv);
      gateResults.push(g);
      sysLog_('GATEKEEPER', { plan_id: row.PLAN_ID, ticker: g.ticker, action: g.action,
        verdict: g.verdict, pass: g.pass, total: g.total, fails: g.fails });
    });
  } catch (e) {}
  if (gateResults.length) {
    /* v9.7.96 (D25) — บรรทัดเดียว ไม่ใช้ ⛔ กับโหมด shadow */
    gateText = '\n🔎 ด่านคุณภาพแผนวันนี้: ' + gateResults.map(function(g) {
      const ic = g.verdict === 'PASS' ? '✅' : g.verdict === 'WARN' ? '⚠' : '✗';
      const fs = (g.fails || []).map(function(f) { return String(f).split(' ')[0]; }).join(',');
      return g.ticker + ' ' + g.action + ' ' + g.pass + '/' + g.total + ' ' + ic + (fs ? ' (' + fs + ')' : '');
    }).join(' · ');
  }

  /* v9.7.68 (D5) — คิวมาก่อน: กันงบขั้นต่ำ 600 ตัวอักษร แล้วตัด agent ก่อนถ้าที่ไม่พอ */
  /* v9.7.90 (D21) — เตือนล่วงหน้าว่าเงินในกระเป๋าสกุลที่จะซื้อไม่พอ (ต้องแลกก่อน) */
  let fundText = '';
  try {
    if (rb && rb.created && rb.created.length) {
      const newRows = rb.created.map(function(c) {
        return (plansForDigest || []).filter(function(x) { return String(x.PLAN_ID) === String(c.plan_id); })[0];
      }).filter(function(x) { return !!x; });
      const fw = walletFundsWarnings_(newRows, s.wallets, Number(s.fxRate) || getFxRate_());
      if (fw.length) {
        fundText = '\n' + fw.join('\n');
        sysLog_('WALLET_FUNDS_SHORT', { lines: fw });
      }
    }
  } catch (e) {}
  const qBudget = Math.min(TG_QUEUE_CHARS_, Math.max(600, 4000 - msg.length - rbText.length - gateText.length - fundText.length - 40));
  const q    = drainQueue_(market, qBudget);
  /* v9.7.80 — R-ALLOC ถูกย่อเป็นบรรทัด ⚠ ใน digest แล้ว จึงไม่ต้องแสดงซ้ำในคิว */
  if (q.text && q.text.indexOf('R-ALLOC') > -1) {
    q.text = q.text.split('\n').filter(function(l) { return l.indexOf('R-ALLOC') === -1; }).join('\n');
    if (!q.text) q.count = 0;
  }
  /* v9.7.96 (D25) — ย่อข้อความค้างส่งก่อนต่อท้าย */
  try { if (q.text) q.text = compactQueueLines_(q.text); } catch (e) {}
  const queueBlock = q.text ? '\n\n— ค้างส่ง (' + q.count + ') —\n' + q.text : '';
  const full = msg + rbText + gateText + fundText;   /* v9.7.80 Agent เหลือบรรทัดสรุป · v9.7.89 gate stamp */
  const finalMsg = (full + queueBlock).length > 4000
    ? (full + queueBlock).slice(0, 4000)
    : (full + queueBlock);
  sendTelegram_(finalMsg);
  if (q.ids.length) markQueueSent_(q.ids);
  sysLog_('ROUND_SENT', { round: round, market: market, chars: finalMsg.length,
                          queued: q.count, ms: Date.now() - t0 });

  return { sent: true, round: round, market: market, agent: agent,
           chars: finalMsg.length, queued: q.count, queue_expired: q.expired,
           gatekeeper: gateResults,
           rebalance: rb ? { state: rb.state, created: rb.created, lines: rb.lines, blocked: rb.blocked } : null };
}

function installDayTradeTriggers() {
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (t.getHandlerFunction() === 'dayTradeCron') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('dayTradeCron').timeBased().atHour(8).nearMinute(45).everyDays(1).inTimezone(TZ).create();
  ScriptApp.newTrigger('dayTradeCron').timeBased().atHour(20).nearMinute(15).everyDays(1).inTimezone(TZ).create();
  return { installed: 2, at: ['08:45', '20:15'] };
}

/* ══════════════════════════════════════════════════════════════
 *  S2 — VERDICT → POSITION SIZING (v9.7.27)
 *  ที่มา: POLICY/VERDICT_SIZING_2026-12-09.md
 *  sizePlan_() เป็น pure function — ไม่แตะ Spreadsheet / Properties / เวลา
 *  ผู้เรียกส่ง base ที่ตรึงแล้ว (dtBaseToday_) และค่าที่วัดมาแล้วใน tech
 *
 *  sizePlan_(verdict, price, stop, tier, base, opts) → {
 *    market, verdict, price, stopPct, base, baseTier, tier,
 *    tierCap, riskBudget, shares, value, risk,
 *    status, statuses, flags, reason, exposureUsed, slotsAfter
 *  }
 *  - verdict: 'P1'|'P2'|'P3' หรือ {code, tech, held}
 *  - price:   ราคาต่อหุ้น (บาทถ้าไทย · USD ถ้าสหรัฐ)
 *  - stop:    เปอร์เซ็นต์ตัดขาดทุน (1.5 = 1.5%)
 *  - tier:    'A'|'B'|'C'|'W'|'X' หรือ '' = ให้เดาจาก verdict
 *  - base:    มูลค่าหุ้นไทยที่ตรึงตอน 08:45 (บาท)
 *  - opts:    {market, fx, netWorthTHB, walletUsd, openPlans, exposureUsedTHB,
 *              lotUsedToday, held, tech}
 * ══════════════════════════════════════════════════════════════ */

const SIZE_CFG_ = {
  maxPlans: 3,                 /* ไม้พร้อมกันสูงสุด (POLICY §9 ข้อ 1) */
  exposurePct: 70,             /* เพดาน exposure รวมของฐานไทย */
  riskPct: { TH: 0.75, US: 0.75 },
  dailyCapPct: { TH: 2.0, US: 0.75 },
  tierPct: { A: 35, B: 20, C: 10 },
  usCapPct: 10,                /* เพดานรายตัวสหรัฐ = 10% netWorth */
  lotSize: 100,                /* 1 board lot ไทย */
  lotExemptRiskPct: 1.0,       /* ข้อยกเว้น 1 lot: risk ≤ 1% ของฐาน */
  stopMax: 20
};

const SIZE_TIER_ORDER_ = ['W', 'C', 'B', 'A'];   /* ต่ำ → สูง */

function sizeNum_(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return isNaN(n) ? null : n;
}

/** P1 → A · P2 → C (ถืออยู่) หรือ W (ยังไม่ยืนยัน) · P3 → X */
function sizeTierFromVerdict_(code, held) {
  const c = String(code || '').toUpperCase();
  if (c === 'P1') return 'A';
  if (c === 'P2') return held ? 'C' : 'W';
  if (c === 'P3') return 'X';
  return 'W';
}

/** ขั้นที่ 3 — เทคนิคปรับ Tier: รวมทุกเงื่อนไขแล้ว clamp ±1 ขั้น */
function sizeTechDelta_(tech) {
  tech = tech || {};
  const rr  = sizeNum_(tech.rr);
  const vol = sizeNum_(tech.volRatio);
  let up = 0, down = 0;
  if (rr !== null && vol !== null && rr >= 2.5 && vol >= 1.5) up++;
  if (tech.aboveVwap === true && tech.ema9AboveEma21 === true) up++;
  if ((rr !== null && rr < 2.5) || (vol !== null && vol < 1)) down++;
  if (tech.belowEma20Daily === true) down++;
  return Math.max(-1, Math.min(1, up - down));
}

function sizeShiftTier_(tier, delta) {
  const i = SIZE_TIER_ORDER_.indexOf(String(tier || '').toUpperCase());
  if (i < 0) return String(tier || '').toUpperCase();
  const j = Math.max(0, Math.min(SIZE_TIER_ORDER_.length - 1, i + delta));
  return SIZE_TIER_ORDER_[j];
}

function sizePlan_(verdict, price, stop, tier, base, opts) {
  opts = opts || {};
  const v     = (verdict && typeof verdict === 'object') ? verdict : { code: verdict };
  const tech  = v.tech || opts.tech || {};
  const code  = String(v.code || v.verdict || '').toUpperCase();
  const market = String(opts.market || 'TH').toUpperCase();
  const px      = sizeNum_(price);
  const stopPct = sizeNum_(stop);
  const baseTHB = sizeNum_(base);

  const out = {
    market: market, verdict: code, price: px, stopPct: stopPct, base: baseTHB,
    baseTier: '', tier: '', tierCap: 0, riskBudget: 0,
    shares: 0, value: 0, risk: 0, status: 'BLOCKED',
    statuses: [], flags: [], reason: '', exposureUsed: 0, slotsAfter: 0
  };
  const block_ = function(why) { out.status = 'BLOCKED'; out.reason = why; return out; };

  /* ขั้นที่ 2 — Tier เริ่มต้น · P3/X = ห้ามเปิดใหม่ */
  if (code === 'P3' || String(tier || '').toUpperCase() === 'X') return block_('HS-P3 ห้ามเปิดใหม่');
  const explicit = String(tier || '').toUpperCase();
  out.baseTier = ['A', 'B', 'C', 'W', 'X'].indexOf(explicit) >= 0
    ? explicit
    : sizeTierFromVerdict_(code, v.held === true || opts.held === true);

  /* ขั้นที่ 3 — ปรับด้วยเทคนิค */
  const dTier = sizeTechDelta_(tech);
  out.tier = sizeShiftTier_(out.baseTier, dTier);
  if (dTier) out.flags.push(dTier > 0 ? 'TIER_UP' : 'TIER_DOWN');
  if (out.tier === 'W' || out.tier === 'X') return block_('Tier ' + out.tier + ' ไม่มีสิทธิ์เปิดไม้ใหม่');

  /* ขั้นที่ 5–6 — เพดาน Tier + risk budget */
  if (!(baseTHB > 0)) return block_('base ไม่พร้อม (ต้องตรึงต้นวันก่อน)');
  if (!(px > 0)) return block_('price ไม่พร้อม');
  if (!(stopPct > 0) || stopPct > SIZE_CFG_.stopMax) return block_('stop% ผิดช่วง');

  let shares = 0, value = 0;

  if (market === 'US') {
    const nw        = sizeNum_(opts.netWorthTHB);
    const fx        = sizeNum_(opts.fx);
    const walletUsd = sizeNum_(opts.walletUsd);
    if (!(nw > 0)) return block_('netWorth ไม่พร้อม');
    if (!(fx > 0)) return block_('fx ไม่พร้อม');
    if (!(walletUsd > 0)) return block_('กระเป๋า sell_usd ว่าง — ห้ามเปิด BUY');
    const capTHB  = Math.min(Math.round(nw * SIZE_CFG_.usCapPct / 100), walletUsd * fx);
    const budget  = Math.round(nw * SIZE_CFG_.riskPct.US / 100);
    const pxTHB   = px * fx;
    const raw     = budget / (stopPct / 100);
    const capVal  = Math.min(capTHB, raw);
    out.tierCap    = r2_(capTHB);
    out.riskBudget = r2_(budget);
    shares = pxTHB > 0 ? Math.floor((capVal / pxTHB) * 10000) / 10000 : 0;
    if (!(shares > 0)) return block_('งบไม่พอแม้แต่เศษหุ้น');
    value = r2_(shares * pxTHB);
  } else {
    const tierCap = Math.floor(baseTHB * SIZE_CFG_.tierPct[out.tier] / 100);
    const budget  = Math.round(baseTHB * SIZE_CFG_.riskPct.TH / 100);
    out.tierCap    = tierCap;
    out.riskBudget = budget;
    const raw     = budget / (stopPct / 100);
    const cap     = Math.min(raw, tierCap);
    const lotCost = px * SIZE_CFG_.lotSize;
    shares = lotCost > 0 ? Math.floor(cap / lotCost) * SIZE_CFG_.lotSize : 0;

    /* ขั้นที่ 4 — ข้อยกเว้น 1 board lot (ใช้ได้วันละครั้ง) */
    if (!(shares > 0)) {
      const exemptRisk = lotCost * stopPct / 100;
      const limit      = baseTHB * SIZE_CFG_.lotExemptRiskPct / 100;
      if (exemptRisk > limit) {
        return block_('1 lot แพงเกินข้อยกเว้น (risk ' + r2_(exemptRisk) + ' > ' + r2_(limit) + ')');
      }
      if (opts.lotUsedToday === true) return block_('ข้อยกเว้น 1 lot ถูกใช้ไปแล้ววันนี้');
      shares = SIZE_CFG_.lotSize;
      out.flags.push('LOT_EXEMPT');
      out.reason = 'ข้อยกเว้น 1 lot · risk ' + r2_(exemptRisk) + ' ≤ ' + r2_(limit);
    }
    value = r2_(shares * px);
    if (value > tierCap + 0.5) out.flags.push('OVER_TIER');
  }

  out.shares = market === 'US' ? r4_(shares) : shares;
  out.value  = r2_(value);
  out.risk   = Math.round(out.value * stopPct / 100);

  /* ขั้นที่ 8 — ตรวจพอร์ต: โควตาไม้ · exposure */
  const open = Array.isArray(opts.openPlans) ? opts.openPlans : [];
  const usedGiven = sizeNum_(opts.exposureUsedTHB);
  const used = usedGiven !== null
    ? usedGiven
    : open.reduce(function(a, p) { return a + (sizeNum_(p && (p.valueTHB || p.value)) || 0); }, 0);
  out.exposureUsed = r2_(used);
  out.slotsAfter   = open.length + 1;

  const st = [];
  if (out.flags.indexOf('LOT_EXEMPT') >= 0) st.push('WARN_LOT');
  if (out.slotsAfter >= SIZE_CFG_.maxPlans) st.push('WARN_COUNT');
  if (used + out.value > baseTHB * SIZE_CFG_.exposurePct / 100 + 0.5) st.push('WARN_EXPOSURE');
  if (out.flags.indexOf('OVER_TIER') >= 0) st.push('WARN_TIER');
  out.statuses = st;
  out.status   = st.length ? st[0] : 'OK';
  return out;
}

/** ฐานไทยตรึงวันละครั้ง — store เป็น abstraction เพื่อทดสอบได้ (ของจริง = Properties) */
function dtBaseResolve_(store, todayKey, computeFn) {
  const kDate = 'DT_BASE_DATE', kVal = 'DT_BASE_THB';
  const savedDate = store && store.get ? String(store.get(kDate) || '') : '';
  const savedVal  = store && store.get ? Number(store.get(kVal)) : NaN;
  const key = String(todayKey || '');
  if (savedDate === key && savedVal > 0) {
    return { base: r2_(savedVal), frozen: true, date: savedDate };
  }
  const v = Number(computeFn ? computeFn() : 0);
  if (!(v > 0)) return { base: 0, frozen: false, date: key, error: 'base ไม่พร้อม' };
  if (store && store.set) {
    store.set(kDate, key);
    store.set(kVal, String(r2_(v)));
  }
  return { base: r2_(v), frozen: false, date: key };
}

/** ของจริงใน Apps Script — ล็อกค่าฐานไทยของวันนี้ */
function dtBaseToday_() {
  const props = PropertiesService.getScriptProperties();
  const store = {
    get: function(k) { return props.getProperty(k); },
    set: function(k, val) { props.setProperty(k, String(val)); }
  };
  return dtBaseResolve_(store, Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), function() {
    const s = API_computeSummary_(readRealtime_()) || {};
    return Number(s.thaiMarketTHB) || 0;
  });
}

/* ══════════════════════════════════════════════════════════════
 *  S3 — SIZING ADVISORY (v9.7.28)
 *  ให้ Alert Agent เห็นขนาดไม้ที่ควรเป็น โดยยังไม่เขียนแผน
 *  ครบ 3 รอบ (SIZE_ADV_RUNS) → ready = true แล้ว S4 จึงเปิดเขียนจริง
 *  ห้ามเรียก agentPlan_ / addDayTrade_ ในบล็อกนี้ (เกต: ไม่มีแผนผี)
 * ══════════════════════════════════════════════════════════════ */

const SIZE_ADV_LIMIT_ = 3;

/** นับรอบ advisory — apply=true เท่านั้นที่ขยับตัวนับ */
function sizeAdvBump_(store, apply, limit) {
  const lim  = Number(limit) > 0 ? Number(limit) : SIZE_ADV_LIMIT_;
  const prev = Number(store && store.get ? store.get('SIZE_ADV_RUNS') : 0) || 0;
  const runs = apply ? prev + 1 : prev;
  if (apply && store && store.set) store.set('SIZE_ADV_RUNS', String(runs));
  return { runs: runs, limit: lim, ready: runs >= lim };
}

/** ที่เก็บตัวนับจริง (Script Properties) */
function sizeAdvStore_() {
  const props = PropertiesService.getScriptProperties();
  return {
    get: function(k) { return props.getProperty(k); },
    set: function(k, val) { props.setProperty(k, String(val)); }
  };
}

/**
 * คำนวณขนาดไม้แบบ advisory — pure ตามข้อมูลที่ส่งเข้ามา
 * ไม่แตะชีต · ไม่สร้างแผน · คืนเฉพาะตัวเลขให้ digest และ API ตอบกลับ
 */
function sizeAdvisoryBuild_(items, ctx) {
  ctx = ctx || {};
  const out = [];
  (items || []).forEach(function(h) {
    const tk = String((h && h.ticker) || '').toUpperCase().trim();
    if (!tk) return;
    const market  = String(h.market || 'TH').toUpperCase() === 'US' ? 'US' : 'TH';
    const stopPct = market === 'US'
      ? (Number(ctx.usStopPct) > 0 ? Number(ctx.usStopPct) : 4)
      : (Number(ctx.thStopPct) > 0 ? Number(ctx.thStopPct) : 1.5);
    const r = sizePlan_('P1', Number(h.price) || 0, stopPct, '', ctx.base, {
      market: market,
      fx: ctx.fx,
      netWorthTHB: ctx.netWorthTHB,
      walletUsd: ctx.walletUsd,
      openPlans: ctx.openPlans || [],
      lotUsedToday: ctx.lotUsedToday === true,
      held: (Number(h.shares) || 0) > 0
    });
    out.push({
      ticker: tk, market: market, price: r.price, stopPct: stopPct,
      tier: r.tier, shares: r.shares, value: r.value, risk: r.risk,
      status: r.status, reason: r.reason
    });
  });
  return out;
}

/* ══════════════════════════════════════════════════════════════
 *  S4 — PLAN WRITER (v9.7.29)
 *  แปลงผล sizing เป็นฟิลด์ของ DAY_TRADE · ตัวเลขต้องตรงกับ S3 ทุกช่อง
 * ══════════════════════════════════════════════════════════════ */
function sizePlanRow_(r) {
  r = r || {};
  const value = Number(r.value) || 0;
  const tier  = String(r.tier || '').toUpperCase();
  const status = String(r.status || '').toUpperCase();
  const risk  = Number(r.risk) || 0;
  const stopPct = Number(r.stopPct) || 0;
  return {
    shares:    Number(r.shares) || 0,
    priceRef:  Number(r.price) || 0,
    amountTHB: value,
    stopPct:   stopPct,
    tier:      tier,
    riskTHB:   risk,
    sizeStatus: status,
    extra: { amountTHB: value, stop: stopPct, tier: tier, riskTHB: risk, sizeStatus: status }
  };
}

function ensureReviewColumns_(name) {
  const targets = { TRADES: 1, THAI_TRADES: 1, CASHFLOW: 1 };
  if (!targets[name]) return;
  const sh = ss_().getSheetByName(name);
  if (!sh || sh.getLastColumn() < 1) return;
  const lastCol = sh.getLastColumn();
  const head = sh.getRange(1, 1, 1, lastCol).getValues()[0]
                 .map(function(h) { return String(h).trim(); });
  if (head.indexOf('reviewStatus') > -1) return;
  sh.getRange(1, lastCol + 1).setValue('reviewStatus');
  sh.getRange(1, lastCol + 1)
    .setFontWeight('bold').setBackground('#1A1F26').setFontColor('#E6EDF3');
}

function ensureFeeColumns_(name) {
  const extra = (name === 'TRADES')
    ? ['isFreeTrade','feeRule']
    : ['setFee','tsdFee','regulatoryFee','isFreeTrade','feeRule'];
  const sh = ss_().getSheetByName(name);
  if (!sh || sh.getLastColumn() < 1) return;
  const lastCol = sh.getLastColumn();
  const head = sh.getRange(1, 1, 1, lastCol).getValues()[0]
                 .map(function(h) { return String(h).trim(); });
  const missing = extra.filter(function(k) { return head.indexOf(k) === -1; });
  if (!missing.length) return;
  sh.getRange(1, lastCol + 1, 1, missing.length).setValues([missing]);
  sh.getRange(1, lastCol + 1, 1, missing.length)
    .setFontWeight('bold').setBackground('#1A1F26').setFontColor('#E6EDF3');
}

/** เติมค่าเริ่มต้นค่าธรรมเนียม Dime ลง CONFIG (ไม่ทับค่าที่มีอยู่แล้ว) */
function seedFeeSettingsV952_() {
  const rows = [
    ['usCommissionRate',     0.0015,  'ค่าคอมหุ้น US',              'US Commission',        '0.15% เมื่อราคา ≥ $6.67'],
    ['usSmallPriceThreshold', 6.67,   'เกณฑ์ราคาหุ้นเล็ก (US)',      'US Small Price Gate',  'ต่ำกว่านี้คิดต่อหุ้น'],
    ['usPerShareFee',        0.01,    'ค่าคอมต่อหุ้น (US หุ้นเล็ก)',  'US Per-share Fee',     '$0.01/หุ้น'],
    ['thCommissionRate',     0.0015,  'ค่าคอมหุ้นไทย',              'TH Commission',        '0.15% ไม่มีขั้นต่ำ'],
    ['setTradingFeeRate',    0.00005, 'ค่าธรรมเนียมตลาด (SET)',      'SET Trading Fee',      '0.005%'],
    ['tsdClearingFeeRate',   0.00001, 'ค่าธรรมเนียมชำระราคา (TSD)', 'TSD Clearing Fee',     '0.001%'],
    ['regulatoryFeeRate',    0.00001, 'ค่าธรรมเนียมกำกับดูแล',       'Regulatory Fee',       '0.001%'],
    ['vatRate',              0.07,    'ภาษีมูลค่าเพิ่ม',            'VAT',                  '7% ของค่าคอม+ค่าธรรมเนียม'],
    ['secFeeRate',           0,       'ค่า SEC (US ขา sell)',       'SEC Fee',              'Dime ไม่คิด → 0'],
    ['tafFeePerShare',       0,       'ค่า TAF (US ขา sell)',       'TAF Fee',              'Dime ไม่คิด → 0'],
    ['tafFeeMin',            0,       'ค่า TAF ขั้นต่ำ',            'TAF Minimum',          'Dime ไม่คิด → 0'],
    ['freeTradePerMonth',    1,       'จำนวนไม้เทรดฟรีต่อเดือน',     'Free Trades / Month',  '0 = ปิดสิทธิ์'],
    ['freeTradePicks',       '',      'id ไม้ที่ได้เทรดฟรีจริง',      'Free Trade Picks',     'คั่นด้วยจุลภาค เช่น T-260909152645-864'],
    ['freebieMaxUSD',        0,       'เพดานยกเว้นฟรี (USD)',       'Freebie Cap USD',      '0 = ไม่จำกัด (บัญชีเสริมตั้ง 180)'],
    ['freebieMaxTHB',        0,       'เพดานยกเว้นฟรี (THB)',       'Freebie Cap THB',      '0 = ไม่จำกัด (บัญชีเสริมตั้ง 5000)'],
    ['freebieStart',         '',      'วันเริ่มแคมเปญฟรี',          'Freebie Start',        'YYYY-MM-DD เว้นว่าง = ไม่จำกัด'],
    ['freebieEnd',           '',      'วันสิ้นสุดแคมเปญฟรี',        'Freebie End',          'YYYY-MM-DD เว้นว่าง = ไม่จำกัด'],
    ['clubLevel',            0,       'ระดับสมาชิก Dime! Club',      'Dime Club Level',      '0 = ยังไม่เป็นสมาชิก · 1-3 ตามระดับ'],
    ['clubFreeBuyDates',     '',      'วันที่ฟรีค่าคอมขาซื้อ',        'Free Buy Dates',       'ระดับ 1: ใส่ 2026-12-15,2026-12-25 (Mid-Month/Payday)'],
    ['clubBuyUSRate',        '',      'ค่าคอมซื้อ US ระดับ Club',    'Club Buy Rate US',     'ระดับ 2 = 0.001 · ระดับ 3 = 0.0005 · ว่าง = 0.15%'],
    ['clubBuyTHRate',        '',      'ค่าคอมซื้อ TH ระดับ Club',    'Club Buy Rate TH',     'ระดับ 2 = 0.001 · ระดับ 3 = 0.0002 · ว่าง = 0.15%']
  ];

  const res = seedConfigRows_(rows);
  const msg = 'เพิ่มค่าใหม่ ' + res.added + ' รายการ · มีอยู่แล้ว ' + res.existed + ' รายการ';
  Logger.log(msg);
  return msg;
}

/** เวลาที่สำรองข้อมูลล่าสุด (ใช้เป็นเงื่อนไขบังคับก่อนเขียนย้อนหลัง) */
function feeBackupAt_() {
  const v = PropertiesService.getScriptProperties().getProperty('FEE_BACKUP_AT');
  return Number(v) || 0;
}

/** สำรองแท็บเทรดก่อนแก้ย้อนหลัง (สร้างชีตใหม่ชื่อ BAK_...) */
function backupTradeSheets_() {
  const ssc   = ss_();
  const stamp = Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmmss');
  const made  = [];
  ['TRADES', 'THAI_TRADES'].forEach(function(name) {
    const src = ssc.getSheetByName(name);
    if (!src) return;
    const cp = src.copyTo(ssc);
    cp.setName('BAK_' + name + '_' + stamp);
    made.push(cp.getName());
  });
  if (!made.length) throw new Error('ไม่พบแท็บ TRADES / THAI_TRADES — ยังไม่ได้สำรอง');
  PropertiesService.getScriptProperties().setProperty('FEE_BACKUP_AT', String(Date.now()));
  const msg = 'สำรองแล้ว: ' + made.join(', ');
  Logger.log(msg);
  return msg;
}

/** คำนวณค่าธรรมเนียมใหม่ทั้งตาราง — dryRun = true คือดูผลก่อน ไม่เขียนชีต */
/**
 * v9.7.60 (P1) — เกณฑ์คลาดเคลื่อนค่าธรรมเนียม
 * หลัก: สลิปคือความจริงสูงสุด · engine คำนวณเพื่อเทียบเท่านั้น ไม่เขียนทับ
 */
function feeTolerance_() {
  const s = getSettings_() || {};
  const num = function(k, d) {
    const n = Number(s[k]);
    return (s[k] === undefined || s[k] === null || String(s[k]).trim() === '' || isNaN(n)) ? d : n;
  };
  return { us: num('feeTolUSD', 0.02), th: num('feeTolTHB', 0.10) };
}

/**
 * v9.7.60 (P1) — ตรวจค่าธรรมเนียมแบบอ่านอย่างเดียว (ไม่แก้ชีต)
 * flag: OK | OVER (ต่างเกินเกณฑ์) | MISSING (แถวยังไม่มีค่า ให้ engine เติมได้)
 */
function feeAudit_(p) {
  const o = p || {};
  const tol = feeTolerance_();
  const limit = Math.max(1, Math.min(Number(o.limit) || 200, 1000));
  const out = [];
  const blank = function(v) { return v === '' || v === null || v === undefined; };
  const sum = {
    us: { rows: 0, ok: 0, over: 0, missing: 0, maxDiff: 0 },
    th: { rows: 0, ok: 0, over: 0, missing: 0, maxDiff: 0 }
  };

  ['TRADES', 'THAI_TRADES'].forEach(function(name) {
    const isTH = name === 'THAI_TRADES';
    const sh = ss_().getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return;
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
                   .map(function(h) { return String(h).trim(); });
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getValues();
    rows.forEach(function(row) {
      const rec = {};
      head.forEach(function(h, i) { rec[h] = row[i]; });
      if (!rec.id || !rec.side) return;
      const t = { id: String(rec.id), date: dateKey_(rec.date), side: String(rec.side || '').toUpperCase(),
                  shares: Number(rec.shares) || 0, price: Number(rec.price) || 0 };
      let eng = null;
      try { eng = isTH ? calcThaiFee_(t) : calcFee_(t); } catch (e) { return; }
      const slipTotal = Number(rec.totalFee);
      const engTotal  = Number(eng.totalFee) || 0;
      const slot = isTH ? sum.th : sum.us;
      slot.rows++;
      let flag;
      if (blank(rec.totalFee) || isNaN(slipTotal)) flag = 'MISSING';
      else if (Math.abs(engTotal - slipTotal) > (isTH ? tol.th : tol.us)) flag = 'OVER';
      else flag = 'OK';
      const diff = r2_(engTotal - (isNaN(slipTotal) ? 0 : slipTotal));
      if (flag === 'OK') slot.ok++;
      else if (flag === 'OVER') slot.over++;
      else slot.missing++;
      if (Math.abs(diff) > slot.maxDiff) slot.maxDiff = Math.abs(diff);
      out.push({
        sheet: name, id: t.id, date: t.date, side: t.side, ticker: String(rec.ticker || ''),
        flag: flag, diff: diff,
        slip: { commission: Number(rec.commission) || 0, vat: Number(rec.vat) || 0,
                secFee: Number(rec.secFee) || 0, tafFee: Number(rec.tafFee) || 0,
                totalFee: isNaN(slipTotal) ? null : slipTotal },
        engine: { commission: eng.commission, vat: eng.vat, secFee: eng.secFee,
                  tafFee: eng.tafFee, totalFee: engTotal, isFreeTrade: !!eng.isFreeTrade }
      });
    });
  });

  out.sort(function(a, b) { return Math.abs(b.diff) - Math.abs(a.diff); });
  return { ok: true, mode: 'READ-ONLY (ไม่เขียนทับค่าสลิป)', tolerance: tol,
           summary: sum, count: out.length, overCount: sum.us.over + sum.th.over,
           items: out.slice(0, limit) };
}

function recalcAllFees_(dryRun) {
  const apply = (dryRun === false);

  /* บังคับสำรองข้อมูลก่อนเขียนทับ — กันพลาดลบประวัติ */
  if (apply) {
    const at    = feeBackupAt_();
    const ageHr = at ? (Date.now() - at) / 3600000 : Infinity;
    if (!(ageHr >= 0 && ageHr <= 24)) {
      throw new Error('ยังไม่ได้สำรองข้อมูล — กรุณารัน backupTradeSheets_() ก่อน (ต้องสำรองภายใน 24 ชม.)');
    }
  }

  ensureFeeColumns_('TRADES');
  ensureFeeColumns_('THAI_TRADES');

  const rules = feeRules_();
  const ssc   = ss_();
  const tasks = [];

  ['TRADES', 'THAI_TRADES'].forEach(function(name) {
    const sh = ssc.getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return;
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0]
                   .map(function(h) { return String(h).trim(); });
    tasks.push({
      sheet: name,
      head:  head,
      rows:  sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getValues()
    });
  });

  /* เรียงตามเวลาจริง เพื่อแจกสิทธิ์เทรดฟรีไม้แรกของเดือนได้ถูกต้อง */
  const flat = [];
  tasks.forEach(function(t) {
    const iDate = t.head.indexOf('date'), iSide = t.head.indexOf('side'), iId = t.head.indexOf('id');
    t.rows.forEach(function(row, ri) {
      const side = String(row[iSide] || '').toUpperCase().trim();
      if (side === 'W-BUY' || side === 'W-SELL') return;
      const d       = row[iDate];
      const dateStr = (d instanceof Date)
        ? Utilities.formatDate(d, TZ, 'yyyy-MM-dd')
        : String(d || '').trim().slice(0, 10);
      flat.push({ sheet: t.sheet, task: t, rowIndex: ri, side: side,
                  date: dateStr, id: String(row[iId] || '') });
    });
  });
  flat.sort(function(a, b) {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    if (a.sheet !== b.sheet) return a.sheet < b.sheet ? -1 : 1;
    return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0);
  });

  const usedMonth = {};
  const summary   = { TRADES: { rows: 0, feeOld: 0, feeNew: 0, free: 0 },
                      THAI_TRADES: { rows: 0, feeOld: 0, feeNew: 0, free: 0 } };
  const samples   = [];

  /* รอบที่ 0: เก็บหลักฐานไม้ฟรีจากข้อมูลเดิม (แถวที่ค่าธรรมเนียมเป็น 0 อยู่แล้ว
     เช่น ไม้ที่ Dime ยกเว้นค่าคอมจริง) เพื่อไม่ให้การคำนวณใหม่ไปย้ายสิทธิ์ฟรีไปไม้ที่ไม่ใช่ */
  const presetFree  = {};
  const presetMonth = {};
  const pickSet     = {};
  const pickMonth   = {};
  const picks       = rules.freeTradePicks || [];

  flat.forEach(function(item) {
    const t   = item.task;
    const row = t.rows[item.rowIndex];
    const i   = function(k) { return t.head.indexOf(k); };
    const oldFee = Number(row[i('totalFee')]) || 0;
    const gross  = (Number(row[i('shares')]) || 0) * (Number(row[i('price')]) || 0);
    const isUS = (item.sheet !== 'THAI_TRADES');
    const isSellSide = (item.side === 'SELL' || item.side === 'W-SELL');
    if (oldFee === 0 && gross > 0 && !(isUS && isSellSide)) {
      presetFree[item.sheet + '|' + item.rowIndex] = true;
      const mk0 = monthKeyOf_(item.date);
      presetMonth[mk0] = (presetMonth[mk0] || 0) + 1;
    }
    /* ไม้ที่ผู้ใช้ระบุเองใน CONFIG freeTradePicks */
    if (picks.indexOf(String(item.id)) > -1) {
      pickSet[item.sheet + '|' + item.rowIndex] = true;
      const mk1 = monthKeyOf_(item.date);
      pickMonth[mk1] = (pickMonth[mk1] || 0) + 1;
    }
  });

  flat.forEach(function(item) {
    const t   = item.task;
    const row = t.rows[item.rowIndex];
    const i = function(k) { return t.head.indexOf(k); };
    const oldFee = Number(row[i('totalFee')]) || 0;

    const mk       = monthKeyOf_(item.date);
    const isPreset = !!presetFree[item.sheet + '|' + item.rowIndex];
    const isPick   = !!pickSet[item.sheet + '|' + item.rowIndex];
    const isUS2   = (item.sheet !== 'THAI_TRADES');
    const isSell2 = (item.side === 'SELL' || item.side === 'W-SELL');
    const free    = (!(isUS2 && isSell2)) && (isPick || isPreset || ((rules.freePerMonth > 0)
                   && isWithinFreebieWindow_(item.date, rules)
                   && (presetMonth[mk] || 0) === 0
                   && (pickMonth[mk] || 0) === 0
                   && (usedMonth[mk] || 0) < rules.freePerMonth));

    const base = { shares: Number(row[i('shares')]) || 0,
                   price:  Number(row[i('price')])  || 0,
                   side:   item.side, date: item.date };
    const f = (item.sheet === 'THAI_TRADES')
      ? calcThaiFeeCore_(base, free, rules, isPick)
      : calcFeeCore_(Object.assign(base, { fxRate: Number(row[i('fxRate')]) || 0 }), free, rules, isPick);

    if (f.freeSlotUsed) usedMonth[mk] = (usedMonth[mk] || 0) + 1;

    const s = summary[item.sheet];
    s.rows++; s.feeOld += oldFee; s.feeNew += f.totalFee;
    if (f.isFreeTrade) s.free++;

    const next = row.slice();
    const put = function(k, v) { const idx = t.head.indexOf(k); if (idx > -1) next[idx] = v; };

    if (item.sheet === 'THAI_TRADES') {
      put('commission', f.commission);
      put('clearingFee', f.clearingFee);
      put('setFee', f.setFee);
      put('tsdFee', f.tsdFee);
      put('regulatoryFee', f.regFee);
      put('vat', f.vat);
      put('totalFee', f.totalFee);
      put('netTHB', f.netTHB);
    } else {
      put('commission', f.commission);
      put('vat', f.vat);
      put('secFee', f.secFee);
      put('tafFee', f.tafFee);
      put('totalFee', f.totalFee);
      put('netUSD', f.netUSD);
      put('fxRate', f.fxRate);
      /* แถวเก่าที่ไม่มี fxRate ให้คง netTHB เดิมไว้ ไม่คำนวณทับ */
      if (Number(row[i('fxRate')]) > 0) put('netTHB', f.netTHB);
    }
    put('isFreeTrade', f.isFreeTrade ? 'TRUE' : 'FALSE');
    put('feeRule', f.feeRule);

    t.rows[item.rowIndex] = next;

    if (samples.length < 15 && Math.abs(oldFee - f.totalFee) >= 0.01) {
      samples.push({ sheet: item.sheet, id: item.id, date: item.date, side: item.side,
                     feeOld: oldFee, feeNew: f.totalFee, rule: f.feeRule });
    }
  });

  const report = {
    mode:        apply ? 'APPLIED' : 'DRY-RUN (ยังไม่เขียนชีต)',
    totalFeeOld: r2_(summary.TRADES.feeOld + summary.THAI_TRADES.feeOld),
    totalFeeNew: r2_(summary.TRADES.feeNew + summary.THAI_TRADES.feeNew),
    TRADES:      summary.TRADES,
    THAI_TRADES: summary.THAI_TRADES,
    rates:       { usBuy: rules.usBuyRate, usSell: rules.usSellRate,
                   thBuy: rules.thBuyRate, thSell: rules.thSellRate,
                   clubLevel: rules.clubLevel, freeBuyDates: rules.freeBuyDates.length,
                   freePerMonth: rules.freePerMonth,
                   freebieMaxUSD: rules.freebieMaxUSD, freebieMaxTHB: rules.freebieMaxTHB },
    backupAt:    apply ? Utilities.formatDate(new Date(feeBackupAt_()), TZ, 'yyyy-MM-dd HH:mm:ss') : '',
    preservedFree: Object.keys(presetFree).length,
    picksApplied:  Object.keys(pickSet).length,
    picksMissing:  picks.filter(function(id) {
                     return !flat.some(function(it) { return String(it.id) === String(id); });
                   }),
    samples:     samples
  };

  if (apply) {
    tasks.forEach(function(t) {
      ssc.getSheetByName(t.sheet).getRange(2, 1, t.rows.length, t.head.length).setValues(t.rows);
    });
  }

  Logger.log(JSON.stringify(report));
  return report;
}

/* ══════════════════════════════════════════════════════════════
 *  ตัวช่วยสำหรับรันจากหน้า Editor — Apps Script UI ส่ง argument ไม่ได้
 *  ใช้ 2 ฟังก์ชันนี้แทน แล้วอ่านผลในแท็บ FEE_CHECK
 * ══════════════════════════════════════════════════════════════ */

/** ดูผลก่อนแก้ (ไม่เขียนชีตเทรด) แล้วเขียนสรุปลงแท็บ FEE_CHECK */
function previewFeeRecalc() {
  return feeReportToSheet_(recalcAllFees_(true));
}

/** เขียนค่าธรรมเนียมใหม่จริง — ต้องรัน backupTradeSheets() ก่อน */
function applyFeeRecalc() {
  return feeReportToSheet_(recalcAllFees_(false));
}

/* ── ชื่อสำหรับเลือกใน dropdown ของ Editor (ห้ามลงท้ายด้วย _) ── */

/** สำรองแท็บ TRADES / THAI_TRADES ก่อนแก้ข้อมูล */
function backupTradeSheets() {
  return backupTradeSheets_();
}

/** เติมค่าเริ่มต้นค่าธรรมเนียม Dime ลงแท็บ CONFIG */
function seedFeeSettings() {
  return seedFeeSettingsV952_();
}

/** แปลง report ของ recalcAllFees_ เป็นตารางในแท็บ FEE_CHECK */
function feeReportToSheet_(report) {
  const ssc = ss_();
  let sh = ssc.getSheetByName('FEE_CHECK');
  if (!sh) sh = ssc.insertSheet('FEE_CHECK');

  const rows = [['หัวข้อ', 'ค่า']];
  rows.push(['mode',            report.mode]);
  rows.push(['totalFeeOld',     report.totalFeeOld]);
  rows.push(['totalFeeNew',     report.totalFeeNew]);
  rows.push(['ผลต่าง',           r2_((report.totalFeeNew || 0) - (report.totalFeeOld || 0))]);
  rows.push(['preservedFree',   report.preservedFree]);
  rows.push(['picksApplied',    report.picksApplied === undefined ? '' : report.picksApplied]);
  rows.push(['picksMissing',    (report.picksMissing && report.picksMissing.length)
                                  ? report.picksMissing.join(', ') : '(ไม่มี)']);
  rows.push(['backupAt',        report.backupAt || '(dry-run ไม่ต้องใช้)']);

  ['TRADES', 'THAI_TRADES'].forEach(function(k) {
    const s = report[k] || {};
    ['rows', 'feeOld', 'feeNew', 'free'].forEach(function(f) {
      rows.push([k + '.' + f, r2_(s[f] || 0)]);
    });
  });

  Object.keys(report.rates || {}).forEach(function(k) {
    const v = report.rates[k];
    rows.push(['rates.' + k, Array.isArray(v) ? v.join(' / ') : v]);
  });

  (report.samples || []).forEach(function(s, i) {
    rows.push(['sample ' + (i + 1),
      s.sheet + ' · ' + s.id + ' · ' + s.date + ' · ' + s.side +
      ' · fee ' + s.feeOld + ' -> ' + s.feeNew + ' (' + s.rule + ')']);
  });

  sh.clear();
  sh.getRange(1, 1, rows.length, 2).setValues(rows);
  sh.getRange(1, 1, 1, 2).setFontWeight('bold')
    .setBackground('#1A1F26').setFontColor('#E6EDF3');
  sh.setColumnWidth(1, 220);
  sh.setColumnWidth(2, 520);
  sh.setFrozenRows(1);

  const msg = 'เขียนผลลงแท็บ FEE_CHECK แล้ว — mode: ' + report.mode;
  Logger.log(msg);
  return msg;
}