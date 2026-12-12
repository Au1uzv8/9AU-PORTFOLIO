// v9.7.60 — P1 fee audit (slip authoritative) + P2 latest bounce leg
const fs = require('fs');
const dir = 'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\';
const codeVer = process.argv[2] || 'V9.7.60';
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

/* ── 1) P1: มีเครื่องมือตรวจและเกณฑ์คลาดเคลื่อน ─────────── */
check('มี feeAudit_', bodyOf('feeAudit_').length > 0);
check('มี feeTolerance_', bodyOf('feeTolerance_').length > 0);
check('route feeAudit', src.indexOf("case 'feeAudit'") > -1);
check('เกณฑ์ US 0.02', src.indexOf("num('feeTolUSD', 0.02)") > -1);
check('เกณฑ์ TH 0.10', src.indexOf("num('feeTolTHB', 0.10)") > -1);
check('โหมดอ่านอย่างเดียว', src.indexOf('READ-ONLY') > -1);
check('flag OVER เมื่อต่างเกิน', src.indexOf("flag = 'OVER'") > -1);
check('flag MISSING เมื่อไม่มีค่า', src.indexOf("flag = 'MISSING'") > -1);
check('ไม่เขียนชีตใน feeAudit_', bodyOf('feeAudit_').indexOf('.setValue') === -1 &&
  bodyOf('feeAudit_').indexOf('.setValues') === -1);

/* ── 2) P2: ค่าเริ่มต้นโซน 50–68 ─────────────────────────── */
const def = (src.match(/const RR_FIBO_DEFAULT_ = \{([^}]+)\}/) || [])[1] || '';
check('default fibShallow = 0.50', /fibShallow:\s*0\.50/.test(def), def);
check('default fibDeep = 0.68', /fibDeep:\s*0\.68/.test(def), def);
check('config อ่านค่าเริ่มต้น 50', src.indexOf("num(s.rrFiboShallow, 50)") > -1);
check('config อ่านค่าเริ่มต้น 68', src.indexOf("num(s.rrFiboDeep,    68)") > -1);
check('Fibo skip แล้วถอยไปใช้ราคาชีต', src.indexOf('fibo skip → sheet') > -1);

/* ── 3) พฤติกรรม: หาขาเด้งล่าสุด ─────────────────────────── */
const coreSrc = bodyOf('rrFiboCore_');
const pickSrc = bodyOf('rrFiboPickRebuy_');
const DEF = { enabled: true, swingBars: 40, fibShallow: 0.50, fibDeep: 0.68, minGapPct: 5, rsiFloor: 30, rsiCeil: 70 };
const bundle = new Function('RR_FIBO_DEFAULT_', coreSrc + '\n' + pickSrc +
  '\nreturn { rrFiboCore_, rrFiboPickRebuy_ };');
const { rrFiboCore_, rrFiboPickRebuy_ } = bundle(DEF);

/* จำลอง SPCX: ยอด 166.18 แท่งต้น แล้วไหลลงถึงก้น 112.93 แท่งที่ 28 แล้วเด้งถึง 146.90 แท่งสุดท้าย */
function spcxBars() {
  const b = [];
  for (let i = 0; i < 40; i++) b.push({ high: 0, low: 0, close: 0 });
  b[3].high = 166.18; b[3].low = 150.00; b[3].close = 160.00;
  for (let i = 0; i < 40; i++) {
    if (i === 3) continue;
    if (i < 28) { b[i].high = 165 - i * 1.6; b[i].low = 150 - i * 1.3; b[i].close = 158 - i * 1.5; }
    else if (i === 28) { b[i].high = 120; b[i].low = 112.93; b[i].close = 118; }
    else { b[i].high = 120 + (i - 28) * 2.65; b[i].low = 114 + (i - 28) * 2.4; b[i].close = 118 + (i - 28) * 2.5; }
  }
  b[39].high = 146.90; b[39].low = 136.60; b[39].close = 144.76;
  return b;
}

const core = rrFiboCore_(spcxBars(), DEF);
check('SPCX ได้ swing (ไม่ถูกข้าม)', core.ok === true, core.reason);
check('ก้น = 112.93', Math.abs(core.lo - 112.93) < 0.01, core.lo);
check('ยอดหลังก้น = 146.90', Math.abs(core.hi - 146.90) < 0.01, core.hi);
check('upLeg = true', core.upLeg === true);
check('ก้นอยู่ก่อนยอด', core.loIdx < core.hiIdx, core.loIdx + '/' + core.hiIdx);
check('fib50 ≈ 129.92', Math.abs(core.fibShallow - 129.92) < 0.05, core.fibShallow);
check('fib68 ≈ 123.80', Math.abs(core.fibDeep - 123.80) < 0.05, core.fibDeep);

const pick = rrFiboPickRebuy_(core, 133.5, DEF);
check('ซื้อคืนติดเพดาน 5% ≈ 126.83', pick.skip === false && Math.abs(pick.rebuy - 126.83) < 0.05, pick.rebuy);

/* ขาลงล้วน ไม่มีขาเด้งหลังก้น */
const down = [];
for (let i = 0; i < 40; i++) down.push({ high: 200 - i * 2, low: 198 - i * 2, close: 199 - i * 2 });
const cDown = rrFiboCore_(down, DEF);
check('ขาลงล้วน → ข้าม (ไม่มีขาเด้ง)', cDown.ok === false, cDown.reason);

/* แท่งไม่พอ */
check('แท่ง 20 → ข้าม', rrFiboCore_(spcxBars().slice(0, 20), DEF).ok === false);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
