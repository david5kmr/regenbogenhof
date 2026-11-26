'use strict';
// ===== Neu: Reitstunden vorbereiten, Springturnier, Freundinnen, Hofhunde, Pferd ändern =====
const Fr = { friends: [], dogs: [], prep: null, movers: [], tur: null, t: 0 };

DATA.activities.push({ id: 'springturnier', name: 'Springturnier – werde die Beste!', icon: '🏆', group: false, place: 'platz', where: 'Reitplatz – 8 Sprünge' });
Game.FREI.splice(10, 0,
  { id: 'hunde', icon: '🐕', name: 'Hunde ausführen', where: 'an der Hundehütte', p: () => Fr.hut.clone() },
  { id: 'freundin', icon: '👭', name: 'Freundin treffen', where: 'irgendwo auf dem Hof', p: () => { const f = Fr.nearestFriend(); return f ? f.p.group.position.clone().setY(0) : World.P.spawn.clone(); } });

Fr.move = (o, pts, sp, isH, done) => Fr.movers.push({ o, pts: pts.map(p => p.clone ? p.clone() : p), sp, isH, done });
Fr.say = (who, name, text, col, voice = 'f') => { NPC.say(who.head, `${name}: ${text}`, 4.5, col); Game.speak(text.replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, ''), voice); };
Fr.meSay = text => Fr.say(Game.player.person, Game.p.name, text, '#ff5fa2');
Fr.today = () => Game.p.day;

// ======================================================================
// ========== 1) Eigene Reitstunde geben: Ponys zuteilen, putzen, satteln ==========
// ======================================================================
const KID_WISH = [
  { w: 'lieb', t: 'Ich reite noch nicht so lange – bitte ein ganz liebes Pferd! 🥺' },
  { w: 'schnell', t: 'Ich will ein schnelles Pferd! 💨' },
  { w: 'schmus', t: 'Ich hätte so gern ein verschmustes Pony! 💕' },
  { w: 'mutig', t: 'Ich will heute mutig sein – gib mir ein mutiges Pferd! 💪' },
  { w: null, t: 'Mir ist egal welches – Hauptsache reiten! 😄' },
];
const HORSE_TRAIT = { lieb: '🥰 ganz lieb & ruhig', schnell: '💨 schnell', schmus: '💕 verschmust', mutig: '💪 mutig' };
Fr.trait = h => ['lieb', 'schnell', 'schmus', 'mutig'][hashStr(h.look.name + h.look.color) % 4];
Fr.STABLE = {
  ponystall: { name: 'Ponystall', zone: 'ponystall', word: 'Ponys', door: V(-30, 9), wait: i => V(-41 + i * 1.6, 10.6), exit: i => [V(-31, 9.2), V(-25.5, 9.2), V(-21, 5 + i * 3.2)], outP: V(-21, 9) },
  reitstall: { name: 'Reitstall', zone: 'reitstall', word: 'Pferde', door: V(-35, -14), wait: i => V(-40 + i * 1.6, -13.4), exit: i => [V(-35, -15.6), V(-35, -10), V(-41 + i * 4, -6)], outP: V(-35, -7) },
};
Fr.lessonL = a => a.place === 'halle' ? NPC.hall : a.place === 'platz' ? NPC.platz : NPC.pony;

Fr.lessonMenu = function () {
  if (G.mode !== 'play' || UI.modalOpen || Tasks.cur) { UI.toast('Mach erst fertig, was du gerade tust 🙂'); return; }
  if (Adv.away()) { UI.toast('Das geht nur auf dem Regenbogenhof 🌈'); return; }
  const teach = DATA.activities.filter(a => a.teach);
  let n = 3;
  const render = card => {
    const P = Fr.prep;
    card.querySelector('.mbody').innerHTML = (P ? `<div class="paper"><b>${P.a.icon} ${P.a.name.replace('Eine ', '')}</b> ist schon geplant! ${P.stage === 'lesson' ? 'Die Stunde läuft gerade.' : `Die Kinder warten im <b>${Fr.STABLE[P.stable].name}</b>.`}</div>` : '')
      + `<p>Welche Stunde willst du geben? Du musst den Kindern dann im Stall helfen: <b>Ponys zuteilen, putzen, satteln, auftrensen und rausbringen</b>. 👩‍🏫</p>
      <div class="field"><label>Wie viele Reitschüler?</label><div class="ch">${[2, 3, 4].map(k => `<button class="chc ${k === n ? 'on' : ''}" data-n="${k}">${k} Kinder</button>`).join('')}</div></div>
      <div class="items">${teach.map(a => `<button class="item" data-a="${a.id}" ${P ? 'disabled' : ''}><span>${a.icon}</span>${a.name.replace('Eine ', '')}<small>${a.place === 'platz2' ? '🦄 Ponys aus dem Ponystall' : '🐴 Pferde aus dem Reitstall'} · ${a.where.split(' –')[0]}</small></button>`).join('')}
      <button class="item" data-a="springturnier"><span>🏆</span>Selber beim Springturnier reiten<small>8 Sprünge auf dem Reitplatz – werde die beste Springreiterin!</small></button></div>`;
    card.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { n = +b.dataset.n; UI.sfx('click'); render(card); });
    card.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
      const a = DATA.activities.find(x => x.id === b.dataset.a); UI.closeModal(); UI.sfx('ok');
      if (a.id === 'springturnier') return Fr.signTurnier();
      Fr.startPrep(a, n);
    });
  };
  UI.modal({ title: '👩‍🏫 Eine Stunde geben', wide: true, onOpen: render, buttons: Fr.prep && Fr.prep.stage !== 'lesson' ? [{ label: '❌ Stunde absagen', cls: 'gray', fn: () => { Fr.cancelPrep(); UI.toast('Die Stunde ist abgesagt. Die Kinder gehen nach Hause 👋'); } }, { label: 'Schließen', cls: 'gray' }] : [{ label: 'Schließen', cls: 'gray' }] });
};
Fr.sign = function (id) { const d = Game.p.d; delete d.done[id]; if (!d.signed.includes(id)) d.signed.push(id); Game.f.signed = true; };
Fr.signTurnier = function () {
  Fr.sign('springturnier'); Game.save(); UI.flash('🏆 Springturnier!');
  UI.toast(Game.player.mode === 'ride' ? '🏆 Reite zum Reitplatz und spring über 8 Hindernisse!' : `🏆 Mach ${Game.horse.look.name} fertig zum Reiten und dann ab auf den Reitplatz!`, 5000);
};
Fr.startPrep = function (a, n, auto) {
  if (Game.p.phase === 'abend') { UI.toast('Es ist schon Abend – die Reitschüler sind schon zu Hause 🌙'); return; }
  if (Game.teach) { UI.toast('Du gibst doch gerade schon eine Stunde! 👩‍🏫'); return; }
  const hs = Game.hs; if (hs.where === 'led' || hs.where === 'ridden' || Game.player.mode === 'ride') { UI.toast(`Bring ${Game.horse.look.name} erst in die Box oder binde es an – dann kannst du den Kindern helfen 🐴`, 4500); if (!auto) return; return; }
  const stable = a.place === 'platz2' ? 'ponystall' : 'reitstall', S = Fr.STABLE[stable];
  const bhs = NPC.boxHorses.filter(bh => bh.box.stable === stable && bh.state !== 'player');
  n = Math.min(n || 3, bhs.length); if (n < 1) { UI.toast('Im Stall sind gerade keine Pferde frei 😕'); return; }
  Fr.sign(a.id);
  const used = new Set([Game.p.name]); const kids = [];
  const traits = bhs.map(bh => Fr.trait(bh.h)).sort(() => Math.random() - 0.5); // Wünsche passen zu den Pferden im Stall
  const pony = stable === 'ponystall', word = t => pony ? t.replace('ein schnelles Pferd', 'ein schnelles Pony').replace('ein mutiges Pferd', 'ein mutiges Pony').replace('ein ganz liebes Pferd', 'ein ganz liebes Pony') : t.replace('verschmustes Pony', 'verschmustes Pferd');
  for (let i = 0; i < n; i++) {
    let nm = pick(DATA.kidNames); while (used.has(nm)) nm = pick(DATA.kidNames); used.add(nm);
    const look = randomKid(); if (stable === 'ponystall') look.hairStyle = pick(['zopf', 'zoepfe', 'kurz']);
    const kp = new Person(look); kp.name = nm; if (stable === 'ponystall') kp.group.scale.setScalar(0.85), kp.ps = 0.85;
    const pos = S.wait(i); kp.group.position.copy(pos); kp.group.rotation.y = Math.PI; Game.scene.add(kp.group);
    const w = Math.random() < 0.15 ? KID_WISH[4] : KID_WISH.find(x => x.w === traits[i]) || KID_WISH[4];
    kids.push({ p: kp, name: nm, wish: { w: w.w, t: word(w.t) }, bh: null, h: null, groomed: false, saddled: false, bridled: false });
  }
  Fr.prep = { a, stable, kids, bhs, stage: 'assign', n };
  UI.flash(`${a.icon} Deine Reitschüler sind da!`); UI.sfx('star');
  UI.toast(`👧 ${kids.map(k => k.name).join(', ')} warten im <b>${S.name}</b>. Teil ihnen ihre ${S.word} zu und hilf ihnen beim Fertigmachen!`, 6000);
  UI._actSig = ''; Game.save();
};
Fr.cancelPrep = function () {
  const P = Fr.prep; if (!P) return; Fr.prep = null;
  P.kids.forEach(k => { if (k.h) Fr.horseHome(k.bh); if (k.p.group.parent && k.p.group.parent !== Game.scene) dismount(k.p, k.h, Game.scene); k.p.dispose(); });
  Fr.movers = Fr.movers.filter(m => !P.kids.some(k => k.p === m.o || k.h === m.o));
  UI._actSig = '';
};
Fr.horseHome = function (bh) {
  const h = bh.h; h.setGear({ saddle: false, bridle: false, pad: false, halter: false }); h.pos.copy(bh.box.inside); h.pos.y = 0; h.heading = bh.box.dir > 0 ? 0 : Math.PI; h.speed = 0; h.group.visible = true;
  bh.state = 'box'; if (bh.box.hook) bh.box.hook.visible = true; World.setBoxDoor(bh.box.gate, false);
};
Fr.assignMenu = function () {
  const P = Fr.prep, S = Fr.STABLE[P.stable]; const sel = P.kids.map(k => k.bh);
  const render = card => {
    card.querySelector('.mbody').innerHTML = `<p>Welches ${P.stable === 'ponystall' ? 'Pony' : 'Pferd'} bekommt welches Kind? Hör gut zu, was sich die Kinder wünschen! 👂</p>`
      + P.kids.map((k, i) => `<div class="wrow"><b>👧 ${k.name}: <i>„${k.wish.t}“</i></b><div class="ch">${P.bhs.map((bh, j) => { const o = sel.indexOf(bh); return `<button class="chc ${sel[i] === bh ? 'on' : ''}" data-k="${i}" data-h="${j}" style="${o >= 0 && o !== i ? 'opacity:.45' : ''}">${bh.h.look.name}<br><small>${HORSE_TRAIT[Fr.trait(bh.h)]}</small></button>`; }).join('')}</div></div>`).join('');
    card.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const i = +b.dataset.k, bh = P.bhs[+b.dataset.h], o = sel.indexOf(bh); if (o >= 0 && o !== i) sel[o] = sel[i]; sel[i] = bh; UI.sfx('click'); render(card);
    });
  };
  UI.modal({
    title: `📝 ${S.word} zuteilen`, wide: true, onOpen: render,
    buttons: [{ label: 'Fertig zugeteilt ✔', cls: 'pink', fn: () => { if (sel.some(s => !s)) { UI.toast('Jedes Kind braucht ein ' + (P.stable === 'ponystall' ? 'Pony!' : 'Pferd!')); return true; } Fr.doAssign(sel); } }, { label: 'Später', cls: 'gray' }],
  });
};
Fr.doAssign = function (sel) {
  const P = Fr.prep; let happy = 0;
  P.kids.forEach((k, i) => {
    const bh = sel[i], h = bh.h; k.bh = bh; k.h = h; bh.state = 'player'; if (bh.box.hook) bh.box.hook.visible = false;
    h.pos.copy(bh.box.inside); h.pos.y = 0; h.group.visible = true; h.setGear({ halter: true, saddle: false, bridle: false, pad: false }); World.setBoxDoor(bh.box.gate, true);
    const out = bh.box.door.clone();
    Fr.move(k.p, [bh.box.door.clone().add(V(2.3 * h.S, 0.9)), { wait: 0.2 }], 1.6, false, () => { k.p.group.rotation.y = -Math.PI / 2; });
    Fr.move(h, [{ wait: 0.8 + i * 0.4 }, out], 1.3, true, () => { h.heading = Math.PI / 2; World.setBoxDoor(bh.box.gate, false); });
    const ok = !k.wish.w || k.wish.w === Fr.trait(h); if (ok) happy++;
    setTimeout(() => Fr.say(k.p, k.name, ok ? pick([`Juhu, ${h.look.name}! Genau so eins wollte ich! 😍`, `Danke! ${h.look.name} ist perfekt! 💖`]) : `Okay, ${h.look.name}… ich versuch's! 🙂`, '#3cb84a'), 900 + i * 2200);
  });
  P.stage = 'care'; UI._actSig = '';
  if (happy) Game.stars(happy, happy === P.kids.length ? 'Alle Kinder haben genau das richtige Pferd! 👂💖' : 'Gut zugehört!');
  setTimeout(() => UI.toast('🧽 Jetzt hilf jedem Kind: <b>putzen</b>, <b>satteln</b> und <b>auftrensen</b>!', 5000), 2500);
};
Fr.kidNext = k => !k.groomed ? 'putzen 🧽' : !k.saddled ? 'satteln 🏇' : !k.bridled ? 'auftrensen 🔗' : null;
Fr.checkReady = function () {
  const P = Fr.prep; if (!P || P.stage !== 'care') return;
  if (P.kids.every(k => k.bridled)) { P.stage = 'ready'; UI.flash('✨ Alle sind fertig!'); Game.stars(2, `Du hast allen Kindern geholfen! Jetzt bring die ${Fr.STABLE[P.stable].word} raus 🚪`); UI._actSig = ''; }
};
Fr.bringOut = function () {
  const P = Fr.prep, S = Fr.STABLE[P.stable]; P.stage = 'out'; let left = P.kids.length; UI._actSig = '';
  P.kids.forEach((k, i) => {
    k.led = true; const pts = [{ wait: i * 1.6 }].concat(S.exit(i), [{ wait: 0.3 }]);
    Fr.move(k.p, pts, 1.7, false, () => { k.led = false; if (--left === 0) Fr.toArena(); });
  });
  Fr.say(P.kids[0].p, P.kids[0].name, pick(['Los geht\'s! Ich freu mich so! 🥳', 'Kommt, wir gehen raus! 🐴']), '#3cb84a');
  UI.toast(`🚪 Die Kinder führen ihre ${S.word} raus. Geh mit!`, 4000);
};
Fr.toArena = function () {
  const P = Fr.prep; if (!P) return; const a = P.a;
  Adv.fadeTo(`${a.icon}<br>Auf geht's: ${a.where.split(' –')[0]}!<br><small>Die Kinder steigen auf …</small>`, () => {
    P.riders = P.kids.map((k, i) => { k.p.setHelmet(true); mount(k.p, k.h); return { h: k.h, kid: k.p, s: i * 9 }; });
    P.stage = 'lesson';
    const sp = Game.teachSpot(a); Game.player.pos.set(sp.x + 1.2, 0, sp.z + 1.2); Game.player.mode = 'walk';
    Game.camLook = null; Game.startTeach(a);
  });
};
Fr.swapIn = function (L) {
  const P = Fr.prep; if (!P || !P.riders) return;
  L._orig = L.riders; L._orig.forEach(r => r.h.group.visible = false); L.riders = P.riders;
};
Fr.swapOut = function (L) {
  if (!L._orig) return; const P = Fr.prep;
  L.riders.forEach(r => r.h.group.visible = false); L.riders = L._orig; L._orig = null;
  if (P) { Fr.prep = null; P.kids.forEach(k => { dismount(k.p, k.h, Game.scene); k.p.dispose(); Fr.horseHome(k.bh); }); }
  setTimeout(() => UI.toast(`💖 Die Kinder bringen ihre Ponys zurück in den Stall und sagen: „Danke, ${Game.p.name}!“`, 4500), 1500);
};
Fr.prepActions = function (add, near, pp) {
  const P = Fr.prep; if (!P || Game.teach) return; const S = Fr.STABLE[P.stable];
  const inStable = World.inZone(S.zone, pp.x, pp.z, 1);
  if (P.stage === 'assign' && (inStable || near(S.door, 6))) add('📝', `${S.word} an die Kinder verteilen`, () => Fr.assignMenu(), 'pink');
  if (P.stage === 'care') P.kids.forEach(k => {
    const h = k.h, nm = h.look.name; if (dist2(pp.x, pp.z, h.pos.x, h.pos.z) > 4.3 * Math.max(1, h.S)) return;
    if (!k.groomed) add('🧽', `${k.name} helfen: ${nm} putzen`, () => Tasks.groom(h, ['dust', 'tangle', 'face', 'hoof'], `🧽 ${nm} für ${k.name} putzen`, () => { k.groomed = true; Fr.say(k.p, k.name, `Danke! ${nm} glänzt so schön! ✨`, '#3cb84a'); }), 'pink');
    else if (!k.saddled) add('🏇', `${k.name} helfen: ${nm} satteln`, () => Tasks.steps(h, `🏇 ${nm} für ${k.name} satteln`, STEP.saddleOn(h), () => { k.saddled = true; Fr.say(k.p, k.name, 'Wow, du kannst das so gut! 🤩', '#3cb84a'); }), 'pink');
    else if (!k.bridled) add('🔗', `${k.name} helfen: ${nm} auftrensen`, () => Tasks.steps(h, `🔗 ${nm} für ${k.name} auftrensen`, STEP.bridleOn(h), () => { k.bridled = true; Fr.say(k.p, k.name, 'Danke! Jetzt bin ich bereit! 🥳', '#3cb84a'); Fr.checkReady(); }), 'pink');
    add('💖', `${nm} streicheln`, () => Game.horseLove(h, 'pet', true));
  });
  if (P.stage === 'ready' && (inStable || near(S.door, 7))) add('🚪', `Alle ${S.word} rausbringen`, () => Fr.bringOut(), 'pink');
};
Fr.prepGoal = function () {
  const P = Fr.prep; if (!P || Game.teach || Game.player.mode === 'ride') return null; const S = Fr.STABLE[P.stable];
  if (P.stage === 'assign') return { p: S.door, t: `${P.a.icon} Die Kinder warten im ${S.name}! Teil ihnen die ${S.word} zu 📝` };
  if (P.stage === 'care') { const k = P.kids.find(x => Fr.kidNext(x)); if (k) return { p: k.h.pos, t: `Hilf ${k.name}: ${k.h.look.name} ${Fr.kidNext(k)}` }; }
  if (P.stage === 'ready') return { p: S.door, t: `Alle sind fertig! Bring die ${S.word} raus 🚪` };
  if (P.stage === 'out') return { p: S.outP, t: `Die Kinder führen ihre ${S.word} raus … geh mit! 🚶‍♀️` };
  return null;
};
Fr.prepUpdate = function (dt) {
  const P = Fr.prep; if (!P || P.stage === 'lesson') return;
  P.kids.forEach(k => {
    k.p.update(dt);
    if (!k.h) { const pp = Game.player.pos, kp = k.p.group.position; if (dist2(pp.x, pp.z, kp.x, kp.z) < 6) k.p.group.rotation.y += angDiff(k.p.group.rotation.y, Math.atan2(pp.x - kp.x, pp.z - kp.z)) * Math.min(1, dt * 4); return; }
    if (k.led) { // Pferd folgt dem Kind
      const kp = k.p.group.position, ry = k.p.group.rotation.y, tx = kp.x - Math.sin(ry) * 2.2 * k.h.S, tz = kp.z - Math.cos(ry) * 2.2 * k.h.S, hp = k.h.pos;
      const dx = tx - hp.x, dz = tz - hp.z, d = Math.hypot(dx, dz);
      if (d > 0.2) { const sp = Math.min(3.5, d * 2.2); hp.x += dx / d * sp * dt; hp.z += dz / d * sp * dt; k.h.heading += angDiff(k.h.heading, Math.atan2(kp.x - hp.x, kp.z - hp.z)) * Math.min(1, dt * 5); k.h.speed = sp; k.h.gait = 'schritt'; } else k.h.speed = 0;
      k.p.anim = 'walklead';
    } else if (!Fr.movers.some(m => m.o === k.h)) k.h.speed = 0;
    k.h.update(dt);
  });
  // Kinder reden mit dir, wenn du vorbeikommst
  if (P.stage === 'care') P.kids.forEach(k => { if (k.asked || Tasks.cur) return; const kp = k.p.group.position, pp = Game.player.pos; if (dist2(pp.x, pp.z, kp.x, kp.z) < 4) { k.asked = true; Fr.say(k.p, k.name, `Kannst du mir helfen, ${k.h.look.name} fertig zu machen? 🥺`, '#2f7dff'); } });
};

// ======================================================================
// ===================== 2) Springturnier: die beste Springreiterin =====================
// ======================================================================
Fr.TUR_N = 8;
Fr.jumped = function (ok, j) {
  if (Game.rideAct !== 'springturnier' || !Game.actPlaceOk('springturnier')) return;
  const T = Fr.tur || (Fr.tur = { jumps: 0, faults: 0, t: 0, last: null });
  if (ok) { if (T.last === j) { UI.toast('🔁 Such dir ein <b>anderes</b> Hindernis aus!'); return; } T.jumps++; T.last = j; UI.toast(`🏆 Sprung ${T.jumps} von ${Fr.TUR_N}!`); if (T.jumps >= Fr.TUR_N) setTimeout(Fr.turnierEnd, 900); }
  else T.faults++;
};
Fr.updTurnier = function (dt) {
  const inPlace = Game.actPlaceOk('springturnier'); const T = Fr.tur || (Fr.tur = { jumps: 0, faults: 0, t: 0, last: null });
  if (inPlace) T.t += dt;
  if (inPlace && !T.started) { T.started = true; UI.flash('🏆 Das Springturnier beginnt!'); Fr.say(NPC.platz.teacher, 'Jonas', `Als Nächstes startet ${Game.p.name} mit ${Game.horse.look.name}! Viel Glück!`, '#2f7dff', 'm'); }
  $('lessonbox').style.display = 'block';
  $('lessonbox').innerHTML = `<b>🏆 Springturnier</b><br>${inPlace ? `🚧 Sprung ${T.jumps}/${Fr.TUR_N} · ❌ ${T.faults} Fehler · ⏱️ ${Math.floor(T.t / 60)}:${String(Math.floor(T.t % 60)).padStart(2, '0')}<div class="need">Galoppier an und tippe kurz vor dem Hindernis auf <b>Springen</b>!</div>` : 'Reite zum Reitplatz ➜'}`;
};
Fr.turnierEnd = function () {
  const T = Fr.tur; if (!T || Game.rideAct !== 'springturnier') return; const p = Game.p; Fr.tur = null;
  p.d.done.springturnier = true; Game.rideAct = null; Game.f.sweaty = true; $('lessonbox').style.display = 'none';
  p.champ = p.champ || { wins: 0, clean: 0 }; p.champ.wins++; if (!T.faults) p.champ.clean++;
  const used = new Set([p.name]); const rivals = [];
  for (let i = 0; i < 5; i++) { let nm = pick(DATA.kidNames); while (used.has(nm)) nm = pick(DATA.kidNames); used.add(nm); rivals.push({ n: nm, h: pick(DATA.horseNames), f: T.faults + randi(1, 3) + Math.floor(i / 2) * 2, t: Math.max(T.t, 40) + rand(3, 30) }); }
  rivals.sort((a, b) => a.f - b.f || a.t - b.t);
  const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
  const rows = [{ n: p.name, h: Game.horse.look.name, f: T.faults, t: T.t, me: true }].concat(rivals);
  const st = 5 + (T.faults ? 0 : 3); p.stars += st;
  p.clock = Math.min(PHASES[p.phase].end - 0.2, p.clock + 0.75);
  const bye = `Herzlichen Glückwunsch, ${p.name}! Du bist die beste Springreiterin vom ganzen Hof!`;
  Fr.say(NPC.platz.teacher, 'Jonas', bye + ' 🏆', '#2f7dff', 'm');
  UI.flash('🏆 1. Platz!'); UI.sfx('star'); Game.hearts(Game.horse);
  UI.modal({
    title: '🏆 Springturnier – 1. Platz!', wide: true,
    html: `<p class="bigstar">🥇🎀🏆</p><p><b>${p.name}</b> ist mit <b>${Game.horse.look.name}</b> die <b>beste Springreiterin vom ${GAME_TITLE}</b>! ${T.faults ? '' : 'Und das sogar <b>ohne einen einzigen Fehler</b>! 🤩'}</p>
      <table class="rank">${rows.map((r, i) => `<tr class="${r.me ? 'me' : ''}"><td>${['🥇', '🥈', '🥉'][i] || (i + 1) + '.'}</td><td><b>${r.n}</b> mit ${r.h}</td><td>❌ ${r.f}</td><td>⏱️ ${fmt(r.t)}</td></tr>`).join('')}</table>
      <p>Du bekommst eine <b>goldene Schleife</b> 🎀 für ${Game.horse.look.name} und <b>${st} Sterne</b>! Turniersiege bisher: <b>${p.champ.wins}</b> 🏆</p>`,
    buttons: [{ label: 'Juhuuu! 🥳', cls: 'pink' }],
  });
  Game.applyPhase(); Game.save();
};
Fr.isChamp = () => !!(Game.p && Game.p.champ && Game.p.champ.wins);

// ======================================================================
// ===================== 3) Freundinnen =====================
// ======================================================================
const FRIEND_NAMES = ['Lotta', 'Ida', 'Frieda', 'Romy', 'Juna', 'Nele', 'Carla', 'Mila'];
const FRIEND_SPOTS = [V(0, 14), V(-8, 20), V(14, 6), V(-20, -8), V(20, 9), V(-30, 20), V(8, -10), V(40, 10), V(-4, 30), V(-12, 4), V(4, 2), V(26, 12)];
Fr.newFriendCfg = function (i) {
  const used = new Set((Game.p.friends || []).map(f => f.name).concat([Game.p.name]));
  let nm = FRIEND_NAMES[i % FRIEND_NAMES.length]; if (used.has(nm)) nm = FRIEND_NAMES.find(x => !used.has(x)) || nm;
  const c = randomKid(); c.boots = '#26252b';
  const hl = randomLook(false); return { name: nm, char: c, horse: hl };
};
Fr.cfgs = () => { const p = Game.p; if (!p.friends) { p.friends = [Fr.newFriendCfg(0), Fr.newFriendCfg(1)]; } return p.friends; };
Fr.spawnFriends = function () {
  Fr.friends.forEach(f => Fr.removeFriend(f)); Fr.friends = [];
  Fr.cfgs().forEach((cfg, i) => {
    const pp = new Person(cfg.char); pp.name = cfg.name; const s = pick(FRIEND_SPOTS); pp.group.position.set(s.x + rand(-2, 2), 0, s.z + rand(-2, 2)); Game.scene.add(pp.group);
    Fr.friends.push({ cfg, p: pp, state: 'walk', target: null, wait: rand(1, 5), greetCd: 4 + i * 6, horse: null, chatT: 20 });
  });
};
Fr.removeFriend = function (f) { if (f.horse) { if (f.p.group.parent !== Game.scene) dismount(f.p, f.horse, Game.scene); f.horse.dispose(); Horse.all && (Horse.all = Horse.all.filter(x => x !== f.horse)); f.horse = null; } f.p.dispose(); };
Fr.nearestFriend = function () { const pp = Game.player.pos; let best = null, bd = 1e9; Fr.friends.forEach(f => { const q = f.p.group.position, d = dist2(pp.x, pp.z, q.x, q.z); if (d < bd) { bd = d; best = f; } }); return best; };
Fr.friendMenu = function () {
  if (G.mode !== 'play' || UI.modalOpen || Tasks.cur) { UI.toast('Mach erst fertig, was du gerade tust 🙂'); return; }
  const list = Fr.cfgs();
  const dot = c => `<span style="display:inline-block;width:22px;height:22px;border-radius:50%;background:${c.hair};border:3px solid ${c.shirt};vertical-align:middle;margin-right:6px"></span>`;
  const render = card => {
    card.querySelector('.mbody').innerHTML = `<p>Wie viele Freundinnen möchtest du auf dem Hof haben? Wenn ihr euch trefft, sagt ihr Hallo – und du kannst sie fragen, ob ihr <b>was trinken</b> oder <b>ausreiten</b> geht! 💕</p>
      <div class="field"><label>Anzahl</label><div class="ch">${[0, 1, 2, 3, 4, 5].map(k => `<button class="chc ${k === list.length ? 'on' : ''}" data-n="${k}">${k}</button>`).join('')}</div></div>
      ${list.map((c, i) => `<div class="shoprow"><span>${dot(c.char)}<b>${c.name}</b> <small>· Pferd: ${c.horse.name}</small></span><button class="btn small" data-e="${i}">✏️ Aussehen & Name</button></div>`).join('') || '<p class="hint">Keine Freundinnen – auf dem Hof ist es dann ruhiger.</p>'}`;
    card.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const k = +b.dataset.n; while (list.length < k) list.push(Fr.newFriendCfg(list.length)); list.length = k; UI.sfx('click'); render(card); });
    card.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { UI.closeModal(); Fr.editFriend(+b.dataset.e); });
  };
  UI.modal({ title: '👭 Meine Freundinnen', wide: true, onOpen: render, buttons: [{ label: 'Fertig ✔', cls: 'pink', fn: () => { Fr.spawnFriends(); Game.save(); UI.toast(list.length ? `👭 ${list.map(c => c.name).join(', ')} ${list.length > 1 ? 'sind' : 'ist'} auf dem Hof!` : 'Okay, heute ohne Freundinnen.'); } }] });
};
Fr.editFriend = function (i) {
  const cfg = Fr.cfgs()[i]; const draft = { char: Object.assign({}, cfg.char), horse: Object.assign({}, cfg.horse), tack: Object.assign({}, TACK_DEFAULT), food: Game.p.food, friendName: cfg.name };
  $('hud').style.display = 'none';
  UI.showCreator(draft, res => {
    G.mode = 'play'; $('hud').style.display = 'block'; UI._actSig = '';
    if (res) { cfg.char = res.char; cfg.horse = res.horse; cfg.name = (res.friendName || cfg.name).trim() || cfg.name; Game.save(); UI.sfx('star'); }
    setTimeout(Fr.friendMenu, 100);
  }, Game.renderer, 'freundin');
};
Fr.greet = function (f) {
  const n = Game.p.name; f.state = 'meet'; f.meetT = 30; f.saidHi = false; f.greetCd = 100; f.target = null; UI._actSig = '';
  const champ = Fr.isChamp() && Math.random() < 0.4;
  Fr.say(f.p, f.cfg.name, champ ? `Hi ${n}! 👋 Da ist ja die beste Springreiterin vom Hof! 🏆` : pick([`Hi ${n}! 👋`, `Hallo ${n}! 👋😊`, `Hey ${n}! Schön, dich zu sehen! 👋`]), '#9b5cff');
};
Fr.FRIEND_ANSWERS = ['Mir geht\'s super! Ich war heute schon bei {h} 🐴', 'Gut! Und dir? Ich hab so Lust zu reiten! 😄', 'Richtig gut! {h} hat mich heute angestupst, so süß! 🥰', 'Super! Ich hab dich vorhin reiten sehen – voll toll! 🤩', 'Prima! Ich hab gerade die Hofhunde gestreichelt 🐕'];
Fr.friendActions = function (add, pp) {
  const ride = Game.player.mode === 'ride';
  Fr.friends.forEach(f => {
    const n = f.cfg.name, q = f.p.group.position, d = dist2(pp.x, pp.z, q.x, q.z);
    if (f.state === 'ride') { if (ride) add('👋', `Ausritt mit ${n} beenden`, () => Fr.endRide(f)); return; }
    if (f.state === 'waitRide' || f.state === 'busy' || f.state === 'drink') return;
    if (d > (ride ? 6 : 4.5)) return;
    if (!f.saidHi) add('👋', `„Hii ${n}, wie geht's?“`, () => {
      f.saidHi = true; f.state = f.state === 'follow' ? 'follow' : 'meet'; f.meetT = 30; Fr.meSay(`Hiii ${n}, wie geht's? 😊`); UI._actSig = '';
      setTimeout(() => Fr.say(f.p, n, pick(Fr.FRIEND_ANSWERS).replace('{h}', f.cfg.horse.name), '#9b5cff'), 1800);
    }, 'pink');
    if (!ride) add('🧃', `${n} fragen: Was trinken gehen?`, () => Fr.drinkInvite(f));
    add('🐴', `${n} fragen: Zusammen ausreiten?`, () => Fr.rideInvite(f));
    if (!ride) { if (f.state === 'follow') add('👋', `Tschüss ${n}!`, () => { f.state = 'walk'; f.plan = null; Fr.meSay(`Tschüss ${n}! Bis später! 👋`); setTimeout(() => Fr.say(f.p, n, 'Tschüss! Bis später! 💕', '#9b5cff'), 1200); UI._actSig = ''; });
      else add('🚶‍♀️', `${n}: Komm mit!`, () => { f.state = 'follow'; f.plan = null; Fr.say(f.p, n, 'Klar, ich komm mit! 😊', '#9b5cff'); UI._actSig = ''; });
      add('🤗', `${n} umarmen`, () => { Game.hearts(f.p); UI.sfx('ok'); Fr.say(f.p, n, pick(['Aww, du bist die Beste! 💕', 'Hihi! 🤗💖', 'Beste Freundinnen für immer! 💖']), '#9b5cff'); }); }
  });
};
Fr.drinkInvite = function (f) {
  const n = f.cfg.name; Fr.meSay(`${n}, wollen wir zusammen was trinken gehen? 🧃`); f.state = 'follow'; f.plan = 'drink'; UI._actSig = '';
  setTimeout(() => Fr.say(f.p, n, pick(['Au ja! Ich hab voll Durst! 🧃', 'Ja, gerne! Ab ins Reiterstübchen! ☕']), '#9b5cff'), 1500);
  Game.freeGoal = { p: World.P.bar1.clone(), t: `☕ Mit ${n} ins Reiterstübchen`, id: 'trinken' };
};
Fr.drinkTogether = function (f) {
  const n = f.cfg.name; f.plan = null; Game.freeGoal = null; f.state = 'drink'; f.drinkT = 14;
  UI.modal({
    title: `☕ Reiterstübchen – mit ${n}`, html: `<p>Ihr setzt euch zusammen an einen Tisch. Was möchtest du trinken?</p><div class="items">${DATA.drinks.map((d, i) => `<button class="item" data-d="${i}"><span>${d.icon}</span>${d.name}</button>`).join('')}</div>`,
    buttons: [{ label: 'Doch nichts', cls: 'gray', fn: () => { f.state = 'walk'; } }],
    onOpen: card => card.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
      const d = DATA.drinks[+b.dataset.d], fd = pick(DATA.drinks); UI.closeModal(); Game.drink(d);
      const cup = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.12, 10), stdMat(pick(['#ff5fa2', '#ffffff', '#3fa9ff'])), cup); cup.position.y = -0.06; f.p.setHand(cup);
      const q = f.p.group.position, pp = Game.player.pos; f.p.group.rotation.y = Math.atan2(pp.x - q.x, pp.z - q.z);
      setTimeout(() => Fr.say(f.p, n, `Ich nehm ${fd.name} ${fd.icon}! Prost! 🥂`, '#9b5cff'), 800);
      setTimeout(() => Fr.meSay(pick(['Prost! Das ist so gemütlich hier! 😊', 'Prost! Mmmh, lecker! 😋'])), 3500);
      setTimeout(() => Fr.say(f.p, n, pick([`Weißt du was? ${f.cfg.horse.name} hat heute ein Leckerli aus meiner Tasche geklaut! 😂`, 'Wollen wir morgen wieder zusammen was machen? 💕', `Dein ${Game.horse.look.name} ist echt so hübsch! 😍`, 'Das ist der beste Reiterhof der Welt! 🌈']), '#9b5cff'), 7000);
      const key = 'drink_' + n; if (!Game.f[key]) { Game.f[key] = true; setTimeout(() => Game.stars(1, `Gemütlich was trinken mit ${n} 💕`), 9000); }
    }),
  });
};
Fr.rideInvite = function (f) {
  const n = f.cfg.name, hn = f.cfg.horse.name; Fr.meSay(`${n}, wollen wir zusammen ausreiten? 🐴`); UI._actSig = '';
  if (Game.player.mode === 'ride') {
    f.state = 'busy'; setTimeout(() => Fr.say(f.p, n, `Juhu! Ich hol schnell ${hn}! 🐴`, '#9b5cff'), 1400);
    setTimeout(() => { if (Game.player.mode !== 'ride') { f.state = 'walk'; return; } const h = Game.horse; Fr.mountFriend(f, V(h.pos.x - Math.sin(h.heading) * 7, h.pos.z - Math.cos(h.heading) * 7)); f.state = 'ride'; Fr.say(f.p, n, 'Da bin ich! Los geht\'s! 🌲', '#9b5cff'); UI._actSig = ''; }, 4500);
    return;
  }
  f.state = 'busy';
  setTimeout(() => Fr.say(f.p, n, `Super Idee! Mach ${Game.horse.look.name} fertig – ich warte mit ${hn} am Treffpunkt am Wald! 🌲`, '#9b5cff'), 1400);
  setTimeout(() => { const t = World.P.treff; Fr.mountFriend(f, V(t.x + 3, t.z + 3)); f.horse.heading = Math.PI; f.state = 'waitRide'; UI._actSig = ''; }, 5000);
  if (!Game.pending().length) Fr.sign('ausritt');
  Game.applyPhase(); setTimeout(() => UI.toast(`🐴 Mach ${Game.horse.look.name} fertig zum Reiten – ${n} wartet am Treffpunkt am Wald!`, 5000), 2600);
};
Fr.mountFriend = function (f, pos) {
  if (!f.horse) { const h = new Horse(f.cfg.horse, randomTack()); h.setGear({ saddle: true, bridle: true, pad: true }); Game.scene.add(h.group); f.horse = h; }
  f.horse.pos.set(pos.x, World.groundY(pos.x, pos.z), pos.z); f.horse.group.visible = true; if (f.p.group.parent === Game.scene) mount(f.p, f.horse);
};
Fr.endRide = function (f, silent) {
  const n = f.cfg.name, h = f.horse; if (!h) { f.state = 'walk'; return; }
  dismount(f.p, h, Game.scene); const q = h.pos; f.p.group.position.set(q.x + 1.5, 0, q.z); f.p.setHelmet(false);
  h.dispose(); f.horse = null; f.state = 'walk'; f.greetCd = 60; UI._actSig = '';
  if (silent) return;
  Fr.say(f.p, n, pick(['Das war ein super Ausritt! Bis später! 💕', 'Danke, das war sooo schön! 🥰']), '#9b5cff');
  const key = 'ride_' + n; if (!Game.f[key]) { Game.f[key] = true; Game.stars(2, `Ausritt mit ${n} – so schön! 🌲💕`); }
};
Fr.friendUpdate = function (dt) {
  const pl = Game.player, pp = pl.mode === 'ride' ? Game.horse.pos : pl.pos, play = G.mode === 'play' && !UI.modalOpen;
  Fr.friends.forEach(f => {
    const q = f.p.group.position, d = dist2(pp.x, pp.z, q.x, q.z); f.greetCd -= dt;
    if (f.state === 'ride') {
      const fh = f.horse, h = Game.horse;
      if (pl.mode !== 'ride') { Fr.endRide(f); return; }
      const fx = Math.sin(h.heading), fz = Math.cos(h.heading), tx = h.pos.x - fx * 3.4 + fz * 2.0, tz = h.pos.z - fz * 3.4 - fx * 2.0;
      const dx = tx - fh.pos.x, dz = tz - fh.pos.z, dd = Math.hypot(dx, dz);
      if (dd > 35) { fh.pos.set(tx, 0, tz); fh.heading = h.heading; }
      const sp = dd > 0.6 ? Math.min(9, dd * 1.8 + Game.ride.speed * 0.6) : Game.ride.speed;
      if (sp > 0.2) { const hd = dd > 1.5 ? Math.atan2(dx, dz) : h.heading; fh.heading += angDiff(fh.heading, hd) * Math.min(1, dt * 4); fh.pos.x += Math.sin(fh.heading) * sp * dt; fh.pos.z += Math.cos(fh.heading) * sp * dt; World.collide(fh.pos, 0.8 * fh.S); }
      fh.pos.y += (World.groundY(fh.pos.x, fh.pos.z) - fh.pos.y) * Math.min(1, dt * 8);
      fh.speed = sp; fh.gait = sp > 5.6 ? 'galopp' : sp > 2.6 ? 'trab' : 'schritt';
      if (h.jumpT >= 0 && fh.jumpT < 0 && !f.jumpCopy) { f.jumpCopy = true; setTimeout(() => { if (f.horse) f.horse.startJump(0.9); f.jumpCopy = false; }, 350); }
      fh.update(dt); f.p.update(dt);
      f.chatT -= dt; if (f.chatT <= 0 && play) { f.chatT = rand(25, 45); Fr.say(f.p, f.cfg.name, Game.ride.gait === 'galopp' ? pick(['Juhuuu! 🏇💨', 'Schneller, schneller! 😆']) : pick(['Guck mal, wie schön es hier ist! 🌲', `${f.cfg.horse.name} mag dein Pferd, glaube ich 😄`, 'Wollen wir mal galoppieren? ⚡', 'Ich liebe Ausreiten mit dir! 💕', 'Hörst du die Vögel? 🐦']), '#9b5cff'); }
      return;
    }
    if (f.state === 'waitRide') {
      const fh = f.horse; fh.speed = 0; fh.update(dt); f.p.update(dt); f.waitT = (f.waitT || 0) + dt;
      if (f.waitT > 600 || Game.p.phase === 'abend') { f.waitT = 0; Fr.endRide(f, true); return; }
      if (pl.mode === 'ride' && dist2(Game.horse.pos.x, Game.horse.pos.z, fh.pos.x, fh.pos.z) < 12) { f.state = 'ride'; f.chatT = 12; Fr.say(f.p, f.cfg.name, 'Da bist du ja! Los geht\'s! 🌲', '#9b5cff'); UI._actSig = ''; }
      return;
    }
    if (f.state === 'drink') { f.drinkT -= dt; f.p.anim = f.drinkT < 11 && f.drinkT > 4 ? 'drink' : 'idle'; if (f.drinkT <= 0) { f.p.setHand(null); f.state = 'walk'; f.wait = 3; } f.p.update(dt); return; }
    if (f.state === 'busy') { f.p.anim = 'idle'; f.p.update(dt); return; }
    if (f.state === 'follow') {
      if (f.state === 'follow' && f.plan === 'drink' && dist2(pl.pos.x, pl.pos.z, World.P.bar1.x, World.P.bar1.z) < 3.5 && d < 8 && play) { Fr.drinkTogether(f); return; }
      const ry = pl.person.group.rotation.y, tx = pp.x - Math.sin(ry) * 1.6 + Math.cos(ry) * 1.1, tz = pp.z - Math.cos(ry) * 1.6 - Math.sin(ry) * 1.1;
      const dx = tx - q.x, dz = tz - q.z, dd = Math.hypot(dx, dz);
      if (dd > 16) { q.set(tx, 0, tz); } // hängt fest oder zu weit weg: schnell hinterher
      if (dd > 0.4) { const sp = Math.min(6, dd * 2.4); q.x += dx / dd * sp * dt; q.z += dz / dd * sp * dt; f.p.group.rotation.y += angDiff(f.p.group.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 8); f.p.anim = 'walk'; f.p.speed = sp; World.collide(q, 0.3); }
      else { f.p.anim = 'idle'; f.p.group.rotation.y += angDiff(f.p.group.rotation.y, Math.atan2(pp.x - q.x, pp.z - q.z)) * Math.min(1, dt * 5); }
      q.y = World.groundY(q.x, q.z); f.p.update(dt); return;
    }
    if (d > 110) return;
    if (f.state === 'meet') {
      f.meetT -= dt; f.p.anim = 'idle'; f.p.group.rotation.y += angDiff(f.p.group.rotation.y, Math.atan2(pp.x - q.x, pp.z - q.z)) * Math.min(1, dt * 5);
      if (d > 10 || f.meetT <= 0) { f.state = 'walk'; f.wait = 2; UI._actSig = ''; }
      f.p.update(dt); return;
    }
    // Herumspazieren
    if (play && d < 5.5 && f.greetCd <= 0 && !Tasks.cur && pl.mode !== 'sit') { Fr.greet(f); f.p.update(dt); return; }
    if (f.wait > 0) { f.wait -= dt; f.p.anim = 'idle'; }
    else { if (!f.target) f.target = pick(FRIEND_SPOTS).clone().add(V(rand(-2, 2), rand(-2, 2)));
      const dx = f.target.x - q.x, dz = f.target.z - q.z, dd = Math.hypot(dx, dz);
      if (dd < 0.5) { f.target = null; f.wait = rand(3, 10); } else { const hd = Math.atan2(dx, dz); f.p.group.rotation.y += angDiff(f.p.group.rotation.y, hd) * Math.min(1, dt * 5); q.x += Math.sin(hd) * 1.4 * dt; q.z += Math.cos(hd) * 1.4 * dt; f.p.anim = 'walk'; f.p.speed = 1.4; World.collide(q, 0.3); } }
    f.p.update(dt);
  });
};
Fr.friendGoal = function () {
  const pl = Game.player; const w = Fr.friends.find(f => f.state === 'waitRide');
  if (w && pl.mode === 'ride' && !Game.lesson) return { p: w.horse.pos, t: `${w.cfg.name} wartet am Treffpunkt am Wald auf dich! 🌲` };
  const r = Fr.friends.find(f => f.state === 'ride'); if (r && !Game.rideAct) return { p: null, t: `Du reitest mit ${r.cfg.name} aus! 🌲💕 Reite, wohin du willst` };
  return null;
};

// ======================================================================
// ===================== 4) Zwei Hofhunde =====================
// ======================================================================
Fr.hut = V(-15, 22);
function makeDog(look) {
  const g = new THREE.Group(); const fm = stdMat(look.fur, { roughness: 0.95 }), f2 = stdMat(look.fur2, { roughness: 0.95 }), dark = stdMat('#1d1b20', { roughness: 0.4 });
  const body = new THREE.Group(); body.position.y = 0.44; g.add(body);
  const torso = mesh(new THREE.CapsuleGeometry(0.17, 0.42, 4, 10), fm, body); torso.rotation.x = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.15, 10, 8), f2, body, 0, -0.05, 0.2).scale.set(0.95, 0.9, 1.3);
  const head = new THREE.Group(); head.position.set(0, 0.2, 0.36); body.add(head);
  mesh(new THREE.SphereGeometry(0.145, 12, 10), fm, head);
  mesh(new THREE.BoxGeometry(0.13, 0.1, 0.17), f2, head, 0, -0.045, 0.14);
  mesh(new THREE.SphereGeometry(0.036, 8, 6), dark, head, 0, -0.01, 0.235);
  for (const s of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.024, 8, 6), dark, head, s * 0.065, 0.045, 0.115);
    if (look.ears === 'up') { const e = mesh(new THREE.ConeGeometry(0.05, 0.13, 6), fm, head, s * 0.08, 0.15, -0.01); e.rotation.z = -s * 0.25; }
    else { const e = mesh(new THREE.BoxGeometry(0.05, 0.17, 0.09), look.earCol ? stdMat(look.earCol) : fm, head, s * 0.135, 0.0, -0.01); e.rotation.z = s * 0.18; }
  }
  const tongue = mesh(new THREE.BoxGeometry(0.05, 0.012, 0.07), stdMat('#ff7a9a'), head, 0, -0.1, 0.19);
  const collar = mesh(new THREE.TorusGeometry(0.115, 0.022, 6, 16), stdMat(look.collar), head, 0, -0.06, -0.08); collar.rotation.x = Math.PI / 2 - 0.3;
  const tag = mesh(new THREE.SphereGeometry(0.025, 6, 5), stdMat('#ffd23f', { metalness: 0.7, roughness: 0.3 }), head, 0, -0.17, 0.02);
  const legs = [];
  for (const [x, z] of [[0.09, 0.2], [-0.09, 0.2], [0.09, -0.2], [-0.09, -0.2]]) {
    const piv = new THREE.Group(); piv.position.set(x, -0.04, z); body.add(piv);
    mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.38, 7), fm, piv, 0, -0.19, 0);
    mesh(new THREE.SphereGeometry(0.048, 7, 6), f2, piv, 0, -0.38, 0.02).scale.set(1, 0.6, 1.3); legs.push(piv);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.08, -0.33); body.add(tail);
  const tm = mesh(new THREE.CylinderGeometry(0.022, 0.04, 0.3, 6), look.tailTip ? f2 : fm, tail, 0, 0.15, 0); tail.rotation.x = -0.9;
  g.scale.setScalar(look.size || 1);
  return { group: g, body, head, legs, tail, tongue, tag, ph: Math.random() * 6, speed: 0, anim: 'stand', t: Math.random() * 9 };
}
function updateDogModel(d, dt) {
  d.t += dt; const run = d.speed > 0.25; d.ph += dt * (4 + d.speed * 3.2);
  const amp = Math.min(0.75, 0.25 + d.speed * 0.12), sit = d.anim === 'sit', lie = d.anim === 'lie';
  d.legs.forEach((l, i) => { const diag = (i === 0 || i === 3) ? 0 : Math.PI; const tgt = run ? Math.sin(d.ph + diag) * amp : (sit && i > 1) ? -1.3 : lie ? (i < 2 ? -1.45 : -1.5) : 0; l.rotation.x += (tgt - l.rotation.x) * Math.min(1, dt * 14); });
  const by = lie ? 0.12 : sit ? 0.36 : 0.44 + (run ? Math.abs(Math.sin(d.ph)) * 0.035 : 0), brx = sit ? -0.5 : 0;
  d.body.position.y += (by - d.body.position.y) * Math.min(1, dt * 10); d.body.rotation.x += (brx - d.body.rotation.x) * Math.min(1, dt * 8);
  d.head.rotation.x = (sit ? 0.45 : 0) + Math.sin(d.t * 1.3) * 0.06 + (d.sniff ? 0.6 : 0);
  d.tail.rotation.z = Math.sin(d.t * (d.happy ? 16 : 7)) * (d.happy ? 0.7 : 0.3);
  d.tongue.visible = run || d.happy;
}
Fr.DOGS = [
  { name: 'Bruno', look: { fur: '#d9a14a', fur2: '#f0d09a', ears: 'down', collar: '#ff5fa2', size: 1.12, tailTip: false } },
  { name: 'Wuschel', look: { fur: '#26232a', fur2: '#ffffff', ears: 'up', collar: '#3fa9ff', size: 0.95, tailTip: true } },
];
Fr.buildHut = function () {
  const g = new THREE.Group(); g.position.copy(Fr.hut); g.rotation.y = Math.PI; Game.scene.add(g);
  const wood = stdMat('#c0703a', { map: TEX.planks }), roof = stdMat('#b0407a');
  const w = 1.6, d = 1.3, hgt = 1.0;
  for (const [x, z, sx, sz] of [[0, -d / 2, w, 0.08], [-w / 2, 0, 0.08, d], [w / 2, 0, 0.08, d]]) bx(sx, hgt, sz, wood, x, hgt / 2, z, g);
  bx(0.45, hgt, 0.08, wood, -w / 2 + 0.22, hgt / 2, d / 2, g); bx(0.45, hgt, 0.08, wood, w / 2 - 0.22, hgt / 2, d / 2, g); bx(0.7, 0.28, 0.08, wood, 0, hgt - 0.14, d / 2, g);
  for (const s of [-1, 1]) { const r = bx(w * 0.62, 0.07, d + 0.3, roof, s * w * 0.27, hgt + 0.32, 0, g); r.rotation.z = -s * 0.7; }
  const sign = makeSign('🐕 Bruno & Wuschel', { posts: false, y: 0, w: 1.5, h: 0.32, border: '#ff5fa2' }); sign.position.set(0, hgt + 0.15, d / 2 + 0.06); g.add(sign); Fr.hutSign = sign; Fr.hutG = g;
  const bowl = mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.1, 14), stdMat('#ff5fa2'), Game.scene, Fr.hut.x + 1.4, 0.05, Fr.hut.z + 1.4); mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 12), stdMat('#7a4a24'), bowl, 0, 0.04, 0);
  const bowl2 = mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.1, 14), stdMat('#3fa9ff'), Game.scene, Fr.hut.x + 1.9, 0.05, Fr.hut.z + 0.9); mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 12), stdMat('#8fd8ff', { roughness: 0.1 }), bowl2, 0, 0.045, 0);
  addCol(Fr.hut.x - 0.85, Fr.hut.z - 0.7, Fr.hut.x + 0.85, Fr.hut.z + 0.7);
};
Fr.renameHutSign = function () {
  if (!Fr.hutG) return; Fr.hutG.remove(Fr.hutSign); const s = makeSign(`🐕 ${Fr.dogs.map(d => d.name).join(' & ')}`, { posts: false, y: 0, w: 1.5, h: 0.32, border: '#ff5fa2' }); s.position.set(0, 1.15, 0.71); Fr.hutG.add(s); Fr.hutSign = s;
};
Fr.spawnDogs = function () {
  if (Fr.dogs.length) return; const names = (Game.p && Game.p.dogNames) || [];
  Fr.DOGS.forEach((D, i) => {
    const m = makeDog(D.look); Game.scene.add(m.group); const home = Fr.hut.clone().add(V(i ? 2.2 : -2.2, 1.8));
    m.group.position.copy(home); Fr.dogs.push({ m, name: names[i] || D.name, home, state: 'home', target: null, wait: rand(2, 6), heading: 0, i, barkT: rand(10, 30) });
  });
  Fr.leash = Fr.dogs.map(() => { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0), V(0, 0), V(0, 0)]), new THREE.LineBasicMaterial({ color: '#ff5fa2' })); l.visible = false; l.frustumCulled = false; Game.scene.add(l); return l; });
  Fr.renameHutSign();
};
Fr.dogActions = function (add, near, pp) {
  const ride = Game.player.mode === 'ride'; const leashed = Fr.dogs.filter(d => d.state === 'leash' || d.state === 'fetch');
  if (leashed.length && !ride) {
    add('🎾', 'Stöckchen werfen', () => Fr.throwStick(), 'pink');
    leashed.forEach(d => { if (dist2(pp.x, pp.z, d.m.group.position.x, d.m.group.position.z) < 3) add('💖', `${d.name} streicheln`, () => Fr.petDog(d)); });
    if (near(Fr.hut, 7)) add('🏠', leashed.length > 1 ? 'Hunde zurück zur Hütte bringen' : `${leashed[0].name} zurück zur Hütte bringen`, () => Fr.dogsHome(), 'pink');
  }
  if (ride) return;
  Fr.dogs.forEach(d => {
    if (d.state === 'leash' || d.state === 'fetch') return;
    const q = d.m.group.position; if (dist2(pp.x, pp.z, q.x, q.z) > 3.2) return;
    add('🦮', `${d.name} an die Leine nehmen`, () => { d.state = 'leash'; d.target = null; UI.sfx('ok'); NPC.say(d.m.head, `${d.name}: Wuff wuff! 🐶💕`, 3); d.happy = 3; UI._actSig = ''; if (!Game.f.dogTip) { Game.f.dogTip = true; UI.toast(`🦮 ${d.name} ist an der Leine! Geh spazieren – auf den Wiesen kannst du Stöckchen werfen 🎾`, 5000); } }, 'pink');
    add('💖', `${d.name} streicheln`, () => Fr.petDog(d));
    if (near(Fr.hut, 6)) add('✏️', `${d.name} einen Namen geben`, () => Fr.renameDog(d));
  });
};
Fr.petDog = function (d) { d.happy = 4; d.anim = 'sit'; d.sitT = 3; Game.hearts(d.m); UI.sfx('ok'); NPC.say(d.m.head, `${d.name}: ${pick(['Wuff! 🐶💕', '*schleck* 👅', 'Wuuuff! 🥰', '*wedel wedel* 🐾'])}`, 3); if (!Game.f['pet_' + d.i]) { Game.f['pet_' + d.i] = true; Game.stars(1, `${d.name} hat dich ganz doll lieb! 🐕💕`); } };
Fr.renameDog = function (d) {
  UI.modal({ title: `✏️ Wie soll der Hund heißen?`, html: `<div class="field"><input id="dogname" maxlength="14" value="${d.name}" /></div>`, buttons: [{ label: 'Fertig ✔', cls: 'pink', fn: () => { const v = ($('dogname').value || '').trim(); if (v) { d.name = v; const p = Game.p; p.dogNames = Fr.dogs.map(x => x.name); Fr.renameHutSign(); Game.save(); UI.toast(`🐕 Hallo ${v}!`); } } }, { label: 'Abbrechen', cls: 'gray' }] });
};
Fr.dogsHome = function () {
  Fr.dogs.forEach(d => { if (d.state === 'leash' || d.state === 'fetch') { d.state = 'home'; d.target = d.home.clone(); d.wait = 0; } }); Fr.dropStick();
  UI.sfx('ok'); UI._actSig = '';
  if (Fr.walkDist > 120 && !Game.f.dogWalk) { Game.f.dogWalk = true; Game.stars(2, 'Was für ein toller Spaziergang! Die Hunde sind glücklich 🐕🐕'); } else UI.toast('🏠 Die Hunde sind wieder an ihrer Hütte. Wuff!');
  Fr.walkDist = 0;
};
Fr.throwStick = function () {
  const pp = Game.player.pos, ry = Game.player.person.group.rotation.y; Fr.dropStick();
  const end = V(pp.x + Math.sin(ry) * rand(8, 12), pp.z + Math.cos(ry) * rand(8, 12)); World.collide(end, 0.3);
  const st = mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.55, 5), stdMat('#8b5a2b'), Game.scene, pp.x, 1.3, pp.z); st.rotation.z = Math.PI / 2;
  Fr.stick = { m: st, from: pp.clone().setY(1.3), to: end, t: 0, land: false, dog: null };
  Game.player.person.anim = 'rub'; UI.sfx('click'); UI._actSig = '';
};
Fr.dropStick = function () { if (Fr.stick) { if (Fr.stick.m.parent) Fr.stick.m.parent.remove(Fr.stick.m); Fr.stick = null; } };
Fr.dogUpdate = function (dt) {
  const pl = Game.player, ride = pl.mode === 'ride', lead = ride ? Game.horse : null, pp = ride ? Game.horse.pos : pl.pos;
  const ry = ride ? Game.horse.heading : pl.person.group.rotation.y;
  // Stöckchen fliegt
  const S = Fr.stick;
  if (S && !S.land) { S.t += dt / 0.8; const k = Math.min(1, S.t); S.m.position.set(lerp(S.from.x, S.to.x, k), lerp(S.from.y, 0.08, k) + Math.sin(k * Math.PI) * 2.2, lerp(S.from.z, S.to.z, k)); S.m.rotation.y += dt * 12; if (k >= 1) { S.land = true; S.m.rotation.set(0, rand(0, 3), Math.PI / 2); S.m.position.y = 0.05; const ds = Fr.dogs.filter(d => d.state === 'leash'); if (ds.length) { const d = pick(ds); d.state = 'fetch'; S.dog = d; d.fetch = 'go'; NPC.say(d.m.head, `${d.name}: Wuff! 🐾`, 2); } } }
  let moved = 0;
  Fr.dogs.forEach((d, i) => {
    const q = d.m.group.position; let tx = null, tz = null, maxSp = 5, stopD = 0.35;
    if (d.happy > 0) d.happy -= dt; if (d.sitT > 0) { d.sitT -= dt; if (d.sitT <= 0) d.anim = 'stand'; }
    if (d.state === 'leash') {
      const side = i ? 1 : -1; tx = pp.x - Math.sin(ry) * (ride ? 2.4 : 1.2) + Math.cos(ry) * side * (ride ? 1.8 : 0.9); tz = pp.z - Math.cos(ry) * (ride ? 2.4 : 1.2) - Math.sin(ry) * side * (ride ? 1.8 : 0.9);
      maxSp = ride ? 9 : 6.5; if (dist2(q.x, q.z, tx, tz) > 30) q.set(tx, 0, tz);
    } else if (d.state === 'fetch' && S) {
      if (d.fetch === 'go') { if (!S.land) { tx = S.to.x; tz = S.to.z; } else { tx = S.m.position.x; tz = S.m.position.z; if (dist2(q.x, q.z, tx, tz) < 0.6) { d.fetch = 'back'; S.m.parent.remove(S.m); d.m.head.add(S.m); S.m.position.set(0, -0.06, 0.24); S.m.rotation.set(0, 0, Math.PI / 2); } } maxSp = 8; stopD = 0.2; }
      else { tx = pp.x + Math.sin(ry) * 1.3; tz = pp.z + Math.cos(ry) * 1.3; maxSp = 7; if (dist2(q.x, q.z, tx, tz) < 0.8) { Fr.dropStick(); d.state = 'leash'; d.happy = 4; d.anim = 'sit'; d.sitT = 2; NPC.say(d.m.head, `${d.name}: Nochmal! Nochmal! 🐶🎾`, 3); if (!Game.f.dogFetch) { Game.f.dogFetch = true; Game.stars(1, `${d.name} hat das Stöckchen zurückgebracht! 🎾`); } UI._actSig = ''; } }
    } else if (d.state === 'fetch') d.state = 'leash';
    else { // an der Hütte
      if (d.target) { tx = d.target.x; tz = d.target.z; maxSp = 2.2; if (dist2(q.x, q.z, tx, tz) < 0.4) { d.target = null; d.wait = rand(4, 12); d.anim = Math.random() < 0.5 ? 'lie' : 'sit'; } }
      else { d.wait -= dt; if (d.wait <= 0) { d.anim = 'stand'; d.target = d.home.clone().add(V(rand(-3, 3), rand(-2.5, 3))); } }
      const dp = dist2(q.x, q.z, pl.pos.x, pl.pos.z); if (dp < 5 && !ride) { d.happy = Math.max(d.happy, 0.5); if (!d.target) d.m.group.rotation.y += angDiff(d.m.group.rotation.y, Math.atan2(pl.pos.x - q.x, pl.pos.z - q.z)) * Math.min(1, dt * 4); }
      d.barkT -= dt; if (d.barkT <= 0) { d.barkT = rand(25, 60); if (dp < 18) NPC.say(d.m.head, `${d.name}: Wuff! 🐶`, 2); }
    }
    if (tx != null) {
      const dx = tx - q.x, dz = tz - q.z, dd = Math.hypot(dx, dz);
      if (dd > stopD) { const sp = Math.min(maxSp, dd * 3); q.x += dx / dd * sp * dt; q.z += dz / dd * sp * dt; d.m.group.rotation.y += angDiff(d.m.group.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 8); d.m.speed = sp; if (d.anim !== 'stand' && sp > 0.6) d.anim = 'stand'; World.collide(q, 0.25); }
      else { d.m.speed = 0; if (d.state === 'leash') { d.m.group.rotation.y += angDiff(d.m.group.rotation.y, ry) * Math.min(1, dt * 3); d.idleT = (d.idleT || 0) + dt; d.m.sniff = d.idleT > 3 && d.idleT % 9 < 3; } }
      if (dd > stopD) d.idleT = 0;
    } else d.m.speed = 0;
    q.y = World.groundY(q.x, q.z); updateDogModel(d.m, dt);
    // Leine
    const L = Fr.leash[i]; L.visible = (d.state === 'leash' || d.state === 'fetch' && d.fetch !== 'go') && !ride;
    if (L.visible) { const a = d.m.tag.getWorldPosition(_v1), b = pl.person.arms[0].hand.getWorldPosition(_v2); const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= 0.3; L.geometry.setFromPoints([a.clone(), mid, b.clone()]); }
    if (d.state === 'leash') moved = 1;
  });
  if (moved) { const lp = Fr.lastP || pp.clone(); Fr.walkDist = (Fr.walkDist || 0) + Math.min(2, dist2(lp.x, lp.z, pp.x, pp.z)); Fr.lastP = pp.clone(); if (Fr.walkDist > 120 && !Game.f.dogWalk && !Fr.walkMsg) { Fr.walkMsg = true; UI.toast('🐕🐕 Die Hunde sind schon richtig müde vom Laufen! Bring sie zurück zur Hütte 🏠', 5000); } } else Fr.lastP = null;
};
Fr.resetDogs = function () { Fr.dropStick(); Fr.dogs.forEach(d => { d.state = 'home'; d.target = null; d.m.group.position.copy(d.home); }); (Fr.leash || []).forEach(l => l.visible = false); };

// ======================================================================
// ===================== 5) Pferd mitten im Spiel ändern =====================
// ======================================================================
Fr.editHorse = function () {
  if (G.mode !== 'play' || UI.modalOpen || Tasks.cur) { UI.toast('Mach erst fertig, was du gerade tust 🙂'); return; }
  if (Game.player.mode === 'ride') { UI.toast(`Steig erst ab, dann kannst du ${Game.horse.look.name} verändern 🐴`); return; }
  if (Adv.away()) { UI.toast(`${Game.horse.look.name} ist zu Hause auf dem Regenbogenhof 🌈`); return; }
  if (Game.script) { UI.toast('Warte kurz … 🐴'); return; }
  const p = Game.p; const draft = { char: Object.assign({}, p.char), horse: Object.assign({}, p.horse), tack: Object.assign({}, p.tack), food: p.food };
  $('hud').style.display = 'none';
  UI.showCreator(draft, res => {
    G.mode = 'play'; $('hud').style.display = 'block'; UI._actSig = '';
    if (!res) return;
    p.horse = res.horse; p.tack = res.tack; Game.refreshHorseTack(); if (Game.koppelW) Game.koppelW.h = Game.horse;
    World.setPlate(World.ownBox, '💖 ' + p.horse.name, true); Game.save(); UI.sfx('star'); Game.hearts(Game.horse);
    UI.toast(`✨ ${p.horse.name} sieht wunderschön aus!`);
  }, Game.renderer, 'pferd');
};

// ======================================================================
// ===================== Einbau ins Spiel =====================
// ======================================================================
Fr.initHud = function () {
  const hud = $('hud');
  const mk = (id, html, fn) => { let b = $(id); if (!b) { b = document.createElement('button'); b.id = id; b.className = 'hbtn'; hud.appendChild(b); } b.innerHTML = html; b.onclick = () => { UI.sfx('click'); fn(); }; return b; };
  mk('bHorse', '<span>🐴</span><b>Pferd</b>', Fr.editHorse);
  mk('bTeach', '<span>👩‍🏫</span><b>Stunde</b>', Fr.lessonMenu);
  if (!$('bFriends')) { const b = document.createElement('button'); b.className = 'pill btnp'; b.id = 'bFriends'; b.title = 'Freundinnen'; b.textContent = '👭'; b.onclick = () => { UI.sfx('click'); Fr.friendMenu(); }; $('bMap').before(b); }
  if (!$('tChamp')) { const s = document.createElement('span'); s.className = 'pill gold'; s.id = 'tChamp'; s.textContent = '🏆 Nr. 1'; s.title = 'Beste Springreiterin vom Hof'; s.style.cursor = 'pointer'; s.onclick = () => UI.toast(`🏆 Du bist die beste Springreiterin vom ${GAME_TITLE}! Turniersiege: ${Game.p.champ.wins}`); $('tStars').after(s); }
};
Fr.news = function () {
  const p = Game.p; if (p.news18) return; p.news18 = true; Game.save();
  UI.modal({
    title: '✨ Neu auf dem Regenbogenhof!', wide: true,
    html: `<p>👩‍🏫 <b>Stunde geben:</b> Unten links auf „Stunde“ tippen. Dann teilst du den Kindern im Stall die Ponys zu und hilfst beim Putzen, Satteln und Rausbringen!</p>
      <p>🏆 <b>Springturnier:</b> Spring 8 Hindernisse und werde die <b>beste Springreiterin vom Hof</b>!</p>
      <p>👭 <b>Freundinnen:</b> Oben auf 👭 tippen – du bestimmst, wie viele es gibt und wie sie aussehen. Sie sagen Hallo, und ihr könnt zusammen was trinken oder ausreiten!</p>
      <p>🐴 <b>Pferd ändern:</b> Unten links auf „Pferd“ – Farbe, Mähne, Ausrüstung, alles!</p>
      <p>🐕 <b>Zwei Hofhunde:</b> Bruno und Wuschel wohnen in der Hundehütte. In der 🎈 Freizeit: „Hunde ausführen“!</p>`,
    buttons: [{ label: '👭 Freundinnen aussuchen', cls: 'pink', fn: () => { setTimeout(Fr.friendMenu, 50); } }, { label: 'Los geht\'s!', cls: 'gray' }],
  });
};
Fr.update = function (dt) {
  if (!Game.p) return; const away = Adv.away();
  Fr.movers = Fr.movers.filter(m => { const fin = advMove(m, dt); if (fin && m.done) m.done(); return !fin; });
  if (away) { if (!Fr.wasAway) { Fr.wasAway = true; Fr.friends.forEach(f => { if (f.horse) Fr.endRide(f, true); f.state = 'walk'; f.plan = null; f.p.group.visible = false; }); Fr.resetDogs(); Fr.dogs.forEach(d => d.m.group.visible = false); } return; }
  if (Fr.wasAway) { Fr.wasAway = false; Fr.friends.forEach(f => f.p.group.visible = true); Fr.dogs.forEach(d => d.m.group.visible = true); }
  Fr.prepUpdate(dt); Fr.friendUpdate(dt); Fr.dogUpdate(dt);
  Fr.t -= dt;
  if (Fr.t <= 0) {
    Fr.t = 1;
    // Im Büro eingetragene Stunde: Kinder kommen in den Stall
    const pt = Game.pendingTeach(), hs = Game.hs;
    if (!Fr.prep && !Game.teach && pt.length && Game.p.phase === 'tag' && !Game.pending().length && hs.where !== 'ridden' && hs.where !== 'led' && Game.player.mode !== 'ride' && G.mode === 'play' && !UI.modalOpen) Fr.startPrep(DATA.activities.find(a => a.id === pt[0]), 3, true);
    // Kinder auf dem Hof bewundern die Springreiterin
    if (Fr.isChamp()) { Fr.champT = (Fr.champT || 30) - 1; if (Fr.champT <= 0) { const pp = Game.player.pos; const w = NPC.walkers.find(x => dist2(x.p.group.position.x, x.p.group.position.z, pp.x, pp.z) < 7); if (w) { Fr.champT = rand(60, 120); NPC.say(w.p.head, `${w.p.name}: ${pick([`Wow, da ist ${Game.p.name} – die beste Springreiterin vom Hof! 🏆`, `${Game.p.name}, kannst du mir mal zeigen, wie man so toll springt? 🤩`, `Ich will mal so gut springen wie ${Game.p.name}! 🏆`])}`, 4.5); } } }
  }
};

// Anschlüsse an das bestehende Spiel
{
  const _start = Game.start;
  Game.start = function (p, first) {
    Fr.cancelPrep(); Fr.movers = []; Fr.tur = null;
    _start(p, first);
    if (!Fr.hutG) Fr.buildHut();
    Fr.spawnDogs(); Fr.dogs.forEach((d, i) => d.name = (p.dogNames || [])[i] || Fr.DOGS[i].name); Fr.renameHutSign(); Fr.resetDogs();
    Fr.spawnFriends(); Fr.initHud();
    setTimeout(() => { if (G.mode === 'play' && !UI.modalOpen) Fr.news(); else setTimeout(() => { if (!UI.modalOpen) Fr.news(); }, 6000); }, first ? 8000 : 2500);
  };
  const _advUpd = Adv.update; Adv.update = function (dt, focus) { _advUpd(dt, focus); Fr.update(dt); };
  const _acts = Game.actions;
  Game.actions = function () {
    const A = _acts(); if (Adv.away() || !Game.p) return A;
    const B = []; const pl = Game.player, pp = pl.mode === 'ride' ? Game.horse.pos : pl.pos; const near = (v, r) => dist2(pp.x, pp.z, v.x, v.z) < r;
    const add = (icon, label, fn, cls) => B.push({ icon, label, fn, cls });
    if (pl.mode !== 'sit' && pl.mode !== 'watch') { if (pl.mode !== 'ride') Fr.prepActions(add, near, pp); Fr.friendActions(add, pp); Fr.dogActions(add, near, pp); }
    return B.concat(Fr.prep && Fr.prep.stable === 'ponystall' ? A.filter(x => !/am Halfter rausholen/.test(x.label)) : A);
  };
  const _goal = Game.goal;
  Game.goal = function () { if (!Adv.away() && Game.p) { const g = Fr.prepGoal() || (!Game.freeGoal && Fr.friendGoal()); if (g) return g; } return _goal(); };
  const _hud = Game.updateHUD;
  Game.updateHUD = function () {
    _hud(); const main = !Adv.away();
    ['bHorse', 'bTeach'].forEach(id => { const b = $(id); if (b) b.style.display = main ? '' : 'none'; });
    const c = $('tChamp'); if (c) { c.style.display = Fr.isChamp() ? '' : 'none'; c.textContent = `🏆 Nr. 1${Game.p.champ && Game.p.champ.wins > 1 ? ' ×' + Game.p.champ.wins : ''}`; }
  };
  const _updAct = Game.updateActivity;
  Game.updateActivity = function (dt) { if (Game.rideAct === 'springturnier' && !Game.p.d.done.springturnier) return Fr.updTurnier(dt); return _updAct(dt); };
  const _finishSolo = Game.finishSolo;
  Game.finishSolo = function () { if (Game.rideAct === 'springturnier') { const T = Fr.tur; if (T && T.jumps >= 3) return Fr.turnierEnd(); UI.toast(`🏆 Spring erst mindestens 3 Hindernisse! (noch ${Fr.TUR_N - (T ? T.jumps : 0)} bis zum Ziel)`); return; } return _finishSolo(); };
  const _endDay = Game.endDay; Game.endDay = function () { Fr.cancelPrep(); Fr.friends.forEach(f => { if (f.horse) Fr.endRide(f, true); f.state = 'walk'; }); Fr.resetDogs(); return _endDay(); };
  const _dismount = Game.dismount; Game.dismount = function () { const r = _dismount.apply(this, arguments); if (Fr.tur && Game.rideAct !== 'springturnier') Fr.tur = null; return r; };
}
