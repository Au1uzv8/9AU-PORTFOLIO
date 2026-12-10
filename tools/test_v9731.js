// Local harness for v9.7.31 (O29): split Telegram rounds by market.
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.31.gs';

const src = fs.readFileSync(path, 'utf8');
let code = src + '\n;globalThis.__D = { dtDigest_, DT_ROUND_CFG_, dtPlanPnlTHB_, dtFmt_, APP_VERSION };\n';
new Function(code)();
const D = globalThis.__D;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

const PLANS = [
  { TICKER: 'BDMS', MARKET: 'TH', ACTION: 'BUY', SHARES: 600, PRICE_REF: 21.2,
    STATUS: 'PLANNED', DONE: false, EFFECTIVE_DEADLINE: '2026-12-10' },
  { TICKER: 'SPCX', MARKET: 'US', ACTION: 'TRIM', SHARES: 2.9152, PRICE_REF: 132,
    STATUS: 'PLANNED', DONE: false },
  { TICKER: 'LOSS1', MARKET: 'TH', ACTION: 'EXIT', SHARES: 100, ENTRY: 100, EXIT: 90,
    STATUS: 'RECORDED', DONE: true, DONE_DATE: '2026-12-10' },
  { TICKER: 'WIN1', MARKET: 'US', ACTION: 'EXIT', SHARES: 5, ENTRY: 100, EXIT: 110,
    STATUS: 'RECORDED', DONE: true, DONE_DATE: '2026-12-10' }
];

const CTX = {
  today: '2026-12-10', dateLabel: '10/12/2026', nowMs: Date.parse('2026-12-10T08:45:00+07:00'),
  fx: 33.81, baseTH: 37330,
  summary: { netWorthTHB: 231099, totalGroup1THB: 29000, thaiMarketTHB: 37000, usInvestTHB: 157000 },
  plans: PLANS,
  ages: [{ ticker: 'BDMS', shares: 600, days: 5, firstDate: '2026-12-03' }],
  hs: { scanned: 13, counts: { P1: 0, P2: 2, P3: 0 }, items: [] }
};

const am = D.dtDigest_(Object.assign({}, CTX, { round: 'AM' }));
const pm = D.dtDigest_(Object.assign({}, CTX, { round: 'PM' }));

console.log('--- AM ---\n' + am + '\n--- PM ---\n' + pm + '\n');

// ── AM (ตลาดไทย) ───────────────────────────────────────────
check('AM heading ตลาดไทย', am.indexOf('รอบเช้า · ตลาดไทย 08:45') === 0, am.split('\n')[0]);
check('AM มีสัดส่วน', am.indexOf('สัดส่วน:') > -1);
check('AM แผนไทยค้าง 1', am.indexOf('แผนไทยค้าง 1 รายการ') > -1);
check('AM แสดง BDMS', am.indexOf('BDMS BUY 600') > -1);
check('AM ไม่แสดงแผน US เป็นแผนค้าง', am.indexOf('SPCX TRIM') < 0);
check('AM มีครบกำหนดวันนี้', am.indexOf('ครบกำหนดวันนี้ 1 รายการ') > -1);
check('AM มีอายุถือหุ้นไทย', am.indexOf('อายุถือหุ้นไทย') > -1);
check('AM วงเงินเสี่ยงไทย 747', am.indexOf('วงเงินเสี่ยงไทยวันนี้: 747') > -1);
check('AM ใช้ไป 1,000 และเหลือ 0', am.indexOf('ใช้ไป 1,000 · เหลือ 0') > -1);
check('AM มี HS line', am.indexOf('HS: 13 ตัว · P1 0 · P2 2') > -1);
check('AM ฝั่งสหรัฐค้าง 1 แผน', am.indexOf('ฝั่งสหรัฐค้าง 1 แผน') > -1);
check('AM ตัด P/L US ออก', am.indexOf('P/L สหรัฐ') < 0);

// ── PM (ตลาดสหรัฐ) ─────────────────────────────────────────
check('PM heading ตลาดสหรัฐ', pm.indexOf('รอบค่ำ · ตลาดสหรัฐ 20:15') === 0, pm.split('\n')[0]);
check('PM แผนสหรัฐค้าง 1', pm.indexOf('แผนสหรัฐค้าง 1 รายการ') > -1);
check('PM แสดง SPCX', pm.indexOf('SPCX TRIM') > -1);
check('PM ไม่แสดงแผนไทยเป็นแผนค้าง', pm.indexOf('BDMS BUY') < 0);
check('PM มี P/L สหรัฐ +1,691', pm.indexOf('P/L สหรัฐวันนี้: +1,691 บาท (1 ไม้)') > -1);
check('PM วงเงินเสี่ยงสหรัฐ 1,733', pm.indexOf('วงเงินเสี่ยงสหรัฐวันนี้: 1,733') > -1);
check('PM ใช้ไป 0 (ไม่นับขาดทุนไทย)', pm.indexOf('ใช้ไป 0 · เหลือ 1,733') > -1);
check('PM ตัดอายุถือหุ้นไทยออก', pm.indexOf('อายุถือหุ้นไทย') < 0);
check('PM ฝั่งไทยค้าง 1 แผน', pm.indexOf('ฝั่งไทยค้าง 1 แผน') > -1);
check('PM มี HS line', pm.indexOf('HS: 13 ตัว') > -1);

// ── เพดาน/ค่าคงที่ ─────────────────────────────────────────
check('DT_ROUND_CFG_ AM = TH 08:45', D.DT_ROUND_CFG_.AM.market === 'TH' && D.DT_ROUND_CFG_.AM.slot === '08:45');
check('DT_ROUND_CFG_ PM = US 20:15', D.DT_ROUND_CFG_.PM.market === 'US' && D.DT_ROUND_CFG_.PM.slot === '20:15');
const noBase = D.dtDigest_(Object.assign({}, CTX, { round: 'AM', baseTH: 0 }));
check('ไม่มีฐาน → fallback 747', noBase.indexOf('วงเงินเสี่ยงไทยวันนี้: 747') > -1);
const noNw = D.dtDigest_(Object.assign({}, CTX, { round: 'PM', summary: {} }));
check('ไม่มี netWorth → fallback 1,733', noNw.indexOf('วงเงินเสี่ยงสหรัฐวันนี้: 1,733') > -1);
const vNum = String(D.APP_VERSION).split('.').map(Number);
check('APP_VERSION ≥ 9.7.31', vNum[0] > 9 || (vNum[0] === 9 && (vNum[1] > 7 || (vNum[1] === 7 && vNum[2] >= 31))), D.APP_VERSION);

// ── P/L แปลง USD เป็นบาท ───────────────────────────────────
const pnl = D.dtPlanPnlTHB_({ MARKET: 'US', SHARES: 5, ENTRY: 100, EXIT: 110 }, 33.81);
check('P/L US × fx', pnl === 1690.5, pnl);
check('P/L ไม่ครบข้อมูล → null', D.dtPlanPnlTHB_({ MARKET: 'US', SHARES: 5 }, 33.81) === null);

// ── ครอน: แยกรอบและเลิกสูตรเดิม ──────────────────────────
const cA = src.indexOf('function dayTradeCron() {');
const cB = src.indexOf('function installDayTradeTriggers() {');
const cronSrc = (cA > -1 && cB > cA) ? src.slice(cA, cB) : '';
check('cron มี round AM/PM', cronSrc.indexOf("hour < 12 ? 'AM' : 'PM'") > -1);
check('cron ข้ามวันหยุดตามตลาด', cronSrc.indexOf('isTradingDay_(market, todayKey)') > -1);
check('cron เรียก HS scan ทั้งสองรอบ', cronSrc.indexOf('withHs: true') > -1);
check('cron ไม่ใช้สูตร 25% แล้ว', cronSrc.indexOf('* 0.25') < 0 && cronSrc.indexOf('sleeve') < 0);
check('cron ใช้ dtDigest_', cronSrc.indexOf('dtDigest_(') > -1);
check('cron ไม่มี 📋 เดิม', cronSrc.indexOf('Day Trade Phase-I ·') < 0);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
