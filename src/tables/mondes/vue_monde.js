// Vue des tables « mondes » (ferme, zoo, Caraïbes, station spatiale). Le moteur est celui des tables à thème ;
// chaque monde apporte une fiche D : peintures, personnages, accessoires, décor animé et points de vue des films.
// Règle : un accessoire posé sur le plateau est toujours dans une zone fermée par les murs du plan (plans.js).
import * as THREE from 'three';
import { v3, tex, extrudeUp, fitTexture } from '../../render.js';
import { W, GOD, GODS } from '../../table.js';
import { Titles } from '../../titles.js';
import { CartoonFX } from '../../cartoon.js';
import { VueTheme } from '../vue.js';
import * as P from '../peintures.js';
import { Projecteur } from '../films.js';
import { G, Modele, PERSOS } from '../modeles.js';
import { ferme } from './ferme.js';
import { zoo } from './zoo.js';
import { caraibes } from './caraibes.js';
import { espace } from './espace.js';
import { fete } from './fete.js';
import { grainer } from '../../realisme.js';
import { installer, effets, cineVoyage } from './mecaniques.js';

export const MONDES = { ferme, zoo, caraibes, espace, fete };
const TAU = Math.PI * 2, std = (o) => new THREE.MeshStandardMaterial(o), lisse = (a, b, k) => a + (b - a) * Math.min(1, k), pas = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const SOL = -14;

export class VueMonde extends VueTheme {
  buildAll() {
    const c = this.th.vue, D = (this.D = MONDES[this.th.id]); this.scene.background.set(c.ciel); this.scene.fog.color.set(c.brume || c.ciel); this.mesa = false; this.anim = []; this.mob = []; this.fixe = new Modele(); this.fete = 0; this.coup = 0;
    Object.assign(PERSOS, D.persos); this.vc = grainer(std({ vertexColors: true, roughness: 0.62, metalness: 0.05 })); this.gods = { gods: {}, act() {}, flare() {}, update() {} };
    for (const n of ['Materials', 'Lights', 'Playfield', 'Cabinet', 'Walls', 'Bumpers', 'Slings', 'Flippers', 'Targets', 'Ramps', 'Scoop', 'SpinnerAndGates', 'Inserts', 'GI', 'Plunger', 'Particles', 'Fx']) this['build' + n]();
    this.titles = new Titles(this.camera, this.glowTex); this.titles.discret = true; this.cartoon = new CartoonFX(this, v3);
    if (this.T.disc) this.bassin(); for (const p of this.T.portals) this.galerie(p);
    this.acteurs(); this.horizon(); D.decor(this); installer(this); this.table.add(this.fixe.mesh(this.vc));
    this.projo = new Projecteur(this, this.films()); if (this.th.vue.expo) this.renderer.toneMappingExposure = this.th.vue.expo;
  }
  listeActeurs() { return this.D.acteurs; }
  listeLumieres() { return this.D.lumieres; }

  // ── outils de décor (coordonnées de table) ──
  pose(m, x, y, ry = 0, s = 1, h = 0) { const q = new THREE.Matrix4().compose(v3(x, y, h), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s)); for (const g of m.l) { g.applyMatrix4(q); this.fixe.l.push(g); } }
  // objet animé : référencé par la vue, donc jamais fusionné avec le décor immobile
  mobile3d(m, x, y, h = 0, s = 1, ry = 0) { const g = new THREE.Group(); g.add(m.mesh(this.vc)); g.position.copy(v3(x, y, h)); g.scale.setScalar(s); g.rotation.y = ry; this.table.add(g); this.mob.push(g); return g; }
  // dalle peinte au-dessus d'une zone fermée du plateau
  dalle(pts, cv, h = 1, ep = 0.2, em = 0.14) { const t = fitTexture(tex(cv), pts), o = new THREE.Mesh(extrudeUp(pts, ep, 0), std({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: em, roughness: 0.6 })); o.position.y = h; o.castShadow = o.receiveShadow = true; this.table.add(o); return o; }
  panneau3d(cv, x, y, h, l, haut, rot = [0, 0, 0], em = 0.4) { const t = tex(cv), m = std({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: em, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide }), o = new THREE.Mesh(new THREE.PlaneGeometry(l, haut), m); o.position.copy(v3(x, y, h)); o.rotation.set(...rot); this.table.add(o); return o; }

  // ── ciel et terre autour de la table ──
  horizon() {
    const [cv, c] = P.toile(2048, 1024); this.D.ciel(c, 2048, 1024); this.teinter(cv, 'ciel'); const ciel = new THREE.Mesh(new THREE.SphereGeometry(420, 40, 24), new THREE.MeshBasicMaterial({ map: tex(cv), side: THREE.BackSide, fog: false, depthWrite: false })); ciel.position.y = SOL - 6; ciel.renderOrder = -5; ciel.frustumCulled = false; this.table.add(ciel); this.cielPhoto = ciel;
    const [ct, d] = P.toile(1024, 1024); this.D.terre(d, 1024); this.teinter(ct, 'terre'); const t = (this.terre = tex(ct)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); const sol = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), std({ map: t, roughness: this.D.terreLisse ? 0.35 : 1, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.16 })); sol.position.copy(v3(26, 50, SOL)); sol.receiveShadow = true; this.table.add(sol); this.solPhoto = sol;
  }

  buildMaterials() {
    super.buildMaterials(); const M = this.M, m = this.D.matieres;
    for (const [k, v] of Object.entries(m)) { if (!M[k]) { M[k] = std(v); continue; } if (v.color) M[k].color.set(v.color); if (v.roughness !== undefined) M[k].roughness = v.roughness; if (v.metalness !== undefined) M[k].metalness = v.metalness; }
    for (const k of ['wood', 'cap', 'marble', 'obsidian']) if (M[k]) grainer(M[k], -1, 0.9, 11);
  }
  // ambiance du soir : les peintures sont assombries et teintées d'un bloc, pour ne jamais éblouir
  teinter(cv, quoi) { const k = (this.th.vue.teinte || {})[quoi]; if (!k) return cv; const c = cv.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'multiply'; c.fillStyle = k; c.fillRect(0, 0, cv.width, cv.height); c.restore(); return cv; }
  solCanvas(S) { return this.teinter(this.D.sol(this.T, S), 'sol'); }
  fronton() { return this.teinter(this.D.fronton(), 'fronton'); }
  rampTex(id) { const r = super.rampTex(id), t = tex(this.D.rampe(id, GOD[id].color)); t.wrapS = t.wrapT = THREE.RepeatWrapping; r.floor = t; return r; }
  column(x, y, h0, r, hgt) { const m = new Modele(); this.D.poteau(m, hgt, Math.abs(Math.round(x + y)), h0 > 0); const o = m.mesh(this.vc); o.position.copy(v3(x, y, h0)); this.table.add(o); }

  // ── accessoires du plateau ──
  buildBumpers() {
    this.bumperObjs = {};
    this.T.bumpers.forEach((b, i) => {
      const col = this.D.couleurs[i % this.D.couleurs.length], g = new THREE.Group(), capG = new THREE.Group(), bodyMat = std({ color: '#2a2028', emissive: col, emissiveIntensity: 0.6, roughness: 0.3 }), capMat = std({ vertexColors: true, roughness: 0.5, emissive: new THREE.Color(col).multiplyScalar(0.3), emissiveIntensity: 0.25 });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(b.r - 0.5, b.r - 0.15, 2, 28), bodyMat); body.position.y = 1.1; const ha = new Modele(); this.D.bumper(ha, b.r, i); const cap = new THREE.Mesh(ha.geo(), capMat); capG.add(cap); capG.position.y = 2.45; g.add(body, capG);
      g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.position.copy(v3(b.x, b.y)); this.table.add(g); this.bumperObjs[b.id] = { g, body, bodyMat, capG, capMat, spin: this.D.toupie ? capG : null, lent: true, hit: 0, b, col, pool: this.pool(b.x, b.y, 11, col) };
    });
  }
  buildTargets() {
    this.dropObjs = {}; this.standObjs = {};
    this.T.drops.forEach((d, i) => {
      const dx = d.b[0] - d.a[0], dy = d.b[1] - d.a[1], len = Math.hypot(dx, dy) - 0.12, e = 0.7, t = tex(this.D.cible(i)), face = std({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.4, roughness: 0.45 }), mx = (d.a[0] + d.b[0]) / 2, my = (d.a[1] + d.b[1]) / 2;
      let nx = -dy / len, ny = dx / len; if ((23.5 - mx) * nx + (36 - my) * ny < 0) { nx = -nx; ny = -ny; }      // normale vers le jeu
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, 2.5, e), face); m.position.copy(v3(mx - nx * e * 0.5, my - ny * e * 0.5, 1.2)); m.rotation.y = Math.atan2(nx, -ny); m.castShadow = true; this.table.add(m); this.dropObjs[d.id] = { m, h: 1.2, face, hit: 0, x: mx, y: my };
    });
    this.T.standups.forEach((s, i) => {
      const x = (s.a[0] + s.b[0]) / 2, y = (s.a[1] + s.b[1]) / 2, vert = Math.abs(s.b[1] - s.a[1]) > 1, col = GOD.stands.color, mat = std({ color: '#ffffff', emissive: col, emissiveIntensity: 0.2, roughness: 0.4 }); mat.color.set(col).multiplyScalar(0.5);
      const cote = x > 23.5 ? 1 : -1, m = new THREE.Mesh(new THREE.BoxGeometry(vert ? 2.5 : 2.1, 2.1, 0.8), mat); m.position.copy(v3(x, y, 1.15)); m.castShadow = true; if (vert) { m.rotation.y = -cote * Math.PI / 2; m.position.x += cote * 0.4; } else m.position.z -= 0.4; this.table.add(m);
      const jouet = new Modele(); this.D.jouet(jouet, i); this.pose(jouet, x + (vert ? cote * 0.55 : 0), y + (vert ? 0 : 0.55), vert ? -cote * 0.9 : 0, 0.62, 2.2);
      this.standObjs[s.id] = { m, mat, hit: 0, i, pool: this.pool(x - (vert ? cote * 1.8 : 0), y - (vert ? 0 : 1.8), 5, col) };
    });
  }
  buildScoop() { super.baseScoop(); this.D.trou(this, this.T.scoop); }
  enseigneTrou(x, y, h, l, rot = [-0.3, 0, 0]) { const o = this.panneau3d(P.panneau(this.th, 'scoop', this.th.textes.scoop, this.th.accent), x, y, h, l, l / 2, rot, 0.6); this.enseigne = o.material; }

  // disque qui garde la bille : bassin des otaries, tourbillon
  bassin() {
    const d = this.T.disc, [cv, c] = P.toile(512, 512); c.translate(256, 256); this.D.disque(c); const mat = std({ map: tex(cv), roughness: 0.2, metalness: 0.1, emissive: this.th.accent, emissiveIntensity: 0.1 }), disc = new THREE.Mesh(new THREE.CircleGeometry(d.r, 48), mat); disc.rotation.x = -Math.PI / 2; disc.position.copy(v3(d.x, d.y, 0.045)); disc.receiveShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(d.r + 0.1, 0.11, 8, 56).rotateX(Math.PI / 2), (this.bordMat = new THREE.MeshBasicMaterial({ color: this.th.accent }))); rim.position.copy(v3(d.x, d.y, 0.05)); this.table.add(disc, rim); this.discObj = { disc, mat, hit: 0, pool: this.pool(d.x, d.y, 10, this.th.accent) };
    this.manege = { bille: null, a: 0, k: 0 };
    // la bille à bord tourne en spirale, saute et ressort (rien d'autre ne bouge pendant ce temps)
    this.anim.push((dt, t) => {
      const M = this.manege, b = M.bille, bord = b && b.state === 'held', ouvert = this.world.disc.ouvert; this.bordMat.color.set(this.th.accent).multiplyScalar(ouvert ? 1.5 + Math.sin(t * 8) : 0.35);
      if (!bord) { if (b) { b.vue = null; M.bille = null; } M.k = 0; return; }
      M.k += dt; M.a += dt * (3 + Math.min(5, M.k * 0.8)); const r = d.r * (0.85 - 0.12 * Math.min(4, M.k * 0.45)), saut = this.D.saut ? Math.abs(Math.sin(M.k * 2.2)) * this.D.saut : 0; (b.vue || (b.vue = new THREE.Vector3())).copy(v3(d.x + Math.cos(M.a) * r, d.y + Math.sin(M.a) * r, 1.4 + saut));
      if (Math.random() < dt * 40) this.emit(b.vue, new THREE.Color(this.th.accent), new THREE.Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 3, (Math.random() - 0.5) * 5), 0.7, 9, 1.6);
    });
  }
  // entrée et sortie d'une galerie : terrier, trou de ver
  galerie(p) {
    const O = (this.trous = this.trous || []);
    for (const [x, y, s] of [[p.x, p.y, 0], [p.exit.x, p.exit.y, 1]]) {
      const [cv, c] = P.toile(256, 256); c.translate(128, 128); this.D.gueule(c, s); const disc = new THREE.Mesh(new THREE.CircleGeometry(1.9, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex(cv), transparent: true })), an = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.13, 8, 44).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: this.th.accent }));
      disc.position.copy(v3(x, y, 0.05)); an.position.copy(v3(x, y, 0.08)); this.table.add(disc, an); O.push({ disc, an, x, y, s, hit: 0, pool: this.pool(x, y, 8, this.th.accent) });
    }
    this.anim.push((dt, t) => { const on = this.world.portals.some((q) => q.open); for (const o of O) { o.hit = Math.max(0, o.hit - dt); const k = on ? 1.3 + Math.sin(t * 7) * 0.8 : 0.12; o.an.material.color.set(this.th.accent).multiplyScalar(k + o.hit * 3); o.disc.material.color.setScalar((on ? 1.1 : 0.42) + o.hit); if (this.D.vortex) o.disc.rotation.y += dt * (on ? 4 : 0.5); o.pool.material.opacity = on ? 0.3 + 0.2 * Math.sin(t * 7) : 0.03 + o.hit * 0.6; } });
  }

  buildInserts() {
    this.inserts = []; const I = this.D.inserts, circ = (r) => new THREE.CircleGeometry(r, 28);
    const add = (id, x, y, geo, color, cv, rot = 0, ps = 4) => { const mat = new THREE.MeshBasicMaterial({ color, map: cv ? tex(cv) : null }), o = new THREE.Mesh(geo, mat); o.rotation.set(-Math.PI / 2, 0, rot); o.position.copy(v3(x, y, 0.035)); this.table.add(o); this.inserts.push({ id, mat, base: new THREE.Color(color), level: 0, idx: this.inserts.length, x, y, pool: this.pool(x, y, ps, color, 0.05) }); };
    const [cx, cy] = I.centre; GODS.forEach((g, i) => { const a = ((I.angles ? I.angles[i] : 120 + i * 60) * Math.PI) / 180, [x, y] = I.quetes ? I.quetes[i] : [cx + Math.cos(a) * I.rq, cy + Math.sin(a) * I.rq]; add('god_' + g.id, x, y, circ(1.45), g.color, P.insert('icone', g.id), 0, 6); });
    add('mb', ...I.mb, circ(I.rmb || 1.5), this.th.accent, P.insert('icone', 'logo'), 0, 8);
    const sh = new THREE.Shape(); [[0, 1.9], [1.25, 0.1], [0.5, 0.35], [0.5, -1.4], [-0.5, -1.4], [-0.5, 0.35], [-1.25, 0.1]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); const fg = new THREE.ShapeGeometry(sh);
    for (const [id, x, y, deg] of I.fleches) add('arrow_' + id, x, y, fg, (GOD[id] || GOD.orbits).color, null, ((deg - 90) * Math.PI) / 180, 7);
    this.T.lanes.forEach((x, i) => add('lane' + i, x, 87.2, circ(0.95), this.th.accent, P.insert('icone', 'logo')));
    for (let k = 2; k <= 6; k++) add('mult' + k, 19.5 + (k - 2) * 2, I.mult, circ(0.78), '#ff9a1f', P.insert('texte', '×' + k), 0, 3.5);
    const n = 10; for (let k = 1; k <= n; k++) { const a = Math.PI / 2 - ((k - 0.5) / n) * TAU, [x, y] = I.etapes ? I.etapes(k) : [cx + Math.cos(a) * I.re, cy + Math.sin(a) * I.re]; add('etape' + k, x, y, circ(0.64), '#ffe08a', P.insert('texte', String(k)), 0, 3.2); }
    add('save', 23.5, 6.4, circ(1.25), '#7fe0ff', P.insert('icone', 'orbits'), 0, 6); add('extra', 38.5, 31, circ(0.75), '#5dffa8', P.insert('texte', '+1'), 0, 3.5);
    for (let k = 1; k <= 3; k++) add('sauv' + k, 21.4 + (k - 1) * 2.1, 3.4, circ(0.72), this.th.sauvetage.couleur, P.insert('icone', 'logo'), 0, 3);      // sauvetages en réserve
    for (const [id, x, y, col, txt, q = 0.8] of I.sup || []) add(id, x, y, circ(q), col, P.insert('texte', txt), 0, 4);
  }

  // ── films : { nom: [[durée, pos0, pos1, regard0, regard1, champ], …] } en repère de table ──
  films() {
    const e = (a, b, u) => v3(...a.map((x, i) => x + (b[i] - x) * pas(u))), F = {};
    for (const [n, L] of Object.entries(this.D.films)) F[n] = { plans: L.map(([d, a, b, l0, l1, fov]) => ({ d, cam: (u) => ({ pos: e(a, b, u), look: e(l0, l1, u), fov }) })) };
    const d = this.T.disc; if (d) F.manege = { plans: [{ d: 2.6, cam: (u) => { const a = -1.9 + u * 0.7, r = 22 - 6 * pas(u); return { pos: v3(d.x + Math.cos(a) * r, d.y + Math.sin(a) * r, 16 - 5 * u), look: v3(d.x, d.y, 1.5), fov: 44 }; } }, { d: 3.4, cam: () => { const a = this.manege.a - 0.9; return { pos: v3(d.x + Math.cos(a) * 9.5, d.y + Math.sin(a) * 9.5, 6.4), look: v3(d.x + Math.cos(a + 0.9) * 1.4, d.y + Math.sin(a + 0.9) * 1.4, 1.8), fov: 50 }; } }, { d: 1.8, cam: (u) => ({ pos: e([d.x + 4, d.y - 26, 17], [d.x, d.y - 32, 30], u), look: v3(d.x, d.y, 1), fov: 46 }) }] };
    return F;
  }

  // la bille joue sur une petite table à part : la caméra s'y installe
  gamePose() { const M = this.T.mini, B = this.world.balls.filter((b) => b.state !== 'gone'); if (M && B.length && B.every((b) => b.x > M.x0 - 1) && this.game.state === 'play') { const f = this.camera.aspect < 1.25 ? Math.min(1.7, 1.1 / this.camera.aspect) : 1; return { pos: v3(80, 60 - 50 * f, 50 * f), look: v3(80, 58, 0), fov: 44 }; } return super.gamePose(); }
  cinePose(dt) { const c = this.cine; if (c && c.kind === 'voyage' && this.game.state === 'play' && !this.projo.f) return cineVoyage(this, c, dt);
    const r = super.cinePose(dt); if (r && c && c.kind === 'sky' && c.ball && c.ball.state === 'sky') { const m = this.balls.get(c.ball.id); if (m) { const v = v3(26, 60, 0).sub(m.position); v.y = 0; v.normalize(); r.pos = m.position.clone().addScaledVector(v, 15); r.pos.y = Math.max(m.position.y + 9, 17); r.look = m.position.clone(); r.fov = 56; c.pos = r.pos.clone(); c.look = r.look.clone(); } }
    return r;
  }

  fx(name, d = {}) {
    // la bille est prise (trompe, crocodile, canon) ou file sous le plateau : la caméra se penche dessus
    if (d.ball && ['trompe', 'croco', 'charge', 'portalIn', 'navette'].includes(name) && (d.ball.state === 'held' || d.ball.state === 'under') && !(this.th.id === 'fete')) this.startCine('gros', { ball: d.ball, dur: 6, maxW: name === 'charge' ? 0.45 : 0.8 });
    if (effets(this, name, d)) return;
    const D = this.D, A = this.th.accent, cb = this.cartoon, w = this.th.mots, R = D.roles, col = this.th.moment.couleur;
    switch (name) {
      case 'rangee': for (const id of d.ids || []) { const o = this.dropObjs[id]; if (o) this.ring(o.x, o.y, GOD.drops.color, 5, 0.6); } this.reagir(R.rangee); return;
      case 'shot': {
        const c = (GOD[d.god] || GOD.orbits).color, r = this.rampObjs[d.id]; if (r) r.hit = 1; const rp = this.T.ramps.find((q) => q.id === d.id), [x, y] = rp ? [rp.pts[0][0], rp.pts[0][1] + 3] : [d.id === 'orbitL' ? 2.75 : 44.25, 66];
        this.sparks(x, y, 3, c, 22, 15, 12); this.ring(x, y, c, 7, 0.5); this.flashLight(x < 23 ? 'gauche' : 'droite', 1, c); this.reagir(R.tir, 0.7); this.elan = 3; if (d.film) this.film(d.id === 'rampB' ? 'rampB' : 'rampA'); return;
      }
      case 'scoop': { const s = this.T.scoop; this.scoopObj.hit = 1; cb.burst(w.scoop, A, s.x, s.y, 6, 6); cb.puff(s.x, s.y, 1, 7, '#fff0dc', 5); this.startCine('trou', { dur: 2.6 }); this.reagir(R.trou); return; }
      case 'momentStart': this.lampShow(col, 1.6); this.wave(); this.reagir(null, 1); this.globalFlash(A, 0.25); this.film('moment'); return;
      case 'momentStep': this.coup = 0.9; this.ring(this.D.inserts.centre[0], this.D.inserts.centre[1], col, 12, 0.6); this.sparks(26, 108, 9, col, 26, 15, 10); this.reagir(R.etape, 1); return;
      case 'momentWin': this.fete = 9; if (d.film) this.film('victoire'); for (let i = 0; i < 12; i++) this.sparks(5 + Math.random() * 38, 30 + Math.random() * 60, 1 + Math.random() * 5, i % 2 ? col : GODS[i % 6].color, 16, 15, 13); this.wave(); this.shakeIt(0.8); this.lampShow('#ffffff', 2.4); cb.burst(w.big, col, 23.5, 62, 10, 13); this.reagir(null, 1.4); for (const n of Object.keys(this.gods.gods)) cb.stars(n, 3); return;
      case 'multiball': this.fete = 6; for (let i = 0; i < 10; i++) this.sparks(5 + Math.random() * 38, 30 + Math.random() * 60, 1 + Math.random() * 5, i % 2 ? A : GODS[i % 6].color, 16, 15, 13); this.globalFlash(A, 0.4); this.lampShow('#ffffff', 2.4); this.shakeIt(0.7); this.reagir(null, 1.3); if (!this.film('multi')) this.startCine('multiball', { dur: 5 }); return;
      case 'portalIn': case 'portalOut': { const s = name === 'portalOut' ? 1 : 0, o = this.trous && this.trous.find((q) => q.s === s); if (!o) return; o.hit = 1; this.ring(o.x, o.y, A, 7, 0.5); this.sparks(o.x, o.y, 1, A, 24, 13, 11); cb.puff(o.x, o.y, 0.6, 5, '#fff0dc', 4); if (!s) cb.burst(w.secret, A, o.x, o.y + 2, 6, 6); this.reagir(R.secret, 1); return; }
    }
    super.fx(name, d);
  }
  update(dt, noRender = false, realDt = dt) { this.fete = Math.max(0, this.fete - realDt); this.coup = Math.max(0, this.coup - realDt); this.elan = Math.max(0, (this.elan || 0) - realDt); super.update(dt, noRender, realDt); }
}
