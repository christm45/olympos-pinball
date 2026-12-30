// Titres 3D cinématiques (lettres d'or extrudées, police Cinzel) attachés à la caméra.
import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import fontData from './cinzel.typeface.json';

const DIST = 40;
const easeOutBack = (x) => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);

export class Titles {
  constructor(camera, glowTex) {
    this.camera = camera;
    this.font = new FontLoader().parse(fontData);
    this.glowTex = glowTex;
    this.root = new THREE.Group();
    camera.add(this.root);
    this.items = [];
  }

  // glyphe extrudé à la taille 1, calculé une seule fois : profondeur et biseau sont proportionnels
  // à la taille, une mise à l'échelle redonne exactement la géométrie de TextGeometry
  glyph(ch) {
    const cache = this.glyphs || (this.glyphs = new Map());
    let e = cache.get(ch);
    if (e) return e;
    const data = this.font.data;
    const key = data.glyphs[ch] ? ch : '?';
    e = cache.get(key);
    if (!e) {
      const geo = new TextGeometry(key, {
        font: this.font, size: 1, depth: 0.32, curveSegments: 5,
        bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.035, bevelSegments: 3,
      });
      if (geo.attributes.position && geo.attributes.position.count) geo.computeBoundingBox();
      e = { geo, adv: (data.glyphs[key] ? data.glyphs[key].ha : 0) / data.resolution };
      cache.set(key, e);
    }
    cache.set(ch, e);
    return e;
  }

  // tous les glyphes de la police, préparés hors partie (sinon chaque titre coûtait 20 à 30 ms d'un coup)
  prewarm() { for (const ch of Object.keys(this.font.data.glyphs)) this.glyph(ch); }

  // assemble les glyphes en cache : quelques copies de tableaux au lieu d'une extrusion complète
  textGeometry(str, size) {
    const data = this.font.data;
    const lineH = (data.boundingBox.yMax - data.boundingBox.yMin + data.underlineThickness) / data.resolution;
    const parts = [];
    let x = 0, y = 0, n = 0;
    for (const ch of Array.from(str)) {
      if (ch === '\n') { x = 0; y -= lineH; continue; }
      const e = this.glyph(ch);
      // l'espace n'a aucun sommet : sa boîte vide (±infini) donnerait NaN au centrage
      if (e.geo.attributes.position && e.geo.attributes.position.count) { parts.push({ geo: e.geo, x, y }); n += e.geo.attributes.position.count; }
      x += e.adv;
    }
    // boîte englobante tirée de celles des glyphes : le titre est centré pendant la copie
    // (un translate() après coup renormalisait les 35 000 sommets : ~5 ms)
    const bb = new THREE.Box3();
    for (const p of parts) {
      const b = p.geo.boundingBox;
      bb.expandByPoint(new THREE.Vector3((b.min.x + p.x) * size, (b.min.y + p.y) * size, b.min.z * size));
      bb.expandByPoint(new THREE.Vector3((b.max.x + p.x) * size, (b.max.y + p.y) * size, b.max.z * size));
    }
    const c = parts.length ? bb.getCenter(new THREE.Vector3()) : new THREE.Vector3();
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    const out = new THREE.BufferGeometry();
    let v = 0;
    // faces (matériau 0) puis flancs (matériau 1) : deux groupes, donc deux appels de dessin par titre
    for (const mi of [0, 1]) {
      const start = v;
      for (const p of parts) {
        const g = p.geo, P = g.attributes.position.array, N = g.attributes.normal.array, U = g.attributes.uv.array;
        for (const gr of g.groups) {
          if ((gr.materialIndex || 0) !== mi) continue;
          for (let i = gr.start, e = gr.start + gr.count; i < e; i++, v++) {
            pos[v * 3] = (P[i * 3] + p.x) * size - c.x; pos[v * 3 + 1] = (P[i * 3 + 1] + p.y) * size - c.y; pos[v * 3 + 2] = P[i * 3 + 2] * size - c.z;
            nor[v * 3] = N[i * 3]; nor[v * 3 + 1] = N[i * 3 + 1]; nor[v * 3 + 2] = N[i * 3 + 2];
            uv[v * 2] = U[i * 2] * size; uv[v * 2 + 1] = U[i * 2 + 1] * size;
          }
        }
      }
      if (v > start) out.addGroup(start, v - start, mi);
    }
    out.setAttribute('position', new THREE.BufferAttribute(pos.subarray(0, v * 3), 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor.subarray(0, v * 3), 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv.subarray(0, v * 2), 2));
    if (parts.length) { out.boundingBox = bb.translate(c.negate()); out.boundingSphere = out.boundingBox.getBoundingSphere(new THREE.Sphere()); }
    return out;
  }

  text(str, size, faceMat, sideMat) {
    // les titres reviennent sans cesse (JACKPOT, FORGE…) : géométries gardées, 48 au plus
    const cache = this.texts || (this.texts = new Map()), key = `${size}|${str}`;
    let g = cache.get(key);
    if (g) cache.delete(key);                   // remis en tête (le plus récent)
    else {
      g = this.textGeometry(str, size);         // déjà centrée
      g.userData.cached = true;
      if (cache.size >= 48) { const [k0, g0] = cache.entries().next().value; cache.delete(k0); g0.dispose(); }
    }
    cache.set(key, g);
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox;
    const m = new THREE.Mesh(g, [faceMat, sideMat]);
    m.renderOrder = 1000;
    m.userData.w = bb.max.x - bb.min.x;
    return m;
  }

  show({ text, sub = '', color = '#ffd23f', big = false, small = false }) {
    text = String(text).toUpperCase().replace(/’/g, "'"); sub = String(sub).toUpperCase().replace(/’/g, "'");      // la police 3D n'a que des capitales
    // le titre précédent s'efface rapidement
    for (const it of this.items) it.t = Math.max(it.t, it.dur - 0.25);
    const col = new THREE.Color(color);
    const mk = (o) => new THREE.MeshStandardMaterial({ transparent: true, depthTest: false, depthWrite: false, ...o });
    const face = mk({ color: this.discret ? '#ffe7a6' : '#d2a850', metalness: 1, roughness: 0.45, emissive: col, emissiveIntensity: 0.3 });
    const side = mk({ color: '#a8701c', metalness: 1, roughness: 0.3, emissive: col, emissiveIntensity: 0.25 });
    const subFace = mk({ color: '#fff6dc', metalness: 0.6, roughness: 0.3, emissive: '#ffffff', emissiveIntensity: this.discret ? 0.35 : 0.12 });
    const size = big ? 4.6 : small ? 2.6 : 3.6;
    const g = new THREE.Group();
    const main = this.text(text, size, face, side);
    g.add(main);
    let subMesh = null;
    if (sub) {
      subMesh = this.text(sub, size * 0.36, subFace, side);
      subMesh.position.y = -size * 0.95;
      g.add(subMesh);
    }
    // halo et anneau
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: col.clone().multiplyScalar(0.9), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false }));
    halo.scale.set(main.userData.w * 1.5, size * 3.5, 1); halo.position.z = -3; halo.renderOrder = 999;
    g.add(halo);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.1), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false }));
    ring.renderOrder = 998; ring.position.z = -4;
    g.add(ring);
    // mise à l'échelle pour tenir dans l'écran
    const cam = this.camera;
    const visH = 2 * DIST * Math.tan((cam.fov * Math.PI) / 360);
    const visW = visH * cam.aspect;
    const fit = Math.min(1, (visW * 0.86) / main.userData.w, visH * 0.25 / size);
    g.userData.fit = fit;
    if (this.discret) g.userData.fit *= 0.72;
    g.position.set(0, visH * (this.discret ? 0.27 : 0.12), -DIST);
    this.root.add(g);
    this.items.push({ g, t: 0, dur: big ? 2.8 : small ? 1.6 : 2.2, mats: [face, side, subFace], halo, ring, main, subMesh });
  }

  update(dt) {
    for (const it of this.items) {
      it.t += dt;
      const { g, t, dur } = it;
      const fit = g.userData.fit;
      const kin = Math.min(1, t / 0.45);
      const out = Math.max(0, (t - (dur - 0.35)) / 0.35);
      const s = (kin < 1 ? Math.max(0.01, easeOutBack(kin)) : 1) * (1 + out * 0.35) * fit;
      g.scale.setScalar(s);
      g.rotation.y = (1 - kin) * 1.1 + Math.sin(t * 1.4) * 0.08 * kin;
      g.rotation.x = (1 - kin) * -0.4;
      const op = Math.min(1, kin * 1.5) * (1 - out);
      for (const m of it.mats) { m.opacity = op; }
      // reflet qui balaie les lettres
      it.mats[0].emissiveIntensity = (this.discret ? 0.45 : 0.26) + Math.max(0, Math.sin(t * 3.2 - 1)) * (this.discret ? 0.55 : 0.3);
      if (it.subMesh) it.subMesh.position.x = (1 - kin) * 12;
      it.halo.material.opacity = op * (this.discret ? 0.16 : 0.12); if (this.discret) it.mats[0].emissiveIntensity *= 0.45;
      const rk = Math.min(1, t / 0.9);
      it.ring.scale.setScalar(4 + rk * it.main.userData.w * 0.55);
      it.ring.material.opacity = (1 - rk) * (1 - rk) * 0.35;
    }
    for (const it of this.items.filter((i) => i.t >= i.dur)) {
      this.root.remove(it.g);
      it.g.traverse((o) => { if (o.geometry && !o.geometry.userData.cached) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach((m) => m.dispose()); });
    }
    this.items = this.items.filter((i) => i.t < i.dur);
  }
}
