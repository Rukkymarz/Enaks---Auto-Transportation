// ENAKS site script: nav, hero route sequence (+ pause), transit line reveal, enquiry form.
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- mobile nav ----
  var btn = document.querySelector('.menu-btn'), mnav = document.getElementById('m-nav');
  if (btn && mnav) {
    var setOpen = function (open) {
      if (open) mnav.setAttribute('data-open', ''); else mnav.removeAttribute('data-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    btn.addEventListener('click', function () { setOpen(!mnav.hasAttribute('data-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && mnav.hasAttribute('data-open')) { setOpen(false); btn.focus(); } });
  }

  // ---- hero route: draw, light stops, then the vehicle runs (pausable) ----
  var card = document.querySelector('.route-card');
  if (card) {
    var svg = card.querySelector('svg'), pause = card.querySelector('.motion-btn'), live = card.querySelector('.live');
    var setPaused = function (p) {
      if (!svg || !svg.pauseAnimations) return;
      if (p) svg.pauseAnimations(); else svg.unpauseAnimations();
      card.classList.toggle('is-paused', p);
      if (pause) { pause.textContent = p ? 'Play motion' : 'Pause motion'; pause.setAttribute('aria-pressed', p ? 'true' : 'false'); }
      if (live) live.textContent = p ? 'Route paused' : 'Route in progress';
    };
    if (reduce) { setPaused(true); if (pause) pause.hidden = true; if (live) live.textContent = 'Example route'; }
    else {
      if (svg && svg.pauseAnimations) svg.pauseAnimations();               // hold the vehicle until the route has drawn
      setTimeout(function () { card.classList.add('is-live'); }, 120);   // let the hidden start state paint first
      setTimeout(function () { if (!card.classList.contains('is-paused')) setPaused(false); }, 2100);
      if (pause) pause.addEventListener('click', function () { setPaused(!card.classList.contains('is-paused')); });
    }
  }

  // ---- transit line draws when it scrolls into view ----
  var transit = document.querySelector('.transit');
  if (transit) {
    if (reduce || !('IntersectionObserver' in window)) transit.classList.add('in-view');
    else {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { transit.classList.add('in-view'); io.disconnect(); } }); }, { threshold: .35 });
      io.observe(transit);
      setTimeout(function () { transit.classList.add('in-view'); }, 4000); // never leave it undrawn
    }
  }

  // ---- year ----
  var y = document.getElementById('year'); if (y) y.textContent = String(new Date().getFullYear());

  // ---- v2: editorial column showcase (hover/focus reveal + click expand) ----
  var sc = document.querySelector('.showcase');
  if (sc) {
    var cols = Array.prototype.slice.call(sc.querySelectorAll('.sc-col'));
    var setReveal = function (i) {
      if (i < 0) { sc.style.setProperty('--l', '50%'); sc.style.setProperty('--r', '50%'); return; }
      var w = 100 / cols.length, open = sc.getAttribute('data-open');
      if (open !== null) { var c = cols[i].getBoundingClientRect(), b = sc.getBoundingClientRect();
        sc.style.setProperty('--l', ((c.left - b.left) / b.width * 100) + '%'); sc.style.setProperty('--r', ((b.right - c.right) / b.width * 100) + '%'); return; }
      sc.style.setProperty('--l', (i * w) + '%'); sc.style.setProperty('--r', ((cols.length - 1 - i) * w) + '%');
    };
    var current = function () { var o = sc.getAttribute('data-open'); return o === null ? -1 : +o; };
    cols.forEach(function (col, i) {
      var t = col.querySelector('.sc-trigger');
      col.addEventListener('pointerenter', function () { cols.forEach(function (c) { c.classList.remove('is-on'); }); col.classList.add('is-on'); setReveal(i); });
      col.addEventListener('pointerleave', function () { col.classList.remove('is-on'); setReveal(current()); });
      t.addEventListener('focus', function () { setReveal(i); });
      t.addEventListener('blur', function () { setReveal(current()); });
      t.addEventListener('click', function () {
        var open = current() === i;
        cols.forEach(function (c) { c.classList.remove('is-open'); c.querySelector('.sc-trigger').setAttribute('aria-expanded', 'false'); });
        if (open) sc.removeAttribute('data-open');
        else { sc.setAttribute('data-open', String(i)); col.classList.add('is-open'); t.setAttribute('aria-expanded', 'true'); }
        setTimeout(function () { setReveal(open ? -1 : i); }, reduce ? 0 : 720);
        setReveal(open ? -1 : i);
      });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && current() > -1) { var i = current(); cols[i].querySelector('.sc-trigger').click(); } });
  }

  // ---- v3: cinematic scroll (GSAP) + 3D pointer tilt; static under reduced motion ----
  (function () {
    var sel = '.svc, .values li, ol.steps li, .station, .ways > *, .cta > *, .cols > *, .codes, .note, .form, .head-row';
    var els = Array.prototype.slice.call(document.querySelectorAll(sel));
    var fallback = function () {
      if (reduce || !('IntersectionObserver' in window) || !els.length) return;
      els.forEach(function (el, i) { el.style.setProperty('--d', (i % 4) * 90 + 'ms'); el.classList.add('rv'); });
      var ro = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } }); }, { threshold: .12 });
      els.forEach(function (el) { ro.observe(el); });
      setTimeout(function () { els.forEach(function (el) { el.classList.add('in'); }); }, 6000);
    };
    if (reduce) return;

    // 3D tilt on glass cards (fine pointers only)
    if (window.matchMedia('(pointer: fine)').matches) {
      document.querySelectorAll('.svc, .values li, .ways a').forEach(function (c) {
        c.addEventListener('pointermove', function (e) { var r = c.getBoundingClientRect(); var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
          c.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg'); c.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg'); });
        c.addEventListener('pointerleave', function () { c.style.setProperty('--ry', '0deg'); c.style.setProperty('--rx', '0deg'); });
      });
      var sc3 = document.querySelector('.showcase'), head3 = sc3 && sc3.querySelector('.sc-head'), img3 = sc3 && sc3.querySelector('.sc-photo img');
      if (sc3 && head3 && window.innerWidth > 860) sc3.addEventListener('pointermove', function (e) {
        var r = sc3.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        head3.style.transform = 'rotateY(' + (x * 6).toFixed(2) + 'deg) rotateX(' + (-y * 5).toFixed(2) + 'deg)';
        if (img3 && !window.gsap) img3.style.translate = (x * -18).toFixed(1) + 'px ' + (y * -12).toFixed(1) + 'px';
      });
    }

    var g = window.gsap, ST = window.ScrollTrigger;
    if (!g || !ST) { fallback(); return; }
    g.registerPlugin(ST);
    var sc = document.querySelector('.showcase');
    if (sc && window.innerWidth > 860) {
      var tl = g.timeline({ defaults: { ease: 'power3.out' } });
      tl.from('.sc-photo img', { scale: 1.28, duration: 2.2, ease: 'power2.out' }, 0)
        .from('.sc-head', { y: 70, rotateX: -14, opacity: 0, duration: 1.4 }, .25)
        .from('.sc-col', { y: 46, opacity: 0, duration: 1.1, stagger: .09 }, .6);
      g.to('.sc-photo img', { yPercent: 12, scale: 1.2, ease: 'none', scrollTrigger: { trigger: sc, start: 'top top', end: 'bottom top', scrub: .6 } });
      g.to('.sc-top', { yPercent: -22, opacity: .15, ease: 'none', scrollTrigger: { trigger: sc, start: 'top top', end: 'bottom top', scrub: .6 } });
    }
    document.querySelectorAll('main h2').forEach(function (h) {
      if (h.closest('.showcase')) return;
      g.from(h, { yPercent: 35, opacity: 0, clipPath: 'inset(0 0 100% 0)', duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
    });
    var st = document.querySelector('.statement h2');
    if (st) {
      st.innerHTML = st.textContent.split(/(\s+)/).map(function (w) { return /\s+/.test(w) ? w : '<span class="word">' + w + '</span>'; }).join('');
      g.to(st.querySelectorAll('.word'), { opacity: 1, stagger: .08, ease: 'none', scrollTrigger: { trigger: st, start: 'top 80%', end: 'bottom 40%', scrub: true } });
    }
    g.set(els, { opacity: 0, y: 50, rotateX: -16, transformPerspective: 900, transformOrigin: '50% 100%' });
    ST.batch(els, { start: 'top 90%', onEnter: function (b) { g.to(b, { opacity: 1, y: 0, rotateX: 0, duration: 1.1, stagger: .09, ease: 'power3.out', clearProps: 'transform,opacity' }); } });
    document.querySelectorAll('.section--ink, .page-hero').forEach(function (b) {
      g.fromTo(b, { backgroundPosition: '50% 0%' }, { backgroundPosition: '50% 100%', ease: 'none', scrollTrigger: { trigger: b, scrub: true } });
    });
    setTimeout(function () { g.set(els, { opacity: 1, clearProps: 'transform' }); ST.refresh(); }, 7000); // never leave content hidden
  })();

  // ---- enquiry form -> /api/request ----
  var form = document.getElementById('contact-form');
  if (!form) return;
  var PREVIEW = document.body.hasAttribute('data-preview');
  var PHI = /\b(diagnos\w*|medicaid (id|number)|member id|insurance id|policy number|dob|date of birth|patient name|medical record|mrn)\b/i;
  var started = document.getElementById('formStarted'); if (started) started.value = String(Date.now());

  // preselect: ?service=Name (live site) or #svc-slug / #teaming (preview frame allows hash only)
  var svcSel = document.getElementById('service'), typeSel = document.getElementById('inquiry_type'), extra = form.querySelector('details.extra');
  try { var q = new URLSearchParams(location.search).get('service'); if (q && svcSel) Array.prototype.forEach.call(svcSel.options, function (o) { if (o.value === q) svcSel.value = q; }); } catch (e) {}
  var h = decodeURIComponent((location.hash || '').slice(1));
  if (h.indexOf('svc-') === 0 && svcSel) { var o = svcSel.querySelector('option[data-slug="' + h.slice(4) + '"]'); if (o) svcSel.value = o.value; }
  if (h && typeSel && typeSel.querySelector('option[value="' + h + '"]')) { typeSel.value = h; if (extra && ['quote', 'teaming', 'funding', 'commercial'].indexOf(h) > -1) extra.open = true; }

  var status = form.querySelector('.status');
  var fields = Array.prototype.slice.call(form.querySelectorAll('input:not([type=hidden]):not(.trap input), select, textarea'));
  function setErr(el, msg) {
    var box = document.getElementById(el.id + '-err');
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    if (box) box.textContent = msg || '';
    return !msg;
  }
  function check(el) {
    var v = el.type === 'checkbox' ? el.checked : (el.value || '').trim();
    if (el.required && !v) return setErr(el, el.type === 'checkbox' ? 'Tick the box so we can reply to you.' : 'Enter ' + el.dataset.label + '.');
    if (el.type === 'email' && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return setErr(el, 'Enter an email like name@example.com.');
    if (el.type === 'tel' && v && v.replace(/\D/g, '').length < 7) return setErr(el, 'Enter a phone number with area code.');
    if (el.id === 'message' && v && v.length < 10) return setErr(el, 'Add a little more detail (at least 10 characters).');
    if (el.id === 'solicitation' && v && /^http:/i.test(v)) return setErr(el, 'Use the https link from the official portal, or the solicitation number.');
    if (el.id === 'due_date' && v && v < new Date().toISOString().slice(0, 10)) return setErr(el, 'This date has passed. Enter a current date, or leave it blank.');
    if ((el.id === 'message' || el.id === 'location') && PHI.test(v)) return setErr(el, 'Remove patient or health details. Describe the service need only.');
    return setErr(el, '');
  }
  fields.forEach(function (el) { el.addEventListener('blur', function () { if (el.value) check(el); }); el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) check(el); }); });
  function say(html, kind) { status.innerHTML = html; status.className = 'status is-' + kind; status.focus(); }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!fields.map(check).every(Boolean)) {
      var first = form.querySelector('[aria-invalid="true"]');
      if (first && extra && extra.contains(first)) extra.open = true;
      say('Check the highlighted fields, then send again.', 'error'); if (first) first.focus(); return;
    }
    var data = {};
    Array.prototype.forEach.call(form.elements, function (el) { if (el.name) data[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim(); });
    data.formStarted = Number(data.formStarted);
    if (PREVIEW) { say('<strong>Preview: request not sent.</strong> Every field passed. On the live site it goes straight to the ENAKS inbox.', 'ok'); return; }
    var b = form.querySelector('button[type="submit"]'), label = b.innerHTML; b.disabled = true; b.textContent = 'Sending';
    say('Sending your request.', 'info');
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, 12000);
    fetch('https://eautoandtransport.netlify.app/api/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), signal: ctl.signal })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.message || 'The request did not send.'); }); })
      .then(function () { form.reset(); if (started) started.value = String(Date.now()); say('<strong>Request sent.</strong> We will call or email you to confirm the details. A request is not a booking until we both confirm.', 'ok'); })
      .catch(function (err) { say((err.name === 'AbortError' ? 'The connection timed out.' : err.message) + ' You can also call <a href="tel:+14043547930">(404) 354-7930</a>.', 'error'); })
      .then(function () { clearTimeout(t); b.disabled = false; b.innerHTML = label; });
  });

})();
