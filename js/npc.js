'use strict';
// ===== Computer-Figuren: Reitlehrer, andere Reiter, Pferde auf Koppel & im Park =====
const NPC = { boxHorses: [], wanderers: [], walkers: [], bubbles: [], hall: null, platz: null, ride: null };
const GAIT_SPEED = { halt: 0, schritt: 1.7, trab: 3.6, galopp: 6.2 };

function randomLook(pony) {
  const br = pony ? pick(DATA.breeds.filter(b => b.scale < 0.8)) : pick(DATA.breeds.filter(b => b.scale >= 0.85));
  const realCoats = DATA.coat.filter(c => !c.name.includes('Fantasie'));
  const c = pick(realCoats).hex; const r = Math.random();
  return { name: pick(DATA.horseNames), breed: br.id, color: c, pattern: r < 0.6 ? 'einfarbig' : r < 0.8 ? 'gescheckt' : r < 0.9 ? 'gefleckt' : 'apfel', pattern2: pick(['#ffffff', '#1d1b20', '#6b3d1e']), markings: pick(DATA.markings).id, maneColor: pick(DATA.maneColors.slice(0, 8)).hex, manePattern: Math.random() < 0.85 ? 'einfarbig' : pick(['geflochten', 'straehnen']), tailColor: pick(DATA.maneColors.slice(0, 8)).hex, tailPattern: 'einfarbig' };
}
function randomTack() { return { saddle: pick(['#7a4a24', '#26252b', '#3a2414']), pad: pick(DATA.tackColors).hex, halter: pick(DATA.tackColors).hex, rope: pick(DATA.tackColors).hex, bridle: pick(['#3a2414', '#26252b']), blanket: pick(DATA.tackColors).hex }; }
function randomKid(adult) { return { skin: pick(DATA.skin), hair: pick(DATA.hairColors.slice(0, 7)).hex, hairStyle: pick(DATA.hairStyles).id, shirt: pick(DATA.tackColors).hex, pants: pick(['#f4f4f4', '#26252b', '#3d5a80', '#c8b89a']), boots: '#26252b', helmet: pick(DATA.tackColors).hex, adult: !!adult }; }

function mount(person, horse) {
  const S = horse.S; horse.body.add(person.group); person.group.scale.setScalar(person.ps / S);
  person.group.position.set(0, horse.backY + 0.12 - 0.8 * person.ps / S, 0.08); person.group.rotation.set(0, 0, 0);
  person.anim = 'ride'; person.setHelmet(true); horse.riderHands = new THREE.Vector3(0, horse.backY + 0.5, 0.45); horse.rider = person;
}
function dismount(person, horse, scene) { horse.body.remove(person.group); scene.add(person.group); person.group.scale.setScalar(person.ps); person.anim = 'idle'; person.setHelmet(false); horse.riderHands = null; horse.rider = null; }

NPC.say = function () { }; // keine Sprechblasen mehr
NPC._sayOld = function (obj, text, dur = 3.5, color) {
  const el = document.createElement('div'); el.className = 'bubble'; el.textContent = text; if (color) el.style.borderColor = color;
  document.getElementById('bubbles').appendChild(el);
  const b = { obj, el, t: dur }; NPC.bubbles = NPC.bubbles.filter(x => { if (x.obj === obj) { x.el.remove(); return false; } return true; }); NPC.bubbles.push(b);
};
NPC.updateBubbles = function (dt, camera) {
  const w = innerWidth, h = innerHeight;
  NPC.bubbles = NPC.bubbles.filter(b => {
    b.t -= dt; if (b.t <= 0) { b.el.remove(); return false; }
    const p = b.obj.getWorldPosition(_v1).add(_v2.set(0, 0.55, 0)); const d = p.distanceTo(camera.position); p.project(camera);
    if (p.z > 1 || d > 45) { b.el.style.display = 'none'; return true; }
    b.el.style.display = 'block'; b.el.style.left = ((p.x * 0.5 + 0.5) * w) + 'px'; b.el.style.top = ((-p.y * 0.5 + 0.5) * h) + 'px'; return true;
  });
};

function makeLesson(scene, track, n, teacherName, teacherPos, opts = {}) {
  const L = { track, riders: [], gait: 'schritt', dir: 1, cmdT: 4, cmd: '', name: teacherName, active: true, jumps: opts.jumps, haltT: 0, male: !!opts.male };
  L.teacher = new Person(Object.assign(randomKid(true), { hairStyle: opts.hair || 'zopf', shirt: opts.shirt || '#ff5fa2', pants: '#26252b' }, opts.look || {}));
  L.teacher.group.position.copy(teacherPos); scene.add(L.teacher.group);
  for (let i = 0; i < n; i++) {
    const h = new Horse(randomLook(opts.pony || Math.random() < 0.3), randomTack()); h.setGear({ saddle: true, bridle: true, pad: true }); scene.add(h.group);
    const kid = new Person(randomKid()); kid.name = pick(DATA.kidNames); mount(kid, h);
    L.riders.push({ h, kid, s: i * 9 });
  }
  return L;
}
const CMDS = {
  schritt: ['Alle im Schritt, Zügel lang lassen!', 'Durchparieren zum Schritt!', 'Schritt – und schön loben!'],
  trab: ['Und jetzt alle antraben!', 'Leichttraben, bitte!', 'Im Arbeitstempo traben!'],
  galopp: ['Angaloppieren – und los!', 'Galopp! Schön ruhig sitzen bleiben!', 'Jetzt alle im Galopp!'],
  halt: ['Alle anhalten und Pferd loben!', 'Halt! Ganz ruhig stehen.'],
  wechsel: ['Handwechsel durch die ganze Bahn!', 'Wir wechseln die Hand!'],
};
NPC.lessonCommand = function (L) {
  let opts = L.jumps ? ['trab', 'galopp', 'galopp', 'trab', 'schritt'] : ['schritt', 'trab', 'trab', 'galopp', 'halt', 'wechsel'];
  if (L.mode === 'ride') opts = ['schritt', 'schritt', 'trab', 'trab', 'galopp'];
  let c = pick(opts); if (c === L.gait) c = pick(opts);
  if (c === 'wechsel') { L.dir *= -1; L.cmd = pick(CMDS.wechsel); }
  else { L.gait = c; L.cmd = pick(CMDS[c]); if (c === 'halt') L.haltT = 4; }
  if (L.jumps && Math.random() < 0.45 && World.jumpGroup.visible) { const j = pick(World.jumps); L.cmd = `Jetzt über den ${j.colorName} ${j.kindName}!`; L.target = j; } else L.target = null;
  L.cmdT = rand(11, 17);
  NPC.say(L.teacher.head, L.name + ': ' + L.cmd, 4.5, '#ff5fa2');
  if (Game.lesson && Game.lesson.L === L) Game.speak(L.cmd, L.male ? 'm' : 'f'); // Reitlehrer/in sagt es laut
  return L.cmd;
};
NPC.updateLesson = function (L, dt, visible) {
  L.riders.forEach(r => { r.h.group.visible = visible; });
  if (!visible) return;
  if (!L.byPlayer) { L.cmdT -= dt; if (L.cmdT <= 0) NPC.lessonCommand(L); }
  if (L.haltT > 0) { L.haltT -= dt; if (L.haltT <= 0 && L.gait === 'halt') L.gait = 'schritt'; }
  const sp = L.speedOverride != null ? L.speedOverride : GAIT_SPEED[L.gait];
  L.riders.forEach((r, i) => {
    r.s += sp * dt * L.dir; const p = L.track.at(r.s);
    r.h.group.position.set(p.x, 0, p.z); const hd = L.dir > 0 ? p.h : p.h + Math.PI; r.h.heading += angDiff(r.h.heading, hd) * Math.min(1, dt * 6);
    r.h.speed = sp; r.h.gait = L.speedOverride != null ? (sp > 5 ? 'galopp' : sp > 2.5 ? 'trab' : 'schritt') : (L.gait === 'halt' ? 'schritt' : L.gait);
    if (L.jumps && World.jumpGroup.visible && sp > 2) for (const j of World.jumps) { const d = dist2(p.x, p.z, j.x, j.z); if (d < 3.2 && r.h.jumpT < 0 && r.lastJ !== j) { r.h.startJump(Math.max(0.6, 5.5 / sp)); r.lastJ = j; } if (r.lastJ === j && d > 6) r.lastJ = null; }
    r.h.update(dt); r.kid.update(dt);
  });
  const t0 = L.riders[0].h.group.position; const tp = L.teacher.group.position;
  if (L.mode !== 'ride') { L.teacher.group.rotation.y += angDiff(L.teacher.group.rotation.y, Math.atan2(t0.x - tp.x, t0.z - tp.z)) * Math.min(1, dt * 3); L.teacher.update(dt); }
};

NPC.init = function (scene) {
  // Pferde in den Boxen des Pferdestalls (Box 4 = Linnis Pferd, 6+7 frei für neue Pferde)
  World.boxes.forEach((b, i) => {
    if (i === World.OWN || i >= 6) return;
    const h = new Horse(randomLook(false), randomTack()); scene.add(h.group); h.group.position.copy(b.inside); h.heading = b.dir > 0 ? 0 : Math.PI;
    const owner = pick(DATA.kidNames); World.setPlate(b, h.look.name);
    NPC.boxHorses.push({ h, box: b, koppel: i % 2 ? 'koppel1' : 'koppel2', state: 'box', owner, t: rand(5) });
  });
  World.otherBoxes.concat(World.ponyBoxes).forEach((b, i) => {
    const pony = b.stable === 'ponystall'; if (!pony && i % 5 === 4) { World.setPlate(b, 'frei'); return; }
    const h = new Horse(randomLook(pony), randomTack()); scene.add(h.group); h.group.position.copy(b.inside); h.heading = b.dir > 0 ? 0 : Math.PI;
    World.setPlate(b, h.look.name); NPC.boxHorses.push({ h, box: b, koppel: pony ? 'park' : 'koppel2', state: 'box', t: rand(5), stayIn: !pony && i % 2 === 0 });
  });
  // Pferde, die immer auf Koppel 2 stehen
  for (let i = 0; i < 4; i++) NPC.addWanderer(scene, new Horse(randomLook(false)), 'koppel2');
  for (let i = 0; i < 2; i++) NPC.addWanderer(scene, new Horse(randomLook(false)), 'koppel1');
  // Kleine Ponys im Park
  for (let i = 0; i < 3; i++) NPC.addWanderer(scene, new Horse(Object.assign(randomLook(true), { breed: 'shetty' })), 'park');
  // Reitstunde in der Halle mit Reitlehrer Herr Kessler
  NPC.hall = makeLesson(scene, World.hallTrack, 4, 'Herr Kessler', V(43.5, -11), { shirt: '#2f4a6a', hair: 'kurz', male: true, look: { adult: true, male: true, hair: '#7a7068', pants: '#e8e0d0', boots: '#26252b', outfit: 'reiten', skin: '#e8b896' } });
  NPC.hall.teacher.name = 'Herr Kessler';
  // Reitplatz mit Jonas
  NPC.platz = makeLesson(scene, World.platzTrack, 3, 'Jonas', V(55, 30), { shirt: '#2f7dff', hair: 'kurz', jumps: true, male: true });
  // Gruppenausritt mit Lena
  NPC.pony = makeLesson(scene, World.platz2Track, 4, 'Du', V(44, 66), { pony: true }); NPC.pony.teacher.group.visible = false; NPC.pony.byPlayer = true;
  NPC.ride = makeLesson(scene, World.trailPath, 3, 'Lena', V(-8, -36), { shirt: '#3cb84a', hair: 'zoepfe' });
  NPC.ride.mode = 'ride'; NPC.ride.state = 'hidden';
  const lh = new Horse(randomLook(false), randomTack()); lh.setGear({ saddle: true, bridle: true }); scene.add(lh.group); mount(NPC.ride.teacher, lh); NPC.ride.leadHorse = lh;
  NPC.ride.riders.unshift({ h: lh, kid: NPC.ride.teacher, s: 0 }); NPC.ride.riders.forEach((r, i) => r.s = -i * 5);
  // Reitstall Sonnenwiese im Dorf
  (World.swBoxes || []).forEach((b, i) => {
    const h = new Horse(randomLook(i % 3 === 2), randomTack()); scene.add(h.group); h.group.position.copy(b.inside); h.heading = b.dir > 0 ? 0 : Math.PI;
    World.setPlate(b, h.look.name); NPC.boxHorses.push({ h, box: b, koppel: 'koppel3', state: 'box', t: rand(5), stayIn: i % 2 === 1 });
  });
  for (let i = 0; i < 3; i++) NPC.addWanderer(scene, new Horse(randomLook(i === 2)), 'koppel3');
  const swName = pick(['Frau Lindner', 'Herr Brandt', 'Frau Wagner', 'Herr Krüger', 'Frau Hofmann']);
  NPC.dorf = makeLesson(scene, World.swTrack, 3, swName, V(-310, 46), { shirt: '#3cb84a', hair: /^Herr/.test(swName) ? 'kurz' : 'dutt', male: /^Herr/.test(swName) });
  // Leute im Dorf
  for (let i = 0; i < 6; i++) { const p = new Person(randomKid(i % 2 === 0)); p.name = pick(DATA.kidNames); p.group.position.copy(pick(World.villageSpots)); scene.add(p.group); NPC.walkers.push({ p, spots: World.villageSpots, target: pick(World.villageSpots), wait: rand(3) }); }
  for (const [sp, n] of [[World.villageSpots2, 4], [World.villageSpots3, 3]]) for (let i = 0; i < n; i++) { const p = new Person(randomKid(i % 2 === 1)); p.name = pick(DATA.kidNames); p.group.position.copy(pick(sp)); scene.add(p.group); NPC.walkers.push({ p, spots: sp, target: pick(sp), wait: rand(3) }); }
  // Stallleiter im Büro
  NPC.boss = new Person(Object.assign(randomKid(true), { hairStyle: 'kurz', hair: '#5a4a3a', shirt: '#3d7bff', pants: '#3d5a80' }));
  NPC.boss.group.position.copy(World.P.officeBoss); NPC.boss.group.rotation.y = Math.PI / 2; scene.add(NPC.boss.group); NPC.boss.name = 'Herr Sommer';
  // Kinder, die auf dem Hof herumlaufen
  const spots = [V(0, 14), V(-8, 20), V(14, 6), V(-20, -8), V(20, 9), V(-30, 20), V(-36, 40), V(8, -10), V(40, 10)];
  for (let i = 0; i < 4; i++) { const p = new Person(randomKid()); p.name = pick(DATA.kidNames); p.group.position.copy(pick(spots)); scene.add(p.group); NPC.walkers.push({ p, spots, target: pick(spots), wait: rand(3) }); }
};
NPC.addWanderer = function (scene, h, zone) {
  scene.add(h.group); const z = World.zones[zone]; h.group.position.set(rand(z.x1 + 3, z.x2 - 3), 0, rand(z.z1 + 3, z.z2 - 3));
  const w = { h, zone, target: null, wait: rand(4) }; NPC.wanderers.push(w); return w;
};
function wanderStep(w, dt) {
  const h = w.h, z = World.zones[w.zone]; if (!z) return;
  if (!w.target) { w.wait -= dt; h.speed = 0; h.headTarget = 1; if (w.wait <= 0) { w.target = V(rand(z.x1 + 3, z.x2 - 3), rand(z.z1 + 3, z.z2 - 3)); if (w.zone === 'park' && World.inZone('fountain', w.target.x, w.target.z, 2)) w.target.x -= 9; } }
  else {
    const p = h.group.position; const dx = w.target.x - p.x, dz = w.target.z - p.z, d = Math.hypot(dx, dz); h.headTarget = 0;
    if (d < 0.6) { w.target = null; w.wait = rand(4, 12); }
    else { const tgt = Math.atan2(dx, dz); h.heading += angDiff(h.heading, tgt) * Math.min(1, dt * 2.5); const sp = 1.2; p.x += Math.sin(h.heading) * sp * dt; p.z += Math.cos(h.heading) * sp * dt; h.speed = sp; h.gait = 'schritt'; }
  }
  h.update(dt);
}
NPC.update = function (dt, ctx) {
  const relax = ctx.phase === 'entspannung';
  NPC.boxHorses.forEach(bh => {
    if (bh.state === 'player') return; // wird gerade von dir geführt
    const wantOut = relax && !bh.stayIn;
    if (wantOut && bh.state === 'box') { bh.state = 'out'; bh.w = { h: bh.h, zone: bh.koppel, target: null, wait: 0 }; const z = World.zones[bh.koppel]; bh.h.group.position.set(rand(z.x1 + 3, z.x2 - 3), 0, rand(z.z1 + 3, z.z2 - 3)); }
    if (!wantOut && bh.state === 'out') { bh.state = 'box'; bh.h.group.position.copy(bh.box.inside); bh.h.heading = bh.box.dir > 0 ? 0 : Math.PI; bh.h.speed = 0; }
    if (bh.state === 'out') wanderStep(bh.w, dt);
    else { bh.t -= dt; if (bh.t < 0) { bh.t = rand(3, 9); bh.h.headTarget = Math.random() < 0.4 ? 1 : 0; } bh.h.speed = 0; if (ctx.near(bh.h.group.position, 40)) bh.h.update(dt); }
  });
  NPC.wanderers.forEach(w => { if (ctx.near(w.h.group.position, 70)) wanderStep(w, dt); });
  // Lehrstunden
  const hallVisible = !ctx.soloIn('halle'); NPC.updateLesson(NPC.hall, dt, hallVisible && ctx.near(NPC.hall.teacher.group.position, 90));
  World.jumpGroup.visible = ctx.jumpsUp; NPC.platz.jumps = ctx.jumpsUp;
  NPC.updateLesson(NPC.platz, dt, !ctx.soloIn('platz') && ctx.near(NPC.platz.teacher.group.position, 90));
  NPC.updateLesson(NPC.pony, dt, !!(Game.teach && Game.teach.L === NPC.pony));
  if (NPC.dorf) NPC.updateLesson(NPC.dorf, dt, ctx.near(NPC.dorf.teacher.group.position, 90));
  const R = NPC.ride;
  if (R.state === 'wait') { R.riders.forEach((r, i) => { r.h.group.visible = true; r.h.group.position.set(-6 - i * 2.6, 0, -33 - (i % 2) * 2); r.h.heading = Math.PI * 0.85; r.h.speed = 0; r.h.update(dt); r.kid.update(dt); }); }
  else if (R.state === 'ride') NPC.updateLesson(R, dt, true);
  else R.riders.forEach(r => r.h.group.visible = false);
  // Kinder auf dem Hof
  NPC.walkers.forEach(w => {
    const p = w.p.group.position; if (!ctx.near(p, 110)) return;
    if (w.wait > 0) { w.wait -= dt; w.p.anim = 'idle'; }
    else { const dx = w.target.x - p.x, dz = w.target.z - p.z, d = Math.hypot(dx, dz); if (d < 0.5) { w.target = pick(w.spots); w.wait = rand(2, 8); } else { const h = Math.atan2(dx, dz); w.p.group.rotation.y += angDiff(w.p.group.rotation.y, h) * Math.min(1, dt * 5); p.x += Math.sin(h) * 1.4 * dt; p.z += Math.cos(h) * 1.4 * dt; w.p.anim = 'walk'; w.p.speed = 1.4; World.collide(p, 0.3); } }
    w.p.update(dt);
  });
  NPC.boss.update(dt);
  NPC.updateBubbles(dt, ctx.camera);
};
