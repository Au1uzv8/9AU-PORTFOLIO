# Context Summary — ตรวจ 4 Engine + ผัง SOP + แก้ D1–D6 (2026-12-12)

> Session: CODE-06 · scope code · ต่อจากไม้ T01-013 (code_05)
> Version ปิดหัวข้อ: 9.7.69 (deploy + ack 23:00) · engine fund/signals 9.7.56
> Git head: 3f7dcf6 (ไฟล์ 9.7.65–9.7.69 ยังไม่ commit)

## 1) งานที่ทำ

| กลุ่ม | สาระ |
|---|---|
| ตรวจ 4 engine | ตรวจซ้ำทุก logic บนโค้ดจริง: เทคนิค · พื้นฐาน/MOAT · IPO (F3+C1–C5) · HS/RR · การรวมที่ planner |
| เอกสาร | VERIFY 4ENGINES · PLAYBOOK เงื่อนไขเป็นขั้น · Release Note 9.7.65–9.7.69 (คู่ .md + .json) |
| ผัง SOP | ผังขาว 6 ส่วน (4 TAB + รวมแผน + DAY TRADE) พร้อมจุดตัดสินใจ 28 จุด · SVG + PNG 3600×2860 |
| แก้โค้ด | D1 กันซ้ำ ticker+action · D2 digest เห็นแผนใหม่ · D3 หัวข้อ "ไม่ทำ" · D4 รูปแบบข้อความเท่ากัน + ipo gate · D5 คิวไม่ถูกตัด + preview ครบ 4 ชุด · D6 เวลาในคิว/TTL |
| Hook | ลด `maxSteersPerVersion` 2 → 1 ใน `gate-core/cordis.patch.yml` (ต้องรีสตาร์ต DSH) |

## 2) Version ที่ deploy แล้ว

| Version | สาระ | ack |
|---|---|---|
| 9.7.65 | D1 กันซ้ำด้วย ticker + action (คู่ RR ครบ) | 21:41 |
| 9.7.66 | D2 digest อ่านแผนหลัง rebalance · D3 หัวข้อไม่ทำ | (รวมใน 9.7.67) |
| 9.7.67 | D4 ตัดอายุถือหุ้นไทย · dueToday ตามตลาด · ipo ต้องขาดเป้าเกิน tol | (รวมใน 9.7.68) |
| 9.7.68 | D5 peekQueue_ + งบคิวขั้นต่ำ 600 + คิวก่อน agent | 22:52 |
| 9.7.69 | D6 queueTimeStr_ แก้เวลา Date/TTL + Header Version ตรง APP_VERSION | 23:00 |

## 3) ค่าที่ตัดสินใจ (อย่าแก้โดยไม่ถาม)

- ข้อความ Telegram ทั้ง 2 ตลาดต้องมีรูปแบบเดียวกัน · ไม่มีท่อนอายุถือหุ้นไทย
- ตลาดถึงเป้าแล้วห้ามซื้อเพิ่ม (รวม IPO) · ซื้อได้เมื่อขาดเป้าเกิน tol 5 จุด
- คิวแจ้งเตือนมาก่อน agent · งบคิวขั้นต่ำ 600 ตัวอักษร
- MOAT แหล่งเดียว = FUNDAMENTALS · HS dd เทียบทุนเฉลี่ย
- Fib ที่ปรับได้ = `ipoFibMin` (40 หรือ 50 · ปัจจุบัน 40 · รีวิวหลัง 1 สัปดาห์)
- Header บรรทัด "Full Version" ต้องตรง `APP_VERSION` เสมอ (มี unit check บังคับ)

## 4) ปัญหาที่พบและปิดแล้ว

| # | ปัญหา | หลักฐาน |
|---|---|---|
| D1 | คู่ RR ถูกตัดเหลือขายอย่างเดียว | test_planner_merge 15→23 ข้อ |
| D2 | แผนที่เพิ่งสร้างไม่ขึ้นใน "แผนค้าง" | preview ก่อน/หลังแก้ |
| D3 | ข้อความ "ไม่ทำ" ต่อท้ายแผนอัตโนมัติไม่มีหัวข้อ | 9.7.66 |
| D4 | ipo ซื้อได้ตอนตลาดเกินเป้า (FOIL 568 USD) | 9.7.67 gate |
| D5 | preview ขาดท่อนค้างส่ง 52W | 9.7.68 peekQueue_ |
| D6 | เวลาในคิวเป็น `Fri Dec 11 2026` และ TTL NaN | 9.7.69 queueTimeStr_ |

## 5) งานค้าง

| # | งาน | ผู้รับ |
|---|---|---|
| 1 | ตัดสินใจเรื่อง ETF DCA (ทางเข้าแผนแยกจากกฎสัดส่วน) | พี่อู |
| 2 | ยกเลิกแผน FOIL BUY 35.5038 ค้างถึง 2026-12-14 ถ้าไม่ต้องการ | พี่อู |
| 3 | รีสตาร์ต DSH เพื่อให้ hook ใช้ค่าใหม่ (เตือนครั้งเดียว) | พี่อู |
| 4 | ทบทวน ipoFibMin 40 หลังครบสัปดาห์ | พี่อู |
| 5 | commit ไฟล์ 9.7.65–9.7.69 + เอกสารรอบนี้ | session ถัดไป |

## 6) ไฟล์ที่แตะ

- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.7.65.gs` … `_V9.7.69.gs`
- `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_V9.7.6x_ReleaseNote.md` + `portfolio_db_v9_7_6x_release.json`
- `MEMORY/AUDIT/2026-12-12_VERIFY_4ENGINES_V9.7.64.md` + `verify_4engines_v9764.json`
- `MEMORY/AUDIT/2026-12-12_PLAYBOOK_Filters_Steps.md`
- `tools/test_planner_merge.js` · `tools/sim_planner_telegram.js` · `tools/gen_sop_flow.py` · `tools/svg_scene.py` · `tools/render_scene.ps1`
- `SVG/2026-12-12_SOP_Trading_Logic_V9.7.65.svg` + `.png`
- `DSH-PLUGINS/gate-core/cordis.patch.yml` (maxSteersPerVersion 1)
