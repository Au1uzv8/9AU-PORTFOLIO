// Guard: identifiers that a FE refactor removed while they were still used.
// Root cause of two production hangs: setupAReentry (HolyShit) and prevRank/curRank (IPO).
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const TARGETS = [
  { file: 'assets/js/MyAssets_HolyShit.js', names: ['setupAReentry', 'isBelowEma50', 'isRsiDip', 'isMacdBearish'] },
  { file: 'assets/js/MyAssets_IPO.js', names: ['prevRank', 'curRank', 'finalLevel', 'beEntry', 'BE_STATE'] },
];

let pass = 0, fail = 0;
const check = (n, c, x) => { c ? pass++ : fail++; console.log((c ? 'PASS  ' : 'FAIL  ') + n + (c ? '' : ' :: ' + x)); };

function declared(text, name) {
  const patterns = [
    new RegExp('\\b(?:const|let|var)\\s+' + name + '\\b'),
    new RegExp('\\bfunction\\s+' + name + '\\s*\\('),
    new RegExp('\\bclass\\s+' + name + '\\b'),
  ];
  return patterns.some(function (p) { return p.test(text); });
}

TARGETS.forEach(function (t) {
  const full = path.join(root, t.file);
  const text = fs.readFileSync(full, 'utf8');
  const base = t.file.split('/').pop();
  t.names.forEach(function (name) {
    const used = new RegExp('\\b' + name + '\\b').test(text);
    if (!used) {
      check(base + ' · ' + name + ' ไม่ถูกใช้ (ข้าม)', true);
      return;
    }
    check(base + ' · ' + name + ' ถูกประกาศก่อนใช้', declared(text, name));
  });
});

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
