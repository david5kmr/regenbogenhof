'use strict';
// ===== Tiere auf dem Hof: Meerschweinchen-Villa, Kaninchen-Palast & Hofkatzen =====
// Fell: mehrere hauchdünne Haarschichten übereinander (wie echtes, flauschiges Fell)
const Ti = { gp: [], rb: [], cats: [], t: 0, built: false };
Ti.GP = { x1: -48, z1: 69, x2: -39, z2: 77 };   // Meerschweinchen-Freigehege
Ti.RB = { x1: -34, z1: 68, x2: -23, z2: 79 };   // Kaninchen-Freigehege

// ---------------- Rauschen für Fellmuster ----------------
Ti.hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
Ti.noise = function (x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz); const H = Ti.hash;
  const a = lerp(lerp(H(xi, yi, zi), H(xi + 1, yi, zi), u), lerp(H(xi, yi + 1, zi), H(xi + 1, yi + 1, zi), u), v);
  const b = lerp(lerp(H(xi, yi, zi + 1), H(xi + 1, yi, zi + 1), u), lerp(H(xi, yi + 1, zi + 1), H(xi + 1, yi + 1, zi + 1), u), v);
  return lerp(a, b, w);
};
Ti.fbm = (x, y, z) => Ti.noise(x, y, z) * 0.6 + Ti.noise(x * 2.1 + 5, y * 2.1, z * 2.1) * 0.28 + Ti.noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.12;

// ---------------- Fell ----------------
Ti.hairTex = function (rx, ry) {
  const key = 'hair' + rx + 'x' + ry; if (_texCache[key]) return _texCache[key];
  let base = _texCache.hairBase;
  if (!base) {
    const N = 256, c = mkCanvas(N, N), x = c.getContext('2d'); x.clearRect(0, 0, N, N);
    for (let i = 0; i < 5200; i++) {
      const px = Math.random() * N, py = Math.random() * N, r = rand(1.1, 2.6);
      const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
    }
    base = _texCache.hairBase = c;
  }
  const t = canvasTexture(base); t.repeat.set(rx, ry); t.encoding = THREE.LinearEncoding; return (_texCache[key] = t);
};
Ti.shellMat = function (rx, ry, k) {
  const key = `shm${rx}_${ry}_${k.toFixed(2)}`; if (_texCache[key]) return _texCache[key];
  return (_texCache[key] = new THREE.MeshStandardMaterial({ vertexColors: true, map: Ti.hairTex(rx, ry), alphaTest: lerp(0.1, 0.78, k), roughness: 1, color: new THREE.Color().setScalar(lerp(0.78, 1.1, k)) }));
};
Ti.baseMat = function (tint) { const key = 'fbase' + tint; return _texCache[key] || (_texCache[key] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, color: tint || '#c4c4c4' })); };
// Nähte einer Kugel schließen (sonst klafft das Fell an der Naht auf)
Ti.smoothNormals = function (geo) {
  geo.computeVertexNormals(); const p = geo.attributes.position, n = geo.attributes.normal, map = new Map();
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`; (map.get(k) || map.set(k, []).get(k)).push(i); }
  map.forEach(ids => { if (ids.length < 2) return; let x = 0, y = 0, z = 0; ids.forEach(i => { x += n.getX(i); y += n.getY(i); z += n.getZ(i); }); const l = Math.hypot(x, y, z) || 1; ids.forEach(i => n.setXYZ(i, x / l, y / l, z / l)); });
  n.needsUpdate = true; return geo;
};
// Kugel verformen: fn(x,y,z) bekommt Einheitskugel-Punkt und gibt [x,y,z] zurück
Ti.blob = function (fn, ws = 36, hs = 26) {
  const g = new THREE.SphereGeometry(1, ws, hs), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const r = fn(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, r[0], r[1], r[2]); }
  return Ti.smoothNormals(g);
};
// Fellteil: Grundfläche + Haarschichten; colorAt(lx,ly,lz) bekommt die Einheitskugel-Koordinaten
Ti.fur = function (geo, colorAt, o = {}) {
  const g = new THREE.Group(), pos = geo.attributes.position, nor = geo.attributes.normal, n = pos.count;
  const src = o.unit || pos, col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) { c.set(colorAt(src.getX(i), src.getY(i), src.getZ(i))); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  const colA = new THREE.BufferAttribute(col, 3); geo.setAttribute('color', colA);
  mesh(geo, Ti.baseMat(o.tint), g, 0, 0, 0, o.shadow !== false);
  const N = o.shells == null ? 6 : o.shells, len = o.len || 0.008, rx = (o.rep || [8, 6])[0], ry = (o.rep || [8, 6])[1]; g.userData.shells = [];
  for (let s = 1; s <= N; s++) {
    const k = s / N, p2 = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const d = len * k; p2[i * 3] = pos.getX(i) + nor.getX(i) * d; p2[i * 3 + 1] = pos.getY(i) + nor.getY(i) * d - (o.droop || 0) * d * k; p2[i * 3 + 2] = pos.getZ(i) + nor.getZ(i) * d; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(p2, 3)); sg.setAttribute('normal', nor); sg.setAttribute('uv', geo.attributes.uv); sg.setAttribute('color', colA); sg.setIndex(geo.index);
    g.userData.shells.push(mesh(sg, Ti.shellMat(rx, ry, k), g, 0, 0, 0, false));
  }
  return g;
};
Ti.setShells = (root, on) => root.traverse(o => { if (o.userData && o.userData.shells) o.userData.shells.forEach(s => s.visible = on); });
Ti.glossy = (col) => new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 });
Ti.eyeTex = function (iris, slit) {
  const key = 'eye' + iris + slit; if (_texCache[key]) return _texCache[key];
  const N = 64, c = mkCanvas(N, N), x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, shade(iris, 0.18)); g.addColorStop(0.7, iris); g.addColorStop(1, shade(iris, -0.3)); x.fillStyle = g; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28; x.strokeStyle = `rgba(0,0,0,${rand(0.05, 0.18)})`; x.beginPath(); x.moveTo(32 + Math.cos(a) * 8, 32 + Math.sin(a) * 8); x.lineTo(32 + Math.cos(a) * 30, 32 + Math.sin(a) * 30); x.stroke(); }
  x.fillStyle = '#060406'; x.beginPath(); if (slit) x.ellipse(32, 32, 5, 22, 0, 0, 7); else x.arc(32, 32, 14, 0, 7); x.fill();
  return (_texCache[key] = canvasTexture(c, false));
};

// ---------------- Geräusche ----------------
Ti.ac = () => { if (!UI.ac) UI.ac = new (window.AudioContext || window.webkitAudioContext)(); return UI.ac; };
Ti.wheek = function (n = 3) { // Meerschweinchen-Quieken
  try { const ac = Ti.ac(), t0 = ac.currentTime;
    for (let i = 0; i < n; i++) { const t = t0 + i * 0.22, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(1300, t); o.frequency.exponentialRampToValueAtTime(2500, t + 0.13);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.2); }
  } catch (e) { }
};
Ti.purr = function (dur = 3) { // Schnurren: tiefes, flatterndes Brummen
  try { const ac = Ti.ac(), t = ac.currentTime, len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { last = last * 0.97 + (Math.random() * 2 - 1) * 0.03; const env = 0.55 + 0.45 * Math.sin(i / ac.sampleRate * Math.PI * 2 * 26); const br = 0.6 + 0.4 * Math.sin(i / ac.sampleRate * Math.PI * 2 / 1.6); d[i] = last * 9 * env * br; }
    const s = ac.createBufferSource(); s.buffer = buf; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 220; const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.3); g.gain.setValueAtTime(0.5, t + dur - 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(lp); lp.connect(g); g.connect(ac.destination); s.start(t); s.stop(t + dur);
  } catch (e) { }
};
Ti.meow = function () {
  try { const ac = Ti.ac(), t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2;
    o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(760, t + 0.25); o.frequency.linearRampToValueAtTime(430, t + 0.6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65); o.connect(f); f.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.7); } catch (e) { }
};

// =====================================================================
// MEERSCHWEINCHEN
// =====================================================================
Ti.GP_COATS = {
  dreifarbig: (x, y, z, s) => { if (z > 0.62 && Math.abs(x) < 0.32 && y > -0.2) return '#f6f1ea'; const n = Ti.fbm(x * 1.6 + s, y * 1.6, z * 1.6); return n < 0.42 ? '#f6f1ea' : n < 0.6 ? '#c9762f' : '#1f1a18'; },
  gold: (x, y, z, s) => y < -0.55 ? '#efd6a8' : (Ti.hash(x * 50, y * 50, z * 50) < 0.15 ? '#e8b46c' : '#c98a3f'),
  schwarzweiss: (x, y, z, s) => (Ti.fbm(x * 1.3 + s, y, z * 1.3) < 0.5 || (z > 0.7 && Math.abs(x) < 0.25)) ? '#f4f1ec' : '#1d1a1c',
  agouti: (x, y, z, s) => y < -0.5 ? '#c7a77d' : (Ti.hash(x * 60 + s, y * 60, z * 60) < 0.35 ? '#a7865c' : '#5a4330'),
  creme: (x, y, z, s) => Ti.hash(x * 40, y * 40, z * 40) < 0.2 ? '#fbeedc' : '#f0dcbb',
  schoko: (x, y, z, s) => (z > 0.55 && y > 0.1 ? '#f2ece4' : '#5b3624'),
};
Ti.GP_DATA = [
  { name: 'Krümel', coat: 'dreifarbig', hair: 'glatt' }, { name: 'Flocke', coat: 'creme', hair: 'rosette' },
  { name: 'Mocca', coat: 'schoko', hair: 'glatt' }, { name: 'Pünktchen', coat: 'schwarzweiss', hair: 'rosette' },
  { name: 'Honig', coat: 'gold', hair: 'lang' }, { name: 'Wuschel', coat: 'agouti', hair: 'glatt' },
];
class GuineaPig {
  constructor(d, seed) {
    this.d = d; this.name = d.name; this.g = new THREE.Group(); this.body = new THREE.Group(); this.g.add(this.body); this.t = rand(10); this.hop = 0; this.state = 'idle'; this.wait = rand(1, 4);
    const S = 1.25; this.g.scale.setScalar(S);
    const geo = Ti.blob((x, y, z) => {
      const L = 0.135, W = 0.082, H = 0.07, fz = smooth01((z - 0.25) / 0.75);
      let X = x * W * (1 - 0.2 * fz) * (1 + 0.06 * gss(z, -0.35, 0.4)), Y = y * H * (1 - 0.12 * fz) + 0.012 * gss(z, -0.35, 0.45) * Math.max(0, y) - 0.022 * smooth01((z - 0.55) / 0.45), Z = z * L;
      if (Y < -0.045) Y = -0.045 + (Y + 0.045) * 0.25; return [X, Y + 0.058, Z]; }, 40, 28);
    const coat = Ti.GP_COATS[d.coat], unitP = new THREE.SphereGeometry(1, 40, 28).attributes.position;
    const hair = d.hair, fur = Ti.fur(geo, (x, y, z) => coat(x, y, z, seed), { unit: unitP, shells: hair === 'glatt' ? 5 : 7, len: hair === 'lang' ? 0.03 : hair === 'rosette' ? 0.018 : 0.009, droop: hair === 'lang' ? 1.4 : hair === 'rosette' ? 0.3 : 0.2, rep: hair === 'rosette' ? [7, 5] : [10, 7] });
    this.body.add(fur); this.fur = fur;
    if (hair === 'rosette') for (let i = 0; i < 5; i++) { const a = rand(-0.8, 0.8), zz = rand(-0.1, 0.05); const r = mesh(new THREE.ConeGeometry(0.014, 0.03, 6), Ti.baseMat('#cfcfcf'), this.body, Math.sin(a) * 0.075, 0.115 + Math.cos(a) * 0.01, zz, false); r.rotation.z = -a * 0.8; r.material = stdMat(coat(Math.sin(a), 0.6, zz / 0.135, seed), { roughness: 1 }); }
    const skin = stdMat('#e8a9a0', { roughness: 0.8 }), dark = Ti.glossy('#0c0808');
    const head = this.head = new THREE.Group(); head.position.set(0, 0.06, 0.1); this.body.add(head);
    for (const sx of [1, -1]) {
      const e = mesh(new THREE.SphereGeometry(0.0125, 12, 10), dark, head, sx * 0.044, 0.018, -0.005, false); e.scale.set(0.8, 1, 1);
      mesh(new THREE.SphereGeometry(0.003, 6, 4), stdMat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.6 }), head, sx * 0.05, 0.024, 0.002, false);
      const ear = mesh(new THREE.SphereGeometry(0.022, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: shade(coat(sx * 0.6, 0.6, 0.6, seed), -0.05), roughness: 0.9, side: THREE.DoubleSide }), head, sx * 0.04, 0.045, -0.035, false);
      ear.scale.set(1, 0.35, 0.9); ear.rotation.set(-0.3, sx * 0.5, sx * 1.25);
    }
    mesh(new THREE.SphereGeometry(0.008, 8, 6), skin, head, 0, -0.005, 0.045, false).scale.set(1.3, 0.8, 0.8);
    const wm = new THREE.LineBasicMaterial({ color: '#f2f2f2', transparent: true, opacity: 0.7 }); const wp = [];
    for (const sx of [1, -1]) for (let k = 0; k < 4; k++) { wp.push(new THREE.Vector3(sx * 0.012, -0.008, 0.04), new THREE.Vector3(sx * (0.06 + k * 0.006), -0.02 + k * 0.008, 0.025 - k * 0.004)); }
    head.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wp), wm));
    this.feet = []; for (const [x, z] of [[0.04, 0.07], [-0.04, 0.07], [0.05, -0.06], [-0.05, -0.06]]) { const f = mesh(new THREE.SphereGeometry(0.012, 8, 6), skin, this.g, x, 0.008, z, false); f.scale.set(1, 0.5, 1.5); this.feet.push(f); }
  }
  update(dt, pen, avoid) {
    this.t += dt; const p = this.g.position;
    if (this.state === 'idle') { this.wait -= dt; this.head.rotation.x = Math.sin(this.t * 9) * 0.06 * (Math.sin(this.t * 0.7) > 0.3 ? 1 : 0);
      if (this.wait <= 0) { if (Math.random() < 0.15) { this.hop = 0.001; Ti.near && Math.random() < 0.5 && Ti.wheek(2); this.wait = rand(1, 2); }
        else { let tx, tz, k = 0; do { tx = rand(pen.x1 + 0.6, pen.x2 - 0.6); tz = rand(pen.z1 + 0.6, pen.z2 - 0.6); } while (avoid && avoid(tx, tz) && ++k < 10); this.target = V(tx, tz); this.state = 'run'; } } }
    else if (this.state === 'run') {
      const dx = this.target.x - p.x, dz = this.target.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.15) { this.state = 'idle'; this.wait = rand(1.5, 7); }
      else { const h = Math.atan2(dx, dz); this.g.rotation.y += angDiff(this.g.rotation.y, h) * Math.min(1, dt * 8); const sp = 0.55; p.x += Math.sin(this.g.rotation.y) * sp * dt; p.z += Math.cos(this.g.rotation.y) * sp * dt;
        this.body.position.y = Math.abs(Math.sin(this.t * 22)) * 0.008; this.feet.forEach((f, i) => f.position.z = (i < 2 ? 0.07 : -0.06) + Math.sin(this.t * 22 + i * 1.6) * 0.012); }
    }
    if (this.hop > 0) { this.hop += dt * 2.6; const j = Math.sin(Math.min(1, this.hop) * Math.PI); this.body.position.y = j * 0.12; this.body.rotation.z = Math.sin(this.hop * 9) * 0.3 * j; if (this.hop >= 1) { this.hop = 0; this.body.rotation.z = 0; this.body.position.y = 0; } }
  }
}

// =====================================================================
// KANINCHEN
// =====================================================================
Ti.RB_COATS = {
  wild: (x, y, z, s, part) => { if (part === 'tail') return '#f6f2ea'; if (y < -0.45 && part === 'body') return '#e9dcc6'; return Ti.hash(x * 55 + s, y * 55, z * 55) < 0.3 ? '#b38d62' : Ti.hash(x * 31, y * 31 + s, z * 31) < 0.2 ? '#3a2a1e' : '#7e5f42'; },
  weiss: () => '#f7f5f0',
  hollaender: (x, y, z, s, part) => { if (part === 'tail') return '#f7f5f0'; if (part === 'head') return (Math.abs(x) < 0.22 && z > 0.2) || y < -0.2 ? '#f7f5f0' : '#1e1b1d'; if (part === 'ear') return '#1e1b1d'; return z > 0.15 || (z > -0.05 && y < 0) ? '#f7f5f0' : '#1e1b1d'; },
  grau: (x, y, z, s, part) => part === 'tail' || (part === 'body' && y < -0.5) ? '#e6e3df' : (Ti.hash(x * 40, y * 40, z * 40 + s) < 0.25 ? '#9da0a6' : '#7c7f86'),
  loh: (x, y, z, s, part) => part === 'tail' || (part === 'body' && y < -0.45) ? '#d88a3c' : '#2a2224',
};
Ti.RB_DATA = [
  { name: 'Hoppel', coat: 'wild', lop: false }, { name: 'Schneeflocke', coat: 'weiss', lop: true, eye: '#6b8fd8' },
  { name: 'Oreo', coat: 'hollaender', lop: false }, { name: 'Nebel', coat: 'grau', lop: true },
];
class Rabbit {
  constructor(d, seed) {
    this.d = d; this.name = d.name; this.g = new THREE.Group(); this.body = new THREE.Group(); this.g.add(this.body); this.t = rand(10); this.state = 'idle'; this.wait = rand(1, 4); this.hopT = 0;
    this.g.scale.setScalar(1.15); const coat = (part) => (x, y, z) => Ti.RB_COATS[d.coat](x, y, z, seed, part);
    const unitP = (a, b) => new THREE.SphereGeometry(1, a, b).attributes.position;
    // Körper: hinten runde Keule, vorne schmaler
    const bodyG = Ti.blob((x, y, z) => { const L = 0.19, W = 0.1, H = 0.105; const back = gss(z, -0.45, 0.45);
      let X = x * W * (1 + 0.28 * back) * (1 - 0.25 * smooth01((z - 0.3) / 0.7)), Y = y * H * (1 + 0.2 * back) * (1 - 0.15 * smooth01((z - 0.3) / 0.7)), Z = z * L;
      if (Y < -0.07) Y = -0.07 + (Y + 0.07) * 0.3; return [X, Y + 0.1 + 0.02 * back, Z]; }, 40, 28);
    this.body.add(Ti.fur(bodyG, coat('body'), { unit: unitP(40, 28), shells: 7, len: 0.014, droop: 0.4, rep: [10, 7] }));
    // Kopf
    const head = this.head = new THREE.Group(); head.position.set(0, 0.18, 0.16); this.body.add(head);
    const headG = Ti.blob((x, y, z) => { const ch = gss(y, -0.2, 0.5) * 0.25; return [x * 0.06 * (1 + ch), y * 0.06, z * 0.072 * (z > 0 ? 1.08 : 1)]; }, 28, 20);
    head.add(Ti.fur(headG, coat('head'), { unit: unitP(28, 20), shells: 5, len: 0.008, rep: [8, 6] }));
    const eyeM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: Ti.eyeTex(d.eye || '#3a2414', false), roughness: 0.05, clearcoat: 1 });
    for (const sx of [1, -1]) { const e = mesh(new THREE.SphereGeometry(0.016, 14, 10), eyeM, head, sx * 0.046, 0.016, 0.026, false); e.rotation.y = sx * 1.2; }
    mesh(new THREE.SphereGeometry(0.009, 8, 6), stdMat('#d99a98'), head, 0, 0.0, 0.072, false).scale.set(1.2, 0.8, 0.6);
    { const wp = []; for (const sx of [1, -1]) for (let k = 0; k < 4; k++) wp.push(new THREE.Vector3(sx * 0.01, -0.01, 0.068), new THREE.Vector3(sx * (0.075 + k * 0.007), -0.025 + k * 0.01, 0.045)); head.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wp), new THREE.LineBasicMaterial({ color: '#f4f4f4', transparent: true, opacity: 0.75 }))); }
    // Ohren (Stehohren oder Hängeohren beim Widder)
    this.ears = [];
    for (const sx of [1, -1]) {
      const eg = new THREE.Group(); eg.position.set(sx * 0.025, 0.045, -0.02); head.add(eg);
      const earG = Ti.blob((x, y, z) => [x * 0.026 * (1 - 0.3 * Math.max(0, y)), (y + 1) * 0.06, z * 0.011], 16, 14);
      eg.add(Ti.fur(earG, coat('ear'), { unit: unitP(16, 14), shells: 3, len: 0.004, rep: [4, 6] }));
      const inner = mesh(new THREE.SphereGeometry(1, 12, 10), stdMat('#eab0ad', { roughness: 0.8 }), eg, 0, 0.06, 0.008, false); inner.scale.set(0.017, 0.05, 0.004);
      if (d.lop) eg.rotation.set(0.2, sx * 0.2, sx * 2.2); else eg.rotation.set(-0.25, 0, -sx * 0.18);
      this.ears.push(eg);
    }
    // Puschelschwanz
    { const tg = Ti.blob((x, y, z) => [x * 0.034, y * 0.032, z * 0.028], 16, 12); const t = Ti.fur(tg, coat('tail'), { unit: unitP(16, 12), shells: 6, len: 0.014, rep: [5, 4] }); t.position.set(0, 0.15, -0.19); this.body.add(t); }
    // Hinterläufe und Vorderpfoten
    this.legs = [];
    for (const sx of [1, -1]) {
      const hl = Ti.blob((x, y, z) => [x * 0.032, y * 0.025, z * 0.075], 14, 10); const h = Ti.fur(hl, coat('body'), { unit: unitP(14, 10), shells: 2, len: 0.006 }); h.position.set(sx * 0.085, 0.025, -0.07); this.body.add(h);
      const fl = mesh(new THREE.CapsuleGeometry(0.015, 0.06, 4, 8), Ti.baseMat('#ffffff'), this.body, sx * 0.045, 0.04, 0.13); fl.material = stdMat(coat('body')(sx * 0.3, -0.6, 0.6), { roughness: 1 });
      this.legs.push(h, fl);
    }
  }
  update(dt, pen, avoid) {
    this.t += dt; const p = this.g.position;
    // Ohren zucken / Nase schnuppert
    this.ears.forEach((e, i) => e.rotation.x += ((Math.sin(this.t * 0.9 + i) > 0.85 ? -0.5 : this.d.lop ? 0.2 : -0.25) - e.rotation.x) * Math.min(1, dt * 6));
    this.head.position.y = 0.18 + Math.sin(this.t * 14) * 0.002;
    if (this.state === 'idle') { this.wait -= dt; this.body.position.y = 0; this.body.rotation.x = 0;
      if (this.wait <= 0) { let tx, tz, k = 0; do { tx = rand(pen.x1 + 0.8, pen.x2 - 0.8); tz = rand(pen.z1 + 0.8, pen.z2 - 0.8); } while (avoid && avoid(tx, tz) && ++k < 10); this.target = V(tx, tz); this.state = 'hop'; this.binky = Math.random() < 0.12; } }
    else {
      const dx = this.target.x - p.x, dz = this.target.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.2) { this.state = 'idle'; this.wait = rand(2, 8); }
      else { const h = Math.atan2(dx, dz); this.g.rotation.y += angDiff(this.g.rotation.y, h) * Math.min(1, dt * 6); this.hopT += dt * (this.binky ? 3.2 : 2.6); const ph = this.hopT % 1, j = Math.sin(ph * Math.PI);
        const sp = this.binky ? 1.6 : 1.0; p.x += Math.sin(this.g.rotation.y) * sp * dt * j * 1.6; p.z += Math.cos(this.g.rotation.y) * sp * dt * j * 1.6;
        this.body.position.y = j * (this.binky ? 0.22 : 0.07); this.body.rotation.x = Math.cos(ph * Math.PI) * 0.18; this.body.rotation.z = this.binky ? Math.sin(ph * Math.PI * 2) * 0.35 : 0; }
    }
  }
}

// =====================================================================
// KATZEN
// =====================================================================
Ti.CAT_COATS = {
  tigerGrau: (x, y, z, s, part) => { if ((part === 'body' || part === 'head') && y < -0.45) return '#d9cdb8'; if (part === 'head' && z > 0.55 && y < 0) return '#e6dccb'; const st = Math.sin((part === 'tail' ? z * 14 : part === 'leg' ? y * 18 : z * 9 + y * 2) + Ti.fbm(x * 2 + s, y * 2, z * 2) * 5); return st > 0.35 ? '#2e2620' : Ti.hash(x * 50, y * 50, z * 50) < 0.3 ? '#a8957a' : '#7d6a55'; },
  tigerRot: (x, y, z, s, part) => { if ((part === 'body' || part === 'head') && y < -0.45) return '#f1d6b0'; const st = Math.sin((part === 'tail' ? z * 14 : part === 'leg' ? y * 18 : z * 9 + y * 2) + Ti.fbm(x * 2 + s, y * 2, z * 2) * 5); return st > 0.3 ? '#9b4e1f' : '#d98a43'; },
  smoking: (x, y, z, s, part) => { if (part === 'paw') return '#f5f3ef'; if (part === 'body' && (y < -0.3 || (z > 0.55 && y < 0.2))) return '#f5f3ef'; if (part === 'head' && z > 0.5 && y < -0.05 && Math.abs(x) < 0.5) return '#f5f3ef'; return '#151316'; },
  gluecks: (x, y, z, s, part) => { if (part === 'paw' || (part === 'body' && y < -0.2)) return '#f6f2ec'; const n = Ti.fbm(x * 1.5 + s, y * 1.5, z * 1.5); return n < 0.4 ? '#f6f2ec' : n < 0.58 ? '#d07a36' : '#1e1a1a'; },
  wolke: (x, y, z, s, part) => { if (part === 'paw' || ((part === 'body' || part === 'head') && y < -0.35)) return '#f4f2ee'; return Ti.hash(x * 30, y * 30, z * 30 + s) < 0.25 ? '#c9c7c4' : '#a5a3a2'; },
};
Ti.CAT_DATA = [
  { name: 'Minka', coat: 'tigerGrau', eye: '#7fae3a', len: 0.012 }, { name: 'Tiger', coat: 'tigerRot', eye: '#d8a12a', len: 0.011 },
  { name: 'Socke', coat: 'smoking', eye: '#9fc23c', len: 0.01 }, { name: 'Wolke', coat: 'wolke', eye: '#e0a840', len: 0.026, fluffy: true },
  { name: 'Lotti', coat: 'gluecks', eye: '#c9962e', len: 0.012 },
];
Ti.CAT_SPOTS = [V(-6, -8), V(4, -9), V(-20, -6), V(-24, 2), V(-10, 12), V(6, 14), V(14, 6), V(-30, 18), V(-26, 64), V(-14, 70), V(-40, 62), V(-6, 34), V(20, 46), V(-16, 40), V(0, -30), V(-30, -30)];
class Cat {
  constructor(d, seed) {
    this.d = d; this.name = d.name; this.g = new THREE.Group(); this.t = rand(10); this.state = 'idle'; this.wait = rand(2, 6); this.pose = 0; this.poseT = 0;
    const coat = (part) => (x, y, z) => Ti.CAT_COATS[d.coat](x, y, z, seed, part), fl = d.fluffy, L = d.len;
    const unitP = (a, b) => new THREE.SphereGeometry(1, a, b).attributes.position;
    this.body = new THREE.Group(); this.body.position.y = 0.25; this.g.add(this.body);
    const bodyG = Ti.blob((x, y, z) => { const chest = gss(z, 0.5, 0.35), hip = gss(z, -0.55, 0.35), waist = gss(z, 0.0, 0.35);
      const X = x * 0.074 * (1 + 0.16 * chest + 0.18 * hip - 0.1 * waist), Y = y * 0.082 * (1 + 0.18 * chest + 0.08 * hip) * (y < 0 ? 1 - 0.12 * waist : 1 - 0.08 * waist) + 0.01 * (hip - waist) * Math.max(0, y) - 0.006 * chest * (y < 0 ? 1 : 0), Z = z * 0.21 * (1 + 0.04 * Math.abs(y)); return [X, Y, Z]; }, 40, 26);
    this.body.add(Ti.fur(bodyG, coat('body'), { unit: unitP(40, 26), shells: fl ? 9 : 7, len: L, droop: fl ? 0.9 : 0.25, rep: [12, 8] }));
    if (fl) { const ruff = Ti.blob((x, y, z) => [x * 0.085, y * 0.08, z * 0.06], 20, 14); const r = Ti.fur(ruff, coat('body'), { unit: unitP(20, 14), shells: 9, len: 0.035, droop: 1.2, rep: [8, 6] }); r.position.set(0, 0.03, 0.17); this.body.add(r); }
    // Kopf mit Bäckchen, Schnauze, Ohren, Augen
    const head = this.head = new THREE.Group(); head.position.set(0, 0.09, 0.23); this.body.add(head);
    const headG = Ti.blob((x, y, z) => { const cheek = gss(y, -0.3, 0.45) * gss(z, 0.15, 0.6);
      return [x * 0.06 * (1 + 0.24 * cheek), y * 0.056 * (1 + 0.05 * Math.max(0, -z)), z * 0.056 * (1 - 0.1 * Math.max(0, y))]; }, 32, 22);
    head.add(Ti.fur(headG, coat('head'), { unit: unitP(32, 22), shells: fl ? 7 : 5, len: L * 0.7, droop: 0.2, rep: [9, 7] }));
    const muz = Ti.blob((x, y, z) => [x * 0.03, y * 0.022, z * 0.022], 16, 12); const mz = Ti.fur(muz, coat('head'), { unit: unitP(16, 12), shells: 3, len: 0.004 }); mz.position.set(0, -0.022, 0.048); head.add(mz);
    mesh(new THREE.ConeGeometry(0.009, 0.008, 3), stdMat('#e39a9a', { roughness: 0.6 }), head, 0, -0.008, 0.07, false).rotation.set(-Math.PI / 2, 0, Math.PI);
    const eyeM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: Ti.eyeTex(d.eye, true), roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0 });
    this.lids = [];
    for (const sx of [1, -1]) {
      const e = mesh(new THREE.SphereGeometry(0.0145, 16, 12), eyeM, head, sx * 0.028, 0.012, 0.048, false); e.rotation.set(0, sx * 0.35 + Math.PI * 0, 0); e.scale.set(1, 0.85, 0.7);
      const lid = mesh(new THREE.SphereGeometry(0.0155, 12, 8), stdMat(coat('head')(sx * 0.4, 0.3, 0.8), { roughness: 1 }), head, sx * 0.028, 0.012, 0.047, false); lid.scale.set(1.05, 0.9, 0.75); lid.visible = false; this.lids.push(lid);
      // Ohren: dreieckig, außen Fell, innen rosa mit hellen Haarbüscheln
      const eg = new THREE.Group(); eg.position.set(sx * 0.036, 0.042, -0.005); eg.rotation.set(-0.1, sx * 0.25, -sx * 0.3); head.add(eg);
      const ear = mesh(new THREE.ConeGeometry(0.025, 0.05, 4, 1), stdMat(coat('head')(sx * 0.5, 0.8, 0), { roughness: 1 }), eg, 0, 0.022, 0); ear.scale.z = 0.45; ear.rotation.y = Math.PI / 4;
      const inner = mesh(new THREE.ConeGeometry(0.017, 0.038, 3, 1), stdMat('#e7a7a2', { roughness: 0.9 }), eg, 0, 0.018, 0.006, false); inner.scale.z = 0.3;
      if (fl) { const tuft = mesh(new THREE.ConeGeometry(0.004, 0.022, 4), stdMat('#bdbab6'), eg, 0, 0.055, 0, false); }
      (this.ears = this.ears || []).push(eg);
    }
    { const wp = []; for (const sx of [1, -1]) for (let k = 0; k < 5; k++) wp.push(new THREE.Vector3(sx * 0.012, -0.018 - k * 0.002, 0.066), new THREE.Vector3(sx * (0.1 + k * 0.006), -0.03 + k * 0.009, 0.06 - k * 0.006)); head.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wp), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }))); }
    // Beine mit Pfoten
    this.legs = [];
    for (const [x, z, front] of [[0.045, 0.15, true], [-0.045, 0.15, true], [0.05, -0.15, false], [-0.05, -0.15, false]]) {
      const hip = new THREE.Group(); hip.position.set(x, 0.0, z); this.body.add(hip);
      const lg = Ti.blob((a, b, c) => { const u = (b + 1) / 2, th = smooth01((u - 0.35) / 0.65); // u: 0 = Pfote, 1 = Schulter/Hüfte
        const r = front ? lerp(0.017, 0.034, th) : lerp(0.016, 0.045, th) ;
        const zOff = front ? 0.012 * gss(u, 0.0, 0.25) : -0.055 * gss(u, 0.33, 0.22) + 0.02 * gss(u, 0.85, 0.2);
        return [a * r * (front ? 1 : 0.85), -(1 - u) * 0.23 + 0.02 * u, c * r * (front ? 1.15 : 1.35) + zOff]; }, 16, 16);
      hip.add(Ti.fur(lg, (a, b, c) => coat(b < -0.75 ? 'paw' : 'leg')(a * 0.5, b * 0.5, c), { unit: unitP(16, 16), shells: 3, len: L * 0.5, rep: [5, 6] }));
      const paw = mesh(new THREE.SphereGeometry(0.022, 12, 8), stdMat(coat('paw')(0, -0.5, 0.5), { roughness: 1 }), hip, 0, -0.226, front ? 0.016 : 0.008); paw.scale.set(1, 0.6, 1.35);
      this.legs.push({ hip, front });
    }
    // Schwanz: weich geschwungen, wackelt
    const tail = this.tail = new THREE.Group(); tail.position.set(0, 0.04, -0.21); this.body.add(tail);
    const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0, -0.03, -0.12], [0, -0.03, -0.24], [0.02, 0.03, -0.34], [0.05, 0.12, -0.39]].map(a => new THREE.Vector3(...a)));
    const tg = new THREE.TubeGeometry(curve, 24, fl ? 0.026 : 0.019, 10, false); { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 11) / 24, sc = 1 - 0.35 * u; const c = curve.getPoint(Math.min(1, u)); p.setXYZ(i, c.x + (p.getX(i) - c.x) * sc, c.y + (p.getY(i) - c.y) * sc, c.z + (p.getZ(i) - c.z) * sc); } tg.computeVertexNormals(); }
    const tailCol = (x, y, z) => coat('tail')(x * 8, y, z * 3 + y * 3);
    tail.add(Ti.fur(tg, tailCol, { shells: fl ? 9 : 6, len: fl ? 0.035 : L, droop: fl ? 0.8 : 0.2, rep: [4, 16] }));
    this.g.scale.setScalar(1.05);
  }
  setPose(dt) {
    // 0 = stehen/gehen, 1 = sitzen, 2 = liegen
    const tgt = this.state === 'sit' || this.state === 'pet' ? 1 : this.state === 'lie' ? 2 : 0; this.pose += (tgt - this.pose) * Math.min(1, dt * 4);
    const s = clamp(this.pose, 0, 1), l = clamp(this.pose - 1, 0, 1);
    this.body.rotation.x = -0.55 * s * (1 - l); this.body.position.y = 0.25 - 0.08 * s + (-0.09 + 0.08) * l - 0.08 * l; this.body.position.z = -0.05 * s * (1 - l);
    this.head.rotation.x = 0.45 * s * (1 - l) + (this.state === 'pet' ? Math.sin(this.t * 2) * 0.12 - 0.15 : 0);
    this.legs.forEach(lg => { if (lg.front) lg.hip.rotation.x = 0.55 * s * (1 - l) - 1.35 * l; else lg.hip.rotation.x = -1.2 * s * (1 - l) - 1.4 * l; });
  }
  update(dt) {
    this.t += dt; const p = this.g.position;
    this.blink = (this.blink == null ? 3 : this.blink) - dt; const closed = this.blink < 0.15 || this.state === 'pet'; this.lids.forEach(l => l.visible = closed); if (this.blink < 0) this.blink = rand(2, 6);
    this.tail.rotation.z = Math.sin(this.t * (this.state === 'walk' ? 2.2 : 0.8)) * (this.state === 'lie' ? 0.15 : 0.35); this.tail.rotation.x = this.state === 'walk' ? -0.9 : this.state === 'lie' ? 0.7 : 0.2;
    if (this.state === 'walk') {
      const dx = this.target.x - p.x, dz = this.target.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { this.state = Math.random() < 0.45 ? 'sit' : Math.random() < 0.6 ? 'lie' : 'idle'; this.wait = rand(5, 18); }
      else { const h = Math.atan2(dx, dz); this.g.rotation.y += angDiff(this.g.rotation.y, h) * Math.min(1, dt * 4); const sp = 0.75; p.x += Math.sin(this.g.rotation.y) * sp * dt; p.z += Math.cos(this.g.rotation.y) * sp * dt; World.collide(p, 0.25);
        this.walkPh = (this.walkPh || 0) + dt * 7.5; this.legs.forEach((lg, i) => lg.hip.rotation.x = Math.sin(this.walkPh + [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5][i]) * 0.45); this.body.position.y = 0.25 + Math.abs(Math.sin(this.walkPh)) * 0.006; this.body.rotation.x = 0; this.pose = 0; return; }
    } else if (this.state === 'pet') { this.wait -= dt; if (this.wait <= 0) { this.state = 'sit'; this.wait = rand(4, 10); } }
    else { this.wait -= dt; if (this.wait <= 0) { this.target = pick(Ti.CAT_SPOTS).clone().add(V(rand(-3, 3), rand(-3, 3))); this.state = 'walk'; } }
    this.setPose(dt);
  }
}

// =====================================================================
// STÄLLE: Meerschweinchen-Villa & Kaninchen-Palast
// =====================================================================
Ti.wood = (col) => stdMat(col, { map: TEX.planks, roughness: 0.85 });
Ti.meshTex = () => _texCache.wire || (_texCache.wire = (() => { const c = mkCanvas(64, 64), x = c.getContext('2d'); x.clearRect(0, 0, 64, 64); x.strokeStyle = '#d8dadf'; x.lineWidth = 2.2; for (let i = 0; i <= 64; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } return canvasTexture(c); })());
// Gehege-Zaun: Pfosten, Querlatten oben/unten, Drahtgitter, Kollision
Ti.pen = function (R, h, postCol, g, gx) {
  const post = Ti.wood(postCol), wireM = new THREE.MeshStandardMaterial({ map: Ti.meshTex(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, metalness: 0.5, roughness: 0.4 });
  const side = (ax, fixed, a, b) => { const len = b - a, n = Math.max(2, Math.round(len / 1.3));
    for (let i = 0; i <= n; i++) { const t = lerp(a, b, i / n); const x = ax === 'x' ? t : fixed, z = ax === 'x' ? fixed : t; bx(0.1, h + 0.08, 0.1, post, x, (h + 0.08) / 2, z, g); mesh(new THREE.ConeGeometry(0.08, 0.08, 4), post, g, x, h + 0.12, z, false).rotation.y = Math.PI / 4; }
    for (const y of [0.06, h]) { const r = bx(ax === 'x' ? len : 0.06, 0.07, ax === 'x' ? 0.06 : len, post, ax === 'x' ? (a + b) / 2 : fixed, y, ax === 'x' ? fixed : (a + b) / 2, g); }
    const w = mesh(new THREE.PlaneGeometry(len, h - 0.06), wireM, g, ax === 'x' ? (a + b) / 2 : fixed, h / 2 + 0.03, ax === 'x' ? fixed : (a + b) / 2, false); if (ax === 'z') w.rotation.y = Math.PI / 2;
    scaleUV(w.geometry, len * 5, (h - 0.06) * 5);
    if (ax === 'x') addCol(a, fixed - 0.1, b, fixed + 0.1); else addCol(fixed - 0.1, a, fixed + 0.1, b); };
  if (gx == null) side('x', R.z1, R.x1, R.x2);
  else { // Tür zum Reingehen (geht von selbst auf, wenn du davor stehst)
    side('x', R.z1, R.x1, gx - 0.65); side('x', R.z1, gx + 0.65, R.x2);
    const pv = new THREE.Group(); pv.position.set(gx - 0.62, 0, R.z1); g.add(pv);
    bx(1.22, 0.06, 0.05, post, 0.61, 0.08, 0, pv); bx(1.22, 0.06, 0.05, post, 0.61, h, 0, pv); bx(0.06, h, 0.05, post, 0.03, h / 2, 0, pv); bx(0.06, h, 0.05, post, 1.19, h / 2, 0, pv);
    const dg = bx(0.05, Math.hypot(1.1, h - 0.1), 0.04, post, 0.61, h / 2 + 0.04, 0, pv); dg.rotation.z = Math.atan2(1.1, h - 0.1);
    const w = mesh(new THREE.PlaneGeometry(1.12, h - 0.1), wireM, pv, 0.61, h / 2 + 0.04, 0, false); scaleUV(w.geometry, 1.12 * 5, (h - 0.1) * 5);
    mesh(new THREE.SphereGeometry(0.035, 8, 6), stdMat('#c0c0c0', { metalness: 0.8 }), pv, 1.14, h * 0.6, -0.05, false);
    (Ti.gates = Ti.gates || []).push({ pv, x: gx, z: R.z1, a: 0 }); }
  side('x', R.z2, R.x1, R.x2); side('z', R.x1, R.z1, R.z2); side('z', R.x2, R.z1, R.z2);
};
Ti.window = function (g, x, y, z, w, h, rotY, frameCol) {
  const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = rotY || 0; g.add(f); const fm = stdMat(frameCol || '#ffffff');
  mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ color: '#9fd4ff', roughness: 0.05, transmission: 0, opacity: 0.55, transparent: true }), f, 0, 0, 0.012, false);
  bx(w + 0.06, 0.04, 0.04, fm, 0, h / 2, 0.02, f); bx(w + 0.06, 0.04, 0.04, fm, 0, -h / 2, 0.02, f); bx(0.04, h, 0.04, fm, -w / 2, 0, 0.02, f); bx(0.04, h, 0.04, fm, w / 2, 0, 0.02, f); bx(0.025, h, 0.03, fm, 0, 0, 0.022, f); bx(w, 0.025, 0.03, fm, 0, 0, 0.022, f);
  // Blumenkasten mit Blüten
  bx(w + 0.1, 0.1, 0.12, stdMat('#8b5a2b', { map: TEX.planks }), 0, -h / 2 - 0.07, 0.07, f);
  for (let i = 0; i < 7; i++) { mesh(new THREE.SphereGeometry(0.03, 6, 5), stdMat(pick(['#ff5fa2', '#ffd23f', '#ffffff', '#ff8c2a', '#9b5cff'])), f, lerp(-w / 2, w / 2, i / 6), -h / 2 + 0.02, 0.08, false); mesh(new THREE.SphereGeometry(0.035, 6, 5), stdMat('#4c9a3c'), f, lerp(-w / 2, w / 2, (i + 0.5) / 7), -h / 2 - 0.01, 0.07, false); }
};
Ti.roof = function (g, x, y, z, w, d, rise, col, ridge) { // Satteldach mit Ziegeln, First entlang x
  const rm = stdMat(col, { map: TEX.roof, roughness: 0.75 }), half = d / 2 + 0.12, sl = Math.hypot(half, rise), a = Math.atan2(rise, half);
  for (const s of [1, -1]) { const r = bx(w + 0.25, 0.05, sl, rm, x, y + rise / 2, z + s * half / 2, g); r.rotation.x = s * a; }
  bx(w + 0.3, 0.07, 0.09, stdMat(ridge || shade(col, -0.2)), x, y + rise + 0.02, z, g);
  // Giebeldreiecke
  const sh = new THREE.Shape(); sh.moveTo(-d / 2, 0); sh.lineTo(d / 2, 0); sh.lineTo(0, rise); sh.closePath();
  for (const s of [1, -1]) { const tri = mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: '#fff6ee', map: TEX.planks, side: THREE.DoubleSide }), g, x + s * w / 2, y, z); tri.rotation.y = Math.PI / 2; }
};
Ti.hut = function (g, x, z, rot, col, s = 1) { // kleines Holzhäuschen mit Rundbogen-Eingang
  const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = rot; h.scale.setScalar(s); g.add(h); const w = Ti.wood(col);
  bx(0.7, 0.04, 0.5, w, 0, 0.36, 0, h); bx(0.04, 0.34, 0.5, w, -0.33, 0.17, 0, h); bx(0.04, 0.34, 0.5, w, 0.33, 0.17, 0, h); bx(0.7, 0.34, 0.04, w, 0, 0.17, -0.23, h);
  bx(0.2, 0.34, 0.04, w, -0.25, 0.17, 0.23, h); bx(0.2, 0.34, 0.04, w, 0.25, 0.17, 0.23, h); bx(0.32, 0.1, 0.04, w, 0, 0.29, 0.23, h);
  for (const sx of [1, -1]) { const r = bx(0.45, 0.04, 0.66, stdMat('#c8553d', { map: TEX.roof }), sx * 0.19, 0.45, 0, h); r.rotation.z = -sx * 0.45; }
  return h;
};
Ti.tunnel = function (g, x, z, rot, len, r, col) {
  const t = mesh(new THREE.CylinderGeometry(r, r, len, 16, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: col, map: TEX.planks, side: THREE.DoubleSide, roughness: 0.9 }), g, x, 0, z);
  t.rotation.set(0, rot, Math.PI / 2); t.rotation.order = 'YXZ'; t.rotation.x = 0; t.rotation.z = Math.PI / 2; const w = new THREE.Group(); w.position.set(x, 0, z); w.rotation.y = rot; g.add(w); g.remove(t); w.add(t); t.position.set(0, 0, 0); t.rotation.set(0, 0, Math.PI / 2); return w;
};
Ti.bowl = function (g, x, z, col) { const b = new THREE.Group(); b.position.set(x, 0, z); g.add(b); mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.06, 18), stdMat(col, { roughness: 0.25, metalness: 0.05 }), b, 0, 0.03, 0); mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.01, 16), stdMat(shade(col, -0.15)), b, 0, 0.058, 0, false); b.food = new THREE.Group(); b.add(b.food); return b; };
Ti.veg = function (bowl, kinds) { const f = bowl.food; while (f.children.length) f.remove(f.children[0]);
  kinds.forEach((k, i) => { const a = i * 2.1, r = 0.05; const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (k === 'gurke') { const m = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.012, 12), stdMat('#cfe8a0'), f, x, 0.07, z, false); mesh(new THREE.TorusGeometry(0.025, 0.004, 4, 14), stdMat('#3c7d2e'), m, 0, 0, 0, false).rotation.x = Math.PI / 2; }
    else if (k === 'paprika') { const m = mesh(new THREE.SphereGeometry(0.03, 10, 8, 0, Math.PI), stdMat('#e63946', { roughness: 0.3 }), f, x, 0.07, z, false); m.rotation.x = -Math.PI / 2; }
    else if (k === 'moehre') { const m = mesh(new THREE.ConeGeometry(0.014, 0.09, 8), stdMat('#ff8c2a'), f, x, 0.075, z, false); m.rotation.z = Math.PI / 2; mesh(new THREE.ConeGeometry(0.01, 0.04, 5), stdMat('#3cb84a'), m, 0, 0.06, 0, false); }
    else if (k === 'salat' || k === 'loewenzahn' || k === 'gruen') { for (let j = 0; j < 3; j++) { const m = mesh(new THREE.SphereGeometry(0.03, 8, 6), stdMat(k === 'salat' ? '#8fd16a' : '#4c9a3c', { side: THREE.DoubleSide }), f, x + rand(-0.02, 0.02), 0.07, z + rand(-0.02, 0.02), false); m.scale.set(1, 0.25, 1.4); m.rotation.y = rand(6); } if (k === 'loewenzahn') mesh(new THREE.SphereGeometry(0.014, 8, 6), stdMat('#ffd23f'), f, x, 0.085, z, false); }
    else if (k === 'apfel') mesh(new THREE.SphereGeometry(0.024, 10, 8), stdMat('#d93a3a', { roughness: 0.3 }), f, x, 0.075, z, false);
  }); };
Ti.hayRack = function (g, x, z, rot) { const r = new THREE.Group(); r.position.set(x, 0, z); r.rotation.y = rot; g.add(r); const w = Ti.wood('#a0703f');
  bx(0.7, 0.05, 0.3, w, 0, 0.06, 0, r); bx(0.05, 0.5, 0.3, w, -0.33, 0.27, 0, r); bx(0.05, 0.5, 0.3, w, 0.33, 0.27, 0, r); const rf = bx(0.75, 0.04, 0.36, stdMat('#c8553d', { map: TEX.roof }), 0, 0.54, 0, r);
  for (let i = 0; i < 7; i++) { mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.4, 5), stdMat('#d8d8d8', { metalness: 0.6 }), r, lerp(-0.28, 0.28, i / 6), 0.3, 0.12, false); }
  r.hay = mesh(new THREE.SphereGeometry(0.28, 10, 8), stdMat('#d9c27a', { map: TEX.straw }), r, 0, 0.25, 0); r.hay.scale.set(1.05, 0.6, 0.45); return r; };
Ti.bottle = function (g, x, y, z, rot) { const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = rot; g.add(b);
  mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 14), new THREE.MeshPhysicalMaterial({ color: '#e8f6ff', roughness: 0.05, transparent: true, opacity: 0.45 }), b, 0, 0, 0, false);
  b.water = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 12), new THREE.MeshStandardMaterial({ color: '#6fc3ff', transparent: true, opacity: 0.7 }), b, 0, -0.015, 0, false); b.water.geometry.translate(0, 0.1, 0); b.water.position.y = -0.115;
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), stdMat('#3cb84a'), b, 0, 0.13, 0, false); mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.1, 6), stdMat('#c0c0c0', { metalness: 0.8 }), b, 0, -0.16, 0, false).rotation.x = 0.4; return b; };
Ti.dirt = function (g, x, z) { const d = new THREE.Group(); d.position.set(x, 0, z); g.add(d); mesh(new THREE.CircleGeometry(0.18, 12), stdMat('#b8a06a', { roughness: 1 }), d, 0, 0.012, 0, false).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 5; i++) mesh(new THREE.CapsuleGeometry(0.008, 0.014, 2, 5), stdMat('#3a2a1c'), d, rand(-0.1, 0.1), 0.02, rand(-0.1, 0.1), false).rotation.set(Math.PI / 2, 0, rand(6)); return d; };

Ti.buildGP = function (scene) {
  const R = Ti.GP, g = new THREE.Group(); scene.add(g); Ti.gpG = g; const cx = (R.x1 + R.x2) / 2, cz = (R.z1 + R.z2) / 2;
  flat(R.x1 + 0.1, R.z1 + 0.1, R.x2 - 0.1, R.z2 - 0.1, stdMat('#8ccf68', { map: TEX.grass }), 0.015, 4, false);
  Ti.pen(R, 0.62, '#f6efe6', g, cx); Ti.gpGate = { x: cx, z: R.z1 };
  // Die Villa: zwei Stockwerke, weiß mit rosa Fensterläden, rotes Ziegeldach, Balkon und Rampe
  const vx = cx, vz = R.z2 - 1.3, W = 3.4, D = 1.6, H1 = 0.6, H2 = 0.55;
  const wall = new THREE.MeshStandardMaterial({ color: '#fff6ee', map: TEX.planks, roughness: 0.8 }), trim = stdMat('#ff8fbf'), base = Ti.wood('#a0703f');
  flat(vx - W / 2 - 0.2, vz - D / 2 - 0.4, vx + W / 2 + 0.2, vz + D / 2 + 0.2, stdMat('#e8d29c', { map: TEX.straw }), 0.03, 2, false);
  bx(W, 0.08, D, base, vx, 0.04, vz, g); // Bodenplatte
  bx(W, H1, 0.06, wall, vx, H1 / 2, vz + D / 2, g); bx(0.06, H1 + H2, D, wall, vx - W / 2, (H1 + H2) / 2, vz, g); bx(0.06, H1 + H2, D, wall, vx + W / 2, (H1 + H2) / 2, vz, g);
  // Erdgeschoss vorne: drei Rundbogen-Eingänge
  for (let i = 0; i < 4; i++) bx(i === 0 || i === 3 ? 0.35 : 0.5, H1, 0.06, wall, vx - W / 2 + [0.175, 1.2, 2.2, 3.225][i], H1 / 2, vz - D / 2, g);
  bx(W, 0.12, 0.07, wall, vx, H1 - 0.06, vz - D / 2, g);
  for (const ox of [-0.85, 0.15]) { const arch = mesh(new THREE.TorusGeometry(0.25, 0.035, 6, 14, Math.PI), trim, g, vx + ox + 0.35, H1 - 0.25, vz - D / 2 - 0.035, false); }
  bx(W, 0.06, D, base, vx, H1, vz, g); // Zwischenboden
  bx(W, H2, 0.06, wall, vx, H1 + H2 / 2, vz + D / 2, g);
  bx(1.1, H2, 0.06, wall, vx - W / 2 + 0.55, H1 + H2 / 2, vz - D / 2, g); bx(1.4, H2, 0.06, wall, vx + W / 2 - 0.7, H1 + H2 / 2, vz - D / 2, g); // Obergeschoss mit Tür zum Balkon
  bx(0.9, 0.1, 0.07, wall, vx - 0.05, H1 + H2 - 0.05, vz - D / 2, g);
  Ti.window(g, vx - W / 2 + 0.55, H1 + H2 / 2 + 0.03, vz - D / 2 - 0.03, 0.42, 0.3, Math.PI, '#ffffff'); Ti.window(g, vx + W / 2 - 0.7, H1 + H2 / 2 + 0.03, vz - D / 2 - 0.03, 0.42, 0.3, Math.PI, '#ffffff');
  for (const sx of [-1, 1]) for (const wx of [vx - W / 2 + 0.55, vx + W / 2 - 0.7]) { const sh = bx(0.12, 0.32, 0.025, trim, wx + sx * 0.3, H1 + H2 / 2 + 0.03, vz - D / 2 - 0.05, g); }
  Ti.roof(g, vx, H1 + H2, vz, W, D, 0.75, '#d9534f');
  // Balkon mit Geländer und Rampe nach unten
  bx(1.0, 0.05, 0.6, base, vx - 0.05, H1, vz - D / 2 - 0.32, g);
  for (let i = 0; i <= 6; i++) bx(0.03, 0.2, 0.03, stdMat('#ffffff'), vx - 0.55 + i / 6 * 1.0, H1 + 0.12, vz - D / 2 - 0.6, g); bx(1.04, 0.035, 0.04, trim, vx - 0.05, H1 + 0.22, vz - D / 2 - 0.6, g);
  { const rp = new THREE.Group(); rp.position.set(vx + 0.45, 0, vz - D / 2 - 0.35); g.add(rp); const len = 1.25, a = Math.asin(H1 / len); const pl = bx(0.3, 0.035, len, base, 0, H1 / 2, -Math.cos(a) * len / 2 + 0.05, rp); pl.rotation.x = -a;
    rp.rotation.y = -Math.PI / 2 + 0.0; rp.position.x = vx + 0.45 + Math.cos(a) * len / 2; for (let k = 1; k < 7; k++) { const sl = bx(0.3, 0.02, 0.02, base, 0, H1 * (1 - k / 7) + 0.03, -Math.cos(a) * len * k / 7 + 0.05, rp); } }
  { const sign = makeSign('🐹 Meerschweinchen-Villa', { w: 1.6, h: 0.32, y: 0.1, posts: false, bg: '#ffd6e8', fg: '#7a2a4a', border: '#ff8fbf' }); sign.position.set(vx, H1 + H2 + 0.38, vz - D / 2 - 0.42); sign.rotation.y = Math.PI; g.add(sign); }
  // Ausstattung im Freigehege
  Ti.hut(g, R.x1 + 1.1, R.z1 + 1.3, 0.4, '#d9a066', 0.9); Ti.hut(g, R.x2 - 1.1, R.z1 + 1.6, -0.5, '#f0e2c8', 0.85);
  Ti.tunnel(g, cx - 2.3, cz + 0.2, 0.6, 1.1, 0.17, '#c49a62'); Ti.tunnel(g, cx + 2.6, cz + 0.6, -0.3, 0.9, 0.16, '#9b7a52');
  { const br = new THREE.Group(); br.position.set(cx + 0.6, 0, cz - 2.2); g.add(br); for (let i = 0; i < 9; i++) { const u = i / 8, a = (u - 0.5) * 2.4; bx(0.12, 0.035, 0.45, Ti.wood('#b07d4a'), (u - 0.5) * 1.0, Math.cos(a / 2) * 0.22 - 0.02, 0, br).rotation.z = -a * 0.35; } }
  addCol(vx - W / 2, vz - D / 2, vx + W / 2, vz + D / 2);
  Ti.gpRack = Ti.hayRack(g, vx - W / 2 - 0.55, vz - 0.2, Math.PI / 2);
  Ti.gpBowls = [Ti.bowl(g, cx - 0.8, cz - 0.3, '#ff8fbf'), Ti.bowl(g, cx - 0.35, cz - 0.6, '#8fd3ff')];
  Ti.gpBottle = Ti.bottle(g, R.x2 - 0.12, 0.42, cz + 1.0, -Math.PI / 2);
  Ti.gpDirt = [[vx - 1.1, vz - 0.95], [vx + 0.4, vz - 1.0], [vx + 1.3, vz - 0.85], [R.x1 + 1.9, R.z1 + 2.1], [cx + 1.5, cz - 1.0]].map(([x, z]) => Ti.dirt(g, x, z));
  // Ein Häuschen-Bereich soll nicht durchlaufen werden
  Ti.gpAvoid = (x, z) => (x > vx - W / 2 - 0.3 && x < vx + W / 2 + 0.3 && z > vz - D / 2 - 0.2) || dist2(x, z, Ti.gpRack.position.x, Ti.gpRack.position.z) < 0.6;
  Ti.gpSpot = V(cx, R.z1 - 1.2);
  for (let i = 0; i < Ti.GP_DATA.length; i++) { const a = new GuineaPig(Ti.GP_DATA[i], i * 7.3); let k = 0; do { a.g.position.set(rand(R.x1 + 1, R.x2 - 1), 0.02, rand(R.z1 + 1, vz - 1.4)); } while (Ti.gpAvoid(a.g.position.x, a.g.position.z) && ++k < 12); a.g.rotation.y = rand(6.28); g.add(a.g); Ti.gp.push(a); }
};
Ti.buildRB = function (scene) {
  const R = Ti.RB, g = new THREE.Group(); scene.add(g); Ti.rbG = g; const cx = (R.x1 + R.x2) / 2, cz = (R.z1 + R.z2) / 2;
  flat(R.x1 + 0.1, R.z1 + 0.1, R.x2 - 0.1, R.z2 - 0.1, stdMat('#86c95f', { map: TEX.grass }), 0.015, 4, false);
  Ti.pen(R, 1.05, '#7a5a3a', g, cx - 1.5); Ti.rbGate = { x: cx - 1.5, z: R.z1 };
  // Der Palast: Stelzenhaus mit zwei Etagen, grünem Dach, Ausguck-Turm und Rampe
  const px = cx + 1.0, pz = R.z2 - 1.6, W = 3.8, D = 1.9, legH = 0.6, H = 0.85;
  const wall = new THREE.MeshStandardMaterial({ color: '#f4ead8', map: TEX.planks, roughness: 0.8 }), dark = Ti.wood('#6b4a2e'), trim = stdMat('#3d8f5a');
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]]) bx(0.12, legH, 0.12, dark, px + sx * (W / 2 - 0.08), legH / 2, pz + sz * (D / 2 - 0.08), g);
  bx(W, 0.08, D, dark, px, legH, pz, g);
  bx(W, H, 0.06, wall, px, legH + H / 2, pz + D / 2, g); bx(0.06, H, D, wall, px - W / 2, legH + H / 2, pz, g); bx(0.06, H, D, wall, px + W / 2, legH + H / 2, pz, g);
  // Vorderseite: links Holz mit Fenster und Tür, rechts großes Gitterfenster
  bx(1.7, H, 0.06, wall, px - W / 2 + 0.85, legH + H / 2, pz - D / 2, g);
  { const gm = new THREE.MeshStandardMaterial({ map: Ti.meshTex(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, metalness: 0.5 }); const pane = mesh(new THREE.PlaneGeometry(2.0, H - 0.14), gm, g, px + W / 2 - 1.05, legH + H / 2, pz - D / 2, false); scaleUV(pane.geometry, 10, 4);
    bx(2.1, 0.07, 0.08, trim, px + W / 2 - 1.05, legH + H - 0.035, pz - D / 2, g); bx(2.1, 0.07, 0.08, trim, px + W / 2 - 1.05, legH + 0.035, pz - D / 2, g); bx(0.07, H, 0.08, trim, px + W / 2 - 2.07, legH + H / 2, pz - D / 2, g); bx(0.07, H, 0.08, trim, px + W / 2 - 0.035, legH + H / 2, pz - D / 2, g); }
  Ti.window(g, px - W / 2 + 0.5, legH + H / 2 + 0.08, pz - D / 2 - 0.03, 0.4, 0.34, Math.PI, '#3d8f5a');
  { const door = mesh(new THREE.CircleGeometry(0.2, 16, 0, Math.PI), stdMat('#2a1d14'), g, px - W / 2 + 1.3, legH + 0.04, pz - D / 2 - 0.035, false); door.rotation.y = Math.PI; bx(0.4, 0.04, 0.04, trim, px - W / 2 + 1.3, legH + 0.03, pz - D / 2 - 0.04, g); }
  Ti.roof(g, px, legH + H, pz, W, D, 0.9, '#4f8a5b', '#2f6a3b');
  // Turm mit Aussichtsplattform links
  { const tx = R.x1 + 1.4, tz = R.z2 - 1.4; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) bx(0.1, 1.2, 0.1, dark, tx + sx * 0.45, 0.6, tz + sz * 0.45, g);
    bx(1.05, 0.06, 1.05, dark, tx, 0.9, tz, g); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const r = bx(1.0, 0.05, 0.05, trim, tx + Math.sin(a) * 0.5, 1.15, tz + Math.cos(a) * 0.5, g); r.rotation.y = a; }
    const cone = mesh(new THREE.ConeGeometry(0.8, 0.6, 4), stdMat('#4f8a5b', { map: TEX.roof }), g, tx, 1.55, tz); cone.rotation.y = Math.PI / 4; mesh(new THREE.ConeGeometry(0.02, 0.3, 4), stdMat('#ffd23f'), g, tx, 1.95, tz, false);
    // Treppe zum Turm
    for (let k = 0; k < 5; k++) bx(0.5, 0.06, 0.25, Ti.wood('#b07d4a'), tx + 0.9 + k * 0.0, 0.17 * (k + 1) - 0.02, tz - 0.55 - (4 - k) * 0.24 + 0.0, g); }
  // Rampe vom Palast
  { const rp = new THREE.Group(); rp.position.set(px - W / 2 + 1.3, 0, pz - D / 2 - 0.05); g.add(rp); const len = 1.5, a = Math.asin(legH / len); const pl = bx(0.36, 0.04, len, Ti.wood('#b07d4a'), 0, legH / 2 + 0.02, -Math.cos(a) * len / 2, rp); pl.rotation.x = -a;
    for (let k = 1; k < 8; k++) bx(0.36, 0.025, 0.025, Ti.wood('#6b4a2e'), 0, legH * (1 - k / 8) + 0.05, -Math.cos(a) * len * k / 8, rp); }
  { const sign = makeSign('🐰 Kaninchen-Palast', { w: 1.8, h: 0.34, y: 0.1, posts: false, bg: '#dff5e2', fg: '#1f5a33', border: '#3d8f5a' }); sign.position.set(px, legH + H + 0.42, pz - D / 2 - 0.5); sign.rotation.y = Math.PI; g.add(sign); }
  // Buddelkiste, Weidentunnel, Holzplattformen, Heuraufe, Wassernapf
  { const sb = new THREE.Group(); sb.position.set(R.x2 - 1.6, 0, R.z1 + 1.8); g.add(sb); const w = Ti.wood('#a0703f'); bx(1.3, 0.22, 0.06, w, 0, 0.11, -0.6, sb); bx(1.3, 0.22, 0.06, w, 0, 0.11, 0.6, sb); bx(0.06, 0.22, 1.2, w, -0.65, 0.11, 0, sb); bx(0.06, 0.22, 1.2, w, 0.65, 0.11, 0, sb);
    mesh(new THREE.BoxGeometry(1.24, 0.16, 1.14), stdMat('#e4c491', { map: TEX.sand }), sb, 0, 0.08, 0); for (let i = 0; i < 4; i++) mesh(new THREE.SphereGeometry(0.1, 8, 6), stdMat('#d6b47e'), sb, rand(-0.4, 0.4), 0.16, rand(-0.4, 0.4), false).scale.y = 0.4; }
  { const wt = new THREE.Group(); wt.position.set(cx - 1.5, 0, cz - 1.8); wt.rotation.y = 0.5; g.add(wt); const wm = stdMat('#9b7a52', { roughness: 1 }); for (let i = 0; i < 7; i++) { const ar = mesh(new THREE.TorusGeometry(0.32, 0.025, 5, 14, Math.PI), wm, wt, 0, 0, (i - 3) * 0.2, false); }
    for (let k = 0; k < 9; k++) { const a = k / 8 * Math.PI; const rod = mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.3, 4), wm, wt, Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0, false); rod.rotation.x = Math.PI / 2; } }
  for (const [x, z, h] of [[cx + 2.6, cz - 2.0, 0.25], [cx + 3.4, cz - 1.4, 0.45], [cx + 2.2, cz - 0.6, 0.15]]) bx(0.7, h, 0.7, Ti.wood('#c49a62'), x, h / 2, z, g);
  addCol(px - W / 2, pz - D / 2, px + W / 2, pz + D / 2);
  Ti.rbRack = Ti.hayRack(g, R.x1 + 0.55, cz - 1.5, Math.PI / 2);
  Ti.rbBowls = [Ti.bowl(g, cx - 0.2, cz - 3.2, '#ffd23f'), Ti.bowl(g, cx + 0.3, cz - 3.4, '#7fe0c4')];
  Ti.rbBottle = Ti.bottle(g, R.x2 - 0.12, 0.55, cz - 1.0, -Math.PI / 2);
  Ti.rbDirt = [[px - 1.2, pz - 1.4], [px + 0.6, pz - 1.3], [cx - 3, cz + 1], [cx + 1, cz - 1.2], [R.x1 + 2.4, R.z1 + 2]].map(([x, z]) => Ti.dirt(g, x, z));
  Ti.rbAvoid = (x, z) => (x > px - W / 2 - 0.2 && x < px + W / 2 + 0.2 && z > pz - D / 2 - 0.3) || (x < R.x1 + 2.2 && z > R.z2 - 2.4) || (x > R.x2 - 2.4 && z < R.z1 + 2.6) || (x > cx + 1.8 && x < cx + 3.9 && z > cz - 2.5 && z < cz - 0.2);
  Ti.rbSpot = V(cx, R.z1 - 1.2);
  for (let i = 0; i < Ti.RB_DATA.length; i++) { const a = new Rabbit(Ti.RB_DATA[i], i * 5.1 + 2); let k = 0; do { a.g.position.set(rand(R.x1 + 1, R.x2 - 1), 0.02, rand(R.z1 + 1, pz - 1.6)); } while (Ti.rbAvoid(a.g.position.x, a.g.position.z) && ++k < 12); a.g.rotation.y = rand(6.28); g.add(a.g); Ti.rb.push(a); }
};
Ti.build = function (scene) {
  if (Ti.built) return; Ti.built = true;
  // Weg von der Hofeinfahrt zu den Tieren
  flat(-34, 64.2, -5, 65.8, stdMat('#c4b59a', { map: TEX.gravel }), 0.025, 4, false);
  Ti.buildGP(scene); Ti.buildRB(scene); try { Mist.buildCorner(scene); } catch (e) { console.error('Gerätecke', e); }
  Ti.CAT_DATA.forEach((d, i) => { const c = new Cat(d, i * 3.7 + 1); c.g.position.copy(Ti.CAT_SPOTS[i * 3 % Ti.CAT_SPOTS.length]); c.g.rotation.y = rand(6.28); c.state = i % 2 ? 'lie' : 'sit'; scene.add(c.g); Ti.cats.push(c); });
};

// =====================================================================
// Bewegung, Sichtbarkeit (Fell nur in der Nähe, spart Rechenzeit)
// =====================================================================
Ti.update = function (dt, focus) {
  if (!Ti.built) return; Ti.t += dt; const fx = focus.x, fz = focus.z;
  const show = (o, p, far) => { const d = dist2(p.x, p.z, fx, fz); const vis = d < far; if (o.g.visible !== vis) o.g.visible = vis; if (vis) { const sh = d < 22; if (o._sh !== sh) { o._sh = sh; Ti.setShells(o.g, sh); } } return vis; };
  const gpNear = dist2(-43.5, 73, fx, fz) < 60, rbNear = dist2(-28.5, 73.5, fx, fz) < 60; Ti.near = dist2(-43.5, 73, fx, fz) < 10;
  (Ti.gates || []).forEach(G2 => { const pp = Game.player.pos, open = dist2(pp.x, pp.z, G2.x, G2.z) < 2.4 && Game.player.mode === 'walk'; G2.a += ((open ? -1.75 : 0) - G2.a) * Math.min(1, dt * 5); G2.pv.rotation.y = G2.a; });
  Ti.gp.forEach(a => { if (a === Ti.held) return; if (gpNear && show(a, a.g.position.clone().add(Ti.gpG.position), 45)) a.update(dt, Ti.GP, Ti.gpAvoid); });
  Ti.rb.forEach(a => { if (a === Ti.held) return; if (rbNear && show(a, a.g.position, 45)) a.update(dt, Ti.RB, Ti.rbAvoid); });
  Ti.cats.forEach(c => { if (show(c, c.g.position, 55)) c.update(dt); });
  // Hof-Ansicht des Tierbereichs: Heu, Wasser, Schmutz, Futter zeigen den Pflegezustand
  const f = Game.f || {};
  if (Ti.gpRack) { Ti.gpRack.hay.visible = !!f.meeriHay || !!f.meeri; Ti.gpBottle.water.scale.y = f.meeriWater || f.meeri ? 1 : 0.2; Ti.gpDirt.forEach(d => d.visible = !f.meeriClean && !f.meeri); }
  if (Ti.rbRack) { Ti.rbRack.hay.visible = !!f.haseHay || !!f.hase; Ti.rbBottle.water.scale.y = f.haseWater || f.hase ? 1 : 0.2; Ti.rbDirt.forEach(d => d.visible = !f.haseClean && !f.hase); }
};

// =====================================================================
// Versorgen: ausmisten, Heu, Gemüse (richtig auswählen!), Wasser, kuscheln
// =====================================================================
Ti.FOOD = {
  meeri: { good: [['gurke', '🥒', 'Gurke'], ['paprika', '🫑', 'Paprika (viel Vitamin C!)'], ['moehre', '🥕', 'Möhre'], ['salat', '🥬', 'Romanasalat'], ['loewenzahn', '🌼', 'Löwenzahn']],
    bad: [['schoko', '🍫', 'Schokolade', 'Schokolade ist giftig für Meerschweinchen!'], ['brot', '🍞', 'Brot', 'Brot macht Bauchweh – Meerschweinchen brauchen Heu und Gemüse.'], ['zwiebel', '🧅', 'Zwiebel', 'Zwiebeln sind giftig für Meerschweinchen!'], ['chips', '🥔', 'Chips', 'Chips sind viel zu salzig!']] },
  hase: { good: [['moehre', '🥕', 'Möhre mit Grün'], ['gruen', '🌿', 'Kohlrabiblätter'], ['loewenzahn', '🌼', 'Löwenzahn'], ['salat', '🥬', 'Romanasalat'], ['apfel', '🍎', 'ein Stückchen Apfel']],
    bad: [['schoko', '🍫', 'Schokolade', 'Schokolade ist giftig für Kaninchen!'], ['kuchen', '🍰', 'Kuchen', 'Kuchen ist nichts für Kaninchen – zu viel Zucker!'], ['avocado', '🥑', 'Avocado', 'Avocado ist giftig für Kaninchen!'], ['brot', '🍞', 'Brot', 'Brot ist schlecht für den Kaninchenbauch.']] },
};
Ti.marker = function (p, col = '#ffe07a') { const m = mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false }), Game.scene, p.x, p.y, p.z, false); return m; };
Ti.care = function (kind) {
  if (G.mode !== 'play' || Tasks.cur || UI.modalOpen) return;
  if (Ti.held) { UI.toast(`Setz ${Ti.held.name} erst wieder ab 🐹`); return; }
  if (!Game.f[(kind === 'meeri' ? 'meeri' : 'hase') + 'Clean']) {
    if (!Game.has('schippe') || !Game.has('schubkarre')) { UI.toast('Zum Ausmisten brauchst du 🪏 Schippe, Sack & 🛒 Schubkarre – die findest du in der <b>Gerätecke</b> zwischen den Ställen!', 4500); Game.freeGoal = { p: Mist.cornerP.clone(), t: '🪏 Zur Gerätecke' }; return; }
    if (Game.p.karre && Game.p.karre !== 'leer') { UI.toast(Game.p.karre === 'sack' ? 'Bring erst den vollen Sack zum Komposthaufen! 🌱' : 'Deine Schubkarre ist noch voll – erst am Misthaufen ausleeren!', 3500); return; }
  }
  const gp = kind === 'meeri', f = Game.f, pre = gp ? 'meeri' : 'hase', who = gp ? 'Meerschweinchen' : 'Kaninchen', R = gp ? Ti.GP : Ti.RB;
  const dirt = gp ? Ti.gpDirt : Ti.rbDirt, rack = gp ? Ti.gpRack : Ti.rbRack, bowls = gp ? Ti.gpBowls : Ti.rbBowls, bottle = gp ? Ti.gpBottle : Ti.rbBottle, animals = gp ? Ti.gp : Ti.rb;
  const parentPos = o => o.getWorldPosition(new THREE.Vector3());
  const cam = (p, d = 4.2) => { Game.camTask.target.copy(p); Game.camTask.dist = d; Game.camTask.pitch = 0.85; };
  const center = V((R.x1 + R.x2) / 2, (R.z1 + R.z2) / 2, 0.3);
  const steps = [];
  // 1) ausmisten
  if (!f[pre + 'Clean']) steps.push(next => Mist.small(kind, next));
  // 2) frisches Heu
  steps.push(next => { const m = Ti.marker(parentPos(rack).setY(0.4), '#ffe07a'); Tasks.tapObjects('🌾 Frisches Heu', 'Tippe auf die Heuraufe und füll sie mit duftendem Heu!', [{ obj: m, onTap: () => { Game.scene.remove(m); rack.hay.visible = true; } }], parentPos(rack), () => { f[pre + 'Hay'] = true; next(); }); cam(parentPos(rack), 3.5); });
  // 3) Gemüse richtig aussuchen
  steps.push(next => {
    const F = Ti.FOOD[kind], all = F.good.concat(F.bad).sort(() => Math.random() - 0.5), chosen = [];
    const render = card => { card.querySelector('.mbody').innerHTML = `<p>Was dürfen die ${who} fressen? Such <b>3 gesunde Sachen</b> aus! 🥗</p><div class="items">${all.map(([id, ic, nm]) => `<button class="item ${chosen.includes(id) ? 'on' : ''}" data-v="${id}"><span>${ic}</span>${nm}</button>`).join('')}</div><p class="hint">${chosen.length}/3 ausgesucht</p>`;
      card.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const id = b.dataset.v, bad = F.bad.find(x => x[0] === id);
        if (bad) { UI.sfx('click'); UI.toast(`🙅 ${bad[3]}`, 3500); return; }
        if (!chosen.includes(id)) { chosen.push(id); UI.sfx('ok'); if (gp) Ti.wheek(2); }
        if (chosen.length >= 3) { UI.closeModal(); Ti.veg(bowls[0], chosen.slice(0, 2)); Ti.veg(bowls[1], chosen.slice(1, 3)); f[pre + 'Food'] = true;
          animals.forEach((a, i) => { a.target = parentPos(bowls[i % 2]).add(V(rand(-0.3, 0.3), rand(-0.3, 0.3))); if (a.g.parent !== Game.scene) a.target.sub(a.g.parent.position); a.state = gp ? 'run' : 'hop'; });
          UI.toast(gp ? '🐹 Wiiiek wiiiek! Alle rennen zum Futter!' : '🐰 Alle hoppeln zum Futter!'); setTimeout(next, 900); return; }
        render(card); }); };
    UI.modal({ title: `🥗 Frisches Futter für die ${who}`, wide: true, onOpen: render, buttons: [] });
  });
  // 4) frisches Wasser
  steps.push(next => { const m = Ti.marker(parentPos(bottle), '#6fc3ff'); Tasks.tapObjects('💧 Frisches Wasser', 'Tippe auf die Trinkflasche und füll sie mit frischem Wasser!', [{ obj: m, onTap: () => { Game.scene.remove(m); bottle.water.scale.y = 1; } }], parentPos(bottle), () => { f[pre + 'Water'] = true; next(); }); cam(parentPos(bottle), 3); });
  // 5) kuscheln
  steps.push(next => { const a = pick(animals), m = Ti.marker(parentPos(a.g).setY(0.35), '#ff9ec7'); a.state = 'idle'; a.wait = 99; a.target = null;
    Tasks.tapObjects(`💕 ${a.name} kuscheln`, `Tippe auf ${a.name} und streichel ${gp ? 'es' : 'es'} ganz vorsichtig!`, [{ obj: m, onTap: () => { Game.scene.remove(m); if (gp) { Ti.wheek(4); a.hop = 0.001; } else { a.state = 'idle'; } } }], parentPos(a.g), () => { a.wait = 2; next(); }); cam(parentPos(a.g), 2.2); });
  let i = 0; const run = () => { if (i >= steps.length) return Ti.careDone(kind); const s = steps[i++]; setTimeout(() => s(run), 250); }; run();
};
Ti.careDone = function (kind) {
  const f = Game.f, gp = kind === 'meeri';
  if (gp) { if (!f.meeri) { f.meeri = true; Game.stars(3, '🐹 Die Meerschweinchen sind glücklich und satt!'); } }
  else { if (!f.hase) { f.hase = true; Game.stars(2, '🐰 Die Kaninchen sind glücklich und satt!'); } }
  Game.checkPhase && Game.checkPhase(); UI._actSig = ''; Game.save();
};
Ti.pet = function (kind) {
  const list = kind === 'meeri' ? Ti.gp : Ti.rb, pp = Game.player.pos; let best = list[0], bd = 1e9; list.forEach(a => { const w = a.g.getWorldPosition(new THREE.Vector3()); const d = dist2(w.x, w.z, pp.x, pp.z); if (d < bd) { bd = d; best = a; } });
  Game.player.person.anim = 'rub'; setTimeout(() => { if (Game.player.person.anim === 'rub') Game.player.person.anim = 'idle'; }, 1200);
  if (kind === 'meeri') { Ti.wheek(3); best.hop = 0.001; UI.toast(`🐹 ${best.name} quiekt vor Freude!`); } else { best.state = 'idle'; best.wait = 4; UI.toast(`🐰 ${best.name} schließt genüsslich die Augen.`); }
};
Ti.petCat = function (c) {
  c.state = 'pet'; c.wait = 4.5; c.g.rotation.y = Math.atan2(Game.player.pos.x - c.g.position.x, Game.player.pos.z - c.g.position.z); Ti.purr(4.2);
  Game.player.person.anim = 'rub'; Game.player.person.group.rotation.y = Math.atan2(c.g.position.x - Game.player.pos.x, c.g.position.z - Game.player.pos.z); setTimeout(() => { if (Game.player.person.anim === 'rub') Game.player.person.anim = 'idle'; }, 1500);
  UI.toast(`🐈 ${c.name} schnurrt ganz laut … prrrrr`); if (!Game.f.cat) { Game.f.cat = true; Game.stars(1, `${c.name} hat dich lieb! 🐈`); }
};

// =====================================================================
// Anschlüsse ans Spiel
// =====================================================================
World.zones.tierecke = World.zones.tierecke || { x1: -54, z1: 63, x2: -18, z2: 92 };
Game.FREI.push(
  { id: 'meeri', icon: '🐹', name: 'Zu den Meerschweinchen', where: 'Meerschweinchen-Villa (beim Park)', p: () => Ti.gpSpot ? Ti.gpSpot.clone() : V(-43, 66) },
  { id: 'hasen', icon: '🐰', name: 'Zu den Kaninchen', where: 'Kaninchen-Palast (beim Park)', p: () => Ti.rbSpot ? Ti.rbSpot.clone() : V(-26, 66) },
  { id: 'katzen', icon: '🐈', name: 'Hofkatzen streicheln', where: 'die laufen überall herum', p: () => { const pp = Game.player.pos; let b = Ti.cats[0]; Ti.cats.forEach(c => { if (dist2(c.g.position.x, c.g.position.z, pp.x, pp.z) < dist2(b.g.position.x, b.g.position.z, pp.x, pp.z)) b = c; }); return b ? b.g.position.clone().setY(0) : World.P.spawn.clone(); } });
{
  const _start = Game.start;
  Game.start = function (p, first) { _start(p, first); try { Ti.build(Game.scene); } catch (e) { console.error('Tiere', e); } };
  const _advU = Adv.update; Adv.update = function (dt, focus) { _advU(dt, focus); if (Game.p && !Adv.away()) Ti.update(dt, focus); };
  const _acts = Game.actions;
  Game.actions = function () {
    const A = _acts(); if (!Game.p || Adv.away() || !Ti.built || Game.player.mode !== 'walk' || Game.player.bike) return A;
    const pp = Game.player.pos, f = Game.f, B = [];
    const nearPen = (R, m) => pp.x > R.x1 - m && pp.x < R.x2 + m && pp.z > R.z1 - m && pp.z < R.z2 + m;
    if (nearPen(Ti.GP, 2.5)) { B.push({ icon: '🐹', label: f.meeri ? 'Meerschweinchen nochmal versorgen' : 'Meerschweinchen versorgen', fn: () => Ti.care('meeri'), cls: f.meeri ? '' : 'pink' }); B.push({ icon: '💕', label: 'Meerschweinchen streicheln', fn: () => Ti.pet('meeri') }); }
    if (nearPen(Ti.RB, 2.5)) { B.push({ icon: '🐰', label: f.hase ? 'Kaninchen nochmal versorgen' : 'Kaninchen versorgen', fn: () => Ti.care('hase'), cls: f.hase ? '' : 'pink' }); B.push({ icon: '💕', label: 'Kaninchen streicheln', fn: () => Ti.pet('hase') }); }
    const cat = Ti.cats.find(c => c.g.visible && dist2(c.g.position.x, c.g.position.z, pp.x, pp.z) < 2.3); if (cat) B.push({ icon: '🐈', label: `${cat.name} streicheln`, fn: () => Ti.petCat(cat) });
    return B.concat(A);
  };
  // Meerschweinchen versorgen ist jeden Tag Pflicht
  const _tl = Game.taskList; Game.taskList = function () { const L = _tl(), ph = Game.p.phase; if (Adv.away()) return L; if (ph === 'entspannung' || (ph === 'abend' && !Game.f.meeri) || (ph === 'tag' && Game.f.meeri)) L.splice(Math.max(0, L.length - (ph === 'abend' ? 1 : 0)), 0, ['🐹 Meerschweinchen versorgen', !!Game.f.meeri]); return L; };
  const _goal = Game.goal; Game.goal = function () { const gl = _goal(); if (!Game.p || Adv.away() || Game.player.mode === 'ride' || Game.leadingExtra || Game.teach || Game.freeGoal || Game.f.meeri) return gl; const ph = Game.p.phase;
    if ((ph === 'entspannung' && Game.f.hayIn) || (ph === 'abend' && gl.p == null)) return { p: Ti.gpSpot || V(-43, 66), t: '🐹 Versorg deine Meerschweinchen in der Villa (beim Park)' }; return gl; };
  const _cp = Game.checkPhase; Game.checkPhase = function () { if (Game.p.phase === 'entspannung' && !Game.f.meeri && !Adv.away()) { const f = Game.f; const hb = f.hayIn; f.hayIn = false; try { _cp(); } finally { f.hayIn = hb; } return; } _cp(); };
  const _dc = Game.dayComplete; Game.dayComplete = function () { return _dc() && !!Game.f.meeri; };
  const _map = Game.drawMapBase; Game.drawMapBase = function () { _map(); try { const x = Game.mapBase.getContext('2d'), S = Game.mapS; const R = (a, c) => { x.fillStyle = c; x.fillRect((a.x1 - MAP.x1) * S, (a.z1 - MAP.z1) * S, (a.x2 - a.x1) * S, (a.z2 - a.z1) * S); };
    R(Ti.GP, '#c9f0a8'); R(Ti.RB, '#b5e893'); x.font = `${Math.round(8 * S)}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🐹', (-43.5 - MAP.x1) * S, (73 - MAP.z1) * S); x.fillText('🐰', (-28.5 - MAP.x1) * S, (73.5 - MAP.z1) * S); } catch (e) { } };
}
