// N3 parity guard — FE and BE must declare the same HolyShit rule constants.
// usage: node tools/test_hs_parity.js [V9.7.59]
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const codeVer = process.argv[2] || 'V9.7.59';
const BE = path.join(root, 'CODE-GS', 'PORTFOLIO_DB', 'PORTFOLIO_DB_Code_' + codeVer + '.gs');
const FE = path.join(root, 'assets', 'js', 'MyAssets_HolyShit.js');

const be = fs.readFileSync(BE, 'utf8');
const fe = fs.readFileSync(FE, 'utf8');

let pass = 0, fail = 0;
const check = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : ' :: ' + x)); };

function bodyOf(src, name) {
  const start = src.indexOf('function ' + name + '(');
  if (start < 0) return '';
  const i = src.indexOf('{', start);
  let d = 0;
  for (let j = i; j < src.length; j++) {
    if (src[j] === '{') d++;
    else if (src[j] === '}') { d--; if (d === 0) return src.slice(start, j + 1); }
  }
  return '';
}

/* ── 1) ดึงค่าคงที่จาก BE ─────────────────────────────────── */
const beRule = bodyOf(be, 'hsRuleInfo_');
check('BE มี hsRuleInfo_', beRule.length > 0);
const beNum = (key) => {
  const m = new RegExp(key + ':\\s*numOr\\(c\\.' + key + ',\\s*(-?\\d+(?:\\.\\d+)?)\\)').exec(beRule);
  return m ? Number(m[1]) : NaN;
};
const BE_VALUES = {
  minMoat: beNum('minMoat'),
  rsiMax: beNum('rsiMax'),
  ddMax: beNum('ddMax'),
  rsiDip: Number((/rsiDip:\s*(-?\d+(?:\.\d+)?)/.exec(beRule) || [])[1]),
  ddConfirmed: Number((/ddConfirmed:\s*(-?\d+(?:\.\d+)?)/.exec(beRule) || [])[1]),
};

/* ── 2) ดึงค่าคงที่จาก FE ─────────────────────────────────── */
const feBlock = (() => {
  const s = fe.indexOf('const HS_RULE');
  if (s < 0) return '';
  return fe.slice(s, fe.indexOf('};', s));
})();
check('FE มี HS_RULE', feBlock.length > 0);
const feNum = (key) => Number((new RegExp(key + ':\\s*(-?\\d+(?:\\.\\d+)?)').exec(feBlock) || [])[1]);
const FE_VALUES = {
  minMoat: feNum('minMoat'),
  rsiMax: feNum('rsiMax'),
  ddMax: feNum('ddMax'),
  rsiDip: feNum('rsiDip'),
  ddConfirmed: feNum('ddConfirmed'),
};

/* ── 3) เทียบค่า ─────────────────────────────────────────── */
Object.keys(BE_VALUES).forEach(function(k) {
  check('ค่าตรงกัน: ' + k + ' (' + BE_VALUES[k] + ')',
    Number.isFinite(BE_VALUES[k]) && BE_VALUES[k] === FE_VALUES[k],
    'BE=' + BE_VALUES[k] + ' FE=' + FE_VALUES[k]);
});
check('BE momentum เปิด', /momentum:\s*c\.momentum !== false/.test(beRule));
check('FE momentum เปิด', /momentum:\s*true/.test(feBlock));

/* ── 4) พฤติกรรม hsEvalItem_ ─────────────────────────────── */
const evalSrc = bodyOf(be, 'hsEvalItem_');
check('BE มี hsEvalItem_', evalSrc.length > 0);
const bundle = new Function('r2_', 'hsRsi14_', 'hsAgentConfig_',
  beRule + '\n' + evalSrc + '\nreturn { hsEvalItem_, hsRuleInfo_ };');
const { hsEvalItem_, hsRuleInfo_ } = bundle(
  (n) => Math.round(n * 100) / 100,
  () => 30,
  () => ({})
);

const rule = hsRuleInfo_();
check('hsRuleInfo_ คืนค่า 6 ตัว', Object.keys(rule).length === 6, Object.keys(rule).join(','));
check('hsRuleInfo_.minMoat = 4', rule.minMoat === 4, rule.minMoat);

function item(over) {
  const closes = new Array(31).fill(100);
  return Object.assign({
    price: 100, ema50: 110, ema200: 105, macd: -1, macdSignal: 0,
    rsi: 40, avgCost: 110, moat: 4, shares: 10, closes: closes
  }, over || {});
}

let r = hsEvalItem_(item(), rule);
check('P1 เมื่อผ่านครบ (dd -9.09 ≤ -5)', r.verdict === 'P1', JSON.stringify({ v: r.verdict, dd: r.dd }));

r = hsEvalItem_(item({ macd: 1 }), rule);
check('P2 เมื่อ MACD ไม่ผ่าน', r.verdict === 'P2', r.verdict);

r = hsEvalItem_(item({ rsi: 75 }), rule);
check('P3 เมื่อ RSI ≥ 70', r.verdict === 'P3' && r.signal === 'OVERBOUGHT', JSON.stringify(r.verdict));

r = hsEvalItem_(item({ moat: 2 }), rule);
check('ไม่มี verdict เมื่อ MOAT ต่ำและไม่ถึง P3', r.verdict === '', r.verdict);

r = hsEvalItem_(item({ rsi: 40 }), Object.assign({}, rule, { momentum: true }));
check('momentum ปิดกั้นได้ (RSI 40 < rsiPrev 30? ไม่)', r.verdict !== '' , r.verdict);

r = hsEvalItem_(item({ closes: new Array(10).fill(100) }), rule);
check('แท่งไม่พอ → ไม่มี verdict', r.verdict === '', r.verdict);

/* rsiPrev มาจาก hsRsi14_ stub = 30 · rsi 40 > 30 ผ่าน · ลอง rsi 25 (< rsiPrev) */
r = hsEvalItem_(item({ rsi: 25 }), rule);
check('RSI ไม่ขึ้น → ไม่ใช่ P1', r.verdict !== 'P1', r.verdict);

/* ── 5) FE ใช้ verdict จาก BE ก่อน ───────────────────────── */
check('FE อ่าน raw.verdict', fe.indexOf('const beVerdict = String(raw.verdict') > -1);
check('FE map P1 → BUY_CONFIRMED', fe.indexOf('beVerdict === "P1"') > -1);
check('FE map P2 → BUY_PENDING', fe.indexOf('beVerdict === "P2"') > -1);
check('FE map P3 ตาม signal', fe.indexOf('const beSignalKey = function ()') > -1);
check('FE ยังมีทางถอยคำนวณเอง', fe.indexOf('okMoat && okRsi && okTrend && okMacd && okMom && okDd') > -1);

/* ── 6) BE ใช้ตัวตัดสินเดียว ─────────────────────────────── */
check('runHsScan_ เรียก hsEvalItem_', be.indexOf('const e = hsEvalItem_(item, hsCfg);') > -1);
check('route hsSummary ใช้ decorated', be.indexOf("case 'hsSummary':         return hsSummaryDecorated_();") > -1);
check('hsSummaryDecorated_ เติม verdict', be.indexOf('h.verdict    = e.verdict') > -1);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
