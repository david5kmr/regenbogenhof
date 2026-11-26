'use strict';
// ===== Abenteuer: Bahnhof & Zug, Reisewelten und „Mein Ponyhof“ (selber Chefin sein) =====
// Jede Welt liegt weit weg vom Regenbogenhof auf der x-Achse (ab x = 2000). Gebaut wird erst, wenn man das erste Mal hinfährt.
const Adv = { cur: 'main', built: {}, anims: { main: [] }, ponds: [], rivers: [], waterRects: [], homePos: null, stations: {}, WORLD: {}, SPOTS: {}, ch: { boxes: [], horses: [], guests: [], spawnT: 6 } };
const REGIONS = {
  chef: { id: 'chef', cx: 2000, half: 170, name: 'Mein Ponyhof', icon: '🏆', mapBg: '#8fd46f' },
  dschungel: { id: 'dschungel', cx: 3500, half: 260, name: 'Dschungel', icon: '🌴', the: 'den Dschungel', inn: 'im Dschungel', mapBg: '#3f9a4c' },
  wueste: { id: 'wueste', cx: 5000, half: 260, name: 'Wüste', icon: '🏜️', the: 'die Wüste', inn: 'in der Wüste', mapBg: '#efd29a' },
  stadt: { id: 'stadt', cx: 6500, half: 260, name: 'Große Stadt', icon: '🏙️', the: 'die große Stadt', inn: 'in der großen Stadt', mapBg: '#c9c4bc' },
  eis: { id: 'eis', cx: 8000, half: 260, name: 'Eiswelt', icon: '❄️', the: 'die Eiswelt', inn: 'in der Eiswelt', mapBg: '#f2f7ff' },
};
const TRAVEL = ['dschungel', 'wueste', 'stadt', 'eis'];
Adv.away = () => Adv.cur !== 'main';
Adv.regionOf = x => { if (x < 1000) return null; for (const k in REGIONS) { const r = REGIONS[k]; if (Math.abs(x - r.cx) < 750) return r; } return null; };
Adv.groundY = (x, z) => { const R = Adv.regionOf(x); return R && R.h ? R.h(x - R.cx, z) : 0; };
Adv.clampPos = p => { const R = Adv.regionOf(p.x); if (!R) return; const m = R.half - 3; p.x = clamp(p.x, R.cx - m, R.cx + m); p.z = clamp(p.z, -m, m); };
Adv.inWater = (x, z, m = 0) => {
  for (const w of Adv.ponds) if (dist2(x, z, w.x, w.z) < w.r - m) return true;
  for (const r of Adv.waterRects) if (r.solid && x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2) return false;
  for (const r of Adv.waterRects) if (!r.solid && x > r.x1 + m && x < r.x2 - m && z > r.z1 + m && z < r.z2 - m) return true;
  for (const r of Adv.rivers) if (Math.abs(x - r.cx) < 400 && distToPolyline(x, z, r.pts) < r.w / 2 - m && !(r.dry && r.dry.some(d => x > d.x1 && x < d.x2 && z > d.z1 && z < d.z2))) return true;
  return false;
};
Adv.money = () => Adv.cd().money;
Adv.focus = () => Game.player.mode === 'ride' ? Game.horse.pos : Game.player.pos;
const _emoC = {};
Adv.emo = e => _emoC[e] || (_emoC[e] = emojiTexture(e));
const _tc = new THREE.Color();

// ---------- Bausteine ----------
function advNoise(x, z) { return Math.sin(x * 0.05 + z * 0.031) * Math.cos(z * 0.043 - x * 0.02) + 0.5 * Math.sin(x * 0.13 + z * 0.11); }
function advEdge(R, lx, lz) { const e = Math.max(Math.abs(lx), Math.abs(lz)) - R.half + 5; return e > 0 ? Math.min(95, e * e * 0.022 + e * 0.3) + advNoise(lx, lz) * 6 * clamp(e / 20, 0, 1) : 0; }
function gauss2(lx, lz, x, z, r) { const d = ((lx - x) ** 2 + (lz - z) ** 2) / (r * r); return Math.exp(-d); }
function advTerrain(R, o) {
  const size = (R.half + 180) * 2, step = o.step || 4, n = Math.round(size / step);
  const geo = new THREE.PlaneGeometry(size, size, n, n); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, cols = [], c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const lx = pos.getX(i), lz = pos.getZ(i), y = R.h(lx, lz); pos.setY(i, y); o.color(c, lx, lz, y); c.convertSRGBToLinear(); cols.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals(); geo.translate(R.cx, 0, 0);
  if (o.map) scaleUV(geo, size / 5, size / 5);
  const m = new THREE.Mesh(geo, stdMat('#ffffff', { vertexColors: true, roughness: 1, map: o.map || null })); m.receiveShadow = true; World.scene.add(m); return m;
}
// Viele gleiche Dinge auf einmal (schnell auf dem iPad): list = [{x,y,z,s | sx,sy,sz, ry, c}]
function advInst(geo, mat, list, shadow = true) {
  if (!list.length) return null; const im = new THREE.InstancedMesh(geo, mat, list.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  list.forEach((t, i) => { p.set(t.x, t.y || 0, t.z); q.setFromAxisAngle(up, t.ry || 0); if (t.sx) sc.set(t.sx, t.sy, t.sz); else sc.setScalar(t.s || 1); m4.compose(p, q, sc); im.setMatrixAt(i, m4); if (t.c) { c.set(t.c); im.setColorAt(i, c); } });
  im.castShadow = shadow; im.receiveShadow = true; World.scene.add(im); return im;
}
function advCol(x, z, r) { const k = Math.floor(x / 10) + ',' + Math.floor(z / 10); if (!World.treeGrid.has(k)) World.treeGrid.set(k, []); World.treeGrid.get(k).push({ x, z, r, kind: 'adv', s: 1 }); }
function advMapRect(R, x1, z1, x2, z2, col) { (R.mapRects = R.mapRects || []).push([x1, z1, x2, z2, col]); }
function advMapLine(R, pts, col, w) { (R.mapLines = R.mapLines || []).push([pts, col, w]); }
function advMapCircle(R, x, z, r, col) { (R.mapCircles = R.mapCircles || []).push([x, z, r, col]); }
function advMapIcon(R, e, x, z) { (R.mapIcons = R.mapIcons || []).push([e, x, z]); }
function advFree(R, x, z, pad = 0) { return !(R.blocks || []).some(b => b.c ? dist2(x, z, b.x, b.z) < b.r + pad : (x > b.x1 - pad && x < b.x2 + pad && z > b.z1 - pad && z < b.z2 + pad)) && !(R.lines || []).some(l => distToPolyline(x, z, l.pts) < l.w + pad); }
function advBlock(R, x1, z1, x2, z2) { (R.blocks = R.blocks || []).push({ x1, z1, x2, z2 }); }
function advBlockC(R, x, z, r) { (R.blocks = R.blocks || []).push({ c: true, x, z, r }); }
function advWater(x, z, r, opts = {}) {
  const m = new THREE.MeshStandardMaterial({ map: TEX.water.clone(), color: opts.color || '#8fd8ff', roughness: 0.05, metalness: 0.25, transparent: true, opacity: 0.92 }); m.map.needsUpdate = true; m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.repeat.set(r / 4, r / 4);
  const w = mesh(new THREE.CircleGeometry(r, 36), m, World.scene, x, (opts.y || 0) + 0.06, z, false); w.rotation.x = -Math.PI / 2; w.receiveShadow = true;
  if (!opts.solid) Adv.ponds.push({ x, z, r }); return w;
}
function pathNearest(path, x, z) { let best = 0, bd = 1e9; for (let i = 0; i < path.pts.length; i++) { const d = dist2(x, z, path.pts[i].x, path.pts[i].z); if (d < bd) { bd = d; best = path.cum[i]; } } return best; }
// Figuren und Pferde laufen eine Punkteliste ab. {wait: s} in der Liste = so lange stehen bleiben
function advMove(m, dt) {
  const t = m.pts[0]; if (!t) return true;
  const isH = !!m.isH, o = m.o, p = isH ? o.pos : o.group.position;
  if (t.wait != null) { t.wait -= dt; if (isH) o.speed = 0; else { o.anim = t.anim || 'idle'; o.speed = 0; } if (t.wait <= 0) m.pts.shift(); return !m.pts.length; }
  const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
  if (d < 0.3) { m.pts.shift(); if (!m.pts.length) { if (isH) o.speed = 0; else { o.anim = 'idle'; o.speed = 0; } return true; } return false; }
  const hd = Math.atan2(dx, dz), st = Math.min(d, m.sp * dt); p.x += dx / d * st; p.z += dz / d * st; p.y = World.groundY(p.x, p.z);
  if (isH) { o.heading += angDiff(o.heading, hd) * Math.min(1, dt * 6); o.speed = m.sp; o.gait = m.sp > 3 ? 'trab' : 'schritt'; }
  else { o.group.rotation.y += angDiff(o.group.rotation.y, hd) * Math.min(1, dt * 8); o.anim = 'walk'; o.speed = m.sp; }
  return false;
}

// ---------- Zug, Schienen, Tunnel, Bahnhof ----------
function makeTrain(c1 = '#e63946', c2 = '#2f7dff') {
  const g = new THREE.Group(), body = stdMat(c1, { roughness: 0.45, metalness: 0.2 }), dark = stdMat('#2a2a35', { metalness: 0.5, roughness: 0.5 }), gold = stdMat('#ffd23f', { metalness: 0.6, roughness: 0.3 }), glass = stdMat('#a9dcff', { roughness: 0.1, metalness: 0.3 });
  bx(6.4, 0.5, 2.2, dark, 0, 0.85, 0, g);
  mesh(new THREE.CylinderGeometry(0.95, 0.95, 4.2, 18), body, g, -0.9, 2.0, 0).rotation.z = Math.PI / 2;
  for (const x of [-2.4, -0.3]) mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.16, 18), gold, g, x, 2.0, 0).rotation.z = Math.PI / 2;
  mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.2, 18), dark, g, -3.05, 2.0, 0).rotation.z = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff6d0', emissive: '#ffd27a', emissiveIntensity: 0.9 }), g, -3.2, 2.35, 0, false);
  mesh(new THREE.CylinderGeometry(0.32, 0.22, 1.2, 12), dark, g, -2.2, 3.3, 0); mesh(new THREE.CylinderGeometry(0.48, 0.32, 0.3, 12), dark, g, -2.2, 3.95, 0);
  mesh(new THREE.SphereGeometry(0.36, 12, 8), gold, g, -0.6, 3.0, 0);
  bx(2.2, 2.4, 2.4, body, 2.2, 2.3, 0, g); bx(2.7, 0.22, 2.8, stdMat(c2), 2.2, 3.6, 0, g);
  for (const sz of [-1.21, 1.21]) bx(1.2, 0.8, 0.04, glass, 2.2, 2.8, sz, g);
  bx(0.7, 0.5, 2.0, stdMat(c2), -3.4, 0.6, 0, g).rotation.z = 0.5;
  const wheelG = new THREE.CylinderGeometry(0.55, 0.55, 0.25, 16), wm = stdMat(c2, { metalness: 0.3 });
  for (const x of [-2.2, -0.6, 1.0, 2.6]) for (const sz of [-1.05, 1.05]) mesh(wheelG, wm, g, x, 0.6, sz).rotation.x = Math.PI / 2;
  const cols = [c2, '#ffd23f'];
  for (let k = 0; k < 2; k++) {
    const x0 = 7.4 + k * 7.6, cm = stdMat(cols[k], { roughness: 0.5 });
    bx(7.0, 2.3, 2.5, cm, x0, 2.05, 0, g); bx(7.3, 0.25, 2.8, stdMat('#f4f4f4'), x0, 3.3, 0, g); bx(7.02, 0.16, 2.52, stdMat('#ffffff'), x0, 1.6, 0, g);
    for (const sz of [-1.26, 1.26]) for (let w = 0; w < 4; w++) bx(1.1, 0.8, 0.04, glass, x0 - 2.4 + w * 1.6, 2.45, sz, g);
    for (const x of [x0 - 2.4, x0 + 2.4]) for (const sz of [-1.05, 1.05]) mesh(wheelG, dark, g, x, 0.55, sz).rotation.x = Math.PI / 2;
    bx(0.8, 0.2, 0.3, dark, x0 - 3.8, 0.9, 0, g);
    if (k === 1) { const s = makeSign('🐴 Pferdewagen', { posts: false, y: 0, w: 2.6, h: 0.5, border: '#ff5fa2' }); s.position.set(x0, 2.6, 1.28); g.add(s); }
  }
  g.chimney = new THREE.Vector3(-2.2, 4.2, 0); return g;
}
function advRails(x1, x2, z) {
  const rm = stdMat('#8a8f9a', { metalness: 0.7, roughness: 0.35 }), L = x2 - x1;
  for (const s of [-0.72, 0.72]) bx(L, 0.14, 0.1, rm, (x1 + x2) / 2, 0.2, z + s, null);
  const list = []; for (let x = x1 + 0.4; x < x2; x += 0.9) list.push({ x, y: 0.1, z });
  advInst(new THREE.BoxGeometry(0.35, 0.12, 2.3), stdMat('#7a5232', { map: TEX.planks }), list, false);
  flat(x1, z - 1.7, x2, z + 1.7, stdMat('#ffffff', { map: TEX.gravel }), 0.035, 3, true);
}
function advTunnel(x, z, col) {
  const g = new THREE.Group(); g.position.set(x, 0, z); World.scene.add(g);
  const m = mesh(new THREE.SphereGeometry(14, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), stdMat(col || '#8f8a99', { flatShading: true, roughness: 1 }), g, 0, -1.5, 0); m.scale.set(0.75, 0.8, 1.15);
  const stone = stdMat('#b9b2a6', { roughness: 0.9 });
  bx(0.5, 5.6, 6.4, stdMat('#141018'), 9.6, 2.6, 0, g);
  for (const s of [-1, 1]) bx(0.9, 5.4, 0.9, stone, 10.1, 2.7, s * 3.4, g); bx(0.9, 0.9, 7.8, stone, 10.1, 5.6, 0, g);
  addCol(x - 11, z - 16, x + 9.6, z + 16);
}
Adv.makeStation = function (o) {
  const { xc, zt } = o, rk = o.region;
  advRails(o.tunnelX + 8, xc + 6, zt); advTunnel(o.tunnelX, zt, o.rock);
  const bb = new THREE.Group(); bb.position.set(xc + 6.2, 0, zt); World.scene.add(bb); bx(0.4, 1.1, 2.2, stdMat('#e63946'), 0, 0.55, 0, bb); bx(0.5, 0.35, 2.4, stdMat('#ffd23f'), -0.1, 1.0, 0, bb);
  flat(xc - 21, zt + 1.7, xc + 5, zt + 4.6, stdMat('#ffffff', { map: TEX.concrete }), 0.05, 3, true);
  bx(26, 0.04, 0.22, stdMat('#ffd23f'), xc - 8, 0.07, zt + 2.05, null);
  makeBuilding({ x1: xc - 18, z1: zt + 4.6, x2: xc + 18, z2: zt + 12.6, h: 4.6, wall: o.wall || '#f3d9a8', roof: o.roof || '#a8423a', roofH: 2.8, doors: { N: [[xc - 3, xc + 3]], S: [[xc - 3, xc + 3]] }, win: ['N', 'S'], winStep: 4, sign: '🚉 ' + o.name, signPos: [xc + 9.5, 3.9, zt + 12.85], signW: 6, signColor: '#2f7dff' });
  const gl = makeSign('🚂 Gleis 1 · Zug in alle Welten', { posts: false, y: 0, w: 5, h: 0.6, border: '#2f7dff' }); gl.position.set(xc - 9, 3.8, zt + 4.35); gl.rotation.y = Math.PI; World.scene.add(gl);
  const clk = new THREE.Group(); clk.position.set(xc + 9, 0, zt + 3.6); World.scene.add(clk); mesh(new THREE.CylinderGeometry(0.07, 0.07, 3, 8), stdMat('#3a3a48', { metalness: 0.5 }), clk, 0, 1.5, 0);
  const cf = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 20), new THREE.MeshBasicMaterial({ map: labelTexture('🕑', { w: 128, h: 128, font: 80, bg: '#ffffff', border: '#2f7dff' }) }), clk, 0, 3.2, 0, false); cf.rotation.x = Math.PI / 2;
  for (const bx2 of [xc - 13, xc - 5]) { const b = makeBench('#2f7dff'); b.position.set(bx2, 0.05, zt + 4); b.rotation.y = Math.PI; World.scene.add(b); }
  const tr = makeTrain(o.c1, o.c2); tr.position.set(xc - 16, 0, zt); World.scene.add(tr); addCol(xc - 19.8, zt - 1.4, xc + 2.6, zt + 1.4);
  const puffs = []; const pm = new THREE.SpriteMaterial({ map: TEX.soft, color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false });
  for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(pm.clone()); s.userData.t = i / 8; World.scene.add(s); puffs.push(s); }
  const cw = tr.chimney.clone().add(tr.position);
  (Adv.anims[rk] = Adv.anims[rk] || []).push(dt => puffs.forEach(s => { s.userData.t += dt * 0.35; if (s.userData.t > 1) s.userData.t = 0; const u = s.userData.t; s.position.set(cw.x + u * 1.5, cw.y + u * 4, cw.z + Math.sin(u * 7) * 0.3); s.scale.setScalar(0.6 + u * 2.4); s.material.opacity = 0.55 * (1 - u); }));
  return { xc, zt, train: tr, arrive: V(xc, zt + 16.5), board: V(xc - 1, zt + 3.2) };
};
// Bahnhof Sonnenbach (gegenüber vom Reitstall Sonnenwiese) – wird direkt nach der Hof-Welt gebaut
const _worldBuild = World.build;
World.build = function (scene) {
  _worldBuild(scene);
  Adv.stations.main = Adv.makeStation({ xc: -354, zt: -15.5, name: 'Bahnhof Sonnenbach', tunnelX: -455, region: 'main' });
  World.P.bahnhof = Adv.stations.main.arrive;
  flushFlowers(); Adv._treeDone = World.trees.length;
};
const _drawMapBase = Game.drawMapBase;
Game.drawMapBase = function () {
  _drawMapBase(); const x = Game.mapBase.getContext('2d'), S = Game.mapS;
  const R = (x1, z1, x2, z2, c) => { x.fillStyle = c; x.fillRect((x1 - MAP.x1) * S, (z1 - MAP.z1) * S, (x2 - x1) * S, (z2 - z1) * S); };
  R(-456, -17.2, -348, -13.8, '#8a8f9a'); R(-375, -13.8, -349, -10.9, '#cfcac2'); R(-372, -10.9, -336, -2.9, '#5b8ad8');
  x.font = `${Math.round(9 * S)}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🚉', (-354 - MAP.x1) * S, (-7 - MAP.z1) * S);
};

// ---------- Reisen ----------
Adv.BUILD = {};
Adv.build = function (id) {
  if (Adv.built[id]) return; Adv.built[id] = true; const R = REGIONS[id];
  (Adv.BUILD[id] || (Adv.WORLD[id] && Adv.WORLD[id].build))(R);
  flushFlowers();
  (Adv.SPOTS[id] || []).forEach(s => Adv.addSpot(R, s));
};
Adv.canLeave = function () {
  if (Tasks.cur || Game.script) { UI.toast('Mach erst fertig, was du gerade tust 🙂'); return false; }
  if (Game.lesson) { UI.toast('Erst die Reitstunde zu Ende reiten! 😉'); return false; }
  if (Game.leadingExtra) { UI.toast(`Bring erst ${Game.leadingExtra.data.look.name} in die Box!`); return false; }
  return true;
};
Adv.fadeTo = function (html, mid, after) {
  const f = $('fade'); UI.closeModal(true); f.innerHTML = `<div>${html}</div>`; f.classList.add('show'); G.mode = 'fade';
  setTimeout(() => { try { mid(); } catch (e) { console.error(e); } setTimeout(() => { f.classList.remove('show'); G.mode = 'play'; UI._actSig = ''; if (after) after(); }, 1300); }, 1500);
};
Adv.go = function (id, pos, rotY) {
  const pl = Game.player, h = Game.horse, hs = Game.hs, before = Adv.cur;
  if (id !== 'main') Adv.build(id);
  if (before === 'main' && id !== 'main') Adv.homePos = pl.mode === 'ride' ? h.pos.clone() : pl.pos.clone();
  if (pl.mode === 'sit' || pl.mode === 'watch') Adv.standUp();
  Adv.cur = id; const gy = World.groundY(pos.x, pos.z);
  if (hs.where === 'ridden') { h.pos.set(pos.x, gy, pos.z); h.heading = rotY; Game.ride.speed = 0; Game.ride.gait = 'halt'; }
  else {
    pl.pos.set(pos.x, gy, pos.z); pl.person.group.rotation.y = rotY;
    if (hs.where === 'led') { h.pos.set(pos.x - Math.sin(rotY) * 2.2, gy, pos.z - Math.cos(rotY) * 2.2); h.heading = rotY; Game.startLead(h); }
  }
  Game.cam.yaw = rotY + Math.PI; Game.camLook = null; Game.camTask = null; Game.watchCam = null;
  const f = hs.where === 'ridden' ? h.pos : pl.pos; Game.camera.position.set(f.x - Math.sin(rotY) * 8, gy + 4, f.z - Math.cos(rotY) * 8);
  Game.freeGoal = null; Game.rideAct = null; $('lessonbox').style.display = 'none'; if (Game.kite) Game.stopKite();
  Adv.restoreSky(); UI._actSig = ''; Adv.updateChefBtn(); Game.applyPhase(); Game.save();
};
Adv.trainMenu = function () {
  const hs = Game.hs, withH = hs.where === 'ridden' || hs.where === 'led';
  const opts = TRAVEL.filter(id => id !== Adv.cur).map(id => { const R = REGIONS[id]; return `<button class="item" data-tr="${id}"><span>${R.icon}</span>${R.name}<small>${Adv.discList(id).length}/${Adv.SPOTS[id].length} entdeckt</small></button>`; });
  if (Adv.away()) opts.unshift(`<button class="item" data-tr="main"><span>🏡</span>Nach Hause<small>Sonnenbach & ${GAME_TITLE}</small></button>`);
  UI.modal({
    title: '🚂 Wohin soll die Reise gehen?', wide: true,
    html: `<p>${withH ? `<b>${Game.horse.look.name}</b> fährt im Pferdewagen mit! 🐴💕` : 'Dein Pferd bleibt zu Hause im Stall. Wenn es mitfahren soll, reite oder führe es zum Zug!'}</p><div class="items">${opts.join('')}</div>`,
    buttons: [{ label: 'Doch nicht', cls: 'gray' }],
    onOpen: card => card.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => { UI.closeModal(true); Adv.travel(b.dataset.tr); }),
  });
};
Adv.travel = function (id) {
  if (!Adv.canLeave()) return; const R = REGIONS[id]; UI.sfx('ok');
  const txt = id === 'main' ? '🚂💨<br>Tschu-tschu!<br><small>Es geht nach Hause nach Sonnenbach 🏡</small>' : `🚂💨<br>Tschu-tschu!<br><small>Auf in ${R.the} ${R.icon}</small>`;
  Adv.fadeTo(txt, () => { if (id !== 'main') Adv.build(id); const st = Adv.stations[id]; Adv.go(id, st.arrive, 0); }, () => {
    if (id === 'main') { UI.toast('🏡 Willkommen zurück in Sonnenbach!'); return; }
    UI.flash(`${R.icon} ${R.name}`); const p = Game.p; p.visited = p.visited || {};
    if (!p.visited[id]) { p.visited[id] = true; Game.stars(1, `Zum ersten Mal ${R.inn}!`); }
    UI.toast(`Willkommen ${R.inn}! Hier gibt es <b>${Adv.SPOTS[id].length} Dinge</b> zu entdecken – der Pfeil zeigt dir den Weg. ✨`, 5500);
  });
};

// ---------- Entdeckungen ----------
Adv.discList = id => { const p = Game.p; p.disc = p.disc || {}; return p.disc[id] || (p.disc[id] = []); };
Adv.addSpot = function (R, s) {
  s.wx = R.cx + s.x; const found = Adv.discList(R.id).includes(s.id); const y0 = World.groundY(s.wx, s.z) + (s.y || 6);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: Adv.emo(found ? s.icon : '❓'), transparent: true, depthWrite: false })); sp.scale.set(2.6, 2.6, 1); sp.position.set(s.wx, y0, s.z); World.scene.add(sp);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#fff3a0', transparent: true, depthWrite: false })); glow.scale.set(6, 6, 1); glow.position.copy(sp.position); glow.visible = !found; World.scene.add(glow);
  s.marker = sp; s.glow = glow; s.y0 = y0; (R.spots = R.spots || []).push(s);
};
Adv.discover = function (R, s) {
  const d = Adv.discList(R.id); if (d.includes(s.id)) return; d.push(s.id);
  s.marker.material.map = Adv.emo(s.icon); s.glow.visible = false; UI.flash(`${s.icon} ${s.name}!`);
  Game.stars(2, `Entdeckt: <b>${s.name}</b>`); UI.toast(`${s.icon} ${s.text}`, 6500);
  if (d.length === Adv.SPOTS[R.id].length) setTimeout(() => { UI.flash(`🏅 Alles ${R.inn} entdeckt!`); Game.stars(5, `Du bist eine echte Entdeckerin ${R.inn}!`); }, 2500);
  UI._actSig = ''; Game.save();
};
Adv.book = function () {
  const html = TRAVEL.map(id => { const R = REGIONS[id], d = Adv.discList(id); return `<h3>${R.icon} ${R.name} <small>(${d.length}/${Adv.SPOTS[id].length})</small></h3><div class="discs">${Adv.SPOTS[id].map(s => d.includes(s.id) ? `<span class="disc on" title="${s.text}">${s.icon} ${s.name}</span>` : '<span class="disc">❓ ???</span>').join('')}</div>`; }).join('');
  UI.modal({ title: '📖 Dein Entdeckerbuch', wide: true, html: `<p>Mit dem Zug vom <b>Bahnhof Sonnenbach</b> kommst du in alle Welten. Alles, was du findest, steht hier drin!</p>${html}`, buttons: [{ label: 'Schließen', cls: 'gray' }] });
};

// ---------- Tiere in den Welten ----------
Adv.CRIT = {
  ziege(c) { const g = new THREE.Group(), m = stdMat(c || pick(['#ffffff', '#c9a27a', '#6b4a32']), { roughness: 1 });
    bx(0.45, 0.4, 0.8, m, 0, 0.6, 0, g); const hd = bx(0.25, 0.3, 0.35, m, 0, 0.9, 0.48, g); hd.rotation.x = 0.4;
    for (const sx of [-0.08, 0.08]) mesh(new THREE.ConeGeometry(0.03, 0.18, 5), stdMat('#d8cbb0'), g, sx, 1.1, 0.45).rotation.x = -0.4;
    for (const [x, z] of [[-0.15, -0.3], [0.15, -0.3], [-0.15, 0.3], [0.15, 0.3]]) bx(0.08, 0.45, 0.08, m, x, 0.22, z, g); g.userData.legs = true; return g; },
  hase(c) { const g = new THREE.Group(), m = stdMat(c || pick(['#ffffff', '#c9a27a', '#8a8a8a']), { roughness: 1 });
    mesh(new THREE.SphereGeometry(0.18, 10, 8), m, g, 0, 0.18, 0).scale.set(1, 0.9, 1.3); mesh(new THREE.SphereGeometry(0.11, 10, 8), m, g, 0, 0.33, 0.17);
    for (const sx of [-0.04, 0.04]) mesh(new THREE.CapsuleGeometry(0.025, 0.16, 3, 6), m, g, sx, 0.5, 0.15); return g; },
};
Adv.critter = function (R, kind, x, z, o = {}) {
  const g = Adv.CRIT[kind](o.color); g.scale.setScalar(o.s || 1); World.scene.add(g);
  g.position.set(x, World.groundY(x, z) + (o.y || 0), z);
  g.userData = Object.assign(g.userData || {}, { kind, hx: x, hz: z, r: o.r != null ? o.r : 6, sp: o.sp || 0.8, mode: o.mode || 'wander', y: o.y || 0, t: rand(10), a: rand(6.28), wait: rand(3), tx: x, tz: z, hop: o.hop });
  (R.crit = R.crit || []).push(g); return g;
};
Adv.updateCrit = function (R, dt, fx, fz) {
  for (const c of (R.crit || [])) {
    const u = c.userData, p = c.position; if (Math.abs(p.x - fx) > 150 || Math.abs(p.z - fz) > 150) continue; u.t += dt;
    if (u.mode === 'fly') { u.a += dt * u.sp / Math.max(1, u.r); const x = u.hx + Math.cos(u.a) * u.r, z = u.hz + Math.sin(u.a) * u.r; c.rotation.y = Math.atan2(x - p.x, z - p.z); p.set(x, World.groundY(x, z) + u.y + Math.sin(u.t * 1.3) * 1.2, z); }
    else if (u.mode === 'loop') { u.a += dt * u.sp; const q = u.path.at(u.a); c.rotation.y = q.h; p.set(q.x, World.groundY(q.x, q.z), q.z); p.y += Math.abs(Math.sin(u.t * 5)) * 0.04; }
    else if (u.mode === 'pop') { const k = (u.t * 0.3) % 4, up = k < 2.6 ? 1 : k < 3 ? 1 - (k - 2.6) / 0.4 : k < 3.6 ? 0 : (k - 3.6) / 0.4; p.y = World.groundY(p.x, p.z) - 0.6 + up * 0.6; }
    else if (u.mode === 'wander') {
      if (u.wait > 0) { u.wait -= dt; p.y = World.groundY(p.x, p.z) + u.y; }
      else { const dx = u.tx - p.x, dz = u.tz - p.z, d = Math.hypot(dx, dz);
        if (d < 0.4) { u.wait = rand(1.5, 6); const a = rand(6.28), rr = Math.sqrt(Math.random()) * u.r; u.tx = u.hx + Math.cos(a) * rr; u.tz = u.hz + Math.sin(a) * rr; }
        else { const hd = Math.atan2(dx, dz); c.rotation.y += angDiff(c.rotation.y, hd) * Math.min(1, dt * 4); p.x += dx / d * u.sp * dt; p.z += dz / d * u.sp * dt; p.y = World.groundY(p.x, p.z) + u.y + (u.hop ? Math.abs(Math.sin(u.t * 9)) * 0.25 : Math.abs(Math.sin(u.t * 6)) * 0.03); } }
    }
    if (u.wings) { const f = Math.sin(u.t * (u.mode === 'fly' ? 14 : 3)) * 0.8; u.wings[0].rotation.z = f; u.wings[1].rotation.z = -f; }
    if (u.tail) u.tail.rotation.y = Math.sin(u.t * 3) * 0.4;
  }
};
Adv.addWalker = function (R, spots, adult) {
  const p = new Person(randomKid(adult)); p.name = pick(DATA.kidNames); const s = pick(spots); p.group.position.set(s.x, World.groundY(s.x, s.z), s.z); World.scene.add(p.group);
  (R.walkers = R.walkers || []).push({ p, spots, target: pick(spots), wait: rand(3) }); return p;
};
Adv.updateWalkers = function (R, dt, fx, fz) {
  for (const w of (R.walkers || [])) {
    const p = w.p.group.position; if (Math.abs(p.x - fx) > 110 || Math.abs(p.z - fz) > 110) continue;
    if (w.wait > 0) { w.wait -= dt; w.p.anim = 'idle'; w.p.speed = 0; }
    else { const dx = w.target.x - p.x, dz = w.target.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.5) { if (w.loop) { w.li = (w.li + w.dir) % 4; w.target = w.spots[w.li]; w.wait = rand(0, 1.5); } else { w.target = pick(w.spots); w.wait = rand(2, 7); } } else { const hd = Math.atan2(dx, dz); w.p.group.rotation.y += angDiff(w.p.group.rotation.y, hd) * Math.min(1, dt * 5); p.x += dx / d * 1.4 * dt; p.z += dz / d * 1.4 * dt; p.y = World.groundY(p.x, p.z); w.p.anim = 'walk'; w.p.speed = 1.4; } }
    w.p.update(dt);
  }
};

// ---------- Jedes Bild: Welt bewegen, Licht anpassen, Entdeckungen prüfen ----------
Adv.update = function (dt, focus) {
  (Adv.anims[Adv.cur] || []).forEach(f => f(dt, G.time));
  if (!Adv.away()) { if (Game.scene.fog.near !== 90) Game.scene.fog.near = 90; return; }
  const R = REGIONS[Adv.cur], W = Adv.WORLD[Adv.cur], fx = focus.x, fz = focus.z;
  World.clouds.position.set(R.cx + 150, 0, 0);
  Adv.updateCrit(R, dt, fx, fz); Adv.updateWalkers(R, dt, fx, fz);
  if (W && W.update) W.update(dt, focus);
  if (Adv.cur === 'chef') Adv.chefUpdate(dt);
  // Licht & Himmel der Welt
  const T = W && W.tint; if (T) {
    const k = T.k || 0.7, sky = World.sky.material.uniforms; sky.top.value.lerp(_tc.set(T.top), k); sky.bottom.value.lerp(_tc.set(T.bottom), k);
    Game.scene.fog.color.copy(sky.bottom.value); Game.scene.fog.far = T.far; Game.scene.fog.near = T.near || 90; if (T.sun) Game.sun.intensity *= T.sun;
  } else Game.scene.fog.near = 90;
  // Entdeckungen
  for (const s of (R.spots || [])) {
    s.marker.position.y = s.y0 + Math.sin(G.time * 2 + s.wx) * 0.35; s.glow.position.y = s.marker.position.y;
    if (s.glow.visible && dist2(fx, fz, s.wx, s.z) < (s.r || 9)) Adv.discover(R, s);
  }
  // Riesenrad
  if (Adv.ferris) Adv.ferris(dt);
};
Adv.restoreSky = function () { World.clouds.position.set(0, 0, 0); const rm = Game.rain.material; rm.color.set('#cfe6ff'); rm.size = 0.14; Game.snow = false; };
Adv.standUp = function () { if (Adv.ferrisStop) Adv.ferrisStop(); Game.player.person.group.visible = true; Game.standUp(); UI._actSig = ''; };
Adv.dismount = function () {
  const h = Game.horse, pl = Game.player; dismount(pl.person, h, Game.scene); pl.mode = 'walk'; Game.hs.where = 'led'; h.speed = 0; Game.ride.speed = 0;
  const s = h.heading + Math.PI / 2; pl.pos.set(h.pos.x + Math.sin(s) * 1.2, h.pos.y, h.pos.z + Math.cos(s) * 1.2); World.collide(pl.pos, 0.35);
  if (Game.rideT > 20) Game.f.sweaty = true; Game.startLead(h); Game.cam.dist = 7.5; $('ridebar').style.display = 'none'; UI._actSig = ''; Game.save();
};

// ---------- Ziel, Knöpfe, Anzeige in den anderen Welten ----------
Adv.goal = function () {
  if (!Adv.away()) return null;
  const fp = Adv.focus();
  if (Game.freeGoal) { if (dist2(fp.x, fp.z, Game.freeGoal.p.x, Game.freeGoal.p.z) < 5) Game.freeGoal = null; else return Game.freeGoal; }
  if (Adv.cur === 'chef') return Adv.chefGoal();
  const R = REGIONS[Adv.cur], d = Adv.discList(R.id), left = (R.spots || []).filter(s => !d.includes(s.id));
  if (!left.length) return { p: Adv.stations[R.id].arrive, t: '🏅 Alles entdeckt! Mit dem Zug geht es weiter 🚂' };
  let best = left[0], bd = 1e9; left.forEach(s => { const dd = dist2(fp.x, fp.z, s.wx, s.z); if (dd < bd) { bd = dd; best = s; } });
  return { p: V(best.wx, best.z), t: `🔍 Was ist dort? Folge dem Pfeil! (${d.length}/${Adv.SPOTS[R.id].length})` };
};
Adv.hud = function (gl) {
  if (Adv.cur === 'chef') return Adv.chefHud(gl);
  const R = REGIONS[Adv.cur], d = Adv.discList(R.id);
  return `<div class="goal">👉 ${gl.t}</div><div class="tl"><div>${R.icon} <b>${R.name}</b></div><div>✨ ${d.length} von ${Adv.SPOTS[R.id].length} entdeckt</div><div>🪙 ${Adv.cd().money} Taler</div>${Game.hs.where === 'ridden' || Game.hs.where === 'led' ? `<div>🐴 ${Game.horse.look.name} ist mit dabei</div>` : ''}</div><div class="free">🚉 Am Bahnhof geht's weiter oder nach Hause · 📖 Entdeckerbuch rechts</div>`;
};
Adv.actions = function () {
  const A = [], add = (icon, label, fn, cls) => A.push({ icon, label, fn, cls }); const pl = Game.player, hs = Game.hs, h = Game.horse;
  const fp = Adv.focus(), near = (v, r) => dist2(fp.x, fp.z, v.x, v.z) < r;
  if (pl.mode === 'sit' || pl.mode === 'watch') { add('🧍', Adv.ferrisOn ? 'Aussteigen' : 'Aufstehen', () => Adv.standUp(), 'pink'); return A; }
  if (pl.mode === 'ride') add('⬇️', 'Absteigen', () => Adv.dismount());
  else if (hs.where === 'led') {
    if (hs.gear.saddle && hs.gear.bridle) add('🐴', 'Aufsitzen', () => Game.mount(null, 0), 'pink');
    add('💖', `${h.look.name} streicheln`, () => Game.horseLove(h, 'pet', true));
    if (Game.has('banane')) add('🍌', 'Banane geben', () => { Game.take('banane'); Game.horseLove(h, 'treat', true); h.headTarget = 1; Game.feedT = 3; Game.feedHorse = h; });
    if (Game.has('leckerli')) add('🍎', 'Leckerli geben', () => { Game.take('leckerli'); Game.horseLove(h, 'treat', true); h.headTarget = 1; Game.feedT = 3; Game.feedHorse = h; });
  }
  if (Adv.cur === 'chef') { if (pl.mode !== 'ride') Game.doorBtn(add, fp); Adv.chefActions(add, near, fp); }
  else {
    const st = Adv.stations[Adv.cur]; if (st && (near(st.arrive, 9) || near(st.board, 9))) add('🚂', 'Mit dem Zug fahren', () => Adv.trainMenu(), 'pink');
    const W = Adv.WORLD[Adv.cur]; if (W && W.actions) W.actions(add, near, fp);
    add('📖', 'Entdeckerbuch', () => Adv.book());
  }
  add('📸', 'Foto machen', () => Game.takePhoto());
  return A;
};
// Zusätzliche Knöpfe auf dem Regenbogenhof-Gelände (Bahnhof)
Adv.mainActions = function (add) {
  const fp = Adv.focus(), P = World.P.bahnhof, B = Adv.stations.main.board; if (!P) return;
  if (dist2(fp.x, fp.z, P.x, P.z) < 9 || dist2(fp.x, fp.z, B.x, B.z) < 9) { add('🚂', 'Mit dem Zug verreisen', () => Adv.trainMenu(), 'pink'); add('📖', 'Entdeckerbuch', () => Adv.book()); }
};

// ---------- Karte in den anderen Welten ----------
Adv.regionMap = function (R) {
  if (R.mapC) return R.mapC; const S = 2.2, w = Math.round((2 * R.half + 40) * S), c = mkCanvas(w, w), x = c.getContext('2d'); R.mapS = S;
  const X = v => (v - R.cx + R.half + 20) * S, Z = v => (v + R.half + 20) * S;
  x.fillStyle = R.mapBg; x.fillRect(0, 0, w, w);
  (R.mapCircles || []).forEach(([cx, cz, r, col]) => { x.fillStyle = col; x.beginPath(); x.arc(X(cx), Z(cz), r * S, 0, 7); x.fill(); });
  (R.mapLines || []).forEach(([pts, col, wd]) => { x.save(); x.strokeStyle = col; x.lineWidth = wd * S; x.lineCap = x.lineJoin = 'round'; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(X(p[0]), Z(p[1])) : x.moveTo(X(p[0]), Z(p[1]))); x.stroke(); x.restore(); });
  (R.mapRects || []).forEach(([x1, z1, x2, z2, col]) => { x.fillStyle = col; x.fillRect(X(x1), Z(z1), (x2 - x1) * S, (z2 - z1) * S); });
  x.font = `${Math.round(9 * S)}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; (R.mapIcons || []).forEach(([e, ix, iz]) => x.fillText(e, X(ix), Z(iz)));
  R.mapC = c; return c;
};
Adv.mapXY = (R, X, Z) => [(X - R.cx + R.half + 20) * R.mapS, (Z + R.half + 20) * R.mapS];
Adv.drawSpots = function (R, x, S, ox, oz, fs) {
  const d = Adv.discList(R.id); x.font = `${fs}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  (R.spots || []).forEach(s => { const [a, b] = Adv.mapXY(R, s.wx, s.z); x.fillText(d.includes(s.id) ? s.icon : '❓', a - ox, b - oz); });
};
const _drawMini = Game.drawMini;
Game.drawMini = function () {
  if (!Adv.away()) return _drawMini();
  const R = REGIONS[Adv.cur], base = Adv.regionMap(R), cv = $('mini'), x = cv.getContext('2d'), W = cv.width, fp = Adv.focus();
  const [px, pz] = Adv.mapXY(R, fp.x, fp.z), ox = px - W / 2, oz = pz - W / 2;
  x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(W / 2, W / 2, W / 2, 0, 7); x.clip(); x.fillStyle = R.mapBg; x.fillRect(0, 0, W, W); x.drawImage(base, -ox, -oz);
  Adv.drawSpots(R, x, R.mapS, ox, oz, 16);
  if (Game.hs.where === 'led') { const [a, b] = Adv.mapXY(R, Game.horse.pos.x, Game.horse.pos.z); x.fillStyle = '#9b5cff'; x.beginPath(); x.arc(a - ox, b - oz, 5, 0, 7); x.fill(); }
  const gl = Game.curGoal; if (gl && gl.p) { const [a, b] = Adv.mapXY(R, gl.p.x, gl.p.z); x.font = '20px serif'; x.fillText('⭐', clamp(a - ox, 12, W - 12), clamp(b - oz, 12, W - 12)); }
  x.translate(W / 2, W / 2); x.rotate(-(Game.player.mode === 'ride' ? Game.horse.heading : Game.player.person.group.rotation.y) + Math.PI);
  x.fillStyle = '#ff5fa2'; x.beginPath(); x.moveTo(0, -9); x.lineTo(7, 7); x.lineTo(0, 3); x.lineTo(-7, 7); x.closePath(); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke(); x.restore();
};
const _bigMap = Game.bigMap;
Game.bigMap = function () {
  if (!Adv.away()) return _bigMap();
  const R = REGIONS[Adv.cur];
  UI.modal({ title: `🗺️ Karte: ${R.icon} ${R.name}`, wide: true, html: '<canvas id="bigmap" class="bigmap"></canvas><p class="hint">🩷 = du · ❓ = noch nicht entdeckt · ⭐ = dein Ziel · 🚉 = Bahnhof</p>', onOpen: () => {
    const base = Adv.regionMap(R), c = $('bigmap'); c.width = base.width; c.height = base.height; const x = c.getContext('2d'); x.drawImage(base, 0, 0);
    Adv.drawSpots(R, x, R.mapS, 0, 0, 26); const fp = Adv.focus(), [a, b] = Adv.mapXY(R, fp.x, fp.z);
    x.fillStyle = '#ff5fa2'; x.beginPath(); x.arc(a, b, 9, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke();
    const gl = Game.curGoal; if (gl && gl.p) { const [g1, g2] = Adv.mapXY(R, gl.p.x, gl.p.z); x.font = '28px serif'; x.fillText('⭐', g1, g2); }
  } });
};
// Phasen-Banner (Fütterungszeit …) nur zu Hause zeigen
const _applyPhase = Game.applyPhase;
Game.applyPhase = function () { _applyPhase(); if (Adv.away()) UI.banner(''); };
const _gameStart = Game.start;
Game.start = function (p, first) { Adv.cur = 'main'; if (p.pos && (p.pos.x > 1000 || !isFinite(p.pos.x))) p.pos = null; _gameStart(p, first); Adv.initHud(); };

// ======================================================================
// ===================== MEIN PONYHOF – selber Chefin sein ==============
// ======================================================================
const CHEF_WISHES = [
  { id: 'reitstunde', icon: '🏇', name: 'eine Reitstunde', price: 12, ride: true, w: 4, dur: 45 },
  { id: 'ponyreiten', icon: '🦄', name: 'Ponyreiten', price: 7, ride: true, kid: true, w: 3, dur: 35 },
  { id: 'springstunde', icon: '🚧', name: 'eine Springstunde', price: 18, ride: true, need: 'spruenge', w: 3, dur: 45 },
  { id: 'besuch', icon: '👀', name: 'mir den Hof anschauen', price: 4, w: 2 },
  { id: 'cafe', icon: '☕', name: 'Kaffee und Kuchen im Hofcafé', price: 6, need: 'cafe', w: 2 },
  { id: 'zoo', icon: '🐐', name: 'die Ziegen und Hasen streicheln', price: 5, need: 'zoo', kid: true, w: 2 },
];
const CHEF_SHOP = {
  futter: [{ id: 'heu', icon: '🌾', name: 'Heuballen', price: 2 }, { id: 'hafer', icon: '🥣', name: 'Sack Hafer', price: 3 }, { id: 'stroh', icon: '🟨', name: 'Strohballen', price: 2 }, { id: 'leckerli', icon: '🍎', name: 'Leckerli', price: 1 }],
  tiere: [{ id: 'pony', icon: '🦄', name: 'Pony', price: 60 }, { id: 'pferd', icon: '🐴', name: 'Großes Pferd', price: 100 }],
  hof: [
    { id: 'blumen', icon: '🌷', name: 'Blumenbeete', price: 10, txt: 'Die Gäste finden den Hof noch schöner' },
    { id: 'baenke', icon: '🪑', name: 'Bänke zum Zuschauen', price: 12, txt: 'Am Reitplatz und auf dem Hof' },
    { id: 'wimpel', icon: '🎏', name: 'Wimpelketten & Lichter', price: 15, txt: 'Bunt und gemütlich' },
    { id: 'brunnen', icon: '⛲', name: 'Brunnen', price: 35, txt: 'Mitten auf dem Hof' },
    { id: 'spruenge', icon: '🚧', name: 'Springhindernisse', price: 30, txt: 'Neu: Gäste wollen Springstunden (18 🪙)' },
    { id: 'zoo', icon: '🐐', name: 'Streichelzoo', price: 50, txt: 'Neu: Kinder wollen Ziegen & Hasen streicheln (5 🪙)' },
    { id: 'cafe', icon: '☕', name: 'Hofcafé', price: 60, txt: 'Neu: Gäste wollen Kaffee & Kuchen (6 🪙)' },
    { id: 'anbau', icon: '🏠', name: 'Stall-Anbau (+6 Boxen)', price: 120, txt: 'Platz für noch mehr Pferde' },
  ],
};
const GAIT_ASK = { schritt: 'Darf ich jetzt Schritt reiten? 🐾', trab: 'Darf ich jetzt traben? 💨', galopp: 'Darf ich galoppieren? ⚡', springen: 'Darf ich jetzt springen? 🚧' };
const GAIT_WORD = { schritt: 'Schritt', trab: 'traben', galopp: 'galoppieren', springen: 'springen' };
const CX = lx => REGIONS.chef.cx + lx;
function chefHorseData(look) { return { name: look.name, look, tack: randomTack(), food: 75, clean: 70, groom: 60 }; }
Adv.cd = function () {
  const p = Game.p; if (!p.chef) p.chef = { name: p.name + 's Ponyhof', money: 30, stock: { heu: 4, hafer: 4, stroh: 3, leckerli: 3 }, horses: [chefHorseData(randomLook(true)), chefHorseData(randomLook(false))], owned: {}, served: 0, happy: 0, welcomed: false };
  return p.chef;
};
Adv.rating = function () { const cd = Adv.cd(); return clamp(1 + Math.floor((Object.keys(cd.owned).length + Math.floor(cd.happy / 6)) / 2), 1, 5); };

Adv.BUILD.chef = function (R) {
  const X = CX; R.h = (lx, lz) => advEdge(R, lx, lz) + (Math.abs(lx) > 115 || Math.abs(lz) > 120 ? Math.max(0, advNoise(lx, lz)) * 1.5 * clamp((Math.max(Math.abs(lx), Math.abs(lz)) - 115) / 20, 0, 1) : 0);
  advTerrain(R, { map: TEX.grass, color: (c, lx, lz, y) => c.set('#ffffff').lerp(_tc.set('#6f9e4a'), clamp(y / 25, 0, 0.7)) });
  const grav = stdMat('#ffffff', { map: TEX.gravel, roughness: 0.95 }), sand = stdMat('#ffffff', { map: TEX.sand, roughness: 1 }), wood = stdMat('#c08a50', { map: TEX.planks });
  flat(X(-50), -50, X(50), 50, grav, 0.02); flat(X(-3.5), 50, X(3.5), 168, grav, 0.021); flat(X(3.5), 121, X(10), 131, grav, 0.022);
  advMapRect(R, X(-50), -50, X(50), 50, '#eadfc8'); advMapRect(R, X(-3.5), 50, X(3.5), 168, '#eadfc8');
  // Holztor mit dem Namen des Hofs
  { const g = new THREE.Group(); g.position.set(X(0), 0, 52); World.scene.add(g); const bm = stdMat('#9a6334', { map: TEX.planks }), dm = stdMat('#6b4220', { map: TEX.planks });
    for (const sx of [-1, 1]) { bx(0.55, 5, 0.55, bm, sx * 5, 2.5, 0, g); addCol(X(sx * 5) - 0.4, 51.6, X(sx * 5) + 0.4, 52.4); for (let k = 0; k < 12; k++) addFlower(X(sx * (5 + rand(-1, 1))), 0, 52 + rand(-1.5, -0.5), pick(FLOWER_COLS), rand(1.1, 1.4)); }
    bx(11.6, 0.5, 0.6, bm, 0, 4.8, 0, g); gableRoof(g, -6.3, -0.8, 6.3, 0.8, 5.05, 0.9, '#a8423a', bm, 'x');
    bx(4.6, 1.0, 0.06, dm, 0, 3.6, 0, g); Adv.ch.gate = g; }
  // Stall mit 6 Boxen
  const st = makeBuilding({ x1: X(-44), z1: -44, x2: X(-6), z2: -28, h: 4.2, wall: '#c8643c', roof: '#6b3a2a', roofH: 3, doors: { S: [[X(-27), X(-21)]] }, win: ['N', 'S'], zone: 'chefstall', sign: '🐴 Mein Stall', signPos: [X(-13), 3.6, -27.75], signColor: '#c8643c' });
  Adv.ch.boxes = makeBoxRow(st, X(-44), X(-6), -44, -37.5, 6, 'chef', wood).map(b => Object.assign(b, { sdx: X(-24) }));
  advMapRect(R, X(-44), -44, X(-6), -28, '#c8643c');
  // Ponystall mit 4 Boxen (gehört gleich dazu)
  { const ps = makeBuilding({ x1: X(40), z1: -76, x2: X(72), z2: -60, h: 3.8, wall: '#ffb3d1', roof: '#9b5cff', roofH: 2.6, doors: { S: [[X(53), X(59)]] }, win: ['N', 'S'], winStep: 4, sign: '🦄 Ponystall', signPos: [X(64), 3.3, -59.75], signColor: '#9b5cff' });
    Adv.ch.boxes.push(...makeBoxRow(ps, X(40), X(72), -76, -69.5, 4, 'chef', wood).map(b => Object.assign(b, { sdx: X(56), pony: true })));
    flat(X(53), -60, X(59), -50, grav, 0.022); flat(X(10), -54, X(59), -50, grav, 0.022); advMapRect(R, X(40), -76, X(72), -60, '#ffb3d1'); advMapIcon(R, '🦄', X(56), -68); advBlock(R, X(36), -80, X(76), -48); }
  // Empfang & Kasse
  const rc = makeBuilding({ x1: X(14), z1: 24, x2: X(26), z2: 36, h: 3.6, wall: '#ffd23f', roof: '#d0602a', roofH: 2, doors: { W: [[27, 31]] }, win: ['N', 'S', 'E'], winStep: 3, sign: '🛎️ Empfang & Kasse', signPos: [X(13.75), 3.1, 29], signRot: -Math.PI / 2, signW: 3.6, signColor: '#ff8c2a' });
  bx(1.0, 1.0, 3.2, stdMat('#c08a50', { map: TEX.planks }), X(17), 0.5, 29, rc); bx(1.15, 0.08, 3.4, stdMat('#ff5fa2'), X(17), 1.04, 29, rc); addCol(X(16.4), 27.4, X(17.6), 30.6);
  const reg = mesh(new THREE.BoxGeometry(0.45, 0.3, 0.45), stdMat('#3a3a48', { metalness: 0.4 }), rc, X(17), 1.25, 30); mesh(new THREE.BoxGeometry(0.4, 0.05, 0.3), stdMat('#ffd23f', { metalness: 0.6 }), reg, 0, 0.17, 0);
  Adv.ch.P = { recep: V(X(11.5), 29), pay: V(X(9), 24.5), shop: V(X(7.5), 126), arena: V(X(51), -7), stall: V(X(-24), -24), gateIn: V(X(0), 44) };
  advMapRect(R, X(14), 24, X(26), 36, '#ffd23f'); advMapIcon(R, '🛎️', X(20), 30);
  // Reitplatz
  flat(X(30), -26, X(72), 12, sand, 0.03); fenceRect(X(30), -26, X(72), 12, { h: 1.3, rails: 3, gaps: { W: [[-11, -5]] } });
  World.zones.chefArena = { x1: X(30), z1: -26, x2: X(72), z2: 12 }; Adv.ch.track = makePath(roundedRectPts(X(34), -22, X(68), 8, 4), true);
  const ps = makeSign('🟫 Reitplatz', { w: 2.6, h: 0.6, y: 1.9, border: '#ff8c2a' }); ps.position.set(X(28), 0, -13); ps.rotation.y = -Math.PI / 2; World.scene.add(ps);
  advMapRect(R, X(30), -26, X(72), 12, '#f0d29a'); advMapIcon(R, '🏇', X(51), -7);
  // Koppel, Futterlager, Misthaufen
  fenceRect(X(-104), -44, X(-60), 14, { color: '#8b5a2b', rails: 2, h: 1.4, gaps: { E: [[-20, -15]] } }); advMapRect(R, X(-104), -44, X(-60), 14, '#a8e08a'); advMapIcon(R, '🌼', X(-82), -15);
  const ks = makeSign('🌼 Koppel', { w: 2, h: 0.55, y: 1.8, border: '#3cb84a' }); ks.position.set(X(-58), 0, -22); ks.rotation.y = Math.PI / 2; World.scene.add(ks);
  for (let i = 0; i < 3; i++) Adv.critter(R, 'hase', X(-82 + rand(-15, 15)), -15 + rand(-20, 20), { r: 14, sp: 1.2, hop: true });
  const fl = makeBuilding({ x1: X(-44), z1: -20, x2: X(-32), z2: -10, h: 3.2, wall: '#e9c48a', roof: '#7b4a3a', roofH: 1.8, doors: { E: [[-17, -13]] }, win: ['S'], winStep: 3, sign: '🌾 Futterlager', signPos: [X(-31.75), 2.7, -15], signRot: Math.PI / 2, signW: 2.8 });
  for (let i = 0; i < 6; i++) { const hb = makeHayBale(i % 2 === 0); hb.position.set(X(-42.5 + (i % 3) * 1.1), 0.23 + Math.floor(i / 3) * 0.46, -18.5); fl.add(hb); } for (let i = 0; i < 3; i++) { const b = makeBarrel(['#ffd23f', '#a0643a', '#ff8c2a'][i]); b.position.set(X(-42.5 + i * 1.1), 0, -11.5); fl.add(b); }
  advMapRect(R, X(-44), -20, X(-32), -10, '#e9c48a');
  const mist = mesh(new THREE.SphereGeometry(2.6, 14, 10), stdMat('#6e4d2a', { roughness: 1 }), World.scene, X(-2), 0, -50); mist.scale.set(1, 0.5, 0.8); advBlockC(R, X(-2), -50, 3); advCol(X(-2), -50, 2.4);
  // Parkplatz der Gäste
  flat(X(8), 56, X(26), 72, stdMat('#ffffff', { map: TEX.concrete }), 0.025);
  [['#ff5fa2', 11, 64], ['#2f7dff', 16, 64], ['#3cb84a', 21, 64]].forEach(([c, x, z]) => { const car = makeCar(c); car.position.set(X(x), 0, z); World.scene.add(car); addCol(X(x) - 0.9, z - 2.1, X(x) + 0.9, z + 2.1); });
  // Landhandel zum Einkaufen
  makeBuilding({ x1: X(10), z1: 118, x2: X(28), z2: 134, h: 3.8, wall: '#7fe0c4', roof: '#2f7d5a', roofH: 2.2, doors: { W: [[124, 128]] }, win: ['N', 'S'], winStep: 3.5, sign: '🛒 Landhandel', signPos: [X(9.75), 3.2, 126], signRot: -Math.PI / 2, signW: 3, signColor: '#2f7d5a' });
  bx(1.0, 1.0, 4, stdMat('#c08a50', { map: TEX.planks }), X(15), 0.5, 126, null); addCol(X(14.4), 124, X(15.6), 128);
  const seller = new Person({ adult: true, skin: '#e8b890', hair: '#3a2a1a', hairStyle: 'kurz', shirt: '#2f7d5a', pants: '#3d5a80' }); seller.group.position.set(X(17), 0, 126); seller.group.rotation.y = -Math.PI / 2; World.scene.add(seller.group); seller.name = 'Herr Huber'; Adv.ch.seller = seller;
  for (let i = 0; i < 4; i++) { const hb = makeHayBale(i % 2); hb.position.set(X(7), 0.23 + (i >> 1) * 0.46, 118.5 + (i % 2) * 1.1); hb.rotation.y = Math.PI / 2; World.scene.add(hb); } addCol(X(6.5), 118, X(7.5), 120.2);
  advMapRect(R, X(10), 118, X(28), 134, '#7fe0c4'); advMapIcon(R, '🛒', X(19), 126);
  const ls = makeSign('🛒 Landhandel – Futter, Pferde & mehr', { w: 4.6, h: 0.6, y: 1.9, border: '#2f7d5a' }); ls.position.set(X(-5), 0, 112); ls.rotation.y = Math.PI / 2; World.scene.add(ls);
  Adv.chefMore(R, X, wood, sand, grav);
  // Bäume & Hecken
  advBlock(R, X(-110), -55, X(80), 80); advBlock(R, X(-6), 50, X(32), 170);
  for (let i = 0; i < 260; i++) { const lx = rand(-R.half + 6, R.half - 6), lz = rand(-R.half + 6, R.half - 6), x = X(lx); if (!advFree(R, x, lz, 3)) continue; addTree(x, lz, pick(['round', 'round', 'blossom', 'cone']), rand(0.8, 1.25)); }
  Adv.finishAdvTrees(); scatterFlowers(500, X(-160), -160, X(160), 160);
  Adv.ch.built = {}; const cd = Adv.cd(); Object.keys(cd.owned).forEach(id => Adv.chefUpgrade3D(id)); Adv.chefSpawnHorses(); Adv.chefGateSign();
};
// Mehr auf „Mein Ponyhof“: zweiter Reitplatz, Reithalle, Reiterstübchen, Koppeln mit Pferden, Felder, Allee und ein kleines Städtchen
Adv.chefMore = function (R, X, wood, sand, grav) {
  const C = Adv.ch;
  // --- Reitplatz 2 (ohne Hindernisse) ---
  flat(X(34), 22, X(72), 50, sand, 0.032); fenceRect(X(34), 22, X(72), 50, { h: 1.3, rails: 3, gaps: { N: [[X(38), X(44)]] } });
  World.zones.chefArena2 = { x1: X(34), z1: 22, x2: X(72), z2: 50 }; flat(X(24), 15, X(80), 19, grav, 0.024);
  { const s2 = makeSign('🟩 Reitplatz 2', { w: 2.6, h: 0.6, y: 1.9, border: '#3cb84a' }); s2.position.set(X(48), 0, 20.6); World.scene.add(s2); }
  advMapRect(R, X(34), 22, X(72), 50, '#f0d29a'); advMapIcon(R, '🟩', X(53), 36);
  // --- Reithalle ---
  flat(X(86), -34, X(136), -4, sand, 0.04, 4);
  makeBuilding({ x1: X(86), z1: -34, x2: X(136), z2: -4, h: 6.5, wall: '#f3d9a8', roof: '#3cb84a', roofH: 4, doors: { W: [[-22, -16]] }, win: ['N', 'S', 'E'], winStep: 6, doorH: 4, sign: '🏠 Reithalle', signPos: [X(85.75), 5.2, -12], signRot: -Math.PI / 2, signW: 3.6, signColor: '#3cb84a', noFloor: true });
  fenceRect(X(89), -31, X(133), -7, { h: 1.2, rails: 2, color: '#c08a50', gaps: { W: [[-22, -16]] } });
  World.zones.chefHalle = { x1: X(86), z1: -34, x2: X(136), z2: -4 }; flat(X(78), -22, X(86), -16, grav, 0.024); flat(X(76), -22, X(80), 19, grav, 0.023);
  advMapRect(R, X(86), -34, X(136), -4, '#7fd47f'); advMapRect(R, X(89), -31, X(133), -7, '#f0d29a'); advMapIcon(R, '🏠', X(111), -19); advBlock(R, X(74), -40, X(142), 22);
  // Die drei Orte für Reitstunden
  const T2 = makePath(roundedRectPts(X(38), 26, X(68), 46, 4), true), T3 = makePath(roundedRectPts(X(92), -29, X(130), -9, 4), true);
  C.arenas = [
    { id: 'platz', name: 'Reitplatz', inn: 'auf dem Reitplatz', zone: 'chefArena', track: C.track, P: V(X(51), -7), inPts: [V(X(26), -8), V(X(35), -8)], outPts: [V(X(26), -8), V(X(0), -14)], payPts: [V(X(26), -8), V(X(6), -2), V(X(7), 18)] },
    { id: 'platz2', name: 'Reitplatz 2', inn: 'auf Reitplatz 2', zone: 'chefArena2', track: T2, P: V(X(53), 36), inPts: [V(X(24), 17), V(X(41), 17), V(X(41), 27)], outPts: [V(X(41), 17), V(X(24), 17), V(X(0), -14)], payPts: [V(X(41), 17), V(X(24), 17), V(X(7), 18)] },
    { id: 'halle', name: 'Reithalle', inn: 'in der Reithalle', zone: 'chefHalle', track: T3, P: V(X(100), -19), inPts: [V(X(24), 17), V(X(78), 17), V(X(78), -19), V(X(93), -19)], outPts: [V(X(78), -19), V(X(78), 17), V(X(24), 17), V(X(0), -14)], payPts: [V(X(78), -19), V(X(78), 17), V(X(24), 17), V(X(7), 18)] },
  ];
  // --- Reiterstübchen (mit Blick auf Reitplatz 2) ---
  makeBuilding({ x1: X(12), z1: 39, x2: X(28), z2: 48, h: 3.3, wall: '#ffd6e0', roof: '#e63946', roofH: 1.8, doors: { W: [[42, 45]] }, win: ['N', 'S', 'E'], winStep: 3, sign: '🧃 Reiterstübchen', signPos: [X(11.75), 2.8, 43.5], signRot: -Math.PI / 2, signW: 3, signColor: '#ff5fa2' });
  World.makeBar(World.scene, X(20), 39.5); C.stueb = V(X(20), 41.8); advMapRect(R, X(12), 39, X(28), 48, '#ffd6e0'); advMapIcon(R, '🧃', X(20), 43.5);
  // --- Koppeln mit grasenden Pferden ---
  const kM = '#8b5a2b', kopp = [[-104, 22, -58, 62, '🌼 Koppel 2'], [-50, -104, -8, -62, '🌼 Koppel 3']];
  kopp.forEach(([x1, z1, x2, z2, n], i) => { fenceRect(X(x1), z1, X(x2), z2, { color: kM, rails: 2, h: 1.4 }); advMapRect(R, X(x1), z1, X(x2), z2, '#a8e08a'); advMapIcon(R, '🐴', X((x1 + x2) / 2), (z1 + z2) / 2); advBlock(R, X(x1) - 3, z1 - 3, X(x2) + 3, z2 + 3);
    const ks = makeSign(n, { w: 2.2, h: 0.55, y: 1.8, border: '#3cb84a' }); ks.position.set(i ? X(x2 + 1) : X(x2 + 1), 0, i ? z2 - 4 : z1 + 4); ks.rotation.y = Math.PI / 2; World.scene.add(ks);
    const sh = new THREE.Group(); sh.position.set(X(x1 + 5), 0, z1 + 5); World.scene.add(sh); for (const [a, b] of [[-2, -1.5], [2, -1.5], [-2, 1.5], [2, 1.5]]) bx(0.2, 2.6, 0.2, wood, a, 1.3, b, sh); bx(4.6, 0.2, 3.6, stdMat('#a8423a'), 0, 2.7, 0, sh); advCol(X(x1 + 5), z1 + 5, 2.4);
    const tr = bx(2, 0.6, 0.8, stdMat('#8fa0b0', { metalness: 0.4 }), X(x2 - 4), 0.3, z2 - 3); bx(1.8, 0.05, 0.6, stdMat('#ffffff', { map: TEX.water }), X(x2 - 4), 0.58, z2 - 3); });
  const graze = []; const kz = [[-104, -44, -60, 14], [-104, 22, -58, 62], [-50, -104, -8, -62]];
  kz.forEach(([x1, z1, x2, z2], k) => { for (let i = 0; i < 3; i++) { const h = new Horse(randomLook(Math.random() < 0.45), randomTack()); h.pos.set(X(rand(x1 + 6, x2 - 6)), 0, rand(z1 + 6, z2 - 6)); h.heading = rand(6.28); World.scene.add(h.group); graze.push({ h, r: [X(x1 + 4), z1 + 4, X(x2 - 4), z2 - 4], t: rand(5), tx: null }); } });
  (Adv.anims.chef = Adv.anims.chef || []).push(dt => { const fp = Adv.focus(); graze.forEach(g => { const h = g.h; if (Math.abs(h.pos.x - fp.x) > 120 || Math.abs(h.pos.z - fp.z) > 120) return;
    if (!g.tx) { h.speed = 0; h.headTarget = 1; g.t -= dt; if (g.t <= 0) { g.tx = V(rand(g.r[0], g.r[2]), rand(g.r[1], g.r[3])); } }
    else { const dx = g.tx.x - h.pos.x, dz = g.tx.z - h.pos.z, d = Math.hypot(dx, dz); if (d < 0.5) { g.tx = null; g.t = rand(5, 14); } else { h.headTarget = 0; h.heading += angDiff(h.heading, Math.atan2(dx, dz)) * Math.min(1, dt * 3); h.speed = 1.1; h.gait = 'schritt'; h.pos.x += dx / d * 1.1 * dt; h.pos.z += dz / d * 1.1 * dt; } }
    h.update(dt); }); });
  // --- Felder ---
  const fields = [[0, -112, 22, -84, 'weizen'], [24, -112, 46, -84, 'sonne'], [48, -112, 70, -84, 'mais'], [72, -112, 94, -84, 'lavendel'], [96, -112, 112, -84, 'weizen'], [-108, -112, -58, -76, 'sonne']];
  const fCol = { weizen: '#d9b44a', sonne: '#6a9a3a', mais: '#5d8f2a', lavendel: '#8a6ab0' }, stalks = { weizen: [], sonne: [], mais: [], lavendel: [] };
  fields.forEach(([x1, z1, x2, z2, k]) => { flat(X(x1), z1, X(x2), z2, stdMat(fCol[k], { map: TEX.dirt }), 0.025, 3); advMapRect(R, X(x1), z1, X(x2), z2, { weizen: '#f0d070', sonne: '#ffe94a', mais: '#7fbf4a', lavendel: '#b892ff' }[k]); advBlock(R, X(x1) - 1, z1 - 1, X(x2) + 1, z2 + 1);
    const st = k === 'sonne' ? 2.2 : k === 'mais' ? 1.8 : 1.1; for (let x = x1 + 1; x < x2 - 0.5; x += st) for (let z = z1 + 1; z < z2 - 0.5; z += st) stalks[k].push({ x: X(x + rand(-0.2, 0.2)), y: 0, z: z + rand(-0.2, 0.2), s: rand(0.85, 1.15), ry: rand(6.28) }); });
  advInst(mergeColored([[new THREE.CylinderGeometry(0.03, 0.03, 0.9, 4).translate(0, 0.45, 0), '#c9a640'], [new THREE.ConeGeometry(0.4, 0.8, 5).translate(0, 0.55, 0), '#e8c35a']]), VMAT_F(), stalks.weizen, false);
  advInst(mergeColored([[new THREE.CylinderGeometry(0.05, 0.06, 1.8, 5).translate(0, 0.9, 0), '#4f8a2a'], [new THREE.CylinderGeometry(0.42, 0.42, 0.08, 10).rotateX(1.2).translate(0, 1.85, 0.06), '#ffcf1f'], [new THREE.CylinderGeometry(0.2, 0.2, 0.1, 8).rotateX(1.2).translate(0, 1.87, 0.1), '#6b3a1a'], [new THREE.BoxGeometry(0.6, 0.04, 0.25).translate(0, 1.0, 0), '#4f9a2a']]), VMAT_F(), stalks.sonne, false);
  advInst(mergeColored([[new THREE.CylinderGeometry(0.06, 0.08, 2.2, 5).translate(0, 1.1, 0), '#5d9a2a'], [new THREE.BoxGeometry(0.9, 0.04, 0.2).rotateZ(0.5).translate(0.25, 1.2, 0), '#6aac34'], [new THREE.BoxGeometry(0.9, 0.04, 0.2).rotateZ(-0.5).translate(-0.25, 1.6, 0), '#6aac34'], [new THREE.CylinderGeometry(0.09, 0.07, 0.4, 6).translate(0.12, 1.5, 0), '#ffd84a']]), VMAT_F(), stalks.mais, false);
  advInst(mergeColored([[new THREE.IcosahedronGeometry(0.45, 0).scale(1, 0.7, 1).translate(0, 0.35, 0), '#6f8f5a'], [new THREE.ConeGeometry(0.35, 0.5, 6).translate(0, 0.85, 0), '#9b6ad8']]), VMAT_F(), stalks.lavendel, false);
  { const s3 = makeSign('🌻 Felder', { w: 2.2, h: 0.55, y: 1.8, border: '#ffd23f' }); s3.position.set(X(10), 0, -80); World.scene.add(s3); }
  // Traktor am Feldrand
  { const tg = new THREE.Group(); tg.position.set(X(-2), 0, -98); tg.rotation.y = Math.PI / 2; World.scene.add(tg); const red = stdMat('#e63946'), dk = stdMat('#26252b');
    bx(1.4, 1.0, 2.6, red, 0, 1.2, 0.2, tg); bx(1.3, 1.3, 1.2, stdMat('#a9dcff', { roughness: 0.1 }), 0, 2.3, -0.4, tg); bx(1.5, 0.12, 1.4, red, 0, 3.0, -0.4, tg);
    for (const [sx, z, r] of [[-0.85, -0.6, 0.85], [0.85, -0.6, 0.85], [-0.75, 1.2, 0.5], [0.75, 1.2, 0.5]]) mesh(new THREE.CylinderGeometry(r, r, 0.4, 14), dk, tg, sx, r, z).rotation.z = Math.PI / 2; advCol(X(-2), -98, 2); }
  // --- Allee an der Straße & Bänke ---
  for (let z = 58; z < 116; z += 9) for (const sx of [-7, 7]) if (!(sx > 0 && z > 52 && z < 76)) addTree(X(sx), z, z % 2 ? 'blossom' : 'round', rand(0.9, 1.1));
  [[X(48), 52.5, Math.PI], [X(60), 52.5, Math.PI], [X(82), 8, Math.PI / 2], [X(-56), 30, -Math.PI / 2], [X(-6), -60, Math.PI], [X(8), -48, Math.PI], [X(30), 30, Math.PI / 2]].forEach(([x, z, r]) => { const b = makeBench(pick(['#ff8c2a', '#ff5fa2', '#9b5cff', '#2f7dff', '#3cb84a'])); b.position.set(x, 0, z); b.rotation.y = r; World.scene.add(b); });
  // --- Das Städtchen „Ponytal“ ---
  Adv.chefTown(R, X, grav);
  // Besucher, die über den Hof schlendern
  const hofSpots = [V(X(4), 46), V(X(-20), 16), V(X(10), 4), V(X(24), 17), V(X(60), 17), V(X(78), 0), V(X(-30), -20), V(X(-52), 18), V(X(40), -40), V(X(20), -50)];
  for (let i = 0; i < 6; i++) Adv.addWalker(R, hofSpots, i % 3 === 0);
};
const VMAT_F = () => VMAT_F._m || (VMAT_F._m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
Adv.pickArena = function (g) {
  const C = Adv.ch, A = C.arenas; if (!A) return null; if (g.w.id === 'springstunde') return A[0];
  const busy = a => C.guests.filter(x => x !== g && x.arena === a && ['toStall', 'toArena', 'ride'].includes(x.state)).length;
  const wet = ['regen', 'gewitter', 'schnee'].includes(Game.weather.type);
  const order = wet ? [A[2], A[0], A[1]] : [A[0], A[1], A[2]];
  return order.slice().sort((a, b) => busy(a) - busy(b))[0];
};
Adv.chefTown = function (R, X, grav) {
  const street = stdMat('#ffffff', { map: TEX.concrete, color: '#d8d2c8' }), Z1 = 140, Z2 = 148;
  flat(X(-112), Z1, X(112), Z2, street, 0.026, 3); flat(X(-112), 137.5, X(112), 140, stdMat('#ffffff', { map: TEX.concrete }), 0.027, 2); flat(X(-112), 148, X(112), 150.5, stdMat('#ffffff', { map: TEX.concrete }), 0.027, 2);
  advMapRect(R, X(-112), 137.5, X(112), 150.5, '#d9cbb0'); advBlock(R, X(-116), 116, X(116), 168); advMapIcon(R, '🏘️', X(-60), 144);
  const houses = [
    // Nordseite (Türen nach Süden zur Straße)
    [-110, 122, -94, 137, '#ffe0c2', '#d0602a', '🏦 Sparkasse', 'bank'], [-90, 124, -76, 137, '#d7f5d0', '#3a8a4a', '🥐 Bäckerei'], [-72, 124, -58, 137, '#fff1b8', '#a8423a', '☕ Café Hufeisen', 'cafe'],
    [-54, 122, -36, 137, '#ffd6e0', '#9b5cff', '🍦 Eisdiele'], [-32, 124, -12, 137, '#d6ecff', '#2f7dff', '🏛️ Rathaus'],
    [34, 124, 50, 137, '#eedcff', '#e63946', '💐 Blumenladen'], [54, 124, 70, 137, '#cff6f0', '#2f7d5a', '🏇 Reitsport-Laden'], [74, 122, 92, 137, '#ffe0c2', '#6b3a2a', '📚 Bücherei'], [96, 124, 110, 137, '#fff1b8', '#d0602a', '🧸 Spielzeug'],
    // Südseite (Türen nach Norden)
    [-110, 151, -94, 163, '#d6ecff', '#a8423a', '🏠'], [-90, 151, -74, 163, '#ffd6e0', '#6b3a2a', '💊 Apotheke'], [-70, 151, -54, 163, '#d7f5d0', '#9b5cff', '🏠'], [-50, 151, -34, 163, '#fff1b8', '#2f7dff', '🍕 Pizzeria'],
    [-28, 151, -10, 163, '#eedcff', '#d0602a', '🏠'], [10, 151, 28, 163, '#ffe0c2', '#3a8a4a', '✂️ Friseur'], [32, 151, 48, 163, '#cff6f0', '#e63946', '🏠'], [52, 151, 70, 163, '#ffd6e0', '#2f7d5a', '🐾 Tierarzt'],
    [74, 151, 90, 163, '#d6ecff', '#6b3a2a', '🏠'], [94, 151, 110, 163, '#fff1b8', '#9b5cff', '🏠'],
  ];
  const C = Adv.ch;
  houses.forEach(([x1, z1, x2, z2, wall, roof, name, key]) => { const north = z2 < Z1, mid = (x1 + x2) / 2, d = [[X(mid - 1.5), X(mid + 1.5)]];
    makeBuilding({ x1: X(x1), z1, x2: X(x2), z2, h: rand(3.6, 4.6), wall, roof, roofH: rand(2, 2.8), doors: north ? { S: d } : { N: d }, win: ['N', 'S'], winStep: 3.5, trim2: pick(['#ffd23f', '#ff5fa2', '#ffffff']), sign: name.length > 2 ? name : null, signPos: [X(mid), 3.3, north ? z2 + 0.25 : z1 - 0.25], signRot: north ? 0 : Math.PI, signW: Math.min(x2 - x1 - 2, 4), signColor: roof });
    advMapRect(R, X(x1), z1, X(x2), z2, wall); if (name.length > 2) advMapIcon(R, name.split(' ')[0], X(mid), (z1 + z2) / 2);
    if (key === 'bank') C.bank = V(X(mid), z2 + 2); });
  // Café-Tische mit Sonnenschirmen vor dem Café und der Eisdiele
  for (const [x, z] of [[-70, 133.5], [-63, 133.5], [-52, 133.5], [-44, 133.5]]) { mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 14), stdMat('#ffffff'), World.scene, X(x), 0.75, z + 6); mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 6), stdMat('#888'), World.scene, X(x), 0.37, z + 6); mesh(new THREE.ConeGeometry(1.4, 0.6, 12, 1, true), stdMat(pick(['#ff5fa2', '#ffd23f', '#3cd65a', '#2f9bff']), { side: THREE.DoubleSide }), World.scene, X(x), 2.4, z + 6, false); mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), stdMat('#888'), World.scene, X(x), 1.2, z + 6, false); }
  // Bäume & Laternen
  for (let x = -106; x <= 106; x += 14) { if (Math.abs(x) < 8) continue; addTree(X(x), 139, pick(['round', 'blossom']), rand(0.6, 0.75)); const l = makeLamp(); l.position.set(X(x + 7), 0, 150); World.scene.add(l); World.lamps.push(l.bulb); }
  for (let i = 0; i < 4; i++) { const car = makeCar(pick(['#e63946', '#2f7dff', '#ffd23f', '#3cb84a', '#ff5fa2'])); const x = pick([-100, -80, 40, 60, 85, 100]) + i; car.position.set(X(x), 0, Z2 - 1.6); car.rotation.y = Math.PI / 2; World.scene.add(car); addCol(X(x) - 2.1, Z2 - 2.5, X(x) + 2.1, Z2 - 0.7); }
  const tw = makeSign('🏘️ Städtchen Ponytal', { w: 3.6, h: 0.6, y: 1.9, border: '#2f7dff' }); tw.position.set(X(-5.5), 0, 118); tw.rotation.y = Math.PI / 2; World.scene.add(tw);
  // Leute in der Stadt
  const spots = []; for (let x = -105; x <= 105; x += 15) spots.push(V(X(x), 139), V(X(x), 149.3)); spots.push(V(X(0), 112), V(X(0), 96));
  for (let i = 0; i < 12; i++) Adv.addWalker(R, spots, i % 2 === 0);
  for (let i = 0; i < 6; i++) Adv.critter(R, 'hase', X(rand(-100, 100)), rand(-160, -120), { r: 10, sp: 1.3, hop: true });
};
// Bäume, die nach dem Start dazukommen, bekommen ein eigenes InstancedMesh
Adv.finishAdvTrees = function () {
  const done = Adv._treeDone || 0; const list = World.trees.slice(done).filter(t => t.kind !== 'pond'); Adv._treeDone = World.trees.length; if (!list.length) return;
  const saved = World.trees, savedGrid = World.treeGrid; World.trees = list; World.treeGrid = new Map(); finishTrees();
  list.forEach(t => { const k = Math.floor(t.x / 10) + ',' + Math.floor(t.z / 10); if (!savedGrid.has(k)) savedGrid.set(k, []); savedGrid.get(k).push(t); });
  World.trees = saved; World.treeGrid = savedGrid;
};
Adv.chefGateSign = function () {
  const g = Adv.ch.gate; if (g.sign) { g.remove(g.sign, g.sign2); }
  const s = makeSign('🐴 ' + Adv.cd().name, { posts: false, y: 0, w: 4.4, h: 0.95, font: 70, border: '#6b4220', bg: '#f6e2bb', fg: '#5a3418' }); s.position.set(0, 3.6 - 2.0, 0.05);
  const s2 = s.clone(); s2.rotation.y = Math.PI; s2.position.z = -0.05; g.add(s, s2); g.sign = s; g.sign2 = s2;
};
Adv.chefSpawnHorses = function () {
  const C = Adv.ch, cd = Adv.cd(); C.horses.forEach(hr => hr.h.dispose()); C.horses = [];
  cd.horses.forEach((d, i) => { const box = C.boxes[i]; if (!box) return; const h = new Horse(d.look, d.tack); Game.scene.add(h.group); h.pos.copy(box.inside); h.heading = 0; World.setPlate(box, '⭐ ' + d.name, true); C.horses.push({ d, h, box, state: 'box', t: rand(4) }); });
};
Adv.chefUpgrade3D = function (id) {
  const C = Adv.ch, R = REGIONS.chef, X = CX; if (C.built[id]) return; C.built[id] = true; R.mapC = null;
  const bedCols = ['#ff3d8f', '#ffcf1f', '#8f4dff', '#ff2a2a', '#ffffff', '#ff7a14'];
  const bed = (x, z, r) => { mesh(new THREE.CylinderGeometry(r, r, 0.25, 20), stdMat('#7a5232'), World.scene, x, 0.12, z, false); for (let i = 0; i < r * r * 10; i++) { const a = rand(6.28), d = Math.sqrt(Math.random()) * (r - 0.25); addFlower(x + Math.cos(a) * d, 0.2, z + Math.sin(a) * d, pick(bedCols), rand(1.5, 2.0)); } advCol(x, z, r); };
  if (id === 'blumen') { [[-10, 12], [10, 12], [-8, 46], [8, 46], [-30, 4], [30, 20]].forEach(([x, z]) => bed(X(x), z, 1.6)); for (let x = -40; x <= -8; x += 4) for (let k = 0; k < 6; k++) addFlower(X(x + rand(-1.5, 1.5)), 0, -26.8 + rand(-0.3, 0.3), pick(bedCols), 1.3); }
  if (id === 'baenke') [[X(40), 14, Math.PI], [X(52), 14, Math.PI], [X(62), 14, Math.PI], [X(-14), 18, 0], [X(28), -30, 0]].forEach(([x, z, r]) => { const b = makeBench(pick(['#ff8c2a', '#ff5fa2', '#9b5cff', '#2f7dff'])); b.position.set(x, 0, z); b.rotation.y = r; World.scene.add(b); });
  if (id === 'wimpel') { const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute([-0.18, 0, 0, 0.18, 0, 0, 0, -0.35, 0], 3)); fg.computeVertexNormals(); const mats = FLOWER_COLS.map(c => stdMat(c, { side: THREE.DoubleSide }));
    const bunt = (x1, z1, x2, z2, y) => { const n = Math.floor(dist2(x1, z1, x2, z2) / 0.6); for (let i = 0; i < n; i++) { const t = i / n; const f = mesh(fg, mats[i % mats.length], World.scene, lerp(x1, x2, t), y - Math.sin(t * Math.PI) * 0.5, lerp(z1, z2, t), false); f.rotation.y = Math.atan2(x2 - x1, z2 - z1) + Math.PI / 2; } };
    for (const [x, z] of [[-30, -6], [30, -6], [-30, 40], [30, 40]]) bx(0.15, 4.4, 0.15, stdMat('#ffffff'), X(x), 2.2, z, null);
    bunt(X(-30), -6, X(30), -6, 4.3); bunt(X(-30), 40, X(30), 40, 4.3); bunt(X(-30), -6, X(-30), 40, 4.3); bunt(X(30), -6, X(30), 40, 4.3);
    for (const [x, z] of [[-14, 2], [14, 2], [-14, 30], [6, 40]]) { const l = makeLamp(); l.position.set(X(x), 0, z); World.scene.add(l); World.lamps.push(l.bulb); } }
  if (id === 'brunnen') { const fG = new THREE.Group(); fG.position.set(X(0), 0, 10); World.scene.add(fG); const sm = stdMat('#e6e0f5', { roughness: 0.6 });
    mesh(new THREE.CylinderGeometry(3, 3.2, 0.7, 28), sm, fG, 0, 0.35, 0); mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.1, 28), stdMat('#ffffff', { map: TEX.water, roughness: 0.1 }), fG, 0, 0.62, 0, false);
    mesh(new THREE.CylinderGeometry(0.3, 0.45, 2, 12), sm, fG, 0, 1.3, 0); mesh(new THREE.CylinderGeometry(1, 0.5, 0.3, 16), sm, fG, 0, 2.3, 0); mesh(new THREE.SphereGeometry(0.3, 12, 10), stdMat('#ff9cc7'), fG, 0, 2.7, 0); advCol(X(0), 10, 3.2);
    const drops = [], dm = new THREE.SpriteMaterial({ map: TEX.soft, color: '#bfe8ff', transparent: true, opacity: 0.8, depthWrite: false }); for (let i = 0; i < 30; i++) { const s = new THREE.Sprite(dm); s.scale.set(0.18, 0.18, 1); s.userData = { a: rand(6.28), t: rand(1) }; fG.add(s); drops.push(s); }
    (Adv.anims.chef = Adv.anims.chef || []).push(dt => drops.forEach(d => { d.userData.t += dt * 0.7; if (d.userData.t > 1) { d.userData.t = 0; d.userData.a = rand(6.28); } const u = d.userData.t, r = 0.3 + u * 2.1; d.position.set(Math.cos(d.userData.a) * r, 2.5 + u * 1.1 - u * u * 3, Math.sin(d.userData.a) * r); }));
    advMapCircle(R, X(0), 10, 3, '#6fc3ff'); }
  if (id === 'spruenge') { C.jumps = []; [['kreuz', '#ff5fa2', 44, -22], ['steil', '#2f9bff', 58, -22], ['oxer', '#3cd65a', 44, 8], ['mauer', '#ff8c2a', 58, 8]].forEach(([k, c, x, z]) => { const j = makeJump(k, c, 3.2, 0.7); j.group.position.set(X(x), 0, z); j.group.rotation.y = Math.PI / 2; World.scene.add(j.group); C.jumps.push({ x: X(x), z }); }); }
  if (id === 'cafe') { makeBuilding({ x1: X(-46), z1: 18, x2: X(-30), z2: 30, h: 3.4, wall: '#ffb3d1', roof: '#9b5cff', roofH: 1.8, doors: { E: [[22, 26]] }, win: ['N', 'S'], winStep: 3, sign: '☕ Hofcafé', signPos: [X(-29.75), 2.9, 24], signRot: Math.PI / 2, signW: 2.6 });
    World.makeBar(World.scene, X(-38), 19.2); for (const [x, z] of [[-41, 34], [-36, 34], [-31, 34]]) { mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 14), stdMat('#ffffff'), World.scene, X(x), 0.75, z); mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.75, 6), stdMat('#888'), World.scene, X(x), 0.37, z); mesh(new THREE.ConeGeometry(1.3, 0.6, 12, 1, true), stdMat(pick(['#ff5fa2', '#ffd23f', '#3cd65a']), { side: THREE.DoubleSide }), World.scene, X(x), 2.4, z, false); mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), stdMat('#888'), World.scene, X(x), 1.2, z, false); advCol(X(x), z, 0.5); }
    advMapRect(R, X(-46), 18, X(-30), 30, '#ffb3d1'); advMapIcon(R, '☕', X(-38), 24); }
  if (id === 'zoo') { fenceRect(X(-26), 30, X(-10), 46, { h: 0.9, rails: 2, color: '#f0e0c0', gaps: { E: [[36, 39]] } }); flat(X(-26), 30, X(-10), 46, stdMat('#ffffff', { map: TEX.straw }), 0.025, 3, false);
    const zs = makeSign('🐐 Streichelzoo', { w: 2.4, h: 0.55, y: 1.5, border: '#ff8c2a' }); zs.position.set(X(-9), 0, 41); zs.rotation.y = Math.PI / 2; World.scene.add(zs);
    for (let i = 0; i < 3; i++) Adv.critter(R, 'ziege', X(-18 + rand(-4, 4)), 38 + rand(-4, 4), { r: 5, sp: 0.6 }); for (let i = 0; i < 4; i++) Adv.critter(R, 'hase', X(-18 + rand(-4, 4)), 38 + rand(-4, 4), { r: 5, sp: 1.2, hop: true });
    advMapRect(R, X(-26), 30, X(-10), 46, '#f5e3a0'); advMapIcon(R, '🐐', X(-18), 38); }
  if (id === 'anbau') { const st = makeBuilding({ x1: X(-100), z1: -66, x2: X(-62), z2: -50, h: 4.2, wall: '#d0844c', roof: '#6b3a2a', roofH: 3, doors: { S: [[X(-84), X(-78)]] }, win: ['N', 'S'], sign: '🐴 Neuer Stall', signPos: [X(-70), 3.6, -49.75], signColor: '#c8643c' });
    C.boxes.push(...makeBoxRow(st, X(-100), X(-62), -66, -59.5, 6, 'chef', stdMat('#c08a50', { map: TEX.planks })).map(b => Object.assign(b, { sdx: X(-81), anbau: true })));
    flat(X(-100), -50, X(-60), -44, stdMat('#ffffff', { map: TEX.gravel }), 0.021); advMapRect(R, X(-100), -66, X(-62), -50, '#d0844c'); }
  flushFlowers();
};

// ---------- Chef-Spiel: Gäste, Reitstunden, Pferde versorgen ----------
Adv.chefWelcome = function () {
  const cd = Adv.cd(); UI.flash(`🏆 ${cd.name}`);
  if (cd.welcomed) { UI.toast(`👋 Willkommen zurück auf <b>${cd.name}</b>, Chefin ${Game.p.name}!`, 3500); return; }
  UI.modal({ title: '🏆 Dein eigener Ponyhof!', wide: true, html: `<p>Herzlichen Glückwunsch, <b>${Game.p.name}</b>! Ab heute bist du die <b>Chefin</b> von deinem eigenen Ponyhof. Wie soll er heißen?</p><div class="row"><input id="chefname" maxlength="22" value="${cd.name}"></div>
    <p>🛎️ <b>Gäste</b> kommen zum <b>Empfang</b>. Begrüße sie und gib ihnen ein Pferd für die Reitstunde.<br>🏇 Auf dem <b>Reitplatz</b> fragen die Gäste dich, was sie reiten dürfen – tippe auf den richtigen Knopf, dann gibt es <b>Trinkgeld</b>!<br>💰 Danach <b>kassierst</b> du an der Kasse.<br>🐴 Deine Pferde brauchen <b>Futter</b>, eine <b>saubere Box</b> und müssen <b>geputzt</b> werden.<br>🛒 Futter, neue Pferde und schöne Sachen für den Hof kaufst du im <b>Landhandel</b> die Straße runter.</p>`,
    buttons: [{ label: "Los geht's! 🐴", cls: 'pink', fn: () => { cd.name = ($('chefname').value.trim() || cd.name).slice(0, 22); cd.welcomed = true; Adv.chefGateSign(); Game.save(); } }] });
};
Adv.chefFreeHorses = () => Adv.ch.horses.filter(hr => hr.state === 'box');
Adv.newGuest = function () {
  const cd = Adv.cd(), C = Adv.ch; let avail = CHEF_WISHES.filter(w => !w.need || cd.owned[w.need]); if (!C.horses.length) avail = avail.filter(w => !w.ride);
  const tot = avail.reduce((s, w) => s + w.w, 0); let r = Math.random() * tot, w = avail[0]; for (const a of avail) { r -= a.w; if (r <= 0) { w = a; break; } }
  const adult = !w.kid && Math.random() < 0.35, p = new Person(randomKid(adult)); p.group.position.set(CX(rand(-1.5, 1.5)), 0, 80); Game.scene.add(p.group);
  const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: Adv.emo('🙋'), transparent: true, depthWrite: false })); icon.position.y = 2.35; icon.scale.set(0.7, 0.7, 1); p.group.add(icon);
  const g = { p, icon, name: pick(DATA.kidNames.filter(n => !C.guests.some(x => x.name === n))) || pick(DATA.kidNames), w, state: 'come', mv: { o: p, pts: [V(CX(0), 50), V(CX(5), 42)], sp: 1.6 }, t: 0, tip: 0, idx: (C.gIdx = (C.gIdx || 0) + 1) };
  C.guests.push(g); NPC.say(p.head, `${g.name}: Hallo! 👋`, 3);
};
Adv.guestIcon = (g, e) => { g.icon.visible = !!e; if (e) g.icon.material.map = Adv.emo(e); };
Adv.chefUpdate = function (dt) {
  const C = Adv.ch, cd = Adv.cd(), play = G.mode === 'play' && !UI.modalOpen;
  // Pferde: Bedürfnisse & Aussehen der Box
  C.horses.forEach(hr => {
    const d = hr.d; if (play) { d.food = Math.max(0, d.food - dt * 0.16); d.clean = Math.max(0, d.clean - dt * 0.12); d.groom = Math.max(0, d.groom - dt * 0.1); }
    const b = hr.box, tapping = Tasks.cur && Tasks.cur.kind === 'tap';
    if (!tapping) { if (d.clean < 55 && !b._dirty) { b._dirty = true; b.manure.children.forEach(m => m.visible = true); } if (d.clean >= 55) b._dirty = false; b.manure.visible = d.clean < 55; b.hay.visible = d.food > 45; }
    if (hr.state === 'box') { hr.t -= dt; if (hr.t < 0) { hr.t = rand(3, 8); hr.h.headTarget = d.food < 30 ? 0 : Math.random() < 0.45 ? 1 : 0; if (d.food < 25 && Math.random() < 0.3) NPC.say(hr.h.head, `${d.name}: Ich hab sooo Hunger! 🥺`, 3); } hr.h.speed = 0; }
    else if (hr.mv && !hr.wait) { if (hr.delay > 0) hr.delay -= dt; else if (advMove(hr.mv, dt)) { const f = hr.mv.done; hr.mv = null; f && f(); } }
    if (hr.state !== 'lesson') hr.h.update(dt);
  });
  // Gäste
  C.spawnT -= dt; const r = Adv.rating();
  if (C.spawnT <= 0 && play) { C.spawnT = Math.max(16, 46 - r * 6) + rand(0, 12); if (C.guests.length < 2 + r) Adv.newGuest(); }
  const queue = C.guests.filter(g => g.state === 'wait').sort((a, b) => a.idx - b.idx);
  C.guests.slice().forEach(g => {
    const pos = g.p.group.position;
    if (g.state === 'ride') Adv.lessonStep(g, dt);
    else if (g.mv) { if (advMove(g.mv, dt)) { const f = g.mv.done; g.mv = null; if (f) f(); } }
    if (g.state === 'come' && !g.mv) { g.state = 'wait'; Adv.guestIcon(g, '🙋'); }
    if (g.state === 'wait') {
      const i = queue.indexOf(g), q = V(CX(9), 31 + i * 2.2); if (dist2(pos.x, pos.z, q.x, q.z) > 0.3 && !g.mv) g.mv = { o: g.p, pts: [q], sp: 1.4 };
      if (!g.mv) { g.p.group.rotation.y += angDiff(g.p.group.rotation.y, Math.PI / 2) * Math.min(1, dt * 4); g.p.anim = 'idle'; }
      g.t += dt; if (g.t > 330) { NPC.say(g.p.head, `${g.name}: Schade, ich komme ein andermal wieder! 👋`, 4); Adv.guestLeave(g); }
    }
    if (g.state === 'pay' && !g.mv) { g.p.group.rotation.y += angDiff(g.p.group.rotation.y, Math.PI / 2) * Math.min(1, dt * 4); g.p.anim = 'idle'; }
    if (g.state === 'leave' && !g.mv) { Game.scene.remove(g.p.group); g.p.dispose(); C.guests.splice(C.guests.indexOf(g), 1); return; }
    if (g.state !== 'ride') g.p.update(dt);
  });
};
Adv.guestLeave = function (g) { g.state = 'leave'; Adv.guestIcon(g, null); g.mv = { o: g.p, pts: [V(CX(5), 42), V(CX(0), 50), V(CX(0), 84)], sp: 1.7 }; };
Adv.greet = function (g) {
  const w = g.w; UI.sfx('ok');
  UI.modal({ title: `👋 ${g.name} ist da!`, html: `<p><i>„Hallo! Ich bin ${g.name}. Ich möchte gerne <b>${w.name}</b> ${w.icon}!“</i></p><p>Das kostet <b>${w.price} 🪙</b>.${w.ride ? ' Such ein Pferd aus, das satt, sauber und geputzt ist – dann sind die Gäste besonders froh!' : ''}</p>`,
    buttons: [{ label: 'Ja, gerne! 😊', cls: 'pink', fn: () => { if (w.ride) { Adv.pickHorse(g); return true; } Adv.startStroll(g); } }, { label: 'Bitte kurz warten', cls: 'gray' }] });
};
Adv.pickHorse = function (g) {
  const free = Adv.chefFreeHorses(), bar = v => `<span class="nb"><i style="width:${Math.round(v)}%;background:${v > 60 ? '#3cd65a' : v > 30 ? '#ffd23f' : '#ff5f5f'}"></i></span>`;
  if (!free.length) { UI.modal({ title: '🐴 Alle Pferde sind unterwegs', html: `<p>Gerade ist kein Pferd frei. ${g.name} wartet, bis eins zurück im Stall ist.</p>` }); return; }
  UI.modal({ title: `🐴 Welches Pferd bekommt ${g.name}?`, wide: true, html: `<div class="items">${free.map((hr, i) => `<button class="item" data-hi="${i}"><span>${DATA.breeds.find(b => b.id === hr.d.look.breed).scale < 0.8 ? '🦄' : '🐴'}</span>${hr.d.name}<small>🍎 ${bar(hr.d.food)}<br>🧽 ${bar(hr.d.groom)}<br>🏠 ${bar(hr.d.clean)}</small></button>`).join('')}</div>`,
    buttons: [{ label: 'Abbrechen', cls: 'gray' }], onOpen: card => card.querySelectorAll('[data-hi]').forEach(b => b.onclick = () => { UI.closeModal(true); Adv.startRide(g, free[+b.dataset.hi]); }) });
};
Adv.startStroll = function (g) {
  const P = Adv.ch.P; g.state = 'stroll'; Adv.guestIcon(g, null); g.care = 1; const X = CX;
  const pts = g.w.id === 'cafe' ? [V(X(4), 36), V(X(-20), 38), V(X(-36), 35.2), { wait: 22, anim: 'drink' }, V(X(-20), 38), V(X(4), 28), P.pay]
    : g.w.id === 'zoo' ? [V(X(4), 36), V(X(-8), 37.5), V(X(-14), 37.5), { wait: 18, anim: 'rub' }, V(X(-8), 37.5), V(X(4), 28), P.pay]
      : [V(X(4), 20), V(X(-30), 0), V(X(-56), -12), { wait: 6 }, V(X(-30), -2), V(X(27), 14), { wait: 6 }, V(X(8), 16), P.pay];
  NPC.say(g.p.head, `${g.name}: Super, danke! 😊`, 3);
  g.mv = { o: g.p, pts, sp: 1.4, done: () => Adv.toPay(g) };
};
Adv.toPay = function (g) { g.state = 'pay'; Adv.guestIcon(g, '💰'); g.pay = Math.round(g.w.price * (0.6 + 0.4 * g.care)) + g.tip; NPC.say(g.p.head, `${g.name}: Das war toll! Wo darf ich bezahlen? 💰`, 4, '#ff5fa2'); };
Adv.startRide = function (g, hr) {
  const X = CX, sdx = hr.box.sdx; g.horse = hr; hr.state = 'out'; g.state = 'toStall'; Adv.guestIcon(g, null); const d = hr.d; g.care = (d.food + d.groom + d.clean) / 300;
  NPC.say(g.p.head, `${g.name}: Juhu, ich darf auf ${d.name} reiten! 💕`, 3.5);
  hr.h.setGear({ halter: true, saddle: true, bridle: true, pad: true });
  const outPts = hr.box.anbau ? [hr.box.door, V(sdx, -55), V(sdx, -47), V(X(-50), -47)] : hr.box.pony ? [hr.box.door, V(sdx, -64), V(sdx, -52)] : [hr.box.door, V(sdx, -33), V(sdx, -25.5)];
  const A = g.arena = Adv.pickArena(g);
  hr.mv = { o: hr.h, isH: true, pts: outPts, sp: 1.4 }; hr.delay = 0;
  const meet = outPts[outPts.length - 1]; g.mv = { o: g.p, pts: hr.box.pony ? [V(X(4), 22), V(X(0), -14), V(X(20), -50), V(meet.x - 1.5, meet.z + 1)] : [V(X(4), 22), V(meet.x + 1.5, meet.z + 2)], sp: 1.6 };
  g.wait2 = 0; g.state = 'toStall';
  const check = () => { if (!hr.mv && !g.mv && g.state === 'toStall') {
    g.state = 'toArena'; const pts = (hr.box.pony ? [V(X(20), -50)] : []).concat([V(X(0), -14)], A.inPts);
    g.mv = { o: g.p, pts: pts.map(p => p.clone()), sp: 1.5, done: () => { g.atArena = true; } }; hr.mv = { o: hr.h, isH: true, pts: pts.map(p => p.clone()), sp: 1.5, done: () => { hr.atArena = true; } }; hr.delay = 1.3;
  } };
  g.checkT = setInterval(() => { if (g.state === 'toStall') check(); else if (g.state === 'toArena' && g.atArena && hr.atArena) { clearInterval(g.checkT); Adv.beginLesson(g, hr); } else if (g.state !== 'toArena') clearInterval(g.checkT); }, 250);
};
Adv.beginLesson = function (g, hr) {
  g.state = 'ride'; hr.state = 'lesson'; g.atArena = hr.atArena = false; mount(g.p, hr.h); g.p.setHelmet(true);
  const A = g.arena; g.s = pathNearest(A.track, hr.h.pos.x, hr.h.pos.z); const other = Adv.ch.guests.find(x => x !== g && x.state === 'ride' && x.arena === A); if (other) g.s = other.s + A.track.len / 2; g.gait = g.w.id === 'springstunde' ? 'trab' : 'schritt'; g.left = g.w.dur; g.askT = 5; g.need = null; g.good = 0;
  NPC.say(g.p.head, `${g.name}: Hallo ${hr.d.name}! Los geht's! 🐴`, 3.5, '#ff5fa2'); UI.toast(`🏇 ${g.name} reitet ${A.inn}. Geh hin – ${g.name} fragt dich gleich etwas!`, 4500);
};
Adv.lessonStep = function (g, dt) {
  const hr = g.horse, h = hr.h, C = Adv.ch, A = g.arena, sp = GAIT_SPEED[g.gait] * (g.w.kid ? 0.8 : 1);
  g.s += sp * dt; const q = A.track.at(g.s); h.pos.set(q.x, 0, q.z); h.heading += angDiff(h.heading, q.h) * Math.min(1, dt * 6); h.speed = sp; h.gait = g.gait;
  if (A.id === 'platz' && C.jumps && sp > 2) for (const j of C.jumps) { const dd = dist2(q.x, q.z, j.x, j.z); if (dd < 3 && h.jumpT < 0 && g.lastJ !== j) { h.startJump(Math.max(0.6, 5.5 / sp)); g.lastJ = j; } if (g.lastJ === j && dd > 6) g.lastJ = null; }
  h.update(dt); g.p.update(dt); g.left -= dt;
  if (!g.need) { g.askT -= dt; if (g.askT <= 0) { let opts = g.w.id === 'springstunde' ? ['trab', 'galopp', 'springen'] : g.w.kid ? ['schritt', 'trab'] : ['schritt', 'trab', 'galopp']; opts = opts.filter(o => o !== g.gait); const want = pick(opts); g.need = { g: want, t: 13 }; NPC.say(g.p.head, `${g.name}: ${GAIT_ASK[want]}`, 6, '#ff5fa2'); UI._actSig = ''; } }
  else { g.need.t -= dt; if (g.need.t <= 0) { NPC.say(g.p.head, `${g.name}: Na gut, dann vielleicht später. 🙂`, 3); g.need = null; g.askT = rand(7, 10); UI._actSig = ''; } }
  if (g.left <= 0) Adv.endLesson(g);
};
Adv.command = function (cmd, A) {
  const g = Adv.ch.guests.find(x => x.state === 'ride' && x.need && (!A || x.arena === A)); if (!g) { UI.toast('Gerade fragt dich niemand etwas. Warte kurz! 🙂'); return; }
  Game.speak(pick(({ schritt: ['Und jetzt bitte im Schritt!', 'Durchparieren zum Schritt!'], trab: ['Und jetzt antraben!', 'Leichttraben, bitte!'], galopp: ['Angaloppieren und los!', 'Jetzt galoppieren!'], springen: ['Und jetzt über den Sprung!', 'Anreiten und springen!'], halt: ['Und Halt!'] })[cmd] || ['Super!']), 'f');
  if (g.need.g === cmd) { g.tip += 2; g.good++; if (cmd !== 'springen') g.gait = cmd; NPC.say(g.p.head, `${g.name}: Juhu! Danke! 😄`, 3, '#3cb84a'); UI.sfx('star'); g.need = null; g.askT = rand(8, 11); Game.sparkle(g.horse.h.pos.clone().setY(2.5)); }
  else { NPC.say(g.p.head, `${g.name}: Hmm? Ich wollte doch ${GAIT_WORD[g.need.g]}! 🤔`, 3.5); UI.sfx('click'); }
};
Adv.endLesson = function (g) {
  const hr = g.horse, h = hr.h, X = CX; dismount(g.p, h, Game.scene); g.p.setHelmet(false);
  g.p.group.position.set(h.pos.x + 1.2, 0, h.pos.z); g.need = null; UI._actSig = '';
  NPC.say(g.p.head, `${g.name}: Danke, ${hr.d.name}! Das war soo schön! 💖`, 4, '#ff5fa2');
  const d = hr.d; d.food = Math.max(0, d.food - 14); d.groom = Math.max(0, d.groom - 25); d.clean = Math.max(0, d.clean - 10);
  const A = g.arena; g.state = 'toPay'; g.mv = { o: g.p, pts: A.payPts.map(p => p.clone()).concat([Adv.ch.P.pay.clone()]), sp: 1.6, done: () => Adv.toPay(g) };
  hr.state = 'back'; const back = hr.box.anbau ? [V(X(-50), -47), V(hr.box.sdx, -47), V(hr.box.sdx, -55)] : hr.box.pony ? [V(X(20), -50), V(hr.box.sdx, -52), V(hr.box.sdx, -64)] : [V(hr.box.sdx, -25.5), V(hr.box.sdx, -33)];
  hr.mv = { o: h, isH: true, pts: A.outPts.map(p => p.clone()).concat(back, [hr.box.door, hr.box.inside]), sp: 1.4, done: () => { hr.state = 'box'; h.setGear({ halter: false, saddle: false, bridle: false, pad: false }); h.heading = 0; } }; hr.delay = 0.8;
};
Adv.collect = function (g) {
  const cd = Adv.cd(); cd.money += g.pay; cd.served++; if (g.care > 0.6 || g.good >= 2) cd.happy++;
  UI.flash(`🪙 +${g.pay} Taler`); UI.sfx('star'); for (let i = 0; i < 6; i++) setTimeout(() => Game.addFx(Adv.emo('🪙'), g.p.group.position.clone().add(V(rand(-0.4, 0.4), 0, 2)), 0.5), i * 120);
  NPC.say(g.p.head, `${g.name}: ${g.tip ? `Und ${g.tip} Taler Trinkgeld – du warst super! 😄` : 'Vielen Dank! Bis bald! 👋'}`, 4, '#3cb84a');
  UI.toast(`💰 ${g.name} bezahlt <b>${g.pay} Taler</b>${g.tip ? ` (mit ${g.tip} Trinkgeld)` : ''}. Du hast jetzt <b>${cd.money} 🪙</b>.`, 4000);
  if (g.care < 0.4) setTimeout(() => UI.toast('💡 Tipp: Wenn die Pferde satt, geputzt und die Boxen sauber sind, bezahlen die Gäste mehr!', 5000), 1500);
  if (cd.served % 3 === 0) Game.stars(1, `Schon ${cd.served} Gäste auf ${cd.name}!`); Adv.guestLeave(g); Game.save();
};
Adv.chefHorseActs = function (add, hr) {
  const d = hr.d, s = Adv.cd().stock, h = hr.h;
  add('🌾', `${d.name} füttern`, () => { if (s.heu < 1 || s.hafer < 1) { UI.toast('Kein Futter mehr! Kauf 🌾 Heu und 🥣 Hafer im Landhandel 🛒'); return; } s.heu--; s.hafer--; d.food = 100; h.headTarget = 1; hr.t = 6; Game.hearts(h); UI.sfx('neigh'); NPC.say(h.head, `${d.name}: Mmmh, lecker! Danke! 😋`, 3); Game.save(); }, d.food < 50 ? 'pink' : '');
  add('🔱', `Box von ${d.name} ausmisten`, () => { if (s.stroh < 1) { UI.toast('Kein Stroh mehr! Kauf 🟨 Stroh im Landhandel 🛒'); return; } if (d.clean > 90) { UI.toast('Die Box ist noch ganz sauber! ✨'); return; }
    const b = hr.box; b.manure.visible = true; const objs = b.manure.children.map(m => { m.visible = true; return { obj: m, onTap: () => { m.visible = false; } }; });
    Tasks.tapObjects('🔱 Box ausmisten', 'Tippe auf jeden Pferdeapfel!', objs, b.inside.clone().setY(0.3), () => { d.clean = 100; s.stroh--; b._dirty = false; Game.stars(1, `Die Box von ${d.name} ist blitzsauber! 🌾`); }); }, d.clean < 50 ? 'pink' : '');
  add('🧽', `${d.name} putzen`, () => { if (d.groom > 92) { UI.toast(`${d.name} glänzt schon! ✨`); return; } Tasks.groom(h, ['mud', 'dust', 'tangle'], `${d.name} putzen`, frac => { d.groom = Math.max(d.groom, Math.round(100 * (frac || 1))); }); }, d.groom < 50 ? 'pink' : '');
  if (s.leckerli > 0) add('🍎', `${d.name} ein Leckerli geben`, () => { s.leckerli--; Game.horseLove(h, 'treat', true); h.headTarget = 1; hr.t = 3; d.food = Math.min(100, d.food + 5); });
  add('💖', `${d.name} streicheln`, () => Game.horseLove(h, 'pet', true));
};
Adv.chefActions = function (add, near, fp) {
  const C = Adv.ch, P = C.P, cd = Adv.cd();
  if (near(P.recep, 4)) {
    C.guests.filter(g => g.state === 'pay' && !g.mv).forEach(g => add('💰', `Kassieren: ${g.name} (+${g.pay} 🪙)`, () => Adv.collect(g), 'pink'));
    const wq = C.guests.filter(g => g.state === 'wait').sort((a, b) => a.idx - b.idx)[0]; if (wq) add('👋', `${wq.name} begrüßen`, () => Adv.greet(wq), 'pink');
    add('📒', 'Hofbuch', () => Adv.hofbuch());
  }
  for (const A of (C.arenas || [])) if (World.inZone(A.zone, fp.x, fp.z, 5)) {
    const g = C.guests.find(x => x.state === 'ride' && x.need && x.arena === A), n = g && g.need.g;
    if (C.guests.some(x => x.state === 'ride' && x.arena === A)) { add('🐾', 'Schritt!', () => Adv.command('schritt', A), n === 'schritt' ? 'pink' : ''); add('💨', 'Trab!', () => Adv.command('trab', A), n === 'trab' ? 'pink' : ''); add('⚡', 'Galopp!', () => Adv.command('galopp', A), n === 'galopp' ? 'pink' : ''); if (C.jumps && A.id === 'platz') add('🚧', 'Springen!', () => Adv.command('springen', A), n === 'springen' ? 'pink' : ''); }
  }
  if (C.stueb && near(C.stueb, 4)) add('🧃', 'Etwas trinken im Reiterstübchen', () => { UI.sfx('ok'); Game.player.person.anim = 'drink'; UI.toast(`🧃 ${pick(['Kakao', 'Apfelschorle', 'Limo', 'Erdbeermilch'])} – lecker! Kurz ausruhen tut gut. 😊`); });
  if (C.bank && near(C.bank, 5)) add('🏦', 'In der Bank nachschauen', () => UI.modal({ title: '🏦 Sparkasse Ponytal', html: `<p>Frau Taler: <i>„Guten Tag, Chefin ${Game.p.name}! Auf Ihrem Konto sind <b>${cd.money} 🪙 Taler</b>. Weiter so!“</i></p>` }));
  C.horses.forEach(hr => { if (hr.state === 'box' && near(hr.box.door, 2.6)) Adv.chefHorseActs(add, hr); });
  if (near(P.shop, 5)) add('🛒', 'Landhandel: einkaufen', () => Adv.shop('futter'), 'pink');
  add('🌈', 'Zurück zum ' + GAME_TITLE, () => Adv.chefBtn());
};
Adv.chefGoal = function () {
  const C = Adv.ch, P = C.P, cd = Adv.cd(), s = cd.stock;
  const pay = C.guests.find(g => g.state === 'pay' && !g.mv); if (pay) return { p: P.recep, t: `💰 ${pay.name} möchte bezahlen – geh zur Kasse!` };
  const ride = C.guests.find(g => g.state === 'ride'); if (ride) return { p: ride.arena.P, t: `🏇 ${ride.name} reitet ${ride.arena.inn} – hör zu, was ${ride.name} dich fragt!` };
  const wait = C.guests.find(g => g.state === 'wait'); if (wait) return { p: P.recep, t: `👋 ${wait.name} wartet am Empfang!` };
  const hungry = C.horses.find(hr => hr.state === 'box' && hr.d.food < 40); if (hungry) return s.heu && s.hafer ? { p: hungry.box.door, t: `🌾 ${hungry.d.name} hat Hunger – füttern!` } : { p: P.shop, t: '🛒 Kein Futter mehr – ab in den Landhandel!' };
  const dirty = C.horses.find(hr => hr.state === 'box' && hr.d.clean < 40); if (dirty) return s.stroh ? { p: dirty.box.door, t: `🔱 Die Box von ${dirty.d.name} ausmisten` } : { p: P.shop, t: '🛒 Kein Stroh mehr – ab in den Landhandel!' };
  const shaggy = C.horses.find(hr => hr.state === 'box' && hr.d.groom < 40); if (shaggy) return { p: shaggy.box.door, t: `🧽 ${shaggy.d.name} putzen` };
  const want = CHEF_SHOP.hof.find(i => !cd.owned[i.id] && i.price + 10 <= cd.money); if (want) return { p: P.shop, t: `🛒 Du hast genug Geld für: ${want.icon} ${want.name}!` };
  return { p: null, t: '😊 Alles in Ordnung! Gleich kommen neue Gäste.' };
};
Adv.chefHud = function (gl) {
  const cd = Adv.cd(), s = cd.stock, bar = v => `<span class="nb"><i style="width:${Math.round(v)}%;background:${v > 60 ? '#3cd65a' : v > 30 ? '#ffd23f' : '#ff5f5f'}"></i></span>`;
  return `<div class="goal">👉 ${gl.t}</div><div class="tl"><div>🏆 <b>${cd.name}</b> ${'⭐'.repeat(Adv.rating())}</div><div>🪙 <b>${cd.money}</b> Taler · 👥 ${cd.served} Gäste</div>
    ${Adv.ch.horses.map(hr => `<div class="hrow">${hr.d.name.slice(0, 10)} 🍎${bar(hr.d.food)} 🧽${bar(hr.d.groom)} 🏠${bar(hr.d.clean)}</div>`).join('')}
    <div>📦 🌾${s.heu} 🥣${s.hafer} 🟨${s.stroh} 🍎${s.leckerli}</div></div><div class="free">🛎️ Empfang · 🏇 Reitplätze & Halle · 🛒 Landhandel & 🏘️ Städtchen die Straße runter</div>`;
};
Adv.hofbuch = function () {
  const cd = Adv.cd();
  UI.modal({ title: `📒 Hofbuch: ${cd.name}`, wide: true, html: `<p>⭐ Hof-Sterne: <b>${'⭐'.repeat(Adv.rating())}</b> (mehr Sterne = mehr Gäste!)<br>🪙 Taler: <b>${cd.money}</b><br>👥 Gäste insgesamt: <b>${cd.served}</b> · 😄 davon richtig glücklich: <b>${cd.happy}</b><br>🐴 Pferde: <b>${cd.horses.map(d => d.name).join(', ')}</b><br>🏡 Gekauft: ${CHEF_SHOP.hof.filter(i => cd.owned[i.id]).map(i => i.icon + ' ' + i.name).join(', ') || 'noch nichts'}</p><p class="hint">Tipp: Mehr Sterne bekommst du durch Sachen aus dem Landhandel und glückliche Gäste.</p>` });
};
Adv.shop = function (tab) {
  const cd = Adv.cd(), s = cd.stock, C = Adv.ch;
  const tabs = [['futter', '🌾 Futter'], ['tiere', '🐴 Pferde'], ['hof', '🏡 Für den Hof']].map(([k, n]) => `<button class="btn small ${k === tab ? 'pink' : 'gray'}" data-tab="${k}">${n}</button>`).join(' ');
  let body = '';
  if (tab === 'futter') body = CHEF_SHOP.futter.map(i => `<div class="shoprow"><span>${i.icon} <b>${i.name}</b> · ${i.price} 🪙 <small>(du hast ${s[i.id]})</small></span><span><button class="btn small" data-buy="${i.id}" data-n="1">+1</button> <button class="btn small pink" data-buy="${i.id}" data-n="5">+5</button></span></div>`).join('');
  if (tab === 'tiere') body = `<p>Freie Boxen: <b>${C.boxes.length - cd.horses.length}</b> von ${C.boxes.length}</p>` + CHEF_SHOP.tiere.map(i => `<div class="shoprow"><span>${i.icon} <b>${i.name}</b> · ${i.price} 🪙</span><span><button class="btn small pink" data-horse="${i.id}">Kaufen</button></span></div>`).join('');
  if (tab === 'hof') body = CHEF_SHOP.hof.map(i => `<div class="shoprow"><span>${i.icon} <b>${i.name}</b> · ${i.price} 🪙<br><small>${i.txt}</small></span><span>${cd.owned[i.id] ? '✅' : `<button class="btn small pink" data-up="${i.id}">Kaufen</button>`}</span></div>`).join('');
  UI.modal({ title: '🛒 Landhandel Huber', wide: true, html: `<p>Herr Huber: <i>„Grüß dich, Chefin! Was darf's sein?“</i> · Du hast <b>${cd.money} 🪙</b></p><div class="row">${tabs}</div>${body}`, buttons: [{ label: 'Fertig', cls: 'gray' }],
    onOpen: card => {
      card.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => Adv.shop(b.dataset.tab));
      card.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const it = CHEF_SHOP.futter.find(x => x.id === b.dataset.buy), n = +b.dataset.n; if (cd.money < it.price * n) { UI.toast('Dafür reicht dein Geld noch nicht. 🪙 Verdiene mehr mit Reitstunden!'); return; } cd.money -= it.price * n; s[it.id] += n; UI.sfx('ok'); Adv.shop('futter'); });
      card.querySelectorAll('[data-horse]').forEach(b => b.onclick = () => { const it = CHEF_SHOP.tiere.find(x => x.id === b.dataset.horse); if (cd.horses.length >= C.boxes.length) { UI.toast('Alle Boxen sind voll! Kauf erst den 🏠 Stall-Anbau.'); return; } if (cd.money < it.price) { UI.toast('Dafür reicht dein Geld noch nicht. 🪙'); return; } Adv.buyHorse(it); });
      card.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const it = CHEF_SHOP.hof.find(x => x.id === b.dataset.up); if (cd.money < it.price) { UI.toast('Dafür reicht dein Geld noch nicht. 🪙'); return; } cd.money -= it.price; cd.owned[it.id] = true; Adv.chefUpgrade3D(it.id); UI.sfx('star'); UI.flash(`${it.icon} ${it.name}!`); Game.stars(2, `Neu auf ${cd.name}: ${it.name}`); Adv.shop('hof'); });
    } });
};
Adv.buyHorse = function (it) {
  const look = randomLook(it.id === 'pony'), br = DATA.breeds.find(b => b.id === look.breed);
  UI.modal({ title: `${it.icon} Ein neues ${it.id === 'pony' ? 'Pony' : 'Pferd'}!`, html: `<p>Ein wunderschöner <b>${br.name}</b>! Wie soll es heißen?</p><div class="row"><input id="nhname" maxlength="16" value="${look.name}"><button class="btn small" id="nhr">🎲</button></div>`,
    onOpen: () => { $('nhr').onclick = () => $('nhname').value = pick(DATA.horseNames); },
    buttons: [{ label: `Kaufen (${it.price} 🪙)`, cls: 'pink', fn: () => { const cd = Adv.cd(); look.name = $('nhname').value.trim() || look.name; cd.money -= it.price; cd.horses.push(chefHorseData(look)); Adv.chefSpawnHorses(); UI.flash(`🎉 ${look.name}!`); Game.stars(3, `${look.name} wohnt jetzt auf ${cd.name}!`); Game.save(); } }, { label: 'Doch nicht', cls: 'gray' }] });
};
// Knopf unten links: „Mein Ponyhof“
Adv.chefBtn = function () {
  if (G.mode !== 'play' || UI.modalOpen || Tasks.cur) { UI.toast('Mach erst fertig, was du gerade tust 🙂'); return; }
  if (Adv.cur === 'chef') { if (Adv.ch.guests.some(g => g.state === 'ride')) { UI.toast('Warte noch, bis die Reitstunde vorbei ist! 🏇'); return; } Adv.fadeTo(`🌈<br>Zurück zum ${GAME_TITLE}`, () => Adv.go('main', Adv.homePos || World.P.spawn, Math.PI), () => UI.toast(`🏡 ${Game.horse.look.name} hat dich schon vermisst!`)); return; }
  if (Adv.away()) { UI.toast('Fahr erst mit dem Zug nach Hause 🚂'); return; }
  const hs = Game.hs; if (hs.where === 'ridden' || hs.where === 'led' || Game.player.mode === 'ride') { UI.toast(`Bring ${Game.horse.look.name} erst in die Box, auf die Koppel oder binde es an – dein Ponyhof hat eigene Pferde! 🐴`, 4500); return; }
  if (!Adv.canLeave()) return; if (Game.player.mode === 'sit' || Game.player.mode === 'watch') Adv.standUp();
  Adv.fadeTo('🏆<br>Ab zu deinem eigenen Ponyhof!<br><small>Heute bist du die Chefin!</small>', () => Adv.go('chef', V(CX(0), 44), Math.PI), () => Adv.chefWelcome());
};
Adv.initHud = function () {
  if (!$('bChef')) { const b = document.createElement('button'); b.id = 'bChef'; b.onclick = () => { UI.sfx('click'); Adv.chefBtn(); }; $('hud').appendChild(b); }
  if (!$('tMoney')) { const s = document.createElement('span'); s.className = 'pill gold'; s.id = 'tMoney'; $('tStars').after(s); }
  Adv.updateChefBtn();
};
Adv.updateChefBtn = function () {
  const b = $('bChef'); if (!b) return; b.style.display = Adv.cur === 'main' || Adv.cur === 'chef' ? '' : 'none';
  b.innerHTML = Adv.cur === 'chef' ? '<span>🌈</span><b>Zurück</b>' : '<span>🏆</span><b>Mein Hof</b>';
};
const _updateHUD = Game.updateHUD;
Game.updateHUD = function () { _updateHUD(); const m = $('tMoney'); if (m) m.textContent = `🪙 ${Adv.cd().money}`; };
