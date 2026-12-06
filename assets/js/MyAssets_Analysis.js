/* MyAssets_Analysis.js — extracted from MyAssets_Analysis.html */
const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbxD5U7trEyVLaVvehHqJPUYtlIeRvXUWQTvw9JEDWWkS1Hs_wrXRaUOVmG8FBHq1QDOaw/exec";
const SHEET_ID = "1Mt8YLa-O2L1yXjm7CK2HvJ8DA9dpFudrsoc7yo25sX8";
const SIGNALS_TAB_NAME = "SIGNALS";

let DATA = [];
let ACTIVE_FILTERS = { signal: 'all', trend: 'all', market: 'all', group: 'all' };
let SELECTED_TICKER = "";
let LAST_CHART_API_DATA = null;
let SHOW_EMA = true;
let SHOW_BB = true;
let SHOW_SLTP = true;

let CHART_INSTANCE = null;
let RSI_CHART_INSTANCE = null;
let MACD_CHART_INSTANCE = null;

let ANIMS = [];
let MOTION = true;

const THEME = {
  bg: "#161b22",
  grid: "rgba(48, 54, 61, 0.55)",
  border: "#30363d",
  text: "#8b949e",
  up: "#34d399",
  down: "#f43f5e",
  ema20: "#38bdf8",
  ema50: "#fbbf24",
  ema200: "#c084fc",
  bbBorder: "rgba(52, 211, 153, 0.45)",
  rsiLine: "#38bdf8",
  macdLine: "#38bdf8",
  macdSignal: "#fbbf24",
  normal: "#8b949e",
  ref70: "rgba(244, 63, 94, 0.45)",
  ref35: "rgba(251, 191, 36, 0.4)",
  ref30: "rgba(52, 211, 153, 0.45)",
  font: "Inter, Prompt, sans-serif"
};

const TICKER_NAMES = {
  "BKK:RCL": "บริษัท อาร์ ซี แอล จำกัด (มหาชน)",
  "BKK:BDMS": "บริษัท กรุงเทพดุสิตเวชการ จำกัด (มหาชน)",
  "BKK:TISCO": "บริษัท ทิสโก้ไฟแนนเชียลกรุ๊ป จำกัด (มหาชน)",
  "BKK:IVL": "บริษัท อินโดรามา เวนเจอร์ส จำกัด (มหาชน)",
  "BKK:DELTA": "บริษัท เดลต้า อีเลคโทรนิคส์ (ประเทศไทย) จำกัด (มหาชน)",
  "SPGP": "Invesco S&P 500 GARP ETF",
  "SCHD": "Schwab U.S. Dividend Equity ETF",
  "BRK.B": "Berkshire Hathaway Inc. Class B",
  "QQQI": "NEOS Nasdaq-100 High Income ETF",
  "JEPI": "JPMorgan Equity Premium Income ETF",
  "TSLA": "Tesla, Inc. Common Stock",
  "SPCX": "SPAC and New Issue ETF",
  "IREN": "IREN Limited Ordinary Shares",
  "RKLB": "Rocket Lab USA, Inc. Common Stock"
};

function buildOfflineFallback() {
  const base = [
    { market: "TH", group: "Core (หุ้นเสถียร)", ticker: "BKK:RCL", price: 40.00, low52: 25.50, high52: 52.25, rsi: 33.47, closes: [46.50, 42.50, 40.50, 38.50, 39.25, 39.00, 40.00] },
    { market: "TH", group: "Core (หุ้นเสถียร)", ticker: "BKK:BDMS", price: 19.90, low52: 17.40, high52: 22.40, rsi: 54.34, closes: [20.10, 19.90, 20.10, 20.00, 20.10, 19.80, 19.90] },
    { market: "TH", group: "Dividend (หุ้นปันผล)", ticker: "BKK:TISCO", price: 125.50, low52: 105.50, high52: 133.00, rsi: 52.86, closes: [125.50, 123.50, 125.00, 125.00, 125.00, 125.00, 125.50] },
    { market: "TH", group: "Satellite (หุ้นผันผวน)", ticker: "BKK:IVL", price: 22.70, low52: 14.60, high52: 30.50, rsi: 30.16, closes: [23.30, 22.60, 22.30, 22.50, 22.70, 22.40, 22.70] },
    { market: "TH", group: "Satellite (หุ้นผันผวน)", ticker: "BKK:DELTA", price: 190.00, low52: 155.50, high52: 372.00, rsi: 31.78, closes: [187.00, 177.00, 182.00, 193.00, 194.50, 190.00, 190.00] },
    { market: "US", group: "Core (หุ้นเสถียร)", ticker: "SPGP", price: 126.35, low52: 103.86, high52: 129.64, rsi: 57.19, closes: [128.32, 125.65, 125.11, 127.36, 127.26, 127.86, 126.35] },
    { market: "US", group: "Core (หุ้นเสถียร)", ticker: "SCHD", price: 35.93, low52: 26.60, high52: 36.38, rsi: 62.27, closes: [36.21, 35.42, 35.17, 35.65, 35.83, 36.02, 35.93] },
    { market: "US", group: "Core (หุ้นเสถียร)", ticker: "BRK.B", price: 589.83, low52: 464.01, high52: 596.90, rsi: 79.98, closes: [579.09, 572.33, 570.89, 575.25, 583.34, 588.24, 589.83] },
    { market: "US", group: "Dividend (หุ้นปันผล)", ticker: "QQQI", price: 51.64, low52: 47.87, high52: 57.84, rsi: 44.54, closes: [51.82, 48.88, 49.48, 51.02, 50.78, 51.77, 51.64] },
    { market: "US", group: "Dividend (หุ้นปันผล)", ticker: "JEPI", price: 58.04, low52: 55.10, high52: 59.90, rsi: 57.64, closes: [58.29, 56.39, 56.43, 57.59, 57.66, 58.21, 58.04] },
    { market: "US", group: "Satellite (หุ้นผันผวน)", ticker: "TSLA", price: 397.45, low52: 297.38, high52: 498.83, rsi: 56.52, closes: [385.19, 343.69, 358.22, 378.05, 379.78, 390.84, 397.45] },
    { market: "US", group: "Satellite (หุ้นผันผวน)", ticker: "SPCX", price: 139.94, low52: 104.83, high52: 225.64, rsi: 46.92, closes: [135.92, 123.62, 134.27, 142.07, 143.09, 139.75, 139.94] },
    { market: "US", group: "Satellite (หุ้นผันผวน)", ticker: "IREN", price: 19.48, low52: 17.16, high52: 70.71, rsi: 34.56, closes: [21.71, 18.03, 21.64, 21.41, 19.73, 20.84, 19.48] },
    { market: "US", group: "Satellite (หุ้นผันผวน)", ticker: "RKLB", price: 64.07, low52: 37.57, high52: 151.00, rsi: 56.29, closes: [52.37, 45.99, 53.07, 58.86, 62.71, 66.15, 64.07] }
  ];

  return base.map(b => {
    const avgClose = b.closes.reduce((s, v) => s + v, 0) / b.closes.length;
    const diffs = [];
    for (let i = 1; i < b.closes.length; i++) diffs.push(Math.abs(b.closes[i] - b.closes[i - 1]));
    const estAtr = diffs.length ? Math.max(0.05, diffs.reduce((s, v) => s + v, 0) / diffs.length) : b.price * 0.02;
    const sl = Math.max(0.01, b.price - 1.5 * estAtr);
    const tp = b.price + 3.0 * estAtr;
    let signal = "Normal (Hold)";
    if (b.rsi >= 70) signal = "🔔 Overbought (>=70)";
    else if (b.rsi <= 30) signal = "💧 Oversold (<=30)";
    else if (b.rsi <= 35 && b.price >= avgClose * 0.98) signal = "👀 WATCH: Dip > EMA50";

    return normalizeItem({
      ...b,
      signal: signal,
      trend: b.price >= avgClose ? "Uptrend" : "Pullback (<EMA50)",
      ema20: Number(avgClose.toFixed(2)),
      ema50: Number((avgClose * 0.985).toFixed(2)),
      ema200: Number(((b.low52 + b.high52) / 2).toFixed(2)),
      macd: null, macdSignal: null, macdHist: null,
      bbState: "In Band", atr: Number(estAtr.toFixed(2)), volRatio: null,
      stopLoss: Number(sl.toFixed(2)), target2R: Number(tp.toFixed(2))
    });
  });
}

function normalizeItem(raw) {
  const sig = String(raw.signal || "Normal (Hold)");
  const rsi = raw.rsi !== null && raw.rsi !== undefined && raw.rsi !== "" ? Number(raw.rsi) : null;
  const isBuyAlert = Boolean(raw.isBuyAlert) || sig.indexOf("BUY:") > -1;
  const isSellAlert = Boolean(raw.isSellAlert) || sig.indexOf("SELL:") > -1;
  const isWatchAlert = !isBuyAlert && !isSellAlert && (
    Boolean(raw.isWatchAlert) ||
    sig.indexOf("WATCH:") > -1 ||
    sig.indexOf("Overbought") > -1 ||
    sig.indexOf("Oversold") > -1 ||
    (rsi !== null && (rsi >= 70 || rsi <= 35))
  );

  const price = numOrNull(raw.price);
  const atr = numOrNull(raw.atr);
  let stopLoss = numOrNull(raw.stopLoss);
  let target2R = numOrNull(raw.target2R);
  if (stopLoss === null && price !== null && atr !== null && atr > 0) stopLoss = Math.max(0.01, price - 1.5 * atr);
  if (target2R === null && price !== null && atr !== null && atr > 0) target2R = price + 3.0 * atr;

  return {
    market: String(raw.market || ""),
    group: String(raw.group || "Other"),
    ticker: String(raw.ticker || ""),
    price: price,
    signal: sig,
    isBuyAlert: isBuyAlert,
    isSellAlert: isSellAlert,
    isWatchAlert: isWatchAlert,
    trend: String(raw.trend || "-"),
    rsi: rsi,
    macd: numOrNull(raw.macd),
    macdSignal: numOrNull(raw.macdSignal),
    macdHist: numOrNull(raw.macdHist),
    ema20: numOrNull(raw.ema20),
    ema50: numOrNull(raw.ema50),
    ema200: numOrNull(raw.ema200),
    bbState: String(raw.bbState || "-"),
    atr: atr,
    volRatio: numOrNull(raw.volRatio),
    stopLoss: stopLoss,
    target2R: target2R,
    low52: numOrNull(raw.low52),
    high52: numOrNull(raw.high52),
    closes: Array.isArray(raw.closes) ? raw.closes.filter(v => v !== null && !isNaN(v)).map(Number) : []
  };
}

function numOrNull(v) {
  if (v === null || v === undefined || v === "" || isNaN(Number(v))) return null;
  return Number(v);
}

const MOTION_PRESETS = {
  "fx":   { amp: 4, dur: 2800, rot: 0 },
  "fx-b": { amp: 6, dur: 3200, rot: 0 },
  "fx-t": { amp: 5, dur: 3500, rot: 1.4 }
};

function initMotionEngine(root = document) {
  const elements = root.querySelectorAll(".fx, .fx-b, .fx-t");
  elements.forEach((el, i) => {
    if (el.__activeAnim) return;
    const type = el.classList.contains("fx-b") ? "fx-b" : (el.classList.contains("fx-t") ? "fx-t" : "fx");
    const preset = MOTION_PRESETS[type];
    const delay = (i % 12) * 180;
    try {
      const anim = el.animate([
        { transform: "translateY(0px) rotate(0deg)" },
        { transform: `translateY(-${preset.amp}px) rotate(${-preset.rot}deg)` },
        { transform: "translateY(0px) rotate(0deg)" }
      ], { duration: preset.dur, delay: -delay, iterations: Infinity, easing: "ease-in-out" });
      el.__activeAnim = anim;
      ANIMS.push(anim);
      if (!MOTION) anim.pause();
    } catch (e) {}
  });
}

function toggleMotion(on) {
  MOTION = on;
  ANIMS.forEach(anim => { try { on ? anim.play() : anim.pause(); } catch (e) {} });
  document.body.classList.toggle("no-motion", !on);
  const btn = document.getElementById("motion");
  btn.className = "btn btn-ghost " + (on ? "on" : "off");
  btn.innerHTML = `<i class="fa-solid fa-wand-magic-sparkles"></i> แอนิเมชัน: ${on ? "เปิด" : "ปิด"}`;
}

function escapeHtml(str) {
  return String(str || "").replace(/[&<>"']/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

function safeDomId(ticker) {
  return String(ticker || "").replace(/[^a-zA-Z0-9_-]/g, "_");
}

function formatCurrency(val, market) {
  if (val === null || val === undefined || isNaN(val)) return "-";
  const sym = market === "TH" ? "฿" : "$";
  return sym + Number(val).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatSigned(val, digits = 3) {
  if (val === null || val === undefined || isNaN(val)) return "-";
  const n = Number(val);
  return (n > 0 ? "+" : "") + n.toFixed(digits);
}

function getTrendClass(trend) {
  const t = String(trend || "").toLowerCase();
  if (t.includes("uptrend") || t.includes("above")) return "trend-up";
  if (t.includes("recovery")) return "trend-rec";
  if (t.includes("downtrend") || t.includes("below") || t.includes("pullback")) return "trend-down";
  return "trend-flat";
}

function drawSparkline(canvasId, closes, item) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const width = canvas.width = 68;
  const height = canvas.height = 24;
  ctx.clearRect(0, 0, width, height);
  if (!closes || closes.length < 2) return;

  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const range = max - min === 0 ? 1 : max - min;

  ctx.beginPath();
  closes.forEach((val, i) => {
    const x = (i / (closes.length - 1)) * (width - 6) + 2;
    const y = height - ((val - min) / range) * (height - 6) - 3;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });

  ctx.lineWidth = 1.8;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = item.isBuyAlert ? THEME.up : (item.isSellAlert ? THEME.down : (item.isWatchAlert ? THEME.amber : THEME.normal));
  ctx.stroke();

  const lastX = width - 4;
  const lastY = height - ((closes[closes.length - 1] - min) / range) * (height - 6) - 3;
  ctx.beginPath();
  ctx.arc(lastX, lastY, 2.6, 0, 2 * Math.PI);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.fill();
}

async function callWebAppApi(queryParams) {
  const fullUrl = `${WEB_APP_URL}?${queryParams}&_=${Date.now()}`;
  try {
    const res = await fetch(fullUrl);
    if (res.ok) {
      const json = await res.json();
      if (json) return { data: json, mode: "fetch" };
    }
  } catch (e) {}
  const jsonpData = await fetchJsonp(`${WEB_APP_URL}?${queryParams}`);
  return { data: jsonpData, mode: "jsonp" };
}

function fetchJsonp(url) {
  return new Promise((resolve, reject) => {
    const callbackName = "myassets_cb_" + Date.now() + "_" + Math.floor(Math.random() * 100000);
    const script = document.createElement("script");
    let timer = setTimeout(() => { cleanup(); reject(new Error("JSONP request timed out")); }, 25000);

    function cleanup() {
      clearTimeout(timer);
      try { delete window[callbackName]; } catch (e) { window[callbackName] = undefined; }
      if (script.parentNode) script.parentNode.removeChild(script);
    }

    window[callbackName] = function(data) { cleanup(); resolve(data); };
    script.src = url + (url.indexOf("?") >= 0 ? "&" : "?") + "callback=" + callbackName;
    script.onerror = () => { cleanup(); reject(new Error("JSONP script load error")); };
    document.body.appendChild(script);
  });
}

async function loadData() {
  setStatus("กำลังเชื่อมต่อ Web App API...", "");
  const fallbackBadge = document.getElementById("fallback-badge");
  fallbackBadge.classList.remove("show");

  try {
    const { data: json, mode } = await callWebAppApi("action=summary");
    if (json && json.ok && Array.isArray(json.items) && json.items.length > 0) {
      DATA = json.items.map(normalizeItem);
      setStatus(mode === "fetch" ? "เชื่อมต่อสดผ่าน Web App API (JSON)" : "เชื่อมต่อสดผ่าน Web App API (JSONP)", "ok");
      updateDashboard(json.updatedAt || new Date().toLocaleString("th-TH"));
      return;
    }
  } catch (err) {}

  try {
    const gvizUrl = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:json;sheet=${encodeURIComponent(SIGNALS_TAB_NAME)}&_=${Date.now()}`;
    const res = await fetch(gvizUrl);
    if (res.ok) {
      const text = await res.text();
      const match = text.match(/google\.visualization\.Query\.setResponse\(([\s\S]*?)\);/);
      if (match) {
        const json = JSON.parse(match[1]);
        const gvizItems = parseGvizSignalsRows(json);
        if (gvizItems.length > 0) {
          DATA = gvizItems.map(normalizeItem);
          setStatus("เชื่อมต่อผ่าน Google Sheets SIGNALS (Gviz)", "ok");
          updateDashboard(new Date().toLocaleString("th-TH"));
          return;
        }
      }
    }
  } catch (err) {}

  DATA = buildOfflineFallback();
  fallbackBadge.classList.add("show");
  setStatus("โหมดออฟไลน์: แสดงข้อมูลสำรองจากพอร์ต 9AU", "local");
  updateDashboard("โหมดสำรอง (กด 'ดึงข้อมูล API' หรือ 'สั่งสแกน & อัปเดตชีต' เพื่อซิงค์สด)");
}

function parseGvizSignalsRows(json) {
  if (!json || !json.table || !Array.isArray(json.table.rows)) return [];
  const items = [];

  json.table.rows.forEach(row => {
    const cols = row.c;
    if (!cols || !cols[2] || !cols[2].v) return;
    const tickerVal = String(cols[2].v).trim();
    if (!tickerVal || tickerVal.toLowerCase() === "ticker") return;

    let low52 = null, high52 = null;
    const rangeStr = cols[18] && cols[18].v ? String(cols[18].v) : "";
    if (rangeStr.indexOf(" - ") > -1) {
      const parts = rangeStr.split(" - ");
      low52 = parseFloat(parts[0]) || null;
      high52 = parseFloat(parts[1]) || null;
    }

    const closes = [];
    for (let c = 20; c < cols.length; c++) {
      if (cols[c] && cols[c].v !== null && !isNaN(cols[c].v)) closes.unshift(Number(cols[c].v));
    }

    items.push({
      market: cols[0] && cols[0].v ? String(cols[0].v) : "",
      group: cols[1] && cols[1].v ? String(cols[1].v) : "",
      ticker: tickerVal,
      price: cols[3] && cols[3].v !== null ? Number(cols[3].v) : null,
      signal: cols[4] && cols[4].v ? String(cols[4].v) : "Normal (Hold)",
      trend: cols[5] && cols[5].v ? String(cols[5].v) : "-",
      rsi: cols[6] && cols[6].v !== null ? Number(cols[6].v) : null,
      macd: cols[7] && cols[7].v !== null ? Number(cols[7].v) : null,
      macdSignal: cols[8] && cols[8].v !== null ? Number(cols[8].v) : null,
      macdHist: cols[9] && cols[9].v !== null ? Number(cols[9].v) : null,
      ema20: cols[10] && cols[10].v !== null ? Number(cols[10].v) : null,
      ema50: cols[11] && cols[11].v !== null ? Number(cols[11].v) : null,
      ema200: cols[12] && cols[12].v !== null ? Number(cols[12].v) : null,
      bbState: cols[13] && cols[13].v ? String(cols[13].v) : "-",
      atr: cols[14] && cols[14].v !== null ? Number(cols[14].v) : null,
      volRatio: cols[15] && cols[15].v !== null ? Number(cols[15].v) : null,
      stopLoss: cols[16] && cols[16].v !== null ? Number(cols[16].v) : null,
      target2R: cols[17] && cols[17].v !== null ? Number(cols[17].v) : null,
      low52: low52, high52: high52, closes: closes
    });
  });

  return items;
}

function setStatus(text, statusClass) {
  document.getElementById("srcText").textContent = text;
  document.getElementById("dot").className = "dot " + (statusClass || "");
}

function updateDashboard(updatedAt) {
  document.getElementById("count").textContent = `อัปเดตข้อมูลล่าสุด: ${updatedAt}`;

  const total = DATA.length;
  const buyItems = DATA.filter(x => x.isBuyAlert);
  const watchItems = DATA.filter(x => x.isWatchAlert);
  const sellItems = DATA.filter(x => x.isSellAlert);
  const thCount = DATA.filter(x => x.market === "TH").length;
  const usCount = DATA.filter(x => x.market === "US").length;

  document.getElementById("kpi-total").textContent = total;
  document.getElementById("kpi-total-footer").innerHTML = `<i class="fa-solid fa-earth-asia"></i> TH ${thCount} ตัว • US ${usCount} ตัว`;
  document.getElementById("kpi-buy").textContent = buyItems.length;
  document.getElementById("kpi-watch").textContent = watchItems.length;
  document.getElementById("kpi-sell").textContent = sellItems.length;

  const buyCard = document.getElementById("kpi-buy-card");
  const buyFooter = document.getElementById("kpi-buy-footer");
  const banner = document.getElementById("buy-alert-banner");
  const bannerTickers = document.getElementById("banner-tickers");

  if (buyItems.length > 0) {
    buyCard.classList.add("alert-active-buy");
    buyFooter.innerHTML = `<i class="fa-solid fa-bolt"></i> เข้าเกณฑ์ซื้อ ${buyItems.length} หุ้น!`;
    banner.classList.add("active");
    bannerTickers.innerHTML = "";
    buyItems.forEach(item => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "banner-ticker-btn";
      b.textContent = `${item.ticker} (${item.signal.replace("BUY:", "").trim()})`;
      b.onclick = () => selectTicker(item.ticker);
      bannerTickers.appendChild(b);
    });
  } else {
    buyCard.classList.remove("alert-active-buy");
    buyFooter.innerHTML = `<i class="fa-solid fa-circle-check"></i> ยังไม่มีหุ้นเข้าเกณฑ์ BUY`;
    banner.classList.remove("active");
  }

  const watchCard = document.getElementById("kpi-watch-card");
  const watchFooter = document.getElementById("kpi-watch-footer");
  if (watchItems.length > 0) {
    watchCard.classList.add("alert-active-watch");
    watchFooter.innerHTML = `<i class="fa-solid fa-eye"></i> รอจังหวะยืนยัน ${watchItems.length} หุ้น`;
  } else {
    watchCard.classList.remove("alert-active-watch");
    watchFooter.innerHTML = `<i class="fa-solid fa-circle-check"></i> ไม่มีหุ้นในโซนเฝ้าระวัง`;
  }

  const sellCard = document.getElementById("kpi-sell-card");
  const sellFooter = document.getElementById("kpi-sell-footer");
  if (sellItems.length > 0) {
    sellCard.classList.add("alert-active-sell");
    sellFooter.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ระวังแรงขาย ${sellItems.length} หุ้น`;
  } else {
    sellCard.classList.remove("alert-active-sell");
    sellFooter.innerHTML = `<i class="fa-solid fa-shield-halved"></i> ไม่มีสัญญาณเตือนขาย`;
  }

  applyFiltersAndRender();
}

function applyFiltersAndRender() {
  const tbody = document.getElementById("holdings-tbody");
  tbody.innerHTML = "";

  const q = document.getElementById("q").value.toLowerCase().trim();

  const filtered = DATA.filter(item => {
    const matchQuery = q === "" ||
      item.ticker.toLowerCase().includes(q) ||
      item.group.toLowerCase().includes(q) ||
      item.signal.toLowerCase().includes(q) ||
      item.trend.toLowerCase().includes(q) ||
      item.bbState.toLowerCase().includes(q);

    let matchSignal = true;
    if (ACTIVE_FILTERS.signal === "actionable") matchSignal = item.isBuyAlert || item.isWatchAlert || item.isSellAlert;
    else if (ACTIVE_FILTERS.signal === "buy") matchSignal = item.isBuyAlert;
    else if (ACTIVE_FILTERS.signal === "watch") matchSignal = item.isWatchAlert;
    else if (ACTIVE_FILTERS.signal === "sell") matchSignal = item.isSellAlert;
    else if (ACTIVE_FILTERS.signal === "normal") matchSignal = !item.isBuyAlert && !item.isWatchAlert && !item.isSellAlert;

    let matchTrend = true;
    if (ACTIVE_FILTERS.trend === "uptrend") {
      matchTrend = item.ema50 !== null && item.price !== null
        ? item.price > item.ema50
        : item.trend.toLowerCase().includes("uptrend") || item.trend.toLowerCase().includes("above") || item.trend.toLowerCase().includes("recovery");
    } else if (ACTIVE_FILTERS.trend === "squeeze") {
      const bb = item.bbState.toLowerCase();
      matchTrend = bb.includes("squeeze") || bb.includes("break") || bb.includes("below");
    }

    const matchMarket = ACTIVE_FILTERS.market === "all" || item.market === ACTIVE_FILTERS.market;
    const matchGroup = ACTIVE_FILTERS.group === "all" || item.group.toLowerCase().includes(ACTIVE_FILTERS.group.toLowerCase());

    return matchQuery && matchSignal && matchTrend && matchMarket && matchGroup;
  });

  const sorted = filtered.slice().sort((a, b) => {
    const rank = x => x.isBuyAlert ? 1 : (x.isSellAlert ? 2 : (x.isWatchAlert ? 3 : 4));
    return rank(a) - rank(b);
  });

  document.getElementById("table-total-count").textContent = `${sorted.length} รายการ`;

  if (sorted.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="state">ไม่พบรายการหุ้นที่ตรงกับเงื่อนไขตัวกรอง</td></tr>`;
    return;
  }

  sorted.forEach((item, index) => {
    const domId = safeDomId(item.ticker);
    const tr = document.createElement("tr");
    tr.id = `row-${domId}`;

    const rowClasses = [];
    if (SELECTED_TICKER === item.ticker) rowClasses.push("selected");
    if (item.isBuyAlert) rowClasses.push("row-buy-alert");
    else if (item.isSellAlert) rowClasses.push("row-sell-alert");
    tr.className = rowClasses.join(" ");

    let sigChipClass = item.isBuyAlert ? "buy" : (item.isSellAlert ? "sell" : (item.isWatchAlert ? "watch" : "normal"));
    const rsiColor = item.rsi !== null ? (item.rsi >= 70 ? "var(--red)" : (item.rsi <= 35 ? "var(--green)" : "var(--text-strong)")) : "var(--muted)";
    const histColor = item.macdHist !== null ? (item.macdHist > 0 ? "var(--green)" : (item.macdHist < 0 ? "var(--red)" : "var(--muted-2)")) : "var(--muted)";
    const volBadge = item.volRatio !== null ? `<span style="color:${item.volRatio >= 1.3 ? 'var(--cyan)' : 'var(--muted-2)'};font-weight:${item.volRatio >= 1.3 ? '700' : '400'};">${item.volRatio.toFixed(2)}x</span>` : "-";

    tr.innerHTML = `
      <td class="c-no"><span class="fx">${index + 1}</span></td>
      <td>
        <span class="c-name fx-b">
          ${escapeHtml(item.ticker)}
          <span class="chip ${item.market.toUpperCase() === 'TH' ? 'th' : 'us'}">${escapeHtml(item.market)}</span>
        </span>
        <span class="c-desc">${escapeHtml(item.group)}</span>
      </td>
      <td class="c-num">
        <span class="c-price">${formatCurrency(item.price, item.market)}</span>
        <span class="c-sub ${getTrendClass(item.trend)}">${escapeHtml(item.trend)}</span>
      </td>
      <td style="text-align:center;"><span class="chip ${sigChipClass}">${escapeHtml(item.signal)}</span></td>
      <td class="c-num">
        <span style="font-weight:700;color:${rsiColor};">${item.rsi !== null ? item.rsi.toFixed(2) : "-"}</span>
        <span class="c-sub">Hist: <strong style="color:${histColor};">${formatSigned(item.macdHist, 3)}</strong></span>
      </td>
      <td class="hide-sm" style="text-align:center;">
        <span style="font-size:12px;color:var(--text);white-space:nowrap;">${escapeHtml(item.bbState)}</span>
        <span class="c-sub">Vol: ${volBadge}</span>
      </td>
      <td class="hide-sm c-num">
        <span style="color:var(--red);font-weight:600;font-size:12.5px;">${formatCurrency(item.stopLoss, item.market)}</span>
        <span class="c-sub" style="color:var(--green);font-weight:600;">TP: ${formatCurrency(item.target2R, item.market)}</span>
      </td>
      <td class="hide-sm"><canvas class="sparkline-canvas" id="spark-${domId}"></canvas></td>
      <td class="c-act">
        <button class="go" type="button" title="ดูกราฟ ${escapeHtml(item.ticker)}"><i class="fa-solid fa-chart-line"></i></button>
      </td>
    `;

    tr.onclick = () => selectTicker(item.ticker);
    tr.ondblclick = e => { e.preventDefault(); openFundamentalTab(item.ticker); };
    tr.title = "คลิก = ดูกราฟ · ดับเบิลคลิก = เปิดหน้าหุ้นพื้นฐาน";
    tr.querySelector(".go").onclick = e => { e.stopPropagation(); selectTicker(item.ticker); };

    tbody.appendChild(tr);
    drawSparkline(`spark-${domId}`, item.closes, item);
  });

  initMotionEngine(tbody);

  if (sorted.length > 0) {
    if (!SELECTED_TICKER || !sorted.some(x => x.ticker === SELECTED_TICKER)) {
      const priorityPick = sorted.find(x => x.isBuyAlert) || sorted.find(x => x.isSellAlert) || sorted.find(x => x.isWatchAlert) || sorted[0];
      selectTicker(priorityPick.ticker);
    } else {
      highlightSelectedRow();
      updateRightPanelSummary(DATA.find(x => x.ticker === SELECTED_TICKER));
    }
  }
}

function selectTicker(ticker) {
  SELECTED_TICKER = ticker;
  window._fpTicker = ticker;
  highlightSelectedRow();
  loadInteractiveChart(ticker);
}

/* ดับเบิลคลิกแถวในหน้าหุ้นเทคนิค → เปิดแท็บหุ้นพื้นฐานของ ticker นั้นทันที */
function openFundamentalTab(ticker) {
  if (!ticker) return;
  window._fpTicker = ticker;
  var btn = document.getElementById('tab-btn-fundamental');
  if (btn && typeof switchPageTab === 'function') switchPageTab('fundamental', btn);

  var trySelect = function(n) {
    var el = document.getElementById('fi-' + String(ticker).replace(/[:]/g, '_'));
    if (el && typeof selectFundItem === 'function') { selectFundItem(el, ticker); return; }
    if (n < 40) setTimeout(function() { trySelect(n + 1); }, 100);
  };

  if (typeof fundData === 'undefined' || !fundData || !fundData.length) {
    try { if (typeof loadFundamentals === 'function') loadFundamentals(); } catch (e) {}
  }
  setTimeout(function() { trySelect(0); }, 80);
}

function highlightSelectedRow() {
  document.querySelectorAll("#holdings-tbody tr").forEach(row => row.classList.remove("selected"));
  const selectedRow = document.getElementById(`row-${safeDomId(SELECTED_TICKER)}`);
  if (selectedRow) selectedRow.classList.add("selected");
}

function updateRightPanelSummary(item) {
  if (!item) return;

  document.getElementById("chart-symbol").textContent = item.ticker;
  document.getElementById("chart-current-price").textContent = formatCurrency(item.price, item.market);
  document.getElementById("chart-current-price").style.color = item.isBuyAlert ? "var(--green)" : (item.isSellAlert ? "var(--red)" : "var(--text-strong)");

  const sigClass = item.isBuyAlert ? "buy" : (item.isSellAlert ? "sell" : (item.isWatchAlert ? "watch" : "normal"));
  document.getElementById("chart-current-signal").innerHTML = `<span class="chip ${sigClass}">${escapeHtml(item.signal)}</span>`;

  const chartGroupBadge = document.getElementById("chart-group-badge");
  let groupBadgeClass = item.group.includes("ปันผล") || item.group.includes("Dividend") ? "divi" : (item.group.includes("ผันผวน") || item.group.includes("Satellite") ? "sat" : "core");
  chartGroupBadge.className = `chip ${groupBadgeClass}`;
  chartGroupBadge.textContent = item.group;

  const rangeText = item.low52 !== null && item.high52 !== null ? ` • กรอบ 52W: ${formatCurrency(item.low52, item.market)} – ${formatCurrency(item.high52, item.market)}` : "";
  document.getElementById("selected-ticker-name").textContent = (TICKER_NAMES[item.ticker] || "หลักทรัพย์ในพอร์ตถือครองจริง") + rangeText;

  document.getElementById("tactical-entry").textContent = formatCurrency(item.price, item.market);
  document.getElementById("tactical-atr").textContent = `ATR(14): ${item.atr !== null ? formatCurrency(item.atr, item.market) : "-"}`;
  document.getElementById("tactical-sl").textContent = formatCurrency(item.stopLoss, item.market);
  document.getElementById("tactical-tp").textContent = formatCurrency(item.target2R, item.market);

  document.getElementById("tactical-sl-pct").textContent = (item.price && item.stopLoss) ? `${(((item.stopLoss - item.price) / item.price) * 100).toFixed(2)}% จากราคาปัจจุบัน` : "ความเสี่ยง -1.5×ATR";
  document.getElementById("tactical-tp-pct").textContent = (item.price && item.target2R) ? `+${(((item.target2R - item.price) / item.price) * 100).toFixed(2)}% (Reward 2R)` : "เป้าหมาย +3.0×ATR";

  document.getElementById("ind-emas").textContent = `${item.ema20 !== null ? item.ema20.toFixed(2) : "-"} / ${item.ema50 !== null ? item.ema50.toFixed(2) : "-"} / ${item.ema200 !== null ? item.ema200.toFixed(2) : "-"}`;

  const trendEl = document.getElementById("ind-trend");
  trendEl.textContent = item.trend || "-";
  trendEl.className = "ind-val " + getTrendClass(item.trend);

  const rsiEl = document.getElementById("ind-rsi");
  rsiEl.textContent = item.rsi !== null ? item.rsi.toFixed(2) : "-";
  rsiEl.style.color = item.rsi !== null ? (item.rsi >= 70 ? "var(--red)" : (item.rsi <= 35 ? "var(--green)" : "var(--text-strong)")) : "var(--text-strong)";

  document.getElementById("ind-macd").textContent = (item.macd !== null && item.macdSignal !== null) ? `${item.macd.toFixed(2)} / ${item.macdSignal.toFixed(2)} (${formatSigned(item.macdHist, 2)})` : "-";
  document.getElementById("ind-bb").textContent = item.bbState || "-";
  document.getElementById("ind-vol").textContent = item.volRatio !== null ? `${item.volRatio.toFixed(2)}x SMA20` : "-";
}

async function loadInteractiveChart(ticker) {
  const item = DATA.find(x => x.ticker === ticker);
  if (!item) return;
  updateRightPanelSummary(item);

  const chartContainer = document.getElementById("chart-div");
  chartContainer.innerHTML = '<div class="state" style="padding-top: 130px;"><div class="spin"></div>กำลังดึงกราฟแท่งเทียน 150 วัน + EMA + BB + RSI + MACD...</div>';

  let chartData = null;
  try {
    const { data } = await callWebAppApi(`action=candles&ticker=${encodeURIComponent(ticker)}`);
    if (data && data.ok && Array.isArray(data.candles) && data.candles.length > 0) chartData = data;
  } catch (err) {}

  if (SELECTED_TICKER !== ticker) return;
  LAST_CHART_API_DATA = chartData;
  renderSelectedChart();
}

function destroyChartInstances() {
  [CHART_INSTANCE, RSI_CHART_INSTANCE, MACD_CHART_INSTANCE].forEach(inst => {
    if (inst) { try { inst.remove(); } catch (e) {} }
  });
  CHART_INSTANCE = null;
  RSI_CHART_INSTANCE = null;
  MACD_CHART_INSTANCE = null;
}

function renderSelectedChart() {
  const item = DATA.find(x => x.ticker === SELECTED_TICKER);
  const container = document.getElementById("chart-div");
  if (!item || !container) return;
  destroyChartInstances();
  if (typeof LightweightCharts !== "undefined") drawTradingViewMultiPane(container, item, LAST_CHART_API_DATA);
  else drawHTMLCanvasFallback(container, item);
}

function drawTradingViewMultiPane(container, item, apiData) {
  container.innerHTML = "";

  const hasFullCandles = Boolean(apiData && apiData.ok && apiData.candles && apiData.candles.length > 0);
  const hasMacd = Boolean(hasFullCandles && apiData.macdSeries && apiData.macdSeries.length > 0);

  const p1Cap = document.createElement("div");
  p1Cap.className = "pane-caption";
  p1Cap.innerHTML = `<span>PRICE • EMA(20/50/200) • BB(20,2)</span><span>${hasFullCandles ? "150 วันทำการล่าสุด" : "ประวัติราคาปิด 20 วัน"}</span>`;
  container.appendChild(p1Cap);

  const candleDiv = document.createElement("div");
  candleDiv.style.width = "100%";
  candleDiv.style.height = hasMacd ? "230px" : "270px";
  container.appendChild(candleDiv);

  const p2Cap = document.createElement("div");
  p2Cap.className = "pane-caption";
  p2Cap.innerHTML = `<span>WILDER'S RSI (14)</span><span>OB 70 • Dip 35 • OS 30</span>`;
  container.appendChild(p2Cap);

  const rsiDiv = document.createElement("div");
  rsiDiv.style.width = "100%";
  rsiDiv.style.height = "95px";
  container.appendChild(rsiDiv);

  let macdDiv = null;
  if (hasMacd) {
    const p3Cap = document.createElement("div");
    p3Cap.className = "pane-caption";
    p3Cap.innerHTML = `<span>MACD (12, 26, 9)</span><span>MACD • Signal • Histogram</span>`;
    container.appendChild(p3Cap);

    macdDiv = document.createElement("div");
    macdDiv.style.width = "100%";
    macdDiv.style.height = "105px";
    container.appendChild(macdDiv);
  }

  const baseOptions = {
    layout: { background: { type: 'solid', color: THEME.bg }, textColor: THEME.text, fontFamily: THEME.font, fontSize: 11 },
    grid: { vertLines: { color: THEME.grid, style: 2 }, horzLines: { color: THEME.grid, style: 2 } },
    rightPriceScale: { borderColor: THEME.border },
    crosshair: { mode: 0 },
    timeScale: { borderColor: THEME.border, timeVisible: true }
  };

  CHART_INSTANCE = LightweightCharts.createChart(candleDiv, { ...baseOptions, timeScale: { ...baseOptions.timeScale, visible: !hasMacd } });
  RSI_CHART_INSTANCE = LightweightCharts.createChart(rsiDiv, { ...baseOptions, timeScale: { ...baseOptions.timeScale, visible: !hasMacd } });
  if (hasMacd && macdDiv) {
    MACD_CHART_INSTANCE = LightweightCharts.createChart(macdDiv, { ...baseOptions, timeScale: { ...baseOptions.timeScale, visible: true } });
  }

  const charts = [CHART_INSTANCE, RSI_CHART_INSTANCE, MACD_CHART_INSTANCE].filter(Boolean);
  let isSyncing = false;
  charts.forEach(src => {
    src.timeScale().subscribeVisibleLogicalRangeChange(range => {
      if (isSyncing || !range) return;
      isSyncing = true;
      charts.forEach(dst => { if (dst !== src) dst.timeScale().setVisibleLogicalRange(range); });
      isSyncing = false;
    });
  });

  let primarySeries = null;

  if (hasFullCandles) {
    if (SHOW_BB) {
      const bbUpperData = apiData.candles.filter(c => c.bbUpper !== null).map(c => ({ time: c.time, value: c.bbUpper }));
      const bbLowerData = apiData.candles.filter(c => c.bbLower !== null).map(c => ({ time: c.time, value: c.bbLower }));
      if (bbUpperData.length) CHART_INSTANCE.addLineSeries({ color: THEME.bbBorder, lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false }).setData(bbUpperData);
      if (bbLowerData.length) CHART_INSTANCE.addLineSeries({ color: THEME.bbBorder, lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false }).setData(bbLowerData);
    }

    if (SHOW_EMA) {
      const e20 = apiData.candles.filter(c => c.ema20 !== null).map(c => ({ time: c.time, value: c.ema20 }));
      const e50 = apiData.candles.filter(c => c.ema50 !== null).map(c => ({ time: c.time, value: c.ema50 }));
      const e200 = apiData.candles.filter(c => c.ema200 !== null).map(c => ({ time: c.time, value: c.ema200 }));
      if (e20.length) CHART_INSTANCE.addLineSeries({ color: THEME.ema20, lineWidth: 1.5, priceLineVisible: false, lastValueVisible: false }).setData(e20);
      if (e50.length) CHART_INSTANCE.addLineSeries({ color: THEME.ema50, lineWidth: 2, priceLineVisible: false, lastValueVisible: false }).setData(e50);
      if (e200.length) CHART_INSTANCE.addLineSeries({ color: THEME.ema200, lineWidth: 2, priceLineVisible: false, lastValueVisible: false }).setData(e200);
    }

    primarySeries = CHART_INSTANCE.addCandlestickSeries({
      upColor: THEME.up, downColor: THEME.down, borderVisible: false, wickUpColor: THEME.up, wickDownColor: THEME.down
    });
    primarySeries.setData(apiData.candles);

    const rsiLine = RSI_CHART_INSTANCE.addLineSeries({ color: THEME.rsiLine, lineWidth: 2, priceLineVisible: false });
    rsiLine.setData(apiData.rsiSeries || []);
    addRsiReferenceLines(RSI_CHART_INSTANCE, (apiData.rsiSeries && apiData.rsiSeries.length ? apiData.rsiSeries : apiData.candles).map(x => x.time));

    if (MACD_CHART_INSTANCE && hasMacd) {
      MACD_CHART_INSTANCE.addHistogramSeries({ priceLineVisible: false, lastValueVisible: false }).setData(
        apiData.macdSeries.filter(m => m.hist !== null).map(m => ({ time: m.time, value: m.hist, color: m.hist >= 0 ? "rgba(52, 211, 153, 0.55)" : "rgba(244, 63, 94, 0.55)" }))
      );
      MACD_CHART_INSTANCE.addLineSeries({ color: THEME.macdLine, lineWidth: 1.8, priceLineVisible: false, lastValueVisible: false }).setData(
        apiData.macdSeries.filter(m => m.macd !== null).map(m => ({ time: m.time, value: m.macd }))
      );
      MACD_CHART_INSTANCE.addLineSeries({ color: THEME.macdSignal, lineWidth: 1.5, priceLineVisible: false, lastValueVisible: false }).setData(
        apiData.macdSeries.filter(m => m.signal !== null).map(m => ({ time: m.time, value: m.signal }))
      );
    }
  } else {
    primarySeries = CHART_INSTANCE.addLineSeries({
      color: item.isBuyAlert ? THEME.up : (item.isSellAlert ? THEME.down : THEME.rsiLine), lineWidth: 2.2, priceLineVisible: true
    });
    const closes = item.closes && item.closes.length ? item.closes : (item.price ? [item.price] : [0]);
    const times = [];
    const closePoints = closes.map((val, idx) => {
      const d = new Date();
      d.setDate(d.getDate() - (closes.length - 1 - idx));
      const t = d.toISOString().split("T")[0];
      times.push(t);
      return { time: t, value: val };
    });
    primarySeries.setData(closePoints);

    const rsiLine = RSI_CHART_INSTANCE.addLineSeries({ color: THEME.rsiLine, lineWidth: 2, priceLineVisible: false });
    rsiLine.setData(times.map(t => ({ time: t, value: item.rsi !== null ? item.rsi : 50 })));
    addRsiReferenceLines(RSI_CHART_INSTANCE, times);
  }

  if (SHOW_SLTP && primarySeries) {
    if (item.stopLoss !== null) {
      primarySeries.createPriceLine({ price: item.stopLoss, color: THEME.down, lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: "SL (-1.5ATR)" });
    }
    if (item.target2R !== null) {
      primarySeries.createPriceLine({ price: item.target2R, color: THEME.up, lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: "TP (+2R)" });
    }
  }

  charts.forEach(c => c.timeScale().fitContent());
}

function addRsiReferenceLines(rsiChart, times) {
  if (!times || !times.length) return;
  rsiChart.addLineSeries({ color: THEME.ref70, lineWidth: 1, lineStyle: 1, priceLineVisible: false, lastValueVisible: false }).setData(times.map(t => ({ time: t, value: 70 })));
  rsiChart.addLineSeries({ color: THEME.ref35, lineWidth: 1, lineStyle: 2, priceLineVisible: false, lastValueVisible: false }).setData(times.map(t => ({ time: t, value: 35 })));
  rsiChart.addLineSeries({ color: THEME.ref30, lineWidth: 1, lineStyle: 1, priceLineVisible: false, lastValueVisible: false }).setData(times.map(t => ({ time: t, value: 30 })));
}

function drawHTMLCanvasFallback(container, item) {
  container.innerHTML = `<div style="height:360px;"><canvas id="fallback-canvas" width="420" height="360" style="width:100%;height:100%;"></canvas></div>`;
  const canvas = document.getElementById("fallback-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = THEME.bg;
  ctx.fillRect(0, 0, w, h);

  const closes = item.closes && item.closes.length > 1 ? item.closes : [item.price || 10, item.price || 10];
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const range = max - min === 0 ? 1 : max - min;

  ctx.beginPath();
  closes.forEach((val, i) => {
    const x = 30 + (i / (closes.length - 1)) * (w - 60);
    const y = 50 + (1 - (val - min) / range) * 220;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = item.isBuyAlert ? THEME.up : THEME.rsiLine;
  ctx.lineWidth = 2.4;
  ctx.stroke();
}

function initControls() {
  document.querySelectorAll(".filter-pill").forEach(pill => {
    pill.onclick = function() {
      const type = this.getAttribute("data-filter-type");
      const val = this.getAttribute("data-filter-value");
      document.querySelectorAll(`.filter-pill[data-filter-type="${type}"]`).forEach(p => p.classList.remove("active"));
      this.classList.add("active");
      ACTIVE_FILTERS[type] = val;
      applyFiltersAndRender();
    };
  });

  document.getElementById("q").oninput = () => applyFiltersAndRender();

  const bindToggle = (id, getter, setter) => {
    const btn = document.getElementById(id);
    btn.onclick = () => { setter(!getter()); btn.classList.toggle("active", getter()); renderSelectedChart(); };
  };
  bindToggle("toggle-ema", () => SHOW_EMA, v => { SHOW_EMA = v; });
  bindToggle("toggle-bb", () => SHOW_BB, v => { SHOW_BB = v; });
  bindToggle("toggle-sltp", () => SHOW_SLTP, v => { SHOW_SLTP = v; });

  document.getElementById("motion").onclick = () => toggleMotion(!MOTION);

  document.getElementById("btn-sync").onclick = async function() {
    const btn = this;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> กำลังซิงค์...`;
    btn.disabled = true;
    await loadData();
    btn.innerHTML = `<i class="fa-solid fa-rotate-right"></i> ดึงข้อมูล API`;
    btn.disabled = false;
  };

  document.getElementById("btn-refresh-sheet").onclick = async function() {
    const btn = this;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> กำลังสแกน 2 ปี...`;
    btn.disabled = true;

    try {
      const { data: json, mode } = await callWebAppApi("action=refresh");
      if (json && json.ok && Array.isArray(json.items)) {
        DATA = json.items.map(normalizeItem);
        document.getElementById("fallback-badge").classList.remove("show");
        setStatus(`อัปเดตและเชื่อมต่อสดผ่าน Web App (${mode.toUpperCase()})`, "ok");
        updateDashboard(json.updatedAt || new Date().toLocaleString("th-TH"));
        showModal({
          isError: false,
          title: "สแกนสัญญาณและอัปเดตแท็บ SIGNALS สำเร็จ",
          desc: "Google Apps Script ดึงข้อมูลย้อนหลัง 2 ปี คำนวณ EMA, RSI, MACD, BB, ATR, Volume และบันทึกค่าลงชีตเรียบร้อยแล้ว",
          count: json.count || DATA.length,
          updatedAt: json.updatedAt || new Date().toLocaleString("th-TH")
        });
      } else {
        showModal({
          isError: true,
          title: "เกิดข้อผิดพลาดจากสคริปต์หลังบ้าน",
          desc: (json && json.error) ? json.error : "ไม่พบข้อมูลตอบกลับจาก Web App กรุณาตรวจสอบสิทธิ์ชีตพอร์ตหลัก"
        });
      }
    } catch (err) {
      showModal({
        isError: true,
        title: "ไม่สามารถเชื่อมต่อ Web App URL ได้",
        desc: "กรุณาตรวจสอบการตั้งค่า Deploy > Web App ใน Apps Script ว่าตั้งค่า 'Who has access: Anyone' เรียบร้อยแล้ว"
      });
    }

    btn.innerHTML = `<i class="fa-solid fa-bolt"></i> สั่งสแกน &amp; อัปเดตชีต`;
    btn.disabled = false;
  };

  document.getElementById("modal-close-btn").onclick = closeSyncModal;
  document.getElementById("modal-ok-btn").onclick = closeSyncModal;
  document.getElementById("sync-modal").onclick = e => { if (e.target.id === "sync-modal") closeSyncModal(); };

  window.addEventListener("resize", () => {
    if (CHART_INSTANCE || RSI_CHART_INSTANCE || MACD_CHART_INSTANCE) renderSelectedChart();
  });
}

function showModal({ isError, title, desc, count, updatedAt }) {
  const titleEl = document.getElementById("modal-title");
  const descEl = document.getElementById("modal-desc");
  const guideBox = document.getElementById("modal-guide-box");

  titleEl.className = "modal-title" + (isError ? " err" : "");
  titleEl.innerHTML = `<i class="fa-solid ${isError ? 'fa-circle-exclamation' : 'fa-circle-check'}"></i> ${escapeHtml(title)}`;
  descEl.textContent = desc;

  if (isError) {
    guideBox.className = "guide-box err";
    guideBox.innerHTML = `<strong>คำแนะนำการตรวจสอบ:</strong><br>• เปิด Apps Script แล้วกด <code>Deploy &gt; Manage deployments</code><br>• ตรวจสอบว่าเลือก <code>Execute as: Me</code> และ <code>Who has access: Anyone</code>`;
  } else {
    guideBox.className = "guide-box";
    guideBox.innerHTML = `
      <strong>สรุปผลการสแกน:</strong><br>
      • ประมวลผลหุ้นถือครองจริง <code>${escapeHtml(count)}</code> รายการ<br>
      • บันทึกลงแท็บ <code>SIGNALS</code> เรียบร้อย<br>
      • อัปเดตล่าสุด: <span>${escapeHtml(updatedAt)}</span>
    `;
  }

  document.getElementById("sync-modal").classList.add("active");
}

function closeSyncModal() {
  document.getElementById("sync-modal").classList.remove("active");
}

/* ===================== FUNDAMENTAL TAB JS ===================== */
var fundData = [];
var selectedFundTicker = null;

function loadFundamentals() {
  var btn = document.getElementById('fund-scan-btn');
  var list = document.getElementById('fund-list');
  btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังโหลด...';
  list.innerHTML = '<div class="fund-loading"><div class="spin"></div><span>กำลังดึงข้อมูลจาก Yahoo Finance...</span></div>';
  document.getElementById('fund-detail').innerHTML = '<div class="fund-empty"><i class="fa-solid fa-hand-pointer"></i><span>เลือกหุ้นทางซ้ายเพื่อดูรายละเอียด</span></div>';

  fetchJsonp(WEB_APP_URL + '?action=fundamentals').then(function(d) {
    fundData = (d && d.items) ? d.items : [];
    window._fundData = fundData;
    fundData.sort(function(a,b){return (Number(b.moatScore)||0)-(Number(a.moatScore)||0);});
    renderFundList(fundData);
    var meta = document.getElementById('fund-meta');
    if (d && d.updatedAt) meta.textContent = 'อัปเดต: ' + d.updatedAt + '  (' + (d.count||0) + ' รายการ)';
    else meta.textContent = fundData.length + ' รายการ';
  }).catch(function(err) {
    list.innerHTML = '<div class="fund-loading" style="color:#f87171"><i class="fa-solid fa-triangle-exclamation" style="font-size:28px"></i><span>โหลดข้อมูลไม่สำเร็จ: ' + (err.message || err) + '</span></div>';
  }).finally(function() {
    btn.disabled = false; btn.innerHTML = '<i class="fa-solid fa-rotate-right"></i> สแกนข้อมูลพื้นฐาน';
  });
}

function verdictClass(v) {
  if (!v) return 'default';
  var m = { 'Strong Buy':'strong-buy','Speculative Buy':'spec-buy', 'High Priority Watch':'hp-watch','Monitor':'monitor', 'Fundamental Only':'fund-only' };
  return m[v] || 'default';
}

function moatDots(score, big) {
  var cls = big ? 'fd-dot-big' : 'fi-dot';
  var html = '';
  for (var i = 1; i <= 5; i++) html += '<span class="' + cls + (i <= score ? ' on' : ' off') + '"></span>';
  return html;
}

function fmt(v, suffix, dec) {
  if (v === null || v === undefined) return '<span class="na">N/A</span>';
  var n = Number(v).toFixed(dec || 2);
  var cls = '';
  if (suffix === '%' && v > 0) cls = ' class="pos"';
  if (suffix === '%' && v < 0) cls = ' class="neg"';
  return '<span' + cls + '>' + n + (suffix||'') + '</span>';
}

function renderFundList(items) {
  var list = document.getElementById('fund-list');
  if (!items || !items.length) {
    list.innerHTML = '<div class="fund-empty"><i class="fa-solid fa-inbox"></i><span>ไม่พบข้อมูล กรุณาสแกนข้อมูลพื้นฐานจาก Google Sheet ก่อนครับ</span></div>';
    return;
  }
  var html = '<div class="fund-list">';
  items.forEach(function(item) {
    var pri = item.priority || 'Normal';
    var priCls = (pri === 'P1' || pri === 'P2') ? pri.toLowerCase() : '';
    var vc = verdictClass(item.verdict);
    var shortVerdict = (item.verdict || 'Hold').replace('High Priority ', 'HP ').replace('Speculative ', 'Spec. ');
    html += '<div class="fund-item ' + priCls + '" id="fi-' + item.ticker.replace(/[:]/g,'_') + '" onclick="selectFundItem(this,\'' + item.ticker + '\')">';
    html += '<div class="fi-row1"><span class="fi-market">' + (item.market||'') + '</span><span class="fi-ticker">' + item.ticker + (item.type==='ETF'?' <span style="font-size:9px;background:#1e3a5f;color:#93c5fd;padding:1px 5px;border-radius:4px">ETF</span>':'')+'</span><span class="fi-pbadge ' + pri + '">' + pri + '</span><span class="fi-group">' + (item.group||'') + '</span></div>';
    html += '<div class="fi-row2"><span class="fi-moat-label">MOAT</span><span class="fi-moat-dots">' + moatDots(item.moatScore != null ? item.moatScore : 0, false) + '</span><span class="fi-moat-num">' + (item.moatScore != null ? item.moatScore : '—') + '/5</span><span class="fi-verdict ' + vc + '">' + shortVerdict + '</span></div></div>';
  });
  html += '</div>';
  list.innerHTML = html;
}

function selectFundItem(el, ticker) {
  document.querySelectorAll('.fund-item').forEach(function(x){ x.classList.remove('selected'); });
  el.classList.add('selected');
  selectedFundTicker = ticker;
  var item = fundData.find(function(d){ return d.ticker === ticker; });
  if (item) renderFundDetail(item);
}

function renderFundDetail(d) {
  var box = document.getElementById('fund-detail');
  var ms = d.moatScore != null ? d.moatScore : undefined;
  var vc = verdictClass(d.verdict);
  var mcls = 'w' + (ms != null ? Math.round(ms) : 0);

  var sigHtml = '';
  if (d.signal) {
    var sigColor = d.priority === 'P1' ? '#34d399' : (d.priority === 'P2' ? '#38bdf8' : 'var(--muted-2)');
    sigHtml = '<div class="fd-tech-row"><span class="fd-tech-label">สัญญาณเทคนิค</span><span style="font-size:13px;font-weight:700;color:' + sigColor + '">' + d.signal + '</span>' + (d.priority ? '<span class="fi-pbadge ' + d.priority + '" style="margin-left:6px">' + d.priority + '</span>' : '') + '</div>';
  }

  var passed  = (d.moatPassed  || []).map(function(t){ return '<span class="fd-moat-tag pass">' + t + '</span>'; }).join('');
  var missing = (d.moatMissing || []).map(function(t){ return '<span class="fd-moat-tag miss">✗ ' + t + '</span>'; }).join('');

  // ETF fields: backend เก็บแบบ camelCase แต่ parseETF() สร้างแบบ snake_case — รับได้ทั้งคู่
  var pick = function(a, b){ return d[a] != null ? d[a] : d[b]; };
  var etfR1  = pick('return1y',  'return_1y');
  var etfC1  = pick('cat1y',     'cat_1y');
  var etfR3  = pick('return3y',  'return_3y');
  var etfC3  = pick('cat3y',     'cat_3y');
  var etfYtd = pick('returnYtd', 'return_ytd');

  box.innerHTML =
    '<div class="fd-header"><div class="fd-ticker">' + d.ticker + '<span style="font-size:14px;font-weight:400;color:var(--muted);margin-left:10px">' + (d.market||'') + ' · ' + (d.group||'') + '</span></div><div class="fd-badges"><span class="fd-verdict-badge ' + vc + '">' + (d.verdict || 'Hold') + '</span></div><div class="fd-updated">อัปเดต: ' + (d.updatedAt || '—') + '</div></div>' +
    '<div class="fd-moat-block"><div class="fd-moat-top"><span class="fd-moat-score-big ' + mcls + '">' + (ms != null ? ms : '—') + '</span><div><div style="font-size:11px;color:var(--muted)">MOAT Score</div><div class="fd-moat-level">' + (d.moatLevel || 'N/A') + '</div></div><div class="fd-moat-dots-big">' + moatDots(ms != null ? ms : 0, true) + '</div></div><div class="fd-moat-tags">' + passed + missing + '</div></div>' +
    (d.type==='ETF' ?
      '<div class="fd-section"><div class="fd-section-title">PERFORMANCE</div><div class="fd-metrics">' +
        '<div class="fd-metric"><div class="fd-metric-label">1Y Return</div><div class="fd-metric-value" style="color:' + (etfR1>0?'#4ade80':'#f87171') + '">' + fmt(etfR1,'%',1) + '</div></div>' +
        '<div class="fd-metric"><div class="fd-metric-label">vs Cat 1Y</div><div class="fd-metric-value">' + fmt(etfC1,'%',1) + '</div></div>' +
        '<div class="fd-metric"><div class="fd-metric-label">3Y Return</div><div class="fd-metric-value" style="color:' + (etfR3>0?'#4ade80':'#f87171') + '">' + fmt(etfR3,'%',1) + '</div></div>' +
        '<div class="fd-metric"><div class="fd-metric-label">vs Cat 3Y</div><div class="fd-metric-value">' + fmt(etfC3,'%',1) + '</div></div>' +
        '<div class="fd-metric"><div class="fd-metric-label">YTD</div><div class="fd-metric-value">' + fmt(etfYtd,'%',1) + '</div></div>' +
      '</div><div style="font-size:11px;color:var(--dim);padding:4px 0">Category: ' + (d.category||'—') + '</div></div>'
    :
      '<div class="fd-section"><div class="fd-section-title">Valuation</div><div class="fd-metrics"><div class="fd-metric"><div class="fd-metric-label">P/E</div><div class="fd-metric-value">' + fmt(d.pe,'x',1) + '</div></div><div class="fd-metric"><div class="fd-metric-label">P/E Forward</div><div class="fd-metric-value">' + fmt(d.peForward,'x',1) + '</div></div><div class="fd-metric"><div class="fd-metric-label">P/B</div><div class="fd-metric-value">' + fmt(d.pb,'x',1) + '</div></div><div class="fd-metric"><div class="fd-metric-label">EV/EBITDA</div><div class="fd-metric-value">' + fmt(d.evEbitda,'x',1) + '</div></div><div class="fd-metric"><div class="fd-metric-label">Beta</div><div class="fd-metric-value">' + fmt(d.beta,'',2) + '</div></div></div></div>' +
    '<div class="fd-section"><div class="fd-section-title">Profitability</div><div class="fd-metrics"><div class="fd-metric"><div class="fd-metric-label">ROE</div><div class="fd-metric-value">' + fmt(d.roe,'%',1) + '</div></div><div class="fd-metric"><div class="fd-metric-label">ROA</div><div class="fd-metric-value">' + fmt(d.roa,'%',1) + '</div></div><div class="fd-metric"><div class="fd-metric-label">Gross Margin</div><div class="fd-metric-value">' + fmt(d.grossMargin,'%',1) + '</div></div><div class="fd-metric"><div class="fd-metric-label">Op. Margin</div><div class="fd-metric-value">' + fmt(d.opMargin,'%',1) + '</div></div><div class="fd-metric"><div class="fd-metric-label">Net Margin</div><div class="fd-metric-value">' + fmt(d.netMargin,'%',1) + '</div></div></div></div>' +
    '<div class="fd-section"><div class="fd-section-title">Risk</div><div class="fd-metrics"><div class="fd-metric"><div class="fd-metric-label">D/E Ratio</div><div class="fd-metric-value">' + fmt(d.deRatio,'x',2) + '</div></div><div class="fd-metric"><div class="fd-metric-label">Current Ratio</div><div class="fd-metric-value">' + fmt(d.currentRatio,'x',2) + '</div></div></div></div>' +
    '<div class="fd-section"><div class="fd-section-title">Growth (YoY)</div><div class="fd-metrics"><div class="fd-metric"><div class="fd-metric-label">Revenue</div><div class="fd-metric-value">' + fmt(d.revGrowth,'%',1) + '</div></div><div class="fd-metric"><div class="fd-metric-label">EPS Growth</div><div class="fd-metric-value">' + fmt(d.epsGrowth,'%',1) + '</div></div></div></div>' +
    (d.divYield !== null ? '<div class="fd-section"><div class="fd-section-title">Dividend</div><div class="fd-metrics"><div class="fd-metric"><div class="fd-metric-label">Yield</div><div class="fd-metric-value">' + fmt(d.divYield,'%',2) + '</div></div><div class="fd-metric"><div class="fd-metric-label">Payout</div><div class="fd-metric-value">' + fmt(d.payoutRatio,'%',1) + '</div></div></div></div>' : '')) +
    (sigHtml ? '<div class="fd-section"><div class="fd-section-title">Technical Signal</div>' + sigHtml + '</div>' : '');
}

function switchPageTab(tabId, btn) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.page-tab').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + tabId).classList.add('active');
  btn.classList.add('active');
  if (tabId === 'ipo') {
    var fr = document.getElementById('ipo-frame');
    if (fr && !fr.src) fr.src = 'MyAssets_IPO.html';
  }
  if (tabId === 'holyshit') {
    var fr2 = document.getElementById('holyshit-frame');
    if (fr2 && !fr2.src) fr2.src = 'MyAssets_HolyShit.html';
  }
  if (tabId === 'fundamental') {
    var t = window._fpTicker || SELECTED_TICKER || null;
    if (t) setTimeout(function(){ fpOpen(t); }, 80);
  }
}

/* ===================== FUNDAMENTAL PASTE ENGINE v9.5 ===================== */
function fpOpen(ticker) {
  if (!ticker) return;
  var badge = document.getElementById('fpbadge');
  if (badge) {
    var item = DATA.find(function(d){ return d.ticker === ticker; });
    badge.textContent = ticker + (item ? ' (' + (item.market||'') + ')' : '');
  }
  window._fpParsed = null;
  var sb = document.getElementById('fpsave'); if (sb) { sb.style.display = 'none'; sb.disabled = false; sb.textContent = 'บันทึก'; }
  var dd = document.getElementById('fpdiff'); if (dd) { dd.style.display='none'; dd.innerHTML=''; }
  var ff = document.getElementById('fpfantong'); if (ff) { ff.style.display='none'; ff.innerHTML=''; }
  var ta = document.getElementById('fparea'); if (ta) { ta.value=''; ta.focus(); }
}

function _numRaw(s) {
  if (!s) return null; s = String(s).replace(/,/g,'').trim();
  if (!s||s==='-'||s==='N/A') return null;
  var m=s.match(/([\d.]+)\s*([TBMKtbmk]?)/); if (!m) return null;
  var n=parseFloat(m[1]),u=m[2].toUpperCase();
  if(u==='T')n*=1e12;else if(u==='B')n*=1e9;else if(u==='M')n*=1e6;
  return isNaN(n)?null:n;
}
function _pct(s){if(!s)return null;var n=parseFloat(String(s).replace('%','').replace(',','').trim());return isNaN(n)?null:n;}
function _after(text,label){var idx=text.indexOf(label);if(idx===-1)return null;var rest=text.slice(idx+label.length);var m=rest.match(/^\s*\n+([^\n]+)/);return m?m[1].trim():null;}
function _thDate(str){if(!str)return null;var M={'ม.ค.':1,'ก.พ.':2,'มี.ค.':3,'เม.ย.':4,'พ.ค.':5,'มิ.ย.':6,'ก.ค.':7,'ส.ค.':8,'ก.ย.':9,'ต.ค.':10,'พ.ย.':11,'ธ.ค.':12};var m=str.match(/(\d{1,2})\s+([^\s]+)\s+(\d{4})/);if(!m)return null;var d=parseInt(m[1]),mon=M[m[2]],y=parseInt(m[3])-543;if(!mon)return null;return y+'-'+String(mon).padStart(2,'0')+'-'+String(d).padStart(2,'0');}
function parseUS(text){var dm=text.match(/As of\s+([\d/]+)/),d='';if(dm){var pts=dm[1].split('/');if(pts.length===3)d=pts[2]+'-'+String(pts[0]).padStart(2,'0')+'-'+String(pts[1]).padStart(2,'0');}var deRaw=_pct(_after(text,'Total Debt/Equity (mrq)'));return{market:'US',as_of_date:d,market_cap:_after(text,'Market Cap'),pe:_numRaw(_after(text,'Trailing P/E')),pe_forward:_numRaw(_after(text,'Forward P/E')),pb:_numRaw(_after(text,'Price/Book (mrq)')),net_margin:_pct(_after(text,'Profit Margin')),roa:_pct(_after(text,'Return on Assets (ttm)')),roe:_pct(_after(text,'Return on Equity (ttm)')),de_ratio:(deRaw!=null?Math.round(deRaw*100)/10000:null),eps:_numRaw(_after(text,'Diluted EPS (ttm)')),gross_margin:null,div_yield:null};}
function parseTH(text){var dateStr=(text.match(/ข้อมูล ณ วันที่[^\n]*/))||[''];var d=_thDate(dateStr[0]);var low52=null,high52=null;var rm=text.match(/ต่ำสุด\n([\d,.]+)\n([\d,.]+)\nสูงสุด/);if(rm){low52=_numRaw(rm[1]);high52=_numRaw(rm[2]);}return{market:'TH',as_of_date:d,market_cap:_after(text,'มูลค่าหลักทรัพย์ตามราคาตลาด (ล้านบาท)'),pe:_numRaw(_after(text,'P/E (เท่า)')),pe_forward:null,pb:_numRaw(_after(text,'P/BV (เท่า)')),net_margin:_pct(_after(text,'อัตรากำไรสุทธิ (%)')),gross_margin:_pct(_after(text,'อัตรากำไรขั้นต้น (%)')),roa:_pct(_after(text,'ROA (%)')),roe:_pct(_after(text,'ROE (%)')),de_ratio:_numRaw(_after(text,'อัตราส่วนหนี้สินต่อส่วนของผู้ถือหุ้น (เท่า)')),eps:_numRaw(_after(text,'กำไร (บาท / หุ้น)')),div_yield:_pct(_after(text,'อัตราตอบแทนเงินปันผล (% ต่อปี)')),low52:low52,high52:high52};}
function parseETF(text){
  var dm=text.match(/as of\s+([\d\/]+)/i),d='';
  if(dm){var pts=dm[1].split('/');if(pts.length===3)d=pts[2]+'-'+String(pts[0]).padStart(2,'0')+'-'+String(pts[1]).padStart(2,'0');}
  var catM=text.match(/Category is ([^.\n]+)/),category=catM?catM[1].trim():'';
  var ytdM=text.match(/YTD Return[\s\S]{0,40}?([-\d.]+)%[\s\S]{0,40}?Category[\s\S]{0,40}?([-\d.]+)%/);
  var r1yM=text.match(/1-Year Return[\s\S]{0,40}?([-\d.]+)%[\s\S]{0,40}?Category[\s\S]{0,40}?([-\d.]+)%/);
  var r3yM=text.match(/3-Year Return[\s\S]{0,40}?([-\d.]+)%[\s\S]{0,40}?Category[\s\S]{0,40}?([-\d.]+)%/);
  return{market:'US',type:'ETF',as_of_date:d,category:category,
    return_ytd:ytdM?parseFloat(ytdM[1]):null,cat_ytd:ytdM?parseFloat(ytdM[2]):null,
    return_1y:r1yM?parseFloat(r1yM[1]):null,cat_1y:r1yM?parseFloat(r1yM[2]):null,
    return_3y:r3yM?parseFloat(r3yM[1]):null,cat_3y:r3yM?parseFloat(r3yM[2]):null,
    pe:null,pb:null,beta:null,eps:null,div_yield:null,pe_forward:null,
    roe:null,roa:null,net_margin:null,gross_margin:null,de_ratio:null};
}
function fpMoatETF(p){
  var ps=[],ms=[];function chk(c,l){(c?ps:ms).push(l);}
  chk(p.return_1y!=null&&p.return_1y>0,'1Y Return > 0%');
  chk(p.return_1y!=null&&p.cat_1y!=null&&p.return_1y>p.cat_1y,'1Y > Category');
  chk(p.return_3y!=null&&p.return_3y>0,'3Y Return > 0%');
  chk(p.return_3y!=null&&p.cat_3y!=null&&p.return_3y>p.cat_3y,'3Y > Category');
  chk(p.return_3y!=null&&p.return_3y>5,'3Y Return > 5%');
  var s=ps.length;
  return{score:s,level:s>=4?'Wide':s>=3?'Narrow':s>=2?'Mixed':'Weak',passed:ps,missing:ms};
}
function fpParse(text){
  if(text.indexOf('Performance Overview')>-1&&text.indexOf('Trailing returns')>-1)return parseETF(text);
  if(text.indexOf('Valuation Measures')>-1||text.indexOf('Market Cap')>-1)return parseUS(text);
  if(text.indexOf('สถิติสำคัญ')>-1||text.indexOf('มูลค่าหลักทรัพย์')>-1)return parseTH(text);
  return null;
}
function fpMoat(p,beta){var dy=p.div_yield,b=beta||0,ps=[],ms=[];function chk(c,l){(c?ps:ms).push(l);}chk(p.eps!=null&&p.eps>0,'EPS > 0');chk(p.pe!=null&&p.pe>0&&p.pe<=25,'P/E ≤ 25x');chk(b>0&&b<1.0,'Beta < 1.0');chk(p.pb!=null&&p.pb>0&&p.pb<=3,'P/B ≤ 3x');chk(dy!=null&&dy>=1,'Div Yield ≥ 1%');var s=ps.length;return{score:s,level:s>=4?'Wide':s>=3?'Narrow':s>=2?'Mixed':'Weak',passed:ps,missing:ms};}

function fpProcess() {
  var text=(document.getElementById('fparea').value||'').trim();
  if(!text){alert('กรุณาวางข้อมูลก่อนครับ');return;}
  var parsed=fpParse(text);
  if(!parsed){alert('ไม่สามารถตรวจจับรูปแบบ Settrade / Yahoo Finance ได้');return;}
  var badge=document.getElementById('fpbadge');
  var ticker=(badge?badge.textContent.split(' ')[0]:'')||SELECTED_TICKER||'';
  parsed.ticker=ticker;
  var existing=(window._fundData||[]).find(function(x){return String(x.ticker||'').toUpperCase()===String(ticker).toUpperCase();})||{};
  var moat=(parsed.type==='ETF')?fpMoatETF(parsed):fpMoat(parsed,existing.beta||0);
  parsed._moat=moat;
  window._fpParsed=parsed;
  fpShowDiff(existing,parsed,moat);
  var sb=document.getElementById('fpsave');
  if(sb){sb.style.display='';sb.disabled=false;sb.textContent='บันทึก';}
}

function fpShowDiff(existing,parsed,moat){
  var isETF=parsed&&parsed.type==='ETF';
  var LABELS=isETF
    ?{return_1y:'1Y Return %',return_3y:'3Y Return %',return_ytd:'YTD %',cat_1y:'Cat 1Y %',cat_3y:'Cat 3Y %',category:'Category',as_of_date:'As of'}
    :{pe:'P/E',pe_forward:'P/E Fwd',pb:'P/B',beta:'Beta',roe:'ROE %',roa:'ROA %',net_margin:'Net Margin %',gross_margin:'Gross Margin %',de_ratio:'D/E',eps:'EPS',div_yield:'Div Yield %',as_of_date:'As of'};
  var fv=function(v){return(v==null||v==='')?'—':v;};
  var rows='';
  Object.keys(LABELS).forEach(function(k){var ov=fv(existing[k]),nv=fv(parsed[k]),same=String(ov)===String(nv);rows+='<div class="fdiff-row"><span class="fdiff-label">'+LABELS[k]+'<\/span>'+(same?'<span class="fdiff-same">'+ov+'<\/span>':'<span class="fdiff-old">'+ov+'<\/span><span style="color:var(--muted);margin:0 4px">→<\/span><span class="fdiff-new">'+nv+'<\/span>')+'<\/div>';});
  var bar='';for(var i=1;i<=5;i++)bar+=(i<=moat.score?'█':'░');
  var area=document.getElementById('fpdiff');
  area.innerHTML='<div class="fdiff-wrap"><div style="font-size:11px;color:var(--muted);margin-bottom:6px">ตรวจสอบ — '+parsed.market+' · '+parsed.ticker+' · As of '+(parsed.as_of_date||'?')+'<\/div>'+rows+'<div style="margin-top:8px;font-size:12px;color:var(--muted)">MOAT: <strong style="color:var(--accent)">'+moat.score+'/5<\/strong> '+bar+' '+moat.level+' — '+moat.passed.join(', ')+'<\/div><\/div>';
  area.style.display='';
}

function fpSave() {
  if(!window._fpParsed)return;
  var sb=document.getElementById('fpsave');if(sb){sb.disabled=true;sb.textContent='กำลังบันทึก...';}
  var payload=Object.assign({},window._fpParsed);delete payload._moat;
  fetchJsonp(WEB_APP_URL+'?action=savefundamental&payload='+encodeURIComponent(JSON.stringify(payload)))
    .then(function(res){
      if(!res||!res.ok)throw new Error(res&&res.error?res.error:'save failed');
      if(sb)sb.textContent='บันทึกแล้ว ✓';
      if(window._fundData){var idx=window._fundData.findIndex(function(x){return String(x.ticker||'').toUpperCase()===String(payload.ticker||'').toUpperCase();});var ni=Object.assign({},window._fundData[idx]||{},{moatScore:window._fpParsed._moat.score,moatLevel:window._fpParsed._moat.level,moatPassed:window._fpParsed._moat.passed,moatMissing:window._fpParsed._moat.missing,pe:payload.pe,pb:payload.pb,roe:payload.roe,roa:payload.roa,netMargin:payload.net_margin,deRatio:payload.de_ratio,eps:payload.eps,divYield:payload.div_yield});if(idx>-1)window._fundData[idx]=ni;else window._fundData.push(ni);}
      fpFanTong(window._fpParsed._moat,payload.ticker);
      /* ตรวจซ้ำว่าข้อมูลลงชีตจริง (กันเคส BE ตอบ ok แต่ข้อมูลไม่เปลี่ยน) */
      fetchJsonp(WEB_APP_URL+'?action=fundamentals&_='+Date.now()).then(function(d){
        var it=((d&&d.items)||[]).find(function(x){return String(x.ticker||'').toUpperCase()===String(payload.ticker||'').toUpperCase();});
        var saved=it&&(it.roe!=null||it.return1y!=null||it.pe!=null);
        if(!saved){if(sb){sb.disabled=false;sb.textContent='บันทึก';}alert('BE ตอบว่าบันทึกแล้ว แต่ข้อมูลในชีตยังไม่เปลี่ยน\nกรุณากด Ctrl+F5 แล้วบันทึกใหม่');}
      }).catch(function(){});
    })
    .catch(function(err){if(sb){sb.disabled=false;sb.textContent='บันทึก';}alert('บันทึกไม่สำเร็จ: '+(err.message||err));});
}

function fpFanTong(moat,ticker){
  var fa=document.getElementById('fpfantong');if(!fa)return;
  var ti=DATA.find(function(d){return String(d.ticker||'').toUpperCase()===String(ticker||'').toUpperCase();});
  var techOk=ti&&(ti.isBuyAlert||(ti.buySig||0)>=3);
  var moatOk=moat&&moat.score>=3;
  if(!moatOk||!techOk){var r=[];if(!moatOk)r.push('MOAT '+(moat?moat.score:0)+'/5 < 3');if(!techOk)r.push('Technical ยังไม่ถึง Pending');fa.innerHTML='<div style="font-size:11px;color:var(--muted);padding:4px 0">ฟันธงยังไม่ครบ: '+r.join(' · ')+'<\/div>';fa.style.display='';return;}
  var old=(window._fundData||[]).find(function(x){return String(x.ticker||'').toUpperCase()===String(ticker||'').toUpperCase();});
  var oldS=old?(Number(old.moatScore)||0):moat.score;
  var trend=moat.score>oldS?'Recovering':moat.score<oldS?'Declining':'Stable';
  var isW=trend==='Declining';
  window._fpPayload={ticker:ticker,market:(ti||{}).market||'',moatScore:moat.score,moatLevel:moat.level,moatPassed:moat.passed,signal:(ti||{}).signal||'',priority:(ti||{}).priority||'',entry:(ti||{}).price||'',sl:(ti||{}).stopLoss||'',tp:(ti||{}).target2R||''};
  fa.innerHTML='<button class="ffantong '+(isW?'warn':'ok')+'" onclick="fpSendAlert(this)">ฟันธง — '+ticker+' | MOAT '+moat.score+'/5 '+moat.level+(isW?' ⚠ Declining':'')+' | '+((ti||{}).signal||'')+'<\/button><div style="font-size:11px;color:var(--muted);margin-top:4px">Trend: '+trend+' ('+oldS+'→'+moat.score+')<\/div>';
  fa.style.display='';
}

function fpSendAlert(btn){
  var p=window._fpPayload;if(!p)return;
  fetchJsonp(WEB_APP_URL+'?action=sendfantong&payload='+encodeURIComponent(JSON.stringify(p)))
    .then(function(){if(btn)btn.textContent='ส่ง Telegram แล้ว ✓';})
    .catch(function(err){alert('ส่งไม่สำเร็จ: '+(err.message||err));});
}

initMotionEngine();
initControls();
toggleMotion(MOTION);
loadData();
