'use strict';
// ===== Richtig ausmisten: mit der Mistgabel (Pferdebox) oder der Schippe (Meerschweinchen & Kaninchen) =====
// Finger aufs Werkzeug: in den Haufen reinfahren → rausheben → in die Schubkarre / den Sack kippen.
const Mist = {};

// ---------- Werkzeuge & Sack ----------
// Liegt flach auf dem Boden: Blatt/Zinken bei (0,0,0), Stiel zeigt schräg nach hinten (−z) und oben
Mist.tool = function (kind) {
  const g = new THREE.Group(), wood = stdMat('#c08a50'), metal = stdMat(kind === 'gabel' ? '#b9bcc2' : '#3d7fd6', { metalness: kind === 'gabel' ? 0.8 : 0.2, roughness: 0.35 });
  const stiel = new THREE.Group(); stiel.position.set(0, 0.05, -0.18); stiel.rotation.x = -0.62; g.add(stiel);
  mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.25, 8), wood, stiel, 0, 0, -0.62, false).rotation.x = Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.16, 0.04, 0.05), stdMat('#2a2a2a'), stiel, 0, 0, -1.25, false); // Griff
  if (kind === 'gabel') {
    bx(0.26, 0.03, 0.03, metal, 0, 0.04, -0.16, g);
    for (let i = -2; i <= 2; i++) { const t = mesh(new THREE.CylinderGeometry(0.008, 0.005, 0.36, 5), metal, g, i * 0.055, 0.03, 0.02, false); t.rotation.x = Math.PI / 2; }
  } else {
    bx(0.3, 0.012, 0.32, metal, 0, 0.01, 0, g); bx(0.012, 0.06, 0.32, metal, -0.15, 0.035, 0, g); bx(0.012, 0.06, 0.32, metal, 0.15, 0.035, 0, g); bx(0.3, 0.07, 0.012, metal, 0, 0.04, -0.16, g);
  }
  g.load = new THREE.Group(); g.add(g.load); g.load.visible = false;
  for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(kind === 'gabel' ? 0.07 : 0.05, 7, 5), stdMat(i % 2 ? '#6e4d2a' : '#c9b07a', { roughness: 1 }), g.load, rand(-0.09, 0.09), 0.06 + rand(0, 0.04), rand(-0.1, 0.08), false);
  return g;
};
Mist.sack = function () {
  const g = new THREE.Group(), jute = new THREE.MeshStandardMaterial({ color: '#c9b48a', roughness: 1, side: THREE.DoubleSide });
  const body = mesh(new THREE.CylinderGeometry(0.24, 0.27, 0.62, 16, 1, true), jute, g, 0, 0.31, 0); body.geometry.translate(0, 0, 0);
  mesh(new THREE.CircleGeometry(0.27, 16), jute, g, 0, 0.005, 0, false).rotation.x = -Math.PI / 2;
  g.rim = mesh(new THREE.TorusGeometry(0.24, 0.025, 6, 18), jute, g, 0, 0.62, 0, false); g.rim.rotation.x = Math.PI / 2;
  g.fill = mesh(new THREE.CylinderGeometry(0.23, 0.25, 1, 14), stdMat('#7a5a34', { roughness: 1 }), g, 0, 0, 0, false); g.fill.geometry.translate(0, 0.5, 0); g.fill.scale.y = 0.01;
  g.tied = new THREE.Group(); g.add(g.tied); g.tied.visible = false; // zugebundener Kopf
  mesh(new THREE.ConeGeometry(0.24, 0.22, 14, 1, true), jute, g.tied, 0, 0.72, 0, false).rotation.x = Math.PI;
  mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12), stdMat('#e63946'), g.tied, 0, 0.66, 0, false).rotation.x = Math.PI / 2;
  g.setFill = f => { g.fill.scale.y = Math.max(0.01, f * 0.58); };
  g.tie = () => { g.tied.visible = true; g.rim.visible = false; g.fill.scale.y = 0.58; body.scale.set(1, 1, 1); };
  return g;
};

// ---------- Das Minispiel ----------
// o = { title, tool: 'gabel'|'schippe', piles: [{ g, n }], dest: { g, pos, r, kind: 'karre'|'sack', fill(f) }, cam, dist, onDone }
Tasks.scoop = function (o) {
  const tool = Mist.tool(o.tool); Game.scene.add(tool);
  const piles = o.piles.map(p => ({ g: p.g, n: p.n || 1, left: p.n || 1, s0: p.g.scale.clone(), r: p.r || 0.45, pos: p.g.getWorldPosition(new THREE.Vector3()) }));
  const T = Tasks.cur = { kind: 'scoop', o, tool, piles, load: 0, push: 0, total: piles.reduce((s, p) => s + p.n, 0), done: 0, plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.04) };
  const start = o.dest.pos.clone().add(new THREE.Vector3(0, 0, 0)); start.x += 0.6; tool.position.set(start.x, 0.02, start.z); T.pt = start.clone();
  Game.startTask(); Game.setTaskCam(o.cam, o.dist || 6, o.pitch || 0.9); if (o.yaw != null) Game.camTask.yaw = o.yaw;
  const pc = Game.player.person.carry; T.carryWas = pc.visible; pc.visible = false;
  if (Game._handBucket) Game._handBucket.visible = false;
  Tasks.scoopAim(start); Tasks.renderScoopUI();
};
Tasks.renderScoopUI = function () {
  const T = Tasks.cur, o = T.o, into = o.dest.kind === 'sack' ? 'in den Sack' : 'in die Schubkarre';
  const hint = T.load ? `⬆️ Raus damit! Zieh die ${o.tool === 'gabel' ? 'Mistgabel' : 'Schippe'} jetzt <b>${into}</b> und kipp sie aus.`
    : `👉 Leg den Finger auf ${o.tool === 'gabel' ? 'die Mistgabel' : 'die Schippe'} und <b>fahr richtig in einen ${o.tool === 'gabel' ? 'Mist' : 'Dreck'}haufen rein</b>.`;
  taskUI(`<div class="tbar"><div class="ttitle">${o.title}</div><div class="thint big">${hint}</div><div class="prog"><div style="width:${Math.round(T.done / T.total * 100)}%"></div></div>
   <div class="thint">${T.done}/${T.total} ${o.tool === 'gabel' ? 'Gabeln' : 'Schippen'} voll</div>
   <div class="trow"><button class="btn small" id="camL">⟲</button><button class="btn small" id="camR">⟳</button></div></div>`);
  $('camL').onclick = () => Game.camTask.yaw -= 0.7; $('camR').onclick = () => Game.camTask.yaw += 0.7;
};
Tasks.scoopPoint = function (sx, sy) {
  const T = Tasks.cur; Game.raycaster.setFromCamera(new THREE.Vector2(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1), Game.camera);
  const p = new THREE.Vector3(); return Game.raycaster.ray.intersectPlane(T.plane, p) ? p : null;
};
// Werkzeug hinlegen und die Figur dahinter stellen, sie hält den Stiel
Tasks.scoopAim = function (p) {
  const T = Tasks.cur, tool = T.tool, pl = Game.player;
  const cam = Game.camera.position, dx = p.x - cam.x, dz = p.z - cam.z, l = Math.hypot(dx, dz) || 1, yaw = Math.atan2(dx / l, dz / l);
  tool.rotation.y += angDiff(tool.rotation.y, yaw) * 0.35;
  tool.position.set(p.x, T.load ? 0.32 : 0.02, p.z); tool.load.visible = !!T.load;
  const back = 1.45; pl.pos.set(p.x - Math.sin(tool.rotation.y) * back, 0, p.z - Math.cos(tool.rotation.y) * back);
  pl.person.group.rotation.y = tool.rotation.y; pl.person.anim = 'carry';
};
Tasks.scoopDown = function (sx, sy) {
  const T = Tasks.cur, p = Tasks.scoopPoint(sx, sy); if (!p) return;
  // Werkzeug "greifen": egal wo der Finger hinkommt, das Werkzeug springt dahin
  T.pt = p; Tasks.scoopAim(p);
};
Tasks.scoopMove = function (sx, sy) {
  const T = Tasks.cur; if (!T || T.kind !== 'scoop') return; const p = Tasks.scoopPoint(sx, sy); if (!p) return;
  const moved = Math.hypot(p.x - T.pt.x, p.z - T.pt.z); T.pt = p; Tasks.scoopAim(p);
  if (!T.load) {
    const pile = T.piles.filter(q => q.left > 0).find(q => dist2(q.pos.x, q.pos.z, p.x, p.z) < q.r);
    if (!pile) { T.push = Math.max(0, T.push - moved); return; }
    T.push += moved; T.tool.position.y = 0.02 + Math.min(0.05, T.push * 0.1); // man spürt, wie sie reinfährt
    if (T.push > 0.32) {
      T.push = 0; pile.left--; T.load = 1; UI.sfx('scrub');
      const k = pile.left / pile.n; if (pile.left > 0) pile.g.scale.copy(pile.s0).multiplyScalar(0.35 + 0.65 * k); else pile.g.scale.setScalar(0.0001);
      T.tool.load.children.forEach((m, i) => m.material.color.set(T.o.tool === 'gabel' ? (i % 3 ? '#6e4d2a' : '#d8c27a') : (i % 2 ? '#5a3f26' : '#c9b07a')));
      Tasks.scoopAim(p); Tasks.renderScoopUI();
    }
  } else {
    const d = T.o.dest; if (dist2(d.pos.x, d.pos.z, p.x, p.z) < d.r) {
      T.load = 0; T.done++; UI.sfx('click'); d.fill(T.done / T.total); Tasks.scoopAim(p);
      if (T.done >= T.total) Tasks.scoopEnd(); else Tasks.renderScoopUI();
    }
  }
};
Tasks.scoopUp = function () { const T = Tasks.cur; if (T && T.kind === 'scoop') T.push = 0; };
Tasks.scoopEnd = function () {
  const T = Tasks.cur; Game.scene.remove(T.tool); T.piles.forEach(p => p.g.scale.copy(p.s0));
  Game.player.person.carry.visible = true; if (Game._handBucket) Game._handBucket.visible = true;
  taskUI(''); Tasks.cur = null; Game.endTask(); UI.sfx('ok'); if (T.o.onDone) T.o.onDone();
};

// ---------- Pferdebox: Mistgabel → Schubkarre ----------
Game.muckOut = function () {
  const ob = World.ownBox; ob.manure.visible = true; ob.manure.children.forEach(m => m.visible = true);
  const piles = ob.manure.children.map(m => ({ g: m, n: 1, r: 0.5 }));
  const wet = []; for (let i = 0; i < 3; i++) { const w = mesh(new THREE.CircleGeometry(0.4, 14), stdMat('#5d4a2a', { roughness: 1 }), Game.scene, rand(ob.x0 + 0.8, ob.x1 - 0.8), 0.08, rand(ob.zBack + 0.8, ob.zFront - 1.6), false); w.rotation.x = -Math.PI / 2; wet.push(w); piles.push({ g: w, n: 2, r: 0.55 }); }
  const kp = V(ob.x1 - 0.75, (ob.zBack + ob.zFront) / 2 + 0.6); const karre = makeWheelbarrow(); karre.position.set(kp.x, 0, kp.z); karre.rotation.y = -Math.PI / 2; Game.scene.add(karre);
  karre.loadMist.visible = false;
  Tasks.scoop({ title: '🔱 Box ausmisten', tool: 'gabel', piles, cam: V(ob.cx, (ob.zBack + ob.zFront) / 2 + 1.3, 0.3), dist: 6.5, pitch: 1.1,
    dest: { g: karre, pos: kp, r: 0.8, kind: 'karre', fill: f => { karre.loadMist.visible = true; karre.loadMist.scale.set(0.5 + f * 0.5, 0.2 + f * 0.35, 0.6 + f * 0.7); } },
    onDone: () => { wet.forEach(w => Game.scene.remove(w)); Game.scene.remove(karre);
      Game.f.mucked = true; Game.p.karre = 'mist'; ob.straw.visible = false; Game.refreshCarry(); Game.stars(1, 'Die Box ist ausgemistet! Jetzt die Schubkarre zum Misthaufen fahren.'); } });
};

// ---------- Meerschweinchen & Kaninchen: Schippe → Sack → Schubkarre ----------
Mist.small = function (kind, next) {
  const gp = kind === 'meeri', R = gp ? Ti.GP : Ti.RB, dirt = gp ? Ti.gpDirt : Ti.rbDirt, who = gp ? 'Meerschweinchen' : 'Kaninchen';
  dirt.forEach(d => { d.visible = true; d.scale.setScalar(2); });
  const gate = gp ? Ti.gpGate : Ti.rbGate, sp = V(gate.x + 1.2, R.z1 + 1.8), kp = V(gate.x - 1.3, R.z1 - 0.9);
  const sack = Mist.sack(); sack.position.set(sp.x, 0.02, sp.z); Game.scene.add(sack);
  const karre = makeWheelbarrow(); karre.position.set(kp.x, 0, kp.z); karre.rotation.y = 0.4; Game.scene.add(karre);
  Tasks.scoop({ title: `🪏 ${who}-Stall ausmisten`, tool: 'schippe', piles: dirt.map(d => ({ g: d, n: 2, r: 0.55 })), cam: V((R.x1 + R.x2) / 2, R.z1 + 2.2, 0.3), dist: 9, pitch: 1.15, yaw: Math.PI,
    dest: { g: sack, pos: sp, r: 0.55, kind: 'sack', fill: f => sack.setFill(f) },
    onDone: () => { dirt.forEach(d => d.scale.setScalar(1)); const pc = Game.player.person.carry; pc.visible = false;
      const m1 = Ti.marker(sack.position.clone().setY(0.75), '#e63946');
      Tasks.tapObjects('🪢 Sack zubinden', 'Der Sack ist voll! Tippe drauf und bind ihn oben gut zu.', [{ obj: m1, onTap: () => { Game.scene.remove(m1); sack.tie(); } }], sack.position.clone().setY(0.4), () => {
        const m2 = Ti.marker(karre.position.clone().setY(0.75), '#2fa86b');
        Tasks.tapObjects('🛒 Sack in die Schubkarre', 'Heb den Sack in die Schubkarre – tippe auf die Schubkarre!', [{ obj: m2, onTap: () => { Game.scene.remove(m2); sack.position.set(0, 0.42, 0.3); sack.rotation.x = -0.25; sack.scale.setScalar(0.85); karre.add(sack); } }], V((sp.x + kp.x) / 2, (sp.z + kp.z) / 2, 0.3), () => {
          Game.scene.remove(karre); pc.visible = true; Game.p.karre = 'sack'; Game.refreshCarry(); Game.f[(gp ? 'meeri' : 'hase') + 'Clean'] = true;
          UI.toast('🛒 Der Mistsack liegt in deiner Schubkarre. Fahr ihn nachher zum Komposthaufen!', 4000); next();
        });
        Game.camTask.dist = 5;
      });
      Game.camTask.dist = 3.5;
    } });
};

// ---------- Gerätecke & Komposthaufen zwischen den Ställen ----------
Mist.buildCorner = function (scene) {
  const x = -36.5, w = Ti.wood('#8b5a2b'), roofM = stdMat('#c8553d', { map: TEX.roof });
  // Geräteunterstand
  const g = new THREE.Group(); g.position.set(x, 0, 70.2); scene.add(g);
  bx(2.2, 1.6, 0.08, w, 0, 0.8, 0.6, g); bx(0.08, 1.6, 1.2, w, -1.1, 0.8, 0, g); bx(0.08, 1.6, 1.2, w, 1.1, 0.8, 0, g);
  const r = bx(2.5, 0.06, 1.5, roofM, 0, 1.68, -0.05, g); r.rotation.x = 0.18;
  for (let i = 0; i < 3; i++) { const t = Mist.tool('schippe'); t.rotation.set(-1.25, Math.PI, 0); t.position.set(-0.7 + i * 0.32, 0.08, 0.48); g.add(t); (Mist.shovels = Mist.shovels || []).push(t); }
  for (let i = 0; i < 3; i++) { const s = Mist.sack(); s.scale.set(0.8, 0.25, 0.8); s.position.set(0.55 + (i % 2) * 0.15, 0.02 + i * 0.12, 0.25); g.add(s); }
  Mist.barrow = makeWheelbarrow(); Mist.barrow.position.set(0.2, 0, -0.9); Mist.barrow.rotation.y = 0.2; g.add(Mist.barrow);
  { const sign = makeSign('🪏 Gerätecke', { w: 1.3, h: 0.3, y: 1.95, posts: false, border: '#a0643a' }); sign.position.set(0, 0, -0.45); sign.rotation.y = Math.PI; g.add(sign); }
  addCol(x - 1.15, 70.2 + 0.5, x + 1.15, 70.2 + 0.7);
  // Komposthaufen in einer Holzkiste
  const k = new THREE.Group(); k.position.set(x, 0, 75.6); scene.add(k);
  for (const [sx, sz, rw, rd] of [[0, 0.75, 1.9, 0.08], [-0.95, 0, 0.08, 1.5], [0.95, 0, 0.08, 1.5]]) for (let j = 0; j < 4; j++) bx(rw, 0.16, rd, w, sx, 0.1 + j * 0.2, sz, k);
  const heap = mesh(new THREE.SphereGeometry(0.85, 12, 8), stdMat('#5a3f26', { roughness: 1 }), k, 0, 0.1, 0.1); heap.scale.set(1, 0.55, 0.8);
  for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.12, 6, 5), stdMat(pick(['#c9b07a', '#7a9a3a', '#6e4d2a'])), k, rand(-0.6, 0.6), 0.45, rand(-0.4, 0.5), false).scale.y = 0.4;
  { const sign = makeSign('🌱 Kompost', { w: 1.1, h: 0.3, y: 1.15, posts: false, border: '#3cb84a' }); sign.position.set(0, 0, 0.8); sign.rotation.y = Math.PI; k.add(sign); }
  addCol(x - 1, 75.6 - 0.75, x + 1, 75.6 + 0.8);
  Mist.cornerP = V(x, 69.0); Mist.kompostP = V(x, 74.3);
};

// =====================================================================
// Meerschweinchen & Kaninchen auf den Arm nehmen
// =====================================================================
Ti.pickUp = function (a, gp) {
  const P = Game.player.person; Ti.held = a; Ti.heldGp = gp; a.state = 'held'; a.hop = 0; a.body.position.y = 0; a.body.rotation.set(0, 0, 0);
  if (a.g.parent) a.g.parent.remove(a.g); P.group.add(a.g);
  a._s = a.g.scale.x; a.g.scale.setScalar(a._s / P.ps * (gp ? 1 : 0.85)); a.g.position.set(0, 0.9, 0.2); a.g.rotation.set(0, Math.PI / 2, 0); a.g.visible = true; Ti.setShells(a.g, true);
  if (gp) Ti.wheek(2); P.anim = 'hold'; UI._actSig = '';
  UI.toast(gp ? `🐹 Du hast ${a.name} ganz vorsichtig auf dem Arm – eine Hand unter dem Po, eine am Bauch.` : `🐰 ${a.name} kuschelt sich in deinen Arm.`, 3800);
  if (gp && !Game.f.heldGp) { Game.f.heldGp = true; Game.stars(1, `${a.name} fühlt sich bei dir ganz sicher! 🐹`); }
};
Ti.putDown = function () {
  const a = Ti.held; if (!a) return; const gp = Ti.heldGp, R = gp ? Ti.GP : Ti.RB, pp = Game.player.pos;
  const inPen = pp.x > R.x1 - 1.5 && pp.x < R.x2 + 1.5 && pp.z > R.z1 - 1.5 && pp.z < R.z2 + 1.5;
  if (!inPen) { UI.toast(`Bring ${a.name} erst zurück ins Gehege ${gp ? '🐹' : '🐰'}`); return; }
  const P = Game.player.person, f = new THREE.Vector3(Math.sin(P.group.rotation.y), 0, Math.cos(P.group.rotation.y));
  let x = clamp(pp.x + f.x * 0.6, R.x1 + 0.5, R.x2 - 0.5), z = clamp(pp.z + f.z * 0.6, R.z1 + 0.5, R.z2 - 0.5);
  const av = gp ? Ti.gpAvoid : Ti.rbAvoid; if (av && av(x, z)) { x = clamp(x, R.x1 + 0.6, R.x2 - 0.6); z = R.z1 + 1.2; }
  P.group.remove(a.g); (gp ? Ti.gpG : Ti.rbG).add(a.g); a.g.scale.setScalar(a._s || (gp ? 1.25 : 1.15)); a.g.position.set(x, 0.02, z); a.g.rotation.set(0, P.group.rotation.y, 0);
  a.state = 'idle'; a.wait = rand(1, 3); a.target = null; Ti.held = null; UI._actSig = ''; P.anim = 'idle';
  if (gp) { a.hop = 0.001; Ti.wheek(1); } UI.toast(`${a.name} flitzt wieder los! ${gp ? '🐹' : '🐰'}`);
};
Ti.cuddleHeld = function () {
  const a = Ti.held; if (!a) return; Game.player.person.anim = 'rub'; setTimeout(() => { if (Ti.held === a) Game.player.person.anim = 'hold'; }, 1300);
  if (Ti.heldGp) { Ti.wheek(3); UI.toast(pick([`🐹 ${a.name} macht ganz leise „brrrr“ – das heißt, es fühlt sich wohl.`, `🐹 ${a.name} schnuppert an deiner Hand.`, `🐹 ${a.name} kuschelt sich in deinen Arm.`])); }
  else UI.toast(pick([`🐰 ${a.name} mümmelt zufrieden.`, `🐰 ${a.name} legt die Ohren an und genießt es.`]));
};

// =====================================================================
// Anschlüsse
// =====================================================================
ITEMS.schippe = ITEMS.schippe || { n: 'Schippe', i: '🪏' };
{
  const _acts = Game.actions;
  Game.actions = function () {
    if (Ti.held && Game.p && Game.player.mode === 'walk') return [
      { icon: '💕', label: `${Ti.held.name} streicheln`, fn: () => Ti.cuddleHeld(), cls: 'pink' },
      { icon: '⬇️', label: `${Ti.held.name} absetzen`, fn: () => Ti.putDown() }];
    const A = _acts(); if (!Game.p || Adv.away() || !Ti.built || !Mist.cornerP || Game.player.mode !== 'walk' || Game.player.bike) return A;
    const pp = Game.player.pos, B = [];
    // auf den Arm nehmen (über den Zaun oder drinnen im Gehege)
    const near = (list, gp) => { let best = null, bd = 2.0; list.forEach(a => { if (a.state === 'held') return; const w = a.g.getWorldPosition(new THREE.Vector3()); const d = dist2(w.x, w.z, pp.x, pp.z); if (d < bd) { bd = d; best = a; } }); return best; };
    const g1 = near(Ti.gp, true); if (g1) B.push({ icon: '🤲', label: `${g1.name} auf den Arm nehmen`, fn: () => Ti.pickUp(g1, true), cls: 'pink' });
    const r1 = near(Ti.rb, false); if (r1) B.push({ icon: '🤲', label: `${r1.name} auf den Arm nehmen`, fn: () => Ti.pickUp(r1, false) });
    // Gerätecke
    if (dist2(pp.x, pp.z, Mist.cornerP.x, Mist.cornerP.z) < 2.6) {
      if (!Game.has('schippe')) B.push({ icon: '🪏', label: 'Schippe, Sack & Schubkarre nehmen', fn: () => { Game.give('schippe'); if (!Game.has('schubkarre')) { Game.give('schubkarre'); Game.p.tiKarre = true; Mist.barrow.visible = false; } Mist.shovels[0].visible = false; Game.freeGoal = null; UI.sfx('ok'); UI.toast('🪏 Jetzt ab ins Gehege – tippe dort auf „versorgen“.'); }, cls: 'pink' });
      else if (Game.p.karre !== 'sack') B.push({ icon: '↩', label: 'Schippe & Schubkarre zurückstellen', fn: () => { Game.take('schippe'); Mist.shovels[0].visible = true; if (Game.p.tiKarre && Game.p.karre !== 'mist') { Game.take('schubkarre'); Game.p.tiKarre = false; Game.p.karre = 'leer'; Mist.barrow.visible = true; } Game.refreshCarry(); } });
    }
    if (Game.p.karre === 'sack' && dist2(pp.x, pp.z, Mist.kompostP.x, Mist.kompostP.z) < 2.8) B.push({ icon: '🌱', label: 'Mistsack auf den Kompost kippen', fn: () => { Game.p.karre = 'leer'; Game.refreshCarry(); UI.sfx('ok'); Game.stars(1, 'Der Mist ist auf dem Kompost – daraus wird gute Erde! 🌱'); Game.save(); }, cls: 'pink' });
    return B.concat(A);
  };
  const _rc = Game.refreshCarry;
  Game.refreshCarry = function () {
    _rc(); const c = Game.player && Game.player.person.carry; if (!c || Game.p.karre !== 'sack' || !Game.has('schubkarre')) return;
    const s = Mist.sack(); s.tie(); s.scale.setScalar(0.8); s.position.set(0, 0.5, 0.95); s.rotation.x = -0.3; c.add(s);
  };
  const _goal = Game.goal; Game.goal = function () { const gl = _goal(); if (!Game.p || Adv.away() || Game.player.mode === 'ride' || !Mist.kompostP) return gl;
    if (Ti.held) return { p: (Ti.heldGp ? Ti.gpSpot : Ti.rbSpot) || gl.p, t: `${Ti.heldGp ? '🐹' : '🐰'} Du hast ${Ti.held.name} auf dem Arm` };
    if (Game.p.karre === 'sack' && !Tasks.cur) return { p: Mist.kompostP, t: '🌱 Fahr den Mistsack mit der Schubkarre zum Komposthaufen' }; return gl; };
}
