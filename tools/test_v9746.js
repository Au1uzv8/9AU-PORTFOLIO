// Local harness for v9.7.46 (audit read access: whitelist + sheetFormulas)
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.46.gs';

const src = fs.readFileSync(path, 'utf8');
new Function(src + '\n;globalThis.__C = { APP_VERSION, SHEET_READ_WHITELIST_ };\n')();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

check('APP_VERSION = 9.7.46', C.APP_VERSION === '9.7.46', C.APP_VERSION);
check('whitelist มี SIGNALS', C.SHEET_READ_WHITELIST_.indexOf('SIGNALS') > -1);
check('whitelist มี FUNDAMENTAL', C.SHEET_READ_WHITELIST_.indexOf('FUNDAMENTAL') > -1);
check('มี sheetFormulas_', src.indexOf('function sheetFormulas_') > -1);
check('router sheetFormulas', src.indexOf("case 'sheetFormulas'") > -1);
check('อ่านสูตรด้วย getFormulas', src.indexOf('rng.getFormulas()') > -1);
check('ยังกันชีตนอก whitelist', src.indexOf("ไม่อนุญาตให้อ่านชีตนี้: ") > -1);
check('ไม่แตะ logic เทรด (ไม่มี plan ในฟังก์ชัน)', (() => {
  const i = src.indexOf('function sheetFormulas_');
  const j = src.indexOf('\n}', i);
  const body = src.slice(i, j);
  return body.indexOf('agentPlan_') < 0 && body.indexOf('sendTelegram_') < 0;
})());

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
