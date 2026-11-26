'use strict';
// ===== 3D-Modelle: Pferde, Figuren, Gegenstände =====
const TACK_DEFAULT = { saddle: '#7a4a24', pad: '#ff5fa2', halter: '#9b5cff', rope: '#9b5cff', bridle: '#3a2414', kit: '#3fa9ff', blanket: '#2f7dff' };
const RAINBOW = ['#ff3b3b', '#ff9a2a', '#ffe23b', '#3cd65a', '#2f9bff', '#9b5cff'];
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
function stdMat(color, o = {}) { return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.75, metalness: 0 }, o)); }
function mesh(geo, mat, parent, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (shadow) { m.castShadow = true; m.receiveShadow = true; }
  if (parent) parent.add(m); return m;
}
// ---------- Blumen (statt bunter Kugeln): Blütenkopf in Wunschfarbe + grüner Stiel mit Blatt und gelber Mitte ----------
function mergeColored(parts) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  parts.forEach(([geo, color]) => { const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); c.set(color).convertSRGBToLinear(); const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); } });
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
class Horse {
  constructor(look, tack) {
    (Horse.all || (Horse.all = [])).push(this);
    this.look = Object.assign({ name: 'Pferd', breed: 'hannoveraner', color: '#6b3d1e', pattern: 'einfarbig', pattern2: '#ffffff', markings: 'keine', maneColor: '#1b1b1f', manePattern: 'einfarbig', tailColor: '#1b1b1f', tailPattern: 'einfarbig' }, look || {});
    this.tack = Object.assign({}, TACK_DEFAULT, tack || {});
    this.group = new THREE.Group(); this.body = new THREE.Group(); this.group.add(this.body);
    this.legs = []; this.gear = { halter: false, bridle: false, saddle: false, pad: false, blanket: false };
    this.gait = 'schritt'; this.speed = 0; this.phase = Math.random() * 6; this.jumpT = -1; this.jumpH = 0; this.jumpDur = 0.9; this.jumpPeak = 1.3;
    this.headDown = 0; this.headTarget = 0; this.t = Math.random() * 20; this.earT = 0;
    this.build(); this.setGear({});
  }
  get pos() { return this.group.position; }
  get heading() { return this.group.rotation.y; }
  set heading(v) { this.group.rotation.y = v; }
  // ---- Körperform: Rumpf als geformte Fläche (t: -1 hinten … +1 vorne, phi: 0 oben, ±PI unten) ----
  torsoW(t) { return (0.37 + 0.06 * gss(t, -0.5, 0.32) + 0.015 * gss(t, 0.35, 0.3) - 0.03 * gss(t, 0.78, 0.18)) * this.bF; }
  torsoA(t) { return 0.42 + 0.11 * gss(t, 0.66, 0.16) + 0.05 * gss(t, -0.52, 0.26) - 0.025 * gss(t, 0.08, 0.28); }
  torsoB(t) { return 0.43 + 0.05 * gss(t, 0.38, 0.32) - 0.1 * gss(t, -0.42, 0.22) - 0.04 * gss(t, 0.9, 0.12); }
  torsoPt(t, phi, off = 0, out = new THREE.Vector3()) {
    const ex = t < 0 ? 2.4 : 2.7; const f = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), ex)), 1 / ex);
    const c = Math.cos(phi), s = Math.sin(phi);
    const ry = c > 0 ? this.torsoA(t) : this.torsoB(t); const ap = Math.abs(phi > Math.PI ? phi - Math.PI * 2 : phi);
    // Schulter- und Hinterhandmuskeln, Rippenbogen
    const mus = (0.032 * gss(t, 0.56, 0.12) * gss(ap, 1.4, 0.45) + 0.04 * gss(t, -0.6, 0.2) * gss(ap, 1.1, 0.55) + 0.012 * gss(t, 0.15, 0.25) * gss(ap, 1.75, 0.35)) * f;
    return out.set(s * (this.torsoW(t) * f + off + mus), this.bodyY + c * (ry * f + off + mus), t * this.LZ);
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
    const w = lerp(0.15, 0.082, smooth01(u * 1.15)) + 0.016 * gss(u, 0.95, 0.07) + 0.02 * gss(u, 0.12, 0.16);
    const a = lerp(0.12, 0.072, u) + 0.008 * gss(u, 0.35, 0.2);
    const b = lerp(0.2, 0.085, Math.pow(Math.min(1, u * 1.35), 0.8)) + 0.012 * gss(u, 0.97, 0.06);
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
    const coat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: coatTexture(L.color, L.pattern2 || '#ffffff', L.pattern, hashStr(L.name + L.color)), roughness: 0.5, metalness: 0.0, sheen: 0.7, sheenRoughness: 0.45, sheenColor: new THREE.Color(L.color).lerp(new THREE.Color('#ffffff'), 0.55) });
    this.coatMat = coat; const coatAO = coat.clone(); coatAO.vertexColors = true; this.coatAO = coatAO;
    const isBay = L.color === '#6b3d1e' || L.color === '#3e2414' || L.color === '#8a4b22';
    const pointM = stdMat(isBay ? '#1d1b20' : shade(L.color, -0.1), { roughness: 0.5 });
    const white = stdMat('#f7f4ee', { roughness: 0.6 });
    const hoofM = stdMat('#4a3f3a', { roughness: 0.45 });
    const B = this.body;
    const legH = 1.04 * legF; const bodyY = legH + 0.3; this.legH = legH; this.bodyY = bodyY; this.bF = bF; this.LZ = 1.1;
    this.backY = bodyY + this.torsoA(0.2);
    // Rumpf
    const torso = this.sheet(-1, 1, () => [-Math.PI, Math.PI], () => 0, 48, 40, coatAO, B, true); torso.geometry.translate(0, -bodyY, 0); torso.position.y = bodyY;
    this.torso = [torso];
    // Hals
    const neck = this.neck = new THREE.Group(); neck.position.set(0, bodyY + 0.16, 0.74); B.add(neck);
    const nl = 1.05 * (br.neck || 1); this.neckLen = nl;
    this.neckR = h => lerp(0.3, 0.135, Math.pow(h, 0.75));
    {
      const pos = [], idx = [], nY = 14, nP = 20;
      for (let i = 0; i <= nY; i++) {
        const h = i / nY, y = h * nl, r = this.neckR(h);
        for (let j = 0; j <= nP; j++) {
          const phi = j / nP * Math.PI * 2, c = Math.cos(phi), s = Math.sin(phi);
          let z = -c * r * 1.3; if (c > 0) z -= 0.05 * Math.sin(Math.PI * h) * c; else z *= 1 - 0.22 * h;
          pos.push(s * r * 0.82, y, z);
        }
      }
      for (let i = 0; i < nY; i++) for (let j = 0; j < nP; j++) { const a = i * (nP + 1) + j, b = a + nP + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      const uvs = [], cols = []; for (let i = 0; i <= nY; i++) for (let j = 0; j <= nP; j++) { uvs.push(j / nP, 0.3 + i / nY * 0.3); const c = Math.cos(j / nP * Math.PI * 2); const k = 1 - 0.2 * Math.max(0, -c) * (1 - i / nY * 0.5) + 0.04 * Math.max(0, c); cols.push(k, k, k); }
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      mesh(geo, coatAO, neck);
    }
    this.crestZ = h => -(this.neckR(h) * 1.3 + 0.05 * Math.sin(Math.PI * h));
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
    const muzzleM = stdMat(isBay || L.color === '#1d1b20' ? '#2a2224' : shade(L.color, -0.22), { roughness: 0.55 });
    // Maul & Nüstern
    const mz = mesh(new THREE.SphereGeometry(0.1, 16, 12), muzzleM, head, 0, -0.07, 0.56); mz.scale.set(0.95, 0.72, 0.75);
    const chin = mesh(new THREE.SphereGeometry(0.06, 12, 10), muzzleM, head, 0, -0.13, 0.48); chin.scale.set(0.9, 0.7, 1.2);
    const lip = mesh(new THREE.TorusGeometry(0.06, 0.006, 4, 16, Math.PI), stdMat('#151012'), head, 0, -0.1, 0.565, false); lip.rotation.set(Math.PI / 2, 0, Math.PI); lip.scale.set(1.15, 1, 1);
    for (const sx of [1, -1]) {
      const n = mesh(new THREE.SphereGeometry(0.028, 10, 8), dark, head, sx * 0.052, -0.035, 0.635, false); n.scale.set(0.7, 1.15, 0.45); n.rotation.z = sx * 0.4;
      // Augen
      const S0 = this.headSec(0.3);
      const eye = mesh(new THREE.SphereGeometry(0.032, 12, 10), dark, head, sx * (S0.w - 0.012), 0.045, S0.z, false); eye.scale.set(0.6, 0.85, 1.1);
      const shine = mesh(new THREE.SphereGeometry(0.008, 6, 4), white, head, sx * (S0.w + 0.006), 0.058, S0.z + 0.012, false);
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
      const up = front ? [[0.066, -u], [0.072, -u * 0.8], [0.098, -u * 0.35], [0.112, -u * 0.05], [0.11, 0.15]] : [[0.064, -uu], [0.074, -uu * 0.78], [0.11, -uu * 0.35], [0.14, -uu * 0.05], [0.14, 0.18]];
      const tilt = new THREE.Group(); tilt.rotation.x = ang; hip.add(tilt);
      mesh(lathe(up), coat, tilt).scale.z = front ? 1.15 : 1.3;
      // Muskelmasse: Ellbogen/Unterarm vorne, Oberschenkel/Hose hinten
      if (front) { const el = mesh(new THREE.SphereGeometry(0.13, 16, 12), coat, hip, 0, 0.1, -0.04); el.scale.set(0.7, 1.3, 1.0); }
      else { const th = mesh(new THREE.SphereGeometry(0.2, 18, 14), coat, hip, 0, 0.2, -0.02); th.scale.set(0.6, 1.35, 1.05); }
      const knee = new THREE.Group(); knee.position.set(0, -uu * Math.cos(ang), -uu * Math.sin(ang)); hip.add(knee);
      const l = legH + 0.05 - u - 0.1;
      const lm = socks ? white : pointM, sockH = socks ? 0 : 1;
      // Gelenk (Vorderfußwurzel / Sprunggelenk)
      const j = mesh(new THREE.SphereGeometry(front ? 0.068 : 0.075, 12, 10), front ? coat : coat, knee, 0, 0, front ? 0.005 : -0.02); j.scale.set(0.85, 1.1, front ? 0.95 : 1.25);
      if (!front) { const ph = mesh(new THREE.SphereGeometry(0.035, 8, 6), coat, knee, 0, 0.02, -0.075); }
      // Röhrbein, Fesselgelenk, Fessel
      mesh(lathe([[0.05, -l + 0.12], [0.047, -l * 0.5], [0.055, -0.05], [0.06, 0.02]]), lm, knee);
      if (sockH) { /* Beine dunkel, oben weich in Fellfarbe */ mesh(lathe([[0.058, -0.06], [0.064, 0.04]]), coat, knee); }
      const fet = mesh(new THREE.SphereGeometry(0.062, 12, 8), lm, knee, 0, -l + 0.11, -0.01); fet.scale.set(0.9, 1, 1.1);
      const past = mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.12, 10), lm, knee, 0, -l + 0.04, 0.025); past.rotation.x = -0.35;
      const hoof = mesh(new THREE.CylinderGeometry(0.058, 0.08, 0.1, 14), hoofM, knee, 0, -l - 0.05, 0.035); hoof.rotation.x = -0.12;
      mesh(new THREE.TorusGeometry(0.06, 0.008, 4, 14), stdMat(shade(L.color, -0.25)), knee, 0, -l - 0.002, 0.03, false).rotation.x = Math.PI / 2;
      if (br.feather) { const f = mesh(new THREE.ConeGeometry(0.12, 0.26, 12, 1, true), featherM, knee, 0, -l + 0.06, 0.01); f.material.side = THREE.DoubleSide; }
      this.legs.push({ hip, knee, front, hoof });
    }
    this.buildMane(); this.buildTail(); this.buildTack();
  }
  hairColors(base, pat, n) {
    return Array.from({ length: n }, (_, i) => pat === 'regenbogen' ? RAINBOW[Math.floor(i / Math.max(1, n / 6)) % 6] : pat === 'straehnen' ? (i % 2 ? shade(base, 0.35) : base) : base);
  }
  buildMane() {
    const g = new THREE.Group(); const L = this.look; const nl = this.neckLen; const long = this.breed.maneLong;
    const n = 22; const cols = this.hairColors(L.maneColor, L.manePattern, n);
    const mats = {}; const matOf = c => mats[c] || (mats[c] = stdMat(c, { roughness: 0.7, side: THREE.DoubleSide }));
    if (L.manePattern === 'geflochten') {
      for (let i = 0; i < 11; i++) { const h = 0.06 + i / 10 * 0.86; const k = mesh(new THREE.SphereGeometry(0.045, 10, 8), matOf(this.hairColors(L.maneColor, 'einfarbig', 1)[0]), g, 0, h * nl, this.crestZ(h) - 0.02); k.scale.set(0.9, 1.25, 0.9); }
    } else {
      // Strähnen: schmale, nach unten spitz zulaufende Bänder, die über die rechte Halsseite fallen
      for (let i = 0; i < n; i++) {
        const h = 0.04 + i / (n - 1) * 0.9; const y = h * nl; const cz = this.crestZ(h);
        for (let k = 0; k < 2; k++) {
          const len = (long ? 0.42 : 0.24) * rand(0.8, 1.1) * (1 - h * 0.25); const wid = nl / n * 1.9;
          const shape = new THREE.PlaneGeometry(wid, len, 1, 4); const p = shape.attributes.position;
          for (let q = 0; q < p.count; q++) { const yy = p.getY(q), fr = (len / 2 - yy) / len; p.setX(q, p.getX(q) * (1 - fr * 0.7)); p.setZ(q, fr * fr * 0.16); }
          shape.translate(0, -len / 2, 0); shape.computeVertexNormals();
          const m = mesh(shape, matOf(cols[i]), g, 0.01 + 0.01 * k, y + rand(-0.01, 0.01), cz - 0.012 - 0.01 * k);
          const be = -0.15 + k * 0.22 + rand(-0.06, 0.06), cb = Math.cos(be), sb = Math.sin(be);
          m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-cb, 0, -sb), new THREE.Vector3(-sb, 0, cb)));
        }
      }
    }
    if (L.manePattern !== 'geflochten') for (let i = 0; i < n; i++) { const h0 = 0.02 + i / n * 0.94, h1 = h0 + 0.94 / n + 0.01; const a = new THREE.Vector3(0.01, h0 * nl, this.crestZ(h0) - 0.008), b = new THREE.Vector3(0.01, h1 * nl, this.crestZ(h1) - 0.008); const seg = mesh(new THREE.CylinderGeometry(0.03, 0.03, a.distanceTo(b) + 0.01, 8), matOf(cols[i]), g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); seg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); seg.scale.x = 0.8; }
    this.neck.add(g); this.mane = g;
    // Schopf
    const fm = matOf(cols[0]); const fp = this.headPt(0.06, 0, 0.01);
    const fl = new THREE.PlaneGeometry(0.1, long ? 0.28 : 0.18, 1, 3); fl.translate(0, -(long ? 0.14 : 0.09), 0);
    const f = mesh(fl, fm, this.head, fp.x, fp.y + 0.02, fp.z - 0.02); f.rotation.x = -Math.PI / 2 + 0.35;
  }
  buildTail() {
    const L = this.look; const tg = this.tail = new THREE.Group(); tg.position.set(0, this.bodyY + 0.16, -0.99); tg.rotation.x = 0.35; this.body.add(tg);
    mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.24, 10), this.coatMat, tg, 0, -0.12, -0.01);
    const long = this.breed.maneLong; const len = long ? 1.0 : 0.82;
    const n = L.tailPattern === 'geflochten' ? 0 : 12, cols = this.hairColors(L.tailColor, L.tailPattern, Math.max(n, 6));
    if (L.tailPattern === 'geflochten') { const m = stdMat(cols[0], { roughness: 0.75 }); for (let i = 0; i < 7; i++) mesh(new THREE.SphereGeometry(0.068 - i * 0.006, 10, 8), m, tg, 0, -0.27 - i * 0.1, 0).scale.set(1, 1.3, 1); mesh(new THREE.ConeGeometry(0.06, 0.28, 10), m, tg, 0, -1.05, 0).rotation.x = Math.PI; return; }
    const prof = []; for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push(new THREE.Vector2(0.004 + 0.055 * Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.85) * (1 - t * 0.35), -t * len)); }
    const geo = new THREE.LatheGeometry(prof, 10);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, r = 0.032 + (i % 3) * 0.008;
      const m = mesh(geo, stdMat(cols[i % cols.length], { roughness: 0.7 }), tg, Math.cos(a) * r, -0.2, Math.sin(a) * r);
      m.rotation.z = Math.cos(a) * 0.06; m.rotation.x = Math.sin(a) * 0.06; m.scale.y = rand(0.88, 1.05);
    }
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
    for (const sx of [1, -1]) {
      const a = this.headPt(0.045, sx * Math.PI / 2, 0.012, new THREE.Vector3()), b = this.headPt(0.64, sx * Math.PI * 0.55, 0.012, new THREE.Vector3());
      strap(a, b, hm, hg, 0.032, 0.012);
      const rr = mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), brass, hg, b.x, b.y, b.z, false); rr.rotation.y = Math.PI / 2;
    }
    const lp = this.headPt(0.62, Math.PI, 0.02, new THREE.Vector3());
    mesh(new THREE.TorusGeometry(0.028, 0.007, 6, 12), brass, hg, lp.x, lp.y - 0.02, lp.z, false);
    this.leadPoint = new THREE.Object3D(); this.leadPoint.position.set(lp.x, lp.y - 0.045, lp.z); H.add(this.leadPoint);
    // Trense
    const bm = dbl(stdMat(T.bridle, { roughness: 0.45 }));
    const bg = this.bridleG = new THREE.Group(); H.add(bg);
    ring(0.56, bm, bg, 0.026, 0.012);
    ring(0.05, bm, bg, 0.02, 0.014, -Math.PI * 0.6, Math.PI * 0.6, 0.0);
    ring(0.12, stdMat(T.pad, { roughness: 0.4, metalness: 0.2 }), bg, 0.016, 0.016, -Math.PI * 0.48, Math.PI * 0.48, -0.02);
    const bitU = 0.86, bitS = this.headSec(bitU);
    const bitY = bitS.yc - bitS.b * 0.62, bitX = bitS.w * 0.98;
    const bit = mesh(new THREE.CylinderGeometry(0.008, 0.008, bitX * 2 + 0.02, 6), metal, bg, 0, bitY, bitS.z, false); bit.rotation.z = Math.PI / 2;
    for (const sx of [1, -1]) {
      const a = this.headPt(0.06, sx * Math.PI / 2, 0.014, new THREE.Vector3()), b = new THREE.Vector3(sx * (bitX + 0.006), bitY + 0.03, bitS.z - 0.01);
      strap(a, b, bm, bg, 0.03, 0.012);
      const r = mesh(new THREE.TorusGeometry(0.034, 0.006, 6, 16), metal, bg, sx * (bitX + 0.012), bitY, bitS.z, false); r.rotation.y = Math.PI / 2;
    }
    this.bitL = new THREE.Object3D(); this.bitL.position.set(bitX + 0.012, bitY - 0.02, bitS.z); H.add(this.bitL);
    this.bitR = new THREE.Object3D(); this.bitR.position.set(-bitX - 0.012, bitY - 0.02, bitS.z); H.add(this.bitR);
    this.reins = [0, 1].map(() => mesh(new THREE.BoxGeometry(0.03, 0.008, 1), bm, B, 0, 0, 0, false));
    // Schabracke (Satteldecke) – liegt auf dem Rücken und fällt an den Seiten herunter
    const pm = stdMat(T.pad, { roughness: 0.95, side: THREE.DoubleSide }); const trimM = stdMat('#ffffff', { roughness: 0.7 });
    const pg = this.padG = new THREE.Group(); B.add(pg);
    const padPhi = (t, u) => { const e = 1.72 - 0.22 * Math.pow(Math.abs(u * 2 - 1), 4); return [-e, e]; };
    this.sheet(-0.12, 0.5, padPhi, (t, ph, u) => 0.012 + 0.02 * gss(Math.abs(ph), 0, 0.4), 14, 26, pm, pg);
    // weiße Kordel am Rand
    for (const sx of [1, -1]) this.sheet(-0.12, 0.5, (t, u) => { const e = 1.72 - 0.22 * Math.pow(Math.abs(u * 2 - 1), 4); return sx > 0 ? [e - 0.05, e] : [-e, -e + 0.05]; }, () => 0.02, 14, 2, trimM, pg);
    // Sattel
    const sm = stdMat(T.saddle, { roughness: 0.38, metalness: 0.05 }); const smD = stdMat(shade(T.saddle, -0.14), { roughness: 0.45 });
    const sg = this.saddleG = new THREE.Group(); B.add(sg);
    // Sitzfläche mit Vorderzwiesel und hinterem Efter
    this.sheet(-0.05, 0.42, () => [-0.62, 0.62], (t, ph, u, w) => 0.035 + 0.13 * gss(u, 0.0, 0.12) + 0.07 * gss(u, 1.0, 0.1) + 0.02 * (1 - Math.cos(ph * 2.5)) * 0.3, 16, 16, sm, sg);
    // Sattelblätter
    for (const sx of [1, -1]) {
      this.sheet(0.06, 0.46, (t, u) => { const lo = 2.15 - 0.25 * Math.pow(Math.abs(u * 2 - 1.15), 2); return sx > 0 ? [0.5, lo] : [-lo, -0.5]; }, () => 0.04, 12, 14, smD, sg);
      // Pausche (Kniepolster)
      this.sheet(0.36, 0.46, () => sx > 0 ? [0.7, 1.75] : [-1.75, -0.7], (t, ph, u) => 0.05 + 0.025 * Math.sin(u * Math.PI), 6, 10, sm, sg);
      // Steigbügelriemen und Steigbügel
      const top = this.torsoPt(0.3, sx * 0.62, 0.05, new THREE.Vector3());
      const sy = this.bodyY - 0.62; const bottom = new THREE.Vector3(sx * (this.torsoW(0.3) + 0.1), sy + 0.1, 0.3 * this.LZ);
      strap(top, bottom, smD, sg, 0.03, 0.01);
      const st = new THREE.Group(); st.position.set(bottom.x, sy, bottom.z); sg.add(st);
      const bow = mesh(new THREE.TorusGeometry(0.07, 0.009, 6, 18, Math.PI), metal, st, 0, 0, 0, false); bow.rotation.y = Math.PI / 2;
      mesh(new THREE.BoxGeometry(0.06, 0.012, 0.13), metal, st, 0, 0, 0, false);
    }
    // Sattelgurt unter dem Bauch
    this.sheet(0.34, 0.41, () => [-Math.PI, Math.PI], (t, ph) => Math.abs(ph) > 1.6 ? 0.016 : -0.02, 2, 30, smD, sg);
    for (const sx of [1, -1]) { const p = this.torsoPt(0.375, sx * 1.75, 0.03, new THREE.Vector3()); mesh(new THREE.BoxGeometry(0.02, 0.06, 0.05), metal, sg, p.x, p.y, p.z, false); }
    // Pferdedecke
    const blm = stdMat(T.blanket, { roughness: 0.92, side: THREE.DoubleSide });
    const blg = this.blanketG = new THREE.Group(); B.add(blg);
    this.sheet(-0.97, 0.9, (t) => { const e = 1.95 - 0.35 * gss(t, -0.45, 0.25) - 0.25 * gss(t, 0.9, 0.08); return [-e, e]; }, (t) => 0.025 + 0.02 * gss(t, -0.7, 0.3), 30, 30, blm, blg);
    const band = stdMat('#ffffff', { roughness: 0.6 });
    for (const sx of [1, -1]) this.sheet(-0.97, 0.9, (t) => { const e = 1.95 - 0.35 * gss(t, -0.45, 0.25) - 0.25 * gss(t, 0.9, 0.08); return sx > 0 ? [e - 0.06, e] : [-e, -e + 0.06]; }, (t) => 0.032 + 0.02 * gss(t, -0.7, 0.3), 30, 2, band, blg);
    for (const t of [0.0, 0.3]) this.sheet(t, t + 0.04, () => [1.9, 4.38], () => 0.03, 2, 16, band, blg);
    const logo = mesh(new THREE.CircleGeometry(0.11, 20), stdMat('#ffffff'), blg); const lp2 = this.torsoPt(-0.35, 1.25, 0.05, new THREE.Vector3()); logo.position.copy(lp2); logo.lookAt(lp2.clone().add(new THREE.Vector3(1, 0.3, 0))); logo.material = new THREE.MeshStandardMaterial({ map: TEX.heart, transparent: true, roughness: 0.8 });
    const logo2 = logo.clone(); logo2.position.x *= -1; logo2.lookAt(logo2.position.clone().add(new THREE.Vector3(-1, 0.3, 0))); blg.add(logo2);
  }
  // Punkt auf dem Fell (für Dreckflecken beim Putzen)
  surfacePoint(t, phi, off = 0.02) { return this.torsoPt(t, phi, off, new THREE.Vector3()); }
  setGear(g) {
    Object.assign(this.gear, g); const G2 = this.gear;
    this.halterG.visible = !!G2.halter; this.bridleG.visible = !!G2.bridle; this.reins.forEach(r => r.visible = !!G2.bridle);
    this.padG.visible = !!(G2.pad || G2.saddle); this.saddleG.visible = !!G2.saddle; this.blanketG.visible = !!G2.blanket;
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
  }
  updateReins() {
    this.group.updateMatrixWorld(true);
    const hands = this.riderHands || _v3.set(0, this.backY + 0.12, 0.55);
    const handW = this.body.localToWorld(_v2.copy(hands));
    [this.bitL, this.bitR].forEach((bit, i) => {
      const a = bit.getWorldPosition(_v1); const r = this.reins[i];
      const off = new THREE.Vector3(i ? -0.08 : 0.08, 0, 0).applyQuaternion(this.group.quaternion).multiplyScalar(this.S);
      const b = handW.clone().add(off);
      const mid = a.clone().add(b).multiplyScalar(0.5); const d = a.distanceTo(b);
      r.position.copy(this.body.worldToLocal(mid.clone())); r.lookAt(b); r.scale.set(1, 1, d / this.S);
    });
  }
  dispose() { if (this.group.parent) this.group.parent.remove(this.group); disposeTree(this.group); }
}

// ---------------- FIGUR ----------------
const _texCache = {};
function hairTexture(col) {
  const k = 'h' + col; if (_texCache[k]) return _texCache[k];
  const c = mkCanvas(128, 256), x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 128, 256);
  const r = seeded(hashStr(col));
  for (let i = 0; i < 520; i++) { const l = r() < 0.5; x.strokeStyle = l ? `rgba(255,255,255,${0.05 + r() * 0.16})` : `rgba(0,0,0,${0.06 + r() * 0.2})`; x.lineWidth = 0.6 + r() * 1.4; const sx = r() * 128; x.beginPath(); x.moveTo(sx, -5); x.bezierCurveTo(sx + (r() - 0.5) * 14, 80, sx + (r() - 0.5) * 14, 170, sx + (r() - 0.5) * 10, 262); x.stroke(); }
  const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.12)'); x.fillStyle = g; x.fillRect(0, 0, 128, 256);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return (_texCache[k] = t);
}
function fabricTexture(kind) {
  const k = 'f' + kind; if (_texCache[k]) return _texCache[k];
  const c = mkCanvas(128, 128), x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128);
  if (kind === 'knit') { for (let y = 0; y < 128; y += 4) for (let xx = 0; xx < 128; xx += 4) { const v = 238 + ((xx / 4 + y / 4) % 2) * 8 + Math.random() * 8; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(xx, y, 4, 2); } }
  else { for (let i = -128; i < 128; i += 3) { x.strokeStyle = `rgba(0,0,0,${0.05 + Math.random() * 0.05})`; x.lineWidth = 1; x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 128, 128); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); return (_texCache[k] = t);
}

class Person {
  constructor(look) {
    this.look = Object.assign({ skin: '#f3c9a3', hair: '#7a4a24', hairStyle: 'zopf', shirt: '#ff5fa2', pants: '#f4f4f4', boots: '#26252b', helmet: '#9b5cff', adult: false }, look || {});
    this.group = new THREE.Group(); this.ps = this.look.adult ? 1.15 : 1; this.group.scale.setScalar(this.ps);
    this.anim = 'idle'; this.t = Math.random() * 10; this.walkPhase = 0; this.speed = 0;
    this.build();
  }
  build() {
    const L = this.look, g = this.group;
    const skin = new THREE.MeshPhysicalMaterial({ color: L.skin, roughness: 0.55, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffb0a0'), emissive: new THREE.Color(L.skin).lerp(new THREE.Color('#ff7a6a'), 0.35), emissiveIntensity: 0.16 }), shirt = new THREE.MeshPhysicalMaterial({ color: L.shirt, map: fabricTexture('knit'), emissive: new THREE.Color(L.shirt), emissiveIntensity: 0.06, roughness: 0.85, sheen: 0.6, sheenRoughness: 0.8, sheenColor: new THREE.Color(L.shirt).lerp(new THREE.Color('#ffffff'), 0.5) }), pants = new THREE.MeshStandardMaterial({ color: L.pants, map: fabricTexture('twill'), emissive: new THREE.Color(L.pants), emissiveIntensity: 0.05, roughness: 0.75 }), boots = new THREE.MeshPhysicalMaterial({ color: L.boots, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.35 }), hair = new THREE.MeshStandardMaterial({ color: '#ffffff', map: hairTexture(L.hair), roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide });
    this.skinMat = skin;
    const lathe = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
    this.legs = [];
    for (const sx of [1, -1]) {
      const hip = new THREE.Group(); hip.position.set(sx * 0.085, 0.8, 0); g.add(hip);
      // Oberschenkel (Reithose)
      mesh(lathe([[0.058, -0.4], [0.064, -0.3], [0.076, -0.12], [0.08, 0.0], [0.07, 0.04]]), pants, hip);
      const knee = new THREE.Group(); knee.position.y = -0.39; hip.add(knee);
      mesh(new THREE.SphereGeometry(0.06, 10, 8), pants, knee, 0, 0, 0);
      const patch = mesh(new THREE.SphereGeometry(0.062, 10, 8, 0, Math.PI * 2, 0, Math.PI), stdMat(shade(L.pants, -0.18), { roughness: 0.6 }), knee, -sx * 0.006, 0.05, 0); patch.scale.set(0.55, 1.6, 0.9); patch.rotation.z = sx * Math.PI / 2;
      // hohe Reitstiefel
      mesh(lathe([[0.05, -0.38], [0.05, -0.3], [0.058, -0.16], [0.064, -0.02], [0.066, 0.03]]), boots, knee);
      const foot = mesh(new THREE.CapsuleGeometry(0.048, 0.13, 4, 10), boots, knee, 0, -0.385, 0.045); foot.rotation.x = Math.PI / 2; foot.scale.set(1.05, 1, 0.75);
      mesh(new THREE.BoxGeometry(0.1, 0.022, 0.24), stdMat('#1a1416', { roughness: 0.6 }), knee, 0, -0.412, 0.045);
      mesh(new THREE.BoxGeometry(0.075, 0.04, 0.06), stdMat('#1a1416', { roughness: 0.6 }), knee, 0, -0.415, -0.045);
      mesh(new THREE.BoxGeometry(0.004, 0.32, 0.006), stdMat(shade(L.boots, 0.2), { roughness: 0.3 }), knee, sx * 0.058, -0.19, -0.01, false);
      const cuff = mesh(new THREE.TorusGeometry(0.064, 0.006, 4, 16), boots, knee, 0, 0.03, 0, false); cuff.rotation.x = Math.PI / 2;
      this.legs.push({ hip, knee });
    }
    // Becken und Oberkörper (Lathe-Profil: Hüfte – Taille – Brust – Schultern)
    const pelvis = mesh(lathe([[0.1, -0.06], [0.155, 0.0], [0.16, 0.08], [0.14, 0.13]]), pants, g, 0, 0.78, 0); pelvis.scale.z = 0.72;
    const torso = mesh(lathe([[0.135, 0.0], [0.125, 0.08], [0.14, 0.2], [0.16, 0.3], [0.165, 0.36], [0.12, 0.42], [0.05, 0.45]], 20), shirt, g, 0, 0.9, 0); torso.scale.z = 0.66;
    // Gürtel
    const belt = mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.035, 18), stdMat('#3a2a20', { roughness: 0.4 }), g, 0, 0.915, 0); belt.scale.z = 0.7;
    mesh(new THREE.BoxGeometry(0.045, 0.03, 0.01), stdMat('#d8d8d8', { metalness: 0.8, roughness: 0.3 }), g, 0, 0.915, 0.1, false);
    // Kragen
    const col = mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 16), stdMat(shade(L.shirt, 0.25)), g, 0, 1.33, 0.0, false); col.rotation.x = Math.PI / 2; col.scale.y = 0.8;
    const collarM = stdMat(shade(L.shirt, 0.25), { side: THREE.DoubleSide });
    for (const sx of [1, -1]) { const f = mesh(new THREE.PlaneGeometry(0.055, 0.04), collarM, g, sx * 0.032, 1.315, 0.07, false); f.rotation.set(-0.5, sx * 0.5, sx * 0.5); }
    for (let k = 0; k < 2; k++) mesh(new THREE.SphereGeometry(0.006, 6, 4), stdMat('#ffffff'), g, 0, 1.27 - k * 0.045, 0.104, false);
    // Saum und Seitennähte
    const hem = mesh(new THREE.TorusGeometry(0.137, 0.006, 4, 24), stdMat(shade(L.shirt, -0.1)), g, 0, 0.935, 0, false); hem.rotation.x = Math.PI / 2; hem.scale.y = 0.68;
    this.arms = [];
    for (const sx of [1, -1]) {
      const sh = new THREE.Group(); sh.position.set(sx * 0.188, 1.235, 0); g.add(sh);
      mesh(new THREE.SphereGeometry(0.05, 12, 10), shirt, sh, -Math.sign(sx) * 0.006, -0.008, 0).scale.set(0.95, 0.85, 0.9);
      mesh(lathe([[0.042, -0.27], [0.046, -0.15], [0.05, -0.04], [0.05, 0.01]], 12), shirt, sh);
      const el = new THREE.Group(); el.position.y = -0.27; sh.add(el);
      mesh(new THREE.SphereGeometry(0.045, 10, 8), shirt, el, 0, 0, 0);
      mesh(lathe([[0.034, -0.23], [0.038, -0.15], [0.044, -0.03], [0.045, 0.0]], 12), skin, el);
      // Hand: Handfläche + Daumen
      const palm = mesh(new THREE.CapsuleGeometry(0.022, 0.035, 4, 10), skin, el, 0, -0.262, 0.004); palm.scale.set(0.8, 1, 1.45);
      for (let f = 0; f < 4; f++) { const fg = mesh(new THREE.CapsuleGeometry(0.0075, 0.038 - Math.abs(f - 1.5) * 0.006, 3, 6), skin, el, 0.002, -0.305, -0.018 + f * 0.0125, false); fg.rotation.x = 0.15; }
      const th = mesh(new THREE.CapsuleGeometry(0.009, 0.028, 3, 6), skin, el, -sx * 0.008, -0.268, 0.034); th.rotation.set(0.7, 0, sx * 0.3);
      const hand = new THREE.Group(); hand.position.set(0, -0.29, 0.02); el.add(hand);
      this.arms.push({ sh, el, hand });
    }
    this.handR = this.arms[1].hand;
    mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.11, 12), skin, g, 0, 1.36, 0.0);
    const head = this.head = new THREE.Group(); head.position.y = 1.5; g.add(head);
    // Kopf: leicht oval, Kinn schmaler
    const hg = new THREE.SphereGeometry(0.115, 24, 18); const hp = hg.attributes.position;
    for (let i = 0; i < hp.count; i++) { let x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i); const low = y < 0 ? 1 - Math.min(1, -y / 0.115) * 0.22 : 1; x *= low * 0.92; z *= (y < 0 ? 1 - Math.min(1, -y / 0.115) * 0.1 : 1) * 1.02; y *= 1.12; if (z > 0.06 && y < -0.02) z += 0.006; hp.setXYZ(i, x, y, z); }
    hg.computeVertexNormals();
    { const cols = []; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i); let k = 1;
        for (const sx of [1, -1]) k -= 0.13 * Math.exp(-(((x - sx * 0.04) / 0.03) ** 2 + ((y - 0.028) / 0.022) ** 2)) * (z > 0.05 ? 1 : 0);
        k -= 0.18 * Math.max(0, (-y - 0.08) / 0.05) * (z > -0.02 ? 1 : 0.4);
        const cheek = Math.exp(-(((Math.abs(x) - 0.06) / 0.03) ** 2 + ((y + 0.028) / 0.025) ** 2)) * (z > 0.04 ? 1 : 0);
        cols.push(k + cheek * 0.04, k - cheek * 0.07, k - cheek * 0.06); }
      hg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); }
    const skinFace = skin.clone(); skinFace.vertexColors = true; mesh(hg, skinFace, head, 0, 0, 0);
    // Kinn, Wangenknochen, Schatten unter dem Kinn
    const chin = mesh(new THREE.SphereGeometry(0.035, 12, 10), skin, head, 0, -0.088, 0.075); chin.scale.set(1.2, 0.7, 0.9);
    for (const sx of [1, -1]) { const cb = mesh(new THREE.SphereGeometry(0.03, 10, 8), skin, head, sx * 0.068, -0.012, 0.078); cb.scale.set(1, 0.7, 0.7); }
    const eyeW = stdMat('#fbfbf8', { roughness: 0.25 }), iris = stdMat(L.eyes || ['#5a3a22', '#3d6fa8', '#4f7a3a', '#6b4a2e'][Math.abs(hashStr(L.skin + L.hair + L.shirt)) % 4], { roughness: 0.2 }), pupil = stdMat('#0a0a0a', { roughness: 0.1 });
    const brow = stdMat(shade(L.hair, -0.15), { roughness: 0.8 });
    for (const sx of [1, -1]) {
      const ew = mesh(new THREE.SphereGeometry(0.019, 10, 8), eyeW, head, sx * 0.04, 0.018, 0.093, false); ew.scale.set(1.2, 0.85, 0.6);
      mesh(new THREE.SphereGeometry(0.0115, 10, 8), iris, head, sx * 0.04, 0.018, 0.103, false).scale.z = 0.5;
      mesh(new THREE.SphereGeometry(0.0055, 6, 4), pupil, head, sx * 0.04, 0.018, 0.108, false);
      const lidT = mesh(new THREE.SphereGeometry(0.021, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.4), skin, head, sx * 0.04, 0.02, 0.092, false); lidT.scale.set(1.2, 0.9, 0.7);
      const closed = mesh(new THREE.SphereGeometry(0.0205, 10, 8), skin, head, sx * 0.04, 0.018, 0.094, false); closed.scale.set(1.22, 0.9, 0.66); closed.visible = false; (this.blinkLids = this.blinkLids || []).push(closed);
      const lash = mesh(new THREE.TorusGeometry(0.02, 0.0028, 4, 12, Math.PI), stdMat('#1a1214'), head, sx * 0.04, 0.02, 0.1, false); lash.scale.set(1.2, 0.75, 1); lash.rotation.x = -0.25;
      mesh(new THREE.SphereGeometry(0.004, 6, 4), stdMat('#ffffff', { roughness: 0.05 }), head, sx * 0.04 + 0.004, 0.022, 0.1095, false);
      const b = mesh(new THREE.BoxGeometry(0.038, 0.007, 0.01), brow, head, sx * 0.041, 0.047, 0.1, false); b.rotation.z = sx * -0.12;
      const ear = mesh(new THREE.SphereGeometry(0.024, 10, 8), skin, head, sx * 0.104, 0.0, 0.0); ear.scale.set(0.45, 1.1, 0.8);
      const ch = mesh(new THREE.CircleGeometry(0.018, 12), new THREE.MeshStandardMaterial({ color: '#ff8fa0', transparent: true, opacity: 0.28, roughness: 1 }), head, sx * 0.06, -0.028, 0.098, false); ch.rotation.y = sx * 0.45;
    }
    const nose = mesh(new THREE.ConeGeometry(0.014, 0.04, 8), skin, head, 0, -0.005, 0.115); nose.rotation.x = Math.PI / 2 + 0.5; nose.scale.set(1, 1, 0.7);
    mesh(new THREE.SphereGeometry(0.012, 8, 6), skin, head, 0, -0.018, 0.118);
    const lipM = stdMat(L.skin, { roughness: 0.4 }); lipM.color.lerp(new THREE.Color('#c8505f'), 0.55);
    const ul = mesh(new THREE.CapsuleGeometry(0.0055, 0.026, 3, 8), lipM, head, 0, -0.042, 0.106, false); ul.rotation.z = Math.PI / 2; ul.scale.set(1, 1, 0.7);
    const ll = mesh(new THREE.CapsuleGeometry(0.0065, 0.022, 3, 8), lipM, head, 0, -0.052, 0.103, false); ll.rotation.z = Math.PI / 2; ll.scale.set(1, 1, 0.75);
    const smile = mesh(new THREE.TorusGeometry(0.016, 0.0022, 4, 12, Math.PI), stdMat('#7a3040'), head, 0, -0.043, 0.109, false); smile.rotation.z = Math.PI; smile.scale.y = 0.35;
    for (const sx of [1, -1]) mesh(new THREE.SphereGeometry(0.007, 6, 5), skin, head, sx * 0.011, -0.02, 0.112);
    // Haare
    const cap = new THREE.SphereGeometry(0.124, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.6); const cp = cap.attributes.position;
    for (let i = 0; i < cp.count; i++) { const z = cp.getZ(i), y = cp.getY(i); if (z > 0.05 && y < 0.07) cp.setY(i, Math.max(y, 0.055 + (z - 0.05) * 0.2)); cp.setX(i, cp.getX(i) * 0.95); }
    cap.computeVertexNormals(); const capM = mesh(cap, hair, head, 0, 0.014, -0.008); capM.scale.set(1.04, 1.15, 1.05); capM.rotation.x = -0.12;
    const back = mesh(new THREE.SphereGeometry(0.122, 16, 12, Math.PI - 0.1, Math.PI + 0.2, Math.PI * 0.35, Math.PI * 0.4), hair, head, 0, -0.01, -0.012); back.rotation.x = -0.6; back.scale.set(0.96, 1.1, 1);
    const st = L.hairStyle;
    const strand = (parent, x, y, z, len, wid, rx, ry, rz) => { const gq = new THREE.PlaneGeometry(wid, len, 1, 3); const pp = gq.attributes.position; for (let q = 0; q < pp.count; q++) { const fr = (len / 2 - pp.getY(q)) / len; pp.setX(q, pp.getX(q) * (1 - fr * 0.6)); pp.setZ(q, fr * fr * 0.02); } gq.translate(0, -len / 2, 0); gq.computeVertexNormals(); const m = mesh(gq, hair, parent, x, y, z, false); m.rotation.set(rx, ry, rz); return m; };
    for (let k = 0; k < 13; k++) { const a = (k - 6) * 0.13; strand(head, Math.sin(a) * 0.104, 0.118, 0.028 + Math.cos(a) * 0.062, (st === 'kurz' ? 0.045 : 0.068) + (k % 3) * 0.01 - Math.abs(k - 6) * 0.003, 0.034, -0.62, a, 0); }
    for (let k = 0; k < 14; k++) { const a = Math.PI + (k - 6.5) * 0.2; strand(head, Math.sin(a) * 0.124, 0.07, Math.cos(a) * 0.124 - 0.006, st === 'lang' ? 0.27 : 0.12, 0.05, 0.1 * Math.cos(a), a, 0); }
    const strandTail = (len, r0, parent, x, y, z, rx = 0, rz = 0) => { const t = mesh(lathe([[0.002, -len], [r0 * 0.5, -len * 0.85], [r0, -len * 0.45], [r0 * 0.85, -len * 0.1], [r0 * 0.6, 0]], 10), hair, parent, x, y, z); t.rotation.x = rx; t.rotation.z = rz; return t; };
    if (st === 'zopf') { mesh(new THREE.SphereGeometry(0.045, 10, 8), hair, head, 0, 0.03, -0.12); strandTail(0.3, 0.04, head, 0, 0.02, -0.135, 0.3); for (let q = 0; q < 5; q++) strandTail(0.27 + q * 0.012, 0.016, head, Math.cos(q * 1.26) * 0.018, 0.02, -0.138 + Math.sin(q * 1.26) * 0.018, 0.3 + (q - 2) * 0.04, (q - 2) * 0.05); mesh(new THREE.TorusGeometry(0.022, 0.008, 6, 10), stdMat(L.shirt), head, 0, 0.0, -0.14, false).rotation.x = 1.2; }
    if (st === 'zoepfe') for (const sx of [1, -1]) { strandTail(0.26, 0.032, head, sx * 0.1, -0.06, -0.05, 0.1, sx * 0.12); mesh(new THREE.SphereGeometry(0.016, 6, 4), stdMat(L.shirt), head, sx * 0.112, -0.3, -0.02, false); }
    if (st === 'lang') { const z = mesh(new THREE.LatheGeometry([[0.1, -0.3], [0.125, -0.15], [0.128, -0.02], [0.115, 0.06]].map(([r, y]) => new THREE.Vector2(r, y)), 18, Math.PI / 2 + 0.15, Math.PI - 0.3), hair, head, 0, -0.01, -0.01); z.scale.set(1.02, 1, 0.95); }
    if (st === 'dutt') { mesh(new THREE.SphereGeometry(0.058, 12, 10), hair, head, 0, 0.09, -0.1); mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), stdMat(L.shirt), head, 0, 0.075, -0.085, false).rotation.x = -0.9; }
    // Reithelm mit Schirm und Kinnriemen
    const hm = stdMat(L.helmet, { roughness: 0.28, metalness: 0.1 });
    const helm = this.helmet = new THREE.Group(); head.add(helm);
    const shell = mesh(new THREE.SphereGeometry(0.138, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hm, helm, 0, 0.012, -0.01); shell.scale.set(0.98, 1.05, 1.08);
    const peak = mesh(new THREE.SphereGeometry(0.14, 16, 4, -Math.PI * 0.32, Math.PI * 0.64, Math.PI * 0.48, Math.PI * 0.06), stdMat('#202024', { roughness: 0.4, side: THREE.DoubleSide }), helm, 0, 0.012, 0.0); peak.scale.set(0.98, 0.6, 1.25);
    mesh(new THREE.TorusGeometry(0.135, 0.006, 4, 30), stdMat('#ffffff', { roughness: 0.4 }), helm, 0, 0.016, -0.01, false).rotation.x = Math.PI / 2;
    for (const sx of [1, -1]) { const s = mesh(new THREE.BoxGeometry(0.006, 0.12, 0.012), stdMat('#202024'), helm, sx * 0.1, -0.05, 0.01, false); s.rotation.z = sx * 0.2; }
    helm.visible = false;
    this.carry = new THREE.Group(); g.add(this.carry);
  }
  setHelmet(v) { this.helmet.visible = v; }
  setHand(obj) { if (this.handItem) this.handR.remove(this.handItem); this.handItem = obj || null; if (obj) this.handR.add(obj); }
  update(dt) {
    this.t += dt; const a = this.anim; const k = Math.min(1, dt * 10);
    const L = this.legs, A = this.arms;
    let t = { lh: [0, 0], lz: [0, 0], kn: [0.04, 0.04], sh: [0.05, 0.05], shz: [0.1, -0.1], el: [-0.18, -0.18] };
    if (a === 'walk') {
      this.walkPhase += dt * (2 + this.speed * 2.2); const s = Math.sin(this.walkPhase), amp = Math.min(0.8, 0.3 + this.speed * 0.12);
      t.lh = [s * amp, -s * amp]; t.kn = [Math.max(0, -Math.cos(this.walkPhase)) * amp * 1.4, Math.max(0, Math.cos(this.walkPhase)) * amp * 1.4];
      t.sh = [-s * amp * 0.8, s * amp * 0.8]; t.el = [-0.3, -0.3];
    } else if (a === 'ride') { t.lh = [-1.15, -1.15]; t.lz = [0.55, -0.55]; t.kn = [1.35, 1.35]; t.sh = [-0.45, -0.45]; t.el = [-1.0, -1.0]; }
    else if (a === 'sit') { t.lh = [-1.5, -1.5]; t.kn = [1.5, 1.5]; t.sh = [-0.2, -0.2]; t.el = [-0.8, -0.8]; }
    else if (a === 'rub') { t.sh = [0, -1.25 + Math.sin(this.t * 9) * 0.25]; t.shz = [0.08, -0.2 + Math.cos(this.t * 9) * 0.2]; t.el = [0, -0.4]; }
    else if (a === 'carry') { t.sh = [-0.7, -0.7]; t.el = [-0.3, -0.3]; }
    else if (a === 'lead') { t.sh = [0, -0.5]; t.el = [0, -0.4]; }
    else if (a === 'drink') { t.sh = [0, -0.6]; t.el = [0, -1.8]; }
    else if (a === 'swim') { const q = Math.sin(this.t * 3.2); t.lh = [q * 0.35, -q * 0.35]; t.kn = [0.4 + q * 0.2, 0.4 - q * 0.2]; t.sh = [-1.35 + q * 0.35, -1.35 + q * 0.35]; t.shz = [0.5 + Math.cos(this.t * 3.2) * 0.45, -0.5 - Math.cos(this.t * 3.2) * 0.45]; t.el = [-0.6, -0.6]; }
    else if (a === 'sitground') { t.lh = [-1.45, -1.45]; t.lz = [0.12, -0.12]; t.kn = [0.35, 0.35]; t.sh = [0.35, 0.35]; t.shz = [0.25, -0.25]; t.el = [-0.2, -0.2]; }
    else if (a === 'lie') { t.lh = [-0.05, -0.05]; t.lz = [0.08, -0.08]; t.kn = [0.1, 0.1]; t.sh = [-2.6, -2.6]; t.shz = [0.3, -0.3]; t.el = [-1.2, -1.2]; }
    if (a === 'walkcarry') {
      this.walkPhase += dt * (2 + this.speed * 2.2); const s = Math.sin(this.walkPhase), amp = 0.45;
      t.lh = [s * amp, -s * amp]; t.kn = [Math.max(0, -Math.cos(this.walkPhase)) * amp * 1.4, Math.max(0, Math.cos(this.walkPhase)) * amp * 1.4]; t.sh = [-0.7, -0.7]; t.el = [-0.3, -0.3];
    }
    if (a === 'walklead') {
      this.walkPhase += dt * (2 + this.speed * 2.2); const s = Math.sin(this.walkPhase), amp = 0.5;
      t.lh = [s * amp, -s * amp]; t.kn = [Math.max(0, -Math.cos(this.walkPhase)) * amp * 1.4, Math.max(0, Math.cos(this.walkPhase)) * amp * 1.4]; t.sh = [-s * 0.4, -0.5]; t.el = [-0.3, -0.4];
    }
    for (let i = 0; i < 2; i++) {
      L[i].hip.rotation.x += (t.lh[i] - L[i].hip.rotation.x) * k; L[i].hip.rotation.z += (t.lz[i] - L[i].hip.rotation.z) * k;
      L[i].knee.rotation.x += (t.kn[i] - L[i].knee.rotation.x) * k;
      A[i].sh.rotation.x += (t.sh[i] - A[i].sh.rotation.x) * k; A[i].sh.rotation.z += (t.shz[i] - A[i].sh.rotation.z) * k;
      A[i].el.rotation.x += (t.el[i] - A[i].el.rotation.x) * k;
    }
    const idle = a === 'idle' || a === 'lead' || a === 'carry';
    this.lookT = (this.lookT || 0) - dt; if (this.lookT < 0) { this.lookT = rand(2, 6); this.lookY = idle ? rand(-0.5, 0.5) : rand(-0.15, 0.15); this.lookX = rand(-0.1, 0.12); }
    this.head.rotation.y += ((this.lookY || 0) - this.head.rotation.y) * Math.min(1, dt * 3); this.head.rotation.x += ((this.lookX || 0) - this.head.rotation.x) * Math.min(1, dt * 3);
    if (idle) { const sw = Math.sin(this.t * 0.6) * 0.03; L[0].hip.rotation.z += sw * 0.3; L[1].hip.rotation.z += sw * 0.3; }
    this.blinkT = (this.blinkT == null ? rand(1, 4) : this.blinkT) - dt; const closed = this.blinkT < 0.12; this.blinkLids.forEach(l => l.visible = closed); if (this.blinkT < 0) this.blinkT = rand(2, 5);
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
