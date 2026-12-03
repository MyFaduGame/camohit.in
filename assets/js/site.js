/* camohit.in — shared behaviour */
(function () {
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  // header shadow on scroll
  var hdr = $('.hdr');
  var onScroll = function () { if (hdr) hdr.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // mobile menu
  var mb = $('.menu-btn'), nav = $('.nav');
  if (mb && nav) {
    mb.addEventListener('click', function () {
      var o = nav.classList.toggle('open');
      mb.setAttribute('aria-expanded', o);
      document.body.style.overflow = o ? 'hidden' : '';
    });
  }
  // services dropdown (click for touch/keyboard)
  $$('.nav-btn').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      var li = b.parentElement, o = li.classList.toggle('open');
      b.setAttribute('aria-expanded', o);
    });
  });
  document.addEventListener('click', function (e) {
    $$('.nav li.open').forEach(function (li) { if (!li.contains(e.target) && window.innerWidth > 1080) { li.classList.remove('open'); } });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { $$('.nav li.open').forEach(function (li) { li.classList.remove('open'); }); }
  });

  // single-page nav on home: close mobile menu after tapping a section link
  $$('.nav a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function () {
      if (nav && nav.classList.contains('open')) { nav.classList.remove('open'); if (mb) mb.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; }
    });
  });
  // on the home page, bottom-bar 'Enquire' scrolls to the form
  if (document.getElementById('enquiry') && document.getElementById('contact')) { $$('.mbar a.go').forEach(function (a) { a.setAttribute('href', '#contact'); }); }
  // scroll-spy: highlight the section in view
  var spy = $$('.nav a[data-spy]');
  if (spy.length && 'IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { spy.forEach(function (a) { if (a.getAttribute('data-spy') === e.target.id) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); }); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    spy.forEach(function (a) { var s = document.getElementById(a.getAttribute('data-spy')); if (s) so.observe(s); });
  }

  // reveal on scroll
  var rv = $$('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: .08, rootMargin: '0px 0px -40px 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else { rv.forEach(function (el) { el.classList.add('in'); }); }

  // year
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // next deadlines widget
  var nd = $('#next-dl');
  if (nd && window.DueDates) {
    nd.innerHTML = DueDates.next(+(nd.getAttribute('data-n') || 4)).map(function (o) { return DueDates.rowHTML(o, false); }).join('');
  }
  var nf = $('[data-next-one]');
  if (nf && window.DueDates) {
    var o = DueDates.next(1)[0];
    if (o) nf.innerHTML = '<b>' + o.r.title.split(' —')[0].split(' (')[0] + '</b>' + o.date.getDate() + ' ' + DueDates.MONF[o.date.getMonth()].slice(0, 3) + ' · ' + (DueDates.daysLeft(o.date) === 0 ? 'today' : 'in ' + DueDates.daysLeft(o.date) + ' days');
  }

  // contact form → FormSubmit (sends to the firm's Gmail)
  var form = $('#enquiry');
  if (form) {
    var q = new URLSearchParams(location.search).get('service');
    if (q) { var s = $('#cf-service'); if (s) { Array.prototype.forEach.call(s.options, function (op) { if (op.value === q) s.value = q; }); } }
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var st = $('#cf-status'), btn = $('#cf-btn');
      st.className = ''; st.textContent = '';
      if (form.website && form.website.value) return; // honeypot
      var fd = new FormData(form);
      if (!fd.get('name') || !fd.get('email')) { st.className = 'err'; st.textContent = 'Please add your name and email.'; return; }
      fd.append('_subject', form.dataset.subject ? form.dataset.subject + ' — ' + (fd.get('position') || 'General') : 'New website enquiry — ' + (fd.get('service') || 'General'));
      fd.append('_template', 'table');
      btn.disabled = true; btn.textContent = 'Sending…';
      try {
        var res = await fetch('https://formsubmit.co/ajax/camohitbsharma@gmail.com', { method: 'POST', headers: { 'Accept': 'application/json' }, body: fd });
        var data = await res.json();
        if (String(data.success) === 'true') {
          st.className = 'ok'; st.textContent = form.dataset.ok || "Thank you — your enquiry has reached CA Mohit Sharma. You'll hear back within one working day.";
          form.reset();
        } else { throw new Error('fail'); }
      } catch (err) {
        st.className = 'err'; st.innerHTML = 'Something went wrong. Please WhatsApp <a href="https://wa.me/918238128795">+91 82381 28795</a> or email camohitbsharma@gmail.com.';
      }
      btn.disabled = false; btn.textContent = btn.getAttribute('data-label') || 'Send enquiry';
    });
  }
})();
