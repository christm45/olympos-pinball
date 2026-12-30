// Règles communes aux tables à thème : 6 quêtes, multibille, grande finale, et un « moment » propre à chaque
// table (course contre les rivaux, minuit au grenier). Les textes viennent du thème.
import { GODS, GOD } from '../table.js';
import { fmt } from '../game.js';

const BALLS = 3, SAVE = 12;

// Points de chute choisis par la table : toujours au-dessus d'un couloir de retour, jamais entre les palettes.
export const retourManege = (T, gauche) => [gauche ? 6.5 : 40.5, 25.5, 9, 1.1];
export const retourDeblocage = (rnd = Math.random) => [rnd() < 0.5 ? 6.5 : 40.5, 25.5, 9, 1];
// éjection du trou : visée sur une palette ; « alterne » : une fois à gauche, une fois à droite
export const ejection = (T, n, rnd = Math.random) => { const [x, y] = T.scoop.kick, b = T.scoop.bruit ?? 30; return [(T.scoop.alterne && n % 2 ? -x : x) + (rnd() - 0.5) * b, y]; };

export class JeuTheme {
  constructor(world, table, hooks, theme) {
    Object.assign(this, { w: world, t: table, hooks, th: theme });
    this.state = 'attract'; this.timers = []; this.time = 0; this.score = 0;
    this.high = Number(localStorage.getItem(`olympos.high.${theme.id}`) || 0);
    this.plungerPull = 0; this.plungerHeld = false;
    this.w.rescueHook = (b) => this.sauvetage(b);
    this.major = [...table.ramps.map((r) => r.id), 'orbitL', 'orbitR'];
    this.resetGame();
  }
  resetGame() {
    this.score = 0; this.ball = 1; this.extraBalls = 0; this.level = 1; this.rescues = 0;
    this.godProg = Object.fromEntries(GODS.map((g) => [g.id, 0])); this.godDone = Object.fromEntries(GODS.map((g) => [g.id, false]));
    this.godsCompleted = 0; this.mbReady = false; this.mbActive = false; this.ascension = false; this.finale = false; this.finales = 0; this.plungerHeld = false; this.plungerPull = 0;      // ascension : finale gagnée ; finale : en cours
    this.jackpotLit = {}; this.superLit = false; this.jackpots = 0; this.extraLit = false;
    this.moment = null; this.momentN = 0; this.rangees = 0; this.sauvetages = 0; this.palier = 0; this.sauves = 0; this.objectifs();
    this.resetBall();
  }
  // les quêtes s'allongent d'un niveau à l'autre
  objectifs() { for (const g of GODS) { g.goal0 ??= g.goal; g.goal = Math.ceil(g.goal0 * (1 + 0.6 * (this.level - 1))); } }
  resetBall() {
    this.w.liberer();
    if (this.w.disc) this.w.disc.ouvert = false; for (const p of this.w.portals) p.open = false; this.manegeDans = 1;
    this.sauveeCetteBalle = false; this.bonusMult = 1; this.lanesLit = this.t.lanes.map(() => false); this.standLit = this.t.standups.map(() => false);
    for (const d of this.t.drops) this.w.setDrop(d.id, true);
    this.saveUntil = 0; this.saveArmed = true; this.tilted = false; this.tiltMeter = 0; this.tiltWarned = 0;
    this.combo = 0; this.lastMajor = -10; this.skillLane = -1; this.skillUntil = 0; this.doubleUntil = 0;
    this.stats = { bumpers: 0, rampes: 0, orbites: 0, cibles: 0 }; this.pendingLaunches = 0; this.endingBall = false;
    for (const f of this.w.flippers) f.enabled = true;
    for (const k of this.w.kickbacks) k.lit = true;
    if (this.moment) this.endMoment(false);
  }
  after(s, fn) { this.timers.push({ at: this.time + s, fn }); }
  add(p) { if (!this.tilted && this.state === 'play') this.score += p * this.level * (this.time < this.doubleUntil ? 2 : 1); }
  sfx(n, o) { this.hooks.sfx(n, o); }
  fx(n, o) { this.hooks.fx(n, o); }
  msg(a, b = '', o = {}) { this.hooks.dmd.show(a, b, o); }
  title(text, sub, color = this.th.accent, o = {}) { this.fx('title', { text, sub, color, ...o }); }

  // ───────── partie ─────────
  start() {
    this.w.balls.length = 0; this.timers = []; this.resetGame(); this.state = 'play';
    this.msg(this.th.titre, this.th.accroche, { dur: 2.2, style: 'flash' }); this.sfx('start'); this.newBall();
  }
  newBall() {
    this.resetBall(); this.serve(); this.skillLane = Math.floor(Math.random() * this.t.lanes.length); this.skillUntil = Infinity;
    this.after(0.4, () => this.msg(`BALLE ${this.ball}`, 'VISE LE COULOIR', { dur: 2.5 }));
  }
  serve() { this.w.addBall(this.t.plunger.x, this.t.plunger.y + 1.36); }
  autoLaunch(delay = 0.5) {
    this.pendingLaunches++;
    const go = () => {
      if (this.w.ballsInShooter().length) { this.after(0.35, go); return; }
      this.serve(); this.after(0.45, () => { this.w.plunge(0.92 + Math.random() * 0.08); this.sfx('plunger', { power: 1 }); this.pendingLaunches--; });
    };
    this.after(delay, go);
  }
  ballsInPlay() { return this.w.balls.length + this.pendingLaunches; }

  flipper(side, down) {
    if (this.state !== 'play') return;
    const f = this.w.flippers[side === 'L' ? 0 : 1];
    if (f.pressed === down) return;
    for (const q of this.w.flippers) if (q.side === f.side) q.press(down);      // flippers du haut et de la mini-table compris
    if (this.tilted) return;
    this.sfx(down ? 'flipperUp' : 'flipperDown');
    if (!down) return;
    const L = this.lanesLit, n = L.length;
    this.lanesLit = L.map((_, i) => L[(i + (side === 'L' ? 1 : n - 1)) % n]);
    if (this.skillUntil > this.time && this.skillLane >= 0) this.skillLane = (this.skillLane + (side === 'L' ? n - 1 : 1)) % n;
  }
  plunger(down) {
    if (this.state !== 'play') return;
    if (down) this.fx('passer');      // la touche de lancement abrège une cinématique
    if (down) { this.plungerHeld = true; this.sfx('plungerPull'); } else if (this.plungerHeld) {
      this.plungerHeld = false; const p = this.plungerPull; this.plungerPull = 0;
      if (this.w.plunge(Math.max(0.15, p))) this.sfx('plunger', { power: p });
    }
  }
  nudge(dx, dy) {
    if (this.state !== 'play' || this.tilted) return;
    this.w.nudge(dx * 38, dy * 45); this.fx('shake', { x: dx, y: dy }); this.sfx('nudge');
    if (++this.tiltMeter > 3.3) {
      this.tilted = true; for (const f of this.w.flippers) f.enabled = false;
      this.msg('TILT', this.th.tilt, { dur: 4, style: 'flash' }); this.title('TILT', this.th.tilt, '#ff3020', { big: true }); this.sfx('tilt'); this.fx('tilt');
    } else if (this.tiltMeter > 2 && this.tiltWarned < this.time) { this.tiltWarned = this.time + 1.2; this.msg('ATTENTION', 'DOUCEMENT !', { dur: 1.2, style: 'flash' }); this.sfx('warning'); }
  }

  update(dt) {
    this.time += dt;
    if (this.timers.length) { const due = this.timers.filter((t) => t.at <= this.time); if (due.length) { this.timers = this.timers.filter((t) => t.at > this.time); for (const t of due) t.fn(); } }
    if (this.plungerHeld) this.plungerPull = Math.min(1, this.plungerPull + dt * 1.1);
    this.tiltMeter = Math.max(0, this.tiltMeter - dt * 0.55);
    if (this.skillUntil !== Infinity && this.time > this.skillUntil) this.skillLane = -1;
    // le chrono du moment s'arrête pendant que la bille est dans le trou
    if (this.moment) { if (!this.w.balls.some((b) => b.state === 'held')) this.moment.left -= dt; if (this.moment.left <= 0 || this.tilted) this.endMoment(false); }
    for (const e of this.w.takeEvents()) { const fn = this['on_' + e.type]; if (fn) fn.call(this, e); }
    this.paliers(); this.debloquer();
  }
  // ───────── sauvetages gagnés : toutes les deux quêtes et à chaque palier de points (3 en réserve au plus) ─────────
  seuil() { return 3000000 * 3.4 ** this.palier; }
  paliers() { if (this.state !== 'play' || this.tilted) return; let k = 0; while (this.score >= this.seuil()) { this.palier++; k = 1; } if (k) this.gagnerSauvetage('PALIER DE POINTS'); }
  gagnerSauvetage(pourquoi) {
    if (this.sauvetages >= 3) { this.add(500000); return; }
    this.sauvetages++; const s = this.th.sauvetage; this.after(1.4, () => { if (this.state !== 'play') return; this.msg('SAUVETAGE GAGNÉ', s.qui, { dur: 2.2, style: 'flash' }); this.title('SAUVETAGE GAGNÉ', `${pourquoi} · ${s.qui}`, '#8affc0'); this.sfx('extraBall'); this.fx('sauvetageGagne', { n: this.sauvetages }); });
  }
  // la dernière bille va tomber : un personnage de la table vient la chercher
  sauvetage(b) {
    if (this.state !== 'play' || this.tilted || this.endingBall || this.sauvetages < 1 || this.saveUntil > this.time || this.ballsInPlay() > 1 || this.sauveeCetteBalle) return false;
    this.sauvetages--; this.sauves++; this.sauveeCetteBalle = true;      // une fois par bille : une partie doit pouvoir se perdre
    const s = this.th.sauvetage, cote = b.x < 23.5 ? 6.5 : 40.5; let fini = false;
    const fin = () => { if (fini) return; fini = true; b.rescueTo = null; if (this.state !== 'play') return; this.saveUntil = Math.max(this.saveUntil, this.time + 7); this.w.hop(b, cote, 25.5, 2, 0.35); this.sfx('land'); };
    this.msg(s.titre, 'LA BILLE EST SAUVÉE', { dur: 3, style: 'flash' }); this.title(s.titre, s.sous, s.couleur, { small: true }); this.sfx('sauvetage'); this.fx('sauvetage', { ball: b, cote, fin }); this.after(this.sansVue ? 1 : 6, fin); return true;
  }
  // filet de sécurité : des billes calées l'une contre l'autre hors des flippers et du lanceur sont reposées dans un couloir de retour
  debloquer() {
    const tir = this.w.ballsInShooter(), haut = this.w.flippers.some((f) => f.pressed), pres = (b) => this.w.flippers.some((f) => Math.abs(b.x - f.x) < 10 && Math.abs(b.y - f.y) < 7);
    for (const b of this.w.balls) {
      const c = b.cale; if (b.state !== 'play' || tir.includes(b) || (haut && pres(b)) || !c || Math.hypot(b.x - c.x, b.y - c.y) > 1.2) { b.cale = { x: b.x, y: b.y, t: this.time }; continue; }
      if (this.time - c.t > 5) { b.cale = null; this.debloquees = (this.debloquees || 0) + 1; this.w.hop(b, ...retourDeblocage()); this.sfx('kickback', { id: 'kbL' }); }
    }
  }

  // ───────── interrupteurs ─────────
  on_wall(e) { this.sfx(e.rubber ? 'rubber' : 'wall', { speed: e.speed }); }
  on_ballClick(e) { this.sfx('click', { speed: e.speed }); }
  on_flipperHit(e) { this.sfx('flipperHit', { speed: e.speed }); }
  on_bumper(e) { this.sfx('bumper', { id: e.id }); this.fx('bumper', e); if (this.tilted) return; this.add(5000); this.stats.bumpers++; this.progress('bumpers', 1); this.tickMoment('bumper'); }
  on_sling(e) { this.sfx('sling'); this.fx('sling', e); this.add(1010); }
  on_disc() { this.sfx('disc'); this.fx('disc'); this.add(1500); }
  on_spinner(e) { this.sfx('spinner', { n: e.n }); this.fx('spinner', e); this.add(2500 * e.n); }
  on_drop(e) {
    this.sfx('drop'); this.fx('drop', e);
    if (this.tilted) return;
    this.add(15000); this.stats.cibles++; this.tickMoment('cible');
    // chaque rangée se complète et se relève séparément
    const rang = this.rangee(e.id);
    if (rang.every((id) => !this.w.dropSegs[id].enabled)) {
      this.add(100000); this.msg(this.th.textes.drops, fmt(100000 * this.level), { dur: 1.6 }); this.sfx('mult'); this.fx('rangee', { ids: rang });
      this.progress('drops', 1); if (++this.rangees % 3 === 0) for (const k of this.w.kickbacks) k.lit = true;
      const lever = () => { if (rang.some((id) => this.w.dropBlocked(id))) { this.after(0.5, lever); return; } for (const id of rang) this.w.setDrop(id, true); this.sfx('dropReset'); };
      this.after(1.2, lever);
    }
  }
  rangee(id) { const n = this.th.rangee || this.t.drops.length, i = Number(id.slice(1)) - 1, k = Math.floor(i / n) * n; return this.t.drops.slice(k, k + n).map((d) => d.id); }
  on_standup(e) {
    this.sfx('standup'); this.fx('standup', e);
    if (this.tilted) return;
    this.add(20000); this.stats.cibles++; this.standLit[Number(e.id.slice(1)) - 1] = true; this.tickMoment('cible');
    if (this.standLit.every(Boolean)) {
      this.add(75000); this.msg(this.th.textes.stands, fmt(75000 * this.level), { dur: 1.4 }); this.progress('stands', 1); this.after(0.6, () => (this.standLit = this.standLit.map(() => false)));
    }
  }
  on_sensor(e) {
    const id = e.id;
    if (id.startsWith('lane')) return this.lane(Number(id.slice(4)));
    if (id === 'shooter') { if (this.saveArmed) { this.saveArmed = false; this.saveUntil = this.time + SAVE; } if (this.skillUntil === Infinity) this.skillUntil = this.time + 6; return; }
    if (this.tilted) return;
    if (id === 'orbitL' || id === 'orbitR') return this.shot(id);
    if (id === 'inL' || id === 'inR') { this.add(5000); this.sfx('lane'); return; }
    if (id === 'outL' || id === 'outR') { this.add(10000); this.sfx('styx'); }
  }
  lane(i) {
    if (this.tilted) return;
    this.add(10000); this.sfx('lane'); this.fx('lane', { i });
    if (this.skillLane >= 0 && this.skillUntil > this.time) {
      if (i === this.skillLane) { this.add(500000); this.msg('TIR DE PRÉCISION', fmt(500000 * this.level), { dur: 2, style: 'flash' }); this.title('EN PLEIN DEDANS', fmt(500000 * this.level)); this.sfx('skill'); this.fx('flash', { color: this.th.accent }); }
      this.skillLane = -1;
    }
    this.lanesLit[i] = true;
    if (this.lanesLit.every(Boolean)) {
      this.lanesLit = this.lanesLit.map(() => false); this.add(50000); this.bonusMult = Math.min(6, this.bonusMult + 1); this.sfx('mult');
      this.msg(this.th.textes.couloirs, `BONUS × ${this.bonusMult}`, { dur: 1.6, style: 'flash' });
    }
  }
  on_kickback(e) {
    const r = this.t.relance && this.t.relance[e.id]; if (r) this.after(r, () => { const k = this.w.kickbacks.find((q) => q.id === e.id); if (!this.tilted) k.lit = true; });
    this.sfx('kickback', { id: e.id }); this.fx('kickback', e); this.add(15000); this.msg(this.th.textes.kick, 'LA BILLE REVIENT', { dur: 1.4 }); }
  on_hopDone(e) { this.sfx('land'); this.fx('hopDone', e); }
  on_rampEnter(e) { this.sfx('rampUp'); this.fx('rampEnter', e); }
  on_rampFail() { this.sfx('rampFail'); }
  on_rampDone(e) { this.sfx('rampDown'); if (!this.tilted) this.shot(e.id); }

  shot(id) {
    const ramp = id.startsWith('ramp'), q = ramp ? id : 'orbits', v = ramp ? 50000 : 40000;
    // grand circuit : une rampe seule de temps en temps, jamais en multibille ni pendant la course
    const film = ramp && !this.mbActive && !this.moment && this.w.balls.length === 1 && this.time - (this.dernierFilm ?? -99) > 22; if (film) this.dernierFilm = this.time;
    this.add(v); this.stats[ramp ? 'rampes' : 'orbites']++; this.fx('shot', { id, god: q, film }); this.ouvrirManege();
    if (this.time - this.lastMajor < 4) {
      this.combo++; this.add(50000 * this.combo); this.sfx('combo', { n: this.combo });
      if (!this.mbActive) this.msg(`COMBO × ${this.combo + 1}`, fmt(50000 * this.combo * this.level), { dur: 1.3 });
    } else { this.combo = 0; if (!this.mbActive) this.msg(this.th.textes[id], fmt(v * this.level), { dur: 1.1 }); }
    this.lastMajor = this.time;
    this.tickMoment('tir');
    if (this.mbActive && this.jackpotLit[id]) {
      this.jackpotLit[id] = false; this.jackpots++;
      const j = (1000000 + 250000 * this.jackpots) * (this.finale ? 2 : 1); this.add(j);
      this.msg('JACKPOT', fmt(j * this.level), { dur: 2, style: 'flash' }); this.title('JACKPOT', fmt(j * this.level), GOD[q].color); this.sfx('jackpot'); this.fx('jackpot', { god: q });
      if (this.major.every((m) => !this.jackpotLit[m])) { this.superLit = true; this.msg('SUPER JACKPOT', this.th.textes.superOu, { dur: 2.2 }); }
    }
    this.progress(q, 1);
  }

  // après un film : la bille revient au ralenti, protégée le temps de la reprendre en main
  apresFilm() { this.saveUntil = Math.max(this.saveUntil, this.time + 9); this.dernierFilm = this.time; this.msg('PRÊT ?', 'LA BILLE REVIENT', { dur: 1.6, style: 'flash' }); }

  // ───────── le secret de la table : manège, bassin ou tourbillon (disque), terrier ou trou de ver (galerie) ─────────
  // s'ouvre tous les trois tirs ; le disque garde la bille le temps de quelques tours puis la repose vers un flipper
  ouvrirManege() {
    const D = this.w.disc || this.w.portals[0], x = this.th.textes, ouvert = D && (D.ouvert || D.open); if (!D || ouvert || this.mbActive || this.moment) return;
    if (--this.manegeDans <= 0) { if (this.w.disc) D.ouvert = true; else D.open = true; this.msg(x.secretOuvert || 'MANÈGE OUVERT', x.secretOu || 'VISE LE CENTRE', { dur: 1.8, style: 'flash' }); this.sfx('mult'); }
  }
  secretOuvert() { const D = this.w.disc; return D ? !!D.ouvert : this.w.portals.some((p) => p.open); }
  butin() { const x = this.th.textes, v = 250000 * (1 + (this.manegeN || 0)); this.manegeDans = 3; this.add(v); this.msg(x.secretMot || 'EN SELLE !', fmt(v * this.level), { dur: 3, style: 'flash' }); this.title(x.secret || 'LE MANÈGE', fmt(v * this.level), this.th.accent); this.progress('orbits', 1); }
  on_manege(e) {
    const b = e.ball, retour = () => { const g = (this.manegeN = (this.manegeN || 0) + 1) % 2; this.after(0.02, () => { if (b.state === 'held') { this.w.hop(b, ...retourManege(this.t, g)); this.sfx('kickback', { id: 'kbL' }); } }); };
    if (this.tilted || this.mbActive || this.moment) { retour(); return; }
    this.butin(); this.sfx('manege');
    this.manegeFin = this.time; this.fx('manege', { ball: b, fin: retour }); if (this.sansVue) retour();
  }
  on_portalIn(e) { for (const p of this.w.portals) p.open = false; this.sfx('portalIn'); this.fx('portalIn', e); if (this.tilted) return; this.butin(); this.manegeN = (this.manegeN || 0) + 1; }
  on_portalOut(e) { this.sfx('portalOut'); this.fx('portalOut', e); }

  on_scoop(e) {
    const ball = e.ball; let hold = 1.1;
    this.sfx('scoop'); this.fx('scoop');
    if (!this.tilted) {
      this.add(75000); this.progress('scoop', 1);
      if (this.mbActive && this.superLit) {
        this.superLit = false; const v = 5000000 * (this.finale ? 2 : 1); this.add(v); hold = 2;
        this.msg('SUPER JACKPOT', fmt(v * this.level), { dur: 3, style: 'flash' }); this.title('SUPER JACKPOT', fmt(v * this.level), '#ffffff', { big: true }); this.sfx('superJackpot'); this.fx('jackpot', { god: 'scoop', big: true });
        for (const m of this.major) this.jackpotLit[m] = true;
      } else if (this.mbReady && !this.mbActive) { hold = 2.6; this.startMultiball(); }
      else if (this.extraLit) { this.extraLit = false; this.extraBalls++; hold = 2; this.msg('BALLE', 'SUPPLÉMENTAIRE', { dur: 2.5, style: 'flash' }); this.title('BALLE BONUS', 'REJOUE !', '#5dffa8'); this.sfx('extraBall'); }
      else if (!this.moment && !this.mbActive) { hold = 2; this.startMoment(); }
      else this.msg(this.th.textes.scoop, fmt(75000 * this.level), { dur: 1.2 });
    }
    this.after(hold, () => { if (this.t.scoop.saut) { this.w.hop(ball, ...retourDeblocage()); this.sfx('kick'); this.fx('eject', { ball }); return; } this.w.eject(ball, ...ejection(this.t, (this.ejectN = (this.ejectN || 0) + 1))); this.sfx('kick'); this.fx('eject'); });
  }

  // ───────── le moment de la table : N étapes à franchir avant la fin du chrono ─────────
  startMoment() {
    const m = this.th.moment;
    this.moment = { n: 0, but: m.but, left: m.duree, dur: m.duree };
    this.msg(m.titre, m.sous, { dur: 2.6, style: 'flash' }); this.title(m.titre, m.sous, m.couleur, { big: true }); this.sfx('multiball'); this.fx('momentStart');
  }
  tickMoment(kind) {
    const m = this.moment, d = this.th.moment;
    if (!m || !(d.pas[kind] > 0)) return;
    const avant = Math.floor(m.n); m.n = Math.min(m.but, m.n + d.pas[kind]);
    if (Math.floor(m.n) === avant) return;
    const v = 100000 * Math.floor(m.n); this.add(v); this.sfx('combo', { n: Math.min(5, Math.floor(m.n)) }); this.fx('momentStep', { n: Math.floor(m.n) });
    if (m.n >= m.but) this.endMoment(true); else this.msg(d.etape(Math.floor(m.n)), fmt(v * this.level), { dur: 1.3, style: 'flash' });
  }
  endMoment(won) {
    const d = this.th.moment; this.moment = null;
    if (won) {
      this.momentN++; const v = 2000000 * this.momentN; this.add(v); this.doubleUntil = this.time + 20;
      this.msg(d.gagne, fmt(v * this.level), { dur: 3, style: 'flash' }); this.title(d.gagne, 'SCORE × 2 PENDANT 20 S', d.couleur, { big: true }); this.sfx('superJackpot'); this.fx('momentWin', { film: this.w.balls.length === 1 && !this.mbActive });
      if (!this.mbActive) { this.saveUntil = Math.max(this.saveUntil, this.time + 10); this.autoLaunch(1.5); this.mbActive = true; this.lightJackpots(); }
    } else { this.fx('momentEnd'); if (this.state === 'play' && !this.tilted) { this.msg(d.perdu, 'RETENTE TA CHANCE', { dur: 1.8 }); this.sfx('callEnd'); } }
  }
  lightJackpots() { for (const m of this.major) this.jackpotLit[m] = true; this.superLit = false; this.jackpots = 0; }

  startMultiball() {
    const x = this.th.textes, fin = this.ascension, n = fin ? 6 : 3;
    this.mbReady = false; this.mbActive = true; this.finale = fin; if (fin) this.finales++; this.lightJackpots(); this.saveUntil = this.time + (fin ? 20 : 14);
    if (this.moment) this.endMoment(false);
    this.msg(fin ? x.finale : x.multi, `${n} BILLES !`, { dur: 3, style: 'flash' }); this.title(fin ? x.finale : x.multi, `${n} BILLES`, this.th.accent, { big: true }); this.sfx('multiball'); this.fx('multiball', { fin });
    for (let i = 0; i < n - 1; i++) this.autoLaunch(1.2 + i * 1.3);
  }
  // banc de fluidité : six billes et tous les jackpots allumés
  startStress() { this.ascension = true; this.startMultiball(); this.saveUntil = this.time + 60; }
  endMultiball() {
    this.mbActive = false; this.jackpotLit = {}; this.superLit = false; this.msg('FIN DU MULTIBALL', `${this.jackpots} JACKPOT${this.jackpots > 1 ? 'S' : ''}`, { dur: 2 });
    this.finirFinale();
  }
  // niveau suivant seulement après la grande finale elle-même : gagnée pendant un autre multibille, elle était sautée
  finirFinale() {
    const jouee = this.finale; this.finale = false;
    if (jouee && this.godsCompleted === GODS.length) {
      this.ascension = false; this.level++; for (const g of GODS) { this.godDone[g.id] = false; this.godProg[g.id] = 0; } this.godsCompleted = 0; this.objectifs();
      this.after(2.2, () => this.msg(`NIVEAU ${this.level}`, `SCORES × ${this.level}`, { dur: 2.5, style: 'flash' }));
    }
  }

  progress(q, n) {
    const g = GOD[q];
    if (this.tilted || !GODS.includes(g)) return;      // le trou a une couleur, pas de quête
    this.godProg[q] += n;
    if (this.godDone[q] || this.godProg[q] < g.goal) return;
    this.godDone[q] = true; const k = ++this.godsCompleted, v = 250000 * k; this.add(v);
    this.msg(g.name, fmt(v * this.level), { dur: 2.4, style: 'flash', color: g.color }); this.title(g.name, g.gagne, g.color); this.sfx('god', { god: q }); this.fx('god', { god: q });
    if (k % 2 === 0) this.gagnerSauvetage(`${k} QUÊTES`);
    const x = this.th.textes;
    if (k === GODS.length) { this.ascension = true; this.mbReady = true; this.after(2.5, () => this.msg(x.finale, x.superOu, { dur: 3, style: 'flash' })); }
    else if (k === 2 || k === 4) { this.mbReady = true; this.after(2.5, () => this.msg(x.multi, x.superOu, { dur: 2.8, style: 'flash' })); }
    if (k === 3) { this.extraLit = true; this.after(5, () => this.msg('BALLE BONUS', x.superOu, { dur: 2 })); }
  }

  on_drain() {
    if (this.state !== 'play') return;
    const left = this.ballsInPlay();
    // en multibille, la protection rend 4 billes au plus : une partie doit pouvoir se perdre
    if (this.mbActive && this.saveUntil > this.time) this.rendues = (this.rendues || 0) + 1; else this.rendues = 0;
    if (!this.tilted && this.saveUntil > this.time && !this.endingBall && this.rendues <= 4) { this.msg(this.th.textes.sauve, 'BALLE SAUVÉE', { dur: 1.8, style: 'flash' }); if (!this.mbActive) this.title('BALLE SAUVÉE', this.th.textes.sauve, '#7fe0ff', { small: true }); this.sfx('save'); this.autoLaunch(0.8); return; }
    if (this.mbActive && left <= 1) this.endMultiball();
    if (left === 0) { this.fx('drain'); this.endBall(); } else this.sfx('drainSoft');
  }
  endBall() {
    if (this.endingBall) return;
    this.endingBall = true; this.finirFinale(); this.mbActive = false; if (this.moment) this.endMoment(false); this.sfx('drain');
    const s = this.stats, lignes = this.tilted ? [] : [['BUMPERS', s.bumpers * 1000], ['RAMPES', s.rampes * 25000], ['ORBITES', s.orbites * 20000], ['CIBLES', s.cibles * 5000]];
    const total = lignes.reduce((a, l) => a + l[1], 0) * this.bonusMult; let t = 0.6;
    for (const [n, v] of lignes) { this.after(t, () => { this.msg(`BONUS ${n}`, fmt(v * this.level), { dur: 0.55 }); this.sfx('bonusTick'); }); t += 0.6; }
    if (this.tilted) t = 3; else { this.after(t, () => { this.msg(`TOTAL × ${this.bonusMult}`, fmt(total * this.level), { dur: 1.2 }); this.score += total * this.level; this.sfx('bonusTotal'); }); t += 1.4; }
    this.after(t, () => {
      if (this.extraBalls > 0) { this.extraBalls--; this.msg('REJOUE', 'MÊME JOUEUR', { dur: 1.8, style: 'flash' }); this.newBall(); }
      else if (this.ball >= BALLS) this.gameOver(); else { this.ball++; this.newBall(); }
    });
  }
  gameOver() {
    this.state = 'over'; for (const f of this.w.flippers) f.pressed = false;
    const record = this.score > this.high; if (record) { this.high = this.score; localStorage.setItem(`olympos.high.${this.th.id}`, String(this.high)); }
    this.msg(record ? 'NOUVEAU RECORD' : 'FIN DE PARTIE', fmt(this.score), { dur: 5, style: 'flash' }); this.sfx('gameOver'); if (this.hooks.onGameOver) this.hooks.onGameOver(record);
  }

  // 0 éteinte, 1 allumée, 2 clignote lentement, 3 vite, 4 animation d'attente
  lamp(id) {
    if (this.state !== 'play') return 4;
    const quete = (q) => (this.godDone[q] ? 0 : this.godProg[q] >= GOD[q].goal - 1 ? 2 : 1);
    if (id === 'save' && this.sauvetages && this.saveUntil <= this.time) return 1;
    if (id.startsWith('sauv')) return this.sauvetages >= Number(id.slice(4)) ? 1 : 0;
    if (id.startsWith('god_')) return this.godDone[id.slice(4)] ? 1 : 0;
    if (id.startsWith('arrow_')) {
      const s = id.slice(6);
      if (this.mbActive && this.jackpotLit[s]) return 3;
      if (this.moment && this.major.includes(s) && this.th.moment.pas.tir) return 3;
      if (s === 'scoop') return this.superLit || this.mbReady || this.extraLit ? 3 : this.moment || this.mbActive ? 0 : 2;
      return quete(s.startsWith('orbit') ? 'orbits' : s);
    }
    if (id.startsWith('lane')) { const i = Number(id.slice(4)); return this.skillLane === i && this.skillUntil > this.time ? 3 : this.lanesLit[i] ? 1 : 0; }
    if (id.startsWith('mult')) return this.bonusMult >= Number(id.slice(4)) ? 1 : 0;
    if (id.startsWith('etape')) return this.moment ? (this.moment.n >= Number(id.slice(5)) ? 1 : this.moment.n >= Number(id.slice(5)) - 1 ? 3 : 0) : 0;
    if (id === 'save') return this.saveUntil > this.time ? (this.saveUntil - this.time < 3 ? 3 : 1) : this.saveArmed ? 1 : 0;
    if (id === 'secret') return this.secretOuvert() ? 3 : 0;
    if (id === 'mb' && this.w.disc && this.w.disc.ouvert) return 3;
    if (id === 'mb') return this.mbReady ? 3 : this.mbActive ? 2 : 0;
    if (id === 'extra') return this.extraLit ? 2 : this.extraBalls > 0 ? 1 : 0;
    return 0;
  }
}
