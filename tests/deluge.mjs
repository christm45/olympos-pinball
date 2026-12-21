// Déluge divin : bille dans le portail du temple → 10 billes lancées par les dieux, sans fuite ni NaN.
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { buildTable } = await import('../src/table.js');
const { World } = await import('../src/physics.js');
const { Game } = await import('../src/game.js');
const T = buildTable();
const dt = 1 / 120;
let fails = 0;
for (let run = 0; run < 5; run++) {
  const w = new World(T);
  const fx = {};
  const game = new Game(w, T, { sfx: () => {}, fx: (n) => (fx[n] = (fx[n] || 0) + 1), dmd: { show() {}, clearQueue() {} } });
  game.start();
  w.balls.length = 0; game.pendingLaunches = 0;
  game.openTemplePortal();
  const b = w.addBall(22.3 + run * 0.6, 50); b.vy = 160 + run * 20; b.vx = (run - 2) * 1.5;
  let maxBalls = 0, escapes = 0, nan = 0, t = 0, captured = false;
  for (; t < 40; t += dt) {
    // flippers au hasard pour garder des billes en jeu
    for (const f of w.flippers) f.pressed = w.balls.some((q) => q.state === 'play' && q.y < 20 && Math.abs(q.x - f.x) < 9) && Math.random() < 0.7;
    w.step(dt); game.update(dt);
    if (fx.templePortal) captured = true;
    maxBalls = Math.max(maxBalls, w.balls.filter((q) => q.state !== 'gone').length);
    for (const q of w.balls) {
      if (!Number.isFinite(q.x) || !Number.isFinite(q.y)) nan++;
      if (q.state === 'play' && (q.x < -1 || q.x > 53 || q.y > 108)) escapes++;
    }
  }
  const ok = captured && (fx.thrownLand || 0) === 10 && maxBalls >= 8 && !escapes && !nan;
  if (!ok) fails++;
  console.log(`essai ${run + 1}: capturée ${captured}, billes max ${maxBalls}, lancers ${fx.thrownLand || 0}, fuites ${escapes}, NaN ${nan}, état ${game.state} ${ok ? 'OK' : 'ÉCHEC'}`);
}
console.log(fails ? `${fails} échec(s)` : 'déluge OK');
