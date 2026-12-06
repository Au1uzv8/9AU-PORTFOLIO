/* MyAssets_EA-2.js — extracted from MyAssets_EA.html */
const DATA = JSON.parse(document.getElementById('ea-data').textContent);
const eaList = DATA.ea;

const bounds = {
  sharpe: { min: Math.min(...eaList.map(e => e.sharpe || 0)), max: Math.max(...eaList.map(e => e.sharpe || 0)) },
  pf: { min: Math.min(...eaList.map(e => e.pf || 0)), max: Math.max(...eaList.map(e => e.pf || 0)) },
  rf: { min: Math.min(...eaList.map(e => e.rf || 0)), max: Math.max(...eaList.map(e => e.rf || 0)) },
  winrate: { min: Math.min(...eaList.map(e => e.winrate || 0)), max: Math.max(...eaList.map(e => e.winrate || 0)) },
  dd: { min: Math.min(...eaList.map(e => e.dd || 0)), max: Math.max(...eaList.map(e => e.dd || 0)) }
};

function normalize(val, type) {
  const { min, max } = bounds[type];
  if (max === min) return 0.5;
  let normalized = ((val || 0) - min) / (max - min);
  if (type === 'dd') normalized = 1 - normalized;
  return normalized;
}

let activeCharts = [];
let globalRadarChart = null;

function modeClass(mode){ return mode === 'House Money' ? 'hm' : 'cp'; }
function modeColor(mode){ return mode === 'House Money' ? '#D4A94A' : '#3FA796'; }

const tabNames = {
  dd: 'Equity DD Maximal (%)',
  rf: 'Recovery Factor',
  pf: 'Profit Factor',
  payoff: 'Expected Payoff',
  sharpe: 'Sharpe Ratio'
};

function getMetricValueString(e, metric) {
  const val = e[metric] || 0;
  if (metric === 'dd') return val.toFixed(2) + '%';
  if (metric === 'rf') return val.toFixed(2);
  if (metric === 'pf') return val.toFixed(2);
  if (metric === 'payoff') return '$' + val.toFixed(2);
  if (metric === 'sharpe') return val.toFixed(2);
  return '';
}

function renderTicker(){
  const hm = eaList.filter(e => e.mode === 'House Money').length;
  const cp = eaList.filter(e => e.mode === 'Compound').length;
  const p30 = eaList.filter(e => e.period_months === 30).length;
  const p9 = eaList.filter(e => e.period_months === 9).length;

  document.getElementById('ticker').innerHTML = `
    <span class="ticker-item">EA ทั้งหมด <b>${eaList.length}</b></span>
    <span class="ticker-item hm">House Money <b>${hm}</b></span>
    <span class="ticker-item cp">Compound <b>${cp}</b></span>
    <span class="ticker-item period">30 Months <b>${p30}</b></span>
    <span class="ticker-item period">9 Months <b>${p9}</b></span>
  `;
  document.getElementById('updated').textContent = 'Updated ' + DATA.generated;
}

function renderCardsAndCharts(list, activeMetric){
  const grid = document.getElementById('grid');
  activeCharts.forEach(c => c.destroy());
  activeCharts = [];

  const sortDirection = activeMetric === 'dd' ? 'น้อยที่สุดขึ้นก่อน' : 'ดีที่สุดขึ้นก่อน';
  document.getElementById('gridTitle').textContent = `ราย EA (Sorted by ${tabNames[activeMetric]} — ${sortDirection})`;

  if(!list.length){
    grid.innerHTML = '<div class="card"><div class="ea-name">No EA matches the current filters.</div></div>';
    return;
  }

  grid.innerHTML = list.map((e, idx) => {
    const mc = modeClass(e.mode);
    const statusBadge = e.status !== 'Active' ? `<span class="badge status">${e.status}</span>` : '';
    const patterns = (e.patterns || []).join(' · ');
    const regimeLabel = e.is_adaptive_regime ? 'Adaptive' : 'Static';
    const capitalBadge = e.port_group ? `<span class="badge cap">[CAP ${e.own_capital || 0}] → [COMBINE ${e.combine_capital || 0}]</span>` : '';
    const patternBadge = patterns ? `<span class="badge pattern">${patterns} · ${regimeLabel}</span>` : '';
    
    const focusedValue = getMetricValueString(e, activeMetric);
    
    return `
      <div class="card ${mc}">
        <div class="rank-badge-card">#${idx + 1}</div>
        <div>
          <div class="card-top" style="padding-left: 18px;">
            <div>
              <div class="symbol">${e.symbol}</div>
              <div class="ea-name">${e.name}</div>
            </div>
            <div class="badge-container">
              <span class="badge ${mc}">${e.mode}</span>
              <span class="badge period">${e.period_label}</span>
              ${statusBadge}
            </div>
          </div>
          <div class="badge-container" style="margin-top:6px;">
            ${capitalBadge}
            ${patternBadge}
          </div>
        </div>
        
        <div class="chart-container">
          <canvas id="chart-${idx}"></canvas>
        </div>

        <div class="focused-stat">
          <span>Focused Metric: ${tabNames[activeMetric]}</span>
          <b>${focusedValue}</b>
        </div>

        <div class="net-profit">
          <span class="net-profit-label">Net Profit</span>
          <span class="net-profit-value">${(e.net_profit || 0).toFixed(2)}%</span>
        </div>
      </div>
    `;
  }).join('');

  list.forEach((e, idx) => {
    const ctx = document.getElementById(`chart-${idx}`).getContext('2d');
    const color = modeColor(e.mode);
    
    const chart = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: ['Sharpe', 'PF', 'RF', 'Win Rate', 'Low DD'],
        datasets: [{
          data: [
            normalize(e.sharpe, 'sharpe'),
            normalize(e.pf, 'pf'),
            normalize(e.rf, 'rf'),
            normalize(e.winrate, 'winrate'),
            normalize(e.dd, 'dd')
          ],
          backgroundColor: color + '22',
          borderColor: color,
          borderWidth: 2,
          pointBackgroundColor: color,
          pointRadius: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          r: {
            grid: { color: '#232938' },
            angleLines: { color: '#232938' },
            pointLabels: { color: '#7A8699', font: { family: 'IBM Plex Mono', size: 10 } },
            ticks: { display: false },
            min: 0,
            max: 1
          }
        }
      }
    });
    activeCharts.push(chart);
  });
}

function renderGlobalComparisonAndRanking(list, activeMetric){
  const rankListTitle = document.getElementById('rankListTitle');
  rankListTitle.textContent = `RANKING BY ${tabNames[activeMetric].toUpperCase()}`;

  const rankList = document.getElementById('rankList');
  rankList.innerHTML = list.map((e, idx) => {
    return `
      <div class="rank-item">
        <span class="rank-index">${idx + 1}</span>
        <span class="rank-name" style="color:${modeColor(e.mode)}">${e.symbol} <small style="color:var(--muted)">(${e.period_label})</small></span>
        <span class="rank-val">${getMetricValueString(e, activeMetric)}</span>
      </div>
    `;
  }).join('');

  if (globalRadarChart) globalRadarChart.destroy();
  const ctx = document.getElementById('globalRadarChart').getContext('2d');
  
  const displayLimit = Math.min(list.length, 5);
  const datasets = list.slice(0, displayLimit).map((e, idx) => {
    const baseColor = modeColor(e.mode);
    return {
      label: e.symbol,
      data: [
        normalize(e.sharpe, 'sharpe'),
        normalize(e.pf, 'pf'),
        normalize(e.rf, 'rf'),
        normalize(e.winrate, 'winrate'),
        normalize(e.dd, 'dd')
      ],
      backgroundColor: 'transparent',
      borderColor: baseColor,
      borderWidth: idx === 0 ? 3 : 1.5,
      pointBackgroundColor: baseColor,
      pointRadius: idx === 0 ? 3 : 1
    };
  });

  globalRadarChart = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: ['Sharpe', 'PF', 'RF', 'Win Rate', 'Low DD'],
      datasets: datasets
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { color: '#E8EAED', font: { family: 'IBM Plex Mono', size: 11 } }
        }
      },
      scales: {
        r: {
          grid: { color: '#232938' },
          angleLines: { color: '#232938' },
          pointLabels: { color: '#E8EAED', font: { family: 'Inter', size: 12, weight: '600' } },
          ticks: { display: false },
          min: 0,
          max: 1
        }
      }
    }
  });
}

function applyFiltersAndRender(){
  const mode = document.querySelector('#modeFilter button.active').dataset.mode;
  const period = document.getElementById('periodFilter').value;
  const port = document.getElementById('portFilter').value;
  const regime = document.getElementById('regimeFilter').value;
  const query = document.getElementById('search').value.trim().toLowerCase();
  const selectedPatterns = Array.from(document.querySelectorAll('#patternFilters input:checked')).map(cb => cb.value);
  const activeMetric = document.querySelector('#metricTabs button.active').dataset.metric;

  let list = eaList.filter(e => mode === 'all' || e.mode === mode);

  if(period !== 'all'){
    list = list.filter(e => e.period_months === parseInt(period));
  }
  if(port !== 'all'){
    list = list.filter(e => e.port_group === port);
  }
  if(regime !== 'all'){
    list = list.filter(e => (e.is_adaptive_regime ? 'Adaptive Regime' : 'Static') === regime);
  }
  if(selectedPatterns.length){
    list = list.filter(e => {
      const patterns = e.patterns || [];
      return selectedPatterns.some(p => patterns.includes(p));
    });
  }
  if(query){
    list = list.filter(e => e.symbol.toLowerCase().includes(query) || e.name.toLowerCase().includes(query));
  }
  
  if (activeMetric === 'dd') {
    list = [...list].sort((a,b) => (a.dd || 0) - (b.dd || 0));
  } else {
    list = [...list].sort((a,b) => (b[activeMetric] || 0) - (a[activeMetric] || 0));
  }
  
  renderCardsAndCharts(list, activeMetric);
  renderGlobalComparisonAndRanking(list, activeMetric);
}

document.querySelectorAll('#metricTabs button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#metricTabs button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    applyFiltersAndRender();
  });
});

document.querySelectorAll('#modeFilter button').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#modeFilter button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    applyFiltersAndRender();
  });
});

document.getElementById('periodFilter').addEventListener('change', applyFiltersAndRender);
document.getElementById('portFilter').addEventListener('change', applyFiltersAndRender);
document.getElementById('regimeFilter').addEventListener('change', applyFiltersAndRender);
document.getElementById('search').addEventListener('input', applyFiltersAndRender);
document.querySelectorAll('#patternFilters input').forEach(cb => cb.addEventListener('change', applyFiltersAndRender));

renderTicker();
applyFiltersAndRender();
