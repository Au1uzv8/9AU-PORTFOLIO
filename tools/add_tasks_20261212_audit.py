"""Add TASK rows for the 2026-12-12 4-engine audit topic (one-off)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import api  # noqa: E402

EDITOR = "DeepSeek Harness / V4.1-Flash (low)"
DATE = "2026-12-12"

TASKS = [
    {"description": "ตรวจ 4 engine + VERIFY/PLAYBOOK ครบ 9.7.69",
     "priority": "HIGH", "hardLevel": 8,
     "effected": "MEMORY/AUDIT 2 ไฟล์คู่ json",
     "version": "9.7.64"},
    {"description": "ผัง SOP 6 ส่วน + จุดตัดสินใจ (SVG/PNG)",
     "priority": "MID", "hardLevel": 7,
     "effected": "SVG/2026-12-12_SOP_Trading_Logic_V9.7.65",
     "version": "9.7.65"},
    {"description": "D1 กันซ้ำ ticker+action ให้คู่ RR ครบ",
     "priority": "HIGH", "hardLevel": 6,
     "effected": "PORTFOLIO_DB_Code_V9.7.65.gs",
     "version": "9.7.65"},
    {"description": "D2 digest เห็นแผนที่เพิ่งสร้าง + D3 หัวข้อไม่ทำ",
     "priority": "HIGH", "hardLevel": 5,
     "effected": "PORTFOLIO_DB_Code_V9.7.66.gs",
     "version": "9.7.66"},
    {"description": "D4 รูปแบบข้อความเท่ากัน + ipo gate -tol",
     "priority": "HIGH", "hardLevel": 6,
     "effected": "PORTFOLIO_DB_Code_V9.7.67.gs",
     "version": "9.7.67"},
    {"description": "D5 คิวไม่ถูกตัด + preview ครบ 4 ชุด",
     "priority": "MID", "hardLevel": 5,
     "effected": "PORTFOLIO_DB_Code_V9.7.68.gs",
     "version": "9.7.68"},
    {"description": "D6 เวลาในคิว Date/TTL + Header ตรง APP_VERSION",
     "priority": "MID", "hardLevel": 3,
     "effected": "PORTFOLIO_DB_Code_V9.7.69.gs",
     "version": "9.7.69"},
    {"description": "hook gate-core เตือน deploy 1 ครั้งต่อ version",
     "priority": "LOW", "hardLevel": 2,
     "effected": "DSH-PLUGINS/gate-core/cordis.patch.yml",
     "version": "N/A"},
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
