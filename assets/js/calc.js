/* camohit.in calculators — income tax (old vs new), GST, HRA.
   Rules for FY 2026-27 (Tax Year 2026-27) and FY 2025-26; estimates only. Reviewed 2 Dec 2026. */
(function () {
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var num = function (id) { var el = document.getElementById(id); if (!el) return 0; var v = parseFloat(String(el.value).replace(/[^0-9.]/g, '')); return isFinite(v) && v > 0 ? v : 0; };
  var inr = function (n) { n = Math.round(n); return '₹' + n.toLocaleString('en-IN'); };
  function seg(groupSel, onChange) {
    var g = $(groupSel); if (!g) return function () { return null; };
    g.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      Array.prototype.forEach.call(g.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      onChange();
    });
    return function () { var b = g.querySelector('[aria-pressed="true"]'); return b ? b.getAttribute('data-v') : null; };
  }

  /* ================= INCOME TAX ================= */
  var TAX = {
    slabsNew: [[400000, 0], [800000, .05], [1200000, .10], [1600000, .15], [2000000, .20], [2400000, .25], [Infinity, .30]],
    slabsOld: function (age) {
      var exempt = age === 'super' ? 500000 : age === 'senior' ? 300000 : 250000;
      var s = [[exempt, 0]];
      if (exempt < 500000) s.push([500000, .05]);
      s.push([1000000, .20], [Infinity, .30]);
      return s;
    }
  };
  function slabTax(income, slabs) {
    var tax = 0, prev = 0;
    for (var i = 0; i < slabs.length; i++) {
      var top = slabs[i][0], rate = slabs[i][1];
      if (income > prev) tax += (Math.min(income, top) - prev) * rate;
      prev = top;
    }
    return tax;
  }
  function surchargeRate(inc, regime) {
    if (inc > 50000000) return regime === 'new' ? .25 : .37;
    if (inc > 20000000) return .25;
    if (inc > 10000000) return .15;
    if (inc > 5000000) return .10;
    return 0;
  }
  // tax after rebate, before surcharge
  function baseTax(inc, regime, age) {
    if (regime === 'new') {
      var t = slabTax(inc, TAX.slabsNew), rebate = 0, relief = 0;
      if (inc <= 1200000) rebate = Math.min(t, 60000);
      else if (t > inc - 1200000) relief = t - (inc - 1200000); // marginal relief near ₹12 lakh
      return { tax: t, rebate: rebate, relief: relief, net: t - rebate - relief };
    }
    var t2 = slabTax(inc, TAX.slabsOld(age)), r2 = inc <= 500000 ? Math.min(t2, 12500) : 0;
    return { tax: t2, rebate: r2, relief: 0, net: t2 - r2 };
  }
  function withSurcharge(inc, regime, age) {
    var b = baseTax(inc, regime, age), r = surchargeRate(inc, regime), sur = b.net * r;
    if (r > 0) { // marginal relief on surcharge
      var th = inc > 50000000 ? 50000000 : inc > 20000000 ? 20000000 : inc > 10000000 ? 10000000 : 5000000;
      var atTh = baseTax(th, regime, age).net * (1 + surchargeRate(th, regime));
      var cap = atTh + (inc - th);
      if (b.net + sur > cap) sur = Math.max(0, cap - b.net);
    }
    var cess = (b.net + sur) * .04;
    return { tax: b.tax, rebate: b.rebate, relief: b.relief, sur: sur, cess: cess, total: Math.round(b.net + sur + cess) };
  }
  window.TaxCalc = { slabTax: slabTax, withSurcharge: withSurcharge, TAX: TAX };

  var itRoot = $('#it-calc');
  if (itRoot) {
    var getAge = seg('#it-age', run), getSal = seg('#it-sal', run);
    Array.prototype.forEach.call(itRoot.querySelectorAll('input'), function (i) { i.addEventListener('input', run); });
    function run() {
      var age = getAge() || 'below', salaried = (getSal() || 'yes') === 'yes';
      var salary = num('it-salary'), other = num('it-other');
      var gross = salary + other;
      var c80 = Math.min(num('it-80c'), 150000), d80 = num('it-80d'), hl = Math.min(num('it-hl'), 200000), hra = num('it-hra'), nps = Math.min(num('it-nps'), 50000), oth = num('it-othded');
      var stdOld = salaried ? Math.min(50000, salary) : 0, stdNew = salaried ? Math.min(75000, salary) : 0;
      var dedOld = c80 + d80 + hl + hra + nps + oth;
      var tiOld = Math.max(0, gross - stdOld - dedOld), tiNew = Math.max(0, gross - stdNew);
      var o = withSurcharge(tiOld, 'old', age), n = withSurcharge(tiNew, 'new', age);
      $('#it-old').textContent = inr(o.total); $('#it-new').textContent = inr(n.total);
      var bo = $('#box-old'), bn = $('#box-new');
      bo.classList.toggle('best', o.total < n.total); bn.classList.toggle('best', n.total <= o.total);
      $('#pill-old').style.display = o.total < n.total ? 'inline-block' : 'none';
      $('#pill-new').style.display = n.total <= o.total ? 'inline-block' : 'none';
      var v = $('#it-verdict');
      if (!gross) v.innerHTML = 'Enter your income to compare both regimes.';
      else if (o.total === n.total) v.innerHTML = 'Both regimes give the <b>same tax</b>. The new regime needs no proofs, so it is usually simpler.';
      else {
        var better = n.total < o.total ? 'new' : 'old', save = Math.abs(o.total - n.total);
        v.innerHTML = 'The <b>' + better + ' regime</b> saves you <b>' + inr(save) + '</b> a year (≈ ' + inr(save / 12) + ' a month).' +
          (better === 'old' ? ' Keep proofs for every deduction you claimed.' : '');
      }
      var rows = [
        ['Gross income', gross, gross],
        ['Standard deduction', -stdOld, -stdNew],
        ['Deductions & HRA', -dedOld, 0],
        ['Taxable income', tiOld, tiNew, 'b'],
        ['Tax on slabs', o.tax, n.tax],
        ['Rebate / marginal relief', -(o.rebate + o.relief), -(n.rebate + n.relief)],
        ['Surcharge', o.sur, n.sur],
        ['Health & education cess (4%)', o.cess, n.cess],
        ['Total tax payable', o.total, n.total, 'tot']
      ];
      $('#it-break').innerHTML = '<tr><th>Item</th><th>Old</th><th>New</th></tr>' + rows.map(function (r) {
        var f = function (x) { return (x < 0 ? '− ' : '') + inr(Math.abs(x)); };
        return '<tr class="' + (r[3] || '') + '"><td>' + (r[3] === 'b' ? '<b>' + r[0] + '</b>' : r[0]) + '</td><td>' + f(r[1]) + '</td><td>' + f(r[2]) + '</td></tr>';
      }).join('');
    }
    run();
  }

  /* ================= GST ================= */
  var gstRoot = $('#gst-calc');
  if (gstRoot) {
    var getMode = seg('#gst-mode', runG), getSupply = seg('#gst-supply', runG), getRate = seg('#gst-rate', function () { $('#gst-custom').value = ''; runG(); });
    Array.prototype.forEach.call(gstRoot.querySelectorAll('input'), function (i) { i.addEventListener('input', runG); });
    function runG() {
      var amt = num('gst-amt'), custom = parseFloat($('#gst-custom').value);
      var rate = isFinite(custom) && custom >= 0 && $('#gst-custom').value !== '' ? custom : parseFloat(getRate() || '18');
      var base, gst;
      if ((getMode() || 'add') === 'add') { base = amt; gst = amt * rate / 100; }
      else { base = amt * 100 / (100 + rate); gst = amt - base; }
      var total = base + gst, intra = (getSupply() || 'intra') === 'intra';
      $('#g-base').textContent = inr(base); $('#g-gst').textContent = inr(gst); $('#g-total').textContent = inr(total);
      $('#g-rate').textContent = rate + '%';
      $('#g-split').innerHTML = intra
        ? '<tr><td>CGST @ ' + rate / 2 + '%</td><td>' + inr(gst / 2) + '</td></tr><tr><td>SGST @ ' + rate / 2 + '%</td><td>' + inr(gst / 2) + '</td></tr>'
        : '<tr><td>IGST @ ' + rate + '%</td><td>' + inr(gst) + '</td></tr>';
    }
    runG();
  }

  /* ================= HRA ================= */
  var hraRoot = $('#hra-calc');
  if (hraRoot) {
    var getFy = seg('#hra-fy', runH), getPer = seg('#hra-per', runH);
    Array.prototype.forEach.call(hraRoot.querySelectorAll('input,select'), function (i) { i.addEventListener('input', runH); i.addEventListener('change', runH); });
    var NEW_METRO = ['ahmedabad', 'bengaluru', 'hyderabad', 'pune'];
    function runH() {
      var mult = (getPer() || 'month') === 'month' ? 12 : 1;
      var basic = num('hra-basic') * mult, hra = num('hra-recv') * mult, rent = num('hra-rent') * mult;
      var city = $('#hra-city').value, fy = getFy() || '2627';
      var metro = ['mumbai', 'delhi', 'kolkata', 'chennai'].indexOf(city) > -1 || (fy === '2627' && NEW_METRO.indexOf(city) > -1);
      var pct = metro ? .5 : .4;
      var a = hra, b = Math.max(0, rent - .1 * basic), c = pct * basic;
      var ex = Math.min(a, b, c);
      $('#h-ex').textContent = inr(ex); $('#h-tax').textContent = inr(Math.max(0, hra - ex));
      $('#h-pct').textContent = (pct * 100) + '% of basic (' + (metro ? 'metro' : 'non-metro') + ')';
      var lim = [['Actual HRA received', a], ['Rent paid − 10% of basic', b], [(pct * 100) + '% of basic salary', c]];
      var mn = Math.min(a, b, c);
      $('#h-break').innerHTML = lim.map(function (l) { return '<tr' + (l[1] === mn ? ' class="tot"' : '') + '><td>' + l[0] + '</td><td>' + inr(l[1]) + (l[1] === mn ? ' ✓' : '') + '</td></tr>'; }).join('');
      var cn = $('#h-city-note');
      if (cn) cn.style.display = (NEW_METRO.indexOf(city) > -1 && fy === '2627') ? 'block' : 'none';
    }
    runH();
  }
})();
