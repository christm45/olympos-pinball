// Effets « dessin animé 3D » : bulles d'onomatopées (BOUM!, ZAP!, SPLASH!...) qui jaillissent
// avec un rebond squash & stretch, nuages de fumée cartoon, étoiles de vertige autour des statues,
// statues qui sautent et s'écrasent comme des personnages élastiques.
import * as THREE from 'three';
import { GOD } from './table.js';
import { SpriteBatch } from './fxbatch.js';

export const GOD_WORD = { zeus: 'ZAP !', poseidon: 'SPLASH !', athena: 'TCHAC !', ares: 'CLANG !', apollon: 'FLASH !', hermes: 'ZOUUM !', hades: 'GLOUP !' };

const shade = (hex, k) => {
  const c = new THREE.Color(hex);
  if (k > 0) c.lerp(new THREE.Color('#ffffff'), k); else c.multiplyScalar(1 + k);
  return '#' + c.getHexString();
};

// bulle d'onomatopée : étoile dentelée, contour noir épais, trame de points, lettres grasses
function burstCanvas(word, color, seed) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 384;
  const g = cv.getContext('2d');
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const cx = 256, cy = 192, n = 14 + Math.floor(rnd() * 5);
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 + rnd() * 0.12;
    const r = i % 2 ? 0.62 + rnd() * 0.1 : 0.9 + rnd() * 0.1;
    pts.push([cx + Math.cos(a) * r * 236, cy + Math.sin(a) * r * 170]);
  }
  const path = () => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  // ombre portée décalée (aplat noir), puis la bulle
  g.save(); g.translate(10, 12); path(); g.fillStyle = 'rgba(0,0,0,0.85)'; g.fill(); g.restore();
  path();
  const gr = g.createRadialGradient(cx - 30, cy - 30, 10, cx, cy, 240);
  gr.addColorStop(0, shade(color, 0.75)); gr.addColorStop(0.55, shade(color, 0.25)); gr.addColorStop(1, shade(color, -0.25));
  g.fillStyle = gr; g.fill();
  // trame de points (façon bande dessinée)
  g.save(); path(); g.clip();
  g.fillStyle = 'rgba(255,255,255,0.22)';
  for (let y = 8; y < 384; y += 14) for (let x = (y / 14) % 2 ? 7 : 0; x < 512; x += 14) {
    const d = Math.hypot(x - cx, (y - cy) * 1.35) / 260;
    g.beginPath(); g.arc(x, y, 3.4 * Math.max(0, 1 - d), 0, Math.PI * 2); g.fill();
  }
  g.restore();
  path(); g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#120a06'; g.stroke();
  path(); g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.stroke();
  // lettres : contour noir, remplissage jaune → blanc, petit reflet
  let size = 124;
  const font = (z) => `900 ${z}px "Arial Black", Impact, "Segoe UI Black", sans-serif`;
  g.font = font(size);
  while (size > 40 && g.measureText(word).width > 400) { size -= 6; g.font = font(size); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.save(); g.translate(cx, cy + 4); g.rotate((rnd() - 0.5) * 0.18);
  g.lineJoin = 'round';
  g.lineWidth = 22; g.strokeStyle = '#120a06'; g.strokeText(word, 0, 0);
  const tg = g.createLinearGradient(0, -size / 2, 0, size / 2);
  tg.addColorStop(0, '#ffffff'); tg.addColorStop(0.45, '#fff3a0'); tg.addColorStop(1, '#ffb52a');
  g.fillStyle = tg; g.fillText(word, 0, 0);
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.strokeText(word, -2, -3);
  g.restore();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// nuage cartoon : boule claire, ombre en croissant, contour sombre
function puffCanvas() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.fillStyle = '#f4f0ea'; g.fill();
  g.save(); g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.clip();
  g.beginPath(); g.arc(80, 82, 52, 0, Math.PI * 2); g.fillStyle = 'rgba(120,110,130,0.35)'; g.fill();
  g.beginPath(); g.arc(46, 42, 16, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fill();
  g.restore();
  g.beginPath(); g.arc(64, 64, 56, 0, Math.PI * 2); g.lineWidth = 6; g.strokeStyle = 'rgba(30,20,30,0.75)'; g.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function starCanvas() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 24 : 58; g.lineTo(64 + Math.cos(a) * r, 66 + Math.sin(a) * r); }
  g.closePath();
  g.fillStyle = '#ffe14a'; g.fill(); g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#2a1a06'; g.stroke();
  g.beginPath(); g.arc(52, 52, 7, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const easeBack = (k) => { const c = 2.2; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

export class CartoonFX {
  constructor(view, v3) {
    this.view = view;
    this.v3 = v3;
    this.cache = new Map();
    this.items = [];
    this.puffTex = puffCanvas();
    this.starTex = starCanvas();
    // fumées : toutes en un seul appel de dessin (jusqu'à 80 à la fois pendant un déluge)
    this.puffs = new SpriteBatch(this.puffTex, 160, { additive: false }); view.table.add(this.puffs.mesh);
    this.squash = new Map();   // god → { t, amp }
    this.dizzy = [];
    this.lastBurst = 0;
    this.now = 0;
  }

  tex(word, color) {
    const k = word + color;
    if (!this.cache.has(k)) {
      if (this.cache.size > (this.view.mobile ? 40 : 64)) { const [k0, t0] = this.cache.entries().next().value; t0.dispose(); this.cache.delete(k0); }
      this.cache.set(k, burstCanvas(word, color, 1 + ((k.length * 7919 + word.charCodeAt(0) * 31) % 9973)));
    }
    return this.cache.get(k);
  }

  // onomatopée posée sur la table (coordonnées table), throttle optionnel pour les chocs fréquents
  burst(word, color, x, y, h = 4, size = 7, minGap = 0) {
    if (minGap && this.now - this.lastBurst < minGap) return;
    this.lastBurst = this.now;
    if (this.view.cine && (this.view.cine.kind === 'gros' || this.view.cine.kind === 'voyage')) { size *= 0.55; y += 6; }      // gros plan : au-dessus de la bille, pas devant
    const mat = new THREE.SpriteMaterial({ map: this.tex(word, color), transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    mat.rotation = (Math.random() - 0.5) * 0.35;
    const s = new THREE.Sprite(mat);
    s.renderOrder = 50;
    s.position.copy(this.v3(x, y, h));
    s.scale.set(0.01, 0.01, 1);
    this.view.table.add(s);
    this.items.push({ kind: 'burst', s, mat, t: 0, dur: 1.1, size: size * 1.6, rot0: mat.rotation, h, x, y });
  }

  // bouffées de fumée qui gonflent puis s'évaporent
  puff(x, y, h = 1, n = 7, tint = '#ffffff', spread = 4) {
    const c = new THREE.Color(tint);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const sp = spread * (0.6 + Math.random() * 0.6);
      this.items.push({ kind: 'puff', c, p: this.v3(x, y, h), t: 0, dur: 0.7 + Math.random() * 0.4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vh: 1.5 + Math.random() * 2.5, size: 1.6 + Math.random() * 1.4 });
    }
  }

  // la statue fait un bond élastique (squash & stretch)
  bounce(god, amp = 1) { if (this.view.gods.gods[god]) this.squash.set(god, { t: 0, amp }); }

  // étoiles de vertige qui tournent autour de la tête d'une statue
  stars(god, dur = 2.6) {
    const st = this.view.gods.gods[god];
    if (!st || this.dizzy.some((d) => d.god === god)) return;
    const sprites = [];
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.starTex, transparent: true, depthWrite: false, toneMapped: false }));
      s.renderOrder = 40;
      this.view.scene.add(s);
      sprites.push(s);
    }
    this.dizzy.push({ god, st, sprites, t: 0, dur });
  }

  update(dt, t) {
    this.now = t;
    this.puffs.begin();
    for (let i = this.items.length - 1; i >= 0; i--) {
      const o = this.items[i];
      o.t += dt;
      const k = Math.min(1, o.t / o.dur);
      if (o.kind === 'burst') {
        // jaillit (dépassement), rebondit, tient, puis gonfle et s'efface
        let sc;
        if (o.t < 0.16) sc = easeBack(o.t / 0.16) * 1.08;
        else sc = 1 + 0.12 * Math.exp(-(o.t - 0.16) * 9) * Math.cos((o.t - 0.16) * 30);
        const out = Math.max(0, (k - 0.72) / 0.28);
        sc *= 1 + out * 0.35;
        const wob = Math.sin(o.t * 32) * Math.exp(-o.t * 6) * 0.18;
        o.s.scale.set(o.size * 1.333 * sc * (1 + wob), o.size * sc * (1 - wob), 1);
        o.mat.rotation = o.rot0 + Math.sin(o.t * 20) * Math.exp(-o.t * 5) * 0.2;
        o.mat.opacity = 1 - out * out;
        o.s.position.copy(this.v3(o.x, o.y, o.h + o.t * 1.6));
      } else {
        const p = o.p;
        p.x += o.vx * dt; p.z -= o.vy * dt; p.y += o.vh * dt;
        o.vx *= 1 - dt * 3; o.vy *= 1 - dt * 3;
        const sc = o.size * (0.35 + 0.9 * Math.sqrt(k));
        this.puffs.push(p.x, p.y, p.z, sc, o.c, k < 0.6 ? 0.92 : 0.92 * (1 - (k - 0.6) / 0.4));
      }
      if (k >= 1) { if (o.s) { this.view.table.remove(o.s); o.mat.dispose(); } this.items.splice(i, 1); }
    }
    this.puffs.end();
    for (const [god, q] of this.squash) {
      const st = this.view.gods.gods[god];
      q.t += dt;
      if (st.baseScale === undefined) st.baseScale = st.root.scale.x;
      // ressort amorti : écrasé, s'étire en sautant, retombe
      const e = Math.exp(-q.t * 4.5), w = Math.sin(q.t * 17);
      const sy = 1 + 0.16 * q.amp * w * e, sx = 1 - 0.09 * q.amp * w * e;
      st.root.scale.set(st.baseScale * sx, st.baseScale * sy, st.baseScale * sx);
      const hop = Math.max(0, Math.sin(Math.min(1, q.t / 0.45) * Math.PI)) * 1.2 * q.amp;
      if (st.baseY === undefined) st.baseY = st.root.position.y;
      st.root.position.y = st.baseY + hop;
      if (q.t > 1.4) { st.root.scale.setScalar(st.baseScale); st.root.position.y = st.baseY; this.squash.delete(god); }
    }
    const hp = new THREE.Vector3();
    for (let i = this.dizzy.length - 1; i >= 0; i--) {
      const d = this.dizzy[i];
      d.t += dt;
      d.st.head.getWorldPosition(hp);
      const a = Math.min(1, d.t / 0.3) * Math.min(1, (d.dur - d.t) / 0.4);
      d.sprites.forEach((s, j) => {
        const ang = d.t * 5 + (j / d.sprites.length) * Math.PI * 2;
        s.position.set(hp.x + Math.cos(ang) * 1.5, hp.y + 1.1 + Math.sin(ang * 2) * 0.15, hp.z + Math.sin(ang) * 1.5);
        s.scale.setScalar(0.85 + 0.15 * Math.sin(d.t * 9 + j));
        s.material.opacity = Math.max(0, a);
        s.material.rotation = d.t * 3 + j;
      });
      if (d.t >= d.dur) { for (const s of d.sprites) { this.view.scene.remove(s); s.material.dispose(); } this.dizzy.splice(i, 1); }
    }
  }
}

export const godColor = (g) => (GOD[g] ? GOD[g].color : '#ffd23f');
