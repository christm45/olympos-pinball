// Statues vivantes des dieux de l'Olympe : squelette articulé, attributs, regard qui suit la bille,
// gestes déclenchés par le jeu (frapper, brandir, acclamer, parer, désigner, s'affliger).
import * as THREE from 'three';
import { boltMesh, waterMaterial } from './toys.js';
import { iconCanvas } from './art.js';
import { GOD } from './table.js';
import { sculptStatue } from './anatomy.js';

// matériau « pierre / bronze » : couleurs de sommet (patine des creux) + marbre veiné, grain de surface,
// lueur douce aux silhouettes. Les bruits sont précalculés une fois dans une texture 3D périodique
// (quelques lectures par pixel au lieu de centaines de calculs : les statues restaient trop coûteuses).
let NOISE3D = null;
function noise3D() {
  if (NOISE3D) return NOISE3D;
  const N = 32, data = new Uint8Array(N * N * N * 4);
  const hash = (x, y, z, s) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vn = (x, y, z, P, s) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
    const H = (i, j, k) => hash(((xi + i) % P + P) % P, ((yi + j) % P + P) % P, ((zi + k) % P + P) % P, s);
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(H(0, 0, 0), H(1, 0, 0), u), l(H(0, 1, 0), H(1, 1, 0), u), v), l(l(H(0, 0, 1), H(1, 0, 1), u), l(H(0, 1, 1), H(1, 1, 1), u), v), w);
  };
  const fbm = (x, y, z, base, s) => { let v = 0, a = 0.5, f = base; for (let o = 0; o < 4; o++) { v += a * vn(x * f, y * f, z * f, f, s + o); a *= 0.5; f *= 2; } return v / 0.9375; };
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, w = z / N, i = ((z * N + y) * N + x) * 4;
    data[i] = fbm(u, v, w, 4, 1) * 255;          // fbm, 4 cellules par période
    data[i + 1] = fbm(u, v, w, 4, 11) * 255;      // fbm, autre graine
    data[i + 2] = vn(u * 16, v * 16, w * 16, 16, 21) * 255;   // détail fin
    data[i + 3] = 255;
  }
  const t = new THREE.Data3DTexture(data, N, N, N);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1;
  t.needsUpdate = true;
  return (NOISE3D = t);
}
function statueMaterial(o = {}) {
  const metal = o.metalness ?? 0;
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true, color: '#ffffff', roughness: o.roughness ?? 0.5, metalness: metal,
    envMapIntensity: o.env ?? (metal > 0.5 ? 0.8 : 0.7),
  });
  const veins = o.veins ?? 0, bump = o.bump ?? (metal > 0.5 ? 0.35 : 0.22), patina = o.patina ?? 0;
  const rim = o.sheen ?? (metal > 0.5 ? 0 : 0.6), rimC = new THREE.Color(o.sheenColor || '#fff1dc');
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uVeins: { value: veins }, uBump: { value: bump }, uPatina: { value: patina }, uRim: { value: rim }, uRimC: { value: rimC }, uN3: { value: noise3D() } });
    sh.vertexShader = 'varying vec3 vObj;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    sh.fragmentShader = `varying vec3 vObj;
      uniform float uVeins, uBump, uPatina, uRim; uniform vec3 uRimC; uniform highp sampler3D uN3;
      vec4 N3(vec3 p){ return texture(uN3, p); }
      ` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      {
        // marbre : veines fines déformées, nuages laiteux, variation chaude / froide
        vec3 q = vObj * 0.55;
        vec4 a = N3(q * 0.33 + 0.1), b = N3(q * 0.68 + 0.37);
        float v1 = abs(sin((q.x * 0.8 + q.y * 1.6 + q.z * 0.5) * 3.0 + a.r * 7.0));
        float v2 = abs(sin((q.x * -1.4 + q.y * 0.7 + q.z * 1.1) * 5.0 + b.g * 9.0));
        float vein = (1.0 - smoothstep(0.0, 0.05, v1)) * 0.75 + (1.0 - smoothstep(0.0, 0.03, v2)) * 0.35;
        float cloud = N3(vObj * 0.42).g;
        vec3 tint = mix(vec3(1.02, 1.0, 0.97), vec3(0.97, 0.98, 1.02), cloud);
        diffuseColor.rgb *= mix(vec3(1.0), tint * (1.0 - vein * 0.32) * (0.94 + 0.08 * cloud), uVeins);
        float pt = smoothstep(0.45, 0.75, N3(vObj * 0.55 + 2.3).r) * uPatina;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.36, 0.30) * (0.6 + 0.6 * cloud), pt * 0.7);
      }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        // grain de surface (ciseau / fonte)
        float hgt = N3(vObj * 1.5).r * 0.75 + N3(vObj * 1.4).b * 0.25;
        vec3 dpx = dFdx(vViewPosition), dpy = dFdy(vViewPosition);
        float dhx = dFdx(hgt), dhy = dFdy(hgt);
        vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
        float det = dot(dpx, r1);
        vec3 grad = sign(det) * (dhx * r1 + dhy * r2);
        normal = normalize(abs(det) * normal - grad * uBump * 0.012);
      }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + (N3(vObj * 0.75).g - 0.5) * 0.18, 0.04, 1.0);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      // translucidité du marbre : lueur douce aux silhouettes
      totalEmissiveRadiance += uRimC * diffuseColor.rgb * uRim * 0.22 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);`);
  };
  m.customProgramCacheKey = () => 'statue3';
  return m;
}

// ───────────────────────── géométrie utilitaire ─────────────────────────
function hash3(x, y, z) {
  return Math.sin(x * 7.13 + 1.1) * Math.sin(y * 9.71 + 2.3) * Math.sin(z * 8.27 + 0.7);
}
// bosselage radial (boucles de cheveux, barbe, rochers)
function bumpy(geo, amp, freq, center = new THREE.Vector3()) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const d = v.clone().sub(center);
    const n = hash3(v.x * freq, v.y * freq, v.z * freq) + 0.5 * hash3(v.x * freq * 2.3, v.y * freq * 2.1, v.z * freq * 2.7);
    d.multiplyScalar(1 + amp * n);
    v.copy(center).add(d);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}
// drapé : plis verticaux sur une forme de révolution
function folds(geo, n, amp, grow = 0.25) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  geo.computeBoundingBox();
  const top = geo.boundingBox.max.y;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const r = Math.hypot(v.x, v.z);
    if (r < 1e-4) continue;
    const a = Math.atan2(v.z, v.x);
    const depth = Math.max(0, top - v.y);
    const k = 1 + (amp + depth * grow * amp) * (Math.sin(a * n + v.y * 0.35) * 0.7 + Math.sin(a * (n * 2 + 1) + 1.3) * 0.3) / Math.max(r, 0.8);
    p.setXYZ(i, v.x * k, v.y, v.z * k);
  }
  geo.computeVertexNormals();
  return geo;
}
const lathe = (prof, seg = 32) => new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), seg);
const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 14);
// les statues ne projettent pas d'ombre (gros maillages animés : coûteux et peu visible sur les côtés)
const shadow = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = true; } });

// ───────────────────────── attributs ─────────────────────────
function makeTrident(gold) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 9, 10), gold); shaft.position.y = 1.6;
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.75, 6.8, 0), new THREE.Vector3(0, 5.2, 0), new THREE.Vector3(0.75, 6.8, 0));
  g.add(shaft, new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.1, 6), gold));
  for (const x of [-0.75, 0, 0.75]) {
    const pr = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, x ? 1.0 : 1.9, 8), gold);
    pr.position.set(x, x ? 7.3 : 6.9, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 4), gold);
    tip.position.set(x, x ? 8.1 : 8.15, 0);
    g.add(pr, tip);
  }
  g.userData.tip = new THREE.Vector3(0, 8.4, 0);
  return g;
}
function makeSpear(gold, wood, len = 9) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, len, 8), wood); shaft.position.y = len * 0.18;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.3, 4), gold); tip.scale.z = 0.3; tip.position.y = len * 0.68 + 0.6;
  const butt = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 6), gold); butt.rotation.x = Math.PI; butt.position.y = -len * 0.32 - 0.2;
  g.add(shaft, tip, butt);
  g.userData.tip = new THREE.Vector3(0, len * 0.68 + 1.3, 0);
  return g;
}
function makeBident(gold, dark) {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 9, 8), dark); shaft.position.y = 1.6;
  const fork = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.09, 6, 16, Math.PI), gold); fork.rotation.z = Math.PI; fork.position.y = 6.6;
  g.add(shaft, fork);
  for (const x of [-0.55, 0.55]) {
    const pr = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.3, 8), gold); pr.position.set(x, 7.25, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 4), gold); tip.position.set(x, 8.2, 0);
    g.add(pr, tip);
  }
  g.userData.tip = new THREE.Vector3(0, 8.4, 0);
  return g;
}
function makeCaduceus(gold, snakeMat, wingMat) {
  const g = new THREE.Group();
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 4.6, 8), gold); staff.position.y = 1.2;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), gold); knob.position.y = 3.6;
  g.add(staff, knob);
  for (const ph of [0, Math.PI]) {
    const pts = [];
    for (let i = 0; i <= 50; i++) { const t = i / 50, a = ph + t * Math.PI * 4; const r = 0.3 * Math.sin(Math.PI * t) + 0.1; pts.push(new THREE.Vector3(Math.cos(a) * r, -0.4 + t * 3.6, Math.sin(a) * r)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.07, 6), snakeMat));
  }
  for (const s of [-1, 1]) { const w = wing(wingMat, 0.7); w.position.set(0.05 * s, 3.3, 0); w.scale.x *= s; g.add(w); }
  g.userData.tip = new THREE.Vector3(0, 3.6, 0);
  return g;
}
export function wing(mat, size = 1) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.bezierCurveTo(0.6, 0.7, 1.4, 1.0, 1.9, 0.85);
  s.bezierCurveTo(1.5, 0.55, 1.55, 0.35, 1.25, 0.25); s.bezierCurveTo(1.4, 0.05, 1.05, -0.05, 0.8, -0.08);
  s.bezierCurveTo(0.9, -0.25, 0.5, -0.25, 0, 0);
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }), mat);
  m.scale.setScalar(size);
  return m;
}
function makeShield(view, god, rimMat, faceColor) {
  const g = new THREE.Group();
  const prof = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; prof.push([t * 1.55, 0.35 * (1 - t * t)]); }
  prof.push([1.58, -0.04], [0, -0.04]);
  const dome = new THREE.Mesh(lathe(prof, 36), new THREE.MeshStandardMaterial({ color: faceColor, metalness: 1, roughness: 0.32 }));
  dome.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.09, 8, 40), rimMat);
  const em = new THREE.Mesh(new THREE.CircleGeometry(0.72, 32), new THREE.MeshStandardMaterial({ map: view.makeTex(iconCanvas(god, 128, '#1c1206', '#e9c77a')), metalness: 0.6, roughness: 0.35, emissive: GOD[god].color, emissiveIntensity: 0.15 }));
  em.position.z = 0.37;
  g.add(dome, rim, em);
  g.userData.emblem = em.material;
  return g;
}
function makeLyre(gold) {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const c = new THREE.CubicBezierCurve3(new THREE.Vector3(0.25 * s, 0, 0), new THREE.Vector3(0.9 * s, 0.4, 0), new THREE.Vector3(0.2 * s, 1.4, 0), new THREE.Vector3(0.75 * s, 2.0, 0));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.08, 6), gold));
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.7, 6), gold); bar.rotation.z = Math.PI / 2; bar.position.y = 1.75;
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.25, 0.25), gold);
  g.add(bar, base);
  const strings = new THREE.MeshBasicMaterial({ color: '#fff1c0' });
  for (let i = -2; i <= 2; i++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.65, 3), strings); st.position.set(i * 0.11, 0.9, 0.02); g.add(st); }
  return g;
}
// couronne posée sur le crâne (le groupe d'attache est à hauteur des yeux)
function crown(mat, r = 0.86, n = 9, h = 0.45, gemMat) {
  const g = new THREE.Group();
  const R = 0.7;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.97, 0.16, 32, 1, true), mat);
  band.material = mat; g.add(band);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const hh = h * (i % 2 ? 0.55 : 0.8);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.06, hh, 6), mat);
    sp.position.set(Math.cos(a) * R, hh / 2 + 0.06, Math.sin(a) * R);
    g.add(sp);
    if (gemMat && i % 2 === 0) { const gm = new THREE.Mesh(new THREE.OctahedronGeometry(0.055), gemMat); gm.position.set(Math.cos(a) * (R + 0.02), 0.0, Math.sin(a) * (R + 0.02)); g.add(gm); }
  }
  g.position.set(0, 0.42, -0.08); g.rotation.x = -0.18;
  return g;
}
function laurel(mat, r = 0.84) {
  const g = new THREE.Group();
  const leaf = new THREE.SphereGeometry(0.15, 8, 6); leaf.scale(1, 0.42, 0.22);
  const R = 0.7;
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 1.8 - Math.PI * 0.4 + Math.PI;
    const m = new THREE.Mesh(leaf, mat);
    m.position.set(Math.cos(a) * R, (i % 2) * 0.07, Math.sin(a) * R);
    m.rotation.set(0, -a + (i % 2 ? 0.5 : -0.5), 0.45);
    g.add(m);
  }
  g.position.set(0, 0.28, -0.06); g.rotation.x = -0.22;
  return g;
}
// casque corinthien relevé sur le front (comme les statues d'Athéna et d'Arès) : le visage reste dégagé
function helmet(bodyMat, crestMat, rimMat) {
  const g = new THREE.Group();
  const shell = new THREE.Group();
  // calotte allongée
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.74, 36, 20, 0, Math.PI * 2, 0, 1.75), bodyMat);
  dome.scale.set(0.98, 1.0, 1.12);
  shell.add(dome);
  // couvre-nuque évasé
  const nape = new THREE.Mesh(new THREE.SphereGeometry(0.78, 30, 8, Math.PI * 0.62, Math.PI * 0.76, 1.55, 0.5), bodyMat);
  nape.scale.set(1, 1, 1.14); shell.add(nape);
  // visière relevée : joues et nasal du casque, qui pointent vers l'avant au-dessus du front
  for (const s of [-1, 1]) {
    const ch = new THREE.Mesh(new THREE.SphereGeometry(0.76, 18, 10, Math.PI / 2 - 0.05 * s - (s > 0 ? 0 : 0.75), 0.75, 1.45, 0.75), bodyMat);
    ch.scale.set(1, 1, 1.16); shell.add(ch);
  }
  const nasal = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.06), bodyMat);
  nasal.position.set(0, -0.05, 0.86); nasal.rotation.x = 0.25; shell.add(nasal);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.03, 6, 48), rimMat);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.12; rim.scale.set(0.99, 1.13, 1); shell.add(rim);
  // cimier en crin : profil courbe, fin et haut
  const cs = new THREE.Shape();
  cs.moveTo(-1.0, 0.1); cs.quadraticCurveTo(-0.95, 0.95, 0.05, 1.08); cs.quadraticCurveTo(0.85, 1.05, 1.05, 0.35); cs.quadraticCurveTo(0.75, 0.45, 0.6, 0.0); cs.lineTo(-0.6, 0.0); cs.closePath();
  const crest = new THREE.Mesh(new THREE.ExtrudeGeometry(cs, { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 16 }), crestMat);
  crest.rotation.y = Math.PI / 2; crest.position.set(-0.05, 0.62, 0.05); crest.scale.set(0.95, 0.85, 1);
  shell.add(crest);
  const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 8), rimMat); holder.rotation.x = Math.PI / 2; holder.position.y = 0.66; shell.add(holder);
  shell.rotation.x = -0.42;            // relevé vers l'arrière
  shell.position.set(0, 0.5, -0.12);
  g.add(shell);
  return g;
}
function petasos(mat, wingMat) {
  const g = new THREE.Group();
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.4, 0.08, 32), mat); brim.position.y = 0.35;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat); dome.position.y = 0.35;
  g.add(brim, dome);
  for (const s of [-1, 1]) { const w = wing(wingMat, 0.55); w.position.set(0.8 * s, 0.6, -0.1); w.rotation.set(0, s > 0 ? 0.3 : Math.PI - 0.3, 0.3); g.add(w); }
  return g;
}

// ───────────────────────── personnage ─────────────────────────
const JOINTS = ['pelvis', 'spine', 'neck', 'shL', 'elL', 'shR', 'elR', 'hipL', 'kneeL', 'hipR', 'kneeR'];

class Statue {
  constructor(view, def) {
    this.view = view;
    this.id = def.id;
    this.def = def;
    this.color = new THREE.Color(GOD[def.id] ? GOD[def.id].color : '#ffd23f');
    this.root = new THREE.Group();
    this.j = {};
    this.rest = {};
    this.act = null;
    this.flare = 0;
    this.lookYaw = 0; this.lookPitch = 0;
    // état piloté par le jeu
    this.callT = 0; this.calling = 0;
    this.armedT = 0; this.armed = 0;
    this.awake = false; this.wake = 0;
    this.near = 0; this.lastReact = -9;
    this.build();
  }

  build() {
    const d = this.def, V = this.view;
    const gold = d.gold || V.M.gold;
    // yeux : invisibles au repos (statue), ils s'allument quand le dieu s'éveille
    this.eyeMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    // socle
    const ped = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.5, 3.4), V.M.marble); plinth.position.y = 0.25;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.7, 1.1, 32), V.M.obsidian); drum.position.y = 1.05;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.06, 6, 48), new THREE.MeshBasicMaterial({ color: this.color.clone().multiplyScalar(2) }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 1.55;
    this.ringMat = ring.material;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.75, 0.18, 32), gold); top.position.y = 1.69;
    ped.add(plinth, drum, ring, top);
    // plaque au nom grec
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
    const c = cv.getContext('2d');
    c.fillStyle = '#120c05'; c.fillRect(0, 0, 256, 64);
    c.strokeStyle = '#d6a64a'; c.lineWidth = 4; c.strokeRect(3, 3, 250, 58);
    c.font = 'bold 34px Georgia, serif'; c.fillStyle = '#f0cf7d'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(d.greek, 128, 34);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshStandardMaterial({ map: V.makeTex(cv), metalness: 0.5, roughness: 0.4, emissive: '#ffffff', emissiveMap: V.makeTex(cv), emissiveIntensity: 0.25 }));
    plate.position.set(0, 1.05, 1.64);
    ped.add(plate);
    if (d.water) {
      const w = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), waterMaterial(GOD.poseidon.color));
      w.rotation.x = -Math.PI / 2; w.position.y = 1.8; ped.add(w); this.water = w;
    }
    this.root.add(ped);

    const fig = (this.fig = new THREE.Group());
    fig.position.y = 1.78;
    this.root.add(fig);
    // ── squelette (pose de liaison : bras légèrement écartés) ──
    const bones = [];
    const B = (name, parent, x, y, z) => { const b = new THREE.Bone(); b.name = name; b.position.set(x, y, z); if (parent) parent.add(b); this.j[name] = b; bones.push(b); return b; };
    const pelvis = B('pelvis', null, 0, 6.0, 0); fig.add(pelvis); this.pelvis = pelvis;
    const spine = B('spine', pelvis, 0, 0.2, 0);
    const neck = B('neck', spine, 0, 3.62, 0);
    const head = B('head', neck, 0, 0.55, 0); this.head = head;
    for (const s of [1, -1]) {
      const k = s > 0 ? 'L' : 'R';
      const sh = B('sh' + k, spine, 1.48 * s, 3.3, 0);
      const el = B('el' + k, sh, 0, -2.3, 0);
      const hand = new THREE.Object3D(); hand.position.y = -2.05; el.add(hand); this['hand' + k] = hand;
      const hip = B('hip' + k, pelvis, 0.55 * s, -0.1, 0);
      B('knee' + k, hip, 0, -2.95, 0);
      sh.rotation.z = 0.42 * s; hip.rotation.z = 0.04 * s;
    }
    fig.updateMatrixWorld(true);
    const P = (o, v = [0, 0, 0]) => { const p = o.localToWorld(new THREE.Vector3(...v)); fig.worldToLocal(p); return [p.x, p.y, p.z]; };
    const J = {};
    for (const k of ['L', 'R']) {
      J['S' + k] = P(this.j['sh' + k]); J['E' + k] = P(this.j['el' + k]); J['W' + k] = P(this['hand' + k]); J['T' + k] = P(this['hand' + k], [0, -0.6, 0]);
      J['H' + k] = P(this.j['hip' + k]); J['K' + k] = P(this.j['knee' + k]); J['A' + k] = P(this.j['knee' + k], [0, -2.62, 0]);
    }
    const look = d.look;
    const segs = [
      ['pelvis', [0, 5.2, 0], [0, 6.7, 0], 0.85], ['spine', [0, 6.9, 0], [0, 9.3, 0], 1.05], ['neck', [0, 9.7, 0], [0, 10.9, 0], 0.3],
    ];
    for (const k of ['L', 'R']) {
      segs.push(['sh' + k, J['S' + k], J['E' + k], 0.36], ['el' + k, J['E' + k], J['T' + k], 0.27]);
      segs.push(['hip' + k, J['H' + k], J['K' + k], 0.5], ['knee' + k, J['K' + k], J['A' + k], 0.32], ['knee' + k, J['A' + k], [J['A' + k][0], 0.15, J['A' + k][2] + 0.8], 0.2]);
    }
    const pick = {};
    for (const k of ['female', 'skirt', 'skirtFolds', 'robeTorso', 'sash', 'hair', 'longHair', 'beard']) if (d[k] !== undefined) pick[k] = d[k];
    // la sculpture est calculée à part (Worker) ; on garde la pose de liaison pour l'habillage
    this.sculptReq = { d: pick, tone: look.tone, J, segs, boneIndex: Object.fromEntries(bones.map((b, i) => [b.name, i])) };
    this.bones = bones;
    this.boneInverses = bones.map((b) => b.matrixWorld.clone().invert());
    this.bindMatrix = fig.matrixWorld.clone();
    this.mat = statueMaterial(look.mat);
    fig.visible = false;
    for (const s of [1, -1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), this.eyeMat); eye.scale.set(1.2, 0.8, 0.5); eye.position.set(0.225 * s, 0.82, 0.725); head.add(eye);
    }
    // accessoires rigides
    const belt = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 8, 40), gold); belt.rotation.x = Math.PI / 2; belt.position.y = 0.78; belt.scale.set(1.08, 0.76, 1); pelvis.add(belt);
    for (const s of [1, -1]) {
      const k = s > 0 ? 'L' : 'R';
      if (d.sandalWings) { const w = wing(d.wingMat, 0.45); w.position.set(0.25 * s, -2.45, -0.1); w.rotation.set(0, s > 0 ? 0.2 : Math.PI - 0.2, 0.35); this.j['knee' + k].add(w); }
      if (d.greaves) { const gr = new THREE.Mesh(cap(0.45, 1.35), gold); gr.position.set(0, -1.3, 0.04); gr.scale.set(1, 1, 1.08); this.j['knee' + k].add(gr); }
      if (d.bracers) { const br = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.26, 0.6, 14), gold); br.position.y = -1.55; this.j['el' + k].add(br); }
    }
    if (d.cuirass) {
      const cu = new THREE.Mesh(lathe([[1.08, 0], [1.02, 0.8], [1.14, 1.6], [1.34, 2.5], [1.42, 3.1], [1.12, 3.55]], 40), d.cuirass); cu.scale.set(1.0, 1, 0.7); spine.add(cu);
    }
    if (d.aegis) { const ae = new THREE.Mesh(new THREE.CircleGeometry(0.38, 24), d.aegis); ae.position.set(0, 2.6, 0.97); spine.add(ae); }
    const headTop = new THREE.Group(); headTop.position.y = 0.95; head.add(headTop);
    if (d.headwear) headTop.add(d.headwear);
    // aura
    this.aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: V.glowTex, color: this.color.clone().multiplyScalar(1.4), transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.aura.scale.set(13, 17, 1); this.aura.position.set(0, 8, -1.2);
    this.root.add(this.aura);
    shadow(this.root);
  }

  // reçoit la sculpture calculée : corps habillé sur le squelette + tête rigide
  attachSculpt(r) {
    const geo = (o) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(o.pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(o.nrm, 3));
      g.setAttribute('color', new THREE.BufferAttribute(o.col, 3));
      g.setIndex(new THREE.BufferAttribute(o.idx, 1));
      return g;
    };
    const g = geo(r.body);
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(r.body.sI, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(r.body.sW, 4));
    const sk = new THREE.SkinnedMesh(g, this.mat);
    sk.frustumCulled = false;
    sk.castShadow = false; sk.receiveShadow = true;
    this.fig.add(sk);
    sk.bind(new THREE.Skeleton(this.bones, this.boneInverses), this.bindMatrix);
    const h = new THREE.Mesh(geo(r.head), this.mat);
    h.castShadow = false; h.receiveShadow = true;
    this.head.add(h);
    // mains sculptées (rigides, au poignet)
    for (const k of ['L', 'R']) {
      const o = r['hand' + k];
      if (!o) continue;
      const hm = new THREE.Mesh(geo(o), this.mat);
      hm.receiveShadow = true;
      this['hand' + k].add(hm);
    }
    this.sculpted = true;
    // la statue n'apparaît qu'une fois ses shaders compilés en arrière-plan (pas d'à-coup)
    const show = () => { this.fig.visible = true; this.flare = 2.5; if (this.view.prewarmGhost) this.view.prewarmGhost(this); };
    if (this.view.compileFor) {
      Promise.race([this.view.compileFor(this.root, true), new Promise((r) => setTimeout(r, 4000))]).then(show, show);
    } else show();
  }

  // place un attribut dans une main avec une orientation donnée (repère de la statue, pose de repos)
  hold(handKey, obj, euler, offset = new THREE.Vector3()) {
    this.applyPose(this.rest, 1);
    this.root.updateMatrixWorld(true);
    const hand = this['hand' + handKey];
    const hq = new THREE.Quaternion(); hand.getWorldQuaternion(hq);
    const rq = new THREE.Quaternion(); this.root.getWorldQuaternion(rq);
    const want = rq.clone().multiply(new THREE.Quaternion().setFromEuler(euler));
    obj.quaternion.copy(hq.invert().multiply(want));
    // le poing est un peu plus bas et vers la paume que l'ancien moignon
    obj.position.copy(offset).add(new THREE.Vector3(handKey === 'L' ? -0.1 : 0.1, -0.18, 0.02));
    hand.add(obj);
    if (this.sculptReq) this.sculptReq.d.grip = { ...(this.sculptReq.d.grip || {}), [handKey]: true };
    shadow(obj);
    return obj;
  }

  setRest(p) {
    // contrapposto des statues grecques : poids sur une jambe, bassin incliné, épaules en sens inverse,
    // jambe libre fléchie, tête tournée ; la jambe d'appui reste verticale
    p = { ...p };
    if (!p.pelvis && this.def.contra !== false) {
      const kL = (p.kneeL || [0])[0], kR = (p.kneeR || [0])[0];
      const freeL = kL > kR || (kL === kR && Math.floor(this.def.phase * 10) % 2 === 0);
      const s = freeL ? 1 : -1, tilt = 0.065;
      const add = (k, v) => { p[k] = (p[k] || [0, 0, 0]).map((x, i) => x + v[i]); };
      const fk = freeL ? 'L' : 'R', sk = freeL ? 'R' : 'L';
      p.pelvis = [0, 0.09 * s, -tilt * s];
      add('spine', [0.02, -0.13 * s, tilt * 1.7 * s]);
      add('neck', [0.06, 0.22 * s, -0.06 * s]);
      add('hip' + sk, [0, 0, tilt * s]);
      add('hip' + fk, [-0.12, 0.12 * s, tilt * 0.4 * s + 0.05 * s]);
      if ((p['knee' + fk] || [0])[0] < 0.32) p['knee' + fk] = [0.34, 0, 0];
    }
    for (const k of JOINTS) this.rest[k] = (p[k] || [0, 0, 0]).slice();
    this.applyPose(this.rest, 1);
  }

  applyPose(p, k) {
    for (const name of JOINTS) {
      const j = this.j[name], v = p[name];
      if (!j || !v) continue;
      j.rotation.x += (v[0] - j.rotation.x) * k;
      j.rotation.y += (v[1] - j.rotation.y) * k;
      j.rotation.z += (v[2] - j.rotation.z) * k;
    }
  }

  play(name, o = {}) {
    const A = (this.def.actions || {})[name] || ACTIONS[name];
    if (!A) return false;
    if (this.act && !o.force && this.act.t < this.act.dur * 0.6 && (this.act.prio || 0) >= (A.prio || 0)) return false;
    const frames = typeof A.frames === 'function' ? A.frames(this) : A.frames;
    this.act = { name, frames, t: 0, dur: frames[frames.length - 1].t, hitAt: A.hit, hitDone: false, onHit: o.onHit, prio: A.prio || 0 };
    this.flare = Math.max(this.flare, A.flare ?? 0.6);
    return true;
  }

  pose() {
    const r = this.rest, a = this.act;
    if (!a) { const o = {}; for (const k of JOINTS) o[k] = r[k].slice(); return o; }
    const F = a.frames;
    let i = 0;
    while (i < F.length - 2 && a.t > F[i + 1].t) i++;
    const f0 = F[i], f1 = F[i + 1];
    const u = Math.min(1, Math.max(0, (a.t - f0.t) / Math.max(1e-3, f1.t - f0.t)));
    const e = u * u * (3 - 2 * u);
    const out = {};
    for (const k of JOINTS) {
      const v0 = f0.p[k] || r[k], v1 = f1.p[k] || r[k];
      out[k] = [v0[0] + (v1[0] - v0[0]) * e, v0[1] + (v1[1] - v0[1]) * e, v0[2] + (v1[2] - v0[2]) * e];
    }
    return out;
  }

  update(dt, t, target) {
    if (this.act) {
      this.act.t += dt;
      if (!this.act.hitDone && this.act.hitAt != null && this.act.t >= this.act.hitAt) {
        this.act.hitDone = true;
        if (this.act.onHit) this.act.onHit(this);
      }
      if (this.act.t >= this.act.dur) this.act = null;
    }
    const p = this.pose();
    // respiration et balancement
    const br = Math.sin(t * 1.6 + this.def.phase) * 0.025;
    p.spine = [p.spine[0] + br, p.spine[1] + Math.sin(t * 0.5 + this.def.phase) * 0.04, p.spine[2]];
    // regard vers la bille
    if (target) {
      const local = this.root.worldToLocal(target.clone());
      const hy = 13.2;
      const yaw = Math.max(-1.0, Math.min(1.0, Math.atan2(local.x, local.z)));
      const pitch = Math.max(-0.2, Math.min(0.38, Math.atan2(hy - local.y, Math.hypot(local.x, local.z)) * 0.6));
      this.lookYaw += (yaw - this.lookYaw) * Math.min(1, dt * 4);
      this.lookPitch += (pitch - this.lookPitch) * Math.min(1, dt * 4);
    } else {
      this.lookYaw += (Math.sin(t * 0.3 + this.def.phase) * 0.5 - this.lookYaw) * Math.min(1, dt);
      this.lookPitch += (0.1 - this.lookPitch) * Math.min(1, dt);
    }
    p.neck = [p.neck[0] + this.lookPitch, p.neck[1] + this.lookYaw * 0.75, p.neck[2]];
    // plus la bille est proche (ou plus le dieu appelle), plus le buste se tourne vers elle
    p.spine = [p.spine[0] - this.calling * 0.08, p.spine[1] + this.lookYaw * (0.22 + this.near * 0.3), p.spine[2]];
    this.applyPose(p, Math.min(1, dt * (this.act ? 16 : 7)));
    this.flare = Math.max(0, this.flare - dt * 1.2);
    const ease = Math.min(1, dt * 3);
    this.calling += (this.callT - this.calling) * ease;
    this.armed += (this.armedT - this.armed) * ease;
    this.wake += ((this.awake ? 1 : 0) - this.wake) * Math.min(1, dt);
    const callPulse = this.calling * (0.55 + 0.45 * Math.sin(t * 6.5));
    const armPulse = this.armed * (0.6 + 0.4 * Math.sin(t * 2.4 + this.def.phase));
    if (this.mat && this.mat.emissive) {
      // statue éveillée : veines teintées de la couleur du dieu ; appel : pulsation
      this.mat.emissive.copy(this.color);
      this.mat.emissiveIntensity = this.wake * 0.07 + callPulse * 0.12 + armPulse * 0.05;
    }
    const glow = 1 + this.flare * 3 + this.near * 1.2 + callPulse * 2 + armPulse;
    this.eyeMat.color.copy(this.color).multiplyScalar(1.6 * Math.max(0, glow - 1.35));
    this.ringMat.color.copy(this.color).multiplyScalar(0.9 + this.flare * 1.4 + Math.sin(t * 2 + this.def.phase) * 0.2);
    this.aura.material.opacity = 0.05 + this.wake * 0.05 + this.flare * 0.22 + callPulse * 0.2 + armPulse * 0.08 + this.near * 0.04;
    if (this.water) this.water.material.uniforms.time.value = t;
    if (this.water) this.water.material.uniforms.boost.value = this.flare * 0.6;
    if (this.def.tick) this.def.tick(this, dt, t);
  }

  worldOf(obj, local = new THREE.Vector3()) { return obj ? obj.localToWorld(local.clone()) : local.clone(); }
}

// ───────────────────────── gestes génériques ─────────────────────────
const ACTIONS = {
  strike: {
    hit: 0.42, prio: 2,
    frames: [
      { t: 0, p: {} },
      { t: 0.26, p: { shR: [-2.75, 0, -0.45], elR: [-1.3, 0, 0], spine: [-0.1, 0.3, 0] } },
      { t: 0.42, p: { shR: [-1.3, 0, -0.1], elR: [-0.1, 0, 0], spine: [0.22, -0.2, 0], neck: [0.15, 0, 0] } },
      { t: 0.8, p: { shR: [-1.3, 0, -0.1], elR: [-0.1, 0, 0], spine: [0.18, -0.15, 0] } },
      { t: 1.25, p: {} },
    ],
  },
  raise: {
    prio: 3, flare: 1.2,
    frames: [
      { t: 0, p: {} },
      { t: 0.35, p: { shR: [-2.95, 0, -0.25], elR: [-0.15, 0, 0], neck: [-0.35, 0, 0], spine: [-0.12, 0, 0] } },
      { t: 1.5, p: { shR: [-3.0, 0, -0.3], elR: [-0.1, 0, 0], neck: [-0.3, 0, 0], spine: [-0.1, 0, 0] } },
      { t: 2.1, p: {} },
    ],
  },
  cheer: {
    prio: 3, flare: 1,
    frames: [
      { t: 0, p: {} },
      { t: 0.3, p: { shR: [-2.6, 0, -0.65], elR: [-0.4, 0, 0], shL: [-2.6, 0, 0.65], elL: [-0.4, 0, 0], neck: [-0.3, 0, 0], spine: [-0.1, 0, 0] } },
      { t: 0.6, p: { shR: [-2.8, 0, -0.5], elR: [-0.2, 0, 0], shL: [-2.8, 0, 0.5], elL: [-0.2, 0, 0], neck: [-0.35, 0, 0], spine: [-0.14, 0, 0] } },
      { t: 0.9, p: { shR: [-2.6, 0, -0.65], elR: [-0.4, 0, 0], shL: [-2.6, 0, 0.65], elL: [-0.4, 0, 0], neck: [-0.3, 0, 0] } },
      { t: 1.7, p: {} },
    ],
  },
  block: {
    prio: 1, flare: 0.5,
    frames: [
      { t: 0, p: {} },
      { t: 0.18, p: { shL: [-1.35, 0, 0.1], elL: [-1.45, 0, 0], spine: [0.12, 0.15, 0] } },
      { t: 0.7, p: { shL: [-1.35, 0, 0.1], elL: [-1.45, 0, 0], spine: [0.1, 0.1, 0] } },
      { t: 1.1, p: {} },
    ],
  },
  point: {
    prio: 1, flare: 0.4,
    frames: [
      { t: 0, p: {} },
      { t: 0.3, p: { shL: [-1.6, 0, 0.45], elL: [-0.05, 0, 0] } },
      { t: 1.0, p: { shL: [-1.6, 0, 0.45], elL: [-0.05, 0, 0] } },
      { t: 1.4, p: {} },
    ],
  },
  mourn: {
    prio: 2, flare: 0,
    frames: [
      { t: 0, p: {} },
      { t: 0.5, p: { neck: [0.55, 0, 0], spine: [0.2, 0, 0], elR: [-0.9, 0, 0], elL: [-0.9, 0, 0] } },
      { t: 1.8, p: { neck: [0.6, 0, 0], spine: [0.22, 0, 0], elR: [-0.9, 0, 0], elL: [-0.9, 0, 0] } },
      { t: 2.4, p: {} },
    ],
  },
};

// ───────────────────────── panthéon ─────────────────────────
export function buildGods(view) {
  const M = view.M, v3 = view.v3;
  const marbleMap = M.marble.map;
  const mat = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.38, clearcoat: 0.25, clearcoatRoughness: 0.4, ...o });
  const whiteMarble = mat({ map: marbleMap, color: '#f1ece2' });
  const ivory = mat({ map: marbleMap, color: '#f3e2c0', roughness: 0.3 });
  const verdigris = new THREE.MeshStandardMaterial({ color: '#4f9c8b', metalness: 0.75, roughness: 0.42 });
  const patinaCloth = new THREE.MeshStandardMaterial({ color: '#2f6e64', metalness: 0.7, roughness: 0.5 });
  const redBronze = new THREE.MeshStandardMaterial({ color: '#8a4b33', metalness: 0.85, roughness: 0.33 });
  const obsidianBody = new THREE.MeshStandardMaterial({ map: M.obsidian.map, color: '#4a4058', metalness: 0.3, roughness: 0.2 });
  const gilded = new THREE.MeshStandardMaterial({ color: '#d9a94e', metalness: 1, roughness: 0.24 });
  const LOOK = {
    marble: { tone: { skin: '#f1ece2', cloth: '#e6ddcc', hair: '#ddd3c0', crev: '#5f5446', crevAmt: 0.55 }, mat: { veins: 1, roughness: 0.5, clearcoat: 0 } },
    ivory: { tone: { skin: '#f7e8ca', cloth: '#eedcb8', hair: '#e5cf9e', crev: '#6e5434', crevAmt: 0.5 }, mat: { veins: 0.45, roughness: 0.42, clearcoat: 0.08, sheenColor: '#ffe6bf' } },
    verdigris: { tone: { skin: '#5aa595', cloth: '#3f8576', hair: '#3c7c6e', crev: '#16302a', crevAmt: 0.85 }, mat: { metalness: 0.65, roughness: 0.55, clearcoat: 0, patina: 0.55 } },
    bronze: { tone: { skin: '#a4643f', cloth: '#9c2e24', hair: '#7a4a2c', crev: '#24130b', crevAmt: 0.8 }, mat: { metalness: 0.85, roughness: 0.42, clearcoat: 0, patina: 0.22 } },
    obsidian: { tone: { skin: '#5c526c', cloth: '#2c2138', hair: '#241b2e', crev: '#07040c', crevAmt: 0.7 }, mat: { metalness: 0.25, roughness: 0.45, clearcoat: 0.15, sheen: 0, bump: 0.3 } },
    gilded: { tone: { skin: '#e6b95e', cloth: '#d8a64a', hair: '#c48f38', crev: '#4f300c', crevAmt: 0.75 }, mat: { metalness: 1, roughness: 0.32, clearcoat: 0.05 } },
  };
  const gold = M.gold;
  const wood = new THREE.MeshStandardMaterial({ color: '#5a3a1c', roughness: 0.6 });
  const wingMat = new THREE.MeshStandardMaterial({ color: '#f4ead2', metalness: 0.8, roughness: 0.25 });
  const snakeMat = new THREE.MeshStandardMaterial({ color: '#3fae74', metalness: 0.7, roughness: 0.3, emissive: '#5dffa8', emissiveIntensity: 0.25 });
  const purpleGem = new THREE.MeshBasicMaterial({ color: new THREE.Color('#b45cff').multiplyScalar(2) });
  const redCrest = new THREE.MeshStandardMaterial({ color: '#b3261a', roughness: 0.6 });
  const blueCrest = new THREE.MeshStandardMaterial({ color: '#2a4f9a', roughness: 0.6 });

  const R = (x, y, z) => new THREE.Euler(x, y, z);
  const gods = {};
  const add = (def, x, y, h, rotY, scale = 1) => {
    const s = new Statue(view, def);
    s.root.position.copy(v3(x, y, h));
    s.root.rotation.y = rotY;
    s.root.scale.setScalar(scale);
    s.tx = x; s.ty = y;
    view.table.add(s.root);
    gods[def.id] = s;
    return s;
  };

  // ── Zeus : nuée au fond, foudre brandie (pose de l'Artémision) ──
  {
    const s = add({
      id: 'zeus', greek: 'ΖΕΥΣ', phase: 0, look: LOOK.marble, gold, beard: true, longHair: true, skirt: 4.6,
      actions: {
        strike: {
          hit: 0.46, prio: 2, flare: 1.2,
          frames: [
            { t: 0, p: {} },
            { t: 0.28, p: { shR: [0.75, 0, -1.6], elR: [-1.4, 0, 0], spine: [-0.08, 0.45, 0], shL: [-1.5, 0, 0.5] } },
            { t: 0.46, p: { shR: [-1.65, 0, -0.35], elR: [0, 0, 0], spine: [0.25, -0.35, 0], shL: [-0.4, 0, 0.3] } },
            { t: 0.85, p: { shR: [-1.5, 0, -0.3], elR: [-0.1, 0, 0], spine: [0.2, -0.3, 0] } },
            { t: 1.4, p: {} },
          ],
        },
      },
    }, 41, 121, 6.5, -0.45, 1.45);
    s.setRest({ shR: [0.3, 0, -1.2], elR: [-0.6, 0, 0], shL: [-1.2, 0, 0.45], elL: [-0.15, 0, 0], hipL: [-0.1, 0, 0.04], kneeL: [0.18, 0, 0], hipR: [0.05, 0, -0.03] });
    const boltMat = new THREE.MeshStandardMaterial({ color: '#ffd36a', metalness: 1, roughness: 0.25, emissive: '#ffb020', emissiveIntensity: 1.4 });
    const b = boltMesh(3.2, boltMat);
    s.hold('R', b, R(0, 0, Math.PI / 2 + 0.2), new THREE.Vector3(0, -0.4, 0));
    s.boltMat = boltMat;
    s.tipObj = b;
    // nuée sous les pieds
    const cloud = new THREE.Mesh(bumpy(new THREE.SphereGeometry(3.2, 32, 18), 0.18, 1.6), new THREE.MeshStandardMaterial({ color: '#c7cff5', roughness: 0.95, emissive: '#5560a0', emissiveIntensity: 0.25 }));
    cloud.scale.set(1.3, 0.45, 1.1); cloud.position.y = 0.6;
    s.root.add(cloud);
    s.def.tick = (st, dt, t) => { st.boltMat.emissiveIntensity = 1.2 + st.flare * 5 + Math.sin(t * 7) * 0.2; st.root.position.y = v3(0, 0, 6.5).y + Math.sin(t * 0.8) * 0.25; };
  }
  // ── Apollon : devant le soleil, lyre et laurier ──
  {
    const s = add({
      id: 'apollon', greek: 'ΑΠΟΛΛΩΝ', phase: 1.3, look: LOOK.gilded, gold, skirt: 2.8, sash: true,
      headwear: laurel(new THREE.MeshStandardMaterial({ color: '#7fae3a', metalness: 0.6, roughness: 0.35 }), 0.82), longHair: true,
    }, 11, 121, 6.5, 0.45, 1.3);
    s.setRest({ shR: [-0.2, 0, -0.2], elR: [-0.7, 0, 0], shL: [-0.6, 0, 0.35], elL: [-1.2, 0, 0], hipR: [-0.1, 0, -0.04], kneeR: [0.18, 0, 0] });
    s.hold('L', makeLyre(gold), R(0.15, 0, -0.1), new THREE.Vector3(0, -0.5, 0.2));
    const cloud = new THREE.Mesh(bumpy(new THREE.SphereGeometry(3.0, 32, 18), 0.18, 1.6), new THREE.MeshStandardMaterial({ color: '#f6d9a8', roughness: 0.95, emissive: '#a86a20', emissiveIntensity: 0.3 }));
    cloud.scale.set(1.3, 0.45, 1.1); cloud.position.y = 0.6;
    s.root.add(cloud);
    s.def.tick = (st, dt, t) => { st.root.position.y = v3(0, 0, 6.5).y + Math.sin(t * 0.8 + 2) * 0.25; };
  }
  // ── Poséidon : bronze patiné, pieds dans l'eau ──
  {
    const s = add({
      id: 'poseidon', greek: 'ΠΟΣΕΙΔΩΝ', phase: 2.1, look: LOOK.verdigris, gold, beard: true, longHair: true, water: true, skirt: 4.4,
      headwear: crown(gold, 0.8, 7, 0.5),
    }, -3.4, 72, 4.8, 0.75);
    s.setRest({ shR: [-0.35, 0, -0.3], elR: [-1.25, 0, 0], shL: [-0.15, 0, 0.25], elL: [-0.5, 0, 0], hipL: [-0.08, 0, 0.03], kneeL: [0.15, 0, 0] });
    const tr = makeTrident(gold);
    s.hold('R', tr, R(0.05, 0, 0.12), new THREE.Vector3(0, -0.35, 0));
    s.tipObj = tr;
  }
  // ── Athéna : ivoire et or, casque, lance, bouclier ──
  {
    const head = helmet(gold, blueCrest, gold);
    const s = add({
      id: 'athena', greek: 'ΑΘΗΝΑ', phase: 3.7, look: LOOK.ivory, female: true, gold, robeTorso: true, skirt: 5.7, skirtFolds: 18, hair: false,
      headwear: head, aegis: new THREE.MeshStandardMaterial({ map: view.makeTex(iconCanvas('athena', 128, '#1a1006', '#e9c77a')), metalness: 0.7, roughness: 0.3 }),
      actions: {
        block: {
          prio: 1, flare: 0.6,
          frames: [
            { t: 0, p: {} },
            { t: 0.18, p: { shL: [-1.45, 0.3, 0.05], elL: [-1.2, 0, 0], spine: [0.1, 0.25, 0] } },
            { t: 0.75, p: { shL: [-1.45, 0.3, 0.05], elL: [-1.2, 0, 0], spine: [0.08, 0.2, 0] } },
            { t: 1.15, p: {} },
          ],
        },
      },
    }, -3.4, 37, 4.8, 0.85);
    s.setRest({ shR: [-0.25, 0, -0.4], elR: [-1.15, 0, 0], shL: [-0.5, 0, 0.3], elL: [-1.3, 0, 0] });
    const sp = makeSpear(gold, gold, 10);
    s.hold('R', sp, R(0, 0, 0.15), new THREE.Vector3(0, -0.35, 0));
    s.tipObj = sp;
    const sh = makeShield(view, 'athena', gold, '#b98a3a');
    sh.position.set(0.55, -1.0, 0.1); sh.rotation.y = Math.PI / 2 - 0.25;
    s.j.elL.add(sh); shadow(sh);
    s.shield = sh;
  }
  // ── Hermès : marbre, pétase ailé, caducée, sandales ailées ──
  {
    const s = add({
      id: 'hermes', greek: 'ΕΡΜΗΣ', phase: 4.4, look: LOOK.marble, gold, skirt: 2.4, sandalWings: true, wingMat,
      headwear: petasos(whiteMarble, wingMat), hair: true,
    }, 55.4, 72, 4.8, -0.75);
    s.setRest({ shR: [-0.3, 0, -0.25], elR: [-0.25, 0, 0], shL: [-0.45, 0, 0.25], elL: [-1.35, 0, 0], hipR: [-0.25, 0, -0.04], kneeR: [0.4, 0, 0], hipL: [0.08, 0, 0.02] });
    const cad = makeCaduceus(gold, snakeMat, wingMat);
    s.hold('L', cad, R(0, 0, -0.1), new THREE.Vector3(0, -0.4, 0));
    s.tipObj = cad;
    s.snakeMat = snakeMat;
    s.def.actions = {
      cheer: { prio: 3, flare: 1, frames: [
        { t: 0, p: {} },
        { t: 0.3, p: { shR: [-2.7, 0, -0.4], elR: [-0.2, 0, 0], shL: [-2.5, 0, 0.5], elL: [-0.6, 0, 0], neck: [-0.3, 0, 0], hipR: [-0.55, 0, 0], kneeR: [0.8, 0, 0] } },
        { t: 1.0, p: { shR: [-2.8, 0, -0.35], elR: [-0.1, 0, 0], shL: [-2.6, 0, 0.45], elL: [-0.5, 0, 0], neck: [-0.35, 0, 0], hipR: [-0.6, 0, 0], kneeR: [0.85, 0, 0] } },
        { t: 1.6, p: {} },
      ] },
    };
    s.def.tick = (st, dt, t) => { st.snakeMat.emissiveIntensity = 0.25 + st.flare * 2; };
  }
  // ── Hadès : obsidienne, couronne aux gemmes, bident ──
  {
    const s = add({
      id: 'hades', greek: 'ΑΔΗΣ', phase: 5.2, look: LOOK.obsidian, gold: M.darkGold,
      beard: true, robeTorso: true, skirt: 5.8, skirtFolds: 12, longHair: true,
      headwear: crown(M.darkGold, 0.8, 11, 0.55, purpleGem),
    }, 55.4, 41, 4.8, -0.85);
    s.setRest({ shR: [-0.35, 0, -0.3], elR: [-1.25, 0, 0], shL: [-0.2, 0, 0.35], elL: [-0.9, 0, 0] });
    const bd = makeBident(M.darkGold, M.obsidian);
    s.hold('R', bd, R(0.05, 0, 0.1), new THREE.Vector3(0, -0.35, 0));
    s.tipObj = bd;
    s.def.tick = (st, dt, t) => {
      if (Math.random() < dt * 14) {
        const p = st.root.localToWorld(new THREE.Vector3((Math.random() - 0.5) * 2.5, 1.9, (Math.random() - 0.5) * 2.5));
        view.emit(view.table.worldToLocal(p), new THREE.Color(Math.random() < 0.3 ? '#ff7adf' : '#7a2cff'), new THREE.Vector3((Math.random() - 0.5) * 0.8, 1.5 + Math.random() * 1.5, (Math.random() - 0.5) * 0.8), 0.9, -1, 1.1);
      }
    };
  }
  // ── Arès : bronze rouge, casque à crinière, lance et bouclier ──
  {
    const s = add({
      id: 'ares', greek: 'ΑΡΗΣ', phase: 6.0, look: LOOK.bronze, gold, skirt: 2.5, skirtFolds: 20, greaves: true, bracers: true, cuirass: gold, sash: false, hair: false,
      headwear: helmet(redBronze, redCrest, gold),
    }, 55.4, 98, 4.8, -0.65);
    s.setRest({ shR: [-0.3, 0, -0.35], elR: [-1.2, 0, 0], shL: [-0.7, 0, 0.3], elL: [-1.3, 0, 0], hipL: [-0.3, 0, 0.05], kneeL: [0.35, 0, 0], hipR: [0.15, 0, -0.06] });
    const sp = makeSpear(gold, wood, 9.5);
    s.hold('R', sp, R(0.1, 0, 0.1), new THREE.Vector3(0, -0.35, 0));
    s.tipObj = sp;
    const sh = makeShield(view, 'ares', gold, '#a0522d');
    sh.position.set(0.55, -1.0, 0.1); sh.rotation.y = Math.PI / 2 - 0.25;
    s.j.elL.add(sh); shadow(sh);
  }

  // ───────────────────────── interface ─────────────────────────
  const api = { gods };
  api.tip = (id) => {
    // statue absente ou pas encore sculptée : point au-dessus de la table plutôt qu'une erreur
    const s = gods[id];
    const o = s && (s.tipObj || s.root);
    if (!o) return new THREE.Vector3(0, 12, 0);
    return o.localToWorld(((o === s.tipObj && o.userData.tip) || new THREE.Vector3(0, 0, 0)).clone());
  };
  api.act = (id, name, o) => gods[id] && gods[id].play(name, o);
  api.all = (name, o) => Object.values(gods).forEach((s) => s.play(name, { force: true, ...o }));
  api.flare = (id, k = 1) => { if (gods[id]) gods[id].flare = Math.max(gods[id].flare, k); };
  // ── calcul des sculptures : Workers en parallèle, sinon une statue par image ──
  const pending = Object.values(gods);
  let workers = [];
  try {
    if (typeof Worker !== 'undefined' && typeof __SCULPT_WORKER__ === 'string') {
      const url = URL.createObjectURL(new Blob([__SCULPT_WORKER__], { type: 'text/javascript' }));
      const n = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
      for (let i = 0; i < n; i++) {
        const w = new Worker(url);
        w.onmessage = (e) => { gods[e.data.id].attachSculpt(e.data.r); next(w); };
        w.onerror = (e) => { api.err = String(e.message || e); workers = []; };
        workers.push(w);
      }
    }
  } catch (e) { workers = []; }
  function next(w) {
    const s = pending.shift();
    if (!s) { w.terminate(); return; }
    w.postMessage({ id: s.id, spec: s.sculptReq });
  }
  for (const w of workers) next(w);
  api.debug = () => ({ workers: workers.length, pending: pending.length, done: Object.values(gods).filter((s) => s.sculpted).length, err: api.err });
  // balls : [{x, y, speed}] en coordonnées de table
  api.update = (dt, t, target, balls = []) => {
    if (!workers.length && pending.length) { const s = pending.shift(); s.attachSculpt(sculptStatue(s.sculptReq)); }
    for (const s of Object.values(gods)) {
      let dmin = 1e9, fast = 0;
      for (const b of balls) { const d = Math.hypot(b.x - s.tx, b.y - s.ty); if (d < dmin) { dmin = d; fast = b.speed; } }
      const nearT = dmin < 26 ? Math.min(1, (26 - dmin) / 16) : 0;
      s.near += (nearT - s.near) * Math.min(1, dt * 4);
      // la bille file devant la statue : elle réagit
      if (dmin < 15 && fast > 220 && t - s.lastReact > 4.5 && !s.act) {
        s.lastReact = t;
        s.play(Math.random() < 0.5 ? 'point' : 'cheer');
        s.flare = Math.max(s.flare, 0.8);
        if (api.onReact) api.onReact(s.id);
      }
      s.update(dt, t, target);
    }
  };
  return api;
}
