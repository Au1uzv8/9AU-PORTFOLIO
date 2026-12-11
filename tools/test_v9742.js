// Local harness for v9.7.42 (IPO liquidity gate: ADV20 median, 5% cap)
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.42.gs';

const src = fs.readFileSync(path, 'utf8');
new Function(src + '\n;globalThis.__C = { APP_VERSION, IPO_ADV_WIN_, IPO_ADV_MAX_PCT_ };\n')();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

check('APP_VERSION = 9.7.42', C.APP_VERSION === '9.7.42', C.APP_VERSION);
check('ADV window 20', C.IPO_ADV_WIN_ === 20, C.IPO_ADV_WIN_);
check('เพดาน 5% ของ ADV', C.IPO_ADV_MAX_PCT_ === 5, C.IPO_ADV_MAX_PCT_);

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
eval('var IPO_ADV_WIN_ = ' + C.IPO_ADV_WIN_ + ';\n' + grab('ipoAdv20_') + '\n;globalThis.__A = { ipoAdv20_ };');
const A = globalThis.__A;

function mkBars(n, vol, close, zeros) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ close: close, volume: (zeros && i < zeros) ? 0 : vol });
  return out;
}

check('20 แท่งเท่ากัน → median = vol×close', A.ipoAdv20_(mkBars(20, 1000, 10)) === 10000, A.ipoAdv20_(mkBars(20, 1000, 10)));
check('แท่งน้อยกว่า 20 → 0', A.ipoAdv20_(mkBars(10, 1000, 10)) === 0, A.ipoAdv20_(mkBars(10, 1000, 10)));
check('volume ว่าง 4 แท่ง (80% ใช้ได้)', A.ipoAdv20_(mkBars(20, 1000, 10, 4)) === 10000, A.ipoAdv20_(mkBars(20, 1000, 10, 4)));
check('volume ว่าง 5 แท่ง (ต่ำกว่า 80%) → 0', A.ipoAdv20_(mkBars(20, 1000, 10, 5)) === 0, A.ipoAdv20_(mkBars(20, 1000, 10, 5)));

// median: 19 แท่ง vol 100 + 1 แท่ง vol 100000 → median ต้องไม่ถูกค่าผิดปกติลาก
const skew = mkBars(20, 100, 10);
skew[19].volume = 100000;
check('median ทนค่าผิดปกติ', A.ipoAdv20_(skew) === 1000, A.ipoAdv20_(skew));

// source checks
check('มี ipoAdv20_', src.indexOf('function ipoAdv20_') > -1);
check('สแกนเก็บ adv20', src.indexOf("adv20: r2_(adv)") > -1);
check('merge ส่ง adv20 ข้ามฝั่ง', src.indexOf('if (!old.adv20 && x.adv20) old.adv20 = x.adv20;') > -1);
check('ipoPick เช็ก adv', src.indexOf('if (!(adv > 0)) {') > -1);
check('ข้ามเมื่อไม่มี ADV', src.indexOf('ไม่มีข้อมูลสภาพคล่อง (ADV20)') > -1);
check('cap 5% ADV', src.indexOf('adv * IPO_ADV_MAX_PCT_ / 100') > -1);
check('ข้ามเมื่อ 5% ADV ไม่ถึง lot', src.indexOf('สภาพคล่องต่ำ — 5% ADV20') > -1);
check('แสดง order/ADV ใน note', src.indexOf("' · order '") > -1);
check('แสดง order/ADV ใน line', src.indexOf('% ของ ADV20') > -1);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
