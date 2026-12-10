'use strict';
// ===== Alltag: Zuhause in Lindenau, Familie, Border Collie, Schule, Fahrrad, Tagesablauf – und Außenboxen am Hof =====
DATA.hairStyles.push({ id: 'offen', name: 'Schulterlang offen' });
PHASES.zuhause = { start: 6, end: 23.9, name: 'Morgen' };
const PHASES_ORIG = JSON.parse(JSON.stringify(PHASES));
REGIONS.heim = { id: 'heim', cx: 9500, half: 190, name: 'Lindenau', icon: '🏡', the: 'nach Hause', inn: 'zu Hause', mapBg: '#8fd46f' };
Adv.SPOTS.heim = [];
const Heim = { fam: [], dog: null, bike: null, t: 0 };
const HX = lx => REGIONS.heim.cx + lx;
// Grundriss des Hauses (Weltkoordinaten-Versatz in der Region)
const HOUSE = { x1: -30, z1: -48, x2: -2, z2: -30 };

// ---------------------------------------------------------------
// 1) Außenboxen am Regenbogenhof mit Abschwitzdecken über den Türen
// ---------------------------------------------------------------
const _worldBuildA = World.build;
World.build = function (scene) {
  _worldBuildA(scene);
  World.outHorses = [];
  const g = new THREE.Group(); scene.add(g);
  const wood = stdMat('#8a5a32', { map: TEX.planks, roughness: 0.85 }), dark = stdMat('#5a3a20', { map: TEX.planks, roughness: 0.9 }), white = stdMat('#efe9df', { roughness: 0.9 });
  const roofM = stdMat('#5b4a42', { roughness: 0.8 }), metal = stdMat('#3a3a3e', { metalness: 0.6, roughness: 0.4 });
  const x0 = 63.4, x1 = 67.4, n = 4, w = 3.6, zs = -33;
  bx(0.25, 3.0, n * w, white, x0, 1.5, zs + n * w / 2, g); addCol(x0 - 0.2, zs, x0 + 0.2, zs + n * w);
  for (let i = 0; i <= n; i++) { const z = zs + i * w; bx(x1 - x0, 2.6, 0.18, white, (x0 + x1) / 2, 1.3, z, g); addCol(x0, z - 0.1, x1, z + 0.1); }
  // Pultdach mit Überstand
  const roof = bx(x1 - x0 + 2.2, 0.16, n * w + 0.6, roofM, (x0 + x1) / 2 + 0.7, 3.25, zs + n * w / 2, g); roof.rotation.z = -0.16;
  for (let i = 0; i <= n; i++) bx(0.16, 3.0, 0.16, wood, x1 + 1.3, 1.5, zs + i * w, g);
  flat(x0, zs, x1 + 1.8, zs + n * w, stdMat('#ffffff', { map: TEX.concrete }), 0.03);
  const coolers = ['#24365e', '#6b1f2a', '#1f4a3a', '#3a3a44'];
  for (let i = 0; i < n; i++) {
    const zc = zs + i * w + w / 2;
    // Stroh drinnen, Rückwand mit Futtertrog
    flat(x0 + 0.1, zc - w / 2 + 0.1, x1, zc + w / 2 - 0.1, stdMat('#ffffff', { map: TEX.straw }), 0.05);
    bx(0.5, 0.35, 0.9, metal, x0 + 0.4, 0.9, zc + 1.0, g);
    // Tür: unten geschlossen, oben offen (Pferd schaut raus), mit Gitter an den Seiten
    bx(0.12, 1.35, w - 0.2, dark, x1, 0.68, zc, g); addCol(x1 - 0.1, zc - w / 2, x1 + 0.1, zc + w / 2);
    for (const s of [-1, 1]) bx(0.12, 1.25, 0.6, wood, x1, 2.0, zc + s * (w / 2 - 0.4), g);
    bx(0.14, 0.12, w - 0.1, wood, x1, 2.62, zc, g);
    // Abschwitzdecke über der unteren Tür (Fleece mit Kordel)
    const cm = stdMat(coolers[i], { roughness: 1 });
    const cl = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 1.7, 1, 8, 8), cm); cl.position.set(x1 + 0.12, 1.02, zc - 0.3); cl.castShadow = true; g.add(cl);
    { const p = cl.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k), z = p.getZ(k); p.setX(k, p.getX(k) + Math.sin(z * 6) * 0.03 + (0.45 - y) * 0.06); } cl.geometry.computeVertexNormals(); }
    bx(0.07, 0.04, 1.7, stdMat('#d8c08a'), x1 + 0.16, 0.6, zc - 0.3, g);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 1.7, 1, 4, 6), cm); back.position.set(x1 - 0.12, 1.15, zc - 0.3); g.add(back);
    // Namensschild & Halfterhaken
    const look = randomLook(false); const sign = makeSign(look.name, { posts: false, y: 0, w: 1.0, h: 0.28, border: '#8a5a32', bg: '#f6e2bb', fg: '#5a3418' }); sign.position.set(x1 + 0.08, 2.85, zc); sign.rotation.y = Math.PI / 2; g.add(sign);
    mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12), metal, g, x1 + 0.1, 1.55, zc + 1.2, false).rotation.y = Math.PI / 2;
    // Pferd in der Box, Kopf über der Tür
    const h = new Horse(look, randomTack()); h.group.position.set(x1 - 1.55 * (h.S || 1), 0, zc); h.heading = Math.PI / 2; scene.add(h.group);
    World.outHorses.push({ h, t: rand(10), look: rand(-0.4, 0.4) });
  }
  const s = makeSign('🐴 Außenboxen', { w: 2.4, h: 0.55, y: 1.9, border: '#8a5a32' }); s.position.set(x1 + 2.4, 0, zs - 1.2); s.rotation.y = Math.PI / 2; scene.add(s);
  // Fahrradständer am Hoftor
  World.P.bikeRack = V(8.5, 47);
  const rack = new THREE.Group(); rack.position.set(8.5, 0, 47.5); scene.add(rack);
  for (let k = 0; k < 4; k++) mesh(new THREE.TorusGeometry(0.4, 0.03, 6, 16, Math.PI), metal, rack, -1.2 + k * 0.8, 0, 0, false);
  const pb = makeBike('#2f6fd8'); pb.position.set(-1.2, 0, 0.05); pb.rotation.y = Math.PI / 2; rack.add(pb); World.parkedBike = pb; pb.visible = false;
};
const _worldUpdateA = World.update;
World.update = function (dt, t, px, pz) {
  _worldUpdateA(dt, t, px, pz);
  (World.outHorses || []).forEach(o => { if (dist2(px, pz, o.h.pos.x, o.h.pos.z) > 70) return; o.t -= dt; if (o.t < 0) { o.t = rand(3, 9); o.h.headTarget = Math.random() < 0.25 ? 0.6 : 0; } o.h.update(dt); });
};

// ---------------------------------------------------------------
// 2) Fahrrad
// ---------------------------------------------------------------
function makeBike(color) {
  const g = new THREE.Group(); const frame = stdMat(color, { metalness: 0.4, roughness: 0.35 }), tire = stdMat('#1a1a1c', { roughness: 0.9 }), chrome = stdMat('#c8c8cc', { metalness: 0.9, roughness: 0.2 });
  const wheels = [];
  for (const z of [-0.52, 0.52]) { const w = new THREE.Group(); w.position.set(0, 0.34, z); g.add(w); const t = mesh(new THREE.TorusGeometry(0.31, 0.035, 8, 28), tire, w); t.rotation.y = Math.PI / 2; for (let k = 0; k < 8; k++) { const sp = mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.6, 4), chrome, w, 0, 0, 0, false); sp.rotation.x = k * Math.PI / 8; } wheels.push(w); }
  const tube = (a, b, r = 0.022, m = frame) => { const d = b.clone().sub(a); const c = mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m, g); c.position.copy(a).add(b).multiplyScalar(0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return c; };
  const P = (y, z) => new THREE.Vector3(0, y, z);
  const crank = P(0.36, -0.02), seat = P(0.78, -0.18), head = P(0.86, 0.38), rear = P(0.34, -0.52), front = P(0.34, 0.52);
  tube(crank, seat); tube(seat, rear, 0.016); tube(crank, rear, 0.016); tube(crank, head, 0.024); tube(P(0.72, -0.12), head, 0.02); tube(head, front, 0.02, chrome); tube(head, P(1.0, 0.34), 0.02, chrome);
  const bar = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.56, 8), chrome, g, 0, 1.0, 0.32); bar.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.11, 8), stdMat('#26252b'), g, s * 0.26, 1.0, 0.32).rotation.z = Math.PI / 2;
  tube(seat, P(0.86, -0.2), 0.016, chrome); const sad = mesh(new THREE.CapsuleGeometry(0.06, 0.14, 4, 8), stdMat('#26252b', { roughness: 0.6 }), g, 0, 0.88, -0.2); sad.rotation.x = Math.PI / 2; sad.scale.set(1, 1, 0.45);
  mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 16), chrome, g, 0.04, 0.36, -0.02).rotation.y = Math.PI / 2;
  const basket = mesh(new THREE.BoxGeometry(0.34, 0.22, 0.26), stdMat('#c49a5a', { map: TEX.straw }), g, 0, 0.88, 0.58);
  mesh(new THREE.BoxGeometry(0.1, 0.03, 0.62), frame, g, 0, 0.62, -0.42).rotation.x = -0.05; // Schutzblech
  g.userData.wheels = wheels; return g;
}
// Spieler aufs Rad / vom Rad
Heim.mountBike = function () {
  const pl = Game.player; if (pl.bike) return; if (Game.hs.where === 'led' || Game.hs.where === 'ridden') { UI.toast('Erst das Pferd versorgen 🙂'); return; }
  const b = makeBike(Game.p.bikeColor || '#2f6fd8'); b.position.set(0, 0, 0.02); pl.person.group.add(b); pl.bike = b; Heim.bikeObj = b;
  if (World.parkedBike) World.parkedBike.visible = false; UI.sfx('click'); UI._actSig = '';
};
Heim.dismountBike = function (park) {
  const pl = Game.player; if (!pl.bike) return; pl.person.group.remove(pl.bike); pl.bike = null; pl.person.anim = 'idle';
  if (park && World.parkedBike) World.parkedBike.visible = true; UI._actSig = '';
};

// Radfahren: Beine treten, Hände am Lenker
const _personUpdA = Person.prototype.update;
Person.prototype.update = function (dt) {
  _personUpdA.call(this, dt);
  if (Game.player && this === Game.player.person && Game.player.bike) {
    const sp = this.speed || 0, L = this.legs, A = this.arms; this.pedal = (this.pedal || 0) + dt * (sp > 0.2 ? 2 + sp * 0.9 : 0);
    for (let i = 0; i < 2; i++) { const ph = this.pedal + i * Math.PI; L[i].hip.rotation.x = -1.05 + Math.sin(ph) * 0.38; L[i].hip.rotation.z = 0; L[i].knee.rotation.x = 1.25 + Math.cos(ph) * 0.42; A[i].sh.rotation.x = -0.95; A[i].sh.rotation.z = (i ? -1 : 1) * 0.12; A[i].el.rotation.x = -0.35; }
    this.group.position.y = Math.max(this.group.position.y, 0.06);
    const w = Game.player.bike.userData.wheels; w.forEach(q => q.rotation.x += dt * sp / 0.34);
  }
};

// ---------------------------------------------------------------
// 3) Lindenau: Straßen, Häuser, Schule – und unser Haus
// ---------------------------------------------------------------
Adv.WORLD.heim = {
  tint: { top: '#5ea9f5', bottom: '#e3edf3', far: 330, near: 100, k: 0.45 },
  build(R) {
    const X = HX; R.h = (lx, lz) => advEdge(R, lx, lz);
    advTerrain(R, { map: TEX.grass, color: (c, lx, lz, y) => { c.set('#7fb85e'); if (y > 2) c.lerp(_tc.set('#6a9a50'), clamp(y / 20, 0, 1)); } });
    const road = stdMat('#55585f', { map: TEX.concrete, roughness: 0.9 }), walk = stdMat('#c9c4bb', { map: TEX.concrete, roughness: 0.95 }), grass2 = stdMat('#ffffff', { map: TEX.grass });
    // Hauptstraße (Ost–West) und Querstraße
    flat(X(-185), -5, X(185), 5, road, 0.03, 4, false); flat(X(-185), -7.5, X(185), -5, walk, 0.035, 4, false); flat(X(-185), 5, X(185), 7.5, walk, 0.035, 4, false);
    flat(X(40), -120, X(50), -7.5, road, 0.031, 4, false); flat(X(37.5), -120, X(40), -7.5, walk, 0.036, 4, false); flat(X(50), -120, X(52.5), -7.5, walk, 0.036, 4, false);
    advMapRect(R, X(-185), -7.5, X(185), 7.5, '#8a8d96'); advMapRect(R, X(37.5), -120, X(52.5), -7.5, '#8a8d96');
    const dash = []; for (let t = -180; t < 180; t += 6) dash.push({ x: X(t), y: 0.05, z: 0, sx: 2.4, sy: 1, sz: 0.18 }); advInst(new THREE.BoxGeometry(1, 0.02, 1), stdMat('#f2f2f2'), dash, false);
    // Radweg Richtung Reitstall (Osten)
    flat(X(60), 8, X(185), 11, stdMat('#b8664a', { map: TEX.concrete }), 0.036, 4, false); advMapRect(R, X(60), 8, X(185), 11, '#c9785a');
    Heim.toStable = V(X(176), 9.5); advSign('🐴 Radweg zum Reitstall →', X(172), 13, -Math.PI / 2, '#3cb84a');
    // Nachbarhäuser
    const houseCols = ['#efe4d2', '#f3d9c4', '#dfe8ee', '#f0ead8', '#e9dccf', '#d9e4d4'], roofs = ['#8a3b2e', '#5b4a42', '#3a4652', '#9a4a32'];
    const houseAt = (cx, cz, w, d, face) => {
      const g = new THREE.Group(); g.position.set(X(cx), 0, cz); g.rotation.y = face; World.scene.add(g);
      const wm = stdMat(pick(houseCols), { map: TEX.concrete, roughness: 0.95 }), trim = stdMat('#ffffff');
      bx(w, 5.6, d, wm, 0, 2.8, 0, g); const rf = stdMat(pick(roofs), { roughness: 0.8 });
      for (const s of [-1, 1]) { const r = bx(w + 0.6, 0.2, d / 2 / Math.cos(0.6) + 0.5, rf, 0, 5.6 + Math.tan(0.6) * d / 4, s * d / 4, g); r.rotation.x = s * 0.6; }
      const gab = new THREE.Shape(); gab.moveTo(-d / 2, 0); gab.lineTo(d / 2, 0); gab.lineTo(0, Math.tan(0.6) * d / 2); gab.lineTo(-d / 2, 0);
      for (const s of [-1, 1]) { const m = mesh(new THREE.ShapeGeometry(gab), wm, g, s * w / 2, 5.6, 0); m.rotation.y = s * Math.PI / 2; m.material = wm.clone(); m.material.side = THREE.DoubleSide; }
      const glass = stdMat('#6f8fa8', { roughness: 0.15, metalness: 0.4 });
      for (const fy of [1.6, 4.2]) for (let k = -1; k <= 1; k++) { if (fy < 2 && k === 0) continue; bx(1.1, 1.2, 0.12, trim, k * w / 3.2, fy, d / 2 + 0.02, g); bx(0.9, 1.0, 0.14, glass, k * w / 3.2, fy, d / 2 + 0.03, g); }
      bx(1.2, 2.3, 0.14, stdMat(pick(['#7a4a2a', '#2f5d8a', '#2f6a4a', '#8a2f3a'])), 0, 1.15, d / 2 + 0.03, g);
      // Vorgarten mit Hecke
      bx(w + 2, 0.9, 0.8, stdMat('#3f7a3a', { roughness: 1 }), 0, 0.45, d / 2 + 4.2, g);
      const wx = X(cx), hw = (Math.abs(Math.sin(face)) > 0.5 ? d : w) / 2 + 0.3, hd = (Math.abs(Math.sin(face)) > 0.5 ? w : d) / 2 + 0.3; addCol(wx - hw, cz - hd, wx + hw, cz + hd); advMapRect(R, wx - hw, cz - hd, wx + hw, cz + hd, '#c8b8a8');
    };
    [[-120, -22, 12, 9, 0], [-95, -22, 10, 9, 0], [-70, 22, 12, 10, Math.PI], [-95, 22, 11, 9, Math.PI], [-120, 22, 12, 9, Math.PI], [20, 22, 11, 10, Math.PI], [-10, 22, 12, 9, Math.PI], [-45, 24, 10, 10, Math.PI],
      [85, -22, 12, 9, 0], [110, -22, 10, 10, 0], [135, -22, 12, 9, 0], [100, 30, 11, 10, Math.PI], [125, 30, 12, 9, Math.PI], [70, -60, 10, 9, -Math.PI / 2], [70, -85, 11, 10, -Math.PI / 2], [22, -70, 12, 9, Math.PI / 2]].forEach(a => houseAt(...a));
    // Bäume an der Straße & im Park
    const trees = []; for (let t = -175; t < 175; t += 14) { if (Math.abs(t - 45) < 10 || Math.abs(t + 16) < 9) continue; for (const s of [-1, 1]) { const x = X(t), z = s * 9.5; trees.push({ x, y: 0, z, s: rand(0.75, 0.95), ry: rand(6.28) }); advCol(x, z, 0.35); } }
    for (let i = 0; i < 40; i++) { const lx = rand(-170, 170), lz = rand(40, 170); trees.push({ x: X(lx), y: 0, z: lz, s: rand(0.9, 1.5), ry: rand(6.28) }); advCol(X(lx), lz, 0.5); }
    advInst(GEO.round(), VMAT, trees);
    for (let t = -170; t < 170; t += 28) for (const s of [-1, 1]) { const l = makeLamp(); l.position.set(X(t + 7), 0, s * 8.2); World.scene.add(l); }
    // Schule: großes Backsteingebäude mit Schulhof
    { const g = new THREE.Group(); g.position.set(X(100), 0, -70); World.scene.add(g);
      const brick = stdMat('#b5654a', { map: TEX.concrete, roughness: 0.95 }), trim = stdMat('#efe9df'), glass = stdMat('#6f8fa8', { roughness: 0.15, metalness: 0.4 });
      bx(44, 9, 16, brick, 0, 4.5, 0, g); bx(45, 0.6, 17, stdMat('#5b5550'), 0, 9.2, 0, g);
      for (const fy of [2, 5.6]) for (let k = -20; k <= 20; k += 3.2) { if (fy < 3 && Math.abs(k) < 3) continue; bx(2.2, 1.9, 0.14, trim, k, fy + 0.6, 8.02, g); bx(1.9, 1.6, 0.16, glass, k, fy + 0.6, 8.04, g); }
      bx(4.2, 3.2, 0.3, stdMat('#2f5d8a'), 0, 1.6, 8.05, g); bx(5, 0.3, 1.6, trim, 0, 3.4, 8.8, g);
      const sg = makeSign('🏫 Grundschule Lindenau', { posts: false, y: 0, w: 5.5, h: 0.9, border: '#2f5d8a' }); sg.position.set(0, 4.6, 8.2); g.add(sg);
      addCol(X(78), -78.3, X(122), -61.7); advMapRect(R, X(78), -78, X(122), -62, '#b5654a'); advMapIcon(R, '🏫', X(100), -70);
      flat(X(70), -61.7, X(130), -40, walk, 0.034, 4, false); advMapRect(R, X(70), -61.7, X(130), -40, '#d8d2c8');
      for (let k = 0; k < 2; k++) { const b = makeBench('#2f7dff'); b.position.set(X(85 + k * 30), 0, -45); b.rotation.y = Math.PI; World.scene.add(b); }
      // Fahrradständer
      for (let k = 0; k < 6; k++) mesh(new THREE.TorusGeometry(0.4, 0.03, 6, 16, Math.PI), stdMat('#3a3a3e', { metalness: 0.6 }), World.scene, X(116 + k * 0.8 - 2), 0, -52, false);
      Heim.school = V(X(100), -58.5); }
    // Bäckerei & kleiner Laden an der Ecke
    { const g = new THREE.Group(); g.position.set(X(55), 0, 22); g.rotation.y = Math.PI; World.scene.add(g); const wm = stdMat('#f3e2c4', { map: TEX.concrete });
      bx(10, 4.4, 8, wm, 0, 2.2, 0, g); bx(10.6, 0.3, 8.6, stdMat('#7a4a2a'), 0, 4.5, 0, g); bx(8, 1.8, 0.14, stdMat('#6f8fa8', { roughness: 0.1, metalness: 0.4 }), 0, 1.6, 4.03, g);
      const aw = bx(9, 0.12, 1.6, stdMat('#c43a3a'), 0, 3.2, 4.7, g); aw.rotation.x = 0.3; const s = makeSign('🥨 Bäckerei Sommer', { posts: false, y: 0, w: 3.6, h: 0.7, border: '#c43a3a' }); s.position.set(0, 3.9, 4.1); g.add(s);
      addCol(X(50), 18, X(60), 26); }
    // Park mit Spielplatz & Teich
    advWater(X(-30), 110, 14); advMapCircle(R, X(-30), 110, 14, '#5ab8e8');
    for (let i = 0; i < 3; i++) { const b = makeBench('#7a4a24'); b.position.set(X(-52 + i * 10), 0, 92); World.scene.add(b); }
    // ---- Unser Haus ----
    Heim.buildHouse(R);
    advMapIcon(R, '🏡', X(-16), -39); advMapIcon(R, '🐴', X(176), 9.5);
    Heim.spawnFamily();
  },
  update(dt, focus) { Heim.update(dt, focus); },
  actions(add, near, fp) { Heim.actions(add, near, fp); },
};

// Unser Haus: großes Familienhaus, innen ohne Decke (Dach verschwindet, wenn du drin bist)
Heim.buildHouse = function (R) {
  const X = HX, H = HOUSE, x1 = X(H.x1), x2 = X(H.x2), z1 = H.z1, z2 = H.z2;
  const g = makeBuilding({ x1, z1, x2, z2, h: 3.2, wall: '#efe6d6', roof: '#7a3428', roofH: 2.8, doors: { S: [[x1 + 19, x1 + 21]] }, win: ['S', 'N', 'W', 'E'], winStep: 4.2, doorColor: '#2f5d8a', noFloor: true, trim: '#ffffff', trim2: '#ffffff' });
  g.traverse(o => { if (o.isMesh && o.material && o.material.map === TEX.planks) { o.material = o.material.clone(); o.material.map = TEX.concrete; o.material.color.set('#f1e9dc'); } });
  advMapRect(R, x1, z1, x2, z2, '#e8d8c0');
  const wood = stdMat('#b98a5a', { map: TEX.planks, roughness: 0.7 }), tile = stdMat('#e8e8ec', { map: TEX.concrete, roughness: 0.35 }), carpet = stdMat('#c9b8d8', { roughness: 1 });
  flat(x1, z1, x2, z2, wood, 0.04, 2, false);
  const inner = stdMat('#f6efe4', { roughness: 0.95 }), innerB = stdMat('#e2eef2', { roughness: 0.9 }), innerP = stdMat('#f4dfe6', { roughness: 0.95 });
  // Innenwände: Linnis Zimmer (West, hinten), Bad (West, vorne), Küche/Essen (Ost, hinten), Flur & Wohnzimmer (vorne)
  wallLine(g, innerP, 'z', x1 + 13, z1, z1 + 11, [[z1 + 8.4, z1 + 10.2]], 3.0, 0.16);   // Zimmer | Küche (Tür)
  wallLine(g, innerP, 'x', z1 + 11, x1, x1 + 13, [[x1 + 10.6, x1 + 12.4]], 3.0, 0.16);   // Zimmer | Flur (Tür)
  wallLine(g, innerB, 'z', x1 + 7, z1 + 11, z2, [], 3.0, 0.16);                          // Bad | Flur
  wallLine(g, innerB, 'x', z1 + 11, x1, x1 + 7, [[x1 + 2, x1 + 3.6]], 3.0, 0.17, false); // Bad-Tür zum Zimmer
  flat(x1, z1 + 11, x1 + 7, z2, tile, 0.045, 1, false);
  flat(x1 + 1, z1 + 1.5, x1 + 7, z1 + 6, carpet, 0.05, 2, false);
  const P = Heim.P = {};
  // ---------- Linnis Zimmer ----------
  const white = stdMat('#fbfaf7', { roughness: 0.6 }), pink = stdMat('#f2b8c8', { roughness: 0.8 }), oak = stdMat('#c89a68', { map: TEX.planks, roughness: 0.6 });
  // großes Bett mit Decke & Kissen
  bx(2.2, 0.35, 2.4, white, x1 + 2.0, 0.25, z1 + 1.6, g); bx(2.1, 0.22, 2.2, stdMat('#ffffff', { roughness: 0.95 }), x1 + 2.0, 0.53, z1 + 1.65, g);
  const duvet = bx(2.14, 0.12, 1.5, pink, x1 + 2.0, 0.68, z1 + 2.1, g); Heim.duvet = duvet;
  for (const s of [-1, 1]) bx(0.8, 0.18, 0.45, stdMat('#ffffff'), x1 + 2.0 + s * 0.5, 0.72, z1 + 0.75, g);
  bx(2.4, 1.2, 0.12, white, x1 + 2.0, 0.75, z1 + 0.4, g); addCol(x1 + 0.8, z1 + 0.3, x1 + 3.2, z1 + 2.9);
  P.bed = V(x1 + 3.6, z1 + 2.2); P.bedLie = V(x1 + 2.0, z1 + 1.7);
  // Nachttisch mit Wecker
  bx(0.5, 0.5, 0.45, oak, x1 + 3.5, 0.25, z1 + 0.6, g); Heim.clockObj = bx(0.18, 0.12, 0.08, stdMat('#ff5fa2', { emissive: '#ff5fa2', emissiveIntensity: 0.2 }), x1 + 3.5, 0.56, z1 + 0.6, g);
  // Schreibtisch mit Lampe, Laptop, Büchern & Stuhl
  bx(1.8, 0.06, 0.8, white, x1 + 9.6, 0.76, z1 + 0.6, g); for (const s of [-1, 1]) bx(0.05, 0.75, 0.75, white, x1 + 9.6 + s * 0.85, 0.38, z1 + 0.6, g);
  bx(0.45, 0.02, 0.32, stdMat('#c8c8cc', { metalness: 0.6, roughness: 0.3 }), x1 + 9.4, 0.8, z1 + 0.6, g); const scr = bx(0.45, 0.3, 0.02, stdMat('#1a1a1c'), x1 + 9.4, 0.95, z1 + 0.44, g); scr.rotation.x = -0.25;
  for (let k = 0; k < 4; k++) bx(0.05, 0.24, 0.17, stdMat(['#c43a3a', '#2f5d8a', '#3cb84a', '#ffd23f'][k]), x1 + 10.2 + k * 0.06, 0.91, z1 + 0.4, g);
  mesh(new THREE.ConeGeometry(0.12, 0.15, 12, 1, true), stdMat('#ffffff', { side: THREE.DoubleSide }), g, x1 + 8.9, 1.2, z1 + 0.4); bx(0.02, 0.4, 0.02, stdMat('#c8c8cc'), x1 + 8.9, 0.98, z1 + 0.4, g);
  bx(0.5, 0.06, 0.5, stdMat('#26252b'), x1 + 9.6, 0.48, z1 + 1.35, g); bx(0.5, 0.5, 0.06, stdMat('#26252b'), x1 + 9.6, 0.75, z1 + 1.6, g);
  addCol(x1 + 8.7, z1 + 0.2, x1 + 10.5, z1 + 1.0); P.desk = V(x1 + 9.6, z1 + 1.9); P.deskSit = V(x1 + 9.6, z1 + 1.35);
  // Schminktisch mit großem Spiegel & Hocker
  bx(1.3, 0.06, 0.55, white, x1 + 12.3, 0.76, z1 + 4.6, g); for (const s of [-1, 1]) bx(0.05, 0.75, 0.5, white, x1 + 12.3 + s * 0.6, 0.38, z1 + 4.6, g); g.children[g.children.length - 1].rotation.y = 0;
  const mir = mesh(new THREE.CircleGeometry(0.5, 28), new THREE.MeshStandardMaterial({ color: '#dfeef6', metalness: 0.9, roughness: 0.05 }), g, x1 + 12.82, 1.45, z1 + 4.6, false); mir.rotation.y = -Math.PI / 2;
  mesh(new THREE.TorusGeometry(0.52, 0.03, 8, 30), stdMat('#e8c98a', { metalness: 0.6, roughness: 0.3 }), g, x1 + 12.8, 1.45, z1 + 4.6, false).rotation.y = Math.PI / 2;
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; mesh(new THREE.SphereGeometry(0.025, 6, 4), new THREE.MeshStandardMaterial({ color: '#fff6dc', emissive: '#fff2c0', emissiveIntensity: 0.9 }), g, x1 + 12.78, 1.45 + Math.sin(a) * 0.56, z1 + 4.6 + Math.cos(a) * 0.56, false); }
  ['#c43a6a', '#ff8fb0', '#8a4a9a', '#e8c098'].forEach((c, k) => mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 8), stdMat(c, { roughness: 0.3 }), g, x1 + 12.2, 0.84, z1 + 4.3 + k * 0.1, false));
  mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.45, 14), stdMat('#f2b8c8', { roughness: 1 }), g, x1 + 11.5, 0.23, z1 + 4.6);
  addCol(x1 + 11.9, z1 + 4.2, x1 + 12.9, z1 + 5.0); P.vanity = V(x1 + 11.3, z1 + 4.6); P.vanitySit = V(x1 + 11.5, z1 + 4.6);
  // Kleiderschrank mit vier Fächern (Feierlich · Schule · Reiten · Schuhe)
  { const wx = x1 + 6.2, wz = z1 + 0.45; bx(4.0, 2.4, 0.8, white, wx, 1.2, wz, g); addCol(wx - 2.05, z1, wx + 2.05, wz + 0.45);
    const labels = ['✨ Feierlich', '🎒 Schule', '🏇 Reiten', '👟 Schuhe']; labels.forEach((t, k) => { const dx = wx - 1.5 + k * 1.0; bx(0.96, 2.3, 0.04, stdMat(['#f8e8ee', '#eef3f8', '#f6eee2', '#eef6ee'][k]), dx, 1.2, wz + 0.42, g); bx(0.03, 0.3, 0.03, stdMat('#c8a868', { metalness: 0.7 }), dx + 0.38, 1.2, wz + 0.46, g);
      const s = makeSign(t, { posts: false, y: 0, w: 0.9, h: 0.22, border: '#c8a868' }); s.position.set(dx, 2.15, wz + 0.46); g.add(s); });
    P.wardrobe = V(wx, wz + 1.6); }
  // Poster & Pferdebilder, Regal mit Pokalen
  ['#7a4a24', '#2a2a2e', '#c8a070'].forEach((c, k) => { const fr = bx(0.7, 0.5, 0.03, stdMat('#ffffff'), x1 + 0.1, 1.8, z1 + 4.5 + k * 1.0, g); fr.rotation.y = Math.PI / 2; const pic = bx(0.6, 0.4, 0.035, stdMat(c), x1 + 0.12, 1.8, z1 + 4.5 + k * 1.0, g); pic.rotation.y = Math.PI / 2; });
  bx(0.3, 0.04, 1.6, oak, x1 + 0.25, 1.3, z1 + 8.6, g); for (let k = 0; k < 3; k++) mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.2, 10), stdMat('#e8c040', { metalness: 0.8, roughness: 0.25 }), g, x1 + 0.25, 1.42, z1 + 8.0 + k * 0.5, false);
  // ---------- Eigenes Bad ----------
  const glassM = new THREE.MeshStandardMaterial({ color: '#cfe8f2', transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.2 });
  bx(1.6, 0.1, 1.6, tile, x1 + 1.0, 0.07, z2 - 1.0, g); bx(0.04, 2.1, 1.6, glassM, x1 + 1.8, 1.1, z2 - 1.0, g); bx(1.6, 2.1, 0.04, glassM, x1 + 1.0, 1.1, z2 - 1.8, g);
  mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 16), stdMat('#c8c8cc', { metalness: 0.9, roughness: 0.2 }), g, x1 + 0.5, 2.1, z2 - 0.5, false); P.shower = V(x1 + 1.0, z2 - 1.0); P.showerFront = V(x1 + 2.6, z2 - 1.6);
  bx(1.0, 0.8, 0.5, white, x1 + 4.0, 0.4, z2 - 0.35, g); mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.12, 20), stdMat('#ffffff', { roughness: 0.2 }), g, x1 + 4.0, 0.86, z2 - 0.4);
  const bm = mesh(new THREE.PlaneGeometry(0.9, 0.8), new THREE.MeshStandardMaterial({ color: '#dfeef6', metalness: 0.9, roughness: 0.05 }), g, x1 + 4.0, 1.6, z2 - 0.08, false); bm.rotation.y = Math.PI;
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), stdMat('#3fa9ff'), g, x1 + 3.7, 0.98, z2 - 0.3, false); mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 8), stdMat('#ff5fa2'), g, x1 + 3.76, 0.98, z2 - 0.3, false);
  addCol(x1 + 3.4, z2 - 0.6, x1 + 4.6, z2); P.sink = V(x1 + 4.0, z2 - 1.2);
  bx(0.45, 0.45, 0.6, stdMat('#ffffff', { roughness: 0.2 }), x1 + 6.4, 0.23, z2 - 0.4, g); addCol(x1 + 6.1, z2 - 0.8, x1 + 6.8, z2);
  // Haken mit Bademantel & Handtüchern
  Heim.robeHook = new THREE.Group(); Heim.robeHook.position.set(x1 + 6.85, 0, z1 + 12.5); g.add(Heim.robeHook);
  { const r = mesh(new THREE.CylinderGeometry(0.16, 0.26, 1.2, 12), stdMat('#f6eef2', { roughness: 1 }), Heim.robeHook, 0, 1.2, 0); r.scale.z = 0.4; }
  bx(0.06, 0.6, 0.4, stdMat('#ff8fb0', { roughness: 1 }), x1 + 6.86, 1.3, z1 + 13.4, g);
  P.robe = V(x1 + 6.0, z1 + 12.8);
  // ---------- Küche & Esstisch ----------
  const kitchenW = stdMat('#f0f0ec', { roughness: 0.5 }), counterTop = stdMat('#3a3a3e', { roughness: 0.3 });
  bx(6, 0.9, 0.65, kitchenW, x1 + 21, 0.45, z1 + 0.4, g); bx(6.05, 0.05, 0.7, counterTop, x1 + 21, 0.92, z1 + 0.4, g); bx(6, 0.8, 0.4, kitchenW, x1 + 21, 2.1, z1 + 0.25, g);
  bx(0.9, 2.0, 0.7, stdMat('#d8d8dc', { metalness: 0.5, roughness: 0.3 }), x1 + 26.9, 1.0, z1 + 0.4, g);
  mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.18, 12), stdMat('#c43a3a'), g, x1 + 19.5, 1.03, z1 + 0.4, false); bx(0.4, 0.25, 0.3, stdMat('#26252b'), x1 + 22.5, 1.07, z1 + 0.35, g);
  addCol(x1 + 17.9, z1, x2, z1 + 0.8);
  // Esstisch mit sechs Stühlen
  const tx = x1 + 20, tz = z1 + 5.5; bx(3.0, 0.07, 1.4, oak, tx, 0.76, tz, g); for (const [a, b] of [[-1.35, -0.6], [1.35, -0.6], [-1.35, 0.6], [1.35, 0.6]]) bx(0.08, 0.74, 0.08, oak, tx + a, 0.37, tz + b, g);
  addCol(tx - 1.5, tz - 0.7, tx + 1.5, tz + 0.7);
  Heim.chairs = [];
  for (const [cx, cz, rot] of [[-0.8, -1.05, 0], [0.8, -1.05, 0], [-0.8, 1.05, Math.PI], [0.8, 1.05, Math.PI], [-1.9, 0, Math.PI / 2], [1.9, 0, -Math.PI / 2]]) {
    const c = new THREE.Group(); c.position.set(tx + cx, 0, tz + cz); c.rotation.y = rot; g.add(c);
    bx(0.45, 0.05, 0.45, oak, 0, 0.45, 0, c); bx(0.45, 0.5, 0.05, oak, 0, 0.72, -0.22, c); for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) bx(0.04, 0.45, 0.04, oak, a, 0.22, b, c);
    Heim.chairs.push({ pos: V(tx + cx, tz + cz), rot });
  }
  // Teller, Gläser – und das Essen wird darauf gestellt
  Heim.table = { x: tx, z: tz, food: new THREE.Group() }; g.add(Heim.table.food);
  Heim.chairs.forEach(c => { const dx = Math.sin(c.rot) * 0.45, dz = Math.cos(c.rot) * 0.45; mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.02, 18), stdMat('#ffffff', { roughness: 0.2 }), g, c.pos.x + dx, 0.81, c.pos.z + dz, false); });
  P.table = V(tx - 0.8, tz - 1.7);
  // ---------- Wohnzimmer & Flur ----------
  const sofaM = stdMat('#6a7a8a', { roughness: 1 });
  bx(2.6, 0.45, 0.9, sofaM, x1 + 16, 0.25, z2 - 0.6, g); bx(2.6, 0.6, 0.2, sofaM, x1 + 16, 0.6, z2 - 0.15, g); for (const s of [-1, 1]) bx(0.2, 0.6, 0.9, sofaM, x1 + 16 + s * 1.3, 0.3, z2 - 0.6, g);
  addCol(x1 + 14.6, z2 - 1.1, x1 + 17.4, z2);
  bx(1.6, 0.9, 0.05, stdMat('#141416', { roughness: 0.2 }), x1 + 16, 1.3, z1 + 11.2, g); bx(2.0, 0.45, 0.4, oak, x1 + 16, 0.23, z1 + 11.4, g);
  flat(x1 + 14.5, z1 + 12, x1 + 17.5, z2 - 1.3, stdMat('#c8b08a', { roughness: 1 }), 0.05, 2, false);
  // Hundekorb
  const basket = mesh(new THREE.TorusGeometry(0.45, 0.12, 8, 20), stdMat('#a0643a', { roughness: 1 }), g, x1 + 25, 0.12, z2 - 1.2); basket.rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 20), stdMat('#c43a3a', { roughness: 1 }), g, x1 + 25, 0.06, z2 - 1.2);
  P.dogBed = V(x1 + 25, z2 - 1.2);
  // Garderobe & Fahrradschuppen vor dem Haus
  P.door = V(x1 + 20, z2 + 2.5); P.inside = V(x1 + 20, z2 - 2);
  const shed = new THREE.Group(); shed.position.set(x2 + 4, 0, z2 + 1); World.scene.add(shed);
  for (const [a, b] of [[-1.5, -1.2], [1.5, -1.2], [-1.5, 1.2], [1.5, 1.2]]) bx(0.1, 2.2, 0.1, wood, a, 1.1, b, shed); const sr = bx(3.4, 0.1, 2.8, stdMat('#5b4a42'), 0, 2.25, 0, shed); sr.rotation.x = 0.1;
  Heim.parked = makeBike(Game.p ? Game.p.bikeColor || '#2f6fd8' : '#2f6fd8'); Heim.parked.position.set(-0.4, 0, 0); shed.add(Heim.parked);
  for (const [c, x] of [['#c43a3a', 0.5], ['#3cb84a', 1.1]]) { const b = makeBike(c); b.position.set(x, 0, 0); b.scale.setScalar(x > 1 ? 0.75 : 1); shed.add(b); }
  P.shed = V(x2 + 4, z2 + 3.2);
  flat(x1 + 18.5, z2, x1 + 21.5, 7.5, stdMat('#c9c4bb', { map: TEX.concrete }), 0.034, 2, false);
  flat(x2 + 1, z2, x2 + 7, 7.5, stdMat('#c9c4bb', { map: TEX.concrete }), 0.034, 2, false);
  // Briefkasten & Hausnummer
  const mb = bx(0.4, 0.5, 0.3, stdMat('#ffd23f'), x1 + 17.6, 1.1, z2 + 3.8, World.scene); bx(0.06, 0.9, 0.06, stdMat('#3a3a3e'), x1 + 17.6, 0.45, z2 + 3.8, World.scene);
  const nm = makeSign('🏡 Familie ' + (Game.p && Game.p.familyName || 'Lindner'), { w: 2.8, h: 0.5, y: 1.6, border: '#2f5d8a' }); nm.position.set(x1 + 23.5, 0, z2 + 3.6); World.scene.add(nm); Heim.nameSign = nm;
  World.zones.haus = { x1, z1, x2, z2 };
};

// ---------------------------------------------------------------
// 4) Familie & Border Collie
// ---------------------------------------------------------------
Heim.FAM = [
  { id: 'mama', def: 'Mama', look: { adult: true, skin: '#f0c8a0', hair: '#6a4a2a', hairStyle: 'offen', shirt: '#c86a8a', outfit: 'schule', jeans: '#2a3a5a', lips: '#b8606a' } },
  { id: 'papa', def: 'Papa', look: { adult: true, male: true, skin: '#f0c8a0', hair: '#3a2a1e', hairStyle: 'kurz', shirt: '#3a5a7a', outfit: 'schule', jeans: '#3a3a40' } },
  { id: 'bruder', def: 'Großer Bruder', look: { teen: true, male: true, skin: '#f3c9a3', hair: '#5a3a22', hairStyle: 'kurz', shirt: '#2f6a4a', outfit: 'schule', jeans: '#3d5a80' } },
  { id: 'schwester', def: 'Kleine Schwester', look: { small: true, skin: '#f3c9a3', hair: '#a8763a', hairStyle: 'zoepfe', shirt: '#ffb84a', outfit: 'schule', jeans: '#6a8fd8', freckles: true } },
];
Heim.famName = id => { const p = Game.p, f = Heim.FAM.find(x => x.id === id); return (p.family && p.family[id]) || f.def; };
Heim.dogName = () => (Game.p.family && Game.p.family.dog) || 'Luna';
Heim.spawnFamily = function () {
  Heim.fam.forEach(f => f.p.dispose()); Heim.fam = [];
  Heim.FAM.forEach((F, i) => { const p = new Person(Object.assign({}, F.look)); World.scene.add(p.group); Heim.fam.push({ id: F.id, p, i, spot: null }); });
  if (Heim.dog) World.scene.remove(Heim.dog.group);
  Heim.dog = makeDog({ fur: '#18161a', fur2: '#f4f2ee', ears: 'up', collar: '#ff5fa2', size: 1.0, tailTip: true });
  // Border Collie: weiße Blesse, weiße Brust, weiße Pfoten, halb hängende Ohren
  { const d = Heim.dog, wm = stdMat('#f4f2ee', { roughness: 0.95 }); mesh(new THREE.BoxGeometry(0.05, 0.2, 0.12), wm, d.head, 0, 0.05, 0.12); const ruff = mesh(new THREE.SphereGeometry(0.16, 10, 8), wm, d.body, 0, 0.08, 0.28); ruff.scale.set(1, 1.1, 0.7);
    d.head.children.forEach(c => { if (c.geometry && c.geometry.type === 'ConeGeometry') { c.rotation.x = -0.5; } }); }
  World.scene.add(Heim.dog.group); Heim.dog.state = 'home'; Heim.placeFamily();
};
// Wo ist die Familie gerade? Beim Essen sitzen alle am Tisch.
Heim.placeFamily = function () {
  const st = Heim.step(), meal = st && ['fruehstueck', 'mittag', 'abendessen'].includes(st.id), P = Heim.P; if (!P) return;
  const free = { mama: [V(P.table.x + 1.6, HOUSE.z1 + 1.4), Math.PI], papa: [V(HX(HOUSE.x1 + 15.4), HOUSE.z2 - 0.9), Math.PI, 'sit'], bruder: [V(HX(HOUSE.x1 + 16.6), HOUSE.z2 - 0.9), Math.PI, 'sit'], schwester: [V(HX(HOUSE.x1 + 16), HOUSE.z1 + 13.5), 0, 'sitground'] };
  Heim.fam.forEach((f, i) => {
    let pos, rot, anim = 'idle';
    if (meal && !(st.id === 'mittag' && f.id === 'papa')) { const c = Heim.chairs[i + 1]; pos = c.pos; rot = c.rot; anim = 'sit'; }
    else if (st && st.id === 'mittag' && f.id === 'papa') { pos = V(HX(-200), -300); rot = 0; } // Papa ist mittags arbeiten
    else { [pos, rot, anim] = free[f.id]; anim = anim || 'idle'; }
    f.p.group.position.set(pos.x, anim === 'sit' ? 0.05 : anim === 'sitground' ? 0 : 0, pos.z); f.p.group.rotation.y = rot; f.p.anim = anim;
  });
  Heim.setFood(meal ? st.id : null);
};
Heim.setFood = function (kind) {
  const F = Heim.table && Heim.table.food; if (!F) return; while (F.children.length) F.remove(F.children[0]); if (!kind) return;
  const T = Heim.table, put = (geo, col, x, z, y = 0.84) => mesh(geo, stdMat(col, { roughness: 0.6 }), F, T.x + x, y, T.z + z, false);
  if (kind === 'fruehstueck') { for (let k = 0; k < 5; k++) put(new THREE.SphereGeometry(0.07, 10, 8), '#d89a52', -0.3 + k * 0.12, 0.05, 0.86).scale.y = 0.65; put(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 12), '#b0304a', 0.4, -0.1, 0.87); put(new THREE.CylinderGeometry(0.06, 0.05, 0.16, 12), '#ffffff', -0.6, 0.1, 0.88); for (let k = 0; k < 3; k++) put(new THREE.SphereGeometry(0.035, 10, 8), '#f8f4ea', 0.6 + k * 0.08, 0.15, 0.85).scale.y = 1.3; }
  else if (kind === 'mittag') { put(new THREE.CylinderGeometry(0.22, 0.18, 0.12, 20), '#e8e8ea', 0, 0, 0.86); put(new THREE.CylinderGeometry(0.19, 0.19, 0.02, 20), '#d8a04a', 0, 0, 0.92); }
  else { put(new THREE.BoxGeometry(0.5, 0.06, 0.3), '#c49a5a', 0, 0, 0.83); for (let k = 0; k < 4; k++) put(new THREE.BoxGeometry(0.1, 0.03, 0.1), '#f0d070', -0.15 + k * 0.1, 0, 0.87); put(new THREE.SphereGeometry(0.06, 10, 8), '#c43a3a', 0.45, 0.1, 0.86); }
};

// ---------------------------------------------------------------
// 5) Tagesablauf
// ---------------------------------------------------------------
const WDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
Heim.weekday = () => WDAYS[Game.p.day % 7];
Heim.weekend = () => { const d = Game.p.day % 7; return d === 6 || d === 0; };
Heim.STEPS = [
  { id: 'wecker', t: 'Wecker ausmachen & aufstehen', icon: '⏰', at: 'bed', clock: 6.5, part: 'morgen' },
  { id: 'bademantel', t: 'Bademantel anziehen', icon: '🥋', at: 'robe', clock: 6.6, part: 'morgen' },
  { id: 'duschen', t: 'Duschen', icon: '🚿', at: 'showerFront', clock: 6.7, part: 'morgen' },
  { id: 'fruehstueck', t: 'Frühstücken mit der Familie', icon: '🥐', at: 'table', clock: 7.0, part: 'morgen' },
  { id: 'anziehen', t: 'Anziehen – such dir was aus', icon: '👚', at: 'wardrobe', clock: 7.3, part: 'morgen' },
  { id: 'zaehne', t: 'Zähne putzen', icon: '🪥', at: 'sink', clock: 7.4, part: 'morgen' },
  { id: 'haare', t: 'Haare machen', icon: '💇', at: 'vanity', clock: 7.5, part: 'morgen' },
  { id: 'schminken', t: 'Schminken', icon: '💄', at: 'vanity', clock: 7.55, part: 'morgen' },
  { id: 'schule', t: 'Zur Schule gehen', icon: '🏫', at: 'school', clock: 7.7, part: 'schule', school: true },
  { id: 'mittag', t: 'Mittagessen', icon: '🍝', at: 'table', clock: 13.2, part: 'mittag' },
  { id: 'hausaufgaben', t: 'Hausaufgaben am Schreibtisch', icon: '📚', at: 'desk', clock: 14.0, part: 'mittag', school: true },
  { id: 'umziehen', t: 'Reitsachen anziehen', icon: '🏇', at: 'wardrobe', clock: 14.6, part: 'mittag' },
  { id: 'stall', t: 'Mit dem Fahrrad zum Stall', icon: '🚲', at: 'toStable', clock: 14.8, part: 'mittag' },
  { id: 'abendessen', t: 'Abendessen mit der Familie', icon: '🥨', at: 'table', clock: 19.5, part: 'abend' },
  { id: 'zaehneAbend', t: 'Zähne putzen', icon: '🪥', at: 'sink', clock: 20.2, part: 'abend' },
  { id: 'schlafanzug', t: 'Schlafanzug anziehen', icon: '🌙', at: 'wardrobe', clock: 20.4, part: 'abend' },
  { id: 'schlafen', t: 'Ins Bett gehen', icon: '🛏️', at: 'bed', clock: 20.6, part: 'abend' },
];
Heim.A = () => { const p = Game.p; if (!p.alltag) p.alltag = { step: 'stall', day: p.day }; return p.alltag; };
Heim.steps = () => Heim.STEPS.filter(s => !(s.school && Heim.weekend()));
Heim.step = () => { if (!Game.p) return null; const a = Heim.A(); return Heim.STEPS.find(s => s.id === a.step) || null; };
Heim.pos = at => at === 'school' ? Heim.school : at === 'toStable' ? (Game.player.bike ? Heim.toStable : Heim.P.shed) : Heim.P[at];
Heim.done = function (id) {
  const a = Heim.A(), list = Heim.steps(), i = list.findIndex(s => s.id === id); if (i < 0 || a.step !== id) return;
  const next = list[i + 1]; a.step = next ? next.id : 'stall'; if (next && Game.p.clock < next.clock) Game.p.clock = next.clock;
  UI.sfx('ok'); UI._actSig = ''; Heim.placeFamily(); Game.save();
};
Heim.partName = () => { const c = Game.p.clock; return c < 11 ? 'Morgen' : c < 14 ? 'Mittag' : c < 17.5 ? 'Nachmittag' : 'Abend'; };

// Ziel-Pfeil & Anzeige
Heim.goal = function () {
  const st = Heim.step(); if (!st || !Heim.P) return { p: null, t: 'Zu Hause 🏡' };
  if (st.id === 'stall' && Game.player.bike) return { p: Heim.toStable, t: '🚲 Radel den Radweg entlang zum Reitstall!' };
  return { p: Heim.pos(st.at), t: `${st.icon} ${st.t}` };
};
Heim.hud = function (gl) {
  const a = Heim.A(), list = Heim.steps(), cur = list.findIndex(s => s.id === a.step), part = Heim.STEPS.find(s => s.id === a.step);
  const show = list.filter(s => part && s.part === part.part || (part && part.part === 'schule' && s.part === 'mittag'));
  return `<div class="goal">👉 ${gl.t}</div><div class="tl"><div>🏡 <b>Zu Hause</b> · ${Heim.weekday()}${Heim.weekend() ? ' – keine Schule! 🎉' : ''}</div>${show.map(s => { const k = list.indexOf(s); return `<div class="${k < cur ? 'ok' : ''}">${k < cur ? '✅' : k === cur ? '👉' : '⬜'} ${s.icon} ${s.t}</div>`; }).join('')}</div><div class="free">🐕 ${Heim.dogName()} läuft dir überall hinterher · 🚲 Mit dem Fahrrad bist du schneller</div>`;
};

// Knöpfe zu Hause
Heim.actions = function (add, near, fp) {
  const pl = Game.player, st = Heim.step(), P = Heim.P; if (!P) return;
  const at = (k, r = 2.2) => near(Heim.pos(k), r);
  if (pl.mode === 'sit') { if (st && st.id === 'wecker') add('⏰', 'Wecker ausmachen & aufstehen', () => Heim.wakeUp(), 'pink'); return; }
  if (st) {
    const doIt = { wecker: () => Heim.wakeUp(), bademantel: () => Heim.putOn('bademantel', 'bademantel'), duschen: () => Heim.shower(), fruehstueck: () => Heim.meal('fruehstueck'), anziehen: () => Heim.wardrobe('anziehen'),
      zaehne: () => Heim.brushTeeth('zaehne'), haare: () => Heim.hair(), schminken: () => Heim.makeup(), schule: () => Heim.goSchool(), mittag: () => Heim.meal('mittag'), hausaufgaben: () => Heim.homework(), umziehen: () => Heim.wardrobe('umziehen'),
      abendessen: () => Heim.meal('abendessen'), zaehneAbend: () => Heim.brushTeeth('zaehneAbend'), schlafanzug: () => Heim.putOn('schlafanzug', 'schlafanzug'), schlafen: () => Heim.sleep() };
    if (st.id !== 'stall' && st.at !== 'toStable' && at(st.at, st.at === 'school' ? 5 : 2.4) && doIt[st.id] && !(pl.bike && st.at !== 'school')) add(st.icon, st.t, doIt[st.id], 'pink');
  }
  // Fahrrad
  if (!pl.bike && near(P.shed, 3.2)) add('🚲', 'Aufs Fahrrad steigen', () => Heim.mountBike(), st && st.id === 'stall' ? 'pink' : '');
  if (pl.bike) { if (near(P.shed, 3.2)) add('🅿️', 'Fahrrad abstellen', () => { Heim.dismountBike(); Heim.parked.visible = true; }); else if (!World.inZone('haus', fp.x, fp.z)) add('🛑', 'Absteigen & schieben', () => { Heim.dismountBike(); Heim.leftBike = pl.pos.clone(); Heim.showLeftBike(); }); }
  if (!pl.bike && Heim.leftBike && near(Heim.leftBike, 2.5)) add('🚲', 'Wieder aufs Fahrrad', () => { Heim.hideLeftBike(); Heim.mountBike(); });
  if (near(Heim.toStable, 8)) add('🐴', 'Zum Reitstall radeln', () => Heim.toStableRide(), 'pink');
  if (pl.bike) { Heim.parked.visible = false; }
  // Familie & Hund
  Heim.fam.forEach(f => { if (dist2(fp.x, fp.z, f.p.group.position.x, f.p.group.position.z) < 2.2) add('🤗', `${Heim.famName(f.id)} umarmen`, () => { UI.sfx('ok'); f.p.anim = 'idle'; UI.toast(`🤗 ${Heim.famName(f.id)} drückt dich ganz fest.`); }); });
  if (Heim.dog && dist2(fp.x, fp.z, Heim.dog.group.position.x, Heim.dog.group.position.z) < 2.2) add('🐕', `${Heim.dogName()} streicheln`, () => { Heim.dog.happy = 3; UI.sfx('ok'); UI.toast(`🐕 ${Heim.dogName()} wedelt mit dem Schwanz.`); });
  if (near(P.door, 3) || World.inZone('haus', fp.x, fp.z)) add('👨‍👩‍👧‍👦', 'Familie & Hund (Namen)', () => Heim.familyMenu());
  add('📅', 'Tagesplan', () => Heim.planMenu());
};
Heim.showLeftBike = function () { if (!Heim.leftMesh) { Heim.leftMesh = makeBike(Game.p.bikeColor || '#2f6fd8'); World.scene.add(Heim.leftMesh); } Heim.leftMesh.visible = true; Heim.leftMesh.position.copy(Heim.leftBike).setY(0); Heim.leftMesh.rotation.y = Game.player.person.group.rotation.y; };
Heim.hideLeftBike = function () { Heim.leftBike = null; if (Heim.leftMesh) Heim.leftMesh.visible = false; };

// ---- Morgens: Wecker ----
Heim.alarm = function (on) {
  clearInterval(Heim._alarmI); if (!on) return;
  Heim._alarmI = setInterval(() => { try { if (!UI.ac) UI.ac = new (window.AudioContext || window.webkitAudioContext)(); const ac = UI.ac, t = ac.currentTime; for (let k = 0; k < 3; k++) { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 1320; o.connect(g); g.connect(ac.destination); g.gain.setValueAtTime(0.0001, t + k * 0.16); g.gain.exponentialRampToValueAtTime(0.05, t + k * 0.16 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + k * 0.16 + 0.1); o.start(t + k * 0.16); o.stop(t + k * 0.16 + 0.12); } } catch (e) { } if (Heim.clockObj) Heim.clockObj.rotation.z = Math.sin(Date.now()) * 0.2; }, 900);
};
Heim.lieInBed = function () {
  const pl = Game.player, P = Heim.P; Heim.dismountBike(); Game.sitGround(P.bedLie, 0, P.bedLie.clone().setY(3), 'lie', 0.7); pl.person.group.rotation.x = -Math.PI / 2;
  pl.pos.set(P.bedLie.x, 0.9, P.bedLie.z + 0.55); if (Heim.duvet) { Heim.duvet.position.y = 1.0; Heim.duvet.scale.set(1, 1.6, 1.1); } Game.watchCam = { cam: P.bedLie.clone().add(new THREE.Vector3(1.9, 2.1, 0.9)), look: P.bedLie.clone().add(new THREE.Vector3(0, 0.85, -0.85)) }; Game.camLook = null;
};
Heim.wakeUp = function () {
  Heim.alarm(false); const pl = Game.player; pl.person.group.rotation.x = 0; if (Heim.duvet) { Heim.duvet.position.y = 0.68; Heim.duvet.scale.set(1, 1, 1); } Game.standUp(); pl.pos.copy(Heim.P.bed); pl.pos.y = 0; pl.person.group.rotation.y = -Math.PI / 2;
  UI.toast(`☀️ Guten Morgen! Heute ist ${Heim.weekday()}.`); Heim.done('wecker');
};
// ---- Kleidung ----
Heim.setOutfit = function (outfit, extra) {
  const p = Game.p; p.char = Object.assign({}, p.char, extra || {}, { outfit }); Heim.rebuildPlayer();
};
Heim.rebuildPlayer = function () {
  const pl = Game.player, old = pl.person, pos = old.group.position.clone(), rot = old.group.rotation.clone(), bike = pl.bike;
  if (bike) old.group.remove(bike); old.dispose(); const np = new Person(Game.p.char); Game.scene.add(np.group); np.group.position.copy(pos); np.group.rotation.copy(rot);
  pl.person = np; pl.pos = np.group.position; if (bike) np.group.add(bike); Game.refreshCarry && Game.refreshCarry();
};
Heim.putOn = function (outfit, stepId) { UI.sfx('click'); Heim.setOutfit(outfit); UI.toast(outfit === 'bademantel' ? '🥋 Schön kuschelig!' : '🌙 Ab in den Schlafanzug.'); Heim.done(stepId); };
// ---- Duschen ----
Heim.shower = function () {
  const pl = Game.player, P = Heim.P; pl.pos.copy(P.shower); pl.pos.y = 0.1; pl.person.group.rotation.y = Math.PI / 2; G.mode = 'task'; $('actions').style.display = 'none'; Heim.setOutfit('bademantel'); pl.person.group.visible = false;
  Game.camTask = { target: P.shower.clone().setY(1.2), dist: 3.4, pitch: 0.25, yaw: Math.PI * 0.75, tgtY: null };
  const drops = new THREE.Group(); drops.position.copy(P.shower); World.scene.add(drops); const dm = new THREE.MeshBasicMaterial({ color: '#cfeaff', transparent: true, opacity: 0.6 });
  for (let k = 0; k < 60; k++) { const d = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 4), dm, drops, rand(-0.35, 0.35), rand(0.2, 2.0), rand(-0.35, 0.35), false); d.userData.v = rand(3, 5); }
  const steam = mesh(new THREE.BoxGeometry(1.5, 2.0, 1.5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.0, depthWrite: false }), World.scene, P.shower.x, 1.1, P.shower.z, false);
  const T = { t: 0, did: {} }; Heim.showerFx = { drops, steam, T };
  const ui = () => taskUI(`<div class="tbar"><div class="ttitle">🚿 Duschen</div><div class="thint">Du entscheidest, was du machst – und wann du fertig bist.</div>
    <div class="tools">${[['shampoo', '🧴', 'Haare waschen'], ['gel', '🫧', 'Duschgel'], ['spuelen', '💦', 'Abspülen'], ['spuelung', '✨', 'Spülung']].map(([id, i, n]) => `<button class="tool ${T.did[id] ? 'on' : ''}" data-s="${id}" style="--c:#3fa9ff"><span class="ti">${i}</span><span>${n}</span></button>`).join('')}</div>
    <div class="trow"><button class="btn pink" id="shDone">Abtrocknen & Bademantel an</button></div></div>`);
  const handler = b => { T.did[b.dataset.s] = true; UI.sfx('scrub'); render(); };
  const render = () => { ui(); $('taskui').querySelectorAll('[data-s]').forEach(b => b.onclick = () => handler(b)); $('shDone').onclick = finish; };
  const finish = () => { taskUI(''); World.scene.remove(drops, steam); Heim.showerFx = null; pl.person.group.visible = true; pl.pos.copy(P.showerFront); pl.pos.y = 0; G.mode = 'play'; $('actions').style.display = ''; UI._actSig = ''; Game.camTask = null; UI.toast('🧖‍♀️ Frisch geduscht!'); Heim.done('duschen'); };
  render();
};
// ---- Essen ----
const MEALS = {
  fruehstueck: { title: '🥐 Frühstück', food: ['🥖 Brötchen mit Marmelade', '🍫 Brötchen mit Nougatcreme', '🧀 Brötchen mit Käse', '🥚 Frühstücksei', '🥣 Müsli mit Milch', '🍓 Obst'], drink: ['☕ Kaffee', '🍵 Tee', '🥛 Kaba', '🍊 Orangensaft'] },
  mittag: { title: '🍝 Mittagessen', food: ['🍝 Spaghetti Bolognese', '🍕 Pizza', '🍗 Schnitzel mit Pommes', '🥞 Pfannkuchen', '🥣 Gemüsesuppe', '🥗 Salat'], drink: ['💧 Wasser', '🧃 Apfelschorle', '🍊 Orangensaft'] },
  abendessen: { title: '🥨 Abendessen', food: ['🍞 Brot mit Wurst', '🧀 Käsebrot', '🥨 Brezel mit Butter', '🍅 Tomaten & Gurken', '🍳 Rührei'], drink: ['🍵 Tee', '💧 Wasser', '🥛 Milch'] },
};
Heim.meal = function (kind) {
  const M = MEALS[kind], sel = new Set(), dr = new Set();
  UI.modal({ title: M.title, wide: true, html: `<p>Was möchtest du? Du kannst mehrere Sachen nehmen.</p><div class="items">${M.food.map((f, i) => `<button class="item" data-f="${i}">${f}</button>`).join('')}</div><p><b>Und zum Trinken?</b></p><div class="items">${M.drink.map((f, i) => `<button class="item" data-d="${i}">${f}</button>`).join('')}</div>`,
    buttons: [{ label: 'Guten Appetit! 😋', cls: 'pink', fn: () => { const what = [...sel].map(i => M.food[i]).concat([...dr].map(i => M.drink[i])); Heim.eat(kind, what); } }],
    onOpen: card => { card.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const i = +b.dataset.f; sel.has(i) ? sel.delete(i) : sel.add(i); b.classList.toggle('on'); UI.sfx('click'); });
      card.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const i = +b.dataset.d; dr.has(i) ? dr.delete(i) : dr.add(i); b.classList.toggle('on'); UI.sfx('click'); }); } });
};
Heim.eat = function (kind, what) {
  const c = Heim.chairs[0], pl = Game.player; Game.sit({ pos: c.pos, rot: c.rot, look: V(Heim.table.x, Heim.table.z, 0.9) }); pl.pos.y = 0.05;
  Game.watchCam = { cam: V(Heim.table.x + 2.6, Heim.table.z - 2.6, 2.3), look: V(Heim.table.x, Heim.table.z, 0.8) };
  const fam = Heim.fam.filter(f => f.p.anim === 'sit').map(f => Heim.famName(f.id));
  UI.toast(what.length ? `😋 Mmmh! ${what.slice(0, 3).join(', ')}${what.length > 3 ? ' …' : ''}` : '😋 Lecker!', 4000);
  if (fam.length) setTimeout(() => UI.toast(`💬 ${pick(fam)} erzählt, was heute so los ist.`, 3500), 1800);
  setTimeout(() => { Game.standUp(); pl.pos.copy(Heim.P.table); Heim.done(kind); }, 5200);
};
// ---- Kleiderschrank mit vier Fächern ----
const WCOL = ['#ff5fa2', '#c43a6a', '#ffffff', '#f4b8c8', '#9b5cff', '#3d6fd8', '#6ab8e8', '#3cb84a', '#ffd23f', '#ff8c2a', '#26252b', '#8a5a32', '#e8e0d0', '#2a3a5a'];
Heim.wardrobe = function (purpose) {
  const p = Game.p, c = Object.assign({}, p.char); let tab = purpose === 'umziehen' ? 'reiten' : purpose === 'schlafanzug' ? 'schlaf' : Heim.weekend() ? 'reiten' : 'schule'; let outfit = tab === 'schlaf' ? 'schlafanzug' : tab === 'reiten' ? 'reiten' : c.outfit === 'fest' ? 'fest' : 'schule';
  const sw = (key, cols, title) => `<div class="wrow"><b>${title}</b><div class="wsw">${cols.map(col => `<button class="${c[key] === col ? 'on' : ''}" data-k="${key}" data-c="${col}" style="background:${col}"></button>`).join('')}</div></div>`;
  const body = () => {
    if (tab === 'fest') return sw('shirt', WCOL, '👗 Kleid') + sw('ballerina', ['#26252b', '#ffffff', '#c8a868', '#ff5fa2', '#c43a3a'], '🩰 Ballerinas');
    if (tab === 'schule') return sw('shirt', WCOL, '👕 T-Shirt / Pulli') + sw('jeans', ['#3d5a80', '#2a3a5a', '#6a8fd8', '#26252b', '#e8e0d0'], '👖 Jeans') + sw('sneaker', ['#f6f6f4', '#26252b', '#ff5fa2', '#3d6fd8'], '👟 Turnschuhe');
    if (tab === 'reiten') return sw('shirt', WCOL, '👚 Reitshirt') + sw('pants', ['#f4f4f4', '#26252b', '#8a5a32', '#3d5a80', '#e8d8c0', '#f4b8c8'], '🩳 Reithose') + sw('helmet', ['#26252b', '#9b5cff', '#ff5fa2', '#3d6fd8', '#ffffff', '#8a5a32'], '⛑️ Reithelm');
    if (tab === 'schuhe') return sw('boots', ['#26252b', '#5a3a22', '#8a5a32', '#ffffff'], '👢 Reitstiefel') + sw('sneaker', ['#f6f6f4', '#26252b', '#ff5fa2', '#3d6fd8'], '👟 Turnschuhe') + sw('ballerina', ['#26252b', '#ffffff', '#c8a868', '#ff5fa2'], '🩰 Ballerinas');
    return sw('pants', ['#f4b8c8', '#bcd8f4', '#d8f0c8', '#fff0b8'], '🌙 Schlafanzug');
  };
  const tabs = [['fest', '✨ Feierlich'], ['schule', '🎒 Schule'], ['reiten', '🏇 Reiten'], ['schuhe', '👟 Schuhe']].concat(purpose === 'schlafanzug' ? [['schlaf', '🌙 Schlafanzug']] : []);
  const render = card => {
    card.querySelector('#wbody').innerHTML = `<div class="tabs">${tabs.map(([id, n]) => `<button class="btn small ${tab === id ? 'pink' : 'gray'}" data-tab="${id}">${n}</button>`).join(' ')}</div>${body()}<p class="hint">Gerade an: <b>${{ fest: 'Kleid', schule: 'Schulsachen', reiten: 'Reitsachen', schlafanzug: 'Schlafanzug' }[outfit] || ''}</b></p>`;
    card.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; if (tab !== 'schuhe') outfit = tab === 'schlaf' ? 'schlafanzug' : tab; UI.sfx('click'); render(card); });
    card.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { c[b.dataset.k] = b.dataset.c; UI.sfx('click'); render(card); });
  };
  UI.modal({ title: '🚪 Dein Kleiderschrank', wide: true, html: '<div id="wbody"></div>', onOpen: render,
    buttons: [{ label: 'Anziehen 👗', cls: 'pink', fn: () => {
      if (purpose === 'umziehen' && outfit !== 'reiten') { UI.toast('Für den Stall brauchst du deine 🏇 Reitsachen!'); return true; }
      Game.p.char = Object.assign(Game.p.char, c); Heim.setOutfit(outfit); UI.toast('✨ Steht dir super!');
      Heim.done(purpose === 'umziehen' ? 'umziehen' : purpose === 'schlafanzug' ? 'schlafanzug' : 'anziehen'); } }, { label: 'Schließen', cls: 'gray' }] });
};
// ---- Zähne putzen: hin und her wischen, du sagst, wann es reicht ----
Heim.brushTeeth = function (stepId) {
  const pl = Game.player, P = Heim.P; pl.pos.copy(P.sink); pl.person.group.rotation.y = 0; G.mode = 'task'; $('actions').style.display = 'none';
  Game.camTask = { target: P.sink.clone().setY(1.35).add(new THREE.Vector3(0, 0, 0.3)), dist: 1.9, pitch: 0.12, yaw: Math.PI * 0.6, tgtY: null };
  const brush = new THREE.Group(); mesh(new THREE.BoxGeometry(0.014, 0.17, 0.014), stdMat('#3fa9ff'), brush); mesh(new THREE.BoxGeometry(0.02, 0.03, 0.016), stdMat('#ffffff'), brush, 0, 0.09, 0.008); pl.person.setHand(brush);
  let rub = 0; Heim.teethT = 0;
  taskUI(`<div class="tbar"><div class="ttitle">🪥 Zähne putzen</div><div class="thint">Wisch mit dem Finger hin und her über den Bildschirm. Oben, unten, innen, außen – du sagst, wann es reicht.</div><div class="trow"><button class="btn pink" id="tDone">Ausspülen – fertig!</button></div></div>`);
  const mv = e => { if (e.buttons || e.pointerType === 'touch') { rub += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); pl.person.anim = 'drink'; Heim.teethT = 0.3; if (Math.random() < 0.1) UI.sfx('scrub'); } };
  $('c').addEventListener('pointermove', mv);
  $('tDone').onclick = () => { $('c').removeEventListener('pointermove', mv); taskUI(''); pl.person.setHand(null); G.mode = 'play'; $('actions').style.display = ''; UI._actSig = ''; Game.camTask = null; pl.person.anim = 'idle'; UI.toast(rub > 400 ? '😁 Strahlend weiß!' : '😁 Fertig!'); Heim.done(stepId); };
};
// ---- Haare machen & Schminken am Schminktisch ----
Heim.atVanity = function () { const pl = Game.player, P = Heim.P; pl.pos.copy(P.vanity); pl.person.group.rotation.y = Math.PI / 2; pl.mode = 'watch'; Game.watchCam = { cam: P.vanity.clone().add(new THREE.Vector3(0.95, 1.45, 0.5)), look: P.vanity.clone().add(new THREE.Vector3(0, 1.35, 0)) }; };
Heim.leaveVanity = function () { setTimeout(() => { if (Game.player.mode === 'watch') Game.standUp(); }, 1800); };
Heim.hair = function () {
  Heim.atVanity(); const c = Game.p.char; let style = c.hairStyle, tie = c.tie || '#26252b';
  const render = card => { card.querySelector('#hb').innerHTML = `<div class="items">${DATA.hairStyles.map(h => `<button class="item ${style === h.id ? 'on' : ''}" data-h="${h.id}">${h.name}</button>`).join('')}</div><div class="wrow"><b>🎀 Haargummi / Spange</b><div class="wsw">${['#26252b', '#ff5fa2', '#ffffff', '#c43a3a', '#9b5cff', '#ffd23f', '#3d6fd8'].map(col => `<button class="${tie === col ? 'on' : ''}" data-t="${col}" style="background:${col}"></button>`).join('')}</div></div>`;
    card.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { style = b.dataset.h; UI.sfx('click'); render(card); }); card.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tie = b.dataset.t; UI.sfx('click'); render(card); }); };
  UI.modal({ title: '💇 Haare machen', wide: true, html: '<p>Du sitzt vor deinem großen Spiegel. Wie willst du heute deine Haare?</p><div id="hb"></div>', onOpen: render,
    buttons: [{ label: 'So! 💁‍♀️', cls: 'pink', fn: () => { Object.assign(Game.p.char, { hairStyle: style, tie }); Heim.rebuildPlayer(); Heim.done('haare'); Heim.leaveVanity(); } }] });
};
Heim.makeup = function () {
  Heim.atVanity(); const c = Game.p.char; const m = { lips: c.lips || '', makeup: c.makeup || '', mascara: !!c.mascara, nails: c.nails || '', earrings: c.earrings || '' };
  const opt = (key, list, title) => `<div class="wrow"><b>${title}</b><div class="wsw">${list.map(([v, col, n]) => `<button class="${String(m[key]) === String(v) ? 'on' : ''}" data-k="${key}" data-v="${v}" title="${n}" style="background:${col}">${v === '' || v === false ? '✖' : ''}</button>`).join('')}</div></div>`;
  const render = card => { card.querySelector('#mb').innerHTML = opt('lips', [['', '#eee', 'ohne'], ['#d88a8a', '#d88a8a', 'Lipgloss natur'], ['#e86a9a', '#e86a9a', 'Pink'], ['#c0405a', '#c0405a', 'Beerenrot'], ['#c87060', '#c87060', 'Nude']], '💋 Lipgloss') +
      opt('makeup', [['', '#eee', 'ohne'], ['#c89aa8', '#c89aa8', 'Rosé'], ['#a87a5a', '#a87a5a', 'Braun'], ['#9a7ab8', '#9a7ab8', 'Lila'], ['#7a9ac8', '#7a9ac8', 'Blau']], '👁️ Lidschatten') +
      opt('mascara', [[false, '#eee', 'ohne'], [true, '#1a1210', 'Wimperntusche']], '🖌️ Wimperntusche') +
      opt('nails', [['', '#eee', 'ohne'], ['#ff5fa2', '#ff5fa2', 'Pink'], ['#c43a3a', '#c43a3a', 'Rot'], ['#9b5cff', '#9b5cff', 'Lila'], ['#6ab8e8', '#6ab8e8', 'Hellblau'], ['#f4f0e8', '#f4f0e8', 'Weiß']], '💅 Nagellack') +
      opt('earrings', [['', '#eee', 'ohne'], ['#e8c040', '#e8c040', 'Gold'], ['#d8d8e0', '#d8d8e0', 'Silber']], '💎 Ohrringe');
    card.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k, v = b.dataset.v; m[k] = k === 'mascara' ? v === 'true' : v; UI.sfx('click'); render(card); }); };
  UI.modal({ title: '💄 Schminken', wide: true, html: '<p>Ein bisschen oder gar nicht – wie du magst.</p><div id="mb"></div>', onOpen: render,
    buttons: [{ label: 'Fertig 💖', cls: 'pink', fn: () => { Object.assign(Game.p.char, { lips: m.lips || undefined, makeup: m.makeup || undefined, mascara: m.mascara, nails: m.nails || undefined, earrings: m.earrings || undefined }); Heim.rebuildPlayer(); Heim.done('schminken'); Heim.leaveVanity(); } }] });
};
// ---- Schule ----
const QUIZ = [
  ['7 × 8 = ?', ['54', '56', '64'], 1], ['Wie viele Beine hat ein Pferd?', ['4', '6', '2'], 0], ['Welches Wort schreibt man groß?', ['laufen', 'Pferd', 'schnell'], 1], ['48 : 6 = ?', ['8', '6', '9'], 0],
  ['Wie heißt ein Pferdekind?', ['Kalb', 'Fohlen', 'Welpe'], 1], ['Was frisst ein Pferd am liebsten?', ['Heu', 'Fleisch', 'Schokolade'], 0], ['125 + 75 = ?', ['190', '200', '210'], 1], ['Welcher Monat hat 28 oder 29 Tage?', ['Februar', 'Mai', 'Juli'], 0],
  ['Wie heißt die Mehrzahl von „Maus“?', ['Mauses', 'Mäuse', 'Mausen'], 1], ['9 × 9 = ?', ['81', '72', '99'], 0], ['Welches Tier ist ein Säugetier?', ['Delfin', 'Hai', 'Forelle'], 0], ['Welche Gangart ist am schnellsten?', ['Schritt', 'Trab', 'Galopp'], 2],
];
Heim.quiz = function (title, n, intro, done) {
  const qs = QUIZ.slice().sort(() => Math.random() - 0.5).slice(0, n); let i = 0, right = 0;
  const show = () => { const [q, a] = qs[i]; UI.modal({ title, wide: true, html: `${i === 0 ? `<p>${intro}</p>` : ''}<p><b>Frage ${i + 1} von ${n}:</b> ${q}</p><div class="items">${a.map((x, k) => `<button class="item" data-a="${k}">${x}</button>`).join('')}</div>`, buttons: [],
    onOpen: card => card.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const ok = +b.dataset.a === qs[i][2]; if (ok) right++; UI.sfx(ok ? 'ok' : 'click'); UI.toast(ok ? '✅ Richtig!' : `Hm, richtig wäre: ${qs[i][1][qs[i][2]]}`); i++; UI.closeModal(true); setTimeout(() => i < n ? show() : done(right), 500); }) }); };
  show();
};
Heim.goSchool = function () {
  Heim.dismountBike(); const pl = Game.player;
  Adv.fadeTo('🏫<br>Schule<br><small>Mathe, Deutsch, Sachkunde …</small>', () => { Game.p.clock = 12.9; pl.pos.copy(Heim.school).add(V(0, 3)); }, () => {
    Heim.quiz('🏫 In der Schule', 3, 'Deine Lehrerin stellt der Klasse ein paar Fragen:', r => { UI.flash('🔔 Schule ist aus!'); UI.toast(`Du hattest ${r} von 3 richtig. Jetzt schnell nach Hause zum Mittagessen!`, 4500); Heim.done('schule'); });
  });
};
Heim.homework = function () {
  const pl = Game.player, P = Heim.P; Game.sit({ pos: P.deskSit, rot: Math.PI, look: V(P.deskSit.x, P.deskSit.z - 0.6, 0.9) }); pl.pos.y = 0.05;
  Heim.quiz('📚 Hausaufgaben', 4, 'Du sitzt an deinem Schreibtisch. Heute auf:', r => { Game.standUp(); pl.pos.copy(P.desk); UI.toast(`📚 Hausaufgaben fertig! (${r} von 4 richtig)`); Heim.done('hausaufgaben'); });
};
// ---- Zum Stall radeln ----
Heim.toStableRide = function () {
  if (!Game.player.bike) Heim.mountBike(); const a = Heim.A(); const pm = Game.p.clock < 12 ? 'frueh' : 'nachmittag';
  if (Game.p.char.outfit !== 'reiten') { UI.toast('🏇 Zieh vorher deine Reitsachen an – sonst wird die Hose dreckig!'); }
  Adv.fadeTo('🚲💨<br>Du radelst zum Reitstall …<br><small>Die Sonne scheint, der Wind weht dir um die Nase</small>', () => {
    a.step = 'amStall'; a.stallMode = pm; Heim.applyStallPhases(); Heim.hideLeftBike();
    const p = Game.p; if (p.phase === 'zuhause') { p.phase = 'morgen'; } p.clock = Math.max(p.clock, PHASES[p.phase].start);
    Adv.go('main', V(4.5, 48.5), Math.PI); Heim.dismountBike(true);
  }, () => { UI.flash('🐴 Am Reitstall!'); UI.toast(`Dein Fahrrad steht am Fahrradständer am Tor. ${Game.horse.look.name} wartet schon!`, 4500); Game.applyPhase(); Game.save(); });
};
// Nachmittags ist der Stalltag kürzer (nach der Schule)
Heim.applyStallPhases = function (pp) {
  const a = (pp || Game.p || {}).alltag || {}; const k = a.stallMode === 'nachmittag';
  Object.assign(PHASES.morgen, k ? { start: 15, end: 16, name: 'Ankommen & Füttern' } : PHASES_ORIG.morgen);
  Object.assign(PHASES.tag, k ? { start: 16, end: 18.2, name: 'Reitzeit' } : PHASES_ORIG.tag);
  Object.assign(PHASES.entspannung, k ? { start: 18.2, end: 19, name: 'Entspannungszeit' } : PHASES_ORIG.entspannung);
  Object.assign(PHASES.abend, k ? { start: 19, end: 21.5, name: 'Abend' } : PHASES_ORIG.abend);
};
// Nach Hause (abends automatisch, sonst über den Fahrradständer)
Heim.goHome = function (evening) {
  if (!Adv.canLeave()) return; const a = Heim.A(), p = Game.p;
  if (Game.hs.where === 'led' || Game.hs.where === 'ridden') { UI.toast(`Bring ${Game.horse.look.name} erst in die Box!`); return; }
  Adv.fadeTo(evening ? `🌙🚲<br>Gute Nacht, ${p.horse.name}!<br><small>Du radelst nach Hause zum Abendessen</small>` : '🚲💨<br>Ab nach Hause!', () => {
    if (evening || p.clock >= 16) { a.step = 'abendessen'; p.clock = Math.max(p.clock, 19.4); }
    else if (a.step === 'amStall') { a.step = p.clock < 14 ? 'mittag' : 'abendessen'; p.clock = Math.max(p.clock, p.clock < 14 ? 13 : 19.4); }
    Heim.clearInv(); p.phase = 'zuhause'; if (World.parkedBike) World.parkedBike.visible = false;
    Adv.go('heim', Heim.P.shed.clone().add(V(0, 2)), Math.PI); Heim.placeFamily(); Heim.mountBike(); Heim.dismountBike(); Heim.parked.visible = true;
  }, () => { UI.flash('🏡 Zu Hause'); UI.toast(`🐕 ${Heim.dogName()} kommt dir schwanzwedelnd entgegen!`); });
};
// Stallsachen bleiben am Stall
Heim.clearInv = function () { const p = Game.p; ['halfter', 'strick', 'putzkasten', 'sattel', 'satteldecke', 'trense', 'decke', 'eimer', 'mistgabel', 'schubkarre', 'stroh', 'heu', 'getraenk'].forEach(i => delete p.inv[i]); if (Game.updateInv) Game.updateInv(); if (Game.refreshCarry) Game.refreshCarry(); UI._actSig = ''; };
// Schlafen → neuer Tag
Heim.sleep = function () {
  const p = Game.p; Heim.lieInBed();
  Adv.fadeTo(`🌙✨<br>Gute Nacht, ${p.name}!<br><small>Schlaf gut 💤</small>`, () => {
    p.day++; p.d = Game.freshDay(); p.karre = 'leer';
    ['halfter', 'strick', 'putzkasten', 'sattel', 'satteldecke', 'trense', 'decke', 'eimer', 'mistgabel', 'schubkarre', 'stroh', 'heu', 'getraenk'].forEach(i => delete p.inv[i]);
    p.hs.where = 'box'; Game.placeHorse(); World.forks.forEach(f => f.visible = true); World.barrows.forEach(b => b.visible = true); World.boxDoors.forEach(d => World.setBoxDoor(d, false)); if (Game.teach) Game.stopTeach();
    p.phase = 'zuhause'; p.clock = 6.5; p.alltag = { step: 'wecker', day: p.day, stallMode: Heim.weekend() ? 'frueh' : 'nachmittag' }; Heim.applyStallPhases();
    Heim.setOutfit('schlafanzug'); Game.newWeather(); Game.checkArrivals(); Heim.placeFamily(); Heim.lieInBed(); Game.save();
  }, () => { Heim.alarm(true); UI.toast('⏰ Riiiing! Dein Wecker klingelt!', 4000); });
};

// Familie & Tagesplan-Fenster
Heim.familyMenu = function () {
  const p = Game.p; p.family = p.family || {};
  UI.modal({ title: '👨‍👩‍👧‍👦 Deine Familie', wide: true, html: `<p>Hier kannst du die Namen ändern.</p>${Heim.FAM.map(f => `<p><b>${f.def}:</b> <input id="fn_${f.id}" value="${Heim.famName(f.id)}" maxlength="20"></p>`).join('')}<p><b>🐕 Euer Border Collie:</b> <input id="fn_dog" value="${Heim.dogName()}" maxlength="20"></p><p><b>🏡 Familienname:</b> <input id="fn_last" value="${p.familyName || 'Lindner'}" maxlength="20"></p>`,
    buttons: [{ label: 'Speichern', cls: 'pink', fn: () => { Heim.FAM.forEach(f => { const v = $('fn_' + f.id).value.trim(); if (v) p.family[f.id] = v; }); const d = $('fn_dog').value.trim(); if (d) p.family.dog = d; const l = $('fn_last').value.trim(); if (l) p.familyName = l; Game.save(); UI.toast('💾 Gespeichert!'); } }, { label: 'Schließen', cls: 'gray' }] });
};
Heim.planMenu = function () {
  const list = Heim.steps(), cur = list.findIndex(s => s.id === Heim.A().step);
  UI.modal({ title: `📅 Dein ${Heim.weekday()}`, wide: true, html: `<div class="tl">${list.map((s, k) => `<div>${k < cur ? '✅' : k === cur ? '👉' : '⬜'} ${String(Math.floor(s.clock)).padStart(2, '0')}:${String(Math.round((s.clock % 1) * 60)).padStart(2, '0')} · ${s.icon} ${s.t}</div>`).join('')}</div><p class="hint">Du kannst auch einfach so mit dem 🚲 Fahrrad zum Stall fahren oder durch Lindenau radeln.</p>`,
    buttons: [{ label: 'Schritt überspringen ⏭️', cls: 'gray', fn: () => { const s = Heim.step(); if (s && s.id !== 'stall') { if (s.id === 'wecker') { Heim.wakeUp(); return; } Heim.done(s.id); } } }, { label: 'OK', cls: 'pink' }] });
};

// Laufen: Hund folgt, Familie bewegt sich ein wenig
Heim.update = function (dt, focus) {
  if (!Heim.P) return; const pl = Game.player, P = Heim.P;
  PHASES.zuhause.name = Heim.partName();
  if (Game.p.phase === 'zuhause' && G.mode === 'play' && !UI.modalOpen) Game.p.clock = Math.min(23.5, Game.p.clock + dt / 240);
  Heim.fam.forEach(f => f.p.update(dt));
  const d = Heim.dog; if (d) { const q = d.group.position, tx = pl.pos.x - Math.sin(pl.person.group.rotation.y) * 1.6, tz = pl.pos.z - Math.cos(pl.person.group.rotation.y) * 1.6, dd = dist2(q.x, q.z, tx, tz);
    const st = Heim.step(); const sleepy = st && (st.id === 'wecker');
    if (sleepy) { q.set(P.dogBed.x, 0, P.dogBed.z); d.speed = 0; d.anim = 'lie'; }
    else { const want = dd > 1.2 ? Math.min(pl.bike ? 9 : 6, dd * 2) : 0; d.speed += (want - d.speed) * Math.min(1, dt * 4); if (dd > 0.2 && d.speed > 0.05) { const a = Math.atan2(tx - q.x, tz - q.z); d.group.rotation.y += angDiff(d.group.rotation.y, a) * Math.min(1, dt * 8); q.x += Math.sin(d.group.rotation.y) * d.speed * dt; q.z += Math.cos(d.group.rotation.y) * d.speed * dt; World.collide(q, 0.3); }
      if (dd > 30) q.set(tx, 0, tz); d.anim = d.speed < 0.1 ? (d.happy > 0 ? 'sit' : 'stand') : 'run'; }
    d.happy = Math.max(0, (d.happy || 0) - dt); updateDogModel(d, dt); }
  if (Heim.showerFx) { const { drops, steam } = Heim.showerFx; drops.children.forEach(o => { o.position.y -= o.userData.v * dt; if (o.position.y < 0.1) o.position.y = 2.0; }); steam.material.opacity = Math.min(0.45, steam.material.opacity + dt * 0.08); }
  if (Heim.teethT > 0) { Heim.teethT -= dt; if (Heim.teethT <= 0) pl.person.anim = 'idle'; }
  if (pl.bike) Heim.parked.visible = false;
};

// ---------------------------------------------------------------
// 6) Einbindung ins Spiel
// ---------------------------------------------------------------
// Fahrrad: schneller fahren
const _goalA = Adv.goal; Adv.goal = function () { if (Adv.cur === 'heim') return Heim.goal(); return _goalA(); };
const _hudA = Adv.hud; Adv.hud = function (gl) { if (Adv.cur === 'heim') return Heim.hud(gl); return _hudA(gl); };
const _advActionsA = Adv.actions;
Adv.actions = function () {
  if (Adv.cur !== 'heim') return _advActionsA();
  const A = [], add = (icon, label, fn, cls) => A.push({ icon, label, fn, cls }); const fp = Adv.focus(), near = (v, r) => v && dist2(fp.x, fp.z, v.x, v.z) < r;
  Heim.actions(add, near, fp); add('📸', 'Foto machen', () => Game.takePhoto()); return A;
};
// Am Hof: am Fahrradständer nach Hause radeln
const _actionsA = Game.actions;
Game.actions = function () {
  const A = _actionsA(); if (Adv.away() || !Game.p || !World.P.bikeRack) return A;
  const pp = Game.player.pos; if (Game.player.mode === 'walk' && dist2(pp.x, pp.z, World.P.bikeRack.x, World.P.bikeRack.z) < 4.5) A.unshift({ icon: '🚲', label: 'Mit dem Fahrrad nach Hause', fn: () => Heim.goHome(false), cls: Game.p.phase === 'abend' ? 'pink' : '' });
  return A;
};
// Abends: statt "Gute Nacht" am Stall radelst du nach Hause
const _endDayA = Game.endDay;
Game.endDay = function () { if (Game.p && Game.p.alltag) Heim.goHome(true); else _endDayA(); };
// Spielstart: neue Spielstände beginnen zu Hause im Bett, alte bekommen die Neuigkeit
const _startA = Game.start;
Game.start = function (p, first) {
  const fresh = !p.alltag; if (fresh) p.alltag = first ? { step: 'wecker', day: p.day, stallMode: 'nachmittag' } : { step: 'amStall', day: p.day, stallMode: 'frueh' };
  if (!p.char.outfit) p.char.outfit = 'reiten';
  Heim.applyStallPhases(p);
  _startA(p, first);
  const a = p.alltag;
  if (a.step !== 'amStall') {
    if (p.phase !== 'zuhause') p.phase = 'zuhause';
    setTimeout(() => { Heim.clearInv(); Adv.build('heim'); Adv.go('heim', Heim.P.door.clone(), Math.PI); Heim.placeFamily(); if (a.step === 'wecker') { Heim.lieInBed(); Heim.alarm(true); UI.toast('⏰ Riiiing! Dein Wecker klingelt!', 4000); } UI.closeModal(true);
      if (first) setTimeout(() => UI.modal({ title: '🏡 Willkommen zu Hause!', wide: true, html: `<p>Du wohnst mit deiner Familie in <b>Lindenau</b> – mit Mama, Papa, deinem großen Bruder, deiner kleinen Schwester und eurem Border Collie <b>${Heim.dogName()}</b>.</p><p>Morgens machst du dich fertig und gehst zur Schule. Nachmittags radelst du mit dem 🚲 zum Stall zu <b>${p.horse.name}</b>.</p><p>👉 Oben links steht immer, was als Nächstes dran ist.</p>`, buttons: [{ label: "Los geht's!", cls: 'pink' }] }), 600);
    }, 50);
  } else if (fresh) setTimeout(() => { if (UI.modalOpen) return; UI.modal({ title: '✨ Neu: Dein Zuhause!', wide: true, html: `<p>Du hast jetzt ein <b>Zuhause in Lindenau</b>: ein riesiges Zimmer mit Schreibtisch, Schminktisch, eigenem Bad und großem Kleiderschrank – und deine Familie mit eurem Border Collie!</p><p>🚲 Am <b>Fahrradständer vorne am Hoftor</b> kannst du jederzeit nach Hause radeln. Abends fährst du automatisch heim, isst mit deiner Familie und gehst schlafen. Morgens klingelt der Wecker – und dann geht's zur Schule.</p><p>Außerdem neu: Hufe musst du jetzt hochheben, Sattel & Co. ziehst du mit dem Finger aufs Pferd, und es gibt <b>Außenboxen</b> mit Abschwitzdecken hinter der Reithalle.</p>`, buttons: [{ label: 'Super! 😍', cls: 'pink' }] }); }, 1500);
};
// Speichern: zu Hause Position merken
