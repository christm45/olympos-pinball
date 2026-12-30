// Règles du jeu OLYMPOS : faveurs des dieux, multiball Titanomachie, Ascension.
import { GODS, GOD } from './table.js';

export const fmt = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

const BALLS_PER_GAME = 3;
const BALL_SAVE = 12;
// appel divin : une statue réclame son tir ; le réussir accorde un don
const CALL_HINT = { zeus: 'BUMPERS · COULOIRS', poseidon: 'RAMPE GAUCHE', athena: 'CIBLES TOMBANTES', ares: 'CIBLES CENTRALES', apollon: 'ORBITES · TOURNIQUET', hermes: 'RAMPE DROITE', hades: 'PORTAIL DES ENFERS' };
const GIFT = {
  zeus: ['PILIER DE ZEUS', '20 SECONDES'],
  poseidon: ['BOUCLIER DES FLOTS', 'BALLE SAUVÉE 15 S'],
  athena: ["ÉGIDE D'ATHÉNA", 'AIMANTS ARMÉS'],
  ares: ["FORGE D'ARÈS", 'AIMANT ARMÉ'],
  apollon: ["LYRE D'APOLLON", 'BONUS +1'],
  hermes: ["SANDALES D'HERMÈS", 'SCORE × 2 · 20 S'],
  hades: ['TRÉSOR DES ENFERS', '500 000'],
};
// sauvetage divin de la dernière chance : délai avant l'intervention (s) selon le dieu
const RESCUE = {
  zeus: { act: 1.35, title: 'LA FOUDRE DE ZEUS', sub: 'TÉLÉPORTÉE SUR L\u2019OLYMPE' },
  poseidon: { act: 1.0, title: 'LE GEYSER DE POSÉIDON', sub: 'LES FLOTS TE PORTENT' },
  athena: { act: 1.1, title: "L'ÉGIDE D'ATHÉNA", sub: 'LE BOUCLIER TE RENVOIE' },
  ares: { act: 1.15, title: "LA FUREUR D'ARÈS", sub: 'EXPLOSION DE GUERRE' },
  apollon: { act: 0.9, title: "LE RAYON D'APOLLON", sub: 'LA LUMIÈRE TE SOULÈVE' },
  hermes: { act: 0.8, title: "LES AILES D'HERMÈS", sub: 'ENVOLE-TOI' },
  hades: { act: 1.4, title: "LE PACTE D'HADÈS", sub: 'RETOUR DES ENFERS' },
};
const MAJOR = ['rampL', 'rampR', 'orbitL', 'orbitR'];
// multibille divin : points d'atterrissage des billes lancées par les statues
const LAND = [[16, 44], [31, 44], [23.5, 52], [8.5, 37]];
const CAGE = { x: -3.2, y: 52, h: 4 };
// déluge divin : 10 billes lancées par les dieux, points d'atterrissage répartis sur la table
const LAND10 = [[16, 44], [31, 44], [23.5, 52], [8.5, 37], [14, 32], [35, 35], [19, 57], [28, 57], [12, 47], [40, 33]];
const DELUGE_GODS = ['zeus', 'poseidon', 'athena', 'ares', 'apollon', 'hermes', 'hades', 'zeus', 'apollon', 'ares'];
// main des statues (coordonnées table, hauteur) : d'où partent les billes lancées
const STATUE_AT = { zeus: [38, 104, 9], apollon: [14, 104, 9], poseidon: [-1.5, 72, 8], athena: [-1.5, 37, 8], hermes: [53.5, 72, 8], hades: [53.5, 41, 8], ares: [53.5, 98, 8] };
const SHOT_NAME = { rampL: 'RAMPE DE POSÉIDON', rampR: "RAMPE D'HERMÈS", orbitL: "ORBITE D'APOLLON", orbitR: "ORBITE D'APOLLON" };

export class Game {
  constructor(world, table, hooks) {
    this.w = world;
    this.t = table;
    this.hooks = hooks;
    this.state = 'attract';
    this.timers = [];
    this.time = 0;
    this.score = 0;
    this.high = Number(localStorage.getItem('olympos.high') || 0);
    this.plungerPull = 0;
    this.plungerHeld = false;
    this.resetGame();
  }

  // ───────────────────────── état ─────────────────────────
  resetGame() {
    this.rescues = 1;
    this.heliosRuns = 0;
    this.wingsRuns = 0;
    this.score = 0;
    this.ball = 1;
    this.extraBalls = 0;
    this.level = 1;
    this.godProg = Object.fromEntries(GODS.map((g) => [g.id, 0]));
    this.godDone = Object.fromEntries(GODS.map((g) => [g.id, false]));
    this.godsCompleted = 0;
    this.mbReady = false;
    this.mbActive = false;
    this.ascension = false;
    this.jackpotLit = {};
    this.superLit = false;
    this.jackpots = 0;
    this.locked = 0;
    this.lockLit = false;
    this.giftCount = 0;
    this.divineMB = false;
    this.finale = false;          // l'Ascension est en cours (ascension : elle est gagnée)
    this.finales = 0;
    this.plungerHeld = false; this.plungerPull = 0;
    this.resetBallState();
  }

  resetBallState() {
    this.bonusMult = 1;
    this.heliosLit = true;        // le Char d'Hélios est prêt au début de chaque bille
    this.heliosOrbits = 0;
    this.setWings(true);          // les Ailes d'Hermès aussi
    this.lanesLit = [false, false, false, false];
    this.standLit = [false, false, false];
    this.dropsDown = { d1: false, d2: false, d3: false };
    for (const id of ['d1', 'd2', 'd3']) this.w.setDrop(id, true);
    this.saveUntil = 0;
    this.saveArmed = true;
    this.tilted = false;
    this.tiltMeter = 0;
    this.tiltWarned = 0;
    this.combo = 0;
    this.lastMajor = -10;
    this.skillLane = -1;
    this.skillUntil = 0;
    this.extraLit = false;
    this.stats = { bumpers: 0, ramps: 0, orbits: 0, targets: 0, gods: 0 };
    this.pendingLaunches = 0;
    this.endingBall = false;
    for (const f of this.w.flippers) f.enabled = true;
    this.w.liberer();
    this.pillarUntil = 0;
    this.w.pillar.enabled = false;
    if (this.call) this.fx('callEnd', { god: this.call.god });
    this.call = null;
    this.nextCall = this.time + 18;
    this.rescueBusy = false;
    this.rescueQTE = null;
    this.w.rescueHook = (b) => this.tryRescue(b);
    this.doubleUntil = 0;
    this.forgeSide = 0;
    this.gouffreUntil = 0;
    this.lances = 0;
    this.portalUntil = 0;
    this.deluge = false;
    if (this.w.templePortal) { this.w.templePortal.open = false; this.w.stand.s2.enabled = true; }
    for (const k of this.w.kickbacks) k.lit = true;
  }

  after(sec, fn) { this.timers.push({ at: this.time + sec, fn }); }

  add(points) {
    if (this.tilted || this.state !== 'play') return;
    this.score += points * this.level * (this.time < (this.doubleUntil || 0) ? 2 : 1);
  }

  sfx(name, o) { this.hooks.sfx(name, o); }
  fx(name, o) { this.hooks.fx(name, o); }
  msg(title, sub = '', o = {}) { this.hooks.dmd.show(title, sub, o); }

  // ───────────────────────── partie ─────────────────────────
  start() {
    this.w.balls.length = 0;
    this.timers = [];
    this.resetGame();
    this.state = 'play';
    this.msg('OLYMPOS', 'QUE LES DIEUX JOUENT', { dur: 2.2, style: 'flash' });
    this.sfx('start');
    this.newBall();
  }

  newBall() {
    this.resetBallState();
    this.serveBall();
    this.skillLane = Math.floor(Math.random() * 4);
    this.skillUntil = Infinity;
    this.after(0.4, () => this.msg(`BALLE ${this.ball}`, 'TIR DE PRÉCISION : COULOIR CLIGNOTANT', { dur: 2.5 }));
  }

  serveBall() {
    this.w.addBall(this.t.plunger.x, this.t.plunger.y + 1.36);
  }

  // balle lancée automatiquement (sauvegarde, multiball)
  autoLaunch(delay = 0.5) {
    this.pendingLaunches++;
    const go = () => {
      // attend que le couloir de lancement soit libre
      if (this.w.ballsInShooter().length) { this.after(0.35, go); return; }
      this.serveBall();
      this.after(0.45, () => { this.w.plunge(0.92 + Math.random() * 0.08); this.sfx('plunger', { power: 1 }); this.pendingLaunches--; });
    };
    this.after(delay, go);
  }

  ballsInPlay() { return this.w.balls.length + this.pendingLaunches; }

  // ───────────────────────── entrées ─────────────────────────
  flipper(side, down) {
    if (this.state !== 'play') return;
    if (down && this.rescueQTE && !this.rescueQTE.fired && this.time >= this.rescueQTE.from) this.fireRescue(true);
    const f = this.w.flippers[side === 'L' ? 0 : 1];
    if (f.pressed === down) return;
    f.press(down);
    if (this.tilted) return;
    this.sfx(down ? 'flipperUp' : 'flipperDown');
    if (down) {
      // changement de couloir lumineux
      const L = this.lanesLit;
      this.lanesLit = side === 'L' ? [L[1], L[2], L[3], L[0]] : [L[3], L[0], L[1], L[2]];
      if (this.skillUntil > this.time && this.skillLane >= 0) {
        this.skillLane = (this.skillLane + (side === 'L' ? 3 : 1)) % 4;
      }
    }
  }

  plunger(down) {
    if (this.state !== 'play') return;
    if (down) { this.plungerHeld = true; this.sfx('plungerPull'); }
    else if (this.plungerHeld) {
      this.plungerHeld = false;
      const p = this.plungerPull;
      this.plungerPull = 0;
      if (this.w.plunge(Math.max(0.15, p))) this.sfx('plunger', { power: p });
    }
  }

  nudge(dx, dy) {
    if (this.state !== 'play' || this.tilted) return;
    this.w.nudge(dx * 38, dy * 45);
    this.fx('shake', { x: dx, y: dy });
    this.sfx('nudge');
    this.tiltMeter += 1;
    if (this.tiltMeter > 3.3) this.doTilt();
    else if (this.tiltMeter > 2.0 && this.tiltWarned < this.time) {
      this.tiltWarned = this.time + 1.2;
      this.msg('ATTENTION', 'NE FÂCHEZ PAS LES DIEUX', { dur: 1.2, style: 'flash' });
      this.sfx('warning');
    }
  }

  doTilt() {
    this.tilted = true;
    for (const f of this.w.flippers) { f.enabled = false; }
    this.msg('TILT', 'LA COLÈRE DES DIEUX', { dur: 4, style: 'flash' });
    this.fx('title', { text: 'TILT', sub: 'LA COLÈRE DES DIEUX', color: '#ff3020', big: true });
    this.sfx('tilt');
    this.fx('tilt');
  }

  // ───────────────────────── boucle ─────────────────────────
  update(dt) {
    this.time += dt;
    if (this.timers.length) {
      const due = this.timers.filter((t) => t.at <= this.time);
      this.timers = this.timers.filter((t) => t.at > this.time);
      for (const t of due) t.fn();
    }
    if (this.plungerHeld) this.plungerPull = Math.min(1, this.plungerPull + dt * 1.1);
    this.tiltMeter = Math.max(0, this.tiltMeter - dt * 0.55);
    if (this.w.pillar.enabled && this.time > this.pillarUntil && !this.w.balls.some((b) => b.state === 'play' && Math.hypot(b.x - 23.5, b.y - 5.4) < 3)) { this.w.pillar.enabled = false; this.sfx('pillarDown'); }
    if (this.skillUntil !== Infinity && this.time > this.skillUntil) this.skillLane = -1;
    this.updateCall();
    {
      const open = !this.tilted && this.state === 'play' && this.time < this.gouffreUntil;
      for (const p of this.w.portals) p.open = open;
      // portail du temple : se referme à l'échéance (jamais sur une bille)
      const tp = this.w.templePortal;
      if (tp && tp.open && (this.time > this.portalUntil || this.tilted) && !this.w.balls.some((b) => Math.hypot(b.x - 23.5, b.y - 61) < 4)) {
        tp.open = false;
        this.fx('templePortalClose');
      }
      if (tp) this.w.stand.s2.enabled = !tp.open;
    }
    this.handle(this.w.takeEvents());
  }

  handle(events) {
    for (const e of events) {
      const fn = this['on_' + e.type];
      if (fn) fn.call(this, e);
    }
  }

  // ───────────────────────── interrupteurs ─────────────────────────
  on_wall(e) { this.sfx(e.rubber ? 'rubber' : 'wall', { speed: e.speed }); }
  on_ballClick(e) { this.sfx('click', { speed: e.speed }); }
  on_flipperHit(e) { this.sfx('flipperHit', { speed: e.speed }); }

  on_bumper(e) {
    if (this.tilted) return;
    this.add(5000);
    this.stats.bumpers++;
    this.progress('zeus', 1);
    this.sfx('bumper', { id: e.id });
    this.fx('bumper', e);
  }

  on_sling(e) {
    if (this.tilted) return;
    this.add(1010);
    this.sfx('sling');
    this.fx('sling', e);
  }

  on_drop(e) {
    if (this.tilted) return;
    this.dropsDown[e.id] = true;
    this.add(15000);
    this.stats.targets++;
    this.sfx('drop');
    this.fx('drop', e);
    if (Object.values(this.dropsDown).every(Boolean)) {
      this.add(100000);
      this.msg("BOUCLIER D'ATHÉNA", '100 000', { dur: 1.6 });
      this.progress('athena', 1);
      if (!this.w.mag.aegisL.on) this.after(1.7, () => this.msg("ÉGIDE D'ATHÉNA", 'COULOIRS PROTÉGÉS', { dur: 1.6 }));
      this.w.mag.aegisL.on = this.w.mag.aegisR.on = true;
      this.after(1.2, () => this.resetDrops());
    }
  }

  resetDrops() {
    const ids = ['d1', 'd2', 'd3'];
    if (ids.some((id) => this.w.dropBlocked(id))) { this.after(0.5, () => this.resetDrops()); return; }
    for (const id of ids) { this.w.setDrop(id, true); this.dropsDown[id] = false; }
    this.sfx('dropReset');
    this.fx('dropReset');
  }

  on_standup(e) {
    if (this.tilted) return;
    const i = Number(e.id.slice(1)) - 1;
    this.add(20000);
    this.stats.targets++;
    this.sfx('standup');
    this.fx('standup', e);
    if (!this.standLit[i]) {
      this.standLit[i] = true;
      if (this.standLit.every(Boolean)) {
        this.add(75000);
        this.msg("LANCE D'ARÈS", '75 000', { dur: 1.4 });
        this.progress('ares', 1);
        this.w.mag.forge.on = true;
        this.after(1.5, () => this.msg("FORGE D'HÉPHAÏSTOS", 'ALLUMÉE AU CENTRE', { dur: 1.6 }));
        this.lances = (this.lances || 0) + 1;
        // chaque Lance ouvre le portail du temple (30 s)
        if (!this.mbActive) this.after(2.2, () => this.openTemplePortal(30));
        if (this.lances % 3 === 0 && this.w.kickbacks.some((k) => !k.lit)) { for (const k of this.w.kickbacks) k.lit = true; this.after(3.2, () => this.msg('KICKBACKS', 'RECHARGÉS', { dur: 1.3 })); }
        this.after(0.6, () => (this.standLit = [false, false, false]));
      }
    }
  }

  on_spinner(e) {
    if (this.tilted) return;
    this.add(2500 * e.n);
    this.fx('spinner', e);
    this.sfx('spinner', { n: e.n });
  }

  on_sensor(e) {
    const id = e.id;
    if (id.startsWith('lane')) return this.onLane(Number(id.slice(4)));
    if (id === 'shooter') {
      if (this.saveArmed) { this.saveArmed = false; this.saveUntil = this.time + BALL_SAVE; }
      if (this.skillUntil === Infinity) this.skillUntil = this.time + 6;
      return;
    }
    if (this.tilted) return;
    if (id === 'orbitL' || id === 'orbitR') {
      this.majorShot(id);
      // Char d'Hélios : l'orbite droite allumée envoie la bille sur le rail doré hors de la table
      if (id === 'orbitR' && this.heliosLit && e.ball && e.ball.state === 'play' && e.ball.vy > 0 && !this.w.balls.some((b) => b.state === 'sky')) {
        this.heliosLit = false; this.heliosOrbits = 0;
        this.w.sendSky(e.ball);
      } else if (!this.heliosLit && ++this.heliosOrbits >= 2) {
        this.heliosLit = true;
        this.msg("CHAR D'HÉLIOS PRÊT", 'ORBITE DROITE', { dur: 2.2, color: '#ffc23a' });
        this.fx('heliosLit');
      }
      return;
    }
    if (id === 'inL' || id === 'inR') { this.add(5000); this.sfx('lane'); this.openGouffres(7); return; }
    if (id === 'outL' || id === 'outR') {
      this.add(10000);
      this.sfx('styx');
      if (this.saveUntil > this.time) this.msg('LE STYX...', 'ZEUS TE PROTÈGE', { dur: 1.5 });
      else this.msg('LE STYX', "T'APPELLE...", { dur: 1.5 });
    }
  }

  onLane(i) {
    if (this.tilted) return;
    this.add(10000);
    this.sfx('lane');
    this.fx('lane', { i });
    if (this.skillLane >= 0 && this.skillUntil > this.time) {
      if (i === this.skillLane) {
        this.add(500000);
        this.msg('TIR DE PRÉCISION', '500 000', { dur: 2, style: 'flash' });
        this.fx('title', { text: 'TIR DE PRÉCISION', sub: fmt(500000 * this.level), color: '#ffd23f' });
        this.sfx('skill');
        this.fx('flash', { color: '#ffd23f' });
      }
      this.skillLane = -1;
      // chaque bille commence avec une chance au temple : portail ouvert 20 s
      this.after(1.2, () => this.openTemplePortal(20));
    }
    this.lanesLit[i] = true;
    if (this.lanesLit.every(Boolean)) {
      this.lanesLit = [false, false, false, false];
      this.add(50000);
      this.progress('zeus', 4);
      this.raisePillar(15);
      if (this.bonusMult < 6) {
        this.bonusMult++;
        this.msg('ΖΕΥΣ', `BONUS × ${this.bonusMult}`, { dur: 1.6, style: 'flash' });
      } else this.msg('ΖΕΥΣ', '50 000', { dur: 1.2 });
      this.sfx('mult');
    }
  }

  // ── mécanismes ──
  // ── sauvetage divin ──
  tryRescue(b) {
    if (this.state !== 'play' || this.tilted || this.rescueBusy || this.endingBall) return false;
    if ((this.rescues || 0) <= 0) return false;
    if (this.saveUntil > this.time) return false;                 // la balle sauvée classique suffit
    if (this.pendingLaunches || this.w.balls.some((q) => q !== b && q.state !== 'gone')) return false;
    // le dieu sauveur : un dieu conquis de préférence, sinon le plus avancé
    const ids = Object.keys(RESCUE);
    const done = ids.filter((g) => this.godDone[g]);
    let god;
    if (done.length) god = done[Math.floor(Math.random() * done.length)];
    else {
      const ratio = (g) => this.godProg[g] / GOD[g].goal + Math.random() * 0.3;
      god = ids.sort((a, c) => ratio(c) - ratio(a))[0];
    }
    this.rescues--;
    this.rescueBusy = true;
    this.stats.rescues = (this.stats.rescues || 0) + 1;
    const R = RESCUE[god];
    b.state = 'rescue'; b.vx = 0; b.vy = 0;
    this.fx('rescue', { god, ball: b, act: R.act });
    this.sfx('rescue', { god });
    this.msg('DERNIÈRE CHANCE', R.title, { dur: 2.2, style: 'flash', color: GOD[god].color });
    this.fx('title', { text: R.title, sub: R.sub, color: GOD[god].color, small: true });
    // la bille, figée, est attirée vers le centre du drain par la puissance du dieu
    if (god !== 'zeus' && god !== 'hermes' && god !== 'hades') b.rescueTo = { x: 23.5, y: 2.6, h: god === 'apollon' ? 1.2 : 0.4 };
    else b.rescueTo = { x: b.x, y: Math.max(b.y, 1.2), h: 0.6 };
    if ((god === 'athena' || god === 'ares') && this.w.pillar.enabled) { this.w.pillar.enabled = false; this.pillarUntil = this.time; this.sfx('pillarDown'); }
    this.rescueQTE = { god, b, from: this.time + 0.25, fired: false };
    this.after(0.45, () => { if (this.rescueQTE && !this.rescueQTE.fired) this.msg('FRAPPE UN FLIPPER !', 'PUISSANCE DIVINE', { dur: R.act - 0.45, style: 'flash', color: GOD[god].color }); });
    this.after(R.act, () => this.fireRescue(false));
    return true;
  }

  fireRescue(power) {
    const q = this.rescueQTE;
    if (!q || q.fired) return;
    q.fired = true;
    if (power) {
      this.add(250000);
      this.msg('PUISSANCE DIVINE', fmt(250000 * this.level), { dur: 1.6, style: 'flash', color: GOD[q.god].color });
      this.sfx('skill');
      this.fx('rescuePower', { god: q.god });
    }
    this.rescueAct(q.god, q.b);
    this.after(1.5, () => { if (this.rescueQTE === q) this.rescueQTE = null; });
  }

  rescueAct(god, b) {
    const W = this.w;
    this.sfx('rescueAct', { god });
    this.fx('rescueAct', { god, ball: b });
    this.add(50000);
    switch (god) {
      case 'zeus': W.place(b, 23.5, 92, (Math.random() - 0.5) * 40, -30); break;
      // les billes retombaient au centre sans vitesse et filaient entre les flippers : elles repartent vers le haut
      case 'poseidon': { const L = Math.random() < 0.5; W.hop(b, L ? 17 : 30, 58, 14, 1.4, [(L ? -1 : 1) * 15, 300]); break; }
      case 'athena': W.place(b, b.x, b.y, (Math.random() - 0.5) * 30, 330); break;
      case 'ares': W.place(b, b.x, b.y, (Math.random() - 0.5) * 50, 430); break;
      case 'apollon': W.hop(b, Math.random() < 0.5 ? 17 : 30, 58, 9, 2.0, [(Math.random() - 0.5) * 40, 300]); break;
      case 'hermes': W.hop(b, b.x < 23.5 ? 31 : 16, 47, 11, 1.15, [(b.x < 23.5 ? 1 : -1) * 20, 280]); break;
      case 'hades': {
        const sc = this.t.scoop;
        this.after(0.9, () => { W.place(b, sc.x, sc.y); W.eject(b, -150, -40); this.sfx('kick'); this.fx('eject'); });
        b.state = 'rescue';
        break;
      }
    }
    this.after(god === 'hades' ? 1.4 : 1.0, () => { this.rescueBusy = false; });
  }

  updateCall() {
    if (this.state !== 'play' || this.tilted) return;
    const c = this.call;
    if (c) {
      if (this.time > c.until || this.mbActive) {
        this.call = null;
        this.nextCall = this.time + 25 + Math.random() * 15;
        this.fx('callEnd', { god: c.god });
        this.sfx('callEnd');
      }
      return;
    }
    if (this.mbActive || this.time < this.nextCall || this.w.balls.length !== 1 || this.w.balls[0].state !== 'play') return;
    const ids = Object.keys(CALL_HINT);
    const open = ids.filter((g) => !this.godDone[g]);
    const pool = open.length ? open : ids;
    const god = pool[Math.floor(Math.random() * pool.length)];
    const dur = 14;
    this.call = { god, until: this.time + dur };
    this.fx('godCall', { god, dur });
    this.sfx('godCall', { god });
    this.msg(`${GOD[god].name} T'APPELLE`, CALL_HINT[god], { dur: 2.6, style: 'flash', color: GOD[god].color });
  }

  grantGift(god) {
    this.call = null;
    this.nextCall = this.time + 30 + Math.random() * 15;
    this.add(100000);
    switch (god) {
      case 'zeus': this.raisePillar(20); break;
      case 'poseidon': this.saveUntil = Math.max(this.saveUntil, this.time + 15); break;
      case 'athena': this.w.mag.aegisL.on = this.w.mag.aegisR.on = true; break;
      case 'ares': this.w.mag.forge.on = true; break;
      case 'apollon': this.bonusMult = Math.min(6, this.bonusMult + 1); break;
      case 'hermes': this.doubleUntil = this.time + 20; break;
      case 'hades': this.add(500000); break;
    }
    const [t, sub] = GIFT[god];
    this.msg(t, sub, { dur: 2.2, style: 'flash', color: GOD[god].color });
    this.fx('gift', { god });
    this.fx('title', { text: 'DON DIVIN', sub: t, color: GOD[god].color, small: true });
    this.sfx('gift', { god });
    this.giftCount = (this.giftCount || 0) + 1;
    if (this.giftCount % 3 === 0 && !this.mbActive) {
      this.after(2.4, () => this.msg('LES DIEUX SE RÉUNISSENT', 'CONSEIL DES DIEUX !', { dur: 1.8, style: 'flash' }));
      this.after(3.6, () => this.startDivineMB());
    }
  }

  raisePillar(sec) {
    const was = this.w.pillar.enabled;
    this.pillarUntil = Math.max(this.pillarUntil, this.time + sec);
    this.w.pillar.enabled = true;
    if (!was) { this.sfx('pillarUp'); this.fx('pillarUp'); this.after(0.8, () => this.msg('PILIER DE ZEUS', `${Math.round(sec)} SECONDES`, { dur: 1.4 })); }
  }
  on_pillar(e) { if (!this.tilted) this.add(10000); this.sfx('pillarHit'); this.fx('pillarHit', e); }
  on_disc() { if (!this.tilted) this.add(1500); this.sfx('disc'); this.fx('disc'); }
  on_hopDone(e) {
    const b = e.ball;
    if (b.thrown) {
      const god = b.thrown; b.thrown = null;
      if (!this.tilted) this.add(25000);
      this.sfx('rescueAct', { god });
      this.fx('thrownLand', { god, x: b.x, y: b.y });
      return;
    }
    this.sfx('land'); this.fx('hopDone', e);
  }

  // ───────────────────────── gouffres, kickbacks, cage de Cronos ─────────────────────────
  openGouffres(sec) {
    if (this.tilted) return;
    const was = this.time < this.gouffreUntil;
    this.gouffreUntil = Math.max(this.gouffreUntil, this.time + sec);
    if (!was && !this.mbActive) { this.msg('LES GOUFFRES', "S'OUVRENT", { dur: 1.2 }); this.sfx('stone'); }
  }

  on_portalIn(e) {
    this.sfx('portalIn', { id: e.id });
    this.fx('portalIn', e);
    if (this.tilted) return;
    this.add(25000);
    if (e.id === 'tartare' && this.lockLit && !this.mbActive) {
      if (this.locked >= 2) {
        this.lockLit = false;
        this.after(0.4, () => this.startDivineMB());
      } else this.lockBall(e.ball);
    }
  }

  on_portalOut(e) {
    this.sfx('portalOut', { id: e.id });
    this.fx('portalOut', e);
    if (this.tilted) return;
    const p = this.w.portals.find((q) => q.id === e.id);
    const v = this.mbActive ? 150000 : 75000;
    this.add(v);
    this.progress(p.god, 1);
    if (!this.mbActive && !this.lockLit && this.locked < 3) {
      this.lockLit = true;
      this.msg('CAGE DE CRONOS', 'VERROU ALLUMÉ AU TARTARE', { dur: 1.8, color: '#b45cff' });
    } else if (!this.mbActive) this.msg(e.id === 'tartare' ? 'TRAVERSÉE DU TARTARE' : "RACCOURCI D'HERMÈS", fmt(v * this.level), { dur: 1.2 });
  }

  lockBall(b) {
    this.locked++;
    this.lockLit = false;
    b.state = 'gone';
    this.add(100000);
    this.msg(`BILLE ${this.locked} CAPTURÉE`, this.locked >= 2 ? 'LA PROCHAINE LIBÈRE LES DIEUX' : 'CAGE DE CRONOS', { dur: 2.2, style: 'flash', color: '#b45cff' });
    this.fx('title', { text: 'CAGE DE CRONOS', sub: `BILLE ${this.locked} RETENUE`, color: '#b45cff', small: true });
    this.sfx('lock');
    this.fx('lock', { n: this.locked });
    this.autoLaunch(1.2);
  }

  on_kickback(e) {
    this.sfx('kickback', { id: e.id });
    this.fx('kickback', e);
    if (this.tilted) return;
    this.add(15000);
    this.msg(e.id === 'kbR' ? "CATAPULTE D'HERMÈS" : "BOUCLIER D'ATHÉNA", 'LA BILLE REVIENT', { dur: 1.4 });
  }

  // ── portail de l'Olympe au cœur du temple d'Arès ──
  openTemplePortal(sec = 30) {
    const tp = this.w.templePortal;
    if (!tp || this.mbActive || this.tilted || this.state !== 'play') return;
    tp.open = true;
    this.portalUntil = this.time + sec;
    this.msg("PORTAIL DE L'OLYMPE", 'OUVERT AU TEMPLE !', { dur: 2.2, style: 'flash', color: '#ffd23f' });
    this.fx('title', { text: "PORTAIL DE L'OLYMPE", sub: 'VISE LE CŒUR DU TEMPLE', color: '#ffd23f', small: true });
    this.sfx('pillarUp');
    this.fx('templePortalOpen');
  }

  on_templePortal(e) {
    this.sfx('portalIn', { id: 'temple' });
    this.fx('templePortal', e);
    if (this.tilted) { e.ball.state = 'gone'; this.autoLaunch(0.8); return; }
    this.add(500000);
    this.portalUntil = 0;
    this.after(1.3, () => this.startDeluge(e.ball));
  }

  // le déluge divin : 10 billes lancées par les dieux
  startDeluge(captured) {
    if (captured) captured.state = 'gone';
    if (this.state !== 'play' || this.endingBall) return;
    this.mbActive = true;
    this.divineMB = true;
    this.deluge = true;              // une Titanomachie ou une Ascension déjà gagnée reste prête pour après
    for (const m of MAJOR) this.jackpotLit[m] = true;
    this.superLit = false;
    this.jackpots = 0;
    this.saveUntil = Math.max(this.saveUntil, this.time + 12);
    this.raisePillar(20);
    this.pendingLaunches++;          // la partie ne se termine pas pendant les lancers
    this.msg('LE DÉLUGE DIVIN', '10 BILLES !', { dur: 3.2, style: 'flash' });
    this.fx('title', { text: 'LE DÉLUGE DIVIN', sub: 'DIX BILLES · JACKPOTS × 2', color: '#ffd23f', big: true });
    this.sfx('multiball');
    this.fx('deluge');
    LAND10.forEach((land, i) => this.after(0.9 + i * 0.32, () => {
      this.throwBall(DELUGE_GODS[i], land);
      if (i === LAND10.length - 1) this.pendingLaunches--;
    }));
  }

  // le conseil des dieux : les billes retenues sont libérées, les statues lancent des billes sur la table
  startDivineMB() {
    if (this.mbActive || this.state !== 'play' || this.tilted || this.endingBall) return;
    this.mbActive = true;
    this.divineMB = true;
    for (const m of MAJOR) this.jackpotLit[m] = true;
    this.superLit = false;
    this.jackpots = 0;
    this.saveUntil = Math.max(this.saveUntil, this.time + 20);
    this.raisePillar(15);
    this.msg('LE CONSEIL DES DIEUX', 'MULTIBILLE DIVIN !', { dur: 3, style: 'flash' });
    this.fx('title', { text: 'LE CONSEIL DES DIEUX', sub: 'MULTIBILLE DIVIN · JACKPOTS × 2', color: '#ffd23f', big: true });
    this.sfx('multiball');
    this.fx('divineMB');
    const fromCage = this.locked;
    const n = Math.min(3, Math.max(2, fromCage) + (this.ascension ? 1 : 0));
    this.locked = 0;
    this.lockLit = false;
    const pool = GODS.map((g) => g.id).filter((g) => g !== 'hades').sort(() => Math.random() - 0.5);
    for (let i = 0; i < n; i++) {
      const god = i < fromCage ? 'hades' : pool[i];
      this.after(0.9 + i * 0.75, () => this.throwBall(god, LAND[i % LAND.length]));
    }
  }

  throwBall(god, land) {
    if (this.state !== 'play' || this.endingBall) return;
    let x0, y0, h0;
    if (god === 'hades') ({ x: x0, y: y0, h: h0 } = CAGE);
    else { const p = STATUE_AT[god]; x0 = p[0]; y0 = p[1]; h0 = p[2]; }
    const b = this.w.addBall(x0, y0);
    b.h = h0;
    b.thrown = god;
    this.w.hop(b, land[0], land[1], 13, 1.2);
    this.fx('godThrow', { god, x0, y0, h0, x1: land[0], y1: land[1], ball: b });
    this.sfx('whoosh');
  }
  on_magnetGrab(e) {
    const m = this.w.mag[e.id], b = e.ball;
    this.sfx('magnet');
    if (e.id === 'forge') {
      m.on = false;
      this.add(50000);
      this.fx('forgeGrab', e);
      this.fx('title', { text: 'FORGE', sub: "D'HÉPHAÏSTOS", color: '#ff7a2a', small: true });
      this.msg("FORGE D'HÉPHAÏSTOS", fmt(50000 * this.level), { dur: 1.6 });
      // la forge relance vers la rampe d'un dieu pas encore conquis (sinon en alternance)
      let side = this.forgeSide++ % 2;
      if (!this.godDone.poseidon && this.godDone.hermes) side = 0;
      if (this.godDone.poseidon && !this.godDone.hermes) side = 1;
      this.after(1.6, () => {
        if (b.state !== 'magnet') return;
        const a = ((side === 0 ? 126.5 : 53.5) * Math.PI) / 180;
        this.w.fling(b, Math.cos(a) * 340, Math.sin(a) * 340);
        this.sfx('forge');
        this.fx('forgeFling', { side });
      });
    } else {
      this.w.mag.aegisL.on = this.w.mag.aegisR.on = false;
      this.add(25000);
      this.fx('aegis', e);
      this.fx('title', { text: 'ÉGIDE', sub: 'ATHÉNA TE SAUVE', color: '#b8c8ff', small: true });
      this.msg("ÉGIDE D'ATHÉNA", 'BALLE SAUVÉE', { dur: 1.6, style: 'flash', color: '#b8c8ff' });
      this.after(0.6, () => { if (b.state === 'magnet') { this.w.hop(b, m.to[0], m.to[1], 4, 0.75); this.sfx('hop'); } });
    }
  }

  on_tunnelEnter(e) { this.sfx('tunnel'); this.fx('tunnelEnter', e); }
  // Ailes d'Hermès : la rampe d'Hermès allumée dévie la bille dans le looping (posé dans la physique)
  setWings(on) {
    this.wingsLit = on; this.wingsRamps = 0;
    if (this.w.divert) this.w.divert.rampR = on ? this.w.loopDef : null;
  }
  on_skyEnter(e) {
    if (e.id === 'hermes') {
      this.wingsRuns = (this.wingsRuns || 0) + 1;
      this.setWings(false);
      this.sfx('helios'); this.fx('skyEnter', e);
      this.msg("LES AILES D'HERMÈS", 'LOOPING DIVIN', { dur: 2, style: 'flash', color: '#5dffa8' });
      return;
    }
    this.heliosRuns = (this.heliosRuns || 0) + 1;
    this.sfx('helios'); this.fx('skyEnter', e);
    this.msg("LE CHAR D'HÉLIOS", 'LA COURSE DU SOLEIL', { dur: 2.4, style: 'flash', color: '#ffc23a' });
  }
  on_skySun(e) {
    if (this.tilted) return;
    if (e.id === 'hermes') {
      const v = 300000 * this.wingsRuns;
      this.add(v); this.sfx('skill'); this.fx('skySun', e);
      this.msg("LOOPING D'HERMÈS", fmt(v * this.level), { dur: 1.6, style: 'flash', color: '#5dffa8' });
      return;
    }
    const v = 500000 * this.heliosRuns;
    this.add(v);
    this.sfx('skill'); this.fx('skySun', e);
    this.msg('ANNEAU DU SOLEIL', fmt(v * this.level), { dur: 1.8, style: 'flash', color: '#ffd23f' });
  }
  on_skyDone(e) {
    if (e.id === 'hermes') return;     // la bille finit la rampe : le tir est compté à son arrivée
    this.sfx('tunnelOut'); this.fx('skyDone', e);
    if (!this.tilted) this.add(100000);
  }
  on_tunnelDone(e) {
    this.sfx('tunnelOut');
    this.fx('tunnelDone', e);
    if (!this.tilted) this.add(25000);
  }

  on_rampEnter(e) { this.sfx('rampUp'); this.fx('rampEnter', e); }
  on_rampFail() { this.sfx('rampFail'); }
  on_rampDone(e) {
    this.sfx('rampDown');
    if (this.tilted) return;
    this.majorShot(e.id);
    if (e.id === 'rampR' && !this.wingsLit && ++this.wingsRamps >= 2) {
      this.setWings(true);
      this.msg("AILES D'HERMÈS PRÊTES", 'RAMPE DROITE', { dur: 2.2, color: '#5dffa8' });
      this.fx('wingsLit');
    }
  }

  majorShot(id) {
    const god = id.startsWith('ramp') ? (id === 'rampL' ? 'poseidon' : 'hermes') : 'apollon';
    const isRamp = id.startsWith('ramp');
    this.add(isRamp ? 50000 : 40000);
    if (isRamp) this.stats.ramps++; else this.stats.orbits++;
    this.fx('shot', { id, god });
    // combos
    if (this.time - this.lastMajor < 4) {
      this.combo++;
      this.add(50000 * this.combo);
      this.sfx('combo', { n: this.combo });
      if (!this.mbActive) this.msg(`COMBO × ${this.combo + 1}`, fmt(50000 * this.combo * this.level), { dur: 1.3 });
    } else this.combo = 0;
    this.lastMajor = this.time;
    if (this.mbActive && this.jackpotLit[id]) {
      this.jackpotLit[id] = false;
      this.jackpots++;
      const v = (1000000 + 250000 * this.jackpots) * (this.finale ? 2 : 1) * (this.divineMB ? 2 : 1);
      this.add(v);
      this.msg('JACKPOT', fmt(v * this.level), { dur: 2, style: 'flash' });
      this.fx('title', { text: 'JACKPOT', sub: fmt(v * this.level), color: GOD[god].color });
      this.sfx('jackpot');
      this.fx('jackpot', { god });
      if (MAJOR.every((m) => !this.jackpotLit[m])) {
        this.superLit = true;
        this.msg('SUPER JACKPOT', "AU PORTAIL D'HADÈS", { dur: 2.2 });
      }
    } else if (!this.godDone[god] || isRamp) {
      if (!this.mbActive && this.combo === 0) this.msg(SHOT_NAME[id], fmt((isRamp ? 50000 : 40000) * this.level), { dur: 1.1 });
    }
    this.progress(god, 1);
  }

  on_scoop(e) {
    const ball = e.ball;
    this.sfx('scoop');
    this.fx('scoop');
    let hold = 1.3;
    if (!this.tilted) {
      this.add(75000);
      this.progress('hades', 1);
      if (this.mbActive && this.superLit) {
        this.superLit = false;
        const v = 5000000 * (this.finale ? 2 : 1);
        this.add(v);
        this.msg('SUPER JACKPOT', fmt(v * this.level), { dur: 3, style: 'flash' });
        this.fx('title', { text: 'SUPER JACKPOT', sub: fmt(v * this.level), color: '#ffffff', big: true });
        this.sfx('superJackpot');
        this.fx('jackpot', { god: 'zeus', big: true });
        for (const m of MAJOR) this.jackpotLit[m] = true;
        hold = 2.2;
      } else if (this.mbReady && !this.mbActive) {
        hold = 3.2;
        this.startMultiball();
      } else if (this.extraLit) {
        this.extraLit = false;
        this.extraBalls++;
        this.msg('BALLE', 'SUPPLÉMENTAIRE', { dur: 2.5, style: 'flash' });
        this.fx('title', { text: 'BALLE BONUS', sub: 'REJOUEZ !', color: '#5dffa8' });
        this.sfx('extraBall');
        hold = 2.2;
      } else {
        this.msg("PORTAIL D'HADÈS", fmt(75000 * this.level), { dur: 1.2 });
      }
    }
    this.after(hold, () => {
      // le monte-charge envoie la bille dans le tunnel d'Hadès
      this.w.sendTunnel(ball);
      this.sfx('kick');
      this.fx('eject');
    });
  }

  on_drain() {
    const left = this.ballsInPlay();
    if (this.state !== 'play') return;
    if (!this.tilted && this.saveUntil > this.time && !this.endingBall && !(this.deluge && left > 3)) {
      this.msg('ZEUS TE PROTÈGE', 'BALLE SAUVÉE', { dur: 1.8, style: 'flash' });
      this.fx('title', { text: 'BALLE SAUVÉE', sub: 'ZEUS TE PROTÈGE', color: '#7fe0ff', small: true });
      this.sfx('save');
      this.autoLaunch(0.8);
      return;
    }
    if (this.mbActive && left <= 1) this.endMultiball();
    if (left === 0) { this.fx('drain'); this.endBall(); }
    else this.sfx('drainSoft');
  }

  // ───────────────────────── dieux ─────────────────────────
  progress(god, n) {
    if (this.tilted) return;
    if (this.call && this.call.god === god) this.grantGift(god);
    const g = GOD[god];
    this.godProg[god] += n;
    if (!this.godDone[god] && this.godProg[god] >= g.goal) {
      this.godDone[god] = true;
      this.godsCompleted++;
      if ((this.godsCompleted === 3 || this.godsCompleted === 7) && (this.rescues || 0) < 2) { this.rescues = (this.rescues || 0) + 1; this.after(3.2, () => this.msg('SAUVETAGE DIVIN', `${GOD[god].name} VEILLE SUR TOI`, { dur: 1.6, color: GOD[god].color })); }
      this.stats.gods++;
      const v = 250000 * this.godsCompleted;
      this.add(v);
      this.msg(`FAVEUR ${god === 'athena' || god === 'apollon' || god === 'ares' || god === 'hermes' || god === 'hades' ? "D'" : 'DE '}${g.name}`, fmt(v * this.level), { dur: 2.4, style: 'flash', color: g.color });
      this.sfx('god', { god });
      this.fx('god', { god });
      this.fx('title', { text: g.name, sub: 'T’ACCORDE SA FAVEUR', color: g.color });
      const done = this.godsCompleted;
      if (done === GODS.length) {
        this.ascension = true;
        this.mbReady = true;
        this.after(2.5, () => this.msg('ASCENSION', "PORTAIL D'HADÈS → OLYMPE", { dur: 3, style: 'flash' }));
      } else if (done === 3 || done === 6) {
        this.mbReady = true;
        this.after(2.5, () => this.msg('TITANOMACHIE', "PRÊTE AU PORTAIL D'HADÈS", { dur: 2.8, style: 'flash' }));
      }
      if (done === 5) {
        this.extraLit = true;
        this.after(5.2, () => this.msg('BALLE SUPPLÉMENTAIRE', "ALLUMÉE AU PORTAIL", { dur: 2 }));
      }
    }
  }

  startMultiball() {
    this.mbReady = false;
    this.mbActive = true;
    this.finale = this.ascension;
    if (this.finale) this.finales++;
    const extra = this.ascension ? 3 : 2;
    this.msg(this.ascension ? 'ASCENSION' : 'TITANOMACHIE', 'MULTIBALL !', { dur: 3, style: 'flash' });
    this.fx('title', { text: this.ascension ? 'ASCENSION' : 'TITANOMACHIE', sub: 'MULTIBALL', color: '#ffd23f', big: true });
    this.sfx('multiball');
    this.fx('multiball');
    for (const m of MAJOR) this.jackpotLit[m] = true;
    this.superLit = false;
    this.jackpots = 0;
    this.saveUntil = this.time + 18;
    this.raisePillar(12);
    for (let i = 0; i < extra; i++) this.autoLaunch(1.2 + i * 1.4);
  }

  endMultiball() {
    this.mbActive = false;
    this.divineMB = false;
    this.deluge = false;
    this.jackpotLit = {};
    this.superLit = false;
    this.msg('FIN DU MULTIBALL', `${this.jackpots} JACKPOT${this.jackpots > 1 ? 'S' : ''}`, { dur: 2 });
    this.finirFinale();
  }

  // niveau suivant seulement après l'Ascension elle-même : gagnée pendant un autre multibille, elle était sautée
  finirFinale() {
    if (this.finale) {
      this.finale = false;
      this.ascension = false;
      this.level++;
      for (const g of GODS) { this.godDone[g.id] = false; this.godProg[g.id] = 0; }
      this.godsCompleted = 0;
      this.after(2.2, () => this.msg(`NIVEAU ${this.level}`, `SCORES × ${this.level}`, { dur: 2.5, style: 'flash' }));
    }
  }

  endBall() {
    if (this.endingBall) return;
    this.endingBall = true;
    this.finirFinale();           // billes perdues toutes ensemble, ou tilt
    this.mbActive = false;
    this.divineMB = false;
    this.deluge = false;
    this.sfx('drain');
    const s = this.stats;
    const lines = this.tilted ? [] : [
      ['BUMPERS', s.bumpers * 1000],
      ['RAMPES', s.ramps * 25000],
      ['ORBITES', s.orbits * 20000],
      ['CIBLES', s.targets * 5000],
      ['DIEUX', s.gods * 150000],
    ];
    let total = lines.reduce((a, l) => a + l[1], 0);
    let t = 0.6;
    for (const [name, v] of lines) {
      this.after(t, () => { this.msg(`BONUS ${name}`, fmt(v * this.level), { dur: 0.55 }); this.sfx('bonusTick'); });
      t += 0.6;
    }
    if (!this.tilted) {
      this.after(t, () => {
        this.msg(`TOTAL × ${this.bonusMult}`, fmt(total * this.bonusMult * this.level), { dur: 1.2 });
        this.score += total * this.bonusMult * this.level;
        this.sfx('bonusTotal');
      });
      t += 1.4;
    } else t = 3;
    this.after(t, () => {
      if (this.extraBalls > 0) {
        this.extraBalls--;
        this.msg('REJOUEZ', 'MÊME JOUEUR', { dur: 1.8, style: 'flash' });
        this.newBall();
        return;
      }
      if (this.ball >= BALLS_PER_GAME) return this.gameOver();
      this.ball++;
      this.newBall();
    });
  }

  gameOver() {
    this.state = 'over';
    for (const f of this.w.flippers) f.pressed = false;
    const record = this.score > this.high;
    if (record) { this.high = this.score; localStorage.setItem('olympos.high', String(this.high)); }
    this.msg(record ? 'NOUVEAU RECORD' : 'FIN DE PARTIE', fmt(this.score), { dur: 5, style: 'flash' });
    this.sfx('gameOver');
    this.hooks.onGameOver && this.hooks.onGameOver(record);
  }

  // ───────────────────────── lampes ─────────────────────────
  // 0 éteinte, 1 allumée, 2 clignote lentement, 3 clignote vite
  lamp(id) {
    if (this.state === 'attract' || this.state === 'over') return 4; // animation d'attente
    if (id.startsWith('god_')) {
      const g = id.slice(4);
      if (this.godDone[g]) return 1;
      return this.godProg[g] >= GOD[g].goal - 1 && this.godProg[g] > 0 ? 2 : 0;
    }
    const godArrow = (g) => (this.call && this.call.god === g ? 3 : this.godDone[g] ? 0 : this.godProg[g] >= GOD[g].goal - 1 ? 2 : 1);
    switch (id) {
      case 'arrow_rampL': return this.mbActive && this.jackpotLit.rampL ? 3 : godArrow('poseidon');
      case 'arrow_rampR': return this.mbActive && this.jackpotLit.rampR ? 3 : this.wingsLit ? 2 : godArrow('hermes');
      case 'arrow_orbitL': return this.mbActive && this.jackpotLit.orbitL ? 3 : godArrow('apollon');
      case 'arrow_orbitR': return this.mbActive && this.jackpotLit.orbitR ? 3 : this.heliosLit ? 2 : godArrow('apollon');
      case 'arrow_ares': return godArrow('ares');
      case 'arrow_athena': return godArrow('athena');
      case 'arrow_hades': return this.superLit || this.mbReady || this.extraLit ? 3 : godArrow('hades');
      case 'mb': return this.mbReady ? 3 : this.mbActive ? 2 : 0;
      case 'save': return this.saveUntil > this.time ? (this.saveUntil - this.time < 3 ? 3 : 1) : this.saveArmed ? 1 : 0;
      case 'extra': return this.extraLit ? 2 : this.extraBalls > 0 ? 1 : 0;
      case 'zeus': return this.godDone.zeus ? 1 : 0;
      case 'pillar': return this.w.pillar.enabled ? (this.pillarUntil - this.time < 3 ? 3 : 1) : 0;
      case 'forge': return this.w.mag.forge.on ? 3 : this.w.mag.forge.held ? 1 : 0;
      case 'aegisL': case 'aegisR': return this.w.mag[id].on ? 2 : this.w.mag[id].held ? 3 : 0;
    }
    if (id.startsWith('lane')) {
      const i = Number(id.slice(4));
      if (this.skillLane === i && this.skillUntil > this.time) return 3;
      return this.lanesLit[i] ? 1 : 0;
    }
    if (id.startsWith('mult')) return this.bonusMult >= Number(id.slice(4)) ? 1 : 0;
    if (id.startsWith('stand')) return this.standLit[Number(id.slice(5)) - 1] ? 1 : 2 * 0;
    return 0;
  }
}
