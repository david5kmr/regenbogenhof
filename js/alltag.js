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
  // Paddockboxen: jede Box hat hinten eine Außentür und dahinter einen eigenen Auslauf im Freien
  Heim.buildPaddocks(scene, g, { white, wood, dark, roofM, metal });
  // Sattelkammer im blauen Reitstall (für die Schulpferde)
  { const skM = stdMat('#f3d9a8', { map: TEX.planks });
    wallLine(g, skM, 'z', -40.5, -20, -12, [[-17.6, -15.6]], 2.5, 0.2); wallLine(g, skM, 'x', -20, -46, -40.5, [], 2.5, 0.2);
    const sk = makeSign('🧰 Sattelkammer', { posts: false, y: 0, w: 2.2, h: 0.55, border: '#9b5cff' }); sk.position.set(-40.35, 2.75, -16.6); sk.rotation.y = Math.PI / 2; g.add(sk);
    for (let k = 0; k < 5; k++) World.makeRack([-45.6, -19.2 + k * 1.5, Math.PI / 2], { saddle: pick(['#7a4a24', '#26252b', '#3a2414']), pad: pick(DATA.tackColors).hex, bridle: '#3a2414' }, null);
    for (let k = 0; k < 4; k++) mesh(new THREE.TorusGeometry(0.12, 0.025, 6, 14), stdMat(pick(['#9b5cff', '#ff5fa2', '#2f6fd8', '#3cb84a', '#ffd23f'])), g, -41.2 - k * 1.1, 1.5, -12.35, false);
    // Putzkisten & Spind
    for (let k = 0; k < 3; k++) bx(0.6, 0.35, 0.4, stdMat(pick(['#ff5fa2', '#2f6fd8', '#3cb84a', '#9b5cff'])), -42 - k * 1.2, 0.18, -12.6, g);
    bx(1.2, 2.0, 0.6, stdMat('#8a9aa8', { metalness: 0.4, roughness: 0.5 }), -44.6, 1.0, -12.5, g); }
  // Radweg nach Lindenau: geht hinter dem Hoftor los
  World.P.radwegOut = V(0, 72); World.P.radwegIn = V(0, 66);
  { const rs = makeSign('🚲 Radweg nach Lindenau 🏡', { w: 3.4, h: 0.6, y: 1.9, border: '#2f6fd8', bg: '#f6e2bb', fg: '#5a3418' }); rs.position.set(3.6, 0, 70); rs.rotation.y = Math.PI; scene.add(rs); }
  // Fahrradständer am Hoftor
  World.P.bikeRack = V(8.5, 47);
  const rack = new THREE.Group(); rack.position.set(8.5, 0, 47.5); scene.add(rack);
  for (let k = 0; k < 4; k++) mesh(new THREE.TorusGeometry(0.4, 0.03, 6, 16, Math.PI), metal, rack, -1.2 + k * 0.8, 0, 0, false);
  const pb = makeBike('#2f6fd8'); pb.position.set(-1.2, 0, 0.05); pb.rotation.y = Math.PI / 2; rack.add(pb); World.parkedBike = pb; pb.visible = false;
};
const _worldUpdateA = World.update;
World.update = function (dt, t, px, pz) {
  _worldUpdateA(dt, t, px, pz);
  (World.outHorses || []).forEach(o => { if (dist2(px, pz, o.h.pos.x, o.h.pos.z) > 70) return; o.t -= dt; if (o.t < 0) { o.t = rand(3, 9); o.h.headTarget = Math.random() < 0.25 ? 0.6 : 0; o.h.heading = Math.PI + rand(-0.25, 0.25); } o.h.update(dt); });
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
      const sg = makeSign('🏫 Gymnasium Lindenau', { posts: false, y: 0, w: 5.5, h: 0.9, border: '#2f5d8a' }); sg.position.set(0, 4.6, 8.2); g.add(sg);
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
  wallLine(g, innerP, 'x', z1 + 11, x1 + 7, x1 + 13, [[x1 + 10.6, x1 + 12.4]], 3.0, 0.16);   // Zimmer | Flur (Tür)
  wallLine(g, innerB, 'z', x1 + 7, z1 + 11, z2, [], 3.0, 0.16);                          // Bad | Flur
  wallLine(g, innerB, 'x', z1 + 11, x1, x1 + 7, [[x1 + 1.9, x1 + 3.7]], 3.0, 0.17); // Bad-Tür zum Zimmer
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
    const labels = ['✨ Feierlich', '🎒 Schule', '🏇 Reiten', '👟 Schuhe']; labels.forEach((t, k) => { const dx = wx - 1.5 + k * 1.0; bx(0.96, 2.3, 0.04, stdMat(['#ff9cc4', '#8fcaff', '#c6a2ff', '#9ee6b4'][k], { roughness: 0.5 }), dx, 1.2, wz + 0.42, g); bx(0.03, 0.3, 0.03, stdMat('#c8a868', { metalness: 0.7 }), dx + 0.38, 1.2, wz + 0.46, g);
      const s = makeSign(t, { posts: false, y: 0, w: 0.9, h: 0.22, border: '#c8a868' }); s.position.set(dx, 2.15, wz + 0.46); g.add(s); });
    P.wardrobe = V(wx, wz + 1.6); }
  // Poster & Pferdebilder, Regal mit Pokalen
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
  Heim.decorate(g, x1, z1, z2);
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
  { id: 'haare', t: 'Haare bürsten & frisieren (im Bad)', icon: '💇', at: 'sink', clock: 7.5, part: 'morgen' },
  { id: 'schminken', t: 'Schminken', icon: '💄', at: 'vanity', clock: 7.55, part: 'morgen' },
  { id: 'schule', t: 'Zur Schule gehen', icon: '🏫', at: 'school', clock: 7.7, part: 'schule', school: true },
  { id: 'mittag', t: 'Mittagessen', icon: '🍝', at: 'table', clock: 13.2, part: 'mittag' },
  { id: 'hausaufgaben', t: 'Hausaufgaben am Schreibtisch', icon: '📚', at: 'desk', clock: 14.0, part: 'mittag', school: true },
  { id: 'umziehen', t: 'Reitsachen anziehen', icon: '🏇', at: 'wardrobe', clock: 14.6, part: 'mittag' },
  { id: 'stall', t: 'Mit dem Fahrrad zum Stall', icon: '🚲', at: 'toStable', clock: 14.8, part: 'mittag' },
  { id: 'abendessen', t: 'Abendessen mit der Familie', icon: '🥨', at: 'table', clock: 19.5, part: 'abend' },
  { id: 'abschminken', t: 'Abschminken', icon: '🧴', at: 'vanity', clock: 19.9, part: 'abend' },
  { id: 'duschenAbend', t: 'Duschen', icon: '🚿', at: 'showerFront', clock: 20.0, part: 'abend' },
  { id: 'zaehneAbend', t: 'Zähne putzen', icon: '🪥', at: 'sink', clock: 20.2, part: 'abend' },
  { id: 'haareAbend', t: 'Neue Frisur für die Nacht (im Bad)', icon: '💇', at: 'sink', clock: 20.3, part: 'abend' },
  { id: 'schlafanzug', t: 'Schlafanzug anziehen', icon: '🌙', at: 'wardrobe', clock: 20.4, part: 'abend' },
  { id: 'ranzen', t: 'Schulranzen für morgen packen', icon: '🎒', at: 'desk', clock: 20.5, part: 'abend', schoolTomorrow: true },
  { id: 'schlafen', t: 'Ins Bett gehen', icon: '🛏️', at: 'bed', clock: 20.6, part: 'abend' },
];
Heim.A = () => { const p = Game.p; if (!p.alltag) p.alltag = { step: 'stall', day: p.day }; return p.alltag; };
Heim.weekendTomorrow = () => { const d = (Game.p.day + 1) % 7; return d === 6 || d === 0; };
Heim.steps = () => Heim.STEPS.filter(s => !(s.school && Heim.weekend()) && !(s.schoolTomorrow && Heim.weekendTomorrow()));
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
      abendessen: () => Heim.meal('abendessen'), zaehneAbend: () => Heim.brushTeeth('zaehneAbend'), abschminken: () => Heim.removeMakeup(), duschenAbend: () => Heim.shower('duschenAbend'), haareAbend: () => Heim.hair('haareAbend'), ranzen: () => Heim.packBag(), schlafanzug: () => Heim.putOn('schlafanzug', 'schlafanzug'), schlafen: () => Heim.sleep() };
    if (st.id !== 'stall' && st.at !== 'toStable' && at(st.at, st.at === 'school' ? 5 : 2.4) && doIt[st.id] && !(pl.bike && st.at !== 'school')) add(st.icon, st.t, doIt[st.id], 'pink');
  }
  // Fahrrad
  if (!pl.bike && near(P.shed, 3.2)) add('🚲', 'Aufs Fahrrad steigen', () => Heim.mountBike(), st && st.id === 'stall' ? 'pink' : '');
  if (pl.bike) { if (near(P.shed, 3.2)) add('🅿️', 'Fahrrad abstellen', () => { Heim.dismountBike(); Heim.parked.visible = true; }); else if (!World.inZone('haus', fp.x, fp.z)) add('🛑', 'Absteigen & schieben', () => { Heim.dismountBike(); Heim.leftBike = pl.pos.clone(); Heim.showLeftBike(); }); }
  if (!pl.bike && Heim.leftBike && near(Heim.leftBike, 2.5)) add('🚲', 'Wieder aufs Fahrrad', () => { Heim.hideLeftBike(); Heim.mountBike(); });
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
Heim.shower = function (stepId = 'duschen') {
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
  const finish = () => { taskUI(''); World.scene.remove(drops, steam); Heim.showerFx = null; pl.person.group.visible = true; pl.pos.copy(P.showerFront); pl.pos.y = 0; G.mode = 'play'; $('actions').style.display = ''; UI._actSig = ''; Game.camTask = null; UI.toast('🧖‍♀️ Frisch geduscht!'); Heim.done(stepId); };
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
    if (tab === 'schuhe' || tab === 'reiten') { const rs = `<div class="wrow"><b>🏇 Zum Reiten trage ich:</b><div class="tabs">${[['stiefel', '👢 Reitstiefel'], ['stiefelette', '🥾 Stiefeletten']].map(([v, n]) => `<button class="btn small ${(c.ridingShoe || 'stiefel') === v ? 'pink' : 'gray'}" data-k="ridingShoe" data-c="${v}">${n}</button>`).join(' ')}</div></div>` + sw('boots', ['#26252b', '#5a3a22', '#8a5a32', '#ffffff', '#3a2414'], (c.ridingShoe === 'stiefelette' ? '🥾 Stiefeletten' : '👢 Reitstiefel') + ' – Farbe');
      if (tab === 'reiten') return sw('shirt', WCOL, '👚 Reitshirt') + sw('pants', ['#f4f4f4', '#26252b', '#8a5a32', '#3d5a80', '#e8d8c0', '#f4b8c8'], '🩳 Reithose') + sw('helmet', ['#26252b', '#9b5cff', '#ff5fa2', '#3d6fd8', '#ffffff', '#8a5a32'], '⛑️ Reithelm') + rs;
      return rs + sw('sneaker', ['#f6f6f4', '#26252b', '#ff5fa2', '#3d6fd8'], '👟 Turnschuhe') + sw('ballerina', ['#26252b', '#ffffff', '#c8a868', '#ff5fa2'], '🩰 Ballerinas'); }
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
Heim.hair = function (stepId = 'haare') {
  const pl = Game.player, P = Heim.P; pl.pos.copy(P.sink); pl.person.group.rotation.y = 0; G.mode = 'task'; $('actions').style.display = 'none';
  Game.camTask = { target: P.sink.clone().setY(1.4).add(new THREE.Vector3(0, 0, 0.3)), dist: 1.7, pitch: 0.12, yaw: Math.PI * 0.62, tgtY: null };
  const brush = new THREE.Group(); mesh(new THREE.BoxGeometry(0.03, 0.14, 0.02), stdMat('#ff8fc1'), brush, 0, -0.02, 0); const head = mesh(new THREE.BoxGeometry(0.06, 0.1, 0.03), stdMat('#ff5fa2'), brush, 0, 0.1, 0);
  for (let k = 0; k < 12; k++) mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.03, 3), stdMat('#26252b'), head, -0.02 + (k % 3) * 0.02, -0.035 + Math.floor(k / 3) * 0.024, 0.02).rotation.x = Math.PI / 2;
  pl.person.setHand(brush); let rub = 0;
  const end = () => { $('c').removeEventListener('pointermove', mv); pl.person.setHand(null); taskUI(''); G.mode = 'play'; $('actions').style.display = ''; UI._actSig = ''; Game.camTask = null; pl.person.anim = 'idle'; };
  const mv = e => { if (e.buttons || e.pointerType === 'touch') { rub += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); pl.person.anim = 'drink'; Heim.teethT = 0.3; if (Math.random() < 0.08) UI.sfx('scrub'); } };
  $('c').addEventListener('pointermove', mv);
  taskUI(`<div class="tbar"><div class="ttitle">💇 Haare bürsten</div><div class="thint">Wisch mit dem Finger über den Bildschirm und bürste deine Haare schön durch – von oben nach unten. Du entscheidest, wann sie glänzen.</div><div class="trow"><button class="btn pink" id="hDone">Jetzt Frisur machen 🎀</button></div></div>`);
  $('hDone').onclick = () => { end(); UI.toast(rub > 500 ? '✨ Die Haare glänzen richtig!' : '💇 Gekämmt!'); Heim.hairStyle(stepId); };
};
Heim.hairStyle = function (stepId = 'haare') {
  const c = Game.p.char; let style = c.hairStyle, tie = c.tie || '#26252b'; Heim._hairMorning = stepId === 'haareAbend' ? c.hairStyle : null;
  const render = card => { card.querySelector('#hb').innerHTML = `<div class="items">${DATA.hairStyles.map(h => `<button class="item ${style === h.id ? 'on' : ''}" data-h="${h.id}">${h.name}</button>`).join('')}</div><div class="wrow"><b>🎀 Haargummi / Spange</b><div class="wsw">${['#26252b', '#ff5fa2', '#ffffff', '#c43a3a', '#9b5cff', '#ffd23f', '#3d6fd8', '#3cb84a', '#e8c040'].map(col => `<button class="${tie === col ? 'on' : ''}" data-t="${col}" style="background:${col}"></button>`).join('')}</div></div>`;
    card.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { style = b.dataset.h; UI.sfx('click'); render(card); }); card.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tie = b.dataset.t; UI.sfx('click'); render(card); }); };
  UI.modal({ title: '💇 Frisur vor dem Badspiegel', wide: true, html: `<p>${stepId === 'haareAbend' ? 'Welche Frisur machst du dir für die Nacht? (Ein lockerer Zopf oder geflochten hält gut beim Schlafen.)' : 'Wie willst du heute deine Haare?'}</p><div id="hb"></div>`, onOpen: render,
    buttons: [{ label: 'So! 💁‍♀️', cls: 'pink', fn: () => { if (stepId === 'haareAbend' && style === Heim._hairMorning) { UI.toast('💇 Mach dir eine NEUE Frisur für die Nacht!'); return true; } Object.assign(Game.p.char, { hairStyle: style, tie }); Heim.rebuildPlayer(); Heim.done(stepId); } }] });
};
Heim.makeup = function () {
  Heim.atVanity(); const c = Game.p.char; const K = ['lips', 'makeup', 'mascara', 'nails', 'earrings', 'blush', 'liner', 'glitter', 'freckles'];
  const m = {}; K.forEach(k => m[k] = c[k] === undefined || c[k] === null ? '' : c[k]); m.mascara = !!c.mascara; m.glitter = !!c.glitter; m.freckles = !!c.freckles;
  const opt = (key, list, title) => `<div class="wrow"><b>${title}</b><div class="wsw">${list.map(([v, col, n]) => `<button class="${String(m[key]) === String(v) ? 'on' : ''}" data-k="${key}" data-v="${v}" title="${n}" style="background:${col}">${v === '' || v === false ? '✖' : ''}</button>`).join('')}</div></div>`;
  const val = () => { const o = {}; K.forEach(k => o[k] = (m[k] === '' ? undefined : m[k])); o.mascara = !!m.mascara; o.glitter = !!m.glitter; o.freckles = !!m.freckles; return o; };
  const preview = card => { const cv = card.querySelector('#mkPrev'); if (!cv) return; const L = Object.assign({}, Game.player.person.look || c, c, val()); let img; try { img = faceTexture(L, false).image; } catch (e) { return; }
    const [u, v] = faceUV(0, -0.008, img.width, img.height), [u2] = faceUV(0.05, -0.006, img.width, img.height), hw = Math.abs(u2 - u), hh = hw * 1.05; const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); x.drawImage(img, u - hw, v - hh, hw * 2, hh * 2, 0, 0, cv.width, cv.height); };
  const render = card => { card.querySelector('#mb').innerHTML =
      opt('lips', [['', '#eee', 'ohne'], ['#d88a8a', '#d88a8a', 'Natur'], ['#f2a0b8', '#f2a0b8', 'Rosa'], ['#e86a9a', '#e86a9a', 'Pink'], ['#c0405a', '#c0405a', 'Beerenrot'], ['#d8303a', '#d8303a', 'Rot'], ['#e8806a', '#e8806a', 'Koralle'], ['#c87060', '#c87060', 'Nude'], ['#9a5aa8', '#9a5aa8', 'Lila']], '💋 Lippenstift & Lipgloss') +
      opt('makeup', [['', '#eee', 'ohne'], ['#e0a8b8', '#e0a8b8', 'Rosé'], ['#a87a5a', '#a87a5a', 'Braun'], ['#d8b060', '#d8b060', 'Gold'], ['#9a7ab8', '#9a7ab8', 'Lila'], ['#7a9ac8', '#7a9ac8', 'Blau'], ['#6aa880', '#6aa880', 'Grün'], ['#c8c8d0', '#c8c8d0', 'Silber'], ['#e878a8', '#e878a8', 'Pink']], '👁️ Lidschatten') +
      opt('glitter', [[false, '#eee', 'ohne'], [true, 'linear-gradient(135deg,#fff,#ffd878,#fff,#ffc8e0)', 'Glitzer']], '✨ Glitzer auf die Lider') +
      opt('liner', [['', '#eee', 'ohne'], ['#141010', '#141010', 'Schwarz'], ['#5a3a22', '#5a3a22', 'Braun'], ['#2f4a9a', '#2f4a9a', 'Blau'], ['#6a3a8a', '#6a3a8a', 'Lila']], '✏️ Eyeliner') +
      opt('mascara', [[false, '#eee', 'ohne'], [true, '#1a1210', 'Wimperntusche']], '🖌️ Wimperntusche') +
      opt('blush', [['', '#eee', 'ohne'], ['#f08aa0', '#f08aa0', 'Rosa'], ['#f0a080', '#f0a080', 'Pfirsich'], ['#d0607a', '#d0607a', 'Beere']], '🌸 Rouge') +
      opt('freckles', [[false, '#eee', 'ohne'], [true, 'radial-gradient(circle at 30% 40%,#a0603a 2px,transparent 3px),radial-gradient(circle at 65% 60%,#a0603a 2px,transparent 3px),#f4d8c0', 'Sommersprossen']], '🟤 Sommersprossen') +
      opt('nails', [['', '#eee', 'ohne'], ['#ff5fa2', '#ff5fa2', 'Pink'], ['#f6b8cc', '#f6b8cc', 'Rosa'], ['#c43a3a', '#c43a3a', 'Rot'], ['#9b5cff', '#9b5cff', 'Lila'], ['#6ab8e8', '#6ab8e8', 'Hellblau'], ['#e8c040', '#e8c040', 'Gold'], ['#f4f0e8', '#f4f0e8', 'Weiß'], ['#26252b', '#26252b', 'Schwarz']], '💅 Nagellack') +
      opt('earrings', [['', '#eee', 'ohne'], ['#e8c040', '#e8c040', 'Gold'], ['#d8d8e0', '#d8d8e0', 'Silber'], ['#ff8fc1', '#ff8fc1', 'Rosa'], ['#f8f4ec', '#f8f4ec', 'Perlen']], '💎 Ohrringe');
    card.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k, v = b.dataset.v; m[k] = (k === 'mascara' || k === 'glitter' || k === 'freckles') ? v === 'true' : v; UI.sfx('click'); render(card); }); preview(card); };
  UI.modal({ title: '💄 Schminken am Schminktisch', wide: true, html: '<div class="mkwrap"><canvas id="mkPrev" width="220" height="230"></canvas><div><p>So viel oder so wenig du magst – im Spiegel siehst du dich.</p><div id="mb"></div></div></div>', onOpen: render,
    buttons: [{ label: 'Alles abschminken', cls: 'gray', fn: card => { K.forEach(k => m[k] = ''); m.mascara = m.glitter = m.freckles = false; render(card); return true; } },
      { label: 'Fertig 💖', cls: 'pink', fn: () => { Object.assign(Game.p.char, val()); Heim.rebuildPlayer(); Heim.done('schminken'); Heim.leaveVanity(); } }] });
};

// ---- Abends abschminken: mit dem Wattepad über das Gesicht wischen ----
Heim.MK_KEYS = ['lips', 'makeup', 'mascara', 'nails', 'earrings', 'blush', 'liner', 'glitter'];
Heim.removeMakeup = function () {
  const c = Game.p.char, has = Heim.MK_KEYS.some(k => c[k] && k !== 'nails' && k !== 'earrings');
  Heim.atVanity(); G.mode = 'task'; $('actions').style.display = 'none'; const pl = Game.player;
  const pad = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.008, 14), stdMat('#ffffff', { roughness: 1 }), pad, 0, 0.06, 0).rotation.x = Math.PI / 2; pl.person.setHand(pad);
  let rub = 0; const need = has ? 1400 : 300;
  const bar = () => { const el = $('mkBar'); if (el) el.style.width = Math.min(100, rub / need * 100) + '%'; };
  const mv = e => { if (e.buttons || e.pointerType === 'touch') { rub += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); pl.person.anim = 'drink'; Heim.teethT = 0.3; if (Math.random() < 0.06) UI.sfx('scrub'); bar(); if (rub >= need) finish(); } };
  const finish = () => { if (Heim._mkDone) return; Heim._mkDone = true; $('c').removeEventListener('pointermove', mv); taskUI(''); pl.person.setHand(null); pl.person.anim = 'idle';
    Heim.MK_KEYS.forEach(k => { if (k === 'nails') return; c[k] = (k === 'mascara' || k === 'glitter') ? false : undefined; }); Heim.rebuildPlayer();
    G.mode = 'play'; $('actions').style.display = ''; UI._actSig = ''; UI.toast(has ? '🧴 Alles abgeschminkt – die Haut kann jetzt atmen!' : '🧴 Gesicht gereinigt – schön frisch!'); Heim.done('abschminken'); Heim.leaveVanity(); };
  Heim._mkDone = false; $('c').addEventListener('pointermove', mv);
  taskUI(`<div class="tbar"><div class="ttitle">🧴 Abschminken</div><div class="thint">${has ? 'Etwas Reinigungsmilch aufs Wattepad – und dann mit dem Finger über den Bildschirm wischen, bis Lippenstift, Lidschatten und Wimperntusche weg sind. Ohrringe kommen in die Schmuckschale.' : 'Du bist heute ungeschminkt – trotzdem einmal mit dem Wattepad das Gesicht reinigen. Wisch mit dem Finger über den Bildschirm.'}</div>
    <div style="background:#fff3;border-radius:8px;height:14px;width:240px;margin:6px auto;overflow:hidden"><div id="mkBar" style="background:#ff8fc1;height:100%;width:0%"></div></div></div>`);
};
// ---- Schulranzen für morgen packen: Stundenplan anschauen und die richtigen Sachen einpacken ----
Heim.packBag = function () {
  const pl = Game.player, P = Heim.P, a = Heim.A(); Game.sit({ pos: P.deskSit, rot: Math.PI, look: V(P.deskSit.x, P.deskSit.z - 0.6, 0.9) }); pl.pos.y = 0.05;
  const SUB = { Mathe: '🔢', Deutsch: '📖', Englisch: '🇬🇧', Bio: '🌿', Erdkunde: '🌍', Musik: '🎵', Kunst: '🎨', Sport: '⚽' };
  const tomorrow = WDAYS[(Game.p.day + 1) % 7];
  const plan = Object.keys(SUB).sort(() => Math.random() - 0.5).slice(0, 5);
  const always = [['maeppchen', '✏️ Federmäppchen'], ['heft', '📒 Hausaufgabenheft'], ['flasche', '💧 Trinkflasche']];
  const items = always.concat(Object.keys(SUB).map(f => [f, f === 'Sport' ? '👟 Sportbeutel' : f === 'Kunst' ? '🎨 Malkasten' : f === 'Musik' ? '🎵 Musikheft' : `${SUB[f]} ${f}-Buch & Heft`]), [['spiel', '🧸 Kuscheltier'], ['handy', '🎮 Spielkonsole']]);
  const need = new Set(always.map(x => x[0]).concat(plan)), bag = new Set();
  const render = card => {
    card.querySelector('#bagb').innerHTML = `<div class="hwann"><b>📅 Stundenplan für ${tomorrow}:</b> ${plan.map((f, i) => `${i + 1}. ${SUB[f]} ${f}`).join(' · ')}</div>
      ${a.hw && a.hw.some(h => !h.done) ? `<p class="hint">📒 Achtung: Im Heft stehen noch offene Hausaufgaben!</p>` : ''}
      <p>Tipp an, was in den Ranzen kommt (nochmal tippen = wieder raus):</p><div class="items">${items.map(([id, n]) => `<button class="item ${bag.has(id) ? 'on' : ''}" data-i="${id}">${n}</button>`).join('')}</div>
      <p class="hint">🎒 Im Ranzen: ${bag.size ? [...bag].map(id => items.find(x => x[0] === id)[1]).join(', ') : 'noch leer'}</p>`;
    card.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const id = b.dataset.i; bag.has(id) ? bag.delete(id) : bag.add(id); UI.sfx('click'); render(card); });
  };
  UI.modal({ title: '🎒 Schulranzen packen', wide: true, html: '<div id="bagb"></div>', onOpen: render,
    buttons: [{ label: 'Ranzen zumachen 🎒', cls: 'pink', fn: () => {
      const miss = [...need].filter(x => !bag.has(x)), extra = [...bag].filter(x => !need.has(x));
      if (miss.length) { UI.toast(`Da fehlt noch was: ${miss.map(id => items.find(x => x[0] === id)[1]).join(', ')}`, 4500); return true; }
      if (extra.length) { UI.toast(`Das brauchst du morgen nicht: ${extra.map(id => items.find(x => x[0] === id)[1]).join(', ')} – nimm es wieder raus, sonst wird der Ranzen zu schwer!`, 5000); return true; }
      a.bagPacked = Game.p.day + 1; UI.sfx('ok'); UI.toast('🎒 Ranzen gepackt – morgen früh kannst du gleich los!', 3500); Game.standUp(); pl.pos.copy(P.desk); Heim.done('ranzen'); } }] });
};
// ---- Schule ----
const QUIZ = [
  ['7 × 8 = ?', ['54', '56', '64'], 1], ['Wie viele Beine hat ein Pferd?', ['4', '6', '2'], 0], ['Welches Wort schreibt man groß?', ['laufen', 'Pferd', 'schnell'], 1], ['48 : 6 = ?', ['8', '6', '9'], 0],
  ['Wie heißt ein Pferdekind?', ['Kalb', 'Fohlen', 'Welpe'], 1], ['Was frisst ein Pferd am liebsten?', ['Heu', 'Fleisch', 'Schokolade'], 0], ['125 + 75 = ?', ['190', '200', '210'], 1], ['Welcher Monat hat 28 oder 29 Tage?', ['Februar', 'Mai', 'Juli'], 0],
  ['Wie heißt die Mehrzahl von „Maus“?', ['Mauses', 'Mäuse', 'Mausen'], 1], ['9 × 9 = ?', ['81', '72', '99'], 0], ['Welches Tier ist ein Säugetier?', ['Delfin', 'Hai', 'Forelle'], 0], ['Welche Gangart ist am schnellsten?', ['Schritt', 'Trab', 'Galopp'], 2],
];
Heim.quiz = function (title, n, intro, done, pool) {
  const qs = (pool || QUIZ).slice().sort(() => Math.random() - 0.5).slice(0, n); let i = 0, right = 0;
  const show = () => { const [q, a] = qs[i]; UI.modal({ title, wide: true, html: `${i === 0 ? `<p>${intro}</p>` : ''}<p><b>Frage ${i + 1} von ${n}:</b> ${q}</p><div class="items">${a.map((x, k) => `<button class="item" data-a="${k}">${x}</button>`).join('')}</div>`, buttons: [],
    onOpen: card => card.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const ok = +b.dataset.a === qs[i][2]; if (ok) right++; UI.sfx(ok ? 'ok' : 'click'); UI.toast(ok ? '✅ Richtig!' : `Hm, richtig wäre: ${qs[i][1][qs[i][2]]}`); i++; UI.closeModal(true); setTimeout(() => i < n ? show() : done(right), 500); }) }); };
  show();
};
Heim.goSchool = function () {
  Heim.dismountBike(); const pl = Game.player;
  Adv.fadeTo('🏫<br>Schule<br><small>Mathe, Deutsch, Sachkunde …</small>', () => { Game.p.clock = 12.9; pl.pos.copy(Heim.school).add(V(0, 3)); }, () => {
    Heim.quiz('🏫 In der Schule', 3, 'Deine Lehrerin stellt der Klasse ein paar Fragen:', r => { UI.toast(`Du hattest ${r} von 3 richtig.`, 3000); setTimeout(() => Heim.hwNote(() => { UI.flash('🔔 Schule ist aus!'); UI.toast('Jetzt schnell nach Hause zum Mittagessen!', 4000); Heim.done('schule'); }), 700); });
  });
};
// ---- Hausaufgaben: in der Schule selbst ins Heft schreiben, zu Hause selbst die Reihenfolge wählen ----
const HW = {
  Mathe: { icon: '🔢', teacher: 'Herr Wagner', tasks: ['Buch S. 42, Nr. 3 a bis c', 'Arbeitsblatt zu Brüchen', 'Buch S. 57, Nr. 1 und 2', 'Kopfrechnen üben'], q: [['3/4 von 20 = ?', ['12', '15', '16'], 1], ['1/2 + 1/4 = ?', ['2/6', '3/4', '1/8'], 1], ['12 × 12 = ?', ['124', '144', '154'], 1], ['Wie viele Minuten hat eine Stunde und 15 Minuten?', ['65', '75', '85'], 1], ['350 : 7 = ?', ['50', '45', '55'], 0], ['Welche Zahl ist größer: 0,7 oder 0,65?', ['0,7', '0,65', 'gleich'], 0]] },
  Deutsch: { icon: '📖', teacher: 'Frau Berger', tasks: ['Aufsatz „Mein Lieblingstier“ (eine halbe Seite)', 'Arbeitsblatt Wortarten', 'Gedicht auswendig lernen', 'Buch S. 18 bis 20 lesen'], q: [['Welche Wortart ist „galoppieren“?', ['Nomen', 'Verb', 'Adjektiv'], 1], ['Wie schreibt man es richtig?', ['das Pferd', 'das pferd', 'Das Pferd ist schnel'], 0], ['Was ist ein Adjektiv?', ['schnell', 'Sattel', 'reiten'], 0], ['Mehrzahl von „Stall“?', ['Stalle', 'Ställe', 'Stalls'], 1], ['Welches Wort ist ein Nomen?', ['Trense', 'putzen', 'braun'], 0]] },
  Englisch: { icon: '🇬🇧', teacher: 'Mrs Miller', tasks: ['Vokabeln Unit 3 lernen', 'Workbook S. 12, Nr. 4', 'Fünf Sätze mit „can“ schreiben'], q: [['Was heißt „Pferd“ auf Englisch?', ['horse', 'house', 'hose'], 0], ['„I ___ ride a horse.“', ['can', 'cans', 'am'], 0], ['Was heißt „stable“?', ['Stall', 'Tisch', 'Stuhl'], 0], ['Was heißt „Hund“?', ['cat', 'dog', 'duck'], 1], ['„She ___ eleven years old.“', ['are', 'is', 'am'], 1]] },
  Bio: { icon: '🌿', teacher: 'Frau Roth', tasks: ['Steckbrief über ein Haustier', 'Buch S. 30 lesen, Fragen 1 bis 3', 'Pflanze mitbringen und beschreiben'], q: [['Was frisst ein Pferd hauptsächlich?', ['Heu & Gras', 'Fleisch', 'Brot'], 0], ['Pferde sind …', ['Fleischfresser', 'Pflanzenfresser', 'Allesfresser'], 1], ['Wie heißt ein weibliches Pferd?', ['Stute', 'Hengst', 'Wallach'], 0], ['Welches Organ pumpt das Blut?', ['Lunge', 'Herz', 'Magen'], 1], ['Wie viele Zähne hat ein erwachsenes Pferd ungefähr?', ['20', '40', '80'], 1]] },
  Erdkunde: { icon: '🌍', teacher: 'Herr Schulz', tasks: ['Karte von Deutschland ausmalen', 'Hauptstädte lernen', 'Atlas S. 8 anschauen'], q: [['Hauptstadt von Deutschland?', ['München', 'Berlin', 'Hamburg'], 1], ['Welcher Fluss fließt durch Köln?', ['Rhein', 'Elbe', 'Donau'], 0], ['Wie viele Bundesländer hat Deutschland?', ['12', '16', '20'], 1], ['Welches Meer liegt im Norden Deutschlands?', ['Mittelmeer', 'Nordsee', 'Schwarzes Meer'], 1]] },
};
Heim.hwNote = function (after) {
  const a = Heim.A(); const subs = Object.keys(HW).sort(() => Math.random() - 0.5).slice(0, 3);
  const ann = subs.map(f => ({ f, t: pick(HW[f].tasks) })); a.hwAnn = ann; a.hw = [];
  let fach = '';
  const render = card => {
    card.querySelector('#hwb').innerHTML = `<div class="hwann">${ann.map(x => `<div>🧑‍🏫 <b>${HW[x.f].teacher}</b> (${x.f}): „Bis morgen: <i>${x.t}</i>.“</div>`).join('')}</div>
      <div class="hwheft"><div class="hwtitle">📒 Mein Hausaufgabenheft</div>${a.hw.length ? a.hw.map((h, k) => `<div class="hwline">${HW[h.f] ? HW[h.f].icon : '📝'} <b>${h.f}:</b> ${h.w.replace(/</g, '&lt;')} <button class="hwdel" data-del="${k}">✖</button></div>`).join('') : '<div class="hwline hint">Noch nichts eingetragen …</div>'}
      <div class="hwin"><div class="hwf">${Object.keys(HW).map(f => `<button class="btn small ${fach === f ? 'pink' : 'gray'}" data-f="${f}">${HW[f].icon} ${f}</button>`).join(' ')}</div>
      <input id="hwText" placeholder="Was ist auf? (selbst aufschreiben)" maxlength="80"><button class="btn pink small" id="hwAdd">✏️ Eintragen</button></div></div>`;
    card.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { fach = b.dataset.f; UI.sfx('click'); const t = $('hwText').value; render(card); $('hwText').value = t; $('hwText').focus(); });
    card.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { a.hw.splice(+b.dataset.del, 1); render(card); });
    $('hwAdd').onclick = () => { const w = $('hwText').value.trim(); if (!fach) { UI.toast('Welches Fach? Tipp oben auf das Fach.'); return; } if (!w) { UI.toast('Schreib auf, was du machen musst ✏️'); return; } a.hw.push({ f: fach, w, done: false }); fach = ''; UI.sfx('ok'); render(card); };
  };
  UI.modal({ title: '🔔 Gleich klingelt es – Hausaufgaben aufschreiben!', wide: true, html: '<div id="hwb"></div>', onOpen: render,
    buttons: [{ label: 'Heft einpacken 🎒', cls: 'pink', fn: () => {
      const miss = ann.filter(x => !a.hw.some(h => h.f === x.f));
      if (miss.length && !Heim._hwWarned) { Heim._hwWarned = true; UI.toast(`Hast du alles? Für ${miss.map(x => x.f).join(' und ')} steht noch nichts im Heft!`, 4500); return true; }
      Heim._hwWarned = false; Game.save(); after && after(); } }] });
};
Heim.homework = function () {
  const pl = Game.player, P = Heim.P, a = Heim.A(); Game.sit({ pos: P.deskSit, rot: Math.PI, look: V(P.deskSit.x, P.deskSit.z - 0.6, 0.9) }); pl.pos.y = 0.05;
  const finish = () => { Game.standUp(); pl.pos.copy(P.desk); Heim.done('hausaufgaben'); };
  if (!a.hw || !a.hw.length) { UI.modal({ title: '📒 Dein Hausaufgabenheft', html: `<p>${Heim.weekend() ? 'Wochenende – keine Hausaufgaben! 🎉' : 'Im Heft steht heute nichts drin … hoffentlich hast du nichts vergessen! 😅'}</p>`, buttons: [{ label: 'OK', cls: 'pink', fn: finish }] }); return; }
  const list = () => {
    const open = a.hw.filter(h => !h.done);
    if (!open.length) { UI.toast('📚 Alle Hausaufgaben fertig! Super!', 3500); UI.sfx('ok'); finish(); return; }
    UI.modal({ title: '📒 Was machst du zuerst?', wide: true, html: `<p>Du sitzt an deinem Schreibtisch und schlägst dein Heft auf. Tipp an, womit du anfangen willst:</p><div class="items">${a.hw.map((h, k) => `<button class="item ${h.done ? 'used' : ''}" data-k="${k}" ${h.done ? 'disabled' : ''}><span>${h.done ? '✅' : (HW[h.f] ? HW[h.f].icon : '📝')}</span>${h.f}<small>${h.w.replace(/</g, '&lt;')}</small></button>`).join('')}</div>`,
      buttons: [{ label: 'Später weitermachen', cls: 'gray', fn: () => { Game.standUp(); pl.pos.copy(P.desk); } }],
      onOpen: card => card.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const h = a.hw[+b.dataset.k]; UI.closeModal(true);
        const pool = HW[h.f] ? HW[h.f].q : QUIZ; Heim.quiz(`${HW[h.f] ? HW[h.f].icon : '📝'} ${h.f}: ${h.w}`, 2, 'Los geht\'s:', r => { h.done = true; UI.toast(`✅ ${h.f} erledigt! (${r} von 2 richtig)`); Game.save(); setTimeout(list, 600); }, pool); }) });
  };
  list();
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
  const pl = Game.player, pp = pl.pos, nearRack = dist2(pp.x, pp.z, World.P.bikeRack.x, World.P.bikeRack.z) < 4.5;
  A.forEach(a => { if (a.label === 'Tag beenden & schlafen gehen') { a.icon = '🚲'; a.label = 'Feierabend – mit dem Rad nach Hause'; } });
  if (pl.bike) { const B = []; if (nearRack) B.push({ icon: '🅿️', label: 'Fahrrad abstellen', fn: () => Heim.dismountBike(true), cls: 'pink' }); else B.push({ icon: '🛑', label: 'Absteigen', fn: () => { Heim.dismountBike(); Heim.leftBike = pl.pos.clone(); Heim.showLeftBike(); } }); return B.concat(A.filter(a => a.icon === '📸' || a.icon === '🎈')); }
  // Am Fahrradständer gibt es den Feierabend-Knopf immer – auch wenn noch nicht alles erledigt ist
  if (pl.mode === 'walk' && nearRack && !A.some(a => /Feierabend/.test(a.label))) A.unshift({ icon: '🚲', label: 'Feierabend – mit dem Rad nach Hause', fn: () => Game.endDay(), cls: 'pink' });
  if (pl.mode === 'walk' && nearRack && World.parkedBike && World.parkedBike.visible) A.push({ icon: '🚲', label: 'Aufs Fahrrad steigen', fn: () => Heim.mountBike(), cls: Game.p.phase === 'abend' ? 'pink' : '' });
  if (pl.mode === 'walk' && Heim.leftBike && dist2(pp.x, pp.z, Heim.leftBike.x, Heim.leftBike.z) < 2.5) A.unshift({ icon: '🚲', label: 'Wieder aufs Fahrrad', fn: () => { Heim.hideLeftBike(); Heim.mountBike(); } });
  return A;
};
// Abends: statt "Gute Nacht" am Stall radelst du nach Hause
const _endDayA = Game.endDay;
Game.endDay = function () {
  if (!(Game.p && Game.p.alltag)) return _endDayA();
  if (Game.hs.where === 'led' || Game.hs.where === 'ridden') { UI.toast(`Bring ${Game.horse.look.name} erst in die Box!`); return; }
  // Knopf drücken = aufs Rad steigen und direkt auf den Radweg nach Hause (dort fährst du selbst)
  UI.closeModal(true); Game.p.alltag.feierabend = true; Game.freeGoal = null;
  if (Game.player.mode !== 'walk' && Game.standUp) Game.standUp();
  Heim.hideLeftBike && Heim.hideLeftBike(); Heim.leftBike = null; Heim.mountBike(); UI._actSig = '';
  if (Game.player.bike) Heim.enterRadweg(false);
};
// Spielstart: neue Spielstände beginnen zu Hause im Bett, alte bekommen die Neuigkeit
const _startA = Game.start;
Game.start = function (p, first) {
  if (first) p.news18 = true;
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

// ---------------------------------------------------------------
// 7) Radweg zwischen Lindenau und Reitstall – du fährst selbst!
// ---------------------------------------------------------------
REGIONS.radweg = { id: 'radweg', cx: 11500, half: 200, name: 'Radweg', icon: '🚲', the: 'den Radweg', inn: 'auf dem Radweg', mapBg: '#9bd47a' };
const RX = lx => REGIONS.radweg.cx + lx;
const RW_END = 176;
Heim.rw = { horses: [] };
Adv.WORLD.radweg = {
  tint: { top: '#5ea9f5', bottom: '#e6eef0', far: 340, near: 110, k: 0.45 },
  build(R) {
    R.h = (lx, lz) => advEdge(R, lx, lz);
    advTerrain(R, { map: TEX.grass, color: (c, lx, lz, y) => { c.set('#82bd5f'); if (y > 2) c.lerp(_tc.set('#5f8f48'), clamp(y / 20, 0, 1)); } });
    // Radweg (rötlicher Asphalt) mit Mittelstreifen
    const path = stdMat('#a9634c', { map: TEX.concrete, roughness: 0.9 });
    flat(RX(-195), -1.8, RX(195), 1.8, path, 0.035, 4, false); advMapRect(R, RX(-195), -1.8, RX(195), 1.8, '#c9785a');
    const dash = []; for (let t = -190; t < 190; t += 4) dash.push({ x: RX(t), y: 0.05, z: 0, sx: 1.4, sy: 1, sz: 0.1 }); advInst(new THREE.BoxGeometry(1, 0.02, 1), stdMat('#f2f2f2'), dash, false);
    // Felder links und rechts (Weizen, Raps, Mais, Acker)
    const fields = [[-170, 6, -110, 60, '#d9b552'], [-100, 6, -40, 55, '#e9d63a'], [-30, 6, 40, 60, '#6f9a3c'], [50, 6, 120, 55, '#8a6a46'], [-170, -60, -90, -6, '#7fae4a'], [-80, -55, -10, -6, '#d9b552'], [80, -60, 160, -6, '#e9d63a']];
    fields.forEach(([a, b, c, d, col]) => { flat(RX(a), b, RX(c), d, stdMat(col, { map: TEX.straw, roughness: 1 }), 0.03, 6, false); advMapRect(R, RX(a), b, RX(c), d, col); });
    // Maispflanzen auf einem Feld
    const corn = []; for (let x = -28; x < 38; x += 1.6) for (let z = 8; z < 58; z += 1.4) corn.push({ x: RX(x + rand(-0.3, 0.3)), y: 0, z: z + rand(-0.3, 0.3), sx: 0.12, sy: rand(1.6, 2.1), sz: 0.12 });
    advInst(new THREE.CylinderGeometry(0.5, 1, 1, 4).translate(0, 0.5, 0), stdMat('#5e8f35', { roughness: 1 }), corn, false);
    // Bäume & Hecken am Weg
    const trees = []; for (let t = -185; t < 185; t += rand(9, 16)) for (const sd of [-1, 1]) { if (Math.random() < 0.35) continue; const x = RX(t), z = sd * rand(4, 5.5); trees.push({ x, y: 0, z, s: rand(0.8, 1.2), ry: rand(6.28) }); advCol(x, z, 0.4); }
    for (let i = 0; i < 70; i++) { const lx = rand(-185, 185), lz = (Math.random() < 0.5 ? -1 : 1) * rand(65, 170); trees.push({ x: RX(lx), y: 0, z: lz, s: rand(0.9, 1.6), ry: rand(6.28) }); }
    advInst(GEO.round(), VMAT, trees);
    // Pferdekoppel mit grasenden Pferden (Holzzaun)
    const fm = stdMat('#8b5a2b', { roughness: 0.9 }); const kx1 = 130, kx2 = 180, kz1 = 8, kz2 = 50;
    for (let x = kx1; x <= kx2; x += 2.5) for (const z of [kz1, kz2]) bx(0.14, 1.2, 0.14, fm, RX(x), 0.6, z, World.scene);
    for (let z = kz1; z <= kz2; z += 2.5) for (const x of [kx1, kx2]) bx(0.14, 1.2, 0.14, fm, RX(x), 0.6, z, World.scene);
    for (const hy of [0.55, 1.05]) { for (const z of [kz1, kz2]) bx(kx2 - kx1, 0.1, 0.06, fm, RX((kx1 + kx2) / 2), hy, z, World.scene); for (const x of [kx1, kx2]) bx(0.06, 0.1, kz2 - kz1, fm, RX(x), hy, (kz1 + kz2) / 2, World.scene); }
    for (const z of [kz1, kz2]) { addCol(RX(kx1), z - 0.1, RX(kx2), z + 0.1); } for (const x of [kx1, kx2]) addCol(RX(x) - 0.1, kz1, RX(x) + 0.1, kz2);
    advMapRect(R, RX(kx1), kz1, RX(kx2), kz2, '#a6dc7a');
    for (let i = 0; i < 4; i++) { const h = new Horse(randomLook(false), randomTack()); h.pos.set(RX(rand(kx1 + 5, kx2 - 5)), 0, rand(kz1 + 5, kz2 - 5)); h.heading = rand(6.28); World.scene.add(h.group); Heim.rw.horses.push({ h, t: rand(5), r: [RX(kx1 + 4), kz1 + 4, RX(kx2 - 4), kz2 - 4] }); }
    // Bauernhof mit Scheune
    { const g = new THREE.Group(); g.position.set(RX(-60), 0, -40); World.scene.add(g); const wm = stdMat('#efe4d2', { map: TEX.concrete }), red = stdMat('#8a3328', { map: TEX.planks });
      bx(14, 5, 9, wm, 0, 2.5, 0, g); for (const sd of [-1, 1]) { const r = bx(14.6, 0.2, 6, stdMat('#5b4a42'), 0, 6.3, sd * 2.4, g); r.rotation.x = sd * 0.62; }
      bx(12, 6, 10, red, 20, 3, 2, g); for (const sd of [-1, 1]) { const r = bx(12.6, 0.2, 6.4, stdMat('#4a3a32'), 20, 7.6, 2 + sd * 2.6, g); r.rotation.x = sd * 0.62; }
      bx(4, 4.5, 0.2, stdMat('#5a2a20', { map: TEX.planks }), 20, 2.25, 7.05, g);
      for (let k = 0; k < 6; k++) { const hb = makeHayBale(false); hb.position.set(14 + k * 1.05, 0.23, 9.5); g.add(hb); }
      addCol(RX(-67), -44.5, RX(-53), -35.5); addCol(RX(-46), -43, RX(-34), -33); advMapRect(R, RX(-67), -44.5, RX(-34), -33, '#c8a888'); }
    // Bänke, Wegweiser, Laternen
    for (const t of [-90, 30, 110]) { const b = makeBench('#7a4a24'); b.position.set(RX(t), 0, -3.2); World.scene.add(b); }
    advSign('🏡 Lindenau ←   → Reitstall 🐴', RX(-150), 3.2, 0, '#3cb84a'); advSign('🐴 Reitstall Regenbogenhof →', RX(150), -3.2, Math.PI, '#ff5fa2');
    advSign('← 🏡 Lindenau', RX(0), -3.4, Math.PI, '#2f6fd8');
    advMapIcon(R, '🏡', RX(-185), 0); advMapIcon(R, '🐴', RX(185), 0);
  },
  update(dt, focus) {
    Heim.rw.horses.forEach(o => { const h = o.h; o.t -= dt; if (o.t < 0) { o.t = rand(4, 10); o.tx = Math.random() < 0.5 ? V(rand(o.r[0], o.r[2]), rand(o.r[1], o.r[3])) : null; }
      if (o.tx) { const a = Math.atan2(o.tx.x - h.pos.x, o.tx.z - h.pos.z); h.heading += angDiff(h.heading, a) * Math.min(1, dt * 2); h.speed = dist2(h.pos.x, h.pos.z, o.tx.x, o.tx.z) > 1.5 ? 1.2 : 0; h.pos.x += Math.sin(h.heading) * h.speed * dt; h.pos.z += Math.cos(h.heading) * h.speed * dt; h.headTarget = h.speed ? 0 : -1; if (!h.speed) o.tx = null; } else { h.speed = 0; h.headTarget = -1; }
      h.gait = h.speed ? 'schritt' : 'halt'; h.update(dt); });
    const pl = Game.player; if (G.mode !== 'play' || !pl.bike) return; const lx = pl.pos.x - REGIONS.radweg.cx;
    if (lx > RW_END) Heim.arriveStable(); else if (lx < -RW_END) Heim.arriveHome();
  },
  actions(add, near, fp) {
    const pl = Game.player;
    if (!pl.bike && Heim.leftBike && near(Heim.leftBike, 2.5)) add('🚲', 'Wieder aufs Fahrrad', () => { Heim.hideLeftBike(); Heim.mountBike(); }, 'pink');
    if (pl.bike) add('🛑', 'Absteigen & Pause', () => { Heim.dismountBike(); Heim.leftBike = pl.pos.clone(); Heim.showLeftBike(); });
    Heim.rw.horses.forEach(o => { if (near(o.h.pos, 3.2)) add('🐴', 'Pferd über den Zaun streicheln', () => { o.h.headTarget = 0.3; o.t = 4; o.tx = null; UI.sfx('ok'); Game.horseLove && Game.horseLove(o.h, 'pet', true); }); });
  },
};
// Radweg betreten (aus Lindenau nach Osten oder vom Hoftor nach Süden)
Heim.enterRadweg = function (fromHome) {
  if (Heim._rwBusy) return; Heim._rwBusy = true; const pl = Game.player, bike = pl.bike;
  Adv.fadeTo(fromHome ? '🚲<br>Radweg zum Reitstall' : '🚲<br>Radweg nach Lindenau', () => {
    if (World.parkedBike) World.parkedBike.visible = false;
    Adv.go('radweg', V(RX(fromHome ? -RW_END + 6 : RW_END - 6), 0.8 * (fromHome ? 1 : -1)), fromHome ? Math.PI / 2 : -Math.PI / 2);
    if (bike && !pl.bike) Heim.mountBike();
  }, () => { Heim._rwBusy = false; UI.toast(fromHome ? '🚲 Tritt in die Pedale! Der Reitstall liegt am Ende des Radwegs →' : '🚲 Ab nach Hause! Lindenau liegt am Ende des Radwegs ←', 4000); });
};
// Am Reitstall ankommen (Fahrrad bleibt unter dir – stell es am Fahrradständer ab)
Heim.arriveStable = function () {
  if (Heim._rwBusy) return; Heim._rwBusy = true; const a = Heim.A(), p = Game.p;
  Adv.fadeTo('🐴<br>Reitstall Regenbogenhof', () => {
    if (a.step !== 'amStall') { a.stallMode = p.clock < 12 ? 'frueh' : 'nachmittag'; a.step = 'amStall'; }
    a.feierabend = false; Heim.applyStallPhases(); Heim.hideLeftBike();
    if (p.phase === 'zuhause') p.phase = 'morgen'; p.clock = Math.max(p.clock, PHASES[p.phase].start);
    Adv.go('main', World.P.radwegIn.clone(), Math.PI); if (!Game.player.bike) Heim.mountBike(); if (World.parkedBike) World.parkedBike.visible = false;
  }, () => { Heim._rwBusy = false; UI.flash('🐴 Am Reitstall!'); UI.toast(`Stell dein Fahrrad am Fahrradständer am Tor ab. ${Game.horse.look.name} wartet schon!`, 4500); Game.freeGoal = { p: World.P.bikeRack, t: '🅿️ Stell dein Fahrrad am Fahrradständer ab' }; Game.applyPhase(); Game.save(); });
};
// Zu Hause ankommen
Heim.arriveHome = function () {
  if (Heim._rwBusy) return; Heim._rwBusy = true; const a = Heim.A(), p = Game.p;
  Adv.fadeTo('🏡<br>Lindenau', () => {
    if (a.step === 'amStall' || a.feierabend) {
      if (a.feierabend || p.clock >= 16) { a.step = 'abendessen'; p.clock = Math.max(p.clock, 19.4); }
      else { a.step = p.clock < 14 ? 'mittag' : 'abendessen'; p.clock = Math.max(p.clock, p.clock < 14 ? 13 : 19.4); }
    }
    a.feierabend = false; Heim.clearInv(); p.phase = 'zuhause'; Heim.applyStallPhases();
    Adv.go('heim', V(Heim.toStable.x - 4, Heim.toStable.z), -Math.PI / 2); if (!Game.player.bike) Heim.mountBike(); Heim.placeFamily();
  }, () => { Heim._rwBusy = false; UI.flash('🏡 Lindenau'); UI.toast(`Fahr nach Hause und stell dein Rad in den Schuppen. ${Heim.dogName()} wartet schon!`, 4500); Game.save(); });
};
// Auslöser: am Ende der Straße in Lindenau bzw. hinter dem Hoftor
const _heimUpdRW = Heim.update;
Heim.update = function (dt, focus) {
  _heimUpdRW(dt, focus); const pl = Game.player;
  if (G.mode === 'play' && Heim.toStable && pl.pos.x > Heim.toStable.x + 3 && Math.abs(pl.pos.z - Heim.toStable.z) < 10) { if (pl.bike) Heim.enterRadweg(true); else if (!Heim._walkWarn) { Heim._walkWarn = true; UI.toast('🚲 Zum Reitstall ist es zu weit zum Laufen – hol dein Fahrrad aus dem Schuppen!'); setTimeout(() => Heim._walkWarn = false, 6000); } }
};
const _worldUpdRW = World.update;
World.update = function (dt, t, px, pz) {
  _worldUpdRW(dt, t, px, pz); const pl = Game.player;
  if (!pl || Adv.away() || G.mode !== 'play' || !World.P.radwegOut) return;
  const o = World.P.radwegOut; if (dist2(pl.pos.x, pl.pos.z, o.x, o.z) < 5) { if (pl.bike) Heim.enterRadweg(false); else if (!Heim._walkWarn && Game.p.alltag) { Heim._walkWarn = true; UI.toast('🚲 Nach Lindenau fährst du mit dem Fahrrad – es steht am Fahrradständer am Tor.'); setTimeout(() => Heim._walkWarn = false, 6000); } }
};
// Ziel & Anzeige auf dem Radweg
const _goalRW = Adv.goal; Adv.goal = function () {
  if (Adv.cur !== 'radweg') return _goalRW();
  const home = Heim.A().step !== 'amStall' && !Heim.A().feierabend ? false : true; // amStall/feierabend → wir wollen nach Hause
  const toHome = Heim._rwDir === 'home' || (Heim._rwDir !== 'stall' && home);
  if (!Game.player.bike && Heim.leftBike) return { p: Heim.leftBike, t: '🚲 Steig wieder aufs Fahrrad' };
  return toHome ? { p: V(RX(-RW_END - 4), 0), t: '🏡 Radel nach Hause nach Lindenau ←' } : { p: V(RX(RW_END + 4), 0), t: '🐴 Radel zum Reitstall →' };
};
const _hudRW = Adv.hud; Adv.hud = function (gl) { if (Adv.cur !== 'radweg') return _hudRW(gl); return `<div class="goal">👉 ${gl.t}</div><div class="tl"><div>🚲 <b>Radweg</b> zwischen Lindenau und dem Reitstall</div><div class="hint">Lenk mit dem Finger wie beim Reiten. Laufen (schnell) = schneller treten.</div></div>`; };
const _enterRWA = Heim.enterRadweg; Heim.enterRadweg = function (fromHome) { Heim._rwDir = fromHome ? 'stall' : 'home'; _enterRWA(fromHome); };
const _advActRW = Adv.actions;
Adv.actions = function () {
  if (Adv.cur !== 'radweg') return _advActRW();
  const A = [], add = (icon, label, fn, cls) => A.push({ icon, label, fn, cls }); const fp = Adv.focus(), near = (v, r) => v && dist2(fp.x, fp.z, v.x, v.z) < r;
  Adv.WORLD.radweg.actions(add, near, fp); add('📸', 'Foto machen', () => Game.takePhoto()); return A;
};

// ---------------------------------------------------------------
// 8) Dekoration: Linnis Zimmer & Bad schön bunt und gemütlich
// ---------------------------------------------------------------
function horsePicture(bg1, bg2, horse, mane) {
  const c = mkCanvas(256, 192), x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 192); gr.addColorStop(0, bg1); gr.addColorStop(1, bg2); x.fillStyle = gr; x.fillRect(0, 0, 256, 192);
  x.fillStyle = '#6aa84a'; x.fillRect(0, 140, 256, 52);
  x.fillStyle = horse; x.beginPath(); x.ellipse(128, 118, 58, 26, 0, 0, 7); x.fill(); // Körper
  x.beginPath(); x.moveTo(160, 105); x.quadraticCurveTo(180, 60, 196, 48); x.lineTo(214, 56); x.quadraticCurveTo(198, 86, 182, 120); x.fill(); // Hals
  x.beginPath(); x.ellipse(214, 66, 22, 11, 0.7, 0, 7); x.fill(); // Kopf
  for (const lx of [86, 100, 150, 166]) x.fillRect(lx, 128, 8, 34);
  x.strokeStyle = mane; x.lineWidth = 7; x.beginPath(); x.moveTo(164, 102); x.quadraticCurveTo(182, 64, 198, 46); x.stroke(); x.beginPath(); x.moveTo(72, 112); x.quadraticCurveTo(56, 130, 62, 150); x.stroke();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
Heim.decorate = function (g, x1, z1, z2) {
  const M = (c, o) => stdMat(c, Object.assign({ roughness: 0.8 }, o || {}));
  const glow = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9 });
  // Wandpaneele unten in Flieder, Tapete mit Pünktchen-Gefühl oben
  bx(0.04, 1.0, 10.8, M('#d8c4ec'), x1 + 0.17, 0.5, z1 + 5.5, g); bx(12.8, 1.0, 0.04, M('#d8c4ec'), x1 + 6.5, 0.5, z1 + 0.17, g);
  bx(0.05, 0.06, 10.8, M('#ffffff'), x1 + 0.18, 1.02, z1 + 5.5, g); bx(12.8, 0.06, 0.05, M('#ffffff'), x1 + 6.5, 1.02, z1 + 0.18, g);
  // Großes Fenster mit Sprossen, Vorhängen und Blumen auf der Fensterbank (Westwand)
  { const wz = z1 + 5.6, sky = new THREE.MeshStandardMaterial({ color: '#bfe4ff', emissive: '#9fd2ff', emissiveIntensity: 0.55, roughness: 0.1 });
    bx(0.06, 1.8, 2.4, sky, x1 + 0.18, 1.75, wz, g);
    for (const dz of [-1.22, 0, 1.22]) bx(0.1, 1.9, 0.08, M('#ffffff'), x1 + 0.22, 1.75, wz + dz, g); for (const dy of [0.82, 1.75, 2.68]) bx(0.1, 0.08, 2.5, M('#ffffff'), x1 + 0.22, dy, wz, g);
    bx(0.32, 0.07, 2.7, M('#ffffff'), x1 + 0.3, 0.8, wz, g);
    for (const sd of [-1, 1]) { const cur = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.4, 0.7, 1, 1, 10), M('#ff9cc4', { roughness: 1 })); cur.position.set(x1 + 0.34, 1.55, wz + sd * 1.55); const pp = cur.geometry.attributes.position; for (let k = 0; k < pp.count; k++) pp.setX(k, pp.getX(k) + Math.sin(pp.getZ(k) * 22) * 0.04); cur.geometry.computeVertexNormals(); g.add(cur); }
    bx(0.08, 0.06, 3.9, M('#e8c98a', { metalness: 0.5 }), x1 + 0.3, 2.82, wz, g);
    ['#ff5fa2', '#ffd23f', '#9b5cff'].forEach((c, k) => { mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.16, 10), M('#c8643a'), g, x1 + 0.32, 0.92, wz - 0.8 + k * 0.8, false); for (let f = 0; f < 5; f++) mesh(new THREE.SphereGeometry(0.045, 6, 5), M(c), g, x1 + 0.32 + rand(-0.05, 0.05), 1.06 + rand(0, 0.08), wz - 0.8 + k * 0.8 + rand(-0.06, 0.06), false); mesh(new THREE.SphereGeometry(0.08, 6, 5), M('#4f9a3c'), g, x1 + 0.32, 1.02, wz - 0.8 + k * 0.8, false); });
  }
  // Lichterkette über dem Bett
  for (let k = 0; k <= 26; k++) { const t = k / 26, lx = x1 + 0.4 + t * 4.2, ly = 2.55 - Math.sin(t * Math.PI * 3) ** 2 * 0.22; mesh(new THREE.SphereGeometry(0.035, 6, 5), glow(['#ffe7a0', '#ffc0e0', '#c0e8ff', '#fff0c0'][k % 4]), g, lx, ly, z1 + 0.2, false); }
  // Pferdebilder (Wand zum Flur) & Pinnwand mit Turnierschleifen über dem Schreibtisch
  [['#9fd2ff', '#e8f4ff', '#5a3a22', '#2a1a10'], ['#ffc8a0', '#ffe8d0', '#f0ece4', '#d8d0c0'], ['#c8b0ff', '#f0e8ff', '#26252b', '#111']].forEach(([a, b, h, mn], k) => {
    const fr = bx(1.0, 0.78, 0.04, M('#ffffff'), x1 + 7.7 + k * 1.15, 1.75, z1 + 10.88, g); const pic = mesh(new THREE.PlaneGeometry(0.88, 0.66), new THREE.MeshStandardMaterial({ map: horsePicture(a, b, h, mn), roughness: 0.8 }), g, x1 + 7.7 + k * 1.15, 1.75, z1 + 10.85, false); pic.rotation.y = Math.PI; });
  bx(1.6, 0.9, 0.04, M('#c8a070', { map: TEX.planks }), x1 + 9.6, 1.85, z1 + 0.18, g);
  ['#2f6fd8', '#c43a3a', '#ffd23f', '#3cb84a', '#ffffff'].forEach((c, k) => { const rx = x1 + 9.0 + k * 0.3, ry = 1.95 + (k % 2) * 0.08; mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 14), M(c), g, rx, ry, z1 + 0.22, false).rotation.x = Math.PI / 2; for (const sd of [-1, 1]) { const rb = bx(0.05, 0.22, 0.01, M(c), rx + sd * 0.03, ry - 0.15, z1 + 0.22, g); rb.rotation.z = sd * 0.15; } });
  for (let k = 0; k < 4; k++) bx(0.16, 0.12, 0.01, M(['#fff6a0', '#a0e0ff', '#ffc0d8', '#c0ffc0'][k]), x1 + 9.1 + k * 0.32, 1.6, z1 + 0.21, g);
  // Bunter runder Teppich & Sitzsack, Kuscheltiere
  ['#ff9cc4', '#ffd23f', '#8fcaff', '#9ee6b4', '#c6a2ff'].forEach((c, k) => mesh(new THREE.CylinderGeometry(1.7 - k * 0.32, 1.7 - k * 0.32, 0.02, 36), M(c, { roughness: 1 }), g, x1 + 6.5, 0.07 + k * 0.004, z1 + 6.2, false));
  { const bb = mesh(new THREE.SphereGeometry(0.5, 16, 12), M('#ff5fa2', { roughness: 1 }), g, x1 + 1.3, 0.35, z1 + 8.2); bb.scale.set(1, 0.7, 1); addCol(x1 + 0.8, z1 + 7.7, x1 + 1.8, z1 + 8.7); }
  const teddy = (px, py, pz, c) => { mesh(new THREE.SphereGeometry(0.12, 10, 8), M(c, { roughness: 1 }), g, px, py, pz, false); mesh(new THREE.SphereGeometry(0.085, 10, 8), M(c, { roughness: 1 }), g, px, py + 0.17, pz, false); for (const sd of [-1, 1]) mesh(new THREE.SphereGeometry(0.035, 6, 5), M(c, { roughness: 1 }), g, px + sd * 0.06, py + 0.25, pz, false); };
  teddy(x1 + 1.3, 0.62, z1 + 0.9, '#c8a070'); teddy(x1 + 2.7, 0.62, z1 + 0.85, '#f8f0f4'); teddy(x1 + 1.5, 0.78, z1 + 8.2, '#b48cff');
  // Bücherregal mit bunten Büchern
  { const sx = x1 + 5.2, sz = z1 + 10.75; bx(1.6, 1.9, 0.35, M('#ffffff'), sx, 0.95, sz, g); addCol(sx - 0.8, sz - 0.2, sx + 0.8, sz + 0.2);
    for (let r = 0; r < 4; r++) { let bx0 = sx - 0.7; while (bx0 < sx + 0.62) { const w = rand(0.04, 0.08), h = rand(0.2, 0.32); bx(w, h, 0.22, M(pick(['#ff5fa2', '#2f6fd8', '#ffd23f', '#3cb84a', '#9b5cff', '#ff8c2a', '#c43a3a', '#18c6b5'])), bx0 + w / 2, 0.12 + r * 0.46 + h / 2, sz - 0.04, g); bx0 += w + 0.005; } } }
  // Pflanzen in den Ecken
  for (const [px, pz] of [[x1 + 12.5, z1 + 0.6], [x1 + 0.6, z1 + 10.3]]) { mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.4, 12), M('#f6f0e8'), g, px, 0.2, pz); for (let k = 0; k < 9; k++) { const lf = mesh(new THREE.SphereGeometry(0.14, 6, 5), M('#3f8a3a'), g, px + rand(-0.15, 0.15), 0.5 + rand(0, 0.6), pz + rand(-0.15, 0.15), false); lf.scale.set(0.6, 1.4, 0.6); } addCol(px - 0.25, pz - 0.25, px + 0.25, pz + 0.25); }
  // Schuhe vor dem Kleiderschrank
  [['#f6f6f4', 4.6], ['#26252b', 5.2], ['#ff5fa2', 5.8], ['#5a3a22', 6.6]].forEach(([c, dx], k) => { for (const sd of [-1, 1]) { const sh = bx(0.11, k === 3 ? 0.4 : 0.1, 0.26, M(c), x1 + dx + sd * 0.08, k === 3 ? 0.24 : 0.09, z1 + 1.15, g); } });
  // Schminktisch: Palette, Pinselbecher, Parfum, Schmuckkästchen, Föhn
  { const vx = x1 + 12.3, vz = z1 + 4.6; ['#e86a9a', '#c89aa8', '#9a7ab8', '#d8b060', '#7a9ac8', '#6aa880'].forEach((c, k) => mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 10), M(c), g, vx - 0.15 + (k % 3) * 0.07, 0.8, vz + 0.1 + Math.floor(k / 3) * 0.07, false));
    mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 10), M('#f2b8c8'), g, vx + 0.1, 0.84, vz - 0.2, false); for (let k = 0; k < 4; k++) { const br = bx(0.012, 0.16, 0.012, M('#26252b'), vx + 0.1 + rand(-0.02, 0.02), 0.92, vz - 0.2 + rand(-0.02, 0.02), g); br.rotation.z = rand(-0.2, 0.2); }
    ['#ffc8e0', '#c8e8ff', '#fff0a8'].forEach((c, k) => { mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.09, 8), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.75, roughness: 0.1 }), g, vx - 0.05 + k * 0.07, 0.83, vz + 0.28, false); mesh(new THREE.SphereGeometry(0.018, 6, 5), M('#e8c98a', { metalness: 0.7 }), g, vx - 0.05 + k * 0.07, 0.89, vz + 0.28, false); });
    bx(0.16, 0.08, 0.12, M('#ff8fc1'), vx - 0.2, 0.82, vz - 0.25, g); bx(0.17, 0.02, 0.13, M('#e8c98a', { metalness: 0.6 }), vx - 0.2, 0.87, vz - 0.25, g); }
  // ---------- Bad ----------
  const zb = z1 + 11;
  { const wx = x1 + 3.5, sky = new THREE.MeshStandardMaterial({ color: '#cfeaff', emissive: '#a8d8ff', emissiveIntensity: 0.5, roughness: 0.4 }); // Milchglas-Fenster an der Westwand
    bx(0.06, 1.0, 1.2, sky, x1 + 0.18, 1.9, zb + 3.6, g); bx(0.1, 1.1, 0.06, M('#ffffff'), x1 + 0.21, 1.9, zb + 3.0, g); bx(0.1, 1.1, 0.06, M('#ffffff'), x1 + 0.21, 1.9, zb + 4.2, g); bx(0.1, 0.06, 1.26, M('#ffffff'), x1 + 0.21, 1.37, zb + 3.6, g); bx(0.1, 0.06, 1.26, M('#ffffff'), x1 + 0.21, 2.43, zb + 3.6, g); }
  // Fliesen-Bordüre in Mint, Handtuchhalter mit bunten Handtüchern, Badematte, Wäschekorb, Regal mit Flaschen
  bx(0.04, 1.2, 6.8, M('#a8e6d4', { roughness: 0.3 }), x1 + 0.17, 0.6, zb + 3.5, g); bx(6.8, 1.2, 0.04, M('#a8e6d4', { roughness: 0.3 }), x1 + 3.5, 0.6, z2 - 0.17, g);
  bx(1.2, 0.03, 0.03, M('#c8c8cc', { metalness: 0.9 }), x1 + 5.6, 1.4, zb + 0.2, g); ['#ff9cc4', '#8fcaff', '#ffd23f'].forEach((c, k) => bx(0.34, 0.6, 0.05, M(c, { roughness: 1 }), x1 + 5.2 + k * 0.38, 1.12, zb + 0.23, g));
  flat(x1 + 3.4, z2 - 2.0, x1 + 4.6, z2 - 1.3, M('#ff9cc4', { roughness: 1 }), 0.06, 1, false);
  mesh(new THREE.CylinderGeometry(0.25, 0.21, 0.5, 14), M('#e8dcc8', { map: TEX.straw }), g, x1 + 5.6, 0.25, zb + 0.7); addCol(x1 + 5.3, zb + 0.4, x1 + 5.9, zb + 1.0);
  bx(1.0, 0.03, 0.22, M('#ffffff'), x1 + 4.0, 2.05, z2 - 0.21, g); ['#ff5fa2', '#9b5cff', '#18c6b5', '#ffd23f', '#ffffff'].forEach((c, k) => mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.14 + (k % 2) * 0.05, 8), M(c, { roughness: 0.3 }), g, x1 + 3.62 + k * 0.18, 2.13, z2 - 0.21, false));
  { const hd = new THREE.Group(); hd.position.set(x1 + 4.55, 0.95, z2 - 0.33); g.add(hd); mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 10), M('#ff5fa2'), hd).rotation.z = Math.PI / 2; mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 8), M('#ff5fa2'), hd, 0.05, -0.08, 0); }
  { const pl = mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.3, 12), M('#ffffff'), g, x1 + 6.6, 0.15, zb + 3.4); for (let k = 0; k < 7; k++) { const lf = mesh(new THREE.SphereGeometry(0.1, 6, 5), M('#3f8a3a'), g, x1 + 6.6 + rand(-0.1, 0.1), 0.4 + rand(0, 0.4), zb + 3.4 + rand(-0.1, 0.1), false); lf.scale.set(0.6, 1.5, 0.6); } }
};

// ---------------------------------------------------------------
// 9) Paddockboxen: Innenbox + Außen-Auslauf, dazwischen eine Außentür (morgens auf, abends zu)
// ---------------------------------------------------------------
Heim.pdoors = [];
Heim.buildPaddocks = function (scene, g, M) {
  const ZW = -26.15, ZO = -30.4, sand = stdMat('#e8d6b0', { map: TEX.dirt, roughness: 1 }), bars = stdMat('#3a3a48', { metalness: 0.6, roughness: 0.4 });
  const coolers = ['#24365e', '#6b1f2a', '#1f4a3a', '#3a3a44', '#5a2a5a', '#2a4a6a'];
  const boxes = World.boxes.concat(World.otherBoxes.filter(b => b.stable === 'reitstall'));
  const rows = [World.boxes, World.otherBoxes.filter(b => b.stable === 'reitstall')];
  rows.forEach(row => {
    const xa = row[0].x0, xb = row[row.length - 1].x1;
    // Vordach über dem ersten Teil des Auslaufs
    const rf = bx(xb - xa + 0.4, 0.14, 1.9, M.roofM, (xa + xb) / 2, 2.85, ZW - 0.85, g); rf.rotation.x = 0.16;
    row.forEach((b, i) => {
      // Trennwände: unten Holz, oben Gitter
      for (const x of (i === 0 ? [b.x0, b.x1] : [b.x1])) {
        bx(0.14, 1.3, ZW - ZO, M.wood, x, 0.65, (ZW + ZO) / 2, g); addCol(x - 0.08, ZO, x + 0.08, ZW);
        for (let z = ZO + 0.2; z < ZW; z += 0.28) bx(0.025, 0.85, 0.025, bars, x, 1.72, z, g); bx(0.1, 0.08, ZW - ZO, M.wood, x, 2.16, (ZW + ZO) / 2, g);
        bx(0.18, 2.2, 0.18, M.wood, x, 1.1, ZO, g);
      }
      // Auslauf-Boden, vorne Holzwand mit Tränke
      flat(b.x0 + 0.07, ZO, b.x1 - 0.07, ZW, sand, 0.04, 3, false);
      bx(b.x1 - b.x0, 1.3, 0.14, M.wood, b.cx, 0.65, ZO, g); bx(b.x1 - b.x0, 0.1, 0.2, M.wood, b.cx, 1.33, ZO, g); addCol(b.x0, ZO - 0.08, b.x1, ZO + 0.08);
      bx(0.6, 0.3, 0.35, M.metal, b.x1 - 0.5, 0.75, ZO + 0.3, g);
      // Abschwitzdecke über der vorderen Wand
      const cm = stdMat(coolers[(i + row.length) % coolers.length], { roughness: 1 });
      const cl = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.8, 0.05, 8, 6, 1), cm); cl.position.set(b.cx + 0.4, 1.0, ZO - 0.1); g.add(cl);
      { const pp = cl.geometry.attributes.position; for (let k = 0; k < pp.count; k++) { const y = pp.getY(k), x = pp.getX(k); pp.setZ(k, pp.getZ(k) - Math.sin(x * 6) * 0.025 - (0.4 - y) * 0.05); } cl.geometry.computeVertexNormals(); }
      // Außentür (Schiebetür) in der Stallwand
      const gx0 = b.cx - 1.05, gx1 = b.cx + 0.35, door = new THREE.Group(); door.position.set((gx0 + gx1) / 2, 0, ZW - 0.12); g.add(door);
      bx(gx1 - gx0, 2.4, 0.08, M.dark, 0, 1.2, 0, door); bx(gx1 - gx0 - 0.1, 0.1, 0.1, M.white, 0, 0.3, -0.03, door); bx(gx1 - gx0 - 0.1, 0.1, 0.1, M.white, 0, 2.1, -0.03, door);
      const d1 = bx(Math.hypot(gx1 - gx0 - 0.1, 1.7), 0.1, 0.1, M.white, 0, 1.2, -0.03, door); d1.rotation.z = Math.atan2(1.7, gx1 - gx0 - 0.1);
      mesh(new THREE.SphereGeometry(0.05, 8, 6), stdMat('#d8b45a', { metalness: 0.8 }), door, (gx1 - gx0) / 2 - 0.15, 1.15, -0.08, false);
      bx(3.0, 0.06, 0.06, bars, b.cx + 0.4, 2.45, ZW - 0.2, g); // Laufschiene
      const col = { x1: gx0, z1: ZW - 0.2, x2: gx1, z2: ZW + 0.1 }; World.colliders.push(col);
      Heim.pdoors.push({ box: b, door, col, x0: (gx0 + gx1) / 2, open: false, cur: 0, own: b === World.ownBox, gapX: (gx0 + gx1) / 2, outZ: (ZW + ZO) / 2 - 0.2, front: V(b.cx, ZO - 1.2), h: null, hz: 'in', t: rand(4, 12) });
    });
  });
};
Heim.ownPD = () => Heim.pdoors.find(d => d.box === World.ownBox);
Heim.setPDoor = function (d, open) {
  if (!d) return; d.open = open; d.col.off = open;
  if (!open) { const h = Heim.pdHorse(d); if (h && d.hz !== 'in') { d.want = 'in'; d.closeWhenIn = true; d.open = true; d.col.off = true; } }
  if (d.own && Game.f) { if (open) Game.f.paddockOpened = true; }
};
Heim.pdHorse = function (d) {
  if (d.own) return (Game.hs && Game.hs.where === 'box') ? Game.horse : null;
  const e = (NPC.boxHorses || []).find(o => o.box === d.box); return e && e.state === 'box' ? e.h : null;
};
// Türen bewegen, Pferde gehen raus in den Auslauf und wieder rein
const _wUpdPD = World.update;
World.update = function (dt, t, px, pz) {
  _wUpdPD(dt, t, px, pz); if (!Heim.pdoors.length || !Game.p) return;
  const ph = Game.p.phase, dayOpen = ph === 'tag' || ph === 'entspannung';
  Heim.pdoors.forEach(d => {
    // fremde Boxen macht das Stallpersonal tagsüber auf und abends zu
    if (!d.own && !d.closeWhenIn && d.open !== dayOpen) Heim.setPDoor(d, dayOpen);
    const tgt = d.open ? 1 : 0; d.cur += clamp(tgt - d.cur, -dt * 1.5, dt * 1.5); d.door.position.x = d.x0 + d.cur * 1.45;
    const h = Heim.pdHorse(d); if (!h) { d.hz = 'in'; return; }
    if (dist2(px, pz, d.box.cx, d.box.cz) > 80) return;
    const p = h.group.position; if (dist2(p.x, p.z, d.box.inside.x, d.box.inside.z) > 9 && d.hz === 'in') return; // Pferd ist gerade woanders
    // eigenes Pferd kommt rein, wenn du an die Boxentür kommst
    if (d.own && dist2(px, pz, d.box.door.x, d.box.door.z) < 3.2 && d.hz !== 'in') d.want = 'in';
    d.t -= dt; if (d.open && !d.closeWhenIn && d.t < 0) { d.t = rand(10, 25); d.want = d.hz === 'out' ? 'in' : (Math.random() < 0.7 ? 'out' : 'in'); }
    if (!d.open) d.want = 'in';
    if (d.want && d.want !== d.hz) {
      const wantOut = d.want === 'out'; const wp = wantOut ? (Math.abs(p.x - d.gapX) > 0.2 ? V(d.gapX, -24.4) : V(d.gapX, d.outZ)) : (p.z < -24.8 ? V(d.gapX, -24.4) : V(d.box.inside.x, d.box.inside.z));
      const dx = wp.x - p.x, dz = wp.z - p.z, dd = Math.hypot(dx, dz);
      if (dd < 0.12) { if ((wantOut && wp.z === d.outZ) || (!wantOut && wp.x === d.box.inside.x && wp.z === d.box.inside.z)) { d.hz = d.want; d.want = null; h.speed = 0; h.heading = wantOut ? Math.PI + rand(-0.3, 0.3) : (d.box.dir > 0 ? 0 : Math.PI); if (!wantOut && d.closeWhenIn) { d.closeWhenIn = false; d.open = false; d.col.off = false; } } }
      else { const sp = Math.min(1.1, dd * 3); p.x += dx / dd * sp * dt; p.z += dz / dd * sp * dt; h.heading += angDiff(h.heading, Math.atan2(dx, dz)) * Math.min(1, dt * 6); h.speed = sp; h.gait = 'schritt'; d.hz = 'moving'; }
    }
  });
};
// Knöpfe: Außentür auf/zu (an der Boxentür im Stall oder draußen am Auslauf)
const _actPD = Game.actions;
Game.actions = function () {
  const A = _actPD(); if (Adv.away() || !Game.p || Game.player.mode !== 'walk' || Game.player.bike) return A;
  const pp = Game.player.pos; let best = null, bd = 3.2;
  Heim.pdoors.forEach(d => { for (const q of [d.box.door, d.front]) { const dd = dist2(pp.x, pp.z, q.x, q.z); if (dd < bd) { bd = dd; best = d; } } });
  if (best) { const nm = best.own ? Game.horse.look.name : ((Heim.pdHorse(best) || {}).look || {}).name; const ph = Game.p.phase;
    const hint = best.own && ((ph === 'morgen' && !best.open) || (ph === 'abend' && best.open));
    A.unshift({ icon: best.open ? '🚪' : '🌤️', label: best.open ? `Außentür zumachen${nm ? ' (' + nm + ')' : ''}` : `Außentür aufmachen${nm ? ' (' + nm + ')' : ''}`, fn: () => { Heim.setPDoor(best, !best.open); UI.sfx('click'); UI._actSig = ''; if (best.own) UI.toast(best.open ? `🌤️ ${Game.horse.look.name} kann jetzt raus in den Auslauf!` : `🌙 Außentür zu – ${Game.horse.look.name} ist drinnen.`); }, cls: hint ? 'pink' : '' }); }
  return A;
};
// Aufgaben: morgens aufmachen, abends zumachen
const _goalPD = Game.goal;
Game.goal = function () {
  const gl = _goalPD(); if (Adv.away() || !Game.p || Game.player.mode === 'ride' || Game.leadingExtra) return gl; const f = Game.f, ph = Game.p.phase, d = Heim.ownPD(); if (!d) return gl;
  if (ph === 'morgen' && f.signed && f.morningFed && !f.paddockOpened && Game.hs.where === 'box') return { p: World.ownBox.door, t: `🌤️ Mach die Außentür hinten in der Box auf – dann kann ${Game.horse.look.name} raus` };
  if (ph === 'abend' && d.open && Game.hs.where === 'box') return { p: World.ownBox.door, t: '🌙 Mach die Außentür hinten in der Box zu' };
  return gl;
};
const _tlPD = Game.taskList;
Game.taskList = function () {
  const L = _tlPD(), ph = Game.p.phase, d = Heim.ownPD(); if (!d) return L;
  if (ph === 'morgen') L.push(['🌤️ Außentür aufmachen', !!Game.f.paddockOpened]);
  if (ph === 'abend') L.splice(Math.max(0, L.length - 1), 0, ['🚪 Außentür zumachen', !d.open]);
  return L;
};
const _cpPD = Game.checkPhase;
Game.checkPhase = function () {
  const f = Game.f; if (Game.p.phase === 'morgen' && !f.paddockOpened && Heim.ownPD()) { const mf = f.morningFed; f.morningFed = false; try { _cpPD(); } finally { f.morningFed = mf; } return; }
  _cpPD();
};
const _dcPD = Game.dayComplete;
Game.dayComplete = function () { const d = Heim.ownPD(); return _dcPD() && !(d && d.open); };

// ---------------------------------------------------------------
// 10) Leckerlis immer in der Hosentasche (jeden Tag wieder 8 Stück)
// ---------------------------------------------------------------
Heim.pocket = function () { const p = Game.p; if (!p) return 0; if (p.pocketDay !== p.day) { p.pocketDay = p.day; p.pocket = 8; } return p.pocket; };
{ const _has = Game.has, _take = Game.take;
  Game.has = id => id === 'leckerli' ? (Heim.pocket() > 0 || _has(id)) : _has(id);
  Game.take = (id, n = 1) => {
    if (id !== 'leckerli' || Heim.pocket() <= 0) return _take(id, n);
    Game.p.pocket -= n; UI.toast(`🍬 Leckerli aus der Hosentasche – noch ${Game.p.pocket} übrig`, 1800);
    // kurz ein Leckerli in der flachen Hand zeigen
    const person = Game.player && Game.player.person; if (person && !person.handItem) { const tr = new THREE.Group(); for (let k = 0; k < 2; k++) mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 10), stdMat('#b5793e', { roughness: 0.9 }), tr, k * 0.022 - 0.011, -0.27, 0.03, false);
      person.setHand(tr); const old = person.anim; clearTimeout(Heim._trT); Heim._trT = setTimeout(() => { if (person.handItem === tr) person.setHand(null); }, 1600); }
  };
}
