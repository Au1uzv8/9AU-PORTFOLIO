// v9.7.63 — IPO merge: BE owns the data, a fresh scan always wins
const fs = require('fs');
const dir = 'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\';
const codeVer = process.argv[2] || 'V9.7.63';
const src = fs.readFileSync(dir + 'PORTFOLIO_DB_Code_' + codeVer + '.gs', 'utf8');

let pass = 0, fail = 0;
const check = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : ' :: ' + x)); };

const version = (src.match(/^const APP_VERSION\s*=\s*'([^']+)'/m) || [])[1];
const expectVer = codeVer.replace(/^V/, '');
check('APP_VERSION = ' + expectVer, version === expectVer, version);

/* ── 1) ไม่มีกติกา "เก็บระดับสูงกว่า" แล้ว ───────────────── */
check('ไม่มี rank comparison เดิม', src.indexOf('if (oldR > newR)') === -1);
check('ไม่มี oldR === newR', src.indexOf('oldR === newR') === -1);
check('ผลใหม่ทับเสมอ', src.indexOf('merged[x.ticker] = x;') > -1);
check('adv20 ยังถูกพาต่อ', src.indexOf('if (!x.adv20 && old.adv20) x.adv20 = old.adv20;') > -1);
check('มีหมายเหตุ BE เป็นเจ้าของข้อมูล', src.indexOf('BE เป็นเจ้าของข้อมูล') > -1);

/* ── 2) จำลอง merge ──────────────────────────────────────── */
function merge(prev, fresh) {
  const merged = {};
  (prev || []).forEach(function(x) { merged[String(x.ticker).toUpperCase()] = x; });
  fresh.forEach(function(x) {
    const old = merged[x.ticker];
    if (old) {
      if (!x.adv20 && old.adv20) x.adv20 = old.adv20;
    }
    merged[x.ticker] = x;
  });
  return Object.keys(merged).map(function(k) { return merged[k]; });
}

const prev = [
  { ticker: 'SKHY', level: 'ZONE', src: 'FE', fib50: null, adv20: 1000 },
  { ticker: 'SPCX', level: 'ZONE', src: 'FE', fib50: null }
];
const fresh = [
  { ticker: 'SKHY', level: 'WATCH', src: 'BE', fib50: 50, adv20: 0 },
  { ticker: 'SPCX', level: 'NONE', src: 'BE', fib50: 112.82 }
];

const out = merge(prev.map(function(x) { return Object.assign({}, x); }), fresh.map(function(x) { return Object.assign({}, x); }));
const by = {};
out.forEach(function(x) { by[x.ticker] = x; });

check('SKHY ถูกทับด้วยผลใหม่ (WATCH)', by.SKHY.level === 'WATCH', by.SKHY.level);
check('SKHY ได้ fib50 ใหม่', by.SKHY.fib50 === 50, by.SKHY.fib50);
check('SKHY ยังได้ adv20 เดิม', by.SKHY.adv20 === 1000, by.SKHY.adv20);
check('SPCX ถูกทับ (NONE)', by.SPCX.level === 'NONE', by.SPCX.level);
check('SPCX ได้ fib50 ใหม่', Math.abs(by.SPCX.fib50 - 112.82) < 0.01);
check('จำนวนรายการไม่เพิ่มขึ้น', out.length === 2, out.length);

/* ตัวที่ไม่ถูกสแกนรอบนี้ยังอยู่ */
const out2 = merge([{ ticker: 'OLD', level: 'ZONE', src: 'FE' }], [{ ticker: 'NEW', level: 'WATCH', src: 'BE' }]);
check('ตัวที่ไม่ได้สแกนยังถูกเก็บไว้', out2.length === 2);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
