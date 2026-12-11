// Local harness for v9.7.48 (48a: merge engine into PORTFOLIO_DB)
const fs = require('fs');
const dir = 'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\';
const mainFile = dir + 'PORTFOLIO_DB_Code_V9.7.48.gs';
const main = fs.readFileSync(mainFile, 'utf8');
const scode = fs.readFileSync(dir + 'ENGINE_Signals_Code.gs', 'utf8');
const out   = fs.readFileSync(dir + 'ENGINE_Output.gs', 'utf8');
const fund  = fs.readFileSync(dir + 'ENGINE_Fundamental.gs', 'utf8');
const fe    = fs.readFileSync('D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\assets\\js\\MyAssets_Analysis.js', 'utf8');

new Function(main + '\n;globalThis.__C = { APP_VERSION };\n')();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(n, c, x) { if (c) { pass++; console.log('PASS  ' + n); } else { fail++; console.log('FAIL  ' + n + (x !== undefined ? ' :: ' + x : '')); } }

check('APP_VERSION = 9.7.48', C.APP_VERSION === '9.7.48', C.APP_VERSION);

// routes + auth order
['signals','signalsRefresh','candles','fundamentals','fundamentalsSync','savefundamental','sendfantong'].forEach(a => {
  check('route ' + a, main.indexOf("case '" + a + "'") > -1);
});
check('requireToken_ อยู่ก่อน switch', main.indexOf('requireToken_(p.token)') < main.indexOf("case 'signals'"));
check('engine route ตรวจ наличияไฟล์', main.indexOf('ไม่พบ ENGINE_Signals_Code.gs') > -1);

// engine has no own doGet
check('ENGINE ไม่มี doGet', scode.indexOf('function doGet') < 0);
check('มี doGet เดียวทั้งโปรเจกต์', (main.match(/function doGet/g) || []).length === 1);

// telegram disabled
check('TELEGRAM_ENABLED = false', scode.indexOf('TELEGRAM_ENABLED: false') > -1);
check('sendTelegramAlerts_ มี gate', out.indexOf('if (!CONFIG.TELEGRAM_ENABLED) return') > -1);
check('gate มีครั้งเดียว', (out.match(/if \(!CONFIG\.TELEGRAM_ENABLED\) return/g) || []).length === 1);

// MOAT single rule
check('MOAT_DIV_MIN = 1', fund.indexOf('MOAT_DIV_MIN:      1 ') > -1 || fund.indexOf('MOAT_DIV_MIN: 1 ') > -1);
check('calculateMoatScore_ เรียก computeFundMoat_', fund.slice(fund.indexOf('function calculateMoatScore_'), fund.indexOf('function emptyMoat_')).indexOf('computeFundMoat_') > -1);
check('ไม่มีสูตร decimal เดิม', fund.indexOf('MOAT_DIV_MIN:      0.01') < 0);

// FE
check('FE ชี้ endpoint ใหม่', fe.indexOf('AKfycbw_P74pybIzkQ0SSa0RuO8lFgjbgDh5KSerIoL9NcNR1IVAOJ0Jyz3Vb4-khVlsEfNN') > -1);
check('FE ชี้ endpoint เก่า = 0', fe.indexOf('AKfycbxD5U7trEyV') < 0);
check('FE ส่ง token ใน API', fe.indexOf('&token=${encodeURIComponent(currentToken)}') > -1);
check('FE fetchJsonp เติม token', fe.indexOf('"token=" + encodeURIComponent(currentToken)') > -1);

// no duplicate identifiers
function ids(s) {
  const f = new Set(), v = new Set();
  (s.match(/^function\s+([A-Za-z0-9_$]+)/gm) || []).forEach(m => f.add(m.replace(/^function\s+/, '')));
  (s.match(/^(?:var|let|const)\s+([A-Za-z0-9_$]+)/gm) || []).forEach(m => v.add(m.split(/\s+/)[1]));
  return { f, v };
}
const eng = [scode, out, fund].map(ids);
const seen = new Set(ids(main).f);
let dup = 0;
eng.forEach(o => o.f.forEach(n => { if (seen.has(n)) dup++; }));
check('ไม่มีชื่อฟังก์ชันซ้ำกับ main', dup === 0, dup);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
