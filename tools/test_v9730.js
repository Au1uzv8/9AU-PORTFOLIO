// Local harness: version number must come from one place (APP_VERSION).
// Bug pinned: action=version used to hardcode '9.7.26' after every bump.
// Works for any version — it reads APP_VERSION instead of expecting a literal.
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.31.gs';

const src = fs.readFileSync(path, 'utf8');
let code = src + '\n;globalThis.__V = { APP_VERSION };\n';
new Function(code)();
const V = globalThis.__V;
const ver = String(V.APP_VERSION || '');

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

check('APP_VERSION มีค่าเป็น semver', /^\d+\.\d+\.\d+$/.test(ver), ver);

const head = src.split('\n').slice(0, 3).join(' ');
check('header มีเลข version เดียวกับ APP_VERSION', head.indexOf(ver) > -1, head.slice(0, 90));
check('APP_VERSION ไม่ใช่ค่าเก่า 9.7.26', ver !== '9.7.26', ver);

const pingLine = (src.match(/action === 'ping'[^\n]*/) || [''])[0];
const verLine  = (src.match(/action === 'version'[^\n]*/) || [''])[0];
check('ping ใช้ APP_VERSION', pingLine.indexOf('APP_VERSION') > -1, pingLine);
check('version ใช้ APP_VERSION', verLine.indexOf('APP_VERSION') > -1, verLine);
check('ไม่มีเลข version hardcode ใน ping/version',
  !/version:\s*'9\.\d/.test(pingLine + verLine), pingLine + ' | ' + verLine);
check("ไม่เหลือ version: '9.7.26'", src.indexOf("version: '9.7.26'") < 0);

['sizePlan_', 'sizeAdvisoryBuild_', 'sizePlanRow_', 'dayTradeRec_', 'dtDigest_', 'APP_VERSION'].forEach(function(k) {
  check('ยังมี ' + k, src.indexOf(k) > -1);
});

console.log('\n' + pass + ' passed · ' + fail + ' failed  (version ' + ver + ')');
process.exit(fail ? 1 : 0);
