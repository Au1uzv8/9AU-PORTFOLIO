# -*- coding: utf-8 -*-
"""ตั้งค่า CONFIG ตาม release note V9.5.9 ผ่าน action setConfig

ใช้หลัง deploy V9.5.9 แล้วเท่านั้น: python apply_fee_config.py [--apply]
"""
import io, json, os, ssl, sys, time, urllib.request, urllib.parse

CFG = r"D:\#DEV_BOT\DSH\9AU-PORTFOLIO\CODE-GS\PORTFOLIO_DB\PORTFOLIO_DB_V9.5.9_config.json"
SEC = r"D:\#DEV_BOT\DSH\.secrets\portfolio_token.txt"
API = ("https://script.google.com/macros/s/"
       "AKfycbw_P74pybIzkQ0SSa0RuO8lFgjbgDh5KSerIoL9NcNR1IVAOJ0Jyz3Vb4-khVlsEfNN/exec")
APPLY = "--apply" in sys.argv
TOK = [l.strip() for l in io.open(SEC, encoding="utf-8") if l.strip() and not l.startswith("#")][0]

def call(action, payload=None):
    q = {"action": action, "token": TOK}
    if payload is not None:
        q["payload"] = json.dumps(payload, ensure_ascii=False)
    url = API + "?" + urllib.parse.urlencode(q)
    req = urllib.request.Request(url, headers={"User-Agent": "DSH-agent/1.0"})
    with urllib.request.urlopen(req, timeout=90, context=ssl.create_default_context()) as r:
        d = json.loads(r.read().decode("utf-8"))
    if not d.get("ok"):
        raise RuntimeError(d.get("error"))
    return d.get("data")

cfg = json.load(io.open(CFG, encoding="utf-8"))

print("ตรวจว่า API มี action ใหม่หรือยัง...")
try:
    rules = call("feeRulesInfo")
    print("  feeRulesInfo OK · usSellRate =", rules.get("usSellRate"), "· freePerMonth =", rules.get("freePerMonth"))
    deployed = True
except Exception as e:
    print("  ยังใช้ไม่ได้:", str(e)[:90])
    print("  → ต้อง deploy V9.5.9 ก่อน")
    deployed = False

for c in cfg["config_to_set"]:
    print("  %-22s = %-70s (%s)" % (c["key"], c["value"], c["note"]))

if not APPLY:
    print("\n[dry-run] ยังไม่เขียน")
    sys.exit(0)
if not deployed:
    print("ยกเลิก: ยังไม่ได้ deploy V9.5.9")
    sys.exit(1)

for c in cfg["config_to_set"]:
    r = call("setConfig", c)
    print("set %-22s = %s" % (r["key"], r["value"]))
    time.sleep(0.3)

rules = call("feeRulesInfo")
print("\nค่าที่ระบบใช้จริงหลังตั้ง:")
for k in ("usBuyRate", "usSellRate", "secRate", "tafPerShare", "tafMin", "freePerMonth", "freeTradePicks"):
    print("  %-15s %s" % (k, rules.get(k)))
