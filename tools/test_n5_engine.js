// N5 readiness check — engine files may be pasted into the PORTFOLIO_DB project safely
const fs = require('fs');
const path = require('path');

const dir = 'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\';
const FILES = [
  'PORTFOLIO_DB_Code_V9.7.56.gs',
  'ENGINE_Signals_Code.gs',
  'ENGINE_Signals.gs',
  'ENGINE_Output.gs',
  'ENGINE_Fundamental.gs',
];
const src = {};
FILES.forEach(function(f) { src[f] = fs.readFileSync(dir + f, 'utf8'); });

let pass = 0, fail = 0;
const check = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : ' :: ' + x)); };

/* 1) build stamp */
const sigBuild = (src['ENGINE_Signals_Code.gs'].match(/var ENGINE_SIGNALS_BUILD\s*=\s*'([^']+)'/) || [])[1];
check('ENGINE_SIGNALS_BUILD = 9.7.56', sigBuild === '9.7.56', sigBuild);
const fundBuild = (src['ENGINE_Fundamental.gs'].match(/var ENGINE_FUND_BUILD\s*=\s*'([^']+)'/) || [])[1];
check('ENGINE_FUND_BUILD = 9.7.56', fundBuild === '9.7.56', fundBuild);

/* 2) no doGet anywhere in engine files (trap from the handoff) */
const engineFiles = ['ENGINE_Signals_Code.gs', 'ENGINE_Signals.gs', 'ENGINE_Output.gs', 'ENGINE_Fundamental.gs'];
let doGetHits = [];
engineFiles.forEach(function(f) {
  const m = src[f].match(/^\s*function\s+doGet\s*\(/m);
  if (m) doGetHits.push(f);
});
check('ไม่มี function doGet ในไฟล์ engine', doGetHits.length === 0, doGetHits.join(','));
check('doGet มีเฉพาะ Code.gs หลัก', /^\s*function\s+doGet\s*\(/m.test(src['PORTFOLIO_DB_Code_V9.7.56.gs']));

/* 3) engine telegram ต้องปิด */
const enabled = (src['ENGINE_Signals_Code.gs'].match(/TELEGRAM_ENABLED\s*:\s*(true|false)/) || [])[1];
check('CONFIG.TELEGRAM_ENABLED = false', enabled === 'false', enabled);
check('sendTelegramAlerts_ ออกทันทีเมื่อปิด', src['ENGINE_Output.gs'].indexOf('if (!CONFIG.TELEGRAM_ENABLED) return') > -1);

/* 4) ชื่อฟังก์ชันและตัวแปรระดับบนไม่ชนกัน */
function funcs(t) {
  const out = [];
  const re = /^function\s+([A-Za-z0-9_$]+)\s*\(/gm;
  let m;
  while ((m = re.exec(t))) out.push(m[1]);
  return out;
}
function consts(t) {
  const out = [];
  const re = /^(?:var|const|let)\s+([A-Za-z0-9_$]+)\s*=/gm;
  let m;
  while ((m = re.exec(t))) out.push(m[1]);
  return out;
}
const seenF = {}, seenC = {}, dupF = [], dupC = [];
FILES.forEach(function(f) {
  funcs(src[f]).forEach(function(n) {
    if (seenF[n] && seenF[n] !== f) dupF.push(n + ' (' + seenF[n] + ' / ' + f + ')');
    seenF[n] = f;
  });
  consts(src[f]).forEach(function(n) {
    if (seenC[n] && seenC[n] !== f) dupC.push(n + ' (' + seenC[n] + ' / ' + f + ')');
    seenC[n] = f;
  });
});
check('ไม่มีชื่อฟังก์ชันซ้ำข้ามไฟล์', dupF.length === 0, dupF.slice(0, 5).join(' | '));
check('ไม่มีชื่อตัวแปรระดับบนซ้ำข้ามไฟล์', dupC.length === 0, dupC.slice(0, 5).join(' | '));

/* 5) จุดที่ Code.gs เรียกใช้ engine ต้องมีอยู่จริง */
const needs = ['buildAndSyncSignalsSheet', 'getSummaryPayload_', 'getTickerChartPayload_', 'buildAndSyncFundamentalsSheet'];
let missing = [];
needs.forEach(function(n) {
  const all = FILES.map(function(f) { return funcs(src[f]); }).reduce((a, b) => a.concat(b), []);
  if (all.indexOf(n) === -1) missing.push(n);
});
check('ฟังก์ชันที่ Code.gs เรียกมีครบ', missing.length === 0, missing.join(','));

/* 6) trigger ไม่ถูกติดตั้งเองตอนโหลดไฟล์ */
const code = src['ENGINE_Signals_Code.gs'];
const topLevelTrigger = /^\s*enableAutoSyncTriggers\s*\(/m.test(code);
check('ไม่เรียก enableAutoSyncTriggers อัตโนมัติ', topLevelTrigger === false);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
