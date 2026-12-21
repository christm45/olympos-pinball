// Décors 3D animés (« toys ») : diorama du mont Olympe, temple d'Arès, trident, caducée,
// bouclier d'Athéna, soleil d'Apollon, portail d'Hadès, tunnel de verre, shaders d'eau et de vortex.
import * as THREE from 'three';
import { iconCanvas } from './art.js';
import { templeDeluxe } from './architecture.js';
import { R } from './table.js';

// ───────────────────────── shaders ─────────────────────────
export function vortexMaterial(color = '#b45cff', strength = 1) {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, color: { value: new THREE.Color(color) }, strength: { value: strength } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float time; uniform vec3 color; uniform float strength; varying vec2 vUv;
      void main(){
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p); if (r > 1.0) discard;
        float a = atan(p.y, p.x);
        float s = sin(a * 5.0 + log(r + 0.02) * 7.0 - time * 4.0);
        float s2 = sin(a * 3.0 - log(r + 0.02) * 4.0 + time * 2.3);
        float v = smoothstep(0.1, 1.0, s * 0.5 + 0.5) * 0.7 + smoothstep(0.3, 1.0, s2 * 0.5 + 0.5) * 0.4;
        float core = exp(-r * 3.5) * 1.6;
        float edge = smoothstep(1.0, 0.75, r);
        vec3 c = color * (v * (1.0 - r) * 1.6 + core) + vec3(1.0, 0.85, 1.0) * core * 0.4;
        gl_FragColor = vec4(c * strength * edge, edge);
      }`,
  });
}

export function waterMaterial(color = '#2fd5ff') {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, color: { value: new THREE.Color(color) }, boost: { value: 0 } },
    transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float time; uniform vec3 color; uniform float boost; varying vec2 vUv;
      void main(){
        vec2 p = vUv * 2.0 - 1.0; float r = length(p); if (r > 1.0) discard;
        float a = atan(p.y, p.x);
        float w = sin(r * 22.0 - time * 5.0) * 0.5 + 0.5;
        float sw = sin(a * 4.0 + r * 9.0 - time * 3.0) * 0.5 + 0.5;
        float caust = pow(w * sw, 3.0);
        vec3 c = mix(color * 0.25, color, 0.4 + 0.6 * w) + vec3(0.8, 1.0, 1.0) * caust * (0.8 + boost * 2.0);
        gl_FragColor = vec4(c * (1.0 + boost * 2.0), 0.85 * smoothstep(1.0, 0.85, r));
      }`,
  });
}

// texture de nuage douce
function cloudTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const c = cv.getContext('2d');
  for (let i = 0; i < 18; i++) {
    const x = 60 + Math.random() * 136, y = 90 + Math.random() * 80, r = 30 + Math.random() * 50;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function rayTexture(n = 24) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512;
  const c = cv.getContext('2d');
  c.translate(256, 256);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const g = c.createLinearGradient(0, 0, Math.cos(a) * 256, Math.sin(a) * 256);
    g.addColorStop(0.25, 'rgba(255,220,140,0.9)'); g.addColorStop(1, 'rgba(255,160,40,0)');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, 0);
    c.lineTo(Math.cos(a - 0.05) * 256, Math.sin(a - 0.05) * 256);
    c.lineTo(Math.cos(a + 0.05) * 256, Math.sin(a + 0.05) * 256); c.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const shadowAll = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });

// petit temple grec générique (largeur ≈ w)
export function greekTemple(M, w, cols = 6, depthCols = 4, accent) {
  const g = new THREE.Group();
  const d = w * 0.62, colH = w * 0.42, colR = w * 0.033;
  let y = 0;
  for (let k = 0; k < 3; k++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5 - k * 0.25, w * 0.025, d + 0.5 - k * 0.25), M.marble);
    s.position.y = y + w * 0.0125; y += w * 0.025; g.add(s);
  }
  const colGeo = new THREE.CylinderGeometry(colR * 0.85, colR, colH, 14);
  const capGeo = new THREE.BoxGeometry(colR * 3, colR * 0.8, colR * 3);
  const addCol = (x, z) => {
    const c = new THREE.Mesh(colGeo, M.marble); c.position.set(x, y + colH / 2, z); g.add(c);
    const cp = new THREE.Mesh(capGeo, M.marble); cp.position.set(x, y + colH + colR * 0.4, z); g.add(cp);
  };
  for (let i = 0; i < cols; i++) {
    const x = -w / 2 + 0.35 + (i * (w - 0.7)) / (cols - 1);
    addCol(x, d / 2 - 0.3); addCol(x, -d / 2 + 0.3);
  }
  for (let j = 1; j < depthCols - 1; j++) {
    const z = d / 2 - 0.3 - (j * (d - 0.6)) / (depthCols - 1);
    addCol(-w / 2 + 0.35, z); addCol(w / 2 - 0.35, z);
  }
  // cella lumineuse
  const cella = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, colH * 0.95, d * 0.55), new THREE.MeshStandardMaterial({ color: '#2a1606', emissive: accent || '#ffb347', emissiveIntensity: 0.6, roughness: 0.8 }));
  cella.position.y = y + colH * 0.475; g.add(cella);
  y += colH + colR * 0.8;
  const ent = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, w * 0.05, d + 0.2), M.marble);
  ent.position.y = y + w * 0.025; g.add(ent);
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, w * 0.018, d + 0.22), M.gold);
  frieze.position.y = y + w * 0.035; g.add(frieze);
  y += w * 0.05;
  const tri = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.15, 0), new THREE.Vector2(w / 2 + 0.15, 0), new THREE.Vector2(0, w * 0.16)]);
  const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: d + 0.2, bevelEnabled: false }), M.marble);
  ped.position.set(0, y, -(d + 0.2) / 2); g.add(ped);
  shadowAll(g);
  return { g, cella, top: y + w * 0.16 };
}

// éclair de Zeus en volume
export function boltMesh(size, mat) {
  const s = new THREE.Shape();
  const P = [[0.12, -0.5], [-0.26, 0.06], [-0.02, 0.06], [-0.16, 0.5], [0.28, -0.12], [0.04, -0.12], [0.22, -0.5]];
  P.forEach(([x, y], i) => (i ? s.lineTo(x * size, -y * size) : s.moveTo(x * size, -y * size)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: size * 0.08, bevelEnabled: true, bevelSize: size * 0.02, bevelThickness: size * 0.02, bevelSegments: 2 });
  g.center();
  return new THREE.Mesh(g, mat);
}

// ───────────────────────── installation de tous les décors ─────────────────────────
export function buildToys(view) {
  const { M } = view;
  const T = view.table;
  const v3 = view.v3;
  const out = { anim: [] };

  // ── diorama : mont Olympe ──
  {
    const CX = 26, CY = 116, RX = 19.5, RY = 9.5, H = 17;
    const rings = 30, segs = 72;
    const pos = [], col = [], idx = [];
    const noise = (a, r) => Math.sin(a * 5 + r * 4) * 0.08 + Math.sin(a * 13 + 1.3) * 0.05 * r + Math.sin(a * 23 + r * 9) * 0.03;
    const cRock = new THREE.Color('#2e3557'), cRock2 = new THREE.Color('#6b7190'), cSnow = new THREE.Color('#e9efff');
    for (let i = 0; i <= rings; i++) {
      const r = i / rings;
      for (let j = 0; j < segs; j++) {
        const a = (j / segs) * Math.PI * 2;
        let h = H * Math.pow(Math.max(0, 1 - r), 1.35) * (1 + noise(a, r));
        if (r < 0.13) h = H * Math.pow(0.87, 1.35);
        if (i === rings) h = -0.5;
        const p = v3(CX + Math.cos(a) * RX * r, CY + Math.sin(a) * RY * r, h);
        pos.push(p.x, p.y, p.z);
        const c = cRock.clone().lerp(cRock2, Math.min(1, h / 10));
        if (h > 10.5 + Math.sin(a * 7) * 1.2) c.lerp(cSnow, 0.85);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) {
      const a = i * segs + j, b = i * segs + ((j + 1) % segs), c = (i + 1) * segs + j, d = (i + 1) * segs + ((j + 1) % segs);
      idx.push(a, c, b, b, c, d);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const mountain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true }));
    mountain.castShadow = true; mountain.receiveShadow = true;
    T.add(mountain);
    // Parthénon au sommet
    const top = H * Math.pow(0.87, 1.35);
    const temple = templeDeluxe(M, 7.5, 8, 5, '#ffcf7a', { god: 'zeus', seed: 5 });
    temple.g.position.copy(v3(CX, CY, top));
    T.add(temple.g);
    const templeLight = new THREE.PointLight('#ffcf7a', 25, 0, 1.6);
    templeLight.position.copy(v3(CX, CY - 3, top + 2)); T.add(templeLight);
    // éclair flottant
    const boltMat = new THREE.MeshStandardMaterial({ color: '#ffd36a', metalness: 1, roughness: 0.25, emissive: '#ffb020', emissiveIntensity: 1.2 });
    const bolt = boltMesh(8, boltMat);
    bolt.position.copy(v3(CX, CY, top + 13));
    bolt.castShadow = true;
    T.add(bolt);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: view.glowTex, color: new THREE.Color('#ffb020').multiplyScalar(1.6), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    halo.scale.setScalar(16); halo.position.copy(bolt.position); T.add(halo);
    out.bolt = { mesh: bolt, mat: boltMat, halo, flash: 0 };
    out.templeLight = templeLight; out.temple = temple;
    out.boltTip = () => bolt.getWorldPosition(new THREE.Vector3());
    // nuages
    const ct = cloudTexture();
    const clouds = [];
    for (let i = 0; i < 12; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, color: '#b9c6ff', transparent: true, opacity: 0.55, depthWrite: false }));
      const sc = 9 + Math.random() * 9;
      s.scale.set(sc * 1.6, sc, 1);
      s.userData = { x: Math.random() * 70 - 9, y: 108 + Math.random() * 14, h: 4 + Math.random() * 9, sp: 0.6 + Math.random() * 1.2 };
      T.add(s); clouds.push(s);
    }
    out.clouds = clouds;
    // soleil d'Apollon
    const sunMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb347').multiplyScalar(2.2) });
    const sun = new THREE.Mesh(new THREE.CircleGeometry(3.2, 48), sunMat);
    sun.position.copy(v3(11, 126.5, 23.8));
    const rays = new THREE.Mesh(new THREE.PlaneGeometry(17, 17), new THREE.MeshBasicMaterial({ map: rayTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: new THREE.Color(1.4, 1.2, 1) }));
    rays.position.copy(sun.position).add(new THREE.Vector3(0, 0, 0.1));
    T.add(sun, rays);
    out.sun = { sun, rays, sunMat, flash: 0 };
  }

  // ── temple d'Arès (derrière les cibles centrales) ──
  {
    const t = templeDeluxe({ ...M, marble: M.redMarble }, 10.2, 5, 3, '#ff3b2f', { god: 'ares', seed: 9, braziers: false });
    t.g.position.copy(v3(23.5, 64.3, 0));
    t.g.scale.set(1, 0.72, 0.72);
    T.add(t.g);
    const em = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), new THREE.MeshStandardMaterial({ map: view.makeTex(iconCanvas('ares', 128, '#ffd0a0', '#3a0805')), emissive: '#ff5030', emissiveIntensity: 0.5, roughness: 0.4 }));
    em.position.copy(v3(23.5, 62.0, 5.25)); em.rotation.x = -0.15;
    T.add(em);
    out.ares = { cella: t.cella, em, flash: 0, temple: t };
  }

  // ── tunnel de verre d'Hadès ──
  {
    const td = view.world.tunnelDef;
    const S = td.samples;
    const [h0, h1] = td.hidden;
    const pieces = [S.filter((q) => q.s <= h0 && q.h > 2.9), S.filter((q) => q.s >= h1 && q.h > 2.6)];
    const glass = new THREE.MeshPhysicalMaterial({ color: '#d8b8ff', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28, emissive: '#7a2cff', emissiveIntensity: 0.15, side: THREE.DoubleSide, depthWrite: false, clearcoat: 1, envMapIntensity: 1.2 });
    out.tunnelGlass = glass;
    for (const part of pieces) {
      const pts = part.map((q) => v3(q.x, q.y, q.h));
      const curve = new THREE.CatmullRomCurve3(pts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, pts.length * 2, R + 0.4, 16, false), glass);
      tube.renderOrder = 2;
      T.add(tube);
      // colliers dorés et supports
      const len = curve.getLength();
      for (let d = 1; d < len; d += 5) {
        const t = d / len, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.45, 0.13, 8, 24), M.gold);
        ring.position.copy(p); ring.lookAt(p.clone().add(tan));
        T.add(ring);
        if (Math.round(d / 5) % 3 === 0 && p.y > 4) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, p.y - (R + 0.4), 8), M.chrome);
          post.position.set(p.x, (p.y - (R + 0.4)) / 2, p.z);
          T.add(post);
        }
      }
    }
    // portails de pierre à l'entrée et à la sortie de la montagne
    const portals = [];
    for (const s of [h0, h1]) {
      const i = S.findIndex((q) => q.s >= s);
      const q = S[i], a = S[Math.max(0, i - 2)], b = S[Math.min(S.length - 1, i + 2)];
      const p = v3(q.x, q.y, q.h), dir = v3(b.x, b.y, b.h).sub(v3(a.x, a.y, a.h)).normalize();
      const arch = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.55, 10, 32), M.obsidian);
      arch.position.copy(p); arch.lookAt(p.clone().add(dir));
      const disc = new THREE.Mesh(new THREE.CircleGeometry(2.1, 40), vortexMaterial('#b45cff', 0.9));
      disc.position.copy(p).addScaledVector(dir, s === h0 ? 0.3 : -0.3); disc.lookAt(p.clone().add(dir));
      T.add(arch, disc);
      portals.push(disc);
    }
    out.portals = portals;
  }

  // ── portail d'Hadès : arche d'obsidienne, vortex, braseros ──
  {
    const s = view.T.scoop;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.42, 12, 40, Math.PI), M.obsidian);
    const ap = v3(s.x + 0.9, s.y + 0.9, 0.2);
    arch.position.copy(ap); arch.rotation.y = Math.PI / 4 + Math.PI / 2; arch.scale.set(1, 0.95, 1);
    arch.castShadow = true;
    const vort = new THREE.Mesh(new THREE.CircleGeometry(2.75, 48, 0, Math.PI), vortexMaterial('#9a3cff', 1));
    vort.position.copy(ap); vort.rotation.copy(arch.rotation); vort.scale.copy(arch.scale);
    // le shader utilise des UV de disque complet : on recentre
    vort.geometry = new THREE.CircleGeometry(2.75, 48, 0, Math.PI);
    T.add(arch, vort);
    const brazier = [];
    const hs = [[-67.5, 'r'], [172.5, 'l']];
    for (const [deg] of hs) {
      const a = (deg * Math.PI) / 180;
      const x = s.x + Math.cos(a) * 2.9, y = s.y + Math.sin(a) * 2.9;
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 3, 12), M.obsidian); pil.position.copy(v3(x, y, 1.5));
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.35, 0.5, 16, 1, true), M.gold); bowl.position.copy(v3(x, y, 3.2));
      pil.castShadow = true;
      T.add(pil, bowl);
      brazier.push({ x, y, h: 3.4 });
    }
    out.hades = { vort, brazier, flash: 0 };
  }

  // ── animation ──
  out.update = (dt, t, G) => {
    const b = out.bolt;
    b.flash = Math.max(0, b.flash - dt * 2);
    b.mesh.rotation.y = t * 0.6;
    b.mesh.position.y = view.v3(26, 116, 0).y + 14.5 + Math.sin(t * 1.3) * 0.6;
    b.halo.position.copy(b.mesh.position);
    b.mat.emissiveIntensity = 0.9 + Math.sin(t * 3) * 0.2 + b.flash * 4;
    b.halo.material.opacity = 0.35 + b.flash * 0.65;
    out.templeLight.intensity = 20 + b.flash * 120;
    for (const c of out.clouds) {
      const u = c.userData;
      u.x += u.sp * dt; if (u.x > 62) u.x = -10;
      c.position.copy(view.v3(u.x, u.y, u.h));
    }
    const s = out.sun;
    s.flash = Math.max(0, s.flash - dt);
    s.rays.rotation.z = t * 0.15;
    s.sunMat.color.set('#ffb347').multiplyScalar(2.2 + s.flash * 3);
    out.temple.update(t, b.flash);
    const ar = out.ares;
    ar.flash = Math.max(0, ar.flash - dt * 1.5);
    ar.temple.update(t, ar.flash);
    ar.cella.material.emissiveIntensity = 0.5 + ar.flash * 4 + (G && G.standLit ? G.standLit.filter(Boolean).length * 0.4 : 0);
    ar.em.material.emissiveIntensity = 0.5 + ar.flash * 3;
    const hd = out.hades;
    hd.flash = Math.max(0, hd.flash - dt);
    const ready = G && (G.mbReady || G.superLit || G.extraLit);
    hd.vort.material.uniforms.time.value = t * (1 + hd.flash * 2);
    hd.vort.material.uniforms.strength.value = 0.8 + hd.flash * 1.5 + (ready ? 0.6 + 0.4 * Math.sin(t * 10) : 0);
    for (const p of out.portals) p.material.uniforms.time.value = t * 1.3;
    out.tunnelGlass.emissiveIntensity = 0.12 + hd.flash * 0.6;
  };
  return out;
}
