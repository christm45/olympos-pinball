// Rendu hors ligne d'un pot-pourri de la musique (titre, jeu calme, jeu intense, bataille, ascension, enfers)
// → window.__wav (WAV mono base64) et window.__stats (crête / efficace par section). Lancé par tests/shot.mjs.
(async () => {
  const SoundC = __olympos.sound.constructor, sr = 44100;
  const plan = [['titre', 'attract', 12, 0, {}], ['jeu calme', 'play', 14, 0.05, {}], ['jeu intense', 'play', 14, 0.85, { zeus: 1, ares: 1, hermes: 1 }],
    ['bataille', 'battle', 16, 0.6, { zeus: 1, ares: 1, poseidon: 1 }], ['ascension', 'ascension', 10, 0.5, {}], ['enfers', 'underworld', 10, 0, {}]];
  const total = plan.reduce((a, p) => a + p[2], 0) + 3;
  const off = new OfflineAudioContext(1, sr * total, sr);
  const AC = window.AudioContext; window.AudioContext = function () { return off; };
  const s = new SoundC(__olympos.sound.def); s.bank = window.__banque || null; s.muted = false; s.musicOn = true;
  try { s.init(); } finally { window.AudioContext = AC; }
  window.__stage = 'init'; clearInterval(s.music.timer);
  const m = s.music; m.next = 0.05; let t0 = 0; const marks = [];
  // les notes sont créées au fil du rendu (comme en direct) : créées toutes d'avance, leurs filtres
  // tourneraient dès le début et le rendu deviendrait interminable
  for (const [nom, st, sec, e, gods] of plan) {
    marks.push([nom, t0, t0 + sec]);
    for (let tt = t0; tt < t0 + sec; tt += 0.25) {
      const a0 = t0, first = tt === t0;
      off.suspend(+tt.toFixed(3)).then(() => {
        if (first) { m.want = st; m.gods = gods; }
        m.energy = Math.max(m.energy, e);
        if (nom === 'jeu calme' && Math.abs(tt - a0 - 8) < 0.1) m.drain();
        m.schedule(tt + 0.45); off.resume();
      });
    }
    t0 += sec;
  }
  window.__stage = 'rendu ' + off.length; const t9 = performance.now();
  const buf = await off.startRendering(); window.__stage = 'fini ' + Math.round(performance.now() - t9) + ' ms';
  const d = buf.getChannelData(0);
  window.__stats = marks.map(([n, a, b]) => { let pk = 0, ss = 0; const i0 = (a * sr) | 0, i1 = Math.min(d.length, (b * sr) | 0); for (let i = i0; i < i1; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; ss += v * v; } return [n, +pk.toFixed(2), +Math.sqrt(ss / (i1 - i0)).toFixed(3)]; });
  const n = d.length, ab = new ArrayBuffer(44 + n * 2), v = new DataView(ab);
  const w = (o, str) => { for (let i = 0; i < str.length; i++) v.setUint8(o + i, str.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i] * 1.5)) * 32767, true);
  const bytes = new Uint8Array(ab); let bin = ''; for (let i = 0; i < bytes.length; i += 32768) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
  window.__wav = btoa(bin);
})().catch((e) => { window.__err = String(e && e.stack); }); 1
