'use strict';
// ===== Minispiele & Räume: Putzen, Satteln, Trensen, Füttern, Ausmisten, Büro, Sattelkammer ... =====
const Tasks = { cur: null };
const SPOT = {
  mud: { c: '#5a3a1a', s: 0.3 }, dust: { c: '#e0cc9e', s: 0.32 }, legmud: { c: '#4a3018', s: 0.2 }, hoof: { c: '#3a2818', s: 0.17 },
  tangle: { c: '#8a8a8a', s: 0.2 }, face: { c: '#b89a6a', s: 0.12 }, sweat: { c: '#ffffff', s: 0.32 },
};
function partOf(h, part) { return part === 'head' ? h.head : part === 'neck' ? h.neck : part === 'tail' ? h.tail : part.startsWith('leg') ? h.legs[+part[3]].knee : h.body; }
function toolMesh(id) {
  const t = DATA.tools.find(x => x.id === id); const g = new THREE.Group(); const m = stdMat(t ? t.color : '#fff', { roughness: 0.4 });
  if (id === 'striegel') mesh(new THREE.TorusGeometry(0.07, 0.025, 6, 14), m, g).rotation.x = Math.PI / 2;
  else if (id === 'hufkratzer') { mesh(new THREE.BoxGeometry(0.03, 0.14, 0.03), m, g); mesh(new THREE.BoxGeometry(0.02, 0.02, 0.06), stdMat('#aaa', { metalness: 0.8 }), g, 0, -0.08, 0.02); }
  else if (id === 'schweissmesser') mesh(new THREE.TorusGeometry(0.09, 0.012, 6, 14, Math.PI), m, g);
  else if (id === 'schwamm') mesh(new THREE.BoxGeometry(0.1, 0.06, 0.07), m, g);
  else { mesh(new THREE.BoxGeometry(0.08, 0.04, 0.16), m, g); mesh(new THREE.BoxGeometry(0.07, 0.03, 0.15), stdMat('#3a2a20'), g, 0, -0.03, 0); }
  g.position.y = -0.04; return g;
}
Tasks.genSpots = function (h, type, n) {
  const out = []; const bF = h.bF, by = h.bodyY;
  for (let i = 0; i < n; i++) {
    if (type === 'mud' || type === 'dust' || type === 'sweat') {
      const s = i % 2 ? 1 : -1; const th = rand(0.35, 1.45); const z = type === 'sweat' ? rand(-0.3, 0.7) : rand(-0.85, 0.85); const r = 0.48;
      if (type === 'sweat' && i % 4 === 3) { out.push({ part: 'neck', p: new THREE.Vector3(s * 0.2, rand(0.2, 0.7), 0.05) }); continue; }
      out.push({ part: 'body', p: h.surfacePoint(z / h.LZ, s * th, 0.035) });
    } else if (type === 'legmud') { const li = i % 4; const lg = h.legs[li]; out.push({ part: 'leg' + li, p: new THREE.Vector3((li % 2 ? -1 : 1) * 0.07, -rand(0.05, 0.35) * h.legH, 0.05) }); }
    else if (type === 'hoof') { const lg = h.legs[i % 4]; out.push({ part: 'leg' + (i % 4), p: lg.hoof.position.clone().add(new THREE.Vector3((i % 2 ? -1 : 1) * 0.06, 0, 0.08)) }); }
    else if (type === 'tangle') {
      if (i % 3 === 2) out.push({ part: 'tail', p: new THREE.Vector3(0.09, -0.35 - (i % 4) * 0.15, -0.05) });
      else { const y = 0.15 + (i / n) * (h.neckLen - 0.2); out.push({ part: 'neck', p: new THREE.Vector3(0.1, y, h.crestZ(y / h.neckLen) + 0.06) }); }
    } else if (type === 'face') { const opts = [[0.45, 1.35], [0.45, -1.35], [0.8, 0]]; out.push({ part: 'head', p: h.headPt(opts[i % 3][0], opts[i % 3][1], 0.03, new THREE.Vector3()) }); }
  }
  return out;
};
Tasks.addSpot = function (T, type, part, p) {
  const st = SPOT[type]; const m = new THREE.SpriteMaterial({ map: TEX.splat, color: st.c, transparent: true, opacity: type === 'sweat' ? 0.8 : 0.95, depthWrite: false });
  const s = new THREE.Sprite(m); s.scale.set(st.s, st.s, 1); s.position.copy(p); partOf(T.horse, part).add(s); s.renderOrder = 3;
  T.spots.push({ type, s, a: 1, part });
};
Tasks.clearSpots = function (T) { T.spots.forEach(sp => { sp.s.parent && sp.s.parent.remove(sp.s); sp.s.material.dispose(); }); T.spots = []; };

function taskUI(html) { const el = $('taskui'); el.innerHTML = html; el.style.display = html ? 'flex' : 'none'; return el; }

// ---------- PUTZEN (du entscheidest selbst, wann es sauber genug ist) ----------
Tasks.groom = function (h, types, title, onDone) {
  const T = Tasks.cur = { kind: 'groom', horse: h, spots: [], types, tool: null, onDone, total: {}, title, hooves: null };
  const counts = { mud: 9, dust: 4, legmud: 6, hoof: 4, tangle: 6, face: 3, sweat: 8 };
  types.filter(t => t !== 'hoof').forEach(t => Tasks.genSpots(h, t, counts[t]).forEach(s => Tasks.addSpot(T, t, s.part, s.p)));
  if (types.includes('hoof')) T.hooves = [0, 1, 2, 3].map(() => ({ dirt: rand(0.8, 1.2), made: false }));
  T.startCount = T.spots.length + (types.includes('mud') ? counts.mud : 0) + (T.hooves ? 12 : 0);
  Game.startTask(); Game.placeBeside(h, 1.4);
  Game.setTaskCam(h.pos.clone().add(new THREE.Vector3(0, h.bodyY * h.S, 0)), 3.8 * Math.max(0.75, h.S), 0.25);
  const tools = DATA.tools.filter(t => types.includes(t.spot) || (t.spot === 'mud' && types.includes('mud')));
  if (types.includes('mud') && !tools.find(t => t.id === 'kardaetsche')) tools.push(DATA.tools.find(t => t.id === 'kardaetsche'));
  T.tools = tools; Tasks.renderGroomUI();
};
// Huf hochheben: Dreck sitzt unten in der Sohle
Tasks.liftHoof = function (i) {
  const T = Tasks.cur, h = T.horse; if (!T.hooves) return; Tasks.setHoofDown(true);
  h.liftLeg = i; T.lifted = i; const lg = h.legs[i], H = T.hooves[i];
  if (!H.made) { H.made = true; const n = Math.ceil(H.dirt * 3); H.spots = [];
    const l = -lg.hoof.position.y - 0.05; for (let k = 0; k < n; k++) { const p = new THREE.Vector3(rand(-0.035, 0.035), -l - 0.11, 0.035 + rand(-0.035, 0.035)); Tasks.addSpot(T, 'hoof', 'leg' + i, p); const sp = T.spots[T.spots.length - 1]; sp.leg = i; sp.s.scale.setScalar(0.12); sp.s.material.depthTest = false; sp.s.renderOrder = 12; } }
  T.spots.filter(sp => sp.type === 'hoof').forEach(sp => sp.s.visible = sp.leg === i);
  Tasks.hoofCam(); [250, 500, 900, 1500].forEach(ms => setTimeout(Tasks.hoofCam, ms));
  UI.sfx('click'); Tasks.renderGroomUI();
};
Tasks.hoofCam = function () {
  const T = Tasks.cur; if (!T || T.lifted == null) return; const h = T.horse, lg = h.legs[T.lifted];
  h.group.updateMatrixWorld(true); const wp = lg.hoof.getWorldPosition(new THREE.Vector3()); const hipW = lg.hip.getWorldPosition(new THREE.Vector3());
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(h.group.quaternion).setY(0).normalize();
  const out = hipW.clone().sub(h.pos).setY(0); out.sub(fwd.clone().multiplyScalar(out.dot(fwd))).normalize();
  const dir = fwd.clone().multiplyScalar(-0.95).add(out.multiplyScalar(0.6));
  Game.camTask.target = wp.clone(); Game.camTask.tgtY = Math.max(0.3, wp.y); Game.camTask.pitch = 0.45; Game.camTask.dist = 1.7; Game.camTask.yaw = Math.atan2(dir.x, dir.z);
};
Tasks.setHoofDown = function (quiet) {
  const T = Tasks.cur; if (!T || T.lifted == null) return; T.horse.liftLeg = -1; T.lifted = null;
  T.spots.filter(sp => sp.type === 'hoof').forEach(sp => sp.s.visible = false);
  if (!quiet) { Game.camTask.pitch = 0.05; Game.camTask.dist = 3.2; Tasks.renderGroomUI(); }
};
Tasks.tapLeg = function (sx, sy) {
  const T = Tasks.cur, h = T.horse; let best = -1, bd = 1e9;
  h.legs.forEach((lg, i) => { const p = lg.hoof.getWorldPosition(new THREE.Vector3()).setY(0.35 * h.S).project(Game.camera); const d = Math.hypot((p.x * 0.5 + 0.5) * innerWidth - sx, (-p.y * 0.5 + 0.5) * innerHeight - sy); if (d < bd) { bd = d; best = i; } });
  if (best >= 0 && bd < 120 && best !== T.lifted) { Tasks.liftHoof(best); return true; } return false;
};
Tasks.renderGroomUI = function () {
  const T = Tasks.cur; const tool = DATA.tools.find(x => x.id === T.tool); const hoofTool = T.tool === 'hufkratzer';
  const legName = i => ['vorne links', 'vorne rechts', 'hinten links', 'hinten rechts'][i] || '';
  let hint = tool ? tool.hint : '👆 Such dir ein Putzzeug aus. Dann reibst du mit dem Finger über das Fell. Du entscheidest selbst, wann es sauber genug ist.';
  if (hoofTool) hint = T.lifted == null ? `👆 Tippe auf ein Bein – dann hebt ${T.horse.look.name} den Huf hoch.` : `🪝 Kratz den Dreck aus der Hufsohle (${legName(T.lifted)}). Wenn du zufrieden bist: Huf absetzen.`;
  taskUI(`<div class="tbar"><div class="ttitle">🧰 ${T.title}</div>
   <div class="tools">${T.tools.map(t => `<button class="tool ${T.tool === t.id ? 'on' : ''}" data-t="${t.id}" style="--c:${t.color}"><span class="ti">${t.icon}</span><span>${t.name}</span></button>`).join('')}</div>
   <div class="thint">${hint}</div>
   <div class="trow"><button class="btn small" id="camL">⟲</button><button class="btn small" id="camR">⟳</button>${T.lifted != null ? '<button class="btn small" id="hoofDown">🦶 Huf absetzen</button>' : '<button class="btn small" id="camD">🦶 Beine</button>'}<button class="btn small" id="camU">🐴 Ganz</button><button class="btn pink" id="gdone">Ich bin fertig</button></div></div>`);
  $('taskui').querySelectorAll('.tool').forEach(b => b.onclick = () => { UI.sfx('click'); T.tool = b.dataset.t; Game.player.person.setHand(toolMesh(T.tool)); $('cursorTool').textContent = DATA.tools.find(x => x.id === T.tool).icon; if (T.tool === 'hufkratzer') { Game.camTask.pitch = 0.05; Game.camTask.tgtY = 0.35; } else Tasks.setHoofDown(true); Tasks.renderGroomUI(); });
  $('camL').onclick = () => Game.camTask.yaw -= 0.7; $('camR').onclick = () => Game.camTask.yaw += 0.7;
  if ($('camD')) $('camD').onclick = () => { Game.camTask.pitch = 0.05; Game.camTask.tgtY = 0.35; };
  if ($('hoofDown')) $('hoofDown').onclick = () => Tasks.setHoofDown();
  $('camU').onclick = () => { Tasks.setHoofDown(true); Game.camTask.pitch = 0.25; Game.camTask.tgtY = null; Game.camTask.dist = 3.8 * Math.max(0.75, T.horse.S); Game.camTask.target = T.horse.pos.clone().add(new THREE.Vector3(0, T.horse.bodyY * T.horse.S, 0)); };
  $('gdone').onclick = () => Tasks.finishGroom();
};
Tasks.finishGroom = function () {
  const T = Tasks.cur; Tasks.setHoofDown(true);
  const hoofLeft = T.hooves ? T.hooves.reduce((s, H) => s + (H.made ? T.spots.filter(sp => sp.type === 'hoof' && sp.leg === T.hooves.indexOf(H)).length : 3), 0) : 0;
  const frac = 1 - (T.spots.filter(sp => sp.type !== 'hoof').length + hoofLeft) / Math.max(1, T.startCount);
  Tasks.clearSpots(T); Game.player.person.setHand(null); $('cursorTool').textContent = ''; taskUI(''); Tasks.cur = null; Game.endTask();
  T.horse.headTarget = 0; UI.sfx('nicker'); if (T.onDone) T.onDone(frac);
};
Tasks.rub = function (sx, sy, dx, dy) {
  const T = Tasks.cur; if (!T || T.kind !== 'groom' || !T.tool) return;
  const tool = DATA.tools.find(x => x.id === T.tool); const cam = Game.camera; const d = Math.hypot(dx, dy); if (d < 0.5) return;
  let factor = 1;
  if (tool.id === 'striegel') { const a = Math.atan2(dy, dx); if (T.lastA != null) { const da = Math.abs(angDiff(T.lastA, a)); T.curv = lerp(T.curv || 0, da, 0.3); } T.lastA = a; factor = (T.curv || 0) < 0.09 ? 0 : clamp((T.curv || 0) * 4, 0.35, 1.2); if (factor === 0) { T.straightT = (T.straightT || 0) + 1; if (T.straightT > 40) { T.straightT = 0; UI.toast('🔄 Mit dem Striegel macht man <b>kleine Kreise</b>.'); } } }
  // Kardätsche: nur von vorne nach hinten (Richtung Schweif) – Wurzelbürste: nur von oben nach unten
  if (tool.id === 'kardaetsche' || tool.id === 'wurzel') {
    let ok;
    if (tool.id === 'wurzel') ok = dy / d > 0.45;
    else { const H = T.horse, a = H.pos.clone().setY(H.bodyY * H.S).project(cam), b = H.pos.clone().setY(H.bodyY * H.S).add(new THREE.Vector3(-Math.sin(H.heading), 0, -Math.cos(H.heading))).project(cam);
      let tx = (b.x - a.x) * innerWidth, ty = -(b.y - a.y) * innerHeight; const tl = Math.hypot(tx, ty);
      ok = tl < 5 ? true : (dx * tx + dy * ty) / (tl * d) > 0.45; }
    if (!ok) { factor = 0; T.wrongT = (T.wrongT || 0) + 1; if (T.wrongT > 30) { T.wrongT = 0; UI.toast(tool.id === 'wurzel' ? '⬇️ Mit der Wurzelbürste bürstet man <b>von oben nach unten</b>.' : '➡️ Mit der Kardätsche bürstet man <b>von vorne nach hinten</b> – Richtung Schweif, mit dem Fell.'); } }
  }
  Tasks.reach(sx, sy);
  let hit = false; const w = innerWidth, h = innerHeight;
  for (const sp of T.spots.slice()) {
    if (sp.type !== tool.spot) continue; if (sp.type === 'hoof' && sp.leg !== T.lifted) continue;
    const wp = sp.s.getWorldPosition(new THREE.Vector3()); const pr = wp.clone().project(cam);
    const px = (pr.x * 0.5 + 0.5) * w, py = (-pr.y * 0.5 + 0.5) * h; if (Math.hypot(px - sx, py - sy) > (sp.type === 'hoof' ? 45 : 55)) continue;
    if (sp.type !== 'hoof') { Game.raycaster.setFromCamera(new THREE.Vector2(pr.x, pr.y), cam); const hits = Game.raycaster.intersectObject(T.horse.group, true).filter(x => !x.object.isSprite);
      if (hits.length && hits[0].distance < cam.position.distanceTo(wp) - 0.3 * T.horse.S) continue; }
    if (factor <= 0) { hit = true; continue; }
    hit = true; sp.a -= d / (sp.type === 'hoof' ? 160 : 260) * factor; const k = Math.max(0, sp.a); const base = sp.type === 'hoof' ? 0.12 : SPOT[sp.type].s; sp.s.material.opacity = 0.15 + 0.8 * k; sp.s.scale.setScalar(base * (0.4 + 0.6 * k));
    if (sp.a <= 0) {
      sp.s.parent.remove(sp.s); T.spots.splice(T.spots.indexOf(sp), 1);
      if (sp.type === 'mud') Tasks.addSpot(T, 'dust', sp.part, sp.s.position.clone());
    }
  }
  if (hit) { Game.player.person.anim = 'rub'; T.rubT = 0.3; if (Math.random() < 0.25) UI.sfx('scrub'); }
};

// ---------- SCHRITT-FÜR-SCHRITT: Sachen zum Pferd ziehen, Schnallen & Riemen mit dem Finger wischen ----------
Tasks.steps = function (h, title, steps, onDone) {
  const T = Tasks.cur = { kind: 'steps', horse: h, steps, i: 0, taps: 0, onDone, title };
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.12, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); ring.renderOrder = 10; T.marker = ring;
  Game.startTask(); Game.placeBeside(h, 1.3); Tasks.stepShow();
};
Tasks.stepTarget = function () { const T = Tasks.cur; return T.marker.getWorldPosition(new THREE.Vector3()); };
Tasks.stepShow = function () {
  const T = Tasks.cur, st = T.steps[T.i]; const part = partOf(T.horse, st.part); part.add(T.marker); T.marker.position.set(...st.p); T.marker.scale.setScalar(st.part === 'head' ? 0.8 : 1.4);
  T.marker.visible = !st.item; T.marker.material.opacity = 0.4;
  const wp = T.marker.getWorldPosition(new THREE.Vector3());
  Game.setTaskCam(wp, st.part === 'head' ? 2.4 : 3.4 * Math.max(0.8, T.horse.S), st.pitch != null ? st.pitch : 0.2);
  const how = st.item ? `✋ Zieh <b>${st.item}</b> mit dem Finger zum Pferd.` : `👉 Wisch mit dem Finger über die Stelle${(st.taps || 1) > 1 ? ` – ${st.taps}x (${T.taps}/${st.taps})` : ''}.`;
  taskUI(`<div class="tbar"><div class="ttitle">${T.title}</div><div class="steps">${T.steps.map((x, i) => `<span class="${i < T.i ? 'ok' : i === T.i ? 'now' : ''}">${i < T.i ? '✔' : i + 1}</span>`).join('')}</div>
   <div class="thint big">${st.t}</div><div class="thint">${how}</div>
   ${st.item ? `<div class="dragtray"><div class="dragitem" id="dragItem">${st.icon || '🧺'}<small>${st.item}</small></div></div>` : ''}
   <div class="trow"><button class="btn small" id="camL">⟲</button><button class="btn small" id="camR">⟳</button><button class="btn small gray" id="scancel">Abbrechen</button></div></div>`);
  $('camL').onclick = () => Game.camTask.yaw -= 0.7; $('camR').onclick = () => Game.camTask.yaw += 0.7;
  $('scancel').onclick = () => { T.marker.parent && T.marker.parent.remove(T.marker); taskUI(''); Tasks.cur = null; Game.endTask(); };
  const di = $('dragItem'); if (di) di.onpointerdown = e => Tasks.itemDrag(e, di);
};
// Gegenstand (Sattel, Decke, Halfter …) aus der Ablage aufs Pferd ziehen
Tasks.itemDrag = function (e, el) {
  e.preventDefault(); const T = Tasks.cur; const ghost = el.cloneNode(true); ghost.classList.add('ghost'); document.body.appendChild(ghost);
  const place = (x, y) => { ghost.style.left = x + 'px'; ghost.style.top = y + 'px'; }; place(e.clientX, e.clientY); el.style.opacity = 0.3;
  T.marker.visible = true; T.marker.material.opacity = 0.25;
  const near = (x, y) => { const p = Tasks.stepTarget().project(Game.camera); return Math.hypot((p.x * 0.5 + 0.5) * innerWidth - x, (-p.y * 0.5 + 0.5) * innerHeight - y) < 110; };
  const mv = ev => { place(ev.clientX, ev.clientY); T.marker.material.opacity = near(ev.clientX, ev.clientY) ? 0.8 : 0.25; };
  const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); ghost.remove(); el.style.opacity = 1;
    if (Tasks.cur !== T) return; if (near(ev.clientX, ev.clientY)) Tasks.stepDone(); else { T.marker.visible = false; UI.toast(`Das muss ${T.steps[T.i].where || 'ans Pferd'} 🙂`); } };
  addEventListener('pointermove', mv); addEventListener('pointerup', up);
};
// Wischen über Schnallen & Riemen
Tasks.stepDown = function (sx, sy) {
  const T = Tasks.cur, st = T.steps[T.i]; if (st.item) return false;
  const p = Tasks.stepTarget().project(Game.camera); if (Math.hypot((p.x * 0.5 + 0.5) * innerWidth - sx, (-p.y * 0.5 + 0.5) * innerHeight - sy) > 110) return false;
  T.swipe = 0; T.marker.material.opacity = 0.75; return true;
};
Tasks.stepMove = function (dx, dy) {
  const T = Tasks.cur; if (!T || T.kind !== 'steps' || T.swipe == null) return; T.swipe += Math.hypot(dx, dy); Game.player.person.anim = 'rub'; T.rubT = 0.3;
  if (T.swipe > 70) { T.swipe = null; const st = T.steps[T.i]; T.taps++; UI.sfx('click'); if (T.taps < (st.taps || 1)) { Tasks.stepShow(); return; } Tasks.stepDone(); }
};
Tasks.stepUp = function () { const T = Tasks.cur; if (T && T.kind === 'steps') { T.swipe = null; T.marker.material.opacity = 0.4; } };
Tasks.stepTap = function () { };
Tasks.stepDone = function () {
  const T = Tasks.cur, st = T.steps[T.i]; Game.player.person.anim = 'rub'; T.rubT = 0.4;
  if (st.apply) st.apply(); UI.sfx('ok');
  T.i++; T.taps = 0;
  if (T.i >= T.steps.length) { T.marker.parent && T.marker.parent.remove(T.marker); taskUI(''); Tasks.cur = null; Game.endTask(); if (T.onDone) T.onDone(); }
  else Tasks.stepShow();
};
const STEP = {
  halterOn: h => [
    { t: 'Halfter über die Nase schieben', item: 'das Halfter', icon: '🟣', where: 'an den Kopf', part: 'head', p: [0, 0.05, 0.42], apply: () => h.setGear({ halter: true }) },
    { t: 'Genickstück hinter die Ohren legen', part: 'head', p: [0, 0.2, -0.12] },
    { t: 'Schnalle am Genick zumachen', part: 'head', p: [0.17, 0.08, -0.08] },
    { t: 'Strick unten am Halfter einhaken', part: 'head', p: [0, -0.18, 0.3] },
  ],
  bridleOn: h => [
    { t: 'Zügel über den Hals legen', part: 'neck', p: [0, 0.55, -0.15] },
    { t: 'Halfter abnehmen', part: 'head', p: [0.15, 0.05, 0.2], apply: () => h.setGear({ halter: false }) },
    { t: 'Gebiss vorsichtig ins Maul geben', item: 'die Trense', icon: '🔗', where: 'ans Maul', part: 'head', p: [0, -0.08, 0.5], apply: () => h.setGear({ bridle: true }) },
    { t: 'Genickstück über die Ohren ziehen', part: 'head', p: [0, 0.22, -0.06] },
    { t: 'Kehlriemen schließen', part: 'head', p: [0.12, -0.12, -0.05] },
    { t: 'Nasenriemen schließen', part: 'head', p: [0.13, 0, 0.3] },
  ],
  saddleOn: h => [
    { t: 'Satteldecke auf den Rücken legen', item: 'die Satteldecke', icon: '🟦', where: 'auf den Rücken', part: 'body', p: [0, h.backY + 0.05, 0.15], apply: () => h.setGear({ pad: true }) },
    { t: 'Sattel vorsichtig draufsetzen', item: 'den Sattel', icon: '🏇', where: 'auf die Satteldecke', part: 'body', p: [0, h.backY + 0.15, 0.1], apply: () => { h.stirrupsUp = true; h.setGear({ saddle: true }); } },
    { t: 'Sattelgurt unter dem Bauch durchholen', part: 'body', p: [0, h.bodyY - 0.45, 0.42], pitch: 0.05 },
    { t: 'Gurt Loch für Loch festziehen', part: 'body', p: [0.45 * h.bF, h.bodyY - 0.1, 0.42], taps: 3 },
    { t: 'Steigbügel runterlassen', part: 'body', p: [0.48 * h.bF, h.bodyY - 0.15, 0.25], apply: () => { h.stirrupsUp = false; } },
  ],
  saddleOff: h => [
    { t: 'Steigbügel hochziehen', part: 'body', p: [0.48 * h.bF, h.bodyY - 0.15, 0.25], apply: () => { h.stirrupsUp = true; } },
    { t: 'Sattelgurt aufmachen', part: 'body', p: [0.45 * h.bF, h.bodyY - 0.1, 0.42] },
    { t: 'Sattel abnehmen', part: 'body', p: [0, h.backY + 0.15, 0.1], apply: () => h.setGear({ saddle: false }) },
    { t: 'Satteldecke abnehmen', part: 'body', p: [0, h.backY + 0.05, 0.15], apply: () => h.setGear({ pad: false }) },
  ],
  bridleOff: h => [
    { t: 'Nasenriemen öffnen', part: 'head', p: [0.13, 0, 0.3] },
    { t: 'Kehlriemen öffnen', part: 'head', p: [0.12, -0.12, -0.05] },
    { t: 'Trense über die Ohren abnehmen', part: 'head', p: [0, 0.22, -0.06], apply: () => h.setGear({ bridle: false }) },
    { t: 'Halfter wieder anlegen', item: 'das Halfter', icon: '🟣', where: 'an den Kopf', part: 'head', p: [0, 0.05, 0.42], apply: () => h.setGear({ halter: true }) },
  ],
  blanketOn: h => [
    { t: 'Decke über den Rücken legen', item: 'die Decke', icon: '🧣', where: 'über den Rücken', part: 'body', p: [0, h.backY + 0.1, 0], apply: () => h.setGear({ blanket: true, cooler: false }) },
    { t: 'Brustverschluss zumachen', part: 'body', p: [0.25, h.bodyY + 0.05, 1.05] },
    { t: 'Bauchgurte schließen', part: 'body', p: [0.4 * h.bF, h.bodyY - 0.3, 0.3], pitch: 0.08 },
    { t: 'Beinriemen festmachen', part: 'body', p: [0.35 * h.bF, h.bodyY - 0.2, -0.85] },
  ],
  coolerOn: h => [
    { t: 'Abschwitzdecke über den Rücken legen', item: 'die Abschwitzdecke', icon: '🟫', where: 'über den Rücken', part: 'body', p: [0, h.backY + 0.1, 0], apply: () => h.setGear({ blanket: true, cooler: true }) },
    { t: 'Brustverschluss zumachen', part: 'body', p: [0.25, h.bodyY + 0.05, 1.05] },
  ],
  coolerOff: h => [
    { t: 'Brustverschluss öffnen', part: 'body', p: [0.25, h.bodyY + 0.05, 1.05] },
    { t: 'Abschwitzdecke abnehmen und über die Boxentür hängen', part: 'body', p: [0, h.backY + 0.1, 0], apply: () => h.setGear({ blanket: false, cooler: false }) },
  ],
  blanketOff: h => [
    { t: 'Beinriemen öffnen', part: 'body', p: [0.35 * h.bF, h.bodyY - 0.2, -0.85] },
    { t: 'Bauchgurte öffnen', part: 'body', p: [0.4 * h.bF, h.bodyY - 0.3, 0.3], pitch: 0.08 },
    { t: 'Brustverschluss öffnen', part: 'body', p: [0.25, h.bodyY + 0.05, 1.05] },
    { t: 'Decke abnehmen und zusammenlegen', part: 'body', p: [0, h.backY + 0.1, 0], apply: () => h.setGear({ blanket: false }) },
  ],
};

// ---------- ANTIPPEN (Ausmisten, Einstreuen, Heu) ----------
Tasks.tapObjects = function (title, hint, objs, camTarget, onDone) {
  const T = Tasks.cur = { kind: 'tap', objs: objs.slice(), total: objs.length, onDone, title, hint };
  Game.startTask(); Game.setTaskCam(camTarget, 6, 0.95); Tasks.renderTapUI();
};
Tasks.renderTapUI = function () {
  const T = Tasks.cur; taskUI(`<div class="tbar"><div class="ttitle">${T.title}</div><div class="thint big">${T.hint}</div><div class="prog"><div style="width:${Math.round((1 - T.objs.length / T.total) * 100)}%"></div></div>
   <div class="trow"><button class="btn small" id="camL">⟲</button><button class="btn small" id="camR">⟳</button></div></div>`);
  $('camL').onclick = () => Game.camTask.yaw -= 0.7; $('camR').onclick = () => Game.camTask.yaw += 0.7;
};
Tasks.tapAt = function (sx, sy) {
  const T = Tasks.cur; const v = new THREE.Vector2(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1);
  Game.raycaster.setFromCamera(v, Game.camera); Game.raycaster.camera = Game.camera;
  let best = null, bd = 1e9; const w = innerWidth, h = innerHeight;
  for (const o of T.objs) { const p = o.obj.getWorldPosition(new THREE.Vector3()).project(Game.camera); const d = Math.hypot((p.x * 0.5 + 0.5) * w - sx, (-p.y * 0.5 + 0.5) * h - sy); if (d < bd) { bd = d; best = o; } }
  if (!best || bd > 70) return;
  UI.sfx('scrub'); Game.player.person.anim = 'rub'; T.rubT = 0.4; best.onTap();
  T.objs.splice(T.objs.indexOf(best), 1); Tasks.renderTapUI();
  if (!T.objs.length) { taskUI(''); Tasks.cur = null; Game.endTask(); UI.sfx('ok'); if (T.onDone) T.onDone(); }
};

// ---------- BÜRO: Liste ----------
Tasks.office = function () {
  const f = Game.f, d = Game.p.d;
  if (Game.phaseName() === 'abend' && Game.dayComplete()) { Game.endDay(); return; }
  const others = DATA.activities.map(a => ({ a, who: [pick(DATA.kidNames), pick(DATA.kidNames)].filter((x, i, arr) => arr.indexOf(x) === i) }));
  const sel = new Set(d.signed);
  const render = (card) => {
    card.querySelector('.mbody').innerHTML = `<div class="paper"><div class="ptitle">📋 Tagesliste – Tag ${Game.p.day}</div>
     <p>${NPC.boss.name}: <i>„Hallo ${Game.p.name}! Schön, dass du da bist. Was möchtest du heute machen? Du kannst bis zu <b>3 Sachen</b> ankreuzen.“</i></p>
     ${others.map(({ a, who }) => `<label class="pline ${sel.has(a.id) ? 'on' : ''} ${f.signed ? 'lock' : ''}" data-a="${a.id}"><span class="box">${sel.has(a.id) ? '✔' : ''}</span><span class="pi">${a.icon}</span><span class="pn"><b>${a.name}</b><small>${a.where}${a.teacher ? ' · mit ' + a.teacher : ''}${a.group ? ' · auch: ' + who.join(', ') : ''}</small></span>${d.done[a.id] ? '<span class="pdone">erledigt ⭐</span>' : ''}</label>`).join('')}
     <p class="hint">${sel.size}/3 ausgewählt${f.signed ? ' – du bist schon eingetragen!' : ''}</p></div>`;
    if (f.signed) return;
    card.querySelectorAll('.pline').forEach(l => l.onclick = () => { const id = l.dataset.a; if (sel.has(id)) sel.delete(id); else if (sel.size < 3) sel.add(id); else UI.toast('Höchstens 3 Sachen pro Tag!'); UI.sfx('click'); render(card); });
  };
  UI.modal({
    title: '🏠 Büro vom Stallleiter', wide: true, onOpen: render,
    buttons: f.signed ? [{ label: 'Schließen' }] : [{ label: 'Eintragen ✍️', cls: 'pink', fn: () => { if (!sel.size) { UI.toast('Kreuz mindestens 1 Sache an!'); return true; } d.signed = [...sel]; f.signed = true; Game.stars(1, 'Du hast dich in die Liste eingetragen!'); Game.save(); if (Game.phaseName() === 'morgen' && !f.morningFed) UI.toast('🥕 Jetzt ist <b>Fütterungszeit</b>! Ab in die Futterkammer.'); } }, { label: 'Später', cls: 'gray' }],
  });
};

// ---------- SATTELKAMMER ----------
Tasks.tackRoom = function () {
  const groups = [['Zum Putzen & Führen', ['halfter', 'strick', 'putzkasten']], ['Zum Reiten', ['sattel', 'satteldecke', 'trense']], ['Für die Nacht', ['decke']]];
  const render = card => {
    card.querySelector('.mbody').innerHTML = `<p>Das ist der Sattelschrank von <b>${Game.p.horse.name}</b> 💖. Tippe auf die Sachen, um sie zu nehmen oder zurückzulegen.</p>` +
      Game.rewardSection() + groups.map(([n, ids]) => `<h4>${n}</h4><div class="items">${ids.map(id => { const onHorse = Game.itemOnHorse(id); const has = Game.has(id); return `<button class="item ${has ? 'on' : ''} ${onHorse ? 'used' : ''}" data-i="${id}" ${onHorse ? 'disabled' : ''}><span>${ITEMS[id].i}</span>${ITEMS[id].n}<small>${onHorse ? 'ist am Pferd' : has ? 'hast du ✔' : 'im Schrank'}</small></button>`; }).join('')}</div>`).join('') +
      `<div class="row"><button class="btn small" id="tAll1">🧰 Alles zum Putzen nehmen</button><button class="btn small" id="tAll2">🏇 Alles zum Reiten nehmen</button><button class="btn small gray" id="tBack">↩ Alles zurücklegen</button></div>`;
    card.querySelectorAll('[data-rw]').forEach(b => b.onclick = () => { Game.toggleReward(b.dataset.rw); render(card); });
    card.querySelectorAll('.item[data-i]').forEach(b => b.onclick = () => { const id = b.dataset.i; if (Game.has(id)) Game.take(id); else Game.give(id); UI.sfx('click'); render(card); });
    $('tAll1').onclick = () => { ['halfter', 'strick', 'putzkasten'].forEach(i => !Game.itemOnHorse(i) && !Game.has(i) && Game.give(i)); UI.sfx('ok'); render(card); };
    $('tAll2').onclick = () => { ['sattel', 'satteldecke', 'trense'].forEach(i => !Game.itemOnHorse(i) && !Game.has(i) && Game.give(i)); UI.sfx('ok'); render(card); };
    $('tBack').onclick = () => { ['halfter', 'strick', 'putzkasten', 'sattel', 'satteldecke', 'trense', 'decke'].forEach(i => Game.has(i) && Game.take(i)); render(card); };
  };
  UI.modal({ title: '🧰 Sattelkammer', wide: true, onOpen: render, buttons: [{ label: '🧽 Sattelzeug putzen', cls: 'blue', fn: () => { setTimeout(Tasks.cleanTack, 50); } }, { label: 'Fertig', cls: 'pink' }] });
};
Tasks.cleanTack = function () {
  UI.modal({
    title: '🧽 Sattelzeug putzen', html: `<p>Reib mit dem Finger oder der Maus über den Sattel, bis er glänzt!</p><canvas id="tackc" width="520" height="300" class="tackc"></canvas><div class="prog"><div id="tackp" style="width:0%"></div></div>`,
    buttons: [{ label: 'Fertig ✔', cls: 'pink', fn: () => { const fr = Tasks._tackFrac || 0; if (fr > 0.6 && !Game.f.tackCleaned) { Game.f.tackCleaned = true; Game.stars(2, 'Dein Sattelzeug glänzt wie neu! ✨'); } else if (fr > 0.6) UI.toast('Schön sauber! ✨'); } }],
    onOpen: card => {
      const c = $('tackc'), x = c.getContext('2d'); const T = Game.p.tack;
      const draw = () => { x.fillStyle = '#fff6e8'; x.fillRect(0, 0, 520, 300); x.fillStyle = T.pad; roundRectPath(x, 120, 120, 280, 140, 30); x.fill(); x.fillStyle = T.saddle; x.beginPath(); x.ellipse(260, 140, 150, 70, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = shade(T.saddle, 0.15); x.beginPath(); x.ellipse(260, 128, 90, 35, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = T.bridle; x.lineWidth = 10; x.beginPath(); x.arc(450, 90, 45, 0, Math.PI * 2); x.stroke(); x.fillStyle = '#cfcfcf'; x.beginPath(); x.arc(450, 140, 12, 0, 7); x.fill(); };
      draw(); const dirt = mkCanvas(520, 300), dx = dirt.getContext('2d'); dx.fillStyle = 'rgba(110,80,40,0.85)';
      for (let i = 0; i < 90; i++) { dx.beginPath(); dx.arc(rand(120, 490), rand(60, 260), rand(10, 26), 0, 7); dx.fill(); }
      const tot = (() => { const d = dx.getImageData(0, 0, 520, 300).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 20) n++; return n; })();
      const blit = () => { draw(); x.drawImage(dirt, 0, 0); };
      blit(); let down = false, cnt = 0;
      const rub = e => { if (!down) return; const r = c.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width * 520, py = (e.clientY - r.top) / r.height * 300; dx.globalCompositeOperation = 'destination-out'; dx.beginPath(); dx.arc(px, py, 22, 0, 7); dx.fill(); dx.globalCompositeOperation = 'source-over'; blit(); if (++cnt % 8 === 0) { UI.sfx('scrub'); const d = dx.getImageData(0, 0, 520, 300).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 20) n++; Tasks._tackFrac = 1 - n / tot; $('tackp').style.width = Math.round(Tasks._tackFrac * 100) + '%'; } };
      Tasks._tackFrac = 0; c.onpointerdown = e => { down = true; c.setPointerCapture(e.pointerId); rub(e); }; c.onpointermove = rub; c.onpointerup = () => down = false;
    },
  });
};

// ---------- FUTTERKAMMER ----------
Tasks.feedRoom = function () {
  const plan = Game.p.food; const cur = {}; DATA.food.forEach(f => cur[f.id] = 0);
  if (Game.has('eimer')) { UI.toast('Du hast schon einen fertigen Futtereimer! 🪣'); }
  const render = card => {
    card.querySelector('.mbody').innerHTML = `<div class="plan">📝 <b>Futterplan von ${Game.p.horse.name}:</b> ${DATA.food.filter(f => plan[f.id] > 0).map(f => `${f.icon} ${plan[f.id]} ${f.name}`).join(' · ')}</div>
     <p>Füll den Eimer genau nach Plan! Tippe auf die Futtersorten.</p>
     <div class="feedgrid">${DATA.food.map(f => `<div class="feed ${cur[f.id] === plan[f.id] ? 'ok' : ''}"><div class="fbig">${f.icon}</div><b>${f.name}</b><div class="row"><button class="btn small" data-f="${f.id}" data-d="-1">−</button><span class="fv">${cur[f.id]}</span><button class="btn small" data-f="${f.id}" data-d="1">+</button></div><small>${f.unit}</small></div>`).join('')}</div>
     <div class="bucket">🪣 ${DATA.food.map(f => f.icon.repeat(cur[f.id])).join('') || '<i>leer</i>'}</div>`;
    card.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const f = DATA.food.find(x => x.id === b.dataset.f); cur[f.id] = clamp(cur[f.id] + (+b.dataset.d), 0, 6); UI.sfx('click'); render(card); });
  };
  UI.modal({
    title: '🥕 Futterkammer', wide: true, onOpen: render,
    buttons: [{ label: 'Eimer ist fertig 🪣', cls: 'pink', fn: () => { const ok = DATA.food.every(f => cur[f.id] === plan[f.id]); if (!ok) { UI.toast('🤔 Das stimmt noch nicht mit dem Futterplan überein!'); UI.sfx('click'); return true; } if (!Game.has('eimer')) Game.give('eimer'); Game.stars(1, 'Perfekt nach Plan! Jetzt ab zu deinem Pferd.'); } }, { label: 'Abbrechen', cls: 'gray' }],
  });
};

// ---------- REITERSTÜBCHEN & HOFLADEN ----------
Tasks.bar = function (where) {
  UI.modal({
    title: '☕ Reiterstübchen', html: `<p>Hier ist es gemütlich! Such dir ein Getränk aus – für Reiter vom ${GAME_TITLE} ist alles umsonst. 😊</p><div class="items">${DATA.drinks.map((d, i) => `<button class="item" data-d="${i}"><span>${d.icon}</span>${d.name}</button>`).join('')}</div>`,
    buttons: [{ label: '👀 Am Fenster zuschauen', cls: 'blue', fn: () => { Game.watchFrom(where); } }, { label: 'Tschüss', cls: 'gray' }],
    onOpen: card => card.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const d = DATA.drinks[+b.dataset.d]; UI.closeModal(); Game.drink(d); }),
  });
};
Tasks.shop = function () {
  UI.modal({
    title: '🍎 Hofladen', html: `<p>Willkommen im Hofladen! Für dich ist heute alles gratis. Nimm dir was mit:</p><div class="items">${DATA.shop.map((s, i) => `<button class="item" data-s="${i}"><span>${s.icon}</span>${s.name}<small>${s.text}</small></button>`).join('')}</div>`,
    buttons: [{ label: 'Tschüss!', cls: 'gray' }],
    onOpen: card => card.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const s = DATA.shop[+b.dataset.s]; Game.give(s.id, s.id === 'leckerli' ? 3 : 1); UI.sfx('ok'); UI.toast(`${s.icon} Du hast ${s.name} bekommen!`); if (s.id === 'hufeisen') { Game.p.collection = (Game.p.collection || 0) + 1; } if (s.id === 'eis') Game.drink({ name: 'Erdbeereis', icon: '🍦' }); }),
  });
};
// ---------- DORF SONNENBACH ----------
Tasks.village = function (kind) {
  const V2 = {
    eis: { title: '🍦 Eisdiele Tutti', text: 'Hallo! Welche Sorte möchtest du? Für Reiterinnen ist die erste Kugel gratis!', items: [['🍓', 'Erdbeere'], ['🍫', 'Schoko'], ['🍦', 'Vanille'], ['🍋', 'Zitrone'], ['🦄', 'Einhorn-Eis'], ['🥭', 'Mango']], verb: 'eis' },
    baecker: { title: '🥨 Bäckerei Sonnenbach', text: 'Frisch aus dem Ofen! Nimm dir was mit:', items: [['🥨', 'Brezel'], ['🥐', 'Croissant'], ['🧁', 'Muffin'], ['🍪', 'Keks'], ['🍰', 'Erdbeerkuchen']], verb: 'essen' },
    laden: { title: '🛒 Dorfladen', text: 'Im Dorfladen gibt es Leckerlis und Äpfel für dein Pferd!', items: [['🍎', 'Äpfel'], ['🥕', 'Möhren'], ['🍬', 'Leckerlis']], verb: 'pferd' },
  }[kind];
  UI.modal({
    title: V2.title, html: `<p>${V2.text}</p><div class="items">${V2.items.map(([ic, n], i) => `<button class="item" data-v="${i}"><span>${ic}</span>${n}</button>`).join('')}</div>`,
    buttons: [{ label: 'Tschüss!', cls: 'gray' }],
    onOpen: card => card.querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
      const [ic, n] = V2.items[+b.dataset.v]; UI.closeModal(); UI.sfx('ok');
      if (V2.verb === 'pferd') { Game.give('leckerli', 3); UI.toast(`${ic} ${n} für dein Pferd eingepackt!`); }
      else Game.drink({ name: V2.verb === 'eis' ? n + '-Eis' : n, icon: ic });
    }),
  });
};
// ---------- AUFSITZEN: Was reiten? ----------
Tasks.chooseRide = function (cb) {
  const d = Game.p.d; const pend = d.signed.filter(a => !d.done[a] && !Game.isTeach(a)).map(a => DATA.activities.find(x => x.id === a));
  let choice = pend[0] ? pend[0].id : 'frei', dur = 60;
  const render = card => {
    const act = DATA.activities.find(a => a.id === choice);
    card.querySelector('.mbody').innerHTML = `<p>Was möchtest du jetzt reiten?</p><div class="items">${pend.map(a => `<button class="item ${a.id === choice ? 'on' : ''}" data-c="${a.id}"><span>${a.icon}</span>${a.name}<small>${a.where}</small></button>`).join('')}<button class="item ${choice === 'frei' ? 'on' : ''}" data-c="frei"><span>🐴</span>Einfach so reiten<small>wohin du willst</small></button></div>
     ${act && act.group ? `<h4>Wie lange soll die Stunde gehen?</h4><div class="ch">${[30, 45, 60, 90, 120].map(m => `<button class="chc ${m === dur ? 'on' : ''}" data-m="${m}">${m < 60 ? m + ' Min' : (m / 60).toString().replace('.', ',') + ' Std'}</button>`).join('')}</div><p class="hint">Im Spiel geht es schneller: ${dur} Minuten dauern nur ${Math.round(dur * 2.5 / 60 * 10) / 10} echte Minuten. ⏱️</p>` : `<p class="hint">Alleine darfst du so lange reiten, wie du willst! Wenn du fertig bist, tippst du auf „Fertig“.</p>`}`;
    card.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { choice = b.dataset.c; UI.sfx('click'); render(card); });
    card.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { dur = +b.dataset.m; UI.sfx('click'); render(card); });
  };
  UI.modal({ title: '🏇 Aufsitzen', wide: true, onOpen: render, buttons: [{ label: 'Aufsitzen! 🐴', cls: 'pink', fn: () => { const c = choice === 'frei' ? null : choice, d = dur; setTimeout(() => cb(c, d), 0); } }, { label: 'Doch nicht', cls: 'gray' }] });
};

// ---------- Die Figur putzt wirklich: sie geht dorthin, wo du putzt, und hält das Putzzeug in der Hand ----------
Tasks.reach = function (sx, sy) {
  const T = Tasks.cur; if (!T || T.kind !== 'groom') return;
  if (T.lifted != null) { T.reachP = T.horse.legs[T.lifted].hoof.getWorldPosition(new THREE.Vector3()); return; }
  Game.raycaster.setFromCamera(new THREE.Vector2(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1), Game.camera);
  const hits = Game.raycaster.intersectObject(T.horse.group, true).filter(x => !x.object.isSprite && x.object.visible);
  if (hits.length) T.reachP = hits[0].point.clone();
};
Tasks.updateBody = function (dt) {
  const T = Tasks.cur, pl = Game.player, person = pl.person; if (!T || T.kind !== 'groom') return;
  const H = T.horse, P = T.lifted != null ? H.legs[T.lifted].hoof.getWorldPosition(new THREE.Vector3()) : T.reachP;
  if (!P) { person.reachAng = null; return; }
  const fx = Math.sin(H.heading), fz = Math.cos(H.heading), rx = Math.cos(H.heading), rz = -Math.sin(H.heading);
  const ox = P.x - H.pos.x, oz = P.z - H.pos.z; let along = ox * fx + oz * fz; const side = (ox * rx + oz * rz) >= 0 ? 1 : -1;
  along = clamp(along, -1.0 * H.S, 1.6 * H.S); if (T.lifted != null) along += 0.7 * H.S; // vor dem Bein stehen, Huf liegt in deiner Hand – die Kamera schaut von hinten auf die Sohle
  const low = P.y < 0.75 * H.S || T.lifted != null, dist = T.lifted != null ? 0.42 * H.S : (low ? 0.62 : 0.72) * H.S + (along > 0.9 * H.S ? -0.15 : 0);
  const tx = H.pos.x + fx * along + rx * side * dist, tz = H.pos.z + fz * along + rz * side * dist;
  const k = Math.min(1, dt * 4); pl.pos.x += (tx - pl.pos.x) * k; pl.pos.z += (tz - pl.pos.z) * k;
  const sc = person.group.scale.y, crouch = low ? 1 : 0; person.crouch = (person.crouch || 0) + (crouch - (person.crouch || 0)) * k; pl.pos.y = -0.36 * sc * person.crouch;
  const face = Math.atan2(P.x - pl.pos.x, P.z - pl.pos.z); person.group.rotation.y += angDiff(person.group.rotation.y, face) * k;
  const sh = person.arms[1].sh.getWorldPosition(new THREE.Vector3()); const hor = Math.hypot(P.x - sh.x, P.z - sh.z), dy = P.y - sh.y;
  person.reachAng = clamp(Math.atan2(hor, -dy), 0.25, 2.7);
};
