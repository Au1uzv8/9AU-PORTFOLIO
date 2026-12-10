// Local harness for v9.7.35 (Alert Queue — ทาง B: acción ทันที · ข้อมูลรอรอบ)
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.35.gs';

const src = fs.readFileSync(path, 'utf8');
let code = src + '\n;globalThis.__C = { APP_VERSION, IMMEDIATE_RULES_, queueMarket_, shortStamp_, cleanQueueText_, TG_QUEUE_CHARS_, ALERT_RULES_DEF_ };\n';
new Function(code)();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

// ── A1: เวอร์ชัน + กฎชั้น acción ───────────────────────────
check('APP_VERSION = 9.7.35', C.APP_VERSION === '9.7.35', C.APP_VERSION);
['R-SL20','R-SL15','R-SL12','R-TP40','R-TP50','R-TP60','R-BUYHIT','R-SELLHIT','R-TEST']
  .forEach(function(id) { check('acción ส่งทันที: ' + id, !!C.IMMEDIATE_RULES_[id]); });
['R-H52','R-WATCH10','R-WEIGHT','R-ALLOC','R-DTDL','R-WLBUY','R-WLSELL','R-BREAK52']
  .forEach(function(id) { check('ข้อมูลเข้าคิว: ' + id, !C.IMMEDIATE_RULES_[id]); });

// ── A2: ตลาดของคิว ───────────────────────────────────────
check('R-H52 BKK → TH', C.queueMarket_('R-H52', 'BKK:TISCO') === 'TH');
check('R-WEIGHT SPCX → US', C.queueMarket_('R-WEIGHT', 'SPCX') === 'US');
check('R-DTDL → ALL', C.queueMarket_('R-DTDL', 'SPCX') === 'ALL');
check('R-ALLOC → ALL', C.queueMarket_('R-ALLOC', '') === 'ALL');
check('R-H52 ไม่มี ticker → ALL', C.queueMarket_('R-H52', '') === 'ALL');

// ── A3: ข้อความคิว ───────────────────────────────────────
check('shortStamp 10/12 22:55', C.shortStamp_('2026-12-10 22:55:21') === '10/12 22:55',
  C.shortStamp_('2026-12-10 22:55:21'));
const weight = '⚖️ <b>[SPCX] น้ำหนักเกิน 10%</b>\nน้ำหนัก: 14.17% (27651.88 บาท)\n⏰ 2026-12-10 22:55:18';
const cleaned = C.cleanQueueText_(weight);
check('clean ตัด HTML', cleaned.indexOf('<b>') < 0, cleaned);
check('clean ตัด ⏰', cleaned.indexOf('⏰') < 0, cleaned);
check('clean เก็บเนื้อหา', cleaned.indexOf('14.17%') > -1, cleaned);
check('clean บรรทัดเดียว', cleaned.indexOf('\n') < 0, cleaned);

// ── A4: drainQueue_ (จำลองชีต) ────────────────────────────
function grab(name) {
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('not found ' + name);
  let i = src.indexOf('{', start), depth = 0;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(start, j + 1); }
  }
  throw new Error('unbalanced ' + name);
}
const rows = [];
const now = new Date();
function iso(minAgo) {
  const d = new Date(now - minAgo * 60000), p = function(n) { return String(n).padStart(2, '0'); };
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' +
         p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
}
function push(o) {
  rows.push([o.t, '1', 'alert', o.text, '', '', o.rule, o.ticker, o.value, '', '', '',
             'FALSE', o.status, '', o.market]);
}
push({ t: iso(60),       rule: 'R-H52',    ticker: 'BKK:TISCO', value: '1.03',  market: 'TH',  status: 'PENDING', text: '🟡 <b>ใกล้ 52W High</b>\nราคา: ฿126.50\n⏰ 2026-12-10 09:34:36' });
push({ t: iso(30),       rule: 'R-H52',    ticker: 'BKK:TISCO', value: '1.03',  market: 'TH',  status: 'PENDING', text: '🟡 <b>ใกล้ 52W High รอบใหม่</b>\nราคา: ฿127.00' });
push({ t: iso(50),       rule: 'R-WEIGHT', ticker: 'SPCX',      value: '14.17', market: 'US',  status: 'PENDING', text: '⚖️ <b>น้ำหนักเกิน</b>\nน้ำหนัก: 14.17%' });
push({ t: iso(40),       rule: 'R-DTDL',   ticker: 'SPCX',      value: '1',     market: 'ALL', status: 'PENDING', text: '⏳ <b>ครบกำหนด</b>\n• SPCX TRIM' });
push({ t: iso(60 * 100), rule: 'R-H52',    ticker: 'BKK:SVT',   value: '2',     market: 'TH',  status: 'PENDING', text: 'เก่าเกิน 72 ชม.' });
push({ t: iso(10),       rule: 'R-WEIGHT', ticker: 'SPCX',      value: '14.17', market: 'US',  status: 'SENT',    text: 'sent แล้ว' });

const sheet = {
  getLastRow: function() { return rows.length + 1; },
  getRange: function(r, c, nr, nc) {
    if (nr === undefined) return { setValue: function(v) { rows[r - 2][c - 1] = v; } };
    return { getValues: function() {
      return rows.slice(r - 2, r - 2 + nr).map(function(x) { return x.slice(c - 1, c - 1 + nc); });
    } };
  }
};
const consts = src.match(/const TG_COL_STATUS_[\s\S]*?const TG_QUEUE_CHARS_\s*=\s*\d+;/)[0].replace(/const /g, 'var ');
const fns = ['shortStamp_', 'cleanQueueText_', 'drainQueue_', 'markQueueSent_'].map(grab).join('\n');
eval(consts + '\n' + fns + '\n;globalThis.__Q = { drainQueue_, markQueueSent_ };');
function ensureTelegramLogSheet_() { return sheet; }
function nowStr_() { return iso(0); }
const Q = globalThis.__Q;

const amQ = Q.drainQueue_('TH', 1200);
check('AM ได้เฉพาะ TH', amQ.count === 1, amQ.count);
check('AM รวมตัวซ้ำเหลือล่าสุด', amQ.text.indexOf('รอบใหม่') > -1, amQ.text);
check('AM ไม่มี US', amQ.text.indexOf('SPCX') < 0, amQ.text);
check('AM ไม่มี ALL', amQ.text.indexOf('ครบกำหนด') < 0, amQ.text);
check('AM EXPIRED 1 แถว', amQ.expired === 1, amQ.expired);
check('แถวซ้ำถูก MERGED', rows[0][13] === 'MERGED', rows[0][13]);
check('แถวเกิน 72 ชม. EXPIRED', rows[4][13] === 'EXPIRED', rows[4][13]);

const pmQ = Q.drainQueue_('US', 1200);
check('PM ได้ US + ALL', pmQ.count === 2, pmQ.count);
check('PM มี R-WEIGHT', pmQ.text.indexOf('14.17%') > -1, pmQ.text);
check('PM มี R-DTDL', pmQ.text.indexOf('ครบกำหนด') > -1, pmQ.text);

Q.markQueueSent_(pmQ.ids);
check('markQueueSent ตั้ง SENT', rows[2][13] === 'SENT' && rows[3][13] === 'SENT', rows[2][13] + '/' + rows[3][13]);
check('markQueueSent ตั้ง OK=TRUE', rows[2][5] === 'TRUE', rows[2][5]);

// ── A5: โครงสร้างในโค้ดจริง ──────────────────────────────
check('TELEGRAM_LOG มี STATUS/SENT_AT/MARKET',
  src.indexOf("'IS_TEST', 'STATUS', 'SENT_AT', 'MARKET'") > -1);
check('logTelegram_ เขียน 16 คอลัมน์', /'SENT',\r?\n\s+Utilities\.formatDate/.test(src));
check('alertRulesMerged_ ข้าม PENDING', src.indexOf("=== 'PENDING') return;") > -1);
const cron = src.slice(src.indexOf('function dayTradeCron() {'), src.indexOf('function installDayTradeTriggers()'));
check('cron ดึงคิว', cron.indexOf('drainQueue_(market, qBudget)') > -1);
check('cron ลดเพดานคิวตามความยาว digest', cron.indexOf('4000 - msg.length - 40') > -1);
check('cron ส่งก่อนปิดสถานะ', cron.indexOf('sendTelegram_(finalMsg)') < cron.indexOf('markQueueSent_(q.ids)'));
check('cron จำกัด 4,000', cron.indexOf('> 4000 ? withQueue.slice(0, 4000)') > -1);
check('cron แนบตลาดให้ agent', cron.indexOf('market: market') > -1);
check('R-ALLOC ส่ง 5 อาร์กิวเมนต์',
  src.indexOf("alertSend_('R-ALLOC', rA.CATEGORY, '', r2_(bad[0].dev), msg, { marketOpen: true })") > -1);
check('HS scan กรองตลาด', src.indexOf('const onlyMarket = String(opts.market') > -1);
check('ไม่มี <pre> ใน Agent digest', src.indexOf("lines.push('<pre>'") < 0);
check('action alertQueueList', src.indexOf("case 'alertQueueList'") > -1);
check('action alertQueueSetup', src.indexOf("case 'alertQueueSetup'") > -1);

const defs = C.ALERT_RULES_DEF_();
const byId = {};
defs.forEach(function(d) { byId[d.RULE_ID] = d; });
check('R-SL20 cooldown 240', byId['R-SL20'].COOLDOWN_MIN === 240, byId['R-SL20'].COOLDOWN_MIN);
check('R-H52 cooldown 1440', byId['R-H52'].COOLDOWN_MIN === 1440, byId['R-H52'].COOLDOWN_MIN);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
