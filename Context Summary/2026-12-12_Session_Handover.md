# Session Handover — 2026-12-12

> Session: CODE-05 · scope: code · ปิดเมื่อ 2026-12-12 14:45 (+07:00)

## 1) สถานะระบบ ณ วันปิด

| รายการ | ค่า |
|---|---|
| api version | 9.7.64 |
| engineInfo.fund | 9.7.56 |
| engineInfo.signals | 9.7.56 |
| FE commit | `8236bd7` |
| deploy gate | NO DEPLOY NEEDED |
| git main | `8236bd7` · local = origin |
| FUNDAMENTALS | 27 แถว (ACTIVE 20 · CLOSED 7) |
| MOAT MANUAL | 17 ตัว |
| ipoFibMin | 40 |
| IPO levels | ZONE 5 · WATCH 9 · NONE 10 |
| RR Fibo | เปิด · SPCX ซื้อคืน 126.82 |
| ค่าธรรมเนียม OVER | 12 แถวสหรัฐ (ไม้ขาย ค่าคอมสลิป 0) |

## 2) หัวข้อที่ปิดใน Session นี้

| # | Context Summary |
|---|---|
| 1 | `2026-12-12_Context_Summary_MOAT_SingleSource_RRFibo.md` |
| 2 | `2026-12-12_Context_Summary_IPO_Model_And_Fixes.md` |

## 3) งานค้าง + ลำดับที่แนะนำ

| # | งาน | เหตุผล |
|---|---|---|
| 1 | ยืนยันว่า trigger สแกน IPO ทำงานทุกวัน | มี 2 trigger แต่ยังไม่เคยตรวจผลจริง |
| 2 | ทดลอง `ipoFibMin` 40 หนึ่งสัปดาห์แล้วบันทึกผล | ยังไม่มีข้อมูลผลจริง |
| 3 | ตรวจแผงรายละเอียดหน้า IPO ว่าแสดง Fib 61.8 ครบ | ข้อมูลมีแล้ว แต่ยังไม่ตรวจหน้าจอ |
| 4 | push `MEMORY/DAYTRADE/RUNBOOK.md` · `STATUS.md` | ไม่ใช่ของ session นี้ ผมไม่แตะ |

## 4) ค่าที่ตัดสินใจใน Session นี้ (อย่าแก้โดยไม่ถาม)

1. ค่าธรรมเนียมยึดสลิปเป็นความจริง · engine คำนวณเทียบเท่านั้น · เกณฑ์ US ±0.02 · TH ±0.10
2. RR ใช้ F1 บนขาเด้งล่าสุด โซน 50–68 · ข้ามแล้วถอยไปใช้ราคาชีต
3. IPO ใช้ F3 + C1–C5 · BE เป็นผู้เขียนสถานะฝ่ายเดียว
4. `ipoFibMin` ปรับได้จากชีต CONFIG ไม่ต้อง deploy
5. สถานะปิดใช้ธง CLOSED และหน้าเว็บต้องไม่เห็น

## 5) สิ่งที่ต้องเตรียมก่อนเปิด Session ใหม่

| # | เตรียม |
|---|---|
| 1 | เปิด `AGENTS.md` §15 เรื่อง Deploy Gate ก่อนแตะ Code.gs |
| 2 | รัน `python tools\deploy_gate.py check` เป็นคำสั่งแรก |
| 3 | อ่าน `MEMORY/BACKLOG.md` เฉพาะ OPEN |
| 4 | จำว่า FE ต้องมี token ในทุกการเรียก API |

## 6) คำสั่งเปิด Session ใหม่ (copy ไปวางได้)

```
SYNC
อ่าน MEMORY/HANDOFF/handoff.json และ HANDOFF.md
จากนั้นทำตามลำดับนี้
1. python tools\deploy_gate.py check ต้องได้ NO DEPLOY NEEDED
2. ตรวจ trigger สแกน IPO ว่าทำงานทุกวัน ด้วย action=engineTriggersList
3. ตรวจ action=ipoState ว่า ZONE = 5 (FOIL · ADRX · ATTO · ETRA · MDRN)
4. ทบทวนผล ipoFibMin = 40 หลังครบหนึ่งสัปดาห์
จุดตรวจ: ถ้า ZONE ไม่เท่ากับ 5 ให้เทียบ dd ของแต่ละตัวก่อนสรุปว่าเป็นบั๊ก
```

*ปิด Session โดย DSH · CODE-05 · 2026-12-12*
