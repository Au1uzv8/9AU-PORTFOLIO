/* MyAssets_Thai.js — extracted from MyAssets_Thai.html */
'use strict';
const BACKEND = 'https://script.google.com/macros/s/AKfycbw_P74pybIzkQ0SSa0RuO8lFgjbgDh5KSerIoL9NcNR1IVAOJ0Jyz3Vb4-khVlsEfNN/exec';
const FB_CFG  = { apiKey:"***************************************", authDomain:"au-portfolio-7d687.firebaseapp.com", databaseURL:"https://au-portfolio-7d687-default-rtdb.asia-southeast1.firebasedatabase.app", projectId:"au-portfolio-7d687", storageBucket:"au-portfolio-7d687.firebasestorage.app", messagingSenderId:"806351101494", appId:"1:806351101494:web:c832da2ef2baff90d18297" };
const SS_CACHE = '9au_bscache';

let currentToken = localStorage.getItem('portfolio_token') || '';
let appData      = null;
let rtData       = null;
let selectedThaiSide = 'BUY';
let thaiEditId   = null;
let activeThaiTicker = null;
let chartTG = null, chartTS = null;
const PIE_COLORS = ['#3b82f6','#10b981','#f59e0b','#a855f7','#ef4444','#06b6d4','#84cc16','#f97316'];

if (!currentToken) { location.replace('MyAssets.html'); }

firebase.initializeApp(FB_CFG);
const db = firebase.database();
db.ref('realtime').on('value', snap => {
  rtData = snap.val();
  if (rtData) {
    document.getElementById('hFx').textContent = fmtN(rtData.fxRate||33.14,2);
    renderThaiView();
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
    renderThaiView();
    if (cb) cb();
  });
}

function logout(){ currentToken=''; localStorage.removeItem('portfolio_token'); invalidateCache(); location.replace('MyAssets.html'); }

function range52Cell(cur, low, high, dec) {
  cur = Number(cur) || 0; low = Number(low) || 0; high = Number(high) || 0;
  if (!(high > low) || cur <= 0) return '<span class="text-gray-600">-</span>';
  const pct = Math.max(0, Math.min(100, (cur - low) / (high - low) * 100));
  const p0  = Math.round(pct);
  return `<div class="flex items-center gap-1.5 min-w-[170px] justify-center" title="52W Low ${fmtN(low,dec)} / High ${fmtN(high,dec)} (ตำแหน่งราคา ${p0}%)">
      <span class="text-[10px] text-gray-500">${fmtN(low,dec)}</span>
      <div class="relative flex-1 h-1.5 bg-[#21262d] rounded-full">
        <div class="h-full rounded-full bg-gradient-to-r from-blue-500 to-emerald-400" style="width:${pct}%"></div>
        <div class="absolute w-2.5 h-2.5 rounded-full bg-white border-2 border-blue-500" style="top:-3px;left:calc(${pct}% - 5px)"></div>
      </div>
      <span class="text-[10px] text-gray-500">${fmtN(high,dec)}</span>
      <span class="text-[10px] font-bold text-blue-300 w-8 text-right">${p0}%</span>
    </div>`;
}
function get52(p) {
  const s = rtData?.stats52?.[p.ticker];
  return { low: (s && s.low52) || p.low52, high: (s && s.high52) || p.high52 };
}

function renderThaiView() {
  if (!appData) return;
  const sum   = appData.summary || {};
  const thai  = sum.thaiPositions || [];
  const wl    = (sum.watchlist||[]).filter(w=>w.ticker?.startsWith('BKK:'));
  const priceMap = rtData?.priceMap || {};

  thai.forEach(p => {
    if (priceMap[p.ticker]) {
      const lp = priceMap[p.ticker];
      p.currentPrice = lp;
      p.marketTHB    = p.shares * lp;
      p.diffTHB      = p.marketTHB - p.costTHB;
      p.diffPct      = p.costTHB > 0 ? (p.diffTHB/p.costTHB*100) : 0;
    }
  });

  const totalMarket = thai.reduce((a,p)=>a+p.marketTHB,0);
  const totalCost   = thai.reduce((a,p)=>a+p.costTHB,0);
  const pnl = totalMarket - totalCost;
  const pct = totalCost>0 ? pnl/totalCost*100 : 0;

  document.getElementById('thaiCost').textContent   = fmtN(totalCost);
  document.getElementById('thaiMarket').textContent = fmtN(totalMarket);
  const pEl = document.getElementById('thaiPnlEl');
  pEl.textContent = (pnl>=0?'+':'')+fmtN(pnl)+' ฿ ('+(pct>=0?'+':'')+fmtN(pct)+'%)';
  pEl.className   = 'text-lg font-bold fn mt-1 '+(pnl>=0?'text-emerald-400':'text-rose-400');
  document.getElementById('thaiWLCount').textContent = wl.length;

  const tbody = document.getElementById('thaiHoldingsBody');
  if (!thai.length) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-gray-500">ยังไม่มีหุ้นไทยในพอร์ต</td></tr>`;
  } else {
    tbody.innerHTML = thai.map(p=>{
      const g = p.diffTHB>=0;
      return `<tr class="hover:bg-[#1c2128] transition select-none cursor-pointer" ondblclick="openThaiTargetModal('${p.ticker}',${p.targetBuyPrice||0},${p.targetSellPrice||0})">
        <td class="py-3 px-4 font-bold text-white">${p.ticker}</td>
        <td class="py-3 px-3 text-right text-gray-200">${fmtN(p.shares,0)}</td>
        <td class="py-3 px-3 text-right text-gray-400">${fmtN(p.avgCost)}</td>
        <td class="py-3 px-3 text-right font-semibold text-white">${fmtN(p.currentPrice)}</td>
        <td class="py-3 px-3">${(()=>{const r=get52(p);return range52Cell(p.currentPrice,r.low,r.high,2);})()}</td>
        <td class="py-3 px-3 text-right font-bold text-teal-300">${fmtN(p.costTHB)}</td>
        <td class="py-3 px-3 text-right font-bold text-white">${fmtN(p.marketTHB)}</td>
        <td class="py-3 px-3 text-right font-semibold ${g?'text-emerald-400':'text-rose-400'}">${g?'+':''}${fmtN(p.diffTHB)}</td>
        <td class="py-3 px-4 text-right"><span class="px-2 py-0.5 rounded text-[11px] font-bold ${g?'bg-emerald-500/20 text-emerald-300':'bg-rose-500/20 text-rose-300'}">${g?'+':''}${fmtN(p.diffPct)}%</span></td>
      </tr>`;
    }).join('');
  }

  renderThaiLogs();
  renderThaiPies(thai);
  renderThaiWLTable(wl);
}

function renderThaiLogs() {
  const q    = (document.getElementById('filterThaiTicker').value||'').toUpperCase();
  const tbody= document.getElementById('thaiLogsBody');
  let list   = (appData?.thaiTrades||[]).slice().reverse();
  if (q) list = list.filter(t=>(t.ticker||'').toUpperCase().includes(q));
  if (!list.length) { tbody.innerHTML=`<tr><td colspan="9" class="py-6 text-center text-gray-500">ไม่พบรายการ</td></tr>`; return; }
  tbody.innerHTML = list.map(t=>`
    <tr class="hover:bg-[#1c2128]">
      <td class="py-3 px-4 text-gray-300">${t.date}</td>
      <td class="py-3 px-3"><span class="px-2 py-0.5 rounded text-[10px] border border-teal-500/30 text-teal-300">${t.side}</span></td>
      <td class="py-3 px-3 font-bold text-white">${t.ticker}</td>
      <td class="py-3 px-3 text-right text-gray-200">${fmtN(t.shares,0)}</td>
      <td class="py-3 px-3 text-right text-gray-300">${fmtN(t.price)}</td>
      <td class="py-3 px-3 text-right text-gray-400">${fmtN(t.commission)}</td>
      <td class="py-3 px-3 text-right text-gray-400">${fmtN(t.clearingFee||0)}</td>
      <td class="py-3 px-3 text-right font-semibold text-white">${fmtN(t.netTHB)}</td>
      <td class="no-print py-3 px-4 text-center flex gap-2 justify-center">-</td>
    </tr>`).join('');
}

function renderThaiPies(thai) {
  const gMap={};
  thai.forEach(p=>{ gMap[p.group||'อื่นๆ']=(gMap[p.group||'อื่นๆ']||0)+p.marketTHB; });
  buildPie('chartThaiGroup',Object.keys(gMap),Object.values(gMap),(c)=>chartTG=c,chartTG);
  buildPie('chartThaiStock',thai.map(p=>p.ticker),thai.map(p=>p.marketTHB),(c)=>chartTS=c,chartTS,'legendThaiStock');
}

function buildPie(canvasId,labels,data,setter,old,legId) {
  labels=labels.map(l=>t(l));
  const ctx=document.getElementById(canvasId); if(!ctx)return;
  if(old) old.destroy();
  const chart=new Chart(ctx,{
    type:'doughnut',
    data:{labels,datasets:[{data,backgroundColor:PIE_COLORS.slice(0,data.length),borderColor:'#161b22',borderWidth:2}]},
    options:{responsive:true,maintainAspectRatio:false,animation:false,cutout:'60%',plugins:{legend:{display:!legId}}}
  });
  setter(chart);
  if(legId){
    const total=data.reduce((a,b)=>a+b,0)||1;
    const leg=document.getElementById(legId);
    if(leg)leg.innerHTML=labels.map((l,i)=>`
      <div class="flex items-center gap-1.5 py-0.5">
        <div class="w-2.5 h-2.5 rounded-full flex-shrink-0 ${PIE_COLORS[i] ? 'pie-bg-'+i : 'pie-bg-fallback'}"></div>
        <span class="text-[10px] text-gray-300 fn truncate">${l}</span>
        <span class="text-[10px] text-gray-500 ml-auto fn">${fmtN(data[i]/total*100,1)}%</span>
      </div>`).join('');
  }
}

function renderThaiWLTable(wl) {
  wl = wl || ((appData?.summary?.watchlist||[]).filter(w=>w.ticker?.startsWith('BKK:')));
  const tbody=document.getElementById('thaiWLBody');
  if(!tbody)return;
  if(!wl.length){ tbody.innerHTML=`<tr><td colspan="6" class="py-6 text-center text-gray-500">ยังไม่มีหุ้นไทยใน Watchlist</td></tr>`; return; }
  tbody.innerHTML=wl.map(w=>`
    <tr class="hover:bg-[#1c2128] transition select-none cursor-pointer" title="ดับเบิลคลิกเพื่อตั้งราคาเป้าหมาย" ondblclick="openThaiTargetModal('${w.ticker}',${w.targetBuyPrice||0},${w.targetSellPrice||0})">
      <td class="py-2.5 px-3 font-bold text-white">${w.ticker}</td>
      <td class="py-2.5 px-3 text-right font-semibold text-gray-200">${fmtN(w.currentPrice)}</td>
      <td class="py-2.5 px-3 text-center text-[10px] text-gray-400">${fmtN(w.low52,2)} - ${fmtN(w.high52,2)}</td>
      <td class="py-2.5 px-3 text-right">${w.targetBuyPrice>0?`<span class="text-teal-400 font-bold">${fmtN(w.targetBuyPrice)}</span>`:'<span class="text-gray-500">-</span>'}</td>
      <td class="py-2.5 px-3 text-right">${w.targetSellPrice>0?`<span class="text-rose-400 font-bold">${fmtN(w.targetSellPrice)}</span>`:'<span class="text-gray-500">-</span>'}</td>
      <td class="no-print py-2.5 px-3 text-center">-</td>
    </tr>`).join('');
}

/* ── Print PDF ───────────────────────────────────────────── */
function printPDF(){
  const btn = document.getElementById('btnPrintPDF');
  if (btn) { btn.textContent = 'กำลังสร้าง PDF...'; btn.disabled = true; }
  const element = document.getElementById('printArea');
  const opt = {
    margin:       5,
    filename:     `Thai_Stocks_${new Date().toISOString().slice(0,10)}.pdf`,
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


/* ── Toast notification ──────────────────────────────────────── */
function showToast(msg, type='ok') {
  const colors = {
    ok:  'bg-emerald-900/90 border-emerald-500/50 text-emerald-300',
    err: 'bg-rose-900/90 border-rose-500/50 text-rose-300'
  };
  const t = document.createElement('div');
  t.className = `fixed top-20 left-1/2 -translate-x-1/2 z-[60] px-5 py-3 rounded-xl border text-sm font-semibold shadow-xl backdrop-blur-sm pointer-events-none ${colors[type]||colors.ok}`;
  t.style.transform = 'translateX(-50%)';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => { t.style.opacity='0'; setTimeout(()=>t.remove(),300); }, 2200);
}

/* ── Thai Trade Modal ─────────────────────────────────────────── */
function openModal(id)  { document.getElementById(id)?.classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id)?.classList.add('hidden'); }

function setThaiSide(side) {
  selectedThaiSide = side;
  // Switch group field: BUY = select, SELL = read-only
  const sel = document.getElementById('thGroup');
  const ro  = document.getElementById('thGroupReadOnly');
  if (side === 'BUY') {
    sel?.classList.remove('hidden'); ro?.classList.add('hidden');
  } else {
    sel?.classList.add('hidden'); ro?.classList.remove('hidden');
    onThTickerInput(document.getElementById('thTicker')?.value || '');
  }
  // Badge update
  const badge = document.getElementById('thWalletSyncInfo');
  if (badge) badge.textContent = side === 'BUY'
    ? 'BUY → หักจากกระเป๋า ฿ (sell_thb)'
    : 'SELL → นำเงินเข้ากระเป๋า ฿ (sell_thb)';
  // Side buttons
  document.getElementById('btnThaiBUY').className  = side === 'BUY'
    ? 'flex-1 py-2 rounded-xl font-bold border border-teal-500 bg-teal-600/30 text-teal-300'
    : 'flex-1 py-2 rounded-xl font-bold border border-[#30363d] bg-[#21262d] text-gray-400';
  document.getElementById('btnThaiSELL').className = side === 'SELL'
    ? 'flex-1 py-2 rounded-xl font-bold border border-rose-500 bg-rose-600/30 text-rose-300'
    : 'flex-1 py-2 rounded-xl font-bold border border-[#30363d] bg-[#21262d] text-gray-400';
}

function openThaiTradeModal() {
  selectedThaiSide = 'BUY';
  setThaiSide('BUY');
  document.getElementById('thDate').value   = new Date().toISOString().slice(0,10);
  document.getElementById('thTicker').value = '';
  document.getElementById('thShares').value = '';
  document.getElementById('thPrice').value  = '';
  document.getElementById('thGroup').selectedIndex = 0;
  document.getElementById('thNote').value   = '';
  // reset group field to BUY mode
  document.getElementById('thGroup')?.classList.remove('hidden');
  document.getElementById('thGroupReadOnly')?.classList.add('hidden');
  const badge = document.getElementById('thWalletSyncInfo');
  if (badge) badge.textContent = 'BUY → หักจากกระเป๋า ฿ (sell_thb)';
  openModal('modalThaiTrade');
}

function onThTickerInput(val) {
  if (selectedThaiSide !== 'SELL') return;
  const ticker = (val || '').trim().toUpperCase();
  const ro     = document.getElementById('thGroupReadOnly');
  if (!ro) return;
  const pos = (appData?.summary?.thaiPositions || []).find(p => p.ticker === ticker);
  if (pos?.group) {
    ro.textContent = pos.group;
    ro.className   = 'w-full bg-[#0d1117] border border-[#30363d] rounded-xl px-3 py-2 text-teal-300 fn text-xs font-semibold';
  } else {
    ro.textContent = ticker ? ticker + ' — ไม่พบในพอร์ต' : 'กรอก Ticker เพื่อดึงกลุ่มหุ้น';
    ro.className   = 'w-full bg-[#0d1117] border border-[#30363d] rounded-xl px-3 py-2 text-gray-400 fn text-xs italic';
  }
}

function submitThaiTrade() {
  const ticker = (document.getElementById('thTicker').value || '').trim().toUpperCase();
  const shares = Number(document.getElementById('thShares').value);
  const price  = Number(document.getElementById('thPrice').value);
  if (!ticker || !(shares > 0) || !(price > 0)) {
    return alert('กรุณาระบุ Ticker, จำนวนหุ้น และราคาให้ครบถ้วน');
  }
  const btn = document.getElementById('btnSaveThai');
  btn.textContent = 'กำลังบันทึก...'; btn.disabled = true;
  // Group: BUY = user-selected, SELL = from thaiPositions (read-only)
  let group;
  if (selectedThaiSide === 'SELL') {
    const pos = (appData?.summary?.thaiPositions || []).find(p => p.ticker === ticker);
    group = pos?.group || '';
  } else {
    group = document.getElementById('thGroup').value.trim();
  }
  apiCall('addThaiTrade', {
    side:   selectedThaiSide,
    date:   document.getElementById('thDate').value,
    ticker, shares, price,
    group,
    note:   document.getElementById('thNote').value.trim(),
    useWallet: 'sell_thb'   // always sync กระเป๋ากลาง ฿
  }, res => {
    btn.textContent = 'บันทึก'; btn.disabled = false;
    if (res.ok) {
      closeModal('modalThaiTrade');
      showToast('บันทึกเรียบร้อยแล้ว — กำลังอัปเดตข้อมูล...', 'ok');
      invalidateCache();
      loadBootstrap();
    } else {
      showToast('ผิดพลาด: ' + (res.error || 'unknown'), 'err');
    }
  });
}

/* ── Thai Watchlist ───────────────────────────────────────────── */
function openThaiWatchlist() {
  const wl = (appData?.summary?.watchlist || []).filter(w => w.ticker?.startsWith('BKK:'));
  renderThaiWLTable(wl);
  openModal('modalThaiWatchlist');
}

/* v9.7.36 — เพิ่มหุ้นเข้า WATCHLIST (master) → BE sync ลง ALERT_TARGETS + REALTIME */
function addThaiWatchlist() {
  const input = document.getElementById('thaiWLNew');
  const btn   = document.getElementById('btnAddThaiWL');
  let t = (input?.value || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!t) return;
  if (t.indexOf('BKK:') !== 0) t = 'BKK:' + t;
  if (btn) { btn.textContent = 'กำลังบันทึก...'; btn.disabled = true; }
  apiCall('watchlistAdd', { ticker: t, market: 'TH' }, res => {
    if (btn) { btn.textContent = '+ เพิ่ม'; btn.disabled = false; }
    if (res.ok) {
      /* v9.7.88 — ticker มีอยู่แล้ว: ไม่เขียนทับ แจ้งให้แก้เป้าที่แถวแทน */
      if (res.data && res.data.existed) {
        if (input) input.value = '';
        showToast(t + ' มีอยู่แล้ว — แก้ราคาเป้าโดยดับเบิลคลิกแถว', 'ok');
        return;
      }
      if (input) input.value = '';
      invalidateCache();
      loadBootstrap();
      if (res.data && res.data.error) showToast('เพิ่มแล้ว แต่ราคายังไม่มา: ' + res.data.error, 'err');
      else showToast('เพิ่ม ' + t + ' แล้ว — ราคาจะมาที่รอบ PriceSync ถัดไป', 'ok');
    } else {
      showToast('ผิดพลาด: ' + (res.error || 'unknown'), 'err');
    }
  });
}

/* ── Thai Target Price (double-click row) ────────────────────── */
let _thaiTargetTicker = '';
function openThaiTargetModal(ticker, buyP, sellP) {
  _thaiTargetTicker = ticker;
  document.getElementById('thaiTargetTicker').textContent = ticker;
  document.getElementById('thaiTargetBuy').value  = buyP  || '';
  document.getElementById('thaiTargetSell').value = sellP || '';
  openModal('modalThaiTarget');
}
function submitThaiTarget() {
  const buy  = Number(document.getElementById('thaiTargetBuy').value)  || 0;
  const sell = Number(document.getElementById('thaiTargetSell').value) || 0;
  const btn  = document.getElementById('btnSaveThaiTarget');
  btn.textContent = 'กำลังบันทึก...'; btn.disabled = true;
  apiCall('setTargetPrice', { ticker: _thaiTargetTicker, targetBuyPrice: buy, targetSellPrice: sell }, res => {
    btn.textContent = 'บันทึก'; btn.disabled = false;
    if (res.ok) { closeModal('modalThaiTarget'); invalidateCache(); loadBootstrap(); }
    else showToast('ผิดพลาด: ' + (res.error || 'unknown'), 'err');
  });
}

/* ── Thai CSV Export ──────────────────────────────────────────── */
function exportThaiCSV() {
  const rows = appData?.thaiTrades;
  if (!rows || !rows.length) { alert('ไม่มีข้อมูลรายการ'); return; }
  const h = ['id','date','side','ticker','shares','price','commission','clearingFee','vat','totalFee','netTHB','note'];
  let csv = h.join(',') + '\n';
  rows.forEach(r => {
    csv += h.map(k => '"' + String(r[k] ?? '').replace(/"/g,'""') + '"').join(',') + '\n';
  });
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = 'Thai_Trades_' + new Date().toISOString().slice(0,10) + '.csv';
  document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
}

function fmtN(n,d=2){ return (Number(n)||0).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d}); }
document.addEventListener('DOMContentLoaded', loadBootstrap);
