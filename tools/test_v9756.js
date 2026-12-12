// Local harness for v9.7.56+ (MOAT single source = FUNDAMENTALS + Status CLOSED + manual override)
// usage: node tools/test_v9756.js [V9.7.57]
const fs = require('fs');
const dir = 'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\';
const codeVer = process.argv[2] || 'V9.7.56';
const expectVer = codeVer.replace(/^V/, '');
const main = fs.readFileSync(dir + 'PORTFOLIO_DB_Code_' + codeVer + '.gs', 'utf8');
const fund = fs.readFileSync(dir + 'ENGINE_Fundamental.gs', 'utf8');

let pass = 0, fail = 0;
function check(n, c, x) { if (c) { pass++; console.log('PASS  ' + n); } else { fail++; console.log('FAIL  ' + n + (x !== undefined ? ' :: ' + x : '')); } }

/* ── 1) version ───────────────────────────────────────────── */
const version = (main.match(/^const APP_VERSION\s*=\s*'([^']+)'/m) || [])[1];
check('APP_VERSION = ' + expectVer, version === expectVer, version);
const build = (fund.match(/var ENGINE_FUND_BUILD\s*=\s*'([^']+)'/) || [])[1];
check('ENGINE_FUND_BUILD = 9.7.56', build === '9.7.56', build);

/* ── 2) schema 33 คอลัมน์ ─────────────────────────────────── */
const headBlock = (() => {
  const s = fund.indexOf('var FUND_HEADERS');
  return fund.slice(s, fund.indexOf('];', s));
})();
const headCount = (headBlock.match(/'[^']+'/g) || []).length;
check('FUND_HEADERS มี 33 คอลัมน์', headCount === 33, headCount);
check('มีคอลัมน์ MOAT Source', headBlock.indexOf("'MOAT Source'") > -1);
check('มีคอลัมน์ MOAT Override', headBlock.indexOf("'MOAT Override'") > -1);
check('มีคอลัมน์ Status', headBlock.indexOf("'Status'") > -1);

/* ── 3) universe + status ────────────────────────────────── */
const bodyOf = (src, name) => {
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) return '';
  let i = src.indexOf('{', start), d = 0;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (c === '{') d++;
    else if (c === '}') { d--; if (d === 0) return src.slice(start, j + 1); }
  }
  return '';
};
const sync = bodyOf(fund, 'buildAndSyncFundamentalsSheet');
check('มี readWatchlistMap_', fund.indexOf('function readWatchlistMap_') > -1);
check('universe รวม WATCHLIST', sync.indexOf('readWatchlistMap_(ss)') > -1);
check('status = CLOSED เมื่อไม่มีสถานะและไม่ใช่ WL', sync.indexOf("? 'ACTIVE' : 'CLOSED'") > -1);
check('loop ใช้ universe', sync.indexOf('i < universe.length') > -1);
check('push status ลงผลลัพธ์', sync.indexOf('status:      item.status') > -1);

/* ── 4) override ─────────────────────────────────────────── */
check('มี moatLevelOf_', fund.indexOf('function moatLevelOf_') > -1);
check('MANUAL ชนะสูตร', sync.indexOf("moatSource === 'MANUAL' && overrideNum !== null") > -1);
check('push moatSource', sync.indexOf('moatSource:  moatSource') > -1);
check('push moatOverride', sync.indexOf('moatOverride:') > -1);
const writer = bodyOf(fund, 'writeFundamentalsSheet_');
check('writer เขียน Source/Override/Status', writer.indexOf('r.moatSource') > -1 && writer.indexOf('r.status') > -1);

/* ── 5) reader / payload ─────────────────────────────────── */
check('KEY_MAP มี Status', fund.indexOf("'Status':'status'") > -1);
check('payload มี status', fund.indexOf("status: String(it.status || 'ACTIVE')") > -1);
check('payload มี moatSource', fund.indexOf("moatSource: String(it.moatSource || 'AUTO')") > -1);

/* ── 6) setMoat ──────────────────────────────────────────── */
check('มี setFundamentalMoat_', fund.indexOf('function setFundamentalMoat_') > -1);
check('route fundamentalsSetMoat', main.indexOf("case 'fundamentalsSetMoat'") > -1);

/* ── 7) planner ใช้แหล่งเดียว ────────────────────────────── */
check('มี fundMoatMap_', main.indexOf('function fundMoatMap_') > -1);
check('fundMoatMap_ ตัด CLOSED', main.indexOf("if (!o.includeClosed && status === 'CLOSED') return;") > -1);
const rr = bodyOf(main, 'rrMap_');
check('rrMap_ ไม่ใช้ MOAT จาก HOLYSHIT แล้ว', rr.indexOf('คะแนน MOAT (0-5)') === -1);
check('rrMap_ ใช้ fundMoatMap_', rr.indexOf('fundMoatMap_()') > -1);
check('rebalancePlan_ ใช้ fundMoatMap_', main.indexOf('const fmMap = fundMoatMap_()') > -1);
check('rebalancePlan_ ข้าม CLOSED', main.indexOf("fmAll[t] && fmAll[t].status === 'CLOSED'") > -1);
check('runHsScan_ ใช้ fundMoatMap_', main.indexOf('const fmScan = fundMoatMap_({ includeClosed: true })') > -1);
check('runHsScan_ ข้าม CLOSED', main.indexOf('fmEntry && fmEntry.status === \'CLOSED\'') > -1);
check('syncWatchlist_ copy MOAT', main.indexOf('WATCHLIST.MOAT เป็นสำเนา') > -1);

/* ── 8) พฤติกรรม: กติกา Status ───────────────────────────── */
function statusOf(ticker, position, wlActive) {
  return (wlActive[ticker] || position === 'HOLDING') ? 'ACTIVE' : 'CLOSED';
}
const wl = { 'BKK:ADVANC': 1, 'BKK:AOT': 1, 'SPCX': 1, 'BKK:CPALL': 1 };
check('QQQ ขายหมดและไม่อยู่ WL -> CLOSED', statusOf('QQQ', 'SOLD', wl) === 'CLOSED');
check('SPCX อยู่ใน WL -> ACTIVE', statusOf('SPCX', 'HOLDING', wl) === 'ACTIVE');
check('BKK:ADVANC อยู่ใน WL แต่ไม่เคยถือ -> ACTIVE', statusOf('BKK:ADVANC', undefined, wl) === 'ACTIVE');
check('หุ้นที่ถืออยู่ -> ACTIVE', statusOf('SCHD', 'HOLDING', {}) === 'ACTIVE');
check('หุ้นที่ขายหมดและไม่ WL -> CLOSED', statusOf('BKK:DELTA', 'SOLD', {}) === 'CLOSED');

/* ── 9) พฤติกรรม: ระดับ MOAT จาก override ────────────────── */
const lvlSrc = bodyOf(fund, 'moatLevelOf_');
const moatLevelOf_ = new Function(lvlSrc + '; return moatLevelOf_;')();
check('5 -> Wide', moatLevelOf_(5) === 'Wide');
check('4 -> Wide', moatLevelOf_(4) === 'Wide');
check('3 -> Narrow', moatLevelOf_(3) === 'Narrow');
check('2 -> Mixed', moatLevelOf_(2) === 'Mixed');
check('0 -> Weak', moatLevelOf_(0) === 'Weak');
check('ค่าว่าง -> N/A', moatLevelOf_('') === 'N/A');

/* ── 10) ค่าที่อนุมัติต้องได้ระดับตรง ────────────────────── */
const approved = { 'BKK:ADVANC': 5, 'BKK:AOT': 5, 'BKK:CPALL': 4, 'BKK:KBANK': 4,
                   'BKK:PTT': 4, 'BKK:GPSC': 4, 'BKK:CPN': 4, 'BKK:WHA': 3 };
let lvOk = true;
Object.keys(approved).forEach(function(t) {
  const want = approved[t] >= 4 ? 'Wide' : 'Narrow';
  if (moatLevelOf_(approved[t]) !== want) lvOk = false;
});
check('8 หุ้นไทยได้ระดับตามที่อนุมัติ', lvOk);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
