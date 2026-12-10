// Local harness for S2 (v9.7.27): loads PORTFOLIO_DB_Code_V9.7.27.gs with no Google services
// and runs the 7 sizing tests of POLICY/VERDICT_SIZING_2026-12-09.md §8.
const fs = require('fs');
const path = process.argv[2] ||
  'D:\\#DEV_BOT\\DSH\\9AU-PORTFOLIO\\CODE-GS\\PORTFOLIO_DB\\PORTFOLIO_DB_Code_V9.7.27.gs';

let code = fs.readFileSync(path, 'utf8');
code += '\n;globalThis.__S = { sizePlan_, dtBaseResolve_, sizeTechDelta_, SIZE_CFG_ };\n';

new Function(code)();
const S = globalThis.__S;

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('PASS  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + extra : '')); }
}

// ── ค่าคงที่จากไม้ T01-002 ──────────────────────────────────
const BASE = 37330, NW = 231099, FX = 33.81;
const plan = function(v, px, st, tier, opts) {
  return S.sizePlan_(v, px, st, tier, BASE, Object.assign({ fx: FX, netWorthTHB: NW }, opts || {}));
};

// ── T1: HS-P1 + RR 3 + vol 2x ที่ Tier B → ขึ้นเป็น A ──────
const t1 = plan('P1', 100, 1.5, 'B', { tech: { rr: 3, volRatio: 2 } });
check('T1 tier B → A', t1.tier === 'A', t1.tier);
check('T1 flag TIER_UP', t1.flags.indexOf('TIER_UP') > -1);
check('T1 เพดาน A = 13,065', t1.tierCap === 13065, t1.tierCap);

// ── T2: HS-P1 + vol 0.8x → ลงเป็น B ────────────────────────
const t2 = plan('P1', 100, 1.5, 'A', { tech: { rr: 3, volRatio: 0.8 } });
check('T2 tier A → B', t2.tier === 'B', t2.tier);
check('T2 flag TIER_DOWN', t2.flags.indexOf('TIER_DOWN') > -1);
check('T2 เพดาน B = 7,466', t2.tierCap === 7466, t2.tierCap);

// ── T3: HS-P3 → BLOCKED ────────────────────────────────────
const t3 = plan('P3', 21.2, 1.5, '');
check('T3 status BLOCKED', t3.status === 'BLOCKED', t3.status);
check('T3 ไม่มีหุ้น', t3.shares === 0 && t3.value === 0);

// ── T4: DELTA 183 · Tier A → WARN_LOT · 1 lot = 18,300 · risk 275 ──
const t4 = plan('P1', 183, 1.5, 'A');
check('T4 status WARN_LOT', t4.status === 'WARN_LOT', t4.status);
check('T4 shares = 100', t4.shares === 100, t4.shares);
check('T4 value = 18,300', t4.value === 18300, t4.value);
check('T4 risk = 275', t4.risk === 275, t4.risk);
check('T4 flag LOT_EXEMPT', t4.flags.indexOf('LOT_EXEMPT') > -1);

// ── T5 (แก้ 2026-12-10: เพดาน 3 ไม้) — เสนอไม้ที่ 3 จึงเตือน ──
const t5a = plan('P1', 21.2, 1.5, 'A', { openPlans: [{ tier: 'A', valueTHB: 13065 }] });
check('T5 มี 1 ไม้ → ยังไม่เตือนโควตา', t5a.status !== 'WARN_COUNT', t5a.status);
const t5 = plan('P1', 21.2, 1.5, 'A', { openPlans: [{ tier: 'A', valueTHB: 13065 }, { tier: 'B', valueTHB: 7466 }] });
check('T5 ไม้ที่ 3 → WARN_COUNT', t5.status === 'WARN_COUNT', t5.status);
check('T5 slotsAfter = 3', t5.slotsAfter === 3, t5.slotsAfter);

// ── T6: US BUY แต่ sell_usd = 0 → BLOCKED ──────────────────
const t6 = plan('P1', 135.13, 4, 'A', { market: 'US', walletUsd: 0 });
check('T6 status BLOCKED', t6.status === 'BLOCKED', t6.status);
check('T6 เหตุผลถึงกระเป๋า', /sell_usd/.test(t6.reason), t6.reason);

// ── T7: ฐานเปลี่ยนระหว่างวัน → ใช้ค่าเดิมจนจบวัน ─────────
const fakeStore = (function() {
  const m = {};
  return { get: function(k) { return m[k]; }, set: function(k, v) { m[k] = v; }, dump: function() { return m; } };
})();
let live = 37330;
const d1 = S.dtBaseResolve_(fakeStore, '2026-12-09', function() { return live; });
live = 41000;
const d2 = S.dtBaseResolve_(fakeStore, '2026-12-09', function() { return live; });
const d3 = S.dtBaseResolve_(fakeStore, '2026-12-10', function() { return live; });
check('T7 ครั้งแรกใช้ค่าจริง', d1.base === 37330 && d1.frozen === false, d1.base);
check('T7 ครั้งที่สองยังได้ 37,330', d2.base === 37330 && d2.frozen === true, d2.base);
check('T7 วันใหม่คำนวณใหม่', d3.base === 41000 && d3.frozen === false, d3.base);

// ── เคสอ้างอิงจาก POLICY §7 (ตรวจสูตรกับตารางเดิม) ────────
const bdms = plan('P1', 21.2, 1.5, 'A');
check('BDMS 6 lots = 12,720', bdms.shares === 600 && bdms.value === 12720, bdms.shares + '/' + bdms.value);
check('BDMS risk 191', bdms.risk === 191, bdms.risk);
const tisco = plan('P1', 127.5, 1.5, 'A');
check('TISCO 1 lot = 12,750', tisco.shares === 100 && tisco.value === 12750, tisco.shares + '/' + tisco.value);
check('TISCO risk 191 (POLICY §7 เขียน 128 — ต้องแก้เอกสาร)', tisco.risk === 191, tisco.risk);

// ── เพดานอื่น ๆ ────────────────────────────────────────────
const spcx = plan('P1', 135.13, 4, 'A', { market: 'US', walletUsd: 700 });
check('SPCX value ≤ 10% netWorth', spcx.value <= 23109.9 + 1, spcx.value);
check('SPCX เศษหุ้นได้', spcx.shares > 0 && spcx.shares % 1 !== 0, spcx.shares);
const lot2 = plan('P1', 183, 1.5, 'A', { lotUsedToday: true });
check('ข้อยกเว้น lot ใช้ครั้งที่สองไม่ได้', lot2.status === 'BLOCKED', lot2.status);
const wTier = plan('P2', 21.2, 1.5, '');
check('P2 ยังไม่ยืนยัน = W → BLOCKED', wTier.status === 'BLOCKED', wTier.status);
const expose = plan('P1', 21.2, 1.5, 'A', { exposureUsedTHB: 20000 });
check('exposure เกิน 70% → WARN_EXPOSURE', expose.status === 'WARN_EXPOSURE', expose.status);

console.log('\n' + pass + ' passed · ' + fail + ' failed');
process.exit(fail ? 1 : 0);
