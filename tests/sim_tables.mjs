// Banc physique des tables à thème : 20 min de jeu simulé, fuites, billes coincées, tirs réussis.
// usage : node tests/sim_tables.mjs [table] [graine] [minutes simulées]
import { hasard } from './hasard.mjs';
import { World } from '../src/physics.js';
import { W, L } from '../src/table.js';
import { THEMES } from '../src/tables/themes.js';
import { ejection, retourDeblocage } from '../src/tables/jeu.js';
const PLANS = Object.fromEntries(Object.values(THEMES).map((t) => [t.id, t.plan]));
const P = PLANS, MIN = Number(process.argv[4] || 20); let nEj = 0;
let bad = 0;
for (const nom of process.argv[2] ? [process.argv[2]] : Object.keys(P)) {
  const T = P[nom](), dt = 1 / 120;
  const w = new World(T), counts = {}, still = {}; const rnd = hasard(12345 + Number(process.argv[3] || 0));
  let drains = 0, fuites = 0, tP = 0, pend = [], vie = 0, zones = {};
  w.addBall(T.plunger.x, T.plunger.y + 1.4);
  for (let t = 0; t < MIN * 60; t += dt) {
    for (const f of w.flippers) {
      let want = false;
      for (const b of w.balls) { if (b.state !== 'play') continue; const al = (b.x - f.x) * f.side; if (b.y < 22 && al > 2.5 + rnd() * 5 && al < 9 && Math.abs(b.y - f.y) < 6 && b.speed > 3) want = true; }
      f.pressed = want || (f.pressed && rnd() < 0.985);
    }
    if (w.ballsInShooter().length && t > tP) { w.plunge(0.6 + rnd() * 0.4); tP = t + 1; }
    w.step(dt);
    for (const e of w.takeEvents()) {
      const k = e.type === 'sensor' || e.type.startsWith('ramp') ? e.type.replace('sensor', '') + e.id : e.type; counts[k] = (counts[k] || 0) + 1;
      if (e.type === 'drain') { drains++; w.addBall(T.plunger.x, T.plunger.y + 1.4); }
      if (e.type === 'scoop') pend.push([t + 1, () => (T.scoop.saut ? w.hop(e.ball, ...retourDeblocage()) : w.eject(e.ball, ...ejection(T, nEj++, rnd)))]);
      if (e.type === 'drop' && Object.values(w.dropSegs).every((s) => !s.enabled)) pend.push([t + 1.5, function re() { if (T.drops.some((d) => w.dropBlocked(d.id))) pend.push([t + 2, re]); else for (const d of T.drops) w.setDrop(d.id, true); }]);
    }
    const due = pend.filter((p) => p[0] <= t); pend = pend.filter((p) => p[0] > t); for (const p of due) p[1]();
    for (const b of w.balls) {
      if (b.state === 'play' && (!Number.isFinite(b.x) || b.x < 0.5 || b.x > W - 0.5 || b.y > L + 0.5 || (b.y > 80 && (b.x - 26) ** 2 + (b.y - 80) ** 2 > 26.3 ** 2))) { fuites++; console.log('fuite', b.x, b.y); b.state = 'gone'; w.addBall(T.plunger.x, 3); }
      // coincée : reste plus de 6 s dans un rayon de 1,5 (hors lanceur et flippers)
      const s = still[b.id] || (still[b.id] = { x: b.x, y: b.y, t }); if (Math.hypot(b.x - s.x, b.y - s.y) > 1.5 || b.x > 47 || b.y < 18 || b.state !== 'play') { s.x = b.x; s.y = b.y; s.t = t; }
      else if (t - s.t > 6) { const z = `${b.x.toFixed(0)},${b.y.toFixed(0)}`; zones[z] = (zones[z] || 0) + 1; s.t = t; b.vx += 60; b.vy += 60; }
    }
  }
  const ko = fuites + Object.keys(zones).length; bad += ko;
  console.log(`${ko ? 'ÉCHEC' : 'OK   '} ${nom} : ${drains} billes perdues en ${MIN} min, ${fuites} fuite(s), coincées`, zones);
  console.log('      ', Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ':' + v).join(' '));
}
process.exit(bad ? 1 : 0);
