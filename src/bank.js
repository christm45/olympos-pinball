// Banque d'échantillons : chaque bruitage et chaque note d'instrument est synthétisé UNE fois hors ligne
// (OfflineAudioContext, fil à part), puis rejoué tel quel. En direct, un jackpot allumait plus de cent
// oscillateurs et filtres dans le fil audio, déjà à 50 % de sa capacité : la musique décrochait.
// Rejoué, un son ne coûte plus qu'une source, quelle que soit sa richesse.
const SILENCE = 1e-4;

export class Bank {
  constructor(sampleRate, maxBytes) {
    this.sr = sampleRate; this.max = maxBytes; this.bytes = 0;
    this.map = new Map();        // clé → AudioBuffer (ordre = du plus ancien au plus récent utilisé)
    this.jobs = new Map();       // clé → { len, ch, build, cbs }
    this.active = 0; this.rendered = 0; this.failed = 0;
    this.ok = typeof OfflineAudioContext !== 'undefined';
  }

  get(key) {
    const b = this.map.get(key);
    if (b) { this.map.delete(key); this.map.set(key, b); }
    return b;
  }

  // demande un échantillon ; urgent = passe devant les préparations ; cb(buffer) quand il est prêt
  want(key, len, ch, build, urgent, cb) {
    if (this.map.has(key)) { if (cb) cb(this.map.get(key)); return; }
    let j = this.jobs.get(key);
    if (!j) this.jobs.set(key, (j = { key, len, ch, build, cbs: [], running: false, urgent: false }));
    if (cb) j.cbs.push(cb);
    if (urgent) j.urgent = true;
    this.pump();
  }

  pump() {
    while (this.active < 2) {
      let j = null;
      for (const q of this.jobs.values()) if (!q.running && (!j || q.urgent)) { j = q; if (q.urgent) break; }
      if (!j) return;
      j.running = true; this.active++;
      this.render(j).then((b) => { this.store(j.key, b); for (const cb of j.cbs) cb(b); }, () => { if (++this.failed > 5) this.ok = false; })
        .finally(() => { this.jobs.delete(j.key); this.active--; this.pump(); });
    }
  }

  async render(j) {
    const off = new OfflineAudioContext(j.ch, Math.max(1, Math.ceil(j.len * this.sr)), this.sr);
    j.build(off);
    const b = await off.startRendering();
    this.rendered++;
    // fin silencieuse coupée : deux à trois fois moins de mémoire
    let n = 1;
    for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); let i = d.length - 1; while (i > n && Math.abs(d[i]) < SILENCE) i--; if (i > n) n = i; }
    n = Math.min(b.length, n + 64);
    if (n > b.length * 0.9) return b;
    const s = new AudioBuffer({ length: n, numberOfChannels: b.numberOfChannels, sampleRate: this.sr });
    for (let c = 0; c < b.numberOfChannels; c++) s.copyToChannel(b.getChannelData(c).subarray(0, n), c);
    return s;
  }

  store(key, b) {
    this.map.set(key, b); this.bytes += b.length * b.numberOfChannels * 4;
    for (const [k, o] of this.map) {
      if (this.bytes <= this.max || k === key) break;
      this.map.delete(k); this.bytes -= o.length * o.numberOfChannels * 4;
    }
  }
}
