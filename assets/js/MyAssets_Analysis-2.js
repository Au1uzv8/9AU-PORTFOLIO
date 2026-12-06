/* MyAssets_Analysis-2.js — extracted from MyAssets_Analysis.html */
(function() {
  var fmtN = function(n, d) {
    return (Number(n)||0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  };
  var el = function(id) { return document.getElementById(id); };

  const FB_CFG = {
    apiKey:            "***************************************",
    authDomain:        "au-portfolio-7d687.firebaseapp.com",
    databaseURL:       "https://au-portfolio-7d687-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId:         "au-portfolio-7d687",
    storageBucket:     "au-portfolio-7d687.firebasestorage.app",
    messagingSenderId: "806351101494",
    appId:             "1:806351101494:web:c832da2ef2baff90d18297"
  };

  try {
    if (!firebase.apps.length) firebase.initializeApp(FB_CFG);
    firebase.database().ref('realtime').on('value', function(snap) {
      var rt = snap.val() || {};
      if (el('hFx'))     el('hFx').textContent     = fmtN(rt.fxRate    || 0, 2);
      if (el('hBtc'))    el('hBtc').textContent     = '$' + fmtN(rt.btcUSD   || 0, 0);
      if (el('hGold'))   el('hGold').textContent    = '$' + fmtN(rt.goldWorld || 0, 0);
      if (el('hThGold')) el('hThGold').textContent  = '฿' + fmtN(rt.goldTH   || 0, 0);
      var badge = el('fbStatus');
      if (badge) {
        badge.textContent = 'Firebase Live';
        badge.style.display = 'inline-flex';
      }
    }, function(err) {
      console.warn('[Analysis] Firebase read error:', err.message);
    });
  } catch(e) {
    console.warn('[Analysis] Firebase init error:', e.message);
  }
})();
