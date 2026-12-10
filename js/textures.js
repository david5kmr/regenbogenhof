'use strict';
// ===== Gemalte Texturen (alles wird im Browser erzeugt) =====
const TEX = {};
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function canvasTexture(c, wrap = true) {
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  if (wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 8; return t;
}
function scaleUV(geo, sx, sy) {
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy);
  uv.needsUpdate = true; return geo;
}
function roundRectPath(x, X, Y, W, H, r) {
  x.beginPath(); x.moveTo(X + r, Y); x.lineTo(X + W - r, Y); x.quadraticCurveTo(X + W, Y, X + W, Y + r);
  x.lineTo(X + W, Y + H - r); x.quadraticCurveTo(X + W, Y + H, X + W - r, Y + H); x.lineTo(X + r, Y + H);
  x.quadraticCurveTo(X, Y + H, X, Y + H - r); x.lineTo(X, Y + r); x.quadraticCurveTo(X, Y, X + r, Y); x.closePath();
}
function noiseDots(x, w, h, n, colors, smin, smax) {
  for (let i = 0; i < n; i++) { x.fillStyle = pick(colors); const s = rand(smin, smax); x.fillRect(Math.random() * w, Math.random() * h, s, s); }
}

TEX.init = function () {
  // Gras mit kleinen bunten Blümchen
  {
    const c = mkCanvas(512, 512), x = c.getContext('2d'); x.fillStyle = '#63b94a'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      x.strokeStyle = `hsla(${rand(82, 118)},${rand(45, 65)}%,${rand(30, 56)}%,0.85)`; x.lineWidth = rand(1, 2);
      const px = Math.random() * 512, py = Math.random() * 512; x.beginPath(); x.moveTo(px, py); x.lineTo(px + rand(-2, 2), py - rand(3, 9)); x.stroke();
    }
    const fc = ['#ffffff', '#ffe14d', '#ff7eb6', '#b78cff', '#ff6b6b', '#7fd0ff'];
    for (let i = 0; i < 60; i++) { x.fillStyle = pick(fc); x.beginPath(); x.arc(Math.random() * 512, Math.random() * 512, rand(1.6, 3), 0, 7); x.fill(); }
    TEX.grass = canvasTexture(c);
  }
  const simple = (base, cols, n, s1, s2, size = 256) => { const c = mkCanvas(size, size), x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, size, size); noiseDots(x, size, size, n, cols, s1, s2); return canvasTexture(c); };
  TEX.sand = simple('#e4c491', ['#d6b47e', '#efd5a6', '#caa36c', '#f3dfb7'], 5000, 1, 3);
  TEX.gravel = simple('#c4b59a', ['#ab9e86', '#d6cbb6', '#968a74', '#b8a98e'], 4000, 1.5, 4);
  TEX.dirt = simple('#a37b52', ['#8d6843', '#b88e62', '#7a5838', '#c49c70'], 5000, 1, 4);
  TEX.concrete = simple('#cfcac2', ['#bcb7af', '#dedad3', '#c4bfb7'], 3000, 1, 3);
  TEX.water = simple('#4fb6f0', ['#7fd0ff', '#3a9ee0', '#a9e3ff'], 900, 2, 6);
  // Stroh
  {
    const c = mkCanvas(256, 256), x = c.getContext('2d'); x.fillStyle = '#e8c766'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) { x.strokeStyle = pick(['#d4ad45', '#f5dc8a', '#c99a32', '#fff0b0']); x.lineWidth = rand(1, 2.5); const px = rand(256), py = rand(256), a = rand(7), l = rand(6, 18); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    TEX.straw = canvasTexture(c);
  }
  // Holzbretter (weiß -> wird eingefärbt)
  {
    const c = mkCanvas(256, 256), x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256);
    for (let b = 0; b < 4; b++) {
      x.fillStyle = `rgba(0,0,0,${rand(0.0, 0.07)})`; x.fillRect(b * 64, 0, 64, 256);
      for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(80,50,20,0.06)'; x.lineWidth = 1; const px = b * 64 + rand(64); x.beginPath(); x.moveTo(px, 0); x.lineTo(px + rand(-4, 4), 256); x.stroke(); }
      x.fillStyle = 'rgba(40,20,0,0.28)'; x.fillRect(b * 64, 0, 3, 256);
    }
    TEX.planks = canvasTexture(c);
  }
  // Dachziegel
  {
    const c = mkCanvas(256, 256), x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) for (let k = 0; k < 9; k++) {
      const ox = k * 32 + (r % 2) * 16 - 16, oy = r * 32;
      x.fillStyle = `rgba(0,0,0,${rand(0.02, 0.12)})`; x.beginPath(); x.arc(ox + 16, oy + 6, 16, 0, Math.PI); x.fill();
      x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 2; x.beginPath(); x.arc(ox + 16, oy + 6, 16, 0, Math.PI); x.stroke();
    }
    TEX.roof = canvasTexture(c);
  }
  // Felder
  const field = (base, row, dots) => {
    const c = mkCanvas(256, 256), x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 16; i++) { x.fillStyle = row; x.fillRect(0, i * 16, 256, 6); }
    if (dots) noiseDots(x, 256, 256, 900, dots, 2, 5);
    return canvasTexture(c);
  };
  TEX.wheat = field('#e8c45a', '#d4a93c', ['#f5dc8a', '#c99a32']);
  TEX.rape = field('#f7e43a', '#7fb544', ['#ffef6a', '#e8d020']);
  TEX.corn = field('#5d9e3a', '#3f7d28', ['#7fbf4a']);
  TEX.sunflower = field('#4f8f2f', '#3c7326', ['#ffd21f', '#ffbf00', '#6b3d1e']);
  TEX.lavender = field('#7f9b5a', '#9b6fe0', ['#b892ff', '#8a5ad8']);
  // Weicher Fleck (Sprites)
  {
    const c = mkCanvas(64, 64), x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); TEX.soft = canvasTexture(c, false);
  }
  // Dreckklecks
  {
    const c = mkCanvas(64, 64), x = c.getContext('2d'); x.fillStyle = '#fff';
    for (let i = 0; i < 9; i++) { x.globalAlpha = 0.85; x.beginPath(); x.arc(32 + rand(-12, 12), 32 + rand(-12, 12), rand(6, 13), 0, 7); x.fill(); }
    TEX.splat = canvasTexture(c, false);
  }
  // Leuchtstern (Marker)
  {
    const c = mkCanvas(128, 128), x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,220,1)'); g.addColorStop(0.35, 'rgba(255,230,80,0.9)'); g.addColorStop(1, 'rgba(255,120,200,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.font = '64px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('⭐', 64, 68);
    TEX.glow = canvasTexture(c, false);
  }
  TEX.heart = emojiTexture('💖'); TEX.drop = emojiTexture('💧'); TEX.sparkle = emojiTexture('✨');
};
function emojiTexture(e) { const c = mkCanvas(64, 64), x = c.getContext('2d'); x.font = '52px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, 32, 36); return canvasTexture(c, false); }

function labelTexture(text, o = {}) {
  const w = o.w || 512, h = o.h || 128; const c = mkCanvas(w, h), x = c.getContext('2d');
  x.fillStyle = o.border || '#ff5fa2'; roundRectPath(x, 0, 0, w, h, 26); x.fill();
  x.fillStyle = o.bg || '#fffaf0'; roundRectPath(x, 8, 8, w - 16, h - 16, 20); x.fill();
  x.fillStyle = o.fg || '#4a2a5a'; let fs = o.font || 60; x.font = `bold ${fs}px "Baloo 2", "Comic Sans MS", sans-serif`;
  while (x.measureText(text).width > w - 40 && fs > 16) { fs -= 2; x.font = `bold ${fs}px "Baloo 2", "Comic Sans MS", sans-serif`; }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, h / 2 + 4);
  return canvasTexture(c, false);
}
function stripeTexture(color) {
  const c = mkCanvas(256, 32), x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : color; x.fillRect(i * 32, 0, 32, 32); }
  return canvasTexture(c, false);
}
function coatTexture(base, second, pattern, seed) {
  const r = seeded(seed || 7); const c = mkCanvas(512, 256), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 512, 256);
  // weiche Licht-/Schatten-Flecken (Muskeln, Glanz) und feine Fellhaare
  for (let i = 0; i < 40; i++) { const px = r() * 512, py = r() * 256, rr = 20 + r() * 50, lt = r() > 0.5; const g = x.createRadialGradient(px, py, 0, px, py, rr); g.addColorStop(0, lt ? 'rgba(255,240,220,0.07)' : 'rgba(0,0,0,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
  for (let i = 0; i < 9000; i++) { x.fillStyle = r() > 0.5 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.035)'; x.fillRect(r() * 512, r() * 256, 1, 3 + r() * 3); }
  x.fillStyle = second;
  if (pattern === 'gescheckt') {
    for (let i = 0; i < 8; i++) {
      const cx = r() * 512, cy = 40 + r() * 180, s = 30 + r() * 55;
      for (let k = 0; k < 9; k++) { x.beginPath(); x.ellipse(cx + (r() - 0.5) * s * 1.4, cy + (r() - 0.5) * s, s * (0.4 + r() * 0.5), s * (0.3 + r() * 0.4), r() * 3, 0, 7); x.fill(); }
    }
  } else if (pattern === 'gefleckt') {
    for (let i = 0; i < 170; i++) { x.beginPath(); x.ellipse(r() * 512, r() * 256, 3 + r() * 7, 3 + r() * 6, r() * 3, 0, 7); x.fill(); }
  } else if (pattern === 'apfel') {
    x.globalAlpha = 0.55;
    for (let i = 0; i < 160; i++) { const px = r() * 512, py = r() * 256, s = 5 + r() * 9; x.beginPath(); x.arc(px, py, s, 0, 7); x.fill(); }
    x.globalAlpha = 1;
  }
  return canvasTexture(c);
}
