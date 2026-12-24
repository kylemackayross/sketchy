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

    /* ---------- Rex Royale ---------- */
    function lathe(pts, seg) { return new T.LatheGeometry(pts.map(function (p) { return new T.Vector2(p[0], p[1]); }), seg || 36); }
    function radiusAt(pts, y) { for (var i = 1; i < pts.length; i++) if (y <= pts[i][1]) { var a = pts[i - 1], b = pts[i], f = (y - a[1]) / ((b[1] - a[1]) || 1); return a[0] + (b[0] - a[0]) * f; } return pts[pts.length - 1][0]; }
    function glitter(parent, pts, n, y0, y1, zs, color, size) {
      var arr = [];
      for (var k = 0; k < n; k++) { var y = y0 + Math.random() * (y1 - y0), r = radiusAt(pts, y) + .006, a = Math.random() * Math.PI * 2; arr.push(Math.sin(a) * r, y, Math.cos(a) * r * zs); }
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(arr, 3));
      var m = new T.PointsMaterial({ color: color, size: size || .04, transparent: true, opacity: .9, blending: T.AdditiveBlending, depthWrite: false });
      parent.add(new T.Points(geo, m)); return m;
    }
    function tube(parent, pts, r, mat) { var c = new T.CatmullRomCurve3(pts.map(function (p) { return new V3(p[0], p[1], p[2]); })); return add(parent, new T.TubeGeometry(c, 24, r, 8, false), mat); }
    function limb(parent, x, y, z, r1, l1, r2, l2, m1, m2) {
      var up = new T.Group(); up.position.set(x, y, z); parent.add(up);
      add(up, hang(cap(r1, l1), l1 / 2 + r1 * .6), m1, 0, 0, 0, .06);
      var el = new T.Group(); el.position.y = -(l1 + r1 * 1.2); up.add(el);
      add(el, hang(cap(r2, l2), l2 / 2 + r2 * .6), m2, 0, 0, 0, .06);
      return { up: up, el: el, hand: -(l2 + r2 * 1.6) };
    }
    function makeRex() {
      var g = new T.Group(), skin = toon(0xefb88f), skin2 = toon(0xe09c72), jacket = new T.MeshStandardMaterial({ color: 0xff3d96, roughness: .35, metalness: .3, emissive: 0x7a0d42, emissiveIntensity: .6 }), lapel = new T.MeshStandardMaterial({ color: 0x1a1020, roughness: .2, metalness: .5 }), pants = toon(0x2a2233);
      var hairM = new T.MeshStandardMaterial({ color: 0x4a2414, roughness: .32, metalness: .12 }), glove = toon(0xffffff), shoe = new T.MeshStandardMaterial({ color: 0x111111, roughness: .2, metalness: .35 }), gold = toon(0xffd166, 0x3a2600);
      blob(g, .85);
      var body = new T.Group(); g.add(body);
      [-1, 1].forEach(function (s) {
        add(body, cyl(.14, .11, .95, 14), pants, s * .17, .55, 0, .04); add(body, box(.025, .9, .03), lapel, s * .3, .55, 0);
        var sh = add(body, sph(.13, 16, 12), shoe, s * .17, .08, .09, .06); sh.scale.set(1, .6, 1.7);
      });
      var tp = [[0, .92], [.34, .93], [.4, 1.05], [.37, 1.3], [.42, 1.58], [.52, 1.84], [.5, 1.98], [.3, 2.06], [0, 2.08]];
      var tg = lathe(tp); tg.translate(0, -1.5, 0);
      var torso = add(body, tg, jacket, 0, 1.5, 0, .03); torso.scale.z = .78;
      var sparkle = glitter(body, tp, 240, .95, 2.0, .78, 0xffe9a0, .035);
      var shirt = new T.Shape(); shirt.moveTo(-.16, 0); shirt.lineTo(.16, 0); shirt.lineTo(0, -.44); shirt.closePath();
      add(body, new T.ShapeGeometry(shirt), basic(0xffffff), 0, 2.03, .3).rotation.x = -.12;
      [-1, 1].forEach(function (s) {
        var lp = new T.Shape(); lp.moveTo(s * .14, 0); lp.lineTo(s * .3, -.04); lp.lineTo(s * .02, -.46); lp.lineTo(s * .02, -.42); lp.closePath();
        add(body, new T.ShapeGeometry(lp), lapel, 0, 2.03, .306).rotation.x = -.12;
        var t = add(body, new T.ConeGeometry(.085, .18, 4), gold, s * .09, 2.0, .335); t.rotation.z = -s * Math.PI / 2;
        add(body, sph(.15, 16, 12), jacket, s * .5, 1.87, 0, .06);
      });
      add(body, sph(.045), toon(0xf4a300), 0, 2.0, .345);
      add(body, sph(.03), gold, 0, 1.5, .33); add(body, sph(.03), gold, 0, 1.36, .31);
      var pk = new T.Shape(); pk.moveTo(-.07, 0); pk.lineTo(.07, 0); pk.lineTo(.03, .07); pk.lineTo(0, .03); pk.lineTo(-.03, .08); pk.closePath();
      add(body, new T.ShapeGeometry(pk), basic(0xffd166), .24, 1.72, .345).rotation.y = .5;
      add(body, cyl(.13, .14, .2, 14), skin, 0, 2.12, 0);
      // head
      var head = new T.Group(); head.position.set(0, 2.56, 0); body.add(head);
      add(head, sph(.4, 32, 24), skin, 0, 0, 0, .05).scale.set(.95, 1, .95);
      var jaw = add(head, sph(.33, 28, 20), skin, 0, -.17, .06, .05); jaw.scale.set(1.05, .75, .95);
      [-1, 1].forEach(function (s) { add(head, sph(.09), skin, s * .38, 0, 0).scale.set(.6, 1, .8); });
      add(head, sph(.085), skin2, 0, -.05, .39).scale.set(1, 1.1, 1.25);
      var eyes = new T.Group(); eyes.position.y = .08; head.add(eyes);
      var brows = [];
      [-1, 1].forEach(function (s) {
        add(eyes, sph(.12), basic(0xffffff), s * .15, 0, .31, .08).scale.set(.85, 1.05, .5);
        add(eyes, sph(.062), basic(0x151515), s * .14, -.01, .365); add(eyes, sph(.022), basic(0xffffff), s * .14 + .025, .02, .405);
        var br = add(head, box(.2, .07, .07), hairM, s * .15, .26, .34, .06); br.rotation.z = s * -.2; br.userData.y = .26; brows.push(br);
        tube(head, [[0, -.17, .43], [s * .1, -.2, .43], [s * .2, -.17, .39], [s * .26, -.09, .33], [s * .22, -.05, .31]], .04, hairM);
      });
      var mouth = new T.Group(); mouth.position.set(0, -.28, .36); head.add(mouth);
      add(mouth, sph(.14), basic(0x4d1212)).scale.set(1, .55, .35);
      add(mouth, box(.2, .05, .03), basic(0xffffff), 0, .045, .025);
      add(mouth, sph(.07), basic(0xff6b7a), 0, -.04, .02).scale.set(1.3, .5, .4);
      var grin = add(head, new T.TorusGeometry(.13, .02, 6, 18, Math.PI), basic(0x4d1212), 0, -.24, .37); grin.rotation.z = Math.PI;
      // the quiff
      add(head, sph(.42, 28, 18), hairM, 0, .1, -.05, .03).scale.set(1.02, .82, 1.04);
      var q1 = add(head, sph(.25), hairM, .05, .38, .17, .04); q1.scale.set(1.35, .7, 1.1); q1.rotation.z = -.3;
      var q2 = add(head, sph(.17), hairM, .2, .47, .3, .05); q2.scale.set(1.2, .7, 1); q2.rotation.z = -.4;
      var q3 = add(head, sph(.2), hairM, -.05, .5, .08, .04); q3.scale.set(1.4, .6, 1.2);
      var curl = add(head, new T.TorusGeometry(.1, .045, 8, 18, Math.PI * 1.5), hairM, .3, .5, .38); curl.rotation.set(.2, .5, -.6);
      [-1, 1].forEach(function (s) { add(head, box(.06, .18, .1), hairM, s * .37, -.02, .1); });
      // arms: the right hand holds the mic
      var aL = limb(body, .56, 1.88, 0, .11, .3, .1, .28, jacket, jacket), aR = limb(body, -.56, 1.88, 0, .11, .3, .1, .28, jacket, jacket);
      [aL, aR].forEach(function (a) { add(a.el, cyl(.11, .11, .08, 14), basic(0xffffff), 0, a.hand + .1, 0); add(a.el, sph(.12), glove, 0, a.hand, 0, .06).scale.set(1, 1.1, .8); add(a.el, sph(.05), glove, .08, a.hand + .05, .06); });
      var mic = new T.Group(); mic.position.set(0, aR.hand, .07); aR.el.add(mic);
      add(mic, cyl(.035, .028, .36, 12), toon(0x222222), 0, .14, 0); add(mic, sph(.08), new T.MeshStandardMaterial({ color: 0xc9d1d0, roughness: .25, metalness: .8 }), 0, .34, 0, .06);
      add(mic, box(.12, .09, .12), jacket, 0, .2, 0);
      var glint = glow(head, .1, -.22, .48, .35, 0xffffff); glint.visible = false;
      var anchor = new T.Object3D(); anchor.position.set(0, 3.25, 0); g.add(anchor);
      return { g: g, glint: glint, body: body, head: head, eyes: eyes, mouth: mouth, grin: grin, jaw: jaw, brows: brows, aL: aL, aR: aR, mic: mic, anchor: anchor, sparkle: sparkle, ph: 0, yaw: 0, open: 0 };
    }

    /* ---------- Vivi Velvet ---------- */
    function makeVivi() {
      var g = new T.Group(), skin = toon(0xf5c9a6), skin2 = toon(0xe9b08e), gown = new T.MeshStandardMaterial({ color: 0x2246d6, roughness: .3, metalness: .42, emissive: 0x0b1a6e, emissiveIntensity: .45 }), glove = toon(0xffffff), gold = toon(0xffd166, 0x3a2600);
      var hairM = new T.MeshStandardMaterial({ color: 0xf8c84e, roughness: .34, metalness: .05, emissive: 0x6a4500, emissiveIntensity: .55 }), hairHi = new T.MeshStandardMaterial({ color: 0xffe08a, roughness: .3, metalness: .05 });
      blob(g, .85);
      var body = new T.Group(); g.add(body);
      var dp = [[0, 0], [.8, 0], [.72, .1], [.5, .36], [.34, .7], [.32, .9], [.36, 1.1], [.33, 1.26], [.235, 1.42], [.26, 1.58], [.3, 1.72], [.285, 1.86], [0, 1.9]];
      var dg = lathe(dp); dg.translate(0, -.95, 0);
      add(body, dg, gown, 0, .95, 0, .025).scale.z = .85;
      var belt = add(body, new T.TorusGeometry(.24, .026, 8, 28), gold, 0, 1.42, 0); belt.rotation.x = Math.PI / 2; belt.scale.y = .85;
      var brooch = add(body, new T.OctahedronGeometry(.05), basic(0xffffff), .1, 1.43, .2); brooch.scale.set(1, 1.3, .6);
      var sparkle = glitter(body, dp, 380, .02, 1.85, .85, 0xffffff, .04);
      add(body, sph(.3, 24, 16), skin, 0, 1.92, 0).scale.set(1.1, .42, .7);
      add(body, cyl(.085, .1, .26, 12), skin, 0, 2.08, 0);
      for (var pq = 0; pq < 13; pq++) { var pa = Math.PI * (.1 + pq * .0625); add(body, sph(.02, 8, 6), basic(0xfff8ee), Math.cos(pa) * .13, 2.02 - Math.sin(pa) * .09, .09 + Math.sin(pa) * .03); }
      // long hair behind the shoulders
      var back = add(body, hang(cap(.3, .7), .3), hairM, 0, 2.38, -.2, .03); back.scale.set(1.2, 1, .55);
      var head = new T.Group(); head.position.set(0, 2.43, 0); body.add(head);
      add(head, sph(.36, 32, 24), skin, 0, 0, 0, .05).scale.set(.92, 1, .95);
      var jaw = add(head, sph(.27, 28, 20), skin, 0, -.13, .05, .05); jaw.scale.set(1, .75, .95);
      add(head, sph(.05), skin2, 0, -.05, .35).scale.set(.9, 1, 1.2);
      var eyes = new T.Group(); eyes.position.y = .04; head.add(eyes);
      var brows = [];
      [-1, 1].forEach(function (s) {
        add(eyes, sph(.115, 20, 12), basic(0xc77dff), s * .13, .055, .27).scale.set(.95, .62, .5);
        add(eyes, sph(.105), basic(0xffffff), s * .13, 0, .29, .07).scale.set(.95, .88, .5);
        var wing = add(eyes, box(.2, .018, .02), basic(0x111111), s * .15, .075, .315); wing.rotation.z = s * -.28;
        add(eyes, sph(.065), basic(0x2f7fe0), s * .125, -.01, .335); add(eyes, sph(.034), basic(0x0d0d0d), s * .125, -.01, .36); add(eyes, sph(.017), basic(0xffffff), s * .125 + .022, .02, .385);
        for (var l = 0; l < 5; l++) { var la = add(eyes, box(.016, .09, .012), basic(0x111111), s * (.15 + l * .03), .1 - l * .022, .3); la.rotation.z = s * (-.25 - l * .32); }
        var br = tube(head, [[s * .06, .17, .33], [s * .13, .21, .33], [s * .21, .18, .29]], .017, toon(0xb07a2a)); br.userData.y = 0; brows.push(br);
        var bl = add(head, sph(.07), new T.MeshBasicMaterial({ color: 0xff9ab0, transparent: true, opacity: .7 }), s * .2, -.11, .29); bl.scale.set(1, .55, .25);
        add(head, sph(.022), basic(0xffffff), s * .32, -.2, .02); var dia = add(head, new T.OctahedronGeometry(.045), basic(0xe8f6ff), s * .32, -.27, .02); dia.scale.y = 1.4;
      });
      var mouth = new T.Group(); mouth.position.set(0, -.2, .31); head.add(mouth);
      var inner = add(mouth, sph(.075), basic(0x4a0f14), 0, -.01, -.005); inner.scale.set(1, .5, .3);
      add(mouth, box(.1, .025, .02), basic(0xffffff), 0, .018, .012);
      var lipM = new T.MeshStandardMaterial({ color: 0xd0104c, roughness: .15, metalness: .1, emissive: 0x3a0010 });
      var upLip = add(mouth, sph(.07), lipM, 0, .022, .01); upLip.scale.set(1.25, .36, .5);
      var loLip = add(mouth, sph(.075), lipM, 0, -.025, .012); loLip.scale.set(1.15, .48, .5);
      add(head, sph(.012), basic(0x3a1f1f), -.15, -.17, .3);
      // voluminous golden waves
      add(head, sph(.43, 28, 20), hairM, 0, .08, -.1, .03).scale.set(1.12, 1.08, 1);
      [-1, 1].forEach(function (s) {
        for (var w = 0; w < 5; w++) { var r = .15 - w * .012; add(head, sph(r, 18, 14), hairM, s * (.33 + (w % 2) * .05 + w * .01), -.05 - w * .17, .02 - w * .025, .05); }
      });
      var fr = add(head, sph(.32), hairM, -.08, .22, .13, .04); fr.scale.set(1.2, .48, .85); fr.rotation.z = .4;
      var swoop = add(head, new T.TorusGeometry(.2, .085, 12, 28, Math.PI * 1.1), hairM, -.12, .16, .2, .05); swoop.rotation.set(-.25, .15, .55);
      for (var cw = 0; cw < 6; cw++) add(head, sph(.13 - cw * .008, 18, 14), hairM, -.36 + (cw % 2) * .06, -.2 - cw * .15, .12 + cw * .025, .05);
      var fr2 = add(head, sph(.2), hairM, .19, .2, .18, .05); fr2.scale.set(1.2, .45, .7); fr2.rotation.z = -.5;
      var hl = add(head, new T.TorusGeometry(.22, .025, 8, 24, Math.PI * .7), hairHi, -.05, .18, .22); hl.rotation.set(-.3, 0, .9);
      var star = add(head, new T.OctahedronGeometry(.065), basic(0xffffff), .28, .27, .2); star.rotation.z = .5;
      // arms in long white gloves; the left hand holds the scorecards
      var aL = limb(body, .37, 1.93, 0, .07, .28, .068, .26, skin, glove), aR = limb(body, -.37, 1.93, 0, .07, .28, .068, .26, skin, glove);
      [aL, aR].forEach(function (a) { add(a.el, sph(.075), glove, 0, a.hand + .02, 0, .06).scale.set(1, 1.15, .8); });
      var brace = add(aR.el, new T.TorusGeometry(.075, .015, 6, 18), basic(0xe8f6ff), 0, aR.hand + .12, 0); brace.rotation.x = Math.PI / 2;
      var cardTex = canvasTex(128, 176, function (c, w, h) { c.fillStyle = '#ffd166'; rrect(c, 0, 0, w, h, 14); c.fill(); c.fillStyle = '#fffaf0'; rrect(c, 8, 8, w - 16, h - 16, 10); c.fill(); c.fillStyle = '#ff2e88'; c.font = '64px ' + DISP; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('10', w / 2, h / 2 + 4); });
      var cm = new T.MeshBasicMaterial({ map: cardTex }), cg = toon(0xffd166);
      var cards = new T.Group(); cards.position.set(0, aL.hand - .02, .08); aL.el.add(cards);
      add(cards, box(.19, .26, .015), [cg, cg, cg, cg, cm, cm], 0, .12, 0);
      var anchor = new T.Object3D(); anchor.position.set(0, 3.05, 0); g.add(anchor);
      return { g: g, body: body, head: head, eyes: eyes, mouth: mouth, inner: inner, upLip: upLip, loLip: loLip, jaw: jaw, brows: brows, aL: aL, aR: aR, cards: cards, anchor: anchor, sparkle: sparkle, ph: 1.7, cardTex: cardTex, yaw: 0, open: 0 };
    }
    var rex = makeRex(), vivi = makeVivi(), cardTexRef = vivi.cardTex;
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
      rexLight.intensity = viviLight.intensity = .45;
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
      if (talking && (phase === 'lobby' || phase === 'intro' || phase === 'round' || phase === 'scores' || phase === 'final')) { var s = talking === 'rex' ? -1 : 1; wantPos.x += s * .7; wantLook.x += s * 1.1; wantPos.z -= .6; }
      return sp;
    }

    /* ---------- animation ---------- */
    function lr(o, x, y, z, k) { o.rotation.x += (x - o.rotation.x) * k; o.rotation.y += (y - o.rotation.y) * k; o.rotation.z += (z - o.rotation.z) * k; }
    function animHost(h, who, t, dt) {
      var L = lipAt(lips[who], dt), on = lips[who].on, k = Math.min(1, dt * 6);
      h.open += (L.o - h.open) * Math.min(1, dt * 30);
      var o = h.open, round = L.r;
      h.body.rotation.z = Math.sin(t * .8 + h.ph) * (who === 'vivi' ? .025 : .015);
      h.body.position.y = Math.sin(t * 1.9 + h.ph) * .006;
      // glance at whoever is talking, otherwise look out at the audience
      var other = who === 'rex' ? 'vivi' : 'rex', want = talking === other ? (who === 'rex' ? .55 : -.55) : Math.sin(t * .6 + h.ph) * .08;
      h.yaw += (want - h.yaw) * Math.min(1, dt * 3);
      h.head.rotation.set(on ? Math.sin(t * 4.3 + h.ph) * .03 - o * .03 : Math.sin(t * .9) * .015, h.yaw, Math.sin(t * 1.3 + h.ph) * .03);
      h.eyes.scale.y = (t + h.ph) % 4.3 < .12 ? .1 : 1;
      h.brows.forEach(function (b) { b.position.y = (b.userData.y || 0) + o * .025 + (on ? .008 : 0); });
      h.sparkle.opacity = .45 + .55 * Math.abs(Math.sin(t * 6 + h.ph));
      if (who === 'rex') {
        h.mouth.scale.set(round ? .72 : 1, .12 + o * .9, 1);
        h.grin.visible = o < .12;
        var gl = (t % 6.5) / 6.5; h.glint.visible = !on && gl < .06; if (h.glint.visible) { var gs = Math.sin(gl / .06 * Math.PI) * .45; h.glint.scale.set(gs, gs, 1); }
        h.jaw.position.y = -.17 - o * .025;
        lr(h.aR.up, on ? -.5 : -.35, 0, -.12, k); h.aR.el.rotation.x += ((on ? -1.75 : -1.35) - h.aR.el.rotation.x) * k;
        h.mic.rotation.x = -(h.aR.up.rotation.x + h.aR.el.rotation.x) - (on ? .35 : 0);
        if (on) { lr(h.aL.up, -.45 + .2 * Math.sin(t * 2.1), 0, .35 + .25 * Math.sin(t * 2.7), k); lr(h.aL.el, -.9 - .35 * Math.sin(t * 3.3 + 1), 0, 0, k); }
        else { lr(h.aL.up, 0, 0, .75, k); lr(h.aL.el, 0, 0, -1.45, k); } // hand on hip
      } else {
        h.mouth.scale.x = round ? .78 : 1;
        h.inner.scale.y = .2 + o * .75; h.loLip.position.y = -.025 - o * .045; h.upLip.position.y = .022 + o * .008;
        h.jaw.position.y = -.13 - o * .02;
        lr(h.aL.up, -.25, 0, .1, k); h.aL.el.rotation.x += (-1.25 - h.aL.el.rotation.x) * k;
        h.cards.rotation.x = -(h.aL.up.rotation.x + h.aL.el.rotation.x);
        if (on) { lr(h.aR.up, -.35, 0, -.45 - .25 * Math.sin(t * 2.2), k); lr(h.aR.el, -.7 - .4 * Math.sin(t * 2.9), 0, 0, k); }
        else { lr(h.aR.up, 0, 0, -.7, k); lr(h.aR.el, 0, 0, 1.48, k); } // hand on hip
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
