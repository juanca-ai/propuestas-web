/* scene.js — taza 3D con vapor y granos (Three.js, sin GLTF) */
window.__SCENE__ = function () {
  var host = document.getElementById("scene");
  if (!host || !window.THREE || host.children.length > 0) return;
  var T = window.THREE;
  var renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);
  var scene = new T.Scene();
  var cam = new T.PerspectiveCamera(32, 1, 0.1, 100);
  cam.position.set(0, 2.6, 11.5); cam.lookAt(0, 0.3, 0);

  scene.add(new T.HemisphereLight(0xffe2bf, 0x1a0f08, 0.7));
  var key = new T.DirectionalLight(0xffd29a, 2.4); key.position.set(4, 6, 5); scene.add(key);
  var rim = new T.PointLight(0xe39a3b, 30, 20); rim.position.set(-4, 2, -3); scene.add(rim);
  var fill = new T.PointLight(0xb5683a, 12, 15); fill.position.set(3, -2, 4); scene.add(fill);

  var group = new T.Group(); scene.add(group);
  var ceramic = new T.MeshPhysicalMaterial({ color: 0xf4ece0, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
  // taza (perfil girado)
  var pts = [];
  pts.push(new T.Vector2(0, -1.05));
  pts.push(new T.Vector2(0.78, -1.05)); pts.push(new T.Vector2(0.9, -0.95));
  for (var i = 0; i <= 12; i++) { var t = i / 12; pts.push(new T.Vector2(0.9 + 0.38 * Math.pow(t, 1.4), -0.95 + 1.95 * t)); }
  pts.push(new T.Vector2(1.24, 1.0)); pts.push(new T.Vector2(1.18, 1.0));
  for (var j = 12; j >= 0; j--) { var u = j / 12; pts.push(new T.Vector2(0.84 + 0.34 * Math.pow(u, 1.4), -0.85 + 1.85 * u)); }
  pts.push(new T.Vector2(0, -0.85));
  var cup = new T.Mesh(new T.LatheGeometry(pts, 96), ceramic); group.add(cup);
  var handle = new T.Mesh(new T.TorusGeometry(0.45, 0.11, 24, 64, Math.PI * 1.25), ceramic);
  handle.position.set(1.15, 0.05, 0); handle.rotation.z = -Math.PI * 0.62; group.add(handle);
  var coffee = new T.Mesh(new T.CircleGeometry(1.12, 64), new T.MeshPhysicalMaterial({ color: 0x3a1c0c, roughness: 0.15, clearcoat: 1 }));
  coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.82; group.add(coffee);
  var crema = new T.Mesh(new T.RingGeometry(0.2, 0.55, 64), new T.MeshStandardMaterial({ color: 0xc98b4e, roughness: 0.6, transparent: true, opacity: 0.85 }));
  crema.rotation.x = -Math.PI / 2; crema.position.y = 0.825; group.add(crema);
  var saucer = new T.Mesh(new T.CylinderGeometry(2.0, 1.4, 0.16, 96), ceramic); saucer.position.y = -1.13; group.add(saucer);

  // granos
  var beanMat = new T.MeshStandardMaterial({ color: 0x4a2412, roughness: 0.45, metalness: 0.05 });
  var beanGeo = new T.SphereGeometry(0.2, 24, 16); beanGeo.scale(1, 0.62, 1.4);
  var beans = [];
  for (var b = 0; b < 14; b++) {
    var m = new T.Mesh(beanGeo, beanMat);
    var a = b / 14 * Math.PI * 2, r = 2.6 + (b % 3) * 0.55;
    m.userData = { a: a, r: r, y: -1.4 + (b % 5) * 0.75, s: 0.25 + (b % 4) * 0.08 };
    m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    scene.add(m); beans.push(m);
  }

  // vapor
  var N = 160, pos = new Float32Array(N * 3), seeds = [];
  for (var k = 0; k < N; k++) { seeds.push(Math.random()); }
  var sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(pos, 3));
  var cnv = document.createElement("canvas"); cnv.width = cnv.height = 64;
  var cx = cnv.getContext("2d"), grd = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, "rgba(255,240,220,.22)"); grd.addColorStop(1, "rgba(255,240,220,0)"); cx.fillStyle = grd; cx.fillRect(0, 0, 64, 64);
  var steam = new T.Points(sg, new T.PointsMaterial({ size: 1.6, map: new T.CanvasTexture(cnv), transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
  group.add(steam);

  var mx = 0, my = 0, sy = 0;
  window.addEventListener("pointermove", function (e) { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  window.addEventListener("scroll", function () { sy = window.scrollY; }, { passive: true });
  var resize = function () {
    var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    var s = w < 700 ? 0.9 : 1; group.scale.setScalar(s);
    var ox = w >= 900 ? -2.3 : 0; cam.position.x = ox; cam.lookAt(ox, 0.3, 0);
  };
  resize(); new ResizeObserver(resize).observe(host);

  var visible = true;
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(host);
  var clock = new T.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    var t = clock.getElapsedTime();
    group.rotation.y = t * 0.25 + mx * 0.6 + sy * 0.002;
    group.rotation.x = 0.18 + my * 0.25;
    group.position.y = Math.sin(t * 0.8) * 0.08 - sy * 0.002;
    crema.rotation.z = t * 0.4;
    beans.forEach(function (m, i) {
      var d = m.userData, aa = d.a + t * d.s * 0.4;
      m.position.set(Math.cos(aa) * d.r, d.y + Math.sin(t * 0.9 + i) * 0.25, Math.sin(aa) * d.r - 0.5);
      m.rotation.x += 0.004; m.rotation.y += 0.006;
    });
    for (var q = 0; q < N; q++) {
      var p = (seeds[q] + t * 0.12) % 1;
      pos[q * 3] = Math.sin(p * 9 + q) * (0.25 + p * 0.5);
      pos[q * 3 + 1] = 0.9 + p * 2.6;
      pos[q * 3 + 2] = Math.cos(p * 7 + q) * 0.25;
    }
    sg.attributes.position.needsUpdate = true;
    steam.material.opacity = 0.75;
    renderer.render(scene, cam);
  })();
};
