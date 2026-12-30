# Release Note — PORTFOLIO_DB v9.8.6 (D32 เปิด IPO BUY อัตโนมัติผ่านด่านคุณภาพ)

- วันที่: 2026-12-30 · ต่อจาก 9.8.5 · ตามที่พี่อูสั่ง: เปิดได้ถ้าผ่านขั้นตอนคัดกรองคุณภาพ (ไม่ปล่อยปิดค้างจนลืม)
- เปลี่ยน `IPO_AUTO_BUY_ENABLED_ = false` → `true`
- ไม่ได้เปิดแบบไม่มีด่าน: แผน IPO BUY เกิดได้เฉพาะเมื่อ
  1) ipoPick: `gateKeeper_` verdict = PASS ทุกข้อ: G1 ราคาสด · G2 MOAT ≥3 · G3 signals tech มีและไม่ขึ้น SELL · G4 ราคา ≤ TARGET_BUY (ถ้ามีเป้า) · G5 ≥52W low (ถ้ามี) · G6 ไม่มีแผนขัดแย้ง · G7 fundamentals ไม่ขึ้น RISK
  2) agentPlan_ → `lossGuardCheck_` (hard block): MOAT<3 · RISK · ราคา>เป้าซื้อ · tech SELL · RSI<30+bearish · EMA50/MACD · verdict muted
  3) เพดานเดิม: ipoCountSince_ ≤1 ไม้/สัปดาห์ · ipoOpenCount_ · งบ · RSI>70 กรองออก · ADV20 ≤5%
- ผลกับ ONSENS: ยังไม่ผ่าน (MOAT 0 · ราคา 0.63 > TARGET_BUY 0.45 · RISK signal · EMA/MACD) → ไม่เกิดซ้ำ
- ผลข้างเคียง: หุ้น IPO ใหม่ที่ไม่มี MOAT/SIGNALS จะผ่านด่านไม่ได้ (โดยเจตนา) — ต้องรอ fundamentals/tech มีข้อมูลพอ
- ผลทดสอบ: test_planner_merge 158 passed · test_v9764 37 passed · node --check ผ่าน
