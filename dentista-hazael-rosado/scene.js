/* scene.js — diente 3D de porcelana con destellos */
window.__SCENE__ = function () {
  var host = document.getElementById("scene");
  if (!host || !window.THREE || host.children.length > 0) return;
  var T = window.THREE;
  var renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  host.appendChild(renderer.domElement);
  var scene = new T.Scene();
  var cam = new T.PerspectiveCamera(30, 1, 0.1, 100); cam.position.set(0, 0.4, 12);
  scene.add(new T.HemisphereLight(0xffffff, 0xbfe9e3, 1.3));
  var key = new T.DirectionalLight(0xffffff, 2.6); key.position.set(4, 6, 6); scene.add(key);
  var mint = new T.PointLight(0x22b5a4, 18, 30); mint.position.set(-5, -1, 3); scene.add(mint);
  var back = new T.PointLight(0x9fd3ff, 40, 30); back.position.set(3, 3, -5); scene.add(back);

  var enamel = new T.MeshPhysicalMaterial({ color: 0xfbfcfd, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.6, sheenColor: new T.Color(0xd8fff8), iridescence: 0.25, iridescenceIOR: 1.3 });
  var tooth = new T.Group(); scene.add(tooth);
  // silueta de muela extruida con bisel suave
  var sh = new T.Shape();
  sh.moveTo(0, 1.2);
  sh.bezierCurveTo(-0.35, 1.55, -1.25, 1.6, -1.3, 0.8);
  sh.bezierCurveTo(-1.35, 0.1, -1.0, -0.3, -0.95, -1.0);
  sh.bezierCurveTo(-0.9, -1.8, -0.75, -2.3, -0.55, -2.3);
  sh.bezierCurveTo(-0.35, -2.3, -0.3, -1.6, -0.2, -1.0);
  sh.bezierCurveTo(-0.12, -0.6, 0.12, -0.6, 0.2, -1.0);
  sh.bezierCurveTo(0.3, -1.6, 0.35, -2.3, 0.55, -2.3);
  sh.bezierCurveTo(0.75, -2.3, 0.9, -1.8, 0.95, -1.0);
  sh.bezierCurveTo(1.0, -0.3, 1.35, 0.1, 1.3, 0.8);
  sh.bezierCurveTo(1.25, 1.6, 0.35, 1.55, 0, 1.2);
  var tg = new T.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.45, bevelSize: 0.32, bevelSegments: 14, curveSegments: 64 });
  tg.center();
  tooth.add(new T.Mesh(tg, enamel));
  tooth.rotation.x = 0.05;

  // destellos
  function starTex() {
    var c = document.createElement("canvas"); c.width = c.height = 64; var x = c.getContext("2d");
    var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.2, "rgba(190,255,245,.8)"); g.addColorStop(1, "rgba(190,255,245,0)");
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    x.fillStyle = "rgba(255,255,255,.9)"; x.fillRect(31, 0, 2, 64); x.fillRect(0, 31, 64, 2);
    return new T.CanvasTexture(c);
  }
  var NS = 40, sp = new Float32Array(NS * 3), seeds = [];
  for (var q = 0; q < NS; q++) { seeds.push([Math.random() * Math.PI * 2, 2 + Math.random() * 2.2, (Math.random() - 0.5) * 4, 0.2 + Math.random() * 0.5]); }
  var sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(sp, 3));
  var stars = new T.Points(sg, new T.PointsMaterial({ size: 0.45, map: starTex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: 0x9ff5e8 }));
  scene.add(stars);
  var halo = new T.Mesh(new T.TorusGeometry(2.6, 0.02, 12, 160), new T.MeshBasicMaterial({ color: 0x22b5a4, transparent: true, opacity: 0.5 }));
  halo.rotation.x = Math.PI / 2.3; scene.add(halo);

  var mx = 0, my = 0, sy = 0;
  window.addEventListener("pointermove", function (e) { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  window.addEventListener("scroll", function () { sy = window.scrollY; }, { passive: true });
  var ox = 0;
  var resize = function () {
    var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    ox = w >= 900 ? -2.9 : 0;
    cam.position.x = ox; cam.position.y = 0.4; cam.lookAt(ox, -0.2, 0);
    var sc = w >= 900 ? 0.66 : 0.6; tooth.scale.setScalar(sc); halo.scale.setScalar(sc);
  };
  resize(); new ResizeObserver(resize).observe(host);
  var visible = true;
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(host);
  var clock = new T.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    var t = clock.getElapsedTime();
    tooth.rotation.y = Math.sin(t * 0.6) * 0.65 + mx * 0.8 + sy * 0.002;
    tooth.rotation.x = 0.05 + my * 0.3;
    tooth.position.y = Math.sin(t * 0.9) * 0.15;
    halo.position.y = tooth.position.y; halo.rotation.z = t * 0.2;
    for (var q = 0; q < NS; q++) {
      var s = seeds[q], a = s[0] + t * s[3];
      sp[q * 3] = Math.cos(a) * s[1]; sp[q * 3 + 1] = s[2] + Math.sin(t * 0.8 + q) * 0.2; sp[q * 3 + 2] = Math.sin(a) * s[1];
    }
    sg.attributes.position.needsUpdate = true;
    stars.material.size = 0.38 + Math.sin(t * 3) * 0.08;
    renderer.render(scene, cam);
  })();
};
