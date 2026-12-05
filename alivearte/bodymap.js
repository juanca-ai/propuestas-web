/* bodymap.js — mapa del cuerpo: elige la zona y agenda por WhatsApp con el mensaje listo */
(function () {
  "use strict";
  var PHONE = "529994451407";
  var Z = {
    cuello: { tag: "Cuello y parte alta de la espalda", title: "Dolor de cuello", desc: "Tensión, rigidez al girar la cabeza o dolor que baja a los hombros. Muy común por celular, computadora y estrés.", tx: ["Ajustes quiroprácticos", "Terapia manual", "Punción seca"] },
    hombro: { tag: "Hombro", title: "Dolor de hombro", desc: "Dolor al levantar el brazo, al dormir de lado o después de una lesión. Evaluamos movilidad y tejido blando.", tx: ["Terapia Graston", "Fisioterapia", "Terapia regenerativa"] },
    espalda: { tag: "Espalda baja y media", title: "Dolor de espalda", desc: "Rigidez, dolor al agacharte o al estar mucho tiempo sentado. Revisamos tu columna y postura para encontrar de dónde viene.", tx: ["Ajustes quiroprácticos", "Terapia manual", "Fisioterapia"] },
    ciatica: { tag: "Cadera y pierna", title: "Ciática y dolor nervioso", desc: "Dolor, hormigueo o adormecimiento que baja por la pierna. Trabajamos la causa en la columna y el nervio.", tx: ["Ajustes quiroprácticos", "Electroterapia (TENS)", "Ultrasonido terapéutico"] },
    rodilla: { tag: "Rodilla", title: "Dolor de rodilla", desc: "Dolor al subir escaleras, al correr o por desgaste. Buscamos aliviar y recuperar la estabilidad.", tx: ["Terapia regenerativa", "Fisioterapia", "Terapia Graston"] }
  };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function set(zone, focusPanel) {
    var d = Z[zone]; if (!d) return;
    $('[data-bm="tag"]').textContent = d.tag;
    $('[data-bm="title"]').textContent = d.title;
    $('[data-bm="desc"]').textContent = d.desc;
    $('[data-bm="tx"]').innerHTML = d.tx.map(function (t) { return "<li>" + t + "</li>"; }).join("");
    var msg = "Hola, tengo " + d.title.toLowerCase() + " y quiero agendar una valoración en AliveArte.";
    $('[data-bm="wa"]').href = "https://wa.me/" + PHONE + "?text=" + encodeURIComponent(msg);
    $$("[data-zone]").forEach(function (el) {
      var on = el.getAttribute("data-zone") === zone;
      el.classList.toggle("is-on", on);
      if (el.tagName === "BUTTON") el.setAttribute("aria-pressed", on ? "true" : "false");
    });
    var p = $(".bm-panel"); p.classList.remove("flash"); void p.offsetWidth; p.classList.add("flash");
    if (focusPanel && window.innerWidth < 960) p.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function init() {
    if (!$(".bm-panel")) return;
    $$("[data-zone]").forEach(function (el) {
      el.addEventListener("click", function () { set(el.getAttribute("data-zone"), el.tagName !== "BUTTON"); });
    });
    set("espalda", false);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
