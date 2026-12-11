// Local harness for v9.7.52 (fundamentals carry-forward guard)
const fs = require('fs');
const dir = 'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\';
const main = fs.readFileSync(dir + 'PORTFOLIO_DB_Code_V9.7.52.gs', 'utf8');
const fund = fs.readFileSync(dir + 'ENGINE_Fundamental.gs', 'utf8');

let pass = 0, fail = 0;
function check(n, c, x) { if (c) { pass++; console.log('PASS  ' + n); } else { fail++; console.log('FAIL  ' + n + (x !== undefined ? ' :: ' + x : '')); } }

const version = (main.match(/^const APP_VERSION\s*=\s*'([^']+)'/m) || [])[1];
check('APP_VERSION = 9.7.52', version === '9.7.52', version);

function grab(name) {
  const start = fund.indexOf('function ' + name + '(');
  let i = fund.indexOf('{', start), d = 0;
  for (let j = i; j < fund.length; j++) {
    const c = fund[j];
    if (c === '{') d++;
    else if (c === '}') { d--; if (d === 0) return fund.slice(start, j + 1); }
  }
  return '';
}
const body = grab('buildAndSyncFundamentalsSheet');
check('มี prevMap', body.indexOf('var prevMap = {};') > -1);
check('อ่านค่าเดิมด้วย listFundamentals_', body.indexOf('listFundamentals_().items') > -1);
check('มี carried flag', body.indexOf('var carried = false;') > -1);
check('carry เมื่อ raw ว่าง', body.indexOf('if (!raw && prev &&') > -1);
check('updatedAt ไม่ทับเมื่อ carry', body.indexOf('carried ? (prev.updatedAt || syncTime) : syncTime') > -1);
check('log กำกับ [carry]', body.indexOf("' [carry]'") > -1);
check('ยังเขียน 30 คอลัมน์', fund.indexOf('FUND_HEADERS 30 คอลัมน์') > -1);

// simulate carry logic in isolation
function carrySim(fundMap, prevMap, ticker) {
  let raw = fundMap[ticker] || null;
  const prev = prevMap[ticker.toUpperCase()] || null;
  let carried = false;
  if (!raw && prev && (prev.pe != null || prev.pb != null || prev.eps != null)) {
    raw = { pe: prev.pe, pb: prev.pb, beta: prev.beta, eps: prev.eps, divYield: prev.divYield, marketCap: prev.marketCap };
    carried = true;
  }
  return { raw, carried };
}
const a = carrySim({}, { 'BKK:BDMS': { pe: 21.23, pb: 3.23, beta: null, eps: 0.75, divYield: 4.82 } }, 'BKK:BDMS');
check('carry ค่าเดิมกลับมา', a.carried === true && a.raw.pe === 21.23 && a.raw.divYield === 4.82, JSON.stringify(a.raw));
const b = carrySim({ NVDA: { pe: 30 } }, {}, 'NVDA');
check('มีข้อมูลใหม่ก็ใช้ของใหม่', b.carried === false && b.raw.pe === 30);
const c = carrySim({}, {}, 'XYZ');
check('ไม่มีทั้งคู่ = null', c.raw === null && c.carried === false);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
