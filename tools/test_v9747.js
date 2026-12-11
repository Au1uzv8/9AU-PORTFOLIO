// Local harness for v9.7.47 (FUNDAMENTALS whitelist fix)
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.47.gs';

const src = fs.readFileSync(path, 'utf8');
new Function(src + '\n;globalThis.__C = { APP_VERSION, SHEET_READ_WHITELIST_ };\n')();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

check('APP_VERSION = 9.7.47', C.APP_VERSION === '9.7.47', C.APP_VERSION);
check('whitelist มี FUNDAMENTALS', C.SHEET_READ_WHITELIST_.indexOf('FUNDAMENTALS') > -1);
check('ยังคง FUNDAMENTAL เดิม', C.SHEET_READ_WHITELIST_.indexOf('FUNDAMENTAL') > -1);
check('SIGNALS ยังอยู่', C.SHEET_READ_WHITELIST_.indexOf('SIGNALS') > -1);
check('sheetFormulas ยังอยู่', src.indexOf('function sheetFormulas_') > -1);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
