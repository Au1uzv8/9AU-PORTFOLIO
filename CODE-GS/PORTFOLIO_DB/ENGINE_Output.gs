/**
 * ============================================================================
 * MyAssets Signals Backend - V3.0 (Confluence Score Edition)
 * ----------------------------------------------------------------------------
 * ไฟล์ 3/3 : Output.gs -> เขียน/จัดรูปแบบแท็บ SIGNALS, Payload หน้าเว็บ, Telegram
 * ต้องใช้ร่วมกับ Code.gs (ไฟล์ 1) และ Signals.gs (ไฟล์ 2)
 * ============================================================================
 */

/* ============================================================================
 * โครงสร้างคอลัมน์ของแท็บ SIGNALS
 * คอลัมน์ 1-19 = ชุดเดิม | คอลัมน์ 20 = Ticker (Ref) | 21-40 = ราคาปิดย้อนหลัง
 * คอลัมน์ 41 เป็นต้นไป = คอลัมน์ใหม่ (Confluence Score)
 * ============================================================================ */

var SHEET_LEFT_HEADERS = [
  'Market', 'Group', 'Ticker', 'Price', 'Signal Status', 'Trend (EMA)',
  'RSI (14)', 'MACD', 'Signal', 'Hist', 'EMA 20', 'EMA 50', 'EMA 200',
  'BB (20,2)', 'ATR (14)', 'Vol Ratio (x)', 'Stop Loss (-1.5ATR)',
  'Target (+2R)', '52W Low - High'
];

var SHEET_EXTRA_HEADERS = [
  'Position', 'Score (x/5)', 'Passed', 'Missing', 'Priority',
  'GC Status', 'New Alert', 'Signal Code', 'Bar Date (Closed)'
];

// ตั้งค่าการส่ง Telegram (แก้ true/false ได้ตามต้องการ)
var TELEGRAM_OPTIONS = {
  INCLUDE_P2: true,               // ส่งกลุ่ม P2 (เฝ้าระวัง) ด้วย
  INCLUDE_P3: true,               // ส่งกลุ่ม P3 (บริหารความเสี่ยง) ด้วย
  SEND_WHEN_NO_NEW_ALERT: false,  // true = ส่งข้อความแม้ไม่มีสัญญาณใหม่
  MAX_CHARS: 3800                 // Telegram จำกัด 4096 ตัวอักษรต่อข้อความ
};

var PRIORITY_RANK = { P1: 1, P2: 2, P3: 3 };

var SIGNAL_COLORS = {
  BUY_CONFIRMED:      '#b7e1cd',
  BUY_PENDING:        '#fff2cc',
  SETUP_A_V2:         '#cfe2f3',
  OVERSOLD_WATCH:     '#cfe2f3',
  REVERSAL_WATCH:     '#d9d2e9',
  OVERBOUGHT_TRAIL:   '#fce5cd',
  MOMENTUM_FADING:    '#eeeeee',
  OVERSOLD_DOWNTREND: '#f4cccc',
  SELL_SIGNAL:        '#f4cccc'
};

/* ============================================================================
 * เขียนผลลงแท็บ SIGNALS
 * ============================================================================ */

function writeSignalsSheet_(ss, results, latestDatesHeader) {
  var sheet = ss.getSheetByName(CONFIG.SIGNALS_TAB) || ss.insertSheet(CONFIG.SIGNALS_TAB);
  var N = CONFIG.HISTORY_DISPLAY_DAYS;

  var dateHeaders = (latestDatesHeader || []).slice(0, N);
  while (dateHeaders.length < N) dateHeaders.push('Close -' + dateHeaders.length);

  var headers = SHEET_LEFT_HEADERS.concat(['Ticker (Ref)'], dateHeaders, SHEET_EXTRA_HEADERS);
  var width = headers.length;

  // เรียง: P1 > P2 > P3 > ปกติ จากนั้น HOLDING ก่อน SOLD (ลำดับเดิมคงไว้ถ้าเท่ากัน)
  var sorted = results.slice().sort(function(a, b) {
    var pa = PRIORITY_RANK[a.sig && a.sig.priority] || 9;
    var pb = PRIORITY_RANK[b.sig && b.sig.priority] || 9;
    if (pa !== pb) return pa - pb;
    var sa = a.position === 'HOLDING' ? 0 : 1;
    var sb = b.position === 'HOLDING' ? 0 : 1;
    return sa - sb;
  });

  var rows = [];
  for (var i = 0; i < sorted.length; i++) {
    rows.push(buildSheetRow_(sorted[i], N));
  }

  var oldFilter = sheet.getFilter();
  if (oldFilter) oldFilter.remove();
  sheet.clear();

  ensureSheetSize_(sheet, rows.length + 1, width);
  sheet.getRange(1, 1, 1, width).setValues([headers]);
  if (rows.length) {
    sheet.getRange(2, 1, rows.length, width).setValues(rows);
  }

  formatSignalsSheet_(sheet, sorted, rows.length, width);
  return rows.length;
}

function buildSheetRow_(r, N) {
  var s = r.sig || createEmptySignal_();

  var range52 = (isNum_(r.low52) && isNum_(r.high52))
    ? r.low52.toFixed(2) + ' - ' + r.high52.toFixed(2)
    : '';

  var closes = (r.recentCloses || []).slice(0, N);
  while (closes.length < N) closes.push('');

  var row = [
    r.market || '',
    r.group || '',
    r.ticker || '',
    cell_(r.price),
    s.label || '',
    s.trend || '',
    cell_(s.rsi),
    cell_(s.macdLine),
    cell_(s.signalLine),
    cell_(s.macdHist),
    cell_(s.ema20),
    cell_(s.ema50),
    cell_(s.ema200),
    s.bbState || '',
    cell_(s.atr),
    cell_(s.volRatio),
    cell_(s.sl),
    cell_(s.tp),
    range52,
    r.ticker || ''
  ];

  row = row.concat(closes);

  row = row.concat([
    r.position || '',
    isNum_(s.score) ? s.score : '',
    (s.scorePassed || []).join(', '),
    (s.scoreMissing || []).join(', '),
    s.priority || '',
    s.gcStatus || '',
    r.isNewAlert ? 'NEW' : '',
    s.code || '',
    s.barDate || ''
  ]);

  return row;
}

function cell_(v) {
  return isNum_(v) ? v : '';
}

function ensureSheetSize_(sheet, rowsNeeded, colsNeeded) {
  var maxR = sheet.getMaxRows();
  var maxC = sheet.getMaxColumns();
  if (maxR < rowsNeeded) sheet.insertRowsAfter(maxR, rowsNeeded - maxR);
  if (maxC < colsNeeded) sheet.insertColumnsAfter(maxC, colsNeeded - maxC);
}

/* ============================================================================
 * จัดรูปแบบแท็บ SIGNALS
 * ============================================================================ */

function formatSignalsSheet_(sheet, sorted, n, width) {
  var N = CONFIG.HISTORY_DISPLAY_DAYS;
  var closeStart1 = SHEET_LEFT_HEADERS.length + 2;   // คอลัมน์แรกของราคาปิด (1-based) = 21
  var extraStart1 = closeStart1 + N;                 // คอลัมน์แรกของส่วนใหม่ (1-based) = 41
  var ex = extraStart1 - 1;                          // ตำแหน่งแบบ 0-based

  sheet.setFrozenRows(1);
  sheet.setFrozenColumns(3);

  sheet.getRange(1, 1, 1, width)
    .setFontWeight('bold')
    .setBackground('#1f2937')
    .setFontColor('#ffffff')
    .setVerticalAlignment('middle')
    .setWrap(true);
  sheet.getRange(1, extraStart1, 1, SHEET_EXTRA_HEADERS.length).setBackground('#065f46');
  sheet.setRowHeight(1, 36);

  if (n === 0) return;

  var fmt = function(col, count, pattern) {
    sheet.getRange(2, col, n, count).setNumberFormat(pattern);
  };
  fmt(4, 1, '#,##0.00');          // Price
  fmt(7, 1, '0.00');              // RSI
  fmt(8, 3, '0.0000');            // MACD / Signal / Hist
  fmt(11, 3, '#,##0.00');         // EMA 20/50/200
  fmt(15, 1, '0.0000');           // ATR
  fmt(16, 1, '0.00"x"');          // Vol Ratio
  fmt(17, 2, '#,##0.00');         // SL / TP
  fmt(closeStart1, N, '#,##0.00');
  fmt(extraStart1 + 1, 1, '0"/5"');
  fmt(extraStart1 + 8, 1, '@');    // Bar Date เก็บเป็นข้อความ

  var bgs = [];
  var fonts = [];
  var weights = [];

  for (var i = 0; i < n; i++) {
    var r = sorted[i];
    var s = r.sig || {};
    var sold = r.position === 'SOLD';
    var baseBg = (i % 2) ? '#f8fafc' : '#ffffff';
    var baseFont = sold ? '#9aa0a6' : '#202124';

    var bgRow = [];
    var fRow = [];
    var wRow = [];
    for (var c = 0; c < width; c++) {
      bgRow.push(baseBg);
      fRow.push(baseFont);
      wRow.push('normal');
    }

    wRow[2] = 'bold';  // Ticker

    // SL สีแดง / TP สีเขียว (หุ้น SOLD คงเป็นสีเทา)
    if (!sold) {
      fRow[16] = '#c62828';
      fRow[17] = '#2e7d32';
    }

    // สีตามประเภทสัญญาณ
    var color = SIGNAL_COLORS[s.code];
    if (color && s.priority) {
      bgRow[4] = color;
      fRow[4] = '#202124';
      wRow[4] = 'bold';
      bgRow[ex + 4] = color;
      fRow[ex + 4] = '#202124';
      wRow[ex + 4] = 'bold';
    }

    // สีคะแนน
    if (s.score === 5) {
      bgRow[ex + 1] = '#b7e1cd';
      wRow[ex + 1] = 'bold';
    } else if (s.score === 4) {
      bgRow[ex + 1] = '#fff2cc';
      wRow[ex + 1] = 'bold';
    }

    // ป้ายแจ้งเตือนใหม่
    if (r.isNewAlert) {
      bgRow[ex + 6] = '#fde68a';
      fRow[ex + 6] = '#202124';
      wRow[ex + 6] = 'bold';
    }

    // ป้าย Position
    wRow[ex] = 'bold';
    if (!sold) fRow[ex] = '#1a73e8';

    bgs.push(bgRow);
    fonts.push(fRow);
    weights.push(wRow);
  }

  var dataRange = sheet.getRange(2, 1, n, width);
  dataRange.setBackgrounds(bgs);
  dataRange.setFontColors(fonts);
  dataRange.setFontWeights(weights);
  dataRange.setVerticalAlignment('middle');

  sheet.setColumnWidth(5, 280);               // Signal Status
  sheet.setColumnWidth(6, 150);               // Trend
  sheet.setColumnWidth(ex + 3, 230);          // Passed (1-based = ex + 3)
  sheet.setColumnWidth(ex + 4, 200);          // Missing

  sheet.getRange(1, 1, n + 1, width).createFilter();
}

/* ============================================================================
 * Payload สำหรับหน้าเว็บ: action=summary (อ่านจากแท็บ SIGNALS)
 * ============================================================================ */

function getSummaryPayload_() {
  var ss = getTargetSpreadsheet_();
  var sheet = ss.getSheetByName(CONFIG.SIGNALS_TAB);

  if (!sheet || sheet.getLastRow() < 2) {
    buildAndSyncSignalsSheet();
    sheet = ss.getSheetByName(CONFIG.SIGNALS_TAB);
  }

  var tz = ss.getSpreadsheetTimeZone() || 'Asia/Bangkok';
  var values = sheet.getDataRange().getValues();
  var head = values[0].map(function(h) { return String(h).trim(); });
  var col = function(name) { return head.indexOf(name); };

  var N = CONFIG.HISTORY_DISPLAY_DAYS;
  var closeStart = SHEET_LEFT_HEADERS.length + 1;   // 0-based = 20

  var iPos = col('Position');
  var iScore = col('Score (x/5)');
  var iPassed = col('Passed');
  var iMissing = col('Missing');
  var iPri = col('Priority');
  var iGc = col('GC Status');
  var iNew = col('New Alert');
  var iCode = col('Signal Code');
  var iBar = col('Bar Date (Closed)');

  var closeEnd = Math.min(closeStart + N, iPos > -1 ? iPos : values[0].length);
  var hasPriority = iPri > -1;

  var num = function(v) {
    if (v === '' || v === null || v === undefined) return null;
    var x = Number(v);
    return isNaN(x) ? null : x;
  };
  var list = function(v) {
    var t = String(v || '').trim();
    return t ? t.split(', ') : [];
  };

  var items = [];

  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    if (!row[2]) continue;

    var get = function(idx) { return idx > -1 ? row[idx] : ''; };

    var low52 = null;
    var high52 = null;
    if (row[18] && String(row[18]).indexOf(' - ') > -1) {
      var parts = String(row[18]).split(' - ');
      low52 = parseFloat(parts[0]) || null;
      high52 = parseFloat(parts[1]) || null;
    }

    // ในชีตเก็บราคาล่าสุดไว้ทางซ้าย ส่วนหน้าเว็บต้องการเรียงจากเก่าไปใหม่
    var closes = [];
    for (var c = closeStart; c < closeEnd; c++) {
      if (row[c] !== '' && !isNaN(row[c])) closes.unshift(Number(row[c]));
    }

    var sigLabel = String(row[4] || 'Normal');
    var priority = String(get(iPri) || '');
    var position = String(get(iPos) || 'HOLDING');

    var isBuyAlert, isWatchAlert, isSellAlert;
    if (hasPriority) {
      isBuyAlert = priority === 'P1';
      isWatchAlert = priority === 'P2';
      isSellAlert = priority === 'P3';
    } else {
      // กรณีชีตเป็นรูปแบบเก่า (ยังไม่มีคอลัมน์ Priority)
      isBuyAlert = sigLabel.indexOf('BUY:') > -1;
      isSellAlert = sigLabel.indexOf('SELL:') > -1;
      isWatchAlert = sigLabel.indexOf('WATCH:') > -1 || sigLabel.indexOf('Oversold') > -1;
    }

    var barDate = get(iBar);
    if (barDate instanceof Date) barDate = Utilities.formatDate(barDate, tz, 'yyyy-MM-dd');

    var gcStatus = String(get(iGc) || '');

    items.push({
      // ---------- ฟิลด์เดิม ----------
      market: String(row[0] || ''),
      group: String(row[1] || ''),
      ticker: String(row[2] || ''),
      price: num(row[3]),
      signal: sigLabel,
      isBuyAlert: isBuyAlert,
      isSellAlert: isSellAlert,
      isWatchAlert: isWatchAlert,
      trend: String(row[5] || ''),
      rsi: num(row[6]),
      macd: num(row[7]),
      macdSignal: num(row[8]),
      macdHist: num(row[9]),
      ema20: num(row[10]),
      ema50: num(row[11]),
      ema200: num(row[12]),
      bbState: String(row[13] || ''),
      atr: num(row[14]),
      volRatio: num(row[15]),
      stopLoss: num(row[16]),
      target2R: num(row[17]),
      low52: low52,
      high52: high52,
      closes: closes,

      // ---------- ฟิลด์ใหม่ (V3) ----------
      position: position,
      isReentry: position === 'SOLD' && (priority === 'P1' || priority === 'P2'),
      score: num(get(iScore)),
      scorePassed: list(get(iPassed)),
      scoreMissing: list(get(iMissing)),
      priority: priority,
      gcStatus: gcStatus,
      gcConfirmed: gcStatus === 'CONFIRMED',
      isNewAlert: String(get(iNew) || '') === 'NEW',
      signalCode: String(get(iCode) || ''),
      barDate: String(barDate || '')
    });
  }

  var countIf = function(fn) { return items.filter(fn).length; };

  return {
    ok: true,
    version: 'V3.0-Confluence',
    tab: CONFIG.SIGNALS_TAB,
    updatedAt: PropertiesService.getScriptProperties().getProperty('LAST_SYNC_AT') ||
               Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/yyyy HH:mm:ss'),
    config: {
      rsiPeriod: CONFIG.RSI_PERIOD,
      overbought: CONFIG.OVERBOUGHT,
      oversold: CONFIG.OVERSOLD,
      setupARsiMax: CONFIG.SETUP_A_RSI_TRIGGER,
      setupARsiTrigger: CONFIG.SETUP_A_RSI_TRIGGER,
      lookbackBars: CONFIG.SETUP_LOOKBACK_BARS,
      slAtrMult: CONFIG.SL_ATR_MULT,
      tpRMult: CONFIG.TP_R_MULT,
      scoreRsiMin: CONFIG.SCORE_RSI_MIN,
      scoreRsiMax: CONFIG.SCORE_RSI_MAX,
      scoreVolMin: CONFIG.SCORE_VOL_MIN,
      gcMinGapPct: CONFIG.GC_MIN_GAP_PCT,
      gcConfirmBars: CONFIG.GC_CONFIRM_BARS,
      alertCooldownDays: CONFIG.ALERT_COOLDOWN_DAYS,
      onlyActiveHoldings: CONFIG.ONLY_ACTIVE_HOLDINGS
    },

    // ตัวนับเดิม
    count: items.length,
    buyCount: countIf(function(x) { return x.isBuyAlert; }),
    sellCount: countIf(function(x) { return x.isSellAlert; }),

    // ตัวนับใหม่
    watchCount: countIf(function(x) { return x.isWatchAlert; }),
    holdingCount: countIf(function(x) { return x.position === 'HOLDING'; }),
    soldCount: countIf(function(x) { return x.position === 'SOLD'; }),
    p1Count: countIf(function(x) { return x.priority === 'P1'; }),
    p2Count: countIf(function(x) { return x.priority === 'P2'; }),
    p3Count: countIf(function(x) { return x.priority === 'P3'; }),
    newAlertCount: countIf(function(x) { return x.isNewAlert; }),
    reentryCount: countIf(function(x) { return x.isReentry; }),

    items: items
  };
}

/* ============================================================================
 * Payload สำหรับกราฟ: action=candles&ticker=...
 * กราฟแสดงแท่งล่าสุดด้วย (รวมแท่งที่ตลาดยังไม่ปิด) เพื่อให้เห็นราคา Live
 * ============================================================================ */

function getTickerChartPayload_(ticker) {
  var data = fetchYahooChartData_(ticker, CONFIG.FETCH_RANGE);
  if (!data || !data.closes || !data.closes.length) {
    throw new Error('ไม่พบข้อมูลกราฟแท่งเทียนของ ' + ticker);
  }

  var s = computeIndicatorSeries_(data);
  var dates = data.dates;
  var sliceBars = 150;
  var startIdx = Math.max(0, dates.length - sliceBars);

  var r2 = function(v, d) { return isNum_(v) ? round_(v, d) : null; };

  var candles = [];
  var rsiSeries = [];
  var macdSeries = [];

  for (var i = startIdx; i < dates.length; i++) {
    var t = dates[i];

    candles.push({
      time: t,
      open: data.opens[i],
      high: data.highs[i],
      low: data.lows[i],
      close: data.closes[i],
      volume: data.volumes[i],
      ema20: r2(s.ema20[i], 2),
      ema50: r2(s.ema50[i], 2),
      ema200: r2(s.ema200[i], 2),
      bbUpper: r2(s.bbUpper[i], 2),
      bbMiddle: r2(s.bbMiddle[i], 2),
      bbLower: r2(s.bbLower[i], 2)
    });

    if (isNum_(s.rsi[i])) {
      rsiSeries.push({ time: t, value: r2(s.rsi[i], 2) });
    }

    if (isNum_(s.macdLine[i])) {
      macdSeries.push({
        time: t,
        macd: r2(s.macdLine[i], 3),
        signal: r2(s.signalLine[i], 3),
        hist: r2(s.macdHist[i], 3)
      });
    }
  }

  var check = dropInProgressBar_(data);

  return {
    ok: true,
    ticker: ticker,
    symbol: data.symbol,
    liveBarInProgress: !!check.droppedLiveBar,
    candles: candles,
    rsiSeries: rsiSeries,
    macdSeries: macdSeries
  };
}

/* ============================================================================
 * Telegram: อ่าน Token / Chat ID จาก Script Properties เท่านั้น
 * TELEGRAM_TOKEN   = Token ของบอท
 * TELEGRAM_CHAT_ID = Chat ID ปลายทาง
 * ============================================================================ */


/* ============================================================================
 * Telegram Time-Window: ห้ามส่งนอกเวลาตลาด และวันหยุดสุดสัปดาห์
 * TH  → 09:00 – 17:30 (Bangkok)
 * US  → 20:00 – 05:30 (Bangkok)  [ข้ามคืน]
 * Sat / Sun → ไม่ส่งทุกตลาด
 * ============================================================================ */

function isWithinTelegramWindow_(market) {
  var tz  = 'Asia/Bangkok';
  var now = new Date();

  // ตรวจวันหยุดสุดสัปดาห์
  var dowStr = Utilities.formatDate(now, tz, 'EEE');   // 'Mon'..'Sun'
  if (dowStr === 'Sat' || dowStr === 'Sun') return false;

  // คำนวณนาทีนับจากเที่ยงคืน (Bangkok)
  var hStr   = Utilities.formatDate(now, tz, 'HH');
  var mStr   = Utilities.formatDate(now, tz, 'mm');
  var mins   = parseInt(hStr) * 60 + parseInt(mStr);

  if (market === 'TH') {
    // 09:00 – 17:30
    return mins >= 9 * 60 && mins <= 17 * 60 + 30;
  }
  if (market === 'US') {
    // 20:00 – 05:30 (ข้ามคืน)
    return mins >= 20 * 60 || mins <= 5 * 60 + 30;
  }
  return true;   // market อื่น: ผ่าน
}

function getTelegramConfig_() {
  var p = PropertiesService.getScriptProperties();
  var clean = function(v) {
    return String(v || '').trim().replace(/^["']+|["']+$/g, '').trim();
  };
  var token = clean(p.getProperty('TELEGRAM_TOKEN'));
  var chatId = clean(p.getProperty('TELEGRAM_CHAT_ID'));
  return { token: token, chatId: chatId, ready: !!(token && chatId) };
}

function sendTelegramMessage_(text) {
  var cfg = getTelegramConfig_();
  if (!cfg.ready) {
    return { ok: false, code: 0, description: 'ยังไม่ได้ตั้งค่า TELEGRAM_TOKEN / TELEGRAM_CHAT_ID ใน Script Properties' };
  }

  var chunks = splitTelegramText_(text, TELEGRAM_OPTIONS.MAX_CHARS);
  var url = 'https://api.telegram.org/bot' + cfg.token + '/sendMessage';

  for (var i = 0; i < chunks.length; i++) {
    try {
      var resp = UrlFetchApp.fetch(url, {
        method: 'post',
        contentType: 'application/json',
        payload: JSON.stringify({
          chat_id: cfg.chatId,
          text: chunks[i],
          parse_mode: 'HTML',
          disable_web_page_preview: true
        }),
        muteHttpExceptions: true
      });

      var code = resp.getResponseCode();
      var body = {};
      try { body = JSON.parse(resp.getContentText()); } catch (e1) { body = {}; }

      if (code !== 200 || !body.ok) {
        var desc = String(body.description || 'Unknown error').slice(0, 200);
        Logger.log('Telegram ส่งไม่สำเร็จ (HTTP ' + code + '): ' + desc);
        return { ok: false, code: code, description: desc };
      }
    } catch (e2) {
      // ปิดบัง Token ก่อนบันทึก Log เสมอ
      var safeMsg = String(e2.message || e2).split(cfg.token).join('***');
      Logger.log('Telegram เชื่อมต่อไม่ได้: ' + safeMsg);
      return { ok: false, code: -1, description: safeMsg.slice(0, 200) };
    }

    if (i < chunks.length - 1) Utilities.sleep(400);
  }

  return { ok: true, code: 200, description: 'sent ' + chunks.length + ' message(s)' };
}

function splitTelegramText_(text, maxChars) {
  var lines = String(text).split('\n');
  var chunks = [];
  var buf = '';

  for (var i = 0; i < lines.length; i++) {
    var line = lines[i];
    if (line.length > maxChars) line = line.slice(0, maxChars);
    if ((buf + '\n' + line).length > maxChars && buf) {
      chunks.push(buf);
      buf = line;
    } else {
      buf = buf ? buf + '\n' + line : line;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

/* ============================================================================
 * ส่งสรุปสัญญาณใหม่หลังการสแกนแต่ละรอบ
 * ============================================================================ */

function sendTelegramAlerts_(results, syncTime) {
  if (!CONFIG.TELEGRAM_ENABLED) return { sent: 0, disabled: true }; /* v9.7.48 */

  var cfg = getTelegramConfig_();
  if (!cfg.ready) {
    Logger.log('ข้ามการส่ง Telegram: ยังไม่ได้ตั้งค่า Script Properties');
    return;
  }

  // กรอง 1: สัญญาณใหม่ที่มี Priority
  var eligible = results.filter(function(r) {
    return r.isNewAlert && r.sig && r.sig.priority;
  });

  // กรอง 2: Time-Window (ห้ามส่งนอกเวลาตลาด + วันหยุดสุดสัปดาห์)
  var suppressed = eligible.filter(function(r) {
    return !isWithinTelegramWindow_(r.market);
  });
  if (suppressed.length) {
    Logger.log('Telegram: suppress ' + suppressed.length + ' รายการ (นอกเวลาตลาด หรือวันหยุด)');
    suppressed.forEach(function(r) {
      Logger.log('  — ' + r.ticker + ' (' + r.market + ') | ' + r.sig.priority + ': ' + r.sig.label);
    });
  }
  var fresh = eligible.filter(function(r) {
    return isWithinTelegramWindow_(r.market);
  });
  var byPri = function(p) {
    return fresh.filter(function(r) { return r.sig.priority === p; });
  };

  var p1 = byPri('P1');
  var p2 = TELEGRAM_OPTIONS.INCLUDE_P2 ? byPri('P2') : [];
  var p3 = TELEGRAM_OPTIONS.INCLUDE_P3 ? byPri('P3') : [];
  var total = p1.length + p2.length + p3.length;

  if (!total && !TELEGRAM_OPTIONS.SEND_WHEN_NO_NEW_ALERT) {
    Logger.log('ไม่มีสัญญาณใหม่ในรอบนี้ จึงไม่ส่ง Telegram');
    return;
  }

  var lines = [];
  lines.push('<b>⚡ 9AU Signals | MyAssets Scanner</b>');
  lines.push('🕒 ' + esc_(syncTime) + ' (เวลาไทย)');
  lines.push('สแกน ' + results.length + ' ตัว | สัญญาณใหม่ ' + total + ' รายการ');

  if (p1.length) {
    lines.push('');
    lines.push('<b>━━ P1: ลงมือได้ (' + p1.length + ') ━━</b>');
    for (var i = 0; i < p1.length; i++) {
      lines = lines.concat(formatP1Block_(p1[i]));
      lines.push('');
    }
  }

  if (p2.length) {
    lines.push('');
    lines.push('<b>━━ P2: เฝ้าระวัง (' + p2.length + ') ━━</b>');
    for (var j = 0; j < p2.length; j++) lines.push(formatShortLine_(p2[j]));
  }

  if (p3.length) {
    lines.push('');
    lines.push('<b>━━ P3: บริหารความเสี่ยง (' + p3.length + ') ━━</b>');
    for (var k = 0; k < p3.length; k++) lines.push(formatShortLine_(p3[k]));
  }

  if (!total) {
    lines.push('');
    lines.push('ไม่มีสัญญาณใหม่ในรอบนี้');
  }

  lines.push('');
  lines.push('<i>ใช้ประกอบการตัดสินใจเท่านั้น ไม่ใช่คำแนะนำการลงทุน</i>');
  lines.push('<i>🔒 บอทนี้ไม่ส่งลิงก์ ไม่ขอรหัส และไม่ขอให้โอนเงิน</i>');

  var res = sendTelegramMessage_(lines.join('\n'));
  Logger.log(res.ok
    ? 'ส่ง Telegram สำเร็จ (P1 ' + p1.length + ' | P2 ' + p2.length + ' | P3 ' + p3.length + ')'
    : 'ส่ง Telegram ไม่สำเร็จ: ' + res.description);
}

function formatP1Block_(r) {
  var s = r.sig;
  var cur = currency_(r.market);
  var pos = r.position === 'SOLD' ? 'SOLD → Re-entry' : 'HOLDING';
  var missing = (s.scoreMissing || []).length
    ? 'ขาด: ' + esc_(s.scoreMissing.join(', '))
    : 'ผ่านครบทุกเกณฑ์ ✅';

  return [
    s.emoji + ' <b>' + esc_(r.ticker) + '</b> (' + esc_(r.market) + ' | ' + pos + ')',
    esc_(s.label),
    'ราคา ' + cur + fmtNum_(r.price, 2) + ' | RSI ' + fmtNum_(s.rsi, 2) + ' | Vol ' + fmtNum_(s.volRatio, 2) + 'x',
    'SL ' + cur + fmtNum_(s.sl, 2) + ' (' + fmtNum_(s.slPct, 2) + '%) | TP ' + cur + fmtNum_(s.tp, 2) + ' (+' + fmtNum_(s.tpPct, 2) + '%)',
    missing
  ];
}

function formatShortLine_(r) {
  var s = r.sig;
  return s.emoji + ' <b>' + esc_(r.ticker) + '</b> ' + esc_(s.label) +
         ' | RSI ' + fmtNum_(s.rsi, 2) +
         ' | Score ' + (isNum_(s.score) ? s.score : '-') + '/5' +
         (r.position === 'SOLD' ? ' | SOLD' : '');
}

function currency_(market) {
  return market === 'TH' ? '฿' : '$';
}
function fmtNum_(v, d) {
  return isNum_(v) ? v.toFixed(d) : '-';
}

function esc_(s) {
  return String(s === null || s === undefined ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/* ============================================================================
 * เมนู 4: ทดสอบส่งข้อความ Telegram
 * ============================================================================ */

function testTelegramConnection() {
  var cfg = getTelegramConfig_();
  if (!cfg.ready) {
    uiAlert_('ยังไม่พบค่า Telegram ใน Script Properties\n\n' +
             'วิธีตั้งค่า:\n' +
             '1. Apps Script > Project Settings (รูปเฟือง)\n' +
             '2. Script Properties > Add script property\n' +
             '3. เพิ่ม TELEGRAM_TOKEN และ TELEGRAM_CHAT_ID\n' +
             '4. กด Save แล้วลองใหม่');
    return;
  }

  var now = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/yyyy HH:mm:ss');
  var res = sendTelegramMessage_(
    '<b>✅ ทดสอบการเชื่อมต่อสำเร็จ</b>\n' +
    'MyAssets Signals V3.0 ส่งข้อความถึงคุณได้แล้ว\n' +
    '🕒 ' + now + ' (เวลาไทย)'
  );

  if (res.ok) {
    uiAlert_('ส่งข้อความทดสอบสำเร็จ ✅\nตรวจดูข้อความใน Telegram ได้เลย');
  } else {
    uiAlert_('ส่งไม่สำเร็จ (HTTP ' + res.code + ')\n' + res.description + '\n\n' + telegramErrorHint_(res.code));
  }
}

function telegramErrorHint_(code) {
  if (code === 401) return 'Token ไม่ถูกต้อง: ตรวจค่า TELEGRAM_TOKEN ว่าคัดลอกมาครบ และไม่มีช่องว่าง';
  if (code === 400) return 'ไม่พบแชต: ตรวจค่า TELEGRAM_CHAT_ID';
  if (code === 403) return 'บอทถูกบล็อก หรือยังไม่เคยเริ่มแชต: เปิดบอทใน Telegram แล้วกด Start';
  if (code === 429) return 'ส่งถี่เกินไป: รอสักครู่แล้วลองใหม่';
  return 'ตรวจสอบการเชื่อมต่ออินเทอร์เน็ต แล้วลองใหม่อีกครั้ง';
}

function uiAlert_(msg) {
  try {
    SpreadsheetApp.getUi().alert(msg);
  } catch (e) {
    Logger.log(msg);
  }
}