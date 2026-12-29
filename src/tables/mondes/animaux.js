// Mécanismes animés de la ferme, du zoo et de la plage : ce que la bille déclenche, et ce que les animaux lui font.
import * as THREE from 'three';
import { v3 } from '../../render.js';
import * as P from '../peintures.js';
import { G, Modele } from '../modeles.js';
import { TAU, lisse } from './commun.js';
import { artifice, courbe, doux } from './mecaniques.js';

const alea = (k = 1) => (Math.random() - 0.5) * 2 * k, C = {}, coul = (k) => C[k] || (C[k] = new THREE.Color(k)), d3 = new THREE.Vector3();
// gerbe orientée : plumes, laine, boue, lait, feuilles…
const jet = (v, x, y, h, cols, n, s, up, vie = 0.9, g = 12, br = 0.9) => { const p = v3(x, y, h); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = s * (0.3 + Math.random() * 0.7); v.emit(p, coul(cols[i % cols.length]), d3.set(Math.cos(a) * q, up * (0.5 + Math.random() * 0.7), Math.sin(a) * q), vie * (0.7 + Math.random() * 0.6), g, br); } };

// ───────── ferme ─────────
export const poule = (c = '#fff4e0') => new Modele().a(G.s(0.9), c, [0, 0.9, 0], [0, 0, 0.15], [1.25, 1, 0.9]).a(G.s(0.5), c, [0.95, 1.7, 0]).a(G.n(0.16, 0.4, 8), '#ffa62e', [1.5, 1.65, 0], [0, 0, -Math.PI / 2]).a(G.s(0.2), '#e8402e', [0.9, 2.2, 0], [0, 0, 0], [1.4, 1, 0.5]).a(G.n(0.55, 1.1, 8), c, [-1.1, 1.3, 0], [0, 0, 1.1]).a(G.s(0.8, 12, 8), c, [-0.1, 1.2, 1.1], [-0.5, 0, 0], [0.8, 0.16, 1]).a(G.s(0.8, 12, 8), c, [-0.1, 1.2, -1.1], [0.5, 0, 0], [0.8, 0.16, 1]).a(G.s(0.08, 8, 6), '#1a1420', [1.25, 1.85, 0.3]).a(G.s(0.08, 8, 6), '#1a1420', [1.25, 1.85, -0.3]);
export const fermeMeca = {
  cap: true, rail: { col: '#e8c080', tra: '#8a5030', lampes: ['#ffd23a', '#ff8a3a', '#fff0c0'], poids: 2 },
  helice(h) { const m = new Modele(); for (let i = 0; i < h.n; i++) { const a = (i / h.n) * TAU, c = Math.cos(a), s = -Math.sin(a), at = (x, z) => [c * x - s * z, 0, s * x + c * z]; const pt = (x, z, y) => { const q = at(x, z); q[1] = y; return q; }; m.a(G.b(h.r, 1.5, 0.36), '#8a5430', pt(h.r / 2, 0, 1), [0, a, 0]).a(G.b(h.r - 1.4, 0.12, 1.5), '#e8d4a8', pt(h.r / 2 + 0.6, 0.75, 1.85), [0.25, a, 0]); for (let k = 0; k < 4; k++) m.a(G.b(0.12, 0.2, 1.6), '#a86a3a', pt(1.7 + k * 0.85, 0.75, 1.95), [0.25, a, 0]); } return m.a(G.c(1.1, 1.2, 2.6, 18), '#c23a30', [0, 1.3, 0]).a(G.n(1.4, 1.1, 18), '#e8c080', [0, 3.1, 0]).a(G.s(0.28), '#ffd23a', [0, 3.8, 0]); },
  // un mouton touché bondit jusqu'à la grange
  envol(o, s) { const u = s, x = o.x0 + (23.5 - o.x0) * u, y = o.y0 + (72 - o.y0) * u; o.g.position.copy(v3(x, y, Math.sin(u * Math.PI) * 9)); o.g.rotation.set(0, o.cap, -s * TAU * 2); o.g.scale.setScalar(0.74 * (1 - u * u * 0.8)); },
  bouge(o, dt, t) { o.g.scale.multiplyScalar(0.74); o.g.position.y = Math.abs(Math.sin(t * 6 + o.m.x)) * 0.35; },
  installer(v) {
    const m = new Modele(); m.a(G.c(4.4, 4.4, 33, 26), '#8a94a8', [0, 2.5, 0]).a(G.s(4.42, 26, 12), '#c23a30', [0, 19, 0], [0, 0, 0], [1, 0.75, 1]); for (let k = 0; k < 9; k++) m.a(G.t(4.44, 0.16, TAU, 34), '#6a7488', [0, -12 + k * 3.8, 0], [Math.PI / 2, 0, 0]); v.pose(m, 63, 80);
    const N = 5, poules = Array.from({ length: N }, (_, i) => ({ g: v.mobile3d(poule(['#fff4e0', '#d8843a', '#f0c878'][i % 3]), 4, 40), t: 9 })); for (const p of poules) p.g.visible = false; let k = 0; v.lancerPoule = (x, y) => { const p = poules[k++ % N]; Object.assign(p, { t: 0, x, y, vx: 4 + Math.random() * 6, vy: 6 + Math.random() * 10 }); };
    // boule de laine autour de la bille
    const la = new Modele(); for (let i = 0; i < 22; i++) { const y = 1 - (i / 21) * 2, q = Math.sqrt(1 - y * y), a = i * 2.4; la.a(G.s(0.62, 9, 7), i % 3 ? '#f4ecdc' : '#fffaf0', [Math.cos(a) * q * 1.35, y * 1.35, Math.sin(a) * q * 1.35]); } const laine = v.mobile3d(la, 0, 0); laine.visible = false; v.laine = null;
    const PET = [['#ffb0d0', '#ffe0ea'], ['#ffd23a', '#e8b030'], ['#e8803a', '#c85a2a', '#d8a83a'], ['#e8f4ff', '#ffffff']];
    v.anim.push((dt, t, J) => {
      for (const p of poules) { p.t += dt; const on = p.t < 1.5; p.g.visible = on; if (!on) continue; p.g.position.copy(v3(p.x + p.vx * p.t, p.y + p.vy * p.t, 1.5 + 15 * p.t - 11 * p.t * p.t)); p.g.rotation.set(Math.sin(t * 38) * 0.45, Math.atan2(p.vy, p.vx), 0.2); if (Math.random() < dt * 30) v.emit(p.g.position, coul('#fff4e0'), d3.set(alea(2), 0.5, alea(2)), 1.1, 2, 0.8); }
      const L = v.laine; if (L) { L.t -= dt; const b = v.balls.get(L.b.id), on = L.t > 0 && b && (L.b.state === 'play' || L.b.state === 'ramp'); laine.visible = !!on; if (on) { laine.position.copy(b.position); laine.scale.setScalar(Math.min(1, L.t * 2)); laine.rotation.x += dt * 5; laine.rotation.z += dt * 4; if (Math.random() < dt * 24) v.emit(b.position, coul('#fff6e4'), d3.set(alea(3), 1, alea(3)), 0.9, 3, 0.8); } else v.laine = null; }
      const s = J.state === 'play' && J.moment ? J.saison : -1; if (s >= 0 && v.frame % 2 === 0) for (let i = 0; i < 2; i++) v.emit(v3(Math.random() * 47, 20 + Math.random() * 74, s === 1 ? 2 + Math.random() * 4 : 13), coul(PET[s][i % PET[s].length]), d3.set(alea(s === 1 ? 6 : 3), s === 1 ? alea(2) : -4, alea(3)), 2.2, s === 1 ? 0 : 0.6, 0.8);
    });
  },
  fx(v, name, d) {
    const cb = v.cartoon;
    switch (name) {
      case 'eject': for (let i = 0; i < 3; i++) v.lancerPoule(22 + i, 67); jet(v, 23.5, 67, 3, ['#ffd23a', '#fff4e0', '#e8b84a'], 40, 12, 12, 1.2, 8); return false;
      case 'mouton': { const o = v.mobs[d.id]; if (o) { o.saut = 0; o.x0 = d.x; o.y0 = d.y; } jet(v, d.x, d.y, 2, ['#fffaf0', '#f2ead8'], 34, 9, 7, 1.4, 5); v.ring(d.x, d.y, '#fff4e0', 7, 0.4); cb.burst(['BÊÊÊ !', 'MÊÊÊ !'][d.n % 2], '#ffffff', d.x, d.y + 2, 6, 6); if (d.ball) v.laine = { b: d.ball, t: 4 }; return true; }
      case 'retourMouton': cb.puff(d.x, d.y, 0.8, 4, '#fff4e0', 4); return true;
      case 'troupeau': for (let i = 0; i < 5; i++) v.lancerPoule(12 + i * 5, 60); jet(v, 23.5, 72, 6, ['#fffaf0', '#ffd23a'], 70, 16, 14, 1.6, 8); v.shakeIt(0.5); v.reagir(null, 1.4); return true;
      case 'helice': jet(v, d.x, d.y, 2, ['#ffe08a', '#e8b84a', '#fff4d0'], 16, 11, 8, 0.8, 10, 1.1); return true;
      case 'saison': v.ring(23.5, 57, ['#a8f07a', '#ffd23a', '#ff9a4a', '#bfe4ff'][d.n], 26, 1.2); return true;
      case 'drop': { const o = v.dropObjs[d.id]; if (o) { v.lancerPoule(o.x + 1.5, o.y); jet(v, o.x + 1, o.y, 1.6, ['#fff4e0', '#f0c878'], 18, 7, 7, 1.5, 3); if (Math.random() < 0.6) cb.burst('COT COT !', '#ffd23a', o.x + 5, o.y + 1, 5, 5.5); } return true; }
      case 'sling': jet(v, d.x, d.y, 1, ['#7a4a28', '#5a3418', '#a06a3a'], 26, 12, 9, 0.8, 26, 0.7); if (Math.random() < 0.3) { v.reagir('groin', 1); cb.burst('GROIN !', '#ffa0b0', d.x, d.y + 3, 5, 5); } return false;
      case 'kickback': { const k = v.T.kickbacks.find((q) => q.id === d.id); if (k) jet(v, k.x, k.y, 1, ['#ffffff', '#eef6ff'], 44, 8, 18, 1, 20); v.reagir('marguerite', 1); return false; }
      case 'standup': jet(v, d.x, d.y, 1.4, ['#ff8a2a', '#5cb85a'], 14, 8, 10, 0.8, 18); return false;
    } return false;
  },
};

// ───────── zoo ─────────
export const zooMeca = {
  rail: { col: '#8ad04a', tra: '#4a8a2a', corps: '#4fa03a', pied: '#6a5a3a', lampes: ['#e8ff6a', '#ffb03a'], poids: 3 },
  installer(v) {
    // éléphant : tête et oreilles au-dessus de l'enclos, trompe articulée qui descend sur le plateau
    const g = '#8a94a8', e = new Modele(); e.a(G.s(3.4, 24, 16), g, [0, 4, -1.6], [0, 0, 0], [1, 0.95, 1]).a(G.s(2.3, 22, 14), g, [0, 5, 2]).a(G.s(1.1), '#e84a5a', [0, 7.2, 1.8], [0, 0, 0], [1.4, 0.4, 1.2]).a(G.s(0.3), '#ffd23a', [0, 7.7, 1.8]); for (const s of [-1, 1]) e.a(G.s(0.34), '#ffffff', [s * 1.05, 5.9, 3.75]).a(G.s(0.2), '#2a1a20', [s * 1.05, 5.9, 4]).a(G.n(0.32, 2.2, 10), '#f6ecd8', [s * 1.2, 3.6, 4.2], [2, 0, 0]).a(G.c(0.9, 1, 2.6, 14), g, [s * 1.7, 1.2, 0]); v.pose(e, 23.4, 65.6, 0, 1, 1.4);
    const or = [-1, 1].map((s) => v.mobile3d(new Modele().a(G.s(2, 18, 12), g, [s * 1.7, 0, 0], [0, 0, 0], [1, 1.15, 0.2]).a(G.s(1.5, 16, 10), '#d8a0a8', [s * 1.7, 0, 0.25], [0, 0, 0], [1, 1.15, 0.12]), 23.4 + s * 1.9, 64, 6.4));
    const N = 16, tr = v.instances(new THREE.SphereGeometry(1, 14, 10), N, v.vc.clone()), o = new THREE.Object3D(), gris = coul('#949eb2'); tr.material.vertexColors = false; tr.material.color.set('#ffffff'); for (let i = 0; i < N; i++) tr.setColorAt(i, i % 2 ? gris : coul('#808aa0')); const bout = new THREE.Vector3().copy(v3(23.4, 50, 3.4)), but = new THREE.Vector3(), base = v3(23.4, 62.3, 5.6), mi = new THREE.Vector3(); v.prise = null;
    // crocodile : deux mâchoires qui pivotent, au-dessus de la glissière gauche
    const vert = '#5a9a4a', ma = [1, -1].map((s) => { const m = new Modele(); m.a(G.b(6, 0.9, 1.5), vert, [3, 0, s * 0.75]).a(G.s(0.85), vert, [6, 0.05, s * 0.75], [0, 0, 0], [1, 0.75, 0.95]).a(G.s(1.35), vert, [0, 0.2, s * 0.6], [0, 0, 0], [1, 0.8, 1]); for (let i = 0; i < 6; i++) m.a(G.n(0.26, 0.85, 6), '#fff8e8', [1.5 + i * 0.85, -0.1, -s * 0.25], [-s * Math.PI / 2, 0, 0]); for (let i = 0; i < 4; i++) m.a(G.n(0.3, 0.6, 5), '#3f7a34', [0.5 + i * 1.4, 0.7, s * 0.9]); m.a(G.s(0.5), '#ffe85a', [0.6, 1.05, s * 1]).a(G.b(0.12, 0.5, 0.3), '#1a1420', [0.98, 1.15, s * 1]); if (s > 0) m.a(G.s(0.2), '#3a6a30', [6.6, 0.6, 0.6]); return v.mobile3d(m, 4.6, 64.7, 3.5); }); let claque = 0; v.claquer = () => { claque = 1; };
    // tête du python au sommet du looping, langue qui sort
    const K = v.voies[0], te = new Modele(); te.a(G.s(1.9, 22, 14), '#4fa03a', [0.8, 0, 0], [0, 0, 0], [1.45, 0.75, 1.05]).a(G.s(1.4, 18, 10), '#d8e88a', [1.1, -0.5, 0], [0, 0, 0], [1.3, 0.6, 0.95]).a(G.b(2.2, 0.08, 0.14), '#ff4a6a', [4.2, -0.3, 0]); for (const s of [-1, 1]) te.a(G.s(0.5), '#ffe85a', [1.9, 0.9, s * 0.95]).a(G.b(0.2, 0.6, 0.14), '#1a1420', [2.3, 0.95, s * 1]); const p0 = K.L[Math.floor(K.n * 0.88)], tete = v.mobile3d(te, 0, 0); tete.position.copy(p0.p).add(new THREE.Vector3(-4, 1.5, 3));
    v.anim.push((dt, t, J) => {
      const Q = v.prise; let u = 0; if (Q) { Q.t += dt; if (Q.t > 2.2) v.prise = null; }
      if (Q && Q.t < 0.35) but.copy(v3(23.4, 48.4, 1.8)); else if (Q && Q.t < 0.95) but.copy(v3(18.5, 57, 14)); else if (Q && Q.t < 1.25) but.copy(v3(27, 49, 5)); else but.copy(v3(23.4 + Math.sin(t * 1.3) * 2, 49.6 + Math.sin(t * 0.9) * 0.8, 3.6 + Math.sin(t * 1.7) * 0.5)); bout.lerp(but, Math.min(1, dt * (Q ? 13 : 4)));
      if (Q && Q.t < 1.25 && Q.b.state === 'held') { if (Q.t > 0.2) { (Q.b.vue || (Q.b.vue = new THREE.Vector3())).copy(bout); Q.b.vue.y -= 1.2; } } else if (Q && Q.b.vue) Q.b.vue = null;
      mi.copy(base).lerp(bout, 0.45); mi.y += 4.5; for (let i = 0; i < N; i++) { u = i / (N - 1); const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; o.position.set(base.x * a + mi.x * b + bout.x * c, base.y * a + mi.y * b + bout.y * c, base.z * a + mi.z * b + bout.z * c); o.scale.setScalar(1.15 - u * 0.62); o.updateMatrix(); tr.setMatrixAt(i, o.matrix); } tr.instanceMatrix.needsUpdate = true;
      or.forEach((q, i) => { q.rotation.y = (i ? -1 : 1) * (0.35 + Math.sin(t * (Q ? 16 : 2.2)) * (Q ? 0.5 : 0.25)); });
      claque = Math.max(0, claque - dt * 1.6); const ou = claque > 0 ? Math.abs(Math.sin(claque * 14)) * 0.35 : 0.08 + (J.gueule || 0) * 0.5; ma[0].rotation.y = -ou; ma[1].rotation.y = ou; ma[0].position.y = ma[1].position.y = 3.5 + claque * 0.6;
      tete.rotation.set(0, -1.2 + Math.sin(t * 0.7) * 0.5, Math.sin(t * 1.1) * 0.15);
      const nuit = J.mode && J.mode('cirque'); if (Math.random() < dt * (nuit ? 40 : 8)) v.emit(v3(Math.random() * 47, 20 + Math.random() * 74, 1.5 + Math.random() * 4), coul('#e0ff7a'), d3.set(alea(1.5), alea(0.6), alea(1.5)), 1.8, 0, 1.6);
    });
  },
  fx(v, name, d) {
    const cb = v.cartoon;
    switch (name) {
      case 'trompe': v.prise = { b: d.ball, t: 0 }; v.ring(23.4, 48, '#bcd0f0', 8, 0.5); cb.burst('POUÊÊÊT !', '#8ad0ff', 23.4, 56, 9, 8); v.shakeIt(0.4); return true;
      case 'lancer': d.ball.vue = null; jet(v, 23.4, 50, 3, ['#8ad8ff', '#e0f8ff'], 46, 14, 12, 0.9, 18, 1.1); return true;
      case 'croco': v.claquer(); jet(v, 8, 64.6, 3, ['#8aff6a', '#ffffff'], 40, 14, 12, 0.8, 16, 1.2); cb.burst('CLAC !', '#8aff6a', 11, 66, 6, 8); v.shakeIt(0.6); return true;
      case 'rot': v.claquer(); cb.puff(10, 64, 3, 8, '#b8e88a', 6); cb.burst('BURP !', '#b8e88a', 14, 64, 6, 6); return true;
      case 'drop': { const o = v.dropObjs[d.id]; if (o) jet(v, o.x, o.y, 1.2, ['#c89a5a', '#8a5a30'], 22, 11, 9, 0.8, 22, 0.8); return false; }
      case 'standup': jet(v, d.x, d.y, 1.5, ['#ffe04a', '#fff08a'], 14, 9, 11, 0.8, 20); if (Math.random() < 0.4) cb.burst('OUH OUH !', '#ffb03a', d.x - 4, d.y, 5, 5.5); return false;
      case 'kickback': { const k = v.T.kickbacks.find((q) => q.id === d.id); if (k) jet(v, k.x, k.y, 1, ['#8ad8ff', '#e0f8ff'], 40, 8, 18, 0.9, 20, 1.1); return false; }
    } return false;
  },
};

// ───────── plage ─────────
export const plageMeca = (galion) => ({
  rail: { col: '#f0c080', tra: '#8a4a30', pied: '#6a3a2a', lampes: ['#ff8a3a', '#ffd23a', '#ff5a3a'], poids: 6 },
  installer(v) {
    // canon tourelle
    v.pose(new Modele().a(G.t(2.3, 0.22, TAU, 32), '#e8b04a', [0, 0.1, 0], [Math.PI / 2, 0, 0]), 8.6, 46.5); const c = new Modele(); c.a(G.c(1.75, 2.05, 5, 22), '#3a3a50', [1.1, 0, 0], [0, 0, -Math.PI / 2]).a(G.t(1.8, 0.28, TAU, 26), '#e8b04a', [3.5, 0, 0], [0, Math.PI / 2, 0]).a(G.t(2, 0.24, TAU, 26), '#e8b04a', [0.4, 0, 0], [0, Math.PI / 2, 0]).a(G.s(2), '#3a3a50', [-1.4, 0, 0]).a(G.s(0.5), '#e8b04a', [-3.4, 0, 0]).a(G.c(1.4, 1.4, 0.08, 20), '#12121c', [3.63, 0, 0], [0, 0, Math.PI / 2]); const can = v.mobile3d(c, 8.6, 46.5, 4.1, 0.82); let recul = 0; v.tirCanon = () => { recul = 1; };
    // galion sur l'eau du plateau
    const sh = v.mobile3d(galion(), 16, 73, 0.2, 0.62), G0 = v.world.mobiles.find((m) => m.id === 'galion1'); v.navire = { choc: 0, k: 0 };
    // volcan : cône hors de la table, lave et fumée
    const vo = new Modele(); vo.a(new THREE.CylinderGeometry(3.6, 7.2, 20, 26, 6, true), '#5a3a3a', [0, 12, 0]).a(new THREE.CylinderGeometry(7.2, 16, 17, 26, 3, true), '#4a3038', [0, -6.4, 0]).a(G.t(3.6, 0.6, TAU, 26), '#7a4a3a', [0, 22, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.3; vo.a(G.tube([[Math.cos(a) * 3.7, 22, Math.sin(a) * 3.7], [Math.cos(a + 0.15) * 5.4, 13, Math.sin(a + 0.15) * 5.4], [Math.cos(a) * 7.1, 4 + (i % 3) * 3, Math.sin(a) * 7.1]], 0.5), '#ff6a2a'); } v.pose(vo, 68, 75);
    const la = new THREE.Mesh(new THREE.CircleGeometry(3.5, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff7a2a' })); la.position.copy(v3(68, 75, 21.6)); v.table.add(la); let erup = 0; v.eruption = () => { erup = 2.6; };
    v.remplacer = async (objet) => {
      const change = async (g, n, taille, ry, h = 0) => { const o = await objet(n, taille / g.scale.x); o.rotation.y = ry; o.position.y = h; for (const q of [...g.children]) q.visible = false; g.add(o); };
      await change(sh, 'galion', 11, Math.PI / 2, -0.6); await change(v.gal, 'galion', 19, Math.PI / 2, -0.8); await change(can, 'canon', 9, Math.PI / 2, -2.6);
    };
    const p = new THREE.Vector3();
    v.anim.push((dt, t, J) => {
      recul = Math.max(0, recul - dt * 3); const a = J.canon ? J.angle() : 1.3 + Math.sin(t * 0.4) * 0.1; can.rotation.y = lisse(can.rotation.y, a, dt * 14); can.position.copy(v3(8.6 - Math.cos(a) * recul * 1.6, 46.5 - Math.sin(a) * recul * 1.6, 4.1)); if (J.canon) { v.billeC = J.canon.b; (v.billeC.vue || (v.billeC.vue = new THREE.Vector3())).copy(v3(8.6 + Math.cos(a) * 1.4, 46.5 + Math.sin(a) * 1.4, 4.1)); if (Math.random() < dt * 40) v.emit(v3(8.6 - Math.cos(a) * 2.8, 46.5 - Math.sin(a) * 2.8, 5.4), coul('#ffd23a'), d3.set(alea(4), 5, alea(4)), 0.4, 10, 2); } else if (v.billeC) { if (v.billeC.state !== 'rescue') v.billeC.vue = null; v.billeC = null; }
      const n = v.navire; n.choc = Math.max(0, n.choc - dt * 1.5); n.k = lisse(n.k, G0.actif ? 0 : 1, dt * (G0.actif ? 3 : 1.1)); sh.visible = n.k < 0.93; sh.position.copy(v3(G0.x, G0.y, 0.2 - n.k * 6)); sh.rotation.set(Math.sin(t * 1.4) * 0.06 + Math.sin(t * 24) * n.choc * 0.14, G0.vx < 0 ? Math.PI : 0, Math.sin(t * 1.1) * 0.05 + n.k * 0.7);
      if (G0.actif && v.frame % 3 === 0) v.emit(v3(G0.x - Math.sign(G0.vx) * 4, G0.y + alea(1), 0.4), coul('#d8f4ff'), d3.set(alea(2), 1, alea(2)), 0.9, 3, 0.7);
      erup = Math.max(0, erup - dt); la.material.color.set('#ff7a2a').multiplyScalar(0.9 + 0.3 * Math.sin(t * 3) + erup); if (Math.random() < dt * (erup > 0 ? 200 : 9)) for (let i = 0; i < (erup > 0 ? 3 : 1); i++) v.emit(p.copy(v3(68 + alea(2), 75 + alea(2), 22)), coul(['#ff5a2a', '#ffb03a', '#ffe08a'][i]), d3.set(alea(7), 9 + Math.random() * (erup > 0 ? 18 : 3), alea(7)), 1.3, 14, 1.8);
      // la marée se voit : l'écume file dans le sens du courant
      if (J.maree && Math.abs(J.maree) > 0.12 && v.frame % 2 === 0) v.emit(v3(6 + Math.random() * 35, 64 + Math.random() * 24, 0.3), coul('#c8f0ff'), d3.set(J.maree * 34, 0, 0), 0.8, 0, 0.5 + Math.abs(J.maree) * 0.5);
    });
  },
  fx(v, name, d) {
    const cb = v.cartoon;
    switch (name) {
      case 'charge': v.ring(8.6, 46.5, '#ffb03a', 8, 0.6); return true;
      case 'canon': { d.ball.vue = null; v.billeC = null; v.tirCanon(); v.shakeIt(0.9); const x = d.x + Math.cos(d.a) * 2, y = d.y + Math.sin(d.a) * 2; jet(v, x, y, 3, ['#ffe08a', '#ff8a3a', '#a898a8'], 60, 13, 7, 0.9, 4, 1.4); for (let i = 0; i < 4; i++) cb.puff(x + alea(2), y + i * 1.4, 2, 6, '#d8ccd0', 5); cb.burst('BOUM !', '#ffb03a', x + 5, y + 3, 6, 8); return true; }
      case 'touche': v.navire.choc = 1; jet(v, d.x, d.y, 2, ['#b0703a', '#7a4a2a', '#ffb03a'], 40, 15, 12, 0.9, 20, 1); jet(v, d.x, d.y, 0.5, ['#d8f4ff'], 24, 9, 14, 0.8, 22); cb.burst('CRAC !', '#ff8a5a', d.x, d.y + 4, 7, 6); return true;
      case 'coule': v.navire.choc = 1; for (let i = 0; i < 4; i++) { jet(v, d.x + alea(4), d.y + alea(2), 1, ['#ffd23a', '#ffe88a', '#d8f4ff'], 34, 15, 18, 1.4, 18, 1.4); cb.puff(d.x + alea(4), d.y, 2, 7, '#e8f6ff', 5); } v.shakeIt(1); v.fete = Math.max(v.fete, 4); v.reagir(null, 1.4); return true;
      case 'renfort': v.ring(16, 73, '#8ad8ff', 14, 1); return true;
      case 'railSommet': v.eruption(); return false;
      case 'drop': { const o = v.dropObjs[d.id]; if (o) jet(v, o.x + 1, o.y, 1.2, ['#a8642e', '#7a4420', '#ff9ad0'], 22, 11, 10, 0.8, 20, 0.9); return false; }
      case 'standup': jet(v, d.x, d.y, 1.4, ['#ffd0e8', '#ffffff'], 16, 8, 10, 0.9, 14); return false;
      case 'kickback': { const k = v.T.kickbacks.find((q) => q.id === d.id); if (k) jet(v, k.x, k.y, 1, ['#8ae0f0', '#e0faff'], 50, 9, 20, 1, 22); return false; }
      case 'bumper': { const b = v.T.bumpers.find((q) => q.id === d.id); if (b) jet(v, b.x, b.y, 1, ['#d8f4ff'], 12, 10, 7, 0.6, 20); return false; }
    } return false;
  },
});
