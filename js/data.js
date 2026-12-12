'use strict';
if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false; // echte Farben (sRGB) statt verwaschener Pastelltöne
// ===== Grunddaten für das Spiel =====
const GAME_TITLE = 'Regenbogenhof'; // Name kann Linni später ändern
const G = { mode: 'login', time: 0 };

function rand(a, b) { if (b === undefined) { b = a; a = 0; } return a + Math.random() * (b - a); }
function randi(a, b) { return Math.floor(rand(a, b + 1)); }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function lerp(a, b, t) { return a + (b - a) * t; }
function hashStr(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function seeded(seed) { let s = (seed || 1) >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
function shade(hex, amt) { const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s, clamp(hsl.l + amt, 0, 1)); return '#' + c.getHexString(); }
function angDiff(a, b) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
function dist2(ax, az, bx, bz) { const dx = ax - bx, dz = az - bz; return Math.sqrt(dx * dx + dz * dz); }

const DATA = {
  breeds: [
    { id: 'hannoveraner', name: 'Hannoveraner', scale: 1.0, leg: 1.0, body: 1.0, neck: 1.0 },
    { id: 'trakehner', name: 'Trakehner', scale: 1.0, leg: 1.05, body: 0.95, neck: 1.05 },
    { id: 'friese', name: 'Friese', scale: 1.0, leg: 0.95, body: 1.08, neck: 1.08, feather: true, maneLong: true },
    { id: 'araber', name: 'Araber', scale: 0.9, leg: 1.0, body: 0.9, neck: 1.05, head: 0.9 },
    { id: 'quarter', name: 'Quarter Horse', scale: 0.95, leg: 0.92, body: 1.1, neck: 0.95 },
    { id: 'appaloosa', name: 'Appaloosa', scale: 0.95, leg: 0.95, body: 1.05, neck: 1.0 },
    { id: 'haflinger', name: 'Haflinger', scale: 0.85, leg: 0.85, body: 1.1, neck: 0.95, maneLong: true },
    { id: 'tinker', name: 'Tinker', scale: 0.88, leg: 0.85, body: 1.15, neck: 0.95, feather: true, maneLong: true },
    { id: 'islaender', name: 'Isländer', scale: 0.78, leg: 0.8, body: 1.08, neck: 0.92, maneLong: true },
    { id: 'connemara', name: 'Connemara Pony', scale: 0.76, leg: 0.9, body: 1.0, neck: 1.0 },
    { id: 'welsh', name: 'Welsh Pony', scale: 0.7, leg: 0.88, body: 1.05, neck: 1.0, head: 1.05 },
    { id: 'shetty', name: 'Shetlandpony', scale: 0.55, leg: 0.72, body: 1.18, neck: 0.9, head: 1.1, maneLong: true },
  ],
  coat: [
    { name: 'Rappe', hex: '#1d1b20' }, { name: 'Brauner', hex: '#6b3d1e' }, { name: 'Dunkelbraun', hex: '#3e2414' },
    { name: 'Fuchs', hex: '#b5561f' }, { name: 'Dunkelfuchs', hex: '#7a2e12' }, { name: 'Schimmel', hex: '#ece9e2' },
    { name: 'Grauschimmel', hex: '#a9a9ad' }, { name: 'Falbe', hex: '#c9a25c' }, { name: 'Palomino', hex: '#e0b35a' },
    { name: 'Isabell', hex: '#ecd7a6' }, { name: 'Rotschimmel', hex: '#b8786a' }, { name: 'Mausfalbe', hex: '#8a8072' },
    { name: 'Rosa (Fantasie)', hex: '#f6a9c8' }, { name: 'Himmelblau (Fantasie)', hex: '#8ec5ff' }, { name: 'Lila (Fantasie)', hex: '#b99aff' }, { name: 'Mint (Fantasie)', hex: '#9ff0cf' },
  ],
  patterns: [
    { id: 'einfarbig', name: 'Einfarbig' }, { id: 'gescheckt', name: 'Gescheckt' },
    { id: 'gefleckt', name: 'Gefleckt' }, { id: 'apfel', name: 'Apfel-Tupfen' },
  ],
  markings: [
    { id: 'keine', name: 'Keine' }, { id: 'stern', name: 'Stern' }, { id: 'blesse', name: 'Blesse' },
    { id: 'socken', name: 'Weiße Socken' }, { id: 'blessesocken', name: 'Blesse + Socken' },
  ],
  maneColors: [
    { name: 'Schwarz', hex: '#18161a' }, { name: 'Dunkelbraun', hex: '#3a2213' }, { name: 'Braun', hex: '#7a4a24' },
    { name: 'Rotbraun', hex: '#9c3d16' }, { name: 'Flachs (hellblond)', hex: '#f1e0b0' }, { name: 'Blond', hex: '#d9b265' },
    { name: 'Weiß', hex: '#f6f4ef' }, { name: 'Grau', hex: '#8d8d93' }, { name: 'Pink', hex: '#ff6fb1' },
    { name: 'Lila', hex: '#9b5cff' }, { name: 'Türkis', hex: '#20c9c0' }, { name: 'Blau', hex: '#3d7bff' },
  ],
  manePatterns: [
    { id: 'einfarbig', name: 'Einfarbig' }, { id: 'straehnen', name: 'Strähnen' },
    { id: 'geflochten', name: 'Geflochten' }, { id: 'regenbogen', name: 'Regenbogen' },
  ],
  tackColors: [
    { name: 'Rot', hex: '#e63946' }, { name: 'Pink', hex: '#ff5fa2' }, { name: 'Rosa', hex: '#ffb8d6' }, { name: 'Lila', hex: '#9b5cff' },
    { name: 'Blau', hex: '#2f7dff' }, { name: 'Hellblau', hex: '#8fd3ff' }, { name: 'Türkis', hex: '#18c6b5' }, { name: 'Grün', hex: '#3cb84a' },
    { name: 'Gelb', hex: '#ffd23f' }, { name: 'Orange', hex: '#ff8c2a' }, { name: 'Gold', hex: '#d4a72c' }, { name: 'Weiß', hex: '#f4f4f4' },
    { name: 'Schwarz', hex: '#26252b' }, { name: 'Braun', hex: '#7a4a24' }, { name: 'Dunkelbraun', hex: '#3a2414' },
  ],
  skin: ['#fbe0cb', '#f3c9a3', '#e8b07f', '#c98a55', '#9a6236', '#6a3f22'],
  hairColors: [
    { name: 'Schwarz', hex: '#1c1816' }, { name: 'Dunkelbraun', hex: '#3e2516' }, { name: 'Braun', hex: '#7a4a24' },
    { name: 'Hellbraun', hex: '#a8713d' }, { name: 'Blond', hex: '#e6c06c' }, { name: 'Hellblond', hex: '#f5e2a8' },
    { name: 'Rot', hex: '#b6441d' }, { name: 'Pink', hex: '#ff6fb1' }, { name: 'Lila', hex: '#9b5cff' }, { name: 'Blau', hex: '#3d7bff' },
  ],
  hairStyles: [
    { id: 'zopf', name: 'Pferdeschwanz' }, { id: 'zoepfe', name: 'Zwei Zöpfe' }, { id: 'lang', name: 'Lang & offen' },
    { id: 'dutt', name: 'Dutt' }, { id: 'kurz', name: 'Kurz' },
    { id: 'franz', name: 'Französischer Zopf' }, { id: 'boxer', name: 'Zwei französische Zöpfe' }, { id: 'kranz', name: 'Flechtkranz' },
  ],
  food: [
    { id: 'heu', name: 'Heu', unit: 'Portionen', icon: '🌾', min: 1, max: 4, def: 2 },
    { id: 'hafer', name: 'Hafer', unit: 'Schaufeln', icon: '🥣', min: 0, max: 3, def: 1 },
    { id: 'pellets', name: 'Pellets', unit: 'Schaufeln', icon: '🟤', min: 0, max: 3, def: 1 },
    { id: 'kraft', name: 'Kraftfutter', unit: 'Schaufeln', icon: '💪', min: 0, max: 3, def: 0 },
    { id: 'apfel', name: 'Äpfel', unit: 'Stück', icon: '🍎', min: 0, max: 5, def: 2 },
    { id: 'moehre', name: 'Möhren', unit: 'Stück', icon: '🥕', min: 0, max: 5, def: 1 },
  ],
  activities: [
    { id: 'reitstunde', name: 'Reitstunde (Gruppe)', icon: '🎓', group: true, place: 'halle', teacher: 'Herr Kessler', where: 'Reithalle' },
    { id: 'springstunde', name: 'Springstunde (Gruppe)', icon: '🏇', group: true, place: 'platz', teacher: 'Jonas', where: 'Reitplatz' },
    { id: 'ausritt_gruppe', name: 'Ausreiten in der Gruppe', icon: '🌲', group: true, place: 'treffpunkt', teacher: 'Lena', where: 'Wald' },
    { id: 'ausritt', name: 'Alleine ausreiten', icon: '🌳', group: false, place: 'wald', where: 'Wald & Feldweg' },
    { id: 'springen', name: 'Selber springen', icon: '🚧', group: false, place: 'platz', where: 'Reitplatz' },
    { id: 'platz', name: 'Selber auf dem Platz reiten', icon: '🟫', group: false, place: 'platz', where: 'Reitplatz' },
    { id: 'platz2', name: 'Selber auf dem Platz ohne Hindernisse reiten', icon: '🟩', group: false, place: 'platz2', where: 'Reitplatz 2 (ohne Hindernisse)' },
    { id: 'halle', name: 'Selber in der Halle reiten', icon: '🏠', group: false, place: 'halle', where: 'Reithalle' },
    { id: 'leiten_reit', name: 'Eine Reitstunde leiten', icon: '👩‍🏫', teach: true, place: 'halle', where: 'Reithalle – du bist die Reitlehrerin!' },
    { id: 'leiten_spring', name: 'Eine Springstunde leiten', icon: '🏆', teach: true, place: 'platz', where: 'Reitplatz – du bist die Reitlehrerin!' },
    { id: 'leiten_pony', name: 'Eine Pony-Reitstunde leiten', icon: '🦄', teach: true, place: 'platz2', where: 'Reitplatz 2 – für die Kleinen auf Ponys' },
  ],
  tools: [
    { id: 'hufkratzer', name: 'Hufkratzer', icon: '🪝', spot: 'hoof', color: '#ff5fa2', hint: 'Kratz den Dreck aus den Hufen!' },
    { id: 'striegel', name: 'Striegel', icon: '⭕', spot: 'mud', color: '#ff8c2a', hint: 'Mach mit dem Striegel KREISE auf dem Fell! 🔄' },
    { id: 'kardaetsche', name: 'Kardätsche', icon: '🪮', spot: 'dust', color: '#2f7dff', hint: 'Bürste von VORNE nach HINTEN – in Fellrichtung zum Schweif! ➡️' },
    { id: 'wurzel', name: 'Wurzelbürste', icon: '🧹', spot: 'legmud', color: '#3cb84a', hint: 'Bürste die Beine von OBEN nach UNTEN! ⬇️' },
    { id: 'kamm', name: 'Mähnenkamm', icon: '🪥', spot: 'tangle', color: '#9b5cff', hint: 'Kämm Mähne und Schweif schön glatt!' },
    { id: 'schwamm', name: 'Schwamm', icon: '🧽', spot: 'face', color: '#ffd23f', hint: 'Wisch ganz vorsichtig Augen und Nüstern sauber!' },
    { id: 'schweissmesser', name: 'Schweißmesser', icon: '🔪', spot: 'sweat', color: '#18c6b5', hint: 'Zieh den Schweiß vom Fell ab!' },
  ],
  drinks: [
    { name: 'Kakao', icon: '☕' }, { name: 'Apfelschorle', icon: '🧃' }, { name: 'Limo', icon: '🥤' },
    { name: 'Wasser', icon: '💧' }, { name: 'Heiße Schokolade mit Sahne', icon: '🍫' }, { name: 'Kirschsaft', icon: '🍒' },
  ],
  shop: [
    { id: 'leckerli', name: 'Äpfel für Leckerli', icon: '🍎', text: 'Damit kannst du jedem Pferd ein Leckerli geben.' },
    { id: 'leckerli', name: 'Möhren für Leckerli', icon: '🥕', text: 'Pferde lieben Möhren!' },
    { id: 'eis', name: 'Hofeis', icon: '🍦', text: 'Leckeres Erdbeereis vom Hof.' },
    { id: 'hufeisen', name: 'Glücks-Hufeisen', icon: '🧲', text: 'Ein Glücksbringer für deine Sammlung.' },
  ],
  kidNames: ['Emma', 'Lea', 'Sophie', 'Hannah', 'Lina', 'Marie', 'Paula', 'Clara', 'Ella', 'Ida', 'Frieda', 'Lotta', 'Ben', 'Paul', 'Finn', 'Noah', 'Luis', 'Greta', 'Mila', 'Romy', 'Nele', 'Juna', 'Leni', 'Amelie', 'Carla', 'Tom', 'Jule', 'Malia'],
  horseNames: ['Luna', 'Blitz', 'Sternchen', 'Max', 'Bella', 'Sunny', 'Amigo', 'Cookie', 'Toffee', 'Nala', 'Shadow', 'Spirit', 'Wirbelwind', 'Donna', 'Lucky', 'Schoko', 'Karamell', 'Pünktchen', 'Fritzi', 'Merlin', 'Jasper', 'Lilly', 'Rocky', 'Smilla', 'Hope', 'Diva', 'Zorro', 'Kiwi', 'Honey', 'Flocke', 'Muffin', 'Tornado', 'Gismo', 'Sissi', 'Bonnie', 'Cleo'],
};

const ITEMS = {
  halfter: { n: 'Halfter', i: '🟣' }, strick: { n: 'Strick', i: '🪢' }, putzkasten: { n: 'Putzkasten', i: '🧰' },
  sattel: { n: 'Sattel', i: '🏇' }, satteldecke: { n: 'Satteldecke', i: '🟥' }, trense: { n: 'Trense', i: '🔗' },
  decke: { n: 'Pferdedecke', i: '🧣' }, eimer: { n: 'Futtereimer', i: '🪣' }, mistgabel: { n: 'Mistgabel', i: '🔱' },
  schubkarre: { n: 'Schubkarre', i: '🛒' }, stroh: { n: 'Stroh', i: '🌾' }, heu: { n: 'Heu', i: '🌿' },
  leckerli: { n: 'Leckerli', i: '🍎' }, getraenk: { n: 'Getränk', i: '🥤' }, eis: { n: 'Eis', i: '🍦' }, hufeisen: { n: 'Glücks-Hufeisen', i: '🧲' },
};
