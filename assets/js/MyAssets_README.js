/* MyAssets_README.js — extracted from MyAssets_README.html */
'use strict';
/* v9.7.82 — เวอร์ชัน FE สำหรับ badge ในหน้า README · bump ทุกครั้งที่ deploy FE */
const FE_VERSION = '9.7.88';
const FE_DATE = '2026-12-22';
const currentToken=localStorage.getItem('portfolio_token')||'';
if(!currentToken){location.replace('MyAssets.html');}

/* v9.7.37 — สุขภาพระบบ: เรียก API แบบ JSONP (ตามแบบหน้า Thai/US) */
const BACKEND='https://script.google.com/macros/s/AKfycbw_P74pybIzkQ0SSa0RuO8lFgjbgDh5KSerIoL9NcNR1IVAOJ0Jyz3Vb4-khVlsEfNN/exec';
function apiCall(action, payload, cb) {
  const cbName = 'jcb_' + Math.round(1e6 * Math.random());
  const script = document.createElement('script');
  let done = false;
  const timer = setTimeout(() => { if (!done) { done = true; cleanup(); cb({ ok: false, error: 'timeout' }); } }, 20000);
  window[cbName] = data => { if (!done) { done = true; clearTimeout(timer); cleanup(); cb(data); } };
  script.onerror = () => { if (!done) { done = true; cleanup(); cb({ ok: false, error: 'network' }); } };
  const ps = encodeURIComponent(JSON.stringify(payload || {}));
  script.src = `${BACKEND}?callback=${cbName}&action=${action}&token=${encodeURIComponent(currentToken)}&payload=${ps}&_t=${Date.now()}`;
  document.body.appendChild(script);
  function cleanup() { delete window[cbName]; if (script.parentNode) script.parentNode.removeChild(script); }
}

function escHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function loadSystemHealth() {
  const box = document.getElementById('sysHealth');
  if (!box) return;
  box.innerHTML = 'กำลังโหลด...';
  apiCall('cronStatus', {}, st => {
    if (!st.ok) { box.innerHTML = '<span class="text-rose-400">อ่านสถานะไม่ได้: ' + escHtml(st.error || 'unknown') + '</span>'; return; }
    const c = (st.data && st.data.cron) || {};
    const halted = st.data && st.data.halted;
    const exits = st.data ? st.data.exits_today : 0;
    const cap = st.data ? st.data.cap : 0;
    const head = `
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
        <div class="rounded-xl bg-[#161b22] p-3"><div class="text-[10px] text-gray-500">รอบล่าสุด</div>
          <div class="text-sm font-bold text-white">${escHtml(c.at || '-')}</div></div>
        <div class="rounded-xl bg-[#161b22] p-3"><div class="text-[10px] text-gray-500">ใช้เวลา</div>
          <div class="text-sm font-bold ${c.ms > 60000 ? 'text-amber-400' : 'text-emerald-400'}">${c.ms ? Math.round(c.ms / 1000) + ' วิ' : '-'}</div></div>
        <div class="rounded-xl bg-[#161b22] p-3"><div class="text-[10px] text-gray-500">สถานะ</div>
          <div class="text-sm font-bold ${c.ok ? 'text-emerald-400' : 'text-rose-400'}">${c.ok ? 'ปกติ' : 'ผิดพลาด'}</div></div>
        <div class="rounded-xl bg-[#161b22] p-3"><div class="text-[10px] text-gray-500">EXIT วันนี้ / เพดาน</div>
          <div class="text-sm font-bold ${halted ? 'text-rose-400' : 'text-gray-200'}">${exits} / ${cap}${halted ? ' · หยุด' : ''}</div></div>
      </div>`;
    apiCall('systemLog', { limit: 4 }, lg => {   /* v9.7.82 — แสดง 4 บรรทัดล่าสุดเท่านั้น */
      const rows = (lg.ok && Array.isArray(lg.data)) ? lg.data : [];
      const list = rows.length
        ? rows.map(r => `<div class="flex gap-2 py-1 border-b border-[#21262d]">
            <span class="text-gray-500 shrink-0">${escHtml(String(r.AT || '').slice(5, 16))}</span>
            <span class="text-sky-300 shrink-0">${escHtml(r.ACTION || '')}</span>
            <span class="text-gray-400 truncate">${escHtml(String(r.DETAIL || '').slice(0, 140))}</span>
          </div>`).join('')
        : '<div class="text-gray-500 py-2">ยังไม่มีรายการระบบ</div>';
      box.innerHTML = head + '<div class="font-semibold text-gray-300 mt-2 mb-1">ล่าสุด</div>' + list;
    });
  });
}

window.addEventListener('DOMContentLoaded', () => { try { loadSystemHealth(); } catch (e) {} });


let allTaskRows = [];

// สลับ Inner Tab
function switchReadmeTab(id, btn) {
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.page-tab').forEach(t => t.classList.remove('active'));

  const panel = document.getElementById('tab-' + id);
  if (panel) panel.classList.add('active');
  if (btn) {
    btn.classList.add('active');
  } else {
    const targetBtn = document.getElementById('ptab-' + id);
    if (targetBtn) targetBtn.classList.add('active');
  }

  if (id === 'tasks' && allTaskRows.length === 0) {
    fetchSheetData();
  }
}

// ตรวจสอบ URL Hash เมื่อโหลดหน้าเว็บ (เปิดมาจาก Dashboard #tasks)
window.addEventListener('DOMContentLoaded', () => {
  if (window.location.hash === '#tasks') {
    switchReadmeTab('tasks', document.getElementById('ptab-tasks'));
  }
  fetchSheetData(); // โหลดข้อมูลเสมอเพื่อให้ Header มี Version และวันที่แสดงผลครบถ้วน
});

// แยกฟังก์ชัน Export PDF ตาม Tab ปัจจุบัน (Tab คู่มือพิมพ์แนวตั้ง / Tab รายการแก้ไขพิมพ์แนวนอน)
function exportCurrentTabPDF() {
  const isTasksActive = document.getElementById('tab-tasks').classList.contains('active');
  
  if (isTasksActive) {
    // พิมพ์หน้าตารางรายการแก้ไข (Task Tracker) ในรูปแบบแนวนอน (Landscape) เพื่อให้ตารางไม่ตกขอบ
    const el = document.getElementById('tasksContent');
    html2pdf().set({
      margin: [10, 10, 10, 10],
      filename: `Portfolio_Task_Tracker_${new Date().toISOString().slice(0,10)}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#0d1117' },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }
    }).from(el).save();
  } else {
    // พิมพ์หน้าคู่มือระบบ (README) ในรูปแบบแนวตั้ง (Portrait)
    const el = document.getElementById('readmeContent');
    html2pdf().set({
      margin: [10, 10, 10, 10],
      filename: `Portfolio_README_${new Date().toISOString().slice(0,10)}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#0d1117' },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    }).from(el).save();
  }
}

// ดึงข้อมูลจาก Google Sheet ผ่าน Google Visualization API JSONP
function fetchSheetData() {
  const isTabActive = document.getElementById('tab-tasks').classList.contains('active');
  if (isTabActive) {
    document.getElementById('taskTableBody').innerHTML = `<tr><td colspan="9" class="py-6 text-center text-gray-400">กำลังโหลดข้อมูลจาก Google Sheet...</td></tr>`;
  }

  const sheetId = '1R4UnNH7iz4fhRXghF61kk3W8HHkU6Hn6Lxhqz4uxa1A';
  const gid = '362341294';
  const callbackName = 'gviz_callback_' + Math.round(1e6 * Math.random());

  window[callbackName] = function(json) {
    cleanup();
    try {
      parseGvizData(json);
    } catch (e) {
      console.error('Parse error:', e);
      if (isTabActive) {
        document.getElementById('taskTableBody').innerHTML = `<tr><td colspan="9" class="py-6 text-center text-rose-400">เกิดข้อผิดพลาดในการประมวลผลข้อมูล</td></tr>`;
      }
    }
  };

  const script = document.createElement('script');
  script.src = `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=responseHandler:${callbackName}&gid=${gid}`;
  script.onerror = function() {
    cleanup();
    if (isTabActive) {
      document.getElementById('taskTableBody').innerHTML = `<tr><td colspan="9" class="py-6 text-center text-rose-400">ไม่สามารถเชื่อมต่อกับ Google Sheet ได้</td></tr>`;
    }
  };

  document.body.appendChild(script);

  const timer = setTimeout(() => {
    cleanup();
    if (isTabActive) {
      document.getElementById('taskTableBody').innerHTML = `<tr><td colspan="9" class="py-6 text-center text-rose-400">หมดเวลาการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง</td></tr>`;
    }
  }, 12000);

  function cleanup() {
    clearTimeout(timer);
    delete window[callbackName];
    if (script.parentNode) script.parentNode.removeChild(script);
  }
}

function parseGvizData(json) {
  allTaskRows = [];
  const rows = json.table.rows;
  if (!rows || rows.length === 0) return;

  /* v9.5.6: หัวตารางที่แท้จริงอยู่ใน table.cols[].label — rows[0] คือแถวข้อมูลแรก
     เดิมอ่านหัวตารางจาก rows[0] ทำให้ combo filter ว่างและแถวแรกหายไป 1 แถว */
  const metaCols = (json.table.cols || []).map(function(c) {
    return c && c.label ? String(c.label).trim() : '';
  });
  const hasLabels = metaCols.some(function(l) { return l.length > 0; });
  const dataStart = hasLabels ? 0 : 1;

  const headerCells = hasLabels
    ? metaCols.map(function(l) { return { v: l }; })
    : rows[0].c;
  let colIdx = {
    addDate: 0, priority: 1, description: 2, hardLevel: 3, effected: 4, version: 5, aiEditor: 6, finishDate: 7, status: 8
  };

  headerCells.forEach((cell, idx) => {
    if (idx > 9) return;
    const val = cell && cell.v ? String(cell.v).trim().toUpperCase() : '';
    if (val.includes('ADD DATE')) colIdx.addDate = idx;
    else if (val.includes('PRIORITY')) colIdx.priority = idx;
    else if (val.includes('DESCRIPTION')) colIdx.description = idx;
    else if (val.includes('HARD')) colIdx.hardLevel = idx;
    else if (val.includes('EFFECTED')) colIdx.effected = idx;
    else if (val.includes('VERSION')) colIdx.version = idx;
    else if (val.includes('A.I. EDITOR') || val.includes('AI EDITOR')) colIdx.aiEditor = idx;
    else if (val.includes('FINISH DATE')) colIdx.finishDate = idx;
    else if (val.includes('STATUS')) colIdx.status = idx;
  });

  let aiColIdx = { id: 13, source: 14, version: 15, credit: 16 };
  headerCells.forEach((cell, idx) => {
    if (idx < 12) return;
    const val = cell && cell.v ? String(cell.v).trim().toUpperCase() : '';
    if (val === 'ID') aiColIdx.id = idx;
    else if (val === 'SOURCE') aiColIdx.source = idx;
    else if (val === 'A.I. VERSION' || val === 'AI VERSION' || val === 'VERSION') aiColIdx.version = idx;
    else if (val === 'CREDIT') aiColIdx.credit = idx;
  });

  const aiEditorList = [];
  for (let i = dataStart; i < rows.length; i++) {
    const cols = rows[i].c;
    if (!cols) continue;
    const getCol = (idx) => cols[idx] && cols[idx].v !== null && cols[idx].v !== undefined ? String(cols[idx].v).trim() : '';
    const aiId = getCol(aiColIdx.id);
    const aiSource = getCol(aiColIdx.source);
    const aiVersion = getCol(aiColIdx.version);
    const aiCredit = getCol(aiColIdx.credit);
    if (aiId || aiSource || aiVersion || aiCredit) {
      aiEditorList.push({
        id: aiId,
        source: aiSource,
        version: aiVersion,
        credit: aiCredit
      });
    }
  }
  renderAiEditorTable(aiEditorList);
  populateAiEditorFilter(aiEditorList);

  let fileTypeMap = {};
  let nameColIdx = 10, typeColIdx = 11;
  headerCells.forEach((cell, idx) => {
    const val = cell && cell.v ? String(cell.v).trim().toUpperCase() : '';
    if (val === 'NAME') nameColIdx = idx;
    else if (val === 'TYPE') typeColIdx = idx;
  });

  for (let i = dataStart; i < rows.length; i++) {
    const cols = rows[i].c;
    if (!cols) continue;
    const fName = cols[nameColIdx] && cols[nameColIdx].v !== null && cols[nameColIdx].v !== undefined ? String(cols[nameColIdx].v).trim() : '';
    const fType = cols[typeColIdx] && cols[typeColIdx].v !== null && cols[typeColIdx].v !== undefined ? String(cols[typeColIdx].v).trim().toUpperCase() : '';
    if (fName && fType) {
      fileTypeMap[fName.toLowerCase()] = fType;
    }
  }

  let maxFeVer = '8.4.0', maxFeDate = '';
  let maxBeVer = '9.2.0', maxBeDate = '';
  let globalLatestDate = '';
  let feVerArr = [8,4,0], beVerArr = [9,2,0];

  for (let i = dataStart; i < rows.length; i++) {
    const cols = rows[i].c;
    if (!cols) continue;

    const getVal = (idx) => cols[idx] && cols[idx].v !== null && cols[idx].v !== undefined ? String(cols[idx].v).trim() : '';

    const addDate = getVal(colIdx.addDate);
    const priority = getVal(colIdx.priority);
    const description = getVal(colIdx.description);
    const hardLevel = getVal(colIdx.hardLevel);
    const effected = getVal(colIdx.effected);
    const version = getVal(colIdx.version);
    const aiEditor = getVal(colIdx.aiEditor);
    const finishDate = getVal(colIdx.finishDate);
    const status = getVal(colIdx.status);

    if (!addDate && !description && !priority) continue;

    const fmtAddDate = formatDateStr(addDate);
    const fmtFinishDate = formatDateStr(finishDate);
    const cleanDate = fmtFinishDate || fmtAddDate;

    if (status.toUpperCase() === 'DONE' && cleanDate) {
      if (!globalLatestDate || cleanDate > globalLatestDate) {
        globalLatestDate = cleanDate;
      }
    }

    if (status.toUpperCase() === 'DONE' && version) {
      /* v9.5.6: ชื่อไฟล์แบบ "PORTFOLIO_DB (Code.gs)" ต้องนับเป็น BE ด้วย ไม่ใช่เฉพาะที่ลงท้าย .gs */
      const isGs = /\.gs\b/i.test(effected) || /code\.gs/i.test(effected);   /* v9.6.2 */
      const vClean = version.replace(/^V/i, '');      /* v9.6.2: รองรับ V9.5.9 */
      const parts = vClean.split('.').map(Number);
      if (parts.length >= 3) {
        if (isGs) {
          if (parts[0]>beVerArr[0] || (parts[0]===beVerArr[0]&&parts[1]>beVerArr[1]) || (parts[0]===beVerArr[0]&&parts[1]===beVerArr[1]&&parts[2]>beVerArr[2])) {
            beVerArr = parts;
            maxBeVer = vClean;
            if (cleanDate) maxBeDate = cleanDate;
          }
        } else {
          if (parts[0]>feVerArr[0] || (parts[0]===feVerArr[0]&&parts[1]>feVerArr[1]) || (parts[0]===feVerArr[0]&&parts[1]===feVerArr[1]&&parts[2]>feVerArr[2])) {
            feVerArr = parts;
            maxFeVer = vClean;
            if (cleanDate) maxFeDate = cleanDate;  // FE version date
          }
        }
      }
    }

    const effKey = effected.toLowerCase();
    let fileType = fileTypeMap[effKey] || '';
    if (!fileType) {
      if (/code\.gs/i.test(effKey)) fileType = 'GS';
      else if (effKey.endsWith('.gs')) fileType = 'GS';
      else if (effKey.endsWith('.html')) fileType = 'HTML';
      else if (effKey.endsWith('.js')) fileType = 'JS';
      else if (effKey.endsWith('.json')) fileType = 'JSON';
      else if (effKey.endsWith('.png') || effKey.endsWith('.jpg') || effKey.endsWith('.svg')) fileType = 'PNG';
      else if (effKey.includes('sheet')) fileType = 'SHEET';
    }

    allTaskRows.push({
      addDate: fmtAddDate,
      priority: priority,
      description: description,
      hardLevel: hardLevel,
      effected: effected,
      fileType: fileType,
      version: version,
      aiEditor: aiEditor,
      finishDate: fmtFinishDate,
      status: status
    });
  }

  if (!maxFeDate) maxFeDate = globalLatestDate || new Date().toISOString().slice(0,10);
  if (!maxBeDate) maxBeDate = globalLatestDate || new Date().toISOString().slice(0,10);

  // Format วันที่เป็น DD/MM/YYYY (เช่น 21/11/2026)
  const fmtD = d => {
    if (!d || d.length < 10) return d;
    const p = d.split('-');
    return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : d;
  };

  const badgeEl = document.getElementById('readmeVersionBadge');
  const contentBadgeEl = document.getElementById('contentVersionBadge');
  const updateDateEl = document.getElementById('readmeUpdateDate');
  const contentDateEl = document.getElementById('contentUpdateDate');

  if (badgeEl) badgeEl.textContent = `FE v${maxFeVer} · ${fmtD(maxFeDate)} | BE v${maxBeVer} · ${fmtD(maxBeDate)}`;
  if (contentBadgeEl) contentBadgeEl.textContent = `FE v${maxFeVer} | BE v${maxBeVer}`;
  if (updateDateEl) updateDateEl.textContent = `อัปเดตล่าสุด: ${fmtD(maxFeDate)}`;
  if (contentDateEl) contentDateEl.textContent = `อัปเดตล่าสุด: ${fmtD(maxFeDate)}`;

  /* v9.7.82 — badge ต้องตรงกับของจริง: BE อ่านจาก API version · FE อ่านจาก FE_VERSION
     (เดิมอ่านจาก TASK ทำให้ค้างที่เวอร์ชันสุดท้ายที่มีแถวงาน) */
  apiCall('version', {}, v => {
    if (!v || !v.ok || !v.data || !v.data.version) return;
    const beVer = String(v.data.version);
    const beDate = String(v.data.time || '').slice(0, 10);
    const feVer = FE_VERSION;
    const feDate = FE_DATE || beDate;
    if (badgeEl) badgeEl.textContent = `FE v${feVer} · ${fmtD(feDate)} | BE v${beVer} · ${fmtD(beDate)}`;
    if (contentBadgeEl) contentBadgeEl.textContent = `FE v${feVer} | BE v${beVer}`;
    if (updateDateEl) updateDateEl.textContent = `อัปเดตล่าสุด: ${fmtD(beDate)}`;
    if (contentDateEl) contentDateEl.textContent = `อัปเดตล่าสุด: ${fmtD(beDate)}`;
  });

  allTaskRows.sort((a, b) => {
    const parseVer = (v) => {
      const s = String(v || '').trim();
      if (!s || s.toUpperCase() === 'N/A') return null;
      const m = s.match(/\d+(?:\.\d+)*/);
      return m ? m[0].split('.').map(Number) : null;
    };
    const va = parseVer(a.version);
    const vb = parseVer(b.version);
    if (va && vb) {
      const len = Math.max(va.length, vb.length);
      for (let i = 0; i < len; i++) {
        const diff = (vb[i] || 0) - (va[i] || 0);
        if (diff !== 0) return diff;
      }
    } else if (va) {
      return -1;
    } else if (vb) {
      return 1;
    }

    const doneA = String(a.status || '').trim().toUpperCase() === 'DONE' ? 0 : 1;
    const doneB = String(b.status || '').trim().toUpperCase() === 'DONE' ? 0 : 1;
    if (doneA !== doneB) return doneA - doneB;

    return String(a.description || '').localeCompare(String(b.description || ''), 'th');
  });

  populateEffectedFilter(allTaskRows);
  renderTable(allTaskRows);
}

function formatDateStr(val) {
  if (!val) return '';
  if (val.startsWith('Date(')) {
    const parts = val.replace(/Date\(|\)/g, '').split(',');
    if (parts.length >= 3) {
      const y = parts[0];
      const m = String(Number(parts[1]) + 1).padStart(2, '0');
      const d = String(parts[2]).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }
  return val;
}

function getAiGroupColorClass(val) {
  const s = String(val || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!s) return 'text-gray-300';

  const exactAiColorMap = {
    'claude desktop / sonnet 4.6': 'text-amber-300',
    'chatgpt desktop / gpt-6.2 astra': 'text-emerald-300',
    'gemini desktop / 4 hydrogen': 'text-sky-300',
    'gemini desktop / 3.6 flash': 'text-cyan-300',
    'vs code / copilot ver 0.74.0': 'text-purple-300',
    'ai passport / claude opus 5.5': 'text-rose-300',
    'ai passport / claude sonnet 5.5': 'text-pink-300',
    'ai passport / claude sonnet 4.6': 'text-orange-300',
    'ai passport / gemini 3.5 flash lite': 'text-teal-300',
    'okmd ai playground / claude sonnet 5.5': 'text-yellow-300',
    'okmd ai playground / claude sonnet 4.6': 'text-lime-300',
    'okmd ai playground / gemini 4.0 argon': 'text-fuchsia-300',
    'okmd ai playground / gemini 3.5 flash lite': 'text-indigo-300'
  };

  if (exactAiColorMap[s]) return exactAiColorMap[s];

  if (s.includes('claude desktop')) return 'text-amber-300';
  if (s.includes('chatgpt') || s.includes('gpt-')) return 'text-emerald-300';
  if (s.includes('gemini desktop') && s.includes('3.6 flash')) return 'text-cyan-300';
  if (s.includes('gemini desktop')) return 'text-sky-300';
  if (s.includes('vs code') || s.includes('copilot')) return 'text-purple-300';
  if (s.includes('ai passport') && s.includes('opus 5.5')) return 'text-rose-300';
  if (s.includes('ai passport') && s.includes('sonnet 5.5')) return 'text-pink-300';
  if (s.includes('ai passport') && s.includes('sonnet 4.6')) return 'text-orange-300';
  if (s.includes('ai passport') && s.includes('gemini')) return 'text-teal-300';
  if (s.includes('okmd') && s.includes('sonnet 5.5')) return 'text-yellow-300';
  if (s.includes('okmd') && s.includes('sonnet 4.6')) return 'text-lime-300';
  if (s.includes('okmd') && s.includes('gemini 4.0')) return 'text-fuchsia-300';
  if (s.includes('okmd') && s.includes('gemini')) return 'text-indigo-300';

  return 'text-gray-300';
}

function renderTable(rows) {
  const tbody = document.getElementById('taskTableBody');
  if (!tbody) return;
  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="py-6 text-center text-gray-500">ไม่พบข้อมูลที่ตรงกับเงื่อนไข</td></tr>`;
    return;
  }

function renderHardLevelBar(rawVal) {
  const s = String(rawVal || '').trim();
  if (!s) return '<span class="text-gray-500">-</span>';
  const match = s.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/) || s.match(/^(\d+(?:\.\d+)?)$/);
  if (!match) {
    return `<span class="text-gray-500">-</span>`;
  }
  const score = parseFloat(match[1]);
  const maxScale = match[2] ? parseFloat(match[2]) : 10;
  const safeMax = maxScale > 0 ? maxScale : 10;
  const pct = Math.max(0, Math.min(100, (score / safeMax) * 100));
  const norm10 = (score / safeMax) * 10;

  let barColor = 'bg-emerald-400';
  if (norm10 >= 9) {
    barColor = 'bg-rose-500';
  } else if (norm10 >= 7) {
    barColor = 'bg-amber-400';
  } else if (norm10 >= 5) {
    barColor = 'bg-sky-400';
  }

  const tooltip = match[2] ? `${match[1]}/${match[2]}` : `${match[1]}/10`;
  return `<div class="flex items-center" title="${tooltip}">
    <div class="w-16 h-2 rounded-full bg-[#0d1117] border border-[#30363d] overflow-hidden flex-shrink-0">
      <div class="h-full ${barColor} rounded-full" style="width:${pct}%"></div>
    </div>
  </div>`;
}

  tbody.innerHTML = rows.map(r => {
    let pClass = 'bg-gray-500/20 text-gray-300';
    if (r.priority.toUpperCase() === 'HIGH') pClass = 'bg-rose-500/20 text-rose-300 font-bold';
    else if (r.priority.toUpperCase() === 'MID') pClass = 'bg-amber-500/20 text-amber-300 font-semibold';
    else if (r.priority.toUpperCase() === 'LOW') pClass = 'bg-emerald-500/20 text-emerald-300';

    let sClass = 'bg-gray-500/20 text-gray-300';
    if (r.status.toUpperCase() === 'DONE') sClass = 'bg-emerald-500/20 text-emerald-400 font-bold';
    else if (r.status.toUpperCase() === 'POSTPONE') sClass = 'bg-blue-500/20 text-blue-300';
    else if (r.status.toUpperCase() === 'PENDING') sClass = 'bg-amber-500/20 text-amber-300';

    const typeColorMap = {
      'HTML': 'text-sky-300',
      'GS': 'text-amber-300',
      'SHEET': 'text-emerald-300',
      'JS': 'text-yellow-200',
      'JSON': 'text-purple-300',
      'PNG': 'text-pink-300'
    };
    const descColorClass = typeColorMap[(r.fileType || '').toUpperCase()] || 'text-gray-200';

    return `<tr class="hover:bg-[#1c2128]">
      <td class="py-2.5 px-3 fn text-gray-300">${r.addDate}</td>
      <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded text-[10px] ${pClass}">${r.priority}</span></td>
      <td class="py-2.5 px-3 ${descColorClass}">${r.description}</td>
      <td class="py-2.5 px-3">${renderHardLevelBar(r.hardLevel)}</td>
      <td class="py-2.5 px-3 fn text-blue-400 text-[11px]">${r.effected}</td>
      <td class="py-2.5 px-3 fn text-amber-300 font-semibold text-[11px]">${r.version}</td>
      <td class="py-2.5 px-3 ${getAiGroupColorClass(r.aiEditor)} text-[11px]">${r.aiEditor}</td>
      <td class="py-2.5 px-3 fn text-gray-400">${r.finishDate}</td>
      <td class="py-2.5 px-3 text-center"><span class="px-2.5 py-0.5 rounded text-[10px] ${sClass}">${r.status}</span></td>
    </tr>`;
  }).join('');
}

function populateAiEditorFilter(list) {
  const selectEl = document.getElementById('filterAiEditor');
  if (!selectEl) return;
  const currentVal = selectEl.value;
  const seen = new Set();
  const options = ['<option value="">ทั้งหมด (A.I. Editor)</option>'];
  list.forEach(item => {
    const key = (item.id || '').trim();
    if (!key) return;
    const norm = key.toLowerCase();
    if (seen.has(norm)) return;
    seen.add(norm);
    const escaped = key.replace(/"/g, '&quot;');
    options.push(`<option value="${escaped}">${key}</option>`);
  });
  selectEl.innerHTML = options.join('');
  if (currentVal && seen.has(currentVal.toLowerCase())) {
    selectEl.value = currentVal;
  }
}

function populateEffectedFilter(rows) {
  const selectEl = document.getElementById('filterEffected');
  if (!selectEl) return;
  const currentVal = selectEl.value;
  const seen = new Set();
  const options = ['<option value="">ทั้งหมด (Effected File)</option>'];
  rows.forEach(r => {
    const key = (r.effected || '').trim();
    if (!key) return;
    const norm = key.toLowerCase();
    if (seen.has(norm)) return;
    seen.add(norm);
    const escaped = key.replace(/"/g, '&quot;');
    options.push(`<option value="${escaped}">${key}</option>`);
  });
  selectEl.innerHTML = options.join('');
  if (currentVal && seen.has(currentVal.toLowerCase())) {
    selectEl.value = currentVal;
  }
}

function renderAiEditorTable(list) {
  const tbody = document.getElementById('aiEditorTableBody');
  if (!tbody) return;
  if (!list || list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4" class="py-6 text-center text-gray-500">ไม่พบข้อมูลรายการ A.I. Editor</td></tr>`;
    return;
  }
  tbody.innerHTML = list.map(item => {
    const aiNameColor = getAiGroupColorClass(item.id || item.source);
    const aiSourceColor = getAiGroupColorClass(item.source || item.id);
    return `
    <tr class="hover:bg-[#1c2128]">
      <td class="py-2.5 px-3 ${aiNameColor} font-semibold">${item.id}</td>
      <td class="py-2.5 px-3 ${aiSourceColor}">${item.source}</td>
      <td class="py-2.5 px-3 fn text-gray-200 text-[11px]">${item.version}</td>
      <td class="py-2.5 px-3 text-gray-400 text-[11px]">${item.credit}</td>
    </tr>`;
  }).join('');
}

function filterTable() {
  const pVal = document.getElementById('filterPriority').value.toUpperCase();
  const sVal = document.getElementById('filterStatus').value.toUpperCase();
  const aiEl = document.getElementById('filterAiEditor');
  const aiVal = aiEl ? aiEl.value.trim().toLowerCase() : '';
  const effEl = document.getElementById('filterEffected');
  const effVal = effEl ? effEl.value.trim().toLowerCase() : '';
  const searchVal = document.getElementById('searchDesc').value.toLowerCase();

  const filtered = allTaskRows.filter(r => {
    const matchP = !pVal || r.priority.toUpperCase() === pVal;
    const matchS = !sVal || r.status.toUpperCase() === sVal;
    const matchAi = !aiVal || String(r.aiEditor || '').trim().toLowerCase() === aiVal;
    const matchEff = !effVal || String(r.effected || '').trim().toLowerCase() === effVal;
    const matchSearch = !searchVal || r.description.toLowerCase().includes(searchVal);
    return matchP && matchS && matchAi && matchEff && matchSearch;
  });

  renderTable(filtered);
}

const FB_CFG={apiKey:'***************************************',authDomain:'au-portfolio-7d687.firebaseapp.com',databaseURL:'https://au-portfolio-7d687-default-rtdb.asia-southeast1.firebasedatabase.app',projectId:'au-portfolio-7d687',storageBucket:'au-portfolio-7d687.firebasestorage.app',messagingSenderId:'806351101494',appId:'1:806351101494:web:c832da2ef2baff90d18297'};
let btcReadme=0, goldReadme=0, thaiGoldReadme=0;
function fmtTicker(n){return (Number(n)||0).toLocaleString('en-US',{maximumFractionDigits:0});}
function renderReadmeTicker(){
  const chip=(label,val,unit)=>`<span class="ticker-chip"><span class="text-gray-400">${label}</span><span class="text-white font-bold">${val>0?unit+fmtTicker(val):'--'}</span></span>`;
  const html=chip('BTC/USD',btcReadme,'$')+chip('Gold Spot',goldReadme,'$')+chip('Thai Gold',thaiGoldReadme,'฿');
  ['tickerTop','tickerStrip'].forEach(id=>{const el=document.getElementById(id);if(el)el.innerHTML=html;});
}
async function loadReadmeLive(){
  try{const r=await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd',{cache:'no-store'});if(r.ok){const j=await r.json();btcReadme=Number(j?.bitcoin?.usd)||0;}}catch(e){}
  renderReadmeTicker();
}
if(window.firebase){firebase.initializeApp(FB_CFG);firebase.database().ref('realtime').on('value',snap=>{const rt=snap.val();if(!rt)return;goldReadme=Number(rt.goldWorld)||0;thaiGoldReadme=Number(rt.goldTH)||0;renderReadmeTicker();});}
renderReadmeTicker();loadReadmeLive();setInterval(loadReadmeLive,60000);
