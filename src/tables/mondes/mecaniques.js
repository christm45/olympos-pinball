// Ce qui bouge dans les mondes : rails hors de la table, obstacles mobiles, sauveteurs, voyages filmés de la bille.
// Tout suit le temps du jeu : une pause ou un ralenti s'applique aussi aux animations.
import * as THREE from 'three';
import { v3 } from '../../render.js';
import { rampAt } from '../../physics.js';
import { G, Modele } from '../modeles.js';
import { TAU, yeux } from './commun.js';

const alea = (k = 1) => (Math.random() - 0.5) * 2 * k, doux = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export { doux };
export const courbe = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => v3(...p)), false, 'centripetal');

// ── feu d'artifice : boule, saule ou anneau ──
export function artifice(v, x, y, h, col, n = 60, genre = 0) {
  const c = new THREE.Color(col), p = v3(x, y, h), d = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, z = genre === 2 ? 0 : alea(), s = Math.sqrt(1 - z * z), q = (genre === 1 ? 9 : 13) * (0.8 + Math.random() * 0.3); d.set(Math.cos(a) * s * q, z * q + (genre === 1 ? 6 : 2), Math.sin(a) * s * q); v.emit(p, c, d, genre === 1 ? 1.7 : 1.1 + Math.random() * 0.4, genre === 1 ? 9 : 6, 2.2); }
}

// ───────── rails hors de la table ─────────
function cadres(r) {
  const n = Math.ceil(r.len / 1.2), L = [], up = new THREE.Vector3(0, 1, 0); let cote = null;
  const pt = (s) => { const p = rampAt(r, Math.max(0, Math.min(r.len, s))); return v3(p.x, p.y, p.h); };
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * r.len, p = pt(s), t = pt(s + 0.6).sub(pt(s - 0.6)).normalize(), c = new THREE.Vector3().crossVectors(t, up);
    if (cote) { if (c.dot(cote) < 0) c.negate(); if (c.length() < 0.35) c.copy(cote); c.addScaledVector(t, -c.dot(t)).normalize(); c.lerp(cote, 0.35).addScaledVector(t, -c.dot(t)).normalize(); } else c.normalize();
    cote = c; L.push({ p, t, c, n: new THREE.Vector3().crossVectors(c, t).normalize() });
  }
  return { n, L };
}
// repère du rail à l'abscisse s : place un objet qui regarde vers l'avant (+x)
export function surRail(o, K, s, haut = 0) { const u = Math.max(0, Math.min(0.9999, s / K.r.len)) * K.n, i = Math.floor(u), a = K.L[i], b = K.L[Math.min(K.n, i + 1)], f = u - i; o.position.copy(a.p).lerp(b.p, f).addScaledVector(a.n, haut); const m = surRail.m || (surRail.m = new THREE.Matrix4()); m.makeBasis(a.t, a.n, a.c); o.quaternion.setFromRotationMatrix(m); }
function rails(v) {
  const SOL = -14; v.voies = [];
  for (const r of v.world.rails) {
    const K = { r, ...cadres(r) }, st = { col: '#d8dcf0', tra: '#6a5a8a', lampes: ['#ffd23a'], ...(v.D.rail || {}), ...((v.D.rail || {})[r.id] || {}) }, m = new Modele(); v.voies.push(K); K.st = st;
    const fil = (dc, dn, q, col) => m.a(G.tube(K.L.map((e) => { const p = e.p.clone().addScaledVector(e.c, dc).addScaledVector(e.n, dn); return [p.x, p.y, p.z]; }), q, K.n), col);
    fil(1.25, -0.25, 0.2, st.col); fil(-1.25, -0.25, 0.2, st.col); if (st.corps) fil(0, -1.5, 1.05, st.corps); else fil(0, -1.1, 0.24, st.tra);
    const e0 = new THREE.Euler(), q0 = new THREE.Quaternion(), M = new THREE.Matrix4();
    K.L.forEach((e, i) => {
      if (i % 3 === 0) { M.makeBasis(e.t, e.n, e.c); e0.setFromQuaternion(q0.setFromRotationMatrix(M)); const p = e.p.clone().addScaledVector(e.n, -0.6); m.a(G.b(0.3, 0.2, 2.7), st.tra, [p.x, p.y, p.z], [e0.x, e0.y, e0.z]); }
      const x = e.p.x + 26, y = 50 - e.p.z; if (i % 11 === 5 && e.n.y > 0.6 && (x < -2.5 || x > 54.5)) { const h = e.p.y - 1 - SOL; m.a(G.c(0.28, 0.42, h, 8), st.pied || st.tra, [e.p.x, SOL + h / 2, e.p.z]).a(G.c(1, 1.3, 0.6, 10), st.tra, [e.p.x, SOL + 0.3, e.p.z]); }
    });
    v.fixe.l.push(...m.l);
    // guirlande de lampes : elle court le long du rail quand il est ouvert, et s'embrase au passage de la bille
    const N = Math.floor(K.n / 2) * 2, I = v.instances(new THREE.SphereGeometry(0.26, 8, 6), N, new THREE.MeshBasicMaterial()), o = new THREE.Object3D(), C = st.lampes.map((c) => new THREE.Color(c)), cc = new THREE.Color(); I.castShadow = false;
    for (let i = 0; i < N; i++) { const e = K.L[(i >> 1) * 2 + 1] || K.L[K.n]; o.position.copy(e.p).addScaledVector(e.c, i % 2 ? 1.62 : -1.62).addScaledVector(e.n, -0.2); o.updateMatrix(); I.setMatrixAt(i, o.matrix); I.setColorAt(i, C[0]); }
    K.eclat = 0;
    v.anim.push((dt, t) => {
      K.eclat = Math.max(0, K.eclat - dt * 0.6); if (v.frame % 2) return; const b = v.world.balls.find((q) => q.state === 'sky' && q.sky.def === r), ouvert = !!v.world.divert[r.from], u = b ? (b.sky.s / r.len) * (N / 2) : -99;
      for (let i = 0; i < N; i++) { const k = i >> 1; let g = 0.22 + 0.12 * Math.sin(t * 2 + k * 0.7); if (ouvert) g = 0.25 + 1.5 * Math.max(0, Math.sin(k * 0.45 - t * 9)) ** 3; if (b) g = Math.max(g, 2.6 * Math.exp(-Math.abs(k - u) * 0.28)); g += K.eclat * 1.6; I.setColorAt(i, cc.copy(C[k % C.length]).multiplyScalar(g)); }
      I.instanceColor.needsUpdate = true;
      if (b) { const m2 = v.balls.get(b.id); if (m2) for (let k = 0; k < 3; k++) v.emit(m2.position, C[k % C.length], new THREE.Vector3(alea(2.5), alea(2), alea(2.5)), 0.6 + Math.random() * 0.4, st.poids ?? 3, 2); }
    });
  }
}

// ───────── obstacles mobiles et hélices ─────────
function mobiles(v) {
  const D = v.D; v.mobs = {};
  if (D.mobile) v.world.mobiles.forEach((m, i) => { const mo = D.mobile(m.id, i); if (!mo) return; const g = v.mobile3d(mo, m.x, m.y); v.mobs[m.id] = { g, m, k: m.actif ? 1 : 0, choc: 0, cap: 0, saut: 9 }; });
  if (Object.keys(v.mobs).length) v.anim.push((dt, t) => {
    for (const o of Object.values(v.mobs)) {
      const { g, m } = o; o.choc = Math.max(0, o.choc - dt * 4); o.saut += dt; const parti = !m.actif && o.saut < 1 && D.envol;
      if (Math.hypot(m.vx, m.vy) > 0.4) { let a = Math.atan2(m.vy, m.vx) - o.cap; a = Math.atan2(Math.sin(a), Math.cos(a)); o.cap += a * Math.min(1, dt * 4); }
      if (parti) { g.visible = true; D.envol(o, o.saut, t); continue; }
      o.k += ((m.actif ? 1 : 0) - o.k) * Math.min(1, dt * 7); g.visible = o.k > 0.02; g.position.copy(v3(m.x, m.y, 0)); g.scale.setScalar(o.k * (1 + o.choc * 0.18)); g.rotation.set(0, D.cap ? o.cap : 0, 0); if (D.bouge) D.bouge(o, dt, t);
    }
  });
  if (D.helice) for (const h of v.world.helices) { const g = v.mobile3d(D.helice(h), h.x, h.y); v.anim.push(() => { g.rotation.y = h.angle; }); }
}

// ───────── sauveteurs : ils plongent, attrapent la bille et la déposent dans un couloir de retour ─────────
const poule3d = () => { const m = new Modele(); for (const [x, y, z, c] of [[0, 0, 0, '#fff4e0'], [-2.6, 0.7, 1.4, '#d8843a'], [-2.6, 0.5, -1.4, '#f0c878']]) { m.a(G.s(1.1), c, [x, y, z], [0, 0, 0.15], [1.25, 1, 0.9]).a(G.s(0.62), c, [x + 1.15, y + 0.95, z]).a(G.n(0.2, 0.5, 8), '#ffa62e', [x + 1.85, y + 0.9, z], [0, 0, -Math.PI / 2]).a(G.s(0.24), '#e8402e', [x + 1.1, y + 1.6, z], [0, 0, 0], [1.4, 1, 0.5]).a(G.n(0.7, 1.4, 8), c, [x - 1.4, y + 0.5, z], [0, 0, 1.1]); for (const s of [-1, 1]) m.a(G.s(0.1, 8, 6), '#1a1420', [x + 1.5, y + 1.15, z + s * 0.42]).a(G.s(1, 12, 8), c, [x - 0.1, y + 0.6, z + s * 1.5], [s * -0.5, 0, 0], [0.8, 0.16, 1.1]); } return m; };
export const SAUVETEURS = {
  ferme: poule3d,
  zoo() { const m = new Modele(), b = '#8a5a34', f = '#e8bc90'; m.a(G.tube([[0, 22, 0], [0.3, 12, 0], [0, 1.8, 0]], 0.16), '#4f9a44').a(G.s(1), b, [0, -0.6, 0], [0, 0, 0], [1, 1.25, 0.9]).a(G.s(0.85), b, [0.2, 1, 0]).a(G.s(0.58), f, [0.72, 0.85, 0]).a(G.tube([[0, 0.1, 0.6], [0.2, 1.6, 0.7], [0, 2.8, 0.1]], 0.24), b).a(G.tube([[0, -0.2, -0.7], [0.7, -1.4, -0.7], [0.5, -2.2, -0.2]], 0.24), b).a(G.tube([[-0.8, -1.4, 0], [-2, -1.8, 0], [-2.2, -0.4, 0]], 0.15), b); for (const s of [-1, 1]) m.a(G.s(0.34), f, [0.1, 1.1, s * 0.9], [0, 0, 0], [0.4, 1, 1]).a(G.s(0.14, 8, 6), '#1a1420', [1.12, 1.15, s * 0.28]).a(G.tube([[0, -1.4, s * 0.4], [0.5, -2.2, s * 0.6], [0.1, -2.6, s * 0.6]], 0.24), b); return m; },
  caraibes() { const m = new Modele(), b = '#5a8ad0'; m.a(G.s(1.2, 24, 14), b, [0, 0, 0], [0, 0, 0], [2.4, 0.95, 0.9]).a(G.s(1.05, 24, 14), '#f0f6ff', [0.2, -0.32, 0], [0, 0, 0], [2.2, 0.8, 0.82]).a(G.k(0.32, 1), b, [3.2, -0.2, 0], [0, 0, Math.PI / 2]).a(G.n(0.6, 1.6, 8), b, [-0.3, 1.4, 0], [0, 0, 0.5], [1, 1, 0.3]); for (const s of [-1, 1]) m.a(G.s(0.13, 8, 6), '#101828', [2.3, 0.2, s * 0.72]).a(G.s(1, 10, 6), b, [0.7, -0.7, s * 1.3], [s * 0.5, 0, 0], [0.5, 0.12, 0.9]).a(G.s(1, 10, 6), b, [-3.2, 0, s * 0.8], [0, s * 0.5, 0], [0.5, 0.12, 0.9]); return m; },
  espace() { const m = new Modele(); m.a(G.s(3, 30, 12), '#b8c4ec', [0, 0, 0], [0, 0, 0], [1, 0.28, 1]).a(G.t(2.7, 0.26, TAU, 32), '#5a68a8', [0, 0, 0], [Math.PI / 2, 0, 0]).a(G.s(1.35, 22, 12), '#8fff9a', [0, 0.7, 0], [0, 0, 0], [1, 0.8, 1]).a(G.c(0.9, 1.3, 0.5, 20), '#5af0ff', [0, -0.85, 0]); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; m.a(G.s(0.26, 8, 6), ['#ffd23a', '#ff5ac0', '#5af0ff'][i % 3], [Math.cos(a) * 2.5, 0.2, Math.sin(a) * 2.5]); } return m; },
  fete() { const m = new Modele(), C = ['#ff5a7a', '#ffe04a', '#5ad0ff', '#c07aff']; for (let i = 0; i < 8; i++) m.a(new THREE.SphereGeometry(3.4, 5, 16, (i / 8) * TAU, TAU / 8), C[i % 4], [0, 6.2, 0], [0, 0, 0], [1, 1.12, 1]); m.a(G.n(1.5, 1.6, 16), C[0], [0, 2.3, 0], [Math.PI, 0, 0]).a(G.c(1.15, 0.9, 1.3, 14), '#b8783a', [0, -0.2, 0]).a(G.t(1.15, 0.16, TAU, 20), '#ffe0a0', [0, 0.45, 0], [Math.PI / 2, 0, 0]); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m.a(G.c(0.05, 0.05, 2.4, 5), '#ffe0a0', [x, 1.5, z]); return m; },
  mesa() { const m = new Modele(), o = '#ffb02e', n = '#2a2430'; m.a(G.s(1.5, 22, 14), o, [0, 1, 0], [0, 0, 0], [1.5, 1, 1]).a(G.s(1.1, 18, 12), '#8ad8ff', [1.15, 1.15, 0], [0, 0, 0], [1, 0.85, 0.95]).a(G.c(0.2, 0.42, 4.2, 10), o, [-3.6, 1.3, 0], [0, 0, Math.PI / 2]).a(G.b(0.3, 1.6, 0.16), '#ff5a3c', [-5.5, 1.9, 0]).a(G.c(0.14, 0.14, 1, 8), n, [0, 2.8, 0]).a(G.b(9, 0.09, 0.5), n, [0, 3.3, 0]).a(G.b(0.5, 0.09, 9), n, [0, 3.3, 0]).a(G.c(0.05, 0.05, 2.2, 5), n, [0, -1, 0]).a(G.t(0.36, 0.1, 4.4, 14), '#c4cad8', [0, -2.3, 0]); for (const s of [-1, 1]) m.a(G.c(0.12, 0.12, 3.6, 8), n, [0, -0.7, s * 1], [0, 0, Math.PI / 2]); return m; },
  grenier() { const m = new Modele(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([4, 0, 0, -3, 0.7, 2.7, -2.6, 0.35, 0.25, 4, 0, 0, -2.6, 0.35, -0.25, -3, 0.7, -2.7, 4, 0, 0, -2.6, 0.35, 0.25, -2.6, -1.4, 0, 4, 0, 0, -2.6, -1.4, 0, -2.6, 0.35, -0.25, -3, 0.7, 2.7, 4, 0, 0, -2.6, 0.35, 0.25, -2.6, 0.35, -0.25, 4, 0, 0, -3, 0.7, -2.7], 3)); g.computeVertexNormals(); return m.a(g, '#f4f0ff', [0, 0, 0], [0, 0, 0], 1.1).a(G.b(3, 0.06, 0.12), '#ff6f91', [-0.6, 0.45, 1], [0, -0.35, 0.05]).a(G.b(3, 0.06, 0.12), '#54c8ff', [-0.6, 0.45, -1], [0, 0.35, 0.05]); },
};
export function sauveteur(v, d = null) {
  if (!v.secours) { const m = SAUVETEURS[v.th.id]().mesh(v.vc); m.material = v.vc.clone(); m.material.side = THREE.DoubleSide; const g = new THREE.Group(); g.add(m); g.visible = false; g.scale.setScalar(1.15); v.table.add(g); v.secours = { g, vol: null }; v.anim.push((dt, t) => volSecours(v, dt, t)); }
  const col = v.th.sauvetage.couleur; if (v.secours.vol && v.secours.vol.b) return;
  if (!d) { v.secours.vol = { t: 0, dur: 2.8, C: courbe([[-26, 62, 20], [2, 54, 13], [26, 50, 11], [50, 56, 14], [82, 70, 24]]), col }; return; }
  const b = d.ball, s = d.cote < 23 ? 1 : -1, bas = v.th.id === 'caraibes';
  v.secours.vol = { t: 0, dur: 3.4, b, d, col, C: courbe([[23.5 + s * 46, bas ? 4 : 44, bas ? 2 : 26], [23.5 + s * 20, bas ? -2 : 22, 13], [b.x, b.y + 0.6, 2.9], [(b.x + d.cote) / 2 + s * 3, 14, 13], [d.cote, 26.5, 5.4], [d.cote - s * 34, 52, 26]]) };
  v.projo.f || (v.cine = { kind: 'rescue', t: 0, w: 0, dur: 2.9 }); v.globalFlash(col, 0.3); v.shakeIt(0.4);
}
function volSecours(v, dt, t) {
  const S = v.secours, o = S.vol; if (!o) return; o.t += dt; const u = o.t / o.dur, g = S.g; if (u >= 1) { S.vol = null; g.visible = false; return; }
  const e = o.b ? (u < 0.4 ? 0.4 * Math.sin((u / 0.4) * Math.PI / 2) : u) : u, p = o.C.getPoint(e), q = o.C.getTangent(Math.min(0.99, e)); g.visible = true; g.position.copy(p); g.position.y += Math.sin(t * 9) * 0.15;
  const plan = v.th.id === 'fete' || v.th.id === 'zoo'; g.rotation.set(v.th.id === 'zoo' ? Math.sin(t * 5) * 0.25 : 0, v.th.id === 'espace' || v.th.id === 'mesa' ? t * (v.th.id === 'mesa' ? 0 : 5) + (v.th.id === 'mesa' ? Math.atan2(-q.z, q.x) : 0) : Math.atan2(-q.z, q.x), plan || v.th.id === 'espace' ? 0 : Math.asin(Math.max(-0.8, Math.min(0.8, q.y))) * 0.8);
  const c = S.c || (S.c = new THREE.Color()); c.set(o.col); for (let k = 0; k < 3; k++) v.emit(p, c, new THREE.Vector3(alea(4), alea(3), alea(4)), 0.7, 5, 1.9);
  if (!o.b) return; const b = o.b;
  if (e >= 0.4 && !o.pris && b.state === 'rescue') { o.pris = true; v.sparks(b.x, Math.max(1, b.y), 1, o.col, 40, 18, 12); v.ring(b.x, 2, o.col, 11, 0.6); v.cartoon.burst('HOP !', o.col, b.x < 23.5 ? 40 : 7, 24, 9, 3.6); }
  if (o.pris && !o.rendu) {
    if (b.state !== 'rescue') { o.rendu = true; b.vue = null; return; }
    (b.vue || (b.vue = new THREE.Vector3())).copy(p); b.vue.y -= 1.9;
    if (v.th.id === 'espace') for (let k = 0; k < 4; k++) v.emit(new THREE.Vector3(p.x + alea(1), p.y - 2.5 + alea(1.5), p.z + alea(1)), c, new THREE.Vector3(0, 6, 0), 0.3, 0, 2);
    if (e >= 0.8) { o.rendu = true; b.vue = null; b.x = o.d.cote; b.y = 26.5; b.h = 2.4; o.d.fin(); v.sparks(o.d.cote, 26, 2, o.col, 30, 14, 10); v.ring(o.d.cote, 25.5, o.col, 9, 0.6); }
  }
}

// ───────── voyage d'une bille tenue : elle suit une courbe et la caméra l'accompagne ─────────
export function voyage(v, o) { v.trajet = { t0: v.game.time, ...o }; if (o.cam) v.startCine('voyage', { trajet: v.trajet }); }
function majVoyage(v) {
  const o = v.trajet; if (!o) return; const t = v.game.time - o.t0, b = o.ball; if (t > o.dur || b.state !== 'held') { if (b.vue && b.state !== 'rescue') b.vue = null; v.trajet = null; if (o.fin) o.fin(); return; }
  const p = o.pos(t); if (p) (b.vue || (b.vue = new THREE.Vector3())).copy(p);
}
export function cineVoyage(v, c, dt) {
  const o = c.trajet, t = v.game.time - o.t0, fin = v.trajet !== o || t > o.dur - 0.25; if (!fin) c.pose = o.cam(t); c.w += ((fin ? 0 : 1) - c.w) * Math.min(1, dt * (fin ? 4 : 5)); if ((fin && c.w < 0.02) || !c.pose) { v.cine = null; return null; }
  return { ...c.pose, w: c.w, k: c.pose.k || 6 };
}

export function installer(v) { rails(v); mobiles(v); v.anim.push(() => majVoyage(v)); if (v.D.installer) v.D.installer(v); }

// effets communs ; rend vrai si l'effet est traité
export function effets(v, name, d) {
  const A = v.th.accent, cb = v.cartoon; if (v.D.fx && v.D.fx(v, name, d)) return true;
  switch (name) {
    case 'railEntre': { const K = v.voies.find((k) => k.r.id === d.id); if (K) K.eclat = 1; v.startCine('sky', { ball: d.ball }); v.wave(); v.reagir(null, 1); v.globalFlash(A, 0.25); return true; }
    case 'railSommet': { const K = v.voies.find((k) => k.r.id === d.id), m = d.ball && v.balls.get(d.ball.id); if (K) K.eclat = 1.4; if (m) { const x = m.position.x + 26, y = 50 - m.position.z; for (let i = 0; i < 3; i++) artifice(v, x + alea(5), y + alea(5), m.position.y + 3 + i * 2, K ? K.st.lampes[i % K.st.lampes.length] : A, 40, i); } v.shakeIt(0.5); return true; }
    case 'railFin': if (d.ball) { v.ring(d.ball.x, d.ball.y, A, 9, 0.6); v.sparks(d.ball.x, d.ball.y, 1, A, 34, 16, 11); cb.puff(d.ball.x, d.ball.y, 1, 6, '#fff0dc', 5); } return true;
    case 'mobile': return true;
    case 'sauvetage': sauveteur(v, d); return true;
    case 'sauvetageGagne': sauveteur(v); v.lampShow(v.th.sauvetage.couleur, 1.6); return true;
  }
  return false;
}
