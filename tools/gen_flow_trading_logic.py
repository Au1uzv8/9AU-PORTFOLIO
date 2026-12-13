# -*- coding: utf-8 -*-
"""สร้างผัง Flow Trading Logic 9AU (as-built 9.7.64) เป็น SVG
รัน: python tools/gen_flow_trading_logic.py
ออก: D:\\#DEV_BOT\\DSH\\SVG\\2026-12-12_Trading_Logic_Flow_V9.7.64.svg
"""
import html
import pathlib

W, H = 1600, 2010
FONT = "Tahoma, 'Sarabun', 'Leelawadee UI', sans-serif"
C = {
    "bg": "#0f1720", "lane": "#16202b", "lane_head": "#1f2c3a",
    "box": "#1b3550", "box_st": "#24476b", "dia": "#3a2f16", "dia_st": "#8a6a1f",
    "ok": "#123a2a", "ok_st": "#2f7d5b", "stop": "#3a1a20", "stop_st": "#8a3040",
    "text": "#e8eef5", "muted": "#9fb2c6", "line": "#7d93a8",
}

parts = []


def esc(s):
    return html.escape(s, quote=True)


def text_lines(cx, cy, lines, size=15, fill=None, weight="normal"):
    fill = fill or C["text"]
    n = len(lines)
    lh = size + 5
    y0 = cy - (n - 1) * lh / 2 + size * 0.35
    for i, ln in enumerate(lines):
        parts.append(
            f'<text x="{cx}" y="{y0 + i * lh:.1f}" font-family="{FONT}" font-size="{size}" '
            f'font-weight="{weight}" fill="{fill}" text-anchor="middle">{esc(ln)}</text>'
        )


def fit_size(lines, w, size, pad=18):
    """ลดขนาดฟอนต์จนกว่าข้อความยาวสุดจะพอดีกับความกว้าง (ประมาณอักษรละ 0.56em)"""
    s = size
    for _ in range(12):
        widest = max((len(ln) for ln in lines), default=0)
        if widest * s * 0.56 <= (w - pad):
            return s
        s -= 0.5
    return s


def box(cx, y, w, h, lines, fill=C["box"], stroke=C["box_st"], size=15):
    x = cx - w / 2
    parts.append(
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="{fill}" stroke="{stroke}" stroke-width="1.6"/>'
    )
    text_lines(cx, y + h / 2, lines, size=fit_size(lines, w, size))


def diamond(cx, y, w, h, lines, size=14):
    x = cx - w / 2
    pts = f"{cx},{y} {x + w},{y + h / 2} {cx},{y + h} {x},{y + h / 2}"
    parts.append(
        f'<polygon points="{pts}" fill="{C["dia"]}" stroke="{C["dia_st"]}" stroke-width="1.8"/>'
    )
    text_lines(cx, y + h / 2, lines, size=fit_size(lines, w * 0.62, size))


def arrow(points, color=None, dash=False):
    color = color or C["line"]
    d = " ".join(("M" if i == 0 else "L") + f"{p[0]},{p[1]}" for i, p in enumerate(points))
    dash_attr = ' stroke-dasharray="6 5"' if dash else ""
    parts.append(
        f'<path d="{d}" fill="none" stroke="{color}" stroke-width="1.8"{dash_attr} marker-end="url(#ah)"/>'
    )


def lane(x, y, w, h, title, sub=""):
    parts.append(
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="12" fill="{C["lane"]}" stroke="#25333f"/>'
    )
    parts.append(
        f'<rect x="{x}" y="{y}" width="{w}" height="42" rx="12" fill="{C["lane_head"]}"/>'
    )
    parts.append(
        f'<text x="{x + w / 2}" y="{y + 27}" font-family="{FONT}" font-size="17" font-weight="bold" '
        f'fill="{C["text"]}" text-anchor="middle">{esc(title)}</text>'
    )
    if sub:
        parts.append(
            f'<text x="{x + w / 2}" y="{y + 60}" font-family="{FONT}" font-size="13" '
            f'fill="{C["muted"]}" text-anchor="middle">{esc(sub)}</text>'
        )


# ---------- header ----------
parts.append(f'<rect x="0" y="0" width="{W}" height="{H}" fill="{C["bg"]}"/>')
parts.append(
    f'<text x="40" y="52" font-family="{FONT}" font-size="26" font-weight="bold" fill="{C["text"]}">'
    "9AU Trading Logic — ผังตัดสินใจ 4 Engine (as-built 9.7.64)</text>"
)
parts.append(
    f'<text x="40" y="80" font-family="{FONT}" font-size="14" fill="{C["muted"]}">'
    "เพชร = จุดตัดสินใจ · กล่อง = การคำนวณ/ผลลัพธ์ · เส้นประ = ทางที่ถูกตัดออก · ตรวจเมื่อ 2026-12-12 19:50</text>"
)

# ---------- lanes ----------
lane(20, 100, 370, 830, "1) เทคนิค", "ENGINE_Signals.gs")
lane(400, 100, 370, 830, "2) พื้นฐาน / MOAT", "ENGINE_Fundamental.gs 9.7.56")
lane(780, 100, 370, 830, "3) IPO", "F3 + C1–C5 · fibMin 40")
lane(1160, 100, 420, 830, "4) HS + RR", "hsEvalItem_ ตัวเดียว")

# lane 1
x1 = 205
box(x1, 180, 320, 62, ["SIGNALS: กดสแกน → BE action=refresh", "ตัดแท่งที่ยังไม่ปิดก่อนคำนวณ"], size=14)
diamond(x1, 262, 300, 90, ["แท่งข้อมูล >= 37 ?"])
box(x1, 372, 320, 86, ["EMA20/50/200 · RSI14 Wilder · MACD12/26/9", "BB20/2 · ATR14 · VolMA20"], size=13)
box(x1, 478, 320, 86, ["ให้คะแนน 5 ข้อ: Trend · RSI 50–<70", "MACD hist>0 และขึ้น · close≥BB mid · Vol≥1x"], size=13)
diamond(x1, 584, 300, 96, ["ผ่านครบ 5 ข้อ", "หรือ 4 ข้อ + Trend ?"])
box(x1, 700, 320, 96, ["ลำดับตัดสิน: Death cross → SELL", "5/5 → BUY_CONFIRMED · 4/5 → BUY_PENDING (P1)", "SetupA / RSI≥70 / RSI≤35 …"], size=12.5)
box(x1, 812, 320, 96, ["เขียน SIGNALS + cooldown 5 วัน", "SL = −1.5 ATR · TP = +2R", "ส่งเข้า planner เป็นเงื่อนไขเสริม"], size=13)

arrow([(x1, 242), (x1, 262)])
arrow([(x1, 352), (x1, 372)])
arrow([(x1, 458), (x1, 478)])
arrow([(x1, 564), (x1, 584)])
arrow([(x1, 680), (x1, 700)])
arrow([(x1, 796), (x1, 812)])
arrow([(x1 + 150, 308), (x1 + 168, 308), (x1 + 168, 214), (x1 + 160, 214)], color=C["stop_st"], dash=True)
parts.append(
    f'<text x="{x1 + 172}" y="300" font-family="{FONT}" font-size="11" fill="{C["muted"]}">ไม่พอ</text>'
)

# lane 2
x2 = 585
box(x2, 180, 320, 62, ["FUNDAMENTALS (แหล่งจริงแหล่งเดียว)", "27 แถว · ACTIVE 20 · CLOSED 7"], size=13)
diamond(x2, 262, 300, 86, ["ข้อมูลใหม่ภายใน 7 วัน ?"])
box(x2, 368, 320, 96, ["หุ้น 5 ข้อ: EPS>0 · P/E≤25 · Beta<1", "P/B≤3 · ปันผล≥1%", "ETF 5 ข้อ: 1Y/3Y ชนะCategory · 3Y>5%"], size=12.5)
diamond(x2, 484, 300, 84, ["มี MANUAL override ?"])
box(x2, 588, 320, 78, ["MOAT 0–5 → Wide / Narrow / Mixed / Weak"], size=13)
diamond(x2, 686, 300, 84, ["Status = CLOSED ?"])
box(x2, 790, 320, 70, ["MOAT พร้อมใช้กับ planner และ HS"], size=13)

arrow([(x2, 242), (x2, 262)])
arrow([(x2, 348), (x2, 368)])
arrow([(x2, 464), (x2, 484)])
arrow([(x2, 568), (x2, 588)])
arrow([(x2, 666), (x2, 686)])
arrow([(x2, 770), (x2, 790)])
arrow([(x2, 770), (x2 + 168, 770), (x2 + 168, 790)], color=C["stop_st"], dash=True)
parts.append(
    f'<text x="{x2 + 172}" y="762" font-family="{FONT}" font-size="11" fill="{C["muted"]}">ตัดออก</text>'
)

# lane 3
x3 = 965
box(x3, 180, 320, 62, ["IPO_STATE (BE เขียนฝ่ายเดียว)", "ZONE 5 · WATCH 9 · NONE 10"], size=13)
diamond(x3, 262, 300, 86, ["C1 ราคา < ราคา IPO ?"])
diamond(x3, 358, 300, 96, ["C2 dd จากยอด 40 แท่งแรก", ">= fibMin 40% ?"])
diamond(x3, 464, 300, 96, ["C3 RSI กลับตัว หรือ C4", "MACD divergence ?"])
diamond(x3, 570, 300, 86, ["C5 low 3 แท่งยืนเหนือ", "low 10 แท่งก่อน ?"])
box(x3, 668, 320, 86, ["ระดับ: WATCH → ZONE → SETUP → TRIGGER", "ด่านคัด: ADV20 · RSI≤70 · ≤5% ADV20"], size=12.5)
box(x3, 768, 320, 92, ["ปรับกติกาได้ที่ชีต CONFIG", "fibMin 40 (ดูผล 1 สัปดาห์) · fibDeep 61.8", "peakWin 40 · rsiP 9 · pivot 3"], size=12.5)

arrow([(x3, 242), (x3, 262)])
arrow([(x3, 348), (x3, 358)])
arrow([(x3, 454), (x3, 464)])
arrow([(x3, 560), (x3, 570)])
arrow([(x3, 656), (x3, 668)])
arrow([(x3, 754), (x3, 768)])
arrow([(x3 + 150, 305), (x3 + 168, 305), (x3 + 168, 211), (x3 + 160, 211)], color=C["stop_st"], dash=True)
parts.append(
    f'<text x="{x3 + 172}" y="297" font-family="{FONT}" font-size="11" fill="{C["muted"]}">NONE</text>'
)

# lane 4
x4 = 1370
box(x4, 175, 380, 62, ["HOLYSHIT + TRADES (ทุนเฉลี่ยต่อตัว)", "RR อ่านราคาขาย/ซื้อคืนจากชีต HOLYSHIT"], size=13)
diamond(x4, 252, 340, 78, ["MOAT >= 4 ?"])
diamond(x4, 344, 340, 82, ["RSI ≤ 45 และ RSI สูงขึ้น ?"])
diamond(x4, 440, 340, 88, ["ใต้ EMA50 และ MACD < Signal ?"])
diamond(x4, 542, 340, 82, ["dd เทียบทุน ≤ −5% ?"])
box(x4, 638, 380, 92, ["P1 = ครบทุกข้อ · P2 = MOAT+RSI+ใต้ EMA50", "P3 = RSI≥70 หรือ ใต้ EMA200 & RSI≤35", "ตัวตัดสินตัวเดียว: hsEvalItem_"], size=12.5)
box(x4, 744, 380, 112, ["RR (สหรัฐ): ราคา ≥ sell → EXIT + BUY คู่กัน", "โซน Fibo 50–68% ของขาเด้งล่าสุด", "ต้องต่ำกว่าราคาขาย ≥5% · ไม่ผ่านใช้ราคาชีต"], size=12.5)

arrow([(x4, 237), (x4, 252)])
arrow([(x4, 330), (x4, 344)])
arrow([(x4, 426), (x4, 440)])
arrow([(x4, 528), (x4, 542)])
arrow([(x4, 624), (x4, 638)])
arrow([(x4, 730), (x4, 744)])
arrow([(x4 + 170, 293), (x4 + 188, 293), (x4 + 188, 206), (x4 + 180, 206)], color=C["stop_st"], dash=True)
parts.append(
    f'<text x="{x4 + 192}" y="285" font-family="{FONT}" font-size="11" fill="{C["muted"]}">ไม่ถึง</text>'
)

# ---------- converge ----------
for cx in (x1, x2, x3, x4):
    arrow([(cx, 906), (cx, 940), (800, 940), (800, 962)])

# ---------- hub ----------
lane(20, 930, 1560, 900, "จุดรวมการตัดสินใจ — rebalancePlan_ (BE) + agentPlan_ (HS scan)", "เพดานร่วม: 3 แผน/รอบ · EXIT ≤2/วัน · กันซ้ำ 7 วัน")

hx = 620
box(800, 962, 1000, 52, ["MOAT · เทคนิค · IPO level · HS verdict เข้าจุดเดียว"], fill=C["lane_head"], stroke="#2b3b4b", size=14)
diamond(hx, 1032, 340, 86, ["netWorth > 0 ?"])
diamond(hx, 1146, 360, 96, ["RR: ราคาถึง sell และ Fibo ผ่าน ?", "(สหรัฐเท่านั้น)"])
diamond(hx, 1270, 340, 86, ["ตลาดเกินเป้าเกิน tol ?"])
diamond(hx, 1384, 360, 96, ["ขาดเป้า และมี IPO", "ZONE ขึ้นไปในตลาดนี้ ?"]) 
diamond(hx, 1508, 380, 104, ["WATCHLIST ถึงเป้าซื้อ", "ไม่ CLOSED · เทคนิคไม่ใช่ SELL ?"])
diamond(hx, 1640, 340, 86, ["เพดานครบ (3 แผน / EXIT 2)", "หรือแผนซ้ำ 7 วัน ?"])
box(800, 1758, 1000, 52, ["DAY_TRADE: แผน PLANNED + note [AUTO:RR | IPO | RB]"], fill=C["ok"], stroke=C["ok_st"], size=14)

for y0, y1 in [(1014, 1032), (1118, 1146), (1242, 1270), (1356, 1384), (1480, 1508), (1612, 1640), (1726, 1758)]:
    arrow([(hx, y0), (hx, y1)])

# exits on the right
exits = [
    (1075, 78, 330, ["หยุด: ไม่คำนวณสัดส่วน"], C["stop"], C["stop_st"]),
    (1194, 82, 480, ["EXIT + BUY RR (ใช้ 2 คิว)"], C["box"], C["box_st"]),
    (1313, 78, 330, ["TRIM ตัวมูลค่ามากสุด"], C["box"], C["box_st"]),
    (1432, 104, 480, ["ด่าน IPO: ≤1 ไม้/สัปดาห์ · ≤2 ตัวถือ",
                      "RSI≤70 · ADV20 · ≤5% ADV20"], C["box"], C["box_st"]),
    (1560, 104, 480, ["BUY เรียง MOAT → tech rank",
                      "→ priority → gap"], C["ok"], C["ok_st"]),
    (1683, 82, 330, ["หยุด: ไม่สร้างแผนเพิ่ม"], C["stop"], C["stop_st"]),
]
for y, hh, w, lines, fill, stroke in exits:
    cx = 1340 if w == 480 else 1180
    box(cx, y, w, hh, lines, fill=fill, stroke=stroke, size=13)
    arrow([(800, y + hh / 2), (cx - w / 2, y + hh / 2)])

# note
parts.append(
    f'<text x="40" y="1888" font-family="{FONT}" font-size="13" fill="{C["muted"]}">'
    "หมายเหตุ: เทคนิคไม่ใช่เงื่อนไขบังคับซื้อ (ใช้ตัด SELL และเรียงลำดับ) · IPO ไม่ตรวจ MOAT/เทคนิค · CLOSED = ตัดทุกเส้นทาง</text>"
)
parts.append(
    f'<text x="40" y="1918" font-family="{FONT}" font-size="13" fill="{C["muted"]}">'
    "ที่มา: PORTFOLIO_DB_Code_V9.7.64.gs · ENGINE_Signals.gs · ENGINE_Fundamental.gs 9.7.56 · ตรวจค่าจริงผ่าน API 2026-12-12 19:43</text>"
)

svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
    "<defs><marker id=\"ah\" viewBox=\"0 0 10 10\" refX=\"9\" refY=\"5\" markerWidth=\"7\" "
    "markerHeight=\"7\" orient=\"auto-start-reverse\">"
    f'<path d="M0,0 L10,5 L0,10 z" fill="{C["line"]}"/></marker></defs>'
    + "".join(parts)
    + "</svg>"
)

out = pathlib.Path(r"D:\#DEV_BOT\DSH\SVG\2026-12-12_Trading_Logic_Flow_V9.7.64.svg")
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(svg, encoding="utf-8")
print("wrote", out, len(svg), "bytes")
