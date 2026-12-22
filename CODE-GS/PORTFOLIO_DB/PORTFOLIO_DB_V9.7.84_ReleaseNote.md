# Release Note — PORTFOLIO_DB v9.7.84 (D16.1 IS_VOID รวม POSTPONE)

- วันที่: 2026-12-22 · ต่อจาก 9.7.83
- ปัญหา: listDayTrade_ ตั้ง IS_VOID จาก IS_PARTIAL || IS_IGNORE เท่านั้น ทำให้แถว POSTPONE ได้ IS_VOID=false (แม้ digest ข้ามแล้วเพราะใช้ voidFlagOf_)
- แก้: r.IS_VOID = voidFlagOf_(r) !== ""
- ผลทดสอบ: test_planner_merge 111 passed · 0 failed
