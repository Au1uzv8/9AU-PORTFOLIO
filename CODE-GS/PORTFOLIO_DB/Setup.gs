/*** ============================================================
 *   Setup.gs — สร้างโครงสร้างฐานข้อมูล 7 แท็บ
 *   รันฟังก์ชัน installDatabase() เพียงครั้งเดียว
 *   ============================================================ */

const SCHEMA = {
  TRADES: [
    'id','date','group','side','ticker','shares','price',
    'commission','vat','secFee','tafFee','totalFee',
    'netUSD','fxRate','netTHB','note','createdAt'
  ],
  MARKET: [
    'ticker','price','low52','high52','peRatio','updatedAt'
  ],
  CASHFLOW: [
    'id','date','type','category','account','amountTHB','note','createdAt'
  ],
  ACCOUNTS: [
    'id','name','nameEn','type','currency','openingBalance','bank','active'
  ],
  SETTINGS: [
    'key','value','labelTh','labelEn','note'
  ],
  GROUPS: [
    'id','nameTh','nameEn','color','sort','active'
  ],
  SNAPSHOT: [
    'date','costTHB','marketTHB','pnlTHB','cashTHB','netWorthTHB','fxRate'
  ]
};

const SEED = {
  SETTINGS: [
    ['fxRate',              0,          'อัตราแลกเปลี่ยน',        'FX Rate',        'ดึงอัตโนมัติ'],
    ['commissionRate',      0.0015,     'อัตราค่านายหน้า',        'Commission',     '0.15%'],
    ['vatRate',             0.07,       'อัตราภาษีมูลค่าเพิ่ม',    'VAT',            '7%'],
    ['secFeeRate',          0.0000208,  'ค่าธรรมเนียมตลาด',       'SEC Fee',        '0.00208% เฉพาะขาย'],
    ['tafFeePerShare',      0.000166,   'ค่าธรรมเนียมการขาย',     'TAF Fee',        'ต่อหุ้น เฉพาะขาย'],
    ['tafFeeMin',           0.01,       'ค่าธรรมเนียมการขายขั้นต่ำ','TAF Minimum',   'ขั้นต่ำ 0.01 USD'],
    ['appName',             'Portfolio Dashboard','ชื่อระบบ',      'App Name',       ''],
    ['defaultLang',         'th',       'ภาษาเริ่มต้น',           'Default Lang',   'th หรือ en']
  ],
  GROUPS: [
    ['G1','เสถียร (เติบโตตามมูลค่าสินทรัพย์)','Core (NAV growth)','#2F81F7',1,true],
    ['G2','ดาวเทียม (เติบโตสูง ความเสี่ยงสูง)','Satellite (growth/risk)','#D29922',2,true],
    ['G3','ปันผลรายเดือน','Monthly Income','#A371F7',3,true]
  ],
  ACCOUNTS: [
    ['A1','เงินสด',           'Cash',            'cash',   'THB', 1700,  '-',            true],
    ['A2','บัญชีใช้จ่าย',      'Spending',        'bank',   'THB', 2241,  'SCB',          true],
    ['A3','เงินสำรองฉุกเฉิน',  'Emergency Fund',  'bank',   'THB', 5000,  'K Plus',       true],
    ['A4','บัญชีลงทุนสหรัฐ',   'US Investment',   'broker', 'USD', 0,     'Dime!',        true],
    ['A5','บัญชีเงินตราต่างประเทศ','Forex Account','broker','USD', 2700,  'XM',           true]
  ],
  CATEGORIES: [
    ['C1','โอนเข้าลงทุน','Transfer to Invest','out',1,true],
    ['C2','ถอนกำไร',     'Withdraw Profit',   'in', 2,true]
  ]
};

/** ฟังก์ชันหลัก — รันเพียงครั้งเดียว */
function installDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  Object.keys(SCHEMA).forEach(function (name) {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    sh.clear();
    const head = SCHEMA[name];
    sh.getRange(1, 1, 1, head.length).setValues([head]);
    sh.getRange(1, 1, 1, head.length)
      .setFontWeight('bold')
      .setBackground('#1A1F26')
      .setFontColor('#E6EDF3');
    sh.setFrozenRows(1);
  });

  // แท็บหมวดหมู่กระแสเงินสด (เปิดปลายให้แก้ไขเพิ่มได้)
  let cat = ss.getSheetByName('CATEGORIES');
  if (!cat) cat = ss.insertSheet('CATEGORIES');
  cat.clear();
  cat.getRange(1, 1, 1, 6)
     .setValues([['id','nameTh','nameEn','direction','sort','active']])
     .setFontWeight('bold').setBackground('#1A1F26').setFontColor('#E6EDF3');
  cat.setFrozenRows(1);

  writeSeed_(ss, 'SETTINGS',   SEED.SETTINGS);
  writeSeed_(ss, 'GROUPS',     SEED.GROUPS);
  writeSeed_(ss, 'ACCOUNTS',   SEED.ACCOUNTS);
  writeSeed_(ss, 'CATEGORIES', SEED.CATEGORIES);

  // ใส่สูตรอัตราแลกเปลี่ยนสด
  const st = ss.getSheetByName('SETTINGS');
  st.getRange('B2').setFormula('=GOOGLEFINANCE("CURRENCY:USDTHB")');

  // เตรียมแถวราคาตลาดจากรายชื่อเริ่มต้น
  seedMarket_(ss, ['QQQ','TSLA','SPGP','JEPI','QQQI','SCHD']);

  // ลบแท็บเปล่าที่ Google สร้างมาให้
  const blank = ss.getSheetByName('Sheet1') || ss.getSheetByName('ชีต1');
  if (blank && ss.getSheets().length > 1) ss.deleteSheet(blank);

ss.setActiveSheet(ss.getSheetByName('TRADES'));
  Logger.log('ติดตั้งฐานข้อมูลเรียบร้อยแล้ว — สร้างครบ 8 แท็บ');
}

function writeSeed_(ss, name, rows) {
  if (!rows.length) return;
  const sh = ss.getSheetByName(name);
  sh.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}

/** เติมสัญลักษณ์ใหม่ลงแท็บ MARKET พร้อมสูตรดึงราคา */
function seedMarket_(ss, tickers) {
  const sh = ss.getSheetByName('MARKET');
  const exist = sh.getLastRow() > 1
    ? sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().flat()
    : [];
  tickers.forEach(function (t) {
    if (!t || exist.indexOf(t) > -1) return;
    const r = sh.getLastRow() + 1;
    sh.getRange(r, 1).setValue(t);
    sh.getRange(r, 2).setFormula('=IFERROR(GOOGLEFINANCE(A' + r + ',"price"),"")');
    sh.getRange(r, 3).setFormula('=IFERROR(GOOGLEFINANCE(A' + r + ',"low52"),"")');
    sh.getRange(r, 4).setFormula('=IFERROR(GOOGLEFINANCE(A' + r + ',"high52"),"")');
    sh.getRange(r, 5).setFormula('=IFERROR(GOOGLEFINANCE(A' + r + ',"pe"),"")');
    sh.getRange(r, 6).setFormula('=NOW()');
    exist.push(t);
  });
}
