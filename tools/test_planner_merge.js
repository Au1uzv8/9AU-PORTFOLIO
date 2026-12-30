// test_planner_merge.js — integration test ของ rebalancePlan_ (9.7.64)
// จำลองชีต/API ด้วย stub แล้วรันฟังก์ชันจริงจากไฟล์ Code.gs
// รัน: node tools/test_planner_merge.js [V9.7.65]
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const codeVer = process.argv[2] || 'V9.8.6';
const src = fs.readFileSync(path.join(root, 'CODE-GS', 'PORTFOLIO_DB', 'PORTFOLIO_DB_Code_' + codeVer + '.gs'), 'utf8');

let pass = 0, fail = 0, known = 0;
const check = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : ' :: ' + x)); };

const TODAY = new Date().toISOString().slice(0, 10);
let planSeq = 0;

function makeSandbox() {
  const sandbox = {
    console,
    TZ: 'Asia/Bangkok',
    Utilities: {
      formatDate: (d, tz, fmt) => (fmt === 'yyyy-MM-dd' ? new Date(d).toISOString().slice(0, 10) : '00:00:00'),
      sleep: () => {},
    },
    SpreadsheetApp: { getActiveSpreadsheet: () => null, openById: () => null },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => null, setProperty: () => {}, deleteProperty: () => {} }) },
    ScriptApp: { newTrigger: () => ({ timeBased: () => ({ atHour: () => ({ nearMinute: () => ({ everyDays: () => ({ inTimezone: () => ({ create: () => {} }) }) }) }) }) }), getProjectTriggers: () => [] },
    Logger: { log: () => {} },
    Session: { getActiveUser: () => ({ getEmail: () => 'test@example.com' }) },
    UrlFetchApp: { fetch: () => ({ getContentText: () => '' }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) },
  };
  sandbox.global = sandbox;
  vm.createContext(sandbox);
  try {
    vm.runInContext(src, sandbox, { filename: 'Code.gs' });
  } catch (e) {
    console.error('compile error:', e.message);
    process.exit(1);
  }
  return sandbox;
}

// scenario = { summary, realtime, plans, watchlist, moat, tech, ipo, rr }
function run(sc) {
  const s = makeSandbox();
  s.getSettings_ = () => ({});
  s.ss_ = () => ({ getSheetByName: () => null });
  s.rrFiboConfig_ = () => ({ enabled: false });
  s.rrMap_ = () => sc.rr || {};
  s.ipoState_ = () => sc.ipo || { items: [], fresh: true };
  s.fundMoatMap_ = () => sc.moat || {};
  s.signalsTechMap_ = () => sc.tech || {};
  s.listWatchlist_ = () => sc.watchlist || [];
  s.tradingHalted_ = () => !!sc.halted;
  s.exitAllowed_ = () => true;
  s.ipoCountSince_ = () => [];
  s.ipoOpenCount_ = () => 0;
  s.getFxRate_ = () => 35;
  s.listDayTrade_ = () => [];
  s.addDayTrade_ = (p) => {
    planSeq++;
    return { PLAN_ID: 'T' + planSeq, TICKER: p.ticker, ACTION: p.action, SHARES: p.shares,
             PRICE_REF: p.priceRef, VERDICT: p.verdict, STATUS: 'PLANNED', DATE: TODAY };
  };
  return s.rebalancePlan_({
    apply: true, market: sc.market || 'US',
    summary: sc.summary, realtime: sc.realtime || { priceMap: sc.priceMap || {} },
    plans: sc.plans || [],
  });
}

const baseSummary = (usPct, cashPct, positions) => ({
  netWorthTHB: 1000000, totalGroup1THB: cashPct / 100 * 1000000, walletsTotalTHB: 0,
  thaiMarketTHB: 0, usInvestTHB: usPct / 100 * 1000000,
  positions: positions || [], thaiPositions: [],
});
const heldSPCX = [{ ticker: 'SPCX', shares: 10, marketUSD: 1300 }];

/* ── 1) RR: ต้องได้คู่ EXIT + BUY (พบ defect D1 ด้านล่าง) ── */
let r = run({
  market: 'US', summary: baseSummary(40, 30, heldSPCX), priceMap: { SPCX: 130 },
  rr: { SPCX: { sell: 128, rebuy: 120, moat: 5 } },
});
check('RR: มีแผน EXIT', r.created.some(x => x.rule === 'RR' && x.action === 'EXIT'), JSON.stringify(r.created));
check('RR: บันทึกใน out.rr', r.rr.indexOf('SPCX') > -1, JSON.stringify(r.rr));
// v9.7.65 (D1) — คู่ EXIT + BUY ต้องครบ
check('RR: ได้ครบคู่ EXIT + BUY', r.created.length === 2 && r.created.some(x => x.action === 'BUY'), JSON.stringify(r.created));

/* ── 2) IPO ชนะ Rebalance ────────────────────────────────── */
r = run({
  market: 'US', summary: baseSummary(40, 30), priceMap: { FOIL: 10, MSFT: 100 },
  positions: [],
  ipo: { items: [{ ticker: 'FOIL', market: 'US', level: 'ZONE', price: 10, dd: 45, rsi: 40, adv20: 5000000 }], fresh: true },
  watchlist: [{ TICKER: 'MSFT', MARKET: 'US', TARGET_BUY: 110, ACTIVE: 'TRUE', PRIORITY: 1 }],
  moat: { MSFT: { moat: 5, status: 'ACTIVE', source: 'AUTO' } },
  tech: {},
});
check('IPO: ได้แผนเดียว', r.created.length === 1, JSON.stringify(r.created));
check('IPO: ปิดอัตโนมัติ (ได้ RB แทน)', r.created[0] && r.created[0].rule === 'RB', r.created[0] && r.created[0].rule);
check('IPO: ไม่มี IPO ในรอบนี้', r.created.every(x => x.rule !== 'IPO'), JSON.stringify(r.created));

/* ── 2b) ตลาดถึงเป้าแล้ว (US 64%) → ห้ามซื้อ IPO เพิ่ม ─────── */
r = run({
  market: 'US', summary: baseSummary(64, 35), priceMap: { FOIL: 12 }, positions: [],
  ipo: { items: [{ ticker: 'FOIL', market: 'US', level: 'ZONE', price: 12, dd: 45, rsi: 42, adv20: 6000000 }], fresh: true },
  watchlist: [], moat: {}, tech: {},
});
check('D4: ถึงเป้าแล้วไม่ซื้อ IPO', r.created.length === 0, JSON.stringify(r.created));

/* ── 3) เทคนิค SELL ตัดสิทธิ์ซื้อ ────────────────────────── */
r = run({
  market: 'US', summary: baseSummary(40, 30), priceMap: { NVDA: 100 }, positions: [],
  ipo: { items: [], fresh: true },
  watchlist: [{ TICKER: 'NVDA', MARKET: 'US', TARGET_BUY: 110, ACTIVE: 'TRUE', PRIORITY: 1 }],
  moat: { NVDA: { moat: 5, status: 'ACTIVE', source: 'AUTO' } },
  tech: { NVDA: { signal: 'SELL: Death Cross', priority: 'P3', score: 1 } },
});
check('SELL: ไม่สร้างแผน', r.created.length === 0, JSON.stringify(r.created));
check('SELL: แจ้งเหตุผล', r.blocked.join('|').indexOf('เทคนิคเป็น SELL') > -1, r.blocked.join('|'));

/* ── 4) CLOSED ถูกตัดออก ─────────────────────────────────── */
r = run({
  market: 'US', summary: baseSummary(40, 30), priceMap: { TSLA: 100 }, positions: [],
  ipo: { items: [], fresh: true },
  watchlist: [{ TICKER: 'TSLA', MARKET: 'US', TARGET_BUY: 110, ACTIVE: 'TRUE' }],
  moat: { TSLA: { moat: 5, status: 'CLOSED', source: 'AUTO' } },
  tech: {},
});
check('CLOSED: ไม่สร้างแผน', r.created.length === 0, JSON.stringify(r.created));

/* ── 5) เพดาน 3 แผนต่อรอบ ───────────────────────────────── */
r = run({
  market: 'US', summary: baseSummary(30, 40, heldSPCX), priceMap: { SPCX: 130, FOIL: 10 },
  rr: { SPCX: { sell: 128, rebuy: 120, moat: 5 } },
  ipo: { items: [{ ticker: 'FOIL', market: 'US', level: 'ZONE', price: 10, dd: 45, rsi: 40, adv20: 5000000 }], fresh: true },
  watchlist: [], tech: {}, moat: {},
});
check('เพดาน: ไม่เกิน 3 แผน', r.created.length <= 3, String(r.created.length));
// v9.7.65: RR ได้ครบคู่ (2) + IPO 1 = 3
check('เพดาน: RR 2 (IPO ปิด) = 2', r.created.length === 2, JSON.stringify(r.created));

/* ── 6) กันแผนซ้ำ: planner กันเฉพาะวันเดียวกัน (HS ถึงกัน 7 วัน) ── */
r = run({
  market: 'US', summary: baseSummary(40, 30), priceMap: { MSFT: 100 }, positions: [],
  ipo: { items: [], fresh: true },
  watchlist: [{ TICKER: 'MSFT', MARKET: 'US', TARGET_BUY: 110, ACTIVE: 'TRUE' }],
  moat: { MSFT: { moat: 5, status: 'ACTIVE', source: 'AUTO' } },
  tech: {},
  plans: [{ TICKER: 'MSFT', ACTION: 'BUY', DATE: TODAY, STATUS: 'PLANNED' }],
});
check('ซ้ำวันเดียวกัน: ไม่สร้างแผนใหม่', r.created.length === 0, JSON.stringify(r.created));

r = run({
  market: 'US', summary: baseSummary(40, 30), priceMap: { MSFT: 100 }, positions: [],
  ipo: { items: [], fresh: true },
  watchlist: [{ TICKER: 'MSFT', MARKET: 'US', TARGET_BUY: 110, ACTIVE: 'TRUE' }],
  moat: { MSFT: { moat: 5, status: 'ACTIVE', source: 'AUTO' } },
  tech: {},
  plans: [{ TICKER: 'MSFT', ACTION: 'BUY', DATE: '2026-12-06', STATUS: 'PLANNED' }],
});
check('ซ้ำ 6 วันก่อน: planner ยังสร้างได้ (ช่องว่างที่รู้ไว้)', r.created.length === 1, JSON.stringify(r.created));

/* ── 7) มากกว่า 3 ข้อ: RR + IPO + RB พร้อมกัน ────────────── */
r = run({
  market: 'US', summary: baseSummary(30, 40, heldSPCX), priceMap: { SPCX: 130, FOIL: 10, MSFT: 100 },
  rr: { SPCX: { sell: 128, rebuy: 120, moat: 5 } },
  ipo: { items: [{ ticker: 'FOIL', market: 'US', level: 'ZONE', price: 10, dd: 45, rsi: 40, adv20: 5000000 }], fresh: true },
  watchlist: [{ TICKER: 'MSFT', MARKET: 'US', TARGET_BUY: 110, ACTIVE: 'TRUE' }],
  moat: { MSFT: { moat: 5, status: 'ACTIVE', source: 'AUTO' } }, tech: {},
});
check('รวม: เพดานยังไม่เกิน 3', r.created.length <= 3, JSON.stringify(r.created));
check('รวม: ไม่มี IPO หลังเต็มคิว', r.created.filter(x => x.rule === 'IPO').length === 0, JSON.stringify(r.created));

/* ── 8) ข้อความ Telegram เห็นแผนที่เพิ่งสร้าง (D2) ─────────── */
check('D2: มี plansForDigest', src.indexOf('plansForDigest') > -1);
check('D2: อ่านใหม่หลัง rebalance', /rb\.created\.length\) \{\s*\n\s*try \{ plansForDigest = listDayTrade_\(\)/.test(src), 'no re-read');
check('D2: digest ใช้ plansForDigest', src.indexOf('plans: plansForDigest') > -1);
check('D2: ไม่มีหัวข้อ ไม่ทำ แล้ว (9.7.80)', src.indexOf("'\\n\\n— ไม่ทำ —\\n'") === -1);

/* ── 9) รูปแบบข้อความเดียวกัน 2 ตลาด (D4) ─────────────────── */
check('D4: ตัดท่อนอายุถือหุ้นไทย', src.indexOf("lines.push('อายุถือหุ้นไทย") === -1);
check('D4: ครบกำหนดใช้ตลาดของรอบ', src.indexOf("const mineAll = open.filter(function(p) { return mktOf(p) === market; })") > -1);
check('D14: digest แบบ lean มี markers', src.indexOf('💰 เงินสด ') > -1 && src.indexOf('📋 แผนวันนี้ ') > -1 && src.indexOf('ℹ️ Agent ') > -1);
check('D14: cron ไม่ต่อ agent digest', src.indexOf('const full = msg + rbText + gateText + fundText;') > -1);
check('D14: preview ใช้รูปแบบเดียวกัน', src.indexOf('const full = head + msg + rbText + qText;') > -1);
check('D4: IPO gate ใช้ -tol', src.indexOf('if (dev <= -cfg.tol) {') > -1);

/* ── 10) คิวแจ้งเตือนไม่ถูกตัดหาย (D5) ────────────────────── */
check('D5: มี peekQueue_', src.indexOf('function peekQueue_(') > -1);
check('D5: preview ใช้ peekQueue_', src.indexOf('peekQueue_(market, 900)') > -1);
check('D5: งบคิวขั้นต่ำ 600', src.indexOf('Math.max(600, 4000 - msg.length') > -1);
check('D5: คิวต่อท้ายหลัง agent', src.indexOf('const finalMsg = (full + queueBlock)') > -1);

/* ── 11) เวลาในคิวต้อง normalize (D6) ─────────────────────── */
check('D6: มี queueTimeStr_', src.indexOf('function queueTimeStr_(') > -1);
check('D6: drainQueue_ ใช้ queueTimeStr_', src.indexOf('const t = new Date(queueTimeStr_(r[0])') > -1);
check('D6: peekQueue_ ใช้ queueTimeStr_', src.indexOf('time: queueTimeStr_(r[0])') > -1);

/* ── 12) Phase 0 คอลัมน์ PARTIAL/IGNORE (D7) ──────────────── */
const cols = (src.match(/const DAYTRADE_COLS = \[([^\]]+)\]/) || [])[1] || '';
check('D7: คอลัมน์อยู่หลัง DONE', /'DONE',\s*'PARTIAL\/IGNORE'/.test(cols), cols.slice(0, 80));
check('D7: dayTradeRec_ มีฟิลด์', src.indexOf("'PARTIAL/IGNORE': ''") > -1);
check('D7: dropdown มี 3 ค่า รวม POSTPONE', src.indexOf("requireValueInList(['PARTIAL', 'IGNORE', 'POSTPONE'], true)") > -1);
check('D7: onEdit บังคับ DONE', src.indexOf('PARTIAL ต้องติ๊ก DONE ก่อน') > -1);
const wMatch = src.match(/const widths = \[(110,[^\]]+)\]/);
check('D7: widths ครบ 29 ช่อง', !!wMatch && wMatch[1].split(',').length === 29, wMatch ? String(wMatch[1].split(',').length) : 'not found');

/* ── 13) Phase 1: planner/digest ใช้ธง (D7.1) ─────────────── */
const sb0 = makeSandbox();
check('D7.1: voidFlagOf_ อ่าน PARTIAL', sb0.voidFlagOf_({ 'PARTIAL/IGNORE': 'partial' }) === 'PARTIAL');
check('D7.1: isVoidRow_ IGNORE', sb0.isVoidRow_({ 'PARTIAL/IGNORE': 'IGNORE' }) === true);
check('D7.1: isVoidRow_ ว่าง', sb0.isVoidRow_({ 'PARTIAL/IGNORE': '' }) === false);
check('D7.1: digest ข้ามแผนติดธง', src.indexOf('isVoidRow_(p)) return false') > -1);
check('D7.1: ipo count ข้ามแผนติดธง', src.indexOf('if (isVoidRow_(p)) return false;   /* v9.7.71 — ธงปิดแล้วไม่กินโควตา */') > -1);

r = run({
  market: 'US', summary: baseSummary(40, 30), priceMap: { MSFT: 100 }, positions: [],
  ipo: { items: [], fresh: true },
  watchlist: [{ TICKER: 'MSFT', MARKET: 'US', TARGET_BUY: 110, ACTIVE: 'TRUE' }],
  moat: { MSFT: { moat: 5, status: 'ACTIVE', source: 'AUTO' } }, tech: {},
  plans: [{ TICKER: 'MSFT', ACTION: 'BUY', DATE: new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10), STATUS: 'PLANNED', 'PARTIAL/IGNORE': 'IGNORE' }],
});
check('D7.1: IGNORE กันสร้างซ้ำ 7 วัน', r.created.length === 0, JSON.stringify(r.created));

/* ── 14) Phase 1b: คิวข้าม ticker ที่ติดธง (D8) ───────────── */
const sb1 = makeSandbox();
sb1.readTable_ = () => ([
  { TICKER: 'SPCX', 'PARTIAL/IGNORE': 'IGNORE' },
  { TICKER: 'BKK:RCL', 'PARTIAL/IGNORE': 'PARTIAL' },
  { TICKER: 'MSFT', 'PARTIAL/IGNORE': '' },
]);
const vs = sb1.voidTickerSet_();
check('D8: voidTickerSet_ มี SPCX', vs.SPCX === 1);
check('D8: voidTickerSet_ มี BKK:RCL', vs['BKK:RCL'] === 1);
check('D8: voidTickerSet_ ไม่มี MSFT', !vs.MSFT);
check('D8: drainQueue_ ตั้ง EXPIRED', src.indexOf("voidSet[vt]) { out.expired++; try { sh.getRange(i + 2, TG_COL_STATUS_).setValue('EXPIRED')") > -1);
check('D8: peekQueue_ ข้ามแบบอ่านอย่างเดียว', src.indexOf('voidSet[vt]) { out.expired++; return; }') > -1);

/* ── 15) Phase 3: FE ตั้งธง (D9) ───────────────────────────── */
check('D9: route dayTradeUpdate', src.indexOf("case 'dayTradeUpdate'") > -1);
check('D9: มี dayTradeUpdate_', src.indexOf('function dayTradeUpdate_(') > -1);
check('D9: PARTIAL ต้อง DONE', src.indexOf('PARTIAL ต้องติ๊ก DONE ก่อน') > -1);
check('D9: ตรวจค่าธง', src.indexOf("if (f !== '' && f !== 'PARTIAL' && f !== 'IGNORE' && f !== 'POSTPONE')") > -1);
const fePath = path.join(root, 'MyAssets_DayTrade.html');
check('D9: มีหน้า MyAssets_DayTrade.html', fs.existsSync(fePath));
const fePage = fs.existsSync(fePath) ? fs.readFileSync(fePath, 'utf8') : '';
check('D9: หน้าเว็บเรียก dayTradeUpdate', fePage.indexOf('action=dayTradeUpdate') > -1);
check('D9: หน้าเว็บมี dropdown 3 ค่า', fePage.indexOf('value="PARTIAL"') > -1 && fePage.indexOf('value="IGNORE"') > -1);

/* ── 16) ปุ่ม Day Trade บนหน้า Cashflow (D10) ─────────────── */
const cfPath = path.join(root, 'MyAssets_Cashflow.html');
const cf = fs.existsSync(cfPath) ? fs.readFileSync(cfPath, 'utf8') : '';
check('D10: มีปุ่ม Day Trade', cf.indexOf('openDayTradeDialog()') > -1);
check('D10: มี dialog host', cf.indexOf('id="dtHost"') > -1);
check('D10: iframe ชี้หน้า DayTrade', cf.indexOf("'MyAssets_DayTrade.html'") > -1);

/* ── 17) Phase A: สัดส่วนจาก REALTIME (D10) ───────────────── */
const sa = makeSandbox();
let al = sa.allocConfig_({ allocRaw: { cash: 15, th: 25, us: 60, tol: 5 } });
check('D10: อ่าน 15/25/60 ตรง', al.cash === 15 && al.th === 25 && al.us === 60, JSON.stringify(al));
check('D10: sum = 100', al.sum === 100, String(al.sum));
check('D10: ไม่ปรับเมื่อครบ', al.adjusted === false && al.source === 'sheet');

al = sa.allocConfig_({ allocRaw: { cash: 15, th: 25, us: 63, tol: 5 } });
check('D10: ปรับให้รวม 100', al.adjusted === true && Math.abs(al.sum - 100) < 0.05, JSON.stringify(al));
check('D10: ค่าที่ปรับสมเหตุผล', al.us > 60 && al.us < 63 && al.cash < 15, JSON.stringify(al));

al = sa.allocConfig_({ allocRaw: { cash: 0, th: 0, us: 0, tol: 5 } });
check('D10: รวม 0 ใช้ค่าเดิม', al.cash === 12 && al.th === 25 && al.us === 63 && al.source === 'default', JSON.stringify(al));

al = sa.allocConfig_({ allocRaw: null });
check('D10: ไม่มีข้อมูลใช้ค่าเดิม', al.source === 'default' && !!al.warning);

al = sa.allocConfig_({ allocRaw: { cash: 15, th: 25, us: 60, tol: 30 } });
check('D10: tol เกิน 20 ตัดที่ 20', al.tol === 20, String(al.tol));

al = sa.allocConfig_({ allocRaw: { cash: 15, th: 25, us: 60, tol: null } });
check('D10: tol ว่างใช้ 5', al.tol === 5, String(al.tol));

check('D10: มี ALLOC_RANGE', src.indexOf("ALLOC_RANGE:     'H6:I9'") > -1);
check('D10: route allocInfo', src.indexOf("case 'allocInfo'") > -1);
check('D10: planner ใช้ allocConfig_', src.indexOf('const alc       = allocConfig_(o.realtime') > -1);
check('D10: digest ใช้เป้าจากค่า', src.indexOf("'% (เป้า ' + alcD.cash") > -1);
check('D10: หน้ามีแถบสัดส่วน', fePage.indexOf('loadAlloc') > -1);
check('D10: หน้าเรียก allocInfo', fePage.indexOf('action=allocInfo') > -1);

/* ── 19) D10.2 ปิด Dialog แล้วต้องคืนทรัพยากร ─────────────── */
check('D10.2: ปิดแล้วลบ iframe', cf.indexOf('f.remove()') > -1);
check('D10.2: ตั้ง about:blank ก่อนลบ', cf.indexOf("f.src = 'about:blank'") > -1);
check('D10.2: ไม่ใช้ backdrop-filter ใน dialog', cf.indexOf('backdrop-filter:blur(4px)') === -1);
check('D10.2: สร้าง iframe ตอนเปิด', cf.indexOf("document.createElement('iframe')") > -1);

/* ── 20) D11 สัญญาณชีพ (heartbeat) ────────────────────────── */
check('D11: มี heartbeatCheck_', src.indexOf('function heartbeatCheck_(') > -1);
check('D11: มี heartbeatStatus_', src.indexOf('function heartbeatStatus_(') > -1);
check('D11: มี installHeartbeatTriggers_', src.indexOf('function installHeartbeatTriggers_(') > -1);
check('D11: route heartbeatCheck', src.indexOf("case 'heartbeatCheck'") > -1);
check('D11: route installHeartbeatTriggers', src.indexOf("case 'installHeartbeatTriggers'") > -1);
check('D11: กันแจ้งซ้ำต่อรอบต่อวัน', src.indexOf("'HEARTBEAT_' + round + '_DATE'") > -1);
check('D11: ข้อความมีคำว่าสัญญาณชีพ', src.indexOf('สัญญาณชีพ') > -1);
check('D11: trigger 09:15 และ 20:45', src.indexOf("atHour(9).nearMinute(15)") > -1 && src.indexOf("atHour(20).nearMinute(45)") > -1);

const sh1 = makeSandbox();
sh1.auditList_ = () => ([
  { ACTION: 'ROUND_SENT', AT: '2026-12-13 08:45:10', DETAIL: '{"round":"AM","market":"TH"}' },
]);
check('D11: พบรอบเช้าของวัน', sh1.lastRoundSent_('AM', 'TH', '2026-12-13').found === true);
check('D11: ไม่พบรอบค่ำ', sh1.lastRoundSent_('PM', 'US', '2026-12-13').found === false);
check('D11: วันอื่นไม่นับ', sh1.lastRoundSent_('AM', 'TH', '2026-12-12').found === false);

/* ── 21) D12 ด่านราคาเก่า ─────────────────────────────────── */
check('D12: ค่าคงที่ 15 นาที', src.indexOf('const PRICE_MAX_AGE_MIN_ = 15;') > -1);
check('D12: pushToFirebase_ บันทึก PRICE_SYNC_MS', src.indexOf("p.setProperty('PRICE_SYNC_MS', String(Date.now()))") > -1);
check('D12: cron หยุดเมื่อราคาเก่า', src.indexOf("halted: 'stale_price'") > -1);
check('D12: route priceGateStatus', src.indexOf("case 'priceGateStatus'") > -1);

const sp = makeSandbox();
let fakeMs = Date.now() - 5 * 60000;
sp.prop_ = () => ({ getProperty: (k) => (k === 'PRICE_SYNC_MS' ? String(fakeMs) : (k === 'PRICE_SYNC_AT' ? '2026-12-22 10:00:00' : null)) });
let pfr = sp.priceFreshness_(Date.now());
check('D12: ราคา 5 นาที = สด', pfr.fresh === true && pfr.ageMin <= 5.1, JSON.stringify(pfr));
fakeMs = Date.now() - 20 * 60000;
pfr = sp.priceFreshness_(Date.now());
check('D12: ราคา 20 นาที = เก่า', pfr.fresh === false && pfr.ageMin >= 19.9, JSON.stringify(pfr));
sp.prop_ = () => ({ getProperty: () => null });
pfr = sp.priceFreshness_(Date.now());
check('D12: ไม่มีเวลา sync = ไม่ผ่าน', pfr.fresh === false && pfr.ageMin === null, JSON.stringify(pfr));

/* ── 22) D13 กันแผนซ้ำด้วย หุ้น|การกระทำ|วันที่ ───────────── */
const sk = makeSandbox();
check('D13: planKeyOf_', sk.planKeyOf_({ TICKER: 'msft', ACTION: 'buy', DATE: '2026-12-22' }) === 'MSFT|BUY|2026-12-22', sk.planKeyOf_({ TICKER: 'msft', ACTION: 'buy', DATE: '2026-12-22' }));
check('D13: วันที่ต่างกันคีย์ต่าง', sk.planKeyOf_({ TICKER: 'MSFT', ACTION: 'BUY', DATE: '2026-12-21' }) !== sk.planKeyOf_({ TICKER: 'MSFT', ACTION: 'BUY', DATE: '2026-12-22' }));
check('D13: addDayTrade_ มีด่านกันซ้ำ', src.indexOf('duplicate: true, row: rec, existing: dupRow') > -1);

let plans3 = [];
let totalCreated3 = 0;
for (let i3 = 0; i3 < 3; i3++) {
  const r3 = run({
    market: 'US', summary: baseSummary(40, 30), priceMap: { MSFT: 100 }, positions: [],
    ipo: { items: [], fresh: true },
    watchlist: [{ TICKER: 'MSFT', MARKET: 'US', TARGET_BUY: 110, ACTIVE: 'TRUE' }],
    moat: { MSFT: { moat: 5, status: 'ACTIVE', source: 'AUTO' } }, tech: {},
    plans: plans3,
  });
  totalCreated3 += r3.created.length;
  r3.created.forEach(function(c) {
    plans3.push({ TICKER: c.ticker, ACTION: c.action, DATE: TODAY, STATUS: 'PLANNED' });
  });
}
check('D13: รัน 3 รอบได้แผนเดียว', totalCreated3 === 1, 'created=' + totalCreated3);

/* ── 18) D10.1 รองรับเศษส่วน (0.15/0.25/0.60) ─────────────── */
al = sa.allocConfig_({ allocRaw: { cash: 0.15, th: 0.25, us: 0.60, tol: 0.05 } });
check('D10.1: เศษส่วน → 15/25/60', al.cash === 15 && al.th === 25 && al.us === 60, JSON.stringify(al));
check('D10.1: เศษส่วนไม่ถูกปรับ', al.adjusted === false && al.scaled === true, JSON.stringify(al));
check('D10.1: tol 0.05 → 5', al.tol === 5, String(al.tol));
check('D10.1: ไม่มี warning', al.warning === '', al.warning);

al = sa.allocConfig_({ allocRaw: { cash: 0.15, th: 0.25, us: 0.63, tol: 5 } });
check('D10.1: เศษส่วนรวม 103% → normalize', al.adjusted === true && Math.abs(al.sum - 100) < 0.05, JSON.stringify(al));

/* ── 11) Header Version ต้องตรงกับ APP_VERSION ─────────────── */
const headVer = (src.match(/Code\.gs\s*—\s*Full Version\s*([0-9.]+)/) || [])[1];
const appVer  = (src.match(/^const APP_VERSION\s*=\s*'([^']+)'/m) || [])[1];
check('Header Version = APP_VERSION (' + appVer + ')', headVer === appVer, 'header=' + headVer + ' app=' + appVer);
/* ── 23) D15 Dashboard P/L ไม่รวมเงินในกระเป๋า ─────────────── */
const feMain = fs.readFileSync(path.join(root, 'assets', 'js', 'MyAssets.js'), 'utf8');
check('D15: nwPnl หัก walletsTHB', feMain.indexOf('const nwPnl = nw - walletsTHB - totalCostNw;') > -1);

/* D16 POSTPONE */
const sp16 = makeSandbox();
check('D16: voidFlagOf_ POSTPONE', sp16.voidFlagOf_({ 'PARTIAL/IGNORE': 'postpone' }) === 'POSTPONE');
check('D16: isVoidRow_ POSTPONE', sp16.isVoidRow_({ 'PARTIAL/IGNORE': 'POSTPONE' }) === true);
check('D16: FE มีตัวเลือก POSTPONE', fePage.indexOf('value="POSTPONE"') > -1);
check('D16: IS_VOID รวม POSTPONE', src.indexOf("r.IS_VOID    = voidFlagOf_(r) !== ''") > -1);
check('D18: watchlistRestoreTargets_', src.indexOf('function watchlistRestoreTargets_(') > -1);
check('D18: sync ไม่ทับเป้าด้วย 0', src.indexOf('buy: (Number(w.TARGET_BUY) > 0) ? Number(w.TARGET_BUY) : undefined') > -1);
check('D18: เตือน WATCHLIST ไม่มีเป้าซื้อ', src.indexOf('WATCHLIST ไม่มีเป้าซื้อ') > -1);
check('D19: watchlistAdd_ อัปเดตเฉพาะฟิลด์ที่ส่ง', src.indexOf('if (has(p.buy))      upd.TARGET_BUY') > -1);
check('D19: FE แจ้ง exists toast', fs.readFileSync(path.join(root, 'assets', 'js', 'MyAssets_Thai.js'), 'utf8').indexOf('มีอยู่แล้ว — แก้ราคาเป้าโดยดับเบิลคลิกแถว') > -1);


/* ── 24) D20 Gatekeeper shadow ─────────────────────────────── */
const sg20 = makeSandbox();
const gEnvBase = { priceFresh:true, moat:{QQQI:{moat:3}}, tech:{QQQI:{signal:'HOLD'}}, targets:{QQQI:{buy:50,sell:54.95}}, stats52:{QQQI:{low52:45.31,high52:57.84}}, priceMap:{QQQI:50.27}, openPlans:[] };
const gEx = sg20.gateKeeper_({PLAN_ID:'P1',TICKER:'QQQI',ACTION:'EXIT',PRICE_REF:50.27,DATE:'2026-12-24',STATUS:'PLANNED',DONE:false,VERDICT:'RR'}, gEnvBase);
check('D20: EXIT below target sell = WARN', gEx.verdict === 'WARN' && gEx.fails.some(function(x){return x.indexOf('G4')===0;}), JSON.stringify(gEx));
const gBuy = sg20.gateKeeper_({PLAN_ID:'P2',TICKER:'QQQI',ACTION:'BUY',PRICE_REF:43.83,DATE:'2026-12-24',STATUS:'PLANNED',DONE:false,VERDICT:'RR'}, gEnvBase);
check('D20: BUY below 52W low = BLOCK', gBuy.verdict === 'BLOCK' && gBuy.fails.some(function(x){return x.indexOf('G5')===0;}), JSON.stringify(gBuy));
const gPass = sg20.gateKeeper_({PLAN_ID:'P3',TICKER:'QQQI',ACTION:'BUY',PRICE_REF:50,DATE:'2026-12-24',STATUS:'PLANNED',DONE:false,VERDICT:'RR'}, gEnvBase);
check('D20: BUY passes all = PASS', gPass.verdict === 'PASS' && gPass.pass===gPass.total, JSON.stringify(gPass));
const gConflict = sg20.gateKeeper_({PLAN_ID:'P4',TICKER:'QQQI',ACTION:'EXIT',PRICE_REF:50.27,DATE:'2026-12-24',STATUS:'PLANNED',DONE:false,VERDICT:'RR'}, Object.assign({},gEnvBase,{openPlans:[{PLAN_ID:'OLD',TICKER:'QQQI',ACTION:'BUY',DATE:'2026-12-23',STATUS:'PLANNED',DONE:false}]}));
check('D20: older pending plan = conflict', gConflict.verdict === 'BLOCK' && gConflict.fails.some(function(x){return x.indexOf('G6')===0;}), JSON.stringify(gConflict));
check('D20: AUDIT GATEKEEPER', src.indexOf("sysLog_('GATEKEEPER'") > -1);

/* ── 25) D21 wallet funds check + negative guard ─────────── */
const sw21 = makeSandbox();
const w21 = { sellTHB:5444.18, divTHB:0, sellUSD:888.65, divUSD:35.98 };
const f21 = sw21.walletFundsWarnings_([{TICKER:'BKK:ONSENS',ACTION:'BUY',STATUS:'PLANNED',DONE:false,SHARES:17200,PRICE_REF:0.63}], w21, 33.91);
check('D21: THB short warning', f21.length===1 && f21[0].indexOf('ขาด ฿5,392')>-1 && f21[0].indexOf('')>-1, JSON.stringify(f21));
const f21b = sw21.walletFundsWarnings_([{TICKER:'MSFT',ACTION:'BUY',STATUS:'PLANNED',DONE:false,SHARES:10,PRICE_REF:100}], w21, 33.91);
check('D21: USD short warning', f21b.length===1 && f21b[0].indexOf('เงิน $ ไม่พอ')>-1, JSON.stringify(f21b));
const f21c = sw21.walletFundsWarnings_([{TICKER:'BKK:ADVANC',ACTION:'BUY',STATUS:'PLANNED',DONE:false,SHARES:100,PRICE_REF:50}], w21, 33.91);
check('D21: no warning when enough', f21c.length===0, JSON.stringify(f21c));
check('D21: walletNegGuard_ in cashflow', src.indexOf('walletNegGuard_()') > -1);
check('D21: FE shortfall button', fs.readFileSync(path.join(root,'MyAssets_Cashflow.html'),'utf8').indexOf('openTransferShortfall()') > -1);

/* ── 26) D22 US Weighted Average from 2027-01-01 ─────────── */
const sw22 = makeSandbox();
const baseTr22 = [
 {date:'2026-12-30', side:'BUY', ticker:'TESTW', shares:100, price:10},
 {date:'2026-12-30', side:'BUY', ticker:'TESTW', shares:50, price:12},
 {date:'2026-12-30', side:'BUY', ticker:'TESTW', shares:30, price:15}
];
let r22 = sw22.fifoPositions_(baseTr22.concat([{date:'2026-12-31', side:'SELL', ticker:'TESTW', shares:120, price:15}]));
check('D22: FIFO before 2027 avg 13.50', Math.abs(r22.TESTW.costUSD-810)<0.02 && Math.abs(r22.TESTW.shares-60)<1e-6, JSON.stringify(r22.TESTW));
let r23 = sw22.fifoPositions_(baseTr22.concat([{date:'2027-01-02', side:'SELL', ticker:'TESTW', shares:120, price:15}]));
check('D22: WA after 2027 cost 683.33 avg 11.39', Math.abs(r23.TESTW.costUSD-683.33)<0.02 && Math.abs(r23.TESTW.shares-60)<1e-6, JSON.stringify(r23.TESTW));
let r24 = sw22.fifoPositions_(baseTr22.concat([{date:'2027-01-02', side:'SELL', ticker:'TESTW', shares:120, price:15},{date:'2027-01-03', side:'BUY', ticker:'TESTW', shares:20, price:20},{date:'2027-01-04', side:'SELL', ticker:'TESTW', shares:40, price:18}]));
check('D22: WA buy+sell keeps avg 13.54', Math.abs(r24.TESTW.shares-40)<1e-6 && Math.abs(r24.TESTW.costUSD-541.66)<0.05, JSON.stringify(r24.TESTW));
check('D22: US_WA_FROM_ constant', src.indexOf("const US_WA_FROM_ = '2027-01-01';") > -1);

/* D24 SL wording + G7 + SL12 daily guard */
const sg24 = makeSandbox();
const env24 = { priceFresh:true, moat:{QQQI:{moat:3}}, tech:{QQQI:{signal:'HOLD'}}, targets:{QQQI:{buy:50,sell:54.95}}, stats52:{QQQI:{low52:45.31,high52:57.84}}, priceMap:{QQQI:50.27}, openPlans:[], fund:{QQQI:{signal:'RISK: Oversold in Downtrend'}} };
const g24 = sg24.gateKeeper_({PLAN_ID:'P24',TICKER:'QQQI',ACTION:'BUY',PRICE_REF:50,DATE:'2026-12-29',STATUS:'PLANNED',DONE:false,VERDICT:'IPO'}, env24);
check('D24: G7 RISK fundamentals fails', g24.verdict === 'WARN' && g24.fails.some(function(x){return x.indexOf('G7')===0;}), JSON.stringify(g24));
check('D24: SL wording not buy', src.indexOf('ไม่ใช่สัญญาณซื้อหรือซื้อเพิ่ม') > -1);
check('D24: SL12 daily guard', src.indexOf('!sl12SentToday_(ticker)') > -1 && src.indexOf('markSl12Sent_(ticker);') > -1);
/* D25 noise reduction */
const sg25 = makeSandbox();
const cq25 = sg25.compactQueueLines_('• [28/12 21:34] R-H52 JEPI — 🟡 [JEPI] ใกล้ 52W High — เตรียม Partial TP · ราคา: .99 | 52W High: .90');
check('D25: queue compact one line', cq25.indexOf('JEPI R-H52') > -1 && cq25.indexOf('JEPI]') === -1 && cq25.indexOf('ราคา:') === -1, cq25);
check('D25: supersedeOldPlans_ exists', src.indexOf('function supersedeOldPlans_(') > -1);
check('D25: SUPERSEDED status', src.indexOf("'SUPERSEDED'") > -1);
check('D25: dayTradeExpireOld route', src.indexOf("case 'dayTradeExpireOld'") > -1);
check('D25: digest uses แผนวันนี้', src.indexOf('📋 แผนวันนี้ ') > -1 && src.indexOf('ค้างก่อนหน้า ') > -1);
/* D26 safeguards */
check('D26: IPO auto buy gated (enabled behind gate)', src.indexOf('const IPO_AUTO_BUY_ENABLED_ = true;') > -1);
check('D26: gate enforced for IPO', src.indexOf('GATEKEEPER_BLOCK_IPO') > -1);
check('D26: gate covers today plans', src.indexOf('gateRows') > -1);
check('D26: R-WEIGHT trend skip', src.indexOf('WEIGHT_TREND_SKIP') > -1 && src.indexOf('R-WEIGHT: ปล่อยตัวที่เทรนด์ยังขึ้น') > -1);
/* D27 outcome tracking */
const sg27 = makeSandbox();
sg27.readRealtime_ = () => ({ priceMap: { AAA: 110, BBB: 90, CCC: 100 } });
sg27.listDayTrade_ = () => [
  { PLAN_ID:'p1', TICKER:'AAA', ACTION:'BUY', PRICE_REF:100, VERDICT:'IPO' },
  { PLAN_ID:'p2', TICKER:'BBB', ACTION:'EXIT', PRICE_REF:100, VERDICT:'RR' },
  { PLAN_ID:'p3', TICKER:'CCC', ACTION:'BUY', PRICE_REF:100, VERDICT:'RB' }
];
const hr27 = sg27.planHitRate_();
const gIPO = (hr27.groups || []).filter(function(x){return x.verdict==='IPO';})[0] || {};
check('D27: planHitRate_ IPO hit', hr27.plansUsed===3 && gIPO.n===1 && gIPO.hit===1, JSON.stringify(hr27));
check('D27: route planHitRate', src.indexOf("case 'planHitRate'") > -1);
/* D28 outcome tracking persisted at horizon */
const sg28 = makeSandbox();
sg28.listDayTrade_ = () => [
  { PLAN_ID:'A1', TICKER:'AAA', ACTION:'BUY', VERDICT:'RR', DATE:'2026-12-20', PRICE_REF:100 },
  { PLAN_ID:'A2', TICKER:'AAA', ACTION:'EXIT', VERDICT:'RR', DATE:'2026-12-20', PRICE_REF:100 }
];
sg28.getIPOChartData_ = function() {
  const bars = [];
  for (let i = 0; i < 15; i++) bars.push({ time: '2026-12-' + String(20 + i).padStart(2,'0'), close: 100 + i });
  return bars;
};
const o28 = sg28.planOutcomeUpdate_({});
const r28 = (o28.groups || [])[0] || {};
check('D28: outcome rows 2', o28.rows === 2, JSON.stringify(o28));
check('D28: H5 hit & H10 hit (BUY ok EXIT miss)', r28.h5n === 2 && r28.h5hit === 1 && r28.h10n === 2 && r28.h10hit === 1, JSON.stringify(r28));
check('D28: route planOutcomeUpdate', src.indexOf("case 'planOutcomeUpdate'") > -1);
/* D29 Loss Guard */
const sg29 = makeSandbox();
sg29.fundMoatMap_ = () => ({ XYZ: { moat: 1 } });
sg29.listFundamentals_ = () => ({ items: [{ ticker:'XYZ', signal:'RISK: Oversold in Downtrend' }] });
sg29.listWatchlist_ = () => ([{ TICKER:'XYZ', TARGET_BUY: 0.45 }]);
sg29.signalsTechMap_ = () => ({});
const lg29 = sg29.lossGuardCheck_('XYZ', 0.63);
check('D29: loss guard blocks risky BUY', lg29.blocked === true && lg29.reasons.length >= 3, JSON.stringify(lg29));
check('D29: SL no auto EXIT plan', src.indexOf("'R-SL20': 'EXIT'") === -1);
check('D29: ruleAutoMute route', src.indexOf("case 'ruleAutoMute'") > -1);
/* D30 EMA/MACD loss guard + sweep */
const sg30 = makeSandbox();
sg30.fundMoatMap_ = () => ({});
sg30.listFundamentals_ = () => ({ items: [] });
sg30.listWatchlist_ = () => ([]);
sg30.signalsTechMap_ = () => ({});
sg30.getIPOChartData_ = function() {
  const bars = []; let p = 200;
  for (let i = 0; i < 80; i++) { p = p * 0.99; bars.push({ close: p, time: 'd' + i }); }
  return bars;
};
const lg30 = sg30.lossGuardCheck_('QQQ', 100);
check('D30: EMA/MACD loss guard blocks downtrend', lg30.blocked === true && lg30.reasons.length > 0, JSON.stringify(lg30));
check('D30: lossGuardSweep route', src.indexOf("case 'lossGuardSweep'") > -1);
check('D30: verdictOpt muted check', src.indexOf('ruleAutoMute_().filter') > -1);
/* D30.1 EMA uses plan price */
const sg31 = makeSandbox();
sg31.fundMoatMap_ = () => ({});
sg31.listFundamentals_ = () => ({ items: [] });
sg31.listWatchlist_ = () => ([]);
sg31.signalsTechMap_ = () => ({});
sg31.getIPOChartData_ = function() { const b=[]; for (let i=0;i<80;i++) b.push({close:100,time:'d'+i}); return b; };
const l31a = sg31.lossGuardCheck_('QQQ', 110);
const l31b = sg31.lossGuardCheck_('QQQ', 90);
check('D30.1: EMA above plan price passes EMA gate', !l31a.reasons.some(function(x){return x.indexOf('EMA50')>-1;}), JSON.stringify(l31a));
check('D30.1: EMA below plan price blocks', l31b.blocked === true && l31b.reasons.some(function(x){return x.indexOf('EMA50')>-1;}), JSON.stringify(l31b));
/* D31 POSTPONE/IGNORE ack */
const sg32 = makeSandbox();
sg32.readTable_ = (name) => name === 'DAY_TRADE' ? [
  { TICKER:'BKK:RCL', DATE:'2026-12-29', 'PARTIAL/IGNORE':'POSTPONE' },
  { TICKER:'BKK:ONSENS', DATE:'2026-12-29', 'PARTIAL/IGNORE':'' }
] : [];
const ac32 = sg32.ackTickers_();
check('D31: POSTPONE ticker acked, blank not', ac32.indexOf('BKK:RCL') > -1 && ac32.indexOf('BKK:ONSENS') === -1, JSON.stringify(ac32));
check('D31: bootstrap dayTradeAck', src.indexOf('dayTradeAck: ackTickers_()') > -1);
check('D31: alertSend ack guard', src.indexOf('ALERT_ACK_SKIP') > -1);
console.log('\n' + pass + ' passed, ' + fail + ' failed, ' + known + ' known defect(s)');
process.exit(fail ? 1 : 0);
