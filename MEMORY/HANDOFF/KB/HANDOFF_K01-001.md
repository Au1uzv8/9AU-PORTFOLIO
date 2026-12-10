# HANDOFF — ไม้ปัจจุบัน

> จาก: `KB-01` → ไป: `KB-01` (session ถัดไป)
> ไม้เลขที่: `K01-001` · เขียนเมื่อ: 2026-12-10 07:45 · ระบบ version: 9.7.31 (ไม่เปลี่ยน)
> scope: `kb` — session KB เท่านั้น · SYNC ของ CODE/TRADE อยู่ที่ `MEMORY/HANDOFF/HANDOFF.md`
> สั่งด้วยคำว่า `SYNC` เพื่อรับไม้ · ไม้ใบนี้ใช้ได้ครั้งเดียว
> ไม้ก่อนหน้า: `MEMORY/HANDOFF/ARCHIVE/HANDOFF_T01-004.md`
> เอกสารเต็ม: `Context Summary/2026-12-10_Context_Summary_Obsidian_KB.md`

## 0) อ่าน 3 บรรทัดนี้ก่อน

1. Obsidian KB ครบ 7 สาขา 84 note · link แตก 0 · orphan 0 · ชื่อซ้ำ 0
2. repo `OBSIDIAN` เป็น private แล้ว · push 91 ไฟล์ · ไม่มี `.mq5`
3. งาน CODE-01 (N1/N5) ยังเปิดอยู่ — session นี้ไม่ได้ปิดหรือแก้

## 1) งานที่ต้องทำต่อ

| # | งาน | วิธีตรวจ | เกตผ่าน |
|---|---|---|---|
| K1 | ตรวจ link/orphan + regen `index.json` เดือนละครั้ง | สคริปต์นับ wikilink เทียบ basename | แตก 0 · orphan 0 |
| K2 | เพิ่ม thesis รายหุ้นใน KB | note ใน `STOCKS_TH` / `STOCKS_US` | มีเหตุผลซื้อ/ขาย ไม่ใช่ราคา |
| K3 | Playbook เทรดมือ | note ใน FOREX/Manual_Trade ของ vault | ได้กฎจากเจ้าของระบบก่อน |
| K4 | เกณฑ์ IPO | `ANALYSIS/IPO.md` | WO-IPO-01 พ้น PLANNED |
| N1 | เฝ้า advisory 3 รอบ (งานเดิม CODE-01) | `action=alertAgent` ดู `sizing.runs` | `ready = true` |
| N5 | O29 Telegram แยกรอบ (งานเดิม CODE-01) | ข้อความ 2 รอบ | หัวข้อบอกตลาด · 747/1,733 |

## 2) ค่าคงที่ที่วัดได้ ณ วันเขียนไม้

| ค่า | ตัวเลข |
|---|---|
| Vault note | 84 |
| Link แตก / orphan / ชื่อซ้ำ | 0 / 0 / 0 |
| ไฟล์บน git | 91 |
| Commit สุดท้าย | 46a425f (vault repo) |
| Remote | `github.com/Au1uzv8/OBSIDIAN` (private) |
| local = remote | ตรงกัน |
| EA ที่ซิงก์รายงานล่าสุด | 10 จาก 12 (BTC รอรายงาน · SILVER_TREND legacy) |
| BE version | 9.7.31 (ไม่แตะ) |

## 3) กติกาที่ตัดสินแล้ว (ห้ามแก้โดยไม่ถาม)

| # | เรื่อง | คำตอบ |
|---|---|---|
| 1 | ที่เก็บ vault | นอก repo เว็บ · git repo แยก |
| 2 | ขอบเขต vault | Full MD · ไม่ผูกกับหน้าเว็บ |
| 3 | ชื่อ hub | `<BRANCH>_INDEX` |
| 4 | ตัวเลข EA | ยึดรายงานล่าสุด + ระบุ period |
| 5 | Backtest note | append-only |
| 6 | `.mq5` | ไม่ขึ้น remote |
| 7 | NDAQ | อยู่กลุ่ม Compound |
| 8 | เนื้อหา | เก็บกฎ/สูตร/เหตุผล ไม่เก็บราคา |

## 4) กับดัก

| กับดัก | ทางเลี่ยง |
|---|---|
| ชื่อไฟล์ซ้ำทำให้ link กำกวม | ตั้งชื่อ hub/doc ให้ unique ก่อนสร้าง |
| Git HTTPS บนเครื่องนี้ใช้ schannel ไม่ได้ | repo ตั้ง `http.sslBackend=openssl` |
| repo เริ่มเป็น public | เปลี่ยน private ก่อน push ทุกครั้ง |
| Period รายงานต่างกัน 9–31 เดือน | ห้ามเทียบ Net Profit ข้าม EA |
| ตัวเลขใน POLICY อิงฐาน ณ วันนั้น | ใช้สูตร ไม่ใช่ค่าคงที่ |

## 5) ไฟล์ที่แตะ

- `Obsidian_Vault/9AU_INDEX.md`
- `Obsidian_Vault/index.json`
- `Obsidian_Vault/VAULT_README.md`
- `Obsidian_Vault/{DASHBOARD,ANALYSIS,CASHFLOW,STOCKS_TH,STOCKS_US,SYSTEM}/`
- `Obsidian_Vault/FOREX/EA_Trade/` (EA 12 · SRC 12 · Backtest 20)
- `Obsidian_Vault/.gitignore`
- `Obsidian_Vault/.obsidian/graph.json`
- `Context Summary/2026-12-10_Context_Summary_Obsidian_KB.md`
- `MEMORY/HANDOFF/HANDOFF.md`
- `MEMORY/HANDOFF/handoff.json`
- `MEMORY/HANDOFF/HANDOFF_LOG.md`

## 6) คำถามที่รอคำตอบ

ไม่มี

## 7) ตรวจรับไม้ 4 ข้อ

- [ ] ไฟล์ใน §5 มีอยู่จริง
- [ ] `Obsidian_Vault` git status สะอาด และ HEAD = 46a425f
- [ ] จำนวน note = 84 และ link แตก = 0
- [ ] งานถัดไปข้อแรก = K1 หรือ N1

---

*ไม้จาก KB-01 · 2026-12-10 07:45*
