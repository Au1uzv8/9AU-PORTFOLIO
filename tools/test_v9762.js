// v9.7.62 — IPO ตามโมเดลต้นทาง (F3 + C1–C5)
const fs = require('fs');
const dir = 'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\';
const codeVer = process.argv[2] || 'V9.7.62';
const src = fs.readFileSync(dir + 'PORTFOLIO_DB_Code_' + codeVer + '.gs', 'utf8');

let pass = 0, fail = 0;
const check = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : ' :: ' + x)); };

const version = (src.match(/^const APP_VERSION\s*=\s*'([^']+)'/m) || [])[1];
const expectVer = codeVer.replace(/^V/, '');
check('APP_VERSION = ' + expectVer, version === expectVer, version);

function bodyOf(name) {
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) return '';
  let i = src.indexOf('{', start), d = 0;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (c === '{') d++;
    else if (c === '}') { d--; if (d === 0) return src.slice(start, j + 1); }
  }
  return '';
}

/* ── 1) มีของครบ ─────────────────────────────────────────── */
['ipoRsiSeries_', 'ipoEmaSeries_', 'ipoMacdLine_', 'ipoPivotLows_', 'ipoServerLevel_']
  .forEach(function(n) { check('มี ' + n, bodyOf(n).length > 0); });
check('มีกติกา IPO_RULE_', src.indexOf('const IPO_RULE_') > -1);
check('fibMin 0.50', /fibMin:\s*0\.50/.test(src));
check('fibDeep 0.618', /fibDeep:\s*0\.618/.test(src));
check('peakWin 40', /peakWin:\s*40/.test(src));
check('ใช้ F3 = initMax × (1 − p)', src.indexOf('initMax * (1 - rule.fibMin)') > -1);
check('ใช้ fib618 = initMax × (1 − deep)', src.indexOf('initMax * (1 - rule.fibDeep)') > -1);
check('ส่ง ipoDate จาก ipoScanServer_', src.indexOf('ipoServerLevel_(bars, ipoPrice, it.ipoDate)') > -1);
check('มีระดับ SETUP/TRIGGER', src.indexOf("level = 'SETUP'") > -1 && src.indexOf("level = 'TRIGGER'") > -1);

/* ── 2) โหลดฟังก์ชันมาทดสอบ ─────────────────────────────── */
const ruleSrc = (src.match(/const IPO_RULE_ = \{[\s\S]*?\};/) || [''])[0];
const bundle = new Function('r2_', 'getSettings_',
  ruleSrc + '\n' +
  bodyOf('ipoRule_') + '\n' +
  bodyOf('ipoRsiSeries_') + '\n' +
  bodyOf('ipoEmaSeries_') + '\n' +
  bodyOf('ipoMacdLine_') + '\n' +
  bodyOf('ipoPivotLows_') + '\n' +
  bodyOf('ipoServerLevel_') + '\n' +
  'return { ipoServerLevel_, ipoRsiSeries_, ipoPivotLows_ };');
const { ipoServerLevel_, ipoRsiSeries_, ipoPivotLows_ } = bundle(
  function(v) { return Math.round((Number(v) + Number.EPSILON) * 100) / 100; },
  function() { return {}; }
);

function mkBars(n, f) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.UTC(2026, 0, 1 + i));
    const iso = d.toISOString().slice(0, 10);
    const v = f(i);
    out.push({ time: iso, date: iso, high: v, low: v - 2, close: v - 1, volume: 1000 });
  }
  return out;
}

/* ยอด 200 ที่แท่ง 5 แล้วไหลลงถึง ~82 ตอนท้าย */
function fallingBars() {
  return mkBars(60, function(i) { return i <= 5 ? 100 + i * 20 : 200 - (i - 5) * 2.2; });
}

const bars = fallingBars();
const r = ipoServerLevel_(bars, 150, '2026-01-01');
check('คืนผลลัพธ์', !!r);
check('C1 = true (ราคา < IPO)', r.c1 === true, r.price);
check('initMax = 200', Math.abs(r.initMax - 200) < 0.01, r.initMax);
check('fib50 = 100 (F3)', Math.abs(r.fib50 - 100) < 0.01, r.fib50);
check('fib618 = 76.4 (F3)', Math.abs(r.fib618 - 76.4) < 0.05, r.fib618);
check('dd คำนวณจากยอด', Math.abs(r.dd - ((200 - r.price) / 200 * 100)) < 0.05, r.dd);
check('C2 = true (dd ≥ 50%)', r.c2 === true, r.dd);
check('ระดับอย่างน้อย ZONE', ['ZONE', 'SETUP', 'TRIGGER'].indexOf(r.level) > -1, r.level);
check('มี flag ครบ 5 ตัว', ['c1', 'c2', 'c3', 'c4', 'c5'].every(function(k) { return typeof r[k] === 'boolean'; }));
check('มี pivotLow', typeof r.pivotLow === 'number');

/* ── 3) จุดยึดยอด: ตัดแท่งก่อน IPO ออก ─────────────────── */
const pre = mkBars(5, function() { return 300; }).map(function(b) { return { time: '2025-12-01', date: '2025-12-01', high: 300, low: 298, close: 299, volume: 1 }; });
const withPre = pre.concat(bars);
const r2 = ipoServerLevel_(withPre, 150, '2026-01-01');
check('แท่งก่อน IPO ไม่ถูกนับเป็นยอด', Math.abs(r2.initMax - 200) < 0.01, r2.initMax);
check('anchor ถูกบันทึก', r2.anchor === '2026-01-01', r2.anchor);

/* ── 4) ราคาเหนือ IPO → NONE ────────────────────────────── */
const flat = mkBars(60, function() { return 160; });
const r3 = ipoServerLevel_(flat, 100, '2026-01-01');
check('ราคา > IPO → C1 false', r3.c1 === false, r3.price);
check('C1 false → ระดับ NONE', r3.level === 'NONE', r3.level);

/* ── 5) ตัวช่วยคำนวณ ────────────────────────────────────── */
const up = [];
for (let i = 0; i < 30; i++) up.push(100 + i);
const upRsi = ipoRsiSeries_(up, 9);
check('RSI ขาขึ้น = 100', upRsi[29] === 100, upRsi[29]);
const dn = [];
for (let i = 0; i < 30; i++) dn.push(200 - i);
check('RSI ขาลง = 0', ipoRsiSeries_(dn, 9)[29] === 0, ipoRsiSeries_(dn, 9)[29]);

const pivBars = [
  { low: 10 }, { low: 9 }, { low: 8 }, { low: 7 }, { low: 6 },
  { low: 5 }, { low: 6 }, { low: 7 }, { low: 8 }, { low: 9 }
];
const pv = ipoPivotLows_(pivBars, 2);
check('พบ pivot low ที่ตำแหน่ง 5', pv.length === 1 && pv[0] === 5, JSON.stringify(pv));

/* ── 6) ไม่ regress: ยังคืนฟิลด์เดิม ─────────────────────── */
['price', 'dd', 'initMax', 'fib50', 'level'].forEach(function(k) {
  check('ยังมีฟิลด์เดิม: ' + k, r[k] !== undefined);
});

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
