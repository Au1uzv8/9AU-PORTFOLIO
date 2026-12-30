# SITE_MAP — โครงสร้างการเชื่อมโยงหน้าเว็บ 9AU PORTFOLIO

> ตรวจจากโค้ดจริงเมื่อ 2026-12-06 · FE v9.6.1 · BE v9.7.1
> วิธีตรวจ: สแกน `href`, `<iframe>`, `class="nav-tab"`, `class="page-tab"` และ `action=` ในทุกไฟล์ HTML
> สคริปต์ที่ใช้ตรวจ: `D:\#DEV_BOT\DSH\DSH-Tools\site-scan\scan_site.py` · `scan_tabs.py` · `scan_api.py`

---

## 1) แผนผังหลัก

```
index.html
└── MyAssets.html · Dashboard
    │
    ├─[nav] วิเคราะห์ ────────────────► MyAssets_Analysis.html
    │                                     ├─[tab] หุ้นเทคนิค        (V2.0 · inline)
    │                                     ├─[tab] หุ้นพื้นฐาน       (Coming Soon · inline)
    │                                     ├─[tab] หุ้น IPO          (iframe #ipo-frame)
    │                                     │        └──► MyAssets_IPO.html
    │                                     └─[tab] หุ้น HolyShit     (iframe #holyshit-frame)
    │                                              └──► MyAssets_HolyShit.html
    │                                                        └─[link] MyAssets.html (กลับ Dashboard)
    │
    ├─[nav] สภาพคล่อง ───────────────► MyAssets_Cashflow.html
    ├─[nav] หุ้นไทย ──────────────────► MyAssets_Thai.html
    ├─[nav] หุ้นสหรัฐ ────────────────► MyAssets_US.html
    │
    ├─[nav] ตลาดค่าเงิน ──────────────► MyAssets_Forex.html
    │                                     ├─[tab] ตลาดค่าเงิน        (inline)
    │                                     └─[tab] ประสิทธิภาพ EA     (iframe #ea-frame)
    │                                              └──► MyAssets_EA.html
    │                                                        └─[link] MyAssets_Forex.html
    │
    └─[nav] คู่มือใช้งาน ─────────────► MyAssets_README.html
                                          ├─[tab] คู่มือการใช้งาน   (#tab-readme)
                                          └─[tab] รายการแก้ไข      (#tab-tasks · Task Tracker)
```

## 2) ตารางแท็บรายหน้า

| หน้า | แท็บ | ชนิด | ปลายทาง |
|---|---|---|---|
| MyAssets_Analysis.html | หุ้นเทคนิค | inline | — |
| MyAssets_Analysis.html | หุ้นพื้นฐาน | inline (Coming Soon) | — |
| MyAssets_Analysis.html | หุ้น IPO | iframe `#ipo-frame` | MyAssets_IPO.html |
| MyAssets_Analysis.html | หุ้น HolyShit | iframe `#holyshit-frame` | MyAssets_HolyShit.html |
| MyAssets_Forex.html | ตลาดค่าเงิน | inline | — |
| MyAssets_Forex.html | ประสิทธิภาพ EA | iframe `#ea-frame` | MyAssets_EA.html |
| MyAssets_README.html | คู่มือการใช้งาน | inline `#ptab-readme` | — |
| MyAssets_README.html | รายการแก้ไข (Task Tracker) | inline `#ptab-tasks` | ชีต TASK (gviz) |
| MyAssets_HolyShit.html | แท็บใน dialog (`d-tab`) | inline | — |
| MyAssets_EA.html | 5 ส่วนตัวชี้วัด EA | inline | — |

## 3) แถบนำทางที่ใช้ร่วมกัน (nav 7 ปุ่ม · แหล่งเดียว)

ตั้งแต่ 2026-12-07 แถบนี้สร้างจากที่เดียว: `assets/js/nav.js` (รายการปุ่ม) + `assets/css/nav.css` (หน้าตา)
แต่ละหน้าเหลือเพียง `<div id="siteNav" class="nav-bar"></div>` แล้วโหลดสคริปต์ต่อท้าย

| ปุ่ม | ไฟล์ปลายทาง |
|---|---|
| Dashboard | MyAssets.html |
| วิเคราะห์ | MyAssets_Analysis.html |
| สภาพคล่อง | MyAssets_Cashflow.html |
| หุ้นไทย | MyAssets_Thai.html |
| หุ้นสหรัฐ | MyAssets_US.html |
| ตลาดค่าเงิน | MyAssets_Forex.html |
| คู่มือใช้งาน | MyAssets_README.html |

- หน้าแสดงแถบนี้: 7 หน้า (6 หน้าเดิม + `MyAssets_Analysis.html`)
- หน้าไม่แสดง: `MyAssets_IPO.html` · `MyAssets_HolyShit.html` · `MyAssets_EA.html` เพราะถูกฝังใน iframe (EA มี topbar ของตัวเองและซ่อนใน iframe อยู่แล้ว)
- ปุ่ม active เลือกจากชื่อไฟล์ปัจจุบัน · สีปุ่ม active กำหนดด้วย `--nav-accent` ใน CSS ของแต่ละหน้า
- ผลคือหน้ากลุ่มนี้เชื่อมถึงกันแบบ fully-connected ไม่ใช่เส้นตรงจาก Dashboard

## 4) ชั้นข้อมูล (หน้า → BE → ชีต/Firebase)

### 4.1 Backend ที่มีอยู่

| BE | ใช้โดย | ยืนยัน |
|---|---|---|
| PORTFOLIO_DB (`AKfycbw…NN`) | หน้า MyAssets ส่วนใหญ่ + IPO + HolyShit | จาก `action=` ในโค้ด |
| MyAssets_Signals (`AKfycb…`) | MyAssets_Analysis | จาก `action=` ในโค้ด |

### 4.2 รายหน้า

| หน้า | BE / action ที่เรียก | Firebase | gviz |
|---|---|---|---|
| index.html | — (หน้าแนะนำ) | — | — |
| MyAssets.html | PORTFOLIO_DB: `bootstrap` · `summary` · `addTrade` · `addThaiTrade` · `addCashflow` | `/realtime` | TASK (ป้าย version) |
| MyAssets_Analysis.html | Signals: `candles` · `fundamentals` · `savefundamental` · `sendfantong` · `summary` · `refresh` | `/realtime` | TASK |
| MyAssets_Cashflow.html | PORTFOLIO_DB: `listCashflow` · `addCashflow` · `updateCashflow` · `listAccounts` | `/realtime` | — |
| MyAssets_Thai.html | PORTFOLIO_DB: `bootstrap` · `addThaiTrade` · `summary` | `/realtime` | — |
| MyAssets_US.html | PORTFOLIO_DB: `bootstrap` · `addTrade` · `summary` | `/realtime` | — |
| MyAssets_Forex.html | PORTFOLIO_DB: `summary` (FX) | `/realtime` | — |
| MyAssets_IPO.html | PORTFOLIO_DB: `getIPOList` · `getIPOChart` · `sendIPOAlert` (ไม่ต้อง token) | — | — |
| MyAssets_HolyShit.html | PORTFOLIO_DB: `hsSummary` · `hsSavePlan` · `hsSendSummary` · `login` · `renewToken` | `/realtime` | — |
| MyAssets_README.html | — (อ่าน TASK ผ่าน gviz) | `/realtime` (แถบราคา) | TASK |
| MyAssets_EA.html | — (static ใน iframe) | — | — |

### 4.3 ชีตใน PORTFOLIO_DB

```
TASK · TRADES · THAI_TRADES · CASHFLOW · ACCOUNTS · SNAPSHOT · CONFIG
ALERTS · REALTIME · SIGNALS · FUNDAMENTALS · HOLYSHIT · FEE_CHECK · Memory
```

- `REALTIME` เป็น HUB ของราคา (PriceSync เขียนทุก 5 นาที)
- `Memory` เป็นทะเบียนคำสั่ง (ไม่ผูก gviz — ไม่แสดงบนเว็บ)

### 4.4 Firebase RTDB

```
/realtime
├── priceMap    ราคา US / TH
├── stats52     low52 / high52
├── fxRate      USD/THB
├── updatedAt   เวลาอัปเดตล่าสุด
└── terminals   ข้อมูล FOREX (MT5)
```

หน้าเว็บอ่าน Firebase แบบ on() listener → ราคาอัปเดตสดโดยไม่ต้องเรียก API ซ้ำ

## 5) จุดเชื่อมโยงพิเศษ

| # | ลักษณะ | รายละเอียด |
|---|---|---|
| 1 | iframe 3 จุด | IPO · HolyShit · EA — โหลดหน้าแยกภายในแท็บ |
| 2 | ปุ่มกลับ | HolyShit → Dashboard · EA → Forex |
| 3 | หน้าไม่มีขาออก | MyAssets_IPO.html (ใช้ภายใน iframe เท่านั้น) |
| 4 | หน้าไม่มีขาเข้า | ไม่มี — หน้า main ทั้ง 7 อยู่ใน nav 7 ปุ่ม · หน้า iframe เข้าทางแท็บของหน้าแม่ |
| 5 | อ้างถึงไฟล์ที่ถูกยุบรวม | `MyAssets_Task.html` ปรากฏเป็น **ข้อความอธิบาย** ใน README (ตาราง + หมายเหตุใน SVG) ไม่ใช่ hyperlink — ไม่เป็น 404 |

## 6) หมายเหตุการตรวจสอบ

| เรื่อง | ผล |
|---|---|
| จำนวนหน้า HTML ในระบบ | 10 (ไม่นับ `index.html` รวมเป็น 11) |
| หน้าอิสระนอกระบบ (ไม่ลิงก์จาก index) | `Future.html` · `M1M_Saving.html` · `9AU_*.html` — **ไม่รวมในแผนผังนี้** ตามที่ตกลง |
| วิธีตรวจซ้ำ | รัน `python D:\#DEV_BOT\DSH\DSH-Tools\site-scan\scan_site.py` แล้วเทียบกับไฟล์นี้ |
| วันที่ตรวจ | 2026-12-07 |

อัปเดต 2026-12-30: `CKD_Lab_Tracker.html` ย้ายไป repo [Au1uzv8/CKD_Lab_Tracker](https://github.com/Au1uzv8/CKD_Lab_Tracker) แล้ว หน้า HTML เดิมคงไว้เป็น redirect ไปหน้าใหม่

*จัดทำโดย DSH · 2026-12-06 · ไฟล์คู่เครื่องอ่าน: `SITE_MAP.json`*
