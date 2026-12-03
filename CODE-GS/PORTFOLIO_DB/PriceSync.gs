/**
 * ============================================================================
 *  PriceSync.gs — ดึงราคาตลาดจริงเขียนลงชีต REALTIME (แทนสูตรที่ค้าง)
 * ============================================================================
 *  ที่มา: ราคาในชีต REALTIME ไม่รีเฟรช (TSLA 345.82 ขณะตลาด 424.59)
 *        ทำให้หน้า Dashboard / ไทย / US แสดงมูลค่าต่ำกว่าจริง 5–27%
 *
 *  แหล่งราคา: Yahoo Finance chart API (ทดสอบแล้ว 20/20 ตัว ใช้ได้ทั้ง US + TH)
 *    US : TSLA, BRK.B -> BRK-B
 *    TH : BKK:BDMS -> BDMS.BK
 *    FX : THB=X
 *
 *  วิธีติดตั้ง
 *   1) วางไฟล์นี้ในโปรเจกต์ Apps Script ของ PORTFOLIO_DB
 *   2) เพิ่ม 1 บรรทัดใน pushToFirebase_() ของ Code.gs (ดูข้อ "HOOK" ท้ายไฟล์)
 *   3) รัน refreshRealtimePrices_() หนึ่งครั้งใน editor → ดู Execution log
 *   4) ตรวจว่า REALTIME!M / S และ I1 มีค่าใหม่ แล้วรอ cron รอบถัดไป
 *
 *  หมายเหตุ: การเขียนทับจะแทนที่สูตร GOOGLEFINANCE เดิมในคอลัมน์ราคา
 *           (ตั้งใจ — ให้สคริปต์เป็นเจ้าของราคาแต่เพียงผู้เดียว)
 * ============================================================================
 */

var YF_UA        = { 'User-Agent': 'Mozilla/5.0' };
var YF_SLEEP_MS  = 150;
var YF_MAX_RETRY = 1;

/* ─────────────────────────── symbol mapping ─────────────────────────── */

function yahooSymbol_(ticker, market) {
  var t = String(ticker || '').trim().toUpperCase();
  if (!t) return '';
  if (market === 'TH') {
    t = t.replace(/^BKK:/, '').replace(/^SET:/, '').replace(/\.BK$/, '');
    return t + '.BK';
  }
  // US: dotted class shares -> dash (BRK.B -> BRK-B)
  return t.replace(/^BKK:/, '').replace(/\./g, '-');
}

function yhNum_(v) {
  var n = Number(v);
  return (isFinite(n) && n > 0) ? n : null;
}

/* ─────────────────────────── Yahoo quote ─────────────────────────── */

/**
 * @param {string} ticker  ticker ตามที่เก็บในชีต (US: TSLA / BRK.B , TH: BKK:BDMS)
 * @param {string} market  'US' | 'TH' | 'FX'
 * @return {{symbol:string, price:number, low52:(number|null), high52:(number|null), closes:number[]}|null}
 */
function yahooQuote_(ticker, market) {
  var sym = (market === 'FX') ? String(ticker) : yahooSymbol_(ticker, market);
  if (!sym) return null;

  var url = 'https://query1.finance.yahoo.com/v8/finance/chart/' +
            encodeURIComponent(sym) + '?interval=1d&range=1y';

  for (var attempt = 0; attempt <= YF_MAX_RETRY; attempt++) {
    try {
      var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, headers: YF_UA });
      var code = res.getResponseCode();

      if (code === 200) {
        var j = JSON.parse(res.getContentText());
        var r = j && j.chart && j.chart.result && j.chart.result[0];
        if (!r || !r.meta) return null;
        var m = r.meta;

        var closes = [];
        try {
          var q = r.indicators && r.indicators.quote && r.indicators.quote[0];
          if (q && q.close) {
            for (var i = 0; i < q.close.length; i++) {
              var c = Number(q.close[i]);
              if (isFinite(c) && c > 0) closes.push(c);
            }
          }
        } catch (e0) { closes = []; }

        return {
          symbol: sym,
          price:  yhNum_(m.regularMarketPrice),
          low52:  yhNum_(m.fiftyTwoWeekLow),
          high52: yhNum_(m.fiftyTwoWeekHigh),
          closes: closes
        };
      }

      if (code === 429 || code >= 500) {
        Utilities.sleep(800 * (attempt + 1));
        continue;
      }
      return null;
    } catch (e) {
      Utilities.sleep(400 * (attempt + 1));
    }
  }
  return null;
}

/* ─────────────────────────── main sync ─────────────────────────── */

/**
 * ดึงราคา US (K2:O20) + TH (Q2:U20) + FX (I1) เขียนลงชีต REALTIME
 * @return {{ok:boolean, us:number, th:number, failed:string[], fx:(number|null)}}
 */
function refreshRealtimePrices_() {
  var sh = ss_().getSheetByName(RT.SHEET);
  if (!sh) return { ok: false, us: 0, th: 0, failed: ['no REALTIME sheet'], fx: null };

  var N = 19;                                    // แถว 2..20
  var usVals = sh.getRange(2, 11, N, 5).getValues();   // K..O  (GROUP,TICKER,PRICE,LOW52,HIGH52)
  var thVals = sh.getRange(2, 17, N, 5).getValues();   // Q..U

  var usOk = 0, thOk = 0, failed = [];

  // ---- US ----
  for (var i = 0; i < usVals.length; i++) {
    var usT = String(usVals[i][1] || '').trim().toUpperCase();
    if (!usT) continue;
    var qu = yahooQuote_(usT, 'US');
    if (qu && qu.price) {
      usVals[i][2] = qu.price;                        // PRICE
      if (qu.low52)  usVals[i][3] = qu.low52;         // LOW52
      if (qu.high52) usVals[i][4] = qu.high52;        // HIGH52
      usOk++;
    } else {
      failed.push('US:' + usT);
    }
    Utilities.sleep(YF_SLEEP_MS);
  }

  // ---- TH ----
  for (var k = 0; k < thVals.length; k++) {
    var thT = String(thVals[k][1] || '').trim().toUpperCase();
    if (!thT) continue;
    var qt = yahooQuote_(thT, 'TH');
    if (qt && qt.price) {
      thVals[k][2] = qt.price;
      if (qt.low52)  thVals[k][3] = qt.low52;
      if (qt.high52) thVals[k][4] = qt.high52;
      thOk++;
    } else {
      failed.push('TH:' + thT);
    }
    Utilities.sleep(YF_SLEEP_MS);
  }

  sh.getRange(2, 11, N, 5).setValues(usVals);
  sh.getRange(2, 17, N, 5).setValues(thVals);

  // ---- FX (I1) ----
  var fx = null;
  var qf = yahooQuote_('THB=X', 'FX');
  if (qf && qf.price) {
    fx = Math.round(qf.price * 10000) / 10000;
    sh.getRange('I1').setValue(fx);
  }

  SpreadsheetApp.flush();

  var msg = '[refreshRealtimePrices_] US=' + usOk + ' TH=' + thOk + ' FX=' + fx +
            (failed.length ? ' failed=' + failed.join(',') : '');
  Logger.log(msg);

  return { ok: failed.length === 0, us: usOk, th: thOk, failed: failed, fx: fx };
}

/* ─────────────────────────── ทดสอบ / ตรวจสอบ ─────────────────────────── */

/** รันใน editor: โชว์ค่าในชีต ก่อน/หลัง ดึงใหม่ */
function testRefreshPrices_() {
  var sh = ss_().getSheetByName(RT.SHEET);
  if (!sh) { Logger.log('ไม่พบชีต REALTIME'); return; }

  var before = {
    fx:  sh.getRange('I1').getValue(),
    us:  sh.getRange(2, 12, 19, 2).getValues(),   // L..M
    th:  sh.getRange(2, 18, 19, 2).getValues()    // R..S
  };

  var res = refreshRealtimePrices_();

  var after = {
    fx:  sh.getRange('I1').getValue(),
    us:  sh.getRange(2, 12, 19, 2).getValues(),
    th:  sh.getRange(2, 18, 19, 2).getValues()
  };

  Logger.log('--- FX: %s -> %s', before.fx, after.fx);
  Logger.log('--- US (ticker: ก่อน -> หลัง) ---');
  for (var i = 0; i < before.us.length; i++) {
    if (!String(before.us[i][0] || '').trim()) continue;
    Logger.log('   %s : %s -> %s', before.us[i][0], before.us[i][1], after.us[i][1]);
  }
  Logger.log('--- TH (ticker: ก่อน -> หลัง) ---');
  for (var k = 0; k < before.th.length; k++) {
    if (!String(before.th[k][0] || '').trim()) continue;
    Logger.log('   %s : %s -> %s', before.th[k][0], before.th[k][1], after.th[k][1]);
  }

  Logger.log(JSON.stringify(res));
  return res;
}

/** ตรวจว่ามี trigger ของ pushToFirebase_ อยู่หรือยัง (cron 5 นาที) */
function checkPriceTriggers_() {
  var list = ScriptApp.getProjectTriggers().map(function (t) {
    return t.getHandlerFunction() + ' / ' + t.getEventType();
  });
  Logger.log('Triggers: ' + (list.length ? list.join(', ') : 'ไม่มีเลย'));
  return list;
}

/**
 * ═══════════════ HOOK — เพิ่มใน Code.gs ═══════════════
 *
 *  ในฟังก์ชัน pushToFirebase_() ใส่ 1 บรรทัดนี้ที่บรรทัดแรกของฟังก์ชัน
 *  (ก่อน  const rt = readRealtime_();)
 *
 *      try { refreshRealtimePrices_(); } catch (e) { Logger.log('[priceRefresh] ' + e.message); }
 *
 *  ผล: cron 5 นาทีเดิมจะดึงราคาใหม่ → เขียนชีต → push Firebase ในรอบเดียว
 * ══════════════════════════════════════════════════════
 */
