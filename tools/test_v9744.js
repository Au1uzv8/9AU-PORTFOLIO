// Local harness for v9.7.44 (FE push must not wipe BE adv20)
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.44.gs';

const src = fs.readFileSync(path, 'utf8');
new Function(src + '\n;globalThis.__C = { APP_VERSION };\n')();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

check('APP_VERSION = 9.7.44', C.APP_VERSION === '9.7.44', C.APP_VERSION);
check('merge พา adv20 ตอน FE เสมอระดับ', src.indexOf('if (!x.adv20 && old.adv20) x.adv20 = old.adv20;') > -1);
check('ipoSaveState รวมของเดิม', src.indexOf('const prev = ipoState_();') > -1);
check('ไม่ลบ adv20 ตอน FE push', src.indexOf('if (old && old.adv20 && !x.adv20) x.adv20 = old.adv20;') > -1);

// functional with stubs
const store = {};
globalThis.prop_ = () => ({ getProperty: k => store[k] || null, setProperty: (k, v) => { store[k] = v; } });
globalThis.nowStr_ = () => '2026-12-11 15:00:00';

function grab(name) {
  const start = src.indexOf('function ' + name + '(');
  let i = src.indexOf('{', start), depth = 0;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(start, j + 1); }
  }
}
const maxMs = (src.match(/const IPO_STATE_MAX_MS_\s*=\s*([^;]+);/) || [])[1] || '86400000';
eval('var IPO_STATE_MAX_MS_ = ' + maxMs + ';\n' + ['ipoState_', 'ipoSaveState_'].map(grab).join('\n') +
     '\n;globalThis.__I = { ipoState_, ipoSaveState_ };');
const I = globalThis.__I;

// seed: BE state with adv20 + a BE-only ticker
store['IPO_STATE'] = JSON.stringify({
  ts: Date.now(), at: '2026-12-11 14:38', source: 'BE',
  items: [
    { ticker: 'BKK:PHAT', market: 'TH', level: 'ZONE', price: 1.33, rsi: 0, dd: 11.9, adv20: 238991, src: 'BE' },
    { ticker: 'ATTO', market: 'US', level: 'ZONE', price: 15.01, rsi: 36, dd: 18.7, adv20: 500000, src: 'BE' }
  ]
});

const res = I.ipoSaveState_({ items: [
  { ticker: 'BKK:PHAT', level: 'ZONE', price: 1.35, rsi: 42, dd: 10.5 },
  { ticker: 'NEWCO', level: 'SETUP', price: 9, rsi: 30, dd: 20 }
] });
const st = I.ipoState_();
const by = {};
st.items.forEach(x => { by[x.ticker] = x; });

check('PHAT adv20 ไม่หาย', by['BKK:PHAT'].adv20 === 238991, by['BKK:PHAT'].adv20);
check('PHAT ได้ราคา/RSI ใหม่', by['BKK:PHAT'].price === 1.35 && by['BKK:PHAT'].rsi === 42);
check('ATTO (BE-only) ไม่ถูกลบ', !!by['ATTO'], Object.keys(by).join(','));
check('NEWCO ถูกเพิ่ม', !!by['NEWCO'] && by['NEWCO'].level === 'SETUP');
check('ATTO ยังมี adv20', by['ATTO'].adv20 === 500000, by['ATTO'].adv20);
check('state ยัง fresh', st.fresh === true);
check('total คืนมา 3', res.total === 3, res.total);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
