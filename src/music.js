// Musique adaptative « La guerre des dieux » : thème original en mode hijaz (phrygien dominant),
// mesures boiteuses grecques (7/8, 3+3+2), tambours de guerre, cordes martelées, cuivres, cris du chœur,
// aulos et lyre. La partition se construit en direct selon le jeu : l'énergie de la bille ajoute des
// couches, chaque dieu conquis ajoute son instrument, la Titanomachie passe en bataille rapide,
// l'Ascension en fanfare lydienne, le tunnel d'Hadès plonge la musique sous terre.
export const NOTE = (m) => 440 * Math.pow(2, (m - 69) / 12);

// modes (intervalles depuis la tonique)
const MODES = {
  phrygienDom: [0, 1, 4, 5, 7, 8, 10],     // « hijaz » : ré mi♭ fa♯ sol la si♭ do
  lydien: [0, 2, 4, 6, 7, 9, 11],          // lumineux, pour l'Ascension
};

// len : doubles-croches par mesure ; acc : débuts des temps boiteux
const STATES = {
  attract: { bpm: 84, len: 16, acc: [0, 6, 12], swing: 0.05, mode: 'phrygienDom', root: 50, prog: [0, 0, 1, 0, 0, 0, 1, 0] },
  play: { bpm: 140, len: 14, acc: [0, 4, 8], mode: 'phrygienDom', root: 50, prog: [0, 0, 4, 0, 5, 6, 1, 0] },
  battle: { bpm: 166, len: 16, acc: [0, 6, 12], mode: 'phrygienDom', root: 50, prog: [0, 1, 0, 6, 5, 6, 1, 0] },
  ascension: { bpm: 128, len: 12, acc: [0, 6], mode: 'lydien', root: 53, prog: [0, 4, 5, 3, 0, 1, 4, 0] },
  underworld: { bpm: 76, len: 20, acc: [0, 6, 12], mode: 'phrygienDom', root: 45, prog: [0, 1, 0, 1, 6, 5, 1, 0] },
};

// ── thème « Hymne de guerre » (degrés absolus, 7 = octave ; [pas, degré, durée en pas]) sur 8 mesures de 7/8 ──
const THEME = [
  [[0, 7, 3], [4, 8, 2], [6, 9, 2], [8, 10, 3], [11, 9, 1], [12, 8, 2]],
  [[0, 9, 4], [4, 8, 2], [6, 7, 2], [8, 7, 6]],
  [[0, 11, 3], [4, 12, 2], [6, 11, 2], [8, 10, 3], [11, 9, 1], [12, 10, 2]],
  [[0, 11, 8], [8, 12, 2], [10, 11, 2], [12, 9, 2]],
  [[0, 12, 3], [4, 11, 2], [6, 12, 2], [8, 13, 3], [11, 12, 1], [12, 11, 2]],
  [[0, 13, 4], [4, 12, 2], [6, 11, 2], [8, 10, 6]],
  [[0, 8, 2], [2, 9, 2], [4, 10, 2], [6, 9, 2], [8, 8, 3], [11, 9, 1], [12, 8, 2]],
  [[0, 7, 8], [8, 4, 2], [10, 6, 2], [12, 7, 2]],
];
// cors de la Titanomachie : une note par temps (null = tenue)
const HORNS = [[7, null, 8, 9], [10, null, 9, 8], [9, null, null, null], [8, 7, 8, 6], [7, null, 12, 11], [10, null, 9, 10], [11, null, null, null], [12, 11, 9, 7]];
// fanfare de l'Ascension (6/8)
const FANFARE = [
  [[0, 7, 6], [6, 9, 3], [9, 11, 3]], [[0, 11, 4], [4, 12, 2], [6, 13, 6]],
  [[0, 14, 6], [6, 13, 3], [9, 11, 3]], [[0, 12, 9], [9, 11, 3]],
];
// cordes martelées (degrés relatifs à l'accord, 7 = octave)
const OSTI = {
  play: [0, 0, 7, 0, 0, 0, 7, 0, 0, 0, 4, 0, 7, 4],
  battle: [0, 0, 7, 0, 0, 7, 0, 0, 4, 0, 7, 0, 0, 7, 4, 7],
  ascension: [0, 4, 7, 4, 0, 4, 0, 4, 7, 4, 9, 7],
  attract: [0, null, 0, null, 7, null, 0, null, 0, null, 4, null, 7, null, 4, null],
};

// notes échantillonnées : place des arguments t (instant) et v (volume), durée totale, nombre de variantes
const NOTES = {
  aulos: { t: 1, v: 3, len: ([, , dur]) => dur + 0.2 }, flute: { t: 1, v: 3, len: ([, , dur]) => dur + 0.12 },
  taiko: { t: 0, v: 1, len: () => 0.8, n: 2 }, snare: { t: 0, v: 1, len: () => 0.2, n: 3 }, tom: { t: 0, v: 2, len: () => 0.36 },
  anvil: { t: 0, v: 1, len: () => 0.57 }, boom: { t: 0, v: 1, len: () => 0.96 }, spicc: { t: 1, v: 2, len: () => 0.21 },
  shout: { t: 0, v: 2, len: () => 0.4 }, braam: { t: 1, v: 3, len: ([, , dur]) => dur * 1.4 + 0.06 }, timpani: { t: 0, len: () => 1.56 },
  krotala: { t: 0, v: 1, len: () => 0.1, n: 3 }, lyre: { t: 1, v: 2, len: () => 0.96 }, bell: { t: 1, v: 2, len: () => 2.31 },
  drone: { t: 1, v: 3, len: ([, , dur]) => dur + 0.56 }, choirPad: { t: 1, v: 3, len: ([, , dur]) => dur * 1.25 + 0.06 },
  brass: { t: 1, v: 3, len: ([, , dur]) => dur + Math.min(0.3, dur * 0.6) + 0.06 },
};

export class Music {
  constructor(snd) {
    this.s = snd;
    this.c = null;
    this.state = 'attract'; this.want = 'attract';
    this.gods = {}; this.level = 1;
    this.energy = 0;
    this.pos = 0; this.bar = 0; this.next = 0;
    this.lament = 0;
    this.hits = 0; this.late = 0; this.skipped = 0;
    // les partitions des tables à thème ajoutent leurs instruments et leurs états
    this.NT = { ...NOTES, ...(new.target.NOTES || {}) }; this.ST = new.target.STATES || STATES;
    if (snd.bank) for (const n of Object.keys(this.NT)) this[n] = (...a) => this.sample(n, a);
  }

  // branchement sur la sortie audio (au premier geste du joueur)
  connect(c) {
    this.c = c;
    const snd = this.s;
    // chaîne : compresseur (punch) → filtre global (sous terre, ralenti) → bus musique
    this.comp = c.createDynamicsCompressor();
    this.comp.threshold.value = -20; this.comp.ratio.value = 3.5; this.comp.attack.value = 0.004; this.comp.release.value = 0.18;
    this.filter = c.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 18000; this.filter.Q.value = 0.7;
    this.out = c.createGain(); this.out.gain.value = 1.15;
    this.out.connect(this.comp).connect(this.filter).connect(snd.musicBus);
    this.wet = c.createGain(); this.wet.gain.value = 0.3;
    this.out.connect(this.wet).connect(snd.verb);
    this.next = c.currentTime + 0.2;
    this.timer = setInterval(() => this.tick(), 50);
  }

  // ── notes échantillonnées ──
  // même partition, mêmes instruments : chaque note différente est synthétisée une fois hors ligne puis rejouée.
  // volume : arrondi à la puissance de deux (l'écart est rattrapé par un gain), pour ne pas multiplier les échantillons
  sample(name, a) {
    const N = this.NT[name], raw = Object.getPrototypeOf(this)[name], bank = this.s.bank;
    if (!bank.ok) { if (!this.collect) raw.apply(this, a); return; }
    const args = a.slice(), t = args[N.t];
    args[N.t] = 0;
    let gain = 1;
    if (N.v !== undefined) { const q = Math.pow(2, Math.round(Math.log2(Math.max(1e-4, a[N.v])))); gain = a[N.v] / q; args[N.v] = q; }
    if (name === 'spicc') args[3] = Math.round((args[3] ?? 1) * 5) / 5;
    const keyOf = (v) => `${name}|${args.map((x) => (Array.isArray(x) ? x.map((y) => y.toFixed(1)).join('+') : typeof x === 'number' ? +x.toFixed(3) : x)).join('|')}|${v}`;
    const build = (off) => {
      const c = this.c, out = this.out;
      this.c = off; this.out = off.destination;
      try { raw.apply(this, args); } finally { this.c = c; this.out = out; }
    };
    if (this.collect) { for (let v = 0; v < (N.n || 1); v++) bank.want(keyOf(v), N.len(args), 1, build); return; }
    const c = this.c, at = c.currentTime + t, key = keyOf(Math.floor(Math.random() * (N.n || 1)));
    const start = (b) => {
      const s = c.createBufferSource(); s.buffer = b;
      if (Math.abs(gain - 1) < 0.01) s.connect(this.out); else { const g = c.createGain(); g.gain.value = gain; s.connect(g).connect(this.out); }
      this.s.inMusic = true;
      try { s.start(at); } finally { this.s.inMusic = false; }
      this.hits++;
    };
    const b = bank.get(key);
    if (b) start(b);
    // pas encore prête : rendue en priorité ; l'avance de l'ordonnanceur laisse largement le temps
    else bank.want(key, N.len(args), 1, build, true, (r) => { if (at > c.currentTime + 0.003) start(r); else this.late++; });
  }

  // parcourt la partition sans la jouer, pour préparer ses notes en tâche de fond
  warm(states = ['attract', 'play', 'battle', 'ascension'], level = 1) {
    if (!this.s.bank) return;
    const keep = {}; for (const k of ['state', 'want', 'gods', 'level', 'energy', 'pos', 'bar', 'lament']) keep[k] = this[k];
    this.collect = true;
    try {
      this.level = level; this.lament = 0;
      const all = { zeus: 1, poseidon: 1, athena: 1, ares: 1, apollon: 1, hermes: 1, hades: 1, ...(this.s.motifs || {}) };
      for (const st of states) {
        const cfg = this.ST[st], sp = 60 / cfg.bpm / 4;
        this.state = this.want = st;
        for (const [gods, E] of [[{}, 0.1], [{}, 0.6], [all, 1]]) for (this.bar = 0; this.bar < 8; this.bar++) for (this.pos = 0; this.pos < cfg.len; this.pos++) {
          this.gods = gods; this.energy = E; this.play(cfg, 0, sp);
        }
        if (st !== 'attract') this.transition(st === 'play' ? 'attract' : 'play', st, 0);
      }
    } finally { this.collect = false; Object.assign(this, keep); }
  }

  // ── état fourni par le jeu à chaque image ──
  update(o) {
    if (!this.c) return;
    this.want = o.state;
    this.gods = o.gods || {};
    if ((o.level || 1) !== this.level) { this.level = o.level || 1; if (this.level <= 5) this.warm(['play', 'battle'], this.level); }
    // timbre : assourdi sous terre et pendant un ralenti, sans toucher au tempo. Consigne envoyée seulement
    // quand elle change (60 automations par seconde s'empilaient dans le fil audio)
    const mood = o.slow ? 'slow' : o.under || o.state === 'underworld' ? 'under' : 'clair';
    if (mood !== this.mood) {
      this.mood = mood;
      const now = this.c.currentTime;
      const [cut, wet, tc] = { slow: [2600, 0.5, 0.12], under: [1800, 0.7, 0.25], clair: [18000, 0.3, 0.2] }[mood];
      for (const [p, v] of [[this.filter.frequency, cut], [this.wet.gain, wet]]) { p.cancelScheduledValues(now); p.setTargetAtTime(v, now, tc); }
    }
    this.tick();     // l'image fait aussi avancer la partition : elle ne dépend plus du seul minuteur
  }
  excite(x) { this.energy = Math.min(1, this.energy + x); }
  drain() { this.lament = 1; }

  deg(cfg, d, oct = 0) {
    const sc = Array.isArray(cfg.mode) ? cfg.mode : MODES[cfg.mode];
    const lvl = this.want === 'play' || this.want === 'battle' ? Math.min(4, this.level - 1) * 2 : 0;
    return cfg.root + lvl + sc[((d % 7) + 7) % 7] + 12 * (oct + Math.floor(d / 7));
  }

  // ── ordonnanceur (doubles-croches) ──
  tick() {
    const c = this.c, s = this.s;
    if (!s.musicOn || s.muted) { this.next = Math.max(this.next, c.currentTime + 0.05); return; }
    // avance : une image lente (ou plusieurs) ne fait plus arriver les notes en retard
    if (c.state === undefined || c.state === 'running') this.schedule(c.currentTime + (s.mobile ? 0.8 : 0.6));
  }
  schedule(until) {
    this.s.inMusic = true;
    try { this.scheduleSteps(until); } finally { this.s.inMusic = false; }
  }
  scheduleSteps(until) {
    const c = this.c;
    while (this.next < until) {
      // les changements d'état tombent sur un début de mesure
      if (this.pos === 0 && this.want !== this.state) {
        const from = this.state;
        this.state = this.want;
        this.bar = 0;
        this.transition(from, this.state, this.next - c.currentTime);
      }
      const cfg = this.ST[this.state] || this.ST.play;
      const sp = 60 / cfg.bpm / 4;
      // pas déjà passé (fil principal bloqué) : sauté en silence, la mesure continue en rythme ;
      // avant, toutes les notes en retard partaient ensemble (silence puis rafale : le son « figeait »)
      if (this.next >= c.currentTime - 0.01) this.play(cfg, this.next - c.currentTime, sp); else this.skipped++;
      const sw = cfg.swing || 0;
      this.next += sp * (sw ? (this.pos % 2 ? 1 - sw : 1 + sw) : 1);
      if (++this.pos >= cfg.len) { this.pos = 0; this.bar++; }
      this.energy = Math.max(0, this.energy - 0.003);
    }
  }

  play(cfg, t, sp) {
    const st = this.state, pos = this.pos, L = cfg.len, bar = this.bar % cfg.prog.length, ph = this.bar % 8;
    const ch = cfg.prog[bar];
    const G = this.gods, E = this.energy;
    const dg = (d, o = 0) => NOTE(this.deg(cfg, ch + d, o));     // relatif à l'accord
    const ab = (d, o = 0) => NOTE(this.deg(cfg, d, o));           // degré absolu
    const acc = cfg.acc.includes(pos);

    // complainte quand une bille est perdue : les tambours se taisent une mesure
    if (this.lament > 0) {
      if (pos === 0) {
        [11, 10, 9, 8, 7].forEach((d, k) => this.aulos(ab(d, 0), t + k * sp * 3, sp * 3.2, 0.05));
        this.braam(ab(0, -1), t, sp * L, 0.03);
        this.taiko(t, 0.3, 46);
        this.lament = 0;
      }
      return;
    }

    // ── fondations ──
    if (pos === 0 && st !== 'battle') {
      this.drone(dg(0, -2), t, sp * L, st === 'attract' ? 0.045 : 0.032);
      if (st !== 'play' || bar % 2 === 0 || G.hades) this.choirPad([dg(0, -1), dg(4, -1), dg(7, -1)], t, sp * L, st === 'attract' ? 0.028 : 0.02 + (G.hades ? 0.01 : 0));
    }

    if (st === 'attract') {
      // prélude : battement de cœur, cordes sourdes, lyre, thème lent à l'aulos
      if (pos === 0) this.taiko(t, 0.28, 48);
      if (pos === 10) this.taiko(t, 0.16, 58);
      if (pos === 12 && bar % 4 === 3) this.taiko(t, 0.2, 52);
      const o = OSTI.attract[pos];
      if (o != null && this.bar >= 2) this.spicc(dg(o, 0), t, 0.022, 0.6);
      const pat = [0, null, null, 4, null, null, 7, null, 9, null, null, 7, null, 4, null, null];
      if (pat[pos] != null) this.lyre(dg(pat[pos], 0), t, 0.07);
      if (this.bar >= 4) this.melody(THEME[ph], pos * 14 / 16, 14 / 16, t, sp * 16 / 14, (d, tt, dur) => this.aulos(ab(d, 0), tt, dur, 0.035));
      return;
    }

    if (st === 'underworld') {
      // royaume des morts : cœur qui bat, cuivres graves, cloches
      if (pos === 0 || pos === 10) this.taiko(t, 0.34, 42);
      if (pos === 2 || pos === 12) this.taiko(t, 0.2, 46);
      if (pos === 0 && this.bar % 2 === 0) this.braam(dg(0, -1), t, sp * L * 1.6, 0.03);
      if (pos === 7 || pos === 17) this.bell(dg(0, 1), t, 0.035);
      if (pos % 4 === 0) this.spicc(dg(pos % 8 ? 1 : 0, -1), t, 0.02, 0.4);
      return;
    }

    if (st === 'ascension') {
      // fanfare lydienne en 6/8
      if (pos === 0) { this.taiko(t, 0.42, 50); this.bell(dg(7, 1), t, 0.03); }
      if (pos === 6) this.taiko(t, 0.3, 56);
      if (pos === 9 || (E > 0.4 && pos === 3)) this.taiko(t, 0.18, 64);
      if (pos === 3 || pos === 9) this.snare(t, 0.12);
      if (pos % 2 === 0) this.krotala(t, 0.05);
      this.spicc(dg(OSTI.ascension[pos], 0), t, acc ? 0.04 : 0.026, 1);
      if (pos % 2 === 1) this.lyre(dg([0, 2, 4, 7, 4, 2][(pos >> 1) % 6], 1), t, 0.045);
      if (pos === 0) this.choirPad([dg(0, 0), dg(2, 0), dg(4, 0)], t, sp * L, 0.022);
      const f = FANFARE[this.bar % 4].find((n) => n[0] === pos);
      if (f) this.brass([ab(f[1], 0), ab(f[1] - 2, 0)], t, sp * f[2] * 0.95, 0.04);
      this.godLayers(cfg, t, sp, dg, pos, L, false);
      return;
    }

    const battle = st === 'battle';
    if (!battle) {
      // ── jeu : marche des Titans en 7/8 (2+2+3) ──
      if (pos === 0) this.taiko(t, 0.44, 48);
      if (pos === 4) this.taiko(t, 0.28, 56);
      if (pos === 8) this.taiko(t, 0.36, 52);
      if (pos === 11 && E > 0.15) this.taiko(t, 0.2, 60);
      if (pos === 2 || pos === 6 || pos === 10 || pos === 12) this.snare(t, 0.07 + E * 0.07);
      if (E > 0.45 && pos % 2 === 1 && Math.random() < 0.5) this.snare(t, 0.035);
      if (bar % 4 === 3 && pos >= 8) this.tom(t, 190 - (pos - 8) * 18, 0.1 + (pos - 8) * 0.03);
      if (E > 0.5 && pos === 8) this.anvil(t, 0.05);
      if (pos % 2 === 0 || E > 0.3) this.krotala(t, 0.03 + E * 0.04);
      this.spicc(dg(OSTI.play[pos], 0), t, acc ? 0.045 : 0.028, 0.8 + E * 0.6);
      if (E > 0.6) this.spicc(dg(OSTI.play[pos], 1), t, 0.016, 1);
      if ((pos === 0 && bar % 2 === 0) || (E > 0.4 && pos === 8)) this.stab([dg(0, 0), dg(2, 0), dg(4, 0)], t, 0.032 + E * 0.02);
      if (pos === 0 && this.bar % 4 === 0 && E > 0.25) this.shout(t, 128, 0.12);
      if (pos === 12 && this.bar % 4 === 3 && E > 0.5) this.shout(t, 150, 0.1, 'e');
      this.melody(THEME[ph], pos, 1, t, sp, (d, tt, dur) => this.aulos(ab(d, 0), tt, dur, 0.04 + E * 0.015));
      if (pos % 2 === 1 && E < 0.3) this.lyre(dg([0, 4, 7, 4, 2, 4, 7][(pos >> 1) % 7], 1), t, 0.03);
    } else {
      // ── Titanomachie : bataille rapide, tambours en tresillo, enclumes, cors héroïques ──
      if (pos === 0) { this.taiko(t, 0.5, 44); this.boom(t, 0.22); }
      if (pos === 3 || pos === 9) this.taiko(t, 0.26, 60);
      if (pos === 6 || pos === 12) this.taiko(t, 0.38, 50);
      if (pos === 14) this.taiko(t, 0.22, 64);
      if (pos === 4 || pos === 12) { this.snare(t, 0.16); this.anvil(t, 0.06); }
      if (pos % 2 === 1 && Math.random() < 0.4 + E * 0.4) this.snare(t, 0.04);
      if (bar % 4 === 3 && pos >= 8) this.tom(t, 220 - (pos - 8) * 16, 0.12 + (pos - 8) * 0.025);
      this.krotala(t, pos % 2 ? 0.035 : 0.06);
      this.spicc(dg(OSTI.battle[pos], 0), t, acc ? 0.05 : 0.032, 1.2);
      this.spicc(dg(OSTI.battle[pos], 1), t, 0.018, 1.3);
      if (pos === 0) this.choirPad([dg(0, -1), dg(2, -1), dg(4, -1)], t, sp * L, 0.026);
      if (pos % 4 === 0) {
        const h = HORNS[ph][pos / 4];
        if (h != null) {
          let len = 1; while (pos / 4 + len < 4 && HORNS[ph][pos / 4 + len] == null) len++;
          this.brass([ab(h, -1), ab(h + 2, -1)], t, sp * 4 * len * 0.95, 0.042);
        }
      }
      if (pos === 0 && this.bar % 2 === 0) this.shout(t, 124, 0.14);
      if (pos === 14 && this.bar % 4 === 3) this.shout(t, 160, 0.12, 'e');
      if (E > 0.4 && pos >= 8) this.aulos(dg([7, 8, 9, 10, 11, 10, 9, 8][pos - 8], 0), t, sp * 0.95, 0.028);
    }
    this.godLayers(cfg, t, sp, dg, pos, L, battle);
  }

  // joue les notes d'une mesure de mélodie qui tombent sur ce pas (p peut être fractionnaire : grille étirée)
  melody(barNotes, p, k, t, sp, fn) {
    for (const [st, d, len] of barNotes) if (st >= p && st < p + k) fn(d, t + (st - p) * sp, sp * len * 0.95);
  }

  // ── couches des dieux conquis ──
  godLayers(cfg, t, sp, dg, pos, L, battle) {
    const G = this.gods;
    if (G.zeus && pos === 0 && this.bar % 4 === 0) { this.timpani(t, dg(0, -2)); this.anvil(t, 0.05); }
    if (G.zeus && battle && pos === 8) this.timpani(t, dg(4, -2));
    if (G.poseidon && pos === L - 4 && this.bar % 2 === 0) for (let k = 0; k < 6; k++) this.lyre(dg(k * 2, 1), t + k * sp * 0.33, 0.04);
    if (G.athena && pos === 0 && this.bar % 2 === 1) this.brass([dg(4, 0)], t, sp * L * 0.8, 0.026);
    if (G.ares && pos % 4 === 2) this.taiko(t, 0.14, 70);
    if (G.apollon && pos % 2 === 1) this.lyre(dg([0, 4, 7, 4][(pos >> 1) % 4] + 7, 1), t, 0.03);
    if (G.hermes && pos === L - 2 && Math.random() < 0.7) [9, 8, 7, 6].forEach((d, k) => this.flute(dg(d, 0), t + k * sp * 0.5, sp * 0.5, 0.026));
    if (G.hades && pos === 0 && this.bar % 4 === 2) this.braam(dg(0, -2), t, sp * L, 0.02);
  }

  transition(from, to, t) {
    if (to === 'battle') { this.braam(NOTE(38), t, 2.2, 0.06); this.taiko(t, 0.55, 40); this.anvil(t, 0.08); this.shout(t, 120, 0.16); }
    if (to === 'ascension') { this.choirPad([NOTE(53), NOTE(57), NOTE(60), NOTE(65)], t, 3, 0.04); this.brass([NOTE(65), NOTE(69), NOTE(72)], t, 1.4, 0.04); }
    if (to === 'underworld') this.braam(NOTE(33), t, 2.5, 0.05);
    if (to === 'play' && from === 'attract') { [0, 0.12, 0.24].forEach((d, k) => this.taiko(t + d, 0.3 + k * 0.08, 52 - k * 4)); this.stab([NOTE(50), NOTE(54), NOTE(57)], t + 0.36, 0.05); }
  }

  // ── instruments ──
  osc(type, f, t, dur, vol, attack = 0.01, release = 0.1, dest = this.out) {
    const c = this.c, now = c.currentTime + t;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + attack);
    g.gain.setValueAtTime(vol, now + Math.max(attack, dur - release));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur + release);
    o.connect(g).connect(dest);
    o.start(now); o.stop(now + dur + release + 0.05);
    return o;
  }
  noise(t, dur, vol, type, f, f2, q = 1, dest = this.out) {
    const c = this.c, now = c.currentTime + t;
    const s = c.createBufferSource(); s.buffer = this.s.noiseBuf;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, now); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, now + dur);
    const g = c.createGain(); g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    s.connect(fl).connect(g).connect(dest);
    s.start(now, Math.random() * 1.5); s.stop(now + dur + 0.05);
  }
  // aulos : deux anches légèrement désaccordées, formant nasal, vibrato tardif
  aulos(f, t, dur, vol) {
    const c = this.c, now = c.currentTime + t;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 1.4;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
    bp.connect(lp).connect(this.out);
    const vib = c.createOscillator(), vg = c.createGain();
    vib.frequency.value = 5.4; vg.gain.setValueAtTime(0, now); vg.gain.linearRampToValueAtTime(f * 0.012, now + Math.min(dur, 0.35));
    vib.connect(vg);
    for (const det of [0, 0.008]) {
      const o = this.osc(det ? 'square' : 'sawtooth', f * (1 + det), t, dur, vol * (det ? 0.5 : 1), 0.02, 0.06, bp);
      vg.connect(o.frequency);
      o.frequency.setValueAtTime(f * (1 + det) * 0.97, now); o.frequency.linearRampToValueAtTime(f * (1 + det), now + 0.04);
    }
    vib.start(now); vib.stop(now + dur + 0.2);
  }
  flute(f, t, dur, vol) {
    this.osc('sine', f * 2, t, dur, vol, 0.02, 0.05);
    this.noise(t, dur * 0.6, vol * 0.5, 'bandpass', f * 2, null, 6);
  }
  // grand tambour de guerre : peau grave qui chute, souffle, claquement
  taiko(t, vol, f = 50) {
    const c = this.c, now = c.currentTime + t;
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(f * 2.4, now); o.frequency.exponentialRampToValueAtTime(f, now + 0.07);
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
    o.connect(g).connect(this.out); o.start(now); o.stop(now + 0.8);
    this.noise(t, 0.16, vol * 0.5, 'lowpass', 700, 180, 0.8);
    this.noise(t, 0.025, vol * 0.25, 'bandpass', 2400, null, 1.2);
  }
  // tambour sur cadre (claquement sec)
  snare(t, vol) {
    this.noise(t, 0.13, vol, 'bandpass', 2300, 1400, 0.9);
    this.osc('triangle', 210, t, 0.03, vol * 0.5, 0.002, 0.05);
  }
  tom(t, f, vol) {
    const c = this.c, now = c.currentTime + t;
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(f * 1.6, now); o.frequency.exponentialRampToValueAtTime(f, now + 0.05);
    g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    o.connect(g).connect(this.out); o.start(now); o.stop(now + 0.35);
    this.noise(t, 0.05, vol * 0.4, 'bandpass', 1100, null, 1);
  }
  // enclume des forges d'Héphaïstos
  anvil(t, vol) {
    for (const [m, a, d] of [[1, 1, 0.5], [2.42, 0.6, 0.35], [3.87, 0.45, 0.25], [5.1, 0.3, 0.18]]) this.osc('sine', 930 * m, t, 0.01, vol * a, 0.002, d);
    this.noise(t, 0.03, vol * 0.8, 'highpass', 3000);
  }
  boom(t, vol) {
    const c = this.c, now = c.currentTime + t;
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(70, now); o.frequency.exponentialRampToValueAtTime(32, now + 0.5);
    g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    o.connect(g).connect(this.out); o.start(now); o.stop(now + 0.95);
  }
  // cordes martelées (spiccato)
  spicc(f, t, vol, bright = 1) {
    const c = this.c, now = c.currentTime + t;
    // filtre fixe (une rampe de fréquence recalcule le filtre à chaque échantillon : trop coûteux à 16 notes/s)
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2.5; lp.frequency.value = Math.min(9000, f * 4 * bright);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
    lp.connect(g).connect(this.out);
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(now); o.stop(now + 0.2);
  }
  // accord de cuivres bref
  stab(fs, t, vol) { this.brass(fs, t, 0.16, vol); }
  // cri du chœur de guerriers (« HA ! », « HEY ! ») : voix en dents de scie dans des formants
  shout(t, f, vol, vowel = 'a') {
    const c = this.c, now = c.currentTime + t;
    const F = vowel === 'e' ? [[480, 7, 1], [1900, 10, 0.5]] : [[780, 6, 1], [1180, 8, 0.7]];
    const sum = c.createGain(), g = c.createGain();
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + 0.025);
    g.gain.setValueAtTime(vol, now + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    for (const [ff, q, a] of F) {
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = ff; bp.Q.value = q;
      const ga = c.createGain(); ga.gain.value = a * 3;
      sum.connect(bp).connect(ga).connect(g);
    }
    g.connect(this.out);
    for (const d of [-0.025, -0.01, 0, 0.012, 0.027]) {
      const o = c.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * (1 + d) * 1.08, now); o.frequency.exponentialRampToValueAtTime(f * (1 + d) * 0.92, now + 0.32);
      o.connect(sum); o.start(now); o.stop(now + 0.38);
    }
    this.noise(t, 0.07, vol * 0.5, 'bandpass', 1600, null, 1);
  }
  // « braam » : cuivres graves qui s'ouvrent
  braam(f, t, dur, vol) {
    const c = this.c, now = c.currentTime + t;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.5;
    lp.frequency.setValueAtTime(180, now); lp.frequency.exponentialRampToValueAtTime(1500, now + dur * 0.35); lp.frequency.exponentialRampToValueAtTime(300, now + dur);
    lp.connect(this.out);
    for (const [m, d] of [[1, -0.004], [1, 0.005], [2, 0.002], [1.5, 0]]) this.osc('sawtooth', f * m * (1 + d), t, dur, vol * (m === 1 ? 1 : 0.5), dur * 0.15, dur * 0.4, lp);
    this.osc('sine', f / 2, t, dur, vol * 1.2, 0.05, dur * 0.4);
  }
  timpani(t, f) {
    this.osc('sine', f, t, 0.9, 0.2, 0.005, 0.6);
    this.osc('sine', f * 1.5, t, 0.4, 0.05, 0.005, 0.3);
    this.noise(t, 0.4, 0.1, 'lowpass', 300, 80);
  }
  krotala(t, vol) {
    const c = this.c, now = c.currentTime + t;
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2500;
    const g = c.createGain(); g.gain.setValueAtTime(vol * 0.25, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    hp.connect(g).connect(this.out);
    for (const f of [3150, 4720]) {
      const o = c.createOscillator(); o.type = 'square'; o.frequency.value = f * (0.98 + Math.random() * 0.04);
      o.connect(hp); o.start(now); o.stop(now + 0.09);
    }
  }
  // lyre légère (2 partiels, filtre fixe) : la corde pincée des effets sonores coûte trop cher en continu
  lyre(f, t, vol) {
    const c = this.c, now = c.currentTime + t;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    g.connect(this.out);
    for (const [m, a, ty] of [[1, 1, 'triangle'], [2, 0.35, 'sine']]) {
      const o = c.createOscillator(), og = c.createGain(); o.type = ty; o.frequency.value = f * m; og.gain.value = a;
      o.connect(og).connect(g); o.start(now); o.stop(now + 0.95);
    }
  }
  bell(f, t, vol) {
    for (const [m, a] of [[1, 1], [2.76, 0.5], [5.4, 0.25]]) this.osc('sine', f * m, t, 0.05, vol * a, 0.003, 2.2);
  }
  drone(f, t, dur, vol) {
    this.osc('sawtooth', f, t, dur, vol * 0.5, 0.6, 0.5);
    this.osc('triangle', f * 1.5, t, dur, vol * 0.4, 0.8, 0.5);
  }
  choirPad(fs, t, dur, vol) {
    const c = this.c;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    const fm = c.createBiquadFilter(); fm.type = 'peaking'; fm.frequency.value = 700; fm.gain.value = 8; fm.Q.value = 2;
    lp.connect(fm).connect(this.out);
    for (const f of fs) for (const det of [-0.006, 0.005]) this.osc('sawtooth', f * (1 + det), t, dur, vol * 0.5, dur * 0.3, dur * 0.25, lp);
  }
  brass(fs, t, dur, vol) {
    const c = this.c, now = c.currentTime + t;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass';
    lp.frequency.setValueAtTime(400, now); lp.frequency.linearRampToValueAtTime(2600, now + Math.min(0.12, dur * 0.5)); lp.frequency.linearRampToValueAtTime(1200, now + dur);
    lp.connect(this.out);
    for (const f of fs) { this.osc('sawtooth', f, t, dur, vol, 0.03, Math.min(0.3, dur * 0.6), lp); this.osc('sawtooth', f * 1.004, t, dur, vol * 0.7, 0.04, Math.min(0.3, dur * 0.6), lp); }
  }
}
