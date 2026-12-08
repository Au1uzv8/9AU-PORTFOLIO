# PORTFOLIO_DB V9.7.15 — Release Note

วันที่: 2026-12-08
สถานะ: โค้ดพร้อม · **รอ deploy**

## P4 — คอลัมน์วัดผล + dayTradeStats

### คอลัมน์ใหม่ 5 ตัว (ต่อท้าย)

| คอลัมน์ | ความหมาย |
|---|---|
| MODE | PAPER / LIVE |
| ENTRY | ราคาเข้าจริง |
| EXIT | ราคาออกจริง |
| R_MULTIPLE | กำไร/ขาดทุนเป็นเท่าของความเสี่ยง |
| RULE_BREAK | เหตุผลที่ผิดกฎ (ว่าง = ไม่ผิด) |

### action ใหม่

`?action=dayTradeStats&payload={"mode":"ALL","from":"2026-12-01","to":"2026-12-31"}`

คืนค่า: trades · closed · wins · losses · winRate · avgR · expectancy · profitFactor · maxDrawdownPct · ruleBreaks

- นับเฉพาะ `STATUS=RECORDED`
- `mode=PAPER` แยกจาก LIVE
- P/L = (EXIT − ENTRY) × SHARES
- maxDD จากกำไรสะสมของไม้ที่ปิดแล้ว

### Backfill หลัง deploy

| Ticker | MODE | ENTRY | EXIT |
|---|---|---|---|
| SPCX | LIVE | 129.88 | 132.01 |
| DELTA | LIVE | 194.00 | 175.50 |

R_MULTIPLE เว้นว่าง (ไม่มี stop ที่บันทึกไว้)

### เกณฑ์ผ่าน

- `mode=PAPER` → trades 0
- `mode=ALL` → trades 2 (SPCX + DELTA)
- ไม่มี error ตอนอ่านแถวที่ ENTRY/EXIT ว่าง
