// Local harness for v9.7.41 (cron fast path + previewRound)
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.41.gs';

const src = fs.readFileSync(path, 'utf8');
new Function(src + '\n;globalThis.__C = { APP_VERSION };\n')();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

check('APP_VERSION = 9.7.41', C.APP_VERSION === '9.7.41', C.APP_VERSION);

// cron passes cache
check('cron ส่ง cache ให้ holding', src.indexOf('checkHoldingAutoAlerts_({ rt: rt, targets: targets, openMk: openMk })') > -1);
check('cron ส่ง cache ให้ watchlist', src.indexOf('checkWatchlistProximity_(sentHit, { rt: rt, targets: targets, openMk: openMk })') > -1);

// holding function
const holding = src.slice(src.indexOf('function checkHoldingAutoAlerts_'), src.indexOf('function checkWatchlistProximity_'));
check('holding รับ ctx', holding.indexOf('function checkHoldingAutoAlerts_(ctx)') > -1);
check('holding ใช้ ctx.rt', holding.indexOf('ctx.rt && ctx.rt.priceMap') > -1);
check('holding สร้าง tmap', holding.indexOf('const tmap') > -1);
check('holding ใช้ openMk', holding.indexOf('if (!openMk[market]) return;') > -1);
check('holding ไม่เรียก isMarketOpen_ ต่อ position', holding.indexOf('if (!isMarketOpen_(market)) return;') < 0);
check('holding upsert เฉพาะที่ขาด', holding.indexOf('if (!row) { row = upsertHoldingAlert_') > -1);

// watchlist function
const wl = src.slice(src.indexOf('function checkWatchlistProximity_'), src.indexOf('function checkWatchlistProximity_') + 1600);
check('watchlist รับ ctx', wl.indexOf('function checkWatchlistProximity_(sentHit, ctx)') > -1);
check('watchlist ใช้ ctx.rt', wl.indexOf('ctx.rt && ctx.rt.priceMap') > -1);
check('watchlist ใช้ target cache', wl.indexOf('(ctx.targets || readTable_') > -1);
check('watchlist ใช้ openMk', src.indexOf('ctx.openMk ? !!ctx.openMk[_wMkt]') > -1);

// previewRound
check('มี previewRound_', src.indexOf('function previewRound_') > -1);
check('router previewRound', src.indexOf("case 'previewRound'") > -1);
const pv = src.slice(src.indexOf('function previewRound_'), src.indexOf('function dayTradeCron()'));
check('preview ใช้ apply:false กับ agent', pv.indexOf('runAlertAgent_({ apply: false') > -1);
check('preview ใช้ rebalance dry-run', pv.indexOf('rebalancePlan_({ apply: false') > -1);
check('preview ส่งเฉพาะ send:true', pv.indexOf('if (send) sendTelegram_(full') > -1);
check('preview ไม่ใช้ alertSend_', pv.indexOf('alertSend_') < 0);
check('preview มีหัวข้อทดสอบ', pv.indexOf('ทดสอบข้อความรอบ') > -1);
check('preview merge agent + จำกัด 4000', pv.indexOf('mergeAgentDigest_') > -1 && pv.indexOf(', 4000)') > -1);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
