# Release Note — PORTFOLIO_DB v9.7.48 (48a: รวม Engine เข้าโปรเจกต์เดียว)

> วันที่: 2026-12-11 · ฐานจาก v9.7.47 · ไฟล์: `PORTFOLIO_DB_Code_V9.7.48.gs` + `ENGINE_*.gs` 4 ไฟล์
> ที่มา: คำสั่งพี่อู 48a — รวม Code ที่กระจัดกระจายเป็นโปรเจกต์เดียว
> คู่เครื่องอ่าน: `portfolio_db_v9_7_48_release.json`

## 1) สิ่งที่รวม

| ไฟล์ใหม่ | มาจาก | บทบาท |
|---|---|---|
| `ENGINE_Signals_Code.gs` | Signals_Code_V3.0.gs | CONFIG · ดึง Yahoo · เขียน SIGNALS · trigger |
| `ENGINE_Signals.gs` | Signals.gs | คณิต indicator + สัญญาณ |
| `ENGINE_Output.gs` | Output.gs | เขียนชีต · summary payload · Telegram (ปิด) |
| `ENGINE_Fundamental.gs` | Fundamental.gs | GoogleFinance · MOAT · FUNDAMENTALS |

## 2) สิ่งที่แก้ระหว่างรวม

| # | งาน | เหตุผล |
|---|---|---|
| 1 | ตัด `doGet` ของ engine | ให้เหลือ `doGet` เดียวของ Code.gs |
| 2 | เพิ่ม 7 routes ใน `route_` หลัง `requireToken_` | ปิดช่องที่ใครมี URL ก็เรียกได้ |
| 3 | `TELEGRAM_ENABLED: false` + gate ใน `sendTelegramAlerts_` | เหลือช่อง Telegram เดียว (2 รอบ/วัน) |
| 4 | MOAT ใช้กฎเดียว (`computeFundMoat_` เปอร์เซ็นต์) | เลิกมีสูตร decimal กับเปอร์เซ็นต์ปนกัน |
| 5 | FE เปลี่ยนไป endpoint เดียว + ส่ง token ทุกครั้ง | เลิกใช้ deployment เก่า |

## 3) routes ใหม่ (ต้องมี token)

| action | ทำงาน |
|---|---|
| `signals` | summary payload ของหน้าเทคนิค |
| `signalsRefresh` | สั่ง buildAndSyncSignalsSheet แล้วคืน payload |
| `candles` | ข้อมูลแท่งเทียนรายตัว |
| `fundamentals` | payload พื้นฐาน/MOAT |
| `fundamentalsSync` | สั่ง buildAndSyncFundamentalsSheet |
| `savefundamental` | บันทึก MOAT จาก FE |
| `sendfantong` | ฟันธงรายตัว |

## 4) ผลทดสอบ

| ชุด | ผล |
|---|---|
| v9.7.48 `tools/test_v9748.js` | 23/23 |
| syntax 5 ไฟล์ .gs + Analysis.js | ผ่าน |
| ชื่อฟังก์ชัน/global ซ้ำ | 0 |
| `doGet` ทั้งโปรเจกต์ | 1 (ของ Code.gs) |

## 5) ขั้นตอนติดตั้ง (ต้องทำตามลำดับ)

1. เปิดโปรเจกต์ Apps Script `PORTFOLIO_DB`
2. สร้างไฟล์ใหม่ 4 ไฟล์ (File → New → Script) ตั้งชื่อตามตาราง แล้ววางเนื้อหาจาก repo
3. Deploy → Manage deployments → แก้ deployment เดิม → New version (คง URL เดิม)
4. ในโปรเจกต์เก่า `MyAssets_Signals`: ลบ trigger ทั้งหมด (หรือรัน `disableAutoSyncTriggers` + `disableFundamentalTrigger`) เพื่อไม่ให้เขียนซ้ำ
5. ตรวจ `?action=version` = 9.7.48
6. ตรวจ `?action=signals&token=…` · `?action=fundamentals&token=…` · `?action=candles&payload={"ticker":"SPCX"}&token=…`

## 6) ยังไม่ทำในรอบนี้

- 48b: planner ใช้ MOAT จาก FUNDAMENTALS + SIGNALS เป็นเงื่อนไขเสริม
- 48c: รวม HS สูตรเดียว + RR เป็น Fibo/reversal/momentum
- ย้าย trigger auto-sync มาที่โปรเจกต์ใหม่ (ยังไม่ติดตั้ง)
