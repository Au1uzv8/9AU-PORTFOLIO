/* MyAssets_HolyShit.js — extracted from MyAssets_HolyShit.html */
/* ===================== WEB APP URL (ผูกกับชีต Lower-Price Re-entry & Loss Harvesting Calculator) ===================== */
const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbw_P74pybIzkQ0SSa0RuO8lFgjbgDh5KSerIoL9NcNR1IVAOJ0Jyz3Vb4-khVlsEfNN/exec";

/* ===================== AUTH — ใช้ token ชุดเดียวกับ Dashboard (72 ชม.) ===================== */
/* ใช้ key ชุดเดียวกับ Dashboard เพื่อแชร์ session เดียวกัน */
const LS_TOK = 'portfolio_token';
const LS_EXP = '9au_sess_expiry';
const HS_TTL_DEFAULT = 72 * 3600;         // วินาที (3 วัน) — ใช้เมื่อ BE ไม่ส่ง expiresIn

let currentToken = localStorage.getItem(LS_TOK) || '';

function hsSetToken(token, expiresInSec) {
  currentToken = token || '';
  if (token) {
    localStorage.setItem(LS_TOK, token);
    localStorage.setItem(LS_EXP, String(Date.now() + (Number(expiresInSec) || HS_TTL_DEFAULT) * 1000));
  } else {
    localStorage.removeItem(LS_TOK);
    localStorage.removeItem(LS_EXP);
  }
}

function hsShowAuth(msg) {
  const ov  = document.getElementById('hsAuthOverlay');
  if (!ov) return;
  ov.style.display = 'flex';
  const err = document.getElementById('hsPinError');
  const inp = document.getElementById('hsPinInput');
  if (err) err.textContent = msg || '';
  if (inp) { inp.value = ''; setTimeout(function () { inp.focus(); }, 60); }
}

function hsHideAuth() {
  const ov = document.getElementById('hsAuthOverlay');
  if (ov) ov.style.display = 'none';
}

/* ตรวจ session: ยังไม่หมดอายุ → ผ่าน, หมดอายุแต่ยังอยู่ใน grace → ต่ออายุ, ไม่ได้ → ให้ใส่ PIN */
async function hsAuth() {
  const tok = localStorage.getItem(LS_TOK) || '';
  const exp = Number(localStorage.getItem(LS_EXP) || 0);

  if (tok && Date.now() < exp) { currentToken = tok; return true; }

  if (tok) {
    currentToken = tok;
    try {
      const res = await fetchJsonp(WEB_APP_URL + '?action=renewToken');
      const d   = hsUnwrap(res);
      if (res && res.ok && d && d.token) { hsSetToken(d.token, d.expiresIn); return true; }
    } catch (e) { /* ต่ออายุไม่ได้ → ให้ใส่ PIN */ }
  }
  return false;
}

async function hsSubmitPin() {
  const inp = document.getElementById('hsPinInput');
  const err = document.getElementById('hsPinError');
  const btn = document.getElementById('hsPinSubmit');
  const pin = (inp ? inp.value : '').trim();

  if (!/^\d{6}$/.test(pin)) { if (err) err.textContent = 'กรุณากรอกตัวเลข 6 หลัก'; return; }

  if (btn) { btn.disabled = true; btn.textContent = 'กำลังตรวจสอบ...'; }
  if (err) err.textContent = '';

  try {
    const res = await fetchJsonp(WEB_APP_URL + '?action=login&payload=' + encodeURIComponent(JSON.stringify({ pin: pin })));
    const d   = hsUnwrap(res);
    if (res && res.ok && d && d.token) {
      hsSetToken(d.token, d.expiresIn);
      hsHideAuth();
      loadData();
    } else {
      if (err) err.textContent = (res && res.error) || (d && d.error) || 'รหัสไม่ถูกต้อง';
      if (inp) inp.value = '';
      if (inp) inp.focus();
    }
  } catch (e) {
    if (err) err.textContent = 'เชื่อมต่อไม่สำเร็จ: ' + e.message;
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = 'เข้าสู่ระบบ'; }
  }
}

/* PORTFOLIO_DB ตอบเป็น { ok, data: {...} } — รองรับทั้งมีและไม่มี data ครอบ */
function hsUnwrap(res) {
  return (res && res.data) ? res.data : res;
}

function hsIsAuthError(res) {
  const msg = String((res && res.error) || '');
  return /เข้าสู่ระบบ|หมดอายุ|บัตรผ่าน/.test(msg);
}

const SIGNAL_META = {
  BUY_CONFIRMED:      { label: 'BUY: Confirmed (5/5)',          priority: 'P1', emoji: '🟢', side: 'BUY'   },
  BUY_PENDING:        { label: 'BUY: Pending (4/5)',            priority: 'P1', emoji: '🟡', side: 'BUY'   },
  SETUP_A_V2:         { label: 'WATCH: Setup A (RSI Rebound)',  priority: 'P2', emoji: '🔵', side: 'WATCH' },
  OVERSOLD_WATCH:     { label: 'WATCH: Oversold (>EMA200)',     priority: 'P2', emoji: '🔵', side: 'WATCH' },
  REVERSAL_WATCH:     { label: 'WATCH: Reversal',               priority: 'P2', emoji: '🟣', side: 'WATCH' },
  OVERBOUGHT_TRAIL:   { label: 'RISK: Overbought (>=70)',       priority: 'P3', emoji: '🟠', side: 'RISK'  },
  MOMENTUM_FADING:    { label: 'RISK: Momentum Fading',         priority: 'P3', emoji: '⚪', side: 'RISK'  },
  OVERSOLD_DOWNTREND: { label: 'RISK: Oversold in Downtrend',   priority: 'P3', emoji: '🔴', side: 'RISK'  },
  SELL_SIGNAL:        { label: 'SELL: Death Cross',             priority: 'P3', emoji: '🔴', side: 'SELL'  },
  NORMAL:             { label: 'Normal (Hold)',                 priority: '',   emoji: '',   side: 'NONE'  },
  NO_DATA:            { label: 'N/A (ไม่มีข้อมูล)',             priority: '',   emoji: '',   side: 'NONE'  }
};

/* v9.7.59 (N3) — ค่าคงที่ HS ชุดเดียวกับ BE · tools/test_hs_parity.js กันเพี้ยน
   ใช้เฉพาะทางถอย เมื่อ payload จาก action=hsSummary ไม่มี verdict ติดมา */
const HS_RULE = {
  minMoat: 4,
  rsiMax: 45,
  ddMax: -5,
  momentum: true,
  rsiDip: 35,
  ddConfirmed: -10
};

let PORTFOLIO = [];
let SELECTED_TICKER = "";
let ACTIVE_FILTERS = { priority: 'all', market: 'all' };
let DIALOG_MARKET = "TH";
let AUTO_QUEUE = [];
let CHART_MAIN = null;

/* ===================== PORTFOLIO SNAPSHOT FALLBACK ===================== */
function getFallbackPortfolio() {
  return [
    { market: "TH", ticker: "BKK:RCL",   group: "Core",      shares: 100,   avgCost: 47.34, price: 40.00, moat: 5, rsi: 33.47, ema20: 41.20, ema50: 43.50, ema200: 38.80, macd: -0.85, macdSignal: -0.60, macdHist: -0.25, atr: 1.45, bbState: "Lower Band", closes: [46.5,42.5,40.5,38.5,39.25,39.0,40.0] },
    { market: "TH", ticker: "BKK:BDMS",  group: "Core",      shares: 800,   avgCost: 19.18, price: 19.90, moat: 5, rsi: 54.34, ema20: 19.85, ema50: 19.60, ema200: 19.20, macd: 0.12, macdSignal: 0.08, macdHist: 0.04, atr: 0.35, bbState: "Upper Half", closes: [20.1,19.9,20.1,20.0,20.1,19.8,19.9] },
    { market: "TH", ticker: "BKK:TISCO", group: "Dividend",  shares: 100,   avgCost: 125.00,price: 125.50,moat: 5, rsi: 52.86, ema20: 125.1, ema50: 124.2, ema200: 120.5, macd: 0.45, macdSignal: 0.30, macdHist: 0.15, atr: 1.80, bbState: "In Band", closes: [125.5,123.5,125,125,125,125,125.5] },
    { market: "TH", ticker: "BKK:IVL",   group: "Satellite", shares: 100,   avgCost: 22.00, price: 22.70, moat: 3, rsi: 30.16, ema20: 23.10, ema50: 24.40, ema200: 25.10, macd: -0.55, macdSignal: -0.40, macdHist: -0.15, atr: 0.72, bbState: "Lower Band", closes: [23.3,22.6,22.3,22.5,22.7,22.4,22.7] },
    { market: "TH", ticker: "BKK:DELTA", group: "Satellite", shares: 21,    avgCost: 194.00,price: 190.00,moat: 4, rsi: 31.78, ema20: 192.5, ema50: 205.0, ema200: 218.0, macd: -4.20, macdSignal: -3.10, macdHist: -1.10, atr: 7.50, bbState: "Lower Band", closes: [187,177,182,193,194.5,190,190] },
    { market: "TH", ticker: "BKK:SVT",   group: "Satellite", shares: 1000,  avgCost: 1.45,  price: 1.48,  moat: 3, rsi: 48.20, ema20: 1.47,  ema50: 1.50,  ema200: 1.56,  macd: -0.01, macdSignal: -0.01, macdHist: 0.00, atr: 0.05, bbState: "In Band", closes: [1.55,1.52,1.49,1.46,1.45,1.47,1.48] },
    { market: "US", ticker: "SPGP",      group: "Core",      shares: 5.583, avgCost: 125.22,price: 126.35,moat: 5, rsi: 57.19, ema20: 126.1, ema50: 124.8, ema200: 120.2, macd: 0.65, macdSignal: 0.50, macdHist: 0.15, atr: 1.40, bbState: "In Band", closes: [128.32,125.65,125.11,127.36,127.26,127.86,126.35] },
    { market: "US", ticker: "SCHD",      group: "Core",      shares: 17.475,avgCost: 34.52, price: 35.93, moat: 5, rsi: 62.27, ema20: 35.60, ema50: 34.90, ema200: 33.10, macd: 0.32, macdSignal: 0.25, macdHist: 0.07, atr: 0.42, bbState: "Upper Half", closes: [36.21,35.42,35.17,35.65,35.83,36.02,35.93] },
    { market: "US", ticker: "BRK.B",     group: "Core",      shares: 0.921, avgCost: 537.02,price: 589.83,moat: 5, rsi: 79.98, ema20: 580.2, ema50: 562.4, ema200: 525.0, macd: 6.40, macdSignal: 5.10, macdHist: 1.30, atr: 6.80, bbState: "Break Upper", closes: [579.09,572.33,570.89,575.25,583.34,588.24,589.83] },
    { market: "US", ticker: "QQQI",      group: "Dividend",  shares: 13.680,avgCost: 53.71, price: 51.64, moat: 4, rsi: 44.54, ema20: 51.80, ema50: 52.60, ema200: 53.10, macd: -0.38, macdSignal: -0.25, macdHist: -0.13, atr: 0.65, bbState: "Lower Half", closes: [51.82,48.88,49.48,51.02,50.78,51.77,51.64] },
    { market: "US", ticker: "JEPI",      group: "Dividend",  shares: 13.144,avgCost: 56.97, price: 58.04, moat: 4, rsi: 57.64, ema20: 57.70, ema50: 57.10, ema200: 56.20, macd: 0.28, macdSignal: 0.21, macdHist: 0.07, atr: 0.48, bbState: "In Band", closes: [58.29,56.39,56.43,57.59,57.66,58.21,58.04] },
    { market: "US", ticker: "TSLA",      group: "Satellite", shares: 1.787, avgCost: 363.67,price: 397.45,moat: 4, rsi: 56.52, ema20: 385.0, ema50: 372.0, ema200: 345.0, macd: 5.20, macdSignal: 4.10, macdHist: 1.10, atr: 12.5, bbState: "In Band", closes: [385.19,343.69,358.22,378.05,379.78,390.84,397.45] },
    { market: "US", ticker: "SPCX",      group: "Satellite", shares: 9.915, avgCost: 137.45,price: 127.79,moat: 5, rsi: 34.39, ema20: 134.5, ema50: 139.2, ema200: 142.0, macd: -1.85, macdSignal: -1.20, macdHist: -0.65, atr: 3.10, bbState: "Lower Band", closes: [135.92,123.62,134.27,142.07,143.09,139.75,127.79] },
    { market: "US", ticker: "IREN",      group: "Satellite", shares: 5.109, avgCost: 17.50, price: 19.48, moat: 3, rsi: 34.56, ema20: 20.10, ema50: 21.50, ema200: 24.00, macd: -0.62, macdSignal: -0.45, macdHist: -0.17, atr: 1.15, bbState: "Lower Band", closes: [21.71,18.03,21.64,21.41,19.73,20.84,19.48] },
    { market: "US", ticker: "RKLB",      group: "Satellite", shares: 3.978, avgCost: 64.50, price: 64.07, moat: 4, rsi: 56.29, ema20: 61.50, ema50: 58.20, ema200: 52.00, macd: 1.90, macdSignal: 1.40, macdHist: 0.50, atr: 3.40, bbState: "In Band", closes: [52.37,45.99,53.07,58.86,62.71,66.15,64.07] }
  ];
}

/* ===================== SIGNAL & RE-ENTRY EVALUATION ENGINE ===================== */
function evaluateItem(raw) {
  const price = Number(raw.price || 0);
  const avgCost = Number(raw.avgCost || 0);
  const shares = Number(raw.shares || 0);
  const moat = Number(raw.moat || 0);
  const rsi = raw.rsi != null ? Number(raw.rsi) : null;
  const ema20 = raw.ema20 != null ? Number(raw.ema20) : null;
  const ema50 = raw.ema50 != null ? Number(raw.ema50) : null;
  const ema200 = raw.ema200 != null ? Number(raw.ema200) : null;
  const macd = raw.macd != null ? Number(raw.macd) : null;
  const macdSignal = raw.macdSignal != null ? Number(raw.macdSignal) : null;
  const macdHist = raw.macdHist != null ? Number(raw.macdHist) : null;
  const atr = raw.atr != null ? Number(raw.atr) : (price * 0.025);

  const ddPct = avgCost > 0 ? ((price - avgCost) / avgCost) * 100 : 0;

  /* v9.7.59 (N3) — ใช้ผลตัดสินจาก BE ก่อน · ถ้าไม่มีจึงคำนวณด้วยค่าคงที่ชุดเดียวกับ BE */
  const beVerdict = String(raw.verdict || "").toUpperCase();
  const beSignal  = String(raw.signal || "").toUpperCase();
  const rsiPrev   = raw.rsiPrev != null ? Number(raw.rsiPrev) : null;
  const rule      = HS_RULE;

  const okMoat  = moat >= rule.minMoat;
  const okRsi   = rsi != null && rsi > 0 && rsi <= rule.rsiMax;
  const okTrend = ema50 != null && price > 0 && price < ema50;
  const okMacd  = macd != null && macdSignal != null && macd < macdSignal;
  const okMom   = !rule.momentum || (rsi != null && rsiPrev != null && rsi > rsiPrev);
  const okDd    = ddPct <= rule.ddMax;

  const beSignalKey = function () {
    if (beSignal.indexOf("OVERBOUGHT") > -1) return "OVERBOUGHT_TRAIL";
    if (beSignal.indexOf("DOWNTREND") > -1) return "OVERSOLD_DOWNTREND";
    if (beSignal.indexOf("SELL") > -1) return "SELL_SIGNAL";
    if (beSignal.indexOf("MOMENTUM") > -1) return "MOMENTUM_FADING";
    return "NORMAL";
  };

  /* v9.7.59 — คงตัวแปรชุดเดิมไว้เพื่อแสดงผล Setup A ในหน้าจอ
     ไม่ใช้ตัดสินสัญญาณแล้ว (สัญญาณมาจาก verdict ของ BE) */
  const isBelowEma50  = ema50 != null && price < ema50;
  const isRsiDip      = rsi != null && rsi <= 35;
  const isMacdBearish = macd != null && macdSignal != null && macd < macdSignal;
  const setupAReentry = isBelowEma50 && isRsiDip && isMacdBearish;

  let sigKey = raw.signalKey || "NORMAL";
  if (!raw.signalKey) {
    if (price === 0) sigKey = "NO_DATA";
    else if (beVerdict === "P1") sigKey = "BUY_CONFIRMED";
    else if (beVerdict === "P2") sigKey = "BUY_PENDING";
    else if (beVerdict === "P3") sigKey = beSignalKey();
    else if (okMoat && okRsi && okTrend && okMacd && okMom && okDd) sigKey = "BUY_CONFIRMED";
    else if (okMoat && okRsi && okTrend) sigKey = "BUY_PENDING";
    else if (rsi != null && rsi >= 70) sigKey = "OVERBOUGHT_TRAIL";
    else if (ema200 != null && price > 0 && price <= ema200 && rsi != null && rsi > 0 && rsi <= rule.rsiDip) sigKey = "OVERSOLD_DOWNTREND";
    else if (ema50 != null && ema200 != null && ema50 < ema200 && price < ema50) sigKey = "SELL_SIGNAL";
    else if (macdHist != null && macdHist < 0 && rsi != null && rsi < 45) sigKey = "MOMENTUM_FADING";
  }

  const meta = SIGNAL_META[sigKey] || SIGNAL_META.NORMAL;
  const feeRate = 0.001605;

  const simSellPrice = price > 0 ? price : avgCost * 0.90;
  const simBuybackPrice = Number((simSellPrice * 0.90).toFixed(raw.market === "TH" ? 2 : 4));
  const netCashAfterSell = shares * simSellPrice * (1 - feeRate);
  const rawNewShares = simBuybackPrice > 0 ? netCashAfterSell / (simBuybackPrice * (1 + feeRate)) : 0;
  const newShares = raw.market === "TH" ? Math.floor(rawNewShares) : Number(rawNewShares.toFixed(4));
  const extraShares = newShares - shares;
  const originalCostTotal = shares * avgCost;
  const newBreakeven = newShares > 0 ? originalCostTotal / newShares : 0;

  const stopLoss = Math.max(0.01, price - 1.5 * atr);
  const target2R = price + 3.0 * atr;

  const prioWeight = meta.priority === 'P1' ? 1 : (meta.priority === 'P2' ? 2 : (meta.priority === 'P3' ? 3 : 4));
  const isMoat5 = moat === 5;
  const isActionableP1P3 = ['P1', 'P2', 'P3'].includes(meta.priority);

  return {
    ...raw,
    price, avgCost, shares, moat, rsi, ema20, ema50, ema200,
    macd, macdSignal, macdHist, atr, ddPct,
    setupAReentry, sigKey, meta, prioWeight, isMoat5, isActionableP1P3,
    simSellPrice, simBuybackPrice, newShares, extraShares, newBreakeven,
    stopLoss, target2R
  };
}

/* ===================== JSONP / API LOADER ===================== */
function fetchJsonp(url) {
  return new Promise((resolve, reject) => {
    const cb = "reentry_cb_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
    const script = document.createElement("script");
    // Apps Script ใช้เวลาประมวลผลราว 20–30 วินาที (คำนวณแท่งเทียน 2 ปี) จึงต้องรอนานกว่านั้น
    const timer = setTimeout(() => {
      clearTimeout(timer);
      // คง callback ไว้เป็น no-op เพื่อไม่ให้ response ที่มาช้าโยน ReferenceError
      window[cb] = function () {};
      if (script.parentNode) script.parentNode.removeChild(script);
      reject(new Error("Timeout"));
    }, 45000);
    function cleanup() {
      clearTimeout(timer);
      try { delete window[cb]; } catch (e) {}
      if (script.parentNode) script.parentNode.removeChild(script);
    }
    window[cb] = data => { cleanup(); resolve(data); };
    script.src = url + (url.includes("?") ? "&" : "?") + "callback=" + cb +
                 "&token=" + encodeURIComponent(currentToken);
    script.onerror = () => { cleanup(); reject(new Error("Script error")); };
    document.body.appendChild(script);
  });
}

async function loadData() {
  const dot = document.getElementById("dot");
  const srcText = document.getElementById("srcText");
  dot.className = "dot";
  srcText.textContent = "กำลังดึงข้อมูลพอร์ต TH, US และคะแนน MOAT... (ใช้เวลาราว 20–30 วินาที)";

  let rawItems = null;
  if (WEB_APP_URL && !WEB_APP_URL.includes("YOUR_NEW_WEB_APP_URL")) {
    try {
      const res = await fetchJsonp(`${WEB_APP_URL}?action=hsSummary`);
      if (hsIsAuthError(res)) { hsSetToken(''); hsShowAuth(); return; }
      const r = hsUnwrap(res);
      if (r && r.ok && Array.isArray(r.items) && r.items.length > 0) {
        rawItems = r.items;
        dot.className = "dot ok";
        srcText.textContent = "เชื่อมต่อสดกับ PORTFOLIO_DB (แท็บ HOLYSHIT)";
      }
    } catch (e) {
      console.warn("Web App fallback:", e);
    }
  }

  if (!rawItems) {
    rawItems = getFallbackPortfolio();
    dot.className = "dot local";
    srcText.textContent = "โหมดจำลองข้อมูลพอร์ต TH & US (เชื่อมต่อ Web App ไม่สำเร็จ)";
  }

  PORTFOLIO = rawItems.map(evaluateItem).sort((a, b) => {
    if (b.moat !== a.moat) return b.moat - a.moat;
    if (a.prioWeight !== b.prioWeight) return a.prioWeight - b.prioWeight;
    return a.ddPct - b.ddPct;
  });

  document.getElementById("count").textContent = `อัปเดตล่าสุด: ${new Date().toLocaleString("th-TH")}`;
  renderDashboard();
}

/* ===================== RENDER DASHBOARD & BANNER ===================== */
function renderDashboard() {
  const total = PORTFOLIO.length;
  const thCount = PORTFOLIO.filter(x => x.market === "TH").length;
  const usCount = PORTFOLIO.filter(x => x.market === "US").length;
  const moat5Actionable = PORTFOLIO.filter(x => x.isMoat5 && x.isActionableP1P3);
  const p1p2 = PORTFOLIO.filter(x => x.meta.priority === "P1" || x.meta.priority === "P2");
  const p3 = PORTFOLIO.filter(x => x.meta.priority === "P3");

  document.getElementById("kpi-total").textContent = total;
  document.getElementById("kpi-total-sub").textContent = `หุ้นไทย ${thCount} ตัว • หุ้นสหรัฐ ${usCount} ตัว`;
  document.getElementById("kpi-moat5").textContent = moat5Actionable.length;
  document.getElementById("kpi-p1p2").textContent = p1p2.length;
  document.getElementById("kpi-p3").textContent = p3.length;

  AUTO_QUEUE = PORTFOLIO.filter(x => x.isActionableP1P3);

  const banner = document.getElementById("alert-banner");
  const bannerTickers = document.getElementById("banner-tickers");
  if (AUTO_QUEUE.length > 0) {
    banner.classList.add("active");
    bannerTickers.innerHTML = "";
    AUTO_QUEUE.forEach(item => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "banner-ticker-btn";
      btn.textContent = `${item.meta.emoji} ${item.ticker} [MOAT ${item.moat}/5 • ${item.meta.priority}]`;
      btn.onclick = () => openDecisionDialog(item.ticker);
      bannerTickers.appendChild(btn);
    });
  } else {
    banner.classList.remove("active");
  }

  renderTable();
}

function fmtCcy(val, market) {
  if (val == null || isNaN(val)) return "-";
  return (market === "TH" ? "฿" : "$") + Number(val).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function renderTable() {
  const tbody = document.getElementById("holdings-tbody");
  const q = document.getElementById("q").value.toLowerCase().trim();

  const filtered = PORTFOLIO.filter(item => {
    const matchQ = !q ||
      item.ticker.toLowerCase().includes(q) ||
      item.market.toLowerCase().includes(q) ||
      item.meta.label.toLowerCase().includes(q) ||
      item.meta.priority.toLowerCase().includes(q) ||
      (`moat ${item.moat}/5`).includes(q);

    let matchPrio = true;
    if (ACTIVE_FILTERS.priority === "moat5") matchPrio = item.isMoat5;
    else if (ACTIVE_FILTERS.priority !== "all") matchPrio = item.meta.priority === ACTIVE_FILTERS.priority;

    const matchMkt = ACTIVE_FILTERS.market === "all" || item.market === ACTIVE_FILTERS.market;
    return matchQ && matchPrio && matchMkt;
  });

  document.getElementById("table-total-count").textContent = `${filtered.length} รายการ`;

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="hs-empty-cell-sm">ไม่พบรายการที่ตรงกับเงื่อนไข</td></tr>`;
    return;
  }

  tbody.innerHTML = "";
  filtered.forEach((item, idx) => {
    const tr = document.createElement("tr");
    if (SELECTED_TICKER === item.ticker) tr.classList.add("selected");

    const moatCls = item.moat === 5 ? "moat5" : (item.moat >= 3 ? "moat-mid" : "moat-low");
    const prioCls = item.meta.priority ? item.meta.priority.toLowerCase() : "none";

    tr.innerHTML = `
      <td class="hs-dim">${idx + 1}</td>
      <td>
        <div class="hs-name-row">
          ${item.ticker}
          <span class="chip ${item.market === 'TH' ? 'th' : 'us'}">${item.market}</span>
        </div>
        <div class="hs-muted11">ถือ ${item.shares.toLocaleString("en-US", { maximumFractionDigits: 4 })} หุ้น</div>
      </td>
      <td class="hs-ta-c">
        <span class="chip ${moatCls}">${item.moat}/5</span>
      </td>
      <td class="hs-ta-r">
        <div class="hs-val-strong">${fmtCcy(item.price, item.market)}</div>
        <div class="hs-muted11 ${item.ddPct < 0 ? 'hs-magenta' : 'hs-mint'}">ทุน ${fmtCcy(item.avgCost, item.market)} (${item.ddPct >= 0 ? '+' : ''}${item.ddPct.toFixed(1)}%)</div>
      </td>
      <td class="hs-ta-c">
        <span class="chip ${prioCls}">${item.meta.emoji} ${item.meta.priority ? '['+item.meta.priority+'] ' : ''}${item.meta.label}</span>
      </td>
      <td class="hs-ta-r">
        <div class="hs-rsi ${item.rsi <= 35 ? 'hs-rsi-low' : 'hs-rsi-mid'}">RSI: ${item.rsi != null ? item.rsi.toFixed(1) : '-'}</div>
        <div class="hs-muted2-11">EMA200: ${item.ema200 != null ? item.ema200.toFixed(2) : '-'}</div>
      </td>
      <td class="hs-ta-r">
        <div class="hs-accent-bold">ช้อน: ${fmtCcy(item.simBuybackPrice, item.market)}</div>
        <div class="hs-mint11">คุ้มทุน: ${fmtCcy(item.newBreakeven, item.market)} (+${item.extraShares.toFixed(item.market==='TH'?0:2)} หุ้น)</div>
      </td>
      <td class="hs-ta-c">
        <button type="button" class="btn btn-ghost hs-btn-xs" onclick="event.stopPropagation();openDecisionDialog('${item.ticker}')">
          <i class="fa-solid fa-sliders"></i> จำลอง
        </button>
      </td>
    `;
    tr.onclick = () => selectTicker(item.ticker);
    tbody.appendChild(tr);
  });

  if (!SELECTED_TICKER && filtered.length > 0) {
    selectTicker(filtered[0].ticker);
  }
}

function selectTicker(ticker) {
  SELECTED_TICKER = ticker;
  const item = PORTFOLIO.find(x => x.ticker === ticker);
  if (!item) return;

  document.querySelectorAll("#holdings-tbody tr").forEach(r => r.classList.remove("selected"));
  renderTable();

  document.getElementById("chart-symbol").textContent = item.ticker;
  const mb = document.getElementById("chart-moat-badge");
  mb.textContent = `MOAT ${item.moat}/5`;
  mb.className = `chip ${item.moat === 5 ? 'moat5' : 'moat-mid'}`;

  document.getElementById("chart-subtitle").textContent = `ตลาด ${item.market} • กลุ่ม ${item.group} • ถือครอง ${item.shares} หุ้น`;
  document.getElementById("chart-current-price").textContent = fmtCcy(item.price, item.market);
  document.getElementById("chart-current-signal").innerHTML = `<span class="chip ${item.meta.priority ? item.meta.priority.toLowerCase() : 'none'}">${item.meta.emoji} ${item.meta.label}</span>`;

  document.getElementById("tactical-cost").textContent = fmtCcy(item.avgCost, item.market);
  document.getElementById("tactical-shares").textContent = `คงเหลือ: ${item.shares} หุ้น`;
  document.getElementById("tactical-sl").textContent = fmtCcy(item.stopLoss, item.market);
  document.getElementById("tactical-atr").textContent = `ATR(14): ${fmtCcy(item.atr, item.market)}`;
  document.getElementById("tactical-tp").textContent = fmtCcy(item.target2R, item.market);
  document.getElementById("tactical-breakeven").textContent = `คุ้มทุนใหม่: ${fmtCcy(item.newBreakeven, item.market)}`;

  document.getElementById("ind-emas").textContent = `${item.ema20?.toFixed(2)||'-'} / ${item.ema50?.toFixed(2)||'-'} / ${item.ema200?.toFixed(2)||'-'}`;
  document.getElementById("ind-dd").textContent = `${item.ddPct >= 0 ? '+' : ''}${item.ddPct.toFixed(2)}%`;
  document.getElementById("ind-dd").style.color = item.ddPct < 0 ? "var(--magenta)" : "var(--mint)";
  document.getElementById("ind-rsi").textContent = item.rsi != null ? item.rsi.toFixed(2) : "-";
  document.getElementById("ind-macd").textContent = item.macd != null ? `${item.macd.toFixed(2)} / ${item.macdSignal.toFixed(2)}` : "-";
  document.getElementById("ind-bb").textContent = item.bbState || "-";
  document.getElementById("ind-setup").textContent = item.setupAReentry ? "เข้าเกณฑ์ Setup A" : "ยังไม่ครบเงื่อนไข";
  document.getElementById("ind-setup").style.color = item.setupAReentry ? "var(--mint)" : "var(--muted-2)";

  renderMiniChart(item);
}

function renderMiniChart(item) {
  const container = document.getElementById("chart-div");
  container.innerHTML = "";
  if (CHART_MAIN) { try { CHART_MAIN.remove(); } catch (e) {} CHART_MAIN = null; }
  if (typeof LightweightCharts === "undefined") return;

  CHART_MAIN = LightweightCharts.createChart(container, {
    height: 340,
    layout: { background: { type: 'solid', color: '#0f1623' }, textColor: '#94a3b8' },
    grid: { vertLines: { color: 'rgba(148, 163, 184, 0.06)' }, horzLines: { color: 'rgba(148, 163, 184, 0.06)' } },
    rightPriceScale: { borderColor: 'rgba(148, 163, 184, 0.14)' },
    timeScale: { borderColor: 'rgba(148, 163, 184, 0.14)' }
  });

  const line = CHART_MAIN.addLineSeries({ color: '#38bdf8', lineWidth: 2.2 });
  const closes = item.closes && item.closes.length ? item.closes : [item.price];
  const pts = closes.map((v, i) => {
    const d = new Date(); d.setDate(d.getDate() - (closes.length - 1 - i));
    return { time: d.toISOString().split("T")[0], value: v };
  });
  line.setData(pts);

  line.createPriceLine({ price: item.avgCost, color: '#f59e0b', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: 'ทุนเดิม' });
  line.createPriceLine({ price: item.simBuybackPrice, color: '#a78bfa', lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: 'เป้าช้อนคืน' });
  line.createPriceLine({ price: item.newBreakeven, color: '#10b981', lineWidth: 1, lineStyle: 1, axisLabelVisible: true, title: 'คุ้มทุนใหม่' });
  CHART_MAIN.timeScale().fitContent();
}

/* ===================== DECISION DIALOG BOX (2 TABS: THB & USD) ===================== */
function openDecisionDialog(ticker) {
  const target = PORTFOLIO.find(x => x.ticker === ticker) || AUTO_QUEUE[0] || PORTFOLIO[0];
  if (target) {
    DIALOG_MARKET = target.market;
  }
  renderQueuePills(target ? target.ticker : "");
  switchDialogTab(DIALOG_MARKET, target ? target.ticker : null);
  document.getElementById("decision-dialog").classList.add("active");
}

function closeDecisionDialog() {
  document.getElementById("decision-dialog").classList.remove("active");
}

function renderQueuePills(activeTicker) {
  const bar = document.getElementById("dialog-queue-bar");
  const pills = document.getElementById("queue-pills");
  if (!AUTO_QUEUE.length) {
    bar.style.display = "none";
    return;
  }
  bar.style.display = "flex";
  const idx = AUTO_QUEUE.findIndex(x => x.ticker === activeTicker);
  document.getElementById("queue-pos").textContent = `${idx >= 0 ? idx + 1 : 1}/${AUTO_QUEUE.length}`;
  pills.innerHTML = "";
  AUTO_QUEUE.forEach(item => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "filter-pill" + (item.ticker === activeTicker ? " active" : "");
    b.style.padding = "3px 9px";
    b.style.fontSize = "11px";
    b.textContent = `${item.ticker} (${item.moat}/5)`;
    b.onclick = () => {
      switchDialogTab(item.market, item.ticker);
      renderQueuePills(item.ticker);
    };
    pills.appendChild(b);
  });
}

function switchDialogTab(market, presetTicker = null) {
  DIALOG_MARKET = market;
  document.getElementById("dtab-TH").classList.toggle("active", market === "TH");
  document.getElementById("dtab-US").classList.toggle("active", market === "US");

  const ccy = market === "TH" ? "THB (บาท)" : "USD ($)";
  document.getElementById("dlg-market-label").textContent = ccy;
  document.querySelectorAll(".dlg-ccy").forEach(el => el.textContent = market === "TH" ? "THB" : "USD");

  const sel = document.getElementById("dlg-ticker");
  const items = PORTFOLIO.filter(x => x.market === market);
  sel.innerHTML = items.map(x => `<option value="${x.ticker}">${x.ticker} — MOAT ${x.moat}/5 (${x.meta.priority || 'Hold'})</option>`).join("");

  if (presetTicker && items.some(x => x.ticker === presetTicker)) {
    sel.value = presetTicker;
  }
  onDialogTickerChange();
}

function onDialogTickerChange() {
  const ticker = document.getElementById("dlg-ticker").value;
  const item = PORTFOLIO.find(x => x.ticker === ticker);
  if (!item) return;

  document.getElementById("dlg-moat").value = item.moat;
  document.getElementById("dlg-signal").value = `${item.meta.emoji} ${item.meta.priority ? '['+item.meta.priority+'] ' : ''}${item.meta.label}`;
  document.getElementById("dlg-shares").value = item.shares;
  document.getElementById("dlg-cost").value = item.avgCost;
  document.getElementById("dlg-mkt-price").textContent = fmtCcy(item.price, item.market);

  const cutPct = Number(document.getElementById("dlg-cut-pct").value || -10);
  const defaultSell = item.price > 0 ? item.price : Number((item.avgCost * (1 + cutPct / 100)).toFixed(2));
  document.getElementById("dlg-sell-price").value = defaultSell;

  const rePct = Number(document.getElementById("dlg-reentry-pct").value || 10);
  document.getElementById("dlg-buyback-price").value = Number((defaultSell * (1 - rePct / 100)).toFixed(item.market === "TH" ? 2 : 4));
  document.getElementById("dlg-fee-pct").value = 0.1605;

  recalcDialog();
}

function onPctInputChange() {
  const cost = Number(document.getElementById("dlg-cost").value || 0);
  const cutPct = Number(document.getElementById("dlg-cut-pct").value || 0);
  const rePct = Number(document.getElementById("dlg-reentry-pct").value || 0);
  const dec = DIALOG_MARKET === "TH" ? 2 : 4;

  if (cost > 0) {
    const sellPrice = Number((cost * (1 + cutPct / 100)).toFixed(dec));
    document.getElementById("dlg-sell-price").value = sellPrice;
    const buybackPrice = Number((sellPrice * (1 - rePct / 100)).toFixed(dec));
    document.getElementById("dlg-buyback-price").value = buybackPrice;
  }
  recalcDialog();
}

function recalcDialog() {
  const shares = Number(document.getElementById("dlg-shares").value || 0);
  const cost = Number(document.getElementById("dlg-cost").value || 0);
  const sellPrice = Number(document.getElementById("dlg-sell-price").value || 0);
  const buybackPrice = Number(document.getElementById("dlg-buyback-price").value || 0);
  const feeRate = Number(document.getElementById("dlg-fee-pct").value || 0) / 100;
  const moat = Number(document.getElementById("dlg-moat").value || 0);

  const originalTotal = shares * cost;
  const netCash = shares * sellPrice * (1 - feeRate);
  const realizedPL = netCash - originalTotal;

  const rawNewShares = buybackPrice > 0 ? netCash / (buybackPrice * (1 + feeRate)) : 0;
  const newShares = DIALOG_MARKET === "TH" ? Math.floor(rawNewShares) : Number(rawNewShares.toFixed(4));
  const extraShares = newShares - shares;
  const newBreakeven = newShares > 0 ? originalTotal / newShares : 0;
  const maxBuybackWorthFee = sellPrice * (1 - feeRate) / (1 + feeRate);

  document.getElementById("sim-net-cash").textContent = fmtCcy(netCash, DIALOG_MARKET);
  document.getElementById("sim-realized-pl").textContent = `ขาดทุนที่รับรู้เมื่อขาย: ${fmtCcy(realizedPL, DIALOG_MARKET)}`;
  document.getElementById("sim-new-shares").textContent = `${newShares.toLocaleString("en-US", { maximumFractionDigits: DIALOG_MARKET === "TH" ? 0 : 4 })} หุ้น`;
  document.getElementById("sim-extra-shares").textContent = `งอกเพิ่ม: ${extraShares >= 0 ? '+' : ''}${extraShares.toFixed(DIALOG_MARKET === "TH" ? 0 : 4)} หุ้น`;
  document.getElementById("sim-breakeven").textContent = fmtCcy(newBreakeven, DIALOG_MARKET);
  document.getElementById("sim-max-buyback").textContent = `ซื้อคืนสูงสุดที่คุ้มค่าคอมฯ: ${fmtCcy(maxBuybackWorthFee, DIALOG_MARKET)}`;

  const vBox = document.getElementById("dlg-verdict-box");
  if (extraShares > 0 && buybackPrice < maxBuybackWorthFee && moat === 5) {
    vBox.className = "logic-verdict-box";
    vBox.innerHTML = `<strong class="hs-mint">✅ คุ้มค่าตามตรรกะ (MOAT 5/5):</strong> ขายลดความเสี่ยงที่ ${fmtCcy(sellPrice, DIALOG_MARKET)} แล้วรอช้อนคืนที่ ${fmtCcy(buybackPrice, DIALOG_MARKET)} จะได้หุ้นเพิ่ม <strong>+${extraShares.toFixed(DIALOG_MARKET === "TH" ? 0 : 2)} หุ้น</strong> และลดจุดคุ้มทุนจาก ${fmtCcy(cost, DIALOG_MARKET)} ลงเหลือ <strong>${fmtCcy(newBreakeven, DIALOG_MARKET)}</strong>`;
  } else if (extraShares > 0 && buybackPrice < maxBuybackWorthFee) {
    vBox.className = "logic-verdict-box";
    vBox.innerHTML = `<strong class="hs-amber">⚠️ คุ้มค่าคอมฯ แต่ MOAT ${moat}/5 (ต่ำกว่า 5/5):</strong> ได้หุ้นเพิ่ม +${extraShares.toFixed(DIALOG_MARKET === "TH" ? 0 : 2)} หุ้น จุดคุ้มทุนใหม่ ${fmtCcy(newBreakeven, DIALOG_MARKET)} — ควรทบทวนพื้นฐานก่อนตัดสินใจ`;
  } else {
    vBox.className = "logic-verdict-box warn";
    vBox.innerHTML = `<strong class="hs-magenta">❌ ไม่คุ้มค่าธรรมเนียม / เสี่ยงเสียเปรียบ:</strong> ราคาซื้อคืน ${fmtCcy(buybackPrice, DIALOG_MARKET)} สูงเกินจุดคุ้มค่าคอมฯ (${fmtCcy(maxBuybackWorthFee, DIALOG_MARKET)}) จำนวนหุ้นไม่งอกเพิ่ม แนะนำกด Cancel เพื่อถือรอดูสถานการณ์`;
  }
}

/* ===================== SAVE PLAN TO SHEET & SEND TELEGRAM ===================== */
async function savePlanAndNotify() {
  const btn = document.getElementById("btn-dialog-save");
  btn.disabled = true;
  btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> กำลังบันทึกและส่ง Telegram...`;

  const payload = {
    ticker: document.getElementById("dlg-ticker").value,
    market: DIALOG_MARKET,
    moat: Number(document.getElementById("dlg-moat").value || 0),
    shares: Number(document.getElementById("dlg-shares").value || 0),
    cost: Number(document.getElementById("dlg-cost").value || 0),
    cutPct: Number(document.getElementById("dlg-cut-pct").value || 0),
    sellPrice: Number(document.getElementById("dlg-sell-price").value || 0),
    reentryPct: Number(document.getElementById("dlg-reentry-pct").value || 0),
    buybackPrice: Number(document.getElementById("dlg-buyback-price").value || 0),
    feePct: Number(document.getElementById("dlg-fee-pct").value || 0.1605),
    signal: document.getElementById("dlg-signal").value
  };

  try {
    if (WEB_APP_URL && !WEB_APP_URL.includes("YOUR_NEW_WEB_APP_URL")) {
      const raw = await fetchJsonp(`${WEB_APP_URL}?action=hsSavePlan&payload=${encodeURIComponent(JSON.stringify(payload))}`);
      if (hsIsAuthError(raw)) { hsSetToken(''); hsShowAuth(); return; }
      const res = hsUnwrap(raw);
      if (res && res.ok) {
        const tgNote = res.telegramError
          ? `\n⚠️ แต่ส่ง Telegram ไม่สำเร็จ: ${res.telegramError}`
          : `\nและส่งแจ้งเตือน Telegram เรียบร้อยแล้วครับ`;
        alert(`บันทึกแผน ${payload.ticker} ลงแท็บ HOLYSHIT เรียบร้อยแล้วครับ` + tgNote);
        closeDecisionDialog();
      } else {
        throw new Error((res && res.error) || (raw && raw.error) || "บันทึกไม่สำเร็จ");
      }
    } else {
      alert("กรุณานำ URL ของ Web App ตัวใหม่มาใส่ในตัวแปร WEB_APP_URL ก่อนครับ (โค้ดคำนวณพร้อมใช้งานแล้ว)");
    }
  } catch (err) {
    alert("เกิดข้อผิดพลาด: " + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> Save (แทรกแผนใหม่ &amp; ส่ง Telegram)`;
  }
}

/* ===================== CONTROLS & INIT ===================== */
document.querySelectorAll(".filter-pill").forEach(pill => {
  pill.onclick = function() {
    const type = this.getAttribute("data-filter-type");
    const val = this.getAttribute("data-filter-value");
    if (!type) return;
    document.querySelectorAll(`.filter-pill[data-filter-type="${type}"]`).forEach(p => p.classList.remove("active"));
    this.classList.add("active");
    ACTIVE_FILTERS[type] = val;
    renderTable();
  };
});

document.getElementById("q").oninput = () => renderTable();
document.getElementById("btn-sync").onclick = () => loadData();

document.getElementById("btn-telegram-all").onclick = async function() {
  if (!WEB_APP_URL || WEB_APP_URL.includes("YOUR_NEW_WEB_APP_URL")) {
    alert("กรุณาใส่ WEB_APP_URL ตัวใหม่ก่อนส่ง Telegram ครับ");
    return;
  }
  this.disabled = true;
  try {
    const raw = await fetchJsonp(`${WEB_APP_URL}?action=hsSendSummary`);
    if (hsIsAuthError(raw)) { hsSetToken(''); hsShowAuth(); return; }
    const res = hsUnwrap(raw);
    alert(res && res.ok
      ? (res.sent === false
          ? `ยังไม่มีสัญญาณ P1–P3 ให้ส่ง (${res.reason || ""})`
          : "ส่งสรุปสัญญาณ MOAT 5/5 และ P1–P3 เข้า Telegram เรียบร้อยแล้วครับ")
      : "ส่งไม่สำเร็จ: " + ((res && res.error) || (raw && raw.error) || ""));
  } catch (e) {
    alert("เกิดข้อผิดพลาด: " + e.message);
  }
  this.disabled = false;
};

/* ===================== AUTH BOOT ===================== */
(function () {
  const sub = document.getElementById('hsPinSubmit');
  const inp = document.getElementById('hsPinInput');
  const cnc = document.getElementById('hsPinCancel');

  if (sub) sub.onclick = hsSubmitPin;
  if (cnc) cnc.onclick = function () {
    if (window.top !== window.self) window.top.location.href = 'MyAssets.html';
    else location.replace('MyAssets.html');
  };
  if (inp) inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); hsSubmitPin(); }
  });

  /* on open: ถ้าเคยป้อน PIN แล้ว (session ยังใช้ได้) → เข้าเลย, ถ้าไม่ → แสดง Auth */
  hsAuth().then(function (ok) {
    if (ok) loadData();
    else hsShowAuth();
  });
})();
