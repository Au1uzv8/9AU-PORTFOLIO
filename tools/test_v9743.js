// Local harness for v9.7.43 (IPO quality filter: RSI ceiling + deeper dd first)
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.43.gs';

const src = fs.readFileSync(path, 'utf8');
new Function(src + '\n;globalThis.__C = { APP_VERSION, IPO_RSI_MAX_ };\n')();
const C = globalThis.__C;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

check('APP_VERSION = 9.7.43', C.APP_VERSION === '9.7.43', C.APP_VERSION);
check('เพดาน RSI 70', C.IPO_RSI_MAX_ === 70, C.IPO_RSI_MAX_);

const pick = src.slice(src.indexOf('const ipoPick = function'), src.indexOf('const wl  = listWatchlist_'));
check('มีตัวแปร hot (RSI เกิน)', pick.indexOf('const hot  = inMk.filter') > -1);
check('กรอง RSI > 70 ออก', pick.indexOf('Number(x.rsi) > IPO_RSI_MAX_') > -1);
check('RSI 0 ยังใช้ได้', pick.indexOf('return !(Number(x.rsi) > IPO_RSI_MAX_)') > -1);
check('เรียง dd มากก่อน', pick.indexOf('(b.dd - a.dd)') > -1);
check('ไม่เรียง dd น้อยก่อนแล้ว', pick.indexOf('(a.dd - b.dd)') < 0);
check('แจ้งเมื่อถูกกรองหมด', pick.indexOf('ตัวเลือกทั้งหมด RSI > ') > -1);
check('แจ้งจำนวนที่ข้ามใน line', pick.indexOf('ข้าม RSI>70 ') > -1);
check('ยังใช้ ADV gate', pick.indexOf('IPO_ADV_MAX_PCT_ / 100') > -1);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
