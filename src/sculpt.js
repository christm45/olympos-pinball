// Sculpture procédurale : champs de distance signés (SDF) lissés, maillage par « surface nets »,
// occlusion ambiante calculée sur le champ, régions (peau / drapé / chevelure), poids de peau.

// ───────────────────────── primitives ─────────────────────────
export function smin(a, b, k) {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}
const smax = (a, b, k) => -smin(-a, -b, k);

const curl = (x, y, z, f) => Math.sin(x * f) * Math.sin(y * f * 1.13 + 1.7) * Math.sin(z * f * 0.91 + 0.4);

// ellipsoïde (approximation de distance d'Inigo Quilez)
export function ell(c, r, o = {}) {
  const [cx, cy, cz] = c, [rx, ry, rz] = r;
  return {
    c, R: Math.max(rx, ry, rz) + (o.disp ? 0.15 : 0.02), k: o.k ?? 0.2, sub: o.sub, inter: o.inter, disp: o.disp,
    f(x, y, z) {
      const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz;
      const k0 = Math.sqrt(px * px + py * py + pz * pz);
      const qx = px / rx, qy = py / ry, qz = pz / rz;
      const k1 = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1e-6;
      return (k0 * (k0 - 1)) / k1;
    },
  };
}
// capsule à rayon variable (cône arrondi approché)
export function cone(a, b, ra, rb = ra, o = {}) {
  const [ax, ay, az] = a, [bx, by, bz] = b;
  const ex = bx - ax, ey = by - ay, ez = bz - az, ee = ex * ex + ey * ey + ez * ez || 1e-6;
  const len = Math.sqrt(ee);
  return {
    c: [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2], R: len / 2 + Math.max(ra, rb) + (o.disp ? 0.15 : 0.02), k: o.k ?? 0.15, sub: o.sub, disp: o.disp,
    f(x, y, z) {
      const px = x - ax, py = y - ay, pz = z - az;
      const h = Math.max(0, Math.min(1, (px * ex + py * ey + pz * ez) / ee));
      const dx = px - ex * h, dy = py - ey * h, dz = pz - ez * h;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h);
    },
  };
}
// jupe / robe : tronc de cône elliptique plissé
export function skirt(yTop, len, r0, r1, n, amp, o = {}) {
  const yB = yTop - len;
  return {
    c: [0, yTop - len / 2, 0], R: len / 2 + r1 + 0.4, k: o.k ?? 0.15,
    f(x, y, z) {
      const t = Math.max(0, Math.min(1, (yTop - y) / len));
      const r = r0 + (r1 - r0) * Math.pow(t, 0.75);
      const zz = z / 0.84;
      const q = Math.sqrt(x * x + zz * zz);
      const a = Math.atan2(zz, x);
      // plis irréguliers : phase qui dérive, crêtes arrondies et creux plus marqués, ourlet ondulé
      const ph = a * n + y * 0.3 + 0.9 * Math.sin(a * 3 + 1.1) + 0.5 * Math.sin(y * 0.8 + a * 2);
      let w = 0.68 * Math.sin(ph) + 0.22 * Math.sin(a * (2 * n + 1) + 1.3 + y * 0.6) + 0.1 * Math.sin(a * (3 * n + 2) - y);
      w = w > 0 ? Math.pow(w, 0.75) : -Math.pow(-w, 1.35);
      const fold = amp * (0.2 + 1.1 * t) * w + (t > 0.85 ? amp * 0.6 * (t - 0.85) * 6 * Math.sin(a * n * 0.5 + 0.7) : 0);
      return smax(smax(q - r - fold, y - yTop, 0.15), yB - y, 0.12);
    },
  };
}
export const disp = {
  // boucles douces (une seule octave : pas d'aspect « chou-fleur »)
  soft: (amp, f) => (x, y, z) => amp * curl(x, y, z, f),
  // chevelure peignée : grosses mèches ondulées + stries fines, rayonnant depuis le sommet du crâne
  locks: (amp, n, cy = 0.93, cz = -0.12) => (x, y, z) => {
    const a = Math.atan2(x, z - cz), yy = y - cy;
    const wave = Math.sin(a * n + 1.6 * Math.sin(yy * 4.5 + a));
    const lock = 1 - Math.abs(wave);
    const strand = Math.sin(a * n * 4 + yy * 3 + Math.sin(yy * 9) * 0.6);
    return amp * (0.75 * Math.sqrt(lock) + 0.18 * strand - 0.4) + amp * 0.35 * curl(x, y, z, 6);
  },
  curls: (amp, f) => (x, y, z) => amp * (curl(x, y, z, f) + 0.5 * curl(x + 3.1, y, z, f * 2.1)),
  strands: (amp, f) => (x, y, z) => amp * Math.sin(x * f + Math.sin(y * 3) * 1.5) * (0.6 + 0.4 * Math.sin(y * f * 0.5)),
  folds: (amp, n) => (x, y, z) => amp * Math.sin(Math.atan2(z, x) * n + y * 0.4),
};

// champ d'une couche : union lisse, soustractions, intersections, déplacements.
// Accélération : grille de listes de primitives candidates (au-delà de MARGIN, la valeur renvoyée
// est une borne inférieure positive, suffisante pour le maillage en bande étroite).
const MARGIN = 0.7;
export function layer(prims, cs = 0.45) {
  if (!prims.length) return () => 1e9;
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (const p of prims) {
    const r = p.R + p.k + MARGIN;
    x0 = Math.min(x0, p.c[0] - r); y0 = Math.min(y0, p.c[1] - r); z0 = Math.min(z0, p.c[2] - r);
    x1 = Math.max(x1, p.c[0] + r); y1 = Math.max(y1, p.c[1] + r); z1 = Math.max(z1, p.c[2] + r);
  }
  const nx = Math.ceil((x1 - x0) / cs), ny = Math.ceil((y1 - y0) / cs), nz = Math.ceil((z1 - z0) / cs);
  const lists = new Array(nx * ny * nz);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const ax = x0 + i * cs, ay = y0 + j * cs, az = z0 + k * cs;
    const L = [];
    for (const p of prims) {
      if (p.inter) { L.push(p); continue; }
      const r = p.R + p.k + MARGIN;
      const dx = Math.max(ax - p.c[0], 0, p.c[0] - ax - cs), dy = Math.max(ay - p.c[1], 0, p.c[1] - ay - cs), dz = Math.max(az - p.c[2], 0, p.c[2] - az - cs);
      if (dx * dx + dy * dy + dz * dz <= r * r) L.push(p);
    }
    lists[i + nx * (j + ny * k)] = L.length ? L : null;
  }
  return (x, y, z) => {
    const i = Math.floor((x - x0) / cs), j = Math.floor((y - y0) / cs), k = Math.floor((z - z0) / cs);
    if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return MARGIN;
    const L = lists[i + nx * (j + ny * k)];
    if (!L) return MARGIN;
    let d = 1e9;
    for (let q = 0; q < L.length; q++) {
      const p = L[q];
      if (p.sub) {
        const bx = x - p.c[0], by = y - p.c[1], bz = z - p.c[2];
        if (Math.sqrt(bx * bx + by * by + bz * bz) - p.R > p.k) continue;
        d = smax(d, -p.f(x, y, z), p.k);
      } else if (p.inter) {
        d = smax(d, p.f(x, y, z), p.k);
      } else {
        if (d < 1e8) {
          const bx = x - p.c[0], by = y - p.c[1], bz = z - p.c[2];
          if (Math.sqrt(bx * bx + by * by + bz * bz) - p.R > d + p.k) continue;
        }
        let v = p.f(x, y, z);
        if (p.disp) v -= p.disp(x, y, z);
        d = d === 1e9 ? v : smin(d, v, p.k);
      }
    }
    return d === 1e9 ? MARGIN : d;
  };
}

// ───────────────────────── maillage « surface nets » ─────────────────────────
const EDGES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

export function mesh(F, min, max, cell) {
  const nx = Math.ceil((max[0] - min[0]) / cell), ny = Math.ceil((max[1] - min[1]) / cell), nz = Math.ceil((max[2] - min[2]) / cell);
  const NX = nx + 1, NY = ny + 1, NZ = nz + 1;
  const val = new Float32Array(NX * NY * NZ);
  const gi = (i, j, k) => i + NX * (j + NY * k);
  // bande étroite : un bloc 4×4×4 loin de la surface prend la valeur de son centre
  const BS = 4, far = BS * cell * 0.87 * 1.35 + 0.12;
  const near = [];
  for (let k0 = 0; k0 < nz; k0 += BS) for (let j0 = 0; j0 < ny; j0 += BS) for (let i0 = 0; i0 < nx; i0 += BS) {
    const i1 = Math.min(nx, i0 + BS), j1 = Math.min(ny, j0 + BS), k1 = Math.min(nz, k0 + BS);
    const dc = F(min[0] + (i0 + i1) * 0.5 * cell, min[1] + (j0 + j1) * 0.5 * cell, min[2] + (k0 + k1) * 0.5 * cell);
    if (Math.abs(dc) > far) {
      for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) val[gi(i, j, k)] = dc;
    } else near.push(i0, j0, k0, i1, j1, k1);
  }
  for (let q = 0; q < near.length; q += 6) {
    for (let k = near[q + 2]; k <= near[q + 5]; k++) for (let j = near[q + 1]; j <= near[q + 4]; j++) for (let i = near[q]; i <= near[q + 3]; i++)
      val[gi(i, j, k)] = F(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
  }
  const ci = (i, j, k) => i + nx * (j + ny * k);
  const vid = new Int32Array(nx * ny * nz).fill(-1);
  const pos = [];
  const cv = new Float32Array(8);
  let n = 0;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let mask = 0;
    for (let c = 0; c < 8; c++) {
      const v = (cv[c] = val[gi(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))]);
      if (v < 0) mask |= 1 << c;
    }
    if (mask === 0 || mask === 255) continue;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (const [a, b] of EDGES) {
      const va = cv[a], vb = cv[b];
      if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t;
      sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
      sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t;
      m++;
    }
    pos.push(min[0] + (i + sx / m) * cell, min[1] + (j + sy / m) * cell, min[2] + (k + sz / m) * cell);
    vid[ci(i, j, k)] = n++;
  }
  const idx = [];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
  };
  for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const v0 = val[gi(i, j, k)] < 0;
    if (i < nx && j > 0 && k > 0 && j < ny && k < nz && v0 !== (val[gi(i + 1, j, k)] < 0))
      quad(vid[ci(i, j - 1, k - 1)], vid[ci(i, j, k - 1)], vid[ci(i, j, k)], vid[ci(i, j - 1, k)], !v0);
    if (j < ny && i > 0 && k > 0 && i < nx && k < nz && v0 !== (val[gi(i, j + 1, k)] < 0))
      quad(vid[ci(i - 1, j, k - 1)], vid[ci(i - 1, j, k)], vid[ci(i, j, k)], vid[ci(i, j, k - 1)], !v0);
    if (k < nz && i > 0 && j > 0 && i < nx && j < ny && v0 !== (val[gi(i, j, k + 1)] < 0))
      quad(vid[ci(i - 1, j - 1, k)], vid[ci(i, j - 1, k)], vid[ci(i, j, k)], vid[ci(i - 1, j, k)], !v0);
  }
  return { pos: new Float32Array(pos), idx };
}

// normales par gradient du champ, occlusion ambiante par échantillonnage le long de la normale
export function finish(F, m, cell, aoScale = 1) {
  const P = m.pos, N = new Float32Array(P.length), AO = new Float32Array(P.length / 3);
  const e = cell * 0.5;
  for (let v = 0; v < P.length / 3; v++) {
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    const f0 = F(x, y, z);
    let nx = F(x + e, y, z) - f0, ny = F(x, y + e, z) - f0, nz = F(x, y, z + e) - f0;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    N[v * 3] = nx; N[v * 3 + 1] = ny; N[v * 3 + 2] = nz;
    let occ = 0, w = 1;
    for (let s = 1; s <= 4; s++) {
      const h = 0.085 * s * aoScale;
      occ += w * (h - F(x + nx * h, y + ny * h, z + nz * h));
      w *= 0.62;
    }
    AO[v] = Math.max(0, Math.min(1, 1 - (occ / aoScale) * 2.6));
  }
  return { ...m, nrm: N, ao: AO };
}

// distance point-segment
export function segDist(x, y, z, a, b) {
  const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2];
  const px = x - a[0], py = y - a[1], pz = z - a[2];
  const h = Math.max(0, Math.min(1, (px * ex + py * ey + pz * ez) / (ex * ex + ey * ey + ez * ez || 1e-6)));
  return Math.hypot(px - ex * h, py - ey * h, pz - ez * h);
}

