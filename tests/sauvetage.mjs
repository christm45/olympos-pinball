// Sauvetage divin : chaque dieu, depuis plusieurs points du drain → la bille revient en jeu sans se coincer.
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { buildTable } = await import('../src/table.js');
const { World } = await import('../src/physics.js');
const { Game } = await import('../src/game.js');
const T = buildTable();
const dt = 1 / 240;
const gods = ['zeus', 'poseidon', 'athena', 'ares', 'apollon', 'hermes', 'hades'];
const xs = [2.5, 12, 23.5, 35, 44.5];
let bad = 0;
for (const god of gods) {
  const res = [];
  for (const x of xs) {
    const w = new World(T);
    const fx = [];
    const game = new Game(w, T, { sfx: () => {}, fx: (n) => fx.push(n), dmd: { show() {}, clearQueue() {} } });
    game.start();
    // retirer la bille du lanceur, en mettre une qui tombe dans le drain
    for (let i = 0; i < 50; i++) { w.step(dt); game.update(dt); }
    w.balls.length = 0; game.pendingLaunches = 0;
    game.saveUntil = 0; game.saveArmed = false;
    for (const g of gods) game.godDone[g] = g === god;
    game.rescues = 1;
    const b = w.addBall(x, 4); b.vx = 0; b.vy = -180;
    let maxY = 0, rescued = false, t = 0, drained = false, tBack = null, prevSt = b.state;
    let lastMove = 0, px = b.x, py = b.y;
    while (t < 10) {
      w.step(dt); game.update(dt); t += dt;
      if (b.state === 'rescue') rescued = true;
      if (rescued && tBack == null && b.state === 'play' && prevSt !== 'play') tBack = t;
      prevSt = b.state;
      if (b.state === 'gone') { drained = true; break; }
      if (b.state === 'play' || b.state === 'hop') maxY = Math.max(maxY, b.y);
      if (Math.hypot(b.x - px, b.y - py) > 0.5) { lastMove = t; px = b.x; py = b.y; }
      if (!Number.isFinite(b.x) || (b.state === 'play' && (b.x < -1 || b.x > 53 || b.y > 110))) { drained = true; res.push(`x${x}:ÉCHAPPÉE`); bad++; break; }
    }
    const ok = rescued && maxY > 20;
    const stuck = !drained && t - lastMove > 2.5;
    if (!ok || stuck) bad++;
    // survie sans toucher aux flippers après le retour en jeu (une bille relâchée au centre file au drain)
    const surv = tBack == null ? 0 : (drained ? t : 10) - tBack;
    res.push(`x${x}:${ok ? 'ok' : 'ÉCHEC'} maxY=${maxY.toFixed(0)} survie=${surv.toFixed(1)}s${stuck ? ' COINCÉE' : ''}`);
  }
  console.log(god.padEnd(9), res.join('  '));
}
console.log(bad ? `${bad} problème(s)` : 'tous les sauvetages réussissent');
