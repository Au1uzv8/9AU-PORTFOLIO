/* MyAssets_IPO.js — extracted from MyAssets_IPO.html */
/* ----------------------------------------------------------------
   MyAssets_IPO.html — IPO Base-Building Alert
   FE Version : v1.0.4
   BE Version  : v9.4.0
   วันที่       : 30 พ.ย. 2569
   Logic       : C1-C6 Buy on Dip (Fibonacci + Volume Dry-up)
                 Auto-scan ทุก 15 นาที | Telegram ผ่าน Code.gs
   Sidebar Sort: ZONE ก่อน แล้วตามด้วย TRIGGER > SETUP > WATCH > NONE > INVALID
                 ภายในระดับเดียวกันเรียงตามความลึกของราคาย่อ (dd) มากไปน้อย แล้วตามด้วย ticker
---------------------------------------------------------------- */

// ── CONFIG ───────────────────────────────────────────────────────
const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbw_P74pybIzkQ0SSa0RuO8lFgjbgDh5KSerIoL9NcNR1IVAOJ0Jyz3Vb4-khVlsEfNN/exec';

const P = {
  peakWin    : 40,    // แท่งแรกหลัง IPO สำหรับหา Initial Max
  rsiP       : 9,     // RSI Period
  rsiLB      : 10,    // RSI Lookback (C3)
  rsiOS      : 30,    // RSI Oversold
  rsiCF      : 35,    // RSI Confirm (ม้วนหัวกลับ)
  fibMin     : 0.50,  // Fib 50%
  fibDeep    : 0.618, // Fib 61.8%
  mf         : 12,    // MACD Fast
  ms         : 26,    // MACD Slow
  mg         : 9,     // MACD Signal
  piv        : 3,     // Pivot wing
  divSrc     : 'macd',// 'macd' | 'hist'
  volSmaSht  : 5,
  volSmaLng  : 30,
  volDryRatio: 0.60,
  volDryWin  : 15,
  volExpMin  : 1.5
};

const SCAN_MIN  = 15;
const LS_KEY    = '9AU_IPO_STATE_v2';
const LV_COLORS = { WATCH:'#fbbf24', ZONE:'#fb923c', SETUP:'#60a5fa', TRIGGER:'#4ade80', INVALID:'#f87171', NONE:'#9ca3af' };
const RANK      = { NONE:0, WATCH:1, ZONE:2, SETUP:3, TRIGGER:4, INVALID:-1 };

const SIDEBAR_LEVEL_ORDER = {
  TRIGGER: 0,
  SETUP  : 1,
  ZONE   : 2,
  WATCH  : 3,
  NONE   : 4,
  INVALID: 5
};

const SIDEBAR_TIE_BREAKER = 'drawdown';

// ── STATE ────────────────────────────────────────────────────────
let IPO_LIST    = [];        // [{cat, ticker, ipoPrice, ipoDate}]
let BE_STATE    = {};        // v9.7.65 — ระดับจาก BE (แหล่งจริง) {ticker: {level, dd, ...}}
let TK_STATE    = {};        // {SPCX: {level, prevLevel, ts, dd, note}}
let BARS_CACHE  = {};        // {SPCX: [...candles]}
let SELECTED    = null;
let C_MAIN = null, C_RSI = null, C_MACD = null;
let SCAN_TIMER  = null;
let CD_TIMER    = null;
let NEXT_SCAN   = 0;

// ── MATH ─────────────────────────────────────────────────────────

function ema(arr, period) {
  const k = 2 / (period + 1);
  const out = new Array(arr.length).fill(null);
  if (arr.length < period) return out;
  let val = 0;
  for (let i = 0; i < period; i++) val += arr[i];
  val /= period;
  out[period - 1] = val;
  for (let i = period; i < arr.length; i++) {
    val = arr[i] * k + val * (1 - k);
    out[i] = val;
  }
  return out;
}

function rsi(closes, period) {
  const out = new Array(closes.length).fill(null);
  if (closes.length <= period) return out;
  let g = 0, l = 0;
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1];
    if (d > 0) g += d; else l -= d;
  }
  let ag = g / period, al = l / period;
  out[period] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
  for (let i = period + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    ag = (ag * (period - 1) + (d > 0 ? d : 0)) / period;
    al = (al * (period - 1) + (d < 0 ? -d : 0)) / period;
    out[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
  }
  return out;
}

function macd(closes, f, s, g) {
  const ef = ema(closes, f);
  const es = ema(closes, s);
  const ml = closes.map((_, i) => (ef[i] !== null && es[i] !== null) ? ef[i] - es[i] : null);

  const firstV = ml.findIndex(v => v !== null);
  const sl = new Array(closes.length).fill(null);
  const hl = new Array(closes.length).fill(null);

  if (firstV >= 0) {
    const mlVals = ml.slice(firstV).map(v => v !== null ? v : 0);
    const sigEma = ema(mlVals, g);
    for (let i = 0; i < sigEma.length; i++) {
      if (sigEma[i] !== null) {
        const idx = firstV + i;
        sl[idx] = sigEma[i];
        hl[idx] = (ml[idx] !== null) ? ml[idx] - sigEma[i] : null;
      }
    }
  }
  return { macd: ml, signal: sl, hist: hl };
}

function sma(arr, period) {
  const out = new Array(arr.length).fill(null);
  for (let i = period - 1; i < arr.length; i++) {
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) sum += (arr[j] || 0);
    out[i] = sum / period;
  }
  return out;
}

function pivotLows(bars, wing) {
  const pivs = [];
  for (let i = wing; i < bars.length - wing; i++) {
    let ok = true;
    for (let j = 1; j <= wing; j++) {
      if (bars[i - j].low > bars[i].low || bars[i + j].low > bars[i].low) { ok = false; break; }
    }
    if (ok) pivs.push(i);
  }
  return pivs;
}

// ── C1-C6 ENGINE ─────────────────────────────────────────────────

function evaluate(bars, ipoPrice) {
  const N      = bars.length;
  const closes = bars.map(b => b.close);
  const vols   = bars.map(b => b.volume || 0);
  const last   = N - 1;
  const price  = closes[last];

  const winN = Math.min(P.peakWin, N);
  let pkIdx = 0;
  for (let i = 1; i < winN; i++) if (bars[i].high > bars[pkIdx].high) pkIdx = i;
  const initMax = bars[pkIdx].high;

  const c1 = ipoPrice > 0 && price < ipoPrice;

  /* v9.7.64 — ใช้สูตรเดียวกับ BE และโมเดลต้นทาง: fib = initMax × (1 − p)
     ของเดิมใช้ (initMax − ipoPrice) เป็นช่วง ทำให้ระดับตื้นกว่า BE มาก */
  const dd         = initMax > 0 ? (initMax - price) / initMax : 0;
  const fib50      = initMax * (1 - P.fibMin);
  const fib618     = initMax * (1 - P.fibDeep);
  const c2EdgeCase = ipoPrice > 0 && price <= ipoPrice;   /* ใช้แสดงผลเท่านั้น */
  const c2         = ipoPrice > 0 && dd >= P.fibMin;

  const rsiArr  = rsi(closes, P.rsiP);
  const rNow    = rsiArr[last];
  const rPrev   = rsiArr[last - 1];
  const recentOS = rsiArr.slice(Math.max(0, N - P.rsiLB)).some(v => v !== null && v < P.rsiOS);
  const c3 = recentOS && rNow !== null && rNow > P.rsiCF && rNow > rPrev;

  const md      = macd(closes, P.mf, P.ms, P.mg);
  const src     = P.divSrc === 'hist' ? md.hist : md.macd;
  const pivs    = pivotLows(bars, P.piv).filter(i => i > pkIdx);
  let c4 = false, divInfo = 'ยังไม่พบ Pivot Low ครบ 2 จุด', lastPivotLow = null;

  if (pivs.length >= 2) {
    const a = pivs[pivs.length - 2], b = pivs[pivs.length - 1];
    lastPivotLow = bars[b].low;
    const lowerLow  = bars[b].low < bars[a].low;
    const higherMom = src[b] !== null && src[a] !== null && src[b] > src[a];
    const fresh     = last - b <= P.piv + 5;
    c4 = lowerLow && higherMom && fresh;
    divInfo = `Low ${bars[a].low.toFixed(2)} → ${bars[b].low.toFixed(2)} | ${P.divSrc === 'hist' ? 'Hist' : 'MACD'} ${(src[a] || 0).toFixed(3)} → ${(src[b] || 0).toFixed(3)}${fresh ? '' : ' (เก่าเกิน)'}`;
  } else if (pivs.length === 1) {
    lastPivotLow = bars[pivs[0]].low;
    divInfo = 'มี Pivot Low 1 จุด — รอจุดที่ 2';
  }

  const recentLow = Math.min(...bars.slice(-3).map(b => b.low));
  const priorLow  = Math.min(...bars.slice(Math.max(0, N - 13), N - 3).map(b => b.low));
  const c5 = recentLow >= priorLow && price > closes[last - 1];

  const smaShort = sma(vols, P.volSmaSht);
  const smaLong  = sma(vols, P.volSmaLng);
  let c6 = false, volInfo = 'ข้อมูล Volume ไม่เพียงพอ';

  if (smaLong[last] !== null && smaShort[last] !== null) {
    const winStart = Math.max(P.volSmaLng - 1, last - P.volDryWin);
    let hadDry = false, minRatio = Infinity;
    for (let i = winStart; i < last; i++) {
      if (smaShort[i] !== null && smaLong[i] !== null && smaLong[i] > 0) {
        const ratio = smaShort[i] / smaLong[i];
        if (ratio < minRatio) minRatio = ratio;
        if (ratio <= P.volDryRatio) { hadDry = true; }
      }
    }
    const lastVol = vols[last];
    const hasExp  = smaShort[last] > 0 && lastVol >= P.volExpMin * smaShort[last];
    const expMult = smaShort[last] > 0 ? (lastVol / smaShort[last]).toFixed(2) : '?';
    const ratioStr = isFinite(minRatio) ? (minRatio * 100).toFixed(1) + '%' : 'N/A';
    c6 = hadDry && hasExp;
    volInfo = `SMA5/SMA30 ต่ำสุด ${ratioStr} (เกณฑ์ ≤ ${P.volDryRatio * 100}%) · Vol แท่งล่าสุด ${expMult}x (ต้อง ≥ ${P.volExpMin}x)`;
  }

  let level = 'NONE';
  if (!ipoPrice) level = 'NONE';
  else if (c1) level = 'WATCH';
  if (c1 && c2) level = 'ZONE';
  if (c1 && c2 && (c3 || c4)) level = 'SETUP';
  if (c1 && c2 && c3 && c4 && c5 && c6) level = 'TRIGGER';

  return {
    level, price, ipoPrice, initMax, pkIdx, dd, fib50, fib618,
    c1, c2, c2EdgeCase, c3, c4, c5, c6,
    rNow, rPrev, recentOS, divInfo, volInfo, pivs, lastPivotLow,
    rsiArr, macdObj: md
  };
}

// ── API ───────────────────────────────────────────────────────────

async function api(params) {
  /* v9.7.68 — แนบ token เสมอ ถ้ามี
     ipoState/ipoRule ต้องมี token ไม่งั้น ok=false ทำให้หน้าเว็บไม่เคยได้ระดับจาก BE */
  const token = (function () {
    try { return localStorage.getItem('portfolio_token') || ''; } catch (e) { return ''; }
  })();
  const q = params + (token ? ('&token=' + encodeURIComponent(token)) : '');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(WEB_APP_URL + '?' + q, { cache: 'no-store', signal: ctl.signal });
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

async function loadIpoRule() {
  /* v9.7.64 — ดึงกติกาจริงจาก BE (ชีต CONFIG) แทนการใช้ค่าคงที่ในไฟล์ */
  try {
    const j = await api('action=ipoRule');
    if (!j || !j.ok) return;
    const r = j.data || j;
    if (r.fibMin > 0)   P.fibMin  = r.fibMin  > 1 ? r.fibMin / 100  : r.fibMin;
    if (r.fibDeep > 0)  P.fibDeep = r.fibDeep > 1 ? r.fibDeep / 100 : r.fibDeep;
    if (r.peakWin > 0)  P.peakWin = r.peakWin;
    if (r.rsiP > 0)     P.rsiP    = r.rsiP;
    if (r.rsiOS > 0)    P.rsiOS   = r.rsiOS;
    if (r.rsiCF > 0)    P.rsiCF   = r.rsiCF;
    if (r.rsiLB > 0)    P.rsiLB   = r.rsiLB;
    if (r.pivot > 0)    P.piv     = r.pivot;
    const el = document.getElementById('rule-note');
    if (el) el.textContent = `Fib ${P.fibMin * 100}% / ${P.fibDeep * 100}% · peak ${P.peakWin}`;
  } catch (e) { /* ใช้ค่าเริ่มต้นในไฟล์ต่อ */ }
}

async function loadIpoState() {
  /* v9.7.65 — อ่านระดับจาก BE เป็นแหล่งจริง หน้าเว็บไม่ตัดสินระดับเองอีก */
  try {
    const j = await api('action=ipoState');
    const items = (j && (j.data ? j.data.items : j.items)) || [];
    BE_STATE = {};
    items.forEach(function (it) {
      const t = String(it.ticker || '').toUpperCase();
      if (!t) return;
      BE_STATE[t] = it;
    });
    return BE_STATE;
  } catch (e) { return {}; }
}

async function loadIPOList() {
  setStatus('กำลังโหลด IPO Watchlist…');
  try {
    await loadIpoRule();
    await loadIpoState();
    const j = await api('action=getIPOList');
    if (!j.ok) throw new Error(j.error || 'API error');
    IPO_LIST = j.items || [];
    const saved = safeParseLS();
    IPO_LIST.forEach(item => {
      const be = BE_STATE[String(item.ticker || '').toUpperCase()];
      const base = saved[item.ticker] || { level: 'NONE', prevLevel: 'NONE', ts: 0, dd: null, note: '' };
      TK_STATE[item.ticker] = Object.assign({}, base, be
        ? { level: String(be.level || 'NONE'), dd: be.dd, ts: Date.now(), note: be.ruleReason || '' }
        : {});
    });
    renderSidebar();
    setStatus(`โหลด ${IPO_LIST.length} Symbols สำเร็จ · Auto-scan ทุก ${SCAN_MIN} นาที`);
    document.getElementById('sb-count').textContent = IPO_LIST.length + ' symbols';
  } catch (err) {
    setStatus('โหลด IPO List ไม่สำเร็จ: ' + err.message, true);
    document.getElementById('sb-list').innerHTML = '<div class="no-ipo ipo-err">โหลดไม่สำเร็จ กรุณา Refresh</div>';
  }
}

function toChartTicker(ticker) {
  const s = String(ticker || '').trim();
  if (/^BKK:/i.test(s)) {
    return s.replace(/^BKK:/i, '').trim() + '.BK';
  }
  return s;
}

async function fetchBars(ticker) {
  const chartTicker = toChartTicker(ticker);
  const j = await api('action=getIPOChart&ticker=' + encodeURIComponent(chartTicker));
  if (!j.ok) throw new Error(j.error || 'ดึงข้อมูลกราฟไม่สำเร็จ');
  BARS_CACHE[ticker] = j.data;
  return j.data;
}

async function sendAlertBE(symbol, level, msg) {
  try {
    await api('action=sendIPOAlert&symbol=' + encodeURIComponent(symbol) +
              '&level=' + encodeURIComponent(level) + '&msg=' + encodeURIComponent(msg));
  } catch (_) { /* silent */ }
}

// ── SIDEBAR SORT & RENDER ────────────────────────────────────────

function getDrawdownForSort(item) {
  const st = TK_STATE[item.ticker];
  if (st && typeof st.dd === 'number' && !Number.isNaN(st.dd)) return st.dd;

  const bars = BARS_CACHE[item.ticker];
  if (Array.isArray(bars) && bars.length > 0) {
    const winN = Math.min(P.peakWin, bars.length);
    let maxHigh = bars[0].high;
    for (let i = 1; i < winN; i++) {
      if (bars[i].high > maxHigh) maxHigh = bars[i].high;
    }
    const lastClose = bars[bars.length - 1].close;
    if (maxHigh > 0 && typeof lastClose === 'number') {
      return (maxHigh - lastClose) / maxHigh;
    }
  }
  return -Infinity;
}

function compareSidebarItems(a, b, origIdxA, origIdxB) {
  const lvA = (TK_STATE[a.ticker] && TK_STATE[a.ticker].level) || 'NONE';
  const lvB = (TK_STATE[b.ticker] && TK_STATE[b.ticker].level) || 'NONE';

  const ordA = SIDEBAR_LEVEL_ORDER[lvA] ?? 99;
  const ordB = SIDEBAR_LEVEL_ORDER[lvB] ?? 99;
  if (ordA !== ordB) return ordA - ordB;

  if (SIDEBAR_TIE_BREAKER === 'drawdown') {
    const ddA = getDrawdownForSort(a);
    const ddB = getDrawdownForSort(b);
    if (ddA !== ddB) return ddB - ddA;
  } else if (SIDEBAR_TIE_BREAKER === 'ipoDate') {
    const dA = String(a.ipoDate || '');
    const dB = String(b.ipoDate || '');
    if (dA !== dB) return dA.localeCompare(dB);
  }

  const symCmp = String(a.ticker || '').localeCompare(String(b.ticker || ''));
  if (symCmp !== 0) return symCmp;

  return origIdxA - origIdxB;
}

function getSortedIPOList() {
  return IPO_LIST
    .map((item, idx) => ({ item, idx }))
    .sort((x, y) => compareSidebarItems(x.item, y.item, x.idx, y.idx))
    .map(x => x.item);
}

function renderSidebar() {
  if (!IPO_LIST.length) {
    document.getElementById('sb-list').innerHTML = '<div class="no-ipo">ไม่พบข้อมูล Watchlist</div>';
    return;
  }
  const sortedList = getSortedIPOList();
  document.getElementById('sb-list').innerHTML = sortedList.map(item => {
    const st    = TK_STATE[item.ticker] || {};
    const level = st.level || 'NONE';
    const isAct = SELECTED === item.ticker;
    const priceStr = item.ipoPrice > 0 ? `$${item.ipoPrice.toFixed(2)}` : 'N/A';
    const noteHtml = st.note ? `<span class="tk-sub">${esc(st.note)}</span>` : '';
    return `<div class="tk-item${isAct ? ' active' : ''}" onclick="selectTicker('${esc(item.ticker)}')">
      <div class="tk-info">
        <span class="tk-sym">${esc(item.ticker)}</span>
        <span class="tk-meta">IPO ${priceStr} · ${esc(item.ipoDate) || 'TBA'}</span>
        ${noteHtml}
      </div>
      <span class="lv lv-${level}">${level}</span>
    </div>`;
  }).join('');
}

// ── SELECT TICKER ─────────────────────────────────────────────────

async function selectTicker(ticker) {
  SELECTED = ticker;
  renderSidebar();
  document.getElementById('placeholder').style.display = 'none';
  document.getElementById('content').style.display = 'block';

  const item = IPO_LIST.find(x => x.ticker === ticker);
  if (!item) return;

  const priceStr = item.ipoPrice > 0 ? `$${item.ipoPrice.toFixed(2)}` : 'N/A';
  document.getElementById('sym-header').innerHTML =
    `<span class="sym-name">${esc(ticker)}</span>
     <span class="sym-ipo">IPO Price: ${priceStr}</span>
     ${item.ipoDate ? `<span class="sym-date">${esc(item.ipoDate)}</span>` : ''}`;

  destroyCharts();
  setBanner('NONE', '…');
  document.getElementById('cond-tbl').innerHTML =
    '<tr><td colspan="3" class="ipo-empty"><span class="sp"></span> กำลังโหลด…</td></tr>';

  let bars = BARS_CACHE[ticker] || null;

  try {
    if (!bars) {
      setStatus(`กำลังโหลด ${ticker}…`);
      bars = await fetchBars(ticker);
    }

    const need = P.ms + P.mg + 5;
    if (bars.length < need) {
      TK_STATE[ticker] = Object.assign({}, TK_STATE[ticker], { level: 'NONE', note: `กราฟมี ${bars.length}/${need} แท่ง` });
      saveState();
      renderSidebar();
      document.getElementById('cond-tbl').innerHTML =
        `<tr><td colspan="3" class="ipo-empty-sm">ข้อมูลน้อยเกินไป — ต้องการ ≥ ${need} แท่ง (มี ${bars.length} แท่ง)</td></tr>`;
      setStatus(`${ticker}: ข้อมูลน้อยเกินไป (${bars.length} แท่ง)`, true);
      return;
    }

    const result = evaluate(bars, item.ipoPrice);
    TK_STATE[ticker] = Object.assign({}, TK_STATE[ticker], { level: result.level, dd: result.dd, note: '' });
    saveState();
    renderSidebar();

    renderCharts(bars, result, item.ipoPrice);
    renderConditions(result);
    setBanner(result.level, result.level);
    document.getElementById('cond-ts').textContent = 'แท่งล่าสุด: ' + bars[bars.length - 1].time;
    setStatus(`${ticker} · ${result.level} · อัปเดต ${new Date().toLocaleTimeString('th-TH')}`);
  } catch (err) {
    TK_STATE[ticker] = Object.assign({}, TK_STATE[ticker], { level: 'NONE', note: 'ดึงกราฟไม่สำเร็จ' });
    saveState();
    renderSidebar();
    document.getElementById('cond-tbl').innerHTML =
      `<tr><td colspan="3" class="ipo-err-cell">${esc(err.message)}</td></tr>`;
    setStatus(`${ticker}: ${err.message}`, true);
  }
}

// ── CHARTS ───────────────────────────────────────────────────────

const TH = {
  bg       : '#0f1623',
  textColor: '#94a3b8',
  grid     : 'rgba(148, 163, 184, 0.06)',
  up       : '#10b981',
  dn       : '#f43f5e',
  rsiLine  : '#38bdf8',
  r30      : 'rgba(244,63,94,0.55)',
  r35      : 'rgba(245,158,11,0.45)',
  r70      : 'rgba(16,185,129,0.45)',
  macdL    : '#38bdf8',
  macdSig  : '#fbbf24',
  fibIPO   : '#3b82f6',
  fib50    : '#eab308',
  fib618   : '#f97316',
  initMax  : '#a855f7'
};

const BASE_OPT = {
  layout    : { background: { color: TH.bg }, textColor: TH.textColor },
  grid      : { vertLines: { color: TH.grid }, horzLines: { color: TH.grid } },
  rightPriceScale: { borderColor: 'rgba(148, 163, 184, 0.14)' },
  timeScale : { borderColor: 'rgba(148, 163, 184, 0.14)', timeVisible: true },
  crosshair : { mode: 1 }
};

function destroyCharts() {
  if (C_MAIN) { C_MAIN.remove(); C_MAIN = null; }
  if (C_RSI)  { C_RSI.remove();  C_RSI  = null; }
  if (C_MACD) { C_MACD.remove(); C_MACD = null; }
  ['chart-main', 'chart-rsi', 'chart-macd'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = '';
  });
}

function mkChart(id, h, extraOpt) {
  return LightweightCharts.createChart(
    document.getElementById(id),
    Object.assign({}, BASE_OPT, { height: h }, extraOpt || {})
  );
}

function hline(series, price, color, title) {
  series.createPriceLine({ price, color, lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title });
}

function refLine(chart, times, val, color, style) {
  const s = chart.addLineSeries({ color, lineWidth: 1, lineStyle: style || 1, priceLineVisible: false, lastValueVisible: false });
  s.setData(times.map(t => ({ time: t, value: val })));
}

function renderCharts(bars, result, ipoPrice) {
  destroyCharts();

  C_MAIN = mkChart('chart-main', 280);
  const candleSer = C_MAIN.addCandlestickSeries({
    upColor: TH.up, downColor: TH.dn,
    borderUpColor: TH.up, borderDownColor: TH.dn,
    wickUpColor: TH.up, wickDownColor: TH.dn
  });
  candleSer.setData(bars.map(b => ({ time: b.time, open: b.open, high: b.high, low: b.low, close: b.close })));

  if (ipoPrice > 0) hline(candleSer, ipoPrice,       TH.fibIPO, `IPO ${ipoPrice.toFixed(2)}`);
  hline(candleSer, result.initMax, TH.initMax, `Max ${result.initMax.toFixed(2)}`);
  hline(candleSer, result.fib50,  TH.fib50,  `Fib 50% ${result.fib50.toFixed(2)}`);
  hline(candleSer, result.fib618, TH.fib618, `Fib 61.8% ${result.fib618.toFixed(2)}`);
  if (result.lastPivotLow) hline(candleSer, result.lastPivotLow, TH.dn, `PivotLow ${result.lastPivotLow.toFixed(2)}`);

  C_RSI = mkChart('chart-rsi', 98, { rightPriceScale: { borderColor: 'rgba(148, 163, 184, 0.14)', scaleMargins: { top: 0.1, bottom: 0.1 } } });
  const rsiSer = C_RSI.addLineSeries({ color: TH.rsiLine, lineWidth: 1.8, priceLineVisible: false });
  const rsiData = result.rsiArr
    .map((v, i) => v !== null ? { time: bars[i].time, value: v } : null)
    .filter(Boolean);
  rsiSer.setData(rsiData);
  const rsiTimes = rsiData.map(x => x.time);
  refLine(C_RSI, rsiTimes, 70, TH.r70);
  refLine(C_RSI, rsiTimes, 35, TH.r35, 2);
  refLine(C_RSI, rsiTimes, 30, TH.r30);

  C_MACD = mkChart('chart-macd', 98);
  const histSer = C_MACD.addHistogramSeries({ priceLineVisible: false, lastValueVisible: false });
  histSer.setData(
    result.macdObj.hist
      .map((v, i) => v !== null ? { time: bars[i].time, value: v, color: v >= 0 ? 'rgba(16,185,129,0.55)' : 'rgba(244,63,94,0.55)' } : null)
      .filter(Boolean)
  );
  const macdSer = C_MACD.addLineSeries({ color: TH.macdL,   lineWidth: 1.6, priceLineVisible: false, lastValueVisible: false });
  macdSer.setData(result.macdObj.macd.map((v, i) => v !== null ? { time: bars[i].time, value: v } : null).filter(Boolean));
  const sigSer  = C_MACD.addLineSeries({ color: TH.macdSig, lineWidth: 1.3, priceLineVisible: false, lastValueVisible: false });
  sigSer.setData(result.macdObj.signal.map((v, i) => v !== null ? { time: bars[i].time, value: v } : null).filter(Boolean));

  [C_MAIN, C_RSI, C_MACD].forEach(c => c.timeScale().fitContent());

  C_MAIN.timeScale().subscribeVisibleLogicalRangeChange(range => {
    if (range) { C_RSI.timeScale().setVisibleLogicalRange(range); C_MACD.timeScale().setVisibleLogicalRange(range); }
  });
}

// ── CONDITIONS TABLE ──────────────────────────────────────────────

function renderConditions(r) {
  const f = v => v == null ? '—' : (+v).toFixed(2);
  const row = (name, pass, detail) =>
    `<tr><td class="c-name">${name}</td><td class="${pass ? 'c-pass' : 'c-fail'}">${pass ? 'ผ่าน' : 'ยังไม่ผ่าน'}</td><td class="c-detail">${detail}</td></tr>`;
  document.getElementById('cond-tbl').innerHTML =
    row('C1  ราคา < IPO_Price',              r.c1, `${f(r.price)} vs ${f(r.ipoPrice)}`) +
    row('C2  Drawdown ≥ Fib Min',            r.c2, r.c2EdgeCase
      ? `Complete round-trip · ต่ำกว่า IPO ${f(r.ipoPrice)} แล้ว`
      : `Max ${f(r.initMax)} · ย่อ ${(r.dd*100).toFixed(1)}% · โซน Fib ของ Max ${f(r.fib50)} / ${f(r.fib618)}`) +
    row(`C3  RSI(${P.rsiP}) ม้วนหัวกลับ`,  r.c3, `RSI ${f(r.rNow)} (ก่อนหน้า ${f(r.rPrev)}) · เคย < ${P.rsiOS}: ${r.recentOS ? 'ใช่' : 'ไม่'}`) +
    row('C4  MACD Bullish Divergence',        r.c4, r.divInfo) +
    row('C5  Price Stabilization',            r.c5, 'ไม่ทำ Low ใหม่ใน 3 แท่ง + ปิดสูงกว่าแท่งก่อน') +
    row('C6  Volume Dry-up + Expansion',      r.c6, r.volInfo);
}

// ── ALERTS & LOG ─────────────────────────────────────────────────

function notifyUser(ticker, level, msg) {
  const area  = document.getElementById('toasts');
  const toast = document.createElement('div');
  toast.className = 'toast ' + level;
  const now = new Date().toLocaleTimeString('th-TH');
  toast.innerHTML =
    `<span class="t-title">${level} · ${esc(ticker)}</span>` +
    `<span class="t-msg">${esc(msg)}</span>` +
    `<span class="t-time">${now}</span>`;
  area.prepend(toast);
  setTimeout(() => toast.remove(), level === 'TRIGGER' ? 30000 : 10000);

  const logEl = document.getElementById('log-list');
  const empty = document.getElementById('log-empty');
  if (empty) empty.remove();
  const row = document.createElement('div');
  row.className = 'log-row';
  row.innerHTML =
    `<span class="log-time">${now}</span>` +
    `<span class="log-lv ${LV_COLORS[level] ? 'ipo-lv-'+level.toLowerCase() : 'ipo-lv-fallback'}">${level}</span>` +
    `<span class="log-msg">${esc(ticker)} · ${esc(msg)}</span>`;
  logEl.prepend(row);

  if (level === 'TRIGGER') beep();
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(`IPO ${level}: ${ticker}`, { body: msg });
  }
}

function beep() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const o  = ac.createOscillator();
    o.frequency.value = 880; o.connect(ac.destination);
    o.start(); o.stop(ac.currentTime + 0.4);
  } catch (_) {}
}

function clearLog() {
  document.getElementById('log-list').innerHTML =
    '<div class="log-row ipo-log-empty" id="log-empty">ยังไม่มีการแจ้งเตือน</div>';
  Object.keys(TK_STATE).forEach(k => { TK_STATE[k].prevLevel = 'NONE'; });
  localStorage.removeItem(LS_KEY);
}

// ── AUTO-SCAN ─────────────────────────────────────────────────────

async function scanTicker(ticker) {
  const item = IPO_LIST.find(x => x.ticker === ticker);
  if (!item) return 'skip';

  let bars;
  try {
    bars = await fetchBars(ticker);
  } catch (err) {
    console.warn('[IPO Scan]', ticker, err.message);
    TK_STATE[ticker] = Object.assign({}, TK_STATE[ticker], { level: 'NONE', ts: Date.now(), note: 'ดึงกราฟไม่สำเร็จ' });
    saveState();
    renderSidebar();
    return 'err';
  }

  const need = P.ms + P.mg + 5;
  if (!Array.isArray(bars) || bars.length < need) {
    const count = Array.isArray(bars) ? bars.length : 0;
    console.info('[IPO Scan]', ticker, 'ข้อมูลน้อย', count, '/', need);
    TK_STATE[ticker] = Object.assign({}, TK_STATE[ticker], { level: 'NONE', ts: Date.now(), note: `กราฟมี ${count}/${need} แท่ง` });
    saveState();
    renderSidebar();
    return 'short';
  }

  const result    = evaluate(bars, item.ipoPrice);
  const beEntry   = BE_STATE[String(ticker).toUpperCase()];
  /* v9.7.65 — ระดับยึดตาม BE ถ้ามี · ค่าที่คำนวณในเบราว์เซอร์ใช้แสดงกราฟเท่านั้น */
  const finalLevel = (beEntry && beEntry.level) ? String(beEntry.level) : result.level;
  const prevLevel = (TK_STATE[ticker] || {}).level || 'NONE';
  /* v9.7.65 — คำนวณ rank จากระดับสุดท้าย (BE) ไม่ใช่ผลในเบราว์เซอร์ */
  const prevRank  = RANK[prevLevel] ?? 0;
  const curRank   = RANK[finalLevel] ?? 0;

  TK_STATE[ticker] = { level: finalLevel, prevLevel, ts: Date.now(), dd: result.dd,
                       price: result.price, rsi: result.rNow, note: '' };
  saveState();
  renderSidebar();

  if (SELECTED === ticker) {
    renderCharts(bars, result, item.ipoPrice);
    renderConditions(result);
    setBanner(finalLevel, finalLevel);
    document.getElementById('cond-ts').textContent = 'แท่งล่าสุด: ' + bars[bars.length - 1].time;
  }

  const f = v => (+v).toFixed(2);
  if (curRank > prevRank) {
    const msgs = {
      WATCH  : `ปิด ${f(result.price)} ต่ำกว่า IPO ${f(item.ipoPrice)} (${((result.price / item.ipoPrice - 1) * 100).toFixed(1)}%)`,
      ZONE   : result.c2EdgeCase
        ? `Complete round-trip · ราคาต่ำกว่า IPO ${f(result.ipoPrice)} · โซน Fib ของ Max ${f(result.fib50)} – ${f(result.fib618)}`
        : `ย่อ ${(result.dd * 100).toFixed(1)}% จาก Max · โซน Fib ของ Max ${f(result.fib50)} – ${f(result.fib618)}`,
      SETUP  : `${result.c3 ? 'RSI ม้วนหัว ' : ''}${result.c4 ? 'MACD Divergence' : ''} · รอเงื่อนไขที่เหลือ`,
      TRIGGER: `Entry ~${f(result.price)} · Stop < ${result.lastPivotLow ? f(result.lastPivotLow) : '—'} · ความเสี่ยง ${result.lastPivotLow ? ((1 - result.lastPivotLow / result.price) * 100).toFixed(1) : '?'}%`
    };
    const msg = msgs[result.level];
    if (msg) { notifyUser(ticker, result.level, msg); sendAlertBE(ticker, result.level, msg); }
  }

  if (prevRank >= 3 && result.lastPivotLow && result.price < result.lastPivotLow) {
    const msg = `ปิด ${f(result.price)} หลุด Pivot Low ${f(result.lastPivotLow)} → รอฐานใหม่`;
    notifyUser(ticker, 'INVALID', msg);
    sendAlertBE(ticker, 'INVALID', msg);
    TK_STATE[ticker].level = 'NONE';
    saveState(); renderSidebar();
  }

  return 'ok';
}

async function scanAll(force) {
  const btn = document.getElementById('btn-scan');
  btn.disabled = true;
  setScanPill(true);

  /* v9.7.66 — ถ้าระดับมาจาก BE แล้ว ไม่ต้องยิงกราฟครบ 24 ตัวตอนเปิดหน้า
     ซึ่งเป็นสาเหตุที่หน้าค้างเงียบ · กดปุ่มสแกนเองจึงบังคับสแกนเต็ม */
  const targets = IPO_LIST.filter(function (it) {
    if (force) return true;
    return !BE_STATE[String(it.ticker || '').toUpperCase()];
  });

  if (!targets.length) {
    const now0 = new Date().toLocaleTimeString('th-TH');
    document.getElementById('sb-scan-info').textContent = `ใช้ระดับจาก BE · ${now0}`;
    setStatus(`ใช้ระดับจาก BE ครบ ${IPO_LIST.length} Symbols · กด "สแกนทันที" เพื่อคำนวณกราฟเอง`);
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-rotate"></i> สแกนทันที';
    setScanPill(false);
    return;
  }

  const total = targets.length;
  let okCount = 0;
  let skipOrErrCount = 0;

  for (let i = 0; i < total; i++) {
    const item = targets[i];
    const idxStr = `${i + 1}/${total}`;
    btn.innerHTML = `<span class="sp"></span> กำลังสแกน ${idxStr} (${esc(item.ticker)})…`;
    setStatus(`กำลังสแกน ${idxStr} · ${item.ticker}…`);

    try {
      const res = await scanTicker(item.ticker);
      if (res === 'ok') okCount++; else skipOrErrCount++;
    } catch (err) {
      /* v9.7.66 — ตัวเดียวพลาดต้องไม่ทำให้ทั้งลูปหยุด */
      console.warn('[IPO Scan]', item.ticker, err && err.message);
      skipOrErrCount++;
      TK_STATE[item.ticker] = Object.assign({}, TK_STATE[item.ticker], {
        note: 'สแกนไม่สำเร็จ: ' + (err && err.message ? err.message : err)
      });
      renderSidebar();
    }
  }

  const now = new Date().toLocaleTimeString('th-TH');
  document.getElementById('sb-scan-info').textContent = `สแกนล่าสุด: ${now} (${okCount}/${total})`;
  setStatus(`สแกนครบ ${total} Symbols (สำเร็จ ${okCount} · ข้าม/พลาด ${skipOrErrCount}) · ${now}`, skipOrErrCount > 0 && okCount === 0);
  btn.disabled = false;
  btn.innerHTML = '<i class="fa-solid fa-rotate"></i> สแกนทันที';
  setScanPill(false);
  /* v9.7.67 — หยุดเขียนระดับกลับไป BE
     หน้าเว็บคำนวณด้วยข้อมูลกราฟของตัวเอง ซึ่ง peak ต่างจาก BE
     ทำให้ระดับที่ BE คำนวณไว้ถูกทับและลดลง (ETRA/ATTO/FOIL/ADRX หลุด ZONE)
     ตั้งแต่รอบนี้ BE เป็นผู้เขียนสถานะเพียงฝ่ายเดียว */
}

/* v9.7.39 — push ระดับ IPO ไป BE (Script Properties) ให้ planner ใช้ */
function pushIpoState() {
  const token = localStorage.getItem('portfolio_token') || '';
  if (!token) return;                    /* ยังไม่ล็อกอิน — ข้าม */
  const items = Object.keys(TK_STATE).map(t => {
    const s = TK_STATE[t] || {};
    /* v9.7.39 rev2 — ส่ง dd เป็นเปอร์เซ็นต์ (state ในหน้าเว็บยังเป็นเศษส่วน) */
    return { ticker: t, level: s.level || 'NONE',
             price: Number(s.price) || 0, rsi: Number(s.rsi) || 0, dd: (Number(s.dd) || 0) * 100 };
  }).filter(x => x.price > 0);
  if (!items.length) return;

  const cbName = 'ipo_' + Math.round(1e6 * Math.random());
  const script = document.createElement('script');
  let done = false;
  const timer = setTimeout(() => { if (!done) { done = true; cleanup(); } }, 15000);
  window[cbName] = () => { if (!done) { done = true; clearTimeout(timer); cleanup(); } };
  script.onerror = () => { if (!done) { done = true; cleanup(); } };
  script.src = WEB_APP_URL + '?callback=' + cbName + '&action=ipoSaveState&token=' +
               encodeURIComponent(token) + '&payload=' + encodeURIComponent(JSON.stringify({ items: items })) +
               '&_t=' + Date.now();
  document.body.appendChild(script);
  function cleanup() { delete window[cbName]; if (script.parentNode) script.parentNode.removeChild(script); }
}

function scanAllNow() { scanAll(true); resetCD(); }

function startAutoScan() {
  if (SCAN_TIMER) clearInterval(SCAN_TIMER);
  const ms = SCAN_MIN * 60 * 1000;
  SCAN_TIMER = setInterval(() => { scanAll(false); resetCD(); }, ms);
  resetCD();
  startCD();
}

function resetCD() { NEXT_SCAN = Date.now() + SCAN_MIN * 60 * 1000; }

function startCD() {
  if (CD_TIMER) clearInterval(CD_TIMER);
  const pill = document.getElementById('cd-pill');
  const txt  = document.getElementById('cd-txt');
  pill.classList.remove('ipo-hidden');
  CD_TIMER = setInterval(() => {
    const diff = Math.max(0, NEXT_SCAN - Date.now());
    const m = String(Math.floor(diff / 60000)).padStart(2, '0');
    const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
    txt.textContent = `${m}:${s}`;
  }, 1000);
}

// ── UTILS ─────────────────────────────────────────────────────────

function setBanner(level, text) {
  const el = document.getElementById('lv-banner');
  el.className = 'lv-banner ' + level;
  document.getElementById('lv-txt').textContent = text;
}

function setScanPill(running) {
  const pill = document.getElementById('scan-pill');
  const dot  = document.getElementById('scan-dot');
  const txt  = document.getElementById('scan-pill-txt');
  pill.className = running ? 'scan-pill on' : 'scan-pill on';
  dot.classList.toggle('pulse', running);
  txt.textContent = running ? 'สแกนอยู่…' : 'Auto-scan';
}

function setStatus(msg, isErr) {
  document.getElementById('s-txt').textContent = msg;
  document.getElementById('s-dot').className = 's-dot' + (isErr ? ' err' : '');
}

function saveState() { localStorage.setItem(LS_KEY, JSON.stringify(TK_STATE)); }

function safeParseLS() {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch (_) { return {}; }
}

function esc(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ── RESIZE ────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
  if (SELECTED && C_MAIN && BARS_CACHE[SELECTED]) {
    const item = IPO_LIST.find(x => x.ticker === SELECTED);
    if (item) {
      const result = evaluate(BARS_CACHE[SELECTED], item.ipoPrice);
      renderCharts(BARS_CACHE[SELECTED], result, item.ipoPrice);
    }
  }
});

// ── INIT ──────────────────────────────────────────────────────────
if ('Notification' in window && Notification.permission === 'default') {
  Notification.requestPermission();
}

(async function init() {
  await loadIPOList();
  startAutoScan();
  if (IPO_LIST.length) await scanAll();
})();
