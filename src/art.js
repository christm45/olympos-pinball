// Illustrations procédurales (canvas) : plateau, fronton, marbre, icônes des dieux.
import { W, L, Y_MIN, GOD } from './table.js';

const SERIF = 'Georgia, "Times New Roman", serif';

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ───────────────────────── icônes ─────────────────────────
// Dessine l'icône d'un dieu centrée en (0,0), taille ≈ 1 (à mettre à l'échelle par l'appelant).
export const ICONES = {};      // pictogrammes ajoutés par les tables à thème
export function drawIcon(c, god) {
  c.save();
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (ICONES[god]) { ICONES[god](c); c.restore(); return; }
  switch (god) {
    case 'zeus':
      c.beginPath();
      c.moveTo(0.12, -0.5); c.lineTo(-0.26, 0.06); c.lineTo(-0.02, 0.06); c.lineTo(-0.16, 0.5);
      c.lineTo(0.28, -0.12); c.lineTo(0.04, -0.12); c.lineTo(0.22, -0.5); c.closePath(); c.fill();
      break;
    case 'poseidon':
      c.lineWidth = 0.08;
      c.beginPath(); c.moveTo(0, 0.5); c.lineTo(0, -0.42); c.stroke();
      c.beginPath(); c.moveTo(-0.3, -0.36); c.lineTo(-0.3, -0.1); c.quadraticCurveTo(-0.3, 0.08, 0, 0.08);
      c.quadraticCurveTo(0.3, 0.08, 0.3, -0.1); c.lineTo(0.3, -0.36); c.stroke();
      for (const x of [-0.3, 0, 0.3]) {
        c.beginPath(); c.moveTo(x - 0.09, -0.34); c.lineTo(x, -0.52); c.lineTo(x + 0.09, -0.34); c.closePath(); c.fill();
      }
      break;
    case 'athena': // chouette
      c.beginPath(); c.ellipse(0, 0.08, 0.3, 0.4, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(-0.3, -0.18); c.lineTo(-0.34, -0.46); c.lineTo(-0.12, -0.28); c.fill();
      c.beginPath(); c.moveTo(0.3, -0.18); c.lineTo(0.34, -0.46); c.lineTo(0.12, -0.28); c.fill();
      c.globalCompositeOperation = 'destination-out';
      c.beginPath(); c.arc(-0.13, -0.08, 0.11, 0, Math.PI * 2); c.arc(0.13, -0.08, 0.11, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(-0.05, 0.06); c.lineTo(0.05, 0.06); c.lineTo(0, 0.16); c.fill();
      c.lineWidth = 0.035;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0.32 - i * 0.08, 0.12, 0.3, Math.PI - 0.3); c.stroke(); }
      c.globalCompositeOperation = 'source-over';
      c.beginPath(); c.arc(-0.13, -0.08, 0.045, 0, Math.PI * 2); c.arc(0.13, -0.08, 0.045, 0, Math.PI * 2); c.fill();
      break;
    case 'ares':
      c.lineWidth = 0.07;
      c.beginPath(); c.moveTo(-0.45, 0.45); c.lineTo(0.38, -0.38); c.stroke();
      c.beginPath(); c.moveTo(0.48, -0.48); c.lineTo(0.27, -0.42); c.lineTo(0.42, -0.27); c.closePath(); c.fill();
      c.beginPath(); c.arc(-0.05, 0.08, 0.3, 0, Math.PI * 2); c.fill();
      c.globalCompositeOperation = 'destination-out';
      c.lineWidth = 0.05; c.beginPath(); c.arc(-0.05, 0.08, 0.21, 0, Math.PI * 2); c.stroke();
      c.globalCompositeOperation = 'source-over';
      c.beginPath(); c.arc(-0.05, 0.08, 0.07, 0, Math.PI * 2); c.fill();
      break;
    case 'apollon':
      c.beginPath(); c.arc(0, 0, 0.2, 0, Math.PI * 2); c.fill();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, r1 = 0.27, r2 = i % 2 ? 0.4 : 0.5;
        c.beginPath();
        c.moveTo(Math.cos(a - 0.12) * r1, Math.sin(a - 0.12) * r1);
        c.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        c.lineTo(Math.cos(a + 0.12) * r1, Math.sin(a + 0.12) * r1);
        c.closePath(); c.fill();
      }
      break;
    case 'hermes': // caducée
      c.lineWidth = 0.06;
      c.beginPath(); c.moveTo(0, 0.5); c.lineTo(0, -0.35); c.stroke();
      c.beginPath(); c.arc(0, -0.4, 0.07, 0, Math.PI * 2); c.fill();
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(0.02 * s, -0.3);
        c.quadraticCurveTo(0.3 * s, -0.55, 0.5 * s, -0.42);
        c.quadraticCurveTo(0.35 * s, -0.33, 0.42 * s, -0.27);
        c.quadraticCurveTo(0.25 * s, -0.22, 0.3 * s, -0.16);
        c.quadraticCurveTo(0.15 * s, -0.15, 0.02 * s, -0.2); c.closePath(); c.fill();
      }
      c.lineWidth = 0.05;
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(0, 0.42);
        for (let y = 0.42; y >= -0.15; y -= 0.02) c.lineTo(Math.sin((0.42 - y) * 11) * 0.16 * s, y);
        c.stroke();
      }
      break;
    case 'hades': // bident
      c.lineWidth = 0.08;
      c.beginPath(); c.moveTo(0, 0.5); c.lineTo(0, -0.05); c.stroke();
      c.beginPath(); c.moveTo(-0.22, -0.38); c.lineTo(-0.22, -0.1); c.quadraticCurveTo(-0.22, 0.05, 0, 0.05);
      c.quadraticCurveTo(0.22, 0.05, 0.22, -0.1); c.lineTo(0.22, -0.38); c.stroke();
      for (const x of [-0.22, 0.22]) { c.beginPath(); c.moveTo(x - 0.09, -0.36); c.lineTo(x, -0.54); c.lineTo(x + 0.09, -0.36); c.closePath(); c.fill(); }
      break;
  }
  c.restore();
}

export function iconCanvas(god, size = 128, fg = '#fff', bg = null) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const c = cv.getContext('2d');
  if (bg) { c.fillStyle = bg; c.beginPath(); c.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); c.fill(); }
  c.translate(size / 2, size / 2); c.scale(size * 0.78, size * 0.78);
  c.fillStyle = fg; c.strokeStyle = fg;
  drawIcon(c, god);
  return cv;
}

// Texture d'insert : disque clair, motif sombre (sera teinté par la couleur de la lampe)
export function insertCanvas(kind, label) {
  const s = 128;
  const cv = document.createElement('canvas'); cv.width = cv.height = s;
  const c = cv.getContext('2d');
  const g = c.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.75, '#e8e8e8'); g.addColorStop(1, '#9a9a9a');
  c.fillStyle = g; c.fillRect(0, 0, s, s);
  c.fillStyle = 'rgba(20,16,10,0.85)'; c.strokeStyle = 'rgba(20,16,10,0.85)';
  if (kind === 'god') {
    c.save(); c.translate(s / 2, s / 2); c.scale(s * 0.66, s * 0.66); drawIcon(c, label); c.restore();
  } else if (kind === 'text') {
    c.font = `bold ${label.length > 2 ? 46 : 70}px ${SERIF}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(label, s / 2, s / 2 + 4);
  }
  return cv;
}

// ───────────────────────── marbre ─────────────────────────
export function marbleCanvas(seed = 7, dark = false, size = 512) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const c = cv.getContext('2d');
  const r = rng(seed);
  c.fillStyle = dark ? '#121018' : '#e9e3d6'; c.fillRect(0, 0, size, size);
  for (let i = 0; i < 40; i++) {
    const g = c.createRadialGradient(r() * size, r() * size, 0, r() * size, r() * size, 60 + r() * 140);
    g.addColorStop(0, dark ? 'rgba(60,40,90,0.18)' : 'rgba(200,190,170,0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, size, size);
  }
  const veins = dark ? 22 : 30;
  for (let v = 0; v < veins; v++) {
    let x = r() * size, y = r() * size, a = r() * Math.PI * 2;
    c.strokeStyle = dark ? `rgba(${180 + r() * 60},${120 + r() * 60},255,${0.15 + r() * 0.25})` : `rgba(90,85,80,${0.08 + r() * 0.25})`;
    c.lineWidth = 0.5 + r() * 2.2;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 80; k++) {
      a += (r() - 0.5) * 0.6; x += Math.cos(a) * 6; y += Math.sin(a) * 6;
      c.lineTo(x, y);
    }
    c.stroke();
  }
  return cv;
}

// ───────────────────────── frise grecque ─────────────────────────
function meanderTile(px, color) {
  const cv = document.createElement('canvas'); cv.width = cv.height = px;
  const c = cv.getContext('2d');
  const u = px / 10;
  c.strokeStyle = color; c.lineWidth = u * 1.1; c.lineCap = 'square';
  c.beginPath();
  c.moveTo(0, 9.3 * u); c.lineTo(10 * u, 9.3 * u);
  c.moveTo(0, 0.7 * u); c.lineTo(10 * u, 0.7 * u);
  c.moveTo(1.5 * u, 9.3 * u); c.lineTo(1.5 * u, 2.6 * u); c.lineTo(8 * u, 2.6 * u); c.lineTo(8 * u, 7.4 * u);
  c.lineTo(4 * u, 7.4 * u); c.lineTo(4 * u, 4.8 * u); c.lineTo(6 * u, 4.8 * u);
  c.stroke();
  return cv;
}

function meanderStrip(c, x, y, len, th, vertical, color) {
  const tile = meanderTile(Math.round(th), color);
  c.save();
  c.translate(x, y);
  if (vertical) c.rotate(Math.PI / 2);
  for (let p = 0; p < len; p += th) c.drawImage(tile, p, -th, th, th);
  c.restore();
}

// ───────────────────────── plateau ─────────────────────────
export function playfieldCanvas(T, S = 18) {
  const H = L - Y_MIN;
  const cv = document.createElement('canvas');
  cv.width = Math.round(W * S); cv.height = Math.round(H * S);
  const c = cv.getContext('2d');
  const X = (x) => x * S, Y = (y) => (L - y) * S;
  const r = rng(42);

  // fond : ciel nocturne en haut, marbre noir en bas
  const bg = c.createLinearGradient(0, 0, 0, cv.height);
  bg.addColorStop(0, '#04061a');
  bg.addColorStop(0.18, '#0b1647');
  bg.addColorStop(0.33, '#1a2a6c');
  bg.addColorStop(0.46, '#0d1230');
  bg.addColorStop(0.55, '#08080f');
  bg.addColorStop(1, '#060609');
  c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height);

  // étoiles
  for (let i = 0; i < 520; i++) {
    const x = r() * cv.width, y = r() * cv.height * 0.42;
    const s = r() < 0.08 ? 2.2 : 0.6 + r() * 1.1;
    c.fillStyle = `rgba(255,${230 + r() * 25},${200 + r() * 55},${0.25 + r() * 0.75})`;
    c.beginPath(); c.arc(x, y, s, 0, Math.PI * 2); c.fill();
  }
  // constellations discrètes
  c.strokeStyle = 'rgba(160,190,255,0.18)'; c.lineWidth = 1.2;
  for (let k = 0; k < 4; k++) {
    let x = X(6 + r() * 40), y = Y(88 + r() * 16);
    c.beginPath(); c.moveTo(x, y);
    for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 140; y += (r() - 0.5) * 90; c.lineTo(x, y); }
    c.stroke();
  }

  // le mont Olympe
  const peaks = [[0, 64], [4, 70], [9, 76], [14, 82], [18, 79], [23.5, 92], [28, 85], [33, 89], [38, 80], [43, 76], [47, 70], [52, 66]];
  const mg = c.createLinearGradient(0, Y(92), 0, Y(60));
  mg.addColorStop(0, '#3a4a8f'); mg.addColorStop(0.5, '#1d2656'); mg.addColorStop(1, '#0c1028');
  c.fillStyle = mg;
  c.beginPath(); c.moveTo(X(0), Y(56));
  for (const [x, y] of peaks) c.lineTo(X(x), Y(y));
  c.lineTo(X(52), Y(56)); c.closePath(); c.fill();
  // neige
  c.fillStyle = 'rgba(230,240,255,0.32)';
  for (let i = 1; i < peaks.length - 1; i++) {
    const [x, y] = peaks[i];
    if (y < 78) continue;
    c.beginPath(); c.moveTo(X(x), Y(y));
    c.lineTo(X(x - 2.2), Y(y - 3.5)); c.lineTo(X(x - 0.8), Y(y - 2.6)); c.lineTo(X(x), Y(y - 4));
    c.lineTo(X(x + 1), Y(y - 2.5)); c.lineTo(X(x + 2.4), Y(y - 3.6)); c.closePath(); c.fill();
  }
  // nuages au pied de la montagne
  for (let i = 0; i < 60; i++) {
    const x = X(r() * 52), y = Y(56 + r() * 16), rad = S * (3 + r() * 6);
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(210,220,255,${0.08 + r() * 0.1})`); g.addColorStop(1, 'rgba(210,220,255,0)');
    c.fillStyle = g; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // veines dorées du marbre noir (bas du plateau)
  c.save();
  c.beginPath(); c.rect(0, Y(54), cv.width, cv.height); c.clip();
  for (let v = 0; v < 26; v++) {
    let x = r() * cv.width, y = Y(-8 + r() * 60), a = r() * Math.PI * 2;
    c.strokeStyle = r() < 0.6 ? `rgba(212,170,80,${0.07 + r() * 0.12})` : `rgba(255,255,255,${0.03 + r() * 0.05})`;
    c.lineWidth = 0.6 + r() * 2;
    c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 90; k++) { a += (r() - 0.5) * 0.5; x += Math.cos(a) * 9; y += Math.sin(a) * 9; c.lineTo(x, y); }
    c.stroke();
  }
  c.restore();

  // rayons de soleil derrière l'emblème
  const EC = [23.5, 36];
  c.save();
  c.translate(X(EC[0]), Y(EC[1]));
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const g = c.createLinearGradient(0, 0, Math.cos(a) * S * 22, Math.sin(a) * S * 22);
    g.addColorStop(0, 'rgba(255,200,90,0.16)'); g.addColorStop(1, 'rgba(255,200,90,0)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, 0);
    c.lineTo(Math.cos(a - 0.035) * S * 22, Math.sin(a - 0.035) * S * 22);
    c.lineTo(Math.cos(a + 0.035) * S * 22, Math.sin(a + 0.035) * S * 22); c.fill();
  }
  c.restore();

  // couloirs de tir colorés depuis l'emblème
  const shots = [
    { to: [12.5, 52], god: 'poseidon' }, { to: [34.5, 52], god: 'hermes' }, { to: [23.5, 59], god: 'ares' },
    { to: [3.2, 47], god: 'apollon' }, { to: [44.2, 49], god: 'apollon' }, { to: [38.6, 40.5], god: 'hades' },
    { to: [2.6, 36.5], god: 'athena' },
  ];
  for (const s of shots) {
    const col = GOD[s.god].color;
    const g = c.createLinearGradient(X(EC[0]), Y(EC[1]), X(s.to[0]), Y(s.to[1]));
    g.addColorStop(0, hexA(col, 0)); g.addColorStop(0.5, hexA(col, 0.16)); g.addColorStop(1, hexA(col, 0.34));
    c.strokeStyle = g; c.lineWidth = S * 2.4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(X(EC[0]), Y(EC[1])); c.lineTo(X(s.to[0]), Y(s.to[1])); c.stroke();
  }

  // emblème central
  c.save();
  c.translate(X(EC[0]), Y(EC[1]));
  const eg = c.createRadialGradient(0, 0, 0, 0, 0, S * 12.5);
  eg.addColorStop(0, 'rgba(255,190,80,0.25)'); eg.addColorStop(0.6, 'rgba(255,190,80,0.06)'); eg.addColorStop(1, 'rgba(255,190,80,0)');
  c.fillStyle = eg; c.beginPath(); c.arc(0, 0, S * 12.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#07070d'; c.beginPath(); c.arc(0, 0, S * 6.2, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#d6a64a'; c.lineWidth = S * 0.3;
  c.beginPath(); c.arc(0, 0, S * 6.2, 0, Math.PI * 2); c.stroke();
  c.lineWidth = S * 0.12; c.beginPath(); c.arc(0, 0, S * 5.4, 0, Math.PI * 2); c.stroke();
  // frise circulaire
  c.lineWidth = S * 0.16;
  for (let i = 0; i < 28; i++) {
    const a0 = (i / 28) * Math.PI * 2, a1 = ((i + 0.6) / 28) * Math.PI * 2;
    c.beginPath(); c.arc(0, 0, S * 5.8, a0, a1); c.stroke();
    c.beginPath(); c.moveTo(Math.cos(a1) * S * 5.55, Math.sin(a1) * S * 5.55); c.lineTo(Math.cos(a1) * S * 6.05, Math.sin(a1) * S * 6.05); c.stroke();
  }
  // couronne de laurier (moitié basse)
  c.fillStyle = '#c9a24a';
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const a = Math.PI / 2 + side * (0.25 + i * 0.17);
      const rr = S * 7.3;
      c.save(); c.translate(Math.cos(a) * rr, Math.sin(a) * rr); c.rotate(a + side * 0.9);
      c.beginPath(); c.ellipse(0, 0, S * 0.75, S * 0.28, 0, 0, Math.PI * 2); c.fill(); c.restore();
    }
  }
  c.restore();

  // emplacements des 7 dieux (inserts) autour de l'emblème
  godSlots().forEach(([x, y], i) => {
    c.fillStyle = '#05050a'; c.beginPath(); c.arc(X(x), Y(y), S * 1.75, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#d6a64a'; c.lineWidth = S * 0.18; c.beginPath(); c.arc(X(x), Y(y), S * 1.75, 0, Math.PI * 2); c.stroke();
  });

  // gros pictogrammes discrets
  const ghost = (god, x, y, size, a = 0.12) => {
    c.save(); c.globalAlpha = a; c.translate(X(x), Y(y)); c.scale(S * size, S * size);
    c.fillStyle = GOD[god].color; c.strokeStyle = GOD[god].color; drawIcon(c, god); c.restore();
  };
  ghost('zeus', 23.5, 77, 9, 0.18);
  ghost('poseidon', 12.5, 66, 6, 0.1);
  ghost('hermes', 34.5, 66, 6, 0.1);
  ghost('athena', 9, 38, 5, 0.12);

  // lueurs sous les bumpers
  for (const b of T.bumpers) {
    const g = c.createRadialGradient(X(b.x), Y(b.y), S * 2, X(b.x), Y(b.y), S * 5.5);
    g.addColorStop(0, 'rgba(255,210,63,0.45)'); g.addColorStop(1, 'rgba(255,210,63,0)');
    c.fillStyle = g; c.beginPath(); c.arc(X(b.x), Y(b.y), S * 5.5, 0, Math.PI * 2); c.fill();
  }
  // éclairs peints entre les bumpers
  c.strokeStyle = 'rgba(255,240,170,0.45)'; c.lineWidth = 2;
  const bolt = (a, b) => {
    c.beginPath(); c.moveTo(X(a.x), Y(a.y));
    for (let k = 1; k < 8; k++) { const t = k / 8; c.lineTo(X(a.x + (b.x - a.x) * t + (r() - 0.5) * 1.6), Y(a.y + (b.y - a.y) * t + (r() - 0.5) * 1.6)); }
    c.lineTo(X(b.x), Y(b.y)); c.stroke();
  };
  const B = T.bumpers; bolt(B[0], B[1]); bolt(B[1], B[2]); bolt(B[2], B[0]);

  // portail d'Hadès : brasier violet
  {
    const s = T.scoop;
    const g = c.createRadialGradient(X(s.x), Y(s.y), 0, X(s.x), Y(s.y), S * 7);
    g.addColorStop(0, 'rgba(180,92,255,0.6)'); g.addColorStop(0.4, 'rgba(120,40,200,0.25)'); g.addColorStop(1, 'rgba(80,0,160,0)');
    c.fillStyle = g; c.beginPath(); c.arc(X(s.x), Y(s.y), S * 7, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * (0.9 + r() * 0.9), d = S * (3.2 + r() * 2);
      c.fillStyle = `rgba(${150 + r() * 80},60,255,${0.18 + r() * 0.2})`;
      c.beginPath(); c.ellipse(X(s.x) + Math.cos(a) * d, Y(s.y) - Math.sin(a) * d, S * 0.4, S * 1.3, -a + Math.PI / 2, 0, Math.PI * 2); c.fill();
    }
  }
  // vagues de Poséidon sous la rampe gauche
  c.strokeStyle = 'rgba(47,213,255,0.22)'; c.lineWidth = 2;
  for (let k = 0; k < 6; k++) {
    c.beginPath();
    for (let x = 6; x <= 19; x += 0.25) {
      const y = 46.5 + k * 1.2 + Math.sin(x * 1.4 + k) * 0.35;
      if (x === 6) c.moveTo(X(x), Y(y)); else c.lineTo(X(x), Y(y));
    }
    c.stroke();
  }

  // textes
  const label = (txt, x, y, size, color, rot = 0, alpha = 0.95) => {
    c.save(); c.translate(X(x), Y(y)); c.rotate(rot);
    c.font = `bold ${S * size}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.globalAlpha = alpha;
    c.lineWidth = S * 0.25; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.strokeText(txt, 0, 0);
    c.fillStyle = color; c.fillText(txt, 0, 0); c.restore();
  };
  label('POSÉIDON', 12.5, 44.3, 1.15, GOD.poseidon.color);
  label('HERMÈS', 34.5, 44.3, 1.15, GOD.hermes.color);
  label('ARÈS', 23.5, 50.6, 1.15, GOD.ares.color);
  label('APOLLON', 7.2, 52.5, 0.95, GOD.apollon.color, -Math.PI / 2.6);
  label('APOLLON', 39.8, 53.2, 0.95, GOD.apollon.color, Math.PI / 2.6);
  label('ATHÉNA', 5.2, 37, 0.95, GOD.athena.color, -Math.PI / 2);
  label('HADÈS', 34.6, 37.6, 1.0, GOD.hades.color, Math.PI / 4.5);
  label('STYX', 2.25, 13, 0.8, '#b45cff', -Math.PI / 2, 0.8);
  label('STYX', 44.75, 13, 0.8, '#b45cff', Math.PI / 2, 0.8);
  label('ΟΛΥΜΠΟΣ', 23.5, 26.6, 1.25, '#e2b65a');
  label('ΖΕΥΣ', 23.5, 69.2, 1.3, GOD.zeus.color, 0, 0.8);

  // ── illustrations ──
  drawMedusa(c, X(23.5), Y(15.2), S * 2.7);
  drawPegasus(c, X(37.5), Y(83), S * 6.5);
  label('ΠΗΓΑΣΟΣ', 37.5, 77.6, 0.7, 'rgba(220,230,255,0.7)', 0, 0.8);
  drawAmphora(c, X(12.2), Y(31.5), S * 5);
  drawAmphora(c, X(35.0), Y(30.6), S * 5, true);
  // les douze Olympiens en arc sous l'emblème
  {
    const names = ['ZEUS', 'HÉRA', 'POSÉIDON', 'DÉMÉTER', 'ATHÉNA', 'APOLLON', 'ARTÉMIS', 'ARÈS', 'APHRODITE', 'HÉPHAÏSTOS', 'HERMÈS', 'DIONYSOS'];
    const txt = names.join(' · ');
    c.save(); c.translate(X(EC[0]), Y(EC[1]));
    c.font = `bold ${S * 0.52}px ${SERIF}`; c.fillStyle = 'rgba(226,182,90,0.75)'; c.textAlign = 'center'; c.textBaseline = 'middle';
    const rad = S * 11.6;
    const total = c.measureText(txt).width;
    let a = Math.PI / 2 + total / rad / 2;           // texte centré en bas, lu de gauche à droite
    for (const ch of txt) {
      const wch = c.measureText(ch).width;
      a -= wch / rad / 2;
      c.save(); c.rotate(a); c.translate(rad, 0); c.rotate(-Math.PI / 2); c.fillText(ch, 0, 0); c.restore();
      a -= wch / rad / 2;
    }
    c.restore();
  }
  // chevrons peints sur les couloirs de tir
  for (const s of shots) {
    const col = GOD[s.god].color;
    const dx = s.to[0] - EC[0], dy = s.to[1] - EC[1], L2 = Math.hypot(dx, dy);
    const ux = dx / L2, uy = dy / L2;
    for (let k = 0; k < 3; k++) {
      const d = L2 * (0.5 + k * 0.09);
      const px = EC[0] + ux * d, py = EC[1] + uy * d;
      c.save(); c.translate(X(px), Y(py)); c.rotate(Math.atan2(-uy, ux));
      c.strokeStyle = hexA(col, 0.35 + k * 0.15); c.lineWidth = S * 0.28; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-S * 0.45, -S * 0.7); c.lineTo(S * 0.35, 0); c.lineTo(-S * 0.45, S * 0.7); c.stroke();
      c.restore();
    }
  }
  // étoiles nommées
  label('ΩΡΙΩΝ', 8, 101, 0.55, 'rgba(170,190,255,0.55)', 0, 0.7);
  label('ΑΝΔΡΟΜΕΔΑ', 44, 97, 0.55, 'rgba(170,190,255,0.55)', 0, 0.7);

  // multiplicateurs
  for (let i = 0; i < 5; i++) {
    const x = 19.5 + i * 2, y = 22.2;
    c.fillStyle = '#05050a'; c.beginPath(); c.arc(X(x), Y(y), S * 0.95, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#a07a30'; c.lineWidth = S * 0.1; c.stroke();
  }

  // frises latérales
  meanderStrip(c, X(0.15), Y(52), (52 - Y_MIN - 2) * S, S * 1.1, true, 'rgba(214,166,74,0.55)');
  meanderStrip(c, X(46.85), Y(48), (48 - Y_MIN - 2) * S, S * 1.1, true, 'rgba(214,166,74,0.55)');

  // couloir de lancement : bois sombre
  const wood = c.createLinearGradient(X(47), 0, X(52), 0);
  wood.addColorStop(0, '#1d120a'); wood.addColorStop(0.5, '#3a2414'); wood.addColorStop(1, '#1d120a');
  c.fillStyle = wood; c.fillRect(X(47.05), Y(72), X(4.9), Y(Y_MIN) - Y(72));
  for (let y = 10; y < 68; y += 9) {
    c.fillStyle = 'rgba(255,200,90,0.5)';
    c.beginPath(); c.moveTo(X(49.5), Y(y + 2)); c.lineTo(X(48.6), Y(y)); c.lineTo(X(50.4), Y(y)); c.closePath(); c.fill();
  }

  return cv;
}

export function godSlots() {
  // 7 emplacements en arc au-dessus de l'emblème
  const out = [];
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.94 - (i / 6) * 0.88);
    out.push([23.5 + Math.cos(a) * 9.6, 36 + Math.sin(a) * 8.2 - 0.6]);
  }
  return out;
}

// ───────────────────────── fronton (panneau du fond) ─────────────────────────
export function backboardCanvas() {
  const cv = document.createElement('canvas'); cv.width = 1536; cv.height = 768;
  const c = cv.getContext('2d');
  const r = rng(9);
  const g = c.createLinearGradient(0, 0, 0, 768);
  g.addColorStop(0, '#02030d'); g.addColorStop(0.45, '#141e55'); g.addColorStop(0.78, '#5b3570'); g.addColorStop(1, '#e0904c');
  c.fillStyle = g; c.fillRect(0, 0, 1536, 768);
  for (let i = 0; i < 500; i++) { c.fillStyle = `rgba(255,255,255,${r() * 0.8})`; c.fillRect(r() * 1536, r() * 480, 1.6, 1.6); }
  // voie lactée
  for (let i = 0; i < 90; i++) {
    const x = r() * 1536, y = 120 + x * 0.12 + (r() - 0.5) * 120, rad = 30 + r() * 80;
    const gg = c.createRadialGradient(x, y, 0, x, y, rad);
    gg.addColorStop(0, 'rgba(180,170,255,0.06)'); gg.addColorStop(1, 'rgba(180,170,255,0)');
    c.fillStyle = gg; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const tx = 768;
  // titre
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = `bold 150px ${SERIF}`;
  c.shadowColor = 'rgba(255,190,80,0.9)'; c.shadowBlur = 40;
  const tg = c.createLinearGradient(0, 40, 0, 190);
  tg.addColorStop(0, '#fff4c4'); tg.addColorStop(0.5, '#e2b04a'); tg.addColorStop(1, '#8a5a18');
  c.fillStyle = tg; c.fillText('OLYMPOS', tx, 112);
  c.strokeStyle = 'rgba(80,40,0,0.6)'; c.lineWidth = 2; c.strokeText('OLYMPOS', tx, 112);
  c.shadowBlur = 0;
  c.font = `italic 38px ${SERIF}`; c.fillStyle = '#f0d9a0';
  c.fillText('— le flipper des dieux —', tx, 200);
  // icônes des dieux de part et d'autre
  const gods = ['poseidon', 'athena', 'ares', 'apollon', 'hermes', 'hades'];
  gods.forEach((god, i) => {
    const x = i < 3 ? 110 + i * 130 : 1536 - 110 - (5 - i) * 130;
    c.save(); c.translate(x, 140); c.shadowColor = GOD[god].color; c.shadowBlur = 25;
    c.scale(80, 80); c.fillStyle = GOD[god].color; c.strokeStyle = GOD[god].color; drawIcon(c, god); c.restore();
  });
  meanderStrip(c, 0, 26, 1536, 26, false, '#d6a64a');
  return cv;
}

function hexA(h, a) {
  const n = parseInt(h.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// ───────────────────────── illustrations supplémentaires ─────────────────────────
// Méduse (tête aux serpents), centrée en (x, y) pixels, rayon s pixels
export function drawMedusa(c, x, y, s) {
  c.save(); c.translate(x, y);
  const r = rng(77);
  // serpents
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    c.strokeStyle = i % 2 ? '#3f8f5a' : '#2d6e46'; c.lineWidth = s * 0.09; c.lineCap = 'round';
    c.beginPath();
    for (let k = 0; k <= 20; k++) {
      const t = k / 20, rr = s * (0.62 + t * 0.62);
      const aa = a + Math.sin(t * 9 + i) * 0.22;
      const px = Math.cos(aa) * rr, py = Math.sin(aa) * rr;
      k ? c.lineTo(px, py) : c.moveTo(px, py);
    }
    c.stroke();
    const ha = a + Math.sin(9 + i) * 0.22, hr = s * 1.25;
    c.fillStyle = '#2d6e46'; c.beginPath(); c.ellipse(Math.cos(ha) * hr, Math.sin(ha) * hr, s * 0.1, s * 0.07, ha, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(Math.cos(ha) * hr, Math.sin(ha) * hr, s * 0.025, 0, Math.PI * 2); c.fill();
  }
  // visage de bronze
  const g = c.createRadialGradient(-s * 0.2, -s * 0.25, s * 0.1, 0, 0, s * 0.7);
  g.addColorStop(0, '#f3c98a'); g.addColorStop(0.6, '#b9793a'); g.addColorStop(1, '#5a3412');
  c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, s * 0.58, s * 0.66, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#3a1f08'; c.lineWidth = s * 0.03; c.stroke();
  // yeux brillants, sourcils, bouche
  for (const sx of [-1, 1]) {
    c.fillStyle = '#fff4c4'; c.beginPath(); c.ellipse(sx * s * 0.2, -s * 0.1, s * 0.12, s * 0.07, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1a8a4a'; c.beginPath(); c.arc(sx * s * 0.2, -s * 0.1, s * 0.05, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#3a1f08'; c.lineWidth = s * 0.04;
    c.beginPath(); c.moveTo(sx * s * 0.08, -s * 0.24); c.lineTo(sx * s * 0.34, -s * 0.2); c.stroke();
  }
  c.beginPath(); c.moveTo(0, -s * 0.05); c.lineTo(-s * 0.06, s * 0.14); c.lineTo(s * 0.06, s * 0.14); c.stroke();
  c.fillStyle = '#4a1a08'; c.beginPath(); c.ellipse(0, s * 0.32, s * 0.2, s * 0.09, 0, 0, Math.PI); c.fill();
  c.fillStyle = '#fff'; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * s * 0.1, s * 0.32); c.lineTo(sx * s * 0.07, s * 0.42); c.lineTo(sx * s * 0.13, s * 0.32); c.fill(); }
  c.restore();
}

// Pégase en silhouette argentée, (x, y) = centre du corps, s = échelle (≈ longueur du corps)
export function drawPegasus(c, x, y, s, color = 'rgba(220,230,255,0.75)') {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = color; c.strokeStyle = color; c.lineCap = 'round'; c.lineJoin = 'round';
  // corps
  c.beginPath(); c.ellipse(0, 0, 0.5, 0.2, -0.1, 0, Math.PI * 2); c.fill();
  // encolure et tête
  c.beginPath(); c.moveTo(0.3, -0.12); c.quadraticCurveTo(0.45, -0.45, 0.62, -0.62); c.lineTo(0.85, -0.55);
  c.quadraticCurveTo(0.9, -0.48, 0.82, -0.45); c.lineTo(0.66, -0.42); c.quadraticCurveTo(0.55, -0.2, 0.48, 0.05); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(0.62, -0.63); c.lineTo(0.6, -0.75); c.lineTo(0.68, -0.64); c.fill();
  // crinière
  c.lineWidth = 0.04;
  for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0.33 + i * 0.05, -0.2 - i * 0.07); c.quadraticCurveTo(0.2 + i * 0.04, -0.25 - i * 0.07, 0.18 + i * 0.05, -0.15 - i * 0.08); c.stroke(); }
  // pattes (galop)
  c.lineWidth = 0.065;
  const leg = (x0, y0, x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  leg(0.3, 0.1, 0.52, 0.28, 0.66, 0.2);
  leg(0.22, 0.12, 0.35, 0.36, 0.3, 0.52);
  leg(-0.32, 0.1, -0.5, 0.3, -0.72, 0.36);
  leg(-0.25, 0.12, -0.3, 0.38, -0.2, 0.52);
  // queue
  c.lineWidth = 0.05;
  for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-0.48, -0.05); c.quadraticCurveTo(-0.75, -0.1 + i * 0.05, -0.85, 0.15 + i * 0.08); c.stroke(); }
  // ailes déployées
  for (const [ox, sc] of [[-0.02, 1], [0.12, 0.8]]) {
    c.save(); c.translate(ox, -0.12); c.scale(sc, sc);
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-0.15 - i * 0.06, -0.35 - i * 0.05, -0.32 - i * 0.07, -0.62 - i * 0.02 + i * i * 0.01);
      c.quadraticCurveTo(-0.12 - i * 0.05, -0.3 - i * 0.04, 0.05, -0.02);
      c.fill();
    }
    c.restore();
  }
  c.restore();
}

// Amphore à figures noires (hoplite), (x, y) = centre, s = hauteur en pixels
export function drawAmphora(c, x, y, s, flip = false) {
  c.save(); c.translate(x, y); c.scale(s, s); if (flip) c.scale(-1, 1);
  const body = new Path2D();
  body.moveTo(-0.12, -0.5); body.lineTo(0.12, -0.5); body.lineTo(0.1, -0.38);
  body.bezierCurveTo(0.42, -0.28, 0.4, 0.2, 0.14, 0.4); body.lineTo(0.16, 0.5); body.lineTo(-0.16, 0.5); body.lineTo(-0.14, 0.4);
  body.bezierCurveTo(-0.4, 0.2, -0.42, -0.28, -0.1, -0.38); body.closePath();
  const g = c.createLinearGradient(-0.35, 0, 0.35, 0);
  g.addColorStop(0, '#7a3412'); g.addColorStop(0.45, '#d9733a'); g.addColorStop(1, '#6a2a0c');
  c.fillStyle = g; c.fill(body);
  c.lineWidth = 0.012; c.strokeStyle = '#1a0a04'; c.stroke(body);
  // anses
  c.lineWidth = 0.035; c.strokeStyle = '#1a0a04';
  c.beginPath(); c.moveTo(-0.1, -0.42); c.quadraticCurveTo(-0.32, -0.45, -0.25, -0.22); c.stroke();
  c.beginPath(); c.moveTo(0.1, -0.42); c.quadraticCurveTo(0.32, -0.45, 0.25, -0.22); c.stroke();
  // bandes et frise
  c.fillStyle = '#1a0a04';
  c.fillRect(-0.3, -0.24, 0.6, 0.03); c.fillRect(-0.3, 0.22, 0.6, 0.03);
  for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(i * 0.05, 0.25); c.lineTo(i * 0.05 + 0.025, 0.33); c.lineTo(i * 0.05 + 0.05, 0.25); c.fill(); }
  // hoplite
  c.save(); c.translate(0, -0.02);
  c.beginPath(); c.arc(0.02, -0.13, 0.035, 0, Math.PI * 2); c.fill();                    // tête
  c.beginPath(); c.moveTo(-0.01, -0.17); c.quadraticCurveTo(0.03, -0.24, 0.08, -0.2); c.lineTo(0.03, -0.15); c.fill(); // cimier
  c.beginPath(); c.moveTo(-0.02, -0.09); c.lineTo(0.06, -0.09); c.lineTo(0.05, 0.05); c.lineTo(-0.01, 0.05); c.fill(); // torse
  c.lineWidth = 0.025;
  c.beginPath(); c.moveTo(0.0, 0.05); c.lineTo(-0.06, 0.17); c.moveTo(0.04, 0.05); c.lineTo(0.1, 0.17); c.stroke(); // jambes
  c.beginPath(); c.arc(-0.06, -0.03, 0.075, 0, Math.PI * 2); c.fill();                    // bouclier
  c.fillStyle = '#d9733a'; c.beginPath(); c.arc(-0.06, -0.03, 0.03, 0, Math.PI * 2); c.fill();
  c.lineWidth = 0.012; c.strokeStyle = '#1a0a04';
  c.beginPath(); c.moveTo(0.12, -0.24); c.lineTo(-0.02, 0.2); c.stroke();                  // lance
  c.restore();
  c.restore();
}

// Disque du tourbillon de Charybde
export function whirlpoolCanvas() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const c = cv.getContext('2d');
  const g = c.createRadialGradient(256, 256, 0, 256, 256, 256);
  g.addColorStop(0, '#000814'); g.addColorStop(0.35, '#043b66'); g.addColorStop(0.8, '#0d7fb0'); g.addColorStop(1, '#0a3456');
  c.fillStyle = g; c.fillRect(0, 0, 512, 512);
  c.translate(256, 256);
  for (let arm = 0; arm < 6; arm++) {
    for (let k = 0; k < 3; k++) {
      c.strokeStyle = `rgba(${150 + k * 40},${230},255,${0.5 - k * 0.12})`;
      c.lineWidth = 9 - k * 2.5;
      c.beginPath();
      for (let i = 0; i <= 80; i++) {
        const t = i / 80, r = 18 + t * 230, a = arm * (Math.PI / 3) + t * 4.2 + k * 0.08;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.stroke();
    }
  }
  // écume
  for (let i = 0; i < 160; i++) {
    const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 190;
    c.fillStyle = `rgba(230,250,255,${Math.random() * 0.6})`;
    c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 1 + Math.random() * 3, 0, Math.PI * 2); c.fill();
  }
  c.strokeStyle = '#d6a64a'; c.lineWidth = 10; c.beginPath(); c.arc(0, 0, 250, 0, Math.PI * 2); c.stroke();
  c.font = `bold 30px ${SERIF}`; c.fillStyle = '#e8f6ff'; c.textAlign = 'center';
  c.fillText('ΧΑΡΥΒΔΙΣ', 0, 12);
  return cv;
}

// Plastique décoratif imprimé (fond translucide doré, frise, icône et texte)
export function plasticCanvas(god, label, color = '#ffd23f', w = 512, h = 256) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(40,24,6,0.95)'); g.addColorStop(1, 'rgba(14,8,2,0.95)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const glow = c.createRadialGradient(w * 0.3, h * 0.5, 0, w * 0.3, h * 0.5, h * 0.9);
  glow.addColorStop(0, hexA(color, 0.55)); glow.addColorStop(1, hexA(color, 0));
  c.fillStyle = glow; c.fillRect(0, 0, w, h);
  meanderStrip(c, 0, 26, w, 22, false, '#d6a64a');
  meanderStrip(c, 0, h, w, 22, false, '#d6a64a');
  if (god) {
    c.save(); c.translate(h * 0.62, h * 0.55); c.scale(h * 0.6, h * 0.6);
    c.shadowColor = color; c.shadowBlur = 20; c.fillStyle = color; c.strokeStyle = color; drawIcon(c, god); c.restore();
  }
  c.font = `bold ${Math.round(h * 0.2)}px ${SERIF}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#f6dc9a'; c.shadowColor = '#000'; c.shadowBlur = 6;
  c.fillText(label, god ? w * 0.62 : w / 2, h * 0.56);
  return cv;
}
