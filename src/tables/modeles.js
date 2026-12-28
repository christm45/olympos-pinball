// Modèles 3D des tables à thème. Chaque objet est fusionné en un seul maillage à couleurs de sommets :
// un personnage ou un bolide coûte un appel de dessin.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const G = {
  s: (r, w = 22, h = 14) => new THREE.SphereGeometry(r, w, h), b: (x, y, z) => new THREE.BoxGeometry(x, y, z), c: (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n),
  n: (r, h, n = 16) => new THREE.ConeGeometry(r, h, n), k: (r, h) => new THREE.CapsuleGeometry(r, h, 6, 14), t: (R, r, a = Math.PI * 2, n = 24) => new THREE.TorusGeometry(R, r, 8, n, a),
  tube: (pts, r, n = 20) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 8),
};
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
export class Modele {
  constructor() { this.l = []; }
  // géométrie, couleur, position, rotation, échelle
  a(geo, coul, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo, k = Array.isArray(s) ? s : [s, s, s];
    g.applyMatrix4(_m.compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), new THREE.Vector3(...k)));
    g.deleteAttribute('uv'); const n = g.attributes.position.count, c = new THREE.Color(coul), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); this.l.push(g); return this;
  }
  geo() { return mergeGeometries(this.l); }
  mesh(mat) { const m = new THREE.Mesh(this.geo(), mat); m.castShadow = m.receiveShadow = true; return m; }
}
const yeux = (m, x, y, z, r, iris = '#2a1a20') => { for (const s of [-1, 1]) m.a(G.s(r), '#ffffff', [s * x, y, z]).a(G.s(r * 0.62), iris, [s * x * 0.96, y, z + r * 0.52]).a(G.s(r * 0.2), '#ffffff', [s * x * 0.96 + r * 0.2, y + r * 0.25, z + r * 1.06]); return m; };

// ── bolides de course (dessin original) : roulent vers +x, longueur ≈ 5. Attribut aVoit : [peinture, lumière] ──
class Carrosserie extends Modele {
  // p = 1 : prend la couleur de l'instance ; l > 0 : feu allumé
  v(geo, coul, pos, rot, ech, p = 0, l = 0) { this.a(geo, coul, pos, rot, ech); const g = this.l[this.l.length - 1], n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = p; a[i * 2 + 1] = l; } g.setAttribute('aVoit', new THREE.BufferAttribute(a, 2)); return this; }
}
// profil dessiné de côté, extrudé en largeur, arêtes adoucies
const profil = (pts, larg, bis = 0.14) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); s.splineThru(pts.slice(1).map((p) => new THREE.Vector2(...p))); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: larg, bevelEnabled: true, bevelSize: bis, bevelThickness: bis, bevelSegments: 3, curveSegments: 22 }).translate(0, 0, -larg / 2); };
export function bolide(heros = false) {
  const m = new Carrosserie(), O = [0, 0, 0], n = '#16151d', ch = '#c4cad8', b = '#ffffff';
  const caisse = [[-2.42, 0.34], [-2.52, 0.8], [-2.3, 1.12], [-1.5, 1.2], [-0.2, 1.1], [0.9, 1.02], [1.8, 0.82], [2.42, 0.52], [2.5, 0.36], [2.3, 0.28], [0, 0.26], [-2.2, 0.28]];
  m.v(profil(caisse, 1.5, 0.2), b, O, O, 1, 1);
  for (const z of heros ? [0] : [-0.26, 0.26]) m.v(profil(caisse.map(([x, y]) => [x * 1.003, y + 0.022]), heros ? 0.42 : 0.2, 0.2), heros ? '#ff5a3c' : '#fff6e0', [0, 0, z], O, [1, 1, heros ? 0.6 : 0.4]);
  // ailes galbées au-dessus des roues, prises d'air, bas de caisse, lame avant, extracteur
  for (const s of [-1, 1]) {
    m.v(G.s(1, 20, 12), b, [1.6, 0.66, s * 0.86], O, [0.86, 0.5, 0.3], 1).v(G.s(1, 20, 12), b, [-1.5, 0.76, s * 0.9], O, [0.98, 0.58, 0.34], 1).v(G.b(1.7, 0.16, 0.26), n, [0.05, 0.32, s * 0.98]);
    m.v(G.s(0.2, 12, 8), '#fff0b8', [2.22, 0.68, s * 0.66], [0, s * -0.3, 0.3], [1.3, 0.55, 1.5], 0, 2.4).v(G.b(0.08, 0.13, 0.62), '#ff1c10', [-2.66, 0.94, s * 0.52], O, 1, 0, 2.6).v(G.c(0.15, 0.18, 0.4, 12), ch, [-2.6, 0.46, s * 0.36], [0, 0, Math.PI / 2]).v(G.c(0.09, 0.09, 0.42, 10), '#ff9a30', [-2.62, 0.46, s * 0.36], [0, 0, Math.PI / 2], 1, 0, 2);
    m.v(G.b(0.12, 0.72, 0.09), n, [-2.12, 1.45, s * 0.6], [0, 0, 0.25]).v(G.b(0.74, 0.36, 0.06), b, [-2.26, 1.88, s * 1.14], O, 1, 1).v(G.s(0.16, 10, 8), b, [0.72, 1.3, s * 0.92], O, [0.8, 0.7, 1.2], 1);
    m.v(G.c(0.27, 0.27, 0.05, 20), '#fff6e0', [0.12, 0.74, s * 1.0], [Math.PI / 2, 0, 0]);
  }
  m.v(G.b(0.62, 0.07, 2.2), '#23212c', [2.4, 0.26, 0]).v(G.b(0.5, 0.26, 1.5), n, [-2.46, 0.36, 0], [0, 0, -0.3]).v(G.b(0.66, 0.08, 2.3), b, [-2.24, 1.84, 0], [0, 0, 0.14], 1, 1).v(G.b(0.3, 0.2, 0.9), n, [2.42, 0.46, 0]);
  if (heros) { // spider ouvert : saute-vent, Zaz au volant, oreilles et écharpe au vent
    const f = '#f2b46a'; m.v(profil([[0.2, 1.0], [0.34, 1.5], [0.5, 1.5], [0.9, 1.0]], 1.1, 0.06), '#9fe8ff', O).v(G.s(0.7, 16, 10), n, [-0.5, 1.1, 0], O, [1, 0.35, 0.85]).v(G.s(0.5, 16, 10), b, [-1.25, 1.28, 0], O, [1.4, 0.75, 1], 1);
    m.v(G.s(0.5), f, [-0.5, 1.72, 0]).v(G.s(0.53, 18, 9), '#8a4a2c', [-0.55, 1.8, 0], [0, 0, 0.25], [1, 0.9, 1]).v(G.s(0.2, 12, 8), '#fff0d6', [-0.1, 1.55, 0], O, [1.3, 0.75, 1.1]).v(G.s(0.07, 8, 6), '#2a1a20', [0.17, 1.6, 0]);
    for (const s of [-1, 1]) m.v(G.n(0.25, 0.95, 12), f, [-0.8, 2.3, s * 0.34], [s * 0.3, 0, 0.6], [0.5, 1, 1]).v(G.n(0.15, 0.7, 12), '#ff9f9a', [-0.72, 2.28, s * 0.34], [s * 0.3, 0, 0.6], [0.5, 1, 1]).v(G.s(0.14, 12, 8), '#ffffff', [-0.13, 1.79, s * 0.18]).v(G.s(0.08, 10, 8), '#5a2c14', [-0.02, 1.79, s * 0.17]).v(G.t(0.14, 0.045), '#ffd27a', [-0.2, 2.04, s * 0.18], [0, Math.PI / 2, 0]).v(G.s(0.12, 10, 8), '#7fe6ff', [-0.21, 2.04, s * 0.18]);
    m.v(G.tube([[-0.7, 1.4, 0], [-1.3, 1.75, 0.12], [-2, 1.62, -0.12], [-2.8, 1.85, 0.12], [-3.4, 1.7, 0]], 0.11), '#ff5a3c', O);
  } else { // coupé fermé : verrière sombre, toit peint, arceau
    m.v(profil([[-1.7, 1.08], [-1.15, 1.56], [-0.5, 1.72], [0.1, 1.62], [0.95, 1.04]], 0.92, 0.2), '#101a2c', O).v(profil([[-1.05, 1.62], [-0.5, 1.75], [0.02, 1.66], [-0.5, 1.68]], 0.72, 0.07), b, O, O, 1, 1);
    for (const x of [-1.02, 0.18]) for (const s of [-1, 1]) m.v(G.b(0.1, 0.62, 0.07), b, [x, 1.36, s * 0.62], [s * -0.12, 0, x < 0 ? -0.75 : 0.8], 1, 1);
  }
  return m.geo();
}
export function roueBolide() {
  const m = new Carrosserie(), O = [0, 0, 0]; m.v(G.t(0.4, 0.16, Math.PI * 2, 26), '#17161c', O, O, [1, 1, 1.25]).v(G.c(0.36, 0.36, 0.14, 20), '#2c2b36', O, [Math.PI / 2, 0, 0]).v(G.t(0.33, 0.05, Math.PI * 2, 22), '#ffc23a', O, O, [1, 1, 4]);
  for (let i = 0; i < 5; i++) m.v(G.b(0.09, 0.32, 0.36), '#dfe4ee', [Math.sin((i / 5) * Math.PI * 2) * 0.17, Math.cos((i / 5) * Math.PI * 2) * 0.17, 0], [0, 0, (-i / 5) * Math.PI * 2]); return m.v(G.c(0.09, 0.09, 0.42, 10), '#ffc23a', O, [Math.PI / 2, 0, 0]).geo();
}

// ── personnages : { corps, tete, hauteur de la tête } ; regardent vers +z ──
export const PERSOS = {
  zaz: () => { // la fennec, casque de cuir et grandes oreilles
    const f = '#f2b46a', cl = '#fff0d6', c = new Modele(), t = new Modele();
    c.a(G.k(0.95, 1.5), '#19a89f', [0, 2.6, 0], [0, 0, 0], [1, 1, 0.85]).a(G.b(1.95, 0.35, 1.7), '#3a2a30', [0, 1.75, 0]).a(G.s(0.55), cl, [0, 3.45, 0.42], [0, 0, 0], [1, 0.7, 0.8]);
    for (const s of [-1, 1]) c.a(G.k(0.36, 0.9), '#148a84', [s * 0.5, 1.05, 0]).a(G.s(0.5), '#7a3a24', [s * 0.55, 0.3, 0.22], [0, 0, 0], [0.9, 0.62, 1.4]);
    c.a(G.tube([[-0.85, 3.2, 0], [-1.6, 2.5, 0.3], [-1.05, 1.95, 0.7]], 0.27), '#19a89f').a(G.s(0.34), '#7a3a24', [-1, 1.95, 0.75]).a(G.tube([[0.85, 3.2, 0], [1.75, 3.6, 0.2], [2.1, 4.7, 0.3]], 0.27), '#19a89f').a(G.s(0.36), '#7a3a24', [2.12, 4.9, 0.3]);
    c.a(G.tube([[0, 1.6, -0.7], [-0.6, 1.2, -1.7], [-1.6, 1.8, -2], [-2, 2.9, -1.7]], 0.42), f).a(G.s(0.56), cl, [-2, 3.05, -1.7]).a(G.t(0.72, 0.24), '#ff5a3c', [0, 3.72, 0.05], [Math.PI / 2, 0, 0]);
    t.a(G.s(1.35), f, [0, 0.9, 0], [0, 0, 0], [1.08, 0.95, 1]).a(G.s(0.72), cl, [0, 0.55, 0.9], [0, 0, 0], [1.1, 0.7, 1]).a(G.s(0.2), '#2a1a20', [0, 0.78, 1.62]).a(G.s(1.4, 22, 9), '#8a4a2c', [0, 1.12, -0.12], [-0.2, 0, 0], [1.08, 0.86, 1.02]);
    for (const s of [-1, 1]) t.a(G.n(0.78, 2.9, 20), f, [s * 1.25, 2.75, -0.1], [0, 0, -s * 0.42], [1, 1, 0.42]).a(G.n(0.5, 2.2, 20), '#ff9f9a', [s * 1.22, 2.62, 0.14], [0, 0, -s * 0.42], [1, 1, 0.34]).a(G.t(0.42, 0.13), '#ffd27a', [s * 0.5, 1.98, 0.98], [-0.6, 0, 0]).a(G.s(0.36), '#7fe6ff', [s * 0.5, 1.98, 0.96], [-0.6, 0, 0], [1, 1, 0.35]);
    return { c, t: yeux(t, 0.52, 1.08, 1.0, 0.36, '#5a2c14'), y: 4.1 };
  },
  brick: () => { // le tatou mécano, carapace rayée et clé à molette
    const c = new Modele(), t = new Modele(), p = '#c98a78';
    c.a(G.s(1.7), '#e8b89c', [0, 2.2, 0.15], [0, 0, 0], [1, 1.05, 0.9]); for (let i = 0; i < 6; i++) c.a(G.t(1.62 - Math.abs(i - 2.5) * 0.12, 0.34, Math.PI * 1.15), i % 2 ? '#8a5560' : '#a8707a', [0, 0.95 + i * 0.52, -0.25], [Math.PI / 2, 0, Math.PI * 0.925]);
    c.a(G.b(1.7, 1.5, 0.3), '#3f64a8', [0, 2, 1.55], [-0.12, 0, 0]).a(G.b(0.8, 0.5, 0.12), '#ffb02e', [0, 2.2, 1.76]);
    for (const s of [-1, 1]) c.a(G.k(0.42, 0.5), p, [s * 0.75, 0.65, 0.2]).a(G.s(0.5), '#5a3438', [s * 0.8, 0.25, 0.45], [0, 0, 0], [1, 0.6, 1.4]).a(G.tube([[s * 1.4, 2.9, 0.3], [s * 2.2, 2.5, 0.8], [s * 2.1, 3.1, 1.5]], 0.32), p).a(G.s(0.4), '#e8b89c', [s * 2.1, 3.2, 1.55]);
    c.a(G.b(0.3, 3, 0.2), '#d4d9e4', [2.1, 4.2, 1.6], [0, 0, -0.15]).a(G.t(0.55, 0.2, Math.PI * 1.45), '#d4d9e4', [2.4, 6.1, 1.6], [0, 0, -0.9]);
    t.a(G.s(1.05), p, [0, 0.6, 0.35], [0, 0, 0], [0.95, 0.9, 1.05]).a(G.k(0.4, 0.8), '#e8b89c', [0, 0.35, 1.4], [Math.PI / 2, 0, 0]).a(G.s(0.22), '#2a1a20', [0, 0.45, 2.15]).a(G.s(1.12, 22, 8), '#d8372c', [0, 0.95, 0.15], [0, 0, 0], [1, 0.78, 1]).a(G.b(1.5, 0.14, 1), '#d8372c', [0, 1.05, 1.15], [0.12, 0, 0]);
    for (const s of [-1, 1]) t.a(G.s(0.42), p, [s * 0.95, 1.5, -0.2], [0, 0, -s * 0.4], [0.6, 1.4, 0.4]);
    return { c, t: yeux(t, 0.46, 0.75, 1.1, 0.3), y: 3.9 };
  },
  lezarde: () => { // la lézarde en combinaison violette, drapeau à damier
    const c = new Modele(), t = new Modele(), v = '#8fd04a', o = '#8a4fc0';
    c.a(G.k(0.75, 2), o, [0, 2.9, 0], [0, 0, 0], [1, 1, 0.85]).a(G.b(0.45, 2.2, 0.2), '#ffe066', [0, 3, 0.58]);
    for (const s of [-1, 1]) c.a(G.k(0.32, 1.1), o, [s * 0.45, 1.05, 0]).a(G.s(0.45), '#f4ead8', [s * 0.5, 0.28, 0.25], [0, 0, 0], [0.9, 0.6, 1.5]);
    c.a(G.tube([[0, 1.9, -0.5], [0.7, 0.9, -1.6], [2, 0.6, -1.4], [2.5, 1.4, -0.7]], 0.32), v).a(G.tube([[-0.7, 3.9, 0], [-1.6, 3.4, 0.4], [-1.1, 2.8, 0.8]], 0.24), o).a(G.s(0.3), v, [-1.05, 2.8, 0.85]).a(G.tube([[0.7, 3.9, 0], [1.6, 4.3, 0.2], [1.9, 5.2, 0.3]], 0.24), o).a(G.s(0.32), v, [1.9, 5.35, 0.3]).a(G.c(0.08, 0.08, 4.4, 8), '#e8e0d0', [1.95, 6.5, 0.3]);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) c.a(G.b(0.5, 0.42, 0.06), (i + j) % 2 ? '#ffffff' : '#17151c', [2.25 + i * 0.5, 7.1 + j * 0.42, 0.3 + Math.sin(i * 0.9) * 0.18]);
    t.a(G.s(1), v, [0, 0.7, 0.1], [0, 0, 0], [1, 0.85, 1.1]).a(G.s(0.75), '#c6ec86', [0, 0.45, 0.95], [0, 0, 0], [1.1, 0.55, 1.1]).a(G.tube([[-0.55, 0.42, 1.55], [0, 0.26, 1.78], [0.55, 0.42, 1.55]], 0.05), '#2f5a24');
    for (let i = 0; i < 5; i++) t.a(G.n(0.26, 0.85 - i * 0.08, 8), '#ff6f4a', [0, 1.5 - i * 0.2, 0.1 - i * 0.32], [-0.35 * i, 0, 0]);
    return { c, t: yeux(t, 0.62, 1.12, 0.62, 0.38, '#8a2a10'), y: 4.7 };
  },
  filou: () => { // la pieuvre en tricot
    const c = new Modele(), t = new Modele(), a = '#e8607e', b = '#ffd9c8';
    for (let i = 0; i < 8; i++) { const q = (i / 8) * Math.PI * 2 + 0.2, C = Math.cos(q), S = Math.sin(q), l = i % 2 ? 1 : 1.18; c.a(G.tube([[C * 0.8, 1.6, S * 0.8], [C * 1.7 * l, 0.7, S * 1.7 * l], [C * 2.5 * l, 0.35, S * 2.5 * l], [C * 2.9 * l, 1, S * 2.9 * l]], 0.42), i % 2 ? a : '#f28a6a'); for (let k = 0; k < 3; k++) c.a(G.t(0.44, 0.07), b, [C * (1.5 + k * 0.5) * l, 0.85 - k * 0.2, S * (1.5 + k * 0.5) * l], [0, -q + Math.PI / 2, 0]); }
    t.a(G.s(1.9, 28, 20), a, [0, 1.5, 0], [0, 0, 0], [1, 1.12, 1]); for (let k = 0; k < 6; k++) { const y = -1 + k * 0.62; t.a(G.t(Math.sqrt(Math.max(0.1, 3.6 - (y / 1.12) ** 2)), 0.1, Math.PI * 2, 32), k % 2 ? '#f28a6a' : b, [0, 1.5 + y, 0], [Math.PI / 2, 0, 0]); }
    t.a(G.s(1.35, 20, 9), '#4aa3b8', [0, 3.05, -0.1], [-0.2, 0, 0], [1, 0.72, 1]).a(G.t(1.25, 0.22), '#ffe9c0', [0, 2.95, -0.05], [Math.PI / 2 - 0.2, 0, 0]).a(G.s(0.45), '#ffe9c0', [0, 4.1, -0.3]).a(G.tube([[-0.6, 0.85, 1.72], [0, 0.55, 1.92], [0.6, 0.85, 1.72]], 0.08), '#5a1830');
    for (const s of [-1, 1]) t.a(G.c(0.5, 0.5, 0.14), '#2a2030', [s * 0.72, 1.7, 1.68], [Math.PI / 2, 0, s * 0.4]).a(G.c(0.36, 0.36, 0.16), '#fff6e0', [s * 0.72, 1.7, 1.72], [Math.PI / 2, 0, s * 0.4]).a(G.s(0.19), '#2a2030', [s * 0.68, 1.7, 1.86]).a(G.s(0.3), '#ff9fb0', [s * 1.2, 1.05, 1.4], [0, 0, 0], [1, 0.6, 0.4]);
    return { c, t, y: 1.5 };
  },
  tic: () => { // le robot-réveil à clef
    const c = new Modele(), t = new Modele(), v = '#4fc4b4', l = '#e8b04a';
    c.a(G.b(2.5, 1.7, 1.6), v, [0, 2.1, 0]).a(G.b(1.6, 0.9, 0.12), '#2a2c48', [0, 2.2, 0.84]).a(G.t(0.42, 0.13), l, [-0.35, 2.2, 0.92]).a(G.t(0.28, 0.1), '#ff7a5a', [0.42, 2.1, 0.92]);
    for (const s of [-1, 1]) c.a(G.c(0.3, 0.3, 1, 12), '#aab4c8', [s * 0.65, 0.85, 0]).a(G.b(0.9, 0.45, 1.4), '#d8566c', [s * 0.65, 0.24, 0.2]).a(G.tube([[s * 1.3, 2.7, 0], [s * 2, 2.4, 0.3], [s * 2.1, s > 0 ? 3.6 : 1.7, 0.6]], 0.22), '#aab4c8').a(G.t(0.36, 0.14, Math.PI * 1.4), l, [s * 2.1, s > 0 ? 3.95 : 1.35, 0.6], [0, 0, s > 0 ? -0.6 : 2.5]);
    c.a(G.c(0.16, 0.16, 1.2, 10), l, [0, 2.2, -1.2], [Math.PI / 2, 0, 0]).a(G.t(0.42, 0.13), l, [0.42, 2.2, -1.8]).a(G.t(0.42, 0.13), l, [-0.42, 2.2, -1.8]);
    t.a(G.c(1.75, 1.75, 1.1, 32), '#d8566c', [0, 1.6, 0], [Math.PI / 2, 0, 0]).a(G.c(1.5, 1.5, 0.1, 32), '#fff4d8', [0, 1.6, 0.55], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) { const q = (i / 12) * Math.PI * 2; t.a(G.b(0.1, 0.26, 0.06), '#3a2348', [Math.sin(q) * 1.28, 1.6 + Math.cos(q) * 1.28, 0.62], [0, 0, -q]); }
    for (const s of [-1, 1]) t.a(G.s(0.78, 20, 9), l, [s * 1.05, 3.05, 0], [0, 0, -s * 0.5], [1, 0.9, 1]); t.a(G.c(0.12, 0.12, 0.9, 8), '#aab4c8', [0, 3.6, 0]).a(G.s(0.24), l, [0, 4.1, 0]).a(G.tube([[-0.55, 0.95, 0.66], [0, 0.72, 0.68], [0.55, 0.95, 0.66]], 0.07), '#3a2348');
    return { c, t: yeux(t, 0.52, 1.8, 0.55, 0.32, '#2a5a8a'), y: 2.9 };
  },
  pompon: () => { // l'éléphant en patchwork
    const c = new Modele(), t = new Modele(), k = ['#8fa8d8', '#f2c46a', '#e88a9a', '#8fcf9a', '#c8a8e8'];
    c.a(G.s(1.85), k[0], [0, 2.2, 0], [0, 0, 0], [1, 1.08, 0.95]); [[0.9, 2.9, 1.25, 1], [-0.8, 1.7, 1.45, 2], [0.75, 1.4, 1.45, 3], [-1, 3.1, 1, 4]].forEach(([x, y, z, i]) => c.a(G.b(0.95, 0.95, 0.24), k[i], [x, y, z], [-y * 0.1 + 0.2, x * 0.55, 0.15 * i]));
    for (const s of [-1, 1]) c.a(G.k(0.6, 0.6), k[s > 0 ? 1 : 4], [s * 0.95, 0.75, 0.5]).a(G.c(0.62, 0.62, 0.2), '#fff0d8', [s * 0.95, 0.12, 0.5]).a(G.k(0.48, 1), k[s > 0 ? 3 : 2], [s * 1.9, 2.6, 0.5], [0, 0, s * 0.8]);
    t.a(G.s(1.4), k[0], [0, 1, 0.2]).a(G.tube([[0, 0.8, 1.4], [0, 0.1, 2.1], [0.2, -0.3, 2.7], [0.5, 0.4, 3.1]], 0.38), k[0]).a(G.b(0.8, 0.8, 0.2), k[2], [0.55, 1.95, 0.95], [-0.7, 0.3, 0.2]);
    for (const s of [-1, 1]) t.a(G.s(1.3), k[s > 0 ? 4 : 1], [s * 1.8, 1.2, -0.2], [0, -s * 0.35, 0], [1, 1.1, 0.24]).a(G.s(0.95), '#ffd9dc', [s * 1.82, 1.15, 0.04], [0, -s * 0.35, 0], [1, 1.1, 0.22]).a(G.s(0.27), '#241830', [s * 0.55, 1.25, 1.42]).a(G.s(0.09), '#ffffff', [s * 0.5, 1.35, 1.66]);
    return { c, t: t.a(G.s(0.6), '#ff6f91', [0, 2.75, 0]).a(G.s(0.42), '#ffe066', [0.4, 2.95, 0.2]), y: 3.8 };
  },
};

// ── décors ──
export function mesa3d(r, h, graine) {
  let s = graine; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), m = new Modele(), C = ['#c9643a', '#e08a4a', '#a84a3a', '#d8743f', '#8f3f3c']; let y = 0, i = 0;
  while (y < h) { const e = 0.7 + rnd() * 1.2, q = r * (1.12 - 0.3 * (y / h) + (rnd() - 0.5) * 0.12); m.a(G.c(q * 0.96, q, e, 11), C[i % 5], [0, y + e / 2, 0], [0, rnd(), 0]); y += e; i++; }
  return m.a(G.n(r * 1.7, h * 0.28, 12), '#b85a3a', [0, h * 0.13, 0]);
}
export function cactus3d(m, x, z, h) {
  const v = '#4f9a54'; m.a(G.k(h * 0.12, h * 0.8), v, [x, h * 0.5, z]);
  for (const s of [-1, 1]) m.a(G.tube([[x, h * (0.42 + s * 0.06), z], [x + s * h * 0.26, h * (0.42 + s * 0.06), z], [x + s * h * 0.3, h * 0.55, z], [x + s * h * 0.3, h * 0.78, z]], h * 0.075, 12), v).a(G.s(h * 0.075, 10, 8), '#ff8ab0', [x + s * h * 0.3, h * 0.8, z]);
  return m.a(G.s(h * 0.1, 10, 8), '#ff8ab0', [x, h * 1.02, z]);
}
export function locomotive() {
  const m = new Modele(), r = '#d8374c', l = '#f2c14a', b = '#8a5a34';
  m.a(G.b(3.4, 0.4, 1.5), b, [0, 0.75, 0]).a(G.c(0.66, 0.66, 2, 20), r, [0.5, 1.55, 0], [0, 0, Math.PI / 2]).a(G.b(1.2, 1.9, 1.5), '#3f7fc0', [-1, 1.8, 0]).a(G.b(1.5, 0.2, 1.8), l, [-1, 2.85, 0]).a(G.c(0.34, 0.22, 0.9), l, [1.05, 2.5, 0]).a(G.s(0.26), l, [0.2, 2.25, 0]).a(G.s(0.26), '#fff3b0', [1.55, 1.6, 0]);
  for (const z of [-0.8, 0.8]) for (const [x, q] of [[1, 0.42], [0.1, 0.42], [-1, 0.56]]) m.a(G.c(q, q, 0.22, 18), l, [x, q, z], [Math.PI / 2, 0, 0]).a(G.c(q * 0.4, q * 0.4, 0.28, 10), r, [x, q, z], [Math.PI / 2, 0, 0]); return m;
}
export function wagon() { const m = new Modele(); m.a(G.b(2.5, 0.35, 1.5), '#8a5a34', [0, 0.75, 0]).a(G.b(2.4, 0.9, 1.4), '#ffffff', [0, 1.35, 0]); for (const z of [-0.8, 0.8]) for (const x of [-0.8, 0.8]) m.a(G.c(0.42, 0.42, 0.22, 18), '#f2c14a', [x, 0.42, z], [Math.PI / 2, 0, 0]); for (const [x, k] of [[-0.7, '#ff6f91'], [0.05, '#ffe066'], [0.75, '#54c8ff']]) m.a(G.s(0.48), k, [x, 1.95, 0]); return m; }
export function cheval() { const m = new Modele(), b = '#d89a5c', r = '#c8405a'; for (const z of [-0.8, 0.8]) m.a(G.t(4, 0.2, Math.PI * 0.55), r, [0, 4.1, z], [0, 0, Math.PI * 1.225]); m.a(G.k(1, 2), b, [0, 3.2, 0], [0, 0, Math.PI / 2]).a(G.k(0.6, 1.5), b, [1.7, 4.6, 0], [0, 0, -0.5]).a(G.k(0.5, 0.9), b, [2.7, 5.3, 0], [0, 0, -1.9]).a(G.b(1.2, 0.4, 1.9), r, [-0.1, 4.2, 0]); for (const z of [-0.6, 0.6]) for (const s of [-1, 1]) m.a(G.k(0.26, 1.8), b, [s * 1.3, 1.6, z], [0, 0, s * 0.25]); for (let i = 0; i < 5; i++) m.a(G.s(0.42), '#fff0d0', [1 + i * 0.32, 4.3 + i * 0.38, 0]); return m.a(G.tube([[-1.8, 3.6, 0], [-2.7, 3.4, 0], [-3, 2.2, 0]], 0.32), '#fff0d0').a(G.s(0.14), '#2a1a20', [2.75, 5.5, 0.48]); }
export function pileLivres(n, graine) { let s = graine; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), m = new Modele(), C = ['#d8566c', '#4aa3b8', '#e8b04a', '#7f62b4', '#6fae62']; let y = 0; for (let i = 0; i < n; i++) { const e = 0.7 + rnd() * 0.6, l = 5 + rnd() * 1.6, r = [0, (rnd() - 0.5) * 0.5, 0]; m.a(G.b(l, e, 3.8), C[i % 5], [0, y + e / 2, 0], r).a(G.b(l * 0.96, e * 0.72, 3.9), '#fff4dc', [0.12, y + e / 2, 0.06], r); y += e; } return m; }
export function horloge() { const m = new Modele(), b = '#7a4a2c', d = '#5a3420', l = '#e8b04a'; m.a(G.b(7.4, 1.6, 4), d, [0, 0.8, 0]).a(G.b(5.4, 9.5, 3), b, [0, 6.2, 0]).a(G.b(3.6, 7.4, 0.2), '#20162c', [0, 6, 1.5]).a(G.b(7.8, 8, 3.6), b, [0, 14.4, 0]).a(G.b(8.4, 0.7, 4), l, [0, 10.6, 0]).a(G.b(8.6, 0.8, 4.2), d, [0, 18.6, 0]).a(G.n(5.6, 3.2, 4), b, [0, 20.4, 0], [0, Math.PI / 4, 0], [1, 1, 0.55]).a(G.s(0.7), l, [0, 22.2, 0]); for (const s of [-1, 1]) m.a(G.c(0.35, 0.35, 8, 10), l, [s * 3.7, 14.4, 1.9]); return m; }
