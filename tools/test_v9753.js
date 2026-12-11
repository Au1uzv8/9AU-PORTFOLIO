// Local harness for v9.7.53 (protect ETF and no-data rows in auto-sync)
const fs = require('fs');
const dir = 'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\';
const main = fs.readFileSync(dir + 'PORTFOLIO_DB_Code_V9.7.55.gs', 'utf8');
const fund = fs.readFileSync(dir + 'ENGINE_Fundamental.gs', 'utf8');

let pass = 0, fail = 0;
function check(n, c, x) { if (c) { pass++; console.log('PASS  ' + n); } else { fail++; console.log('FAIL  ' + n + (x !== undefined ? ' :: ' + x : '')); } }

const version = (main.match(/^const APP_VERSION\s*=\s*'([^']+)'/m) || [])[1];
check('APP_VERSION = 9.7.55', version === '9.7.55', version);

const body = (() => {
  const start = fund.indexOf('function buildAndSyncFundamentalsSheet(');
  let i = fund.indexOf('{', start), d = 0;
  for (let j = i; j < fund.length; j++) {
    const c = fund[j];
    if (c === '{') d++;
    else if (c === '}') { d--; if (d === 0) return fund.slice(start, j + 1); }
  }
  return '';
})();

check('มี isEtfPrev', body.indexOf("prevType.toUpperCase() === 'ETF'") > -1);
check('มี noFund', body.indexOf('var noFund') > -1);
check('carry เมื่อ ETF หรือ noFund', body.indexOf('if (prev && (isEtfPrev || noFund))') > -1);
check('คง MOAT เดิมของ ETF', body.indexOf('keepPrevMoat') > -1);
check('moat ใช้ keepPrevMoat ก่อน', body.indexOf('keepPrevMoat || calculateMoatScore_(raw)') > -1);
check('ผลลัพธ์มี type', body.indexOf('type: prevType') > -1);
check('writer ใช้ r.type', fund.indexOf("String(r.type || '')") > -1);
check('ยังมี carry-forward 9.7.52', body.indexOf('prevMap') > -1);
check('กันลด MOAT เหลือ 0', body.indexOf('if (!moat.score && prev') > -1);
check('noFund นับ eps<=0', body.indexOf('raw.eps <= 0') > -1);
check('ไม่ตัดบรรทัด sig หาย', body.indexOf('var sig     = signalMap[item.ticker]') > -1);
check('verdict ยังคำนวณ', body.indexOf('combinedVerdict_') > -1);

// simulate decision table
function decide(prev, raw) {
  const isEtfPrev = prev && String(prev.type || '').toUpperCase() === 'ETF';
  const noFund = !raw || (raw.pe == null && raw.pb == null && raw.eps == null);
  if (prev && (isEtfPrev || noFund)) return isEtfPrev ? 'carry-etf' : 'carry-row';
  return 'use-new';
}
check('ETF -> carry-etf', decide({ type: 'ETF' }, { pe: 10 }) === 'carry-etf');
check('หุ้น TH ไม่มีข้อมูล -> carry-row', decide({ type: '' }, null) === 'carry-row');
check('หุ้น US มีข้อมูล -> use-new', decide({ type: '' }, { pe: 15, pb: 2, eps: 1 }) === 'use-new');

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
