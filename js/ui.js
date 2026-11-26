'use strict';
// ===== Menüs, Anmeldung, Figur-Editor, Anzeigen =====
const UI = {};
const $ = id => document.getElementById(id);
const SAVE_KEY = 'regenbogenhof_spielstaende_v1'; // NIE ändern – sonst sind alle Spielstände weg
const LAST_KEY = 'regenbogenhof_zuletzt_v1';

// ---------- Töne ----------
UI.ac = null;
UI.sfx = function (kind) {
  try {
    if (!UI.ac) UI.ac = new (window.AudioContext || window.webkitAudioContext)();
    const ac = UI.ac, t = ac.currentTime; const o = ac.createOscillator(), g = ac.createGain(); o.connect(g); g.connect(ac.destination);
    const env = (a, d, v = 0.15) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
    if (kind === 'click') { o.type = 'triangle'; o.frequency.setValueAtTime(660, t); env(0.01, 0.1, 0.08); o.start(t); o.stop(t + 0.15); }
    else if (kind === 'ok') { o.type = 'sine'; o.frequency.setValueAtTime(523, t); o.frequency.setValueAtTime(784, t + 0.1); env(0.01, 0.3, 0.12); o.start(t); o.stop(t + 0.4); }
    else if (kind === 'star') { o.type = 'sine'; [784, 988, 1175, 1568].forEach((f, i) => o.frequency.setValueAtTime(f, t + i * 0.08)); env(0.01, 0.45, 0.12); o.start(t); o.stop(t + 0.5); }
    else if (kind === 'neigh') { o.type = 'sawtooth'; o.frequency.setValueAtTime(900, t); for (let i = 0; i < 8; i++) o.frequency.linearRampToValueAtTime(i % 2 ? 700 - i * 40 : 950 - i * 50, t + 0.08 * (i + 1)); env(0.03, 0.7, 0.06); o.start(t); o.stop(t + 0.8); }
    else if (kind === 'nicker') { o.type = 'triangle'; o.frequency.setValueAtTime(150, t); for (let i = 0; i < 10; i++) o.frequency.linearRampToValueAtTime(i % 2 ? 120 : 175 - i * 4, t + 0.045 * (i + 1)); env(0.04, 0.5, 0.12); o.start(t); o.stop(t + 0.6); }
    else if (kind === 'scrub') { o.type = 'square'; o.frequency.setValueAtTime(rand(120, 200), t); env(0.005, 0.05, 0.025); o.start(t); o.stop(t + 0.07); }
    else if (kind === 'clop') { o.type = 'sine'; o.frequency.setValueAtTime(rand(180, 240), t); o.frequency.exponentialRampToValueAtTime(80, t + 0.05); env(0.002, 0.06, 0.05); o.start(t); o.stop(t + 0.08); }
  } catch (e) { }
};

// ---------- Meldungen & Fenster ----------
UI.toast = function (text, ms = 2800) {
  const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = text; $('toasts').appendChild(el);
  setTimeout(() => el.classList.add('out'), ms); setTimeout(() => el.remove(), ms + 500);
};
UI.modal = function (o) {
  UI.closeModal(true); const wrap = $('modal'); wrap.innerHTML = '';
  const card = document.createElement('div'); card.className = 'card modalcard' + (o.wide ? ' wide' : '');
  card.innerHTML = `<h2>${o.title || ''}</h2><div class="mbody">${o.html || ''}</div><div class="mbtns"></div>`;
  wrap.appendChild(card); wrap.classList.add('show');
  const bb = card.querySelector('.mbtns');
  (o.buttons || [{ label: 'OK' }]).forEach(b => { const e = document.createElement('button'); e.className = 'btn ' + (b.cls || ''); e.innerHTML = b.label; e.onclick = () => { UI.sfx('click'); const keep = b.fn ? b.fn(card) : false; if (!keep) UI.closeModal(); }; bb.appendChild(e); });
  UI.modalOpen = true; UI.modalOnClose = o.onClose; if (o.onOpen) o.onOpen(card); return card;
};
UI.closeModal = function (silent) { const w = $('modal'); if (!w.classList.contains('show')) return; w.classList.remove('show'); w.innerHTML = ''; UI.modalOpen = false; const f = UI.modalOnClose; UI.modalOnClose = null; if (f && !silent) f(); };
UI.banner = function (text, cls) { const b = $('banner'); if (!text) { b.style.display = 'none'; return; } b.style.display = 'block'; b.className = cls || ''; b.innerHTML = text; };
UI.setActions = function (list) {
  const sig = list.map(a => a.label + (a.disabled ? '!' : '')).join('|'); if (sig === UI._actSig) return; UI._actSig = sig;
  const box = $('actions'); box.innerHTML = '';
  list.forEach(a => { const b = document.createElement('button'); b.className = 'act' + (a.cls ? ' ' + a.cls : ''); b.innerHTML = `<span class="ai">${a.icon || '👉'}</span><span>${a.label}</span>`; b.onclick = () => { UI.sfx('click'); a.fn(); UI._actSig = ''; }; box.appendChild(b); });
};
UI.flash = function (text) { const f = $('bigflash'); f.innerHTML = text; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); };

// ---------- Spielstände ----------
UI.loadAll = function () { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; } };
UI.saveAll = function (all) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(all)); } catch (e) { } };

// ---------- Anmeldung ----------
UI.showLogin = function (onPlay) {
  const all = UI.loadAll(); const names = Object.keys(all);
  $('login').style.display = 'flex';
  $('login').innerHTML = `<div class="card logincard">
   <div class="title">🌈 ${GAME_TITLE} 🐴</div><div class="sub">Dein eigener Reiterhof</div>
   ${names.length ? `<h3>Weiterspielen</h3><div class="profiles">${names.map(n => `<div class="prof"><button class="btn big pink" data-n="${encodeURIComponent(n)}">👧 ${n}<small>Tag ${all[n].day || 1} · ⭐ ${all[n].stars || 0} · ${all[n].horse ? all[n].horse.name : ''}</small></button><button class="del" title="Löschen" data-d="${encodeURIComponent(n)}">✖</button></div>`).join('')}</div>` : ''}
   <h3>${names.length ? 'Oder neu anfangen' : 'Wie heißt du?'}</h3>
   <div class="row"><input id="newname" maxlength="16" placeholder="Dein Name, z.B. Linni" /><button class="btn big" id="newgo">Los geht's! ✨</button></div>
   <p class="hint">Dein Spielstand wird automatisch gespeichert. Melde dich einfach wieder mit deinem Namen an.</p>
   <div class="row transfer"><button class="btn" id="bExport">📤 Spielstand mitnehmen</button><button class="btn" id="bImport">📥 Spielstand einfügen</button></div>
   <div id="xfer"></div></div>`;
  const xfer = $('xfer');
  const copy = (ta) => { ta.select(); ta.setSelectionRange(0, ta.value.length); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { } if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(() => UI.toast && UI.toast('Kopiert! 📋')).catch(() => { }); return ok; };
  $('bExport').onclick = () => {
    const code = 'RBH1:' + btoa(unescape(encodeURIComponent(JSON.stringify(UI.loadAll()))));
    xfer.innerHTML = `<p class="hint">Dieser Code ist dein Spielstand. Er ist schon kopiert – öffne jetzt die App und tippe dort auf <b>📥 Spielstand einfügen</b>.</p><textarea id="xcode" readonly rows="3">${code}</textarea><button class="btn" id="xcopy">📋 Nochmal kopieren</button>`;
    const ta = $('xcode'); copy(ta); $('xcopy').onclick = () => copy(ta);
  };
  $('bImport').onclick = () => {
    xfer.innerHTML = `<p class="hint">Füge hier den Code ein (lange drücken → Einsetzen):</p><textarea id="xcode" rows="3" placeholder="RBH1:..."></textarea><button class="btn pink" id="xok">✅ Übernehmen</button>`;
    $('xok').onclick = () => {
      try {
        const raw = $('xcode').value.trim().replace(/^RBH1:/, '').replace(/\s+/g, '');
        const data = JSON.parse(decodeURIComponent(escape(atob(raw))));
        if (!data || typeof data !== 'object') throw 0;
        const a = UI.loadAll(); Object.assign(a, data); UI.saveAll(a);
        UI.sfx('ok'); UI.showLogin(onPlay);
      } catch (e) { xfer.querySelector('.hint').textContent = 'Hm, der Code passt nicht. Bitte nochmal ganz kopieren und einfügen.'; }
    };
  };
  $('login').querySelectorAll('[data-n]').forEach(b => b.onclick = () => { UI.sfx('ok'); $('login').style.display = 'none'; onPlay(decodeURIComponent(b.dataset.n), false); });
  $('login').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const n = decodeURIComponent(b.dataset.d); if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Sicher? 🗑️'; b.title = 'Nochmal tippen zum Löschen'; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = '✖'; } }, 3000); return; } const a = UI.loadAll(); delete a[n]; UI.saveAll(a); UI.showLogin(onPlay); });
  const go = () => { const n = $('newname').value.trim(); if (!n) { $('newname').focus(); return; } const a = UI.loadAll(); if (a[n]) { UI.sfx('ok'); $('login').style.display = 'none'; onPlay(n, false); return; } UI.sfx('ok'); $('login').style.display = 'none'; onPlay(n, true); };
  $('newgo').onclick = go; $('newname').onkeydown = e => { if (e.key === 'Enter') go(); };
};

// ---------- Figur & Pferd erstellen ----------
UI.creator = { };
UI.showCreator = function (prof, onDone, renderer, only) {
  const C = UI.creator; C.prof = prof; C.onDone = onDone; C.only = only || null; C.tab = C.only === 'pferd' ? 'pferd' : 'ich';
  if (!C.scene) {
    C.scene = new THREE.Scene(); C.scene.background = new THREE.Color('#ffe3f1');
    C.cam = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    C.scene.add(new THREE.HemisphereLight('#ffffff', '#ffc2dd', 0.9)); const d = new THREE.DirectionalLight('#ffffff', 0.9); d.position.set(4, 8, 6); C.scene.add(d);
    const disc = mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.2, 40), stdMat('#ffffff', { map: TEX.grass }), C.scene, 0, -0.1, 0, false);
    mesh(new THREE.TorusGeometry(3.45, 0.11, 8, 60), stdMat('#9a6334', { map: TEX.planks, roughness: 0.8 }), C.scene, 0, -0.02, 0, false).rotation.x = Math.PI / 2; // Holzrand
    for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2, fl = FLOWER.mesh(FLOWER_COLS[i % FLOWER_COLS.length], 1.5); fl.position.set(Math.cos(a) * 3.25, 0, Math.sin(a) * 3.25); C.scene.add(fl); }
    C.rot = 0.6;
  }
  G.mode = 'creator'; $('creator').style.display = 'flex'; UI.rebuildPreview(); UI.renderCreator();
};
UI.rebuildPreview = function () {
  const C = UI.creator, p = C.prof;
  if (C.horse) C.horse.dispose(); if (C.person) C.person.dispose();
  const horseTab = C.tab === 'pferd' || C.tab === 'ausruestung'; C.showH = !C.only || horseTab; C.showP = !C.only || !horseTab;
  C.horse = new Horse(Object.assign({}, p.horse), p.tack); C.scene.add(C.horse.group); C.horse.group.position.set(C.only ? 0 : 0.6, 0, 0); C.horse.heading = Math.PI / 2; C.horse.group.visible = C.showH;
  C.horse.setGear({ halter: C.tab === 'ausruestung', saddle: C.tab === 'ausruestung', pad: C.tab === 'ausruestung' });
  C.person = new Person(p.char); C.scene.add(C.person.group); C.person.group.position.set(-1.7, 0, 0.6); C.person.group.rotation.y = 0.5; C.person.group.visible = C.showP;
  if (C.only && C.showP) { C.person.group.position.set(0, 0, 0); C.person.group.scale.multiplyScalar(2.2); }
};
UI.creatorUpdate = function (dt) {
  const C = UI.creator; if (!C.horse) return; C.rot += dt * 0.25;
  const wrap = $('cview'); const w = wrap.clientWidth, h = wrap.clientHeight;
  C.cam.aspect = w / h; C.cam.updateProjectionMatrix(); const r = 7.5 / Math.min(1, C.cam.aspect * 1.15); C.cam.position.set(Math.sin(C.rot) * r, 2.6, Math.cos(C.rot) * r); C.cam.lookAt(-0.3, 1.0, 0);
  if (C.only && C.showP) { C.cam.position.set(Math.sin(C.rot * 0.6) * r, 2.4, Math.cos(C.rot * 0.6) * r); C.cam.lookAt(0, 2.0, 0); }
  else if (C.only) { C.cam.position.set(Math.sin(C.rot * 0.6) * r * 0.85, 2.6, Math.cos(C.rot * 0.6) * r * 0.85); C.cam.lookAt(0, 1.2, 0); }
  C.horse.speed = 0; C.horse.update(dt); C.person.update(dt);
};
function swatchRow(label, list, cur, key, obj) {
  return `<div class="field"><label>${label}</label><div class="sw">${list.map(c => { const hex = c.hex || c; return `<button class="swc ${hex === cur ? 'on' : ''}" style="background:${hex}" title="${c.name || ''}" data-k="${key}" data-o="${obj}" data-v="${hex}"></button>`; }).join('')}</div></div>`;
}
function choiceRow(label, list, cur, key, obj) {
  return `<div class="field"><label>${label}</label><div class="ch">${list.map(c => `<button class="chc ${c.id === cur ? 'on' : ''}" data-k="${key}" data-o="${obj}" data-v="${c.id}">${c.name}</button>`).join('')}</div></div>`;
}
UI.renderCreator = function () {
  const C = UI.creator, p = C.prof; const t = C.tab;
  let body = '';
  if (t === 'ich') {
    body = (C.only === 'freundin' ? `<div class="field"><label>Name deiner Freundin</label><div class="row"><input id="fname" maxlength="14" value="${p.friendName || ''}" /></div></div>` : '') + swatchRow('Hautfarbe', DATA.skin, p.char.skin, 'skin', 'char') + swatchRow('Haarfarbe', DATA.hairColors, p.char.hair, 'hair', 'char') + choiceRow('Frisur', DATA.hairStyles, p.char.hairStyle, 'hairStyle', 'char')
      + swatchRow('Oberteil', DATA.tackColors, p.char.shirt, 'shirt', 'char') + swatchRow('Reithose', DATA.tackColors.concat([{ hex: '#c8b89a', name: 'Beige' }]), p.char.pants, 'pants', 'char') + swatchRow('Reitstiefel', ['#26252b', '#7a4a24', '#3a2414', '#ffffff', '#ff5fa2'], p.char.boots, 'boots', 'char') + swatchRow('Reithelm', DATA.tackColors, p.char.helmet, 'helmet', 'char');
  } else if (t === 'pferd') {
    body = `<div class="field"><label>Name deines Pferdes</label><div class="row"><input id="hname" maxlength="16" value="${p.horse.name}" /><button class="btn small" id="hrand">🎲</button></div></div>`
      + choiceRow('Rasse', DATA.breeds, p.horse.breed, 'breed', 'horse') + swatchRow('Fellfarbe', DATA.coat, p.horse.color, 'color', 'horse') + choiceRow('Muster', DATA.patterns, p.horse.pattern, 'pattern', 'horse')
      + (p.horse.pattern !== 'einfarbig' ? swatchRow('Farbe vom Muster', ['#ffffff', '#1d1b20', '#6b3d1e', '#b5561f', '#e0b35a', '#a9a9ad', '#ff8fc1', '#8ec5ff'], p.horse.pattern2, 'pattern2', 'horse') : '')
      + choiceRow('Abzeichen', DATA.markings, p.horse.markings, 'markings', 'horse')
      + swatchRow('Mähnenfarbe', DATA.maneColors, p.horse.maneColor, 'maneColor', 'horse') + choiceRow('Mähnenmuster', DATA.manePatterns, p.horse.manePattern, 'manePattern', 'horse')
      + swatchRow('Schweiffarbe', DATA.maneColors, p.horse.tailColor, 'tailColor', 'horse') + choiceRow('Schweifmuster', DATA.manePatterns, p.horse.tailPattern, 'tailPattern', 'horse');
  } else if (t === 'ausruestung') {
    body = swatchRow('Sattel', ['#7a4a24', '#3a2414', '#26252b', '#c08a50', '#ffffff', '#ff5fa2', '#9b5cff'], p.tack.saddle, 'saddle', 'tack') + swatchRow('Satteldecke', DATA.tackColors, p.tack.pad, 'pad', 'tack')
      + swatchRow('Halfter', DATA.tackColors, p.tack.halter, 'halter', 'tack') + swatchRow('Strick', DATA.tackColors, p.tack.rope, 'rope', 'tack') + swatchRow('Trense', ['#3a2414', '#26252b', '#7a4a24', '#ffffff', '#ff5fa2'], p.tack.bridle, 'bridle', 'tack')
      + swatchRow('Putzkasten & Putzzeug', DATA.tackColors, p.tack.kit, 'kit', 'tack') + swatchRow('Pferdedecke für die Nacht', DATA.tackColors, p.tack.blanket, 'blanket', 'tack');
  } else if (t === 'futter') {
    body = `<p class="hint">Was soll <b>${p.horse.name}</b> bei jeder Fütterung bekommen? Das musst du dann in der Futterkammer genau so in den Eimer tun! Ein Salzstein ist immer in der Box. 🧂</p>`
      + DATA.food.map(f => `<div class="food"><span class="fi">${f.icon}</span><span class="fn">${f.name}</span><button class="btn small" data-f="${f.id}" data-d="-1">−</button><b class="fv">${p.food[f.id]}</b><button class="btn small" data-f="${f.id}" data-d="1">+</button><span class="fu">${f.unit}</span></div>`).join('');
  }
  const tabList = C.only === 'pferd' ? [['pferd', '🐴 Mein Pferd'], ['ausruestung', '🎀 Ausrüstung']] : C.only === 'freundin' ? [['ich', `👧 So sieht ${p.friendName || 'sie'} aus`], ['pferd', '🐴 Ihr Pferd']] : C.only ? [['ich', '👧 So sehe ich aus']] : [['ich', '👧 Ich'], ['pferd', '🐴 Pferd'], ['ausruestung', '🎀 Ausrüstung'], ['futter', '🍎 Futter']];
  $('cpanel').innerHTML = `<div class="tabs">${tabList.map(([k, n]) => `<button class="tab ${k === t ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div><div class="cbody">${body}</div>
   <div class="cfoot">${C.only ? '<button class="btn gray" id="ccancel">Abbrechen</button> <button class="btn big pink" id="cdone">Fertig ✨</button>' : t !== 'futter' ? '<button class="btn" id="cnext">Weiter ➜</button>' : `<button class="btn big pink" id="cdone">Fertig – ab zum Hof! 🌈</button>`}</div>`;
  $('cpanel').querySelectorAll('.tab').forEach(b => b.onclick = () => { UI.sfx('click'); C.tab = b.dataset.t; UI.rebuildPreview(); UI.renderCreator(); });
  $('cpanel').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { UI.sfx('click'); p[b.dataset.o][b.dataset.k] = b.dataset.v; UI.rebuildPreview(); UI.renderCreator(); });
  $('cpanel').querySelectorAll('[data-f]').forEach(b => b.onclick = () => { UI.sfx('click'); const f = DATA.food.find(x => x.id === b.dataset.f); p.food[f.id] = clamp(p.food[f.id] + (+b.dataset.d), f.min, f.max); UI.renderCreator(); });
  const fn = $('fname'); if (fn) fn.oninput = () => { p.friendName = fn.value; };
  const hn = $('hname'); if (hn) { hn.oninput = () => { p.horse.name = hn.value.trim() || 'Pferd'; }; hn.onchange = () => UI.rebuildPreview(); $('hrand').onclick = () => { p.horse.name = pick(DATA.horseNames); UI.rebuildPreview(); UI.renderCreator(); }; }
  const order = ['ich', 'pferd', 'ausruestung', 'futter'];
  if ($('cnext')) $('cnext').onclick = () => { UI.sfx('click'); C.tab = order[order.indexOf(t) + 1]; UI.rebuildPreview(); UI.renderCreator(); };
  if ($('ccancel')) $('ccancel').onclick = () => { UI.sfx('click'); $('creator').style.display = 'none'; C.horse.dispose(); C.person.dispose(); C.horse = C.person = null; C.onDone(null); };
  if ($('cdone')) $('cdone').onclick = () => { UI.sfx('star'); $('creator').style.display = 'none'; C.horse.dispose(); C.person.dispose(); C.horse = C.person = null; C.onDone(p); };
};
