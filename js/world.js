'use strict';
// ===== Die 3D-Welt: der Regenbogenhof =====
const World = { gates: [], colliders: [], zones: {}, roofs: [], trees: [], treeGrid: new Map(), P: {}, boxes: [], otherBoxes: [], jumps: [], anim: [], lamps: [], avoid: [] };
function V(x, z, y = 0) { return new THREE.Vector3(x, y, z); }
function addCol(x1, z1, x2, z2) { World.colliders.push({ x1: Math.min(x1, x2), z1: Math.min(z1, z2), x2: Math.max(x1, x2), z2: Math.max(z1, z2) }); }
function bx(w, h, d, mat, x, y, z, parent, uv) { const geo = new THREE.BoxGeometry(w, h, d); if (uv) scaleUV(geo, uv[0], uv[1]); return mesh(geo, mat, parent || World.scene, x, y, z); }
function flat(x1, z1, x2, z2, mat, y = 0.02, tile = 4, avoid = true) {
  const w = x2 - x1, d = z2 - z1; const geo = new THREE.PlaneGeometry(w, d); scaleUV(geo, w / tile, d / tile);
  const m = mesh(geo, mat, World.scene, (x1 + x2) / 2, y, (z1 + z2) / 2, false); m.rotation.x = -Math.PI / 2; m.receiveShadow = true;
  if (avoid) World.avoid.push({ x1, z1, x2, z2 }); return m;
}
function makePath(pts, closed) {
  const P = pts.map(p => ({ x: p[0], z: p[1] })); if (closed) P.push({ x: P[0].x, z: P[0].z });
  const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + dist2(P[i].x, P[i].z, P[i - 1].x, P[i - 1].z));
  const len = cum[cum.length - 1];
  return {
    pts: P, cum, len, closed,
    at(s) {
      s = closed ? ((s % len) + len) % len : clamp(s, 0, len);
      let i = 0; while (i < cum.length - 2 && cum[i + 1] < s) i++;
      const a = P[i], b = P[i + 1], t = (s - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]);
      return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), h: Math.atan2(b.x - a.x, b.z - a.z) };
    },
  };
}
function roundedRectPts(x1, z1, x2, z2, r, n = 6) {
  const out = []; const corner = (cx, cz, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI / 2; out.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } };
  corner(x2 - r, z1 + r, -Math.PI / 2); corner(x2 - r, z2 - r, 0); corner(x1 + r, z2 - r, Math.PI / 2); corner(x1 + r, z1 + r, Math.PI);
  return out;
}
function distToPolyline(x, z, pts) {
  let best = 1e9; for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1]; const ax = a[0] ?? a.x, az = a[1] ?? a.z, bx2 = b[0] ?? b.x, bz = b[1] ?? b.z;
    const dx = bx2 - ax, dz = bz - az; const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    best = Math.min(best, dist2(x, z, ax + dx * t, az + dz * t));
  } return best;
}
function ribbon(pts, width, mat, y = 0.03) {
  const pos = [], uv = [], idx = []; let L = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)];
    const dx = q[0] - o[0], dz = q[1] - o[1]; const l = Math.hypot(dx, dz) || 1; const nx = -dz / l * width / 2, nz = dx / l * width / 2;
    if (i > 0) L += dist2(p[0], p[1], pts[i - 1][0], pts[i - 1][1]);
    pos.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz); uv.push(0, L / 4, width / 4, L / 4);
    if (i < pts.length - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; World.scene.add(m); return m;
}
function smoothPts(pts, steps = 6) { // Catmull-Rom
  const v = pts.map(p => new THREE.Vector3(p[0], 0, p[1])); const c = new THREE.CatmullRomCurve3(v, false);
  return c.getPoints(pts.length * steps).map(p => [p.x, p.z]);
}

function wallLine(g, mat, ax, fixed, from, to, gaps, h, th, collide = true, y0 = 0) {
  const gs = (gaps || []).slice().sort((a, b) => a[0] - b[0]); const segs = []; let cur = from;
  for (const gp of gs) { if (gp[0] > cur) segs.push([cur, gp[0]]); cur = Math.max(cur, gp[1]); }
  if (cur < to) segs.push([cur, to]);
  for (const [a, b] of segs) {
    const len = b - a, mid = (a + b) / 2;
    if (ax === 'x') { bx(len + th, h, th, mat, mid, y0 + h / 2, fixed, g, [len / 2, h / 2]); if (collide) addCol(a, fixed - th / 2, b, fixed + th / 2); }
    else { bx(th, h, len + th, mat, fixed, y0 + h / 2, mid, g, [len / 2, h / 2]); if (collide) addCol(fixed - th / 2, a, fixed + th / 2, b); }
  }
}
function gableRoof(g, x1, z1, x2, z2, h, rise, roofColor, wallMat, ridge = 'x') {
  const roof = new THREE.Group(); g.add(roof);
  const rm = stdMat(roofColor, { map: TEX.roof, roughness: 0.8 });
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  const span = ridge === 'x' ? (z2 - z1) : (x2 - x1), len = ridge === 'x' ? (x2 - x1) : (z2 - z1);
  const ang = Math.atan2(rise, span / 2), sl = Math.hypot(span / 2, rise) + 0.7;
  for (const s of [-1, 1]) {
    const geo = new THREE.BoxGeometry(ridge === 'x' ? len + 1 : sl, 0.18, ridge === 'x' ? sl : len + 1); scaleUV(geo, (len + 1) / 3, sl / 3);
    const m = mesh(geo, rm, roof, ridge === 'x' ? cx : cx + s * span / 4, h + rise / 2, ridge === 'x' ? cz + s * span / 4 : cz);
    if (ridge === 'x') m.rotation.x = s * ang; else m.rotation.z = -s * ang;
  }
  const sh = new THREE.Shape(); sh.moveTo(-span / 2, 0); sh.lineTo(span / 2, 0); sh.lineTo(0, rise); sh.closePath();
  const tg = new THREE.ShapeGeometry(sh); const tm = wallMat.clone(); tm.side = THREE.DoubleSide;
  for (const e of [0, 1]) {
    const m = mesh(tg, tm, roof, 0, h, 0);
    if (ridge === 'x') { m.rotation.y = Math.PI / 2; m.position.set(e ? x2 : x1, h, cz); } else { m.position.set(cx, h, e ? z2 : z1); }
  }
  return roof;
}
// Öffnungen in der Stallrückwand: Durchgang von der Innenbox in den Außen-Auslauf (Paddockbox)
const PADDOCK_GAPS = (x0, w, n) => Array.from({ length: n }, (_, i) => { const cx = x0 + w * i + w / 2; return [cx - 1.05, cx + 0.35]; });
function makeBuilding(o) {
  const g = new THREE.Group(); World.scene.add(g);
  const h = o.h || 4, th = 0.3; const wm = stdMat(o.wall, { map: TEX.planks, roughness: 0.85 }); const trim = stdMat(o.trim || '#ffffff');
  const d = o.doors || {}; const sk = o.skip || [];
  if (!sk.includes('N')) wallLine(g, wm, 'x', o.z1, o.x1, o.x2, d.N, h, th);
  if (!sk.includes('S')) wallLine(g, wm, 'x', o.z2, o.x1, o.x2, d.S, h, th);
  if (!sk.includes('W')) wallLine(g, wm, 'z', o.x1, o.z1, o.z2, d.W, h, th);
  if (!sk.includes('E')) wallLine(g, wm, 'z', o.x2, o.z1, o.z2, d.E, h, th);
  const dh = o.doorH || 3;
  const lintel = (ax, fixed, a, b) => {
    const len = b - a, mid = (a + b) / 2;
    if (ax === 'x') { bx(len, h - dh, th, wm, mid, dh + (h - dh) / 2, fixed, g); bx(len + 0.3, 0.15, th + 0.1, trim, mid, dh, fixed, g); for (const p of [a, b]) bx(0.15, dh, th + 0.1, trim, p, dh / 2, fixed, g); }
    else { bx(th, h - dh, len, wm, fixed, dh + (h - dh) / 2, mid, g); bx(th + 0.1, 0.15, len + 0.3, trim, fixed, dh, mid, g); for (const p of [a, b]) bx(th + 0.1, dh, 0.15, trim, fixed, dh / 2, p, g); }
  };
  (d.N || []).forEach(q => lintel('x', o.z1, q[0], q[1])); (d.S || []).forEach(q => lintel('x', o.z2, q[0], q[1]));
  (d.W || []).forEach(q => lintel('z', o.x1, q[0], q[1])); (d.E || []).forEach(q => lintel('z', o.x2, q[0], q[1]));
  if (!o.noDoors) for (const [side, ax, fixed] of [['N', 'x', o.z1], ['S', 'x', o.z2], ['W', 'z', o.x1], ['E', 'z', o.x2]]) (o.noGate && o.noGate.includes(side) ? [] : d[side] || []).forEach(q => makeGate({ ax, fixed, a: q[0], b: q[1], kind: q[1] - q[0] > 3.2 ? 'barn' : 'door', h: dh - 0.05, color: o.doorColor || shade(o.wall, -0.25), name: (o.sign || 'Tür') }, g));
  for (const [x, z] of [[o.x1, o.z1], [o.x2, o.z1], [o.x1, o.z2], [o.x2, o.z2]]) bx(0.4, h, 0.4, trim, x, h / 2, z, g);
  bx(o.x2 - o.x1 + 0.4, 0.2, 0.4, trim, (o.x1 + o.x2) / 2, h, o.z2, g); bx(o.x2 - o.x1 + 0.4, 0.2, 0.4, trim, (o.x1 + o.x2) / 2, h, o.z1, g);
  // Fenster mit Blumenkästen
  const glass = stdMat('#a9dcff', { roughness: 0.1, metalness: 0.3 });
  for (const side of (o.win || [])) {
    const along = side === 'N' || side === 'S'; const a0 = along ? o.x1 : o.z1, a1 = along ? o.x2 : o.z2;
    const gaps = d[side] || []; const out = side === 'S' ? o.z2 + 0.18 : side === 'N' ? o.z1 - 0.18 : side === 'E' ? o.x2 + 0.18 : o.x1 - 0.18;
    for (let a = a0 + 2.5; a < a1 - 1.5; a += o.winStep || 4.5) {
      if (gaps.some(q => a > q[0] - 1.2 && a < q[1] + 1.2)) continue;
      const wx = along ? a : out, wz = along ? out : a;
      const fr = bx(along ? 1.3 : 0.1, 1.0, along ? 0.1 : 1.3, trim, wx, 2.3, wz, g);
      bx(along ? 1.1 : 0.12, 0.8, along ? 0.12 : 1.1, glass, wx, 2.3, wz, g);
      const fb = bx(along ? 1.3 : 0.3, 0.25, along ? 0.3 : 1.3, stdMat(o.trim2 || '#ffd23f'), wx + (side === 'E' ? 0.1 : side === 'W' ? -0.1 : 0), 1.7, wz + (side === 'S' ? 0.1 : side === 'N' ? -0.1 : 0), g);
      for (let f = 0; f < 5; f++) { const off = -0.5 + f * 0.25; addFlower(wx + (along ? off : 0) + (side === 'E' ? 0.1 : side === 'W' ? -0.1 : 0), 1.76, wz + (along ? 0 : off) + (side === 'S' ? 0.1 : side === 'N' ? -0.1 : 0), pick(FLOWER_COLS), rand(1.05, 1.25)); }
    }
  }
  if (!o.noFloor) flat(o.x1, o.z1, o.x2, o.z2, stdMat('#ffffff', { map: o.floor || TEX.concrete }), 0.035, 4, true);
  const roof = gableRoof(g, o.x1 - 0.3, o.z1 - 0.3, o.x2 + 0.3, o.z2 + 0.3, h, o.roofH || 2.5, o.roof || '#a8423a', wm, o.ridge || 'x');
  World.roofs.push({ b: { x1: o.x1, z1: o.z1, x2: o.x2, z2: o.z2 }, obj: roof });
  if (o.zone) World.zones[o.zone] = { x1: o.x1, z1: o.z1, x2: o.x2, z2: o.z2 };
  if (o.sign) { const s = makeSign(o.sign, { posts: false, y: 0, w: o.signW || 3.2, h: 0.8, border: o.signColor || '#ff5fa2' }); s.position.set(o.signPos[0], o.signPos[1], o.signPos[2]); s.rotation.y = o.signRot || 0; g.add(s); }
  return g;
}
function fenceRect(x1, z1, x2, z2, o = {}) {
  const g = new THREE.Group(); World.scene.add(g);
  const h = o.h || 1.3, col = o.color || '#ffffff', gaps = o.gaps || {}; const rails = o.rails || 2;
  const pm = stdMat(col, { roughness: 0.7 }); const rm = stdMat(o.rail || col, { roughness: 0.7 });
  const posts = [];
  const side = (ax, fixed, a, b, gp) => {
    const gs = (gp || []).slice().sort((p, q) => p[0] - q[0]); const segs = []; let cur = a;
    for (const q of gs) { if (q[0] > cur) segs.push([cur, q[0]]); cur = q[1]; } if (cur < b) segs.push([cur, b]);
    for (const [s0, s1] of segs) {
      const len = s1 - s0, n = Math.max(1, Math.round(len / 2.5));
      for (let i = 0; i <= n; i++) { const t = s0 + len * i / n; posts.push(ax === 'x' ? [t, fixed] : [fixed, t]); }
      for (let r = 0; r < rails; r++) { const y = h * (0.35 + 0.6 * r / Math.max(1, rails - 1)); if (ax === 'x') bx(len, 0.1, 0.06, rm, (s0 + s1) / 2, y, fixed, g); else bx(0.06, 0.1, len, rm, fixed, y, (s0 + s1) / 2, g); }
      if (o.collide !== false) { if (ax === 'x') addCol(s0, fixed - 0.1, s1, fixed + 0.1); else addCol(fixed - 0.1, s0, fixed + 0.1, s1); }
    }
  };
  side('x', z1, x1, x2, gaps.N); side('x', z2, x1, x2, gaps.S); side('z', x1, z1, z2, gaps.W); side('z', x2, z1, z2, gaps.E);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, h + 0.15, 0.14), pm, posts.length); const m4 = new THREE.Matrix4();
  posts.forEach((p, i) => { m4.makeTranslation(p[0], (h + 0.15) / 2, p[1]); im.setMatrixAt(i, m4); }); im.castShadow = true; im.receiveShadow = true; g.add(im);
  return g;
}
// ---------- Gatter (zum Auf- und Zumachen) und Türen ----------
// o: { ax: 'x' | 'z', fixed, a, b, kind: 'gate' | 'door' | 'barn', color, h, name, side: 1|-1 }
// gate = Gatter mit Knopf (blockiert, wenn zu) · door/barn = Tür, die von alleine aufgeht, wenn jemand davor steht
function makeGate(o, parent) {
  parent = parent || World.scene; const kind = o.kind || 'gate', w = o.b - o.a, h = o.h || (kind === 'gate' ? 1.35 : 2.9);
  const cx = o.ax === 'x' ? (o.a + o.b) / 2 : o.fixed, cz = o.ax === 'x' ? o.fixed : (o.a + o.b) / 2;
  const G = { kind, name: o.name || 'Tür', center: V(cx, cz), open: kind !== 'gate', cur: 0, pivots: [], manual: kind === 'gate' };
  const base = o.ax === 'x' ? 0 : -Math.PI / 2;
  const toWorld = (along) => o.ax === 'x' ? [o.a + along, o.fixed] : [o.fixed, o.a + along];
  const panel = (len, mat) => {
    const g = new THREE.Group();
    if (kind === 'gate') {
      const m = mat; const rails = 4;
      for (let r = 0; r < rails; r++) bx(len, 0.09, 0.06, m, len / 2, 0.25 + r * (h - 0.35) / (rails - 1), 0, g);
      for (const x of [0.06, len - 0.06]) bx(0.1, h, 0.1, m, x, h / 2, 0, g);
      const dg = bx(Math.hypot(len, h - 0.3), 0.08, 0.05, m, len / 2, h / 2, 0, g); dg.rotation.z = Math.atan2(h - 0.3, len);
      mesh(new THREE.TorusGeometry(0.07, 0.015, 6, 12), stdMat('#cfcfcf', { metalness: 0.8, roughness: 0.3 }), g, len - 0.08, h * 0.6, 0.06, false);
    } else {
      const m = mat; bx(len, h, 0.1, m, len / 2, h / 2, 0, g);
      const tr = stdMat('#ffffff', { roughness: 0.6 });
      // Stalltür: Querbalken und Diagonale (Z-Muster), obere Hälfte heller
      for (const y of [0.15, h / 2, h - 0.15]) { bx(len - 0.06, 0.12, 0.04, tr, len / 2, y, 0.07, g); bx(len - 0.06, 0.12, 0.04, tr, len / 2, y, -0.07, g); }
      for (const zz of [0.07, -0.07]) { const d1 = bx(Math.hypot(len - 0.1, h / 2 - 0.2), 0.1, 0.04, tr, len / 2, h * 0.27, zz, g); d1.rotation.z = Math.atan2(h / 2 - 0.2, len - 0.1); const d2 = bx(Math.hypot(len - 0.1, h / 2 - 0.2), 0.1, 0.04, tr, len / 2, h * 0.73, zz, g); d2.rotation.z = -Math.atan2(h / 2 - 0.2, len - 0.1); }
      mesh(new THREE.SphereGeometry(0.06, 8, 6), stdMat('#d8b45a', { metalness: 0.8, roughness: 0.3 }), g, len - 0.15, 1.1, 0.1, false);
      mesh(new THREE.SphereGeometry(0.06, 8, 6), stdMat('#d8b45a', { metalness: 0.8, roughness: 0.3 }), g, len - 0.15, 1.1, -0.1, false);
    }
    return g;
  };
  const mat = stdMat(o.color || (kind === 'gate' ? '#ffffff' : '#8b5a2b'), { map: kind === 'gate' ? null : TEX.planks, roughness: 0.7 });
  if (kind === 'barn') {
    // Schiebetür: zwei Flügel gleiten zur Seite (Laufschiene oben)
    for (const s of [0, 1]) { const p = panel(w / 2, mat); const [x, z] = toWorld(s * w / 2); p.position.set(x, 0, z); p.rotation.y = base; parent.add(p); G.pivots.push({ obj: p, slide: s ? 1 : -1, home: p.position.clone() }); }
    const [rx, rz] = toWorld(w / 2); const rail = bx(o.ax === 'x' ? w * 2 : 0.08, 0.1, o.ax === 'x' ? 0.08 : w * 2, stdMat('#3a3a48', { metalness: 0.6 }), rx, h + 0.1, rz, parent);
    G.dir = o.ax === 'x' ? V(1, 0) : V(0, 1); G.w = w;
  } else {
    const p = panel(w, mat); const [x, z] = toWorld(0); p.position.set(x, 0, z); p.rotation.y = base; parent.add(p); G.pivots.push({ obj: p, base, swing: (o.side || 1) * Math.PI * 0.55 });
  }
  if (kind === 'gate') { const c = o.ax === 'x' ? { x1: o.a, z1: o.fixed - 0.12, x2: o.b, z2: o.fixed + 0.12 } : { x1: o.fixed - 0.12, z1: o.a, x2: o.fixed + 0.12, z2: o.b }; World.colliders.push(c); G.col = c; }
  World.gates.push(G); return G;
}
World.setGate = function (G, open) { if (!G) return; G.open = open; if (G.col) G.col.off = open; };
World.gateByName = n => World.gates.find(g => g.name === n);
World.updateGates = function (dt, probes) {
  World.gates.forEach(G => {
    if (!G.manual) { const near = probes.some(p => p && Math.abs(p.x - G.center.x) < 3.2 && Math.abs(p.z - G.center.z) < 3.2); G.open = near; }
    const tgt = G.open ? 1 : 0; if (Math.abs(G.cur - tgt) < 0.001) return;
    G.cur += clamp(tgt - G.cur, -dt * 2.2, dt * 2.2);
    G.pivots.forEach(pv => {
      if (pv.slide) { pv.obj.position.set(pv.home.x + (G.dir.x * pv.slide * G.w / 2) * G.cur, 0, pv.home.z + (G.dir.z * pv.slide * G.w / 2) * G.cur); }
      else pv.obj.rotation.y = pv.base + pv.swing * G.cur;
    });
  });
};
function addTree(x, z, kind, s = 1) { const y = World.groundY(x, z); World.trees.push({ x, z, kind, s, r: 0.55 * s, y: y > 0 ? y - 0.35 : 0 }); }
function finishTrees() {
  const kinds = { round: [], cone: [], blossom: [], autumn: [] };
  World.trees.forEach(t => { if (t.kind !== 'pond') (kinds[t.kind] || kinds.round).push(t); });
  World.trees.forEach(t => { if (t.kind === 'pond') return; const k = Math.floor(t.x / 10) + ',' + Math.floor(t.z / 10); if (!World.treeGrid.has(k)) World.treeGrid.set(k, []); World.treeGrid.get(k).push(t); });
  const all = World.trees.filter(t => t.kind !== 'pond');
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.32, 3, 7), stdMat('#7a5232'), all.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  all.forEach((t, i) => { p.set(t.x, (t.y || 0) + 1.5 * t.s, t.z); sc.set(t.s, t.s, t.s); m4.compose(p, q, sc); trunk.setMatrixAt(i, m4); });
  trunk.castShadow = true; World.scene.add(trunk);
  const crown = (list, geo, colors, yOff, scaleV) => {
    if (!list.length) return; const im = new THREE.InstancedMesh(geo, stdMat('#ffffff', { roughness: 0.85, flatShading: true }), list.length); const c = new THREE.Color();
    list.forEach((t, i) => { const ry = (t.x * 13.1 + t.z * 7.7) % 6.28; q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry); p.set(t.x, (t.y || 0) + yOff * t.s, t.z); sc.set(t.s * scaleV[0], t.s * scaleV[1], t.s * scaleV[0]); m4.compose(p, q, sc); im.setMatrixAt(i, m4); c.set(colors[Math.floor(Math.abs(t.x * 3 + t.z * 5)) % colors.length]); im.setColorAt(i, c); });
    im.castShadow = true; im.receiveShadow = true; World.scene.add(im);
  };
  crown(kinds.round, new THREE.IcosahedronGeometry(2.3, 1), ['#4fa83d', '#5cb84a', '#3f9634', '#6cc455', '#468f36'], 4.2, [1, 1]);
  crown(kinds.autumn, new THREE.IcosahedronGeometry(2.3, 1), ['#ff8c2a', '#ffb52a', '#e8552a', '#ffd23f'], 4.2, [1, 1]);
  crown(kinds.blossom, new THREE.IcosahedronGeometry(2.1, 1), ['#ffb8d6', '#ff9cc7', '#ffd1e4', '#ffffff'], 4.0, [1, 0.9]);
  crown(kinds.cone, new THREE.ConeGeometry(2.0, 4.5, 8), ['#2f7d43', '#3a8a4c', '#28703a', '#357f45'], 4.6, [1, 1]);
  crown(kinds.cone, new THREE.ConeGeometry(1.5, 3.4, 8), ['#3a8a4c', '#2f7d43', '#43965a'], 6.6, [1, 1]);
}
// Alle Blumen der Welt werden gesammelt und am Ende als zwei InstancedMeshes gezeichnet (schnell auf dem iPad)
const FLW = { items: [] };
const _fq = new THREE.Quaternion(), _fe = new THREE.Euler();
function addFlower(x, y, z, color, s = 1, q) {
  if (!q) { _fe.set(rand(-0.18, 0.18), rand(6.28), rand(-0.18, 0.18)); q = _fq.clone().setFromEuler(_fe); }
  FLW.items.push({ x, y, z, color, s, q });
}
function flushFlowers() {
  const F = FLOWER.geo(), n = FLW.items.length; if (!n) return;
  const head = new THREE.InstancedMesh(F.head, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, side: THREE.DoubleSide }), n);
  const rest = new THREE.InstancedMesh(F.rest, F.restMat, n);
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  FLW.items.forEach((f, i) => { p.set(f.x, f.y, f.z); sc.setScalar(f.s); m4.compose(p, f.q, sc); head.setMatrixAt(i, m4); rest.setMatrixAt(i, m4); c.set(f.color); head.setColorAt(i, c); });
  head.receiveShadow = rest.receiveShadow = true; World.scene.add(head, rest); FLW.items = [];
}
const FLOWER_COLS = ['#ff3d8f', '#ffcf1f', '#ffffff', '#8f4dff', '#ff2a2a', '#3fa8ff', '#ff7a14', '#ff8cc6'];
function scatterFlowers(n, x1, z1, x2, z2) {
  let k = 0; for (let tries = 0; tries < n * 4 && k < n; tries++) {
    const x = rand(x1, x2), z = rand(z1, z2); if (World.avoid.some(r => x > r.x1 - 0.5 && x < r.x2 + 0.5 && z > r.z1 - 0.5 && z < r.z2 + 0.5)) continue;
    addFlower(x, 0, z, pick(FLOWER_COLS), rand(1.0, 1.5)); k++;
  }
}

// ===== Gebirge hinter dem Wald: ein Tal mit Reitweg, das bis zu einer Alm mit Bergsee hinaufführt =====
const MTN = { plateau: { x: 6, z: -284, r: 26 }, lake: { x: 18, z: -294, r: 9 }, CW: 10, top: 24, X1: -270, X2: 190, Z1: -400 };
MTN.path = smoothPts([[-8, -112], [-6, -130], [4, -150], [17, -170], [9, -192], [-13, -208], [-22, -228], [-9, -248], [4, -262]], 6);
MTN.branch = smoothPts([[-10, -277], [-38, -276], [-60, -266], [-82, -272], [-96, -292], [-88, -312], [-68, -322]], 6); // Höhenweg zum Aussichtspunkt
MTN.view = { x: -64, z: -326, r: 9 };
MTN.lines = [MTN.path, MTN.branch];
function smooth01(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
// nächster Punkt auf dem Talweg bzw. dem Rand der Alm; d = Abstand (negativ = mitten auf der Alm)
World.mtnNearest = function (x, z) {
  let best = { d: 1e9, x, z };
  for (const P of MTN.lines) for (let i = 0; i < P.length - 1; i++) {
    const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az; const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    const qx = ax + dx * t, qz = az + dz * t, d = Math.hypot(x - qx, z - qz); if (d < best.d) best = { d, x: qx, z: qz };
  }
  const A = MTN.plateau, da = Math.hypot(x - A.x, z - A.z); if (da - A.r < best.d) best = { d: da - A.r, x: A.x + (x - A.x) / (da || 1) * A.r, z: A.z + (z - A.z) / (da || 1) * A.r };
  const Vw = MTN.view, dv = Math.hypot(x - Vw.x, z - Vw.z); if (dv - Vw.r < best.d) best = { d: dv - Vw.r, x: Vw.x + (x - Vw.x) / (dv || 1) * Vw.r, z: Vw.z + (z - Vw.z) / (dv || 1) * Vw.r };
  return best;
};
World.groundY = function (x, z) {
  if (x > 1000) return Adv.groundY(x, z);
  if (z > -126) return 0;
  const ramp = smooth01((-126 - z) / 45), base = MTN.top * smooth01((-z - 132) / 128);
  const d = World.mtnNearest(x, z).d - MTN.CW; let wall = 0;
  if (d > 0) wall = Math.min(105, d * d * 0.085 + d * 0.9) + (Math.sin(x * 0.05 + z * 0.031) * Math.cos(z * 0.043 - x * 0.02) * 9 + Math.sin(x * 0.13 + z * 0.11) * 2.5) * clamp(d / 12, 0, 1);
  return Math.max(0, ramp * (base + wall));
};
World.inMountains = (x, z) => x < 1000 && z < -126.5;

// Boxenreihe
function makeBoxRow(g, x0, x1, zBack, zFront, n, stable, woodMat) {
  const w = (x1 - x0) / n; const out = []; const bars = []; const plank = woodMat;
  const strawM = stdMat('#ffffff', { map: TEX.straw }); const mistM = stdMat('#6e4d2a', { roughness: 1 }); const lump = new THREE.SphereGeometry(0.22, 8, 6);
  const hayM = stdMat('#c7d67a', { map: TEX.straw }); const saltM = stdMat('#f6c2d0');
  const zc = (zBack + zFront) / 2;
  for (let i = 0; i < n; i++) {
    const a = x0 + w * i, b = a + w, cx = (a + b) / 2;
    if (i > 0) { bx(0.15, 2.3, Math.abs(zFront - zBack), plank, a, 1.15, zc, g); addCol(a - 0.08, Math.min(zBack, zFront), a + 0.08, Math.max(zBack, zFront)); }
    for (const [s0, s1] of [[a, cx - 0.9], [cx + 0.9, b]]) { bx(s1 - s0, 1.3, 0.15, plank, (s0 + s1) / 2, 0.65, zFront, g); addCol(s0, zFront - 0.08, s1, zFront + 0.08); for (let x = s0 + 0.15; x < s1; x += 0.25) bars.push([x, zFront]); }
    bx(1.4, 0.12, 0.15, stdMat('#ffd23f'), cx - 1.5 + (i % 2) * 0.2, 2.3, zFront, g);
    const straw = flat(a + 0.1, Math.min(zBack, zFront) + 0.1, b - 0.1, Math.max(zBack, zFront) - 0.1, strawM, 0.06, 2, false);
    const manure = new THREE.Group(); g.add(manure); const r = seeded(i * 77 + n);
    for (let k = 0; k < 7; k++) { const m = mesh(lump, mistM, manure, a + 0.6 + r() * (w - 1.2), 0.1, Math.min(zBack, zFront) + 0.6 + r() * (Math.abs(zFront - zBack) - 1.4)); m.scale.set(1, 0.55, 1.1); }
    const rackZ = zBack + (zFront > zBack ? 0.3 : -0.3);
    bx(1.3, 0.55, 0.45, plank, cx + 1.1, 1.35, rackZ, g);
    const hay = bx(1.15, 0.35, 0.35, hayM, cx + 1.1, 1.6, rackZ, g);
    bx(0.3, 0.2, 0.15, saltM, cx - 1.4, 1.0, zBack + (zFront > zBack ? 0.12 : -0.12), g);
    bx(0.35, 0.15, 0.3, stdMat('#8fa0b0', { metalness: 0.5 }), a + 0.35, 0.9, zFront - (zFront > zBack ? 0.4 : -0.4), g);
    const dir = zFront > zBack ? 1 : -1;
    const box = { i, cx, cz: zc, x0: a, x1: b, zBack, zFront, door: V(cx, zFront + dir * 1.3), inside: V(cx, zc - dir * 0.2), straw, manure, hay, stable, dir, g }; out.push(box); World.makeBoxDoor(box, g, plank);
  }
  const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 5), stdMat('#3a3a48', { metalness: 0.6 }), bars.length); const m4 = new THREE.Matrix4();
  bars.forEach((p, i) => { m4.makeTranslation(p[0], 1.8, p[1]); im.setMatrixAt(i, m4); }); g.add(im);
  return out;
}
// ---------- Boxentüren: unten Holz, oben Stahlgitter – zum Auf- und Zumachen ----------
let _barTex = null;
function barTexture() {
  if (_barTex) return _barTex; const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#4a4f5c'; x.fillRect(0, 0, 128, 5); x.fillRect(0, 59, 128, 5); x.fillRect(0, 0, 5, 64); x.fillRect(123, 0, 5, 64);
  for (let i = 14; i < 120; i += 11) x.fillRect(i, 0, 3, 64);
  _barTex = new THREE.CanvasTexture(c); return _barTex;
}
World.boxDoors = [];
World.makeBoxDoor = function (box, g, plank) {
  if (!World._doorGeo) {
    World._doorGeo = { wood: new THREE.BoxGeometry(1.76, 1.25, 0.09), bars: new THREE.PlaneGeometry(1.76, 0.95), rail: new THREE.BoxGeometry(1.8, 0.07, 0.11), latch: new THREE.BoxGeometry(0.16, 0.07, 0.18) };
    World._doorMat = { bars: new THREE.MeshStandardMaterial({ map: barTexture(), alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.5, roughness: 0.4 }), rail: stdMat('#4a4f5c', { metalness: 0.6, roughness: 0.35 }) };
  }
  const D = World._doorGeo, M = World._doorMat;
  const piv = new THREE.Group(); piv.position.set(box.cx - 0.9, 0, box.zFront); g.add(piv);
  mesh(D.wood, plank, piv, 0.9, 0.68, 0); mesh(D.bars, M.bars, piv, 0.9, 1.78, 0, false);
  mesh(D.rail, M.rail, piv, 0.9, 2.27, 0, false); mesh(D.rail, M.rail, piv, 0.9, 1.3, 0, false); mesh(D.latch, M.rail, piv, 1.66, 1.12, 0, false);
  const col = { x1: box.cx - 0.9, z1: box.zFront - 0.1, x2: box.cx + 0.9, z2: box.zFront + 0.1 }; World.colliders.push(col);
  const d = { box, piv, open: false, cur: 0, col, center: V(box.cx, box.zFront), swing: -box.dir * 1.65 }; box.gate = d; World.boxDoors.push(d); return d;
};
World.setBoxDoor = function (d, open) { if (!d) return; d.open = open; d.col.off = open; };
World.nearBoxDoor = function (p, r = 3.0) { let best = null, bd = r; World.boxDoors.forEach(d => { const dd = dist2(p.x, p.z, d.center.x, d.center.z); if (dd < bd) { bd = dd; best = d; } }); return best; };
World.updateBoxDoors = function (dt) {
  const hs = Horse.all || [];
  World.boxDoors.forEach(d => {
    if (!d.open) for (const h of hs) { const p = h.group.position, dd = dist2(p.x, p.z, d.center.x, d.center.z); if (dd < 1.3 || (dd < 2.2 && h.speed > 0.1)) { World.setBoxDoor(d, true); break; } }
    const tgt = d.open ? 1 : 0; if (Math.abs(d.cur - tgt) < 0.001) return;
    d.cur += clamp(tgt - d.cur, -dt * 2.4, dt * 2.4); d.piv.rotation.y = d.swing * d.cur;
  });
};
// Halfter & Strick hängen am Haken neben der Box
World.addHalterHook = function (box, color) {
  const hg = new THREE.Group(); hg.position.set(box.cx + 1.4, 1.2, box.zFront + box.dir * 0.12); box.g.add(hg);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 6), stdMat('#d8b45a', { metalness: 0.8, roughness: 0.3 }), hg, 0, 0.12, 0, false).rotation.x = Math.PI / 2;
  const hm = stdMat(color, { roughness: 0.55 });
  const t1 = mesh(new THREE.TorusGeometry(0.17, 0.028, 6, 16), hm, hg, 0, -0.08, 0.04, false); t1.scale.set(0.8, 1.2, 1);
  mesh(new THREE.TorusGeometry(0.1, 0.025, 6, 14), hm, hg, 0, -0.32, 0.05, false);
  const rope = stdMat(color, { roughness: 0.8 }); for (let k = 0; k < 3; k++) { const r = mesh(new THREE.TorusGeometry(0.13 - k * 0.012, 0.018, 5, 14), rope, hg, 0.12, -0.05 - k * 0.02, 0.07, false); r.scale.y = 1.5; }
  box.hook = hg; return hg;
};
World.setPlate = function (box, text, own) {
  if (box.plate) { box.g.remove(box.plate); box.plate.material.map.dispose(); box.plate.material.dispose(); }
  if (!text) { box.plate = null; return; }
  const m = new THREE.MeshBasicMaterial({ map: labelTexture(text, { w: 384, h: 96, font: 52, border: own ? '#ff5fa2' : '#9b5cff', bg: own ? '#fff0f7' : '#fffaf0' }), toneMapped: false });
  const p = mesh(new THREE.PlaneGeometry(1.5, 0.38), m, box.g, box.cx, 2.65, box.zFront + box.dir * 0.1, false);
  if (box.dir < 0) p.rotation.y = Math.PI; box.plate = p;
};

World.build = function (scene) {
  World.scene = scene;
  const grassM = stdMat('#ffffff', { map: TEX.grass, roughness: 0.95 });
  const gravelM = stdMat('#ffffff', { map: TEX.gravel, roughness: 0.95 }), sandM = stdMat('#ffffff', { map: TEX.sand, roughness: 1 }), dirtM = stdMat('#ffffff', { map: TEX.dirt, roughness: 1 });
  const woodM = stdMat('#c08a50', { map: TEX.planks }); const whiteM = stdMat('#ffffff');
  // Boden
  const gGeo = new THREE.PlaneGeometry(1400, 1400); scaleUV(gGeo, 175, 175); const ground = mesh(gGeo, grassM, scene, -150, 0, 0, false); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  // Himmel & Hügel
  const skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new THREE.Color('#5fb4ff') }, bottom: { value: new THREE.Color('#d8f0ff') } }, vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*1.6+0.1,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, h),1.0);}' });
  World.sky = new THREE.Mesh(new THREE.SphereGeometry(480, 24, 16), skyM); World.sky.renderOrder = -1; scene.add(World.sky);
  const hillM = stdMat('#6fbf55', { roughness: 1, flatShading: true });
  for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2, r = rand(360, 420); const h = mesh(new THREE.SphereGeometry(rand(45, 85), 10, 6), hillM, scene, -150 + Math.cos(a) * r * 1.0, -rand(10, 25), Math.sin(a) * r * 0.75, false); h.scale.y = rand(0.35, 0.6); }
  const mountM = stdMat('#9fb2d6', { flatShading: true, fog: false }), snowM = stdMat('#ffffff', { flatShading: true, fog: false });
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.2, r = 560; const hgt = rand(55, 85); const m = mesh(new THREE.ConeGeometry(rand(50, 75), hgt, 7), mountM, scene, -150 + Math.cos(a) * r, hgt / 2 - 15, Math.sin(a) * r, false); mesh(new THREE.ConeGeometry(m.geometry.parameters.radius * 0.32, hgt * 0.32, 7), snowM, m, 0, hgt * 0.34, 0, false); }
  // Wolken
  World.clouds = new THREE.Group(); scene.add(World.clouds); World.cloudMat = stdMat('#ffffff', { roughness: 1, flatShading: true, transparent: true, opacity: 0.95 });
  for (let i = 0; i < 26; i++) { const c = new THREE.Group(); for (let k = 0; k < 5; k++) mesh(new THREE.IcosahedronGeometry(rand(5, 9), 1), World.cloudMat, c, rand(-10, 10), rand(-2, 3), rand(-5, 5), false); c.position.set(rand(-560, 260), rand(65, 100), rand(-320, 320)); c.scale.y = 0.6; World.clouds.add(c); }

  // ---------- Wege ----------
  flat(-24, -40, 24, -12, gravelM, 0.015); flat(-22, -12, 22, 30, gravelM, 0.02); flat(-3, 30, 3, 96, gravelM, 0.02);
  flat(8, 24, 22, 36, stdMat('#ffffff', { map: TEX.concrete }), 0.025); flat(22, 4, 80, 15, gravelM, 0.02); flat(-48, -12, -22, 2, gravelM, 0.018);
  flat(-22, 14, -10, 30, gravelM, 0.021); flat(18, -12, 24, 4, gravelM, 0.022);
  flat(-72, -50, -67, 64, dirtM, 0.02); flat(-67, 46, -58, 50, dirtM, 0.021);
  const trail = [[-8, -38], [-12, -55], [-28, -70], [-40, -90], [-25, -110], [5, -116], [30, -100], [42, -78], [30, -58], [12, -48], [-8, -38]];
  const trailS = smoothPts(trail, 5); World.trailPts = trailS; World.trailPath = makePath(trailS.slice(0, -1), true);
  ribbon(trailS, 4.2, dirtM, 0.025);
  const conn = smoothPts([[-69, -48], [-62, -60], [-50, -78], [-40, -90]], 5); World.connPts = conn; ribbon(conn, 3.6, dirtM, 0.026);
  ribbon(smoothPts([[-21, -32], [-16, -35.5], [-8, -38]], 4), 3.6, dirtM, 0.027);

  // ---------- Pferdestall ----------
  const psG = makeBuilding({ x1: -18, z1: -26, x2: 18, z2: -12, h: 4.2, wall: '#d8434a', roof: '#7b4a3a', roofH: 3, doors: { S: [[-2.5, 2.5]], E: [[-19.5, -16.5]], W: [[-19.5, -16.5]], N: PADDOCK_GAPS(-18, 4.5, 8) }, noGate: ['N'], win: ['S'], zone: 'pferdestall', sign: '🐴 Pferdestall', signPos: [0, 3.6, -11.75] });
  World.boxes = makeBoxRow(psG, -18, 18, -26, -20, 8, 'pferdestall', woodM);
  World.OWN = 4; World.ownBox = World.boxes[4];
  // Sattelkammer
  const skM = stdMat('#f3d9a8', { map: TEX.planks });
  wallLine(psG, skM, 'x', -16, -18, -8, [[-11.2, -9.2]], 2.5, 0.25); wallLine(psG, skM, 'z', -8, -16, -12, [], 2.5, 0.25);
  makeGate({ ax: 'x', fixed: -16, a: -11.2, b: -9.2, kind: 'door', h: 2.25, color: '#9b5cff', name: 'Sattelkammer' }, psG);
  const sk1 = makeSign('🧰 Sattelkammer', { posts: false, y: 0, w: 2.2, h: 0.55, border: '#9b5cff' }); sk1.position.set(-10.2, 2.85, -16.2); sk1.rotation.y = Math.PI; psG.add(sk1);
  World.zones.sattelkammer = { x1: -18, z1: -16, x2: -8, z2: -12 };
  World.rackGroup = new THREE.Group(); psG.add(World.rackGroup);
  const rackPos = [[-16.6, -12.4, 0], [-14.9, -12.4, 0], [-13.2, -12.4, 0], [-11.5, -12.4, 0], [-8.45, -13.3, -Math.PI / 2], [-8.45, -14.9, -Math.PI / 2]];
  World.rackPos = rackPos;
  rackPos.forEach((r, i) => { if (i === 0) return; World.makeRack(r, { saddle: pick(['#7a4a24', '#26252b', '#3a2414']), pad: pick(DATA.tackColors).hex, bridle: '#3a2414' }, null); });
  // Futterkammer
  wallLine(psG, skM, 'x', -16, 8, 18, [[9.2, 11.2]], 2.5, 0.25); wallLine(psG, skM, 'z', 8, -16, -12, [], 2.5, 0.25);
  makeGate({ ax: 'x', fixed: -16, a: 9.2, b: 11.2, kind: 'door', h: 2.25, color: '#ff8c2a', name: 'Futterkammer' }, psG);
  const fk1 = makeSign('🥕 Futterkammer', { posts: false, y: 0, w: 2.2, h: 0.55, border: '#ff8c2a' }); fk1.position.set(10.2, 2.85, -16.2); fk1.rotation.y = Math.PI; psG.add(fk1);
  World.zones.futterkammer = { x1: 8, z1: -16, x2: 18, z2: -12 };
  [['#ffd23f', 'Hafer'], ['#a0643a', 'Pellets'], ['#ff8c2a', 'Kraftfutter']].forEach(([c, n], i) => { const b = makeBarrel(c); b.position.set(10 + i * 1.1, 0, -12.7); psG.add(b); const s = makeSign(n, { posts: false, y: 0, w: 0.9, h: 0.25, border: c }); s.position.set(10 + i * 1.1, 1.05, -13.1); s.rotation.y = Math.PI; psG.add(s); });
  for (let i = 0; i < 3; i++) { const hb = makeHayBale(false); hb.position.set(16.8, 0.23 + i * 0.46, -13.5); hb.rotation.y = Math.PI / 2; psG.add(hb); }
  const crate = (x, col, geo) => { bx(0.8, 0.35, 0.5, woodM, x, 0.18, -15.2, psG); for (let k = 0; k < 8; k++) mesh(geo, stdMat(col), psG, x - 0.3 + (k % 4) * 0.2, 0.4, -15.35 + Math.floor(k / 4) * 0.25, false); };
  crate(15.2, '#e63946', new THREE.SphereGeometry(0.09, 8, 6)); crate(14.2, '#ff8c2a', new THREE.ConeGeometry(0.05, 0.25, 6));
  // Anbinder innen & außen
  const ringM = stdMat('#cccccc', { metalness: 0.8, roughness: 0.3 });
  mesh(new THREE.TorusGeometry(0.08, 0.015, 6, 12), ringM, psG, -14.5, 1.45, -16.2, false);
  World.P.tieIn = V(-14.5, -17.5); World.P.tieInH = 0; World.P.tieInSpot = V(-12.4, -18.2);
  for (const x of [5, 8, 11]) bx(0.18, 1.2, 0.18, woodM, x, 0.6, -8, scene); bx(6.2, 0.14, 0.14, woodM, 8, 1.1, -8, scene); addCol(5, -8.12, 11, -7.88);
  World.P.tieOut = V(8, -6.4); World.P.tieOutH = Math.PI; World.P.tieOutSpot = V(10.2, -5.4);
  const tieSign = makeSign('Anbindeplatz', { w: 1.8, h: 0.45, y: 1.6, border: '#18c6b5' }); tieSign.position.set(12, 0, -8); scene.add(tieSign);

  // ---------- Reitstall (Schulpferde) & Ponystall ----------
  const rsG = makeBuilding({ x1: -46, z1: -26, x2: -24, z2: -12, h: 4, wall: '#4aa3df', roof: '#355f8a', roofH: 2.6, doors: { S: [[-37, -33]], N: PADDOCK_GAPS(-46, 4.4, 5) }, noGate: ['N'], win: ['S'], zone: 'reitstall', sign: '🏇 Reitstall', signPos: [-35, 3.5, -11.75] });
  World.otherBoxes.push(...makeBoxRow(rsG, -46, -24, -26, -20, 5, 'reitstall', woodM));
  const pyG = makeBuilding({ x1: -44, z1: 2, x2: -28, z2: 12, h: 3.5, wall: '#ff8fc1', roof: '#b0407a', roofH: 2.2, doors: { E: [[7.5, 10.5]] }, win: ['S', 'W'], winStep: 3.5, zone: 'ponystall', sign: '🦄 Ponystall', signPos: [-27.75, 3.0, 9], signRot: Math.PI / 2 });
  World.ponyBoxes = makeBoxRow(pyG, -44, -28, 2, 6, 4, 'ponystall', woodM);
  World.ponyBoxes.forEach((b, i) => World.addHalterHook(b, ['#ff5fa2', '#9b5cff', '#18c6b5', '#ff9a2a'][i % 4]));
  // Büro
  const ofG = makeBuilding({ x1: -18, z1: 1, x2: -10, z2: 7, h: 3.4, wall: '#ffd23f', roof: '#d0602a', roofH: 2, doors: { E: [[3, 5]] }, win: ['S', 'N'], winStep: 3, zone: 'office', sign: '📋 Büro', signPos: [-9.75, 3.0, 4], signRot: Math.PI / 2, signW: 2 });
  bx(1.0, 0.8, 2.0, stdMat('#8b5a2b', { map: TEX.planks }), -15, 0.4, 4, ofG); bx(1.1, 0.06, 2.1, stdMat('#ffffff'), -15, 0.82, 4, ofG);
  bx(0.05, 1.2, 1.8, stdMat('#c8955c'), -17.8, 1.8, 4, ofG); for (let i = 0; i < 4; i++) bx(0.06, 0.3, 0.25, stdMat(pick(['#ffffff', '#ffd1e4', '#d1f0ff'])), -17.74, 1.6 + (i % 2) * 0.4, 3.5 + Math.floor(i / 2) * 0.6, ofG);
  bx(0.5, 0.04, 0.35, stdMat('#ffffff'), -14.8, 0.86, 4.2, ofG); addCol(-15.5, 3, -14.5, 5);
  for (let i = 0; i < 3; i++) { const p = mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.3, 8), stdMat('#ff8c2a'), ofG, -11, 0.15, 1.6 + i * 2.2); mesh(new THREE.SphereGeometry(0.25, 8, 6), stdMat('#3cb84a'), p, 0, 0.35, 0); }
  World.P.office = V(-13.2, 4); World.P.officeBoss = V(-16.3, 4);

  // ---------- Reithalle ----------
  const hG = new THREE.Group(); scene.add(hG); const hallWall = stdMat('#e9c48a', { map: TEX.planks });
  wallLine(hG, hallWall, 'x', -22, 22, 62, [], 2.2, 0.3); wallLine(hG, hallWall, 'x', 0, 22, 62, [], 2.2, 0.3);
  wallLine(hG, hallWall, 'z', 62, -22, 0, [], 2.2, 0.3); wallLine(hG, hallWall, 'z', 22, -22, 0, [[-13, -9], [-4, 0]], 2.2, 0.3);
  const glassM = stdMat('#bfe6ff', { transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.2 });
  bx(0.08, 2.2, 4, glassM, 22, 1.1, -2, hG); addCol(21.9, -4, 22.1, 0);
  const postM = stdMat('#ffffff'); const hroof = new THREE.Group(); hG.add(hroof);
  for (let x = 22; x <= 62; x += 5) for (const z of [-22, 0]) bx(0.35, 7, 0.35, postM, x, 3.5, z, hG);
  for (const x of [22, 62]) for (let z = -17; z <= -5; z += 5) bx(0.35, 7, 0.35, postM, x, 3.5, z, hG);
  bx(40.4, 0.4, 0.4, postM, 42, 7, -22, hG); bx(40.4, 0.4, 0.4, postM, 42, 7, 0, hG); bx(0.4, 0.4, 22, postM, 22, 7, -11, hG); bx(0.4, 0.4, 22, postM, 62, 7, -11, hG);
  const hr = gableRoof(hG, 21.6, -22.4, 62.4, 0.4, 7, 3.5, '#3cb84a', hallWall, 'x');
  for (let x = 25; x < 62; x += 7) { const l = makeLamp(); l.scale.set(0.4, 0.4, 0.4); l.position.set(x, 8, -11); hr.add(l); World.lamps.push(l.bulb); }
  World.roofs.push({ b: { x1: 22, z1: -22, x2: 62, z2: 0 }, obj: hr });
  World.zones.halle = { x1: 22, z1: -22, x2: 62, z2: 0 };
  flat(22, -22, 62, 0, sandM, 0.032, 4, true);
  const kick = stdMat('#ffffff', { map: TEX.planks });
  wallLine(hG, kick, 'x', -21, 26, 61, [], 1.3, 0.15); wallLine(hG, kick, 'x', -1, 26, 61, [], 1.3, 0.15);
  wallLine(hG, kick, 'z', 61, -21, -1, [], 1.3, 0.15); wallLine(hG, kick, 'z', 26, -21, -1, [[-12.5, -9.5]], 1.3, 0.15);
  World.zones.halleArena = { x1: 26, z1: -21, x2: 61, z2: -1 };
  makeGate({ ax: 'z', fixed: 22, a: -13, b: -9, kind: 'barn', h: 2.15, color: '#3cb84a', name: 'Hallentür' }, hG);
  makeGate({ ax: 'z', fixed: 26, a: -12.5, b: -9.5, kind: 'gate', h: 1.3, name: 'Hallen-Gatter' }, hG);
  bx(0.06, 2, 8, stdMat('#d6f0ff', { metalness: 0.1, roughness: 0.15, emissive: '#9fd8ff', emissiveIntensity: 0.25 }), 61.7, 2.4, -11, hG);
  [['C', 60.9, -11, -Math.PI / 2], ['E', 43.5, -20.9, 0], ['B', 43.5, -1.1, Math.PI], ['M', 54, -20.9, 0], ['H', 54, -1.1, Math.PI], ['F', 33, -20.9, 0], ['K', 33, -1.1, Math.PI]].forEach(([t, x, z, r]) => { const s = makeSign(t, { posts: false, y: 0, w: 0.5, h: 0.5, font: 70, border: '#9b5cff' }); s.position.set(x, 1.55, z); s.rotation.y = r; hG.add(s); });
  const hs = makeSign('🏠 Reithalle', { posts: false, y: 0, w: 3.4, h: 0.8, border: '#3cb84a' }); hs.position.set(21.75, 3.2, -11); hs.rotation.y = -Math.PI / 2; hG.add(hs);
  World.benches = [];
  const addBench = (x, z, rot, look, name) => { const b = makeBench(pick(['#ff8c2a', '#ff5fa2', '#9b5cff', '#2f7dff'])); b.position.set(x, 0, z); b.rotation.y = rot; scene.add(b); World.benches.push({ pos: V(x, z), rot, look, name }); };
  addBench(24, -5.5, Math.PI / 2, V(43, -11, 1.2), 'Reithalle'); addBench(24, -17, Math.PI / 2, V(43, -11, 1.2), 'Reithalle');
  // Reiterstübchen 1 (an der Halle)
  const st1 = makeBuilding({ x1: 15, z1: -4, x2: 21.7, z2: 2, h: 3.3, wall: '#ff9a3c', roof: '#c2452a', roofH: 1.8, doors: { W: [[-2, 0]], E: [[-3.6, -0.4]] }, win: ['S'], winStep: 3, zone: 'stuebchen1', sign: '☕ Reiterstübchen', signPos: [14.75, 2.9, -1], signRot: -Math.PI / 2, signW: 3, ridge: 'z' });
  bx(0.06, 3.3, 3.2, glassM, 21.7, 1.65, -2, st1); addCol(21.6, -3.6, 21.8, -0.4);
  World.makeBar(st1, 18.3, -3.3, 0); World.P.bar1 = V(18.3, -1.6); World.P.window1 = { cam: V(20.8, -2, 1.8), look: V(43, -11, 1) };
  // ---------- Reitplatz ----------
  flat(24, 18, 64, 42, sandM, 0.03, 4, true);
  fenceRect(24, 18, 64, 42, { h: 1.3, rails: 3, gaps: { N: [[30, 34]] } });
  makeGate({ ax: 'x', fixed: 18, a: 30, b: 34, kind: 'gate', h: 1.3, name: 'Reitplatz-Gatter' });
  World.zones.reitplatz = { x1: 24, z1: 18, x2: 64, z2: 42 };
  const ps = makeSign('🟫 Reitplatz', { w: 2.6, h: 0.6, y: 1.9, border: '#ff8c2a' }); ps.position.set(36, 0, 17.2); scene.add(ps);
  World.jumpGroup = new THREE.Group(); scene.add(World.jumpGroup);
  [['steil', '#ff3b3b', 38, 21, Math.PI / 2, 0.85, 'roten'], ['oxer', '#2f7dff', 50, 21, Math.PI / 2, 0.9, 'blauen'], ['mauer', '#ff8c2a', 50, 39, Math.PI / 2, 0.8, 'orangen'], ['kreuz', '#3cd65a', 38, 39, Math.PI / 2, 0.6, 'grünen'], ['steil', '#9b5cff', 45, 30, Math.PI / 4, 0.8, 'lila'], ['kreuz', '#ffd23f', 33, 30, 0, 0.6, 'gelben']]
    .forEach(([k, c, x, z, r, h, cn]) => { const j = makeJump(k, c, 3.4, h); j.group.position.set(x, 0, z); j.group.rotation.y = r; World.jumpGroup.add(j.group); World.jumps.push({ ...j, x, z, rot: r, colorName: cn, kindName: { steil: 'Steilsprung', oxer: 'Oxer', mauer: 'Mauer', kreuz: 'Kreuz' }[k], knocked: 0 }); });
  World.jumpGroup.visible = false;
  World.hallTrack = makePath(roundedRectPts(28, -19.3, 59.3, -2.7, 4), true);
  World.platzTrack = makePath(roundedRectPts(27, 21, 61, 39, 5), true);
  World.platz2Track = makePath(roundedRectPts(27.5, 57, 60.5, 79, 5), true);
  addBench(44, 16.3, 0, V(44, 30, 1), 'Reitplatz'); addBench(54, 16.3, 0, V(44, 30, 1), 'Reitplatz');
  const st2 = makeBuilding({ x1: 15, z1: 20, x2: 22, z2: 27, h: 3.3, wall: '#ffb3d1', roof: '#9b5cff', roofH: 1.8, doors: { W: [[22.5, 24.5]], E: [[21, 26]] }, win: ['N', 'S'], winStep: 3, zone: 'stuebchen2', sign: '🧃 Reiterstübchen', signPos: [14.75, 2.9, 23.5], signRot: -Math.PI / 2, signW: 3, ridge: 'z' });
  bx(0.06, 3.3, 5, glassM, 22, 1.65, 23.5, st2); addCol(21.9, 21, 22.1, 26);
  World.makeBar(st2, 18.5, 20.7, 0); World.P.bar2 = V(18.5, 22.6); World.P.window2 = { cam: V(21.2, 23.5, 1.9), look: V(44, 30, 1) };
  // ---------- Reitplatz 2 (ohne Hindernisse) ----------
  flat(2, 47, 46, 51, gravelM, 0.021); flat(40, 51, 46, 54.5, gravelM, 0.022);
  flat(24, 54, 64, 82, sandM, 0.03, 4, true);
  fenceRect(24, 54, 64, 82, { h: 1.3, rails: 3, color: '#ffffff', gaps: { N: [[41, 45]] } });
  makeGate({ ax: 'x', fixed: 54, a: 41, b: 45, kind: 'gate', h: 1.3, name: 'Gatter Reitplatz 2' });
  World.zones.reitplatzFrei = { x1: 24, z1: 54, x2: 64, z2: 82 };
  { const s2 = makeSign('🟩 Reitplatz 2 · ohne Hindernisse', { w: 4.2, h: 0.6, y: 1.9, border: '#3cb84a' }); s2.position.set(35, 0, 53.2); scene.add(s2); }
  for (const x of [28, 60]) for (const z of [57.5, 78.5]) { const c = new THREE.Group(); c.position.set(x, 0, z); scene.add(c); mesh(new THREE.ConeGeometry(0.35, 0.8, 10), stdMat('#ff8c2a'), c, 0, 0.4, 0); }
  ['A', 'K', 'E', 'H', 'C', 'M', 'B', 'F'].forEach((l, i) => { const pos = [[44, 81.6], [30, 81.6], [24.4, 68], [30, 54.4], [44, 54.4], [58, 54.4], [63.6, 68], [58, 81.6]][i]; const b = makeSign(l, { w: 0.5, h: 0.5, y: 0.7, border: '#ff5fa2' }); b.position.set(pos[0], 0, pos[1]); b.rotation.y = Math.atan2(44 - pos[0], 68 - pos[1]); scene.add(b); });
  addBench(36, 50.6, 0, V(44, 68, 1), 'Reitplatz 2'); addBench(52, 50.6, 0, V(44, 68, 1), 'Reitplatz 2');
  for (let i = 0; i < 14; i++) addFlower(rand(26, 62), 0, 52.6 + rand(-0.4, 0.4), pick(['#ff3d8f', '#ffcf1f', '#8f4dff', '#ffffff']), 1.3);
  // Wimpelketten
  const flagGeo = new THREE.BufferGeometry(); flagGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.18, 0, 0, 0.18, 0, 0, 0, -0.35, 0], 3)); flagGeo.computeVertexNormals();
  const flagMats = RAINBOW.concat(['#ff5fa2']).map(c => stdMat(c, { side: THREE.DoubleSide }));
  const bunting = (x1, z1, x2, z2, y) => { const n = Math.floor(dist2(x1, z1, x2, z2) / 0.6); for (let i = 0; i < n; i++) { const t = i / n; const f = mesh(flagGeo, flagMats[i % flagMats.length], scene, lerp(x1, x2, t), y - Math.sin(t * Math.PI) * 0.4, lerp(z1, z2, t), false); f.rotation.y = Math.atan2(x2 - x1, z2 - z1) + Math.PI / 2; } };
  bunting(24, 18, 44, 18, 2.6); bunting(44, 18, 64, 18, 2.6); bunting(-22, 12, -2, 12, 4); bunting(2, 12, 22, 12, 4);
  for (const x of [24, 44, 64]) bx(0.12, 2.7, 0.12, whiteM, x, 1.35, 18, scene);
  for (const x of [-22, -2, 2, 22]) bx(0.15, 4.1, 0.15, whiteM, x, 2.05, 12, scene);

  // ---------- Koppeln ----------
  const kM = '#8b5a2b';
  fenceRect(80, -30, 110, 0, { color: kM, rails: 2, h: 1.4, gaps: { W: [[-10, -6]] } }); World.zones.koppel1 = { x1: 80, z1: -30, x2: 110, z2: 0 }; makeGate({ ax: 'z', fixed: 80, a: -10, b: -6, kind: 'gate', h: 1.4, color: kM, name: 'Koppel-Gatter 1' });
  fenceRect(80, 16, 110, 46, { color: kM, rails: 2, h: 1.4, gaps: { W: [[22, 26]] } }); World.zones.koppel2 = { x1: 80, z1: 16, x2: 110, z2: 46 }; makeGate({ ax: 'z', fixed: 80, a: 22, b: 26, kind: 'gate', h: 1.4, color: kM, name: 'Koppel-Gatter 2' });
  World.P.k1Gate = V(77.5, -8); World.P.k1In = V(84, -8); World.P.k2Gate = V(77.5, 24); World.P.k2In = V(84, 24);
  for (const [z, n] of [[-8, 'Koppel 1'], [24, 'Koppel 2']]) { const s = makeSign('🌼 ' + n, { w: 2.2, h: 0.55, y: 1.8, border: '#3cb84a' }); s.position.set(79, 0, z - 3.5); s.rotation.y = -Math.PI / 2; scene.add(s); }
  for (const [x, z] of [[104, -24], [104, 22]]) { const sh = new THREE.Group(); sh.position.set(x, 0, z); scene.add(sh); for (const [a, b] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) bx(0.2, 2.6, 0.2, woodM, a, 1.3, b, sh); const r = bx(4.6, 0.2, 3.6, stdMat('#a8423a'), 0, 2.7, 0, sh); r.rotation.x = 0.1; bx(4, 2.4, 0.1, woodM, 0, 1.2, 1.5, sh); }
  for (const [x, z] of [[86, -26], [86, 42]]) { const t = bx(2, 0.6, 0.8, stdMat('#8fa0b0', { metalness: 0.4 }), x, 0.3, z); bx(1.8, 0.05, 0.6, stdMat('#ffffff', { map: TEX.water }), x, 0.58, z); }
  flat(72, -16, 80, 32, gravelM, 0.02);
  // ---------- Misthaufen & Strohlager ----------
  const mist = mesh(new THREE.SphereGeometry(3, 14, 10), stdMat('#6e4d2a', { roughness: 1 }), scene, 12, 0, -34); mist.scale.set(1, 0.55, 0.8);
  const conc = stdMat('#c9c3ba', { map: TEX.concrete }); bx(8, 1.4, 0.4, conc, 12, 0.7, -37.5); bx(0.4, 1.4, 5, conc, 8, 0.7, -35); bx(0.4, 1.4, 5, conc, 16, 0.7, -35); addCol(8, -37.7, 16, -37.3); addCol(7.8, -37.5, 8.2, -32.5); addCol(15.8, -37.5, 16.2, -32.5); addCol(8.5, -36.5, 15.5, -32.5);
  World.forks = []; for (let i = 0; i < 4; i++) { const f = makePitchfork(); f.position.set(5.6 + i * 0.35, 0, -31.8); f.rotation.x = -0.25; scene.add(f); World.forks.push(f); }
  World.barrows = []; for (let i = 0; i < 2; i++) { const w = makeWheelbarrow(); w.position.set(4.5 + i * 1.3, 0, -30); w.rotation.y = 0.3; scene.add(w); World.barrows.push(w); }
  for (let i = 0; i < 6; i++) { const b = makeHayBale(i < 3); b.position.set(19 + (i % 3) * 1.05, 0.23 + Math.floor(i / 3) * 0.46, -34); scene.add(b); } addCol(18.4, -34.3, 21.6, -33.7);
  const ms = makeSign('Misthaufen & Stroh', { w: 2.6, h: 0.55, y: 1.8, border: '#a0643a' }); ms.position.set(4, 0, -34); ms.rotation.y = Math.PI / 4; scene.add(ms);
  World.P.mist = V(6.5, -31); World.P.mistDump = V(12, -30.5); World.P.straw = V(19.5, -31.5);
  const ts = makeSign('🌲 Treffpunkt Ausritt', { w: 2.8, h: 0.6, y: 1.9, border: '#3cb84a' }); ts.position.set(-13, 0, -36); ts.rotation.y = 0.5; scene.add(ts);
  World.P.treff = V(-8, -36);

  // ---------- Park mit Brunnen & Hofladen ----------
  flat(-58, 44, -22, 48, gravelM, 0.021); flat(-38, 30, -34, 62, gravelM, 0.022); flat(-22, 36, -18, 48, gravelM, 0.02);
  World.zones.park = { x1: -58, z1: 30, x2: -22, z2: 62 };
  const fG = new THREE.Group(); fG.position.set(-36, 0, 46); scene.add(fG);
  const stoneM = stdMat('#e6e0f5', { roughness: 0.6 });
  mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.7, 28), stoneM, fG, 0, 0.35, 0); const wtr = mesh(new THREE.CylinderGeometry(3.1, 3.1, 0.1, 28), stdMat('#ffffff', { map: TEX.water, roughness: 0.1, metalness: 0.2 }), fG, 0, 0.62, 0, false);
  mesh(new THREE.CylinderGeometry(0.35, 0.5, 2.2, 12), stoneM, fG, 0, 1.4, 0); mesh(new THREE.CylinderGeometry(1.2, 0.6, 0.35, 16), stoneM, fG, 0, 2.5, 0);
  const hb = mesh(new THREE.SphereGeometry(0.35, 12, 10), stdMat('#ff9cc7'), fG, 0, 2.95, 0);
  World.zones.fountain = { x1: -39.8, z1: 42.2, x2: -32.2, z2: 49.8 }; World.trees.push({ x: -36, z: 46, r: 3.6, kind: 'pond', s: 1 });
  const drops = []; const dropM = new THREE.SpriteMaterial({ map: TEX.soft, color: '#bfe8ff', transparent: true, opacity: 0.8, depthWrite: false });
  for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(dropM); s.scale.set(0.18, 0.18, 1); s.userData = { a: rand(6.28), t: rand(1) }; fG.add(s); drops.push(s); }
  World.anim.push((dt, t) => { drops.forEach(d => { d.userData.t += dt * 0.7; if (d.userData.t > 1) { d.userData.t = 0; d.userData.a = rand(6.28); } const u = d.userData.t; const r = 0.3 + u * 2.4; d.position.set(Math.cos(d.userData.a) * r, 2.7 + u * 1.2 - u * u * 3.2, Math.sin(d.userData.a) * r); }); wtr.material.map.offset.x = t * 0.02; });
  const bedCols = ['#ff3d8f', '#ffcf1f', '#8f4dff', '#ff2a2a', '#ffffff', '#ff7a14', '#3fa8ff'];
  const flowerBed = (x, z, r) => { mesh(new THREE.CylinderGeometry(r, r, 0.25, 20), stdMat('#7a5232'), scene, x, 0.12, z, false); for (let i = 0; i < r * r * 10; i++) { const a = rand(6.28), d = Math.sqrt(Math.random()) * (r - 0.25); addFlower(x + Math.cos(a) * d, 0.2, z + Math.sin(a) * d, pick(bedCols), rand(1.5, 2.0)); } World.trees.push({ x, z, r, kind: 'pond', s: 1 }); };
  flowerBed(-46, 54, 2.2); flowerBed(-26, 54, 2.2); flowerBed(-50, 31.4, 1.5); flowerBed(-28, 36, 1.8); flowerBed(-52, 58, 1.5);
  for (let i = 0; i < 4; i++) { const ang = i * Math.PI / 2 + Math.PI / 4; addBench(-36 + Math.cos(ang) * 6, 46 + Math.sin(ang) * 6, Math.atan2(-Math.cos(ang), -Math.sin(ang)), V(-36, 46, 1.5), 'Park'); }
  [[-56, 32], [-56, 42], [-50, 60], [-24, 60], [-24, 32], [-30, 58], [-44, 32], [-56, 52]].forEach(([x, z]) => addTree(x, z, 'blossom', rand(0.8, 1.1)));
  World.zones.hofladen = { x1: -54, z1: 34, x2: -46, z2: 42 };
  const hofG = makeBuilding({ x1: -54, z1: 34, x2: -46, z2: 42, h: 3.3, wall: '#7fe0c4', roof: '#e63946', roofH: 2, doors: { E: [[37, 39]] }, win: ['N', 'S'], winStep: 3, sign: '🍎 Hofladen', signPos: [-45.75, 2.9, 38], signRot: Math.PI / 2, signW: 2.6 });
  const awn = mesh(new THREE.BoxGeometry(1.6, 0.06, 4), new THREE.MeshStandardMaterial({ map: stripeTexture('#ff5fa2') }), hofG, -45.2, 2.6, 38); awn.rotation.z = -0.35;
  bx(3, 0.9, 0.7, woodM, -52, 0.45, 38, hofG); for (let k = 0; k < 12; k++) mesh(new THREE.SphereGeometry(0.1, 8, 6), stdMat(pick(['#e63946', '#ffd23f', '#3cb84a'])), hofG, -53.2 + (k % 6) * 0.45, 0.98, 37.8 + Math.floor(k / 6) * 0.3, false);
  for (let k = 0; k < 5; k++) mesh(new THREE.SphereGeometry(0.28, 10, 8), stdMat('#ff8c2a'), scene, -44.5, 0.25, 34.5 + k * 0.6).scale.y = 0.8;
  // Hofladen innen: Theke mit Kasse, Regale, Körbe – und eine Verkäuferin
  bx(3.2, 1.0, 0.7, stdMat('#c08a50', { map: TEX.planks }), -50.5, 0.5, 35.1, hofG); bx(3.4, 0.08, 0.85, stdMat('#ffd23f'), -50.5, 1.04, 35.1, hofG); addCol(-52.1, 34.7, -48.9, 35.5);
  const reg = new THREE.Group(); reg.position.set(-49.6, 1.08, 35.0); hofG.add(reg); bx(0.45, 0.25, 0.35, stdMat('#3a3a48', { metalness: 0.4 }), 0, 0.12, 0, reg); bx(0.35, 0.18, 0.05, stdMat('#9fd8ff', { emissive: '#3fa9ff', emissiveIntensity: 0.4 }), 0, 0.33, -0.1, reg).rotation.x = -0.4;
  for (const z of [36.2, 39.8]) { bx(0.5, 2.0, 2.6, woodM, -53.6, 1.0, z + (z > 38 ? -0.2 : 0.2) * 0, hofG); addCol(-53.9, z - 1.3, -53.35, z + 1.3); for (const y of [0.55, 1.15, 1.75]) { bx(0.55, 0.05, 2.6, stdMat('#ffffff'), -53.55, y - 0.05, z, hofG); for (let k = 0; k < 6; k++) { const it = pick(['jar', 'egg', 'bottle']); const zz = z - 1.05 + k * 0.42; if (it === 'jar') { mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 10), stdMat('#ffb52a', { transparent: true, opacity: 0.85, roughness: 0.1 }), hofG, -53.45, y + 0.1, zz, false); mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 10), stdMat(pick(['#e63946', '#ffffff'])), hofG, -53.45, y + 0.22, zz, false); } else if (it === 'egg') { bx(0.25, 0.07, 0.3, stdMat('#d9c3a0'), -53.45, y + 0.04, zz, hofG); for (let e = 0; e < 4; e++) mesh(new THREE.SphereGeometry(0.035, 8, 6), stdMat('#fff6e6'), hofG, -53.5 + (e % 2) * 0.09, y + 0.1, zz - 0.07 + Math.floor(e / 2) * 0.13, false).scale.y = 1.3; } else { mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.28, 8), stdMat(pick(['#ff5fa2', '#3cb84a', '#ffd23f']), { roughness: 0.2 }), hofG, -53.45, y + 0.14, zz, false); } } } }
  const basket = (x, z, col, geo) => { const b = mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.35, 14), stdMat('#b07a3f', { map: TEX.straw }), hofG, x, 0.18, z); for (let k = 0; k < 9; k++) mesh(geo, stdMat(col), hofG, x + rand(-0.25, 0.25), 0.4, z + rand(-0.25, 0.25), false); addCol(x - 0.4, z - 0.4, x + 0.4, z + 0.4); };
  basket(-49, 41.2, '#e63946', new THREE.SphereGeometry(0.09, 8, 6)); basket(-50.1, 41.2, '#ff8c2a', new THREE.ConeGeometry(0.05, 0.22, 6)); basket(-51.2, 41.2, '#3cb84a', new THREE.SphereGeometry(0.1, 8, 6));
  const vase = mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.5, 12), stdMat('#7fd0ff', { roughness: 0.2 }), hofG, -47.2, 0.25, 41.3); for (let k = 0; k < 9; k++) addFlower(-47.2 + rand(-0.1, 0.1), 0.3 + rand(0, 0.12), 41.3 + rand(-0.1, 0.1), pick(RAINBOW), 1.6);
  const seller = new Person({ adult: true, skin: '#f0c8a0', hair: '#8a4b22', hairStyle: 'dutt', shirt: '#3cb84a', pants: '#3d5a80' }); seller.group.position.set(-50.5, 0, 34.45); scene.add(seller.group); World.seller = seller;
  bx(0.5, 0.6, 0.02, stdMat('#ffffff'), -50.5, 1.05, 34.73, hofG).visible = false;
  const apron = mesh(new THREE.BoxGeometry(0.3, 0.45, 0.02), stdMat('#ffffff'), seller.group, 0, 1.0, 0.1, false);
  World.anim.push((dt) => { if (World.seller && Game && Game.player && dist2(Game.player.pos.x, Game.player.pos.z, -50, 38) < 400) World.seller.update(dt); });
  World.P.shop = V(-50.5, 36.5);
  // Bunte Blumenbeete und Kübel auf dem Hof
  flowerBed(-9, 10, 2.4); flowerBed(9, 16, 2.0); flowerBed(-15, 20, 1.6);
  [[-20, -10], [-20, 28], [-3.5, 30], [3.5, 30], [-24, -6]].forEach(([x, z]) => { const pot = mesh(new THREE.CylinderGeometry(0.55, 0.45, 0.7, 12), stdMat(pick(['#ff5fa2', '#2f9bff', '#ffd23f', '#9b5cff'])), scene, x, 0.35, z); for (let k = 0; k < 9; k++) addFlower(x + rand(-0.3, 0.3), 0.6, z + rand(-0.3, 0.3), pick(bedCols), rand(1.5, 1.9)); addCol(x - 0.5, z - 0.5, x + 0.5, z + 0.5); });
  // ---------- Felder & Feldweg ----------
  [[TEX.wheat, -42, -21], [TEX.rape, -21, 0], [TEX.sunflower, 0, 21], [TEX.corn, 21, 42], [TEX.lavender, 42, 64]].forEach(([t, z1, z2]) => flat(-112, z1, -74, z2, stdMat('#ffffff', { map: t, roughness: 1 }), 0.03, 8));
  const hedgeM = stdMat('#3f8f3a', { roughness: 1, flatShading: true }); for (let z = -44; z < 65; z += 2.2) if (z < 6 || z > 15) mesh(new THREE.IcosahedronGeometry(0.9, 0), hedgeM, scene, -73.6, 0.7, z).scale.y = 0.9;
  World.zones.feldweg = { x1: -72.5, z1: -50, x2: -66.5, z2: 64 };
  const fs = makeSign('🌾 Feldweg', { w: 2, h: 0.5, y: 1.7, border: '#ffd23f' }); fs.position.set(-64, 0, 50); fs.rotation.y = -Math.PI / 2; scene.add(fs);
  // ---------- Einfahrt: großes Holztor mit Dach ----------
  {
    const gG = new THREE.Group(); gG.position.set(0, 0, 42); scene.add(gG);
    const beamM = stdMat('#9a6334', { map: TEX.planks, roughness: 0.8 }), darkM = stdMat('#6b4220', { map: TEX.planks, roughness: 0.85 }), footM = stdMat('#b9b2a6', { roughness: 0.9, flatShading: true });
    for (const sx of [-1, 1]) {
      mesh(new THREE.DodecahedronGeometry(0.75, 0), footM, gG, sx * 5.4, 0.25, 0).scale.y = 0.6; // Steinsockel
      bx(0.6, 5.4, 0.6, beamM, sx * 5.4, 2.7, 0, gG, [0.3, 2]); // dicker Pfosten
      mesh(new THREE.ConeGeometry(0.42, 0.4, 4), darkM, gG, sx * 5.4, 5.6, 0).rotation.y = Math.PI / 4;
      const br = bx(0.22, 1.9, 0.24, darkM, sx * 4.75, 4.15, 0, gG); br.rotation.z = sx * 0.72; // Kopfband
      addCol(sx * 5.4 - 0.45, 41.55, sx * 5.4 + 0.45, 42.45);
      // offene Torflügel, zur Seite geklappt
      const leaf = new THREE.Group(); leaf.position.set(sx * 5.0, 0, 0.35); gG.add(leaf);
      for (const y of [0.4, 1.45]) bx(0.12, 0.16, 4.3, darkM, 0, y, 2.2, leaf);
      for (let k = 0; k < 8; k++) bx(0.07, 1.3 + Math.sin((k + 0.5) / 8 * Math.PI) * 0.35, 0.44, beamM, 0, 0.95 + Math.sin((k + 0.5) / 8 * Math.PI) * 0.17, 0.3 + k * 0.54, leaf);
      const dg = bx(0.1, 0.14, 4.4, darkM, sx * 0.05, 0.92, 2.2, leaf); dg.rotation.x = 0.24;
      addCol(sx * 5.0 - 0.12, 42.3, sx * 5.0 + 0.12, 46.7);
      // Blumen am Fuß der Pfosten
      for (let k = 0; k < 16; k++) addFlower(sx * (5.4 + rand(-1.2, 1.2)), 0, 42 + rand(-1.4, -0.6), pick(['#ff5fa2', '#ffd23f', '#ffffff', '#9b5cff', '#ff8c2a']), rand(1.1, 1.4));
    }
    bx(12.8, 0.55, 0.7, beamM, 0, 5.15, 0, gG, [4, 0.3]); // Querbalken
    bx(11.0, 0.3, 0.45, darkM, 0, 4.3, 0, gG, [4, 0.2]);
    gableRoof(gG, -6.9, -0.85, 6.9, 0.85, 5.42, 1.0, '#a8423a', beamM, 'x');
    for (const sx of [-1, 1]) mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 5), stdMat('#3a3a48', { metalness: 0.6 }), gG, sx * 1.9, 4.0, 0, false);
    const tsign = makeSign('🐴 ' + GAME_TITLE, { posts: false, y: 0, w: 4.4, h: 0.95, font: 70, border: '#6b4220', bg: '#f6e2bb', fg: '#5a3418' }); tsign.position.set(0, 3.35 - 2.0, 0.05); gG.add(tsign);
    const ts2 = tsign.clone(); ts2.rotation.y = Math.PI; ts2.position.z = -0.05; gG.add(ts2);
    bx(4.6, 1.05, 0.06, darkM, 0, 3.35, 0, gG);
    // Laternen am Tor
    for (const sx of [-1, 1]) { const lm = new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: '#ffcc66', emissiveIntensity: 0 }); bx(0.3, 0.4, 0.3, stdMat('#3a3a48', { metalness: 0.5 }), sx * 5.4, 3.4, 0.45, gG); mesh(new THREE.BoxGeometry(0.22, 0.3, 0.22), lm, gG, sx * 5.4, 3.4, 0.46, false); World.lamps.push(lm); }
  }
  World.cars = []; [['#ff5fa2', 11, 30], ['#2f7dff', 15, 30], ['#ffd23f', 19, 30]].forEach(([c, x, z]) => { const car = makeCar(c); car.position.set(x, 0, z); scene.add(car); addCol(x - 0.9, z - 2.1, x + 0.9, z + 2.1); });
  // Laternen
  [[-6, 8], [6, 8], [-6, 24], [6, 24], [-2, 50], [2, 70], [30, 9], [55, 9], [-34, 40], [-38, 52]].forEach(([x, z]) => { const l = makeLamp(); l.position.set(x, 0, z); scene.add(l); World.lamps.push(l.bulb); });
  // ---------- Wald ----------
  for (let i = 0; i < 2600 && World.trees.length < 760; i++) {
    const x = rand(-112, 114), z = rand(-128, -46);
    if (distToPolyline(x, z, trailS) < 4.5 || distToPolyline(x, z, conn) < 4 || (x > -74 && x < -64 && z > -52) || (x > 4 && x < 24 && z > -42)) continue;
    if (dist2(x, z, -8, -88) < 8 || distToPolyline(x, z, MTN.path) < 6) continue;
    if (World.trees.some(t => Math.abs(t.x - x) < 3 && Math.abs(t.z - z) < 3)) continue;
    const r = Math.random(); addTree(x, z, r < 0.55 ? 'cone' : r < 0.93 ? 'round' : 'autumn', rand(0.8, 1.35));
  }
  const pond = mesh(new THREE.CircleGeometry(7, 30), stdMat('#ffffff', { map: TEX.water, roughness: 0.1 }), scene, -8, 0.04, -88, false); pond.rotation.x = -Math.PI / 2; World.trees.push({ x: -8, z: -88, r: 7, kind: 'pond', s: 1 });
  for (let i = 0; i < 14; i++) { const a = rand(6.28); const m = mesh(new THREE.SphereGeometry(0.15, 8, 6, 0, 6.3, 0, 1.6), stdMat('#e63946'), scene, -8 + Math.cos(a) * 9, 0.18, -88 + Math.sin(a) * 9, false); mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 6), whiteM, m, 0, -0.08, 0, false); }
  World.zones.wald = { x1: -112, z1: -128, x2: 114, z2: -44 };
  // Bäume rund um den Hof
  for (let i = 0; i < 160; i++) {
    const x = rand(-112, 114), z = rand(-44, 94);
    if (World.avoid.some(r => x > r.x1 - 3 && x < r.x2 + 3 && z > r.z1 - 3 && z < r.z2 + 3)) continue;
    const zoneHit = Object.values(World.zones).some(r => x > r.x1 - 4 && x < r.x2 + 4 && z > r.z1 - 4 && z < r.z2 + 4); if (zoneHit) continue;
    if (x < -64 && x > -76) continue; if (x < -73) continue; if (Math.abs(x) < 8 && z > 28) continue;
    if (x > 66 && x < 78 && z > -20 && z < 36) continue;
    addTree(x, z, Math.random() < 0.2 ? 'blossom' : Math.random() < 0.3 ? 'cone' : 'round', rand(0.8, 1.2));
  }

  // ================= Felder, Landstraße, Dorf Sonnenbach & Reitstall Sonnenwiese =================
  {
    const cobbleM = stdMat('#ffffff', { map: TEX.concrete, roughness: 0.9 });
    // ================= Wasserfall mit romantischer Wiese =================
    {
      const M = V(-190, -94), WP = { x: -190, z: -109, r: 8.5 }; World.pond2 = WP; World.P.meadow = M;
      World.noTree = (x, z) => dist2(x, z, M.x, M.z) < 34 || distToPolyline(x, z, World.meadowPath) < 5;
      const mp = smoothPts([[-170, 9], [-170, -20], [-172, -44], [-178, -62], [-184, -78], [-187, -84]], 6);
      World.meadowPath = mp; ribbon(mp, 3.4, stdMat('#ffffff', { map: TEX.dirt, roughness: 1, side: THREE.DoubleSide }), 0.05);
      World.zones.wiese = { x1: -222, z1: -126, x2: -158, z2: -66 };
      const ws = makeSign('💖 Wasserfall-Wiese', { w: 3.2, h: 0.6, y: 1.9, border: '#ff5fa2' }); ws.position.set(-166.5, 0, 4); ws.rotation.y = Math.PI / 2 + 0.3; scene.add(ws);
      const ws2 = makeSign('💖 Wasserfall-Wiese', { w: 3.2, h: 0.6, y: 1.9, border: '#ff5fa2' }); ws2.position.set(-183, 0, -80); ws2.rotation.y = 0.3; scene.add(ws2);
      // Wiese: helleres, saftiges Gras
      const mg = mesh(new THREE.CircleGeometry(32, 40), stdMat('#ffffff', { map: TEX.grass, roughness: 0.95, color: '#c8ffb0' }), scene, M.x, 0.012, M.z - 2, false); mg.rotation.x = -Math.PI / 2; mg.receiveShadow = true;
      // Felswand
      const rockM = stdMat('#9a96a8', { roughness: 0.9, flatShading: true }), rockM2 = stdMat('#b7b2c4', { roughness: 0.9, flatShading: true }), mossM = stdMat('#5fae4a', { roughness: 1, flatShading: true });
      const cliff = new THREE.Group(); scene.add(cliff);
      for (let i = 0; i < 26; i++) {
        const x = -214 + i * 1.9 + rand(-0.6, 0.6), hgt = 9 + Math.sin(i * 0.5) * 2 + rand(0, 3) + (Math.abs(x - WP.x) < 4 ? 2 : 0);
        const r = mesh(new THREE.DodecahedronGeometry(rand(2.6, 3.6), 0), i % 3 ? rockM : rockM2, cliff, x, hgt * 0.5 - 1, -123 + rand(-1, 1)); r.scale.set(1, hgt / 6, 0.9); r.rotation.y = rand(6.28);
        if (i % 2) { const m = mesh(new THREE.DodecahedronGeometry(1.4, 0), mossM, cliff, x + rand(-1, 1), hgt - 0.5, -122 + rand(-0.5, 0.5)); m.scale.y = 0.5; }
      }
      for (let i = 0; i < 9; i++) { const a = rand(6.28); addTree(-214 + i * 6 + rand(-1, 1), -125.5, 'cone', rand(1.0, 1.3)); }
      for (let x = -214; x < -164; x += 1.9) World.colliders.push({ x1: x, z1: -126, x2: x + 1.9, z2: -120.5 });
      // Wasserfall (animiertes Wasser)
      const wc = mkCanvas(64, 256), wx = wc.getContext('2d'); wx.fillStyle = '#9fdcff'; wx.fillRect(0, 0, 64, 256);
      for (let i = 0; i < 90; i++) { wx.fillStyle = `rgba(255,255,255,${rand(0.25, 0.8)})`; wx.fillRect(rand(0, 64), rand(0, 256), rand(1, 3), rand(20, 90)); }
      const wt = new THREE.CanvasTexture(wc); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(2, 1.5);
      const fallM = new THREE.MeshStandardMaterial({ map: wt, transparent: true, opacity: 0.88, roughness: 0.1, metalness: 0.1, emissive: '#7fc8ff', emissiveIntensity: 0.25, side: THREE.DoubleSide });
      const fall = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 12, 18, 1, true, -0.9, 1.8), fallM); fall.position.set(WP.x, 6, -122.6); scene.add(fall);
      const lip = mesh(new THREE.BoxGeometry(6.4, 0.5, 2), rockM2, scene, WP.x, 12, -120.2);
      // See mit Steinen
      const pondM = new THREE.MeshStandardMaterial({ map: TEX.water.clone(), color: '#8fd8ff', roughness: 0.05, metalness: 0.25, transparent: true, opacity: 0.92 }); pondM.map.needsUpdate = true; pondM.map.wrapS = pondM.map.wrapT = THREE.RepeatWrapping; pondM.map.repeat.set(3, 3);
      const pond = mesh(new THREE.CircleGeometry(WP.r, 40), pondM, scene, WP.x, 0.06, WP.z, false); pond.rotation.x = -Math.PI / 2;
      const bed = mesh(new THREE.CircleGeometry(WP.r + 0.6, 40), stdMat('#3d6f8a', { roughness: 1 }), scene, WP.x, 0.03, WP.z, false); bed.rotation.x = -Math.PI / 2;
      for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; if (Math.sin(a) > 0.55 && Math.abs(Math.cos(a)) < 0.6) continue; const r = mesh(new THREE.DodecahedronGeometry(rand(0.45, 0.85), 0), i % 2 ? rockM : rockM2, scene, WP.x + Math.cos(a) * (WP.r + 0.4), 0.25, WP.z + Math.sin(a) * (WP.r + 0.4)); r.scale.y = 0.6; }
      // Gischt & Nebel
      const foamM = new THREE.SpriteMaterial({ map: TEX.soft, color: '#ffffff', transparent: true, opacity: 0.75, depthWrite: false });
      const foam = []; for (let i = 0; i < 36; i++) { const s = new THREE.Sprite(foamM); s.userData = { t: rand(1), x: rand(-2.6, 2.6) }; scene.add(s); foam.push(s); }
      // Seerosen
      for (let i = 0; i < 6; i++) { const a = rand(6.28), d = rand(3, 6.5); const lp = mesh(new THREE.CircleGeometry(0.45, 12, 0.3, 5.9), stdMat('#3fa24a', { side: THREE.DoubleSide }), scene, WP.x + Math.cos(a) * d, 0.08, WP.z + Math.sin(a) * d, false); lp.rotation.x = -Math.PI / 2; if (i % 2 === 0) addFlower(WP.x + Math.cos(a) * d, -0.14, WP.z + Math.sin(a) * d, '#ffb3d6', 1.3); }
      // Rosenbogen, Herz-Blumenbeet, Schaukelbank, Lichterkette
      const arch = new THREE.Group(); arch.position.set(M.x + 2, 0, M.z + 9); arch.rotation.y = 0.2; scene.add(arch);
      mesh(new THREE.TorusGeometry(1.6, 0.07, 8, 30, Math.PI), stdMat('#ffffff'), arch, 0, 1.4, 0, true); for (const sx of [1, -1]) bx(0.12, 1.4, 0.12, stdMat('#ffffff'), sx * 1.6, 0.7, 0, arch);
      arch.updateMatrixWorld(true); { const qa = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.2), qz = new THREE.Quaternion(), zAx = new THREE.Vector3(0, 0, 1);
        for (let i = 0; i < 46; i++) { const a = rand(0, Math.PI), sd = rand(-0.12, 0.12); const pt = arch.localToWorld(new THREE.Vector3(Math.cos(a) * 1.5, 1.4 + Math.sin(a) * 1.5, sd)); qz.setFromAxisAngle(zAx, a - Math.PI / 2); addFlower(pt.x, pt.y, pt.z, pick(['#ff3b6b', '#ff7eb6', '#ffd1e4', '#e63946']), rand(0.8, 1.0), qa.clone().multiply(qz)); } }
      const heart = []; for (let t = 0; t < Math.PI * 2; t += 0.12) { const hx = 16 * Math.pow(Math.sin(t), 3), hz = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); heart.push([M.x - 9 + hx * 0.12, M.z + 2 - hz * 0.12]); }
      heart.forEach(([x, z]) => addFlower(x, 0, z, pick(['#ff3b6b', '#e63946', '#ff7eb6']), rand(1.4, 1.7)));
      for (let i = 0; i < 40; i++) addFlower(M.x - 9 + rand(-1.2, 1.2), 0, M.z + 1.6 + rand(-1, 1), pick(['#ffd1e4', '#ffffff']), rand(1.1, 1.3));
      addBench(M.x + 7, M.z - 4, Math.PI + 0.3, V(WP.x, WP.z, 6), 'Wasserfall'); addBench(M.x - 6, M.z - 6, Math.PI - 0.4, V(WP.x, WP.z, 6), 'Wasserfall');
      const lightM = []; const posts = [[M.x - 14, M.z - 8], [M.x - 8, M.z + 6], [M.x + 6, M.z + 8], [M.x + 14, M.z - 6]];
      posts.forEach(([x, z]) => bx(0.12, 3, 0.12, stdMat('#8b5a2b'), x, 1.5, z, scene));
      for (let p = 0; p < posts.length - 1; p++) for (let k = 0; k <= 10; k++) { const u = k / 10; const x = lerp(posts[p][0], posts[p + 1][0], u), z = lerp(posts[p][1], posts[p + 1][1], u), y = 2.9 - Math.sin(u * Math.PI) * 0.6; const m = new THREE.MeshStandardMaterial({ color: RAINBOW[k % 6], emissive: RAINBOW[k % 6], emissiveIntensity: 0.9 }); mesh(new THREE.SphereGeometry(0.08, 6, 5), m, scene, x, y, z, false); lightM.push(m); }
      World.lamps.push(...lightM);
      // Picknick-Platz und Lagerfeuer
      World.P.picnic = V(M.x + 3, M.z - 1); World.P.fire = V(M.x - 12, M.z + 8); World.P.swim = V(WP.x, WP.z + WP.r - 1); World.P.flowers = V(M.x + 10, M.z + 4); World.P.stars = V(M.x - 2, M.z + 4);
      const fire = new THREE.Group(); fire.position.copy(World.P.fire); scene.add(fire);
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; mesh(new THREE.DodecahedronGeometry(0.25, 0), rockM, fire, Math.cos(a) * 0.75, 0.12, Math.sin(a) * 0.75); }
      for (let i = 0; i < 3; i++) { const l = mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.0, 6), stdMat('#7a5232'), fire, 0, 0.2, 0); l.rotation.set(Math.PI / 2 - 0.3, i * 2.1, 0); }
      const flameM = new THREE.SpriteMaterial({ map: TEX.soft, color: '#ffb02e', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      const flames = []; for (let i = 0; i < 8; i++) { const f = new THREE.Sprite(flameM); f.userData.t = rand(1); fire.add(f); flames.push(f); }
      const fireLight = new THREE.PointLight('#ff9a40', 0, 9); fireLight.position.set(0, 1, 0); fire.add(fireLight);
      World.campfire = { group: fire, lit: false, flames, light: fireLight };
      flames.forEach(f => f.visible = false);
      for (let i = 0; i < 4; i++) { const lg = mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.4, 10), stdMat('#9a6a3a'), scene, World.P.fire.x + Math.cos(i * 1.57) * 2.2, 0.22, World.P.fire.z + Math.sin(i * 1.57) * 2.2); lg.rotation.set(0, i * 1.57 + Math.PI / 2, Math.PI / 2); }
      // Schmetterlinge
      const bflies = []; for (let i = 0; i < 10; i++) {
        const b = new THREE.Group(); const c = pick(['#ff7eb6', '#ffd23f', '#9b5cff', '#7fd0ff', '#ffffff']); const wm = stdMat(c, { side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.2 });
        const wl = new THREE.Group(), wr = new THREE.Group(); b.add(wl, wr);
        mesh(new THREE.CircleGeometry(0.12, 8), wm, wl, 0.1, 0, 0, false).rotation.x = -Math.PI / 2; mesh(new THREE.CircleGeometry(0.12, 8), wm, wr, -0.1, 0, 0, false).rotation.x = -Math.PI / 2;
        b.userData = { wl, wr, c: V(M.x + rand(-14, 14), M.z + rand(-8, 10)), r: rand(1.5, 4), s: rand(0.4, 0.9), p: rand(6.28) }; scene.add(b); bflies.push(b);
      }
      World.anim.push((dt, t) => {
        wt.offset.y = -t * 1.3; pondM.map.offset.set(t * 0.02, t * 0.015);
        foam.forEach(s => { s.userData.t += dt * 0.6; if (s.userData.t > 1) { s.userData.t = 0; s.userData.x = rand(-2.6, 2.6); } const u = s.userData.t; s.position.set(WP.x + s.userData.x * (1 + u), 0.4 + u * 2.2, -117.5 + u * 2.5); s.scale.setScalar(0.8 + u * 2.2); s.material.opacity = 0.75 * (1 - u); });
        bflies.forEach(b => { const d = b.userData; d.p += dt * d.s; b.position.set(d.c.x + Math.cos(d.p) * d.r, 1.0 + Math.sin(d.p * 2.3) * 0.4, d.c.z + Math.sin(d.p * 1.3) * d.r); b.rotation.y = -d.p; const f = Math.sin(t * 18 + d.p) * 0.9; d.wl.rotation.z = f; d.wr.rotation.z = -f; });
        const cf = World.campfire; if (cf.lit) { cf.flames.forEach(f => { f.userData.t += dt * 1.6; if (f.userData.t > 1) f.userData.t = 0; const u = f.userData.t; f.position.set(Math.sin(f.userData.t * 9 + f.id) * 0.15, 0.3 + u * 1.1, Math.cos(f.id) * 0.1); f.scale.setScalar(0.9 * (1 - u) + 0.2); }); cf.light.intensity = 1.6 + Math.sin(t * 13) * 0.3 + Math.sin(t * 7.3) * 0.2; }
      });
      // Viele bunte Wiesenblumen
      for (const [a, b, c, d] of [[-218, -100, -162, -68], [-218, -112, -202, -100], [-178, -112, -162, -100]]) scatterFlowers(500, a, b, c, d);
    }
    // Landstraße vom Feldweg nach Westen ins Dorf
    const roadPts = smoothPts([[-67, 10.5], [-110, 10.5], [-150, 8], [-190, 12], [-230, 9.5], [-262, 10.5], [-300, 10.5], [-372, 10.5], [-432, 10.5]].reverse(), 6);
    World.roadPts = roadPts; ribbon(roadPts, 5, stdMat("#ffffff", { map: TEX.gravel, roughness: 0.95, side: THREE.DoubleSide }), 0.045); World.avoid.push({ x1: -436, z1: 7, x2: -66, z2: 14 });
    World.zones.landstrasse = { x1: -436, z1: 4, x2: -66, z2: 17 };
    const sg = makeSign('🏘️ Sonnenbach  ·  🐎 Reitstall Sonnenwiese', { w: 4.6, h: 0.6, y: 1.9, border: '#3cb84a' }); sg.position.set(-76, 0, 15.5); sg.rotation.y = -Math.PI / 2; scene.add(sg);
    const sgb = makeSign('🌈 ' + GAME_TITLE, { w: 3.2, h: 0.6, y: 1.9, border: '#ff5fa2' }); sgb.position.set(-262, 0, 5); sgb.rotation.y = Math.PI / 2; scene.add(sgb);
    // Bunte Felder links und rechts der Straße – man darf drüberlaufen und -reiten
    const ftex = [TEX.wheat, TEX.rape, TEX.sunflower, TEX.corn, TEX.lavender];
    let fi = 0;
    for (let x = -112; x > -250; x -= 37) for (const [z1, z2] of [[-44, 5], [16, 64]]) {
      const x1 = x - 35;
      (World.fieldRects = World.fieldRects || []).push([x1, z1, x, z2, fi % ftex.length]); flat(x1, z1, x, z2, stdMat('#ffffff', { map: ftex[fi++ % ftex.length], roughness: 1 }), 0.03, 8);
    }
    World.zones.felder = { x1: -262, z1: -44, x2: -74, z2: 64 };
    // Strohballen-Rollen, Vogelscheuche, Traktor
    const balM = stdMat('#e8c766', { map: TEX.straw, roughness: 1 });
    [[-130, -20], [-134, -14], [-127, -9], [-200, 40], [-205, 34], [-196, 30]].forEach(([x, z]) => { const b = mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.2, 16), balM, scene, x, 0.75, z); b.rotation.z = Math.PI / 2; b.rotation.y = rand(6.28); World.trees.push({ x, z, r: 0.8, kind: 'pond', s: 1 }); });
    const scare = new THREE.Group(); scare.position.set(-168, 0, 38); scene.add(scare);
    mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), stdMat('#8b5a2b'), scare, 0, 1.2, 0); mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), stdMat('#8b5a2b'), scare, 0, 1.7, 0).rotation.z = Math.PI / 2;
    mesh(new THREE.BoxGeometry(0.7, 0.8, 0.3), stdMat('#ff5fa2'), scare, 0, 1.55, 0); mesh(new THREE.SphereGeometry(0.22, 12, 10), stdMat('#f0d9a0'), scare, 0, 2.2, 0);
    mesh(new THREE.ConeGeometry(0.35, 0.4, 12), stdMat('#ffd23f'), scare, 0, 2.5, 0);
    const tractor = new THREE.Group(); tractor.position.set(-150, 0, -30); tractor.rotation.y = 0.7; scene.add(tractor);
    const tm = stdMat('#e63946', { roughness: 0.4, metalness: 0.2 });
    mesh(new THREE.BoxGeometry(1.4, 1.0, 2.6), tm, tractor, 0, 1.2, 0.2); mesh(new THREE.BoxGeometry(1.3, 1.2, 1.2), stdMat('#9fd8ff', { roughness: 0.1, metalness: 0.4 }), tractor, 0, 2.2, -0.5); mesh(new THREE.BoxGeometry(1.45, 0.1, 1.3), tm, tractor, 0, 2.85, -0.5);
    for (const sx of [1, -1]) { mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.5, 18), stdMat('#222'), tractor, sx * 0.9, 0.85, -0.6).rotation.z = Math.PI / 2; mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 16), stdMat('#222'), tractor, sx * 0.8, 0.5, 1.2).rotation.z = Math.PI / 2; mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.52, 14), stdMat('#ffd23f'), tractor, sx * 0.9, 0.85, -0.6).rotation.z = Math.PI / 2; }
    addCol(-151.5, -31.5, -148.5, -28.5);
    // Allee-Bäume an der Straße
    for (let x = -80; x > -258; x -= 14) { addTree(x, 3.5, 'round', rand(0.9, 1.15)); addTree(x - 7, 17.5, 'round', rand(0.9, 1.15)); }

    // ---------- Dorf Sonnenbach ----------
    World.zones.dorf = { x1: -455, z1: -78, x2: -265, z2: 90 };
    flat(-322, 14, -298, 32, cobbleM, 0.03, 3); // Dorfplatz
    flat(-432, -2, -268, 8, cobbleM, 0.025, 3); // Gehweg Süd
    flat(-432, 13, -268, 15, cobbleM, 0.025, 3);
    const houseCols = ['#ffd6e0', '#fff1b8', '#d7f5d0', '#d6ecff', '#ffe0c2', '#eedcff', '#ffcfcf', '#cff6f0'];
    const roofCols = ['#b8483c', '#8a4b3a', '#5b6b8a', '#a8423a', '#7b4a3a'];
    const house = (x1, z1, x2, z2, side, sign, signColor, i) => {
      const doorSide = side; const mid = side === 'N' || side === 'S' ? (x1 + x2) / 2 : (z1 + z2) / 2;
      const o = { x1, z1, x2, z2, h: 3.8, wall: houseCols[i % houseCols.length], roof: roofCols[i % roofCols.length], roofH: 2.6, win: ['N', 'S', 'E', 'W'], winStep: 3.2, doors: {}, noFloor: true, trim2: pick(['#ff5fa2', '#ffd23f', '#9b5cff', '#2f9bff']) };
      const g = makeBuilding(o); (World.mapHouses = World.mapHouses || []).push([x1, z1, x2, z2, o.wall]); World.avoid.push({ x1, z1, x2, z2 });
      // Haustür (geschlossen) mit Treppenstufe
      const dz = side === 'S' ? z2 + 0.17 : side === 'N' ? z1 - 0.17 : 0, dx = side === 'E' ? x2 + 0.17 : side === 'W' ? x1 - 0.17 : 0;
      const along = side === 'N' || side === 'S';
      const door = bx(along ? 1.1 : 0.08, 2.1, along ? 0.08 : 1.1, stdMat(pick(['#2f7dff', '#3cb84a', '#e63946', '#8b5a2b']), { roughness: 0.5 }), along ? mid - 1.6 : dx, 1.05, along ? dz : mid - 1.6, g);
      bx(along ? 1.5 : 0.6, 0.15, along ? 0.6 : 1.5, stdMat('#cfcfcf'), along ? mid - 1.6 : dx + (side === 'E' ? 0.3 : -0.3), 0.07, along ? dz + (side === 'S' ? 0.3 : -0.3) : mid - 1.6, g);
      // Schornstein
      bx(0.5, 1.6, 0.5, stdMat('#a0524a'), x1 + 1.2, 5.6, (z1 + z2) / 2 + 0.6, g);
      if (sign) { const s = makeSign(sign, { posts: false, y: 0, w: 3.0, h: 0.7, border: signColor }); s.position.set(along ? mid + 0.8 : dx + (side === 'E' ? 0.1 : -0.1), 3.2, along ? dz + (side === 'S' ? 0.1 : -0.1) : mid + 0.8); s.rotation.y = side === 'S' ? 0 : side === 'N' ? Math.PI : side === 'E' ? Math.PI / 2 : -Math.PI / 2; g.add(s); }
      return g;
    };
    // Häuser südlich der Dorfstraße (Tür nach Norden zur Straße) und nördlich (Tür nach Süden)
    // gegenüber vom Reitstall Sonnenwiese steht der Bahnhof (wird in abenteuer.js gebaut)
    const southRow = [[-326, -317], [-303, -294], [-290, -281], [-277, -268]];
    southRow.forEach(([a, b], i) => house(a, -10, b, -3, 'S', i === 0 ? '🥨 Bäckerei' : i === 1 ? '🍦 Eisdiele Tutti' : null, '#ff8c2a', i + 3).position.set(0, 0, 0));
    World.avoid.push({ x1: -462, z1: -20, x2: -334, z2: -2 });
    // In den Häusern: Tür an der Straßenseite → die Straße liegt nördlich (kleines z)
    [[-290, -281, 34, 42], [-278, -269, 34, 42], [-290, -281, 47, 55]].forEach(([a, b, z1, z2], i) => house(a, z1, b, z2, 'W', null, '#9b5cff', i + 3));
    // ----- Das Dorf wächst: mehr Häuser, Rathaus, Lindengasse mit Marktplatz -----
    [[-384, -375], [-397, -388], [-410, -401], [-423, -414]].forEach(([a, b], i) => house(a, -10, b, -3, 'S', i === 0 ? '🛒 Dorfladen' : i === 1 ? '📚 Bücherei' : i === 3 ? '✂️ Friseur' : null, i === 0 ? '#ff8c2a' : '#2f9bff', i + 2));
    [[-385, -376], [-398, -389], [-411, -402], [-424, -415], [-371, -362]].forEach(([a, b], i) => house(a, 18, b, 25, 'N', i === 4 ? '🐾 Tierarzt' : i === 1 ? '🍕 Pizzeria' : i === 3 ? '🧸 Spielzeugladen' : null, '#ff5fa2', i + 5));
    // Rathaus am Ende der Dorfstraße
    makeBuilding({ x1: -450, z1: 0, x2: -436, z2: 21, h: 5.2, wall: '#fff1b8', roof: '#5b6b8a', roofH: 3.4, win: ['N', 'S', 'E', 'W'], winStep: 3.4, doors: {}, noFloor: true, ridge: 'z', trim2: '#ff5fa2', sign: '🏛️ Rathaus', signPos: [-435.75, 2.3, 10.5], signRot: Math.PI / 2, signW: 3.2, signColor: '#5b6b8a' });
    bx(0.08, 2.6, 2.0, stdMat('#8b5a2b', { roughness: 0.5 }), -435.8, 1.3, 10.5, scene); bx(1.2, 0.2, 3.2, stdMat('#cfcfcf'), -435.2, 0.1, 10.5, scene);
    { const fp = new THREE.Group(); fp.position.set(-433, 0, 3); scene.add(fp); mesh(new THREE.CylinderGeometry(0.06, 0.06, 7, 8), stdMat('#ffffff'), fp, 0, 3.5, 0); const fl = mesh(new THREE.PlaneGeometry(1.6, 1.0), stdMat('#ff5fa2', { side: THREE.DoubleSide }), fp, 0.8, 6.4, 0, false); World.anim.push((dt, t) => { fl.rotation.y = Math.sin(t * 2) * 0.25; }); addCol(-433.2, 2.8, -432.8, 3.2); }
    World.mapHouses.push([-450, 0, -436, 21, '#fff1b8']);
    // Lindengasse nach Süden zum Marktplatz
    flat(-313, -50, -307, -2, cobbleM, 0.027, 3);
    [[-22, -14], [-34, -26], [-46, -38]].forEach(([z1, z2], i) => { house(-326, z1, -317, z2, 'E', i === 0 ? '🧁 Café Zuckerguss' : null, '#ff8c2a', i + 9); house(-303, z1, -294, z2, 'W', i === 1 ? '🎨 Bastelladen' : null, '#9b5cff', i + 12); });
    const lg = makeSign('🌳 Lindengasse · 🧺 Markt', { w: 3.4, h: 0.6, y: 1.9, border: '#3cb84a' }); lg.position.set(-314.5, 0, -0.5); lg.rotation.y = Math.PI; scene.add(lg);
    // Marktplatz mit Ständen, Blumenstand und Linde
    flat(-328, -74, -292, -50, cobbleM, 0.03, 3); World.zones.markt = { x1: -328, z1: -74, x2: -292, z2: -50 };
    const stall = (x, z, rot, col, goods) => {
      const st = new THREE.Group(); st.position.set(x, 0, z); st.rotation.y = rot; scene.add(st);
      bx(2.6, 0.9, 1.0, stdMat('#c08a50', { map: TEX.planks }), 0, 0.45, 0, st); bx(2.8, 0.08, 1.15, stdMat('#ffffff'), 0, 0.92, 0, st);
      for (const sx of [-1.3, 1.3]) for (const sz of [-0.5, 0.5]) bx(0.08, 2.3, 0.08, stdMat('#8b5a2b'), sx, 1.15, sz, st);
      const aw = mesh(new THREE.BoxGeometry(3.0, 0.06, 1.6), new THREE.MeshStandardMaterial({ map: stripeTexture(col) }), st, 0, 2.35, 0.15); aw.rotation.x = 0.18;
      goods(st); const c = Math.abs(Math.cos(rot)) > 0.5; addCol(x - (c ? 1.4 : 0.6), z - (c ? 0.6 : 1.4), x + (c ? 1.4 : 0.6), z + (c ? 0.6 : 1.4));
    };
    const fruit = (cols, geo) => st => { for (let k = 0; k < 14; k++) mesh(geo, stdMat(pick(cols)), st, -1.1 + (k % 7) * 0.36, 1.03, -0.25 + Math.floor(k / 7) * 0.4, false); };
    stall(-322, -56, 0, '#e63946', fruit(['#e63946', '#3cb84a', '#ffd23f'], new THREE.SphereGeometry(0.11, 8, 6)));
    stall(-298, -56, 0, '#ff8c2a', fruit(['#ff8c2a', '#ffb52a'], new THREE.SphereGeometry(0.12, 8, 6)));
    stall(-322, -70, Math.PI, '#ff5fa2', st => { for (let k = 0; k < 5; k++) { mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.3, 10), stdMat('#7fa9c8', { metalness: 0.4 }), st, -1.0 + k * 0.5, 1.1, 0, false); } });
    for (let k = 0; k < 5; k++) for (let f = 0; f < 7; f++) addFlower(-322 - (-1.0 + k * 0.5) + rand(-0.08, 0.08), 1.08 + rand(0, 0.08), -70 + rand(-0.08, 0.08), ['#ff3b6b', '#ffd23f', '#ffffff', '#9b5cff', '#ff8c2a'][k], 1.5);
    const bs = makeSign('🌷 Blumenstand', { posts: false, y: 0, w: 2.2, h: 0.5, border: '#ff5fa2' }); bs.position.set(-322, 0.75, -70.9); bs.rotation.y = Math.PI; scene.add(bs);
    stall(-298, -70, Math.PI, '#2f9bff', st => { for (let k = 0; k < 6; k++) { mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 12), stdMat('#ffd27a'), st, -1.1 + k * 0.44, 1.0, 0, false); } bx(0.5, 0.25, 0.35, stdMat('#ffdf7a'), 0.6, 1.08, -0.3, st); });
    addTree(-310, -62, 'round', 1.6); flowerBed(-304, -63, 1.3); flowerBed(-316, -63, 1.3);
    addBench(-310, -55.5, Math.PI, V(-310, -62, 1.5), 'Marktplatz'); addBench(-310, -68.5, 0, V(-310, -62, 1.5), 'Marktplatz');
    [[-313.5, -20], [-306.5, -40], [-327, -62], [-293, -62]].forEach(([x, z]) => { const l = makeLamp(); l.position.set(x, 0, z); scene.add(l); World.lamps.push(l.bulb); addCol(x - 0.1, z - 0.1, x + 0.1, z + 0.1); });
    [[-405, 12], [-385, 12], [-425, 12], [-405, -1], [-425, -1]].forEach(([x, z]) => { const l = makeLamp(); l.position.set(x, 0, z); scene.add(l); World.lamps.push(l.bulb); });
    World.villageSpots2 = [V(-310, 4), V(-310, -10), V(-310, -25), V(-310, -40), V(-310, -50), V(-304, -60), V(-316, -60), V(-310, -66), V(-300, -64), V(-320, -64)];
    World.villageSpots3 = [V(-372, 10), V(-390, 10.5), V(-410, 11), V(-428, 10), V(-400, 1), V(-380, 1), V(-420, 1)];
    // Kirche mit Turm
    const ch = makeBuilding({ x1: -352, z1: -36, x2: -336, z2: -20, h: 6, wall: '#fff4e0', roof: '#8a4b3a', roofH: 4, win: ['E', 'W'], winStep: 4, doors: {}, noFloor: true, ridge: 'z' });
    const tower = new THREE.Group(); tower.position.set(-344, 0, -16.5); scene.add(tower);
    bx(4.4, 13, 4.4, stdMat('#fff4e0', { map: TEX.planks }), 0, 6.5, 0, tower); addCol(-346.2, -18.7, -341.8, -14.3);
    mesh(new THREE.ConeGeometry(3.3, 7, 4), stdMat('#2f7d5a', { roughness: 0.5, metalness: 0.3 }), tower, 0, 16.5, 0, true).rotation.y = Math.PI / 4;
    const clockT = labelTexture('🕑', { w: 128, h: 128, font: 80, bg: '#ffffff', border: '#d8b45a' });
    for (let k = 0; k < 4; k++) { const cl = mesh(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({ map: clockT }), tower, Math.sin(k * Math.PI / 2) * 2.22, 10.5, Math.cos(k * Math.PI / 2) * 2.22, false); cl.rotation.y = k * Math.PI / 2; }
    mesh(new THREE.BoxGeometry(0.15, 1.6, 0.15), stdMat('#d8b45a', { metalness: 0.8 }), tower, 0, 20.6, 0, false); mesh(new THREE.BoxGeometry(0.9, 0.15, 0.15), stdMat('#d8b45a', { metalness: 0.8 }), tower, 0, 20.8, 0, false);
    bx(1.6, 2.6, 0.1, stdMat('#8b5a2b'), -344, 1.3, -14.25, scene);
    // Dorfplatz: Maibaum mit bunten Bändern, Brunnen, Bänke, Blumen
    const may = new THREE.Group(); may.position.set(-310, 0, 23); scene.add(may);
    mesh(new THREE.CylinderGeometry(0.15, 0.2, 12, 10), stdMat('#ffffff', { map: stripeTexture('#2f7dff') }), may, 0, 6, 0);
    const wreath = mesh(new THREE.TorusGeometry(1.2, 0.18, 8, 24), stdMat('#3f9a4c', { roughness: 1 }), may, 0, 10.5, 0); wreath.rotation.x = Math.PI / 2;
    RAINBOW.forEach((c, k) => { const a = k / 6 * Math.PI * 2; const rib = mesh(new THREE.CylinderGeometry(0.03, 0.03, 7.5, 4), stdMat(c), may, Math.cos(a) * 1.6, 6.8, Math.sin(a) * 1.6, false); rib.rotation.z = Math.cos(a) * 0.2; rib.rotation.x = -Math.sin(a) * 0.2; });
    mesh(new THREE.ConeGeometry(0.6, 1.4, 8), stdMat('#3f9a4c'), may, 0, 12.6, 0);
    World.trees.push({ x: -310, z: 23, r: 0.6, kind: 'pond', s: 1 });
    const well = new THREE.Group(); well.position.set(-317, 0, 29); scene.add(well);
    mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.8, 18), stdMat('#c9c2b5', { map: TEX.concrete }), well, 0, 0.4, 0); const wt = mesh(new THREE.CircleGeometry(1.15, 18), stdMat('#ffffff', { map: TEX.water, roughness: 0.1 }), well, 0, 0.75, 0, false); wt.rotation.x = -Math.PI / 2;
    for (const sx of [1, -1]) mesh(new THREE.BoxGeometry(0.15, 2.2, 0.15), stdMat('#8b5a2b'), well, sx * 1.1, 1.5, 0);
    gableRoof(well, -1.5, -0.9, 1.5, 0.9, 2.6, 0.9, '#b8483c', stdMat('#8b5a2b'), 'x');
    World.trees.push({ x: -317, z: 29, r: 1.5, kind: 'pond', s: 1 });
    addBench(-304, 17.5, Math.PI, V(-310, 23, 2), 'Dorfplatz'); addBench(-316, 17.5, Math.PI, V(-310, 23, 2), 'Dorfplatz');
    flowerBed(-300, 29, 1.4); flowerBed(-321, 16.5, 1.1);
    // Eisdiele: Tische mit Sonnenschirmen
    [[-300.5, 0.5], [-297, 0.5]].forEach(([x, z]) => { mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 14), stdMat('#ffffff'), scene, x, 0.75, z); mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 6), stdMat('#888'), scene, x, 0.37, z); mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), stdMat('#888'), scene, x, 1.2, z, false); mesh(new THREE.ConeGeometry(1.3, 0.6, 12, 1, true), stdMat(pick(['#ff5fa2', '#ffd23f', '#3cd65a']), { side: THREE.DoubleSide }), scene, x, 2.4, z, false); addCol(x - 0.45, z - 0.45, x + 0.45, z + 0.45); });
    World.P.eis = V(-298.5, -1.2); World.P.baecker = V(-321.5, -1.2); World.P.laden = V(-379.5, -1.2);
    // Laternen im Dorf
    [[-366, 12], [-345, 12], [-325, 12], [-292, 12], [-272, 12], [-310, 32]].forEach(([x, z]) => { const l = makeLamp(); l.position.set(x, 0, z); scene.add(l); World.lamps.push(l.bulb); });
    World.villageSpots = [V(-305, 20), V(-315, 15), V(-298, 26), V(-330, 11), V(-350, 10), V(-285, 11), V(-300, 1.5), V(-322, 2), V(-352, 2), V(-292, 30)];

    // ---------- Reitstall Sonnenwiese ----------
    const sw = makeBuilding({ x1: -364, z1: 34, x2: -330, z2: 46, h: 4.2, wall: '#3cb84a', roof: '#7b4a3a', roofH: 3, doors: { N: [[-349.5, -344.5]], E: [[38, 41]] }, win: ['S', 'N'], zone: 'sonnenwiese', sign: '🐎 Reitstall Sonnenwiese', signPos: [-347, 3.6, 33.75], signRot: Math.PI, signColor: '#3cb84a', signW: 4.2 });
    World.swBoxes = makeBoxRow(sw, -364, -330, 46, 40.5, 6, 'sonnenwiese', woodM);
    World.zones.sonnenwiese = { x1: -364, z1: 34, x2: -330, z2: 46 };
    // Reitplatz
    flat(-326, 34, -294, 58, sandM, 0.03, 4, true);
    fenceRect(-326, 34, -294, 58, { h: 1.3, rails: 3, color: '#ffffff', gaps: { W: [[36, 40]] } });
    makeGate({ ax: 'z', fixed: -326, a: 36, b: 40, kind: 'gate', h: 1.3, name: 'Reitplatz-Gatter Sonnenwiese' });
    World.zones.reitplatz2 = { x1: -326, z1: 34, x2: -294, z2: 58 };
    World.swTrack = makePath(roundedRectPts(-323, 37, -297, 55, 4), true);
    // kleine Sprünge
    [['kreuz', '#ff5fa2', -310, 38.5, Math.PI / 2], ['steil', '#2f9bff', -310, 53.5, Math.PI / 2]].forEach(([k, c, x, z, r]) => { const j = makeJump(k, c, 3.0, 0.6); j.group.position.set(x, 0, z); j.group.rotation.y = r; scene.add(j.group); });
    addBench(-292.2, 46, -Math.PI / 2, V(-310, 46, 1), 'Reitplatz Sonnenwiese');
    // Koppel mit Pferden
    fenceRect(-372, 52, -332, 84, { color: '#f0e0c0', rails: 2, h: 1.4, gaps: { N: [[-345, -341]] } });
    makeGate({ ax: 'x', fixed: 52, a: -345, b: -341, kind: 'gate', h: 1.4, color: '#f0e0c0', name: 'Koppel-Gatter Sonnenwiese' });
    World.zones.koppel3 = { x1: -372, z1: 52, x2: -332, z2: 84 };
    // Heu, Schubkarre, Sattelplatz vor dem Stall
    const hb = makeHayBale(false); hb.position.set(-328, 0.25, 31); scene.add(hb); addCol(-328.5, 30.7, -327.5, 31.3);
    const wb = makeWheelbarrow(); wb.position.set(-333, 0, 31); wb.rotation.y = 1; scene.add(wb);
    // Bäume rund ums Dorf
    for (let i = 0; i < 260; i++) {
      const x = rand(-455, -265), z = rand(-120, 92);
      if (x > -453 && z > -42 && z < 88) continue; // Dorfinneres frei lassen
      if (x > -334 && x < -286 && z > -80) continue; // Lindengasse & Markt
      if (Math.abs(z - 10.5) < 9) continue;
      if (World.trees.some(t => Math.abs(t.x - x) < 3 && Math.abs(t.z - z) < 3)) continue;
      addTree(x, z, pick(['round', 'round', 'cone', 'blossom', 'autumn']), rand(0.85, 1.3));
    }
    for (let i = 0; i < 70; i++) { const x = rand(-378, -265), z = rand(60, 92); if (World.inZone('koppel3', x, z, 3) || x > -330 && z < 62) continue; addTree(x, z, pick(['round', 'blossom']), rand(0.8, 1.2)); }
    // Wald westlich (zwischen Feldern und Waldrand)
    for (let i = 0; i < 1600 && World.trees.length < 1400; i++) {
      const x = rand(-265, -112), z = rand(-126, -50);
      if (World.noTree(x, z)) continue;
      if (World.trees.some(t => Math.abs(t.x - x) < 3.2 && Math.abs(t.z - z) < 3.2)) continue;
      const r = Math.random(); addTree(x, z, r < 0.55 ? 'cone' : r < 0.93 ? 'round' : 'autumn', rand(0.8, 1.35));
    }
    for (let i = 0; i < 120; i++) { const x = rand(-262, -74), z = rand(70, 92); if (World.trees.some(t => Math.abs(t.x - x) < 3 && Math.abs(t.z - z) < 3)) continue; addTree(x, z, pick(['round', 'cone', 'blossom']), rand(0.9, 1.3)); }
    scatterFlowers(1100, -455, -44, -262, 92);
    World.zones.wald.x1 = -265;
  }
  // ================= Gebirge hinter dem Wald =================
  {
    const { X1, X2, Z1 } = MTN, Z2 = -126, step = 3;
    const nx = Math.round((X2 - X1) / step), nz = Math.round((Z2 - Z1) / step);
    const geo = new THREE.PlaneGeometry(X2 - X1, Z2 - Z1, nx, nz); geo.rotateX(-Math.PI / 2); geo.translate((X1 + X2) / 2, 0, (Z1 + Z2) / 2);
    const pos = geo.attributes.position, cols = [], c = new THREE.Color(), cG = new THREE.Color('#79c65a'), cG2 = new THREE.Color('#5fae4a'), cF = new THREE.Color('#4f8f45'), cR = new THREE.Color('#9a96a8'), cR2 = new THREE.Color('#827d92'), cS = new THREE.Color('#ffffff');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const fade = smooth01((x - X1) / 45) * smooth01((X2 - x) / 45) * smooth01((z - Z1) / 45);
      const y = World.groundY(x, z); const base = MTN.top * smooth01((-z - 132) / 128) * smooth01((-126 - z) / 45); const wall = (y - base) * fade + base * Math.max(fade, 0.6);
      pos.setY(i, z > -126.5 ? 0.012 : wall + 0.012);
      const rel = wall - base, nse = Math.sin(x * 0.7 + z * 0.3) * 0.5 + 0.5;
      if (rel < 3) c.copy(cG).lerp(cG2, nse * 0.6);
      else if (rel < 16) c.copy(cF).lerp(cG2, nse * 0.5).lerp(cR, smooth01((rel - 8) / 8));
      else c.copy(cR).lerp(cR2, nse);
      if (wall > 58) c.lerp(cS, smooth01((wall - 58 + nse * 6) / 10));
      cols.push(c.r, c.g, c.b);
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
    const terr = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 })); terr.receiveShadow = true; scene.add(terr);
    World.zones.gebirge = { x1: X1, z1: Z1, x2: X2, z2: -126.5 };
    // Reitweg durchs Tal (folgt dem Gelände)
    const mp = MTN.path.concat(smoothPts([[4, -262], [2, -274], [-4, -284]], 4).slice(1));
    const roadM = stdMat('#ffffff', { map: TEX.dirt, roughness: 1, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
    const hillRoad = (pts) => { const P = [], U = [], I = []; let L = 0; const W2 = 2.1;
      for (let i = 0; i < pts.length; i++) { const p0 = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)]; const dx = q[0] - o[0], dz = q[1] - o[1], l = Math.hypot(dx, dz) || 1; const ex = -dz / l * W2, ez = dx / l * W2; if (i) L += dist2(p0[0], p0[1], pts[i - 1][0], pts[i - 1][1]);
        for (const sg of [1, -1]) { const x = p0[0] + ex * sg, z = p0[1] + ez * sg; P.push(x, World.groundY(x, z) + 0.06, z); } U.push(0, L / 4, 1, L / 4); if (i < pts.length - 1) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
      const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g2.setIndex(I); g2.computeVertexNormals();
      const rm = new THREE.Mesh(g2, roadM); rm.receiveShadow = true; scene.add(rm); };
    hillRoad(mp); hillRoad(MTN.branch);
    World.mtnRoad = mp; World.mtnRoad2 = MTN.branch;
    const rockM = stdMat('#a19cae', { roughness: 0.9, flatShading: true }), rockM2 = stdMat('#8c879a', { roughness: 0.9, flatShading: true });
    // Felsbrocken am Wegrand und Nadelbäume an den Hängen
    for (let i = 0; i < 900; i++) {
      const x = rand(X1 + 30, X2 - 30), z = rand(-380, -128); const n = World.mtnNearest(x, z), d = n.d - MTN.CW;
      if (d > 0.3 && d < 4 && Math.random() < 0.22 && z < -134) { const r = rand(0.7, 1.6); const b = mesh(new THREE.DodecahedronGeometry(r, 0), Math.random() < 0.5 ? rockM : rockM2, scene, x, World.groundY(x, z) + r * 0.3, z); b.rotation.set(rand(3), rand(3), 0); b.scale.y = 0.7; World.trees.push({ x, z, r: r * 0.8, kind: 'pond', s: 1 }); continue; }
      if (d < 2.5 || d > 40) continue; const y = World.groundY(x, z); if (y > 62 || (d < 6 && Math.random() < 0.5)) continue;
      if (World.trees.some(t => Math.abs(t.x - x) < 3.5 && Math.abs(t.z - z) < 3.5)) continue;
      addTree(x, z, Math.random() < 0.85 ? 'cone' : 'round', rand(0.9, 1.4));
    }
    // Alpenblumen auf den Wiesen im Tal
    for (let k = 0, tries = 0; k < 1700 && tries < 20000; tries++) {
      const x = rand(-110, 60), z = rand(-338, -128); const n = World.mtnNearest(x, z); if (n.d > MTN.CW - 0.5 || distToPolyline(x, z, mp) < 2.6 || distToPolyline(x, z, MTN.branch) < 2.6 || dist2(x, z, MTN.lake.x, MTN.lake.z) < MTN.lake.r + 1) continue;
      addFlower(x, World.groundY(x, z), z, pick(['#9b5cff', '#ffffff', '#ffffff', '#ffd23f', '#2f9bff', '#ff5fa2', '#ff3b6b']), rand(0.8, 1.15)); k++;
    }
    // Alm: Bergsee, Almhütte, Zaun, Gipfelkreuz
    const A = MTN.plateau, L = MTN.lake, Y = MTN.top;
    World.P.alm = V(A.x - 2, A.z + 10);
    const lk = mesh(new THREE.CircleGeometry(L.r, 36), new THREE.MeshStandardMaterial({ map: TEX.water, color: '#7fd0ff', roughness: 0.05, metalness: 0.25 }), scene, L.x, Y + 0.08, L.z, false); lk.rotation.x = -Math.PI / 2;
    const lb = mesh(new THREE.CircleGeometry(L.r + 0.8, 36), stdMat('#3d6f8a', { roughness: 1 }), scene, L.x, Y + 0.05, L.z, false); lb.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.28; const r = mesh(new THREE.DodecahedronGeometry(rand(0.4, 0.8), 0), i % 2 ? rockM : rockM2, scene, L.x + Math.cos(a) * (L.r + 0.5), Y + 0.2, L.z + Math.sin(a) * (L.r + 0.5)); r.scale.y = 0.55; }
    World.trees.push({ x: L.x, z: L.z, r: L.r, kind: 'pond', s: 1 });
    World.anim.push((dt, t) => { lk.material.map.offset.set(t * 0.01, t * 0.012); });
    const hut = new THREE.Group(); hut.position.set(-12, Y, -288); scene.add(hut);
    const logM = stdMat('#9a6334', { map: TEX.planks, roughness: 0.85 }), hw = 4, hd = 3, hh = 3;
    bx(hw * 2, 0.5, hd * 2, stdMat('#a7a2b0', { roughness: 1, flatShading: true }), 0, 0.25, 0, hut);
    bx(hw * 2, hh, hd * 2, logM, 0, 0.5 + hh / 2, 0, hut, [hw, hh]);
    gableRoof(hut, -hw - 0.4, -hd - 0.4, hw + 0.4, hd + 0.4, hh + 0.5, 2.0, '#7b4a3a', logM, 'x');
    bx(1.2, 2.2, 0.08, stdMat('#6b4220', { map: TEX.planks }), 1.5, 1.6, hd + 0.04, hut);
    for (const wx of [-2.2, 3.1]) { bx(1.1, 0.9, 0.08, stdMat('#ffffff'), wx, 2.1, hd + 0.05, hut); bx(0.9, 0.7, 0.1, stdMat('#a9dcff', { roughness: 0.1, metalness: 0.3 }), wx, 2.1, hd + 0.06, hut); bx(1.3, 0.22, 0.28, stdMat('#e63946'), wx, 1.55, hd + 0.18, hut);
      for (let f = 0; f < 5; f++) addFlower(-12 + wx - 0.5 + f * 0.25, Y + 1.6, -288 + hd + 0.2, pick(['#ff3b3b', '#ff5fa2', '#ffffff']), 0.9); }
    bx(0.5, 1.6, 0.5, stdMat('#a0524a'), -2.5, hh + 2.2, -0.8, hut);
    const hsign = makeSign('🏔️ Almhütte', { posts: false, y: 0, w: 2.4, h: 0.6, border: '#6b4220', bg: '#f6e2bb', fg: '#5a3418' }); hsign.position.set(1.5, 1.15, hd + 0.08); hut.add(hsign);
    // Bank vor der Hütte, Holzstapel
    bx(2.2, 0.1, 0.45, logM, -3, 0.95, hd + 1.0, hut); for (const sx of [-1, 1]) bx(0.1, 0.45, 0.4, logM, -3 + sx * 0.9, 0.72, hd + 1.0, hut);
    for (let k = 0; k < 9; k++) { const lg = mesh(new THREE.CylinderGeometry(0.17, 0.17, 1.2, 8), stdMat('#b07a3f'), hut, hw + 0.5, 0.67 + Math.floor(k / 3) * 0.32, -1 + (k % 3) * 0.36 + (Math.floor(k / 3) % 2) * 0.18); lg.rotation.x = Math.PI / 2; }
    addCol(-12 - hw - 0.2, -288 - hd - 0.2, -12 + hw + 1.1, -288 + hd + 0.3);
    // Holzzaun um die Alm-Weide
    { const fm = stdMat('#8b5a2b', { roughness: 0.9 }); const R = A.r + 6; for (let a = 0.35; a < 6.28 - 0.35; a += 0.12) { const x = A.x + Math.sin(a) * R, z = A.z - Math.cos(a) * R; if ((a > 2.55 && a < 3.7) || (a > 4.2 && a < 4.98)) continue; const y = World.groundY(x, z); bx(0.14, 1.2, 0.14, fm, x, y + 0.6, z, scene); const a2 = a + 0.12, x2 = A.x + Math.sin(a2) * R, z2 = A.z - Math.cos(a2) * R; if (a2 < 6.28 - 0.35 && !(a2 > 2.55 && a2 < 3.7) && !(a2 > 4.2 && a2 < 4.98)) for (const hy of [0.5, 1.0]) { const rl = bx(0.06, 0.1, Math.hypot(x2 - x, z2 - z), fm, (x + x2) / 2, (y + World.groundY(x2, z2)) / 2 + hy, (z + z2) / 2, scene); rl.rotation.y = Math.atan2(x2 - x, z2 - z); }
        if (a2 < 6.28 - 0.35 && !(a2 > 2.55 && a2 < 3.7) && !(a2 > 4.2 && a2 < 4.98)) for (let u = 0; u <= 1; u += 0.2) { const cx = lerp(x, x2, u), cz = lerp(z, z2, u); World.colliders.push({ x1: cx - 0.25, z1: cz - 0.25, x2: cx + 0.25, z2: cz + 0.25 }); } } }
    // Gipfelkreuz auf einem Berg über der Alm
    { const gx = 40, gz = -335, gy = World.groundY(gx, gz); const cr = new THREE.Group(); cr.position.set(gx, gy - 0.5, gz); scene.add(cr); const cm = stdMat('#6b4220', { roughness: 0.8 }); bx(0.35, 6, 0.35, cm, 0, 3, 0, cr); bx(3, 0.35, 0.35, cm, 0, 4.3, 0, cr); mesh(new THREE.SphereGeometry(0.25, 10, 8), stdMat('#d8b45a', { metalness: 0.7, roughness: 0.3 }), cr, 0, 4.3, 0.25, false); }
    // Aussichtspunkt am Ende des Höhenwegs: Bank, Fernrohr, Steinmännchen, Murmeltiere
    { const Vw = MTN.view, gy = Y; World.P.aussicht = V(Vw.x + 2, Vw.z + 3);
      const bench = makeBench('#8b5a2b'); bench.position.set(Vw.x - 3, gy, Vw.z - 4); bench.rotation.y = 0.6; scene.add(bench); addCol(Vw.x - 4, Vw.z - 4.6, Vw.x - 2, Vw.z - 3.4);
      const tel = new THREE.Group(); tel.position.set(Vw.x + 3, gy, Vw.z - 5); scene.add(tel); mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.2, 8), stdMat('#3a3a48', { metalness: 0.6 }), tel, 0, 0.6, 0); const tb = mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.7, 10), stdMat('#d8b45a', { metalness: 0.7, roughness: 0.3 }), tel, 0, 1.3, 0.1); tb.rotation.x = 1.25; addCol(Vw.x + 2.8, Vw.z - 5.2, Vw.x + 3.2, Vw.z - 4.8);
      for (let k = 0; k < 5; k++) { const st = mesh(new THREE.DodecahedronGeometry(0.42 - k * 0.07, 0), k % 2 ? rockM : rockM2, scene, Vw.x - 5, gy + 0.3 + k * 0.5, Vw.z + 1); st.scale.y = 0.6; st.rotation.y = k; } World.trees.push({ x: Vw.x - 5, z: Vw.z + 1, r: 0.5, kind: 'pond', s: 1 });
      const vs = makeSign('👀 Aussichtspunkt', { w: 2.8, h: 0.6, y: 1.9, border: '#6b4220', bg: '#f6e2bb', fg: '#5a3418' }); vs.position.set(Vw.x + 6, gy, Vw.z + 4); vs.rotation.y = -0.6; scene.add(vs);
      const mm = []; const furM = stdMat('#9a6a3e', { roughness: 1 }), bellyM = stdMat('#d9b28a', { roughness: 1 });
      const MM = [[-80, -279], [-85, -298], [-78, -326], [-50, -262]]; MM.forEach(([x, z]) => { const g = new THREE.Group(); g.position.set(x, World.groundY(x, z), z); scene.add(g);
        const body = mesh(new THREE.SphereGeometry(0.2, 10, 8), furM, g, 0, 0.28, 0); body.scale.set(1, 1.5, 0.9); mesh(new THREE.SphereGeometry(0.13, 10, 8), bellyM, g, 0, 0.26, 0.08).scale.set(1, 1.6, 0.8);
        const head = mesh(new THREE.SphereGeometry(0.13, 10, 8), furM, g, 0, 0.62, 0.02); mesh(new THREE.SphereGeometry(0.03, 6, 5), stdMat('#222'), head, 0.05, 0.03, 0.11, false); mesh(new THREE.SphereGeometry(0.03, 6, 5), stdMat('#222'), head, -0.05, 0.03, 0.11, false); mesh(new THREE.SphereGeometry(0.03, 6, 5), stdMat('#3a2a2a'), head, 0, -0.02, 0.13, false);
        g.rotation.y = rand(6.28); g.userData = { p: rand(10), base: g.position.y }; mm.push(g); });
      World.anim.push((dt, t) => mm.forEach(g => { const c = (t * 0.25 + g.userData.p) % 4; const up = c < 2.6 ? 1 : c < 3 ? 1 - (c - 2.6) / 0.4 : c < 3.6 ? 0 : (c - 3.6) / 0.4; g.position.y = g.userData.base - 0.7 + up * 0.7; g.rotation.y += Math.sin(t + g.userData.p) * dt * 0.5; }));
      for (const [mx, mz] of MM) { const hole = mesh(new THREE.CircleGeometry(0.28, 10), stdMat('#4a3420'), scene, mx, World.groundY(mx, mz) + 0.05, mz, false); hole.rotation.x = -Math.PI / 2; }
    }
    // Schilder
    const s1 = makeSign('⛰️ Ins Gebirge · 🏔️ Alm & Bergsee', { w: 4.0, h: 0.6, y: 1.9, border: '#6b4220', bg: '#f6e2bb', fg: '#5a3418' }); s1.position.set(-1.5, 0, -117); s1.rotation.y = 0.15; scene.add(s1);
    const s3 = makeSign('👀 Höhenweg zum Aussichtspunkt', { w: 3.6, h: 0.6, y: 1.9, border: '#6b4220', bg: '#f6e2bb', fg: '#5a3418' }); s3.position.set(-22, Y, -280); s3.rotation.y = -0.9; scene.add(s3);
    const s2 = makeSign('🏔️ Alm & Bergsee', { w: 2.8, h: 0.6, y: 1.9, border: '#6b4220', bg: '#f6e2bb', fg: '#5a3418' }); s2.position.set(9, Y, -262); s2.rotation.y = 0.1; scene.add(s2);
    // Schmetterlinge über der Alm
    const bfl = []; for (let i = 0; i < 6; i++) { const b = new THREE.Group(); const cc = pick(['#ffd23f', '#ffffff', '#7fd0ff', '#ff7eb6']); const wm = stdMat(cc, { side: THREE.DoubleSide }); const wl = new THREE.Group(), wr = new THREE.Group(); b.add(wl, wr); mesh(new THREE.CircleGeometry(0.12, 8), wm, wl, 0.1, 0, 0, false).rotation.x = -Math.PI / 2; mesh(new THREE.CircleGeometry(0.12, 8), wm, wr, -0.1, 0, 0, false).rotation.x = -Math.PI / 2; b.userData = { wl, wr, cx: A.x + rand(-14, 14), cz: A.z + rand(-8, 14), r: rand(1.5, 4), s: rand(0.4, 0.9), p: rand(6.28) }; scene.add(b); bfl.push(b); }
    World.anim.push((dt, t) => bfl.forEach(b => { const d = b.userData; d.p += dt * d.s; b.position.set(d.cx + Math.cos(d.p) * d.r, Y + 1.0 + Math.sin(d.p * 2.3) * 0.4, d.cz + Math.sin(d.p * 1.3) * d.r); b.rotation.y = -d.p; const f = Math.sin(t * 18 + d.p) * 0.9; d.wl.rotation.z = f; d.wr.rotation.z = -f; }));
  }
  finishTrees();
  scatterFlowers(2500, -70, -44, 114, 94);
  flushFlowers();
  World.P.spawn = V(0, 26); World.P.trailer = V(-6, 28); World.P.waldEntry = V(-10, -48);
};
World.makeBar = function (g, x, z) {
  bx(4.2, 1.1, 0.7, stdMat('#8b5a2b', { map: TEX.planks }), x, 0.55, z + 0.3, g); bx(4.4, 0.08, 0.85, stdMat('#ffd23f'), x, 1.12, z + 0.3, g);
  addCol(x - 2.1, z - 0.1, x + 2.1, z + 0.65);
  for (let i = 0; i < 6; i++) { const b = mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 8), stdMat(pick(RAINBOW), { transparent: true, opacity: 0.8 }), g, x - 1.5 + i * 0.6, 1.3, z - 0.2, false); }
  for (let i = 0; i < 3; i++) { const s = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12), stdMat(pick(['#ff5fa2', '#9b5cff', '#2f7dff'])), g, x - 1.2 + i * 1.2, 0.75, z + 1.2); mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 6), stdMat('#666'), s, 0, -0.37, 0); }
  for (let i = 0; i < 5; i++) { const l = mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: RAINBOW[i], emissive: RAINBOW[i], emissiveIntensity: 0.6 }), g, x - 2 + i, 2.9, z + 0.3, false); }
};
World.makeRack = function (r, tack, name, own) {
  const g = new THREE.Group(); g.position.set(r[0], 0, r[1]); g.rotation.y = r[2] + Math.PI; World.rackGroup.add(g);
  bx(0.12, 0.12, 0.5, stdMat('#8b5a2b'), 0, 1.3, 0.25, g);
  const pad = bx(0.55, 0.04, 0.6, stdMat(tack.pad), 0, 1.4, 0.3, g); pad.rotation.z = 0;
  for (const sx of [1, -1]) bx(0.02, 0.35, 0.6, stdMat(tack.pad), sx * 0.28, 1.23, 0.3, g);
  const seat = mesh(new THREE.SphereGeometry(0.24, 12, 6, 0, 6.3, 0, 1.57), stdMat(tack.saddle, { roughness: 0.4 }), g, 0, 1.42, 0.3); seat.scale.set(0.9, 0.35, 1.1);
  const hook = mesh(new THREE.TorusGeometry(0.12, 0.02, 6, 14), stdMat(tack.bridle), g, 0, 2.0, 0.08, false);
  if (tack.halter) mesh(new THREE.TorusGeometry(0.1, 0.02, 6, 14), stdMat(tack.halter), g, 0.3, 1.95, 0.08, false);
  if (tack.blanket) bx(0.5, 0.4, 0.06, stdMat(tack.blanket), 0, 0.6, 0.06, g);
  if (tack.kit) bx(0.45, 0.25, 0.3, stdMat(tack.kit), 0, 0.13, 0.35, g);
  if (name) { const s = makeSign(name, { posts: false, y: 0, w: 0.9, h: 0.24, border: own ? '#ff5fa2' : '#9b5cff' }); s.position.set(0, 2.35, 0.04); g.add(s); }
  if (own) { const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, transparent: true, depthWrite: false })); glow.position.set(0, 2.7, 0.2); glow.scale.set(0.5, 0.5, 1); g.add(glow); }
  return g;
};
World.buildOwnRack = function (tack, name) {
  if (World.ownRack) { World.rackGroup.remove(World.ownRack); }
  World.ownRack = World.makeRack(World.rackPos[0], tack, '💖 ' + name, true);
};
World.collide = function (p, r) {
  for (const c of World.colliders) {
    if (c.off) continue;
    if (p.x + r < c.x1 || p.x - r > c.x2 || p.z + r < c.z1 || p.z - r > c.z2) continue;
    const cx = clamp(p.x, c.x1, c.x2), cz = clamp(p.z, c.z1, c.z2); const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 < r * r) {
      if (d2 > 1e-8) { const d = Math.sqrt(d2); p.x = cx + dx / d * r; p.z = cz + dz / d * r; }
      else { const l = p.x - c.x1, rr = c.x2 - p.x, t = p.z - c.z1, b = c.z2 - p.z, m = Math.min(l, rr, t, b); if (m === l) p.x = c.x1 - r; else if (m === rr) p.x = c.x2 + r; else if (m === t) p.z = c.z1 - r; else p.z = c.z2 + r; }
    }
  }
  const gx = Math.floor(p.x / 10), gz = Math.floor(p.z / 10);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const arr = World.treeGrid.get((gx + a) + ',' + (gz + b)); if (!arr) continue;
    for (const t of arr) { const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz), m = r + t.r; if (d < m && d > 1e-4) { p.x = t.x + dx / d * m; p.z = t.z + dz / d * m; } }
  }
  for (const t of World.trees) if (t.kind === 'pond') { const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz), m = r + t.r; if (d < m && d > 1e-4) { p.x = t.x + dx / d * m; p.z = t.z + dz / d * m; } }
  if (p.x > 1000) { Adv.clampPos(p); return; }
  p.x = clamp(p.x, -455, 113); p.z = clamp(p.z, -330, 93);
  if (p.z < -126.5) { // im Gebirge: nur im Tal und auf der Alm unterwegs sein
    const n = World.mtnNearest(p.x, p.z), lim = MTN.CW + 1.5;
    if (n.d > lim + 3) p.z = -126.5; else if (n.d > lim) { p.x = n.x + (p.x - n.x) / n.d * lim; p.z = n.z + (p.z - n.z) / n.d * lim; }
  }
};
World.inZone = function (name, x, z, m = 0) { const r = World.zones[name]; return !!r && x > r.x1 - m && x < r.x2 + m && z > r.z1 - m && z < r.z2 + m; };
World.update = function (dt, t, px, pz) {
  World.anim.forEach(f => f(dt, t));
  World.roofs.forEach(r => { const inside = px > r.b.x1 - 0.2 && px < r.b.x2 + 0.2 && pz > r.b.z1 - 0.2 && pz < r.b.z2 + 0.2; r.obj.visible = !inside; });
  const lg = px === 999 && pz === 999; World.sky.position.set(lg ? 0 : px, 0, lg ? 0 : pz);
  World.clouds.children.forEach((c, i) => { c.position.x += dt * (1.5 + (i % 3)); if (c.position.x > 260) c.position.x = -560; });
};
