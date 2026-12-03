/**
 * ============================================================================
 * MyAssets Signals Backend - V3.0 (Confluence Score Edition)
 * ----------------------------------------------------------------------------
 * ไฟล์ 1/3 : Code.gs    -> CONFIG, ฟังก์ชันหลัก, เมนู, Web App API, Trigger,
 *                          รายชื่อหุ้น (HOLDING + SOLD), ดึงข้อมูล Yahoo Finance
 * ไฟล์ 2/3 : Signals.gs -> Indicator, Confluence Score, จัดประเภทสัญญาณ, Cooldown
 * ไฟล์ 3/3 : Output.gs  -> เขียน/จัดรูปแบบชีต, Payload หน้าเว็บ, Telegram
 * ⚠️ ต้องมีครบทั้ง 3 ไฟล์ในโปรเจกต์เดียวกันจึงจะทำงานได้
 * ============================================================================
 */

var CONFIG = {
  // ---------------- แหล่งข้อมูล ----------------
  TARGET_SPREADSHEET_ID: '1R4UnNH7iz4fhRXghF61kk3W8HHkU6Hn6Lxhqz4uxa1A',
  SOURCE_SPREADSHEET_ID: '1R4UnNH7iz4fhRXghF61kk3W8HHkU6Hn6Lxhqz4uxa1A',

  THAI_TAB: 'THAI_TRADES',
  US_TAB: 'TRADES',
  SIGNALS_TAB: 'SIGNALS',

  FETCH_RANGE: '2y',
  HISTORY_DISPLAY_DAYS: 20,

  // false = สแกนหุ้นทุกตัวที่เคยซื้อ (ทั้งที่ยังถือและขายไปแล้ว)
  // true  = สแกนเฉพาะหุ้นที่ยังถืออยู่ (แบบเดิม)
  ONLY_ACTIVE_HOLDINGS: false,

  // true = ตัดแท่งเทียนวันนี้ทิ้งถ้าตลาดยังไม่ปิด (แก้ Volume หุ้น US ต่ำผิดปกติ)
  USE_CLOSED_BAR_ONLY: true,

  // ดึงข้อมูลพร้อมกันครั้งละกี่ตัว และพักระหว่างกลุ่ม (มิลลิวินาที)
  FETCH_BATCH_SIZE: 10,
  FETCH_BATCH_PAUSE_MS: 300,

  // ---------------- Indicator มาตรฐาน (ไม่เปลี่ยน) ----------------
  RSI_PERIOD: 14,
  OVERBOUGHT: 70,
  OVERSOLD: 30,
  SETUP_LOOKBACK_BARS: 3,

  EMA_SHORT: 20,
  EMA_MID: 50,
  EMA_LONG: 200,

  MACD_FAST: 12,
  MACD_SLOW: 26,
  MACD_SIGNAL: 9,

  BB_PERIOD: 20,
  BB_STDDEV: 2,

  ATR_PERIOD: 14,
  VOL_SMA_PERIOD: 20,

  // ---------------- ความเสี่ยง (ไม่เปลี่ยน) ----------------
  SL_ATR_MULT: 1.5,
  TP_R_MULT: 2.0,

  // ---------------- Confluence Score (ใหม่) ----------------
  SCORE_RSI_MIN: 50,          // เกณฑ์ RSI: ต้องอยู่ระหว่าง 50-70
  SCORE_RSI_MAX: 70,
  SCORE_VOL_MIN: 1.0,         // เกณฑ์ Volume: ต้อง >= 1.0x SMA20

  // ---------------- Golden Cross แบบยืนยัน (ใหม่) ----------------
  GC_MIN_GAP_PCT: 0.5,        // EMA50 ต้องห่าง EMA200 อย่างน้อย 0.5%
  GC_CONFIRM_BARS: 3,         // ต้องยืนเหนือได้ติดกันอย่างน้อย 3 แท่ง
  GC_RECENT_BARS: 20,         // นับเฉพาะ Cross ที่เกิดภายใน 20 แท่งล่าสุด

  // ---------------- Setup A V2 (ใหม่) ----------------
  SETUP_A_RSI_TRIGGER: 35,    // RSI ลงไป <= 35 แล้วตัดกลับขึ้นเหนือ 35

  // ---------------- การแจ้งเตือน (ใหม่) ----------------
  ALERT_COOLDOWN_DAYS: 5,     // สัญญาณเดิมของหุ้นตัวเดิม จะไม่แจ้งซ้ำภายใน 5 วัน
  TELEGRAM_ENABLED: true,     // Token/ChatID อ่านจาก Script Properties เท่านั้น

  // ---------------- เวลาอัปเดตอัตโนมัติ (Asia/Bangkok) ----------------
  TH_SYNC_HOUR: 17,
  US_SYNC_HOUR: 5
};

/* ============================================================================
 * ฟังก์ชันหลัก: ดึงรายชื่อหุ้น -> ดึงข้อมูล -> วิเคราะห์ -> Cooldown -> เขียนชีต -> Telegram
 * ============================================================================ */

function buildAndSyncSignalsSheet() {
  var startedAt = Date.now();
  Logger.log('เริ่มสแกนสัญญาณ (Confluence Score V3) ...');

  var targetSS = getTargetSpreadsheet_();
  var holdings = getHoldingsList_(targetSS);

  if (!holdings.length) {
    throw new Error('ไม่พบรายการหุ้นที่เคยซื้อ (BUY) ในแท็บ ' + CONFIG.THAI_TAB + ' หรือ ' + CONFIG.US_TAB);
  }

  var tickers = holdings.map(function(h) { return h.ticker; });
  var dataMap = fetchAllYahooChartData_(tickers, CONFIG.FETCH_RANGE);

  var results = [];
  var latestDatesHeader = [];

  for (var i = 0; i < holdings.length; i++) {
    var item = holdings[i];
    var raw = dataMap[item.ticker];

    var res = {
      market: item.market,
      group: item.group,
      ticker: item.ticker,
      position: item.position,
      netShares: item.netShares,
      price: null,
      low52: null,
      high52: null,
      sig: createEmptySignal_(),
      recentCloses: [],
      isNewAlert: false
    };

    if (raw && raw.closes && raw.closes.length > 0) {
      // ราคาที่แสดง = ราคาล่าสุด (Live) เพื่อใช้เป็นจุดอ้างอิง Entry / SL / TP
      res.price = raw.regularMarketPrice || raw.closes[raw.closes.length - 1];
      res.low52 = raw.fiftyTwoWeekLow || Math.min.apply(null, raw.lows.slice(-252));
      res.high52 = raw.fiftyTwoWeekHigh || Math.max.apply(null, raw.highs.slice(-252));

      // Indicator ทั้งหมดคำนวณจากแท่งที่ปิดแล้วเท่านั้น
      var data = CONFIG.USE_CLOSED_BAR_ONLY ? dropInProgressBar_(raw) : raw;

      if (data.closes.length > CONFIG.MACD_SLOW + CONFIG.MACD_SIGNAL) {
        res.sig = analyzeTechnicalSignals_(data, res.price, item.position);
      }

      var sliceCount = Math.min(CONFIG.HISTORY_DISPLAY_DAYS, data.closes.length);
      for (var d = 0; d < sliceCount; d++) {
        res.recentCloses.push(Number(data.closes[data.closes.length - 1 - d].toFixed(2)));
      }

      if (latestDatesHeader.length < sliceCount) {
        latestDatesHeader = [];
        for (var h = 0; h < sliceCount; h++) {
          latestDatesHeader.push('Close (' + data.dates[data.dates.length - 1 - h] + ')');
        }
      }
    }

    while (res.recentCloses.length < CONFIG.HISTORY_DISPLAY_DAYS) {
      res.recentCloses.push('');
    }

    results.push(res);
    Logger.log('[' + (i + 1) + '/' + holdings.length + '] ' + item.ticker +
               ' (' + item.position + ') -> ' + res.sig.label +
               (res.sig.score !== null ? ' | Score ' + res.sig.score + '/5' : ''));
  }

  while (latestDatesHeader.length < CONFIG.HISTORY_DISPLAY_DAYS) {
    latestDatesHeader.push('Close -' + latestDatesHeader.length);
  }

  // ตรวจว่าเป็นการแจ้งเตือนใหม่หรือไม่ (Cooldown 5 วัน)
  applyAlertCooldown_(results);

  // เขียนลงแท็บ SIGNALS
  var totalRows = writeSignalsSheet_(targetSS, results, latestDatesHeader);

  var syncTime = Utilities.formatDate(new Date(), 'Asia/Bangkok', 'dd/MM/yyyy HH:mm:ss');
  PropertiesService.getScriptProperties().setProperty('LAST_SYNC_AT', syncTime);

  // ส่ง Telegram (ถ้าส่งไม่สำเร็จ จะไม่ทำให้การอัปเดตชีตล้มเหลว)
  try {
    sendTelegramAlerts_(results, syncTime);
  } catch (e) {
    Logger.log('ส่ง Telegram ไม่สำเร็จ: ' + (e.message || e));
  }

  var seconds = Number(((Date.now() - startedAt) / 1000).toFixed(1));
  Logger.log('อัปเดตแท็บ ' + CONFIG.SIGNALS_TAB + ' เสร็จ (' + totalRows + ' รายการ) ใช้เวลา ' + seconds + ' วินาที');

  return {
    success: true,
    count: totalRows,
    updatedAt: syncTime,
    seconds: seconds
  };
}

// ชื่อเดิม เก็บไว้เพื่อให้ Trigger หรือปุ่มเก่ายังเรียกใช้ได้
function buildAndSyncRSISheet() {
  return buildAndSyncSignalsSheet();
}

/* ============================================================================
 * เมนูใน Google Sheets
 * ============================================================================ */

function onOpen() {
  try {
    SpreadsheetApp.getUi()
      .createMenu('⚡ MyAssets Signals')
      .addItem('1. สแกนสัญญาณและอัปเดตแท็บ SIGNALS ทันที', 'buildAndSyncSignalsSheet')
      .addSeparator()
      .addItem('2. เปิดตั้งเวลาอัตโนมัติ (หลังตลาดไทยปิด & เช้ามืดหลังตลาด US ปิด)', 'enableAutoSyncTriggers')
      .addItem('3. ยกเลิกเวลาอัปเดตอัตโนมัติทั้งหมด', 'disableAutoSyncTriggers')
      .addSeparator()
      .addItem('4. ทดสอบส่งข้อความ Telegram', 'testTelegramConnection')
      .addItem('5. ล้างประวัติแจ้งเตือน (รีเซ็ต Cooldown)', 'resetAlertCooldown')
      .addSeparator()
      .addItem('6. สแกนข้อมูลพื้นฐาน (อัปเดตแท็บ FUNDAMENTALS)', 'buildAndSyncFundamentalsSheet')
      .addItem('7. เปิดตั้งเวลาพื้นฐานอัตโนมัติ (ทุกวันจันทร์ 08:00)', 'enableFundamentalTrigger')
      .addToUi();
  } catch (e) {
    Logger.log('onOpen จะทำงานเมื่อเปิดผ่านหน้า Google Sheets');
  }
}

/* ============================================================================
 * Custom Functions สำหรับใช้ในเซลล์ เช่น =SIGNAL("BKK:BDMS")
 * ============================================================================ */

/**
 * @customfunction
 */
function SIGNAL(ticker) {
  if (!ticker) return '';
  var raw = fetchYahooChartData_(String(ticker).trim(), CONFIG.FETCH_RANGE);
  if (!raw || !raw.closes || !raw.closes.length) return 'N/A';
  var price = raw.regularMarketPrice || raw.closes[raw.closes.length - 1];
  var data = CONFIG.USE_CLOSED_BAR_ONLY ? dropInProgressBar_(raw) : raw;
  var sig = analyzeTechnicalSignals_(data, price, 'HOLDING');
  return sig.label + (sig.score !== null ? ' [' + sig.score + '/5]' : '');
}

/**
 * @customfunction
 */
function RSI(ticker, period) {
  if (!ticker) return '';
  var p = period ? Number(period) : CONFIG.RSI_PERIOD;
  var data = fetchYahooChartData_(String(ticker).trim(), '6mo');
  if (!data || !data.closes || data.closes.length <= p) return 'N/A';
  var rsiSeries = calculateWilderRSISeries_(data.closes, p);
  var val = rsiSeries[rsiSeries.length - 1];
  return val !== null ? Number(val.toFixed(2)) : 'N/A';
}

/* ============================================================================
 * Web App API (JSON / JSONP) - โครงสร้างเดิม หน้าเว็บเดิมใช้งานต่อได้
 * ============================================================================ */

function doGet(e) {
  var params = (e && e.parameter) ? e.parameter : {};
  var action = String(params.action || 'summary').toLowerCase();
  var callback = params.callback ? String(params.callback).replace(/[^a-zA-Z0-9_$.]/g, '') : '';
  var payload = {};

  try {
    if (action === 'candles') {
      var ticker = String(params.ticker || '').trim();
      if (!ticker) throw new Error('กรุณาระบุพารามิเตอร์ ticker');
      payload = getTickerChartPayload_(ticker);
    } else if (action === 'fundamentals') {
      payload = getFundamentalsPayload_();
    } else if (action === 'savefundamental') {
      payload = saveFundamental_(JSON.parse(String(params.payload || '{}')));
    } else if (action === 'sendfantong') {
      payload = sendFanTong_(JSON.parse(String(params.payload || '{}')));
    } else {
      if (action === 'refresh') {
        buildAndSyncSignalsSheet();
      }
      payload = getSummaryPayload_();
    }
  } catch (err) {
    payload = {
      ok: false,
      error: err.message || String(err)
    };
  }

  var jsonString = JSON.stringify(payload);
  if (callback) {
    return ContentService
      .createTextOutput(callback + '(' + jsonString + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService
    .createTextOutput(jsonString)
    .setMimeType(ContentService.MimeType.JSON);
}

/* ============================================================================
 * Trigger อัตโนมัติ (วันละ 2 รอบ: หลังตลาดไทยปิด & หลังตลาด US ปิด)
 * ============================================================================ */

function enableAutoSyncTriggers() {
  disableAutoSyncTriggers();

  ScriptApp.newTrigger('buildAndSyncSignalsSheet')
    .timeBased()
    .inTimezone('Asia/Bangkok')
    .everyDays(1)
    .atHour(CONFIG.TH_SYNC_HOUR)
    .create();

  ScriptApp.newTrigger('buildAndSyncSignalsSheet')
    .timeBased()
    .inTimezone('Asia/Bangkok')
    .everyDays(1)
    .atHour(CONFIG.US_SYNC_HOUR)
    .create();

  var pad = function(n) { return ('0' + n).slice(-2); };
  var msg = 'ตั้งเวลาอัปเดตแท็บ SIGNALS อัตโนมัติวันละ 2 รอบเรียบร้อยแล้ว:\n' +
            '• รอบหุ้นไทย: ' + pad(CONFIG.TH_SYNC_HOUR) + ':00 - ' + pad(CONFIG.TH_SYNC_HOUR + 1) + ':00 น.\n' +
            '• รอบหุ้นสหรัฐฯ: ' + pad(CONFIG.US_SYNC_HOUR) + ':00 - ' + pad(CONFIG.US_SYNC_HOUR + 1) + ':00 น.';
  try {
    SpreadsheetApp.getUi().alert(msg);
  } catch (e) {
    Logger.log(msg);
  }
}

function disableAutoSyncTriggers() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    var fn = triggers[i].getHandlerFunction();
    if (fn === 'buildAndSyncSignalsSheet' || fn === 'buildAndSyncRSISheet') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
}

/* ============================================================================
 * รายชื่อหุ้น: ดึงทุกตัวที่เคยซื้อ พร้อมป้าย HOLDING / SOLD
 * ============================================================================ */

function getTargetSpreadsheet_() {
  if (CONFIG.TARGET_SPREADSHEET_ID) {
    return SpreadsheetApp.openById(CONFIG.TARGET_SPREADSHEET_ID);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function getHoldingsList_(targetSS) {
  var thaiSheet = targetSS.getSheetByName(CONFIG.THAI_TAB);
  var usSheet = targetSS.getSheetByName(CONFIG.US_TAB);

  if ((!thaiSheet || !usSheet) && CONFIG.SOURCE_SPREADSHEET_ID) {
    try {
      var sourceSS = SpreadsheetApp.openById(CONFIG.SOURCE_SPREADSHEET_ID);
      if (!thaiSheet) thaiSheet = sourceSS.getSheetByName(CONFIG.THAI_TAB);
      if (!usSheet) usSheet = sourceSS.getSheetByName(CONFIG.US_TAB);
    } catch (e) {
      Logger.log('ไม่สามารถเปิด SOURCE_SPREADSHEET_ID สำรองได้: ' + e.message);
    }
  }

  var list = [];
  if (thaiSheet) list = list.concat(extractHoldingsFromSheet_(thaiSheet, 'TH'));
  if (usSheet) list = list.concat(extractHoldingsFromSheet_(usSheet, 'US'));

  // กันหุ้นซ้ำ (กรณี Ticker เดียวกันอยู่ทั้ง 2 แท็บ)
  var seen = {};
  var unique = [];
  for (var i = 0; i < list.length; i++) {
    if (seen[list[i].ticker]) continue;
    seen[list[i].ticker] = true;
    unique.push(list[i]);
  }

  var holdCount = unique.filter(function(x) { return x.position === 'HOLDING'; }).length;
  Logger.log('พบหุ้นทั้งหมด ' + unique.length + ' ตัว (HOLDING ' + holdCount +
             ' | SOLD ' + (unique.length - holdCount) + ')');
  return unique;
}

function extractHoldingsFromSheet_(sheet, marketLabel) {
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];

  var headers = values[0].map(function(h) { return String(h).trim().toLowerCase(); });
  var idxGroup = headers.indexOf('group');
  var idxSide = headers.indexOf('side');
  var idxTicker = headers.indexOf('ticker');
  var idxShares = headers.indexOf('shares');

  if (idxGroup === -1) idxGroup = 2;
  if (idxSide === -1) idxSide = 3;
  if (idxTicker === -1) idxTicker = 4;
  if (idxShares === -1) idxShares = 5;

  var map = {};
  var order = [];

  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    var ticker = String(row[idxTicker] || '').trim().toUpperCase();
    var side = String(row[idxSide] || '').trim().toUpperCase();
    var group = String(row[idxGroup] || '').trim() || 'Other';
    var shares = parseFloat(String(row[idxShares] || '0').replace(/,/g, '')) || 0;

    if (!ticker || (side !== 'BUY' && side !== 'SELL')) continue;

    if (!map[ticker]) {
      map[ticker] = {
        market: marketLabel,
        group: group,
        ticker: ticker,
        hasBuy: false,
        netShares: 0
      };
      order.push(ticker);
    }

    if (side === 'BUY') {
      map[ticker].hasBuy = true;
      map[ticker].group = group;
      map[ticker].netShares += shares;
    } else {
      map[ticker].netShares -= shares;
    }
  }

  var result = [];
  for (var i = 0; i < order.length; i++) {
    var item = map[order[i]];
    if (!item.hasBuy) continue;

    var position = item.netShares > 0.0001 ? 'HOLDING' : 'SOLD';
    if (CONFIG.ONLY_ACTIVE_HOLDINGS && position !== 'HOLDING') continue;

    result.push({
      market: item.market,
      group: item.group,
      ticker: item.ticker,
      position: position,
      netShares: Number(Math.max(0, item.netShares).toFixed(4))
    });
  }

  var groupRank = function(g) {
    if (/core/i.test(g)) return 1;
    if (/dividend/i.test(g)) return 2;
    if (/satellite/i.test(g)) return 3;
    return 4;
  };

  // เรียง: HOLDING ก่อน SOLD จากนั้นเรียงตามกลุ่ม Core > Dividend > Satellite
  result.sort(function(a, b) {
    var pa = a.position === 'HOLDING' ? 0 : 1;
    var pb = b.position === 'HOLDING' ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return groupRank(a.group) - groupRank(b.group);
  });

  return result;
}

/* ============================================================================
 * Yahoo Finance: ดึงข้อมูล (ทีละตัว / ทีละกลุ่ม) + ตัดแท่งที่ยังไม่ปิด
 * ============================================================================ */

function toYahooSymbol_(ticker) {
  var t = String(ticker || '').trim().toUpperCase();
  if (t.indexOf('BKK:') === 0) {
    return t.replace('BKK:', '') + '.BK';
  }
  if (t.indexOf(':') > -1) {
    t = t.split(':')[1];
  }
  return t.replace(/\./g, '-');
}

function buildYahooRequest_(ticker, rangeStr, host) {
  var symbol = toYahooSymbol_(ticker);
  return {
    url: host + '/v8/finance/chart/' + encodeURIComponent(symbol) +
         '?range=' + (rangeStr || CONFIG.FETCH_RANGE) + '&interval=1d&includePrePost=false',
    method: 'get',
    muteHttpExceptions: true,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
    }
  };
}

function parseYahooChartJson_(text, symbol) {
  var json = JSON.parse(text);
  var result = json && json.chart && json.chart.result && json.chart.result[0];
  if (!result || !result.timestamp || !result.indicators || !result.indicators.quote) return null;

  var ts = result.timestamp;
  var quote = result.indicators.quote[0] || {};
  var meta = result.meta || {};
  var regular = (meta.currentTradingPeriod && meta.currentTradingPeriod.regular)
    ? meta.currentTradingPeriod.regular : null;

  var timestamps = [];
  var dates = [];
  var opens = [];
  var highs = [];
  var lows = [];
  var closes = [];
  var volumes = [];

  for (var i = 0; i < ts.length; i++) {
    var c = quote.close ? quote.close[i] : null;
    if (c === null || c === undefined || isNaN(c)) continue;

    timestamps.push(ts[i]);
    dates.push(Utilities.formatDate(new Date(ts[i] * 1000), 'UTC', 'yyyy-MM-dd'));
    opens.push(Number((quote.open && quote.open[i] != null ? quote.open[i] : c).toFixed(4)));
    highs.push(Number((quote.high && quote.high[i] != null ? quote.high[i] : c).toFixed(4)));
    lows.push(Number((quote.low && quote.low[i] != null ? quote.low[i] : c).toFixed(4)));
    closes.push(Number(Number(c).toFixed(4)));
    volumes.push(quote.volume && quote.volume[i] != null ? Number(quote.volume[i]) : 0);
  }

  if (!closes.length) return null;

  return {
    symbol: symbol,
    regularMarketPrice: meta.regularMarketPrice || closes[closes.length - 1],
    fiftyTwoWeekLow: meta.fiftyTwoWeekLow || null,
    fiftyTwoWeekHigh: meta.fiftyTwoWeekHigh || null,
    sessionStart: regular ? regular.start : null,
    sessionEnd: regular ? regular.end : null,
    timestamps: timestamps,
    dates: dates,
    opens: opens,
    highs: highs,
    lows: lows,
    closes: closes,
    volumes: volumes,
    droppedLiveBar: false
  };
}

// ดึงทีละตัว (ใช้กับ SIGNAL(), RSI(), กราฟหน้าเว็บ และเป็นตัวสำรองเมื่อดึงแบบกลุ่มไม่สำเร็จ)
function fetchYahooChartData_(ticker, rangeStr) {
  var symbol = toYahooSymbol_(ticker);
  var hosts = ['https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com'];

  for (var h = 0; h < hosts.length; h++) {
    try {
      var req = buildYahooRequest_(ticker, rangeStr, hosts[h]);
      var res = UrlFetchApp.fetch(req.url, req);
      if (res.getResponseCode() !== 200) continue;
      var parsed = parseYahooChartJson_(res.getContentText(), symbol);
      if (parsed) return parsed;
    } catch (e) {
      Logger.log('ดึงข้อมูล ' + ticker + ' จาก ' + hosts[h] + ' ไม่สำเร็จ: ' + e.message);
    }
  }
  return null;
}

// ดึงทีละกลุ่มพร้อมกัน (เร็วกว่าเดิมมาก) ตัวที่พลาดจะลองใหม่ทีละตัวอัตโนมัติ
function fetchAllYahooChartData_(tickers, rangeStr) {
  var map = {};
  var size = CONFIG.FETCH_BATCH_SIZE || 10;

  for (var s = 0; s < tickers.length; s += size) {
    var batch = tickers.slice(s, s + size);
    var requests = batch.map(function(t) {
      return buildYahooRequest_(t, rangeStr, 'https://query1.finance.yahoo.com');
    });

    var responses = [];
    try {
      responses = UrlFetchApp.fetchAll(requests);
    } catch (e) {
      Logger.log('fetchAll ผิดพลาด จะลองดึงทีละตัวแทน: ' + e.message);
      responses = [];
    }

    for (var j = 0; j < batch.length; j++) {
      var parsed = null;
      var resp = responses[j];
      if (resp && resp.getResponseCode() === 200) {
        try {
          parsed = parseYahooChartJson_(resp.getContentText(), toYahooSymbol_(batch[j]));
        } catch (e2) {
          parsed = null;
        }
      }
      if (!parsed) {
        parsed = fetchYahooChartData_(batch[j], rangeStr);
      }
      map[batch[j]] = parsed;
    }

    if (s + size < tickers.length) {
      Utilities.sleep(CONFIG.FETCH_BATCH_PAUSE_MS || 300);
    }
  }
  return map;
}

// ตัดแท่งสุดท้ายทิ้ง ถ้าแท่งนั้นเป็นของรอบตลาดที่ยังไม่ปิด
function dropInProgressBar_(data) {
  if (!data || !data.timestamps || data.timestamps.length < 2) return data;
  if (!data.sessionStart || !data.sessionEnd) return data;

  var nowSec = Math.floor(Date.now() / 1000);
  var lastTs = data.timestamps[data.timestamps.length - 1];
  var inProgress = (lastTs >= data.sessionStart && nowSec < data.sessionEnd);
  if (!inProgress) return data;

  var cut = data.closes.length - 1;
  return {
    symbol: data.symbol,
    regularMarketPrice: data.regularMarketPrice,
    fiftyTwoWeekLow: data.fiftyTwoWeekLow,
    fiftyTwoWeekHigh: data.fiftyTwoWeekHigh,
    sessionStart: data.sessionStart,
    sessionEnd: data.sessionEnd,
    timestamps: data.timestamps.slice(0, cut),
    dates: data.dates.slice(0, cut),
    opens: data.opens.slice(0, cut),
    highs: data.highs.slice(0, cut),
    lows: data.lows.slice(0, cut),
    closes: data.closes.slice(0, cut),
    volumes: data.volumes.slice(0, cut),
    droppedLiveBar: true
  };
}