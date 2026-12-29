// Règles propres à chaque monde. Le tronc commun (quêtes, multibille, bonus) vient de JeuTheme ; ici, ce qui fait
// qu'une table ne se joue pas comme une autre : moulin et troupeau, trompe et crocodile, canon et galion, Lune.
import { fmt } from '../../game.js';
import { JeuTheme, retourDeblocage } from '../jeu.js';

export class JeuMonde extends JeuTheme {
  resetGame() { this.momentK = 0; this.railDans = 1; this.railN = 0; this.railK = 0; this.tenues = []; super.resetGame(); this.debutMonde(); }
  debutMonde() {}
  update(dt) { this.monde(dt); super.update(dt); }
  monde() {}
  peutPrendre() { return this.state === 'play' && !this.tilted; }
  prise(id) { return this.w.prises.find((p) => p.id === id); }
  gain(p, a, b = fmt(p * this.level), o = {}) { this.add(p); this.msg(a, b, { dur: 1.3, ...o }); }
  // un mode différent à chaque visite du trou
  startMoment() { this.th.moment = this.th.moments[this.momentK++ % this.th.moments.length]; super.startMoment(); this.moment.id = this.th.moment.id; this.debutMode(this.moment.id); }
  debutMode() {}
  mode(id) { return !!this.moment && this.moment.id === id; }
  // bille tenue puis rendue au-dessus d'un couloir de retour
  rendre(b, delai, fx) { this.after(delai, () => { if (b.state !== 'held') return; const p = retourDeblocage(); b.noPriseUntil = this.w.time + 2.5; this.w.hop(b, p[0], p[1], 12, 1.2); if (fx) { this.fx(fx, { ball: b, x: b.x, y: b.y }); this.sfx('kickback', { id: 'kbL' }); } }); }

  // ── grands rails hors de la table : chacun s'allume tous les deux grands tirs ──
  shot(id) { super.shot(id); this.compterRail(); }
  compterRail() {
    const R = this.w.rails, libre = R.filter((r) => !this.w.divert[r.from]); if (!libre.length || this.mbActive || --this.railDans > 0) return;
    this.railDans = 2; const r = libre[this.railK++ % libre.length], x = this.th.textes; this.w.divert[r.from] = r; this.after(1.2, () => { if (this.w.divert[r.from]) { this.msg(x[r.id] || x.rail, 'RAIL OUVERT', { dur: 2, style: 'flash' }); this.sfx('mult'); } });
  }
  fermerRails() { for (const r of this.w.rails) this.w.divert[r.from] = null; this.railDans = 1; }
  resetBall() { super.resetBall(); this.fermerRails(); }
  startMultiball() { this.fermerRails(); super.startMultiball(); }
  on_skyEnter(e) { const r = this.w.rails.find((q) => q.id === e.id), x = this.th.textes; this.railN++; this.sfx('rail', { id: e.id }); if (!this.tilted) { this.shot2(r.from); this.title(x[r.id] || x.rail, x.railSous, this.th.accent, { big: true }); } this.fx('railEntre', e); }
  // le tir de rampe compte normalement, sans film (la caméra suit déjà la bille)
  shot2(id) { this.dernierFilm = this.time; super.shot(id); }
  on_skySun(e) { const v = 200000 * this.railN; this.gain(v, this.th.textes.railHaut, undefined, { style: 'flash', dur: 1.8 }); this.sfx('skill'); this.fx('railSommet', e); }
  on_skyDone(e) { this.add(150000); this.saveUntil = Math.max(this.saveUntil, this.time + 6); this.sfx('land'); this.fx('railFin', e); }
  lamp(id) {
    if (this.state === 'play') { if (id.startsWith('sp_rail_')) return this.w.divert[id.slice(8)] ? 3 : 0; if (id.startsWith('sp_')) return this.lampeMonde(id.slice(3)); if (id.startsWith('etape')) { const m = this.moment, k = (Number(id.slice(5)) / 10) * (m ? m.but : 1); return m ? (m.n >= k - 1e-6 ? 1 : m.n >= k - m.but / 10 - 1e-6 ? 3 : 0) : 0; } }
    return super.lamp(id);
  }
  lampeMonde() { return 0; }
}

// ───────── La Folle Ferme : quatre saisons, moulin, troupeau ─────────
export class JeuFerme extends JeuMonde {
  debutMonde() { this.saison = 0; this.troupeau = 0; this.plein = 6; for (const m of this.w.mobiles) m.actif = true; }
  monde(dt) { const h = this.w.helices[0], base = this.mode('ete') ? 2.4 : 1; h.vit += (base - h.vit) * Math.min(1, dt * 0.35); }
  debutMode(id) { this.saison = ['printemps', 'ete', 'automne', 'hiver'].indexOf(id); this.fx('saison', { n: this.saison }); for (const m of this.w.mobiles) if (!m.actif) this.retour(m, 0.2); }
  retour(m, d = 7) { this.after(d, () => { if (this.w.balls.some((b) => Math.hypot(b.x - m.x, b.y - m.y) < 4)) return this.retour(m, 0.6); m.actif = true; this.fx('retourMouton', { id: m.id, x: m.x, y: m.y }); }); }
  on_helice(e) { const h = this.w.helices[0]; h.vit = Math.min(3.4, h.vit + 0.5); this.sfx('helice', e); this.fx('helice', e); if (this.tilted) return; this.add(6000); this.progress('bumpers', 1); this.tickMoment('moulin'); }
  on_mobile(e) {
    const m = this.w.mobiles.find((q) => q.id === e.id); m.actif = false; this.retour(m, this.mode('automne') ? 4 : 7);
    this.troupeau++; this.sfx('mouton', { n: this.troupeau }); this.fx('mouton', { ...e, n: this.troupeau }); if (this.tilted) return;
    this.tickMoment('mouton'); const k = this.troupeau % this.plein;
    if (k) { this.gain(30000, `MOUTON RENTRÉ ${k}/${this.plein}`); return; }
    this.gain(600000, 'TROUPEAU RENTRÉ', undefined, { dur: 2.4, style: 'flash' }); this.title('TROUPEAU RENTRÉ', 'LES SAUVETEURS SONT RALLUMÉS', '#ffffff'); this.sfx('skill'); this.fx('troupeau'); for (const q of this.w.kickbacks) q.lit = true;
  }
  lampeMonde(id) { return id === 'moulin' ? (this.mode('ete') ? 3 : 1) : id.startsWith('mouton') ? (this.troupeau % this.plein >= Number(id.slice(6)) ? 1 : 0) : 0; }
}

// ───────── Zoo en Folie : la trompe lance, le crocodile avale ─────────
export class JeuZoo extends JeuMonde {
  debutMonde() { this.repas = 0; this.lances = 0; this.gueule = 0; this.gueuleT = 0; }
  // la gueule s'ouvre et se ferme ; elle reste ouverte juste après un lancer de trompe
  monde(dt) {
    this.gueuleT += dt; const cycle = this.gueuleT % 5.2, on = this.time < (this.gueuleLongue || 0) || this.mode('repas') || cycle < 3, c = this.prise('croco');
    c.on = on && this.peutPrendre(); this.gueule += ((on ? 1 : 0) - this.gueule) * Math.min(1, dt * 7); this.prise('trompe').on = this.peutPrendre();
  }
  on_prise(e) {
    const b = e.ball; this.add(40000);
    if (e.id === 'trompe') {
      this.lances++; this.sfx('trompe'); this.fx('trompe', { ball: b }); this.msg('PRISE PAR LA TROMPE', 'FLIPPER DU HAUT !', { dur: 1.6, style: 'flash' }); this.progress('bumpers', 1); this.tickMoment('trompe');
      this.after(1.25, () => { if (b.state !== 'held') return; b.noPriseUntil = this.w.time + 3; this.gueuleLongue = this.time + 6; this.w.hop(b, 36.6, 67, 15, 1.05, [10, -25]); this.sfx('lancer'); this.fx('lancer', { ball: b }); }); return;
    }
    this.repas++; const v = 200000 * Math.min(5, this.repas); this.sfx('croco'); this.fx('croco', { ball: b }); this.gain(v, ['MIAM !', 'ENCORE !', 'BURP !'][this.repas % 3], undefined, { style: 'flash', dur: 1.8 }); this.tickMoment('croco');
    if (this.repas % 3 === 0) { this.title('CROCO REPU', 'BONUS × ' + (this.bonusMult = Math.min(6, this.bonusMult + 1)), '#8aff6a'); this.sfx('skill'); for (const q of this.w.kickbacks) q.lit = true; }
    this.rendre(b, 1.6, 'rot');
  }
  lampeMonde(id) { return id === 'croco' ? (this.prise('croco').on ? 3 : 0) : id === 'trompe' ? 2 : id.startsWith('repas') ? (this.repas % 3 >= Number(id.slice(5)) ? 1 : 0) : 0; }
}

// ───────── Cap Corail : canon à viser soi-même, galion à couler, marées ─────────
export class JeuCaraibes extends JeuMonde {
  debutMonde() { this.coque = 0; this.solide = 5; this.coules = 0; this.canon = null; this.coup = 0; for (const m of this.w.mobiles) m.actif = true; }
  resetBall() { super.resetBall(); this.canon = null; }
  angle() { return this.canon ? ((74 + 15 * Math.sin(this.canon.t * 1.7)) * Math.PI) / 180 : 1.3; }
  monde(dt) {
    const p = this.prise('canon'); p.on = this.peutPrendre() && !this.canon && this.time > this.coup;
    const z = this.w.zones[0], f = this.mode('tempete') ? 125 : 52; z.ax = Math.sin(this.time * 0.42) * f; this.maree = z.ax / 125;
    const c = this.canon; if (c) { if (c.b.state !== 'held') this.canon = null; else { c.t += dt; if (c.t > 5 || this.tilted) this.feu(); } }
  }
  flipper(side, down) { if (down && this.canon && this.canon.t > 0.45 && this.state === 'play') this.feu(); super.flipper(side, down); }
  on_prise(e) { this.canon = { b: e.ball, t: 0 }; this.add(30000); this.sfx('charge'); this.fx('charge', e); this.msg('CANON CHARGÉ', 'FLIPPER = FEU !', { dur: 4, style: 'flash' }); }
  feu() { const c = this.canon, a = this.angle(); this.canon = null; this.coup = this.time + 3; if (c.b.state !== 'held') return; const x = 8.6 + Math.cos(a) * 2.6, y = 46.5 + Math.sin(a) * 2.6; this.w.place(c.b, x, y, Math.cos(a) * 430, Math.sin(a) * 430); c.b.noPriseUntil = this.w.time + 3; this.sfx('canon'); this.fx('canon', { a, x, y, ball: c.b }); }
  on_mobile(e) {
    this.coque++; this.sfx('touche', e); this.fx('touche', { ...e, reste: this.solide - this.coque }); if (this.tilted) return;
    this.progress('bumpers', 1); this.tickMoment('navire');
    if (this.coque < this.solide) { this.gain(60000, 'GALION TOUCHÉ', `COQUE ${this.solide - this.coque}/${this.solide}`); return; }
    this.coules++; this.coque = 0; const v = 1000000 * this.coules; for (const m of this.w.mobiles) m.actif = false; this.solide = Math.min(9, 5 + this.coules);
    this.gain(v, 'GALION COULÉ', undefined, { dur: 2.6, style: 'flash' }); this.title('GALION COULÉ', fmt(v * this.level), '#ffd84a', { big: true }); this.sfx('coule'); this.fx('coule', e); for (const q of this.w.kickbacks) q.lit = true; this.remettre(11);
  }
  remettre(d) { this.after(d, () => { if (this.w.balls.some((b) => b.state === 'play' && b.y > 66 && b.y < 80 && b.x < 28)) return this.remettre(0.5); for (const m of this.w.mobiles) m.actif = true; this.fx('renfort'); this.msg('NOUVEAU GALION', 'À L’HORIZON', { dur: 1.6 }); }); }
  lampeMonde(id) { return id === 'canon' ? (this.canon ? 3 : this.prise('canon').on ? 2 : 0) : id.startsWith('coque') ? (this.solide - this.coque >= Number(id.slice(5)) ? 1 : 0) : 0; }
}

// ───────── Station Comète : ceinture d'astéroïdes, alunissage ─────────
export class JeuEspace extends JeuMonde {
  debutMonde() { this.casses = 0; this.ceintures = 0; this.roches = 0; this.surLune = false; this.plein = 3; this.fusee = false; this.vols = 0; for (const m of this.w.mobiles) m.actif = true; }
  monde() { const T = this.w.mini; this.surLune = this.w.balls.some((b) => b.state === 'play' && b.x > T.x0); if (this.surLune) this.chrono = (this.chrono || 0); }
  on_mobile(e) {
    if (e.id.startsWith('cratere')) { this.roches++; this.sfx('cratere', { n: this.roches }); this.fx('cratere', e); if (this.tilted) return; const v = 40000 * Math.min(8, 1 + (this.sejour = (this.sejour || 0) + 1)); this.gain(v, `ROCHE LUNAIRE ${this.sejour}`); this.tickMoment('lune'); this.progress('bumpers', 1); return; }
    const m = this.w.mobiles.find((q) => q.id === e.id); m.actif = false; this.casses++; this.sfx('asteroide'); this.fx('asteroide', e); if (!this.tilted) { this.gain(35000, 'ASTÉROÏDE BRISÉ'); this.progress('bumpers', 1); this.tickMoment('asteroide'); this.carburer(1); }
    const A = this.w.mobiles.filter((q) => q.id.startsWith('ast')); if (A.some((q) => q.actif)) return;
    this.ceintures++; if (!this.tilted) { this.gain(500000 * this.ceintures, 'CEINTURE NETTOYÉE', undefined, { dur: 2.2, style: 'flash' }); this.sfx('skill'); for (const q of this.w.kickbacks) q.lit = true; } this.ceinture(A, this.mode('ceinture') ? 1.5 : 4);
  }
  // la fusée : astéroïdes et antennes remplissent le réservoir ; plein, le sas y embarque la bille pour la Lune
  carburer(n) { if (this.fusee || this.tilted) return; this.plein = Math.min(6, this.plein + n); if (this.plein < 6) return; this.fusee = true; this.after(1.2, () => { this.msg('FUSÉE PRÊTE', 'VISE LE SAS', { dur: 2.4, style: 'flash' }); this.title('FUSÉE PRÊTE', 'VISE LE SAS POUR EMBARQUER', '#ffb03a'); this.sfx('skill'); }); }
  on_standup(e) { super.on_standup(e); this.carburer(0.5); }
  on_drop(e) { super.on_drop(e); this.carburer(0.5); }
  on_scoop(e) { if (this.fusee && !this.tilted && !this.mbActive && !this.mbReady && !this.extraLit && !this.moment && this.w.balls.length === 1) this.decollage(e.ball); else super.on_scoop(e); }
  decollage(b) {
    this.fusee = false; this.plein = 0; this.vols++; this.sfx('scoop'); this.add(100000); this.progress('scoop', 1); this.msg('EMBARQUEMENT', 'ATTACHE TA CEINTURE', { dur: 1.3, style: 'flash' }); this.fx('fusee', { ball: b });
    [3, 2, 1].forEach((n, i) => this.after(1.4 + i * 0.7, () => { this.msg(String(n), 'DÉCOLLAGE IMMINENT', { dur: 0.65, style: 'flash' }); this.sfx('compte', { n }); }));
    this.after(3.5, () => { const v = 750000 * this.vols; this.gain(v, 'DÉCOLLAGE', undefined, { dur: 2.6, style: 'flash' }); this.sfx('fusee'); });
    this.after(9, () => { if (b.state !== 'held') return; b.vue = null; b.x = 80; b.y = 79; b.h = 9; this.w.hop(b, 80, 74.4, 2, 0.6); this.sejour = 0; this.saveUntil = Math.max(this.saveUntil, this.time + 9); this.fx('alunir', { ball: b }); this.title('ALUNISSAGE', 'RAMASSE LES ROCHES', '#6a9aff'); });
  }
  ceinture(A, d) { this.after(d, () => { if (this.w.balls.some((b) => b.state === 'play' && Math.hypot(b.x - 23.5, b.y - 75) < 12)) { if ((this.essais = (this.essais || 0) + 1) < 12) return this.ceinture(A, 0.4); } this.essais = 0; for (const q of A) if (!this.w.balls.some((b) => Math.hypot(b.x - q.x, b.y - q.y) < 2.6)) q.actif = true; if (!A.some((q) => q.actif)) return this.ceinture(A, 0.4); this.fx('ceinture'); }); }
  on_bumper(e) { this.sfx('bumper', { id: e.id }); this.fx('bumper', e); if (this.tilted) return; this.add(8000); this.stats.bumpers++; this.tickMoment('bumper'); }
  on_skyDone(e) { super.on_skyDone(e); this.sejour = 0; this.fx('alunir', e); if (!this.tilted) { this.title('ALUNISSAGE', 'RAMASSE LES ROCHES', '#6a9aff'); this.sfx('skill'); } }
  // la bille quitte la Lune : la navette la ramène au-dessus d'un couloir de retour
  on_miniSortie(e) { const b = e.ball, n = this.sejour || 0; this.sfx('navette'); this.fx('navette', { ball: b }); if (!this.tilted && n) this.gain(n * 60000, `${n} ROCHES RAPPORTÉES`, undefined, { dur: 2.2, style: 'flash' }); this.after(1, () => { if (b.state !== 'held') return; const p = retourDeblocage(); this.w.hop(b, p[0], p[1], 20, 1.9); this.saveUntil = Math.max(this.saveUntil, this.time + 6); this.fx('retourLune', { ball: b }); }); }
  lampeMonde(id) { return id === 'fusee' ? (this.fusee ? 3 : 0) : id.startsWith('plein') ? (this.plein >= Number(id.slice(5)) ? 1 : 0) : id.startsWith('ast') ? (this.w.mobiles.find((m) => m.id === id).actif ? 0 : 1) : 0; }
}

// ───────── Nuit foraine : marteau à frapper au bon moment, grande roue, autos tamponneuses ─────────
export class JeuFete extends JeuMonde {
  debutMonde() { this.chocs = 0; this.tours = 0; this.marteau = null; this.repos = 0; this.cloches = 0; }
  resetBall() { super.resetBall(); this.marteau = null; }
  force() { return this.marteau ? 0.5 - 0.5 * Math.cos(this.marteau.t * 3.1) : 0; }
  monde(dt) {
    const pr = this.peutPrendre(); this.prise('marteau').on = pr && !this.marteau && this.time > this.repos; this.prise('roue').on = pr && this.time > (this.roueLibre || 0);
    const vite = this.mode('autos') ? 1.8 : 1; for (const m of this.w.mobiles) m.vit += (vite - m.vit) * Math.min(1, dt * 0.8);
    const c = this.marteau; if (c && !c.tape) { if (c.b.state !== 'held') this.marteau = null; else { c.t += dt; if (c.t > 6 || this.tilted) this.frapper(); } }
  }
  flipper(side, down) { if (down && this.marteau && !this.marteau.tape && this.marteau.t > 0.4 && this.state === 'play') this.frapper(); super.flipper(side, down); }
  on_prise(e) {
    const b = e.ball; this.add(30000);
    if (e.id === 'marteau') { this.marteau = { b, t: 0 }; this.sfx('charge'); this.fx('charge', e); this.msg('COUP DE MARTEAU', 'FLIPPER QUAND C’EST HAUT', { dur: 5, style: 'flash' }); return; }
    this.tours++; this.roueLibre = this.time + 9; this.sfx('roue'); this.fx('roue', { ball: b }); this.gain(150000 * Math.min(6, this.tours), 'GRANDE ROUE', undefined, { dur: 2.6, style: 'flash' }); this.tickMoment('roue');
    this.after(4.6, () => { if (b.state !== 'held') return; b.vue = null; b.noPriseUntil = this.w.time + 2; const p = retourDeblocage(); this.w.hop(b, p[0], p[1], 14, 1.2); this.fx('finRoue', { ball: b }); });
  }
  frapper() {
    const c = this.marteau, f = this.force(), n = Math.round(f * 100); c.tape = f; this.sfx('coup', { f }); this.fx('coup', { f }); const cloche = f > 0.9;
    this.after(0.75, () => { if (this.tilted) return; if (cloche) { this.cloches++; const v = 750000 * this.cloches; this.gain(v, 'DING ! LA CLOCHE', undefined, { dur: 2.2, style: 'flash' }); this.title('TOUT EN HAUT', fmt(v * this.level), '#ffe04a', { big: true }); this.sfx('cloche'); this.fx('cloche'); } else this.gain(Math.round(f * 40) * 5000, f > 0.6 ? 'PAS LOIN !' : 'PETITE FORCE', `${n} %`); this.tickMoment(cloche ? 'cloche' : 'marteau'); });
    this.after(1.7, () => { this.marteau = null; this.repos = this.time + 4; if (c.b.state !== 'held') return; c.b.noPriseUntil = this.w.time + 3; const g = (this.sortieM = !this.sortieM) ? 1 : -1; this.w.eject(c.b, g * 95, -80); this.sfx('kick'); });
  }
  on_mobile(e) { this.chocs++; this.sfx('auto', { n: this.chocs }); this.fx('auto', e); if (this.tilted) return; this.add(9000); this.progress('bumpers', 1); this.tickMoment('auto'); if (this.chocs % 15 === 0) { this.gain(300000, 'CARAMBOLAGE', undefined, { dur: 1.8, style: 'flash' }); this.fx('carambolage', e); } }
  lampeMonde(id) { return id === 'marteau' ? (this.prise('marteau').on ? 2 : this.marteau ? 3 : 0) : id === 'roue' ? (this.prise('roue').on ? 2 : 0) : 0; }
}

export const JEUX = { fete: JeuFete,  ferme: JeuFerme, zoo: JeuZoo, caraibes: JeuCaraibes, espace: JeuEspace };
export const creerJeu = (w, T, hooks, th) => new (JEUX[th.id] || JeuTheme)(w, T, hooks, th);
