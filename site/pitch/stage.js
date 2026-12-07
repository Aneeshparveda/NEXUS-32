/* NEXUS-32 pitch: the 3D stage (three.js r149, global THREE).
   Three authored moves only: the hero turntable (§1), the scale pull-back (§3) and the lid lift +
   top-down dive onto the real Vivado die (§4). Renders only while something moves; with WebGL
   missing, the page shows its flat versions instead (html.no-gl). */
(function () {
  'use strict';
  const NX = (window.NX = window.NX || {});
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = (NX.stage = { ok: false });
  const CYC = NX.cyc; // set inline in index.html, before every script

  function webglOK() {
    try { const c = document.createElement('canvas'); return !!(window.THREE && (c.getContext('webgl2') || c.getContext('webgl'))); }
    catch (e) { return false; }
  }
  if (!webglOK() || /[?&]flat\b/.test(location.search)) { document.documentElement.classList.add('no-gl'); return; }

  const canvas = document.getElementById('gl');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
  catch (e) { document.documentElement.classList.add('no-gl'); return; }
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 400);
  scene.add(new THREE.HemisphereLight(0xe6eeff, 0x0d1114, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 0.85); key.position.set(6, 12, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(0x9cc4ff, 0.3); rim.position.set(-8, 4, -6); scene.add(rim);
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6, metalness: 0.1 }, o));

  /* ---------------- the chip ---------------- */
  const chip = new THREE.Group(); scene.add(chip);
  const SUB = 6.2;
  const subMat = mat(0x0d2328, { roughness: 0.9, transparent: true }); const subMesh = new THREE.Mesh(new THREE.BoxGeometry(SUB, 0.32, SUB), subMat); chip.add(subMesh);
  const gold = mat(0xc8925a, { metalness: 0.65, roughness: 0.35 });
  const padGeoA = new THREE.BoxGeometry(0.06, 0.02, 0.42), padGeoB = new THREE.BoxGeometry(0.42, 0.02, 0.06);
  const pads = new THREE.InstancedMesh(padGeoA, gold, 52), padsB = new THREE.InstancedMesh(padGeoB, gold, 52);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 26; i++) {
    const t = -SUB / 2 + 0.4 + i * ((SUB - 0.8) / 25);
    pads.setMatrixAt(i * 2, m4.makeTranslation(t, 0.17, -SUB / 2 + 0.28)); pads.setMatrixAt(i * 2 + 1, m4.makeTranslation(t, 0.17, SUB / 2 - 0.28));
    padsB.setMatrixAt(i * 2, m4.makeTranslation(-SUB / 2 + 0.28, 0.17, t)); padsB.setMatrixAt(i * 2 + 1, m4.makeTranslation(SUB / 2 - 0.28, 0.17, t));
  }
  chip.add(pads, padsB);
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 10, 8), mat(0xc9ced1, { metalness: 0.8, roughness: 0.3 }), 225);
  let bi = 0; for (let x = 0; x < 15; x++) for (let z = 0; z < 15; z++) balls.setMatrixAt(bi++, m4.makeTranslation(-2.8 + x * 0.4, -0.22, -2.8 + z * 0.4));
  chip.add(balls);

  // die: true aspect of the Vivado placement image (portrait), lying flat
  const IMG = window.NX_IMG || {};
  const DIE_D = 3.2, DIE_W = DIE_D * ((IMG.dieW || 374) / (IMG.dieH || 599));
  const dieTop = mat(0x1c2428, { roughness: 0.4 });
  const dieSide = mat(0x2a3236);
  const die = new THREE.Mesh(new THREE.BoxGeometry(DIE_W, 0.1, DIE_D), [dieSide, dieSide, dieTop, dieSide, dieSide, dieSide]);
  die.position.y = 0.21; chip.add(die);
  if (IMG.die) {
    const img = new Image();
    img.onload = () => {
      const tex = new THREE.Texture(img); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4; tex.needsUpdate = true;
      dieTop.map = tex; dieTop.color.set(0xffffff); dieTop.emissive = new THREE.Color(0xffffff); dieTop.emissiveMap = tex; dieTop.emissiveIntensity = 0.6; dieTop.needsUpdate = true;
      stage.kick();
    };
    img.src = IMG.die; // data URI: no file:// texture taint
  }
  // a point on the die from texture coordinates (u right, v down) -> local position
  stage.diePoint = (u, v) => new THREE.Vector3((u - 0.5) * DIE_W, 0.27, (v - 0.5) * DIE_D);
  const marks = new THREE.Group(); chip.add(marks);
  stage.dieMark = function (u, v) { const o = new THREE.Object3D(); o.position.copy(stage.diePoint(u, v)); marks.add(o); return o; };

  // lid with its markings
  const lidMat = mat(0xb4bdc2, { metalness: 0.8, roughness: 0.28, transparent: true });
  const lid = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.18, 4.6), lidMat); lid.position.y = 0.42; chip.add(lid);
  const lc = document.createElement('canvas'); lc.width = lc.height = 512; const g = lc.getContext('2d');
  g.fillStyle = 'rgba(24,29,33,.88)'; g.textAlign = 'center';
  [['700 58px "IBM Plex Mono", monospace', 'XILINX', 190], ['500 40px "IBM Plex Mono", monospace', 'ARTIX-7', 258], ['500 40px "IBM Plex Mono", monospace', 'XC7A35T', 312], ['500 30px "IBM Plex Mono", monospace', 'running NEXUS-32', 392]]
    .forEach(([f, t, y]) => { g.font = f; g.fillText(t, 256, y); });
  const lidTex = new THREE.CanvasTexture(lc); lidTex.encoding = THREE.sRGBEncoding;
  const lidMark = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: lidTex, transparent: true }));
  lidMark.rotation.x = -Math.PI / 2; lidMark.position.y = 0.095; lid.add(lidMark);

  /* ---------------- §3: the scale towers (true proportion) ---------------- */
  const towers = new THREE.Group(); towers.visible = false; scene.add(towers);
  const H_CPU = 60, H_HELP = H_CPU * CYC.par / CYC.cpu; // 0.0232: true ratio
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshBasicMaterial({ color: 0x010304 }));
  floor.rotation.x = -Math.PI / 2; towers.add(floor);
  const grid = new THREE.GridHelper(400, 40, 0x0a1316, 0x060c0e); grid.position.y = 0.001; towers.add(grid);
  const cpuBar = new THREE.Mesh(new THREE.BoxGeometry(1.6, H_CPU, 1.6), mat(0x8b979f)); cpuBar.position.set(-1.4, H_CPU / 2, 0); towers.add(cpuBar);
  const helpBar = new THREE.Mesh(new THREE.BoxGeometry(1.6, H_HELP, 1.6), mat(0xb75bdc, { emissive: 0x4e1d66, emissiveIntensity: 0.6 })); helpBar.position.set(1.4, H_HELP / 2, 0); towers.add(helpBar);
  stage.cpuTop = new THREE.Object3D(); stage.cpuTop.position.set(-1.4, H_CPU, 0); towers.add(stage.cpuTop);
  stage.helpTop = new THREE.Object3D(); stage.helpTop.position.set(1.4, H_HELP, 0); towers.add(stage.helpTop);


  /* ---------------- glow: additive points, light trails, dust, halo, beacons ---------------- */
  const GT = (function () { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.22, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const glowMat = (o) => new THREE.PointsMaterial(Object.assign({ map: GT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, vertexColors: true, sizeAttenuation: true }, o));
  let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  function trailSet(n, trail, size, parent) {
    const N = n * trail, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, glowMat({ size })); pts.frustumCulled = false; parent.add(pts);
    return { pts, pos, col, geo, n, trail };
  }
  // write one pulse (head + fading tail) into a trail set; at(u, out) fills a Vector3 for path position u in 0..1, c = [r,g,b]
  const tmp = new THREE.Vector3();
  function pulse(T, i, ph, gap, at, c) {
    for (let k = 0; k < T.trail; k++) {
      let u = ph - k * gap; u -= Math.floor(u); at(u, tmp);
      const j = (i * T.trail + k) * 3, f = Math.pow(1 - k / T.trail, 2) * Math.min(1, u * 6, (1 - u) * 6);
      T.pos[j] = tmp.x; T.pos[j + 1] = tmp.y; T.pos[j + 2] = tmp.z; T.col[j] = c[0] * f; T.col[j + 1] = c[1] * f; T.col[j + 2] = c[2] * f;
    }
  }
  const flush = (T) => { T.geo.attributes.position.needsUpdate = true; T.geo.attributes.color.needsUpdate = true; };
  // data pulses flowing in over the package pads (24 lanes, 6 per side)
  const padT = trailSet(24, 6, 0.55, chip);
  const padAt = []; for (let i = 0; i < 24; i++) {
    const side = i % 4, lane = -SUB / 2 + 0.7 + Math.floor(i / 4) * ((SUB - 1.4) / 5);
    padAt.push((u, o) => { const r = 3.7 - u * 1.4; // outside edge -> lid edge
      if (side === 0) o.set(lane, 0.2, -r); else if (side === 1) o.set(lane, 0.2, r); else if (side === 2) o.set(-r, 0.2, lane); else o.set(r, 0.2, lane); });
  }
  // pulses on the die between blocks (helper colours): manager/memory -> each helper
  const BLK = { cpu: [0.26, 0.54], mem: [0.62, 0.72], seq: [0.72, 0.78], par: [0.45, 0.64], pipe: [0.6, 0.88] };
  const RT = [['cpu', 'seq', [1, 0.3, 0.3]], ['cpu', 'par', [0.8, 0.4, 1]], ['cpu', 'pipe', [1, 0.9, 0.3]], ['mem', 'seq', [0.3, 0.65, 1]], ['mem', 'par', [0.3, 0.65, 1]], ['mem', 'pipe', [0.3, 0.65, 1]]];
  const dieT = trailSet(RT.length * 2, 7, 0.45, chip);
  const dieAt = RT.map(([a, b]) => { const A = stage.diePoint(...BLK[a]), B = stage.diePoint(...BLK[b]), M = new THREE.Vector3(B.x, 0.3, A.z), l1 = A.distanceTo(M), l2 = M.distanceTo(B), f = l1 / (l1 + l2 || 1); A.y = 0.3; B.y = 0.3;
    return (u, o) => { if (u < f) o.lerpVectors(A, M, u / (f || 1)); else o.lerpVectors(M, B, (u - f) / (1 - f || 1)); }; });
  // dust: two depth layers of faint specks around the chip
  const dust = new THREE.Group(); scene.add(dust);
  [[260, 0.45, 12, 40, 0.5], [320, 0.22, 25, 60, 0.35]].forEach(([n, size, r0, r1, a]) => {
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const r = r0 + rnd() * (r1 - r0), th = rnd() * 6.283, ph = Math.acos(2 * rnd() - 1), w = a * (0.4 + 0.6 * rnd()); pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph) * 0.7, r * Math.sin(ph) * Math.sin(th)], i * 3); col.set([0.55 * w, 0.8 * w, 0.9 * w], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(geo, glowMat({ size })); pts.frustumCulled = false; dust.add(pts);
  });
  // soft light pool under the chip
  const haloMat = new THREE.MeshBasicMaterial({ map: GT, color: 0xc8925a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(17, 17), haloMat); halo.rotation.x = -Math.PI / 2; halo.position.y = -0.7; scene.add(halo);
  const coolLight = new THREE.PointLight(0x5ad2ff, 0.9, 30); coolLight.position.set(-6, 3, 5); scene.add(coolLight);
  const warmLight = new THREE.PointLight(0xffa860, 0.9, 30); warmLight.position.set(6, 2.5, -4); scene.add(warmLight);
  // beacons so the tiny helper bar can be found after the pull-back
  const beacon = (color) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); towers.add(s); return s; };
  const bHelp = beacon(0xd98cff), bCpu = beacon(0xb8c6ce);

  /* ---------------- shots: camera + chip state per chapter ---------------- */
  // each shot: {cam:[x,y,z], look:[x,y,z], lift, rot, shift, spin, chip:true|false, towers:true|false, log:true}
  const cur = { cam: new THREE.Vector3(0, 7, 15), look: new THREE.Vector3(1.5, 0, 0), lift: 0, rot: -0.55, shift: 0 };
  let from = null, to = null, t0 = 0, dur = 0, spinOn = false, spin = 0, ambientOn = false, hold = false;
  stage.hold = (h) => { hold = !!h; if (!hold) stage.kick(); };
  stage.shot = function (s, ms) {
    chip.visible = s.chip !== false; towers.visible = !!s.towers;
    spinOn = !!s.spin && !reduce; ambientOn = !!s.amb && !reduce; hold = false;
    if (!s.spin) spin = 0;
    from = { cam: cur.cam.clone(), look: cur.look.clone(), lift: cur.lift, rot: cur.rot, shift: cur.shift, log: !!s.log };
    to = { cam: new THREE.Vector3().fromArray(s.cam), look: new THREE.Vector3().fromArray(s.look), lift: s.lift || 0, rot: s.rot == null ? -0.55 : s.rot, shift: s.shift || 0 };
    dur = reduce ? 0 : (ms == null ? 900 : ms); t0 = performance.now();
    stage.kick();
  };
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  let lastT = 0;
  function step(now) {
    let moving = false;
    if (to) {
      const p = dur ? Math.min(1, (now - t0) / dur) : 1, e = ease(p);
      if (from.log) { // distance from the look point interpolated on a log scale (2,600x range)
        const dirA = from.cam.clone().sub(from.look), dirB = to.cam.clone().sub(to.look);
        const dA = dirA.length(), dB = dirB.length(), d = Math.exp(Math.log(dA) + (Math.log(dB) - Math.log(dA)) * e);
        const look = from.look.clone().lerp(to.look, e), dir = dirA.normalize().lerp(dirB.normalize(), e).normalize();
        cur.look.copy(look); cur.cam.copy(look).addScaledVector(dir, d);
      } else { cur.cam.lerpVectors(from.cam, to.cam, e); cur.look.lerpVectors(from.look, to.look, e); }
      cur.lift = from.lift + (to.lift - from.lift) * e; cur.rot = from.rot + (to.rot - from.rot) * e; cur.shift = from.shift + (to.shift - from.shift) * e;
      if (p < 1) moving = true; else to = null;
    }
    const dt = lastT ? Math.min(50, now - lastT) : 16.7; lastT = now;
    if (spinOn && !hold) { spin += 0.00015 * dt; moving = true; }
    if (ambientOn && !hold) moving = true;
    return moving;
  }

  /* ---------------- render loop (stops when idle) ---------------- */
  let running = false;
  stage.kick = function () { if (!running) { running = true; requestAnimationFrame(frame); } };
  function frame(now) {
    const moving = step(now);
    chip.rotation.y = cur.rot + spin;
    const tl = reduce ? 0 : cur.lift * cur.lift * 0.026; chip.rotation.x = tl * Math.sin(now / 1900); chip.rotation.z = tl * Math.sin(now / 2700 + 1);
    lid.position.y = 0.42 + cur.lift * 3.4; lid.rotation.x = -cur.lift * 0.3;
    lidMat.opacity = 1 - cur.lift * 0.95; subMat.opacity = 1 - cur.lift * 0.92; pads.visible = padsB.visible = balls.visible = cur.lift < 0.5; lidMark.material.opacity = 1 - cur.lift; lid.visible = cur.lift < 0.99;
    const dist = cur.cam.distanceTo(cur.look), tN = reduce ? 1.3 : now / 1000;
    const co = chip.visible; padT.pts.visible = co && cur.lift < 0.5; dieT.pts.visible = co && cur.lift > 0.6; dust.visible = !towers.visible; halo.visible = co;
    haloMat.opacity = 0.5 * (1 - cur.lift * 0.6) * (0.9 + 0.1 * Math.sin(tN * 1.6));
    if (padT.pts.visible) { for (let i = 0; i < 24; i++) pulse(padT, i, tN * 0.55 + i * 0.137, 0.045, padAt[i], [1, 0.72 + 0.2 * (i % 3) / 2, 0.38 + 0.4 * ((i + 1) % 2)]); flush(padT); }
    if (dieT.pts.visible) { for (let r = 0; r < RT.length; r++) for (let q = 0; q < 2; q++) pulse(dieT, r * 2 + q, tN * (0.38 + 0.04 * r) + q * 0.5 + r * 0.17, 0.035, dieAt[r], RT[r][2]); flush(dieT); }
    dust.rotation.y = reduce ? 0.4 : tN * 0.012;
    if (towers.visible) { bHelp.position.copy(stage.helpTop.position); bCpu.position.copy(stage.cpuTop.position); bHelp.scale.setScalar(dist * 0.035 * (1 + 0.15 * Math.sin(tN * 3))); bCpu.scale.setScalar(dist * 0.02); }
    camera.near = Math.max(0.005, dist / 400); camera.far = Math.max(200, dist * 6);
    const w = innerWidth, h = innerHeight; if (Math.abs(cur.shift) > 1e-4) camera.setViewOffset(w, h, -cur.shift * w, 0, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.position.copy(cur.cam); camera.lookAt(cur.look);
    renderer.render(scene, camera);
    stage.onFrame && stage.onFrame();
    if (moving) requestAnimationFrame(frame); else { running = false; lastT = 0; }
  }
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setPixelRatio(w <= 1366 ? 1 : Math.min(1.25, devicePixelRatio || 1));
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); stage.kick();
  }
  addEventListener('resize', resize); resize();
  stage.project = function (obj) {
    const v = new THREE.Vector3(); obj.getWorldPosition(v); v.project(camera);
    return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight, ok: v.z < 1 && v.z > -1 };
  };
  try { renderer.compile(scene, camera); renderer.render(scene, camera); } catch (e) { /* first frame compiles instead */ }
  // a shader a strict GPU rejects leaves an empty ground: fall back to the flat pictures
  if (renderer.info.programs.some((p) => p.diagnostics && !p.diagnostics.runnable)) { document.documentElement.classList.add('no-gl'); return; }
  stage.ok = true;
})();
