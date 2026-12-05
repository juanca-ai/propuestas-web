/* scene.js — casita 3D en isla flotante (Tŷ = casa) */
window.__SCENE__ = function () {
  var host = document.getElementById("scene");
  if (!host || !window.THREE || host.children.length > 0) return;
  var T = window.THREE;
  var renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  var scene = new T.Scene();
  var cam = new T.PerspectiveCamera(30, 1, 0.1, 100); cam.position.set(7, 5.5, 11); cam.lookAt(0, 0.4, 0);
  scene.add(new T.HemisphereLight(0xfff6e6, 0x5d7d5a, 1.1));
  var sun = new T.DirectionalLight(0xfff0d6, 2.6); sun.position.set(6, 9, 5); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -5; sun.shadow.camera.right = 5; sun.shadow.camera.top = 5; sun.shadow.camera.bottom = -5;
  scene.add(sun);

  function M(c, o) { o = o || {}; o.color = c; o.roughness = o.roughness == null ? 0.75 : o.roughness; o.flatShading = true; return new T.MeshStandardMaterial(o); }
  var world = new T.Group(); scene.add(world);
  // isla
  var top = new T.Mesh(new T.CylinderGeometry(3.2, 3.0, 0.5, 9), M(0x6f9a4a)); top.receiveShadow = true; world.add(top);
  var rock = new T.Mesh(new T.ConeGeometry(3.0, 3.2, 9), M(0x8a6a4c)); rock.rotation.x = Math.PI; rock.position.y = -1.85; world.add(rock);
  var rock2 = new T.Mesh(new T.ConeGeometry(1.4, 1.6, 7), M(0x6f5440)); rock2.rotation.x = Math.PI; rock2.position.set(1.2, -3.2, 0.4); world.add(rock2);
  // casa
  var house = new T.Group(); house.position.set(-0.3, 0.25, 0); world.add(house);
  var walls = new T.Mesh(new T.BoxGeometry(2.4, 1.6, 1.9), M(0xf4ede0)); walls.position.y = 0.8; walls.castShadow = true; walls.receiveShadow = true; house.add(walls);
  var roofShape = new T.Shape(); roofShape.moveTo(-1.45, 0); roofShape.lineTo(0, 1.2); roofShape.lineTo(1.45, 0); roofShape.lineTo(-1.45, 0);
  var roof = new T.Mesh(new T.ExtrudeGeometry(roofShape, { depth: 2.2, bevelEnabled: false }), M(0xd0312d, { roughness: 0.6 }));
  roof.position.set(0, 1.6, -1.1); roof.castShadow = true; house.add(roof);
  var door = new T.Mesh(new T.BoxGeometry(0.55, 0.95, 0.06), M(0x1f5a40)); door.position.set(0.35, 0.48, 0.96); house.add(door);
  var knob = new T.Mesh(new T.SphereGeometry(0.04, 8, 6), M(0xe8b04a, { roughness: 0.3, metalness: 0.6 })); knob.position.set(0.53, 0.5, 1.0); house.add(knob);
  var glow = new T.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb347, emissiveIntensity: 1.4 });
  var win = new T.Mesh(new T.BoxGeometry(0.55, 0.5, 0.06), glow); win.position.set(-0.6, 0.95, 0.96); house.add(win);
  var win2 = new T.Mesh(new T.BoxGeometry(0.06, 0.5, 0.55), glow); win2.position.set(1.21, 0.95, 0); house.add(win2);
  var frame = M(0x1f5a40);
  var f1 = new T.Mesh(new T.BoxGeometry(0.62, 0.05, 0.08), frame); f1.position.set(-0.6, 0.95, 0.98); house.add(f1);
  var f2 = new T.Mesh(new T.BoxGeometry(0.05, 0.56, 0.08), frame); f2.position.set(-0.6, 0.95, 0.98); house.add(f2);
  var chim = new T.Mesh(new T.BoxGeometry(0.35, 0.8, 0.35), M(0x8a6a4c)); chim.position.set(0.7, 2.35, -0.3); chim.castShadow = true; house.add(chim);
  // letrero
  var sign = new T.Mesh(new T.BoxGeometry(0.9, 0.3, 0.05), M(0xe8b04a)); sign.position.set(-0.6, 1.42, 0.98); house.add(sign);
  // árbol
  var tree = new T.Group(); tree.position.set(2.0, 0.25, -0.9); world.add(tree);
  var trunk = new T.Mesh(new T.CylinderGeometry(0.1, 0.14, 0.9, 6), M(0x6f5440)); trunk.position.y = 0.45; tree.add(trunk);
  [[0, 1.3, 0.75], [0, 1.95, 0.55], [0, 2.45, 0.35]].forEach(function (c) { var l = new T.Mesh(new T.ConeGeometry(c[2], 0.9, 7), M(0x1f5a40)); l.position.y = c[1]; l.castShadow = true; tree.add(l); });
  // arbustos y piedras
  [[-2.2, 0.9, 0.35], [1.6, 1.6, 0.28], [-1.9, -1.3, 0.25], [2.4, 0.6, 0.22]].forEach(function (b) { var s = new T.Mesh(new T.IcosahedronGeometry(b[2], 0), M(0x4f7d3a)); s.position.set(b[0], 0.25 + b[2] * 0.7, b[1]); s.castShadow = true; world.add(s); });
  // camino
  for (var i = 0; i < 4; i++) { var st = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.04, 8), M(0xd9cbb0)); st.position.set(0.1 + i * 0.12, 0.27, 1.25 + i * 0.42); world.add(st); }
  // taza gigante junto a la casa
  var cup = new T.Group(); cup.position.set(-2.0, 0.25, 0.7); world.add(cup);
  var cb = new T.Mesh(new T.CylinderGeometry(0.42, 0.32, 0.6, 20), M(0xfffdf8, { roughness: 0.4, flatShading: false })); cb.position.y = 0.3; cup.add(cb);
  var cc = new T.Mesh(new T.CircleGeometry(0.38, 20), M(0x4a2b1a, { roughness: 0.2 })); cc.rotation.x = -Math.PI / 2; cc.position.y = 0.58; cup.add(cc);
  var ch = new T.Mesh(new T.TorusGeometry(0.16, 0.05, 8, 16), M(0xfffdf8)); ch.position.set(0.45, 0.32, 0); cup.add(ch);

  // humo
  var puffs = [], pm = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, roughness: 1, flatShading: true });
  for (var p = 0; p < 7; p++) { var pf = new T.Mesh(new T.IcosahedronGeometry(0.22, 0), pm.clone()); world.add(pf); puffs.push({ m: pf, o: p / 7 }); }
  var cupSteam = [];
  for (var q = 0; q < 4; q++) { var cs = new T.Mesh(new T.IcosahedronGeometry(0.1, 0), pm.clone()); world.add(cs); cupSteam.push({ m: cs, o: q / 4 }); }

  var mx = 0, my = 0, sy = 0;
  window.addEventListener("pointermove", function (e) { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  window.addEventListener("scroll", function () { sy = window.scrollY; }, { passive: true });
  var resize = function () {
    var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    world.scale.setScalar(w < 600 ? 0.85 : 1);
  };
  resize(); new ResizeObserver(resize).observe(host);
  var visible = true;
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(host);
  var clock = new T.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    var t = clock.getElapsedTime();
    world.rotation.y = -0.5 + Math.sin(t * 0.25) * 0.35 + mx * 0.6 + sy * 0.0015;
    world.rotation.x = my * 0.12;
    world.position.y = Math.sin(t * 0.8) * 0.15;
    var chimWorld = new T.Vector3(0.4, 2.85, -0.3);
    puffs.forEach(function (o) {
      var k = (o.o + t * 0.18) % 1;
      o.m.position.set(chimWorld.x + Math.sin(k * 6 + o.o * 9) * 0.15 + k * 0.5, chimWorld.y + k * 2.2, chimWorld.z);
      o.m.scale.setScalar(0.5 + k * 1.6); o.m.material.opacity = 0.85 * (1 - k);
    });
    cupSteam.forEach(function (o) {
      var k = (o.o + t * 0.3) % 1;
      o.m.position.set(-2.0 + Math.sin(k * 8) * 0.06, 0.95 + k * 0.9, 0.7);
      o.m.scale.setScalar(0.6 + k); o.m.material.opacity = 0.7 * (1 - k);
    });
    glow.emissiveIntensity = 1.2 + Math.sin(t * 2) * 0.15;
    renderer.render(scene, cam);
  })();
};
