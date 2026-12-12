"""Deploy gate — single choke point for "code pushed vs code deployed".

Why: the agent kept creating new Code.gs versions while an older one was still
undeployed, and never surfaced a deploy instruction. This script makes the gap
visible and machine-checkable.

Usage (run from the repo root or pass --repo):
    python tools\\deploy_gate.py status
    python tools\\deploy_gate.py check
    python tools\\deploy_gate.py ack

Exit codes for `check`:
    0  deployed version equals the newest .gs and both engine builds match
    1  something is pending deploy (prints DEPLOY REQUIRED banner)
    2  could not reach the API
"""
import argparse
import json
import pathlib
import re
import sys
from datetime import datetime

try:
    sys.stdout.reconfigure(encoding="utf-8-sig", errors="replace")
except Exception:
    pass

HERE = pathlib.Path(__file__).resolve().parent
DEFAULT_REPO = r"D:\#DEV_BOT\DSH\9AU-PORTFOLIO"
STATE_REL = pathlib.Path("MEMORY") / "DEPLOY_STATE.json"
CODE_DIR = pathlib.Path("CODE-GS") / "PORTFOLIO_DB"
BANNER_OK = "NO DEPLOY NEEDED"
BANNER_BAD = "DEPLOY REQUIRED"


def newest_code_version(repo: pathlib.Path):
    best = None
    for f in (repo / CODE_DIR).glob("PORTFOLIO_DB_Code_V*.gs"):
        m = re.search(r"_V(\d+\.\d+\.\d+)\.gs$", f.name)
        if not m:
            continue
        key = tuple(int(x) for x in m.group(1).split("."))
        if best is None or key > best[0]:
            best = (key, m.group(1), f)
    return best


def engine_build(repo: pathlib.Path, filename: str, var: str):
    p = repo / CODE_DIR / filename
    if not p.exists():
        return ""
    t = p.read_text(encoding="utf-8-sig", errors="replace")
    m = re.search(var + r"\s*=\s*'([^']+)'", t)
    return m.group(1) if m else ""


def state_path(repo: pathlib.Path) -> pathlib.Path:
    return repo / STATE_REL


def load_state(repo: pathlib.Path) -> dict:
    p = state_path(repo)
    if not p.exists():
        return {}
    try:
        return json.loads(p.read_text(encoding="utf-8-sig"))
    except Exception:
        return {}


def save_state(repo: pathlib.Path, data: dict) -> None:
    p = state_path(repo)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def call_api(repo: pathlib.Path, action: str):
    tools = repo / "tools"
    if str(tools) not in sys.path:
        sys.path.insert(0, str(tools))
    import api  # noqa: PLC0415
    return api.call(action, None, timeout=90)


def gather(repo: pathlib.Path) -> dict:
    latest = newest_code_version(repo)
    code_ver = latest[1] if latest else ""
    code_file = latest[2].name if latest else ""
    want_fund = engine_build(repo, "ENGINE_Fundamental.gs", "ENGINE_FUND_BUILD")
    want_sig = engine_build(repo, "ENGINE_Signals_Code.gs", "ENGINE_SIGNALS_BUILD")

    live_code = live_fund = live_sig = ""
    error = ""
    try:
        v = call_api(repo, "version")
        live_code = str(((v.get("data") or {}).get("version") or "")).strip()
    except Exception as exc:  # noqa: BLE001
        error = "version: " + str(exc)
    try:
        e = call_api(repo, "engineInfo")
        d = e.get("data") or {}
        live_fund = str(d.get("fund") or "").strip()
        live_sig = str(d.get("signals") or "").strip()
    except Exception as exc:  # noqa: BLE001
        error = (error + " · " if error else "") + "engineInfo: " + str(exc)

    return {
        "code_version_file": code_ver,
        "code_file": code_file,
        "code_version_live": live_code,
        "fund_file": want_fund,
        "fund_live": live_fund,
        "signals_file": want_sig,
        "signals_live": live_sig,
        "error": error,
        "pending": [
            x for x, bad in (
                ("Code.gs " + code_ver, bool(code_ver) and code_ver != live_code),
                ("ENGINE_Fundamental.gs " + want_fund, bool(want_fund) and want_fund != live_fund),
                ("ENGINE_Signals_Code.gs " + want_sig, bool(want_sig) and want_sig != live_sig),
            ) if bad
        ],
    }


def cmd_status(repo: pathlib.Path) -> int:
    g = gather(repo)
    st = load_state(repo)
    print("file  · Code.gs        : " + (g["code_version_file"] or "(none)") + "  " + g["code_file"])
    print("live  · Code.gs        : " + (g["code_version_live"] or "(unreachable)"))
    print("file  · ENGINE_FUND_BUILD    : " + (g["fund_file"] or "(none)"))
    print("live  · engineInfo.fund      : " + (g["fund_live"] or "(unreachable)"))
    print("file  · ENGINE_SIGNALS_BUILD : " + (g["signals_file"] or "(none)"))
    print("live  · engineInfo.signals   : " + (g["signals_live"] or "(unreachable)"))
    if st.get("deployed_version"):
        print("state · last ack             : " + str(st.get("deployed_version")) + " at " + str(st.get("deployed_at")))
    if g["error"]:
        print("error : " + g["error"])
    if g["pending"]:
        print("pending: " + ", ".join(g["pending"]))
    else:
        print("pending: none")
    return 0


def cmd_check(repo: pathlib.Path) -> int:
    g = gather(repo)
    if g["error"] and not (g["code_version_live"] or g["fund_live"]):
        print(BANNER_BAD + " · ตรวจ API ไม่ได้ · " + g["error"])
        return 2
    if g["pending"]:
        print(BANNER_BAD + " · " + " · ".join(g["pending"]))
        print("สั่ง: วางไฟล์ทับใน Apps Script → Deploy → New version → แล้วรัน ack")
        return 1
    print(BANNER_OK + " · Code.gs " + g["code_version_file"] +
          " · fund " + g["fund_file"] + " · signals " + g["signals_file"])
    return 0


def cmd_ack(repo: pathlib.Path) -> int:
    g = gather(repo)
    if g["pending"]:
        print("ปฏิเสธ ack — ยังค้าง: " + ", ".join(g["pending"]))
        return 1
    if g["error"]:
        print("ปฏิเสธ ack — " + g["error"])
        return 1
    now = datetime.now().strftime("%Y-%m-%d %H:%M")
    st = load_state(repo)
    hist = st.get("history") or []
    hist.insert(0, {"version": g["code_version_live"],
                    "fund": g["fund_live"], "signals": g["signals_live"], "at": now})
    save_state(repo, {
        "schema": "9au.deploy_state.v1",
        "deployed_version": g["code_version_live"],
        "deployed_at": now,
        "fund": g["fund_live"],
        "signals": g["signals_live"],
        "history": hist[:20],
    })
    print("ack ok · Code.gs " + g["code_version_live"] +
          " · fund " + g["fund_live"] + " · signals " + g["signals_live"] + " · " + now)
    return 0


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("command", choices=["status", "check", "ack"])
    ap.add_argument("--repo", default=DEFAULT_REPO)
    args = ap.parse_args()
    repo = pathlib.Path(args.repo)
    return {"status": cmd_status, "check": cmd_check, "ack": cmd_ack}[args.command](repo)


if __name__ == "__main__":
    sys.exit(main())
