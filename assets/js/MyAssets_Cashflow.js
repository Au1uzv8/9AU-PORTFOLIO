/* MyAssets_Cashflow.js — extracted from MyAssets_Cashflow.html */
'use strict';
const BACKEND = 'https://script.google.com/macros/s/AKfycbw_P74pybIzkQ0SSa0RuO8lFgjbgDh5KSerIoL9NcNR1IVAOJ0Jyz3Vb4-khVlsEfNN/exec';
const FB_CFG  = { apiKey:"***************************************", authDomain:"au-portfolio-7d687.firebaseapp.com", databaseURL:"https://au-portfolio-7d687-default-rtdb.asia-southeast1.firebasedatabase.app", projectId:"au-portfolio-7d687", storageBucket:"au-portfolio-7d687.firebasestorage.app", messagingSenderId:"806351101494", appId:"1:806351101494:web:c832da2ef2baff90d18297" };
const SS_CACHE = '9au_bscache';

let currentToken = localStorage.getItem('portfolio_token') || '';
let appData      = null;
let rtData       = null;

if (!currentToken) { location.replace('MyAssets.html'); }

firebase.initializeApp(FB_CFG);
const db = firebase.database();
db.ref('realtime').on('value', snap => {
  rtData = snap.val();
  if (rtData) {
    document.getElementById('hFx').textContent = fmtN(rtData.fxRate||33.14,2);
  }
});

function apiCall(action, payload, cb) {
  const cbName = 'jcb_'+Math.round(1e6*Math.random());
  const script = document.createElement('script');
  let done = false;
  const timer = setTimeout(()=>{ if(!done){done=true;cleanup();cb({ok:false,error:'timeout'});} },15000);
  window[cbName] = data=>{ if(!done){done=true;clearTimeout(timer);cleanup();cb(data);} };
  script.onerror = ()=>{ if(!done){done=true;clearTimeout(timer);cleanup();cb({ok:false,error:'network'});} };
  const ps = encodeURIComponent(JSON.stringify(payload||{}));
  script.src = `${BACKEND}?callback=${cbName}&action=${action}&token=${encodeURIComponent(currentToken)}&payload=${ps}&_t=${Date.now()}`;
  document.body.appendChild(script);
  function cleanup(){ delete window[cbName]; if(script.parentNode)script.parentNode.removeChild(script); }
}

function invalidateCache() { try { sessionStorage.removeItem(SS_CACHE); } catch(e) {} }

function loadBootstrap(cb) {
  document.getElementById('loadingBanner').classList.remove('hidden');
  apiCall('bootstrap',{},res=>{
    document.getElementById('loadingBanner').classList.add('hidden');
    if (!res.ok){ if(res.error?.includes('บัตรผ่าน'))logout(); return; }
    appData = res.data;
    try { sessionStorage.setItem(SS_CACHE, JSON.stringify({ data: appData, ts: Date.now() })); } catch(e) {}
    populateAccounts();
    populateTickers();
    renderCashflowView();
    if (cb) cb();
  });
}

function logout(){ currentToken=''; localStorage.removeItem('portfolio_token'); invalidateCache(); location.replace('MyAssets.html'); }

function renderCashflowView() {
  if (!appData) return;
  const fx  = rtData?.fxRate || appData?.summary?.fxRate || 33.14;
  const sum = appData?.summary || {};

  // Group-1
  setText('valG1Total',   fmtN(sum.totalGroup1THB) + ' ฿');
  setText('valCash',      fmtN(sum.cashTHB) + ' ฿');
  setText('valBank',      fmtN(sum.bankTHB) + ' ฿');
  setText('valEmergency', fmtN(sum.emergencyTHB) + ' ฿');

  // Wallet totals from cashflow records
  let divUSD=0, divTHB=0, sellUSD=0, sellTHB=0;
  (appData.cashflow || []).forEach(r => {
    const w    = r.wallet || 'general';
    const aU   = Number(r.amountUSD || r.amount_usd || 0);
    const aT   = Number(r.amountTHB || r.amount_thb || 0);
    const sign = r.type === 'in' ? 1 : -1;
    if (w === 'div_usd')  divUSD  += aU * sign;
    if (w === 'div_thb')  divTHB  += aT * sign;
    if (w === 'sell_usd') sellUSD += aU * sign;
    if (w === 'sell_thb') sellTHB += aT * sign;
  });

  const usdTotal = divUSD + sellUSD;
  const thbTotal = divTHB + sellTHB;

  // Breakdown cards
  setText('wDivUSD',  '$' + fmtN(divUSD));
  setText('wDivTHB',  fmtN(divTHB) + ' ฿');
  setText('wSellUSD', '$' + fmtN(sellUSD));
  setText('wSellTHB', fmtN(sellTHB) + ' ฿');

  // Total cards
  setText('wUSDTotal',    '$' + fmtN(usdTotal));
  setText('wUSDTotalTHB', '≈ ' + fmtN(usdTotal * fx) + ' ฿');
  setText('wTHBTotal',    fmtN(thbTotal) + ' ฿');
  setText('wUSDRate',     'FX: ' + fmtN(fx, 2));

  // Color total by sign
  const uEl = document.getElementById('wUSDTotal');
  const tEl = document.getElementById('wTHBTotal');
  if (uEl) uEl.className = 'text-2xl font-bold fn ' + (usdTotal >= 0 ? 'text-blue-300' : 'text-rose-400');
  if (tEl) tEl.className = 'text-2xl font-bold fn ' + (thbTotal >= 0 ? 'text-teal-300' : 'text-rose-400');

  // Render table
  renderCashflowTable();
}

function setText(id, v) { const el=document.getElementById(id); if(el)el.textContent=v; }


function openCashflowModal() {
  document.getElementById('cfDate').value     = new Date().toISOString().slice(0,10);
  document.getElementById('cfAmount').value   = '';
  document.getElementById('cfNote').value     = '';
  document.getElementById('cfWallet').value   = 'usd';
  document.getElementById('cfTicker').value   = '';
  onWalletOrCategoryChange();
  openModal('modalCashflow');
}

/* Interlock — กระเป๋า → หมวดหมู่ → ทิศทาง + จำนวนเงิน label */
function onWalletOrCategoryChange() {
  const uiWallet  = document.getElementById('cfWallet').value;    // 'usd' | 'thb' | 'general'
  const catSel    = document.getElementById('cfCategory');
  const typeSel   = document.getElementById('cfType');
  const accountRow= document.getElementById('cfAccountRow');
  const tickerBox = document.getElementById('tickerBox');
  const lblAmount = document.getElementById('lblAmount');

  // Update category options based on wallet
  const opts = {
    usd:     [['ซื้อ/ขาย','ซื้อ / ขาย'], ['โอนออก','โอนออก'], ['รับโอนปันผล','รับโอนปันผล'], ['เงินสดค้างกระเป๋า','เงินสดค้างกระเป๋า']],
    thb:     [['ซื้อ/ขาย','ซื้อ / ขาย'], ['โอนเข้า','โอนเข้า (รับโอนจากภายนอก)'], ['รับโอนปันผล','รับโอนปันผล'], ['เงินสดค้างกระเป๋า','เงินสดค้างกระเป๋า']],
    general: [['โอนเข้าลงทุน (รอซื้อ)','โอนเข้าลงทุน (รอซื้อ)'], ['เงินสดค้างกระเป๋า','เงินสดค้างกระเป๋า']]
  }[uiWallet] || [];
  const curCat = catSel.value;
  catSel.innerHTML = opts.map(([v,t]) => `<option value="${v}"${v===curCat?' selected':''}>${t}</option>`).join('');
  const category = catSel.value;

  // Amount label
  lblAmount.textContent = uiWallet === 'usd' ? 'จำนวนเงิน ($)' : 'จำนวนเงิน (฿)';

  // Account row: show only for general
  if (accountRow) {
    accountRow.style.display = uiWallet === 'general' ? '' : 'none';
  }

  // Ticker box: show for รับโอนปันผล (USD or THB wallet)
  if (tickerBox) {
    if (category === 'รับโอนปันผล' && uiWallet !== 'general') {
      tickerBox.classList.remove('hidden');
    } else {
      tickerBox.classList.add('hidden');
      document.getElementById('cfTicker').value = '';
    }
  }

  // Auto-direction interlock
  const dirMap = {
    'ซื้อ/ขาย':                  'out',
    'โอนออก':                    'out',
    'รับโอนปันผล':               'in',
    'เงินสดค้างกระเป๋า':         'in',
    'โอนเข้า':                   'in',
    'โอนเข้าลงทุน (รอซื้อ)':     'out',
  };
  typeSel.value = dirMap[category] || 'in';
}



/* ── Wallet Manual Adjust ─────────────────────────────────────── */
let _adjWallet = 'usd', _adjType = 'in';

function openWalletAdjust(walletUI) {
  _adjWallet = walletUI;
  _adjType   = 'in';
  document.getElementById('adjDate').value   = new Date().toISOString().slice(0,10);
  document.getElementById('adjAmount').value = '';
  document.getElementById('adjNote').value   = '';
  document.getElementById('adjWalletLabel').textContent = walletUI === 'usd' ? 'กระเป๋า USD' : 'กระเป๋า ฿';
  document.getElementById('adjAmtLabel').textContent    = walletUI === 'usd' ? 'จำนวน ($)' : 'จำนวน (฿)';
  setAdjType('in');
  openModal('modalWalletAdjust');
}

function setAdjType(t) {
  _adjType = t;
  document.getElementById('btnAdjIn').className  = t === 'in'
    ? 'flex-1 py-2 rounded-xl font-bold border border-emerald-500 bg-emerald-600/30 text-emerald-300 text-xs'
    : 'flex-1 py-2 rounded-xl font-bold border border-[#30363d] bg-[#21262d] text-gray-400 text-xs';
  document.getElementById('btnAdjOut').className = t === 'out'
    ? 'flex-1 py-2 rounded-xl font-bold border border-rose-500 bg-rose-600/30 text-rose-300 text-xs'
    : 'flex-1 py-2 rounded-xl font-bold border border-[#30363d] bg-[#21262d] text-gray-400 text-xs';
}

function submitWalletAdjust() {
  const date   = document.getElementById('adjDate').value;
  const amount = Number(document.getElementById('adjAmount').value) || 0;
  const note   = document.getElementById('adjNote').value.trim() || 'ปรับยอด Manual';
  if (!date || amount <= 0) return alert('กรุณาระบุวันที่และจำนวนเงิน');

  const btn = document.getElementById('btnSaveAdj');
  btn.textContent = 'กำลังบันทึก...'; btn.disabled = true;

  const payload = {
    date, type: _adjType,
    wallet:     _adjWallet === 'usd' ? 'sell_usd' : 'sell_thb',
    category:   'ปรับยอด Manual',
    amountUSD:  _adjWallet === 'usd' ? amount : 0,
    amountTHB:  _adjWallet === 'thb' ? amount : 0,
    amount_usd: _adjWallet === 'usd' ? amount : 0,
    amount_thb: _adjWallet === 'thb' ? amount : 0,
    note
  };
  apiCall('addCashflow', payload, res => {
    btn.textContent = 'บันทึก'; btn.disabled = false;
    if (res.ok) { closeModal('modalWalletAdjust'); invalidateCache(); loadBootstrap(); }
    else alert('ผิดพลาด: ' + res.error);
  });
}

/* ── Transfer Modal ───────────────────────────────────────────── */
function openTransferModal() {
  const fx = rtData?.fxRate || appData?.summary?.fxRate || 33.14;
  document.getElementById('trDate').value   = new Date().toISOString().slice(0,10);
  document.getElementById('trFromAmt').value = '';
  document.getElementById('trToAmt').value   = '';
  document.getElementById('trNote').value    = '';
  document.getElementById('trFromWallet').value = 'thb';
  document.getElementById('trToWallet').value   = 'usd';
  document.getElementById('trFxDisplay').textContent = fmtN(fx, 2);
  updateTransferLabels();
  openModal('modalTransfer');
}

/* v9.7.90 — แลกตามส่วนขาด: กระเป๋าติดลบ → เติมจำนวนที่ต้องแลกให้อัตโนมัติ */
function openTransferShortfall() {
  const w = (appData && appData.summary && appData.summary.wallets) || {};
  const fx = rtData?.fxRate || appData?.summary?.fxRate || 33.14;
  const usd = (Number(w.sellUSD) || 0) + (Number(w.divUSD) || 0);
  const thb = (Number(w.sellTHB) || 0) + (Number(w.divTHB) || 0);
  let from = '', to = '', amt = 0;
  if (thb < -0.005 && usd > 0.005) {
    from = 'usd'; to = 'thb';
    amt = Math.ceil((Math.abs(thb) / fx) * 100) / 100;
  } else if (usd < -0.005 && thb > 0.005) {
    from = 'thb'; to = 'usd';
    amt = Math.ceil((Math.abs(usd) * fx) * 100) / 100;
  } else {
    alert('กระเป๋าไม่ติดลบ — ไม่มีส่วนขาดให้แลก');
    return;
  }
  openTransferModal();
  document.getElementById('trFromWallet').value = from;
  document.getElementById('trToWallet').value = to;
  updateTransferLabels();
  document.getElementById('trFromAmt').value = amt;
  onTransferAmtInput('from');
  document.getElementById('trNote').value = 'แลกตามส่วนขาดจากการซื้อ (auto)';
  document.getElementById('trFxDisplay').textContent = fmtN(fx, 2);
}

function updateTransferLabels() {
  const from = document.getElementById('trFromWallet').value;
  const to   = document.getElementById('trToWallet').value;
  document.getElementById('trFromLabel').textContent = from === 'usd' ? 'จำนวน ($)' : 'จำนวน (฿)';
  document.getElementById('trToLabel').textContent   = to   === 'usd' ? 'จำนวน ($)' : 'จำนวน (฿)';
  const dirEl = document.getElementById('trDirectionLabel');
  if (dirEl) dirEl.textContent = `${from==='usd'?'$':'฿'} → ${to==='usd'?'$':'฿'}`;
}

function swapTransferWallets() {
  const fromSel = document.getElementById('trFromWallet');
  const toSel   = document.getElementById('trToWallet');
  const tmp = fromSel.value;
  fromSel.value = toSel.value;
  toSel.value   = tmp;
  updateTransferLabels();
  // Recalculate amounts
  const fromAmt = Number(document.getElementById('trFromAmt').value) || 0;
  const toAmt   = Number(document.getElementById('trToAmt').value)   || 0;
  if (fromAmt > 0) onTransferAmtInput('from');
  else if (toAmt > 0) onTransferAmtInput('to');
}

function onTransferChange(which) {
  // Prevent both wallets being same
  const from = document.getElementById('trFromWallet');
  const to   = document.getElementById('trToWallet');
  if (which === 'from' && from.value === to.value) {
    to.value = from.value === 'usd' ? 'thb' : 'usd';
  } else if (which === 'to' && from.value === to.value) {
    from.value = to.value === 'usd' ? 'thb' : 'usd';
  }
  updateTransferLabels();
  // Recalculate
  const fromAmt = Number(document.getElementById('trFromAmt').value) || 0;
  if (fromAmt > 0) onTransferAmtInput('from');
}

function onTransferAmtInput(which) {
  const fx      = rtData?.fxRate || appData?.summary?.fxRate || 33.14;
  const from    = document.getElementById('trFromWallet').value;
  const to      = document.getElementById('trToWallet').value;
  const fromEl  = document.getElementById('trFromAmt');
  const toEl    = document.getElementById('trToAmt');
  document.getElementById('trFxDisplay').textContent = fmtN(fx, 2);

  if (which === 'from') {
    const amt = Number(fromEl.value) || 0;
    if (!amt) { toEl.value = ''; return; }
    // ฿ → USD: divide; USD → ฿: multiply
    if (from === 'thb' && to === 'usd') toEl.value = fmtRaw(amt / fx);
    else if (from === 'usd' && to === 'thb') toEl.value = fmtRaw(amt * fx);
    else toEl.value = fmtRaw(amt);
  } else {
    const amt = Number(toEl.value) || 0;
    if (!amt) { fromEl.value = ''; return; }
    if (from === 'thb' && to === 'usd') fromEl.value = fmtRaw(amt * fx);
    else if (from === 'usd' && to === 'thb') fromEl.value = fmtRaw(amt / fx);
    else fromEl.value = fmtRaw(amt);
  }
}

function fmtRaw(n) { return Math.round(Number(n) * 10000) / 10000; }

function submitTransfer() {
  const date    = document.getElementById('trDate').value;
  const fromW   = document.getElementById('trFromWallet').value;
  const toW     = document.getElementById('trToWallet').value;
  const fromAmt = Number(document.getElementById('trFromAmt').value) || 0;
  const toAmt   = Number(document.getElementById('trToAmt').value)   || 0;
  const note    = document.getElementById('trNote').value.trim();
  const fx      = rtData?.fxRate || appData?.summary?.fxRate || 33.14;

  if (!date || fromAmt <= 0 || toAmt <= 0) return alert('กรุณาระบุวันที่และจำนวนเงินทั้งสองฝั่ง');

  const btn = document.getElementById('btnSaveTransfer');
  btn.textContent = 'กำลังโอน...'; btn.disabled = true;

  const dirTxt = `${fromW==='usd'?'$':'฿'} → ${toW==='usd'?'$':'฿'} (FX ${fmtN(fx,2)})`;
  // Record 1: จ่ายออกจาก source wallet
  const rec1 = {
    date, type: 'out',
    wallet:     fromW === 'usd' ? 'sell_usd' : 'sell_thb',
    category:  'แลกเปลี่ยนสกุลเงิน',
    amountUSD:  fromW === 'usd' ? fromAmt : 0,
    amountTHB:  fromW === 'thb' ? fromAmt : 0,
    amount_usd: fromW === 'usd' ? fromAmt : 0,
    amount_thb: fromW === 'thb' ? fromAmt : 0,
    note: note || `จ่ายออก ${dirTxt}`
  };

  // Record 2: รับเข้าที่ destination wallet
  const rec2 = {
    date, type: 'in',
    wallet:     toW === 'usd' ? 'sell_usd' : 'sell_thb',
    category:  'แลกเปลี่ยนสกุลเงิน',
    amountUSD:  toW === 'usd' ? toAmt : 0,
    amountTHB:  toW === 'thb' ? toAmt : 0,
    amount_usd: toW === 'usd' ? toAmt : 0,
    amount_thb: toW === 'thb' ? toAmt : 0,
    note: note || `รับเข้า ${dirTxt}`
  };

  // 2 sequential calls
  apiCall('addCashflow', rec1, r1 => {
    if (!r1.ok) {
      btn.textContent = 'โอน'; btn.disabled = false;
      return alert('บันทึก Record 1 ผิดพลาด: ' + r1.error);
    }
    apiCall('addCashflow', rec2, r2 => {
      btn.textContent = 'โอน'; btn.disabled = false;
      if (r2.ok) {
        closeModal('modalTransfer');
        invalidateCache();
        loadBootstrap();
      } else alert('บันทึก Record 2 ผิดพลาด: ' + r2.error);
    });
  });
}

/* ── Cashflow Table ───────────────────────────────────────────── */
function renderCashflowTable() {
  const tbody = document.getElementById('cashflowTableBody');
  if (!tbody || !appData?.cashflow) return;
  const rows = [...(appData.cashflow || [])].reverse();
  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="py-6 text-center text-gray-500">ยังไม่มีรายการ</td></tr>';
    return;
  }
  const fx = rtData?.fxRate || appData?.summary?.fxRate || 33.14;
  tbody.innerHTML = rows.map(r => {
    const aU  = Number(r.amountUSD || r.amount_usd || 0);
    const aT  = Number(r.amountTHB || r.amount_thb || 0);
    const isIn = r.type === 'in';
    const sign = isIn ? '+' : '-';
    const cls  = isIn ? 'text-emerald-400' : 'text-rose-400';
    const usdStr = aU ? `${sign}$${fmtN(Math.abs(aU))}` : '—';
    const thbStr = aT ? `${sign}฿${fmtN(Math.abs(aT))}` : (aU ? `${sign}฿${fmtN(Math.abs(aU)*fx)}` : '—');
    const walletLabel = {
      sell_usd:'sell_usd', div_usd:'div_usd', sell_thb:'sell_thb', div_thb:'div_thb', general:'general'
    }[r.wallet] || r.wallet || '—';
    const tickerInfo = r.ticker ? `Ticker: ${r.ticker}` : '';
    return `<tr class="hover:bg-[#1c2128] transition">
      <td class="py-2 px-3 text-gray-400 fn text-[11px]">${String(r.date||'').slice(0,10)}</td>
      <td class="py-2 px-3"><span class="px-2 py-0.5 rounded text-[10px] font-bold bg-[#21262d] text-gray-300">${walletLabel}</span></td>
      <td class="py-2 px-3 text-gray-300">${r.category||'—'}</td>
      <td class="py-2 px-3 fn text-[11px] text-gray-400">${tickerInfo}</td>
      <td class="py-2 px-3 fn font-bold ${cls}">${usdStr}</td>
      <td class="py-2 px-3 fn font-bold ${cls}">${thbStr}</td>
      <td class="py-2 px-3 text-gray-500 text-[11px]">${r.note||''}</td>
      <td class="py-2 px-3 no-print"><button onclick="deleteCashflow('${r.id}')" class="text-rose-500 hover:text-rose-400 text-[11px]">ลบ</button></td>
    </tr>`;
  }).join('');
}

/* เติมรายชื่อ Ticker เฉพาะที่ถือครองอยู่ปัจจุบัน (shares > 0) ทั้งหุ้นไทยและสหรัฐ */
function populateTickers() {
  const dl = document.getElementById('tickerList');
  if (!dl || !appData || !appData.summary) return;
  const set = new Set();
  
  // กรองเฉพาะหุ้น US ที่ถือครองอยู่ปัจจุบัน (shares > 0)
  (appData.summary.positions || []).forEach(p => {
    if (p.ticker && Number(p.shares) > 0) set.add(p.ticker);
  });
  
  // กรองเฉพาะหุ้นไทยที่ถือครองอยู่ปัจจุบัน (shares > 0)
  (appData.summary.thaiPositions || []).forEach(p => {
    if (p.ticker && Number(p.shares) > 0) set.add(p.ticker);
  });

  dl.innerHTML = Array.from(set).map(tk => `<option value="${tk}">`).join('');
}

function submitCashflow() {
  const date     = document.getElementById('cfDate').value;
  const uiWallet = document.getElementById('cfWallet').value;    // 'usd' | 'thb' | 'general'
  const category = document.getElementById('cfCategory').value;
  const type     = document.getElementById('cfType').value;
  const account  = uiWallet === 'general' ? document.getElementById('cfAccount').value : '';
  const ticker   = document.getElementById('cfTicker').value.trim().toUpperCase();
  const amount   = Number(document.getElementById('cfAmount').value) || 0;
  const note     = document.getElementById('cfNote').value.trim();
  const fx       = rtData?.fxRate || appData?.summary?.fxRate || 33.14;

  if (!date || amount <= 0) return alert('กรุณาระบุวันที่และจำนวนเงินให้ถูกต้อง');

  // Map UI wallet + category → backend wallet key
  const WALLET_MAP = {
    usd: {
      'ซื้อ/ขาย':           'sell_usd',
      'โอนออก':             'sell_usd',
      'รับโอนปันผล':        'div_usd',
      'เงินสดค้างกระเป๋า':  'sell_usd',
    },
    thb: {
      'ซื้อ/ขาย':                   'sell_thb',
      'โอนเข้า':                    'sell_thb',
      'รับโอนปันผล':                'div_thb',
      'เงินสดค้างกระเป๋า':          'sell_thb',
    },
    general: { default: 'general' }
  };
  const walletKey = (WALLET_MAP[uiWallet] || {})[category] || 'general';

  // Amount fields: USD wallet → amountUSD, THB wallet → amountTHB
  const amountUSD = uiWallet === 'usd' ? amount : 0;
  const amountTHB = uiWallet !== 'usd' ? amount : Math.round(amount * fx * 100) / 100;

  const btn = document.getElementById('btnSaveCF');
  btn.textContent = 'กำลังบันทึก...'; btn.disabled = true;

  apiCall('addCashflow', {
    date, type, wallet: walletKey, category, account, ticker,
    amountTHB, amountUSD, amount_usd: amountUSD, amount_thb: amountTHB, note
  }, res => {
    btn.textContent = 'บันทึก'; btn.disabled = false;
    if (res.ok) { closeModal('modalCashflow'); invalidateCache(); loadBootstrap(); }
    else alert('ผิดพลาด: ' + res.error);
  });
}

function deleteCashflow(id) {
  if (!confirm('ยืนยันลบรายการนี้?')) return;
  apiCall('deleteCashflow', { id }, res => {
    if (res.ok) { invalidateCache(); loadBootstrap(); }
    else alert('ผิดพลาด: '+res.error);
  });
}

/* Group-1 Account Manager Modals */
function populateAccounts() {
  const sel = document.getElementById('accSelect');
  if(!sel || !appData?.accounts) return;
  const accs = appData.accounts.filter(a => a.currency === 'THB' && a.id !== 'A4' && a.id !== 'A5');
  sel.innerHTML = accs.map(a => `<option value="${a.id}">${a.name}</option>`).join('');
  onAccChange();
}
function onAccChange() {
  const id = document.getElementById('accSelect').value;
  const acc = (appData?.accounts || []).find(a => a.id === id);
  if (acc) document.getElementById('accBalance').value = acc.openingBalance || 0;
}
function openAccountModal() { openModal('modalAccount'); }
function submitUpdateAccount() {
  const id = document.getElementById('accSelect').value;
  const bal = Number(document.getElementById('accBalance').value);
  apiCall('updateAccount', { id, openingBalance: bal }, res => {
    if (res.ok) { closeModal('modalAccount'); invalidateCache(); loadBootstrap(); }
    else alert('ผิดพลาด: '+res.error);
  });
}

function exportCashflowCSV() {
  if (!appData?.cashflow) return;
  const h = ['id','date','type','wallet','category','account','ticker','amount_usd','amount_thb','note'];
  // Explicit map: CSV header (snake_case) → actual object key (camelCase with abbreviations)
  const KEY_MAP = { 'amount_usd': 'amountUSD', 'amount_thb': 'amountTHB' };
  let csv = h.join(',') + '\n';
  appData.cashflow.forEach(r => {
    csv += h.map(k => {
      const val = r[k] !== undefined ? r[k] : (r[KEY_MAP[k]] !== undefined ? r[KEY_MAP[k]] : '');
      return `"${String(val).replace(/"/g,'""')}"`;
    }).join(',') + '\n';
  });
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Cashflow_${new Date().toISOString().slice(0,10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/* ── Print PDF ───────────────────────────────────────────── */
function printPDF(){
  const btn = document.getElementById('btnPrintPDF');
  if (btn) { btn.textContent = 'กำลังสร้าง PDF...'; btn.disabled = true; }
  const element = document.getElementById('printArea');
  const opt = {
    margin:       5,
    filename:     `Cashflow_${new Date().toISOString().slice(0,10)}.pdf`,
    image:        { type: 'jpeg', quality: 0.98 },
    html2canvas:  { scale: 2, useCORS: true, backgroundColor: '#0d1117', scrollY: 0 },
    jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };
  html2pdf().set(opt).from(element).save().then(() => {
    if (btn) { btn.textContent = 'Print PDF'; btn.disabled = false; }
  }).catch((err) => {
    if (btn) { btn.textContent = 'Print PDF'; btn.disabled = false; }
    alert('ไม่สามารถสร้างไฟล์ PDF ได้: ' + err);
  });
}

function fmtN(n,d=2){ return (Number(n)||0).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}); }
function openModal(id){ document.getElementById(id).classList.remove('hidden'); }
function closeModal(id){ document.getElementById(id).classList.add('hidden'); }

document.addEventListener('DOMContentLoaded', loadBootstrap);
