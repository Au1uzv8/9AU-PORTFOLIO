// v9.7.58 — N2: planner uses SIGNALS as a secondary condition
// usage: node tools/test_v9758.js [V9.7.59]
const fs = require('fs');
const dir = 'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\';
const codeVer = process.argv[2] || 'V9.7.58';
const expectVer = codeVer.replace(/^V/, '');
const src = fs.readFileSync(dir + 'PORTFOLIO_DB_Code_' + codeVer + '.gs', 'utf8');

let pass = 0, fail = 0;
const check = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : ' :: ' + x)); };

const version = (src.match(/^const APP_VERSION\s*=\s*'([^']+)'/m) || [])[1];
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

/* ── 1) มีฟังก์ชันครบ ───────────────────────────────────── */
check('มี signalsTechMap_', bodyOf('signalsTechMap_').length > 0);
check('มี techRank_', bodyOf('techRank_').length > 0);
check('มี techIsSell_', bodyOf('techIsSell_').length > 0);

/* ── 2) อ่านคอลัมน์ SIGNALS ครบ ─────────────────────────── */
const sm = bodyOf('signalsTechMap_');
['Ticker', 'Signal Status', 'Priority', 'Score (x/5)', 'RSI (14)', 'Trend (EMA)']
  .forEach(function(col) {
    check('อ่านคอลัมน์ "' + col + '"', sm.indexOf("'" + col + "'") > -1);
  });

/* ── 3) ฟังก์ชันบริสุทธิ์ ─────────────────────────────────── */
const techRank_ = new Function(bodyOf('techRank_') + '; return techRank_;')();
const techIsSell_ = new Function(bodyOf('techIsSell_') + '; return techIsSell_;')();

check('techRank P1 = 1', techRank_('P1') === 1);
check('techRank P2 = 2', techRank_('P2') === 2);
check('techRank P3 = 3', techRank_('P3') === 3);
check('techRank ค่าว่าง = 9', techRank_('') === 9);
check('techRank ตัวพิมพ์เล็ก = 1', techRank_('p1') === 1);
check('techIsSell "SELL: Death Cross" = true', techIsSell_('SELL: Death Cross') === true);
check('techIsSell "Normal (Hold)" = false', techIsSell_('Normal (Hold)') === false);
check('techIsSell ค่าว่าง = false', techIsSell_('') === false);
check('techIsSell "RISK: Momentum Fading" = false', techIsSell_('RISK: Momentum Fading') === false);

/* ── 4) ต่อเข้า rebalancePlan_ ──────────────────────────── */
check('rebalancePlan_ เรียก signalsTechMap_', src.indexOf('const techMap = signalsTechMap_();') > -1);
check('ตัดผู้สมัครที่สัญญาณ SELL', src.indexOf('if (techIsSell_(c.techSignal))') > -1);
check('เรียงด้วย techRank', src.indexOf('(a.techRank - b.techRank)') > -1);
check('note มี tech P?', src.indexOf("'tech ' + (c.tech.priority || '-')") > -1);
check('note มี score และ rsi', src.indexOf('c.techScore + \'/5 rsi \' + r2_(c.tech.rsi)') > -1);
check('รายงานตัวที่ถูกตัดเพราะ SELL', src.indexOf("เทคนิคเป็น SELL '") > -1);
check('ยังคงเรียง MOAT ก่อน', src.indexOf('(b.moat - a.moat) || (a.techRank') > -1);

/* ── 5) พฤติกรรม: เรียงลำดับผู้สมัคร ────────────────────── */
function pick(cands) {
  return cands
    .filter(function(c) { return !techIsSell_(c.techSignal); })
    .sort(function(a, b) {
      return (b.moat - a.moat) || (a.techRank - b.techRank) ||
             (a.priority - b.priority) || (b.gap - a.gap);
    })[0];
}
function C(ticker, moat, pri, gap, techPri, techSignal) {
  return { ticker, moat, priority: pri, gap,
           techRank: techRank_(techPri), techSignal: techSignal || 'Normal (Hold)' };
}
let best = pick([C('A', 4, 0, 2, 'P3'), C('B', 4, 0, 1, 'P1')]);
check('MOAT เท่ากัน -> เลือกเทคนิค P1', best.ticker === 'B', best.ticker);
best = pick([C('A', 5, 0, 1, 'P3'), C('B', 4, 0, 2, 'P1')]);
check('MOAT สูงกว่าชนะเทคนิคที่ดีกว่า', best.ticker === 'A', best.ticker);
best = pick([C('A', 4, 0, 2, 'P1', 'SELL: Death Cross'), C('B', 4, 0, 1, '')]);
check('ตัวที่ SELL ถูกตัด แม้ MOAT เท่ากัน', best.ticker === 'B', best.ticker);
best = pick([C('A', 5, 0, 1, 'P1', 'SELL: Death Cross')]);
check('ถ้าทุกตัว SELL -> ไม่เหลือผู้สมัคร', best === undefined);
best = pick([C('A', 4, 2, 3, 'P2'), C('B', 4, 1, 1, 'P2')]);
check('เทคนิคเท่ากัน -> ใช้ PRIORITY', best.ticker === 'B', best.ticker);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
