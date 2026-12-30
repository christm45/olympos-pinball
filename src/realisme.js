// Rendu réaliste : lieu photographié (éclairage, reflets, horizon), matières photographiées, objets numérisés,
// puis reflets du plateau, ombres de contact et flou d'objectif. Ressources Poly Haven, licence CC0 (domaine public).
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import R from 'ressources';

const v3 = (x, y, h = 0) => new THREE.Vector3(x - 26, h, 50 - y), SOL = -14;
const image = (n) => new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = non; i.src = 'data:image/jpeg;base64,' + R[n]; });
const texture = async (n, srgb = true) => { const t = new THREE.Texture(await image(n)); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };

// ───────── grain des matières : relief et nuances photographiés, posés selon la couleur de la pièce ─────────
// 0 peinture, 1 bois, 2 pierre ou peau, 3 feuillage, 4 tissu ou laine ; -1 : choisi d'après la couleur
const uGrain = { value: null };
export function grainer(mat, classe = -1, force = 1, taille = 7) {
  if (mat.userData.grain) return mat; mat.userData.grain = true;
  mat.onBeforeCompile = (s) => {
    s.uniforms.tGrain = uGrain;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGP; varying vec3 vGN; varying mat3 vGM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGP = position; vGN = normal; vGM = normalMatrix;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vGP; varying vec3 vGN; varying mat3 vGM; uniform sampler2D tGrain; vec3 gT = vec3(0.5); vec3 gU; vec3 gV; float gK = 0.0; float gR = 0.0;
      void grain(vec3 rgb){
        float c = ${classe.toFixed(1)}; float k = ${force.toFixed(2)};
        if (c < 0.0) { vec3 q = pow(max(rgb, 0.0), vec3(0.4545)); float a = max(q.r, max(q.g, q.b)), b = min(q.r, min(q.g, q.b)), s = (a - b) / max(a, 0.001);
          float h = a - b < 0.001 ? 0.0 : a == q.r ? (q.g - q.b) / (a - b) : a == q.g ? 2.0 + (q.b - q.r) / (a - b) : 4.0 + (q.r - q.g) / (a - b);
          if (h > 0.2 && h < 0.85 && s > 0.3 && a < 0.8) { c = 1.0; k *= 1.0; } else if (h > 1.1 && h < 2.7 && s > 0.25) { c = 3.0; k *= 1.0; } else if (s < 0.24 && a > 0.88) { c = 4.0; k *= 0.55; } else if (s < 0.24) { c = 2.0; k *= 0.8; } else { c = 0.0; k *= 0.45; } }
        vec3 an = abs(vGN); vec2 p; if (an.y >= an.x && an.y >= an.z) { p = vGP.xz; gU = vec3(1,0,0); gV = vec3(0,0,1); } else if (an.x >= an.z) { p = vGP.zy; gU = vec3(0,0,1); gV = vec3(0,1,0); } else { p = vGP.xy; gU = vec3(1,0,0); gV = vec3(0,1,0); }
        p /= ${taille.toFixed(1)}; vec2 f = fract(p); vec2 uv = vec2(f.x, 1.0 - (c + clamp(f.y, 0.01, 0.99)) / 5.0); vec2 dx = dFdx(p), dy = dFdy(p); gT = textureGrad(tGrain, uv, vec2(dx.x, -dx.y / 5.0), vec2(dy.x, -dy.y / 5.0)).rgb; gK = k; gR = c == 0.0 ? -0.18 : c == 3.0 || c == 4.0 ? 0.16 : 0.0; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ngrain(diffuseColor.rgb); diffuseColor.rgb *= 1.0 + (gT.b - 0.5) * 1.15 * gK;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + gR * gK - (gT.b - 0.5) * 0.35 * gK, 0.06, 1.0);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec2 r = (gT.rg - 0.5) * 1.5 * gK; normal = normalize(normal + vGM * (gU * r.x + gV * r.y)); }');
  };
  mat.customProgramCacheKey = () => `grain${classe}:${force}:${taille}`; return mat;
}

// ───────── passe d'écran : ombres de contact, reflets du plateau verni, flou d'objectif des plans filmés ─────────
const FRAG = `
  uniform sampler2D tDiffuse; uniform highp sampler2D tDepth; uniform mat4 pInv; uniform mat4 proj; uniform mat4 v2t; uniform mat4 t2v; uniform vec2 res; uniform float ao; uniform float refl; uniform float flou; uniform float foyer; varying vec2 vUv;
  vec3 vue(vec2 uv){ float d = texture2D(tDepth, uv).r; vec4 p = pInv * vec4(vec3(uv, d) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }
  float bruit(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  void main(){
    vec4 c0 = texture2D(tDiffuse, vUv); vec3 col = c0.rgb; float d0 = texture2D(tDepth, vUv).r; vec3 p = vue(vUv); float z = d0 > 0.99999 ? 600.0 : -p.z; vec2 px = 1.0 / res; float b = bruit(gl_FragCoord.xy);
    if (d0 < 0.99999) {
      vec3 px1 = vue(vUv + vec2(px.x, 0.0)) - p, px2 = p - vue(vUv - vec2(px.x, 0.0)), py1 = vue(vUv + vec2(0.0, px.y)) - p, py2 = p - vue(vUv - vec2(0.0, px.y));
      vec3 n = normalize(cross(abs(px1.z) < abs(px2.z) ? px1 : px2, abs(py1.z) < abs(py2.z) ? py1 : py2));
      if (ao > 0.0 && z < 260.0) {
        float R = 3.2, ray = R * proj[1][1] * 0.5 / z, o = 0.0;
        for (int i = 0; i < 12; i++) { float f = (float(i) + b) / 12.0, a = (float(i) + b) * 2.399963; vec2 u = vUv + vec2(cos(a) * res.y / res.x, sin(a)) * ray * f; vec3 v = vue(u) - p; float l = dot(v, v); o += max(0.0, dot(v, n) - 0.06 - z * 0.0012) / (l + 0.25) * smoothstep(R * R, 0.0, l); }
        float occ = clamp(1.0 - o * ao * 0.42, 0.25, 1.0); col *= mix(occ, 1.0, smoothstep(0.55, 1.3, max(col.r, max(col.g, col.b))));
      }
      vec3 t = (v2t * vec4(p, 1.0)).xyz;
      if (refl > 0.0 && abs(t.y) < 0.32 && abs(t.x) < 26.2 && t.z < 58.0 && t.z > -58.0) {
        vec3 nt = normalize(mat3(v2t) * n);
        if (nt.y > 0.95) {
          vec3 e = normalize(mat3(v2t) * p), r = vec3(e.x, abs(e.y), e.z) + vec3(b - 0.5, 0.0, bruit(gl_FragCoord.yx + 7.0) - 0.5) * 0.035; float pas = 0.35, s = 0.25 + b * 0.35; vec3 q = vec3(0.0); float a = 0.0;
          for (int i = 0; i < 22; i++) { vec3 w = t + r * s; vec4 v = t2v * vec4(w, 1.0); vec4 k = proj * v; vec2 u = k.xy / k.w * 0.5 + 0.5; if (u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0) break; float dz = -v.z + vue(u).z; if (dz > 0.05 && dz < 0.7 + pas * 1.6) { q = min(texture2D(tDiffuse, u).rgb, vec3(0.9)); vec2 g = smoothstep(vec2(0.0), vec2(0.08), u) * smoothstep(vec2(0.0), vec2(0.08), 1.0 - u); a = g.x * g.y * smoothstep(24.0, 4.0, s); break; } s += pas; pas *= 1.13; }
          float fr = 0.13 + 0.5 * pow(1.0 - abs(e.y), 3.0); col = mix(col, q, a * fr * refl);
        }
      }
    }
    if (flou > 0.01) {
      float k = clamp(abs(z - foyer) / z - 0.12, 0.0, 1.0) * flou * 9.0; if (k > 0.4) { vec3 s = col; float n = 1.0; for (int i = 0; i < 20; i++) { float r = sqrt((float(i) + b) / 20.0), a = float(i) * 2.399963 + b * 6.283; vec2 u = vUv + vec2(cos(a), sin(a)) * r * k * px * (res.y / 900.0); float zu = -vue(u).z; float w = zu > foyer * 0.88 && zu < foyer * 1.12 && zu < z ? 0.08 : 1.0; s += min(texture2D(tDiffuse, u).rgb, vec3(2.5)) * w; n += w; } col = s / n; }
    }
    gl_FragColor = vec4(col, c0.a);
  }`;
export class PasseReelle extends Pass {
  constructor(vue) {
    super(); this.v = vue; this.w = 0; const M = () => ({ value: new THREE.Matrix4() }); this.u = { tDiffuse: { value: null }, tDepth: { value: null }, pInv: M(), proj: M(), v2t: M(), t2v: M(), res: { value: new THREE.Vector2(1, 1) }, ao: { value: 1 }, refl: { value: 1 }, flou: { value: 0 }, foyer: { value: 60 } };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FRAG }); this.fsq = new FullScreenQuad(this.mat);
  }
  setSize(w, h) { this.u.res.value.set(w, h); }
  render(r, ecrit, lu) {
    const u = this.u, c = this.v.camera; u.tDiffuse.value = lu.texture; u.tDepth.value = lu.depthTexture; u.pInv.value.copy(c.projectionMatrixInverse); u.proj.value.copy(c.projectionMatrix);
    u.v2t.value.copy(this.v.table.matrixWorld).invert().multiply(c.matrixWorld); u.t2v.value.copy(u.v2t.value).invert(); r.setRenderTarget(this.renderToScreen ? null : ecrit); this.fsq.render(r);
  }
}

// ───────── lieux ─────────
// ciel : [teinte, rotation, début du ciel (1 = zénith)] ; sol : [teinte, répétitions, relief, rugosité] ; env : force
const LIEUX = {
  ferme: { ciel: ['#c8b0a0', 0.35], sol: ['#b8d890', 13, 1.6, 0.95, 0.24], env: 0.75 },
  zoo: { ciel: ['#a8b4d8', 0.2], sol: ['#7c9484', 11, 1.8, 0.85, 0.16], env: 0.6 },
  caraibes: { ciel: ['#a08c94', 0.5], mer: '#0d4552', env: 0.5 },
  espace: { ciel: ['#c8c0ff', 0.1, 0.56], sol: ['#b4b4dc', 9, 2.2, 1, 0.12], env: 0.5 },
  fete: { ciel: ['#a898c0', 0.25], sol: ['#8a78a8', 20, 1.3, 0.45, 0.06], env: 0.62 },
  grenier: { ciel: ['#8a8098', 0.3], sol: ['#b8a098', 9, 1.2, 0.55, 0.14], env: 0.5 },
  mesa: { env: 0.5 }, olympe: null,
};
// objets numérisés : [modèle, x, y, hauteur, taille, orientation, teinte]
const BORD = 5.1, G = -3.4, D = 55.4;
const OBJETS = {
  ferme: [['tonneau', G, 30, BORD, 4.4, 0.4], ['caisse', G, 58, BORD, 4.2, 1.5], ['lanterne', G, 63, BORD, 3.6, 0], ['tonneau', D, 22, BORD, 4.4, 1], ['tonneau', D, 27, BORD, 3.8, 2], ['lanterne', D, 78, BORD, 3.6, 0], ['buisson', -20, 30, SOL, 14, 0], ['buisson', 72, 52, SOL, 15, 2], ['rocher', -24, 62, SOL, 9, 1], ['caisse', 66, 34, SOL, 9, 0.5], ['tonneau', 74, 30, SOL, 9, 0]],
  zoo: [['lion', G, 66, BORD, 5.4, 1.2], ['lion', D, 70, BORD, 5.4, -1.2], ['fougere', G, 34, BORD, 4.6, 0], ['fougere', D, 30, BORD, 4.6, 1], ['fougere', -16, 34, SOL, 17, 0], ['fougere', 70, 38, SOL, 18, 2], ['buisson', -26, 50, SOL, 17, 1], ['rocher', 74, 60, SOL, 13, 0], ['rocher', -22, 22, SOL, 9, 2], ['fougere', 67, 76, SOL, 16, 4], ['elephant', 9, 113, 0, 5, 0.5], ['fougere', 43, 118, 0, 7, 3]],
  caraibes: [['tonneau', G, 30, BORD, 4.4, 0], ['tonneau', G, 34.6, BORD, 4, 1], ['caisse', D, 24, BORD, 4.4, 1.5], ['lanterne', D, 30, BORD, 3.6, 0], ['coffre', D, 60, BORD, 4.2, -1.57], ['lanterne', G, 66, BORD, 3.6, 0], ['rocher', -22, 40, SOL - 1, 15, 0], ['rocher', 74, 36, SOL - 1, 13, 2], ['rocher', 60, 70, SOL - 1, 12, 1]],
  espace: [['rocher', -22, 32, SOL - 1, 13, 0, '#8a88b0'], ['rocher', -30, 68, SOL - 1, 19, 2, '#8a88b0'], ['rocher', 104, 62, SOL - 1, 16, 1, '#8a88b0'], ['rocher', 70, 20, SOL - 1, 11, 4, '#8a88b0']],
  fete: [['lampadaire', G, 22, BORD, 11, 0], ['lampadaire', D, 22, BORD, 11, 0], ['lampadaire', G, 92, BORD, 11, 0], ['lampadaire', D, 92, BORD, 11, 0], ['canard', D, 34, BORD, 4.4, -0.6], ['canard', D, 40, BORD, 3.2, -0.9], ['cheval', G, 40, BORD, 6.4, 0.9], ['lampadaire', -22, 40, SOL, 26, 0], ['lampadaire', 72, 40, SOL, 26, 0], ['caisse', 68, 30, SOL, 8, 1]],
  grenier: [['canard', G, 26, BORD, 4, 0.6], ['elephant', D, 30, BORD, 5, -0.7], ['lanterne', D, 62, BORD, 4.4, 0], ['fauteuil', -30, 64, SOL, 36, 0.8], ['coffre', 80, 66, SOL, 26, -0.7], ['caisse', -26, 26, SOL, 17, 0.4], ['cheval', 74, 34, SOL, 22, -0.6], ['lanterne', 68, 46, SOL, 13, 0], ['tonneau', -34, 96, SOL, 24, 0], ['caisse', 88, 98, SOL, 24, 0.9]],
  mesa: [], olympe: [],
};

async function eclairer(v, id, force) {
  const im = await image('env_' + id), c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, 512, 256).data, f = new Float32Array(512 * 256 * 4);
  for (let y = 0; y < 256; y++) for (let i = 0; i < 512; i++) { const s = (y * 512 + i) * 4, o = ((255 - y) * 512 + i) * 4; for (let k = 0; k < 3; k++) { const q = Math.min(0.985, (d[s + k] / 255) ** 2.2); f[o + k] = q / (1 - q); } f[o + 3] = 1; }
  const t = new THREE.DataTexture(f, 512, 256, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(v.renderer); v.scene.environment = pm.fromEquirectangular(t).texture; v.scene.environmentIntensity = force; t.dispose(); pm.dispose();
}
// vagues : relief périodique calculé une fois, deux nappes qui glissent l'une sur l'autre
function vagues() {
  const n = 256, a = new Uint8Array(n * n * 4), O = [[2, 1, 1], [1, -3, 0.8], [4, 3, 0.5], [-5, 4, 0.4], [7, -2, 0.3], [6, 9, 0.22], [-11, 5, 0.16], [13, 8, 0.12]];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let gx = 0, gy = 0; O.forEach(([i, j, k], m) => { const c = Math.cos(((i * x + j * y) / n) * Math.PI * 2 + m * 1.7) * k; gx += (c * i) / 5; gy += (c * j) / 5; }); const l = Math.hypot(gx, gy, 1), o = (y * n + x) * 4; a[o] = 127 - (gx / l) * 127; a[o + 1] = 127 - (gy / l) * 127; a[o + 2] = 127 + 127 / l; a[o + 3] = 255; }
  const t = new THREE.DataTexture(a, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
async function lieu(v, id, L) {
  const T = v.table;
  if (L.ciel) {
    const im = await image('ciel_' + id), t = new THREE.Texture(im); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; const bas = L.ciel[2];
    // la photo entoure la table ; la brume du sol prend la couleur de son horizon
    const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 64, 32); const yh = bas ? Math.round(32 * (1 - bas)) - 1 : 15, d = x.getImageData(0, yh, 64, 1).data; let r = 0, g = 0, b = 0; for (let i = 0; i < 256; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    const teinte = new THREE.Color(L.ciel[0]), br = new THREE.Color().setRGB(r / 16320, g / 16320, b / 16320, THREE.SRGBColorSpace).multiply(teinte); v.scene.fog.color.copy(br); v.scene.background = br.clone();
    const geo = bas ? new THREE.SphereGeometry(420, 64, 24, 0, Math.PI * 2, 0, Math.PI * 0.53) : new THREE.SphereGeometry(420, 64, 32); if (bas) { t.repeat.set(1, 1 - bas); t.offset.set(0, bas); }
    const s = v.cielPhoto || (v.cielPhoto = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }))); s.geometry = geo; s.material.map = t; s.material.color.copy(teinte); s.material.needsUpdate = true; s.rotation.y = L.ciel[1] * Math.PI * 2; s.position.y = SOL - 2; s.renderOrder = -5; s.frustumCulled = false; if (!s.parent) T.add(s);
  }
  const sol = v.solPhoto || (v.solPhoto = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial())); if (!sol.parent) { sol.position.copy(v3(26, 50, SOL)); sol.receiveShadow = true; T.add(sol); }
  if (L.mer) {
    const n1 = vagues(); n1.repeat.set(26, 26); const m = new THREE.MeshPhysicalMaterial({ color: L.mer, roughness: 0.16, metalness: 0, normalMap: n1, normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 1.5, emissive: '#0a5a66', emissiveIntensity: 0.16 }); sol.material = m; v.merMat = m;
    v.anim.push((dt) => { n1.offset.x = (n1.offset.x + dt * 0.02) % 1; n1.offset.y = (n1.offset.y + dt * 0.031) % 1; });
    if (v.lagon) { const n2 = n1.clone(); n2.repeat.set(5, 2); n2.needsUpdate = true; v.lagon.material = new THREE.MeshPhysicalMaterial({ color: '#1a8a94', roughness: 0.12, normalMap: n2, normalScale: new THREE.Vector2(0.4, 0.4), emissive: '#0f6a78', emissiveIntensity: 0.18, envMapIntensity: 1.4 }); v.anim.push((dt) => { n2.offset.x = (n2.offset.x + dt * 0.03) % 1; }); }
  } else if (L.sol) {
    const [c, n, k, ru, lu = 0] = L.sol, [a, b] = await Promise.all([texture('sol_' + id), texture('relief_' + id, false)]); for (const t of [a, b]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(n, n); t.anisotropy = 12; }
    sol.material = new THREE.MeshStandardMaterial({ map: a, normalMap: b, normalScale: new THREE.Vector2(k, k), color: c, roughness: ru, envMapIntensity: 0.9, emissive: c, emissiveMap: a, emissiveIntensity: lu });
  }
}
const chargeur = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), modeles = {};
const octets = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
// objet numérisé posé au sol, ramené à la taille voulue (sa plus grande dimension)
export async function objet(nom, taille, teinte) {
  const g = await (modeles[nom] || (modeles[nom] = chargeur.parseAsync(octets(R['obj_' + nom]), '').then((q) => q.scene))), o = g.clone(true), b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = taille / Math.max(s.x, s.y, s.z), r = new THREE.Group();
  o.position.sub(new THREE.Vector3(c.x, b.min.y, c.z)); r.add(o); r.scale.setScalar(k); r.traverse((m) => { if (!m.isMesh) return; m.castShadow = m.receiveShadow = true; const M = m.material; M.envMapIntensity = 1.3; if (M.transmission) { M.transmission = 0; M.transparent = true; M.opacity = 0.35; } if (M.map) M.map.anisotropy = 4; if (teinte) { m.material = M.clone(); m.material.color.set(teinte); m.material.map = null; m.material.metalness = 0; m.material.metalnessMap = null; } }); const w = new THREE.Group(); w.add(r); return w;
}
// lumière d'ambiance de la table (refaite aussi quand la carte graphique a redémarré)
export async function eclairage(v) { const id = v.th ? v.th.id : 'olympe', L = LIEUX[id]; if (L) await eclairer(v, id, L.env); }
export async function realisme(v) {
  const id = v.th ? v.th.id : 'olympe', L = LIEUX[id]; if (!L) return;
  if (!v.mobile) uGrain.value.image = await image('grain').then((i) => { uGrain.value.needsUpdate = true; return i; });
  await Promise.all([eclairer(v, id, L.env), L.ciel ? lieu(v, id, L) : null]);      // Turbo Mesa garde sa ville et son désert
  await Promise.all((OBJETS[id] || []).map(async ([n, x, y, h, t, r, c]) => { const o = await objet(n, t, c); o.position.copy(v3(x, y, h)); o.rotation.y = r; v.table.add(o); }));
  if (v.remplacer) await v.remplacer(objet);
}
// texture vide en attendant l'image : les programmes sont compilés une seule fois
uGrain.value = new THREE.Texture(); uGrain.value.anisotropy = 4; uGrain.value.colorSpace = THREE.NoColorSpace; uGrain.value.generateMipmaps = true; uGrain.value.minFilter = THREE.LinearMipmapLinearFilter;
