/* Raíz Verde · aviso de cookies y analítica (Google Analytics 4, gratis).
   Nada de Google se carga hasta que la persona pulsa «Aceptar».
   Mientras GA_ID esté vacío no hay analítica, así que tampoco sale el aviso. */
(function () {
  'use strict';
  var GA_ID = ''; // [RELLENAR: ID de medición de Google Analytics 4, empieza con «G-»]
  var KEY = 'rv-cookies';            // 'si' | 'no' (se recuerda 6 meses)
  var VIGENCIA = 180 * 864e5;

  function leer() {
    try { var v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && Date.now() - v.t < VIGENCIA) return v.v; } catch (e) {}
    return null;
  }
  function guardar(v) { try { localStorage.setItem(KEY, JSON.stringify({ v: v, t: Date.now() })); } catch (e) {} }

  var cargado = false;
  function cargarGA() {
    if (cargado || !GA_ID) return;
    cargado = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }
  function evento(n, p) { if (cargado && window.gtag) window.gtag('event', n, p || {}); }

  function aviso() {
    if (document.getElementById('cookies')) return;
    var box = document.createElement('section');
    box.id = 'cookies'; box.className = 'cookies'; box.setAttribute('aria-labelledby', 'cookies-t');
    box.innerHTML = '<h2 id="cookies-t">¿Nos dejas medir las visitas?</h2>' +
      '<p>Usamos Google Analytics para saber cuántas personas visitan la página y qué productos ven. Solo se activa si aceptas. ' +
      '<a href="aviso-de-privacidad.html#cookies">Más información</a></p>' +
      '<div class="row"><button type="button" data-c="no">Rechazar</button><button type="button" data-c="si">Aceptar</button></div>';
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-c]'); if (!b) return;
      guardar(b.dataset.c);
      if (b.dataset.c === 'si') cargarGA();
      box.remove();
    });
    document.body.appendChild(box);
  }

  function boot() {
    if (!GA_ID) return;
    var v = leer();
    if (v === 'si') cargarGA(); else if (v !== 'no') aviso();
    document.querySelectorAll('[data-cookies]').forEach(function (b) {
      b.hidden = false;
      b.addEventListener('click', function () {
        // si ya había aceptado y ahora rechaza, se deja de medir al recargar la página
        try { localStorage.removeItem(KEY); } catch (e) {}
        aviso();
        var f = document.querySelector('#cookies button'); if (f) f.focus();
      });
    });
    // momentos clave del pedido (solo si hay permiso)
    document.addEventListener('rv:add', function (e) { evento('add_to_cart', { item_name: (e.detail || {}).name }); });
    document.addEventListener('rv:listo', function () { evento('pedido_confirmado'); });
    document.addEventListener('rv:sent', function () { evento('pedido_whatsapp'); });
  }
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot(); } catch (e) {}
})();
