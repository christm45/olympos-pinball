// Vue 3D des tables à thème : même moteur que l'Olympe (lampes, rampes, flippers, caméra, effets regroupés),
// décor et personnages propres à chaque table, pensés pour coûter peu d'appels de dessin.
import { sauveteur } from './mondes/mecaniques.js';
import * as THREE from 'three';
import { View, v3, tex, extrudeUp, fitTexture } from '../render.js';
import { W, R, GOD, GODS } from '../table.js';
import { iconCanvas } from '../art.js';
import { Titles } from '../titles.js';
import { CartoonFX } from '../cartoon.js';
import * as P from './peintures.js';
import { Course } from './course.js';
import { Manege } from './manege.js';
import { Projecteur, filmsMesa, filmsGrenier } from './films.js';
import { G, Modele, PERSOS, mesa3d, cactus3d, locomotive, wagon, cheval, pileLivres, horloge } from './modeles.js';

import { grainer } from '../realisme.js';
const TAU = Math.PI * 2, std = (o) => new THREE.MeshStandardMaterial(o), lisse = (a, b, k) => a + (b - a) * Math.min(1, k);
const ACTEURS = { mesa: [['zaz', -9.3, 74, 0.62], ['brick', -9.3, 41, 0.5], ['lezarde', W + 9.3, 60, -0.55]], grenier: [['filou', -3.4, 74, 0.62], ['tic', W + 3.4, 60, -0.55], ['pompon', -3.4, 26, 0.5]] };
const LUMIERES = { mesa: [['zeus', '#ffc060', 24, 80, 9, 16], ['gauche', '#ff7a4a', 7, 44, 8, 9], ['droite', '#3fd6c8', 41, 62, 9, 8], ['low', '#ffb36b', 23.5, 18, 14, 3]], grenier: [['zeus', '#9ab0ff', 24, 82, 11, 14], ['gauche', '#ffb45c', 6, 48, 8, 10], ['droite', '#ffc27a', 41, 48, 8, 10], ['low', '#ffc890', 23.5, 18, 14, 3.4]] };

export class VueTheme extends View {
  buildAll() {
    const c = this.th.vue; this.scene.background.set(c.ciel); this.scene.fog.color.set(c.ciel); this.mesa = this.th.id === 'mesa'; this.anim = [];
    this.vc = grainer(std({ vertexColors: true, roughness: 0.62, metalness: 0.05 }));
    this.gods = { gods: {}, act() {}, flare() {}, update() {} };
    for (const n of ['Materials', 'Lights', 'Playfield', 'Cabinet', 'Walls', 'Bumpers', 'Slings', 'Flippers', 'Targets', 'Ramps', 'Scoop', 'SpinnerAndGates', 'Inserts', 'GI', 'Plunger', 'Particles', 'Fx']) this['build' + n]();
    if (this.T.disc) this.buildDisc();
    this.titles = new Titles(this.camera, this.glowTex); this.titles.discret = true; this.cartoon = new CartoonFX(this, v3);
    this.acteurs(); if (this.mesa) this.decorMesa(); else { this.decorGrenier(); this.manege = new Manege(this); this.anim.push((dt, t, G) => this.manege.maj(dt, t, G)); }
    this.projo = new Projecteur(this, this.mesa ? filmsMesa(this.course) : filmsGrenier(this));
  }
  listeActeurs() { return ACTEURS[this.th.id]; }
  listeLumieres() { return LUMIERES[this.th.id]; }
  // ── matières, lumières, habillages ──
  buildMaterials() {
    super.buildMaterials(); const M = this.M, m = this.mesa;
    const set = (k, o) => { M[k].dispose(); M[k] = std(o); };
    set('marble', { color: m ? '#f1e6d2' : '#d79a5c', roughness: 0.42, metalness: 0.02 }); set('obsidian', { color: m ? '#2a2630' : '#5a3a6a', roughness: 0.4, metalness: 0.2 });
    set('wood', { color: m ? '#8e2f2a' : '#4a2c22', roughness: m ? 0.32 : 0.6, metalness: m ? 0.35 : 0 }); set('bronze', { color: m ? '#40343c' : '#5e3826', roughness: 0.55, metalness: 0.15 });
    if (m) { M.gold.color.set('#e08a2c'); M.gold.metalness = 0.6; M.darkGold.color.set('#7a3420'); } else { M.gold.color.set('#d8a24a'); M.darkGold.color.set('#6a4428'); }
    M.redRubber.color.set(m ? '#e0452c' : '#4a8fc8');
    M.cap = std(m ? { color: '#17474f', roughness: 0.38, metalness: 0.35 } : { color: '#6b4630', roughness: 0.6 }); // dessus du meuble : sobre, pour laisser vivre les personnages
    grainer(M.wood, m ? 0 : 1, 0.9, 12); grainer(M.cap, m ? 0 : 1, 0.9, 12); grainer(M.marble, m ? 0 : 1, 0.7, 9);
    if (m) { M.ball.color.set('#eef2ff'); M.ball.emissive.set('#ff8a30'); M.ball.emissiveIntensity = 0.12; }
  }
  buildLights() {
    const T = this.table, c = this.th.vue; this.hemi = new THREE.HemisphereLight(c.hemi[0], c.hemi[1], c.hemi[2]); this.scene.add(this.hemi);
    const key = (this.key = new THREE.DirectionalLight(c.key[0], c.key[1])); key.position.copy(v3(...c.key[2])); key.target.position.copy(v3(26, 55)); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -50, right: 50, top: 85, bottom: -85, near: 20, far: 260 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.04;
    const rim = new THREE.DirectionalLight(c.rim, 0.9); rim.position.copy(v3(26, 160, 40)); rim.target.position.copy(v3(26, 40)); T.add(key, key.target, rim, rim.target);
    this.lights = {}; for (const [n, k, x, y, h, base] of this.listeLumieres()) { const l = new THREE.PointLight(k, base, 0, 1.6); l.position.copy(v3(x, y, h)); l.userData = { base, boost: 0, color: new THREE.Color(k) }; T.add(l); this.lights[n] = l; }
  }
  solCanvas(S) { return this.mesa ? P.solMesa(this.T, S) : P.solGrenier(this.T, S); }
  fronton() { return this.mesa ? P.frontonMesa() : P.frontonGrenier(); }
  apronCanvas() { return P.tablier(this.th); }
  slingArt(s) { const q = GODS[s.side > 0 ? 0 : 3]; return P.plastique(this.th, { id: s.side > 0 ? 'bumpers' : 'orbits', x: s.side > 0 ? 0.32 : 0.68 }, q.color); }
  rampTex(id) { const g = GOD[id], t = (c) => { const k = tex(c); k.wrapS = k.wrapT = THREE.RepeatWrapping; return k; }; return { floor: t(P.solRampe(this.th, id, g.color)), wall: t(P.paroiRampe(this.th, g.color)), sign: tex(P.panneau(this.th, id, g.name, g.color)) }; }
  wallStyle(w) {
    const M = this.M; if (w.kind === 'rail') return { mat: M.chrome, th: 0.4 }; if (w.kind === 'guide') return { mat: this.mesa ? M.redRubber : M.marble, th: 0.5 };
    if (w.kind === 'chest') return { mat: M.bronze, th: 0.7 }; if (w.kind === 'roof') return { mat: M.obsidian, th: 0.45 }; return null;
  }
  // poteaux du meuble : balises de course ou crayons de couleur géants
  column(x, y, h0, r, hgt) {
    if (this.mesa && h0 > 0) return;      // les rebords portent le circuit de la ville
    const m = new Modele(), n = 6; if (this.mesa) { for (let i = 0; i < n; i++) m.a(G.c(r * 0.6, r * 0.6, hgt / n, 14), i % 2 ? '#f6ecd8' : '#d8372c', [0, (i + 0.5) * hgt / n, 0]); m.a(G.c(r * 1.4, r * 1.6, 0.4), '#2a2630', [0, 0.2, 0]).a(G.b(2.2, 1.3, 0.08), '#ffb02e', [1.1, hgt - 0.4, 0]); } else { const k = ['#e0566f', '#4aa3b8', '#7fae52', '#e8a83c', '#7f62b4'][Math.abs(Math.round(x + y)) % 5]; m.a(G.c(r * 0.9, r * 0.9, hgt, 6), k, [0, hgt / 2, 0]).a(G.n(r * 0.9, 1.6, 6), '#f2d2a0', [0, hgt + 0.8, 0]).a(G.n(r * 0.36, 0.65, 6), k, [0, hgt + 1.3, 0]); }
    const o = m.mesh(this.vc); o.position.copy(v3(x, y, h0)); this.table.add(o);
  }
  buildBumpers() {
    this.bumperObjs = {}; const M = this.M, pneu = std({ color: '#211f26', roughness: 0.85 }), top = tex(iconCanvas('logo', 256, '#fff3cf', '#c83a28'));
    this.T.bumpers.forEach((b, i) => {
      const g = new THREE.Group(), capG = new THREE.Group(), col = this.mesa ? '#ff9a2e' : ['#ff6f91', '#54c8ff', '#7be08a', '#c79bff'][i % 4], bodyMat = std({ color: '#3a1c10', emissive: col, emissiveIntensity: 0.6, roughness: 0.3 }); let capMat, spin = null;
      if (this.mesa) {
        for (const h of [0.55, 1.6]) { const t = new THREE.Mesh(new THREE.TorusGeometry(b.r - 0.62, 0.62, 12, 32), pneu); t.rotation.x = Math.PI / 2; t.position.y = h; g.add(t); }
        capMat = std({ map: top, roughness: 0.35, emissive: '#ffffff', emissiveIntensity: 0.25, emissiveMap: top }); const cap = new THREE.Mesh(new THREE.CylinderGeometry(b.r - 0.35, b.r - 0.1, 0.5, 32), [M.gold, capMat, M.gold]); capG.add(cap);
      } else {
        const pr = [[0.05, -1.7], [0.5, -1.4], [b.r - 0.1, -0.35], [b.r, 0], [b.r - 0.25, 0.4], [0.5, 0.75], [0.2, 0.8]].map(([x, y]) => new THREE.Vector2(x, y)), t = tex(P.toupie(i)); capMat = std({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.25, roughness: 0.28 });
        const cap = new THREE.Mesh(new THREE.LatheGeometry(pr, 36), capMat), tige = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.4, 10), M.marble), boule = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), M.redRubber); tige.position.y = 1.4; boule.position.y = 2.1; capG.add(cap, tige, boule); spin = capG;
      }
      const body = new THREE.Mesh(new THREE.CylinderGeometry(b.r - 0.55, b.r - 0.2, this.mesa ? 2 : 0.5, 28), bodyMat); body.position.y = this.mesa ? 1.15 : 0.25; capG.position.y = 2.45; g.add(body, capG); g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.position.copy(v3(b.x, b.y)); this.table.add(g);
      this.bumperObjs[b.id] = { g, body, bodyMat, capG, capMat, spin, hit: 0, b, col, pool: this.pool(b.x, b.y, 11, col) };
    });
  }
  buildTargets() {
    const M = this.M; this.dropObjs = {}; this.standObjs = {};
    this.T.drops.forEach((d, i) => {
      const dx = d.b[0] - d.a[0], dy = d.b[1] - d.a[1], len = Math.hypot(dx, dy) - 0.12, e = this.mesa ? 0.4 : 1.45, t = tex(P.faceCible(this.th, i)), face = std({ map: t, emissive: this.mesa ? '#ffffff' : '#66625c', emissiveMap: t, emissiveIntensity: 0.4, roughness: 0.4 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, 2.5, e), face); let nx = -dy / len, ny = dx / len; const mx = (d.a[0] + d.b[0]) / 2, my = (d.a[1] + d.b[1]) / 2; if ((23.5 - mx) * nx + (this.mesa ? -1 : 0) * ny < 0) { nx = -nx; ny = -ny; } // normale vers le jeu
      m.position.copy(v3(mx - nx * e * 0.5, my - ny * e * 0.5, 1.2)); m.rotation.y = Math.atan2(nx, -ny); m.castShadow = true; this.table.add(m); this.dropObjs[d.id] = { m, h: 1.2, face, hit: 0, x: mx, y: my };
    });
    this.T.standups.forEach((s, i) => {
      const x = (s.a[0] + s.b[0]) / 2, y = (s.a[1] + s.b[1]) / 2, vert = Math.abs(s.b[1] - s.a[1]) > 1, col = GOD.stands.color, mat = std({ color: '#ffffff', emissive: col, emissiveIntensity: 0.2, roughness: 0.4 }); mat.color.set(col).multiplyScalar(0.5);
      const m = this.mesa ? new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.1, 1.3), mat) : new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.9, 24).rotateX(Math.PI / 2), mat); m.position.copy(v3(x, y, 1.15)); if (vert) { m.rotation.y = x > 23.5 ? -Math.PI / 2 : Math.PI / 2; m.position.x += x > 23.5 ? 0.6 : -0.6; } else m.position.z -= 0.35; m.castShadow = true; this.table.add(m);
      if (!this.mesa) for (const k of [-1, 1]) { const c = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.1, 6, 24), M.gold); c.position.z = k * 0.4; m.add(c); }
      this.standObjs[s.id] = { m, mat, hit: 0, i, pool: this.pool(x + (vert ? (x > 23.5 ? -1.8 : 1.8) : 0), y - (vert ? 0 : 1.8), 5, col) };
    });
  }
  // toit du barrage : baraque de chantier derrière les cibles
  buildRamps() {
    super.buildRamps(); if (!this.mesa) return;
    const pts = [[9.3, 52.1], [20.3, 55.05], [20.7, 59.1], [8.7, 54.3]], t = fitTexture(tex(P.toitChantier()), pts), o = new THREE.Mesh(extrudeUp(pts, 0.2, 0), std({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.12, roughness: 0.5 })); o.position.y = 2.3; o.castShadow = o.receiveShadow = true; this.table.add(o);
  }
  baseScoop() { super.buildScoop(); this.scoopObj.pool.material.color.set(this.th.accent); this.scoopObj.pool.userData.base.set(this.th.accent); }
  buildScoop() {
    this.baseScoop(); const s = this.T.scoop, m = new Modele();
    const enseigne = (x, y, h, w, rot = 0) => { const t = tex(P.panneau(this.th, 'scoop', this.th.textes.scoop, this.th.accent)); this.enseigne = std({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.6, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide }); const o = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), this.enseigne); o.position.copy(v3(x, y, h)); o.rotation.set(-0.3, rot, 0); this.table.add(o); };
    if (this.mesa) { const toit = new Modele(); for (let i = 0; i < 9; i++) toit.a(G.t(2.9, 0.2, Math.PI), i % 2 ? '#b8c2cc' : '#7f8a96', [0, 2.3, -1.9 + i * 0.4]); const o = toit.mesh(this.vc); o.position.copy(v3(s.x - 0.3, s.y + 0.7)); o.rotation.y = 0.65; this.table.add(o); enseigne(6.2, 44.2, 7.2, 6.4, 0.25); } else {
      // malle : couvercle bombé à charnière, ferrures, jouets qui dépassent
      this.lid = new THREE.Group(); m.a(G.c(3.5, 3.5, 6.4, 24), '#8a5230', [0, 0, 3.3], [0, 0, Math.PI / 2], [0.5, 1, 1]); for (const x of [-2.4, 0, 2.4]) m.a(G.c(3.6, 3.6, 0.5, 24), '#e8b04a', [x, 0, 3.3], [0, 0, Math.PI / 2], [0.5, 1, 1]); this.lid.add(m.mesh(this.vc)); this.lid.position.copy(v3(23.5, 64.2, 3)); this.table.add(this.lid); enseigne(23.5, 65.6, 7.4, 7);
      const f = new Modele(); for (const x of [-3, 3]) for (const y of [0.4, 2]) f.a(G.b(0.25, 0.3, 6.6), '#e8b04a', [x * 1.13, y, 0]); const o = f.mesh(this.vc); o.position.copy(v3(23.5, 60.8)); this.table.add(o);
    }
  }
  buildDisc() {
    const d = this.T.disc, mat = std({ map: tex(P.manege()), roughness: 0.4, emissive: '#ffd27a', emissiveIntensity: 0.1 }), disc = new THREE.Mesh(new THREE.CircleGeometry(d.r, 48), mat); disc.rotation.x = -Math.PI / 2; disc.position.copy(v3(d.x, d.y, 0.045)); disc.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(d.r + 0.08, 0.1, 8, 48), this.M.gold); rim.rotation.x = Math.PI / 2; rim.position.copy(v3(d.x, d.y, 0.05)); this.table.add(disc, rim); this.discObj = { disc, mat, hit: 0, pool: this.pool(d.x, d.y, 9, '#ffd27a') };
  }
  buildInserts() {
    this.inserts = []; const m = this.mesa, cy = m ? 36 : 39, circ = (r) => new THREE.CircleGeometry(r, 28);
    const add = (id, x, y, geo, color, cv, rot = 0, ps = 4) => { const mat = new THREE.MeshBasicMaterial({ color, map: cv ? tex(cv) : null }), o = new THREE.Mesh(geo, mat); o.rotation.set(-Math.PI / 2, 0, rot); o.position.copy(v3(x, y, 0.035)); this.table.add(o); this.inserts.push({ id, mat, base: new THREE.Color(color), level: 0, idx: this.inserts.length, x, y, pool: this.pool(x, y, ps, color, 0.05) }); };
    GODS.forEach((g, i) => { const a = Math.PI / 2 + (i / 6) * TAU + Math.PI / 6, r = m ? 6.6 : 8.6; add('god_' + g.id, 23.5 + Math.cos(a) * r, cy + Math.sin(a) * r, circ(m ? 1.55 : 1.4), g.color, P.insert('icone', g.id), 0, 6); });
    if (m) add('mb', 23.5, 36, circ(3.1), '#ffb02e', P.insert('icone', 'logo'), 0, 11); else add('mb', 23.5, 51.2, circ(1.5), '#ffd27a', P.insert('icone', 'logo'), 0, 7);
    const sh = new THREE.Shape(); [[0, 1.9], [1.25, 0.1], [0.5, 0.35], [0.5, -1.4], [-0.5, -1.4], [-0.5, 0.35], [-1.25, 0.1]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); const fg = new THREE.ShapeGeometry(sh);
    const F = m ? [['rampA', 23.5, 45.8, 90], ['rampB', 34.5, 48.6, 90], ['orbitL', 10.2, 46.6, 128], ['orbitR', 39, 48.4, 58], ['scoop', 12, 37.4, 142]] : [['rampA', 12.5, 48.6, 90], ['rampB', 34.5, 48.6, 90], ['orbitL', 7.8, 46.6, 124], ['orbitR', 39.2, 46.6, 56], ['scoop', 23.5, 54.6, 90]];
    for (const [id, x, y, deg] of F) add('arrow_' + id, x, y, fg, (GOD[id] || GOD.orbits).color, null, ((deg - 90) * Math.PI) / 180, 7);
    this.T.lanes.forEach((x, i) => add('lane' + i, x, 87.2, circ(0.95), this.th.accent, P.insert('icone', 'logo')));
    for (let k = 2; k <= 6; k++) add('mult' + k, 19.5 + (k - 2) * 2, m ? 22.5 : 26.9, circ(0.78), '#ff9a1f', P.insert('texte', '×' + k), 0, 3.5);
    if (m) for (let k = 1; k <= 8; k++) { const a = Math.PI / 2 - ((k - 0.5) / 8) * TAU; add('etape' + k, 23.5 + Math.cos(a) * 4.15, 36 + Math.sin(a) * 4.15, circ(0.68), '#ffe08a', P.insert('texte', String(9 - k)), 0, 3.5); } else for (let k = 1; k <= 12; k++) { const a = Math.PI / 2 - (k / 12) * TAU; add('etape' + k, 23.5 + Math.cos(a) * 5.4, 39 + Math.sin(a) * 5.4, circ(0.62), '#ffd27a', P.insert('texte', String(k)), 0, 3); }
    add('save', 23.5, 6.4, circ(1.25), '#7fe0ff', P.insert('icone', m ? 'scoop' : 'orbits'), 0, 6); add('extra', 38.5, 31, circ(0.75), '#5dffa8', P.insert('texte', '+1'), 0, 3.5);
  }
  mobileLights() { for (const n of ['gauche', 'droite']) this.lights[n].visible = false; this.hemi.intensity *= 1.25; }

  // ── personnages : corps et tête, posés sur les bords du meuble ──
  acteurs() {
    for (const [id, x, y, ry] of this.listeActeurs()) {
      const d = PERSOS[id](), root = new THREE.Group(), corps = d.c.mesh(this.vc), head = new THREE.Group(); head.add(d.t.mesh(this.vc)); head.position.y = d.y; root.add(corps, head); root.position.copy(v3(x, y, 5.1)); root.rotation.y = ry; root.scale.setScalar(0.98); this.table.add(root);
      this.gods.gods[id] = { root, fig: root, head, sculpted: true, ry, ph: y, joie: 0 }; this.pool(x, y, 9, this.th.accent, 5.15).material.opacity = 0.22;
    }
  }
  reagir(id, k = 1) { for (const [n, a] of Object.entries(this.gods.gods)) if (!id || n === id) { this.cartoon.bounce(n, k); a.joie = Math.max(a.joie, k); } }
  majActeurs(dt, t) {
    const b = this.world.balls.find((q) => q.state === 'play') || this.world.balls[0], bm = b && this.balls.get(b.id), v = this._v || (this._v = new THREE.Vector3());
    for (const a of Object.values(this.gods.gods)) {
      a.joie = Math.max(0, a.joie - dt * 0.7); let cible = Math.sin(t * 0.6 + a.ph) * 0.3, pen = Math.sin(t * 0.9 + a.ph) * 0.05; if (bm) { v.copy(bm.position).sub(a.root.position); cible = Math.max(-0.9, Math.min(0.9, Math.atan2(v.x, v.z) - a.ry)); if (Math.abs(Math.atan2(v.x, v.z)) > 2.2) cible *= 0.5; pen = 0.18; }
      a.head.rotation.y = lisse(a.head.rotation.y, cible, dt * 5); a.head.rotation.x = lisse(a.head.rotation.x, pen, dt * 4); a.head.rotation.z = Math.sin(t * 1.7 + a.ph) * 0.05 + Math.sin(t * 16) * 0.13 * a.joie; a.root.rotation.z = Math.sin(t * 1.3 + a.ph) * 0.025;
    }
  }

  // ── voie ovale du petit train ──
  ovale(a, out) { return out.set(Math.cos(a) * this.ov[2], 0, -Math.sin(a) * this.ov[3]).add(v3(this.ov[0], this.ov[1], 0.12)); }
  poser(o, a) { this.ovale(a, o.position); o.rotation.y = Math.atan2(Math.cos(a) * this.ov[3], -Math.sin(a) * this.ov[2]); }
  anneau(l, mat, h = 0) { const n = 72, p = [], idx = []; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, x = Math.cos(a), y = Math.sin(a), q = this.ov, nx = x * q[3], ny = y * q[2], d = Math.hypot(nx, ny); for (const s of [-1, 1]) p.push(v3(q[0] + x * q[2] + (s * l * nx) / d, q[1] + y * q[3] + (s * l * ny) / d, h)); if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new THREE.BufferGeometry().setFromPoints(p); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; this.table.add(m); return m; }
  instances(geo, n, mat = this.vc) { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.frustumCulled = false; this.table.add(m); return m; }

  decorMesa() {
    const roc = new Modele(), pose = (m, x, y) => { for (const g of m.l) { const p = v3(x, y); g.translate(p.x, 0, p.z); roc.l.push(g); } }; pose(mesa3d(4.4, 17, 91), 0.5, 126.5); pose(mesa3d(4.6, 15, 37), 52, 126.5);
    for (const [x, y, h] of [[3.4, 108.5, 3.4], [48.8, 108.5, 3.8], [14, 109.5, 2.6], [38, 109.5, 2.8]]) { const p = v3(x, y); cactus3d(roc, p.x, p.z, h); } this.table.add(roc.mesh(this.vc));
    this.course = new Course(this);
    // portique d'arrivée, au sommet du pont
    const port = new Modele(), b = tex(P.banderole('ARRIVÉE', '#ffc02e')); for (const x of [-6.2, 6.2]) port.a(G.c(0.28, 0.28, 15.4, 10), '#f1e6d2', [x, 7.7, 0]); const po = port.mesh(this.vc); po.position.copy(v3(26, 110.4)); this.table.add(po);
    this.bande = std({ map: b, emissive: '#ffffff', emissiveMap: b, emissiveIntensity: 0.45 }); const ba = new THREE.Mesh(new THREE.BoxGeometry(13.4, 2.1, 0.3), this.bande); ba.position.copy(v3(26, 110.6, 15.6)); this.table.add(ba);
    // virevoltant qui traverse la table
    const v = new THREE.Group(), vm = new Modele(); for (let i = 0; i < 7; i++) vm.a(G.t(1, 0.06, TAU, 14), '#b88a4c', [0, 0, 0], [i * 0.9, i * 1.7, 0]); v.add(vm.mesh(this.vc)); this.table.add(v); this.vire = v;
    this.anim.push((dt, t, Ga) => {
      this.course.maj(dt, t, Ga);
      const u = (t * 0.05) % 1; v.position.copy(v3(-1 + u * 54, 107.6 + Math.sin(t) * 0.6, 1.2 + Math.abs(Math.sin(t * 2.6)) * 1.2)); v.rotation.z = -t * 3.2; v.visible = u < 0.95;
      this.bande.emissiveIntensity = Ga.moment ? 0.6 + 0.4 * Math.sin(t * 10) : 0.45;
    });
  }

  decorGrenier() {
    this.ov = [26, 117.5, 22, 6]; this.anneau(1.25, std({ color: '#c9cede', roughness: 0.3, metalness: 0.7 }), 0.14); this.anneau(1.0, std({ color: '#2c2440', roughness: 0.9 }), 0.17);
    const o = new THREE.Object3D(), tr = this.instances(new THREE.BoxGeometry(0.6, 0.16, 3.4), 72, std({ color: '#a8703c', roughness: 0.7 })); for (let i = 0; i < 72; i++) { this.poser(o, (i / 72) * TAU); o.position.y = 0.09; o.updateMatrix(); tr.setMatrixAt(i, o.matrix); }
    const d = new Modele(), pose = (m, x, y, ry = 0, s = 1, h = 0) => { const p = v3(x, y, h), q = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)); for (const g of m.l) { g.applyMatrix4(q); d.l.push(g); } };
    pose(horloge(), 26, 118.5); pose(pileLivres(7, 11), 13.5, 118, 0.3); pose(pileLivres(4, 29), 50.5, 126, -0.4); pose(pileLivres(9, 53), -0.5, 126, 0.3); pose(pileLivres(3, 17), 48.6, 108.6, 0.5, 0.62);
    const cub = new Modele(); [[0, 0, 0, '#e0566f'], [2.7, 0, 0.2, '#4aa3b8'], [1.3, 2.6, 0.1, '#e8a83c'], [1.5, 5.2, 0, '#7f62b4']].forEach(([x, y, z, k], i) => cub.a(G.b(2.6, 2.6, 2.6), k, [x, y + 1.3, z], [0, 0.2 * i, 0]).a(G.b(2, 2, 2.7), '#fff0d0', [x, y + 1.3, z], [0, 0.2 * i, 0]).a(G.b(1.1, 1.1, 2.78), k, [x, y + 1.3, z], [0, 0.2 * i, 0.78])); pose(cub, 2.2, 110.2, 0.3, 0.72); this.table.add(d.mesh(this.vc));
    // cheval à bascule, cerf-volant, balancier, aiguilles
    const ch = cheval().mesh(this.vc), pivot = new THREE.Group(); pivot.add(ch); pivot.position.copy(v3(39, 118)); pivot.rotation.y = Math.PI * 0.94; this.table.add(pivot);
    const cv = new Modele(), los = new THREE.Shape([[0, 2.6], [1.9, 0.5], [0, -2.8], [-1.9, 0.5]].map((q) => new THREE.Vector2(...q))), eg = (s) => new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); cv.a(eg(los), '#54c8ff').a(G.b(3.7, 0.12, 0.2), '#fff1d0', [0, 0.5, 0.1]).a(G.b(0.12, 5.2, 0.2), '#fff1d0', [0, 0, 0.1]); for (let i = 0; i < 6; i++) cv.a(G.b(1, 0.42, 0.1), ['#ff6f91', '#ffe066', '#7be08a'][i % 3], [Math.sin(i * 1.1) * 0.8, -3.6 - i * 1.05, 0], [0, 0, i % 2 ? 0.5 : -0.4]); const kite = new THREE.Group(); kite.add(cv.mesh(this.vc)); this.table.add(kite); this.kite = kite;
    const face = new THREE.Mesh(new THREE.CircleGeometry(3.3, 40), (this.cadranMat = std({ map: tex(P.cadran()), emissive: '#ffd27a', emissiveIntensity: 0.12, roughness: 0.5 }))); face.position.copy(v3(26, 118.5, 14.6)).add(new THREE.Vector3(0, 0, 1.86)); this.table.add(face);
    const noir = std({ color: '#2a1a38', roughness: 0.4 }), aig = (l, w) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.1), noir); m.position.y = l / 2 - 0.2; g.add(m); g.position.copy(face.position); g.position.z += 0.1; this.table.add(g); return g; }; this.hH = aig(1.7, 0.3); this.hM = aig(2.6, 0.2);
    const bal = new THREE.Group(), bm = new Modele(); bm.a(G.c(0.1, 0.1, 5.4, 8), '#e8b04a', [0, -2.7, 0]).a(G.c(1.05, 1.05, 0.25, 24), '#ffd27a', [0, -5.4, 0], [Math.PI / 2, 0, 0]); bal.add(bm.mesh(this.vc)); bal.position.copy(v3(26, 118.5, 9.6)).add(new THREE.Vector3(0, 0, 1.75)); this.table.add(bal);
    // le petit train et ses wagons de balles
    this.loco = locomotive().mesh(this.vc); this.table.add(this.loco); this.wagons = this.instances(wagon().geo(), 4); ['#e8b04a', '#5fae62', '#7f62b4', '#4aa3b8'].forEach((c, i) => this.wagons.setColorAt(i, new THREE.Color(c)));
    // guirlande lumineuse
    const N = 64, gui = this.instances(new THREE.SphereGeometry(0.34, 10, 8), N, new THREE.MeshBasicMaterial()), C = ['#ff6f91', '#ffe066', '#54c8ff', '#7be08a', '#ffb45c'].map((c) => new THREE.Color(c)), cc = new THREE.Color(), fil = []; gui.castShadow = false; for (let i = 0; i < N; i++) { const u = i / (N - 1), x = -6 + u * 64, h = 24 - Math.sin(((u * 4) % 1) * Math.PI) * 3.4; o.position.copy(v3(x, 127.6, h)); fil.push(o.position.clone()); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); gui.setMatrixAt(i, o.matrix); gui.setColorAt(i, C[i % 5]); } this.table.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fil), 200, 0.06, 5), noir));
    this.tour = 0; const p = new THREE.Vector3(), pc = new THREE.Color('#cfd6ff'), vv = new THREE.Vector3();
    this.anim.push((dt, t, Ga) => {
      const c = Ga.moment; this.fete = Math.max(0, (this.fete || 0) - dt); this.coup = Math.max(0, (this.coup || 0) - dt); this.tour += dt * (this.fete > 0 ? 0.8 : this.trainVite > t ? 0.7 : 0.26);
      this.poser(this.loco, this.tour); for (let i = 0; i < 4; i++) { this.poser(o, this.tour - 0.2 - i * 0.165); o.scale.setScalar(1); o.updateMatrix(); this.wagons.setMatrixAt(i, o.matrix); } this.wagons.instanceMatrix.needsUpdate = true;
      if (this.frame % 12 === 0) { this.ovale(this.tour + 0.05, p); p.y = 3.2; this.emit(p, pc, vv.set((Math.random() - 0.5) * 0.6, 2.4, 0), 1.2, -1, 0.45); }
      // 23 h, puis minuit : l'aiguille avance avec la quête
      const mn = c ? c.n * 5 : this.fete > 0 ? 60 : 0; this.mn = lisse(this.mn || 0, mn, dt * 4); this.hM.rotation.z = -(this.mn / 60) * TAU; this.hH.rotation.z = -((23 + this.mn / 60) / 12) * TAU; bal.rotation.z = Math.sin(t * (c ? 4.6 : 2.4)) * 0.2; this.cadranMat.emissiveIntensity = (c ? 0.35 : 0.12) + this.coup;
      pivot.rotation.z = Math.sin(t * 1.9) * 0.07 * (1 + (this.fete > 0 ? 2 : 0)); kite.position.copy(v3(12 + Math.sin(t * 0.5) * 2.4, 121, 21 + Math.sin(t * 0.9) * 1.2)); kite.rotation.set(-0.1, 0.25, 0.28 + Math.sin(t * 1.1) * 0.16);
      const ouvert = Ga.state === 'play' && Ga.lamp('arrow_scoop') >= 2; this.lidA = lisse(this.lidA || 0, ouvert ? -1.25 : -0.5, dt * 5); this.lid.rotation.x = this.lidA + Math.sin(t * 7) * (ouvert ? 0.03 : 0.012); this.enseigne.emissiveIntensity = ouvert ? 0.7 + 0.25 * Math.sin(t * 6) : 0.4;
      if (this.frame % 5 === 0) { for (let i = 0; i < N; i++) { const k = 0.35 + 1.6 * Math.max(0, Math.sin(t * (c || this.fete > 0 ? 7 : 2) + i * 1.3)); gui.setColorAt(i, cc.copy(C[i % 5]).multiplyScalar(k)); } gui.instanceColor.needsUpdate = true; }
    });
  }

  // ── cinématiques : le plateau est figé pendant un film, le temps repart en douceur après ──
  timeScale() { return Math.min(super.timeScale(), this.projo.temps()); }
  letterbox() { return !!this.projo.f || super.letterbox(); }
  optimize() { this.muet = true; try { return super.optimize(); } finally { this.muet = false; } }
  film(nom, o) { const ok = this.projo.lancer(nom, o); if (ok && this.onSound) this.onSound('film', { nom }); return ok; }

  // ── effets ──
  fx(name, d = {}) {
    const A = this.th.accent, m = this.mesa, w = this.th.mots, cb = this.cartoon, tirage = (l) => l[Math.floor(Math.random() * l.length)];
    const fete = (col, k = 1) => { for (let i = 0; i < 5 * k; i++) this.sparks(5 + Math.random() * 38, 30 + Math.random() * 60, 1 + Math.random() * 5, i % 2 ? col : GODS[i % GODS.length].color, 16, 15, 13); this.globalFlash(col, 0.3 * k); };
    switch (name) {
      case 'bumper': { const o = this.bumperObjs[d.id]; if (!o) break; o.hit = 1; this.flashLight('zeus', 0.9, o.col); this.sparks(o.b.x, o.b.y, 2.4, o.col, 14, 15, 8); this.ring(o.b.x, o.b.y, o.col, 6, 0.35); if (m) cb.puff(o.b.x, o.b.y, 1, 3, '#e8c8a0', 4); if (Math.random() < 0.4) cb.burst(tirage(w.bumper), o.col, o.b.x, o.b.y, 5, 5.5, 0.9); break; }
      case 'sling': { const o = this.slingObjs[d.id]; if (!o) break; o.hit = 1; this.sparks(d.x, d.y, 1.2, A, 9, 12, 6); this.flashLight('low', 0.6); if (Math.random() < 0.3) cb.burst(w.sling, '#ff5a3c', d.x, d.y + 3, 4, 4.6, 1.2); break; }
      case 'drop': { const o = this.dropObjs[d.id]; if (o) { this.sparks(o.x, o.y, 1.4, GOD.drops.color, 14, 12, 9); cb.puff(o.x, o.y, 0.6, 3, m ? '#e8c8a0' : '#fff0d0', 3); } break; }
      case 'rangee': for (const id of d.ids || []) { const o = this.dropObjs[id]; this.ring(o.x, o.y, GOD.drops.color, 5, 0.6); } this.reagir('brick'); this.reagir('tic'); break;
      case 'standup': { const o = this.standObjs[d.id]; if (o) { o.hit = 1; this.sparks(d.x, d.y, 1.3, GOD.stands.color, 12, 11, 8); } break; }
      case 'spinner': this.spinnerObj.vel += (d.dir || 1) * (d.n || 1) * 9; break;
      case 'lane': if (this.T.lanes[d.i] !== undefined) this.sparks(this.T.lanes[d.i], 91, 0.6, A, 12, 8, 8); break;
      case 'disc': if (this.discObj) this.discObj.hit = 1; break;
      case 'kickback': { const k = this.T.kickbacks.find((q) => q.id === d.id); if (k) { cb.burst(w.kick, A, k.x, k.y + 4, 4, 5); cb.puff(k.x, k.y, 1, 5, '#ffffff', 4); this.sparks(k.x, k.y, 1, A, 22, 14, 10); } break; }
      case 'hopDone': if (d.ball) this.ring(d.ball.x, d.ball.y, A, 5, 0.4); break;
      case 'rampEnter': { const o = this.rampObjs[d.id]; if (o) o.hit = 1; this.trainVite = this.t + 4; if (m) this.course.turbo(0.5); if (d.ball && Math.random() < 0.35) this.startCine('ramp', { ball: d.ball }); break; }
      case 'shot': { const c = (GOD[d.god] || GOD.orbits).color, r = this.rampObjs[d.id]; if (r) r.hit = 1; const [x, y] = r ? (d.id === 'rampA' ? [m ? 23.5 : 12.5, 56] : [34.5, 58]) : [d.id === 'orbitL' ? 2.75 : 44.25, 66]; this.sparks(x, y, 3, c, 22, 15, 12); this.ring(x, y, c, 7, 0.5); this.flashLight(x < 23 ? 'gauche' : 'droite', 1, c); this.reagir(m ? 'zaz' : 'filou', 0.7); if (m) { this.course.turbo(0.7); if (d.film && this.film(d.id === 'rampA' ? 'looping' : 'canyon')) break; if (d.id === 'rampA') this.course.lancer('saut', { sens: 1, tonneau: true, zaz: true }); else if (d.id === 'rampB') this.course.lancer('saut', { sens: -1, tonneau: true }); else this.course.lancer('piste', { zaz: true }); } else if (d.film && r) this.film(d.id === 'rampA' ? 'train' : 'cerf'); break; }
      case 'scoop': { const s = this.T.scoop; this.scoopObj.hit = 1; cb.burst(w.scoop, A, s.x, s.y, 6, 6); cb.puff(s.x, s.y, 1, 7, m ? '#d8c0a8' : '#e8dcff', 5); this.startCine('trou', { dur: 2.6 }); this.reagir(m ? 'brick' : 'pompon'); break; }
      case 'eject': { const s = this.T.scoop; this.sparks(s.x, s.y, 1.5, A, 24, 16, 10); cb.puff(s.x, s.y, 1, 4, '#ffffff', 5); break; }
      case 'god': { const c = (GOD[d.god] || GOD.bumpers).color; if (GOD[d.god]) this.floatIcon(d.god, true); this.lampShow(c, 1.8); fete(c, 0.7); this.wave(); this.reagir(null, 1); if (m) { this.course.turbo(1); this.course.bouquet(2); } break; }
      case 'jackpot': { const c = (GOD[d.god] || GOD.bumpers).color; fete(c, d.big ? 2 : 1); this.lampShow(c, 1.2); this.wave(); this.shakeIt(d.big ? 0.9 : 0.5); cb.burst(d.big ? w.big : w.jackpot, c, 23.5, 56, 9, d.big ? 13 : 10); this.reagir(null, 1.2); this.fete = Math.max(this.fete || 0, d.big ? 5 : 2); if (m) { this.course.fete = Math.max(this.course.fete, d.big ? 6 : 3); this.course.turbo(1); this.course.bouquet(d.big ? 3 : 2); } if (d.big) for (let i = 0; i < 4; i++) this.ring(23.5, 50, i % 2 ? c : '#ffffff', 14 + i * 9, 0.6 + i * 0.2); break; }
      case 'multiball': fete(A, 2); this.lampShow('#ffffff', 2.4); this.shakeIt(0.7); this.reagir(null, 1.3); if (m) { this.course.fete = 5; this.course.turbo(1); } if (!this.film(m ? 'meute' : 'recre', { fin: () => m && this.course.bouquet(4) })) this.startCine('multiball', { dur: 5 }); break;
      case 'momentStart': this.lampShow(this.th.moment.couleur, 1.6); this.wave(); this.reagir(null, 1); this.globalFlash(A, 0.3); if (m) this.course.turbo(1); this.film(m ? 'depart' : 'horloge'); break;
      case 'momentStep': this.coup = 0.9; if (m) this.course.turbo(0.8); this.ring(23.5, m ? 36 : 39, this.th.moment.couleur, 12, 0.6); this.sparks(26, 108, 9, this.th.moment.couleur, 26, 15, 10); this.reagir(m ? 'lezarde' : 'tic', 1); break;
      case 'momentWin': this.fete = 9; if (m) { this.course.fete = 9; this.course.turbo(1); } if (d.film) this.film(m ? 'victoire' : 'horloge', { fin: () => m && this.course.bouquet(4) }); else if (m) this.course.bouquet(4); fete(this.th.moment.couleur, 2.4); this.wave(); this.shakeIt(0.8); this.lampShow('#ffffff', 2.4); cb.burst(w.big, this.th.moment.couleur, 23.5, 62, 10, 13); this.reagir(null, 1.4); for (const n of Object.keys(this.gods.gods)) cb.stars(n, 3); break;
      case 'manege': { const b = d.ball; this.manege.bille = b; this.reagir(null, 1); this.sparks(this.T.disc.x, this.T.disc.y, 2, A, 30, 14, 12); this.ring(this.T.disc.x, this.T.disc.y, A, 12, 0.8); this.film('manege', { fin: d.fin }) || (d.fin && this.game.after(2.6, d.fin)); break; }
      case 'sauvetage': sauveteur(this, d); break;
      case 'sauvetageGagne': sauveteur(this); this.lampShow(this.th.sauvetage.couleur, 1.6); break;
      case 'passer': this.projo.passer(); break;
      case 'momentEnd': this.desat = 0.4; break;
      case 'flash': this.globalFlash(d.color || A, 0.35); break;
      case 'title': this.titles.show(d); break;
      case 'shake': this.shakeIt(0.45, d.x || 0, d.y || 0); break;
      case 'tilt': this.shakeIt(1.3); this.desat = 1; break;
      case 'drain': this.desat = 0.8; for (const n of Object.keys(this.gods.gods)) cb.stars(n, 2.2); break;
    }
  }
  // banc de fluidité : tous les effets à la fois
  stress(n) {
    const g = GODS[n % 6].id, h = GODS[(n + 3) % 6].id; this.fx('jackpot', { god: g, big: n % 2 === 0 }); this.fx('god', { god: h }); this.fx('title', { text: 'JACKPOT', sub: '× ' + n, big: true }); this.fx('momentWin'); this.fx('momentStep'); this.fx('scoop'); this.fx('kickback', { id: 'kbL' });
    for (const b of this.T.bumpers) this.fx('bumper', { id: b.id }); for (const d of this.T.drops) this.fx('drop', { id: d.id }); this.fx('shot', { id: 'rampA', god: 'rampA' }); this.cine = null;
  }

  cinePose(dt) {
    const c = this.cine, film = this.projo.camera(); if (film) return film;
    // caméra embarquée, une séquence sur deux à l'écran titre
    if (this.mesa && this.game.state !== 'play' && Math.floor(this.t / 7.5) % 2 === 1) return { ...this.course.camera(), w: 1, k: 9 };
    if (c && c.kind === 'rescue' && this.game.state === 'play') { const r = super.cinePose(dt), m = this.secours && this.secours.vol && this.secours.vol.b && this.balls.get(this.secours.vol.b.id); if (r) { r.pos = v3(23.5 + Math.sin(c.t * 0.7) * 5, -30, 19); const l = c.suit || (c.suit = v3(23.5, 14, 4)); if (m && this.secours.vol.pris) l.lerp(m.position, Math.min(1, dt * 3)); r.look = l.clone(); r.fov = 50; } return r; }
    // gros plan sur une bille tenue ou qui passe sous le plateau : la caméra se penche sur elle, puis recule
    if (c && c.kind === 'gros' && this.game.state === 'play') {
      c.t += dt; const b = c.ball, fin = c.t > c.dur || !b || (b.state !== 'held' && b.state !== 'under'); c.w += ((fin ? 0 : c.maxW) - c.w) * (1 - Math.exp(-dt * (fin ? 5 : 3.4))); if (fin && c.w < 0.02) { this.cine = null; return null; }
      if (!fin) { const y = Math.max(b.y, 18), p = b.vue || v3(b.x, b.y, 2); c.look ? c.look.lerp(p, Math.min(1, dt * 4)) : (c.look = p.clone()); const q = v3(b.x > 52 ? b.x : b.x * 0.55 + 10.6, y - 25, 19); c.pos ? c.pos.lerp(q, Math.min(1, dt * 3)) : (c.pos = q); }
      return { pos: c.pos.clone(), look: c.look.clone(), fov: 44, w: c.w, k: 6 };
    }
    if (!c || c.kind !== 'trou' || this.game.state !== 'play') return super.cinePose(dt);
    c.t += dt; const s = this.T.scoop, fin = c.t > c.dur || !this.safeForCine(); c.w += ((fin ? 0 : 0.8) - c.w) * Math.min(1, dt * (fin ? 5 : 3)); if (fin && c.w < 0.02) { this.cine = null; return null; }
    return { pos: v3(s.x + (this.mesa ? 10 : 5), s.y - 19, 15), look: v3(s.x, s.y, 2.5), fov: 44, w: c.w, k: 5 };
  }

  update(dt, noRender = false, realDt = dt) {
    this.projo.maj(realDt); if (this.projo.f) dt = realDt;      // le film se déroule en temps réel
    this.t += dt; const cpu0 = performance.now(), t = this.t; if (!noRender) this.perfTick(this.rawDt ?? realDt);
    this.waveT += realDt; this.desat = Math.max(0, this.desat - realDt * 0.45); this.frame++; if (this.frame % 120 === 0) this.pinPrograms();
    this.updateBalls(t); this.cartoon.update(dt, t); this.updateMecs(dt, t); this.tunnelLight.intensity = 0;
    for (const o of Object.values(this.bumperObjs)) if (o.spin) o.spin.rotation.y += dt * ((o.lent ? 0.7 : 5) + o.hit * 26);
    this.majActeurs(dt, t); for (const f of this.anim) f(dt, t, this.game); this.titles.update(dt); this.trail(); this.present(dt, noRender, realDt, cpu0);
  }
}
