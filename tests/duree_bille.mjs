// Durée de vie d'une bille et chemin de sa perte, sans protection ni kickback : dit ce qui « tue » trop vite.
// usage : node tests/duree_bille.mjs [table] [graine] [minutes simulées]
import { World } from '../src/physics.js';
import { THEMES } from '../src/tables/themes.js';
import { ejection, retourDeblocage } from '../src/tables/jeu.js';
const PLANS = Object.fromEntries(Object.values(THEMES).map((t) => [t.id, t.plan]));
const nom = process.argv[2] || 'mesa', T = PLANS[nom](), dt = 1 / 120, w = new World(T);
const { hasard } = await import('./hasard.mjs'), rnd = hasard(Number(process.argv[3] || 1));
let nEj = 0; const vies = [], sortie = { centre: 0, gauche: 0, droite: 0 }, touche = {}, direct = {}; let pend = [], tP = 0, t0 = 0, dern = null, cote = 'centre', flip = 0;
w.addBall(T.plunger.x, T.plunger.y + 1.4);
for (let t = 0; t < Number(process.argv[4] || 30) * 60; t += dt) {
  for (const f of w.flippers) { let want = false; for (const b of w.balls) { if (b.state !== 'play') continue; const al = (b.x - f.x) * f.side; if (b.y < 22 && al > 2.5 + rnd() * 5 && al < 9 && Math.abs(b.y - f.y) < 6 && b.speed > 3) want = true; } f.pressed = want || (f.pressed && rnd() < 0.985); }
  if (w.ballsInShooter().length && t > tP) { w.plunge(0.6 + rnd() * 0.4); tP = t + 1; t0 = t; dern = 'lancement'; touche[dern] = (touche[dern] || 0) + 1; cote = 'centre'; }
  w.step(dt);
  for (const e of w.takeEvents()) {
    if (e.type === 'flipperHit') { dern = null; flip++; }
    else if (['drop', 'standup', 'bumper', 'sling', 'disc', 'rampFail', 'rampDone', 'eject'].includes(e.type)) { const k = e.type.startsWith('ramp') ? e.type + e.id : e.type; if (dern !== k) touche[k] = (touche[k] || 0) + 1; dern = k; }
    else if (e.type === 'sensor' && (e.id === 'outL' || e.id === 'outR')) cote = e.id === 'outL' ? 'gauche' : 'droite';
    if (e.type === 'drain') { vies.push(t - t0); sortie[cote]++; if (dern) direct[dern] = (direct[dern] || 0) + 1; w.addBall(T.plunger.x, T.plunger.y + 1.4); }
    if (e.type === 'scoop') pend.push([t + 1, () => { (T.scoop.saut ? w.hop(e.ball, ...retourDeblocage()) : w.eject(e.ball, ...ejection(T, nEj++, rnd))); dern = 'eject'; touche.eject = (touche.eject || 0) + 1; }]);
    if (e.type === 'drop' && Object.values(w.dropSegs).every((s) => !s.enabled)) pend.push([t + 1.5, function re() { if (T.drops.some((d) => w.dropBlocked(d.id))) pend.push([t + 1, re]); else for (const d of T.drops) w.setDrop(d.id, true); }]);
  }
  const due = pend.filter((p) => p[0] <= t); pend = pend.filter((p) => p[0] > t); for (const p of due) p[1]();
}
vies.sort((a, b) => a - b); const q = (p) => vies[Math.floor(vies.length * p)].toFixed(1), n = vies.length;
console.log(`${nom} : ${n} billes · durée moyenne ${(vies.reduce((a, b) => a + b, 0) / n).toFixed(1)} s, médiane ${q(0.5)}, 1er quart ${q(0.25)} · moins de 8 s : ${Math.round((100 * vies.filter((v) => v < 8).length) / n)} % · renvois de flipper par bille ${(flip / n).toFixed(1)}`);
console.log('  sorties', Object.entries(sortie).map(([k, v]) => `${k} ${Math.round((100 * v) / n)} %`).join(', '), '· perdue sans toucher un flipper après :', Object.entries(touche).map(([k, v]) => `${k} ${direct[k] || 0}/${v} (${Math.round((100 * (direct[k] || 0)) / v)} %)`).join(', '));
