// Rendu Three.js de la table OLYMPOS : décor, lampes, mécanismes, effets, caméra cinématique.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { PasseReelle, eclairage } from './realisme.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { W, L, Y_MIN, R, GOD, GODS } from './table.js';
import { playfieldCanvas, marbleCanvas, backboardCanvas, insertCanvas, iconCanvas, godSlots, whirlpoolCanvas, plasticCanvas } from './art.js';
import { rampFloorTex, rampWallTex, rampSignTex } from './architecture.js';
import { RescueFX, buildGhost } from './rescue.js';
import { buildHelios, buildHermesLoop } from './helios.js';
import { CartoonFX, GOD_WORD } from './cartoon.js';
import { buildGouffres } from './gouffres.js';
import { buildSanctuary } from './sanctuaire.js';
import { buildCreatures } from './creatures.js';
import { batchStatic } from './batch.js';
import { buildToys } from './toys.js';
import { buildGods } from './gods3d.js';
import { Titles } from './titles.js';
import { rampAt } from './physics.js';
import { SpriteBatch, BoltBatch, RingBatch, PoolBatch, Governor } from './fxbatch.js';

const CY = (L + Y_MIN) / 2;
const TILT = 0.115;
// cible montrée par chaque dieu quand il appelle (coordonnées de table)
const CALL_TARGET = { zeus: [23.5, 78], poseidon: [12.5, 55.3], hermes: [34.5, 55.3], athena: [2.6, 36.5], ares: [23.5, 61], apollon: [2.7, 64], hades: [39.6, 41] };
const TUNNEL_C = new THREE.Color('#c07aff'), TRAIL_C = new THREE.Color('#ffcf5a'), BLANC = new THREE.Color('#ffffff'), LED_C = new THREE.Color(), INS_C = new THREE.Color(), FL_C = new THREE.Color();
// vecteurs de travail : rien n'est créé à chaque image (le ramasse-miettes provoquait de petits à-coups)
const VQ = new THREE.Vector3(), VZ = new THREE.Vector3(), VJ = new THREE.Vector3(), VH = new THREE.Vector3();
const hasard = (h, v = h, y = 0) => VH.set((Math.random() - 0.5) * h, y + (Math.random() - 0.5) * v, (Math.random() - 0.5) * h);
const HALO_C = new THREE.Color('#ffc84a'), STAR_C = new THREE.Color('#fff2c0');
export const v3 = (x, y, h = 0) => new THREE.Vector3(x - W / 2, h, CY - y);

// étoile à 4 branches (scintillement de la bille)
function starFlare() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,240,200,0.8)'); gr.addColorStop(0.3, 'rgba(255,200,90,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.globalCompositeOperation = 'lighter';
  for (const [w, h] of [[64, 3], [3, 64], [40, 2], [2, 40]]) {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, Math.max(w, h));
    r.addColorStop(0, 'rgba(255,250,220,1)'); r.addColorStop(1, 'rgba(255,200,80,0)');
    g.fillStyle = r;
    g.save(); g.translate(64, 64); if (w === 40 || w === 2) g.rotate(Math.PI / 4);
    g.fillRect(-w, -h, w * 2, h * 2); g.restore();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const tex = (cv, srgb = true) => {
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

// Forme 2D (coordonnées du plateau) extrudée vers le haut
function extrudeUp(pts2d, depth, bevel = 0.08) {
  const sh = new THREE.Shape(pts2d.map(([x, y]) => new THREE.Vector2(x - W / 2, y - CY)));
  const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 16 });
  g.rotateX(-Math.PI / 2);
  return g;
}

// Texture plaquée sur la face supérieure d'une forme extrudée (UV = coordonnées de forme)
function fitTexture(t, pts2d) {
  const xs = pts2d.map((p) => p[0] - W / 2), ys = pts2d.map((p) => p[1] - CY);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  t.repeat.set(1 / (x1 - x0), 1 / (y1 - y0));
  t.offset.set(-x0 / (x1 - x0), -y0 / (y1 - y0));
  return t;
}

const FinishShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, flash: { value: 0 }, noir: { value: 0 }, sat: { value: 1 }, waveC: { value: new THREE.Vector2(0.5, 0.5) }, waveT: { value: 9 }, aspect: { value: 1.6 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time; uniform float flash; uniform float noir; uniform float sat; uniform vec2 waveC; uniform float waveT; uniform float aspect; varying vec2 vUv;
    void main(){
      vec2 uv = vUv;
      // onde de choc
      vec2 w = (uv - waveC) * vec2(aspect, 1.0);
      float wd = length(w);
      float ring = exp(-pow((wd - waveT * 1.1) * 14.0, 2.0)) * max(0.0, 1.0 - waveT * 1.4);
      uv -= normalize(w + 1e-5) / vec2(aspect, 1.0) * ring * 0.03;
      vec2 d = uv - 0.5; float r2 = dot(d, d);
      float ca = 0.006 * r2 + ring * 0.01;
      vec3 col = vec3(texture2D(tDiffuse, uv + d * ca).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - d * ca).b);
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(lum) * vec3(0.9, 0.95, 1.1), col, sat);
      col += ring * 0.15;
      col *= mix(0.5, 1.0, smoothstep(0.62, 0.08, r2));
      float n = fract(sin(dot(vUv * vec2(127.1, 311.7) + time, vec2(12.9898, 78.233))) * 43758.5453);
      col += (n - 0.5) * 0.022;
      col = (col + flash) * (1.0 - noir);
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export { tex, starFlare, extrudeUp, fitTexture };
export class View {
  constructor(container, table, world, game, theme = null) {
    this.T = table; this.world = world; this.game = game; this.th = theme;
    this.v3 = v3; this.makeTex = tex;
    this.t = 0;
    this.frame = 0;
    this.hq = localStorage.getItem('olympos.hq') !== '0';
    // profil mobile (écran tactile ; ?mobile / ?pc pour forcer) : mesuré sur un Galaxy S10 (Adreno 640),
    // le MSAA du tampon (20 → 34 i/s), les 8 lumières ponctuelles (→ 44) et les ombres (→ 54) écrasaient
    // la puce ; ces trois réglages imposent de recompiler les shaders : ils sont donc choisis au démarrage
    const qs = location.search;
    this.mobile = /[?&]mobile\b/.test(qs) || (!/[?&]pc\b/.test(qs) && matchMedia('(pointer: coarse)').matches);
    this.camMode = Number(localStorage.getItem('olympos.cam') || 0);
    this.shake = new THREE.Vector3();
    this.shakeV = 0;
    this.focusY = 30;
    this.flashes = [];
    this.floaters = [];
    this.cine = null;
    this.show = null;
    this.slow = null;
    this.beams = [];
    this.wisps = [];
    this.wispClock = 0;
    this.divineClock = 2;
    this.desat = 0;
    this.waveT = 9;
    this.screenFlash = 0;

    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: !this.hq, powerPreference: 'high-performance' }));
    this.maxPR = this.hq ? Math.min(window.devicePixelRatio, 1.5) : 1; this.pr = this.maxPR; r.setPixelRatio(this.pr * this.echelle());
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.9;
    r.shadowMap.enabled = !this.mobile;
    r.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(r.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#04030a');
    this.scene.fog = new THREE.Fog('#04030a', 190, 360);
    const pm = new THREE.PMREMGenerator(r);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.32;

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.5, 700);
    this.scene.add(this.camera);
    this.table = new THREE.Group();
    this.table.rotation.x = TILT;
    this.scene.add(this.table);

    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: this.hq && !this.mobile ? 4 : 0 }); if (this.hq && !this.mobile) rt.depthTexture = new THREE.DepthTexture(1, 1);
    this.composer = new EffectComposer(r, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    if (this.hq && !this.mobile) this.composer.addPass((this.reel = new PasseReelle(this)));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.3, 0.32, 0.93);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.finish = new ShaderPass(FinishShader);
    this.composer.addPass(this.finish);

    this.glowTex = this.makeGlow();
    this.balls = new Map();
    this.buildAll();

    // reflets réels sur la bille (cube de reflets qui suit la bille)
    if (this.hq && !this.mobile) {
      this.cubeRT = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      this.cubeCam = new THREE.CubeCamera(0.4, 500, this.cubeRT);
      this.scene.add(this.cubeCam);
      this.M.ball.envMap = this.cubeRT.texture;
      this.M.ball.envMapIntensity = 1.25;
      this.M.ball.needsUpdate = true;
    }
    // lumière qui accompagne la bille dans le tunnel
    this.tunnelLight = new THREE.PointLight('#c07aff', 0, 0, 1.6);
    this.table.add(this.tunnelLight);
    this.ballGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: new THREE.Color('#c07aff').multiplyScalar(2), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    this.ballGlow.scale.setScalar(6);
    this.table.add(this.ballGlow);

    if (this.mobile) this.mobileLights();
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  // tout le contenu de la table (les tables à thème redéfinissent cette méthode, voir tables/vue.js)
  buildAll() {
    this.buildMaterials();
    this.buildLights();
    this.buildPlayfield();
    this.buildCabinet();
    this.buildWalls();
    this.buildBumpers();
    this.buildSlings();
    this.buildFlippers();
    this.buildTargets();
    this.buildRamps();
    this.buildScoop();
    this.buildSpinnerAndGates();
    this.buildDisc();
    this.buildInserts();
    this.buildGI();
    this.buildPlastics();
    this.buildPlunger();
    this.buildPillar();
    this.buildParticles();
    this.buildFx();
    this.toys = buildToys(this);
    this.gods = buildGods(this);
    this.gods.onReact = () => this.onSound && this.onSound("whoosh");
    this.titles = new Titles(this.camera, this.glowTex);
    this.rescueFx = new RescueFX(this);
    this.cartoon = new CartoonFX(this, v3);
    this.gouffres = buildGouffres(this, v3, this.M);
    this.sanct = buildSanctuary(this, v3, this.M);
    this.beasts = buildCreatures(this, v3, this.sanct);
    this.helios = buildHelios(this, v3, this.M);
    this.hermesLoop = buildHermesLoop(this, v3, this.M);
    { const r = this.sanct.react.bind(this.sanct); this.sanct.react = (god, k = 1) => { r(god, k); this.beasts.react(god, k); }; }
    { const a = this.sanct.all.bind(this.sanct); this.sanct.all = (k = 1) => { a(k); this.beasts.swoop(); }; }
    { const d = this.sanct.dim.bind(this.sanct); this.sanct.dim = () => { d(); this.beasts.roar(); }; }
  }
  // effets regroupés : un appel de dessin par famille (voir fxbatch.js)
  buildFx() {
    this.boltFx = new BoltBatch(72); this.scene.add(this.boltFx.mesh);
    this.ringFx = new RingBatch(64); this.table.add(this.ringFx.mesh);
    this.haloFx = new SpriteBatch(this.glowTex, 32); this.table.add(this.haloFx.mesh);
    this.starFx = new SpriteBatch(starFlare(), 32); this.table.add(this.starFx.mesh);
  }
  // habillages que les tables à thème remplacent
  rampTex(god) { const g = GOD[god]; return { floor: rampFloorTex(g.color, g.greek), wall: rampWallTex(g.color), sign: rampSignTex(god, g.name, g.greek, g.color) }; }
  slingArt(s) { return s.side > 0 ? plasticCanvas('zeus', 'ΖΕΥΣ', '#ffd23f', 256, 256) : plasticCanvas('poseidon', 'ΠΟΣΕΙΔΩΝ', '#2fd5ff', 256, 256); }
  wallStyle() { return null; }
  solCanvas(S) { return playfieldCanvas(this.T, S); }
  fronton() { return backboardCanvas(); }

  // profil mobile : seules la lumière de Zeus (haut) et la lumière basse (flippers) éclairent ;
  // les autres restent dans la scène (le code continue de régler leur intensité) mais hors des shaders
  mobileLights() {
    const keep = new Set([this.lights.zeus, this.lights.low]);
    this.scene.traverse((o) => { if (o.isPointLight && !keep.has(o)) o.visible = false; });
    this.hemi.intensity *= 1.3;          // compense un peu l'éclairage coloré perdu
  }

  makeGlow() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const c = cv.getContext('2d');
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,255,255,0.55)'); g.addColorStop(0.5, 'rgba(255,255,255,0.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    return tex(cv);
  }

  // ───────────────────────── matériaux ─────────────────────────
  buildMaterials() {
    const marble = tex(marbleCanvas(3));
    marble.wrapS = marble.wrapT = THREE.RepeatWrapping;
    const obs = tex(marbleCanvas(11, true));
    obs.wrapS = obs.wrapT = THREE.RepeatWrapping;
    this.M = {
      marble: new THREE.MeshStandardMaterial({ map: marble, color: '#b9b0a0', roughness: 0.42, metalness: 0.0 }),
      redMarble: new THREE.MeshStandardMaterial({ map: marble, color: '#b8645a', roughness: 0.4, metalness: 0.05 }),
      obsidian: new THREE.MeshStandardMaterial({ map: obs, roughness: 0.18, metalness: 0.2 }),
      gold: new THREE.MeshStandardMaterial({ color: '#b98a3a', roughness: 0.3, metalness: 1 }),
      darkGold: new THREE.MeshStandardMaterial({ color: '#8a6324', roughness: 0.35, metalness: 1 }),
      bronze: new THREE.MeshStandardMaterial({ color: '#3b2614', roughness: 0.45, metalness: 0.6 }),
      chrome: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.06, metalness: 1 }),
      rubber: new THREE.MeshStandardMaterial({ color: '#cfc8ba', roughness: 0.7 }),
      redRubber: new THREE.MeshStandardMaterial({ color: '#a8321f', roughness: 0.6 }),
      wood: new THREE.MeshStandardMaterial({ color: '#2b180c', roughness: 0.55, metalness: 0.1 }),
      black: new THREE.MeshStandardMaterial({ color: '#050507', roughness: 0.9 }),
      // bille « bling bling » : or chromé, légère incandescence pour la repérer partout
      ball: new THREE.MeshStandardMaterial({ color: '#ffd36a', roughness: 0.07, metalness: 1, envMapIntensity: 1.7, emissive: '#ff9a20', emissiveIntensity: 0.22 }),
    };
  }

  buildLights() {
    const T = this.table;
    this.hemi = new THREE.HemisphereLight('#9aa8ff', '#2a1408', 0.4);
    this.scene.add(this.hemi);
    const key = (this.key = new THREE.DirectionalLight('#fff1d6', 1.5));
    key.position.copy(v3(16, -45, 95));
    key.target.position.copy(v3(26, 55, 0));
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera;
    sc.left = -50; sc.right = 50; sc.top = 85; sc.bottom = -85; sc.near = 20; sc.far = 260;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.04;
    T.add(key, key.target);
    const rim = new THREE.DirectionalLight('#6f8cff', 0.6);
    rim.position.copy(v3(26, 160, 40)); rim.target.position.copy(v3(26, 40, 0));
    T.add(rim, rim.target);
    const mk = (color, x, y, h, base) => {
      const l = new THREE.PointLight(color, base, 0, 1.6);
      l.position.copy(v3(x, y, h)); l.userData.base = base; l.userData.boost = 0; l.userData.color = new THREE.Color(color);
      T.add(l); return l;
    };
    this.lights = {
      zeus: mk('#ffcf5a', 23.5, 80, 9, 18),
      poseidon: mk('#2fd5ff', 6, 70, 10, 12),
      hermes: mk('#5dffa8', 41, 70, 10, 9),
      hades: mk('#b45cff', 39.6, 41, 6, 14),
      forge: mk('#ff7a2a', 23.5, 36, 5, 0),
      low: mk('#ffb36b', 23.5, 18, 14, 3),
    };
  }

  flashLight(name, amount = 1, color) {
    const l = this.lights[name];
    if (!l) return;
    l.userData.boost = Math.max(l.userData.boost, amount * 0.6);
    if (color) l.color.set(color);
  }

  // ───────────────────────── plateau ─────────────────────────
  buildPlayfield() {
    const cv = this.solCanvas(this.hq ? 22 : 16);
    this.pfTex = tex(cv);
    this.pfTex.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const g = new THREE.PlaneGeometry(W, L - Y_MIN);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.MeshPhysicalMaterial({ map: this.pfTex, roughness: 0.5, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.15, envMapIntensity: 0.5 });
    const pf = new THREE.Mesh(g, m);
    pf.position.copy(v3(W / 2, CY, 0));
    pf.receiveShadow = true;
    this.table.add(pf);
    const under = new THREE.Mesh(new THREE.BoxGeometry(W + 8, 4, L - Y_MIN + 6), this.M.black);
    under.position.copy(v3(W / 2, CY, -2.05));
    this.table.add(under);
    // sol du diorama derrière l'arche
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W + 4, 26).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: this.th ? this.th.vue.sol : '#141a33', roughness: 0.9 }));
    floor.position.copy(v3(W / 2, 118, -0.05));
    floor.receiveShadow = true;
    this.table.add(floor);
  }

  buildCabinet() {
    const T = this.table, M = this.M;
    const y0 = Y_MIN - 5, y1 = 131, len = y1 - y0, yc = (y0 + y1) / 2;
    for (const side of [-1, 1]) {
      const x = side < 0 ? -3.4 : W + 3.4;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(5.2, 6, len), M.wood);
      rail.position.copy(v3(x, yc, 1.5));
      rail.castShadow = true; rail.receiveShadow = true;
      T.add(rail);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.6, len), M.cap || M.gold);
      cap.position.copy(v3(x, yc, 4.8));
      T.add(cap);
      for (const y of side < 0 ? [4, 52, 100] : [4, 52]) this.column(x, y, 4.8, 0.7, 5.5);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(W + 12, 2.4, 3.5), M.cap || M.gold);
    bar.position.copy(v3(W / 2, Y_MIN - 2.6, 4.2));
    T.add(bar);
    const front = new THREE.Mesh(new THREE.BoxGeometry(W + 12, 7, 4), M.wood);
    front.position.copy(v3(W / 2, Y_MIN - 2.6, 0));
    T.add(front);
    const apron = new THREE.Mesh(new THREE.BoxGeometry(47, 1.4, 10), [M.darkGold, M.darkGold, new THREE.MeshStandardMaterial({ map: tex(this.apronCanvas()), roughness: 0.35, metalness: 0.4 }), M.darkGold, M.darkGold, M.darkGold]);
    apron.position.copy(v3(23.5, Y_MIN + 5, 0.7));
    apron.castShadow = true;
    T.add(apron);
    // fronton : ciel peint derrière le diorama
    const bw = W + 20, bh = bw / 2;
    const bb = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ map: tex(this.fronton()), color: new THREE.Color(1.1, 1.1, 1.1) }));
    bb.position.copy(v3(W / 2, 129, bh / 2 - 1));
    T.add(bb);
    const bbFrame = new THREE.Mesh(new THREE.BoxGeometry(bw + 2, bh + 2, 1.5), M.wood);
    bbFrame.position.copy(v3(W / 2, 130, bh / 2 - 1));
    T.add(bbFrame);
    this.column(48.8, 101.5, 0, 0.9, 6.5);
    this.column(50.4, 96.5, 0, 0.6, 4.5);
  }

  column(x, y, h0, r, hgt) {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, hgt, 16, 1), this.M.marble);
    shaft.position.y = hgt / 2;
    const flute = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r * 1.02, hgt * 0.98, 12, 1, true), this.fluteMat || (this.fluteMat = new THREE.MeshStandardMaterial({ color: '#cfc6b2', roughness: 0.4, wireframe: true })));
    flute.position.y = hgt / 2;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.35, r * 1.45, 0.4, 16), this.M.marble);
    base.position.y = 0.2;
    const capi = new THREE.Mesh(new THREE.BoxGeometry(r * 3, 0.5, r * 2.2), this.M.gold);
    capi.position.y = hgt + 0.25;
    g.add(shaft, flute, base, capi);
    g.position.copy(v3(x, y, h0));
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.table.add(g);
  }

  apronCanvas() {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 192;
    const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, 192);
    g.addColorStop(0, '#2a1d0d'); g.addColorStop(1, '#100a04');
    c.fillStyle = g; c.fillRect(0, 0, 1024, 192);
    c.strokeStyle = '#d6a64a'; c.lineWidth = 6; c.strokeRect(10, 10, 1004, 172);
    c.fillStyle = '#e8bd62'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 54px Georgia, serif'; c.fillText('OLYMPOS', 512, 64);
    c.font = '22px Georgia, serif'; c.fillStyle = '#cdb27a';
    c.fillText('3 FAVEURS → TITANOMACHIE  ·  7 → ASCENSION  ·  ARÈS → FORGE  ·  ATHÉNA → ÉGIDE', 512, 130);
    return cv;
  }

  // ───────────────────────── murs ─────────────────────────
  buildWalls() {
    const M = this.M;
    const center = new THREE.Vector2(26, 50);
    for (const w of this.T.walls) {
      if (w.kind === 'hidden' || w.kind === 'gate' || w.kind === 'slingBody' || w.kind === 'aresTemple') continue;
      const P = w.pts;
      let th = 0.42, h = w.h || 2.4, mat = M.gold;
      if (w.kind === 'outer') { th = 1.2; mat = M.bronze; }
      if (w.kind === 'marble' || w.kind === 'laneGuide') { th = 0.5; mat = M.marble; }
      if (w.kind === 'obsidian') { th = 0.5; mat = M.obsidian; }
      if (w.kind === 'rampWall') { th = 0.4; mat = this.godGlass(w.god); }
      { const st = this.wallStyle(w); if (st) { th = st.th ?? th; mat = st.mat || mat; } }
      for (let i = 0; i < P.length - 1; i++) {
        const a = P[i], b = P[i + 1];
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const len = Math.hypot(dx, dy);
        let mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        if (w.kind === 'outer') {
          let nx = -dy / len, ny = dx / len;
          if ((mx - center.x) * nx + (my - center.y) * ny < 0) { nx = -nx; ny = -ny; }
          mx += nx * th / 2; my += ny * th / 2;
        }
        const box = new THREE.Mesh(new THREE.BoxGeometry(len + (w.kind === 'outer' ? 0.25 : 0), h, th), mat);
        box.position.copy(v3(mx, my, h / 2));
        box.rotation.y = Math.atan2(dy, dx);
        box.castShadow = true; box.receiveShadow = true;
        this.table.add(box);
        if (w.kind === 'outer') {
          const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.25, 0.35, th + 0.2), M.cap || M.gold);
          cap.position.copy(v3(mx, my, h + 0.17)); cap.rotation.y = box.rotation.y;
          this.table.add(cap);
        }
      }
      if (w.kind !== 'outer') {
        for (const p of P) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(th / 2, th / 2, h, 12), mat);
          post.position.copy(v3(p[0], p[1], h / 2)); post.castShadow = true;
          this.table.add(post);
          if (w.kind === 'laneGuide' || w.kind === 'marble') {
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(th / 2 + 0.12, th / 2 + 0.12, 0.25, 12), M.gold);
            cap.position.copy(v3(p[0], p[1], h + 0.12)); this.table.add(cap);
          }
        }
      }
    }
    for (const p of this.T.posts) {
      const g = new THREE.Group();
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 2.6, 12), M.chrome);
      core.position.y = 1.3;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(p.r - 0.18, 0.2, 10, 24), M.rubber);
      ring.rotation.x = Math.PI / 2; ring.position.y = 1.0;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.3, 16), M.gold);
      cap.position.y = 2.7;
      g.add(core, ring, cap); g.position.copy(v3(p.x, p.y, 0));
      g.traverse((o) => o.isMesh && (o.castShadow = true));
      this.table.add(g);
    }
  }

  godGlass(god, opacity = 0.42) {
    const c = new THREE.Color(GOD[god].color);
    return new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.1, transparent: true, opacity, roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.4 });
  }

  // ───────────────────────── bumpers ─────────────────────────
  buildBumpers() {
    const M = this.M;
    const top = tex(iconCanvas('zeus', 256, '#ffd23f', '#2a1c08'));
    this.bumperObjs = {};
    for (const b of this.T.bumpers) {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(b.r + 0.15, b.r + 0.3, 0.5, 32), M.obsidian);
      base.position.y = 0.25;
      const bodyMat = new THREE.MeshStandardMaterial({ color: '#3a2a08', emissive: new THREE.Color('#ffc23a'), emissiveIntensity: 0.6, roughness: 0.2, metalness: 0.3, transparent: true, opacity: 0.92 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(b.r - 0.45, b.r - 0.45, 1.7, 32), bodyMat);
      body.position.y = 1.35;
      const capG = new THREE.Group();
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(b.r + 0.05, b.r + 0.05, 0.5, 40), [M.gold, new THREE.MeshStandardMaterial({ map: top, roughness: 0.3, metalness: 0.5, emissive: '#ffffff', emissiveIntensity: 0.25, emissiveMap: top }), M.gold]);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(b.r + 0.05, 0.12, 8, 40), M.gold);
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.25;
      capG.add(cap, ring);
      capG.position.y = 2.45;
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(b.r, b.r + 0.1, 0.35, 32), M.redRubber);
      skirt.position.y = 0.7;
      g.add(base, body, capG, skirt);
      g.position.copy(v3(b.x, b.y, 0));
      g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      this.table.add(g);
      const pool = this.pool(b.x, b.y, 11, '#ffc23a');
      this.bumperObjs[b.id] = { g, body, bodyMat, capG, capMat: cap.material[1], hit: 0, b, pool };
    }
  }

  // tache de lumière additive posée sur le plateau
  pool(x, y, size, color, h = 0.07) {
    if (!this.pools) { this.pools = new PoolBatch(this.glowTex); this.table.add(this.pools.mesh); }
    const c = new THREE.Color(color).multiplyScalar(0.6), p = this.pools.add(v3(x, y, h), size, c.clone());
    p.userData.base = c;
    return p;
  }

  // ───────────────────────── lance-pierres ─────────────────────────
  buildSlings() {
    const M = this.M;
    this.slingObjs = {};
    for (const s of this.T.slings) {
      const pts = s.side > 0 ? [s.a, s.b, s.c] : [s.a, s.c, s.b];
      const body = new THREE.Mesh(extrudeUp(pts, 2.0, 0.12), M.marble);
      body.castShadow = true; body.receiveShadow = true;
      this.table.add(body);
      const shr = shrinkTri(pts, 0.25);
      const art = fitTexture(tex(this.slingArt(s)), shr);
      const plastic = new THREE.Mesh(extrudeUp(shr, 0.15, 0), new THREE.MeshStandardMaterial({ map: art, emissive: '#ffffff', emissiveMap: art, emissiveIntensity: 0.3, transparent: true, opacity: 0.92, roughness: 0.15 }));
      plastic.position.y = 2.35;
      this.table.add(plastic);
      const dx = s.c[0] - s.a[0], dy = s.c[1] - s.a[1], len = Math.hypot(dx, dy);
      const nx = (s.side > 0 ? 1 : -1) * Math.abs(dy / len), ny = Math.abs(dx / len);
      const band = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, len, 6, 12), M.rubber);
      band.rotation.z = Math.PI / 2;
      const holder = new THREE.Group();
      holder.add(band);
      holder.position.copy(v3((s.a[0] + s.c[0]) / 2 + nx * 0.1, (s.a[1] + s.c[1]) / 2 + ny * 0.1, 1.1));
      holder.rotation.y = Math.atan2(dy, dx);
      band.castShadow = true;
      this.table.add(holder);
      for (const p of [s.a, s.b, s.c]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 2.5, 12), M.gold);
        post.position.copy(v3(p[0], p[1], 1.25)); post.castShadow = true;
        this.table.add(post);
      }
      const pool = this.pool((s.a[0] + s.c[0]) / 2 + nx * 2, (s.a[1] + s.c[1]) / 2 + ny * 2, 9, '#ffcf5a');
      this.slingObjs[s.id] = { holder, band, plastic, nx, ny, base: holder.position.clone(), hit: 0, pool };
    }
  }

  // ───────────────────────── flippers ─────────────────────────
  buildFlippers() {
    const M = this.M;
    this.flipperObjs = [];
    for (const f of this.world.flippers) {
      const mk = (grow) => {
        const sh = new THREE.Shape();
        const r0 = f.r0 + grow, r1 = f.r1 + grow, Lf = f.len;
        const a = Math.asin((r0 - r1) / Lf);
        sh.absarc(0, 0, r0, Math.PI / 2 + a, Math.PI * 1.5 - a, false);
        sh.absarc(Lf, 0, r1, -Math.PI / 2 - a, Math.PI / 2 + a, false);
        sh.closePath();
        return sh;
      };
      const g = new THREE.Group();
      const geo = (sh, depth, z0) => {
        const gg = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 20 });
        gg.rotateX(-Math.PI / 2); gg.translate(0, z0, 0);
        return gg;
      };
      const body = new THREE.Mesh(geo(mk(-0.1), 1.6, 0.25), M.marble);
      const rubber = new THREE.Mesh(geo(mk(0.02), 0.75, 0.6), M.redRubber);
      const top = new THREE.Mesh(geo(mk(-0.35), 0.12, 1.88), M.gold);
      const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.5, 16), M.chrome);
      pivot.position.y = 2.1;
      g.add(body, rubber, top, pivot);
      g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      const glowMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const glow = new THREE.Mesh(new THREE.ShapeGeometry(mk(0.55), 20).rotateX(-Math.PI / 2), glowMat);
      glow.position.y = 2.0;
      g.add(glow);
      g.position.copy(v3(f.x, f.y, 0));
      this.table.add(g);
      this.flipperObjs.push({ f, g, glowMat });
    }
  }

  // ───────────────────────── cibles ─────────────────────────
  buildTargets() {
    const M = this.M;
    this.dropObjs = {};
    const owl = tex(iconCanvas('athena', 128, '#203060', '#dfe7ff'));
    for (const d of this.T.drops) {
      const len = Math.abs(d.b[1] - d.a[1]) - 0.1;
      const mats = [M.chrome, M.chrome, M.chrome, M.chrome, new THREE.MeshStandardMaterial({ map: owl, emissive: '#b8c8ff', emissiveMap: owl, emissiveIntensity: 0.4, roughness: 0.3 }), M.chrome];
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, 2.4, 0.45), mats);
      m.rotation.y = Math.PI / 2;
      const y = (d.a[1] + d.b[1]) / 2;
      m.position.copy(v3(d.a[0] - 0.23, y, 1.2));
      m.castShadow = true;
      this.table.add(m);
      this.dropObjs[d.id] = { m, h: 1.2, face: mats[4], hit: 0 };
    }
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 12), M.gold);
    base.position.copy(v3(1.1, 36.5, 0.2)); this.table.add(base);

    this.standObjs = {};
    for (const s of this.T.standups) {
      const x = (s.a[0] + s.b[0]) / 2;
      const mat = new THREE.MeshStandardMaterial({ color: '#5a0c08', emissive: '#ff3b2f', emissiveIntensity: 0.2, roughness: 0.3, metalness: 0.3 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.0, 0.4), mat);
      m.position.copy(v3(x, 61.25, 1.0));
      m.castShadow = true;
      this.table.add(m);
      this.standObjs[s.id] = { m, mat, hit: 0, i: Number(s.id.slice(1)) - 1, pool: this.pool(x, 59.5, 5, '#ff3b2f') };
    }
  }

  // ───────────────────────── rampes : plastique à la montée, rail métallique au retour ─────────────────────────
  buildRamps() {
    const M = this.M;
    this.rampObjs = {};
    const UP = new THREE.Vector3(0, 1, 0);
    for (const rd of this.world.rampDefs) {
      const S = rd.samples;
      const n = S.length;
      let imax = 0;
      S.forEach((q, i) => { if (q.h > S[imax].h) imax = i; });
      const frames = S.map((q, i) => {
        const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)];
        const p = v3(q.x, q.y, q.h);
        const t = v3(b.x, b.y, b.h).sub(v3(a.x, a.y, a.h)).normalize();
        const side = new THREE.Vector3().crossVectors(t, UP).normalize();
        const up = new THREE.Vector3().crossVectors(side, t).normalize();
        return { p, t, side, up };
      });
      const grp = new THREE.Group();
      // partie plastique (montée)
      const pEnd = Math.min(n - 1, imax + 6);
      const floor = [], wallL = [], wallR = [], railL = [], railR = [], idx = [], uvF = [], uvW = [];
      const halfW = 2.0, wallH = 1.6;
      for (let i = 0; i <= pEnd; i++) {
        const { p, side, up } = frames[i];
        const pl = p.clone().addScaledVector(side, -halfW), pr = p.clone().addScaledVector(side, halfW);
        floor.push(pl, pr);
        wallL.push(pl, pl.clone().addScaledVector(up, wallH));
        wallR.push(pr, pr.clone().addScaledVector(up, wallH));
        railL.push(pl.clone().addScaledVector(up, wallH));
        railR.push(pr.clone().addScaledVector(up, wallH));
        uvF.push(0, S[i].s / 32, 1, S[i].s / 32);
        uvW.push(S[i].s / 12, 0, S[i].s / 12, 1);
      }
      for (let i = 0; i < pEnd; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      const strip = (pts, uv) => { const g = new THREE.BufferGeometry().setFromPoints(pts); g.setIndex(idx); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };
      const gc = new THREE.Color(GOD[rd.god].color);
      const rtx = this.rampTex(rd.god), ft = rtx.floor;
      const floorMat = new THREE.MeshStandardMaterial({ map: ft, emissive: gc, emissiveMap: ft, emissiveIntensity: 0.12, transparent: true, roughness: 0.18, metalness: 0.05, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.5 });
      const wt = rtx.wall;
      const glass = new THREE.MeshStandardMaterial({ map: wt, emissive: gc, emissiveMap: wt, emissiveIntensity: 0.08, transparent: true, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.6 });
      const fm = new THREE.Mesh(strip(floor, uvF), floorMat);
      fm.castShadow = true;
      grp.add(fm, new THREE.Mesh(strip(wallL, uvW), glass), new THREE.Mesh(strip(wallR, uvW), glass));
      // bandes de LED le long des deux rebords
      const ledPts = [];
      for (const pts of [railL, railR]) {
        const cv = new THREE.CatmullRomCurve3(pts);
        const N = Math.max(8, Math.round(cv.getLength() / 0.85));
        cv.getSpacedPoints(N).forEach((p, k) => ledPts.push({ p: p.clone().add(new THREE.Vector3(0, 0.2, 0)), u: k / N }));
      }
      const leds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), ledPts.length);
      ledPts.forEach((q, k) => { leds.setMatrixAt(k, new THREE.Matrix4().makeTranslation(q.p.x, q.p.y, q.p.z)); leds.setColorAt(k, gc); });
      grp.add(leds);
      // fronton d'entrée lumineux, sur deux colonnettes
      {
        const mx = (rd.mouth.x0 + rd.mouth.x1) / 2, my = rd.mouth.y0 + 0.6;
        const signTex = rtx.sign;
        const sm = new THREE.MeshStandardMaterial({ map: signTex, emissive: '#ffffff', emissiveMap: signTex, emissiveIntensity: 0.55, transparent: true, alphaTest: 0.1, roughness: 0.4, side: THREE.DoubleSide });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.7), sm);
        sign.position.copy(v3(mx, my, 6.2)); sign.rotation.x = -0.25;
        grp.add(sign);
        for (const s of [-1, 1]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 5.2, 10), M.gold);
          col.position.copy(v3(mx + s * 2.55, my, 2.6)); col.castShadow = true;
          const capi = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 0.55), M.gold);
          capi.position.copy(v3(mx + s * 2.55, my, 5.25));
          grp.add(col, capi);
        }
        this.rampSigns = this.rampSigns || {};
        this.rampSigns[rd.id] = sm;
      }
      for (const pts of [railL, railR]) grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.15, 8), M.chrome));
      // rail métallique (4 fils + arceaux) pour le retour
      const wOff = [[-0.78, -1.12], [0.78, -1.12], [-1.55, 0.2], [1.55, 0.2]];
      const wires = wOff.map(() => []);
      for (let i = imax; i < n; i++) {
        const { p, side, up } = frames[i];
        const c = p.clone().addScaledVector(up, R);
        wOff.forEach(([sx, sy], k) => wires[k].push(c.clone().addScaledVector(side, sx).addScaledVector(up, sy)));
      }
      for (const pts of wires) {
        const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.1, 6), M.chrome);
        tube.castShadow = true; grp.add(tube);
      }
      for (let i = imax; i < n; i += 5) {
        const { p, side, up } = frames[i];
        const c = p.clone().addScaledVector(up, R);
        const arc = [[-1.55, 0.2], [-1.45, -0.7], [-0.78, -1.2], [0, -1.32], [0.78, -1.2], [1.45, -0.7], [1.55, 0.2]]
          .map(([sx, sy]) => c.clone().addScaledVector(side, sx).addScaledVector(up, sy));
        grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 16, 0.07, 5), M.chrome));
      }
      // supports
      for (let s = 6; s < rd.len - 4; s += 10) {
        const i = S.findIndex((q) => q.s >= s);
        const q = S[i];
        if (q.h < 1.5) continue;
        const { side } = frames[i];
        for (const off of i <= pEnd ? [-1, 1] : [0]) {
          const p = v3(q.x, q.y, 0).addScaledVector(side, off * 2.1);
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, q.h, 8), M.chrome);
          post.position.set(p.x, q.h / 2, p.z);
          const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.12, 14), M.chrome);
          plate.position.set(p.x, 0.06, p.z);
          const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 10), M.gold);
          clamp.position.set(p.x, q.h - 0.2, p.z);
          grp.add(post, plate, clamp);
        }
      }
      const lip = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 1.2), M.chrome);
      lip.position.copy(v3(S[0].x, S[0].y + 0.2, 0.06));
      grp.add(lip);
      this.table.add(grp);
      this.rampObjs[rd.id] = { floorMat, glass, hit: 0, leds, ledPts, color: gc, god: rd.god };
    }
  }

  // ───────────────────────── trou d'Hadès ─────────────────────────
  buildScoop() {
    const s = this.T.scoop;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1.45, 32), new THREE.MeshBasicMaterial({ color: '#000' }));
    hole.rotation.x = -Math.PI / 2; hole.position.copy(v3(s.x, s.y, 0.02));
    const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#b45cff').multiplyScalar(2) });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.1, 8, 40), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.copy(v3(s.x, s.y, 0.08));
    this.table.add(hole, ring);
    this.scoopObj = { ringMat, hit: 0, pool: this.pool(s.x, s.y, 12, '#b45cff') };
  }

  // ───────────────────────── spinner & portillons ─────────────────────────
  buildSpinnerAndGates() {
    const M = this.M, sp = this.T.spinner;
    const g = new THREE.Group();
    const w = sp.x1 - sp.x0 - 0.8;
    for (const x of [sp.x0 + 0.25, sp.x1 - 0.25]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.2, 0.5), M.chrome);
      post.position.copy(v3(x, sp.y, 1.6)); this.table.add(post);
    }
    const plateMat = new THREE.MeshStandardMaterial({ color: '#ffb347', metalness: 1, roughness: 0.2, emissive: '#ff9a1f', emissiveIntensity: 0.1 });
    const plate = new THREE.Mesh(new THREE.BoxGeometry(w, 1.5, 0.1), plateMat);
    plate.position.y = -0.85;
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, w + 0.6, 8), M.chrome);
    axle.rotation.z = Math.PI / 2;
    g.add(plate, axle);
    g.position.copy(v3((sp.x0 + sp.x1) / 2, sp.y, 2.9));
    plate.castShadow = true;
    this.table.add(g);
    this.spinnerObj = { g, plateMat, vel: 0, angle: 0 };

    this.gateObjs = [];
    for (const wdef of this.T.walls.filter((q) => q.kind === 'gate')) {
      const [a, b] = wdef.pts;
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      const holder = new THREE.Group();
      holder.position.copy(v3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 2.6));
      holder.rotation.y = Math.atan2(dy, dx);
      const flap = new THREE.Mesh(new THREE.BoxGeometry(len - 0.3, 2.2, 0.08), M.chrome);
      flap.position.y = -1.1;
      const pivot = new THREE.Group(); pivot.add(flap);
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, len, 8), M.gold);
      axle.rotation.z = Math.PI / 2;
      holder.add(pivot, axle);
      this.table.add(holder);
      this.gateObjs.push({ pivot, a, b, angle: 0 });
    }
  }

  // ───────────────────────── tourbillon de Charybde ─────────────────────────
  buildDisc() {
    const d = this.T.disc;
    const mat = new THREE.MeshStandardMaterial({ map: tex(whirlpoolCanvas()), roughness: 0.25, metalness: 0.3, emissive: '#2fd5ff', emissiveIntensity: 0.15 });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(d.r, 48), mat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.copy(v3(d.x, d.y, 0.04));
    disc.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(d.r + 0.08, 0.12, 8, 48), this.M.chrome);
    rim.rotation.x = Math.PI / 2; rim.position.copy(v3(d.x, d.y, 0.06));
    this.table.add(disc, rim);
    this.discObj = { disc, mat, hit: 0, pool: this.pool(d.x, d.y, 9, '#2fd5ff') };
  }

  // ───────────────────────── lampes / inserts ─────────────────────────
  buildInserts() {
    this.inserts = [];
    const add = (id, x, y, geo, color, map, rot = 0, poolSize = 4) => {
      const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), map: map || null });
      const m = new THREE.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = rot;
      m.position.copy(v3(x, y, 0.035));
      this.table.add(m);
      const ins = { id, mat, base: new THREE.Color(color), level: 0, idx: this.inserts.length, x, y, pool: this.pool(x, y, poolSize, color, 0.05) };
      this.inserts.push(ins);
      return ins;
    };
    const circle = (r) => new THREE.CircleGeometry(r, 32);
    const slots = godSlots();
    GODS.forEach((g, i) => add('god_' + g.id, slots[i][0], slots[i][1], circle(1.5), g.color, tex(insertCanvas('god', g.id)), 0, 6));
    add('mb', 23.5, 36, circle(4.2), '#ffd23f', tex(insertCanvas('god', 'zeus')), 0, 13);
    add('forge', 23.5, 36, new THREE.RingGeometry(4.35, 4.95, 64), '#ff6a1a', null, 0, 15);
    const arrowGeo = (() => {
      const s = new THREE.Shape();
      s.moveTo(0, 1.9); s.lineTo(1.25, 0.1); s.lineTo(0.5, 0.35); s.lineTo(0.5, -1.4); s.lineTo(-0.5, -1.4); s.lineTo(-0.5, 0.35); s.lineTo(-1.25, 0.1); s.closePath();
      return new THREE.ShapeGeometry(s);
    })();
    const arrow = (id, x, y, deg, god) => add(id, x, y, arrowGeo, GOD[god].color, null, ((deg - 90) * Math.PI) / 180, 7);
    arrow('arrow_rampL', 12.5, 47.8, 90, 'poseidon');
    arrow('arrow_rampR', 34.5, 47.8, 90, 'hermes');
    arrow('arrow_ares', 23.5, 54.4, 90, 'ares');
    arrow('arrow_orbitL', 8.4, 47.2, 124, 'apollon');
    arrow('arrow_orbitR', 38.7, 49.4, 58, 'apollon');
    arrow('arrow_hades', 35.4, 37.0, 42, 'hades');
    arrow('arrow_athena', 6.4, 36.6, 180, 'athena');
    'ΖΕΥΣ'.split('').forEach((ch, i) => add('lane' + i, this.T.lanes[i], 86.6, circle(0.95), '#ffd23f', tex(insertCanvas('text', ch)), 0, 4));
    for (let k = 2; k <= 6; k++) add('mult' + k, 19.5 + (k - 2) * 2, 22.2, circle(0.82), '#ff9a1f', tex(insertCanvas('text', k + '×')), 0, 3.5);
    add('save', 23.5, 6.4, circle(1.25), '#7fe0ff', tex(insertCanvas('god', 'zeus')), 0, 6);
    add('extra', 23.5, 29.0, circle(0.8), '#5dffa8', tex(insertCanvas('text', '+1')), 0, 3.5);
    for (const m of this.T.magnets.filter((q) => q.id.startsWith('aegis'))) add(m.id, m.x, m.y, circle(1.0), '#b8c8ff', tex(insertCanvas('god', 'athena')), 0, 6);
  }

  // éclairage général : taches chaudes au pied des murs (ampoules GI)
  buildGI() {
    this.gi = [];
    const spots = [[5.5, 21], [41.5, 21], [2.5, 52], [44.5, 54], [23.5, 57.5], [11, 86], [36, 86], [3, 90], [45, 77], [15, 12], [32, 12]];
    spots.forEach(([x, y], i) => { const p = this.pool(x, y, 10, '#ffb36b'); p.userData.ph = i * 1.7; this.gi.push(p); });
  }

  // plastiques imprimés posés sur entretoises
  buildPlastics() {
    const M = this.M;
    const pts = [[12.4, 94.3], [35.6, 94.3], [35.6, 96.8], [12.4, 96.8]];
    const t = fitTexture(tex(plasticCanvas('zeus', 'ΖΕΥΣ · ΟΛΥΜΠΙΟΣ', '#ffd23f', 1024, 128)), pts);
    const m = new THREE.Mesh(extrudeUp(pts, 0.14, 0.03), new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.35, transparent: true, opacity: 0.93, roughness: 0.15 }));
    m.position.y = 3.1;
    this.table.add(m);
    for (const [x, y] of [[13, 95.5], [24, 95.5], [35, 95.5]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.1, 8), M.chrome);
      post.position.copy(v3(x, y, 1.55)); this.table.add(post);
    }
    this.lanePlastic = m;
  }

  // ───────────────────────── pilier de Zeus (escamotable) ─────────────────────────
  buildPillar() {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.95, 2.6, 20), this.M.marble);
    shaft.position.y = 1.3;
    const capi = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.9, 0.35, 20), this.M.gold); capi.position.y = 2.7;
    const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd23f').multiplyScalar(2) });
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.08, 8, 32), glowMat); band.rotation.x = Math.PI / 2; band.position.y = 1.9;
    g.add(shaft, capi, band);
    g.traverse((o) => o.isMesh && (o.castShadow = true));
    g.position.copy(v3(23.5, 5.4, -2.8));
    const slot = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), new THREE.MeshBasicMaterial({ color: '#000' }));
    slot.rotation.x = -Math.PI / 2; slot.position.copy(v3(23.5, 5.4, 0.03));
    this.table.add(g, slot);
    this.pillarObj = { g, glowMat, h: 0, hit: 0, pool: this.pool(23.5, 5.4, 7, '#ffd23f') };
  }

  // ───────────────────────── lanceur ─────────────────────────
  buildPlunger() {
    const M = this.M, p = this.T.plunger;
    const g = new THREE.Group();
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.8, 16), M.redRubber);
    tip.rotation.x = Math.PI / 2; tip.position.z = 0.4;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 9, 10), M.chrome);
    rod.rotation.x = Math.PI / 2; rod.position.z = 0.8 + 4.5;
    const pts = [];
    for (let i = 0; i <= 160; i++) { const a = i * 0.45; pts.push(new THREE.Vector3(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 1 + (i / 160) * 5)); }
    const spring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.07, 6), M.chrome);
    g.add(tip, rod, spring);
    g.position.copy(v3(p.x, p.y, 1.3));
    this.table.add(g);
    this.plungerObj = { g, spring, base: g.position.z };
  }

  // ───────────────────────── particules ─────────────────────────
  buildParticles() {
    const N = 1400;
    const g = new THREE.BufferGeometry();
    this.pPos = new Float32Array(N * 3);
    this.pCol = new Float32Array(N * 3);
    this.pVel = new Float32Array(N * 3);
    this.pLife = new Float32Array(N);
    this.pMax = new Float32Array(N);
    this.pGrav = new Float32Array(N);
    this.pBase = new Float32Array(N * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3));
    const m = new THREE.PointsMaterial({ size: 0.9, map: this.glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.points = new THREE.Points(g, m);
    this.points.frustumCulled = false;
    this.table.add(this.points);
    this.pNext = 0;
    this.pN = N;
    for (let i = 0; i < N; i++) this.pPos[i * 3 + 1] = -100;
  }

  emit(p0, color, vel, life, grav, bright = 2) {
    const i = this.pNext; this.pNext = (this.pNext + 1) % this.pN;
    this.pPos[i * 3] = p0.x; this.pPos[i * 3 + 1] = p0.y; this.pPos[i * 3 + 2] = p0.z;
    this.pVel[i * 3] = vel.x; this.pVel[i * 3 + 1] = vel.y; this.pVel[i * 3 + 2] = vel.z;
    this.pLife[i] = this.pMax[i] = life; this.pVives = true;
    this.pGrav[i] = grav;
    this.pBase[i * 3] = color.r * bright; this.pBase[i * 3 + 1] = color.g * bright; this.pBase[i * 3 + 2] = color.b * bright;
  }

  sparks(x, y, h, color, count = 20, speed = 18, up = 10) {
    const col = new THREE.Color(color);
    const p0 = v3(x, y, h);
    const v = new THREE.Vector3();
    for (let k = 0; k < count; k++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.3 + Math.random() * 0.7);
      v.set(Math.cos(a) * s, up * (0.4 + Math.random()), Math.sin(a) * s);
      this.emit(p0, col, v, 0.35 + Math.random() * 0.5, 30, 1.5 + Math.random() * 2);
    }
  }

  flame(x, y, h, color) {
    const col = new THREE.Color(color);
    const p0 = v3(x + (Math.random() - 0.5) * 0.6, y + (Math.random() - 0.5) * 0.6, h);
    this.emit(p0, col, new THREE.Vector3((Math.random() - 0.5) * 1.2, 2 + Math.random() * 2.5, (Math.random() - 0.5) * 1.2), 0.5 + Math.random() * 0.5, -3, 1.2 + Math.random());
  }

  updateParticles(dt) {
    // aucune particule en vie : ni calcul, ni envoi à la carte graphique, ni dessin
    this.points.layers.mask = this.pVives ? 1 : 0; if (!this.pVives) return;
    let vives = false;
    for (let i = 0; i < this.pN; i++) {
      if (this.pLife[i] <= 0) continue;
      this.pLife[i] -= dt;
      const k = i * 3;
      if (this.pLife[i] <= 0) { this.pPos[k + 1] = -100; continue; }
      vives = true;
      this.pVel[k + 1] -= this.pGrav[i] * dt;
      this.pPos[k] += this.pVel[k] * dt; this.pPos[k + 1] += this.pVel[k + 1] * dt; this.pPos[k + 2] += this.pVel[k + 2] * dt;
      if (this.pPos[k + 1] < 0.1) { this.pPos[k + 1] = 0.1; this.pVel[k + 1] *= -0.4; }
      const f = this.pLife[i] / this.pMax[i];
      this.pCol[k] = this.pBase[k] * f; this.pCol[k + 1] = this.pBase[k + 1] * f; this.pCol[k + 2] = this.pBase[k + 2] * f;
    }
    this.pVives = vives;
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }

  // ───────────────────────── éclairs, ondes ─────────────────────────
  bolt(from, to, color = '#cfe0ff', life = 0.25, radius = 0.1, world = false) {
    if (!world) this.table.updateWorldMatrix(true, false);
    this.boltFx.add(from, to, color, life, radius, world ? null : this.table.matrixWorld);
  }

  storm(count = 6, color = '#dfe8ff') {
    const tip = this.toys.boltTip();
    for (let k = 0; k < count; k++) {
      setTimeout(() => {
        const x = 4 + Math.random() * 40, y = 10 + Math.random() * 85;
        const target = this.table.localToWorld(v3(x, y, 0.3));
        if (k % 2) this.bolt(tip, target, color, 0.4, 0.22, true);
        else this.bolt(v3(x + (Math.random() - 0.5) * 10, y + 8, 45), v3(x, y, 0.3), color, 0.35, 0.22);
        this.sparks(x, y, 0.5, color, 25, 22, 14);
        this.ring(x, y, color, 7, 0.5);
        this.toys.bolt.flash = 1;
      }, k * 90);
    }
  }

  ring(x, y, color, size = 8, dur = 0.6, h = 0.12) { this.ringFx.add(v3(x, y, h), color, size, dur); }

  // une statue lance une bille sur la table (multibille divin)
  godThrow(d) {
    const c = GOD[d.god].color;
    if (d.god === 'hades' && !this.gods.gods.hades) return;
    this.gods.act(d.god, d.god === 'zeus' || d.god === 'ares' ? 'strike' : 'raise', { force: true });
    this.cartoon.bounce(d.god, 1.1);
    this.cartoon.burst(d.god === 'hades' ? 'CLANG !' : 'HOP !', c, d.x0 < 0 ? 4 : d.x0 > 52 ? 43 : d.x0, Math.min(d.y0, 98), (d.h0 || 6) + 3, 6);
    this.cartoon.puff(Math.max(-2, Math.min(54, d.x0)), d.y0, d.h0 || 6, 6, '#ffffff', 2.5);
    this.sparks(d.x0, d.y0, d.h0 || 6, c, 30, 12, 10);
    this.flashLight(d.god === 'zeus' || d.god === 'apollon' ? 'zeus' : 'low', 1.2, c);
    this.gods.flare(d.god, 1.2);
  }

  floatIcon(god, big = false) {
    const icons = this.icons || (this.icons = {}), map = icons[god] || (icons[god] = tex(iconCanvas(god, 256, '#ffffff')));   // une par dieu, gardée
    const mat = new THREE.SpriteMaterial({ map, color: new THREE.Color(GOD[god].color).multiplyScalar(0.75), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const s = new THREE.Sprite(mat);
    s.position.copy(v3(23.5, 40, 4));
    s.scale.setScalar(big ? 16 : 12);
    this.table.add(s);
    this.floaters.push({ s, life: 2.2, max: 2.2 });
  }

  // spectacle de lampes (balayage coloré de tous les inserts)
  lampShow(color, dur = 1.6, kind = 'sweep') { this.show = { color: new THREE.Color(color), t: 0, dur, kind }; }

  // ───────────────────────── caméra cinématique ─────────────────────────
  safeForCine() { return this.world.balls.length > 0 && this.world.balls.every((b) => b.state !== 'play'); }

  startCine(kind, o = {}) {
    if (this.camMode === 2 && kind !== 'rescue') return;     // vue de dessus : pas de cinématique (sauf sauvetage divin)
    if (kind !== 'attract' && !this.safeForCine()) return;
    // enchaînée (trou puis tunnel, rampe puis rail) : elle reprend là où en était la précédente, au lieu de repasser
    // par la vue d'ensemble
    const c = this.cine; this.cine = { kind, t: 0, w: c && c.kind !== 'focus' ? c.w : 0, ...o };
  }
  // coupe franche adoucie : nouveau cadrage, image qui remonte du noir (jamais d'éclair blanc)
  coupe(k = 1) { this.camPos = null; this.noir = k; }
  // nouvelle partie ou partie quittée : ni film, ni ralenti, ni sauvetage de la partie d'avant (ils figeaient la suivante)
  remiseAZero() {
    this.cine = null; this.slow = null; this.show = null; this.trajet = null; this.loin = false; this.desat = 0; this.screenFlash = 0; this.shakeV = 0;
    if (this.projo) this.projo.arreter(); if (this.rescueFx) this.rescueFx.stop(); if (this.secours && this.secours.vol) { this.secours.vol = null; this.secours.g.visible = false; }
    if (this.manege && 'bille' in this.manege) this.manege.bille = null; this.coupe(0.8);
  }
  // la carte graphique a perdu ses textures calculées : la lumière d'ambiance est refaite
  async rallumer() { this.renderer.shadowMap.needsUpdate = true; await eclairage(this); }

  // ───────────────────────── effets déclenchés par le jeu ─────────────────────────
  fx(name, d = {}) {
    const toys = this.toys;
    switch (name) {
      case 'bumper': {
        const o = this.bumperObjs[d.id];
        o.hit = 1;
        this.flashLight('zeus', 1);
        this.sparks(o.b.x, o.b.y, 2.6, '#ffd23f', 18, 16, 9);
        this.ring(o.b.x, o.b.y, '#ffd23f', 6, 0.35);
        const others = Object.values(this.bumperObjs).filter((q) => q !== o);
        const t = others[Math.floor(Math.random() * others.length)];
        this.bolt(v3(o.b.x, o.b.y, 2.7), v3(t.b.x, t.b.y, 2.7), '#fff3b0', 0.18, 0.09);
        if (Math.random() < 0.3) this.zeusStrike(o.b.x, o.b.y);
        if (Math.random() < 0.45) this.cartoon.burst(Math.random() < 0.5 ? 'BOUM !' : 'PAF !', '#ffb21f', o.b.x, o.b.y, 5, 6, 0.9);
        break;
      }
      case 'sling': { const o = this.slingObjs[d.id]; o.hit = 1; if (Math.random() < 0.35) this.cartoon.burst('VLAN !', '#ff5a3c', d.x, d.y + 3, 4, 5, 1.2); this.sparks(d.x, d.y, 1.2, '#ffcf5a', 10, 12, 6); this.flashLight('low', 0.7); break; }
      case 'drop': this.sparks(d.x, d.y, 1.5, '#b8c8ff', 16, 12, 10); this.gods.act('athena', 'block'); break;
      case 'dropReset': this.gods.act('athena', 'raise'); break;
      case 'standup': {
        const o = this.standObjs[d.id]; o.hit = 1; this.sparks(d.x, d.y - 0.6, 1.2, '#ff3b2f', 14, 12, 8); toys.ares.flash = 0.6;
        this.gods.act('ares', 'strike', { onHit: () => this.bolt(this.gods.tip('ares'), this.table.localToWorld(v3(d.x, d.y, 1.5)), '#ff6040', 0.25, 0.1, true) });
        break;
      }
      case 'spinner': this.spinnerObj.vel += (d.dir || 1) * d.n * 9; toys.sun.flash = 0.6; this.gods.flare('apollon', 0.6); break;
      case 'lane': this.sparks(this.T.lanes[d.i], 90, 0.6, '#ffd23f', 12, 8, 8); break;
      case 'disc': this.discObj.hit = 1; this.gods.flare('poseidon', 0.5); break;
      case 'hopDone': { const b = d.ball; this.sparks(b.x, b.y, 0.6, '#b8c8ff', 18, 10, 8); this.ring(b.x, b.y, '#b8c8ff', 5, 0.4); break; }
      case 'drain': this.sanct.dim(); this.desat = 1; for (const g of Object.keys(this.gods.gods)) if (Math.random() < 0.6) setTimeout(() => this.cartoon.stars(g), Math.random() * 500); this.gods.all('mourn'); this.gods.act('zeus', 'point', { force: true }); break;
      case 'rampEnter': { const o = this.rampObjs[d.id]; o.hit = 1;
        { const rb = this.world.balls.find((b) => b.state === 'ramp' && b.ramp.def.id === d.id); if (rb && !this.cine) this.startCine('ramp', { ball: rb, maxW: 0.5 }); } this.flashLight(d.id === 'rampL' ? 'poseidon' : 'hermes', 1); break; }
      case 'shot': {
        this.sanct.react(d.god, 0.6);
        const c = GOD[d.god].color;
        if (d.god === 'poseidon') {
          this.flashLight('poseidon', 1.5); this.sparks(6.5, 26, 1, c, 30, 16, 12);
          this.gods.act('poseidon', 'strike', { onHit: () => { this.bolt(this.gods.tip('poseidon'), this.table.localToWorld(v3(8.3, 67, 0.5)), '#7fe8ff', 0.35, 0.12, true); this.sparks(8.3, 67, 0.5, c, 40, 14, 16); this.ring(8.3, 67, c, 8, 0.6); } });
        } else if (d.god === 'hermes') { this.flashLight('hermes', 1.5); this.sparks(40.5, 26, 1, c, 30, 16, 12); this.gods.act('hermes', 'cheer'); }
        else {
          this.flashLight('zeus', 1.2, c); this.sparks(d.id === 'orbitL' ? 2.7 : 44.2, 64, 1, c, 25, 14, 10); toys.sun.flash = 1;
          this.gods.act('apollon', 'raise');
        }
        break;
      }
      case 'scoop': {
        this.scoopObj.hit = 1; toys.hades.flash = 1;
        this.flashLight('hades', 2);
        const s = this.T.scoop;
        this.sparks(s.x, s.y, 0.6, '#b45cff', 30, 10, 14);
        this.ring(s.x, s.y, '#b45cff', 9, 0.7);
        this.startCine('scoop', { dur: 1.4 });
        this.gods.act('hades', 'cheer');
        break;
      }
      case 'eject': { const s = this.T.scoop; this.sparks(s.x, s.y, 0.8, '#d9a0ff', 20, 18, 10); this.flashLight('hades', 1.5); break; }
      case 'skyEnter': { const g = d.id === 'hermes' ? 'hermes' : 'apollon'; this.startCine('sky', { ball: d.ball }); this.gods.act(g, 'raise', { force: true }); this.sanct.react && this.sanct.react(g, 1.2); break; }
      case 'skySun': {
        if (d.id === 'hermes') {
          if (this.hermesLoop) this.hermesLoop.flash();
          this.globalFlash('#7dffb8', 0.25); const b = d.ball; if (b) this.sparks(b.x, b.y, b.h + 1.4, '#7dffb8', 40, 22, 12);
          this.gods.act('hermes', 'cheer', { force: true });
          break;
        }
        if (this.helios) this.helios.flashSun();
        this.globalFlash('#ffcf6a', 0.35); this.shakeIt(0.3);
        const b = d.ball; if (b) this.sparks(b.x, b.y, b.h + 1.4, '#ffd23f', 60, 26, 16);
        this.gods.act('zeus', 'cheer', { force: true }); this.gods.act('apollon', 'cheer', { force: true });
        break;
      }
      case 'skyDone': { const b = d.ball; if (b) { this.sparks(b.x, b.y, 1, '#ffc23a', 40, 18, 10); this.ring(b.x, b.y, '#ffc23a', 8, 0.5); } break; }
      case 'heliosLit': if (this.helios) this.helios.flashAll(); this.lampShow('#ffc23a', 1.2); break;
      case 'wingsLit': if (this.hermesLoop) this.hermesLoop.flash(); this.lampShow('#5dffa8', 1.2); break;
      case 'tunnelEnter': this.startCine('tunnel', { ball: d.ball }); toys.hades.flash = 1; this.gods.act('hades', 'raise', { force: true }); break;
      case 'tunnelDone': { const b = d.ball; this.sparks(b.x, b.y, 1, '#d9a0ff', 30, 14, 12); this.ring(b.x, b.y, '#b45cff', 7, 0.5); break; }
      case 'forgeGrab': {
        this.startCine('forge', { dur: 1.65 });
        this.flashLight('forge', 2.5);
        this.sparks(23.5, 36, 1.2, '#ff7a2a', 40, 18, 14);
        this.ring(23.5, 36, '#ff7a2a', 12, 0.6);
        this.forgeHold = 1.6;
        this.gods.act('ares', 'raise');
        this.gods.act('zeus', 'point');
        break;
      }
      case 'forgeFling': this.flashLight('forge', 2); this.ring(23.5, 36, '#ffb060', 14, 0.5); this.shakeIt(0.4); this.forgeHold = 0; break;
      case 'aegis': {
        const m = this.world.mag[d.id];
        this.sparks(m.x, m.y, 1, '#b8c8ff', 30, 10, 16);
        this.ring(m.x, m.y, '#b8c8ff', 8, 0.6);
        this.slowmo(0.9, 0.3, 'athena');
        this.gods.act('athena', 'strike', { force: true, onHit: () => this.bolt(this.gods.tip('athena'), this.table.localToWorld(v3(m.x, m.y, 1.5)), '#cfe0ff', 0.5, 0.14, true) });
        break;
      }
      case 'god': {
        const c = GOD[d.god].color;
        this.sanct.react(d.god, 1.5);
        for (const k of Object.keys(this.lights)) this.flashLight(k, 2.2, c);
        this.floatIcon(d.god);
        if (d.god === 'zeus') this.storm(5);
        const toyOf = { ares: 'ares', apollon: 'sun', hades: 'hades' }[d.god];
        if (toyOf) toys[toyOf].flash = 2;
        this.gods.act(d.god, d.god === 'zeus' ? 'strike' : 'raise', { force: true });
        for (const k of Object.keys(this.gods.gods)) if (k !== d.god) this.gods.act(k, 'cheer');
        this.lampShow(c, 1.8);
        this.ring(23.5, 36, c, 22, 0.9);
        this.slowmo(1.1, 0.3, d.god);
        this.godBeam(d.god);
        this.wave(this.gods.gods[d.god] ? this.gods.gods[d.god].root.getWorldPosition(new THREE.Vector3()) : null);
        this.shakeIt(0.6);
        this.globalFlash(c, 0.6);
        break;
      }
      case 'jackpot':
        this.sanct.storm(d.big ? 4 : 2); this.sanct.react(d.god || 'zeus', 1.2);
        this.cartoon.burst(d.big ? 'KA-BOUM !' : 'JACKPOT !', d.big ? '#ffffff' : GOD[d.god || 'zeus'].color, 23.5, 52, 8, d.big ? 14 : 11);
        this.storm(d.big ? 14 : 7); this.shakeIt(d.big ? 1.6 : 0.9); this.globalFlash('#ffffff', d.big ? 1 : 0.6);
        this.floatIcon(d.god || 'zeus', d.big); this.lampShow(d.big ? '#ffffff' : GOD[d.god || 'zeus'].color, 2);
        this.ring(23.5, 50, '#ffffff', 40, 1);
        this.zeusStrike(23.5, 50, true);
        this.slowmo(d.big ? 1.4 : 0.8, d.big ? 0.2 : 0.35, null);
        this.wave(this.table.localToWorld(v3(23.5, 50, 0)));
        if (d.big) this.godBeam('zeus');
        this.screenFlash = d.big ? 0.18 : 0.08;
        break;
      case 'multiball':
        this.sanct.storm(3); this.sanct.all(0.6);      // les éclairs s'additionnent : peu à la fois, sinon l'image blanchit
        this.storm(4); this.shakeIt(1.0); this.globalFlash('#ffd23f', 0.1); this.floatIcon('zeus', true);
        this.lampShow('#ffd23f', 3);
        this.startCine('multiball', { dur: 3.6 });
        this.gods.all('cheer');
        setTimeout(() => this.zeusStrike(23.5, 80, true), 700);
        this.wave(this.table.localToWorld(v3(23.5, 70, 0)));
        this.godBeam('zeus', 0.3);
        break;
      case 'tilt': this.globalFlash('#ff2010', 1); this.shakeIt(1.4); this.gods.all('mourn'); this.zeusStrike(23.5, 20, true); break;
      case 'shake': this.shakeIt(0.5, d.x, d.y); break;
      case 'flash': this.globalFlash(d.color || '#ffffff', 0.6); this.lampShow(d.color || '#ffffff', 1.2); break;
      case 'title': this.titles.show(d); break;
      case 'rescue': this.rescueFx.start(d); this.sanct.react(d.god, 1.5); break;
      case 'rescueAct': {
        this.rescueFx.act(d);
        const b = this.rescueFx.cur && this.rescueFx.cur.b;
        if (b) this.cartoon.burst(GOD_WORD[d.god], GOD[d.god].color, b.x < 23.5 ? 37 : 10, Math.max(12, b.y + 8), 7, 5);
        this.cartoon.bounce(d.god, 1.2);
        break;
      }
      case 'portalIn': {
        const p = this.world.portals.find((q) => q.id === d.id), c = GOD[p.god].color;
        this.gouffres.portalIn(d.id);
        this.cartoon.burst('GLOUP !', c, p.x, p.y + 3, 4, 6);
        this.cartoon.puff(p.x, p.y, 0.6, 6, '#d8c8ff', 3);
        this.sparks(p.x, p.y, 0.3, c, 26, 6, 14);
        this.ring(p.x, p.y, c, 6, 0.5);
        this.flashLight(p.god === 'hades' ? 'hades' : 'hermes', 1.2);
        this.gods.act(p.god, 'raise');
        break;
      }
      case 'portalOut': {
        const p = this.world.portals.find((q) => q.id === d.id), c = GOD[p.god].color;
        this.gouffres.portalOut(d.id);
        this.cartoon.burst('POP !', c, d.x, d.y + 2, 5, 6);
        this.cartoon.puff(d.x, d.y, 0.8, 8, '#ffffff', 4);
        this.sparks(d.x, d.y, 0.5, c, 40, 16, 16);
        this.ring(d.x, d.y, c, 9, 0.6);
        this.cartoon.bounce(p.god, 0.8);
        break;
      }
      case 'kickback': {
        this.gouffres.kick(d.id);
        this.cartoon.burst(d.id === 'kbR' ? 'BOING !' : 'VLOUF !', '#ffd23f', d.x, d.y + 7, 5, 6);
        this.cartoon.puff(d.x, d.y, 0.5, 6, '#fff4dc', 2.5);
        this.sparks(d.x, d.y, 0.5, '#ffd23f', 24, 14, 10);
        this.flashLight('low', 1.4);
        this.gods.act(d.id === 'kbR' ? 'hermes' : 'athena', 'cheer', { force: true });
        this.cartoon.bounce(d.id === 'kbR' ? 'hermes' : 'athena', 0.7);
        break;
      }
      case 'lock': {
        this.cartoon.burst('CLAC !', '#b45cff', -1, 52, 7, 7);
        this.flashLight('hades', 2);
        this.ring(8.5, 45, '#b45cff', 10, 0.7);
        this.gods.act('hades', 'strike', { force: true, onHit: () => this.bolt(this.gods.tip('hades'), this.table.localToWorld(v3(-3.2, 52, 4)), '#d9a0ff', 0.4, 0.12, true) });
        this.cartoon.bounce('hades', 1);
        break;
      }
      case 'templePortalOpen':
        this.cartoon.burst('WHOOOSH !', '#ffd23f', 23.5, 64, 7, 8);
        this.sparks(23.5, 61, 2.4, '#ffd23f', 40, 14, 12);
        this.ring(23.5, 59, '#ffd23f', 10, 0.7);
        this.flashLight('zeus', 1.5, '#ffd23f');
        this.gods.act('ares', 'raise', { force: true });
        this.sanct.react('ares', 1);
        break;
      case 'templePortalClose': this.sparks(23.5, 61, 2.4, '#b89040', 16, 8, 6); break;
      case 'templePortal': {
        if (this.gouffres.temple) this.gouffres.temple.hit = 1.6;
        this.cartoon.burst('SHLOUUP !', '#ffd23f', 23.5, 64, 7, 9);
        this.sparks(23.5, 61.5, 2.4, '#fff0b0', 70, 20, 16);
        this.ring(23.5, 60, '#ffd23f', 16, 0.9);
        this.globalFlash('#ffd23f', 0.6);
        this.shakeIt(0.8);
        this.slowmo(1.2, 0.35, 'ares');
        this.wave(this.table.localToWorld(v3(23.5, 61, 2)));
        break;
      }
      case 'deluge': {
        this.storm(14, '#ffe9a8'); this.shakeIt(1.2); this.globalFlash('#ffe9c0', 0.4);
        this.lampShow('#ffd23f', 4, 'sweep');
        this.cartoon.burst('KA-BOUM !', '#ffd23f', 23.5, 50, 10, 15);
        setTimeout(() => this.cartoon.burst('10 BILLES !', '#ff7a2a', 23.5, 36, 9, 13), 500);
        for (const g of Object.keys(this.gods.gods)) { this.cartoon.bounce(g, 1.5); this.gods.act(g, 'cheer', { force: true }); }
        this.sanct.storm(8); this.sanct.all(1.5);
        this.startCine('multiball', { dur: 3.4 });
        this.godBeam('zeus');
        this.wave(this.table.localToWorld(v3(23.5, 60, 0)));
        break;
      }
      case 'godThrow': this.godThrow(d); this.sanct.react(d.god, 1); break;
      case 'thrownLand': {
        const c = GOD[d.god].color;
        this.cartoon.burst(GOD_WORD[d.god], c, d.x, d.y + 4, 5, 7.5);
        this.cartoon.puff(d.x, d.y, 0.6, 8, '#ffffff', 4);
        this.sparks(d.x, d.y, 0.6, c, 40, 18, 14);
        this.ring(d.x, d.y, c, 10, 0.6);
        this.shakeIt(0.35);
        break;
      }
      case 'divineMB': {
        this.sanct.storm(5); this.sanct.all(1.3);
        this.storm(8, '#ffe9a8'); this.shakeIt(0.9); this.globalFlash('#ffe9c0', 0.35);
        this.lampShow('#ffd23f', 3.5, 'sweep');
        this.cartoon.burst('KA-BOUM !', '#ffd23f', 23.5, 50, 9, 13);
        for (const g of Object.keys(this.gods.gods)) { this.cartoon.bounce(g, 1.3); this.gods.act(g, 'cheer', { force: true }); }
        this.startCine('multiball', { dur: 3.1 });
        this.wave(this.table.localToWorld(v3(23.5, 60, 0)));
        break;
      }
      case 'rescuePower': { const c = GOD[d.god].color; this.globalFlash(c, 0.5); this.lampShow(c, 1.2); this.shakeIt(0.6); for (const fo of this.flipperObjs) this.sparks(fo.f.x + 4 * fo.f.side, fo.f.y - 1, 1, c, 25, 16, 12); break; }
      case 'godCall': {
        const c = GOD[d.god].color;
        this.gods.act(d.god, 'point', { force: true });
        this.godBeam(d.god, 0.6, d.dur);
        this.ring(this.gods.gods[d.god].tx, this.gods.gods[d.god].ty, c, 9, 0.8);
        break;
      }
      case 'callEnd': this.gods.act(d.god, 'mourn'); for (const b of this.beams) if (b.god === d.god) b.t = Math.max(b.t, b.dur * 0.8); break;
      case 'gift': {
        this.sanct.react(d.god, 1.2);
        const c = GOD[d.god].color;
        for (const b of this.beams) if (b.god === d.god) b.t = Math.max(b.t, b.dur * 0.8);
        this.gods.act(d.god, d.god === 'zeus' ? 'strike' : 'raise', { force: true });
        const s = this.gods.gods[d.god];
        // le don jaillit de l'attribut du dieu vers la bille
        setTimeout(() => {
          const ball = this.world.balls.find((b) => b.state === 'play');
          const to = ball ? this.table.localToWorld(v3(ball.x, ball.y, 1)) : this.table.localToWorld(v3(23.5, 30, 1));
          this.bolt(this.gods.tip(d.god), to, c, 0.4, 0.14, true);
          if (ball) this.sparks(ball.x, ball.y, 1, c, 30, 14, 12);
        }, 350);
        this.ring(s.tx, s.ty, c, 16, 0.9);
        this.slowmo(0.7, 0.35, d.god);
        break;
      }
      case 'pillarUp': this.sparks(23.5, 5.4, 1, '#ffd23f', 40, 12, 16); this.ring(23.5, 5.4, '#ffd23f', 8, 0.6); this.zeusStrike(23.5, 5.4, true); break;
      case 'pillarHit': this.sparks(23.5, 6.2, 2.5, '#fff3b0', 20, 14, 10); this.pillarObj.hit = 1; this.flashLight('low', 1.2); break;
    }
  }

  // ralenti cinématique (et cadrage sur un dieu)
  slowmo(dur, scale, god) {
    this.slow = { t: 0, dur, scale };
    if (this.onSound) this.onSound('slowmo');
    // bille en jeu : simple inclinaison vers le dieu, le joueur garde la table en vue
    if (god && this.gods.gods[god] && this.camMode !== 2 && (!this.cine || this.cine.kind === 'focus')) this.cine = { kind: 'focus', god, t: 0, w: this.cine ? this.cine.w : 0, dur: dur + 0.3, maxW: this.safeForCine() ? 1 : 0.22 };
  }
  timeScale() {
    const s = this.slow, g = this.garde();
    if (!s) return g;
    const u = s.t / s.dur;
    const env = u < 0.12 ? u / 0.12 : u > 0.7 ? (1 - u) / 0.3 : 1;
    return Math.min(g, 1 - (1 - s.scale) * Math.max(0, Math.min(1, env)));
  }
  // une cinématique ne doit jamais coûter la bille : rampe suivie au ralenti, puis pause pendant le retour de la
  // caméra, puis reprise progressive
  garde() {
    const c = this.cine, now = performance.now() / 1000, dt = Math.min(0.05, now - (this.gardeT || now)); this.gardeT = now;
    if (this.game.state !== 'play') { this.loin = false; return 1; }
    if (c && c.kind !== 'focus' && c.kind !== 'rescue' && c.w > 0.3) { this.loin = true; this.pauseN = 0; this.repriseN = 0; }
    if (!this.loin) return 1;
    if (this.safeForCine()) return c && c.kind === 'ramp' ? 0.55 : 1;
    this.pauseN += dt; if (this.repriseN === 0 && (this.ecart ?? 0) > 7 && this.pauseN < 2.2) return 0.02;
    this.repriseN += dt; const u = Math.min(1, this.repriseN / 1.1); if (u >= 1) this.loin = false; return 0.3 + 0.7 * u * u * (3 - 2 * u);
  }
  letterbox() { return !!(this.slow || (this.cine && this.cine.kind !== 'tunnel' && this.cine.w > 0.3)); }
  wave(worldPos) {
    const p = (worldPos || this.table.localToWorld(v3(23.5, 50, 0))).clone().project(this.camera);
    this.finish.uniforms.waveC.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5);
    this.waveT = 0;
    if (this.onSound) this.onSound('impact');
  }
  // colonne de lumière divine au-dessus d'une statue
  godBeam(god, k = 1, dur = 2.4) {
    const s = this.gods.gods[god];
    if (!s) return;
    const col = new THREE.Color(GOD[god].color);
    const mat = new THREE.ShaderMaterial({
      uniforms: { color: { value: col.clone().multiplyScalar(0.75 * k) }, a: { value: 0 }, time: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: `varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform vec3 color; uniform float a; uniform float time; varying vec2 vUv; varying float vD;
        void main(){ float edge = pow(sin(vUv.x * 3.14159), 2.0); float fade = smoothstep(1.0, 0.0, vUv.y) * smoothstep(0.0, 0.08, vUv.y);
          float streak = 0.7 + 0.3 * sin(vUv.x * 40.0 + time * 3.0 + vUv.y * 6.0);
          gl_FragColor = vec4(color * edge * fade * streak * a * smoothstep(30.0, 70.0, vD), 1.0); }`,
    });
    const m = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 2.2, 70, 32, 1, true), mat);
    const p = s.root.getWorldPosition(new THREE.Vector3());
    m.position.copy(p).add(new THREE.Vector3(0, 35, 0));
    this.scene.add(m);
    this.beams.push({ m, t: 0, dur, god });
    this.gods.flare(god, 2);
  }

  // Zeus lance la foudre depuis sa main vers un point du plateau
  zeusStrike(x, y, force = false) {
    this.gods.act('zeus', 'strike', {
      force,
      onHit: () => {
        const tip = this.gods.tip('zeus');
        const to = this.table.localToWorld(v3(x, y, 2.5));
        this.bolt(tip, to, '#e8f0ff', 0.35, 0.2, true);
        this.bolt(tip, to, '#ffffff', 0.2, 0.08, true);
        this.sparks(x, y, 2.5, '#dfe8ff', 25, 18, 12);
        this.ring(x, y, '#cfe0ff', 6, 0.4);
        this.globalFlash('#cfe0ff', 0.25);
        this.gods.flare('zeus', 1);
        if (this.onThunder) this.onThunder();
      },
    });
  }

  globalFlash(color, amount) { this.flashes.push({ color: new THREE.Color(color), a: amount }); }

  shakeIt(a, dx = 0, dy = 0) {
    this.shakeV = Math.max(this.shakeV, a);
    if (dx || dy) this.shake.set(-dx * 0.8, 0, dy * 0.8);
  }

  setCamMode(m) { this.camMode = m; localStorage.setItem('olympos.cam', String(m)); }

  // téléphone en « Version pour ordinateur » : la page se croit large de 980 points sur un écran qui en fait 385, et le
  // jeu dessinait 6,5 fois trop de pixels (13 i/s sur un Galaxy S10). Ramène au nombre de points réels de l'écran.
  echelle() { return this.mobile && window.screen ? Math.min(1, Math.min(screen.width, screen.height) / Math.max(1, Math.min(window.innerWidth, window.innerHeight))) : 1; }

  // ── qualité adaptative : vise 60 images/s en allégeant ce qui freine vraiment (voir Governor) ──
  perfTick(realDt) {
    const g = this.gov || (this.gov = new Governor({ onPixels: (l) => this.applyQuality(l), onDetail: (l) => this.applyDetail(l) }));
    // l'Olympe est la table la plus chargée : un téléphone y passait ses huit premières secondes à 30 i/s avant de s'alléger
    if (!this.pretMobile) { this.pretMobile = true; if (this.mobile && !this.th) g.set('detail', 3, 4); }
    // images volontairement espacées (30 i/s sur mobile) : rien à en conclure
    if (this.throttled) { g.reset(); return; }
    g.tick(realDt, this.cpuMs || 0, !this.busy);
    this.fps = g.fps;
    // téléphone qui ne tient pas 45 i/s même au plus bas (souvent bridé par la chaleur) : 30 i/s régulières
    // valent mieux qu'une image qui saute entre 11 et 40, et la puce chauffe deux fois moins
    if (this.mobile && g.pixels >= 7 && g.detail >= 4 && g.fps < 45) { this.slowT = (this.slowT || 0) + realDt; if (this.slowT > 3) this.halfRate = true; } else this.slowT = 0;
  }
  // moins de pixels (carte graphique saturée)
  applyQuality(l) {
    const m = this.maxPR;
    let pr = [m, m, Math.min(m, 1.25), Math.min(m, 1.1), Math.min(m, 1), Math.min(m, 1), 0.85, 0.7][l];
    if (this.mobile) {
      // téléphone (3 à 4 pixels par point) : le halo (bloom, ~10 passes plein écran) part avant la netteté,
      // et la résolution ne descend pas sous 0,85 (à 0,7 l'image devenait une bouillie de pixels)
      pr = [m, Math.min(m, 1.25), Math.min(m, 1.1), Math.min(m, 1), Math.min(m, 1), Math.min(m, 1), 0.9, 0.85][l];
      this.bloom.enabled = l < 4;
    }
    this.qualityLevel = l;
    this.pr = pr;
    if (Math.abs(this.renderer.getPixelRatio() - pr * this.echelle()) > 0.01) this.resize();
    this.applyLoad();
  }
  // moins d'objets (processeur saturé) : l'image garde toute sa netteté
  applyDetail(d) { this.detailLevel = d; this.applyLoad(); }
  applyLoad() {
    const l = this.qualityLevel || 0, d = this.detailLevel || 0;
    this.cubeOff = l >= 1 || d >= 1; if (this.reel) { this.reel.enabled = l < 4; this.reel.u.refl.value = l < 3 ? 1 : 0; }
    this.shadowEvery = Math.max(l >= 5 ? 2 : 1, [1, 2, 3, 4, 6][d]);
    if (this.sanct) { this.sanct.setQuality(Math.max(l, [0, 0, 3, 5, 7][d])); this.sanct.setDetail(d); }
    if (this.beasts) this.beasts.root.visible = d < 3;
  }

  // fusion des objets immobiles (une fois, au chargement) : moins d'appels de dessin
  optimize() {
    if (this.batched) return this.batched;
    const snd = this.onSound; this.onSound = null;
    const names = ['bumper', 'sling', 'drop', 'dropReset', 'standup', 'spinner', 'lane', 'disc', 'hopDone', 'drain', 'rampEnter', 'shot', 'scoop', 'eject', 'tunnelEnter', 'tunnelDone', 'forgeGrab', 'forgeFling', 'aegis', 'god', 'jackpot', 'multiball', 'flash', 'title', 'portalIn', 'portalOut', 'kickback', 'lock', 'templePortalOpen', 'templePortal', 'templePortalClose', 'deluge', 'godThrow', 'thrownLand', 'divineMB', 'godCall', 'callEnd', 'gift', 'pillarUp', 'pillarHit', 'skySun', 'skyDone', 'heliosLit', 'wingsLit'];
    const ids = { bumper: ['b1', 'b2', 'b3'], drop: ['d1', 'd2', 'd3'], standup: ['s1', 's2', 's3'], portalIn: ['tartare', 'hermes'], portalOut: ['tartare', 'hermes'], kickback: ['kbL', 'kbR'], shot: ['rampL', 'rampR', 'orbitL', 'orbitR'], lane: [0, 1, 2, 3] };
    const perGod = new Set(['god', 'gift', 'godThrow', 'godCall', 'callEnd', 'portalOut', 'jackpot', 'shot']);
    const prims = {};
    for (const [k, v] of Object.entries(this)) if (v === null || typeof v === 'number' || typeof v === 'boolean') prims[k] = v;
    const warm = () => {
      // les effets différés (setTimeout) sont joués tout de suite, pendant l'essai
      const st = window.setTimeout, later = [];
      window.setTimeout = (fn, ms, ...a) => { if (typeof fn === 'function') later.push(() => fn(...a)); return 0; };
      try {
        for (const n of names) for (const god of perGod.has(n) ? Object.keys(GOD) : ['zeus']) for (const id of ids[n] || [undefined]) {
          try { this.fx(n, { id, i: id, god, x: 23.5, y: 50, h: 1, x0: 23.5, y0: 98, h0: 6, text: ' ', sub: ' ', color: '#ffffff', side: 'L', n: 1 }); } catch { /* données d'essai incomplètes */ }
        }
        for (let i = 0; i < later.length && i < 500; i++) { try { later[i](); } catch { /* idem */ } }
        // sauvetages divins : leurs objets n'existent que pendant l'effet
        const fb = { id: -99, x: 23.5, y: 8, h: 0, vx: 0, vy: 0, state: 'rescue' };
        // (chaque sauvetage efface le précédent : compiler après chacun)
        for (const god of Object.keys(GOD)) {
          for (const n of ['rescue', 'rescueAct', 'rescuePower']) { try { this.fx(n, { god, ball: fb, act: 1 }); } catch { /* idem */ } }
          for (let i = 0; i < 20; i++) { try { this.update(1 / 60, true, 1 / 60); } catch { /* idem */ } }
          this.compileFor(this.scene, true); this.pinPrograms();
        }
        for (let i = 0; i < 100; i++) { try { this.update(1 / 60, true, 1 / 60); } catch { /* idem */ } }
        // shaders de tous ces effets éphémères compilés maintenant, puis gardés (voir pinPrograms)
        this.compileFor(this.scene, true); this.pinPrograms();
      } finally { window.setTimeout = st; }
    };
    // après l'essai : tout s'éteint (60 s simulées à grands pas), puis l'état d'écran revient à l'initial
    const settle = () => {
      for (let i = 0; i < 600; i++) { try { this.update(0.1, true, 0.1); } catch { /* idem */ } }
      for (const [k, v] of Object.entries(prims)) if (k !== 't' && k !== 'frame' && k !== 'waveT') this[k] = v;
    };
    const exclude = [this.beasts && this.beasts.root].filter(Boolean);
    // statues : cachées tant qu'elles ne sont pas sculptées, mais leurs accessoires (armes, casques, socles) se
    // fusionnent déjà, os par os
    const unveil = Object.values(this.gods.gods || {}).map((s) => s.fig).filter(Boolean);
    try { this.batched = batchStatic(this, { exclude, warm, unveil }); } catch (e) { console.warn('fusion', e); this.batched = { err: e.message }; }
    settle();
    this.tuneMaterials();
    this.cine = null; this.slow = null; this.show = null; this.camPos = null; this.screenFlash = 0; this.desat = 0; this.shakeV = 0;
    this.onSound = snd;
    return this.batched;
  }

  // un matériau transparent ET double face est dessiné deux fois par three.js, qui le marque « à recompiler » à
  // chaque passe : 1 ms de processeur par image à rechercher des programmes déjà connus. Une passe suffit ici.
  tuneMaterials() {
    this.scene.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) if (m.transparent && m.side === THREE.DoubleSide) m.forceSinglePass = true; });
    // un même matériau sur des objets instanciés et ordinaires change de programme à chaque alternance
    const plain = new Set(), twin = new Map();
    this.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) for (const m of [].concat(o.material)) plain.add(m); });
    this.scene.traverse((o) => {
      if (!o.isInstancedMesh || !plain.has(o.material)) return;
      if (!twin.has(o.material)) twin.set(o.material, o.material.clone());
      o.material = twin.get(o.material);
    });
  }

  // halos et lueurs éteints (opacité nulle) : retirés du dessin par leur calque, sans toucher à `visible`
  // que le jeu et les animations gèrent de leur côté
  skipFaded() {
    if (!this.fadeList || this.frame % 90 === 0) {
      const L = (this.fadeList = []);
      this.scene.traverse((o) => { if ((o.isMesh || o.isSprite) && !Array.isArray(o.material) && o.material.transparent && !o.material.isShaderMaterial) L.push(o); });
    }
    for (const o of this.fadeList) o.layers.mask = o.material.opacity > 0.004 ? 1 : 0;
  }

  // textures des effets envoyées à la carte graphique avant la partie (sinon au premier affichage, en plein bonus)
  uploadFx() {
    const list = [...Object.keys(GOD).map((g) => (this.icons || (this.icons = {}))[g] || (this.icons[g] = tex(iconCanvas(g, 256, '#ffffff')))), ...this.cartoon.cache.values(), this.cartoon.puffTex, this.cartoon.starTex];
    let i = 0;
    const next = () => { if (i < list.length) { this.renderer.initTexture(list[i++]); setTimeout(next, 8); } };
    next();
  }

  // compilation parallèle de tous les shaders (KHR_parallel_shader_compile) avant la première image
  precompile(maxMs = 20000) {
    try { this.titles.prewarm(); } catch (e) { console.warn('glyphes', e); }
    return Promise.race([this.compileFor(this.scene, true), new Promise((r) => setTimeout(r, maxMs))]).catch(() => {});
  }

  // précompile les shaders de TOUT ce qui existe, y compris les effets encore cachés (portail, déluge,
  // sauvetages…) : sinon chaque premier affichage compile en pleine partie et l'image se fige
  warmShaders() { this.compileFor(this.scene, true).then(() => this.pinPrograms()).catch(() => {}); }

  // un effet qui jette ses matériaux libère leur programme : au prochain effet, tout est recompilé
  // (0,1 à 1 s figé à chaque sauvetage). Les programmes déjà compilés sont donc gardés pour toute la partie.
  // l'avatar géant des sauvetages copie une statue sculptée : son shader est compilé dès la première statue
  prewarmGhost(statue) {
    if (this._ghostWarm) return; this._ghostWarm = true;
    let g; try { g = buildGhost(statue, '#ffffff'); } catch (e) { return; }
    this.scene.add(g.G);
    const done = () => { this.scene.remove(g.G); this.pinPrograms(); };
    this.compileFor(g.G, true).then(done, done);
  }

  pinPrograms() {
    for (const p of this.renderer.info.programs) if (!p.__pin) { p.usedTimes += 1e6; p.__pin = true; }
  }

  // compile les shaders d'un sous-arbre (objets cachés compris) POUR LA CIBLE RÉELLE : la scène est dessinée
  // dans le tampon du compositeur (linéaire, sans tone mapping) ; compilés pour l'écran, les programmes ne
  // servent à rien et la vraie variante se compile en pleine partie (à-coups de 1 à 2 s au déluge)
  compileFor(root, showHidden = true) {
    const R = this.renderer, hidden = [];
    if (showHidden) root.traverse((o) => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    const prev = R.getRenderTarget();
    let p = null;
    try {
      R.setRenderTarget(this.composer.readBuffer);
      p = R.compileAsync ? R.compileAsync(root, this.camera, this.scene) : (R.compile(root, this.camera, this.scene), null);
    } catch (e) { console.warn('précompilation', e); }
    finally { R.setRenderTarget(prev); for (const o of hidden) o.visible = false; }
    return Promise.resolve(p).catch(() => {});
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight, pr = this.pr * this.echelle();
    this.renderer.setPixelRatio(pr); this.composer.setPixelRatio(pr);
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  // ───────────────────────── mise à jour par image ─────────────────────────
  update(dt, noRender = false, realDt = dt) {
    this.t += dt;
    // seules les vraies images comptent : les essais du chargement (optimize, 700 pas de 0,1 s sans
    // affichage) passaient pour du 10 i/s et la partie démarrait en qualité minimale
    const cpu0 = performance.now();
    if (!noRender) this.perfTick(this.rawDt ?? realDt);
    if (this.slow) { this.slow.t += realDt; if (this.slow.t >= this.slow.dur) this.slow = null; }
    this.waveT += realDt;
    this.desat = Math.max(0, this.desat - realDt * 0.45);
    for (const b of this.beams) {
      b.t += realDt;
      const u = b.t / b.dur;
      b.m.material.uniforms.a.value = Math.min(1, u * 5) * Math.max(0, 1 - Math.max(0, u - 0.5) * 2);
      b.m.material.uniforms.time.value = this.t;
      b.m.scale.x = b.m.scale.z = 0.6 + Math.min(1, u * 3) * 0.4;
      if (u >= 1) { this.scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); }
    }
    this.beams = this.beams.filter((b) => b.t < b.dur);
    this.frame++;
    if (this.frame % 120 === 0) this.pinPrograms();
    const W2 = this.world, G = this.game;
    const t = this.t;

    const { tunnelBall, skyBall } = this.updateBalls(t);
    this.rescueFx.update(dt, t);
    this.cartoon.update(dt, t);
    this.sanct.update(dt, t, this.camera);
    this.beasts.update(dt, t);
    this.gouffres.update(dt, t, G);
    if (tunnelBall) {
      const p = this.balls.get(tunnelBall.id).position;
      this.tunnelLight.position.copy(p); this.tunnelLight.intensity = 60;
      this.ballGlow.position.copy(p); this.ballGlow.material.opacity = 0.8;
      if (this.frame % 2 === 0) this.emit(p, TUNNEL_C, hasard(2, 2), 0.5, 0, 1.6);
    } else if (skyBall) {
      // Char d'Hélios : la lumière du tunnel suit la bille, en or
      const p = this.balls.get(skyBall.id).position;
      this.tunnelLight.color.set(skyBall.sky.def.id === 'hermes' ? '#5dffa8' : '#ffb347'); this.tunnelLight.position.copy(p); this.tunnelLight.intensity = 70;
      this.ballGlow.position.copy(p); this.ballGlow.material.opacity = 0.9;
    } else { this.tunnelLight.intensity = 0; this.ballGlow.material.opacity = 0; }
    if (tunnelBall) this.tunnelLight.color.set('#c07aff');
    const skyPos = skyBall ? this.balls.get(skyBall.id).position : null;
    if (this.helios) this.helios.update(dt, t, skyBall, !!(G && G.heliosLit && G.state === 'play'), skyPos);
    if (this.hermesLoop) this.hermesLoop.update(dt, t, skyBall, !!(G && G.wingsLit && G.state === 'play'), skyPos);

    this.updateMecs(dt, t);
    this.toys.update(dt, t, G);
    {
      const fb = W2.balls.find((b) => b.state === 'play') || W2.balls[0];
      const bm = fb && this.balls.get(fb.id);
      this.gods.update(dt, t, bm && bm.visible ? bm.getWorldPosition(this._gp || (this._gp = new THREE.Vector3())) : null, W2.balls.filter((b) => b.state === 'play' || b.state === 'ramp' || b.state === 'magnet').map((b) => ({ x: b.x, y: b.y, speed: b.state === 'ramp' ? b.ramp.v : b.speed })));
    }
    this.titles.update(dt);

    {
      const o = this.pillarObj, up = W2.pillar.enabled;
      o.h += ((up ? 1 : 0) - o.h) * Math.min(1, dt * (up ? 6 : 4));
      o.hit = Math.max(0, o.hit - dt * 4);
      o.g.position.y = -2.8 + o.h * 2.8;
      o.glowMat.color.set('#ffd23f').multiplyScalar(1 + o.h * (1.5 + Math.sin(t * 8) * 0.5) + o.hit * 4);
      o.pool.material.opacity = o.h * 0.4 + o.hit * 0.6;
      if (up && this.frame % 11 === 0) this.bolt(v3(23.5, 5.4, 2.9), v3(23.5 + (Math.random() - 0.5) * 6, 5.4 + Math.random() * 3, 0.2), '#fff3b0', 0.1, 0.05);
    }
    // ── statues reliées au jeu ──
    {
      const call = G.call;
      const st = {
        zeus: W2.pillar.enabled ? 1 : 0,
        poseidon: G.saveUntil > G.time ? 1 : 0,
        athena: W2.mag.aegisL.on ? 1 : 0,
        ares: W2.mag.forge.on ? 1 : 0,
        apollon: G.bonusMult > 1 ? Math.min(1, (G.bonusMult - 1) / 3) : 0,
        hermes: G.doubleUntil > G.time ? 1 : 0,
        hades: G.mbReady || G.superLit ? 1 : 0,
      };
      for (const [id, s] of Object.entries(this.gods.gods)) {
        s.armedT = G.state === 'play' ? st[id] : 0;
        s.callT = call && call.god === id ? 1 : 0;
        s.awake = !!(G.godDone && G.godDone[id]);
      }
      // l'appel : des feux follets partent de l'attribut du dieu vers son tir
      if (call && G.state === 'play') {
        this.wispClock -= dt;
        if (this.wispClock <= 0) {
          this.wispClock = 0.32;
          const tp = CALL_TARGET[call.god];
          const p0 = this.table.worldToLocal(this.gods.tip(call.god));
          const p1 = v3(tp[0], tp[1], 1.2);
          const ctrl = p0.clone().lerp(p1, 0.5); ctrl.y += 10 + p0.distanceTo(p1) * 0.15;
          this.wisps.push({ p0, p1, ctrl, t: 0, dur: 1.1, col: new THREE.Color(GOD[call.god].color) });
        }
      }
      const q = VQ, zero = VZ.set(0, 0.4, 0), j = VJ;
      for (const w of this.wisps) {
        w.t += dt;
        const u = Math.min(1, w.t / w.dur), a = 1 - u;
        q.set(0, 0, 0).addScaledVector(w.p0, a * a).addScaledVector(w.ctrl, 2 * a * u).addScaledVector(w.p1, u * u);
        for (let k = 0; k < 3; k++) {
          j.set(q.x + (Math.random() - 0.5) * 0.5, q.y + (Math.random() - 0.5) * 0.5, q.z + (Math.random() - 0.5) * 0.5);
          this.emit(j, w.col, zero, 0.7, 0, 2.6);
        }
        if (u >= 1) this.sparks(w.p1.x + W / 2, CY - w.p1.z, 1, '#' + w.col.getHexString(), 4, 6, 4);
      }
      this.wisps = this.wisps.filter((w) => w.t < w.dur);
      // Titanomachie : les dieux foudroient les billes pour les galvaniser
      if (G.mbActive && G.state === 'play') {
        this.divineClock -= dt;
        const live = W2.balls.filter((b) => b.state === 'play');
        if (this.divineClock <= 0 && live.length) {
          this.divineClock = 1.6 + Math.random() * 1.6;
          const ids = Object.keys(this.gods.gods);
          const id = ids[Math.floor(Math.random() * ids.length)];
          const b = live[Math.floor(Math.random() * live.length)];
          const c = GOD[id].color;
          this.gods.act(id, 'strike', { onHit: () => {
            if (b.state !== 'play') return;
            this.bolt(this.gods.tip(id), this.table.localToWorld(v3(b.x, b.y, 1)), c, 0.3, 0.12, true);
            this.sparks(b.x, b.y, 1, c, 18, 12, 8);
            if (this.onSound) this.onSound('divine');
          } });
        }
      }
    }

    this.trail();
    this.present(dt, noRender, realDt, cpu0);
  }

  // caméra, passe finale et affichage
  present(dt, noRender, realDt, cpu0) {
    const t = this.t;
    this.updateCamera(realDt);
    this.screenFlash = Math.max(0, this.screenFlash - dt * 1.5);
    this.finish.uniforms.time.value = t % 100;
    this.finish.uniforms.flash.value = this.screenFlash;
    this.noir = Math.max(0, (this.noir || 0) - realDt * 2.4); this.finish.uniforms.noir.value = Math.min(1, Math.max(this.noir, this.noirPlan || 0));
    this.finish.uniforms.sat.value = 1 - this.desat * 0.85;
    this.finish.uniforms.waveT.value = this.waveT;
    this.finish.uniforms.aspect.value = this.camera.aspect;
    if (!noRender) {
      this.pools.update();
      this.skipFaded();
      this.updateReflections();
      // gros effets superposés : les ombres (~140 appels) une image sur deux, imperceptible dans le feu de l'action
      this.busy = this.world.balls.length > 2 || this.boltFx.live.length > 5 || this.cartoon.items.length > 14;
      const every = Math.max(this.shadowEvery || 1, this.busy ? 2 : 1), sm = this.renderer.shadowMap;
      sm.autoUpdate = every === 1;
      if (every > 1 && this.frame % every === 0) sm.needsUpdate = true;
      if (this.reel) { const c = this.cine, f = this.projo && this.projo.f ? 1 : c && c.kind !== 'focus' && c.kind !== 'ramp' ? c.w : 0, U = this.reel.u; U.flou.value += (f - U.flou.value) * Math.min(1, realDt * 5); if (this.camLook) U.foyer.value += (this.camLook.distanceTo(this.camera.position) - U.foyer.value) * Math.min(1, realDt * 9); }
      this.composer.render(dt);
      this.cpuMs = performance.now() - cpu0;
    }
  }

  // mécanismes de la table : flippers, bumpers, cibles, rampes, portillons, lampes
  updateMecs(dt, t) {
    const W2 = this.world, G = this.game;
    {
      const q = G.rescueQTE, on = q && !q.fired;
      for (const o of this.flipperObjs) {
        o.g.rotation.y = o.f.angle;
        o.glowMat.opacity = on ? 0.45 + 0.4 * Math.sin(t * 14) : Math.max(0, o.glowMat.opacity - dt * 3);
        if (on) o.glowMat.color.set(GOD[q.god].color);
      }
    }

    for (const o of Object.values(this.bumperObjs)) {
      o.hit = Math.max(0, o.hit - dt * 5);
      o.bodyMat.emissiveIntensity = 0.35 + o.hit * 4 + (G.godDone && G.godDone.zeus ? 0.6 + 0.4 * Math.sin(t * 6) : 0);
      o.capMat.emissiveIntensity = 0.25 + o.hit * 2.5;
      o.capG.position.y = 2.45 - o.hit * 0.45;
      o.pool.material.opacity = 0.18 + o.hit * 0.8;
    }
    for (const o of Object.values(this.slingObjs)) {
      o.hit = Math.max(0, o.hit - dt * 7);
      o.holder.position.set(o.base.x + o.nx * o.hit * 0.6, o.base.y, o.base.z - o.ny * o.hit * 0.6);
      o.plastic.material.emissiveIntensity = 0.3 + o.hit * 2;
      o.pool.material.opacity = 0.1 + o.hit * 0.7;
    }
    for (const [id, o] of Object.entries(this.dropObjs)) {
      const up = W2.dropSegs[id].enabled;
      const target = up ? 1.2 : -1.35;
      o.h += (target - o.h) * Math.min(1, dt * (up ? 10 : 25));
      o.m.position.y = o.h;
      o.face.emissiveIntensity = up ? 0.35 + 0.25 * Math.sin(t * 3 + o.m.position.z) : 0;
    }
    for (const o of Object.values(this.standObjs)) {
      o.hit = Math.max(0, o.hit - dt * 4);
      const lit = G.standLit && G.standLit[o.i];
      o.mat.emissiveIntensity = (lit ? 1.6 : 0.15 + 0.15 * Math.sin(t * 4 + o.i)) + o.hit * 3;
      o.pool.material.opacity = (lit ? 0.35 : 0.05) + o.hit * 0.6;
    }
    // la cible centrale s'enfonce quand le portail de l'Olympe s'ouvre
    if (this.world.templePortal) { const o = this.standObjs.s2, tgt = this.world.templePortal.open ? -2.4 : 1.0; o.m.position.y += (tgt - o.m.position.y) * Math.min(1, dt * 8); }
    for (const [id, o] of Object.entries(this.rampObjs)) {
      o.hit = Math.max(0, o.hit - dt * 1.5);
      o.floorMat.emissiveIntensity = 0.12 + o.hit * 1.5;
      o.glass.emissiveIntensity = 0.08 + o.hit * 1.0;
      // LED : défilement rapide quand la bille monte, lent quand le tir est allumé
      {
        const onRamp = W2.balls.some((b) => b.state === 'ramp' && b.ramp.def.id === id);
        const lit = G.state === 'play' ? G.lamp('arrow_' + id) : 1;
        const c = LED_C;
        const speed = onRamp ? 3.2 : lit >= 2 ? 1.4 : 0.5;
        o.ledPh = (o.ledPh || 0) + dt * speed;
        // guirlandes : une image sur deux suffit (une rampe puis l'autre), en jeu l'œil ne voit pas la différence
        o.ledTour ??= (this.ledN = (this.ledN || 0) + 1);
        if (onRamp || (this.frame + o.ledTour) % 2 === 0) { o.ledPts.forEach((q, k) => {
          const wave = 0.5 + 0.5 * Math.sin((q.u * 9 - o.ledPh * 4) * Math.PI);
          const lvl = onRamp ? 0.25 + wave * 2.2 : lit ? 0.15 + wave * (lit >= 2 ? 1.3 : 0.6) : 0.12;
          c.copy(o.color).multiplyScalar(lvl + o.hit * 1.5);
          o.leds.setColorAt(k, c);
        });
        o.leds.instanceColor.needsUpdate = true; }
        if (this.rampSigns && this.rampSigns[id]) this.rampSigns[id].emissiveIntensity = 0.45 + (lit >= 2 ? 0.35 + 0.25 * Math.sin(t * 8) : 0) + o.hit * 1.2;
      }
    }
    {
      const o = this.scoopObj;
      o.hit = Math.max(0, o.hit - dt * 0.8);
      o.ringMat.color.set(this.th ? this.th.accent : '#b45cff').multiplyScalar(1.5 + Math.sin(t * 4) * 0.5 + o.hit * 3);
      o.pool.material.opacity = 0.25 + Math.sin(t * 3) * 0.08 + o.hit * 0.6;
      if (this.toys && this.frame % 3 === 0) for (const b of this.toys.hades.brazier) this.flame(b.x, b.y, b.h, Math.random() < 0.3 ? '#ff7adf' : '#9a3cff');
    }
    {
      const o = this.spinnerObj;
      o.angle += o.vel * dt;
      o.vel *= Math.exp(-dt * 1.4);
      if (Math.abs(o.vel) < 0.3) { o.vel = 0; o.angle += (Math.round(o.angle / Math.PI) * Math.PI - o.angle) * Math.min(1, dt * 6); }
      o.g.rotation.x = o.angle;
      o.plateMat.emissiveIntensity = 0.1 + Math.min(2, Math.abs(o.vel) * 0.05);
    }
    if (this.discObj) {
      const o = this.discObj;
      o.hit = Math.max(0, o.hit - dt * 2);
      o.disc.rotation.z = W2.disc.angle;
      o.mat.emissiveIntensity = 0.15 + o.hit * 0.8;
      o.pool.material.opacity = 0.12 + o.hit * 0.5;
    }
    // aimants : arcs électriques
    if (W2.mag.forge) {
      const fm = W2.mag.forge;
      if (fm.on && this.frame % 9 === 0) {
        const a1 = Math.random() * Math.PI * 2, a2 = a1 + 1 + Math.random() * 2;
        this.bolt(v3(23.5 + Math.cos(a1) * 4.6, 36 + Math.sin(a1) * 4.6, 0.4), v3(23.5 + Math.cos(a2) * 4.6, 36 + Math.sin(a2) * 4.6, 0.4), '#ffb060', 0.12, 0.06);
      }
      for (const m of W2.magnets) {
        if (m.held && this.frame % 3 === 0) {
          const a = Math.random() * Math.PI * 2;
          const col = m.id === 'forge' ? '#ffb060' : '#cfe0ff';
          this.bolt(v3(m.x + Math.cos(a) * (m.id === 'forge' ? 4.6 : 2), m.y + Math.sin(a) * (m.id === 'forge' ? 4.6 : 2), 0.3), v3(m.x, m.y, R + 0.4), col, 0.1, 0.07);
          this.sparks(m.x, m.y, R + 0.4, col, 3, 10, 8);
        }
      }
      this.lights.forge.userData.base = fm.on ? 6 + Math.sin(t * 8) * 2 : 0;
    }
    for (const o of this.gateObjs) {
      let want = 0;
      for (const b of W2.balls) {
        if (b.state !== 'play') continue;
        const mx = (o.a[0] + o.b[0]) / 2, my = (o.a[1] + o.b[1]) / 2;
        if (Math.hypot(b.x - mx, b.y - my) < 4) want = 1.3;
      }
      o.angle += (want - o.angle) * Math.min(1, dt * (want ? 18 : 4));
      o.pivot.rotation.x = -o.angle;
    }
    {
      const pull = G.plungerPull || 0;
      this.plungerObj.g.position.z = this.plungerObj.base + pull * 3.2;
      this.plungerObj.spring.scale.z = 1 - pull * 0.45;
    }
    // lampes (+ spectacle)
    const sh = this.show;
    if (sh) { sh.t += dt; if (sh.t > sh.dur) this.show = null; }
    for (const ins of this.inserts) {
      const st = G.lamp(ins.id);
      let target;
      if (st === 4) {
        const ph = t * 3 - ins.idx * 0.45;
        target = Math.pow(Math.max(0, Math.sin(ph)), 6) * 2.4 + 0.12;
      } else if (st === 1) target = 2.2;
      else if (st === 2) target = Math.sin(t * Math.PI * 2 * 1.6) > 0 ? 2.2 : 0.15;
      else if (st === 3) target = Math.sin(t * Math.PI * 2 * 5) > 0 ? 2.8 : 0.15;
      else target = 0.13;
      let col = ins.base;
      if (sh) {
        const front = sh.t * 90 - 10;
        const k = Math.max(0, 1 - Math.abs(ins.y - front) / 14) * (1 - sh.t / sh.dur);
        if (k > 0) { target = Math.max(target, 3 * k); col = INS_C.copy(ins.base).lerp(sh.color, k); }
      }
      ins.level += (target - ins.level) * Math.min(1, dt * 22);
      ins.mat.color.copy(col).multiplyScalar(ins.level);
      ins.pool.material.color.copy(col);
      ins.pool.material.opacity = Math.min(0.8, Math.max(0, ins.level - 0.13) * 0.22);
    }
    for (const p of this.gi) p.material.opacity = G.tilted ? 0 : 0.1 + Math.sin(t * 2 + p.userData.ph) * 0.015;
    this.updateLights(dt);
    this.boltFx.update(dt);
    this.ringFx.update(dt);
    for (const f of this.floaters) {
      f.life -= dt;
      const k = 1 - f.life / f.max;
      f.s.position.y = 4 + k * 22;
      f.s.material.opacity = Math.sin(Math.min(1, k * 1.2) * Math.PI);
      if (f.life <= 0) { this.table.remove(f.s); f.s.material.dispose(); }
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    this.updateParticles(dt);
  }
  trail() {
    const W2 = this.world;
    // traînée lumineuse des billes rapides
    for (const b of W2.balls) {
      if (b.state !== 'play' && b.state !== 'ramp') continue;
      const sp = b.state === 'ramp' ? b.ramp.v : b.speed || 0;
      if (sp < 20) continue;
      const m = this.balls.get(b.id);
      if (!m) continue;
      // traînée d'or toujours présente, plus longue et plus vive quand la bille file
      const k = Math.min(1, sp / 350);
      this.emit(m.position, this.trailColor || TRAIL_C, hasard(0.6, 0, 0.4), 0.25 + k * 0.35, 0, 1.0 + k * 1.6);
      if (sp > 160 && this.frame % 2 === 0) this.emit(m.position, BLANC, hasard(3, 0, 1), 0.3, 4, 2.2);
    }
  }

  updateLights(dt) {
    if (!this.hemiC) { this.hemiC = this.hemi.color.clone(); this.hemiI = this.hemi.intensity; this.keyI = this.key.intensity; }
    // lumières
    for (const l of Object.values(this.lights)) {
      l.userData.boost = Math.max(0, l.userData.boost - dt * 2.5);
      l.intensity = l.userData.base * (1 + l.userData.boost * 8) + (l === this.lights.forge ? l.userData.boost * 60 : 0);
      if (l.userData.boost < 0.05) l.color.lerp(l.userData.color, Math.min(1, dt * 4));
    }
    let flash = 0; const fc = FL_C.setRGB(0, 0, 0);
    if (this.flashes.length) {
      for (const f of this.flashes) { f.a -= dt * 1.6; if (f.a > 0) { fc.r += f.color.r * f.a; fc.g += f.color.g * f.a; fc.b += f.color.b * f.a; flash += f.a; } }
      this.flashes = this.flashes.filter((f) => f.a > 0);
    }
    this.hemi.intensity = this.hemiI + Math.min(flash, 1) * 1.1;
    this.hemi.color.copy(this.hemiC).lerp(fc.multiplyScalar(1 / Math.max(flash, 1e-3)), Math.min(1, flash));
    this.key.intensity = this.game.tilted ? 0.5 : this.keyI;

  }

  // place les billes, leur roulement et leurs halos
  updateBalls(t) {
    const W2 = this.world;
    // billes
    const seen = new Set();
    this.haloFx.begin(); this.starFx.begin();
    let tunnelBall = null, skyBall = null;
    for (const b of W2.balls) {
      seen.add(b.id);
      let m = this.balls.get(b.id);
      if (!m) {
        m = new THREE.Mesh(this.ballGeo || (this.ballGeo = new THREE.SphereGeometry(R, 48, 32)), this.M.ball);
        m.castShadow = true;
        m.userData.ph = Math.random() * 6;
        this.table.add(m);
        this.balls.set(b.id, m);
      }
      let h = R + b.h;
      if (b.state === 'held') h = R - 1.6;
      if (b.state === 'under') h = -4;
      if (b.state === 'magnet') h = R + 0.35 + Math.sin(t * 9) * 0.12;
      m.position.copy(v3(b.x, b.y, h));
      if (b.vue) m.position.copy(b.vue);      // bille montrée ailleurs que sur le plateau (manège)
      m.visible = b.state !== 'under' && b.state !== 'vault';
      // traînée de la bille lancée par un dieu
      if (b.thrown && b.state === 'hop') {
        const c = this._thrC || (this._thrC = new THREE.Color());
        c.set(GOD[b.thrown].color);
        for (let k = 0; k < 3; k++) this.emit(m.position, c, hasard(3, 3), 0.45 + Math.random() * 0.3, 0, 2.4);
        if (b.thrown === 'zeus' && this.frame % 9 === 0) this.bolt(m.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, 2, (Math.random() - 0.5) * 4)), m.position.clone(), '#fff3b0', 0.12, 0.06);
      }
      if (b.state === 'sky') skyBall = b;
      if (b.state === 'tunnel') {
        tunnelBall = b;
        const [h0, h1] = W2.tunnelDef.hidden;
        if (b.tun.s > h0 + 1 && b.tun.s < h1 - 1) m.visible = false;
      }
      // halo doré + étoile scintillante qui accompagnent la bille
      if (m.visible) {
        const q = m.position, ph = m.userData.ph, tw = 0.75 + 0.25 * Math.sin(t * 9 + ph), k = m.scale.x;
        this.haloFx.push(q.x, q.y, q.z, 6.5 * k, HALO_C, 0.42 + 0.12 * Math.sin(t * 5 + ph));
        this.starFx.push(q.x, q.y, q.z, 5 * tw * k, STAR_C, 0.85, t * 1.7 + ph);
      }
      // roulement visuel
      const dx = b.rollX, dy = b.rollY;
      if (dx || dy) {
        const d = Math.hypot(dx, dy);
        m.rotateOnWorldAxis(VQ.set(-dy, 0, -dx).normalize().applyQuaternion(this.table.quaternion), d / R);
        b.rollX = 0; b.rollY = 0;
      }
    }
    for (const [id, m] of this.balls) if (!seen.has(id)) { this.table.remove(m); this.balls.delete(id); }
    this.haloFx.end(); this.starFx.end();
    return { tunnelBall, skyBall };
  }

  // cube de reflets centré sur la bille la plus visible
  // une face par image (cube complet toutes les 6 images, comme avant) : les 6 faces d'un coup
  // doublaient le temps de l'image une fois sur six, d'où une saccade régulière sur les machines modestes
  updateReflections() {
    if (!this.cubeCam || this.cubeOff) return;
    // plusieurs billes : le cube n'en suit qu'une, une face toutes les deux images suffit
    const slow = this.world.balls.length > 1;
    if (this.busy) return;                    // déluge : les reflets restent ceux d'avant, personne ne les regarde
    if (slow && this.frame % 2) return;
    const face = (slow ? this.frame >> 1 : this.frame) % 6;
    if (face === 0) {
      const b = this.world.balls.find((q) => q.state === 'play') || this.world.balls[0];
      const m = b && this.balls.get(b.id);
      this.cubeOn = !!m;
      if (m) m.getWorldPosition(this.cubeCam.position);
    }
    if (!this.cubeOn) return;
    for (const bm of this.balls.values()) { bm.userData.vu = bm.visible; bm.visible = false; }
    this.points.visible = false;
    this.titles.root.visible = false;
    if (this.sanct) { this.sanct.root.visible = false; this.sanct.motes.visible = false; this.beasts.root.visible = false; }
    for (const s of Object.values(this.gods.gods)) s.root.visible = false;   // statues : trop lourdes pour 6 rendus de plus
    const r = this.renderer;
    const au = r.shadowMap.autoUpdate;
    r.shadowMap.autoUpdate = false;
    const cc = this.cubeCam, rt = this.cubeRT;
    if (cc.coordinateSystem !== r.coordinateSystem) { cc.coordinateSystem = r.coordinateSystem; cc.updateCoordinateSystem(); }
    const prevRT = r.getRenderTarget(), prevFace = r.getActiveCubeFace(), prevMip = r.getActiveMipmapLevel();
    const mau = rt.texture.mipmapsAutoUpdate;
    rt.texture.mipmapsAutoUpdate = mau && face === 5;     // mipmaps une fois le cube complet
    r.setRenderTarget(rt, face, 0);
    r.render(this.scene, cc.children[face]);
    rt.texture.mipmapsAutoUpdate = mau;
    r.setRenderTarget(prevRT, prevFace, prevMip);
    if (face === 5) rt.texture.needsPMREMUpdate = true;
    r.shadowMap.autoUpdate = au;
    for (const s of Object.values(this.gods.gods)) s.root.visible = true;
    if (this.sanct) { this.beasts.root.visible = (this.detailLevel || 0) < 3; this.sanct.root.visible = true; this.sanct.motes.visible = (this.qualityLevel || 0) < 3; }
    for (const bm of this.balls.values()) bm.visible = bm.userData.vu;       // une bille cachée (galerie, cage) le reste
    this.points.visible = true;
    this.titles.root.visible = true;
  }

  gamePose() {
    const balls = this.world.balls.filter((b) => b.state !== 'gone');
    let fy = 30;
    if (balls.length) {
      const lowest = balls.reduce((a, b) => (b.y < a.y ? b : a));
      fy = balls.length > 1 ? lowest.y * 0.7 + (balls.reduce((s, b) => s + b.y, 0) / balls.length) * 0.3 : lowest.y;
    }
    this.focusY += (Math.max(8, Math.min(95, fy)) - this.focusY) * Math.min(1, this.dt * 2.2);
    const aspect = this.camera.aspect;
    const fit = aspect < 1.25 ? Math.min(2.2, 1.25 / aspect) : 1;
    const k = (this.focusY - 8) / 87;
    let pos, look, fov = 42;
    if (this.camMode === 0) {
      // toute la table reste visible ; la caméra glisse doucement vers le haut quand la bille monte
      pos = v3(26, -28 + k * 16, 100 - k * 6);
      look = v3(26, 55 + k * 11, 0);
      if (fit > 1) { pos = v3(26, -40 - 40 * (fit - 1) + k * 10, 104 + 40 * (fit - 1)); look = v3(26, 56 + k * 8, 0); }
    } else if (this.camMode === 1) {
      pos = v3(26, -42 - 30 * (fit - 1), 120 + 40 * (fit - 1)); look = v3(26, 60, 0); fov = 40;
    } else {
      pos = v3(26, 34, 190 + 80 * (fit - 1)); look = v3(26, 54, 0); fov = 38;
    }
    return { pos, look, fov };
  }

  cinePose(dt) {
    const c = this.cine;
    const G = this.game;
    if (G.state !== 'play') {
      // mode attente : suite de plans autour de la table
      const shots = [
        null,
        [v3(8, 78, 16), v3(44, 84, 18), v3(26, 116, 14)],
        [v3(12, 48, 11), v3(36, 50, 13), v3(23.5, 72, 3)],
        [v3(27, 27, 9), v3(33, 31, 8), v3(39.6, 43, 3)],
        [v3(16, -10, 8), v3(31, -8, 13), v3(23.5, 30, 2)],
        [v3(14, 60, 17), v3(12, 82, 19), v3(-3.4, 72, 14)],
        [v3(30, 96, 22), v3(34, 104, 26), v3(41, 121, 22)],
        [v3(42, 30, 15), v3(40, 50, 17), v3(55.4, 41, 13)],
        [v3(12, 26, 15), v3(10, 46, 16), v3(-3.4, 37, 13)],
        [v3(46, 60, 22), v3(50, 96, 20), v3(30, 112, 8)],
      ];
      const D = 7.5, i = Math.floor(this.t / D) % shots.length, k = (this.t % D) / D;
      if (!shots[i]) {
        const a = this.t * 0.11;
        return { pos: v3(26 + Math.sin(a) * 95, 55 - Math.cos(a) * 95, 58 + Math.sin(this.t * 0.23) * 10), look: v3(26, 60, 4), fov: 42, w: 1, k: 1.2 };
      }
      const [p0, p1, l] = shots[i];
      return { pos: p0.clone().lerp(p1, k), look: l, fov: 40, w: 1, k: 6 };
    }
    if (!c) return null;
    c.t += dt;
    let pose = null, done = false;
    if (c.kind === 'tunnel') {
      const b = c.ball;
      if (!b || b.state !== 'tunnel') { c.ending = (c.ending || 0) + dt; done = c.ending > 0.5; }
      else {
        const td = this.world.tunnelDef;
        const p = rampAt(td, b.tun.s);
        const ahead = rampAt(td, Math.min(td.len, b.tun.s + 12));
        const bp = v3(p.x, p.y, p.h);
        const dir = v3(ahead.x, ahead.y, ahead.h).sub(bp);
        dir.y = 0; if (dir.lengthSq() < 1e-3) dir.set(0, 0, -1); dir.normalize();
        // vue de l'intérieur de la table, un peu en retrait : derrière la bille, la caméra traversait la montagne
        const toC = v3(23.5, 52, p.h).sub(bp); toC.y = 0; toC.normalize();
        c.pos = bp.clone().addScaledVector(toC, 19).addScaledVector(dir, -5); c.pos.y = Math.max(bp.y + 12, 17);
        c.look = bp.clone().addScaledVector(dir, 3);
      }
      if (c.pos) pose = { pos: c.pos, look: c.look, fov: 50 };
    } else if (c.kind === 'sky') {
      // Char d'Hélios : caméra du côté de la table (jamais derrière le fronton), qui regarde la bille et devant
      const b = c.ball;
      if (!b || b.state !== 'sky') { c.ending = (c.ending || 0) + dt; done = c.ending > (c.fixe ? 0.1 : 0.7); }
      else {
        const sd = b.sky.def;
        if (sd.id === 'hermes') {
          c.fixe = true;      // looping court : la vue rend la main dès que la bille en sort
          // looping : vue fixe de trois quarts, depuis le plateau, sur tout le looping
          c.pos = v3(38 + Math.min(1, c.t / 3) * 5, 32, 27); c.look = v3(56, 53, 12.5).lerp(this.balls.get(b.id)?.position || v3(56, 53, 12.5), 0.45); c.fov = 50;
        } else {
          const p = rampAt(sd, b.sky.s), ahead = rampAt(sd, Math.min(sd.len, b.sky.s + 10));
          const bp = v3(p.x, p.y, p.h);
          const toC = v3(26, 62, p.h).sub(bp); toC.y = 0; toC.normalize();
          c.pos = bp.clone().addScaledVector(toC, 17).add(new THREE.Vector3(0, 6, 0));
          c.look = bp.clone().lerp(v3(ahead.x, ahead.y, ahead.h), 0.5); c.fov = 52;
        }
      }
      if (c.pos) pose = { pos: c.pos, look: c.look, fov: c.fov || 52 };
    } else if (c.kind === 'rescue') {
      // contre-plongée depuis le tablier : la bille figée, le plateau et le dieu derrière
      const u = Math.min(1, c.t / 2.5);
      pose = { pos: v3(23.5 + Math.sin(c.t * 0.7) * 4, -29 + u * 3, 15 + u * 2), look: v3(23.5, 14 + u * 3, 9.5), fov: 56 };
      done = c.t > c.dur;
    } else if (c.kind === 'forge') {
      // travelling circulaire autour de la forge, Arès et son temple en fond
      const a = -2.2 + c.t * 0.9;
      pose = { pos: v3(23.5 + Math.cos(a) * 13, 36 + Math.sin(a) * 13, 9 + c.t * 1.5), look: v3(23.5, 40, 1.5), fov: 44 };
      done = c.t > c.dur;
    } else if (c.kind === 'ramp') {
      const b = c.ball;
      if (!b || b.state !== 'ramp') done = true;
      else {
        const rd = b.ramp.def;
        const p = rampAt(rd, b.ramp.s), ahead = rampAt(rd, Math.min(rd.len, b.ramp.s + 10));
        const bp = v3(p.x, p.y, p.h);
        const dir = v3(ahead.x, ahead.y, ahead.h).sub(bp); dir.y = 0;
        if (dir.lengthSq() < 1e-3) dir.set(0, 0, -1); dir.normalize();
        c.pos = bp.clone().addScaledVector(dir, -14).add(new THREE.Vector3(0, 10, 0));
        c.look = bp.clone().addScaledVector(dir, 6);
      }
      if (c.pos) pose = { pos: c.pos, look: c.look, fov: 48 };
    } else if (c.kind === 'focus') {
      const s = this.gods.gods[c.god];
      if (!s) { this.cine = null; return null; }
      const sc = s.root.scale.x;
      const head = s.root.position.clone().add(new THREE.Vector3(0, 11.5 * sc, 0));
      const toC = v3(26, 45, head.y).sub(head); toC.y = 0; toC.normalize();
      pose = { pos: head.clone().addScaledVector(toC, 17 * sc).add(new THREE.Vector3(0, 3.5 * sc, 0)), look: head.clone().add(new THREE.Vector3(0, -1.5 * sc, 0)), fov: 40 };
      done = c.t > c.dur;
    } else if (c.kind === 'scoop') {
      pose = { pos: v3(29, 27, 14), look: v3(39.6, 42, 3), fov: 44 };
      done = c.t > c.dur;
    } else if (c.kind === 'multiball') {
      const keys = [[v3(-14, 18, 26), v3(26, 52, 0)], [v3(10, 74, 30), v3(26, 116, 18)], [v3(64, 48, 32), v3(28, 70, 0)]];
      // une seule courbe, sans arrêt au point intermédiaire
      const C = c.courbes || (c.courbes = [0, 1].map((k) => new THREE.CatmullRomCurve3(keys.map((q) => q[k])))), u = Math.min(1, c.t / c.dur), e = u * u * (3 - 2 * u);
      pose = { pos: C[0].getPoint(e), look: C[1].getPoint(e), fov: 46 };
      done = c.t > c.dur;
    }
    // une bille revient en jeu : on rend la main au joueur
    if (c.kind !== 'tunnel' && c.kind !== 'sky' && c.kind !== 'focus' && !this.safeForCine()) done = true;
    const target = done ? 0 : (c.maxW || 1);
    c.w += (target - c.w) * (1 - Math.exp(-dt * (done ? 5 : c.kind === 'rescue' ? 4.5 : 3)));
    if (done && c.w < 0.02) { this.cine = null; return null; }
    return pose ? { ...pose, w: c.w, k: 5 } : null;
  }

  updateCamera(dt) {
    this.dt = dt;
    if (this.debugCam) {   // caméra imposée (captures de test)
      const d = this.debugCam;
      this.camera.position.copy(this.table.localToWorld(v3(...d.pos)));
      this.camera.lookAt(this.table.localToWorld(v3(...d.look)));
      if (this.camera.fov !== (d.fov || 40)) { this.camera.fov = d.fov || 40; this.camera.updateProjectionMatrix(); }
      return;
    }
    // écran titre : chaque plan se ferme et s'ouvre en fondu au lieu d'un déplacement brutal
    if (this.game.state !== 'play') { const D = 7.5, i = Math.floor(this.t / D), k = (this.t % D) / D; if (i !== this.planTitre) { if (this.planTitre !== undefined) this.coupe(); this.planTitre = i; } this.noirPlan = Math.max(0, (k - 0.95) / 0.05); }
    else { this.planTitre = undefined; this.noirPlan = 0; }
    const g = this.gamePose();
    // une cinématique défaillante ne doit jamais figer le jeu : on l'abandonne
    let c = null;
    try { c = this.cinePose(dt); } catch (e) { console.error('cinématique', e); this.cine = null; }
    let pos = g.pos, look = g.look, fov = g.fov, k = 3;
    if (c) {
      const w = c.w * c.w * (3 - 2 * c.w);
      pos = g.pos.clone().lerp(c.pos, w); look = g.look.clone().lerp(c.look, w); fov = g.fov + (c.fov - g.fov) * w; k = c.k;
    }
    this.table.localToWorld(pos); this.table.localToWorld(look);
    if (!this.camPos) { this.camPos = pos.clone(); this.camLook = look.clone(); this.camera.fov = fov; this.camera.updateProjectionMatrix(); }
    { const e = this._ec || (this._ec = new THREE.Vector3()); e.copy(g.pos); if (c) this.table.localToWorld(e); this.ecart = e.distanceTo(this.camPos); }
    // suivi indépendant du nombre d'images par seconde : même mouvement à 30, 60 ou 144 i/s
    const s = 1 - Math.exp(-dt * k); this.camPos.lerp(pos, s); this.camLook.lerp(look, s);
    this.shakeV = Math.max(0, this.shakeV - dt * 2.5);
    // secousse : oscillation souple (le tirage au hasard à chaque image faisait grésiller le cadre)
    const q = (this.tr = (this.tr || 0) + dt), a = this.shakeV * 0.36, sh = VQ.set(Math.sin(q * 61) + Math.sin(q * 37 + 1), Math.sin(q * 53 + 2) + Math.sin(q * 29), Math.sin(q * 47 + 4) + Math.sin(q * 71)).multiplyScalar(a * 0.6).addScaledVector(this.shake, this.shakeV);
    this.camera.position.copy(this.camPos).add(sh);
    this.camera.lookAt(this.camLook);
    if (Math.abs(this.camera.fov - fov) > 0.01) { this.camera.fov += (fov - this.camera.fov) * (1 - Math.exp(-dt * 3)); this.camera.updateProjectionMatrix(); }
  }
}

function shrinkTri(pts, d) {
  const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
  return pts.map(([x, y]) => { const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy); return [x - (dx / l) * d * 2, y - (dy / l) * d * 2]; });
}
