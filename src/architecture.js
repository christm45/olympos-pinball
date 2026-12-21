// Architecture grecque détaillée : temples polychromes (colonnes doriques cannelées, frise de
// triglyphes et métopes, fronton sculpté peint, toit de tuiles, acrotères, portes de bronze, braseros)
// et habillage des rampes (sol décoré, frises, LED, fronton d'entrée).
// Tout est dessiné par le code ; les colonnes sont instanciées (un seul appel de dessin).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { drawIcon } from './art.js';

const cache = {};
function canvas(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function rnd(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// ── grecque (méandre) sur une bande ──
export function meander(c, x, y, len, th, color, flip = false) {
  c.save(); c.strokeStyle = color; c.lineWidth = th * 0.14; c.lineCap = 'square';
  const u = th;
  for (let k = 0; k * u < len; k++) {
    const ox = x + k * u, s = flip ? -1 : 1, oy = y;
    c.beginPath();
    c.moveTo(ox, oy + th * 0.85); c.lineTo(ox, oy + th * 0.15); c.lineTo(ox + u * 0.78, oy + th * 0.15);
    c.lineTo(ox + u * 0.78, oy + th * 0.7); c.lineTo(ox + u * 0.36, oy + th * 0.7); c.lineTo(ox + u * 0.36, oy + th * 0.42);
    c.stroke();
    c.beginPath(); c.moveTo(ox, oy + th * 0.85); c.lineTo(ox + u, oy + th * 0.85); c.stroke();
    void s;
  }
  c.restore();
}

// ── cannelures (carte de relief des colonnes) ──
function fluteTex() {
  return cache.flute || (cache.flute = (() => {
    const t = canvas(256, 16, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, w / 20, 0);
      g.addColorStop(0, '#fff'); g.addColorStop(0.15, '#888'); g.addColorStop(0.5, '#222'); g.addColorStop(0.85, '#888'); g.addColorStop(1, '#fff');
      for (let k = 0; k < 20; k++) { c.save(); c.translate((k * w) / 20, 0); c.fillStyle = g; c.fillRect(0, 0, w / 20, h); c.restore(); }
    });
    t.colorSpace = THREE.NoColorSpace; t.wrapS = THREE.RepeatWrapping;
    return t;
  })());
}

// ── frise : architrave à gouttes, triglyphes bleus, métopes rouges à figures dorées ──
function friezeTex(accent, seed = 3) {
  const key = 'frieze' + accent;
  return cache[key] || (cache[key] = canvas(1024, 192, (c, w, h) => {
    const R = rnd(seed);
    c.fillStyle = '#e9dfca'; c.fillRect(0, 0, w, h);
    // corniche à denticules
    c.fillStyle = '#c8a24a'; c.fillRect(0, 0, w, h * 0.12);
    c.fillStyle = '#7a5a1c'; for (let x = 0; x < w; x += 16) c.fillRect(x + 3, h * 0.12, 9, h * 0.06);
    const y0 = h * 0.2, y1 = h * 0.78, n = 8, cw = w / n;
    const gods = ['zeus', 'poseidon', 'athena', 'ares', 'apollon', 'hermes', 'hades'];
    for (let i = 0; i < n; i++) {
      const x = i * cw;
      // triglyphe
      c.fillStyle = '#1d3f8a'; c.fillRect(x, y0, cw * 0.32, y1 - y0);
      c.fillStyle = '#0d2256'; for (const f of [0.08, 0.19]) c.fillRect(x + cw * f, y0 + 4, cw * 0.05, y1 - y0 - 8);
      c.fillStyle = '#c8a24a'; c.fillRect(x, y0, cw * 0.32, 5);
      // métope
      const mx = x + cw * 0.32, mw = cw * 0.68;
      const gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#9c2418'); gr.addColorStop(1, '#5e120b');
      c.fillStyle = gr; c.fillRect(mx, y0, mw, y1 - y0);
      c.save(); c.translate(mx + mw / 2, (y0 + y1) / 2); const s = (y1 - y0) * 0.75; c.scale(s, s);
      c.fillStyle = '#f2c95a'; c.strokeStyle = '#f2c95a'; c.shadowColor = '#000'; c.shadowBlur = 4;
      drawIcon(c, gods[Math.floor(R() * gods.length)]);
      c.restore();
    }
    // architrave et gouttes
    c.fillStyle = '#d9ccb0'; c.fillRect(0, y1, w, h - y1);
    c.fillStyle = '#b8a888'; c.fillRect(0, y1, w, 4);
    meander(c, 0, y1 + 8, w, h - y1 - 12, accent);
  }));
}

// ── fronton : tympan bleu, figures sculptées dorées ──
function pedimentTex(accent, center = 'zeus') {
  const key = 'ped' + accent + center;
  return cache[key] || (cache[key] = canvas(1024, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a4fa8'); g.addColorStop(1, '#16306e');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f3d27a'; c.strokeStyle = '#f3d27a'; c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 6; c.shadowOffsetY = 3;
    // figure centrale
    c.save(); c.translate(w / 2, h * 0.58); c.scale(h * 0.62, h * 0.62); drawIcon(c, center); c.restore();
    // personnages de part et d'autre, de plus en plus couchés vers les angles
    const fig = (x, s, lean) => {
      c.save(); c.translate(x, h * 0.97); c.rotate(lean); c.scale(s, s);
      c.beginPath(); c.arc(0, -0.86, 0.11, 0, Math.PI * 2); c.fill();            // tête
      c.beginPath(); c.moveTo(-0.16, -0.72); c.lineTo(0.16, -0.72); c.lineTo(0.24, -0.1); c.lineTo(0.32, 0); c.lineTo(-0.32, 0); c.lineTo(-0.24, -0.1); c.closePath(); c.fill();
      c.lineWidth = 0.07; c.beginPath(); c.moveTo(0.12, -0.66); c.lineTo(0.42, -0.95); c.stroke();     // bras levé
      c.restore();
    };
    for (const s of [-1, 1]) {
      fig(w / 2 + s * w * 0.13, h * 0.62, s * 0.05);
      fig(w / 2 + s * w * 0.22, h * 0.48, s * 0.25);
      fig(w / 2 + s * w * 0.3, h * 0.36, s * 0.6);
      fig(w / 2 + s * w * 0.38, h * 0.24, s * 1.1);
    }
    c.shadowBlur = 0;
    c.strokeStyle = accent; c.lineWidth = 8; c.strokeRect(0, 0, w, h);
  }));
}

// ── tuiles de terre cuite ──
function roofTex() {
  return cache.roof || (cache.roof = (() => {
    const t = canvas(256, 256, (c, w, h) => {
      const R = rnd(11);
      for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) {
        const o = (y / 32) % 2 ? 16 : 0;
        const l = 38 + R() * 14;
        c.fillStyle = `hsl(14, 62%, ${l}%)`; c.fillRect(x + o, y, 30, 30);
        const g = c.createLinearGradient(x + o, 0, x + o + 30, 0); g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(0.5, 'rgba(255,220,180,0.15)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
        c.fillStyle = g; c.fillRect(x + o, y, 30, 30);
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  })());
}

// ── porte de bronze entrouverte (couleur + lumière) ──
function doorTex(accent) {
  const key = 'door' + accent;
  return cache[key] || (cache[key] = canvas(256, 256, (c, w, h) => {
    c.fillStyle = '#3b2210'; c.fillRect(0, 0, w, h);
    const dx = w * 0.28, dw = w * 0.44, dy = h * 0.2;
    // lueur intérieure
    const g = c.createLinearGradient(0, dy, 0, h); g.addColorStop(0, accent); g.addColorStop(1, '#fff3c0');
    c.fillStyle = g; c.fillRect(dx, dy, dw, h - dy);
    // battants de bronze cloutés
    for (const [x, ww] of [[dx, dw * 0.36], [dx + dw * 0.64, dw * 0.36]]) {
      c.fillStyle = '#8a5a24'; c.fillRect(x, dy, ww, h - dy);
      c.fillStyle = '#c99a4a';
      for (let yy = dy + 12; yy < h; yy += 22) for (let xx = x + 8; xx < x + ww - 4; xx += 14) { c.beginPath(); c.arc(xx, yy, 2.6, 0, Math.PI * 2); c.fill(); }
      c.strokeStyle = '#5a3812'; c.lineWidth = 3; c.strokeRect(x + 3, dy + 3, ww - 6, h - dy - 6);
    }
    c.strokeStyle = '#c8a24a'; c.lineWidth = 6; c.strokeRect(dx - 3, dy - 3, dw + 6, h - dy + 6);
  }));
}
function doorEmissive(accent) {
  const key = 'doorE' + accent;
  return cache[key] || (cache[key] = canvas(256, 256, (c, w, h) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    const dx = w * 0.28, dw = w * 0.44, dy = h * 0.2;
    c.fillStyle = accent; c.fillRect(dx + dw * 0.36, dy, dw * 0.28, h - dy);
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(dx, dy, dw, h - dy);
  }));
}

// ── flamme (sprite) ──
export function flameTex() {
  return cache.flame || (cache.flame = canvas(64, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h * 0.72, 2, w / 2, h * 0.6, h * 0.55);
    g.addColorStop(0, 'rgba(255,250,210,1)'); g.addColorStop(0.25, 'rgba(255,190,70,0.9)'); g.addColorStop(0.6, 'rgba(255,80,20,0.35)'); g.addColorStop(1, 'rgba(120,20,0,0)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(w / 2, 0); c.bezierCurveTo(w * 0.95, h * 0.45, w * 0.95, h, w / 2, h); c.bezierCurveTo(w * 0.05, h, w * 0.05, h * 0.45, w / 2, 0); c.fill();
  }));
}

// ── colonne dorique : base, fût cannelé galbé, échine, abaque (une seule géométrie) ──
function columnGeometry(r, hgt) {
  const parts = [];
  const base = new THREE.CylinderGeometry(r * 1.25, r * 1.32, r * 0.35, 20); base.translate(0, r * 0.175, 0); parts.push(base);
  const torus = new THREE.TorusGeometry(r * 1.08, r * 0.12, 6, 20); torus.rotateX(Math.PI / 2); torus.translate(0, r * 0.4, 0); parts.push(torus);
  // fût galbé (entasis)
  const pts = [];
  for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push(new THREE.Vector2(r * (1 - 0.18 * u + 0.05 * Math.sin(u * Math.PI)), r * 0.45 + u * (hgt - r * 1.35))); }
  const shaft = new THREE.LatheGeometry(pts, 20); parts.push(shaft);
  const ech = new THREE.CylinderGeometry(r * 1.2, r * 0.82, r * 0.42, 20); ech.translate(0, hgt - r * 0.9 + r * 0.21, 0); parts.push(ech);
  const ring = new THREE.TorusGeometry(r * 0.84, r * 0.06, 5, 20); ring.rotateX(Math.PI / 2); ring.translate(0, hgt - r * 0.92, 0); parts.push(ring);
  const aba = new THREE.BoxGeometry(r * 2.6, r * 0.48, r * 2.6); aba.translate(0, hgt - r * 0.24, 0); parts.push(aba);
  const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)), false);
  g.computeVertexNormals();
  return g;
}

// ── triangle avec UV normalisées ──
function triGeometry(w, h) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, h, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 1], 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  return g;
}

// ── palmette d'acrotère ──
function palmette(size, mat) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  for (let k = 0; k <= 8; k++) {
    const a = Math.PI * (0.1 + 0.8 * (k / 8)), r = size * (k % 2 ? 0.75 : 1);
    s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: size * 0.12, bevelEnabled: false });
  g.translate(0, 0, -size * 0.06);
  return new THREE.Mesh(g, mat);
}

// ───────────────────────── temple ─────────────────────────
// w : largeur ; renvoie { g, cella, top, fires: [sprites], update(t) }
export function templeDeluxe(M, w, cols = 6, depthCols = 4, accent = '#ffb347', opts = {}) {
  const g = new THREE.Group();
  const d = w * 0.62, colH = w * 0.42, colR = w * 0.034;
  // crépis (3 marches)
  let y = 0;
  for (let k = 0; k < 3; k++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6 - k * 0.3, w * 0.026, d + 0.6 - k * 0.3), M.marble);
    s.position.y = y + w * 0.013; y += w * 0.026; s.receiveShadow = true; g.add(s);
  }
  // colonnes instanciées
  const colMat = M.marble.clone();
  colMat.bumpMap = fluteTex(); colMat.bumpScale = 1.6;
  const geo = columnGeometry(colR, colH);
  const spots = [];
  for (let i = 0; i < cols; i++) {
    const x = -w / 2 + 0.4 + (i * (w - 0.8)) / (cols - 1);
    spots.push([x, d / 2 - 0.35], [x, -d / 2 + 0.35]);
  }
  for (let j = 1; j < depthCols - 1; j++) {
    const z = d / 2 - 0.35 - (j * (d - 0.7)) / (depthCols - 1);
    spots.push([-w / 2 + 0.4, z], [w / 2 - 0.4, z]);
  }
  const inst = new THREE.InstancedMesh(geo, colMat, spots.length);
  const m4 = new THREE.Matrix4();
  spots.forEach(([x, z], i) => { m4.makeTranslation(x, y, z); inst.setMatrixAt(i, m4); });
  inst.castShadow = true; inst.receiveShadow = true;
  g.add(inst);
  // cella : murs de marbre, portes de bronze entrouvertes en façade
  const cw = w * 0.58, cd = d * 0.55, ch = colH * 0.96;
  const doorMat = new THREE.MeshStandardMaterial({ map: doorTex(accent), emissive: '#ffffff', emissiveMap: doorEmissive(accent), emissiveIntensity: 0.9, roughness: 0.5, metalness: 0.4 });
  const wallMat = M.marble;
  const cella = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), [wallMat, wallMat, wallMat, wallMat, doorMat, wallMat]);
  cella.position.y = y + ch / 2; g.add(cella);
  y += colH;
  // entablement : architrave + frise peinte (texture répétée selon la largeur)
  const fr = friezeTex(accent, opts.seed || 3).clone(); fr.needsUpdate = true; fr.wrapS = THREE.RepeatWrapping; fr.repeat.x = Math.max(1, Math.round(cols / 4));
  const frD = fr.clone(); frD.needsUpdate = true; frD.repeat.x = Math.max(1, Math.round(depthCols / 4));
  const eh = w * 0.11;
  const fm = new THREE.MeshStandardMaterial({ map: fr, roughness: 0.6 });
  const fmD = new THREE.MeshStandardMaterial({ map: frD, roughness: 0.6 });
  const ent = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, eh, d + 0.25), [fmD, fmD, M.marble, M.marble, fm, fm]);
  ent.position.y = y + eh / 2; ent.castShadow = true; g.add(ent);
  y += eh;
  // corniche dorée
  const corn = new THREE.Mesh(new THREE.BoxGeometry(w + 0.55, w * 0.018, d + 0.55), M.gold);
  corn.position.y = y + w * 0.009; g.add(corn);
  y += w * 0.018;
  // frontons peints (avant et arrière) + rampants
  const ph = w * 0.17, pw = w + 0.4;
  const pedMat = new THREE.MeshStandardMaterial({ map: pedimentTex(accent, opts.god || 'zeus'), roughness: 0.55, emissive: '#ffffff', emissiveMap: pedimentTex(accent, opts.god || 'zeus'), emissiveIntensity: 0.12 });
  for (const s of [1, -1]) {
    const tri = new THREE.Mesh(triGeometry(pw * 0.94, ph * 0.86), pedMat);
    tri.position.set(0, y + ph * 0.04, s * (d / 2 + 0.05));
    if (s < 0) tri.rotation.y = Math.PI;
    g.add(tri);
    // rampants (moulures dorées)
    for (const side of [-1, 1]) {
      const len = Math.hypot(pw / 2, ph);
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, w * 0.02, 0.18), M.gold);
      m.position.set(side * pw / 4, y + ph / 2, s * (d / 2 + 0.12));
      m.rotation.z = -side * Math.atan2(ph, pw / 2);
      g.add(m);
    }
  }
  // toit de tuiles
  const rt = roofTex().clone(); rt.needsUpdate = true; rt.repeat.set(d / 1.6, Math.hypot(pw / 2, ph) / 1.6);
  const roofMat = new THREE.MeshStandardMaterial({ map: rt, roughness: 0.75 });
  const slope = Math.hypot(pw / 2, ph);
  for (const side of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(d + 0.5, slope), roofMat);
    r.rotation.order = 'YXZ';
    r.rotation.y = Math.PI / 2 * side;
    r.rotation.x = -(Math.PI / 2 - Math.atan2(ph, pw / 2));
    r.position.set(side * pw / 4, y + ph / 2 + 0.05, 0);
    r.castShadow = true;
    g.add(r);
  }
  // fond plein derrière les frontons
  const fill = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-pw / 2, 0), new THREE.Vector2(pw / 2, 0), new THREE.Vector2(0, ph)]), { depth: d, bevelEnabled: false }), M.marble);
  fill.position.set(0, y, -d / 2); g.add(fill);
  // acrotères
  const acro = [[0, y + ph, 0.9], [-pw / 2, y, 0.6], [pw / 2, y, 0.6]];
  for (const s of [1, -1]) for (const [x, yy, k] of acro) {
    const p = palmette(w * 0.06 * k, M.gold);
    p.position.set(x, yy, s * (d / 2 + 0.1));
    g.add(p);
  }
  const top = y + ph;
  // braseros devant les marches
  const fires = [];
  if (opts.braziers !== false) {
    const fmat = new THREE.SpriteMaterial({ map: flameTex(), color: new THREE.Color(accent).lerp(new THREE.Color('#ffb347'), 0.5).multiplyScalar(1.3), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
    for (const s of [-1, 1]) {
      const tri = new THREE.Group();
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(w * 0.045, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.gold);
      bowl.position.y = w * 0.1;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.006, w * 0.01, w * 0.1, 6), M.gold);
      leg.position.y = w * 0.05;
      tri.add(bowl, leg);
      tri.position.set(s * (w / 2 + 0.2), 0, d / 2 + 0.9);
      const f = new THREE.Sprite(fmat.clone());
      f.scale.set(w * 0.08, w * 0.15, 1);
      f.position.set(0, w * 0.1 + w * 0.07, 0);
      tri.add(f);
      g.add(tri);
      fires.push(f);
    }
  }
  const update = (t, boost = 0) => {
    fires.forEach((f, i) => {
      const k = 1 + 0.18 * Math.sin(t * 13 + i * 2) + 0.1 * Math.sin(t * 29 + i) + boost * 0.6;
      f.scale.set(w * 0.08 * (0.9 + 0.1 * Math.sin(t * 17 + i)), w * 0.15 * k, 1);
      f.material.opacity = 0.75 + 0.25 * Math.sin(t * 21 + i * 3);
    });
    doorMat.emissiveIntensity = 0.8 + 0.15 * Math.sin(t * 2.3) + boost * 2;
  };
  return { g, cella: { material: doorMat }, top, fires, update };
}

// ───────────────────────── habillage des rampes ─────────────────────────
// sol : plastique teinté, chevrons, frise grecque sur les bords, nom grec
export function rampFloorTex(color, greek) {
  const key = 'rf' + color;
  return cache[key] || (cache[key] = (() => {
    const t = canvas(128, 1024, (c, w, h) => {
      const col = new THREE.Color(color);
      const css = (a, k = 1) => `rgba(${Math.round(col.r * 255 * k)},${Math.round(col.g * 255 * k)},${Math.round(col.b * 255 * k)},${a})`;
      c.fillStyle = css(0.55, 0.6); c.fillRect(0, 0, w, h);
      // bords dorés + grecque
      c.fillStyle = 'rgba(242,201,90,0.95)'; c.fillRect(0, 0, 10, h); c.fillRect(w - 10, 0, 10, h);
      c.save(); c.translate(w - 10, 0); c.rotate(Math.PI / 2); meander(c, 0, 0, h, 10, '#7a5a1c'); c.restore();
      c.save(); c.translate(10, h); c.rotate(-Math.PI / 2); meander(c, 0, 0, h, 10, '#7a5a1c'); c.restore();
      // chevrons (pointent vers le haut de la rampe = v croissant = haut du canvas inversé)
      for (let y = 40; y < h; y += 90) {
        c.fillStyle = css(0.95, 1.6);
        c.beginPath(); c.moveTo(w * 0.22, y + 26); c.lineTo(w / 2, y); c.lineTo(w * 0.78, y + 26); c.lineTo(w * 0.78, y + 40); c.lineTo(w / 2, y + 14); c.lineTo(w * 0.22, y + 40); c.closePath(); c.fill();
      }
      // nom grec vertical
      c.save(); c.translate(w / 2, h * 0.5); c.rotate(-Math.PI / 2);
      c.font = 'bold 34px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = 'rgba(255,240,200,0.9)'; c.fillText(greek, 0, 0); c.restore();
    });
    t.wrapT = THREE.RepeatWrapping;
    return t;
  })());
}
// parois : verre teinté, frise en haut, filet doré en bas
export function rampWallTex(color) {
  const key = 'rw' + color;
  return cache[key] || (cache[key] = (() => {
    const t = canvas(512, 64, (c, w, h) => {
      const col = new THREE.Color(color);
      c.fillStyle = `rgba(${col.r * 255 | 0},${col.g * 255 | 0},${col.b * 255 | 0},0.2)`; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(20,12,4,0.85)'; c.fillRect(0, 0, w, h * 0.3);
      meander(c, 0, 1, w, h * 0.28, '#f2c95a');
      c.fillStyle = 'rgba(242,201,90,0.9)'; c.fillRect(0, h - 4, w, 4);
    });
    t.wrapS = THREE.RepeatWrapping;
    return t;
  })());
}
// fronton d'entrée de rampe
export function rampSignTex(god, name, greek, color) {
  return canvas(512, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#20140a'); g.addColorStop(1, '#0a0604');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, h); c.lineTo(0, h * 0.38); c.lineTo(w / 2, 0); c.lineTo(w, h * 0.38); c.lineTo(w, h); c.closePath(); c.fill();
    c.strokeStyle = '#f2c95a'; c.lineWidth = 10; c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(14, h - 14); c.lineTo(14, h * 0.4); c.lineTo(w / 2, 18); c.lineTo(w - 14, h * 0.4); c.lineTo(w - 14, h - 14); c.closePath(); c.stroke();
    c.save(); c.translate(w / 2, h * 0.4); c.scale(h * 0.34, h * 0.34); c.fillStyle = color; c.strokeStyle = color; c.shadowColor = color; c.shadowBlur = 10; drawIcon(c, god); c.restore();
    c.font = 'bold 56px Georgia, serif'; c.textAlign = 'center'; c.fillStyle = '#f2c95a'; c.shadowColor = '#000'; c.shadowBlur = 6;
    c.fillText(greek, w / 2, h * 0.86);
    void name;
  });
}
export { columnGeometry, fluteTex };
