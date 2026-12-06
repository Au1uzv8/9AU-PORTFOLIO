/* MyAssets_Forex.js — extracted from MyAssets_Forex.html */
'use strict';
const BACKEND='https://script.google.com/macros/s/AKfycbw_P74pybIzkQ0SSa0RuO8lFgjbgDh5KSerIoL9NcNR1IVAOJ0Jyz3Vb4-khVlsEfNN/exec';
const FB_CFG={apiKey:"***************************************",authDomain:"au-portfolio-7d687.firebaseapp.com",databaseURL:"https://au-portfolio-7d687-default-rtdb.asia-southeast1.firebasedatabase.app",projectId:"au-portfolio-7d687",storageBucket:"au-portfolio-7d687.firebasestorage.app",messagingSenderId:"806351101494",appId:"1:806351101494:web:c832da2ef2baff90d18297"};

let currentToken=localStorage.getItem('portfolio_token')||'';
let rtData=null, appData=null;
let chartGrowth=null, chartPie=null;
const TERM_KEYS=['Terminal-01','Terminal-02','Terminal-03','Terminal-04'];
const TERM_COLORS=['#3b82f6','#a855f7','#f59e0b','#10b981'];
const INIT_BAL=[380,580,1050,690];

if(!currentToken){location.replace('MyAssets.html');}

firebase.initializeApp(FB_CFG);
const db=firebase.database();

db.ref('realtime').on('value', snap=>{
  rtData=snap.val();
  if(!rtData)return;
  document.getElementById('hFx').textContent=fmtN(rtData.fxRate||33.14,2);
  if(rtData.updatedAt){
    document.getElementById('fbUpdated').textContent='Updated: '+rtData.updatedAt.slice(11,16);
  }
  renderForexView();
});

function apiCall(action,payload,cb){
  const cbName='jcb_'+Math.round(1e6*Math.random());
  const script=document.createElement('script');let done=false;
  const timer=setTimeout(()=>{if(!done){done=true;cleanup();cb({ok:false,error:'timeout'});}},15000);
  window[cbName]=data=>{if(!done){done=true;clearTimeout(timer);cleanup();cb(data);}};
  script.onerror=()=>{if(!done){done=true;clearTimeout(timer);cleanup();cb({ok:false,error:'network'});}};
  const ps=encodeURIComponent(JSON.stringify(payload||{}));
  script.src=`${BACKEND}?callback=${cbName}&action=${action}&token=${encodeURIComponent(currentToken)}&payload=${ps}&_t=${Date.now()}`;
  document.body.appendChild(script);
  function cleanup(){delete window[cbName];if(script.parentNode)script.parentNode.removeChild(script);}
}

function loadBootstrap(cb){
  apiCall('bootstrap',{},res=>{
    if(!res.ok){if(res.error?.includes('บัตรผ่าน'))logout();return;}
    appData=res.data;
    renderForexView();
    if(cb)cb();
  });
}
function logout(){currentToken='';localStorage.removeItem('portfolio_token');location.replace('MyAssets.html');}

function renderForexView(){
  const terms=rtData?.terminals || appData?.summary?.terminals || {};
  const fx=rtData?.fxRate||33.14;

  let totalBal=0,totalEq=0,totalPnl=0;
  TERM_KEYS.forEach((k,i)=>{
    const t=terms[k]||{};
    totalBal+=(t.balanceUSD||0);
    totalEq +=(t.equityUSD||0);
    totalPnl+=(t.pnlUSD||0);
  });

  document.getElementById('fxTotalBal').textContent=fmtN(totalBal);
  document.getElementById('fxTotalBalTHB').textContent=fmtN(totalBal*fx);
  document.getElementById('fxTotalEq').textContent=fmtN(totalEq);
  document.getElementById('fxTotalEqTHB').textContent=fmtN(totalEq*fx);
  const pEl=document.getElementById('fxTotalPnl');
  pEl.textContent=(totalPnl>=0?'+':'')+'$'+fmtN(totalPnl)+' ('+(totalBal>0?(totalPnl>=0?'+':'')+fmtN(totalPnl/totalBal*100):'0.00')+'%)';
  pEl.className='text-lg font-bold fn mt-1 '+(totalPnl>=0?'text-emerald-400':'text-rose-400');

  const maxGrowth=Math.max(...TERM_KEYS.map((k,i)=>{const t=terms[k]||{};return t.balanceUSD>0?((t.equityUSD||0)-(t.balanceUSD||0))/(t.balanceUSD)*100:0;}),0.01);
  TERM_KEYS.forEach((k,i)=>{
    const t=terms[k]||{};
    const idx=i+1;
    const pnl=t.pnlUSD||0;
    const growthPct=t.balanceUSD>0?((t.equityUSD||0)-(t.balanceUSD||0))/(t.balanceUSD)*100:0;
    setText('lT'+idx, t.terminalTitle||k);
    setText('dT'+idx, t.terminalDetail||'-');
    setText('eT'+idx, fmtN(t.equityUSD||0));
    const pnlEl=document.getElementById('pT'+idx);
    if(pnlEl){pnlEl.textContent=(pnl>=0?'+':'')+'$'+fmtN(pnl);pnlEl.className='text-xs fn mt-0.5 '+(pnl>=0?'text-emerald-400':'text-rose-400');}
    const bar=document.getElementById('gT'+idx);
    if(bar)bar.style.width=Math.min(100,Math.max(0,(growthPct/maxGrowth)*100)).toFixed(1)+'%';
    const grEl=document.getElementById('grT'+idx);
    if(grEl){grEl.textContent=(growthPct>=0?'+':'')+fmtN(growthPct)+'% growth';grEl.className='text-[10px] fn mt-1 '+(growthPct>=0?'text-emerald-400':'text-rose-400');}
  });

  const tbody=document.getElementById('forexTableBody');
  tbody.innerHTML=TERM_KEYS.map(k=>{
    const t=terms[k]||{terminalTitle:k,terminalDetail:k,balanceUSD:0,equityUSD:0,pnlUSD:0,growth:0,sinc:'2026-08-01'};
    const g=t.pnlUSD>=0;
    return `<tr class="hover:bg-[#1c2128]">
      <td class="py-3 px-4 font-bold text-indigo-400">${t.terminalTitle||k}</td>
      <td class="py-3 px-3 text-gray-300 text-[11px]">${t.terminalDetail||'-'}</td>
      <td class="py-3 px-3 text-right text-gray-300">$${fmtN(t.balanceUSD||0)}</td>
      <td class="py-3 px-3 text-right font-bold text-white">$${fmtN(t.equityUSD||0)}</td>
      <td class="py-3 px-3 text-right font-semibold ${g?'text-emerald-400':'text-rose-400'}">${g?'+':''}$${fmtN(t.pnlUSD||0)}</td>
      <td class="py-3 px-4 text-right"><span class="px-2 py-0.5 rounded text-[11px] font-bold ${g?'bg-emerald-500/20 text-emerald-300':'bg-rose-500/20 text-rose-300'}">${g?'+':''}${fmtN(t.growth||0)}%</span></td>
      <td class="py-3 px-4 text-center text-gray-400">${t.sinc||'2026-08-01'}</td>
    </tr>`;
  }).join('');

  renderGrowthChart(terms);
  renderPieChart(terms);
}

function renderGrowthChart(terms){
  const ctx=document.getElementById('chartForexGrowth');
  if(chartGrowth)chartGrowth.destroy();
  const trFn = s => typeof window.t === 'function' ? window.t(s) : s;
  chartGrowth=new Chart(ctx,{
    type:'line',
    data:{
      labels:[trFn('เริ่มพอร์ต (2026-08-01)'),trFn('ปัจจุบัน')],
      datasets:TERM_KEYS.map((k,i)=>({
        label:(terms[k]?.terminalTitle||'T'+(i+1)),
        data:[INIT_BAL[i], terms[k]?.equityUSD||INIT_BAL[i]],
        borderColor:TERM_COLORS[i],tension:0.2,borderWidth:2,
        pointBackgroundColor:TERM_COLORS[i],pointRadius:4
      }))
    },
    options:{responsive:true,maintainAspectRatio:false,animation:false,
      plugins:{legend:{labels:{color:'#8b949e',font:{family:'JetBrains Mono',size:10}}}},
      scales:{
        x:{grid:{color:'#21262d'},ticks:{color:'#8b949e',font:{family:'JetBrains Mono'}}},
        y:{grid:{color:'#21262d'},ticks:{color:'#8b949e',font:{family:'JetBrains Mono'},callback:v=>'$'+v}}
      }
    }
  });
}

function renderPieChart(terms){
  const ctx=document.getElementById('chartForexPie');
  const data=TERM_KEYS.map(k=>terms[k]?.equityUSD||0);
  const labels=TERM_KEYS.map((k,i)=>terms[k]?.terminalTitle||'T'+(i+1));
  const total=data.reduce((a,b)=>a+b,0)||1;
  if(chartPie)chartPie.destroy();
  chartPie=new Chart(ctx,{
    type:'doughnut',
    data:{labels,datasets:[{data,backgroundColor:TERM_COLORS,borderColor:'#161b22',borderWidth:2}]},
    options:{responsive:true,maintainAspectRatio:false,animation:false,cutout:'60%',plugins:{legend:{display:false}}}
  });
  const leg=document.getElementById('forexPieLegend');
  leg.innerHTML=labels.map((l,i)=>`
    <div class="flex items-center gap-2 p-3 rounded-xl bg-[#0d1117] border border-[#30363d]">
      <div class="w-3 h-3 rounded-full flex-shrink-0" style="background:${TERM_COLORS[i]}"></div>
      <div>
        <div class="text-[10px] text-gray-400">${l}</div>
        <div class="text-sm font-bold text-white">$${fmtN(data[i])}</div>
        <div class="text-[11px]" style="color:${TERM_COLORS[i]}">${fmtN(data[i]/total*100,1)}%</div>
      </div>
    </div>`).join('');
}

function exportForexCSV(){
  const terms=rtData?.terminals||appData?.summary?.terminals||{};
  const fx=rtData?.fxRate||33.14;
  const h=['Terminal','Title','Detail','BalanceUSD','EquityUSD','PnlUSD','Growth%','BalanceTHB','EquityTHB','Since'];
  let csv=h.join(',')+'\n';
  TERM_KEYS.forEach(k=>{
    const t=terms[k]||{};
    csv+=`"${k}","${t.terminalTitle||k}","${t.terminalDetail||''}","${fmtN(t.balanceUSD||0)}","${fmtN(t.equityUSD||0)}","${fmtN(t.pnlUSD||0)}","${fmtN(t.growth||0)}%","${fmtN((t.balanceUSD||0)*fx)}","${fmtN((t.equityUSD||0)*fx)}","${t.sinc||'2026-08-01'}"\n`;
  });
  const blob=new Blob(['\uFEFF'+csv],{type:'text/csv'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);
  a.download=`FOREX_MT5_${new Date().toISOString().slice(0,10)}.csv`;
  document.body.appendChild(a);a.click();a.remove();
}

/* ── Print PDF (Fixed Stable Version) ────────────────────── */
function printPDF(){
  const btn = document.getElementById('btnPrintPDF');
  if (btn) { btn.textContent = 'กำลังสร้าง PDF...'; btn.disabled = true; }

  const element = document.getElementById('printArea');
  const opt = {
    margin:       5,
    filename:     `FOREX_MT5_${new Date().toISOString().slice(0,10)}.pdf`,
    image:        { type: 'jpeg', quality: 0.98 },
    html2canvas:  { scale: 2, useCORS: true, backgroundColor: '#0d1117', scrollY: 0 },
    jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };

  html2pdf().set(opt).from(element).save().then(() => {
    if (btn) { btn.textContent = 'Print PDF'; btn.disabled = false; }
  }).catch((err) => {
    console.error('PDF Export Error:', err);
    if (btn) { btn.textContent = 'Print PDF'; btn.disabled = false; }
    alert('ไม่สามารถสร้างไฟล์ PDF ได้: ' + err);
  });
}

function fmtN(n,d=2){return (Number(n)||0).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});}
function setText(id,v){const el=document.getElementById(id);if(el)el.textContent=v;}

document.addEventListener('DOMContentLoaded',()=>loadBootstrap());
