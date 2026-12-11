// Local harness for v9.7.45 (cleanup P1: dedupe reads, settings memo, seed helper)
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.45.gs';

const src = fs.readFileSync(path, 'utf8');
const lines = src.split(/\r?\n/);
new Function(src + '\n;globalThis.__C = { APP_VERSION };\n')();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}
function bodyOf(name) {
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) return '';
  let i = src.indexOf('{', start), depth = 0;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(start, j + 1); }
  }
  return '';
}

check('APP_VERSION = 9.7.45', C.APP_VERSION === '9.7.45', C.APP_VERSION);
check('ไฟล์สั้นลงกว่า 9.7.44 (6111)', lines.length < 6111, lines.length);

const sum = bodyOf('API_computeSummary_');
check('summary ไม่มี getSheetByName(REALTIME)', sum.indexOf("getSheetByName('REALTIME')") < 0);
check('summary ไม่มี stripB ซ้ำ', sum.indexOf('const stripB = function') < 0);
check('summary ใช้ rt.priceMap', sum.indexOf('Object.assign({}, rt.priceMap)') > -1);

const hold = bodyOf('checkHoldingAutoAlerts_');
const wl = bodyOf('checkWatchlistProximity_');
check('holding fallback ใช้ readRealtime_', hold.indexOf('const rr = readRealtime_()') > -1);
check('holding ไม่มีช่วงอ่าน REALTIME ซ้ำ', hold.indexOf("getSheetByName('REALTIME')") < 0);
check('watchlist fallback ใช้ readRealtime_', wl.indexOf('const rr = readRealtime_()') > -1);
check('watchlist ไม่มีช่วงอ่าน REALTIME ซ้ำ', wl.indexOf("getSheetByName('REALTIME')") < 0);

const gs = bodyOf('getSettings_');
check('getSettings_ มี memo', gs.indexOf('if (SETTINGS_MEMO_) return SETTINGS_MEMO_;') > -1);
check('มี resetSettingsCache_', src.indexOf('function resetSettingsCache_') > -1);
check('appendObj_ reset เมื่อ CONFIG', bodyOf('appendObj_').indexOf("if (name === 'CONFIG') resetSettingsCache_()") > -1);
check('updateRow_ reset เมื่อ CONFIG', bodyOf('updateRow_').indexOf("if (name === 'CONFIG') resetSettingsCache_()") > -1);
const sc = bodyOf('setConfig_');
check('setConfig_ reset หลังเขียน', sc.indexOf('resetSettingsCache_()') > -1);

check('มี seedConfigRows_', src.indexOf('function seedConfigRows_') > -1);
check('seedMarketHours ใช้ helper', bodyOf('seedMarketHours').indexOf('seedConfigRows_(rows)') > -1);
check('seedFeeSettingsV952_ ใช้ helper', bodyOf('seedFeeSettingsV952_').indexOf('seedConfigRows_(rows)') > -1);
check('seedMarketHours ไม่ scaffold เอง', bodyOf('seedMarketHours').indexOf("getSheetByName('CONFIG')") < 0);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
