#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""ตรวจไม้ส่งต่อก่อนจบ End Topic / End Session.

ตรวจ 6 ข้อ:
  1. handoff.json อ่านได้ + มี baton_id
  2. มี scope และเป็นค่าที่อนุญาต (code / trade / kb / other)
  3. scope ของไม้ ตรงกับ scope ของ session ปัจจุบัน (จาก DSH_SESSION_ID)
  4. system_version ตรงกับ APP_VERSION ของไฟล์ .gs ล่าสุดใน repo
  5. ไฟล์ใน files_touched มีอยู่จริง
  6. HANDOFF_LOG.md มีแถวของไม้ใบนี้ + HANDOFF.md อ้าง baton_id เดียวกัน

ใช้:
  python verify_handoff.py
  python verify_handoff.py --repo "D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO"
  python verify_handoff.py --allow-unregistered
"""
import argparse
import json
import os
import pathlib
import re
import sys

try:
    sys.stdout.reconfigure(encoding="utf-8-sig", errors="replace")
except Exception:
    pass

DEFAULT_REPO = r"D:\#DEV_BOT\DSH\9AU-PORTFOLIO"
SCOPE_REG = pathlib.Path(r"D:\#DEV_BOT\DSH\.session\scopes.json")
VALID_SCOPES = ("code", "trade", "kb", "other")


def load_session_scope() -> dict:
    sid = os.environ.get("DSH_SESSION_ID", "").strip()
    rec = {}
    if SCOPE_REG.exists():
        try:
            data = json.loads(SCOPE_REG.read_text(encoding="utf-8-sig"))
            rec = (data.get("sessions") or {}).get(sid, {})
        except Exception:
            rec = {}
    return {"session_id": sid, "registered": bool(rec),
            "name": rec.get("name", ""), "scope": rec.get("scope", "unknown")}


def newest_app_version(repo: pathlib.Path) -> str:
    best = None
    for f in (repo / "CODE-GS" / "PORTFOLIO_DB").glob("PORTFOLIO_DB_Code_V*.gs"):
        m = re.search(r"_V(\d+\.\d+\.\d+)\.gs$", f.name)
        if not m:
            continue
        key = tuple(int(x) for x in m.group(1).split("."))
        if best is None or key > best[0]:
            best = (key, m.group(1), f)
    return best[1] if best else ""


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=DEFAULT_REPO)
    ap.add_argument("--handoff", default="")
    ap.add_argument("--allow-unregistered", action="store_true")
    ap.add_argument("--pre", action="store_true",
                    help="ตรวจสิทธิ์ก่อนเขียนไม้: session ต้องเป็น code/trade เท่านั้น")
    args = ap.parse_args()

    repo = pathlib.Path(args.repo)
    handoff = pathlib.Path(args.handoff) if args.handoff else repo / "MEMORY" / "HANDOFF" / "handoff.json"
    log = repo / "MEMORY" / "HANDOFF" / "HANDOFF_LOG.md"
    md = repo / "MEMORY" / "HANDOFF" / "HANDOFF.md"

    if args.pre:
        sess = load_session_scope()
        ok = bool(sess["registered"]) and sess["scope"] in ("code", "trade")
        print("session: " + ((sess["name"] or "(unregistered)") + " [" + sess["scope"] + "]"))
        if ok:
            print("PASSED (pre) — เขียนไม้ได้ · กฎ: สำรองไม้เดิมลง ARCHIVE ก่อนเขียนทับ")
            return 0
        if not sess["registered"]:
            print("FAILED (pre) — session ยังไม่ลงทะเบียน · ห้ามเขียนไม้")
            print("แก้: python tools\\session_scope.py set <ชื่อ> <code|trade|other>")
        else:
            print("FAILED (pre) — scope " + sess["scope"] + " ไม่มีสิทธิ์เขียนไม้ · ใช้ Context Summary + TASK แทน")
        return 1

    results = []

    def check(name, ok, detail=""):
        results.append((name, bool(ok), detail))

    # 1
    data = {}
    ok = False
    detail = str(handoff)
    try:
        data = json.loads(handoff.read_text(encoding="utf-8-sig"))
        ok = bool(str(data.get("baton_id", "")).strip())
        detail = "baton_id=" + str(data.get("baton_id", ""))
    except Exception as exc:
        detail = str(exc)
    check("1 อ่าน handoff.json + baton_id", ok, detail)

    baton = str(data.get("baton_id", "")).strip()
    scope = str(data.get("scope", "")).strip().lower()

    # 2
    check("2 scope ของไม้ถูกต้อง", scope in VALID_SCOPES, "scope=" + (scope or "(none)"))

    # 3
    sess = load_session_scope()
    if not sess["registered"] and args.allow_unregistered:
        check("3 scope ตรงกับ session", True, "ข้าม: session ยังไม่ลงทะเบียน (--allow-unregistered)")
    elif not sess["registered"]:
        check("3 scope ตรงกับ session", False,
              "session ยังไม่ลงทะเบียน — รัน session_scope.py set <ชื่อ> <scope>")
    else:
        check("3 scope ตรงกับ session", sess["scope"] == scope,
              "session=" + sess["scope"] + " baton=" + (scope or "(none)"))

    # 4
    app_ver = newest_app_version(repo)
    ver = str(data.get("system_version", "")).strip()
    check("4 version ตรงไฟล์ .gs ล่าสุด", bool(app_ver) and ver == app_ver,
          "baton=" + ver + " latest=" + app_ver)

    # 5
    missing = []
    for rel in data.get("files_touched", []) or []:
        p = pathlib.Path(rel)
        full = p if p.is_absolute() else repo / rel
        if not full.exists():
            missing.append(rel)
    check("5 ไฟล์ใน files_touched มีจริง", not missing, "; ".join(missing) if missing else "ok")

    # 6
    in_log = False
    try:
        in_log = baton in log.read_text(encoding="utf-8-sig")
    except Exception:
        pass
    in_md = False
    try:
        in_md = baton in md.read_text(encoding="utf-8-sig")
    except Exception:
        pass
    check("6 log + HANDOFF.md อ้างไม้เดียวกัน", in_log and in_md,
          "log=" + str(in_log) + " md=" + str(in_md))

    print("session: " + (sess["name"] or "(unregistered)") + " [" + sess["scope"] + "]")
    print("baton  : " + (baton or "(none)"))
    fails = 0
    for name, ok, detail in results:
        print(("PASS  " if ok else "FAIL  ") + name + (" :: " + detail if detail else ""))
        if not ok:
            fails += 1
    print("")
    if fails:
        print("FAILED — " + str(fails) + " ข้อไม่ผ่าน")
        return 1
    print("PASSED — ไม้พร้อมส่ง")
    return 0


if __name__ == "__main__":
    sys.exit(main())
