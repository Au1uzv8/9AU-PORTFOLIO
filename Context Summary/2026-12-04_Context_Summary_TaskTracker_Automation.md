# Context Summary — 2026-12-04 · Task Tracker & Automation

> หัวข้อ: แก้ Combo box หน้า README + ระบบบันทึกงานอัตโนมัติ (addTask) + Automation Key
> สถานะ: ปิดหัวข้อแล้ว · Session ยังเปิดอยู่
> HEAD ล่าสุด: `8315355` (push แล้ว) · working tree clean

---

## 1) เรื่องที่เข้ามา

พี่อูแจ้ง 2 เรื่อง

| # | เรื่อง | อาการ |
|---|---|---|
| 1 | Combo box หน้า `MyAssets_README.html` | ตัวกรอง A.I. Editor / Effected File ไม่มีตัวเลือก |
| 2 | อยากให้ระบบกรอกงานอัตโนมัติ | แก้งานเสร็จแล้วลืมบันทึก Task Tracker ต้องมานั่งนึกย้อนหลัง |

---

## 2) รากของปัญหา Combo box

ตรวจด้วยการดึง gviz JSON ของแท็บ TASK มาตรวจ (gid `362341294`) พบว่า

| สิ่งที่พบ | ผล |
|---|---|
| Google ส่งหัวตารางมาใน `table.cols[].label` | แต่โค้ดอ่าน `rows[0].c` ซึ่งเป็นแถวข้อมูลแรก |
| หัวตารางจึงถูกอ่านผิด | ตัวกรองได้ id ว่าง → combo ไม่มี option |
| ลูปข้อมูลเริ่มที่ `i = 1` | แถวงานแรกหายไป 1 แถว (43 จาก 44) |
| ตรวจ BE version ด้วย `endsWith('.gs')` | ชื่อ `PORTFOLIO_DB (Code.gs)` ไม่ลงท้าย `.gs` → BE หายไป ใช้ค่า default 9.2.0 |

---

## 3) สิ่งที่ทำ

| Version | ไฟล์ | เนื้อหา |
|---|---|---|
| FE 9.5.6 | `MyAssets_README.html` | อ่านหัวตารางจาก `table.cols[].label` · `dataStart` · ตรวจจับ `(Code.gs)` เป็น BE |
| BE 9.5.6 | `PORTFOLIO_DB_Code_V9.5.6.gs` | action `addTask` + `listTasks` · กันซ้ำด้วย ADD DATE + DESCRIPTION · validate PRIORITY/DESCRIPTION |
| BE 9.5.7 | `PORTFOLIO_DB_Code_V9.5.7.gs` | action `loginKey` + `makeToken_(days)` · token อายุ 365 วัน |

---

## 4) ผลทดสอบ

| ชุดทดสอบ | ผล |
|---|---|
| Parser กับข้อมูลจริง | อ่าน 44 แถว · A.I. Editor 14 ตัวเลือก · Effected 15 ตัวเลือก · badge FE 9.5.4 / BE 9.5.5 |
| `addTask` (mock) | 11 เคสผ่าน · กันซ้ำทำงาน · PRIORITY ผิดถูกปฏิเสธ |
| `loginKey` (mock) | 9 เคสผ่าน · token 365 วัน · rotate key ได้ |

---

## 5) ค่าที่ตัดสินใจ

| หัวข้อ | ค่า |
|---|---|
| จำนวนแถว | 1 เป้าหมาย = 1 แถว (แยกเมื่อ FE/BE ต่าง version) |
| PRIORITY | ผู้ใช้กำหนด · ไม่ระบุ = MID |
| HARD LEVEL | เจมส์ประเมิน 1-10 |
| DESCRIPTION | ไม่เกิน 59 ตัวอักษร (ค่าสูงสุดจริงในชีต วัดจาก 44 แถว) |
| EFFECTED | Major ระบุไฟล์ · Minor หลายไฟล์ใช้ข้อความกลาง |
| VERSION | ตาม Header ของไฟล์ · G-Sheet = N/A |
| A.I. EDITOR | `DeepSeek Harness / V4.1-Flash (low)` |
| STATUS | DONE |
| อนุมัติ | เขียนเลย ไม่ต้องรอ |
| ปุ่มในหน้าเว็บ | ไม่เพิ่ม |

---

## 6) แถวงานที่บันทึกจริง (3 แถว)

| DESCRIPTION | EFFECTED | VERSION |
|---|---|---|
| แก้ Combo box README ให้ดึงข้อมูลได้ | `MyAssets_README.html` | 9.5.6 |
| เพิ่ม API addTask สำหรับบันทึกงานอัตโนมัติ | `PORTFOLIO_DB (Code.gs)` | 9.5.6 |
| เพิ่ม Automation Key สำหรับงานอัตโนมัติ | `PORTFOLIO_DB (Code.gs)` | 9.5.7 |

แท็บ TASK จาก 44 → 47 แถว

---

## 7) ระบบ Auth ระยะยาว

| รายการ | ค่า |
|---|---|
| กลไก | `AUTOMATION_KEY` ใน Script Properties → `action=loginKey` คืน token 365 วัน |
| ที่เก็บ token | `D:\#DEV_BOT\DSH\.secrets\portfolio_token.txt` (นอก repo) |
| อายุ token | 365 วัน · หมดอายุ 2027-12-04 |
| วิธี rotate | เปลี่ยน `AUTOMATION_KEY` แล้ว mint ใหม่ |
| ตัดสิทธิ์ทันที | เปลี่ยน `APP_SECRET` (ทุกอุปกรณ์ต้องล็อกอินใหม่) |

---

## 8) บทเรียนสำคัญ

| # | บทเรียน |
|---|---|
| 1 | gviz: `rows` เป็นข้อมูลล้วน หัวตารางอยู่ที่ `table.cols[].label` |
| 2 | Apps Script ไม่แสดงฟังก์ชันที่ชื่อลงท้าย `_` ใน dropdown |
| 3 | `Logger.log` ไม่แสดงใน Execution log รุ่นใหม่ → เขียนผลลงชีตแทน |
| 4 | ชื่อไฟล์แบบ `X (Code.gs)` ต้องใช้ regex ไม่ใช่ `endsWith` |
| 5 | API ของระบบห่อผลด้วย `{ok, data}` |
| 6 | `git push` บนเครื่องนี้ต้องใช้สิทธิ์เต็ม (schannel + Credential Manager) |

---

## 9) Commits

| Hash | เรื่อง |
|---|---|
| `e3e19f5` | docs(context): Dime Fee Engine & balance reconciliation |
| `5094072` | feat(readme+task): fix gviz header parsing + addTask API |
| `8315355` | feat(auth): v9.5.7 automation key login |

---

## 10) ไฟล์ที่แตะ

| ไฟล์ | สถานะ |
|---|---|
| `MyAssets_README.html` | แก้ parser (FE 9.5.6) |
| `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.5.6.gs` | archive |
| `CODE-GS/PORTFOLIO_DB/PORTFOLIO_DB_Code_V9.5.7.gs` | **ใช้งาน** |
| `D:\#DEV_BOT\DSH\AGENTS.md` | เพิ่มหัวข้อ 6 Task Tracker อัตโนมัติ |
| `D:\#DEV_BOT\DSH\.secrets\portfolio_token.txt` | token (นอก repo) |

---

## 11) งานค้าง

| # | งาน | หมายเหตุ |
|---|---|---|
| 1 | Rotate `AUTOMATION_KEY` | ค่าเดิมปรากฏในประวัติแชทแล้ว ควรเปลี่ยน |
| 2 | แผน OCR สลิป | แยกไฟล์ `D:\#DEV_BOT\DSH\NOTES\SLIP_OCR_PLAN_2026-12-04.md` · ตอบแล้ว 3 ข้อ ค้าง 7 ข้อ |
| 3 | ต้นทุนหน้า HolyShit ยังไม่รวม fee | ต่างจาก MyAssets ~0.16% |
| 4 | ต้นทุนไทยต่างจาก Dime 7.69 บาท | ตรวจ FX ต่อแถวถ้าต้องการเป๊ะ |
| 5 | Dime! Club ระดับ 1 | ใส่ `clubLevel` + `clubFreeBuyDates` เมื่อสมัคร |

---

## 12) Checklist ครั้งถัดไป

- [ ] End Session → Context Summary + แถวงาน TASK (ตาม AGENTS.md หัวข้อ 6)
- [ ] อ่าน token จาก `.secrets\portfolio_token.txt` ไม่ต้องขอจากผู้ใช้
- [ ] แก้ Code.gs → bump version + `_V<version>.gs`
- [ ] ฟังก์ชันที่รันจาก Editor ต้องไม่ลงท้าย `_`
- [ ] หลัง deploy ต้อง New version ทุกครั้ง

---

*สร้างโดย DSH (lead agent) · 2026-12-04*
