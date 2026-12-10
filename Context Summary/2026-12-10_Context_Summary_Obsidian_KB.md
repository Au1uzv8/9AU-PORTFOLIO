# Context Summary — Obsidian KB 9AU

> วันที่: 2026-12-10 · Session: KB-01 · ขอบเขต: Obsidian_Vault เท่านั้น
> ระบบ: FE/BE ไม่เปลี่ยน (BE 9.7.31) · ไม่แตะหน้าเว็บ · ไม่แตะ ForexDoc
> ไฟล์คู่เครื่องอ่าน: `Obsidian_Vault/index.json` (84 record)

---

## 1) เรื่องที่เข้ามา

ต่อยอด Knowledge Base จากสาขา FOREX (EA_Trade) ขึ้นไปเป็นโครงสร้างทั้งระบบตาม `SITE_MAP.md` โดย vault เป็น Full MD แยกจากหน้าเว็บ และแยกจาก `ForexDoc` ที่ทำหน้าที่ Doc Archive

## 2) สิ่งที่ทำ

### 2.1 ซิงก์ EA ครบ 12 ตัวกับรายงานล่าสุด

| EA | เดิม → ใหม่ |
|---|---|
| GOLD | V19.4 → V19.11 · 506.4% · PF 1.44 · EqDD 28.28% · 20 เดือน |
| SILVER | V2.3 → V2.7 · 522.4% · PF 1.94 · BalDD 20.19% · 19 เดือน |
| USDJPY | 1.1 → v1.4 · 46.98% |
| GBPJPY | v1.1 → v1.4 |
| 3PAIRS | V2.3 → v2.8 |
| AUDCAD | 6.10 → v6.13 |
| WTI | v4.0 → v4.63 (ชุด 9 เดือน) |
| NDAQ | 1.4 → v1.2.1 · EqDD 23.94 → 17.59 → ย้ายกลุ่มเป็น Compound |
| Platinum | 1.5 → V1.5 · PF 2.23 → 2.00 |
| ETH | V3.2 ตรวจแล้วตรงกัน |
| BTC | คงเดิม · ไม่มีรายงาน CAP300 |
| SILVER_TREND | legacy · ไม่มีไฟล์ |

### 2.2 โครงสร้างใหม่ 7 สาขา + MOC

`9AU_INDEX` เป็นจุดเปิดเดียว · สาขา DASHBOARD · ANALYSIS (เทคนิค/พื้นฐาน/IPO/HolyShit/SCREENING) · CASHFLOW (WALLETS/ACCOUNTS) · STOCKS_TH (FEES) · STOCKS_US (FEES) · FOREX (ของเดิม) · SYSTEM (ARCHITECTURE/WORKFLOW/PRICE_SYNC/ALERTS/TASK_TRACKER/TRADE_FLOW) · DASHBOARD (NET_WORTH)

### 2.3 Git

- `git init` ที่ `Obsidian_Vault` · branch `main`
- remote private `https://github.com/Au1uzv8/OBSIDIAN`
- `.gitignore`: `*.mq5` · `.obsidian/workspace.json` · `.obsidian/cache` · `.trash/`
- 4 commit: `39a059f` → `216509c` → `14d4145` → `46a425f`
- 91 ไฟล์บน remote · ไม่มี `.mq5` · local = remote

## 3) ไฟล์ที่แก้/สร้าง

| กลุ่ม | ไฟล์ |
|---|---|
| Root | `9AU_INDEX.md` · `VAULT_README.md` · `index.json` · `.gitignore` |
| DASHBOARD | `DASHBOARD_INDEX.md` · `NET_WORTH.md` |
| ANALYSIS | `ANALYSIS_INDEX.md` · `TECHNICAL.md` · `FUNDAMENTAL.md` · `IPO.md` · `HOLYSHIT.md` · `SCREENING.md` |
| CASHFLOW | `CASHFLOW_INDEX.md` · `WALLETS.md` · `ACCOUNTS.md` |
| STOCKS_TH | `THAI_INDEX.md` · `THAI_FEES.md` |
| STOCKS_US | `US_INDEX.md` · `US_FEES.md` |
| SYSTEM | `SYSTEM_INDEX.md` · `ARCHITECTURE.md` · `WORKFLOW.md` · `PRICE_SYNC.md` · `ALERTS.md` · `TASK_TRACKER.md` · `TRADE_FLOW.md` |
| FOREX | EA note 12 · SRC 12 · Backtest 20 · Pattern 6 · Regime 2 · Concept 5 |
| Obsidian | `graph.json` (color group 8 สี) |

## 4) ค่าที่ตัดสินใจ

| # | เรื่อง | คำตอบ |
|---|---|---|
| 1 | ที่เก็บ vault | อยู่นอก repo เว็บ · git repo แยก private |
| 2 | ชื่อ hub | `<BRANCH>_INDEX` ไม่ใช้ `00_INDEX` ซ้ำ |
| 3 | ตัวเลข EA | ยึดรายงาน Strategy Tester ล่าสุด · ระบุ period ทุกครั้ง |
| 4 | Backtest note | append-only เก็บ version เก่าเป็น timeline |
| 5 | `.mq5` | ไม่ขึ้น remote · ชี้ path ไป `ForexDoc/EA` |
| 6 | NDAQ | ย้าย House Money → Compound ตาม EqDD 17.59% |
| 7 | BTC | คงตัวเลขเดิม · สถานะ "รอรายงาน" |
| 8 | ขอบเขตเนื้อหา | เก็บกฎ/สูตร/เหตุผล ไม่เก็บราคาและยอดพอร์ต |

## 5) ปัญหาที่พบและวิธีแก้

| ปัญหา | วิธีแก้ |
|---|---|
| Link แตก 16 จุดจากชื่อ EA ไม่ตรงไฟล์ | เพิ่ม `aliases` ใน YAML |
| `00_INDEX` ซ้ำกับ Manual_Trade | เปลี่ยน Manual_Trade เป็น `Manual_Trade.md` |
| `README` ซ้ำ 2 ที่ | รากเปลี่ยนเป็น `VAULT_README.md` |
| `FEES` ซ้ำ TH/US | เปลี่ยนเป็น `THAI_FEES` / `US_FEES` |
| SRC path ชี้ `MQL5\ACTIVE MQ5` ที่ไม่มีแล้ว | repoint ไป `ForexDoc/EA` ระบุ version |
| Git HTTPS ใช้ schannel ไม่ได้ | ตั้ง `http.sslBackend=openssl` เฉพาะ repo |
| repo เริ่มต้นเป็น public | เปลี่ยนเป็น private ก่อน push |

## 6) งานค้าง

| # | งาน | หมายเหตุ |
|---|---|---|
| K1 | ตรวจ link/orphan + regen `index.json` เดือนละครั้ง | ทำมือหรือสคริปต์ |
| K2 | บันทึก thesis รายหุ้น | ต้องมีเหตุผลซื้อจริงก่อน |
| K3 | Playbook เทรดมือ | ต้องได้กฎจากเจ้าของระบบ |
| K4 | เกณฑ์ IPO | WO-IPO-01 ยัง PLANNED |
| N1 | เฝ้า advisory 3 รอบ (CODE-01) | งานเดิม ไม่เกี่ยวกับ KB |
| N5 | O29 Telegram แยกรอบ (CODE-01) | งานเดิม |

## 7) ตัวเลขวัดได้

| รายการ | ค่า |
|---|---|
| Note ทั้งหมด | 84 |
| Link แตก / orphan / ชื่อซ้ำ | 0 / 0 / 0 |
| ไฟล์บน git | 91 |
| Commit สุดท้าย | `46a425f` |
| Vault size | ~560 KB |

---

*จัดทำโดย DSH · KB-01 · 2026-12-10*
