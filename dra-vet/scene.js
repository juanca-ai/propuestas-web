/* scene.js — huellas, huesos y corazones 3D que flotan y esquivan el cursor */
window.__SCENE__ = function () {
  var host = document.getElementById("scene");
  if (!host || !window.THREE || host.children.length > 0) return;
  var T = window.THREE;
  var renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  host.appendChild(renderer.domElement);
  var scene = new T.Scene();
  var cam = new T.PerspectiveCamera(40, 1, 0.1, 100); cam.position.set(0, 0, 16);
  scene.add(new T.HemisphereLight(0xffffff, 0x2346b0, 1.2));
  var key = new T.DirectionalLight(0xffffff, 2.4); key.position.set(4, 8, 10); scene.add(key);
  var warm = new T.PointLight(0xffb36b, 60, 40); warm.position.set(-8, -4, 6); scene.add(warm);

  var ext = { depth: 0.1, bevelEnabled: true, bevelThickness: 0.24, bevelSize: 0.16, bevelSegments: 6, curveSegments: 24 };
  function circleShape(cx, cy, rx, ry) { var s = new T.Shape(); s.absellipse(cx, cy, rx, ry, 0, Math.PI * 2, false, 0); return s; }
  // huella: almohadilla + 4 dedos fusionados en un grupo
  function paw(mat) {
    var g = new T.Group();
    var pad = new T.Mesh(new T.ExtrudeGeometry(circleShape(0, -0.35, 0.85, 0.7), ext), mat); g.add(pad);
    [[-1.0, 0.55, 0.36], [-0.38, 1.05, 0.38], [0.38, 1.05, 0.38], [1.0, 0.55, 0.36]].forEach(function (d) {
      g.add(new T.Mesh(new T.ExtrudeGeometry(circleShape(d[0], d[1], d[2], d[2] * 1.2), ext), mat));
    });
    return g;
  }
  function bone(mat) {
    var g = new T.Group();
    var shaft = new T.Mesh(new T.CapsuleGeometry(0.26, 2.4, 8, 24), mat); shaft.rotation.z = Math.PI / 2; g.add(shaft);
    var sg = new T.SphereGeometry(0.42, 32, 24);
    [[-1.45, 0.32], [-1.45, -0.32], [1.45, 0.32], [1.45, -0.32]].forEach(function (q) { var m = new T.Mesh(sg, mat); m.position.set(q[0], q[1], 0); g.add(m); });
    return g;
  }
  function heartGeo() {
    var s = new T.Shape();
    s.moveTo(0, -0.9);
    s.bezierCurveTo(-1.6, 0.1, -0.9, 1.3, 0, 0.55);
    s.bezierCurveTo(0.9, 1.3, 1.6, 0.1, 0, -0.9);
    return new T.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.15, bevelSegments: 6, curveSegments: 32 });
  }
  var mats = {
    orange: new T.MeshPhysicalMaterial({ color: 0xff8a3d, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }),
    sun: new T.MeshPhysicalMaterial({ color: 0xffd166, roughness: 0.3, clearcoat: 1 }),
    white: new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 1 }),
    pink: new T.MeshPhysicalMaterial({ color: 0xff7aa8, roughness: 0.3, clearcoat: 1 })
  };
  var hg = heartGeo(); hg.center();
  var items = [];
  var layout = [
    ["paw", "orange", 8.6, -0.9, 1.2], ["bone", "white", 9.5, -3.2, 0.85], ["heart", "pink", 4.2, -4.4, 0.75], ["paw", "sun", 12.5, 3.0, 0.7],
    ["bone", "sun", 5.8, 3.6, 0.6], ["heart", "orange", 12.4, -1.2, 0.7], ["paw", "white", -11.5, -1.5, 0.6], ["heart", "sun", -10.5, -5.2, 0.55],
    ["bone", "orange", 1.2, -6.2, 0.5], ["paw", "pink", 14.5, -5.6, 0.65], ["heart", "white", 10.6, 5.2, 0.45], ["paw", "orange", -3, -6.6, 0.5]
  ];
  layout.forEach(function (L, i) {
    var o = L[0] === "paw" ? paw(mats[L[1]]) : L[0] === "bone" ? bone(mats[L[1]]) : new T.Mesh(hg, mats[L[1]]);
    if (L[0] === "paw") { var box = new T.Box3().setFromObject(o); var c = box.getCenter(new T.Vector3()); o.children.forEach(function (m) { m.position.sub(c); }); }
    var holder = new T.Group(); holder.add(o); scene.add(holder);
    holder.scale.setScalar(L[4]);
    holder.userData = { hx: L[2], hy: L[3], ph: i * 1.7, sp: 0.5 + (i % 4) * 0.15, ox: 0, oy: 0, rx: Math.random() * 0.6, ry: Math.random() * 6 };
    items.push(holder);
  });

  var mouse = new T.Vector2(99, 99), world = new T.Vector3();
  window.addEventListener("pointermove", function (e) {
    var r = host.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  });
  var narrow = false;
  var resize = function () {
    var w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    narrow = w < 700; items.forEach(function (o, i) { var b = layout[i][4]; o.scale.setScalar(narrow ? b * 0.75 : b); });
  };
  resize(); new ResizeObserver(resize).observe(host);
  var visible = true;
  new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(host);
  var clock = new T.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    var t = clock.getElapsedTime();
    world.set(mouse.x, mouse.y, 0.5).unproject(cam).sub(cam.position).normalize();
    var dist = -cam.position.z / world.z; var mp = cam.position.clone().add(world.multiplyScalar(dist));
    items.forEach(function (o, i) {
      var d = o.userData;
      var hx = narrow ? d.hx * 0.3 - 0.8 : d.hx * 0.72, hy = narrow ? 6.2 + d.hy * 0.4 : d.hy;
      var bx = hx + Math.sin(t * d.sp + d.ph) * 0.5, by = hy + Math.cos(t * d.sp * 0.8 + d.ph) * 0.6;
      var dx = bx + d.ox - mp.x, dy = by + d.oy - mp.y, dd = Math.sqrt(dx * dx + dy * dy);
      if (dd < 3) { d.ox += dx / dd * (3 - dd) * 0.08; d.oy += dy / dd * (3 - dd) * 0.08; }
      d.ox *= 0.95; d.oy *= 0.95;
      o.position.set(bx + d.ox, by + d.oy, Math.sin(t * 0.6 + d.ph) * 1.2);
      o.rotation.set(Math.sin(t * 0.7 + d.ph) * 0.35, Math.sin(t * 0.55 + d.ph) * 0.75, Math.sin(t * 0.5 + d.ph) * 0.3 + (i % 3 - 1) * 0.3);
    });
    renderer.render(scene, cam);
  })();
};
