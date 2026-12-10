// Local harness for v9.7.33: US early-close days are half trading days, not full holidays.
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.33.gs';

const src = fs.readFileSync(path, 'utf8');
let code = src + '\n;globalThis.__E = { US_HOLIDAYS, US_EARLY_CLOSE, isTradingDay_, marketOpenOn_, usNotifyWindowCalc_, APP_VERSION };\n';
new Function(code)();
const E = globalThis.__E;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

// ── ข้อมูลปฏิทินต้องไม่ซ้ำกัน ──────────────────────────────
check('24/12/2026 ไม่อยู่ใน US_HOLIDAYS', !E.US_HOLIDAYS['2026-12-24'], E.US_HOLIDAYS['2026-12-24']);
check('26/11/2027 ไม่อยู่ใน US_HOLIDAYS', !E.US_HOLIDAYS['2027-11-26'], E.US_HOLIDAYS['2027-11-26']);
check('24/12/2026 อยู่ใน US_EARLY_CLOSE', E.US_EARLY_CLOSE.indexOf('2026-12-24') > -1);
check('26/11/2027 อยู่ใน US_EARLY_CLOSE', E.US_EARLY_CLOSE.indexOf('2027-11-26') > -1);
const overlap = E.US_EARLY_CLOSE.filter(function(d) { return !!E.US_HOLIDAYS[d]; });
check('early close ไม่ทับ holidays', overlap.length === 0, overlap.join(','));

// ── วันทำการ ─────────────────────────────────────────────────
check('24/12/2026 เป็นวันทำการ US', E.isTradingDay_('US', '2026-12-24') === true);
check('26/11/2027 เป็นวันทำการ US', E.isTradingDay_('US', '2027-11-26') === true);
check('25/12/2026 ยังเป็นวันหยุด US', E.isTradingDay_('US', '2026-12-25') === false);
check('21:30 ของ 24/12 เปิด', E.marketOpenOn_('US', '2026-12-24', 2130, { usStart: 2130, usEnd: 2300 }) === true);

// ── หน้าต่างแจ้งเตือน + ปิดครึ่งวัน ────────────────────────
const std = E.usNotifyWindowCalc_(false, 90, false);
check('STD ปกติ 21:30–23:00', std.start === 2130 && std.end === 2300, std.start + '-' + std.end);
check('STD ปกติ ปิด 04:00', std.closeIct === '04:00', std.closeIct);

const dst = E.usNotifyWindowCalc_(true, 90, false);
check('DST ปกติ 20:30–22:00', dst.start === 2030 && dst.end === 2200, dst.start + '-' + dst.end);

const earlyStd = E.usNotifyWindowCalc_(false, 90, true);
check('early STD 21:30–23:00 (ไม่เปลี่ยน)', earlyStd.start === 2130 && earlyStd.end === 2300);
check('early STD ปิด 01:00', earlyStd.closeIct === '01:00', earlyStd.closeIct);
check('early STD flag = true', earlyStd.earlyClose === true);

const earlyDst = E.usNotifyWindowCalc_(true, 90, true);
check('early DST ปิด 00:00', earlyDst.closeIct === '00:00', earlyDst.closeIct);

const longWin = E.usNotifyWindowCalc_(false, 400, true);
check('ขยายหน้าต่าง 400 นาที → ถูกตัดที่ 01:00 (1500 นาที)',
  longWin.endAbsMin === 1500 && longWin.end === 100, longWin.endAbsMin + '/' + longWin.end);

const longWinNoEarly = E.usNotifyWindowCalc_(false, 400, false);
check('ไม่มี early close → ไม่ตัด', longWinNoEarly.endAbsMin === 1690, longWinNoEarly.endAbsMin);

const v33 = String(E.APP_VERSION).split('.').map(Number);
check('APP_VERSION ≥ 9.7.33', v33[0] > 9 || (v33[0] === 9 && (v33[1] > 7 || (v33[1] === 7 && v33[2] >= 33))), E.APP_VERSION);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
