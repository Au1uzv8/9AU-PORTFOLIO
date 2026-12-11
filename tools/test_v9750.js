// Local harness for v9.7.50 (fundamentals writer: 30 columns)
const fs = require('fs');
const dir = 'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\';
const main = fs.readFileSync(dir + 'PORTFOLIO_DB_Code_V9.7.50.gs', 'utf8');
const fund = fs.readFileSync(dir + 'ENGINE_Fundamental.gs', 'utf8');

const version = (main.match(/^const APP_VERSION\s*=\s*'([^']+)'/m) || [])[1];

let pass = 0, fail = 0;
function check(n, c, x) { if (c) { pass++; console.log('PASS  ' + n); } else { fail++; console.log('FAIL  ' + n + (x !== undefined ? ' :: ' + x : '')); } }

check('APP_VERSION = 9.7.50', version === '9.7.50', version);

const headerMatch = fund.match(/var FUND_HEADERS = \[[\s\S]*?\];/);
check('มี FUND_HEADERS', !!headerMatch);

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

let header = null, dataRows = null;
function rangeStub() {
  const proxy = new Proxy({}, {
    get(t, k) {
      if (k === 'setValues') return (v) => { if (Array.isArray(v) && Array.isArray(v[0])) { if (String(v[0][0]) === 'Market') header = v; else dataRows = v; } return proxy; };
      if (k === 'createFilter') return () => ({});
      return () => proxy;
    }
  });
  return proxy;
}
const sheetStub = {
  getFilter: () => null, clear: () => {},
  getMaxRows: () => 100, getMaxColumns: () => 40,
  insertRowsAfter: () => {}, insertColumnsAfter: () => {},
  getRange: () => rangeStub(),
  setFrozenRows: () => {}, setFrozenColumns: () => {}, setRowHeight: () => {}, setColumnWidth: () => {},
};
const ssStub = { getSheetByName: () => sheetStub, insertSheet: () => sheetStub };

eval('var CONFIG_FUND={FUNDAMENTALS_TAB:"FUNDAMENTALS"};\n' + headerMatch[0] + '\n' +
     grab('writeFundamentalsSheet_') + '\n' + grab('formatFundamentalsSheet_') +
     '\n;globalThis.__W={writeFundamentalsSheet_};');
const W = globalThis.__W;

const payload = [{
  market: 'TH', group: 'Core', ticker: 'BKK:TEST', updatedAt: '2026-12-11 20:40',
  pe: 10, pb: 1.5, beta: 0.8, eps: 1.2, divYield: 4.5, marketCap: 1e9,
  moatScore: 5, moatLevel: 'Wide', moatPassed: 'a,b', moatMissing: '',
  signal: 'BUY', priority: 'P1', verdict: 'Strong Buy'
}];
const n = W.writeFundamentalsSheet_(ssStub, payload);
check('เขียน 1 แถว', n === 1, n);
check('หัวตาราง 30 คอลัมน์', header && header[0].length === 30, header && header[0].length);
const row = dataRows && dataRows[0];
check('แถวข้อมูล 30 คอลัมน์', row && row.length === 30, row && row.length);
check('MOAT Score index 23', row && row[23] === 5, row && row[23]);
check('MOAT Level index 24', row && row[24] === 'Wide', row && row[24]);
check('Verdict index 27', row && row[27] === 'Strong Buy', row && row[27]);
check('Div yield ไม่คูณ 100 ซ้ำ', row && row[10] === 4.5, row && row[10]);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
