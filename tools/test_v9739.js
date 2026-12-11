// Local harness for v9.7.39 (IPO เป็นแหล่งผู้สมัครซื้อ · FE push + BE state)
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.39.gs';

const src = fs.readFileSync(path, 'utf8');
new Function(src + '\n;globalThis.__C = { APP_VERSION, IPO_LEVEL_RANK_, IPO_STATE_MAX_MS_, IPO_MAX_PER_WEEK_, IPO_MAX_CONCURRENT_ };\n')();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

check('APP_VERSION = 9.7.39', C.APP_VERSION === '9.7.39', C.APP_VERSION);
check('ZONE ได้ rank 1', C.IPO_LEVEL_RANK_.ZONE === 1);
check('WATCH ได้ rank 0 (ใช้ไม่ได้)', C.IPO_LEVEL_RANK_.WATCH === 0);
check('TRIGGER สูงสุด', C.IPO_LEVEL_RANK_.TRIGGER === 3);
check('TTL 24 ชม.', C.IPO_STATE_MAX_MS_ === 86400000);
check('เพดาน 1/สัปดาห์', C.IPO_MAX_PER_WEEK_ === 1);
check('ถือพร้อมกัน 2', C.IPO_MAX_CONCURRENT_ === 2);

// functional: save / read / TTL
const store = {};
globalThis.prop_ = () => ({ getProperty: k => store[k] || null, setProperty: (k, v) => { store[k] = v; } });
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
const fns = ['ipoSaveState_', 'ipoState_'].map(grab).join('\n');
function nowStr_() { return '2026-12-11 13:30:00'; }
eval('var IPO_STATE_MAX_MS_ = ' + C.IPO_STATE_MAX_MS_ + ';\n' + fns + '\n;globalThis.__IPO = { ipoSaveState_, ipoState_ };');
const I = globalThis.__IPO;

I.ipoSaveState_({ items: [
  { ticker: 'foil', level: 'SETUP', price: 21.8, rsi: 32.1, dd: 0.18 },
  { ticker: 'BKK:TIPAK', level: 'ZONE', price: 1.39, rsi: 33.1, dd: 0.12 },
  { ticker: '', level: 'ZONE', price: 1, rsi: 30, dd: 0 }
] });
const st = I.ipoState_();
check('บันทึกแล้ว fresh', st.fresh === true);
check('ตัด ticker ว่าง', st.items.length === 2, st.items.length);
check('ticker เป็นตัวพิมพ์ใหญ่', st.items[0].ticker === 'FOIL', st.items[0].ticker);
check('market TH จาก BKK:', st.items.filter(x => x.market === 'TH').length === 1);
check('market US', st.items.filter(x => x.market === 'US').length === 1);
check('เก็บ price/rsi/dd', st.items[0].price === 21.8 && st.items[0].rsi === 32.1);

// TTL: ย้อน ts 25 ชม.
const rec = JSON.parse(store['IPO_STATE']);
rec.ts = Date.now() - 25 * 3600 * 1000;
store['IPO_STATE'] = JSON.stringify(rec);
check('เกิน 24 ชม. = stale', I.ipoState_().fresh === false);

// ไม่มีข้อมูล
store['IPO_STATE'] = 'null';
check('ไม่มี state = fresh false', I.ipoState_().fresh === false && I.ipoState_().items.length === 0);

// source checks
check('router ipoState', src.indexOf("case 'ipoState'") > -1);
check('router ipoSaveState', src.indexOf("case 'ipoSaveState'") > -1);
check('มี ipoPick ใน rebalancePlan_', src.indexOf('const ipoPick = function(mk, budgetTHB)') > -1);
check('IPO ใช้ ZONE ขึ้นไป', src.indexOf('(IPO_LEVEL_RANK_[x.level] || 0) >= 1') > -1);
check('IPO มาก่อน rebalance buy', src.indexOf("let ipoMade = false;") > -1 && src.indexOf("if (dev <= -cfg.tol && !ipoMade)") > -1);
check('เช็ก halt ก่อนซื้อ IPO', src.indexOf("IPO: หยุดเทรดวันนี้") > -1);
check('เพดานสัปดาห์', src.indexOf('IPO: ครบเพดาน 1 ไม้/สัปดาห์') > -1);
check('เพดานถือพร้อมกัน', src.indexOf("IPO: ถือครบ ' + IPO_MAX_CONCURRENT_") > -1);
check('Tier C cap 10%', src.indexOf('st.nw * 0.10') > -1);
check('note [AUTO:IPO]', src.indexOf("'[AUTO:IPO] '") > -1);
check('มี ipoCountSince_', src.indexOf('function ipoCountSince_') > -1);
check('มี ipoOpenCount_', src.indexOf('function ipoOpenCount_') > -1);
check('fallback แจ้งเมื่อไม่มีข้อมูล', src.indexOf('fallback = ไม่ซื้อ') > -1);

// FE
const fe = fs.readFileSync('D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\assets\\js\\MyAssets_IPO.js', 'utf8');
check('FE push หลัง scanAll', fe.indexOf('pushIpoState();') > -1);
check('FE ส่ง ipoSaveState', fe.indexOf('action=ipoSaveState') > -1);
check('FE เก็บ price ใน state', fe.indexOf('price: result.price') > -1);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
