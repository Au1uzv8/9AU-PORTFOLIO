#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Session scope registry — ระบุว่า session ปัจจุบันเป็น CODE / TRADE / OTHER.

DSH ไม่เก็บชื่อ session ที่มนุษย์ตั้งไว้ในที่ที่อ่านได้จาก shell
จึงใช้ DSH_SESSION_ID (มีทุก session) เป็นกุญแจ แล้วจดชื่อ + scope ไว้เอง

ใช้:
  python session_scope.py show
  python session_scope.py set CODE-03 code
  python session_scope.py check code
  python session_scope.py list
"""
import json
import os
import pathlib
import sys

try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass
from datetime import datetime

ROOT = pathlib.Path(__file__).resolve().parent
REG = pathlib.Path(r"D:\#DEV_BOT\DSH\.session\scopes.json")
VALID = ("code", "trade", "other")


def sid() -> str:
    return os.environ.get("DSH_SESSION_ID", "").strip()


def load() -> dict:
    if not REG.exists():
        return {"sessions": {}}
    try:
        with REG.open("r", encoding="utf-8") as fh:
            data = json.load(fh)
        data.setdefault("sessions", {})
        return data
    except Exception:
        return {"sessions": {}}


def save(data: dict) -> None:
    REG.parent.mkdir(parents=True, exist_ok=True)
    with REG.open("w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)


def current() -> dict:
    key = sid()
    rec = load()["sessions"].get(key, {})
    return {
        "session_id": key or "(none)",
        "registered": bool(rec),
        "name": rec.get("name", ""),
        "scope": rec.get("scope", "unknown"),
        "updated_at": rec.get("updated_at", ""),
        "registry": str(REG),
    }


def cmd_show() -> int:
    print(json.dumps(current(), ensure_ascii=False, indent=2))
    return 0


def cmd_set(name: str, scope: str) -> int:
    name = (name or "").strip()
    scope = (scope or "").strip().lower()
    if not name:
        print(json.dumps({"ok": False, "error": "ต้องระบุชื่อ session"}, ensure_ascii=False))
        return 1
    if scope not in VALID:
        print(json.dumps({"ok": False, "error": "scope ต้องเป็น code / trade / other"}, ensure_ascii=False))
        return 1
    key = sid()
    if not key:
        print(json.dumps({"ok": False, "error": "ไม่พบ DSH_SESSION_ID"}, ensure_ascii=False))
        return 1
    data = load()
    data["sessions"][key] = {
        "name": name,
        "scope": scope,
        "updated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }
    save(data)
    print(json.dumps({"ok": True, **current()}, ensure_ascii=False, indent=2))
    return 0


def cmd_check(required: str) -> int:
    required = (required or "").strip().lower()
    cur = current()
    if not cur["registered"]:
        out = {"ok": False, "reason": "session ยังไม่ลงทะเบียน", **cur}
        print(json.dumps(out, ensure_ascii=False, indent=2))
        return 2
    if cur["scope"] != required:
        out = {"ok": False, "reason": "scope ไม่ตรง", "required": required, **cur}
        print(json.dumps(out, ensure_ascii=False, indent=2))
        return 3
    print(json.dumps({"ok": True, "required": required, **cur}, ensure_ascii=False, indent=2))
    return 0


def cmd_list() -> int:
    print(json.dumps(load(), ensure_ascii=False, indent=2))
    return 0


def main() -> int:
    args = sys.argv[1:]
    if not args:
        return cmd_show()
    cmd = args[0].lower()
    if cmd == "show":
        return cmd_show()
    if cmd == "set" and len(args) >= 3:
        return cmd_set(args[1], args[2])
    if cmd == "check" and len(args) >= 2:
        return cmd_check(args[1])
    if cmd == "list":
        return cmd_list()
    print("usage: session_scope.py show | set <name> <code|trade|other> | check <scope> | list")
    return 1


if __name__ == "__main__":
    sys.exit(main())
