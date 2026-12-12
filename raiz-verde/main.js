/* Raíz Verde · carrito de pedidos a WhatsApp
   Todo lo que cambia con las respuestas de la encuesta está en CONFIG. */
(function () {
  'use strict';

  var CONFIG = {
    whatsapp: '529988963685',

    // URL de la app web de Google Apps Script (ver REGISTRO.md). Vacío = no se registra
    // y el folio se arma en el celular del cliente (RV-L…).
    registroURL: '',

    // false cuando todos los precios estén confirmados: quita el aviso y los asteriscos.
    enPrueba: false,

    envio: { centrica: 45, extendida: 65 },
    envioGratisDesde: 750,    // en productos; 0 = nunca gratis

    // Zona extendida según la encuesta. Si la colonia que escribe el cliente contiene
    // alguna de estas palabras, se marca sola. Lo demás de Cancún es zona céntrica.
    extendida: ['Huayacán', 'Zona Hotelera', 'Ejido Isla Mujeres', 'Avante', 'Milagros', 'Puerto Juárez'],

    recoger: { lugar: 'Región 103, Mza 27, Lote 13', desde: '1 pm' },

    pedidoMinimo: 0,          // en pesos, solo productos. 0 = sin mínimo ("desde una pieza")
    comisionTarjeta: 0,       // porcentaje. Encuesta: sin comisión

    // Encuesta: datos en blanco. Mientras diga PENDIENTE, se le dice al cliente que se los mandan por WhatsApp.
    banco: { Banco: 'PENDIENTE', Titular: 'PENDIENTE', CLABE: 'PENDIENTE', Tarjeta: '' },

    // Días de entrega: 0 = domingo … 6 = sábado. Encuesta: domingo a viernes.
    diasEntrega: [0, 1, 2, 3, 4, 5],
    corteMismoDia: 17,        // hora (Cancún) hasta la que se acepta "Hoy" (confirmado por Jenni: 5 pm)
    corteDiaSiguiente: 22,    // después de las 10 pm ya no se acepta "Mañana"
    diasAdelante: 7
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return '$' + Math.round(n).toLocaleString('es-MX'); };
  function safe(fn, name) { try { fn(); } catch (e) { if (window.console) console.warn('[raiz-verde] ' + name, e); } }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function pendiente(v) { return !v || v === 'PENDIENTE'; }

  var T0 = Date.now(); // para el antispam: un humano tarda más de unos segundos en llenar el pedido
  var items = [];   // {id, n, p (null = se cotiza), max, li}
  var cart = {};
  var current = null; // pedido confirmado: {folio, key, msg, ...}

  /* ---------- catálogo: lee los productos del HTML y agrega los controles ---------- */
  function initCatalog() {
    $$('.list li[data-variantes]').forEach(function (li) { // pieza / semana / 21 días
      if (li.querySelector('.sizes')) return;
      var base = li.querySelector('h4').childNodes[0].textContent.trim();
      var vs = li.dataset.variantes.split('|').map(function (v, k) { var x = v.split(':'); return { k: k, l: x[0], p: Number(x[1]), max: Number(x[2] || 20) }; });
      var g = document.createElement('div');
      g.className = 'sizes'; g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', 'Presentación de ' + base);
      vs.forEach(function (v) {
        items.push({ id: li.dataset.id + '-' + v.k, n: base + ' (' + v.l.toLowerCase() + ')', p: v.p, max: v.max, li: li });
        var b = document.createElement('button');
        b.type = 'button'; b.dataset.v = v.k; b.setAttribute('role', 'radio');
        b.innerHTML = '<span></span><small></small>';
        b.firstChild.textContent = v.l.replace(', 7 bolsitas', '');
        b.lastChild.textContent = money(v.p);
        g.appendChild(b);
      });
      li.querySelector('div').appendChild(g);
      li.dataset.sel = vs.length > 1 ? 1 : 0; // la semana es lo más pedido
      li.dataset.base = base;
    });
    $$('.list li[data-id]').forEach(function (li) {
      if (li.querySelector('.qty,.toggle')) return; // idempotente
      if (li.dataset.variantes) {
        var q0 = document.createElement('span'), b0 = li.dataset.base;
        q0.className = 'qty';
        q0.innerHTML = '<button type="button" aria-label="Quitar uno de ' + b0 + '">−</button><output aria-live="polite" aria-label="Cantidad de ' + b0 + '">0</output><button type="button" aria-label="Agregar ' + b0 + '">+</button>';
        li.appendChild(q0);
        selVar(li);
        return;
      }
      var it = {
        id: li.dataset.id,
        n: li.querySelector('h4').childNodes[0].textContent.trim(),
        p: li.dataset.precio === '' ? null : Number(li.dataset.precio),
        max: Number(li.dataset.max || 20),
        li: li
      };
      items.push(it);
      if (it.max === 1) {
        var t = document.createElement('button');
        t.type = 'button'; t.className = 'toggle'; t.dataset.t = it.id;
        t.setAttribute('aria-pressed', 'false');
        t.setAttribute('aria-label', 'Me interesa: ' + it.n);
        t.textContent = 'Me interesa';
        li.appendChild(t);
      } else {
        var q = document.createElement('span');
        q.className = 'qty';
        q.innerHTML = '<button type="button" data-m="' + it.id + '" aria-label="Quitar uno de ' + it.n + '">−</button>' +
          '<output aria-live="polite" aria-label="Cantidad de ' + it.n + '">0</output>' +
          '<button type="button" data-p="' + it.id + '" aria-label="Agregar ' + it.n + '">+</button>';
        li.appendChild(q);
      }
    });
    if (!CONFIG.enPrueba) document.body.classList.remove('prueba');

    try { var saved = JSON.parse(localStorage.getItem('rv-cart') || '{}'); for (var k in saved) if (find(k)) cart[k] = Math.min(saved[k] | 0, find(k).max); } catch (e) {}

    $('#menu').addEventListener('keydown', function (e) {
      var b = e.target.closest('.sizes [data-v]'); if (!b) return;
      var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return;
      e.preventDefault();
      var all = $$('[data-v]', b.parentNode), n = all[(all.indexOf(b) + d + all.length) % all.length];
      n.click(); n.focus();
    });
    $('#menu').addEventListener('click', function (e) {
      var v = e.target.closest('[data-v]');
      if (v) { var vl = v.closest('li'); vl.dataset.sel = v.dataset.v; selVar(vl); render(); return; }
      var p = e.target.closest('[data-p]'), m = e.target.closest('[data-m]'), t = e.target.closest('[data-t]');
      if (p) { var it = find(p.dataset.p); if ((cart[it.id] || 0) >= it.max) return; cart[it.id] = (cart[it.id] || 0) + 1; bump(); emit('rv:add', { id: it.id, name: it.n, from: p }); }
      else if (m) { if (!cart[m.dataset.m]) return; cart[m.dataset.m]--; if (!cart[m.dataset.m]) delete cart[m.dataset.m]; }
      else if (t) { if (cart[t.dataset.t]) delete cart[t.dataset.t]; else { cart[t.dataset.t] = 1; bump(); emit('rv:add', { id: t.dataset.t, name: find(t.dataset.t).n, from: t }); } }
      else return;
      changed();
    });
  }
  function selVar(li) { // apunta los botones +/− a la presentación elegida
    var id = li.dataset.id + '-' + li.dataset.sel, bs = li.querySelectorAll('.qty button');
    bs[0].dataset.m = id; bs[1].dataset.p = id;
    li.querySelector('.price').textContent = money(find(id).p);
  }
  function find(id) { for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i]; return null; }
  function emit(n, d) { try { document.dispatchEvent(new CustomEvent(n, { detail: d })); } catch (e) {} }
  function sheetMode() { return window.matchMedia('(max-width: 960px)').matches; }
  function goTo(el, off) {
    if (!el) return;
    var y = el.getBoundingClientRect().top + window.pageYOffset + (off == null ? -84 : off);
    if (window.rvLenis) window.rvLenis.scrollTo(Math.max(0, y), { duration: 1.1 });
    else window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }
  function inBag(el) { // centra un campo dentro de la bolsita (que tiene su propio scroll)
    var bag = $('#pedido'), br = bag.getBoundingClientRect(), er = el.getBoundingClientRect();
    if (bag.scrollHeight > bag.clientHeight + 4) bag.scrollTo({ top: bag.scrollTop + er.top - br.top - bag.clientHeight / 3, behavior: 'smooth' });
    if (!sheetMode()) { er = el.getBoundingClientRect(); if (er.top < 70 || er.bottom > window.innerHeight) goTo(el, -window.innerHeight / 3); }
  }
  var lastFocus = null;
  function openSheet() {
    var bag = $('#pedido'), html = document.documentElement;
    if (html.classList.contains('sheet-open')) return;
    lastFocus = document.activeElement;
    html.classList.add('sheet-open');
    bag.setAttribute('role', 'dialog'); bag.setAttribute('aria-modal', 'true');
    if (window.rvLenis) window.rvLenis.stop();
    setTimeout(function () { $('#sheetclose').focus({ preventScroll: true }); }, 60);
    emit('rv:sheet', { open: true });
  }
  function closeSheet(noFocus) {
    var bag = $('#pedido'), html = document.documentElement;
    if (!html.classList.contains('sheet-open')) return;
    html.classList.remove('sheet-open');
    bag.removeAttribute('role'); bag.removeAttribute('aria-modal');
    if (window.rvLenis) window.rvLenis.start();
    if (!noFocus && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    emit('rv:sheet', { open: false });
  }
  function openBag() {
    var bag = $('#pedido');
    if (sheetMode()) { openSheet(); return; }
    goTo(bag, -84);
    var target = $('#armar').hidden ? $('#foliot') : (totals().ls.length ? $('#nom') : null);
    if (target) setTimeout(function () { target.focus({ preventScroll: true }); }, 700);
  }
  window.rvOpenBag = openBag;
  function bump() { $$('.cnt').forEach(function (e) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }); }
  function changed() {
    try { localStorage.setItem('rv-cart', JSON.stringify(cart)); } catch (e) {}
    if (current) backToForm(); // si cambia la bolsita, el pedido confirmado ya no aplica
    render();
  }

  /* ---------- cálculo y resumen ---------- */
  function val(name) { var r = $('input[name="' + name + '"]:checked'); return r ? r.value : ''; }
  function totals() {
    var ls = items.filter(function (i) { return cart[i.id]; });
    var sub = 0, piezas = 0;
    ls.forEach(function (i) { piezas += cart[i.id]; if (i.p) sub += i.p * cart[i.id]; });
    var zona = val('zona');
    var gratis = !!CONFIG.envioGratisDesde && sub >= CONFIG.envioGratisDesde;
    var envio = !ls.length || zona === 'recoger' || gratis ? 0 : (zona === 'centrica' || zona === 'extendida') ? (gratis ? 0 : CONFIG.envio[zona]) : null;
    var com = val('pago') === 'tarjeta' && CONFIG.comisionTarjeta ? Math.round((sub + (envio || 0)) * CONFIG.comisionTarjeta) / 100 : 0;
    return { ls: ls, sub: sub, piezas: piezas, zona: zona, envio: envio, gratis: gratis, com: Math.round(com), total: sub + (envio || 0) + Math.round(com) };
  }
  function render() {
    var t = totals();
    $$('.list li[data-id]').forEach(function (li) {
      var vid = li.dataset.variantes ? li.dataset.id + '-' + li.dataset.sel : li.dataset.id;
      var n = cart[vid] || 0, q = li.querySelector('.qty'), tg = li.querySelector('.toggle');
      $$('.sizes [data-v]', li).forEach(function (b) {
        var on = b.dataset.v === li.dataset.sel, c = cart[li.dataset.id + '-' + b.dataset.v] || 0;
        b.setAttribute('aria-checked', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
        b.classList.toggle('has', c > 0); b.dataset.c = c || '';
      });
      if (q) { q.querySelector('output').textContent = n; q.classList.toggle('on', n > 0); q.querySelector('[data-m]').disabled = !n; }
      if (tg) { tg.setAttribute('aria-pressed', n ? 'true' : 'false'); tg.textContent = n ? 'Agregada ✓' : 'Me interesa'; }
    });
    $('#lines').innerHTML = '';
    t.ls.forEach(function (i) {
      var li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'); li.dataset.id = i.id;
      a.textContent = (i.max === 1 ? '' : cart[i.id] + ' × ') + i.n;
      b.textContent = i.p ? money(i.p * cart[i.id]) : 'se cotiza';
      li.append(a, b); $('#lines').appendChild(li);
    });
    $('#empty').hidden = t.ls.length > 0;
    $('#count').textContent = t.piezas ? (t.piezas === 1 ? '1 producto' : t.piezas + ' productos') : 'vacía';
    $('#sub').textContent = money(t.sub);
    $('#env').textContent = !t.ls.length ? '—' : t.zona === 'recoger' ? 'recoges tú' : t.envio === null ? (t.zona === 'nose' ? 'por confirmar' : 'elige cómo recibes') : t.envio === 0 ? 'gratis' : money(t.envio);
    $('#gratis').textContent = !t.ls.length || t.zona === 'recoger' || !CONFIG.envioGratisDesde ? '' : t.gratis ? 'Tu envío es gratis.' : 'Te faltan ' + money(CONFIG.envioGratisDesde - t.sub) + ' para envío gratis.';
    $('#comrow').hidden = !t.com;
    $('#com').textContent = money(t.com);
    $('#tot').textContent = money(t.total) + (t.ls.length && t.envio === null ? ' + envío' : '');
    $$('.cnt').forEach(function (e) { e.textContent = t.piezas; });
    $('.bt').textContent = money(t.total);
    cambio();
    emit('rv:render', t);
    return t;
  }

  /* ---------- formulario ---------- */
  function initForm() {
    $$('[data-envio]').forEach(function (e) { e.textContent = money(CONFIG.envio[e.dataset.envio]); });
    safe(fillDays, 'days');
    if (CONFIG.comisionTarjeta) $('#tarjetai').textContent = 'llevamos terminal · +' + CONFIG.comisionTarjeta + '%';
    $('#col').addEventListener('input', function () {
      var c = norm(this.value);
      if (c.length > 3 && CONFIG.extendida.some(function (x) { return c.indexOf(norm(x)) > -1; })) {
        var z = $('input[name=zona][value=extendida]'); if (!z.checked) { z.checked = true; render(); }
      }
    });

    $('#f').addEventListener('change', function (e) {
      if (e.target.name === 'pago') {
        ['transferencia', 'efectivo', 'tarjeta'].forEach(function (p) { $('#pay-' + p).hidden = e.target.value !== p; });
      }
      if (e.target.name === 'zona') { var rec = e.target.value === 'recoger'; $('#domicilio').hidden = rec; $('#recogenota').hidden = !rec; }
      if (e.target.name === 'zona' || e.target.name === 'pago') { e.target.closest('fieldset').removeAttribute('aria-invalid'); render(); }
      if (current) backToForm();
      if ($('#err').textContent) $('#err').textContent = '';
    });
    $('#f').addEventListener('input', function (e) { if ($('#err').textContent) $('#err').textContent = ''; if (e.target.getAttribute('aria-invalid')) e.target.removeAttribute('aria-invalid'); if (e.target.id === 'conc') { this.dataset.exacto = ''; pressCash(); cambio(); } });

    $('#quick').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cash]'); if (!b) return;
      var f = $('#f');
      if (b.dataset.cash === 'exacto') { f.dataset.exacto = '1'; $('#conc').value = totals().envio === null ? '' : totals().total; }
      else { f.dataset.exacto = ''; $('#conc').value = b.dataset.cash; }
      $('#conc').removeAttribute('aria-invalid');
      pressCash(); cambio();
    });

    $('#f').addEventListener('submit', submit);
    $('#editar').addEventListener('click', function () { backToForm(); $('#nom').focus(); });
    $('#otro').addEventListener('click', function () {
      for (var k in cart) delete cart[k];
      try { localStorage.removeItem('rv-cart'); } catch (e) {}
      $('#nota').value = ''; $('#conc').value = '';
      backToForm(); render();
      closeSheet(true); goTo($('#menu'), -70);
    });
    $('#walink').addEventListener('click', function () {
      // ya se mandó: el siguiente pedido lleva folio nuevo
      try { var l = JSON.parse(sessionStorage.getItem('rv-last') || 'null'); if (l) { l.enviado = true; sessionStorage.setItem('rv-last', JSON.stringify(l)); } } catch (x) {}
      $('#nexttxt').textContent = 'Si WhatsApp no se abrió, toca el botón otra vez.';
      $('#ubic').classList.add('now');
      $('#ubic b').textContent = 'Ahora comparte tu ubicación actual en el chat';
      $('#otro').hidden = false;
      emit('rv:sent', { el: $('#walink') });
    });
    $('#copyclabe').addEventListener('click', function () {
      var b = this, v = String(CONFIG.banco.CLABE || '').replace(/\s/g, '');
      var done = function () { b.textContent = 'CLABE copiada'; setTimeout(function () { b.textContent = 'Copiar CLABE'; }, 2000); };
      if (navigator.clipboard) navigator.clipboard.writeText(v).then(done, function () {}); else done();
    });

    try { var d = JSON.parse(localStorage.getItem('rv-datos') || '{}'); ['nom', 'dir', 'col'].forEach(function (k) { if (d[k]) $('#' + k).value = d[k]; }); } catch (e) {}
  }
  function pressCash() {
    var v = $('#conc').value, ex = $('#f').dataset.exacto === '1';
    $$('#quick [data-cash]').forEach(function (b) { b.setAttribute('aria-pressed', (b.dataset.cash === 'exacto' ? ex : !ex && b.dataset.cash === v) ? 'true' : 'false'); });
  }
  function cambio() {
    var el = $('#cambio'); if (!el) return;
    var t = totals(), v = Number($('#conc').value);
    if ($('#f').dataset.exacto === '1') { el.textContent = 'Pagas con el monto exacto.'; if (t.envio !== null) $('#conc').value = t.total; return; }
    if (!v || !t.ls.length) { el.textContent = ''; return; }
    if (t.envio === null) { el.textContent = 'Te confirmamos el envío y el cambio por WhatsApp.'; return; }
    el.textContent = v < t.total ? 'Ese monto es menor que el total (' + money(t.total) + ').' : 'Te llevamos ' + money(v - t.total) + ' de cambio.';
  }

  function validate(t) {
    var bad = function (el, msg) { el.setAttribute('aria-invalid', 'true'); return { el: el, msg: msg }; };
    if (!t.ls.length) return { el: $('#menu-t'), msg: 'Tu bolsita está vacía. Agrega al menos un producto del menú.' };
    if (CONFIG.pedidoMinimo && t.sub < CONFIG.pedidoMinimo) return { el: $('#menu-t'), msg: 'El pedido mínimo es de ' + money(CONFIG.pedidoMinimo) + ' en productos. Te faltan ' + money(CONFIG.pedidoMinimo - t.sub) + '.' };
    if (!$('#nom').value.trim()) return bad($('#nom'), 'Escribe tu nombre para saber de quién es el pedido.');
    var rec = t.zona === 'recoger';
    if (!t.zona) return { el: bad($('#zona'), '').el.querySelector('input'), msg: 'Elige cómo recibes tu pedido. Si no sabes tu zona, marca «No sé mi zona».' };
    if (!rec && !$('#dir').value.trim()) return bad($('#dir'), 'Escribe tu calle y número para la entrega.');
    if (!rec && !$('#col').value.trim()) return bad($('#col'), 'Escribe tu colonia o supermanzana.');
    var pago = val('pago');
    if (!pago) return { el: bad($('#pago'), '').el.querySelector('input'), msg: 'Elige cómo vas a pagar.' };
    if (pago === 'efectivo') {
      var v = Number($('#conc').value), ex = $('#f').dataset.exacto === '1';
      if (!ex && !v) return bad($('#conc'), 'Dinos con cuánto vas a pagar para llevarte cambio.');
      if (!ex && t.envio !== null && v < t.total) return bad($('#conc'), 'El monto con el que pagas es menor que el total (' + money(t.total) + ').');
    }
    return null;
  }

  function buildMsg(folio, t, d) {
    var L = [];
    L.push('*Pedido web #' + folio + '*');
    L.push('Hola Jenni, quiero hacer este pedido:');
    L.push('');
    t.ls.forEach(function (i) {
      L.push(i.p ? '• ' + cart[i.id] + ' × ' + i.n + ': ' + money(i.p * cart[i.id]) : '• ' + i.n + ' (quiero información)');
    });
    L.push('');
    L.push('Productos: ' + money(t.sub));
    if (t.zona === 'recoger') L.push('Envío: paso a recoger');
    else L.push(t.envio === null ? 'Envío: por confirmar (no sé mi zona)' : 'Envío zona ' + (t.zona === 'centrica' ? 'céntrica' : 'extendida') + ': ' + (t.envio === 0 ? 'gratis' : money(t.envio)));
    if (t.com) L.push('Comisión tarjeta: ' + money(t.com));
    L.push('*Total: ' + money(t.total) + (t.envio === null ? ' + envío' : '') + '*');
    L.push('');
    L.push('Nombre: ' + d.nombre);
    if (t.zona === 'recoger') L.push('*Paso a recoger* a ' + CONFIG.recoger.lugar + ': ' + d.entrega);
    else { L.push('Dirección: ' + d.direccion + ', ' + d.colonia); L.push('Entrega: ' + d.entrega); }
    if (d.pago === 'transferencia') L.push('Pago: Transferencia al recibir (mando mi comprobante por aquí)');
    if (d.pago === 'efectivo') L.push('Pago: Efectivo, ' + (d.pagaCon === 'exacto' ? 'pago con el monto exacto' : 'pago con ' + money(d.pagaCon) + (t.envio === null ? '' : ' (cambio: ' + money(d.pagaCon - t.total) + ')')));
    if (d.pago === 'tarjeta') L.push('Pago: *PAGA CON TARJETA*' + (t.zona === 'recoger' ? '' : ' (traer terminal)'));
    if (d.notas) L.push('Notas: ' + d.notas);
    if (t.zona !== 'recoger') { L.push(''); L.push('Ahorita te comparto mi ubicación actual.'); }
    return L.join('\n');
  }

  function localFolio() {
    var n = new Date(), p = function (x) { return String(x).padStart(2, '0'); };
    return 'RV-L' + p(n.getDate()) + p(n.getHours()) + p(n.getMinutes()) + Math.floor(Math.random() * 10);
  }
  function register(data) {
    if (!CONFIG.registroURL || !window.fetch) return Promise.resolve(null);
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 7000);
    // text/plain evita el preflight CORS; Apps Script devuelve {ok, folio}
    return fetch(CONFIG.registroURL, { method: 'POST', body: JSON.stringify(data), signal: ctrl ? ctrl.signal : undefined, redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (j) { clearTimeout(timer); return j && j.ok && j.folio ? j.folio : null; })
      .catch(function () { clearTimeout(timer); return null; });
  }

  function submit(e) {
    e.preventDefault();
    var btn = $('#send'); if (btn.getAttribute('aria-busy') === 'true') return;
    $$('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); });
    var t = render(), bad = validate(t);
    $('#err').textContent = bad ? bad.msg : '';
    if (bad) { if (bad.el) { bad.el.focus({ preventScroll: true }); inBag(bad.el); emit('rv:error', { el: bad.el }); } return; }

    var d = {
      nombre: $('#nom').value.trim(), direccion: val('zona') === 'recoger' ? '' : $('#dir').value.trim(), colonia: val('zona') === 'recoger' ? '' : $('#col').value.trim(),
      entrega: $('#dia').value, pago: val('pago'), notas: $('#nota').value.trim(),
      pagaCon: val('pago') !== 'efectivo' ? '' : ($('#f').dataset.exacto === '1' ? 'exacto' : Number($('#conc').value))
    };
    try { localStorage.setItem('rv-datos', JSON.stringify({ nom: d.nombre, dir: $('#dir').value.trim(), col: $('#col').value.trim() })); } catch (x) {}

    var productos = t.ls.map(function (i) { return (i.max === 1 ? '' : cart[i.id] + ' × ') + i.n; }).join('; ');
    var key = JSON.stringify([cart, d, t.total]);
    var last = null; try { last = JSON.parse(sessionStorage.getItem('rv-last') || 'null'); } catch (x) {}

    var finish = function (folio) {
      btn.removeAttribute('aria-busy'); btn.textContent = 'Confirmar pedido';
      try { sessionStorage.setItem('rv-last', JSON.stringify({ key: key, folio: folio })); } catch (x) {}
      current = { folio: folio };
      showListo(folio, buildMsg(folio, t, d), d.pago, t.zona === 'recoger');
    };
    if (last && last.key === key) return finish(last.folio); // mismo pedido: mismo folio, sin registrar doble
    // si corrigió el pedido antes de mandarlo, se actualiza la misma fila y conserva su folio
    var reemplaza = last && !last.enviado && /^RV-\d+$/.test(last.folio) ? last.folio : '';

    btn.setAttribute('aria-busy', 'true'); btn.textContent = 'Confirmando…';
    register({
      nombre: d.nombre, productos: productos, piezas: t.piezas, subtotal: t.sub,
      envio: t.envio === null ? 'por confirmar' : t.envio, comision: t.com, total: t.total,
      zona: { centrica: 'Céntrica', extendida: 'Extendida', nose: 'No sabe', recoger: 'Recoge' }[t.zona],
      direccion: d.direccion, colonia: d.colonia, entrega: d.entrega,
      pago: { transferencia: 'Transferencia', efectivo: 'Efectivo', tarjeta: 'Tarjeta' }[d.pago],
      pagaCon: d.pagaCon, notas: d.notas, reemplaza: reemplaza, web: $('#web').value, t: Date.now() - T0
    }).then(function (folio) { finish(folio || (last && !last.enviado && last.folio) || localFolio()); });
  }

  function showListo(folio, msg, pago, rec) {
    $('#armar').hidden = true; $('#listo').hidden = false;
    $('#foliot').textContent = 'Pedido web #' + folio;
    $('#nexttxt').textContent = 'Falta un paso: mándalo por WhatsApp para que llegue a Raíz Verde.';
    $('#prev').textContent = msg;
    $('#walink').href = 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(msg);
    $('#ubic').classList.remove('now');
    $('#ubic b').textContent = 'Después, comparte tu ubicación actual';
    $('#otro').hidden = true;
    $('#ubic').hidden = !!rec;

    var b = CONFIG.banco, rows = Object.keys(b).filter(function (k) { return !pendiente(b[k]); });
    $('#banco').hidden = pago !== 'transferencia';
    var dl = $('#bancodl'); dl.innerHTML = '';
    rows.forEach(function (k) { var w = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = b[k]; w.append(dt, dd); dl.appendChild(w); });
    if (!rows.length) { var p = document.createElement('p'); p.className = 'help'; p.textContent = 'Te mandamos los datos para transferir en el chat.'; dl.appendChild(p); }
    $('#copyclabe').hidden = pendiente(b.CLABE);

    var bag = $('#pedido');
    bag.scrollTop = 0;
    if (sheetMode()) openSheet(); else goTo(bag, -84);
    $('#foliot').focus({ preventScroll: true });
    emit('rv:listo', { folio: folio });
  }
  function backToForm() {
    current = null;
    $('#listo').hidden = true; $('#armar').hidden = false;
  }

  /* ---------- días de entrega (hora de Cancún) ---------- */
  function fillDays() {
    var parts = {};
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Cancun', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (x) { parts[x.type] = Number(x.value); });
    var hoy = Date.UTC(parts.year, parts.month - 1, parts.day), hora = parts.hour;
    var fmt = new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });
    var opts = [];
    for (var i = 0; i <= CONFIG.diasAdelante; i++) {
      var d = new Date(hoy + i * 864e5);
      if (CONFIG.diasEntrega.indexOf(d.getUTCDay()) < 0) continue;
      if (i === 0 && hora >= CONFIG.corteMismoDia) continue;
      if (i === 1 && hora >= CONFIG.corteDiaSiguiente) continue;
      var f = fmt.format(d).replace(',', '');
      opts.push(i === 0 ? 'Hoy, ' + f : i === 1 ? 'Mañana, ' + f : f.charAt(0).toUpperCase() + f.slice(1));
    }
    if (opts.length) $('#dia').innerHTML = opts.map(function (o) { return '<option>' + o + '</option>'; }).join('');
  }

  /* ---------- navegación: chips activos, barra móvil ---------- */
  function initNav() {
    $$('[data-go]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        openBag();
      });
    });
    $('#sheetclose').addEventListener('click', function () { closeSheet(); });
    $('#scrim').addEventListener('click', function () { closeSheet(); });
    $('#vermenu').addEventListener('click', function () { closeSheet(true); goTo($('#menu'), -70); });
    document.addEventListener('keydown', function (e) {
      if (!document.documentElement.classList.contains('sheet-open')) return;
      if (e.key === 'Escape') { closeSheet(); return; }
      if (e.key !== 'Tab') return;
      var f = $$('#pedido button, #pedido a[href], #pedido input, #pedido select, #pedido textarea, #pedido [tabindex="-1"]:focus').filter(function (x) { return !x.disabled && x.offsetParent !== null && !x.closest('.hp'); });
      if (!f.length) return;
      var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
      else if (!$('#pedido').contains(document.activeElement)) { e.preventDefault(); a.focus(); }
    });
    window.matchMedia('(max-width: 960px)').addEventListener('change', function (m) { if (!m.matches) closeSheet(true); });
    // enlaces internos con scroll suave
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]:not([data-go])');
      if (!a || a.getAttribute('href').length < 2) return;
      var el = document.getElementById(a.getAttribute('href').slice(1));
      if (!el || el.closest('#pedido')) return;
      e.preventDefault();
      goTo(el, a.closest('.chips') ? -124 : -76);
      if (a.classList.contains('skip')) el.focus({ preventScroll: true });
    });
    if (!('IntersectionObserver' in window)) return;
    var chips = $$('.chips a');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting) return;
        chips.forEach(function (c) { c.setAttribute('aria-current', c.getAttribute('href') === '#' + en.target.id ? 'true' : 'false'); });
      });
    }, { rootMargin: '-140px 0px -55% 0px', threshold: 0 });
    $$('.cat').forEach(function (c) { io.observe(c); });

    var bar = $('.bar');
    new IntersectionObserver(function (es) { bar.classList.toggle('off', es[0].isIntersecting); }, { threshold: 0.01 }).observe($('#pedido'));
  }

  /* ---------- fichas de producto (póster con ingredientes y beneficios) ---------- */
  function initFichas() {
    var dlg = $('#ficha'), cur = null;
    if (!dlg || typeof dlg.showModal !== 'function') return;
    $$('.list li[data-ficha]').forEach(function (li) {
      var name = li.dataset.base || li.querySelector('h4').childNodes[0].textContent.trim();
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'thumb'; b.setAttribute('aria-label', 'Ver ingredientes y beneficios de ' + name);
      b.innerHTML = '<img src="' + li.dataset.ficha.replace('fichas/', 'fichas/mini/') + '" alt="" loading="lazy" decoding="async" width="64" height="64"><span aria-hidden="true">Ver</span>';
      b.addEventListener('click', function () { open(li, name); });
      li.querySelector('div').insertBefore(b, li.querySelector('div').firstChild);
    });
    function open(li, name) {
      cur = li;
      $('#fichaimg').src = li.dataset.ficha;
      $('#fichaimg').alt = 'Ficha de ' + name + ': ingredientes y beneficios';
      $('#ficha-t').textContent = name;
      $('#fichaprecio').textContent = li.querySelector('.price').textContent + (li.dataset.variantes ? ' · ' + ($('.sizes [aria-checked=true] span', li) || { textContent: '' }).textContent.toLowerCase() : '');
      if (window.rvLenis) window.rvLenis.stop();
      dlg.showModal();
      document.documentElement.classList.add('ficha-open');
    }
    function close() { dlg.classList.add('closing'); setTimeout(function () { dlg.classList.remove('closing'); dlg.close(); }, 220); }
    dlg.addEventListener('close', function () { document.documentElement.classList.remove('ficha-open'); if (window.rvLenis && !document.documentElement.classList.contains('sheet-open')) window.rvLenis.start(); });
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    $('#fichax').addEventListener('click', close);
    $('#fichaadd').addEventListener('click', function () {
      var li = cur; close();
      setTimeout(function () { var b = li && (li.querySelector('.qty [data-p]') || li.querySelector('[data-t]')); if (b) b.click(); }, 240);
    });
  }

  function boot() {
    safe(initCatalog, 'catalog');
    safe(initForm, 'form');
    safe(initNav, 'nav');
    safe(initFichas, 'fichas');
    safe(render, 'render');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
