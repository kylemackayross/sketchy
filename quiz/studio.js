// The 3D studio for Hot Button: a lit game-show set with Rex, Vivi and a cartoon
// contestant behind each podium. The HTML question card floats on top of it.
(function () {
  var T = window.THREE;
  if (!T) return;
  var V3 = T.Vector3;

  HB.makeStudio = function (canvas) {
    var renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
    if (!renderer || !renderer.getContext()) return null;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(dpr);
    var scene = new T.Scene();
    scene.background = new T.Color(0x02090d);
    scene.fog = new T.Fog(0x02090d, 26, 56);
    var cam = new T.PerspectiveCamera(38, 16 / 9, 0.1, 120);

    /* ---------- helpers ---------- */
    var grad = (function () {
      var d = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]);
      var t = new T.DataTexture(d, 3, 1, T.RGBAFormat); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
    })();
    var matCache = {};
    function toon(c, em) {
      var k = c + '|' + (em || 0); if (matCache[k]) return matCache[k];
      var m = new T.MeshToonMaterial({ color: c, gradientMap: grad }); if (em) m.emissive = new T.Color(em);
      return (matCache[k] = m);
    }
    function basic(c) { return new T.MeshBasicMaterial({ color: c }); }
    var INK = new T.MeshBasicMaterial({ color: 0x0b0a14, side: T.BackSide });
    var outlines = [];
    function add(parent, geo, mat, x, y, z, ol) {
      var m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); parent.add(m);
      if (ol) { if (!geo.boundingSphere) geo.computeBoundingSphere(); var o = new T.Mesh(geo, INK); o.scale.setScalar(1 + ol); o.position.copy(geo.boundingSphere.center).multiplyScalar(-ol); m.add(o); outlines.push(o); }
      return m;
    }
    function sph(r, w, h) { return new T.SphereGeometry(r, w || 24, h || 16); }
    function cyl(rt, rb, h, s) { return new T.CylinderGeometry(rt, rb, h, s || 20); }
    function cap(r, l) { return new T.CapsuleGeometry(r, l, 6, 14); }
    function box(w, h, d) { return new T.BoxGeometry(w, h, d); }
    function hang(geo, len) { geo.translate(0, -len, 0); return geo; } // so a limb hangs from its pivot
    function canvasTex(w, h, draw) {
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var t = new T.CanvasTexture(c); t._c = c; t._draw = draw; t.anisotropy = 4; redraw(t); return t;
    }
    function redraw(t) { var g = t._c.getContext('2d'); g.clearRect(0, 0, t._c.width, t._c.height); t._draw(g, t._c.width, t._c.height); t.needsUpdate = true; }
    function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    function fitFont(g, text, max, size, fam, pre) { var s = size; do { g.font = (pre || '') + s + 'px ' + fam; s -= 2; } while (s > 10 && g.measureText(text).width > max); }
    var DISP = 'Bungee, "Arial Black", Impact, sans-serif', NUN = 'Nunito, system-ui, sans-serif';
    var blobT = canvasTex(64, 64, function (g) { var r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    function blob(parent, r) { var m = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), new T.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.01; parent.add(m); return m; }

    /* ---------- the set ---------- */
    var floor = new T.Mesh(new T.PlaneGeometry(140, 140), new T.MeshStandardMaterial({ color: 0x041217, roughness: .7, metalness: .2 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.3; scene.add(floor);
    var stageTex = canvasTex(1024, 1024, function (g, w) {
      var c = w / 2, rg = g.createRadialGradient(c, c, 0, c, c, c);
      rg.addColorStop(0, '#13706b'); rg.addColorStop(.65, '#0b4247'); rg.addColorStop(1, '#06242b');
      g.fillStyle = rg; g.fillRect(0, 0, w, w);
      for (var i = 0; i < 24; i++) { g.beginPath(); g.moveTo(c, c); g.arc(c, c, c, i * Math.PI / 12, (i + .5) * Math.PI / 12); g.closePath(); g.fillStyle = i % 2 ? 'rgba(255,46,136,.10)' : 'rgba(255,209,102,.08)'; g.fill(); }
      [[.98, '#ff2e88', 12], [.7, '#ffd166', 8], [.34, '#4cf0e0', 8]].forEach(function (r) { g.beginPath(); g.arc(c, c, c * r[0], 0, Math.PI * 2); g.lineWidth = r[2]; g.strokeStyle = r[1]; g.stroke(); });
    });
    var stageBase = new T.Mesh(cyl(8.6, 8.9, .3, 72), new T.MeshStandardMaterial({ color: 0x0a2c33, roughness: .5 }));
    stageBase.position.y = -.15; scene.add(stageBase);
    var stageTop = new T.Mesh(new T.CircleGeometry(8.6, 72), new T.MeshStandardMaterial({ map: stageTex, roughness: .35, metalness: .15 }));
    stageTop.rotation.x = -Math.PI / 2; stageTop.position.y = .003; scene.add(stageTop);
    var ringMat = basic(0xff2e88), ring2Mat = basic(0x4cf0e0);
    var ring = new T.Mesh(new T.TorusGeometry(8.72, .07, 8, 160), ringMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0; scene.add(ring);
    var ring2 = new T.Mesh(new T.TorusGeometry(8.95, .05, 8, 160), ring2Mat); ring2.rotation.x = Math.PI / 2; ring2.position.y = -.26; scene.add(ring2);

    // LED wall around the back
    var ledTex = canvasTex(512, 256, function (g, w, h) {
      g.fillStyle = '#04070b'; g.fillRect(0, 0, w, h);
      for (var y = 0; y < 16; y++) for (var x = 0; x < 32; x++) {
        var v = .25 + .75 * Math.pow(Math.sin(x * .42 + y * .33) * .5 + .5, 2);
        g.fillStyle = 'rgba(255,255,255,' + v.toFixed(2) + ')'; rrect(g, x * 16 + 2, y * 16 + 2, 12, 12, 3); g.fill();
      }
    });
    ledTex.wrapS = ledTex.wrapT = T.RepeatWrapping; ledTex.repeat.set(7, 3);
    var wallMat = new T.MeshBasicMaterial({ map: ledTex, color: 0x1aa6a0, side: T.BackSide });
    var wall = new T.Mesh(new T.CylinderGeometry(13, 13, 11.5, 72, 1, true, Math.PI - 1.25, 2.5), wallMat);
    wall.position.set(0, 5.45, 2); scene.add(wall);
    var pillars = [];
    for (var i = 0; i < 12; i++) {
      var a = Math.PI - 1.15 + i * (2.3 / 11), pm = basic(0xffffff);
      var p = new T.Mesh(box(.16, 11.5, .16), pm); p.position.set(Math.sin(a) * 12.6, 5.45, 2 + Math.cos(a) * 12.6); scene.add(p); pillars.push(p);
    }
    // the sign, with chaser bulbs
    var signTex = canvasTex(1024, 256, function (g, w, h) {
      g.fillStyle = '#14061f'; rrect(g, 6, 6, w - 12, h - 12, 46); g.fill(); g.lineWidth = 10; g.strokeStyle = '#ff2e88'; g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle'; fitFont(g, 'HOT BUTTON', w - 140, 150, DISP);
      g.fillStyle = '#ff2e88'; g.fillText('HOT BUTTON', w / 2 + 7, h / 2 + 18); g.fillStyle = '#ffd166'; g.fillText('HOT BUTTON', w / 2, h / 2 + 8);
    });
    var sign = new T.Group(); sign.position.set(0, 10.35, -7.2); scene.add(sign);
    add(sign, new T.PlaneGeometry(6, 1.5), new T.MeshBasicMaterial({ map: signTex, transparent: true }));
    var bulbPos = [];
    for (var b = 0; b < 20; b++) { bulbPos.push([-3.15 + b * 6.3 / 19, .9]); bulbPos.push([-3.15 + b * 6.3 / 19, -.9]); }
    for (var b2 = 1; b2 < 5; b2++) { bulbPos.push([-3.15, -.9 + b2 * 1.8 / 5]); bulbPos.push([3.15, -.9 + b2 * 1.8 / 5]); }
    var bulbs = new T.InstancedMesh(sph(.07, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }), bulbPos.length);
    var m4 = new T.Matrix4(), col = new T.Color();
    bulbPos.forEach(function (q, k) { m4.makeTranslation(q[0], q[1], .02); bulbs.setMatrixAt(k, m4); bulbs.setColorAt(k, col.set(0xfff1a8)); });
    sign.add(bulbs);
    var glowTex = canvasTex(64, 64, function (g) { var r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.22, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    function glow(parent, x, y, z, size, color) { var sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: color, blending: T.AdditiveBlending, depthWrite: false, transparent: true })); sp.position.set(x, y, z); sp.scale.set(size, size, 1); parent.add(sp); return sp; }
    var bgArr = [], bcArr = [];
    bulbPos.forEach(function (q) { bgArr.push(q[0], q[1], .06); bcArr.push(1, 1, 1); });
    var bulbGeo = new T.BufferGeometry(); bulbGeo.setAttribute('position', new T.Float32BufferAttribute(bgArr, 3)); bulbGeo.setAttribute('color', new T.Float32BufferAttribute(bcArr, 3));
    sign.add(new T.Points(bulbGeo, new T.PointsMaterial({ map: glowTex, size: .5, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false })));
    // soft haze glowing off the back wall
    var haze = [glow(scene, -5, 3.5, -7, 14, 0xff2e88), glow(scene, 5, 3.5, -7, 14, 0x4cf0e0), glow(scene, 0, 1.2, -5, 12, 0xffd166)];
    haze.forEach(function (h) { h.material.opacity = .28; });

    // moving light beams
    var beamGeo = new T.ConeGeometry(1.3, 15, 28, 1, true); beamGeo.translate(0, -7.5, 0);
    var beamAlpha = canvasTex(4, 128, function (g, w, h) { var lg = g.createLinearGradient(0, 0, 0, h); lg.addColorStop(0, '#fff'); lg.addColorStop(1, '#000'); g.fillStyle = lg; g.fillRect(0, 0, w, h); });
    var spotGeo = new T.CircleGeometry(1.25, 32), DOWN = new V3(0, -1, 0);
    var beams = [];
    for (var bi = 0; bi < 6; bi++) {
      var bmat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .15, alphaMap: beamAlpha, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
      var beam = new T.Mesh(beamGeo, bmat); beam.position.set(-8.5 + bi * 3.4, 12.8, -4.5); scene.add(beam);
      var smat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .2, blending: T.AdditiveBlending, depthWrite: false });
      var spot = new T.Mesh(spotGeo, smat); spot.rotation.x = -Math.PI / 2; spot.position.y = .02; scene.add(spot);
      beams.push({ mesh: beam, spot: spot, aim: new V3(bi * 2 - 5, 0, 3), want: new V3(), flare: null });
    }

    beams.forEach(function (b) { b.flare = glow(scene, b.mesh.position.x, b.mesh.position.y, b.mesh.position.z, 2.4, 0xffffff); });
    // lights
    scene.add(new T.HemisphereLight(0xbfe8ff, 0x1a1030, .42));
    var key = new T.DirectionalLight(0xffffff, .5); key.position.set(3, 10, 14); scene.add(key);
    var rimL = new T.PointLight(0xff2e88, .55, 0); rimL.position.set(-7, 5, -3); scene.add(rimL);
    var rimR = new T.PointLight(0x4cf0e0, .55, 0); rimR.position.set(7, 5, -3); scene.add(rimR);
    function spotLight(c, ang) { var s = new T.SpotLight(c, 0, 0, ang || .3, .6); s.position.set(0, 11, 9); scene.add(s); scene.add(s.target); return s; }
    var rexLight = spotLight(0xfff0d8, .28), viviLight = spotLight(0xfff0d8, .28), focusLight = spotLight(0xffffff, .2);

    /* ---------- the hosts: sculpted faces with lip-sync morphs, real proportions, sequinned clothes ---------- */
    var envTex = (function () {
      try {
        var es = new T.Scene(), tx = canvasTex(512, 256, function (g, w, h) {
          var bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#4a4060'); bg.addColorStop(.5, '#16122a'); bg.addColorStop(1, '#06050c'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
          g.fillStyle = '#ffffff'; g.fillRect(w * .18, h * .1, w * .16, h * .14); g.fillRect(w * .64, h * .1, w * .16, h * .14);
          [['#ff2e88', .04], ['#4cf0e0', .44], ['#ffd166', .56], ['#ff2e88', .9]].forEach(function (s) { g.fillStyle = s[0]; g.fillRect(w * s[1], h * .28, w * .03, h * .42); });
        });
        es.add(new T.Mesh(new T.SphereGeometry(10, 32, 16), new T.MeshBasicMaterial({ map: tx, side: T.BackSide })));
        var pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(es, .02); pm.dispose(); return rt.texture;
      } catch (e) { return null; }
    })();
    function shine(root) { if (envTex) root.traverse(function (o) { var m = o.material; if (m && m.isMeshStandardMaterial) { m.envMap = envTex; m.envMapIntensity = m.metalness > .3 ? 1.2 : m.roughness < .3 ? .8 : .4; m.needsUpdate = true; } }); }
    function lathe(pts, seg) { return new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), seg || 40); }
    function radiusAt(pts, y) { for (var i = 1; i < pts.length; i++) if (y <= pts[i][1]) { var a = pts[i - 1], b = pts[i], f = (y - a[1]) / ((b[1] - a[1]) || 1); return a[0] + (b[0] - a[0]) * f; } return pts[pts.length - 1][0]; }
    function glitter(parent, pts, n, y0, y1, zs, color, size) {
      var arr = [];
      for (var k = 0; k < n; k++) { var y = y0 + Math.random() * (y1 - y0), r = radiusAt(pts, y) + .005, a = Math.random() * Math.PI * 2; arr.push(Math.sin(a) * r, y, Math.cos(a) * r * zs); }
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(arr, 3));
      var m = new T.PointsMaterial({ color: color, size: size || .03, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false });
      parent.add(new T.Points(geo, m)); return m;
    }
    function curve(pts) { return new T.CatmullRomCurve3(pts.map(function (p) { return new V3(p[0], p[1], p[2]); })); }
    function tube(parent, pts, r, mat, seg, rad) { return add(parent, new T.TubeGeometry(curve(pts), seg || 24, r, rad || 8, false), mat); }
    function limb(parent, x, y, z, r1, l1, r2, l2, m1, m2) {
      var up = new T.Group(); up.position.set(x, y, z); parent.add(up);
      add(up, hang(cap(r1, l1), l1 / 2 + r1 * .6), m1);
      var el = new T.Group(); el.position.y = -(l1 + r1 * 1.2); up.add(el);
      add(el, hang(cap(r2, l2), l2 / 2 + r2 * .6), m2);
      return { up: up, el: el, hand: -(l2 + r2 * 1.6) };
    }
    function hand(parent, y, mat, s) {
      var h = new T.Group(); h.position.y = y; parent.add(h);
      add(h, sph(.042, 14, 10), mat).scale.set(1, 1.2, .55);
      for (var f = 0; f < 4; f++) { var fg = add(h, hang(cap(.0105, .042 - Math.abs(f - 1.5) * .006), .028), mat, (f - 1.5) * .02, -.042, .004); fg.rotation.x = -.3; }
      var th = add(h, hang(cap(.012, .032), .024), mat, s * .034, -.012, .016); th.rotation.z = s * .7;
      return h;
    }
    function smooth(e0, e1, x) { var t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
    function gauss(d, w) { return Math.exp(-(d * d) / (w * w)); }
    function sequins(base, hi, lo, rx, ry) {
      var t = canvasTex(256, 256, function (g, w, h) {
        g.fillStyle = base; g.fillRect(0, 0, w, h);
        for (var y = 0, row = 0; y < h + 8; y += 6, row++) for (var x = (row % 2) * 3; x < w + 8; x += 6) {
          var r = Math.random(); g.fillStyle = r > .94 ? '#ffffff' : r > .62 ? hi : r < .22 ? lo : base;
          g.beginPath(); g.arc(x, y, 2.7, 0, Math.PI * 2); g.fill();
        }
      });
      t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t;
    }
    function strands(base, light, dark, vert) {
      var t = canvasTex(vert ? 256 : 64, vert ? 64 : 256, function (g, w, h) {
        g.fillStyle = base; g.fillRect(0, 0, w, h);
        for (var i = 0; i < 90; i++) { g.fillStyle = Math.random() > .5 ? light : dark; g.globalAlpha = .2 + Math.random() * .3; if (vert) g.fillRect(Math.random() * w, 0, 1 + Math.random() * 1.5, h); else g.fillRect(0, Math.random() * h, w, 1 + Math.random() * 1.5); }
        g.globalAlpha = 1;
      });
      t.wrapS = t.wrapT = T.RepeatWrapping; return t;
    }
    function skinMat(c, map) { return new T.MeshStandardMaterial({ color: map ? 0xffffff : c, map: map || null, roughness: .5, metalness: 0, emissive: 0x3a1a0c, emissiveIntensity: .35 }); }
    function irisTex(c1, c2, ir) {
      return canvasTex(256, 128, function (g, W, H) {
        g.fillStyle = '#f3eee6'; g.fillRect(0, 0, W, H);
        var cx = W * .25, cy = H * .5, gr = g.createRadialGradient(cx, cy, 1, cx, cy, ir);
        gr.addColorStop(0, '#050505'); gr.addColorStop(.36, '#050505'); gr.addColorStop(.4, c1); gr.addColorStop(.82, c2); gr.addColorStop(1, '#151515');
        g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, ir, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.14)'; for (var k = 0; k < 44; k++) { var a = k / 44 * Math.PI * 2; g.beginPath(); g.moveTo(cx + Math.cos(a) * ir * .42, cy + Math.sin(a) * ir * .42); g.lineTo(cx + Math.cos(a) * ir * .9, cy + Math.sin(a) * ir * .9); g.stroke(); }
        g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(cx + ir * .3, cy - ir * .32, Math.max(1.6, ir * .18), 0, Math.PI * 2); g.fill();
      });
    }
    // shape a unit sphere into a face
    function sculpt(nx, ny, nz, o) {
      var ax = Math.abs(nx), front = smooth(.45, .9, nz), low = smooth(-.1, -.95, ny);
      var x = nx * o.w * (1 - o.jawNarrow * low), y = ny, z = nz * (nz > 0 ? o.d : o.back);
      if (ny > .55) y -= .06 * (ny - .55);
      if (nz > 0) z += o.chin * smooth(-.6, -.92, ny) * smooth(.3, .9, nz);
      z -= .05 * low * smooth(.2, -.5, nz);
      for (var s = -1; s <= 1; s += 2) {
        var dx = nx - s * o.eyeX;
        z -= o.socket * gauss(dx, .15) * gauss(ny - o.eyeY, .1) * front;
        z += o.brow * gauss(dx, .2) * gauss(ny - o.eyeY - .17, .06) * front;
        z += o.cheek * gauss(nx - s * .43, .13) * gauss(ny + .1, .12) * smooth(.3, .75, nz);
        x += s * o.cheekW * gauss(nx - s * .6, .2) * gauss(ny + .05, .2);
      }
      var bridge = gauss(nx, o.noseW) * smooth(o.eyeY + .02, o.eyeY - .08, ny) * smooth(o.noseTipY - .06, o.noseTipY + .02, ny);
      z += o.nose * bridge * front * (.5 + .5 * smooth(o.eyeY - .05, o.noseTipY, ny));
      z += o.nose * .25 * gauss(ax - .075, .03) * gauss(ny - o.noseTipY + .01, .035) * front;
      var MY = o.mouthY, band = gauss(nx, o.mouthW * .75) * front;
      z += o.lips * band * (gauss(ny - MY - .04, .03) + 1.2 * gauss(ny - MY + .05, .035));
      z -= .012 * gauss(nx, .025) * gauss(ny - MY - .11, .03) * front;
      if (o.dimple) z -= .012 * gauss(nx, .03) * gauss(ny + .82, .05) * front;
      return [x, y, z];
    }
    // skin colour, blush, brows, lips and make-up, painted straight onto the head's texture
    function faceTex(o) {
      return canvasTex(1024, 512, function (g, W, H) {
        function P(nx, ny, nz) { var l = Math.sqrt(nx * nx + ny * ny + nz * nz); nx /= l; ny /= l; nz /= l; var th = Math.acos(Math.max(-1, Math.min(1, ny))), ph = Math.atan2(nz, -nx); if (ph < 0) ph += Math.PI * 2; return [ph / (Math.PI * 2) * W, th / Math.PI * H]; }
        function F(nx, ny) { return P(nx, ny, Math.sqrt(Math.max(.02, 1 - nx * nx - ny * ny))); }
        function spot(p, r, c, sx) { g.save(); g.translate(p[0], p[1]); g.scale(sx || 1, 1); var gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); }
        g.fillStyle = o.skin; g.fillRect(0, 0, W, H);
        var sh = g.createLinearGradient(0, H * .6, 0, H * .85); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(90,35,15,' + (o.jawShade != null ? o.jawShade : .3) + ')'); g.fillStyle = sh; g.fillRect(0, H * .6, W, H * .4);
        [-1, 1].forEach(function (s) { spot(F(s * .43, -.14), 48, o.blush, 1.2); });
        if (o.contour) [-1, 1].forEach(function (s) {
          spot(F(s * .62, -.2), 20, 'rgba(150,80,65,.14)', 1.2);   // a touch of contour at the side of the cheek
          spot(F(s * .42, -.02), 24, 'rgba(255,238,225,.3)', 1.7); // cheekbone glow
          spot(F(0, -.06), 9, 'rgba(255,240,230,.32)', .6);        // nose bridge
        });
        spot(F(0, o.noseTipY), 16, o.nosetip);
        if (o.stubble) { spot(F(0, o.mouthY - .22), 80, o.stubble, 1.5); spot(F(0, o.mouthY + .08), 40, o.stubble, 1.6); }
        [-1, 1].forEach(function (s) {
          if (o.shadow) spot(F(s * o.eyeX, o.eyeY + .08), 26, o.shadow, 1.5);
          if (o.smoky) {
            spot(F(s * (o.eyeX + .02), o.eyeY + .07), 36, o.smoky[0], 1.6);  // smoky crease
            spot(F(s * (o.eyeX + .12), o.eyeY + .03), 22, o.smoky[1], 1.4);  // deep outer corner
            spot(F(s * (o.eyeX - .02), o.eyeY - .1), 14, o.smoky[0], 2);     // smudged lower lash line
            spot(F(s * (o.eyeX - .01), o.eyeY + .2), 16, 'rgba(255,236,220,.38)', 2.2); // brow-bone shimmer
          }
          if (o.liner) {
            var w0 = F(s * (o.eyeX + o.eyeW * .7), o.eyeY + .045), w1 = F(s * (o.eyeX + o.eyeW + .1), o.eyeY + .11), w2 = F(s * (o.eyeX + o.eyeW * .95), o.eyeY - .005);
            g.fillStyle = '#140a10'; g.beginPath(); g.moveTo(w0[0], w0[1]); g.quadraticCurveTo((w0[0] + w1[0]) / 2, w0[1] - 2, w1[0], w1[1]); g.quadraticCurveTo((w1[0] + w2[0]) / 2, w2[1] - 4, w2[0], w2[1]); g.closePath(); g.fill();
          }
          var p1 = F(s * (o.eyeX - .12), o.eyeY + .16), p2 = F(s * (o.eyeX + .02), o.eyeY + .215), p3 = F(s * (o.eyeX + .15), o.eyeY + .15);
          g.strokeStyle = o.browC; g.lineCap = 'round';
          if (o.browTaper) { // an arched brow, full at the inner end and tapering to a fine tail
            var b0 = F(s * (o.eyeX - .13), o.eyeY + .165), b1 = F(s * (o.eyeX + .05), o.eyeY + .25), b2 = F(s * (o.eyeX + .18), o.eyeY + .16), prev = b0;
            for (var bi = 1; bi <= 16; bi++) { var u = bi / 16, v = 1 - u, bx = v * v * b0[0] + 2 * v * u * b1[0] + u * u * b2[0], by = v * v * b0[1] + 2 * v * u * b1[1] + u * u * b2[1]; g.lineWidth = o.browW * (1 - .75 * u); g.beginPath(); g.moveTo(prev[0], prev[1]); g.lineTo(bx, by); g.stroke(); prev = [bx, by]; }
          } else { g.lineWidth = o.browW; g.beginPath(); g.moveTo(p1[0], p1[1]); g.quadraticCurveTo(p2[0], p2[1] - 3, p3[0], p3[1]); g.stroke(); }
          var n = F(s * .05, o.noseTipY - .05), na = o.nostril != null ? o.nostril : .7; g.fillStyle = 'rgba(80,30,18,' + na + ')'; g.beginPath(); g.ellipse(n[0], n[1], 4.5 * (o.nostrilS || 1), 2.6 * (o.nostrilS || 1), 0, 0, Math.PI * 2); g.fill();
        });
        var MY = o.mouthY, L = F(-o.mouthW * .95, MY), R = F(o.mouthW * .95, MY), T1 = F(0, MY + .075), B1 = F(0, MY - .09), mL = F(-o.mouthW * .42, MY + .085), mR = F(o.mouthW * .42, MY + .085), C = F(0, MY);
        g.fillStyle = o.lip;
        g.beginPath(); g.moveTo(L[0], L[1]); g.quadraticCurveTo(mL[0] - 6, mL[1] + 2, mL[0], mL[1]); g.quadraticCurveTo(T1[0], T1[1] - 2, T1[0], T1[1] + 3);
        g.quadraticCurveTo(T1[0], T1[1] - 2, mR[0], mR[1]); g.quadraticCurveTo(mR[0] + 6, mR[1] + 2, R[0], R[1]); g.quadraticCurveTo(C[0], C[1] + 3, L[0], L[1]); g.fill();
        g.beginPath(); g.moveTo(L[0], L[1]); g.quadraticCurveTo(B1[0], B1[1] + 16, R[0], R[1]); g.quadraticCurveTo(C[0], C[1] + 2, L[0], L[1]); g.fill();
        if (o.gloss) { spot([C[0], C[1] + 11], 12, 'rgba(255,255,255,.5)', 2.2); spot([mL[0] + 4, mL[1] + 4], 5, 'rgba(255,255,255,.4)', 1.6); spot([mR[0] - 4, mR[1] + 4], 5, 'rgba(255,255,255,.3)', 1.6); }
        if (o.mark) { var m = F(-.3, MY + .05); g.fillStyle = '#4a2a20'; g.beginPath(); g.arc(m[0], m[1], 2.4, 0, Math.PI * 2); g.fill(); }
      });
    }
    function makeHead(o) {
      var R = o.R, g = new T.Group(), rows = 90, cols = 120;
      // snap the mouth to the middle of a row of faces so it can open as a clean slit
      var k = Math.round(Math.acos(o.mouthY) / (Math.PI / rows) - .5); o.mouthY = Math.cos((k + .5) * Math.PI / rows);
      var MY = o.mouthY, geo = new T.SphereGeometry(R, cols, rows), pos = geo.attributes.position, n = pos.count, base = pos.array.slice();
      var dOpen = new Float32Array(n * 3), dRound = new Float32Array(n * 3), dSmile = new Float32Array(n * 3), dSmirk = new Float32Array(n * 3), pivY = .08, pivZ = -.15, side = o.smirkSide || 1;
      for (var i = 0; i < n; i++) {
        var l = Math.hypot(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]), nx = base[i * 3] / l, ny = base[i * 3 + 1] / l, nz = base[i * 3 + 2] / l;
        var p = sculpt(nx, ny, nz, o); pos.setXYZ(i, p[0] * R, p[1] * R, p[2] * R);
        var front = smooth(-.1, .6, nz);
        if (ny < MY) {
          var w = front * (1 - .6 * smooth(o.mouthW * .7, o.mouthW * 1.6, Math.abs(nx))), a = o.jaw * w, py = p[1] - pivY, pz = p[2] - pivZ, ca = Math.cos(a), sa = Math.sin(a);
          dOpen[i * 3 + 1] = (py * ca - pz * sa + pivY - p[1]) * R; dOpen[i * 3 + 2] = (py * sa + pz * ca + pivZ - p[2]) * R;
        } else if (ny < MY + .2) dOpen[i * 3 + 1] = .025 * front * gauss(nx, o.mouthW * .9) * smooth(MY + .2, MY, ny) * R;
        var pk = front * gauss(nx, o.mouthW * 1.1) * gauss(ny - MY, .13);
        dRound[i * 3] = -p[0] * .35 * pk * R; dRound[i * 3 + 2] = .05 * pk * R; if (ny < MY) dRound[i * 3 + 1] = -.03 * pk * R;
        var sm = front * gauss(Math.abs(nx) - o.mouthW * .85, .1) * gauss(ny - MY, .1), chk = front * gauss(Math.abs(nx) - .4, .15) * gauss(ny + .1, .13);
        dSmile[i * 3] = Math.sign(nx) * .02 * sm * R; dSmile[i * 3 + 1] = (.05 * sm + .02 * chk) * R; dSmile[i * 3 + 2] = (-.015 * sm + .02 * chk) * R;
        // a one-sided smirk: just one corner of the mouth (and that cheek) lifts
        var smk = front * gauss(nx - side * o.mouthW * .85, .09) * gauss(ny - MY, .09), chk2 = front * gauss(nx - side * .4, .14) * gauss(ny + .1, .12);
        dSmirk[i * 3] = side * .02 * smk * R; dSmirk[i * 3 + 1] = (.075 * smk + .03 * chk2) * R; dSmirk[i * 3 + 2] = (-.012 * smk + .02 * chk2) * R;
      }
      geo.morphAttributes.position = [new T.Float32BufferAttribute(dOpen, 3), new T.Float32BufferAttribute(dRound, 3), new T.Float32BufferAttribute(dSmile, 3), new T.Float32BufferAttribute(dSmirk, 3)];
      geo.morphTargetsRelative = true;
      var idx = geo.index.array, keep = [];
      for (var t = 0; t < idx.length; t += 3) {
        var cx = 0, cy = 0, cz = 0;
        for (var q = 0; q < 3; q++) { var j = idx[t + q] * 3, ll = Math.hypot(base[j], base[j + 1], base[j + 2]) || 1; cx += base[j] / ll / 3; cy += base[j + 1] / ll / 3; cz += base[j + 2] / ll / 3; }
        var ex = (Math.abs(cx) - o.eyeX) / o.eyeW, ey = (cy - o.eyeY) / (o.eyeH * (1 - .3 * Math.max(0, ex))), eyeHole = cz > .5 && ex * ex + ey * ey < 1;
        if (!eyeHole && !(Math.abs(cy - MY) < .012 && Math.abs(cx) < o.mouthW * .85 && cz > .5)) keep.push(idx[t], idx[t + 1], idx[t + 2]);
      }
      // smooth the eye openings: slide every vertex on an opening's edge onto the almond outline
      var inEye = new Uint8Array(n), onKept = new Uint8Array(n);
      var keepSet = new Set(); for (var q4 = 0; q4 < keep.length; q4 += 3) keepSet.add(keep[q4] + ',' + keep[q4 + 1] + ',' + keep[q4 + 2]);
      for (var t3 = 0; t3 < idx.length; t3 += 3) {
        var isKept = keepSet.has(idx[t3] + ',' + idx[t3 + 1] + ',' + idx[t3 + 2]);
        for (var q5 = 0; q5 < 3; q5++) { if (isKept) onKept[idx[t3 + q5]] = 1; else inEye[idx[t3 + q5]] = 1; }
      }
      function almond(ax2, ay2) { var ex2 = (Math.abs(ax2) - o.eyeX) / o.eyeW, ey2 = (ay2 - o.eyeY) / (o.eyeH * (1 - .3 * Math.max(0, ex2))); return ex2 * ex2 + ey2 * ey2; }
      for (var v = 0; v < n; v++) {
        if (!inEye[v] || !onKept[v]) continue;
        var l2 = Math.hypot(base[v * 3], base[v * 3 + 1], base[v * 3 + 2]), vx = base[v * 3] / l2, vy = base[v * 3 + 1] / l2, vz = base[v * 3 + 2] / l2;
        if (vz < .5 || Math.abs(vy - MY) < .05) continue;
        var sgn = vx < 0 ? -1 : 1, cxE = sgn * o.eyeX, lo = 0, hi = 3;
        for (var it = 0; it < 24; it++) { var mid = (lo + hi) / 2; if (almond(cxE + (vx - cxE) * mid, o.eyeY + (vy - o.eyeY) * mid) < 1) lo = mid; else hi = mid; }
        var sx2 = cxE + (vx - cxE) * lo, sy2 = o.eyeY + (vy - o.eyeY) * lo, sz2 = Math.sqrt(Math.max(.01, 1 - sx2 * sx2 - sy2 * sy2));
        var p2 = sculpt(sx2, sy2, sz2, o); pos.setXYZ(v, p2[0] * R, p2[1] * R, p2[2] * R);
      }
      geo.setIndex(keep); geo.computeVertexNormals();
      var face = new T.Mesh(geo, skinMat(null, faceTex(o))); g.add(face);
      if (o.glow) { face.material.emissive.set(o.glow[0]); face.material.emissiveIntensity = o.glow[1]; }
      var cav = basic(0x2a0808);
      add(g, sph(R, 20, 14), cav, 0, MY * R, R * .5).scale.set(.26, .1, .3);
      var teeth = new T.MeshStandardMaterial({ color: 0xf8f4ea, roughness: .3, side: T.DoubleSide });
      var tb = (o.teethBack || 0) * R;
      add(g, new T.CylinderGeometry(R * .38, R * .38, R * .07, 20, 1, true, -.75, 1.5), teeth, 0, MY * R + R * .04, R * .42 - tb);
      var jaw = new T.Group(); jaw.position.set(0, pivY * R, pivZ * R); g.add(jaw);
      add(jaw, new T.CylinderGeometry(R * .36, R * .36, R * .06, 20, 1, true, -.7, 1.4), teeth, 0, MY * R - R * .05 - pivY * R, R * .4 - pivZ * R - tb);
      add(jaw, sph(R, 20, 14), cav, 0, MY * R - R * .13 - pivY * R, R * .42 - pivZ * R).scale.set(.25, .15, .28);
      add(jaw, sph(R * .2, 16, 10), toon(0xc8505a), 0, MY * R - R * .1 - pivY * R, R * .5 - pivZ * R).scale.set(1.1, .35, .8);
      // eyes with eyelids
      var eyes = [], lids = [], itex = irisTex(o.iris[0], o.iris[1], o.irisPx), eyeMat = new T.MeshStandardMaterial({ map: itex, roughness: .1 });
      [-1, 1].forEach(function (s) {
        var eg = new T.Group(); eg.position.set(s * o.eyeX * o.w * R, o.eyeY * R, o.eyeZ * R); if (o.eyeFlat) eg.scale.z = o.eyeFlat; g.add(eg);
        eyes.push(add(eg, sph(o.eyeR * R, 32, 24), eyeMat));
        var lid = new T.Group(); eg.add(lid);
        add(lid, new T.SphereGeometry(o.eyeR * R * 1.06, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), o.lidMat);
        if (o.lashLine) { // a dark lash line along the lid's edge, flicking up at the outer corner, plus a few long lashes
          var lr0 = o.eyeR * R * 1.075, lashM = basic(0x150b12), lp = [];
          for (var q2 = 0; q2 <= 12; q2++) { var an2 = -1.2 + q2 / 12 * 2.45; lp.push([s * Math.sin(an2) * lr0, 0, Math.cos(an2) * lr0]); }
          lp.push([s * Math.sin(1.5) * lr0 * 1.12, lr0 * .28, Math.cos(1.5) * lr0]);
          tube(lid, lp, R * .013, lashM, 32, 6);
          for (var l2 = 0; l2 < 7; l2++) {
            var an3 = s * (.05 + l2 * .19), lg = new T.Group(); lg.position.set(Math.sin(an3) * lr0, 0, Math.cos(an3) * lr0); lg.rotation.set(.95 - l2 * .05, an3, 0, 'YXZ'); lid.add(lg);
            var cg2 = new T.ConeGeometry(R * .009, R * (.07 + l2 * .008), 4); cg2.translate(0, R * (.035 + l2 * .004), 0); add(lg, cg2, lashM).scale.z = .4;
          }
        }
        if (o.lashes) for (var la = 0; la < 7; la++) { var an = (la - 3) / 3 * .95 + s * .1, ls = add(lid, box(R * .012, R * .07, R * .006), basic(0x111111), Math.sin(an) * o.eyeR * R * 1.06, R * .01, Math.cos(an) * o.eyeR * R * 1.06); ls.rotation.set(.75, an, s * (la - 3) * -.12); }
        lid.rotation.x = -.5; lids.push(lid);
        var low = add(eg, new T.SphereGeometry(o.eyeR * R * 1.04, 28, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), o.lidMat2); low.rotation.x = o.lowLid != null ? o.lowLid : .45;
        add(g, sph(R * .2, 12, 10), o.earMat, s * o.w * R * .97, -.03 * R, -.05 * R).scale.set(.32, .62, .5);
      });
      return { g: g, face: face, jaw: jaw, jawAng: o.jaw, eyes: eyes, lids: lids, R: R };
    }

    /* ---------- Rex Royale ---------- */
    function makeRex() {
      var g = new T.Group(), body = new T.Group(); g.add(body); blob(g, .7);
      var skin = skinMat(0xefb894), hairT = strands('#3d1f10', '#7a4a2a', '#1c0d06', true); hairT.repeat.set(6, 1);
      var hairM = new T.MeshStandardMaterial({ color: 0xffffff, map: hairT, roughness: .26, metalness: .12, side: T.DoubleSide });
      var jacket = new T.MeshStandardMaterial({ map: sequins('#ff2e88', '#ff9cc8', '#b0105a', 14, 7), roughness: .26, metalness: .55, emissive: 0x5a0a30, emissiveIntensity: .4 });
      var satin = new T.MeshStandardMaterial({ color: 0x15101c, roughness: .18, metalness: .45 }), pants = new T.MeshStandardMaterial({ color: 0x241d2e, roughness: .55 });
      var shoe = new T.MeshStandardMaterial({ color: 0x0d0d0d, roughness: .15, metalness: .4 }), white = new T.MeshStandardMaterial({ color: 0xf6f6f6, roughness: .5 });
      var gold = new T.MeshStandardMaterial({ color: 0xffc94a, roughness: .22, metalness: .85, emissive: 0x3a2600, emissiveIntensity: .5 });
      [-1, 1].forEach(function (s) {
        add(body, cyl(.1, .085, 1.2, 16), pants, s * .12, .68, 0);
        add(body, box(.012, 1.12, .022), satin, s * .214, .7, 0);
        add(body, sph(.09, 16, 12), shoe, s * .12, .06, .06).scale.set(1, .6, 1.9);
      });
      var tp = [[0, 1.16], [.25, 1.17], [.275, 1.3], [.262, 1.5], [.28, 1.7], [.34, 1.92], [.38, 2.03], [.33, 2.12], [.14, 2.17], [0, 2.18]];
      var tg = lathe(tp); tg.translate(0, -1.67, 0); add(body, tg, jacket, 0, 1.67, 0).scale.z = .64;
      add(body, new T.CylinderGeometry(.275, .31, .2, 32, 1, true), jacket, 0, 1.08, 0).scale.z = .66;
      var sparkle = glitter(body, tp, 260, 1.18, 2.1, .64, 0xffe9a0, .025);
      var sh = new T.Shape(); sh.moveTo(-.1, 0); sh.lineTo(.1, 0); sh.lineTo(0, -.38); sh.closePath();
      add(body, new T.ShapeGeometry(sh), white, 0, 2.12, .224).rotation.x = -.18;
      [-1, 1].forEach(function (s) {
        var lp = new T.Shape(); lp.moveTo(s * .09, 0); lp.lineTo(s * .2, -.03); lp.lineTo(s * .015, -.4); lp.lineTo(s * .012, -.36); lp.closePath();
        add(body, new T.ShapeGeometry(lp), satin, 0, 2.12, .229).rotation.x = -.18;
        var bt = add(body, new T.ConeGeometry(.045, .1, 4), gold, s * .05, 2.1, .245); bt.rotation.z = -s * Math.PI / 2; bt.scale.z = .5;
        add(body, sph(.09, 16, 12), jacket, s * .35, 2.03, 0).scale.set(1.25, .75, .9);
      });
      add(body, sph(.022), gold, 0, 2.1, .25); add(body, sph(.016), gold, 0, 1.68, .2); add(body, sph(.016), gold, 0, 1.56, .19);
      var pk = new T.Shape(); pk.moveTo(-.05, 0); pk.lineTo(.05, 0); pk.lineTo(.02, .05); pk.lineTo(0, .02); pk.lineTo(-.02, .055); pk.closePath();
      add(body, new T.ShapeGeometry(pk), gold, .17, 1.86, .215).rotation.y = .5;
      add(body, cyl(.07, .08, .22, 16), skin, 0, 2.22, 0);
      var collar = add(body, new T.TorusGeometry(.07, .018, 8, 20), white, 0, 2.17, .01); collar.rotation.x = Math.PI / 2;
      // the head
      var head = new T.Group(); head.position.set(0, 2.42, 0); body.add(head);
      var H = makeHead({ R: .22, w: .84, d: .95, back: 1.02, jawNarrow: .12, chin: .07, dimple: true, eyeX: .33, eyeY: .1, socket: .07, brow: .06, cheek: .03, cheekW: .02, noseW: .075, nose: .24, noseTipY: -.2, mouthY: -.43, mouthW: .25, lips: .03, jaw: .28, eyeZ: .65, eyeR: .2, eyeW: .15, eyeH: .068, irisPx: 12,
        iris: ['#8a5a32', '#3a2212'], skin: '#efb894', blush: 'rgba(225,95,75,.28)', nosetip: 'rgba(225,105,85,.25)', stubble: 'rgba(70,45,35,.16)', browC: '#2e170b', browW: 9, lip: '#c07462',
        lidMat: skin, lidMat2: skin, earMat: skin });
      head.add(H.g);
      // glossy pompadour
      var hg = new T.SphereGeometry(.22 * 1.07, 96, 64), hp = hg.attributes.position, hb = hp.array.slice();
      for (var i = 0; i < hp.count; i++) {
        var l = Math.hypot(hb[i * 3], hb[i * 3 + 1], hb[i * 3 + 2]), nx = hb[i * 3] / l, ny = hb[i * 3 + 1] / l, nz = hb[i * 3 + 2] / l;
        var lift = smooth(.2, .9, ny) * smooth(-.4, .8, nz), x = nx * .9 * (1 + .06 * lift), y = ny + .45 * lift + .06 * smooth(0, .9, ny), z = nz * (nz > 0 ? 1 : 1.06) + .3 * smooth(.4, .95, ny) * smooth(0, .9, nz);
        hp.setXYZ(i, x * .235, y * .235, z * .235);
      }
      var hi = hg.index.array, hk = [];
      for (var t = 0; t < hi.length; t += 3) {
        var cx = 0, cy = 0, cz = 0;
        for (var q = 0; q < 3; q++) { var j = hi[t + q] * 3, ll = Math.hypot(hb[j], hb[j + 1], hb[j + 2]); cx += hb[j] / ll / 3; cy += hb[j + 1] / ll / 3; cz += hb[j + 2] / ll / 3; }
        var ok = cz > .35 ? cy > .44 + .1 * (1 - cz) : cz > -.25 ? (cy > .06 || (Math.abs(cx) > .82 && cy > -.32 && cz > 0)) : cy > -.5;
        if (ok) hk.push(hi[t], hi[t + 1], hi[t + 2]);
      }
      hg.setIndex(hk); hg.computeVertexNormals(); head.add(new T.Mesh(hg, hairM));
      var roll = add(head, sph(.22, 40, 30), hairM, 0, .2, .055); roll.scale.set(.8, .4, .72); roll.rotation.x = -.38;
      var crest = add(head, sph(.22, 40, 30), hairM, .01, .185, .13); crest.scale.set(.62, .3, .45); crest.rotation.set(-.75, 0, -.08);
      [-1, 1].forEach(function (s) { add(head, box(.02, .085, .05), hairM, s * .18, .0, .03).rotation.z = s * .08; });
      var stache = new T.MeshStandardMaterial({ color: 0x2e170b, roughness: .35 }), brows = [];
      [-1, 1].forEach(function (s) {
        tube(head, [[0, -.072, .207], [s * .035, -.079, .202], [s * .07, -.073, .188], [s * .095, -.05, .162], [s * .086, -.034, .152]], .011, stache, 24, 8);
        var br = tube(head, [[s * .035, .06, .2], [s * .075, .069, .192], [s * .115, .058, .168]], .011, stache, 12, 6); br.userData.y = 0; brows.push(br);
      });
      // arms: right hand holds the mic, left hand on the hip
      var aL = limb(body, .39, 2.03, 0, .055, .3, .048, .28, jacket, jacket), aR = limb(body, -.39, 2.03, 0, .055, .3, .048, .28, jacket, jacket);
      [[aL, 1], [aR, -1]].forEach(function (a) { add(a[0].el, cyl(.05, .05, .045, 14), white, 0, a[0].hand + .045, 0); hand(a[0].el, a[0].hand + .01, skin, a[1]); });
      var mic = new T.Group(); mic.position.set(0, aR.hand - .01, .04); aR.el.add(mic);
      add(mic, cyl(.02, .016, .22, 12), new T.MeshStandardMaterial({ color: 0x1a1a1a, roughness: .3, metalness: .5 }), 0, .08, 0);
      add(mic, sph(.045, 16, 12), new T.MeshStandardMaterial({ color: 0xc9d1d0, roughness: .25, metalness: .85 }), 0, .21, 0);
      add(mic, box(.07, .05, .07), jacket, 0, .14, 0);
      var glint = glow(head, .03, -.095, .25, .15, 0xffffff); glint.visible = false;
      var anchor = new T.Object3D(); anchor.position.set(0, 2.95, 0); g.add(anchor);
      return { g: g, body: body, head: head, H: H, brows: brows, aL: aL, aR: aR, mic: mic, glint: glint, anchor: anchor, sparkle: sparkle, ph: 0, yaw: 0, open: 0, round: 0, smile: .6 };
    }

    /* ---------- Vivi Velvet ---------- */
    function makeVivi() {
      var g = new T.Group(), body = new T.Group(); g.add(body); blob(g, .75);
      var skin = skinMat(0xe9b393), shadowLid = new T.MeshStandardMaterial({ color: 0xc8968f, roughness: .4, metalness: .1, emissive: 0x4a2420, emissiveIntensity: .4 }); // rose-taupe shimmer lids (the smoke is painted round the eye)
      var gown = new T.MeshStandardMaterial({ map: sequins('#2246d6', '#86a8ff', '#0f2a8a', 18, 12), roughness: .24, metalness: .58, emissive: 0x0b1a6e, emissiveIntensity: .42 });
      var glove = new T.MeshStandardMaterial({ color: 0xfbfbfb, roughness: .32, metalness: .05 }), silver = new T.MeshStandardMaterial({ color: 0xeef6ff, roughness: .1, metalness: .9, emissive: 0x334455 });
      var gold = new T.MeshStandardMaterial({ color: 0xffc94a, roughness: .22, metalness: .85, emissive: 0x3a2600, emissiveIntensity: .5 });
      var dp = [[0, 0], [.74, 0], [.64, .1], [.44, .38], [.3, .74], [.27, .96], [.3, 1.16], [.28, 1.3], [.195, 1.47], [.215, 1.62], [.245, 1.76], [.23, 1.88], [0, 1.9]];
      var dg = lathe(dp, 48); dg.translate(0, -.95, 0); add(body, dg, gown, 0, .95, 0).scale.z = .72;
      var sparkle = glitter(body, dp, 520, .02, 1.86, .72, 0xffffff, .028);
      var belt = add(body, new T.TorusGeometry(.198, .016, 8, 32), gold, 0, 1.47, 0); belt.rotation.x = Math.PI / 2; belt.scale.y = .72;
      add(body, new T.OctahedronGeometry(.032), silver, .07, 1.47, .148).scale.set(1, 1.3, .6);
      add(body, sph(.2, 28, 16), skin, 0, 1.92, 0).scale.set(1.25, .3, .62);
      [-1, 1].forEach(function (s) {
        add(body, sph(.05, 16, 12), skin, s * .235, 1.945, 0).scale.set(1.15, .9, 1);
        tube(body, [[s * .11, 1.87, .155], [s * .19, 1.985, .05], [s * .19, 1.975, -.08], [s * .11, 1.86, -.14]], .007, silver, 16, 6);
      });
      add(body, cyl(.043, .052, .2, 16), skin, 0, 2.06, 0);
      for (var pq = 0; pq < 15; pq++) { var pa = Math.PI * (.12 + pq * .054); add(body, sph(.011, 8, 6), new T.MeshStandardMaterial({ color: 0xfffaf0, roughness: .2 }), Math.cos(pa) * .075, 2.0 - Math.sin(pa) * .055, .05 + Math.sin(pa) * .03); }
      // the head
      var head = new T.Group(); head.position.set(0, 2.25, 0); head.scale.y = .92; body.add(head);
      // a softer heart-shaped face: high cheekbones, small nose, full glossy lips, smoky half-lidded eyes
      var H = makeHead({ R: .205, w: .87, d: .92, back: 1.0, jawNarrow: .2, chin: .035, eyeX: .34, eyeY: .05, socket: .035, brow: .015, cheek: .06, cheekW: .03, noseW: .05, nose: .1, noseTipY: -.2, mouthY: -.45, mouthW: .2, lips: .07, jaw: .24, eyeZ: .66, eyeR: .19, eyeW: .17, eyeH: .085, irisPx: 15,
        iris: ['#6cc0ff', '#1d4fa8'], skin: '#f2bf9e', blush: 'rgba(225,100,115,.34)', nosetip: 'rgba(240,125,115,.1)', browC: '#6a4428', browW: 7, browTaper: true, lip: '#b3123a', liner: true, gloss: true, mark: true,
        smoky: ['rgba(90,38,78,.55)', 'rgba(38,14,32,.7)'], contour: true, jawShade: .06, nostril: .35, nostrilS: .75, teethBack: .1, smirkSide: 1, lowLid: .55, glow: [0x6a3422, .5], eyeFlat: .82,
        lashLine: true, lidMat: shadowLid, lidMat2: skin, earMat: skin });
      head.add(H.g);
      [-1, 1].forEach(function (s) { add(head, sph(.008, 8, 6), silver, s * .173, -.06, -.01); add(head, new T.OctahedronGeometry(.02), silver, s * .173, -.095, -.01).scale.y = 1.5; });
      // golden Hollywood waves: a shell for volume, then dozens of wavy locks
      var hT = strands('#e9b955', '#fbe6a8', '#b48230'); hT.repeat.set(1, 3); var hV = strands('#e2b04c', '#f8dc96', '#a87828', true); hV.repeat.set(8, 1);
      var mats = [new T.MeshStandardMaterial({ map: hT, roughness: .34, metalness: .08, emissive: 0x5a3800, emissiveIntensity: .25, side: T.DoubleSide }),
        new T.MeshStandardMaterial({ map: hT, color: 0xffe9b0, roughness: .3, metalness: .06, emissive: 0x5a3800, emissiveIntensity: .3 }),
        new T.MeshStandardMaterial({ map: hT, color: 0xe0b060, roughness: .42, metalness: .06, emissive: 0x3a2400, emissiveIntensity: .3 })];
      var R = .205, sg = new T.SphereGeometry(R * 1.1, 80, 60), sp2 = sg.attributes.position, sb = sp2.array.slice();
      for (var i = 0; i < sp2.count; i++) {
        var l = Math.hypot(sb[i * 3], sb[i * 3 + 1], sb[i * 3 + 2]), nx = sb[i * 3] / l, ny = sb[i * 3 + 1] / l, nz = sb[i * 3 + 2] / l;
        var fall = smooth(.05, -.6, ny) * smooth(.45, -.1, nz), x = nx * .92 * (1 + .22 * fall), y = ny - fall * .75 + .1 * smooth(.2, 1, ny), z = nz * (nz > 0 ? .98 : 1.05) - .15 * fall;
        sp2.setXYZ(i, x * R * 1.1, y * R * 1.1, z * R * 1.1);
      }
      var si = sg.index.array, sk = [];
      for (var t = 0; t < si.length; t += 3) {
        var cx = 0, cy = 0, cz = 0;
        for (var q = 0; q < 3; q++) { var j = si[t + q] * 3, ll = Math.hypot(sb[j], sb[j + 1], sb[j + 2]); cx += sb[j] / ll / 3; cy += sb[j + 1] / ll / 3; cz += sb[j + 2] / ll / 3; }
        if (!(cz > .3 && cy < .44 + .08 * (1 - Math.min(1, cx * cx / .64)) && Math.abs(cx) < .8) && cy > -.97) sk.push(si[t], si[t + 1], si[t + 2]); // a softly curved hairline
      }
      sg.setIndex(sk); sg.computeVertexNormals(); head.add(new T.Mesh(sg, new T.MeshStandardMaterial({ map: hV, roughness: .36, metalness: .06, emissive: 0x5a3800, emissiveIntensity: .22, side: T.DoubleSide })));
      function lock(pts, r, m) { tube(head, pts, r, mats[m], 48, 7); }
      for (var k = 0; k < 60; k++) {
        var a = -2.7 + k / 59 * 5.4; if (Math.abs(a) < .95) continue;
        var sx = Math.sin(a), sz = Math.cos(a), wv = .085 * R, pts = [[.3 * R, 1.13 * R, .12 * R], [(.15 + sx * .62) * R, 1.03 * R, sz * .64 * R], [sx * 1.05 * R, .42 * R, sz * .98 * R]];
        for (var jj = 0; jj < 5; jj++) { var out = 1.1 + jj * .06 + (jj % 2 ? .08 : -.02), d2 = (jj % 2 ? 1 : -1) * wv; pts.push([sx * out * R + d2 * sz, -jj * .32 * R, sz * out * .95 * R - d2 * sx]); }
        pts.push([sx * 1.12 * R, -1.7 * R, sz * R + .07 * R]);
        lock(pts, R * (.05 + Math.random() * .025), k % 3);
      }
      for (var f = 0; f < 9; f++) {
        var o2 = f * .036 * R;
        lock([[.3 * R, 1.12 * R - o2, .25 * R], [-.05 * R, .9 * R - o2, .92 * R], [-.62 * R, .62 * R - o2, .78 * R], [-.95 * R, .15 * R - o2, .55 * R], [-1.08 * R, -.45 * R, .45 * R + o2], [-1.04 * R, -1.05 * R, .4 * R], [-1.12 * R, -1.6 * R, .34 * R]], R * .06, f % 3);
      }
      for (var e = 0; e < 5; e++) { var o3 = e * .05 * R; lock([[.32 * R, 1.12 * R, .1 * R - o3], [.92 * R, .58 * R - o3, .45 * R], [1.08 * R, -.1 * R, .35 * R], [1.13 * R, -.9 * R, .25 * R], [1.1 * R, -1.55 * R, .22 * R]], R * .06, e % 3); }
      add(head, new T.OctahedronGeometry(.028), silver, .14, .17, .14).rotation.z = .5;
      // arms in white satin opera gloves; scorecards in the left hand, right hand on the hip
      var aL = limb(body, .27, 1.96, 0, .042, .27, .038, .26, skin, glove), aR = limb(body, -.27, 1.96, 0, .042, .27, .038, .26, skin, glove);
      [[aL, 1], [aR, -1]].forEach(function (a) { add(a[0].el, cyl(.042, .042, .03, 14), glove, 0, .015, 0); hand(a[0].el, a[0].hand + .01, glove, a[1]); });
      var brace = add(aR.el, new T.TorusGeometry(.045, .009, 6, 18), silver, 0, aR.hand + .07, 0); brace.rotation.x = Math.PI / 2;
      var cardTex = canvasTex(128, 176, function (c, w, h) { c.fillStyle = '#ffd166'; rrect(c, 0, 0, w, h, 14); c.fill(); c.fillStyle = '#fffaf0'; rrect(c, 8, 8, w - 16, h - 16, 10); c.fill(); c.fillStyle = '#ff2e88'; c.font = '64px ' + DISP; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('10', w / 2, h / 2 + 4); });
      var cm = new T.MeshBasicMaterial({ map: cardTex }), cg = toon(0xffd166);
      var cards = new T.Group(); cards.position.set(0, aL.hand - .02, .05); aL.el.add(cards);
      add(cards, box(.12, .17, .01), [cg, cg, cg, cg, cm, cm], 0, .06, 0);
      var anchor = new T.Object3D(); anchor.position.set(0, 2.8, 0); g.add(anchor);
      return { g: g, body: body, head: head, H: H, brows: [], aL: aL, aR: aR, cards: cards, anchor: anchor, sparkle: sparkle, ph: 1.7, cardTex: cardTex, yaw: 0, open: 0, round: 0, smile: .5, smirk: .6 };
    }
    var rex = makeRex(), vivi = makeVivi(), cardTexRef = vivi.cardTex;
    // a soft beauty light in front of each host's face, so faces read evenly instead of falling into shadow under the top lights
    [rex, vivi].forEach(function (h) { var f = new T.PointLight(0xffe8dc, .6, 2.4, 1.5); f.position.set(0, 2.3, 1.05); h.g.add(f); });
    shine(rex.g); shine(vivi.g);
    HB._dbg = { scene: scene, rex: rex, vivi: vivi, cam: cam };
    scene.add(rex.g); scene.add(vivi.g);

    /* ---------- lip sync: mouth shapes follow the words being spoken ---------- */
    var lips = { rex: { tl: [], t: 0, on: false, i: 0 }, vivi: { tl: [], t: 0, on: false, i: 0 } };
    function timeline(text, rate) {
      var out = [], t = 0, cps = 14 * (rate || 1), re = /([A-Za-z0-9'’]+)|([,;:—–-])|([.!?…]+)/g, m;
      while ((m = re.exec(text))) {
        if (m[1]) {
          var w = m[1], low = w.toLowerCase(), sy = low.match(/[aeiouy]+/g) || ['a'], dur = Math.max(.13, w.length / cps);
          if (/^\d+$/.test(w)) { sy = []; for (var d = 0; d < w.length * 2; d++) sy.push(d % 2 ? 'e' : 'o'); dur = w.length * .3; }
          var sd = dur / sy.length;
          for (var k = 0; k < sy.length; k++) out.push({ t0: t + k * sd, t1: t + (k + 1) * sd, round: /^[ou]/.test(sy[k]) || (sy[k] === 'oo'), big: /[ao]/.test(sy[k]), ci: m.index });
          t += dur + .035;
        } else if (m[2]) t += .2; else if (m[3]) t += .4;
      }
      return out;
    }
    function speak(who, text, rate) { var L = lips[who]; L.tl = timeline(text, rate); L.t = 0; L.i = 0; L.on = true; talking = who; }
    function boundary(who, ci) {
      var L = lips[who]; if (!L.on) return;
      for (var i = 0; i < L.tl.length; i++) if (L.tl[i].ci >= ci) { if (Math.abs(L.t - L.tl[i].t0) > .1) { L.t = L.tl[i].t0; L.i = i; } return; }
    }
    function hush(who) { if (who) { lips[who].on = false; if (talking === who) talking = null; } else { lips.rex.on = lips.vivi.on = false; talking = null; } }
    function lipAt(L, dt) {
      if (!L.on) return { o: 0, r: false };
      L.t += dt; var tl = L.tl;
      while (L.i < tl.length - 1 && tl[L.i].t1 < L.t) L.i++;
      var s = tl[L.i]; if (!s || L.t < s.t0 || L.t > s.t1) return { o: 0, r: false };
      var p = (L.t - s.t0) / (s.t1 - s.t0);
      return { o: Math.sin(p * Math.PI) * (s.big ? 1 : .7), r: s.round };
    }

    /* ---------- contestants and podiums ---------- */
    var SKIN = [0xf2c29b, 0xd9a07a, 0xa8714f, 0x7a4b32, 0xf6d3b8, 0xc68863, 0xe8b08a, 0x8d5a3b];
    var HAIR = [0x3b2416, 0x1b1b1b, 0xe3b54a, 0x8a3b1d, 0x5a3a22, 0x2b2b2b, 0xc9a36b, 0x6b2d5c];
    var rigs = {}, order = [];
    function panelDraw(rig) {
      return function (g, w, h) {
        g.fillStyle = '#0b1720'; rrect(g, 0, 0, w, h, 18); g.fill();
        g.fillStyle = rig.col; rrect(g, 0, 0, w, 34, 18); g.fill(); g.fillRect(0, 18, w, 16);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = '#fff'; fitFont(g, rig.name, w - 24, 44, NUN, '900 '); g.fillText(rig.name, w / 2, 70);
        g.fillStyle = '#ffd166'; fitFont(g, String(rig.shown), w - 30, 62, DISP); g.fillText(String(rig.shown), w / 2, 128);
      };
    }
    function makeRig(id, P) {
      var c = '#' + new T.Color(HB.PCOL[P.ci % 8]).getHexString();
      var rig = { id: id, name: P.n, score: P.score, shown: P.score, col: c, ci: P.ci, mode: 'idle', mt0: 0, ph: Math.random() * 6, blink: 3 + Math.random() * 3, drop: 0 };
      var g = new T.Group(); rig.g = g; scene.add(g);
      blob(g, .7);
      // podium
      var pc = toon(HB.PCOL[P.ci % 8]);
      var pod = add(g, cyl(.62, .55, .9, 4), pc, 0, .45, 0, .025); pod.rotation.y = Math.PI / 4;
      var lid = add(g, cyl(.66, .63, .07, 4), toon(0x101a22), 0, .935, 0); lid.rotation.y = Math.PI / 4;
      add(g, cyl(.6, .6, .05, 4), basic(0xffffff), 0, .03, 0).rotation.y = Math.PI / 4;
      rig.domeMat = new T.MeshStandardMaterial({ color: 0x661018, emissive: 0x000000, roughness: .3 });
      add(g, new T.SphereGeometry(.15, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), rig.domeMat, 0, .97, .05);
      rig.glow = glow(g, 0, 1.05, .08, 1.1, 0xffffff); rig.glow.visible = false;
      rig.tex = canvasTex(256, 160, panelDraw(rig));
      var panel = add(g, new T.PlaneGeometry(.76, .475), new T.MeshBasicMaterial({ map: rig.tex }), 0, .5, .44); panel.rotation.x = .055;
      // the contestant
      var av = new T.Group(); av.position.z = -.72; g.add(av); rig.av = av;
      var shirt = toon(HB.PCOL[P.ci % 8]), skin = toon(SKIN[P.ci % 8]), hair = toon(HAIR[P.ci % 8]);
      add(av, cap(.25, .45), shirt, 0, .9, 0, .05);
      var head = new T.Group(); head.position.y = 1.5; av.add(head); rig.head = head;
      add(head, sph(.24, 24, 18), skin, 0, 0, 0, .07);
      var hc = add(head, sph(.255, 24, 14), hair, 0, .07, -.03, .04); hc.scale.set(1, .72, 1);
      var style = P.ci % 4;
      if (style === 1) add(head, sph(.1), hair, 0, .2, -.2, .06);
      if (style === 2) for (var s = -1; s <= 1; s++) { var sp = add(head, new T.ConeGeometry(.07, .2, 8), hair, s * .1, .27, 0); sp.rotation.z = -s * .35; }
      if (style === 3) { var lh = add(head, cap(.2, .25), hair, 0, -.15, -.1, .05); lh.scale.z = .6; }
      var eyes = new T.Group(); head.add(eyes); rig.eyes = eyes;
      [-1, 1].forEach(function (s) { var e = add(eyes, sph(.06), basic(0xffffff), s * .09, .03, .2); e.scale.z = .6; add(eyes, sph(.032), basic(0x151515), s * .09, .025, .235); });
      rig.mouth = add(head, new T.TorusGeometry(.065, .016, 6, 14, Math.PI), basic(0x4a1010), 0, -.06, .22);
      rig.mouth.rotation.z = Math.PI;
      rig.armL = new T.Group(); rig.armR = new T.Group(); rig.armL.position.set(.27, 1.22, 0); rig.armR.position.set(-.27, 1.22, 0); av.add(rig.armL); av.add(rig.armR);
      [rig.armL, rig.armR].forEach(function (a) { add(a, hang(cap(.065, .3), .22), shirt, 0, 0, 0, .06); add(a, sph(.07), skin, 0, -.46, 0); });
      rig.crown = new T.Group(); rig.crown.position.y = .33; head.add(rig.crown); rig.crown.visible = false;
      var gold = new T.MeshBasicMaterial({ color: 0xffc928 });
      add(rig.crown, new T.CylinderGeometry(.14, .12, .09, 14, 1, true), gold).material.side = T.DoubleSide;
      for (var cp = 0; cp < 5; cp++) { var ca = cp / 5 * Math.PI * 2; add(rig.crown, new T.ConeGeometry(.035, .09, 6), gold, Math.sin(ca) * .13, .085, Math.cos(ca) * .13); add(rig.crown, sph(.022, 8, 6), basic(cp % 2 ? 0xff2e88 : 0x4cf0e0), Math.sin(ca) * .135, .01, Math.cos(ca) * .135); }
      g.position.set(0, 6, 4);
      return rig;
    }
    function layout() {
      var n = order.length, s = n > 1 ? Math.min(1.55, 7.8 / (n - 1)) : 0, sc = Math.min(1, s ? s / 1.12 : 1);
      order.forEach(function (id, i) { var r = rigs[id]; r.tx = (i - (n - 1) / 2) * s; r.sc = sc; });
    }

    /* ---------- sizing ---------- */
    var hostX = 5.7;
    function resize() {
      var w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      var d = 11.6, half = d * Math.tan(T.MathUtils.degToRad(19)) * cam.aspect; hostX = Math.min(7, half * .74);
      rex.g.position.set(-hostX, 0, 2.4); rex.g.rotation.y = .42;
      vivi.g.position.set(hostX, 0, 2.4); vivi.g.rotation.y = -.42;
      rexLight.position.set(-hostX * .5, 10, 10); rexLight.target.position.set(-hostX, 1.6, 2.4);
      viviLight.position.set(hostX * .5, 10, 10); viviLight.target.position.set(hostX, 1.6, 2.4);
      rexLight.intensity = viviLight.intensity = .6;
    }
    window.addEventListener('resize', resize); resize();

    /* ---------- show state ---------- */
    var st = null, phase = '', phaseT0 = 0, talking = null, lastBuzzer = null, flashC = new T.Color(), flashA = 0, winners = [], confettiOn = 0;
    var clock = new T.Clock(), now = 0;
    var PH = {
      lobby: [0x1aa6a0, 0xff2e88, .35], intro: [0xff2e88, 0xffd166, 1.2], round: [0x8f5bff, 0xff2e88, 1.1], question: [0x2f55d4, 0x4cf0e0, .3],
      wager: [0xffd166, 0xff2e88, .5], buzz: [0xb3121c, 0xffd166, .45], reveal: [0x16a34a, 0xffd166, .5], scores: [0xd99a1e, 0xff2e88, .6], final: [0xff2e88, 0xffd166, 1.3]
    };
    function flash(c, a) { flashC.set(c); flashA = a || 1; }
    function setMode(r, m) { if (!r) return; r.mode = m; r.mt0 = now; }
    function onPhase(p, prev) {
      if (p === 'intro') { camPos.set(0, 11, 34); camLook.set(0, 5, 0); flash(0xffffff, .8); }
      if (p === 'round') flash(0xff2e88, 1);
      if (p === 'final') { confettiOn = now; flash(0xffd166, 1); }
      if (p !== 'final') winners = [];
    }
    function update(S) {
      st = S;
      if (S.phase !== phase) { onPhase(S.phase, phase); phase = S.phase; phaseT0 = now; }
      var ids = Object.keys(S.players).sort(function (a, b) { return S.players[a].at - S.players[b].at; });
      Object.keys(rigs).forEach(function (id) { if (!S.players[id]) { scene.remove(rigs[id].g); delete rigs[id]; } });
      ids.forEach(function (id) {
        var P = S.players[id], r = rigs[id];
        if (!r) { r = rigs[id] = makeRig(id, P); setMode(r, 'hop'); }
        if (r.name !== P.n) { r.name = P.n; redraw(r.tex); }
        if (r.score !== P.score) {
          var d = P.score - r.score; r.score = P.score; r.from = r.shown; r.countT = now;
          if (phase === 'reveal' || phase === 'buzz') popDelta(r, d);
          if (phase === 'lobby' || phase === 'intro') { r.shown = P.score; r.countT = 0; redraw(r.tex); }
        }
        r.away = !!P.away; r.captain = id === S.captain;
      });
      order = ids; layout();
      if (S.phase === 'question' || S.phase === 'wager') (S.answered || []).forEach(function (id) { var r = rigs[id]; if (r && !r.ans) { r.ans = true; setMode(r, 'hop'); } });
      else Object.keys(rigs).forEach(function (id) { rigs[id].ans = false; });
      var bz = S.phase === 'buzz' ? S.buzzer : null;
      if (bz !== lastBuzzer) { if (bz && rigs[bz]) { setMode(rigs[bz], 'buzz'); flash(0xff2020, 1); } lastBuzzer = bz; }
      if (S.phase !== 'final') Object.keys(rigs).forEach(function (id) { if (rigs[id].mode === 'win') rigs[id].mode = 'idle'; });
      if (S.phase === 'final' && S.winner) { winners = S.winner.slice(); winners.forEach(function (id) { if (rigs[id] && rigs[id].mode !== 'win') setMode(rigs[id], 'win'); }); }
    }
    function react(right, wrong) {
      (right || []).forEach(function (id) { setMode(rigs[id], 'cheer'); });
      (wrong || []).forEach(function (id) { if ((right || []).indexOf(id) < 0) setMode(rigs[id], 'sad'); });
      flash(right && right.length ? 0x22ff77 : 0xff2a2a, .9);
    }
    var fx = document.getElementById('fx'), tmp = new V3();
    function toScreen(obj, y) { tmp.set(0, y, 0); obj.localToWorld(tmp); tmp.project(cam); return { x: (tmp.x * .5 + .5) * window.innerWidth, y: (-tmp.y * .5 + .5) * window.innerHeight }; }
    function popDelta(r, d) {
      if (!fx || !d) return;
      var p = toScreen(r.g, 2.1), el = document.createElement('div');
      el.className = 'delta3'; el.textContent = (d > 0 ? '+' : '') + d; el.style.color = d > 0 ? '#7dffb0' : '#ff8a8a';
      el.style.transform = 'translate(-50%,-50%) translate(' + p.x.toFixed(0) + 'px,' + p.y.toFixed(0) + 'px)';
      fx.appendChild(el); setTimeout(function () { el.remove(); }, 2500);
    }

    /* ---------- confetti ---------- */
    var CONF = 260, conf = new T.InstancedMesh(new T.PlaneGeometry(.14, .08), new T.MeshBasicMaterial({ side: T.DoubleSide }), CONF), cbits = [];
    for (var ci = 0; ci < CONF; ci++) { cbits.push({ p: new V3(), v: new V3(), r: new V3(Math.random() * 6, Math.random() * 6, 0), s: new V3(Math.random() * 4, Math.random() * 4, 0) }); conf.setColorAt(ci, col.set(HB.PCOL[ci % 8])); }
    conf.visible = false; scene.add(conf);
    var qd = new T.Quaternion(), eu = new T.Euler(), one = new V3(1, 1, 1);
    function respawn(b, high) { b.p.set((Math.random() - .5) * 16, high ? 8 + Math.random() * 8 : 12, Math.random() * 7 - 2); b.v.set((Math.random() - .5) * .6, -1.2 - Math.random() * 1.4, (Math.random() - .5) * .6); }
    cbits.forEach(function (b) { respawn(b, true); });

    /* ---------- camera ---------- */
    var camPos = new V3(0, 2.6, 14), camLook = new V3(0, 3.6, 0), wantPos = new V3(), wantLook = new V3();
    function shot(t) {
      var sp = 1.6; wantPos.set(0, 2.6, 14); wantLook.set(0, 3.45, 0);
      if (window.HB_SHOT) { wantPos.fromArray(HB_SHOT.p); wantLook.fromArray(HB_SHOT.l); return 4; } // for close-up checks
      var pt = t - phaseT0;
      switch (phase) {
        case 'lobby': wantPos.x = Math.sin(t * .12) * .6; wantPos.y += Math.sin(t * .17) * .2; sp = .8; break;
        case 'intro': wantPos.x = Math.sin(t * .2) * .8; sp = pt < 4 ? .75 : 1.2; break;
        case 'round': wantPos.set(Math.sin(t * .3) * 2.6, 4.1, 16.5); wantLook.set(0, 4.4, 0); sp = 1.1; break;
        case 'question': case 'wager': wantPos.x = Math.sin(t * .1) * .5; break;
        case 'buzz':
          var r = st && st.buzzer && rigs[st.buzzer];
          if (r) { var x = r.g.position.x; wantPos.set(x * .55, 2.25, 10.8); wantLook.set(x * .8, 3.0, 1); sp = 2.4; }
          else wantPos.x = Math.sin(t * .1) * .5;
          break;
        case 'reveal': wantPos.set(Math.sin(t * .1) * .5, 2.5, 12.9); wantLook.y = 3.5; break;
        case 'scores': wantPos.set(Math.sin(t * .35) * 2.8, 2.4, 12.6); break;
        case 'final': var a = Math.sin(t * .22) * .42; wantPos.set(Math.sin(a) * 13.5, 3.0, 2 + Math.cos(a) * 12); wantLook.set(0, 3.3, 1); sp = 1; break;
      }
      if (talking && (phase === 'lobby' || phase === 'intro' || phase === 'round' || phase === 'scores' || phase === 'final')) { var s = talking === 'rex' ? -1 : 1; wantPos.x += s * .5; wantLook.x += s * .6; wantPos.z -= .5; }
      return sp;
    }

    /* ---------- animation ---------- */
    function lr(o, x, y, z, k) { o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (y - o.rotation.y) * k; o.rotation.z += (z - o.rotation.z) * k; }
    function animHost(h, who, t, dt) {
      var L = lipAt(lips[who], dt), on = lips[who].on, k = Math.min(1, dt * 6), H = h.H, mi = H.face.morphTargetInfluences;
      h.open += (L.o - h.open) * Math.min(1, dt * 24);
      h.round += ((L.r && L.o > .05 ? 1 : 0) - h.round) * Math.min(1, dt * 12);
      var o = h.open, happy = (phase === 'final' || phase === 'lobby' || phase === 'intro') ? .15 : 0;
      h.smile += ((on ? .3 : .8) + happy - h.smile) * Math.min(1, dt * 3);
      var vv = who === 'vivi', wt = (t + 4) % 10.5, wink = vv && !on && wt < .5 ? Math.sin(wt / .5 * Math.PI) : 0;
      if (vv) { h.smile += ((on ? .3 : .42) - h.smile) * Math.min(1, dt * 3); h.smirk += ((on ? .15 : wt < 1.6 ? 1 : .6) - h.smirk) * Math.min(1, dt * 5); }
      mi[0] = Math.min(1, o * .9); mi[1] = h.round * Math.min(1, o * 2.5 + .25) * .9; mi[2] = Math.min(1, h.smile) * (1 - h.round * .6); if (vv) mi[3] = h.smirk * (1 - o);
      H.jaw.rotation.x = mi[0] * H.jawAng;
      // breathing, sway and a little weight shift
      h.body.rotation.z = Math.sin(t * .8 + h.ph) * (who === 'vivi' ? .02 : .012);
      h.body.position.y = Math.sin(t * 1.9 + h.ph) * .004;
      // glance at whoever is talking, otherwise look out at the audience
      var other = who === 'rex' ? 'vivi' : 'rex', want = talking === other ? (who === 'rex' ? .5 : -.5) : Math.sin(t * .6 + h.ph) * .08;
      h.yaw += (want - h.yaw) * Math.min(1, dt * 3);
      var nod = on ? Math.sin(t * 4.1 + h.ph) * .035 * (.4 + o) : Math.sin(t * .9) * .012;
      h.head.rotation.set(nod - o * .03 + (vv && !on ? .06 : 0), h.yaw * .8, Math.sin(t * 1.3 + h.ph) * .035 + (vv && !on ? .09 : 0));
      // eyes lead the head a little; blink every few seconds
      var gaze = h.yaw * .2 + (talking === other ? 0 : Math.sin(t * .37 + h.ph) * .1);
      H.eyes.forEach(function (e) { e.rotation.y = gaze * 1.6; e.rotation.x = vv && !on ? -.1 : -.04; }); // chin down, eyes up through the lashes
      var bt = (t + h.ph * 1.3) % 4.1, blink = bt < .07 ? bt / .07 : bt < .15 ? 1 - (bt - .07) / .08 : 0, lidOpen = vv ? (on ? -.3 : -.17) : -.4 + h.smile * .06;
      H.lids.forEach(function (l, i) { var c = Math.max(blink, i === 1 ? wink : 0); l.rotation.x = lidOpen + (.55 - lidOpen) * c; });
      h.brows.forEach(function (b) { b.position.y = o * .008 + (on ? .003 * Math.sin(t * 3.1) : 0); });
      h.sparkle.opacity = .45 + .55 * Math.abs(Math.sin(t * 6 + h.ph));
      if (who === 'rex') {
        var gl = (t % 6.5) / 6.5; h.glint.visible = !on && gl < .06; if (h.glint.visible) { var gs = Math.sin(gl / .06 * Math.PI) * .2; h.glint.scale.set(gs, gs, 1); }
        lr(h.aR.up, on ? -.6 : -.35, 0, -.1, k); lr(h.aR.el, on ? -1.95 : -1.4, 0, 0, k);
        h.mic.rotation.x = -(h.aR.up.rotation.x + h.aR.el.rotation.x) - (on ? .3 : 0);
        if (on) { lr(h.aL.up, -.45 + .2 * Math.sin(t * 2.1), 0, .35 + .25 * Math.sin(t * 2.7), k); lr(h.aL.el, -.9 - .35 * Math.sin(t * 3.3 + 1), 0, 0, k); }
        else { lr(h.aL.up, 0, 0, .55, k); lr(h.aL.el, 0, 0, -1.5, k); } // hand on hip
      } else {
        lr(h.aL.up, -.25, 0, .1, k); lr(h.aL.el, -1.25, 0, 0, k);
        h.cards.rotation.x = -(h.aL.up.rotation.x + h.aL.el.rotation.x);
        if (on) { lr(h.aR.up, -.35, 0, -.4 - .2 * Math.sin(t * 2.2), k); lr(h.aR.el, -.7 - .4 * Math.sin(t * 2.9), 0, 0, k); }
        else { lr(h.aR.up, 0, 0, -.6, k); lr(h.aR.el, 0, 0, 1.45, k); } // hand on hip
      }
    }
    var colA = new T.Color(), colB = new T.Color(), white = new T.Color(0xffffff), slow = 0, frames = 0, perfT = 0, degraded = false;
    function frame() {
      raf = requestAnimationFrame(frame);
      var dt = Math.min(.1, clock.getDelta()); now += dt; var t = now;
      // keep it smooth on slower TVs
      if (!degraded && t > 3) { frames++; perfT += dt; if (frames === 120) { if (perfT / frames > .042) { degraded = true; renderer.setPixelRatio(Math.max(.6, dpr * .6)); outlines.forEach(function (o) { o.visible = false; }); resize(); } frames = 0; perfT = 0; } }
      var ph = PH[phase] || PH.lobby, energetic = ph[2];
      // colours
      colA.set(ph[0]); colB.set(ph[1]);
      if (phase === 'final') { colA.setHSL((t * .15) % 1, .9, .55); colB.setHSL((t * .15 + .5) % 1, .9, .6); }
      flashA = Math.max(0, flashA - dt * 1.4);
      var wallC = colA.clone().multiplyScalar(.75 + .25 * Math.sin(t * (1 + energetic * 3)));
      if (phase === 'buzz' && st && st.buzzer) wallC.lerp(new T.Color(0xff2020), .5 + .5 * Math.sin(t * 12));
      if (flashA > 0) wallC.lerp(flashC, flashA);
      wallMat.color.copy(wallC);
      ledTex.offset.x = (ledTex.offset.x + dt * (.01 + energetic * .03)) % 1;
      pillars.forEach(function (p, i) { p.material.color.copy(i % 2 ? colA : colB).lerp(white, .3 + .3 * Math.sin(t * (2 + energetic * 5) + i)).lerp(flashC, flashA * .8); });
      ringMat.color.copy(colB).lerp(white, .2 + .2 * Math.sin(t * 3)); ring2Mat.color.copy(colA);
      rimL.color.copy(colA); rimR.color.copy(colB);
      var chase = Math.floor(t * (4 + energetic * 6));
      var bca = bulbGeo.attributes.color;
      for (var k = 0; k < bulbPos.length; k++) { var lit = (k + chase) % 3 === 0; bulbs.setColorAt(k, col.set(lit ? 0xffffff : 0x8a5a10)); bca.setXYZ(k, lit ? 1 : .25, lit ? .85 : .15, lit ? .5 : .02); }
      bulbs.instanceColor.needsUpdate = true; bca.needsUpdate = true;
      haze[0].material.color.copy(colA); haze[1].material.color.copy(colB);
      // beams
      var targets = [];
      if (phase === 'buzz' && st && st.buzzer && rigs[st.buzzer]) targets = [rigs[st.buzzer]];
      else if (phase === 'final' && winners.length) targets = winners.map(function (id) { return rigs[id]; }).filter(Boolean);
      else if (phase === 'reveal') targets = order.map(function (id) { return rigs[id]; }).filter(function (r) { return r.mode === 'cheer'; });
      beams.forEach(function (b, i) {
        var sp = .25 + energetic * .6;
        if (targets.length) { var r = targets[i % targets.length]; b.want.set(r.g.position.x + Math.sin(t * 2 + i) * .25, 0, r.g.position.z - .3); }
        else b.want.set(Math.sin(t * sp + i * 1.3) * 7, 0, 3 + Math.cos(t * sp * .8 + i) * 3);
        b.aim.lerp(b.want, 1 - Math.exp(-dt * (targets.length ? 5 : 2.5)));
        tmp.copy(b.aim).sub(b.mesh.position).normalize(); b.mesh.quaternion.setFromUnitVectors(DOWN, tmp);
        b.spot.position.set(b.aim.x, .02, b.aim.z);
        var c = i % 2 ? colA : colB; b.mesh.material.color.copy(c).lerp(white, .25); b.spot.material.color.copy(c);
        b.mesh.material.opacity = .11 + energetic * .05 + flashA * .1; b.flare.material.color.copy(c);
      });
      // focus light on the buzzer or the winner
      var fr = targets.length === 1 ? targets[0] : null;
      focusLight.intensity += ((fr ? 1.4 : 0) - focusLight.intensity) * .1;
      if (fr) { focusLight.position.set(fr.g.position.x, 11, 8); focusLight.target.position.copy(fr.g.position); }
      // hosts
      animHost(rex, 'rex', t, dt); animHost(vivi, 'vivi', t, dt);
      // contestants
      order.forEach(function (id) {
        var r = rigs[id]; if (!r) return;
        r.drop = Math.min(1, r.drop + dt * 1.6);
        var e = r.drop, bounce = e < 1 ? (1 - Math.pow(1 - e, 3)) : 1;
        r.g.position.x += (r.tx - r.g.position.x) * (1 - Math.exp(-dt * 4));
        r.g.position.y = (1 - bounce) * 6 + (e < 1 ? Math.abs(Math.sin(e * Math.PI * 3)) * (1 - e) * .4 : 0);
        r.g.position.z = 4.1 + Math.abs(r.g.position.x) * .06;
        r.g.rotation.y = -r.g.position.x * .035;
        r.g.scale.setScalar(r.sc || 1);
        var mt = t - r.mt0, m = r.mode, jump = 0, arms = 0, lean = 0, slump = 0;
        if (m === 'cheer' || m === 'win') { jump = Math.abs(Math.sin(mt * 7.5)) * .2; arms = 1; if (m === 'cheer' && mt > 2.6) r.mode = 'idle'; }
        else if (m === 'hop') { jump = mt < .4 ? Math.sin(mt / .4 * Math.PI) * .14 : 0; if (mt > .5) r.mode = 'idle'; }
        else if (m === 'sad') { slump = Math.min(1, mt * 3); if (mt > 2.8) r.mode = 'idle'; }
        else if (m === 'buzz') { lean = Math.min(1, mt * 5); if (!(phase === 'buzz' && st && st.buzzer === r.id)) r.mode = 'idle'; }
        if (r.away) slump = Math.max(slump, .7);
        r.av.position.y = jump + Math.sin(t * 2 + r.ph) * .012;
        r.av.rotation.x = lean * .22 + slump * .12;
        r.head.rotation.x = slump * .35 - lean * .15; r.head.rotation.z = Math.sin(t * .9 + r.ph) * .06;
        r.armL.rotation.z += ((arms ? 2.6 + Math.sin(t * 9) * .2 : (lean ? .9 : .2)) - r.armL.rotation.z) * .2;
        r.armR.rotation.z += ((arms ? -2.6 - Math.sin(t * 9) * .2 : (lean ? -.9 : -.2)) - r.armR.rotation.z) * .2;
        r.armL.rotation.x = r.armR.rotation.x = lean ? -.8 : 0;
        r.mouth.rotation.z = slump > .3 ? 0 : Math.PI; r.mouth.position.y = slump > .3 ? -.11 : -.06;
        r.eyes.scale.y = r.away || ((t + r.ph) % r.blink < .12) ? .12 : 1;
        r.crown.visible = r.captain && (phase === 'lobby' || phase === 'final') && winners.indexOf(r.id) < 0;
        if (winners.indexOf(r.id) >= 0) { r.crown.visible = true; r.crown.rotation.y = t * 2; }
        // podium buzzer light
        var dm = r.domeMat;
        if (phase === 'buzz' && st && st.buzzer === r.id) dm.emissive.setRGB(1, Math.sin(t * 20) > 0 ? .25 : 0, 0);
        else if (r.ans) dm.emissive.set(0xffffff).multiplyScalar(.75);
        else if (m === 'cheer' || m === 'win') dm.emissive.set(0x22ff77);
        else dm.emissive.setRGB(0, 0, 0);
        var lit2 = dm.emissive.r + dm.emissive.g + dm.emissive.b > .1; r.glow.visible = lit2; if (lit2) r.glow.material.color.copy(dm.emissive);
        // count the score up on the panel
        if (r.countT) { var f = Math.min(1, (t - r.countT) / .9), v = Math.round(r.from + (r.score - r.from) * f); if (v !== r.shown) { r.shown = v; redraw(r.tex); } if (f >= 1) r.countT = 0; }
      });
      // confetti
      if (confettiOn && t - confettiOn < 9) {
        conf.visible = true;
        cbits.forEach(function (b, i) {
          b.p.addScaledVector(b.v, dt); b.r.addScaledVector(b.s, dt);
          if (b.p.y < 0) { if (t - confettiOn < 6) respawn(b); else b.p.y = -5; }
          eu.set(b.r.x, b.r.y, 0); qd.setFromEuler(eu); m4.compose(b.p, qd, one); conf.setMatrixAt(i, m4);
        });
        conf.instanceMatrix.needsUpdate = true;
      } else if (conf.visible) { conf.visible = false; cbits.forEach(function (b) { respawn(b, true); }); confettiOn = 0; }
      // camera
      var csp = shot(t);
      var kk = 1 - Math.exp(-dt * csp);
      camPos.lerp(wantPos, kk); camLook.lerp(wantLook, kk);
      cam.position.copy(camPos); cam.lookAt(camLook);
      renderer.render(scene, cam);
      placeBubble('bubble', rex.anchor); placeBubble('bubble2', vivi.anchor);
    }
    var stageEl = document.getElementById('stage');
    function placeBubble(id, anchor) {
      var el = document.getElementById(id); if (!el || !el.textContent) return;
      var W = window.innerWidth, H = window.innerHeight, rc = stageEl.getBoundingClientRect(), lo = 10, hi = W - 10;
      // keep each host's bubble beside the question card, never on top of it
      if (id === 'bubble') hi = Math.max(W * .16, rc.left - 10); else lo = Math.min(W * .84, rc.right + 10);
      var mw = Math.max(W * .14, hi - lo); if (el._mw !== mw) { el.style.maxWidth = mw.toFixed(0) + 'px'; el._mw = mw; }
      anchor.getWorldPosition(tmp); tmp.project(cam);
      var x = (tmp.x * .5 + .5) * W, y = (-tmp.y * .5 + .5) * H, w = el.offsetWidth, h = el.offsetHeight;
      var l = Math.max(lo, Math.min(hi - w, x - w / 2)), tp = Math.max(H * .09, y - h - 14);
      el.style.transform = 'translate(' + l.toFixed(0) + 'px,' + tp.toFixed(0) + 'px)';
    }
    var raf = requestAnimationFrame(frame);
    // redraw text once the fonts have arrived
    if (document.fonts && document.fonts.load) {
      Promise.all([document.fonts.load('40px Bungee'), document.fonts.load('900 40px Nunito')]).then(function () { redraw(signTex); redraw(cardTexRef); Object.keys(rigs).forEach(function (id) { redraw(rigs[id].tex); }); }).catch(function () {});
    }
    return {
      update: update,
      react: react,
      talk: function (who) { if (!who) hush(); else talking = who; },
      speak: speak, boundary: boundary, hush: hush,
      caption: function () {},
      destroy: function () { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); renderer.dispose(); }
    };
  };
})();
