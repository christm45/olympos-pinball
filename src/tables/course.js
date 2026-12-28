// Turbo Mesa : la course à travers la ville. Le circuit fait le tour du meuble (rebords, pont suspendu au fond),
// bordé d'immeubles éclairés. Huit rivaux et le bolide de Zaz y tournent pendant toute la partie ; sur les grands
// tirs, des bolides quittent la ville et traversent le plateau. Tout est instancié ou fusionné : une douzaine
// d'appels de dessin pour l'ensemble, quel que soit le nombre de voitures.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { v3, tex } from '../render.js';
import { W } from '../table.js';
import { SpriteBatch } from '../fxbatch.js';
import { G, Modele, bolide, roueBolide } from './modeles.js';
import * as P from './peintures.js';

const TAU = Math.PI * 2, H = 5.5, UP = new THREE.Vector3(0, 1, 0), lisse = (a, b, k) => a + (b - a) * Math.min(1, k), borne = (x, a, b) => Math.max(a, Math.min(b, x)), pas = (x) => { x = borne(x, 0, 1); return x * x * (3 - 2 * x); };
const PEINTURES = ['#e8322c', '#ffb21c', '#8a3fe0', '#2f7dff', '#7ed321', '#ff5fb0', '#f2f2f6', '#ff6a1c'];
const RIVAUX = 8, INVITES = 4, GRANDS = 7, G0 = RIVAUX + 1 + INVITES, NV = G0 + GRANDS, SEG = 12, CHASSE = 15, LARGE = 4.2, SOL = -14;

// trajet échantillonné à pas constant : position, direction, verticale de la chaussée (loopings, virages relevés), courbure
class Trajet {
  constructor(pts, ferme = false, releve = 0) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => v3(p[0], p[1], p[2])), ferme, 'centripetal'), cu = new THREE.CatmullRomCurve3(pts.map((p) => (p[3] ? new THREE.Vector3(...p[3]) : UP.clone())), ferme, 'catmullrom', 0.5); c.arcLengthDivisions = 2400; this.len = c.getLength(); this.ferme = ferme;
    const n = (this.n = Math.round(this.len / 0.8)); this.p = c.getSpacedPoints(n); this.d = this.p.map((_, i) => { const a = this.p[this.i(i - 1)], b = this.p[this.i(i + 1)]; return b.clone().sub(a).normalize(); });
    this.k = this.d.map((d, i) => { const e = this.d[this.i(i + 3)], b = this.d[this.i(i - 3)]; return (b.x * e.z - b.z * e.x) / 4.8; });
    const m = c.getLengths(2400), L = pts.length - (ferme ? 0 : 1); this.repere = pts.map((_, i) => m[Math.round((i / L) * 2400)]); // abscisse de chaque point de contrôle
    this.u = this.p.map((_, i) => { const u = cu.getPoint(c.getUtoTmapping(i / n)), d = this.d[i], z = new THREE.Vector3().crossVectors(d, u).normalize(); u.crossVectors(z, d).normalize(); if (releve) u.addScaledVector(z, borne(this.k[i] * releve, -0.55, 0.55)).normalize(); return u; });
  }
  i(i) { const n = this.n; return this.ferme ? ((i % n) + n) % n : borne(i, 0, n); }
  // écrit la position, la direction (et la verticale) à l'abscisse s ; rend la courbure
  a(s, p, d, h) { const u = (s / this.len) * this.n, f = Math.floor(u), i = this.i(f), j = this.i(f + 1), k = u - f; p.copy(this.p[i]); if (i !== j) p.lerp(this.p[j], k); d.copy(this.d[i]); if (i !== j) d.lerp(this.d[j], k).normalize(); if (h) { h.copy(this.u[i]); if (i !== j) h.lerp(this.u[j], k).normalize(); } return this.k[i]; }
}
function tourDeVille() {
  const g = -3.4, d = W + 3.4, b = -10.6, h = 114, r = 8.5, p = [], pont = (x) => H + 4.2 * pas((x - 2) / 16) * pas((50 - x) / 16);
  const coin = (cx, cy, a0) => { for (let i = 0; i <= 6; i++) { const a = a0 - (i / 6) * (Math.PI / 2); p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, H]); } };
  for (let y = 0; y < 104; y += 12) p.push([g, y, H]); coin(g + r, h - r, Math.PI); for (let x = 10; x <= 42; x += 4) p.push([x, h, pont(x)]); coin(d - r, h - r, Math.PI / 2);
  for (let y = 100; y > 0; y -= 12) p.push([d, y, H]); coin(d - r, b + r, 0); for (let x = 42; x >= 10; x -= 8) p.push([x, b, H]); coin(g + r, b + r, -Math.PI / 2); return p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 0.5);
}
// passage sur le circuit peint du plateau ; petit saut par-dessus le garage
const bz = (a, b, c, d, n) => Array.from({ length: n }, (_, i) => { const t = (i + 1) / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
function passage() {
  const l = [[19, 25], ...bz([19, 25], [14, 34], [6, 40], [2.75, 48], 5), [2.75, 58], [2.75, 69], [2.75, 80], ...bz([2.75, 80], [4, 112], [43, 108], [44.2, 74], 10), [44.2, 64], [44.2, 54], [44.2, 46], ...bz([44.2, 46], [43, 34], [33, 31], [28, 25], 5)];
  return l.map(([x, y], i) => [x, y, 0.14 + (x < 12 && y > 28 && y < 56 ? 3.6 * Math.sin(((y - 28) / 28) * Math.PI) : 0) + (i > l.length - 2 ? 0.4 : 0)]);
}
// grand saut : la rampe, le vol au-dessus du plateau, la réception sur le boulevard (sens 1 : à droite, -1 : à gauche)
const envol = (sens) => (sens > 0 ? [[23.5, 44, 0.3], [23.5, 52, 1], [23.7, 60, 3.8], [26, 69, 9], [33, 75, 15], [43, 72, 16.5], [51, 62, 12], [55.4, 50, 6.2], [55.4, 40, H], [55.4, 26, H], [55.4, 8, H]] : [[34.5, 46, 0.3], [34.5, 54, 1], [34, 62, 3.8], [30, 71, 9], [20, 77, 15], [9, 75, 16.5], [0.5, 66, 12], [-3.4, 60, 6.6], [-3.4, 72, H], [-3.4, 88, H], [-3.4, 100, H]]);

// ── le grand circuit, hors table : ligne droite, looping, saut du canyon derrière le fronton, hélice, tunnel de néon ──
function grandTour() {
  const p = [], M = {}, q = (x, y, h, u) => p.push([x, y, h, u]), m = (n) => (M[n] = p.length);
  for (const y of [-34, -22]) q(-40, y, -7); m('depart'); for (const y of [-8, 6, 20, 34]) q(-40, y, -7); m('boucle');
  for (let i = 0; i <= 18; i++) { const a = (i / 18) * TAU, r = 13; q(-40 - 11 * pas(i / 18), 50 + Math.sin(a) * r, -7 + r * (1 - Math.cos(a)), [0, Math.cos(a), Math.sin(a)]); } m('boucleFin');
  q(-51, 66, -6.4); q(-51, 82, -3); q(-50, 104, 3); q(-46, 126, 10); q(-36, 146, 17); q(-20, 159, 23); m('tremplin'); q(-6, 164, 27.5); m('saut'); q(4, 165.5, 31.5); q(16, 166, 36.5); q(28, 166, 38.5); q(40, 166, 36.5); q(52, 165, 31); m('arrivee'); q(62, 163, 25.5); q(76, 155, 20.5); q(87, 143, 17.5);
  m('helice'); for (let i = 0; i <= 18; i++) { const a = Math.PI / 2 - (i / 18) * TAU * 2.25; q(101 + Math.cos(a) * 15, 118 + Math.sin(a) * 15, 16 - (i / 18) * 21); }
  q(110, 103, -5.8); q(97, 86, -6.6); m('tunnel'); for (const y of [68, 52, 36, 20, 4, -12]) q(88, y, -7); m('tunnelFin'); q(85, -30, -7); q(74, -44, -7); q(54, -52, -7); q(24, -54, -7); q(-6, -53, -7); q(-26, -48, -7); return { p, M };
}
const GT = grandTour();

export class Course {
  constructor(vue) {
    this.v = vue; this.table = vue.table; this.tour = new Trajet(tourDeVille(), true); this.piste = new Trajet(passage()); this.sauts = { 1: new Trajet(envol(1)), [-1]: new Trajet(envol(-1)) }; this.grand = new Trajet(GT.p, true, 4.5); this.M = Object.fromEntries(Object.entries(GT.M).map(([k, i]) => [k, this.grand.repere[i]]));
    this.s = 40; this.vit = 30; this.rang = 0; this.fete = 0; this.nitro = 0; this.gs = this.M.depart; this.gv = 46; this.film = null; this.feux = 0;
    this.route(); this.ville(); this.paysage(); this.voitures(); this.effets();
  }
  maille(geo, mat, ombre = false) { const m = new THREE.Mesh(geo, mat); m.castShadow = ombre; m.receiveShadow = ombre; m.frustumCulled = false; this.table.add(m); return m; }
  // bande qui suit le circuit, entre deux écarts latéraux
  bande(a, b, ha, hb, rep = 16, T = this.tour, s0 = 0, s1 = T.len) {
    const p = [], uv = [], idx = [], z = new THREE.Vector3(), i0 = Math.round((s0 / T.len) * T.n), n = Math.round(((s1 - s0) / T.len) * T.n); for (let i = 0; i <= n; i++) { const j = T.i(i0 + i), q = T.p[j], w = T.u[j], s = ((i0 + i) / T.n) * T.len; z.crossVectors(T.d[j], w); for (const [e, h, u] of [[a, ha, 0], [b, hb, 1]]) { p.push(q.x + z.x * e + w.x * h, q.y + z.y * e + w.y * h, q.z + z.z * e + w.z * h); uv.push(u, s / rep); } if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  route() {
    const t = tex(P.chaussee()); t.wrapS = t.wrapT = THREE.RepeatWrapping; const tours = Math.round(this.tour.len / 16), rep = this.tour.len / tours;
    const Gd = this.grand, g0 = this.M.arrivee, g1 = Gd.len + this.M.saut, gr = (a, b, ha, hb, r = 24) => this.bande(a, b, ha, hb, r, Gd, g0, g1), B = LARGE;
    this.maille(mergeGeometries([this.bande(-2.8, 2.8, 0, 0, rep), gr(-B, B, 0, 0)]), new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.1, side: THREE.DoubleSide }), true).castShadow = false;
    this.maille(mergeGeometries([this.bande(-2.8, -2.8, -1, 0.3), this.bande(2.8, 2.8, -1, 0.3), this.bande(-2.8, 2.8, -1, -1), gr(-B, -B, -0.9, 0.5), gr(B, B, -0.9, 0.5), gr(-B, B, -0.9, -0.9)]), new THREE.MeshStandardMaterial({ color: '#4a3f5c', roughness: 0.7, side: THREE.DoubleSide }), true);
    // liserés de néon : des impulsions filent dans le sens de la course, sans aucun calcul du processeur
    this.neon = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, n: { value: Math.round(this.tour.len / 26) }, k: { value: 0 }, a: { value: new THREE.Color('#19d3ff') }, b: { value: new THREE.Color('#ff3d8b') } }, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float t, n, k; uniform vec3 a, b; varying vec2 u; void main(){ float q = fract(u.y * n - t), p = pow(q, 5.0); vec3 c = mix(a, b, 0.5 + 0.5 * sin(u.y * 18.85)); gl_FragColor = vec4(c * (0.35 + p * 2.6 + k * 1.6) + vec3(p * p * 0.8), 1.0); }' });
    this.maille(mergeGeometries([this.bande(-2.95, -2.65, 0.32, 0.32, this.tour.len), this.bande(2.65, 2.95, 0.32, 0.32, this.tour.len), gr(-B - 0.2, -B + 0.25, 0.52, 0.52, this.tour.len), gr(B - 0.25, B + 0.2, 0.52, 0.52, this.tour.len), ...this.arches()]), this.neon);
  }
  // arches de néon : tunnel de la ligne droite et couronne de l'hélice ; les impulsions sautent d'arche en arche
  arches() {
    const l = [], T = this.grand, p = new THREE.Vector3(), d = new THREE.Vector3(), u = new THREE.Vector3(), z = new THREE.Vector3(), m = new THREE.Matrix4(), pose = (s, k) => { T.a(s, p, d, u); z.crossVectors(d, u); m.makeBasis(z, u, d.clone().negate()).setPosition(p); const g = new THREE.TorusGeometry(LARGE + 0.9, 0.2, 6, 26, Math.PI), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0, k); l.push(g.applyMatrix4(m)); };
    for (let i = 0; i < 12; i++) pose(this.M.tunnel + 6 + (i / 12) * (this.M.tunnelFin - this.M.tunnel), i * 0.011); for (let i = 0; i < 4; i++) pose(this.M.tremplin - 26 + i * 9, i * 0.011); return l;
  }
  // canyon autour du flipper : la table est posée sur une mesa géante, ciel du couchant à l'horizon
  paysage() {
    const g = new Modele(), r = ((s) => () => ((s = (s * 16807) % 2147483647) / 2147483647))(77), C = ['#7a3a3a', '#a35638', '#8c4434', '#b8683c', '#6a3040', '#94503a']; let h = SOL - 0.4;
    for (let i = 0; h < -1.7; i++) { const e = Math.min(1.6 + r() * 2.2, -1.6 - h), f = 2.4 * (1 - (h - SOL) / 18) + r() * 1.3; g.a(G.b(95 + f * 2, e, 147 + f * 2), C[i % 6], [0, h + e / 2, -10.5]); h += e; }
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) g.a(G.b(17.6 + (i ? 0 : 1.2), 2.6, 146 + (i ? 0 : 1.6)), C[i + 1], [s * 41, -0.4 + i * 2.5, -10.5]);
    for (const [x, y, q, H0] of [[-124, 6, 11, 24], [-128, 84, 14, 34], [-92, 160, 9, 28], [168, 44, 12, 30], [190, 116, 15, 38], [150, 214, 11, 26], [28, 236, 18, 30], [-30, 226, 12, 44], [92, 232, 13, 40], [-96, -40, 12, 20], [138, -30, 12, 22], [30, -112, 14, 14], [-52, -104, 10, 20], [108, -98, 11, 18]]) { let y0 = SOL, i = 0; while (y0 < SOL + H0) { const e = 2 + r() * 3, k = q * (1.15 - 0.35 * ((y0 - SOL) / H0) + r() * 0.12); g.a(G.c(k * 0.95, k, e, 13), C[(i++ + (q | 0)) % 6], [x - 26, y0 + e / 2, 49 - y], [0, r(), 0]); y0 += e; } }
    // piles du grand circuit, moyeu de l'hélice
    const T = this.grand, M = this.M; for (let s = 0; s < T.len; s += 19) { if ((s > M.boucle - 6 && s < M.boucleFin + 6) || (s > M.saut - 4 && s < M.arrivee + 4) || (s > M.helice + 8 && s < M.tunnel - 40)) continue; const p = T.p[T.i(Math.round((s / T.len) * T.n))], e = p.y - 0.9 - SOL; g.a(G.b(1.5, e, 1.5), '#5c4a70', [p.x, SOL + e / 2, p.z]).a(G.b(6, 0.6, 2), '#6d5a84', [p.x, p.y - 1.2, p.z]); }
    g.a(G.c(2.2, 3.2, 36, 14), '#5c4a70', [101 - 26, SOL + 18, 49 - 118]); for (let i = 0; i < 9; i++) { const a = Math.PI / 2 - (i / 9) * TAU * 2.25 - 0.3, y = 16 - ((i + 0.17) / 9) * 21 - 1.5; g.a(G.b(12.5, 0.7, 1.2), '#6d5a84', [101 - 26 + Math.cos(a) * 8, y, 49 - 118 - Math.sin(a) * 8], [0, a, 0]); }
    this.maille(g.geo(), this.v.vc, true).castShadow = false;
    const t = tex(P.canyon()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); const sol = this.maille(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 1, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.12 }), true); sol.position.copy(v3(26, 50, SOL)); sol.castShadow = false;
    const ciel = this.maille(new THREE.SphereGeometry(420, 40, 24), new THREE.MeshBasicMaterial({ map: tex(P.ciel()), side: THREE.BackSide, fog: false, depthWrite: false })); ciel.position.y = SOL - 6; ciel.renderOrder = -5;
    // portique de départ et ses feux
    const p = new THREE.Vector3(), d = new THREE.Vector3(), por = new Modele(), b = tex(P.banderole('TURBO CUP', '#ffc02e')); T.a(M.depart + 12, p, d); for (const s of [-1, 1]) por.a(G.b(0.8, 10, 0.8), '#f1e6d2', [p.x + s * 5.4, p.y + 4.6, p.z]); por.a(G.b(8, 1.4, 0.7), '#1c1824', [p.x, p.y + 7.2, p.z + 0.2]); this.maille(por.geo(), this.v.vc); const ba = this.maille(new THREE.BoxGeometry(12, 1.9, 0.4), new THREE.MeshBasicMaterial({ map: b })); ba.position.set(p.x, p.y + 9.2, p.z); this.portique = p.clone();
  }
  // ── la ville ──
  ville() {
    let g = 4242; const r = () => ((g = (g * 16807) % 2147483647) / 2147483647), geos = [], det = new Modele(), pan = [], teintes = ['#5b4a86', '#7a4a7c', '#3f5488', '#8a5670', '#4a6a8c', '#66407a'];
    const bloc = (x, y, h0, l, p, h, col) => { // un corps d'immeuble : une fenêtre par unité de façade, toit sans fenêtre
      const b = new THREE.BoxGeometry(l, h, p), uv = b.attributes.uv, n = b.attributes.normal, u0 = Math.floor(r() * 8) / 8, v0 = Math.floor(r() * 8) / 8, c = new THREE.Color(col), k = new Float32Array(uv.count * 3);
      for (let i = 0; i < uv.count; i++) { const toit = Math.abs(n.getY(i)) > 0.5, cote = Math.abs(n.getX(i)) > 0.5 ? p : l; if (toit) uv.setXY(i, 0.002, 0.002); else uv.setXY(i, u0 + (uv.getX(i) * Math.max(1, Math.round(cote))) / 8, v0 + (uv.getY(i) * Math.max(1, Math.round(h / 1.25))) / 8); const f = toit ? 0.95 : 1; k[i * 3] = c.r * f; k[i * 3 + 1] = c.g * f; k[i * 3 + 2] = c.b * f; }
      b.setAttribute('color', new THREE.BufferAttribute(k, 3)); b.translate(x - W / 2, h0 + h / 2, v3(0, y).z); geos.push(b);
    };
    const M = (x, y, h) => { const q = v3(x, y, h); return [q.x, q.y, q.z]; };
    const immeuble = (x, y, h0, l, p, h) => {
      const col = teintes[Math.floor(r() * 6)], e = h > 7 ? 1 + Math.floor(r() * 2) : 0; bloc(x, y, h0, l, p, h, col); let H0 = h0 + h, a = l, b = p; for (let i = 0; i < e; i++) { a *= 0.68; b *= 0.68; const k = h * 0.28; bloc(x, y, H0, a, b, k, col); H0 += k; }
      det.a(G.b(l + 0.24, 0.24, p + 0.24), '#75608c', M(x, y, h0 + h)); const s = r();
      if (s < 0.3) det.a(G.c(0.75, 0.75, 1.2, 12), '#b0563c', M(x, y, H0 + 1.3)).a(G.n(0.9, 0.7, 12), '#7a3430', M(x, y, H0 + 2.2)).a(G.c(0.5, 0.6, 0.8, 4), '#4a3444', M(x, y, H0 + 0.35)); else if (s < 0.6) det.a(G.c(0.05, 0.12, 3.4, 6), '#d8d0e0', M(x, y, H0 + 1.7)).a(G.s(0.2, 8, 6), '#ff4040', M(x, y, H0 + 3.4)); else det.a(G.b(1.2, 0.6, 0.9), '#8a7f96', M(x + a * 0.15, y, H0 + 0.3));
      return H0;
    };
    const enseigne = (i, x, y, h, l) => { const o = new THREE.PlaneGeometry(l, l / 2), uv = o.attributes.uv; for (let q = 0; q < 4; q++) uv.setXY(q, (uv.getX(q) + (i % 2)) / 2, (uv.getY(q) + 3 - Math.floor(i / 2)) / 4); o.rotateX(-0.75); const p = v3(x, y, h); o.translate(p.x, p.y + l * 0.2, p.z); pan.push(o); for (const s of [-1, 1]) det.a(G.c(0.08, 0.08, l * 0.22, 6), '#d8d0e0', [p.x + s * l * 0.35, p.y + l * 0.02, p.z - 0.1]); };
    let ens = 0; const tribunes = { [-1]: [74, 41], 1: [60] };
    for (const c of [-1, 1]) {
      const X = (d) => (c < 0 ? -d : W + d); det.a(G.b(17, 1.6, 145), '#3a3048', M(X(14.7), 59.5, 4.2)).a(G.b(1.1, 0.24, 143), '#8474a0', M(X(6.95), 59.5, 5.05));
      for (let y = -8, i = 0; y < 128; y += 5.4 + r() * 1.2, i++) {
        const libre = !tribunes[c].some((q) => y > q - 9.5 && y < q + 5.6), haut = 2.4 + borne((y + 8) / 130, 0, 1) * 6;
        if (libre) { const h = immeuble(X(10), y, 5, 3.6 + r(), 3.6 + r() * 0.8, haut * (0.7 + r() * 0.6)); if (i % 4 === 1 && ens < 8) enseigne(ens++, X(10), y - 1.6, h, 5.2); }
        immeuble(X(17.4 + r()), y + 1, 5, 4.6 + r() * 1.6, 4 + r(), haut * (1.3 + r() * 1.1));
      }
      for (const y of tribunes[c]) { for (let k = 0; k < 3; k++) det.a(G.b(1.5, 0.5 + k * 0.5, 7), k % 2 ? '#e8e0f0' : '#d8372c', M(X(11.9 + k * 1.5), y, 5.2 + k * 0.25)); det.a(G.b(4.4, 0.3, 4.6), '#ffb02e', M(X(9.3), y, 5.12)); }
    }
    // au fond : gratte-ciel entre les mesas, piles du pont
    for (const [x, y, l, h] of [[6, 121.5, 5, 13], [12.4, 125, 5.4, 20], [19.4, 122, 4.8, 12], [26, 125.5, 6, 23], [32.6, 122, 4.8, 13], [39.4, 125, 5.4, 19], [46, 121.5, 5, 14]]) immeuble(x, y, 0, l, 4.4, h);
    for (const x of [6, 16, 26, 36, 46]) det.a(G.b(1.2, 9, 1.8), '#6a5a78', M(x, 114, 3.9 - (x === 6 || x === 46 ? 3.4 : 0)));
    for (const [i, x, h] of [[6, 26, 30], [7, 12.4, 26], [3, 39.4, 25]]) enseigne(i, x, 122.4, h, 7);
    // lampadaires et taches de lumière sur la chaussée
    const lum = [], T = this.tour; for (let s = 6; s < T.len; s += 17) { const i = T.i(Math.round((s / T.len) * T.n)), p = T.p[i], d = T.d[i], x = d.z, z = -d.x; if (p.z > v3(0, -6).z) continue; det.a(G.c(0.07, 0.1, 4.4, 6), '#b8b0c8', [p.x + x * 3.1, p.y + 2.2, p.z + z * 3.1]).a(G.s(0.1, 6, 4), '#b8b0c8', [p.x + x * 2.7, p.y + 4.35, p.z + z * 2.7], [0, Math.atan2(-z, x), 0], [6, 0.7, 1]); lum.push(new THREE.SphereGeometry(0.24, 8, 6).translate(p.x + x * 2.1, p.y + 4.25, p.z + z * 2.1)); this.lampes = (this.lampes || []); this.lampes.push(new THREE.PlaneGeometry(7, 7).rotateX(-Math.PI / 2).translate(p.x + x * 1.2, p.y + 0.05, p.z + z * 1.2)); }
    this.maille(mergeGeometries(lum), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(1.8) }));
    this.maille(mergeGeometries(this.lampes), new THREE.MeshBasicMaterial({ map: this.v.glowTex, color: '#ffb868', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false })); this.lampes = null;
    const [f, e] = P.facades(), tf = tex(f), te = tex(e); for (const t of [tf, te]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    this.vitres = new THREE.MeshStandardMaterial({ map: tf, vertexColors: true, emissive: '#ffffff', emissiveMap: te, emissiveIntensity: 0.9, roughness: 0.7 }); this.maille(mergeGeometries(geos), this.vitres, true);
    this.maille(det.geo(), this.v.vc, true); const ta = tex(P.enseignes()); this.pubs = new THREE.MeshBasicMaterial({ map: ta, side: THREE.DoubleSide }); this.maille(mergeGeometries(pan), this.pubs);
  }
  // ── les bolides ──
  voitures() {
    // la peinture prend la couleur de l'instance ; vitres, pneus et chromes gardent la leur ; les feux brillent
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.28, envMapIntensity: 2.2 });
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aVoit; varying float vFeu;').replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb = mix(color.rgb, vColor.rgb, aVoit.x);\n#endif\nvFeu = aVoit.y;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFeu;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vFeu;');
    };
    mat.customProgramCacheKey = () => 'bolide';
    const inst = (geo, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.table.add(m); return m; };
    this.corps = inst(bolide(false), RIVAUX + INVITES - 1 + GRANDS - 1); this.zaz = inst(bolide(true), 3); this.roues = inst(roueBolide(), NV * 4);
    this.V = []; for (let i = 0; i < NV; i++) this.V.push({ i, T: this.tour, s: 0, v: 0, lat: 0, but: 0, e: 1.12, nitro: 0, tonneau: false, libre: i > RIVAUX && i < G0, h: 0, haut: new THREE.Vector3(0, 1, 0), pos: new THREE.Vector3(), dir: new THREE.Vector3(1, 0, 0), k: 0, der: 0, roule: 0, fin: null, col: new THREE.Color(PEINTURES[i % 8]), zaz: i === RIVAUX });
    this.V[RIVAUX].col.set('#12c4b8'); this.V[RIVAUX + 1].zaz = true; this.V[RIVAUX + 1].col.set('#12c4b8'); this.V[G0].zaz = true; this.V[G0].col.set('#12c4b8'); for (let i = 0; i < GRANDS; i++) Object.assign(this.V[G0 + i], { T: this.grand, e: 1.55, grand: true }); for (let i = 1; i < GRANDS; i++) this.V[G0 + i].col.set(PEINTURES[(i * 3) % 8]);
    // la bille, quand elle court sur le grand circuit
    this.bille = this.maille(new THREE.SphereGeometry(1.75, 32, 20), this.v.M.ball, true); this.bille.visible = false; this.bille.userData.dyn = true;
    let c = 0, z = 0; const blanc = new THREE.Color('#ffffff'); for (const v of this.V) { v.m = v.zaz ? this.zaz : this.corps; v.n = v.zaz ? z++ : c++; v.m.setColorAt(v.n, v.col); for (let q = 0; q < 4; q++) this.roues.setColorAt(v.i * 4 + q, blanc); }
  }
  effets() {
    // traînées des feux et faisceaux des phares : un seul maillage, réécrit à chaque image
    const nt = NV * 2 * (SEG + 1) * 2, nf = NV * 6, n = nt + nf, idx = []; this.rp = new Float32Array(n * 3); this.rc = new Float32Array(n * 3);
    for (let b = 0; b < NV * 2; b++) for (let i = 0; i < SEG; i++) { const k = (b * (SEG + 1) + i) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    for (let b = 0; b < NV; b++) for (let i = 0; i < 2; i++) { const k = nt + b * 6 + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.rp, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.rc, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(idx); this.nt = nt;
    this.rubans = this.maille(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })); this.rubans.renderOrder = 2;
    this.lueurs = new SpriteBatch(this.v.glowTex, 620, { renderOrder: 3 }); this.fumee = new SpriteBatch(this.v.cartoon.puffTex, 170, { additive: false, renderOrder: 2 }); this.table.add(this.lueurs.mesh, this.fumee.mesh);
    this.F = Array.from({ length: 170 }, () => ({ l: 0, m: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 1, c: new THREE.Color('#ffffff'), r: 0 })); this.fi = 0; this.E = Array.from({ length: 360 }, () => ({ l: 0, m: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), g: 0, t: 1, c: new THREE.Color() })); this.ei = 0;
    this.o = new THREE.Object3D(); this.b = new THREE.Matrix4(); this.x = new THREE.Vector3(); this.y = new THREE.Vector3(); this.z = new THREE.Vector3(); this.p2 = new THREE.Vector3(); this.d2 = new THREE.Vector3(); this.q = new THREE.Vector3(); this.mr = new THREE.Matrix4(); this.C = { rouge: new THREE.Color('#ff2418'), feu: new THREE.Color('#ff8a1c'), bleu: new THREE.Color('#5ab0ff'), blanc: new THREE.Color('#fff2cc'), phare: new THREE.Color('#ffe9b0'), vert: new THREE.Color('#3dff6a') };
  }
  bouffee(p, col, t = 1.4, monte = 1.4, n = 1) { for (let i = 0; i < n; i++) { const f = this.F[(this.fi = (this.fi + 1) % this.F.length)]; f.l = f.m = 0.55 + Math.random() * 0.5; f.p.copy(p); f.p.x += (Math.random() - 0.5) * 0.8; f.p.z += (Math.random() - 0.5) * 0.8; f.v.set((Math.random() - 0.5) * 3, monte * (0.6 + Math.random()), (Math.random() - 0.5) * 3); f.t = t * (0.7 + Math.random() * 0.6); f.c.set(col); f.r = Math.random() * TAU; } }

  // étincelles propres au grand circuit (elles tombent plus bas que le plateau) et feux d'artifice
  etin(p, col, vx, vy, vz, l = 0.6, g = 20, t = 0.9) { const e = this.E[(this.ei = (this.ei + 1) % this.E.length)]; e.l = e.m = l; e.p.copy(p); e.v.set(vx, vy, vz); e.g = g; e.t = t; e.c.copy(col); }
  artifice(x, y, h, col, n = 46) { const p = v3(x, y, h), c = new THREE.Color(col).multiplyScalar(1.6); for (let i = 0; i < n; i++) { const a = Math.acos(1 - (2 * (i + 0.5)) / n), b = i * 2.399963, v = 15 + Math.random() * 4; this.etin(p, c, Math.sin(a) * Math.cos(b) * v, Math.cos(a) * v + 3, Math.sin(a) * Math.sin(b) * v, 1.5 + Math.random() * 0.6, 7, 2.1); } }

  // ── événements ──
  turbo(k = 1) { this.nitro = Math.max(this.nitro, 1.6 * k); this.neonK = Math.max(this.neonK || 0, k); }
  // une voiture invitée quitte la ville : 'piste' (tour du plateau) ou 'saut' (vol au-dessus de la table)
  lancer(genre, o = {}) {
    const v = this.V.slice(RIVAUX + 1, G0).find((q) => q.libre && (!o.zaz || q.zaz)) || this.V.slice(RIVAUX + 1, G0).find((q) => q.libre); if (!v) return null;
    v.libre = false; v.T = genre === 'saut' ? this.sauts[o.sens || 1] : this.piste; v.genre = genre; v.s = -(o.retard || 0); v.v = o.v || (genre === 'saut' ? 74 : 92); v.lat = v.but = o.lat || 0; v.e = genre === 'saut' ? 1 : 0.66; v.nitro = 9; v.tonneau = !!o.tonneau; v.der = 0; v.pose = false; return v;
  }
  bouquet(n = 3) { for (let i = 0; i < n; i++) this.lancer('piste', { lat: [0, 0.75, -0.75, 0][i], retard: i * 9, zaz: i === 0 }); }

  // ── chaque image ──
  maj(dt, t, jeu) {
    const c = jeu.moment, V = this.V, eco = this.v.detailLevel || 0, R = RIVAUX; dt = Math.min(dt, 0.05);
    this.fete = Math.max(0, this.fete - dt); this.nitro = Math.max(0, this.nitro - dt); this.neonK = Math.max(0, (this.neonK || 0) - dt * 1.2);
    this.vit = lisse(this.vit, (jeu.state !== 'play' ? 30 : c ? 58 : this.fete > 0 ? 66 : 38) + (this.nitro > 0 ? 24 : 0), dt * 2.2); this.s = (this.s + this.vit * dt) % this.tour.len; this.rang = lisse(this.rang, c ? c.n : this.fete > 0 ? 8 : 0, dt * 1.3);
    this.neon.uniforms.t.value = (this.neon.uniforms.t.value + (this.vit * dt) / 20) % 1000; this.neon.uniforms.k.value = Math.max(this.neonK, c ? 0.25 + 0.25 * Math.sin(t * 9) : 0); this.vitres.emissiveIntensity = 0.85 + this.neonK * 0.9; this.pubs.color.setScalar(1 + 0.12 * Math.sin(t * 5) + this.neonK * 0.8);
    const h = V[R]; let gene = 0; for (let i = 0; i < R; i++) { const v = V[i], e = (i + 1 - this.rang) * CHASSE + Math.sin(t * 0.7 + i * 2.1) * 2.6; v.s = this.s + e; v.v = this.vit; v.but = (i % 2 ? 1.35 : -1.35) + Math.sin(t * 0.5 + i) * 0.15; if (Math.abs(e) < 9) gene = i % 2 ? -1.35 : 1.35; }
    h.s = this.s; h.v = this.vit; h.but = gene || h.but || 1.35; h.nitro = this.nitro > 0 || c || this.fete > 0 ? 1 : 0;
    this.lueurs.begin(); this.fumee.begin();
    // grand circuit : le peloton suit Zaz ; pendant un film, c'est lui qui règle l'allure
    if (!this.film) { this.gv = lisse(this.gv, 46 + (this.nitro > 0 ? 16 : 0), dt); this.gs = (this.gs + this.gv * dt) % this.grand.len; }
    for (let i = 0; i < GRANDS; i++) { const v = V[G0 + i], v2 = this.film && !this.film.grille ? [0, 17, 25, 34, 43, -27, -37][i] : i ? -(Math.ceil(i / 2) * (this.film ? 9.5 : 17) + (this.film ? 0 : 4)) : 0; v.s = this.gs + v2 + (this.film ? Math.sin(t * 0.9 + i * 1.7) * 1.6 * Math.min(1, this.gv / 40) : 0); v.v = this.gv; v.but = i ? (i % 2 ? 2 : -2) + Math.sin(t * 0.8 + i) * 0.3 : this.film ? -1.9 : Math.sin(t * 0.6) * 1.8; v.nitro = this.film ? (this.gv > 20 ? 1 : 0) : i ? 0 : this.nitro; }
    this.rouler(dt, t);
    if (this.film) { this.film.f = (this.film.f || 0) - dt; if (this.film.feu && this.film.f <= 0) { this.film.f = 0.42; const [x, y, h, l] = this.film.feu; this.artifice(x + (Math.random() - 0.5) * l, y + (Math.random() - 0.5) * l * 0.5, h + Math.random() * 12, PEINTURES[Math.floor(Math.random() * 6)]); } }
    if (this.feux) for (let i = 0; i < 4; i++) this.lueurs.push(this.portique.x - 2.7 + i * 1.8, this.portique.y + 7.2, this.portique.z + 0.9, this.feux > 4 || i < this.feux ? 2.6 : 0.6, this.feux > 4 ? this.C.vert : this.C.rouge, 1);
    for (const v of V) {
      if (v.grand && (this.film ? false : eco > 2 || (this.v.mobile && v.i > G0 + 2))) { this.cacher(v); continue; }
      if (v.libre || (v.i > R && !v.grand && (v.s += v.v * dt) < 0)) { this.cacher(v); continue; }
      if (v.i > R && !v.grand && v.s >= v.T.len) { this.bouffee(v.pos, '#fff4e0', 2.2, 2, 6); this.v.ring(v.pos.x + W / 2, 49 - v.pos.z, '#ffc02e', 5, 0.5, v.pos.y + 0.1); v.libre = true; this.cacher(v); continue; }
      this.poser(v, dt, t, eco);
    }
    for (const m of [this.corps, this.zaz, this.roues]) m.instanceMatrix.needsUpdate = true;
    for (const f of this.F) { if (f.l <= 0) continue; f.l -= dt; f.p.addScaledVector(f.v, dt); f.v.multiplyScalar(1 - dt * 1.5); const k = Math.max(0, f.l / f.m); this.fumee.push(f.p.x, f.p.y, f.p.z, f.t * (1.9 - k), f.c, 0.5 * k, f.r + t * 0.6); }
    for (const e of this.E) { if (e.l <= 0) continue; e.l -= dt; e.v.y -= e.g * dt; e.p.addScaledVector(e.v, dt); const k = Math.max(0, e.l / e.m); this.lueurs.push(e.p.x, e.p.y, e.p.z, e.t * (0.4 + 0.6 * k), e.c, k); }
    this.lueurs.end(); this.fumee.end(); const a = this.rubans.geometry.attributes; a.position.needsUpdate = a.color.needsUpdate = true;
  }
  // la bille roule en tête du peloton pendant les films
  rouler(dt, t) {
    const b = this.bille; b.visible = !!(this.film && this.film.bille); if (!b.visible) return; const { p2, d2, q } = this, h = this.y; this.grand.a(this.gs + 8, p2, d2, h); b.position.copy(p2).addScaledVector(h, 1.75); const z = this.z.crossVectors(d2, h).normalize(); b.position.addScaledVector(z, 1.7); b.rotateOnWorldAxis(z.clone().negate().applyQuaternion(this.table.quaternion), (this.gv * dt) / 1.75);
    this.lueurs.push(b.position.x, b.position.y, b.position.z, 8, this.C.feu, 0.5); if (this.gv > 15) for (let i = 0; i < 2; i++) this.etin(q.copy(b.position).addScaledVector(d2, -1), Math.random() < 0.4 ? this.C.blanc : this.C.feu, -d2.x * 10 + (Math.random() - 0.5) * 6, -d2.y * 10 + Math.random() * 5, -d2.z * 10 + (Math.random() - 0.5) * 6, 0.55, 8, 1.6);
  }
  cacher(v) { if (v.cache) return; v.cache = true; this.mr.makeScale(0, 0, 0); v.m.setMatrixAt(v.n, this.mr); for (let q = 0; q < 4; q++) this.roues.setMatrixAt(v.i * 4 + q, this.mr); const a = v.i * 2 * (SEG + 1) * 2 * 3, n = 2 * (SEG + 1) * 2 * 3; this.rc.fill(0, a, a + n); this.rc.fill(0, (this.nt + v.i * 6) * 3, (this.nt + v.i * 6 + 6) * 3); }
  poser(v, dt, t, eco) {
    const { x, y, z, p2, d2, q, C } = this; v.cache = false; v.lat = lisse(v.lat, v.but, dt * 2.4); const k = v.T.a(v.s, v.pos, v.dir, v.haut); v.k = k;
    // dérapage dans les virages, roulis, vibrations du moteur
    const sg = v.grand ? ((v.s % v.T.len) + v.T.len) % v.T.len : 0, sol = v.grand ? sg < this.M.saut || sg > this.M.arrivee : v.genre !== 'saut' || v.pos.y <= H + 0.15, vire = Math.abs(k) > (v.grand ? 0.032 : 0.045) && !(v.grand && sg > this.M.boucle && sg < this.M.boucleFin); v.der = lisse(v.der, vire && sol ? Math.sign(k) * 0.42 : 0, dt * 5); x.copy(v.dir); z.crossVectors(x, v.haut).normalize(); y.crossVectors(z, x);
    v.pos.addScaledVector(z, v.lat); const u = v.s / v.T.len; let roulis = -v.der * 0.16 + Math.sin(t * 23 + v.i * 3) * 0.008; if (v.tonneau) roulis += TAU * pas((u - 0.27) / 0.4);
    this.b.makeBasis(x, y, z); this.o.matrix.copy(this.b); this.o.quaternion.setFromRotationMatrix(this.b); this.o.rotateY(-v.der); this.o.rotateX(roulis); this.o.position.copy(v.pos).addScaledVector(y, 0.05 + Math.abs(Math.sin(t * 17 + v.i)) * 0.03); if (v.tonneau) this.o.position.y += 0.9 * Math.sin(Math.PI * borne((u - 0.27) / 0.4, 0, 1)); this.o.scale.setScalar(v.e); this.o.updateMatrix(); v.m.setMatrixAt(v.n, this.o.matrix);
    v.roule -= (v.v * dt) / 0.56; for (let r = 0; r < 4; r++) { const av = r < 2; this.mr.makeRotationZ(v.roule % TAU); if (av) this.mr.premultiply(this.b.makeRotationY(borne(v.der * 1.3, -0.5, 0.5))); this.mr.setPosition(av ? 1.6 : -1.55, 0.54, r % 2 ? 1.02 : -1.02); this.mr.premultiply(this.o.matrix); this.roues.setMatrixAt(v.i * 4 + r, this.mr); }
    const e = this.o.matrix.elements, pt = (a, b, c) => q.set(e[0] * a + e[4] * b + e[8] * c + e[12], e[1] * a + e[5] * b + e[9] * c + e[13], e[2] * a + e[6] * b + e[10] * c + e[14]);
    // feux arrière, phares, flammes de nitro
    for (const s of [-1, 1]) {
      pt(-2.6, 0.9, s * 0.7); this.lueurs.push(q.x, q.y, q.z, 1.3 * v.e, C.rouge, 0.8); if (eco < 3) { pt(2.6, 0.66, s * 0.72); this.lueurs.push(q.x, q.y, q.z, 1.25 * v.e, C.blanc, 0.6); }
      if (v.nitro > 0) for (let f = 0; f < (eco > 1 ? 1 : 3); f++) { const l = 0.4 + f * (0.65 + Math.random() * 0.4); pt(-2.5 - l, 0.45, s * 0.36); this.lueurs.push(q.x, q.y, q.z, (1.9 - f * 0.42) * v.e, f ? C.feu : C.bleu, 0.95 - f * 0.22); }
    }
    if (eco < 2 && sol) { pt(-1.9, 0.2, 0); if (vire && Math.random() < dt * 34) this.bouffee(q, v.genre === 'piste' ? '#f0c89a' : '#e8dcf0', 1.5 * v.e, 1.2); if (v.grand) { if ((vire || (this.film && v.nitro)) && Math.random() < dt * 26) this.etin(q, C.feu, -v.dir.x * 12 + (Math.random() - 0.5) * 8, 4 + Math.random() * 5, -v.dir.z * 12 + (Math.random() - 0.5) * 8, 0.5, 24, 1.1); } else if ((vire || v.nitro > 1) && Math.random() < dt * 22) this.v.emit(q, C.feu, p2.copy(v.dir).multiplyScalar(-9).add(d2.set((Math.random() - 0.5) * 7, 4 + Math.random() * 4, (Math.random() - 0.5) * 7)), 0.45, 22, 2.4); }
    if (v.genre === 'saut' && !v.libre && !v.pose && u > 0.4 && v.pos.y < H + 0.4) { v.pose = true; this.bouffee(v.pos, '#ffe8c8', 2.4, 1.6, 8); this.v.sparks(v.pos.x + W / 2, 49 - v.pos.z, H + 0.2, '#ffb02e', 26, 16, 9); this.v.ring(v.pos.x + W / 2, 49 - v.pos.z, '#ffc02e', 7, 0.45, H + 0.1); this.v.shakeIt(0.3); }
    // rubans : la trace des feux suit exactement la trajectoire
    const l = (v.nitro > 0 ? 15 : 8) * v.e, col = v.nitro > 0 ? v.col : C.rouge, kk = v.nitro > 0 ? 1.7 : 0.9; let w = v.i * 2 * (SEG + 1) * 2 * 3;
    for (const s of [-0.78, 0.78]) for (let i = 0; i <= SEG; i++) {
      const f = i / SEG, sa = v.s - 2.3 * v.e - f * l; v.T.a(v.T.ferme ? sa : Math.max(0, sa), p2, d2, y); z.crossVectors(d2, y).normalize(); const la = (1 - f * 0.4) * 0.17 * v.e, ec = v.lat + s * v.e, o = (1 - f) * (1 - f) * kk;
      for (const c of [-la, la]) { const g = ec + c, hh = 0.72 * v.e; this.rp[w] = p2.x + z.x * g + y.x * hh; this.rp[w + 1] = p2.y + z.y * g + y.y * hh; this.rp[w + 2] = p2.z + z.z * g + y.z * hh; this.rc[w] = col.r * o; this.rc[w + 1] = col.g * o; this.rc[w + 2] = col.b * o; w += 3; }
    }
    w = (this.nt + v.i * 6) * 3; const fort = !sol ? 0 : 0.42;
    for (let i = 0; i < 3; i++) { v.T.a(v.T.ferme ? v.s + (2.6 + i * 3.4) * v.e : Math.min(v.T.len, v.s + (2.6 + i * 3.4) * v.e), p2, d2, y); z.crossVectors(d2, y).normalize(); const la = (0.7 + i * 0.55) * v.e, o = [0.9, 0.4, 0][i] * fort; for (const c of [-la, la]) { const g = v.lat + c; this.rp[w] = p2.x + z.x * g + y.x * 0.09; this.rp[w + 1] = p2.y + z.y * g + y.y * 0.09; this.rp[w + 2] = p2.z + z.z * g + y.z * 0.09; this.rc[w] = C.phare.r * o; this.rc[w + 1] = C.phare.g * o; this.rc[w + 2] = C.phare.b * o; w += 3; } }
  }
  // caméra embarquée : derrière le bolide de Zaz
  camera() {
    const T = this.tour, p = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Vector3(), e = new THREE.Vector3(); T.a(this.s - 13, p, d); T.a(this.s + 9, q, e); p.y += 5.6; q.y += 1; return { pos: p, look: q, fov: 58 };
  }
}
