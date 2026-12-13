# -*- coding: utf-8 -*-
"""SOP flow (swimlane) 9AU Trading Logic 9.7.64 — 4 TAB + 2 Module
รัน: python tools/gen_sop_flow.py
ออก: D:\\#DEV_BOT\\DSH\\SVG\\2026-12-12_SOP_Trading_Logic_V9.7.65.svg
"""
import html
import pathlib

W, H = 3600, 2860
FONT = "Tahoma, 'Sarabun', 'Leelawadee UI', sans-serif"
C = {
    "bg": "#ffffff", "ink": "#111418", "line": "#33393f", "muted": "#5b636b",
    "head": "#d8dcdf", "lane": "#ffffff", "lane_bd": "#111418",
    "box": "#ffffff", "dia": "#ffffff", "chip": "#f2c200",
    "action": "#eef2f5", "stop": "#f4e6e6",
}

parts = []


def esc(s):
    return html.escape(str(s), quote=True)


def fit(lines, w, size, pad=24):
    s = size
    for _ in range(14):
        widest = max((len(x) for x in lines), default=0)
        if widest * s * 0.62 <= (w - pad):
            return s
        s -= 0.5
    return s


def txt(cx, cy, lines, size, fill=None, weight="normal", anchor="middle"):
    fill = fill or C["ink"]
    n = len(lines)
    lh = size + 6
    y0 = cy - (n - 1) * lh / 2 + size * 0.35
    for i, ln in enumerate(lines):
        parts.append(
            f'<text x="{cx}" y="{y0 + i * lh:.1f}" font-family="{FONT}" font-size="{size}" '
            f'font-weight="{weight}" fill="{fill}" text-anchor="{anchor}">{esc(ln)}</text>'
        )


counter = {"n": 0}


def chip(x, y, n=None):
    if n is None:
        counter["n"] += 1
        n = counter["n"]
    parts.append(
        f'<rect x="{x}" y="{y}" width="34" height="24" rx="3" fill="{C["chip"]}" stroke="{C["ink"]}" stroke-width="1"/>'
    )
    parts.append(
        f'<text x="{x + 17}" y="{y + 17}" font-family="{FONT}" font-size="14" font-weight="bold" '
        f'fill="{C["ink"]}" text-anchor="middle">{n}</text>'
    )
    return n


def box(cx, y, w, h, lines, size=16, fill=None, num=True, stroke=None):
    x = cx - w / 2
    parts.append(
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill or C["box"]}" '
        f'stroke="{stroke or C["ink"]}" stroke-width="1.8"/>'
    )
    if num:
        chip(x + 8, y + 7)
    txt(cx, y + h / 2 + (6 if num else 0), lines, fit(lines, w, size))


def diamond(cx, y, w, h, lines, size=15):
    x = cx - w / 2
    parts.append(
        f'<polygon points="{cx},{y} {x + w},{y + h / 2} {cx},{y + h} {x},{y + h / 2}" '
        f'fill="{C["dia"]}" stroke="{C["ink"]}" stroke-width="2"/>'
    )
    txt(cx, y + h / 2, lines, fit(lines, w * 0.6, size))


def arrow(points, dash=False, width=1.8):
    d = " ".join(("M" if i == 0 else "L") + f"{p[0]},{p[1]}" for i, p in enumerate(points))
    dash_attr = ' stroke-dasharray="7 6"' if dash else ""
    parts.append(
        f'<path d="{d}" fill="none" stroke="{C["line"]}" stroke-width="{width}"{dash_attr} marker-end="url(#ah)"/>'
    )


def label(x, y, s, size=14, italic=True):
    st = ' font-style="italic"' if italic else ""
    parts.append(
        f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}"{st} fill="{C["ink"]}" '
        f'text-anchor="middle">{esc(s)}</text>'
    )


def note(cx, y, lines, size=14):
    for i, ln in enumerate(lines):
        parts.append(
            f'<text x="{cx}" y="{y + i * 24}" font-family="{FONT}" font-size="{size}" '
            f'fill="{C["muted"]}" text-anchor="middle">{esc(ln)}</text>'
        )


# ───────── header ─────────
parts.append(f'<rect x="0" y="0" width="{W}" height="{H}" fill="{C["bg"]}"/>')
parts.append(
    f'<text x="40" y="60" font-family="{FONT}" font-size="34" font-weight="bold" fill="{C["ink"]}">'
    "การคัดกรองและตัดสินใจเทรด (SOP) — 9AU Portfolio v9.7.65</text>"
)
parts.append(
    f'<text x="40" y="96" font-family="{FONT}" font-size="18" fill="{C["muted"]}">'
    "4 TAB วิเคราะห์ → รวมแผน → DAY TRADE : ทุกกล่องมีลำดับ · ทุกเพชรคือจุดตัดสินใจ (ใช่ = ไปตามลูกศรหลัก · ไม่ = แยกออกด้านข้าง)</text>"
)
parts.append(
    f'<text x="40" y="134" font-family="{FONT}" font-size="16" fill="{C["muted"]}">'
    "ที่มา: PORTFOLIO_DB_Code_V9.7.65.gs · ENGINE_Signals.gs · ENGINE_Fundamental.gs 9.7.56 · ค่าจริง API 2026-12-12 19:43 · หน้า 1/1</text>"
)

# ───────── band A lanes ─────────
lanes = [
    ("1) เทคนิค", "ENGINE_Signals · SIGNALS", 30),
    ("2) พื้นฐาน / MOAT", "ENGINE_Fundamental 9.7.56", 910),
    ("3) IPO", "F3 + C1–C5 · fibMin 40", 1790),
    ("4) HS + RR", "hsEvalItem_ + rrFiboPlan_", 2670),
]
LANE_W = 860
A_TOP = 170
A_BOT = 2010
for title, sub, lx in lanes:
    parts.append(
        f'<rect x="{lx}" y="{A_TOP}" width="{LANE_W}" height="{A_BOT - A_TOP}" fill="{C["lane"]}" '
        f'stroke="{C["lane_bd"]}" stroke-width="2"/>'
    )
    parts.append(
        f'<rect x="{lx}" y="{A_TOP}" width="{LANE_W}" height="64" fill="{C["head"]}" stroke="{C["ink"]}" stroke-width="2"/>'
    )
    parts.append(
        f'<text x="{lx + LANE_W / 2}" y="{A_TOP + 30}" font-family="{FONT}" font-size="21" font-weight="bold" '
        f'fill="{C["ink"]}" text-anchor="middle">{esc(title)}</text>'
    )
    parts.append(
        f'<text x="{lx + LANE_W / 2}" y="{A_TOP + 54}" font-family="{FONT}" font-size="12" fill="{C["muted"]}" '
        f'text-anchor="middle">{esc(sub)}</text>'
    )

MAIN_W = 470
BR_W = 264


def run_lane(lx, nodes, start_y=250, bottom=1950):
    """nodes: ('box',[lines][,fill]) | ('d',[lines],branch,label)"""
    cx = lx + 270
    bx = lx + 690
    heights = []
    for spec in nodes:
        if spec[0] == 'box':
            lines = spec[1]
            heights.append(max(84, 30 + (len(lines) - 1) * 24))
        else:
            heights.append(108)
    n = len(nodes)
    total = sum(heights)
    gap = 24 if n < 2 else max(18, min(72, (bottom - start_y - total) / (n - 1)))
    y = start_y
    prev_bottom = None
    for spec, h in zip(nodes, heights):
        if spec[0] == 'box':
            fill = C['action'] if len(spec) > 2 and spec[2] == 'action' else C['box']
            box(cx, y, MAIN_W, h, spec[1], fill=fill, num=(len(spec) <= 2))
            if prev_bottom is not None:
                arrow([(cx, prev_bottom), (cx, y)])
            prev_bottom = y + h
            y = prev_bottom + gap
        else:
            _, lines, br_text, blab = spec
            blab = blab or 'ไม่'
            diamond(cx, y, MAIN_W - 40, h, lines)
            if prev_bottom is not None:
                arrow([(cx, prev_bottom), (cx, y)])
            label(cx + 26, y + h + 16, 'ไม่' if blab == 'ใช่' else 'ใช่')
            prev_bottom = y + h
            y = prev_bottom + gap
            if br_text:
                bh = max(64, 24 + (len(br_text) - 1) * 22)
                by = y - gap - (bh - h) / 2
                box(bx, by, BR_W, bh, br_text, size=14, fill=C['action'], num=False)
                arrow([(cx + (MAIN_W - 40) / 2, y - gap - h / 2), (bx - BR_W / 2, by + bh / 2)])
                label(cx + (MAIN_W - 40) / 2 + 30, y - gap - h / 2 - 12, blab)
    return prev_bottom


# lane 1
n1 = [
    ("box", ["เริ่มรอบ: กดสแกน → action=refresh", "ดึงราคา 2 ปีทุกตัวที่เคยซื้อ (Yahoo)"]),
    ("box", ["ตัดแท่งที่ยังไม่ปิดออก (dropInProgressBar_)"]),
    ("d", ["แท่งข้อมูล ≥ 37 ?"], ["NO_DATA", "ไม่ตัดสิน"], None),
    ("box", ["คำนวณ SMA20 · EMA20/50/200 · RSI14 Wilder", "MACD 12/26/9 · BB 20/2 · ATR14 · VolMA20"]),
    ("box", ["ให้คะแนน 5 ข้อ: Trend · RSI 50–<70", "MACD hist>0 และสูงกว่าแท่งก่อน · close ≥ BB mid", "Volume ≥ 1.0 × SMA20"]),
    ("d", ["Death cross ?", "(EMA50 ตัดลง EMA200 ภายใน 3 แท่ง)"], ["SELL_SIGNAL", "P3 · death cross"], "ใช่"),
    ("d", ["ผ่านครบ 5 ข้อ ?"], ["BUY_CONFIRMED", "P1"], "ใช่"),
    ("d", ["ผ่าน 4 ข้อ + Trend ?"], ["BUY_PENDING", "P1"], "ใช่"),
    ("box", ["ที่เหลือ: SetupA (P2) · RSI≥70 OVERBOUGHT (P3)", "RSI≤35 OVERSOLD (P2/P3) · Reversal · Fading"]),
    ("box", ["SL = ราคา − 1.5×ATR · TP = ราคา + 2R", "เขียน SIGNALS + cooldown 5 วันต่อรหัส"]),
    ("box", ["ผลลัพธ์: SIGNALS 19 แถว · P1/P2/P3", "SL/TP + cooldown 5 วัน"], "action"),
]
b1 = run_lane(30, n1)
arrow([(300, b1), (300, 2010)])

# lane 2
n2 = [
    ("box", ["อ่านแท็บ FUNDAMENTALS (แหล่งจริงแหล่งเดียว)"]),
    ("d", ["ข้อมูลใหม่ภายใน 7 วัน ?"], ["เตือนข้อมูลเก่า", "ยังใช้ค่าเดิม"], None),
    ("d", ["MOAT Source = MANUAL ?"], ["ใช้ค่า override", "17 ตัว · ข้ามคำนวณ"], "ใช่"),
    ("box", ["หุ้น 5 เงื่อนไข: EPS>0 · 0<P/E≤25 · 0<Beta<1.0", "0<P/B≤3 · ปันผล ≥ 1%"]),
    ("box", ["ETF 5 เงื่อนไข: 1Y>0 · 1Y>Category", "3Y>0 · 3Y>Category · 3Y>5%"]),
    ("box", ["นับคะแนน 0–5 → Wide 4–5 · Narrow 3", "Mixed 2 · Weak 0–1"]),
    ("d", ["ดึงข้อมูลไม่ได้ ?"], ["carry-forward", "คงค่าเดิม · ห้ามลดเป็น 0"], None),
    ("d", ["Status = CLOSED ?"], ["ตัดออก", "planner + HS"], None),
    ("box", ["MOAT พร้อมใช้ → ส่ง planner และ HS"]),
    ("box", ["ผลลัพธ์: FUNDAMENTALS 27 แถว", "ACTIVE 20 · CLOSED 7 · MANUAL 17"], "action"),
]
b2 = run_lane(910, n2)
arrow([(1180, b2), (1180, 2010)])

# lane 3
n3 = [
    ("box", ["อ่าน IPO list → ดึงกราฟ → ตัดแท่งก่อนวัน IPO"]),
    ("box", ["ยอดอ้างอิง = high สูงสุด 40 แท่งแรก (peakWin 40)"]),
    ("d", ["C1 ราคา < ราคา IPO ?"], ["NONE", "ไม่เข้าเกณฑ์"], None),
    ("d", ["C2 dd จากยอด ≥ 40% ?"], ["WATCH", "รอราคาลงอีก"], None),
    ("d", ["C3 RSI(9) เคย <30 แล้วกลับขึ้น >35", "หรือ C4 MACD divergence ?"], ["ZONE", "ยังไม่กลับตัว"], None),
    ("box", ["SETUP = C1+C2+(C3 หรือ C4) ผ่าน"]),
    ("d", ["C5 low 3 แท่ง ≥ low 10 แท่งก่อน", "และปิดสูงกว่าแท่งก่อน ?"], ["คง SETUP", "ยังไม่ครบ C5"], None),
    ("box", ["TRIGGER = ครบ C1–C5"]),
    ("box", ["ด่านคัด: ADV20 · RSI ≤70 · ≤5% ADV20", "≤1 ไม้/สัปดาห์ · ≤2 ตัวถือพร้อมกัน"]),
    ("box", ["เขียน IPO_STATE + fib50/fib618", "BE เป็นผู้เขียนฝ่ายเดียว"]),
    ("box", ["ผลลัพธ์: IPO_STATE 24 ตัว", "ZONE 5 · WATCH 9 · NONE 10"], "action"),
]
b3 = run_lane(1790, n3)
arrow([(2060, b3), (2060, 2010)])

# lane 4
n4 = [
    ("box", ["อ่าน TRADES/THAI_TRADES + ทุนเฉลี่ย", "MOAT จาก FUNDAMENTALS"]),
    ("d", ["แท่งข้อมูล ≥ 30 ?"], ["ข้าม", "ข้อมูลไม่พอ"], None),
    ("d", ["Status = CLOSED ?"], ["ข้าม", "ปิดสถานะแล้ว"], None),
    ("d", ["MOAT ≥ 4 ?"], ["ไม่ถึง P1–P3", ""], None),
    ("d", ["RSI ≤ 45 ?"], ["ไม่ถึง P1/P2", "ไปตรวจ P3 (ข้อ 10–11)"], None),
    ("d", ["ราคา < EMA50 ?"], ["ไม่ถึง P1/P2", "ไปตรวจ P3 (ข้อ 10–11)"], None),
    ("d", ["MACD < Signal ?"], ["P2 WATCH_BUY", "ยังไม่ใช่ P1"], None),
    ("d", ["dd = (ราคา − ทุน) / ทุน ≤ −5% ?"], ["P2 WATCH_BUY", "ขาดทุนไม่ถึงเกณฑ์"], None),
    ("box", ["P1 = ครบทุกข้อ → BUY"]),
    ("d", ["RSI ≥ 70 ?"], ["P3 OVERBOUGHT", ""], None),
    ("d", ["ราคา ≤ EMA200 และ RSI ≤ 35 ?"], ["P3 DOWNTREND", ""], None),
    ("box", ["RR (US): ราคา ≥ sell → Fibo 50–68%", "ของขาเด้งล่าสุด"]),
    ("d", ["rebuy ≤ sell × 0.95 ?"], ["ข้าม RR", "ใช้ราคาชีตแทน"], None),
    ("box", ["ส่ง verdict + RR เข้า planner"]),
]
b4 = run_lane(2670, n4)
arrow([(2940, b4), (2940, 2010)])

# ───────── input bus ─────────
parts.append(
    f'<rect x="30" y="2016" width="3540" height="44" fill="{C["head"]}" stroke="{C["ink"]}" stroke-width="2"/>'
)
parts.append(
    f'<text x="1800" y="2045" font-family="{FONT}" font-size="17" font-weight="bold" fill="{C["ink"]}" '
    f'text-anchor="middle">MOAT · เทคนิค (SIGNALS) · IPO level · HS verdict · RR · REALTIME · FX · WATCHLIST  →  ส่งเข้า planner</text>'
)

# ───────── band B ─────────
parts.append(
    f'<text x="40" y="2100" font-family="{FONT}" font-size="22" font-weight="bold" fill="{C["ink"]}">'
    "5) รวมแผน + ตัดสิน (rebalancePlan_ · BE)</text>"
)
parts.append(
    f'<text x="820" y="2100" font-family="{FONT}" font-size="15" fill="{C["muted"]}">'
    "เพดาน 3 แผน/รอบ · EXIT ≤2/วัน · กันซ้ำวันเดียวกัน (HS 7 วัน) · IPO 1 ไม้/สัปดาห์</text>"
)

B_MAIN_Y, B_MAIN_H = 2120, 120
B_BR_Y, B_BR_H = 2280, 92
bx_centers = [250 + i * 444 for i in range(8)]

b_nodes = [
    ("box", ["รับข้อมูลจาก 4 engine + REALTIME"]),
    ("d", ["netWorth > 0 ?"], ["หยุด", "ไม่คำนวณสัดส่วน"], "ไม่"),
    ("d", ["RR: ราคา ≥ ราคาขาย", "(สหรัฐเท่านั้น) ?"], ["EXIT + BUY RR", "ใช้ 2 คิว · EXIT ≤2/วัน"], "ใช่"),
    ("d", ["สัดส่วนตลาดเกินเป้า ≥ tol ?"], ["TRIM", "ขายตัวมูลค่ามากสุด"], "ใช่"),
    ("d", ["ขาดเป้า และมี IPO ZONE+", "ในตลาดนี้ ?"], ["BUY IPO", "≤10% nw · ≤5% ADV20"], "ใช่"),
    ("d", ["WATCHLIST ราคา ≤ เป้าซื้อ", "ไม่ CLOSED · tech ≠ SELL ?"], ["BUY ตาม MOAT", "MOAT→tech→priority→gap"], "ใช่"),
    ("d", ["เพดาน 3 แผน / ซ้ำวันนี้ ?"], ["หยุดสร้างแผน", "รอรอบถัดไป"], "ใช่"),
    ("box", ["สร้างแผน PLANNED + note [AUTO:RR|IPO|RB]"]),
]
prev = None
for i, spec in enumerate(b_nodes):
    kind = spec[0]
    lines = spec[1]
    br = spec[2] if len(spec) > 2 else None
    blab = spec[3] if len(spec) > 3 else "ไม่"
    cx = bx_centers[i]
    if kind == "box":
        h = 110
        box(cx, B_MAIN_Y, 400, h, lines, size=17)
        if prev is not None:
            arrow([(prev, B_MAIN_Y + 55), (cx - 200, B_MAIN_Y + 55)])
        prev = cx + 200
        continue
    diamond(cx, B_MAIN_Y, 380, B_MAIN_H, lines, size=15)
    if prev is not None:
        arrow([(prev, B_MAIN_Y + 60), (cx - 190, B_MAIN_Y + 60)])
    label(cx + 120, B_MAIN_Y + 38, "ใช่" if blab == "ไม่" else "ไม่")
    label(cx + 16, B_MAIN_Y + B_MAIN_H + 26, blab)
    bh = 84
    box(cx, B_BR_Y, 360, bh, br, size=14, fill=C["action"], num=False)
    arrow([(cx, B_MAIN_Y + B_MAIN_H), (cx, B_BR_Y)])
    prev = cx + 190

# arrow bus → first cell
arrow([(180, 2060), (180, B_MAIN_Y)])

# ───────── band C ─────────
parts.append(
    f'<text x="40" y="2440" font-family="{FONT}" font-size="22" font-weight="bold" fill="{C["ink"]}">'
    "6) DAY TRADE PROCESS → PLANNED</text>"
)
parts.append(
    f'<text x="760" y="2440" font-family="{FONT}" font-size="15" fill="{C["muted"]}">'
    "พี่อูเป็นผู้ตัดสินรายไม้ · 1 ข้อความต่อรอบ (08:45 ไทย · 20:15 สหรัฐ)</text>"
)

C_MAIN_Y, C_MAIN_H = 2472, 120
C_BR_Y, C_BR_H = 2630, 92
cx_centers = [260 + i * 500 for i in range(7)]
c_nodes = [
    ("box", ["รับแผน PLANNED จาก planner"]),
    ("d", ["วันหยุด / นอกเวลาเทรด ?"], ["เขียน plan แต่ไม่ส่ง digest"], True),
    ("box", ["คำนวณขนาดไม้: Tier C ≤10% nw", "≤5% ADV20 · lot ไทย 100 หุ้น"]),
    ("box", ["บันทึก DAY_TRADE = PLANNED", "deadline = วันนี้"]),
    ("d", ["พี่อูอนุมัติรายไม้ ?"], ["RECORDED + TRADES/ACCOUNT"], True),
    ("box", ["รวม 1 ข้อความ Telegram ต่อรอบ"]),
    ("end", ["จบรอบ B"]),
]
prev = None
for i, spec in enumerate(c_nodes):
    cx = cx_centers[i]
    kind = spec[0]
    if kind == "box":
        box(cx, C_MAIN_Y, 420, 110, spec[1], size=16)
        if prev is not None:
            arrow([(prev, C_MAIN_Y + 55), (cx - 210, C_MAIN_Y + 55)])
        prev = cx + 210
    elif kind == "d":
        diamond(cx, C_MAIN_Y, 380, C_MAIN_H, spec[1], size=15)
        if prev is not None:
            arrow([(prev, C_MAIN_Y + 60), (cx - 190, C_MAIN_Y + 60)])
        label(cx + 120, C_MAIN_Y + 38, "ไม่")
        label(cx + 16, C_MAIN_Y + C_MAIN_H + 26, "ใช่")
        box(cx, C_BR_Y, 380, C_BR_H, spec[2], size=14, fill=C["action"], num=False)
        arrow([(cx, C_MAIN_Y + C_MAIN_H), (cx, C_BR_Y)])
        prev = cx + 190
    else:
        parts.append(
            f'<circle cx="{cx}" cy="{C_MAIN_Y + 55}" r="52" fill="#ffffff" stroke="{C["ink"]}" stroke-width="2.5"/>'
        )
        txt(cx, C_MAIN_Y + 55, ["จบ", "B"], 18, weight="bold")
        if prev is not None:
            arrow([(prev, C_MAIN_Y + 55), (cx - 52, C_MAIN_Y + 55)])

# arrow planner → band C
arrow([(bx_centers[-1], B_MAIN_Y + 110), (bx_centers[-1], 2408),
       (cx_centers[0], 2408), (cx_centers[0], C_MAIN_Y)])

# ───────── footer notes ─────────
notes = [
    "กติกาที่ใช้ตัดสิน: MOAT แหล่งเดียว FUNDAMENTALS · เทคนิคเป็นตัวตัด SELL และตัวเรียงลำดับ ไม่ใช่เงื่อนไขบังคับซื้อ · IPO ไม่ตรวจ MOAT/เทคนิค",
    "HS dd คิดเทียบทุนเฉลี่ย ไม่เทียบยอดสูง · Fib ที่ปรับได้คือ ipoFibMin (40 หรือ 50 · ปัจจุบัน 40 · รีวิวหลัง 1 สัปดาห์) · RR ใช้ Fibo 50–68%",
    "CLOSED = ตัดทุกเส้นทาง · ข้อมูลพื้นฐานที่ดึงไม่ได้ให้คงค่าเดิม ห้ามลด MOAT เป็น 0 · กันซ้ำวันเดียวกัน (HS กัน 7 วัน) · เพดาน 3 แผน",
]
for i, n in enumerate(notes):
    parts.append(
        f'<text x="40" y="{2780 + i * 26}" font-family="{FONT}" font-size="14" fill="{C["muted"]}">{esc(n)}</text>'
    )

svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
    '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" '
    'orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#33393f"/></marker></defs>'
    + "".join(parts)
    + "</svg>"
)

out = pathlib.Path(r"D:\#DEV_BOT\DSH\SVG\2026-12-12_SOP_Trading_Logic_V9.7.65.svg")
out.write_text(svg, encoding="utf-8")
print("wrote", out, len(svg), "bytes")
