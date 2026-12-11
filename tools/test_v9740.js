// Local harness for v9.7.40 (server-side IPO scan + merge with FE state)
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.40.gs';

const src = fs.readFileSync(path, 'utf8');
new Function(src + '\n;globalThis.__C = { APP_VERSION, IPO_SCAN_PEAK_, IPO_LEVEL_RANK_ };\n')();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

check('APP_VERSION = 9.7.40', C.APP_VERSION === '9.7.40', C.APP_VERSION);
check('peak window 40', C.IPO_SCAN_PEAK_ === 40, C.IPO_SCAN_PEAK_);
check('router ipoScanNow', src.indexOf("case 'ipoScanNow'") > -1);
check('router installIpoTriggers', src.indexOf("case 'installIpoTriggers'") > -1);
check('trigger 08:15', src.indexOf('.atHour(8).nearMinute(15)') > -1);
check('trigger 19:45', src.indexOf('.atHour(19).nearMinute(45)') > -1);
check('ใช้ yahooSymbol_', src.indexOf('yahooSymbol_(t, market)') > -1);
check('merge เก็บระดับสูงสุด', src.indexOf('if (oldR > newR)') > -1);

// stubs
const store = {};
globalThis.prop_ = () => ({ getProperty: k => store[k] || null, setProperty: (k, v) => { store[k] = v; } });
globalThis.nowStr_ = () => '2026-12-11 19:45:00';
globalThis.r2_ = v => Math.round((Number(v) || 0) * 100) / 100;
globalThis.sysLog_ = () => {};
globalThis.getIPOList_ = () => ([
  { ticker: 'AAA', ipoPrice: 100 },
  { ticker: 'BKK:BBB', ipoPrice: 50 }
]);
globalThis.yahooSymbol_ = (t, m) => (String(t).indexOf('BKK:') === 0 ? String(t).replace('BKK:', '') + '.BK' : String(t));
globalThis.getIPOChartData_ = sym => {
  const base = sym === 'BBB.BK' ? 50 : 100;
  const bars = [];
  for (let i = 0; i < 45; i++) bars.push({ time: '2026-01-' + (i + 1), open: base, high: base, low: base * 0.9, close: base, volume: 1 });
  bars[bars.length - 1].close = base * 0.8;   /* -20% จาก peak */
  return bars;
};

function grab(name) {
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('not found ' + name);
  let i = src.indexOf('{', start), depth = 0;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(start, j + 1); }
  }
  throw new Error('unbalanced ' + name);
}
const fns = ['ipoServerLevel_', 'ipoAdv20_', 'ipoState_', 'ipoScanServer_'].map(grab).join('\n');
const maxMs = (src.match(/const IPO_STATE_MAX_MS_\s*=\s*([^;]+);/) || [])[1] || '86400000';
const advWin = (src.match(/const IPO_ADV_WIN_\s*=\s*([^;]+);/) || [])[1] || '20';
eval('var IPO_SCAN_PEAK_ = ' + C.IPO_SCAN_PEAK_ + ';\nvar IPO_LEVEL_RANK_ = ' + JSON.stringify(C.IPO_LEVEL_RANK_) +
     ';\nvar IPO_STATE_MAX_MS_ = ' + maxMs + ';\nvar IPO_ADV_WIN_ = ' + advWin + ';\n' +
     fns + '\n;globalThis.__S = { ipoServerLevel_, ipoState_, ipoScanServer_ };');
const S = globalThis.__S;

// pure math
const barsDeep = [{ high: 100, close: 100 }, { high: 100, close: 70 }];
const z = S.ipoServerLevel_(barsDeep, 90);
check('c1+c2 → ZONE', z.level === 'ZONE', JSON.stringify(z));
check('dd เป็นเปอร์เซ็นต์', z.dd === 30, z.dd);
const barsShallow = [{ high: 100, close: 100 }, { high: 100, close: 95 }];
const w = S.ipoServerLevel_(barsShallow, 98);
check('ต่ำกว่า IPO → อย่างน้อย ZONE (c1 ⇒ c2)', w.level === 'ZONE', JSON.stringify(w));
const n = S.ipoServerLevel_([{ high: 100, close: 120 }], 90);
check('เหนือ IPO → NONE', n.level === 'NONE', JSON.stringify(n));
check('ipoPrice 0 → null', S.ipoServerLevel_(barsDeep, 0) === null);

// merge: FE SETUP ต้องชนะ BE ZONE
store['IPO_STATE'] = JSON.stringify({ ts: Date.now(), at: '2026-12-11 14:00',
  source: 'FE', items: [{ ticker: 'AAA', market: 'US', level: 'SETUP', price: 79, rsi: 40, dd: 21 }] });
const res = S.ipoScanServer_();
const state = S.ipoState_();
const aaa = state.items.filter(x => x.ticker === 'AAA')[0];
const bbb = state.items.filter(x => x.ticker === 'BKK:BBB')[0];
check('สแกนได้ 2 ตัว', res.ok === 2, JSON.stringify(res));
check('AAA คงระดับ SETUP จาก FE', aaa.level === 'SETUP', aaa.level);
check('AAA ได้ ZONE จาก BE', bbb.level === 'ZONE', bbb.level);
check('BBB เป็นตลาด TH', bbb.market === 'TH', bbb.market);
check('BBB มี dd จาก BE', bbb.dd === 20, bbb.dd);
check('source ของ state = BE', JSON.parse(store['IPO_STATE']).source === 'BE', JSON.parse(store['IPO_STATE']).source);
check('บันทึก ts ใหม่', state.fresh === true);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
