// Local harness for v9.7.32: market open must respect holiday calendars.
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.32.gs';

const src = fs.readFileSync(path, 'utf8');
let code = src + '\n;globalThis.__M = { marketOpenOn_, APP_VERSION, TH_HOLIDAYS, US_HOLIDAYS };\n';
new Function(code)();
const M = globalThis.__M;

const RULES = { thStart: 930, thEnd: 1630, usStart: 2000, usEnd: 2200 };

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

// ── ตลาดไทย ─────────────────────────────────────────────────
check('TH 10/12 (วันรัฐธรรมนูญ) 09:34 → ปิด',
  M.marketOpenOn_('TH', '2026-12-10', 934, RULES) === false);
check('TH 16/12 (วันหยุดพิเศษ) 10:00 → ปิด',
  M.marketOpenOn_('TH', '2026-12-16', 1000, RULES) === false);
check('TH 11/12 (ศุกร์ ปกติ) 09:34 → เปิด',
  M.marketOpenOn_('TH', '2026-12-11', 934, RULES) === true);
check('TH 11/12 08:59 → ปิด (ก่อนเปิด)',
  M.marketOpenOn_('TH', '2026-12-11', 859, RULES) === false);
check('TH 11/12 16:31 → ปิด (หลังปิด)',
  M.marketOpenOn_('TH', '2026-12-11', 1631, RULES) === false);
check('TH 12/12 (เสาร์) 10:00 → ปิด',
  M.marketOpenOn_('TH', '2026-12-12', 1000, RULES) === false);

// ── ตลาดสหรัฐ ───────────────────────────────────────────────
check('US 25/12 (Christmas) 21:00 → ปิด',
  M.marketOpenOn_('US', '2026-12-25', 2100, RULES) === false);
check('US 24/12 (ปิดครึ่งวัน) 21:00 → เปิด',
  M.marketOpenOn_('US', '2026-12-24', 2100, RULES) === true);
check('US 10/12 (พฤหัส ปกติ) 21:00 → เปิด',
  M.marketOpenOn_('US', '2026-12-10', 2100, RULES) === true);
check('US 10/12 19:59 → ปิด (ก่อนเปิด)',
  M.marketOpenOn_('US', '2026-12-10', 1959, RULES) === false);

// ── อื่น ๆ ─────────────────────────────────────────────────
check('market ไม่รู้จัก → เปิด (เดิม)',
  M.marketOpenOn_('XX', '2026-12-10', 1200, RULES) === true);
const vn = String(M.APP_VERSION).split('.').map(Number);
check('APP_VERSION ≥ 9.7.32', vn[0] > 9 || (vn[0] === 9 && (vn[1] > 7 || (vn[1] === 7 && vn[2] >= 32))), M.APP_VERSION);
check('marketOpenAt_ เรียก marketOpenOn_', src.indexOf('return marketOpenOn_(market, dateKey, hm, r);') > -1);
check('มี holiday check ใน marketOpenOn_', src.indexOf("if (isMarketHoliday_(m, dateKey)) return false;") > -1);
check('checkPortfolioAlerts_ มี guard ทั้งสองตลาด',
  src.indexOf("if (!isMarketOpen_('TH') && !isMarketOpen_('US')) return;") > -1);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
