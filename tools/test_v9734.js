// Local harness for v9.7.34 (C1+C2+C3+B4).
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.34.gs';

const src = fs.readFileSync(path, 'utf8');
let code = src + '\n;globalThis.__C = { SIZE_CFG_, mergeAgentDigest_, sizePlan_, APP_VERSION };\n';
new Function(code)();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

// ── C1: เพดาน 3 ไม้ ─────────────────────────────────────────
check('maxPlans = 3', C.SIZE_CFG_.maxPlans === 3, C.SIZE_CFG_.maxPlans);
const base = 37330;
const p = function(open) {
  return C.sizePlan_('P1', 21.2, 1.5, 'A', base, { openPlans: open });
};
check('มี 1 ไม้ → OK', p([{ valueTHB: 12720 }]).status === 'OK', p([{ valueTHB: 12720 }]).status);
check('มี 2 ไม้ + ใหม่ = ไม้ที่ 3 → WARN_COUNT', p([{ valueTHB: 12720 }, { valueTHB: 12720 }]).status === 'WARN_COUNT',
  p([{ valueTHB: 12720 }, { valueTHB: 12720 }]).status);
check('ไม้ที่ 3 → WARN_COUNT', p([{ valueTHB: 12720 }, { valueTHB: 12720 }]).status === 'WARN_COUNT' ||
  p([{ valueTHB: 12720 }, { valueTHB: 12720 }]).statuses.indexOf('WARN_COUNT') > -1);

// ── C2: รวมข้อความ ─────────────────────────────────────────
check('merge ไม่มี agent → คืนข้อความเดิม',
  C.mergeAgentDigest_('AAA', '', 4000) === 'AAA');
check('merge ต่อท้ายพร้อมหัวข้อ',
  C.mergeAgentDigest_('AAA', 'BBB', 4000).indexOf('— Agent —') > -1);
const long = 'x'.repeat(5000);
const merged = C.mergeAgentDigest_('AAA', long, 4000);
check('merge ตัดไม่เกิน limit', merged.length <= 4000, merged.length);
check('merge ใส่วงเล็บตัดทอน', merged.slice(-1) === '…', merged.slice(-3));
check('merge ไม่ตัดหัวข้อเดิม', merged.indexOf('AAA') === 0);
check('cron เรียก agent ด้วย send:false', src.indexOf('withHs: true, send: false') > -1);
check('agent เคารพ send:false', src.indexOf('opts.send !== false') > -1);

// ── C3: HS scan ก่อนเช็ควันหยุด ───────────────────────────
const cron = src.slice(src.indexOf('function dayTradeCron() {'), src.indexOf('function installDayTradeTriggers()'));
const holidayIdx = cron.indexOf('skipped: \'holiday\'');
const scanIdx = cron.indexOf('runHsScan_({ apply: true, createPlan: false })');
check('holiday branch มี HS scan', scanIdx > -1 && scanIdx < holidayIdx, scanIdx + '/' + holidayIdx);
check('holiday ไม่ส่งข้อความ', cron.indexOf('sendTelegram_') > holidayIdx);

// ── B4: diagnostics version ───────────────────────────────
check('ไม่เหลือ version hardcode 9.7.18', src.indexOf("version: '9.7.18'") < 0);
check('diagnostics ใช้ APP_VERSION', src.indexOf('version: APP_VERSION,') > -1);
check('APP_VERSION = 9.7.34', C.APP_VERSION === '9.7.34', C.APP_VERSION);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
