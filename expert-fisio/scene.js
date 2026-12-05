/* scene.js — columna vertebral 3D que se endereza al hacer scroll */
window.__SCENE__ = function () {
  var host = document.getElementById("scene");
  if (!host || !window.THREE || host.children.length > 0) return;
  var T = window.THREE;
  var renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  host.appendChild(renderer.domElement);
  var scene = new T.Scene();
  var cam = new T.PerspectiveCamera(30, 1, 0.1, 100); cam.position.set(0, 0, 18);

  scene.add(new T.HemisphereLight(0xffffff, 0x9fd8d0, 1.1));
  var key = new T.DirectionalLight(0xffffff, 2.2); key.position.set(5, 6, 8); scene.add(key);
  var rim = new T.PointLight(0x19c39a, 40, 30); rim.position.set(-5, 2, -4); scene.add(rim);
  var rim2 = new T.PointLight(0x5aa8ff, 30, 30); rim2.position.set(5, -4, -3); scene.add(rim2);

  var bone = new T.MeshPhysicalMaterial({ color: 0xf7f3ea, roughness: 0.35, clearcoat: 0.6, sheen: 0.4, sheenColor: new T.Color(0xbff3e6) });
  var disc = new T.MeshPhysicalMaterial({ color: 0x19c39a, roughness: 0.2, transmission: 0.3, thickness: 0.5, clearcoat: 1 });
  var spine = new T.Group(); scene.add(spine);
  var N = 15, verts = [];
  var bodyGeo = new T.CylinderGeometry(0.5, 0.54, 0.3, 40); bodyGeo.translate(0, 0, 0);
  var procGeo = new T.CylinderGeometry(0.08, 0.13, 0.85, 12); procGeo.rotateX(Math.PI / 2); procGeo.translate(0, -0.02, -0.75);
  var wingGeo = new T.CapsuleGeometry(0.07, 1.2, 4, 12); wingGeo.rotateZ(Math.PI / 2); wingGeo.translate(0, 0.02, -0.42);
  var discGeo = new T.CylinderGeometry(0.44, 0.44, 0.13, 40);
  for (var i = 0; i < N; i++) {
    var v = new T.Group();
    var s = 0.78 + i / N * 0.42;
    var b = new T.Mesh(bodyGeo, bone); v.add(b);
    var p = new T.Mesh(procGeo, bone); p.rotation.x = 0.35; v.add(p);
    var w = new T.Mesh(wingGeo, bone); v.add(w);
    var d = new T.Mesh(discGeo, disc); d.position.y = 0.29; v.add(d);
    v.scale.setScalar(s);
    spine.add(v); verts.push({ g: v, s: s });
  }
  // anillo de energía
  var ring = new T.Mesh(new T.TorusGeometry(2.3, 0.025, 12, 140), new T.MeshBasicMaterial({ color: 0x19c39a, transparent: true, opacity: 0.6 }));
  ring.rotation.x = Math.PI / 2.2; scene.add(ring);
  var ring2 = ring.clone(); ring2.scale.setScalar(1.35); ring2.material = ring.material.clone(); ring2.material.color.set(0x0a7c9c); ring2.material.opacity = 0.35; scene.add(ring2);

  var mx = 0, my = 0, prog = 0, target = 0;
  window.addEventListener("pointermove", function (e) { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  var onScroll = function () { target = Math.min(1, window.scrollY / (innerHeight * 0.9)); };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  var resize = function () {
    var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    spine.scale.setScalar(h < 500 ? 0.78 : 1);
  };
  resize(); new ResizeObserver(resize).observe(host);
  var visible = true;
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(host);
  var clock = new T.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    var t = clock.getElapsedTime();
    prog += (target - prog) * 0.06;
    var curve = (1 - prog) * (0.9 + Math.sin(t * 0.8) * 0.08);
    var y = -4.1;
    for (var i = 0; i < N; i++) {
      var k = i / (N - 1);
      var o = verts[i], g = o.g;
      var x = Math.sin(k * Math.PI * 1.6 + 0.4) * curve * 1.1;
      var z = Math.sin(k * Math.PI * 2) * curve * 0.5;
      g.position.set(x, y, z);
      g.rotation.z = -Math.cos(k * Math.PI * 1.6 + 0.4) * curve * 0.45;
      g.rotation.x = Math.cos(k * Math.PI * 2) * curve * 0.2;
      y += 0.58 * o.s;
    }
    spine.rotation.y = t * 0.35 + mx * 0.8;
    spine.rotation.x = my * 0.2;
    spine.position.y = Math.sin(t) * 0.1;
    ring.position.y = Math.sin(t * 0.9) * 3; ring.rotation.z = t * 0.5;
    ring2.position.y = Math.cos(t * 0.7) * 3; ring2.rotation.z = -t * 0.3;
    renderer.render(scene, cam);
  })();
};
