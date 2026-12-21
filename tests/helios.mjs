// Char d'Hélios : une bille tirée dans l'orbite droite (char allumé) part sur le rail doré, passe l'anneau
// du soleil, revient en jeu dans l'orbite gauche et redescend sans se coincer ni s'échapper.
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { buildTable } = await import('../src/table.js');
const { World } = await import('../src/physics.js');
const { Game } = await import('../src/game.js');
const T = buildTable();
const dt = 1 / 240;
let bad = 0;
const w0 = new World(T);
console.log(`rail : ${w0.skyDef.len.toFixed(0)} unités, anneau du soleil à ${w0.skyDef.sunS.toFixed(0)}`);
for (const [vx, vy] of [[0, 230], [8, 260], [-6, 200], [0, 300]]) {
  const w = new World(T);
  const ev = [];
  const game = new Game(w, T, { sfx: () => {}, fx: (n) => ev.push(n), dmd: { show() {}, clearQueue() {} } });
  game.start();
  for (let i = 0; i < 50; i++) { w.step(dt); game.update(dt); }
  w.balls.length = 0; game.pendingLaunches = 0;
  const b = w.addBall(44.25, 54); b.vx = vx; b.vy = vy;
  let t = 0, tSky = null, tBack = null, maxH = 0, minY = 999, out = '';
  while (t < 9) {
    w.step(dt); game.update(dt); t += dt;
    if (b.state === 'sky' && tSky == null) tSky = t;
    if (b.state === 'sky') maxH = Math.max(maxH, b.h);
    if (tSky != null && tBack == null && b.state === 'play') tBack = t;
    if (tBack != null) minY = Math.min(minY, b.y);
    if (!Number.isFinite(b.x) || (b.state === 'play' && (b.x < -1 || b.x > 53 || b.y > 110))) { out = 'ÉCHAPPÉE'; break; }
    if (b.state === 'gone') { out = 'drain'; break; }
  }
  const ok = tSky != null && tBack != null && ev.includes('skySun') && !out.startsWith('É') && minY < 50;
  if (!ok) bad++;
  console.log(`tir v=(${vx},${vy}) : ${ok ? 'ok' : 'ÉCHEC'} départ ${tSky?.toFixed(2)} s, course ${tBack && tSky ? (tBack - tSky).toFixed(2) : '—'} s, h max ${maxH.toFixed(1)}, redescend jusqu'à y=${minY.toFixed(0)} ${out}`);
}
console.log(bad ? `${bad} échec(s)` : "Char d'Hélios OK");

// Ailes d'Hermès : rampe droite allumée → looping hors table → retour sur la rampe → tir compté
{
  let bad2 = 0;
  for (const v of [190, 220, 260]) {
    const w = new World(T);
    const ev = [];
    const game = new Game(w, T, { sfx: () => {}, fx: (n) => ev.push(n), dmd: { show() {}, clearQueue() {} } });
    game.start();
    for (let i = 0; i < 50; i++) { w.step(dt); game.update(dt); }
    w.balls.length = 0; game.pendingLaunches = 0;
    const b = w.addBall(34.5, 50); b.vx = 0; b.vy = v;
    let t = 0, loop = false, top = false, maxH = 0, back = false, out = '';
    while (t < 6) {
      w.step(dt); game.update(dt); t += dt;
      if (b.state === 'sky') { loop = true; maxH = Math.max(maxH, b.h); }
      if (loop && b.state === 'play') back = true;
      if (!Number.isFinite(b.x) || (b.state === 'play' && (b.x < -1 || b.x > 53 || b.y > 110))) { out = 'ÉCHAPPÉE'; break; }
      if (b.state === 'gone') break;
    }
    top = ev.includes('skySun');
    const ok = loop && top && back && ev.includes('shot') && !out;
    if (!ok) bad2++;
    console.log(`rampe droite v=${v} : ${ok ? 'ok' : 'ÉCHEC'} looping ${loop}, sommet ${top}, h max ${maxH.toFixed(1)}, retour ${back}, tir compté ${ev.includes('shot')} ${out}`);
  }
  console.log(bad2 ? `${bad2} échec(s) Ailes d'Hermès` : "Ailes d'Hermès OK");
}
