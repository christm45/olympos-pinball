// Décor des nouveaux mécanismes : gouffres souterrains (entrée à iris de bronze, galerie lumineuse
// sous le plateau, portail de sortie), kickbacks des couloirs de sortie, cage de Cronos (billes retenues).
import * as THREE from 'three';
import { GOD } from './table.js';
import { vortexMaterial } from './toys.js';

const C = (c) => new THREE.Color(c);

// grille d'iris : lames rayonnantes en bronze, transparente entre les lames
function grateCanvas() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  g.translate(128, 128);
  for (let i = 0; i < 10; i++) {
    g.save(); g.rotate((i / 10) * Math.PI * 2);
    const gr = g.createLinearGradient(0, -120, 0, 0);
    gr.addColorStop(0, '#5a3a14'); gr.addColorStop(0.5, '#c9953f'); gr.addColorStop(1, '#7a5220');
    g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(40, -60, 30, -124); g.lineTo(-30, -124); g.quadraticCurveTo(-26, -60, -4, 0); g.closePath();
    g.fillStyle = gr; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2a1806'; g.stroke();
    g.restore();
  }
  g.beginPath(); g.arc(0, 0, 18, 0, Math.PI * 2); g.fillStyle = '#e0b860'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#2a1806'; g.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// puits noir : dégradé vers le néant
function pitCanvas(color) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, '#000000'); gr.addColorStop(0.6, '#050208'); gr.addColorStop(0.92, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// galerie souterraine : ruban sur le plateau, veine lumineuse + impulsion qui suit la bille
function veinMaterial(color) {
  return new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, color: { value: C(color) }, open: { value: 0 }, pos: { value: -1 }, len: { value: 100 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float time; uniform vec3 color; uniform float open; uniform float pos; uniform float len; varying vec2 vUv;
      void main(){
        float across = 1.0 - abs(vUv.y * 2.0 - 1.0);
        float dash = smoothstep(0.35, 0.65, sin(vUv.x * len * 0.9 - time * 6.0) * 0.5 + 0.5);
        float base = open * (0.12 + 0.25 * dash) * across;
        float d = (vUv.x - pos) * len;
        float trail = d < 0.0 ? max(0.0, 1.0 + d / 18.0) * 0.6 : 0.0;
        float pulse = pos >= 0.0 ? exp(-d * d / 9.0) * 2.2 + trail : 0.0;
        gl_FragColor = vec4(color * (base + pulse * across), 1.0);
      }`,
  });
}

function ribbon(pts2, v3, width, h) {
  const curve = new THREE.CatmullRomCurve3(pts2.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'catmullrom', 0.4);
  const n = 140, pos = [], uv = [], idx = [];
  const P = curve.getSpacedPoints(n);
  for (let i = 0; i <= n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)];
    let tx = b.x - a.x, ty = b.y - a.y; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    for (const s of [-1, 1]) {
      const q = v3(P[i].x - ty * width * 0.5 * s, P[i].y + tx * width * 0.5 * s, h);
      pos.push(q.x, q.y, q.z); uv.push(i / n, s < 0 ? 0 : 1);
    }
    if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return { g, len: curve.getLength() };
}

function arrowCanvas() {
  const cv = document.createElement('canvas');
  cv.width = 64; cv.height = 128;
  const g = cv.getContext('2d');
  g.beginPath(); g.moveTo(32, 4); g.lineTo(60, 48); g.lineTo(42, 48); g.lineTo(42, 124); g.lineTo(22, 124); g.lineTo(22, 48); g.lineTo(4, 48); g.closePath();
  g.fillStyle = '#ffffff'; g.fill();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}


// halo qui remplace une lumière ponctuelle (aucun coût d'éclairage sur la table)
function fakeLight(view, color, size) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: view.glowTex, color: new THREE.Color(color), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  s.scale.setScalar(size);
  Object.defineProperty(s, 'intensity', { get() { return this._i || 0; }, set(v) { this._i = v; this.material.opacity = Math.min(0.85, v / 40); } });
  return s;
}

export function buildGouffres(view, v3, M) {
  const W = view.world, T = view.T;
  const root = new THREE.Group();
  view.table.add(root);
  const grateTex = grateCanvas();
  const out = { portals: [], kicks: [], cage: null };

  // ── portail de l'Olympe : disque de lumière dressé au cœur du temple d'Arès ──
  if (W.templePortal) {
    const g = new THREE.Group();
    g.position.copy(v3(23.5, 61.2, 2.4));
    root.add(g);
    const vor = new THREE.Mesh(new THREE.CircleGeometry(2.3, 48), vortexMaterial('#ffd23f', 0));
    // le vortex est dessiné sur un carré : on lui donne un carré dressé face au joueur
    vor.geometry = new THREE.PlaneGeometry(4.8, 4.8);
    g.add(vor);
    const vor2 = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 4.0), vortexMaterial('#ffffff', 0));
    vor2.position.z = 0.05; g.add(vor2);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.16, 10, 56), new THREE.MeshStandardMaterial({ color: '#d9a640', metalness: 1, roughness: 0.25, emissive: '#ffb020', emissiveIntensity: 0 }));
    g.add(ring);
    // runes qui tournent autour de l'anneau
    const runes = [];
    for (let i = 0; i < 8; i++) {
      const r = new THREE.Sprite(new THREE.SpriteMaterial({ map: view.glowTex, color: new THREE.Color('#fff0b0'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
      r.scale.setScalar(0.9); g.add(r); runes.push(r);
    }
    const light = fakeLight(view, '#ffd27a', 10);
    light.position.set(0, 0, 2); g.add(light);
    out.temple = { g, vor, vor2, ring, runes, light, k: 0, hit: 0 };
  }

  for (const p of W.portals) {
    const col = GOD[p.god].color;
    const g = new THREE.Group();
    g.position.copy(v3(p.x, p.y, 0));
    root.add(g);
    const pit = new THREE.Mesh(new THREE.CircleGeometry(1.75, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pitCanvas(col), transparent: true, depthWrite: false }));
    pit.position.y = 0.04; g.add(pit);
    const vor = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2), vortexMaterial(col, 0));
    vor.position.y = 0.07; g.add(vor);
    // margelle de pierre + anneau d'or ciselé
    const lip = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.32, 10, 48).rotateX(Math.PI / 2), M.marble);
    lip.position.y = 0.12; lip.scale.y = 0.5; g.add(lip);
    const gold = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.09, 6, 48).rotateX(Math.PI / 2), M.gold);
    gold.position.y = 0.1; g.add(gold);
    // petites dents de pierre autour (gueule du gouffre)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 5), M.marble);
      tooth.position.set(Math.cos(a) * 2.25, 0.25, Math.sin(a) * 2.25);
      g.add(tooth);
    }
    // iris de bronze : se referme quand le gouffre est fermé
    const lid = new THREE.Mesh(new THREE.CircleGeometry(1.72, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: grateTex, transparent: true, alphaTest: 0.4, metalness: 0.85, roughness: 0.35 }));
    lid.position.y = 0.16; g.add(lid);
    const glow = fakeLight(view, col, 7);
    glow.position.y = 1.2; g.add(glow);
    // portail de sortie : anneau dressé + vortex
    const e = p.exit;
    const eg = new THREE.Group();
    eg.position.copy(v3(e.x, e.y, 0));
    root.add(eg);
    const eVor = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2).rotateX(-Math.PI / 2), vortexMaterial(col, 0));
    eVor.position.y = 0.06; eg.add(eVor);
    const eRing = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.1, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(1.4), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    eRing.position.y = 0.1; eg.add(eRing);
    // galerie souterraine
    const rb = ribbon(p.path, v3, 0.7, 0.05);
    const vMat = veinMaterial(col);
    vMat.uniforms.len.value = rb.len;
    const vein = new THREE.Mesh(rb.g, vMat);
    vein.renderOrder = 2;
    root.add(vein);
    out.portals.push({ p, g, vor, lid, glow, eg, eVor, eRing, vMat, open: 0, hit: 0, eHit: 0 });
  }

  const arrowTex = arrowCanvas();
  for (const k of W.kickbacks) {
    const g = new THREE.Group();
    g.position.copy(v3(k.x, k.y - 1.6, 0));
    root.add(g);
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.35, 20), M.gold);
    housing.position.y = 0.18; g.add(housing);
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.5, 20), M.bronze || M.gold);
    piston.position.y = 0.4; g.add(piston);
    const arrow = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: arrowTex, color: C('#ffd23f'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.2 }));
    arrow.position.copy(v3(k.x, k.y + 4.2, 0.06));
    if (k.hop) arrow.rotation.y = -0.5;
    root.add(arrow);
    out.kicks.push({ k, piston, arrow, fire: 0 });
  }

  // cage de Cronos : colonnettes d'or sur le rail gauche, les billes retenues y flottent
  {
    const g = new THREE.Group();
    g.position.copy(v3(-3.2, 52, 2.2));
    root.add(g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 0.5, 24), M.marble);
    g.add(base);
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.4, 24), M.gold);
    top.position.y = 5.0; g.add(top);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.2, 6), M.gold);
      bar.position.set(Math.cos(a) * 1.55, 2.35, Math.sin(a) * 1.55);
      g.add(bar);
    }
    const ringT = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.1, 6, 32).rotateX(Math.PI / 2), M.gold);
    ringT.position.y = 4.4; g.add(ringT);
    const balls = [];
    for (let i = 0; i < 3; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 16), M.ball || new THREE.MeshStandardMaterial({ color: '#dddddd', metalness: 1, roughness: 0.1 }));
      b.visible = false; g.add(b); balls.push(b);
    }
    const aura = fakeLight(view, '#b45cff', 8);
    aura.position.y = 2.4; g.add(aura);
    out.cage = { g, balls, aura };
  }

  out.update = (dt, t, G) => {
    if (out.temple) {
      const o = out.temple, open = W.templePortal.open;
      o.k += ((open ? 1 : 0) - o.k) * Math.min(1, dt * 4);
      o.hit = Math.max(0, o.hit - dt * 0.8);
      const k = o.k + o.hit;
      o.vor.material.uniforms.time.value = t * 2.2;
      o.vor.material.uniforms.strength.value = k * (1.1 + 0.2 * Math.sin(t * 6));
      o.vor2.material.uniforms.time.value = -t * 3;
      o.vor2.material.uniforms.strength.value = k * 0.45;
      o.ring.material.emissiveIntensity = k * 1.6;
      o.ring.rotation.z = t * 0.5;
      o.g.scale.setScalar(0.4 + 0.6 * Math.min(1, o.k + o.hit) + o.hit * 0.4);
      o.g.visible = k > 0.01;
      o.runes.forEach((r, i) => { const a = t * 1.5 + (i / o.runes.length) * Math.PI * 2; r.position.set(Math.cos(a) * 2.9, Math.sin(a) * 2.9, 0.1); r.material.opacity = k * (0.6 + 0.4 * Math.sin(t * 8 + i)); });
      o.light.intensity = k * 40;
    }
    for (const o of out.portals) {
      const target = o.p.open ? 1 : 0;
      o.open += (target - o.open) * Math.min(1, dt * 5);
      o.lid.scale.setScalar(Math.max(0.001, 1 - o.open));
      o.lid.rotation.y = o.open * 2.5;
      o.vor.material.uniforms.time.value = t * (1 + o.open * 1.5);
      o.vor.material.uniforms.strength.value = 0.15 + o.open * 0.9 + o.hit * 1.5;
      o.eVor.material.uniforms.time.value = -t * 1.3;
      o.eVor.material.uniforms.strength.value = o.open * 0.35 + o.eHit * 2.2;
      o.eRing.material.opacity = 0.12 + o.open * 0.3 + o.eHit * 0.6;
      o.eRing.scale.setScalar(1 + o.eHit * 0.6);
      o.glow.intensity = o.open * (6 + Math.sin(t * 5) * 2) + o.hit * 30;
      o.hit = Math.max(0, o.hit - dt * 1.5);
      o.eHit = Math.max(0, o.eHit - dt * 1.8);
      // impulsion : position de la bille dans la galerie
      const b = W.balls.find((q) => q.state === 'under' && q.under && q.under.p.id === o.p.id);
      o.vMat.uniforms.time.value = t;
      o.vMat.uniforms.open.value = o.open;
      o.vMat.uniforms.pos.value = b ? Math.min(1, b.under.t / b.under.dur) : -1;
    }
    for (const o of out.kicks) {
      o.fire = Math.max(0, o.fire - dt * 4);
      o.piston.position.y = 0.4 + Math.sin(Math.min(1, o.fire) * Math.PI) * 0.9;
      o.arrow.material.opacity = o.k.lit ? 0.45 + 0.45 * Math.sin(t * 7) : 0.08;
    }
    const n = (G && G.locked) || 0, c = out.cage;
    c.balls.forEach((b, i) => {
      b.visible = i < n;
      b.position.set(Math.cos(t * 1.4 + i * 2.1) * 0.6, 1.6 + i * 1.1 + Math.sin(t * 2 + i) * 0.15, Math.sin(t * 1.4 + i * 2.1) * 0.6);
    });
    c.aura.intensity = n ? 8 + Math.sin(t * 4) * 3 : (G && G.lockLit ? 3 + Math.sin(t * 8) * 3 : 0);
  };
  out.portalIn = (id) => { const o = out.portals.find((q) => q.p.id === id); if (o) o.hit = 1; };
  out.portalOut = (id) => { const o = out.portals.find((q) => q.p.id === id); if (o) o.eHit = 1; };
  out.kick = (id) => { const o = out.kicks.find((q) => q.k.id === id); if (o) o.fire = 1; };
  return out;
}
