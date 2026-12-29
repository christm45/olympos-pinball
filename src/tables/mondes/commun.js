// Briques partagées par les mondes : mascottes, arbres, nuages, ciel dégradé.
import * as P from '../peintures.js';
import { G, Modele } from '../modeles.js';
export const TAU = Math.PI * 2, lisse = (a, b, k) => a + (b - a) * Math.min(1, k);

export const yeux = (m, x, y, z, r, iris = '#2a1a20') => { for (const s of [-1, 1]) m.a(G.s(r), '#ffffff', [s * x, y, z]).a(G.s(r * 0.62), iris, [s * x * 0.96, y, z + r * 0.52]).a(G.s(r * 0.2), '#ffffff', [s * x * 0.96 + r * 0.2, y + r * 0.25, z + r * 1.06]); return m; };
// corps debout : ventre, jambes, chaussures, un bras posé et un bras levé (cote = 1 : bras droit levé)
export function mascotte({ corps, ventre, pied = '#4a2c22', main = corps, cote = 1, gros = 1, manche = corps }) {
  const c = new Modele(); c.a(G.s(1.62), corps, [0, 2.3, 0], [0, 0, 0], [gros, 1.12, 0.92 * gros]).a(G.s(1.32), ventre, [0, 2.15, 0.42 * gros], [0, 0, 0], [0.86 * gros, 1.02, 0.86]);
  for (const s of [-1, 1]) c.a(G.k(0.46, 0.5), corps, [s * 0.75, 0.78, 0.05]).a(G.s(0.56), pied, [s * 0.8, 0.28, 0.28], [0, 0, 0], [0.92, 0.58, 1.35]);
  const g = gros; c.a(G.tube([[-cote * 1.35 * g, 3.05, 0.1], [-cote * 2.1 * g, 2.4, 0.5], [-cote * 1.55 * g, 1.75, 1.05]], 0.34), manche).a(G.s(0.42), main, [-cote * 1.5 * g, 1.72, 1.1]);
  return c.a(G.tube([[cote * 1.3 * g, 3.1, 0.1], [cote * 2.2 * g, 3.4, 0.25], [cote * 2.4 * g, 4.6, 0.35]], 0.34), manche).a(G.s(0.44), main, [cote * 2.42 * g, 4.85, 0.36]);
}
export function arbre(h = 7, feuille = ['#5fae4a', '#74c05a', '#4f9a44'], tronc = '#8a5a34') { const m = new Modele(); m.a(G.c(h * 0.05, h * 0.085, h * 0.55, 10), tronc, [0, h * 0.27, 0]); [[0, 0.72, 0, 0.27], [-0.19, 0.6, 0.06, 0.2], [0.2, 0.62, 0, 0.21], [0.03, 0.62, 0.17, 0.2], [0.04, 0.9, -0.02, 0.18]].forEach(([x, y, z, r], i) => m.a(G.s(h * r, 14, 10), feuille[i % 3], [x * h, y * h, z * h], [0, 0, 0], [1, 0.88, 1])); return m; }
export function palmier(h = 11, pente = 1.6) { const m = new Modele(); m.a(G.tube([[0, 0, 0], [pente * 0.25, h * 0.35, 0], [pente * 0.7, h * 0.7, 0], [pente * 1.2, h, 0]], h * 0.035, 16), '#a87a48'); for (let i = 0; i < 9; i++) m.a(G.t(h * (0.052 - i * 0.0018), 0.07, TAU, 10), '#7f5630', [pente * (0.05 + i * 0.125 * (0.5 + i * 0.06)), h * (0.06 + i * 0.104), 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, C = Math.cos(a), S = Math.sin(a), l = h * 0.36, x = pente * 1.2; for (let k = 0; k < 4; k++) { const u = (k + 0.5) / 4, y = h + Math.sin(u * 2.5) * h * 0.09 - u * u * h * 0.2; m.a(G.s(1, 10, 6), i % 2 ? '#3f9a4a' : '#5cb85a', [x + C * l * u, y, S * l * u], [0, -a, -0.35 - u * 0.5 + 0.45], [l * 0.17, 0.09, h * 0.05 * (1.25 - u * 0.7)]); } } for (const [x, z] of [[-0.35, 0.3], [0.4, 0.2], [0, -0.4]]) m.a(G.s(h * 0.036, 12, 8), '#6b4326', [pente * 1.2 + x, h - 0.35, z]); return m; }
export function nuage3d(s = 1) { const m = new Modele(); for (const [x, y, z, r] of [[0, 0, 0, 1.5], [-1.6, -0.25, 0.1, 1.05], [1.6, -0.2, 0, 1.15], [0.7, 0.6, -0.2, 1.05], [-0.8, 0.45, 0, 0.95], [2.6, -0.5, 0, 0.65]]) m.a(G.s(r * s, 14, 10), '#ffffff', [x * s, y * s, z * s]); return m; }
export function cloture(n, coul = '#f6efe2', h = 1.7) { const m = new Modele(); for (let i = 0; i <= n; i++) m.a(G.b(0.3, h, 0.24), coul, [i * 1.6 - n * 0.8, h / 2, 0]).a(G.n(0.21, 0.35, 4), coul, [i * 1.6 - n * 0.8, h + 0.17, 0], [0, Math.PI / 4, 0]); for (const k of [0.38, 0.74]) m.a(G.b(n * 1.6, 0.2, 0.12), coul, [0, h * k, 0.14]); return m; }

// ── peinture ──
export function degrade(c, w, h, arrets, x0 = 0, y0 = 0) { const g = c.createLinearGradient(0, y0, 0, y0 + h); for (const [k, v] of arrets) g.addColorStop(k, v); c.fillStyle = g; c.fillRect(x0, y0, w, h); }
export function nuage(c, x, y, r, col = 'rgba(255,255,255,0.92)') { c.fillStyle = col; for (const [a, b, q] of [[0, 0, 1], [-1.05, 0.2, 0.68], [1.1, 0.16, 0.74], [0.5, -0.45, 0.72], [-0.5, -0.35, 0.62], [1.85, 0.36, 0.42], [-1.75, 0.38, 0.4]]) { P.rond(c, x + a * r, y + b * r, q * r); c.fill(); } }
export function colline(c, w, h, y, amp, per, ph, col) { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= 60; i++) { const x = (i / 60) * w; c.lineTo(x, y + Math.sin((i / 60) * TAU * per + ph) * amp + Math.sin((i / 60) * TAU * per * 2 + ph * 2.3) * amp * 0.35); } c.lineTo(w, h); c.fill(); }
export function chemin(c, trace, l, couches) { c.lineCap = c.lineJoin = 'round'; for (const [k, col, dash] of couches) { c.setLineDash(dash ? dash.map((q) => q * l) : []); c.lineCap = dash ? 'butt' : 'round'; c.lineWidth = l * k; c.strokeStyle = col; c.beginPath(); trace(); c.stroke(); } c.setLineDash([]); c.lineCap = 'round'; }
// chemins peints vers chaque tir : de l'aire des palettes jusqu'à l'entrée (fl = flèches de la table)
export function voies(c, X, Y, T, l, couches) {
  const L = [[() => { c.moveTo(X(2.75), Y(50)); c.lineTo(X(2.75), Y(80)); c.bezierCurveTo(X(4), Y(112), X(43), Y(108), X(44.2), Y(74)); c.lineTo(X(44.2), Y(50)); c.bezierCurveTo(X(43), Y(38), X(33), Y(32), X(28), Y(25)); }], [() => { c.moveTo(X(2.75), Y(50)); c.bezierCurveTo(X(5), Y(41), X(14), Y(34), X(19), Y(25)); }]];
  for (const r of T.ramps) { const [x, y] = r.pts[0]; L.push([() => { c.moveTo(X(x < 23.5 ? 27 : 20), Y(24)); c.bezierCurveTo(X(x + (23.5 - x) * 0.35), Y(36), X(x), Y(42), X(x), Y(y + 1.5)); }]); } for (const [t] of L) chemin(c, t, l, couches);
}
export function toileSol(T, S, W, L, Y_MIN) { const [cv, c] = P.toile(Math.round(W * S), Math.round((L - Y_MIN) * S)); return { cv, c, X: (x) => x * S, Y: (y) => (L - y) * S, w: cv.width, h: cv.height }; }
export function titreSol(c, X, Y, a, b, col, bord, police = P.MAIN) { P.contour(c, a, X(23.5), Y(20.6), X(1.9), '#fff8e0', bord, 0.3, police); P.contour(c, b, X(23.5), Y(18), X(2.5), col, bord, 0.28, police); }
export function couloirLanceur(c, X, Y, h, fond, col, motif) { c.fillStyle = fond; c.fillRect(X(47), 0, X(5), h); for (let y = -5; y < 74; y += 5.4) { c.save(); c.translate(X(49.5), Y(y)); c.scale(X(1), X(1)); c.fillStyle = c.strokeStyle = col; motif(c); c.restore(); } }
export const patte = (c) => { P.rond(c, 0, 0.35, 0.55); c.fill(); for (const [x, y] of [[-0.7, -0.25], [-0.25, -0.65], [0.25, -0.65], [0.7, -0.25]]) { P.rond(c, x, y, 0.24); c.fill(); } };
export const fleche = (c) => { P.poly(c, [[-1.2, 0.5], [0, -0.9], [1.2, 0.5], [1.2, 1.2], [0, -0.2], [-1.2, 1.2]]); c.fill(); };
export function planchesH(c, x, y, w, h, n, cols, trait = 'rgba(60,20,10,0.4)') { for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; c.fillRect(x, y + (i * h) / n, w, h / n + 1); c.fillStyle = trait; c.fillRect(x, y + (i * h) / n, w, Math.max(2, h / n * 0.06)); } }
