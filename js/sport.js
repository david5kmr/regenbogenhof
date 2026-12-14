'use strict';
// ===== Voltigieren & Dressur auf Reitplatz 2 =====
// Voltigieren: selber auf dem Platz · Voltigierstunde mit Frau Albers · selber eine Voltigierstunde leiten
// Dressur:     selber im Dressurviereck · Dressurstunde mit Frau Berger · selber eine Dressurstunde leiten
const Sp = { built: false, v: null, d: null, t: 0 };
const VC = new THREE.Vector3(44, 0, 68), VR = 6.5; // Zirkel zum Longieren

DATA.activities.push(
  { id: 'volti_frei', name: 'Selber voltigieren', icon: '🤸', foot: true, place: 'volti', where: 'Reitplatz 2 – auf dem Volti-Pferd Gustav' },
  { id: 'voltistunde', name: 'Voltigierstunde (Gruppe)', icon: '🤸‍♀️', foot: true, group: true, place: 'volti', teacher: 'Frau Albers', where: 'Reitplatz 2 – an der Longe' },
  { id: 'leiten_volti', name: 'Eine Voltigierstunde leiten', icon: '🎪', foot: true, teach: true, place: 'volti', where: 'Reitplatz 2 – du longierst Gustav!' },
  { id: 'dressur', name: 'Selber Dressur reiten', icon: '🎀', group: false, place: 'dressur', where: 'Dressurviereck (Reitplatz 2)' },
  { id: 'dressurstunde', name: 'Dressurstunde (Gruppe)', icon: '🎩', group: true, place: 'dressur', teacher: 'Frau Berger', where: 'Dressurviereck (Reitplatz 2)' },
  { id: 'leiten_dressur', name: 'Eine Dressurstunde leiten', icon: '📣', teach: true, place: 'dressur', where: 'Dressurviereck – du bist die Reitlehrerin!' },
);

// ---------------------------------------------------------------
// Übungen beim Voltigieren
// ---------------------------------------------------------------
Sp.EX = [
  { id: 'v_grund', icon: '🙆', name: 'Grundsitz', say: 'Grundsitz! Arme zur Seite, schön gerade sitzen!' },
  { id: 'v_bank', icon: '🐾', name: 'Bank', say: 'Und jetzt die Bank – auf Knie und Hände!' },
  { id: 'v_fahne', icon: '🚩', name: 'Fahne', say: 'Aus der Bank in die Fahne – Bein nach hinten, Arm nach vorne!' },
  { id: 'v_knien', icon: '🧎', name: 'Knien', say: 'Knien! Arme seitlich hoch!' },
  { id: 'v_stehen', icon: '🧍', name: 'Stehen', say: 'Jetzt ganz mutig: Stehen! Knie locker lassen!' },
  { id: 'v_seit', icon: '↔️', name: 'Seitsitz', say: 'Seitsitz – beide Beine auf eine Seite!' },
  { id: 'v_rueck', icon: '🔄', name: 'Rückwärtssitz', say: 'Rückwärtssitz! Schau nach hinten!' },
  { id: 'v_muehle', icon: '🌀', name: 'Mühle', say: 'Und jetzt die Mühle – einmal rundherum drehen!' },
];
Sp.exById = id => Sp.EX.find(e => e.id === id);
Sp.HOLD = 4; // Sekunden halten

// Wo und wie die Figur auf Gustav liegt/sitzt/steht (in Pferdekörper-Koordinaten)
Sp.place = function (person, h, ex, t) {
  const s = person.ps / h.S, back = h.backY + 0.13, g = person.group; let y = back - 0.8 * s, z = 0.12, rx = 0, ry = 0, x = 0, anim = ex;
  if (ex === 'v_rueck') { ry = Math.PI; anim = 'v_grund'; }
  else if (ex === 'v_seit') { ry = Math.PI / 2; x = 0.04; }
  else if (ex === 'v_muehle') { const a = (t * 0.8) % (Math.PI * 2); ry = a; const side = Math.abs(Math.sin(a)); anim = side > 0.6 ? 'v_seit' : 'v_grund'; }
  else if (ex === 'v_knien') { y = back - 0.36 * s; z = 0.1; }
  else if (ex === 'v_stehen') { y = back + 0.01; z = 0.02; }
  else if (ex === 'v_bank' || ex === 'v_fahne') { rx = Math.PI / 2 - 0.28; y = back + 0.07 * s; z = -0.72 * s; }
  person.anim = anim; g.position.set(x, y, z); g.rotation.set(rx, ry, 0, 'YXZ');
};

// ---------------------------------------------------------------
// Aufbau: Gustav mit Voltigiergurt & Pad, Longenführerin, Buchstaben am Dressurviereck
// ---------------------------------------------------------------
Sp.surcingle = function (h) {
  const sg = h.surcG = new THREE.Group(); h.body.add(sg); const tP = 0.42, TP = (t, ph, off) => h.torsoPt(t, ph, off, new THREE.Vector3());
  const leather = stdMat('#2b2024', { roughness: 0.45 }), metal = stdMat('#cfd2d8', { metalness: 0.85, roughness: 0.25 });
  // Gurt ganz um den Bauch
  { const pos = [], idx = []; const N = 48; for (let k = 0; k <= N; k++) { const ph = -Math.PI + k / N * Math.PI * 2; for (const dt of [-0.045, 0.045]) { const p = TP(tP + dt, ph, 0.03); pos.push(p.x, p.y, p.z); } }
    for (let k = 0; k < N; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    mesh(geo, new THREE.MeshStandardMaterial({ color: '#2b2024', roughness: 0.5, side: THREE.DoubleSide }), sg); }
  // Dickes Polster oben unter dem Gurt
  { const top = TP(tP, 0, 0.06); const pd = mesh(new THREE.BoxGeometry(0.42, 0.06, 0.16), stdMat('#3a3036', { roughness: 0.6 }), sg, top.x, top.y, top.z); }
  // Zwei Griffe
  for (const sx of [1, -1]) { const p = TP(tP, sx * 0.24, 0.08); const gr = mesh(new THREE.TorusGeometry(0.075, 0.016, 8, 16, Math.PI), leather, sg, p.x, p.y, p.z); gr.rotation.y = Math.PI / 2; gr.rotation.z = sx * 0.2;
    const wrap = mesh(new THREE.TorusGeometry(0.075, 0.019, 8, 10, Math.PI * 0.4), stdMat('#f4f4f4', { roughness: 0.8 }), sg, p.x, p.y, p.z, false); wrap.rotation.y = Math.PI / 2; wrap.rotation.z = sx * 0.2 + Math.PI * 0.3; }
  // Ringe an der Seite für die Ausbinder
  h.sideRings = []; for (const sx of [1, -1]) { const p = TP(tP + 0.01, sx * 1.35, 0.035); const r = mesh(new THREE.TorusGeometry(0.02, 0.004, 6, 12), metal, sg, p.x, p.y, p.z, false); r.rotation.y = Math.PI / 2; h.sideRings.push(r); }
  // Voltigier-Pad: dick gepolstert, hinter dem Gurt
  const padCol = (Game.p && Game.p.tack.vpad) || '#f4f4f4';
  const pm = h.vpadMat = new THREE.MeshStandardMaterial({ color: '#ffffff', map: quiltTex(padCol), roughness: 0.9, side: THREE.DoubleSide });
  h.sheet(-0.12, tP + 0.04, () => [-1.05, 1.05], (t, ph) => 0.035 + 0.03 * Math.cos(ph) * smooth01((tP + 0.04 - t) / 0.08) * smooth01((t + 0.12) / 0.08), 14, 22, pm, sg);
  sg.visible = true;
};
Sp.buildGustav = function (scene) {
  const h = Sp.gustav = new Horse({ name: 'Gustav', breed: 'hannoveraner', color: '#ece9e2', pattern: 'einfarbig', pattern2: '#ffffff', markings: 'keine', maneColor: '#f1ede4', manePattern: 'einfarbig', tailColor: '#f1ede4', tailPattern: 'einfarbig' },
    { saddle: '#3a2414', pad: '#ffffff', halter: '#2f7dff', rope: '#2f7dff', bridle: '#26252b', blanket: '#2f7dff' });
  scene.add(h.group); h.setGear({ bridle: true, halter: false }); h.reins.forEach(r => r.visible = false); Sp.surcingle(h);
  // Ausbinder (Gebiss ↔ Seitenring)
  Sp.sideReins = [0, 1].map(() => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: '#1e1a1c' })); scene.add(l); return l; });
  // Longe & Peitsche
  Sp.longe = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#f4f4f4', roughness: 0.8 })); Sp.longe.frustumCulled = false; scene.add(Sp.longe);
  // Longenführerin Frau Albers
  const a = Sp.albers = new Person(Object.assign(randomKid(true), { hairStyle: 'zopf', hair: '#6b4a2e', shirt: '#3cb84a', pants: '#26252b', outfit: 'sport', skin: '#f0c4a0' })); a.name = 'Frau Albers'; scene.add(a.group);
  Sp.whip = Sp.makeWhip(); a.setHand(Sp.whip);
  Sp.idleSpot();
};
Sp.makeWhip = function () { const w = new THREE.Group(); const st = mesh(new THREE.CylinderGeometry(0.006, 0.011, 1.7, 6), stdMat('#1e1a1c', { roughness: 0.4 }), w, 0, 0, 0.75, false); st.rotation.x = Math.PI / 2 - 0.25;
  const lash = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.2, 1.6), new THREE.Vector3(0.1, -0.2, 2.1), new THREE.Vector3(0.2, -0.9, 2.3)]), new THREE.LineBasicMaterial({ color: '#2a2a2a' })); w.add(lash); w.rotation.x = 0.35; return w; };
Sp.idleSpot = function () { const h = Sp.gustav; h.pos.set(60.2, 0, 79.4); h.heading = -Math.PI / 2; h.speed = 0; Sp.albers.group.position.set(60.4, 0, 78.2); Sp.albers.group.rotation.y = Math.PI; Sp.albers.anim = 'idle'; Sp.longe.visible = false; };

Sp.LETTERS = { A: [25.6, 68], C: [62.4, 68], K: [30, 80.4], E: [44, 80.4], H: [58, 80.4], F: [30, 55.6], B: [47.5, 55.6], M: [58, 55.6], X: [44, 68] };
Sp.buildArena = function (scene) {
  const g = Sp.arenaG = new THREE.Group(); scene.add(g);
  const board = (L, x, z, rot) => { const c = mkCanvas(128, 128), q = c.getContext('2d'); q.fillStyle = '#ffffff'; q.fillRect(0, 0, 128, 128); q.strokeStyle = '#1f3a5f'; q.lineWidth = 8; q.strokeRect(4, 4, 120, 120); q.fillStyle = '#1f3a5f'; q.font = 'bold 92px "Baloo 2", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(L, 64, 70);
    const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = rot; g.add(b); mesh(new THREE.BoxGeometry(0.5, 0.5, 0.05), new THREE.MeshStandardMaterial({ map: canvasTexture(c, false) }), b, 0, 0.65, 0); mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6), stdMat('#ffffff'), b, 0, 0.22, -0.04, false);
    Sp.letterMesh = Sp.letterMesh || {}; Sp.letterMesh[L] = b; };
  board('A', 23.4, 68, Math.PI / 2); board('C', 64.6, 68, -Math.PI / 2);
  for (const L of ['K', 'E', 'H']) board(L, Sp.LETTERS[L][0], 82.6, Math.PI); for (const L of ['F', 'B', 'M']) board(L, Sp.LETTERS[L][0], 53.4, 0);
  // X in der Mitte: kleiner Kreis im Sand
  const x = mesh(new THREE.RingGeometry(0.35, 0.45, 24), new THREE.MeshBasicMaterial({ color: '#d9c4a0', transparent: true, opacity: 0.8 }), g, 44, 0.04, 68, false); x.rotation.x = -Math.PI / 2;
  // Zielring für Dressuraufgaben
  Sp.ring = mesh(new THREE.RingGeometry(1.5, 1.9, 36), new THREE.MeshBasicMaterial({ color: '#ff5fa2', transparent: true, opacity: 0.75, depthWrite: false }), scene, 0, 0.06, 0, false); Sp.ring.rotation.x = -Math.PI / 2; Sp.ring.visible = false;
};
Sp.build = function (scene) {
  if (Sp.built) return; Sp.built = true;
  Sp.buildGustav(scene); Sp.buildArena(scene);
  NPC.dressur = makeLesson(scene, World.platz2Track, 3, 'Frau Berger', V(44, 56.5), { shirt: '#1f3a5f', hair: 'dutt', look: { adult: true, hair: '#2a1d16', pants: '#f4f4f4', boots: '#26252b', outfit: 'reiten', skin: '#f3c9a3' } });
  NPC.dressur.byPlayer = true; NPC.dressur.riders.forEach(r => r.h.group.visible = false); NPC.dressur.teacher.group.visible = false;
  // Volti-Kinder (in Leggings und Turnschläppchen)
  Sp.kids = [0, 1, 2].map(i => { const L = Object.assign(randomKid(), { outfit: 'volti', pants: pick(['#26252b', '#2f4a8a', '#9b5cff', '#ff5fa2']), slipper: '#f4f4f4', hairStyle: pick(['zopf', 'dutt', 'franz', 'boxer']) }); const p = new Person(L); p.name = pick(DATA.kidNames); p.group.scale.setScalar(0.9); p.ps = 0.9; p.group.visible = false; scene.add(p.group); return p; });
};

// ---------------------------------------------------------------
// Gustav an der Longe
// ---------------------------------------------------------------
Sp.circleStep = function (dt, sp) {
  const v = Sp.v, h = Sp.gustav; v.ang += sp / VR * dt; h.pos.set(VC.x + Math.sin(v.ang) * VR, 0, VC.z + Math.cos(v.ang) * VR); h.heading = Math.atan2(Math.cos(v.ang), -Math.sin(v.ang));
  h.speed = sp; h.gait = sp > 4 ? 'galopp' : sp > 2.2 ? 'galopp' : 'schritt';
};
Sp.updateLines = function (trainer) {
  const h = Sp.gustav; h.group.updateMatrixWorld(true);
  const a = (trainer.arms[0].hand).getWorldPosition(new THREE.Vector3()), b = h.bitL.getWorldPosition(new THREE.Vector3());
  const pts = []; for (let k = 0; k < 14; k++) { const u = k / 13, p = a.clone().lerp(b, u); p.y -= Math.sin(Math.PI * u) * 0.35; pts.push(p); } Sp.longe.geometry.dispose(); Sp.longe.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.012, 5); Sp.longe.visible = true;
  [h.bitL, h.bitR].forEach((bt, i) => Sp.sideReins[i].geometry.setFromPoints([bt.getWorldPosition(new THREE.Vector3()), h.sideRings[i].getWorldPosition(new THREE.Vector3())]));
};

// ---------------------------------------------------------------
// Voltigieren starten / beenden
// ---------------------------------------------------------------
Sp.canVolti = function () {
  if (Adv.away()) return false; const ph = Game.p.phase; if (ph === 'abend') { UI.toast('Es ist schon Abend – Gustav hat Feierabend 🌙'); return false; }
  if (Game.player.mode !== 'walk') return false; const hs = Game.hs; if (hs.where === 'led' || hs.where === 'ridden') { UI.toast(`Bring ${Game.horse.look.name} erst in die Box oder binde es an 🐴`); return false; }
  if (Game.teach || Fr.prep || Sp.v) { UI.toast('Mach erst fertig, was du gerade tust 🙂'); return false; } return true;
};
Sp.startVolti = function (mode) {
  if (!Sp.canVolti()) return; const pl = Game.player;
  Adv.fadeTo(mode === 'leiten' ? '🎪<br>Voltigierstunde!<br><small>Du longierst Gustav – die Kinder turnen</small>' : '🤸<br>Voltigieren!<br><small>Ab in die Turnsachen …</small>', () => {
    Sp.v = { mode, ang: 0, t: 0, ex: null, hold: 0, done: new Set(), score: 0, miss: 0, need: null, askT: 5, turn: 'me', turnN: 0, left: mode === 'frei' ? 9999 : 150, kidI: 0, kidT: 0, cmdT: 4 };
    const o0 = Game.p.char.outfit; Sp.prevOutfit = o0 && o0 !== 'volti' ? o0 : 'reiten'; Heim.setOutfit('volti'); Sp.kids.forEach((k, i) => { k.group.visible = mode !== 'frei'; k.group.position.set(VC.x - 9.5 + i * 0.9, 0, VC.z - 7.5); k.group.rotation.y = 0.6; k.anim = 'idle'; });
    const a = Sp.albers; a.group.position.copy(VC); a.group.visible = true;
    if (mode === 'leiten') { a.group.visible = false; pl.person.group.position.copy(VC); pl.person.setHand(Sp.makeWhip()); Sp.v.turn = 'kid'; Sp.kidOn(0); pl.mode = 'longe'; }
    else { Sp.mountMe(); }
    Game.voltiFocus = VC.clone(); Game.cam.dist = 11; Game.cam.pitch = 0.42; UI._actSig = '';
  }, () => {
    if (mode === 'frei') UI.toast('🤸 Tippe rechts auf eine Übung und halte sie ein paar Sekunden! Mit „Abgang“ springst du ab.', 6000);
    else if (mode === 'stunde') { Game.speak('Hallo! Schön, dass du da bist. Wir fangen mit dem Grundsitz an!', 'f'); UI.toast('🤸‍♀️ Frau Albers sagt dir die Übungen an – tippe rechts schnell die richtige!', 6000); }
    else UI.toast('🎪 Die Kinder sagen dir, welche Übung sie turnen möchten. Tippe rechts das richtige Kommando!', 6000);
  });
};
Sp.mountMe = function () {
  const pl = Game.player, P = pl.person; mount(P, Sp.gustav); P.setHelmet(false); pl.mode = 'volti'; Sp.v.ex = 'v_grund'; Sp.v.hold = 0; Sp.v.exT = 0; Sp.v.turn = 'me'; UI._actSig = '';
};
Sp.dismountPerson = function (P, done) { // Abgang: Flanke nach außen, Landung im Sand
  const h = Sp.gustav; P.anim = 'v_grund'; dismount(P, h, Game.scene); const s = h.heading - Math.PI / 2, out = V(Math.sin(s), Math.cos(s));
  P.group.position.set(h.pos.x + out.x * 1.6, 0, h.pos.z + out.z * 1.6); P.group.rotation.set(0, Math.atan2(VC.x - P.group.position.x, VC.z - P.group.position.z), 0); P.anim = 'idle'; if (done) done();
};
Sp.exTap = function (id) {
  const v = Sp.v; if (!v || v.turn !== 'me') return; if (id === 'abgang') return Sp.abgang();
  v.ex = id; v.hold = 0; v.exT = 0; UI.sfx('click'); UI._actSig = '';
  if (v.mode === 'stunde' && v.need) { if (v.need.id === id) { v.score++; UI.sfx('star'); UI.toast(`👍 Frau Albers: Super, ${Game.p.name}!`); Sp.kids.forEach(k => { k.anim = 'clap'; setTimeout(() => k.anim = 'idle', 1600); }); v.need = null; v.cmdT = rand(7, 9); } else { UI.toast(`💡 Frau Albers hat „${Sp.exById(v.need.id).name}“ gesagt!`); } }
};
Sp.abgang = function () {
  const v = Sp.v; if (v.mode === 'frei' && v.done.size < 3) { UI.toast(`🤸 Schaff erst 3 Übungen! (${v.done.size}/3)`); return; }
  Sp.dismountPerson(Game.player.person); Game.player.mode = 'walk'; UI.sfx('ok'); UI.toast('🙌 Abgang mit Flanke – und sicher gelandet!');
  if (v.mode === 'frei') Sp.endVolti(); else { v.turn = 'wait'; v.turnN++; setTimeout(() => { if (Sp.v === v) Sp.kidOn(v.kidI++ % Sp.kids.length); }, 1200); }
};
Sp.kidOn = function (i) {
  const v = Sp.v, k = Sp.kids[i]; v.kid = k; v.turn = 'kid'; v.kidT = v.mode === 'leiten' ? 30 : 14; v.kidEx = 'v_grund'; v.kidHold = 0; mount(k, Sp.gustav); k.setHelmet(false); k.group.visible = true; v.askT = 3;
};
Sp.kidOff = function () { const v = Sp.v, k = v.kid; if (!k) return; Sp.dismountPerson(k); k.group.position.set(VC.x - 9.5 + Sp.kids.indexOf(k) * 0.9, 0, VC.z - 7.5); k.group.rotation.y = 0.6; v.kid = null; };
Sp.endVolti = function (early) {
  const v = Sp.v; if (!v) return; const pl = Game.player, p = Game.p;
  if (v.kid) Sp.kidOff(); if (pl.mode === 'volti') Sp.dismountPerson(pl.person);
  Sp.v = null; pl.mode = 'walk'; Game.voltiFocus = null; Sp.kids.forEach(k => k.group.visible = false); Sp.idleSpot(); Sp.albers.group.visible = true; Game.cam.dist = 7.5;
  if (pl.person.handItem && pl.person.handItem !== Sp.whip) pl.person.setHand(null);
  Heim.setOutfit(Sp.prevOutfit || 'reiten'); $('lessonbox').style.display = 'none'; UI._actSig = '';
  if (early) { UI.toast('Voltigieren beendet.'); return; }
  const id = v.mode === 'frei' ? 'volti_frei' : v.mode === 'stunde' ? 'voltistunde' : 'leiten_volti'; p.d.done[id] = true;
  if (v.mode === 'frei') { Game.stars(2 + Math.min(4, v.done.size), `🤸 Voltigieren – ${v.done.size} Übungen geschafft!`); }
  else {
    const st = v.score + 3; p.stars += st; const rw = Game.lessonReward(v.score, v.miss, Sp.gustav);
    UI.sfx('star'); UI.modal({ onOpen: rw.wire, title: v.mode === 'stunde' ? '🎉 Voltigierstunde geschafft!' : '🎉 Deine Voltigierstunde war toll!', html: `<p>${v.mode === 'stunde' ? `Frau Albers sagt: <i>„Toll geturnt, ${p.name}! Gustav war ganz brav.“</i>` : `Die Kinder sagen: <i>„Danke, ${p.name}! Du longierst super!“</i>`}</p><p class="bigstar">${'⭐'.repeat(Math.min(10, st))}</p><p>Du bekommst <b>${st} Sterne</b>. (👍 ${v.score} · ❌ ${v.miss})</p>${rw.html}` });
  }
  p.clock = Math.max(p.clock, Math.min(PHASES[p.phase].end - 0.2, p.clock + 0.8)); Game.checkPhase(); Game.save();
};
Sp.updateVolti = function (dt) {
  const v = Sp.v, h = Sp.gustav, pl = Game.player, play = G.mode === 'play' && !UI.modalOpen; v.t += dt;
  const sp = v.turn === 'wait' ? 1.4 : 3.3; Sp.circleStep(dt, play ? sp : 0); h.update(dt); Game.voltiFocus.set(h.pos.x * 0.6 + VC.x * 0.4, 0, h.pos.z * 0.6 + VC.z * 0.4);
  const tr = v.mode === 'leiten' ? pl.person : Sp.albers; tr.group.position.copy(VC); tr.group.rotation.y = Math.atan2(h.pos.x - VC.x, h.pos.z - VC.z) - 0.5; tr.anim = 'longe'; if (tr !== pl.person) tr.update(dt);
  Sp.updateLines(tr);
  Sp.kids.forEach(k => { if (k !== v.kid && k.group.visible) { if (k.anim !== 'clap') k.anim = 'idle'; k.update(dt); } });
  // Ich turne
  if (pl.mode === 'volti') { Sp.place(pl.person, h, v.ex, v.t);
    if (play && v.ex && v.ex !== 'v_grund' || (v.ex === 'v_grund' && v.mode === 'frei' && !v.done.has('v_grund'))) { v.hold += play ? dt : 0;
      if (v.hold >= Sp.HOLD && !v.heldOk) { v.heldOk = true; const e = Sp.exById(v.ex); const first = !v.done.has(v.ex); v.done.add(v.ex); UI.sfx('star'); UI.toast(`✨ ${e.icon} ${e.name} – super gehalten!${first ? '' : ''}`); if (v.mode === 'frei' && first) Game.p.stars++; } }
    if (v.hold < Sp.HOLD) v.heldOk = false;
  }
  // Ein Kind turnt
  if (v.kid) { const k = v.kid; v.kidT -= play ? dt : 0; v.kidHold += dt;
    if (v.mode !== 'leiten' && v.kidHold > 3.5) { v.kidHold = 0; v.kidEx = pick(Sp.EX).id; }
    Sp.place(k, h, v.kidEx, v.t); k.update(dt);
    if (v.kidT <= 0) { Sp.kidOff(); if (v.mode === 'stunde') { v.turn = 'wait'; setTimeout(() => { if (Sp.v === v && v.left > 0) Sp.mountMe(); }, 1000); } else { Sp.kidOn((Sp.kids.indexOf(k) + 1) % Sp.kids.length); } }
  }
  // Stunde: Frau Albers sagt die Übungen an
  if (play && v.mode === 'stunde') { v.left -= dt;
    if (v.turn === 'me') { if (!v.need) { v.cmdT -= dt; if (v.cmdT <= 0) { const opts = Sp.EX.filter(e => e.id !== v.ex); const e = pick(opts); v.need = { id: e.id, t: 9 }; Game.speak(e.say, 'f'); UI._actSig = ''; } }
      else { v.need.t -= dt; if (v.need.t <= 0) { v.miss++; UI.toast(`💡 Das war „${Sp.exById(v.need.id).name}“.`); v.need = null; v.cmdT = 4; UI._actSig = ''; } }
      v.meT = (v.meT || 0) + dt; if (v.meT > 40) { v.meT = 0; Game.speak(`Prima! Jetzt Abgang – und ${Sp.kids[v.kidI % 3].name} ist dran!`, 'f'); v.need = null; setTimeout(() => { if (Sp.v === v && v.turn === 'me') Sp.abgang(); }, 1500); } }
    if (v.left <= 0 && v.turn !== 'end') { v.turn = 'end'; Game.speak('Das war eine schöne Stunde! Alle einmal Gustav loben!', 'f'); setTimeout(() => Sp.endVolti(), 1500); }
  }
  // Ich leite: die Kinder wünschen sich Übungen
  if (play && v.mode === 'leiten' && v.kid) { v.left -= dt;
    if (!v.need) { v.askT -= dt; if (v.askT <= 0) { const e = pick(Sp.EX.filter(x => x.id !== v.kidEx)); v.need = { id: e.id, t: 12 }; const txt = pick([`Darf ich jetzt ${e.name === 'Stehen' ? 'stehen' : 'die ' + e.name} machen?`, `Ich möchte ${e.name === 'Stehen' ? 'mal stehen' : e.name + ' üben'}!`, `Kann ich ${e.name} probieren?`]); v.need.text = txt; Game.speak(txt, 'f'); UI._actSig = ''; } }
    else { v.need.t -= dt; if (v.need.t <= 0) { v.miss++; v.need = null; v.askT = 4; UI.toast(`😕 ${v.kid.name} wartet noch …`); UI._actSig = ''; } }
    if (v.left <= 0 && v.turn !== 'end') { v.turn = 'end'; Game.speak('Das war eine tolle Stunde! Danke ihr alle!', 'f'); setTimeout(() => Sp.endVolti(), 1200); }
  }
  // Anzeige
  const box = $('lessonbox'); box.style.display = 'block'; const m = Math.max(0, v.left);
  const cur = v.ex && Sp.exById(v.ex), holdBar = pl.mode === 'volti' && cur ? `<div class="prog"><div style="width:${Math.min(100, v.hold / Sp.HOLD * 100)}%"></div></div>` : '';
  if (v.mode === 'frei') box.innerHTML = `<b>🤸 Voltigieren auf Gustav</b><br>${pl.mode === 'volti' ? `${cur ? cur.icon + ' ' + cur.name : ''} · halten!` : ''}${holdBar}<small>Geschafft: ${[...v.done].map(id => Sp.exById(id).icon).join(' ') || '–'} (${v.done.size}/${Sp.EX.length})</small>`;
  else if (v.mode === 'stunde') box.innerHTML = `<b>🤸‍♀️ Voltigierstunde mit Frau Albers</b><br>⏱️ noch ${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')} · ⭐ ${v.score}${v.need ? `<div class="cmd">💬 ${Sp.exById(v.need.id).say}</div><div class="need">Jetzt: <b>${Sp.exById(v.need.id).name}</b>!</div>` : v.turn !== 'me' && v.kid ? `<div class="cmd">👀 ${v.kid.name} turnt gerade</div>` : ''}${holdBar}`;
  else box.innerHTML = `<b>🎪 Du leitest die Voltigierstunde</b><br>⏱️ noch ${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')} · 👍 ${v.score} · ❌ ${v.miss}${v.need && v.kid ? `<div class="cmd">💬 ${v.kid.name}: ${v.need.text}</div><div class="need">Tippe rechts das Kommando! 👉</div>` : v.kid ? `<div class="cmd">🤸 ${v.kid.name} turnt: ${Sp.exById(v.kidEx).name}</div>` : ''}`;
};
Sp.teachCmd = function (id) {
  const v = Sp.v; if (!v || !v.kid) return; const e = Sp.exById(id); Game.speak(e.say, 'f'); UI.sfx('click');
  if (id === 'next') return;
  v.kidEx = id; v.kidHold = 0;
  if (v.need) { if (v.need.id === id) { v.score++; UI.sfx('star'); setTimeout(() => UI.toast(`😄 ${v.kid ? v.kid.name : ''}: Juhu, danke!`), 600); } else { v.miss++; UI.toast(`🤔 ${v.kid.name} wollte doch ${Sp.exById(v.need.id).name}!`); } v.need = null; v.askT = rand(5, 8); }
  UI._actSig = '';
};

// ---------------------------------------------------------------
// Dressur: Lektionen mit Buchstaben
// ---------------------------------------------------------------
Sp.circlePts = (cx, cz, r, start = 0, n = 4) => Array.from({ length: n + 1 }, (_, k) => { const a = start + k / n * Math.PI * 2; return [cx + Math.sin(a) * r, cz + Math.cos(a) * r]; });
Sp.LEKT = () => { const L = Sp.LETTERS;
  return [
    { id: 'bahn', name: 'Ganze Bahn im Arbeitstrab', gait: 'trab', pts: [L.F, L.M, L.H, L.K, L.A], lab: ['F', 'M', 'H', 'K', 'A'] },
    { id: 'wechsel', name: 'Durch die ganze Bahn wechseln (K – X – M)', gait: 'trab', pts: [L.K, L.X, L.M], lab: ['K', 'X', 'M'] },
    { id: 'zirkelA', name: 'Zirkel bei A im Trab', gait: 'trab', pts: Sp.circlePts(35.6, 68, 9.6, Math.PI * 1.5), lab: ['A', '', 'Zirkelpunkt', '', 'A'] },
    { id: 'halt', name: 'Auf der Mittellinie: bei X halten und grüßen', gait: 'schritt', pts: [L.A, L.X], lab: ['A', 'X'], halt: true },
    { id: 'schlange', name: 'Schlangenlinie durch die ganze Bahn (3 Bögen)', gait: 'trab', pts: [L.A, [34, 79], [44, 57], [54, 79], L.C], lab: ['A', '1. Bogen', '2. Bogen', '3. Bogen', 'C'] },
    { id: 'mitte', name: 'Mittellinie im Schritt: A – X – C', gait: 'schritt', pts: [L.A, L.X, L.C], lab: ['A', 'X', 'C'] },
    { id: 'zirkelC', name: 'Galopp auf dem Zirkel bei C', gait: 'galopp', pts: Sp.circlePts(52.4, 68, 9.6, Math.PI * 0.5), lab: ['C', '', 'Zirkelpunkt', '', 'C'] },
    { id: 'volte', name: 'Volte bei E (10 Meter)', gait: 'trab', pts: Sp.circlePts(44, 75.4, 4.8, 0), lab: ['E', '', '', '', 'E'] },
    { id: 'langerZ', name: 'Schritt am langen Zügel: H – E – K', gait: 'schritt', pts: [L.H, L.E, L.K], lab: ['H', 'E', 'K'] },
    { id: 'bahnG', name: 'Galopp auf der ganzen Bahn', gait: 'galopp', pts: [L.K, L.H, L.M, L.F], lab: ['K', 'H', 'M', 'F'] },
  ]; };
Sp.startDressur = function (lesson) {
  Sp.d = { lesson, k: null, i: 0, done: 0, list: Sp.LEKT().sort(() => Math.random() - 0.5), haltT: 0, warnT: 0, figT: 0 }; Sp.nextFig();
};
Sp.nextFig = function () {
  const D = Sp.d; D.k = D.list[D.done % D.list.length]; D.i = 0; D.haltT = 0; D.figT = 0; D.warnT = 0;
  const say = `${D.k.name}!`; if (D.lesson) { Game.speak(`Und jetzt: ${D.k.name}`, 'f'); const L = NPC.dressur; L.gait = D.k.gait; L.cmd = say; } else UI.toast(`🎀 Neue Lektion: <b>${D.k.name}</b>`, 4000);
};
Sp.updateDressur = function (dt, inPlace) {
  const D = Sp.d, h = Game.horse, R = Game.ride; if (!D || !D.k) return; D.figT += dt;
  const target = D.k.pts[D.i], tx = target[0], tz = target[1], d = dist2(h.pos.x, h.pos.z, tx, tz);
  Sp.ring.visible = true; Sp.ring.position.set(tx, 0.06, tz); Sp.ring.material.color.set(R.gait === D.k.gait || (D.k.halt && D.i === D.k.pts.length - 1) ? '#3cb84a' : '#ff5fa2'); Sp.ring.scale.setScalar(1 + Math.sin(Sp.t * 4) * 0.06);
  const last = D.i === D.k.pts.length - 1;
  if (d < 2.4) {
    if (D.k.halt && last) { if (R.gait === 'halt' && R.speed < 0.3) { D.haltT += dt; if (D.haltT > 2) Sp.figDone(); } return; }
    if (R.gait !== D.k.gait) { D.warnT -= dt; if (D.warnT <= 0) { D.warnT = 3; UI.toast(`💡 Diese Lektion reitest du im <b>${GAIT_NAME[D.k.gait]}</b>!`); } return; }
    UI.sfx('click'); D.i++; if (D.i >= D.k.pts.length) Sp.figDone();
  }
};
Sp.figDone = function () {
  const D = Sp.d; D.done++; UI.sfx('star'); Game.sparkle(); UI.toast(`🎀 ${D.k.name} – schön geritten!`);
  if (D.lesson && Game.lesson) Game.lesson.score += 2; else Game.p.stars++;
  if (!D.lesson && D.done === 3) UI.toast('Du kannst weiter reiten oder rechts auf „Fertig“ tippen ✔', 5000);
  Sp.nextFig();
};
Sp.stopDressur = function () { Sp.d = null; if (Sp.ring) Sp.ring.visible = false; };
Sp.dresHud = function (title, extra) {
  const D = Sp.d; if (!D || !D.k) return; const lb = D.k.lab[D.i] || '', g = GAIT_NAME[D.k.gait];
  $('lessonbox').style.display = 'block'; $('lessonbox').innerHTML = `<b>${title}</b>${extra || ''}<div class="cmd">🎀 ${D.k.name}</div><div class="need">${D.k.halt && D.i === D.k.pts.length - 1 ? 'Bei <b>X</b> anhalten ✋ und kurz stehen bleiben' : `Reite zum Ring${lb ? ' bei <b>' + lb + '</b>' : ''} · im <b>${g}</b>`}</div><small>Lektionen geschafft: ${D.done}</small>`;
};
Sp.circleTrack = (cx, cz, r) => ({ at(s) { const a = s / r; return { x: cx + Math.sin(a) * r, z: cz + Math.cos(a) * r, h: Math.atan2(Math.cos(a), -Math.sin(a)) }; } });
Sp.serpTrack = () => ({ at(s) { const len = 36, u = ((s % (2 * len)) + 2 * len) % (2 * len), fw = u < len, q = fw ? u / len : 2 - u / len; const x = 28 + q * 32, z = 68 + Math.sin(q * Math.PI * 3) * 9.5; const dq = fw ? 1 : -1; const dx = 32 * dq, dz = Math.cos(q * Math.PI * 3) * 9.5 * 3 * Math.PI * dq; return { x, z, h: Math.atan2(dx, dz) }; } });

// ---------------------------------------------------------------
// Anschlüsse ans Spiel
// ---------------------------------------------------------------
{
  const _isTeach = Game.isTeach; Game.isTeach = a => _isTeach(a) || !!(DATA.activities.find(x => x.id === a) || {}).foot;
  const _start = Game.start; Game.start = function (p, first) { if (Sp.v) Sp.v = null; if (p && p.char && p.char.outfit === 'volti') p.char.outfit = 'reiten'; Sp.stopDressur(); _start(p, first); try { Sp.build(Game.scene); } catch (e) { console.error('Sport', e); } };
  const _advU = Adv.update; Adv.update = function (dt, focus) { _advU(dt, focus); if (!Game.p || !Sp.built || Adv.away()) return; Sp.t += dt;
    if (Sp.v) Sp.updateVolti(dt);
    else if (dist2(Sp.gustav.pos.x, Sp.gustav.pos.z, focus.x, focus.z) < 80) { Sp.gustav.speed = 0; Sp.gustav.update(dt); Sp.albers.update(dt); }
    const L = NPC.dressur, on = !!((Sp.d && Sp.d.lesson) || (Game.teach && Game.teach.L === L)); NPC.updateLesson(L, dt, on); L.teacher.group.visible = !!(Sp.d && Sp.d.lesson);
    if (Game.teach && Game.teach.L === L && L.trackT > 0) { L.trackT -= dt; if (L.trackT <= 0) L.track = World.platz2Track; }
    if (!Sp.d && Sp.ring) Sp.ring.visible = false; };
  // Ort der Aktivitäten
  const _ok = Game.actPlaceOk; Game.actPlaceOk = function (act) { const a = DATA.activities.find(x => x.id === act); if (a && (a.place === 'dressur' || a.place === 'volti')) { const h = Game.horse.pos; return World.inZone('reitplatzFrei', h.x, h.z); } return _ok(act); };
  const _pp = Game.actPlacePos; Game.actPlacePos = function (act) { const a = DATA.activities.find(x => x.id === act); if (a && (a.place === 'dressur' || a.place === 'volti')) return V(44, 66); return _pp(act); };
  // Reiten: Dressur (alleine & Stunde)
  const _ua = Game.updateActivity; Game.updateActivity = function (dt) {
    const act = Game.rideAct; if (act !== 'dressur' && act !== 'dressurstunde') { if (Sp.d) Sp.stopDressur(); return _ua(dt); }
    if (Game.p.d.done[act] && !Game.lesson) { Sp.stopDressur(); $('lessonbox').style.display = 'none'; return; }
    const inPlace = Game.actPlaceOk(act), a = DATA.activities.find(x => x.id === act);
    if (!inPlace && !Sp.d) { $('lessonbox').style.display = 'block'; $('lessonbox').innerHTML = `<b>${a.icon} ${a.name}</b><br>Reite zum Ziel: ${a.where} ➜`; return; }
    if (act === 'dressur') { if (!Sp.d) { Sp.startDressur(false); Game.soloT = 0; } Game.soloT += dt; if (Sp.d.done >= 3) Game.soloReady = true; Sp.updateDressur(dt, inPlace); Sp.dresHud('🎀 Dressur im Viereck'); return; }
    // Dressurstunde
    if (!Game.lesson) { const L = NPC.dressur; Game.lesson = { act, a, L, total: Game.rideDur * 2.5, left: Game.rideDur * 2.5, score: 0, miss: 0 }; L.riders.forEach((r, i) => r.s = i * 9 + 20); Sp.startDressur(true);
      Game.speak(`Hallo ${Game.p.name}! Schön, dass du mit ${Game.p.horse.name} da bist. Wir fangen an!`, 'f'); UI.flash('🎩 Dressurstunde beginnt!'); return; }
    const Ls = Game.lesson; if (inPlace) Ls.left -= dt; Sp.updateDressur(dt, inPlace); if (Sp.d && Sp.d.figT > 45) { Ls.miss++; UI.toast('💡 Frau Berger: Nicht schlimm – wir machen etwas anderes!'); Sp.nextFig(); }
    const m = Math.max(0, Ls.left); Sp.dresHud(`🎩 Dressurstunde mit Frau Berger`, `<br>⏱️ noch ${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')} · ⭐ ${Ls.score}`);
    if (Ls.left <= 0) { Sp.stopDressur(); Game.endLesson(); }
  };
  const _fs = Game.finishSolo; Game.finishSolo = function () { if (Game.rideAct === 'dressur') { if (!Sp.d || Sp.d.done < 3) { UI.toast(`🎀 Reite erst 3 Lektionen! (${Sp.d ? Sp.d.done : 0}/3)`); return; } Sp.stopDressur(); } return _fs(); };
  const _dm = Game.dismount; Game.dismount = function () { const r = _dm.apply(this, arguments); if (Game.player.mode !== 'ride') Sp.stopDressur(); return r; };
  // Dressurstunde leiten: Reitschüler kommen aus dem Reitstall, geritten wird im Viereck
  const _st = Game.startTeach; Game.startTeach = function (a) { if (a.place !== 'dressur') return _st(a); const pony = NPC.pony; NPC.pony = NPC.dressur; try { _st(a); } finally { NPC.pony = pony; } Game.teach.L.teacher.group.visible = false; };
  const _stop = Game.stopTeach; Game.stopTeach = function () { const T = Game.teach; _stop(); if (T && T.L === NPC.dressur) { NPC.dressur.byPlayer = true; NPC.dressur.track = World.platz2Track; NPC.dressur.teacher.group.visible = false; } };
  const _fl = Fr.lessonL; Fr.lessonL = a => a.place === 'dressur' ? NPC.dressur : _fl(a);
  Object.assign(CMDS, { zirkel: ['Auf den Zirkel bei A!', 'Zirkel – schön rund reiten!'], volte: ['Und eine Volte bei E!', 'Eine kleine Volte – zehn Meter!'], schlange: ['Schlangenlinien durch die ganze Bahn!', 'Drei Bögen Schlangenlinie!'] });
  Object.assign(TEACH_ASK, { zirkel: ['Können wir einen Zirkel reiten?', 'Ich möchte Zirkel üben!'], volte: ['Darf ich eine Volte reiten?', 'Können wir Volten üben?'], schlange: ['Können wir Schlangenlinien reiten?', 'Ich will Schlangenlinie!'] });
  Object.assign(TEACH_WORD, { zirkel: 'einen Zirkel reiten', volte: 'eine Volte reiten', schlange: 'Schlangenlinien reiten' });
  Game.teachOpts = T => T.a.place === 'dressur' ? ['schritt', 'trab', 'galopp', 'halt', 'wechsel', 'zirkel', 'volte', 'schlange', 'zirkel'].filter(o => o !== T.L.gait || o === 'wechsel') : null;
  const _ta = Game.teachActions; Game.teachActions = function (add) { const T = Game.teach; if (T.a.place !== 'dressur') return _ta(add);
    [['halt', '✋', 'Halt!'], ['schritt', '🐾', 'Schritt!'], ['trab', '💨', 'Trab!'], ['galopp', '⚡', 'Galopp!'], ['wechsel', '🔄', 'Handwechsel!'], ['zirkel', '⭕', 'Zirkel!'], ['volte', '🌀', 'Volte!'], ['schlange', '〰️', 'Schlangenlinie!']].forEach(([c, i, l]) => add(i, l, () => Game.teachCmd(c), T.need ? 'pink' : '')); };
  const _tc = Game.teachCmd; Game.teachCmd = function (c) { const T = Game.teach; if (!T || !['zirkel', 'volte', 'schlange'].includes(c)) return _tc(c);
    const L = T.L, g = L.gait; _tc(c); L.gait = g === 'halt' ? 'trab' : g; L.haltT = 0;
    L.track = c === 'zirkel' ? Sp.circleTrack(35.6, 68, 9.6) : c === 'volte' ? Sp.circleTrack(44, 75.4, 4.8) : Sp.serpTrack(); L.trackT = c === 'volte' ? 10 : 20; };
  // Voltigieren leiten: ohne Vorbereitung im Stall – die Kinder warten am Reitplatz 2
  const _sp = Fr.startPrep; Fr.startPrep = function (a, n, auto) {
    if (!a.foot) return _sp(a, n, auto);
    if (auto) { const other = Game.pendingTeach().map(id => DATA.activities.find(x => x.id === id)).find(x => !x.foot); if (other) return _sp(other, n, auto); return; }
    Fr.sign(a.id); Game.save(); UI.flash('🎪 Voltigierstunde!'); UI.toast('🎪 Geh zu <b>Reitplatz 2</b> – dort warten Gustav und die Volti-Kinder auf dich!', 5000);
  };
  // Knöpfe
  const _acts = Game.actions; Game.actions = function () {
    if (!Game.p || Adv.away() || !Sp.built) return _acts();
    const v = Sp.v, B = [], add = (icon, label, fn, cls) => B.push({ icon, label, fn, cls });
    if (v) {
      if (Game.player.mode === 'volti' && v.turn === 'me') { Sp.EX.forEach(e => add(e.icon, e.name, () => Sp.exTap(e.id), (v.need && v.need.id === e.id) ? 'pink' : v.ex === e.id ? 'on' : '')); add('🙌', 'Abgang', () => Sp.exTap('abgang'), v.mode === 'frei' && v.done.size >= 3 ? 'pink' : ''); }
      else if (v.mode === 'leiten' && v.kid) Sp.EX.forEach(e => add(e.icon, e.name + '!', () => Sp.teachCmd(e.id), v.need ? 'pink' : ''));
      add('🚪', 'Voltigieren beenden', () => Sp.endVolti(true), 'gray'); return B;
    }
    const A = _acts(); const pl = Game.player; if (pl.mode !== 'walk' || pl.bike || Game.hs.where === 'led' || Game.leadingExtra) return A;
    const pp = pl.pos; if (dist2(pp.x, pp.z, VC.x, VC.z) < 13 || dist2(pp.x, pp.z, Sp.gustav.pos.x, Sp.gustav.pos.z) < 4) {
      const d = Game.p.d, signed = id => d.signed.includes(id) && !d.done[id];
      add('🤸', 'Voltigieren auf Gustav', () => Sp.startVolti('frei'), signed('volti_frei') ? 'pink' : '');
      add('🤸‍♀️', 'Voltigierstunde mit Frau Albers', () => Sp.startVolti('stunde'), signed('voltistunde') ? 'pink' : '');
      if (signed('leiten_volti')) add('🎪', 'Voltigierstunde leiten', () => Sp.startVolti('leiten'), 'pink');
    }
    return B.concat(A);
  };
  // Ziel-Pfeil für Voltigieren
  const _goal = Game.goal; Game.goal = function () { const gl = _goal(); if (!Game.p || Adv.away() || Sp.v) return gl; const d = Game.p.d, hs = Game.hs;
    const pt = Game.pendingTeach().map(id => DATA.activities.find(x => x.id === id));
    if (Game.p.phase === 'tag' && !Game.pending().length && !Fr.prep && !Game.teach && Game.player.mode === 'walk' && hs.where !== 'led' && hs.where !== 'ridden' && pt.length && pt.every(a => a.foot)) {
      const f = pt[0]; return { p: V(44, 62), t: `${f.icon} ${f.name}: Geh zu Reitplatz 2 – Gustav wartet!` }; }
    if (Sp.v) return { p: null, t: '🤸 Voltigieren!' }; return gl; };
  const _cam = Game.updateCamera; Game.updateCamera = function (dt, focus) { if (Sp.v) $('lessonbox').style.display = 'block'; return _cam(dt, focus); };
  const _end = Game.endDay; Game.endDay = function () { if (Sp.v) Sp.endVolti(true); Sp.stopDressur(); return _end(); };
}
