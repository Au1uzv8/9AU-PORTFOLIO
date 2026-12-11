// Local harness for v9.7.49 (engine trigger install routes)
const fs = require('fs');
const p = process.argv[2] || 'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.49.gs';
const src = fs.readFileSync(p, 'utf8');
new Function(src + '\n;globalThis.__C = { APP_VERSION };\n')();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(n, c, x) { if (c) { pass++; console.log('PASS  ' + n); } else { fail++; console.log('FAIL  ' + n + (x !== undefined ? ' :: ' + x : '')); } }

check('APP_VERSION = 9.7.49', C.APP_VERSION === '9.7.49', C.APP_VERSION);
check('route engineTriggersInstall', src.indexOf("case 'engineTriggersInstall'") > -1);
check('route engineTriggersList', src.indexOf("case 'engineTriggersList'") > -1);
check('เรียก enableAutoSyncTriggers', src.indexOf('enableAutoSyncTriggers()') > -1);
check('เรียก enableFundamentalTrigger', src.indexOf('enableFundamentalTrigger()') > -1);
check('ตรวจว่ามีฟังก์ชันก่อนเรียก', src.indexOf("typeof enableAutoSyncTriggers === 'function'") > -1);
check('คืนรายการ trigger', src.indexOf('getHandlerFunction()') > -1);
check('เขียน SYSTEM log', src.indexOf("sysLog_('ENGINE_TRIGGERS_INSTALL'") > -1);
check('routes ยังอยู่หลัง requireToken_', src.indexOf('requireToken_(p.token)') < src.indexOf("case 'engineTriggersInstall'"));
check('version 9.7.48 routes ยังครบ', ['signals','fundamentals','candles','savefundamental','sendfantong'].every(a => src.indexOf("case '" + a + "'") > -1));

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
