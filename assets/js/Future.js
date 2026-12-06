/* Future.js — extracted from Future.html */
/* ===================== CONFIG ===================== */
var SHEET_ID = "1tGZPXG5rMq8G-uSLDEZsG65ZMw2Lh4YKHIg1-kCJo1k";
var TAB      = "Index";
var PUB_ID   = "2PACX-1vR6YB8U8_fOZ1rkiWcs9iaveXbBeV2S0avtgVvonlA7iBht3141pHY0XwhF5_zIrAU7PkQqIDQM5mBc";
var DATA = [], LOG = [], ANIMS = [], MOTION = true;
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
  var i;
  for(i = 0; i < ANIMS.length; i++){ try{ ANIMS[i].cancel(); }catch(e){} }
  ANIMS = [];
}
function setMotion(on){
  MOTION = on;
  var i;
  for(i = 0; i < ANIMS.length; i++){
    try{ on ? ANIMS[i].play() : ANIMS[i].pause(); }catch(e){}
  }
  var b = document.getElementById("motion");
  b.className = "btn " + (on ? "on" : "off");
  b.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> แอนิเมชัน: ' + (on ? "เปิด" : "ปิด");
  try{ localStorage.setItem("fx9au", on ? "1" : "0"); }catch(e){}
}
/* ===================== COLOR SYSTEM ===================== */
var CAT_COLORS  = ["#00ff9d","#38bdf8","#a78bfa","#22d3ee","#4ade80","#818cf8","#2dd4bf","#60a5fa"];
var TOOL_COLORS = ["#ff00aa","#fb923c","#fbbf24","#f87171","#f472b6","#facc15","#fda4af","#ff7a45"];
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
function fixDate(v){
  var m=/^Date\((\d+),(\d+),(\d+)/.exec(String(v));
  if(!m) return String(v==null?"":v).trim();
  return Number(m[3])+"/"+(Number(m[2])+1)+"/"+m[1];
}
function iconOf(tool){
  var t=String(tool).toLowerCase();
  if(t.indexOf("github page")>-1) return "fa-brands fa-github";
  if(t.indexOf("github")>-1)      return "fa-brands fa-square-github";
  if(t.indexOf("firebase")>-1)    return "fa-solid fa-fire";
  if(t.indexOf("looker")>-1)      return "fa-solid fa-chart-pie";
  if(t.indexOf("sheet")>-1)       return "fa-solid fa-table-cells";
  if(t.indexOf("script")>-1)      return "fa-solid fa-code";
  return "fa-solid fa-window-maximize";
}
function catIcon(cat){
  var c=String(cat);
  if(c.indexOf("ส่วนตัว")>-1) return "fa-solid fa-user";
  if(c.indexOf("พ่อ")>-1)     return "fa-solid fa-user-tie";
  if(c.indexOf("แม่")>-1)     return "fa-solid fa-user-nurse";
  return "fa-solid fa-folder";
}
function isHeader(r){
  return /หมวดหมู่|category/i.test(r[0]||"") || /description/i.test(r[2]||"");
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
function toData(rows){
  return rows.filter(function(r){ return !isHeader(r); })
    .map(function(r){
      return {
        cat:  String(r[0]==null?"":r[0]).trim() || "อื่นๆ",
        tool: String(r[1]==null?"":r[1]).trim(),
        desc: String(r[2]==null?"":r[2]).trim(),
        name: String(r[3]==null?"":r[3]).trim(),
        url:  String(r[4]==null?"":r[4]).trim(),
        date: fixDate(r[5])
      };
    })
    .filter(function(x){ return x.name && /^https?:\/\//i.test(x.url); })
    .map(function(x,i){ x.no=String(i+1); while(x.no.length<2) x.no="0"+x.no; return x; });
}
/* ===================== LOADERS ===================== */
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
        resolve((json.table.rows||[]).map(function(r){
          return (r.c||[]).map(function(c){
            if(!c) return "";
            if(c.f!=null&&c.f!=="") return c.f;
            return fixDate(c.v);
          });
        }));
      }catch(e){ reject(e); }
    };
    s.src="https://docs.google.com/spreadsheets/d/"+SHEET_ID+
          "/gviz/tq?tqx=out:json;responseHandler:"+cb+
          "&headers=1&sheet="+encodeURIComponent(TAB)+"&_="+Date.now();
    s.onerror=function(){ if(done) return; done=true; cleanup(); reject(new Error("โหลด script ไม่สำเร็จ")); };
    document.head.appendChild(s);
  });
}
var FALLBACK=[
  { label:"Published CSV", url:"https://docs.google.com/spreadsheets/d/e/"+PUB_ID+"/pub?gid=0&single=true&output=csv" },
  { label:"gviz CSV", url:"https://docs.google.com/spreadsheets/d/"+SHEET_ID+"/gviz/tq?tqx=out:csv&sheet="+encodeURIComponent(TAB) }
];
async function loadFetchCSV(src){
  var res=await fetch(src.url+"&_="+Date.now());
  if(!res.ok) throw new Error("HTTP "+res.status);
  var t=await res.text();
  if(/<html|accounts\.google\.com/i.test(t.slice(0,400))) throw new Error("ถูก redirect ไปหน้า login");
  return parseCSV(t);
}
async function load(){
  LOG=[];
  setStatus("กำลังเชื่อมต่อ...","");
  document.getElementById("out").innerHTML=
    '<div class="state"><div class="spin"></div>กำลังดึงข้อมูลจาก Google Sheet...</div>';
  try{
    var d1=toData(await loadJSONP());
    if(!d1.length) throw new Error("อ่านได้ 0 แถว");
    LOG.push("OK   JSONP (gviz) → "+d1.length+" แถว");
    return success(d1,"JSONP (gviz)");
  }catch(e){ LOG.push("FAIL JSONP (gviz) → "+e.message); }
  for(var i=0;i<FALLBACK.length;i++){
    try{
      var d2=toData(await loadFetchCSV(FALLBACK[i]));
      if(!d2.length) throw new Error("อ่านได้ 0 แถว");
      LOG.push("OK   "+FALLBACK[i].label+" → "+d2.length+" แถว");
      return success(d2,FALLBACK[i].label);
    }catch(e2){ LOG.push("FAIL "+FALLBACK[i].label+" → "+e2.message); }
  }
  fail();
}
function success(d,label){ DATA=d; setStatus("เชื่อมต่อผ่าน "+label,"ok"); render(DATA); }
function setStatus(t,c){
  document.getElementById("srcText").textContent=t;
  document.getElementById("dot").className="dot "+c;
}
function fail(){
  setStatus("เชื่อมต่อไม่สำเร็จ","bad");
  document.getElementById("count").textContent="";
  document.getElementById("out").innerHTML=
    '<div class="state err"><i class="fa-solid fa-triangle-exclamation" style="font-size:1.8rem"></i><br><br>'+
    'ดึงข้อมูลไม่สำเร็จทุกช่องทาง<div class="log">'+esc(LOG.join("\n"))+'</div></div>';
}
/* ===================== RENDER ===================== */
function render(list){
  var out=document.getElementById("out");
  document.getElementById("count").textContent="แสดง "+list.length+" / "+DATA.length+" รายการ";
  clearAnims();
  if(!list.length){ out.innerHTML='<div class="state">ไม่พบรายการที่ตรงกับคำค้นหา</div>'; return; }
  var order=[], bucket={};
  list.forEach(function(x){
    if(!bucket[x.cat]){ bucket[x.cat]=[]; order.push(x.cat); }
    bucket[x.cat].push(x);
  });
  out.innerHTML=order.map(function(cat){
    var cc=pick(CAT_COLORS,cat);
    var head='<div class="ghead" style="--gc:'+cc+';--gsoft:'+soft(cc,.10)+';--gline:'+soft(cc,.35)+'">'+
        '<div class="gicon fx-t"><i class="'+catIcon(cat)+'"></i></div>'+
        '<div class="gname fx-b">'+esc(cat)+'</div>'+
        '<div class="gcount fx">'+bucket[cat].length+' รายการ</div>'+
      '</div>';
    var thead='<thead><tr>'+
        '<th><span class="fx">#</span></th>'+
        '<th><span class="fx">ชื่อเรียก / โปรเจกต์</span></th>'+
        '<th class="hide-sm"><span class="fx">เครื่องมือ</span></th>'+
        '<th class="hide-sm"><span class="fx">วันที่สร้าง</span></th>'+
        '<th class="c-act"><span class="fx">ลิงก์</span></th>'+
      '</tr></thead>';
    var rows=bucket[cat].map(function(x){
      var tc=pick(TOOL_COLORS,x.tool||"other");
      return '<tr>'+
        '<td class="c-no"><span class="fx">'+x.no+'</span></td>'+
        '<td><span class="c-name fx-b">'+esc(x.name)+'</span>'+
          (x.desc?'<span class="c-desc fx">'+esc(x.desc)+'</span>':'')+'</td>'+
        '<td class="hide-sm">'+
          (x.tool?'<span class="chip fx-t" style="--cc:'+tc+';--cs:'+soft(tc,.10)+';--cl:'+soft(tc,.35)+'">'+
            '<i class="'+iconOf(x.tool)+'"></i>'+esc(x.tool)+'</span>':'')+'</td>'+
        '<td class="hide-sm"><span class="c-date fx">'+esc(x.date)+'</span></td>'+
        '<td class="c-act"><a class="go fx-b" href="'+esc(x.url)+'" target="_blank" rel="noopener">'+
          'เปิดเว็บไซต์ <i class="fa-solid fa-arrow-up-right-from-square"></i></a></td>'+
      '</tr>';
    }).join("");
    return '<div class="group">'+head+'<table>'+thead+'<tbody>'+rows+'</tbody></table></div>';
  }).join("");
  animateAll(out);
}
/* โลโก้ แยกทีละตัวอักษร */
(function(){
  var t="9AUPortfolio", html="", i;
  for(i=0;i<t.length;i++){
    html+='<span class="fx-b"'+(i>=3?' style="color:#00ff9d"':'')+'>'+t[i]+'</span>';
  }
  document.getElementById("logo").innerHTML=html;
})();
/* ===================== EVENTS ===================== */
document.getElementById("q").addEventListener("input",function(){
  var q=this.value.toLowerCase().trim();
  render(!q?DATA:DATA.filter(function(x){
    return (x.name+x.desc+x.tool+x.cat+x.date).toLowerCase().indexOf(q)>-1;
  }));
});
document.getElementById("reload").addEventListener("click",load);
document.getElementById("motion").addEventListener("click",function(){ setMotion(!MOTION); });
try{ MOTION = (localStorage.getItem("fx9au") !== "0"); }catch(e){ MOTION = true; }
animateAll(document);
setMotion(MOTION);
load();
