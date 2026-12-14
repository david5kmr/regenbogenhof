'use strict';
// ===== Spiellogik: Steuerung, Tagesablauf, Reiten, Wetter, Speichern =====
const Game = { keys: {}, joy: { x: 0, y: 0 }, cam: { yaw: 0, pitch: 0.38, dist: 7.5 }, camTask: null, fx: [], crumbs: [], extras: [] };
const PHASES = { morgen: { start: 7, end: 9.5, name: 'Morgen' }, tag: { start: 9.5, end: 15, name: 'Tag' }, entspannung: { start: 15, end: 17.5, name: 'Entspannungszeit' }, abend: { start: 17.5, end: 20.8, name: 'Abend' } };
const RIDE_SPEED = { halt: 0, schritt: 1.9, trab: 4.2, galopp: 7.8 };
const GAIT_NAME = { halt: 'Halt', schritt: 'Schritt', trab: 'Trab', galopp: 'Galopp' };

Game.init = function () {
  const r = Game.renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(innerWidth, innerHeight);
  r.outputEncoding = THREE.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.82;
  const s = Game.scene = new THREE.Scene(); s.fog = new THREE.Fog('#d8f0ff', 90, 340);
  Game.camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 1200);
  Game.hemi = new THREE.HemisphereLight('#e4f4ff', '#a08c6c', 0.75); s.add(Game.hemi);
  const sun = Game.sun = new THREE.DirectionalLight('#fff3dc', 1.15); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 300; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
  s.add(sun); s.add(sun.target); Game.amb = new THREE.AmbientLight('#ffffff', 0.18); s.add(Game.amb);
  Game.raycaster = new THREE.Raycaster();
  TEX.init(); World.build(s); NPC.init(s);
  // Regen
  const n = 5000, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = rand(-40, 40); pos[i * 3 + 1] = rand(0, 35); pos[i * 3 + 2] = rand(-40, 40); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  Game.rain = new THREE.Points(rg, new THREE.PointsMaterial({ color: '#cfe6ff', size: 0.14, transparent: true, opacity: 0.75, depthWrite: false })); Game.rain.visible = false; Game.rain.frustumCulled = false; s.add(Game.rain);
  // Ziel-Pfeil
  const ag = Game.arrow = new THREE.Group(); s.add(ag);
  const am = new THREE.MeshStandardMaterial({ color: '#ff5fa2', emissive: '#ff5fa2', emissiveIntensity: 0.5 });
  mesh(new THREE.ConeGeometry(0.45, 0.9, 16), am, ag, 0, 0, 0, false).rotation.x = Math.PI;
  const ring = mesh(new THREE.TorusGeometry(1.1, 0.07, 8, 32), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.8 }), ag, 0, -2.6, 0, false); ring.rotation.x = Math.PI / 2; Game.arrowRing = ring;
  // Strick
  // Strick: ein richtiges, gedrehtes Seil (Schlauch), das durchhängt; das Ende hängt aus der Hand
  { const c = mkCanvas(64, 16), x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 16); x.strokeStyle = 'rgba(0,0,0,0.28)'; x.lineWidth = 3; for (let i = -16; i < 80; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 10, 16); x.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = THREE.sRGBEncoding; Game.ropeTex = t; }
  Game.rope = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#9b5cff', map: Game.ropeTex, roughness: 0.85 })); Game.rope.frustumCulled = false; Game.rope.castShadow = true; s.add(Game.rope);
  Game.ropeClip = mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), stdMat('#c9c9c9', { metalness: 0.85, roughness: 0.3 }), Game.rope, 0, 0, 0, false);
  Game.setupInput(); Game.drawMapBase();
  addEventListener('resize', () => { r.setSize(innerWidth, innerHeight); Game.camera.aspect = innerWidth / innerHeight; Game.camera.updateProjectionMatrix(); });
  Game.clock = new THREE.Clock(); Game.loop();
  // Zuletzt gespielten Spielstand direkt fortsetzen (kein erneutes Auswählen nach Updates)
  let last = null; try { last = localStorage.getItem(LAST_KEY); } catch (e) { }
  const all = UI.loadAll();
  if (last && all[last]) { $('login').style.display = 'none'; Game.start(all[last], false); }
  else UI.showLogin(Game.login);
  // Beim Schließen/Wegwischen der App sicherheitshalber speichern
  const flush = () => { if (Game.p && G.mode !== 'login') Game.save(); };
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
};

// ---------- Profile ----------
Game.freshDay = () => ({ signed: [], done: {}, f: {} });
Game.newProfile = function (name) {
  const food = {}; DATA.food.forEach(f => food[f.id] = f.def);
  return {
    name, created: Date.now(), day: 1, stars: 0, phase: 'morgen', clock: 7,
    char: { skin: '#f3c9a3', hair: '#7a4a24', hairStyle: 'zopf', shirt: '#ff5fa2', pants: '#f4f4f4', boots: '#26252b', helmet: '#9b5cff' },
    horse: { name: pick(DATA.horseNames), breed: 'hannoveraner', color: '#6b3d1e', pattern: 'einfarbig', pattern2: '#ffffff', markings: 'stern', maneColor: '#18161a', manePattern: 'einfarbig', tailColor: '#18161a', tailPattern: 'einfarbig' },
    tack: Object.assign({}, TACK_DEFAULT), food, d: Game.freshDay(), hs: { where: 'box', gear: { halter: false, bridle: false, saddle: false, pad: false, blanket: true } }, inv: {}, extra: [], karre: 'leer',
  };
};
Game.login = function (name, isNew) {
  if (isNew) { const p = Game.newProfile(name); UI.showCreator(p, p2 => Game.start(p2, true), Game.renderer); }
  else Game.start(UI.loadAll()[name], false);
};
Game.save = function () { const p = Game.p; if (!p) return; const pp = Adv.away() ? (Adv.homePos || World.P.spawn) : Game.player.mode === 'ride' ? Game.horse.pos : Game.player.mode === 'volti' ? (Game.voltiFocus || World.P.spawn) : Game.player.pos; p.pos = { x: pp.x, z: pp.z }; p.lastPlay = Date.now(); const all = UI.loadAll(); all[p.name] = p; UI.saveAll(all); };
Object.defineProperty(Game, 'f', { get() { return Game.p.d.f; } });
Object.defineProperty(Game, 'hs', { get() { return Game.p.hs; } });
Game.phaseName = () => Game.p.phase;
Game.has = id => (Game.p.inv[id] || 0) > 0;
Game.give = (id, n = 1) => { Game.p.inv[id] = (Game.p.inv[id] || 0) + n; Game.refreshCarry(); };
Game.take = (id, n = 1) => { Game.p.inv[id] = Math.max(0, (Game.p.inv[id] || 0) - n); if (!Game.p.inv[id]) delete Game.p.inv[id]; Game.refreshCarry(); };
Game.itemOnHorse = id => { const g = Game.hs.gear; return (id === 'halfter' && g.halter) || (id === 'sattel' && g.saddle) || (id === 'satteldecke' && g.pad) || (id === 'trense' && g.bridle) || (id === 'decke' && g.blanket); };
Game.stars = function (n, msg) { Game.p.stars += n; if (msg) UI.toast(String(msg).replace(/[⭐✨🌟]/gu, '').trim()); Game.save(); };

Game.start = function (p, first) {
  try { localStorage.setItem(LAST_KEY, p.name); } catch (e) { }
  Game.p = p; p.inv = p.inv || {}; p.extra = p.extra || []; p.karre = p.karre || 'leer'; p.d = p.d || Game.freshDay(); p.d.f = p.d.f || {};
  if (Game.player) Game.player.person.dispose(); if (Game.horse) Game.horse.dispose(); Game.extras.forEach(e => e.horse.dispose()); Game.extras = [];
  const person = new Person(p.char); Game.scene.add(person.group);
  Game.player = { person, pos: person.group.position, mode: 'walk' };
  const sp = p.pos || { x: World.P.spawn.x, z: World.P.spawn.z }; person.group.position.set(sp.x, 0, sp.z); person.group.rotation.y = Math.PI; Game.cam.yaw = 0;
  const h = Game.horse = new Horse(p.horse, p.tack); Game.scene.add(h.group); Game.rope.material.color.set(p.tack.rope);
  if (['led', 'ridden', 'tying', 'lead-out'].includes(p.hs.where)) p.hs.where = 'tiedOut';
  if (p.hs.where === 'lead-in') p.hs.where = 'box';
  h.gear = p.hs.gear; h.setGear({}); Game.placeHorse();
  World.setPlate(World.ownBox, '💖 ' + p.horse.name, true); World.buildOwnRack(p.tack, p.horse.name);
  p.extra.forEach(e => Game.spawnExtra(e));
  Game.newWeather(); Game.lesson = null; Game.rideAct = null; Game.ride = { gait: 'halt', speed: 0 }; Game.leadingExtra = null;
  Game.checkArrivals();
  G.mode = 'play'; $('hud').style.display = 'block'; UI._actSig = '';
  Game.applyPhase(); Game.refreshCarry();
  if (first) {
    Game.save();
    UI.modal({ title: `🌈 Willkommen auf dem ${GAME_TITLE}, ${p.name}!`, wide: true, html: `<p>Hier wohnt jetzt <b>${p.horse.name}</b> 💖 – dein eigenes Pferd! Es steht im <b>Pferdestall</b> in seiner Box.</p>
      <p>👉 Oben links siehst du immer, was als Nächstes zu tun ist. Der <b>pinke Pfeil</b> zeigt dir, wo du hin musst. Rechts erscheinen die <b>Knöpfe</b>, wenn du an der richtigen Stelle bist.</p>
      <p>🌅 Fang am besten im <b>Büro</b> an: Trag dich in die Liste ein, was du heute machen willst!</p>${Game.controlsHtml()}`, buttons: [{ label: "Los geht's! 🐴", cls: 'pink' }] });
  } else { UI.toast(`👋 Willkommen zurück, ${p.name}! ${p.horse.name} freut sich auf dich.`, 3500); if (!p.wplan || p.wplan.day !== p.day) setTimeout(() => { if (G.mode === 'play' && !UI.modalOpen) Game.chooseWeather(); }, 1200); }
};
Game.controlsHtml = () => `<div class="controls"><b>So steuerst du:</b><br>👆 <b>Wischen</b> = laufen. Finger auf den Bildschirm und in die Richtung ziehen, in die du willst. Weit ziehen = rennen.<br>✋ <b>Drücken, kurz halten und dann ziehen</b> = Bild drehen<br>🤏 Zwei Finger auseinander oder zusammen = näher oder weiter weg<br>💻 Am Laptop: mit <b>zwei Fingern übers Trackpad wischen</b> = laufen · <b>Trackpad drücken und ziehen</b> = Bild drehen<br>🏇 Beim Reiten: nach links oder rechts wischen = lenken · schnell nach oben wischen = schneller · nach unten = langsamer · oder die Knöpfe Schritt, Trab, Galopp unten<br>🔘 Alles andere machst du mit den Knöpfen rechts!</div>`;

// ---------- Pferde-Plätze ----------
Game.placeHorse = function () {
  const h = Game.horse, w = Game.hs.where; h.speed = 0; h.headTarget = 0;
  if (w === 'box') { h.pos.copy(World.ownBox.inside); h.heading = 0; }
  else if (w === 'tiedIn') { h.pos.copy(World.P.tieIn); h.heading = World.P.tieInH; }
  else if (w === 'tiedOut') { h.pos.copy(World.P.tieOut); h.heading = World.P.tieOutH; }
  else if (w === 'koppel') { const z = World.zones.koppel1; h.pos.set(rand(z.x1 + 4, z.x2 - 4), 0, rand(z.z1 + 4, z.z2 - 4)); Game.koppelW = { h, zone: 'koppel1', target: null, wait: 2 }; }
};
Game.moveScript = function (h, pts, onDone, finalH) { Game.script = { h, pts: pts.map(p => p.clone()), onDone, finalH }; };
Game.updateScript = function (dt) {
  const S = Game.script; if (!S) return false; const h = S.h; const t = S.pts[0];
  World.gates.forEach(G => { if (G.manual && !G.open && dist2(h.pos.x, h.pos.z, G.center.x, G.center.z) < 4.5) { World.setGate(G, true); G.autoClose = true; } });
  const dx = t.x - h.pos.x, dz = t.z - h.pos.z, d = Math.hypot(dx, dz);
  if (d < 0.25) { S.pts.shift(); if (!S.pts.length) { if (S.finalH != null) h.heading = S.finalH; h.speed = 0; Game.script = null; S.onDone && S.onDone(); return true; } return true; }
  const hd = Math.atan2(dx, dz); h.heading += angDiff(h.heading, hd) * Math.min(1, dt * 6); const sp = 2.2; h.pos.x += dx / d * Math.min(d, sp * dt); h.pos.z += dz / d * Math.min(d, sp * dt); h.speed = sp; h.gait = 'schritt'; return true;
};
Game.startLead = function (h) { Game.crumbs = [{ x: h.pos.x, z: h.pos.z }, { x: Game.player.pos.x, z: Game.player.pos.z }]; };
// Strick zeichnen: vom Halfter zur Hand durchhängend, das Ende baumelt aus der Hand
Game.drawRope = function (a, b, ry, dt) {
  const LEN = 2.5, d = a.distanceTo(b), slack = Math.max(0, LEN - d);
  let sag = Math.sqrt(3 * Math.max(d, 0.3) * slack / 8); sag = Math.min(sag, Math.min(a.y, b.y) - 0.06);
  Game._ropeSw = (Game._ropeSw || 0) + dt * 2.2; const sw = Math.sin(Game._ropeSw) * 0.03;
  const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; const p = a.clone().lerp(b, u); p.y -= 4 * sag * u * (1 - u); p.x += sw * u * (1 - u) * 4; pts.push(p); }
  // übriges Ende: hängt aus der Faust nach unten
  const fx = Math.sin(ry), fz = Math.cos(ry);
  pts.push(new THREE.Vector3(b.x + fx * 0.04, b.y - 0.18, b.z + fz * 0.04), new THREE.Vector3(b.x + fx * 0.05 + sw, b.y - 0.42, b.z + fz * 0.05), new THREE.Vector3(b.x + fx * 0.03 + sw * 1.5, b.y - 0.6, b.z + fz * 0.03));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const old = Game.rope.geometry; Game.rope.geometry = new THREE.TubeGeometry(curve, 48, 0.011, 6, false); old.dispose();
  Game.ropeTex.repeat.set(curve.getLength() / 0.035, 1);
  Game.ropeClip.position.copy(a); Game.ropeClip.lookAt(b);
};
Game.leadUpdate = function (h, dt) {
  const pp = Game.player.pos, c = Game.crumbs; const last = c[c.length - 1];
  if (dist2(pp.x, pp.z, last.x, last.z) > 0.3) { c.push({ x: pp.x, z: pp.z }); if (c.length > 80) c.shift(); }
  let need = 2.3 * Math.max(0.8, h.S), acc = 0, tgt = c[0];
  for (let i = c.length - 1; i > 0; i--) { const seg = dist2(c[i].x, c[i].z, c[i - 1].x, c[i - 1].z); if (acc + seg >= need) { const t = (need - acc) / seg; tgt = { x: lerp(c[i].x, c[i - 1].x, t), z: lerp(c[i].z, c[i - 1].z, t) }; break; } acc += seg; tgt = c[i - 1]; }
  if (Game.grazeT > 0) { h.speed = 0; h.headTarget = 1; return; }
  // Pferd geht NEBEN dir (rechts, Kopf auf Höhe deiner Schulter) – nur wo Platz ist, sonst hinter dir
  let side = false;
  { const back = c[Math.max(0, c.length - 4)], mvx = pp.x - back.x, mvz = pp.z - back.z, ml = Math.hypot(mvx, mvz);
    if (ml > 0.6) { const fx = mvx / ml, fz = mvz / ml, rx = -fz, rz = fx, S = Math.max(0.8, h.S); const st = { x: pp.x + rx * 1.05 * S - fx * 0.55 * S, z: pp.z + rz * 1.05 * S - fz * 0.55 * S }; const probe = V(st.x, st.z), q = V(pp.x + rx * 0.6, pp.z + rz * 0.6); World.collide(probe, 0.55 * S); World.collide(q, 0.3);
      if (dist2(probe.x, probe.z, st.x, st.z) < 0.04 && dist2(q.x, q.z, pp.x + rx * 0.6, pp.z + rz * 0.6) < 0.01) { tgt = st; side = true; Game._leadDir = { fx, fz }; } } }
  const dx = tgt.x - h.pos.x, dz = tgt.z - h.pos.z, d = Math.hypot(dx, dz);
  if (side && d < 0.15 && Game._leadDir) { h.heading += angDiff(h.heading, Math.atan2(Game._leadDir.fx, Game._leadDir.fz)) * Math.min(1, dt * 4); }
  if (d > 0.15) { const sp = Math.min(6, d * 2.4); h.pos.x += dx / d * Math.min(d, sp * dt); h.pos.z += dz / d * Math.min(d, sp * dt);
    const hd = side && Game._leadDir ? Math.atan2(Game._leadDir.fx * 2 + dx / d, Game._leadDir.fz * 2 + dz / d) : Math.atan2(dx, dz); h.heading += angDiff(h.heading, hd) * Math.min(1, dt * 5); h.speed = sp; h.gait = sp > 3 ? 'trab' : 'schritt'; }
  else h.speed = 0;
  h.headTarget = 0;
};

// ---------- Neue Pferde mit dem Anhänger ----------
Game.dayOfYear = d => Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
Game.checkArrivals = function () {
  const p = Game.p, now = new Date(), yr = now.getFullYear(), doy = Game.dayOfYear(now);
  if (!p.arrivals || p.arrivals.year !== yr) { const n = randi(2, 5); const dates = Array.from({ length: n }, () => randi(1, 365)).sort((a, b) => a - b); p.arrivals = { year: yr, dates, done: dates.filter(d => d < doy) }; }
  const due = p.arrivals.dates.filter(d => d <= doy && !p.arrivals.done.includes(d)); if (due.length) { p.arrivals.done.push(...due); p.pendingArrival = true; }
  if (p.day >= 2 && !p.firstArrivalDone) { p.firstArrivalDone = true; p.pendingArrival = true; }
  if (p.pendingArrival && Game.freeBoxes().length) Game.trailerArrive();
};
Game.freeBoxes = function () {
  const used = new Set(Game.p.extra.map(e => e.box));
  const list = [{ key: 'p6', box: World.boxes[6] }, { key: 'p7', box: World.boxes[7] }];
  World.otherBoxes.forEach((b, i) => { if (!NPC.boxHorses.some(h => h.box === b)) list.push({ key: 'o' + i, box: b }); });
  return list.filter(x => !used.has(x.key));
};
Game.boxByKey = k => k[0] === 'p' ? World.boxes[+k.slice(1)] : World.otherBoxes[+k.slice(1)];
Game.spawnExtra = function (e) {
  const h = new Horse(e.look, e.tack); Game.scene.add(h.group); const b = Game.boxByKey(e.box); h.pos.copy(b.inside); h.heading = b.dir > 0 ? 0 : Math.PI;
  World.setPlate(b, '✨ ' + e.look.name, true); Game.extras.push({ horse: h, data: e, box: b, t: 0 }); return h;
};
Game.trailerArrive = function () {
  if (Game.trailer) return;
  const g = new THREE.Group(); const car = makeCar('#e63946'); car.position.z = 3.2; g.add(car); const tr = makeTrailer('#ffffff'); tr.position.z = -2.4; g.add(tr);
  g.position.set(0, 0, 95); g.rotation.y = Math.PI; Game.scene.add(g); Game.trailer = { g, tr, state: 'drive' };
  UI.toast('🚚 Ein Pferdeanhänger kommt die Einfahrt hoch! Ein <b>neues Pferd</b> kommt auf den Hof!', 5000);
};
Game.updateTrailer = function (dt) {
  const T = Game.trailer; if (!T) return;
  if (T.state === 'drive') { T.g.position.z -= 7 * dt; if (T.g.position.z <= 36) { T.g.position.z = 36; T.state = 'parked'; T.tr.ramp.rotation.x = 0.5; T.tr.ramp.position.y = 0.25; UI.flash('🚚 Das neue Pferd ist da!'); } }
  if (T.state === 'leave') { T.g.position.z += 9 * dt; if (T.g.position.z > 110) { Game.scene.remove(T.g); Game.trailer = null; } }
  T.ramp = T.tr.ramp.getWorldPosition(new THREE.Vector3());
};
Game.unloadHorse = function () {
  const look = randomLook(Math.random() < 0.35); const br = DATA.breeds.find(b => b.id === look.breed); const col = DATA.coat.find(c => c.hex === look.color);
  const free = Game.freeBoxes()[0]; if (!free) { UI.toast('Der Stall ist leider voll!'); return; }
  UI.modal({
    title: '✨ Ein neues Pferd!', html: `<p>Im Anhänger steht ein wunderschönes Pferd: ein <b>${br.name}</b> (${col ? col.name : 'bunt'}). Es braucht einen Namen!</p><div class="row"><input id="nhname" maxlength="16" value="${look.name}"><button class="btn small" id="nhr">🎲</button></div><p class="hint">Danach führst du es in seine neue Box im ${free.box.stable === 'pferdestall' ? 'Pferdestall' : 'Reitstall'}.</p>`,
    onOpen: () => { $('nhr').onclick = () => $('nhname').value = pick(DATA.horseNames); },
    buttons: [{ label: 'Ausladen 🐴', cls: 'pink', fn: () => {
      look.name = $('nhname').value.trim() || look.name; const tack = randomTack(); const h = new Horse(look, tack); h.setGear({ halter: true }); Game.scene.add(h.group);
      h.pos.copy(Game.trailer.ramp); h.pos.z += 1.5; h.heading = 0; Game.leadingExtra = { horse: h, data: { look, tack, box: free.key, arrived: Game.p.day }, box: free.box };
      Game.startLead(h); UI.sfx('neigh'); NPC.say(h.head, `${look.name}: Wiiieher! 💕`, 3);
      UI.toast(`Führ ${look.name} jetzt in die Box mit dem ✨-Schild!`, 4500); Game.save();
    } }],
  });
};

// ---------- Tagesablauf ----------
Game.isTeach = a => !!(DATA.activities.find(x => x.id === a) || {}).teach;
Game.pending = () => Game.p.d.signed.filter(a => !Game.p.d.done[a] && !Game.isTeach(a));
Game.pendingTeach = () => Game.p.d.signed.filter(a => !Game.p.d.done[a] && Game.isTeach(a));
Game.dayComplete = () => { const f = Game.f; return f.eveningGroomed && f.eveningFed && Game.hs.gear.blanket && Game.hs.where === 'box'; };
Game.setPhase = function (ph) {
  Game.p.phase = ph; Game.p.clock = Math.max(Game.p.clock, PHASES[ph].start);
  if (ph === 'tag') UI.flash('☀️ Viel Spaß beim Reiten!');
  if (ph === 'entspannung') { UI.flash('🌼 Entspannungszeit!'); UI.toast('Alle Pferde dürfen jetzt auf die Koppel. Und du mistest die Box aus!', 5000); }
  if (ph === 'abend') { UI.flash('🌙 Abend-Fütterungszeit!'); UI.toast('Jetzt dein Pferd richtig schön putzen, füttern und die Decke für die Nacht drauf!', 5000); }
  Game.applyPhase(); Game.save();
};
Game.applyPhase = function () {
  const ph = Game.p.phase, f = Game.f;
  if (ph === 'morgen') UI.banner(f.morningFed ? '' : '🥕 Fütterungszeit!', 'feed');
  else if (ph === 'entspannung') UI.banner('🌼 Entspannungszeit', 'relax');
  else if (ph === 'abend') UI.banner(f.eveningFed ? '🌙 Abendzeit' : '🥕 Fütterungszeit am Abend!', 'feed');
  else UI.banner('');
  NPC.ride.state = (ph === 'tag' && Game.p.d.signed.includes('ausritt_gruppe') && !Game.p.d.done.ausritt_gruppe && !Game.lesson) ? 'wait' : (Game.lesson && Game.lesson.L === NPC.ride ? 'ride' : 'hidden');
};
Game.checkPhase = function () {
  const ph = Game.p.phase, f = Game.f, hs = Game.hs, g = hs.gear;
  if (ph === 'morgen' && f.signed && f.morningFed) Game.setPhase('tag');
  else if (ph === 'tag' && f.signed && !Game.pending().length && !g.saddle && !g.bridle && (hs.where === 'box' || hs.where === 'koppel') && (!f.rode || f.afterCare) && !Game.lesson && !Game.teach && !Game.pendingTeach().length) { if (hs.where === 'koppel') f.toKoppel = true; Game.setPhase('entspannung'); }
  else if (ph === 'entspannung' && f.toKoppel && f.mucked && f.bedded && f.hayIn && hs.where === 'box') { f.horseBack = true; Game.setPhase('abend'); }
  Game.applyPhase();
};
Game.endDay = function () {
  const p = Game.p; UI.closeModal(true);
  const fade = $('fade'); fade.innerHTML = `<div>🌙✨<br>Gute Nacht, ${p.horse.name}!<br><small>Schlaf gut 💤</small></div>`; fade.classList.add('show'); G.mode = 'fade';
  setTimeout(() => {
    p.day++; p.d = Game.freshDay(); p.phase = 'morgen'; p.clock = 7; p.karre = 'leer';
    ['halfter', 'strick', 'putzkasten', 'sattel', 'satteldecke', 'trense', 'decke', 'eimer', 'mistgabel', 'schubkarre', 'stroh', 'heu', 'getraenk'].forEach(i => delete p.inv[i]);
    p.hs.where = 'box'; Game.placeHorse(); World.forks.forEach(f => f.visible = true); World.barrows.forEach(b => b.visible = true); World.boxDoors.forEach(d => World.setBoxDoor(d, false)); if (Game.teach) Game.stopTeach();
    Game.player.pos.copy(World.P.spawn); Game.newWeather(); Game.checkArrivals(); Game.applyPhase(); Game.refreshCarry(); Game.save();
    fade.innerHTML = `<div>🌅<br>Guten Morgen!<br><small>Tag ${p.day} auf dem ${GAME_TITLE}</small></div>`;
    setTimeout(() => { fade.classList.remove('show'); G.mode = 'play'; Game.chooseWeather(); }, 2200);
  }, 2600);
};

// ---------- Wetter & Licht ----------
const WEATHERS = [
  { id: 'sonne', icon: '☀️', name: 'Sonnig' }, { id: 'wolken', icon: '⛅', name: 'Bewölkt' }, { id: 'regen', icon: '🌧️', name: 'Regen' },
  { id: 'gewitter', icon: '⛈️', name: 'Gewitter' }, { id: 'schnee', icon: '❄️', name: 'Schnee' }, { id: 'zufall', icon: '🎲', name: 'Überraschung' },
];
const WSLOTS = [['morgen', '🌅 Morgens'], ['mittag', '🌞 Mittags'], ['nachmittag', '🍰 Nachmittags'], ['abend', '🌙 Abends']];
Game.wSlot = () => { const t = Game.p ? Game.p.clock : 12; return t < 11 ? 'morgen' : t < 14 ? 'mittag' : t < 17.5 ? 'nachmittag' : 'abend'; };
Game.randWeather = () => { const r = Math.random(); return r < 0.5 ? 'sonne' : r < 0.8 ? 'wolken' : 'regen'; };
Game.planFor = function () { const pl = Game.p && Game.p.wplan; if (!pl || pl.day !== Game.p.day) return null; const v = pl[Game.wSlot()]; return v === 'zufall' ? (pl['_z' + Game.wSlot()] = pl['_z' + Game.wSlot()] || Game.randWeather()) : v; };
Game.newWeather = function () { Game.weather = { type: Game.planFor() || Game.randWeather(), t: rand(150, 300) }; Game.weather.last = Game.weather.type; };
Game.weatherMsg = t => ({ regen: '🌧️ Oh, es fängt an zu regnen!', sonne: '☀️ Die Sonne kommt raus!', wolken: '⛅ Es zieht sich zu.', gewitter: '⛈️ Ein Gewitter! Gut, dass es eine Reithalle gibt.', schnee: '❄️ Juhu, es schneit!' })[t];
// Wetter für heute selber aussuchen (morgens, mittags, nachmittags, abends)
Game.chooseWeather = function (after) {
  const p = Game.p, cur = p.wplan && p.wplan.day === p.day ? p.wplan : null;
  const sel = {}; WSLOTS.forEach(([k]) => sel[k] = cur ? cur[k] : 'sonne');
  const rows = () => WSLOTS.map(([k, n]) => `<div class="wrow"><b>${n}</b><div class="ch">${WEATHERS.map(w => `<button class="chc ${sel[k] === w.id ? 'on' : ''}" data-s="${k}" data-w="${w.id}">${w.icon} ${w.name}</button>`).join('')}</div></div>`).join('');
  const card = UI.modal({ title: `🌤️ Wie soll das Wetter heute sein?`, wide: true,
    html: `<p>Du bestimmst das Wetter für <b>Tag ${p.day}</b>! Für den ganzen Tag gleich – oder wechselhaft, zu jeder Tageszeit anders.</p><div class="ch wall">${WEATHERS.map(w => `<button class="chc" data-all="${w.id}">Ganzer Tag ${w.icon}</button>`).join('')}</div><div id="wrows">${rows()}</div>`,
    buttons: [{ label: 'Fertig ✔', cls: 'pink', fn: () => {
      p.wplan = Object.assign({ day: p.day }, sel); const t = Game.planFor(); Game.weather.type = t; Game.weather.last = t;
      UI.toast(WSLOTS.every(([k]) => sel[k] === sel.morgen) ? `${WEATHERS.find(w => w.id === sel.morgen).icon} So wird heute der ganze Tag!` : `🌈 Heute wird es wechselhaft: ${WSLOTS.map(([k]) => WEATHERS.find(w => w.id === sel[k]).icon).join(' → ')}`, 4500);
      Game.save(); if (after) after(); } }] });
  const wire = () => { card.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { UI.sfx('click'); sel[b.dataset.s] = b.dataset.w; $('wrows').innerHTML = rows(); wire(); }); };
  card.querySelectorAll('[data-all]').forEach(b => b.onclick = () => { UI.sfx('click'); WSLOTS.forEach(([k]) => sel[k] = b.dataset.all); $('wrows').innerHTML = rows(); wire(); });
  wire();
};
Game.updateWeather = function (dt) {
  const W = Game.weather; W.t -= dt; const plan = Game.planFor();
  if (plan) { if (plan !== W.last) { W.last = W.type = plan; UI.toast(Game.weatherMsg(plan)); if ((plan === 'regen' || plan === 'gewitter') && !Adv.away()) NPC.say(NPC.hall.teacher.head, 'Herr Kessler: Es regnet – gut, dass wir eine Halle haben!', 4); } else if (Adv.cur !== 'eis') W.type = plan; }
  else if (W.t <= 0) { const old = W.type; W.type = W.last = Game.randWeather(); W.t = rand(150, 320); if (W.type !== old) { UI.toast(Game.weatherMsg(W.type)); if (W.type === 'regen') NPC.say(NPC.hall.teacher.head, 'Herr Kessler: Es regnet – gut, dass wir eine Halle haben!', 4); } }
  if (Adv.cur === 'eis') return; // Die Eiswelt macht ihren eigenen Schnee
  const rn = Game.rain, snow = W.type === 'schnee', wet = W.type === 'regen' || W.type === 'gewitter';
  rn.visible = wet || snow;
  if (snow !== !!Game.snow) { Game.snow = snow; rn.material.color.set(snow ? '#ffffff' : '#cfe6ff'); rn.material.size = snow ? 0.3 : 0.14; }
  if (rn.visible) { const a = rn.geometry.attributes.position; const c = Game.camera.position; const sp = snow ? 3.5 : W.type === 'gewitter' ? 34 : 28; for (let i = 0; i < a.count; i++) { let y = a.getY(i) - sp * dt; if (y < 0) y += 35; a.setY(i, y); if (snow) a.setX(i, a.getX(i) + Math.sin(G.time + i) * dt * 0.3); } a.needsUpdate = true; rn.position.set(Math.round(c.x), World.groundY(c.x, c.z), Math.round(c.z)); }
  // Blitze beim Gewitter
  if (W.type === 'gewitter') { Game.flashT = (Game.flashT || rand(4, 9)) - dt; if (Game.flashT <= 0) { Game.flashT = rand(5, 12); Game.flashK = 1; if (Math.random() < 0.5) setTimeout(() => Game.flashK = 0.8, 180); } }
  if (Game.flashK > 0) Game.flashK = Math.max(0, Game.flashK - dt * 4);
};
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
Game.updateLight = function () {
  const t = Game.p ? Game.p.clock : 12, W = Game.weather ? Game.weather.type : 'sonne';
  const az = Math.PI * clamp((t - 6) / 15, 0, 1); const el = Math.sin(az);
  const fp = Game.player ? (Game.player.mode === 'ride' ? Game.horse.pos : Game.player.pos) : V(0, 0); const fy = World.groundY(fp.x, fp.z);
  Game.sun.position.set(fp.x + Math.cos(az) * 120, fy + 15 + el * 110, fp.z - 50); Game.sun.target.position.set(fp.x, fy, fp.z);
  const eve = clamp((t - 17) / 2.5, 0, 1), night = clamp((t - 19.6) / 1.2, 0, 1), morn = clamp((8 - t) / 1, 0, 1);
  const rainK = W === 'gewitter' ? 1.15 : W === 'regen' ? 1 : W === 'schnee' ? 0.6 : W === 'wolken' ? 0.4 : 0;
  _c1.set('#4fa8ff').lerp(_c2.set('#7a6ad8'), eve).lerp(_c2.set('#141c48'), night).lerp(_c2.set('#8a9bb0'), rainK * 0.8);
  World.sky.material.uniforms.top.value.copy(_c1);
  _c1.set('#d8f0ff').lerp(_c2.set('#ffb38a'), Math.max(eve, morn * 0.6)).lerp(_c2.set('#2a3466'), night).lerp(_c2.set('#c4ccd6'), rainK * 0.75);
  World.sky.material.uniforms.bottom.value.copy(_c1); Game.scene.fog.color.copy(_c1); Game.scene.fog.far = W === 'regen' || W === 'gewitter' ? 190 : W === 'schnee' ? 230 : 340;
  Game.sun.color.set('#fff3dc').lerp(_c2.set('#ffa060'), Math.max(eve, morn * 0.5)); Game.sun.intensity = (1.15 - eve * 0.35 - night * 0.6) * (1 - rainK * 0.55);
  Game.hemi.intensity = 0.75 - night * 0.4 - rainK * 0.15 + (Game.flashK || 0) * 1.6; Game.amb.intensity = 0.18 + night * 0.05;
  World.cloudMat.color.set(W === 'gewitter' ? '#6a7180' : W === 'regen' ? '#8d96a3' : W === 'wolken' ? '#e8ecf2' : '#ffffff'); World.clouds.visible = true; World.clouds.children.forEach((c, i) => c.visible = W !== 'sonne' || i % 3 === 0);
  const lampOn = t > 18.6 || W === 'regen' || W === 'gewitter'; World.lamps.forEach(m => m.emissiveIntensity = lampOn ? 1.4 : 0);
};

// ---------- Eingabe ----------
Game.setupInput = function () {
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return; Game.keys[e.code] = true;
    if (G.mode !== 'play' || UI.modalOpen) return;
    if (Game.player && Game.player.mode === 'ride') {
      const order = ['halt', 'schritt', 'trab', 'galopp']; const i = order.indexOf(Game.ride.gait);
      if (e.code === 'KeyW' || e.code === 'ArrowUp') Game.setGait(order[Math.min(3, i + 1)]);
      if (e.code === 'KeyS' || e.code === 'ArrowDown') Game.setGait(order[Math.max(0, i - 1)]);
      if (e.code === 'Digit1') Game.setGait('schritt'); if (e.code === 'Digit2') Game.setGait('trab'); if (e.code === 'Digit3') Game.setGait('galopp'); if (e.code === 'Digit0') Game.setGait('halt');
      if (e.code === 'Space') { e.preventDefault(); Game.jump(); }
    }
    if (e.code === 'KeyM') Game.bigMap();
  });
  addEventListener('keyup', e => Game.keys[e.code] = false);
  // ---- Touch, Trackpad & Maus ----
  // Finger: einfach wischen = laufen/lenken · Finger kurz gedrückt halten und dann ziehen = Bild drehen · zwei Finger = drehen & zoomen
  // Trackpad/Maus: klicken (drücken) und ziehen = Bild drehen · mit zwei Fingern wischen = laufen/lenken · zwei Finger auseinander = zoomen
  const c = $('c'); let pd = null; const touches = new Map();
  const joy = $('joy'), knob = $('knob');
  const showJoy = (x, y) => { joy.style.display = 'block'; joy.style.left = (x - 70) + 'px'; joy.style.top = (y - 70) + 'px'; joy.style.bottom = 'auto'; };
  const hideJoy = () => { joy.style.display = 'none'; knob.style.transform = ''; };
  const stopWalk = () => { Game.joy.x = Game.joy.y = 0; hideJoy(); };
  const rotateCam = (dx, dy) => { const C = Game.camTask || Game.cam; C.yaw -= dx * 0.006; C.pitch = clamp(C.pitch + dy * 0.004, -0.05, 1.35); Game.camDragT = 1.5; };
  const zoomCam = f => { const C = Game.camTask || Game.cam; C.dist = clamp(C.dist * f, 1.8, 22); };
  const flickGait = up => { if (!(Game.player && Game.player.mode === 'ride')) return; const order = ['halt', 'schritt', 'trab', 'galopp']; const i = order.indexOf(Game.ride.gait); Game.setGait(order[clamp(i + (up ? 1 : -1), 0, 3)]); };
  c.addEventListener('pointerdown', e => {
    if (UI.modalOpen) return; try { c.setPointerCapture(e.pointerId); } catch (er) { }
    const T = Tasks.cur;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2 && e.pointerType !== 'mouse') { // zweiter Finger: drehen & zoomen
      stopWalk(); clearTimeout(pd && pd.timer); const [a, b] = [...touches.values()]; pd = { mode: 'two', d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; return;
    }
    pd = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t0: performance.now(), mode: 'cam', id: e.pointerId };
    if (T && T.kind === 'steps') { if (Tasks.stepDown(e.clientX, e.clientY)) pd.mode = 'sdrag'; return; }
    if (T && T.kind === 'tap') { Tasks.tapAt(e.clientX, e.clientY); return; }
    if (T && T.kind === 'scoop') { Tasks.scoopDown(e.clientX, e.clientY); pd.mode = 'scoop'; return; }
    if (T && T.kind === 'groom' && T.tool === 'hufkratzer' && T.lifted == null) { Tasks.tapLeg(e.clientX, e.clientY); return; }
    if (T && T.kind === 'groom' && T.tool) {
      const tool = DATA.tools.find(x => x.id === T.tool);
      const near = T.spots.some(sp => { if (sp.type !== tool.spot || (sp.type === 'hoof' && sp.leg !== T.lifted)) return false; const p = sp.s.getWorldPosition(new THREE.Vector3()).project(Game.camera); return Math.hypot((p.x * 0.5 + 0.5) * innerWidth - e.clientX, (-p.y * 0.5 + 0.5) * innerHeight - e.clientY) < 90; });
      Game.raycaster.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1), Game.camera);
      const hit = Game.raycaster.intersectObject(T.horse.group, true).some(x => !x.object.isSprite);
      if (near || hit) { pd.mode = 'rub'; return; }
    }
    // Finger ohne Aufgabe: warten, ob gewischt (laufen) oder gedrückt gehalten (Kamera) wird
    if (e.pointerType !== 'mouse' && !T && G.mode === 'play') {
      pd.mode = 'pending';
      pd.timer = setTimeout(() => { if (pd && pd.mode === 'pending') { pd.mode = 'cam'; UI.sfx('click'); } }, 330);
    }
  });
  c.addEventListener('pointermove', e => {
    $('cursorTool').style.left = e.clientX + 'px'; $('cursorTool').style.top = e.clientY + 'px';
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!pd) return;
    if (pd.mode === 'two') {
      if (touches.size < 2) return; const [a, b] = [...touches.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      if (pd.d > 10 && d > 10) zoomCam(pd.d / d); rotateCam(cx - pd.cx, cy - pd.cy); pd.d = d; pd.cx = cx; pd.cy = cy; return;
    }
    if (e.pointerId !== pd.id) return;
    const dx = e.clientX - pd.x, dy = e.clientY - pd.y; pd.x = e.clientX; pd.y = e.clientY;
    if (pd.mode === 'pending' && Math.hypot(e.clientX - pd.sx, e.clientY - pd.sy) > 12) { clearTimeout(pd.timer); pd.mode = 'walk'; showJoy(pd.sx, pd.sy); }
    if (pd.mode === 'walk') {
      let jx = e.clientX - pd.sx, jy = e.clientY - pd.sy; const d = Math.hypot(jx, jy), m = 60; if (d > m) { jx *= m / d; jy *= m / d; }
      knob.style.transform = `translate(${jx}px,${jy}px)`; Game.joy.x = jx / m; Game.joy.y = -jy / m;
      if (Game.player && Game.player.mode === 'ride') Game.joy.y = 0; // beim Reiten lenkt Wischen nur nach links/rechts
    }
    else if (pd.mode === 'rub') Tasks.rub(e.clientX, e.clientY, dx, dy);
    else if (pd.mode === 'sdrag') Tasks.stepMove(dx, dy);
    else if (pd.mode === 'scoop') Tasks.scoopMove(e.clientX, e.clientY);
    else if (pd.mode === 'cam') rotateCam(dx, dy);
  });
  const up = e => {
    touches.delete(e.pointerId);
    if (pd && pd.mode === 'two') { if (touches.size === 0) pd = null; return; }
    if (pd && e.pointerId === pd.id) {
      clearTimeout(pd.timer);
      const dt2 = performance.now() - pd.t0, fx = e.clientX - pd.sx, fy = e.clientY - pd.sy;
      if (pd.mode === 'walk' && dt2 < 380 && Math.abs(fy) > 50 && Math.abs(fy) > Math.abs(fx) * 1.3) flickGait(fy < 0);
      if (pd.mode === 'walk') stopWalk();
      if (pd.mode === 'sdrag') Tasks.stepUp();
      if (pd.mode === 'scoop') Tasks.scoopUp();
      pd = null;
    }
  };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  // Trackpad: zwei Finger wischen = laufen (Mausrad ebenso), zwei Finger auseinanderziehen (Strg) = zoomen
  Game.wheel = { x: 0, y: 0, t: 0, acc: 0 };
  c.addEventListener('wheel', e => {
    e.preventDefault(); if (UI.modalOpen) return;
    if (e.ctrlKey) { zoomCam(1 + e.deltaY * 0.01); return; }
    const k = e.deltaMode === 1 ? 16 : 1, dx = e.deltaX * k, dy = e.deltaY * k;
    if (Tasks.cur || G.mode !== 'play') { zoomCam(1 + dy * 0.001); return; }
    const W = Game.wheel; W.t = performance.now();
    W.x = clamp(W.x * 0.6 + (-dx / 18) * 0.4 * 2, -1, 1); W.y = clamp(W.y * 0.6 + (dy / 18) * 0.4 * 2, -1, 1);
    if (Game.player && Game.player.mode === 'ride') { W.acc += dy; if (W.acc > 450) { W.acc = 0; flickGait(true); } else if (W.acc < -450) { W.acc = 0; flickGait(false); } W.y = 0; }
  }, { passive: false });
  // Safari-Trackpad-Zoom (Gesten)
  addEventListener('gesturestart', e => e.preventDefault()); addEventListener('gesturechange', e => { e.preventDefault(); if (!UI.modalOpen) zoomCam(1 / Math.max(0.5, Math.min(2, e.scale ** 0.08))); });
  joy.style.pointerEvents = 'none';
  // Knöpfe
  $('tWeather').onclick = () => { if (G.mode === 'play' && !Tasks.cur) Game.chooseWeather(); }; $('bMap').onclick = () => Game.bigMap(); $('mini').onclick = () => Game.bigMap();
  $('bHelp').onclick = () => UI.modal({ title: '❓ Hilfe', wide: true, html: Game.controlsHtml() + `<p>Der Tag auf dem Hof: 🌅 <b>Morgen</b> – eintragen & füttern · ☀️ <b>Tag</b> – Pferd fertig machen & reiten · 🌼 <b>Entspannungszeit</b> – Pferd auf die Koppel & Box ausmisten · 🌙 <b>Abend</b> – putzen, füttern, Decke drauf.</p><p>Zwischendurch kannst du im <b>Reiterstübchen</b> was trinken, auf den <b>Bänken</b> bei den Reitstunden zuschauen, im <b>Park</b> mit den Ponys spazieren und im <b>Hofladen</b> Leckerlis holen.</p>` });
  $('bExit').onclick = () => { Game.save(); try { localStorage.removeItem(LAST_KEY); } catch (e) { } location.reload(); };
  $('bAvatar').onclick = () => { UI.sfx('click'); Game.editAvatar(); };
  document.querySelectorAll('[data-gait]').forEach(b => b.onclick = () => Game.setGait(b.dataset.gait)); $('bJump').onclick = () => Game.jump();
};
Game.inputVec = function () {
  const k = Game.keys; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), z = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
  x += Game.joy.x; z += Game.joy.y;
  const W = Game.wheel; if (W) { const age = performance.now() - W.t; if (age > 140) { W.x *= 0.8; W.y *= 0.8; if (Math.abs(W.x) < 0.02) W.x = 0; if (Math.abs(W.y) < 0.02) W.y = 0; } x += W.x; z += W.y; }
  const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } return { x, z };
};

// ---------- Aufgaben-Modus ----------
Game.startTask = function () { G.mode = 'task'; Game.player.mode = Game.player.mode === 'ride' ? 'ride' : 'task'; $('actions').style.display = 'none'; $('ridebar').style.display = 'none'; };
Game.endTask = function () { G.mode = 'play'; if (Game.player.mode === 'task') Game.player.mode = 'walk'; Game.camTask = null; $('actions').style.display = ''; UI._actSig = ''; Game.player.person.anim = 'idle'; Game.save(); };
Game.setTaskCam = function (target, dist, pitch) {
  const yaw = Game.camTask ? Game.camTask.yaw : Math.atan2(Game.camera.position.x - target.x, Game.camera.position.z - target.z);
  Game.camTask = { target: target.clone(), dist, pitch, yaw, tgtY: null };
};
Game.placeBeside = function (h, d) {
  const s = h.heading + Math.PI / 2; const p = Game.player.pos; const side = (p.x - h.pos.x) * Math.sin(s) + (p.z - h.pos.z) * Math.cos(s) >= 0 ? 1 : -1;
  p.set(h.pos.x + Math.sin(s) * d * side * h.S + Math.sin(h.heading) * 0.2, 0, h.pos.z + Math.cos(s) * d * side * h.S + Math.cos(h.heading) * 0.2);
  Game.player.person.group.rotation.y = Math.atan2(h.pos.x - p.x, h.pos.z - p.z);
};

// ---------- Reiten ----------
// Beim Satteln: Steigbügel auf die richtige Länge schnallen (Arm-Regel)
Game.stirrupModal = function (onOk, okLabel, laterLabel, onLater) {
  const off = [0, 0].map(() => pick([-3, -2, -1, 1, 2, 3])); if (Math.random() < 0.2) off[randi(0, 1)] = 0;
  const side = (i) => { const o = off[i], ok = o === 0, ironY = 150 + o * 11, hole = 3 - o;
    const holes = Array.from({ length: 7 }, (_, k) => `<circle cx="75" cy="${34 + k * 9}" r="2.6" fill="${k === hole ? '#c9c9c9' : '#2a1a10'}"/>`).join('');
    return `<div class="stb"><b>${i === 0 ? 'Linker' : 'Rechter'} Bügel</b>
      <svg viewBox="0 0 150 205" width="150" height="205">
        <rect x="18" y="8" width="114" height="112" rx="26" fill="#7a4a24"/><rect x="26" y="16" width="98" height="96" rx="20" fill="none" stroke="#a8743f" stroke-dasharray="4 3"/>
        <rect x="68" y="6" width="14" height="${ironY - 10}" rx="3" fill="#3a2414"/>${holes}
        <rect x="64" y="${30 + hole * 9}" width="22" height="10" rx="2" fill="none" stroke="#d8d8d8" stroke-width="2.5"/>
        <path d="M52 ${ironY} Q75 ${ironY - 38} 98 ${ironY}" fill="none" stroke="#c7c9cf" stroke-width="5"/><rect x="50" y="${ironY - 2}" width="50" height="7" rx="2" fill="#c7c9cf"/><rect x="54" y="${ironY}" width="42" height="3" fill="#333"/>
        <line x1="8" y1="150" x2="142" y2="150" stroke="${ok ? '#3cb84a' : '#ff5fa2'}" stroke-width="2" stroke-dasharray="5 4"/><text x="8" y="146" font-size="11" fill="#555">Achsel</text>
        <path d="M75 ${30 + hole * 9} L75 150" stroke="#f3c9a3" stroke-width="9" stroke-linecap="round" opacity="0.55"/>
      </svg>
      <div class="ch"><button class="chc" data-s="${i}" data-d="-1">⬆️ kürzer</button><button class="chc" data-s="${i}" data-d="1">⬇️ länger</button></div>
      <div class="stbok ${ok ? 'on' : ''}">${ok ? '✔ passt genau!' : o > 0 ? '↕️ zu lang' : '↕️ zu kurz'}</div></div>`; };
  const render = card => {
    card.querySelector('.mbody').innerHTML = `<p>Jetzt stellst du die Steigbügel auf deine Länge ein – das muss man nach dem Satteln <b>jedes Mal</b> machen! 🏇</p>
      <p class="hint">So geht's: Fingerspitzen an die Schnalle oben am Sattel legen, Arm ausstrecken und den Bügel zur Achsel ziehen. Der Bügel soll genau bis unter die Achsel reichen.</p>
      <div class="stbrow">${side(0)}${side(1)}</div>`;
    card.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const i = +b.dataset.s; off[i] = clamp(off[i] + +b.dataset.d, -4, 4); UI.sfx('click'); if (!off[0] && !off[1]) UI.sfx('ok'); render(card); });
  };
  UI.modal({ title: '🪢 Steigbügel einstellen', wide: true, onOpen: render, buttons: [{ label: okLabel || 'Passt! ✔', cls: 'pink', fn: () => {
    if (off[0] || off[1]) { UI.toast(`Die Bügel passen noch nicht: ${off.map((o, i) => o ? (i ? 'rechts ' : 'links ') + (o > 0 ? 'zu lang' : 'zu kurz') : '').filter(Boolean).join(', ')} 🙂`, 3500); return true; }
    if (!Game.f.stirrupsOk) { Game.f.stirrupsOk = true; Game.stars(1, 'Steigbügel richtig eingestellt! 🪢'); }
    Game.player.person.stirrupLen = 0; setTimeout(onOk, 0);
  } }, { label: laterLabel || 'Später', cls: 'gray', fn: () => { if (onLater) setTimeout(onLater, 0); } }] });
};
Game.mount = function (act, dur) {
  if (Game.hs.stirrupsSet) { Game.player.person.stirrupLen = 0; Game._mountNow(act, dur); return; }
  Game.stirrupModal(() => { Game.hs.stirrupsSet = true; Game._mountNow(act, dur); }, 'Aufsitzen! 🐴', 'Doch nicht');
};
Game._mountNow = function (act, dur) {
  const h = Game.horse, person = Game.player.person; Game.hs.where = 'ridden'; Game.player.mode = 'ride';
  mount(person, h); Game.rideAct = act; Game.rideDur = dur; Game.ride = { gait: 'halt', speed: 0 }; Game.soloT = 0; Game.soloReady = false; Game.rideT = 0;
  Game.f.rode = true; Game.f.afterCare = false; Game.cam.dist = 9; UI.sfx('neigh');
  const a = DATA.activities.find(x => x.id === act);
  UI.toast(a ? `🏇 Auf geht's: <b>${a.name}</b>! Der Pfeil zeigt dir den Weg.` : '🏇 Viel Spaß beim Reiten!', 4000); UI.toast('Tipp: Nach links oder rechts wischen = lenken · schnell nach oben wischen = schneller · nach unten = langsamer · oder die Knöpfe unten', 6000);
  Game.applyPhase(); Game.save();
};
Game.dismount = function () {
  if (Game.lesson) { UI.toast('Erst die Stunde zu Ende reiten! 😉'); return; }
  const h = Game.horse, person = Game.player.person; dismount(person, h, Game.scene);
  Game.player.mode = 'walk'; Game.hs.where = 'led'; h.speed = 0; Game.ride.speed = 0;
  const s = h.heading + Math.PI / 2; Game.player.pos.set(h.pos.x + Math.sin(s) * 1.2, 0, h.pos.z + Math.cos(s) * 1.2); World.collide(Game.player.pos, 0.35);
  if (Game.rideT > 20) Game.f.sweaty = true; Game.rideAct = null; Game.startLead(h); Game.cam.dist = 7.5;
  $('ridebar').style.display = 'none'; Game.save(); UI.toast('Gut gemacht! Führ dein Pferd jetzt zum Anbindeplatz. 🐴');
};
Game.setGait = function (g) { if (Game.player.mode !== 'ride') return; Game.ride.gait = g; UI.sfx('click'); document.querySelectorAll('[data-gait]').forEach(b => b.classList.toggle('on', b.dataset.gait === g)); };
Game.jump = function () {
  const R = Game.ride, h = Game.horse; if (Game.player.mode !== 'ride') return;
  if (R.gait !== 'trab' && R.gait !== 'galopp') { UI.toast('Zum Springen musst du traben oder galoppieren!'); return; }
  let dur = 0.9;
  if (World.jumpGroup.visible) for (const j of World.jumps) { const dx = j.x - h.pos.x, dz = j.z - h.pos.z, d = Math.hypot(dx, dz); const fwd = Math.sin(h.heading) * dx / d + Math.cos(h.heading) * dz / d; if (d < 10 && fwd > 0.75) { dur = clamp(2 * d / Math.max(2, R.speed), 0.55, 1.3); break; } }
  if (h.startJump(dur)) UI.sfx('click');
};
Game.updateRide = function (dt, inp) {
  const h = Game.horse, R = Game.ride; Game.rideT += dt;
  const turn = inp.x; h.heading -= turn * (R.gait === 'galopp' ? 1.5 : 1.9) * dt;
  const tgt = RIDE_SPEED[R.gait]; R.speed += clamp(tgt - R.speed, -6 * dt, 3.2 * dt);
  const before = h.pos.clone(); h.pos.x += Math.sin(h.heading) * R.speed * dt; h.pos.z += Math.cos(h.heading) * R.speed * dt;
  World.collide(h.pos, 0.85 * h.S);
  if (World.inPond(h.pos.x, h.pos.z, 0.8) && !Game.horseSwam) { Game.horseSwam = true; UI.toast(`💦 ${h.look.name} plantscht im Wasser!`); if (!Game.f.horseBath) { Game.f.horseBath = true; Game.stars(1, 'Baden mit dem Pferd!'); } } else if (!World.inPond(h.pos.x, h.pos.z, 0)) Game.horseSwam = false;
  const moved = h.pos.distanceTo(before); if (R.speed > 2 && moved < R.speed * dt * 0.3) { R.speed *= 0.5; }
  h.speed = R.speed; h.gait = R.gait === 'halt' ? 'schritt' : R.gait;
  if (R.speed > 0.5 && Math.random() < dt * R.speed * 0.9) UI.sfx('clop');
  // Sprünge prüfen
  if (World.jumpGroup.visible) {
    Game.jprev = Game.jprev || new Map();
    for (const j of World.jumps) {
      const dx = h.pos.x - j.x, dz = h.pos.z - j.z, c = Math.cos(j.rot), s = Math.sin(j.rot);
      const lx = dx * c - dz * s, lz = dx * s + dz * c; const prev = Game.jprev.get(j);
      if (prev != null && Math.abs(lx) < j.w / 2 + 0.4 && Math.abs(lz) < 2.5 && Math.sign(prev) !== Math.sign(lz) && prev !== 0) {
        if (h.jumpH > j.h * 0.7) { Game.sparkle(h.pos.clone().setY(2)); UI.sfx('star'); UI.toast('🎉 Super Sprung!'); Game.p.stars++; if (Game.lesson) Game.lesson.score++; Fr.jumped(true, j); }
        else { j.knocked = 4; R.speed *= 0.3; UI.toast('🙈 Oh, eine Stange ist gefallen! Drück <b>Springen</b> kurz vor dem Hindernis.'); Fr.jumped(false, j); }
      }
      Game.jprev.set(j, lz);
    }
  }
};
Game.updateJumps = function (dt) {
  World.jumps.forEach(j => { const k = j.knocked > 0; if (k) j.knocked -= dt; j.poles.forEach((p, i) => { const b = p.userData.base; const ty = k && i === 0 ? 0.08 : b.y; p.position.y += (ty - p.position.y) * Math.min(1, dt * 8); }); });
};

// ---------- Reitstunden & Aktivitäten ----------
Game.actPlaceOk = function (act) {
  const h = Game.horse.pos; const a = DATA.activities.find(x => x.id === act);
  if (a.place === 'halle') return World.inZone('halleArena', h.x, h.z);
  if (a.place === 'platz') return World.inZone('reitplatz', h.x, h.z);
  if (a.place === 'platz2') return World.inZone('reitplatzFrei', h.x, h.z);
  if (a.place === 'treffpunkt') return dist2(h.x, h.z, World.P.treff.x, World.P.treff.z) < 12;
  if (a.place === 'wald') return World.inZone('wald', h.x, h.z) || World.inZone('feldweg', h.x, h.z) || World.inZone('felder', h.x, h.z) || World.inZone('landstrasse', h.x, h.z) || World.inZone('dorf', h.x, h.z) || World.inZone('gebirge', h.x, h.z);
};
Game.actPlacePos = function (act) {
  const a = DATA.activities.find(x => x.id === act);
  return a.place === 'halle' ? V(43.5, -11) : a.place === 'platz' ? V(44, 30) : a.place === 'platz2' ? V(44, 68) : a.place === 'treffpunkt' ? World.P.treff : World.P.waldEntry;
};
Game.updateActivity = function (dt) {
  const act = Game.rideAct; if (!act || Game.p.d.done[act]) { $('lessonbox').style.display = 'none'; return; }
  const a = DATA.activities.find(x => x.id === act); const inPlace = Game.actPlaceOk(act);
  if (!a.group) {
    if (inPlace) Game.soloT += dt;
    if (Game.soloT > 20 && !Game.soloReady) { Game.soloReady = true; UI.toast(`Du kannst so lange reiten, wie du willst! Wenn du fertig bist, tippe rechts auf „Fertig“. ✔`, 5000); }
    $('lessonbox').style.display = 'block'; $('lessonbox').innerHTML = `<b>${a.icon} ${a.name}</b><br>${inPlace ? `⏱️ ${Math.floor(Game.soloT / 60)}:${String(Math.floor(Game.soloT % 60)).padStart(2, '0')} geritten` : `Reite zum Ziel: ${a.where} ➜`}`;
    return;
  }
  const Ls = Game.lesson;
  if (!Ls) {
    $('lessonbox').style.display = 'block'; $('lessonbox').innerHTML = `<b>${a.icon} ${a.name}</b><br>Reite zum Ziel: ${a.where} ➜`;
    if (inPlace) {
      const L = a.place === 'halle' ? NPC.hall : a.place === 'platz' ? NPC.platz : NPC.ride;
      Game.lesson = { act, a, L, total: Game.rideDur * 2.5, left: Game.rideDur * 2.5, score: 0, need: null, lastCmdT: L.cmdT, warnT: 0 };
      if (L === NPC.ride) { L.state = 'ride'; L.riders.forEach((r, i) => r.s = -i * 5 + 4); L.gait = 'schritt'; L.dir = 1; }
      L.cmdT = 5; NPC.say(L.teacher.head, `${L.name}: Hallo ${Game.p.name}! Schön, dass du mit ${Game.p.horse.name} dabei bist!`, 4, '#ff5fa2'); Game.speak(`Hallo ${Game.p.name}! Schön, dass du mit ${Game.p.horse.name} dabei bist!`, L.male ? 'm' : 'f');
      UI.flash(`${a.icon} ${a.name} beginnt!`);
    }
    return;
  }
  const L = Ls.L; const ok = L === NPC.ride ? dist2(Game.horse.pos.x, Game.horse.pos.z, L.riders[0].h.pos.x, L.riders[0].h.pos.z) < 28 : inPlace;
  if (ok) Ls.left -= dt; else { Ls.warnT -= dt; if (Ls.warnT <= 0) { Ls.warnT = 6; UI.toast(L === NPC.ride ? `🌲 Bleib bei der Gruppe! ${L.name} reitet vorne.` : `Komm zurück zu ${L.name}!`); } }
  if (L.cmdT > Ls.lastCmdT + 1) { const g = L.gait; Ls.need = { gait: g, t: 8, cmd: L.cmd }; }
  Ls.lastCmdT = L.cmdT;
  if (Ls.need) { if (Game.ride.gait === Ls.need.gait) { Ls.score++; UI.sfx('star'); UI.toast(`👍 ${L.name}: Super, ${Game.p.name}!`); Ls.need = null; } else { Ls.need.t -= dt; if (Ls.need.t <= 0) { UI.toast(`💡 ${L.name} hat „${GAIT_NAME[Ls.need.gait]}“ gesagt.`); Ls.need = null; Ls.miss = (Ls.miss || 0) + 1; } } }
  const m = Math.max(0, Ls.left); $('lessonbox').style.display = 'block';
  $('lessonbox').innerHTML = `<b>${a.icon} ${a.name} mit ${L.name}</b><br>⏱️ noch ${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')} · ⭐ ${Ls.score}<div class="cmd">💬 ${L.cmd || '...'}</div>${Ls.need ? `<div class="need">Jetzt: <b>${GAIT_NAME[Ls.need.gait]}</b>!</div>` : ''}`;
  if (Ls.left <= 0) Game.endLesson();
};
Game.endLesson = function () {
  const Ls = Game.lesson; Game.lesson = null; const p = Game.p; p.d.done[Ls.act] = true; const st = Ls.score + 2; p.stars += st;
  p.clock = Math.min(PHASES.tag.end - 0.2, p.clock + Game.rideDur / 60); Game.rideAct = null; Game.f.sweaty = true;
  if (Ls.L === NPC.ride) { Ls.L.state = 'hidden'; }
  NPC.say(Ls.L.teacher.head, `${Ls.L.name}: Das war toll! Bis zum nächsten Mal!`, 4);
  Game.speak(`Super geritten, ${p.name}! Das war toll!`, Ls.L.male ? 'm' : 'f');
  const rw = Game.lessonReward(Ls.score, Ls.miss || 0, Game.horse);
  UI.sfx('star'); UI.modal({ onOpen: rw.wire, title: `🎉 ${Ls.a.name} geschafft!`, html: `<p>${Ls.L.name} sagt: <i>„${rw.bad ? `Hm, ${p.name}, heute ging einiges durcheinander. Nächstes Mal klappt's besser!` : `Super geritten, ${p.name}! ${p.horse.name} war ganz brav.`}“</i></p>${rw.html}<p class="bigstar">${'⭐'.repeat(Math.min(10, st))}</p><p>Du bekommst <b>${st} Sterne</b>.</p><p>${Game.pending().length ? 'Du kannst gleich weiterreiten oder erst eine Pause machen.' : 'Reite zurück zum Stall, steig ab und versorge dein Pferd. 🐴'}</p>` });
  Game.applyPhase(); Game.save();
};
Game.finishSolo = function () {
  const act = Game.rideAct; const a = DATA.activities.find(x => x.id === act); Game.p.d.done[act] = true; Game.rideAct = null; Game.f.sweaty = true;
  Game.p.clock = Math.min(PHASES.tag.end - 0.2, Game.p.clock + clamp(Game.soloT / 120, 0.3, 2));
  Game.stars(2, `${a.name} – fertig! 🐴💖`); $('lessonbox').style.display = 'none';
};

// ---------- Effekte ----------
Game.sparkle = function () { };
Game._sparkleOld = function (p) { for (let i = 0; i < 6; i++) Game.addFx(TEX.sparkle, p.clone().add(new THREE.Vector3(rand(-0.3, 0.3), rand(0, 0.3), rand(-0.3, 0.3))), 0.3); };
// ---------- Das Pferd spricht liebe Worte (Sprechblase + Stimme) ----------
Game.LOVE = {
  pet: ['{n}, danke, dass du mich streichelst! Das ist so lieb von dir. Ich hab dich so lieb! 💕', 'Oh, {n}, das tut so gut! Du bist die Beste! 💖', 'Hihi, {n}, das kitzelt schön! Ich hab dich lieb! 🥰', '{n}, bei dir fühle ich mich ganz sicher. Danke! 💗'],
  groom: ['{n}, danke, dass du mich so schön putzt! Das ist so lieb von dir! 💕', 'Ohh ja, {n}, genau da! Das juckt immer so! 😊', '{n}, mit dir ist Putzen das Allerschönste! Ich hab dich so lieb! 💖', 'Danke, {n}! Gleich glänze ich wie ein Regenbogen! 🌈'],
  done: ['{n}, jetzt bin ich soo schön! Danke, ich hab dich ganz doll lieb! 💖', 'Danke, {n}! Du kümmerst dich so lieb um mich! 💕'],
  treat: ['Mmmh, {n}! Danke für das Leckerli! Ich hab dich so lieb! 🍎💕', '{n}, du bist die Allerbeste! Lecker! 💖'],
};
Game.horseLove = function (h, kind = 'pet', force) {
  const now = performance.now(); if (!force && now - (Game._loveT || 0) < 2500) return; Game._loveT = now;
  UI.sfx('nicker'); h.headTarget = kind === 'treat' ? 1 : 0.25; setTimeout(() => { if (h.headTarget !== 1 || kind !== 'treat') h.headTarget = 0; }, 1500);
};
Game._horseLoveOld = function (h, kind = 'pet', force) {
  const now = performance.now(); if (!force && now - (Game._loveT || 0) < (kind === 'groom' ? 9000 : 2500)) return; Game._loveT = now;
  const n = (Game.p && Game.p.name) || 'du'; const list = Game.LOVE[kind] || Game.LOVE.pet;
  let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === Game['_love_' + kind]) i = (i + 1) % list.length; Game['_love_' + kind] = i;
  const text = list[i].replace(/\{n\}/g, n); const name = (h.look && h.look.name) || 'Pferd';
  NPC.say(h.head, `${name}: ${text}`, 5, '#ff5fa2'); Game.hearts(h); UI.sfx('nicker'); h.headTarget = 0;
  try {
    const ss = window.speechSynthesis; if (!ss) return; ss.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[^\p{L}\p{N}\s.,!?'’-]/gu, '').trim()); u.lang = 'de-DE'; u.pitch = 1.35; u.rate = 0.95; u.volume = 1;
    const vs = ss.getVoices().filter(v => /^de/i.test(v.lang)); const pref = vs.find(v => /anna|petra|helena|marlene|vicki|female|weib/i.test(v.name)) || vs[0]; if (pref) u.voice = pref;
    setTimeout(() => ss.speak(u), 350);
  } catch (e) { }
};
try { window.speechSynthesis && speechSynthesis.getVoices(); } catch (e) { }
// ---------- Stimmen: Reitlehrerin (junge Frauenstimme) / Reitlehrer (Männerstimme) ----------
const VOICE_F = /anna|petra|helena|marlene|vicki|katja|sandy|shelley|flo\b|grandma|female|weiblich|hedda|elke|amala|seraphina|katja/i;
const VOICE_M = /markus|yannick|martin|viktor|hans|stefan|conrad|eddy|reed|rocko|grandpa|\bmale|männlich|klaus|ralf|daniel|killian|florian/i;
Game.speak = function (text, who = 'f') {
  try {
    const ss = window.speechSynthesis; if (!ss) return;
    const clean = String(text).replace(/<[^>]*>/g, '').replace(/[^\p{L}\p{N}\s.,!?'’–-]/gu, '').trim(); if (!clean) return;
    const u = new SpeechSynthesisUtterance(clean); u.lang = 'de-DE'; u.volume = 1;
    const vs = ss.getVoices().filter(v => /^de/i.test(v.lang));
    const fem = vs.filter(v => VOICE_F.test(v.name)), male = vs.filter(v => VOICE_M.test(v.name) && !VOICE_F.test(v.name));
    const best = list => list.find(v => /premium|enhanced|erweitert|siri/i.test(v.name)) || list[0];
    if (who === 'm') { const v = best(male); u.voice = v || best(vs) || null; u.pitch = v ? 0.95 : 0.62; u.rate = 1.0; }
    else { const v = best(fem); u.voice = v || best(vs) || null; u.pitch = 1.22; u.rate = 1.04; }
    if (ss.speaking || ss.pending) { ss.cancel(); setTimeout(() => ss.speak(u), 120); } else ss.speak(u);
  } catch (e) { }
};
// iPad: Sprache muss einmal durch Antippen freigeschaltet werden
(function () {
  const un = () => { try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) { } window.removeEventListener('pointerdown', un, true); };
  window.addEventListener('pointerdown', un, true);
  try { speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); } catch (e) { }
})();

// ---------- Pferde pupsen hin und wieder 💨😂 ----------
Game.fartT = 40 + Math.random() * 40;
Game.fartSound = function (big) {
  try {
    if (!UI.ac) UI.ac = new (window.AudioContext || window.webkitAudioContext)();
    const ac = UI.ac, t = ac.currentTime, dur = big ? rand(1.4, 2.1) : rand(0.8, 1.3);
    const out = ac.createGain(); out.gain.value = 0.9; out.connect(ac.destination);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 6; lp.connect(out);
    // Tiefer, flatternder Ton
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.connect(g); g.connect(lp);
    let f = rand(95, 125); o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.04);
    for (let x = 0.04; x < dur; x += 0.035) { f = Math.max(38, f * rand(0.93, 1.05)); o.frequency.linearRampToValueAtTime(f, t + x); g.gain.linearRampToValueAtTime(rand(0.18, 0.55) * (1 - x / dur * 0.6), t + x); }
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08); o.start(t); o.stop(t + dur + 0.1);
    // Rauschen dazu (das „Pfffff“)
    const len = Math.floor(ac.sampleRate * (dur + 0.2)), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(); n.buffer = buf; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 300; bp.Q.value = 0.8;
    const ng = ac.createGain(); ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(0.35, t + 0.05); ng.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.15);
    n.connect(bp); bp.connect(ng); ng.connect(out); n.start(t); n.stop(t + dur + 0.2);
  } catch (e) { }
};
Game.horseVisible = function (h) { let o = h.group; while (o) { if (!o.visible) return false; if (o === Game.scene) return true; o = o.parent; } return false; };
Game.fart = function (h, forceBig) {
  const big = forceBig || Math.random() < 0.5, name = (h.look && h.look.name) || 'Das Pferd';
  Game.fartSound(big); if (h.tail) h.tail.rotation.x = -0.9;
  const tp = (h.tail || h.group).getWorldPosition(new THREE.Vector3());
  for (let i = 0; i < (big ? 8 : 5); i++) setTimeout(() => Game.addFx(Adv.emo('💨'), tp.clone().add(new THREE.Vector3(rand(-0.4, 0.4), rand(-0.3, 0.2), rand(-0.4, 0.4))), rand(0.5, 0.9)), i * 110);
  NPC.say(h.head, `${name}: ${big ? 'PFFFRRRRRRT! 💨💨' : 'Pfrrrt! 💨'}`, 3, '#8b5a2b');
  setTimeout(() => UI.toast(pick([`😂 Iiih, ${name} hat gepupst!`, `💨 Hihi! ${name} hatte wohl zu viele Äpfel!`, `😆 Uff! ${name} lässt einen fahren!`, `🙈 ${name}, also wirklich!`, `💨😂 Was für ein Pups, ${name}!`]), 3200), 600);
};
Game.updateFarts = function () { };
Game._updateFartsOld = function (dt) {
  if (G.mode !== 'play' || !Horse.all || !Game.player) return;
  Game.fartT -= dt; if (Game.fartT > 0) return;
  Game.fartT = rand(55, 130);
  const fp = Game.player.mode === 'ride' && Game.horse ? Game.horse.group.getWorldPosition(new THREE.Vector3()) : Game.player.pos, w = new THREE.Vector3();
  const near = Horse.all.filter(h => Game.horseVisible(h) && h.group.getWorldPosition(w).distanceTo(fp) < 35);
  if (!near.length) { Game.fartT = rand(10, 20); return; }
  const h = (Game.horse && near.includes(Game.horse) && Math.random() < 0.4) ? Game.horse : pick(near);
  Game.fart(h);
};
Game.hearts = function () { };
Game._heartsOld = function (h) { const p = h.head.getWorldPosition(new THREE.Vector3()); for (let i = 0; i < 5; i++) setTimeout(() => Game.addFx(TEX.heart, p.clone().add(new THREE.Vector3(rand(-0.4, 0.4), 0.3, rand(-0.4, 0.4))), 0.45), i * 150); };
Game.addFx = function (tex, p, s) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.position.copy(p); sp.scale.set(s, s, 1); Game.scene.add(sp); Game.fx.push({ sp, t: 1.4 }); };
Game.updateFx = function (dt) { Game.fx = Game.fx.filter(f => { f.t -= dt; f.sp.position.y += dt * 0.7; f.sp.material.opacity = Math.min(1, f.t); if (f.t <= 0) { Game.scene.remove(f.sp); f.sp.material.dispose(); return false; } return true; }); };
Game.refreshCarry = function () {
  const c = Game.player && Game.player.person.carry; if (!c) return; while (c.children.length) c.remove(c.children[0]);
  if (Game.has('schubkarre')) { const w = makeWheelbarrow(); w.position.set(0, 0, 0.75); w.rotation.y = Math.PI; w.loadMist.visible = Game.p.karre === 'mist'; w.loadStroh.visible = Game.p.karre === 'stroh'; c.add(w); if (Game.has('mistgabel')) { const f = makePitchfork(); f.position.set(0.2, 0.5, 0.9); f.rotation.x = -1.1; c.add(f); } }
  else if (Game.has('mistgabel')) { const f = makePitchfork(); f.position.set(-0.3, 0, 0.1); f.rotation.x = 0.2; c.add(f); }
  if (Game._handBucket && Game._handBucket.parent) Game._handBucket.parent.remove(Game._handBucket); Game._handBucket = null;
  if (Game.has('eimer')) { const b = makeBucket(Game.p.tack.kit);
    if (Game.has('schubkarre')) { b.position.set(-0.28, 0.35, 0.1); c.add(b); }
    else { b.scale.setScalar(0.82); b.position.set(0.012, -0.262, -0.02); Game.player.person.arms[0].hand.add(b); Game._handBucket = b; } } // Eimer am Henkel in der linken Hand
  if (Game.has('sattel')) { const s = mesh(new THREE.SphereGeometry(0.22, 10, 6, 0, 6.3, 0, 1.6), stdMat(Game.p.tack.saddle), c, 0.3, 0.95, 0.05); s.scale.set(0.8, 0.5, 1); }
  if (Game.has('putzkasten')) mesh(new THREE.BoxGeometry(0.35, 0.2, 0.22), stdMat(Game.p.tack.kit), c, -0.3, 0.55, 0.12);
  Game.renderInv();
};
Game.renderInv = function () {
  const inv = Game.p.inv; const ids = Object.keys(inv).filter(k => inv[k] > 0 && ITEMS[k]);
  $('inv').innerHTML = ids.map(k => `<div class="ii" title="${ITEMS[k].n}">${ITEMS[k].i}<span>${ITEMS[k].n}${inv[k] > 1 ? ' ×' + inv[k] : ''}${k === 'schubkarre' ? (Game.p.karre === 'mist' ? ' (Mist)' : Game.p.karre === 'stroh' ? ' (Stroh)' : ' (leer)') : ''}</span></div>`).join('');
};
Game.drink = function (d) {
  const cup = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.12, 10), stdMat(pick(['#ff5fa2', '#ffffff', '#ffd23f'])), cup); cup.position.y = -0.06;
  Game.player.person.setHand(cup); Game.drinkT = 7; UI.toast(`${d.icon} Mmmh, ${d.name}! Lecker!`); Game.p.stars += 0;
};
Game.watchFrom = function (where) { const w = where === 2 ? World.P.window2 : World.P.window1; Game.player.mode = 'watch'; Game.watchCam = w; };
Game.sit = function (b) { const p = Game.player; p.mode = 'sit'; p.pos.set(b.pos.x, 0.0, b.pos.z); p.person.group.rotation.y = b.rot; p.person.anim = 'sit'; p.pos.y = 0.05; Game.watchCam = { cam: b.pos.clone().add(new THREE.Vector3(-Math.sin(b.rot) * 3, 3, -Math.cos(b.rot) * 3)), look: b.look }; };
Game.standUp = function () { const p = Game.player; p.mode = 'walk'; p.pos.y = 0; p.person.group.rotation.x = 0; p.person.anim = 'idle'; Game.watchCam = null; UI._actSig = ''; };
Game.feed = function (h, isOwn) {
  Game.take('eimer'); h.headTarget = 1; Game.feedT = 6; Game.feedHorse = h; Game.hearts(h); UI.sfx('neigh');
  if (isOwn) { const f = Game.f; if (Game.p.phase === 'morgen') f.morningFed = true; if (Game.p.phase === 'abend') f.eveningFed = true; Game.stars(1, `${h.look.name} frisst glücklich sein Futter 😋`); }
  else UI.toast(`${h.look.name} freut sich über das Futter!`); Game.applyPhase(); Game.save();
};

// ---------- Knöpfe rechts (alles was man tun kann) ----------
Game.need = function (ids, msg) { const miss = ids.filter(i => !Game.has(i)); if (miss.length) { UI.toast(`Dafür brauchst du: ${miss.map(i => ITEMS[i].i + ' ' + ITEMS[i].n).join(', ')}${msg ? ' – ' + msg : ''}`, 4000); return false; } return true; };
Game.actions = function () {
  if (Adv.away()) return Adv.actions();
  const A = []; const P = World.P, pl = Game.player, pp = pl.pos, f = Game.f, hs = Game.hs, g = hs.gear, h = Game.horse, ph = Game.p.phase;
  const near = (v, r) => dist2(pp.x, pp.z, v.x, v.z) < r; const add = (icon, label, fn, cls) => A.push({ icon, label, fn, cls });
  const gateBtn = (q) => { const G = World.gates.find(G2 => G2.manual && Math.abs(q.x - G2.center.x) < 3.4 && Math.abs(q.z - G2.center.z) < 3.4); if (G) add('🚧', G.open ? 'Gatter zumachen' : 'Gatter aufmachen', () => { World.setGate(G, !G.open); G.autoClose = false; UI.sfx('click'); UI._actSig = ''; }, G.open ? '' : 'pink'); };
  if (pl.mode === 'ride') {
    gateBtn(h.pos);
    if (Game.rideAct && Game.soloReady && !DATA.activities.find(a => a.id === Game.rideAct).group) add('✔', 'Fertig mit ' + DATA.activities.find(a => a.id === Game.rideAct).name, () => Game.finishSolo(), 'pink');
    if (!Game.lesson) add('⬇️', 'Absteigen', () => Game.dismount());
    if (!Game.lesson && !Game.rideAct && Game.pending().length) add('🎯', 'Was reiten?', () => Tasks.chooseRide((act, dur) => { Game.rideAct = act; Game.rideDur = dur; Game.soloT = 0; Game.soloReady = false; }));
    Adv.mainActions(add);
    return A;
  }
  if (pl.mode === 'sit' || pl.mode === 'watch') { add('🧍', 'Aufstehen', () => Game.standUp(), 'pink'); return A; }
  gateBtn(pp);
  Game.doorBtn(add, pp);
  if (Game.teach) Game.teachActions(add);
  // Ponys im Ponystall: Halfter hängt neben der Box
  if (!Game.leadingExtra && hs.where !== 'led' && hs.where !== 'ridden') NPC.boxHorses.forEach(bh => { if (bh.box.stable === 'ponystall' && bh.state === 'box' && near(bh.box.door, 2.8)) { add('🦄', `${bh.h.look.name} am Halfter rausholen`, () => Game.takePony(bh), 'pink'); add('💖', `${bh.h.look.name} streicheln`, () => Game.horseLove(bh.h, 'pet', true)); } });
  if (ph === 'abend' && Game.dayComplete()) add('🌙', 'Tag beenden & schlafen gehen', () => Game.endDay(), 'pink');
  if (near(P.office, 2.6)) add('📋', Game.f.signed ? 'Liste ansehen' : 'In die Liste eintragen', () => Tasks.office(), f.signed ? '' : 'pink');
  if (World.inZone('sattelkammer', pp.x, pp.z)) add('🧰', 'Sattelschrank öffnen', () => Tasks.tackRoom(), 'pink');
  if (World.inZone('futterkammer', pp.x, pp.z)) add('🥕', 'Futter vorbereiten', () => Tasks.feedRoom(), 'pink');
  if (P.eis && near(P.eis, 3)) add('🍦', 'Eis holen', () => Tasks.village('eis')); if (P.baecker && near(P.baecker, 3)) add('🥨', 'Zur Bäckerei', () => Tasks.village('baecker')); if (P.laden && near(P.laden, 3)) add('🛒', 'In den Dorfladen', () => Tasks.village('laden'));
  if (near(P.bar1, 2.6)) add('☕', 'Etwas trinken', () => Tasks.bar(1)); if (near(P.bar2, 2.6)) add('🧃', 'Etwas trinken', () => Tasks.bar(2));
  if (World.inZone('hofladen', pp.x, pp.z)) add('🍎', 'Hofladen', () => Tasks.shop(), 'pink');
  World.benches.forEach(b => { if (near(b.pos, 1.8) && hs.where !== 'led' && !Game.leadingExtra) add('🪑', 'Hinsetzen & zuschauen', () => Game.sit(b)); });
  // Misthaufen
  if (near(P.mist, 3)) { if (!Game.has('mistgabel')) add('🔱', 'Mistgabel & Schubkarre nehmen', () => { Game.give('mistgabel'); Game.give('schubkarre'); World.forks[0].visible = false; World.barrows[0].visible = false; UI.sfx('ok'); }); else if (Game.p.karre !== 'mist') add('↩', 'Mistgabel & Schubkarre zurückstellen', () => { Game.take('mistgabel'); Game.take('schubkarre'); Game.p.karre = 'leer'; World.forks[0].visible = true; World.barrows[0].visible = true; }); }
  if (near(P.mistDump, 3.5) && Game.has('schubkarre') && Game.p.karre === 'mist') add('💩', 'Schubkarre ausleeren', () => { Game.p.karre = 'leer'; f.emptied = true; Game.refreshCarry(); Game.stars(1, 'Mist ist auf dem Misthaufen!'); });
  if (near(P.straw, 3.2) && Game.has('schubkarre') && Game.p.karre === 'leer') add('🌾', 'Stroh & Heu aufladen', () => { Game.p.karre = 'stroh'; if (!Game.has('heu')) Game.give('heu'); Game.refreshCarry(); UI.sfx('ok'); UI.toast('Frisches Stroh und Heu sind aufgeladen!'); });
  // Anhänger mit neuem Pferd
  if (Game.trailer && Game.trailer.state === 'parked' && Game.trailer.ramp && near(Game.trailer.ramp, 4.5) && !Game.leadingExtra && Game.p.pendingArrival) {
    if (hs.where === 'led' || hs.where === 'ridden') add('🚚', 'Neues Pferd ausladen', () => UI.toast('Bring erst dein eigenes Pferd weg!'));
    else add('🚚', 'Neues Pferd ausladen', () => Game.unloadHorse(), 'pink');
  }
  if (Game.leadingExtra && Game.leadingExtra.pony) {
    const L = Game.leadingExtra, hh = L.horse, nm = hh.look.name;
    if (!L.groomed) add('🧽', `${nm} putzen`, () => Tasks.groom(hh, ['mud', 'dust', 'legmud', 'tangle', 'face', 'hoof'], `🦄 ${nm} putzen`, () => { L.groomed = true; Game.stars(2, `${nm} glänzt jetzt wie ein Regenbogen! ✨`); Game.horseLove(hh, 'done', true); }), 'pink');
    add('💖', `${nm} streicheln`, () => Game.horseLove(hh, 'pet', true));
    if (Game.has('leckerli')) add('🍎', `${nm} ein Leckerli geben`, () => { Game.take('leckerli'); Game.horseLove(hh, 'treat', true); hh.headTarget = 1; });
    if (near(L.box.door, 3)) add('🏠', `${nm} zurück in die Box bringen`, () => Game.returnPony(), L.groomed ? 'pink' : '');
  } else if (Game.leadingExtra) {
    const L = Game.leadingExtra; if (near(L.box.door, 3)) add('🏠', `${L.data.look.name} in die Box bringen`, () => {
      const hh = L.horse; Game.leadingExtra = null; Game.moveScript(hh, [L.box.door, L.box.inside], () => { hh.setGear({ halter: false }); }, L.box.dir > 0 ? 0 : Math.PI);
      Game.p.extra.push(L.data); Game.extras.push({ horse: hh, data: L.data, box: L.box, t: 0 }); World.setPlate(L.box, '✨ ' + L.data.look.name, true); Game.p.pendingArrival = false;
      if (Game.trailer) Game.trailer.state = 'leave'; Game.stars(3, `${L.data.look.name} wohnt jetzt auf dem ${GAME_TITLE}! 🎉`);
    }, 'pink');
    add('💖', 'Streicheln', () => { Game.horseLove(L.horse, 'pet', true); });
  }
  // Andere eigene Pflegepferde
  Game.extras.forEach(e => { if (near(e.box.door, 2.6)) { add('💖', `${e.data.look.name} streicheln`, () => { Game.horseLove(e.horse, 'pet', true); }); if (Game.has('leckerli')) add('🍎', `${e.data.look.name} ein Leckerli geben`, () => { Game.take('leckerli'); Game.horseLove(e.horse, 'treat', true); e.horse.headTarget = 1; Game.feedT = 3; Game.feedHorse = e.horse; Game.p.stars++; }); add('🧽', `${e.data.look.name} putzen`, () => Tasks.groom(e.horse, ['mud', 'dust', 'tangle', 'face'], e.data.look.name + ' putzen')); if (Game.has('eimer')) add('🪣', `${e.data.look.name} füttern`, () => Game.feed(e.horse, false)); } });
  // Eigenes Pferd
  const ob = World.ownBox; const inBox = hs.where === 'box';
  const nearHorse = inBox ? near(ob.door, 2.8) || World.inZone('pferdestall', pp.x, pp.z) && pp.z < -20 && pp.x > ob.x0 && pp.x < ob.x1 : dist2(pp.x, pp.z, h.pos.x, h.pos.z) < 3.4 * Math.max(1, h.S);
  if (nearHorse && hs.where !== 'ridden') Game.horseActions(add);
  // Box (Pferd ist draußen): ausmisten
  if (!inBox && near(ob.door, 3)) {
    if (!f.mucked && (ph === 'entspannung' || ph === 'tag')) add('🔱', 'Box ausmisten', () => { if (!Game.need(['mistgabel', 'schubkarre'], 'die findest du beim Misthaufen hinter dem Stall')) return; Game.muckOut(); }, 'pink');
    if (f.mucked && !f.bedded) add('🌾', 'Box frisch einstreuen', () => { if (Game.p.karre !== 'stroh') { UI.toast(Game.p.karre === 'mist' ? 'Erst die Schubkarre am Misthaufen ausleeren!' : 'Lade erst frisches Stroh auf (beim Strohlager hinter dem Stall)!'); return; } Game.bedBox(); }, 'pink');
    if (f.bedded && !f.hayIn) add('🌿', 'Heu in die Raufe legen', () => { if (!Game.need(['heu'])) return; Tasks.tapObjects('🌿 Heu reinlegen', 'Tippe auf die Heuraufe!', [{ obj: ob.hay, onTap: () => { ob.hay.visible = true; } }], ob.inside.clone().setY(1.4), () => { f.hayIn = true; Game.take('heu'); Game.stars(1, 'Die Box ist fertig – frisch und gemütlich! 🏠'); }); ob.hay.visible = false; }, 'pink');
  }
  // Anbinden / Box / Koppel beim Führen
  if (hs.where === 'led') {
    if (near(P.tieIn, 3.2) || near(P.tieInSpot, 2.5)) add('🪢', 'Hier anbinden (drinnen)', () => Game.tie('tiedIn'), 'pink');
    if (near(P.tieOut, 3.6) || near(P.tieOutSpot, 2.5)) add('🪢', 'Hier anbinden (draußen)', () => Game.tie('tiedOut'), 'pink');
    if (near(ob.door, 3)) add('🏠', 'In die Box bringen', () => Game.toBox(), 'pink');
    if (near(P.k1Gate, 4.5)) add('🌼', 'Auf die Koppel lassen', () => Game.toKoppel(), 'pink');
    if (World.inZone('park', pp.x, pp.z) || World.inZone('koppel2', pp.x, pp.z)) add('🌿', 'Grasen lassen', () => { Game.grazeT = 8; UI.toast(`${h.look.name} knabbert genüsslich am Gras 🌿`); Game.hearts(h); });
  }
  if (hs.where === 'koppel' && (near(P.k1Gate, 5) || dist2(pp.x, pp.z, h.pos.x, h.pos.z) < 4)) add('🪢', `${h.look.name} von der Koppel holen`, () => {
    if (!Game.need(['halfter', 'strick'], 'die liegen in der Sattelkammer')) return;
    Game.koppelW = null; h.pos.set(World.P.k1In.x, 0, World.P.k1In.z); h.heading = -Math.PI / 2; pp.set(World.P.k1In.x - 1.5, 0, World.P.k1In.z + 1.2);
    Tasks.steps(h, '🪢 Halfter anlegen', STEP.halterOn(h), () => { Game.take('halfter'); hs.where = 'led'; Game.startLead(h); Game.save(); });
  }, 'pink');
  Adv.mainActions(add);
  Game.freeActions(add, near);
  return A;
};
function afterRideCool(f) { return f.rode && f.afterCare && !f.cooler; }
Game.horseActions = function (add) {
  const f = Game.f, hs = Game.hs, g = hs.gear, h = Game.horse, ph = Game.p.phase, w = hs.where;
  const needFeed = (ph === 'morgen' && !f.morningFed) || (ph === 'abend' && !f.eveningFed);
  if (Game.has('eimer')) add('🪣', `${h.look.name} füttern`, () => Game.feed(h, true), needFeed ? 'pink' : '');
  if (Game.has('leckerli')) add('🍎', 'Leckerli geben', () => { Game.take('leckerli'); Game.horseLove(h, 'treat', true); h.headTarget = 1; Game.feedT = 3; Game.feedHorse = h; Game.p.stars++; });
  add('💖', 'Streicheln', () => { Game.horseLove(h, 'pet', true); });
  const wantOut = (ph === 'tag' && Game.pending().length) || (ph === 'entspannung' && !f.toKoppel) || (ph === 'morgen' && f.morningFed && f.signed);
  if (w === 'box') {
    if (g.blanket && g.cooler) add('🟫', 'Abschwitzdecke abnehmen', () => Tasks.steps(h, '🟫 Abschwitzdecke abnehmen', STEP.coolerOff(h), () => { }), 'pink');
    else if (g.blanket && ph !== 'abend') add('🧣', 'Decke abnehmen', () => Tasks.steps(h, '🧣 Decke abnehmen', STEP.blanketOff(h), () => { Game.give('decke'); UI.toast('Bring die Decke später zurück in die Sattelkammer.'); }), 'pink');
    else if (!g.halter && ph !== 'abend') {
      if (wantOut && !f.boxHoof && ph !== 'entspannung') add('🪝', 'Hufe auskratzen', () => { if (!Game.need(['putzkasten'], 'der ist in der Sattelkammer')) return; Tasks.groom(h, ['hoof'], 'Hufe auskratzen', () => { f.boxHoof = true; }); Game.camTask.pitch = 0.05; Game.camTask.tgtY = 0.35; }, 'pink');
      if (wantOut && (f.boxHoof || ph === 'entspannung')) add('🟣', 'Halfter anlegen', () => { if (ph === 'morgen' && !f.morningFed) { UI.toast('Erst füttern – es ist Fütterungszeit! 🥕'); return; } if (!Game.need(['halfter', 'strick'], 'die sind in der Sattelkammer')) return; Tasks.steps(h, '🟣 Halfter anlegen', STEP.halterOn(h), () => Game.take('halfter')); }, 'pink');
    }
    if (g.halter) add('🚪', 'Rausführen', () => { hs.where = 'lead-out'; Game.moveScript(h, [World.ownBox.door], () => { hs.where = 'led'; Game.startLead(h); }); }, 'pink');
    if (ph === 'abend') {
      if (!f.eveningGroomed) add('🧽', 'Richtig schön putzen', () => { if (!Game.need(['putzkasten'], 'der ist in der Sattelkammer')) return; Tasks.groom(h, ['mud', 'dust', 'legmud', 'tangle', 'face', 'hoof'], `${h.look.name} am Abend putzen`, () => { f.eveningGroomed = true; Game.applyPhase(); }); }, 'pink');
      if (!g.blanket && f.eveningGroomed) add('🧣', 'Decke für die Nacht auflegen', () => { if (!Game.need(['decke'], 'die hängt in der Sattelkammer')) return; Tasks.steps(h, '🧣 Decke auflegen', STEP.blanketOn(h), () => { Game.take('decke'); f.blanketOn = true; UI.toast(`${h.look.name} hat es jetzt schön warm 🌙`); }); }, 'pink');
    }
  }
  if (w === 'tiedIn' || w === 'tiedOut') {
    const afterRide = f.rode && !f.afterCare;
    add('🧰', afterRide ? 'Putzen nach dem Reiten' : 'Putzkasten öffnen', () => {
      if (!Game.need(['putzkasten'], 'der ist in der Sattelkammer')) return;
      if (g.saddle || g.bridle) { if (afterRide) { UI.toast('Erst absatteln und abtrensen, dann putzen!'); return; } if (g.saddle) { UI.toast('Der Sattel ist drauf – putzen geht vorher!'); return; } }
      if (afterRide) Tasks.groom(h, ['hoof', 'sweat', 'tangle'], 'Nach dem Reiten: Hufe, Schweiß & Mähne', () => { f.afterCare = true; f.sweaty = false; });
      else Tasks.groom(h, ['mud', 'dust', 'legmud', 'tangle', 'face'].concat(f.boxHoof ? [] : ['hoof']), `${h.look.name} putzen`, () => { f.groomedPre = true; f.boxHoof = true; });
    }, (!f.groomedPre || afterRide) && !g.saddle && !g.bridle ? 'pink' : '');
    if (!g.saddle && Game.pending().length) add('🏇', 'Satteln', () => { if (!f.groomedPre) { UI.toast('Erst putzen, dann satteln! 🧽'); return; } if (!Game.need(['sattel', 'satteldecke'], 'die sind in der Sattelkammer')) return; Tasks.steps(h, '🏇 Satteln', STEP.saddleOn(h), () => { Game.take('sattel'); Game.take('satteldecke'); hs.stirrupsSet = false; Game.stirrupModal(() => { hs.stirrupsSet = true; Game.save(); UI._actSig = ''; UI.toast(hs.gear.bridle ? '🪢 Die Steigbügel passen – jetzt kannst du aufsitzen! 🐴' : '🪢 Die Steigbügel passen! Jetzt noch auftrensen, dann kannst du aufsitzen. 🔗', 4000); }, 'Fertig eingestellt ✔', 'Später'); }); }, f.groomedPre ? 'pink' : '');
    if (!g.bridle && Game.pending().length) add('🔗', 'Auftrensen', () => { if (!f.groomedPre) { UI.toast('Erst putzen! 🧽'); return; } if (!Game.need(['trense'], 'die ist in der Sattelkammer')) return; Tasks.steps(h, '🔗 Auftrensen', STEP.bridleOn(h), () => { Game.take('trense'); Game.give('halfter'); }); }, f.groomedPre ? 'pink' : '');
    if (g.saddle && g.bridle) add('🐴', 'Aufsitzen', () => Tasks.chooseRide((act, dur) => Game.mount(act, dur)), 'pink');
    if (g.saddle && !Game.pending().length) add('🏇', 'Absatteln', () => Tasks.steps(h, '🏇 Absatteln', STEP.saddleOff(h), () => { Game.give('sattel'); Game.give('satteldecke'); hs.stirrupsSet = false; }), 'pink');
    else if (g.saddle) add('🏇', 'Absatteln', () => Tasks.steps(h, '🏇 Absatteln', STEP.saddleOff(h), () => { Game.give('sattel'); Game.give('satteldecke'); hs.stirrupsSet = false; }));
    if (f.rode && !g.saddle && !g.bridle && !g.blanket) add('🟫', 'Abschwitzdecke auflegen', () => Tasks.steps(h, '🟫 Abschwitzdecke auflegen', STEP.coolerOn(h), () => { f.cooler = true; UI.toast(`So kühlt ${h.look.name} langsam ab und erkältet sich nicht.`); }), afterRideCool(f) ? 'pink' : '');
    if (g.blanket && g.cooler) add('🟫', 'Abschwitzdecke abnehmen', () => Tasks.steps(h, '🟫 Abschwitzdecke abnehmen', STEP.coolerOff(h), () => { }));
    if (g.bridle && !g.saddle) add('🔗', 'Abtrensen', () => Tasks.steps(h, '🔗 Abtrensen', STEP.bridleOff(h), () => { Game.give('trense'); Game.take('halfter'); }), 'pink');
    if (!g.halter && !g.bridle) add('🟣', 'Halfter anlegen', () => { if (!Game.need(['halfter'])) return; Tasks.steps(h, '🟣 Halfter anlegen', STEP.halterOn(h), () => Game.take('halfter')); }, 'pink');
    if (g.halter || g.bridle) add('🪢', 'Losbinden & führen', () => { hs.where = 'led'; Game.startLead(h); UI.sfx('click'); }, !Game.pending().length && !g.saddle && !g.bridle && (!f.rode || f.afterCare) ? 'pink' : '');
  }
};
Game.tie = function (where) {
  const h = Game.horse, hs = Game.hs; hs.where = 'tying'; const p = where === 'tiedIn' ? World.P.tieIn : World.P.tieOut;
  Game.moveScript(h, [p], () => { hs.where = where; Game.save(); }, where === 'tiedIn' ? World.P.tieInH : World.P.tieOutH); UI.sfx('click');
};
Game.toBox = function () {
  const h = Game.horse, hs = Game.hs, g = hs.gear;
  if (g.saddle || g.bridle) { UI.toast('Erst absatteln und abtrensen! Binde dein Pferd dafür an.'); return; }
  if (Game.f.rode && !Game.f.afterCare) { UI.toast('Nach dem Reiten erst versorgen: anbinden und putzen (Hufe, Schweißmesser, Mähne)!'); return; }
  hs.where = 'lead-in'; Game.moveScript(h, [World.ownBox.door, World.ownBox.inside], () => { hs.where = 'box'; h.setGear({ halter: false }); hs.gear.halter = false; Game.give('halfter'); if (Game.p.phase === 'entspannung' && Game.f.toKoppel) Game.f.horseBack = true; Game.save(); Game.checkPhase(); }, 0);
};
Game.toKoppel = function () {
  const h = Game.horse, hs = Game.hs, g = hs.gear;
  if (g.saddle || g.bridle) { UI.toast('Mit Sattel geht es nicht auf die Koppel!'); return; }
  if (Game.f.rode && !Game.f.afterCare) { UI.toast('Erst nach dem Reiten versorgen!'); return; }
  hs.where = 'lead-in'; Game.moveScript(h, [World.P.k1Gate, World.P.k1In, V(92, -14)], () => { hs.where = 'koppel'; hs.gear.halter = false; h.setGear({ halter: false }); Game.give('halfter'); Game.koppelW = { h, zone: 'koppel1', target: null, wait: 1 }; Game.f.toKoppel = true; Game.stars(1, `${h.look.name} tobt glücklich über die Koppel! 🌼`); Game.checkPhase(); });
};
Game.muckOut = function () {
  const ob = World.ownBox; ob.manure.visible = true; const objs = ob.manure.children.map(m => { m.visible = true; return { obj: m, onTap: () => { m.visible = false; } }; });
  const wet = []; for (let i = 0; i < 3; i++) { const w = mesh(new THREE.CircleGeometry(0.4, 14), stdMat('#5d4a2a', { roughness: 1 }), Game.scene, rand(ob.x0 + 0.8, ob.x1 - 0.8), 0.08, rand(-25.4, -21), false); w.rotation.x = -Math.PI / 2; wet.push(w); objs.push({ obj: w, onTap: () => { Game.scene.remove(w); } }); }
  Tasks.tapObjects('🔱 Box ausmisten', 'Tippe auf jeden Pferdeapfel und jede nasse Stelle!', objs, ob.inside.clone().setY(0.3), () => {
    Game.f.mucked = true; Game.p.karre = 'mist'; ob.straw.visible = false; Game.refreshCarry(); Game.stars(1, 'Die Box ist ausgemistet! Jetzt die Schubkarre zum Misthaufen bringen.');
  });
};
Game.bedBox = function () {
  const ob = World.ownBox; const objs = [];
  for (let i = 0; i < 6; i++) { const m = mesh(new THREE.CircleGeometry(0.45, 14), new THREE.MeshBasicMaterial({ color: '#ffe07a', transparent: true, opacity: 0.6 }), Game.scene, lerp(ob.x0 + 0.9, ob.x1 - 0.9, (i % 3) / 2), 0.08, -21.2 - Math.floor(i / 3) * 3.2, false); m.rotation.x = -Math.PI / 2; objs.push({ obj: m, onTap: () => { m.material = stdMat('#ffffff', { map: TEX.straw }); m.scale.setScalar(2.2); } }); }
  Tasks.tapObjects('🌾 Frisch einstreuen', 'Tippe auf die gelben Stellen und verteil das Stroh!', objs, ob.inside.clone().setY(0.3), () => {
    objs.forEach(o => Game.scene.remove(o.obj)); ob.straw.visible = true; Game.f.bedded = true; Game.p.karre = 'leer'; Game.refreshCarry(); Game.stars(1, 'Schönes frisches Stroh! 🌾');
  });
};

// ---------- Ziel & Aufgabenliste ----------
Game.goal = function () {
  { const ag = Adv.goal(); if (ag) return ag; }
  const P = World.P, f = Game.f, hs = Game.hs, g = hs.gear, ph = Game.p.phase, h = Game.horse, ob = World.ownBox, has = Game.has;
  const hp = hs.where === 'box' ? ob.door : h.pos;
  if (Game.freeGoal && !Game.rideAct && !Game.leadingExtra) { const fp = Game.player.mode === 'ride' ? h.pos : Game.player.pos; if (dist2(fp.x, fp.z, Game.freeGoal.p.x, Game.freeGoal.p.z) < 5) { UI.toast(`${Game.freeGoal.t.split(' ')[0]} Du bist da! Schau rechts bei den Knöpfen.`); Game.freeGoal = null; } else if (Game.freeGoal.id === 'gebirge' && fp.z > -126) return { p: V(-6, -128), t: Game.freeGoal.t + ' (durch den Wald zum Schild ⛰️)' }; else return Game.freeGoal; }
  if (Game.player.mode === 'ride') { if (Game.rideAct) return Game.lesson && Game.lesson.L === NPC.ride ? { p: Game.lesson.L.riders[0].h.pos, t: `Folge ${Game.lesson.L.name}!` } : { p: Game.actPlacePos(Game.rideAct), t: `Reite zum Ziel: ${DATA.activities.find(a => a.id === Game.rideAct).where}` }; return { p: P.tieOut, t: Game.pending().length ? 'Tippe rechts auf „Was reiten?“ oder reite zurück' : 'Reite zurück zum Anbindeplatz und steig ab' }; }
  if (Game.leadingExtra && Game.leadingExtra.pony) return Game.leadingExtra.groomed ? { p: Game.leadingExtra.box.door, t: `Bring ${Game.leadingExtra.horse.look.name} zurück in die Box 🦄` } : { p: Game.leadingExtra.horse.pos, t: `Putz ${Game.leadingExtra.horse.look.name} schön sauber 🧽` };
  if (Game.leadingExtra) return { p: Game.leadingExtra.box.door, t: `Bring ${Game.leadingExtra.data.look.name} in die Box mit dem ✨` };
  if (Game.teach) return { p: Game.teachSpot(Game.teach.a), t: `Du leitest die Stunde! Gib die Kommandos rechts 👩‍🏫` };
  if (Game.p.phase === 'tag' && !Game.pending().length && Game.pendingTeach().length && Game.hs.where !== 'ridden' && Game.hs.where !== 'led') { const a = DATA.activities.find(x => x.id === Game.pendingTeach()[0]); return { p: ob.door, t: `${a.icon} Bring erst ${h.look.name} weg – dann warten die Reitschüler im Stall auf dich 👩‍🏫` }; }
  if (Game.trailer && Game.trailer.state === 'parked' && Game.p.pendingArrival && Game.trailer.ramp && (ph === 'morgen' || ph === 'tag') && hs.where !== 'led') return { p: Game.trailer.ramp, t: '🚚 Ein neues Pferd ist da! Geh zum Anhänger' };
  const getTack = (ids, t) => ids.some(i => !has(i) && !Game.itemOnHorse(i)) ? { p: V(-13, -14), t } : null;
  if (ph === 'morgen') {
    if (!f.signed) return { p: P.office, t: 'Geh ins Büro und trag dich in die Liste ein 📋' };
    if (!f.morningFed) return has('eimer') ? { p: hp, t: `Bring das Futter zu ${h.look.name}` } : { p: V(13, -14), t: 'Fütterungszeit! Mach das Futter in der Futterkammer 🥕' };
  }
  if (ph === 'tag' || ph === 'morgen') {
    if (Game.pending().length) {
      if (hs.where === 'box') { if (g.blanket) return { p: ob.door, t: 'Nimm die Nachtdecke ab 🧣' }; const gt = getTack(['halfter', 'strick', 'putzkasten'], 'Hol Halfter, Strick & Putzkasten aus der Sattelkammer 🧰'); if (gt && !g.halter) return gt; if (!f.boxHoof) return { p: ob.door, t: 'Kratz in der Box die Hufe aus 🪝' }; if (!g.halter) return { p: ob.door, t: 'Leg das Halfter an 🟣' }; return { p: ob.door, t: 'Führ dein Pferd raus 🚪' }; }
      if (hs.where === 'koppel') return { p: P.k1Gate, t: 'Hol dein Pferd von der Koppel' };
      if (hs.where === 'led') return { p: P.tieOut, t: 'Binde dein Pferd an (draußen oder drinnen in der Stallgasse)' };
      if (hs.where.startsWith('tied')) { if (!f.groomedPre) return { p: h.pos, t: 'Öffne den Putzkasten und putz dein Pferd 🧽' }; const gt = getTack(['sattel', 'satteldecke', 'trense'], 'Hol Sattel, Satteldecke & Trense aus der Sattelkammer 🏇'); if (gt) return gt; if (!g.saddle) return { p: h.pos, t: 'Sattel dein Pferd 🏇' }; if (!g.bridle) return { p: h.pos, t: 'Trens dein Pferd auf 🔗' }; return { p: h.pos, t: "Aufsitzen und los geht's! 🐴" }; }
    } else if (f.signed) {
      if (hs.where === 'led') return (g.saddle || g.bridle || (f.rode && !f.afterCare)) ? { p: P.tieOut, t: 'Binde dein Pferd an zum Versorgen' } : { p: ob.door, t: 'Bring dein Pferd in die Box oder auf die Koppel 🌼' };
      if (hs.where.startsWith('tied')) { if (g.saddle) return { p: h.pos, t: 'Absatteln 🏇' }; if (g.bridle) return { p: h.pos, t: 'Abtrensen 🔗' }; if (f.rode && !f.afterCare) return { p: h.pos, t: 'Putzen: Hufe, Schweißmesser & Mähne glatt' }; return { p: h.pos, t: 'Losbinden – dann in die Box oder auf die Koppel' }; }
    }
  }
  if (ph === 'entspannung') {
    if (!f.toKoppel) { if (hs.where === 'box') return g.halter ? { p: ob.door, t: 'Führ dein Pferd raus' } : (has('halfter') ? { p: ob.door, t: 'Halfter anlegen – ab auf die Koppel! 🌼' } : { p: V(-13, -14), t: 'Hol das Halfter aus der Sattelkammer' }); if (hs.where === 'led') return { p: P.k1Gate, t: 'Bring dein Pferd auf Koppel 1 🌼' }; }
    if (!f.mucked) return has('mistgabel') ? { p: ob.door, t: 'Mist die Box aus 🔱' } : { p: P.mist, t: 'Hol Mistgabel & Schubkarre hinter dem Stall' };
    if (Game.p.karre === 'mist') return { p: P.mistDump, t: 'Schubkarre am Misthaufen ausleeren' };
    if (!f.bedded) return Game.p.karre === 'stroh' ? { p: ob.door, t: 'Streu die Box frisch ein 🌾' } : { p: P.straw, t: 'Lade Stroh & Heu auf' };
    if (!f.hayIn) return { p: ob.door, t: 'Leg Heu in die Raufe 🌿' };
    if (hs.where === 'koppel') return { p: P.k1Gate, t: 'Hol dein Pferd von der Koppel' };
    if (hs.where === 'led') return { p: ob.door, t: 'Bring dein Pferd in die Box 🏠' };
  }
  if (ph === 'abend') {
    if (hs.where === 'led') return { p: ob.door, t: 'Bring dein Pferd in die Box' };
    if (!f.eveningGroomed) return has('putzkasten') ? { p: ob.door, t: 'Putz dein Pferd richtig schön 🧽' } : { p: V(-13, -14), t: 'Hol den Putzkasten aus der Sattelkammer' };
    if (!f.eveningFed) return has('eimer') ? { p: ob.door, t: 'Füttere dein Pferd 🪣' } : { p: V(13, -14), t: 'Fütterungszeit! Futter vorbereiten 🥕' };
    if (!g.blanket) return has('decke') ? { p: ob.door, t: 'Leg die Decke für die Nacht auf 🧣' } : { p: V(-13, -14), t: 'Hol die Pferdedecke aus der Sattelkammer' };
    return { p: null, t: '🌙 Alles erledigt! Tippe auf „Tag beenden“' };
  }
  return { p: null, t: 'Freizeit! Schau dich auf dem Hof um 🌈' };
};
Game.taskList = function () {
  const f = Game.f, d = Game.p.d, ph = Game.p.phase, g = Game.hs.gear;
  if (ph === 'morgen') return [['📋 In die Liste eintragen', f.signed], ['🥕 Morgens füttern', f.morningFed]];
  if (ph === 'tag') return d.signed.map(a => { const x = DATA.activities.find(y => y.id === a); return [x.icon + ' ' + x.name, d.done[a]]; }).concat(f.rode ? [['🧽 Nach dem Reiten versorgen', f.afterCare]] : [], [['🏠 Pferd in Box oder auf Koppel', !g.saddle && (Game.hs.where === 'box' || Game.hs.where === 'koppel')]]);
  if (ph === 'entspannung') return [['🌼 Pferd auf die Koppel', f.toKoppel], ['🔱 Box ausmisten', f.mucked], ['💩 Schubkarre ausleeren', f.emptied], ['🌾 Frisch einstreuen', f.bedded], ['🌿 Heu reinlegen', f.hayIn], ['🏠 Pferd zurück in die Box', f.horseBack || (f.hayIn && Game.hs.where === 'box')]];
  if (ph === 'abend') return [['🧽 Richtig putzen', f.eveningGroomed], ['🥕 Abends füttern', f.eveningFed], ['🧣 Decke drauf', g.blanket], ['🌙 Tag beenden', false]];
  return [];
};
Game.updateHUD = function () {
  const p = Game.p, W = Game.weather; const hh = Math.floor(p.clock), mm = Math.floor((p.clock - hh) * 60);
  $('tTime').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`; $('tDay').textContent = `Tag ${p.day}`; $('tPhase').textContent = PHASES[p.phase].name;
  { const ww = WEATHERS.find(w => w.id === W.type) || WEATHERS[0]; $('tWeather').textContent = `${ww.icon} ${ww.name}`; } $('tStars').textContent = `⭐ ${p.stars}`;
  const gl = Game.goal(); Game.curGoal = gl;
  $('tasks').innerHTML = Adv.away() ? Adv.hud(gl) : `<div class="goal">👉 ${gl.t}</div><div class="tl">${Game.taskList().map(([t, ok]) => `<div class="${ok ? 'ok' : ''}">${ok ? '✅' : '⬜'} ${t}</div>`).join('')}</div><div class="free">Freizeit: ☕ Reiterstübchen · 🪑 Zuschauen · 🍎 Hofladen · ⛲ Park</div>`;
  $('ridebar').style.display = Game.player.mode === 'ride' && G.mode === 'play' ? 'flex' : 'none';
  $('bJump').style.display = World.jumpGroup.visible || Adv.away() ? '' : 'none';
};

// ---------- Karte ----------
const MAP = { x1: -458, x2: 114, z1: -340, z2: 94 };
Game.drawMapBase = function () {
  const S = 2.2, w = Math.round((MAP.x2 - MAP.x1) * S), h = Math.round((MAP.z2 - MAP.z1) * S); const c = mkCanvas(w, h), x = c.getContext('2d'); Game.mapS = S;
  const R = (x1, z1, x2, z2, col) => { x.fillStyle = col; x.fillRect((x1 - MAP.x1) * S, (z1 - MAP.z1) * S, (x2 - x1) * S, (z2 - z1) * S); };
  R(MAP.x1, MAP.z1, MAP.x2, MAP.z2, '#8fd46f'); R(MAP.x1, MAP.z1, MAP.x2, -44, '#3f9a4c');
  World.avoid.forEach(r => R(r.x1, r.z1, r.x2, r.z2, '#eadfc8'));
  const fcol = ['#f0d070', '#ffe94a', '#7fbf4a', '#5d9e3a', '#b892ff'];
  [['#f0d070', -42, -21], ['#ffe94a', -21, 0], ['#7fbf4a', 0, 21], ['#5d9e3a', 21, 42], ['#b892ff', 42, 64]].forEach(([c2, a, b]) => R(-112, a, -74, b, c2));
  (World.fieldRects || []).forEach(f => R(f[0], f[1], f[2], f[3], fcol[f[4]]));
  R(MAP.x1, MAP.z1, -265, -50, '#3f9a4c'); R(-265, MAP.z1, -112, -50, '#3f9a4c');
  x.strokeStyle = '#c49c70'; x.lineWidth = 4 * S / 2; x.beginPath(); World.trailPts.forEach((p, i) => i ? x.lineTo((p[0] - MAP.x1) * S, (p[1] - MAP.z1) * S) : x.moveTo((p[0] - MAP.x1) * S, (p[1] - MAP.z1) * S)); x.stroke();
  x.save(); x.strokeStyle = '#d9cbb0'; x.lineWidth = 5 * S / 2; x.beginPath(); World.roadPts.forEach((p, i) => i ? x.lineTo((p[0] - MAP.x1) * S, (p[1] - MAP.z1) * S) : x.moveTo((p[0] - MAP.x1) * S, (p[1] - MAP.z1) * S)); x.stroke(); x.restore();
  x.beginPath(); World.connPts.forEach((p, i) => i ? x.lineTo((p[0] - MAP.x1) * S, (p[1] - MAP.z1) * S) : x.moveTo((p[0] - MAP.x1) * S, (p[1] - MAP.z1) * S)); x.stroke();
  R(80, -30, 110, 0, '#a8e08a'); R(80, 16, 110, 46, '#a8e08a'); R(24, 18, 64, 42, '#f0d29a'); R(24, 54, 64, 82, '#f0d29a'); R(22, -22, 62, 0, '#7fd47f'); R(26, -21, 61, -1, '#f0d29a');
  R(-18, -26, 18, -12, '#e05a5f'); R(-46, -26, -24, -12, '#5fb0e8'); R(-44, 2, -28, 12, '#ff9fcb'); R(-18, 1, -10, 7, '#ffd23f'); R(15, -4, 21.7, 2, '#ffad5c'); R(15, 20, 22, 27, '#ffc1da'); R(-54, 34, -46, 42, '#7fe0c4');
  (World.mapHouses || []).forEach(h => R(h[0], h[1], h[2], h[3], '#e07a5f')); R(-352, -36, -336, -20, '#fff4e0'); R(-364, 34, -330, 46, '#3cb84a'); R(-326, 34, -294, 58, '#f0d29a'); R(-372, 52, -332, 84, '#a8e08a'); R(-322, 14, -298, 32, '#d8d2c8');
  if (World.P.meadow) { const M = World.P.meadow, W2 = World.pond2; x.fillStyle = '#b8f59a'; x.beginPath(); x.arc((M.x - MAP.x1) * S, (M.z - 2 - MAP.z1) * S, 32 * S, 0, 7); x.fill(); x.fillStyle = '#9a96a8'; x.fillRect((-214 - MAP.x1) * S, (-126 - MAP.z1) * S, 50 * S, 5 * S);
    x.save(); x.strokeStyle = '#c49c70'; x.lineWidth = 3.4 * S / 2; x.beginPath(); World.meadowPath.forEach((p, i) => i ? x.lineTo((p[0] - MAP.x1) * S, (p[1] - MAP.z1) * S) : x.moveTo((p[0] - MAP.x1) * S, (p[1] - MAP.z1) * S)); x.stroke(); x.restore();
    x.fillStyle = '#6fc3ff'; x.beginPath(); x.arc((W2.x - MAP.x1) * S, (W2.z - MAP.z1) * S, W2.r * S, 0, 7); x.fill(); }
  // Gebirge: graue Berge, grünes Tal mit Weg, Alm mit Bergsee
  R(MAP.x1, MAP.z1, MAP.x2, -126, '#a9a4b8'); R(MAP.x1, MAP.z1, MAP.x2, -330, '#eef0f6');
  { const mp = World.mtnRoad, line = (pts, col, wdt) => { x.save(); x.strokeStyle = col; x.lineCap = x.lineJoin = 'round'; x.lineWidth = wdt; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo((p[0] - MAP.x1) * S, (p[1] - MAP.z1) * S) : x.moveTo((p[0] - MAP.x1) * S, (p[1] - MAP.z1) * S)); x.stroke(); x.restore(); };
    line(MTN.path, '#7fb86a', 2 * (MTN.CW + 6) * S); line(MTN.path, '#a6dc8a', 2 * MTN.CW * S); const A = MTN.plateau; x.fillStyle = '#a6dc8a'; x.beginPath(); x.arc((A.x - MAP.x1) * S, (A.z - MAP.z1) * S, (A.r + MTN.CW) * S, 0, 7); x.fill();
    line(World.mtnRoad2, '#7fb86a', 2 * (MTN.CW + 6) * S); line(World.mtnRoad2, '#a6dc8a', 2 * MTN.CW * S); x.beginPath(); x.arc((MTN.view.x - MAP.x1) * S, (MTN.view.z - MAP.z1) * S, (MTN.view.r + MTN.CW) * S, 0, 7); x.fill(); line(mp, '#c49c70', 2.4 * S); line(World.mtnRoad2, '#c49c70', 2.4 * S); x.fillStyle = '#6fc3ff'; x.beginPath(); x.arc((MTN.lake.x - MAP.x1) * S, (MTN.lake.z - MAP.z1) * S, MTN.lake.r * S, 0, 7); x.fill(); R(-16.5, -291.5, -6.5, -284.5, '#9a6334'); }
  x.fillStyle = '#6fc3ff'; x.beginPath(); x.arc((-36 - MAP.x1) * S, (46 - MAP.z1) * S, 3.5 * S, 0, 7); x.arc((-8 - MAP.x1) * S, (-88 - MAP.z1) * S, 7 * S, 0, 7); x.fill();
  x.font = `${Math.round(9 * S)}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  [['🐴', 0, -19], ['🏇', -35, -19], ['🦄', -36, 7], ['📋', -14, 4], ['🏠', 42, -11], ['🟫', 44, 30], ['☕', 18, -1], ['🧃', 18.5, 23.5], ['🌼', 95, -15], ['🌼', 95, 31], ['⛲', -36, 46], ['🍎', -50, 38], ['🌲', 0, -85], ['🌾', -92, 10], ['💩', 12, -34], ['🪵', 0, 42], ['⛰️', 40, -200], ['⛰️', -60, -180], ['🏔️', -12, -296], ['✝️', 40, -335], ['👀', -64, -326], ['🏘️', -310, 4], ['⛪', -344, -28], ['🐎', -347, 40], ['🟫', -310, 46], ['🌼', -352, 68], ['🍦', -298.5, -6], ['🥨', -321.5, -6], ['🌾', -150, -15], ['🌻', -190, 40], ['🚜', -150, -30], ['💖', -184, -86], ['🏊', -190, -109], ['🧺', -187, -95]].forEach(([e, X, Z]) => x.fillText(e, (X - MAP.x1) * S, (Z - MAP.z1) * S));
  Game.mapBase = c;
};
Game.mapPos = (X, Z, S, ox, oz) => [(X - MAP.x1) * S - ox, (Z - MAP.z1) * S - oz];
Game.drawMini = function () {
  const cv = $('mini'), x = cv.getContext('2d'), W = cv.width, S = Game.mapS * 1.0; const pp = Game.player.mode === 'ride' ? Game.horse.pos : Game.player.pos;
  const ox = (pp.x - MAP.x1) * S - W / 2, oz = (pp.z - MAP.z1) * S - W / 2;
  x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(W / 2, W / 2, W / 2, 0, 7); x.clip(); x.fillStyle = '#8fd46f'; x.fillRect(0, 0, W, W); x.drawImage(Game.mapBase, -ox, -oz);
  const dot = (X, Z, col, r) => { const [a, b] = Game.mapPos(X, Z, S, ox, oz); x.fillStyle = col; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke(); };
  if (Game.hs.where !== 'ridden') dot(Game.horse.pos.x, Game.horse.pos.z, '#9b5cff', 5);
  const gl = Game.curGoal; if (gl && gl.p) { const [a, b] = Game.mapPos(gl.p.x, gl.p.z, S, ox, oz); x.font = '20px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('⭐', clamp(a, 12, W - 12), clamp(b, 12, W - 12)); }
  x.translate(W / 2, W / 2); x.rotate(-(Game.player.mode === 'ride' ? Game.horse.heading : Game.player.person.group.rotation.y) + Math.PI);
  x.fillStyle = '#ff5fa2'; x.beginPath(); x.moveTo(0, -9); x.lineTo(7, 7); x.lineTo(0, 3); x.lineTo(-7, 7); x.closePath(); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke();
  x.restore();
};
Game.bigMap = function () {
  UI.modal({ title: '🗺️ Karte vom ' + GAME_TITLE, wide: true, html: '<canvas id="bigmap" class="bigmap"></canvas><p class="hint">🩷 Pfeil = du · 🟣 = dein Pferd · ⭐ = dein nächstes Ziel</p>', onOpen: () => {
    const c = $('bigmap'); c.width = Game.mapBase.width; c.height = Game.mapBase.height; const x = c.getContext('2d'); x.drawImage(Game.mapBase, 0, 0); const S = Game.mapS;
    const pp = Game.player.pos, hp = Game.horse.pos; x.fillStyle = '#9b5cff'; x.beginPath(); x.arc((hp.x - MAP.x1) * S, (hp.z - MAP.z1) * S, 6, 0, 7); x.fill();
    x.fillStyle = '#ff5fa2'; x.beginPath(); x.arc((pp.x - MAP.x1) * S, (pp.z - MAP.z1) * S, 8, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke();
    const gl = Game.curGoal; if (gl && gl.p) { x.font = '26px serif'; x.textAlign = 'center'; x.fillText('⭐', (gl.p.x - MAP.x1) * S, (gl.p.z - MAP.z1) * S + 8); }
  } });
};

// ---------- Hauptschleife ----------
Game.loop = function () {
  requestAnimationFrame(Game.loop); const dt = Math.min(0.05, Game.clock.getDelta()); G.time += dt; const r = Game.renderer;
  if (G.mode === 'creator') {
    const C = UI.creator; UI.creatorUpdate(dt); const rect = $('cview').getBoundingClientRect();
    r.setScissorTest(true); r.setViewport(rect.left, innerHeight - rect.bottom, rect.width, rect.height); r.setScissor(rect.left, innerHeight - rect.bottom, rect.width, rect.height);
    r.render(C.scene, C.cam); r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight); return;
  }
  if (!Game.p) { // Anmelde-Bildschirm: Kamera kreist über dem Hof
    const a = G.time * 0.05; Game.camera.position.set(Math.sin(a) * 70, 32, Math.cos(a) * 70 - 5); Game.camera.lookAt(10, 0, -5);
    World.update(dt, G.time, 999, 999); NPC.update(dt, { phase: 'tag', near: () => true, soloIn: () => false, jumpsUp: true, camera: Game.camera }); Game.updateLight(); r.render(Game.scene, Game.camera); return;
  }
  const pl = Game.player, person = pl.person, h = Game.horse, hs = Game.hs;
  const play = G.mode === 'play' && !UI.modalOpen;
  // Uhr
  const P2 = PHASES[Game.p.phase]; if (play) Game.p.clock = Math.min(P2.end - 0.05, Game.p.clock + dt / 120);
  // Spieler
  const inp = play ? Game.inputVec() : { x: 0, z: 0 };
  if (pl.mode === 'ride') { Game.updateRide(dt, inp); }
  else if (pl.mode === 'walk' && !Game.script) {
    const yaw = Game.cam.yaw; const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = -fz, rz = fx;
    let mx = fx * inp.z + rx * inp.x, mz = fz * inp.z + rz * inp.x; const ml = Math.hypot(mx, mz);
    if (ml > 0.05) {
      const run = Game.keys.ShiftLeft || Game.keys.ShiftRight || ml > 0.97;
      const swimming = World.inPond(pl.pos.x, pl.pos.z, 0.6);
      const sp = (pl.bike ? (run ? 11 : 7.5) : swimming ? 2.2 : run ? 5.6 : 3.4) * Math.min(1, ml); pl.pos.x += mx / ml * sp * dt; pl.pos.z += mz / ml * sp * dt; World.collide(pl.pos, 0.33);
      person.group.rotation.y += angDiff(person.group.rotation.y, Math.atan2(mx, mz)) * Math.min(1, dt * 10); person.speed = sp;
      person.anim = (typeof Ti !== 'undefined' && Ti.held) ? 'walkhold' : Game.has('schubkarre') ? 'walkcarry' : Game.has('eimer') ? 'walkbucket' : (hs.where === 'led' || Game.leadingExtra) ? 'walklead' : 'walk';
      if (swimming) person.anim = 'swim';
    } else if (!(Game.drinkT > 0)) person.anim = World.inPond(pl.pos.x, pl.pos.z, 0.6) ? 'swim' : (typeof Ti !== 'undefined' && Ti.held) ? 'hold' : Game.has('schubkarre') ? 'carry' : Game.has('eimer') ? 'bucket' : 'idle';
    const inW = World.inPond(pl.pos.x, pl.pos.z, 0.6); const gy = World.groundY(pl.pos.x, pl.pos.z); pl.pos.y += ((inW ? -1.12 : gy) - pl.pos.y) * Math.min(1, dt * (gy > 0 ? 12 : 5));
    if (inW && !Game.wasSwim) { UI.sfx('ok'); Game.sparkle(pl.pos.clone().setY(0.3)); UI.toast('💦 Platsch! Du schwimmst!'); if (!Game.f.swim) { Game.f.swim = true; Game.stars(1, 'Schwimmen am Wasserfall!'); } }
    Game.wasSwim = inW;
  }
  if (Game.drinkT > 0) { Game.drinkT -= dt; if (pl.mode !== 'ride' && inp.x === 0 && inp.z === 0) person.anim = 'drink'; if (Game.drinkT <= 0) person.setHand(null); }
  if (Tasks.cur && Tasks.cur.rubT > 0) { Tasks.cur.rubT -= dt; person.anim = 'rub'; } else if (Tasks.cur) person.anim = 'idle';
  if (Tasks.cur && Tasks.cur.kind === 'groom' && Tasks.cur.horse) Tasks.updateBody(dt);
  else if (person.crouch || person.reachAng != null) { person.crouch = 0; person.reachAng = null; if (pl.mode === 'walk' && pl.pos.y < 0) pl.pos.y = 0; }
  person.update(dt);
  // Eigenes Pferd
  Game.updateScript(dt);
  if (Game.script && Game.script.h !== h) { }
  const w = hs.where;
  if (!(Game.script && Game.script.h === h)) {
    if (w === 'led') Game.leadUpdate(h, dt);
    else if (w === 'koppel' && Game.koppelW) wanderStep(Game.koppelW, dt);
    else if (w !== 'ridden') { h.speed = 0; Game.idleT = (Game.idleT || 0) - dt; if (Game.idleT < 0) { Game.idleT = rand(3, 8); if (!(Game.feedT > 0) && !Tasks.cur) h.headTarget = w === 'box' && Math.random() < 0.4 ? 1 : 0; } }
  }
  if (Game.grazeT > 0) { Game.grazeT -= dt; if (Game.grazeT <= 0) h.headTarget = 0; }
  if (Game.feedT > 0) { Game.feedT -= dt; if (Game.feedT <= 0 && Game.feedHorse) Game.feedHorse.headTarget = 0; }
  if (!(w === 'koppel' && Game.koppelW)) h.update(dt);
  if (Game.leadingExtra) { if (!Game.script || Game.script.h !== Game.leadingExtra.horse) Game.leadUpdate(Game.leadingExtra.horse, dt); Game.leadingExtra.horse.update(dt); }
  Game.extras.forEach(e => { if (dist2(e.horse.pos.x, e.horse.pos.z, pl.pos.x, pl.pos.z) < 40) { e.t -= dt; if (e.t < 0) { e.t = rand(4, 9); e.horse.headTarget = Math.random() < 0.4 ? 1 : 0; } if (!(Game.script && Game.script.h === e.horse)) e.horse.speed = 0; e.horse.update(dt); } });
  // Strick
  const lh = hs.where === 'led' || hs.where === 'lead-in' || hs.where === 'lead-out' ? h : Game.leadingExtra ? Game.leadingExtra.horse : null;
  Game.rope.visible = !!lh && pl.mode !== 'ride';
  if (Game.rope.visible) Game.drawRope((lh.gear.halter ? lh.leadPoint : lh.bitL).getWorldPosition(_v1).clone(), person.handR.getWorldPosition(_v2).clone(), person.group.rotation.y, dt);
  // Welt, NPC, Wetter
  const focus = pl.mode === 'ride' ? h.pos : pl.mode === 'volti' && Game.voltiFocus ? Game.voltiFocus : pl.pos;
  const jumpsUp = Game.p.d.signed.includes('springstunde') || Game.p.d.signed.includes('springen') || Game.p.d.signed.includes('leiten_spring') || Game.p.d.signed.includes('springturnier');
  const solo = Game.rideAct && !DATA.activities.find(a => a.id === Game.rideAct).group ? DATA.activities.find(a => a.id === Game.rideAct).place : null;
  NPC.update(dt, { phase: Game.p.phase, camera: Game.camera, jumpsUp, near: (p, rr) => dist2(p.x, p.z, focus.x, focus.z) < rr, soloIn: pl2 => pl.mode === 'ride' && solo === pl2 && Game.actPlaceOk(Game.rideAct) });
  World.update(dt, G.time, focus.x, focus.z);
  World.updateGates(dt, [pl.pos, h.pos, Game.leadingExtra && Game.leadingExtra.horse.pos]); World.updateBoxDoors(dt);
  World.gates.forEach(G => { if (G.autoClose && G.open && !Game.script && dist2(pl.pos.x, pl.pos.z, G.center.x, G.center.z) > 8 && dist2(h.pos.x, h.pos.z, G.center.x, G.center.z) > 8) { World.setGate(G, false); G.autoClose = false; } });
  const hw = World.inPond(h.pos.x, h.pos.z, 0.5) && (hs.where === 'ridden' || hs.where === 'led'); const hgy = World.groundY(h.pos.x, h.pos.z); h.group.position.y += ((hw ? -0.75 * h.S : hgy) - h.group.position.y) * Math.min(1, dt * (hgy > 0 ? 10 : 4));
  Game.updateKite(dt); Game.updateWeather(dt); Game.updateLight(); Adv.update(dt, focus); Game.updateTrailer(dt); Game.updateJumps(dt); Game.updateFx(dt); Game.updateFarts(dt);
  if (play && pl.mode === 'ride') Game.updateActivity(dt); else if (Game.teach) Game.updateTeach(dt); else if (!Game.rideAct) $('lessonbox').style.display = 'none';
  // Box-Aussehen
  const ob = World.ownBox, f = Game.f; const tk = Tasks.cur && (Tasks.cur.kind === 'tap' || Tasks.cur.kind === 'scoop'); ob.manure.visible = !f.mucked || tk; if (!tk) { ob.manure.children.forEach(m => m.visible = !f.mucked); ob.hay.visible = !!(f.morningFed || f.hayIn || f.eveningFed); ob.straw.visible = !(f.mucked && !f.bedded); }
  // Kamera
  Game.updateCamera(dt, focus);
  // Pfeil & HUD
  Game.hudT = (Game.hudT || 0) - dt;
  if (Game.hudT <= 0) { Game.hudT = 0.25; if (World.P.alm && !Game.almSeen && dist2(focus.x, focus.z, World.P.alm.x, World.P.alm.z) < 16) { Game.almSeen = true; UI.flash('🏔️ Du bist auf der Alm!'); Game.stars(1, 'Bis hoch auf die Alm!'); } if (World.P.aussicht && !Game.viewSeen && dist2(focus.x, focus.z, World.P.aussicht.x, World.P.aussicht.z) < 12) { Game.viewSeen = true; UI.flash('👀 Was für eine Aussicht!'); Game.stars(1, 'Am Aussichtspunkt!'); } Game.updateHUD(); if (play && !Tasks.cur) UI.setActions(Game.actions()); else if (Tasks.cur) UI.setActions([]); Game.checkPhase(); Game.drawMini(); }
  const gl = Game.curGoal; Game.arrow.visible = !!(gl && gl.p) && !Tasks.cur && pl.mode !== 'sit';
  if (Game.arrow.visible) { Game.arrow.position.set(gl.p.x, World.groundY(gl.p.x, gl.p.z) + 3.2 + Math.sin(G.time * 4) * 0.3, gl.p.z); Game.arrow.rotation.y = G.time * 2; const d = dist2(gl.p.x, gl.p.z, focus.x, focus.z); Game.arrowRing.visible = d > 3; if (d < 4.5) Game.arrow.visible = false; }
  Game.saveT = (Game.saveT || 15) - dt; if (Game.saveT <= 0) { Game.saveT = 15; Game.save(); }
  r.render(Game.scene, Game.camera);
};
Game.updateCamera = function (dt, focus) {
  const cam = Game.camera, pl = Game.player;
  if (Game.camTask) {
    const C = Game.camTask; const t = C.target.clone(); if (C.tgtY != null) t.y = C.tgtY;
    const tp = new THREE.Vector3(t.x + Math.sin(C.yaw) * Math.cos(C.pitch) * C.dist, t.y + Math.sin(C.pitch) * C.dist + 0.3, t.z + Math.cos(C.yaw) * Math.cos(C.pitch) * C.dist);
    cam.position.lerp(tp, Math.min(1, dt * 5)); Game.camLook = (Game.camLook || t.clone()).lerp(t, Math.min(1, dt * 5)); cam.lookAt(Game.camLook); return;
  }
  if (Game.watchCam && (pl.mode === 'sit' || pl.mode === 'watch')) { cam.position.lerp(Game.watchCam.cam, Math.min(1, dt * 3)); Game.camLook = (Game.camLook || Game.watchCam.look.clone()).lerp(Game.watchCam.look, Math.min(1, dt * 3)); cam.lookAt(Game.camLook); return; }
  const C = Game.cam; const ride = pl.mode === 'ride';
  Game.camDragT = (Game.camDragT || 0) - dt;
  if (ride && Game.camDragT <= 0 && Game.ride.speed > 0.5) C.yaw += angDiff(C.yaw, Game.horse.heading + Math.PI) * Math.min(1, dt * 1.6);
  const inside = World.roofs.some(r => !r.obj.visible) && !World.inZone('halle', focus.x, focus.z);
  const pitch = inside ? Math.max(C.pitch, 0.85) : C.pitch, dist = inside ? Math.min(C.dist, 7) : C.dist * (ride ? 1.2 : 1);
  const t = new THREE.Vector3(focus.x, (ride ? 2.4 * Game.horse.S + 0.4 : 1.4) + World.groundY(focus.x, focus.z), focus.z);
  const tp = new THREE.Vector3(t.x + Math.sin(C.yaw) * Math.cos(pitch) * dist, t.y + Math.sin(pitch) * dist, t.z + Math.cos(C.yaw) * Math.cos(pitch) * dist);
  const cgy = World.groundY(tp.x, tp.z) + (World.inMountains(tp.x, tp.z) ? 1.5 : 0.6); if (tp.y < cgy) tp.y = cgy;
  if (World.inMountains(focus.x, focus.z)) for (let k = 1; k <= 6; k++) { const u = k / 6, px = lerp(t.x, tp.x, u), pz = lerp(t.z, tp.z, u), py = lerp(t.y, tp.y, u), need = World.groundY(px, pz) + 1.3; if (py < need) tp.y += (need - py) / u; } // Hang zwischen Kamera und Reiter? Kamera höher
  cam.position.lerp(tp, Math.min(1, dt * 6)); Game.camLook = (Game.camLook || t.clone()).lerp(t, Math.min(1, dt * 8)); cam.lookAt(Game.camLook);
};

// ---------- FREIZEIT: Schwimmen, Picknick, Blumen, Lagerfeuer, Sterne, Drachen, Fotos ----------
World.inPond = (x, z, m = 0) => x > 1000 ? Adv.inWater(x, z, m) : !!World.pond2 && dist2(x, z, World.pond2.x, World.pond2.z) < World.pond2.r - m;
Game.FREI = [
  { id: 'schwimmen', icon: '🏊', name: 'Schwimmen gehen', where: 'im See am Wasserfall', p: () => World.P.swim },
  { id: 'picknick', icon: '🧺', name: 'Picknick machen', where: 'auf der Wasserfall-Wiese', p: () => World.P.picnic },
  { id: 'blumen', icon: '🌸', name: 'Blumen pflücken', where: 'auf der Wasserfall-Wiese', p: () => World.P.flowers },
  { id: 'feuer', icon: '🔥', name: 'Lagerfeuer & Stockbrot', where: 'auf der Wasserfall-Wiese', p: () => World.P.fire },
  { id: 'sterne', icon: '⭐', name: 'Sterne gucken', where: 'abends auf der Wiese', p: () => World.P.stars },
  { id: 'drachen', icon: '🪁', name: 'Drachen steigen lassen', where: 'auf den Feldern oder der Wiese', p: () => V(-150, 30) },
  { id: 'gebirge', icon: '⛰️', name: 'Ins Gebirge reiten', where: 'hinter dem Wald hinauf zur Alm', p: () => World.P.alm },
  { id: 'pferdbad', icon: '🐴', name: 'Mit dem Pferd baden', where: 'reite in den Wasserfall-See', p: () => World.P.swim },
  { id: 'ponys', icon: '🦄', name: 'Ponys streicheln', where: 'im Park', p: () => V(-36, 53) },
  { id: 'eis', icon: '🍦', name: 'Eis essen', where: 'im Dorf Sonnenbach', p: () => World.P.eis },
  { id: 'hofladen', icon: '🍎', name: 'Einkaufen', where: 'im Hofladen', p: () => World.P.shop },
  { id: 'trinken', icon: '☕', name: 'Etwas trinken', where: 'im Reiterstübchen', p: () => World.P.bar1 },
  { id: 'zug', icon: '🚂', name: 'Mit dem Zug verreisen', where: 'Bahnhof Sonnenbach: Dschungel, Wüste, Stadt, Eis', p: () => World.P.bahnhof },
  { id: 'foto', icon: '📸', name: 'Foto machen', where: 'sofort, hier', now: true },
  { id: 'album', icon: '📒', name: 'Fotoalbum ansehen', where: 'deine schönsten Fotos', now: true },
];
Game.freizeitMenu = function () {
  UI.modal({
    title: '🎈 Freizeit', wide: true,
    html: `<p>Worauf hast du Lust? Der pinke Pfeil zeigt dir dann den Weg.</p><div class="items">${Game.FREI.map(a => `<button class="item" data-fz="${a.id}"><span>${a.icon}</span>${a.name}<small>${a.where}</small></button>`).join('')}</div>`,
    buttons: Game.freeGoal ? [{ label: '✖ Ziel löschen', cls: 'gray', fn: () => { Game.freeGoal = null; } }, { label: 'Schließen', cls: 'gray' }] : [{ label: 'Schließen', cls: 'gray' }],
    onOpen: card => card.querySelectorAll('[data-fz]').forEach(b => b.onclick = () => {
      const a = Game.FREI.find(x => x.id === b.dataset.fz); UI.closeModal(); UI.sfx('ok');
      if (a.id === 'foto') return Game.takePhoto();
      if (a.id === 'album') return Game.showAlbum();
      if (a.id === 'drachen' && Game.kiteOk()) return Game.startKite();
      Game.freeGoal = { p: a.p(), t: `${a.icon} ${a.name} – ${a.where}`, id: a.id };
      UI.toast(`${a.icon} Auf geht's! Folge dem pinken Pfeil.`);
    }),
  });
};
Game.freeActions = function (add, near) {
  const P = World.P, pl = Game.player, pp = pl.pos, f = Game.f, hs = Game.hs;
  if (!P.meadow) return;
  if (World.inPond(pp.x, pp.z, -1.5) && !World.inPond(pp.x, pp.z)) add('🏊', 'Ins Wasser springen', () => { const d = V(World.pond2.x - pp.x, World.pond2.z - pp.z).normalize(); pp.x += d.x * 2.5; pp.z += d.z * 2.5; }, 'pink');
  if (near(P.picnic, 4) && hs.where !== 'led') add('🧺', 'Picknick machen', () => Game.picnic(), 'pink');
  if (dist2(pp.x, pp.z, P.meadow.x, P.meadow.z) < 22 && !World.inPond(pp.x, pp.z, -1)) add('🌸', Game.bouquet >= 7 ? 'Strauß ist fertig 💐' : `Blume pflücken (${Game.bouquet || 0}/7)`, () => Game.pickFlower());
  if (near(P.fire, 4)) { if (!World.campfire.lit) add('🔥', 'Lagerfeuer anzünden', () => { World.campfire.lit = true; World.campfire.flames.forEach(fl => fl.visible = true); UI.sfx('ok'); UI.toast('🔥 Knister, knister – das Feuer brennt!'); }, 'pink'); else add('🥖', 'Stockbrot backen', () => Game.stockbrot(), 'pink'); }
  if (near(P.stars, 5) && Game.p.phase === 'abend') add('⭐', 'Auf die Wiese legen & Sterne gucken', () => Game.starGaze(), 'pink');
  if (World.inZone('park', pp.x, pp.z)) { const pony = NPC.wanderers.find(w => w.zone === 'park' && dist2(w.h.group.position.x, w.h.group.position.z, pp.x, pp.z) < 3.5); if (pony) add('🦄', `${pony.h.look.name} streicheln`, () => { pony.target = null; pony.wait = 5; Game.horseLove(pony.h, 'pet', true); if (!f.ponyPet) { f.ponyPet = true; Game.stars(1, 'Die Ponys mögen dich!'); } }); }
  if (Game.kite) add('🪁', 'Drachen einholen', () => Game.stopKite());
  add('🎈', 'Freizeit', () => Game.freizeitMenu(), '');
};
Game.sitGround = function (pos, rot, look, anim, y) {
  const p = Game.player; p.mode = 'sit'; p.pos.set(pos.x, y, pos.z); p.person.group.rotation.y = rot; p.person.anim = anim;
  Game.watchCam = { cam: pos.clone().add(new THREE.Vector3(-Math.sin(rot) * 4.2, 3.0, -Math.cos(rot) * 4.2)), look };
};
Game.picnic = function () {
  const P = World.P;
  if (!Game.picnicSet) {
    const g = Game.picnicSet = new THREE.Group(); g.position.copy(P.picnic); Game.scene.add(g);
    const c = mkCanvas(128, 128), x = c.getContext('2d'); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#ffffff' : '#ff4d6d'; x.fillRect(i * 16, j * 16, 16, 16); }
    const bl = mesh(new THREE.PlaneGeometry(2.4, 2.0), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), roughness: 1 }), g, 0, 0.04, 0, false); bl.rotation.x = -Math.PI / 2; bl.receiveShadow = true;
    const bk = mesh(new THREE.CylinderGeometry(0.3, 0.25, 0.3, 12), stdMat('#b07a3f', { map: TEX.straw }), g, 0.8, 0.18, -0.6); mesh(new THREE.TorusGeometry(0.25, 0.03, 6, 14, Math.PI), stdMat('#8b5a2b'), bk, 0, 0.15, 0, false);
    [['#e63946', 0.2], ['#ffd23f', -0.3], ['#3cb84a', 0.5]].forEach(([col, xx], i) => mesh(new THREE.SphereGeometry(0.08, 8, 6), stdMat(col), g, xx, 0.1, 0.4 - i * 0.2, false));
    const plate = mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.03, 16), stdMat('#ffffff'), g, -0.5, 0.06, 0.3); for (let k = 0; k < 4; k++) bx(0.16, 0.05, 0.1, stdMat('#f3d27a'), -0.55 + (k % 2) * 0.12, 0.1, 0.25 + Math.floor(k / 2) * 0.12, g);
    mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.25, 10), stdMat('#ff9a3c', { transparent: true, opacity: 0.85 }), g, -0.1, 0.16, -0.5);
  }
  Game.sitGround(P.picnic.clone().add(V(-0.3, 0)), Math.PI + 0.2, V(World.pond2.x, World.pond2.z, 4), 'sitground', -0.42);
  Game.player.person.setHand(null); UI.sfx('ok');
  if (!Game.f.picnic) { Game.f.picnic = true; Game.stars(1, 'Mmmh, Picknick mit Erdbeeren & Saft! 🍓🧃'); } else UI.toast('🧺 Schön gemütlich hier!');
  if (Game.hs.where === 'led') { Game.grazeT = 20; Game.horse.headTarget = 1; }
};
Game.pickFlower = function () {
  Game.bouquet = (Game.bouquet || 0); if (Game.bouquet >= 7) { UI.toast('💐 Dein Strauß ist schon wunderschön!'); return; }
  Game.bouquet++; const pp = Game.player.pos; Game.sparkle(pp.clone().setY(0.5)); UI.sfx('click');
  const b = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.25, 6), stdMat('#3f9a4c'), b, 0, -0.08, 0, false);
  for (let i = 0; i < Game.bouquet; i++) { const fl = FLOWER.mesh(RAINBOW[i % 6], 0.42); fl.position.set(Math.cos(i * 2.4) * 0.05, -0.04 + (i % 3) * 0.03, Math.sin(i * 2.4) * 0.05); fl.rotation.x = Math.cos(i * 2.4) * 0.3; fl.rotation.z = Math.sin(i * 2.4) * 0.3; b.add(fl); }
  Game.player.person.setHand(b);
  if (Game.bouquet === 7) Game.stars(1, '💐 Ein wunderschöner Blumenstrauß!'); else UI.toast(`🌸 Noch ${7 - Game.bouquet} Blumen für deinen Strauß`);
};
Game.stockbrot = function () {
  const P = World.P; Game.sitGround(P.fire.clone().add(V(0, 2.1)), Math.PI, P.fire.clone().setY(0.6), 'sitground', -0.42);
  const stick = new THREE.Group(); const s = mesh(new THREE.CylinderGeometry(0.012, 0.015, 1.1, 5), stdMat('#8b5a2b'), stick, 0, 0, 0.45, false); s.rotation.x = Math.PI / 2;
  const dough = mesh(new THREE.CapsuleGeometry(0.04, 0.18, 4, 8), stdMat('#f1d9a8'), stick, 0, 0, 0.9, false); dough.rotation.x = Math.PI / 2; Game.player.person.setHand(stick);
  UI.toast('🥖 Stockbrot über das Feuer halten …'); setTimeout(() => { dough.material.color.set('#c98a3a'); UI.sfx('ok'); if (!Game.f.stockbrot) { Game.f.stockbrot = true; Game.stars(1, 'Knuspriges Stockbrot! Lecker! 😋'); } else UI.toast('😋 Noch ein Stockbrot – lecker!'); }, 6000);
};
Game.starGaze = function () {
  const P = World.P; Game.sitGround(P.stars, 0, P.stars.clone().setY(40), 'lie', -0.62); Game.player.person.group.rotation.x = -Math.PI / 2;
  Game.watchCam = { cam: P.stars.clone().add(new THREE.Vector3(0, 2.2, 1.8)), look: P.stars.clone().add(new THREE.Vector3(0, 30, -30)) };
  setTimeout(() => { if (Game.player.mode !== 'sit') return; const sp = Game.camera.position.clone().add(new THREE.Vector3(-20, 30, -40)); for (let i = 0; i < 12; i++) setTimeout(() => Game.addFx(TEX.sparkle, sp.clone().add(new THREE.Vector3(i * 2, -i * 0.8, 0)), 1.6), i * 60); UI.toast('🌠 Eine Sternschnuppe! Wünsch dir was!'); if (!Game.f.stars2) { Game.f.stars2 = true; Game.stars(1, ''); } }, 4000);
};
Game.kiteOk = () => { const pp = Game.player.pos; return ['felder', 'wiese', 'park', 'koppel1', 'koppel2', 'dorf'].some(z => World.inZone(z, pp.x, pp.z)) && Game.player.mode === 'walk'; };
Game.startKite = function () {
  if (Game.kite) return; const g = new THREE.Group(); const c = mkCanvas(64, 64), x = c.getContext('2d');
  RAINBOW.forEach((col, i) => { x.fillStyle = col; x.fillRect(0, i * 11, 64, 11); });
  const shape = new THREE.Shape(); shape.moveTo(0, 0.9); shape.lineTo(0.6, 0); shape.lineTo(0, -1.2); shape.lineTo(-0.6, 0); shape.closePath();
  mesh(new THREE.ShapeGeometry(shape), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide, roughness: 0.6 }), g, 0, 0, 0, false);
  const tail = []; for (let i = 0; i < 8; i++) { const b = mesh(new THREE.PlaneGeometry(0.25, 0.12), stdMat(RAINBOW[i % 6], { side: THREE.DoubleSide }), Game.scene, 0, 0, 0, false); tail.push(b); }
  Game.scene.add(g); const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0), V(0, 1)]), new THREE.LineBasicMaterial({ color: '#ffffff' })); Game.scene.add(line);
  Game.kite = { g, tail, line, t: 0 }; UI.toast('🪁 Hui, der Drache fliegt! Lauf mit ihm herum!'); if (!Game.f.kite) { Game.f.kite = true; Game.stars(1, ''); }
};
Game.stopKite = function () { const K = Game.kite; if (!K) return; Game.scene.remove(K.g, K.line); K.tail.forEach(t => Game.scene.remove(t)); Game.kite = null; UI._actSig = ''; };
Game.updateKite = function (dt) {
  const K = Game.kite; if (!K) return; K.t += dt; const pl = Game.player; const hand = pl.person.handR.getWorldPosition(new THREE.Vector3());
  const tgt = new THREE.Vector3(pl.pos.x + 5 + Math.sin(K.t * 0.7) * 2.5, 10 + Math.sin(K.t * 1.3) * 1.5, pl.pos.z - 7 + Math.cos(K.t * 0.5) * 2);
  K.g.position.lerp(tgt, Math.min(1, dt * 1.5)); K.g.lookAt(hand); K.g.rotateZ(Math.sin(K.t * 2) * 0.3);
  K.line.geometry.setFromPoints([hand, K.g.position.clone()]);
  let prev = K.g.position.clone().add(new THREE.Vector3(0, -1.1, 0)); K.tail.forEach((b, i) => { const p = prev.clone().add(new THREE.Vector3(Math.sin(K.t * 4 + i) * 0.15, -0.35, 0.1)); b.position.lerp(p, Math.min(1, dt * 8)); b.rotation.z = Math.sin(K.t * 5 + i); prev = b.position.clone(); });
  if (pl.mode === 'ride' || K.t > 90) Game.stopKite();
};
Game.takePhoto = function () {
  try {
    Game.renderer.render(Game.scene, Game.camera); const src = Game.renderer.domElement; const w = 240, h = Math.round(240 * src.height / src.width);
    const c = mkCanvas(w, h); c.getContext('2d').drawImage(src, 0, 0, w, h); const url = c.toDataURL('image/jpeg', 0.72);
    const al = Game.p.album = Game.p.album || []; al.unshift({ url, day: Game.p.day, t: $('tTime').textContent }); if (al.length > 12) al.pop();
    UI.flash('📸'); UI.sfx('ok'); UI.toast('📸 Klick! Das Foto ist in deinem Fotoalbum.'); if (!Game.f.photo) { Game.f.photo = true; Game.stars(1, ''); } Game.save();
  } catch (e) { UI.toast('📸 Das Foto hat leider nicht geklappt.'); }
};
Game.showAlbum = function () {
  const al = Game.p.album || [];
  UI.modal({ title: '📒 Dein Fotoalbum', wide: true, html: al.length ? `<div class="album">${al.map(a => `<figure><img src="${a.url}" alt="Foto"><figcaption>Tag ${a.day} · ${a.t}</figcaption></figure>`).join('')}</div>` : '<p>Noch keine Fotos. Tippe im Freizeit-Menü auf 📸 <b>Foto machen</b>!</p>', buttons: [{ label: 'Schließen', cls: 'gray' }] });
};

// ---------- Figur jederzeit ändern ----------
Game.editAvatar = function () {
  if (G.mode !== 'play' || UI.modalOpen || Tasks.cur) { UI.toast('Mach erst fertig, was du gerade tust 🙂'); return; }
  const pl = Game.player;
  if (pl.mode === 'ride') { UI.toast('Steig erst ab, dann kannst du dich umziehen 🐴'); return; }
  const draft = { char: Object.assign({}, Game.p.char), horse: Game.p.horse, tack: Game.p.tack, food: Game.p.food };
  $('hud').style.display = 'none';
  UI.showCreator(draft, res => {
    G.mode = 'play'; $('hud').style.display = 'block'; UI._actSig = '';
    if (!res) return;
    Game.p.char = res.char; const old = pl.person, pos = old.group.position.clone(), rot = old.group.rotation.clone(), anim = old.anim, item = old.handItem;
    if (item) old.setHand(null); old.dispose();
    const person = new Person(Game.p.char); Game.scene.add(person.group); person.group.position.copy(pos); person.group.rotation.copy(rot); person.anim = anim;
    pl.person = person; pl.pos = person.group.position; if (item) person.setHand(item); Game.refreshCarry();
    Game.save(); UI.sfx('star'); UI.toast('✨ Neuer Look! Du siehst toll aus!');
  }, Game.renderer, 'ich');
};
window.addEventListener('load', () => {
  try { Game.init(); } catch (e) { console.error(e); document.body.insertAdjacentHTML('beforeend', `<div style="position:fixed;inset:0;background:#fff;padding:30px;font:18px sans-serif;z-index:999">Fehler beim Starten: ${e.message}<br><small>Ist die Internetverbindung an? Das Spiel lädt die 3D-Bibliothek aus dem Internet.</small></div>`); }
});

// ---------- Boxentüren-Knopf ----------
Game.doorBtn = function (add, pp) {
  const d = World.nearBoxDoor(pp); if (!d) return;
  add('🚪', d.open ? 'Boxentür zumachen' : 'Boxentür aufmachen', () => { World.setBoxDoor(d, !d.open); UI.sfx('click'); UI._actSig = ''; }, d.open ? '' : 'pink');
};

// ---------- Ponys aus dem Ponystall rausführen & putzen ----------
Game.takePony = function (bh) {
  const h = bh.h; bh.state = 'player'; if (bh.box.hook) bh.box.hook.visible = false;
  h.setGear({ halter: true }); World.setBoxDoor(bh.box.gate, true); UI.sfx('click');
  Game.leadingExtra = { horse: h, data: { look: h.look }, box: bh.box, pony: bh, groomed: false }; Game.startLead(h);
  NPC.say(h.head, `${h.look.name}: Wiiiher! Gehen wir raus? 🦄`, 3); UI.toast(`🦄 Du führst jetzt <b>${h.look.name}</b>. Putz das Pony schön und bring es dann zurück in die Box!`, 4500); UI._actSig = '';
};
Game.returnPony = function () {
  const L = Game.leadingExtra, hh = L.horse, bh = L.pony; Game.leadingExtra = null; UI._actSig = '';
  Game.moveScript(hh, [L.box.door, L.box.inside], () => { hh.setGear({ halter: false }); bh.state = 'box'; if (L.box.hook) L.box.hook.visible = true; }, L.box.dir > 0 ? 0 : Math.PI);
  if (L.groomed) Game.stars(1, `${hh.look.name} ist wieder in der Box – danke fürs Kümmern! 💖`); else UI.toast(`${hh.look.name} ist wieder in der Box.`);
};

// ---------- Belohnung (oder Pups 💨) am Ende einer Stunde ----------
const LEATHER_COLS = ['#7a4a24', '#3a2414', '#26252b', '#c08a50', '#5a3020'];
const GEM_COLS = ['#ffffff', '#ff5fa2', '#9b5cff', '#2f7dff', '#8fd3ff', '#3cb84a', '#ffd23f', '#e63946', '#d4a72c'];
const REWARDS = [
  { id: 'springsattel', key: 'saddle', icon: '🏆', name: 'Springsattel', acc: 'den Springsattel', pron: 'ihn', text: 'einen zweiten Sattel – extra zum Springen', colors: ['#7a4a24', '#3a2414', '#26252b', '#c08a50', '#ffffff', '#ff5fa2', '#9b5cff', '#2f7dff'] },
  { id: 'halfter2', key: 'halter', icon: '🎀', name: 'Zweites Halfter', acc: 'das zweite Halfter', pron: 'es', text: 'ein zweites Halfter' },
  { id: 'satteldecke2', key: 'pad', icon: '🌈', name: 'Zweite Satteldecke', acc: 'die zweite Satteldecke', pron: 'sie', text: 'eine zweite Satteldecke' },
  { id: 'bandagen', key: 'wraps', icon: '🩹', name: 'Fleece-Bandagen', acc: 'die Bandagen', pron: 'sie', text: 'flauschige Fleece-Bandagen für alle vier Beine (die trägt dein Pferd beim Reiten)' },
  { id: 'fliegenohren', key: 'bonnet', icon: '🧶', name: 'Fliegenohren', acc: 'die Fliegenohren', pron: 'sie', text: 'gehäkelte Fliegenohren mit Bommeln (über der Trense)' },
  { id: 'stirnriemen', key: 'brow', icon: '💎', name: 'Glitzer-Stirnriemen', acc: 'den Glitzer-Stirnriemen', pron: 'ihn', text: 'einen Stirnriemen mit funkelnden Steinchen', colors: GEM_COLS },
  { id: 'trense2', key: 'bridle', icon: '🔗', name: 'Neue Trense', acc: 'die neue Trense', pron: 'sie', text: 'eine neue Trense aus feinem Leder', colors: LEATHER_COLS },
  { id: 'stalldecke2', key: 'blanket', icon: '🧣', name: 'Neue Stalldecke', acc: 'die neue Stalldecke', pron: 'sie', text: 'eine neue, dicke Stalldecke für die Nacht' },
  { id: 'abschwitz2', key: 'cooler', icon: '🟫', name: 'Neue Abschwitzdecke', acc: 'die neue Abschwitzdecke', pron: 'sie', text: 'eine kuschelige Abschwitzdecke aus Fleece' },
  { id: 'strick2', key: 'rope', icon: '🪢', name: 'Bunter Führstrick', acc: 'den bunten Strick', pron: 'ihn', text: 'einen bunten, geflochtenen Führstrick' },
  { id: 'putzbox2', key: 'kit', icon: '🧰', name: 'Neue Putzbox', acc: 'die neue Putzbox', pron: 'sie', text: 'eine neue Putzbox und einen passenden Futtereimer' },
  { id: 'helm2', key: 'helmet', char: true, icon: '⛑️', name: 'Neuer Reithelm', acc: 'den neuen Reithelm', pron: 'ihn', text: 'einen neuen Reithelm mit Samtbezug' },
  { id: 'voltipad', key: 'vpad', icon: '🤸', name: 'Voltigier-Pad', acc: 'dein Voltigier-Pad', pron: 'es', text: 'ein eigenes dickes Voltigier-Pad (liegt beim Voltigieren auf Gustav)' },
];
// Kleine Geschenke, wenn man schon alles hat (oder zusätzlich nach einer tollen Stunde)
const SMALL_GIFTS = [
  { i: '🍎', t: 'eine Tüte Apfel-Leckerlis', give: 'leckerli' }, { i: '🧲', t: 'ein Glücks-Hufeisen', give: 'hufeisen' }, { i: '🏵️', t: 'eine Schleife (Rosette) für die Boxentür' },
  { i: '🦄', t: 'Pferde-Sticker für dein Hausaufgabenheft' }, { i: '🍬', t: 'Pferde-Bonbons mit Pfefferminz', give: 'leckerli' }, { i: '📸', t: 'ein Foto von dir und deinem Pferd' },
  { i: '🎀', t: 'Mähnen-Schleifen zum Einflechten' }, { i: '🥕', t: 'ein Bund Möhren', give: 'leckerli' },
];
Game.lessonReward = function (score, miss, fartHorse) {
  const p = Game.p; p.rewards = p.rewards || {};
  if (false) {
    setTimeout(() => Game.fart(fartHorse, true), 900);
    return { bad: true, html: `<p class="hint">💨😂 Oje! Heute ging ziemlich viel schief – <b>${fartHorse.look.name}</b> hat vor lauter Durcheinander einen <b>richtig fetten Pups</b> gemacht! Beim nächsten Mal klappt's bestimmt besser.</p>` };
  }
  if (score < 4 || score < miss * 2) return { html: '' };
  const left = REWARDS.filter(r => !p.rewards[r.id]);
  const small = () => { const g = pick(SMALL_GIFTS); if (g.give) Game.give(g.give); p.gifts = (p.gifts || 0) + 1; return `<p>🎁 Und obendrauf: <b>${g.t}</b> ${g.i}</p>`; };
  if (!left.length) { p.stars += 5; return { html: `<p>🏅 <b>Super-Stunde!</b> Du bekommst <b>5 Bonus-Sterne</b>!</p>${small()}${small()}` }; }
  const r = pick(left), cols = r.colors || DATA.tackColors.map(c => c.hex); let col = pick(cols); p.rewards[r.id] = { color: col, active: false }; Game.save();
  UI.sfx('star'); setTimeout(() => UI.flash(`🎁 Belohnung: ${r.name}!`), 400);
  return {
    html: `<div class="reward"><p>🎁 <b>Weil du so toll warst, bekommst du ${r.text}!</b> ${r.icon}</p><p>Such dir eine Farbe aus:</p><div class="sw" id="rwcol">${cols.map(c => `<button class="swc ${c === col ? 'on' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}</div><p class="hint">Du findest ${r.pron || 'es'} im <b>Sattelschrank</b> 🧰 – dort kannst du ${r.key === 'wraps' || r.key === 'bonnet' || r.key === 'brow' || r.key === 'vpad' ? 'es anziehen' : 'tauschen'}.</p></div>${Math.random() < 0.5 ? small() : ''}`,
    wire: card => card.querySelectorAll('#rwcol [data-c]').forEach(b => b.onclick = () => { p.rewards[r.id].color = b.dataset.c; card.querySelectorAll('#rwcol .swc').forEach(x => x.classList.toggle('on', x === b)); UI.sfx('click'); Game.save(); }),
  };
};
// Im Sattelschrank: gewonnene Sachen benutzen (tauscht mit der alten Farbe)
Game.rewardSection = function () {
  const p = Game.p, rw = p.rewards || {}; const have = REWARDS.filter(r => rw[r.id]); if (!have.length) return '';
  return `<h4>🎁 Gewonnene Extra-Sachen</h4><div class="items">${have.map(r => `<button class="item ${rw[r.id].active ? 'on' : ''}" data-rw="${r.id}"><span style="display:inline-block;width:26px;height:26px;border-radius:50%;background:${rw[r.id].active ? (r.char ? p.char : p.tack)[r.key] : rw[r.id].color};border:2px solid #fff;box-shadow:0 0 0 2px #ccc"></span>${r.icon} ${r.name}<small>${rw[r.id].active ? 'benutzt du gerade ✔ (tippen = ablegen)' : 'tippen = benutzen'}</small></button>`).join('')}</div>`;
};
Game.toggleReward = function (id) {
  const p = Game.p, r = REWARDS.find(x => x.id === id), e = p.rewards[id];
  if (Game.player.mode === 'ride') { UI.toast('Steig erst ab! 🐴'); return; }
  const store = r.char ? p.char : p.tack, cur = store[r.key];
  store[r.key] = e.color; e.color = cur; e.active = !e.active; if (store[r.key] == null) delete store[r.key];
  if (r.key === 'halter') p.tack.rope = p.tack.halter;
  if (r.char) { if (window.Heim && Heim.rebuildPlayer) Heim.rebuildPlayer(); } else Game.refreshHorseTack();
  Game.refreshCarry(); UI.sfx('ok'); UI.toast(e.active ? `${r.icon} Jetzt benutzt du ${r.acc || r.name}!` : (store[r.key] == null ? '↩ Wieder abgenommen!' : '↩ Zurückgetauscht!')); Game.save();
};
Game.refreshHorseTack = function () {
  const old = Game.horse, p = Game.p;
  const h = new Horse(p.horse, p.tack); Game.scene.add(h.group); h.pos.copy(old.pos); h.heading = old.heading; h.group.rotation.copy(old.group.rotation);
  h.gear = p.hs.gear; h.setGear({}); Game.scene.remove(old.group); Horse.all = Horse.all.filter(x => x !== old);
  if (Game.script && Game.script.h === old) Game.script.h = h; Game.horse = h; Game.rope.material.color.set(p.tack.rope); World.buildOwnRack(p.tack, p.horse.name);
};

// ---------- Selber eine Reitstunde leiten 👩‍🏫 ----------
Game.teachSpot = a => a.place === 'halle' ? V(43.5, -11) : a.place === 'platz' ? V(55, 30) : V(44, 66);
Game.startTeach = function (a) {
  const L = a.place === 'halle' ? NPC.hall : a.place === 'platz' ? NPC.platz : NPC.pony;
  if (Fr.prep && Fr.prep.a.id === a.id) Fr.swapIn(L);
  L.byPlayer = true; L.teacher.group.visible = false; L.gait = 'schritt'; L.cmd = ''; L.target = null; UI._actSig = '';
  Game.teach = { a, L, left: 150, score: 0, miss: 0, need: null, askT: 7, warnT: 0 };
  const n = Game.p.name; UI.flash(`${a.icon} Du bist heute die Reitlehrerin!`); UI.sfx('star');
  const hello = a.place === 'platz2' ? `Hallo ihr Kleinen! Ich bin ${n}. Wir reiten heute ganz gemütlich mit den Ponys. Erst mal im Schritt!` : `Hallo zusammen! Ich bin ${n}, heute eure Reitlehrerin. Wir fangen im Schritt an!`;
  NPC.say(Game.player.person.head, `${n}: ${hello}`, 5, '#ff5fa2'); Game.speak(hello, 'f');
  UI.toast('Die Reitschüler sagen dir, was sie möchten. Tippe rechts auf das richtige Kommando! 👉', 5500);
};
Game.teachText = function (c) {
  const T = Game.teach;
  if (c === 'wechsel') return pick(['Handwechsel durch die ganze Bahn!', 'Wir wechseln die Hand!']);
  if (c === 'springen') return pick(['Und jetzt im Galopp über den Sprung!', 'Anreiten und springen! Schön nach vorne gucken!']);
  if (T && T.a.place === 'platz2') return ({ schritt: 'Alle schön im Schritt, und das Pony loben!', trab: 'Und jetzt ein bisschen traben! Gut festhalten!', galopp: 'Ein kleiner Galopp!', halt: 'Und Halt! Ganz ruhig stehen bleiben.' })[c];
  return pick(CMDS[c]);
};
Game.teachCmd = function (c) {
  const T = Game.teach; if (!T) return; const L = T.L, n = Game.p.name;
  const text = Game.teachText(c);
  if (c === 'wechsel') L.dir *= -1; else if (c === 'springen') L.gait = 'galopp'; else { L.gait = c; if (c === 'halt') L.haltT = 5; }
  L.cmd = text; NPC.say(Game.player.person.head, `${n}: ${text}`, 3.5, '#ff5fa2'); Game.speak(text, 'f');
  if (T.need) {
    const r = T.need.r;
    if (T.need.g === c) { T.score++; UI.sfx('star'); setTimeout(() => NPC.say(r.kid.head, `${r.kid.name}: ${pick(['Juhu, danke! 😄', 'Das macht Spaß! 🥰', 'Super, danke!', 'Jaaa! 💖'])}`, 3, '#3cb84a'), 700); Game.sparkle(r.h.group.position.clone().setY(2.4)); }
    else { T.miss++; UI.sfx('click'); setTimeout(() => NPC.say(r.kid.head, `${r.kid.name}: Hmm? Ich wollte doch ${T.need.word}! 🤔`, 3.5), 700); }
    T.need = null; T.askT = rand(6, 9);
  }
  UI._actSig = '';
};
Game.teachActions = function (add) {
  const T = Game.teach, place = T.a.place;
  const cmds = place === 'platz2' ? [['halt', '✋', 'Halt!'], ['schritt', '🐾', 'Schritt!'], ['trab', '💨', 'Trab!'], ['wechsel', '🔄', 'Handwechsel!']]
    : [['halt', '✋', 'Halt!'], ['schritt', '🐾', 'Schritt!'], ['trab', '💨', 'Trab!'], ['galopp', '⚡', 'Galopp!'], ['wechsel', '🔄', 'Handwechsel!']].concat(place === 'platz' ? [['springen', '🚧', 'Springen!']] : []);
  cmds.forEach(([c, i, l]) => add(i, l, () => Game.teachCmd(c), T.need ? 'pink' : ''));
};
const TEACH_ASK = {
  schritt: ['Puh, mein Pferd ist ganz aus der Puste!', 'Können wir mal wieder Schritt reiten?', 'Ich brauch eine kleine Pause!'],
  trab: ['Können wir jetzt traben? 😊', 'Mein Pferd will schneller!', 'Dürfen wir traben?'],
  galopp: ['Dürfen wir galoppieren? Bitte, bitte!', 'Ich will galoppieren!'],
  halt: ['Mein Steigbügel ist verrutscht! Können wir kurz anhalten?', 'Mir ist der Zügel weggerutscht!'],
  wechsel: ['Wir reiten schon so lange in dieselbe Richtung…', 'Können wir mal andersrum reiten?'],
  springen: ['Ich will über den Sprung!', 'Dürfen wir springen?'],
};
const TEACH_WORD = { schritt: 'Schritt reiten', trab: 'traben', galopp: 'galoppieren', halt: 'anhalten', wechsel: 'die Hand wechseln', springen: 'springen' };
Game.updateTeach = function (dt) {
  const T = Game.teach, L = T.L, pp = Game.player.pos, sp = Game.teachSpot(T.a);
  const here = dist2(pp.x, pp.z, sp.x, sp.z) < 24;
  if (!here) { T.warnT -= dt; if (T.warnT <= 0) { T.warnT = 6; UI.toast(`Komm zurück zu deinen Reitschülern! 👩‍🏫`); } }
  else if (G.mode === 'play') {
    T.left -= dt;
    if (!T.need) { T.askT -= dt; if (T.askT <= 0) {
      const opts = (Game.teachOpts && Game.teachOpts(T)) || (T.a.place === 'platz2' ? ['schritt', 'trab', 'trab', 'halt', 'wechsel'] : T.a.place === 'platz' ? ['trab', 'galopp', 'springen', 'springen', 'schritt', 'halt'] : ['schritt', 'trab', 'galopp', 'halt', 'wechsel']).filter(o => o !== L.gait || o === 'wechsel' || o === 'springen');
      const g = pick(opts), r = pick(L.riders); T.need = { g, r, t: 14, word: TEACH_WORD[g], text: pick(TEACH_ASK[g]) };
      NPC.say(r.kid.head, `${r.kid.name}: ${T.need.text}`, 5, '#2f7dff'); UI._actSig = '';
    } }
    else { T.need.t -= dt; if (T.need.t <= 0) { T.miss++; NPC.say(T.need.r.kid.head, `${T.need.r.kid.name}: Schade… 😕`, 3); T.need = null; T.askT = rand(5, 8); UI._actSig = ''; } }
  }
  const m = Math.max(0, T.left), box = $('lessonbox'); box.style.display = 'block';
  box.innerHTML = `<b>${T.a.icon} ${T.a.name.replace('Eine ', '')}</b><br>⏱️ noch ${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')} · 👍 ${T.score} · ❌ ${T.miss}${T.need ? `<div class="cmd">💬 ${T.need.r.kid.name}: ${T.need.text}</div><div class="need">Welches Kommando gibst du? Tippe rechts! 👉</div>` : `<div class="cmd">💬 ${L.cmd || '...'}</div>`}`;
  if (T.left <= 0) Game.endTeach();
};
Game.stopTeach = function () { const T = Game.teach; if (!T) return; Game.teach = null; Fr.swapOut(T.L); if (T.L !== NPC.pony) { T.L.byPlayer = false; T.L.teacher.group.visible = true; T.L.cmdT = 4; } $('lessonbox').style.display = 'none'; UI._actSig = ''; };
Game.endTeach = function () {
  const T = Game.teach, p = Game.p; Game.stopTeach(); p.d.done[T.a.id] = true; const st = T.score + 3; p.stars += st; p.clock = Math.max(p.clock, Math.min(PHASES[p.phase].end - 0.2, p.clock + 1));
  const bye = `Das war eine tolle Stunde! Bis zum nächsten Mal!`; NPC.say(Game.player.person.head, `${p.name}: ${bye}`, 4, '#ff5fa2'); Game.speak(bye, 'f');
  const rw = Game.lessonReward(T.score, T.miss, pick(T.L.riders).h);
  UI.sfx('star'); UI.modal({ onOpen: rw.wire, title: `🎉 ${T.a.name.replace('Eine ', '')} geschafft!`, html: `<p>${rw.bad ? 'Die Reitschüler waren heute etwas durcheinander…' : `Deine Reitschüler sagen: <i>„Danke, ${p.name}! Du bist die beste Reitlehrerin! 💖“</i>`}</p><p class="bigstar">${'⭐'.repeat(Math.min(10, st))}</p><p>Du bekommst <b>${st} Sterne</b>. (👍 ${T.score} richtig · ❌ ${T.miss} daneben)</p>${rw.html}` });
  Game.applyPhase(); Game.save();
};
