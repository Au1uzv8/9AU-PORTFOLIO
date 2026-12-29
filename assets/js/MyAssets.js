/* MyAssets.js — extracted from MyAssets.html */
'use strict';

const BACKEND = 'https://script.google.com/macros/s/AKfycbw_P74pybIzkQ0SSa0RuO8lFgjbgDh5KSerIoL9NcNR1IVAOJ0Jyz3Vb4-khVlsEfNN/exec';

/* v9.7.88 — เวอร์ชัน FE สำหรับ badge (bump ทุกครั้งที่ deploy FE) */
const FE_VERSION = '9.8.4';
const FE_DATE = '2026-12-29';
const FB_CFG  = {
  apiKey:            "***************************************",
  authDomain:        "au-portfolio-7d687.firebaseapp.com",
  databaseURL:       "https://au-portfolio-7d687-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId:         "au-portfolio-7d687",
  storageBucket:     "au-portfolio-7d687.firebasestorage.app",
  messagingSenderId: "806351101494",
  appId:             "1:806351101494:web:c832da2ef2baff90d18297"
};

const LS_PIN_HASH  = '9au_pin_hash';
const LS_PIN_SALT  = '9au_pin_salt';
const LS_PIN_EXP   = '9au_pin_expiry';
const LS_SESS_TOK  = 'portfolio_token';
const LS_SESS_EXP  = '9au_sess_expiry';
const SS_CACHE     = '9au_bscache';
const CACHE_TTL_MS = 5  * 60 * 1000;
const PIN_TTL_MS   = 12 * 3600 * 1000;
const SESS_TTL_MS  = 72 * 3600 * 1000;

let currentToken = localStorage.getItem(LS_SESS_TOK) || '';
let enteredPin   = '';
let appData      = null;
let rtData       = null;
let chartAlloc   = null;
let btcLive      = null;
let lastCalc     = null;
let chartForex   = null;
let chartTrend   = null;

firebase.initializeApp(FB_CFG);
const db = firebase.database();

// ดึง Version และ วันที่ ล่าสุดจาก Sheet TASK แบบ JSONP พร้อมระบบ Fallback และ Format วันที่เป็น DD/MM/YYYY
function loadDynamicVersion() {
  const sheetId = '1R4UnNH7iz4fhRXghF61kk3W8HHkU6Hn6Lxhqz4uxa1A';
  const gid = '362341294';
  const cbName = 'ver_cb_' + Math.round(1e6 * Math.random());
  
  window[cbName] = function(json) {
    cleanup();
    try {
      let maxFeVer = '8.4.0', maxFeDate = '';
      let maxBeVer = '9.2.0', maxBeDate = '';
      let globalLatestDate = '';
      let feVerArr = [8,4,0], beVerArr = [9,2,0];

      const rows = json.table.rows;
      if (!rows || rows.length === 0) return;

      /* v9.6.2: หัวตารางจริงอยู่ใน table.cols[].label — เดิมอ่าน rows[0] ซึ่งเป็นแถวข้อมูล
         ทำให้หา VERSION/EFFECTED ไม่เจอและป้ายค้างที่ค่า default */
      const metaLabels = (json.table.cols || []).map(c => (c && c.label) ? String(c.label).trim().toUpperCase() : '');
      let idxVer = 5, idxEff = 4, idxFin = 7, idxSta = 8;
      metaLabels.forEach((val, i) => {
        if (i > 9) return;                        /* กันคอลัมน์ A.I. VERSION (index 15) ทับ */
        if (val === 'VERSION (FE/BE)' || val === 'VERSION') idxVer = i;
        else if (val === 'EFFECTED') idxEff = i;
        else if (val.indexOf('FINISH DATE') === 0) idxFin = i;
        else if (val === 'STATUS') idxSta = i;
      });

      for (let i = 0; i < rows.length; i++) {
        const r = rows[i].c;
        if (!r) continue;
        const getV = idx => r[idx] && r[idx].v !== null && r[idx].v !== undefined ? String(r[idx].v).trim() : '';
        
        const ver = getV(idxVer).replace(/^V/i, '');   /* v9.6.2: รองรับ V9.5.9 */
        const eff = getV(idxEff).toLowerCase();
        const fin = getV(idxFin);
        const sta = getV(idxSta).toUpperCase();

        const cleanDate = fin.startsWith('Date(') ? formatDateStr(fin) : fin.slice(0,10);
        if (sta === 'DONE' && cleanDate) {
          if (!globalLatestDate || cleanDate > globalLatestDate) {
            globalLatestDate = cleanDate;
          }
        }

        if (sta === 'DONE' && ver) {
          const isGs = /\.gs\b/i.test(eff);         /* v9.6.2: PORTFOLIO_DB_Code_V9.6.1.gs ก็นับเป็น BE */
          const parts = ver.split('.').map(Number);
          if (parts.length >= 3) {
            if (isGs) {
              if (parts[0]>beVerArr[0] || (parts[0]===beVerArr[0]&&parts[1]>beVerArr[1]) || (parts[0]===beVerArr[0]&&parts[1]===beVerArr[1]&&parts[2]>beVerArr[2])) {
                beVerArr = parts;
                maxBeVer = ver;
                if (cleanDate) maxBeDate = cleanDate;
              }
            } else {
              if (parts[0]>feVerArr[0] || (parts[0]===feVerArr[0]&&parts[1]>feVerArr[1]) || (parts[0]===feVerArr[0]&&parts[1]===feVerArr[1]&&parts[2]>feVerArr[2])) {
                feVerArr = parts;
                maxFeVer = ver;
                if (cleanDate) maxFeDate = cleanDate;
              }
            }
          }
        }
      }

      if (!maxFeDate) maxFeDate = globalLatestDate || new Date().toISOString().slice(0,10);
      if (!maxBeDate) maxBeDate = globalLatestDate || new Date().toISOString().slice(0,10);

      // Format วันที่เป็น DD/MM/YYYY
      const fmtD = d => {
        if (!d || d.length < 10) return d;
        const p = d.split('-');
        return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
      };

      /* v9.7.88 — badge ต้องตรงของจริง: BE สดจาก API · FE จาก FE_VERSION */
      apiCall('version', {}, function(v) {
        try {
          if (!v || !v.ok || !v.data || !v.data.version) return;
          const b = document.getElementById('versionBadge'); if (!b) return;
          const bd = String(v.data.time || '').slice(0, 10);
          b.textContent = 'FE v' + FE_VERSION + ' · ' + fmtD(FE_DATE) + ' | BE v' + v.data.version + ' · ' + fmtD(bd);
        } catch (e) {}
      });
      const badge = document.getElementById('versionBadge');
      if (badge) {
        badge.textContent = `FE v${maxFeVer} · ${fmtD(maxFeDate)} | BE v${maxBeVer} · ${fmtD(maxBeDate)}`;
        badge.title = 'คลิกเพื่อดูรายละเอียดรายการแก้ไขในหน้าคู่มือ';
      }
    } catch(e) {
      const badge = document.getElementById('versionBadge');
      if (badge) badge.textContent = 'FE v8.4.1 | BE v9.2.0';
    }
  };

  const script = document.createElement('script');
  script.src = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=responseHandler:${cbName}&gid=${gid}`;
  script.onerror = () => { cleanup(); };
  document.body.appendChild(script);

  function cleanup() {
    delete window[cbName];
    if (script.parentNode) script.parentNode.removeChild(script);
  }
}

function formatDateStr(val) {
  if (!val) return '';
  if (val.startsWith('Date(')) {
    const parts = val.replace(/Date\(|\)/g, '').split(',');
    if (parts.length >= 3) {
      return `${parts[0]}-${String(Number(parts[1])+1).padStart(2,'0')}-${String(parts[2]).padStart(2,'0')}`;
    }
  }
  return val;
}

function startFirebaseListen() {
  fetchBtcLive();
  setInterval(fetchBtcLive, 60000);

  const statusEl = document.getElementById('fbStatus');
  db.ref('realtime').on('value', function(snap) {
    rtData = snap.val();
    if (!rtData) return;
    if (statusEl) {
      statusEl.textContent = 'FB live';
      statusEl.className   = 'fb-badge bg-emerald-500/10 text-emerald-400 border border-emerald-500/20';
    }
    const hFx = document.getElementById('hFx');
    if (hFx) hFx.textContent = fmtN(rtData.fxRate || 33.14, 2);
    renderDashboard();
  }, function() {
    if (statusEl) {
      statusEl.textContent = 'FB offline';
      statusEl.className   = 'fb-badge bg-rose-500/10 text-rose-400 border border-rose-500/20';
    }
  });
}

function apiCall(action, payload, cb) {
  const cbName = 'jcb_' + Math.round(1e6 * Math.random());
  const script = document.createElement('script');
  let done     = false;
  const timer  = setTimeout(() => {
    if (!done) { done=true; cleanup(); cb({ ok:false, error:'timeout' }); }
  }, 15000);
  window[cbName] = data => {
    if (!done) { done=true; clearTimeout(timer); cleanup(); cb(data); }
  };
  script.onerror = () => {
    if (!done) { done=true; clearTimeout(timer); cleanup(); cb({ ok:false, error:'network' }); }
  };
  const ps = encodeURIComponent(JSON.stringify(payload||{}));
  script.src = `${BACKEND}?callback=${cbName}&action=${action}&token=${encodeURIComponent(currentToken)}&payload=${ps}&_t=${Date.now()}`;
  document.body.appendChild(script);
  function cleanup() { delete window[cbName]; if (script.parentNode) script.parentNode.removeChild(script); }
}

async function hashPIN(pin, salt) {
  const enc  = new TextEncoder();
  const key  = await crypto.subtle.importKey('raw', enc.encode(pin), { name:'PBKDF2' }, false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name:'PBKDF2', salt:enc.encode(salt), iterations:100_000, hash:'SHA-256' }, key, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

async function tryLocalUnlock() {
  const pinHash = localStorage.getItem(LS_PIN_HASH);
  const pinSalt = localStorage.getItem(LS_PIN_SALT);
  const pinExp  = Number(localStorage.getItem(LS_PIN_EXP) || 0);
  const tok     = localStorage.getItem(LS_SESS_TOK) || '';
  if (!pinHash || !pinSalt || !tok) return false;
  if (Date.now() > pinExp) return false;
  return 'need_pin';
}

function autoRenewToken(cb) {
  const banner = document.getElementById('renewBanner');
  if (banner) banner.classList.remove('hidden');
  apiCall('renewToken', {}, res => {
    if (banner) banner.classList.add('hidden');
    if (res.ok && res.data?.token) {
      currentToken = res.data.token;
      localStorage.setItem(LS_SESS_TOK, currentToken);
      localStorage.setItem(LS_SESS_EXP, String(Date.now() + SESS_TTL_MS));
      cb(true);
    } else { logout(); }
  });
}

function unlockApp() {
  document.getElementById('pinOverlay').classList.add('hidden');
  const sessExp = Number(localStorage.getItem(LS_SESS_EXP) || 0);
  if (currentToken && Date.now() > sessExp) {
    autoRenewToken(ok => { if (ok) { startFirebaseListen(); bootstrapOnce(); } });
    return;
  }
  startFirebaseListen();
  bootstrapOnce();
  loadDynamicVersion();
}

function bootstrapOnce(forceRefresh) {
  if (!forceRefresh) {
    try {
      const raw   = sessionStorage.getItem(SS_CACHE);
      const cache = raw ? JSON.parse(raw) : null;
      if (cache?.data && (Date.now() - cache.ts) < CACHE_TTL_MS) {
        appData = cache.data;
        renderDashboard();
        return;
      }
    } catch(e) {}
  }
  loadBootstrap(() => {
    try { sessionStorage.setItem(SS_CACHE, JSON.stringify({ data: appData, ts: Date.now() })); } catch(e) {}
  });
}

function invalidateCache() { try { sessionStorage.removeItem(SS_CACHE); } catch(e) {} }

function pressPin(n) {
  if (enteredPin.length < 6) { enteredPin += n; updateDots(); if (enteredPin.length===6) submitPin(); }
}
function deletePin() { if (enteredPin.length) { enteredPin=enteredPin.slice(0,-1); updateDots(); } }
function clearPin()  { enteredPin=''; updateDots(); document.getElementById('pinError').textContent=''; }
function updateDots() {
  document.querySelectorAll('.pin-dot').forEach((d,i)=>{
    i < enteredPin.length ? d.classList.add('bg-blue-500','border-blue-500','scale-110')
                          : d.classList.remove('bg-blue-500','border-blue-500','scale-110');
  });
}

function submitPin() {
  const err  = document.getElementById('pinError');
  const pin  = enteredPin;
  const hash = localStorage.getItem(LS_PIN_HASH);
  const salt = localStorage.getItem(LS_PIN_SALT);
  const pExp = Number(localStorage.getItem(LS_PIN_EXP) || 0);

  if (hash && salt && Date.now() < pExp) {
    err.textContent = 'กำลังตรวจสอบ (local)...';
    hashPIN(pin, salt).then(computed => {
      if (computed === hash) {
        localStorage.setItem(LS_PIN_EXP, String(Date.now() + PIN_TTL_MS));
        err.textContent = ''; enteredPin = ''; updateDots(); unlockApp();
      } else {
        err.textContent = 'รหัสผ่านไม่ถูกต้อง'; enteredPin = ''; updateDots();
      }
    });
    return;
  }
  err.textContent = 'กำลังตรวจสอบ...';
  apiCall('login', { pin }, res => {
    if (res.ok && res.data?.token) {
      currentToken = res.data.token;
      localStorage.setItem(LS_SESS_TOK, currentToken);
      localStorage.setItem(LS_SESS_EXP, String(Date.now() + SESS_TTL_MS));
      const newSalt = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()));
      hashPIN(pin, newSalt).then(h => {
        localStorage.setItem(LS_PIN_HASH, h);
        localStorage.setItem(LS_PIN_SALT, newSalt);
        localStorage.setItem(LS_PIN_EXP,  String(Date.now() + PIN_TTL_MS));
      });
      err.textContent = ''; enteredPin = ''; updateDots(); unlockApp();
    } else {
      err.textContent = res.error || 'รหัสผ่านไม่ถูกต้อง'; enteredPin = ''; updateDots();
    }
  });
}

function logout() {
  currentToken = '';
  [LS_SESS_TOK, LS_SESS_EXP, LS_PIN_HASH, LS_PIN_SALT, LS_PIN_EXP].forEach(k => localStorage.removeItem(k));
  invalidateCache();
  location.reload();
}

function loadBootstrap(cb, _retry) {
  _retry = _retry || 0;
  document.getElementById('loadingBanner').classList.remove('hidden');
  apiCall('bootstrap', {}, res => {
    document.getElementById('loadingBanner').classList.add('hidden');
    if (!res.ok) {
      if (res.error?.includes('บัตรผ่าน')) { logout(); return; }
      if (_retry < 2) { setTimeout(() => loadBootstrap(cb, _retry+1), 3000); return; }
      return;
    }
    appData = res.data;
    try { sessionStorage.setItem(SS_CACHE, JSON.stringify({ data: appData, ts: Date.now() })); } catch(e) {}
    renderDashboard();
    if (cb) cb();
  });
}

function renderDashboard() {
  if (!appData) return;
  const fx       = rtData?.fxRate || appData?.summary?.fxRate || 33.14;
  const sum      = appData?.summary || {};
  const terms    = rtData?.terminals || sum.terminals || {};
  const priceMap = rtData?.priceMap || {};
  const hasLive  = Object.keys(priceMap).length > 0;

  const thaiPos = applyLivePrices(sum.thaiPositions || [], priceMap, true);
  const usPos   = applyLivePrices(sum.positions     || [], priceMap, false);

  const thaiMarket = thaiPos.length > 0
    ? thaiPos.reduce((a, p) => a + (p.marketTHB || 0), 0)
    : (sum.thaiMarketTHB || 0);
  const thaiCost   = thaiPos.reduce((a, p) => a + (p.costTHB || 0), 0) || (sum.thaiCostTHB || 0);
  const thaiPnl    = thaiMarket - thaiCost;
  const thaiPct    = thaiCost > 0 ? thaiPnl / thaiCost * 100 : (sum.thaiPnlPct || 0);

  const usMarketUSD = usPos.length > 0
    ? usPos.reduce((a, p) => a + (p.marketUSD || 0), 0)
    : (Number(sum.usInvestUSD) || 0);
  const usCostUSD   = usPos.reduce((a, p) => a + (p.costUSD || 0), 0) || (Number(sum.usCostUSD) || 0);
  const usPnlUSD    = usMarketUSD - usCostUSD;
  const usCostTHB   = usCostUSD * fx;
  const usMarketTHB = usMarketUSD * fx;
  const usPnlTHB    = usPnlUSD * fx;
  const usPnlPct    = usCostUSD > 0 ? usPnlUSD / usCostUSD * 100 : 0;

  setText('valG1Total',    fmtN(sum.totalGroup1THB) + ' ฿');
  setText('valCash',       fmtN(sum.cashTHB) + ' ฿');
  setText('valBank',       fmtN(sum.bankTHB) + ' ฿');
  setText('valEmergency',  fmtN(sum.emergencyTHB) + ' ฿');

  setText('valThaiCost',   fmtN(thaiCost)   + ' ฿');
  setText('valThaiMarket', fmtN(thaiMarket) + ' ฿');
  setPnl('valThaiPnl', 'thaiPnlPct', thaiPnl, thaiPct, '฿');
  updateDashPriceLabel(hasLive);

  setText('valUSCostTHB',   fmtN(usCostTHB) + ' ฿');
  setText('valUSCostUSD',   fmtN(usCostUSD));
  setText('valUSMarketTHB', fmtN(usMarketTHB) + ' ฿');
  setText('valUSMarketUSD', fmtN(usMarketUSD));
  setPnl('valUSPnlTHB', 'usPnlPct', usPnlTHB, usPnlPct, '฿');
  setText('valUSPnlUSD', (usPnlUSD>=0?'+':'')+fmtN(usPnlUSD));

  let fxBalUSD=0, fxEqUSD=0, fxPnlUSD=0;
  ['Terminal-01','Terminal-02','Terminal-03','Terminal-04'].forEach((k,i)=>{
    const t   = terms[k] || {};
    const idx = i+1;
    setText('lT'+idx, t.terminalTitle || k);
    setText('vT'+idx+'Eq', '$'+fmtN(t.equityUSD||0));
    const pEl = document.getElementById('vT'+idx+'Pnl');
    if (pEl) {
      const v = t.pnlUSD||0;
      pEl.textContent = (v>=0?'+':'')+'$'+fmtN(v);
      pEl.className   = 'text-[10px] mt-0.5 '+(v>=0?'text-emerald-400':'text-rose-400');
    }
    fxBalUSD += (t.balanceUSD||0);
    fxEqUSD  += (t.equityUSD||0);
    fxPnlUSD += (t.pnlUSD||0);
  });
  setText('valFxBalUSD', fmtN(fxBalUSD));
  setText('valFxEqUSD',  fmtN(fxEqUSD));
  setText('valFxBalTHB', fmtN(fxBalUSD*fx)+' ฿');
  setText('valFxEqTHB',  fmtN(fxEqUSD*fx)+' ฿');
  const fxPct = fxBalUSD>0 ? (fxPnlUSD/fxBalUSD*100) : 0;
  setPnl('valFxPnlTHB','fxPnlPct', fxPnlUSD*fx, fxPct, '฿');
  setText('valFxPnlUSD', (fxPnlUSD>=0?'+':'')+fmtN(fxPnlUSD));

  const walletsTHB = (sum.walletsTotalTHB != null)
    ? Number(sum.walletsTotalTHB)
    : ((((sum.wallets||{}).sellUSD||0) + ((sum.wallets||{}).divUSD||0)) * fx
       + ((sum.wallets||{}).sellTHB||0) + ((sum.wallets||{}).divTHB||0));
  const nw          = (sum.netWorthTHB != null)
    ? Number(sum.netWorthTHB)
    : ((sum.totalGroup1THB||0) + thaiMarket + usMarketTHB + fxEqUSD*fx + walletsTHB);
  const totalCostNw = (sum.totalGroup1THB||0) + thaiCost   + usCostTHB  + (fxBalUSD*fx);
  /* v9.7.82 — เงินในกระเป๋า (เงินที่ได้จากการขาย/ปันผล) ไม่ใช่กำไร:
     P/L สุทธิ = netWorth − กระเป๋า − ต้นทุน ของสินทรัพย์ที่ยังถือ */
  const nwPnl = nw - walletsTHB - totalCostNw;
  const nwPct = totalCostNw > 0 ? (nwPnl / totalCostNw * 100) : 0;

  setText('valNetWorthTHB', fmtN(nw)+' ฿');
  setText('valNetWorthUSD', fmtN(nw/fx));
  const walletEl = document.getElementById('valWalletTHB');
  if (walletEl) walletEl.textContent = 'ในกระเป๋า ' + fmtN(walletsTHB) + ' ฿ (' + fmtN(nw > 0 ? walletsTHB/nw*100 : 0, 1) + '%)';
  setText('valNwCost',    fmtN(totalCostNw)+' ฿');
  setText('valNwCostUSD', fmtN(totalCostNw/fx));

  const pnlNwEl = document.getElementById('valNwPnl');
  const pctNwEl = document.getElementById('nwPnlPct');
  if (pnlNwEl) { pnlNwEl.textContent=(nwPnl>=0?'+':'')+fmtN(nwPnl)+' ฿'; pnlNwEl.className='text-lg font-bold fn mt-1 '+(nwPnl>=0?'text-emerald-400':'text-rose-400'); }
  if (pctNwEl) { pctNwEl.textContent=(nwPct>=0?'+':'')+fmtN(nwPct,2)+'%'; pctNwEl.className='fn text-[10px] px-1.5 py-0.5 rounded '+(nwPct>=0?'bg-emerald-500/20 text-emerald-300':'bg-rose-500/20 text-rose-300'); }
  const pnlUsdEl = document.getElementById('valNwPnlUSD');
  if (pnlUsdEl) { pnlUsdEl.textContent='≈ $'+(nwPnl>=0?'+':'')+fmtN(nwPnl/fx)+' USD'; pnlUsdEl.className='text-xs fn '+(nwPnl>=0?'text-emerald-400':'text-rose-400'); }

  renderAllocPie(sum, usMarketTHB, fxEqUSD*fx, fx, thaiMarket, walletsTHB);
  renderForexChart(terms);
  renderTrendChart(appData?.snapshot||[]);
  lastCalc = { fx, nw, terms, fxBalUSD, fxEqUSD, fxPnlUSD, fxPct };
  renderTicker();
  renderD6(sum, usPnlTHB, usPnlPct, fxEqUSD*fx, fxPnlUSD, fxPct, thaiPos, usPos, thaiPnl, thaiPct, fx);
  renderRiskMonitor(sum);
}

function isMarketOpen() {
  const bkk  = new Date(Date.now() + 7 * 3600 * 1000);
  const day  = bkk.getUTCDay();
  const h    = bkk.getUTCHours();
  const m    = bkk.getUTCMinutes();
  const mins = h * 60 + m;
  if (day === 0 || day === 6) return false;
  const thaiOpen  = isTrue(10 * 60 <= mins && mins <= 16 * 60 + 30);
  const usOpen    = isTrue(mins >= 20 * 60 + 30 || mins <= 4 * 60);
  return thaiOpen || usOpen;
  function isTrue(v) { return v; }
}

function renderRiskMonitor(sum) {
  const panel = document.getElementById('riskMonitor');
  const body  = document.getElementById('riskMonitorBody');
  if (!panel || !body) return;

  if (!isMarketOpen()) {
    panel.classList.remove('hidden');
    body.innerHTML = '<span class="text-xs text-gray-500 fn">ตลาดปิด — Risk Monitor หยุดทำงานชั่วคราว (เปิดทำการ: หุ้นไทย 10:00–16:30 / หุ้นสหรัฐ 20:30–04:00 น. วันจันทร์–ศุกร์)</span>';
    return;
  }

  /* v9.8.4 (D31) — ticker ที่ POSTPONE/IGNORE แล้ว = รับทราบ → ซ่อนจาก Risk Monitor */
  const ackSet = {};
  ((appData && appData.dayTradeAck) || []).forEach(function(t) { ackSet[String(t).toUpperCase()] = 1; });

  const items = [];
  (sum.positions || []).forEach(function(p) {
    if ((p.shares || 0) <= 0) return;
    items.push({ ticker: p.ticker, diffPct: p.diffPct || 0, market: 'US', url: 'MyAssets_US.html' });
  });
  (sum.thaiPositions || []).forEach(function(p) {
    if ((p.shares || 0) <= 0) return;
    const dp = (p.diffPct != null ? p.diffPct : p.pnlPct) || 0;
    items.push({ ticker: p.ticker, diffPct: dp, market: 'TH', url: 'MyAssets_Thai.html' });
  });

  const wlItems = [];
  if (appData && appData.alerts) {
    appData.alerts.forEach(function(a) {
      if (!a.ticker || (!a.isBuyAlertActive && !a.isSellAlertActive)) return;
      if (ackSet[String(a.ticker).toUpperCase()]) return;   /* v9.8.4 (D31) */
      const pos   = (sum.positions||[]).find(function(p){return p.ticker===a.ticker;}) ||
                    (sum.thaiPositions||[]).find(function(p){return p.ticker===a.ticker;});
      const curP  = pos ? (pos.currentPrice||0) : 0;
      const bTgt  = Number(a.targetBuyPrice)  || 0;
      const sTgt  = Number(a.targetSellPrice) || 0;
      const isBuy = a.isBuyAlertActive === true || a.isBuyAlertActive === 'TRUE';
      const isSell= a.isSellAlertActive === true || a.isSellAlertActive === 'TRUE';
      if (curP <= 0) return;
      if (isBuy && bTgt > 0) {
        const dist = (curP - bTgt) / bTgt;
        if (dist >= 0 && dist <= 0.05) wlItems.push({ ticker:a.ticker, label:'WL ซื้อ', sub:fmtN(dist*100,1)+'%', cls:'rm-wl-prox' });
      }
      if (isSell && sTgt > 0) {
        const dist = (sTgt - curP) / sTgt;
        if (dist >= 0 && dist <= 0.05) wlItems.push({ ticker:a.ticker, label:'WL ขาย', sub:fmtN(dist*100,1)+'%', cls:'rm-wl-prox' });
      }
    });
  }

  const risky = items.filter(function(p) { return !ackSet[String(p.ticker).toUpperCase()] && (p.diffPct <= -10 || p.diffPct >= 40); });
  if (!risky.length && !wlItems.length) { panel.classList.add('hidden'); return; }
  panel.classList.remove('hidden');

  const posHtml = risky.map(function(p) {
    const d = p.diffPct;
    let cls = '', label = '';
    if      (d <= -15) { cls = 'rm-sl15';   label = 'SL-15%'; }
    else if (d <= -12) { cls = 'rm-sl12';   label = 'SL-12%'; }
    else if (d <= -10) { cls = 'rm-watch';  label = 'WATCH'; }
    else if (d >= 60)  { cls = 'rm-tp-str'; label = 'Full TP'; }
    else if (d >= 50)  { cls = 'rm-tp-str'; label = 'Partial TP'; }
    else               { cls = 'rm-tp';     label = 'Watch TP'; }
    const grpCls = p.market === 'TH'
      ? 'bg-teal-500/10 text-teal-400 border border-teal-500/20'
      : 'bg-blue-500/10 text-blue-400 border border-blue-500/20';
    const sign = d >= 0 ? '+' : '';
    return '<a href="' + p.url + '" class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0d1117] border border-[#30363d] hover:border-[#475569] transition cursor-pointer">'
         + '<span class="text-[9px] px-1 py-0.5 rounded ' + grpCls + '">' + p.market + '</span>'
         + '<span class="text-xs font-bold text-white fn">' + p.ticker + '</span>'
         + '<span class="rm-badge ' + cls + '">' + label + '</span>'
         + '<span class="text-[10px] fn ' + (d >= 0 ? 'text-emerald-400' : 'text-rose-400') + '">' + sign + fmtN(d, 2) + '%</span>'
         + '</a>';
  }).join('');

  const wlHtml = wlItems.map(function(w) {
    return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0d1117] border border-[#30363d]">'
         + '<span class="text-xs font-bold text-white fn">' + w.ticker + '</span>'
         + '<span class="rm-badge ' + w.cls + '">' + w.label + '</span>'
         + '<span class="text-[10px] fn text-indigo-400">' + w.sub + '</span>'
         + '</span>';
  }).join('');

  body.innerHTML = posHtml + wlHtml;
}

function renderD6(sum, usPnlTHB, usPnlPct, fxEqTHB, fxPnlUSD, fxPct, liveThaiPos, liveUsPos, thaiPnlLive, thaiPctLive, fxParam) {
  const fx = fxParam || rtData?.fxRate || sum.fxRate || 33.14;
  function setBar(idPnl, idPct, pnl, pct, unit) {
    const el = document.getElementById(idPnl);
    const ep = document.getElementById(idPct);
    if (!el || !ep) return;
    const sign = pnl >= 0 ? '+' : '';
    el.textContent = sign + fmtN(pnl) + (unit ? ' ' + unit : '');
    el.className   = 'text-lg font-bold fn ' + (pnl >= 0 ? 'text-emerald-400' : 'text-rose-400');
    ep.textContent = sign + fmtN(pct, 2) + '%';
    ep.className   = 'fn text-[10px] ' + (pnl >= 0 ? 'text-emerald-400' : 'text-rose-400');
  }
  setBar('d6ThaiPnl','d6ThaiPct',
    thaiPnlLive != null ? thaiPnlLive : (sum.thaiPnlTHB||0),
    thaiPctLive != null ? thaiPctLive : (sum.thaiPnlPct||0), '฿');
  setBar('d6USPnl',  'd6USPct',   usPnlTHB||0,       usPnlPct||0,       '฿');
  setBar('d6FxPnl',  'd6FxPct',   fxPnlUSD*fx,       fxPct||0,          '฿');

  const snaps = [...(appData?.snapshot||[])].sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  const snap  = snaps[0];
  const sdEl  = document.getElementById('d6SnapDate');
  const snEl  = document.getElementById('d6SnapNW');
  if (snap && sdEl && snEl) {
    sdEl.textContent = String(snap.date||'').slice(0,10);
    snEl.textContent = '฿' + fmtN(snap.netWorthTHB||0, 0);
  }

  const positions = [];
  (liveUsPos && liveUsPos.length ? liveUsPos : (sum.positions||[])).forEach(p => {
    if ((p.shares||0) > 0) positions.push({ ticker:p.ticker, diffTHB:(p.diffUSD||0)*fx, diffPct:p.diffPct||0, group:'US' });
  });
  (liveThaiPos && liveThaiPos.length ? liveThaiPos : (sum.thaiPositions||[])).forEach(p => {
    if ((p.shares||0) > 0) positions.push({ ticker:p.ticker, diffTHB:p.diffTHB||0, diffPct:p.diffPct||0, group:'TH' });
  });
  positions.sort((a,b) => b.diffPct - a.diffPct);
  const gainers = positions.filter(p=>p.diffPct>0).slice(0,4);
  const losers  = [...positions].reverse().filter(p=>p.diffPct<0).slice(0,4);

  function renderList(elId, list, color) {
    const el = document.getElementById(elId);
    if (!el) return;
    if (!list.length) { el.innerHTML='<div class="text-gray-600">-</div>'; return; }
    el.innerHTML = list.map(p => {
      const sign   = p.diffPct>=0 ? '+' : '';
      const grpCls = p.group==='TH' ? 'bg-teal-500/15 text-teal-400' : 'bg-blue-500/15 text-blue-400';
      return `<div class="flex items-center justify-between py-1.5 border-b border-[#21262d] last:border-0">
        <div class="flex items-center gap-2">
          <span class="text-[9px] px-1.5 py-0.5 rounded ${grpCls}">${p.group}</span>
          <span class="font-bold text-white">${p.ticker}</span>
        </div>
        <div class="text-right">
          <div class="font-bold ${color}">${sign}${fmtN(p.diffPct,2)}%</div>
          <div class="text-[10px] text-gray-500">${sign}฿${fmtN(Math.abs(p.diffTHB),0)}</div>
        </div>
      </div>`;
    }).join('');
  }
  renderList('d6Gainers', gainers, 'text-emerald-400');
  renderList('d6Losers',  losers,  'text-rose-400');

  const lu = document.getElementById('valLastUpdate');
  if (lu) lu.textContent = new Date().toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'});
}

const COINGECKO_URL = 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true';

function fetchBtcLive() {
  fetch(COINGECKO_URL, { cache:'no-store' })
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(j => {
      const b = j && j.bitcoin;
      if (b && Number(b.usd) > 0) { btcLive = { usd:Number(b.usd), chg:Number(b.usd_24h_change)||0 }; renderTicker(); }
    })
    .catch(() => {});
}

function renderTicker() {
  const sum  = appData?.summary || {};
  const btc  = btcLive ? btcLive.usd : (Number(rtData?.btcUSD) || Number(sum.btcUSD) || 0);
  const gold = Number(rtData?.goldWorld) || Number(sum.goldWorld) || 0;
  const thai = Number(rtData?.goldTH)    || Number(sum.goldTH)    || 0;
  const chip = (label, val, unit) => `
    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0d1117] border border-[#30363d] whitespace-nowrap flex-shrink-0">
      <span class="text-gray-400">${label}</span>
      <span class="text-white font-bold">${val > 0 ? unit + fmtN(val, 0) : '--'}</span>
    </span>`;
  const html = chip('BTC/USD', btc, '$') + chip('Gold Spot', gold, '$') + chip('Thai Gold', thai, '฿');
  ['tickerTop','tickerStrip'].forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = html; });
}

function exportMonthlyCSV() {
  if (!appData || !lastCalc) { alert('ข้อมูลยังไม่พร้อม กรุณารอโหลดเสร็จแล้วลองใหม่'); return; }
  const bkk      = new Date(Date.now() + 7*3600*1000).toISOString();
  const defMonth = bkk.slice(0,7);
  const input    = prompt('เลือกเดือนของรายงาน (YYYY-MM)', defMonth);
  if (input === null) return;
  const month = input.trim();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) { alert('รูปแบบเดือนไม่ถูกต้อง เช่น ' + defMonth); return; }

  const sum = appData.summary || {};
  const { fx, nw, terms, fxBalUSD, fxEqUSD, fxPnlUSD, fxPct } = lastCalc;
  const r2  = v => Math.round((Number(v)||0)*100)/100;
  const pct = (pnl, cost) => cost > 0 ? r2(pnl/cost*100) : 0;
  const cell = v => typeof v === 'number' ? (isFinite(v) ? String(v) : '0') : '"' + String(v==null?'':v).replace(/"/g,'""') + '"';
  const rows = [];
  const add  = arr => rows.push(arr.map(cell).join(','));
  const blank = () => rows.push('');

  add(['9AU Portfolio - Monthly Report']);
  add(['Report Month', month]);
  add(['Generated (Asia/Bangkok)', bkk.slice(0,16).replace('T',' ')]);
  add(['USD/THB', r2(fx)]);
  blank();
  add(['SUMMARY']);
  add(['Group','Cost THB','Market Value THB','P/L THB','P/L %','Cost USD','Market Value USD','P/L USD']);
  add(['Group-1 Cash','',r2(sum.cashTHB),'','','','','']);
  add(['Group-1 Bank','',r2(sum.bankTHB),'','','','','']);
  add(['Group-1 Emergency Fund','',r2(sum.emergencyTHB),'','','','','']);
  add(['Group-1 Liquidity Total','',r2(sum.totalGroup1THB),'','','','','']);
  add(['Group-4 Thai Stocks', r2(sum.thaiCostTHB), r2(sum.thaiMarketTHB), r2(sum.thaiPnlTHB),
       r2(sum.thaiPnlPct!=null?sum.thaiPnlPct:pct(sum.thaiPnlTHB,sum.thaiCostTHB)),'','','']);
  add(['Group-2 US Stocks & ETF', r2((sum.usCostUSD||0)*fx), r2((sum.usInvestUSD||0)*fx), r2((sum.usPnlUSD||0)*fx),
       r2(sum.usPnlPct), r2(sum.usCostUSD), r2(sum.usInvestUSD), r2(sum.usPnlUSD)]);
  add(['Group-3 FOREX MT5', r2(fxBalUSD*fx), r2(fxEqUSD*fx), r2(fxPnlUSD*fx),
       r2(fxPct), r2(fxBalUSD), r2(fxEqUSD), r2(fxPnlUSD)]);
  add(['NET WORTH TOTAL','',r2(nw),'','','',r2(nw/fx),'']);
  blank();
  add(['FOREX MT5 TERMINALS']);
  add(['Terminal','Detail','Balance USD','Equity USD','P/L USD','Growth %']);
  ['Terminal-01','Terminal-02','Terminal-03','Terminal-04'].forEach(k => {
    const t = terms[k] || {};
    const g = t.growth!=null ? t.growth : pct(t.pnlUSD||0, t.balanceUSD||0);
    add([t.terminalTitle||k, t.terminalDetail||'', r2(t.balanceUSD), r2(t.equityUSD), r2(t.pnlUSD), r2(g)]);
  });
  blank();
  add(['DAILY HISTORY (SNAPSHOT) - ' + month]);
  const snaps = (appData.snapshot||[])
    .filter(s => String(s.date||'').slice(0,7) === month)
    .sort((a,b) => String(a.date).localeCompare(String(b.date)));
  if (!snaps.length) { add(['ไม่มีข้อมูล SNAPSHOT ในเดือนนี้']); }
  else {
    const cols = [];
    snaps.forEach(s => Object.keys(s).forEach(k => { if (cols.indexOf(k)===-1) cols.push(k); }));
    add(cols);
    snaps.forEach(s => add(cols.map(k => {
      const v = s[k];
      if (k==='date') return String(v).slice(0,10);
      if (v===''||v==null) return '';
      return typeof v==='number' ? r2(v) : v;
    })));
  }
  const blob = new Blob(['\uFEFF' + rows.join('\r\n')], { type:'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href=url; a.download='Monthly_Report_'+month+'.csv';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const PIE_COLORS = ['#3b82f6','#10b981','#f59e0b','#a855f7','#ef4444'];

function renderAllocPie(sum, usMarketTHB, fxEqTHB, fx, thaiMarketLive, walletsTHB) {
  const walletVal = Number(walletsTHB) || 0;
  const data   = [(thaiMarketLive != null ? thaiMarketLive : (sum.thaiMarketTHB||0)), usMarketTHB||0, fxEqTHB, sum.totalGroup1THB||0, walletVal];
  const rawLbl = ['หุ้นไทย','หุ้นสหรัฐ','ตลาดค่าเงิน','สภาพคล่อง','เงินรอลงทุน (Wallet)'];
  const labels = rawLbl.map(l => typeof window.t === 'function' ? window.t(l) : l);
  const total  = data.reduce((a,b)=>a+b,0)||1;
  const ctx    = document.getElementById('chartAlloc');
  if (chartAlloc) chartAlloc.destroy();
  chartAlloc = new Chart(ctx, {
    type:'doughnut',
    data:{ labels, datasets:[{ data, backgroundColor:PIE_COLORS, borderColor:'#161b22', borderWidth:2 }] },
    options:{ responsive:true, maintainAspectRatio:false, animation:false, cutout:'65%', plugins:{ legend:{ display:false } } }
  });
  const leg  = document.getElementById('allocLegend');
  const urls = ['MyAssets_Thai.html','MyAssets_US.html','MyAssets_Forex.html','MyAssets.html','MyAssets_Cashflow.html'];
  leg.innerHTML = labels.map((l,i)=>`
    <a href="${urls[i]}" class="flex items-center gap-2 p-3 rounded-xl bg-[#0d1117] border border-[#30363d] hover:border-[${PIE_COLORS[i]}] transition cursor-pointer">
      <div class="w-3 h-3 rounded-full flex-shrink-0 pie-bg-${i}"></div>
      <div>
        <div class="text-[10px] text-gray-400">${l}</div>
        <div class="text-sm font-bold text-white">${fmtN(data[i],0)} ฿</div>
        <div class="text-[11px] pie-fg-${i}">${fmtN(data[i]/total*100,1)}%</div>
      </div>
    </a>`).join('');
}

function renderForexChart(terms) {
  const ctx = document.getElementById('chartForex');
  if (chartForex) chartForex.destroy();
  const keys = ['Terminal-01','Terminal-02','Terminal-03','Terminal-04'];
  const init = [380,580,1050,690];
  const cols = ['#3b82f6','#a855f7','#f59e0b','#10b981'];
  const trFn = s => typeof window.t === 'function' ? window.t(s) : s;
  chartForex = new Chart(ctx, {
    type:'line',
    data:{
      labels:[trFn('เริ่มพอร์ต (08/01)'), trFn('ปัจจุบัน')],
      datasets: keys.map((k,i)=>({
        label: (terms[k]?.terminalTitle||k),
        data:  [init[i], terms[k]?.equityUSD||init[i]],
        borderColor: cols[i], tension:0.2
      }))
    },
    options:{
      responsive:true, maintainAspectRatio:false, animation:false,
      plugins:{ legend:{ labels:{ color:'#8b949e', font:{ family:'JetBrains Mono', size:10 } } } },
      scales:{
        x:{ grid:{ color:'#21262d' }, ticks:{ color:'#8b949e' } },
        y:{ grid:{ color:'#21262d' }, ticks:{ color:'#8b949e', callback:v=>'$'+v } }
      }
    }
  });
}

function renderTrendChart(snaps) {
  const ctx = document.getElementById('chartTrend');
  if (chartTrend) chartTrend.destroy();
  const trFn = s => typeof window.t === 'function' ? window.t(s) : s;
  const list = [...snaps].sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const MON = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  const dayKey = s => String(s.date||'').slice(0,10);
  const shortLabel = s => {
    const p = dayKey(s).split('-');
    return p.length === 3 ? p[2] + '/' + p[1] : dayKey(s);
  };
  const fullLabel = s => {
    const p = dayKey(s).split('-');
    if (p.length !== 3) return dayKey(s);
    return (+p[2]) + ' ' + MON[(+p[1]) - 1] + ' ' + p[0];
  };
  chartTrend = new Chart(ctx, {
    type:'line',
    data:{
      labels: list.length ? list.map(shortLabel) : [trFn('วันนี้')],
      datasets:[{
        label:'Net Worth (THB)',
        data: list.length ? list.map(s=>s.netWorthTHB) : [appData?.summary?.grandTotalTHB||0],
        borderColor:'#58a6ff', backgroundColor:'rgba(88,166,255,.1)', fill:true, tension:0.3
      }]
    },
    options:{
      responsive:true, maintainAspectRatio:false, animation:false,
      interaction:{ mode:'index', intersect:false },
      plugins:{
        legend:{ display:false },
        tooltip:{
          callbacks:{
            title: items => items.length ? fullLabel(list[items[0].dataIndex]) : '',
            label: item => {
              const i = item.dataIndex;
              const cur = Number(list[i]?.netWorthTHB) || 0;
              const out = ['มูลค่า ฿' + fmtN(cur, 2)];
              if (i > 0) {
                const prev = Number(list[i-1]?.netWorthTHB) || 0;
                const diff = cur - prev;
                const pct = prev ? (diff / prev * 100) : 0;
                out.push('เปลี่ยน ' + (diff >= 0 ? '+' : '') + fmtN(diff, 2) + ' ฿ (' + (diff >= 0 ? '+' : '') + pct.toFixed(2) + '%)');
              } else {
                out.push('จุดเริ่มต้น');
              }
              return out;
            }
          }
        }
      },
      scales:{
        x:{ grid:{ color:'#21262d' }, ticks:{ color:'#8b949e', maxTicksLimit:8, autoSkip:true } },
        y:{ grid:{ color:'#21262d' }, ticks:{ color:'#8b949e', callback:v=>'฿'+fmtN(v,0) } }
      }
    }
  });
}

function triggerSnapshot() {
  if (!confirm('บันทึก Snapshot วันนี้?')) return;
  apiCall('saveSnapshot',{},res=>{ if(res.ok){alert('บันทึกสำเร็จ');invalidateCache();loadBootstrap();} });
}

function printPDF() {
  const btn = document.getElementById('btnPrintPDF');
  if (btn) { btn.textContent = 'กำลังสร้าง PDF...'; btn.disabled = true; }
  const element = document.getElementById('printArea');
  const opt = {
    margin: 5,
    filename: `Dashboard_${new Date().toISOString().slice(0,10)}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, backgroundColor: '#0d1117', scrollY: 0 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };
  html2pdf().set(opt).from(element).save().then(() => {
    if (btn) { btn.textContent = 'Print PDF'; btn.disabled = false; }
  }).catch((err) => {
    if (btn) { btn.textContent = 'Print PDF'; btn.disabled = false; }
    alert('ไม่สามารถสร้างไฟล์ PDF ได้: ' + err);
  });
}

function applyLivePrices(positions, priceMap, isTHB) {
  return positions.map(function(p) {
    var copy  = Object.assign({}, p);
    var fbKey = p.ticker.replace(/[.]/g, '_');
    var lp    = priceMap[p.ticker] !== undefined ? priceMap[p.ticker] : priceMap[fbKey];
    if (typeof lp === 'number' && lp > 0) {
      copy.currentPrice = lp;
      if (isTHB) {
        copy.marketTHB = copy.shares * lp;
        copy.diffTHB   = copy.marketTHB - (copy.costTHB || 0);
        copy.diffPct   = copy.costTHB > 0 ? copy.diffTHB / copy.costTHB * 100 : 0;
      } else {
        copy.marketUSD = copy.shares * lp;
        copy.diffUSD   = copy.marketUSD - (copy.costUSD || 0);
        copy.diffPct   = copy.costUSD > 0 ? copy.diffUSD / copy.costUSD * 100 : 0;
      }
    }
    return copy;
  });
}

function updateDashPriceLabel(hasLive) {
  var ids = ['priceSrcThaiLabel', 'priceSrcUSLabel'];
  var now = hasLive
    ? 'ราคาซิงค์ Firebase • อัปเดต ' + new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : 'ราคาจาก Server (Snapshot)';
  var cls = hasLive ? 'text-[10px] text-emerald-500/70 fn mt-1.5' : 'text-[10px] text-amber-500/70 fn mt-1.5';
  ids.forEach(function(id) {
    var el = document.getElementById(id);
    if (el) { el.textContent = now; el.className = cls; }
  });
}

function fmtN(n,d=2) { return (Number(n)||0).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}); }
function setText(id,v) { const el=document.getElementById(id); if(el)el.textContent=v; }
function setPnl(valId,pctId,val,pct,unit) {
  const el=document.getElementById(valId), pe=document.getElementById(pctId);
  if (el) { el.textContent=(val>=0?'+':'')+fmtN(val)+' '+unit; el.className='text-xl font-bold fn '+(val>=0?'text-emerald-400':'text-rose-400'); }
  if (pe) { pe.textContent=(pct>=0?'+':'')+fmtN(pct)+'%'; pe.className='fn text-[10px] px-1.5 py-0.5 rounded '+(pct>=0?'bg-emerald-500/20 text-emerald-300':'bg-rose-500/20 text-rose-300'); }
}
function openModal(id)  { document.getElementById(id)?.classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id)?.classList.add('hidden'); }

window.onLangChange = function() { if (appData) renderDashboard(); };

document.addEventListener('DOMContentLoaded', async () => {
  const overlay    = document.getElementById('pinOverlay');
  const subtitle   = document.getElementById('pinSubtitle');
  const cacheState = await tryLocalUnlock();

  if (cacheState === 'need_pin') {
    if (subtitle) subtitle.textContent = 'กรอกรหัสเพื่อปลดล็อก (verify local — 0 ms)';
    overlay.classList.remove('hidden');
    try {
      const raw = sessionStorage.getItem(SS_CACHE);
      if (raw) {
        const c = JSON.parse(raw);
        if (c?.data && (Date.now() - c.ts) < CACHE_TTL_MS) appData = c.data;
      }
    } catch(e) {}
  } else if (currentToken) {
    overlay.classList.add('hidden');
    unlockApp();
  } else {
    if (subtitle) subtitle.textContent = 'กรุณากรอกรหัสความปลอดภัย 6 หลัก';
    overlay.classList.remove('hidden');
  }
});
