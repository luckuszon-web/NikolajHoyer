(function () {
  'use strict';
  var $ = function (s, ctx) { return (ctx || document).querySelector(s); };
  var $$ = function (s, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.documentElement.classList.remove('no-js');

  // Fade-in ved scroll
  var reveals = $$('.reveal');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('visible'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('visible'); });
  }

  // Mobilmenu
  var toggle = $('#nav-toggle');
  var mobileMenu = $('#mobile-menu');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Luk menu' : 'Åbn menu');
    mobileMenu.classList.toggle('open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  }
  toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
  $$('a', mobileMenu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });

  // Ydelser-karrusel: autorul hvert 8. sekund, stopper for altid ved klik
  var track = $('#svc-track');
  var prev = $('#svc-prev');
  var next = $('#svc-next');
  var idx = 0;
  var timer = null;
  function visibleCount() { return window.innerWidth > 900 ? 3 : window.innerWidth > 560 ? 2 : 1; }
  function go(dir, wrap) {
    var max = Math.max(0, track.children.length - visibleCount());
    idx = (wrap && idx >= max) ? 0 : Math.max(0, Math.min(idx + dir, max));
    var step = track.children[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap || 0);
    track.style.transform = 'translateX(' + (-idx * step) + 'px)';
    prev.disabled = idx === 0;
    next.disabled = idx >= max;
  }
  function stopAuto() { clearInterval(timer); timer = null; }
  prev.addEventListener('click', function () { stopAuto(); go(-1); });
  next.addEventListener('click', function () { stopAuto(); go(1); });
  track.addEventListener('pointerdown', stopAuto);
  window.addEventListener('resize', function () { idx = 0; go(0); });
  go(0);
  if (!reduceMotion) {
    timer = setInterval(function () { go(1, true); }, 8000);
    var carousel = $('.carousel');
    carousel.addEventListener('mouseenter', function () { if (timer) { clearInterval(timer); timer = 'paused'; } });
    carousel.addEventListener('mouseleave', function () { if (timer === 'paused') timer = setInterval(function () { go(1, true); }, 8000); });
  }

  // Prisberegner
  var P = {
    traesorter: ['Trykimprægneret fyr', 'Thermofyr', 'Jatoba', 'Cumaru', 'Ipé'],
    traePriser: [650, 950, 1250, 1300, 1600],
    komplexLabels: ['Enkel', 'Standard', 'Hævet / L-form'],
    komplexFactor: [1.0, 1.25, 1.6],
    gelaenderLabels: ['Nej', 'Enkelt side', 'Rundt'],
    hegntyper: ['Plankeværk', 'Lodret lamel', 'Vandret lamel'],
    hegntypeFactor: [1.0, 1.1, 1.15],
    laageLabels: ['Ingen', 'Enkelt låge', 'Dobbelt låge'],
    laagePris: [0, 3200, 5500]
  };
  var calcType = 'terrasse';
  var val = function (id) { return +document.getElementById(id).value; };
  var out = function (id, text) { document.getElementById(id).textContent = text; };
  function fmt(n) { return 'fra ' + (Math.round(n / 500) * 500).toLocaleString('da-DK') + ' kr.'; }

  function calcUpdate() {
    var total;
    if (calcType === 'terrasse') {
      var areal = val('c-areal'), ts = val('c-traesort'), kx = val('c-komplex'), gel = val('c-gelaender'), ned = val('c-nedrivning');
      out('c-areal-out', areal + ' m²');
      out('c-traesort-out', P.traesorter[ts]);
      out('c-komplex-out', P.komplexLabels[kx]);
      out('c-gelaender-out', P.gelaenderLabels[gel]);
      out('c-nedrivning-out', ned ? 'Ja' : 'Nej');
      $$('#c-traetags .c-tag').forEach(function (el, i) { el.classList.toggle('active', i === ts); });
      total = areal * (P.traePriser[ts] + 550) * P.komplexFactor[kx];
      if (gel === 1) total += areal * 0.4 * 950;
      if (gel === 2) total += Math.sqrt(areal) * 4 * 950;
      if (ned) total += areal * 180 + 2500;
    } else {
      var meter = val('c-meter'), hoejde = val('c-hoejde'), ht = val('c-hegntype'), laage = val('c-laage'), gammel = val('c-gammel');
      out('c-meter-out', meter + ' m');
      out('c-hoejde-out', hoejde + ' cm');
      out('c-hegntype-out', P.hegntyper[ht]);
      out('c-laage-out', P.laageLabels[laage]);
      out('c-gammel-out', gammel ? 'Ja' : 'Nej');
      $$('#c-hegntags .c-tag').forEach(function (el, i) { el.classList.toggle('active', i === ht); });
      var hoejdeFactor = 0.7 + (hoejde - 120) / 100 * 0.3;
      total = meter * 660 * P.hegntypeFactor[ht] * hoejdeFactor + P.laagePris[laage];
      if (gammel) total += meter * 120 + 1500;
    }
    out('c-total', fmt(total * 1.25));
  }
  $$('.calc-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      calcType = tab.dataset.type;
      $$('.calc-tab').forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', String(on));
      });
      $('#c-terrasse').hidden = calcType !== 'terrasse';
      $('#c-hegn').hidden = calcType !== 'hegn';
      calcUpdate();
    });
  });
  $$('.c-range').forEach(function (r) { r.addEventListener('input', calcUpdate); });
  calcUpdate();

  // Galleri-filter og lightbox
  var items = $$('.gallery-item');
  var moreBtn = $('#gallery-more');
  var PAGE = 12;
  var galleryCat = 'alle';
  var galleryLimit = PAGE;
  function renderGallery() {
    var matches = items.filter(function (i) { return galleryCat === 'alle' || i.dataset.cat === galleryCat; });
    items.forEach(function (i) { i.hidden = true; });
    matches.forEach(function (i, n) { i.hidden = n >= galleryLimit; });
    var rest = matches.length - galleryLimit;
    moreBtn.hidden = rest <= 0;
    moreBtn.textContent = 'Vis flere projekter (' + Math.max(rest, 0) + ')';
  }
  $$('.gf-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      galleryCat = btn.dataset.filter;
      galleryLimit = PAGE;
      $$('.gf-btn').forEach(function (b) { b.classList.toggle('active', b === btn); b.setAttribute('aria-pressed', String(b === btn)); });
      renderGallery();
    });
  });
  moreBtn.addEventListener('click', function () {
    var first = items.filter(function (i) { return i.hidden && (galleryCat === 'alle' || i.dataset.cat === galleryCat); })[0];
    galleryLimit += PAGE;
    renderGallery();
    if (first) first.focus({ preventScroll: true });
  });
  renderGallery();

  var lb = $('#lightbox');
  var lbImg = $('#lightbox-img');
  var shown = [];
  var lbIdx = 0;
  var lastFocus = null;
  function showLb() { var img = $('img', shown[lbIdx]); lbImg.src = img.src; lbImg.alt = img.alt; }
  function openLb(item) {
    shown = items.filter(function (i) { return !i.hidden; });
    lbIdx = shown.indexOf(item);
    lastFocus = item;
    showLb();
    lb.classList.add('active');
    document.body.style.overflow = 'hidden';
    $('.lightbox-close').focus();
  }
  function closeLb() {
    lb.classList.remove('active');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  function navLb(dir) { lbIdx = (lbIdx + dir + shown.length) % shown.length; showLb(); }
  items.forEach(function (item) { item.addEventListener('click', function () { openLb(item); }); });
  $('.lightbox-close').addEventListener('click', closeLb);
  $('.lightbox-prev').addEventListener('click', function () { navLb(-1); });
  $('.lightbox-next').addEventListener('click', function () { navLb(1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });

  document.addEventListener('keydown', function (e) {
    if (lb.classList.contains('active')) {
      if (e.key === 'Escape') closeLb();
      if (e.key === 'ArrowLeft') navLb(-1);
      if (e.key === 'ArrowRight') navLb(1);
    } else if (e.key === 'Escape' && mobileMenu.classList.contains('open')) {
      setMenu(false);
      toggle.focus();
    }
  });

  // Kontaktformular via Formspree (AJAX)
  var form = $('#contact-form');
  var status = $('#form-status');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = $('button[type="submit"]', form);
    btn.disabled = true;
    status.className = 'form-status';
    status.textContent = 'Sender...';
    fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error(res.status);
        form.reset();
        status.className = 'form-status ok';
        status.textContent = 'Tak for din besked. Nikolaj vender tilbage hurtigst muligt.';
      })
      .catch(function () {
        status.className = 'form-status error';
        status.textContent = 'Beskeden kunne ikke sendes. Ring på +45 53 54 27 26 eller skriv til nikolaj.hyer@gmail.com.';
      })
      .then(function () { btn.disabled = false; });
  });

  // Cookiesamtykke. Siden bruger ingen sporing, valget gemmes kun lokalt.
  var banner = $('#cookie-banner');
  var consent = null;
  try { consent = localStorage.getItem('cookie_consent'); } catch (err) {}
  if (!consent) banner.hidden = false;
  function setConsent(value) {
    try { localStorage.setItem('cookie_consent', value); } catch (err) {}
    banner.hidden = true;
  }
  $('.cookie-accept').addEventListener('click', function () { setConsent('accepted'); });
  $('.cookie-decline').addEventListener('click', function () { setConsent('declined'); });
})();
