// Le sanctuaire autour de la table : la machine flotte au-dessus d'une mer de nuages,
// entourée d'îles célestes portant les temples des dieux, le mont Olympe au fond.
// Effets vivants : cascades, braseros, oiseaux, débris en orbite, lucioles divines, éclairs dans les nuages,
// et chaque île réagit quand son dieu se manifeste sur la table.
import * as THREE from 'three';
import { GOD } from './table.js';
import { templeDeluxe, columnGeometry, fluteTex, flameTex } from './architecture.js';

const C = (c) => new THREE.Color(c);

// ── bruit de valeur 3D (déterministe) ──
function hash3(x, y, z) { let h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(xf), v = s(yf), w = s(zf);
  let r = 0;
  for (let k = 0; k < 8; k++) {
    const dx = k & 1, dy = (k >> 1) & 1, dz = (k >> 2) & 1;
    r += hash3(xi + dx, yi + dy, zi + dz) * (dx ? u : 1 - u) * (dy ? v : 1 - v) * (dz ? w : 1 - w);
  }
  return r;
}
const fbm = (x, y, z) => noise3(x, y, z) * 0.55 + noise3(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise3(x * 4.3, y * 4.3, z * 4.3) * 0.15;

const MOON = new THREE.Vector3(-0.35, 0.8, -0.5).normalize();

// île flottante : plateau plat, falaises déchiquetées, pointe rocheuse dessous
function islandGeometry(r, depth, seed) {
  let g = new THREE.CylinderGeometry(r, r * 0.12, depth, 64, 22, false);
  g.translate(0, -depth / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x), rr = Math.hypot(x, z);
    if (rr < 1e-3) { if (y < -depth + 0.1) p.setY(i, y - depth * 0.15 * fbm(seed, 0, 0)); continue; }
    const k = -y / depth;                       // 0 en haut → 1 en bas
    const nn = fbm(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6, y * 0.18 + seed);
    const ridge = 1 - Math.abs(fbm(Math.cos(a) * 4 + seed, Math.sin(a) * 4, y * 0.4) * 2 - 1);
    let s = 1 + (nn - 0.5) * (0.25 + 0.6 * k) + (ridge - 0.5) * 0.18 * k;
    if (y > -0.01) s = 1 + (nn - 0.5) * 0.12;    // bord du plateau à peine irrégulier
    p.setX(i, x * s); p.setZ(i, z * s);
    if (y < -0.01) p.setY(i, y - (nn - 0.5) * depth * 0.12 * k);
  }
  g.computeVertexNormals();
  return g;
}

// roche réaliste : strates, fissures, relief (bump par dérivées), herbe sur les plateaux,
// lune, ciel, rebond violet des nuages, contre-jour doré, lueur des braseros, brume au loin
const ROCK_GLSL = `
  float h3(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7))) * 43758.5453); }
  float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float fbm3(vec3 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*n3(p); p=p*2.07+vec3(3.1,1.7,5.3); a*=0.5; } return v; }
`;
export function rockMaterial(o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      moon: { value: MOON.clone() }, texScale: { value: o.texScale || 1 }, snow: { value: o.snow ?? 1e4 },
      rockA: { value: C(o.rockA || '#6a5c52') }, rockB: { value: C(o.rockB || '#b8a68e') },
      grass: { value: C(o.grass || '#5a6440') }, fireP: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] },
      fireC: { value: C(o.fireC || '#ff9a40') }, fireK: { value: 0 }, haze: { value: C('#120b1c') }, hazeNear: { value: o.hazeNear || 140 }, hazeFar: { value: o.hazeFar || 520 },
      glow: { value: 0 }, glowC: { value: C('#ffffff') },
    },
    extensions: { derivatives: true },
    vertexShader: `varying vec3 vL; varying vec3 vW; varying vec3 vN;
      void main(){ vL = position; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: ROCK_GLSL + `
      uniform vec3 moon; uniform float texScale; uniform float snow; uniform vec3 rockA; uniform vec3 rockB; uniform vec3 grass;
      uniform vec3 fireP[4]; uniform vec3 fireC; uniform float fireK; uniform vec3 haze; uniform float hazeNear; uniform float hazeFar;
      uniform float glow; uniform vec3 glowC;
      varying vec3 vL; varying vec3 vW; varying vec3 vN;
      void main(){
        vec3 p = vL * texScale;
        vec3 N = normalize(vN);
        // hauteur de relief : strates + grain + fissures
        float warp = fbm3(p * 0.25);
        float strata = sin(p.y * 2.6 + warp * 6.0) * 0.5 + 0.5;
        float grain = fbm3(p * 0.9);
        float crackN = fbm3(p * 0.6 + 11.0);
        float crack = smoothstep(0.035, 0.0, abs(crackN - 0.5));
        float hgt = strata * 0.35 + grain * 0.6 - crack * 0.8;
        // bump (gradient de surface par dérivées écran)
        vec3 dpx = dFdx(vW), dpy = dFdy(vW);
        float hx = dFdx(hgt), hy = dFdy(hgt);
        vec3 r1 = cross(dpy, N), r2 = cross(N, dpx);
        float det = dot(dpx, r1);
        vec3 grad = sign(det) * (hx * r1 + hy * r2);
        N = normalize(abs(det) * N - grad * 0.55);
        // matière
        vec3 col = mix(rockA, rockB, strata * 0.6 + grain * 0.4);
        col *= 0.8 + 0.4 * fbm3(p * 0.5 + 4.0);
        col = mix(col, col * vec3(0.9, 0.95, 0.82), smoothstep(0.6, 0.8, fbm3(p * 0.4 + 7.0)) * 0.35);   // lichen
        float topK = smoothstep(0.72, 0.9, N.y) * smoothstep(-0.6, -0.05, vL.y);
        vec3 g = grass * (0.7 + 0.6 * grain) * mix(vec3(1.0), vec3(1.25, 1.1, 0.8), smoothstep(0.5, 0.7, fbm3(p * 0.8 + 2.0)));
        col = mix(col, g, topK);
        // neige (montagnes)
        float sn = smoothstep(snow - 6.0, snow + 6.0, vL.y + (fbm3(p * 0.2) - 0.5) * 30.0) * smoothstep(0.25, 0.6, N.y + 0.25);
        col = mix(col, vec3(0.86, 0.84, 0.95), sn);
        col *= 1.0 - crack * (texScale < 0.5 ? 0.18 : 0.45);
        // éclairage
        float dif = max(0.0, dot(N, moon) * 0.8 + 0.2);
        vec3 V = normalize(cameraPosition - vW);
        float rim = pow(1.0 - max(0.0, dot(N, V)), 3.0);
        vec3 amb = mix(vec3(0.20, 0.13, 0.30), vec3(0.12, 0.13, 0.22), N.y * 0.5 + 0.5);
        float ao = 0.45 + 0.55 * smoothstep(-40.0, 0.0, vL.y) ;
        vec3 light = vec3(0.85, 0.8, 0.98) * dif * 1.1 + amb * ao * 1.3;
        light += vec3(0.9, 0.55, 0.25) * rim * 0.35 * max(0.0, -N.z * 0.5 + 0.5);
        // lueur des braseros
        for (int i = 0; i < 4; i++) { vec3 d = fireP[i] - vL; float l = length(d); light += fireC * fireK * max(0.0, dot(N, d / l) * 0.6 + 0.4) * 14.0 / (1.0 + l * l * 0.25); }
        light += glowC * glow * 0.6 * (0.4 + topK);
        col *= light;
        // brume / distance
        float dist = length(vW - cameraPosition);
        col = mix(col, haze, smoothstep(hazeNear, hazeFar, dist));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// ── cumulus en volume : bouffées instanciées (une seule passe), éclairées par le haut ──
function cumulusAtlas() {
  // 2×2 variantes calculées au pixel : masse cotonneuse (fbm) dans une enveloppe douce ;
  // R = densité, G = éclairage (densité décalée vers la lune : bords éclairés, cœur dans l'ombre)
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S * 2;
  const g = cv.getContext('2d');
  const img = g.createImageData(S * 2, S * 2), d = img.data;
  const dens = (v, x, y) => {
    const nx = (x - 128) / 118, ny = (y - 150) / 82;
    let env = 1 - (nx * nx + ny * ny * (ny < 0 ? 0.8 : 2.2));
    if (env <= 0) return 0;
    const n = fbm(x / 34 + v * 9.1, y / 34 + v * 3.7, v * 1.3) * 0.65 + fbm(x / 13 + v * 5, y / 13, v + 7) * 0.35;
    return Math.max(0, Math.min(1, (env * 1.25 + n - 0.95) * 2.2));
  };
  for (let v = 0; v < 4; v++) {
    const ox = (v % 2) * S, oy = Math.floor(v / 2) * S;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const a = dens(v, x, y);
      const i = ((oy + y) * S * 2 + ox + x) * 4;
      if (a <= 0) { d[i] = d[i + 1] = d[i + 2] = 0; d[i + 3] = 255; continue; }
      const l = dens(v, x + 9, y + 12);           // ce qui est entre ce point et la lune (en haut à gauche)
      const lit = Math.max(0, Math.min(1, 1 - l * 0.9 + (150 - y) / 260));
      d[i] = a * 255; d[i + 1] = lit * 255; d[i + 2] = 0; d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

function cumulusMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: cumulusAtlas() }, time: { value: 0 }, flash: { value: 0 }, flashW: { value: new THREE.Vector3() }, glow: { value: 0 }, glowC: { value: C('#ffd23f') } },
    transparent: true, depthWrite: false, fog: false,
    vertexShader: `attribute vec4 aInfo; varying vec2 vUv; varying float vShade; varying float vDist; varying float vFl; varying float vY;
      uniform float time; uniform float flash; uniform vec3 flashW;
      void main(){
        vec4 c = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sc = length(instanceMatrix[0].xyz);
        c.x += sin(time * 0.03 + aInfo.w * 6.28) * 4.0;
        c.y += sin(time * 0.11 + aInfo.w * 17.0) * 0.6;
        vec4 mv = viewMatrix * c;
        mv.xy += position.xy * sc;
        gl_Position = projectionMatrix * mv;
        float v = aInfo.x; vec2 o = vec2(mod(v, 2.0), floor(v / 2.0)) * 0.5;
        vUv = o + (uv * 0.5);
        if (aInfo.z > 0.5) vUv.x = o.x + 0.5 - uv.x * 0.5;
        vShade = aInfo.y; vDist = -mv.z; vY = c.y;
        vFl = flash * exp(-pow(length(c.xyz - flashW), 2.0) / 9000.0);
      }`,
    fragmentShader: `uniform sampler2D map; uniform float glow; uniform vec3 glowC; varying vec2 vUv; varying float vShade; varying float vDist; varying float vFl; varying float vY;
      void main(){
        vec4 t = texture2D(map, vUv);
        float a = clamp(t.r, 0.0, 1.0);
        if (a < 0.01) discard;
        float l = clamp(t.g, 0.0, 1.0);
        vec3 shadow = vec3(0.05, 0.035, 0.09), lit = vec3(0.50, 0.46, 0.60) * vShade;
        vec3 c = mix(shadow, lit, l);
        c += vec3(0.55, 0.32, 0.16) * pow(l, 3.0) * 0.25;       // liseré doré de l'aube
        c += vec3(0.75, 0.82, 1.0) * vFl * (0.4 + l);           // éclair dans la masse
        c += glowC * glow * 0.25 * l;
        c = mix(c, vec3(0.09, 0.05, 0.12), smoothstep(160.0, 560.0, vDist));
        a *= smoothstep(12.0, 40.0, vDist);                     // pas de bouffée collée à la caméra
        gl_FragColor = vec4(c, a * 0.8);
      }`,
  });
}

// dalles du parvis
function plazaTex(tint) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#b9ae98'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) for (let x = (y / 32) % 2 ? 16 : 0; x < 256; x += 32) {
    const v = 150 + Math.floor(Math.random() * 60);
    g.fillStyle = `rgb(${v + 20},${v + 12},${v})`; g.fillRect(x + 1, y + 1, 30, 30);
  }
  g.strokeStyle = tint; g.lineWidth = 5;
  g.beginPath(); g.arc(128, 128, 110, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(128, 128, 96, 0, Math.PI * 2); g.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ── ciel : dégradé nocturne, aube dorée derrière l'Olympe, étoiles scintillantes, nébuleuse ──
function skyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, flash: { value: 0 }, flashC: { value: C('#cfe0ff') } },
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float time; uniform float flash; uniform vec3 flashC; varying vec3 vD;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
      float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      void main(){
        vec3 d = normalize(vD);
        float up = d.y;
        vec3 top = vec3(0.010,0.008,0.028), mid = vec3(0.05,0.028,0.09), hor = vec3(0.14,0.075,0.15);
        vec3 c = mix(hor, mid, smoothstep(-0.05, 0.25, up));
        c = mix(c, top, smoothstep(0.25, 0.85, up));
        // aube dorée derrière le mont Olympe (vers -z)
        float back = pow(max(0.0, -d.z), 6.0) * smoothstep(0.35, -0.02, up);
        c += vec3(0.55,0.30,0.10) * back * 0.55;
        // nébuleuse
        float neb = n3(d * 3.0 + vec3(0.0, time * 0.004, 0.0)) * n3(d * 7.0) ;
        c += vec3(0.20,0.08,0.30) * smoothstep(0.25, 0.7, neb) * 0.35 * smoothstep(0.0, 0.5, up);
        c += vec3(0.05,0.18,0.25) * smoothstep(0.35, 0.8, n3(d * 4.0 + 7.0)) * 0.18 * smoothstep(0.1, 0.6, up);
        // étoiles
        vec3 g = d * 220.0; vec3 id = floor(g);
        float s = h(id);
        if (s > 0.985) {
          float tw = 0.6 + 0.4 * sin(time * (2.0 + s * 9.0) + s * 60.0);
          float r = length(fract(g) - 0.5);
          c += vec3(1.0, 0.95, 0.85) * smoothstep(0.35, 0.0, r) * tw * smoothstep(-0.05, 0.3, up) * (s - 0.985) * 70.0 * 0.12;
        }
        c += flashC * flash * 0.25 * smoothstep(-0.1, 0.4, up);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}

// ── mer de nuages : texture de bruit périodique calculée une fois, puis 4 lectures par pixel ──
function cloudNoiseTex() {
  const S = 256, cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const g = cv.getContext('2d'), img = g.createImageData(S, S), d = img.data;
  // bruit de valeur périodique (pavable) : grille de période P
  const per = (x, y, P, seed) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const h = (i, j) => hash3(((i % P) + P) % P, ((j % P) + P) % P, seed);
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
  };
  const fbmP = (x, y, base, seed) => { let v = 0, a = 0.5, f = base; for (let o = 0; o < 5; o++) { v += a * per(x * f, y * f, f, seed + o); a *= 0.5; f *= 2; } return v; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, i = (y * S + x) * 4;
    d[i] = fbmP(u, v, 4, 1) * 255;
    d[i + 1] = fbmP(u, v, 8, 9) * 255;
    d[i + 2] = fbmP(u, v, 16, 17) * 255;
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  return t;
}
let NOISE = null;
function cloudMaterial() {
  NOISE = NOISE || cloudNoiseTex();
  return new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 }, flash: { value: 0 }, flashP: { value: new THREE.Vector2() }, flashC: { value: C('#cfe0ff') },
      glow: { value: 0 }, glowC: { value: C('#ffd23f') }, opa: { value: 1 }, noise: { value: NOISE },
    },
    transparent: true, depthWrite: false, fog: false,
    vertexShader: `varying vec2 vP; varying vec3 vW; void main(){ vP = position.xy; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float time; uniform float flash; uniform vec2 flashP; uniform vec3 flashC; uniform float glow; uniform vec3 glowC; uniform float opa; uniform sampler2D noise; varying vec2 vP; varying vec3 vW;
      void main(){
        vec2 p = vP * 0.0045;
        vec2 drift = vec2(time * 0.0025, time * 0.001);
        float d1 = texture2D(noise, p + drift).r;
        vec2 q = p * 1.7 - vec2(time * 0.0016, -time * 0.0022) + d1 * 0.12;
        float d2 = texture2D(noise, q).g;
        float raw = d1 * 0.6 + d2 * 0.55;
        float dens = smoothstep(0.30, 0.80, raw);
        // éclairage volumique : densité décalée vers la lune
        vec2 lp = vec2(-0.35, 0.5) * 0.012;
        float dl = texture2D(noise, p + drift + lp).r * 0.6 + texture2D(noise, q + lp * 1.7).g * 0.55;
        float shade = clamp(0.55 + (raw - dl) * 3.5, 0.0, 1.0);
        float crest = smoothstep(0.55, 0.95, d2) * dens;
        vec3 base = vec3(0.045,0.032,0.085), lit = vec3(0.42,0.38,0.55), gold = vec3(0.55,0.34,0.16);
        vec3 c = mix(base, lit * (0.35 + 0.9 * shade), dens * 0.85) + gold * crest * shade * 0.22;
        c *= 0.8 + 0.2 * texture2D(noise, p * 4.0 + drift * 3.0).b;
        float fd = length(vP - flashP);
        c += flashC * flash * exp(-fd * fd / 1800.0) * (0.6 + dens) * 1.4;
        c += glowC * glow * dens * 0.3;
        float r = length(vP);
        float a = (0.35 + 0.6 * dens) * smoothstep(700.0, 380.0, r) * opa;
        float dist = length(vW - cameraPosition);
        c = mix(c, vec3(0.09,0.05,0.12), smoothstep(150.0, 560.0, dist));
        gl_FragColor = vec4(c, a);
      }`,
  });
}

// cascade : nappe qui défile, écume au sommet
function fallMaterial(color) {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, color: { value: C(color) }, k: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float time; uniform vec3 color; uniform float k; varying vec2 vUv;
      void main(){
        float s = sin(vUv.x * 41.0 + sin(vUv.x * 7.0) * 3.0) * 0.5 + 0.5;
        float f = fract(vUv.y * 3.0 + time * 1.4 + s * 0.4);
        float streak = smoothstep(0.0, 0.5, f) * (0.4 + 0.6 * s);
        float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
        float fade = smoothstep(0.0, 0.35, vUv.y) * (0.6 + 0.4 * smoothstep(0.85, 1.0, vUv.y));
        gl_FragColor = vec4(color * streak * edge * fade * 0.7 * k, 1.0);
      }`,
  });
}

// colonne de lumière divine
function beamMaterial(color) {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, color: { value: C(color) }, k: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float time; uniform vec3 color; uniform float k; varying vec2 vUv;
      void main(){
        float s = 0.6 + 0.4 * sin(vUv.x * 18.0 + time * 2.0) * sin(vUv.x * 7.0 - time * 1.3);
        float a = pow(1.0 - vUv.y, 1.6) * s * k;
        gl_FragColor = vec4(color * a * 0.32, 1.0);
      }`,
  });
}

// lucioles / poussière d'or divine (animées entièrement dans le shader)
function motesMaterial(tex) {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, map: { value: tex }, boost: { value: 0 }, scale: { value: 600 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: `attribute vec3 seed; attribute vec3 col; uniform float time; uniform float scale; uniform float boost; varying vec3 vC; varying float vA;
      void main(){
        vec3 p = position;
        float t = time * (0.15 + seed.x * 0.25);
        p.x += sin(t + seed.y * 6.28) * 3.0;
        p.z += cos(t * 0.8 + seed.z * 6.28) * 3.0;
        p.y += mod(time * (0.6 + seed.x) + seed.y * 40.0, 40.0) - 20.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (0.6 + seed.z) * scale / -mv.z * (1.0 + boost);
        vC = col; vA = 0.55 + 0.45 * sin(time * (2.0 + seed.x * 5.0) + seed.y * 30.0);
      }`,
    fragmentShader: `uniform sampler2D map; uniform float boost; varying vec3 vC; varying float vA;
      void main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC * t.a * vA * (1.0 + boost * 1.5), 1.0); }`,
  });
}

// oiseau stylisé (colombe / aigle) : corps + deux ailes articulées
function birdParts() {
  const body = new THREE.ConeGeometry(0.22, 1.3, 6); body.rotateX(Math.PI / 2);
  const wingShape = new THREE.Shape([new THREE.Vector2(0, -0.25), new THREE.Vector2(1.7, 0.05), new THREE.Vector2(1.2, 0.35), new THREE.Vector2(0, 0.3)]);
  const wing = new THREE.ShapeGeometry(wingShape); wing.rotateX(-Math.PI / 2);
  return { body, wing };
}

export function buildSanctuary(view, v3, M) {
  const root = new THREE.Group();      // dans le repère de la table (inclinaison négligeable à cette échelle)
  view.table.add(root);
  const out = { root, islands: [], fx: [] };

  // ciel (repère de la scène, suit la caméra)
  const sky = new THREE.Mesh(new THREE.SphereGeometry(560, 48, 24), skyMaterial());
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  view.scene.add(sky);
  out.sky = sky;
  view.scene.background = null;

  // mer de nuages
  const clouds = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400, 1, 1), cloudMaterial());
  clouds.rotation.x = -Math.PI / 2;
  clouds.position.copy(v3(26, 60, -42));
  clouds.renderOrder = -5;
  root.add(clouds);
  out.clouds = clouds;
  const clouds2 = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200, 1, 1), cloudMaterial());
  clouds2.rotation.x = -Math.PI / 2;
  clouds2.position.copy(v3(26, 60, -24));
  clouds2.scale.setScalar(0.8);
  clouds2.renderOrder = -4;
  clouds2.material.uniforms.time.value = 50;
  clouds2.material.transparent = true;
  clouds2.material.uniforms.opa.value = 0.45;
  root.add(clouds2);
  out.clouds2 = clouds2;
  {
    const puffs = [];
    const add = (cx, cy, ch, n, spread, size, shade = 1) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * spread;
        const up = Math.random();
        puffs.push({ p: v3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, ch + up * size * 0.7 - (r / spread) * size * 0.3), s: size * (0.7 + 0.6 * Math.random()) * (1 - up * 0.3), shade: shade * (0.8 + 0.3 * up) });
      }
    };
    // collerettes de nuages sous les îles
    for (const [x, y, h, r] of [[-36, 34, -3, 13], [-44, 84, 3, 12], [-30, 132, 12, 8], [90, 30, -4, 12], [96, 82, 4, 9], [80, 124, -10, 10], [78, 160, 18, 9]]) add(x, y, h - r * 1.35, 9, r * 1.1, r * 1.1, 0.9);
    // tours de cumulus montant de la mer, à gauche et à droite
    for (let k = 0; k < 20; k++) {
      const left = k % 2 === 0;
      const x = left ? -20 - Math.random() * 110 : 72 + Math.random() * 110, y = -40 + Math.random() * 230;
      add(x, y, -40, 7, 9 + Math.random() * 8, 12 + Math.random() * 10, 0.85 + Math.random() * 0.2);
    }
    // bancs à l'horizon, derrière l'Olympe
    for (let k = 0; k < 12; k++) add(-200 + k * 40 + Math.random() * 10, 260 + Math.random() * 60, -30, 5, 18, 30, 0.75);
    const N = puffs.length;
    const geo = new THREE.PlaneGeometry(1, 1);
    const im = new THREE.InstancedMesh(geo, cumulusMaterial(), N);
    const info = new Float32Array(N * 4);
    const m4 = new THREE.Matrix4();
    puffs.forEach((q, i) => {
      m4.makeScale(q.s, q.s, q.s); m4.setPosition(q.p); im.setMatrixAt(i, m4);
      info.set([Math.floor(Math.random() * 4), q.shade, Math.random() < 0.5 ? 1 : 0, Math.random()], i * 4);
    });
    geo.setAttribute('aInfo', new THREE.InstancedBufferAttribute(info, 4));
    im.frustumCulled = false;
    im.renderOrder = -3;
    root.add(im);
    out.cumulus = { im, puffs, info };
  }

  // matériaux « éclairés par la lune » pour les temples lointains (pas de lumière ajoutée : coût nul sur la table)
  const lit = (m, em, k) => { const c = m.clone(); c.emissive = C(em); c.emissiveIntensity = k; if (m.map) c.emissiveMap = m.map; return c; };
  const ML = {
    marble: lit(M.marble, '#9a90b0', 0.42),
    redMarble: lit(M.redMarble || M.marble, '#a0606a', 0.4),
    gold: lit(M.gold, '#8a6424', 0.55),
    darkMarble: lit(M.marble, '#3a2a55', 0.5),
  };
  ML.darkMarble.color = C('#4a4060');

  const flame = flameTex();
  const glowTex = view.glowTex;
  const cypressGeo = new THREE.ConeGeometry(0.55, 4.2, 7); cypressGeo.translate(0, 2.1, 0);
  const cypressMat = new THREE.MeshBasicMaterial({ color: '#1d3324' });

  // ── fabrique d'îles ──
  function island(o) {
    const g = new THREE.Group();
    g.position.copy(v3(o.x, o.y, o.h));
    g.rotation.y = o.rot || 0;
    root.add(g);
    const rockMat = rockMaterial({ texScale: 0.9, ...(o.rock || {}), fireC: o.fireC });
    const rock = new THREE.Mesh(islandGeometry(o.r, o.depth || o.r * 1.6, o.seed), rockMat);
    g.add(rock);
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(o.r * 0.9, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: plazaTex(GOD[o.god].color), color: C('#6f6880'), transparent: true }));
    plaza.position.y = 0.06;
    g.add(plaza);
    // cyprès
    const nCy = o.cypress ?? 6;
    if (nCy) {
      const cy = new THREE.InstancedMesh(cypressGeo, cypressMat, nCy);
      const m4 = new THREE.Matrix4();
      for (let i = 0; i < nCy; i++) {
        const a = (i / nCy) * Math.PI * 2 + o.seed, rr = o.r * (0.72 + 0.12 * hash3(i, o.seed, 1));
        const s = 0.8 + 0.6 * hash3(i, 2, o.seed);
        m4.compose(new THREE.Vector3(Math.cos(a) * rr, 0, Math.sin(a) * rr), new THREE.Quaternion(), new THREE.Vector3(s, s * (1 + hash3(i, 3, 3) * 0.5), s));
        cy.setMatrixAt(i, m4);
      }
      g.add(cy);
    }
    // petits rochers satellites
    for (let i = 0; i < (o.sats ?? 3); i++) {
      const rr = o.r * (0.18 + 0.12 * hash3(i, o.seed, 5));
      const sat = new THREE.Mesh(islandGeometry(rr, rr * 1.8, o.seed + i * 3.1), rockMaterial({ texScale: 1.4, ...(o.rock || {}) }));
      const a = o.seed * 2 + i * 2.3;
      sat.position.set(Math.cos(a) * o.r * 1.55, -o.r * 0.3 - i * 1.5, Math.sin(a) * o.r * 1.55);
      g.add(sat);
      out.fx.push({ kind: 'bob', m: sat, y0: sat.position.y, ph: i * 1.7 + o.seed, amp: 0.6 });
    }
    const isl = { ...o, g, boost: 0, fires: [], update: null, rockMat };
    // colonne de lumière (s'allume quand le dieu se manifeste)
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(o.r * 0.35, o.r * 0.55, 120, 24, 1, true), beamMaterial(GOD[o.god].color));
    beam.position.y = 60;
    g.add(beam);
    isl.beam = beam;
    // halo au-dessus du sanctuaire
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C(GOD[o.god].color), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.25, fog: false }));
    halo.scale.setScalar(o.r * 2.6);
    halo.position.y = o.r * 0.9;
    g.add(halo);
    isl.halo = halo;
    out.islands.push(isl);
    return isl;
  }

  function addFires(isl, pts, color, size = 1.4) {
    for (const [x, z] of pts) {
      const tri = new THREE.Group();
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), ML.gold);
      bowl.position.y = 1.4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 1.4, 6), ML.gold);
      leg.position.y = 0.7;
      const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flame, color: C(color).multiplyScalar(1.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      f.position.y = 2.3; f.scale.set(size, size * 2, 1);
      const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C(color), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.35, fog: false }));
      gl.position.y = 2.1; gl.scale.setScalar(size * 4);
      tri.add(bowl, leg, f, gl);
      tri.position.set(x, 0, z);
      isl.g.add(tri);
      isl.fires.push({ f, gl, size, ph: Math.random() * 10, x, z });
      const k = isl.fires.length - 1;
      if (k < 4) { isl.rockMat.uniforms.fireP.value[k].set(x, 2.3, z); isl.rockMat.uniforms.fireC.value.set(color); }
    }
  }

  // tholos (temple rond à coupole dorée)
  function tholos(isl, r, n, colH, domeMat) {
    const g = new THREE.Group();
    for (let k = 0; k < 3; k++) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(r + 1.2 - k * 0.4, r + 1.3 - k * 0.4, 0.35, 40), ML.marble);
      st.position.y = 0.17 + k * 0.35; g.add(st);
    }
    const colMat = ML.marble.clone(); colMat.bumpMap = fluteTex(); colMat.bumpScale = 1.4;
    const inst = new THREE.InstancedMesh(columnGeometry(r * 0.07, colH), colMat, n);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; m4.makeTranslation(Math.cos(a) * r, 1.05, Math.sin(a) * r); inst.setMatrixAt(i, m4); }
    g.add(inst);
    const cella = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, colH, 28), ML.marble);
    cella.position.y = 1.05 + colH / 2; g.add(cella);
    const ent = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.5, r + 0.5, colH * 0.12, 40), ML.gold);
    ent.position.y = 1.05 + colH + colH * 0.06; g.add(ent);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r + 0.3, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat || ML.gold);
    dome.position.y = 1.05 + colH * 1.12; dome.scale.y = 0.62; g.add(dome);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.2, 8), ML.gold);
    fin.position.y = dome.position.y + (r + 0.3) * 0.62 + 1; g.add(fin);
    isl.g.add(g);
    return g;
  }

  // colonnade en ruine (colonnes brisées, tambours tombés)
  function ruins(isl, n, r, colH, seed) {
    const colMat = ML.marble;
    for (let i = 0; i < n; i++) {
      const broken = hash3(i, seed, 7) < 0.45;
      const hgt = broken ? colH * (0.3 + 0.4 * hash3(i, seed, 8)) : colH;
      const c = new THREE.Mesh(columnGeometry(0.42, hgt), colMat);
      const a = (i / n) * Math.PI * 1.3 - 0.6;
      c.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      isl.g.add(c);
      if (broken) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.2, 12), colMat);
        drum.rotation.z = Math.PI / 2; drum.rotation.y = hash3(i, 9, seed) * 3;
        drum.position.set(Math.cos(a) * r + 1.4, 0.42, Math.sin(a) * r + 0.8);
        isl.g.add(drum);
      }
    }
    // architrave restante sur les colonnes intactes
    const arch = new THREE.Mesh(new THREE.BoxGeometry(r * 1.1, 0.6, 1.1), colMat);
    arch.position.set(Math.cos(-0.6) * r * 0.6 + 1, colH + 0.3, Math.sin(-0.6) * r * 0.6 - 1);
    arch.rotation.y = 0.9;
    isl.g.add(arch);
  }

  // statue géante dorée (silhouette simplifiée) au bord d'une île
  function colossus(isl, x, z, hgt, mat, weapon) {
    const g = new THREE.Group();
    const ped = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 2.6), ML.marble); ped.position.y = 0.8; g.add(ped);
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.05, hgt * 0.55, 12), mat); robe.position.y = 1.6 + hgt * 0.275; g.add(robe);
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.55, hgt * 0.25, 12), mat); torso.position.y = 1.6 + hgt * 0.67; g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), mat); head.position.y = 1.6 + hgt * 0.86; g.add(head);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, hgt * 0.4, 8), mat);
    arm.position.set(0.85, 1.6 + hgt * 0.78, 0); arm.rotation.z = -0.35; g.add(arm);
    if (weapon) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, hgt * 0.9, 6), ML.gold);
      sp.position.set(1.15, 1.6 + hgt * 0.75, 0); g.add(sp);
    }
    g.position.set(x, 0, z);
    g.lookAt(isl.g.position.clone().setY(0).negate().add(new THREE.Vector3(x, 0, z)));
    isl.g.add(g);
    return g;
  }

  // ═════════ les îles ═════════
  // gauche : Athéna (Parthénon), Poséidon (temple + cascade), Apollon (tholos d'or)
  {
    const isl = island({ god: 'athena', x: -36, y: 34, h: -3, r: 13, seed: 1.3, rot: 0.25 });
    const t = templeDeluxe(ML, 15, 8, 5, GOD.athena.color, { god: 'athena', seed: 4 });
    t.g.rotation.y = Math.PI / 2 - 0.25; t.g.position.set(1, 0, 0);
    isl.g.add(t.g); isl.temple = t;
    colossus(isl, -6.5, 6, 8, lit(M.gold, '#9a7a30', 0.5), true);
    addFires(isl, [[6, -8], [6, 8]], '#9fc4ff');
  }
  {
    const isl = island({ god: 'poseidon', x: -44, y: 84, h: 3, r: 12, seed: 2.7, rot: -0.3 });
    const t = templeDeluxe(ML, 12, 6, 4, GOD.poseidon.color, { god: 'poseidon', seed: 6 });
    t.g.rotation.y = Math.PI / 2 + 0.3; isl.g.add(t.g); isl.temple = t;
    addFires(isl, [[5.5, -6], [5.5, 6]], '#5fe6ff');
    // cascade qui tombe de l'île dans les nuages
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(6, 46, 1, 1), fallMaterial('#7fe8ff'));
    fall.geometry.translate(0, -23, 0);
    fall.position.set(-11.2, 0.3, -2); fall.rotation.y = Math.PI / 2;
    isl.g.add(fall);
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.3, 24), new THREE.MeshBasicMaterial({ color: C('#2fd5ff').multiplyScalar(0.8), transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    lip.position.set(-7.5, 0.15, -2); isl.g.add(lip);
    out.fx.push({ kind: 'mat', mat: fall.material });
    isl.fall = fall;
  }
  {
    const isl = island({ god: 'apollon', x: -30, y: 132, h: 12, r: 8, seed: 4.1, cypress: 5 });
    tholos(isl, 4.2, 12, 6.5, lit(M.gold, '#ffb347', 0.8));
    addFires(isl, [[6.2, 0], [-6.2, 0]], '#ffcf5a', 1.2);
    // petit soleil qui tourne au-dessus
    const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C('#ffcf5a').multiplyScalar(1.4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    sun.scale.setScalar(9); sun.position.y = 15; isl.g.add(sun);
    isl.sun = sun;
  }
  // droite : Arès (temple de marbre rouge, feux), Hermès (tholos ailé), Hadès (sanctuaire d'obsidienne, bas)
  {
    const isl = island({ god: 'ares', x: 90, y: 30, h: -4, r: 12, seed: 5.6, rot: -0.2, cypress: 3, rock: { rockA: '#4a2e26', rockB: '#9a6a52', grass: '#4a4428' } });
    const t = templeDeluxe({ ...ML, marble: ML.redMarble }, 13, 6, 4, GOD.ares.color, { god: 'ares', seed: 8 });
    t.g.rotation.y = -Math.PI / 2 + 0.2; isl.g.add(t.g); isl.temple = t;
    addFires(isl, [[-6, -7], [-6, 7], [5, -9], [5, 9]], '#ff6a2a', 1.7);
    colossus(isl, 6.5, -5, 7, lit(M.gold, '#8a3a20', 0.45), true);
  }
  {
    const isl = island({ god: 'hermes', x: 96, y: 82, h: 4, r: 9, seed: 6.9, cypress: 5 });
    tholos(isl, 4.6, 10, 6, lit(M.gold, '#5dffa8', 0.35));
    addFires(isl, [[-6.5, 0], [6.5, 0]], '#5dffa8', 1.2);
    // ailes géantes de part et d'autre de la coupole
    const wingMat = new THREE.MeshBasicMaterial({ color: C('#f4ead2'), side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    const ws = new THREE.Shape();
    ws.moveTo(0, 0);
    for (let k = 0; k <= 6; k++) { const a = k / 6; ws.lineTo(a * 8, Math.sin(a * Math.PI) * 3 + a * 2.5 - (k % 2) * 0.6); }
    ws.lineTo(0, 1.4);
    const wg = new THREE.ShapeGeometry(ws);
    const wings = [];
    for (const s of [-1, 1]) {
      const w = new THREE.Mesh(wg, wingMat);
      w.position.set(s * 4.2, 8.2, 0); w.scale.x = s;
      isl.g.add(w); wings.push(w);
    }
    isl.wings = wings;
  }
  {
    const isl = island({ god: 'hades', x: 80, y: 124, h: -10, r: 10, seed: 8.2, cypress: 0, sats: 4, rock: { rockA: '#1a1424', rockB: '#4a3a5c', grass: '#2a2036' } });
    const t = templeDeluxe({ ...ML, marble: ML.darkMarble }, 11, 6, 4, GOD.hades.color, { god: 'hades', seed: 9, braziers: false });
    t.g.rotation.y = -Math.PI / 2 - 0.3; isl.g.add(t.g); isl.temple = t;
    addFires(isl, [[-5.5, -6], [-5.5, 6]], '#b45cff', 1.6);
    // vortex violet sous l'île (vers les Enfers)
    const vor = new THREE.Mesh(new THREE.RingGeometry(1, 14, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: C('#7a3cff'), transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    vor.position.y = -22; isl.g.add(vor);
    isl.vortex = vor;
  }
  // Zeus : ruines suspendues derrière la tête de la machine + le mont Olympe au loin
  {
    const isl = island({ god: 'zeus', x: 78, y: 160, h: 18, r: 9, seed: 9.7, cypress: 2 });
    ruins(isl, 9, 6.5, 7, 3);
    addFires(isl, [[0, 0]], '#fff3b0', 2.2);
  }
  {
    // mont Olympe : massif enneigé, palais doré au sommet
    let geo = new THREE.ConeGeometry(120, 150, 160, 60, false);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
      const k = (y + 75) / 150;
      const n = fbm(Math.cos(a) * 2 + 3, Math.sin(a) * 2, k * 3);
      const rg = 1 - Math.abs(fbm(Math.cos(a) * 6 + 1, Math.sin(a) * 6, k * 5) * 2 - 1);
      const s = 1 + (n - 0.5) * 0.7 * (1 - k * 0.5) + (rg - 0.5) * 0.22 * (1 - k * 0.3);
      p.setX(i, x * s); p.setZ(i, z * s); p.setY(i, y + (n - 0.5) * 18 * (1 - k));
    }
    geo.computeVertexNormals();
    const mtMat = rockMaterial({ texScale: 0.12, snow: 12, rockA: '#2a2238', rockB: '#6a5a72', grass: '#2c3326', hazeNear: 200, hazeFar: 900 });
    mtMat.uniforms.haze.value.set('#2a1a34');
    const mt = new THREE.Mesh(geo, mtMat);
    mt.position.copy(v3(10, 360, 10));
    root.add(mt);
    const mt2 = mt.clone(); mt2.scale.set(0.7, 0.75, 0.7); mt2.position.copy(v3(-90, 330, -5)); root.add(mt2);
    const mt3 = mt.clone(); mt3.scale.set(0.8, 0.6, 0.8); mt3.position.copy(v3(150, 340, -8)); root.add(mt3);
    const palace = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C('#ffd27a').multiplyScalar(1.3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    palace.scale.setScalar(70); palace.position.copy(v3(10, 360, 92));
    root.add(palace);
    out.palace = palace;
  }

  // ── oiseaux (colombes d'Aphrodite, aigles de Zeus) qui tournent autour des îles ──
  {
    const N = 16, parts = birdParts();
    const mat = new THREE.MeshBasicMaterial({ color: C('#e9e2d4'), side: THREE.DoubleSide });
    const body = new THREE.InstancedMesh(parts.body, mat, N), wl = new THREE.InstancedMesh(parts.wing, mat, N), wr = new THREE.InstancedMesh(parts.wing, mat, N);
    [body, wl, wr].forEach((m) => { m.frustumCulled = false; root.add(m); });
    const birds = [];
    for (let i = 0; i < N; i++) {
      const isl = out.islands[i % out.islands.length];
      birds.push({ c: isl.g.position.clone(), r: isl.r * (1.4 + hash3(i, 1, 1) * 0.8), hh: 4 + hash3(i, 2, 2) * 10, sp: (0.25 + hash3(i, 3, 3) * 0.25) * (i % 2 ? 1 : -1), ph: i * 1.7, fl: 7 + hash3(i, 4, 4) * 4, s: 0.9 + hash3(i, 5, 5) * 0.6 });
    }
    out.birds = { body, wl, wr, birds };
  }

  // ── débris en orbite (tambours de colonne, blocs) ──
  {
    const N = 26;
    const geo = new THREE.CylinderGeometry(0.5, 0.5, 1.1, 10);
    const deb = new THREE.InstancedMesh(geo, ML.marble, N);
    const list = [];
    for (let i = 0; i < N; i++) {
      const isl = out.islands[i % out.islands.length];
      list.push({ c: isl.g.position, r: isl.r * (1.15 + hash3(i, 7, 1) * 0.5), y: -2 - hash3(i, 8, 2) * 8, sp: 0.08 + hash3(i, 9, 3) * 0.1, ph: hash3(i, 1, 9) * 6.28, s: 0.6 + hash3(i, 2, 8) * 1.1, rot: hash3(i, 3, 7) * 6 });
    }
    root.add(deb);
    out.debris = { deb, list };
  }

  // ── lucioles d'or dans les volumes latéraux ──
  {
    const N = 700, pos = new Float32Array(N * 3), seed = new Float32Array(N * 3), col = new Float32Array(N * 3);
    const palette = ['#ffd27a', '#ffcf5a', '#9fc4ff', '#d9a0ff', '#7fe8ff', '#fff3b0'].map(C);
    for (let i = 0; i < N; i++) {
      const left = i % 2 === 0;
      const x = left ? -12 - Math.random() * 50 : 64 + Math.random() * 50;
      const p = v3(x, -10 + Math.random() * 170, -20 + Math.random() * 40);
      pos.set([p.x, p.y, p.z], i * 3);
      seed.set([Math.random(), Math.random(), Math.random()], i * 3);
      const c = palette[i % palette.length];
      col.set([c.r * 0.8, c.g * 0.8, c.b * 0.8], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 3));
    g.setAttribute('col', new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(g, motesMaterial(glowTex));
    pts.frustumCulled = false;
    view.table.add(pts);
    out.motes = pts;
  }

  // ═════════ animation ═════════
  const tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
  const WQ = new THREE.Quaternion(), WE = new THREE.Euler();
  let flashT = 0, storm = 0, nextBolt = 2, glow = 0, dim = 0;
  out.update = (dt, t, cam) => {
    sky.position.copy(cam.position);
    sky.material.uniforms.time.value = t;
    const cu = clouds.material.uniforms;
    cu.time.value = t;
    out.clouds2.material.uniforms.time.value = 300 + t * 1.6;
    {
      const U = out.cumulus.im.material.uniforms;
      U.time.value = t; U.glow.value = glow; U.glowC.value.copy(cu.glowC.value);
      U.flash.value = cu.flash.value;
      U.flashW.value.copy(v3(cu.flashP.value.x + 26, 60 + cu.flashP.value.y, -30)).applyMatrix4(root.matrixWorld);
      // tri du plus loin au plus proche (toutes les 20 images)
      if (view.frame % 20 === 0) {
        const C0 = out.cumulus, cp = root.worldToLocal(cam.position.clone());
        const idx = C0.puffs.map((q, i) => [q.p.distanceToSquared(cp), i]).sort((a, b) => b[0] - a[0]);
        const m4 = new THREE.Matrix4(), inf = C0.info.slice();
        const attr = C0.im.geometry.attributes.aInfo;
        idx.forEach(([, j], i) => { const q = C0.puffs[j]; m4.makeScale(q.s, q.s, q.s); m4.setPosition(q.p); C0.im.setMatrixAt(i, m4); attr.array.set(inf.subarray(j * 4, j * 4 + 4), i * 4); });
        C0.puffs = idx.map(([, j]) => C0.puffs[j]);
        C0.info = new Float32Array(attr.array);
        C0.im.instanceMatrix.needsUpdate = true; attr.needsUpdate = true;
      }
    }
    // éclairs lointains : rares au calme, fréquents pendant un orage (multibille, jackpot)
    nextBolt -= dt;
    if (nextBolt <= 0) {
      nextBolt = storm > 0 ? 0.25 + Math.random() * 0.5 : 5 + Math.random() * 9;
      flashT = 1;
      const left = Math.random() < 0.5;
      cu.flashP.value.set((left ? -60 : 110) + (Math.random() - 0.5) * 80 - 26, (Math.random() * 180 - 40) * 1 - 0);
      if (storm > 0 || Math.random() < 0.5) {
        const x = (left ? -50 : 100) + (Math.random() - 0.5) * 40, y = Math.random() * 160;
        view.bolt(v3(x + (Math.random() - 0.5) * 20, y, 90), v3(x, y, -40), '#cfe0ff', 0.3, 0.35);
      }
    }
    // la position de l'éclair est exprimée dans le plan du nuage (x, -y table)
    flashT = Math.max(0, flashT - dt * 3.5);
    cu.flash.value = flashT * (0.6 + 0.4 * Math.sin(t * 60));
    sky.material.uniforms.flash.value = flashT * 0.5;
    storm = Math.max(0, storm - dt);
    glow = Math.max(0, glow - dt * 0.5);
    cu.glow.value = glow;
    dim = Math.max(0, dim - dt * 0.4);
    out.motes.material.uniforms.time.value = t;
    out.motes.material.uniforms.boost.value = glow * 0.8;
    out.motes.material.uniforms.scale.value = view.renderer.domElement.height * 0.9;
    for (const isl of out.islands) {
      isl.boost = Math.max(0, isl.boost - dt * 0.45);
      const b = isl.boost;
      if (isl.temple) isl.temple.update(t, b * 2);
      for (const f of isl.fires) {
        const k = (1 + 0.18 * Math.sin(t * 13 + f.ph) + 0.1 * Math.sin(t * 29 + f.ph)) * (1 + b * 1.4) * (1 - dim * 0.6);
        f.f.scale.set(f.size * (0.9 + 0.1 * Math.sin(t * 17 + f.ph)), f.size * 2 * k, 1);
        f.gl.material.opacity = (0.3 + b * 0.6) * (1 - dim * 0.7);
      }
      isl.beam.material.uniforms.time.value = t;
      isl.beam.material.uniforms.k.value = Math.min(1, b * 1.6);
      isl.beam.visible = b > 0.01;
      isl.halo.material.opacity = (0.18 + 0.1 * Math.sin(t * 1.5 + isl.seed) + b * 0.7) * (1 - dim * 0.6);
      isl.g.position.y = v3(isl.x, isl.y, isl.h).y + Math.sin(t * 0.4 + isl.seed) * 0.6;
      if (isl.sun) { isl.sun.material.rotation = t * 0.3; isl.sun.scale.setScalar(9 + Math.sin(t * 2) * 0.8 + b * 8); }
      if (isl.wings) isl.wings.forEach((w, i) => (w.rotation.y = (i ? -1 : 1) * (0.35 + 0.25 * Math.sin(t * (2 + b * 6)))));
      if (isl.vortex) { isl.vortex.rotation.y = -t * 0.6; isl.vortex.material.opacity = 0.2 + b * 0.5; }
      if (isl.fall) isl.fall.material.uniforms.k.value = 1 + b * 1.5;
    }
    for (const o of out.fx) {
      if (o.kind === 'mat') o.mat.uniforms.time.value = t;
      else if (o.kind === 'bob') o.m.position.y = o.y0 + Math.sin(t * 0.7 + o.ph) * o.amp;
    }
    if (out.palace) out.palace.material.opacity = 0.55 + 0.15 * Math.sin(t * 0.8) + glow * 0.4;
    // oiseaux
    const B = out.birds;
    B.birds.forEach((b, i) => {
      const a = t * b.sp + b.ph;
      pv.set(b.c.x + Math.cos(a) * b.r, b.c.y + b.hh + Math.sin(a * 2.3) * 1.2, b.c.z + Math.sin(a) * b.r);
      const head = Math.atan2(-Math.sin(a) * Math.sign(b.sp), Math.cos(a) * Math.sign(b.sp));
      e.set(0, head, Math.sign(b.sp) * -0.25);
      q.setFromEuler(e);
      sv.setScalar(b.s);
      tmp.compose(pv, q, sv); B.body.setMatrixAt(i, tmp);
      const flap = Math.sin(t * b.fl + i) * 0.7;
      for (const [m, s] of [[B.wl, 1], [B.wr, -1]]) {
        e.set(0, head, Math.sign(b.sp) * -0.25); q.setFromEuler(e);
        const wq = WQ.setFromEuler(WE.set(0, s > 0 ? 0 : Math.PI, flap * s));
        q.multiply(wq);
        sv.set(b.s, b.s, b.s);
        tmp.compose(pv, q, sv); m.setMatrixAt(i, tmp);
      }
    });
    B.body.instanceMatrix.needsUpdate = B.wl.instanceMatrix.needsUpdate = B.wr.instanceMatrix.needsUpdate = true;
    // débris
    const D = out.debris;
    D.list.forEach((d, i) => {
      const a = t * d.sp + d.ph;
      pv.set(d.c.x + Math.cos(a) * d.r, d.c.y + d.y + Math.sin(t * 0.5 + i) * 0.5, d.c.z + Math.sin(a) * d.r);
      e.set(t * 0.2 + d.rot, t * 0.15 + i, d.rot); q.setFromEuler(e);
      sv.setScalar(d.s);
      tmp.compose(pv, q, sv); D.deb.setMatrixAt(i, tmp);
    });
    D.deb.instanceMatrix.needsUpdate = true;
  };

  // un dieu se manifeste sur la table : son île s'embrase
  out.react = (god, k = 1) => {
    const isl = out.islands.find((i) => i.god === god);
    if (isl) isl.boost = Math.max(isl.boost, k);
    glow = Math.max(glow, 0.4 * k);
    out.clouds.material.uniforms.glowC.value.set(GOD[god] ? GOD[god].color : '#ffd23f');
    if (isl && k >= 1) {
      const p = isl.g.position;
      view.bolt(new THREE.Vector3(p.x + (Math.random() - 0.5) * 10, p.y + 70, p.z), p.clone().add(new THREE.Vector3(0, 8, 0)), GOD[god].color, 0.35, 0.3);
    }
  };
  out.storm = (sec) => { storm = Math.max(storm, sec); glow = Math.max(glow, 0.7); nextBolt = 0; };
  out.all = (k = 1) => { for (const isl of out.islands) isl.boost = Math.max(isl.boost, k); glow = Math.max(glow, k * 0.6); };
  out.dim = () => { dim = 1; };
  out.setQuality = (l) => {
    out.clouds2.visible = l < 2;
    out.cumulus.im.visible = l < 4;
    for (const isl of out.islands) for (const f of isl.fires) f.gl.visible = l < 3;
    out.motes.visible = l < 3;
    out.debris.deb.visible = l < 4;
    for (const m of [out.birds.body, out.birds.wl, out.birds.wr]) m.visible = l < 5;
  };
  // processeur saturé : les îles les plus lointaines de l'action s'effacent en dernier recours
  out.setDetail = (d) => { for (const isl of out.islands) isl.g.visible = d < 4; };
  return out;
}
