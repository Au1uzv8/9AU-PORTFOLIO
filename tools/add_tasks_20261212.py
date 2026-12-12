"""Add TASK rows for the 2026-12-12 MOAT/RR topic (one-off)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import api  # noqa: E402

EDITOR = "DeepSeek Harness / V4.1-Flash (low)"
DATE = "2026-12-12"

TASKS = [
    {"description": "MOAT แหล่งเดียวจาก FUNDAMENTALS + ธง CLOSED",
     "priority": "MID", "hardLevel": 8,
     "effected": "PORTFOLIO_DB_Code_V9.7.56.gs + ENGINE_Fundamental.gs",
     "version": "9.7.56"},
    {"description": "seed MOAT override 17 ตัวลงชีต FUNDAMENTALS",
     "priority": "MID", "hardLevel": 4,
     "effected": "G-Sheet FUNDAMENTALS",
     "version": "N/A"},
    {"description": "RR เป็น Fibo 38.2-61.8 + reversal + momentum",
     "priority": "MID", "hardLevel": 9,
     "effected": "PORTFOLIO_DB_Code_V9.7.57.gs",
     "version": "9.7.57"},
    {"description": "deploy ENGINE_Signals_Code + engineInfo ครบ 3 ตัว",
     "priority": "MID", "hardLevel": 3,
     "effected": "ENGINE_Signals_Code.gs",
     "version": "9.7.56"},
    {"description": "N2 planner ใช้ SIGNALS เป็นเงื่อนไขเสริม",
     "priority": "HIGH", "hardLevel": 7,
     "effected": "PORTFOLIO_DB_Code_V9.7.58.gs",
     "version": "9.7.58"},
]


def main() -> int:
    dry = "--dry-run" in sys.argv
    added = skipped = failed = 0
    for t in TASKS:
        payload = dict(t, aiEditor=EDITOR, status="DONE", addDate=DATE, finishDate=DATE)
        if len(t["description"]) > 59:
            print("TOO LONG:", len(t["description"]), t["description"])
            failed += 1
            continue
        if dry:
            print("dry:", payload["description"])
            continue
        res = api.call("addTask", payload, timeout=120)
        data = res.get("data") or {}
        if res.get("ok") and data.get("added"):
            added += 1
            print("added  :", payload["description"])
        elif data.get("skipped"):
            skipped += 1
            print("skipped:", payload["description"], "(", data.get("reason"), ")")
        else:
            failed += 1
            print("FAILED :", payload["description"], res)
    print(f"\nadded {added} · skipped {skipped} · failed {failed}")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
