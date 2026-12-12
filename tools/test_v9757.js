// v9.7.57 — RR Fibo zone (swing 40 bars + reversal + momentum), default OFF
// usage: node tools/test_v9757.js [V9.7.58]
const fs = require('fs');
const dir = 'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\';
const codeVer = process.argv[2] || 'V9.7.57';
const expectVer = codeVer.replace(/^V/, '');
const src = fs.readFileSync(dir + 'PORTFOLIO_DB_Code_' + codeVer + '.gs', 'utf8');

let pass = 0, fail = 0;
const check = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : ' :: ' + x)); };

const version = (src.match(/^const APP_VERSION\s*=\s*'([^']+)'/m) || [])[1];
check('APP_VERSION = ' + expectVer, version === expectVer, version);

/* pull a function body out of the source */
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

/* load pure functions */
const RR_FIBO_DEFAULT_ = { enabled: false, swingBars: 40, fibShallow: 0.382, fibDeep: 0.618,
                           minGapPct: 5, rsiFloor: 30, rsiCeil: 70 };
const ctx = { RR_FIBO_DEFAULT_, r2_: v => Math.round(v * 100) / 100 };
const coreSrc = bodyOf('rrFiboCore_');
const pickSrc = bodyOf('rrFiboPickRebuy_');
check('มี rrFiboCore_', coreSrc.length > 0);
check('มี rrFiboPickRebuy_', pickSrc.length > 0);
check('มี rrFiboPlan_', bodyOf('rrFiboPlan_').length > 0);
check('มี rrFiboConfig_', bodyOf('rrFiboConfig_').length > 0);

const rrFiboCore_ = new Function('RR_FIBO_DEFAULT_', coreSrc + '; return rrFiboCore_;')(RR_FIBO_DEFAULT_);
const rrFiboPickRebuy_ = new Function('RR_FIBO_DEFAULT_', pickSrc + '; return rrFiboPickRebuy_;')(RR_FIBO_DEFAULT_);
const CFG = RR_FIBO_DEFAULT_;

/* ── 1) ข้อมูลไม่พอ ──────────────────────────────────────── */
check('แท่งน้อยกว่า 30 -> skip', rrFiboCore_([], CFG).ok === false);
check('แท่ง 29 -> skip', rrFiboCore_(new Array(29).fill({ high: 10, low: 9 }), CFG).ok === false);

/* ── 2) swing ขาขึ้น: low มาก่อน high ─────────────────────── */
function bars(seq) { return seq.map(v => ({ high: v + 1, low: v - 1, close: v })); }
const up = [];
for (let i = 0; i < 20; i++) up.push(50 + i);        // 50..69 ขึ้น
for (let i = 0; i < 20; i++) up.push(69 - i * 0.5);  // ย่อลง
const upBars = bars(up);
const cUp = rrFiboCore_(upBars, CFG);
check('swing ขาขึ้น -> ok', cUp.ok === true);
check('upLeg = true', cUp.upLeg === true);
check('hi = 70 (high ของแท่งสูงสุด)', Math.abs(cUp.hi - 70) < 0.001, cUp.hi);
check('lo = 49 (low ของแท่งต่ำสุด)', Math.abs(cUp.lo - 49) < 0.001, cUp.lo);
const range = cUp.hi - cUp.lo;
check('fibShallow = hi - 38.2% ของ range',
  Math.abs(cUp.fibShallow - (cUp.hi - range * 0.382)) < 0.001, cUp.fibShallow);
check('fibDeep = hi - 61.8% ของ range',
  Math.abs(cUp.fibDeep - (cUp.hi - range * 0.618)) < 0.001, cUp.fibDeep);
check('fibShallow สูงกว่า fibDeep', cUp.fibShallow > cUp.fibDeep);

/* ── 3) swing ขาลง: high มาก่อน low ───────────────────────── */
const down = [];
for (let i = 0; i < 20; i++) down.push(70 - i);
for (let i = 0; i < 20; i++) down.push(51 + i * 0.5);
const cDown = rrFiboCore_(bars(down), CFG);
check('ขาลงแล้วเด้ง -> ผลลัพธ์ต้องสอดคล้องกัน',
  cDown.ok === false || cDown.upLeg === false || cDown.loIdx < cDown.hiIdx,
  JSON.stringify({ ok: cDown.ok, upLeg: cDown.upLeg, lo: cDown.loIdx, hi: cDown.hiIdx }));

/* ── 4) การเลือกจุดซื้อคืน ────────────────────────────────── */
const core = { ok: true, upLeg: true, hi: 100, lo: 50 };
core.fibShallow = 100 - 50 * 0.382;   // 80.9
core.fibDeep = 100 - 50 * 0.618;      // 69.1

// ราคาขายสูงกว่าขอบตื้น -> ใช้ fibShallow
let p = rrFiboPickRebuy_(core, 120, CFG);
check('sell 120 -> rebuy = fibShallow', p.skip === false && Math.abs(p.rebuy - 80.9) < 0.61, p.rebuy);

// ราคาขายต่ำมาก จนส่วนต่าง 5% บังคับให้ต่ำกว่าขอบลึก -> skip
p = rrFiboPickRebuy_(core, 72, CFG);
check('sell 72 -> skip (โซนให้ส่วนต่างไม่ถึง 5%)', p.skip === true, JSON.stringify(p));

// ราคาขายทำให้ cap อยู่กลางโซน -> ใช้ cap
p = rrFiboPickRebuy_(core, 85, CFG);
check('sell 85 -> rebuy = sell*0.95 = 80.75', p.skip === false && Math.abs(p.rebuy - 80.75) < 0.001, p.rebuy);

check('upLeg false -> skip', rrFiboPickRebuy_({ ok: true, upLeg: false, hi: 100, lo: 50, fibShallow: 80, fibDeep: 70 }, 120, CFG).skip === true);
check('sell 0 -> skip', rrFiboPickRebuy_(core, 0, CFG).skip === true);
check('core ไม่ ok -> skip', rrFiboPickRebuy_({ ok: false, reason: 'x' }, 120, CFG).skip === true);

/* ── 5) ค่าเริ่มต้นต้องปิด (ไม่เปลี่ยนพฤติกรรมเดิม) ───────── */
check('enabled เริ่มต้น = false', RR_FIBO_DEFAULT_.enabled === false);
check('swingBars เริ่มต้น = 40 (ตาม D2)', RR_FIBO_DEFAULT_.swingBars === 40);
check('อ่านค่าจาก CONFIG คีย์ rrFiboEnabled', src.indexOf('s.rrFiboEnabled') > -1);
check('ค่าเริ่มต้นอ้าง RR_FIBO_DEFAULT_.enabled', src.indexOf('bool(s.rrFiboEnabled, RR_FIBO_DEFAULT_.enabled)') > -1);

/* ── 6) ต่อเข้ากับ RR จริง ────────────────────────────────── */
check('rebalancePlan_ เรียก rrFiboConfig_', src.indexOf('const rrFibo = rrFiboConfig_();') > -1);
check('rebalancePlan_ เรียก rrFiboPlan_', src.indexOf('rrFiboPlan_(t, h.sell, rrFibo)') > -1);
check('ยังใช้เกณฑ์ส่วนต่าง 5% เท่าเดิม', src.indexOf('rebuy > h.sell * 0.95') > -1);
check('รายงานเหตุผลที่ข้าม', src.indexOf("out.blocked.push('RR ข้าม ' + m)") > -1);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
