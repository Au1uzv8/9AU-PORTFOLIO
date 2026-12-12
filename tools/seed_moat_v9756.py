"""Seed MANUAL MOAT overrides for v9.7.56 (one-off, 2026-12-12).

Source of values:
  - eight Thai names  : approved by user 2026-12-12 (decision D1)
  - four Thai names   : conflict resolution, manual values win (decision D1)
  - SPCX              : HolyShit reference case, value 2 (decision D4)

Run:  python tools/seed_moat_v9756.py [--dry-run]
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import api  # noqa: E402

ITEMS = [
    # eight approved Thai names
    {"ticker": "BKK:ADVANC", "moat": 5},
    {"ticker": "BKK:AOT", "moat": 5},
    {"ticker": "BKK:CPALL", "moat": 4},
    {"ticker": "BKK:KBANK", "moat": 4},
    {"ticker": "BKK:PTT", "moat": 4},
    {"ticker": "BKK:GPSC", "moat": 4},
    {"ticker": "BKK:CPN", "moat": 4},
    {"ticker": "BKK:WHA", "moat": 3},
    # four conflict rows resolved to the manual values
    {"ticker": "BKK:BDMS", "moat": 4},
    {"ticker": "BKK:TISCO", "moat": 3},
    {"ticker": "BKK:SVT", "moat": 2},
    {"ticker": "BKK:RCL", "moat": 2},
    # reference case
    {"ticker": "SPCX", "moat": 2},
    # US names where the formula cannot see qualitative moat (decision 2026-12-12, MOAT DRAFT)
    {"ticker": "BRK.B", "moat": 5},
    {"ticker": "SPGP", "moat": 4},
    {"ticker": "QQQI", "moat": 3},
    {"ticker": "TSLA", "moat": 4},
]

PAYLOAD = {"source": "MANUAL", "items": ITEMS}


def main() -> int:
    dry = "--dry-run" in sys.argv
    if dry:
        print(json.dumps(PAYLOAD, ensure_ascii=False, indent=1))
        print(f"dry-run · {len(ITEMS)} items")
        return 0
    res = api.call("fundamentalsSetMoat", PAYLOAD, timeout=180)
    print("ok:", res.get("ok"))
    data = res.get("data") or res
    print(json.dumps(data, ensure_ascii=False, indent=1))
    return 0 if res.get("ok") else 1


if __name__ == "__main__":
    raise SystemExit(main())
