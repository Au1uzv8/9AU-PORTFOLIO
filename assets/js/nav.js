/* nav.js — แหล่งเดียวของแถบนำทาง MyAssets
   วาง <div id="siteNav" class="nav-bar"></div> แล้วโหลดสคริปต์นี้ต่อท้าย
   หน้าทีฝังใน iframe (IPO / HolyShit / EA) จะไม่แสดงแถบนี้ */
(function () {
  var ITEMS = [
    { href: 'MyAssets.html', label: 'Dashboard' },
    { href: 'MyAssets_Analysis.html', label: 'วิเคราะห์', tone: 'tone-analysis' },
    { href: 'MyAssets_Cashflow.html', label: 'สภาพคล่อง' },
    { href: 'MyAssets_Thai.html', label: 'หุ้นไทย' },
    { href: 'MyAssets_US.html', label: 'หุ้นสหรัฐ' },
    { href: 'MyAssets_Forex.html', label: 'ตลาดค่าเงิน' },
    { href: 'MyAssets_README.html', label: 'คู่มือใช้งาน', tone: 'tone-readme' }
  ];

  var host = document.getElementById('siteNav');
  if (!host || window.self !== window.top) return;

  var page = (location.pathname.split('/').pop() || 'MyAssets.html').toLowerCase();
  var html = '';
  for (var i = 0; i < ITEMS.length; i++) {
    var it = ITEMS[i];
    var active = it.href.toLowerCase() === page;
    html += '<a href="' + it.href + '" class="nav-tab' +
      (it.tone ? ' ' + it.tone : '') + (active ? ' active' : '') + '"' +
      (active ? ' aria-current="page"' : '') + '>' + it.label + '</a>';
  }
  host.innerHTML = html;
})();
