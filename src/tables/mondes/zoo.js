// LE ZOO : lion, girafe et pingouin ; enclos, bassin des otaries, animaux échappés à ramener.
import * as THREE from 'three';
import { v3 } from '../../render.js';
import { W, L, Y_MIN } from '../../table.js';
import * as P from '../peintures.js';
import { zooMeca } from './animaux.js';
import { G, Modele } from '../modeles.js';
import { TAU, lisse, yeux, mascotte, arbre, nuage3d, cloture, degrade, nuage, colline, voies, toileSol, titreSol, couloirLanceur, patte, planchesH } from './commun.js';

const ROC = ['#b89a78', '#a5876a', '#c8ab88'];
const rocher = (m, l) => l.forEach(([x, y, z, r, k = 0.8], i) => m.a(G.s(r, 9, 7), ROC[i % 3], [x, y, z], [i * 0.7, i * 1.3, i * 0.4], [1.1, k, 1]));

const persos = {
  leo: () => { // le lion, casquette de guide
    const p = '#f2b04a', c = mascotte({ corps: p, ventre: '#ffe0a0', pied: '#c87a2a', main: '#d8923a' }), t = new Modele();
    c.a(G.tube([[0, 1.4, -1.4], [-0.9, 1.2, -2.3], [-1.6, 2.4, -2.4]], 0.17), p).a(G.s(0.46), '#a8501c', [-1.65, 2.7, -2.4]);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; t.a(G.s(0.68, 12, 9), i % 2 ? '#b8581e' : '#cf6c26', [Math.cos(a) * 1.35, 0.95 + Math.sin(a) * 1.3, -0.25]); }
    t.a(G.s(1.28), p, [0, 0.95, 0.1], [0, 0, 0], [1.05, 1, 0.9]).a(G.s(0.62), '#ffe8bc', [0, 0.55, 0.95], [0, 0, 0], [1.15, 0.75, 0.8]).a(G.s(0.24), '#5a2a1c', [0, 0.88, 1.42], [0, 0, 0], [1.25, 0.8, 0.8]); for (const s of [-1, 1]) t.a(G.s(0.4), p, [s * 1.05, 2, 0.05]).a(G.s(0.22), '#ffc8a0', [s * 1.05, 2, 0.32]);
    t.a(G.c(1.02, 1.12, 0.55, 22), '#2f8f6a', [0, 2.2, 0.05], [-0.08, 0, 0]).a(G.c(0.95, 0.95, 0.1, 22), '#247354', [0, 1.98, 0.75], [-0.02, 0, 0], [0.95, 1, 0.9]).a(G.s(0.2), '#ffd23a', [0, 2.25, 1.1]);
    return { c, t: yeux(t, 0.46, 1.3, 0.98, 0.28, '#5a3010'), y: 3.8 };
  },
  gigi: () => { // la girafe, écharpe et long cou
    const p = '#ffd05a', b = '#b8682a', c = mascotte({ corps: p, ventre: '#fff0c4', pied: '#7a4420', main: b, cote: -1, gros: 0.92 }), t = new Modele();
    c.a(G.c(0.56, 0.78, 3.6, 16), p, [0, 5, 0]); for (const [x, y, z, r] of [[0.45, 4.4, 0.4, 0.34], [-0.45, 5, 0.32, 0.3], [0.32, 5.7, 0.35, 0.28], [-0.2, 6.2, 0.45, 0.24], [1.3, 2.9, 0.6, 0.42], [-1.25, 2.1, 0.7, 0.4], [1.2, 1.7, 0.6, 0.32]]) c.a(G.s(r, 10, 8), b, [x, y, z], [0, 0, 0], [1, 1.1, 0.7]);
    c.a(G.t(0.82, 0.27), '#e0483c', [0, 3.75, 0], [Math.PI / 2, 0, 0]).a(G.b(0.5, 1.5, 0.2), '#e0483c', [0.6, 3, 0.95], [-0.25, 0, -0.15]).a(G.b(0.52, 0.25, 0.22), '#fff0d0', [0.68, 2.45, 1.08], [-0.25, 0, -0.15]);
    t.a(G.s(1), p, [0, 0.7, 0], [0, 0, 0], [0.95, 0.95, 0.95]).a(G.s(0.72), '#fff0c4', [0, 0.28, 0.85], [0, 0, 0], [1, 0.75, 1]); for (const s of [-1, 1]) t.a(G.s(0.1), b, [s * 0.24, 0.42, 1.5]).a(G.c(0.09, 0.11, 0.8, 8), p, [s * 0.36, 1.9, -0.1], [0, 0, -s * 0.12]).a(G.s(0.22), b, [s * 0.42, 2.35, -0.1]).a(G.s(0.45), p, [s * 1.12, 1.25, -0.1], [0, 0, s * 0.5], [1.25, 0.5, 0.45]);
    return { c, t: yeux(t, 0.42, 1.02, 0.68, 0.27, '#4a2a14'), y: 6.7 };
  },
  pablo: () => { // le pingouin gardien, nœud papillon et poisson
    const n = '#26324a', c = new Modele(), t = new Modele(); c.a(G.s(1.75), n, [0, 2.3, 0], [0, 0, 0], [1, 1.25, 0.95]).a(G.s(1.45), '#ffffff', [0, 2.15, 0.5], [0, 0, 0], [0.88, 1.15, 0.85]); for (const s of [-1, 1]) c.a(G.s(0.6), '#ffa52e', [s * 0.7, 0.25, 0.55], [0, 0, 0], [1, 0.4, 1.4]).a(G.n(0.36, 0.7, 10), '#e0483c', [s * 0.36, 3.65, 1.25], [0, 0, s * Math.PI / 2]);
    c.a(G.s(0.95), n, [-1.75, 2.5, 0.1], [0, 0, -0.45], [0.32, 1.35, 0.75]).a(G.s(0.95), n, [1.95, 3.35, 0.1], [0, 0, -1.05], [0.32, 1.35, 0.75]).a(G.s(0.17), '#ffd23a', [0, 3.65, 1.42]).a(G.s(0.5), '#7fb8e0', [2.95, 4.1, 0.3], [0, 0, 0.7], [1.5, 0.6, 0.4]).a(G.n(0.38, 0.55, 4), '#5a98c8', [2.3, 3.55, 0.3], [0, 0, -0.9]);
    t.a(G.s(1.15), n, [0, 0.8, 0]).a(G.s(0.62), '#ffffff', [0.42, 0.85, 0.52], [0, 0, 0], [0.9, 1.1, 0.9]).a(G.s(0.62), '#ffffff', [-0.42, 0.85, 0.52], [0, 0, 0], [0.9, 1.1, 0.9]).a(G.n(0.34, 0.85, 14), '#ffa52e', [0, 0.6, 1.35], [Math.PI / 2, 0, 0]).a(G.c(0.95, 1.08, 0.42, 22), '#3f6fb4', [0, 1.72, 0], [-0.1, 0, 0]).a(G.c(1.22, 1, 0.26, 22), '#4f86d0', [0, 2, -0.02], [-0.1, 0, 0]).a(G.b(0.42, 0.42, 0.12), '#ffd23a', [0, 1.85, 1.08], [-0.1, 0, Math.PI / 4]);
    return { c, t: yeux(t, 0.4, 0.98, 0.9, 0.25, '#1a2030'), y: 3.9 };
  },
};
// petits animaux échappés : silhouette commune, couleurs et signe distinctif propres
const PETITS = [['#ffffff', '#26222c', 'raies'], ['#ffffff', '#26222c', 'panda'], ['#ff9a3a', '#3a2418', 'raies'], ['#a8b0bc', '#e8ecf2', 'koala'], ['#ff8ab8', '#e8508a', 'flamant'], ['#a08cb8', '#c8a8c8', 'hippo'], ['#f07a30', '#fff0dc', 'renard'], ['#8a5a38', '#d8a878', 'ours']];
function petit([a, b, g]) {
  const m = new Modele(); if (g === 'flamant') { m.a(G.s(0.95), a, [0, 2.3, 0], [0, 0, 0.2], [1.25, 0.85, 0.8]).a(G.tube([[0.9, 2.5, 0], [1.6, 3.1, 0], [1.05, 3.9, 0], [1.5, 4.5, 0]], 0.2), a).a(G.s(0.42), a, [1.6, 4.6, 0]).a(G.n(0.2, 0.7, 10), '#2a2430', [2.1, 4.45, 0], [0, 0, -2]).a(G.s(0.5), b, [-1, 2.5, 0], [0, 0, 0.5], [1.3, 0.6, 0.7]); for (const z of [-0.25, 0.25]) m.a(G.c(0.08, 0.08, 1.8, 6), b, [0, 0.9, z]).a(G.s(0.1, 8, 6), '#1a1420', [1.72, 4.7, z * 1.25]); return m; }
  m.a(G.s(1.05), a, [0, 1.35, 0], [0, 0, 0], [1.3, 0.9, 0.9]).a(G.s(0.82), a, [1.35, 2.1, 0]); for (const z of [-1, 1]) { for (const x of [-0.75, 0.75]) m.a(G.c(0.24, 0.24, 0.9, 10), g === 'raies' ? a : b, [x, 0.45, z * 0.45]); m.a(G.s(g === 'koala' ? 0.48 : 0.28, 12, 9), g === 'koala' ? a : g === 'panda' ? b : a, [1.2, 2.75, z * (g === 'koala' ? 0.8 : 0.52)]).a(G.s(0.13, 8, 6), '#1a1420', [2.02, 2.3, z * 0.32]); if (g === 'panda') m.a(G.s(0.26, 10, 8), b, [1.9, 2.25, z * 0.34], [0, 0, 0], [0.6, 1.1, 1]); }
  m.a(G.s(0.42), g === 'raies' ? '#fff4e4' : b, [1.98, 1.85, 0], [0, 0, 0], [1, 0.75, g === 'hippo' ? 1.7 : 1.1]).a(G.s(0.13, 8, 6), '#1a1420', [2.36, 1.98, 0]); if (g === 'raies') for (let i = 0; i < 5; i++) m.a(G.t(0.96 - Math.abs(i - 2) * 0.1, 0.09, TAU, 16), b, [(i - 2) * 0.5, 1.36, 0], [0, Math.PI / 2, 0]); m.a(g === 'renard' ? G.s(0.5) : G.s(0.2), g === 'renard' ? b : a, [-1.6, 1.6, 0], [0, 0, 0.6], g === 'renard' ? [1.7, 0.8, 0.8] : 1); return m;
}
const otarie = () => { const m = new Modele(), k = '#5a6a86'; m.a(G.s(1), k, [0, 0.8, 0], [0, 0, 0.35], [1.7, 0.75, 0.85]).a(G.tube([[0.8, 1, 0], [1.5, 1.8, 0], [1.6, 2.7, 0]], 0.52), k).a(G.s(0.56), k, [1.65, 3, 0]).a(G.s(0.3), '#8a9ab8', [2.05, 3.05, 0]).a(G.s(0.14), '#1a1420', [2.32, 3.15, 0]); for (const z of [-1, 1]) m.a(G.s(0.5), '#48566e', [0.7, 0.55, z * 0.95], [z * 0.6, 0, 0], [0.7, 0.25, 1.2]).a(G.s(0.1, 8, 6), '#1a1420', [1.95, 3.35, z * 0.3]).a(G.s(0.45), '#48566e', [-1.8, 0.45, z * 0.3], [0, z * 0.5, 0], [1.2, 0.25, 0.6]); return m; };

export const zoo = {
  ...zooMeca,
  persos, acteurs: [['leo', -3.4, 74, 0.62], ['gigi', W + 3.4, 62, -0.55], ['pablo', -3.4, 26, 0.5]],
  roles: { rangee: 'leo', tir: 'gigi', trou: 'leo', etape: 'gigi', secret: 'pablo' },
  lumieres: [['zeus', '#fff0b8', 24, 82, 11, 8], ['gauche', '#ffd890', 6, 48, 8, 6], ['droite', '#b8ffd0', 41, 48, 8, 5], ['low', '#ffe8b8', 23.5, 18, 14, 2.4]],
  couleurs: ['#ff5a5a', '#ffc23a', '#5cd06a', '#54b8ff'], saut: 2.2,
  matieres: { marble: { color: '#e8d4ae', roughness: 0.55 }, obsidian: { color: '#8a6a48' }, wood: { color: '#2f7a5a', roughness: 0.55, metalness: 0 }, bronze: { color: '#7a5a3a', roughness: 0.7, metalness: 0.02 }, gold: { color: '#f0b040' }, darkGold: { color: '#6a4a24' }, redRubber: { color: '#ff7a2e' }, cap: { color: '#4a8a5a', roughness: 0.75 } },
  inserts: { centre: [23.4, 48], rq: 6.6, re: 5.2, quetes: [[14.6, 30.4], [18.8, 34], [24, 32], [29, 34.4], [33.6, 38.4], [30.6, 43.2]], etapes: (k) => { const a = ((196 + (k - 1) * 16.4) * Math.PI) / 180; return [23.4 + Math.cos(a) * 5.4, 48 + Math.sin(a) * 5.4]; }, mb: [22.4, 38], rmb: 2, mult: 25.2, fleches: [['rampA', 16.4, 51.2, 90], ['rampB', 30.6, 57.4, 90], ['orbitL', 6.4, 51.8, 100], ['orbitR', 38.6, 47, 66], ['scoop', 11.6, 37.4, 140]], sup: [['sp_trompe', 23.4, 52.2, '#8ad0ff', '●', 0.9], ['sp_croco', 12.6, 60.4, '#8aff6a', '!', 0.9], ['sp_rail_rampB', 33.6, 58.6, '#b8f04a', '★'], ...[1, 2, 3].map((k) => ['sp_repas' + k, 12.4, 66.4 + k * 1.9, '#5ad0ff', '', 0.6])] },
  bumper(m, r, i) { // tambour de cirque et animal au numéro
    const k = ['#e0483c', '#f0a82e', '#3fae5a', '#3f8ed8'][i % 4]; m.a(G.c(r - 0.05, r - 0.05, 0.95, 30), k, [0, -0.05, 0]).a(G.c(r - 0.2, r - 0.2, 0.12, 30), '#fff4dc', [0, 0.5, 0]); for (const h of [-0.5, 0.42]) m.a(G.t(r - 0.06, 0.1, TAU, 30), '#ffe28a', [0, h, 0], [Math.PI / 2, 0, 0]); for (let j = 0; j < 14; j++) { const a = (j / 14) * TAU; m.a(G.b(0.09, 1, 0.09), '#fff4dc', [Math.cos(a) * r, -0.05, Math.sin(a) * r], [0, -a, j % 2 ? 0.5 : -0.5]); }
    const [a, b] = [['#8a5a38', '#e0b088'], ['#a8b0bc', '#ffffff'], ['#6a4a34', '#e8c098'], ['#ffffff', '#ffb0b8']][i % 4]; m.a(G.s(0.72), a, [0, 1.15, 0]).a(G.s(0.36), b, [0, 1, 0.52]).a(G.s(0.1, 8, 6), '#2a1a20', [0, 1.1, 0.87]); for (const s of [-1, 1]) m.a(G.s(i % 4 === 1 ? 0.42 : 0.26, 12, 9), a, [s * (i % 4 === 1 ? 0.85 : 0.58), i % 4 === 3 ? 2 : 1.65, 0], [0, 0, 0], i % 4 === 3 ? [0.7, 2, 0.6] : 1).a(G.s(0.1, 8, 6), '#1a1420', [s * 0.28, 1.35, 0.64]);
  },
  cible(i) { // barrière d'enclos avec sa pancarte
    const [cv, c] = P.toile(160, 132), k = ['#ff9a4a', '#5cc06a', '#b98cff'][i % 3]; c.fillStyle = '#2f6a48'; c.fillRect(0, 0, 160, 132); for (let x = 4; x < 160; x += 22) { c.fillStyle = '#c89a62'; c.fillRect(x, 8, 14, 124); c.fillStyle = 'rgba(70,40,16,0.5)'; c.fillRect(x + 11, 8, 3, 124); } c.fillStyle = '#a8743e'; c.fillRect(0, 28, 160, 15); c.fillRect(0, 98, 160, 15); c.fillStyle = '#fff4dc'; c.beginPath(); c.roundRect(34, 34, 92, 66, 12); c.fill(); c.lineWidth = 7; c.strokeStyle = k; c.stroke(); c.save(); c.translate(80, 68); c.scale(24, 24); c.fillStyle = k; patte(c); c.restore(); return cv;
  },
  jouet(m, i) { // singes espiègles, bananes à la main
    const a = ['#8a5a38', '#a8703c', '#6a4630'][i % 3], b = '#f0c8a0'; m.a(G.s(0.85), a, [0, 0.8, 0]).a(G.s(0.78), a, [0, 2, 0]).a(G.s(0.58), b, [0, 1.9, 0.4], [0, 0, 0], [1.05, 0.9, 0.7]).a(G.tube([[0.7, 1.1, 0.1], [1.4, 1.7, 0.2], [1.2, 2.7, 0.3]], 0.2), a).a(G.tube([[0.85, 2.8, 0.3], [1.35, 3.05, 0.35], [1.75, 2.75, 0.35]], 0.2), '#ffe03a'); for (const s of [-1, 1]) m.a(G.s(0.34), a, [s * 0.85, 2.15, 0]).a(G.s(0.2), b, [s * 0.88, 2.15, 0.2]).a(G.s(0.13, 8, 6), '#1a1420', [s * 0.25, 2.15, 0.82]);
  },
  poteau(m, h, n) { for (let i = 0; i < 5; i++) m.a(G.c(0.44, 0.48, h / 5 - 0.06, 10), i % 2 ? '#7fb84a' : '#93c95a', [0, (i + 0.5) * h / 5, 0]).a(G.t(0.47, 0.07, TAU, 14), '#5a8a34', [0, ((i + 1) * h) / 5, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + n; m.a(G.s(0.7, 10, 6), i % 2 ? '#4faa4a' : '#6cc25a', [Math.cos(a) * 0.7, h + 0.35, Math.sin(a) * 0.7], [0, -a, -0.35], [1.3, 0.14, 0.5]); } },
  trou(v, s) { // tanière de rochers au-dessus des murs du plan, ouverte vers les palettes
    const m = new Modele(), l = []; for (let i = 0; i <= 8; i++) { const a = -0.35 + (i / 8) * 4.1, x = Math.cos(a) * 3.35, z = -Math.sin(a) * 3.35; l.push([x, 2.1, z, 1.15 + (i % 3) * 0.18, 1.35]); if (i > 0 && i < 8) l.push([x * 0.72, 4.1, z * 0.72, 1.35, 0.75]); } l.push([0, 4.9, -0.9, 1.9, 0.6]); rocher(m, l); for (const [x, y, z] of [[-1.6, 5.4, -1.2], [1.3, 5.6, -1.7], [0, 5.9, -0.7]]) for (let k = 0; k < 4; k++) m.a(G.s(0.6, 8, 6), k % 2 ? '#4faa4a' : '#74c85a', [x + Math.cos(k * 1.6) * 0.5, y, z + Math.sin(k * 1.6) * 0.5], [0, -k * 1.6, -0.3], [1.3, 0.2, 0.55]);
    v.pose(m, s.x, s.y); v.enseigneTrou(s.x - 0.6, s.y + 1.4, 8, 5.6, [-0.3, 0.2, 0]);
    // deux yeux luisent au fond quand la tanière est à viser
    const oe = v.mobile3d(new Modele().a(G.s(0.22, 10, 8), '#ffe85a', [-0.4, 0, 0]).a(G.s(0.22, 10, 8), '#ffe85a', [0.4, 0, 0]), s.x + 0.2, s.y + 1.3, 2.6); v.anim.push((dt, t) => { const on = v.game.lamp('arrow_scoop') >= 2; oe.visible = Math.sin(t * 1.7) > -0.93; oe.scale.setScalar(on ? 1.5 + 0.2 * Math.sin(t * 6) : 1); v.enseigne.emissiveIntensity = on ? 0.7 + 0.25 * Math.sin(t * 6) : 0.4; });
    // enclos aux trois barrières : pelouse peinte au-dessus du bloc fermé, un tigre y dort
    const [cv, c] = P.toile(256, 256); degrade(c, 256, 256, [[0, '#8ccc5a'], [1, '#64ac44']]); const r = P.alea(5); for (let i = 0; i < 300; i++) { c.strokeStyle = r() < 0.5 ? '#4f963a' : '#b0e07a'; c.lineWidth = 2; const x = r() * 256, y = r() * 256; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 3, y - 9); c.stroke(); }
    v.dalle([[19.1, 61.2], [19.1, 68], [22.6, 71.2], [27.6, 68.2], [27.6, 61.2]], cv, 2.35, 0.14);
  },
  disque(c) { const g = c.createRadialGradient(0, 0, 20, 0, 0, 256); g.addColorStop(0, '#e0fbff'); g.addColorStop(0.35, '#6ad8f0'); g.addColorStop(0.85, '#2a9ad0'); g.addColorStop(0.9, '#f4ead0'); g.addColorStop(1, '#c8b890'); c.fillStyle = g; P.rond(c, 0, 0, 256); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineCap = 'round'; c.lineWidth = 9; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; c.beginPath(); c.arc(0, 0, 60 + (i % 3) * 55, a, a + 0.8); c.stroke(); } for (let i = 0; i < 6; i++) { c.save(); c.rotate((i / 6) * TAU); c.fillStyle = ['#e0483c', '#ffffff', '#ffd23a'][i % 3]; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 44, 0, TAU / 6); c.fill(); c.restore(); } },
  rampe(id, col) {
    const [cv, c] = P.toile(128, 1024); if (id === 'rampA') { c.fillStyle = 'rgba(60,130,70,0.9)'; c.fillRect(0, 0, 128, 1024); for (let y = 0; y < 1024; y += 34) { c.strokeStyle = y % 68 ? '#8a6a34' : '#a8844a'; c.lineWidth = 12; c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(64, y + 22, 128, y); c.stroke(); } } else { c.fillStyle = 'rgba(255,208,90,0.95)'; c.fillRect(0, 0, 128, 1024); const r = P.alea(4); for (let y = 0; y < 1024; y += 58) for (let x = 0; x < 3; x++) { c.fillStyle = '#b8682a'; P.poly(c, Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * TAU, q = 17 + r() * 7; return [x * 50 + (y % 116 ? 24 : 0) + Math.cos(a) * q, y + 28 + Math.sin(a) * q]; })); c.fill(); } }
    for (let y = 90; y < 1024; y += 256) { c.fillStyle = '#fff8dc'; P.poly(c, [[34, y + 40], [64, y], [94, y + 40], [94, y + 62], [64, y + 22], [34, y + 62]]); c.fill(); } return cv;
  },
  sol(T, S) {
    const { cv, c, X, Y, w, h } = toileSol(T, S, W, L, Y_MIN), r = P.alea(23); degrade(c, w, h, [[0, '#4f9a4a'], [0.4, '#7cbc52'], [1, '#5fa844']]);
    // quatre territoires : savane, jungle, banquise, bambouseraie
    const zone = (cx, cy, rx, ry, k, bord) => { c.fillStyle = bord; c.beginPath(); c.ellipse(X(cx), Y(cy), X(rx + 0.6), X(ry + 0.6), 0, 0, TAU); c.fill(); c.fillStyle = k; c.beginPath(); c.ellipse(X(cx), Y(cy), X(rx), X(ry), 0, 0, TAU); c.fill(); }; zone(6, 68, 9, 15, '#e8c468', '#a8803c'); zone(42, 70, 9, 15, '#c8ecf8', '#7ab0d0'); zone(23, 78, 12.5, 11.5, '#d8b878', '#8a6a3c'); zone(25, 97, 18, 5, '#3f8a44', '#2c6a34');
    for (let i = 0; i < 30; i++) { const x = 34 + r() * 13, y = 58 + r() * 24; if (Math.hypot((x - 42) / 9, (y - 70) / 15) > 0.85) continue; c.fillStyle = 'rgba(255,255,255,0.8)'; P.poly(c, [[X(x), Y(y)], [X(x + 1.4), Y(y + 0.7)], [X(x + 2.2), Y(y - 0.4)], [X(x + 0.8), Y(y - 1)]]); c.fill(); }
    for (let i = 0; i < 2400; i++) { const x = r() * w, y = r() * h; c.strokeStyle = r() < 0.5 ? 'rgba(40,100,40,0.35)' : 'rgba(210,240,140,0.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 4 - 2, y - 5 - r() * 7); c.stroke(); }
    voies(c, X, Y, T, X(3.7), [[1.2, 'rgba(40,50,20,0.3)'], [1.06, '#9a7a4a'], [0.94, '#ecd8a8'], [0.8, '#f4e4bc'], [0.05, 'rgba(150,110,60,0.55)', [0.4, 0.45]]]);
    // place centrale : rose des enclos
    const [cx, cy] = this.inserts.centre; for (const [q, k] of [[8.8, '#8a6a3c'], [8.4, '#f8e8c0'], [5, '#2f7a5a'], [4.75, '#fff4d8'], [3.2, '#2f7a5a'], [2.95, '#ffd87a']]) { c.fillStyle = k; P.rond(c, X(cx), Y(cy), X(q)); c.fill(); } for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + 0.26; c.save(); c.translate(X(cx) + Math.cos(a) * X(7.4), Y(cy) + Math.sin(a) * X(7.4)); c.rotate(a + Math.PI / 2); c.scale(X(0.55), X(0.55)); c.fillStyle = 'rgba(190,130,60,0.55)'; patte(c); c.restore(); }
    // feuillages tropicaux dans les coins
    for (const [x, y, n] of [[2, 98, 8], [45, 98, 8], [1.5, 46, 5], [46, 46, 5], [30, 48.6, 0]]) for (let i = 0; i < n; i++) { const a = (i / n) * TAU; c.save(); c.translate(X(x), Y(y)); c.rotate(a); c.fillStyle = i % 2 ? '#2f7a3c' : '#48a050'; c.beginPath(); c.ellipse(X(2.2), 0, X(2.1), X(0.62), 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(200,240,150,0.6)'; c.lineWidth = X(0.1); c.beginPath(); c.moveTo(X(0.4), 0); c.lineTo(X(4), 0); c.stroke(); c.restore(); }
    // traces de pattes des fugitifs
    c.fillStyle = 'rgba(90,60,30,0.55)'; for (const [x0, y0, dx, dy, n] of [[33, 30, 0.9, 1.6, 7], [8.5, 30, -0.35, 1.7, 6]]) for (let i = 0; i < n; i++) { c.save(); c.translate(X(x0 + dx * i + (i % 2) * 0.9), Y(y0 + dy * i)); c.rotate(Math.atan2(dx, dy)); c.scale(X(0.5), X(0.5)); patte(c); c.restore(); }
    titreSol(c, X, Y, 'ZOO', 'EN FOLIE', '#ffb63a', '#1c4a34'); couloirLanceur(c, X, Y, h, '#2f6a48', '#ffd87a', patte); return cv;
  },
  fronton() {
    const [cv, c] = P.toile(2048, 1024), r = P.alea(13); degrade(c, 2048, 1024, [[0, '#4fb8e0'], [0.6, '#c8f0e8'], [1, '#e8f4c0']]); for (const [x, y, q] of [[300, 460, 50], [1560, 480, 56], [1020, 520, 40]]) nuage(c, x, y, q); colline(c, 2048, 1024, 720, 36, 1.6, 1, '#8ccc6a'); colline(c, 2048, 1024, 800, 34, 1.1, 3, '#5fae50');
    // portail aux colonnes de bambou, animaux qui guettent
    for (const x of [180, 1868]) { for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#c89a52' : '#dcb068'; c.fillRect(x - 46, 300 + i * 122, 92, 118); c.fillStyle = '#8a642c'; c.fillRect(x - 52, 412 + i * 122, 104, 10); } } c.save(); c.strokeStyle = '#8a5a2c'; c.lineWidth = 190; c.beginPath(); c.moveTo(150, 235); c.quadraticCurveTo(1024, 130, 1898, 235); c.stroke(); c.strokeStyle = '#b87c40'; c.lineWidth = 160; c.stroke(); c.restore();
    P.contour(c, 'ZOO EN FOLIE', 1024, 188, 185, '#ffd23a', '#1c4a34', 0.24, P.MAIN);
    const tete = (x, y, q, a, b, oreille) => { c.fillStyle = a; for (const s of [-1, 1]) { if (oreille === 'long') { c.beginPath(); c.ellipse(x + s * q * 0.45, y - q * 1.3, q * 0.22, q * 0.7, s * 0.15, 0, TAU); c.fill(); } else { P.rond(c, x + s * q * (oreille || 0.75), y - q * 0.75, q * (oreille ? 0.62 : 0.36)); c.fill(); } } P.rond(c, x, y, q); c.fill(); c.fillStyle = b; c.beginPath(); c.ellipse(x, y + q * 0.35, q * 0.55, q * 0.42, 0, 0, TAU); c.fill(); for (const s of [-1, 1]) { c.fillStyle = '#ffffff'; P.rond(c, x + s * q * 0.38, y - q * 0.18, q * 0.22); c.fill(); c.fillStyle = '#1a1420'; P.rond(c, x + s * q * 0.35, y - q * 0.14, q * 0.12); c.fill(); } c.fillStyle = '#2a1a20'; c.beginPath(); c.ellipse(x, y + q * 0.18, q * 0.17, q * 0.12, 0, 0, TAU); c.fill(); };
    for (const [x, y, q, a, b, o] of [[430, 800, 92, '#ff9a3a', '#fff0dc'], [660, 840, 84, '#a8b0bc', '#e8ecf2', 1.05], [890, 800, 96, '#8a5a38', '#e0b088'], [1130, 850, 78, '#ffffff', '#ffd0d8', 'long'], [1360, 810, 92, '#f2b04a', '#ffe8bc'], [1600, 840, 84, '#a08cb8', '#c8a8c8']]) tete(x, y, q, a, b, o); for (let i = 0; i < 40; i++) { const x = r() * 2048; c.save(); c.translate(x, 1010 + r() * 20); c.rotate(-Math.PI / 2 + (r() - 0.5)); c.fillStyle = i % 2 ? '#2f7a3c' : '#48a050'; c.beginPath(); c.ellipse(50, 0, 72, 17, 0, 0, TAU); c.fill(); c.restore(); } return cv;
  },
  ciel(c, w, h) { degrade(c, w, h, [[0, '#3aa8d8'], [0.36, '#94dcf0'], [0.49, '#e8f8e0'], [0.52, '#9acc78'], [1, '#6aaa4a']]); const r = P.alea(6); for (let i = 0; i < 24; i++) nuage(c, r() * w, 180 + r() * 240, 14 + r() * 26, 'rgba(255,255,255,0.8)'); c.save(); c.beginPath(); c.rect(0, 0, w, 540); c.clip(); for (let k = 0; k < 3; k++) { colline(c, w, 540, 484 + k * 13, 11, 5 + k * 2, k * 2, ['#9ad08a', '#74b468', '#4f9a50'][k]); } c.restore(); },
  terre(c, n) { const r = P.alea(31); c.fillStyle = '#7cbc52'; c.fillRect(0, 0, n, n); for (let i = 0; i < 260; i++) { c.fillStyle = ['#6cae48', '#8ccc5e', '#5f9e40'][i % 3]; P.rond(c, r() * n, r() * n, 10 + r() * 34); c.fill(); } c.strokeStyle = '#e8d4a0'; c.lineWidth = 54; c.beginPath(); c.moveTo(0, n * 0.3); c.bezierCurveTo(n * 0.4, n * 0.1, n * 0.6, n * 0.5, n, n * 0.3); c.moveTo(n * 0.55, 0); c.bezierCurveTo(n * 0.4, n * 0.5, n * 0.7, n * 0.7, n * 0.55, n); c.stroke(); },
  decor(v) {
    // bassin des otaries au fond, avec son rocher ; jungle et volière
    v.pose(arbre(9, ['#3f9a4a', '#5cb85a', '#2f8a44']), -1, 124, 0.4); v.pose(arbre(8), 53, 124, 1); v.pose(arbre(6, ['#3f9a4a', '#5cb85a', '#2f8a44']), 52, 111, 2); v.pose(arbre(5.4), 0, 110.6, 3); v.pose(cloture(8, '#c89a62', 2), 26, 127.4);
    const ba = new Modele(); ba.a(G.c(6.4, 6.7, 1.1, 36), '#d8c49a', [0, 0.55, 0]).a(G.c(5.9, 5.9, 0.12, 36), '#4ac0e8', [0, 1.1, 0]); rocher(ba, [[0, 1.3, -1.6, 2, 0.7], [1.7, 1.2, -2.4, 1.4, 0.8], [-1.8, 1.1, -2.2, 1.3, 0.7]]); v.pose(ba, 26, 117.4);
    // volière en dentelle dorée
    const vo = new Modele(), d = '#f0c860'; vo.a(G.c(3.4, 3.5, 0.5, 26), '#8a6a3c', [0, 0.25, 0]); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, C = Math.cos(a), S = Math.sin(a); vo.a(G.tube([[C * 3.2, 0.4, S * 3.2], [C * 3.2, 5.6, S * 3.2], [C * 2.2, 8.2, S * 2.2], [0, 9.6, 0]], 0.09, 14), d); } for (const [y, q] of [[2.6, 3.2], [5.4, 3.2], [8.1, 2.25]]) vo.a(G.t(q, 0.09, TAU, 30), d, [0, y, 0], [Math.PI / 2, 0, 0]); vo.a(G.s(0.45), '#ffe28a', [0, 9.9, 0]); v.pose(vo, 9.5, 120); const VO = ['#ff5a5a', '#ffd23a', '#4ab8ff', '#8ae05a'].map((k) => { const m = new Modele(); m.a(G.s(0.5), k, [0, 0, 0], [0, 0, 0], [1.4, 0.9, 0.8]).a(G.s(0.34), k, [0.62, 0.35, 0]).a(G.n(0.14, 0.35, 8), '#ffa52e', [1, 0.32, 0], [0, 0, -Math.PI / 2]).a(G.b(0.8, 0.06, 1.5), k, [-0.1, 0.25, 0]); return v.mobile3d(m, 9.5, 120, 4); });
    // porte du zoo
    const po = new Modele(); for (const x of [-3.6, 3.6]) po.a(G.c(0.55, 0.6, 7.4, 12), '#c89a52', [x, 3.7, 0]).a(G.s(0.85), '#ffd23a', [x, 7.9, 0]); po.a(G.b(8.6, 1.9, 0.5), '#8a5a2c', [0, 6.8, 0]); v.pose(po, 42.4, 119, -0.12); const [cv, c] = P.toile(512, 112); planchesH(c, 0, 0, 512, 112, 3, ['#a8703a', '#b87c40']); P.contour(c, 'SORTIE', 256, 60, 80, '#ffd23a', '#1c4a34', 0.2, P.MAIN); v.panneau3d(cv, 42.4, 118.6, 6.8, 8, 1.75, [0, -0.12, 0], 0.35);
    // fougères sur les rebords
    const fg = new Modele(); for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, y = [6, 14, 42, 50, 86, 92, 98, 104, 36][i >> 1], p = v3(s < 0 ? -4.6 : W + 4.6, y); for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + i; fg.a(G.s(1, 8, 5), k % 2 ? '#3f9a4a' : '#6cc25a', [p.x + Math.cos(a) * 0.9, 5.7 + (k % 2) * 0.35, p.z + Math.sin(a) * 0.9], [0, -a, 0.35], [1.25, 0.12, 0.38]); } } v.fixe.l.push(...fg.l);
    const nu = [[2, 127, 25, 1.3], [48, 127, 27, 1.5]].map(([x, y, h, s]) => v.mobile3d(nuage3d(s), x, y, h));
    // otaries jongleuses
    const ot = [[23.2, 114.6, 0.4], [29, 114.4, Math.PI - 0.4]].map(([x, y, a]) => v.mobile3d(otarie(), x, y, 1.1, 0.95, a)), bal = new Modele(); for (let i = 0; i < 6; i++) bal.a(new THREE.SphereGeometry(0.75, 6, 12, (i / 6) * TAU, TAU / 6), ['#e0483c', '#ffffff', '#ffd23a'][i % 3]); v.ballon = v.mobile3d(bal, 26, 114.5, 5);
    // les huit fugitifs : ils gambadent derrière la table ; chaque étape en ramène un devant la porte
    v.fugit = PETITS.map((p, i) => v.mobile3d(petit(p), 8 + i * 5, 112, 0, 0.86)); v.ramene = Array(8).fill(0);
    v.anim.push((dt, t, J) => {
      const m = J.moment, n = m ? Math.floor(m.n) : v.fete > 0 ? 8 : 0, vif = v.fete > 0 ? 2 : 1; VO.forEach((g, i) => { const a = t * (0.9 + i * 0.13) * vif + i * 1.6, q = 1.3 + 0.7 * Math.sin(t * 0.5 + i); g.position.copy(v3(9.5 + Math.cos(a) * q, 120 + Math.sin(a) * q, 3.4 + i * 1.1 + Math.sin(t * 1.3 + i) * 0.5)); g.rotation.set(Math.sin(t * 14 + i) * 0.35, a + Math.PI / 2, 0); });
      const bt = (t * 0.62 * vif) % 2, u = bt < 1 ? bt : 2 - bt; v.ballon.position.copy(v3(25.1 + u * 2.1, 114.5, 5 + Math.sin(u * Math.PI) * 3.6)); v.ballon.rotation.z = t * 2; ot.forEach((g, i) => (g.rotation.z = Math.max(0, 1 - Math.abs(u - i) * 5) * 0.16)); nu.forEach((g, i) => (g.position.x = v3([2, 48][i], 0).x + Math.sin(t * 0.11 + i * 2) * 4));
      // ronde des fugitifs sur l'allée, chacun à son allure ; rangés devant la porte une fois ramenés
      v.fugit.forEach((g, i) => { v.ramene[i] = lisse(v.ramene[i], i < n ? 1 : 0, dt * 1.6); const k = v.ramene[i], s = Math.sin(t * (m ? 0.42 : 0.17) + i * 0.8), x = (24 + s * 22) * (1 - k) + (34.5 + (i % 4) * 2.7) * k, y = (109.4 + (i % 2) * 1.7) * (1 - k) + (i < 4 ? 113.6 : 111.2) * k, sens = Math.cos(t * (m ? 0.42 : 0.17) + i * 0.8) > 0 ? 0 : Math.PI; g.position.copy(v3(x, y, Math.abs(Math.sin(t * (k > 0.9 ? 3 : 9) * (m || k > 0.9 ? 1 : 0.55) + i)) * (v.fete > 0 ? 1.5 : 0.5))); g.rotation.y = k > 0.9 ? -Math.PI / 2 : sens; });
    });
  },
  films: {
    rampA: [[3, [10, 98, 9], [18, 101, 11], [9.5, 120, 5], [12, 119, 5], 48], [2.6, [26, 100, 8], [30, 103, 7], [26, 116, 3], [26, 115, 4], 46]],
    rampB: [[3.2, [30, 96, 14], [40, 104, 10], [40, 118, 5], [43, 119, 5], 48], [2.6, [44, 72, 14], [40, 78, 18], [55, 62, 10], [55, 62, 11], 46]],
    moment: [[3, [4, 101, 6], [30, 102, 7], [18, 111, 2], [38, 112, 2], 46], [2.8, [40, 100, 8], [40, 94, 14], [41, 119, 5], [30, 116, 6], 50]],
    multi: [[2.8, [30, -4, 20], [24, 34, 13], [25, 40, 1], [24, 74, 3], 50], [3, [52, 44, 22], [44, 86, 24], [30, 62, 3], [26, 118, 7], 50]],
    victoire: [[3.4, [30, 101, 6], [40, 102, 8], [38, 112, 2], [39, 114, 3], 46], [3, [26, 90, 18], [26, 78, 28], [26, 116, 6], [26, 114, 8], 52]],
  },
};
