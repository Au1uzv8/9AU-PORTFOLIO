# Release Note — PORTFOLIO_DB v9.7.27 (S2 Verdict → Sizing)

> วันที่: 2026-12-09 · ฐานจาก v9.7.26 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.27.gs`
> ที่มา: `POLICY/VERDICT_SIZING_2026-12-09.md` · ไม้ `T01-002` งาน S2
> คู่เครื่องอ่าน: `portfolio_db_v9_7_27_release.json`

## 1) สิ่งที่เพิ่ม

| รายการ | ลักษณะ |
|---|---|
| `SIZE_CFG_` | ค่าคงที่ชุดเดียวของ sizing (Tier 35/20/10 · risk 0.75% · lot 100 · US 10% netWorth) |
| `sizePlan_()` | pure function: verdict + ราคา + stop% + tier + ฐาน → ขนาดไม้ |
| `sizeTierFromVerdict_()` | P1 → A · P2 → C (ถืออยู่) หรือ W · P3 → X |
| `sizeTechDelta_()` | ปรับ Tier ±1 ตาม RR / volume / VWAP+EMA / EMA20 รายวัน |
| `dtBaseResolve_()` | ตรึงฐานไทยวันละครั้ง (ทดสอบได้ด้วย store ปลอม) |
| `dtBaseToday_()` | wrapper ของจริง เก็บที่ Script Properties `DT_BASE_DATE` / `DT_BASE_THB` |

ยังไม่ต่อสายเข้า `runAlertAgent_` (S3) และ `addDayTrade` (S4) — v9.7.27 ยังไม่เปลี่ยนพฤติกรรมระบบเดิม

## 2) สัญญาฟังก์ชัน

```
sizePlan_(verdict, price, stop, tier, base, opts) → {
  market, verdict, price, stopPct, base, baseTier, tier,
  tierCap, riskBudget, shares, value, risk,
  status, statuses, flags, reason, exposureUsed, slotsAfter
}
```

| พารามิเตอร์ | ความหมาย |
|---|---|
| `verdict` | `'P1'` / `'P2'` / `'P3'` หรือ object `{code, tech, held}` |
| `price` | ราคาต่อหุ้น (บาทถ้าไทย · USD ถ้าสหรัฐ) |
| `stop` | เปอร์เซ็นต์ตัดขาดทุน (1.5 = 1.5%) |
| `tier` | `'A' / 'B' / 'C' / 'W' / 'X'` หรือ `''` = เดาจาก verdict |
| `base` | มูลค่าหุ้นไทยที่ตรึง 08:45 |
| `opts` | `market · fx · netWorthTHB · walletUsd · openPlans · exposureUsedTHB · lotUsedToday · held · tech` |

## 3) SIZE_STATUS

| ค่า | เงื่อนไขในโค้ด |
|---|---|
| `BLOCKED` | HS-P3 · Tier W/X · ฐาน/ราคา/stop ไม่พร้อม · กระเป๋า `sell_usd` = 0 · 1 lot แพงเกินข้อยกเว้น |
| `WARN_LOT` | ใช้ข้อยกเว้น 1 lot (risk ≤ 1% ของฐาน · วันละครั้ง) |
| `WARN_COUNT` | ไม้รวมแล้วเต็มโควตา 2 ไม้ (คำตัดสิน 2026-12-09) |
| `WARN_EXPOSURE` | มูลค่ารวมเกิน 70% ของฐาน |
| `WARN_TIER` | มูลค่าเกินเพดาน Tier (เกิดร่วมกับ WARN_LOT) |
| `OK` | อยู่ในทุกเพดาน |

`status` คืนตัวแรกตามลำดับความสำคัญ · `statuses` คืนครบทุกป้ายที่ติด

## 4) ผลทดสอบ

รัน `tools/test_v9727.js` ผ่าน 29/29 (7 เคสตาม POLICY §8 + เคสอ้างอิง §7 + เพดานเสริม)

| # | เคส | ผล |
|---|---|---|
| T1 | P1 + RR 3 + vol 2x ที่ Tier B | A |
| T2 | P1 + vol 0.8x | B |
| T3 | HS-P3 | BLOCKED |
| T4 | DELTA 183 · Tier A | WARN_LOT · 100 หุ้น · 18,300 · risk 275 |
| T5 | มีไม้ A 1 ไม้ + เสนอ A อีก | WARN_COUNT |
| T6 | US BUY · `sell_usd` = 0 | BLOCKED |
| T7 | ฐานเปลี่ยนระหว่างวัน | ใช้ 37,330 จนจบวัน |

## 5) ข้อสังเกตที่ต้องแก้เอกสาร (ยังไม่แก้ POLICY)

ตารางตัวอย่าง §7 ของ POLICY เขียน TISCO risk = 128 แต่สูตรเดียวกับ BDMS/DELTA ให้ 191
(12,750 × 1.5% = 191.25) — ตัวเลข 128 ไม่สอดคล้องกับ stop 1.5% ในบรรทัดเดียวกัน

## 6) การใช้งานจริง

- ไฟล์นี้ยังไม่ deploy — ต้องอัปโหลดขึ้น Apps Script ก่อนใช้
- หลัง deploy ตรวจ `?action=version` ต้องได้ `9.7.27`
- ตรวจ syntax ผ่าน `node --check` แล้ว
