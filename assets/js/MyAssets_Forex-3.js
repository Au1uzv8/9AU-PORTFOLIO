/* MyAssets_Forex-3.js — extracted from MyAssets_Forex.html */
function switchForexTab(id, btn) {
  document.querySelectorAll('.tab-panel').forEach(function(panel) {
    panel.classList.remove('active');
  });
  document.querySelectorAll('.page-tab').forEach(function(tab) {
    tab.classList.remove('active');
  });

  var panel = document.getElementById('tab-' + id);
  if (panel) panel.classList.add('active');
  if (btn) btn.classList.add('active');

  if (id === 'ea') {
    var frame = document.getElementById('ea-frame');
    if (frame && !frame.src) frame.src = 'MyAssets_EA.html';
  }
}
