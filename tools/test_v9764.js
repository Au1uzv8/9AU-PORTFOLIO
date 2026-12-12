// v9.7.64 — IPO rule from CONFIG + preserve BE fields on FE save
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const codeVer = process.argv[2] || 'V9.7.64';
const src = fs.readFileSync(path.join(root, 'CODE-GS', 'PORTFOLIO_DB', 'PORTFOLIO_DB_Code_' + codeVer + '.gs'), 'utf8');
const fe = fs.readFileSync(path.join(root, 'assets', 'js', 'MyAssets_IPO.js'), 'utf8');

let pass = 0, fail = 0;
const check = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : ' :: ' + x)); };

const version = (src.match(/^const APP_VERSION\s*=\s*'([^']+)'/m) || [])[1];
const expectVer = codeVer.replace(/^V/, '');
check('APP_VERSION = ' + expectVer, version === expectVer, version);

function bodyOf(s, name) {
  const start = s.indexOf('function ' + name + '(');
  if (start < 0) return '';
  let i = s.indexOf('{', start), d = 0;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (c === '{') d++;
    else if (c === '}') { d--; if (d === 0) return s.slice(start, j + 1); }
  }
  return '';
}

/* ── 1) กติกาอ่านจาก CONFIG ─────────────────────────────── */
check('มี ipoRule_', bodyOf(src, 'ipoRule_').length > 0);
check('มี ipoRuleInfo_', bodyOf(src, 'ipoRuleInfo_').length > 0);
check('route ipoRule', src.indexOf("case 'ipoRule':") > -1);
['ipoFibMin', 'ipoFibDeep', 'ipoPeakWin', 'ipoRsiP', 'ipoRsiOS', 'ipoRsiCF', 'ipoRsiLB', 'ipoPivot']
  .forEach(function(k) { check('อ่านคีย์ ' + k, src.indexOf("'" + k + "'") > -1); });
check('ipoServerLevel_ ใช้ ipoRule_', src.indexOf('const rule = ipoRule_();') > -1);
check('ipoState_ แนบ rule', src.indexOf('items: rec.items, rule: rule') > -1);
check('ไม่ hardcode IPO_RULE_ ในตัวคำนวณ', src.indexOf('const rule = IPO_RULE_;') === -1);

/* ── 2) รักษาข้อมูล BE เมื่อ FE บันทึก ───────────────────── */
const save = bodyOf(src, 'ipoSaveState_');
check('พา initMax ต่อ', save.indexOf("'initMax'") > -1);
check('พา fib50 ต่อ', save.indexOf("'fib50'") > -1);
check('พา fib618 ต่อ', save.indexOf("'fib618'") > -1);
check('พา c1-c5 ต่อ', save.indexOf("'c1', 'c2', 'c3', 'c4', 'c5'") > -1);
check('พา pivotLow ต่อ', save.indexOf("'pivotLow'") > -1);

/* ── 3) FE ดึงกติกาจริง ─────────────────────────────────── */
check('FE มี loadIpoRule', fe.indexOf('async function loadIpoRule()') > -1);
check('FE เรียก action=ipoRule', fe.indexOf("api('action=ipoRule')") > -1);
check('FE เรียกก่อนโหลดลิสต์', fe.indexOf('await loadIpoRule();') > -1);
check('FE แปลงเปอร์เซ็นต์เป็นเศษส่วน', fe.indexOf('r.fibMin  > 1 ? r.fibMin / 100') > -1);
check('FE ยังมีค่าเริ่มต้นถ้า API ล่ม', fe.indexOf('catch (e) { /* ใช้ค่าเริ่มต้นในไฟล์ต่อ */ }') > -1);

/* ── v9.7.65: FE ยึดระดับจาก BE ─────────────────────────── */
check('FE มี BE_STATE', fe.indexOf('let BE_STATE') > -1);
check('FE มี loadIpoState', fe.indexOf('async function loadIpoState()') > -1);
check('FE เรียก loadIpoState ก่อนสร้างลิสต์', fe.indexOf('await loadIpoState();') > -1);
check('FE seed ระดับจาก BE', fe.indexOf("level: String(be.level || 'NONE')") > -1);
check('FE ใช้ finalLevel จาก BE', fe.indexOf('const finalLevel = (beEntry && beEntry.level)') > -1);
check('FE ใช้ finalLevel กับ banner', fe.indexOf('setBanner(finalLevel, finalLevel)') > -1);

/* ── 4) จำลองการอ่านกติกา ───────────────────────────────── */
const ruleSrc = bodyOf(src, 'ipoRule_');
const bundle = new Function('getSettings_', 'IPO_RULE_',
  'const r2_ = v => Math.round(v * 100) / 100;' + ruleSrc + '\nreturn ipoRule_;');
const IPO_RULE_ = { fibMin: 0.50, fibDeep: 0.618, rsiP: 9, rsiOS: 30, rsiCF: 35, rsiLB: 10, piv: 3, mf: 12, ms: 26, mg: 9, peakWin: 40 };

let r = bundle(() => ({}), IPO_RULE_)();
check('ไม่มีค่าในชีต → 50%', Math.abs(r.fibMin - 0.5) < 1e-9, r.fibMin);
check('ไม่มีค่าในชีต → 61.8%', Math.abs(r.fibDeep - 0.618) < 1e-9, r.fibDeep);

r = bundle(() => ({ ipoFibMin: '40', ipoFibDeep: '55' }), IPO_RULE_)();
check('ตั้ง 40 ในชีต → 0.40', Math.abs(r.fibMin - 0.40) < 1e-9, r.fibMin);
check('ตั้ง 55 ในชีต → 0.55', Math.abs(r.fibDeep - 0.55) < 1e-9, r.fibDeep);

r = bundle(() => ({ ipoFibMin: '0.4' }), IPO_RULE_)();
check('ใส่เศษส่วน 0.4 ก็ได้', Math.abs(r.fibMin - 0.40) < 1e-9, r.fibMin);

r = bundle(() => ({ ipoFibMin: 'abc' }), IPO_RULE_)();
check('ค่าเพี้ยน → ใช้ค่าเริ่มต้น', Math.abs(r.fibMin - 0.5) < 1e-9, r.fibMin);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
