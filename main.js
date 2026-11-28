/* Olive & Oak Interiors — shared behaviour. Every feature first checks that its elements exist. */
(function () {
  'use strict';

  // ----- Settings you may want to change -----
  var CONFIG = {
    // Paste your form service URL (Formspree, Getform, your own API) to receive consultation requests.
    // While empty, the form runs in preview mode and nothing is sent.
    endpoint: '',
    timeZone: 'Asia/Kolkata',
    closedDay: 0,                  // 0 = Sunday
    open: '10:00', close: '19:00'
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var fine = !!(window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches);
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ----- Header -----
  var header = $('.site-header');
  var toggle = header && $('.nav-toggle', header);
  function setMenu(open) {
    if (!header) return;
    header.setAttribute('data-open', open ? 'true' : 'false');
    if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('menu-open', open);
  }
  if (toggle) {
    toggle.addEventListener('click', function () { setMenu(header.getAttribute('data-open') !== 'true'); });
    $$('.nav-panel a', header).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 900) setMenu(false); });
  }

  // ----- Photo fallbacks -----
  $$('.ph img').forEach(function (img) {
    var box = img.parentNode;
    var fail = function () { box.classList.add('nophoto'); };
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) fail();
    img.addEventListener('error', fail);
  });

  // ----- Open-now chip -----
  var chip = $('#open-chip');
  if (chip) {
    try {
      var f = new Intl.DateTimeFormat('en-GB', { timeZone: CONFIG.timeZone, hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false });
      var o = {}; f.formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
      var day = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[o.weekday];
      var mins = (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10);
      var tm = function (t) { var a = t.split(':'); return +a[0] * 60 + +a[1]; };
      var isOpen = day !== CONFIG.closedDay && mins >= tm(CONFIG.open) && mins < tm(CONFIG.close);
      chip.classList.toggle('on', isOpen);
      $('span', chip).textContent = isOpen ? 'Studio open now' : 'Studio closed — opens Mon–Sat, 10 am';
    } catch (e) { }
  }

  // ----- Copy buttons -----
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-copy'), old = b.textContent;
      var done = function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = old; }, 1600); };
      try { navigator.clipboard.writeText(t).then(done, function () { }); } catch (e) { }
    });
  });

  // ----- Motion: reveal, words, stagger -----
  var io = null;
  function splitWords(el) {
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.nodeValue.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span'); w.className = 'w';
            var i = document.createElement('span'); i.textContent = p; i.style.setProperty('--i', n++);
            w.appendChild(i); frag.appendChild(w);
          });
          c.parentNode.replaceChild(frag, c);
        } else if (c.nodeType === 1) walk(c);
      });
    })(el);
  }
  try {
    $$('[data-stagger]').forEach(function (p) {
      Array.prototype.forEach.call(p.children, function (c, i) {
        if (!c.hasAttribute('data-words') && !c.hasAttribute('data-reveal')) c.setAttribute('data-reveal', '');
        c.style.setProperty('--d', ((i % 6) * 0.09).toFixed(2) + 's');
      });
    });
    $$('[data-words]').forEach(splitWords);
    var targets = $$('[data-reveal], [data-words], .step, .tstep');
    if (reduce || !('IntersectionObserver' in window)) {
      targets.forEach(function (t) { t.classList.add('in'); });
    } else {
      io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { threshold: 0.12, rootMargin: '0px 0px -4% 0px' });
      targets.forEach(function (t) { io.observe(t); });
    }
  } catch (err) {
    $$('[data-reveal], [data-words], .step, .tstep').forEach(function (t) { t.classList.add('in'); });
  }
  window.__reveal = function (root) {   // re-run reveal for freshly shown cards
    $$('[data-reveal]', root).forEach(function (t) { t.classList.remove('in'); void t.offsetWidth; if (io) io.observe(t); else t.classList.add('in'); });
  };

  // Counters
  var counters = $$('[data-count]');
  if (counters.length) {
    var run = function (el) {
      var to = parseInt(el.getAttribute('data-count'), 10), t0 = null;
      var step = function (t) {
        if (!t0) t0 = t;
        var p = Math.min((t - t0) / 1600, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      el.textContent = '0'; requestAnimationFrame(step);
    };
    if (reduce || !('IntersectionObserver' in window)) { /* keep the written value */ }
    else {
      var cio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { cio.unobserve(e.target); run(e.target); } });
      }, { threshold: 0.6 });
      counters.forEach(function (c) { cio.observe(c); });
    }
  }

  // Scrub text (words light up as you scroll)
  var scrubs = $$('.scrub');
  scrubs.forEach(function (el) {
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.nodeValue.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            var s = document.createElement('span'); s.className = 'sw'; s.textContent = p; frag.appendChild(s); n++;
          });
          c.parentNode.replaceChild(frag, c);
        } else if (c.nodeType === 1) walk(c);
      });
    })(el);
    el._words = $$('.sw', el);
    if (reduce) el._words.forEach(function (w) { w.classList.add('on'); });
  });

  // Scroll: progress bar, header hide/show, parallax, scrub, timeline line
  var progress = $('.progress'), pxBoxes = $$('[data-px]'), tline = $('.tl-line i'), tl = $('.tl'), lastY = window.scrollY, tick = false;
  function onScroll() {
    tick = false;
    var y = window.scrollY, vh = window.innerHeight, h = document.documentElement.scrollHeight - vh;
    if (progress) progress.style.transform = 'scaleX(' + (h > 0 ? clamp(y / h, 0, 1) : 0).toFixed(4) + ')';
    if (header) {
      header.setAttribute('data-stuck', y > 10 ? 'true' : 'false');
      var open = header.getAttribute('data-open') === 'true';
      if (!open && y > 260 && y > lastY + 6) header.setAttribute('data-hidden', 'true');
      else if (open || y < 260 || y < lastY - 6) header.setAttribute('data-hidden', 'false');
    }
    lastY = y;
    if (!reduce) {
      pxBoxes.forEach(function (box) {
        var img = $('img', box); if (!img) return;
        var r = box.getBoundingClientRect();
        if (r.bottom < -120 || r.top > vh + 120) return;
        var p = (r.top + r.height / 2 - vh / 2) / vh;
        img.style.transform = 'translate3d(0,' + (p * -7).toFixed(2) + '%,0) scale(1.16)';
      });
      scrubs.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var p = clamp((vh * 0.88 - r.top) / (r.height + vh * 0.45), 0, 1), k = Math.round(p * el._words.length);
        el._words.forEach(function (w, i) { w.classList.toggle('on', i < k); });
      });
    }
    if (tline && tl) {
      var tr = tl.getBoundingClientRect();
      var tp = clamp((vh * 0.6 - tr.top) / tr.height, 0, 1);
      tline.style.transform = 'scaleY(' + tp.toFixed(4) + ')';
    }
  }
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
  if (header) header.addEventListener('focusin', function () { header.setAttribute('data-hidden', 'false'); });

  // Magnetic buttons (mouse only)
  if (!reduce && fine) {
    $$('.btn, .lb-btn, .qbtn').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.2).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  // ----- Rooms tabs (home) -----
  var rt = $$('.rtab');
  if (rt.length) {
    var imgs = $$('.rimg'), desc = $$('.rdesc > div'), cur = 0, auto = null;
    var show = function (i) {
      cur = (i + rt.length) % rt.length;
      rt.forEach(function (b, k) { b.setAttribute('aria-selected', k === cur ? 'true' : 'false'); });
      imgs.forEach(function (m, k) { m.classList.toggle('on', k === cur); });
      desc.forEach(function (d, k) { d.hidden = k !== cur; });
    };
    var start = function () { clearInterval(auto); if (!reduce) auto = setInterval(function () { if (!document.hidden) show(cur + 1); }, 6000); };
    rt.forEach(function (b, k) {
      b.addEventListener('click', function () { show(k); start(); });
      if (fine) b.addEventListener('mouseenter', function () { show(k); start(); });
    });
    show(0); start();
  }

  // ----- Swatch names -----
  var swn = $('#sw-name');
  if (swn) {
    $$('.swatch').forEach(function (s) {
      var set = function () { swn.textContent = s.getAttribute('data-d'); };
      s.addEventListener('mouseenter', set); s.addEventListener('focus', set); s.addEventListener('click', set);
    });
  }

  // ----- Quote slider -----
  var qs = $$('.quote');
  if (qs.length) {
    var qi = 0, qn = $('#q-i'), qt = null;
    var showQ = function (i) {
      qi = (i + qs.length) % qs.length;
      qs.forEach(function (q, k) { q.classList.toggle('on', k === qi); });
      if (qn) qn.textContent = '0' + (qi + 1) + ' / 0' + qs.length;
    };
    var autoQ = function () { clearInterval(qt); if (!reduce) qt = setInterval(function () { if (!document.hidden) showQ(qi + 1); }, 8000); };
    $$('[data-q]').forEach(function (b) { b.addEventListener('click', function () { showQ(qi + parseInt(b.getAttribute('data-q'), 10)); autoQ(); }); });
    showQ(0); autoQ();
  }

  // ----- Projects: filter + viewer -----
  var grid = $('#pgrid');
  if (grid) {
    var cards = $$('.pcard', grid), emptyMsg = $('#pempty');
    var applyFilter = function (cat) {
      var shown = 0;
      cards.forEach(function (c) {
        var ok = cat === 'all' || c.getAttribute('data-room') === cat;
        c.classList.toggle('is-hidden', !ok); if (ok) shown++;
      });
      $$('.chips button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-cat') === cat ? 'true' : 'false'); });
      if (emptyMsg) emptyMsg.style.display = shown ? 'none' : 'block';
      window.__reveal(grid);
    };
    $$('.chips button').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = b.getAttribute('data-cat');
        applyFilter(c);
        try { history.replaceState(null, '', c === 'all' ? location.pathname : '#' + c); } catch (e) { }
      });
    });
    var hash = (location.hash || '').replace('#', '');
    if (hash && $('.chips button[data-cat="' + hash + '"]')) applyFilter(hash);

    var lb = $('#lb'), idx = 0, lastFocus = null;
    var vis = function () { return cards.filter(function (c) { return !c.classList.contains('is-hidden'); }); };
    var fill = function (c) {
      var set = function (id, t) { var el = $(id, lb); if (el) el.textContent = t; };
      var im = $('#lb-img', lb); im.src = c.getAttribute('data-img'); im.alt = c.getAttribute('data-alt') || '';
      set('#lb-room', c.getAttribute('data-roomname')); set('#lb-title', c.getAttribute('data-title'));
      set('#lb-blurb', c.getAttribute('data-blurb')); set('#lb-loc', c.getAttribute('data-loc'));
      set('#lb-area', c.getAttribute('data-area')); set('#lb-time', c.getAttribute('data-time'));
      set('#lb-budget', c.getAttribute('data-budget'));
      var a = $('#lb-cta', lb); a.href = 'consultation.html?ref=' + encodeURIComponent(c.getAttribute('data-title'));
    };
    var openLb = function (c) {
      var v = vis(); idx = v.indexOf(c); fill(c); lastFocus = document.activeElement;
      lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
      $('.lb-x', lb).focus();
    };
    var closeLb = function () {
      lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    };
    var step = function (d) { var v = vis(); if (!v.length) return; idx = (idx + d + v.length) % v.length; fill(v[idx]); };
    cards.forEach(function (c) { c.addEventListener('click', function () { openLb(c); }); });
    $('.lb-x', lb).addEventListener('click', closeLb);
    $('#lb-prev', lb).addEventListener('click', function () { step(-1); });
    $('#lb-next', lb).addEventListener('click', function () { step(1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
    });
  }

  // ----- Estimator -----
  var est = $('#est');
  if (est) {
    var S = { sq: 1000, tier: 1, add: {} };
    var TIERS = [{ n: 'Essential', lo: 1300, hi: 1700, f: 0.8 }, { n: 'Signature', lo: 1900, hi: 2500, f: 1 }, { n: 'Luxe', lo: 3000, hi: 4200, f: 1.5 }];
    var ADDS = { kitchen: [350000, 600000], wardrobe: [200000, 350000], lighting: [80000, 160000], furniture: [300000, 600000] };
    var inr = function (n) { return n >= 1e7 ? (n / 1e7).toFixed(2) + ' Cr' : (n / 1e5).toFixed(1).replace(/\.0$/, '') + ' L'; };
    var rng = $('#est-sq'), rv = $('#est-sq-v'), out = $('#est-out'), note = $('#est-note'), lnk = $('#est-link');
    var calc = function () {
      var t = TIERS[S.tier], lo = S.sq * t.lo, hi = S.sq * t.hi;
      Object.keys(S.add).forEach(function (k) { if (S.add[k]) { lo += ADDS[k][0] * t.f; hi += ADDS[k][1] * t.f; } });
      lo = Math.round(lo / 5000) * 5000; hi = Math.round(hi / 5000) * 5000;
      rv.textContent = S.sq.toLocaleString('en-IN') + ' sq ft';
      out.textContent = '₹' + inr(lo) + ' – ₹' + inr(hi);
      note.textContent = t.n + ' finish · about ' + Math.max(8, Math.round(S.sq / 90)) + '–' + Math.max(12, Math.round(S.sq / 70)) + ' weeks to complete';
      lnk.href = 'consultation.html?est=' + encodeURIComponent(S.sq + ' sq ft, ' + t.n + ', ₹' + inr(lo) + '-' + inr(hi));
      rng.style.background = 'linear-gradient(to right,var(--clay) ' + ((S.sq - 400) / 46) + '%,var(--line) 0)';
    };
    rng.addEventListener('input', function () { S.sq = +rng.value; $$('#est-type button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); calc(); });
    $$('#est-type button').forEach(function (b) {
      b.addEventListener('click', function () {
        S.sq = +b.getAttribute('data-sq'); rng.value = S.sq;
        $$('#est-type button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); calc();
      });
    });
    $$('#est-tier button').forEach(function (b) {
      b.addEventListener('click', function () {
        S.tier = +b.getAttribute('data-t');
        $$('#est-tier button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); calc();
      });
    });
    $$('#est-add button').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-a'); S.add[k] = !S.add[k]; b.setAttribute('aria-pressed', S.add[k] ? 'true' : 'false'); calc();
      });
    });
    calc();
  }

  // ----- Consultation form -----
  var form = $('#bookform');
  if (form) {
    var slotVal = '';
    var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    var dateEl = $('#f-date'); dateEl.min = today.toISOString().slice(0, 10);
    $$('#slots button').forEach(function (b) {
      b.addEventListener('click', function () {
        slotVal = b.getAttribute('data-s');
        $$('#slots button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        $('#f-slot').classList.remove('bad');
      });
    });
    var q = new URLSearchParams(location.search), msg = $('#f-msg');
    if (q.get('ref')) msg.value = 'I liked the project “' + q.get('ref') + '” and would like something similar.';
    if (q.get('est')) msg.value = 'Estimate I tried: ' + q.get('est') + '.';
    var bad = function (id, on) { var f = $(id).closest('.field'); f.classList.toggle('bad', on); return on; };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var errs = 0;
      errs += bad('#f-name', $('#f-name').value.trim().length < 2) ? 1 : 0;
      errs += bad('#f-phone', !/^[6-9]\d{9}$/.test($('#f-phone').value.replace(/[\s-]/g, '').replace(/^(\+91|0)/, ''))) ? 1 : 0;
      var em = $('#f-email').value.trim();
      errs += bad('#f-email', em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) ? 1 : 0;
      errs += bad('#f-type', !$('#f-type').value) ? 1 : 0;
      var dv = $('#f-date').value, dbad = !dv || dv < dateEl.min || new Date(dv + 'T00:00:00Z').getUTCDay() === CONFIG.closedDay;
      errs += bad('#f-date', dbad) ? 1 : 0;
      var sb = !slotVal; $('#f-slot').classList.toggle('bad', sb); errs += sb ? 1 : 0;
      if (errs) { var first = $('.field.bad', form); if (first) first.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); return; }
      var data = {
        name: $('#f-name').value.trim(), phone: $('#f-phone').value.trim(), email: em, property: $('#f-type').value,
        stage: $('#f-stage').value, budget: $('#f-budget').value, date: dv, slot: slotVal, message: msg.value.trim()
      };
      var finish = function () {
        var ref = 'OO-' + Math.floor(1000 + Math.random() * 9000);
        $('#t-ref').textContent = ref; $('#t-when').textContent = new Date(dv + 'T00:00:00Z').toLocaleDateString('en-IN', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + slotVal;
        $('#t-name').textContent = data.name.split(' ')[0];
        $('#t-demo').style.display = CONFIG.endpoint ? 'none' : 'block';
        form.style.display = 'none'; $('#ticket').classList.add('show');
        $('#ticket').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      };
      var btn = $('button[type=submit]', form); btn.disabled = true;
      if (!CONFIG.endpoint) { setTimeout(finish, 450); return; }
      fetch(CONFIG.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw new Error('bad'); finish(); })
        .catch(function () { btn.disabled = false; $('#f-fail').style.display = 'block'; });
    });
  }

  // ----- Year -----
  $$('[data-yearnow]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
