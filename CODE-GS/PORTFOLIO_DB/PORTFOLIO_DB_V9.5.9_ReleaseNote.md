# PORTFOLIO_DB V9.5.9 — Release Note

วันที่: 2026-12-06 · ต่อจาก V9.5.8 · ไฟล์: `PORTFOLIO_DB_Code_V9.5.9.gs`

## 1) ที่มา

ผลตรวจค่าธรรมเนียมจากสลิป Dime 41 ไม้ (ดู `9AU-PORTFOLIO\Dime_Slip\KB\2026-12-06_Fee_Rule_From_Slips.md`)

| หลักฐานจากสลิป | จำนวน | ค่า |
|---|---|---|
| ซื้อ USD ที่เสียค่าธรรมเนียม | 13 | 0.159–0.163% |
| ซื้อ USD ที่ฟรี | 3 | 0.000% |
| บรรทัดค่าธรรมเนียมขาย | 12 | TAF + ค่าธรรมเนียมตลาด รวม 0.20 USD |
| บรรทัดค่าคอมมิชชันขาย | 0 | ไม่มีเลยใน 11 ไม้ |

## 2) สิ่งที่แก้ (3 จุด + 2 action)

| # | ไฟล์/ฟังก์ชัน | เดิม | ใหม่ |
|---|---|---|---|
| 1 | `feeRules_` | `usSellRate: stdUS` (ขาย = ซื้อ) | `num('usSellCommissionRate', stdUS)` |
| 2 | `calcFeeCore_` | ไม้ขายได้สิทธิ์ฟรีได้ | `if (isSell) { freeSlot = false; manualFree = false; }` |
| 3 | `recalcAllFees_` | รักษาสถานะฟรีของไม้ขาย | ข้ามการรักษาสถานะฟรีเมื่อเป็น SELL ฝั่ง US |
| 4 | router | — | `setConfig` · `feeRulesInfo` |

## 3) พฤติกรรมที่เปลี่ยน

| กรณี | ก่อน | หลัง |
|---|---|---|
| ขายหุ้น US | คอม 0.15% + VAT | ตาม `usSellCommissionRate` (ค่าเริ่มต้น = 0.15% ถ้าไม่ตั้ง) |
| ไม้ขายที่เคย fee = 0 | คงสภาพฟรีตลอด | คิดค่าธรรมเนียมใหม่ |
| การตั้งค่า CONFIG | ต้องเปิดชีตแก้มือ | เรียก API `setConfig` ได้ |

## 4) ความเข้ากันได้

- ถ้าไม่ตั้ง `usSellCommissionRate` → ใช้ `usCommissionRate` เหมือนเดิม (พฤติกรรมเดิมทุกอย่าง)
- THAI_TRADES ไม่ถูกแตะ
- ไม่มีการเปลี่ยนโครงสร้างชีต

## 5) ขั้นตอน deploy

1. เปิด Apps Script ของ PORTFOLIO_DB
2. แทนเนื้อหา `Code.gs` ด้วย `PORTFOLIO_DB_Code_V9.5.9.gs`
3. Deploy → Manage deployments → แก้ deployment เดิม → New version
4. ตรวจ `?action=ping` ต้องได้ version ใหม่ และ `?action=feeRulesInfo` ต้องตอบค่าอัตรา

## 6) ค่า CONFIG ที่ต้องตั้งหลัง deploy

| key | ค่า | เหตุผล |
|---|---|---|
| `usSellCommissionRate` | 0 | สลิปไม่มีค่าคอมขาย |
| `secFeeRate` | 0.0000278 | ค่าธรรมเนียมตลาดหลักทรัพย์ |
| `tafFeePerShare` | 0.00001 | ให้ TAF คิดขั้นต่ำ |
| `tafFeeMin` | 0.01 | TAF ขั้นต่ำ 0.01 |
| `freeTradePicks` | `T-261206100816-940,T-260909152645-864,T-261001212448-940` | ไม้ฟรีที่สลิปยืนยัน |
| `freeTradePerMonth` | 0 | ให้สลิปเป็นผู้กำหนด ไม่ให้ระบบเดา |

## 7) ผลที่คาดหลัง recalc

| รายการ | ก่อน | หลัง |
|---|---|---|
| fee ขาย | 7.93 | ≈ 0.23 |
| fee ซื้อ | 9.87 | ≈ 9.92 |
| รวม TRADES | 17.80 | ≈ 10.15 |

หลัง recalc ต้องรัน `fix_thb_fx.py` อีกครั้ง เพื่อให้ netTHB ของไม้ที่จ่ายเป็นบาทกลับมาเท่ายอดจ่ายจริง

*จัดทำโดย DSH · 2026-12-06*
