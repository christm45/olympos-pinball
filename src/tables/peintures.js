// Illustrations des tables à thème, toutes dessinées par le code : plateaux, frontons, rampes, panneaux, icônes.
import * as THREE from 'three';
import { W, L, Y_MIN } from '../table.js';
import { drawIcon } from '../art.js';

const TAU = Math.PI * 2;
const GRAS = '"Arial Black", Impact, "Segoe UI Black", sans-serif', MAIN = '"Comic Sans MS", "Segoe Print", "Trebuchet MS", sans-serif';
const alea = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const toile = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return [cv, cv.getContext('2d')]; };
const mel = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
const rond = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); };
function contour(c, txt, x, y, taille, fond, bord, ep = 0.16, police = GRAS) {
  c.font = `900 ${taille}px ${police}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.strokeStyle = bord; c.lineWidth = taille * ep; c.strokeText(txt, x, y); c.fillStyle = fond; c.fillText(txt, x, y);
}
function etoile(c, x, y, r, n = 5, k = 0.45) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r * k : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
function damier(c, x, y, w, h, n, m, a = '#fff', b = '#15131c') { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { c.fillStyle = (i + j) % 2 ? a : b; c.fillRect(x + (i * w) / n, y + (j * h) / m, w / n + 0.5, h / m + 0.5); } }

export { TAU, GRAS, MAIN, alea, toile, mel, poly, rond, contour, etoile, damier };

// ───────────────────────── icônes (taille ≈ 1, centrées) ─────────────────────────
const trou = (c, fn) => { c.globalCompositeOperation = 'destination-out'; fn(); c.globalCompositeOperation = 'source-over'; };
export const ICONES_TH = {
  fete: {
    bumpers(c) { c.beginPath(); c.ellipse(0, 0.16, 0.5, 0.25, 0, 0, TAU); c.fill(); c.fillRect(-0.3, -0.16, 0.3, 0.3); c.fillRect(-0.34, -0.5, 0.05, 0.5); trou(c, () => { rond(c, 0.12, 0, 0.1); c.fill(); }); },
    rampA(c) { c.lineWidth = 0.1; c.beginPath(); c.moveTo(-0.5, 0.42); c.lineTo(-0.1, 0.42); c.stroke(); rond(c, 0, 0.02, 0.38); c.stroke(); c.beginPath(); c.moveTo(0.02, 0.42); c.lineTo(0.5, 0.42); c.stroke(); c.fillRect(-0.14, -0.3, 0.28, 0.16); },
    rampB(c) { c.beginPath(); c.ellipse(-0.05, -0.12, 0.42, 0.17, 0.35, 0, TAU); c.fill(); c.lineWidth = 0.09; for (const y of [0.24, 0.43]) { c.beginPath(); for (let i = 0; i <= 20; i++) c.lineTo(-0.5 + i * 0.05, y + Math.sin(i * 0.95) * 0.06); c.stroke(); } },
    orbits(c) { for (const [x, y, r] of [[-0.36, 0.14, 0.15], [-0.12, 0, 0.16], [0.13, 0.08, 0.16], [0.36, -0.1, 0.19]]) { rond(c, x, y, r); c.fill(); } c.lineWidth = 0.04; c.beginPath(); c.moveTo(0.36, -0.2); c.lineTo(0.28, -0.46); c.moveTo(0.4, -0.2); c.lineTo(0.5, -0.44); c.stroke(); },
    drops(c) { c.beginPath(); c.ellipse(-0.06, 0.18, 0.4, 0.23, 0, 0, TAU); c.fill(); rond(c, 0.2, -0.16, 0.21); c.fill(); poly(c, [[0.36, -0.22], [0.56, -0.12], [0.36, -0.06]]); c.fill(); trou(c, () => { rond(c, 0.24, -0.22, 0.05); c.fill(); }); },
    stands(c) { c.beginPath(); c.ellipse(0, -0.14, 0.3, 0.36, 0, 0, TAU); c.fill(); poly(c, [[0, 0.18], [0.08, 0.3], [-0.08, 0.3]]); c.fill(); c.lineWidth = 0.04; c.beginPath(); c.moveTo(0, 0.3); c.quadraticCurveTo(0.12, 0.4, 0, 0.52); c.stroke(); },
    scoop(c) { c.beginPath(); c.arc(0, -0.06, 0.38, Math.PI, 0); c.lineTo(0.38, 0.46); for (let i = 0; i < 4; i++) c.lineTo(0.28 - i * 0.19, i % 2 ? 0.46 : 0.32); c.lineTo(-0.38, 0.46); c.fill(); trou(c, () => { for (const x of [-0.14, 0.14]) { rond(c, x, -0.08, 0.08); c.fill(); } }); },
    logo(c) { c.lineWidth = 0.06; rond(c, 0, -0.08, 0.36); c.stroke(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, x = Math.cos(a) * 0.36, y = -0.08 + Math.sin(a) * 0.36; c.beginPath(); c.moveTo(0, -0.08); c.lineTo(x, y); c.lineWidth = 0.03; c.stroke(); rond(c, x, y, 0.075); c.fill(); } c.lineWidth = 0.06; c.beginPath(); c.moveTo(-0.22, 0.5); c.lineTo(0, -0.08); c.lineTo(0.22, 0.5); c.stroke(); },
  },
  mesa: {
    bumpers(c) { rond(c, 0, 0, 0.46); c.fill(); trou(c, () => { rond(c, 0, 0, 0.22); c.fill(); c.lineWidth = 0.05; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 0.36, Math.sin(a) * 0.36); c.lineTo(Math.cos(a) * 0.5, Math.sin(a) * 0.5); c.stroke(); } }); rond(c, 0, 0, 0.09); c.fill(); },
    rampA(c) { poly(c, [[-0.5, 0.42], [0.18, 0.42], [0.18, 0.02]]); c.fill(); c.lineWidth = 0.09; c.beginPath(); c.arc(0.1, 0.2, 0.52, Math.PI * 1.05, Math.PI * 1.72); c.stroke(); poly(c, [[0.24, -0.42], [0.5, -0.14], [0.14, -0.1]]); c.fill(); },
    rampB(c) { poly(c, [[-0.5, 0.45], [-0.44, -0.2], [-0.36, -0.42], [-0.16, -0.42], [-0.1, -0.1], [-0.04, 0.45]]); c.fill(); poly(c, [[0.06, 0.45], [0.12, 0], [0.2, -0.28], [0.42, -0.28], [0.46, 0.05], [0.5, 0.45]]); c.fill(); },
    orbits(c) { c.lineWidth = 0.17; c.beginPath(); c.ellipse(0, 0, 0.4, 0.28, -0.3, 0, TAU); c.stroke(); trou(c, () => { c.lineWidth = 0.03; c.setLineDash([0.08, 0.07]); c.beginPath(); c.ellipse(0, 0, 0.4, 0.28, -0.3, 0, TAU); c.stroke(); c.setLineDash([]); }); },
    drops(c) { c.fillRect(-0.5, -0.24, 1, 0.32); c.fillRect(-0.38, 0.08, 0.1, 0.38); c.fillRect(0.28, 0.08, 0.1, 0.38); trou(c, () => { for (let i = -2; i < 3; i++) { poly(c, [[i * 0.26, -0.24], [i * 0.26 + 0.13, -0.24], [i * 0.26 - 0.03, 0.08], [i * 0.26 - 0.16, 0.08]]); c.fill(); } }); },
    stands(c) { c.lineWidth = 0.15; c.beginPath(); c.moveTo(-0.18, 0.5); c.bezierCurveTo(-0.55, 0.1, 0.45, 0.05, 0.1, -0.5); c.stroke(); for (let i = 0; i < 4; i++) c.fillRect(0.26, -0.42 + i * 0.24, 0.16, 0.13); },
    scoop(c) { c.lineWidth = 0.16; c.beginPath(); c.moveTo(-0.34, 0.36); c.lineTo(0.14, -0.12); c.stroke(); rond(c, 0.22, -0.22, 0.26); c.fill(); trou(c, () => { poly(c, [[0.16, -0.24], [0.42, -0.56], [0.56, -0.4], [0.28, -0.14]]); c.fill(); }); },
    logo(c) { c.fillRect(-0.44, -0.48, 0.07, 0.98); const f = c.fillStyle; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) c.fillRect(-0.34 + i * 0.2, -0.45 + j * 0.18, 0.2, 0.18); c.fillStyle = f; c.lineWidth = 0.03; c.strokeRect(-0.34, -0.45, 0.8, 0.54); },
  },
  grenier: {
    bumpers(c) { c.fillRect(-0.05, -0.5, 0.1, 0.2); poly(c, [[-0.14, -0.32], [0.14, -0.32], [0.46, -0.06], [0.42, 0.08], [0.05, 0.5], [-0.05, 0.5], [-0.42, 0.08], [-0.46, -0.06]]); c.fill(); trou(c, () => { c.fillRect(-0.5, -0.08, 1, 0.06); c.fillRect(-0.4, 0.12, 0.8, 0.05); }); },
    rampA(c) { c.fillRect(-0.44, -0.1, 0.6, 0.34); c.fillRect(0.06, -0.38, 0.34, 0.62); c.fillRect(-0.36, -0.36, 0.13, 0.28); for (const x of [-0.3, 0, 0.27]) { rond(c, x, 0.32, 0.13); c.fill(); } trou(c, () => { c.fillRect(0.14, -0.28, 0.18, 0.18); }); },
    rampB(c) { poly(c, [[0.05, -0.5], [0.4, -0.18], [0.05, 0.2], [-0.25, -0.18]]); c.fill(); trou(c, () => { c.lineWidth = 0.035; c.beginPath(); c.moveTo(0.05, -0.5); c.lineTo(0.05, 0.2); c.moveTo(-0.25, -0.18); c.lineTo(0.4, -0.18); c.stroke(); }); c.lineWidth = 0.05; c.beginPath(); c.moveTo(0.05, 0.2); c.bezierCurveTo(-0.2, 0.3, 0.05, 0.42, -0.35, 0.5); c.stroke(); },
    orbits(c) { for (const [x, y, r] of [[-0.18, 0.12, 0.28], [0.26, 0.24, 0.19], [0.14, -0.26, 0.21]]) { rond(c, x, y, r); c.fill(); trou(c, () => { c.lineWidth = 0.045; c.beginPath(); c.arc(x - r * 0.5, y, r * 0.8, -0.9, 0.9); c.stroke(); }); } },
    drops(c) { c.lineWidth = 0.09; c.strokeRect(-0.4, -0.4, 0.8, 0.8); c.font = `900 0.66px ${GRAS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('A', 0, 0.03); },
    stands(c) { c.beginPath(); c.ellipse(0, -0.2, 0.42, 0.14, 0, 0, TAU); c.fill(); poly(c, [[-0.42, -0.12], [0.42, -0.12], [0.42, 0.34], [-0.42, 0.34]]); c.fill(); trou(c, () => { c.lineWidth = 0.05; c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(-0.42 + i * 0.14, i % 2 ? 0.28 : -0.02); c.stroke(); }); c.lineWidth = 0.06; c.beginPath(); c.moveTo(-0.4, -0.5); c.lineTo(-0.05, -0.24); c.moveTo(0.4, -0.5); c.lineTo(0.05, -0.24); c.stroke(); },
    scoop(c) { c.beginPath(); c.moveTo(-0.45, -0.08); c.quadraticCurveTo(-0.4, -0.42, 0, -0.42); c.quadraticCurveTo(0.4, -0.42, 0.45, -0.08); c.closePath(); c.fill(); c.fillRect(-0.45, -0.03, 0.9, 0.42); trou(c, () => { rond(c, 0, 0.08, 0.08); c.fill(); }); },
    logo(c) { rond(c, 0, 0, 0.44); c.fill(); trou(c, () => { rond(c, 0.2, -0.1, 0.36); c.fill(); }); etoile(c, 0.2, -0.08, 0.17); c.fill(); },
  },
  ferme: {
    bumpers(c) { poly(c, [[-0.13, -0.05], [0.13, -0.05], [0.22, 0.5], [-0.22, 0.5]]); c.fill(); c.save(); c.translate(0, -0.1); c.rotate(0.5); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.fillRect(0.06, -0.02, 0.42, 0.05); c.fillRect(0.14, 0.03, 0.34, 0.13); } c.restore(); },
    rampA(c) { c.lineWidth = 0.09; c.beginPath(); c.moveTo(-0.22, 0.5); c.lineTo(-0.12, -0.5); c.moveTo(0.22, 0.5); c.lineTo(0.12, -0.5); for (let i = 0; i < 4; i++) { const y = 0.32 - i * 0.22; c.moveTo(-0.24 + i * 0.02, y); c.lineTo(0.24 - i * 0.02, y); } c.stroke(); },
    rampB(c) { c.fillRect(-0.24, -0.26, 0.48, 0.74); c.beginPath(); c.arc(0, -0.26, 0.24, Math.PI, 0); c.fill(); trou(c, () => { for (let i = 0; i < 4; i++) c.fillRect(-0.24, -0.2 + i * 0.18, 0.48, 0.045); }); c.lineWidth = 0.06; c.beginPath(); c.ellipse(0, 0.12, 0.44, 0.13, -0.25, 0, TAU); c.stroke(); },
    orbits(c) { c.lineWidth = 0.1; rond(c, -0.22, 0.2, 0.24); c.stroke(); rond(c, 0.32, 0.31, 0.13); c.stroke(); c.fillRect(-0.05, -0.1, 0.5, 0.26); c.fillRect(-0.42, -0.44, 0.4, 0.08); c.fillRect(-0.38, -0.4, 0.06, 0.38); c.fillRect(-0.09, -0.4, 0.06, 0.38); c.fillRect(0.28, -0.36, 0.07, 0.28); },
    drops(c) { c.beginPath(); c.ellipse(0, 0.06, 0.33, 0.44, 0, 0, TAU); c.fill(); trou(c, () => { c.lineWidth = 0.05; c.beginPath(); c.moveTo(-0.34, 0.08); for (let i = 1; i < 7; i++) c.lineTo(-0.34 + i * 0.113, i % 2 ? -0.05 : 0.1); c.stroke(); }); },
    stands(c) { poly(c, [[-0.2, -0.12], [0.2, -0.12], [0.02, 0.5], [-0.04, 0.5]]); c.fill(); c.lineWidth = 0.09; c.beginPath(); for (const x of [-0.22, 0, 0.22]) { c.moveTo(0, -0.14); c.lineTo(x, -0.48); } c.stroke(); },
    scoop(c) { c.lineWidth = 0.1; c.strokeRect(-0.38, -0.2, 0.76, 0.66); c.beginPath(); c.moveTo(-0.5, -0.16); c.lineTo(0, -0.5); c.lineTo(0.5, -0.16); c.moveTo(-0.34, -0.16); c.lineTo(0.34, 0.42); c.moveTo(0.34, -0.16); c.lineTo(-0.34, 0.42); c.stroke(); },
    logo(c) { for (const [x, y, r] of [[-0.2, 0, 0.24], [0.08, -0.12, 0.25], [0.02, 0.14, 0.24], [0.4, -0.14, 0.15]]) { rond(c, x, y, r); c.fill(); } c.fillRect(-0.24, 0.2, 0.09, 0.28); c.fillRect(0.08, 0.2, 0.09, 0.28); trou(c, () => { rond(c, 0.43, -0.17, 0.035); c.fill(); }); },
  },
  zoo: {
    bumpers(c) { c.beginPath(); c.ellipse(-0.1, -0.16, 0.3, 0.28, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-0.36, -0.12, 0.14, 0.26, 0, 0, TAU); c.fill(); c.lineWidth = 0.15; c.beginPath(); c.moveTo(0.06, -0.06); c.quadraticCurveTo(0.12, 0.44, 0.34, 0.34); c.quadraticCurveTo(0.46, 0.26, 0.42, 0.12); c.stroke(); trou(c, () => { rond(c, -0.02, -0.24, 0.045); c.fill(); }); },
    rampA(c) { c.lineWidth = 0.09; c.beginPath(); c.moveTo(-0.44, -0.46); c.bezierCurveTo(-0.3, 0.5, 0.3, 0.5, 0.44, -0.46); c.stroke(); for (const [x, y, a] of [[-0.3, 0.02, -0.6], [0, 0.28, 0.2], [0.3, 0.02, 0.7]]) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.ellipse(0, 0.16, 0.09, 0.2, 0, 0, TAU); c.fill(); c.restore(); } },
    rampB(c) { c.lineWidth = 0.15; c.beginPath(); c.moveTo(-0.46, 0.36); c.bezierCurveTo(-0.1, 0.62, 0.1, 0.1, -0.2, 0.04); c.bezierCurveTo(-0.6, -0.1, -0.2, -0.56, 0.16, -0.3); c.stroke(); c.beginPath(); c.ellipse(0.26, -0.24, 0.2, 0.14, 0.4, 0, TAU); c.fill(); trou(c, () => { rond(c, 0.27, -0.29, 0.035); c.fill(); }); c.lineWidth = 0.03; c.beginPath(); c.moveTo(0.42, -0.14); c.lineTo(0.54, -0.04); c.stroke(); },
    orbits(c) { c.fillRect(-0.48, -0.12, 0.96, 0.32); c.fillRect(-0.34, -0.42, 0.6, 0.07); for (const x of [-0.32, -0.06, 0.2]) c.fillRect(x, -0.4, 0.05, 0.32); for (const x of [-0.27, 0.27]) { rond(c, x, 0.26, 0.17); c.fill(); trou(c, () => { rond(c, x, 0.26, 0.07); c.fill(); }); } },
    drops(c) { for (let i = 0; i < 4; i++) c.fillRect(-0.44 + i * 0.253, -0.44, 0.12, 0.9); c.fillRect(-0.5, -0.24, 1, 0.11); c.fillRect(-0.5, 0.16, 1, 0.11); },
    stands(c) { c.beginPath(); c.arc(-0.12, -0.18, 0.56, 0.1, Math.PI * 0.72); c.arc(-0.06, -0.34, 0.47, Math.PI * 0.72, 0.1, true); c.fill(); },
    scoop(c) { c.beginPath(); c.moveTo(-0.5, 0.45); c.quadraticCurveTo(-0.5, -0.46, 0, -0.46); c.quadraticCurveTo(0.5, -0.46, 0.5, 0.45); c.fill(); trou(c, () => { c.beginPath(); c.moveTo(-0.27, 0.46); c.quadraticCurveTo(-0.27, -0.14, 0, -0.14); c.quadraticCurveTo(0.27, -0.14, 0.27, 0.46); c.fill(); }); for (const x of [-0.09, 0.09]) { rond(c, x, 0.16, 0.05); c.fill(); } },
    logo(c) { c.beginPath(); c.ellipse(0, 0.18, 0.28, 0.24, 0, 0, TAU); c.fill(); for (const [x, y] of [[-0.36, -0.08], [-0.13, -0.32], [0.13, -0.32], [0.36, -0.08]]) { c.beginPath(); c.ellipse(x, y, 0.11, 0.15, x * 0.8, 0, TAU); c.fill(); } },
  },
  caraibes: {
    bumpers(c) { c.beginPath(); c.moveTo(-0.48, 0.14); c.lineTo(0.48, 0.14); c.quadraticCurveTo(0.36, 0.48, 0.2, 0.46); c.lineTo(-0.26, 0.46); c.closePath(); c.fill(); c.fillRect(-0.03, -0.5, 0.06, 0.62); poly(c, [[0.07, -0.44], [0.44, 0.06], [0.07, 0.06]]); c.fill(); poly(c, [[-0.07, -0.36], [-0.38, 0.06], [-0.07, 0.06]]); c.fill(); },
    rampA(c) { c.beginPath(); c.moveTo(-0.5, 0.44); c.bezierCurveTo(-0.4, -0.3, 0.1, -0.62, 0.42, -0.14); c.bezierCurveTo(0.2, -0.3, 0, -0.1, 0.14, 0.12); c.bezierCurveTo(0.24, 0.3, 0.42, 0.3, 0.5, 0.26); c.lineTo(0.5, 0.44); c.fill(); },
    rampB(c) { poly(c, [[-0.5, 0.48], [-0.16, -0.12], [0.16, -0.12], [0.5, 0.48]]); c.fill(); trou(c, () => { c.lineWidth = 0.06; c.beginPath(); c.moveTo(0, -0.12); c.lineTo(-0.04, 0.12); c.lineTo(0.06, 0.3); c.stroke(); }); for (const [x, y, r] of [[-0.16, -0.32, 0.09], [0.04, -0.42, 0.11], [0.2, -0.28, 0.07]]) { rond(c, x, y, r); c.fill(); } },
    orbits(c) { c.lineWidth = 0.1; rond(c, 0, 0, 0.27); c.stroke(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 0.48, Math.sin(a) * 0.48); c.lineWidth = 0.06; c.stroke(); } rond(c, 0, 0, 0.1); c.fill(); },
    drops(c) { c.beginPath(); c.moveTo(-0.27, -0.46); c.quadraticCurveTo(-0.46, 0, -0.27, 0.46); c.lineTo(0.27, 0.46); c.quadraticCurveTo(0.46, 0, 0.27, -0.46); c.fill(); trou(c, () => { c.fillRect(-0.5, -0.27, 1, 0.07); c.fillRect(-0.5, 0.2, 1, 0.07); }); },
    stands(c) { c.beginPath(); c.moveTo(-0.12, 0.42); c.lineTo(0.12, 0.42); c.lineTo(0.46, -0.1); c.quadraticCurveTo(0.3, -0.46, 0, -0.46); c.quadraticCurveTo(-0.3, -0.46, -0.46, -0.1); c.fill(); trou(c, () => { c.lineWidth = 0.045; c.beginPath(); for (const x of [-0.26, -0.09, 0.09, 0.26]) { c.moveTo(x * 0.25, 0.36); c.lineTo(x, -0.36); } c.stroke(); }); },
    scoop(c) { c.beginPath(); c.moveTo(-0.46, -0.06); c.quadraticCurveTo(-0.44, -0.44, 0, -0.44); c.quadraticCurveTo(0.44, -0.44, 0.46, -0.06); c.fill(); c.fillRect(-0.46, 0, 0.92, 0.42); trou(c, () => { rond(c, 0, 0.12, 0.09); c.fill(); c.fillRect(-0.03, 0.12, 0.06, 0.18); }); },
    logo(c) { c.lineWidth = 0.1; c.beginPath(); c.moveTo(-0.08, 0.5); c.quadraticCurveTo(-0.08, 0.1, 0.08, -0.16); c.stroke(); for (const [a, l] of [[-2.9, 0.44], [-2.2, 0.36], [-0.9, 0.36], [-0.2, 0.42], [0.5, 0.36], [2.6, 0.36]]) { c.save(); c.translate(0.08, -0.16); c.rotate(a); c.beginPath(); c.ellipse(l * 0.55, 0, l * 0.58, 0.075, 0, 0, TAU); c.fill(); c.restore(); } },
  },
  espace: {
    bumpers(c) { rond(c, 0, 0, 0.29); c.fill(); c.lineWidth = 0.08; c.beginPath(); c.ellipse(0, 0, 0.5, 0.15, -0.4, -0.25, Math.PI + 0.25); c.stroke(); },
    rampA(c) { for (let i = 0; i < 3; i++) { const y = -0.4 + i * 0.3; poly(c, [[-0.36, y + 0.28], [0, y], [0.36, y + 0.28], [0.36, y + 0.42], [0, y + 0.14], [-0.36, y + 0.42]]); c.fill(); } },
    rampB(c) { c.lineWidth = 0.1; for (const s of [0, Math.PI]) { c.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20, a = s + u * 3.6; c.lineTo(Math.cos(a) * u * 0.48, Math.sin(a) * u * 0.34); } c.stroke(); } rond(c, 0, 0, 0.12); c.fill(); },
    orbits(c) { rond(c, 0, 0, 0.2); c.fill(); c.lineWidth = 0.05; c.beginPath(); c.ellipse(0, 0, 0.48, 0.3, 0.5, 0, TAU); c.stroke(); rond(c, 0.4, -0.12, 0.1); c.fill(); },
    drops(c) { for (const x of [-0.5, 0.14]) c.fillRect(x, -0.3, 0.36, 0.6); c.fillRect(-0.16, -0.05, 0.32, 0.1); trou(c, () => { c.lineWidth = 0.035; c.beginPath(); for (const x of [-0.32, 0.32]) { c.moveTo(x, -0.3); c.lineTo(x, 0.3); } for (const y of [-0.1, 0.1]) { c.moveTo(-0.5, y); c.lineTo(-0.16, y); c.moveTo(0.16, y); c.lineTo(0.5, y); } c.stroke(); }); },
    stands(c) { c.save(); c.rotate(-0.7); c.beginPath(); c.arc(0, -0.05, 0.36, 0, Math.PI); c.fill(); c.fillRect(-0.03, -0.38, 0.06, 0.34); rond(c, 0, -0.4, 0.08); c.fill(); c.restore(); poly(c, [[0.02, 0.2], [0.24, 0.5], [-0.12, 0.5]]); c.fill(); },
    scoop(c) { c.lineWidth = 0.11; c.beginPath(); c.roundRect(-0.42, -0.42, 0.84, 0.84, 0.2); c.stroke(); c.fillRect(-0.03, -0.38, 0.06, 0.76); for (const s of [-1, 1]) { poly(c, [[s * 0.1, 0], [s * 0.26, -0.13], [s * 0.26, 0.13]]); c.fill(); } },
    logo(c) { c.beginPath(); c.moveTo(0, -0.5); c.quadraticCurveTo(0.24, -0.2, 0.17, 0.24); c.lineTo(-0.17, 0.24); c.quadraticCurveTo(-0.24, -0.2, 0, -0.5); c.fill(); poly(c, [[-0.17, 0], [-0.38, 0.34], [-0.15, 0.24]]); c.fill(); poly(c, [[0.17, 0], [0.38, 0.34], [0.15, 0.24]]); c.fill(); poly(c, [[-0.1, 0.28], [0.1, 0.28], [0, 0.5]]); c.fill(); trou(c, () => { rond(c, 0, -0.12, 0.08); c.fill(); }); },
  },
};

// ───────────────────────── TURBO MESA ─────────────────────────
const SABLE = ['#e9a35a', '#d9813f', '#c2612f', '#a24a33', '#7a3440'];
// piste d'asphalte : vibreurs rouges et blancs, bitume, ligne pointillée
function piste(c, trace, l) {
  c.lineJoin = c.lineCap = 'round';
  const t = (w, s, dash) => { c.setLineDash(dash || []); c.lineWidth = w; c.strokeStyle = s; c.beginPath(); trace(); c.stroke(); };
  t(l * 1.28, 'rgba(60,20,20,0.35)'); c.lineCap = 'butt'; t(l * 1.16, '#f4ead8'); t(l * 1.16, '#d8372c', [l * 0.32, l * 0.32]); c.lineCap = 'round';
  t(l * 0.96, '#3b3540'); t(l * 0.86, '#48414d'); t(l * 0.05, '#ffd98a', [l * 0.34, l * 0.3]); c.setLineDash([]);
}
function cactus(c, x, y, h, col, nuit) {
  c.strokeStyle = nuit; c.lineCap = 'round';
  for (const [w, s] of [[h * 0.24, nuit], [h * 0.18, col]]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.moveTo(x, y - h * 0.4); c.lineTo(x - h * 0.3, y - h * 0.4); c.lineTo(x - h * 0.3, y - h * 0.68); c.moveTo(x, y - h * 0.3); c.lineTo(x + h * 0.28, y - h * 0.3); c.lineTo(x + h * 0.28, y - h * 0.56); c.stroke(); }
}
export function solMesa(T, S) {
  const [cv, c] = toile(Math.round(W * S), Math.round((L - Y_MIN) * S)), r = alea(41), X = (x) => x * S, Y = (y) => (L - y) * S, w = cv.width, h = cv.height;
  const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5b2a5e'); g.addColorStop(0.16, '#b0425a'); g.addColorStop(0.34, '#e2703f'); g.addColorStop(0.62, '#e59a4e'); g.addColorStop(1, '#c76f3a');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  // soleil couchant à rayons, derrière les bumpers
  c.save(); c.translate(X(26), Y(76)); for (let i = 0; i < 28; i++) { c.rotate(TAU / 28); c.fillStyle = i % 2 ? 'rgba(255,214,120,0.17)' : 'rgba(255,150,80,0.08)'; poly(c, [[0, 0], [X(34), -X(3.8)], [X(34), X(3.8)]]); c.fill(); } c.restore();
  const s = c.createRadialGradient(X(26), Y(76), X(1), X(26), Y(76), X(15)); s.addColorStop(0, '#fff0b8'); s.addColorStop(0.55, '#ffc65a'); s.addColorStop(0.9, '#ff9a48'); s.addColorStop(1, 'rgba(255,140,70,0)'); c.fillStyle = s; rond(c, X(26), Y(76), X(15)); c.fill();
  // mesas en strates, plans successifs
  for (let k = 0; k < 4; k++) {
    const y0 = 66 - k * 6.5; c.save(); c.beginPath(); c.moveTo(0, h); let x = 0; c.lineTo(0, Y(y0 - 2));
    while (x < W) { const b = 3 + r() * 5, t = 5 + r() * 8, haut = y0 + r() * 6; c.lineTo(X(x + b), Y(y0 - 2 + r())); c.lineTo(X(x + b + 1), Y(haut)); c.lineTo(X(x + b + 1 + t), Y(haut + r() * 0.6)); c.lineTo(X(x + b + 2.4 + t), Y(y0 - 1.5)); x += b + t + 3; }
    c.lineTo(w, h); c.closePath(); c.clip();
    for (let j = 0; j < 26; j++) { c.fillStyle = mel(mel(SABLE[(j + k) % 5], '#8a3a55', 0.45 - k * 0.12), '#ffb060', 0.08 * (j % 3)); c.beginPath(); c.moveTo(0, Y(y0 + 7 - j)); for (let q = 0; q <= 26; q++) c.lineTo((q / 26) * w, Y(y0 + 7 - j + Math.sin(q * 0.9 + j * 0.7 + k) * 0.28)); c.lineTo(w, h); c.lineTo(0, h); c.fill(); }
    c.restore();
  }
  // dunes du bas
  for (let j = 0; j < 9; j++) { const y0 = 40 - j * 5.2; c.fillStyle = mel(j % 2 ? '#eda95c' : '#dc8b45', '#a34c38', j * 0.065); c.beginPath(); c.moveTo(0, h); for (let q = 0; q <= 40; q++) c.lineTo((q / 40) * w, Y(y0 + Math.sin(q * 0.21 + j * 1.9) * 2.6)); c.lineTo(w, h); c.fill(); c.strokeStyle = 'rgba(255,226,160,0.35)'; c.lineWidth = S * 0.12; c.stroke(); }
  c.globalAlpha = 0.09; for (let i = 0; i < 5000; i++) { c.fillStyle = r() < 0.5 ? '#fff2c8' : '#5a2020'; c.fillRect(r() * w, r() * h, 2, 2); } c.globalAlpha = 1;
  // le circuit : une grande boucle, une voie vers chaque tir
  piste(c, () => { c.moveTo(X(2.75), Y(48)); c.lineTo(X(2.75), Y(80)); c.bezierCurveTo(X(4), Y(112), X(43), Y(108), X(44.2), Y(74)); c.lineTo(X(44.2), Y(46)); c.bezierCurveTo(X(43), Y(34), X(33), Y(31), X(28), Y(25)); }, S * 4.2);
  piste(c, () => { c.moveTo(X(2.75), Y(48)); c.bezierCurveTo(X(6), Y(40), X(14), Y(34), X(19), Y(25)); }, S * 4.2);
  piste(c, () => { c.moveTo(X(23.5), Y(26)); c.bezierCurveTo(X(23.5), Y(36), X(23.5), Y(42), X(23.5), Y(54)); }, S * 3.8);
  piste(c, () => { c.moveTo(X(26), Y(27)); c.bezierCurveTo(X(33), Y(38), X(34.5), Y(44), X(34.5), Y(56)); }, S * 3.8);
  // aire centrale : damier du départ
  c.save(); rond(c, X(23.5), Y(36), X(9.6)); c.fillStyle = '#2b2430'; c.fill(); c.clip(); c.globalAlpha = 0.1; damier(c, X(13), Y(47), X(21), X(22), 14, 14); c.restore();
  for (const [q, col, lw] of [[9.6, '#f4ead8', 0.7], [9.6, '#d8372c', 0.7], [8.7, '#ffb02e', 0.16]]) { c.strokeStyle = col; c.lineWidth = X(lw); c.setLineDash(col === '#d8372c' ? [X(1.26), X(1.25)] : []); rond(c, X(23.5), Y(36), X(q)); c.stroke(); } c.setLineDash([]);
  damier(c, X(14.6), Y(26.4), X(17.8), X(2.4), 16, 2);
  cactus(c, X(40.2), Y(22.5), X(5), '#3f7d4a', '#1f3f35'); cactus(c, X(3), Y(31), X(4), '#4c8a4c', '#1f3f35'); cactus(c, X(10.8), Y(58.6), X(3.4), '#3f7d4a', '#1f3f35');
  // titre
  c.save(); c.translate(X(23.5), Y(17.2)); c.transform(1, 0, -0.16, 1, 0, 0); contour(c, 'TURBO', 0, -X(1.3), X(2.8), '#fff3cf', '#451a2c', 0.3); contour(c, 'MESA', 0, X(1.4), X(2.8), '#ffb02e', '#451a2c', 0.3); c.restore();
  // couloir de lancement : ligne droite des stands
  c.fillStyle = '#3b3540'; c.fillRect(X(47), 0, X(5), h); for (let y = -6; y < 74; y += 5) { c.fillStyle = '#ffd98a'; poly(c, [[X(48.2), Y(y)], [X(49.5), Y(y + 1.6)], [X(50.8), Y(y)], [X(50.8), Y(y + 1)], [X(49.5), Y(y + 2.6)], [X(48.2), Y(y + 1)]]); c.fill(); }
  return cv;
}
export function frontonMesa() {
  const [cv, c] = toile(2048, 1024), r = alea(9);
  const g = c.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#1c1440'); g.addColorStop(0.35, '#6b2a6a'); g.addColorStop(0.62, '#e0564a'); g.addColorStop(0.82, '#ffb35a'); c.fillStyle = g; c.fillRect(0, 0, 2048, 1024);
  c.fillStyle = '#fff'; for (let i = 0; i < 160; i++) { c.globalAlpha = r() * 0.8; c.fillRect(r() * 2048, r() * 330, 2.4, 2.4); } c.globalAlpha = 1;
  const s = c.createRadialGradient(1024, 720, 20, 1024, 720, 420); s.addColorStop(0, '#fff6cf'); s.addColorStop(0.42, '#ffd46a'); s.addColorStop(0.46, 'rgba(255,170,80,0.55)'); s.addColorStop(1, 'rgba(255,120,60,0)'); c.fillStyle = s; c.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 9; i++) { const x = r() * 2048, y = 380 + r() * 260, l = 200 + r() * 340; c.fillStyle = `rgba(${i % 2 ? '255,170,120' : '120,40,90'},0.35)`; c.beginPath(); c.ellipse(x, y, l, 9 + r() * 16, 0, 0, TAU); c.fill(); }
  for (let k = 0; k < 3; k++) { c.fillStyle = ['#a03f58', '#74304f', '#47203f'][k]; c.beginPath(); c.moveTo(0, 1024); let x = -80; const y0 = 790 + k * 60; while (x < 2100) { const b = 50 + r() * 170, t = 90 + r() * 220, haut = y0 - 90 - r() * (230 - k * 50); c.lineTo(x + b, y0); c.lineTo(x + b + 34, haut); c.lineTo(x + b + 34 + t, haut + r() * 10); c.lineTo(x + b + 74 + t, y0); x += b + t + 74; } c.lineTo(2100, 1024); c.fill(); }
  c.save(); c.translate(1024, 250); c.rotate(-0.045); c.transform(1, 0, -0.18, 1, 0, 0);
  damier(c, -640, 96, 1280, 44, 40, 2); contour(c, 'TURBO MESA', 0, 0, 208, '#ffc23c', '#2a0f2a', 0.2); c.lineWidth = 7; c.strokeStyle = '#fff3cf'; c.strokeText('TURBO MESA', -3, -5); c.restore();
  return cv;
}

// ───────────────────────── MINUIT AU GRENIER ─────────────────────────
function planches(c, w, h, S, r, teintes) {
  const l = S * 4; for (let i = 0; i * l < w; i++) { let y = -r() * S * 20; while (y < h) { const n = S * (16 + r() * 16); c.fillStyle = teintes[Math.floor(r() * teintes.length)]; c.fillRect(i * l, y, l, n);
    c.strokeStyle = 'rgba(8,6,20,0.2)'; c.lineWidth = 1.3; for (let k = 0; k < 6; k++) { const x = i * l + r() * l; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + r() * 9 - 4, y + n * 0.3, x + r() * 9 - 4, y + n * 0.7, x, y + n); c.stroke(); }
    c.strokeStyle = 'rgba(4,3,12,0.75)'; c.lineWidth = S * 0.14; c.strokeRect(i * l, y, l, n); c.fillStyle = 'rgba(0,0,0,0.6)'; for (const q of [0.2, 0.8]) { rond(c, i * l + l * q, y + S * 0.7, S * 0.13); c.fill(); } y += n; } }
}
const craie = (c, s, l) => { c.strokeStyle = s; c.lineWidth = l; c.lineCap = c.lineJoin = 'round'; };
export function solGrenier(T, S) {
  const [cv, c] = toile(Math.round(W * S), Math.round((L - Y_MIN) * S)), r = alea(77), X = (x) => x * S, Y = (y) => (L - y) * S, w = cv.width, h = cv.height;
  planches(c, w, h, S, r, ['#33304f', '#3a3557', '#2c2b48', '#403a5c', '#352f4e']);
  // clair de lune qui tombe de la lucarne : quatre carreaux en biais
  c.save(); c.globalCompositeOperation = 'lighter'; c.translate(X(26), Y(78)); c.transform(1, 0.1, -0.32, 1, 0, 0);
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const g = c.createLinearGradient(0, -X(14), 0, X(15)); g.addColorStop(0, 'rgba(120,150,235,0.62)'); g.addColorStop(1, 'rgba(90,110,200,0.32)'); c.fillStyle = g; c.fillRect(X(-13 + i * 13.6), X(-14 + j * 14.6), X(12.6), X(13.6)); } c.restore();
  // voie ferrée de bois
  const voie = (trace) => { craie(c, '#1a1428', X(3)); c.setLineDash([X(0.7), X(0.8)]); c.lineCap = 'butt'; c.beginPath(); trace(); c.strokeStyle = '#a8703c'; c.stroke(); c.setLineDash([]); c.lineWidth = X(1.9); c.strokeStyle = '#c9cede'; c.beginPath(); trace(); c.stroke(); c.lineWidth = X(1.55); c.strokeStyle = '#3a3354'; c.beginPath(); trace(); c.stroke(); };
  voie(() => { c.moveTo(X(12.5), Y(55)); c.bezierCurveTo(X(12.5), Y(44), X(17), Y(40), X(19), Y(27)); });
  // corde du cerf-volant
  craie(c, '#8fd8ff', X(0.28)); c.beginPath(); c.moveTo(X(34.5), Y(55)); c.bezierCurveTo(X(37), Y(44), X(29), Y(42), X(28), Y(27)); c.stroke();
  for (const [x, y, a, k] of [[35, 49, 0.4, '#ff6f91'], [33.6, 43.4, -0.5, '#ffe066'], [30, 36, 0.3, '#7be08a'], [28.5, 31, -0.3, '#54c8ff']]) { c.save(); c.translate(X(x), Y(y)); c.rotate(a); c.fillStyle = k; poly(c, [[0, 0], [X(1.3), -X(0.8)], [X(1.3), X(0.8)]]); c.fill(); poly(c, [[0, 0], [-X(1.3), -X(0.8)], [-X(1.3), X(0.8)]]); c.fill(); c.restore(); }
  // tapis rond au crochet
  const cou = ['#e0566f', '#f2a65a', '#ffe0a0', '#58b4c4', '#7d5fb0', '#f4d6e0'];
  c.fillStyle = 'rgba(0,0,0,0.35)'; rond(c, X(23.9), Y(38.4), X(10.6)); c.fill();
  for (let k = 0; k < 11; k++) { const q = 10.4 - k * 0.62; c.fillStyle = cou[k % 6]; rond(c, X(23.5), Y(39), X(q)); c.fill(); c.strokeStyle = 'rgba(30,14,40,0.28)'; c.lineWidth = X(0.1); for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU; c.beginPath(); c.moveTo(X(23.5 + Math.cos(a) * q), Y(39 + Math.sin(a) * q)); c.lineTo(X(23.5 + Math.cos(a + 0.05) * (q - 0.62)), Y(39 + Math.sin(a + 0.05) * (q - 0.62))); c.stroke(); } }
  c.fillStyle = '#2a2342'; rond(c, X(23.5), Y(39), X(3.8)); c.fill();
  // marelle à la craie entre les flippers
  craie(c, 'rgba(240,240,255,0.72)', X(0.22)); const cas = (x, y, n) => { c.strokeRect(X(x), Y(y + 2.9), X(2.9), X(2.9)); c.font = `bold ${X(1.7)}px ${MAIN}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(255,240,200,0.8)'; c.fillText(n, X(x + 1.45), Y(y + 1.35)); };
  cas(22.05, 9.2, '1'); cas(20.6, 12.1, '2'); cas(23.5, 12.1, '3'); cas(22.05, 15, '4');
  // dessins d'enfant : étoiles, fusée, maison, soleil
  craie(c, 'rgba(255,240,200,0.65)', X(0.2)); for (const [x, y, q] of [[9, 63, 1.1], [38, 62, 1.2], [6.5, 88, 1], [44, 84, 1.3], [14, 30, 0.8], [34, 29, 0.9], [23.5, 72, 1.4], [40, 97, 1], [10, 98, 0.9]]) { etoile(c, X(x), Y(y), X(q)); c.stroke(); }
  c.beginPath(); c.moveTo(X(38), Y(10.5)); c.quadraticCurveTo(X(40.6), Y(14), X(40), Y(17)); c.lineTo(X(36), Y(17)); c.quadraticCurveTo(X(35.4), Y(14), X(38), Y(10.5)); c.stroke();
  c.strokeRect(X(6.5), Y(13), X(4), X(3)); c.beginPath(); c.moveTo(X(6), Y(13)); c.lineTo(X(8.5), Y(15.6)); c.lineTo(X(11), Y(13)); c.stroke();
  // titre
  contour(c, 'MINUIT', X(23.5), Y(24.2), X(2.1), '#fff3cf', '#1a1030', 0.3, MAIN); contour(c, 'au grenier', X(23.5), Y(21.9), X(1.5), '#ffd27a', '#1a1030', 0.3, MAIN);
  // orbites : traînées de billes de verre
  for (const x of [2.75, 44.25]) for (let y = 46; y < 90; y += 3.4) { const k = cou[Math.floor(y) % 6]; const g = c.createRadialGradient(X(x - 0.25), Y(y + 0.25), 1, X(x), Y(y), X(0.85)); g.addColorStop(0, '#fff'); g.addColorStop(0.4, k); g.addColorStop(1, mel(k, '#1a1030', 0.6)); c.fillStyle = g; rond(c, X(x), Y(y), X(0.8)); c.fill(); }
  c.fillStyle = 'rgba(14,10,32,0.65)'; c.fillRect(X(47), 0, X(5), h); for (let y = -5; y < 74; y += 5) { c.fillStyle = cou[(y + 5) / 5 % 6]; etoile(c, X(49.5), Y(y), X(1.1)); c.fill(); }
  return cv;
}
export function frontonGrenier() {
  const [cv, c] = toile(2048, 1024), r = alea(5); planches(c, 2048, 1024, 24, r, ['#4a3340', '#54394a', '#3f2c3c', '#5a3f48']);
  const g = c.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, 'rgba(8,6,28,0.75)'); g.addColorStop(1, 'rgba(12,10,40,0.35)'); c.fillStyle = g; c.fillRect(0, 0, 2048, 1024);
  // charpente et œil-de-bœuf
  c.fillStyle = '#24182a'; for (const s of [-1, 1]) { poly(c, [[1024, -40], [1024 + s * 1100, 640], [1024 + s * 1100, 730], [1024, 60]]); c.fill(); } c.fillRect(0, 610, 2048, 34);
  c.save(); rond(c, 1024, 560, 292); c.clip(); const n = c.createLinearGradient(0, 260, 0, 860); n.addColorStop(0, '#0d1240'); n.addColorStop(1, '#3a4aa0'); c.fillStyle = n; c.fillRect(700, 240, 660, 640); c.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { c.globalAlpha = 0.3 + r() * 0.7; rond(c, 730 + r() * 600, 260 + r() * 560, 1 + r() * 2.4); c.fill(); } c.globalAlpha = 1;
  const lune = c.createRadialGradient(1110, 520, 20, 1110, 520, 240); lune.addColorStop(0, '#fffbe6'); lune.addColorStop(0.42, '#ffeeb0'); lune.addColorStop(0.46, 'rgba(200,210,255,0.35)'); lune.addColorStop(1, 'rgba(120,140,255,0)'); c.fillStyle = lune; c.fillRect(700, 240, 660, 640);
  c.fillStyle = 'rgba(210,190,130,0.45)'; for (const [x, y, q] of [[1080, 480, 20], [1140, 560, 28], [1070, 570, 12], [1160, 480, 12]]) { rond(c, x, y, q); c.fill(); }
  c.fillStyle = '#151a3a'; c.beginPath(); c.moveTo(700, 880); for (let x = 720; x < 1380; x += 66) { c.lineTo(x, 790 - r() * 30); c.lineTo(x + 33, 750 - r() * 50); } c.lineTo(1380, 880); c.fill(); c.restore();
  c.strokeStyle = '#7a4c30'; c.lineWidth = 34; rond(c, 1024, 560, 300); c.stroke(); c.lineWidth = 16; c.beginPath(); c.moveTo(1024, 262); c.lineTo(1024, 858); c.moveTo(726, 560); c.lineTo(1322, 560); c.stroke();
  // étagères garnies
  for (const [x, l] of [[60, 560], [1430, 560]]) for (const y of [700, 900]) { c.fillStyle = '#8a5a38'; c.fillRect(x, y, l, 22); let q = x + 16; while (q < x + l - 70) { const b = 24 + r() * 32, t = 80 + r() * 70; c.fillStyle = ['#d8566c', '#4aa3b8', '#e8b04a', '#7f62b4', '#6fae62', '#e07a4a'][Math.floor(r() * 6)]; if (r() < 0.24) { rond(c, q + 34, y - 34, 34); c.fill(); q += 74; } else { c.fillRect(q, y - t, b, t); c.fillStyle = 'rgba(255,240,200,0.55)'; c.fillRect(q + 4, y - t + 14, b - 8, 6); q += b + 5; } } }
  contour(c, 'MINUIT AU GRENIER', 1024, 150, 142, '#ffe0a0', '#1a0f28', 0.24, MAIN);
  return cv;
}

// ───────────────────────── éléments communs ─────────────────────────
const parTheme = (th, a, b) => (th.id === 'mesa' ? a : b);
export function tablier(th) {
  const [cv, c] = toile(1024, 192), m = th.moment; c.fillStyle = th.metas.tablier || parTheme(th, '#2b1a26', '#231c3c'); c.fillRect(0, 0, 1024, 192);
  if (th.id === 'mesa') { damier(c, 0, 0, 1024, 24, 48, 1); damier(c, 0, 168, 1024, 24, 48, 1); } else { c.setLineDash([16, 12]); c.strokeStyle = '#ffd27a'; c.lineWidth = 5; c.strokeRect(14, 14, 996, 164); c.setLineDash([]); }
  contour(c, th.titre, 512, 70, 54, th.accent, '#120a14', 0.2, parTheme(th, GRAS, MAIN));
  c.font = `bold 23px "Trebuchet MS", sans-serif`; c.fillStyle = '#ffe9c4'; c.fillText(`2 QUÊTES → ${th.textes.multi}  ·  6 QUÊTES → ${th.textes.finale}`, 512, 118); c.fillText(`${th.textes.scoop} → ${m.titre} : ${m.sous}`, 512, 147);
  return cv;
}
export function plastique(th, icone, col, w = 256, h = 256) {
  const [cv, c] = toile(w, h), g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, mel(col, '#ffffff', 0.25)); g.addColorStop(1, mel(col, '#1a0f28', 0.5)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (th.id === 'mesa') damier(c, 0, h * 0.86, w, h * 0.14, 14, 2); else for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(255,255,255,0.3)'; etoile(c, (i * 71) % w, (i * 113) % h, 10); c.fill(); }
  c.save(); c.translate(w * (icone.x ?? 0.5), h * 0.5); c.scale(w * 0.4, w * 0.4); c.fillStyle = c.strokeStyle = '#fff8e0'; drawIcon(c, icone.id); c.restore();
  return cv;
}
export function insert(kind, label) {
  const [cv, c] = toile(128, 128), g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.75, '#e8e8e8'); g.addColorStop(1, '#9a9a9a'); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  c.fillStyle = c.strokeStyle = 'rgba(20,12,24,0.88)';
  if (kind === 'icone') { c.translate(64, 64); c.scale(82, 82); drawIcon(c, label); } else { c.font = `900 ${label.length > 1 ? 48 : 74}px ${GRAS}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, 64, 68); }
  return cv;
}
export function solRampe(th, id, col) {
  const [cv, c] = toile(128, 1024);
  if (th.id === 'mesa') { c.fillStyle = 'rgba(66,58,72,0.9)'; c.fillRect(0, 0, 128, 1024); for (let y = 0; y < 1024; y += 64) { for (const x of [0, 114]) { c.fillStyle = y % 128 ? '#f4ead8' : col; c.fillRect(x, y, 14, 64); } c.fillStyle = '#ffd98a'; c.fillRect(60, y + 12, 8, 34); } }
  else if (id === 'rampA') { c.fillStyle = 'rgba(60,40,70,0.55)'; c.fillRect(0, 0, 128, 1024); for (let y = 0; y < 1024; y += 48) { c.fillStyle = '#b87a42'; c.fillRect(8, y, 112, 20); } c.fillStyle = '#e4e8f4'; c.fillRect(28, 0, 8, 1024); c.fillRect(92, 0, 8, 1024); }
  else { const g = c.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, 'rgba(90,180,255,0.75)'); g.addColorStop(1, 'rgba(60,110,220,0.75)'); c.fillStyle = g; c.fillRect(0, 0, 128, 1024); c.fillStyle = 'rgba(255,255,255,0.85)'; for (let k = 0; k < 8; k++) { const x = 30 + (k * 47) % 70, y = 60 + k * 126; for (const [a, b, q] of [[0, 0, 20], [-18, 6, 14], [18, 6, 15]]) { rond(c, x + a, y + b, q); c.fill(); } } }
  for (let y = 90; y < 1024; y += 256) { c.fillStyle = col; poly(c, [[34, y + 40], [64, y], [94, y + 40], [94, y + 62], [64, y + 22], [34, y + 62]]); c.fill(); }
  return cv;
}
export function paroiRampe(th, col) {
  const [cv, c] = toile(512, 64), k = new THREE.Color(col); c.fillStyle = `rgba(${k.r * 255 | 0},${k.g * 255 | 0},${k.b * 255 | 0},0.24)`; c.fillRect(0, 0, 512, 64);
  if (th.id === 'mesa') damier(c, 0, 0, 512, 16, 64, 2); else for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ffe0a0' : col; etoile(c, 16 + i * 32, 12, 10); c.fill(); }
  c.fillStyle = th.accent; c.fillRect(0, 60, 512, 4); return cv;
}
export function panneau(th, id, nom, col, w = 512, h = 256) {
  const [cv, c] = toile(w, h), clair = th.id === 'mesa';
  c.beginPath(); c.roundRect(10, 10, w - 20, h - 20, clair ? 26 : 60); c.fillStyle = th.metas.tablier || (clair ? '#241824' : '#241a40'); c.fill(); c.lineWidth = 12; c.strokeStyle = clair ? '#fff3cf' : col; c.stroke(); c.lineWidth = 5; c.strokeStyle = clair ? col : '#a8703c'; c.beginPath(); c.roundRect(24, 24, w - 48, h - 48, clair ? 16 : 48); c.stroke();
  c.save(); c.translate(w / 2, h * 0.36); c.scale(h * 0.42, h * 0.42); c.fillStyle = c.strokeStyle = col; drawIcon(c, id); c.restore();
  let t = 58; c.font = `900 ${t}px ${clair ? GRAS : MAIN}`; while (c.measureText(nom).width > w - 80 && t > 20) c.font = `900 ${--t}px ${clair ? GRAS : MAIN}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff3cf'; c.fillText(nom, w / 2, h * 0.76);
  return cv;
}
export function faceCible(th, i) {
  if (th.id === 'mesa') { const [cv, c] = toile(128, 104); c.fillStyle = '#f8efdc'; c.fillRect(0, 0, 128, 104); c.fillStyle = '#d8372c'; for (let k = -2; k < 5; k++) { poly(c, [[k * 44, 104], [k * 44 + 22, 104], [k * 44 + 62, 0], [k * 44 + 40, 0]]); c.fill(); } c.strokeStyle = '#2a1820'; c.lineWidth = 8; c.strokeRect(0, 0, 128, 104); return cv; }
  const lettre = 'UOJSTE'[i], col = ['#e0566f', '#4aa3b8', '#e8a83c', '#7f62b4', '#5fae62', '#e07a4a'][i], [cv, c] = toile(128, 104);
  c.fillStyle = '#f6dfb4'; c.fillRect(0, 0, 128, 104); c.strokeStyle = col; c.lineWidth = 13; c.strokeRect(6, 6, 116, 92); contour(c, lettre, 64, 55, 66, col, '#fff8e8', 0.1); return cv;
}
export function manege() {
  const [cv, c] = toile(512, 512); c.translate(256, 256); for (let i = 0; i < 12; i++) { c.fillStyle = ['#e0566f', '#ffe9c0', '#4aa3b8', '#ffe9c0'][i % 4]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 256, (i / 12) * TAU, ((i + 1) / 12) * TAU); c.fill(); }
  for (let i = 0; i < 6; i++) { c.save(); c.rotate((i / 6) * TAU); c.translate(0, -165); c.fillStyle = '#ffd27a'; c.strokeStyle = '#3a2348'; c.lineWidth = 6; etoile(c, 0, 0, 44); c.fill(); c.stroke(); c.restore(); }
  c.fillStyle = '#ffd27a'; rond(c, 0, 0, 54); c.fill(); c.lineWidth = 10; c.strokeStyle = '#3a2348'; c.stroke(); return cv;
}
export function cadran() {
  const [cv, c] = toile(512, 512); c.translate(256, 256); c.fillStyle = '#fff4d8'; rond(c, 0, 0, 250); c.fill(); c.strokeStyle = '#8a5a2c'; c.lineWidth = 22; rond(c, 0, 0, 240); c.stroke(); c.fillStyle = '#3a2348'; c.font = `bold 58px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * TAU - Math.PI / 2; c.fillStyle = i === 12 ? '#d8374c' : '#3a2348'; c.fillText(String(i), Math.cos(a) * 184, Math.sin(a) * 184 + 4); } return cv;
}
export function toupie(i) {
  const [cv, c] = toile(256, 64), k = [['#ff6f91', '#fff1d0'], ['#54c8ff', '#ffe066'], ['#7be08a', '#ffffff'], ['#c79bff', '#ffd27a']][i % 4];
  for (let q = 0; q < 16; q++) { c.fillStyle = k[q % 2]; poly(c, [[q * 16, 0], [q * 16 + 16, 0], [q * 16 + 30, 64], [q * 16 + 14, 64]]); c.fill(); } c.fillStyle = k[0]; c.fillRect(0, 26, 256, 10); return cv;
}
export function banderole(txt, col) {
  const [cv, c] = toile(1024, 160); c.fillStyle = '#1f1520'; c.fillRect(0, 0, 1024, 160); damier(c, 0, 0, 1024, 32, 48, 2); damier(c, 0, 128, 1024, 32, 48, 2); contour(c, txt, 512, 84, 76, col, '#120a14', 0.15); return cv;
}
export function toitChantier() {
  const [cv, c] = toile(512, 320); c.fillStyle = '#ffb02e'; c.fillRect(0, 0, 512, 320); c.fillStyle = '#2a2028'; for (let i = -6; i < 14; i++) { poly(c, [[i * 72, 320], [i * 72 + 34, 320], [i * 72 + 194, 0], [i * 72 + 160, 0]]); c.fill(); }
  return cv;
}

// ── la ville de Turbo Mesa ──
export function chaussee() {
  const [cv, c] = toile(256, 720), r = alea(23); c.fillStyle = '#37323f'; c.fillRect(0, 0, 256, 720);
  for (let i = 0; i < 5200; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.14)'; c.fillRect(r() * 256, r() * 720, 2, 2); }
  c.fillStyle = 'rgba(12,8,16,0.35)'; for (const x of [52, 84, 158, 190]) c.fillRect(x, 0, 15, 720);       // traces de gomme
  for (const x of [0, 238]) for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#f6ecd8' : '#d8372c'; c.fillRect(x, i * 60, 18, 60); }
  c.fillStyle = '#ece6f4'; c.fillRect(22, 0, 4, 720); c.fillRect(230, 0, 4, 720); c.fillStyle = '#ffd268'; for (let i = 0; i < 6; i++) c.fillRect(124, i * 120 + 20, 8, 70);
  return cv;
}
// façades : couleurs du mur et, à part, les fenêtres allumées (8 × 8)
export function facades() {
  const [a, c] = toile(512, 512), [b, e] = toile(512, 512), r = alea(91); c.fillStyle = '#cfc4dc'; c.fillRect(0, 0, 512, 512); e.fillStyle = '#000'; e.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = i * 64 + 13, y = j * 64 + 12, on = r() < 0.52, k = ['#ffcf7a', '#ffb050', '#ffe6b0', '#7fe0ff', '#ff8ac0'][Math.floor(r() * r() * 5)]; c.fillStyle = '#1c1830'; c.fillRect(x, y, 38, 40); if (on) { c.fillStyle = k; c.fillRect(x + 2, y + 2, 34, 36); e.fillStyle = k; e.fillRect(x + 2, y + 2, 34, 36); e.fillStyle = 'rgba(0,0,0,0.45)'; e.fillRect(x + 17, y + 2, 4, 36); if (r() < 0.3) e.fillRect(x + 2, y + 2, 34, 14); } c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x - 3, y + 41, 44, 5); }
  return [a, b];
}
export function enseignes() {
  const [cv, c] = toile(1024, 1024), L8 = [['TURBO CUP', '#ffc02e', 'logo'], ['PNEUS BRICK', '#ff5a3c', 'bumpers'], ['NITRO SODA', '#3fe0ff', 'rampA'], ['HÔTEL MIRAGE', '#ff7ac8', 'rampB'], ['GARAGE 24 H', '#8fe04a', 'scoop'], ['LÉZARDE FM', '#b98cff', 'stands'], ['GRAND PRIX', '#ffc02e', 'logo'], ['CINÉ CANYON', '#3fd6c8', 'rampB']];
  L8.forEach(([t, k, ic], i) => { c.save(); c.translate((i % 2) * 512, Math.floor(i / 2) * 256); c.beginPath(); c.rect(0, 0, 512, 256); c.clip(); c.fillStyle = '#150d22'; c.fillRect(0, 0, 512, 256); c.strokeStyle = k; c.lineWidth = 12; c.strokeRect(12, 12, 488, 232); c.save(); c.translate(256, 86); c.scale(104, 104); c.fillStyle = c.strokeStyle = k; drawIcon(c, ic); c.restore(); let q = 74; do c.font = `900 ${--q}px ${GRAS}`; while (c.measureText(t).width > 440); c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = k; c.shadowBlur = 18; c.fillStyle = '#fff6e4'; c.fillText(t, 256, 188); c.restore(); });
  return cv;
}
// canyon la nuit, vu d'en haut : strates, lit de rivière, villages éclairés (raccordable)
export function canyon() {
  const [cv, c] = toile(1024, 1024), r = alea(313); c.fillStyle = '#3a1f38'; c.fillRect(0, 0, 1024, 1024);
  const onde = (y, a, f, p) => { c.beginPath(); for (let x = 0; x <= 1024; x += 16) c.lineTo(x, y + Math.sin((x / 1024) * TAU * f + p) * a + Math.sin((x / 1024) * TAU * (f + 2) + p * 2) * a * 0.4); c.stroke(); };
  for (let i = 0; i < 64; i++) { const y = i * 16; c.strokeStyle = ['rgba(120,52,58,0.5)', 'rgba(84,36,64,0.6)', 'rgba(150,72,58,0.32)', 'rgba(44,22,52,0.7)'][i % 4]; c.lineWidth = 6 + r() * 9; onde(y, 24, 2, 1.3); }
  c.strokeStyle = '#1c1636'; c.lineWidth = 46; onde(512, 90, 1, 0.4); c.strokeStyle = '#2c3a78'; c.lineWidth = 22; onde(512, 90, 1, 0.4); c.strokeStyle = 'rgba(150,180,255,0.35)'; c.lineWidth = 3; onde(508, 90, 1, 0.4);
  for (let i = 0; i < 1600; i++) { c.fillStyle = r() < 0.5 ? 'rgba(20,10,30,0.4)' : 'rgba(190,110,90,0.18)'; rond(c, r() * 1024, r() * 1024, 1 + r() * 3); c.fill(); }
  for (let v = 0; v < 7; v++) { const x = 80 + r() * 860, y = 80 + r() * 860; for (let i = 0; i < 26; i++) { c.fillStyle = r() < 0.75 ? '#ffc870' : '#8fe4ff'; c.fillRect(x + (r() - 0.5) * 90, y + (r() - 0.5) * 60, 2.4, 2.4); } }
  return cv;
}
export function ciel() {
  const [cv, c] = toile(2048, 1024), r = alea(57), g = c.createLinearGradient(0, 0, 0, 1024); for (const [k, v] of [[0, '#070618'], [0.24, '#1a1244'], [0.38, '#57255f'], [0.455, '#c94a5c'], [0.492, '#ffa45a'], [0.51, '#5a2448'], [0.56, '#1c0f24'], [1, '#1c0f24']]) g.addColorStop(k, v); c.fillStyle = g; c.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 900; i++) { c.globalAlpha = r() * 0.9; c.fillStyle = r() < 0.8 ? '#ffffff' : '#ffd9b0'; const q = 0.6 + r() * r() * 2; rond(c, r() * 2048, r() * 370, q); c.fill(); } c.globalAlpha = 1;
  const l = c.createRadialGradient(1500, 220, 10, 1500, 220, 130); l.addColorStop(0, '#fff7e0'); l.addColorStop(0.27, '#ffeec4'); l.addColorStop(0.3, 'rgba(255,220,180,0.35)'); l.addColorStop(1, 'rgba(255,200,160,0)'); c.fillStyle = l; c.fillRect(1360, 80, 280, 280);
  for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(${i % 2 ? '255,150,110' : '90,36,96'},0.3)`; c.beginPath(); c.ellipse(r() * 2048, 350 + r() * 120, 90 + r() * 220, 3 + r() * 9, 0, 0, TAU); c.fill(); }
  for (let k = 0; k < 2; k++) { c.fillStyle = k ? '#2a1434' : '#5c2a50'; c.beginPath(); c.moveTo(0, 540); let x = 0; while (x < 2048) { const b = 10 + r() * 60, t = 20 + r() * 90, y = 512 - 10 - r() * (k ? 26 : 48); c.lineTo(x + b, 512); c.lineTo(x + b + 9, y); c.lineTo(x + b + 9 + t, y); c.lineTo(x + b + 20 + t, 512); x += b + t + 20; } c.lineTo(2048, 540); c.fill(); }
  return cv;
}
