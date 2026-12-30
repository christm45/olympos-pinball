// Effets regroupés : un seul appel de dessin par FAMILLE d'effets, quel que soit leur nombre à l'écran.
// Avant, chaque éclair, onde, bouffée de fumée ou halo de bille était un objet avec son matériau et son
// appel de dessin (+640 appels pendant un déluge) : c'est ce qui ralentissait les bonus superposés.
import * as THREE from 'three';

// ── panneaux face caméra (halos, étoiles, fumées) : on repart de zéro à chaque image, begin → push… → end ──
export class SpriteBatch {
  constructor(map, cap, { additive = true, renderOrder = 0 } = {}) {
    this.cap = cap; this.n = 0;
    const q = new THREE.PlaneGeometry(1, 1), g = (this.geo = new THREE.InstancedBufferGeometry());
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const at = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    this.pos = at('aPos', 4); this.col = at('aCol', 4);      // aPos.w = rotation
    this.size = at('aSize', 1);
    g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({
      uniforms: { map: { value: map } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `attribute vec4 aPos; attribute vec4 aCol; attribute float aSize; varying vec2 vUv; varying vec4 vC;
        void main(){ vUv = uv; vC = aCol; float c = cos(aPos.w), s = sin(aPos.w);
          vec4 mv = modelViewMatrix * vec4(aPos.xyz, 1.0); mv.xy += mat2(c, s, -s, c) * position.xy * aSize; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vC; void main(){ vec4 t = texture2D(map, vUv); gl_FragColor = vec4(t.rgb * vC.rgb, t.a * vC.a); }`,
    });
    this.mesh = new THREE.Mesh(g, m);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = renderOrder;
  }
  begin() { this.n = 0; }
  push(x, y, z, size, color, opacity, rot = 0) {
    if (this.n >= this.cap || opacity <= 0.004) return;
    const i = this.n++, p = this.pos.array, c = this.col.array, k = i * 4;
    p[k] = x; p[k + 1] = y; p[k + 2] = z; p[k + 3] = rot;
    c[k] = color.r; c[k + 1] = color.g; c[k + 2] = color.b; c[k + 3] = opacity;
    this.size.array[i] = size;
  }
  end() {
    this.geo.instanceCount = this.n; this.mesh.layers.mask = this.n ? 1 : 0;
    if (!this.n) return;
    for (const a of [this.pos, this.col, this.size]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; }
  }
}

// ── éclairs : tubes à 5 faces écrits dans un tampon commun ; seuls les éclairs vivants sont dessinés ──
const PTS = 13, K = 5, NV = PTS * K, NI = (PTS - 1) * K * 6;
export class BoltBatch {
  constructor(cap = 72) {
    this.cap = cap; this.live = [];
    this.pos = new THREE.BufferAttribute(new Float32Array(cap * NV * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.col = new THREE.BufferAttribute(new Float32Array(cap * NV * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const idx = new Uint16Array(cap * NI); let w = 0;
    for (let b = 0; b < cap; b++) for (let i = 0; i < PTS - 1; i++) for (let j = 0; j < K; j++) {
      const a = b * NV + i * K + j, c = b * NV + i * K + ((j + 1) % K);
      idx[w++] = a; idx[w++] = c; idx[w++] = a + K; idx[w++] = c; idx[w++] = c + K; idx[w++] = a + K;
    }
    const g = (this.geo = new THREE.BufferGeometry());
    g.setAttribute('position', this.pos); g.setAttribute('color', this.col); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.mesh.frustumCulled = false;
    this.p = new Float32Array(PTS * 3); this.c = new THREE.Color();
  }
  // ligne brisée de `a` à `b` ; mat : repère de départ (les éclairs de la table sont ramenés dans la scène)
  add(a, b, color, life, radius, mat) {
    if (this.live.length >= this.cap) this.live.shift();       // le plus ancien cède sa place
    const P = this.p, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, len = Math.hypot(dx, dy, dz) || 1e-6, j = len * 0.07;
    for (let i = 0; i < PTS; i++) {
      const t = i / (PTS - 1), r = i > 0 && i < PTS - 1 ? j : 0;
      P[i * 3] = a.x + dx * t + (Math.random() - 0.5) * r; P[i * 3 + 1] = a.y + dy * t + (Math.random() - 0.5) * r; P[i * 3 + 2] = a.z + dz * t + (Math.random() - 0.5) * r;
    }
    // repère perpendiculaire à l'éclair
    const ux = dx / len, uy = dy / len, uz = dz / len;
    let nx, ny, nz; if (Math.abs(uy) < 0.9) { nx = uz; ny = 0; nz = -ux; } else { nx = 0; ny = -uz; nz = uy; }
    const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    const bx = uy * nz - uz * ny, by = uz * nx - ux * nz, bz = ux * ny - uy * nx;
    const v = new Float32Array(NV * 3), e = mat && mat.elements;
    for (let i = 0, k = 0; i < PTS; i++) for (let q = 0; q < K; q++, k += 3) {
      const an = (q / K) * Math.PI * 2, c = Math.cos(an) * radius, s = Math.sin(an) * radius;
      const x = P[i * 3] + nx * c + bx * s, y = P[i * 3 + 1] + ny * c + by * s, z = P[i * 3 + 2] + nz * c + bz * s;
      if (e) { v[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; v[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; v[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      else { v[k] = x; v[k + 1] = y; v[k + 2] = z; }
    }
    this.c.set(color);
    this.live.push({ v, r: this.c.r * 4, g: this.c.g * 4, b: this.c.b * 4, life, max: life });
  }
  update(dt) {
    let n = 0;
    const L = this.live, pos = this.pos.array, col = this.col.array;
    for (const b of L) {
      b.life -= dt;
      if (b.life <= 0) continue;
      const o = (b.life / b.max) * (Math.random() < 0.3 ? 0.4 : 1), at = n * NV * 3;
      if (b.slot !== n) { pos.set(b.v, at); b.slot = n; }
      const r = b.r * o, g = b.g * o, bl = b.b * o;
      for (let k = at, e = at + NV * 3; k < e; k += 3) { col[k] = r; col[k + 1] = g; col[k + 2] = bl; }
      L[n++] = b;
    }
    L.length = n;
    this.geo.setDrawRange(0, n * NI); this.mesh.layers.mask = n ? 1 : 0;
    if (n) for (const a of [this.pos, this.col]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * NV * 3); a.needsUpdate = true; }
  }
}

// ── ondes au sol : un seul maillage instancié (l'opacité est portée par la couleur, le mélange est additif) ──
export class RingBatch {
  constructor(cap = 64) {
    this.cap = cap; this.live = [];
    const geo = new THREE.RingGeometry(0.85, 1, 64).rotateX(-Math.PI / 2);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), cap);
    this.mesh.setColorAt(0, new THREE.Color(0)); this.mesh.frustumCulled = false; this.mesh.count = 0;
    this.m = new THREE.Matrix4(); this.c = new THREE.Color();
  }
  add(pos, color, size, dur) {
    if (this.live.length >= this.cap) this.live.shift();
    this.live.push({ x: pos.x, y: pos.y, z: pos.z, c: new THREE.Color(color).multiplyScalar(1.3), size, dur, t: 0 });
  }
  update(dt) {
    let n = 0;
    for (const r of this.live) {
      r.t += dt; const k = r.t / r.dur;
      if (k >= 1) continue;
      const s = 0.5 + k * r.size;
      this.mesh.setMatrixAt(n, this.m.makeScale(s, s, s).setPosition(r.x, r.y, r.z));
      this.mesh.setColorAt(n, this.c.copy(r.c).multiplyScalar(1 - k));
      this.live[n++] = r;
    }
    this.live.length = n; this.mesh.count = n; this.mesh.layers.mask = n ? 1 : 0;
    if (n) { this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; }
  }
}

// ── taches de lumière posées sur le plateau : une cinquantaine de halos fixes, un seul appel de dessin ──
// `add` rend un objet { position, material: { color, opacity } } que le jeu règle comme un maillage ordinaire
export class PoolBatch {
  constructor(map, cap = 96) {
    this.list = []; this.cap = cap;
    const q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), g = (this.geo = new THREE.InstancedBufferGeometry());
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.pos = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.col = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    this.pos.setUsage(THREE.DynamicDrawUsage); this.col.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aPos', this.pos); g.setAttribute('aCol', this.col); g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute vec4 aPos; attribute vec3 aCol; varying vec2 vUv; varying vec3 vC; void main(){ vUv = uv; vC = aCol; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * aPos.w + aPos.xyz, 1.0); }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec3 vC; void main(){ vec4 t = texture2D(map, vUv); gl_FragColor = vec4(t.rgb * vC, t.a); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 1;
  }
  add(position, size, color) { const p = { position, size, material: { color, opacity: 0 }, userData: {} }; this.list.push(p); return p; }
  update() {
    let n = 0; const P = this.pos.array, C = this.col.array;
    for (const p of this.list) {
      const o = Math.min(1, p.material.opacity), c = p.material.color;       // éteinte : pas dessinée
      if (o <= 0.004 || n >= this.cap) continue;
      P[n * 4] = p.position.x; P[n * 4 + 1] = p.position.y; P[n * 4 + 2] = p.position.z; P[n * 4 + 3] = p.size;
      C[n * 3] = c.r * o; C[n * 3 + 1] = c.g * o; C[n * 3 + 2] = c.b * o; n++;
    }
    this.geo.instanceCount = n; this.mesh.layers.mask = n ? 1 : 0; this.pos.needsUpdate = this.col.needsUpdate = true;
  }
}

// ── régulateur : choisit ce qu'il faut alléger selon le VRAI frein ──
// images trop lentes + processeur occupé → moins d'objets, d'ombres, de reflets (`detail` 0..4), image toujours nette
// images trop lentes + processeur libre  → c'est la carte graphique : moins de pixels (`pixels` 0..7)
export class Governor {
  constructor({ maxPixels = 7, maxDetail = 4, onDetail, onPixels }) {
    Object.assign(this, { maxPixels, maxDetail, onDetail, onPixels });
    this.detail = 0; this.pixels = 0; this.cool = 4; this.good = 0; this.floor = { detail: 0, pixels: 0 }; this.last = null; this.upAt = -99; this.t = 0;
    this.reset();
  }
  reset() { this.acc = 0; this.n = 0; this.cpu = 0; this.sAcc = 0; this.sN = 0; }
  // realDt : durée de l'image (s) ; cpuMs : temps processeur de l'image ; calm : aucun gros effet en cours
  tick(realDt, cpuMs, calm = true) {
    if (!(realDt > 0) || realDt > 0.5) return;
    this.t += realDt; this.acc += realDt; this.n++; this.cpu += cpuMs; this.cool -= realDt;
    // images isolées très longues (compilation, ramasse-miettes) : elles ne disent rien de la charge régulière
    if (realDt > 0.1) { this.sAcc += realDt; this.sN++; }
    if (this.acc < 0.5) return;
    const fps = (this.fps = this.n / this.acc), k = this.n - this.sN, steady = k > 0 ? k / (this.acc - this.sAcc) : fps, cpu = this.cpu / this.n;
    this.reset();
    if (this.cool > 0) return;
    if (steady < 54) {
      this.good = 0;
      if (this.last && this.t - this.upAt < 6) this.floor[this.last] = this[this.last] + 1;      // remontée de trop
      // une image à 60 i/s laisse 16,7 ms ; au-delà de 9 ms de JavaScript, c'est le processeur qui retient
      // (et baisser la résolution n'y changerait rien : l'image deviendrait floue pour rien)
      let what = cpu > 9 ? 'detail' : 'pixels';
      // détails au plus bas et toujours lent : le temps mesuré est souvent l'attente de la carte graphique, on passe aux pixels
      if (what === 'detail' && this.detail >= this.maxDetail) what = this.pixels < (steady < 45 ? this.maxPixels : 4) ? 'pixels' : null;      // image encore nette au-dessus de 45 i/s
      if (what === 'pixels' && this.pixels >= this.maxPixels) what = this.detail < this.maxDetail ? 'detail' : null;
      if (what) this.set(what, this[what] + (steady < 35 && this[what] < 2 ? 2 : 1), 0.8);
    } else if (this.fps > 58 && cpu < 9 && calm) {
      // remontée au calme seulement : changer la résolution réalloue les tampons (à-coup) en plein bonus
      if (++this.good < 10) return;
      this.good = 0;
      const what = this.pixels > this.floor.pixels ? 'pixels' : this.detail > this.floor.detail ? 'detail' : null;
      if (what) { this.last = what; this.upAt = this.t; this.set(what, this[what] - 1, 2); }
    } else this.good = 0;
  }
  set(what, v, cool) {
    this[what] = Math.max(0, Math.min(what === 'detail' ? this.maxDetail : this.maxPixels, v)); this.cool = cool;
    (what === 'detail' ? this.onDetail : this.onPixels)(this[what]);
  }
}
