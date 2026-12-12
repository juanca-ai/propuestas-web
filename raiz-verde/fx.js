/* Raíz Verde · efectos (intro, scroll suave, 3D, vuelo al carrito, aviso).
   Todo es decorativo: si algo falla, la página y el pedido siguen funcionando. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  function safe(fn, name) { try { fn(); } catch (e) { if (window.console) console.warn('[fx] ' + name, e); } }
  var html = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var mobile = function () { return window.matchMedia('(max-width: 960px)').matches; };

  /* ---------- intro: una vez por sesión, con doble salida ---------- */
  function intro() {
    var el = $('.splash');
    if (!el) return;
    if (html.classList.contains('no-intro')) { el.remove(); return; }
    try { sessionStorage.setItem('rv-intro', '1'); } catch (e) {}
    var done = function () { html.classList.add('intro-done'); if (el.parentNode) el.remove(); };
    el.addEventListener('animationend', function (e) { if (e.target === el) done(); });
    setTimeout(done, reduce ? 1200 : 2800);
  }

  /* ---------- scroll suave (Lenis) ---------- */
  function smooth() {
    if (reduce || typeof window.Lenis !== 'function') return;
    var lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
    window.rvLenis = lenis;
    function raf(t) { lenis.raf(t); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
  }

  /* ---------- progreso y header ---------- */
  function progress() {
    var bar = $('.progress span'), ticking = false;
    function upd() {
      ticking = false;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var y = window.pageYOffset;
      if (bar) bar.style.setProperty('--p', h > 0 ? Math.min(1, y / h).toFixed(4) : 0);
      html.classList.toggle('scrolled', y > 24);
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(upd); } }, { passive: true });
    upd();
  }

  /* ---------- título palabra por palabra ---------- */
  function split() {
    $$('[data-split]').forEach(function (h) {
      var words = h.textContent.trim().split(/\s+/);
      h.setAttribute('aria-label', h.textContent.trim());
      h.innerHTML = words.map(function (w, i) { return '<span class="w" aria-hidden="true"><span style="--i:' + i + '">' + w + '</span></span>'; }).join(' ');
      h.classList.add('ready');
    });
  }

  /* ---------- portada 3D: sigue al puntero ---------- */
  function heroTilt() {
    var m = $('[data-tilt-hero]');
    if (!m || reduce) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, active = false;
    function loop() {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      m.style.setProperty('--px', cx.toFixed(3)); m.style.setProperty('--py', cy.toFixed(3));
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001 || active) raf = requestAnimationFrame(loop); else raf = 0;
    }
    function kick() { if (!raf) raf = requestAnimationFrame(loop); }
    if (fine) {
      var hero = $('.hero');
      hero.addEventListener('pointermove', function (e) {
        var r = m.getBoundingClientRect();
        tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 1.2)));
        ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 1.2)));
        kick();
      });
      hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; kick(); });
    } else {
      // en celular: un balanceo lento según el scroll
      window.addEventListener('scroll', function () {
        var r = m.getBoundingClientRect();
        if (r.bottom < 0) return;
        ty = Math.max(-1, Math.min(1, -r.top / Math.max(1, r.height)));
        tx = ty * 0.4;
        kick();
      }, { passive: true });
    }
  }

  /* ---------- revelados ---------- */
  function reveal() {
    var els = $$('[data-reveal]');
    els.forEach(function (el) { if (el.dataset.reveal === 'stagger') Array.prototype.forEach.call(el.children, function (c, i) { c.style.setProperty('--i', i); }); });
    if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('is-in'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { threshold: 0.04, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (e) { io.observe(e); });
    setTimeout(function () { els.forEach(function (e) { e.classList.add('is-in'); }); }, 6000);
  }

  /* ---------- fotos de categoría con inclinación ---------- */
  function catTilt() {
    if (!fine || reduce) return;
    $$('.cathead .tilt').forEach(function (t) {
      t.addEventListener('pointermove', function (e) {
        var r = t.getBoundingClientRect();
        t.style.setProperty('--tx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
        t.style.setProperty('--ty', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
        t.classList.add('on');
      });
      t.addEventListener('pointerleave', function () { t.style.setProperty('--tx', 0); t.style.setProperty('--ty', 0); t.classList.remove('on'); });
    });
  }

  /* ---------- agregar: vuelo, +1, aviso ---------- */
  function visible(el) {
    if (!el) return false;
    var r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.classList.contains('off');
  }
  function target() {
    if (mobile()) { var b = $('.bar'); return visible(b) ? b : $('.bagbtn'); }
    var t = $('#bagt');
    if (visible(t)) return t;
    return $('.bagbtn');
  }
  function restart(el, cls) { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }

  function fly(from, img, to, after) {
    if (reduce || !from || !to || !visible(to) || typeof Element.prototype.animate !== 'function') { after(); return; }
    var a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    var x0 = a.left + a.width / 2 - 27, y0 = a.top + a.height / 2 - 27;
    var x1 = b.left + Math.min(b.width, 60) / 2 - 27, y1 = b.top + b.height / 2 - 27;
    if (to.classList.contains('bar')) x1 = b.left + 24;
    var wrap = document.createElement('div'), dot = document.createElement('i');
    wrap.className = 'fly'; dot.style.backgroundImage = img ? 'url("' + img + '")' : '';
    wrap.appendChild(dot); document.body.appendChild(wrap);
    var dur = 720, lift = Math.min(160, Math.abs(y1 - y0) * 0.5 + 60);
    wrap.animate([{ transform: 'translateX(' + x0 + 'px)' }, { transform: 'translateX(' + x1 + 'px)' }], { duration: dur, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'forwards' });
    var up = y1 < y0;
    var yk = up
      ? [{ transform: 'translateY(' + y0 + 'px) scale(.4)', opacity: 0 }, { transform: 'translateY(' + (y0 - 30) + 'px) scale(1.1)', opacity: 1, offset: .2 }, { transform: 'translateY(' + y1 + 'px) scale(.35)', opacity: .9 }]
      : [{ transform: 'translateY(' + y0 + 'px) scale(.4)', opacity: 0 }, { transform: 'translateY(' + (y0 - lift) + 'px) scale(1.1)', opacity: 1, offset: .35 }, { transform: 'translateY(' + y1 + 'px) scale(.35)', opacity: .9 }];
    var an = dot.animate(yk.map(function (k) { return k; }), { duration: dur, easing: up ? 'cubic-bezier(.3,0,.7,1)' : 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    // el contenedor anima X y el punto Y; así sale un arco
    dot.style.position = 'absolute'; dot.style.left = '0'; dot.style.top = '0';
    var finished = false;
    function end() { if (finished) return; finished = true; wrap.remove(); after(); }
    an.onfinish = end; setTimeout(end, dur + 300);
  }
  function plusOne(from) {
    if (!from || typeof Element.prototype.animate !== 'function') return;
    var r = from.getBoundingClientRect(), s = document.createElement('span');
    s.className = 'plus'; s.textContent = '+1'; s.setAttribute('aria-hidden', 'true');
    s.style.left = (r.left + r.width / 2 - 10) + 'px'; s.style.top = (r.top - 6) + 'px';
    document.body.appendChild(s);
    s.animate([{ transform: 'translateY(0) scale(.6)', opacity: 0 }, { transform: 'translateY(-14px) scale(1.1)', opacity: 1, offset: .3 }, { transform: 'translateY(-40px) scale(1)', opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = function () { s.remove(); };
  }

  var toastTimer = 0;
  function toast(name, img) {
    var t = $('#toast');
    if (!t) return;
    var total = ($('.bt') || {}).textContent || '';
    t.innerHTML = '';
    var chk = document.createElement('span'); chk.className = 'chk'; chk.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    var p = document.createElement('p'), b = document.createElement('b');
    var sm = document.createElement('span'); sm.textContent = 'Agregado' + (total ? ' · llevas ' + total : '');
    b.textContent = name; p.append(sm, b);
    if (img) { var im = document.createElement('img'); im.src = img; im.alt = ''; t.appendChild(im); }
    t.appendChild(p);
    var btn = document.createElement('button'); btn.type = 'button'; btn.textContent = 'Ver bolsita';
    btn.addEventListener('click', function () { hide(); if (window.rvOpenBag) window.rvOpenBag(); });
    t.appendChild(btn); t.insertBefore(chk, t.firstChild);
    restart(t, 'show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hide, 3200);
    function hide() { t.classList.remove('show'); }
    t.onmouseenter = function () { clearTimeout(toastTimer); };
    t.onmouseleave = function () { toastTimer = setTimeout(hide, 1600); };
  }

  function onAdd() {
    document.addEventListener('rv:add', function (e) {
      var d = e.detail || {}, from = d.from, li = from && from.closest('li');
      var cat = from && from.closest('.cat'), im = cat && $('.cathead img', cat);
      var img = im ? (im.currentSrc || im.src) : '';
      plusOne(from);
      if (li) restart(li, 'flash');
      setTimeout(function () {
        var out = li && $('output', li); if (out) restart(out, 'tick');
        var line = $('#lines li[data-id="' + d.id + '"]'); if (line) restart(line, 'new');
        restart($('#tot'), 'roll'); restart($('.bt'), 'roll');
      }, 0);
      var to = target();
      fly(from, img, to, function () {
        if (to) restart(to.classList.contains('bar') || to.classList.contains('bagbtn') ? to : $('#pedido'), to.classList.contains('bar') || to.classList.contains('bagbtn') ? 'got' : 'jolt');
      });
      setTimeout(function () { toast(d.name || 'Producto', img); }, 0); // después de actualizar el total
    });
  }

  /* ---------- confirmación y envío ---------- */
  function onOrder() {
    document.addEventListener('rv:listo', function () {
      restart($('#foliot'), 'go');
      restart($('#listo'), 'go');
      var t = $('#toast'); if (t) t.classList.remove('show');
    });
    document.addEventListener('rv:sheet', function (e) { if (e.detail && e.detail.open) { var t = $('#toast'); if (t) t.classList.remove('show'); } });
    document.addEventListener('rv:sent', function (e) { burst((e.detail || {}).el); });
    document.addEventListener('rv:error', function (e) {
      var el = e.detail && e.detail.el, box = el && (el.closest('fieldset') || el);
      restart(box, 'field-shake');
    });
  }
  function burst(el) {
    if (!el || reduce || typeof Element.prototype.animate !== 'function') return;
    var r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var colors = ['#0d5a32', '#f4a51c', '#a3124a', '#127a3c', '#ffd36b'];
    for (var i = 0; i < 22; i++) (function (i) {
      var s = document.createElement('span');
      s.className = 'leafbit'; s.style.background = colors[i % colors.length];
      s.style.left = cx + 'px'; s.style.top = cy + 'px';
      document.body.appendChild(s);
      var ang = (Math.PI * 2 * i) / 22 + Math.random() * .4, dist = 70 + Math.random() * 110;
      var dx = Math.cos(ang) * dist, dy = Math.sin(ang) * dist - 60, rot = Math.random() * 540 - 270;
      s.animate([
        { transform: 'translate(-50%,-50%) scale(.3) rotate(0deg)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px)) scale(1) rotate(' + rot + 'deg)', opacity: 1, offset: .55 },
        { transform: 'translate(calc(-50% + ' + dx * 1.15 + 'px),calc(-50% + ' + (dy + 120) + 'px)) scale(.8) rotate(' + rot * 1.4 + 'deg)', opacity: 0 }
      ], { duration: 1100 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = function () { s.remove(); };
    })(i);
  }

  /* ---------- videos: solo se reproducen cuando se ven ---------- */
  function videos() {
    var vs = $$('.clip video');
    if (!vs.length) return;
    function play(v) { if (v.preload !== 'auto') { v.preload = 'auto'; } var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    if (reduce || !('IntersectionObserver' in window)) {
      vs.forEach(function (v) {
        v.controls = true; // sin reproducción automática: el cliente decide
      });
      return;
    }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) play(en.target); else en.target.pause(); });
    }, { threshold: 0.25 });
    vs.forEach(function (v) { io.observe(v); });
    if (fine) $$('.clip').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        c.style.setProperty('--tx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
        c.style.setProperty('--ty', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
      });
      c.addEventListener('pointerleave', function () { c.style.setProperty('--tx', 0); c.style.setProperty('--ty', 0); });
    });
  }

  safe(intro, 'intro');
  safe(smooth, 'lenis');
  safe(progress, 'progress');
  safe(split, 'split');
  safe(heroTilt, 'hero');
  safe(reveal, 'reveal');
  safe(catTilt, 'cat');
  safe(onAdd, 'add');
  safe(onOrder, 'order');
  safe(videos, 'videos');
})();
