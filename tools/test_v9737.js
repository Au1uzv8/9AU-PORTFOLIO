// Local harness for v9.7.37 (cron hardening + diagnostics moved to AUDIT + EXIT cap)
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.37.gs';

const src = fs.readFileSync(path, 'utf8');
new Function(src + '\n;globalThis.__C = { APP_VERSION, EXIT_DAILY_CAP_, CRON_BUDGET_MS_, CRON_SLOW_MS_, SUMMARY_MIN_GAP_MS_ };\n')();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

check('APP_VERSION = 9.7.37', C.APP_VERSION === '9.7.37', C.APP_VERSION);
check('EXIT cap = 2/วัน', C.EXIT_DAILY_CAP_ === 2, C.EXIT_DAILY_CAP_);
check('budget 180 วิ', C.CRON_BUDGET_MS_ === 180000, C.CRON_BUDGET_MS_);
check('slow threshold 60 วิ', C.CRON_SLOW_MS_ === 60000, C.CRON_SLOW_MS_);
check('summary gate 15 นาที', C.SUMMARY_MIN_GAP_MS_ === 900000, C.SUMMARY_MIN_GAP_MS_);

// cron guards
check('มีกลไกกันรอบซ้อน', src.indexOf('lock.tryLock(8000)') > -1 || src.indexOf('cronLeaseAcquire_()') > -1);
check('ปลดกลไกใน finally', src.indexOf('lock.releaseLock()') > -1 || src.indexOf('cronLeaseRelease_()') > -1);
check('มี budget guard', src.indexOf('CRON_BUDGET_MS_ - budgetLeft') > -1);
check('แยกช่วงเป็น phase()', src.indexOf("phase('targets'") > -1 && src.indexOf("phase('portfolio'") > -1);
check('บันทึก CRON_SLOW', src.indexOf("sysLog_('CRON_SLOW'") > -1);
check('บันทึก CRON_ERROR', src.indexOf("sysLog_('CRON_ERROR'") > -1);
check('heartbeat cronBeat_', src.indexOf('function cronBeat_') > -1 && src.indexOf('LAST_CRON_MS') > -1);

// summary gate
check('มี summaryGate_', src.indexOf('function summaryGate_') > -1);
check('checkPortfolioAlerts_ ใช้ gate', src.indexOf('sum = summaryGate_(false)') > -1);
check('LAST_SUMMARY_AT', src.indexOf('LAST_SUMMARY_AT') > -1);

// diagnostics moved
check('เมทริกซ์ลง AUDIT', src.indexOf("sysLog_('AGENT_MATRIX'") > -1);
check('digest ไม่มี advice แล้ว', src.indexOf("' · ' + r.advice") < 0);
check('digest เหลือกฎที่มีแผน', src.indexOf("r.plans || 0) > 0") > -1);
check('digest ไม่มี dup_rate', src.indexOf("' · ซ้ำ ' + r.dup_rate") < 0);
check('digest ตัดบรรทัดช่วง 7 วัน', src.indexOf("'ช่วง ' + days + ' วัน · ข้อความ '") < 0);

// plan scoping + exit cap
check('TRIM เฉพาะตลาดของรอบ', src.indexOf("act === 'TRIM' && rndMkt && pos.mkt !== rndMkt") > -1);
check('EXIT ผ่าน exitAllowed_', src.indexOf("act === 'EXIT' && !exitAllowed_()") > -1);
check('RR เช็ก exitAllowed_', src.indexOf('if (!exitAllowed_()) {') > -1);
check('HS BUY เคารพ halt', src.indexOf('sizing.items.length && !tradingHalted_()') > -1);
check('halt รายวัน', src.indexOf('function tradingHalted_') > -1 && src.indexOf('TRADING_HALT') > -1);
check('หยุดแล้วแจ้งใน digest', src.indexOf('บังคับหยุดเทรดวันนี้') > -1);

// api + diagnostics
const diag = src.slice(src.indexOf('function alertDiagnostics_'), src.indexOf('function checkPriceAlertsCron'));
check('diagnostics มี cron heartbeat', diag.indexOf('cron: lastCronInfo_()') > -1);
check('diagnostics มี halted/exits', diag.indexOf('trading_halted: tradingHalted_()') > -1);
check('action systemLog', src.indexOf("case 'systemLog'") > -1);
check('action cronStatus', src.indexOf("case 'cronStatus'") > -1);
check('action cronReset', src.indexOf("case 'cronReset'") > -1);
check('action installAlertsTrigger', src.indexOf("case 'installAlertsTrigger'") > -1);
check('installAlertsTrigger ตั้งทุก N นาที', src.indexOf('everyMinutes(mins)') > -1);
check('systemLog กรอง KIND=SYSTEM', src.indexOf("=== 'SYSTEM'") > -1);
check('sysLog_ เขียน AUDIT', src.indexOf('function sysLog_') > -1 && src.indexOf('auditAdd_({') > -1);

// ROUND_SENT log
check('dayTradeCron บันทึก ROUND_SENT', src.indexOf("sysLog_('ROUND_SENT'") > -1);

// FE
const js = fs.readFileSync('D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\assets\\js\\MyAssets_README.js', 'utf8');
const html = fs.readFileSync('D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\MyAssets_README.html', 'utf8');
check('FE มี loadSystemHealth', js.indexOf('function loadSystemHealth') > -1);
check('FE เรียก cronStatus + systemLog', js.indexOf("apiCall('cronStatus'") > -1 && js.indexOf("apiCall('systemLog'") > -1);
check('README มีการ์ด sysHealth', html.indexOf('id="sysHealth"') > -1);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
