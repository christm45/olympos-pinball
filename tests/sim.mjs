// Banc physique sans rendu : tirs de flipper, lancement, et partie aléatoire longue (fuites, NaN).
import { buildTable, W, L } from '../src/table.js';
import { World } from '../src/physics.js';

const T = buildTable();
const dt = 1 / 120;
var pending = [];

function run(w, secs, fn) {
  for (let t = 0; t < secs; t += dt) { fn && fn(t); w.step(dt); }
}

// 1) Lancement à différentes puissances
for (const p of [0.3, 0.55, 0.75, 1]) {
  const w = new World(T);
  const b = w.addBall(T.plunger.x, T.plunger.y + 1.4);
  run(w, 0.5);
  w.plunge(p);
  let maxY = 0, lanes = [], ev = [];
  run(w, 4, () => { maxY = Math.max(maxY, b.y); for (const e of w.takeEvents()) ev.push(e.type === 'sensor' ? e.id : e.type); });
  console.log(`plunge ${p}: maxY=${maxY.toFixed(1)} fin=(${b.x.toFixed(1)},${b.y.toFixed(1)}) état=${b.state} evts=${[...new Set(ev)].join(',')}`);
}

// 2) Bille posée sur le flipper gauche levé, puis tir après lâcher (jeu « post pass »)
for (const side of ['L', 'R']) {
  for (const delay of [0.08, 0.15, 0.25, 0.35]) {
    const w = new World(T);
    const f = w.flippers.find((x) => x.id === side);
    f.pressed = true;
    const sx = side === 'L' ? 18 : 29;
    const b = w.addBall(sx, 22);
    run(w, 1.5);
    const cradled = `(${b.x.toFixed(1)},${b.y.toFixed(1)})`;
    f.pressed = false;
    run(w, delay);
    f.pressed = true;
    let maxY = 0; const hits = new Set();
    run(w, 2.5, () => { maxY = Math.max(maxY, b.y); for (const e of w.takeEvents()) hits.add(e.type === 'sensor' ? e.id : e.type === 'rampEnter' ? e.id : e.type); });
    console.log(`flip ${side} lâcher ${delay}s: berceau=${cradled} maxY=${maxY.toFixed(1)} → ${[...hits].join(',')}`);
  }
}

// 3) Partie aléatoire : 20 minutes simulées, flippers au hasard
{
  const w = new World(T);
  let rng = 12345; const rnd = () => ((rng = (rng * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  let drains = 0, escapes = 0, nan = 0, ramps = 0, scoops = 0, bump = 0, launched = 0, held = 0;
  const counts = {};
  w.addBall(T.plunger.x, T.plunger.y + 1.4);
  let tPress = 0;
  const OPEN = process.argv.includes('--meca');
  if (OPEN) console.log('mécanismes ouverts : gouffres + kickbacks');
  for (let t = 0; t < 1200; t += dt) {
    for (const f of w.flippers) {
      // IA simple : lâche le berceau, frappe quand la bille passe sur la moitié du flipper
      let want = false;
      for (const b of w.balls) {
        if (b.state !== 'play') continue;
        const dx = b.x - f.x, along = dx * f.side;
        if (b.y < 22 && along > 2.5 + rnd() * 4 && along < 9 && Math.abs(b.y - f.y) < 6 && b.speed > 3) want = true;
      }
      f.pressed = want || (f.pressed && rnd() < 0.985);
    }
    if (w.ballsInShooter().length && t > tPress) { w.plunge(0.6 + rnd() * 0.4); tPress = t + 1; launched++; }
    if (OPEN) { for (const p of w.portals) p.open = true; for (const k of w.kickbacks) k.lit = true; }
    w.step(dt);
    for (const e of w.takeEvents()) {
      counts[e.type === 'sensor' ? e.id : e.type] = (counts[e.type === 'sensor' ? e.id : e.type] || 0) + 1;
      if (e.type === 'drain') { drains++; w.addBall(T.plunger.x, T.plunger.y + 1.4); }
      if (e.type === 'scoop') { scoops++; const b = e.ball; setTimeout0(() => w.eject(b, -150, -140)); }
      if (e.type === 'drop') { const id = e.id; setTimeout0(() => w.setDrop(id, true), 2); }
    }
    runPending(t);
    for (const b of w.balls) {
      if (!Number.isFinite(b.x) || !Number.isFinite(b.y)) nan++;
      if (b.state === 'play' && (b.x < 0.5 || b.x > W - 0.5 || b.y > L + 0.5 || (b.y > 80 && (b.x - 26) ** 2 + (b.y - 80) ** 2 > 26.3 ** 2))) { escapes++; console.log('fuite', b.x.toFixed(2), b.y.toFixed(2)); b.state = 'gone'; }
    }
  }
  const lost = w.balls.filter((b) => b.state === 'play' && b.speed < 0.5 && b.x < 47);
  console.log({ drains, escapes, nan, launched, coincées: lost.map((b) => `${b.x.toFixed(1)},${b.y.toFixed(1)}`) });
  console.log(counts);

  function setTimeout0(fn, d = 1) { pending.push({ at: w.time + d, fn }); }
  function runPending() { for (const p of pending.splice(0)) { if (w.time >= p.at) p.fn(); else pending.push(p); } }
}

