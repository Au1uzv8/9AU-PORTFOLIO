// Local harness for v9.7.51 (data hygiene: ISO date, dividend percent, GF marker)
const fs = require('fs');
const dir = 'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\';
const main = fs.readFileSync(dir + 'PORTFOLIO_DB_Code_V9.7.51.gs', 'utf8');
const fund = fs.readFileSync(dir + 'ENGINE_Fundamental.gs', 'utf8');

let pass = 0, fail = 0;
function check(n, c, x) { if (c) { pass++; console.log('PASS  ' + n); } else { fail++; console.log('FAIL  ' + n + (x !== undefined ? ' :: ' + x : '')); } }

const version = (main.match(/^const APP_VERSION\s*=\s*'([^']+)'/m) || [])[1];
check('APP_VERSION = 9.7.51', version === '9.7.51', version);
check('syncTime ใช้ ISO', fund.indexOf("'yyyy-MM-dd HH:mm'") > -1);
check('ไม่มีรูปแบบ dd/MM HH:mm:ss ในข้อมูล', fund.indexOf("'dd/MM/yyyy HH:mm:ss'") < 0);
check('ปันผลไม่หาร 100', fund.indexOf('? (yld / 100) : null') < 0);
check('ปันผลเก็บเป็นเปอร์เซ็นต์', fund.indexOf('? yld : null') > -1);
check('มี GF_LAST_RUN_AT', fund.indexOf('GF_LAST_RUN_AT') > -1);
check('MOAT ปันผลยังใช้ >=1', fund.indexOf('divYieldPct != null && divYieldPct >= 1') > -1);
check('writer 30 คอลัมน์ยังอยู่', fund.indexOf('FUND_HEADERS 30 คอลัมน์') > -1);
check('Telegram ยังใช้รูปแบบไทยอ่านง่าย', fund.indexOf("'dd/MM/yyyy HH:mm'") > -1);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
