// sim_planner_telegram.js — จำลองข้อความ Telegram ของ planner ทั้ง 2 ตลาด
// เทียบ 2 แบบ: (A) digest อ่านแผนก่อน rebalance (พฤติกรรม 9.7.65)
//              (B) digest อ่านแผนหลัง rebalance (พฤติกรรม 9.7.66)
// รัน: node tools/sim_planner_telegram.js [V9.7.66]
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const codeVer = process.argv[2] || 'V9.7.66';
const src = fs.readFileSync(path.join(root, 'CODE-GS', 'PORTFOLIO_DB', 'PORTFOLIO_DB_Code_' + codeVer + '.gs'), 'utf8');
const TODAY = '2026-12-12';

function sandboxWith(sc) {
  const store = (sc.existing || []).slice();
  const s = {
    console,
    TZ: 'Asia/Bangkok',
    Utilities: { formatDate: (d, tz, fmt) => (fmt === 'yyyy-MM-dd' ? TODAY : '08:45:00'), sleep: () => {} },
    SpreadsheetApp: { getActiveSpreadsheet: () => null, openById: () => null },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty: () => {}, deleteProperty: () => {} }) },
    ScriptApp: { newTrigger: () => ({ timeBased: () => ({ atHour: () => ({ nearMinute: () => ({ everyDays: () => ({ inTimezone: () => ({ create: () => {} }) }) }) }) }) }), getProjectTriggers: () => [] },
    Logger: { log: () => {} },
    Session: { getActiveUser: () => ({ getEmail: () => 'x@y.z' }) },
    UrlFetchApp: { fetch: () => ({ getContentText: () => '' }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) },
  };
  s.global = s;
  vm.createContext(s);
  vm.runInContext(src, s, { filename: 'Code.gs' });
  s.getSettings_ = () => ({});
  s.ss_ = () => ({ getSheetByName: () => null });
  s.rrFiboConfig_ = () => ({ enabled: false });
  s.rrMap_ = () => sc.rr || {};
  s.ipoState_ = () => sc.ipo || { items: [], fresh: true };
  s.fundMoatMap_ = () => sc.moat || {};
  s.signalsTechMap_ = () => sc.tech || {};
  s.listWatchlist_ = () => sc.watchlist || [];
  s.tradingHalted_ = () => false;
  s.exitAllowed_ = () => true;
  s.ipoCountSince_ = () => [];
  s.ipoOpenCount_ = () => 0;
  s.getFxRate_ = () => 35;
  s.listDayTrade_ = () => store.slice();
  let n = 0;
  s.addDayTrade_ = (p) => {
    n++;
    const row = {
      PLAN_ID: 'T' + n, TICKER: p.ticker, ACTION: p.action, SHARES: p.shares,
      PRICE_REF: p.priceRef, VERDICT: p.verdict, REASON: p.reason, NOTE: p.note,
      MARKET: p.market, STATUS: 'PLANNED', DATE: TODAY, EFFECTIVE_DEADLINE: TODAY, DONE: '',
    };
    store.push(row);
    return row;
  };
  s.__store = store;
  return s;
}

const summaryOf = (thPct, usPct, cashPct, extra) => Object.assign({
  netWorthTHB: 1000000,
  totalGroup1THB: Math.round(cashPct * 10000 * 0.75),
  walletsTotalTHB: Math.round(cashPct * 10000 * 0.25),
  thaiMarketTHB: Math.round(thPct * 10000),
  usInvestTHB: Math.round(usPct * 10000),
  positions: [], thaiPositions: [],
}, extra || {});

function compose(s, round, summary, plans, rb, hs, baseTH) {
  const msg = s.dtDigest_({
    round: round, today: TODAY, dateLabel: TODAY, nowMs: Date.parse('2026-12-12T08:45:00+07:00'),
    fx: 35, summary: summary, plans: plans, baseTH: baseTH || 0, hs: hs || {},
  });
  const rbLines = (rb && rb.lines ? rb.lines : []).slice(0, 4);
  const rbBlocked = (rb && rb.blocked ? rb.blocked : []).slice(0, 3);
  let rbText = '';
  if (rbLines.length) rbText += '\n\n— แผนอัตโนมัติ —\n' + rbLines.join('\n');
  if (rbBlocked.length) rbText += (rbText ? '\n' : '\n\n— ไม่ทำ —\n') + rbBlocked.join('\n');
  return s.mergeAgentDigest_(msg + rbText, '', 4000);
}

/* ── ตลาดไทย (รอบเช้า) ───────────────────────────────────── */
const thSummary = summaryOf(15, 40, 45, {
  thaiPositions: [{ ticker: 'BKK:PTT', shares: 500, marketTHB: 15000 }],
});
const thSc = {
  market: 'TH', summary: thSummary, priceMap: { 'BKK:PTT': 30, 'BKK:CPALL': 55 },
  watchlist: [{ TICKER: 'BKK:CPALL', MARKET: 'TH', TARGET_BUY: 60, ACTIVE: 'TRUE', PRIORITY: 1 }],
  moat: { 'BKK:CPALL': { moat: 5, status: 'ACTIVE', source: 'AUTO' }, 'BKK:PTT': { moat: 5, status: 'ACTIVE', source: 'AUTO' } },
  tech: { 'BKK:CPALL': { signal: 'BUY: Confirmed (5/5)', priority: 'P1', score: 5, rsi: 58, trend: 'Uptrend' } },
  ipo: { items: [], fresh: true },
  existing: [{ TICKER: 'BKK:PTT', ACTION: 'TRIM', SHARES: 100, PRICE_REF: 31, MARKET: 'TH', STATUS: 'PLANNED', DATE: TODAY, EFFECTIVE_DEADLINE: TODAY, DONE: '' }],
};
const st = sandboxWith(thSc);
const thPre = st.listDayTrade_();
const thRb = st.rebalancePlan_({ apply: true, market: 'TH', summary: thSummary, realtime: { priceMap: thSc.priceMap }, plans: thPre });
const thPost = st.listDayTrade_();
const thHs = { scanned: 10, counts: { P1: 1, P2: 2 }, items: [{ ticker: 'BKK:PTT', moat: 5, rsi: 33.4, price: 30 }] };

/* ── ตลาดสหรัฐ (รอบค่ำ) ──────────────────────────────────── */
const usSummary = summaryOf(25, 50, 35, {
  positions: [{ ticker: 'SPCX', shares: 10, marketUSD: 1300 }],
});
const usSc = {
  market: 'US', summary: usSummary,
  priceMap: { SPCX: 130, MSFT: 100, FOIL: 12 },
  rr: { SPCX: { sell: 128, rebuy: 120, moat: 5 } },
  ipo: { items: [{ ticker: 'FOIL', market: 'US', level: 'ZONE', price: 12, dd: 45, rsi: 42, adv20: 6000000 }], fresh: true },
  watchlist: [{ TICKER: 'MSFT', MARKET: 'US', TARGET_BUY: 110, ACTIVE: 'TRUE', PRIORITY: 1 }],
  moat: { MSFT: { moat: 5, status: 'ACTIVE', source: 'AUTO' }, SPCX: { moat: 5, status: 'ACTIVE', source: 'AUTO' } },
  tech: { MSFT: { signal: 'BUY: Pending (4/5)', priority: 'P1', score: 4, rsi: 61, trend: 'Uptrend' } },
  existing: [{ TICKER: 'SPCX', ACTION: 'TRIM', SHARES: 2, PRICE_REF: 131, MARKET: 'US', STATUS: 'PLANNED', DATE: TODAY, EFFECTIVE_DEADLINE: TODAY, DONE: '' }],
};
const su = sandboxWith(usSc);
const usPre = su.listDayTrade_();
const usRb = su.rebalancePlan_({ apply: true, market: 'US', summary: usSummary, realtime: { priceMap: usSc.priceMap }, plans: usPre });
const usPost = su.listDayTrade_();
const usHs = { scanned: 14, counts: { P1: 0, P2: 3 }, items: [] };

const show = (label, s, round, summary, pre, post, rb, hs, baseTH) => {
  console.log('='.repeat(72));
  console.log(label);
  console.log('แผนที่สร้างรอบนี้:', JSON.stringify(rb.created.map(x => x.ticker + ' ' + x.action + ' ' + x.rule)));
  console.log('blocked:', rb.blocked.join(' | ') || '-');
  console.log('\n[A] digest อ่านแผนก่อน rebalance (9.7.65)');
  console.log('-'.repeat(72));
  console.log(compose(s, round, summary, pre, rb, hs, baseTH));
  console.log('\n[B] digest อ่านแผนหลัง rebalance (9.7.66)');
  console.log('-'.repeat(72));
  console.log(compose(s, round, summary, post, rb, hs, baseTH));
  console.log('');
};

show('รอบเช้า · ตลาดไทย 08:45', st, 'AM', thSummary, thPre, thPost, thRb, thHs, 500000);
show('รอบค่ำ · ตลาดสหรัฐ 20:15', su, 'PM', usSummary, usPre, usPost, usRb, usHs, 0);
