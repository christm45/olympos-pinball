// Parties complètes simulées (règles + physique), IA simple : pas d'exception, la partie se termine.
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { buildTable } = await import('../src/table.js');
const { World } = await import('../src/physics.js');
const { Game, fmt } = await import('../src/game.js');
const T = buildTable();
const dt = 1 / 120;
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
for (let g = 0; g < 6; g++) {
  const w = new World(T);
  const msgs = {}; const fx = {};
  const game = new Game(w, T, { sfx: () => {}, fx: (n) => (fx[n] = (fx[n] || 0) + 1), dmd: { show: (t) => (msgs[t] = (msgs[t] || 0) + 1), clearQueue() {} } });
  game.start();
  let t = 0, plungeAt = 0;
  while (game.state === 'play' && t < 3600) {
    for (const [i, f] of w.flippers.entries()) {
      let want = false;
      for (const b of w.balls) {
        if (b.state !== 'play') continue;
        const along = (b.x - f.x) * f.side;
        if (b.y < 22 && along > 2.5 + rnd() * 4 && along < 9 && Math.abs(b.y - f.y) < 6 && b.speed > 3) want = true;
      }
      const side = i ? 'R' : 'L';
      if (want !== f.pressed && (want || rnd() < 0.05)) game.flipper(side, want);
    }
    if (w.ballsInShooter().some((b) => b.y < 4.5) && !game.plungerHeld && t > plungeAt) { game.plunger(true); plungeAt = t + 0.4 + rnd() * 0.8; }
    if (game.plungerHeld && t > plungeAt) game.plunger(false);
    w.step(dt); game.update(dt); t += dt;
  }
  const top = Object.entries(msgs).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${k}×${v}`).join(', ');
  console.log(`partie ${g + 1}: ${game.state} en ${(t / 60).toFixed(1)} min, score ${fmt(game.score)}, dieux ${game.godsCompleted}/7 niveau ${game.level}`);
  console.log('   ', top);
  console.log('    divin:', JSON.stringify({ appels: fx.godCall || 0, dons: fx.gift || 0, ratés: fx.callEnd || 0, sauvetages: (fx.rescue || 0) + '/' + (fx.rescueAct || 0), gouffres: fx.portalOut || 0, kickbacks: fx.kickback || 0, captures: fx.lock || 0, conseil: fx.divineMB || 0, lancers: fx.thrownLand || 0, temple_ouvert: fx.templePortalOpen || 0, deluges: fx.deluge || 0, rails_hors_table: fx.skyEnter || 0, retours_helios: fx.skyDone || 0 }));
}
