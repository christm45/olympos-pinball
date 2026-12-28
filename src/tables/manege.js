// Manège du grenier : chevaux de bois au centre du plateau. En jeu, le chapiteau est replié et translucide pour
// ne rien cacher ; quand la bille monte à bord, il se déploie, s'illumine et tourne.
import * as THREE from 'three';
import { v3, tex } from '../render.js';
import { G, Modele, cheval } from './modeles.js';
import * as P from './peintures.js';

const TAU = Math.PI * 2, N = 6, lisse = (a, b, k) => a + (b - a) * Math.min(1, k), ROBES = ['#ff8fa8', '#8fd4ff', '#ffe08a', '#a8e8a0', '#d0b0ff', '#ffb880'];
export class Manege {
  constructor(vue) {
    const d = vue.T.disc, g = (this.g = new THREE.Group()), or = '#ffcf6a', cr = '#fff0d0', rg = '#d8455c'; this.v = vue; this.d = d; g.position.copy(v3(d.x, d.y)); vue.table.add(g); this.a = 0; this.ouv = 0; this.vit = 1; this.aBille = 0;
    // mât central à miroirs
    const m = new Modele(); m.a(G.c(0.42, 0.55, 8, 12), cr, [0, 4, 0]); for (let i = 0; i < 6; i++) m.a(G.t(0.5, 0.09, TAU, 16), i % 2 ? or : rg, [0, 1 + i * 1.25, 0], [Math.PI / 2, 0, 0]); this.mat = m.mesh(vue.vc); g.add(this.mat);
    // plateau des chevaux : barres torsadées, chevaux de bois teintés
    this.tournant = new THREE.Group(); g.add(this.tournant); const ba = new Modele(); for (let i = 0; i < N; i++) { const a = (i / N) * TAU; ba.a(G.c(0.07, 0.07, 5.6, 8), or, [Math.cos(a) * 3.1, 5, Math.sin(a) * 3.1]).a(G.s(0.16, 10, 8), cr, [Math.cos(a) * 3.1, 2.2, Math.sin(a) * 3.1]); } ba.a(G.t(3.1, 0.1, TAU, 48), or, [0, 7.7, 0], [Math.PI / 2, 0, 0]); this.barres = ba.mesh(vue.vc); this.tournant.add(this.barres);
    this.chevaux = new THREE.InstancedMesh(cheval().geo(), vue.vc, N); this.chevaux.castShadow = true; this.chevaux.frustumCulled = false; ROBES.forEach((c, i) => this.chevaux.setColorAt(i, new THREE.Color(c))); this.tournant.add(this.chevaux);
    // chapiteau rayé, lambrequin, ampoules
    this.toit = new THREE.Group(); this.tournant.add(this.toit); const t = tex(P.manege()); this.toile = new THREE.MeshStandardMaterial({ map: t, color: '#8c8494', emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.05, transparent: true, opacity: 0.4, roughness: 0.6, side: THREE.DoubleSide });
    const cone = new THREE.ConeGeometry(4.7, 2.5, 48, 1, true), uv = cone.attributes.uv, p = cone.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 9.4, 0.5 + p.getZ(i) / 9.4); this.cone = new THREE.Mesh(cone, this.toile); this.cone.position.y = 1.25; this.cone.castShadow = true; const lam = new Modele(); for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; lam.a(G.c(0.62, 0.62, 0.1, 12), i % 2 ? rg : cr, [Math.cos(a) * 4.7, -0.18, Math.sin(a) * 4.7], [Math.PI / 2, 0, a + Math.PI / 2], [1, 1, 0.8]); } lam.a(G.t(4.7, 0.13, TAU, 48), or, [0, 0.05, 0], [Math.PI / 2, 0, 0]).a(G.s(0.4), or, [0, 2.7, 0]).a(G.n(0.22, 1.3, 10), rg, [0, 3.5, 0]); this.lam = lam.mesh(vue.vc); this.toit.add(this.cone, this.lam);
    this.amp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 8, 6), new THREE.MeshBasicMaterial(), 30); const o = (this.o = new THREE.Object3D()); this.c = new THREE.Color(); for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; o.position.set(Math.cos(a) * 4.78, 0.1, Math.sin(a) * 4.78); o.updateMatrix(); this.amp.setMatrixAt(i, o.matrix); this.amp.setColorAt(i, this.c.set('#ffd98a')); } this.amp.frustumCulled = false; this.toit.add(this.amp);
    // anneau au sol : « manège ouvert »
    this.anneau = new THREE.Mesh(new THREE.TorusGeometry(d.r + 0.35, 0.12, 8, 56).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd27a' })); this.anneau.position.y = 0.09; g.add(this.anneau);
  }
  maj(dt, t, jeu) {
    const bord = this.bille && this.bille.state === 'held', ouvert = this.v.world.disc.ouvert, eco = this.v.detailLevel || 0;
    this.ouv = lisse(this.ouv, bord ? 1 : 0, dt * (bord ? 1.6 : 4)); this.vit = lisse(this.vit, bord ? 1.7 : ouvert ? 1 : 0.35, dt * 1.2); this.a += dt * this.vit; this.tournant.rotation.y = this.a;
    // replié : bas et translucide ; déployé : haut et plein
    const k = this.ouv; this.toit.position.y = 5.2 + 3.1 * k; this.toile.opacity = 0.3 + 0.7 * k; this.toile.emissiveIntensity = 0.05 + 0.12 * k; this.mat.scale.y = this.barres.scale.y = 0.66 + 0.34 * k; const e = 0.2 + 0.09 * k; this.pool = null;
    for (let i = 0; i < N; i++) { const a = (i / N) * TAU, o = this.o; o.position.set(Math.cos(a) * 3.1, 2.5 + 0.5 * k + Math.sin(t * 2.4 + i * 2.1) * 0.45 * (0.5 + 0.5 * k), Math.sin(a) * 3.1); o.rotation.set(0, -a + Math.PI / 2, 0); o.scale.setScalar(e); o.updateMatrix(); this.chevaux.setMatrixAt(i, o.matrix); } this.chevaux.instanceMatrix.needsUpdate = true;
    if (this.v.frame % 3 === 0 && eco < 3) { for (let i = 0; i < 30; i++) this.amp.setColorAt(i, this.c.set(ROBES[i % 6]).multiplyScalar(0.35 + (0.3 + 2.2 * k) * Math.max(0, Math.sin(t * (4 + 6 * k) + i * 0.63)) + 0.5 * k)); this.amp.instanceColor.needsUpdate = true; }
    this.anneau.material.color.set('#ffd27a').multiplyScalar(ouvert ? 1.4 + Math.sin(t * 7) * 0.9 : 0.25);
    // la bille est assise entre deux chevaux et tourne avec eux
    this.aBille = this.a + (0.5 / N) * TAU; if (bord) { const b = this.bille, h = 1.4 + 1.7 * Math.min(1, k * 1.3) + Math.sin(t * 2.4) * 0.35 * k; (b.vue || (b.vue = new THREE.Vector3())).copy(this.g.position).add(new THREE.Vector3(Math.cos(this.aBille) * 3.1 * Math.min(1, k * 1.4), h, -Math.sin(this.aBille) * 3.1 * Math.min(1, k * 1.4))); if (Math.random() < dt * 30) this.v.emit(b.vue, this.c.set(ROBES[Math.floor(Math.random() * 6)]), new THREE.Vector3((Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3), 0.9, 2, 1.8); } else if (this.bille) { this.bille.vue = null; this.bille = null; }
  }
}
