// Cinématiques des tables à thème. Pendant un film le plateau est figé : aucune bille ne peut être perdue.
// Un film = une allure (vit) et des plans { d: durée, cam: (u, t) => { pos, look, fov } } en repère de table.
import * as THREE from 'three';
import { v3 } from '../render.js';

const pas = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const entre = (a, b, u) => v3(...a.map((x, i) => x + (b[i] - x) * pas(u)));

export function filmsMesa(C) {
  const T = C.grand, M = C.M, p = new THREE.Vector3(), d = new THREE.Vector3(), z = new THREE.Vector3();
  // point du circuit : ds devant le peloton, l à droite, h au-dessus
  const pt = (s, l = 0, h = 0) => { T.a(s, p, d); z.set(-d.z, 0, d.x).normalize(); return p.clone().addScaledVector(z, l).add(new THREE.Vector3(0, h, 0)); };
  const suivre = (rec, l, h, av, fov, vire = 0) => (u) => ({ pos: pt(C.gs - rec, l + vire * pas(u), h), look: pt(C.gs + av, 0, 1.2), fov });
  const fixe = (a, b, fov, h = 1.5) => (u) => ({ pos: entre(a, b, u), look: pt(C.gs + 1, 0, h), fov });
  const rampe = (t, t0, dur, v) => v * pas((t - t0) / dur);
  return {
    // grille de départ, feux, looping
    depart: { s0: M.depart, grille: true, feux: (t) => (t < 4.2 ? Math.min(4, 1 + Math.floor(t)) : t < 6.4 ? 5 : 0), vit: (t) => rampe(t, 4.3, 2.4, 62) * (t > 7.4 && t < 10.6 ? 0.72 : 1), plans: [
      { d: 2.4, cam: (u) => ({ pos: pt(M.depart + 17 - 5 * u, -5 + 2 * u, 1.6 + 1.2 * u), look: pt(M.depart - 6, 0, 1.4), fov: 38 }) },
      { d: 1.8, cam: (u) => ({ pos: pt(M.depart - 40 + 4 * u, 1, 8 - u), look: pt(M.depart + 12, 0, 5), fov: 34 }) },
      { d: 2.2, cam: (u) => ({ pos: pt(M.depart + 30 + 5 * u, -7.5, 4.2 + u), look: pt(C.gs - 4, -1, 1), fov: 44 }) },
      { d: 5.2, cam: fixe([-84, 34, 12], [-80, 74, 20], 50, 0) }, { d: 3.4, cam: suivre(16, 1, 5, 12, 58, 2) }] },
    looping: { s0: M.boucle - 160, vit: (t) => (t > 2.6 && t < 6.2 ? 40 : 58), plans: [{ d: 2.8, cam: suivre(14, 2, 4, 14, 60, -4) }, { d: 3.8, cam: fixe([-78, 30, -4], [-72, 66, 14], 52, 0) }, { d: 3, cam: (u) => ({ pos: pt(C.gs + 20, 6 - 12 * u, 2.4 + 2 * u), look: pt(C.gs - 4, 0, 1.6), fov: 42 }) }] },
    canyon: { s0: M.saut - 165, feu: [28, 176, 40, 60], vit: (t) => (t > 2.8 && t < 6.2 ? 30 : 56), plans: [{ d: 2.7, cam: suivre(13, -4, 3.6, 16, 62, 6) }, { d: 3.6, cam: fixe([10, 194, 24], [34, 194, 26], 58, 0) }, { d: 3.4, cam: fixe([150, 160, 44], [146, 84, 38], 46) }] },
    // peloton lancé dans le tunnel, puis survol de toute la ville
    meute: { s0: M.tunnel - 34, feu: [26, 60, 34, 90], vit: () => 54, plans: [{ d: 3.6, cam: suivre(12, 0, 4.2, 18, 66, 3) }, { d: 2.6, cam: fixe([16, -76, -3], [2, -78, 2], 52) }, { d: 4.4, cam: (u) => ({ pos: entre([128, -46, 26], [40, -92, 66], u), look: entre([70, 10, 0], [26, 56, 4], u), fov: 50 }) }] },
    // arrivée victorieuse et tour d'honneur autour de Zaz
    victoire: { s0: M.depart - 238 + T.len, feu: [-40, 20, 16, 46], vit: (t) => 58 * (1 - pas((t - 3.4) / 2.6)), plans: [{ d: 2.4, cam: suivre(14, 5, 5, 12, 58, -8) }, { d: 2.4, cam: (u) => ({ pos: pt(M.depart + 48, -5.5, 3 + 2 * u), look: pt(C.gs, 0, 2), fov: 42 }) }, { d: 4.6, cam: (u, t) => { const a = 0.6 + u * 2.6, c = pt(C.gs, 0, 1.6); return { pos: c.clone().add(new THREE.Vector3(Math.cos(a) * 14, 3.4 + u * 4, Math.sin(a) * 14)), look: c, fov: 46 }; } }] },
  };
}

export function filmsGrenier(vue) {
  const X = 23.5, Y = 39, tour = (r, h, a) => v3(X + Math.cos(a) * r, Y + Math.sin(a) * r, h);
  return {
    // le manège : la nuit s'allume, tour à cheval derrière la bille, vue d'en bas sous le chapiteau
    manege: { plans: [
      { d: 2.8, cam: (u) => ({ pos: tour(26 - 8 * pas(u), 20 - 8 * u, -1.9 + u * 0.7), look: v3(X, Y, 4.6), fov: 46 }) },
      { d: 4.4, cam: () => { const a = vue.manege.aBille; return { pos: tour(8.6, 6.4, a - 0.85), look: tour(2.6, 4.2, a + 0.12), fov: 54 }; } },
      { d: 3.6, cam: (u) => ({ pos: tour(12.5, 1.6 + 1.6 * u, -2.5 + u * 1.5), look: v3(X, Y, 5.4), fov: 56 }) },
      { d: 2.4, cam: (u) => ({ pos: entre([X + 6, 8, 20], [X, 0, 34], u), look: v3(X, Y, 3), fov: 46 }) }] },
    // la pendule, le train, le cheval à bascule
    // le petit train vu de sa locomotive ; le cerf-volant devant la lune
    train: { plans: [{ d: 3.2, cam: (u) => { const l = vue.ovale(vue.tour, new THREE.Vector3()); return { pos: l.clone().add(new THREE.Vector3(5 - u * 6, 19 - u * 2, 15)), look: l.setY(1.6), fov: 46 }; /* au-dessus des livres : au ras du sol, elle les traversait selon la place du train */ } }, { d: 2.6, cam: (u) => ({ pos: entre([10, 92, 15], [30, 94, 13], u), look: vue.ovale(vue.tour - 0.3, new THREE.Vector3()).setY(1.5), fov: 44 }) }] },
    cerf: { plans: [{ d: 3, cam: (u) => ({ pos: entre([24, 96, 13], [18, 102, 17], u), look: vue.kite.position.clone(), fov: 46 }) }, { d: 2.6, cam: (u) => ({ pos: entre([2, 92, 16], [24, 88, 22], u), look: entre([14, 120, 18], [26, 120, 15], u), fov: 48 }) }] },
    horloge: { plans: [{ d: 3.4, cam: (u) => ({ pos: entre([20, 92, 20], [25, 100, 17], u), look: v3(26, 118.5, 13.5), fov: 46 }) }, { d: 3.4, cam: (u) => ({ pos: entre([2, 102, 6], [16, 104, 9], u), look: entre([14, 118, 2], [40, 118, 4], u), fov: 48 }) }] },
    recre: { plans: [{ d: 3, cam: (u) => ({ pos: entre([30, -4, 20], [24, 34, 13], u), look: entre([25, 40, 1], [24, 74, 3], u), fov: 50 }) }, { d: 3.4, cam: (u) => ({ pos: entre([52, 40, 20], [44, 84, 26], u), look: entre([30, 60, 3], [26, 118, 14], u), fov: 50 }) }] },
  };
}

// lecteur commun : fige le jeu, enchaîne les plans (coupes franches), puis rend la main en douceur
export class Projecteur {
  constructor(vue, films) { this.v = vue; this.films = films; this.f = null; this.rep = 0; this.dernier = -99; }
  // rend vrai si le film démarre
  lancer(nom, o = {}) { const v = this.v, F = this.films[nom]; if (!F || this.f || v.camMode === 2 || v.game.state !== 'play' || v.muet) return false; this.f = { ...F, nom, t: 0, i: 0, ti: 0, neuf: true, ...o }; this.dernier = v.game.time; v.cine = null; v.coupe(); if (F.s0 !== undefined) { v.course.film = { bille: true, feu: F.feu, grille: F.grille }; v.course.gs = F.s0; v.course.gv = F.vit(0); } if (o.debut) o.debut(); return true; }
  passer() { if (this.f && this.f.t > 1) this.finir(); }
  finir() {
    const v = this.v, f = this.f; if (!f) return; this.f = null; this.rep = 0.0001; v.coupe();
    if (v.course) { v.course.film = null; v.course.feux = 0; } if (f.fin) f.fin(); if (v.game.apresFilm) v.game.apresFilm();
  }
  // partie quittée : le film s'arrête net, sans rien déclencher
  arreter() { this.f = null; this.rep = 0; this.dernier = -99; if (this.v.course) { this.v.course.film = null; this.v.course.feux = 0; } }
  // 0 pendant le film et le temps que l'œil retrouve le plateau, puis le temps redémarre progressivement
  temps() { if (this.f) return 0; if (!this.rep) return 1; if (this.rep < 1.3) return 0; const u = (this.rep - 1.3) / 1.7; return 0.22 + 0.78 * pas(u); }
  maj(dt) {
    if (this.rep) { this.rep += dt; if (this.rep > 3) this.rep = 0; } const f = this.f; if (!f) return;
    f.t += dt; f.ti += dt; if (f.vit) this.v.course.gv = f.vit(f.t); if (this.v.course) { this.v.course.gs += f.vit ? this.v.course.gv * dt : 0; this.v.course.feux = f.feux ? f.feux(f.t) : 0; }
    if (f.ti >= f.plans[f.i].d) { f.ti = 0; f.i++; f.neuf = true; if (f.i >= f.plans.length) this.finir(); }
  }
  camera() { const f = this.f; if (!f) return null; const P = f.plans[f.i], c = P.cam(f.ti / P.d, f.ti); if (f.neuf) { f.neuf = false; this.v.camPos = null; this.v.camera.fov = c.fov; this.v.camera.updateProjectionMatrix(); } return { ...c, w: 1, k: 14 }; }
}
