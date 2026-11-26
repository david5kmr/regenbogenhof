'use strict';
// ===== Die vier Reisewelten: Dschungel, Wüste, Große Stadt, Eiswelt =====
ITEMS.banane = { n: 'Banane', i: '🍌' };
const VMAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
const GEO = {};
const gPart = (geo, col, f) => { if (f) f(geo); return [geo, col]; };
GEO.palm = () => GEO._palm || (GEO._palm = mergeColored([gPart(new THREE.CylinderGeometry(0.22, 0.38, 7, 7), '#8a6a42', g => g.translate(0, 3.5, 0))]
  .concat(Array.from({ length: 7 }, (_, k) => gPart(new THREE.BoxGeometry(0.7, 0.06, 3.4), k % 2 ? '#3f9a34' : '#2f8a2c', g => { g.translate(0, 0, 1.7); g.rotateX(0.45); g.rotateY(k / 7 * Math.PI * 2); g.translate(0, 7, 0); })))
  .concat(Array.from({ length: 3 }, (_, k) => gPart(new THREE.SphereGeometry(0.22, 7, 6), '#6b4a2a', g => g.translate(Math.cos(k * 2.1) * 0.3, 6.7, Math.sin(k * 2.1) * 0.3))))));
GEO.jungle = () => GEO._jungle || (GEO._jungle = mergeColored([
  gPart(new THREE.CylinderGeometry(0.5, 0.9, 12, 8), '#6b4a2a', g => g.translate(0, 6, 0)),
  gPart(new THREE.IcosahedronGeometry(3.2, 1), '#2f7d2a', g => { g.scale(1.3, 0.55, 1.3); g.translate(0, 12, 0); }),
  gPart(new THREE.IcosahedronGeometry(2.4, 1), '#3a9a34', g => { g.scale(1, 0.6, 1); g.translate(1.8, 10, -1); }),
  gPart(new THREE.IcosahedronGeometry(2.2, 1), '#287026', g => { g.scale(1, 0.6, 1); g.translate(-1.6, 9.5, 1.4); }),
  gPart(new THREE.CylinderGeometry(0.04, 0.04, 5, 4), '#3f8a2c', g => g.translate(2.2, 7.5, 0.5)), gPart(new THREE.CylinderGeometry(0.04, 0.04, 6, 4), '#3f8a2c', g => g.translate(-2, 7, -1.2))]));
GEO.bush = () => GEO._bush || (GEO._bush = mergeColored([gPart(new THREE.IcosahedronGeometry(1.1, 0), '#3c8f2e', g => { g.scale(1, 0.7, 1); g.translate(0, 0.6, 0); }), gPart(new THREE.IcosahedronGeometry(0.8, 0), '#4fae3a', g => g.translate(0.7, 0.7, 0.3)), gPart(new THREE.IcosahedronGeometry(0.7, 0), '#2f7d2a', g => g.translate(-0.6, 0.5, -0.4))]));
GEO.banana = () => GEO._banana || (GEO._banana = mergeColored([gPart(new THREE.CylinderGeometry(0.2, 0.28, 3.2, 7), '#7a8a3a', g => g.translate(0, 1.6, 0)), gPart(new THREE.CylinderGeometry(0.28, 0.15, 0.7, 7), '#ffd23f', g => g.translate(0, 2.6, 0.38))]
  .concat(Array.from({ length: 6 }, (_, k) => gPart(new THREE.BoxGeometry(0.9, 0.05, 2.4), '#5cb83a', g => { g.translate(0, 0, 1.2); g.rotateX(0.6); g.rotateY(k / 6 * Math.PI * 2); g.translate(0, 3.2, 0); })))));
GEO.cactus = () => GEO._cactus || (GEO._cactus = mergeColored([gPart(new THREE.CylinderGeometry(0.35, 0.4, 3.2, 8), '#3f8f4a', g => g.translate(0, 1.6, 0)), gPart(new THREE.SphereGeometry(0.35, 8, 6), '#4f9f5a', g => g.translate(0, 3.2, 0)),
  gPart(new THREE.CylinderGeometry(0.22, 0.22, 1.0, 7), '#3f8f4a', g => { g.rotateZ(Math.PI / 2); g.translate(0.7, 1.5, 0); }), gPart(new THREE.CylinderGeometry(0.22, 0.22, 1.2, 7), '#3f8f4a', g => g.translate(1.2, 2.0, 0)), gPart(new THREE.SphereGeometry(0.22, 7, 5), '#4f9f5a', g => g.translate(1.2, 2.6, 0)),
  gPart(new THREE.CylinderGeometry(0.2, 0.2, 0.8, 7), '#3f8f4a', g => { g.rotateZ(Math.PI / 2); g.translate(-0.6, 1.1, 0); }), gPart(new THREE.CylinderGeometry(0.2, 0.2, 0.9, 7), '#3f8f4a', g => g.translate(-1.0, 1.45, 0)), gPart(new THREE.SphereGeometry(0.2, 7, 5), '#ff7eb6', g => g.translate(-1.0, 1.95, 0))]));
GEO.fir = () => GEO._fir || (GEO._fir = mergeColored([gPart(new THREE.CylinderGeometry(0.2, 0.3, 1.6, 6), '#6b4a2a', g => g.translate(0, 0.8, 0)), gPart(new THREE.ConeGeometry(2.2, 3, 8), '#2f6e52', g => g.translate(0, 2.6, 0)), gPart(new THREE.ConeGeometry(1.7, 2.6, 8), '#357a5a', g => g.translate(0, 4.2, 0)), gPart(new THREE.ConeGeometry(1.1, 2.2, 8), '#2f6e52', g => g.translate(0, 5.7, 0)), gPart(new THREE.ConeGeometry(0.75, 1.0, 8), '#ffffff', g => g.translate(0, 6.5, 0)), gPart(new THREE.ConeGeometry(1.25, 0.5, 8), '#f4f8ff', g => g.translate(0, 4.75, 0)), gPart(new THREE.ConeGeometry(1.8, 0.5, 8), '#f4f8ff', g => g.translate(0, 3.35, 0))]));
GEO.round = () => GEO._round || (GEO._round = mergeColored([gPart(new THREE.CylinderGeometry(0.2, 0.3, 3, 7), '#7a5232', g => g.translate(0, 1.5, 0)), gPart(new THREE.IcosahedronGeometry(1.9, 1), '#4fa83d', g => g.translate(0, 4, 0))]));
// Bäume/Pflanzen verteilen: defs = [{geo, w, s:[min,max], col}]
function advForest(R, n, defs, o = {}) {
  const lists = defs.map(() => []), tw = defs.reduce((s, d) => s + d.w, 0), a = o.area || [-R.half + 4, -R.half + 4, R.half - 4, R.half - 4];
  for (let i = 0, k = 0; i < n * 4 && k < n; i++) {
    const lx = rand(a[0], a[2]), lz = rand(a[1], a[3]), x = R.cx + lx;
    if (!o.noCheck && (!advFree(R, x, lz, o.pad || 2) || Adv.inWater(x, lz, -4))) continue;
    let r = Math.random() * tw, j = 0; while (r > defs[j].w) { r -= defs[j].w; j++; } const d = defs[j], s = rand(d.s[0], d.s[1]);
    lists[j].push({ x, y: World.groundY(x, lz) - 0.15, z: lz, s, ry: rand(6.28) }); if (d.col && !o.noCol) advCol(x, lz, d.col * s); k++;
  }
  defs.forEach((d, j) => advInst(d.geo(), VMAT, lists[j]));
}
function advPath(R, pts, w, mat, mapCol, y = 0.04) {
  const P = smoothPts(pts.map(p => [R.cx + p[0], p[1]]), 5); ribbon(P, w, mat, y); (R.lines = R.lines || []).push({ pts: P, w: w / 2 + 1 }); advMapLine(R, P, mapCol, w); return P;
}
function advStation(R, xl, opts) {
  const X = lx => R.cx + lx, zt = -R.half + 24;
  Adv.stations[R.id] = Adv.makeStation(Object.assign({ xc: X(xl), zt, tunnelX: X(-R.half + 12), region: R.id }, opts));
  advBlock(R, X(-R.half), zt - 6, X(xl + 26), zt + 16); advMapRect(R, X(xl - 18), zt + 4.6, X(xl + 18), zt + 12.6, '#5b8ad8'); advMapRect(R, X(-R.half + 10), zt - 1.7, X(xl + 6), zt + 1.7, '#8a8f9a'); advMapIcon(R, '🚉', X(xl), zt + 8.6);
  return Adv.stations[R.id];
}
function waterMat(rep = 1, color = '#8fd8ff') { const m = new THREE.MeshStandardMaterial({ map: TEX.water.clone(), color, roughness: 0.05, metalness: 0.25, transparent: true, opacity: 0.92 }); m.map.needsUpdate = true; m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.repeat.set(rep, rep); return m; }
function advSign(text, x, z, rot, col) { const s = makeSign(text, { w: Math.max(2.4, text.length * 0.17), h: 0.6, y: 1.9, border: col || '#6b4220', bg: '#f6e2bb', fg: '#5a3418' }); s.position.set(x, World.groundY(x, z), z); s.rotation.y = rot || 0; World.scene.add(s); return s; }

// ---------- Tiere ----------
Object.assign(Adv.CRIT, {
  affe() { const g = new THREE.Group(), f = stdMat('#7a4a2a', { roughness: 1 }), sk = stdMat('#e8c39a');
    mesh(new THREE.SphereGeometry(0.3, 10, 8), f, g, 0, 0.45, 0).scale.set(1, 1.2, 0.9); const hd = mesh(new THREE.SphereGeometry(0.2, 10, 8), f, g, 0, 0.88, 0.05);
    mesh(new THREE.SphereGeometry(0.13, 10, 8), sk, hd, 0, -0.02, 0.12).scale.set(1, 0.8, 0.6); for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.07, 8, 6), sk, hd, s * 0.19, 0.03, 0); mesh(new THREE.SphereGeometry(0.03, 6, 5), stdMat('#222'), hd, s * 0.06, 0.05, 0.17, false); const a = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), f, g, s * 0.3, 0.55, 0.05); a.rotation.z = s * 0.6; }
    const tail = new THREE.Group(); tail.position.set(0, 0.3, -0.25); g.add(tail); mesh(new THREE.TorusGeometry(0.25, 0.035, 6, 12, Math.PI * 1.3), f, tail, 0, 0.2, -0.1, false).rotation.y = Math.PI / 2; g.userData.tail = tail; return g; },
  papagei(c) { const g = new THREE.Group(), col = c || pick(['#e63946', '#2f9bff', '#3cd65a', '#ffd23f']), m = stdMat(col, { emissive: col, emissiveIntensity: 0.15 });
    const b = mesh(new THREE.CapsuleGeometry(0.09, 0.25, 4, 8), m, g, 0, 0, 0); b.rotation.x = Math.PI / 2; mesh(new THREE.SphereGeometry(0.09, 8, 6), m, g, 0, 0.06, 0.2); mesh(new THREE.ConeGeometry(0.035, 0.09, 6), stdMat('#ffd23f'), g, 0, 0.04, 0.3).rotation.x = Math.PI / 2;
    mesh(new THREE.PlaneGeometry(0.12, 0.35), stdMat(pick(['#2f9bff', '#ffd23f', '#e63946']), { side: THREE.DoubleSide }), g, 0, 0, -0.3).rotation.x = Math.PI / 2;
    const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * 0.06, 0.03, 0); g.add(w); mesh(new THREE.PlaneGeometry(0.4, 0.2), stdMat(col, { side: THREE.DoubleSide }), w, s * 0.2, 0, 0, false).rotation.x = -Math.PI / 2; return w; }); g.userData.wings = wings; return g; },
  flamingo() { const g = new THREE.Group(), pk = stdMat('#ff8fb8'), lg = stdMat('#e86a98');
    mesh(new THREE.SphereGeometry(0.3, 10, 8), pk, g, 0, 1.1, 0).scale.set(0.9, 0.75, 1.4); const n = mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.75, 6), pk, g, 0, 1.5, 0.25); n.rotation.x = 0.3;
    mesh(new THREE.SphereGeometry(0.09, 8, 6), pk, g, 0, 1.88, 0.36); mesh(new THREE.ConeGeometry(0.035, 0.16, 6), stdMat('#222'), g, 0, 1.84, 0.48).rotation.x = Math.PI / 2 + 0.5;
    mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 5), lg, g, 0.06, 0.48, 0); const l2 = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 5), lg, g, -0.06, 0.75, 0.08); l2.rotation.x = 0.9; return g; },
  krokodil() { const g = new THREE.Group(), m = stdMat('#4f7a3a', { roughness: 0.9 });
    bx(0.7, 0.32, 2.2, m, 0, 0.18, 0, g); bx(0.5, 0.24, 0.9, m, 0, 0.2, 1.5, g); mesh(new THREE.ConeGeometry(0.32, 1.6, 6), m, g, 0, 0.18, -1.9).rotation.x = -Math.PI / 2;
    for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.08, 8, 6), stdMat('#ffffff'), g, s * 0.15, 0.36, 1.2); mesh(new THREE.SphereGeometry(0.04, 6, 5), stdMat('#222'), g, s * 0.15, 0.39, 1.26, false); for (const z of [-0.7, 0.7]) bx(0.15, 0.15, 0.25, m, s * 0.42, 0.08, z, g); }
    for (let i = 0; i < 6; i++) mesh(new THREE.ConeGeometry(0.06, 0.12, 4), m, g, 0, 0.38, -0.9 + i * 0.35, false); return g; },
  kamel() { const g = new THREE.Group(), m = stdMat('#c9a06a', { roughness: 1 });
    mesh(new THREE.SphereGeometry(0.6, 12, 8), m, g, 0, 1.75, 0).scale.set(0.8, 0.75, 1.5); for (const z of [-0.35, 0.35]) mesh(new THREE.SphereGeometry(0.35, 10, 8), m, g, 0, 2.2, z);
    bx(0.9, 0.06, 1.0, stdMat(pick(['#e63946', '#2f9bff', '#9b5cff'])), 0, 2.1, -0.02, g).rotation.x = 0;
    const n = mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.1, 8), m, g, 0, 2.2, 0.95); n.rotation.x = 0.7; mesh(new THREE.BoxGeometry(0.28, 0.3, 0.6), m, g, 0, 2.65, 1.35);
    for (const [x, z] of [[-0.25, -0.6], [0.25, -0.6], [-0.25, 0.6], [0.25, 0.6]]) mesh(new THREE.CylinderGeometry(0.08, 0.06, 1.4, 6), m, g, x, 0.7, z); return g; },
  erdmaennchen() { const g = new THREE.Group(), m = stdMat('#c9a27a', { roughness: 1 }); mesh(new THREE.CapsuleGeometry(0.07, 0.22, 4, 8), m, g, 0, 0.2, 0); mesh(new THREE.SphereGeometry(0.06, 8, 6), m, g, 0, 0.42, 0.02); for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.015, 5, 4), stdMat('#222'), g, s * 0.025, 0.44, 0.07, false); return g; },
  pinguin() { const g = new THREE.Group(), bk = stdMat('#1d1d26'), wh = stdMat('#ffffff'), or = stdMat('#ff9a2a');
    mesh(new THREE.SphereGeometry(0.3, 12, 10), bk, g, 0, 0.45, 0).scale.set(1, 1.5, 0.9); mesh(new THREE.SphereGeometry(0.25, 12, 10), wh, g, 0, 0.42, 0.1).scale.set(0.95, 1.4, 0.8);
    mesh(new THREE.SphereGeometry(0.18, 10, 8), bk, g, 0, 0.95, 0.02); mesh(new THREE.ConeGeometry(0.05, 0.14, 6), or, g, 0, 0.93, 0.2).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.035, 6, 5), wh, g, s * 0.07, 1.0, 0.14, false); bx(0.1, 0.03, 0.16, or, s * 0.1, 0.015, 0.08, g); }
    const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * 0.28, 0.65, 0); g.add(w); bx(0.05, 0.4, 0.18, bk, 0, -0.2, 0, w); return w; }); g.userData.wings = wings; return g; },
  eisbaer() { const g = new THREE.Group(), m = stdMat('#f4efe2', { roughness: 1 });
    mesh(new THREE.SphereGeometry(0.8, 12, 10), m, g, 0, 1.0, 0).scale.set(1, 0.8, 1.6); mesh(new THREE.SphereGeometry(0.45, 12, 10), m, g, 0, 1.25, 1.25); mesh(new THREE.SphereGeometry(0.2, 8, 6), m, g, 0, 1.15, 1.65);
    mesh(new THREE.SphereGeometry(0.07, 6, 5), stdMat('#222'), g, 0, 1.2, 1.84, false); for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.12, 8, 6), m, g, s * 0.3, 1.6, 1.15); mesh(new THREE.SphereGeometry(0.05, 6, 5), stdMat('#222'), g, s * 0.16, 1.35, 1.62, false); }
    for (const [x, z] of [[-0.45, -0.8], [0.45, -0.8], [-0.45, 0.8], [0.45, 0.8]]) mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.8, 8), m, g, x, 0.4, z); return g; },
  rentier() { const g = new THREE.Group(), m = stdMat('#8a5a3a', { roughness: 1 }), lt = stdMat('#e8d8c0');
    bx(0.6, 0.6, 1.3, m, 0, 1.1, 0, g); const n = bx(0.3, 0.7, 0.3, m, 0, 1.55, 0.6, g); n.rotation.x = 0.4; bx(0.28, 0.28, 0.5, m, 0, 1.9, 0.85, g); mesh(new THREE.SphereGeometry(0.06, 6, 5), stdMat('#e63946'), g, 0, 1.88, 1.12, false);
    for (const [x, z] of [[-0.2, -0.5], [0.2, -0.5], [-0.2, 0.5], [0.2, 0.5]]) bx(0.12, 0.85, 0.12, m, x, 0.42, z, g);
    for (const s of [-1, 1]) { const a = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 5), lt, g, s * 0.15, 2.3, 0.75, false); a.rotation.z = -s * 0.4; const b = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.35, 5), lt, g, s * 0.3, 2.45, 0.85, false); b.rotation.x = 0.8; }
    bx(0.25, 0.2, 0.1, lt, 0, 1.25, -0.68, g); return g; },
  robbe() { const g = new THREE.Group(), m = stdMat('#8f96a3', { roughness: 0.6 }); const b = mesh(new THREE.CapsuleGeometry(0.3, 0.9, 4, 10), m, g, 0, 0.3, 0); b.rotation.x = Math.PI / 2; mesh(new THREE.SphereGeometry(0.24, 10, 8), m, g, 0, 0.55, 0.65); for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.04, 6, 5), stdMat('#111'), g, s * 0.09, 0.62, 0.86, false); return g; },
  taube() { const g = new THREE.Group(), m = stdMat('#8a8fa0'); mesh(new THREE.SphereGeometry(0.11, 8, 6), m, g, 0, 0.14, 0).scale.set(0.9, 0.9, 1.4); mesh(new THREE.SphereGeometry(0.06, 8, 6), stdMat('#5a6a8a'), g, 0, 0.25, 0.1); mesh(new THREE.ConeGeometry(0.02, 0.05, 5), stdMat('#d8b45a'), g, 0, 0.24, 0.17).rotation.x = Math.PI / 2; return g; },
  geier() { return Adv.CRIT.papagei('#3a2a2a'); },
});

// ======================= 🌴 DSCHUNGEL =======================
Adv.SPOTS.dschungel = [
  { id: 'tempel', icon: '🛕', name: 'Die alte Tempel-Ruine', x: -150, z: -70, r: 22, y: 20, text: 'Eine uralte Tempel-Ruine, ganz mit Moos bewachsen! Wer hier wohl früher gewohnt hat?' },
  { id: 'wasserfall', icon: '💦', name: 'Der Dschungel-Wasserfall', x: 192, z: 152, r: 16, text: 'Ein riesiger Wasserfall! Im Becken kannst du schwimmen – sogar mit deinem Pferd!' },
  { id: 'baumhaus', icon: '🛖', name: 'Das Baumhaus-Dorf', x: -170, z: 110, r: 18, y: 16, text: 'Hoch oben in den Bäumen stehen Baumhäuser, mit Hängebrücken dazwischen!' },
  { id: 'riesenblume', icon: '🌺', name: 'Die Riesenblumen-Lichtung', x: 60, z: 130, r: 15, y: 10, text: 'Diese Blumen sind größer als du! Sie duften nach Vanille.' },
  { id: 'papageien', icon: '🦜', name: 'Der Papageienbaum', x: 130, z: -120, r: 16, y: 26, text: 'In diesem Baum wohnen ganz viele bunte Papageien. Sie plappern den ganzen Tag!' },
  { id: 'lagune', icon: '🦩', name: 'Die Flamingo-Lagune', x: -70, z: 195, r: 24, text: 'Rosa Flamingos stehen auf einem Bein im Wasser. Wie machen die das bloß?' },
  { id: 'bruecke', icon: '🌉', name: 'Die Hängebrücke', x: 28, z: -8, r: 11, text: 'Eine wackelige Hängebrücke über den Fluss. Unten schwimmen Krokodile – aber ganz freundliche!' },
  { id: 'affen', icon: '🐒', name: 'Der Affenfelsen', x: 200, z: -40, r: 16, y: 12, text: 'Die Affen turnen auf dem Felsen herum und machen lauter Quatsch!' },
  { id: 'bananen', icon: '🍌', name: 'Die Bananen-Plantage', x: -30, z: -150, r: 15, text: 'Hier wachsen leckere Bananen! Pflück eine für dein Pferd.' },
  { id: 'hoehle', icon: '💎', name: 'Die Glitzer-Höhle', x: -215, z: -185, r: 16, y: 13, text: 'In der Höhle glitzern bunte Kristalle wie ein Schatz!' },
];
Adv.WORLD.dschungel = {
  tint: { top: '#57b4ff', bottom: '#cdeac4', far: 210, near: 35, k: 0.65 },
  build(R) {
    const X = lx => R.cx + lx, dirt = stdMat('#ffffff', { map: TEX.dirt, roughness: 1 }), stone = stdMat('#8f9a7a', { roughness: 0.95, flatShading: true }), moss = stdMat('#5f8a4a', { roughness: 1, flatShading: true });
    const BD = { x: 0.504, z: 0.864 }; // Richtung der Brücke
    const onBridge = (lx, lz) => { const dx = lx - 28, dz = lz + 8; return Math.abs(dx * BD.x + dz * BD.z) < 10.5 && Math.abs(dx * BD.z - dz * BD.x) < 2.2; };
    R.h = (lx, lz) => { let y = advEdge(R, lx, lz); const dc = Math.hypot(lx - 202, lz - 198); y += 24 * smooth01((30 - dc) / 10); if (onBridge(lx, lz)) y = Math.max(y, 0.45); return y; };
    const riverW = smoothPts([[300, -175], [230, -125], [150, -72], [90, -40], [28, -8], [-30, 30], [-100, 80], [-150, 140], [-200, 220], [-300, 300]].map(p => [X(p[0]), p[1]]), 6);
    advTerrain(R, { map: TEX.grass, color: (c, lx, lz, y) => { c.set('#8fd06a').lerp(_tc.set('#4f9a3a'), clamp(advNoise(lx * 2, lz * 2) * 0.5 + 0.5, 0, 1) * 0.6); if (y > 1.5) c.lerp(_tc.set(y > 30 ? '#8a8578' : '#3d7a34'), clamp(y / 20, 0, 1)); } });
    // Fluss mit Hängebrücke
    const rm = waterMat(1, '#7fd0c8'); ribbon(riverW, 14, rm, 0.05); Adv.rivers.push({ cx: R.cx, pts: riverW, w: 14, dry: [{ x1: X(20), z1: -16, x2: X(36), z2: 0 }] }); (R.lines = R.lines || []).push({ pts: riverW, w: 9 }); advMapLine(R, riverW, '#6fc3ff', 14);
    { const g = new THREE.Group(); g.position.set(X(28), 0, -8); g.rotation.y = Math.atan2(BD.x, BD.z); World.scene.add(g); const pl = stdMat('#a0703a', { map: TEX.planks });
      bx(3.6, 0.16, 21, pl, 0, 0.4, 0, g); for (const s of [-1, 1]) { for (let z = -10; z <= 10; z += 4) bx(0.15, 1.4, 0.15, stdMat('#6b4220'), s * 1.8, 0.9, z, g); const rope = bx(0.06, 0.06, 21, stdMat('#d8c090'), s * 1.8, 1.45, 0, g); rope.castShadow = false; } }
    // Wege
    const P = (pts) => advPath(R, pts, 5, dirt, '#c49c70');
    P([[-61, -222], [-45, -190], [-30, -150], [0, -90], [22, -20]]); P([[34, 6], [40, 60], [60, 118]]);
    P([[-30, -150], [-90, -110], [-140, -88]]); P([[-30, -150], [-120, -172], [-205, -172]]); P([[0, -90], [80, -100], [124, -110]]); P([[124, -110], [190, -64]]);
    P([[40, 60], [120, 108], [178, 150]]); P([[40, 60], [-60, 82], [-150, 108]]); P([[-60, 82], [-110, 150], [-70, 174]]);
    // Station
    advStation(R, -60, { name: 'Bahnhof Dschungel', wall: '#b9d98a', roof: '#6b8a3a', c1: '#3cb84a', c2: '#ffd23f', rock: '#5f7a4a' });
    // Tempel
    { const T = { x: X(-150), z: -70 }, g = new THREE.Group(); g.position.set(T.x, 0, T.z); World.scene.add(g);
      [30, 24, 18, 12].forEach((s, i) => { bx(s, 3, s, i % 2 ? moss : stone, 0, 1.5 + i * 3, 0, g); }); bx(7, 4, 7, stone, 0, 14, 0, g); mesh(new THREE.ConeGeometry(4.6, 3, 4), moss, g, 0, 17.5, 0).rotation.y = Math.PI / 4;
      for (let i = 0; i < 12; i++) bx(5, 0.6, 1.2, stone, 0, 0.3 + i * 1.0, 15.6 - i * 0.6, g); bx(2, 2.6, 0.2, stdMat('#1a1410'), 0, 13.3, 3.52, g);
      for (const s of [-1, 1]) { const st = new THREE.Group(); st.position.set(s * 8, 0, 19); g.add(st); bx(1.4, 3, 1.4, stone, 0, 1.5, 0, st); mesh(new THREE.SphereGeometry(0.9, 8, 6), moss, st, 0, 3.6, 0); }
      addCol(T.x - 15, T.z - 15, T.x + 15, T.z + 15); advBlock(R, T.x - 22, T.z - 22, T.x + 22, T.z + 26); advMapRect(R, T.x - 15, T.z - 15, T.x + 15, T.z + 15, '#8f9a7a'); }
    // Wasserfall mit Becken
    { const pool = { x: X(192), z: 152 }; advWater(pool.x, pool.z, 13, { color: '#7fd0e0' }); advBlockC(R, pool.x, pool.z, 18); advMapCircle(R, pool.x, pool.z, 13, '#6fc3ff'); advMapCircle(R, X(202), 198, 26, '#8a8578');
      const fm = waterMat(1, '#c8f0ff'); fm.map.repeat.set(1, 3); const wf = mesh(new THREE.PlaneGeometry(9, 24), fm, World.scene, X(194), 12, 172, false); wf.rotation.y = 0.05; wf.rotation.x = -0.12;
      const foam = []; const fmat = new THREE.SpriteMaterial({ map: TEX.soft, color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false }); for (let i = 0; i < 18; i++) { const s = new THREE.Sprite(fmat.clone()); s.userData.t = rand(1); s.userData.x = rand(-4, 4); World.scene.add(s); foam.push(s); }
      for (let i = 0; i < 14; i++) { const a = rand(Math.PI * 0.9, Math.PI * 2.1), r = rand(13.5, 16); const rk = mesh(new THREE.DodecahedronGeometry(rand(0.7, 1.6), 0), stone, World.scene, pool.x + Math.cos(a) * r, 0.2, pool.z + Math.sin(a) * r); advCol(rk.position.x, rk.position.z, 1); }
      (Adv.anims.dschungel = Adv.anims.dschungel || []).push((dt, t) => { fm.map.offset.y = t * 1.2; rm.map.offset.y = -t * 0.25; foam.forEach(s => { s.userData.t += dt * 0.6; if (s.userData.t > 1) { s.userData.t = 0; s.userData.x = rand(-4, 4); } const u = s.userData.t; s.position.set(X(194) + s.userData.x * (1 + u), 0.5 + u * 2.5, 168 - u * 4); s.scale.setScalar(1 + u * 3); s.material.opacity = 0.7 * (1 - u); }); }); }
    // Baumhaus-Dorf
    { const B = [[-180, 100], [-160, 122], [-150, 96], [-185, 125]].map(([x, z]) => [X(x), z]), wood = stdMat('#a0703a', { map: TEX.planks }), roofM = stdMat('#c9a35a', { map: TEX.straw });
      B.forEach(([x, z], i) => { mesh(new THREE.CylinderGeometry(1.2, 1.7, 22, 10), stdMat('#6b4a2a'), World.scene, x, 11, z); advCol(x, z, 1.8);
        mesh(new THREE.IcosahedronGeometry(6, 1), stdMat('#2f7d2a', { flatShading: true }), World.scene, x, 22, z).scale.y = 0.55;
        mesh(new THREE.CylinderGeometry(4, 4, 0.4, 14), wood, World.scene, x, 10, z); const hut = new THREE.Group(); hut.position.set(x, 10.2, z); World.scene.add(hut);
        bx(3.6, 2.4, 3.6, wood, 0, 1.2, 0, hut); mesh(new THREE.ConeGeometry(3.4, 2.2, 4), roofM, hut, 0, 3.5, 0).rotation.y = Math.PI / 4; bx(1, 1.6, 0.1, stdMat('#3a2414'), 0, 0.8, 1.82, hut);
        if (i === 0) for (let k = 0; k < 10; k++) bx(1, 0.1, 0.1, wood, x, 0.6 + k * 1, z + 1.75, null); });
      for (let i = 0; i < B.length; i++) { const a = B[i], b = B[(i + 1) % B.length], L = dist2(a[0], a[1], b[0], b[1]) - 8, br = bx(1.4, 0.12, L, wood, (a[0] + b[0]) / 2, 9.9, (a[1] + b[1]) / 2, null); br.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); }
      advBlock(R, X(-195), 85, X(-140, 0), 135); advMapCircle(R, X(-170), 110, 18, '#7a5a3a'); }
    // Riesenblumen
    { const cols = ['#ff3d8f', '#ffcf1f', '#ff7a14', '#8f4dff', '#ff2a2a', '#3fa8ff', '#ffffff']; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, r = rand(4, 10), f = FLOWER.mesh(cols[i % cols.length], rand(18, 30)); f.position.set(X(60) + Math.cos(a) * r, 0, 130 + Math.sin(a) * r); f.traverse(o => { if (o.isMesh) o.castShadow = true; }); World.scene.add(f); advCol(f.position.x, f.position.z, 0.5); }
      advBlockC(R, X(60), 130, 15); advMapCircle(R, X(60), 130, 12, '#ff9fcb'); scatterFlowers(0, 0, 0, 0, 0); for (let i = 0; i < 200; i++) { const a = rand(6.28), r = rand(2, 15); addFlower(X(60) + Math.cos(a) * r, 0, 130 + Math.sin(a) * r, pick(cols), rand(1.4, 2.2)); } }
    // Papageienbaum
    { const x = X(130), z = -120; const t = advInst(GEO.jungle(), VMAT, [{ x, y: 0, z, s: 2.2 }]); advCol(x, z, 2.2); advBlockC(R, x, z, 12); for (let i = 0; i < 14; i++) Adv.critter(R, 'papagei', x, z, { mode: 'fly', r: rand(7, 16), sp: rand(3, 5), y: rand(14, 26) }); advMapCircle(R, x, z, 8, '#2f7d2a'); R.parrotTree = { x, z }; }
    for (let i = 0; i < 10; i++) Adv.critter(R, 'papagei', X(rand(-200, 200)), rand(-200, 200), { mode: 'fly', r: rand(15, 40), sp: rand(4, 6), y: rand(15, 22) });
    // Lagune mit Flamingos
    { const L = { x: X(-70), z: 195 }; advWater(L.x, L.z, 18, { color: '#7fe0d8' }); advBlockC(R, L.x, L.z, 22); advMapCircle(R, L.x, L.z, 18, '#6fc3ff');
      for (let i = 0; i < 10; i++) { const a = rand(6.28), r = rand(15, 20); Adv.critter(R, 'flamingo', L.x + Math.cos(a) * r, L.z + Math.sin(a) * r, { r: 2, sp: 0.4 }); }
      for (let i = 0; i < 10; i++) { const a = rand(6.28), d = rand(4, 15); const lp = mesh(new THREE.CircleGeometry(0.7, 12, 0.3, 5.9), stdMat('#3fa24a', { side: THREE.DoubleSide }), World.scene, L.x + Math.cos(a) * d, 0.09, L.z + Math.sin(a) * d, false); lp.rotation.x = -Math.PI / 2; if (i % 2) addFlower(lp.position.x, -0.1, lp.position.z, '#ffb3d6', 2); } }
    // Krokodile am Fluss
    [[150, -72], [-100, 80], [-160, 160]].forEach(([x, z]) => Adv.critter(R, 'krokodil', X(x + 9), z + 6, { r: 4, sp: 0.25 }));
    // Affenfelsen
    { const A = { x: X(200), z: -40 }; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, r = i ? rand(4, 9) : 0, s = i ? rand(2, 3.5) : 5; const rk = mesh(new THREE.DodecahedronGeometry(s, 0), stone, World.scene, A.x + Math.cos(a) * r, s * 0.5, A.z + Math.sin(a) * r); rk.rotation.set(rand(3), rand(3), 0); advCol(rk.position.x, rk.position.z, s * 0.85); }
      for (let i = 0; i < 9; i++) Adv.critter(R, 'affe', A.x + rand(-12, 12), A.z + rand(-12, 12), { r: 10, sp: 1.6, hop: true }); advBlockC(R, A.x, A.z, 14); advMapCircle(R, A.x, A.z, 10, '#8f9a7a'); }
    // Bananen-Plantage
    { const list = []; for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) { const x = X(-30 + i * 4.5), z = -150 + j * 5 + (i % 2) * 2; if (Math.abs(i) < 1 && j === 0) continue; list.push({ x, y: 0, z, s: rand(0.9, 1.2), ry: rand(6.28) }); advCol(x, z, 0.3); }
      advInst(GEO.banana(), VMAT, list); advBlock(R, X(-48), -165, X(-12), -135); advMapRect(R, X(-46), -162, X(-14), -138, '#8fcf5a'); }
    // Glitzer-Höhle
    { const H = { x: X(-215), z: -185 }; const m = mesh(new THREE.SphereGeometry(13, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), stdMat('#6f7a5a', { flatShading: true, roughness: 1 }), World.scene, H.x, -1, H.z); m.scale.set(1, 0.85, 1);
      bx(5, 5, 0.3, stdMat('#120c18'), H.x, 2.4, H.z + 12.4, null); addCol(H.x - 13, H.z - 13, H.x + 13, H.z + 11);
      const crys = []; for (let i = 0; i < 12; i++) { const c = pick(['#ff7eb6', '#7fd0ff', '#b892ff', '#7fffd0']); const cr = mesh(new THREE.OctahedronGeometry(rand(0.3, 0.7), 0), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.8, roughness: 0.2 }), World.scene, H.x + rand(-4, 4), rand(0.3, 1.2), H.z + 13 + rand(0, 4)); cr.scale.y = 2; crys.push(cr); }
      Adv.anims.dschungel.push((dt, t) => crys.forEach((c, i) => c.material.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 2 + i))); advBlockC(R, H.x, H.z, 20); advMapCircle(R, H.x, H.z, 13, '#6f7a5a'); }
    // Dschungel-Pflanzen
    advForest(R, 950, [{ geo: GEO.jungle, w: 4, s: [0.8, 1.3], col: 0.8 }, { geo: GEO.palm, w: 3, s: [0.8, 1.3], col: 0.35 }, { geo: GEO.bush, w: 4, s: [0.8, 1.6] }], { pad: 2.5 });
    advForest(R, 380, [{ geo: GEO.jungle, w: 1, s: [1, 1.6] }, { geo: GEO.palm, w: 1, s: [1, 1.5] }], { area: [-R.half - 60, -R.half - 60, R.half + 60, R.half + 60], noCol: true, noCheck: true });
    for (let i = 0; i < 400; i++) { const x = X(rand(-250, 250)), z = rand(-250, 250); if (advFree(R, x, z, 1) && !Adv.inWater(x, z, -2)) addFlower(x, 0, z, pick(['#ff3d8f', '#ff7a14', '#ffcf1f', '#ffffff', '#b892ff']), rand(1.5, 2.4)); }
  },
  actions(add, near, fp) {
    const R = REGIONS.dschungel;
    if (near(V(R.cx - 30, -150), 18) && Game.player.mode === 'walk') add('🍌', Game.has('banane') ? 'Noch eine Banane pflücken' : 'Banane pflücken', () => { Game.give('banane'); UI.sfx('ok'); Game.sparkle(Game.player.pos.clone().setY(1.5)); UI.toast(`🍌 Lecker! ${Game.hs.where === 'led' || Game.hs.where === 'ridden' ? `Gib sie ${Game.horse.look.name}!` : 'Die nimmst du mit nach Hause.'}`); }, 'pink');
    if (R.parrotTree && near(V(R.parrotTree.x, R.parrotTree.z), 22)) add('🦜', 'Papageien rufen', () => { (R.crit || []).filter(c => c.userData.kind === 'papagei').slice(0, 14).forEach(c => { const u = c.userData; u._h = u._h || [u.hx, u.hz, u.y]; u.hx = fp.x; u.hz = fp.z; u.r = rand(2, 5); u.y = rand(3, 5); setTimeout(() => { u.hx = u._h[0]; u.hz = u._h[1]; u.y = u._h[2]; u.r = rand(7, 16); }, 9000); }); UI.toast(`🦜 Kraah! Hallo ${Game.p.name}! Kraah!`); UI.sfx('star'); });
  },
};

// ======================= 🏜️ WÜSTE =======================
Adv.SPOTS.wueste = [
  { id: 'oase', icon: '🌴', name: 'Die Oase', x: 60, z: -40, r: 20, text: 'Mitten in der Wüste: Wasser, Palmen und Schatten! Hier trinken alle Tiere.' },
  { id: 'pyramide', icon: '🔺', name: 'Die große Pyramide', x: -150, z: 60, r: 38, y: 46, text: 'Eine riesige Pyramide aus goldenen Steinen. Sie ist tausende Jahre alt!' },
  { id: 'felsbogen', icon: '🌉', name: 'Der rote Felsbogen', x: 180, z: 120, r: 16, y: 20, text: 'Der Wind hat diesen Felsen über viele Jahre zu einem Bogen geformt!' },
  { id: 'karawane', icon: '🐪', name: 'Die Kamel-Karawane', x: 0, z: 170, r: 26, text: 'Eine Karawane! Die Kamele tragen bunte Decken und laufen ganz gemütlich.' },
  { id: 'basar', icon: '🧿', name: 'Der Basar', x: 120, z: -150, r: 20, text: 'Ein bunter Markt mit Teppichen, Gewürzen und Laternen. Hier gibt es Andenken!' },
  { id: 'kakteen', icon: '🌵', name: 'Der Kaktusgarten', x: -120, z: -120, r: 16, text: 'Ganz viele Kakteen – manche blühen sogar! Und Erdmännchen gucken aus ihren Löchern.' },
  { id: 'dino', icon: '🦕', name: 'Das Dino-Skelett', x: -200, z: -20, r: 14, text: 'Im Sand liegt ein echtes Dinosaurier-Skelett! Wow, war der groß!' },
  { id: 'turm', icon: '🔭', name: 'Die Sternwarte', x: 210, z: -60, r: 14, y: 22, text: 'Von dieser Sternwarte aus schauen Forscher nachts in die Sterne.' },
  { id: 'duene', icon: '🏔️', name: 'Die höchste Düne', x: -200, z: 190, r: 14, y: 8, text: 'Von hier oben siehst du die ganze Wüste! Die Fahne zeigt, dass du es geschafft hast.' },
  { id: 'brunnen', icon: '🪣', name: 'Der alte Wüstenbrunnen', x: -30, z: 40, r: 12, text: 'Ein uralter Brunnen. Ganz tief unten ist kühles Wasser!' },
];
Adv.WORLD.wueste = {
  tint: { top: '#3f9cff', bottom: '#ffe0a8', far: 400, near: 120, sun: 1.12, k: 0.7 },
  build(R) {
    const X = lx => R.cx + lx;
    const roads = [[[40, -222], [45, -185], [100, -160], [120, -150]], [[45, -185], [50, -110], [60, -58]], [[60, -40], [20, 10], [-30, 40], [-100, 55], [-115, 58]], [[78, -40], [150, -60], [200, -60]], [[20, 10], [60, 90], [168, 118]], [[-30, 40], [-60, 100], [-12, 158]], [[50, -110], [-50, -110], [-110, -118]], [[-120, -120], [-200, -20]], [[-60, 100], [-188, 184]]];
    const flats = [[60, -40, 32], [-150, 60, 66], [120, -150, 36], [0, 170, 32], [180, 120, 22], [-120, -120, 22], [-200, -20, 16], [210, -60, 14], [-30, 40, 12]];
    const roadsL = roads.map(r => smoothPts(r, 5));
    R.h = (lx, lz) => {
      let m = smooth01((lz + 200) / 20); for (const [x, z, r] of flats) { const d = Math.hypot(lx - x, lz - z); if (d < r + 25) m = Math.min(m, smooth01((d - r) / 25)); }
      if (m > 0) for (const rl of roadsL) { const d = distToPolyline(lx, lz, rl); if (d < 16) m = Math.min(m, smooth01((d - 4) / 12)); }
      const dune = Math.max(0, 2.4 * (Math.sin(lx * 0.045 + Math.sin(lz * 0.021) * 2.2) + 0.6 * Math.sin(lz * 0.06 + lx * 0.017)) + 1.2);
      return advEdge(R, lx, lz) * 0.8 + dune * m + 16 * gauss2(lx, lz, -200, 190, 30);
    };
    advTerrain(R, { map: TEX.sand, step: 3, color: (c, lx, lz, y) => { c.set('#fff2d6').lerp(_tc.set('#e0b070'), clamp(advNoise(lx, lz) * 0.4 + 0.3, 0, 1)); if (y > 25) c.lerp(_tc.set('#c8643c'), clamp((y - 25) / 20, 0, 0.8)); } });
    const roadM = stdMat('#e8cf9c', { map: TEX.gravel, roughness: 1 }); roads.forEach(r => advPath(R, r, 6, roadM, '#d9b77a'));
    advStation(R, 40, { name: 'Bahnhof Wüste', wall: '#f3d29a', roof: '#c8643c', c1: '#ff8c2a', c2: '#2f9bff', rock: '#c8936a' });
    const sandstone = stdMat('#d6aa62', { flatShading: true, roughness: 1 }), red = stdMat('#c8643c', { flatShading: true, roughness: 1 });
    // Pyramiden
    [[-150, 60, 42, 40], [-108, 102, 17, 16], [-192, 104, 13, 12]].forEach(([x, z, r, h], i) => { const p = mesh(new THREE.ConeGeometry(r, h, 4), sandstone, World.scene, X(x), h / 2, z); p.rotation.y = Math.PI / 4; const hs = r * 0.69; addCol(X(x) - hs, z - hs, X(x) + hs, z + hs); advMapRect(R, X(x) - hs, z - hs, X(x) + hs, z + hs, '#d9b060');
      if (i === 0) { const tip = mesh(new THREE.ConeGeometry(3.2, 3, 4), stdMat('#ffd23f', { metalness: 0.7, roughness: 0.3 }), World.scene, X(x), h - 1.2, z); tip.rotation.y = Math.PI / 4; } });
    for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(0.6, 1, 10, 4), sandstone, World.scene, X(-150 + s * 10), 5, 26).rotation.y = Math.PI / 4; advCol(X(-150 + s * 10), 26, 1); }
    advBlockC(R, X(-150), 60, 50); advBlockC(R, X(-108), 102, 16); advBlockC(R, X(-192), 104, 14);
    // Oase
    { const O = { x: X(60), z: -40 }; const gr = mesh(new THREE.CircleGeometry(26, 32), stdMat('#ffffff', { map: TEX.grass }), World.scene, O.x, 0.025, O.z, false); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true;
      advWater(O.x, O.z, 13, { color: '#6fd8e8' }); advMapCircle(R, O.x, O.z, 26, '#8fd46f'); advMapCircle(R, O.x, O.z, 13, '#6fc3ff');
      const pl = []; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28 + rand(0.2), r = rand(16, 23); pl.push({ x: O.x + Math.cos(a) * r, y: 0, z: O.z + Math.sin(a) * r, s: rand(0.9, 1.3), ry: rand(6.28) }); advCol(pl[i].x, pl[i].z, 0.4); } advInst(GEO.palm(), VMAT, pl);
      [['#e63946', 22, 6], ['#2f9bff', 18, 14], ['#ffd23f', -20, 12]].forEach(([c, dx, dz]) => { const t = mesh(new THREE.ConeGeometry(2.6, 3.2, 6), stdMat(c, { flatShading: true }), World.scene, O.x + dx, 1.6, O.z + dz); advCol(t.position.x, t.position.z, 2.4); });
      for (let i = 0; i < 60; i++) { const a = rand(6.28), r = rand(13.5, 24); addFlower(O.x + Math.cos(a) * r, 0, O.z + Math.sin(a) * r, pick(['#ff3d8f', '#ffffff', '#ffcf1f']), rand(1.2, 1.6)); }
      advBlockC(R, O.x, O.z, 26); Adv.critter(R, 'kamel', O.x - 18, O.z - 10, { r: 3, sp: 0.4 }); }
    // Basar
    { const B = { x: X(120), z: -150 }; flat(B.x - 22, B.z - 18, B.x + 22, B.z + 18, stdMat('#ffffff', { map: TEX.concrete }), 0.03, 3);
      const hc = ['#f3e2c0', '#ffd6a0', '#f7cfae', '#e8d6b0'], domeC = ['#2f9bff', '#3cb84a', '#ffffff', '#ffd23f'];
      [[-30, -24], [-30, 0], [-30, 22], [30, -24], [30, 0], [30, 22], [0, -32], [0, 30]].forEach(([dx, dz], i) => { const w = 10, d = 9, x = B.x + dx, z = B.z + dz, h = rand(5, 8); bx(w, h, d, stdMat(hc[i % 4], { roughness: 1 }), x, h / 2, z, null); addCol(x - w / 2, z - d / 2, x + w / 2, z + d / 2); if (i % 2 === 0) mesh(new THREE.SphereGeometry(2.6, 14, 8, 0, 6.3, 0, 1.6), stdMat(domeC[i % 4], { metalness: 0.3 }), World.scene, x, h, z);
        bx(1.4, 2.3, 0.1, stdMat('#6b4220'), x - Math.sign(dx) * (w / 2 + 0.01) * (Math.abs(dx) > 5 ? 1 : 0), 1.15, z - (Math.abs(dx) > 5 ? 0 : Math.sign(dz) * (d / 2 + 0.01)), null).rotation.y = Math.abs(dx) > 5 ? Math.PI / 2 : 0; advMapRect(R, x - w / 2, z - d / 2, x + w / 2, z + d / 2, hc[i % 4]); });
      const awn = ['#e63946', '#9b5cff', '#ff8c2a', '#18c6b5', '#ff5fa2'];
      for (let i = 0; i < 5; i++) { const x = B.x - 12 + i * 6, z = B.z + (i % 2 ? 6 : -6), st = new THREE.Group(); st.position.set(x, 0, z); World.scene.add(st);
        bx(2.6, 0.9, 1.2, stdMat('#c08a50', { map: TEX.planks }), 0, 0.45, 0, st); for (const sx of [-1.25, 1.25]) for (const sz of [-0.55, 0.55]) bx(0.08, 2.4, 0.08, stdMat('#6b4220'), sx, 1.2, sz, st);
        const a = mesh(new THREE.BoxGeometry(3, 0.06, 1.8), new THREE.MeshStandardMaterial({ map: stripeTexture(awn[i]) }), st, 0, 2.4, 0); a.rotation.x = 0.15;
        for (let k = 0; k < 8; k++) mesh(new THREE.SphereGeometry(0.12, 8, 6), stdMat(pick(['#e63946', '#ff8c2a', '#ffd23f', '#8a4b22'])), st, -1 + (k % 4) * 0.6, 1.0, -0.3 + Math.floor(k / 4) * 0.5, false); addCol(x - 1.3, z - 0.6, x + 1.3, z + 0.6); }
      for (let i = 0; i < 6; i++) { const c = mkCanvas(64, 64), x2 = c.getContext('2d'); x2.fillStyle = pick(awn); x2.fillRect(0, 0, 64, 64); x2.strokeStyle = '#ffd23f'; x2.lineWidth = 4; x2.strokeRect(6, 6, 52, 52); x2.fillStyle = '#ffffff'; x2.beginPath(); x2.arc(32, 32, 10, 0, 7); x2.fill();
        const cp = mesh(new THREE.PlaneGeometry(2.4, 3.4), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c) }), World.scene, B.x - 15 + i * 6, 0.045, B.z, false); cp.rotation.x = -Math.PI / 2; }
      advBlock(R, B.x - 40, B.z - 40, B.x + 40, B.z + 40); R.basar = B; for (let i = 0; i < 8; i++) Adv.addWalker(R, [V(B.x - 15, B.z - 10), V(B.x + 15, B.z - 10), V(B.x, B.z + 12), V(B.x - 10, B.z + 12), V(B.x + 12, B.z), V(B.x - 18, B.z)], i % 2 === 0); }
    // Felsbogen & Tafelberge
    { const F = { x: X(180), z: 120 }; for (const s of [-1, 1]) { bx(6, 15, 6, red, F.x + s * 7, 7.5, F.z, null); addCol(F.x + s * 7 - 3, F.z - 3, F.x + s * 7 + 3, F.z + 3); } bx(21, 4.5, 6.5, red, F.x, 16.5, F.z, null);
      [[215, 150, 14, 18], [150, 190, 10, 12], [230, 80, 9, 14]].forEach(([x, z, r, h]) => { mesh(new THREE.CylinderGeometry(r, r * 1.2, h, 7), red, World.scene, X(x), h / 2, z); advCol(X(x), z, r * 1.1); advMapCircle(R, X(x), z, r, '#c8643c'); }); advBlockC(R, F.x, F.z, 16); advMapRect(R, F.x - 10, F.z - 3, F.x + 10, F.z + 3, '#c8643c'); }
    // Karawane
    { const path = makePath(roundedRectPts(X(-28), 150, X(28), 190, 14).map(p => [p[0], p[1]]), true); advMapLine(R, path.pts.map(p => [p.x, p.z]), '#d9b77a', 3);
      for (let i = 0; i < 5; i++) { const c = Adv.critter(R, 'kamel', path.pts[0].x, path.pts[0].z, { mode: 'loop', sp: 1.1 }); c.userData.path = path; c.userData.a = -i * 4.5; } advBlockC(R, X(0), 170, 30); }
    // Kaktusgarten mit Erdmännchen
    { const K = { x: X(-120), z: -120 }, list = []; for (let i = 0; i < 46; i++) { const a = rand(6.28), r = Math.sqrt(Math.random()) * 18; const x = K.x + Math.cos(a) * r, z = K.z + Math.sin(a) * r; if (distToPolyline(x, z, (R.lines[6] || R.lines[0]).pts) < 4) continue; list.push({ x, y: 0, z, s: rand(0.6, 1.4), ry: rand(6.28) }); advCol(x, z, 0.45); }
      advInst(GEO.cactus(), VMAT, list); for (let i = 0; i < 7; i++) { const x = K.x + rand(-12, 12), z = K.z + rand(-12, 12); Adv.critter(R, 'erdmaennchen', x, z, { mode: 'pop', s: 1.6 }); const ho = mesh(new THREE.CircleGeometry(0.25, 10), stdMat('#8a6a3a'), World.scene, x, 0.05, z, false); ho.rotation.x = -Math.PI / 2; }
      advBlockC(R, K.x, K.z, 20); advMapCircle(R, K.x, K.z, 16, '#9ccf7a'); }
    // Dino-Skelett
    { const D = { x: X(-200), z: -20 }, bone = stdMat('#f4ecd8', { roughness: 0.8 }), g = new THREE.Group(); g.position.set(D.x, -0.3, D.z); g.rotation.y = 0.5; World.scene.add(g);
      for (let i = 0; i < 16; i++) { const t = i / 15; mesh(new THREE.SphereGeometry(0.35 - t * 0.15, 8, 6), bone, g, 0, 2.4 + Math.sin(t * Math.PI) * 1.2 - t * 1.5, -6 + i * 0.9); }
      for (let i = 0; i < 7; i++) { const rib = mesh(new THREE.TorusGeometry(1.3 - Math.abs(i - 3) * 0.12, 0.09, 6, 14, Math.PI), bone, g, 0, 2.6, -3 + i * 0.75); rib.rotation.y = Math.PI / 2; rib.rotation.z = Math.PI; }
      const sk = bx(1.1, 0.9, 1.8, bone, 0, 2.4, 9.5, g); bx(0.9, 0.25, 1.5, bone, 0, 1.75, 9.7, g); for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.14, 6, 5), stdMat('#3a2a1a'), g, s * 0.5, 2.6, 9.8, false);
      for (const [x, z] of [[-1, -2], [1, -2], [-1, 2.5], [1, 2.5]]) mesh(new THREE.CylinderGeometry(0.15, 0.2, 2.4, 6), bone, g, x, 1.1, z); addCol(D.x - 5, D.z - 7, D.x + 5, D.z + 7); advBlockC(R, D.x, D.z, 14); }
    // Sternwarte
    { const T = { x: X(210), z: -60 }; mesh(new THREE.CylinderGeometry(3, 3.6, 16, 14), stdMat('#f3e2c0'), World.scene, T.x, 8, T.z); mesh(new THREE.SphereGeometry(3.3, 16, 10, 0, 6.3, 0, 1.6), stdMat('#ffffff', { metalness: 0.4, roughness: 0.3 }), World.scene, T.x, 16, T.z);
      const tel = mesh(new THREE.CylinderGeometry(0.4, 0.6, 4, 10), stdMat('#3a3a48', { metalness: 0.6 }), World.scene, T.x + 1.5, 18.6, T.z); tel.rotation.z = -0.9; bx(1.4, 2.4, 0.2, stdMat('#6b4220'), T.x, 1.2, T.z + 3.55, null); advCol(T.x, T.z, 3.8); advBlockC(R, T.x, T.z, 10); advMapCircle(R, T.x, T.z, 4, '#ffffff'); }
    // Höchste Düne mit Fahne & Brunnen
    { const x = X(-200), z = 190, y = World.groundY(x, z); mesh(new THREE.CylinderGeometry(0.06, 0.06, 5, 6), stdMat('#ffffff'), World.scene, x, y + 2.5, z); const fl = mesh(new THREE.PlaneGeometry(1.8, 1.1), stdMat('#ff5fa2', { side: THREE.DoubleSide }), World.scene, x + 0.9, y + 4.4, z, false); Adv.anims.wueste = Adv.anims.wueste || []; Adv.anims.wueste.push((dt, t) => { fl.rotation.y = Math.sin(t * 2.5) * 0.3; }); advMapIcon(R, '🚩', x, z); }
    { const W = { x: X(-30), z: 40 }, g = new THREE.Group(); g.position.set(W.x, 0, W.z); World.scene.add(g); mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.9, 16), stdMat('#c9b48a', { map: TEX.concrete }), g, 0, 0.45, 0); const wt = mesh(new THREE.CircleGeometry(1.2, 16), stdMat('#ffffff', { map: TEX.water }), g, 0, 0.85, 0, false); wt.rotation.x = -Math.PI / 2;
      for (const s of [-1, 1]) bx(0.15, 2.4, 0.15, stdMat('#8b5a2b'), s * 1.2, 1.6, 0, g); gableRoof(g, -1.6, -1, 1.6, 1, 2.8, 0.9, '#c8643c', stdMat('#8b5a2b'), 'x'); advCol(W.x, W.z, 1.6); advBlockC(R, W.x, W.z, 6); advMapCircle(R, W.x, W.z, 2, '#6fc3ff'); }
    // Pflanzen & Geier
    advForest(R, 90, [{ geo: GEO.cactus, w: 3, s: [0.6, 1.3], col: 0.45 }, { geo: GEO.palm, w: 1, s: [0.8, 1.1], col: 0.35 }], { pad: 4 });
    for (let i = 0; i < 3; i++) Adv.critter(R, 'geier', X(rand(-150, 150)), rand(-150, 150), { mode: 'fly', r: rand(25, 45), sp: rand(4, 6), y: rand(28, 36), s: 3 });
  },
  update() { Game.weather.type = 'sonne'; Game.weather.t = 300; Game.rain.visible = false; },
  actions(add, near, fp) {
    const R = REGIONS.wueste, cam = (R.crit || []).find(c => c.userData.kind === 'kamel' && dist2(c.position.x, c.position.z, fp.x, fp.z) < 4.5);
    if (cam) add('🐪', 'Kamel streicheln', () => { Game.hearts({ head: cam }); UI.sfx('nicker'); UI.toast('🐪 Das Kamel brummelt zufrieden. Es mag dich!'); if (!Game.f.kamel) { Game.f.kamel = true; Game.stars(1, 'Ein Kamel gestreichelt!'); } });
    if (R.basar && near(V(R.basar.x, R.basar.z), 26)) add('🧿', 'Andenken kaufen (3 🪙)', () => Adv.souvenir('wueste'), 'pink');
    if (near(V(R.cx - 30, 40), 5) && (Game.hs.where === 'led' || Game.hs.where === 'ridden')) add('💧', `${Game.horse.look.name} Wasser geben`, () => { Game.horseLove(Game.horse, 'treat', true); UI.toast('💧 Ahh, kühles Wasser aus dem Brunnen!'); });
  },
};
Adv.souvenir = function (where) {
  const cd = Adv.cd(); if (cd.money < 3) { UI.toast('Du hast nicht genug Taler. 🪙 Verdiene welche auf deinem eigenen Ponyhof (🏆 unten links)!', 4500); return; }
  const list = { wueste: ['🧿 Glücksauge', '🏺 kleine Vase', '🪔 Wunderlampe', '🐪 Plüsch-Kamel', '🧣 Seidentuch'], stadt: ['🗽 Mini-Statue', '🎈 Luftballon', '🧸 Teddy', '🎡 Riesenrad-Schneekugel', '🍭 Riesenlolli'], eis: ['❄️ Schneekugel', '🐧 Plüsch-Pinguin', '🧤 Handschuhe', '🧊 Glitzer-Eiskristall'] }[where];
  const s = pick(list); cd.money -= 3; const p = Game.p; (p.souv = p.souv || []).push(s); UI.sfx('star'); UI.flash(s); UI.toast(`Du hast jetzt: <b>${s}</b>! (${p.souv.length} Andenken gesammelt)`); Game.save();
};

// ======================= 🏙️ GROSSE STADT =======================
Adv.SPOTS.stadt = [
  { id: 'denkmal', icon: '🐴', name: 'Das goldene Pferd', x: 0, z: 0, r: 14, y: 11, text: 'Mitten auf dem großen Platz steht ein goldenes Pferd. Es ist das Wahrzeichen der Stadt!' },
  { id: 'riesenrad', icon: '🎡', name: 'Das Riesenrad', x: 80, z: 80, r: 20, y: 46, text: 'Ein riesiges Riesenrad! Du kannst sogar einsteigen und mitfahren.' },
  { id: 'turm', icon: '🏙️', name: 'Der Himmelsturm', x: -80, z: -80, r: 26, y: 118, text: 'Das höchste Haus der Stadt! Ganz oben blinkt ein rotes Licht für die Flugzeuge.' },
  { id: 'park', icon: '🌳', name: 'Der Stadtpark', x: -160, z: 80, r: 22, text: 'Ein grüner Park mitten in der Stadt, mit Teich, Enten und Bäumen.' },
  { id: 'hafen', icon: '⚓', name: 'Der Hafen', x: 40, z: 210, r: 18, text: 'Am Hafen schaukeln die Boote im Wasser. Es riecht nach Meer!' },
  { id: 'leuchtturm', icon: '🗼', name: 'Der Leuchtturm', x: 200, z: 212, r: 16, y: 26, text: 'Der rot-weiße Leuchtturm zeigt den Schiffen nachts den Weg.' },
  { id: 'kino', icon: '🎬', name: 'Das Kino', x: 160, z: -80, r: 22, text: 'Im Kino läuft heute ein Film über ein mutiges Pony!' },
  { id: 'eis', icon: '🍦', name: 'Die Riesen-Eisdiele', x: -80, z: 160, r: 20, y: 14, text: 'Auf dem Dach steht eine riesige Eiswaffel. Hier gibt es das beste Eis der Stadt!' },
  { id: 'stadion', icon: '🏟️', name: 'Das Reitstadion', x: -160, z: -160, r: 26, text: 'Im großen Reitstadion finden Turniere statt. Reite mal eine Runde!' },
  { id: 'spielplatz', icon: '🛝', name: 'Der Spielplatz', x: 160, z: 0, r: 20, text: 'Rutsche, Schaukeln und ein Klettergerüst – ein toller Spielplatz!' },
];
// Dachgärten auf den Hochhäusern: Gras, Bäumchen, Blumenbeete, Sonnenschirme, Geländer
Adv.roofGardens = function (R, list) {
  const plate = [], rail = [], grass = [], trees = [], bushes = [], beds = [], umb = [], poles = [], pool = [];
  list.forEach(b => { const w = b.sx, h = b.sy, x = b.x, z = b.z, i = w / 2 - 0.6;
    plate.push({ x, y: h, z, sx: w + 0.6, sy: 0.4, sz: w + 0.6, c: '#f2eee6' });
    for (const [dx, dz, sx, sz] of [[0, -i - 0.4, w + 0.6, 0.12], [0, i + 0.4, w + 0.6, 0.12], [-i - 0.4, 0, 0.12, w + 0.6], [i + 0.4, 0, 0.12, w + 0.6]]) rail.push({ x: x + dx, y: h + 0.4, z: z + dz, sx, sy: 1, sz });
    grass.push({ x, y: h + 0.4, z, sx: w - 1.6, sy: 0.12, sz: w - 1.6, c: pick(['#7ccf5a', '#8fd86a', '#6fc455']) });
    const n = Math.floor(rand(3, 6)); for (let k = 0; k < n; k++) trees.push({ x: x + rand(-i + 1.5, i - 1.5), y: h + 0.4, z: z + rand(-i + 1.5, i - 1.5), s: rand(0.35, 0.55), ry: rand(6.28) });
    for (let k = 0; k < 6; k++) bushes.push({ x: x + rand(-i + 1, i - 1), y: h + 0.45, z: z + (k % 2 ? i - 1 : -i + 1), s: rand(0.5, 0.8), ry: rand(6.28) });
    for (let k = 0; k < 3; k++) beds.push({ x: x + rand(-i + 2, i - 2), y: h + 0.55, z: z + rand(-i + 2, i - 2), sx: rand(2, 3.5), sy: 1, sz: 1.2, ry: rand(3), c: pick(['#ff3d8f', '#ffcf1f', '#9b5cff', '#ff7a14', '#ff5f5f', '#ffffff']) });
    if (Math.random() < 0.6) { const ux = x + rand(-i + 2, i - 2), uz = z + rand(-i + 2, i - 2); umb.push({ x: ux, y: h + 2.4, z: uz, s: 1, c: pick(['#ff5fa2', '#ffd23f', '#2f9bff', '#3cd65a']) }); poles.push({ x: ux, y: h + 0.4, z: uz, s: 1 }); }
    if (Math.random() < 0.25) pool.push({ x: x + rand(-2, 2), y: h + 0.5, z: z + rand(-2, 2), sx: 5, sy: 1, sz: 3.2 }); });
  advInst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), stdMat('#ffffff', { roughness: 0.8 }), plate);
  advInst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), stdMat('#ffffff', { metalness: 0.3, roughness: 0.4 }), rail, false);
  advInst(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), stdMat('#ffffff', { map: TEX.grass, roughness: 1 }), grass, false);
  advInst(GEO.round(), VMAT, trees); advInst(GEO.bush(), VMAT, bushes, false);
  advInst(new THREE.BoxGeometry(1, 0.25, 1), stdMat('#ffffff', { roughness: 0.9 }), beds, false);
  advInst(new THREE.ConeGeometry(1.4, 0.6, 12), stdMat('#ffffff', { roughness: 0.6 }), umb, false);
  advInst(new THREE.CylinderGeometry(0.04, 0.04, 2.1, 6).translate(0, 1.05, 0), stdMat('#888888'), poles, false);
  advInst(new THREE.BoxGeometry(1, 0.08, 1), stdMat('#5ab8e8', { roughness: 0.05, metalness: 0.3, emissive: '#1a5a8a', emissiveIntensity: 0.2 }), pool, false);
  // bunte Markisen unten an den Häusern
  const aw = []; list.forEach(b => { const hw = b.sx / 2; [[0, hw, 0], [hw, 0, Math.PI / 2], [0, -hw, Math.PI], [-hw, 0, -Math.PI / 2]].forEach(([dx, dz, ry]) => { if (Math.random() < 0.55) aw.push({ x: b.x + dx, y: 3.2, z: b.z + dz, sx: b.sx * rand(0.3, 0.6), sy: 1, sz: 1, ry, c: pick(['#ff5fa2', '#ffd23f', '#3cd65a', '#2f9bff', '#ff8c2a', '#9b5cff']) }); }); });
  advInst(new THREE.BoxGeometry(1, 0.1, 1.8).rotateX(0.35).translate(0, 0, 0.85), stdMat('#ffffff', { map: stripeTexture('#c8c8c8'), roughness: 0.7 }), aw, false);
};
Adv.WORLD.stadt = {
  tint: { top: '#5aa8ff', bottom: '#dfe8f2', far: 340, near: 90, k: 0.5 },
  build(R) {
    const X = lx => R.cx + lx;
    R.h = (lx, lz) => advEdge(R, lx, lz) * (lz > 200 ? 0 : 1);
    advTerrain(R, { map: TEX.concrete, color: (c, lx, lz, y) => { c.set('#e4e0d8'); if (y > 1) c.lerp(_tc.set('#7aa86a'), clamp(y / 15, 0, 1)); } });
    advStation(R, 0, { name: 'Hauptbahnhof', wall: '#d6ecff', roof: '#5b6b8a', c1: '#2f7dff', c2: '#e63946', rock: '#9a9aa8' });
    const road = stdMat('#6a6d78', { map: TEX.concrete, roughness: 0.9 }), lines = [-200, -120, -40, 40, 120, 200];
    lines.forEach(v => { flat(X(v - 7), -205, X(v + 7), 200, road, 0.03, 4, false); flat(X(-205), v - 7, X(205), v + 7, road, 0.031, 4, false); advMapRect(R, X(v - 7), -205, X(v + 7), 200, '#8a8d96'); advMapRect(R, X(-205), v - 7, X(205), v + 7, '#8a8d96'); });
    flat(X(-205), -213, X(205), -199, road, 0.032, 4, false); advMapRect(R, X(-205), -213, X(205), -199, '#8a8d96'); flat(X(-4), -224, X(4), -213, stdMat('#ffffff', { map: TEX.concrete }), 0.034);
    const dash = []; lines.forEach(v => { for (let t = -200; t < 200; t += 6) { dash.push({ x: X(v), y: 0.05, z: t, sx: 0.25, sy: 1, sz: 2.4 }); dash.push({ x: X(t), y: 0.05, z: v, sx: 2.4, sy: 1, sz: 0.25 }); } }); advInst(new THREE.BoxGeometry(1, 0.02, 1), stdMat('#ffffff'), dash, false);
    lines.forEach(v => lines.forEach(w => { const zc = []; for (let k = -2; k <= 2; k++) zc.push({ x: X(v + k * 1.8), y: 0.052, z: w - 9, sx: 1, sy: 1, sz: 1 }); advInst(new THREE.BoxGeometry(0.9, 0.02, 2.6), stdMat('#ffffff'), zc, false); }));
    // Meer & Hafen
    const sea = waterMat(30, '#5ab8e8'); const sp = mesh(new THREE.PlaneGeometry(900, 260), sea, World.scene, R.cx, 0.04, 330, false); sp.rotation.x = -Math.PI / 2; Adv.waterRects.push({ x1: X(-450), z1: 206, x2: X(450), z2: 460 }); advMapRect(R, X(-300), 206, X(300), 300, '#5ab8e8');
    flat(X(-205), 196, X(205), 206, stdMat('#ffffff', { map: TEX.planks }), 0.033, 3, false); advMapRect(R, X(-205), 196, X(205), 206, '#c49c70');
    Adv.anims.stadt = Adv.anims.stadt || []; Adv.anims.stadt.push((dt, t) => { sea.map.offset.set(t * 0.01, t * 0.006); });
    // Häuserblöcke
    const centers = [-160, -80, 0, 80, 160], special = { '0,0': 1, '80,80': 1, '-80,-80': 1, '-160,80': 1, '160,-80': 1, '-80,160': 1, '-160,-160': 1, '160,0': 1, '0,-160': 1 };
    const wc = mkCanvas(128, 256), wx = wc.getContext('2d'); wx.fillStyle = '#ffffff'; wx.fillRect(0, 0, 128, 256);
    const fcs = ['#ff3d8f', '#ffcf1f', '#ff7a14', '#9b5cff', '#ff2a2a', '#ffffff'];
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const x = 14 + i * 60, y = 14 + j * 60;
      wx.fillStyle = '#ffffff'; wx.fillRect(x - 4, y - 4, 44, 48); wx.fillStyle = Math.random() < 0.3 ? '#ffe9a8' : '#9cd2ff'; wx.fillRect(x, y, 36, 40);
      wx.fillStyle = 'rgba(255,255,255,.55)'; wx.fillRect(x + 4, y + 4, 8, 14); wx.fillStyle = '#ffffff'; wx.fillRect(x + 16, y, 4, 40); wx.fillRect(x, y + 18, 36, 4);
      if (Math.random() < 0.6) { const sc = pick(['#3cb84a', '#2f7dff', '#ff8c2a', '#e63946']); wx.fillStyle = sc; wx.fillRect(x - 12, y - 2, 9, 44); wx.fillRect(x + 39, y - 2, 9, 44); }
      if (Math.random() < 0.7) { wx.fillStyle = '#8a5a2a'; wx.fillRect(x - 4, y + 42, 44, 7); for (let f = 0; f < 7; f++) { wx.fillStyle = pick(fcs); wx.beginPath(); wx.arc(x - 1 + f * 6.3, y + 40, 4, 0, 7); wx.fill(); } wx.fillStyle = '#3c9a3a'; for (let f = 0; f < 6; f++) wx.fillRect(x + 1 + f * 6.3, y + 41, 3, 3); } }
    const wtex = canvasTexture(wc); const cls = [[10, 3], [22, 6], [40, 10]].map(([h, rep]) => { const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0); scaleUV(g, 6, rep); return { h, geo: g, list: [] }; });
    const pastel = ['#ffc2d4', '#ffe98a', '#c4f0b8', '#bfe0ff', '#ffd1a3', '#e2c8ff', '#ffb8b8', '#b8f0e6', '#fff4dc', '#b8c8ff', '#ffcfe9', '#d4f7a8'];
    centers.forEach(cx => centers.forEach(cz => { if (special[cx + ',' + cz]) return; [[-16, -16], [16, -16], [-16, 16], [16, 16]].forEach(([dx, dz]) => { if (cz === 160 && dz > 0 && Math.random() < 0.5) return; const k = Math.random() < 0.35 ? 0 : Math.random() < 0.6 ? 1 : 2, C2 = cls[k], h = C2.h * rand(0.8, 1.2), w = rand(22, 28), x = X(cx + dx), z = cz + dz;
      C2.list.push({ x, y: 0, z, sx: w, sy: h, sz: w, c: pick(pastel) }); addCol(x - w / 2, z - w / 2, x + w / 2, z + w / 2); advMapRect(R, x - w / 2, z - w / 2, x + w / 2, z + w / 2, '#b8a8c8'); }); }));
    cls.forEach(C2 => advInst(C2.geo, stdMat('#ffffff', { map: wtex, roughness: 0.7 }), C2.list));
    Adv.roofGardens(R, cls.flatMap(C2 => C2.list));
    // Bürgersteig-Bäume & Laternen
    const trees = []; lines.forEach(v => { for (let t = -190; t < 190; t += 22) { if (lines.some(w => Math.abs(t - w) < 12)) continue; for (const s of [-1, 1]) { const x = X(v + s * 9.5), z = t; trees.push({ x, y: 0, z, s: rand(0.7, 0.9), ry: rand(6.28) }); advCol(x, z, 0.3); } } }); advInst(GEO.round(), VMAT, trees);
    [[-40, -40], [40, -40], [-40, 40], [40, 40], [-120, 40], [120, -40]].forEach(([x, z]) => { const p = new THREE.Group(); p.position.set(X(x + 8), 0, z + 8); World.scene.add(p); mesh(new THREE.CylinderGeometry(0.1, 0.1, 4, 8), stdMat('#3a3a48'), p, 0, 2, 0); bx(0.5, 1.4, 0.4, stdMat('#26252b'), 0, 4.2, 0, p); [['#e63946', 4.65], ['#ffd23f', 4.2], ['#3cd65a', 3.75]].forEach(([c, y]) => mesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6 }), p, 0, y, 0.22, false)); });
    // Platz mit goldenem Pferd
    { flat(X(-32), -32, X(32), 32, stdMat('#ffffff', { map: TEX.concrete, color: '#f3e6d0' }), 0.035, 3); advMapRect(R, X(-32), -32, X(32), 32, '#f3e6d0');
      const ped = bx(6, 3, 8, stdMat('#e6e0f5', { roughness: 0.6 }), X(0), 1.5, 0, null); addCol(X(-3), -4, X(3), 4);
      const gh = new Horse(Object.assign(randomLook(false), { breed: 'hannoveraner' }), randomTack()); gh.group.position.set(X(0), 3, 0); gh.heading = 0.4; gh.group.rotation.y = 0.4; gh.group.scale.multiplyScalar(2.2); const gold = stdMat('#ffc933', { metalness: 0.25, roughness: 0.3, emissive: '#b07a10', emissiveIntensity: 0.35 }); gh.group.traverse(o => { if (o.isMesh) o.material = gold; }); gh.update(0.01); World.scene.add(gh.group); R.statue = gh;
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; const b = makeBench('#2f7dff'); b.position.set(X(Math.cos(a) * 14), 0, Math.sin(a) * 14); b.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); World.scene.add(b); }
      for (let i = 0; i < 10; i++) Adv.critter(R, 'taube', X(rand(-20, 20)), rand(-20, 20), { r: 8, sp: 0.8, hop: true });
      const ws = [V(X(-25), -25), V(X(25), -25), V(X(25), 25), V(X(-25), 25), V(X(0), -20), V(X(-20), 0), V(X(20), 0)]; for (let i = 0; i < 10; i++) Adv.addWalker(R, ws, i % 3 === 0); }
    // Riesenrad (Kirmes)
    { const F = { x: X(80), z: 80 }, g = new THREE.Group(); g.position.set(F.x, 24, F.z); World.scene.add(g); flat(X(48), 48, X(112), 112, stdMat('#ffffff', { map: TEX.concrete, color: '#ffe0f0' }), 0.035, 3); advMapRect(R, X(48), 48, X(112), 112, '#ffd1e4');
      const wheel = new THREE.Group(); g.add(wheel); const wm = stdMat('#ffffff', { metalness: 0.4 }); for (const s of [-1, 1]) { mesh(new THREE.TorusGeometry(19, 0.35, 8, 48), wm, wheel, 0, 0, s * 1.3, false); }
      for (let i = 0; i < 16; i++) { const sp2 = bx(0.25, 38, 0.25, wm, 0, 0, 0, wheel); sp2.rotation.z = i / 16 * Math.PI; }
      const gondolas = []; for (let i = 0; i < 12; i++) { const gg = new THREE.Group(); wheel.add(gg); const a = i / 12 * Math.PI * 2; gg.position.set(Math.cos(a) * 19, Math.sin(a) * 19, 0); const cab = new THREE.Group(); gg.add(cab); bx(2.2, 1.8, 2.2, stdMat(RAINBOW[i % 6]), 0, -1.6, 0, cab); bx(2.4, 0.2, 2.4, stdMat('#ffffff'), 0, -0.6, 0, cab); gondolas.push(cab); }
      for (const s of [-1, 1]) for (const t of [-1, 1]) { const leg = bx(0.6, 27, 0.6, stdMat('#9b5cff'), s * 6, -12, t * 2.2, g); leg.rotation.z = -s * 0.22; } addCol(F.x - 9, F.z - 3, F.x + 9, F.z + 3);
      const car = new THREE.Group(); car.position.set(X(60), 0, 100); World.scene.add(car); mesh(new THREE.CylinderGeometry(6, 6, 0.5, 24), stdMat('#ffd23f'), car, 0, 0.5, 0); mesh(new THREE.ConeGeometry(6.5, 3, 24), new THREE.MeshStandardMaterial({ map: stripeTexture('#ff5fa2') }), car, 0, 5.5, 0); mesh(new THREE.CylinderGeometry(0.4, 0.4, 4, 10), stdMat('#ffffff'), car, 0, 2.5, 0);
      const ponies = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, ph = new THREE.Group(); ph.position.set(Math.cos(a) * 4.5, 0, Math.sin(a) * 4.5); car.add(ph); mesh(new THREE.CylinderGeometry(0.06, 0.06, 4, 6), stdMat('#d8b45a', { metalness: 0.8 }), ph, 0, 2.3, 0); const pb = bx(0.5, 0.6, 1.4, stdMat(RAINBOW[i]), 0, 1.6, 0, ph); bx(0.3, 0.6, 0.3, stdMat(RAINBOW[i]), 0, 2.0, 0.7, ph).rotation.x = -0.4; ponies.push(ph); } advCol(X(60), 100, 6.5);
      R.ferris = { wheel, gondolas, g }; const H = gondolas[0];
      Adv.anims.stadt.push((dt, t) => { wheel.rotation.z += dt * 0.08; gondolas.forEach(c => c.rotation.z = -wheel.rotation.z); car.rotation.y += dt * 0.6; ponies.forEach((p, i) => p.position.y = Math.sin(t * 3 + i) * 0.35); });
      Adv.ferris = null; R.ride = { cab: H }; }
    // Himmelsturm
    { const T = { x: X(-80), z: -80 }; flat(X(-112), -112, X(-48), -48, stdMat('#ffffff', { map: TEX.concrete }), 0.035); mesh(new THREE.BoxGeometry(24, 110, 24), stdMat('#9fd0ff', { map: wtex, metalness: 0.4, roughness: 0.2 }), World.scene, T.x, 55, T.z); mesh(new THREE.BoxGeometry(16, 10, 16), stdMat('#7fb0e0', { metalness: 0.5, roughness: 0.2 }), World.scene, T.x, 115, T.z);
      mesh(new THREE.CylinderGeometry(0.3, 0.5, 18, 8), stdMat('#cccccc', { metalness: 0.8 }), World.scene, T.x, 129, T.z); const bl = mesh(new THREE.SphereGeometry(0.8, 10, 8), new THREE.MeshStandardMaterial({ color: '#ff3b3b', emissive: '#ff0000', emissiveIntensity: 1 }), World.scene, T.x, 138.5, T.z, false);
      Adv.anims.stadt.push((dt, t) => { bl.material.emissiveIntensity = Math.sin(t * 3) > 0 ? 1.5 : 0.1; }); addCol(T.x - 12, T.z - 12, T.x + 12, T.z + 12); advMapRect(R, T.x - 12, T.z - 12, T.x + 12, T.z + 12, '#5b8ad8'); }
    // Stadtpark
    { const Pk = { x: X(-160), z: 80 }; flat(Pk.x - 32, Pk.z - 32, Pk.x + 32, Pk.z + 32, stdMat('#ffffff', { map: TEX.grass }), 0.036, 4); advMapRect(R, Pk.x - 32, Pk.z - 32, Pk.x + 32, Pk.z + 32, '#8fd46f');
      advWater(Pk.x + 6, Pk.z + 4, 9); advMapCircle(R, Pk.x + 6, Pk.z + 4, 9, '#6fc3ff'); for (let i = 0; i < 4; i++) Adv.critter(R, 'taube', Pk.x + 6 + rand(-5, 5), Pk.z + 4 + rand(-5, 5), { color: '#ffffff', r: 5, sp: 0.4 });
      const pt = []; for (let i = 0; i < 26; i++) { const x = Pk.x + rand(-28, 28), z = Pk.z + rand(-28, 28); if (dist2(x, z, Pk.x + 6, Pk.z + 4) < 13) continue; pt.push({ x, y: 0, z, s: rand(0.8, 1.2), ry: rand(6.28) }); advCol(x, z, 0.3); } advInst(GEO.round(), VMAT, pt);
      for (let i = 0; i < 300; i++) addFlower(Pk.x + rand(-30, 30), 0.04, Pk.z + rand(-30, 30), pick(FLOWER_COLS), rand(1.2, 1.6));
      for (let i = 0; i < 6; i++) Adv.addWalker(R, [V(Pk.x - 20, Pk.z - 20), V(Pk.x + 20, Pk.z - 20), V(Pk.x - 20, Pk.z + 20), V(Pk.x + 22, Pk.z + 22), V(Pk.x - 8, Pk.z + 10)], i % 2); }
    // Kino
    { const K = { x: X(160), z: -80 }; bx(40, 12, 22, stdMat('#3a2a5a'), K.x, 6, K.z - 6, null); addCol(K.x - 20, K.z - 17, K.x + 20, K.z + 5); const ks = makeSign('🎬 KINO · Heute: Das mutige Pony', { posts: false, y: 0, w: 14, h: 2.2, font: 70, border: '#ffd23f', bg: '#1d1430', fg: '#ffd23f' }); ks.position.set(K.x, 9, K.z + 5.15); World.scene.add(ks);
      const bulbs = []; for (let i = 0; i < 24; i++) { const b = mesh(new THREE.SphereGeometry(0.15, 6, 5), new THREE.MeshStandardMaterial({ color: '#fff2a0', emissive: '#ffd23f', emissiveIntensity: 1 }), World.scene, K.x - 7.5 + i * 0.65, 10.3, K.z + 5.3, false); bulbs.push(b); }
      Adv.anims.stadt.push((dt, t) => bulbs.forEach((b, i) => b.material.emissiveIntensity = (Math.floor(t * 4) + i) % 3 === 0 ? 1.6 : 0.2)); advMapRect(R, K.x - 20, K.z - 17, K.x + 20, K.z + 5, '#3a2a5a'); }
    // Eisdiele
    { const E = { x: X(-80), z: 160 }; bx(18, 6, 14, stdMat('#ffd1e4'), E.x, 3, E.z - 4, null); addCol(E.x - 9, E.z - 11, E.x + 9, E.z + 3); mesh(new THREE.ConeGeometry(2.6, 6, 16), stdMat('#e8b060'), World.scene, E.x, 9.2, E.z - 4).rotation.x = Math.PI;
      [['#ff9cc7', 12.6], ['#fff6e0', 14.4], ['#8a4b22', 16]].forEach(([c, y]) => mesh(new THREE.SphereGeometry(2.4, 14, 10), stdMat(c), World.scene, E.x, y, E.z - 4)); mesh(new THREE.SphereGeometry(0.6, 10, 8), stdMat('#e63946'), World.scene, E.x, 18.2, E.z - 4);
      const es = makeSign('🍦 Eisdiele Riesenwaffel', { posts: false, y: 0, w: 6, h: 1, border: '#ff5fa2' }); es.position.set(E.x, 4.6, E.z + 3.1); World.scene.add(es); R.eis = V(E.x, E.z + 5);
      for (const dx of [-5, 5]) { mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 14), stdMat('#ffffff'), World.scene, E.x + dx, 0.75, E.z + 8); mesh(new THREE.ConeGeometry(1.4, 0.6, 12, 1, true), stdMat('#3cd65a', { side: THREE.DoubleSide }), World.scene, E.x + dx, 2.4, E.z + 8, false); mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 6), stdMat('#888'), World.scene, E.x + dx, 1.2, E.z + 8, false); advCol(E.x + dx, E.z + 8, 0.5); } advMapRect(R, E.x - 9, E.z - 11, E.x + 9, E.z + 3, '#ffd1e4'); }
    // Reitstadion
    { const S = { x: X(-160), z: -160 }; flat(S.x - 26, S.z - 18, S.x + 26, S.z + 18, stdMat('#ffffff', { map: TEX.sand }), 0.036, 4); fenceRect(S.x - 26, S.z - 18, S.x + 26, S.z + 18, { h: 1.2, rails: 3, gaps: { S: [[S.x - 3, S.x + 3]] } }); advMapRect(R, S.x - 32, S.z - 30, S.x + 32, S.z + 18, '#9aa6c8'); advMapRect(R, S.x - 26, S.z - 18, S.x + 26, S.z + 18, '#f0d29a');
      for (let k = 0; k < 4; k++) { bx(56, 1, 3, stdMat(k % 2 ? '#e63946' : '#ffffff'), S.x, 0.5 + k * 1, S.z - 20 - k * 3, null); } addCol(S.x - 28, S.z - 32, S.x + 28, S.z - 18.6);
      for (let i = 0; i < 10; i++) { const p = new Person(randomKid(i % 2 === 0)); p.group.position.set(S.x - 22 + i * 4.8, 1 + (i % 4), S.z - 21.5 - (i % 4) * 3); p.anim = 'sit'; World.scene.add(p.group); p.update(0.1); }
      [['steil', '#ff3b3b', -10, 0], ['oxer', '#2f7dff', 10, 0], ['kreuz', '#3cd65a', 0, -8], ['mauer', '#ff8c2a', 0, 8]].forEach(([k, c, dx, dz]) => { const j = makeJump(k, c, 3.2, 0.7); j.group.position.set(S.x + dx, 0, S.z + dz); j.group.rotation.y = dz ? 0 : Math.PI / 2; World.scene.add(j.group); });
      for (let i = 0; i < 6; i++) { const fx = S.x - 25 + i * 10; mesh(new THREE.CylinderGeometry(0.06, 0.06, 6, 6), stdMat('#ffffff'), World.scene, fx, 3, S.z - 33); mesh(new THREE.PlaneGeometry(1.4, 0.9), stdMat(RAINBOW[i], { side: THREE.DoubleSide }), World.scene, fx + 0.7, 5.5, S.z - 33, false); } }
    // Spielplatz
    { const Sp = { x: X(160), z: 0 }; flat(Sp.x - 30, Sp.z - 30, Sp.x + 30, Sp.z + 30, stdMat('#ffffff', { map: TEX.sand }), 0.036, 4); advMapRect(R, Sp.x - 30, Sp.z - 30, Sp.x + 30, Sp.z + 30, '#f0d29a');
      const sl = new THREE.Group(); sl.position.set(Sp.x - 8, 0, Sp.z); World.scene.add(sl); bx(2.4, 3, 2.4, stdMat('#ff5fa2'), 0, 1.5, 0, sl); const ramp = bx(1.4, 0.2, 6, stdMat('#ffd23f'), 0, 1.6, 4, sl); ramp.rotation.x = 0.5; mesh(new THREE.ConeGeometry(1.9, 1.6, 4), stdMat('#2f9bff'), sl, 0, 3.8, 0).rotation.y = Math.PI / 4; addCol(Sp.x - 9.3, Sp.z - 1.3, Sp.x - 6.7, Sp.z + 1.3);
      const sw = new THREE.Group(); sw.position.set(Sp.x + 10, 0, Sp.z - 6); World.scene.add(sw); for (const s of [-1, 1]) { const l = bx(0.15, 4.2, 0.15, stdMat('#3cb84a'), s * 3, 2, 0, sw); } bx(6.3, 0.2, 0.2, stdMat('#3cb84a'), 0, 4.1, 0, sw); const seats = []; for (const s of [-1.2, 1.2]) { const sg = new THREE.Group(); sg.position.set(s, 4, 0); sw.add(sg); for (const t of [-0.3, 0.3]) bx(0.03, 3, 0.03, stdMat('#888'), t, -1.5, 0, sg); bx(0.8, 0.08, 0.4, stdMat('#e63946'), 0, -3, 0, sg); seats.push(sg); }
      Adv.anims.stadt.push((dt, t) => seats.forEach((s, i) => s.rotation.x = Math.sin(t * 2 + i * 1.5) * 0.5));
      const ws = [V(Sp.x - 15, Sp.z - 10), V(Sp.x + 15, Sp.z + 10), V(Sp.x - 8, Sp.z + 6), V(Sp.x + 10, Sp.z - 3), V(Sp.x, Sp.z - 15)]; for (let i = 0; i < 7; i++) Adv.addWalker(R, ws, false); }
    // Hafen: Steg, Boote, Leuchtturm
    { const pl = stdMat('#a0703a', { map: TEX.planks }); bx(8, 0.4, 40, pl, X(40), 0.3, 225, null); for (let z = 208; z < 245; z += 4) for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(0.25, 0.25, 2, 8), stdMat('#6b4220'), World.scene, X(40 + s * 4), -0.2, z);
      Adv.waterRects.push({ x1: X(35.5), z1: 200, x2: X(44.5), z2: 245, solid: true }, { x1: X(191), z1: 200, x2: X(209), z2: 237, solid: true }); R.h = (lx, lz) => (lx > 35.5 && lx < 44.5 && lz > 205 && lz < 245) || (Math.hypot(lx - 200, lz - 228) < 9) || (lx > 196 && lx < 204 && lz > 205 && lz < 225) ? 0.5 : advEdge(R, lx, lz) * (lz > 200 ? 0 : 1);
      const boats = []; [[25, 222, '#e63946'], [55, 230, '#2f9bff'], [22, 240, '#ffd23f'], [100, 235, '#ffffff']].forEach(([x, z, c], i) => { const b = new THREE.Group(); b.position.set(X(x), 0, z); World.scene.add(b); bx(2.6, 1, 7, stdMat(c), 0, 0.4, 0, b); mesh(new THREE.ConeGeometry(1.3, 2, 4), stdMat(c), b, 0, 0.4, 4.4).rotation.x = Math.PI / 2; bx(2, 1.4, 2.4, stdMat('#ffffff'), 0, 1.6, -1, b); if (i === 3) { mesh(new THREE.CylinderGeometry(0.08, 0.08, 7, 6), stdMat('#ffffff'), b, 0, 4, 1); const sail = mesh(new THREE.PlaneGeometry(2.4, 5), stdMat('#ffffff', { side: THREE.DoubleSide }), b, 0, 4.5, 2.2, false); sail.rotation.y = Math.PI / 2; } boats.push(b); });
      Adv.anims.stadt.push((dt, t) => boats.forEach((b, i) => { b.position.y = Math.sin(t * 1.2 + i) * 0.2; b.rotation.z = Math.sin(t + i) * 0.05; }));
      for (let i = 0; i < 8; i++) { const c = bx(6, 2.6, 2.6, stdMat(pick(['#e63946', '#2f9bff', '#3cb84a', '#ff8c2a'])), X(-20 + (i % 4) * 6.4), 1.3 + Math.floor(i / 4) * 2.6, 200, null); } addCol(X(-23.2), 198.7, X(5), 201.3);
      const L = { x: X(200), z: 228 }; mesh(new THREE.CylinderGeometry(9, 10, 1, 16), stdMat('#9a96a8', { flatShading: true }), World.scene, L.x, 0.2, L.z); bx(8, 0.4, 22, pl, L.x, 0.3, 215, null);
      const lt = new THREE.Group(); lt.position.set(L.x, 0.5, L.z); World.scene.add(lt); for (let k = 0; k < 6; k++) mesh(new THREE.CylinderGeometry(2.4 - k * 0.2, 2.6 - k * 0.2, 3.4, 16), stdMat(k % 2 ? '#ffffff' : '#e63946'), lt, 0, 1.7 + k * 3.4, 0);
      mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.2, 12), stdMat('#fff6c0', { emissive: '#ffd23f', emissiveIntensity: 0.6, transparent: true, opacity: 0.9 }), lt, 0, 21.5, 0); mesh(new THREE.ConeGeometry(1.8, 2, 12), stdMat('#e63946'), lt, 0, 23.6, 0); addCol(L.x - 2.6, L.z - 2.6, L.x + 2.6, L.z + 2.6);
      const beam = mesh(new THREE.ConeGeometry(4, 40, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6c0', transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }), lt, 20, 21.5, 0, false); beam.rotation.z = Math.PI / 2; const beamG = new THREE.Group(); lt.add(beamG); beamG.position.y = 0; beamG.add(beam); beam.position.set(20, 21.5, 0);
      Adv.anims.stadt.push((dt) => { beamG.rotation.y += dt * 0.6; }); advMapCircle(R, L.x, L.z, 9, '#9a96a8'); advMapRect(R, X(36), 205, X(44), 245, '#c49c70'); }
    // Autos
    R.cars = []; [[-120, -120, 120, 120], [-40, -200, 200, 40], [-200, -40, 40, 200], [-120, -200, 120, -40]].forEach(([x1, z1, x2, z2], k) => { for (const lane of [-3, 3]) { const path = makePath([[X(x1 + lane), z1 + lane], [X(x2 - lane), z1 + lane], [X(x2 - lane), z2 - lane], [X(x1 + lane), z2 - lane]].map(p => p), true); if (lane > 0) path.pts.reverse(); const car = makeCar(pick(['#e63946', '#2f7dff', '#ffd23f', '#3cb84a', '#ff5fa2', '#ffffff', '#9b5cff'])); World.scene.add(car); R.cars.push({ car, path: lane > 0 ? makePath([[X(x1 + lane), z1 + lane], [X(x1 + lane), z2 - lane], [X(x2 - lane), z2 - lane], [X(x2 - lane), z1 + lane]], true) : path, s: rand(400), sp: rand(5, 7) }); } });
    // weitere Leute auf den Gehwegen
    const ws2 = []; lines.forEach(v => [-160, -80, 80, 160].forEach(t => ws2.push(V(X(v + 9.5), t), V(X(t), v + 9.5)))); for (let i = 0; i < 16; i++) Adv.addWalker(R, ws2, i % 2 === 0);
    centers.forEach(cx => centers.forEach(cz => { if (Math.random() < 0.3) return; const o = 30.5, ring = [V(X(cx - o), cz - o), V(X(cx + o), cz - o), V(X(cx + o), cz + o), V(X(cx - o), cz + o)]; const k = 1; for (let i = 0; i < k; i++) { const w = Adv.addWalker(R, ring, Math.random() < 0.5); const ww = R.walkers[R.walkers.length - 1]; ww.loop = true; ww.li = Math.floor(rand(4)); ww.dir = Math.random() < 0.5 ? 1 : 3; ww.target = ring[ww.li]; w.group.position.set(ring[(ww.li + 1) % 4].x, 0, ring[(ww.li + 1) % 4].z); } }));
    for (let i = 0; i < 6; i++) Adv.critter(R, 'papagei', X(rand(-150, 150)), rand(-150, 150), { mode: 'fly', color: '#e8e8f0', r: rand(20, 40), sp: rand(4, 6), y: rand(30, 45) });
  },
  update(dt, fp) {
    const R = REGIONS.stadt; (R.cars || []).forEach(c => { const q = c.path.at(c.s + 4); const blocked = dist2(q.x, q.z, fp.x, fp.z) < 5; if (!blocked) c.s += c.sp * dt; const p = c.path.at(c.s); c.car.position.set(p.x, 0, p.z); c.car.rotation.y += angDiff(c.car.rotation.y, p.h) * Math.min(1, dt * 8); });
  },
  actions(add, near, fp) {
    const R = REGIONS.stadt;
    if (near(V(R.cx + 80, 80), 14) && Game.player.mode === 'walk') add('🎡', 'Riesenrad fahren', () => Adv.ferrisStart(), 'pink');
    if (R.eis && near(R.eis, 7)) add('🍦', 'Riesen-Eis essen (2 🪙)', () => { const cd = Adv.cd(); if (cd.money < 2) { UI.toast('Du hast nicht genug Taler. 🪙 Verdiene welche auf deinem Ponyhof!'); return; } cd.money -= 2; Game.drink({ icon: '🍦', name: 'Erdbeer-Vanille-Schoko-Eis' }); if (!Game.f.stadtEis) { Game.f.stadtEis = true; Game.stars(1, 'Riesen-Eis!'); } }, 'pink');
    if (near(V(R.cx, 0), 30)) add('🧿', 'Andenken kaufen (3 🪙)', () => Adv.souvenir('stadt'));
    if (Game.player.mode === 'ride' && dist2(fp.x, fp.z, R.cx - 160, -160) < 24 && !Game.f.turnier) add('🏆', 'Eine Ehrenrunde im Stadion reiten', () => { Game.f.turnier = true; UI.flash('🏆 Applaus!'); Game.stars(3, 'Ehrenrunde im Reitstadion – die Leute jubeln!'); });
  },
};
Adv.ferrisStart = function () {
  const R = REGIONS.stadt, cab = R.ferris.gondolas[0], pl = Game.player; pl.mode = 'watch'; pl.person.group.visible = false; Adv.ferrisOn = true; let t = 0; UI.toast('🎡 Festhalten! Es geht hoch hinauf!'); UI._actSig = '';
  const look = V(R.cx, 0, 20), wp = new THREE.Vector3();
  Adv.ferris = dt => { if (!Adv.ferrisOn) return; t += dt; cab.getWorldPosition(wp); Game.watchCam = { cam: wp.clone().add(new THREE.Vector3(0, -0.6, 4)), look }; if (t > 45) { Adv.standUp(); if (!Game.f.ferris) { Game.f.ferris = true; Game.stars(2, 'Was für eine Aussicht vom Riesenrad!'); } } };
  Adv.ferrisStop = () => { Adv.ferrisOn = false; Adv.ferris = null; Adv.ferrisStop = null; pl.person.group.visible = true; };
};

// ======================= ❄️ EISWELT =======================
Adv.SPOTS.eis = [
  { id: 'palast', icon: '🏰', name: 'Der Eispalast', x: 0, z: 140, r: 26, y: 32, text: 'Ein Palast ganz aus Eis! Er glitzert in allen Farben.' },
  { id: 'iglu', icon: '🛖', name: 'Das Iglu-Dorf', x: -150, z: -60, r: 18, text: 'Kleine runde Iglus aus Schneeblöcken. Drinnen ist es erstaunlich warm!' },
  { id: 'pinguine', icon: '🐧', name: 'Die Pinguin-Kolonie', x: 140, z: -100, r: 20, text: 'Ganz viele Pinguine watscheln herum und springen ins eisige Wasser!' },
  { id: 'eisbaeren', icon: '🐻‍❄️', name: 'Die Eisbär-Familie', x: -190, z: 140, r: 20, text: 'Eine Eisbär-Mama mit ihren zwei Jungen. Sie sind ganz friedlich.' },
  { id: 'polarlicht', icon: '🌌', name: 'Der Polarlicht-Hügel', x: -60, z: -150, r: 14, y: 8, text: 'Von hier oben siehst du das Polarlicht am Himmel tanzen – grün und lila!' },
  { id: 'see', icon: '⛸️', name: 'Der zugefrorene See', x: 60, z: 20, r: 34, text: 'Der See ist ganz zugefroren. Lauf drauf – du rutschst wie auf Schlittschuhen!' },
  { id: 'wasserfall', icon: '🧊', name: 'Der gefrorene Wasserfall', x: 215, z: 40, r: 18, y: 22, text: 'Dieser Wasserfall ist mitten im Fallen zu Eis gefroren!' },
  { id: 'schneemann', icon: '⛄', name: 'Die Schneemann-Wiese', x: -90, z: 60, r: 16, text: 'Hier bauen alle Schneemänner. Bau doch auch einen!' },
  { id: 'rentiere', icon: '🦌', name: 'Die Rentier-Herde', x: 170, z: 190, r: 22, text: 'Rentiere mit großen Geweihen. Eins hat sogar eine rote Nase!' },
  { id: 'hoehle', icon: '💠', name: 'Die Kristall-Eishöhle', x: -215, z: -195, r: 16, y: 13, text: 'Eine Höhle aus blauem Eis, in der Kristalle leuchten!' },
];
Adv.WORLD.eis = {
  tint: { top: '#4d7fd6', bottom: '#e8f2ff', far: 270, near: 60, k: 0.75 },
  build(R) {
    const X = lx => R.cx + lx, iceM = new THREE.MeshStandardMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.78, roughness: 0.08, metalness: 0.1, emissive: '#6fb8ff', emissiveIntensity: 0.18 });
    const flats = [[0, 140, 34], [-150, -60, 24], [140, -100, 24], [60, 20, 42], [-90, 60, 20], [-215, -195, 18], [170, 190, 24]];
    const pathsL = [[[0, -222], [10, -150], [40, -60], [60, -18]], [[60, 58], [30, 100], [0, 112]], [[10, -150], [-60, -150]], [[40, -60], [-60, -60], [-130, -60]], [[40, -60], [120, -90]], [[60, 58], [-30, 60], [-75, 60]], [[22, 20], [-100, 20], [-180, 100], [-185, 125]], [[98, 20], [200, 40]], [[30, 100], [100, 150], [160, 180]], [[-130, -60], [-200, -140], [-212, -178]]];
    const pl = pathsL.map(p => smoothPts(p, 5));
    R.h = (lx, lz) => { let m = smooth01((lz + 200) / 20); for (const [x, z, r] of flats) { const d = Math.hypot(lx - x, lz - z); if (d < r + 20) m = Math.min(m, smooth01((d - r) / 20)); } if (m > 0) for (const p of pl) { const d = distToPolyline(lx, lz, p); if (d < 14) m = Math.min(m, smooth01((d - 3) / 11)); }
      return advEdge(R, lx, lz) * 1.2 + Math.max(0, advNoise(lx * 0.6, lz * 0.6) * 3.5 + 1) * m + 10 * gauss2(lx, lz, -60, -150, 16) + 22 * smooth01((26 - Math.hypot(lx - 228, lz - 48)) / 8); };
    advTerrain(R, { color: (c, lx, lz, y) => { c.set('#ffffff').lerp(_tc.set('#cfe0f5'), clamp(advNoise(lx * 1.5, lz * 1.5) * 0.5 + 0.4, 0, 1)); if (y > 30) c.lerp(_tc.set('#a9b8d8'), clamp((y - 30) / 30, 0, 0.6)); } });
    const snowPath = stdMat('#e2ecf8', { map: TEX.gravel, roughness: 1, color: '#eef4ff' }); pathsL.forEach(p => advPath(R, p, 5, snowPath, '#cfdcf0'));
    advStation(R, 0, { name: 'Bahnhof Eiswelt', wall: '#e8f4ff', roof: '#4d7fd6', c1: '#9b5cff', c2: '#ffffff', rock: '#c8d4e8' });
    // Zugefrorener See zum Rutschen
    { const L = { x: X(60), z: 20 }; const ice = mesh(new THREE.CircleGeometry(36, 48), new THREE.MeshStandardMaterial({ color: '#cfeaff', roughness: 0.05, metalness: 0.35, transparent: true, opacity: 0.95 }), World.scene, L.x, 0.05, L.z, false); ice.rotation.x = -Math.PI / 2; ice.receiveShadow = true; R.lake = { x: L.x, z: L.z, r: 35 }; advMapCircle(R, L.x, L.z, 36, '#bfe6ff'); advBlockC(R, L.x, L.z, 40);
      for (let i = 0; i < 6; i++) { const p = Adv.addWalker(R, Array.from({ length: 6 }, () => { const a = rand(6.28), r = rand(4, 28); return V(L.x + Math.cos(a) * r, L.z + Math.sin(a) * r); }), i % 2 === 0); } }
    // Eispalast
    { const P = { x: X(0), z: 140 }; const tower = (x, z, r, h) => { mesh(new THREE.CylinderGeometry(r, r * 1.1, h, 12), iceM, World.scene, x, h / 2, z); mesh(new THREE.ConeGeometry(r * 1.3, h * 0.45, 12), iceM, World.scene, x, h + h * 0.22, z); addCol(x - r, z - r, x + r, z + r); };
      tower(P.x, P.z, 6, 26); [[-14, -14], [14, -14], [-14, 14], [14, 14]].forEach(([dx, dz]) => tower(P.x + dx, P.z + dz, 3, 16));
      const wall = (x1, z1, x2, z2) => { const L = dist2(x1, z1, x2, z2), w = bx(L, 7, 1.4, iceM, (x1 + x2) / 2, 3.5, (z1 + z2) / 2, null); w.rotation.y = -Math.atan2(z2 - z1, x2 - x1); addCol(Math.min(x1, x2) - 0.7, Math.min(z1, z2) - 0.7, Math.max(x1, x2) + 0.7, Math.max(z1, z2) + 0.7); };
      wall(P.x - 14, P.z - 14, P.x - 4, P.z - 14); wall(P.x + 4, P.z - 14, P.x + 14, P.z - 14); wall(P.x - 14, P.z + 14, P.x + 14, P.z + 14); wall(P.x - 14, P.z - 14, P.x - 14, P.z + 14); wall(P.x + 14, P.z - 14, P.x + 14, P.z + 14);
      bx(8, 1.4, 1.6, iceM, P.x, 7.5, P.z - 14, null); const flake = new THREE.Group(); flake.position.set(P.x, 5, P.z - 8); World.scene.add(flake); for (let i = 0; i < 3; i++) bx(0.3, 4, 0.3, iceM, 0, 0, 0, flake).rotation.z = i * Math.PI / 3;
      Adv.anims.eis = Adv.anims.eis || []; Adv.anims.eis.push((dt, t) => { flake.rotation.y = t * 0.5; iceM.emissiveIntensity = 0.15 + Math.sin(t * 0.8) * 0.06; }); advMapRect(R, P.x - 14, P.z - 14, P.x + 14, P.z + 14, '#bfe6ff'); }
    // Iglu-Dorf
    { const I = { x: X(-150), z: -60 }, sm = stdMat('#ffffff', { roughness: 0.8 }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = I.x + Math.cos(a) * 12, z = I.z + Math.sin(a) * 12; const ig = mesh(new THREE.SphereGeometry(2.8, 16, 10, 0, 6.3, 0, 1.6), sm, World.scene, x, 0, z); bx(1.1, 1.4, 0.3, stdMat('#2a3a5a'), x - Math.cos(a) * 2.55, 0.7, z - Math.sin(a) * 2.55, null).rotation.y = Math.atan2(Math.cos(a), Math.sin(a)); advCol(x, z, 2.9); advMapCircle(R, x, z, 3, '#ffffff'); }
      const fire = mesh(new THREE.ConeGeometry(0.6, 1.2, 8), new THREE.MeshStandardMaterial({ color: '#ffb02e', emissive: '#ff8a00', emissiveIntensity: 1 }), World.scene, I.x, 0.6, I.z, false); Adv.anims.eis.push((dt, t) => { fire.scale.y = 1 + Math.sin(t * 12) * 0.2; }); advCol(I.x, I.z, 1);
      for (let i = 0; i < 5; i++) Adv.addWalker(R, [V(I.x + 6, I.z), V(I.x - 6, I.z), V(I.x, I.z + 6), V(I.x, I.z - 6)], i % 2 === 0); }
    // Pinguine am Wasserloch
    { const Pg = { x: X(140), z: -100 }; advWater(Pg.x, Pg.z, 9, { color: '#3a7ab8' }); advMapCircle(R, Pg.x, Pg.z, 9, '#3a7ab8'); for (let i = 0; i < 16; i++) { const a = rand(6.28), r = rand(10, 18); Adv.critter(R, 'pinguin', Pg.x + Math.cos(a) * r, Pg.z + Math.sin(a) * r, { r: 6, sp: 0.6, s: rand(0.8, 1.2) }); }
      for (let i = 0; i < 4; i++) { const a = rand(6.28); Adv.critter(R, 'robbe', Pg.x + Math.cos(a) * 11, Pg.z + Math.sin(a) * 11, { r: 1.5, sp: 0.2 }); } }
    // Eisbären
    { const B = { x: X(-190), z: 140 }; Adv.critter(R, 'eisbaer', B.x, B.z, { r: 10, sp: 0.6 }); for (let i = 0; i < 2; i++) Adv.critter(R, 'eisbaer', B.x + rand(-4, 4), B.z + rand(-4, 4), { r: 10, sp: 0.9, s: 0.55 }); advMapIcon(R, '🐾', B.x, B.z); }
    // Polarlicht-Hügel mit Bank
    { const x = X(-60), z = -150, y = World.groundY(x, z); const b = makeBench('#4d7fd6'); b.position.set(x, y, z); b.rotation.y = Math.PI; World.scene.add(b); advCol(x, z, 1); }
    // Polarlicht
    { const c = mkCanvas(256, 64), g2 = c.getContext('2d'), gr = g2.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(120,255,180,0)'); gr.addColorStop(0.5, 'rgba(120,255,180,0.9)'); gr.addColorStop(1, 'rgba(180,120,255,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 256, 64); const tx = new THREE.CanvasTexture(c);
      const bands = []; for (let i = 0; i < 4; i++) { const m = new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }); const geo = new THREE.PlaneGeometry(520, 70, 40, 1); const p = mesh(geo, m, World.scene, R.cx + rand(-60, 60), 150 + i * 18, -330 + i * 30, false); p.userData = { base: geo.attributes.position.array.slice(), ph: rand(6) }; bands.push(p); }
      Adv.anims.eis.push((dt, t) => { const eve = Game.p ? clamp((Game.p.clock - 16) / 3, 0.35, 1) : 0.5; bands.forEach(b => { const a = b.geometry.attributes.position, base = b.userData.base; for (let i = 0; i < a.count; i++) a.setZ(i, base[i * 3 + 2] + Math.sin(base[i * 3] * 0.02 + t * 0.6 + b.userData.ph) * 18); a.needsUpdate = true; b.material.opacity = (0.35 + 0.2 * Math.sin(t * 0.7 + b.userData.ph)) * eve; }); }); }
    // Gefrorener Wasserfall
    { const W = { x: X(212), z: 40 }; for (let i = 0; i < 18; i++) { const ic = mesh(new THREE.ConeGeometry(rand(0.6, 1.4), rand(6, 18), 8), iceM, World.scene, W.x + rand(4, 9), rand(10, 18), W.z + rand(-6, 6)); ic.rotation.x = Math.PI; } bx(3, 22, 12, iceM, X(220), 11, 40, null); advCol(X(214), 40, 6); advBlockC(R, W.x, W.z, 14); }
    // Schneemann-Wiese
    { const S = { x: X(-90), z: 60 }; R.snowField = S; for (let i = 0; i < 6; i++) Adv.snowman(S.x + rand(-12, 12), S.z + rand(-12, 12), rand(0.7, 1.3)); advMapIcon(R, '⛄', S.x, S.z); }
    // Rentiere
    { const Rn = { x: X(170), z: 190 }; for (let i = 0; i < 7; i++) Adv.critter(R, 'rentier', Rn.x + rand(-10, 10), Rn.z + rand(-10, 10), { r: 16, sp: 0.9, s: rand(0.9, 1.15) }); }
    // Kristall-Eishöhle
    { const H = { x: X(-215), z: -195 }; const m = mesh(new THREE.SphereGeometry(13, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), stdMat('#cfe0f5', { flatShading: true }), World.scene, H.x, -1, H.z); m.scale.y = 0.85; bx(5, 5, 0.3, stdMat('#1a2a48'), H.x, 2.4, H.z + 12.4, null); addCol(H.x - 13, H.z - 13, H.x + 13, H.z + 11);
      const crys = []; for (let i = 0; i < 14; i++) { const c = pick(['#7fd0ff', '#b892ff', '#7fffe8', '#ffffff']); const cr = mesh(new THREE.OctahedronGeometry(rand(0.3, 0.8), 0), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.9, roughness: 0.1 }), World.scene, H.x + rand(-5, 5), rand(0.3, 1.4), H.z + 13 + rand(0, 5)); cr.scale.y = 2.2; crys.push(cr); }
      Adv.anims.eis.push((dt, t) => crys.forEach((c, i) => c.material.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 2 + i))); }
    // Schneehasen & Tannen
    for (let i = 0; i < 6; i++) Adv.critter(R, 'hase', X(rand(-200, 200)), rand(-180, 180), { color: '#ffffff', r: 12, sp: 1.5, hop: true });
    advForest(R, 520, [{ geo: GEO.fir, w: 1, s: [0.8, 1.5], col: 0.45 }], { pad: 3 });
    advForest(R, 300, [{ geo: GEO.fir, w: 1, s: [1.2, 2] }], { area: [-R.half - 60, -R.half - 60, R.half + 60, R.half + 60], noCol: true, noCheck: true });
  },
  update(dt, fp) {
    const R = REGIONS.eis, rn = Game.rain; Game.weather.type = 'wolken'; Game.weather.t = 300;
    if (!Game.snow) { Game.snow = true; rn.material.color.set('#ffffff'); rn.material.size = 0.3; }
    rn.visible = true; const a = rn.geometry.attributes.position, c = Game.camera.position; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - 3.5 * dt; if (y < 0) y += 35; a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(G.time + i) * dt * 0.3); } a.needsUpdate = true; rn.position.set(Math.round(c.x), World.groundY(c.x, c.z), Math.round(c.z));
    // Rutschen auf dem See
    const pl = Game.player, L = R.lake; if (pl.mode === 'walk' && L && dist2(pl.pos.x, pl.pos.z, L.x, L.z) < L.r) {
      const S = Adv.skate = Adv.skate || { vx: 0, vz: 0, lx: pl.pos.x, lz: pl.pos.z }; const mx = (pl.pos.x - S.lx) / Math.max(dt, 1e-3), mz = (pl.pos.z - S.lz) / Math.max(dt, 1e-3);
      S.vx = lerp(S.vx, mx, Math.min(1, dt * 1.2)); S.vz = lerp(S.vz, mz, Math.min(1, dt * 1.2)); pl.pos.x += S.vx * dt * 0.9; pl.pos.z += S.vz * dt * 0.9; World.collide(pl.pos, 0.33); S.lx = pl.pos.x; S.lz = pl.pos.z;
      if (Math.hypot(S.vx, S.vz) > 1.5) pl.person.anim = 'walk'; if (!Game.f.skate) { Game.f.skate = true; UI.toast('⛸️ Huiii! Du rutschst übers Eis!'); }
    } else if (Adv.skate) Adv.skate = null;
  },
  actions(add, near, fp) {
    const R = REGIONS.eis;
    if (R.snowField && near(R.snowField, 22) && Game.player.mode === 'walk') add('⛄', 'Schneemann bauen', () => { const pl = Game.player, r = pl.person.group.rotation.y; Adv.snowman(pl.pos.x + Math.sin(r) * 1.8, pl.pos.z + Math.cos(r) * 1.8, 1); UI.sfx('ok'); Game.sparkle(pl.pos.clone().setY(1.5)); if (!Game.f.snowman) { Game.f.snowman = true; Game.stars(1, 'Dein eigener Schneemann! ⛄'); } else UI.toast('⛄ Noch ein Schneemann!'); }, 'pink');
    if (near(V(R.cx, 140), 40)) add('🧿', 'Andenken kaufen (3 🪙)', () => Adv.souvenir('eis'));
  },
};
Adv.snowman = function (x, z, s) {
  const g = new THREE.Group(), y = World.groundY(x, z), sm = stdMat('#ffffff', { roughness: 0.9 }); g.position.set(x, y, z); g.scale.setScalar(s); g.rotation.y = rand(6.28); World.scene.add(g);
  mesh(new THREE.SphereGeometry(0.7, 14, 10), sm, g, 0, 0.6, 0); mesh(new THREE.SphereGeometry(0.5, 14, 10), sm, g, 0, 1.5, 0); mesh(new THREE.SphereGeometry(0.34, 14, 10), sm, g, 0, 2.2, 0);
  mesh(new THREE.ConeGeometry(0.07, 0.4, 8), stdMat('#ff8c2a'), g, 0, 2.2, 0.45).rotation.x = Math.PI / 2; for (const sx of [-1, 1]) mesh(new THREE.SphereGeometry(0.05, 6, 5), stdMat('#222'), g, sx * 0.12, 2.32, 0.3, false);
  for (let k = 0; k < 3; k++) mesh(new THREE.SphereGeometry(0.05, 6, 5), stdMat('#222'), g, 0, 1.35 + k * 0.2, 0.48, false);
  mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.35, 12), stdMat(pick(['#e63946', '#2f7dff', '#26252b'])), g, 0, 2.6, 0); mesh(new THREE.TorusGeometry(0.36, 0.08, 8, 16), stdMat(pick(['#ff5fa2', '#3cb84a', '#ffd23f'])), g, 0, 1.85, 0).rotation.x = Math.PI / 2;
  advCol(x, z, 0.6 * s); return g;
};
