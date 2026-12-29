// NUIT FORAINE : fête foraine de nuit. Montagnes russes et rivière des bûches hors de la table, grande roue,
// chaises volantes, autos tamponneuses, coup de marteau et feux d'artifice.
import * as THREE from 'three';
import { v3 } from '../../render.js';
import { W, L, Y_MIN } from '../../table.js';
import * as P from '../peintures.js';
import { G, Modele } from '../modeles.js';
import { TAU, lisse, yeux, mascotte, degrade, voies, toileSol, titreSol, couloirLanceur, fleche } from './commun.js';
import { artifice, surRail, voyage, doux } from './mecaniques.js';

const VIF = ['#ff5a7a', '#ffd23a', '#4ac8ff', '#9ae05a', '#c07aff'], SOL = -14;
const etoiles = (c, w, h, n, r) => { for (let i = 0; i < n; i++) { c.fillStyle = r() < 0.7 ? '#ffffff' : '#ffe0b0'; c.globalAlpha = 0.25 + r() * 0.6; P.rond(c, r() * w, r() * h, 0.8 + r() * 1.5); c.fill(); } c.globalAlpha = 1; };
const ampoules = (c, x0, y0, x1, y1, n, q, cols = ['#fff0b0', '#ffb84a']) => { for (let i = 0; i <= n; i++) { c.fillStyle = cols[i % cols.length]; P.rond(c, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, q); c.fill(); } };
const gerbe = (c, x, y, q, col, n = 22) => { c.strokeStyle = col; c.lineWidth = Math.max(2, q * 0.025); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(x + Math.cos(a) * q * 0.25, y + Math.sin(a) * q * 0.25); c.quadraticCurveTo(x + Math.cos(a) * q * 0.7, y + Math.sin(a) * q * 0.7 - q * 0.05, x + Math.cos(a) * q, y + Math.sin(a) * q + q * 0.12); c.stroke(); c.fillStyle = '#fff6d8'; P.rond(c, x + Math.cos(a) * q, y + Math.sin(a) * q + q * 0.12, q * 0.03); c.fill(); } c.globalAlpha = 1; };

const persos = {
  barnabe: () => { // l'ours Monsieur Loyal, haut-de-forme et veste rouge
    const b = '#9a6238', c = mascotte({ corps: '#d8304a', ventre: '#fff0d8', pied: '#2a1a30', main: '#ffffff', gros: 1.12 }), t = new Modele(); c.a(G.b(0.9, 0.5, 0.4), '#2a1a30', [0, 3.6, 1.35]); for (const y of [2.7, 2.1, 1.5]) c.a(G.s(0.15, 8, 6), '#ffd23a', [0, y, 1.78]);
    t.a(G.s(1.5), b, [0, 0.95, 0]).a(G.s(0.72), '#e0b080', [0, 0.6, 1.1], [0, 0, 0], [1.1, 0.8, 0.8]).a(G.s(0.26), '#2a1a20', [0, 0.95, 1.62], [0, 0, 0], [1.3, 0.9, 0.8]); for (const s of [-1, 1]) t.a(G.s(0.5), b, [s * 1.15, 2, 0]).a(G.s(0.3), '#e0b080', [s * 1.15, 2, 0.28]); t.a(G.c(1.75, 1.75, 0.16, 24), '#2a1a3a', [0, 2.2, 0]).a(G.c(1.1, 1, 1.9, 24), '#2a1a3a', [0, 3.15, 0]).a(G.c(1.06, 1.05, 0.45, 24), '#ff5a7a', [0, 2.5, 0]).a(G.tube([[-1, 0.42, 1.4], [-0.5, 0.2, 1.75], [0, 0.42, 1.8], [0.5, 0.2, 1.75], [1, 0.42, 1.4]], 0.13), '#4a2a1c'); return { c, t: yeux(t, 0.52, 1.35, 1.22, 0.27), y: 3.9 };
  },
  pralinette: () => { // la lapine et sa barbe à papa
    const b = '#f4e6f0', c = mascotte({ corps: b, ventre: '#ffffff', pied: '#ff8ac0', main: b, manche: '#7ad8e8' }), t = new Modele(); c.a(G.c(1.4, 2, 1.3, 20), '#7ad8e8', [0, 1.7, 0]).a(G.n(0.3, 1.7, 12), '#ffe0a0', [2.4, 5, 0.4], [Math.PI, 0, 0]); for (const [x, y, z, q] of [[0, 6.6, 0, 1], [0.6, 6.2, 0.2, 0.75], [-0.6, 6.2, 0, 0.75], [0.1, 7.3, 0, 0.7]]) c.a(G.s(q, 14, 10), '#ff9ad8', [2.4 + x, y, 0.4 + z]);
    t.a(G.s(1.35), b, [0, 0.95, 0]).a(G.s(0.5), '#ffffff', [0, 0.55, 1.05], [0, 0, 0], [1.3, 0.8, 0.7]).a(G.s(0.17), '#ff6a9a', [0, 0.85, 1.42]).a(G.b(0.42, 0.42, 0.12), '#ffffff', [0, 0.22, 1.32]); for (const s of [-1, 1]) t.a(G.s(0.5), b, [s * 0.62, 3, -0.1], [0, 0, -s * 0.18], [0.7, 2.5, 0.5]).a(G.s(0.34), '#ffa8c8', [s * 0.62, 3, 0.12], [0, 0, -s * 0.18], [0.6, 2.6, 0.4]); t.a(G.s(0.45), '#ff5a7a', [0.95, 2, 0.6], [0, 0, 0.4], [1.2, 0.7, 0.5]).a(G.s(0.45), '#ff5a7a', [0.3, 2.15, 0.7], [0, 0, -0.4], [1.2, 0.7, 0.5]); return { c, t: yeux(t, 0.46, 1.25, 1.08, 0.27, '#7a3a8a'), y: 3.8 };
  },
  zigomar: () => { // le renard magicien, cape étoilée
    const o = '#f0803a', c = mascotte({ corps: '#4a3aa8', ventre: '#fff0dc', pied: '#1a1440', main: '#ffffff', cote: -1 }), t = new Modele(); c.a(G.n(2.4, 3.6, 20), '#2a1f78', [0, 2, -0.7]).a(G.c(0.08, 0.08, 1.8, 8), '#1a1420', [-2.4, 5.6, 0.5], [0, 0, 0.4]).a(G.s(0.24), '#ffe86a', [-2.75, 6.5, 0.5]); for (let i = 0; i < 4; i++) c.a(G.s(0.7 - i * 0.05), i > 2 ? '#fff0dc' : o, [1 + i * 0.6, 0.8 + i * 0.7, -1.7]);
    t.a(G.s(1.32), o, [0, 0.95, 0]).a(G.n(0.75, 1.6, 16), '#fff0dc', [0, 0.65, 1.4], [Math.PI / 2, 0, 0]).a(G.s(0.22), '#1a1420', [0, 0.7, 2.2]); for (const s of [-1, 1]) t.a(G.n(0.55, 1.3, 10), o, [s * 0.85, 2.3, 0], [0, 0, -s * 0.25]).a(G.n(0.32, 0.8, 10), '#2a1420', [s * 0.85, 2.3, 0.2], [0, 0, -s * 0.25]); t.a(G.n(1, 2.6, 18), '#4a3aa8', [0, 3.2, -0.1]).a(G.t(1.05, 0.2, TAU, 22), '#ffd23a', [0, 2.05, -0.1], [Math.PI / 2, 0, 0]); return { c, t: yeux(t, 0.48, 1.35, 1.02, 0.25, '#2a7a5a'), y: 3.8 };
  },
};
function auto(col) { const m = new Modele(); m.a(G.c(1.5, 1.55, 0.5, 26), '#20182c', [0, 0.42, 0]).a(G.t(1.45, 0.24, TAU, 30), '#e8e8f4', [0, 0.5, 0], [Math.PI / 2, 0, 0]).a(G.s(1.22, 22, 12), col, [0.1, 0.75, 0], [0, 0, 0], [1.05, 0.62, 0.86]).a(G.b(0.8, 0.5, 1.1), '#2a2038', [-0.25, 1.2, 0]).a(G.b(0.22, 0.9, 1.1), P.mel(col, '#ffffff', 0.35), [-0.85, 1.4, 0]).a(G.c(0.05, 0.05, 2.6, 6), '#c8c8d8', [-1, 2.4, 0]).a(G.s(0.17, 8, 6), '#fff0a0', [-1, 3.7, 0]).a(G.t(0.28, 0.07, TAU, 14), '#ffffff', [0.35, 1.45, 0], [0, Math.PI / 2, 0.4]); for (const s of [-1, 1]) m.a(G.s(0.22, 10, 8), '#fff6c0', [1.22, 0.85, s * 0.45]); return m; }
const wagonnet = (col) => { const m = new Modele(); m.a(G.b(2.2, 0.9, 1.9), col, [0, 0.45, 0]).a(G.b(0.3, 0.7, 1.7), P.mel(col, '#ffffff', 0.4), [-0.95, 1.15, 0]).a(G.s(0.7, 14, 10), col, [1.1, 0.4, 0], [0, 0, 0], [0.7, 0.62, 1.3]).a(G.b(2.3, 0.14, 2), '#ffe28a', [0, 0.92, 0]); return m; };
const tente = (a, b, q = 5, h = 5) => { const m = new Modele(); for (let i = 0; i < 12; i++) m.a(new THREE.CylinderGeometry(q, q, h, 1, 1, true, (i / 12) * TAU, TAU / 12), i % 2 ? a : b, [0, h / 2, 0]).a(new THREE.ConeGeometry(q * 1.15, q * 0.9, 1, 1, true, (i / 12) * TAU, TAU / 12), i % 2 ? b : a, [0, h + q * 0.45, 0]); return m.a(G.c(0.08, 0.08, 2.4, 6), '#ffe28a', [0, h + q * 0.9 + 1, 0]).a(G.b(1.6, 0.8, 0.06), '#ffd23a', [0.8, h + q * 0.9 + 1.8, 0]); };

export const fete = {
  persos, acteurs: [['barnabe', -3.4, 74, 0.62], ['pralinette', W + 3.4, 62, -0.55], ['zigomar', -3.4, 24, 0.5]],
  roles: { rangee: 'pralinette', tir: 'barnabe', trou: 'zigomar', etape: 'barnabe', secret: 'pralinette' }, cap: true,
  lumieres: [['zeus', '#ffd0a0', 23, 82, 11, 12], ['gauche', '#ff80c0', 6, 48, 8, 9], ['droite', '#80c0ff', 41, 48, 8, 9], ['low', '#ffd8b8', 23.5, 18, 14, 3]],
  couleurs: VIF, saut: 0.8,
  rail: { col: '#ffe0f0', tra: '#c83a6a', pied: '#8a6ac0', lampes: VIF, buches: { col: '#e8c890', tra: '#7a4a2a', pied: '#6a5038', lampes: ['#5ad8ff', '#ffffff', '#4a9aff'], poids: 16 } },
  matieres: { marble: { color: '#f0dcec', roughness: 0.4 }, obsidian: { color: '#5a2a78', roughness: 0.4, metalness: 0.3 }, wood: { color: '#4a1c58', roughness: 0.45, metalness: 0.2 }, bronze: { color: '#c8405a', roughness: 0.4, metalness: 0.3 }, gold: { color: '#ffc85a' }, darkGold: { color: '#8a3a5a' }, redRubber: { color: '#ff4a8a' }, cap: { color: '#4a2468', roughness: 0.5, metalness: 0.2 } },
  inserts: { centre: [23, 41], rq: 8.6, re: 5.6, mb: [23, 28.8], rmb: 1.7, mult: 25.2, angles: [62, 118, 180, 230, 310, 0], fleches: [['rampA', 13.6, 48.4, 90], ['rampB', 32.4, 48.6, 90], ['orbitL', 6, 46.4, 118], ['orbitR', 41.6, 51.6, 72], ['scoop', 36.2, 36.4, 45]], sup: [['sp_marteau', 23, 52.6, '#ffe04a', '!', 1.1], ['sp_roue', 37.6, 56.6, '#ff8ad8', '○', 1], ['sp_rail_rampA', 10.6, 50.2, '#ffc23a', '★'], ['sp_rail_rampB', 35.4, 50.4, '#4ac8ff', '★']] },
  bumper(m, r, i) { m.a(G.c(r, r, 0.8, 24), VIF[i % 5]); },
  mobile: (id, i) => auto(VIF[i % 5]),
  bouge(o, dt, t) { o.g.position.y = o.choc * 0.5; o.g.rotation.z = Math.sin(t * 30) * o.choc * 0.2; },
  cible(i) { const [cv, c] = P.toile(170, 132); degrade(c, 170, 132, [[0, '#3a2a8a'], [0.6, '#2a6ac0'], [1, '#1a3a80']]); c.fillStyle = '#e8a828'; c.beginPath(); c.ellipse(78, 84, 46, 27, 0, 0, TAU); c.fill(); P.rond(c, 112, 48, 23); c.fill(); c.fillStyle = '#ff7a2a'; P.poly(c, [[130, 42], [158, 52], [130, 60]]); c.fill(); c.fillStyle = '#1a1430'; P.rond(c, 118, 42, 4.5); c.fill(); c.fillStyle = '#c88018'; c.beginPath(); c.ellipse(68, 82, 22, 12, -0.3, 0, TAU); c.fill(); c.strokeStyle = '#8ad8ff'; c.lineWidth = 7; c.beginPath(); for (let x = 0; x <= 170; x += 6) c.lineTo(x, 110 + Math.sin(x * 0.12 + i) * 5); c.stroke(); c.strokeStyle = '#ffc85a'; c.lineWidth = 9; c.strokeRect(0, 0, 170, 132); return cv; },
  jouet(m, i) { m.a(G.c(0.05, 0.05, 1.6, 5), '#f0e0ff', [0, 0.7, 0]).a(G.s(1.15, 18, 14), ['#ff5a7a', '#5ad0ff'][i % 2], [0, 2.4, 0], [0, 0, 0], [1, 1.18, 1]).a(G.n(0.22, 0.3, 8), '#ffffff', [0, 1, 0]).a(G.s(0.24, 8, 6), '#ffffff', [-0.4, 2.9, 0.85]); },
  poteau(m, h, n) { for (let i = 0; i < 5; i++) m.a(G.c(0.36, 0.36, h / 5, 12), i % 2 ? '#e84a6a' : '#f0dce8', [0, (h * (i + 0.5)) / 5, 0]); m.a(G.s(0.6), VIF[n % 5], [0, h + 0.45, 0]); },
  // entrée du train fantôme : gueule de monstre au-dessus des murs du plan
  trou(v, s) {
    const m = new Modele(), k = '#5a3a9a'; for (let i = 0; i <= 8; i++) { const a = -0.35 + (i / 8) * 4.1; m.a(G.s(1.25, 14, 10), i % 2 ? k : '#6a48b0', [Math.cos(a) * 3.3, 2, -Math.sin(a) * 3.3], [0, 0, 0], [1, 1.4, 1]); } m.a(G.s(3, 24, 14), k, [0, 4.4, -1.6], [0, 0, 0], [1.2, 0.62, 0.9]); for (const q of [-1, 1]) m.a(G.s(0.85), '#f0f0d0', [q * 1.4, 5.4, 0.6]).a(G.s(0.42), '#c82a3a', [q * 1.4, 5.35, 1.25]).a(G.n(0.55, 1.6, 8), '#ffb84a', [q * 2.2, 6.4, -1], [0, 0, -q * 0.5]); for (let i = -3; i < 4; i++) m.a(G.n(0.32, 0.95, 6), '#f4f0e0', [i * 0.75, 3.5, 1 - Math.abs(i) * 0.12], [Math.PI, 0, 0]); v.pose(m, s.x, s.y); v.enseigneTrou(s.x, s.y + 3.4, 8.4, 6);
    v.anim.push((dt, t, J) => { const on = J.state === 'play' && J.lamp('arrow_scoop') >= 2; v.enseigne.emissiveIntensity = on ? 0.6 + 0.3 * Math.sin(t * 6) : 0.3; });
  },
  disque(c) { // plancher du carrousel, chevaux peints
    c.fillStyle = '#7a2a5a'; P.rond(c, 0, 0, 256); c.fill(); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#a83a68' : '#c89048'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 236, (i / 12) * TAU, ((i + 1) / 12) * TAU); c.fill(); } for (let i = 0; i < 6; i++) { c.save(); c.rotate((i / 6) * TAU); c.translate(0, -160); c.fillStyle = ['#f0dce8', '#8ac8e8'][i % 2]; c.beginPath(); c.ellipse(0, 0, 40, 20, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(36, -24, 12, 26, 0.5, 0, TAU); c.fill(); c.fillRect(-32, 10, 9, 34); c.fillRect(22, 10, 9, 34); c.fillStyle = '#ffd23a'; c.fillRect(-10, -20, 22, 14); c.restore(); } c.fillStyle = '#ffd86a'; P.etoile(c, 0, 0, 82, 8, 0.6); c.fill(); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; c.fillStyle = i % 2 ? '#fff0b0' : '#ff8ad8'; P.rond(c, Math.cos(a) * 244, Math.sin(a) * 244, 8); c.fill(); }
  },
  gueule(c) { c.fillStyle = '#1a0a30'; P.rond(c, 0, 0, 126); c.fill(); },
  rampe(id) { const [cv, c] = P.toile(128, 1024), a = id === 'rampA'; c.fillStyle = a ? 'rgba(110,24,64,0.9)' : 'rgba(20,70,130,0.86)'; c.fillRect(0, 0, 128, 1024); for (let y = 0; y < 1024; y += 48) { c.fillStyle = a ? 'rgba(255,190,90,0.55)' : 'rgba(140,220,255,0.35)'; if (a) c.fillRect(14, y, 100, 9); else { c.beginPath(); c.ellipse(64, y, 46, 6, 0, 0, TAU); c.fill(); } } for (let y = 16; y < 1024; y += 32) for (const x of [8, 120]) { c.fillStyle = VIF[(y / 32 + (x > 60 ? 2 : 0)) % 5 | 0]; P.rond(c, x, y, 6); c.fill(); } for (let y = 90; y < 1024; y += 256) { c.fillStyle = '#fff0b0'; P.poly(c, [[34, y + 40], [64, y], [94, y + 40], [94, y + 62], [64, y + 22], [34, y + 62]]); c.fill(); } return cv; },
  sol(T, S) {
    const { cv, c, X, Y, w, h } = toileSol(T, S, W, L, Y_MIN), r = P.alea(77); degrade(c, w, h, [[0, '#1c1048'], [0.5, '#35185a'], [1, '#241442']]);
    // rayons du chapiteau autour du carrousel, pavés, confettis
    for (let i = 0; i < 28; i++) { c.fillStyle = i % 2 ? 'rgba(200,60,130,0.2)' : 'rgba(80,60,200,0.16)'; c.beginPath(); c.moveTo(X(23), Y(41)); c.arc(X(23), Y(41), X(80), (i / 28) * TAU, ((i + 1) / 28) * TAU); c.fill(); } for (let i = 0; i < 420; i++) { c.save(); c.translate(r() * w, r() * h); c.rotate(r() * 6); c.globalAlpha = 0.45; c.fillStyle = VIF[i % 5]; c.fillRect(0, 0, X(0.32), X(0.15)); c.restore(); }
    // piste des autos tamponneuses
    c.fillStyle = '#20243c'; c.strokeStyle = '#ffb84a'; c.lineWidth = X(0.3); c.beginPath(); c.roundRect(X(7.6), Y(86), X(31.8), X(15), X(4)); c.fill(); c.stroke(); for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) { c.fillStyle = 'rgba(120,130,190,0.16)'; c.fillRect(X(9 + i * 2.65), Y(85.4 - j * 2.8), X(2.65), X(2.8)); } P.contour(c, 'AUTOS', X(23.5), Y(78.6), X(4), 'rgba(255,120,180,0.5)', 'rgba(20,10,40,0.5)', 0.1);
    voies(c, X, Y, T, X(3.7), [[1.2, 'rgba(255,180,90,0.22)'], [1.04, '#7a4a98'], [0.92, '#43246c'], [0.78, '#54307e'], [0.06, '#ffcf7a', [0.35, 0.5]]]);
    c.fillStyle = '#ffb84a'; P.rond(c, X(23), Y(41), X(10.4)); c.fill(); c.fillStyle = '#2c1450'; P.rond(c, X(23), Y(41), X(10.1)); c.fill(); for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; c.fillStyle = i % 2 ? '#fff0b0' : '#ff8ad8'; P.rond(c, X(23) + Math.cos(a) * X(10.25), Y(41) + Math.sin(a) * X(10.25), X(0.2)); c.fill(); } c.fillStyle = 'rgba(200,70,140,0.35)'; P.etoile(c, X(23), Y(41), X(9.4), 12, 0.72); c.fill();
    gerbe(c, X(9), Y(96), X(4), '#ff8ac0'); gerbe(c, X(38), Y(97), X(4.4), '#6ad0ff'); gerbe(c, X(23.5), Y(100), X(3.2), '#ffd86a');
    titreSol(c, X, Y, 'NUIT', 'FORAINE', '#ff8ad8', '#2a0c40', P.GRAS); couloirLanceur(c, X, Y, h, '#4a1c58', '#ffc85a', fleche); return cv;
  },
  fronton() {
    const [cv, c] = P.toile(2048, 1024), r = P.alea(5); degrade(c, 2048, 1024, [[0, '#0c0828'], [0.6, '#3a1660'], [1, '#8a2a62']]); etoiles(c, 2048, 620, 420, r); for (const [x, y, q, k] of [[330, 330, 210, '#ff8ac0'], [1720, 300, 230, '#6ad0ff'], [1370, 420, 130, '#ffd86a'], [650, 440, 120, '#9ae05a']]) gerbe(c, x, y, q, k, 30);
    // grande roue, chapiteau, montagnes russes en silhouette éclairée
    c.strokeStyle = '#ff9ad8'; c.lineWidth = 9; P.rond(c, 1690, 720, 215); c.stroke(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.lineWidth = 4; c.beginPath(); c.moveTo(1690, 720); c.lineTo(1690 + Math.cos(a) * 215, 720 + Math.sin(a) * 215); c.stroke(); c.fillStyle = VIF[i % 5]; P.rond(c, 1690 + Math.cos(a) * 215, 720 + Math.sin(a) * 215, 24); c.fill(); }
    c.strokeStyle = '#ffc85a'; c.lineWidth = 12; c.beginPath(); c.moveTo(0, 900); for (let x = 0; x <= 760; x += 20) c.lineTo(x, 760 + Math.sin(x * 0.0125) * 130); c.stroke(); c.lineWidth = 4; for (let x = 20; x <= 760; x += 40) { c.beginPath(); c.moveTo(x, 760 + Math.sin(x * 0.0125) * 130); c.lineTo(x, 1024); c.stroke(); }
    for (let i = 0; i < 10; i++) { c.fillStyle = i % 2 ? '#d83a5a' : '#f0dcc8'; P.poly(c, [[1080, 560], [800 + i * 56, 800], [856 + i * 56, 800]]); c.fill(); c.fillRect(820 + i * 52, 800, 52, 224); } c.fillStyle = '#1a0c30'; c.fillRect(0, 960, 2048, 64); ampoules(c, 0, 960, 2048, 960, 60, 9);
    c.save(); c.translate(1024, 210); c.shadowColor = '#ff5ad0'; c.shadowBlur = 60; P.contour(c, 'NUIT FORAINE', 0, 0, 190, '#ffe0f4', '#7a1a8a', 0.2); c.shadowBlur = 0; c.restore(); ampoules(c, 330, 345, 1718, 345, 40, 9, VIF); return cv;
  },
  ciel(c, w, h) { degrade(c, w, h, [[0, '#06051c'], [0.36, '#1a0f40'], [0.49, '#5a2358'], [0.52, '#160c2a'], [1, '#0c0818']]); const r = P.alea(9); etoiles(c, w, h * 0.44, 700, r); c.fillStyle = '#f4e8c8'; P.rond(c, 1380, 200, 42); c.fill(); c.fillStyle = 'rgba(200,180,150,0.4)'; for (const [x, y, q] of [[1370, 190, 9], [1396, 212, 7], [1384, 176, 5]]) { P.rond(c, x, y, q); c.fill(); } for (let i = 0; i < 90; i++) { const x = r() * w, q = 14 + r() * 40; c.fillStyle = '#150a28'; c.fillRect(x, h * 0.515 - q, 16 + r() * 30, q + 20); c.fillStyle = 'rgba(255,200,110,0.6)'; for (let k = 0; k < 3; k++) c.fillRect(x + 4 + k * 6, h * 0.515 - q + 6 + r() * q * 0.6, 3, 4); } },
  terre(c, n) { const r = P.alea(31); c.fillStyle = '#2a2040'; c.fillRect(0, 0, n, n); for (let i = 0; i < 900; i++) { c.fillStyle = r() < 0.5 ? 'rgba(110,80,150,0.25)' : 'rgba(10,6,24,0.3)'; P.rond(c, r() * n, r() * n, 3 + r() * 12); c.fill(); } for (let i = 0; i < 40; i++) { const x = r() * n, y = r() * n, g = c.createRadialGradient(x, y, 0, x, y, 70); g.addColorStop(0, ['rgba(255,170,90,0.45)', 'rgba(255,100,180,0.35)', 'rgba(90,170,255,0.35)'][i % 3]); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - 70, y - 70, 140, 140); } },

  decor(v) {
    // chapiteaux et baraques derrière la table, lampions sur les bords
    v.pose(tente('#c8304e', '#e8d0bc', 6, 5), 9, 125); v.pose(tente('#3a58c8', '#e8d0bc', 5, 4.4), 45, 125.5); v.pose(tente('#d89a2a', '#7a2a6a', 7, 6), -40, 118, 0, 1.3, SOL); v.pose(tente('#2a9a8a', '#e8d0bc', 7, 6), 96, 122, 0, 1.3, SOL); v.pose(tente('#8a3ab8', '#e8b84a', 6, 5), 84, 34, 0, 1.2, SOL); v.pose(tente('#c8304e', '#e8b84a', 6, 5), -40, 26, 0, 1.2, SOL);
    const la = new Modele(); for (let i = 0; i < 22; i++) { const s = i % 2 ? W + 4.6 : -4.6, y = [4, 13, 34, 44, 53, 84, 90, 96, 102, 108, 112][i >> 1], p = v3(s, y); la.a(G.c(0.09, 0.13, 3.2, 6), '#8a3a6a', [p.x, 6.7, p.z]).a(G.s(0.55, 12, 9), VIF[i % 5], [p.x, 8.6, p.z], [0, 0, 0], [1, 0.8, 1]); } v.fixe.l.push(...la.l);

    // ── coup de marteau : colonne graduée au fond du stand, palet, cloche et maillet ──
    const H = 11, to = new Modele(); to.a(G.b(4.4, 2.2, 3.4), '#7a2a5a', [0, 1.1, 0]).a(G.b(2.1, H, 0.7), '#3a1c68', [0, H / 2 + 1, 0]).a(G.b(2.5, 0.4, 0.9), '#ffc85a', [0, H + 1.1, 0]).a(G.b(0.3, H, 0.2), '#e8d8f0', [0, H / 2 + 1, 0.42]); v.pose(to, 23, 64.4);
    const cl = v.mobile3d(new Modele().a(G.s(1.05, 20, 12), '#ffd23a', [0, 0, 0], [0, 0, 0], [1, 1, 1]).a(G.t(1.02, 0.16, TAU, 24), '#c8862a', [0, -0.3, 0], [Math.PI / 2, 0, 0]), 23, 64.2, H + 2.2), palet = v.mobile3d(new Modele().a(G.b(1.5, 0.5, 0.6), '#ff4a5a').a(G.s(0.3), '#ffffff', [0, 0, 0.3]), 23, 63.7, 1.6);
    const ma = new Modele(); ma.a(G.c(0.16, 0.16, 5, 8), '#c89058', [0, 2.5, 0]).a(G.c(0.8, 0.8, 2.1, 16), '#ff5a7a', [0, 5, 0], [0, 0, Math.PI / 2]).a(G.c(0.84, 0.84, 0.25, 16), '#ffd23a', [0.75, 5, 0], [0, 0, Math.PI / 2]).a(G.c(0.84, 0.84, 0.25, 16), '#ffd23a', [-0.75, 5, 0], [0, 0, Math.PI / 2]); const mail = v.mobile3d(ma, 28.2, 61.4, 0.6, 0.9);
    const NJ = 10, ja = v.instances(new THREE.SphereGeometry(0.3, 10, 8), NJ, new THREE.MeshBasicMaterial()), o = new THREE.Object3D(), cc = new THREE.Color(), JC = Array.from({ length: NJ }, (_, i) => new THREE.Color().setHSL(0.36 - (i / NJ) * 0.36, 1, 0.55)); ja.castShadow = false; for (let i = 0; i < NJ; i++) { o.position.copy(v3(23 + (i % 2 ? 0.72 : -0.72), 63.8, 2 + i * 1)); o.updateMatrix(); ja.setMatrixAt(i, o.matrix); ja.setColorAt(i, JC[i]); }
    v.frappe = null; let sonne = 0;
    v.anim.push((dt, t, J) => {
      const M = J.marteau, f = M ? (M.tape ?? J.force()) : 0, F = v.frappe; if (M && M.b.state === 'held') { (M.b.vue || (M.b.vue = new THREE.Vector3())).copy(v3(23, 59.6, 1.5)); if (F && F.t < 0.3) M.b.vue.y += Math.sin((F.t / 0.3) * Math.PI) * 1.4; M.vu = true; } else if (v.billeM && v.billeM.vue && v.billeM.state !== 'held') v.billeM.vue = null; if (M) v.billeM = M.b;
      for (let i = 0; i < NJ; i++) ja.setColorAt(i, cc.copy(JC[i]).multiplyScalar(M ? (f * NJ > i ? 1.7 : 0.12) : 0.2 + 0.5 * Math.max(0, Math.sin(t * 3 - i * 0.6)))); ja.instanceColor.needsUpdate = true;
      let hp = 1.6; if (F) { F.t += dt; const u = Math.max(0, F.t - 0.15); hp = 1.6 + Math.max(0, Math.sin(Math.min(1, u / 1.2) * Math.PI)) * F.f * (H - 0.6); if (F.t > 1.6) v.frappe = null; } palet.position.y = hp; mail.rotation.z = lisse(mail.rotation.z, F && F.t < 0.35 ? 1.5 : M ? -0.35 - f * 0.3 : -0.15, dt * (F ? 26 : 5)); sonne = Math.max(0, sonne - dt * 0.7); if (v.cloche) { v.cloche = false; sonne = 1; } cl.rotation.z = Math.sin(t * 28) * sonne * 0.5;
    });

    // ── grande roue, à droite de la table ──
    const RX = 82, RY = 84, RH = 7, RR = 16, ro = new Modele(); ro.a(G.t(RR, 0.35, TAU, 60), '#e878c0', [0, 0, 1.2]).a(G.t(RR, 0.35, TAU, 60), '#e878c0', [0, 0, -1.2]).a(G.t(RR * 0.55, 0.2, TAU, 40), '#8a78e0', [0, 0, 1.2]).a(G.c(1.4, 1.4, 3.6, 20), '#ffd23a', [0, 0, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; for (const z of [-1.2, 1.2]) ro.a(G.b(RR, 0.24, 0.24), '#b890e8', [Math.cos(a) * RR / 2, Math.sin(a) * RR / 2, z], [0, 0, a]); } const roue = v.mobile3d(ro, RX, RY, RH);
    const pi = new Modele(); for (const z of [-2.4, 2.4]) for (const s of [-1, 1]) pi.a(G.c(0.35, 0.6, 24, 10), '#6a58b8', [s * 4.6, SOL + 10.6, z], [0, 0, s * 0.4]); v.pose(pi, RX, RY);
    const na = new Modele(); na.a(G.c(1.5, 1.2, 1.4, 14), '#ffffff', [0, -1.5, 0]).a(G.n(1.8, 1, 14), '#ffffff', [0, 1, 0]).a(G.c(0.08, 0.08, 2.4, 6), '#e8d8f0', [0, 0, 0]); const nac = v.instances(na.geo(), 12); for (let i = 0; i < 12; i++) nac.setColorAt(i, new THREE.Color(i ? VIF[i % 5] : '#ffe28a'));
    const NL = 72, lr = v.instances(new THREE.SphereGeometry(0.34, 8, 6), NL, new THREE.MeshBasicMaterial()), LC = VIF.map((k) => new THREE.Color(k)); lr.castShadow = false; for (let i = 0; i < NL; i++) lr.setColorAt(i, LC[0]);
    v.angR = 0; v.vitR = 0.18; v.nacelle = new THREE.Vector3();
    v.anim.push((dt, t) => {
      v.vitR = lisse(v.vitR, v.aBord ? 1.75 : v.fete > 0 ? 0.7 : 0.18, dt * 2); v.angR += dt * v.vitR; roue.rotation.z = v.angR; const c0 = v3(RX, RY, RH);
      for (let i = 0; i < 12; i++) { const a = v.angR + (i / 12) * TAU; o.position.set(c0.x + Math.cos(a) * RR, c0.y + Math.sin(a) * RR, c0.z); o.rotation.set(0, 0, Math.sin(t * 2 + i) * 0.08 + v.vitR * 0.1); o.scale.setScalar(1); if (!i) v.nacelle.copy(o.position).add(new THREE.Vector3(0, 0.1, 0)); o.updateMatrix(); nac.setMatrixAt(i, o.matrix); } nac.instanceMatrix.needsUpdate = true;
      if (v.frame % 2 === 0) { o.rotation.set(0, 0, 0); for (let i = 0; i < NL; i++) { const a = v.angR + (i / NL) * TAU; o.position.set(c0.x + Math.cos(a) * RR, c0.y + Math.sin(a) * RR, c0.z + 1.7); o.updateMatrix(); lr.setMatrixAt(i, o.matrix); lr.setColorAt(i, cc.copy(LC[Math.floor(i / 6 + t * 1.5) % 5]).multiplyScalar(0.55 + 0.9 * Math.max(0, Math.sin(i * 0.5 - t * (v.aBord ? 12 : 3))))); } lr.instanceMatrix.needsUpdate = lr.instanceColor.needsUpdate = true; }
    });

    // ── chaises volantes, à gauche ──
    const cv = new Modele(); cv.a(G.c(1.6, 2.2, 18, 18), '#c83a6a', [0, SOL + 9, 0]).a(G.c(7.5, 6.6, 1.4, 28), '#ffc85a', [0, 4.6, 0]).a(G.n(7.7, 3, 28), '#c83a6a', [0, 6.8, 0]); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; cv.a(G.s(0.4, 8, 6), VIF[i % 5], [Math.cos(a) * 7.5, 4.6, Math.sin(a) * 7.5]); } v.pose(cv, -40, 74); const NS = 14, si = v.instances(new Modele().a(G.b(1.2, 0.2, 1.1), '#ffffff', [0, -8, 0]).a(G.b(0.2, 1, 1.1), '#ffffff', [-0.5, -7.5, 0]).a(G.s(0.48, 10, 8), '#f0c090', [0, -6.4, 0]).a(G.c(0.42, 0.5, 1.1, 10), '#ffffff', [0, -7.3, 0]).a(G.c(0.03, 0.03, 7, 4), '#ffffff', [0, -3.5, 0.4]).a(G.c(0.03, 0.03, 7, 4), '#ffffff', [0, -3.5, -0.4]).geo(), NS); for (let i = 0; i < NS; i++) si.setColorAt(i, LC[i % 5]); let tc = 0, vc = 1;
    v.anim.push((dt, t) => { vc = lisse(vc, v.fete > 0 || v.elan > 0 ? 2.4 : 1.1 + Math.sin(t * 0.3) * 0.5, dt); tc += dt * vc; const c0 = v3(-40, 74, 4.2); for (let i = 0; i < NS; i++) { const a = tc + (i / NS) * TAU; o.position.set(c0.x + Math.cos(a) * 7, c0.y, c0.z - Math.sin(a) * 7); o.rotation.set(0, a, 0.2 + vc * 0.3); o.updateMatrix(); si.setMatrixAt(i, o.matrix); } o.rotation.set(0, 0, 0); si.instanceMatrix.needsUpdate = true; });

    // feux d'artifice réguliers, et bouquet pendant les fêtes
    let att = 2, fusees = []; v.tirer = (x, y, h, col, g = 0) => fusees.push({ x, y, h: 0, H: h, col, g });
    v.anim.push((dt, t, J) => {
      att -= dt; if (att < 0) { const fort = v.fete > 0 || J.mbActive || J.mode('artifice'); att = fort ? 0.35 : 2.6 + Math.random() * 2; v.tirer(-6 + Math.random() * 64, 116 + Math.random() * 12, 10 + Math.random() * 12, VIF[Math.floor(Math.random() * 5)], Math.floor(Math.random() * 3)); }
      for (const f of fusees) { f.h += dt * 22; v.emit(v3(f.x, f.y, f.h), cc.set('#ffd8a0'), new THREE.Vector3((Math.random() - 0.5) * 2, -3, 0), 0.35, 4, 1.6); if (f.h >= f.H) { artifice(v, f.x, f.y, f.h, f.col, 46, f.g); v.flashLight('zeus', 0.35, f.col); f.fini = true; } } fusees = fusees.filter((f) => !f.fini);
    });
  },

  // train des montagnes russes et barque des bûches : ils circulent seuls, puis emportent la bille
  installer(v) {
    const R = v.voies.find((k) => k.r.id === 'russes'), B = v.voies.find((k) => k.r.id === 'buches'), N = 5, tr = v.instances(wagonnet('#ffffff').geo(), N), o = new THREE.Object3D(); for (let i = 0; i < N; i++) tr.setColorAt(i, new THREE.Color(VIF[i % 5]));
    const ba = new Modele(); ba.a(G.c(1.3, 1.3, 4, 16), '#9a6238', [0, 0.1, 0], [0, 0, Math.PI / 2], [0.8, 1, 1]).a(G.c(1, 1, 0.1, 16), '#e0b078', [2.02, 0.1, 0], [0, 0, Math.PI / 2]).a(G.c(1, 1, 0.1, 16), '#e0b078', [-2.02, 0.1, 0], [0, 0, Math.PI / 2]); const barque = v.mobile3d(ba, 57, 80); let s = 0, sb = 30;
    v.anim.push((dt, t) => {
      const bille = (K) => v.world.balls.find((b) => b.state === 'sky' && b.sky.def === K.r), b1 = bille(R), b2 = bille(B);
      if (b1) s = b1.sky.s + 0.3; else { s += dt * 26; if (s > R.r.len + 30) s = 0; } for (let i = 0; i < N; i++) { const q = s - i * 2.9; surRail(o, R, q, 0.1); o.scale.setScalar(q > 1 && q < R.r.len - 7 ? 1 : 0.0001); o.updateMatrix(); tr.setMatrixAt(i, o.matrix); } tr.instanceMatrix.needsUpdate = true;
      if (b2) sb = b2.sky.s; else { sb += dt * 15; if (sb > B.r.len + 20) sb = 0; } surRail(barque, B, sb, -0.3); barque.visible = sb > 1 && sb < B.r.len - 7;
      if (b2 && barque.position.y < 8 && barque.position.x > 24) for (let i = 0; i < 6; i++) v.emit(barque.position, v._eau || (v._eau = new THREE.Color('#a8e4ff')), new THREE.Vector3((Math.random() - 0.5) * 14, 7 + Math.random() * 7, (Math.random() - 0.5) * 14), 0.8, 24, 1.4);
    });
  },
  fx(v, name, d) {
    const cb = v.cartoon;
    switch (name) {
      case 'auto': { const o = v.mobs[d.id]; if (o) o.choc = 1; v.sparks(d.x, d.y, 1.4, '#fff0a0', 18, 15, 8); v.ring(d.x, d.y, '#ff7ab8', 6, 0.35); if (Math.random() < 0.35) cb.burst(v.th.mots.bumper[Math.floor(Math.random() * 3)], '#ffd23a', d.x, d.y, 5, 5.5, 0.9); return true; }
      case 'carambolage': for (const o of Object.values(v.mobs)) { o.choc = 1.4; v.sparks(o.m.x, o.m.y, 2, '#ffd23a', 24, 18, 12); } v.shakeIt(0.7); return true;
      case 'charge': v.ring(23, 59.6, '#ffe04a', 8, 0.6); cb.puff(23, 59.6, 1, 4, '#ffe8c0', 4); return true;
      case 'coup': v.frappe = { t: 0, f: d.f }; v.shakeIt(0.3 + d.f * 0.6); v.sparks(23, 59.6, 1.5, '#ffd23a', 30, 18, 14); v.ring(23, 59.6, '#ffffff', 9, 0.4); cb.burst(d.f > 0.9 ? 'BAM !' : 'POC !', '#ffd23a', 23, 57, 6, 5 + d.f * 5); return true;
      case 'cloche': v.cloche = true; v.fete = Math.max(v.fete, 4); artifice(v, 23, 64, 16, '#ffd23a', 70); for (let i = 0; i < 4; i++) v.tirer(4 + i * 14, 118, 12 + i * 2, VIF[i]); v.globalFlash('#ffd23a', 0.35); v.reagir(null, 1.4); return true;
      case 'roue': { v.aBord = true; const a = v3(38.3, 61, 1.4), p = new THREE.Vector3(); voyage(v, { ball: d.ball, dur: 4.55, fin: () => { v.aBord = false; }, pos: (t) => { const u = t < 0.9 ? doux(t / 0.9) : t > 3.8 ? 1 - doux((t - 3.8) / 0.75) : 1; p.copy(a).lerp(v.nacelle, u); p.y += Math.sin(u * Math.PI) * 12 * (u < 1 ? 1 : 0); return p; }, cam: (t) => (t < 3.7 ? { pos: v3(56 + t * 3, 38 + t * 2, 16 + t * 2), look: v3(78, 84, 7), fov: 54 } : { pos: v3(34, 20, 44), look: v3(36, 58, 3), fov: 50 }) }); v.reagir(null, 1); return true; }
      case 'finRoue': v.aBord = false; if (d.ball) d.ball.vue = null; return true;
      case 'railSommet': for (let i = 0; i < 5; i++) v.tirer(-4 + i * 14, 124, 16 + (i % 2) * 6, VIF[i], i % 3); return false;
      case 'multiball': case 'momentWin': case 'god': for (let i = 0; i < 6; i++) v.tirer(i * 10, 118 + (i % 2) * 6, 9 + (i % 3) * 5, VIF[i % 5], i % 3); return false;
    }
    return false;
  },
  films: {
    rampA: [[3, [-2, 88, 16], [6, 92, 20], [-18, 80, 14], [-10, 108, 18], 58], [2.6, [30, 92, 12], [36, 96, 16], [16, 122, 8], [30, 120, 16], 56]],
    rampB: [[3, [44, 60, 12], [48, 66, 18], [58, 96, 18], [60, 84, 12], 56], [2.6, [48, 46, 14], [52, 52, 20], [82, 84, 6], [82, 84, 9], 54]],
    moment: [[3, [30, 88, 8], [26, 92, 14], [12, 124, 6], [40, 124, 8], 54], [2.8, [54, 48, 12], [58, 52, 18], [82, 84, 6], [82, 84, 8], 54]],
    multi: [[2.8, [30, -4, 20], [24, 34, 13], [25, 40, 1], [24, 74, 3], 50], [3, [52, 44, 22], [40, 80, 20], [30, 62, 3], [26, 120, 14], 54]],
    victoire: [[2.8, [23, 34, 8], [23, 40, 12], [23, 64, 6], [23, 66, 12], 50], [3.6, [26, 74, 12], [26, 60, 22], [26, 122, 14], [26, 122, 18], 62]],
  },
};
