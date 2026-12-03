/* Compliance due-date engine for camohit.in
   Regular statutory due dates (India). Government can extend any date by notification.
   Last reviewed: 2 December 2026. */
(function (w) {
  var M = function (m) { return m; }; // months are 1-12
  var ALL = [1,2,3,4,5,6,7,8,9,10,11,12];
  var QTR_NEXT = [1,4,7,10];
  // cat: gst | it | tds | roc
  var RULES = [
    // ---- GST ----
    { cat:'gst', title:'GSTR-1 (monthly filers)', who:'Outward supplies for the previous month', day:11, months:ALL },
    { cat:'gst', title:'GSTR-3B & GST payment (monthly filers)', who:'Summary return and tax payment for the previous month', day:20, months:ALL },
    { cat:'gst', title:'GSTR-1 / IFF — QRMP quarterly', who:'Quarterly filers, for the quarter just ended', day:13, months:QTR_NEXT },
    { cat:'gst', title:'GSTR-3B — QRMP quarterly (Gujarat)', who:'22nd for Gujarat and other notified states; 24th for the rest', day:22, months:QTR_NEXT },
    { cat:'gst', title:'PMT-06 — QRMP monthly tax payment', who:'Tax for the 1st and 2nd month of the quarter', day:25, months:[2,3,5,6,8,9,11,12] },
    { cat:'gst', title:'CMP-08 — composition dealers', who:'Quarterly tax statement for the quarter just ended', day:18, months:QTR_NEXT },
    { cat:'gst', title:'GSTR-4 — composition annual return', who:'For the financial year just ended', day:30, months:[4] },
    { cat:'gst', title:'GSTR-9 / 9C — GST annual return', who:'For the previous financial year (turnover-based)', day:31, months:[12] },
    // ---- Income tax ----
    { cat:'it', title:'Advance tax — 1st instalment (15%)', who:'Individuals and businesses with tax above ₹10,000', day:15, months:[6] },
    { cat:'it', title:'Advance tax — 2nd instalment (45%)', who:'Cumulative 45% of estimated tax', day:15, months:[9] },
    { cat:'it', title:'Advance tax — 3rd instalment (75%)', who:'Cumulative 75% of estimated tax', day:15, months:[12] },
    { cat:'it', title:'Advance tax — final instalment (100%)', who:'Also the due date for presumptive-tax payers', day:15, months:[3] },
    { cat:'it', title:'ITR-1 / ITR-2 — salaried & capital gains', who:'Individuals and HUFs not liable to audit', day:31, months:[7] },
    { cat:'it', title:'ITR-3 / ITR-4 — business, no audit', who:'Non-audit business and professional income', day:31, months:[8] },
    { cat:'it', title:'Tax audit report', who:'Taxpayers liable to tax audit', day:30, months:[9] },
    { cat:'it', title:'ITR — audit cases', who:'Businesses and firms liable to tax audit', day:31, months:[10] },
    { cat:'it', title:'ITR — transfer pricing cases', who:'Taxpayers with international / specified transactions', day:30, months:[11] },
    { cat:'it', title:'Belated return', who:'Last date to file a missed return for the year', day:31, months:[12] },
    { cat:'it', title:'Revised return', who:'Last date to correct a filed return for the year', day:31, months:[3] },
    // ---- TDS ----
    { cat:'tds', title:'TDS / TCS deposit', who:'Tax deducted in the previous month', day:7, months:[1,2,3,5,6,7,8,9,10,11,12] },
    { cat:'tds', title:'TDS deposit for March', who:'Tax deducted in March', day:30, months:[4] },
    { cat:'tds', title:'TDS / TCS quarterly return', who:'Q1 (Apr–Jun)', day:31, months:[7] },
    { cat:'tds', title:'TDS / TCS quarterly return', who:'Q2 (Jul–Sep)', day:31, months:[10] },
    { cat:'tds', title:'TDS / TCS quarterly return', who:'Q3 (Oct–Dec)', day:31, months:[1] },
    { cat:'tds', title:'TDS / TCS quarterly return', who:'Q4 (Jan–Mar)', day:31, months:[5] },
    { cat:'tds', title:'Form 16 to employees', who:'Annual salary TDS certificate', day:15, months:[6] },
    // ---- ROC / MCA ----
    { cat:'roc', title:'MSME-1 — dues to MSME suppliers', who:'Half-year ended March', day:30, months:[4] },
    { cat:'roc', title:'MSME-1 — dues to MSME suppliers', who:'Half-year ended September', day:31, months:[10] },
    { cat:'roc', title:'LLP Form 11 — annual return', who:'Every LLP', day:30, months:[5] },
    { cat:'roc', title:'DPT-3 — return of deposits', who:'Companies, as on 31 March', day:30, months:[6] },
    { cat:'roc', title:'DIR-3 KYC — director KYC', who:'Every director with a DIN', day:30, months:[9] },
    { cat:'roc', title:'ADT-1 — auditor appointment', who:'Within 15 days of the AGM (AGM on 30 Sep)', day:14, months:[10] },
    { cat:'roc', title:'AOC-4 — financial statements', who:'Within 30 days of the AGM (AGM on 30 Sep)', day:29, months:[10] },
    { cat:'roc', title:'LLP Form 8 — statement of accounts', who:'Every LLP', day:30, months:[10] },
    { cat:'roc', title:'MGT-7 / 7A — annual return', who:'Within 60 days of the AGM (AGM on 30 Sep)', day:28, months:[11] }
  ];
  var CATS = { gst:{ label:'GST', cls:'t-gst' }, it:{ label:'Income tax', cls:'t-it' }, tds:{ label:'TDS', cls:'t-tds' }, roc:{ label:'ROC', cls:'t-roc' } };
  var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var MONF = ['January','February','March','April','May','June','July','August','September','October','November','December'];

  function today() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function occurrences(from, months) {
    var out = [], end = new Date(from.getFullYear(), from.getMonth() + months, 1);
    for (var y = from.getFullYear(); y <= end.getFullYear(); y++) {
      RULES.forEach(function (r) {
        r.months.forEach(function (m) {
          var last = new Date(y, m, 0).getDate();
          var d = new Date(y, m - 1, Math.min(r.day, last));
          if (d >= new Date(from.getFullYear(), from.getMonth(), 1) && d < end) out.push({ date: d, r: r });
        });
      });
    }
    out.sort(function (a, b) { return a.date - b.date || a.r.cat.localeCompare(b.r.cat); });
    return out;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function gcal(o) {
    var d = o.date, n = new Date(d.getTime() + 864e5);
    var s = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
    var e = n.getFullYear() + pad(n.getMonth() + 1) + pad(n.getDate());
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('Due: ' + o.r.title) +
      '&dates=' + s + '/' + e + '&details=' + encodeURIComponent(o.r.who + '\n\nReminder from camohit.in — CA Mohit Sharma, Ahmedabad. Dates may be extended by notification.');
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
  function daysLeft(d) { return Math.round((d - today()) / 864e5); }
  function rowHTML(o, withCal) {
    var c = CATS[o.r.cat], dl = daysLeft(o.date), when = dl === 0 ? 'Due today' : dl === 1 ? 'Due tomorrow' : dl > 0 ? 'In ' + dl + ' days' : 'Passed';
    return '<div class="dl-row' + (dl < 0 ? ' past' : '') + '"><div class="dl-date"><b>' + o.date.getDate() + '</b><span>' + MON[o.date.getMonth()] + '</span></div>' +
      '<div class="dl-info"><b>' + esc(o.r.title) + '</b><span>' + esc(o.r.who) + ' · <span class="' + (dl >= 0 && dl <= 7 ? 'dl-soon' : '') + '">' + when + '</span></span></div>' +
      '<span class="dl-tag ' + c.cls + '">' + c.label + '</span>' +
      (withCal && dl >= 0 ? '<a class="gcal" href="' + gcal(o) + '" target="_blank" rel="noopener">+ Calendar</a>' : '') + '</div>';
  }
  function next(n, cats) {
    var t = today();
    return occurrences(t, 14).filter(function (o) { return o.date >= t && (!cats || cats.indexOf(o.r.cat) > -1); }).slice(0, n);
  }
  w.DueDates = { RULES: RULES, CATS: CATS, MONF: MONF, occurrences: occurrences, next: next, rowHTML: rowHTML, today: today, daysLeft: daysLeft };
})(window);
