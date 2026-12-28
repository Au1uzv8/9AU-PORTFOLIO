/* M1M_Saving.js — extracted from M1M_Saving.html */
(function(){
  /* ===================== CONFIG ===================== */
  var SHEET_ID = "1JtfBTpFaXKytKb4KLzM0yjOxNnvLyLadtWOGC0ZLGD8";
  var GID      = "1089784557";
  var TAB      = "Saving";
  var DATA = [], SIM_DATA = [], FUTURE_SLOTS = [], SUMMARY = null;
  var LINK_MAP = {};
  var LOG = [], ANIMS = [], MOTION = true, SHOW_FUTURE = false;
  document.getElementById("openSheetLink").href =
    "https://docs.google.com/spreadsheets/d/" + SHEET_ID + "/edit?gid=" + GID + "#gid=" + GID;
  /* ===================== MOTION ENGINE (Web Animations API) ===================== */
  var PRESET = {
    "fx":   { amp:7,  dur:2600, rot:0   },
    "fx-b": { amp:11, dur:3000, rot:0   },
    "fx-t": { amp:9,  dur:3400, rot:2.2 }
  };
  function animateAll(root){
    var nodes = (root || document).querySelectorAll(".fx,.fx-b,.fx-t");
    var i, el, key, p, step, anim;
    for(i = 0; i < nodes.length; i++){
      el = nodes[i];
      if(el.__anim) continue;
      key = el.classList.contains("fx-b") ? "fx-b" : (el.classList.contains("fx-t") ? "fx-t" : "fx");
      p = PRESET[key];
      step = (i % 14) * 190;
      try{
        anim = el.animate(
          [
            { transform:"translateY(0px) rotate(0deg)" },
            { transform:"translateY(-" + p.amp + "px) rotate(" + (-p.rot) + "deg)" },
            { transform:"translateY(0px) rotate(0deg)" }
          ],
          { duration:p.dur, delay:-step, iterations:Infinity, easing:"ease-in-out" }
        );
        el.__anim = anim;
        ANIMS.push(anim);
        if(!MOTION) anim.pause();
      }catch(e){}
    }
  }
  function clearAnims(){
    for(var i = 0; i < ANIMS.length; i++){ try{ ANIMS[i].cancel(); }catch(e){} }
    ANIMS = [];
  }
  function setMotion(on){
    MOTION = on;
    for(var i = 0; i < ANIMS.length; i++){
      try{ on ? ANIMS[i].play() : ANIMS[i].pause(); }catch(e){}
    }
    var b = document.getElementById("motion");
    b.className = "btn " + (on ? "on" : "off");
    b.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> แอนิเมชัน: ' + (on ? "เปิด" : "ปิด");
  }
  /* ===================== COLOR SYSTEM ===================== */
  var CAT_COLORS = ["#00ff9d","#38bdf8","#a78bfa","#22d3ee","#4ade80","#fbbf24","#f472b6","#60a5fa"];
  function hash(s){ var h=0,i; s=String(s); for(i=0;i<s.length;i++){ h=(h*31+s.charCodeAt(i))>>>0; } return h; }
  function pick(list,key){ return list[hash(key)%list.length]; }
  function soft(hex,a){
    var r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
    return "rgba("+r+","+g+","+b+","+a+")";
  }
  /* ===================== UTIL ===================== */
  function esc(s){
    return String(s==null?"":s).replace(/[&<>"']/g,function(m){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m];
    });
  }
  function parseNum(v){
    if(v == null || v === "") return null;
    if(typeof v === "number") return v;
    var clean = String(v).replace(/,/g, "").trim();
    if(clean === "" || clean === "-") return null;
    var n = Number(clean);
    return isNaN(n) ? null : n;
  }
  function fmtNum(n, plusSign){
    if(n == null || isNaN(n)) return "-";
    var s = n.toLocaleString("en-US", { maximumFractionDigits: 2 });
    if(plusSign && n > 0) return "+" + s;
    return s;
  }
  function fixDate(v){
    var m = /^Date\((\d+),(\d+),(\d+)/.exec(String(v));
    if(!m) return String(v==null?"":v).trim();
    return Number(m[3]) + "/" + (Number(m[2])+1) + "/" + m[1];
  }
  function dmyToISO(dmy){
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(dmy).trim());
    if(!m) return "";
    var d = m[1].length < 2 ? "0"+m[1] : m[1];
    var mo = m[2].length < 2 ? "0"+m[2] : m[2];
    return m[3] + "-" + mo + "-" + d;
  }
  function isoToDMY(iso){
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso).trim());
    if(!m) return iso;
    return Number(m[3]) + "/" + Number(m[2]) + "/" + m[1];
  }
  function dateToTimestamp(dmy){
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(dmy || "").trim());
    if(!m) return -Infinity;
    var y = Number(m[3]), mo = Number(m[2]) - 1, d = Number(m[1]);
    return new Date(y, mo, d).getTime();
  }
  function parseCSV(str){
    var rows=[],row=[],val="",q=false,i,c;
    str=str.replace(/\r\n/g,"\n").replace(/\r/g,"\n");
    for(i=0;i<str.length;i++){
      c=str[i];
      if(q){
        if(c==='"'){ if(str[i+1]==='"'){ val+='"'; i++; } else q=false; } else val+=c;
      }else{
        if(c==='"') q=true;
        else if(c===","){ row.push(val); val=""; }
        else if(c==="\n"){ row.push(val); rows.push(row); row=[]; val=""; }
        else val+=c;
      }
    }
    row.push(val); rows.push(row);
    return rows.filter(function(r){ return r.some(function(x){ return String(x).trim()!==""; }); });
  }
  /* แยกข้อความหมายเหตุ และดึงลิงก์รูปภาพ */
  function extractLinksAndCleanNote(noteText, rowDate){
    var raw = String(noteText || "").trim();
    var links = [];
    var urlRegex = /(https?:\/\/[^\s"'<>]+)/gi;
    var match;
    while((match = urlRegex.exec(raw)) !== null){
      links.push({ label: "เปิดลิงก์", url: match[1] });
    }
    var fileRegex = /([\w\-]+\.(?:jpg|jpeg|png|pdf|webp))/gi;
    var fMatch;
    while((fMatch = fileRegex.exec(raw)) !== null){
      var fname = fMatch[1];
      var mappedUrl = LINK_MAP[fname] || LINK_MAP[raw] || LINK_MAP[rowDate] || "";
      links.push({
        label: fname,
        url: mappedUrl,
        isFile: true
      });
    }
    if(!links.length && LINK_MAP[raw]){
      links.push({ label: raw, url: LINK_MAP[raw] });
    }
    return { text: raw, links: links };
  }
  /* แปลงแถวจาก Sheet เป็นโครงสร้างข้อมูล */
  function processRows(rows){
    var sumRow = null;
    var list = [];
    FUTURE_SLOTS = [];
    for(var i = 0; i < rows.length; i++){
      var r = rows[i];
      var c0 = String(r[0]==null?"":r[0]).trim();
      var c1 = fixDate(r[1]);
      if(!sumRow && c0 === "" && c1 === "" && (parseNum(r[2]) !== null || parseNum(r[3]) !== null)){
        sumRow = {
          deposit: parseNum(r[2]) || 0,
          invest:  parseNum(r[3]) || 0,
          other:   parseNum(r[4]) || 0,
          remain:  parseNum(r[5]) || 0
        };
        continue;
      }
      if(/ลำดับ|วันที่/i.test(c0 + c1)) continue;
      if(!c0 && !c1) continue;
      var dep = parseNum(r[2]);
      var inv = parseNum(r[3]);
      var oth = parseNum(r[4]);
      var rem = parseNum(r[5]);
      var noteRaw = String(r[6]==null?"":r[6]).trim();
      var yr  = String(r[7]==null?"":r[7]).trim();
      if(!yr && /\d{4}$/.test(c1)){
        yr = c1.split("/").pop();
      }
      yr = yr || "ไม่ระบุปี";
      var isFuture = (dep === null && inv === null && oth === null && rem === null && noteRaw === "");

      var directLink = "";
      for (var colIdx = 8; colIdx < r.length; colIdx++) {
        var cellVal = String(r[colIdx] || "").trim();
        if (/^https?:\/\//i.test(cellVal)) {
          directLink = cellVal;
          break;
        }
      }

      var item = {
        no: c0 ? (c0.length < 2 ? "0" + c0 : c0) : String(list.length + 1),
        rawOrder: i,
        date: c1,
        deposit: dep,
        invest: inv,
        other: oth,
        remain: rem,
        note: noteRaw,
        year: yr,
        directLink: directLink,
        isFuture: isFuture,
        isSim: false
      };
      if(isFuture && c1){
        FUTURE_SLOTS.push(item);
      }
      list.push(item);
    }
    if(!sumRow){
      var sDep = 0, sInv = 0, sOth = 0;
      list.forEach(function(x){
        if(!x.isFuture){
          sDep += (x.deposit || 0);
          sInv += (x.invest || 0);
          sOth += (x.other || 0);
        }
      });
      sumRow = { deposit: sDep, invest: sInv, other: sOth, remain: sDep + sInv + sOth };
    }
    SUMMARY = sumRow;
    populateFuturePreset();
    return list;
  }
  /* ===================== LOADERS ===================== */
  async function loadSheetHyperlinks(){
    try{
      var url = "https://docs.google.com/spreadsheets/d/" + SHEET_ID + "/htmlview?gid=" + GID + "&_=" + Date.now();
      var res = await fetch(url);
      if(!res.ok) return;
      var html = await res.text();
      var doc = new DOMParser().parseFromString(html, "text/html");
      var anchors = doc.querySelectorAll("a[href]");
      anchors.forEach(function(a){
        var txt = (a.textContent || "").trim();
        var href = a.getAttribute("href") || "";
        var m = /[?&]q=([^&]+)/.exec(href);
        if(m) href = decodeURIComponent(m[1]);
        if(txt && /^https?:\/\//i.test(href)){
          LINK_MAP[txt] = href;
        }
      });
    }catch(e){}
  }
  function loadJSONP(){
    return new Promise(function(resolve,reject){
      var cb="gvizCb_"+Date.now(), done=false, s=document.createElement("script");
      var timer=setTimeout(function(){
        if(done) return; done=true; cleanup();
        reject(new Error("หมดเวลารอ 12 วินาที"));
      },12000);
      function cleanup(){
        clearTimeout(timer);
        try{ delete window[cb]; }catch(e){ window[cb]=undefined; }
        if(s.parentNode) s.parentNode.removeChild(s);
      }
      window[cb]=function(json){
        if(done) return; done=true; cleanup();
        try{
          if(!json||!json.table) throw new Error("โครงสร้างข้อมูลไม่ถูกต้อง");
          var rows = [];
          var colLabels = (json.table.cols||[]).map(function(c){ return c ? (c.label || "") : ""; });
          if(colLabels.some(function(l){ return /\d/.test(l); })){
            rows.push(colLabels);
          }
          (json.table.rows||[]).forEach(function(r){
            rows.push((r.c||[]).map(function(c){
              if(!c) return "";
              if(c.f!=null && c.f!=="") return c.f;
              return fixDate(c.v);
            }));
          });
          resolve(rows);
        }catch(e){ reject(e); }
      };
      s.src="https://docs.google.com/spreadsheets/d/"+SHEET_ID+
            "/gviz/tq?tqx=out:json;responseHandler:"+cb+
            "&gid="+GID+"&headers=0&_="+Date.now();
      s.onerror=function(){ if(done) return; done=true; cleanup(); reject(new Error("โหลด script ไม่สำเร็จ")); };
      document.head.appendChild(s);
    });
  }
  var FALLBACK=[
    { label:"gviz CSV (GID)", url:"https://docs.google.com/spreadsheets/d/"+SHEET_ID+"/gviz/tq?tqx=out:csv&gid="+GID },
    { label:"Export CSV", url:"https://docs.google.com/spreadsheets/d/"+SHEET_ID+"/export?format=csv&gid="+GID }
  ];
  async function loadFetchCSV(src){
    var res = await fetch(src.url + "&_=" + Date.now());
    if(!res.ok) throw new Error("HTTP " + res.status);
    var t = await res.text();
    if(/<html|accounts\.google\.com/i.test(t.slice(0,400))) throw new Error("ถูก redirect ไปหน้า login");
    return parseCSV(t);
  }
  async function load(){
    LOG=[];
    setStatus("กำลังเชื่อมต่อ...","");
    document.getElementById("out").innerHTML=
      '<div class="state"><div class="spin"></div>กำลังดึงข้อมูลจาก Google Sheet...</div>';
    loadSheetHyperlinks().then(function(){
      if(DATA.length) renderAll();
    });
    try{
      var raw1 = await loadJSONP();
      var d1 = processRows(raw1);
      if(!d1.length) throw new Error("อ่านได้ 0 แถว");
      LOG.push("OK   JSONP (gviz) → " + d1.length + " แถว");
      return success(d1, "JSONP (gviz)");
    }catch(e){ LOG.push("FAIL JSONP (gviz) → " + e.message); }
    for(var i=0;i<FALLBACK.length;i++){
      try{
        var raw2 = await loadFetchCSV(FALLBACK[i]);
        var d2 = processRows(raw2);
        if(!d2.length) throw new Error("อ่านได้ 0 แถว");
        LOG.push("OK   " + FALLBACK[i].label + " → " + d2.length + " แถว");
        return success(d2, FALLBACK[i].label);
      }catch(e2){ LOG.push("FAIL " + FALLBACK[i].label + " → " + e2.message); }
    }
    fail();
  }
  function success(d,label){
    DATA = d;
    setStatus("เชื่อมต่อผ่าน " + label, "ok");
    renderAll();
  }
  function setStatus(t,c){
    document.getElementById("srcText").textContent = t;
    document.getElementById("dot").className = "dot " + c;
  }
  function fail(){
    setStatus("เชื่อมต่อไม่สำเร็จ","bad");
    document.getElementById("count").textContent="";
    document.getElementById("out").innerHTML=
      '<div class="state err"><i class="fa-solid fa-triangle-exclamation m1-warn-icon"></i><br><br>'+
      'ดึงข้อมูลไม่สำเร็จทุกช่องทาง (กรุณาตรวจสอบว่าเปิดสิทธิ์ Google Sheet เป็น "ทุกคนที่มีลิงก์ดูได้")<div class="log">'+esc(LOG.join("\n"))+'</div></div>';
  }
  /* ===================== COMBINED DATA & RENDER ===================== */
  function getMergedData(){
    var list = DATA.map(function(x){ return Object.assign({}, x); });
    SIM_DATA.forEach(function(sim){
      var idx = list.findIndex(function(item){ return item.date === sim.date; });
      if(idx > -1){
        list[idx] = Object.assign({}, list[idx], sim, { isFuture: false, isSim: true });
      }else{
        list.push(Object.assign({}, sim, {
          no: String(list.length + 1),
          rawOrder: list.length + 100000,
          isFuture: false,
          isSim: true
        }));
      }
    });
    return list;
  }
  function renderSummary(merged){
    var dep = 0, inv = 0, oth = 0;
    merged.forEach(function(x){
      if(!x.isFuture){
        dep += (x.deposit || 0);
        inv += (x.invest || 0);
        oth += (x.other || 0);
      }
    });
    var rem = dep + inv + oth;
    if(SIM_DATA.length === 0 && SUMMARY){
      dep = SUMMARY.deposit;
      inv = SUMMARY.invest;
      oth = SUMMARY.other;
      rem = SUMMARY.remain;
    }
    var cards = [
      { label:"รวมฝากสะสม", val:fmtNum(dep), color:"#00ff9d", icon:"fa-solid fa-sack-dollar" },
      { label:"ลงทุนสะสม",  val:fmtNum(inv), color:"#38bdf8", icon:"fa-solid fa-chart-line" },
      { label:"อื่นๆ สะสม",  val:fmtNum(oth), color:"#fb7185", icon:"fa-solid fa-sliders" },
      { label:"คงเหลือสุทธิ", val:fmtNum(rem), color:"#fbbf24", icon:"fa-solid fa-wallet" }
    ];
    document.getElementById("summaryGrid").innerHTML = cards.map(function(c){
      return '<div class="scard" style="--sc:'+c.color+';--ssoft:'+soft(c.color,.12)+';--sline:'+soft(c.color,.35)+'">'+
        '<div class="sicon fx-t"><i class="'+c.icon+'"></i></div>'+
        '<div class="sinfo">'+
          '<div class="slabel fx">'+esc(c.label)+'</div>'+
          '<div class="sval fx-b">'+esc(c.val)+'</div>'+
        '</div>'+
      '</div>';
    }).join("");
  }
  function renderAll(){
    var merged = getMergedData();
    renderSummary(merged);
    var q = document.getElementById("q").value.toLowerCase().trim();
    var filtered = merged.filter(function(x){
      if(!SHOW_FUTURE && x.isFuture) return false;
      if(!q) return true;
      var hay = (x.no + " " + x.date + " " + (x.deposit||"") + " " + (x.invest||"") + " " + (x.other||"") + " " + x.note + " " + x.year).toLowerCase();
      return hay.indexOf(q) > -1;
    });
    filtered.sort(function(a, b){
      var tb = dateToTimestamp(b.date);
      var ta = dateToTimestamp(a.date);
      if(tb !== ta) return tb - ta;
      return (b.rawOrder || 0) - (a.rawOrder || 0);
    });
    renderTable(filtered, merged.filter(function(x){ return !x.isFuture; }).length, merged.length);
  }
  function renderTable(list, activeCount, totalCount){
    var out = document.getElementById("out");
    document.getElementById("count").textContent =
      "แสดงข้อมูลถึงปัจจุบัน " + list.length + " รายการ (บันทึกแล้ว " + activeCount + " / ทั้งหมด " + totalCount + " งวด)";
    clearAnims();
    if(!list.length){
      out.innerHTML = '<div class="state">ไม่พบรายการที่ตรงกับเงื่อนไข</div>';
      animateAll(document);
      return;
    }
    var order = [], bucket = {};
    list.forEach(function(x){
      if(!bucket[x.year]){ bucket[x.year] = []; order.push(x.year); }
      bucket[x.year].push(x);
    });
    order.sort(function(a, b){
      if(a === "ไม่ระบุปี") return 1;
      if(b === "ไม่ระบุปี") return -1;
      var na = Number(a), nb = Number(b);
      if(!isNaN(na) && !isNaN(nb)) return nb - na;
      return String(b).localeCompare(String(a));
    });
    out.innerHTML = order.map(function(yr){
      var cc = pick(CAT_COLORS, yr);
      var rowsInYear = bucket[yr].slice().sort(function(a, b){
        var tb = dateToTimestamp(b.date);
        var ta = dateToTimestamp(a.date);
        if(tb !== ta) return tb - ta;
        return (b.rawOrder || 0) - (a.rawOrder || 0);
      });
      var yDep = 0, yInv = 0, yOth = 0;
      rowsInYear.forEach(function(x){
        yDep += (x.deposit || 0);
        yInv += (x.invest || 0);
        yOth += (x.other || 0);
      });
      var head = '<div class="ghead" style="--gc:'+cc+';--gsoft:'+soft(cc,.10)+';--gline:'+soft(cc,.35)+'">'+
          '<div class="gicon fx-t"><i class="fa-regular fa-calendar-days"></i></div>'+
          '<div class="gname fx-b">ปี ค.ศ. '+esc(yr)+'</div>'+
          '<div class="gmeta">'+
            '<span class="gcount fx">ฝากรวม: <strong class="m1-green">'+fmtNum(yDep)+'</strong></span>'+
            '<span class="gcount fx">ลงทุน: <strong class="m1-blue">'+fmtNum(yInv)+'</strong></span>'+
            '<span class="gcount fx">'+rowsInYear.length+' งวด</span>'+
          '</div>'+
        '</div>';
      var thead = '<thead><tr>'+
          '<th><span class="fx">#</span></th>'+
          '<th><span class="fx">วันที่</span></th>'+
          '<th class="num"><span class="fx">รวมฝาก</span></th>'+
          '<th class="num"><span class="fx">ลงทุน</span></th>'+
          '<th class="num hide-sm"><span class="fx">อื่นๆ</span></th>'+
          '<th class="num"><span class="fx">คงเหลือ</span></th>'+
          '<th><span class="fx">หมายเหตุ</span></th>'+
          '<th class="c-act"><span class="fx">หลักฐาน / จัดการ</span></th>'+
        '</tr></thead>';
      var rows = rowsInYear.map(function(x){
        var parsedNote = extractLinksAndCleanNote(x.note, x.date);
        var depHtml = x.deposit != null
          ? '<span class="chip fx-t" style="--cc:#00ff9d;--cs:'+soft("#00ff9d",.10)+';--cl:'+soft("#00ff9d",.35)+'"><i class="fa-solid fa-arrow-trend-up"></i>'+fmtNum(x.deposit)+'</span>'
          : '<span class="m1-dim">-</span>';
        var invColor = x.invest < 0 ? "#38bdf8" : (x.invest > 0 ? "#4ade80" : "#8fa39c");
        var invHtml = x.invest != null && x.invest !== 0
          ? '<span class="chip fx-t" style="--cc:'+invColor+';--cs:'+soft(invColor,.10)+';--cl:'+soft(invColor,.35)+'">'+fmtNum(x.invest)+'</span>'
          : (x.invest === 0 ? '<span class="m1-dim">0</span>' : '<span class="m1-dim">-</span>');
        var othColor = x.other < 0 ? "#fb7185" : "#a78bfa";
        var othHtml = x.other != null && x.other !== 0
          ? '<span class="chip fx-t" style="--cc:'+othColor+';--cs:'+soft(othColor,.10)+';--cl:'+soft(othColor,.35)+'">'+fmtNum(x.other)+'</span>'
          : (x.other === 0 ? '<span class="m1-dim">0</span>' : '<span class="m1-dim">-</span>');
        var remCls = (x.remain || 0) > 0 ? "m1-rem-pos" : ((x.remain || 0) < 0 ? "m1-rem-neg" : "m1-rem-zero");
        var remHtml = x.remain != null
          ? '<span class="fx-b m1-rem '+remCls+'">'+fmtNum(x.remain)+'</span>'
          : '<span class="m1-dim">-</span>';
        var actHtml = "";
        if(x.isFuture){
          actHtml = '<button type="button" class="go sec fx-b quick-fill-btn" data-date="'+esc(x.date)+'">'+
            '<i class="fa-solid fa-pen-to-square"></i> กรอกข้อมูล</button>';
        } else if(x.directLink || parsedNote.links.length > 0){
          var targetHref = x.directLink || parsedNote.links[0].url;
          var btnTitle = "เปิดดูรูปภาพหลักฐาน";
          actHtml = '<a class="go fx-b" href="'+esc(targetHref)+'" target="_blank" rel="noopener" title="'+esc(btnTitle)+'">'+
            '<i class="fa-regular fa-image"></i> ดูรูปสลิป</a>';
        } else if(x.isSim){
          actHtml = '<span class="chip" style="--cc:#fbbf24;--cs:rgba(251,191,36,.12);--cl:rgba(251,191,36,.4)">บันทึกจำลอง</span>';
        } else {
          actHtml = '<span class="m1-dim075"><i class="fa-solid fa-circle-check m1-green"></i> บันทึกแล้ว</span>';
        }
        var trClass = x.isFuture ? "future-row" : (x.isSim ? "sim-row" : "");
        return '<tr class="'+trClass+'">'+
          '<td class="c-no"><span class="fx">'+esc(x.no)+'</span></td>'+
          '<td class="c-date"><span class="fx-b">'+esc(x.date)+'</span></td>'+
          '<td class="num">'+depHtml+'</td>'+
          '<td class="num">'+invHtml+'</td>'+
          '<td class="num hide-sm">'+othHtml+'</td>'+
          '<td class="num">'+remHtml+'</td>'+
          '<td class="c-note"><span class="fx">'+(parsedNote.text ? esc(parsedNote.text) : '<span class="m1-dim">-</span>')+'</span></td>'+
          '<td class="c-act">'+actHtml+'</td>'+
        '</tr>';
      }).join("");
      return '<div class="group">'+head+'<div class="table-wrap"><table>'+thead+'<tbody>'+rows+'</tbody></table></div></div>';
    }).join("");
    var qBtns = out.querySelectorAll(".quick-fill-btn");
    for(var i = 0; i < qBtns.length; i++){
      qBtns[i].addEventListener("click", function(){
        openFutureModal(this.getAttribute("data-date"));
      });
    }
    animateAll(document);
  }
  /* ===================== EXPORT CSV FUNCTION ===================== */
  function exportToCSV() {
    var merged = getMergedData();
    var csvContent = "\ufeff";
    csvContent += "ลำดับ,วันที่,รวมฝาก,ลงทุน,อื่นๆ,คงเหลือ,หมายเหตุ,ปี ค.ศ.\n";

    merged.forEach(function(x) {
      if (x.isFuture && !SHOW_FUTURE) return;

      var no = x.no || "";
      var date = x.date || "";
      var deposit = x.deposit != null ? x.deposit : "";
      var invest = x.invest != null ? x.invest : "";
      var other = x.other != null ? x.other : "";
      var remain = x.remain != null ? x.remain : "";
      var year = x.year || "";

      var note = x.note || "";
      if (note.includes(",") || note.includes("\n") || note.includes('"')) {
        note = '"' + note.replace(/"/g, '""') + '"';
      }

      var row = [no, date, deposit, invest, other, remain, note, year].join(",");
      csvContent += row + "\n";
    });

    var blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "M1M_Saving_Export.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
  /* ===================== FUTURE DATE DIALOG ===================== */
  var modal = document.getElementById("futureModal");
  var fPreset = document.getElementById("fPresetDate");
  var fDate = document.getElementById("fDate");
  var fDeposit = document.getElementById("fDeposit");
  var fInvest = document.getElementById("fInvest");
  var fOther = document.getElementById("fOther");
  var fRemainPreview = document.getElementById("fRemainPreview");
  var fNote = document.getElementById("fNote");
  var fUrl = document.getElementById("fUrl");
  function populateFuturePreset(){
    var html = '<option value="">-- เลือกงวดวันที่อนาคตจาก Sheet หรือกำหนดเอง --</option>';
    FUTURE_SLOTS.forEach(function(s){
      html += '<option value="'+esc(s.date)+'">งวดที่ '+esc(s.no)+' — '+esc(s.date)+' (ปี '+esc(s.year)+')</option>';
    });
    fPreset.innerHTML = html;
  }
  function updateRemainPreview(){
    var d = parseNum(fDeposit.value) || 0;
    var i = parseNum(fInvest.value) || 0;
    var o = parseNum(fOther.value) || 0;
    fRemainPreview.value = fmtNum(d + i + o);
  }
  function openFutureModal(presetDMY){
    if(presetDMY){
      fPreset.value = presetDMY;
      fDate.value = dmyToISO(presetDMY);
    } else if(FUTURE_SLOTS.length > 0 && !fDate.value){
      fPreset.value = FUTURE_SLOTS[0].date;
      fDate.value = dmyToISO(FUTURE_SLOTS[0].date);
    } else if(!fDate.value){
      fDate.value = new Date().toISOString().slice(0,10);
    }
    updateRemainPreview();
    modal.classList.add("show");
  }
  function closeFutureModal(){
    modal.classList.remove("show");
  }
  fPreset.addEventListener("change", function(){
    if(this.value){
      fDate.value = dmyToISO(this.value);
    }
  });
  [fDeposit, fInvest, fOther].forEach(function(inp){
    inp.addEventListener("input", updateRemainPreview);
  });
  document.getElementById("openModalBtn").addEventListener("click", function(){
    openFutureModal("");
  });
  document.getElementById("closeModalBtn").addEventListener("click", closeFutureModal);
  modal.addEventListener("click", function(e){
    if(e.target === modal) closeFutureModal();
  });
  document.getElementById("futureForm").addEventListener("submit", function(e){
    e.preventDefault();
    var dmy = isoToDMY(fDate.value);
    var dep = parseNum(fDeposit.value) || 0;
    var inv = parseNum(fInvest.value) || 0;
    var oth = parseNum(fOther.value) || 0;
    var rem = dep + inv + oth;
    var noteStr = fNote.value.trim();
    var urlStr = fUrl.value.trim();
    if(urlStr){
      noteStr = (noteStr ? noteStr + " " : "") + urlStr;
    }
    var yr = dmy.split("/").pop() || new Date().getFullYear().toString();
    var existingIdx = SIM_DATA.findIndex(function(s){ return s.date === dmy; });
    var entry = {
      date: dmy,
      deposit: dep,
      invest: inv,
      other: oth,
      remain: rem,
      note: noteStr || "บันทึกข้อมูลล่วงหน้า",
      year: yr
    };
    if(existingIdx > -1) SIM_DATA[existingIdx] = entry;
    else SIM_DATA.push(entry);
    document.getElementById("clearSimBtn").style.display = "inline-flex";
    closeFutureModal();
    renderAll();
  });
  document.getElementById("clearSimBtn").addEventListener("click", function(){
    SIM_DATA = [];
    this.style.display = "none";
    closeFutureModal();
    renderAll();
  });
  /* ===================== LOGO & EVENTS ===================== */
  (function(){
    var t = "M1MSaving", html = "", i;
    for(i = 0; i < t.length; i++){
      html += '<span class="fx-b' + (i >= 3 ? ' m1-logo-green' : '') + '">' + t[i] + '</span>';
    }
    document.getElementById("logo").innerHTML = html;
  })();
  document.getElementById("q").addEventListener("input", renderAll);
  document.getElementById("reload").addEventListener("click", load);
  document.getElementById("motion").addEventListener("click", function(){ setMotion(!MOTION); });
  document.getElementById("toggleFutureBtn").addEventListener("click", function(){
    SHOW_FUTURE = !SHOW_FUTURE;
    this.className = "btn " + (SHOW_FUTURE ? "on" : "");
    this.innerHTML = SHOW_FUTURE
      ? '<i class="fa-solid fa-eye"></i> แถวอนาคต: แสดง'
      : '<i class="fa-solid fa-eye-slash"></i> แถวอนาคต: ซ่อน';
    renderAll();
  });
  document.getElementById("exportCsvBtn").addEventListener("click", exportToCSV);
  animateAll(document);
  setMotion(true);
  load();
})();