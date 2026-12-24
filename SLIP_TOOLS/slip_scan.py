# -*- coding: utf-8 -*-
"""สแกนสลิป Dime จาก SLIP_INBOX -> OCR -> parse -> เทียบข้อมูลเดิม (dry-run ก่อน)

ใช้: python slip_scan.py            # dry-run (ไม่เขียนชีต)
     python slip_scan.py --apply    # เขียนจริงพร้อม reviewStatus=PENDING
"""
import io, json, os, re, ssl, sys, time, hashlib, urllib.request, urllib.parse
from datetime import datetime

ROOT = r"D:\#DEV_BOT\DSH\9AU-PORTFOLIO"
INBOX = os.path.join(ROOT, "SLIP_INBOX")
TOOLS = os.path.join(ROOT, "SLIP_TOOLS")
STATE = os.path.join(TOOLS, ".slip_state.json")
LOG = os.path.join(TOOLS, "slip_scan.log")
SEC = r"D:\#DEV_BOT\DSH\.secrets\portfolio_token.txt"
API = ("https://script.google.com/macros/s/"
       "AKfycbw_P74pybIzkQ0SSa0RuO8lFgjbgDh5KSerIoL9NcNR1IVAOJ0Jyz3Vb4-khVlsEfNN/exec")
OCRDIR = r"D:\#DEV_BOT\DSH\DSH-Tools\ocr"
MODEL = os.path.join(OCRDIR, "models", "OpenThai2.2-OCR-Text")
APPLY = "--apply" in sys.argv
RECHECK = "--recheck" in sys.argv

MONTHS = {"ม.ค.": 1, "ก.พ.": 2, "มี.ค.": 3, "เม.ย.": 4, "พ.ค.": 5, "มิ.ย.": 6,
          "ก.ค.": 7, "ส.ค.": 8, "ก.ย.": 9, "ต.ค.": 10, "พ.ย.": 11, "ธ.ค.": 12}

# ---------- OCR ----------
def load_ocr():
    sys.path.insert(0, os.path.join(OCRDIR, "pylibs"))
    sys.path.insert(0, MODEL)
    os.environ.setdefault("OPENVINO_TELEMETRY_DISABLED", "1")
    from runtime.line_engine import LineOCR
    return LineOCR(MODEL, threads=1)

def ocr_lines(ocr, path):
    with io.open(path, "rb") as fh:            # v9.7.1: อ่านเป็น bytes (ชื่อไฟล์ไทย)
        data = fh.read()
    r = ocr.read(data)
    return [{"text": l.get("text", ""), "conf": l.get("confidence", 0)} for l in r["lines"]]

# ---------- helpers ----------
def norm(s):
    s = s.replace("O", "0").replace("o", "0").replace("I", "1").replace("l", "1")
    return s.replace("−", "-").replace("–", "-").replace("—", "-").replace(",", "")

def find_date(block):
    for ln in block:
        m = re.search(r"(\d{1,2})\s*(ม\.ค\.|ก\.พ\.|มี\.ค\.|เม\.ย\.|พ\.ค\.|มิ\.ย\.|ก\.ค\.|ส\.ค\.|ก\.ย\.|ต\.ค\.|พ\.ย\.|ธ\.ค\.)\s*(\d{2})", ln)
        if m:
            d, mon, yy = int(m.group(1)), MONTHS[m.group(2)], int(m.group(3))
            return "%04d-%02d-%02d" % (yy + 2500 - 543, mon, d)
    return None

def _tk(v):
    return str(v or "").upper().replace("BKK:", "").strip()

def match_plan(r, plans):
    """v9.7.15: จับคู่แผน DAY_TRADE ด้วย ticker + วันที่ (หรือจำนวนหุ้น)."""
    tk = _tk(r.get("ticker"))
    if not tk:
        return None
    cands = [p for p in plans if _tk(p.get("TICKER")) == tk]
    if not cands:
        return None
    d = str(r.get("date") or "")[:10]
    if d:
        exact = [p for p in cands
                 if str(p.get("DATE") or "")[:10] == d
                 or str(p.get("DEADLINE") or "")[:10] == d]
        if exact:
            return exact[0]
    sh = float(r.get("shares") or 0)
    for p in cands:
        try:
            if abs(float(p.get("SHARES") or 0) - sh) <= 0.01:
                return p
        except Exception:
            pass
    return cands[0] if len(cands) == 1 else None

def plan_done(p):
    return p.get("DONE") is True or str(p.get("DONE")).upper() == "TRUE"

def find_amount(block):
    # v9.7.12: หน้าจอรายละเอียดคำสั่ง — ยอดสุทธิอยู่หลังหัวข้อ "ยอดที่จะได้รับคืน/ยอดที่ต้องชำระ"
    for idx, ln in enumerate(block):
        if ("ยอดที่จะได้รับคืน" in ln) or ("ยอดที่ต้องชำระ" in ln) or ("ยอดชำระ" in ln):
            for nxt in block[idx + 1: idx + 3]:
                s = norm(nxt)
                m = re.search(r"(-?\d+\.\d{2})\s*(USD|บาท)", s)
                if m:
                    return float(m.group(1)), ("THB" if "บาท" in m.group(2) else "USD")
    for ln in block:
        s = norm(ln)
        m = re.search(r"(-?\d+\.\d{2})\s*(USD|บาท)", s)
        if m and not ln.strip().startswith("ราคา"):
            return float(m.group(1)), ("THB" if "บาท" in m.group(2) else "USD")
    return None, None

def find_shares(block):
    for ln in block:
        s = norm(ln)
        m = re.search(r"จำนวนหุ้น\s*([\d.]+)", s) or re.search(r"([\d.]+)\s*หุ้น", s)
        if m:
            try: return float(m.group(1))
            except: pass
    return None

def find_price(block):
    for idx, ln in enumerate(block):
        s = norm(ln)
        if "ราคาที่ได้จริง" not in s:
            continue
        m = re.search(r"ราคาที่ได้จริง\s*([\d.]+)", s)
        if m:
            try: return float(m.group(1))
            except: pass
        # v9.7.12: ราคาอยู่บรรทัดถัดไป (หน้าจอสองคอลัมน์)
        for nxt in block[idx + 1: idx + 4]:
            m = re.search(r"^([\d.]+)(?:\s*(?:USD|บาท))?$", norm(nxt).strip())
            if m:
                try: return float(m.group(1))
                except: pass
    return None

def ticker_of(line):
    toks = re.findall(r"[A-Za-z][A-Za-z0-9.\-]{0,5}", line)
    return toks[-1].upper() if toks else None


# ---------- ticker resolution ----------
def resolve_ticker(tk, known):
    """แก้ชื่อ ticker ที่ OCR เพี้ยน (OQQQl -> QQQI) โดยเทียบกับรายชื่อที่รู้จัก"""
    if not tk:
        return None
    t = tk.upper().strip(". ")
    if t in known:
        return t
    cands = []
    if t.startswith("O") and t[1:] in known:
        cands.append(t[1:])
    if t.endswith("L") and t[:-1] in known:
        cands.append(t[:-1])
    if t.endswith("I") and t[:-1] in known:
        cands.append(t[:-1])
    if t.startswith("Q") and ("Q" + t) in known:
        cands.append("Q" + t)
    if cands:
        return cands[0]
    import difflib
    best, score = None, 0.0
    for k in known:
        if abs(len(k) - len(t)) > 2:
            continue
        r = difflib.SequenceMatcher(None, t, k).ratio()
        if r > score:
            best, score = k, r
    return best if score >= 0.75 else t

# ---------- parser ----------
def parse(lines, known=None):
    """คืน list ของรายการที่อ่านได้"""
    rows, i, n = [], 0, len(lines)
    while i < n:
        txt = lines[i]["text"].strip()
        conf = lines[i]["conf"]
        kind = None
        tk = None

        # ต้องเป็น "คำสั่ง + ticker" เท่านั้น — กันประโยคอย่าง "ซื้อหุ้นฟรีไม่อั้น"
        TK = r"([A-Za-z][A-Za-z0-9.\-]{0,6})"
        m = None
        if "TAF" in txt:
            kind = "FEE_TAF"
        elif "ตลาดหลักทรัพย์" in txt:
            kind = "FEE_MARKET"
        elif (m := re.match(r"^ภาษี.*?(?:ปันผล|เงินปันผล)\s*" + TK + r"\s*$", txt)):
            kind, tk = "WHT", m.group(1)
        elif (m := re.match(r"^(?:ปันผล|ปัuผล|ปนผล|ปันผส|ปันผล)\s*" + TK + r"\s*$", txt)):
            kind, tk = "DIVIDEND", m.group(1)
        elif (m := re.match(r"^(?:ซื้อ|ชื้อ|ชือ|ซือ)\s*" + TK + r"\s*$", txt)):
            kind, tk = "BUY", m.group(1)
        elif (m := re.match(r"^(?:ขาย)\s*" + TK + r"\s*$", txt)):
            kind, tk = "SELL", m.group(1)

        if not kind:
            i += 1
            continue

        block, status = [], "FILLED"
        j = i
        while j < n and j < i + 80:
            t2 = lines[j]["text"].strip()
            block.append(t2)
            if "ยกเลิก" in t2: status = "CANCELLED"
            if "หมดอายุ" in t2: status = "EXPIRED"
            if "รอจับคู่" in t2: status = "REJECTED"
            if j > i and re.match(r"^(ซื้อ|ชื้อ|ชือ|ซือ|ขาย|ปันผล|ปัuผล|ปนผล)", t2):
                break
            j += 1

        amt, ccy = find_amount(block)
        # v9.7.89 — สลิปที่ตัดส่วนล่างหาย: วันที่อาจอยู่ในหัวข้อ "สถานะ (ณ 24 ธ.ค. 69 ...)" เหนือรายการ
        rdate = find_date(block)
        if not rdate:
            rdate = find_date([lines[k]["text"] for k in range(max(0, i - 12), i)])
        rec = {"kind": kind, "ticker": resolve_ticker(tk, known or set()), "date": rdate,
               "shares": find_shares(block), "price": find_price(block),
               "amount": amt, "ccy": ccy, "status": status,
               "conf": round(min([lines[k]["conf"] for k in range(i, min(j, n))] or [0]), 2)}
        rows.append(rec)
        i = max(j, i + 1)
    return rows

# ---------- API ----------
def token():
    return [l.strip() for l in io.open(SEC, encoding="utf-8") if l.strip() and not l.startswith("#")][0]

TOK = token()

def call(action, payload=None):
    q = {"action": action, "token": TOK}
    if payload is not None:
        q["payload"] = json.dumps(payload, ensure_ascii=False)
    u = API + "?" + urllib.parse.urlencode(q)
    req = urllib.request.Request(u, headers={"User-Agent": "DSH-slip/1.0"})
    with urllib.request.urlopen(req, timeout=120, context=ssl.create_default_context()) as r:
        d = json.loads(r.read().decode("utf-8"))
    if not d.get("ok"):
        raise RuntimeError(d.get("error"))
    return d.get("data")

def main():
    os.makedirs(TOOLS, exist_ok=True)
    state = json.load(io.open(STATE, encoding="utf-8")) if os.path.exists(STATE) else {"files": {}, "runs": 0}
    files = sorted([f for f in os.listdir(INBOX)
                    if f.lower().endswith((".jpg", ".jpeg", ".png"))])
    new_files = []
    for f in files:
        h = hashlib.sha256(io.open(os.path.join(INBOX, f), "rb").read()).hexdigest()
        known = state["files"].get(h)
        if known and str(known.get("status")) in ("MOVED", "APPROVED"):
            continue          # ปิดงานแล้ว — ห้าม OCR ซ้ำ
        if RECHECK or known is None:
            new_files.append((f, h))

    print("SLIP_INBOX: %d ไฟล์ · ใหม่ %d ไฟล์" % (len(files), len(new_files)))
    if not new_files:
        print("ไม่มีไฟล์ใหม่ — จบ")
        return

    # ข้อมูลเดิม
    tr = call("listTrades") or []
    boot = call("bootstrap") or {}
    th = boot.get("thaiTrades") or []
    cf = boot.get("cashflow") or []
    from datetime import date as _date
    def _d(x):
        try: return _date.fromisoformat(str(x)[:10])
        except Exception: return None

    known = set()
    tr_idx, cf_idx = {}, {}
    for t in list(tr) + list(th):
        d0, tk0, side0, sh0 = _d(t["date"]), str(t["ticker"]).upper(), t["side"], float(t["shares"])
        if d0 is None: continue
        known.add(tk0)
        tr_idx.setdefault((tk0, side0), []).append((d0, sh0))
    for c in cf:
        d0, tk0 = _d(c["date"]), str(c.get("ticker") or "").upper()
        amt0 = float(c.get("amountUSD") or 0)
        if d0 is None or not tk0 or amt0 <= 0: continue
        known.add(tk0)
        cf_idx.setdefault(tk0, []).append((d0, amt0))
    known |= {"QQQ", "QQQI", "SCHD", "JEPI", "SPGP", "SPCX", "TSLA", "NVDA", "BRK.B", "SGOV", "IREN", "RKLB"}

    def match_trade(tk, side, dt, sh):
        for d0, sh0 in tr_idx.get((tk, side), []):
            if abs((d0 - dt).days) <= 1 and abs(sh0 - sh) <= max(1e-6, sh * 1e-7):
                return True
        return False

    def match_div(tk, dt, amt):
        for d0, a0 in cf_idx.get(tk, []):
            if abs((d0 - dt).days) <= 1 and abs(a0 - amt) <= 0.011:
                return True
        return False

    def evidence_trade(side, dt, sh):
        """หาติกเกอร์จากชีตด้วย side+shares+date (ใช้เมื่อชื่อที่ OCR อ่านไม่ตรง)"""
        hits = []
        for (tk, sd), lst in tr_idx.items():
            if sd != side: continue
            for d0, sh0 in lst:
                if abs((d0 - dt).days) <= 1 and abs(sh0 - sh) <= max(1e-6, sh * 1e-7):
                    hits.append(tk); break
        return hits[0] if len(set(hits)) == 1 else None

    def evidence_div(dt, amt):
        """คืน (ticker, amount_mismatch) — ยอดตรงมาก่อน ถ้าไม่มีให้ดูว่าวันนั้นมีรายการเดียว"""
        hits = []
        for tk, lst in cf_idx.items():
            for d0, a0 in lst:
                if abs((d0 - dt).days) <= 1 and abs(a0 - amt) <= 0.011:
                    hits.append(tk); break
        if len(set(hits)) == 1:
            return hits[0], False
        same_day = [(tk, a0) for tk, lst in cf_idx.items() for d0, a0 in lst
                    if abs((d0 - dt).days) <= 1]
        if len(same_day) == 1:
            return same_day[0][0], True
        return None, False

    ocr = load_ocr()
    report, t0 = [], time.time()
    for fname, h in new_files:
        a = time.time()
        lines = ocr_lines(ocr, os.path.join(INBOX, fname))
        rows = parse(lines, known)
        dt = time.time() - a
        rep = {"file": fname, "hash": h, "seconds": round(dt, 2), "lines": len(lines),
               "rows": [], "counts": {"new": 0, "dup": 0, "cancelled": 0, "rejected": 0, "unknown": 0}}

        # จับคู่ปันผล + ภาษีหัก เป็นหนึ่งเหตุการณ์ แล้วเทียบแบบ net (ตามที่ระบบบันทึกจริง)
        divs = [r for r in rows if r["kind"] == "DIVIDEND"]
        whts = [r for r in rows if r["kind"] == "WHT"]
        used_w = set()

        for r in rows:
            status = "new"
            if r["kind"] in ("FEE_TAF", "FEE_MARKET"):
                status = "log"                     # ค่าธรรมเนียม: log เท่านั้น
            elif r["kind"] == "WHT":
                status = "log"                     # ถูกนับรวมในปันผลแล้ว
            elif r["status"] == "REJECTED":
                status = "rejected"
            elif r["status"] != "FILLED":
                status = "cancelled"
            elif r["kind"] == "DIVIDEND":
                w = None
                cands = []
                for k, x in enumerate(whts):
                    if k in used_w:
                        continue
                    if x["date"] is not None and r["date"] is not None and x["date"] != r["date"]:
                        continue
                    cands.append((k, x))
                for k, x in cands:
                    same_tk = (x["ticker"] == r["ticker"]) or \
                              (x["ticker"] and r["ticker"] and
                               (x["ticker"] in r["ticker"] or r["ticker"] in x["ticker"]))
                    if same_tk:
                        w = x; used_w.add(k); break
                if w is None and len(cands) == 1:
                    w = cands[0][1]; used_w.add(cands[0][0])
                gross = r["amount"] or 0
                wht = (w["amount"] if w else 0) or 0
                net = round(gross + wht, 2)
                r = dict(r); r["gross"] = gross; r["wht"] = wht; r["net"] = net
                dt0 = _d(r["date"]) if r["date"] else None
                if dt0:
                    if r["ticker"] and match_div(r["ticker"], dt0, abs(net)):
                        status = "dup"
                    elif r["ticker"] and any(
                            abs((d0 - dt0).days) <= 62 and abs(a0 - abs(net)) <= 0.011
                            for d0, a0 in cf_idx.get(r["ticker"], [])):
                        r["date_mismatch"] = True
                        status = "dup"
                    else:
                        ev, amt_mis = evidence_div(dt0, abs(net))
                        if ev:
                            r["ticker"] = ev; r["ticker_fixed"] = True
                            if amt_mis: r["amount_mismatch"] = True
                            status = "dup"
                        elif r["ticker"]:
                            cf_idx.setdefault(r["ticker"], []).append((dt0, abs(net)))
                        else:
                            status = "unknown"
                else:
                    status = "unknown"
            elif r["kind"] in ("BUY", "SELL"):
                dt0 = _d(r["date"]) if r["date"] else None
                if dt0 and r["shares"]:
                    if r["ticker"] and match_trade(r["ticker"], r["kind"], dt0, r["shares"]):
                        status = "dup"
                    else:
                        ev = evidence_trade(r["kind"], dt0, r["shares"])
                        if ev:
                            r["ticker"] = ev; r["ticker_fixed"] = True; status = "dup"
                        elif r["ticker"]:
                            tr_idx.setdefault((r["ticker"], r["kind"]), []).append((dt0, r["shares"]))
                        else:
                            status = "unknown"
                else:
                    status = "unknown"
            else:
                status = "unknown"
            r2 = dict(r); r2["state"] = status
            rep["rows"].append(r2)
            if status in rep["counts"]: rep["counts"][status] += 1
        report.append(rep)
        total_rows = len(rep["rows"])
        if total_rows == 0:
            rep["verdict"] = "NO_ROWS"
            print("%-42s %5.2fs  %2d บรรทัด  ⚠ ไม่พบรายการซื้อ/ขาย/ปันผล — อาจไม่ใช่สลิป" % (
                fname[:42], dt, len(lines)))
        else:
            rep["verdict"] = "SLIP"
            print("%-42s %5.2fs  %2d บรรทัด  ใหม่ %d · ซ้ำ %d · ยกเลิก %d · ปฏิเสธ %d · ไม่ชัด %d" % (
                fname[:42], dt, len(lines), rep["counts"]["new"], rep["counts"]["dup"],
                rep["counts"]["cancelled"], rep["counts"]["rejected"], rep["counts"]["unknown"]))


    # ---------- เขียนจริง (เฉพาะ --apply) ----------
    written = {"trade": 0, "thai": 0, "cash": 0, "error": 0, "skipped": 0, "flagged": 0}
    thai_tickers = {str(t["ticker"]).upper().replace("BKK:", "") for t in th}
    plans = []
    if APPLY:
        try:
            plans = call("listDayTrade") or []
        except Exception as e:
            print("WARN อ่าน DAY_TRADE ไม่ได้: %s" % str(e)[:100])
        for rep in report:
            rep["written"] = 0
            rep["trade_ids"] = []
            for r in rep["rows"]:
                if r["state"] != "new":
                    continue
                plan = match_plan(r, plans)
                note = "จากสลิป " + rep["file"]
                if plan:
                    if str(plan.get("STATUS") or "").upper() == "CANCELLED":
                        written["skipped"] += 1
                        print("SKIP แผนถูกยกเลิก: %s %s" % (r["kind"], r.get("ticker")))
                        continue
                    if not plan_done(plan):
                        note += " · DONE_NOT_TICKED"
                        written["flagged"] += 1
                    try:
                        psh = float(plan.get("SHARES") or 0)
                        sh  = float(r.get("shares") or 0)
                        if psh > 0 and sh < psh - 0.01:
                            note += " · PARTIAL"
                            written["flagged"] += 1
                        elif psh > 0 and sh > psh + 0.01:
                            note += " · OVER_FILL"
                            written["flagged"] += 1
                    except Exception:
                        pass
                try:
                    if r["kind"] in ("BUY", "SELL"):
                        tk = str(r["ticker"]).upper()
                        payload = {
                            "ticker": tk, "side": r["kind"], "shares": r["shares"],
                            "price": r["price"], "date": r["date"],
                            "note": note,
                            "reviewStatus": "PENDING", "syncWallet": False,
                        }
                        # v9.7.89 — หุ้นไทยตัวใหม่ที่ไม่อยู่ใน THAI_TRADES เดิม: สลิปเป็นเงินบาท → ต้องลง THAI_TRADES
                        if tk in thai_tickers or str(r.get("ccy") or "").upper() == "THB":
                            payload["ticker"] = "BKK:" + tk
                            res = call("addThaiTrade", payload); written["thai"] += 1
                        else:
                            res = call("addTrade", payload); written["trade"] += 1
                            if isinstance(res, dict) and res.get("id"):
                                rep["trade_ids"].append(res["id"])
                        rep["written"] = rep.get("written", 0) + 1
                    elif r["kind"] == "DIVIDEND":
                        call("addCashflow", {
                            "date": r["date"], "type": "in", "wallet": "div_usd",
                            "category": "รับโอนปันผล", "ticker": str(r["ticker"]).upper(),
                            "amountUSD": abs(r["net"]),
                            "note": "ปันผล gross %.2f WHT %.2f จากสลิป %s" % (r["gross"], r["wht"], rep["file"]),
                            "reviewStatus": "PENDING",
                        })
                        written["cash"] += 1
                    time.sleep(0.3)
                except Exception as e:
                    written["error"] += 1
                    print("ERR %s %s %s: %s" % (rep["file"], r["kind"], r.get("ticker"), str(e)[:110]))
        print("เขียนจริง: trade %d · thai %d · cashflow %d · skipped %d · flagged %d · error %d" % (
            written["trade"], written["thai"], written["cash"], written["skipped"], written["flagged"], written["error"]))

    # ---------- บันทึก state ----------
    # O23 (2026-12-08): dry-run ต้องไม่กินไฟล์ที่มีรายการใหม่
    #   เดิมบันทึก hash ทุกครั้ง ทำให้รัน --apply ต่อทันทีแล้วเจอ "ไม่มีไฟล์ใหม่"
    # SLIP_VALID (2026-12-08): เพิ่ม status/trade_ids ให้ monitor รู้ว่าปิดงานหรือยัง
    for rep in report:
        if not APPLY and rep["counts"]["new"] > 0:
            continue
        prev = state["files"].get(rep["hash"], {})
        if APPLY:
            if rep.get("written", 0) > 0:
                status = "APPLIED"
            elif rep["counts"]["dup"] > 0:
                status = "APPLIED_DUP"
            elif (rep["counts"]["rejected"] + rep["counts"]["unknown"]) > 0:
                status = "REJECTED"
            else:
                status = "SEEN"
        else:
            status = prev.get("status") or "SEEN"
        state["files"][rep["hash"]] = {
            "file": rep["file"], "at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "rows": len(rep["rows"]), "counts": rep["counts"], "apply": APPLY,
            "status": status, "trade_ids": rep.get("trade_ids") or prev.get("trade_ids") or [],
        }
    state["runs"] = state.get("runs", 0) + 1
    io.open(STATE, "w", encoding="utf-8").write(json.dumps(state, ensure_ascii=False, indent=2))

    tot = {k: sum(r["counts"][k] for r in report) for k in ("new", "dup", "cancelled", "rejected", "unknown")}
    no_rows = [r["file"] for r in report if r.get("verdict") == "NO_ROWS"]
    print("\nรวม: ใหม่ %d · ซ้ำ %d · ยกเลิก %d · ปฏิเสธ %d · ไม่ชัด %d · ใช้เวลา %.1f วิ" % (
        tot["new"], tot["dup"], tot["cancelled"], tot["rejected"], tot["unknown"], time.time() - t0))
    if no_rows:
        print("ไฟล์ที่ไม่พบรายการ (%d): %s" % (len(no_rows), ", ".join(no_rows)))

    out = {"run_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"), "apply": APPLY,
           "files": report, "totals": tot}
    io.open(os.path.join(TOOLS, "last_scan.json"), "w", encoding="utf-8").write(
        json.dumps(out, ensure_ascii=False, indent=2))
    with io.open(LOG, "a", encoding="utf-8") as f:
        f.write("%s run apply=%s files=%d new=%d dup=%d cancelled=%d rejected=%d unknown=%d\n" % (
            out["run_at"], APPLY, len(new_files), tot["new"], tot["dup"], tot["cancelled"], tot["rejected"], tot["unknown"]))
    print("ผลละเอียด: SLIP_TOOLS\\last_scan.json")

if __name__ == "__main__":
    main()
