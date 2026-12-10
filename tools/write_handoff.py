#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ประตูเดียวสำหรับเขียนไม้ส่งต่อ (single choke point).

ทุก session ต้องเขียน HANDOFF.md / handoff.json / HANDOFF_LOG.md ผ่านสคริปต์นี้
เพื่อบังคับ 4 อย่าง: scope ถูกต้อง · สำรองไม้เดิม · log ต่อท้าย · ตรวจซ้ำหลังเขียน

ใช้:
  python tools\\write_handoff.py --md <ไฟล์.HANDOFF.md> --json <ไฟล์.handoff.json>
  python tools\\write_handoff.py --md ... --json ... --dry-run
  python tools\\write_handoff.py --md ... --json ... --repo "D:\\path\\to\\repo"

ถ้าตรวจไม่ผ่าน จะไม่เขียนอะไรเลย (หรือ rollback ถ้าเขียนไปแล้วและตรวจปิดท้ายไม่ผ่าน)
"""
import argparse
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
from datetime import datetime

try:
    sys.stdout.reconfigure(encoding="utf-8-sig", errors="replace")
except Exception:
    pass

HERE = pathlib.Path(__file__).resolve().parent
SCOPE_REG = pathlib.Path(r"D:\#DEV_BOT\DSH\.session\scopes.json")
DEFAULT_REPO = r"D:\#DEV_BOT\DSH\9AU-PORTFOLIO"
VALID_SCOPES = ("code", "trade")


def session_scope() -> dict:
    sid = os.environ.get("DSH_SESSION_ID", "").strip()
    rec = {}
    if SCOPE_REG.exists():
        try:
            data = json.loads(SCOPE_REG.read_text(encoding="utf-8-sig"))
            rec = (data.get("sessions") or {}).get(sid, {})
        except Exception:
            rec = {}
    return {"id": sid, "registered": bool(rec),
            "name": rec.get("name", ""), "scope": rec.get("scope", "unknown")}


def newest_app_version(repo: pathlib.Path) -> str:
    best = None
    for f in (repo / "CODE-GS" / "PORTFOLIO_DB").glob("PORTFOLIO_DB_Code_V*.gs"):
        m = re.search(r"_V(\d+\.\d+\.\d+)\.gs$", f.name)
        if not m:
            continue
        key = tuple(int(x) for x in m.group(1).split("."))
        if best is None or key > best[0]:
            best = (key, m.group(1))
    return best[1] if best else ""


def fail(msg: str) -> int:
    print("FAILED — " + msg)
    return 1


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--md", required=True)
    ap.add_argument("--json", dest="js", required=True)
    ap.add_argument("--repo", default=DEFAULT_REPO)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    repo = pathlib.Path(args.repo)
    hand_dir = repo / "MEMORY" / "HANDOFF"
    target_md = hand_dir / "HANDOFF.md"
    target_js = hand_dir / "handoff.json"
    log_path = hand_dir / "HANDOFF_LOG.md"
    archive = hand_dir / "ARCHIVE"

    sess = session_scope()
    print("session: " + ((sess["name"] or "(unregistered)") + " [" + sess["scope"] + "]"))

    # 1) สิทธิ์เขียน
    if not sess["registered"]:
        return fail("session ยังไม่ลงทะเบียน · รัน tools\\session_scope.py set <ชื่อ> <code|trade|other>")
    if sess["scope"] not in VALID_SCOPES:
        return fail("scope " + sess["scope"] + " ไม่มีสิทธิ์เขียนไม้ · ใช้ Context Summary + TASK")

    # 2) อ่านไฟล์ที่เตรียมมา
    try:
        md_text = pathlib.Path(args.md).read_text(encoding="utf-8-sig")
    except Exception as exc:
        return fail("อ่าน md ไม่ได้: " + str(exc))
    try:
        data = json.loads(pathlib.Path(args.js).read_text(encoding="utf-8-sig"))
    except Exception as exc:
        return fail("อ่าน json ไม่ได้: " + str(exc))

    baton = str(data.get("baton_id", "")).strip()
    scope = str(data.get("scope", "")).strip().lower()
    ver = str(data.get("system_version", "")).strip()
    if not baton:
        return fail("json ไม่มี baton_id")
    if scope not in VALID_SCOPES:
        return fail("scope ของไม้ต้องเป็น code/trade (ได้ " + (scope or "ว่าง") + ")")
    if scope != sess["scope"]:
        return fail("scope ของไม้ (" + scope + ") ไม่ตรงกับ session (" + sess["scope"] + ")")
    if baton not in md_text:
        return fail("HANDOFF.md ไม่ได้อ้าง baton_id " + baton)

    app_ver = newest_app_version(repo)
    if app_ver and ver != app_ver:
        return fail("system_version " + ver + " ไม่ตรงกับ .gs ล่าสุด " + app_ver)

    # 3) ไม้เดิมต้องถูกสำรองก่อน
    old = {}
    if target_js.exists():
        try:
            old = json.loads(target_js.read_text(encoding="utf-8-sig"))
        except Exception:
            old = {}
    old_baton = str(old.get("baton_id", "")).strip()
    plan = {
        "baton": baton, "scope": scope, "version": ver,
        "archive_old_as": ("HANDOFF_" + old_baton + ".md") if old_baton else "(none)"
    }
    if args.dry_run:
        print("DRY-RUN ok: " + json.dumps(plan, ensure_ascii=False))
        return 0

    # 4) สำรองไม้เดิม
    archive.mkdir(parents=True, exist_ok=True)
    backup_md = backup_js = None
    if target_md.exists() and old_baton:
        backup_md = archive / ("HANDOFF_" + old_baton + ".md")
        shutil.copy2(target_md, backup_md)
    if target_js.exists() and old_baton:
        backup_js = archive / ("handoff_" + old_baton + ".json")
        shutil.copy2(target_js, backup_js)
    prev_md = target_md.read_text(encoding="utf-8-sig") if target_md.exists() else ""
    prev_js = target_js.read_text(encoding="utf-8-sig") if target_js.exists() else ""
    prev_log = log_path.read_text(encoding="utf-8-sig") if log_path.exists() else ""

    # 5) เขียน
    target_md.write_text(md_text, encoding="utf-8-sig")
    target_js.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8-sig")

    now = datetime.now().strftime("%Y-%m-%d %H:%M")
    first = ""
    for t in (data.get("next_tasks") or []):
        first = str(t.get("id", "")) + " " + str(t.get("task", ""))
        break
    q = len(data.get("open_questions") or [])
    row = "| " + now + " | " + baton + " | " + str(data.get("from", "")) + " → " + str(data.get("to", "")) + \
          " | " + ver + " | " + first[:60].replace("|", "/") + " | " + str(q) + " |"
    log = prev_log
    lines = log.split("\n")
    if not lines or not log:
        log = ("# HANDOFF LOG — ประวัติการส่งไม้\n\n"
               "> 1 บรรทัดต่อครั้ง · ใหม่สุดอยู่บน · ไฟล์เต็มเก็บที่ `HANDOFF.md` (เขียนทับทุกครั้ง)\n\n"
               "| เวลา | ไม้ | จาก → ไป | version | งานถัดไป | คำถามค้าง |\n|---|---|---|---|---|---|\n" + row + "\n")
    else:
        idx = next((i for i, l in enumerate(lines) if l.strip().startswith("|---")), None)
        if idx is None:
            lines.append(row)
        else:
            lines.insert(idx + 1, row)
        log = "\n".join(lines)
    log_path.write_text(log, encoding="utf-8-sig")

    # 6) ตรวจซ้ำ — ไม่ผ่านให้ rollback
    res = subprocess.run([sys.executable, str(HERE / "verify_handoff.py"), "--repo", str(repo)],
                         capture_output=True, text=True, encoding="utf-8-sig", errors="replace")
    print(res.stdout.strip())
    if res.returncode != 0:
        target_md.write_text(prev_md, encoding="utf-8-sig")
        target_js.write_text(prev_js, encoding="utf-8-sig")
        log_path.write_text(prev_log, encoding="utf-8-sig")
        return fail("ตรวจปิดท้ายไม่ผ่าน — ย้อนคืนไม้เดิมแล้ว")
    print("WROTE " + baton + " · archived " + (plan["archive_old_as"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
