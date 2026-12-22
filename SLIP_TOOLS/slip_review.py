# -*- coding: utf-8 -*-
"""ปิดงานตรวจ — แสดงรายการ reviewStatus=PENDING แล้วยืนยัน/ปฏิเสธ

ใช้:
  python slip_review.py                 # ดูรายการค้าง (dry-run)
  python slip_review.py --approve-all   # ยืนยันทั้งหมด: ล้างธง + สร้าง rotation
  python slip_review.py --approve <id>  # ยืนยันรายการเดียว
  python slip_review.py --reject <id>   # ลบรายการที่ผิด
"""
import io, json, os, ssl, sys, time, urllib.request, urllib.parse
from datetime import datetime

ROOT = r"D:\#DEV_BOT\DSH\9AU-PORTFOLIO"
TOOLS = os.path.join(ROOT, "SLIP_TOOLS")
AUDIT = os.path.join(TOOLS, "review_log.jsonl")
SEC = r"D:\#DEV_BOT\DSH\.secrets\portfolio_token.txt"
API = ("https://script.google.com/macros/s/"
       "AKfycbw_P74pybIzkQ0SSa0RuO8lFgjbgDh5KSerIoL9NcNR1IVAOJ0Jyz3Vb4-khVlsEfNN/exec")

TOK = [l.strip() for l in io.open(SEC, encoding="utf-8") if l.strip() and not l.startswith("#")][0]

def call(action, payload=None):
    q = {"action": action, "token": TOK}
    if payload is not None:
        q["payload"] = json.dumps(payload, ensure_ascii=False)
    u = API + "?" + urllib.parse.urlencode(q)
    req = urllib.request.Request(u, headers={"User-Agent": "DSH-review/1.0"})
    with urllib.request.urlopen(req, timeout=120, context=ssl.create_default_context()) as r:
        d = json.loads(r.read().decode("utf-8"))
    if not d.get("ok"):
        raise RuntimeError(d.get("error"))
    return d.get("data")

def load():
    b = call("bootstrap") or {}
    return b.get("trades") or [], b.get("thaiTrades") or [], b.get("cashflow") or []

def pending_of(rows):
    return [r for r in rows if str(r.get("reviewStatus", "")).upper() == "PENDING"]

def money(r):
    if r.get("netTHB") and float(r.get("netTHB")) > 0:
        return "฿%.2f" % float(r["netTHB"])
    return "$%.2f" % float(r.get("netUSD") or 0)

def show(tr, th, cf):
    pt, pth, pc = pending_of(tr), pending_of(th), pending_of(cf)
    print("รายการรอตรวจ: TRADES %d · THAI_TRADES %d · CASHFLOW %d (รวม %d)" % (
        len(pt), len(pth), len(pc), len(pt) + len(pth) + len(pc)))
    if not (pt or pth or pc):
        print("ไม่มีรายการค้าง — ไม่ต้องทำอะไร")
        return [], [], []
    print("\n%-24s %-6s %-5s %-12s %-10s %-11s %s" % ("id", "ticker", "side", "date", "shares", "amount", "ที่มา"))
    for r in pt + pth:
        print("%-24s %-6s %-5s %-12s %-10s %-11s %s" % (
            r.get("id"), r.get("ticker"), r.get("side"), str(r.get("date"))[:10],
            r.get("shares"), money(r), (r.get("note") or "")[:34]))
    for c in pc:
        print("%-24s %-6s %-5s %-12s %-10s %-11s %s" % (
            c.get("id"), c.get("ticker") or "-", "DIV", str(c.get("date"))[:10],
            "-", "$%.2f" % float(c.get("amountUSD") or 0), (c.get("note") or "")[:34]))
    return pt, pth, pc

def rotation_exists(cf, date, ticker, wallet, typ, amt, field="amountUSD"):
    for c in cf:
        if str(c.get("wallet")) != wallet or str(c.get("type")) != typ: continue
        if str(c.get("ticker") or "").upper() != str(ticker).upper(): continue
        if str(c.get("date"))[:10] != str(date)[:10]: continue
        if abs(float(c.get(field) or 0) - amt) <= 0.02: return True
    return False

def audit(rec):
    # v9.7.4: เขียนลงชีต AUDIT ผ่าน API (ถ้า deploy แล้ว) + เก็บ log ในเครื่อง
    try:
        call("auditAdd", {
            "action": rec.get("action", ""),
            "kind": rec.get("kind", ""),
            "refId": rec.get("id", ""),
            "ticker": rec.get("ticker", ""),
            "detail": rec,
            "source": "slip_review.py",
            "actor": "CLI",
        })
    except Exception as e:
        print("WARN auditAdd: %s" % str(e)[:100])
    with io.open(AUDIT, "a", encoding="utf-8") as f:
        f.write(json.dumps(rec, ensure_ascii=False) + "\n")

def approve(p, cf, do_write):
    """p = (kind, row) ; kind = trade|thai|cash"""
    kind, r = p
    rid = r.get("id")
    if kind == "cash":
        if not do_write: return "จะล้างธงปันผล"
        call("updateCashflow", {"id": rid, "reviewStatus": "OK"})
        audit({"at": datetime.now().isoformat(timespec="seconds"), "action": "approve_div",
               "id": rid, "ticker": r.get("ticker"), "amount": r.get("amountUSD")})
        return "ล้างธงปันผลแล้ว"

    wallet = "sell_usd" if kind == "trade" else "sell_thb"
    typ = "out" if str(r.get("side")) == "BUY" else "in"
    amt = float(r.get("netUSD") or 0) if kind == "trade" else float(r.get("netTHB") or 0)
    made = False
    if amt > 0 and not rotation_exists(cf, r.get("date"), r.get("ticker"), wallet, typ, amt,
                                       "amountUSD" if kind == "trade" else "amountTHB"):
        if do_write:
            call("addCashflow", {
                "date": str(r.get("date"))[:10], "type": typ, "wallet": wallet,
                "category": ("ซื้อหุ้น (USD)" if typ == "out" else "พักเงินขายหุ้น (USD)")
                            if kind == "trade" else
                            ("ซื้อหุ้น (฿)" if typ == "out" else "พักเงินขายหุ้น (฿)"),
                "ticker": r.get("ticker"),
                "amountUSD": amt if kind == "trade" else 0,
                "amountTHB": 0 if kind == "trade" else amt,
                "note": "rotation จากการยืนยันสลิป · " + str(rid),
                "reviewStatus": "OK",
            })
        made = True
    if not do_write:
        return "จะล้างธง%s" % (" + สร้าง rotation" if made else " (มี rotation แล้ว)")
    if kind == "trade":
        call("updateTrade", {"id": rid, "reviewStatus": "OK"})
    else:
        up = {
            "id": rid, "ticker": r.get("ticker"), "side": r.get("side"),
            "shares": r.get("shares"), "price": r.get("price"),
            "date": str(r.get("date"))[:10], "reviewStatus": "OK",
        }
        # v9.7.85 — สลิปคือความจริง: ถ้าแถวนี้ใช้ค่าธรรมเนียมจากสลิป ให้ส่ง feeOverride กลับไปด้วย
        # (ไม่ส่ง = updateThaiTrade จะคำนวณค่าธรรมเนียมใหม่ทับค่าสลิป)
        if str(r.get("feeRule", "")).startswith("slip"):
            up["feeOverride"] = {
                "commission": r.get("commission"), "clearingFee": r.get("clearingFee"),
                "setFee": r.get("setFee"), "tsdFee": r.get("tsdFee"), "regFee": r.get("regulatoryFee"),
                "vat": r.get("vat"), "totalFee": r.get("totalFee"), "netTHB": r.get("netTHB"),
                "isFreeTrade": r.get("isFreeTrade"), "feeRule": r.get("feeRule"),
            }
        call("updateThaiTrade", up)
    audit({"at": datetime.now().isoformat(timespec="seconds"), "action": "approve_trade",
           "kind": kind, "id": rid, "ticker": r.get("ticker"), "side": r.get("side"),
           "amount": amt, "rotation_created": made})
    return "ล้างธงแล้ว" + (" + สร้าง rotation" if made else "")

def main():
    args = sys.argv[1:]
    tr, th, cf = load()
    pt, pth, pc = show(tr, th, cf)
    jobs = [("trade", r) for r in pt] + [("thai", r) for r in pth] + [("cash", c) for c in pc]

    # SLIP_VALID: ย้ายเฉพาะเมื่อไม่มีรายการรออนุมัติเหลืออยู่เลย
    def finalize_files():
        try:
            import slip_flow
            res = slip_flow.finalize(pending_total=len(jobs))
            if res.get("skipped"):
                print("\nไม่ย้ายไฟล์: %s" % res["skipped"])
                return
            for name, ok, info in res.get("moved", []):
                print(("  ย้ายเข้า SLIP_VALID: %-34s -> %s" % (name, info)) if ok
                      else ("  ย้ายไม่สำเร็จ: %-34s %s" % (name, info)))
            if res.get("moved"):
                print("รวมย้าย %d ไฟล์" % len(res["moved"]))
        except Exception as e:
            print("WARN finalize: %s" % str(e)[:100])

    if not jobs:
        if "--finalize" in args:
            finalize_files()
        return

    if "--approve-all" in args:
        print("\nยืนยันทั้งหมด %d รายการ..." % len(jobs))
        for j in jobs:
            print("  %-24s %s" % (j[1].get("id"), approve(j, cf, True)))
            time.sleep(0.3)
        jobs = []
        finalize_files()
    elif "--approve" in args:
        rid = args[args.index("--approve") + 1]
        for j in jobs:
            if str(j[1].get("id")) == rid:
                print("ยืนยัน %s: %s" % (rid, approve(j, cf, True)))
                remaining = [x for x in jobs if str(x[1].get("id")) != rid]
                if not remaining:
                    finalize_files()
                return
        print("ไม่พบ id นี้ในรายการค้าง")
    elif "--reject" in args:
        rid = args[args.index("--reject") + 1]
        for kind, r in jobs:
            if str(r.get("id")) == rid:
                action = {"trade": "deleteTrade", "thai": "deleteThaiTrade", "cash": "deleteCashflow"}[kind]
                call(action, {"id": rid})
                audit({"at": datetime.now().isoformat(timespec="seconds"), "action": "reject",
                       "kind": kind, "id": rid, "ticker": r.get("ticker")})
                print("ลบรายการ %s แล้ว" % rid); return
        print("ไม่พบ id นี้ในรายการค้าง")
    else:
        print("\n[dry-run] ยังไม่เปลี่ยนข้อมูล · ใช้ --approve-all หรือ --approve <id>")
        for j in jobs:
            print("  %-24s %s" % (j[1].get("id"), approve(j, cf, False)))

main()
