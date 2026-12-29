// Parties complètes simulées des tables à thème : pas d'exception, fin de partie atteinte, contenu visible.
// usage : node tests/partie_tables.mjs [table] [graine] [parties]
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { World } = await import('../src/physics.js'); const { fmt } = await import('../src/game.js');
const { creerJeu } = await import('../src/tables/mondes/regles.js'); const { THEMES, activer } = await import('../src/tables/themes.js');
const id = process.argv[2] || 'mesa', th = THEMES[id]; activer(th);
const T = th.plan(), dt = 1 / 120; const { hasard } = await import('./hasard.mjs'), rnd = hasard(7 + Number(process.argv[3] || 0));
const tot = {}, cales = {}; let prec;
for (let g = 0; g < Number(process.argv[4] || 6); g++) {
  const w = new World(T), fx = {}, game = creerJeu(w, T, { sfx() {}, fx: (n) => { fx[n] = (fx[n] || 0) + 1; tot[n] = (tot[n] || 0) + 1; }, dmd: { show() {} } }, th); game.sansVue = true;
  game.start(); let t = 0, at = 0;
  while (game.state === 'play' && t < 2400) {
    for (const [i, f] of w.flippers.entries()) { let want = false; for (const b of w.balls) { if (b.state !== 'play') continue; const al = (b.x - f.x) * f.side; if (b.y > 26 || b.rate === undefined) b.rate = b.y > 26 ? undefined : rnd() < 0.12; if (!b.rate && b.y < f.y + 9 && al > 2.5 + rnd() * 5 && al < 9 && Math.abs(b.y - f.y) < 6 && b.speed > 3) want = true; } if (want !== f.pressed && (want || rnd() < 0.05)) game.flipper(i ? 'R' : 'L', want); }
    if (w.ballsInShooter().some((b) => b.y < 4.5) && !game.plungerHeld && t > at) { game.plunger(true); at = t + 0.4 + rnd() * 0.8; }
    if (game.plungerHeld && t > at) game.plunger(false);
    const nb = game.debloquees || 0; w.step(dt); const av = w.balls.map((b) => [b.x, b.y]); game.update(dt); t += dt;
    if ((game.debloquees || 0) > nb) for (const [i, b] of w.balls.entries()) if (b.state === 'hop' && b.hopA.t === 0) { const k = b.hopA.x0.toFixed(0) + ',' + b.hopA.y0.toFixed(0); cales[k] = (cales[k] || 0) + 1; }
    for (const b of w.balls) if (!Number.isFinite(b.x + b.y)) throw new Error('bille NaN ' + b.state + ' ' + JSON.stringify(prec));
    prec = w.balls.map((b) => [b.state, b.x, b.y, b.vx, b.vy]);
    if (!Number.isFinite(game.score)) throw new Error('score');
  }
  console.log(`${id} ${g + 1}: ${game.state} en ${(t / 60).toFixed(1)} min, ${fmt(game.score)}, quêtes ${game.godsCompleted}/6 niv. ${game.level}${game.debloquees ? `, billes débloquées ${game.debloquees}` : ''}`);
  if (game.state === 'play') { process.exitCode = 1; console.log('  bloquée :', w.balls.map((b) => [b.state, b.x.toFixed(1), b.y.toFixed(1), b.vx.toFixed(1), b.vy.toFixed(1)].join(' ')), 'tenues', game.timers.length, 'lancements', game.pendingLaunches, 'moment', !!game.moment, 'multi', game.mbActive); }
}
if (Object.keys(cales).length) console.log('    calée en', JSON.stringify(cales));
console.log('   ', Object.entries(tot).map(([k, v]) => k + ':' + v).join(' '));
