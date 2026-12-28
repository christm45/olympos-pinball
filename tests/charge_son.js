// Charge du fil audio : le jeu sonore est rendu hors ligne tranche par tranche (0,25 s) ; on chronomètre
// chaque tranche. 100 % = le fil audio ne tient plus le temps réel (craquements, musique qui se fige).
(async () => {
  const S0 = __olympos.sound, C = S0.constructor, out = [];
  if (S0.ctx) await S0.ctx.suspend();
  const cas = { silence: null, musique: [], film: [[1, 'film', { nom: 'depart' }], [1.1, 'jackpot']], manege: [[1, 'manege'], [1.1, 'god', { god: 'zeus' }]], jackpots: [[1, 'jackpot'], [1.02, 'slowmo'], [1.02, 'impact'], [1.7, 'superJackpot'], [1.72, 'zap']],
    faveur: [[1, 'god', { god: 'hades' }], [1.01, 'slowmo'], [1.01, 'impact'], [1.3, 'zap']],
    deluge: [[1, 'multiball'], [1.05, 'impact'], [1.3, 'jackpot'], [1.5, 'rescueAct', { god: 'apollon' }], [1.7, 'jackpot'], [1.9, 'superJackpot'], [2, 'god', { god: 'poseidon' }], ...Array.from({ length: 40 }, (_, i) => [1 + i * 0.06, ['bumper', 'sling', 'standup', 'divine'][i % 4], { id: 'b1' }])] };
  for (const [nom, evs] of Object.entries(cas)) {
    const sr = 48000, off = new OfflineAudioContext(2, sr * 3.5, sr), AC = window.AudioContext;
    window.AudioContext = function () { return off; };
    const s = new C(S0.def); s.muted = false; s.musicOn = true; if (S0.bank) s.bank = S0.bank;
    try { s.init(); } finally { window.AudioContext = AC; }
    clearInterval(s.music.timer);
    s.music.want = s.music.state = nom === 'musique' ? 'play' : 'battle'; s.music.next = 0.05; s.music.gods = { zeus: 1, ares: 1, poseidon: 1, apollon: 1 };
    const marks = [];
    for (let k = 1; k < 14; k++) { const T = k * 0.25; off.suspend(T).then(() => { marks.push(performance.now());
      if (evs) { s.music.energy = 0.9; s.music.schedule(T + 0.55); } for (const [t, n, o] of evs || []) if (t >= T && t < T + 0.25) s.play(n, o);
      marks.push(performance.now()); off.resume(); }); }
    const t0 = performance.now(); await off.startRendering();
    const dur = []; for (let i = 1; i < marks.length - 1; i += 2) dur.push((marks[i + 1] - marks[i]) / 250 * 100);
    out.push({ cas: nom, 'charge moyenne %': +(dur.reduce((a, b) => a + b, 0) / dur.length).toFixed(1), 'pire tranche %': +Math.max(...dur).toFixed(1), voixMax: s.voicesMax || s.voices });
  }
  return JSON.stringify(out);
})()
