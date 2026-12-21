// Anatomie des statues : primitives SDF du corps et de la tête, couleurs, poids de peau.
// Calcul pur (sans Three.js) pour pouvoir tourner dans un Web Worker.
import { ell, cone, skirt, disp, layer, mesh, finish, segDist, smin } from './sculpt.js';

// ───────────────────────── anatomie sculptée ─────────────────────────
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function buildBody(d, J) {
  const fem = !!d.female, ar = fem ? 0.86 : 1;
  const sk = [];
  sk.push(ell([0, 6.05, -0.02], [1.1, 0.8, 0.78], { k: 0.3 }));
  for (const s of [1, -1]) sk.push(ell([0.47 * s, 5.75, -0.4], [0.55, 0.62, 0.45], { k: 0.25 }));
  sk.push(ell([0, 7.2, 0.04], fem ? [0.9, 1.15, 0.66] : [0.98, 1.15, 0.7], { k: 0.4 }));
  sk.push(ell([0, 8.55, 0], fem ? [1.12, 1.2, 0.8] : [1.28, 1.25, 0.86], { k: 0.4 }));
  if (fem) for (const s of [1, -1]) sk.push(ell([0.42 * s, 8.6, 0.55], [0.44, 0.42, 0.4], { k: 0.2 }));
  else {
    for (const s of [1, -1]) sk.push(ell([0.58 * s, 8.95, 0.5], [0.62, 0.42, 0.32], { k: 0.22 }));
    for (const yy of [6.95, 7.4, 7.85]) for (const s of [1, -1]) sk.push(ell([0.24 * s, yy, 0.6], [0.22, 0.2, 0.12], { k: 0.12 }));
    for (const s of [1, -1]) sk.push(cone([1.1 * s, 9.58, 0.42], [0.15 * s, 9.45, 0.55], 0.09, 0.09, { k: 0.12 }));
    for (const s of [1, -1]) sk.push(ell([0.95 * s, 7.4, 0.3], [0.3, 0.9, 0.4], { k: 0.25 }));  // obliques
  }
  sk.push(cone([-1.2, 9.5, -0.1], [1.2, 9.5, -0.1], 0.42, 0.42, { k: 0.3 }));
  sk.push(cone([0, 9.4, -0.05], [0, 9.85, 0.0], 0.42, 0.34, { k: 0.22 }));
  for (const k of ['L', 'R']) {
    const s = k === 'L' ? 1 : -1;
    const S = J['S' + k], E = J['E' + k], W = J['W' + k], T = J['T' + k];
    sk.push(ell(add3(S, [0.05 * s, 0.0, 0]), [0.47 * ar, 0.52 * ar, 0.46 * ar], { k: 0.28 }));
    sk.push(cone(S, E, 0.42 * ar, 0.32 * ar, { k: 0.18 }));
    if (!fem) sk.push(ell(add3(lerp3(S, E, 0.5), [0, 0, 0.12]), [0.33, 0.66, 0.33], { k: 0.16 }));
    if (!fem) sk.push(ell(add3(lerp3(S, E, 0.55), [0, 0, -0.1]), [0.3, 0.6, 0.28], { k: 0.16 }));   // triceps
    sk.push(cone(E, W, 0.34 * ar, 0.22 * ar, { k: 0.14 }));
    sk.push(ell(lerp3(E, W, 0.3), [0.37 * ar, 0.6, 0.33 * ar], { k: 0.14 }));
    sk.push(ell(lerp3(E, W, 0.92), [0.2 * ar, 0.16, 0.17 * ar], { k: 0.08 }));   // poignet
    const H = J['H' + k], K = J['K' + k], A = J['A' + k];
    sk.push(cone(H, K, 0.62, 0.42, { k: 0.3 }));
    sk.push(ell(add3(lerp3(H, K, 0.42), [0, 0, 0.2]), [0.46, 1.0, 0.42], { k: 0.2 }));
    sk.push(ell(add3(K, [0, 0, 0.12]), [0.36, 0.38, 0.32], { k: 0.12 }));
    sk.push(cone(K, A, 0.44, 0.25, { k: 0.16 }));
    sk.push(ell(add3(lerp3(K, A, 0.3), [0, 0, -0.2]), [0.46, 0.85, 0.44], { k: 0.17 }));
    sk.push(cone(A, [A[0], 0.25, A[2] - 0.1], 0.25, 0.25, { k: 0.12 }));
    sk.push(ell([A[0], 0.2, A[2] + 0.32], [0.28, 0.2, 0.6], { k: 0.15 }));
  }
  if (!fem) sk.push(ell([0, 6.62, 0.7], [0.06, 0.06, 0.06], { sub: true, k: 0.05 }));
  const cl = [];
  if (d.skirt) cl.push(skirt(6.85, d.skirt, 1.12, d.skirt > 4.5 ? 1.62 : 1.45, d.skirtFolds || 14, 0.09));
  if (d.robeTorso) {
    cl.push(ell([0, 7.25, 0.04], [1.06, 1.3, 0.8], { k: 0.4, disp: disp.folds(0.035, 16) }));
    cl.push(ell([0, 8.6, 0], [1.36, 1.32, 0.95], { k: 0.4, disp: disp.folds(0.035, 16) }));
    for (const k of ['L', 'R']) cl.push(cone(J['S' + k], lerp3(J['S' + k], J['E' + k], 0.55), 0.5, 0.42, { k: 0.2, disp: disp.curls(0.02, 9) }));
  }
  if (d.sash !== false) {
    // himation : bande de tissu plate qui passe en diagonale sur la poitrine et le dos, plis doux
    const w = [0.79, -0.61, 0];
    for (const z of [[0.5, 0.82], [-0.5, -0.78]]) for (const o of [-0.17, 0, 0.17]) {
      cl.push(cone([1.15 + w[0] * o, 9.55 + w[1] * o, z[0]], [-0.95 + w[0] * o, 6.85 + w[1] * o, z[1]], 0.11, 0.12, { k: 0.12, disp: disp.soft(0.03, 9) }));
    }
    cl.push(ell([1.2, 9.6, 0], [0.4, 0.26, 0.55], { k: 0.15, disp: disp.soft(0.03, 9) }));
  }
  const fs = layer(sk, 0.5), fc = cl.length ? layer(cl, 0.5) : () => 1e9;
  const F = (x, y, z) => smin(fs(x, y, z), fc(x, y, z), 0.06);
  const cell = 0.072;
  const m = finish(F, mesh(F, [-3.9, -0.1, -1.4], [3.9, 10.6, 1.75], cell), cell, 1);
  return { m, region: (x, y, z) => (fc(x, y, z) < fs(x, y, z) - 0.01 ? 'cloth' : 'skin') };
}

// paupières : coque autour du globe, percée d'une ouverture en amande (légèrement relevée vers l'extérieur)
function lids(c, r, w, open, side) {
  const [cx, cy, cz] = c;
  return {
    c, R: r + 0.05, k: 0.02,
    f(x, y, z) {
      const px = x - cx, py = y - cy, pz = z - cz;
      const shell = Math.abs(Math.hypot(px, py, pz) - r) - 0.016;
      const u = Math.min(1, Math.abs(px) / w);
      const tilt = px * side * 0.12;                               // coin externe un peu plus haut
      const h = open * (1 - u * u) * (py - tilt > 0 ? 1.0 : 0.75);   // paupière supérieure plus ouverte
      const ap = Math.max(Math.abs(py - tilt) - h, Math.abs(px) - w);
      const front = pz < 0.02 ? 1 : 0;
      return Math.max(shell, front ? -ap : -1);
    },
  };
}
function buildHead(d) {
  const fem = !!d.female;
  const sk = [
    // crâne, face, mâchoire, menton
    ell([0, 0.92, -0.1], [0.64, 0.8, 0.84], { k: 0.2 }),
    ell([0, 0.6, 0.16], [0.44, 0.62, 0.54], { k: 0.22 }),
    ell([0, 0.62, 0.42], [0.27, 0.5, 0.34], { k: 0.18 }),
    ell([0, 0.32, 0.33], fem ? [0.3, 0.24, 0.34] : [0.35, 0.28, 0.38], { k: 0.18 }),
    ell([0, 0.17, 0.57], fem ? [0.15, 0.13, 0.13] : [0.19, 0.16, 0.15], { k: 0.12 }),
    ...[1, -1].map((s) => ell([0.28 * s, 0.4, 0.27], [0.13, 0.2, 0.28], { k: 0.14 })),                 // angle de la mâchoire
    // pommettes hautes, front droit, arcades
    ...[1, -1].map((s) => ell([0.33 * s, 0.74, 0.47], [0.15, 0.1, 0.15], { k: 0.1 })),
    ell([0, 1.13, 0.47], [0.42, 0.22, 0.3], { k: 0.2 }),
    ...[1, -1].map((s) => cone([0.37 * s, 0.97, 0.6], [0.04 * s, 1.0, 0.7], 0.06, 0.07, { k: 0.1 })),
    // nez grec : arête continue avec le front, pointe un peu plus large, ailes
    cone([0, 1.0, 0.7], [0, 0.64, 0.89], 0.055, 0.075, { k: 0.07 }),
    ell([0, 0.62, 0.87], [0.085, 0.07, 0.08], { k: 0.05 }),
    ...[1, -1].map((s) => ell([0.075 * s, 0.6, 0.81], [0.06, 0.05, 0.055], { k: 0.04 })),
    ...[1, -1].map((s) => ell([0.075 * s, 0.585, 0.85], [0.025, 0.018, 0.02], { sub: true, k: 0.015 })),  // narines
    // bouche : lèvre supérieure en arc de Cupidon, lèvre inférieure pleine, commissures creusées
    ell([0, 0.44, 0.765], [0.13, 0.032, 0.06], { k: 0.06 }),
    ell([0, 0.452, 0.785], [0.04, 0.022, 0.045], { k: 0.05 }),
    ell([0, 0.372, 0.76], [0.105, 0.038, 0.06], { k: 0.06 }),
    cone([-0.125, 0.408, 0.82], [0.125, 0.408, 0.82], 0.007, 0.007, { sub: true, k: 0.01 }),
    ...[1, -1].map((s) => ell([0.16 * s, 0.41, 0.77], [0.022, 0.022, 0.03], { sub: true, k: 0.025 })),
    ell([0, 0.515, 0.86], [0.018, 0.04, 0.015], { sub: true, k: 0.02 }),                               // sillon nasal
    ell([0, 0.27, 0.72], [0.1, 0.03, 0.05], { sub: true, k: 0.04 }),                                     // creux du menton
    // oreilles
    ...[1, -1].map((s) => ell([0.62 * s, 0.76, -0.02], [0.07, 0.2, 0.13], { k: 0.06 })),
    ...[1, -1].map((s) => ell([0.65 * s, 0.76, 0.0], [0.03, 0.11, 0.065], { sub: true, k: 0.03 })),
    // cou : descend dans les épaules (masque la jonction avec le corps), plus large à la base
    cone([0, -0.85, -0.04], [0, 0.35, 0.05], 0.47, 0.36, { k: 0.2 }),
    ...(fem ? [] : [cone([0, -0.1, 0.36], [0, -0.75, 0.3], 0.07, 0.09, { k: 0.12 })]),                // pomme d'Adam / sterno
    // yeux : orbites, globes, paupières supérieure et inférieure
    ...[1, -1].map((s) => ell([0.225 * s, 0.83, 0.74], [0.15, 0.1, 0.12], { sub: true, k: 0.08 })),
    ...[1, -1].map((s) => ell([0.225 * s, 0.82, 0.615], [0.105, 0.105, 0.105], { k: 0.015 })),
    ...[1, -1].map((s) => lids([0.225 * s, 0.82, 0.615], 0.112, 0.1, 0.042, s)),
    ...[1, -1].map((s) => ell([0.225 * s, 0.905, 0.66], [0.11, 0.012, 0.05], { sub: true, k: 0.02 })),     // pli de la paupière
  ];
  const hr = [];
  if (d.hair !== false) {
    hr.push(ell([0, 0.97, -0.12], [0.71, 0.84, 0.87], { k: 0.12, disp: disp.locks(0.05, 9) }));
    hr.push(ell([0, 0.55, 0.62], [0.62, 0.62, 0.62], { sub: true, k: 0.08 }));
    hr.push(ell([0, 1.02, 0.68], [0.52, 0.2, 0.25], { sub: true, k: 0.1 }));       // front dégagé
    if (d.longHair) hr.push(ell([0, 0.3, -0.45], [0.62, 0.7, 0.4], { k: 0.2, disp: disp.locks(0.05, 8, 0.6, -0.4) }));
  }
  if (d.beard) {
    const b = [ell([0, 0.33, 0.42], [0.5, 0.5, 0.46], { k: 0.12, disp: disp.soft(0.055, 8.5) }),
      cone([0, 0.49, 0.8], [0.22, 0.43, 0.72], 0.04, 0.032, { k: 0.04, disp: disp.soft(0.012, 18) }),
      cone([0, 0.49, 0.8], [-0.22, 0.43, 0.72], 0.04, 0.032, { k: 0.04, disp: disp.soft(0.012, 18) })];
    const fb = layer(b, 0.22);
    const fh0 = hr.length ? layer(hr, 0.22) : () => 1e9;
    const smx = (a, b2, k) => { const h = Math.max(k - Math.abs(a - b2), 0) / k; return Math.max(a, b2) + h * h * k * 0.25; };
    const fbeard = (x, y, z) => Math.min(fh0(x, y, z), smx(smx(fb(x, y, z), y - 0.64, 0.06), -(Math.hypot(x / 0.17, (y - 0.405) / 0.07, (z - 0.9) / 0.12) - 1) * 0.06, 0.04));
    return headFrom(sk, fbeard);
  }
  return headFrom(sk, hr.length ? layer(hr, 0.22) : () => 1e9);
}
function headFrom(sk, fh) {
  const fs = layer(sk, 0.22);
  const F = (x, y, z) => smin(fs(x, y, z), fh(x, y, z), 0.03);
  const cell = 0.026;
  const m = finish(F, mesh(F, [-0.98, -1.25, -1.05], [0.98, 1.9, 1.08], cell), cell, 0.35);
  return { m, region: (x, y, z) => (fh(x, y, z) < fs(x, y, z) - 0.005 ? 'hair' : 'skin') };
}

// main sculptée à part (plus fine que le corps), repère du poignet : doigts vers -y, paume vers -x, pouce vers +z.
// grip : poing refermé sur un attribut ; sinon main détendue.
function buildHand(d, grip) {
  const sc = d.female ? 0.9 : 1;
  const P = [
    ell([0, -0.05, 0], [0.13 * sc, 0.12, 0.15 * sc], { k: 0.1 }),
    ell([0.01, -0.3, 0], [0.095 * sc, 0.25, 0.2 * sc], { k: 0.12 }),
    ell([-0.04, -0.27, 0.1 * sc], [0.075, 0.15, 0.085], { k: 0.1 }),          // éminence du pouce
    ell([-0.03, -0.33, -0.12 * sc], [0.06, 0.14, 0.06], { k: 0.08 }),        // tranche de la main
  ];
  const add = (p, v, k) => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k];
  const fingers = [[0.14, 0.97, -0.5], [0.048, 1.04, -0.53], [-0.045, 0.98, -0.52], [-0.135, 0.8, -0.48]];
  fingers.forEach(([z, L, yb], i) => {
    const curl = grip ? [1.2 + i * 0.06, 1.45, 1.05] : [0.22 + i * 0.08, 0.38 + i * 0.05, 0.28];
    const len = [0.24, 0.15, 0.12].map((v) => v * L * sc);
    const rad = [0.054, 0.047, 0.042, 0.036].map((v) => v * sc * (i === 3 ? 0.88 : 1));
    let p = [0.0, yb * sc, z * sc], ang = 0;
    P.push(ell(p, [0.055 * sc, 0.05, 0.05 * sc], { k: 0.04 }));             // jointure
    const spread = (i - 1.5) * (grip ? 0.01 : 0.05);
    for (let j = 0; j < 3; j++) {
      ang += curl[j];
      const dir = [-Math.sin(ang), -Math.cos(ang), spread];
      const q = add(p, dir, len[j]);
      P.push(cone(p, q, rad[j], rad[j + 1], { k: 0.025 }));
      p = q;
    }
  });
  // pouce : métacarpe dans l'éminence, puis deux phalanges qui viennent fermer la prise
  const t0 = [-0.04 * sc, -0.14 * sc, 0.13 * sc];
  const d1 = grip ? [-0.55, -0.6, 0.35] : [-0.4, -0.62, 0.55];
  const d2 = grip ? [-0.75, -0.35, -0.45] : [-0.45, -0.75, 0.35];
  const n = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
  const t1 = add(t0, n(d1), 0.22 * sc), t2 = add(t1, n(d2), 0.15 * sc), t3 = add(t2, n(d2.map((x, i) => x + (grip ? [-0.2, 0.3, -0.3] : [0, -0.2, 0])[i])), 0.12 * sc);
  P.push(cone(t0, t1, 0.075 * sc, 0.06 * sc, { k: 0.05 }), cone(t1, t2, 0.058 * sc, 0.05 * sc, { k: 0.025 }), cone(t2, t3, 0.05 * sc, 0.042 * sc, { k: 0.02 }));
  const F = layer(P, 0.12);
  const cell = 0.021;
  const m = finish(F, mesh(F, [-0.75, -1.2, -0.45], [0.35, 0.16, 0.55], cell), cell, 0.3);
  return { m, region: () => 'skin' };
}
// symétrique d'une main (gauche → droite)
function mirror(o) {
  const pos = o.pos.slice(), nrm = o.nrm.slice(), idx = o.idx.slice();
  for (let i = 0; i < pos.length; i += 3) { pos[i] = -pos[i]; nrm[i] = -nrm[i]; }
  for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
  return { ...o, pos, nrm, idx };
}
// couleur d'un sommet : teinte de la région, creux salis/patinés, occlusion (espace linéaire)
const lin = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2)); };
function colors(m, tone, region) {
  const T = {}; for (const k of ['skin', 'cloth', 'hair']) T[k] = lin(tone[k] || tone.skin);
  const cr = lin(tone.crev), amt = tone.crevAmt ?? 0.5;
  const n = m.pos.length / 3, col = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    const c = T[region(m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2])];
    const ao = m.ao[v], t = (1 - ao) * amt, b = 0.42 + 0.58 * ao;
    for (let q = 0; q < 3; q++) col[v * 3 + q] = (c[q] + (cr[q] - c[q]) * t) * b;
  }
  return col;
}

// poids de peau : segments osseux « épais », 4 influences au plus
function skinWeights(m, region, segs, boneIndex) {
  const nv = m.pos.length / 3;
  const sI = new Uint16Array(nv * 4), sW = new Float32Array(nv * 4);
  for (let v = 0; v < nv; v++) {
    const x = m.pos[v * 3], y = m.pos[v * 3 + 1], z = m.pos[v * 3 + 2];
    const isCloth = region(x, y, z) === 'cloth';
    const best = {};
    for (const [name, a, b, r] of segs) {
      if (isCloth && y < 6.95 && name !== 'pelvis') continue;
      if (isCloth && (name.startsWith('hip') || name.startsWith('knee') || name.startsWith('el'))) continue;
      const dd = Math.max(0.02, segDist(x, y, z, a, b) - r);
      if (best[name] === undefined || dd < best[name]) best[name] = dd;
    }
    const list = Object.entries(best).map(([n, dd]) => [boneIndex[n], 1 / Math.pow(dd, 4)]).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = list.reduce((s, e) => s + e[1], 0);
    list.forEach(([i, w], q) => { sI[v * 4 + q] = i; sW[v * 4 + q] = w / sum; });
  }
  return { sI, sW };
}

// statue complète (calcul pur, exécutable dans un Worker)
export function sculptStatue({ d, tone, J, segs, boneIndex }) {
  const body = buildBody(d, J);
  const { sI, sW } = skinWeights(body.m, body.region, segs, boneIndex);
  const head = buildHead(d);
  const pack = (o, extra = {}) => ({ pos: o.m.pos, nrm: o.m.nrm, col: colors(o.m, tone, o.region), idx: new Uint32Array(o.m.idx), ...extra });
  const grip = d.grip || {};
  const hand = (g) => { const h = buildHand(d, g); return pack(h); };
  const hL = hand(!!grip.L);
  const hR = grip.R === grip.L ? hL : hand(!!grip.R);
  return { body: pack(body, { sI, sW }), head: pack(head), handL: hL, handR: { ...mirror(hR), col: hR.col } };
}

