// Local harness for v9.7.36 (Watchlist master + 2-way rebalance + digest cash fix)
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.36.gs';

const src = fs.readFileSync(path, 'utf8');
new Function(src + '\n;globalThis.__C = { APP_VERSION, WATCHLIST_COLS_, RT_CAPACITY_, RB_CFG_, rbState_, rtCols_, rbCtx_, dtDigest_, dtFmt_ };\n')();
const C = globalThis.__C;
globalThis.Utilities = { formatDate: function() { return '2026-12-11'; } };

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

// ── A: เวอร์ชัน + schema ──────────────────────────────────
check('APP_VERSION = 9.7.36', C.APP_VERSION === '9.7.36', C.APP_VERSION);
check('WATCHLIST มี 10 คอลัมน์', C.WATCHLIST_COLS_.length === 10, C.WATCHLIST_COLS_.length);
['TICKER','MARKET','TARGET_BUY','TARGET_SELL','MOAT','ACTIVE'].forEach(function(k) {
  check('WATCHLIST มี ' + k, C.WATCHLIST_COLS_.indexOf(k) > -1);
});
check('REALTIME capacity 19 แถว/ตลาด', C.RT_CAPACITY_ === 19, C.RT_CAPACITY_);

// ── B: คอลัมน์ REALTIME ──────────────────────────────────
const us = C.rtCols_(false), th = C.rtCols_(true);
check('US ticker = L (12)', us.ticker === 12, us.ticker);
check('US price = M (13)', us.price === 13, us.price);
check('TH ticker = R (18)', th.ticker === 18, th.ticker);
check('TH price = S (19)', th.price === 19, th.price);

// ── C: rbState_ จากค่าจริง 11/12 ─────────────────────────
const sum = { netWorthTHB: 231409.82, totalGroup1THB: 0, walletsTotalTHB: 47016.72,
              thaiMarketTHB: 37015.00, usInvestTHB: 147378.10, fxRate: 34 };
const st = C.rbState_(sum);
check('cash = G-1 + กระเป๋า', Math.round(st.cash) === 47017, Math.round(st.cash));
check('cash% = 20.3', Math.round(st.pCash * 10) / 10 === 20.3, st.pCash.toFixed(2));
check('ไทย% = 16.0', Math.round(st.pTH * 10) / 10 === 16.0, st.pTH.toFixed(2));
check('US% = 63.7', Math.round(st.pUS * 10) / 10 === 63.7, st.pUS.toFixed(2));
check('ผลรวม 3 ก้อน = 100', Math.round((st.pCash + st.pTH + st.pUS) * 10) / 10 === 100.0,
  (st.pCash + st.pTH + st.pUS).toFixed(1));
check('netWorth = 0 → pct 0', C.rbState_({}).pCash === 0);

// ── D: digest เงินสดรวมกระเป๋า ───────────────────────────
const dig = C.dtDigest_({
  round: 'PM', today: '2026-12-11', dateLabel: '11/12/2026',
  nowMs: new Date('2026-12-11T20:15:00+07:00').getTime(),
  fx: 34, summary: sum, plans: [], ages: []
});
check('digest เงินสด 20.3%', dig.indexOf('เงินสด 20.3%') > -1, dig.split('\n')[1]);
check('digest แสดงที่มาเงินสด', dig.indexOf('Group-1 0 + กระเป๋า 47,017') > -1, dig.split('\n')[2]);
check('digest ไม่ใช่ 0.0%', dig.indexOf('เงินสด 0.0%') < 0);
check('digest เป้ายัง 12/25/63', dig.indexOf('(เป้า 12/25/63)') > -1);

// ── E: RB config ─────────────────────────────────────────
check('เป้า cash 12', C.RB_CFG_.cashPct === 12);
check('เป้าไทย 25', C.RB_CFG_.thPct === 25);
check('เป้า US 63', C.RB_CFG_.usPct === 63);
check('tolerance 5', C.RB_CFG_.tol === 5);

// ── F: rbCtx_ map ตลาด ───────────────────────────────────
const ctx = C.rbCtx_({ positions: [{ ticker: 'SPCX' }], thaiPositions: [{ ticker: 'BKK:TISCO' }] }, []);
check('ctx market US', ctx.marketOf['SPCX'] === 'US');
check('ctx market TH', ctx.marketOf['BKK:TISCO'] === 'TH');
check('ctx max = 3', ctx.max === 3);

// ── G: โครงสร้างในโค้ด ───────────────────────────────────
check('มี ensureWatchlistSheet_', src.indexOf('function ensureWatchlistSheet_') > -1);
check('มี syncWatchlist_', src.indexOf('function syncWatchlist_') > -1);
check('sync ลบเฉพาะ type WATCHLIST',
  src.indexOf("if (String(a.type || '').toUpperCase() !== 'WATCHLIST') return;") > -1);
check('มี ensureRealtimeRow_', src.indexOf('function ensureRealtimeRow_') > -1);
check('มี seedWatchlistTargets_', src.indexOf('function seedWatchlistTargets_') > -1);
check('มี rebalancePlan_', src.indexOf('function rebalancePlan_') > -1);
check('มี rrMap_', src.indexOf('function rrMap_') > -1);
check('rr ใช้ชีต HOLYSHIT', src.indexOf("sheetRows_({ sheet: 'HOLYSHIT'") > -1);
check('สรุป watchlist ตาม type',
  src.indexOf("String(a.type || '').toUpperCase() === 'WATCHLIST'") > -1);
check('GUARD_ALLOC อยู่ใน runAlertAgent_', src.indexOf('guardSkipped') > -1);
check('cron เรียก rebalancePlan_', src.indexOf('rebalancePlan_({ apply: true, market: market') > -1);
check('cron แนบ rbText', src.indexOf('msg + rbText') > -1);
check('router watchlistAdd', src.indexOf("case 'watchlistAdd'") > -1);
check('router rebalance', src.indexOf("case 'rebalance'") > -1);
check('router refreshPrices', src.indexOf("case 'refreshPrices'") > -1);
check('whitelist + REALTIME', src.indexOf("'REALTIME', 'WATCHLIST'") > -1);
check('digest ใช้ cashAll', src.indexOf('const cashAll =') > -1);
check('RR เฉพาะ US', /if \(mk === 'US'[^\n]*\{\s+const rr = rrMap_\(\);/.test(src));
check('RR ข้ามหุ้นไทย', src.indexOf("if (t.indexOf('BKK:') === 0) return;") > -1);
check('RR ผูกคู่ขาย+ซื้อแบบ atomic', src.indexOf('ctx.created.length + 2 > ctx.max') > -1);
check('RR ต้อง rebuy ต่ำกว่า sell >=5%', src.indexOf('h.rebuy > h.sell * 0.95') > -1);
check('TRIM ถูกบล็อกเมื่อ underweight', src.indexOf("underMk[pos.mkt] && act === 'TRIM'") > -1);
check('มี action watchlistSeedTargets', src.indexOf("case 'watchlistSeedTargets'") > -1);

// ── H: FE wiring ─────────────────────────────────────────
const js = fs.readFileSync('D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\assets\\js\\MyAssets_Thai.js', 'utf8');
const jsUS = fs.readFileSync('D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\assets\\js\\MyAssets_US.js', 'utf8');
check('FE ไทยเรียก watchlistAdd', js.indexOf("apiCall('watchlistAdd'") > -1);
check('FE US เรียก watchlistAdd', jsUS.indexOf("apiCall('watchlistAdd'") > -1);
const html = fs.readFileSync('D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\MyAssets_Thai.html', 'utf8');
const htmlUS = fs.readFileSync('D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\MyAssets_US.html', 'utf8');
check('modal ไทยมีช่องเพิ่ม', html.indexOf('id="thaiWLNew"') > -1);
check('modal US มีช่องเพิ่ม', htmlUS.indexOf('id="usWLNew"') > -1);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
