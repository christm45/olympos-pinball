// Musiques originales et bruitages des tables à thème. Même séquenceur et mêmes échantillons préparés que
// l'Olympe : seules changent les partitions et les instruments.
import { Music, NOTE } from '../music.js';
import { Sound } from '../audio.js';

const MAJ = [0, 2, 4, 5, 7, 9, 11], MIXO = [0, 2, 4, 5, 7, 9, 10], MIN = [0, 2, 3, 5, 7, 8, 11];
const DUR = ([, , d]) => d + 0.4;

class Partition extends Music {
  static NOTES = {
    twang: { t: 1, v: 3, len: DUR }, basse: { t: 1, v: 3, len: DUR }, cello: { t: 1, v: 3, len: ([, , d]) => d * 1.5 + 0.1 }, boite: { t: 1, v: 2, len: () => 1.9 }, pizz: { t: 1, v: 2, len: () => 0.5 },
    tic: { t: 0, v: 1, len: () => 0.1, n: 2 }, toc: { t: 0, v: 1, len: () => 0.1 }, clap: { t: 0, v: 1, len: () => 0.2, n: 2 }, kick: { t: 0, v: 1, len: () => 0.35 }, charley: { t: 0, v: 1, len: () => 0.1, n: 3 },
  };
  nb() { return Object.values(this.gods).filter(Boolean).length; }
  drain() { this.lament = 1; }
  // guitare claquante : dents de scie filtrées, attaque glissée, double son façon écho de plaque
  twang(f, t, dur, vol) {
    const c = this.c, now = c.currentTime + t, lp = c.createBiquadFilter(), pk = c.createBiquadFilter(), g = c.createGain(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f * 9), now); lp.frequency.exponentialRampToValueAtTime(f * 2.4, now + 0.28); pk.type = 'peaking'; pk.frequency.value = 2100; pk.gain.value = 9;
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(vol, now + 0.004); g.gain.exponentialRampToValueAtTime(vol * 0.3, now + Math.max(0.05, dur * 0.7)); g.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.25); lp.connect(pk).connect(g).connect(this.out);
    for (const [m, a] of [[1, 1], [1.005, 0.6]]) { const o = c.createOscillator(), og = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * m * 0.965, now); o.frequency.linearRampToValueAtTime(f * m, now + 0.03); og.gain.value = a; o.connect(og).connect(lp); o.start(now); o.stop(now + dur + 0.3); }
  }
  basse(f, t, dur, vol) { this.osc('triangle', f, t, dur, vol, 0.006, 0.08); this.osc('sine', f, t, dur, vol * 0.7, 0.006, 0.08); this.noise(t, 0.02, vol * 0.35, 'bandpass', 1500, null, 1); }
  boite(f, t, vol) { for (const [m, a, d] of [[1, 1, 1.7], [3.01, 0.32, 0.7], [6.2, 0.13, 0.25]]) this.osc('sine', f * m, t, 0.01, vol * a, 0.002, d); }
  pizz(f, t, vol) { this.osc('triangle', f, t, 0.02, vol, 0.003, 0.3); this.osc('sawtooth', f, t, 0.01, vol * 0.2, 0.002, 0.09); }
  cello(f, t, dur, vol) { const lp = this.c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(this.out); for (const d of [-0.003, 0.004]) this.osc('sawtooth', f * (1 + d), t, dur, vol, dur * 0.25, dur * 0.35, lp); }
  tic(t, vol) { this.osc('square', 2400, t, 0.004, vol * 0.5, 0.001, 0.02); this.noise(t, 0.02, vol, 'bandpass', 3400, null, 4); }
  toc(t, vol) { this.osc('square', 1500, t, 0.004, vol * 0.5, 0.001, 0.03); this.noise(t, 0.025, vol, 'bandpass', 1900, null, 4); }
  clap(t, vol) { for (const d of [0, 0.012, 0.024]) this.noise(t + d, 0.09, vol, 'bandpass', 1500, 1100, 1.4); }
  charley(t, vol) { this.noise(t, 0.05, vol, 'highpass', 7500); }
  kick(t, vol) { const c = this.c, now = c.currentTime + t, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, now); o.frequency.exponentialRampToValueAtTime(46, now + 0.09); g.gain.setValueAtTime(vol, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28); o.connect(g).connect(this.out); o.start(now); o.stop(now + 0.32); }
}

// ── TURBO MESA : rockabilly de grands espaces, contrebasse qui marche, guitare claquante ──
const RIFF = [[[0, 4, 3], [3, 5, 1], [4, 7, 4], [10, 5, 2], [12, 4, 4]], [[0, 2, 3], [3, 4, 1], [4, 2, 2], [6, 0, 6]], [[0, 7, 3], [3, 9, 1], [4, 11, 4], [10, 9, 2], [12, 7, 4]], [[2, 7, 2], [4, 5, 2], [6, 4, 2], [8, 2, 2], [10, 1, 2], [12, 0, 4]]];
export class MusiqueMesa extends Partition {
  static STATES = { attract: { bpm: 96, len: 16, mode: MIXO, root: 52, prog: [0, 0, 3, 0, 4, 3, 0, 4], swing: 0.12 }, play: { bpm: 158, len: 16, mode: MIXO, root: 52, prog: [0, 0, 3, 0, 4, 3, 0, 4], swing: 0.1 }, battle: { bpm: 182, len: 16, mode: MIXO, root: 54, prog: [0, 6, 3, 0, 0, 6, 4, 4], swing: 0.04 }, ascension: { bpm: 172, len: 16, mode: MAJ, root: 57, prog: [0, 4, 5, 3, 0, 4, 3, 4], swing: 0.06 }, underworld: { bpm: 96, len: 16, mode: MIXO, root: 45, prog: [0, 0, 3, 0] } };
  transition(de, vers, t) { if (vers === 'battle' || vers === 'ascension') { for (let k = 0; k < 6; k++) this.tom(t + k * 0.07, 230 - k * 22, 0.2); this.twang(NOTE(40), t, 1.4, 0.12); } else if (vers === 'play' && de === 'attract') [40, 44, 47, 52].forEach((n, k) => this.twang(NOTE(n), t + k * 0.05, 0.9, 0.08)); }
  play(cfg, t, sp) {
    const st = this.state, p = this.pos, b = this.bar % cfg.prog.length, ch = cfg.prog[b], E = this.energy, q = this.nb(), dg = (d, o = 0) => NOTE(this.deg(cfg, ch + d, o)), ab = (d, o = 0) => NOTE(this.deg(cfg, d, o));
    if (this.lament > 0) { if (p === 0) { [7, 6, 4, 2, 0].forEach((d, k) => this.twang(ab(d, -1), t + k * sp * 2.6, sp * 2.8, 0.1)); this.lament = 0; } return; }
    if (st === 'attract' || st === 'underworld') { if (p === 0) this.basse(dg(0, -2), t, sp * 6, 0.2); if (p === 8) this.basse(dg(4, -2), t, sp * 5, 0.16); if (p % 8 === 4) this.charley(t, 0.05); if (st === 'attract') { if (this.bar % 2 === 0 && [0, 3, 6, 10].includes(p)) this.twang(dg([0, 2, 4, 7][[0, 3, 6, 10].indexOf(p)], 0), t, sp * 5, 0.06); if (this.bar >= 4) this.melody(RIFF[this.bar % 4], p, 1, t, sp, (d, tt, l) => this.twang(ab(d, 0), tt, l, 0.07)); } return; }
    const vite = st !== 'play';
    if (p % 4 === 0) this.basse(dg([0, 2, 4, 5][p / 4], -2), t, sp * 3, 0.24); if (p % 4 === 3 && (vite || E > 0.3)) this.basse(dg([0, 2, 4, 5][(p - 3) / 4], -2), t, sp * 0.8, 0.12);
    if (p === 0 || p === 8 || (vite && p === 10)) this.kick(t, 0.42); if (p === 4 || p === 12) { this.snare(t, 0.15 + E * 0.05); if (q >= 2 || vite) this.clap(t, 0.09); }
    if (p % 2 === 0) this.charley(t, p % 4 === 2 ? 0.075 : 0.045); if ((E > 0.4 || vite) && p % 4 === 3) this.snare(t, 0.05); if (b % 4 === 3 && p >= 12) this.tom(t, 240 - (p - 12) * 28, 0.16);
    if (p % 4 === 2) this.stab([dg(0, 0), dg(2, 0), dg(4, 0)], t, 0.022 + E * 0.012);
    if (this.bar % 8 < 4 || vite) this.melody(RIFF[this.bar % 4], p, 1, t, sp, (d, tt, l) => { this.twang(ab(d, 0), tt, l, 0.1); if (vite) this.brass([ab(d, 0), ab(d + 2, 0)], tt, l * 0.8, 0.022); }); else if ([0, 3, 6, 8, 11, 14].includes(p)) this.twang(dg([0, 4, 7, 9, 7, 4][[0, 3, 6, 8, 11, 14].indexOf(p)], -1), t, sp * 2, 0.085);
    if (q >= 3 && p % 2 === 1 && E > 0.25) this.pizz(dg([7, 9, 11, 9][(p >> 1) % 4], 0), t, 0.05); if (q >= 5 && p === 0 && b % 2 === 0) this.brass([dg(0, 0), dg(2, 0), dg(4, 0), dg(7, 0)], t, sp * 6, 0.024); if (vite && p === 0 && b % 4 === 0) this.shout(t, 150, 0.12, 'e');
  }
}

// ── MINUIT AU GRENIER : valse de boîte à musique, puis polka endiablée ; le tic-tac ne s'arrête jamais ──
const VALSE = [[[0, 9, 4], [4, 7, 2], [6, 8, 2], [8, 9, 4]], [[0, 11, 6], [6, 9, 2], [8, 7, 4]], [[0, 8, 4], [4, 6, 2], [6, 7, 2], [8, 8, 4]], [[0, 9, 8], [8, 4, 4]], [[0, 9, 4], [4, 11, 2], [6, 12, 2], [8, 13, 4]], [[0, 14, 6], [6, 13, 2], [8, 11, 4]], [[0, 10, 2], [2, 9, 2], [4, 8, 4], [8, 6, 4]], [[0, 7, 10]]];
const POLKA = [[0, 4, 7, 4, 9, 7, 4, 2], [0, 4, 7, 9, 11, 9, 7, 4], [1, 3, 5, 8, 7, 5, 3, 1], [4, 6, 8, 6, 4, 2, 1, -1]];
export class MusiqueGrenier extends Partition {
  static STATES = { attract: { bpm: 84, len: 12, mode: MAJ, root: 60, prog: [0, 3, 4, 0, 0, 5, 4, 0] }, play: { bpm: 126, len: 12, mode: MAJ, root: 60, prog: [0, 3, 4, 0, 0, 5, 4, 0] }, battle: { bpm: 138, len: 16, mode: MIN, root: 57, prog: [0, 0, 3, 4, 0, 5, 4, 0] }, ascension: { bpm: 168, len: 12, mode: MAJ, root: 62, prog: [0, 3, 4, 0, 0, 5, 4, 0] }, underworld: { bpm: 84, len: 12, mode: MIN, root: 57, prog: [0, 0, 3, 4] } };
  transition(de, vers, t) { if (vers === 'battle' || vers === 'ascension') { for (let k = 0; k < 8; k++) this.boite(NOTE(72 + [0, 2, 4, 5, 7, 9, 11, 12][k]), t + k * 0.05, 0.09); this.timpani(t, NOTE(36)); } }
  play(cfg, t, sp) {
    const st = this.state, p = this.pos, L = cfg.len, b = this.bar % cfg.prog.length, ch = cfg.prog[b], E = this.energy, q = this.nb(), dg = (d, o = 0) => NOTE(this.deg(cfg, ch + d, o)), ab = (d, o = 0) => NOTE(this.deg(cfg, d, o));
    if (this.lament > 0) { if (p === 0) { [11, 9, 7, 5, 4].forEach((d, k) => this.boite(ab(d, 0), t + k * sp * (2.2 + k * 0.4), 0.12)); this.cello(ab(0, -2), t, sp * L, 0.05); this.lament = 0; } return; }
    if (p % 4 === 0) (p % 8 === 0 ? this.tic : this.toc).call(this, t, st === 'play' ? 0.045 : 0.06);
    if (st === 'underworld') { if (p === 0) this.cello(dg(0, -2), t, sp * L, 0.06); if (p === 6) this.boite(dg(4, 1), t, 0.05); return; }
    if (st === 'attract') { if (p === 0) this.cello(dg(0, -2), t, sp * L * 0.9, 0.035); if (p === 4 || p === 8) this.pizz(dg(p === 4 ? 2 : 4, -1), t, 0.06); this.melody(VALSE[this.bar % 8], p, 1, t, sp, (d, tt) => this.boite(ab(d, 0), tt, 0.13)); return; }
    if (st === 'battle') {
      if (p % 4 === 0) { this.basse(dg(p % 8 ? 4 : 0, -2), t, sp * 1.6, 0.2); if (p % 8 === 0) this.kick(t, 0.32); } if (p % 4 === 2) { this.pizz(dg(2, 0), t, 0.09); this.pizz(dg(4, 0), t, 0.09); this.snare(t, 0.09); } if (p % 2) this.charley(t, 0.035);
      if (p % 2 === 0) { this.boite(dg(POLKA[this.bar % 4][p >> 1], 0), t, 0.13); if (E > 0.3) this.spicc(dg(POLKA[this.bar % 4][p >> 1], -1), t, 0.035, 1.1); } if (p === 0 && b % 2 === 0) this.cello(dg(0, -1), t, sp * L, 0.045); if (b % 4 === 3 && p >= 12) this.tom(t, 260 - (p - 12) * 24, 0.14); if (p === 0 && b % 4 === 0) this.anvil(t, 0.05); return;
    }
    // valse : basse sur le premier temps, accords pincés sur les deux autres
    const g = st === 'ascension'; if (p === 0) { this.basse(dg(0, -2), t, sp * 3, 0.18); if (g || q >= 4) this.kick(t, 0.24); if (g) this.timpani(t, dg(0, -2)); } if (p === 4 || p === 8) { for (const d of [2, 4]) this.pizz(dg(d, 0), t, 0.065); if (E > 0.25 || g) this.snare(t, 0.05); }
    this.melody(VALSE[this.bar % 8], p, 1, t, sp, (d, tt, l) => { this.boite(ab(d, 0), tt, 0.14); if (q >= 2 || g) this.flute(ab(d, -1), tt, l, 0.03); if (g) this.brass([ab(d, -1), ab(d + 2, -1)], tt, l * 0.9, 0.022); });
    if (E > 0.35 && p % 2 === 0) this.lyre(dg([0, 2, 4, 7, 4, 2][p >> 1], 1), t, 0.035); if (q >= 1 && p === 0) this.cello(dg(4, -1), t, sp * L * 0.9, 0.03); if (q >= 3 && p % 4 === 2) this.krotala(t, 0.04); if (g && p === 0) this.choirPad([dg(0, 0), dg(2, 0), dg(4, 0)], t, sp * L, 0.02);
  }
}

// ── bruitages propres à chaque table ; le reste est commun ──
export class SonTheme extends Sound {
  constructor(th) { super(); this.def = th; this.th = th.id; this.Partition = th.id === 'mesa' ? MusiqueMesa : MusiqueGrenier; this.motifs = Object.fromEntries(th.quetes.map((q) => [q.id, q.motif])); }
  synth(name, o = {}) {
    if (name === 'film') { if (this.th === 'mesa') this.moteurs(o.nom); else [0, 4, 7, 12, 16, 19, 24].forEach((n, k) => this.tone({ t: k * 0.11, f: NOTE(72 + n), dur: 0.9, vol: 0.07, verb: 0.5 })); return; }
    // orgue de foire : une petite valse qui accélère pendant les tours
    if (name === 'manege') { const M = [72, 76, 79, 84, 83, 79, 77, 81, 84, 86, 84, 81, 79, 83, 86, 88, 86, 83, 84, 79, 76, 72, 76, 79]; for (let k = 0; k < 48; k++) { const t = 0.5 + k * 0.24 - k * k * 0.0006, n = M[k % 24]; for (const [m, v] of [[1, 0.06], [2, 0.035], [3, 0.012]]) this.tone({ t, f: NOTE(n) * m, type: 'triangle', dur: 0.24, vol: v, verb: 0.3 }); if (k % 3 === 0) this.tone({ t, f: NOTE([48, 53, 55, 48][(k / 6 | 0) % 4]), type: 'triangle', dur: 0.3, vol: 0.13 }); else for (const q of [64, 67]) this.tone({ t, f: NOTE(q), type: 'square', dur: 0.09, vol: 0.018 }); } return; }
    const T = (x) => this.tone(x), B = (x) => this.noise(x), i = Number((o.id || 'b1').slice(1)) || 1;
    if (this.th === 'mesa') switch (name) {
      case 'bumper': T({ f: 150 + i * 26, f2: 90, type: 'sine', dur: 0.2, vol: 0.4 }); T({ f: 300 + i * 40, f2: 420 + i * 40, type: 'triangle', dur: 0.12, vol: 0.14 }); B({ dur: 0.07, vol: 0.28, type: 'bandpass', f: 900 }); return;
      case 'kickback': for (const t of [0, 0.17]) for (const f of [392, 494]) T({ t, f, type: 'square', dur: 0.13, vol: 0.07, verb: 0.2 }); B({ dur: 0.25, vol: 0.3, type: 'lowpass', f: 900, f2: 200 }); return;
      case 'scoop': for (let k = 0; k < 3; k++) T({ t: k * 0.22, f: 70, f2: 150 + k * 45, type: 'sawtooth', dur: 0.24, vol: 0.16, verb: 0.2 }); B({ dur: 0.7, vol: 0.12, type: 'lowpass', f: 500 }); return;
      case 'kick': T({ f: 90, f2: 330, type: 'sawtooth', dur: 0.4, vol: 0.17, verb: 0.2 }); B({ dur: 0.35, vol: 0.28, type: 'bandpass', f: 2600, f2: 1700, q: 3 }); return;
      case 'rampUp': T({ f: 110, f2: 420, type: 'sawtooth', dur: 0.55, vol: 0.11, verb: 0.25 }); B({ dur: 0.5, vol: 0.12, type: 'bandpass', f: 700, f2: 2200 }); return;
      case 'standup': B({ dur: 0.1, vol: 0.3, type: 'bandpass', f: 500, q: 2 }); T({ f: 660, type: 'triangle', dur: 0.12, vol: 0.13 }); return;
    } else switch (name) {
      case 'bumper': for (const [m, v, d] of [[1, 0.2, 0.7], [2.76, 0.08, 0.35], [5.4, 0.04, 0.15]]) T({ f: NOTE(72 + [0, 4, 7, 12][i - 1]) * m, dur: d, vol: v, verb: 0.35 }); B({ dur: 0.03, vol: 0.25, type: 'bandpass', f: 1800, q: 2 }); return;
      case 'sling': T({ f: 190, f2: 520, type: 'triangle', dur: 0.16, vol: 0.24 }); B({ dur: 0.04, vol: 0.2, f: 1400 }); return;
      case 'drop': T({ f: 720, f2: 610, type: 'triangle', dur: 0.07, vol: 0.3 }); B({ dur: 0.05, vol: 0.3, type: 'bandpass', f: 1100, q: 3 }); return;
      case 'standup': T({ f: 190, f2: 120, dur: 0.16, vol: 0.35 }); B({ dur: 0.14, vol: 0.3, type: 'bandpass', f: 1900 }); return;
      case 'scoop': T({ f: 420, f2: 190, type: 'triangle', dur: 0.5, vol: 0.09, verb: 0.4 }); B({ t: 0.42, dur: 0.12, vol: 0.45, type: 'lowpass', f: 600 }); T({ t: 0.42, f: 110, f2: 60, dur: 0.2, vol: 0.35 }); return;
      case 'kickback': case 'kick': T({ f: 140, f2: 620, type: 'triangle', dur: 0.3, vol: 0.26, verb: 0.2 }); T({ t: 0.04, f: 210, f2: 880, type: 'sine', dur: 0.32, vol: 0.12 }); return;
      case 'rampUp': for (let k = 0; k < 6; k++) B({ t: k * 0.085 * (1 - k * 0.06), dur: 0.05, vol: 0.2, type: 'bandpass', f: 900 + k * 90, q: 2 }); for (const f of [740, 880]) T({ t: 0.15, f, dur: 0.4, vol: 0.05, verb: 0.4 }); return;
    }
    super.synth(name, o);
  }
  // moteurs : ralenti sur la grille, montées en régime, passages de vitesse
  moteurs(nom) {
    const reg = (t, a, b, d, v) => { for (const [m, k] of [[1, 1], [1.5, 0.5], [2.02, 0.35]]) this.tone({ t, f: a * m, f2: b * m, type: 'sawtooth', dur: d, vol: v * k, verb: 0.25 }); this.noise({ t, dur: d, vol: v * 0.7, type: 'bandpass', f: a * 6, f2: b * 6, q: 1 }); };
    let t = 0; if (nom === 'depart') { for (let k = 0; k < 4; k++) { reg(k * 1, 60, 130 + k * 22, 0.6, 0.06); this.tone({ t: k * 1, f: 440, type: 'square', dur: 0.18, vol: 0.05 }); } this.tone({ t: 4.2, f: 880, type: 'square', dur: 0.6, vol: 0.06 }); t = 4.3; }
    for (let k = 0; k < 5; k++) { reg(t, 85 + k * 16, 230 + k * 24, 1.25, 0.075); t += 1.2; } this.noise({ t: 1.5, dur: 1.4, vol: 0.08, type: 'highpass', f: 2600 });
  }
}
