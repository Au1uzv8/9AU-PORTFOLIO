/* 9AU_File-Manager.js — extracted from 9AU_File-Manager.html */
/* jshint esversion:6 */
(function(){
'use strict';

/* ── CONFIG ── */
var CFG = {
  owner  : 'Au1uzv8',
  repo   : '9AU-PORTFOLIO',
  branch : 'main',
  base   : 'ForexDoc'
};

/* ── TYPE META (NO EMOJI IN JS STRINGS) ── */
var TYPE_META = {
  EA    : { label:'Expert Advisor (EA)',    folder:'EA',      icon:'[EA]' },
  REPORT: { label:'Strategy Tester Report', folder:'Reports', icon:'[RPT]' },
  DOC   : { label:'Plain Text Files',       folder:'Docs',    icon:'[DOC]' }
};

var CAT_OPTIONS = {
  EA    : ['7 EA COMBINE','11 EA SOLO'],
  REPORT: ['7 EA COMBINE','11 EA SOLO'],
  DOC   : ['Context Summary']
};

/* ── EA BASE NAMES ── */
var EA_DATA = {
  '7 EA COMBINE': [
    '9AU_3PAIRS_COMBINE_M15_CAP300_v2_8',
    '9AU_AUDCAD_COMBINE_M15_CAP300_v6_13',
    '9AU_GBPJPY_COMBINE_M5_CAP300_v1_4',
    '9AU_GOLD_COMBINE_M5_CAP450_V19_11',
    '9AU_NDAQ100_COMBINE_M5_CAP300_v1_2_1',
    '9AU_OIL_WTI_COMBINE_M5_CAP300_v4_63',
    '9AU_USDJPY_COMBINE_M5_CAP300_v1_4'
  ],
  '11 EA SOLO': [
    '9AU_3PAIRS_BB_RSI_ADX_M15_CAP300_V2_3',
    '9AU_AUDCAD_MEAN_BB_RSI_M15_CAP300_V6_3',
    '9AU_BTC_ADAPTIVE_REGIME_M5_CAP450_V3_4',
    '9AU_ETH_ADAPTIVE_REGIME_M5_CAP300_V3_2',
    '9AU_GBPJPY_SNIPER_M5_CAP300_V1_0',
    '9AU_GOLD_ADAPTIVE_REGIME_M5_CAP450_V19.3',
    '9AU_NASDAQ100_TREND_M5_CAP300_V4_0',
    '9AU_OIL_WTI_TREND_M5_CAP300_V4_61',
    '9AU_PLATINUM_TREND_M5_CAP300_V1_5',
    '9AU_SILVER_RESERVE_M5_CAP675_V2_7',
    '9AU_USDJPY_SNIPER_M5_CAP300_V1_0'
  ]
};

var DOC_DATA = [
  'KB_INDEX_STARTER.yaml',
  'TEMPLATE-Checkpoint.md',
  '2026-05-17_Trade Conditions.md',
  '2026-06-09_MQL5_SKILL.md',
  '2026-07-04_Context_Summary_9AU_FOREX_EA.md',
  '2026-07-05_Context_Summary_Port_Combine_Session.md',
  '2026-07-11_EXPORT-EA.md',
  '2026-07-15_9AU_COMBINE_PORTFOLIO_6EA_ContextSummary.md',
  '2026-07-15_9AU_GOLD_ADAPTIVE_REGIME_M5_CAP450_Context_Summary.md',
  '2026-07-15_Context_Summary_AI_Agent_MT5_Integration.md',
  '2026-07-15_Context_Summary_Portfolio_Management_Beta_Alpha_v2.md',
  '2026-07-15_Context_Summary_Scenario4_Decision.md',
  '2026-07-15_Prompt_6EA_Combine_Update_Prompts.md',
  '2026-07-16_9AU_USDJPY_SNIPER_M5_CAP300_Context_Summary.md',
  '2026-07-17_9AU_GBPJPY_SNIPER_M5_CAP300_Context_Summary.md',
  '2026-07-21_9AU_OIL_WTI_TREND_M5_CAP300_Context_Summary.md',
  '2026-07-22_9AU_AUDCAD_MEAN_M15_CAP300_Context_Summary.md',
  '2026-07-24_9AU_3PAIRS_BB_RSI_ADX_M15_CAP300_Context_Summary.md',
  '2026-07-24_9AU_BTC_ADAPTIVE_REGIME_M5_CAP300_Context_Summary.md',
  '2026-07-25_9AU_NASDAQ100_TREND_M5_CAP300_ContextSummary.md',
  '2026-08-01_9AU_SILVER_RESERVE_M5_CAP675_V2_7_UPDATE.md',
  '2026-08-02_9AU_GOLD_COMBINE_M5_CAP450_V19_8_Context_Summary.md',
  '2026-08-03_Context_Summary_Combine_7EA_2Terminal_Audit.md',
  '2026-08-18_Context_Summary_Gold_V19_9_to_V19_11_FINAL.md',
  '2026-08-22_9AU_GOLD_M1_BOS_FIBO_M1_CAP300_Context_Summary.md',
  '2026-08-26_James_Memory_Backup.md',
  '2026-08-30_Revise_James_Memory.md',
  '2026-08-30_SESSION LIFECYCLE.md'
];

/* ── UTILS ── */
function esc(s){
  return String(s||'')
    .replace(/&/g,'&amp;')
    .replace(/</g,'&lt;')
    .replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;')
    .replace(/'/g,'&#39;');
}
function catSlug(c){ return String(c).trim().replace(/\s+/g,'-'); }
function buildPath(type,cat,fn){
  return CFG.base+'/'+TYPE_META[type].folder+'/'+catSlug(cat)+'/'+fn;
}
function rawUrl(path){
  var parts = path.split('/');
  var enc = parts.map(function(p){ return encodeURIComponent(p); }).join('/');
  return 'https://raw.githubusercontent.com/'+CFG.owner+'/'+CFG.repo+'/'+CFG.branch+'/'+enc;
}
function splitExt(fn){
  var i=fn.lastIndexOf('.');
  return { name: i>=0?fn.slice(0,i):fn, ext: i>=0?fn.slice(i):'' };
}

/* ── VERSION PARSER ── */
function parseVer(nameNoExt){
  var m=nameNoExt.match(/_[Vv](\d+)(?:[._](\d+))?(?:[._](\d+))?(?:[._](\d+))?$/);
  if(!m) return {label:null,num:0,base:nameNoExt.toLowerCase()};
  var a=+m[1]||0,b=m[2]!=null?+m[2]:0,c=m[3]!=null?+m[3]:0,d=m[4]!=null?+m[4]:0;
  var num=a*1e9+b*1e6+c*1e3+d;
  var label='V'+a;
  if(m[2]!=null)label+='.'+b;
  if(m[3]!=null)label+='.'+c;
  if(m[4]!=null)label+='.'+d;
  var base=nameNoExt.slice(0,m.index).toLowerCase();
  return {label:label,num:num,base:base};
}
function parseDoc(fn){
  var m=fn.match(/^(\d{4}-\d{2}-\d{2})_(.+)$/);
  if(m) return {dateStr:m[1],base:m[2].replace(/\.[^.]+$/,'').toLowerCase()};
  return {dateStr:null,base:fn.replace(/\.[^.]+$/,'').toLowerCase()};
}

/* ── MAKE ENTRY ── */
var _uid=0;
function makeEntry(type,cat,fn,opts){
  opts=opts||{};
  var se=splitExt(fn);
  var sk,vl,vn,dm=null;
  if(type==='DOC'){
    var d=parseDoc(fn);
    sk='DOC|'+cat+'|'+d.base;
    dm=d.dateStr;
    vl=d.dateStr||'---';
    vn=d.dateStr?new Date(d.dateStr).getTime():0;
  } else {
    var v=parseVer(se.name);
    sk=type+'|'+cat+'|'+v.base;
    vl=v.label||'---';
    vn=v.num;
  }
  return {
    id:'e'+(++_uid),
    type:type, category:cat, fileName:fn,
    extension:se.ext, path:buildPath(type,cat,fn),
    seriesKey:sk, versionLabel:vl, versionNum:vn,
    dateModified:dm, isLatest:false, pending:!!opts.pending
  };
}

/* ── COMPUTE isLatest ── */
function computeLatest(list){
  var g={};
  list.forEach(function(e){
    if(!g[e.seriesKey])g[e.seriesKey]=[];
    g[e.seriesKey].push(e);
  });
  Object.keys(g).forEach(function(k){
    g[k].sort(function(a,b){return b.versionNum-a.versionNum;});
    g[k].forEach(function(e,i){e.isLatest=(i===0);});
  });
}

/* ── BUILD DATASET ── */
function buildDataset(){
  var list=[];
  Object.keys(EA_DATA).forEach(function(cat){
    EA_DATA[cat].forEach(function(base){
      list.push(makeEntry('EA',cat,base+'.mq5'));
      list.push(makeEntry('REPORT',cat,base+'.xlsx'));
    });
  });
  DOC_DATA.forEach(function(fn){
    list.push(makeEntry('DOC','Context Summary',fn));
  });
  computeLatest(list);
  return list;
}

/* ── STATE ── */
var DATA=buildDataset();
var S={
  dashSearch:'',dashType:'ALL',dashCat:'ALL',
  histSearch:'',histType:'ALL',histCat:'ALL',histStatus:'ALL',histSort:'name'
};
var _pendingEntry=null;

/* ── GET ELEMENT ── */
function $(id){return document.getElementById(id);}

/* ── TOAST ── */
function toast(msg,type){
  type=type||'ok';
  var d=document.createElement('div');
  d.className='toast '+type;
  d.textContent=msg;
  $('toast-container').appendChild(d);
  setTimeout(function(){
    d.style.opacity='0';d.style.transition='opacity .3s';
    setTimeout(function(){if(d.parentNode)d.remove();},300);
  },3000);
}

/* ── MODAL ── */
function openModal(title,html){
  $('modalTitle').textContent=title;
  $('modalBody').innerHTML=html;
  $('modalOverlay').hidden=false;
}
function closeModal(){
  $('modalOverlay').hidden=true;
  $('modalBody').innerHTML='';
}
$('modalClose').addEventListener('click',closeModal);
$('modalOverlay').addEventListener('click',function(e){
  if(e.target===$('modalOverlay'))closeModal();
});

/* ── COPY TEXT ── */
function copyText(text){
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(text)
      .then(function(){toast('Copied: '+text,'ok');})
      .catch(function(){fbCopy(text);});
  } else { fbCopy(text); }
}
function fbCopy(text){
  var ta=document.createElement('textarea');
  ta.value=text;ta.style.cssText='position:fixed;opacity:0;';
  document.body.appendChild(ta);ta.select();
  try{document.execCommand('copy');toast('Copied','ok');}
  catch(e){toast('Copy failed - select manually','err');}
  ta.remove();
}

/* ── TABS ── */
var tabs=document.querySelectorAll('.tab-btn');
var views=document.querySelectorAll('.view');
tabs.forEach(function(btn){
  btn.addEventListener('click',function(){
    tabs.forEach(function(b){b.classList.remove('active');});
    btn.classList.add('active');
    var v=btn.dataset.view;
    views.forEach(function(s){s.classList.toggle('active',s.id==='view-'+v);});
    if(v==='dashboard')renderDashboard();
    if(v==='history')renderHistory();
    if(v==='upload')renderPending();
  });
});

/* ── isNew badge ── */
var latestDocTs=(function(){
  var ts=DATA.filter(function(d){return d.dateModified;})
    .map(function(d){return new Date(d.dateModified).getTime();});
  return ts.length?Math.max.apply(null,ts):Date.now();
})();
function isNew(item){
  if(!item.dateModified)return false;
  return (latestDocTs-new Date(item.dateModified).getTime())<=7*86400000;
}

/* ── ACTION BUTTONS HTML ── */
function actBtns(item){
  var dlUrl=rawUrl(item.path);
  var dlBtn=item.pending
    ? '<button class="btn btn-sm" disabled title="Not pushed yet">Download</button>'
    : '<a class="btn btn-sm btn-primary" href="'+esc(dlUrl)+'" target="_blank" rel="noopener noreferrer" download>Download</a>';
  return '<div class="act-inner">'
    +dlBtn
    +'<button class="btn btn-sm" data-action="hist" data-key="'+esc(item.seriesKey)+'">History</button>'
    +'<button class="btn btn-sm" data-action="path" data-path="'+esc(item.path)+'">Path</button>'
    +'<button class="btn btn-sm" data-action="edit" data-id="'+item.id+'">Edit</button>'
    +'<button class="btn btn-sm btn-danger" data-action="del" data-id="'+item.id+'">Delete</button>'
    +'</div>';
}

/* ── BIND ROW ACTIONS ── */
function bindAct(el){
  el.querySelectorAll('[data-action="hist"]').forEach(function(b){
    b.addEventListener('click',function(){showHistory(b.dataset.key);});
  });
  el.querySelectorAll('[data-action="path"]').forEach(function(b){
    b.addEventListener('click',function(){showPath(b.dataset.path);});
  });
  el.querySelectorAll('[data-action="edit"]').forEach(function(b){
    b.addEventListener('click',function(){showEdit(b.dataset.id);});
  });
  el.querySelectorAll('[data-action="del"]').forEach(function(b){
    b.addEventListener('click',function(){showDel(b.dataset.id);});
  });
}

/* ── MODAL: HISTORY ── */
function showHistory(key){
  var grp=DATA.filter(function(d){return d.seriesKey===key;})
    .sort(function(a,b){return b.versionNum-a.versionNum;});
  var html=grp.map(function(item){
    var dl=item.pending
      ?'<button class="btn btn-sm" disabled>N/A</button>'
      :'<a class="btn btn-sm btn-primary" href="'+esc(rawUrl(item.path))+'" target="_blank" rel="noopener noreferrer" download>Download</a>';
    var st=item.pending?'<span class="badge bp">PENDING</span>'
      :(item.isLatest?'<span class="badge bl">LATEST</span>':'<span class="badge bh">HISTORY</span>');
    return '<div class="hist-row">'
      +'<div class="hist-name">'+esc(item.fileName)+'</div>'
      +'<span class="badge bv">'+esc(item.versionLabel)+'</span>'
      +st+dl+'</div>';
  }).join('');
  openModal('Version History',html||'<p style="color:var(--muted)">No data</p>');
}

/* ── MODAL: PATH ── */
function showPath(path){
  var url=rawUrl(path);
  openModal('File Path',
    '<p style="margin-bottom:6px;color:var(--muted);font-size:12.5px;">Repo path (place file here):</p>'
    +'<div class="path-box">'+esc(path)+'</div>'
    +'<button class="btn btn-sm btn-primary" id="cpPathBtn">Copy Path</button>'
    +'<hr class="divider">'
    +'<p style="margin-bottom:6px;color:var(--muted);font-size:12.5px;">Raw Download URL:</p>'
    +'<input type="text" readonly value="'+esc(url)+'" onclick="this.select()" '
    +'style="width:100%;background:var(--surface-3);border:1px solid var(--border);'
    +'color:var(--text);padding:8px 10px;border-radius:7px;font-size:12px;font-family:monospace;">'
    +'<button class="btn btn-sm" style="margin-top:8px;" id="cpUrlBtn">Copy URL</button>'
  );
  $('cpPathBtn').addEventListener('click',function(){copyText(path);});
  $('cpUrlBtn').addEventListener('click',function(){copyText(url);});
}

/* ── MODAL: EDIT ── */
function showEdit(id){
  var item=DATA.find(function(d){return d.id===id;});
  if(!item)return;
  openModal('Edit Entry (Session only)',
    '<div class="warn-box">Changes affect this session only. Does not modify actual GitHub files.</div>'
    +'<div class="form-row"><label>File Name</label>'
    +'<input type="text" id="editName" value="'+esc(item.fileName)+'"></div>'
    +'<div class="form-row"><label>Category</label>'
    +'<input type="text" id="editCat" value="'+esc(item.category)+'"></div>'
    +'<div style="display:flex;gap:8px;margin-top:8px;">'
    +'<button class="btn btn-primary" id="saveEditBtn">Save</button>'
    +'<button class="btn" id="cancelEditBtn">Cancel</button></div>'
  );
  $('saveEditBtn').addEventListener('click',function(){
    var nn=($('editName').value||'').trim();
    var nc=($('editCat').value||'').trim();
    if(!nn||!nc){toast('Please fill all fields','err');return;}
    var upd=makeEntry(item.type,nc,nn,{pending:item.pending});
    upd.id=item.id;
    DATA=DATA.map(function(d){return d.id===id?upd:d;});
    computeLatest(DATA);
    closeModal();
    toast('Entry updated (Session)','ok');
    reRenderAll();
  });
  $('cancelEditBtn').addEventListener('click',closeModal);
}

/* ── MODAL: DELETE ── */
function showDel(id){
  var item=DATA.find(function(d){return d.id===id;});
  if(!item)return;
  openModal('Confirm Delete',
    '<p>Remove <strong>'+esc(item.fileName)+'</strong> from list?</p>'
    +'<div class="warn-box" style="margin-top:10px;">'
    +'Session only. To delete the actual file, use GitHub Desktop.</div>'
    +'<div style="display:flex;gap:8px;margin-top:12px;">'
    +'<button class="btn btn-danger" id="confirmDelBtn">Confirm Delete</button>'
    +'<button class="btn" id="cancelDelBtn">Cancel</button></div>'
  );
  $('confirmDelBtn').addEventListener('click',function(){
    DATA=DATA.filter(function(d){return d.id!==id;});
    computeLatest(DATA);
    closeModal();
    toast('Removed from list (Session)','ok');
    reRenderAll();
  });
  $('cancelDelBtn').addEventListener('click',closeModal);
}

/* ── RENDER: STATS ── */
function renderStats(){
  var tot=DATA.length;
  var lat=DATA.filter(function(d){return d.isLatest;}).length;
  var ser=new Set(DATA.map(function(d){return d.seriesKey;})).size;
  var pen=DATA.filter(function(d){return d.pending;}).length;
  $('statsRow').innerHTML=
    '<div class="stat-card"><div class="stat-icon">&#128194;</div>'
    +'<div class="stat-num">'+lat+'</div><div class="stat-label">Latest Files (Dashboard)</div></div>'
    +'<div class="stat-card g"><div class="stat-icon">&#128193;</div>'
    +'<div class="stat-num">'+tot+'</div><div class="stat-label">Total Files (All Versions)</div></div>'
    +'<div class="stat-card o"><div class="stat-icon">&#128451;</div>'
    +'<div class="stat-num">'+ser+'</div><div class="stat-label">File Series</div></div>'
    +'<div class="stat-card p"><div class="stat-icon">&#8987;</div>'
    +'<div class="stat-num">'+pen+'</div><div class="stat-label">Pending Push (Session)</div></div>';
  $('tcDash').textContent=lat;
  $('tcHist').textContent=tot;
}

/* ── RENDER: CHIPS ── */
function renderChips(){
  var types=['ALL','EA','REPORT','DOC'];
  $('dashTypeChips').innerHTML=types.map(function(t){
    var lb=t==='ALL'?'All Types':TYPE_META[t].icon+' '+TYPE_META[t].label;
    var cls=t==='ALL'?'':(t==='EA'?'chip-ea':t==='REPORT'?'chip-rp':'chip-dc');
    return '<span class="chip '+cls+(S.dashType===t?' active':'')+'" data-t="'+t+'">'+lb+'</span>';
  }).join('');

  var src=DATA.filter(function(d){return S.dashType==='ALL'||d.type===S.dashType;});
  var cats=['ALL'].concat(Array.from(new Set(src.map(function(d){return d.category;}))));
  $('dashCatChips').innerHTML=cats.map(function(c){
    var lb=c==='ALL'?'All Categories':c;
    return '<span class="chip'+(S.dashCat===c?' active':'')+'" data-c="'+esc(c)+'">'+lb+'</span>';
  }).join('');

  $('dashTypeChips').querySelectorAll('.chip').forEach(function(ch){
    ch.addEventListener('click',function(){
      S.dashType=ch.dataset.t;S.dashCat='ALL';renderDashboard();
    });
  });
  $('dashCatChips').querySelectorAll('.chip').forEach(function(ch){
    ch.addEventListener('click',function(){
      S.dashCat=ch.dataset.c;renderDashboard();
    });
  });
}

/* ── RENDER: DASHBOARD ── */
function renderDashboard(){
  renderStats();
  renderChips();
  var q=S.dashSearch.toLowerCase();
  var html='';

  Object.keys(TYPE_META).forEach(function(type){
    if(S.dashType!=='ALL'&&S.dashType!==type)return;
    var items=DATA.filter(function(d){
      return d.type===type&&d.isLatest
        &&(S.dashCat==='ALL'||d.category===S.dashCat)
        &&d.fileName.toLowerCase().indexOf(q)>=0;
    });
    if(!items.length)return;

    var cats=Array.from(new Set(items.map(function(i){return i.category;})));
    var catHtml=cats.map(function(cat){
      var rows=items.filter(function(i){return i.category===cat;});
      var trs=rows.map(function(item){
        var badges='';
        if(item.pending) badges+='<span class="badge bp">PENDING</span> ';
        else if(isNew(item)) badges+='<span class="badge bn">NEW</span> ';
        return '<tr data-id="'+item.id+'">'
          +'<td data-label="File Name"><div class="file-name">'+esc(item.fileName)+'</div>'+badges+'</td>'
          +'<td data-label="Version"><span class="badge bv">'+esc(item.versionLabel)+'</span></td>'
          +'<td data-label="Ext"><span class="badge bext">'+esc(item.extension)+'</span></td>'
          +'<td data-label="Actions" class="actions">'+actBtns(item)+'</td>'
          +'</tr>';
      }).join('');
      return '<div class="cat-block">'
        +'<div class="cat-header">'
        +'<span class="cat-title">'+esc(cat)+'</span>'
        +'<span class="cat-count">'+rows.length+' files</span></div>'
        +'<div class="table-wrap"><table>'
        +'<thead><tr><th>File Name</th><th>Version</th><th>Ext</th><th>Actions</th></tr></thead>'
        +'<tbody>'+trs+'</tbody></table></div></div>';
    }).join('');

    html+='<div class="type-section">'
      +'<div class="type-header">'
      +'<h2>'+TYPE_META[type].icon+' '+TYPE_META[type].label+'</h2>'
      +'<span class="count-pill">'+items.length+' files</span></div>'
      +catHtml+'</div>';
  });

  $('dashContent').innerHTML=html||
    '<div class="empty-state"><div class="empty-icon">&#128269;</div>'
    +'<div class="empty-text">No files match the current filter</div></div>';
  bindAct($('dashContent'));
}

/* ── RENDER: HISTORY ── */
function renderHistory(){
  var q=($('histSearch').value||'').toLowerCase();
  var rows=DATA.filter(function(d){
    if(S.histType!=='ALL'&&d.type!==S.histType)return false;
    if(S.histCat!=='ALL'&&d.category!==S.histCat)return false;
    if(S.histStatus==='LATEST'&&!d.isLatest)return false;
    if(S.histStatus==='HISTORY'&&d.isLatest)return false;
    if(S.histStatus==='PENDING'&&!d.pending)return false;
    return d.fileName.toLowerCase().indexOf(q)>=0;
  });
  switch(S.histSort){
    case 'ver_desc': rows.sort(function(a,b){return b.versionNum-a.versionNum;}); break;
    case 'ver_asc':  rows.sort(function(a,b){return a.versionNum-b.versionNum;}); break;
    case 'date_desc':rows.sort(function(a,b){return (b.dateModified||'').localeCompare(a.dateModified||'');}); break;
    default:         rows.sort(function(a,b){return a.fileName.localeCompare(b.fileName);}); break;
  }
  $('histCount').textContent='Showing '+rows.length+' of '+DATA.length+' files';
  if(!rows.length){
    $('histContent').innerHTML='<div class="empty-state"><div class="empty-icon">&#128269;</div>'
      +'<div class="empty-text">No files found</div></div>';
    return;
  }
  var trs=rows.map(function(item){
    var st=item.pending?'<span class="badge bp">PENDING</span>'
      :(item.isLatest?'<span class="badge bl">LATEST</span>':'<span class="badge bh">HISTORY</span>');
    var nb=(!item.pending&&isNew(item))?'<span class="badge bn">NEW</span>':'';
    return '<tr data-id="'+item.id+'">'
      +'<td data-label="Type">'+TYPE_META[item.type].icon+' <span style="font-size:12px;">'+TYPE_META[item.type].label+'</span></td>'
      +'<td data-label="Category">'+esc(item.category)+'</td>'
      +'<td data-label="File Name"><div class="file-name">'+esc(item.fileName)+'</div></td>'
      +'<td data-label="Version"><span class="badge bv">'+esc(item.versionLabel)+'</span></td>'
      +'<td data-label="Status">'+st+nb+'</td>'
      +'<td data-label="Actions" class="actions">'+actBtns(item)+'</td>'
      +'</tr>';
  }).join('');
  $('histContent').innerHTML=
    '<div class="table-wrap"><table>'
    +'<thead><tr><th>Type</th><th>Category</th><th>File Name</th>'
    +'<th>Version</th><th>Status</th><th>Actions</th></tr></thead>'
    +'<tbody>'+trs+'</tbody></table></div>';
  bindAct($('histContent'));
}

/* ── RENDER: PENDING ── */
function renderPending(){
  var list=DATA.filter(function(d){return d.pending;});
  $('pendingCount').textContent=list.length;
  if(!list.length){
    $('pendingContent').innerHTML=
      '<div class="empty-state"><div class="empty-icon">&#128235;</div>'
      +'<div class="empty-text">No pending entries this session</div></div>';
    return;
  }
  var trs=list.map(function(item){
    return '<tr data-id="'+item.id+'">'
      +'<td data-label="File Name"><div class="file-name">'+esc(item.fileName)+'</div>'
      +'<span class="badge bp">PENDING</span></td>'
      +'<td data-label="Path" style="font-family:monospace;font-size:12px;">'+esc(item.path)+'</td>'
      +'<td data-label="Actions" class="actions">'
      +'<div class="act-inner">'
      +'<button class="btn btn-sm" data-action="path" data-path="'+esc(item.path)+'">Path</button>'
      +'<button class="btn btn-sm" data-action="edit" data-id="'+item.id+'">Edit</button>'
      +'<button class="btn btn-sm btn-danger" data-action="del" data-id="'+item.id+'">Delete</button>'
      +'</div></td></tr>';
  }).join('');
  $('pendingContent').innerHTML=
    '<div class="table-wrap"><table>'
    +'<thead><tr><th>File Name</th><th>Suggested Path</th><th>Actions</th></tr></thead>'
    +'<tbody>'+trs+'</tbody></table></div>';
  bindAct($('pendingContent'));
}

/* ── UPLOAD HELPER: Category options ── */
var upType=$('upType');
var upCat=$('upCat');
function refreshCats(){
  var opts=CAT_OPTIONS[upType.value]||[];
  upCat.innerHTML=opts.map(function(o){
    return '<option value="'+esc(o)+'">'+esc(o)+'</option>';
  }).join('')+'<option value="__new__">+ New Category...</option>';
  $('upCustomCatRow').style.display='none';
}
upType.addEventListener('change',refreshCats);
upCat.addEventListener('change',function(){
  $('upCustomCatRow').style.display=(upCat.value==='__new__')?'flex':'none';
});
refreshCats();

function getUpCat(){
  return upCat.value==='__new__'?($('upCustomCat').value||'').trim():upCat.value;
}
function getUpFn(){
  var fi=$('upFile');
  if(fi.files&&fi.files[0])return fi.files[0].name;
  return ($('upManual').value||'').trim();
}

/* ── UPLOAD HELPER: ANALYZE ── */
$('analyzeBtn').addEventListener('click',function(){
  var type=upType.value;
  var cat=getUpCat();
  var fn=getUpFn();
  if(!cat){toast('Please specify category','err');return;}
  if(!fn){toast('Please select or type a file name','err');return;}

  var entry=makeEntry(type,cat,fn,{pending:true});
  var grp=DATA.filter(function(d){return d.seriesKey===entry.seriesKey&&!d.pending;})
    .sort(function(a,b){return b.versionNum-a.versionNum;});
  var cur=grp[0];

  var cmp='';
  if(cur){
    if(entry.versionNum>cur.versionNum){
      cmp='<div class="success-box">This file will become the NEW LATEST, replacing<br>'
        +'<strong>'+esc(cur.fileName)+'</strong> <span class="badge bv">'+esc(cur.versionLabel)+'</span>'
        +'<br>Previous version will move to History automatically.</div>';
    } else if(entry.versionNum===cur.versionNum){
      cmp='<div class="warn-box">Same version as current: <strong>'+esc(cur.fileName)+'</strong>'
        +'<br>Will be added as a duplicate in History.</div>';
    } else {
      cmp='<div class="warn-box">Older than current: <strong>'+esc(cur.fileName)+'</strong>'
        +' <span class="badge bv">'+esc(cur.versionLabel)+'</span>'
        +'<br>Will be added to History, not Latest.</div>';
    }
  } else {
    cmp='<div class="success-box">New file series - no existing files found.<br>Will be set as Latest.</div>';
  }

  _pendingEntry=entry;
  $('analyzeResult').innerHTML=
    '<div class="card" style="background:var(--surface-2);border-color:var(--accent);">'
    +'<p><strong>File:</strong> '+esc(fn)+'</p>'
    +'<p><strong>Version detected:</strong> <span class="badge bv">'+esc(entry.versionLabel)+'</span></p>'
    +'<p style="margin-top:8px;color:var(--muted);font-size:12px;">Suggested path in repo:</p>'
    +'<div class="path-box">'+esc(entry.path)+'</div>'
    +cmp
    +'<div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;">'
    +'<button class="btn btn-primary" id="addPendBtn">Add to Preview</button>'
    +'<button class="btn" id="cpAnalyzePathBtn">Copy Path</button>'
    +'</div></div>';

  $('cpAnalyzePathBtn').addEventListener('click',function(){copyText(entry.path);});
  $('addPendBtn').addEventListener('click',function(){
    if(!_pendingEntry){toast('Analyze a file first','err');return;}
    DATA.push(_pendingEntry);
    computeLatest(DATA);
    _pendingEntry=null;
    $('addPendBtn').disabled=true;
    $('addPendBtn').textContent='Added';
    toast('Preview added - check Dashboard tab','ok');
    renderPending();
    renderStats();
  });
});

/* ── EXPORT files.json ── */
$('exportJsonBtn').addEventListener('click',function(){
  var exp=DATA.map(function(d){
    return {
      type:d.type, category:d.category, fileName:d.fileName,
      extension:d.extension, path:d.path, seriesKey:d.seriesKey,
      versionLabel:d.versionLabel, versionNum:d.versionNum,
      dateModified:d.dateModified
    };
  });
  var blob=new Blob([JSON.stringify(exp,null,2)],{type:'application/json'});
  var url=URL.createObjectURL(blob);
  var a=document.createElement('a');
  a.href=url;a.download='files.json';
  document.body.appendChild(a);a.click();a.remove();
  URL.revokeObjectURL(url);
  toast('Exported files.json - place at ForexDoc/files.json then Push','info');
});

/* ── SEARCH/FILTER BINDINGS ── */
$('dashSearch').addEventListener('input',function(e){S.dashSearch=e.target.value;renderDashboard();});
$('refreshBtn').addEventListener('click',function(){toast('Refreshed (Static Mode)','info');renderDashboard();});
$('histSearch').addEventListener('input',function(e){S.histSearch=e.target.value;renderHistory();});
$('histType').addEventListener('change',function(e){S.histType=e.target.value;renderHistory();});
$('histCat').addEventListener('change',function(e){S.histCat=e.target.value;renderHistory();});
$('histStatus').addEventListener('change',function(e){S.histStatus=e.target.value;renderHistory();});
$('histSort').addEventListener('change',function(e){S.histSort=e.target.value;renderHistory();});

/* ── RE-RENDER ALL ── */
function reRenderAll(){renderDashboard();renderHistory();renderPending();}

/* ── INIT ── */
renderDashboard();
renderPending();

})();
