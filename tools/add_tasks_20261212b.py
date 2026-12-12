"""Add TASK rows for the IPO / fee / FE work of 2026-12-12 (one-off)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import api  # noqa: E402

EDITOR = "DeepSeek Harness / V4.1-Flash (low)"
DATE = "2026-12-12"

TASKS = [
    {"description": "feeAudit + RR Fibo ขาเด้งล่าสุด (P1/P2)",
     "priority": "HIGH", "hardLevel": 8,
     "effected": "PORTFOLIO_DB_Code_V9.7.60.gs", "version": "9.7.60"},
    {"description": "IPO ตามโมเดลต้นทาง F3 + C1-C5",
     "priority": "HIGH", "hardLevel": 9,
     "effected": "PORTFOLIO_DB_Code_V9.7.62-63.gs", "version": "9.7.63"},
    {"description": "กติกา IPO ปรับได้จากชีต CONFIG",
     "priority": "MID", "hardLevel": 5,
     "effected": "PORTFOLIO_DB_Code_V9.7.64.gs + MyAssets_IPO.js", "version": "9.7.64"},
    {"description": "แก้ FE ค้าง/เพี้ยน + แนบ token ทุก API",
     "priority": "HIGH", "hardLevel": 7,
     "effected": "MyAssets_IPO.js + MyAssets_HolyShit.js", "version": "N/A"},
]


def main() -> int:
    added = skipped = failed = 0
    for t in TASKS:
        payload = dict(t, aiEditor=EDITOR, status="DONE", addDate=DATE, finishDate=DATE)
        if len(t["description"]) > 59:
            print("TOO LONG:", len(t["description"]), t["description"])
            failed += 1
            continue
        res = api.call("addTask", payload, timeout=120)
        data = res.get("data") or {}
        if res.get("ok") and data.get("added"):
            added += 1
            print("added  :", payload["description"])
        elif data.get("skipped"):
            skipped += 1
            print("skipped:", payload["description"])
        else:
            failed += 1
            print("FAILED :", payload["description"], res)
    print(f"\nadded {added} · skipped {skipped} · failed {failed}")
    return 0 if failed == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
