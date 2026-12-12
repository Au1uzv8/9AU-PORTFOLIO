// v9.7.61 — O32 hsSummary filters Status CLOSED
const fs = require('fs');
const dir = 'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\';
const codeVer = process.argv[2] || 'V9.7.61';
const src = fs.readFileSync(dir + 'PORTFOLIO_DB_Code_' + codeVer + '.gs', 'utf8');

let pass = 0, fail = 0;
const check = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : ' :: ' + x)); };

const version = (src.match(/^const APP_VERSION\s*=\s*'([^']+)'/m) || [])[1];
const expectVer = codeVer.replace(/^V/, '');
check('APP_VERSION = ' + expectVer, version === expectVer, version);

function bodyOf(name) {
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) return '';
  let i = src.indexOf('{', start), d = 0;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (c === '{') d++;
    else if (c === '}') { d--; if (d === 0) return src.slice(start, j + 1); }
  }
  return '';
}

const dec = bodyOf('hsSummaryDecorated_');
check('มี hsSummaryDecorated_', dec.length > 0);
check('อ่าน fundMoatMap_ แบบรวม CLOSED', dec.indexOf('fundMoatMap_({ includeClosed: true })') > -1);
check('กรองเมื่อ status CLOSED', dec.indexOf("if (status === 'CLOSED') { closed++; return; }") > -1);
check('เติม status ให้ item ที่เหลือ', dec.indexOf('h.status     = status;') > -1);
check('นับจำนวนที่กรอง', dec.indexOf('res.closedSkipped = closed;') > -1);
check('ยังเติม verdict ตามเดิม', dec.indexOf('h.verdict    = e.verdict;') > -1);
check('คืน array ได้ถ้า input เป็น array', dec.indexOf('if (Array.isArray(res)) return kept;') > -1);

/* จำลองตรรกะการกรอง */
function decorate(items, fund) {
  const kept = []; let closed = 0;
  items.forEach(function(h) {
    const e = fund[String(h.ticker).toUpperCase()];
    const status = e ? String(e.status || 'ACTIVE').toUpperCase() : 'ACTIVE';
    if (status === 'CLOSED') { closed++; return; }
    kept.push(Object.assign({}, h, { status: status }));
  });
  return { items: kept, closedSkipped: closed };
}

const fund = { QQQ: { status: 'CLOSED' }, SCHD: { status: 'ACTIVE' }, SPCX: { status: 'ACTIVE' } };
const r1 = decorate([{ ticker: 'QQQ' }, { ticker: 'SCHD' }, { ticker: 'SPCX' }], fund);
check('QQQ ถูกกรองออก', r1.items.length === 2 && !r1.items.some(function(x) { return x.ticker === 'QQQ'; }));
check('นับได้ 1 ตัว', r1.closedSkipped === 1, r1.closedSkipped);
check('ที่เหลือมี status ACTIVE', r1.items.every(function(x) { return x.status === 'ACTIVE'; }));

const r2 = decorate([{ ticker: 'QQQ' }], fund);
check('ถ้ากรองหมด เหลือ array ว่าง', r2.items.length === 0);

const r3 = decorate([{ ticker: 'UNKNOWN' }], fund);
check('ตัวไม่มีใน FUNDAMENTALS ยังแสดง (ACTIVE)', r3.items.length === 1 && r3.items[0].status === 'ACTIVE');

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
