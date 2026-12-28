// Sons synthétisés (WebAudio) : aucun fichier externe.
// Musique : partition adaptative (voir music.js).
import { Music } from './music.js';
import { Bank } from './bank.js';

const NOTE = (m) => 440 * Math.pow(2, (m - 69) / 12);

// bruitages dont la force dépend de la vitesse du choc, ou du dieu ; variantes des sons tirés au hasard
const SPEED = new Set(['flipperHit', 'wall', 'rubber', 'click', 'whoosh']);
const GODLY = new Set(['god', 'rescueAct', 'gift']);
const VARIANTS = { wall: 3, lane: 3, bumper: 2, sling: 2, flipperUp: 2 };
const GOD_IDS = ['zeus', 'poseidon', 'athena', 'ares', 'apollon', 'hermes', 'hades'];
// sons préparés pendant l'écran titre
const WARM = [
  ...['flipperUp', 'flipperDown', 'flipperHit', 'wall', 'rubber', 'click', 'sling', 'drop', 'dropReset', 'standup', 'lane', 'skill', 'mult', 'rampUp', 'rampDown', 'rampFail', 'scoop', 'kick', 'helios', 'tunnel', 'disc', 'magnet', 'forge', 'hop', 'land', 'zap', 'tunnelOut', 'plungerPull', 'rescue', 'godCall', 'callEnd', 'divine', 'slowmo', 'impact', 'pillarUp', 'pillarDown', 'pillarHit', 'stone', 'portalIn', 'kickback', 'lock', 'whoosh', 'jackpot', 'superJackpot', 'multiball', 'extraBall', 'save', 'styx', 'drainSoft', 'drain', 'bonusTick', 'bonusTotal', 'warning', 'nudge', 'tilt', 'start', 'gameOver'].map((n) => [n, {}]),
  ...['b1', 'b2', 'b3'].map((id) => ['bumper', { id }]), ['portalOut', { id: 'tartare' }], ['portalOut', { id: 'hermes' }],
  ...[1, 2, 3, 4, 5].map((n) => ['combo', { n }]), ...[1, 2, 3, 4, 6, 8, 12].map((n) => ['spinner', { n }]), ...[0, 0.25, 0.5, 0.75, 1].map((power) => ['plunger', { power }]),
  ...GOD_IDS.flatMap((god) => [['god', { god }], ['rescueAct', { god }], ['gift', { god }]]),
];

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem('olympos.mute') === '1';
    this.musicOn = localStorage.getItem('olympos.music') !== '0';
    this.lastPlay = {};
  }

  // banque d'échantillons et partition : prêtes avant le premier geste du joueur (aucun son n'est encore permis)
  prepare() {
    if (this.music) return;
    // téléphone : tampon audio plus long (« balanced ») ; au plus court, le fil audio décrochait
    // dès que le jeu chargeait la puce et le son se figeait par moments
    const qs = location.search;
    this.mobile = /[?&]mobile\b/.test(qs) || (!/[?&]pc\b/.test(qs) && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
    if (this.bank === undefined) {
      this.bank = new Bank(this.mobile ? 32000 : 48000, (this.mobile ? 88 : 150) * 1048576);
      if (!this.bank.ok) this.bank = null;
    }
    this.noiseBuf = this.makeNoise(this.bank ? this.bank.sr : 48000);
    this.music = new (this.Partition || Music)(this);
  }
  // préparation en tâche de fond de tous les sons du jeu (pendant l'écran titre)
  warm() {
    this.prepare();
    if (!this.bank) return;
    for (const [n, o] of WARM) for (let v = 0; v < (VARIANTS[n] || 1); v++) this.wantSfx(n, { ...o, v });
    this.music.warm();
  }

  init() {
    if (this.ctx) { if (this.ctx.state !== 'running' && !document.hidden) this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.prepare();
    // ordinateur : 30 ms de tampon au lieu de 10 ; à 10 ms, le moindre retard du fil audio s'entendait
    const c = (this.ctx = new AC({ latencyHint: this.mobile ? 'balanced' : 0.03 }));
    this.limitVoices(c, this.mobile ? 40 : 160);
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    // un compresseur pour la musique, un autre pour les bruitages : avec un seul, chaque coup de tonnerre
    // écrasait la musique, qui « pompait » pendant les bonus ; un limiteur retient les crêtes de la somme
    const comp = () => { const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 4; k.connect(this.master); return k; };
    const compMusic = comp(), compSfx = comp();
    const lim = c.createDynamicsCompressor();
    lim.threshold.value = -2; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
    this.master.connect(lim).connect(c.destination);
    // réverbération (temple de marbre)
    this.verb = c.createConvolver();
    this.verb.buffer = this.impulse(this.mobile ? 1.4 : 2.4);   // convolution plus légère sur téléphone
    this.verbGain = c.createGain(); this.verbGain.gain.value = 0.28;
    this.verb.connect(this.verbGain).connect(compSfx);
    this.sfxBus = c.createGain(); this.sfxBus.gain.value = 0.9;
    this.sfxBus.connect(compSfx);
    this.musicBus = c.createGain(); this.musicBus.gain.value = this.musicOn ? 0.32 : 0;
    this.musicBus.connect(compMusic); this.musicBus.connect(this.verb);
    // échantillons des bruitages : voie 0 = son direct, voie 1 = envoi vers la réverbération
    this.sampleIn = c.createGain(); this.sampleIn.channelCount = 2; this.sampleIn.channelCountMode = 'explicit'; this.sampleIn.channelInterpretation = 'discrete';
    const split = c.createChannelSplitter(2);
    this.sampleIn.connect(split); split.connect(this.sfxBus, 0); split.connect(this.verb, 1);
    this.startRoll();
    this.music.connect(c);
    // page cachée : l'horloge audio s'arrête avec le jeu (les minuteurs y sont ralentis, la musique hachait)
    document.addEventListener('visibilitychange', () => { if (document.hidden) c.suspend(); else c.resume(); });
  }

  // plafond de polyphonie : au-delà de `cap` voix actives, les nouvelles notes de MUSIQUE sont sautées
  // (les bruitages du jeu passent toujours) ; protège le fil audio pendant les Déluges à 10 billes
  limitVoices(c, cap) {
    this.voices = 0; this.voiceCap = cap; this.inMusic = false;
    const wrap = (make) => (...a) => {
      const n = make(...a), start = n.start.bind(n), stop = n.stop.bind(n);
      let skipped = false;
      n.start = (...t) => {
        if (this.inMusic && this.voices >= this.voiceCap) { skipped = true; return; }
        if (++this.voices > (this.voicesMax || 0)) this.voicesMax = this.voices;
        n.addEventListener('ended', () => { this.voices--; }, { once: true });
        start(...t);
      };
      n.stop = (...t) => { if (!skipped) stop(...t); };
      return n;
    };
    c.createOscillator = wrap(c.createOscillator.bind(c));
    c.createBufferSource = wrap(c.createBufferSource.bind(c));
  }

  impulse(sec) {
    const c = this.ctx, n = Math.floor(c.sampleRate * sec);
    const b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2);
    }
    return b;
  }

  makeNoise(sr) {
    const n = sr * 2, b = new AudioBuffer({ length: n, numberOfChannels: 1, sampleRate: sr });
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  setMuted(m) {
    this.muted = m;
    localStorage.setItem('olympos.mute', m ? '1' : '0');
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
  }
  setMusic(on) {
    this.musicOn = on;
    localStorage.setItem('olympos.music', on ? '1' : '0');
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(on ? 0.32 : 0, this.ctx.currentTime, 0.3);
  }

  // ── briques ──
  tone({ f = 440, f2, type = 'sine', t = 0, dur = 0.2, vol = 0.3, attack = 0.003, bus, verb = 0 }) {
    if (this.dry) { this.end = Math.max(this.end, t + dur + 0.06); return; }   // mesure de durée seulement
    const c = this.ctx; const now = c.currentTime + t;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, now);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g).connect(bus || this.sfxBus);
    if (verb) { const v = c.createGain(); v.gain.value = verb; g.connect(v).connect(this.verb); }
    o.start(now); o.stop(now + dur + 0.05);
  }

  noise({ t = 0, dur = 0.1, vol = 0.3, type = 'bandpass', f = 1000, f2, q = 1, verb = 0 }) {
    if (this.dry) { this.end = Math.max(this.end, t + dur + 0.06); return; }   // mesure de durée seulement
    const c = this.ctx; const now = c.currentTime + t;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, now); fl.Q.value = q;
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, now + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    s.connect(fl).connect(g).connect(this.sfxBus);
    if (verb) { const v = c.createGain(); v.gain.value = verb; g.connect(v).connect(this.verb); }
    s.start(now, Math.random() * 1.5); s.stop(now + dur + 0.05);
  }

  // corde pincée (lyre)
  pluck(f, t = 0, vol = 0.18, bus) {
    if (this.dry) { this.end = Math.max(this.end, t + 1.71); return; }   // mesure de durée seulement
    const c = this.ctx; const now = c.currentTime + t;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
    const fl = c.createBiquadFilter(); fl.type = 'lowpass';
    fl.frequency.setValueAtTime(f * 8, now); fl.frequency.exponentialRampToValueAtTime(f * 1.5, now + 0.6);
    for (const [mult, a] of [[1, 1], [2, 0.45], [3, 0.2], [4.01, 0.1]]) {
      const o = c.createOscillator(); o.type = mult === 1 ? 'triangle' : 'sine';
      o.frequency.value = f * mult;
      const og = c.createGain(); og.gain.value = a;
      o.connect(og).connect(fl);
      o.start(now); o.stop(now + 1.7);
    }
    fl.connect(g).connect(bus || this.sfxBus);
    const v = c.createGain(); v.gain.value = 0.5; g.connect(v).connect(this.verb);
  }

  thunder(t = 0, vol = 0.5) {
    this.noise({ t, dur: 0.12, vol: vol * 0.9, type: 'highpass', f: 1800 });
    this.noise({ t: t + 0.03, dur: 1.8, vol, type: 'lowpass', f: 900, f2: 120, q: 0.7, verb: 0.6 });
    this.tone({ t, f: 70, f2: 35, type: 'sine', dur: 1.2, vol: vol * 0.7 });
  }

  // ── bille qui roule ──
  startRoll() {
    const c = this.ctx;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 300; f.Q.value = 0.5;
    const f2 = c.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 90; f2.gain.value = 10;
    this.rollGain = c.createGain(); this.rollGain.gain.value = 0;
    this.rollFilter = f;
    s.connect(f).connect(f2).connect(this.rollGain).connect(this.sfxBus);
    s.start();
  }
  setRoll(speed, onRamp) {
    if (!this.ctx) return;
    const v = Math.round(Math.min(1, speed / 450) * 40) / 40, now = this.ctx.currentTime;
    // consigne envoyée seulement quand elle change, 20 fois par seconde au plus (avant : 120 automations/s)
    if ((v === this.rollV && onRamp === this.rollR) || now - (this.rollT || 0) < 0.05) return;
    this.rollV = v; this.rollR = onRamp; this.rollT = now;
    this.rollGain.gain.setTargetAtTime(v * (onRamp ? 0.55 : 0.35), now, 0.05);
    this.rollFilter.frequency.setTargetAtTime(onRamp ? 900 + v * 1500 : 180 + v * 600, now, 0.05);
  }

  // ── effets ──
  // nappe chorale : plusieurs voix légèrement désaccordées par note, attaque lente
  choir(notes, t = 0, dur = 2, vol = 0.05) {
    for (const m of notes) for (const det of [-7, 0, 6]) {
      const f = NOTE(m) * Math.pow(2, det / 1200);
      this.tone({ t, f, type: 'sawtooth', dur, vol: vol * 0.55, attack: 0.35, verb: 0.8 });
      this.tone({ t, f: f * 2, type: 'triangle', dur, vol: vol * 0.25, attack: 0.5, verb: 0.8 });
    }
  }

  // signature musicale de chaque dieu
  godMotif(god, t = 0) {
    switch ((this.motifs && this.motifs[god]) || god) {     // tables à thème : chaque quête emprunte une signature
      case 'zeus':
        this.thunder(t + 0.1, 0.6);
        [50, 57, 62, 69].forEach((m, k) => this.tone({ t: t + 0.25 + k * 0.14, f: NOTE(m), type: 'sawtooth', dur: 0.9, vol: 0.1, attack: 0.02, verb: 0.6 }));
        break;
      case 'poseidon':
        this.noise({ t, dur: 2.2, vol: 0.28, type: 'bandpass', f: 300, f2: 1400, q: 0.6, verb: 0.7 });
        [62, 66, 69, 73, 74, 78, 81, 85].forEach((m, k) => this.pluck(NOTE(m), t + k * 0.05, 0.16));
        break;
      case 'athena':
        [62, 69, 74].forEach((m, k) => this.tone({ t: t + k * 0.22, f: NOTE(m), type: 'square', dur: 0.5, vol: 0.06, attack: 0.04, verb: 0.6 }));
        this.tone({ t: t + 0.7, f: NOTE(74), type: 'sawtooth', dur: 1.2, vol: 0.08, attack: 0.08, verb: 0.7 });
        break;
      case 'ares':
        for (let k = 0; k < 6; k++) { this.tone({ t: t + k * 0.13, f: 80, f2: 40, type: 'sine', dur: 0.2, vol: 0.4 }); this.noise({ t: t + k * 0.13, dur: 0.06, vol: 0.2, f: 1200 }); }
        this.tone({ t: t + 0.8, f: NOTE(50), type: 'sawtooth', dur: 0.9, vol: 0.1, verb: 0.5 });
        break;
      case 'apollon':
        [74, 78, 81, 86, 90, 86, 81, 78].forEach((m, k) => this.pluck(NOTE(m), t + k * 0.08, 0.2));
        break;
      case 'hermes':
        [86, 88, 90, 93, 95].forEach((m, k) => this.tone({ t: t + k * 0.06, f: NOTE(m), type: 'sine', dur: 0.12, vol: 0.12, verb: 0.4 }));
        this.noise({ t, dur: 0.5, vol: 0.12, type: 'bandpass', f: 1500, f2: 4000, q: 2 });
        break;
      case 'hades':
        this.tone({ t, f: 55, f2: 34, type: 'sawtooth', dur: 2.2, vol: 0.16, verb: 0.7 });
        this.choir([38, 45, 48], t + 0.2, 2.2, 0.06);
        this.tone({ t: t + 0.4, f: 330, type: 'sine', dur: 2.0, vol: 0.08, verb: 0.9 });
        this.tone({ t: t + 0.4, f: 330 * 2.76, type: 'sine', dur: 1.4, vol: 0.04, verb: 0.9 });
        break;
    }
  }

  play(name, o = {}) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    // limite les rafales du même son
    const minGap = { wall: 0.04, rubber: 0.04, click: 0.05, flipperHit: 0.05, spinner: 0.03 }[name] || 0.012;
    if (now - (this.lastPlay[name] || 0) < minGap) return;
    this.lastPlay[name] = now;
    const ex = { bumper: 0.03, sling: 0.01, spinner: 0.01, rampDown: 0.15, combo: 0.2, jackpot: 0.5, superJackpot: 1, god: 0.4, multiball: 1, skill: 0.3, scoop: 0.1, magnet: 0.2 }[name];
    if (ex && this.music) this.music.excite(ex);
    if (name === 'drain' && this.music) this.music.drain();
    // échantillon prêt : une seule source ; sinon synthèse en direct, et l'échantillon est préparé pour la suite
    if (this.bank && this.bank.ok) {
      const { key, gain, oo } = this.sfxKey(name, { ...o, v: Math.floor(Math.random() * (VARIANTS[name] || 1)) });
      const b = this.bank.get(key);
      if (b) {
        const n = this.ctx.createBufferSource(); n.buffer = b;
        if (gain === 1) n.connect(this.sampleIn); else { const g = this.ctx.createGain(); g.gain.value = gain; n.connect(g).connect(this.sampleIn); }
        n.start();
        return;
      }
      this.wantSfx(name, oo, true);
    }
    this.synth(name, o);
  }

  // clé d'un bruitage : seuls comptent les paramètres qui changent le son ; la force du choc est un simple gain
  sfxKey(name, o) {
    const oo = { v: o.v || 0 };
    let gain = 1;
    if (o.speed && SPEED.has(name)) gain = Math.max(0.02, Math.min(1, o.speed / 300));
    if (name === 'bumper' || name === 'portalOut') oo.id = o.id;
    if (o.god && GODLY.has(name)) oo.god = (this.motifs && this.motifs[o.god]) || o.god;
    if (name === 'spinner') oo.n = Math.min(o.n || 1, 12);
    if (name === 'combo') oo.n = Math.min(o.n || 1, 5);
    if (name === 'plunger') oo.power = Math.round((o.power || 0) * 4) / 4;
    return { key: `s|${name}|${oo.id || ''}|${oo.god || ''}|${oo.n || ''}|${oo.power ?? ''}|${oo.v}`, gain, oo };
  }
  wantSfx(name, o, urgent) {
    const { key, oo } = this.sfxKey(name, o);
    if (this.bank.map.has(key) || this.bank.jobs.has(key)) return;
    this.dry = true; this.end = 0;
    try { this.synth(name, oo); } finally { this.dry = false; }
    if (!this.end) return;
    this.bank.want(key, this.end, 2, (off) => {
      const keep = [this.ctx, this.sfxBus, this.verb];
      const m = off.createChannelMerger(2), d = off.createGain(), w = off.createGain();
      for (const g of [d, w]) { g.channelCount = 1; g.channelCountMode = 'explicit'; }
      d.connect(m, 0, 0); w.connect(m, 0, 1); m.connect(off.destination);
      this.ctx = off; this.sfxBus = d; this.verb = w;
      try { this.synth(name, oo); } finally { [this.ctx, this.sfxBus, this.verb] = keep; }
    }, urgent);
  }
  stats() {
    const b = this.bank;
    return { echantillons: b ? b.map.size : 0, Mo: b ? +(b.bytes / 1048576).toFixed(1) : 0, attente: b ? b.jobs.size : 0, echecs: b ? b.failed : 0, voixMax: this.voicesMax, notesRejouees: this.music && this.music.hits, notesEnRetard: this.music && this.music.late, pasSautes: this.music && this.music.skipped };
  }

  // recette de chaque bruitage (jouée dans le contexte courant : direct ou hors ligne)
  synth(name, o = {}) {
    const s = o.speed ? Math.min(1, o.speed / 300) : 1;
    switch (name) {
      case 'flipperUp':
        this.noise({ dur: 0.07, vol: 0.35, type: 'bandpass', f: 1600, q: 0.8 });
        this.tone({ f: 140, f2: 60, type: 'square', dur: 0.08, vol: 0.18 });
        break;
      case 'flipperDown':
        this.noise({ dur: 0.05, vol: 0.12, type: 'bandpass', f: 900 });
        break;
      case 'flipperHit':
        this.tone({ f: 200, f2: 90, type: 'triangle', dur: 0.08, vol: 0.2 * s });
        break;
      case 'wall':
        this.noise({ dur: 0.05, vol: 0.25 * s, type: 'bandpass', f: 2400, q: 2 });
        this.tone({ f: 1800 + Math.random() * 400, type: 'sine', dur: 0.05, vol: 0.05 * s });
        break;
      case 'rubber':
        this.tone({ f: 160, f2: 80, type: 'sine', dur: 0.09, vol: 0.25 * s });
        break;
      case 'click':
        this.tone({ f: 3200, type: 'sine', dur: 0.04, vol: 0.12 * s });
        break;
      case 'bumper': {
        const base = { b1: 330, b2: 392, b3: 440 }[o.id] || 370;
        this.tone({ f: base, f2: base / 2, type: 'square', dur: 0.12, vol: 0.16 });
        this.noise({ dur: 0.12, vol: 0.3, type: 'highpass', f: 2500, verb: 0.2 });
        this.noise({ t: 0.01, dur: 0.35, vol: 0.18, type: 'lowpass', f: 700, f2: 150, verb: 0.3 });
        break;
      }
      case 'sling':
        this.noise({ dur: 0.08, vol: 0.35, type: 'bandpass', f: 1300, q: 1.2 });
        this.tone({ f: 260, f2: 130, type: 'square', dur: 0.07, vol: 0.12 });
        break;
      case 'drop':
        this.tone({ f: 120, f2: 60, type: 'square', dur: 0.12, vol: 0.2 });
        this.noise({ dur: 0.1, vol: 0.25, f: 600 });
        break;
      case 'dropReset':
        this.noise({ dur: 0.15, vol: 0.3, f: 800, type: 'bandpass' });
        this.tone({ f: 90, type: 'square', dur: 0.1, vol: 0.12 });
        break;
      case 'standup':
        this.tone({ f: 1046, type: 'triangle', dur: 0.15, vol: 0.18, verb: 0.3 });
        this.noise({ dur: 0.04, vol: 0.2, f: 3000 });
        break;
      case 'spinner':
        for (let k = 0; k < Math.min(o.n || 1, 12); k++) this.tone({ t: k * 0.045 * (1 + k * 0.08), f: 2400 - k * 60, type: 'square', dur: 0.02, vol: 0.06 });
        break;
      case 'lane':
        this.pluck(NOTE(74 + (o.v ?? Math.floor(Math.random() * 3)) * 2), 0, 0.15);
        break;
      case 'skill':
        [62, 66, 69, 74, 78, 81].forEach((m, k) => this.pluck(NOTE(m), k * 0.07, 0.2));
        this.thunder(0.4, 0.4);
        break;
      case 'mult':
        [69, 74, 78, 81].forEach((m, k) => this.pluck(NOTE(m), k * 0.06, 0.18));
        break;
      case 'rampUp':
        this.noise({ dur: 0.7, vol: 0.18, type: 'bandpass', f: 400, f2: 2600, q: 2 });
        break;
      case 'rampDown':
        this.noise({ dur: 0.5, vol: 0.15, type: 'bandpass', f: 2200, f2: 500, q: 2 });
        this.tone({ f: 587, type: 'triangle', dur: 0.25, vol: 0.12, verb: 0.4 });
        this.tone({ t: 0.08, f: 880, type: 'triangle', dur: 0.3, vol: 0.12, verb: 0.4 });
        break;
      case 'rampFail':
        this.tone({ f: 300, f2: 120, type: 'sawtooth', dur: 0.3, vol: 0.08 });
        break;
      case 'combo':
        [74, 79, 83].forEach((m, k) => this.pluck(NOTE(m + Math.min(o.n || 1, 5)), k * 0.05, 0.18));
        break;
      case 'scoop':
        this.tone({ f: 110, f2: 40, type: 'sawtooth', dur: 0.9, vol: 0.18, verb: 0.5 });
        this.noise({ dur: 1.0, vol: 0.2, type: 'lowpass', f: 400, f2: 80, verb: 0.5 });
        break;
      case 'kick':
        this.tone({ f: 90, f2: 40, type: 'square', dur: 0.12, vol: 0.3 });
        this.noise({ dur: 0.1, vol: 0.4, f: 900 });
        break;
      case 'helios':
        // envol du char du soleil : glissando lumineux, accord qui s'ouvre, souffle du vent
        this.tone({ t: 0, f: 180, f2: 720, type: 'sawtooth', dur: 0.9, vol: 0.08, verb: 0.4 });
        [62, 66, 69, 74, 78, 81].forEach((m, k) => this.pluck(NOTE(m), 0.25 + k * 0.07, 0.16));
        this.noise({ t: 0.1, dur: 2.4, vol: 0.14, type: 'bandpass', f: 500, f2: 2600, q: 2, verb: 0.6 });
        break;
      case 'tunnel':
        this.tone({ t: 0, f: 70, f2: 220, type: 'sawtooth', dur: 0.5, vol: 0.12 });
        this.noise({ t: 0.3, dur: 1.7, vol: 0.2, type: 'bandpass', f: 300, f2: 1400, q: 3, verb: 0.5 });
        this.noise({ t: 1.1, dur: 0.9, vol: 0.14, type: 'lowpass', f: 600, f2: 150, verb: 0.6 });
        break;
      case 'disc':
        this.noise({ dur: 0.6, vol: 0.12, type: 'bandpass', f: 500, f2: 1600, q: 2, verb: 0.3 });
        break;
      case 'magnet':
        this.tone({ f: 60, type: 'sawtooth', dur: 0.9, vol: 0.12, attack: 0.05 });
        this.tone({ f: 120, f2: 240, type: 'square', dur: 0.5, vol: 0.04 });
        this.noise({ dur: 0.4, vol: 0.15, type: 'highpass', f: 3000, verb: 0.2 });
        break;
      case 'forge':
        this.tone({ f: 220, type: 'triangle', dur: 0.6, vol: 0.18, verb: 0.5 });
        this.tone({ f: 660, type: 'sine', dur: 0.9, vol: 0.08, verb: 0.6 });
        this.noise({ dur: 0.08, vol: 0.4, type: 'highpass', f: 2000 });
        break;
      case 'hop':
        this.tone({ f: 300, f2: 900, type: 'sine', dur: 0.4, vol: 0.12, verb: 0.3 });
        break;
      case 'land':
        this.tone({ f: 150, f2: 70, type: 'sine', dur: 0.12, vol: 0.25 });
        break;
      case 'zap':
        this.thunder(0, 0.3);
        break;
      case 'tunnelOut':
        this.noise({ dur: 0.25, vol: 0.25, type: 'bandpass', f: 1800, f2: 600, q: 2 });
        this.pluck(NOTE(81), 0.05, 0.14);
        break;
      case 'plungerPull':
        this.noise({ dur: 0.4, vol: 0.08, type: 'bandpass', f: 300, f2: 900, q: 3 });
        break;
      case 'plunger':
        this.noise({ dur: 0.12, vol: 0.3 + 0.3 * (o.power || 0), f: 700 });
        this.tone({ f: 80, f2: 40, type: 'sine', dur: 0.15, vol: 0.3 });
        break;
      case 'god': {
        // chœur commun (accord tenu, voix détimbrées) puis signature du dieu
        this.choir([50, 57, 62, 66], 0.35, 2.4, 0.05);
        this.godMotif(o.god, 0.05);
        break;
      }
      case 'rescue':
        // le temps se suspend : souffle inversé, chœur qui monte, battement grave
        this.noise({ dur: 1.0, vol: 0.18, type: 'bandpass', f: 300, f2: 5000, q: 0.8, verb: 0.7 });
        this.choir([50, 57, 62, 69], 0.1, 1.8, 0.05);
        this.tone({ f: 55, type: 'sine', dur: 0.5, vol: 0.4 });
        this.tone({ t: 0.6, f: 55, type: 'sine', dur: 0.5, vol: 0.3 });
        break;
      case 'rescueAct':
        switch (o.god) {
          case 'zeus': this.thunder(0, 0.75); this.thunder(0.08, 0.5); break;
          case 'poseidon':
            this.noise({ dur: 1.8, vol: 0.4, type: 'lowpass', f: 2500, f2: 400, q: 0.6, verb: 0.6 });
            this.noise({ dur: 1.2, vol: 0.2, type: 'highpass', f: 3000, verb: 0.5 });
            this.tone({ f: 80, f2: 40, type: 'sine', dur: 1.0, vol: 0.35 });
            break;
          case 'athena':
            [1, 2.76, 5.4, 8.9].forEach((m, k) => this.tone({ f: 330 * m, type: 'sine', dur: 1.6 - k * 0.3, vol: 0.12 / (k + 1), verb: 0.7 }));
            this.noise({ dur: 0.08, vol: 0.4, type: 'highpass', f: 2000 });
            break;
          case 'ares':
            this.tone({ f: 90, f2: 25, type: 'sine', dur: 1.2, vol: 0.6 });
            this.noise({ dur: 1.4, vol: 0.5, type: 'lowpass', f: 1800, f2: 80, q: 0.5, verb: 0.6 });
            this.noise({ dur: 0.15, vol: 0.4, type: 'highpass', f: 1500 });
            break;
          case 'apollon':
            [62, 66, 69, 74, 78, 81, 86, 90, 93].forEach((m, k) => this.pluck(NOTE(m), k * 0.07, 0.17));
            this.tone({ f: NOTE(86), type: 'sine', dur: 2.0, vol: 0.06, attack: 0.3, verb: 0.9 });
            break;
          case 'hermes':
            for (let k = 0; k < 8; k++) this.noise({ t: k * 0.07, dur: 0.06, vol: 0.12, type: 'bandpass', f: 900 + k * 120, q: 3 });
            [81, 86, 90, 93].forEach((m, k) => this.tone({ t: 0.1 + k * 0.05, f: NOTE(m), type: 'sine', dur: 0.2, vol: 0.1, verb: 0.4 }));
            this.noise({ dur: 0.7, vol: 0.15, type: 'bandpass', f: 700, f2: 3500, q: 1 });
            break;
          case 'hades':
            this.tone({ f: 60, f2: 28, type: 'sawtooth', dur: 1.8, vol: 0.18, verb: 0.7 });
            this.noise({ dur: 1.5, vol: 0.25, type: 'lowpass', f: 600, f2: 90, verb: 0.8 });
            this.tone({ t: 0.9, f: 220, type: 'sine', dur: 1.6, vol: 0.1, verb: 0.9 });
            this.tone({ t: 0.9, f: 220 * 2.76, type: 'sine', dur: 1.0, vol: 0.05, verb: 0.9 });
            break;
        }
        this.godMotif(o.god, 0.35);
        break;
      case 'godCall':
        // appel : cor (salpinx) + chœur bref, puis signature du dieu
        this.tone({ f: NOTE(57), type: 'sawtooth', dur: 0.5, vol: 0.09, attack: 0.04, verb: 0.7 });
        this.tone({ t: 0.32, f: NOTE(62), type: 'sawtooth', dur: 0.9, vol: 0.1, attack: 0.04, verb: 0.7 });
        this.choir([50, 57, 62], 0.3, 1.4, 0.035);
        break;
      case 'callEnd':
        this.tone({ f: NOTE(62), f2: NOTE(55), type: 'triangle', dur: 0.7, vol: 0.07, verb: 0.6 });
        break;
      case 'gift':
        [62, 66, 69, 74, 78].forEach((m, k) => this.pluck(NOTE(m), k * 0.06, 0.18));
        this.godMotif(o.god, 0.25);
        break;
      case 'divine':
        this.noise({ dur: 0.1, vol: 0.35, type: 'highpass', f: 2500 });
        this.tone({ f: 1800, f2: 300, type: 'sawtooth', dur: 0.25, vol: 0.05, verb: 0.4 });
        break;
      case 'slowmo':
        this.tone({ f: 420, f2: 60, type: 'sine', dur: 1.1, vol: 0.18, verb: 0.6 });
        this.noise({ dur: 1.0, vol: 0.12, type: 'lowpass', f: 2400, f2: 200, verb: 0.6 });
        this.tone({ t: 0.02, f: 48, f2: 30, type: 'sine', dur: 1.3, vol: 0.35 });
        break;
      case 'impact':
        this.tone({ f: 70, f2: 28, type: 'sine', dur: 1.4, vol: 0.45 });
        this.noise({ dur: 0.8, vol: 0.25, type: 'lowpass', f: 700, f2: 60, verb: 0.7 });
        break;
      case 'pillarUp':
        this.noise({ dur: 0.6, vol: 0.2, type: 'bandpass', f: 200, f2: 900, q: 1.5 });
        this.tone({ t: 0.5, f: NOTE(74), type: 'triangle', dur: 0.6, vol: 0.12, verb: 0.5 });
        this.tone({ t: 0.5, f: NOTE(81), type: 'triangle', dur: 0.6, vol: 0.08, verb: 0.5 });
        break;
      case 'pillarDown':
        this.noise({ dur: 0.5, vol: 0.15, type: 'bandpass', f: 900, f2: 200, q: 1.5 });
        break;
      case 'pillarHit':
        this.tone({ f: 1200, type: 'triangle', dur: 0.25, vol: 0.12, verb: 0.4 });
        this.noise({ dur: 0.06, vol: 0.3, type: 'highpass', f: 3000 });
        break;
      case 'stone':
        this.noise({ dur: 0.5, vol: 0.06, type: 'bandpass', f: 180, f2: 120, q: 2, verb: 0.2 });
        break;
      case 'portalIn':
        // aspiré dans le gouffre : glissando descendant + souffle grave
        this.tone({ f: 900, f2: 70, type: 'sine', dur: 0.55, vol: 0.2, verb: 0.4 });
        this.tone({ f: 450, f2: 40, type: 'triangle', dur: 0.6, vol: 0.12 });
        this.noise({ dur: 0.9, vol: 0.18, type: 'lowpass', f: 1400, f2: 120, verb: 0.6 });
        break;
      case 'portalOut':
        // jaillit du portail : « pop » + glissando montant + cloche
        this.tone({ f: 120, f2: 1100, type: 'sine', dur: 0.22, vol: 0.22 });
        this.noise({ dur: 0.08, vol: 0.3, type: 'bandpass', f: 1800, q: 1.5 });
        this.pluck(NOTE(o.id === 'tartare' ? 74 : 81), 0.12, 0.16);
        this.pluck(NOTE(o.id === 'tartare' ? 81 : 86), 0.2, 0.12);
        break;
      case 'kickback':
        // ressort cartoon : « boing » vibré
        this.tone({ f: 110, f2: 520, type: 'square', dur: 0.12, vol: 0.12 });
        for (let k = 0; k < 5; k++) this.tone({ t: 0.06 + k * 0.05, f: 380 - k * 30, f2: 300 - k * 30, type: 'sine', dur: 0.06, vol: 0.14 * (1 - k / 6) });
        this.noise({ dur: 0.1, vol: 0.35, f: 900 });
        break;
      case 'lock':
        // la cage se referme : coup métallique + accord sombre
        this.tone({ f: 70, f2: 35, type: 'square', dur: 0.2, vol: 0.25 });
        this.noise({ dur: 0.12, vol: 0.4, type: 'highpass', f: 2500 });
        [50, 53, 57].forEach((m, k) => this.tone({ t: 0.15, f: NOTE(m), type: 'sawtooth', dur: 1.4, vol: 0.05, attack: 0.08, verb: 0.6 }));
        this.choir([62, 65, 69], 0.2, 1.6, 0.04);
        break;
      case 'whoosh':
        this.noise({ dur: 0.35, vol: 0.12 * s, type: 'bandpass', f: 600, f2: 2400, q: 1.2 });
        break;
      case 'jackpot':
        this.thunder(0, 0.6);
        [62, 69, 74, 78, 81, 86].forEach((m, k) => this.pluck(NOTE(m), 0.1 + k * 0.06, 0.24));
        break;
      case 'superJackpot':
        this.thunder(0, 0.8); this.thunder(0.6, 0.6);
        [62, 66, 69, 74, 78, 81, 86, 90].forEach((m, k) => this.pluck(NOTE(m), 0.1 + k * 0.07, 0.26));
        break;
      case 'multiball':
        this.thunder(0, 0.7);
        for (let k = 0; k < 12; k++) this.pluck(NOTE([62, 63, 66, 67][k % 4] + 12 * Math.floor(k / 4)), 0.3 + k * 0.08, 0.22);
        break;
      case 'extraBall':
        [74, 78, 81, 86, 81, 86, 90].forEach((m, k) => this.pluck(NOTE(m), k * 0.1, 0.24));
        break;
      case 'save':
        this.thunder(0, 0.35);
        [74, 81].forEach((m, k) => this.pluck(NOTE(m), 0.2 + k * 0.12, 0.2));
        break;
      case 'styx':
        this.tone({ f: 220, f2: 110, type: 'sawtooth', dur: 0.6, vol: 0.06, verb: 0.5 });
        break;
      case 'drainSoft':
        this.tone({ f: 330, f2: 160, type: 'triangle', dur: 0.4, vol: 0.12 });
        break;
      case 'drain':
        [69, 66, 63, 62].forEach((m, k) => this.tone({ t: k * 0.18, f: NOTE(m), type: 'triangle', dur: 0.4, vol: 0.15, verb: 0.5 }));
        break;
      case 'bonusTick':
        this.tone({ f: 1318, type: 'square', dur: 0.06, vol: 0.06 });
        break;
      case 'bonusTotal':
        [74, 78, 81].forEach((m, k) => this.pluck(NOTE(m), k * 0.05, 0.2));
        break;
      case 'warning':
        this.tone({ f: 220, type: 'square', dur: 0.25, vol: 0.12 });
        break;
      case 'nudge':
        this.tone({ f: 60, f2: 40, type: 'sine', dur: 0.15, vol: 0.35 });
        break;
      case 'tilt':
        this.tone({ f: 110, type: 'sawtooth', dur: 1.5, vol: 0.2 });
        this.thunder(0, 0.5);
        break;
      case 'start':
        this.thunder(0, 0.5);
        [50, 57, 62, 66, 69, 74].forEach((m, k) => this.pluck(NOTE(m), 0.3 + k * 0.1, 0.24));
        break;
      case 'gameOver':
        [74, 70, 69, 66, 62].forEach((m, k) => this.pluck(NOTE(m), k * 0.25, 0.22));
        break;
    }
  }
}
