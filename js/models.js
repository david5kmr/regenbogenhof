'use strict';
// ===== 3D-Modelle: Pferde, Figuren, Gegenstände =====
const TACK_DEFAULT = { saddle: '#7a4a24', pad: '#ff5fa2', halter: '#9b5cff', rope: '#9b5cff', bridle: '#3a2414', kit: '#3fa9ff', blanket: '#2f7dff' };
const RAINBOW = ['#ff3b3b', '#ff9a2a', '#ffe23b', '#3cd65a', '#2f9bff', '#9b5cff'];
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _DOWN = new THREE.Vector3(0, -1, 0);
function stdMat(color, o = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0 }, o)); }
function mesh(geo, mat, parent, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (shadow) { m.castShadow = true; m.receiveShadow = true; }
  if (parent) parent.add(m); return m;
}
// ---------- Blumen (statt bunter Kugeln): Blütenkopf in Wunschfarbe + grüner Stiel mit Blatt und gelber Mitte ----------
function mergeColored(parts) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  parts.forEach(([geo, color]) => { const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); c.set(color); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); } });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return out;
}
const FLOWER = {
  geo() {
    if (this.head) return this;
    // Blüte: fünf runde Blütenblätter, leicht nach oben gewölbt
    const sh = new THREE.Shape(), N = 30;
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = 0.13 * (0.42 + 0.58 * Math.pow(Math.abs(Math.cos(a * 2.5)), 0.7)); const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) sh.lineTo(x, y); else sh.moveTo(x, y); }
    const hg = new THREE.ShapeGeometry(sh); hg.rotateX(-Math.PI / 2);
    const hp = hg.attributes.position; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), z = hp.getZ(i); hp.setY(i, (x * x + z * z) * 2.4); }
    hg.translate(0, 0.22, 0); hg.computeVertexNormals(); this.head = hg;
    const mid = new THREE.CircleGeometry(0.042, 7); mid.rotateX(-Math.PI / 2); mid.translate(0, 0.228, 0);
    const stem = new THREE.CylinderGeometry(0.011, 0.014, 0.23, 3, 1, true); stem.translate(0, 0.11, 0);
    const leaf = new THREE.CircleGeometry(0.05, 6); leaf.scale(1, 0.42, 1); leaf.rotateX(-1.0); leaf.translate(0.045, 0.08, 0);
    this.rest = mergeColored([[mid, '#ffb52a'], [stem, '#3f9a4c'], [leaf, '#4fae4a']]);
    this.headMats = {}; this.restMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
    return this;
  },
  // Einzelne Blume als Objekt (für Dinge, die sich bewegen: Hindernisse, Blumenstrauß)
  mesh(color, s = 1) {
    const F = this.geo(); const g = new THREE.Group();
    const hm = F.headMats[color] || (F.headMats[color] = new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide }));
    g.add(new THREE.Mesh(F.head, hm), new THREE.Mesh(F.rest, F.restMat)); g.scale.setScalar(s); g.rotation.y = Math.random() * 6.28; return g;
  },
};
function gss(x, m, s) { const d = (x - m) / s; return Math.exp(-d * d); }
function smooth01(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
function disposeTree(o) { o.traverse(n => { if (n.geometry) n.geometry.dispose(); if (n.material) { (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => { if (m.map && m.map !== TEX.planks) m.map.dispose && 0; m.dispose(); }); } }); }

// ---------------- PFERD ----------------
// biegsamer, flacher Riemen (Zügel): Geometrie mit fester Größe, die entlang von Punkten gebogen wird
function flexStrap(n) {
  const g = new THREE.BufferGeometry(); const pos = new Float32Array((n + 1) * 4 * 3), idx = [];
  for (let k = 0; k < n; k++) for (let s = 0; s < 4; s++) { const a = k * 4 + s, b = k * 4 + (s + 1) % 4, c = a + 4, d = b + 4; idx.push(a, c, b, b, c, d); }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
const _bsT = new THREE.Vector3(), _bsS = new THREE.Vector3(), _bsU = new THREE.Vector3(), _bsUp = new THREE.Vector3(0, 1, 0);
function bendStrap(g, pts, w, th) {
  const p = g.attributes.position, n = pts.length - 1;
  for (let k = 0; k <= n; k++) {
    _bsT.copy(pts[Math.min(n, k + 1)]).sub(pts[Math.max(0, k - 1)]).normalize();
    _bsS.crossVectors(_bsT, _bsUp); if (_bsS.lengthSq() < 1e-6) _bsS.set(1, 0, 0); _bsS.normalize(); _bsU.crossVectors(_bsS, _bsT).normalize();
    const c = pts[k], q = [[w, th], [-w, th], [-w, -th], [w, -th]];
    // Riemen liegt flach: Breite seitlich zum Pferdehals, Dicke nach oben
    for (let s = 0; s < 4; s++) p.setXYZ(k * 4 + s, c.x + _bsU.x * q[s][0] * 0.5 + _bsS.x * q[s][1], c.y + _bsU.y * q[s][0] * 0.5 + _bsS.y * q[s][1], c.z + _bsU.z * q[s][0] * 0.5 + _bsS.z * q[s][1]);
  }
  p.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
}
// Huf: vorne schräge Zehenwand, hinten niedrigere Trachten, Hornrillen
function hoofGeo() {
  if (hoofGeo.g) return hoofGeo.g;
  const g = new THREE.CylinderGeometry(0.06, 0.084, 0.11, 22, 3); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const top = (y + 0.055) / 0.11;
    if (z < 0) y -= 0.04 * top * Math.min(1, -z / 0.06); // Trachten hinten niedriger
    z += 0.012 * (1 - top) * (z > 0 ? 1 : 0.3); // Zehe vorne etwas nach vorne gezogen
    x *= z < -0.03 ? 0.93 : 1; p.setXYZ(i, x, y, z); }
  g.computeVertexNormals(); return (hoofGeo.g = g);
}
// ---------- Leder & Sattelzeug: Texturen mit Narbung und Ziernähten, Riemen, die einer Fläche folgen ----------
const _lthr = {};
function leatherTex(col, kind) {
  const key = col + kind; if (_lthr[key]) return _lthr[key];
  const strap = kind === 'strap', W = strap ? 32 : 256, Hh = strap ? 128 : 256;
  const c = mkCanvas(W, Hh), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, W, Hh);
  for (let i = 0; i < W * Hh / 9; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.045)'; const s = rand(0.6, 1.8); x.fillRect(Math.random() * W, Math.random() * Hh, s, s); }
  const light = shade(col, 0.24), dark = 'rgba(0,0,0,0.38)';
  if (strap) {
    x.fillStyle = 'rgba(0,0,0,0.3)'; x.fillRect(0, 0, 2, Hh); x.fillRect(W - 2, 0, 2, Hh);
    for (const sx of [5, W - 7]) for (let y = 0; y < Hh; y += 8) { x.fillStyle = dark; x.fillRect(sx + 1, y + 1, 2, 5); x.fillStyle = light; x.fillRect(sx, y, 2, 5); }
  } else if (kind === 'panel') {
    x.fillStyle = 'rgba(0,0,0,0.16)';
    x.fillRect(0, 0, W, 8); x.fillRect(0, Hh - 8, W, 8); x.fillRect(0, 0, 8, Hh); x.fillRect(W - 8, 0, 8, Hh);
    const dash = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.floor(L / 9); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 0.6) / n; x.strokeStyle = dark; x.lineWidth = 2.4; x.beginPath(); x.moveTo(lerp(x0, x1, a) + 1, lerp(y0, y1, a) + 1); x.lineTo(lerp(x0, x1, b) + 1, lerp(y0, y1, b) + 1); x.stroke(); x.strokeStyle = light; x.lineWidth = 2; x.beginPath(); x.moveTo(lerp(x0, x1, a), lerp(y0, y1, a)); x.lineTo(lerp(x0, x1, b), lerp(y0, y1, b)); x.stroke(); } };
    const m = 15; dash(m, m, W - m, m); dash(W - m, m, W - m, Hh - m); dash(W - m, Hh - m, m, Hh - m); dash(m, Hh - m, m, m);
  }
  return (_lthr[key] = canvasTexture(c));
}
function quiltTex(col) {
  const key = 'q' + col; if (_lthr[key]) return _lthr[key];
  const N = 256, c = mkCanvas(N, N), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 6000; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.05)'; x.fillRect(Math.random() * N, Math.random() * N, 1.3, 1.3); }
  const step = 64;
  // gesteppte Rauten: dunkle Rille + helle Steppnaht daneben
  for (let k = -N; k <= 2 * N; k += step) for (const d of [1, -1]) {
    x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 4; x.setLineDash([]); x.beginPath(); x.moveTo(k, 0); x.lineTo(k + d * N, N); x.stroke();
    x.strokeStyle = shade(col, 0.2); x.lineWidth = 1.6; x.setLineDash([5, 4]); x.beginPath(); x.moveTo(k + 2, 0); x.lineTo(k + 2 + d * N, N); x.stroke();
  }
  x.setLineDash([]); const t = canvasTexture(c); t.repeat.set(4, 3); return (_lthr[key] = t);
}
function leatherMat(col, kind, o = {}) {
  return new THREE.MeshPhysicalMaterial(Object.assign({ color: '#ffffff', map: leatherTex(col, kind), roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.42, side: THREE.DoubleSide }, o));
}
// Riemen mit Dicke entlang von Punkten {p, n} (n = Richtung von der Haut weg)
function ribbonGeo(S, w, th) {
  const pos = [], uv = [], idx = [], t = new THREE.Vector3(), s = new THREE.Vector3(), n = S.length; let L = 0;
  const strips = [[], [], []];
  for (let k = 0; k < n; k++) {
    t.copy(S[Math.min(n - 1, k + 1)].p).sub(S[Math.max(0, k - 1)].p).normalize();
    s.crossVectors(t, S[k].n).normalize(); const p = S[k].p, N = S[k].n;
    if (k) L += p.distanceTo(S[k - 1].p); const v = L / (w * 4);
    const A = p.clone().addScaledVector(s, w / 2), B = p.clone().addScaledVector(s, -w / 2), A2 = A.clone().addScaledVector(N, th), B2 = B.clone().addScaledVector(N, th);
    strips[0].push([A2, 0, v], [B2, 1, v]); strips[1].push([A, 0, v], [A2, 0.06, v]); strips[2].push([B2, 0.94, v], [B, 1, v]);
  }
  strips.forEach(st => { const base = pos.length / 3; st.forEach(([P, u, v]) => { pos.push(P.x, P.y, P.z); uv.push(u, v); }); for (let k = 0; k < n - 1; k++) { const a = base + k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// eckige Schnalle mit Dorn und Schlaufe, flach auf dem Riemen
function buckleAt(S, k, mat, parent, size = 0.016, keeperMat) {
  const n = S.length, P = S[k].p, N = S[k].n, T = S[Math.min(n - 1, k + 1)].p.clone().sub(S[Math.max(0, k - 1)].p).normalize(), X = new THREE.Vector3().crossVectors(T, N).normalize();
  const g = new THREE.Group(); g.position.copy(P).addScaledVector(N, 0.008); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, T, N)); parent.add(g);
  const fr = new THREE.TorusGeometry(size, size * 0.17, 4, 4); fr.rotateZ(Math.PI / 4); fr.scale(1.15, 0.8, 1); mesh(fr, mat, g, 0, 0, 0, false);
  mesh(new THREE.BoxGeometry(size * 0.18, size * 1.3, size * 0.2), mat, g, 0, size * 0.1, 0.001, false);
  if (keeperMat) mesh(new THREE.BoxGeometry(size * 2.4, size * 0.6, size * 0.45), keeperMat, g, 0, -size * 1.5, -0.001, false);
  return g;
}
// ---------- Pferdehaar: feine Strähnen-Karten mit durchsichtigen Spitzen (Mähne, Schopf, Schweif) ----------
function strandTex(col) {
  const k = 's' + col; if (_texCache[k]) return _texCache[k];
  const W = 64, Hh = 256, c = mkCanvas(W, Hh), x = c.getContext('2d'), r = seeded(hashStr(col) + 7);
  const base = new THREE.Color(col);
  for (let i = 0; i < 190; i++) {
    const v = (r() - 0.5) * 0.22, cc = base.clone().offsetHSL(0, 0, v); const sx = 2 + r() * (W - 4), end = Hh * (0.55 + r() * 0.45), bend = (r() - 0.5) * 6;
    x.strokeStyle = '#' + cc.getHexString(); x.globalAlpha = 0.75 + r() * 0.25; x.lineWidth = 1 + r() * 1.6;
    x.beginPath(); x.moveTo(sx, 0); x.quadraticCurveTo(sx + bend, end * 0.5, sx + bend * 1.6, end); x.stroke();
  }
  x.globalAlpha = 1; x.fillStyle = col; x.fillRect(0, 0, W, 10); // Ansatz dicht
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return (_texCache[k] = t);
}
function strandMat(col) { const k = 'sm' + col; return _texCache[k] || (_texCache[k] = new THREE.MeshStandardMaterial({ color: '#ffffff', map: strandTex(col), alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.48 })); }
// sammelt viele Strähnen (Mittelpunkte + Breitenrichtung) in einer Geometrie
class StrandBatch {
  constructor() { this.pos = []; this.uv = []; this.idx = []; this.nor = []; }
  add(pts, sides, widths, normals) {
    const base = this.pos.length / 3, n = pts.length;
    for (let k = 0; k < n; k++) { const p = pts[k], s = sides[k], w = widths[k] / 2, v = 1 - k / (n - 1), N = normals[k];
      this.pos.push(p.x - s.x * w, p.y - s.y * w, p.z - s.z * w, p.x + s.x * w, p.y + s.y * w, p.z + s.z * w); this.uv.push(0, v, 1, v); this.nor.push(N.x, N.y, N.z, N.x, N.y, N.z);
      if (k) { const a = base + (k - 1) * 2; this.idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  }
  mesh(mat, parent) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.idx); return mesh(g, mat, parent, 0, 0, 0, false); }
}
class Horse {
  constructor(look, tack) {
    (Horse.all || (Horse.all = [])).push(this);
    this.look = Object.assign({ name: 'Pferd', breed: 'hannoveraner', color: '#6b3d1e', pattern: 'einfarbig', pattern2: '#ffffff', markings: 'keine', maneColor: '#1b1b1f', manePattern: 'einfarbig', tailColor: '#1b1b1f', tailPattern: 'einfarbig' }, look || {});
    this.tack = Object.assign({}, TACK_DEFAULT, tack || {});
    this.group = new THREE.Group(); this.body = new THREE.Group(); this.group.add(this.body);
    this.legs = []; this.gear = { halter: false, bridle: false, saddle: false, pad: false, blanket: false };
    this.gait = 'schritt'; this.speed = 0; this.phase = Math.random() * 6; this.jumpT = -1; this.jumpH = 0; this.jumpDur = 0.9; this.jumpPeak = 1.3;
    this.headDown = 0; this.headTarget = 0; this.t = Math.random() * 20; this.earT = 0; this.liftLeg = -1;
    this.build(); this.setGear({});
  }
  get pos() { return this.group.position; }
  get heading() { return this.group.rotation.y; }
  set heading(v) { this.group.rotation.y = v; }
  // ---- Körperform: Rumpf als geformte Fläche (t: -1 hinten … +1 vorne, phi: 0 oben, ±PI unten) ----
  torsoW(t) { return (0.345 + 0.06 * gss(t, -0.5, 0.32) + 0.015 * gss(t, 0.35, 0.3) - 0.03 * gss(t, 0.78, 0.18)) * this.bF; }
  torsoA(t) { return 0.405 + 0.11 * gss(t, 0.66, 0.16) + 0.05 * gss(t, -0.52, 0.26) - 0.025 * gss(t, 0.08, 0.28); }
  torsoB(t) { return 0.405 + 0.05 * gss(t, 0.38, 0.32) - 0.1 * gss(t, -0.42, 0.22) - 0.04 * gss(t, 0.9, 0.12); }
  torsoPt(t, phi, off = 0, out = new THREE.Vector3()) {
    const ex = t < 0 ? 2.4 : 2.7; const f = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), ex)), 1 / ex);
    const c = Math.cos(phi), s = Math.sin(phi);
    const ry = c > 0 ? this.torsoA(t) : this.torsoB(t); const ap = Math.abs(phi > Math.PI ? phi - Math.PI * 2 : phi);
    // Schulter- und Hinterhandmuskeln, Rippenbogen
    const mus = (0.032 * gss(t, 0.56, 0.12) * gss(ap, 1.4, 0.45) + 0.04 * gss(t, -0.6, 0.2) * gss(ap, 1.1, 0.55) + 0.012 * gss(t, 0.15, 0.25) * gss(ap, 1.75, 0.35) + this.bodyShape(t, ap, s)) * f;
    return out.set(s * (this.torsoW(t) * f + off + mus), this.bodyY + c * (ry * f + off + mus), t * this.LZ);
  }
  // Körperform: Widerrist, Schulterblatt, Bug, Brust, aufgezogene Flanke, Hüfthöcker, Kruppe, Hinterbacken
  bodyShape(t, ap, s) {
    const sh = clamp((ap - 0.25) / 1.3, 0, 1), inSh = gss(ap, 0.95, 0.6);
    return 0.085 * gss(t, 0.63, 0.1) * gss(ap, 0, 0.32)                      // Widerrist
      - 0.026 * gss(t, 0.24, 0.16) * gss(ap, 0, 0.6)                          // leichte Sattellage
      + 0.016 * gss(t, -0.12, 0.12) * gss(ap, 0.25, 0.35)                      // Lende
      + 0.045 * gss(t, -0.52, 0.18) * gss(ap, 0.45, 0.45) + 0.04 * gss(t, -0.86, 0.1) * gss(ap, 1.45, 0.5) - 0.012 * gss(t, -0.5, 0.3) * gss(ap, 0, 0.1) // Kruppe mit Rinne
      + 0.022 * gss(t, -0.33, 0.06) * gss(ap, 0.82, 0.17)                      // Hüfthöcker
      + 0.03 * gss(t - (0.62 + 0.25 * sh), 0, 0.055) * inSh - 0.016 * gss(t - (0.5 + 0.25 * sh), 0, 0.05) * inSh // Schulterblatt-Grat und Rinne dahinter
      + 0.04 * gss(t, 0.86, 0.06) * gss(ap, 1.55, 0.28)                       // Buggelenk
      + 0.03 * gss(t, 0.86, 0.09) * gss(ap, 2.35, 0.32) - 0.02 * gss(t, 0.88, 0.12) * gss(Math.abs(s), 0, 0.12) * smooth01((ap - 2.2) / 0.5) // Brustmuskeln mit Mittelrinne
      - 0.065 * gss(t, -0.42, 0.15) * gss(ap, 2.7, 0.55)                        // aufgezogene Flanke
      + 0.018 * gss(t, 0.05, 0.3) * gss(ap, 1.9, 0.35)                         // Rippenbogen
      - 0.018 * gss(t, -0.94, 0.07) * gss(Math.abs(s), 0, 0.14) * smooth01((ap - 0.9) / 0.6); // Rinne zwischen den Hinterbacken
  }
  sheet(t0, t1, phiFn, offFn, nT = 16, nP = 18, mat, parent, ao) {
    const pos = [], uv = [], idx = [], v = new THREE.Vector3(), col = [];
    for (let i = 0; i <= nT; i++) {
      const u = i / nT, t = lerp(t0, t1, u); const [p0, p1] = phiFn(t, u);
      for (let j = 0; j <= nP; j++) { const w = j / nP, phi = lerp(p0, p1, w); this.torsoPt(t, phi, offFn(t, phi, u, w), v); pos.push(v.x, v.y, v.z); uv.push(w, u);
        if (ao) { const c = Math.cos(phi), ap = Math.abs(Math.atan2(Math.sin(phi), c)); const k = 1 - 0.3 * smooth01((-c - 0.15) / 0.85) - 0.12 * gss(t, -0.42, 0.1) * gss(ap, 1.9, 0.5) - 0.1 * gss(t, 0.62, 0.1) * gss(ap, 2.1, 0.4) + 0.05 * gss(ap, 0.5, 0.5); col.push(k, k, k); } }
    }
    for (let i = 0; i < nT; i++) for (let j = 0; j < nP; j++) { const a = i * (nP + 1) + j, b = a + nP + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    if (ao) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return mesh(geo, mat, parent);
  }
  // Querschnitt des Kopfes (u: 0 Genick … 1 Nase)
  headSec(u) {
    u = Math.max(0, Math.min(1, u));
    const w = lerp(0.15, 0.088, smooth01(u * 1.15)) + 0.02 * gss(u, 0.95, 0.08) + 0.02 * gss(u, 0.12, 0.16) - 0.006 * gss(u, 0.72, 0.1);
    const a = lerp(0.12, 0.072, u) + 0.008 * gss(u, 0.35, 0.2);
    const b = lerp(0.2, 0.085, Math.pow(Math.min(1, u * 1.35), 0.8)) + 0.018 * gss(u, 0.95, 0.08);
    return { z: lerp(-0.17, 0.62, u), w, a, b, yc: -0.035 * u };
  }
  headPt(u, phi, off = 0, out = new THREE.Vector3()) {
    u = Math.max(0, Math.min(1, u));
    const S = this.headSec(u); const f = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 4)), 1 / 4);
    const c = Math.cos(phi), s = Math.sin(phi); const ry = c > 0 ? S.a : S.b;
    return out.set(s * (S.w * Math.max(f, 0) + off), S.yc + c * (ry * f + off), S.z + (u > 0.5 ? (u - 0.5) * 0.06 : 0));
  }
  build() {
    const L = this.look, br = DATA.breeds.find(b => b.id === L.breed) || DATA.breeds[0]; this.breed = br;
    const S = br.scale; this.S = S; this.group.scale.setScalar(S);
    const legF = br.leg || 1, bF = br.body || 1;
    const coat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: coatTexture(L.color, L.pattern2 || '#ffffff', L.pattern, hashStr(L.name + L.color)), roughness: 0.62, metalness: 0.0, sheen: 0.8, sheenRoughness: 0.5, sheenColor: new THREE.Color(L.color).lerp(new THREE.Color('#ffffff'), 0.55) });
    this.coatMat = coat; const coatAO = coat.clone(); coatAO.vertexColors = true; this.coatAO = coatAO;
    const isBay = L.color === '#6b3d1e' || L.color === '#3e2414' || L.color === '#8a4b22';
    const pointM = stdMat(isBay ? '#1d1b20' : shade(L.color, -0.1), { roughness: 0.5 });
    const white = stdMat('#f7f4ee', { roughness: 0.6 });
    const hornTex = Horse.hornTex || (Horse.hornTex = (() => { const c = mkCanvas(128, 64), x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 64); for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.12})`; x.lineWidth = 0.5 + Math.random(); const sx = Math.random() * 128; x.beginPath(); x.moveTo(sx, 0); x.lineTo(sx + 1, 64); x.stroke(); } for (let j = 0; j < 5; j++) { x.fillStyle = 'rgba(0,0,0,0.05)'; x.fillRect(0, 8 + j * 11, 128, 2); } const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; })());
    const hoofM = new THREE.MeshPhysicalMaterial({ color: '#4a403a', map: hornTex, roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.5 }), hoofLight = new THREE.MeshPhysicalMaterial({ color: '#b3a084', map: hornTex, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5 });
    const B = this.body;
    const legH = 1.12 * legF; const bodyY = legH + 0.3; this.legH = legH; this.bodyY = bodyY; this.bF = bF; this.LZ = 1.1;
    this.backY = bodyY + this.torsoA(0.2) + this.bodyShape(0.2, 0, 0);
    // Rumpf
    const torso = this.sheet(-1, 1, () => [-Math.PI, Math.PI], () => 0, 80, 56, coatAO, B, true); torso.geometry.translate(0, -bodyY, 0); torso.position.y = bodyY;
    this.torso = [torso];
    // Hals
    const neck = this.neck = new THREE.Group(); neck.position.set(0, bodyY + 0.16, 0.74); B.add(neck);
    const nl = 1.05 * (br.neck || 1); this.neckLen = nl;
    this.neckR = h => lerp(0.3, 0.135, Math.pow(h, 0.75));
    this.crestB = h => 0.075 * Math.sin(Math.PI * Math.pow(Math.max(0, h), 0.8)); // Mähnenkamm gewölbt
    {
      const pos = [], idx = [], nY = 14, nP = 20;
      for (let i = 0; i <= nY; i++) {
        const h = i / nY, y = h * nl, r = this.neckR(h);
        for (let j = 0; j <= nP; j++) {
          const phi = j / nP * Math.PI * 2, c = Math.cos(phi), s = Math.sin(phi);
          let z = -c * r * 1.3; if (c > 0) z -= this.crestB(h) * c; else z *= 1 - 0.22 * h + 0.14 * gss(h, 0, 0.16);
          pos.push(s * r * 0.82, y, z);
        }
      }
      for (let i = 0; i < nY; i++) for (let j = 0; j < nP; j++) { const a = i * (nP + 1) + j, b = a + nP + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const uvs = [], cols = []; for (let i = 0; i <= nY; i++) for (let j = 0; j <= nP; j++) { uvs.push(j / nP, 0.3 + i / nY * 0.3); const c = Math.cos(j / nP * Math.PI * 2); const k = 1 - 0.2 * Math.max(0, -c) * (1 - i / nY * 0.5) * smooth01(i / nY / 0.35) + 0.04 * Math.max(0, c); cols.push(k, k, k); }
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      mesh(geo, coatAO, neck);
    }
    this.crestZ = h => -(this.neckR(h) * 1.3 + this.crestB(h));
    // Kopf
    const head = this.head = new THREE.Group(); head.position.set(0, nl - 0.02, -0.02); neck.add(head);
    {
      const pos = [], idx = [], nU = 26, nP = 22, v = new THREE.Vector3();
      for (let i = 0; i <= nU; i++) for (let j = 0; j <= nP; j++) { this.headPt(i / nU, -Math.PI + j / nP * Math.PI * 2, 0, v); pos.push(v.x, v.y, v.z); }
      for (let i = 0; i < nU; i++) for (let j = 0; j < nP; j++) { const a = i * (nP + 1) + j, b = a + nP + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const uvs = [], cols = []; for (let i = 0; i <= nU; i++) for (let j = 0; j <= nP; j++) { uvs.push(j / nP, 0.7 + i / nU * 0.25); const c = Math.cos(-Math.PI + j / nP * Math.PI * 2), u = i / nU; const k = 1 - 0.16 * Math.max(0, -c) - 0.22 * smooth01((u - 0.78) / 0.2) + 0.05 * Math.max(0, c) * (1 - u); cols.push(k, k, k); }
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      mesh(geo, coatAO, head);
    }
    // Ganaschen (runde Backen)
    for (const sx of [1, -1]) { const j = mesh(new THREE.SphereGeometry(0.1, 14, 10), coat, head, sx * 0.07, -0.1, -0.02); j.scale.set(0.55, 1, 1.15); }
    const dark = stdMat('#120d0e', { roughness: 0.15 }), lid = stdMat(shade(L.color, -0.18), { roughness: 0.6 });
    const muzzleM = stdMat(isBay || L.color === '#1d1b20' ? '#3a2e2c' : shade(L.color, -0.07), { roughness: 0.6 });
    // Maul & Nüstern
    const mz = mesh(new THREE.SphereGeometry(0.1, 18, 14), muzzleM, head, 0, -0.062, 0.56); mz.scale.set(0.95, 0.62, 0.64);
    const chin = mesh(new THREE.SphereGeometry(0.06, 12, 10), muzzleM, head, 0, -0.118, 0.5); chin.scale.set(0.78, 0.55, 1.05);
    const lip = mesh(new THREE.TorusGeometry(0.06, 0.006, 4, 16, Math.PI), stdMat('#151012'), head, 0, -0.1, 0.565, false); lip.rotation.set(Math.PI / 2, 0, Math.PI); lip.scale.set(1.15, 1, 1);
    for (const sx of [1, -1]) {
      { const ng = new THREE.Group(); ng.position.set(sx * 0.054, -0.035, 0.622); ng.rotation.set(0, sx * 0.55, sx * 0.45); head.add(ng);
        const rim = mesh(new THREE.TorusGeometry(0.022, 0.008, 6, 14, Math.PI * 1.55), muzzleM, ng, 0, 0, 0, false); rim.rotation.z = -Math.PI * 0.35; rim.scale.set(0.75, 1.25, 1);
        const hole = mesh(new THREE.SphereGeometry(0.018, 10, 8), dark, ng, 0.002, 0, -0.004, false); hole.scale.set(0.5, 1.05, 0.35); }
      // Augen
      const S0 = this.headSec(0.3);
      const eyeM = this._eyeM || (this._eyeM = new THREE.MeshPhysicalMaterial({ color: '#21130c', roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }));
      const eye = mesh(new THREE.SphereGeometry(0.027, 14, 10), eyeM, head, sx * (S0.w - 0.012), 0.045, S0.z, false); eye.scale.set(0.6, 0.8, 1.15);
      // Augenbogen (Knochen über dem Auge) – lässt das Auge tiefer liegen
      { const br = mesh(new THREE.SphereGeometry(0.03, 12, 8), coat, head, sx * (S0.w - 0.016), 0.068, S0.z - 0.004); br.scale.set(0.55, 0.45, 1.2); }
      const shine = mesh(new THREE.SphereGeometry(0.0035, 6, 4), stdMat('#d8d4cc', { roughness: 0.3 }), head, sx * (S0.w + 0.003), 0.054, S0.z + 0.01, false);
      const lidM = mesh(new THREE.SphereGeometry(0.036, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), lid, head, sx * (S0.w - 0.014), 0.05, S0.z, false); lidM.scale.set(0.65, 0.8, 1.15); lidM.rotation.x = -0.2;
      const closed = mesh(new THREE.SphereGeometry(0.035, 12, 10), lid, head, sx * (S0.w - 0.011), 0.045, S0.z, false); closed.scale.set(0.62, 0.86, 1.12); closed.visible = false; (this.blinkLids = this.blinkLids || []).push(closed);
      // Wimpern
      const lash = mesh(new THREE.TorusGeometry(0.03, 0.004, 4, 10, Math.PI * 0.8), dark, head, sx * (S0.w - 0.004), 0.062, S0.z, false); lash.rotation.set(0, sx * Math.PI / 2, Math.PI * 0.1); lash.scale.set(1.1, 0.7, 1);
      // Ohren
      const earG = new THREE.Group(); earG.position.set(sx * 0.07, 0.11, -0.12); earG.rotation.z = -sx * 0.22; earG.rotation.x = 0.15; head.add(earG);
      const ear = mesh(new THREE.LatheGeometry([new THREE.Vector2(0.001, 0), new THREE.Vector2(0.045, 0.03), new THREE.Vector2(0.048, 0.08), new THREE.Vector2(0.03, 0.14), new THREE.Vector2(0.002, 0.19)], 10), coat, earG, 0, 0, 0); ear.scale.z = 0.55;
      const inner = mesh(new THREE.SphereGeometry(0.03, 8, 6), stdMat(shade(L.color, -0.35), { roughness: 0.9 }), earG, 0, 0.08, 0.018, false); inner.scale.set(0.8, 1.9, 0.3);
      (this.ears = this.ears || []).push(earG);
    }
    const hs = (br.head || 1) * 1.08; head.scale.setScalar(hs);
    const mk = L.markings;
    if (mk === 'stern') { const p = this.headPt(0.3, 0, 0.004); const s = mesh(new THREE.CircleGeometry(0.045, 12), white, head, p.x, p.y, p.z, false); s.rotation.x = -Math.PI / 2 + 0.12; s.scale.set(1, 0.7, 1); }
    if (mk === 'blesse' || mk === 'blessesocken') {
      const pts = []; for (let i = 0; i <= 12; i++) { const u = 0.25 + i / 12 * 0.72; pts.push(u); }
      const pos = [], idx = []; const v = new THREE.Vector3();
      pts.forEach((u, i) => { const wd = 0.22 + 0.12 * Math.sin(i / 12 * Math.PI); for (const ph of [-wd, wd]) { this.headPt(u, ph, 0.004, v); pos.push(v.x, v.y, v.z); } if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const bm = mesh(geo, white, head, 0, 0, 0, false); bm.material = white.clone(); bm.material.side = THREE.DoubleSide;
    }
    // Beine
    const socks = mk === 'socken' || mk === 'blessesocken';
    const legPos = [[0.19, 0.64, true], [-0.19, 0.64, true], [0.21, -0.52, false], [-0.21, -0.52, false]];
    const featherM = stdMat(L.maneColor === '#18161a' ? '#f2efe8' : L.maneColor, { roughness: 0.9 });
    const lathe = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 14);
    for (const [x, z, front] of legPos) {
      const hip = new THREE.Group(); hip.position.set(x * bF, legH + 0.05, z); B.add(hip);
      const u = legH * 0.5, ang = front ? 0 : 0.34, uu = u / Math.cos(ang);
      // Oberarm / Unterschenkel (muskulös, verjüngt) – hinten schräg nach hinten zum Sprunggelenk
      const up = front ? [[0.062, -u], [0.066, -u * 0.85], [0.098, -u * 0.45], [0.124, -u * 0.12], [0.132, 0.05], [0.12, 0.18]] : [[0.06, -uu], [0.068, -uu * 0.85], [0.108, -uu * 0.45], [0.15, -uu * 0.1], [0.16, 0.05], [0.15, 0.2]];
      const tilt = new THREE.Group(); tilt.rotation.x = ang; hip.add(tilt);
      mesh(lathe(up), coat, tilt).scale.z = front ? 1.15 : 1.3;
      // Muskelmasse: Ellbogen/Unterarm vorne, Oberschenkel/Hose hinten
      if (front) { const el = mesh(new THREE.SphereGeometry(0.14, 18, 14), coat, hip, 0, 0.1, -0.05); el.scale.set(0.72, 1.35, 1.0); const ep = mesh(new THREE.SphereGeometry(0.07, 12, 10), coat, hip, 0, 0.0, -0.11); ep.scale.set(0.8, 1.1, 1.0); }
      else { const th = mesh(new THREE.SphereGeometry(0.2, 18, 14), coat, hip, 0, 0.2, -0.02); th.scale.set(0.6, 1.35, 1.05);
        // Hose (hintere Oberschenkelmuskeln) und Knie (Kniescheibe vorne)
        const ho = mesh(new THREE.SphereGeometry(0.17, 18, 14), coat, hip, 0, 0.06, -0.1); ho.scale.set(0.62, 1.5, 0.82);
        const st = mesh(new THREE.SphereGeometry(0.09, 12, 10), coat, hip, 0, 0.02, 0.12); st.scale.set(0.8, 1.1, 0.9); }
      const knee = new THREE.Group(); knee.position.set(0, -uu * Math.cos(ang), -uu * Math.sin(ang)); hip.add(knee);
      const l = legH + 0.05 - u - 0.1;
      const lm = socks ? white : pointM, sockH = socks ? 0 : 1;
      // Gelenk (Vorderfußwurzel / Sprunggelenk)
      const j = mesh(new THREE.SphereGeometry(front ? 0.068 : 0.075, 14, 10), coat, knee, 0, 0, front ? 0.0 : -0.02); j.scale.set(front ? 0.88 : 0.78, front ? 1.15 : 1.15, front ? 0.82 : 1.08);
      if (!front) { const ph = mesh(new THREE.SphereGeometry(0.035, 8, 6), coat, knee, 0, 0.02, -0.075); }
      // Röhrbein, Fesselgelenk, Fessel
      { const cn = mesh(lathe([[0.056, -l + 0.12], [0.05, -l * 0.55], [0.056, -0.05], [0.062, 0.02]]), lm, knee); cn.scale.set(0.82, 1, 1.12); cn.position.z = -0.006; }
      if (sockH) { /* Beine dunkel, oben weich in Fellfarbe */ mesh(lathe([[0.058, -0.06], [0.064, 0.04]]), coat, knee); }
      const fet = mesh(new THREE.SphereGeometry(0.066, 14, 10), lm, knee, 0, -l + 0.115, -0.014); fet.scale.set(0.88, 1.35, 1.08);
      const past = mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.12, 10), lm, knee, 0, -l + 0.04, 0.025); past.rotation.x = -0.35;
      const hoof = mesh(hoofGeo(), socks ? hoofLight : hoofM, knee, 0, -l - 0.05, 0.035); hoof.rotation.x = -0.12;
      // Hufeisen mit Nägeln (offen zu den Trachten hin)
      { const shoe = mesh(new THREE.TorusGeometry(0.066, 0.011, 6, 22, Math.PI * 1.45), stdMat('#8d9096', { metalness: 0.85, roughness: 0.35 }), hoof, 0, -0.053, 0.004, false); shoe.rotation.set(Math.PI / 2, 0, Math.PI * 0.275 + Math.PI); shoe.scale.set(1, 1.08, 0.5);
        for (let k = 0; k < 6; k++) { const a = Math.PI * (0.18 + k * 0.13) * (k < 3 ? 1 : -1) + (k < 3 ? 0 : Math.PI * 0.0); const ang = k < 3 ? Math.PI / 2 - Math.PI * (0.15 + k * 0.17) : Math.PI / 2 + Math.PI * (0.15 + (k - 3) * 0.17); mesh(new THREE.SphereGeometry(0.004, 4, 3), stdMat('#c8c8cc', { metalness: 0.9, roughness: 0.3 }), hoof, Math.cos(ang) * 0.066, -0.059, Math.sin(ang) * 0.071, false); } }
      // Hufsohle mit Strahl (sieht man, wenn der Huf hochgehoben wird)
      { const sole = mesh(new THREE.CircleGeometry(0.074, 18), stdMat('#6e675c', { roughness: 1 }), hoof, 0, -0.0505, 0, false); sole.rotation.x = Math.PI / 2;
        const frog = mesh(new THREE.ConeGeometry(0.03, 0.08, 3), stdMat('#3d342b', { roughness: 1 }), hoof, 0, -0.051, -0.01, false); frog.rotation.x = -Math.PI / 2; frog.scale.set(1, 1, 0.08); }
      // Kronrand: weicher Übergang von der Fessel in den Huf
      { const cr = mesh(lathe([[0.064, -0.012], [0.066, 0.0], [0.058, 0.03], [0.05, 0.06]]), lm, knee, 0, -l - 0.005, 0.03); cr.rotation.x = -0.12; }
      if (br.feather) { const f = mesh(new THREE.ConeGeometry(0.12, 0.26, 12, 1, true), featherM, knee, 0, -l + 0.06, 0.01); f.material.side = THREE.DoubleSide; }
      this.legs.push({ hip, knee, front, hoof, l });
    }
    this.buildMane(); this.buildTail(); this.buildTack();
  }
  hairColors(base, pat, n) {
    return Array.from({ length: n }, (_, i) => pat === 'regenbogen' ? RAINBOW[Math.floor(i / Math.max(1, n / 6)) % 6] : pat === 'straehnen' ? (i % 2 ? shade(base, 0.35) : base) : base);
  }
  buildMane() {
    const g = new THREE.Group(); const L = this.look; const nl = this.neckLen; const long = this.breed.maneLong;
    const n = 30; const cols = this.hairColors(L.maneColor, L.manePattern, n);
    const mats = {}; const matOf = c => mats[c] || (mats[c] = new THREE.MeshStandardMaterial({ color: '#ffffff', map: hairTexture(c), roughness: 0.55, side: THREE.DoubleSide }));
    if (L.manePattern === 'geflochten') {
      for (let i = 0; i < 11; i++) { const h = 0.06 + i / 10 * 0.86; const k = mesh(new THREE.SphereGeometry(0.045, 10, 8), matOf(this.hairColors(L.maneColor, 'einfarbig', 1)[0]), g, 0, h * nl, this.crestZ(h) - 0.02); k.scale.set(0.9, 1.25, 0.9); }
    } else {
      // Mähne aus vielen feinen Strähnen, die dem Hals folgen und auf die rechte Seite fallen
      const nS = (h, phi, off, out = new THREE.Vector3()) => { h = Math.max(0, h); const r = this.neckR(h) + off, c = Math.cos(phi), sn = Math.sin(phi); let z = -c * r * 1.3; if (c > 0) z -= this.crestB(h) * c; else z *= 1 - 0.22 * h + 0.14 * gss(h, 0, 0.16); return out.set(sn * r * 0.82, h * nl, z); };
      const batches = {}, bOf = c => batches[c] || (batches[c] = new StrandBatch()); const NS = 9;
      const lock = (h0, phi0, len, side, off0, wid, col) => {
        const pts = [], sides = [], ws = [], ns = [];
        for (let k = 0; k <= NS; k++) { const t = k / NS, r = this.neckR(h0), arc = len * t, phiMax = 1.75;
          let phi = phi0 + side * arc / (r * 1.05); let h = h0 - 0.025 * t; if (Math.abs(phi) > phiMax) { h -= (Math.abs(phi) - phiMax) * r * 1.05 / nl; phi = side * phiMax; }
          const off = off0 + 0.018 * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - t * 0.4);
          const p = nS(h, phi, off), q = nS(h, phi, off + 0.02); pts.push(p); ns.push(q.sub(p).normalize()); ws.push(wid * (1 - 0.6 * t * t)); }
        for (let k = 0; k <= NS; k++) { const tg = pts[Math.min(NS, k + 1)].clone().sub(pts[Math.max(0, k - 1)]).normalize(); sides.push(new THREE.Vector3().crossVectors(tg, ns[k]).normalize()); }
        bOf(col).add(pts, sides, ws, ns);
      };
      const nL = 46;
      for (let i = 0; i < nL; i++) {
        const h = 0.03 + i / (nL - 1) * 0.92, col = cols[Math.floor(i / nL * n)], wid = nl / nL * 2.6;
        const baseLen = (long ? 0.5 : 0.3) * (1 - h * 0.3);
        for (let k = 0; k < 3; k++) lock(h + rand(-0.006, 0.006), -0.12 + k * 0.07, baseLen * rand(0.8, 1.12) * (k === 2 ? 0.85 : 1), 1, 0.008 + k * 0.009, wid * rand(0.85, 1.15), col);
        lock(h, 0.05, 0.08 * rand(0.8, 1.2), -1, 0.006, wid * 0.9, col); // kurze Haare auf der anderen Halsseite
      }
      for (const c in batches) batches[c].mesh(strandMat(c), g);
    }
    if (L.manePattern !== 'geflochten') for (let i = 0; i < n; i++) { const h0 = 0.02 + i / n * 0.94, h1 = h0 + 0.94 / n + 0.01; const a = new THREE.Vector3(0.01, h0 * nl, this.crestZ(h0) - 0.008), b = new THREE.Vector3(0.01, h1 * nl, this.crestZ(h1) - 0.008); const seg = mesh(new THREE.CylinderGeometry(0.03, 0.03, a.distanceTo(b) + 0.01, 8), matOf(cols[i]), g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); seg.scale.x = 0.8; }
    this.neck.add(g); this.mane = g;
    // Schopf: Strähnen vom Genick über die Stirn
    { const fb = new StrandBatch(), len = long ? 0.3 : 0.2;
      for (let i = 0; i < 9; i++) { const ph0 = (i - 4) * 0.1, pts = [], sides = [], ws = [], ns = [];
        for (let k = 0; k <= 7; k++) { const t = k / 7, u = 0.035 + (len / 0.79) * t, ph = ph0 * (1 - 0.35 * t) + (i % 2 ? 0.03 : -0.03) * t, off = 0.012 + 0.012 * Math.sin(Math.PI * t) + (i % 3) * 0.003;
          const p = this.headPt(u, ph, off, new THREE.Vector3()), q = this.headPt(u, ph, off + 0.02, new THREE.Vector3()); pts.push(p); ns.push(q.sub(p).normalize()); ws.push(0.045 * (1 - 0.55 * t * t)); }
        for (let k = 0; k <= 7; k++) { const tg = pts[Math.min(7, k + 1)].clone().sub(pts[Math.max(0, k - 1)]).normalize(); sides.push(new THREE.Vector3().crossVectors(tg, ns[k]).normalize()); }
        fb.add(pts, sides, ws, ns); }
      fb.mesh(strandMat(cols[0]), this.head); }
  }
  buildTail() {
    const L = this.look; const tg = this.tail = new THREE.Group(); tg.position.set(0, this.bodyY + 0.16, -0.99); tg.rotation.x = 0.35; this.body.add(tg);
    mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.24, 10), this.coatMat, tg, 0, -0.12, -0.01);
    const long = this.breed.maneLong; const len = long ? 1.0 : 0.82;
    const n = L.tailPattern === 'geflochten' ? 0 : 18, cols = this.hairColors(L.tailColor, L.tailPattern, Math.max(n, 6));
    if (L.tailPattern === 'geflochten') { const m = stdMat(cols[0], { roughness: 0.75 }); for (let i = 0; i < 7; i++) mesh(new THREE.SphereGeometry(0.068 - i * 0.006, 10, 8), m, tg, 0, -0.27 - i * 0.1, 0).scale.set(1, 1.3, 1); mesh(new THREE.ConeGeometry(0.06, 0.28, 10), m, tg, 0, -1.05, 0).rotation.x = Math.PI; return; }
    // Schweif aus vielen Strähnen: oben eng an der Schweifrübe, unten weit und locker
    const batches = {}, NT = 10;
    const card = (a, rr, len, wid, col, y0) => { const pts = [], sides = [], ws = [], ns = [], ca = Math.cos(a), sa = Math.sin(a);
      for (let k = 0; k <= NT; k++) { const t = k / NT, r = rr * (0.45 + 1.0 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.82)) * (1 - 0.25 * t), y = y0 - t * len;
        pts.push(new THREE.Vector3(ca * r, y, sa * r - 0.05 * t * t)); ns.push(new THREE.Vector3(ca, 0.15, sa).normalize()); sides.push(new THREE.Vector3(-sa, 0, ca)); ws.push(wid * (1 - 0.5 * t * t)); }
      (batches[col] || (batches[col] = new StrandBatch())).add(pts, sides, ws, ns); };
    for (let i = 0; i < 34; i++) card(i / 34 * Math.PI * 2 + rand(-0.08, 0.08), 0.07, len * rand(0.85, 1.05), 0.07, cols[i % cols.length], -0.12 - rand(0, 0.06));
    for (let i = 0; i < 14; i++) card(i / 14 * Math.PI * 2 + 0.2, 0.028, len * rand(0.8, 1.0), 0.06, cols[(i + 3) % cols.length], -0.1);
    for (const c in batches) batches[c].mesh(strandMat(c), tg);
  }
  buildTack() {
    const T = this.tack, H = this.head, B = this.body;
    const metal = stdMat('#dcdcdc', { metalness: 0.9, roughness: 0.22 }); const brass = stdMat('#d8b45a', { metalness: 0.85, roughness: 0.3 });
    const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
    // Riemen am Kopf: flacher Ring, der dem Kopfquerschnitt folgt
    const ring = (u, mat, parent, wdt = 0.022, off = 0.008, phi0 = -Math.PI, phi1 = Math.PI, tilt = 0) => {
      const pos = [], idx = [], n = 28, v = new THREE.Vector3();
      for (let j = 0; j <= n; j++) { const ph = lerp(phi0, phi1, j / n); for (const du of [-wdt, wdt]) { const uu = u + du * 1.27 + tilt * Math.cos(ph); this.headPt(uu, ph, off, v); pos.push(v.x, v.y, v.z); } if (j) { const a = (j - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const m = mesh(geo, mat, parent, 0, 0, 0, false); return m;
    };
    const strap = (a, b, mat, parent, wd = 0.035, th = 0.012) => {
      const d = a.distanceTo(b); const m = mesh(new THREE.BoxGeometry(th, wd, d), mat, parent, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, false);
      const dir = b.clone().sub(a).normalize(); const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(b, a, up)); return m;
    };
    const dbl = m => { m.side = THREE.DoubleSide; return m; };
    // Halfter
    const hm = dbl(stdMat(T.halter, { roughness: 0.55 }));
    const hg = this.halterG = new THREE.Group(); H.add(hg);
    ring(0.64, hm, hg, 0.028, 0.01);
    ring(0.035, hm, hg, 0.022, 0.012, -Math.PI, Math.PI, 0.03);
    ring(0.15, hm, hg, 0.016, 0.014, Math.PI * 0.52, Math.PI * 1.48, -0.06); // Kehlriemen
    // Lammfell-Polster am Genick und Schnallen
    { const fl = stdMat('#f3ede2', { roughness: 1 }); ring(0.035, fl, hg, 0.026, 0.02, -Math.PI * 0.35, Math.PI * 0.35, 0.03);
      for (const sx of [1, -1]) { const q = this.headPt(0.06, sx * Math.PI * 0.62, 0.02, new THREE.Vector3()); const bk = mesh(new THREE.TorusGeometry(0.013, 0.004, 4, 8), brass, hg, q.x, q.y, q.z, false); bk.rotation.y = Math.PI / 2; bk.scale.y = 1.5; } }
    for (const sx of [1, -1]) {
      const b = this.headPt(0.64, sx * Math.PI * 0.55, 0.012, new THREE.Vector3());
      const S = Array.from({ length: 15 }, (_, i) => { const s = i / 14, u = lerp(0.045, 0.64, s), ph = sx * Math.PI * lerp(0.5, 0.55, s); const p = this.headPt(u, ph, 0.012, new THREE.Vector3()); return { p, n: this.headPt(u, ph, 0.05, new THREE.Vector3()).sub(p).normalize() }; });
      mesh(ribbonGeo(S, 0.032, 0.007), hm, hg, 0, 0, 0, false);
      const rr = mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), brass, hg, b.x, b.y, b.z, false); rr.rotation.y = Math.PI / 2;
    }
    const lp = this.headPt(0.62, Math.PI, 0.02, new THREE.Vector3());
    mesh(new THREE.TorusGeometry(0.028, 0.007, 6, 12), brass, hg, lp.x, lp.y - 0.02, lp.z, false);
    this.leadPoint = new THREE.Object3D(); this.leadPoint.position.set(lp.x, lp.y - 0.045, lp.z); H.add(this.leadPoint);
    // ===== Trense (englisch, mit Reithalfter): Lederriemen folgen der Kopfform, mit Ziernähten =====
    const bL = leatherMat(T.bridle, 'strap'), bPad = leatherMat(shade(T.bridle, 0.1), 'strap');
    const bm = dbl(stdMat(T.bridle, { roughness: 0.45 })); // Zügel
    const bg = this.bridleG = new THREE.Group(); H.add(bg);
    const HP = (u, ph, off) => this.headPt(u, ph, off, new THREE.Vector3());
    const onH = (u, ph, off) => ({ p: HP(u, ph, off), n: HP(u, ph, off + 0.03).sub(HP(u, ph, off)).normalize() });
    const run = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
    const strapM = (S, w, th, mat, par) => mesh(ribbonGeo(S, w, th), mat, par, 0, 0, 0, false);
    const bitU = 0.86, bitS = this.headSec(bitU);
    const bitY = bitS.yc - bitS.b * 0.62, bitX = bitS.w * 0.98, ringR = 0.03, ringX = bitX + 0.016;
    const crownU = 0.025, cheekEnd = 0.8;
    const cheekPh = u => lerp(Math.PI * 0.5, Math.PI * 0.64, Math.pow(clamp((u - crownU) / (cheekEnd - crownU), 0, 1), 2));
    // Genickstück + Backenstücke: EIN Riemen vom linken Gebissring über das Genick (hinter den Ohren) zum rechten
    const cheek = sx => { const S = run(24, s => { const u = lerp(crownU, cheekEnd, s); return onH(u, sx * cheekPh(u), 0.009); });
      const last = S[S.length - 1].p, R = new THREE.Vector3(sx * ringX, bitY + ringR * 0.9, bitS.z), nn = new THREE.Vector3(sx, 0, 0);
      for (let k = 1; k <= 3; k++) S.push({ p: last.clone().lerp(R, k / 3), n: nn }); return S; };
    const cL = cheek(-1), cR = cheek(1);
    strapM([...cL.slice().reverse(), ...run(14, s => onH(crownU, lerp(-0.5, 0.5, s) * Math.PI, 0.009)).slice(1, -1), ...cR], 0.03, 0.006, bL, bg);
    buckleAt(cL, 9, metal, bg, 0.015, bL); buckleAt(cR, 9, metal, bg, 0.015, bL);
    // Stirnriemen vor den Ohren mit glitzernden Steinchen
    const brow = run(30, s => { const ph = lerp(-0.5, 0.5, s) * Math.PI; return onH(lerp(crownU + 0.012, 0.118, smooth01((Math.PI * 0.5 - Math.abs(ph)) / (Math.PI * 0.13))), ph, 0.016); });
    strapM(brow, 0.024, 0.006, bL, bg);
    { const gem = new THREE.MeshPhysicalMaterial({ color: T.brow || '#ffffff', metalness: 0.4, roughness: 0.05, clearcoat: 1, emissive: T.brow ? shade(T.brow, -0.3) : '#3a3a44' }); const gg = new THREE.SphereGeometry(0.0062, 8, 6);
      for (let i = 0; i < 17; i++) { const ph = lerp(-0.37, 0.37, i / 16) * Math.PI; const q = onH(0.118, ph, 0.023); mesh(gg, gem, bg, q.p.x, q.p.y, q.p.z, false); } }
    // Kehlriemen: locker unter dem Hals
    const throat = run(22, s => { const ph = lerp(0.5, 1.5, s) * Math.PI, w = Math.sin(Math.PI * s); return onH(crownU + 0.012 + 0.09 * w, ph, 0.01 + 0.03 * w); });
    strapM(throat, 0.018, 0.005, bL, bg); buckleAt(throat, 5, metal, bg, 0.011, bL);
    // Reithalfter: gepolsterter Nasenriemen, Kinnriemen mit Schnalle, eigenes dünnes Kopfstück
    const noseU = 0.58;
    strapM(run(26, s => onH(noseU, lerp(-0.62, 0.62, s) * Math.PI, 0.006)), 0.042, 0.005, bPad, bg);
    strapM(run(26, s => onH(noseU, lerp(-0.6, 0.6, s) * Math.PI, 0.011)), 0.03, 0.006, bL, bg);
    const chin = run(18, s => onH(noseU, lerp(0.6, 1.4, s) * Math.PI, 0.008)); strapM(chin, 0.022, 0.005, bL, bg); buckleAt(chin, 6, metal, bg, 0.012, bL);
    for (const sx of [1, -1]) strapM(run(18, s => { const u = lerp(crownU + 0.015, noseU, s); return onH(u, sx * (cheekPh(u) - Math.PI * 0.045 * smooth01(s * 1.6)), 0.005); }), 0.014, 0.004, bL, bg);
    // Wassertrense: zwei glatte Ringe, gebrochenes Mundstück
    for (const sx of [1, -1]) {
      const r = mesh(new THREE.TorusGeometry(ringR, 0.0045, 10, 30), metal, bg, sx * ringX, bitY, bitS.z, false); r.rotation.y = Math.PI / 2;
      const a = new THREE.Vector3(sx * ringX, bitY, bitS.z), b = new THREE.Vector3(0, bitY - 0.01, bitS.z + 0.004);
      const mp = mesh(new THREE.CylinderGeometry(0.0065, 0.0075, a.distanceTo(b), 8), metal, bg, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, false); mp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    }
    this.bitL = new THREE.Object3D(); this.bitL.position.set(ringX, bitY - ringR * 0.7, bitS.z); H.add(this.bitL);
    this.bitR = new THREE.Object3D(); this.bitR.position.set(-ringX, bitY - ringR * 0.7, bitS.z); H.add(this.bitR);
    // Zügel: weiche, flache Lederriemen, die durchhängen (Geometrie wird jedes Bild neu gebogen)
    this.reins = [0].map(() => { const m = mesh(flexStrap(60), bm, B, 0, 0, 0, false); m.frustumCulled = false; return m; });

    const TP = (t, ph, off) => this.torsoPt(t, ph, off, new THREE.Vector3());
    const onT = (t, ph, off) => ({ p: TP(t, ph, off), n: TP(t, ph, off + 0.03).sub(TP(t, ph, off)).normalize() });
    // ===== Schabracke: gesteppt, in Sattelform, mit Kordel am Rand =====
    const pm = new THREE.MeshStandardMaterial({ color: '#ffffff', map: quiltTex(T.pad), roughness: 0.92, side: THREE.DoubleSide }); const trimM = stdMat('#ffffff', { roughness: 0.6 });
    const pg = this.padG = new THREE.Group(); B.add(pg);
    const padF = 0.56, padB = -0.17, padE = t => { const kb = clamp((padB + 0.13 - t) / 0.13, 0, 1), kf = clamp((t - padF + 0.05) / 0.05, 0, 1); return 1.62 - 0.55 * (1 - Math.sqrt(1 - kb * kb)) - 0.12 * (1 - Math.sqrt(1 - kf * kf)); };
    const padOff = (t, ph) => 0.012 + 0.016 * gss(ph, 0, 0.22);
    this.sheet(padB, padF, t => [-padE(t), padE(t)], (t, ph) => padOff(t, ph), 22, 34, pm, pg);
    for (const sx of [1, -1]) {
      const pts = [];
      for (let i = 0; i <= 6; i++) { const ph = sx * padE(padF) * i / 6; pts.push(TP(padF, ph, padOff(padF, ph) + 0.004)); }
      for (let i = 1; i <= 24; i++) { const t = lerp(padF, padB, i / 24), ph = sx * padE(t); pts.push(TP(t, ph, padOff(t, ph) + 0.004)); }
      for (let i = 1; i <= 6; i++) { const ph = sx * padE(padB) * (1 - i / 6); pts.push(TP(padB, ph, padOff(padB, ph) + 0.004)); }
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.011, 6), trimM, pg, 0, 0, 0, false);
    }
    // ===== Sattel (englischer Vielseitigkeitssattel) =====
    const sm = leatherMat(T.saddle, 'grain'), smP = leatherMat(T.saddle, 'panel'), smD = leatherMat(shade(T.saddle, -0.12), 'strap'), smDp = leatherMat(shade(T.saddle, -0.08), 'grain');
    const sg = this.saddleG = new THREE.Group(); B.add(sg);
    const patch = (fn, nA, nB, mat, par) => { const pos = [], uv = [], idx = [], v = new THREE.Vector3();
      for (let i = 0; i <= nA; i++) for (let j = 0; j <= nB; j++) { const [t, ph, off] = fn(i / nA, j / nB); this.torsoPt(t, ph, off, v); pos.push(v.x, v.y, v.z); uv.push(j / nB, 1 - i / nA); }
      for (let i = 0; i < nA; i++) for (let j = 0; j < nB; j++) { const a = i * (nB + 1) + j, b = a + nB + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return mesh(geo, mat, par); };
    // Sitz: hinten hoher, runder Efter, tiefster Punkt in der Mitte, vorne schmaler Vorderzwiesel
    const sB = -0.05, sF = 0.44, hwS = a => 0.52 * Math.pow(Math.sin(Math.min(1, 0.5 + a / 0.3 * 0.5) * Math.PI / 2), 0.7) * lerp(1, 0.42, smooth01((a - 0.4) / 0.6));
    const seatT = (a, x) => lerp(sB + 0.06 * x * x, sF - 0.03 * x * x, a);
    const seatOff = (a, x) => 0.045 + 0.075 * Math.pow(smooth01((0.32 - a) / 0.32), 1.5) * (1 - 0.45 * x * x) + 0.05 * smooth01((a - 0.78) / 0.22) * (1 - 0.7 * x * x) + 0.008 * x * x;
    patch((a, b) => { const x = b * 2 - 1; return [seatT(a, x), x * hwS(a), seatOff(a, x)]; }, 24, 18, sm, sg);
    { const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24; pts.push(TP(seatT(a, -1), -hwS(a), seatOff(a, -1) + 0.003)); }
      for (let i = 1; i <= 12; i++) { const x = -1 + i / 6; pts.push(TP(seatT(1, x), x * hwS(1), seatOff(1, x) + 0.003)); }
      for (let i = 23; i >= 0; i--) { const a = i / 24; pts.push(TP(seatT(a, 1), hwS(a), seatOff(a, 1) + 0.003)); }
      for (let i = 11; i >= 1; i--) { const x = -1 + i / 6; pts.push(TP(seatT(0, x), x * hwS(0), seatOff(0, x) + 0.003)); }
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 120, 0.0075, 6, true), smDp, sg, 0, 0, 0, false); }
    // Rückseite des Efters und Vorderseite des Zwiesels (geschlossen statt hohl)
    patch((a, b) => { const x = b * 2 - 1; return [seatT(0, x) - 0.015 * a, x * hwS(0) * (1 + 0.1 * a), lerp(seatOff(0, x), 0.03, a)]; }, 4, 18, smDp, sg);
    patch((a, b) => { const x = b * 2 - 1; return [sF + 0.01 * a, x * hwS(1), lerp(seatOff(1, x), 0.03, a)]; }, 3, 12, smDp, sg);
    for (const sx of [1, -1]) {
      // Sattelblatt: vorgeschnitten, unten abgerundet, mit Ziernaht am Rand
      const fTop = 0.5, fBot = 1.6;
      const fT = (a, b) => { const k = smooth01((a - 0.6) / 0.4), tF = 0.43 + 0.13 * a - 0.07 * k * k, tB = -0.035 + 0.1 * a + 0.14 * k * k; return lerp(tB, tF, b); };
      const flapOff = a => 0.04 + 0.012 * a;
      patch((a, b) => [fT(a, b), sx * lerp(fTop, fBot, a), flapOff(a)], 16, 14, smP, sg);
      // Pausche (Kniepolster) vorne unter dem Blatt
      patch((a, b) => { const aa = lerp(0.08, 0.8, a); return [fT(aa, 1) - 0.08 + 0.065 * b, sx * lerp(fTop, fBot, aa), flapOff(aa) + 0.014 * Math.pow(Math.sin(Math.PI * a), 0.5) * Math.sin(Math.PI * b) + 0.002]; }, 12, 8, smP, sg);
      // Sattelblättchen über der Steigbügelaufhängung
      patch((a, b) => [lerp(0.3, 0.44, b) - 0.02 * a * (1 - b), sx * lerp(0.47, 0.8 + 0.05 * Math.sin(Math.PI * b), a), 0.056 + 0.004 * a], 6, 10, smP, sg);
      // Steigbügelriemen: kommt unter dem Blättchen heraus, liegt auf dem Blatt und hängt dann frei
      const stT = 0.33, sy = this.bodyY - 0.58;
      const leath = run(16, s => { const ph = sx * lerp(0.82, fBot, s); return onT(stT + 0.012 * (1 - s), ph, flapOff((Math.abs(ph) - fTop) / (fBot - fTop)) + 0.007); });
      const lb = leath[leath.length - 1].p, eye = new THREE.Vector3(lb.x + sx * 0.03, sy + 0.135, lb.z);
      strapM(leath, 0.026, 0.005, smD, sg); buckleAt(leath, 3, metal, sg, 0.014);
      // frei hängender Teil des Riemens: folgt dem Steigbügel (und damit dem Fuß des Reiters)
      const hang = mesh(new THREE.BoxGeometry(0.026, 1, 0.005), smD, sg, 0, 0, 0, false); hang.geometry.translate(0, -0.5, 0);
      // Steigbügel: Bügel mit Öse oben, breite Trittfläche mit Gummieinlage
      const st = new THREE.Group(); st.position.set(eye.x, sy, eye.z); sg.add(st);
      (this.stirrups = this.stirrups || []).push({ st, hang, top: lb.clone(), base: new THREE.Vector3(eye.x, sy, eye.z), sx });
      const bow = mesh(new THREE.TorusGeometry(0.066, 0.0085, 8, 24, Math.PI), metal, st, 0, 0.002, 0, false); bow.rotation.y = Math.PI / 2; bow.scale.y = 1.55;
      mesh(new THREE.BoxGeometry(0.012, 0.022, 0.03), metal, st, 0, 0.11, 0, false);
      mesh(new THREE.BoxGeometry(0.058, 0.01, 0.142), metal, st, 0, 0, 0, false);
      for (let k = -2; k <= 2; k++) mesh(new THREE.BoxGeometry(0.05, 0.008, 0.013), stdMat('#25252a', { roughness: 0.9 }), st, 0, 0.008, k * 0.026, false);
      // D-Ring vorne am Sattel
      { const dp = TP(0.43, sx * 0.5, 0.066); const dr = mesh(new THREE.TorusGeometry(0.016, 0.0035, 6, 12, Math.PI), metal, sg, dp.x, dp.y, dp.z, false); dr.rotation.set(0, Math.PI / 2, -Math.PI / 2); }
      // Gurtschnallen unter dem Blatt
      for (const dt of [-0.025, 0.025]) { const q = onT(0.37 + dt, sx * 1.52, 0.03); buckleAt([{ p: TP(0.37 + dt, sx * 1.4, 0.03), n: q.n }, q, { p: TP(0.37 + dt, sx * 1.64, 0.03), n: q.n }], 1, metal, sg, 0.014); }
    }
    // Sattelgurt: anatomisch, unter dem Bauch breiter
    patch((a, b) => { const ph = lerp(1.5, Math.PI * 2 - 1.5, a), w = 0.028 + 0.022 * gss(Math.abs(ph - Math.PI), 0, 0.5); return [0.37 + (b * 2 - 1) * w, ph, 0.014]; }, 30, 4, smDp, sg);
    // Pferdedecke
    const blm = stdMat(T.blanket, { roughness: 0.92, side: THREE.DoubleSide });
    const blg = this.blanketG = new THREE.Group(); B.add(blg);
    this.sheet(-0.97, 0.9, (t) => { const e = 1.95 - 0.35 * gss(t, -0.45, 0.25) - 0.25 * gss(t, 0.9, 0.08); return [-e, e]; }, (t) => 0.025 + 0.02 * gss(t, -0.7, 0.3), 30, 30, blm, blg);
    const band = stdMat('#ffffff', { roughness: 0.6 });
    for (const sx of [1, -1]) this.sheet(-0.97, 0.9, (t) => { const e = 1.95 - 0.35 * gss(t, -0.45, 0.25) - 0.25 * gss(t, 0.9, 0.08); return sx > 0 ? [e - 0.06, e] : [-e, -e + 0.06]; }, (t) => 0.032 + 0.02 * gss(t, -0.7, 0.3), 30, 2, band, blg);
    for (const t of [0.0, 0.3]) this.sheet(t, t + 0.04, () => [1.9, 4.38], () => 0.03, 2, 16, band, blg);
    this.blanketMat = blm; this.blanketBand = band;
    this.buildExtras();
  }
  // Gewonnene Extras: Bandagen (Fleece, um die Röhrbeine gewickelt) und Fliegenohren (gehäkelte Ohrenhaube)
  buildExtras() {
    const T = this.tack;
    if (T.wraps) { const wg = this.wrapsG = new THREE.Group(); this.group.add(wg); wg.visible = false;
      const c = mkCanvas(64, 128), x = c.getContext('2d'); x.fillStyle = T.wraps; x.fillRect(0, 0, 64, 128);
      for (let i = 0; i < 900; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)'; x.fillRect(Math.random() * 64, Math.random() * 128, 1.5, 1.5); }
      for (let y = 6; y < 128; y += 16) { x.fillStyle = 'rgba(0,0,0,0.18)'; x.save(); x.translate(0, y); x.rotate(-0.12); x.fillRect(-8, 0, 90, 2); x.restore(); }
      const wm = new THREE.MeshStandardMaterial({ color: '#ffffff', map: canvasTexture(c), roughness: 1 });
      this.legs.forEach(lg => { const l = lg.l, top = -0.05, bot = -l + 0.06;
        const w = mesh(new THREE.LatheGeometry([[0.06, bot - 0.012], [0.071, bot], [0.07, (top + bot) / 2], [0.07, top], [0.062, top + 0.012]].map(([r, y]) => new THREE.Vector2(r, y)), 18), wm, lg.knee); w.scale.set(0.86, 1, 1.15); w.position.z = -0.006; (this.wrapMeshes = this.wrapMeshes || []).push(w); });
    }
    if (T.bonnet && this.ears) { const bm = new THREE.MeshStandardMaterial({ color: T.bonnet, roughness: 1, map: fabricTexture('knit') }); const bgp = this.bonnetG = [];
      this.ears.forEach(eg => { const e = mesh(new THREE.LatheGeometry([[0.001, -0.01], [0.054, 0.02], [0.056, 0.085], [0.036, 0.15], [0.004, 0.205]].map(([r, y]) => new THREE.Vector2(r, y)), 12), bm, eg, 0, 0, 0); e.scale.z = 0.66; e.visible = false; bgp.push(e);
        const tas = mesh(new THREE.SphereGeometry(0.018, 8, 6), stdMat(shade(T.bonnet, 0.25), { roughness: 1 }), eg, 0, 0.215, 0, false); tas.visible = false; bgp.push(tas); });
      const cap = mesh(new THREE.SphereGeometry(0.16, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.32), bm, this.head, 0, 0.065, -0.07); cap.scale.set(0.9, 0.55, 0.75); cap.rotation.x = 0.25; cap.visible = false; bgp.push(cap);
    }
  }
  // Punkt auf dem Fell (für Dreckflecken beim Putzen)
  surfacePoint(t, phi, off = 0.02) { return this.torsoPt(t, phi, off, new THREE.Vector3()); }
  setGear(g) {
    Object.assign(this.gear, g); const G2 = this.gear;
    this.halterG.visible = !!G2.halter; this.bridleG.visible = !!G2.bridle; this.reins.forEach(r => r.visible = !!G2.bridle);
    this.padG.visible = !!(G2.pad || G2.saddle); this.saddleG.visible = !!G2.saddle; this.blanketG.visible = !!G2.blanket;
    if (this.wrapsG) this.wrapMeshes.forEach(w => w.visible = !!(G2.saddle || G2.wraps));
    if (this.bonnetG) this.bonnetG.forEach(b => b.visible = !!G2.bridle);
    if (this.surcG) this.surcG.visible = !!G2.surcingle;
    // Abschwitzdecke (Fleece) statt Stalldecke
    if (this.blanketMat) { this.blanketMat.color.set(G2.cooler ? (this.tack.cooler || '#24365e') : this.tack.blanket); this.blanketMat.roughness = G2.cooler ? 1 : 0.92; this.blanketBand.color.set(G2.cooler ? '#d8c08a' : '#ffffff'); }
  }
  startJump(dur) { if (this.jumpT >= 0) return false; this.jumpT = 0; this.jumpDur = dur || 0.9; return true; }
  update(dt) {
    this.t += dt; const sp = this.speed, g = this.gait, S = this.S;
    let freq = 0, amp = 0, bob = 0, offs = [0, 0, 0, 0];
    if (sp > 0.08) {
      if (g === 'galopp') { freq = sp / 3.2 / S; amp = 0.75; bob = 0.1; offs = [0.3, 0.45, 0.0, 0.15]; }
      else if (g === 'trab') { freq = sp / 2.6 / S; amp = 0.55; bob = 0.07; offs = [0, 0.5, 0.5, 0]; }
      else { freq = sp / 1.6 / S; amp = 0.38; bob = 0.02; offs = [0.25, 0.75, 0, 0.5]; }
      freq = Math.min(freq, 2.6);
    }
    this.phase += dt * freq * Math.PI * 2;
    const jumping = this.jumpT >= 0;
    let by = 0, brx = 0;
    if (jumping) {
      this.jumpT += dt / this.jumpDur; const j = this.jumpT;
      if (j >= 1) { this.jumpT = -1; this.jumpH = 0; }
      else { this.jumpH = Math.sin(Math.PI * j) * this.jumpPeak; by = this.jumpH / S; brx = -Math.cos(Math.PI * j) * 0.28; }
    }
    const k = Math.min(1, dt * 10);
    this.legs.forEach((lg, i) => {
      let hx = 0, kx = 0;
      if (this.jumpT >= 0) { hx = lg.front ? -1.0 : 0.7; kx = lg.front ? 1.9 : 0.9; }
      else if (freq > 0) { const p = this.phase + offs[i] * Math.PI * 2; hx = Math.sin(p) * amp * (lg.front ? 1 : 0.85); kx = Math.max(0, -Math.cos(p)) * amp * (lg.front ? 1.7 : 1.1); }
      else if (this.headDown < 0.5 && Math.sin(this.t * 0.3 + i) > 0.97 && i === 3) { kx = 0.5; }
      if (i === this.liftLeg) { hx = lg.front ? 0.35 : -0.45; kx = lg.front ? 1.75 : 1.5; }
      lg.hip.rotation.x += (hx - lg.hip.rotation.x) * k; lg.knee.rotation.x += (kx - lg.knee.rotation.x) * k;
    });
    if (!jumping && freq > 0) { by = g === 'galopp' ? (Math.sin(this.phase) * 0.5 + 0.5) * bob : Math.abs(Math.sin(this.phase * 2)) * bob; brx = g === 'galopp' ? Math.sin(this.phase) * 0.05 : 0; }
    this.body.position.y = by; this.body.rotation.x += (brx - this.body.rotation.x) * Math.min(1, dt * 12);
    this.headDown += (this.headTarget - this.headDown) * Math.min(1, dt * 2.2);
    const hd = this.headDown; const gal = (g === 'galopp' && sp > 1) ? 1 : 0;
    this.neck.rotation.x = lerp(0.62, 2.15, hd) + gal * 0.3 + Math.sin(this.t * 0.7) * 0.03 * (1 - hd) + (freq > 0 ? Math.sin(this.phase * 2) * 0.03 : 0);
    this.head.rotation.x = lerp(0.27, -0.75, hd) + (hd > 0.6 ? Math.sin(this.t * 7) * 0.08 : 0);
    this.head.rotation.y = Math.sin(this.t * 0.4) * 0.15 * (1 - Math.min(1, sp));
    this.tail.rotation.x += ((gal ? -0.35 : 0.35) - this.tail.rotation.x) * Math.min(1, dt * 3);
    this.tail.rotation.z = Math.sin(this.t * 1.7) * 0.12 + (Math.sin(this.t * 0.31) > 0.9 ? Math.sin(this.t * 14) * 0.3 : 0);
    this.earT -= dt; if (this.earT < 0) { this.earT = rand(1.5, 5); this.earTarget = rand(-0.4, 0.4); }
    const br = 1 + Math.sin(this.t * (sp > 3 ? 4.5 : 1.4)) * (sp > 3 ? 0.012 : 0.006); this.torso[0].scale.set(br, br, 1);
    this.blinkT = (this.blinkT == null ? rand(2, 6) : this.blinkT) - dt; if (this.blinkLids) { const closed = this.blinkT < 0.13; this.blinkLids.forEach(l => l.visible = closed); if (this.blinkT < 0) this.blinkT = rand(2.5, 7); }
    if (this.ears) this.ears.forEach((e, i) => { e.rotation.x += ((this.earTarget || 0) * (i ? 1 : -0.6) - e.rotation.x) * Math.min(1, dt * 6); });
    if (this.gear.bridle) this.updateReins();
    if (this.stirrups && this.saddleG.visible) this.updateStirrups(dt);
  }
  // Steigbügel: beim Reiten stehen die Füße drin, sonst hängen sie am Sattel
  updateStirrups(dt) {
    const R = this.rider, sg = this.saddleG, ridden = R && R.legs && R.legs[0].foot && R.group.parent && R.anim === 'ride';
    if (ridden) this.group.updateMatrixWorld(true);
    this.stirrups.forEach((S, i) => {
      let tgt = S.base;
      if (ridden) { const ft = R.legs[S.sx > 0 ? 0 : 1].foot; tgt = sg.worldToLocal(ft.getWorldPosition(_v1)).add(_v2.set(0, -0.025 / this.S, 0)); }
      else if (this.stirrupsUp) tgt = _v1.copy(S.top).add(_v2.set(S.sx * 0.02, -0.12, 0));
      S.st.position.lerp(tgt, ridden ? 1 : Math.min(1, dt * 8)); S.st.rotation.z = 0;
      const top = S.top, b = S.st.position, dx = b.x - top.x, dy = b.y + 0.11 - top.y, dz = b.z - top.z, len = Math.max(0.01, Math.hypot(dx, dy, dz));
      S.hang.position.copy(top); S.hang.scale.set(1, len, 1); S.hang.quaternion.setFromUnitVectors(_DOWN, _v3.set(dx / len, dy / len, dz / len));
    });
  }
  updateReins() {
    // EIN durchgehender Zügel: vom linken Gebissring über die Hände (oder über den Hals) zum rechten Gebissring
    this.group.updateMatrixWorld(true);
    const B = this.body, ridden = !!this.riderHands, R = this.rider;
    const bl = B.worldToLocal(this.bitL.getWorldPosition(new THREE.Vector3())), br = B.worldToLocal(this.bitR.getWorldPosition(new THREE.Vector3()));
    const pts = this._rp || (this._rp = Array.from({ length: 61 }, () => new THREE.Vector3()));
    const seg = (from, to, i0, n, sagF, bulge) => { const d = from.distanceTo(to), sag = Math.sqrt(3 * d * Math.max(0, sagF * d - d) / 8);
      for (let k = 0; k <= n; k++) { const u = k / n, w = 4 * u * (1 - u); const p = pts[i0 + k].copy(from).lerp(to, u); p.y -= sag * w; if (bulge) p.x += bulge(u); } };
    if (ridden) {
      let hl, hr;
      if (R && R.arms && R.arms[0].hand && R.group.parent) { hl = B.worldToLocal(R.arms[0].hand.getWorldPosition(new THREE.Vector3())); hr = B.worldToLocal(R.handR.getWorldPosition(new THREE.Vector3())); }
      else { hl = this.riderHands.clone().add(new THREE.Vector3(0.07, 0, 0)); hr = this.riderHands.clone().add(new THREE.Vector3(-0.07, 0, 0)); }
      seg(bl, hl, 0, 20, 1.04, u => 0.02 * Math.sin(Math.PI * u));
      // das Zügelende hängt zwischen den Händen nach unten
      const mid = hl.clone().lerp(hr, 0.5); for (let k = 0; k <= 20; k++) { const u = k / 20; const p = pts[20 + k].copy(hl).lerp(hr, u); p.y -= 0.2 * Math.sin(Math.PI * u); p.z -= 0.05 * Math.sin(Math.PI * u); }
      seg(hr, br, 40, 20, 1.04, u => -0.02 * Math.sin(Math.PI * u));
    } else {
      // nicht geritten: der Zügel liegt über dem Hals, vor dem Widerrist
      const W = new THREE.Vector3(0, this.backY + 0.1, 0.62);
      const wl = W.clone().add(new THREE.Vector3(0.05, 0, 0)), wr = W.clone().add(new THREE.Vector3(-0.05, 0, 0));
      seg(bl, wl, 0, 28, 1.07, u => 0.2 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15)), 0.6));
      for (let k = 0; k <= 4; k++) { const u = k / 4; pts[28 + k].copy(wl).lerp(wr, u); pts[28 + k].y += 0.03 * Math.sin(Math.PI * u); }
      seg(wr, br, 32, 28, 1.07, u => -0.2 * Math.pow(Math.sin(Math.PI * Math.min(1, (1 - u) * 1.15)), 0.6));
    }
    bendStrap(this.reins[0].geometry, pts, 0.022, 0.006);
  }
  dispose() { if (this.group.parent) this.group.parent.remove(this.group); disposeTree(this.group); }
}

// ---------------- FIGUR ----------------
const _texCache = {};
function hairTexture(col) {
  const k = 'h' + col; if (_texCache[k]) return _texCache[k];
  const c = mkCanvas(128, 256), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 128, 256);
  const r = seeded(hashStr(col));
  // feine, fast gerade Haarsträhnen mit wenig Kontrast (sonst wirkt es zickzackig)
  for (let i = 0; i < 900; i++) { const l = r() < 0.5; x.strokeStyle = l ? `rgba(255,255,255,${0.03 + r() * 0.07})` : `rgba(0,0,0,${0.04 + r() * 0.08})`; x.lineWidth = 0.5 + r() * 0.9; const sx = r() * 128, w = (r() - 0.5) * 4; x.beginPath(); x.moveTo(sx, -5); x.bezierCurveTo(sx + w, 80, sx + w, 170, sx + w * 0.5, 262); x.stroke(); }
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.12)'); x.fillStyle = g; x.fillRect(0, 0, 128, 256);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; return (_texCache[k] = t);
}
function fabricTexture(kind) {
  const k = 'f' + kind; if (_texCache[k]) return _texCache[k];
  const c = mkCanvas(128, 128), x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128);
  if (kind === 'knit') { for (let y = 0; y < 128; y += 4) for (let xx = 0; xx < 128; xx += 4) { const v = 238 + ((xx / 4 + y / 4) % 2) * 8 + Math.random() * 8; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(xx, y, 4, 2); } }
  else { for (let i = -128; i < 128; i += 3) { x.strokeStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.05})`; x.lineWidth = 1; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 128, 128); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return (_texCache[k] = t);
}

// ---------- Gesichts-Textur: Augenbrauen, Lider, Lippen, Sommersprossen – auf die Kopfkugel gemalt ----------
const FACE_R = 0.11, FACE_SX = 0.86, FACE_SY = 1.13, FACE_SZ = 0.98;
function faceUV(X, Y, W, H) { // Punkt vorne auf dem Gesicht (Kopf-Koordinaten) -> Pixel auf der Textur
  const nx = clamp(X / (FACE_R * FACE_SX), -0.99, 0.99), ny = clamp(Y / (FACE_R * FACE_SY), -0.99, 0.99);
  const th = Math.acos(ny), st = Math.max(0.05, Math.sin(th)), ph = Math.acos(clamp(-nx / st, -1, 1));
  return [ph / (Math.PI * 2) * W, th / Math.PI * H];
}
function faceTexture(L, closed) {
  const eyesC = L.eyes || ['#6b4a2e', '#3d6fa8', '#4f7a3a', '#5a3a22'][Math.abs(hashStr(L.skin + L.hair + (L.shirt || ''))) % 4];
  const key = 'face' + [L.skin, L.hair, L.lips, L.makeup, L.freckles, L.adult, L.male, L.brows, L.blush, L.liner, L.glitter, eyesC, closed ? 'zu' : ''].join('|'); if (_texCache[key]) return _texCache[key];
  const W = 1024, H = 512, c = mkCanvas(W, H), x = c.getContext('2d'); const sk = new THREE.Color(L.skin);
  const css = (col, a = 1) => { const h = col.getHex(); return `rgba(${h >> 16 & 255},${h >> 8 & 255},${h & 255},${a})`; };
  x.fillStyle = L.skin; x.fillRect(0, 0, W, H);
  // feine Hautstruktur
  const r = seeded(hashStr(L.skin)); for (let i = 0; i < 9000; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(90,40,30,0.03)'; x.fillRect(r() * W, r() * H, 2, 2); }
  const P = (X, Y) => faceUV(X, Y, W, H); const pxs = P(0.01, 0)[0] - P(0, 0)[0]; // Pixel pro cm ungefähr
  const blob = (X, Y, rad, col, a) => { const [u, v] = P(X, Y), rr = rad * pxs * 100; const g = x.createRadialGradient(u, v, 0, u, v, rr); g.addColorStop(0, css(col, a)); g.addColorStop(1, css(col, 0)); x.fillStyle = g; x.fillRect(u - rr, v - rr, rr * 2, rr * 2); };
  const warm = sk.clone().lerp(new THREE.Color('#d9645a'), 0.55), dark = sk.clone().multiplyScalar(0.72), shadow = sk.clone().lerp(new THREE.Color('#5a2f28'), 0.35);
  // Wangen leicht rosig, Schatten unter Wangenknochen & um die Augen
  for (const s of [1, -1]) { blob(s * 0.05, -0.022, 0.025, warm, L.makeup ? 0.28 : 0.16); blob(s * 0.036, 0.012, 0.02, shadow, 0.18); blob(s * 0.058, -0.045, 0.02, shadow, 0.08); }
  blob(0, -0.02, 0.012, warm, 0.1); // Nasenspitze
  if (L.blush) for (const s of [1, -1]) { blob(s * 0.052, -0.019, 0.03, new THREE.Color(L.blush), 0.4); blob(s * 0.05, -0.015, 0.014, new THREE.Color(L.blush).lerp(new THREE.Color('#ffffff'), 0.3), 0.18); } // Rouge
  // Augenlider-Schatten / Lidschatten
  for (const s of [1, -1]) blob(s * 0.035, 0.022, 0.014, L.makeup ? new THREE.Color(L.makeup === true ? '#a87a9a' : L.makeup) : dark, L.makeup ? 0.45 : 0.22);
  // Augenbrauen: viele feine Härchen
  const bc = new THREE.Color(L.brows || L.hair).multiplyScalar(0.8);
  for (const s of [1, -1]) { for (let i = 0; i < 70; i++) { const t = i / 70, X = s * (0.017 + t * 0.036), Y = 0.036 + Math.sin(t * Math.PI * 0.9) * 0.007 - t * 0.003 + (L.male ? 0.0 : 0.001);
      const [u, v] = P(X, Y); x.strokeStyle = css(bc, 0.35 + r() * 0.4); x.lineWidth = L.male ? 2.4 : 1.7; x.beginPath(); x.moveTo(u + (r() - 0.5) * 3, v + (r() - 0.5) * (L.male ? 9 : 6)); x.lineTo(u + s * 7 + (r() - 0.5) * 2, v - 3 + (r() - 0.5) * 3); x.stroke(); } }
  // Lidfalte
  for (const s of [1, -1]) { x.strokeStyle = css(shadow, 0.35); x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 12; i++) { const t = i / 12, [u, v] = P(s * (0.02 + t * 0.03), 0.0255 + Math.sin(t * Math.PI) * 0.005); i ? x.lineTo(u, v) : x.moveTo(u, v); } x.stroke(); }
  // Augen: Mandelform mit Augenweiß, Iris, Pupille, Glanzlicht und Wimpern
  const irisC = new THREE.Color(eyesC);
  for (const s of [1, -1]) {
    const cx = s * 0.0345, cy = 0.0115, hw = 0.0145, hh = closed ? 0.0008 : 0.0066;
    const up = t => P(cx + t * hw, cy + hh * Math.pow(1 - t * t, 0.8) * (1 + 0.25 * s * t) + 0.0006), lo = t => P(cx + t * hw, cy - hh * 0.75 * Math.pow(1 - t * t, 0.9) * (1 - 0.15 * s * t));
    const path = () => { x.beginPath(); for (let i = 0; i <= 24; i++) { const [u, v] = up(-1 + i / 12); i ? x.lineTo(u, v) : x.moveTo(u, v); } for (let i = 24; i >= 0; i--) { const [u, v] = lo(-1 + i / 12); x.lineTo(u, v); } x.closePath(); };
    if (!closed) {
      x.save(); path(); x.clip();
      const [eu, ev] = P(cx, cy); const g0 = x.createLinearGradient(eu, ev - 14, eu, ev + 12); g0.addColorStop(0, '#b8aaa2'); g0.addColorStop(0.45, '#ece6e0'); g0.addColorStop(1, '#ddd2cc'); x.fillStyle = g0; x.fillRect(eu - 60, ev - 30, 120, 60);
      const [iu, iv] = P(cx - s * 0.0006, cy + 0.0004); const ir = Math.abs(P(cx + 0.0069, cy)[0] - P(cx, cy)[0]);
      const ig = x.createRadialGradient(iu, iv, ir * 0.25, iu, iv, ir); ig.addColorStop(0, css(irisC.clone().lerp(new THREE.Color('#d8b060'), 0.35))); ig.addColorStop(0.7, css(irisC)); ig.addColorStop(1, css(irisC.clone().multiplyScalar(0.35)));
      x.fillStyle = ig; x.beginPath(); x.ellipse(iu, iv, Math.abs(ir), Math.abs(ir) * 1.05, 0, 0, 7); x.fill();
      for (let k = 0; k < 40; k++) { const a = k / 40 * 6.28; x.strokeStyle = `rgba(${k % 2 ? '255,255,255' : '0,0,0'},0.12)`; x.lineWidth = 1; x.beginPath(); x.moveTo(iu + Math.cos(a) * ir * 0.4, iv + Math.sin(a) * ir * 0.4); x.lineTo(iu + Math.cos(a) * ir * 0.95, iv + Math.sin(a) * ir * 0.95); x.stroke(); }
      x.fillStyle = '#0b0807'; x.beginPath(); x.ellipse(iu, iv, Math.abs(ir) * 0.38, Math.abs(ir) * 0.4, 0, 0, 7); x.fill();
      x.fillStyle = 'rgba(255,255,255,0.9)'; x.beginPath(); x.arc(iu + Math.abs(ir) * 0.35, iv - Math.abs(ir) * 0.38, Math.abs(ir) * 0.2, 0, 7); x.fill();
      const sh = x.createLinearGradient(eu, ev - 16, eu, ev - 2); sh.addColorStop(0, 'rgba(60,30,25,0.45)'); sh.addColorStop(1, 'rgba(60,30,25,0)'); x.fillStyle = sh; x.fillRect(eu - 60, ev - 30, 120, 30);
      x.restore();
    }
    // Wimpernkranz oben (dick) & unten (fein)
    x.strokeStyle = '#1a1210'; x.lineCap = 'round'; x.lineWidth = L.male ? 3 : L.liner ? 7 : (L.makeup || L.mascara ? 5.5 : 4.2); x.beginPath(); for (let i = 0; i <= 24; i++) { const [u, v] = up(-1 + i / 12); i ? x.lineTo(u, v) : x.moveTo(u, v); } x.stroke();
    if (!L.male) for (let i = 2; i <= 22; i += 2) { const t = -1 + i / 12, [u, v] = up(t); x.lineWidth = 1.6; x.beginPath(); x.moveTo(u, v); x.lineTo(u + s * t * 4 + s * 3, v - 6 - (1 - t * t) * 3); x.stroke(); }
    if (L.liner) { const [u, v] = up(s > 0 ? 1 : -1); x.strokeStyle = L.liner === true ? '#141010' : L.liner; x.lineWidth = 4.5; x.beginPath(); x.moveTo(u - s * 6, v + 1); x.lineTo(u + s * 13, v - 8); x.stroke(); }
    if (L.glitter) for (let i = 0; i < 26; i++) { const t = -0.9 + r() * 1.8, [u, v] = up(t); x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.95)' : 'rgba(255,215,120,0.95)'; x.beginPath(); x.arc(u + (r() - 0.5) * 6, v - 4 - r() * 9, 1 + r() * 1.3, 0, 7); x.fill(); }
    if (!closed) { x.strokeStyle = css(dark, 0.6); x.lineWidth = 1.4; x.beginPath(); for (let i = 3; i <= 24; i++) { const [u, v] = lo(-1 + i / 12); i > 3 ? x.lineTo(u, v) : x.moveTo(u, v); } x.stroke(); }
  }
  // Nasenlöcher & Nasenflügel
  for (const s of [1, -1]) { const [u, v] = P(s * 0.0085, -0.031); x.fillStyle = css(shadow.clone().multiplyScalar(0.6), 0.55); x.beginPath(); x.ellipse(u, v, 4, 2.6, s * 0.4, 0, 7); x.fill(); blob(s * 0.014, -0.026, 0.006, shadow, 0.25); }
  // Lippen mit Amorbogen
  const lipC = new THREE.Color(L.lips || '#c46a6a').lerp(sk, L.lips ? 0.1 : 0.45); const mY = -0.049, mw = L.male ? 0.02 : 0.0195;
  const lp = (t, up) => { const X = t * mw, k = 1 - t * t; const Y = mY + (up ? (0.0062 * k + 0.0018 * Math.exp(-((Math.abs(t) - 0.28) ** 2) / 0.02) - 0.0014 * Math.exp(-(t * t) / 0.01)) : -0.0075 * k); return P(X, Y); };
  x.fillStyle = css(lipC, 1); x.beginPath(); for (let i = 0; i <= 30; i++) { const [u, v] = lp(-1 + i / 15, true); i ? x.lineTo(u, v) : x.moveTo(u, v); } for (let i = 30; i >= 0; i--) { const [u, v] = lp(-1 + i / 15, false); x.lineTo(u, v); } x.closePath(); x.fill();
  x.fillStyle = css(lipC.clone().lerp(new THREE.Color('#ffffff'), 0.25), 0.4); { const [u, v] = P(0, mY - 0.004); x.beginPath(); x.ellipse(u, v, 10, 3, 0, 0, 7); x.fill(); }
  x.strokeStyle = css(lipC.clone().multiplyScalar(0.55), 0.8); x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 20; i++) { const t = -1 + i / 10, [u, v] = P(t * mw * 1.02, mY + 0.0006 - 0.0012 * (1 - t * t)); i ? x.lineTo(u, v) : x.moveTo(u, v); } x.stroke();
  blob(0, mY - 0.014, 0.008, shadow, 0.12); // Schatten unter der Unterlippe
  // Sommersprossen
  if (L.freckles) for (let i = 0; i < 70; i++) { const s = r() < 0.5 ? 1 : -1; const [u, v] = P(s * (0.012 + r() * 0.05), -0.005 - r() * 0.03); x.fillStyle = css(dark.clone().lerp(new THREE.Color('#8a4a2a'), 0.4), 0.35 + r() * 0.3); x.beginPath(); x.arc(u, v, 1.2 + r() * 1.6, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return (_texCache[key] = t);
}
function irisTexture(col) {
  const key = 'iris' + col; if (_texCache[key]) return _texCache[key];
  const c = mkCanvas(128, 128), x = c.getContext('2d'); x.fillStyle = '#f4f1ec'; x.fillRect(0, 0, 128, 128);
  const g = x.createRadialGradient(64, 64, 10, 64, 64, 64); const base = new THREE.Color(col); g.addColorStop(0, '#' + base.clone().lerp(new THREE.Color('#e8c070'), 0.35).getHexString()); g.addColorStop(0.6, col); g.addColorStop(0.92, '#' + base.clone().multiplyScalar(0.45).getHexString()); g.addColorStop(1, '#1a1210');
  x.fillStyle = g; x.beginPath(); x.arc(64, 64, 64, 0, 7); x.fill();
  for (let i = 0; i < 90; i++) { const a = Math.random() * 7; x.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},0.15)`; x.lineWidth = 1; x.beginPath(); x.moveTo(64 + Math.cos(a) * 22, 64 + Math.sin(a) * 22); x.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); x.stroke(); }
  x.fillStyle = '#080606'; x.beginPath(); x.arc(64, 64, 21, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return (_texCache[key] = t);
}
// Kopfform: Kugel, geformt zu Stirn, Augenhöhlen, Wangenknochen, Nase, Kiefer und Kinn
// Grundform ohne Gesichtszüge (Einheitskugel -> Kopf): schmaler Kiefer, kein Ballon hinter dem Kinn – auch für die Haarkappe
function headShape(ux, uy, uz, L) {
  let x = ux * FACE_R * FACE_SX, y = uy * FACE_R * FACE_SY, z = uz * FACE_R * FACE_SZ; const s = clamp(-uy, 0, 1);
  x *= 1 - (L.male ? 0.3 : 0.4) * Math.pow(s, 1.6); // Wangen -> Kiefer -> Kinn
  if (z < 0) z *= 1 - 0.4 * Math.pow(s, 1.3); else z *= 1 - 0.14 * Math.pow(s, 1.4); // Hinterkopf geht unten in den Nacken über
  if (uy < 0) y *= 1 - 0.09 * uy * uy; // Kinn etwas höher
  if (y > 0.05) z *= 1 - 0.04 * (y - 0.05) / 0.07;
  return [x, y, z];
}
function headGeometry(L) {
  const key = 'headgeo2' + (L.male ? 'm' : 'f') + (L.adult ? 'a' : 'k'); if (_texCache[key]) return _texCache[key];
  const g = new THREE.SphereGeometry(FACE_R, 72, 56); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let [x, y, z] = headShape(p.getX(i) / FACE_R, p.getY(i) / FACE_R, p.getZ(i) / FACE_R, L);
    const front = clamp(z / (FACE_R * 0.7), 0, 1);
    if (front > 0) {
      let d = 0;
      for (const sx of [1, -1]) {
        d -= 0.004 * Math.exp(-(((x - sx * 0.035) / 0.016) ** 2) - (((y - 0.011) / 0.012) ** 2)); // Augenhöhle
        d += 0.0035 * Math.exp(-(((x - sx * 0.036) / 0.022) ** 2) - (((y - 0.035) / 0.007) ** 2)); // Brauenbogen
        d += 0.006 * Math.exp(-(((x - sx * 0.052) / 0.018) ** 2) - (((y + 0.012) / 0.014) ** 2)); // Wangenknochen
        d += 0.004 * Math.exp(-(((x - sx * 0.012) / 0.0085) ** 2) - (((y + 0.028) / 0.0075) ** 2)); // Nasenflügel (rund)
      }
      const ny = clamp((0.022 - y) / 0.052, 0, 1), nw = clamp((0.028 - y) / 0.012, 0, 1) * clamp((y + 0.034) / 0.01, 0, 1); d += (0.003 + 0.0095 * Math.pow(ny, 1.5)) * Math.exp(-((x / (0.0075 + 0.0055 * ny)) ** 2)) * nw * nw * (3 - 2 * nw); // Nasenrücken (weich, nicht spitz)
      d += 0.0095 * Math.exp(-((x / 0.011) ** 2) - (((y + 0.026) / 0.009) ** 2)); // Nasenspitze (rundlich)
      d -= 0.0032 * Math.exp(-((x / 0.01) ** 2) - (((y + 0.038) / 0.005) ** 2)); // unter der Nase
      d += 0.004 * Math.exp(-((x / 0.017) ** 2) - (((y + 0.046) / 0.006) ** 2)); // Oberlippe
      d += 0.0035 * Math.exp(-((x / 0.015) ** 2) - (((y + 0.055) / 0.005) ** 2)); // Unterlippe
      d -= 0.003 * Math.exp(-((x / 0.02) ** 2) - (((y + 0.064) / 0.005) ** 2)); // Kinnfalte
      d += 0.0085 * Math.exp(-((x / 0.022) ** 2) - (((y + 0.08) / 0.012) ** 2)); // Kinn
      d -= 0.0022 * Math.exp(-((x / 0.004) ** 2) - (((y + 0.041) / 0.004) ** 2)); // Philtrum-Rinne
      d += 0.0025 * Math.exp(-((x / 0.03) ** 2) - (((y - 0.07) / 0.03) ** 2)); // gewölbte Stirn
      z += d * front;
    }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return (_texCache[key] = g);
}
function headSurfZ(x, y) { // ungefähre Vorderfläche des Kopfes (für Augen)
  const nx = x / (FACE_R * FACE_SX), ny = y / (FACE_R * FACE_SY); return FACE_R * FACE_SZ * Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
}
// Kleidung: welche Teile gehören zu welchem Outfit?
// ---------- Echte Stiefeletten (Jodhpur-Stiefeletten) ----------
// glattes, poliertes Glattleder · knöchelhoher Schaft mit Polsterrand · seitlicher Gummizug (V-Form) · Zuglaschen vorne & hinten
// · Vorderkappe mit Ziernaht · rahmengenähte Sohle · flacher Blockabsatz
function bootFootW(z) { // halbe Breite des Fußes an Stelle z (Ferse -0.07 … Spitze 0.168)
  const zT = 0.168, k = clamp((z - 0.105) / (zT - 0.105), 0, 1);
  return (0.036 + 0.014 * gss(z, 0.085, 0.07) + 0.004 * gss(z, -0.04, 0.05)) * Math.sqrt(Math.max(0, 1 - k * k * k));
}
function bootFootH(z) { // Höhe des Oberleders über der Sohle
  const zT = 0.168, k = clamp((z - 0.12) / (zT - 0.12), 0, 1);
  return (0.03 + 0.04 * smooth01((0.05 - z) / 0.12)) * Math.sqrt(Math.max(0, 1 - k * k));
}
function jodhpurBoot(knee, col, sx) {
  const key = 'jb' + col; const M = _texCache[key] || (_texCache[key] = {
    leather: new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: leatherTex(col, 'grain'), roughness: 0.3, clearcoat: 0.85, clearcoatRoughness: 0.16, sheen: 0.2, sheenColor: new THREE.Color(shade(col, 0.3)) }),
    sole: new THREE.MeshStandardMaterial({ color: '#2b1f18', roughness: 0.75 }),
    heel: new THREE.MeshStandardMaterial({ color: '#3a2a1f', roughness: 0.7 }),
    seam: new THREE.MeshStandardMaterial({ color: shade(col, -0.08), roughness: 0.5 }),
    stitch: new THREE.MeshStandardMaterial({ color: shade(col, 0.22), roughness: 0.6 }),
    elastic: (() => { const c = mkCanvas(32, 64), x = c.getContext('2d'); x.fillStyle = '#1b1b1e'; x.fillRect(0, 0, 32, 64); for (let i = 0; i < 32; i += 3) { x.fillStyle = 'rgba(255,255,255,0.09)'; x.fillRect(i, 0, 1, 64); } return new THREE.MeshStandardMaterial({ color: '#ffffff', map: canvasTexture(c), roughness: 0.95 }); })(),
  });
  const ySole = -0.411, zH = -0.072, zT = 0.168;
  // Oberleder des Fußes als eine glatte Fläche (Ferse → Spann → abgerundete Spitze)
  { const NZ = 26, NA = 18, pos = [], uv = [], idx = [];
    for (let i = 0; i <= NZ; i++) { const z = lerp(zH, zT, i / NZ), w = bootFootW(z), h = bootFootH(z);
      for (let j = 0; j <= NA; j++) { const a = j / NA * Math.PI, c = Math.cos(a), sn = Math.sin(a);
        pos.push(Math.sign(c) * Math.pow(Math.abs(c), 0.75) * w, ySole + h * Math.pow(sn, 0.7), z); uv.push(j / NA, i / NZ); } }
    for (let i = 0; i < NZ; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    mesh(g, M.leather, knee); }
  // Schaft bis knapp über den Knöchel, mit Knöchelwölbung
  { const sh = mesh(new THREE.LatheGeometry([[0.044, -0.395], [0.05, -0.372], [0.0515, -0.34], [0.0495, -0.305], [0.0478, -0.275], [0.0492, -0.252], [0.0462, -0.246]].map(([r, y]) => new THREE.Vector2(r, y)), 26), M.leather, knee, 0, 0, -0.008); sh.scale.z = 1.13;
    const col2 = mesh(new THREE.TorusGeometry(0.0478, 0.0042, 6, 26), M.seam, knee, 0, -0.247, -0.008, false); col2.rotation.x = Math.PI / 2; col2.scale.set(1, 1.13, 1); }
  // Gummizug an beiden Seiten (V-förmig, matt, fein gerippt)
  for (const ex of [1, -1]) { const sh = new THREE.Shape(); sh.moveTo(-0.017, 0); sh.lineTo(0.017, 0); sh.quadraticCurveTo(0.006, -0.05, 0, -0.066); sh.quadraticCurveTo(-0.006, -0.05, -0.017, 0);
    const e = mesh(new THREE.ShapeGeometry(sh, 6), M.elastic, knee, ex * 0.0505, -0.249, -0.008, false); e.rotation.y = ex * Math.PI / 2; e.material.side = THREE.DoubleSide;
    for (const ez of [-1, 1]) { const st = mesh(new THREE.BoxGeometry(0.0015, 0.064, 0.0022), M.stitch, knee, ex * 0.0512, -0.281, -0.008 + ez * 0.011, false); st.rotation.x = ez * 0.27 * ex * 0 + ez * 0.25; } }
  // Zuglaschen: hinten (groß) und vorne (klein)
  { const tb = mesh(new THREE.BoxGeometry(0.02, 0.05, 0.004), M.seam, knee, 0, -0.238, -0.064, false); tb.rotation.x = 0.12;
    const tf = mesh(new THREE.BoxGeometry(0.016, 0.034, 0.004), M.seam, knee, 0, -0.243, 0.049, false); tf.rotation.x = -0.15; }
  // Vorderkappe: Naht quer über die Zehen
  { const pts = []; const z = 0.118, w = bootFootW(z), h = bootFootH(z); for (let j = 0; j <= 16; j++) { const a = j / 16 * Math.PI, c = Math.cos(a), sn = Math.sin(a); pts.push(new THREE.Vector3(Math.sign(c) * Math.pow(Math.abs(c), 0.75) * (w + 0.0012), ySole + (h + 0.0012) * Math.pow(sn, 0.7), z + 0.012 * Math.pow(sn, 2))); }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0016, 4), M.seam, knee, 0, 0, 0, false); }
  // Rahmen + Sohle mit Ziernaht ringsum
  { const out = []; for (let i = 0; i <= 24; i++) { const z = lerp(zH, zT, i / 24); out.push([bootFootW(z) + 0.004, z]); }
    const sh = new THREE.Shape(); sh.moveTo(out[0][0], out[0][1]); out.forEach(([w, z]) => sh.lineTo(w, z)); for (let i = out.length - 1; i >= 0; i--) sh.lineTo(-out[i][0], out[i][1]); sh.closePath();
    const sg = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1, curveSegments: 4 }); sg.rotateX(Math.PI / 2);
    mesh(sg, M.sole, knee, 0, ySole + 0.0005, 0);
    const ring = out.map(([w, z]) => new THREE.Vector3(w - 0.0005, ySole + 0.0025, z)).concat(out.slice().reverse().map(([w, z]) => new THREE.Vector3(-w + 0.0005, ySole + 0.0025, z)));
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 80, 0.0011, 3, true), M.stitch, knee, 0, 0, 0, false); }
  // Blockabsatz (geschichtetes Leder)
  { const hb = mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.016, 16, 1, false, -Math.PI / 2, Math.PI), M.heel, knee, 0, ySole - 0.0205, -0.03); hb.scale.set(1.05, 1, 1.15);
    const hb2 = mesh(new THREE.BoxGeometry(0.0715, 0.016, 0.028), M.heel, knee, 0, ySole - 0.0205, -0.044); 
    mesh(new THREE.BoxGeometry(0.072, 0.0015, 0.066), M.stitch, knee, 0, ySole - 0.016, -0.045, false); }
}
// ---------- Voltigier-Übungen (Arme/Beine; die Lage auf dem Pferd macht sport.js) ----------
const VOLTI_POSE = {
  v_grund: () => ({ lh: [-0.95, -0.95], lz: [0.45, -0.45], kn: [1.05, 1.05], sh: [-0.05, -0.05], shz: [1.45, -1.45], el: [-0.05, -0.05] }),
  v_seit: () => ({ lh: [-1.45, -1.45], lz: [0.06, -0.06], kn: [1.4, 1.4], sh: [-0.05, -0.05], shz: [1.45, -1.45], el: [-0.05, -0.05] }),
  v_bank: () => ({ lh: [-1.57, -1.57], lz: [0.08, -0.08], kn: [1.62, 1.62], sh: [-1.5, -1.5], shz: [0.05, -0.05], el: [0, 0] }),
  v_fahne: () => ({ lh: [-1.57, 0.08], lz: [0.08, -0.02], kn: [1.62, 0.02], sh: [-1.5, -3.05], shz: [0.05, -0.05], el: [0, 0] }),
  v_knien: () => ({ lh: [0.02, 0.02], lz: [0.12, -0.12], kn: [1.6, 1.6], sh: [-0.25, -0.25], shz: [1.35, -1.35], el: [-0.1, -0.1] }),
  v_stehen: () => ({ lh: [-0.28, -0.28], lz: [0.16, -0.16], kn: [0.5, 0.5], sh: [-0.3, -0.3], shz: [1.5, -1.5], el: [-0.05, -0.05] }),
  v_halt: () => ({ lh: [-0.95, -0.95], lz: [0.45, -0.45], kn: [1.05, 1.05], sh: [-0.55, -0.55], shz: [0.12, -0.12], el: [-0.6, -0.6] }),
  clap: t => { const q = Math.sin(t * 14) * 0.18; return { sh: [-1.1, -1.1], shz: [-0.25 - q, 0.25 + q], el: [-0.5, -0.5] }; },
  wave: t => ({ sh: [0.05, -2.7], shz: [0.12, -0.3 + Math.sin(t * 8) * 0.35], el: [-0.24, -0.3] }),
  longe: () => ({ sh: [-0.7, -0.35], shz: [0.45, -0.2], el: [-0.4, -0.5] }),
};
const OUTFITS = {
  reiten: { legs: 'breeches', shoes: 'boots', top: 'shirt' },
  schule: { legs: 'jeans', shoes: 'sneaker', top: 'pulli' },
  fest: { legs: 'bare', shoes: 'ballerina', top: 'dress' },
  bademantel: { legs: 'bare', shoes: 'slipper', top: 'robe' },
  schlafanzug: { legs: 'pyjama', shoes: 'slipper', top: 'shirt' },
  sport: { legs: 'jeans', shoes: 'sneaker', top: 'shirt' },
  volti: { legs: 'pyjama', shoes: 'slipper', top: 'shirt' }, // Voltigieren: Leggings, Turnschläppchen, Shirt
};

// Oberkörper einer Figur: Schultern, Brustkorb, Taille – vorne/hinten unterschiedlich tief, Seiten etwas flacher
function personTorsoGeo(male, adult) {
  const key = 'pt' + (male ? 1 : 0) + (adult ? 1 : 0); if (_texCache[key]) return _texCache[key];
  const Y = [0, 0.08, 0.16, 0.26, 0.34, 0.4, 0.43, 0.455, 0.47];
  const W = male ? [0.14, 0.132, 0.14, 0.155, 0.17, 0.178, 0.162, 0.095, 0.05] : [0.135, 0.116, 0.122, 0.14, 0.154, 0.163, 0.148, 0.09, 0.05];
  const DF = male ? [0.088, 0.082, 0.088, 0.098, 0.1, 0.09, 0.072, 0.05, 0.035] : [0.086, 0.074, 0.078, 0.088, 0.092, 0.084, 0.068, 0.048, 0.035];
  const DB = male ? [0.084, 0.078, 0.08, 0.086, 0.088, 0.084, 0.07, 0.05, 0.035] : [0.082, 0.072, 0.072, 0.078, 0.08, 0.077, 0.066, 0.048, 0.035];
  const cr = (A, y) => { let i = 0; while (i < Y.length - 2 && y > Y[i + 1]) i++; const t = (y - Y[i]) / (Y[i + 1] - Y[i]), p0 = A[Math.max(0, i - 1)], p1 = A[i], p2 = A[i + 1], p3 = A[Math.min(A.length - 1, i + 2)];
    return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t); };
  const NY = 30, NA = 32, pos = [], uv = [], idx = [], ex = 2 / 2.4;
  for (let i = 0; i <= NY; i++) { const y = i / NY * 0.47, w = cr(W, y), df = cr(DF, y), db = cr(DB, y);
    for (let j = 0; j <= NA; j++) { const a = j / NA * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      const x = Math.sign(c) * Math.pow(Math.abs(c), ex) * w, z = Math.sign(sn) * Math.pow(Math.abs(sn), ex) * (sn > 0 ? df : db);
      pos.push(x, y, z); uv.push(j / NA, i / NY); } }
  for (let i = 0; i < NY; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return (_texCache[key] = g);
}
class Person {
  constructor(look) {
    this.look = Object.assign({ skin: '#f3c9a3', hair: '#7a4a24', hairStyle: 'zopf', shirt: '#ff5fa2', pants: '#f4f4f4', boots: '#26252b', helmet: '#9b5cff', adult: false, outfit: 'reiten' }, look || {});
    this.group = new THREE.Group(); this.ps = this.look.adult ? 1.15 : this.look.small ? 0.78 : this.look.teen ? 1.1 : 1; this.group.scale.setScalar(this.ps);
    this.anim = 'idle'; this.t = Math.random() * 10; this.walkPhase = 0; this.speed = 0;
    this.build();
  }
  build() {
    const L = this.look, g = this.group, O = OUTFITS[L.outfit] || OUTFITS.reiten;
    const skin = new THREE.MeshPhysicalMaterial({ color: L.skin, roughness: 0.5, sheen: 0.4, sheenRoughness: 0.45, sheenColor: new THREE.Color('#ffb8a8'), emissive: new THREE.Color(L.skin).lerp(new THREE.Color('#ff6a5a'), 0.5), emissiveIntensity: 0.07 });
    const shirtTex = fabricTexture(O.top === 'pulli' ? 'knit' : 'twill');
    const shirt = new THREE.MeshPhysicalMaterial({ color: L.shirt, map: shirtTex, roughness: 0.88, sheen: 0.5, sheenRoughness: 0.8, sheenColor: new THREE.Color(L.shirt).lerp(new THREE.Color('#ffffff'), 0.4) });
    const pantsCol = O.legs === 'jeans' ? (L.jeans || '#3d5a80') : L.pants;
    const pants = new THREE.MeshStandardMaterial({ color: pantsCol, map: fabricTexture(O.legs === 'jeans' ? 'denim' : 'twill'), roughness: 0.8 });
    const boots = new THREE.MeshPhysicalMaterial({ color: L.boots, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.3 });
    const hair = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: hairTexture(L.hair), roughness: 0.42, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color(L.hair).lerp(new THREE.Color('#ffffff'), 0.35), side: THREE.DoubleSide });
    this.skinMat = skin; this.hairMat = hair;
    const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
    // ---- Beine ----
    this.legs = [];
    const legMat = O.legs === 'bare' ? skin : pants;
    for (const sx of [1, -1]) {
      const hip = new THREE.Group(); hip.position.set(sx * 0.082, 0.8, 0); g.add(hip);
      if (O.legs === 'breeches') mesh(lathe([[0.056, -0.4], [0.062, -0.3], [0.077, -0.12], [0.081, 0.0], [0.07, 0.045]]), pants, hip);
      else if (O.legs === 'jeans' || O.legs === 'pyjama') mesh(lathe([[0.058, -0.4], [0.06, -0.3], [0.07, -0.12], [0.078, 0.0], [0.07, 0.045]]), pants, hip);
      else mesh(lathe([[0.048, -0.4], [0.052, -0.3], [0.064, -0.12], [0.07, 0.0], [0.064, 0.045]]), skin, hip);
      const knee = new THREE.Group(); knee.position.y = -0.39; hip.add(knee);
      mesh(new THREE.SphereGeometry(O.legs === 'bare' ? 0.05 : 0.058, 12, 10), legMat, knee, 0, 0, 0);
      if (O.shoes === 'boots' && L.ridingShoe === 'stiefelette') {
        // Stiefeletten (Jodhpur): Reithose bis zum Knöchel, glattes Leder, Gummizug seitlich, Zuglaschen vorne & hinten, Absatz
        mesh(lathe([[0.046, -0.3], [0.046, -0.22], [0.052, -0.12], [0.058, 0.0]]), pants, knee);
        jodhpurBoot(knee, L.boots, sx);
      } else if (O.shoes === 'boots') {
        mesh(lathe([[0.05, -0.38], [0.05, -0.3], [0.056, -0.16], [0.062, -0.02], [0.066, 0.035]]), boots, knee);
        const foot = mesh(new THREE.CapsuleGeometry(0.047, 0.13, 4, 12), boots, knee, 0, -0.385, 0.045); foot.rotation.x = Math.PI / 2; foot.scale.set(1.0, 1, 0.72);
        mesh(new THREE.BoxGeometry(0.095, 0.022, 0.24), stdMat('#1a1416', { roughness: 0.6 }), knee, 0, -0.412, 0.045);
        mesh(new THREE.BoxGeometry(0.075, 0.04, 0.06), stdMat('#1a1416', { roughness: 0.6 }), knee, 0, -0.415, -0.045);
        mesh(new THREE.BoxGeometry(0.004, 0.32, 0.006), stdMat(shade(L.boots, 0.2), { roughness: 0.3 }), knee, sx * 0.056, -0.19, -0.01, false);
      } else {
        // Unterschenkel: Hose oder Haut
        if (O.legs === 'jeans' || O.legs === 'pyjama') mesh(lathe([[0.052, -0.38], [0.05, -0.3], [0.055, -0.15], [0.058, 0.0]]), pants, knee);
        else mesh(lathe([[0.03, -0.36], [0.034, -0.3], [0.046, -0.15], [0.045, -0.02], [0.048, 0.0]]), skin, knee);
        if (O.legs === 'jeans') { const cuff = mesh(new THREE.TorusGeometry(0.05, 0.007, 4, 14), pants, knee, 0, -0.37, 0, false); cuff.rotation.x = Math.PI / 2; }
        const shoeCol = O.shoes === 'sneaker' ? (L.sneaker || '#f6f6f4') : O.shoes === 'ballerina' ? (L.ballerina || '#26252b') : (L.slipper || '#f2e6e0');
        const shoeM = stdMat(shoeCol, { roughness: O.shoes === 'ballerina' ? 0.3 : 0.8 });
        const foot = mesh(new THREE.CapsuleGeometry(0.044, 0.13, 4, 12), shoeM, knee, 0, -0.39, 0.045); foot.rotation.x = Math.PI / 2; foot.scale.set(1.0, 1, O.shoes === 'ballerina' ? 0.5 : 0.7);
        mesh(new THREE.BoxGeometry(0.092, O.shoes === 'sneaker' ? 0.03 : 0.014, 0.235), stdMat(O.shoes === 'sneaker' ? '#ffffff' : '#3a2a20', { roughness: 0.7 }), knee, 0, -0.414, 0.045);
        if (O.shoes === 'sneaker') { const st = mesh(new THREE.BoxGeometry(0.005, 0.02, 0.09), stdMat(L.shirt), knee, sx * 0.046, -0.392, 0.04, false); st.rotation.z = sx * 0.15; }
        if (O.shoes === 'ballerina' || O.shoes === 'slipper') mesh(new THREE.SphereGeometry(0.034, 10, 8), skin, knee, 0, -0.37, 0.07).scale.set(1.05, 0.5, 1.3);
      }
      const foot = new THREE.Group(); foot.position.set(0, -0.405, 0.05); knee.add(foot); // Fußballen (da sitzt der Steigbügel)
      this.legs.push({ hip, knee, foot });
    }
    // ---- Becken, Oberkörper ----
    const bodyMat = O.top === 'robe' ? new THREE.MeshPhysicalMaterial({ color: L.robe || '#f6eef2', map: fabricTexture('knit'), roughness: 1, sheen: 1, sheenRoughness: 0.9, sheenColor: new THREE.Color('#ffffff') }) : shirt;
    const female = !L.male;
    const pelvis = mesh(lathe([[0.1, -0.06], [female ? 0.158 : 0.145, 0.0], [female ? 0.162 : 0.148, 0.08], [0.138, 0.13]]), O.legs === 'bare' && O.top !== 'dress' ? (O.top === 'robe' ? bodyMat : pants) : (O.top === 'dress' ? shirt : pants), g, 0, 0.78, 0); pelvis.scale.z = 0.72;
    const torso = mesh(personTorsoGeo(!female, L.adult), bodyMat, g, 0, 0.9, 0);
    if (female && (L.adult || L.teen)) for (const sx of [1, -1]) { const b = mesh(new THREE.SphereGeometry(0.052, 14, 10), bodyMat, g, sx * 0.055, 1.18, 0.062); b.scale.set(1, 0.85, 0.6); }
    if (O.top === 'dress') { // Kleid mit schwingendem Rock
      const sk = mesh(lathe([[0.14, 0.0], [0.17, -0.1], [0.23, -0.28], [0.27, -0.42], [0.272, -0.43]], 28), new THREE.MeshPhysicalMaterial({ color: L.shirt, roughness: 0.6, sheen: 0.8, sheenColor: new THREE.Color('#ffffff'), side: THREE.DoubleSide }), g, 0, 0.93, 0); sk.scale.z = 0.85; this.skirt = sk;
      const sash = mesh(new THREE.CylinderGeometry(0.122, 0.124, 0.035, 22), stdMat(shade(L.shirt, -0.25), { roughness: 0.4 }), g, 0, 0.995, 0); sash.scale.z = 0.66;
    } else if (O.top === 'robe') { // Bademantel bis zu den Knien mit Gürtel
      const rb = mesh(lathe([[0.15, 0.08], [0.17, -0.05], [0.19, -0.3], [0.2, -0.5], [0.198, -0.51]], 26), bodyMat, g, 0, 0.92, 0); rb.scale.z = 0.8;
      const belt = mesh(new THREE.TorusGeometry(0.138, 0.012, 6, 24), bodyMat, g, 0, 1.0, 0, false); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.66;
      for (const sx of [1, -1]) { const lap = mesh(new THREE.BoxGeometry(0.05, 0.25, 0.02), bodyMat, g, sx * 0.04, 1.23, 0.09, false); lap.rotation.z = sx * 0.35; lap.rotation.x = -0.15; }
    } else if (O.legs === 'breeches') {
      const belt = mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.035, 22), stdMat('#3a2a20', { roughness: 0.4 }), g, 0, 0.915, 0); belt.scale.z = 0.7;
      mesh(new THREE.BoxGeometry(0.045, 0.03, 0.01), stdMat('#d8d8d8', { metalness: 0.8, roughness: 0.3 }), g, 0, 0.915, 0.1, false);
      mesh(new THREE.LatheGeometry([new THREE.Vector2(0.062, 0), new THREE.Vector2(0.056, 0.02), new THREE.Vector2(0.054, 0.042), new THREE.Vector2(0.057, 0.046)], 20), new THREE.MeshStandardMaterial({ color: shade(L.shirt, 0.15), map: shirtTex, side: THREE.DoubleSide }), g, 0, 1.33, -0.004, false); // Stehkragen
      for (let k = 0; k < 2; k++) mesh(new THREE.SphereGeometry(0.006, 6, 4), stdMat('#ffffff'), g, 0, 1.27 - k * 0.045, 0.1, false);
    } else {
      
      { const col = mesh(new THREE.TorusGeometry(0.056, 0.008, 6, 20), bodyMat, g, 0, 1.352, -0.004, false); col.rotation.x = Math.PI / 2; col.scale.set(1.05, 0.8, 1); } // Halsausschnitt
    }
    // ---- Arme mit Händen ----
    this.arms = [];
    const longSleeve = O.top === 'pulli' || O.top === 'robe' || L.outfit === 'schlafanzug';
    for (const sx of [1, -1]) {
      const sh = new THREE.Group(); sh.position.set(sx * 0.182, 1.25, 0); g.add(sh);
      // Schulter (Deltamuskel) im Stoff, schlanker Oberarm, kurzer Ärmel mit Saum
      mesh(new THREE.SphereGeometry(0.05, 16, 12), O.top === 'dress' ? shirt : bodyMat, sh, -Math.sign(sx) * 0.018, -0.012, 0).scale.set(0.95, 0.85, 0.9);
      const upperSkin = O.top === 'dress' || !longSleeve;
      mesh(lathe([[0.034, -0.27], [0.036, -0.21], [0.041, -0.1], [0.044, -0.02], [0.045, 0.01]], 16), upperSkin ? skin : bodyMat, sh);
      if (!longSleeve && O.top !== 'dress') { mesh(lathe([[0.05, -0.125], [0.0505, -0.08], [0.052, -0.03], [0.05, 0.02]], 18), bodyMat, sh);
        const hem = mesh(new THREE.TorusGeometry(0.0495, 0.004, 5, 18), bodyMat, sh, 0, -0.125, 0, false); hem.rotation.x = Math.PI / 2; }
      const el = new THREE.Group(); el.position.y = -0.27; sh.add(el);
      mesh(new THREE.SphereGeometry(0.036, 12, 8), upperSkin ? skin : bodyMat, el, 0, 0, 0);
      if (longSleeve) { mesh(lathe([[0.038, -0.215], [0.04, -0.15], [0.044, -0.03], [0.045, 0.0]], 14), bodyMat, el); mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 12), skin, el, 0, -0.225, 0); }
      else mesh(lathe([[0.03, -0.23], [0.033, -0.17], [0.04, -0.06], [0.042, 0.0]], 14), skin, el);
      // Hand: Handrücken, vier Finger mit zwei Gliedern, Daumen
      const palm = mesh(new THREE.CapsuleGeometry(0.021, 0.032, 4, 10), skin, el, 0, -0.262, 0.004); palm.scale.set(0.72, 1, 1.42);
      for (let f = 0; f < 4; f++) { const len = 0.04 - Math.abs(f - 1.3) * 0.006; const fg = mesh(new THREE.CapsuleGeometry(0.0072, len, 3, 8), skin, el, 0.002, -0.3 - len * 0.15, -0.019 + f * 0.0128, false); fg.rotation.x = 0.12; fg.rotation.z = -sx * 0.08; }
      const th = mesh(new THREE.CapsuleGeometry(0.0085, 0.03, 3, 8), skin, el, -sx * 0.006, -0.27, 0.034); th.rotation.set(0.7, 0, sx * 0.3);
      if (L.nails) for (let f = 0; f < 4; f++) mesh(new THREE.SphereGeometry(0.005, 6, 4), stdMat(L.nails, { roughness: 0.2 }), el, -sx * 0.004, -0.322, -0.019 + f * 0.0128, false).scale.set(0.5, 1, 1);
      const hand = new THREE.Group(); hand.position.set(0, -0.29, 0.02); el.add(hand);
      this.arms.push({ sh, el, hand });
    }
    this.handR = this.arms[1].hand;
    // Hals mit sanftem Übergang
    mesh(lathe([[0.062, -0.07], [0.05, 0.0], [0.045, 0.06], [0.044, 0.09], [0.048, 0.12]], 18), skin, g, 0, 1.33, -0.006).scale.z = 0.9;
    this.buildHead(skin, hair);
    // Reithelm mit Schirm und Kinnriemen
    const head = this.head; const hm = new THREE.MeshPhysicalMaterial({ color: L.helmet, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.4, map: fabricTexture('velvet') });
    const helm = this.helmet = new THREE.Group(); head.add(helm);
    const shell = mesh(new THREE.SphereGeometry(0.136, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), hm, helm, 0, 0.03, -0.01); shell.scale.set(0.98, 1.05, 1.1);
    const peak = mesh(new THREE.SphereGeometry(0.14, 18, 4, -Math.PI * 0.3, Math.PI * 0.6, Math.PI * 0.48, Math.PI * 0.06), stdMat('#202024', { roughness: 0.4, side: THREE.DoubleSide }), helm, 0, 0.031, 0.0); peak.scale.set(0.98, 0.6, 1.25);
    mesh(new THREE.TorusGeometry(0.133, 0.005, 4, 30), stdMat('#d8d8d8', { roughness: 0.3, metalness: 0.6 }), helm, 0, 0.034, -0.01, false).rotation.x = Math.PI / 2;
    for (const sx of [1, -1]) { const s = mesh(new THREE.BoxGeometry(0.005, 0.107, 0.011), stdMat('#202024'), helm, sx * 0.09, -0.021, 0.0, false); s.rotation.z = -sx * 0.26; } // Kinnriemen entlang des Kiefers
    helm.visible = false;
    this.carry = new THREE.Group(); g.add(this.carry);
  }
  buildHead(skin, hair) {
    const L = this.look, g = this.group;
    const head = this.head = new THREE.Group(); head.position.y = 1.505; g.add(head);
    // Gesicht: geformter Kopf mit aufgemaltem Gesicht
    const fm = skin.clone(); fm.map = faceTexture(L); fm.color.set('#ffffff'); fm.emissive = new THREE.Color(L.skin).lerp(new THREE.Color('#ff6a5a'), 0.5); fm.emissiveMap = fm.map; fm.emissiveIntensity = 0.06;
    mesh(headGeometry(L), fm, head, 0, 0, 0);
    // Ohren
    // Ohren: Muschel, Ohrrand (Helix), Ohrläppchen, Tragus – lokal x = nach hinten, y = oben, z = nach außen
    for (const sx of [1, -1]) { const e = new THREE.Group(); e.position.set(sx * 0.0935, -0.004, -0.016); e.rotation.y = sx * (Math.PI / 2 - 0.4); e.scale.x = sx; head.add(e);
      const ei = new THREE.Group(); ei.rotation.z = -0.18; e.add(ei);
      mesh(new THREE.SphereGeometry(0.016, 16, 12), skin, ei, 0.003, 0, -0.002).scale.set(0.95, 1.5, 0.45); // Muschel
      const hx = mesh(new THREE.TorusGeometry(0.0158, 0.0042, 8, 26, Math.PI * 1.4), skin, ei, 0.003, 0.002, 0.004); hx.rotation.z = -Math.PI * 0.42; hx.scale.y = 1.5; // Helix
      const ah = mesh(new THREE.TorusGeometry(0.009, 0.0025, 6, 16, Math.PI * 1.1), skin, ei, 0.003, 0.002, 0.004); ah.rotation.z = -Math.PI * 0.3; ah.scale.y = 1.5; // Anthelix
      mesh(new THREE.SphereGeometry(0.0085, 10, 8), skin, ei, 0.004, -0.024, 0.003).scale.set(1, 1.15, 0.55); // Ohrläppchen
      mesh(new THREE.SphereGeometry(0.0045, 8, 6), skin, ei, -0.013, -0.005, 0.003).scale.set(0.8, 1.1, 0.8); // Tragus
      if (L.earrings) mesh(new THREE.SphereGeometry(0.0045, 8, 6), stdMat(L.earrings, { metalness: 0.9, roughness: 0.2 }), ei, 0.004, -0.031, 0.006, false); }
    this.faceMat = fm; this.faceOpen = fm.map; this.faceClosed = faceTexture(L, true); this.blinkLids = [];
    this.buildHair(head, hair);
  }
  // Hülle für lange, glatt herabfallende Haare (Kopfform oben, unten flach über dem Rücken)
  static hangGeo(len, top) {
    const NU = 28, NV = 26, pos = [], uv = [], idx = []; const lerp3 = (a, b, t) => a + (b - a) * t;
    for (let j = 0; j <= NV; j++) {
      const v = j / NV, y = lerp3(top, -len, v);
      const t = smooth01((-0.1 - y) / 0.12); // 0 = am Kopf, 1 = über dem Rücken
      let rx = lerp3(0.106, 0.135, t), rz = lerp3(0.121, 0.058, t), cz = lerp3(-0.006, -0.071, t), th = lerp3(0.56, 0.5, t) * Math.PI;
      if (y > 0) { const f = Math.sqrt(Math.max(0.05, 1 - (y / 0.13) ** 2)); rx *= f; rz *= f; }
      for (let i = 0; i <= NU; i++) {
        const u = i / NU, a = (u - 0.5) * 2 * th; let yy = y;
        if (j === NV) yy += 0.035 * Math.cos(a * 0.9); // runde Spitzen
        const wav = 0.0025 * Math.sin(u * 40 + v * 3); // leichte Strähnen-Struktur
        pos.push(Math.sin(a) * (rx + wav), yy, cz - Math.cos(a) * (rz + wav)); uv.push(u * 2, 1 - v);
        if (i < NU && j < NV) { const q = j * (NU + 1) + i; idx.push(q, q + NU + 1, q + 1, q + 1, q + NU + 1, q + NU + 2); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  static lockGeo(len, sx) {
    // breite, leicht gewölbte Strähne: vom Ohr über die Schulter nach vorne
    const NV = 14, NU = 4, pos = [], uv = [], idx = [];
    for (let j = 0; j <= NV; j++) { const v = j / NV, y = 0.03 - v * len, t = smooth01((-0.12 - y) / 0.1);
      const w = 0.06 * (1 - v * 0.45) * (j === NV ? 0.5 : 1), cx = sx * (0.098 + t * 0.03), cz = 0.0 + t * 0.075 + (1 - t) * 0.01;
      for (let i = 0; i <= NU; i++) { const u = i / NU - 0.5; pos.push(cx + sx * Math.abs(u) * -0.008, y, cz + u * w); uv.push(0.3 + u * 0.3, 1 - v); if (i < NU && j < NV) { const q = j * (NU + 1) + i; idx.push(q, q + NU + 1, q + 1, q + 1, q + NU + 1, q + NU + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  buildHair(head, hair) {
    const L = this.look, st = L.hairStyle;
    const lathe = (pts, seg = 18, ps = 0, pl = Math.PI * 2) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg, ps, pl);
    // Haarkappe: eng am Kopf, mit natürlichem Haaransatz (vorne Stirn, seitlich über den Ohren, hinten Nacken)
    const short = st === 'kurz' || st === 'jungs', tied = st === 'zopf' || st === 'dutt' || st === 'zoepfe' || st === 'franz' || st === 'boxer' || st === 'kranz';
    const cap = new THREE.SphereGeometry(1, 56, 36); const cp = cap.attributes.position;
    for (let i = 0; i < cp.count; i++) { let [x, y, z] = headShape(cp.getX(i), cp.getY(i), cp.getZ(i), L); const an = Math.abs(Math.atan2(x, z)), ln = Math.hypot(x, y, z) || 1, th = (0.0075 + 0.003 * Math.max(0, cp.getY(i))) * (an < 1.0 ? lerp(1, 0.35 + 0.65 * smooth01((y - 0.04) / 0.05), 1 - an) : 1); x += x / ln * th; y += y / ln * th - 0.006; z += z / ln * th + 0.004;
      let y0; if (an < 0.85) y0 = 0.047 - 0.004 * (an / 0.85) ** 2 + (L.male ? 0.004 : 0);
      else { const k = clamp((an - 0.85) / (Math.PI - 0.85), 0, 1); const side = short ? -0.02 : tied ? 0.0 : -0.05; y0 = lerp(an < 1.25 ? lerp(0.05, side, (an - 0.85) / 0.4) : side, short ? -0.07 : -0.095, smooth01((k - 0.15) / 0.85)); }
      y0 -= (short ? 0.012 : 0.022) * Math.exp(-(((an - 1.5) / 0.13) ** 2)); // Koteletten vor dem Ohr
      if (y < y0) { const f = 0.96; x *= f; z *= f; y = y0; }
      cp.setXYZ(i, x, y, z); }
    cap.computeVertexNormals(); mesh(cap, hair, head, 0, 0.006, -0.004);
    if (!short) {
      // Pony: seitlich gekämmte Strähne über der Stirn (nur bei offenen Haaren)
      if (!tied) {
      const fr = new THREE.SphereGeometry(0.121, 30, 10, Math.PI * 0.19, Math.PI * 0.62, Math.PI * 0.2, Math.PI * 0.2); const fp = fr.attributes.position;
      for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), y = fp.getY(i), z = fp.getZ(i); const sweep = (x + 0.05) / 0.12; fp.setXYZ(i, x * FACE_SX * 1.08, y * FACE_SY + 0.012 - clamp(sweep, 0, 1) * 0.022 * (z > 0.06 ? 1 : 0), z * FACE_SZ * 1.1 + 0.004); }
      fr.computeVertexNormals(); const f = mesh(fr, hair, head, 0, 0.002, -0.002); f.rotation.y = 0.08; f.scale.setScalar(0.985); }
      const len = st === 'lang' ? 0.36 : st === 'offen' ? 0.28 : 0.06;
      if (len > 0.1) { // lange offene Haare fallen über Rücken und Schultern
        const hm = this.hairSide || (this.hairSide = hair.clone()); hm.side = THREE.DoubleSide;
        mesh(Person.hangGeo(len, 0.1), hm, head, 0, 0, 0);
        // zwei weiche Strähnen vorne über den Schultern
        for (const sx of [1, -1]) mesh(Person.lockGeo(len * 0.78, sx), hm, head, 0, 0, 0);
      }
    } else {
      const fr = mesh(new THREE.SphereGeometry(0.12, 24, 8, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.18, Math.PI * 0.16), hair, head, 0, 0.006, 0.004); fr.scale.set(FACE_SX * 1.08, FACE_SY, FACE_SZ * 1.08);
    }
    const strandTail = (len, r0, parent, x, y, z, rx = 0, rz = 0) => { const t = mesh(lathe([[0.002, -len], [r0 * 0.4, -len * 0.9], [r0, -len * 0.5], [r0 * 0.85, -len * 0.12], [r0 * 0.55, 0]], 12), hair, parent, x, y, z); t.rotation.x = rx; t.rotation.z = rz; return t; };
    const tie = L.tie || shade(L.hair, -0.4);
    if (st === 'zopf') { mesh(new THREE.SphereGeometry(0.042, 12, 10), hair, head, 0, 0.035, -0.112); strandTail(0.32, 0.038, head, 0, 0.03, -0.128, 0.32); for (let q = 0; q < 7; q++) strandTail(0.28 + q * 0.01, 0.014, head, Math.cos(q * 0.9) * 0.016, 0.028, -0.132 + Math.sin(q * 0.9) * 0.016, 0.32 + (q - 3) * 0.035, (q - 3) * 0.04); mesh(new THREE.TorusGeometry(0.02, 0.006, 6, 12), stdMat(tie), head, 0, 0.012, -0.138, false).rotation.x = 1.25; }
    if (st === 'zoepfe') for (const sx of [1, -1]) { const b = new THREE.Group(); b.position.set(sx * 0.088, -0.045, -0.055); b.rotation.set(0.12, 0, sx * 0.1); head.add(b); for (let q = 0; q < 8; q++) { const seg = mesh(new THREE.SphereGeometry(0.024 - q * 0.0012, 10, 8), hair, b, Math.sin(q * 1.7) * 0.006, -q * 0.03, 0); seg.scale.set(1, 1.35, 0.9); seg.rotation.z = (q % 2 ? 1 : -1) * 0.5; } mesh(new THREE.TorusGeometry(0.012, 0.005, 6, 10), stdMat(tie), b, 0, -0.24, 0, false).rotation.x = Math.PI / 2; strandTail(0.05, 0.016, b, 0, -0.245, 0); }
    // Flechtfrisuren: ein Zopf aus abwechselnd schräg liegenden Haarsträngen entlang eines Weges
    const braid = (pts, r0, r1, parent) => {
      const curve = new THREE.CatmullRomCurve3(pts); const L = curve.getLength(), n = Math.max(6, Math.round(L / 0.022));
      for (let q = 0; q <= n; q++) { const u = q / n, p = curve.getPointAt(u), tg = curve.getTangentAt(u), r = lerp(r0, r1, u);
        const seg = mesh(new THREE.SphereGeometry(r, 10, 8), hair, parent, p.x, p.y, p.z); seg.scale.set(1.25, 1.55, 0.85);
        seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tg); seg.rotateZ((q % 2 ? 1 : -1) * 0.55); }
      return curve;
    };
    // Punkt auf der Kopfoberfläche (Winkel ph: 0 = oben, + nach vorne, - nach hinten), seitlich um x verschoben
    const onHead = (ph, x, out = 0.012) => { const k = Math.sqrt(Math.max(0.2, 1 - (x / 0.105) ** 2)); return new THREE.Vector3(x, 0.008 + (0.112 * k + out) * Math.cos(ph), -0.006 + (0.1 * k + out) * Math.sin(ph)); };
    const tieAt = (p, r) => { const t = mesh(new THREE.TorusGeometry(r, 0.006, 6, 12), stdMat(tie), head, p.x, p.y, p.z); t.rotation.x = Math.PI / 2; };
    if (st === 'franz' || st === 'boxer') {
      const xs = st === 'franz' ? [0] : [-0.042, 0.042];
      for (const x of xs) {
        const w = []; for (let q = 0; q <= 8; q++) { const ph = lerp(0.62, -2.55, q / 8); w.push(onHead(ph, x * (1 + q * 0.06), 0.008 + q * 0.0012)); }
        const end = w[w.length - 1]; const tl = st === 'franz' ? 0.24 : 0.2;
        w.push(new THREE.Vector3(end.x * 1.4, end.y - tl * 0.5, end.z - 0.03), new THREE.Vector3(end.x * 1.6, end.y - tl, end.z - 0.02));
        braid(w, st === 'franz' ? 0.017 : 0.0135, 0.011, head);
        const tip = w[w.length - 1]; tieAt(new THREE.Vector3(tip.x, tip.y + 0.005, tip.z), 0.011);
        strandTail(0.06, 0.013, head, tip.x, tip.y, tip.z);
      }
    }
    if (st === 'kranz') {
      // Flechtkranz: von der Stirn rund um den Kopf geflochten und oben festgesteckt
      const w = []; for (let q = 0; q <= 24; q++) { const a = q / 24 * Math.PI * 2; const y = 0.064 + Math.cos(a) * 0.014; const ph = Math.acos(clamp((y - 0.008) / 0.112, -1, 1)), sn = Math.sin(ph); w.push(new THREE.Vector3(Math.sin(a) * (0.094 * sn + 0.011), y, -0.006 + Math.cos(a) * (0.1 * sn + 0.011))); }
      braid(w, 0.014, 0.014, head);
    }
    if (st === 'dutt') { const bun = mesh(new THREE.TorusGeometry(0.036, 0.024, 12, 20), hair, head, 0, 0.1, -0.088); bun.rotation.x = -0.9; mesh(new THREE.SphereGeometry(0.03, 12, 10), hair, head, 0, 0.1, -0.09); }
  }
  setHelmet(v) { this.helmet.visible = v; }
  setHand(obj) { if (this.handItem) this.handR.remove(this.handItem); this.handItem = obj || null; if (obj) this.handR.add(obj); }
  update(dt) {
    this.t += dt; const a = this.anim; const k = Math.min(1, dt * 10);
    const L = this.legs, A = this.arms;
    let t = { lh: [0, 0], lz: [0, 0], kn: [0.04, 0.04], sh: [0.05, 0.05], shz: [0.12, -0.12], el: [-0.24, -0.24] };
    if (a === 'walk') {
      this.walkPhase += dt * (2 + this.speed * 2.2); const s = Math.sin(this.walkPhase), amp = Math.min(0.8, 0.3 + this.speed * 0.12);
      t.lh = [s * amp, -s * amp]; t.kn = [Math.max(0, -Math.cos(this.walkPhase)) * amp * 1.4, Math.max(0, Math.cos(this.walkPhase)) * amp * 1.4];
      t.sh = [-s * amp * 0.8, s * amp * 0.8]; t.el = [-0.3, -0.3];
    } else if (a === 'ride') { const st = this.stirrupLen || 0; t.lh = [-0.72 + st * 0.05, -0.72 + st * 0.05]; t.lz = [0.8, -0.8]; t.kn = [1.15 - st * 0.07, 1.15 - st * 0.07]; t.sh = [-0.45, -0.45]; t.el = [-1.0, -1.0]; }
    else if (a === 'sit') { t.lh = [-1.5, -1.5]; t.kn = [1.5, 1.5]; t.sh = [-0.2, -0.2]; t.el = [-0.8, -0.8]; }
    else if (a === 'rub') { t.sh = [0, -1.25 + Math.sin(this.t * 9) * 0.25]; t.shz = [0.08, -0.2 + Math.cos(this.t * 9) * 0.2]; t.el = [0, -0.4]; }
    else if (a === 'carry') { t.sh = [-0.7, -0.7]; t.el = [-0.3, -0.3]; }
    else if (a === 'lead') { t.sh = [0, -0.5]; t.el = [0, -0.4]; }
    else if (a === 'drink') { t.sh = [0, -0.6]; t.el = [0, -1.8]; }
    else if (a === 'swim') { const q = Math.sin(this.t * 3.2); t.lh = [q * 0.35, -q * 0.35]; t.kn = [0.4 + q * 0.2, 0.4 - q * 0.2]; t.sh = [-1.35 + q * 0.35, -1.35 + q * 0.35]; t.shz = [0.5 + Math.cos(this.t * 3.2) * 0.45, -0.5 - Math.cos(this.t * 3.2) * 0.45]; t.el = [-0.6, -0.6]; }
    else if (a === 'sitground') { t.lh = [-1.45, -1.45]; t.lz = [0.12, -0.12]; t.kn = [0.35, 0.35]; t.sh = [0.35, 0.35]; t.shz = [0.25, -0.25]; t.el = [-0.2, -0.2]; }
    else if (a === 'lie') { t.lh = [-0.05, -0.05]; t.lz = [0.08, -0.08]; t.kn = [0.1, 0.1]; t.sh = [-2.6, -2.6]; t.shz = [0.3, -0.3]; t.el = [-1.2, -1.2]; }
    if (a === 'hold' || a === 'walkhold') { // Tier im Arm: Unterarme waagerecht vor dem Bauch, Hände zueinander
      if (a === 'walkhold') { this.walkPhase += dt * (2 + this.speed * 2.2); const s = Math.sin(this.walkPhase), amp = 0.4; t.lh = [s * amp, -s * amp]; t.kn = [Math.max(0, -Math.cos(this.walkPhase)) * amp * 1.4, Math.max(0, Math.cos(this.walkPhase)) * amp * 1.4]; }
      t.sh = [-0.35, -0.35]; t.shz = [-0.12, 0.12]; t.el = [-1.45, -1.45];
    }
    if (a === 'walkcarry') {
      this.walkPhase += dt * (2 + this.speed * 2.2); const s = Math.sin(this.walkPhase), amp = 0.45;
      t.lh = [s * amp, -s * amp]; t.kn = [Math.max(0, -Math.cos(this.walkPhase)) * amp * 1.4, Math.max(0, Math.cos(this.walkPhase)) * amp * 1.4]; t.sh = [-0.7, -0.7]; t.el = [-0.3, -0.3];
    }
    if (a === 'walkbucket' || a === 'bucket') {
      // Eimer hängt locker in der linken Hand, der rechte Arm schwingt ganz normal mit
      const walking = a === 'walkbucket'; if (walking) this.walkPhase += dt * (2 + this.speed * 2.2); const s = walking ? Math.sin(this.walkPhase) : 0, amp = walking ? Math.min(0.7, 0.3 + this.speed * 0.12) : 0;
      t.lh = [s * amp, -s * amp]; t.kn = walking ? [Math.max(0, -Math.cos(this.walkPhase)) * amp * 1.4, Math.max(0, Math.cos(this.walkPhase)) * amp * 1.4] : [0.04, 0.04];
      t.sh = [0.04 - s * 0.06, s * amp * 0.75]; t.shz = [0.2, -0.1]; t.el = [-0.04, -0.3];
    }
    if (VOLTI_POSE[a]) Object.assign(t, VOLTI_POSE[a](this.t));
    if (a === 'walklead') {
      this.walkPhase += dt * (2 + this.speed * 2.2); const s = Math.sin(this.walkPhase), amp = 0.5;
      t.lh = [s * amp, -s * amp]; t.kn = [Math.max(0, -Math.cos(this.walkPhase)) * amp * 1.4, Math.max(0, Math.cos(this.walkPhase)) * amp * 1.4]; t.sh = [-s * 0.4, -0.5]; t.el = [-0.3, -0.4];
    }
    // Hocken (beim Hufe auskratzen / Beine putzen) und Arm zum Pferd ausstrecken
    if (this.crouch > 0.01) { const c = this.crouch; for (let i = 0; i < 2; i++) { t.lh[i] = lerp(t.lh[i], i ? -1.25 : -1.1, c); t.kn[i] = lerp(t.kn[i], i ? 2.05 : 1.9, c); } }
    if (this.reachAng != null) { const rb = a === 'rub'; t.sh = [-this.reachAng * 0.85, -this.reachAng + (rb ? Math.sin(this.t * 9) * 0.16 : 0)]; t.shz = [0.12, -0.08 + (rb ? Math.cos(this.t * 9) * 0.12 : 0)]; t.el = [-0.3, -0.25]; }
    for (let i = 0; i < 2; i++) {
      L[i].hip.rotation.x += (t.lh[i] - L[i].hip.rotation.x) * k; L[i].hip.rotation.z += (t.lz[i] - L[i].hip.rotation.z) * k;
      L[i].knee.rotation.x += (t.kn[i] - L[i].knee.rotation.x) * k;
      A[i].sh.rotation.x += (t.sh[i] - A[i].sh.rotation.x) * k; A[i].sh.rotation.z += (t.shz[i] - A[i].sh.rotation.z) * k;
      A[i].el.rotation.x += (t.el[i] - A[i].el.rotation.x) * k;
    }
    const idle = a === 'idle' || a === 'lead' || a === 'carry' || a === 'hold';
    this.lookT = (this.lookT || 0) - dt; if (this.lookT < 0) { this.lookT = rand(2, 6); this.lookY = idle ? rand(-0.5, 0.5) : rand(-0.15, 0.15); this.lookX = rand(-0.1, 0.12); }
    this.head.rotation.y += ((this.lookY || 0) - this.head.rotation.y) * Math.min(1, dt * 3); this.head.rotation.x += ((this.lookX || 0) - this.head.rotation.x) * Math.min(1, dt * 3);
    if (idle) { const sw = Math.sin(this.t * 0.6) * 0.03; L[0].hip.rotation.z += sw * 0.3; L[1].hip.rotation.z += sw * 0.3; }
    this.blinkT = (this.blinkT == null ? rand(1, 4) : this.blinkT) - dt; const closed = this.blinkT < 0.12; if (this.faceMat) { const m = closed ? this.faceClosed : this.faceOpen; if (this.faceMat.map !== m) { this.faceMat.map = m; this.faceMat.emissiveMap = m; } } if (this.blinkT < 0) this.blinkT = rand(2, 5);
  }
  dispose() { if (this.group.parent) this.group.parent.remove(this.group); disposeTree(this.group); }
}

// ---------------- GEGENSTÄNDE ----------------
function makeBench(color = '#ff8c2a') {
  const g = new THREE.Group(); const w = stdMat(color, { map: TEX.planks }); const m = stdMat('#555');
  mesh(new THREE.BoxGeometry(1.9, 0.07, 0.45), w, g, 0, 0.45, 0); mesh(new THREE.BoxGeometry(1.9, 0.4, 0.06), w, g, 0, 0.75, -0.22).rotation.x = -0.15;
  for (const x of [-0.8, 0.8]) mesh(new THREE.BoxGeometry(0.07, 0.45, 0.4), m, g, x, 0.22, 0);
  return g;
}
function makeBucket(color = '#ff5fa2') {
  const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.3, 14), stdMat(color, { roughness: 0.4 }), g, 0, 0.15, 0);
  mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.02, 14), stdMat('#c99a32'), g, 0, 0.27, 0, false);
  const h = mesh(new THREE.TorusGeometry(0.16, 0.01, 6, 16, Math.PI), stdMat('#999', { metalness: 0.7 }), g, 0, 0.3, 0, false); return g;
}
function makeWheelbarrow() {
  const g = new THREE.Group(); const body = stdMat('#2fa86b', { roughness: 0.4, metalness: 0.2 });
  const tray = mesh(new THREE.BoxGeometry(0.7, 0.35, 0.9), body, g, 0, 0.55, 0.35);
  mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 14), stdMat('#222'), g, 0, 0.2, 0.9).rotation.z = Math.PI / 2;
  for (const sx of [1, -1]) mesh(new THREE.BoxGeometry(0.04, 0.04, 1.3), stdMat('#ffd23f'), g, sx * 0.28, 0.55, -0.15);
  g.loadMist = mesh(new THREE.SphereGeometry(0.33, 10, 8), stdMat('#6e4d2a'), g, 0, 0.7, 0.35); g.loadMist.scale.set(1, 0.5, 1.3);
  g.loadStroh = mesh(new THREE.SphereGeometry(0.33, 10, 8), stdMat('#ffffff', { map: TEX.straw }), g, 0, 0.72, 0.35); g.loadStroh.scale.set(1, 0.5, 1.3);
  g.loadMist.visible = g.loadStroh.visible = false; return g;
}
function makePitchfork() {
  const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.3, 6), stdMat('#c08a50'), g, 0, 0.65, 0);
  const metal = stdMat('#bbb', { metalness: 0.8, roughness: 0.3 });
  for (let i = -2; i <= 2; i++) mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4), metal, g, i * 0.04, 1.45, 0);
  mesh(new THREE.BoxGeometry(0.2, 0.02, 0.02), metal, g, 0, 1.3, 0); return g;
}
function makeHayBale(straw) { return mesh(new THREE.BoxGeometry(1.0, 0.45, 0.5), stdMat(straw ? '#ffffff' : '#c7d67a', { map: TEX.straw }), null); }
function makeBarrel(color) {
  const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.8, 16), stdMat(color, { roughness: 0.4 }), g, 0, 0.4, 0);
  mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.06, 16), stdMat('#ffffff'), g, 0, 0.8, 0); return g;
}
function makeSign(text, o = {}) {
  const g = new THREE.Group(); const w = o.w || 2.4, h = o.h || 0.6;
  const ch = 128, cw = Math.min(1024, Math.round(ch * w / h));
  const m = new THREE.MeshBasicMaterial({ map: labelTexture(text, Object.assign({}, o, { w: cw, h: ch, font: o.font ? o.font * 0.9 : 64 })), side: THREE.DoubleSide, toneMapped: false });
  const p = mesh(new THREE.PlaneGeometry(w, h), m, g, 0, o.y || 2.0, 0, false);
  if (o.posts !== false) for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) mesh(new THREE.CylinderGeometry(0.05, 0.05, (o.y || 2) + h / 2, 6), stdMat('#8b5a2b'), g, x, ((o.y || 2) + h / 2) / 2, -0.03);
  g.plane = p; return g;
}
function makeLamp() {
  const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8), stdMat('#3a3a48', { metalness: 0.5 }), g, 0, 1.6, 0);
  const bulbM = new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: '#ffcc66', emissiveIntensity: 0 });
  mesh(new THREE.SphereGeometry(0.22, 12, 10), bulbM, g, 0, 3.3, 0, false); g.bulb = bulbM; return g;
}
function makeCar(color) {
  const g = new THREE.Group(); const b = stdMat(color, { roughness: 0.3, metalness: 0.3 });
  mesh(new THREE.BoxGeometry(1.8, 0.7, 4.2), b, g, 0, 0.65, 0); mesh(new THREE.BoxGeometry(1.6, 0.6, 2.2), b, g, 0, 1.25, -0.2);
  mesh(new THREE.BoxGeometry(1.62, 0.45, 2.0), stdMat('#9fd8ff', { roughness: 0.1, metalness: 0.5 }), g, 0, 1.28, -0.2, false);
  for (const x of [-0.85, 0.85]) for (const z of [-1.3, 1.3]) mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.25, 14), stdMat('#222'), g, x, 0.33, z).rotation.z = Math.PI / 2;
  return g;
}
function makeTrailer(color) {
  const g = new THREE.Group(); const b = stdMat(color, { roughness: 0.4, metalness: 0.2 });
  mesh(new THREE.BoxGeometry(1.9, 2.1, 3.6), b, g, 0, 1.45, 0);
  mesh(new THREE.BoxGeometry(1.92, 0.4, 3.62), stdMat('#ffffff'), g, 0, 1.0, 0);
  mesh(new THREE.BoxGeometry(1.5, 0.5, 0.05), stdMat('#9fd8ff'), g, 0, 2.1, 1.8, false);
  for (const x of [-1.0, 1.0]) mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.25, 14), stdMat('#222'), g, x, 0.36, 0).rotation.z = Math.PI / 2;
  const ramp = mesh(new THREE.BoxGeometry(1.7, 0.08, 1.9), stdMat('#7a5838', { map: TEX.planks }), g, 0, 0.45, -1.8); g.ramp = ramp;
  mesh(new THREE.BoxGeometry(0.1, 0.1, 1.6), stdMat('#555'), g, 0, 0.5, 2.5);
  return g;
}
function makeJump(kind, color, w = 3.4, h = 0.9) {
  const g = new THREE.Group(); const poleM = new THREE.MeshStandardMaterial({ map: stripeTexture(color), roughness: 0.5 });
  const wingM = stdMat('#ffffff', { map: TEX.planks }); const accent = stdMat(color);
  for (const sx of [1, -1]) {
    const wing = new THREE.Group(); wing.position.x = sx * (w / 2 + 0.15); g.add(wing);
    mesh(new THREE.BoxGeometry(0.15, h + 0.6, 0.15), wingM, wing, 0, (h + 0.6) / 2, 0);
    mesh(new THREE.BoxGeometry(0.15, h + 0.3, 0.15), wingM, wing, sx * 0.5, (h + 0.3) / 2, 0);
    mesh(new THREE.BoxGeometry(0.6, 0.12, 0.12), accent, wing, sx * 0.25, h + 0.2, 0);
    mesh(new THREE.SphereGeometry(0.2, 10, 8), stdMat(pick(['#ff5fa2', '#ffd23f', '#9b5cff', '#ff8c2a'])), wing, sx * 0.6, 0.15, 0.4);
  }
  const poles = [];
  const pole = (y, z, rz = 0) => { const p = mesh(new THREE.CylinderGeometry(0.06, 0.06, w, 10), poleM, g, 0, y, z); p.rotation.z = Math.PI / 2 + rz; p.userData.base = { y, z, rz }; poles.push(p); return p; };
  if (kind === 'kreuz') { pole(h * 0.55, 0, 0.3); pole(h * 0.55, 0.05, -0.3); }
  else if (kind === 'oxer') { pole(h, -0.5); pole(h, 0.5); pole(h * 0.5, 0); }
  else if (kind === 'mauer') { mesh(new THREE.BoxGeometry(w, h * 0.8, 0.4), stdMat('#d64545', { map: TEX.planks }), g, 0, h * 0.4, 0); pole(h, 0); }
  else { pole(h, 0); pole(h * 0.65, 0); pole(h * 0.3, 0); }
  // Blumenkästen
  for (let i = -1; i <= 1; i += 2) { const fb = mesh(new THREE.BoxGeometry(w * 0.4, 0.2, 0.3), stdMat('#ffffff'), g, i * w * 0.22, 0.1, -0.6); for (let f = 0; f < 5; f++) { const fl = FLOWER.mesh(pick(RAINBOW), 0.7); fl.position.set(-w * 0.18 + f * w * 0.09, 0.02, 0); fb.add(fl); } }
  return { group: g, poles, w, h, kind };
}
