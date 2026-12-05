/* core.js — efectos compartidos (IIFE, sin módulos) */
(function () {
  "use strict";
  var safe = function (fn, name) { try { fn(); } catch (e) { console.warn("[init]", name, e); } };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var finePointer = window.matchMedia("(hover:hover) and (pointer:fine)").matches;

  function initSplash() {
    var sp = $("[data-splash]"); if (!sp) return;
    var hide = function () { sp.classList.add("is-out"); document.documentElement.classList.add("is-ready"); };
    if (document.readyState === "complete") setTimeout(hide, 500);
    else window.addEventListener("load", function () { setTimeout(hide, 350); });
    setTimeout(hide, 3200);
  }

  function initNav() {
    var nav = $(".nav"); if (!nav) return;
    var onScroll = function () { nav.classList.toggle("is-solid", window.scrollY > 40); };
    onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
    var btn = $(".nav-burger"), menu = $(".nav-links");
    if (btn && menu) {
      btn.addEventListener("click", function () {
        var open = document.body.classList.toggle("menu-open");
        btn.setAttribute("aria-expanded", open ? "true" : "false");
      });
      $$("a", menu).forEach(function (a) { a.addEventListener("click", function () { document.body.classList.remove("menu-open"); btn.setAttribute("aria-expanded", "false"); }); });
    }
  }

  function initProgress() {
    var bar = $(".progress"); if (!bar) return;
    var tick = function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (h > 0 ? window.scrollY / h : 0) + ")";
    };
    tick(); window.addEventListener("scroll", tick, { passive: true });
  }

  function initSplit() {
    $$("[data-split]").forEach(function (el) {
      if (el.dataset.splitDone) return; el.dataset.splitDone = "1";
      var i = 0;
      var walk = function (node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (c) {
          if (c.nodeType === 3) {
            var frag = document.createDocumentFragment();
            c.textContent.split(/(\s+)/).forEach(function (w) {
              if (!w) return;
              if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
              var o = document.createElement("span"); o.className = "w";
              var inn = document.createElement("span"); inn.className = "wi"; inn.textContent = w;
              inn.style.transitionDelay = (i++ * 55) + "ms";
              o.appendChild(inn); frag.appendChild(o);
            });
            node.replaceChild(frag, c);
          } else if (c.nodeType === 1 && c.tagName !== "BR") walk(c);
        });
      };
      walk(el);
    });
  }

  function initReveal() {
    var els = $$(".reveal, [data-split]");
    var show = function (el) { el.classList.add("is-visible"); };
    if (!("IntersectionObserver" in window)) { els.forEach(show); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.02, rootMargin: "0px 0px -6% 0px" });
    els.forEach(function (el) { io.observe(el); });
    setTimeout(function () { els.forEach(show); }, 6000);
  }

  function initCounters() {
    var els = $$("[data-count-to]"); if (!els.length) return;
    var run = function (el) {
      var to = parseFloat(el.dataset.countTo), dec = (el.dataset.countTo.split(".")[1] || "").length;
      var t0 = performance.now(), dur = 1600;
      var step = function (t) {
        var p = Math.min(1, (t - t0) / dur), v = to * (1 - Math.pow(1 - p, 3));
        el.textContent = v.toLocaleString("es-MX", { minimumFractionDigits: dec, maximumFractionDigits: dec });
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    var io = new IntersectionObserver(function (en) { en.forEach(function (e) { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } }); }, { threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
  }

  function initTilt() {
    if (!finePointer) return;
    $$("[data-tilt]").forEach(function (card) {
      var max = parseFloat(card.dataset.tilt) || 8;
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", (x * 100) + "%"); card.style.setProperty("--my", (y * 100) + "%");
        card.style.transform = "perspective(900px) rotateX(" + ((0.5 - y) * max) + "deg) rotateY(" + ((x - 0.5) * max) + "deg) translateZ(0)";
      });
      card.addEventListener("pointerleave", function () { card.style.transform = ""; });
    });
  }

  function initMagnetic() {
    if (!finePointer) return;
    $$("[data-magnetic]").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.25) + "px," + ((e.clientY - r.top - r.height / 2) * 0.3) + "px)";
      });
      b.addEventListener("pointerleave", function () { b.style.transform = ""; });
    });
  }

  function initCursor() {
    if (!finePointer || !document.body.hasAttribute("data-cursor")) return;
    var dot = document.createElement("div"), ring = document.createElement("div");
    dot.className = "cur-dot"; ring.className = "cur-ring";
    document.body.appendChild(dot); document.body.appendChild(ring);
    var x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
    window.addEventListener("pointermove", function (e) { document.documentElement.classList.add("cur-on"); x = e.clientX; y = e.clientY; dot.style.transform = "translate(" + x + "px," + y + "px)"; });
    (function loop() { rx += (x - rx) * 0.16; ry += (y - ry) * 0.16; ring.style.transform = "translate(" + rx + "px," + ry + "px)"; requestAnimationFrame(loop); })();
    $$("a,button,[data-tilt],input,select,textarea,label").forEach(function (el) {
      el.addEventListener("pointerenter", function () { ring.classList.add("is-hover"); });
      el.addEventListener("pointerleave", function () { ring.classList.remove("is-hover"); });
    });
    document.documentElement.classList.add("has-cursor");
  }

  function initScrollFX() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    $$("[data-speed]").forEach(function (el) {
      gsap.to(el, { yPercent: parseFloat(el.dataset.speed) * 100, ease: "none", scrollTrigger: { trigger: el.closest("section") || el, start: "top bottom", end: "bottom top", scrub: 0.5 } });
    });
    var sec = $(".showcase"), track = $("[data-showcase]");
    if (sec && track) {
      var mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", function () {
        sec.classList.add("is-pinned");
        var dist = function () { return Math.max(0, track.scrollWidth - window.innerWidth + 48); };
        gsap.to(track, { x: function () { return -dist(); }, ease: "none",
          scrollTrigger: { trigger: sec, start: "top top", end: function () { return "+=" + (dist() + window.innerHeight * 0.3); }, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 } });
        return function () { sec.classList.remove("is-pinned"); };
      });
    }
    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  }

  function confetti(colors) {
    var c = document.createElement("canvas"); c.className = "confetti"; document.body.appendChild(c);
    var ctx = c.getContext("2d"), W = c.width = innerWidth, H = c.height = innerHeight, parts = [];
    for (var i = 0; i < 140; i++) parts.push({ x: W / 2, y: H * 0.6, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 18 - 6, r: Math.random() * 6 + 4, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, c: colors[i % colors.length] });
    var t0 = performance.now();
    (function loop(t) {
      ctx.clearRect(0, 0, W, H);
      parts.forEach(function (p) { p.vy += 0.45; p.x += p.vx; p.y += p.vy; p.a += p.va; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); });
      if (t - t0 < 2600) requestAnimationFrame(loop); else c.remove();
    })(t0);
  }

  function initForm() {
    $$("form[data-demo-form]").forEach(function (f) {
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var btn = $("button[type=submit]", f); if (btn) { btn.disabled = true; btn.classList.add("is-loading"); }
        setTimeout(function () {
          f.classList.add("is-sent");
          var ok = $(".form-ok", f.parentNode); if (ok) ok.hidden = false;
          var cs = getComputedStyle(document.documentElement);
          confetti([cs.getPropertyValue("--accent").trim() || "#e0912f", cs.getPropertyValue("--accent-2").trim() || "#7a4529", cs.getPropertyValue("--ink").trim() || "#222"]);
        }, 900);
      });
    });
  }

  function initFlip() { $$(".flip").forEach(function (b) { b.addEventListener("click", function () { b.classList.toggle("is-on"); }); }); }

  function initYear() { $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); }); }

  function boot() {
    safe(initSplash, "splash"); safe(initNav, "nav"); safe(initProgress, "progress");
    safe(initSplit, "split"); safe(initReveal, "reveal"); safe(initCounters, "counters");
    safe(initTilt, "tilt"); safe(initMagnetic, "magnetic"); safe(initCursor, "cursor");
    safe(initScrollFX, "scrollfx"); safe(initForm, "form"); safe(initYear, "year"); safe(initFlip, "flip");
    if (typeof window.__SCENE__ === "function") safe(window.__SCENE__, "scene");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
