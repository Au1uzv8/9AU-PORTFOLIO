/**
 * ============================================================================
 * MyAssets Signals Backend - V3.0 (Confluence Score Edition)
 * ----------------------------------------------------------------------------
 * ไฟล์ 2/3 : Signals.gs -> Indicator, Confluence Score, จัดประเภทสัญญาณ, Cooldown
 * ต้องใช้ร่วมกับ Code.gs (ไฟล์ 1) และ Output.gs (ไฟล์ 3)
 * ============================================================================
 */

/* ============================================================================
 * ตารางประเภทสัญญาณ (Output.gs ใช้ตารางนี้แสดงชื่อ/สี/อีโมจิ)
 * P1 = ลงมือได้ | P2 = เฝ้าระวัง/เตรียมตัว | P3 = บริหารความเสี่ยง (เฉพาะหุ้นที่ถืออยู่)
 * ============================================================================ */

var SIGNAL_META = {
  BUY_CONFIRMED:      { label: 'BUY: Confirmed (5/5)',          priority: 'P1', emoji: '🟢', side: 'BUY'   },
  BUY_PENDING:        { label: 'BUY: Pending (4/5)',            priority: 'P1', emoji: '🟡', side: 'BUY'   },
  SETUP_A_V2:         { label: 'WATCH: Setup A (RSI Rebound)',  priority: 'P2', emoji: '🔵', side: 'WATCH' },
  OVERSOLD_WATCH:     { label: 'WATCH: Oversold (>EMA200)',     priority: 'P2', emoji: '🔵', side: 'WATCH' },
  REVERSAL_WATCH:     { label: 'WATCH: Reversal',               priority: 'P2', emoji: '🟣', side: 'WATCH' },
  OVERBOUGHT_TRAIL:   { label: 'RISK: Overbought (>=70)',       priority: 'P3', emoji: '🟠', side: 'RISK'  },
  MOMENTUM_FADING:    { label: 'RISK: Momentum Fading',         priority: 'P3', emoji: '⚪', side: 'RISK'  },
  OVERSOLD_DOWNTREND: { label: 'RISK: Oversold in Downtrend',   priority: 'P3', emoji: '🔴', side: 'RISK'  },
  SELL_SIGNAL:        { label: 'SELL: Death Cross',             priority: 'P3', emoji: '🔴', side: 'SELL'  },
  NORMAL:             { label: 'Normal (Hold)',                 priority: '',   emoji: '',   side: 'NONE'  },
  NO_DATA:            { label: 'N/A (ไม่มีข้อมูล)',             priority: '',   emoji: '',   side: 'NONE'  }
};

/* ============================================================================
 * โครงสร้างผลลัพธ์ว่าง (ใช้เมื่อดึงข้อมูลไม่ได้ หรือข้อมูลไม่พอ)
 * ============================================================================ */

function createEmptySignal_() {
  return {
    code: 'NO_DATA',
    label: SIGNAL_META.NO_DATA.label,
    priority: '',
    side: 'NONE',
    emoji: '',
    suppressed: false,
    isReentry: false,

    trend: 'N/A',
    closeUsed: null,
    barDate: '',
    droppedLiveBar: false,

    rsi: null,
    ema20: null,
    ema50: null,
    ema200: null,
    macdLine: null,
    signalLine: null,
    macdHist: null,
    macdHistPrev: null,
    atr: null,
    volRatio: null,

    bbState: 'N/A',
    bbUpper: null,
    bbMiddle: null,
    bbLower: null,

    sl: null,
    tp: null,
    slPct: null,
    tpPct: null,

    score: null,
    scorePassed: [],
    scoreMissing: [],

    gcStatus: '',
    gcConfirmed: false,
    gcGapPct: null,

    isBuyAlert: false,
    isWatchAlert: false,
    isSellAlert: false
  };
}

/* ============================================================================
 * คำนวณ Indicator ทุกเส้นในครั้งเดียว (Output.gs ใช้ฟังก์ชันนี้วาดกราฟด้วย)
 * ============================================================================ */

function computeIndicatorSeries_(data) {
  var closes = data.closes;
  var macd = calculateMACDSeries_(closes, CONFIG.MACD_FAST, CONFIG.MACD_SLOW, CONFIG.MACD_SIGNAL);
  var bb = calculateBBSeries_(closes, CONFIG.BB_PERIOD, CONFIG.BB_STDDEV);

  return {
    ema20: calculateEMASeries_(closes, CONFIG.EMA_SHORT),
    ema50: calculateEMASeries_(closes, CONFIG.EMA_MID),
    ema200: calculateEMASeries_(closes, CONFIG.EMA_LONG),
    rsi: calculateWilderRSISeries_(closes, CONFIG.RSI_PERIOD),
    macdLine: macd.line,
    signalLine: macd.signal,
    macdHist: macd.hist,
    bbUpper: bb.upper,
    bbMiddle: bb.middle,
    bbLower: bb.lower,
    bbWidth: bb.bandwidth,
    atr: calculateWilderATRSeries_(data.highs, data.lows, closes, CONFIG.ATR_PERIOD),
    volSma: calculateSMASeries_(data.volumes, CONFIG.VOL_SMA_PERIOD)
  };
}

/* ============================================================================
 * วิเคราะห์สัญญาณหลัก
 * data         = ข้อมูลแท่งที่ปิดแล้ว (ผ่าน dropInProgressBar_ มาแล้ว)
 * currentPrice = ราคาล่าสุด ใช้คำนวณ SL / TP
 * position     = 'HOLDING' หรือ 'SOLD'
 * ============================================================================ */

function analyzeTechnicalSignals_(data, currentPrice, position) {
  var sig = createEmptySignal_();
  if (!data || !data.closes || data.closes.length < CONFIG.MACD_SLOW + CONFIG.MACD_SIGNAL + 2) {
    return sig;
  }

  var s = computeIndicatorSeries_(data);
  var i = data.closes.length - 1;
  var close = data.closes[i];
  var price = isNum_(currentPrice) ? currentPrice : close;

  var e20 = s.ema20[i];
  var e50 = s.ema50[i];
  var e200 = s.ema200[i];
  var rsi = s.rsi[i];
  var hist = s.macdHist[i];
  var histPrev = s.macdHist[i - 1];
  var bbU = s.bbUpper[i];
  var bbM = s.bbMiddle[i];
  var bbL = s.bbLower[i];
  var atr = s.atr[i];
  var volRatio = (isNum_(s.volSma[i]) && s.volSma[i] > 0) ? data.volumes[i] / s.volSma[i] : null;

  // ---------- Trend และ BB ----------
  var trend = determineTrend_(close, e20, e50, e200);
  var bbState = 'N/A';
  if (isNum_(bbU) && isNum_(bbM) && isNum_(bbL)) {
    if (close > bbU) bbState = 'Break Upper';
    else if (close < bbL) bbState = 'Break Lower';
    else if (close >= bbM) bbState = 'Upper Half';
    else bbState = 'Lower Half';
  }

  // ---------- Confluence Score 5 เกณฑ์ ----------
  var trendAligned = isNum_(e20) && isNum_(e50) && close > e50 && e20 > e50 &&
                     (isNum_(e200) ? e50 > e200 : true);

  var checks = [
    { name: 'Trend',         ok: trendAligned },
    { name: 'RSI 50-70',     ok: isNum_(rsi) && rsi >= CONFIG.SCORE_RSI_MIN && rsi < CONFIG.SCORE_RSI_MAX },
    { name: 'MACD Hist+↑',   ok: isNum_(hist) && isNum_(histPrev) && hist > 0 && hist > histPrev },
    { name: 'BB Upper Half', ok: isNum_(bbM) && close >= bbM },
    { name: 'Vol>=' + CONFIG.SCORE_VOL_MIN + 'x', ok: isNum_(volRatio) && volRatio >= CONFIG.SCORE_VOL_MIN }
  ];

  var score = 0;
  var passed = [];
  var missing = [];
  for (var c = 0; c < checks.length; c++) {
    if (checks[c].ok) { score++; passed.push(checks[c].name); }
    else { missing.push(checks[c].name); }
  }

  // ---------- Golden Cross / Death Cross ----------
  var gc = detectGoldenCross_(s.ema50, s.ema200);
  var deathCross = detectDeathCross_(s.ema50, s.ema200, CONFIG.SETUP_LOOKBACK_BARS);

  // ---------- Setup A V2: RSI เคยลง <= 35 แล้วตัดกลับขึ้น + Hist เริ่มกลับตัว ----------
  var trig = CONFIG.SETUP_A_RSI_TRIGGER;
  var dipped = false;
  for (var k = 1; k <= CONFIG.SETUP_LOOKBACK_BARS; k++) {
    var r = s.rsi[i - k];
    if (isNum_(r) && r <= trig) { dipped = true; break; }
  }
  var histRising = isNum_(hist) && isNum_(histPrev) && hist > histPrev;
  var aboveE200 = isNum_(e200) && close > e200;
  var belowE200 = isNum_(e200) && close <= e200;
  var setupA = aboveE200 && isNum_(rsi) && rsi > trig && dipped && histRising;

  // ---------- จัดประเภทสัญญาณ (ตรวจตามลำดับ เจออันแรกที่เข้าเงื่อนไขแล้วหยุด) ----------
  var code = 'NORMAL';
  if (deathCross) {
    code = 'SELL_SIGNAL';
  } else if (score === 5) {
    code = 'BUY_CONFIRMED';
  } else if (score === 4 && trendAligned) {
    code = 'BUY_PENDING';
  } else if (setupA) {
    code = 'SETUP_A_V2';
  } else if (isNum_(rsi) && rsi >= CONFIG.OVERBOUGHT) {
    code = 'OVERBOUGHT_TRAIL';
  } else if (isNum_(rsi) && rsi <= trig && aboveE200) {
    code = 'OVERSOLD_WATCH';
  } else if (isNum_(rsi) && rsi <= trig && belowE200) {
    code = 'OVERSOLD_DOWNTREND';
  } else if (belowE200 && isNum_(hist) && hist > 0 && histRising) {
    code = 'REVERSAL_WATCH';
  } else if (isNum_(e50) && close > e50 && (isNum_(e200) ? e50 > e200 : true) && isNum_(hist) && hist < 0) {
    code = 'MOMENTUM_FADING';
  }

  var meta = SIGNAL_META[code];
  var priority = meta.priority;
  var label = meta.label;
  var suppressed = false;
  var isReentry = false;

  // หุ้นที่ขายแล้ว: แจ้งเฉพาะ P1/P2 (โอกาสซื้อกลับ) ส่วน P3 ไม่ต้องแจ้งเพราะไม่ได้ถืออยู่
  if (position === 'SOLD') {
    if (priority === 'P3') {
      suppressed = true;
      priority = '';
    } else if (priority === 'P1' || priority === 'P2') {
      isReentry = true;
      label = 'RE-ENTRY | ' + label;
    } else if (code === 'NORMAL') {
      label = 'Normal (Sold)';
    }
  }

  if (gc.status === 'CONFIRMED') label += ' + GC✓';

  // ---------- SL / TP (สูตรเดิม: SL = ราคา - 1.5×ATR, TP = +2R) ----------
  var sl = null, tp = null, slPct = null, tpPct = null;
  if (isNum_(atr) && atr > 0 && isNum_(price) && price > 0) {
    sl = price - CONFIG.SL_ATR_MULT * atr;
    var risk = price - sl;
    tp = price + CONFIG.TP_R_MULT * risk;
    slPct = (sl - price) / price * 100;
    tpPct = (tp - price) / price * 100;
  }

  // ---------- บันทึกผลลง sig ----------
  sig.code = code;
  sig.label = label;
  sig.priority = priority;
  sig.side = meta.side;
  sig.emoji = meta.emoji;
  sig.suppressed = suppressed;
  sig.isReentry = isReentry;

  sig.trend = trend;
  sig.closeUsed = round_(close, 4);
  sig.barDate = data.dates[i];
  sig.droppedLiveBar = !!data.droppedLiveBar;

  sig.rsi = round_(rsi, 2);
  sig.ema20 = round_(e20, 4);
  sig.ema50 = round_(e50, 4);
  sig.ema200 = round_(e200, 4);
  sig.macdLine = round_(s.macdLine[i], 4);
  sig.signalLine = round_(s.signalLine[i], 4);
  sig.macdHist = round_(hist, 4);
  sig.macdHistPrev = round_(histPrev, 4);
  sig.atr = round_(atr, 4);
  sig.volRatio = round_(volRatio, 2);

  sig.bbState = bbState;
  sig.bbUpper = round_(bbU, 4);
  sig.bbMiddle = round_(bbM, 4);
  sig.bbLower = round_(bbL, 4);

  sig.sl = round_(sl, 2);
  sig.tp = round_(tp, 2);
  sig.slPct = round_(slPct, 2);
  sig.tpPct = round_(tpPct, 2);

  sig.score = score;
  sig.scorePassed = passed;
  sig.scoreMissing = missing;

  sig.gcStatus = gc.status;
  sig.gcConfirmed = gc.status === 'CONFIRMED';
  sig.gcGapPct = round_(gc.gapPct, 2);

  // ฟิลด์เดิม เพื่อให้หน้าเว็บเดิมยังใช้งานได้
  sig.isBuyAlert = priority === 'P1';
  sig.isWatchAlert = priority === 'P2';
  sig.isSellAlert = priority === 'P3';

  return sig;
}

/* ============================================================================
 * Trend Status
 * ============================================================================ */

function determineTrend_(close, e20, e50, e200) {
  if (!isNum_(e50)) return 'N/A';

  if (!isNum_(e200)) {
    // หุ้นที่มีข้อมูลไม่ถึง 200 วัน
    if (close > e50) return (isNum_(e20) && e20 > e50) ? 'Uptrend (<200D data)' : 'Above EMA50';
    return 'Below EMA50';
  }

  if (close > e50 && isNum_(e20) && e20 > e50 && e50 > e200) return 'Strong Uptrend';
  if (close > e200 && close > e50) return 'Uptrend';
  if (close > e200 && close <= e50) return 'Pullback (<EMA50)';
  if (close <= e200 && close > e50) return 'Recovery (<EMA200)';
  return 'Downtrend';
}

/* ============================================================================
 * Golden Cross แบบยืนยัน / Death Cross
 * ============================================================================ */

function detectGoldenCross_(ema50, ema200) {
  var out = { status: '', barsSince: null, gapPct: null };
  var last = ema50.length - 1;
  if (!isNum_(ema50[last]) || !isNum_(ema200[last]) || ema200[last] === 0) return out;

  out.gapPct = (ema50[last] - ema200[last]) / ema200[last] * 100;

  var stop = Math.max(1, last - CONFIG.GC_RECENT_BARS + 1);
  var crossIdx = -1;
  for (var k = last; k >= stop; k--) {
    if (!isNum_(ema50[k]) || !isNum_(ema200[k]) || !isNum_(ema50[k - 1]) || !isNum_(ema200[k - 1])) continue;
    if (ema50[k - 1] <= ema200[k - 1] && ema50[k] > ema200[k]) { crossIdx = k; break; }
  }
  if (crossIdx === -1) return out;

  // ต้องยืนเหนือ EMA200 ทุกแท่งนับตั้งแต่วันที่ตัดขึ้น
  for (var j = crossIdx; j <= last; j++) {
    if (ema50[j] <= ema200[j]) return out;
  }

  var barsAbove = last - crossIdx + 1;
  out.barsSince = barsAbove;
  out.status = (barsAbove >= CONFIG.GC_CONFIRM_BARS && out.gapPct >= CONFIG.GC_MIN_GAP_PCT)
    ? 'CONFIRMED' : 'PENDING';
  return out;
}

function detectDeathCross_(ema50, ema200, lookback) {
  var last = ema50.length - 1;
  var stop = Math.max(1, last - lookback + 1);
  for (var k = last; k >= stop; k--) {
    if (!isNum_(ema50[k]) || !isNum_(ema200[k]) || !isNum_(ema50[k - 1]) || !isNum_(ema200[k - 1])) continue;
    if (ema50[k - 1] >= ema200[k - 1] && ema50[k] < ema200[k]) {
      // ต้องยังอยู่ใต้ EMA200 จนถึงแท่งล่าสุด
      for (var j = k; j <= last; j++) {
        if (ema50[j] >= ema200[j]) return false;
      }
      return true;
    }
  }
  return false;
}

/* ============================================================================
 * Cooldown: สัญญาณเดิมของหุ้นตัวเดิม ไม่แจ้งซ้ำภายใน ALERT_COOLDOWN_DAYS วัน
 * เก็บประวัติไว้ใน Script Properties (key: ALERT_LOG)
 * ============================================================================ */

function applyAlertCooldown_(results) {
  var props = PropertiesService.getScriptProperties();
  var log = {};
  try {
    log = JSON.parse(props.getProperty('ALERT_LOG') || '{}');
  } catch (e) {
    log = {};
  }

  var now = Date.now();
  var dayMs = 24 * 60 * 60 * 1000;
  // หักเผื่อ 1 ชั่วโมง เพราะ Trigger แต่ละรอบอาจเริ่มคลาดเคลื่อนได้หลายนาที
  var cooldownMs = CONFIG.ALERT_COOLDOWN_DAYS * dayMs - 60 * 60 * 1000;

  // ลบประวัติที่เก่ากว่า 30 วัน เพื่อไม่ให้ข้อมูลใหญ่เกินขีดจำกัด
  for (var key in log) {
    if (log.hasOwnProperty(key) && now - log[key] > 30 * dayMs) delete log[key];
  }

  for (var i = 0; i < results.length; i++) {
    var r = results[i];
    r.isNewAlert = false;
    if (!r.sig || !r.sig.priority) continue;

    var k = r.ticker + '|' + r.sig.code;
    var lastAt = log[k];
    if (!lastAt || (now - lastAt) >= cooldownMs) {
      r.isNewAlert = true;
      log[k] = now;
    }
  }

  props.setProperty('ALERT_LOG', JSON.stringify(log));
}

// เมนู 5: ล้างประวัติแจ้งเตือน (รอบถัดไปจะแจ้งทุกสัญญาณใหม่หมด)
function resetAlertCooldown() {
  PropertiesService.getScriptProperties().deleteProperty('ALERT_LOG');
  var msg = 'ล้างประวัติแจ้งเตือนเรียบร้อยแล้ว\nการสแกนรอบถัดไปจะแจ้งเตือนทุกสัญญาณที่เข้าเงื่อนไข';
  try {
    SpreadsheetApp.getUi().alert(msg);
  } catch (e) {
    Logger.log(msg);
  }
}

/* ============================================================================
 * สูตร Indicator (มาตรฐาน)
 * ============================================================================ */

function calculateSMASeries_(values, period) {
  var out = [];
  var sum = 0;
  for (var i = 0; i < values.length; i++) {
    var v = Number(values[i]) || 0;
    sum += v;
    if (i >= period) sum -= (Number(values[i - period]) || 0);
    out.push(i >= period - 1 ? sum / period : null);
  }
  return out;
}

// EMA: เริ่มด้วยค่า SMA ของ period แรก แล้วใช้ k = 2/(period+1)
// รองรับข้อมูลที่มีค่า null นำหน้า (เช่น MACD Line)
function calculateEMASeries_(values, period) {
  var out = [];
  var k = 2 / (period + 1);
  var started = false;
  var count = 0;
  var sum = 0;

  for (var i = 0; i < values.length; i++) {
    var v = values[i];
    if (!isNum_(v)) {
      out.push(started ? out[i - 1] : null);
      continue;
    }
    if (!started) {
      sum += v;
      count++;
      if (count === period) {
        started = true;
        out.push(sum / period);
      } else {
        out.push(null);
      }
    } else {
      out.push(v * k + out[i - 1] * (1 - k));
    }
  }
  return out;
}

// RSI แบบ Wilder (Welles Wilder smoothing)
function calculateWilderRSISeries_(closes, period) {
  var out = [];
  for (var x = 0; x < closes.length; x++) out.push(null);
  if (closes.length <= period) return out;

  var gain = 0, loss = 0;
  for (var i = 1; i <= period; i++) {
    var d = closes[i] - closes[i - 1];
    if (d > 0) gain += d; else loss -= d;
  }
  var avgG = gain / period;
  var avgL = loss / period;
  out[period] = rsiFromAvg_(avgG, avgL);

  for (var j = period + 1; j < closes.length; j++) {
    var diff = closes[j] - closes[j - 1];
    var g = diff > 0 ? diff : 0;
    var l = diff < 0 ? -diff : 0;
    avgG = (avgG * (period - 1) + g) / period;
    avgL = (avgL * (period - 1) + l) / period;
    out[j] = rsiFromAvg_(avgG, avgL);
  }
  return out;
}

function rsiFromAvg_(avgG, avgL) {
  if (avgL === 0) return avgG === 0 ? 50 : 100;
  var rs = avgG / avgL;
  return 100 - (100 / (1 + rs));
}

function calculateMACDSeries_(closes, fastPeriod, slowPeriod, signalPeriod) {
  var fast = calculateEMASeries_(closes, fastPeriod);
  var slow = calculateEMASeries_(closes, slowPeriod);
  var line = [];
  for (var i = 0; i < closes.length; i++) {
    line.push(isNum_(fast[i]) && isNum_(slow[i]) ? fast[i] - slow[i] : null);
  }
  var signal = calculateEMASeries_(line, signalPeriod);
  var hist = [];
  for (var j = 0; j < closes.length; j++) {
    hist.push(isNum_(line[j]) && isNum_(signal[j]) ? line[j] - signal[j] : null);
  }
  return { line: line, signal: signal, hist: hist };
}

// Bollinger Bands (ส่วนเบี่ยงเบนมาตรฐานแบบ Population เหมือน TradingView)
function calculateBBSeries_(closes, period, stdDevMult) {
  var middle = calculateSMASeries_(closes, period);
  var upper = [], lower = [], bandwidth = [];

  for (var i = 0; i < closes.length; i++) {
    if (!isNum_(middle[i])) {
      upper.push(null); lower.push(null); bandwidth.push(null);
      continue;
    }
    var mean = middle[i];
    var sq = 0;
    for (var k = i - period + 1; k <= i; k++) {
      sq += Math.pow(closes[k] - mean, 2);
    }
    var sd = Math.sqrt(sq / period);
    var u = mean + stdDevMult * sd;
    var l = mean - stdDevMult * sd;
    upper.push(u);
    lower.push(l);
    bandwidth.push(mean !== 0 ? (u - l) / mean * 100 : null);
  }
  return { upper: upper, middle: middle, lower: lower, bandwidth: bandwidth };
}

// ATR แบบ Wilder
function calculateWilderATRSeries_(highs, lows, closes, period) {
  var n = closes.length;
  var out = [];
  for (var x = 0; x < n; x++) out.push(null);
  if (n <= period) return out;

  var tr = [highs[0] - lows[0]];
  for (var i = 1; i < n; i++) {
    tr.push(Math.max(
      highs[i] - lows[i],
      Math.abs(highs[i] - closes[i - 1]),
      Math.abs(lows[i] - closes[i - 1])
    ));
  }

  var sum = 0;
  for (var j = 1; j <= period; j++) sum += tr[j];
  out[period] = sum / period;

  for (var k = period + 1; k < n; k++) {
    out[k] = (out[k - 1] * (period - 1) + tr[k]) / period;
  }
  return out;
}

/* ============================================================================
 * ฟังก์ชันช่วย
 * ============================================================================ */

function isNum_(v) {
  return v !== null && v !== undefined && typeof v === 'number' && !isNaN(v) && isFinite(v);
}

function round_(v, digits) {
  if (!isNum_(v)) return null;
  var f = Math.pow(10, digits);
  return Math.round(v * f) / f;
}