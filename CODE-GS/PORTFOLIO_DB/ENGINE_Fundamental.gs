/**
 * ============================================================================
 * MyAssets Signals Backend - V3.0 (Confluence Score Edition)
 * ----------------------------------------------------------------------------
 * ไฟล์ 4/4 : Fundamental.gs
 *            -> ดึงข้อมูลพื้นฐานผ่าน GOOGLEFINANCE() ใน Sheets (ไม่ต้อง API key)
 *            -> คำนวณ MOAT Score (0-5 อัตโนมัติ)
 *            -> เขียนแท็บ FUNDAMENTALS ใน Sheet เดิม
 *            -> Payload สำหรับ Tab 2 (หุ้นพื้นฐาน) ในหน้าเว็บ
 * Trigger   : วันจันทร์ 08:00 (Asia/Bangkok) — สัปดาห์ละ 1 ครั้ง
 *
 * ไม่ต้องสมัครหรือตั้งค่า API key ใดๆ ทั้งสิ้น
 * ข้อมูลจาก Google Finance รองรับทั้ง US (SCHD, TSLA) และ TH (BKK:BDMS)
 * ============================================================================
 */

/* ============================================================================
 * CONFIG สำหรับ Fundamental
 * ============================================================================ */

var ENGINE_FUND_BUILD = '9.7.56';   /* v9.7.56 — MOAT Override + Status CLOSED */
var CONFIG_FUND = {
  FUNDAMENTALS_TAB:  'FUNDAMENTALS',
  HELPER_TAB:        '_FUND_HELPER',   // sheet ชั่วคราว ซ่อนจากผู้ใช้
  FUND_SYNC_DAY:     'MONDAY',
  FUND_SYNC_HOUR:    8,
  GF_WAIT_MS:        15000,            // รอ GOOGLEFINANCE คำนวณ (ms)
  GF_RETRY_MS:       8000,             // รอเพิ่มถ้า price ยังไม่โหลด

  // MOAT เกณฑ์
  MOAT_EPS_MIN:      0,                // EPS > 0 (มีกำไร)
  MOAT_PE_MAX:       25,               // P/E <= 25x
  MOAT_PB_MAX:       3.0,              // P/B <= 3.0x
  MOAT_BETA_MAX:     1.0,              // Beta < 1.0
  MOAT_DIV_MIN:      1                 // Dividend yield >= 1% (เปอร์เซ็นต์) v9.7.48
};

/* ============================================================================
 * หัวคอลัมน์แท็บ FUNDAMENTALS
 * ============================================================================ */

var FUND_HEADERS = [
  'Market', 'Group', 'Ticker', 'Type', 'Updated',
  'P/E', 'P/E Fwd', 'P/B', 'Beta', 'EPS', 'Div Yield %', 'Market Cap',
  'ROE', 'ROA', 'Gross Margin', 'Net Margin', 'D/E',
  'Return 1Y', 'Return 3Y', 'Return YTD', 'Cat 1Y', 'Cat 3Y', 'Category',
  'MOAT Score', 'MOAT Level', 'MOAT Passed', 'MOAT Missing',
  'Verdict', 'Signal', 'Priority',
  'MOAT Source', 'MOAT Override', 'Status'
]; // 33 columns — v9.7.56 (MOAT Source = AUTO | MANUAL · Status = ACTIVE | CLOSED)

/** ระดับ MOAT จากคะแนน — ใช้ร่วมกันทุกทาง ไม่ให้มีสูตรที่สอง */
function moatLevelOf_(score) {
  if (score === null || score === undefined || score === '') return 'N/A';
  var s = Number(score);
  if (isNaN(s)) return 'N/A';
  return s >= 4 ? 'Wide' : s >= 3 ? 'Narrow' : s >= 2 ? 'Mixed' : 'Weak';
}

/* ============================================================================
 * ฟังก์ชันหลัก
 * ============================================================================ */

function buildAndSyncFundamentalsSheet() {
  var startedAt = Date.now();
  Logger.log('เริ่มดึงข้อมูลพื้นฐาน (GoogleFinance V3.0) ...');

  var ss       = getTargetSpreadsheet_();
  var holdings = getHoldingsList_(ss);
  if (!holdings.length) throw new Error('ไม่พบรายการหุ้นในแท็บ THAI_TRADES / TRADES');

  /* v9.7.56 — รายชื่อแถว = ที่เคยถือ + WATCHLIST ที่ ACTIVE
     ไม่ลบประวัติของสถานะที่ปิดแล้ว แต่ติดธง CLOSED ให้ planner มองข้าม */
  var wlMap = readWatchlistMap_(ss);
  var universe = [], seenTk = {};
  holdings.forEach(function(h) {
    var t = String(h.ticker || '').toUpperCase().trim();
    if (!t || seenTk[t]) return;
    seenTk[t] = true;
    universe.push({
      ticker: t, market: h.market, group: h.group,
      status: (wlMap[t] || h.position === 'HOLDING') ? 'ACTIVE' : 'CLOSED'
    });
  });
  Object.keys(wlMap).forEach(function(t) {
    if (seenTk[t]) return;
    seenTk[t] = true;
    universe.push({
      ticker: t, market: t.indexOf('BKK:') === 0 ? 'TH' : 'US',
      group: String(wlMap[t].group || ''), status: 'ACTIVE'
    });
  });

  var signalMap = readSignalMap_(ss);
  var tickers   = universe.map(function(x) { return x.ticker; });
  var fundMap   = fetchAllGoogleFinance_(ss, tickers);

  /* v9.7.52 — กันข้อมูลหาย: ถ้า GoogleFinance ไม่คืนค่า ใช้ค่าเดิมในชีตต่อ ไม่เขียนทับด้วย null */
  var prevMap = {};
  try {
    (listFundamentals_().items || []).forEach(function(p) {
      if (p && p.ticker) prevMap[String(p.ticker).toUpperCase()] = p;
    });
  } catch (e) {}

  var results  = [];
  var syncTime = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm');  /* v9.7.51 ISO */

  for (var i = 0; i < universe.length; i++) {
    var item    = universe[i];
    var raw     = fundMap[item.ticker] || null;
    var prev    = prevMap[String(item.ticker).toUpperCase()] || null;
    var carried = false, keepPrevMoat = null, prevType = prev ? String(prev.type || '') : '';
    var isEtfPrev = prevType.toUpperCase() === 'ETF';
    var noFund    = !raw || (raw.pe == null && raw.pb == null &&
                               (raw.eps == null || raw.eps <= 0) && raw.divYield == null);

    /* v9.7.53 — ETF และแถวที่ดึงค่าไม่ได้: คงค่าเดิมทั้งแถว (MOAT/Type) ไม่เขียนทับ */
    if (prev && (isEtfPrev || noFund)) {
      carried = true;
      if (isEtfPrev) {
        keepPrevMoat = { score: prev.moatScore, level: prev.moatLevel,
                         passed: String(prev.moatPassed || '').split(',').map(function(x){ return x.trim(); }).filter(Boolean),
                         missing: String(prev.moatMissing || '').split(',').map(function(x){ return x.trim(); }).filter(Boolean) };
      } else if (!raw) {
        raw = { pe: prev.pe, pb: prev.pb, beta: prev.beta, eps: prev.eps,
                divYield: prev.divYield, marketCap: prev.marketCap };
      }
    }
    var sig     = signalMap[item.ticker] || { signal: '', priority: '' };
    var moat    = keepPrevMoat || calculateMoatScore_(raw);
    /* v9.7.55 — ห้ามลด MOAT ที่เคยมีให้เหลือ 0 เพราะดึงข้อมูลไม่ได้ */
    if (!moat.score && prev && Number(prev.moatScore) > 0) {
      moat = { score: Number(prev.moatScore), level: prev.moatLevel,
               passed: String(prev.moatPassed || '').split(',').map(function(x){ return x.trim(); }).filter(Boolean),
               missing: String(prev.moatMissing || '').split(',').map(function(x){ return x.trim(); }).filter(Boolean) };
      carried = true;
    }
    /* v9.7.56 — MANUAL override ชนะสูตร และคงอยู่ข้าม sync */
    var prevSource   = prev ? String(prev.moatSource || 'AUTO').toUpperCase() : 'AUTO';
    var rawOverride  = prev ? prev.moatOverride : null;
    var overrideNum  = (rawOverride === null || rawOverride === undefined || rawOverride === '')
                       ? null : Number(rawOverride);
    if (overrideNum !== null && isNaN(overrideNum)) overrideNum = null;
    var moatSource   = (prevSource === 'MANUAL') ? 'MANUAL' : 'AUTO';
    if (moatSource === 'MANUAL' && overrideNum !== null) {
      moat = { score: overrideNum, level: moatLevelOf_(overrideNum),
               passed: ['ยืนยันด้วยมือ (MANUAL)'], missing: moat.missing };
    }

    var verdict = combinedVerdict_(sig.priority, moat.score);

    results.push({
      market: item.market, group: item.group, ticker: item.ticker, type: prevType,
      updatedAt: carried ? (prev.updatedAt || syncTime) : syncTime,
      pe:        raw ? raw.pe        : null,
      pb:        raw ? raw.pb        : null,
      beta:      raw ? raw.beta      : null,
      eps:       raw ? raw.eps       : null,
      divYield:  raw ? raw.divYield  : null,
      marketCap: raw ? raw.marketCap : null,
      moatScore:   moat.score, moatLevel: moat.level,
      moatPassed:  moat.passed.join(', '),
      moatMissing: moat.missing.join(', '),
      moatSource:  moatSource,
      moatOverride: (moatSource === 'MANUAL') ? overrideNum : null,
      status:      item.status,
      signal: sig.signal, priority: sig.priority, verdict: verdict
    });

    var label = (raw ? ('MOAT ' + moat.score + '/5 (' + moat.level + ')') : 'N/A') +
                (carried ? ' [carry]' : '') + (moatSource === 'MANUAL' ? ' [manual]' : '') +
                ' [' + item.status + ']';
    Logger.log('[' + (i+1) + '/' + universe.length + '] ' + item.ticker +
               ' | ' + label + ' | ' + (sig.priority||'Normal') + ' | ' + verdict);
  }

  var n = writeFundamentalsSheet_(ss, results);
  PropertiesService.getScriptProperties().setProperty('LAST_FUND_SYNC_AT', syncTime);
  var secs = Number(((Date.now() - startedAt) / 1000).toFixed(1));
  Logger.log('อัปเดตแท็บ FUNDAMENTALS เสร็จ (' + n + ' รายการ) ใช้เวลา ' + secs + ' วินาที');
}

/** v9.7.56 — อ่าน WATCHLIST ที่ ACTIVE เป็น { TICKER: {group, moat} } ใช้ขยายรายชื่อแถว */
function readWatchlistMap_(ss) {
  var out = {};
  try {
    var sh = ss.getSheetByName('WATCHLIST');
    if (!sh || sh.getLastRow() < 2) return out;
    var rows = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
    var head = rows.shift().map(function(h) { return String(h).trim().toUpperCase(); });
    var iT = head.indexOf('TICKER'), iA = head.indexOf('ACTIVE');
    var iG = head.indexOf('GROUP'), iM = head.indexOf('MOAT');
    if (iT < 0) return out;
    rows.forEach(function(r) {
      var t = String(r[iT] || '').toUpperCase().trim();
      if (!t) return;
      if (iA > -1) {
        var a = String(r[iA] == null ? '' : r[iA]).trim().toUpperCase();
        if (a !== '' && ['FALSE', '0', 'NO', 'N'].indexOf(a) > -1) return;
      }
      out[t] = { group: iG > -1 ? String(r[iG] || '') : '',
                 moat:  iM > -1 ? (Number(r[iM]) || 0) : 0 };
    });
  } catch (e) {}
  return out;
}

/* ============================================================================
 * GOOGLEFINANCE: เขียนสูตรลง helper sheet แล้วอ่านค่ากลับ
 * Attributes: price, pe, eps, bookvalue, beta, yieldpct, marketcap
 * ============================================================================ */

var GF_ATTRS = ['price', 'pe', 'eps', 'bookvalue', 'beta', 'yieldpct', 'marketcap'];
// col index (0-based) ใน GF_ATTRS:
var GF_I = { price:0, pe:1, eps:2, bookvalue:3, beta:4, yieldpct:5, marketcap:6 };

function fetchAllGoogleFinance_(ss, tickers) {
  // เตรียม helper sheet (ซ่อน)
  var helper = ss.getSheetByName(CONFIG_FUND.HELPER_TAB);
  if (!helper) {
    helper = ss.insertSheet(CONFIG_FUND.HELPER_TAB);
  }
  // แสดง sheet ชั่วคราวระหว่างโหลด GOOGLEFINANCE
  // (hidden sheet อาจทำให้ BKK: data โหลดช้ากว่าปกติ)
  try { helper.showSheet(); } catch(e) {}
  helper.clearContents();

  // ขยาย sheet ถ้าจำเป็น
  var needRows = tickers.length;
  var needCols = GF_ATTRS.length + 1; // col A = ticker, B+ = attributes
  if (helper.getMaxRows() < needRows)
    helper.insertRowsAfter(helper.getMaxRows(), needRows - helper.getMaxRows());
  if (helper.getMaxColumns() < needCols)
    helper.insertColumnsAfter(helper.getMaxColumns(), needCols - helper.getMaxColumns());

  // เขียน tickers (col A) และ GOOGLEFINANCE formulas (col B+) ทีเดียว
  var tickerVals = tickers.map(function(t) { return [t]; });
  helper.getRange(1, 1, tickers.length, 1).setValues(tickerVals);

  var formulas = tickers.map(function(t) {
    var sym = toGFSymbol_(t);
    return GF_ATTRS.map(function(attr) {
      return '=IFERROR(GOOGLEFINANCE("' + sym + '","' + attr + '"),"")';
    });
  });
  helper.getRange(1, 2, tickers.length, GF_ATTRS.length).setFormulas(formulas);

  // flush แล้วรอให้ GOOGLEFINANCE คำนวณ
  SpreadsheetApp.flush();
  Utilities.sleep(CONFIG_FUND.GF_WAIT_MS);
  // ซ่อน helper sheet หลัง flush เพื่อไม่ให้รบกวน UI
  try { helper.hideSheet(); } catch(e) {}

  // ── อ่านและ parse values ─────────────────────────────────────────────────
  var n = function(v) {
    if (v === '' || v === null || v === undefined) return null;
    var x = Number(v);
    return isNaN(x) ? null : x;
  };

  var readAll_ = function() {
    return helper.getRange(1, 2, tickers.length, GF_ATTRS.length).getValues();
  };

  var raw = readAll_();

  // ── Retry ถ้า price ยังไม่โหลดเกินครึ่ง (timeout สำหรับ TH stocks) ────────
  var priceLoaded = raw.filter(function(r) {
    return r[GF_I.price] !== '' && r[GF_I.price] !== null;
  }).length;
  if (priceLoaded < tickers.length * 0.6) {
    Logger.log('GF: โหลดได้ ' + priceLoaded + '/' + tickers.length + ' — รอเพิ่ม ' +
               (CONFIG_FUND.GF_RETRY_MS / 1000) + ' วินาที...');
    SpreadsheetApp.flush();
    Utilities.sleep(CONFIG_FUND.GF_RETRY_MS);
    raw = readAll_();
  }

  var map = {};
  for (var i = 0; i < tickers.length; i++) {
    var row    = raw[i];
    var price  = n(row[GF_I.price]);
    var bv     = n(row[GF_I.bookvalue]);
    var yld    = n(row[GF_I.yieldpct]);

    // P/B = price / bookvalue per share
    var pb       = (price != null && bv != null && bv > 0) ? (price / bv) : null;
    // yieldpct จาก GOOGLEFINANCE เป็น % เช่น 3.5 → decimal 0.035
    var divYield = (yld != null && yld > 0) ? yld : null;

    var pe     = n(row[GF_I.pe]);
    var eps    = n(row[GF_I.eps]);
    var beta   = n(row[GF_I.beta]);
    var mktCap = n(row[GF_I.marketcap]);

    // hasData: ใช้ price > 0 เป็นเกณฑ์หลัก (ใช้ได้กับ ETF และ TH stocks)
    // ETF อาจไม่มี pe/eps/bookvalue แต่ price ต้องมีเสมอถ้า GF รู้จัก symbol
    var hasData = (price != null && price > 0);
    map[tickers[i]] = hasData ? { pe:pe, pb:pb, beta:beta, eps:eps,
                                   divYield:divYield, marketCap:mktCap } : null;

    if (!hasData) Logger.log('GF: ' + tickers[i] + ' — ไม่พบข้อมูล (price ว่าง)');
    else Logger.log('GF: ' + tickers[i] + ' — ✓ price=' + price +
                    ' | pe=' + pe + ' | beta=' + beta + ' | div=' + divYield);
  }
  var loaded = Object.keys(map).filter(function(k){ return !!map[k]; }).length;
  try {
    PropertiesService.getScriptProperties().setProperty("GF_LAST_RUN_AT",
      Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyy-MM-dd HH:mm") + " | loaded " + loaded + "/" + tickers.length);
  } catch(e) {}
  Logger.log("GF: loaded " + loaded + "/" + tickers.length);
  return map;
}

function toGFSymbol_(ticker) {
  // BKK:BDMS → "BKK:BDMS" (Google Finance ใช้ format นี้อยู่แล้ว)
  // US: SCHD, BRK.B → ไม่เปลี่ยน
  return ticker;
}

/* ============================================================================
 * MOAT Score (0–5 คะแนน, ใช้ GOOGLEFINANCE data)
 * ============================================================================ */

function calculateMoatScore_(data) {
  /* v9.7.48 — ใช้กฎเดียวกับ computeFundMoat_ (เปอร์เซ็นต์) · ไม่มีสูตรที่สอง */
  if (!data) return emptyMoat_();
  var n = function(v) { return (v === null || v === undefined || v === '') ? null : Number(v); };
  var m = computeFundMoat_(n(data.eps), n(data.pe), n(data.beta), n(data.pb), n(data.divYield));
  return { score: m.score, level: m.level, passed: m.passed, missing: m.missing };
}

function emptyMoat_() {
  // score: null = ไม่มีข้อมูลพื้นฐาน (ต่างจาก score:0 = มีข้อมูลแต่ไม่ผ่านเกณฑ์)
  return { score: null, level: 'N/A', passed: [], missing: [] };
}

/* ============================================================================
 * Combined Verdict: Technical Priority × MOAT Score
 * ============================================================================ */

function combinedVerdict_(priority, moatScore) {
  // moatScore === null = ไม่มีข้อมูลพื้นฐาน (TH stocks / ETF)
  // → ตัดสินใจจากสัญญาณเทคนิคเท่านั้น
  if (moatScore === null) {
    if (priority === 'P1') return 'Signal P1 (ไม่มีข้อมูลพื้นฐาน)';
    if (priority === 'P2') return 'Signal P2 (ไม่มีข้อมูลพื้นฐาน)';
    if (priority === 'P3') return 'Signal P3 (ไม่มีข้อมูลพื้นฐาน)';
    return 'ไม่มีข้อมูลพื้นฐาน';
  }
  var s = moatScore;
  if (priority === 'P1') {
    if (s >= 4) return 'Strong Buy';
    if (s >= 2) return 'Speculative Buy';
    return 'Weak Fundamental';
  }
  if (priority === 'P2') {
    if (s >= 4) return 'High Priority Watch';
    if (s >= 2) return 'Monitor';
    return 'Low Priority';
  }
  if (s >= 4) return 'Fundamental Only';
  if (s >= 2) return 'Hold';
  return 'Weak';
}

/* ============================================================================
 * อ่าน Signal ปัจจุบันจากแท็บ SIGNALS
 * ============================================================================ */

function readSignalMap_(ss) {
  var sheet = ss.getSheetByName(CONFIG.SIGNALS_TAB);
  if (!sheet || sheet.getLastRow() < 2) return {};
  var values  = sheet.getDataRange().getValues();
  var headers = values[0].map(function(h) { return String(h).trim(); });
  var iT = headers.indexOf('Ticker');
  var iS = headers.indexOf('Signal Status');
  var iP = headers.indexOf('Priority');
  if (iT < 0) return {};
  var map = {};
  for (var r = 1; r < values.length; r++) {
    var t = String(values[r][iT]||'').trim();
    if (!t) continue;
    map[t] = {
      signal:   String(iS >= 0 ? values[r][iS] : ''),
      priority: String(iP >= 0 ? values[r][iP] : '')
    };
  }
  return map;
}

/* ============================================================================
 * เขียนและจัดรูปแบบแท็บ FUNDAMENTALS
 * ============================================================================ */

function writeFundamentalsSheet_(ss, results) {
  var sheet = ss.getSheetByName(CONFIG_FUND.FUNDAMENTALS_TAB) ||
              ss.insertSheet(CONFIG_FUND.FUNDAMENTALS_TAB);

  var pct = function(v) { return (v!=null&&!isNaN(v)) ? Number((v*100).toFixed(2)) : ''; };
  var num = function(v,d) { return (v!=null&&!isNaN(v)) ? Number(Number(v).toFixed(d||2)) : ''; };
  var bil = function(v)   { return (v!=null&&!isNaN(v)) ? Number((v/1e9).toFixed(2))+'B' : ''; };

  var rank = { P1:1, P2:2 };
  var sorted = results.slice().sort(function(a,b) {
    var pa = rank[a.priority]||9, pb2 = rank[b.priority]||9;
    if (pa !== pb2) return pa - pb2;
    return (b.moatScore||0) - (a.moatScore||0);
  });

  var width = FUND_HEADERS.length;
  /* v9.7.50 — เรียงให้ตรง FUND_HEADERS 30 คอลัมน์ (เดิม 17 ทำให้ setValues ฟ้อง) */
  var rows  = sorted.map(function(r) {
    return [
      r.market, r.group, r.ticker, String(r.type || ''), r.updatedAt,
      num(r.pe,2), num(r.peForward,2), num(r.pb,2), num(r.beta,2), num(r.eps,2),
      num(r.divYield,2), bil(r.marketCap),
      '', '', '', '', '',
      '', '', '', '', '', '',
      r.moatScore != null ? r.moatScore : '', r.moatLevel, r.moatPassed, r.moatMissing,
      r.verdict, r.signal, r.priority,
      String(r.moatSource || 'AUTO'),                 // 30: MOAT Source
      (r.moatOverride == null ? '' : r.moatOverride), // 31: MOAT Override
      String(r.status || 'ACTIVE')                    // 32: Status
    ];
  });

  var oldF = sheet.getFilter(); if (oldF) oldF.remove();
  sheet.clear();
  if (sheet.getMaxRows() < rows.length+1)
    sheet.insertRowsAfter(sheet.getMaxRows(), rows.length+1-sheet.getMaxRows());
  if (sheet.getMaxColumns() < width)
    sheet.insertColumnsAfter(sheet.getMaxColumns(), width-sheet.getMaxColumns());

  sheet.getRange(1,1,1,width).setValues([FUND_HEADERS]);
  if (rows.length) sheet.getRange(2,1,rows.length,width).setValues(rows);
  formatFundamentalsSheet_(sheet, sorted, rows.length, width);
  return rows.length;
}

function formatFundamentalsSheet_(sheet, sorted, n, width) {
  sheet.setFrozenRows(1); sheet.setFrozenColumns(3);
  sheet.getRange(1,1,1,width)
    .setFontWeight('bold').setBackground('#1f2937')
    .setFontColor('#ffffff').setVerticalAlignment('middle');
  sheet.setRowHeight(1,36);
  if (n===0) return;

  var VERDICT_COLORS = {
    'Strong Buy':'#b7e1cd','Speculative Buy':'#fff2cc',
    'High Priority Watch':'#cfe2f3','Monitor':'#d9d2e9',
    'Fundamental Only':'#eeeeee','Hold':'#eeeeee',
    'Low Priority':'#fce5cd','Weak Fundamental':'#f4cccc','Weak':'#f4cccc',
    'Signal P1 (ไม่มีข้อมูลพื้นฐาน)':'#b7f0d9',
    'Signal P2 (ไม่มีข้อมูลพื้นฐาน)':'#bfdbfe',
    'Signal P3 (ไม่มีข้อมูลพื้นฐาน)':'#fce5cd',
    'ไม่มีข้อมูลพื้นฐาน':'#f1f5f9'
  };
  var moatCol=23, verdictCol=27;  // 0-indexed

  var bgs=[], weights=[];
  for (var i=0;i<n;i++) {
    var r=sorted[i], base=i%2?'#f8fafc':'#ffffff';
    var bgRow=[], wRow=[];
    for (var c=0;c<width;c++){bgRow.push(base);wRow.push('normal');}
    wRow[2]='bold';
    var ms=r.moatScore;
    if (ms>=4) bgRow[moatCol]='#b7e1cd';
    else if (ms===3) bgRow[moatCol]='#fff2cc';
    else if (ms!=null&&ms<=2) bgRow[moatCol]='#f4cccc';
    wRow[moatCol]='bold';
    var vc=VERDICT_COLORS[r.verdict];
    if (vc){bgRow[verdictCol]=vc;wRow[verdictCol]='bold';}
    bgs.push(bgRow); weights.push(wRow);
  }
  var dr=sheet.getRange(2,1,n,width);
  dr.setBackgrounds(bgs); dr.setFontWeights(weights); dr.setVerticalAlignment('middle');
  sheet.setColumnWidth(3,130); sheet.setColumnWidth(13,180);
  sheet.setColumnWidth(14,160); sheet.setColumnWidth(17,200);
  sheet.getRange(1,1,n+1,width).createFilter();
}

/* ============================================================================
 * Payload สำหรับหน้าเว็บ: action=fundamentals
 * ============================================================================ */

function getFundamentalsPayload_() {
  /* v3.3 (2026-12-05): เปลี่ยนมาใช้ listFundamentals_() ที่มี KEY_MAP ครบ 30 คอลัมน์
     ของเดิมแมปแค่ 17 ฟิลด์ และใช้ชื่อคอลัมน์เก่า ('Dividend Yield (%)', 'Combined Verdict')
     ทำให้ divYield/verdict เป็น null และฟิลด์ ROE/ROA/margin/D-E/Return/Type ไม่ถูกส่งออกไป */
  var base  = listFundamentals_();
  var items = (base.items || []).map(function(it) {
    var num = function(v) {
      if (v === null || v === undefined || v === '') return null;
      var x = Number(v); return isNaN(x) ? null : x;
    };
    var arr = function(v) {
      if (Array.isArray(v)) return v;
      var s = String(v || '').trim();
      if (!s) return [];
      if (s.charAt(0) === '[') { try { return JSON.parse(s); } catch (e) {} }
      return s.split(',').map(function(x) { return x.trim(); }).filter(Boolean);
    };
    return {
      market:    it.market || '',   group: it.group || '',
      ticker:    it.ticker || '',   type: String(it.type || '').toUpperCase(),
      updatedAt: it.updatedAt || '',
      /* Valuation */
      pe: num(it.pe), peForward: num(it.peForward), pb: num(it.pb),
      beta: num(it.beta), eps: num(it.eps),
      divYield: num(it.divYield),
      marketCap: (it.marketCap === null || it.marketCap === undefined) ? '' : String(it.marketCap),
      /* Profitability */
      roe: num(it.roe), roa: num(it.roa),
      grossMargin: num(it.grossMargin), netMargin: num(it.netMargin),
      /* Risk */
      deRatio: num(it.deRatio),
      /* ETF performance */
      return1y: num(it.return1y), return3y: num(it.return3y), returnYtd: num(it.returnYtd),
      cat1y: num(it.cat1y), cat3y: num(it.cat3y), category: it.category || '',
      /* MOAT + verdict */
      moatScore: num(it.moatScore), moatLevel: it.moatLevel || '',
      moatPassed: arr(it.moatPassed), moatMissing: arr(it.moatMissing),
      moatSource: String(it.moatSource || 'AUTO').toUpperCase(),
      moatOverride: num(it.moatOverride),
      status: String(it.status || 'ACTIVE').toUpperCase(),
      verdict: it.verdict || '', signal: it.signal || '', priority: it.priority || ''
    };
  });

  return {
    ok: true, version: 'V3.1-Fund', tab: CONFIG_FUND.FUNDAMENTALS_TAB,
    updatedAt: PropertiesService.getScriptProperties().getProperty('LAST_FUND_SYNC_AT') || (base.updatedAt || ''),
    count: items.length, items: items
  };
}

/* ============================================================================
 * Trigger อัตโนมัติ: วันจันทร์ 08:00
 * ============================================================================ */

function enableFundamentalTrigger() {
  disableFundamentalTrigger();
  ScriptApp.newTrigger('buildAndSyncFundamentalsSheet')
    .timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY)
    .inTimezone('Asia/Bangkok').atHour(CONFIG_FUND.FUND_SYNC_HOUR).create();
  var msg='ตั้งเวลาอัปเดตพื้นฐานอัตโนมัติเรียบร้อย\n• ทุกวันจันทร์ '+CONFIG_FUND.FUND_SYNC_HOUR+':00 น.';
  try{SpreadsheetApp.getUi().alert(msg);}catch(e){Logger.log(msg);}
}

function disableFundamentalTrigger() {
  ScriptApp.getProjectTriggers().forEach(function(t) {
    if (t.getHandlerFunction()==='buildAndSyncFundamentalsSheet') ScriptApp.deleteTrigger(t);
  });
}

/* ============================================================================
 * ทดสอบ
 * ============================================================================ */

function testGoogleFinance() {
  var ss  = getTargetSpreadsheet_();
  var map = fetchAllGoogleFinance_(ss, ['SCHD', 'BKK:BDMS', 'TSLA']);
  ['SCHD', 'BKK:BDMS', 'TSLA'].forEach(function(t) {
    var d = map[t];
    Logger.log(t + ' → ' + (d ? JSON.stringify(d) : 'N/A'));
  });
}
function listFundamentals_() {
  var sh = getTargetSpreadsheet_().getSheetByName(CONFIG_FUND.FUNDAMENTALS_TAB);
  /* v3.3: nowStr_() ไม่มีในโปรเจกต์ MyAssets_Signals — ใช้ Utilities.formatDate แทน */
  var stamp = function() {
    return Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm');
  };
  if (!sh || sh.getLastRow() < 2) return { items: [], count: 0, updatedAt: stamp() };

  var KEY_MAP = {
    'Market':'market',   'Group':'group',       'Ticker':'ticker',
    'Type':'type',       'Updated':'updatedAt',
    'P/E':'pe',          'P/E Fwd':'peForward', 'P/B':'pb',
    'Beta':'beta',       'EPS':'eps',
    'Div Yield %':'divYield',  'Market Cap':'marketCap',
    'ROE':'roe',         'ROA':'roa',
    'Gross Margin':'grossMargin',  'Net Margin':'netMargin',  'D/E':'deRatio',
    'Return 1Y':'return1y',   'Return 3Y':'return3y',
    'Return YTD':'returnYtd', 'Cat 1Y':'cat1y',
    'Cat 3Y':'cat3y',   'Category':'category',
    'MOAT Score':'moatScore', 'MOAT Level':'moatLevel',
    'MOAT Passed':'moatPassed', 'MOAT Missing':'moatMissing',
    'Verdict':'verdict', 'Signal':'signal',  'Priority':'priority',
    'MOAT Source':'moatSource', 'MOAT Override':'moatOverride', 'Status':'status'
  };

  var rows = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  var rawHead = rows.shift();

  var items = rows
    .filter(function(r) { return String(r[0]).trim() !== '' || String(r[2]).trim() !== ''; })
    .map(function(r) {
      var obj = {};
      rawHead.forEach(function(h, i) {
        var key = KEY_MAP[String(h)] || String(h);
        var val = r[i];
        if (val instanceof Date)
          val = Utilities.formatDate(val, 'Asia/Bangkok', 'yyyy-MM-dd');
        if ((h === 'MOAT Passed' || h === 'MOAT Missing') && typeof val === 'string' && val)
          try { val = JSON.parse(val); } catch(e) {}
        if (h === 'MOAT Score') val = Number(val) || 0;
        obj[key] = (val === '') ? null : val;
      });
      /* v9.7.56 — แถวเก่าที่ยังไม่มีคอลัมน์ Status ถือว่า ACTIVE */
      if (!obj.status) obj.status = 'ACTIVE';
      if (!obj.moatSource) obj.moatSource = 'AUTO';
      return obj;
    });

  return { items: items, count: items.length, updatedAt: stamp() };
}


/**
 * computeFundMoat_(eps, pe, beta, pb, divYieldPct) v3.3
 * MOAT สำหรับหุ้น (TH/US) — 5 เกณฑ์เดียวกับฝั่งหน้าเว็บ fpMoat()
 * หมายเหตุ: divYieldPct ส่งมาเป็น "เปอร์เซ็นต์" เช่น 4.82 (ไม่ใช่ 0.0482)
 * เกณฑ์: EPS>0 · P/E≤25 · Beta<1 · P/B≤3 · DivYield≥1%
 */
function computeFundMoat_(eps, pe, beta, pb, divYieldPct) {
  var passed = [], missing = [];
  var chk = function(cond, label) { (cond ? passed : missing).push(label); };

  chk(eps != null && eps > 0,                       'EPS > 0');
  chk(pe != null && pe > 0 && pe <= 25,             'P/E \u2264 25x');
  chk(beta != null && beta > 0 && beta < 1.0,       'Beta < 1.0');
  chk(pb != null && pb > 0 && pb <= 3,              'P/B \u2264 3x');
  chk(divYieldPct != null && divYieldPct >= 1,      'Div Yield \u2265 1%');

  var score = passed.length;
  var level = score >= 4 ? 'Wide'
            : score >= 3 ? 'Narrow'
            : score >= 2 ? 'Mixed'
            : 'Weak';
  return { score: score, level: level, passed: passed, missing: missing };
}

/**
 * computeETFMoat_(p) v3.2
 * คำนวณ MOAT สำหรับ ETF จาก 5 criteria (performance-based)
 * @param {Object} p — parsed ETF payload (return1y/3y, cat1y/3y)
 */
function computeETFMoat_(p) {
  var passed = [], missing = [];
  var chk = function(cond, label) { (cond ? passed : missing).push(label); };
  var n = function(x) { return (x != null && x !== '') ? Number(x) : null; };

  var r1y  = n(p.return_1y);
  var r3y  = n(p.return_3y);
  var cat1 = n(p.cat_1y);
  var cat3 = n(p.cat_3y);

  chk(r1y  != null && r1y  > 0,              '1Y Return > 0%');
  chk(r1y  != null && cat1 != null && r1y  > cat1, '1Y > Category');
  chk(r3y  != null && r3y  > 0,              '3Y Return > 0%');
  chk(r3y  != null && cat3 != null && r3y  > cat3, '3Y > Category');
  chk(r3y  != null && r3y  > 5,              '3Y Return > 5%');

  var score = passed.length;
  var level = score >= 4 ? 'Wide'
            : score >= 3 ? 'Narrow'
            : score >= 2 ? 'Mixed'
            : 'Weak';
  return { score: score, level: level, passed: passed, missing: missing };
}


/**
 * saveFundamental_(payload) v3.2
 * Upsert FUNDAMENTALS row — รองรับ 3 formats: TH / US Stock / US ETF
 * payload fields (ทุก format):
 *   ticker, market, type (ETF|''), as_of_date, market_cap
 *   Stock: pe, pe_forward, pb, beta, eps, div_yield, roe, roa, gross_margin, net_margin, de_ratio
 *   ETF:   return_1y, return_3y, return_ytd, cat_1y, cat_3y, category
 */
function saveFundamental_(payload) {
  var ticker = String(payload.ticker || '').toUpperCase().trim();
  if (!ticker) throw new Error('ticker required');

  var ss = getTargetSpreadsheet_();
  var sh = ss.getSheetByName(CONFIG_FUND.FUNDAMENTALS_TAB);
  if (!sh) {
    sh = ss.insertSheet(CONFIG_FUND.FUNDAMENTALS_TAB);
    sh.appendRow(FUND_HEADERS);
  } else if (sh.getLastRow() === 0) {
    sh.appendRow(FUND_HEADERS);
  }

  var n = function(x) {
    if (x == null || x === '') return null;
    var v = Number(x); return isNaN(v) ? null : v;
  };

  /* ── หา existing row ─────────────────────────────── */
  var existingRow = -1;
  var existingBeta = null, existingGroup = '', existingSig = '', existingPri = '';
  var existingSource = 'AUTO', existingOverride = '', existingStatus = 'ACTIVE';

  if (sh.getLastRow() > 1) {
    var allH = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    var tkIdx = allH.indexOf('Ticker');
    if (tkIdx > -1) {
      var tickers = sh.getRange(2, tkIdx + 1, sh.getLastRow() - 1, 1)
                      .getDisplayValues().flat();
      var idx = tickers.map(function(t) {
        return String(t).toUpperCase().trim();
      }).indexOf(ticker);
      if (idx > -1) {
        existingRow = idx + 2;
        var eRow = sh.getRange(existingRow, 1, 1, allH.length).getValues()[0];
        var bi  = allH.indexOf('Beta');     if (bi>-1)  existingBeta  = n(eRow[bi]);
        var si  = allH.indexOf('Signal');   if (si>-1)  existingSig   = String(eRow[si]||'');
        var pi  = allH.indexOf('Priority'); if (pi>-1)  existingPri   = String(eRow[pi]||'');
        var gi  = allH.indexOf('Group');    if (gi>-1)  existingGroup = String(eRow[gi]||'');
        var mi  = allH.indexOf('MOAT Source');   if (mi>-1) existingSource   = String(eRow[mi]||'AUTO') || 'AUTO';
        var oi  = allH.indexOf('MOAT Override'); if (oi>-1) existingOverride = eRow[oi];
        var sti = allH.indexOf('Status');        if (sti>-1) existingStatus  = String(eRow[sti]||'ACTIVE') || 'ACTIVE';
      }
    }
  }

  /* ── ดึง Signal / Priority จาก SIGNALS tab ─────── */
  var sigMap = {};
  try { sigMap = readSignalMap_(ss); } catch(e) {}
  var sigEntry = sigMap[ticker] || {};
  var finalSig = sigEntry.signal   || existingSig;
  var finalPri = sigEntry.priority || existingPri;

  /* ── คำนวณ MOAT ─────────────────────────────────── */
  var isETF = String(payload.type || '').toUpperCase() === 'ETF';
  var moat;
  if (isETF) {
    moat = computeETFMoat_(payload);
  } else {
    var beta = (payload.beta != null && payload.beta !== '') ? n(payload.beta) : existingBeta;
    moat = computeFundMoat_(n(payload.eps), n(payload.pe), beta, n(payload.pb), n(payload.div_yield));
  }

  /* ── คำนวณ Verdict ──────────────────────────────── */
  var verdict = combinedVerdict_(finalPri, moat.score);

  /* ── Build row (30 columns) ─────────────────────── */
  //  0:Market 1:Group 2:Ticker 3:Type 4:Updated
  //  5:PE 6:PEFwd 7:PB 8:Beta 9:EPS 10:DivY 11:MktCap
  // 12:ROE 13:ROA 14:GrossM 15:NetM 16:DE
  // 17:R1Y 18:R3Y 19:RYTD 20:Cat1Y 21:Cat3Y 22:Cat
  // 23:MOATScore 24:MOATLevel 25:MOATPassed 26:MOATMissing
  // 27:Verdict 28:Signal 29:Priority

  var row = [
    String(payload.market || ''),          // 0
    existingGroup,                          // 1
    ticker,                                 // 2
    isETF ? 'ETF' : '',                     // 3
    String(payload.as_of_date || ''),       // 4

    isETF ? '' : (n(payload.pe)           != null ? n(payload.pe)           : ''), // 5
    isETF ? '' : (n(payload.pe_forward)   != null ? n(payload.pe_forward)   : ''), // 6
    isETF ? '' : (n(payload.pb)           != null ? n(payload.pb)           : ''), // 7
    isETF ? '' : ((n(payload.beta) != null ? n(payload.beta) : existingBeta) || ''), // 8
    isETF ? '' : (n(payload.eps)          != null ? n(payload.eps)          : ''), // 9
    isETF ? '' : (n(payload.div_yield)    != null ? n(payload.div_yield)    : ''), // 10
    String(payload.market_cap || ''),       // 11

    isETF ? '' : (n(payload.roe)          != null ? n(payload.roe)          : ''), // 12
    isETF ? '' : (n(payload.roa)          != null ? n(payload.roa)          : ''), // 13
    isETF ? '' : (n(payload.gross_margin) != null ? n(payload.gross_margin) : ''), // 14
    isETF ? '' : (n(payload.net_margin)   != null ? n(payload.net_margin)   : ''), // 15
    isETF ? '' : (n(payload.de_ratio)     != null ? n(payload.de_ratio)     : ''), // 16

    isETF ? (n(payload.return_1y)  != null ? n(payload.return_1y)  : '') : '', // 17
    isETF ? (n(payload.return_3y)  != null ? n(payload.return_3y)  : '') : '', // 18
    isETF ? (n(payload.return_ytd) != null ? n(payload.return_ytd) : '') : '', // 19
    isETF ? (n(payload.cat_1y)     != null ? n(payload.cat_1y)     : '') : '', // 20
    isETF ? (n(payload.cat_3y)     != null ? n(payload.cat_3y)     : '') : '', // 21
    isETF ? String(payload.category || '') : '',                                 // 22

    moat.score,                             // 23
    moat.level,                             // 24
    moat.passed.join(', '),                 // 25
    moat.missing.join(', '),                // 26
    verdict,                                // 27
    finalSig,                               // 28
    finalPri,                               // 29
    existingSource,                         // 30 MOAT Source
    existingOverride,                       // 31 MOAT Override
    existingStatus                          // 32 Status
  ];

  if (existingRow > -1) {
    sh.getRange(existingRow, 1, 1, row.length).setValues([row]);
  } else {
    sh.appendRow(row);
  }

  PropertiesService.getScriptProperties().setProperty(
    'LAST_FUND_SYNC_AT',
    Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm')
  );

  return {
    ok: true, ticker: ticker, type: isETF ? 'ETF' : 'Stock',
    moatScore: moat.score, moatLevel: moat.level,
    moatPassed: moat.passed, moatMissing: moat.missing,
    verdict: verdict, isNew: existingRow === -1
  };
}



/**
 * setFundamentalMoat_(payload) v9.7.56
 * ตั้ง MOAT แบบยืนยันด้วยมือ (MANUAL) ให้ 1 หรือหลายตัว
 * payload: { items:[{ticker, moat, status?, group?, type?}], source?:'MANUAL'|'AUTO' }
 * - มีแถวอยู่แล้ว → เขียนเฉพาะคอลัมน์ MOAT/สถานะ ไม่แตะราคาและค่าพื้นฐาน
 * - ไม่มีแถว → สร้างแถวใหม่ 33 คอลัมน์ สถานะ ACTIVE
 */
function setFundamentalMoat_(payload) {
  var p = payload || {};
  var items = Array.isArray(p.items) ? p.items : (p.ticker ? [p] : []);
  if (!items.length) throw new Error('ต้องระบุ items');

  var ss = getTargetSpreadsheet_();
  var sh = ss.getSheetByName(CONFIG_FUND.FUNDAMENTALS_TAB);
  if (!sh) { sh = ss.insertSheet(CONFIG_FUND.FUNDAMENTALS_TAB); }
  var width = FUND_HEADERS.length;
  sh.getRange(1, 1, 1, width).setValues([FUND_HEADERS]);   /* ขยายหัวให้ครบ 33 คอลัมน์ */

  var num = function(x) {
    if (x === null || x === undefined || x === '') return null;
    var v = Number(x); return isNaN(v) ? null : v;
  };
  var head = sh.getRange(1, 1, 1, width).getValues()[0].map(function(h) { return String(h).trim(); });
  var col = function(name) { return head.indexOf(name); };
  var cT = col('Ticker'), cMkt = col('Market'), cGrp = col('Group'), cType = col('Type');
  var cScore = col('MOAT Score'), cLevel = col('MOAT Level');
  var cPass = col('MOAT Passed'), cMiss = col('MOAT Missing');
  var cSrc = col('MOAT Source'), cOvr = col('MOAT Override'), cStat = col('Status');
  var cVer = col('Verdict');
  if (cT < 0 || cScore < 0) throw new Error('หัวคอลัมน์ FUNDAMENTALS ไม่ครบ');

  var idx = {};
  if (sh.getLastRow() > 1) {
    var body = sh.getRange(2, 1, sh.getLastRow() - 1, width).getValues();
    body.forEach(function(r, i) {
      var t = String(r[cT] || '').toUpperCase().trim();
      if (t) idx[t] = i + 2;
    });
  }

  var source = (String(p.source || 'MANUAL').toUpperCase() === 'AUTO') ? 'AUTO' : 'MANUAL';
  var done = [], skipped = [], created = 0;

  items.forEach(function(it) {
    var t = String(it.ticker || '').toUpperCase().trim();
    if (!t) return;
    var m = num(it.moat);
    if (m === null || m < 0 || m > 5) { skipped.push({ ticker: t, reason: 'moat ต้องอยู่ระหว่าง 0-5' }); return; }
    var status  = (String(it.status || 'ACTIVE').toUpperCase() === 'CLOSED') ? 'CLOSED' : 'ACTIVE';
    var level   = moatLevelOf_(m);
    var verdict = (source === 'MANUAL' && m >= 4) ? 'Fundamental Only' : '';

    if (idx[t]) {
      var rowNo = idx[t];
      sh.getRange(rowNo, cScore + 1).setValue(m);
      if (cLevel > -1) sh.getRange(rowNo, cLevel + 1).setValue(level);
      if (cPass  > -1) sh.getRange(rowNo, cPass  + 1).setValue('ยืนยันด้วยมือ (MANUAL)');
      if (cSrc   > -1) sh.getRange(rowNo, cSrc   + 1).setValue(source);
      if (cOvr   > -1) sh.getRange(rowNo, cOvr   + 1).setValue(source === 'MANUAL' ? m : '');
      if (cStat  > -1) sh.getRange(rowNo, cStat  + 1).setValue(status);
      if (cVer   > -1 && verdict) sh.getRange(rowNo, cVer + 1).setValue(verdict);
      done.push({ ticker: t, moat: m, level: level, status: status, mode: 'updated' });
    } else {
      var r = [];
      for (var k = 0; k < width; k++) r.push('');
      r[cT] = t;
      if (cMkt  > -1) r[cMkt]  = (t.indexOf('BKK:') === 0) ? 'TH' : 'US';
      if (cGrp  > -1) r[cGrp]  = String(it.group || '');
      if (cType > -1) r[cType] = String(it.type || '');
      r[cScore] = m;
      if (cLevel > -1) r[cLevel] = level;
      if (cPass  > -1) r[cPass]  = 'ยืนยันด้วยมือ (MANUAL)';
      if (cMiss  > -1) r[cMiss]  = '';
      if (cSrc   > -1) r[cSrc]   = source;
      if (cOvr   > -1) r[cOvr]   = source === 'MANUAL' ? m : '';
      if (cStat  > -1) r[cStat]  = status;
      if (cVer   > -1 && verdict) r[cVer] = verdict;
      sh.appendRow(r);
      created++;
      done.push({ ticker: t, moat: m, level: level, status: status, mode: 'created' });
    }
  });

  PropertiesService.getScriptProperties().setProperty(
    'LAST_FUND_MOAT_SET_AT',
    Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyy-MM-dd HH:mm')
  );
  return { ok: true, source: source, written: done.length, created: created,
           items: done, skipped: skipped };
}

/**
 * sendFanTong_(payload)
 * ส่ง Telegram — ฟันธง (พื้นฐาน + เทคนิค)
 * payload: {ticker, market, moatScore, moatLevel, moatPassed[],
 *           signal, priority, entry, sl, tp, note}
 * อ่าน TELEGRAM_TOKEN + TELEGRAM_CHAT_ID จาก Script Properties
 * v3.1
 */
function sendFanTong_(p) {
  var props  = PropertiesService.getScriptProperties();
  var token  = props.getProperty('TELEGRAM_TOKEN');
  var chatId = props.getProperty('TELEGRAM_CHAT_ID');
  if (!token || !chatId) return { ok: false, error: 'Telegram ยังไม่ได้ตั้งค่า' };

  var moatBar = '';
  for (var i = 1; i <= 5; i++) moatBar += (i <= (p.moatScore || 0)) ? '\u2588' : '\u2591';

  var passed = Array.isArray(p.moatPassed) ? p.moatPassed.join(', ') : '';

  var text =
    '\uD83C\uDFAF *\u0E1F\u0E31\u0E19\u0E18\u0E07 \u2014 ' + (p.ticker || '') + '*\n' +
    (p.market ? '_' + p.market + '_\n' : '') +
    '\n\uD83D\uDCCA *MOAT* ' + (p.moatScore || 0) + '/5 `' + moatBar + '` ' + (p.moatLevel || '') + '\n' +
    (passed ? '\u2714\uFE0F ' + passed + '\n' : '') +
    '\n\uD83D\uDCC8 *\u0E40\u0E17\u0E04\u0E19\u0E34\u0E04* ' + (p.signal || '\u2014') +
    (p.priority ? '  [' + p.priority + ']' : '') + '\n' +
    (p.entry
      ? 'Entry: `' + p.entry + '`  SL: `' + (p.sl || '\u2014') + '`  TP: `' + (p.tp || '\u2014') + '`\n'
      : '') +
    (p.note ? '\n_' + p.note + '_\n' : '') +
    '\n\uD83D\uDD50 ' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/yyyy HH:mm');

  UrlFetchApp.fetch(
    'https://api.telegram.org/bot' + token + '/sendMessage',
    {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ chat_id: chatId, text: text, parse_mode: 'Markdown' }),
      muteHttpExceptions: true
    }
  );
  return { ok: true };
}