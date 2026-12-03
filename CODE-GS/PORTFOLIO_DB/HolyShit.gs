/**
 * ============================================================================
 *  HOLYSHIT.gs — รวมเข้าโปรเจกต์ Apps Script ของ PORTFOLIO_DB
 * ============================================================================
 *  ที่มา: รวมโค้ดจากสคริปต์ AKfycbzG2N9 (HolyShit) เข้ากับ PORTFOLIO_DB
 *  เป้าหมาย: เหลือ BE ตัวเดียว, เก็บแผนลงแท็บ HOLYSHIT (17 คอลัมน์ A–Q)
 *
 *  ── สิ่งที่แก้จากโค้ดเดิม ──────────────────────────────────────────────────
 *   1. SHEET_CALC "Calculator" → HS_TAB "HOLYSHIT"
 *   2. เพิ่มคอลัมน์ Q "วันที่บันทึกแผน" (เดิมเขียนวันที่ทับตำแหน่ง P)
 *   3. หัวตาราง 17 คอลัมน์ ตรงกับชีตที่แก้แล้ว
 *   4. Telegram: อ่าน Script Properties ก่อน → ไม่เงียบเมื่อยังไม่ตั้งค่า
 *      (bug เดิม: sendTelegramText return เงียบ ๆ ทำให้ได้ ok:true ทั้งที่ไม่ได้ส่ง)
 *   5. doGet() เดิม "ไม่ถูกแตะ" — เพิ่มแค่ 3 case ใน router (ดูข้อ 9)
 *
 *  ── ขั้นตอนติดตั้ง ─────────────────────────────────────────────────────────
 *   1) เปิด PORTFOLIO_DB → Extensions → Apps Script
 *   2) สร้างไฟล์ใหม่ชื่อ "HolyShit" (.gs) วางโค้ดนี้ทั้งหมด
 *   3) เพิ่ม 3 case ใน router ของ Code.gs  (ดูข้อ 9)
 *   4) Script Properties:  TG_TOKEN / TG_CHAT_ID
 *   5) รัน hsSelfTest() → ดู Execution log
 *   6) Deploy → Manage deployments → Edit → Version "New version" → Deploy
 * ============================================================================
 */

/* ─────────────────────────── 1) ค่าตั้งต้น ─────────────────────────── */

var HS_TAB = 'HOLYSHIT';   // เดิมชื่อ "Calculator"

/* แท็บต้นทางของพอร์ต
 * เดิมสคริปต์อ่านแท็บ "TH" / "US" ซึ่งเป็นเพียง =IMPORTRANGE ที่ดึงมาจาก PORTFOLIO_DB
 * เมื่อมารวมอยู่ในไฟล์เดียวกันแล้ว ให้ชี้ตรงไปที่แท็บต้นทางได้เลย (ไม่ต้อง import ซ้ำ)
 *   TH  (เดิม) = IMPORTRANGE ← THAI_TRADES
 *   US  (เดิม) = IMPORTRANGE ← TRADES
 * หมายเหตุ: hsAggregate_ ตรวจชื่อคอลัมน์แบบ keyword จึงรองรับโครงสร้างเดิมได้ */
var HS_SHEET_TH = 'THAI_TRADES';
var HS_SHEET_US = 'TRADES';

var HS_HEADER = [
  'ชื่อหุ้น (Ticker)',                    // A
  'ตลาด (TH/US)',                         // B
  'คะแนน MOAT (0-5)',                     // C
  'จำนวนหุ้นเดิม',                        // D
  'ต้นทุน/หุ้น',                          // E
  '% เกณฑ์ตัดขาดทุน',                     // F
  'ราคาขายออก',                           // G
  '% เป้าซื้อคืนต่ำกว่าราคาขาย',          // H
  'ราคาซื้อคืนเป้าหมาย',                  // I
  'ค่าคอม + VAT (%)',                     // J
  'เงินสดสุทธิหลังขาย',                   // K
  'จำนวนหุ้นใหม่ที่ซื้อคืนได้',           // L
  'จุดคุ้มทุนใหม่',                       // M
  'จำนวนหุ้นที่งอกเพิ่ม',                 // N
  'ราคาซื้อคืนสูงสุดที่คุ้มค่าคอมฯ',      // O
  'สัญญาณ / สถานะ',                      // P
  'วันที่บันทึกแผน'                       // Q
];

/* สูตร K–O — ถอดจากโค้ดเดิมตรงตัว (เดิมใช้แถว targetRow ตรง ๆ) */
var HS_F = {
  K: '=IF(A{r}="","",D{r}*G{r}*(1-J{r}))',
  L: '=IF(A{r}="","",IF(I{r}<=0,0,IF(B{r}="TH",ROUNDDOWN(K{r}/(I{r}*(1+J{r})),0),K{r}/(I{r}*(1+J{r})))))',
  M: '=IF(A{r}="","",IF(L{r}<=0,0,(D{r}*E{r})/L{r}))',
  N: '=IF(A{r}="","",L{r}-D{r})',
  O: '=IF(A{r}="","",G{r}*(1-J{r})/(1+J{r}))'
};

/* ─────────────────────────── 2) แท็บ HOLYSHIT ─────────────────────────── */

function hsSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(HS_TAB);

  if (!sh) {
    sh = ss.insertSheet(HS_TAB);
    sh.getRange(1, 1, 1, HS_HEADER.length).setValues([HS_HEADER]);
    sh.getRange(1, 1, 1, HS_HEADER.length)
      .setFontWeight('bold')
      .setBackground('#1f3a5f')
      .setFontColor('#ffffff');
    sh.setFrozenRows(1);
    sh.getRange(2, 6, 500, 1).setNumberFormat('0.0%');      // F
    sh.getRange(2, 8, 500, 1).setNumberFormat('0.0%');      // H
    sh.getRange(2, 10, 500, 1).setNumberFormat('0.0000%');  // J
    sh.getRange(2, 11, 500, 5).setNumberFormat('#,##0.00'); // K:O
    sh.getRange(2, 17, 500, 1).setNumberFormat('yyyy-mm-dd'); // Q
    sh.setColumnWidth(1, 150);
    sh.setColumnWidth(3, 120);
    sh.setColumnWidth(17, 130);
  }
  return sh;
}

/* ─────────────────────────── 3) Telegram ─────────────────────────── */

/**
 * อ่าน token จาก Script Properties ก่อน
 * ถ้าไม่ได้ตั้ง → fallback ไปใช้ค่าคงที่ของโปรเจกต์ (ถ้ามี)
 * ถ้าไม่มีจริง ๆ → throw (ไม่ return เงียบ ๆ แบบโค้ดเดิม)
 */
function hsTgSend_(text) {
  var props = PropertiesService.getScriptProperties();
  var token = props.getProperty('TG_TOKEN');
  var chat  = props.getProperty('TG_CHAT_ID');

  if (!token && typeof TELEGRAM_BOT_TOKEN === 'string') token = TELEGRAM_BOT_TOKEN;
  if (!chat  && typeof TELEGRAM_CHAT_ID   === 'string') chat  = TELEGRAM_CHAT_ID;

  if (!token || !chat) {
    throw new Error('ยังไม่ได้ตั้งค่า Telegram: กรุณาใส่ TG_TOKEN และ TG_CHAT_ID ใน Script Properties');
  }

  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      chat_id: chat,
      text: text,
      parse_mode: 'HTML',
      disable_web_page_preview: true
    }),
    muteHttpExceptions: true
  });

  var body = JSON.parse(res.getContentText());
  if (!body.ok) throw new Error('Telegram error: ' + body.description);
  return body.result;
}

function hsSafeNum_(val, fallback) {
  var n = Number(val);
  return isFinite(n) ? n : fallback;
}

/* ─────────────────────────── 4) สรุปพอร์ต ─────────────────────────── */

function hsBuildSummary_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var moatMap = hsMoatMap_(ss);

  var thItems = hsAggregate_(ss.getSheetByName(HS_SHEET_TH), 'TH', moatMap);
  var usItems = hsAggregate_(ss.getSheetByName(HS_SHEET_US), 'US', moatMap);
  var items = thItems.concat(usItems);

  items.sort(function (a, b) {
    var mA = a.moat === 5 ? 0 : 1;
    var mB = b.moat === 5 ? 0 : 1;
    if (mA !== mB) return mA - mB;
    return a.prioWeight - b.prioWeight;
  });

  return { ok: true, items: items };
}

function hsMoatMap_(ss) {
  var sh = ss.getSheetByName(HS_TAB);
  var map = {};
  if (!sh || sh.getLastRow() < 2) return map;
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues();
  rows.forEach(function (r) {
    var tk = String(r[0] || '').trim().toUpperCase();
    var moat = Number(r[2]);
    if (tk && !isNaN(moat)) map[tk] = moat;
  });
  return map;
}

function hsAggregate_(sh, market, moatMap) {
  if (!sh || sh.getLastRow() < 2) return [];

  var data = sh.getDataRange().getValues();
  var headers = data[0].map(function (h) { return String(h).trim().toLowerCase(); });
  var idxTicker = headers.findIndex(function (h) { return h.indexOf('ticker') > -1 || h.indexOf('symbol') > -1 || h.indexOf('หุ้น') > -1; });
  var idxSide   = headers.findIndex(function (h) { return h.indexOf('side') > -1 || h.indexOf('type') > -1 || h.indexOf('สถานะ') > -1; });
  var idxShares = headers.findIndex(function (h) { return h.indexOf('share') > -1 || h.indexOf('qty') > -1 || h.indexOf('จำนวน') > -1; });
  var idxPrice  = headers.findIndex(function (h) { return h.indexOf('price') > -1 || h.indexOf('cost') > -1 || h.indexOf('ราคา') > -1; });
  var idxGroup  = headers.findIndex(function (h) { return h.indexOf('group') > -1 || h.indexOf('กลุ่ม') > -1; });

  var book = {};
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    var tk = String(row[idxTicker >= 0 ? idxTicker : 0] || '').trim().toUpperCase();
    if (!tk) continue;

    var side = String(row[idxSide >= 0 ? idxSide : 1] || 'BUY').trim().toUpperCase();
    var qty  = Number(row[idxShares >= 0 ? idxShares : 2] || 0);
    var px   = Number(row[idxPrice >= 0 ? idxPrice : 3] || 0);
    var grp  = idxGroup >= 0 ? String(row[idxGroup] || 'Core') : 'Core';
    if (qty <= 0) continue;

    if (!book[tk]) book[tk] = { market: market, ticker: tk, group: grp, shares: 0, totalCost: 0 };

    if (side === 'SELL') {
      var avg = book[tk].shares > 0 ? book[tk].totalCost / book[tk].shares : 0;
      book[tk].shares = Math.max(0, book[tk].shares - qty);
      book[tk].totalCost = Math.max(0, book[tk].totalCost - qty * avg);
    } else {
      book[tk].shares += qty;
      book[tk].totalCost += qty * px;
    }
  }

  var out = [];
  Object.keys(book).forEach(function (tk) {
    var pos = book[tk];
    if (pos.shares <= 0.00001) return;

    var avgCost = pos.totalCost / pos.shares;
    var moat = moatMap[tk] !== undefined ? moatMap[tk] : 4;
    var tech = hsTechnical_(tk, avgCost, market);
    var ddPct = avgCost > 0 ? ((tech.price - avgCost) / avgCost) * 100 : 0;
    var setupA = tech.price < tech.ema50 && tech.rsi <= 35 && tech.macd < tech.macdSignal;

    var signalKey = 'NORMAL';
    var prio = '';
    var prioWeight = 4;

    if (moat === 5 && setupA && ddPct <= -10) { signalKey = 'BUY_CONFIRMED'; prio = 'P1'; prioWeight = 1; }
    else if (moat >= 4 && setupA)            { signalKey = 'BUY_PENDING';   prio = 'P1'; prioWeight = 1; }
    else if (setupA)                          { signalKey = 'SETUP_A_V2';    prio = 'P2'; prioWeight = 2; }
    else if (tech.rsi <= 35 && tech.price > tech.ema200) { signalKey = 'OVERSOLD_WATCH'; prio = 'P2'; prioWeight = 2; }
    else if (tech.rsi <= 35 && tech.price <= tech.ema200) { signalKey = 'OVERSOLD_DOWNTREND'; prio = 'P3'; prioWeight = 3; }
    else if (tech.rsi >= 70)                  { signalKey = 'OVERBOUGHT_TRAIL'; prio = 'P3'; prioWeight = 3; }

    out.push({
      market: market,
      ticker: tk,
      group: pos.group,
      shares: Number(pos.shares.toFixed(market === 'TH' ? 0 : 4)),
      avgCost: Number(avgCost.toFixed(4)),
      price: tech.price,
      moat: moat,
      rsi: tech.rsi,
      ema20: tech.ema20,
      ema50: tech.ema50,
      ema200: tech.ema200,
      macd: tech.macd,
      macdSignal: tech.macdSignal,
      macdHist: tech.macd - tech.macdSignal,
      atr: tech.atr,
      signalKey: signalKey,
      priority: prio,
      prioWeight: prioWeight,
      closes: tech.closes
    });
  });

  return out;
}

/* ─────────────────────────── 5) indicator ─────────────────────────── */

/* cache ต่อการเรียก 1 ครั้ง — กันดึงซ้ำเมื่อ ticker เดียวกันปรากฏหลายรายการ */
var HS_QUOTE_CACHE = {};

function hsQuoteCached_(ticker, market) {
  var key = market + ':' + ticker;
  if (!Object.prototype.hasOwnProperty.call(HS_QUOTE_CACHE, key)) {
    HS_QUOTE_CACHE[key] = yahooQuote_(ticker, market);
    Utilities.sleep(100);
  }
  return HS_QUOTE_CACHE[key];
}

/**
 * ดึงราคา + แท่งเทียนจาก Yahoo (ฟังก์ชัน yahooQuote_ อยู่ใน PriceSync.gs)
 *
 * เดิมใช้ GOOGLEFINANCE("<ticker>", ...) โดย ticker หุ้นไทยเป็น "BKK:BDMS"
 * ซึ่ง GOOGLEFINANCE ไม่รู้จัก → closes ว่าง → ตกไปใช้ fallbackPrice = ต้นทุน
 * ทำให้ RSI = 50 / EMA = ต้นทุน และไม่มีสัญญาณเลย
 *
 * @param {string} market 'TH' | 'US'
 */
function hsTechnical_(ticker, fallbackPrice, market) {
  var q      = hsQuoteCached_(ticker, market === 'TH' ? 'TH' : 'US');
  var closes = (q && q.closes) ? q.closes.slice() : [];

  if (closes.length < 30) {
    var px = (q && q.price) ? q.price : fallbackPrice;
    return {
      price: px, rsi: 50,
      ema20: px, ema50: px, ema200: px,
      macd: 0, macdSignal: 0, atr: px * 0.02,
      closes: [px]
    };
  }

  var price = closes[closes.length - 1];
  var ema12Arr = hsEma_(closes, 12);
  var ema26Arr = hsEma_(closes, 26);
  var macdSeries = ema12Arr.map(function (v, i) { return v - ema26Arr[i]; });
  var macdSigSeries = hsEma_(macdSeries, 9);

  return {
    price: Number(price.toFixed(4)),
    rsi: Number(hsRsi14_(closes).toFixed(2)),
    ema20: Number(hsEma_(closes, 20).pop().toFixed(4)),
    ema50: Number(hsEma_(closes, 50).pop().toFixed(4)),
    ema200: Number(hsEma_(closes, 200).pop().toFixed(4)),
    macd: Number(macdSeries[macdSeries.length - 1].toFixed(4)),
    macdSignal: Number(macdSigSeries[macdSigSeries.length - 1].toFixed(4)),
    atr: Number(hsAtr14_(closes).toFixed(4)),
    closes: closes.slice(-45)
  };
}

function hsEma_(arr, period) {
  var k = 2 / (period + 1);
  var out = [arr[0]];
  for (var i = 1; i < arr.length; i++) {
    out.push(arr[i] * k + out[i - 1] * (1 - k));
  }
  return out;
}

function hsRsi14_(closes) {
  if (closes.length < 15) return 50;
  var gains = 0, losses = 0;
  for (var i = 1; i <= 14; i++) {
    var diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff; else losses -= diff;
  }
  var avgGain = gains / 14;
  var avgLoss = losses / 14;
  for (var j = 15; j < closes.length; j++) {
    var d = closes[j] - closes[j - 1];
    var g = d > 0 ? d : 0;
    var l = d < 0 ? -d : 0;
    avgGain = (avgGain * 13 + g) / 14;
    avgLoss = (avgLoss * 13 + l) / 14;
  }
  if (avgLoss === 0) return 100;
  var rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

function hsAtr14_(closes) {
  if (closes.length < 15) return closes[closes.length - 1] * 0.02;
  var sum = 0;
  for (var i = closes.length - 14; i < closes.length; i++) {
    sum += Math.abs(closes[i] - closes[i - 1]);
  }
  return sum / 14;
}

/* ─────────────────────────── 6) บันทึกแผน + Telegram ─────────────────────────── */

function hsFindNextEmptyRow_(sh) {
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return 2;
  var colA = sh.getRange(2, 1, lastRow - 1, 1).getValues();
  for (var i = 0; i < colA.length; i++) {
    if (!String(colA[i][0] || '').trim()) return i + 2;
  }
  return lastRow + 1;
}

function hsAppendPlan_(p) {
  if (!p || !p.ticker) throw new Error('ไม่พบข้อมูล Ticker ที่ส่งมา');

  var sh = hsSheet_();
  var targetRow = hsFindNextEmptyRow_(sh);

  var ticker       = String(p.ticker || '').trim();
  var market       = p.market === 'US' ? 'US' : 'TH';
  var moat         = hsSafeNum_(p.moat, 0);
  var shares       = hsSafeNum_(p.shares, 0);
  var cost         = hsSafeNum_(p.cost, 0);
  var cutPct       = hsSafeNum_(p.cutPct, -10);
  var sellPrice    = hsSafeNum_(p.sellPrice, 0);
  var reentryPct   = hsSafeNum_(p.reentryPct, 10);
  var buybackPrice = hsSafeNum_(p.buybackPrice, 0);
  var feePct       = hsSafeNum_(p.feePct, 0.1605);
  var signal       = String(p.signal || 'Planned');

  // F / H / J เก็บเป็นเศษส่วน (ชีตจัดรูปแบบเป็น %)
  sh.getRange(targetRow, 1, 1, 10).setValues([[
    ticker, market, moat, shares, cost,
    cutPct / 100, sellPrice, reentryPct / 100, buybackPrice, feePct / 100
  ]]);

  // K–O : สูตร
  ['K', 'L', 'M', 'N', 'O'].forEach(function (col, i) {
    sh.getRange(targetRow, 11 + i).setFormula(HS_F[col].replace(/\{r\}/g, targetRow));
  });

  // P : สัญญาณ / สถานะ , Q : วันที่บันทึกแผน
  sh.getRange(targetRow, 16, 1, 2).setValues([[signal, new Date()]]);

  SpreadsheetApp.flush();

  var calcVals = sh.getRange(targetRow, 11, 1, 5).getValues()[0];
  var newSharesVal   = hsSafeNum_(calcVals[1], 0);
  var breakevenVal   = hsSafeNum_(calcVals[2], 0);
  var extraSharesVal = hsSafeNum_(calcVals[3], 0);

  var ccy = market === 'TH' ? 'THB' : 'USD';
  var dp  = market === 'TH' ? 0 : 4;

  var msg = [
    '🚨 <b>บันทึกแผน Re-entry &amp; Loss Harvesting ใหม่</b>',
    '• <b>หุ้น:</b> ' + ticker + ' (' + market + ') | <b>MOAT:</b> ' + moat + '/5',
    '• <b>สัญญาณ:</b> ' + signal,
    '• <b>ทุนเดิม:</b> ' + cost + ' ' + ccy + ' (' + shares + ' หุ้น)',
    '• <b>จุดตัดขาย (' + cutPct + '%):</b> ' + sellPrice + ' ' + ccy,
    '• <b>เป้าซื้อคืน (-' + reentryPct + '%):</b> ' + buybackPrice + ' ' + ccy,
    '• <b>หุ้นใหม่ที่ได้:</b> ' + newSharesVal.toFixed(dp) + ' หุ้น (+' + extraSharesVal.toFixed(dp) + ' หุ้น)',
    '• <b>จุดคุ้มทุนใหม่:</b> ' + breakevenVal.toFixed(2) + ' ' + ccy
  ].join('\n');

  // ส่ง Telegram — ถ้าพลาดให้รายงานกลับ ไม่กลืน error
  var messageId = null;
  var telegramError = null;
  try {
    messageId = hsTgSend_(msg).message_id;
  } catch (e) {
    telegramError = e.message;
    console.error('Telegram failed: ' + e.message);
  }

  return {
    ok: true,
    row: targetRow,
    messageId: messageId,
    telegramError: telegramError
  };
}

/* ─────────────────────────── 7) สรุปสัญญาณเข้า Telegram ─────────────────────────── */

function hsSendSummaryTelegram_() {
  var summary = hsBuildSummary_();
  var items = summary.items || [];
  var actionable = items.filter(function (x) { return ['P1', 'P2', 'P3'].indexOf(x.priority) > -1; });

  if (!actionable.length) {
    return { ok: true, sent: false, reason: 'ไม่มีสัญญาณ P1–P3' };
  }

  var lines = ['📊 <b>สรุปสัญญาณ Re-entry (MOAT 5/5 บนสุด → P1–P3)</b>', ''];
  actionable.forEach(function (x, i) {
    var star = x.moat === 5 ? '⭐ ' : '';
    lines.push(
      (i + 1) + '. ' + star + '<b>' + x.ticker + '</b> [' + x.market + '] | MOAT ' + x.moat +
      '/5 | <b>' + x.priority + '</b> (' + x.signalKey + ') | RSI: ' + x.rsi + ' | EMA200: ' + x.ema200
    );
  });

  var res = hsTgSend_(lines.join('\n'));
  return { ok: true, sent: true, count: actionable.length, messageId: res.message_id };
}

/* ─────────────────────────── 8) ทดสอบด้วยมือ ─────────────────────────── */

function hsSelfTest() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var out = { spreadsheet: ss.getName(), tabs: {} };

  ['THAI_TRADES', 'TRADES', HS_TAB].forEach(function (name) {
    out.tabs[name] = !!ss.getSheetByName(name);
  });

  try {
    var props = PropertiesService.getScriptProperties();
    out.tgToken = props.getProperty('TG_TOKEN') ? 'set' : 'MISSING';
    out.tgChat  = props.getProperty('TG_CHAT_ID') || 'MISSING';
  } catch (e) { out.tg = 'FAIL: ' + e.message; }

  try {
    var s = hsBuildSummary_();
    out.summaryOk = s.ok;
    out.summaryCount = (s.items || []).length;
  } catch (e) { out.summaryOk = 'FAIL: ' + e.message; }

  Logger.log(JSON.stringify(out, null, 2));
  return out;
}

/**
 * ═══════════════ 9) เพิ่มใน router ของ Code.gs ═══════════════
 *
 *  หา switch ที่มี case 'bootstrap', case 'signals', ... แล้วเพิ่ม:
 *
 *      case 'hsSummary':     return hsBuildSummary_();
 *      case 'hsSavePlan':    return hsAppendPlan_(payload);
 *      case 'hsSendSummary': return hsSendSummaryTelegram_();
 *
 *  ⚠️ วางก่อน default:
 *  ⚠️ ห้ามแก้ case เดิม — เพิ่มอย่างเดียว
 * ═══════════════════════════════════════════════════════════════
 */
