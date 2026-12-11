// Local harness for v9.7.38 (soft lease แทน LockService · cronStatus ไม่แตะ lock)
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.38.gs';

const src = fs.readFileSync(path, 'utf8');
new Function(src + '\n;globalThis.__C = { APP_VERSION, CRON_BUDGET_MS_ };\n')();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

check('APP_VERSION = 9.7.38', C.APP_VERSION === '9.7.38', C.APP_VERSION);

// lease
check('มี cronLeaseAcquire_', src.indexOf('function cronLeaseAcquire_') > -1);
check('มี cronLeaseRelease_', src.indexOf('function cronLeaseRelease_') > -1);
check('lease ใช้ CRON_LEASE_UNTIL', src.indexOf('CRON_LEASE_UNTIL') > -1);
check('cron ใช้ lease ไม่ใช้ LockService', src.indexOf('cronLeaseAcquire_()') > -1);
const cronBody = src.slice(src.indexOf('function checkPriceAlertsCron'), src.indexOf('function checkHoldingAutoAlerts_'));
check('cron ไม่มี tryLock แล้ว', cronBody.indexOf('tryLock') < 0);
check('cron ไม่มี releaseLock แล้ว', cronBody.indexOf('releaseLock') < 0);
check('lease ปลดใน finally', cronBody.indexOf('cronLeaseRelease_()') > -1);
check('lease หมดอายุอัตโนมัติ', src.indexOf('CRON_BUDGET_MS_ + 60000') > -1);
check('บันทึก CRON_SKIP reason lease', src.indexOf("reason: 'lease'") > -1);

// exitsToday_ แบบไม่แตะ lock
const exitsBody = src.slice(src.indexOf('function exitsToday_'), src.indexOf('function tradingHalted_'));
check('exitsToday ใช้ readTable_', exitsBody.indexOf("readTable_('DAY_TRADE')") > -1);
check('exitsToday ไม่เรียก listDayTrade_', exitsBody.indexOf('listDayTrade_') < 0);
check('exitsToday ไม่เรียก ensureDayTradeSheet_', exitsBody.indexOf('ensureDayTradeSheet_') < 0);

// cronStatus
check('cronStatus มี lease', src.indexOf('lease: cronLeaseInfo_()') > -1);
check('cronStatus ยังมี cron/halted/exits', src.indexOf('cron: lastCronInfo_()') > -1 && src.indexOf('exits_today: exitsToday_()') > -1);
check('มี cronLeaseInfo_', src.indexOf('function cronLeaseInfo_') > -1);

// สิ่งเดิมต้องยังอยู่
check('summary gate ยังอยู่', src.indexOf('summaryGate_(false)') > -1);
check('EXIT cap ยังอยู่', src.indexOf("act === 'EXIT' && !exitAllowed_()") > -1);
check('digest ไม่มี advice', src.indexOf("' · ' + r.advice") < 0);
check('systemLog action ยังอยู่', src.indexOf("case 'systemLog'") > -1);
check('หน้าเว็บยังมี sysHealth', fs.readFileSync('D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\MyAssets_README.html', 'utf8').indexOf('id="sysHealth"') > -1);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
