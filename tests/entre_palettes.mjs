// La bille file-t-elle droit entre les palettes ? Chaque accessoire de chaque table est essayé des centaines de fois,
// flippers au repos : on compte les billes perdues par le centre sans avoir touché un flipper.
//  « rendu »  = la table choisit la trajectoire (sortie de rampe, trou, manège, sauveteur, déblocage) : 2 % au plus
//  « rebond » = la bille ricoche (cible, bumper, élastique, rampe ratée, couloir du haut) : 14 % au plus par accessoire
// usage : node tests/entre_palettes.mjs [table] [--detail] [--part=k/n] (une part des accessoires, sur un seul fil)
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { World } from '../src/physics.js';
import { hasard } from './hasard.mjs';
import { R, buildTable } from '../src/table.js';
import { THEMES } from '../src/tables/themes.js';
import { retourManege, retourDeblocage, ejection } from '../src/tables/jeu.js';

const arg = process.argv.slice(2).filter((a) => !a.startsWith('--')), detail = process.argv.includes('--detail'), dt = 1 / 200;
const plans = { olympe: buildTable, ...Object.fromEntries(Object.values(THEMES).map((t) => [t.id, t.plan])) };
let tirage = hasard(1); const rnd = () => tirage(), entre = (a, b) => a + (b - a) * rnd();
const surFlipper = (w, b) => w.flippers.some((f) => { if (f.y > 20) return false; const a = f.angle, dx = Math.cos(a) * f.len, dy = Math.sin(a) * f.len; let t = ((b.x - f.x) * dx + (b.y - f.y) * dy) / (f.len * f.len); t = Math.max(0, Math.min(1, t)); return Math.hypot(b.x - f.x - dx * t, b.y - f.y - dy * t) < R + f.r0 + (f.r1 - f.r0) * t + 0.12; });
// sort de la bille jusqu'au premier contact avec un flipper : 'flipper', 'centre', 'cote' ou 'autre' (trou, rampe, trop long)
function sort(w, b, des = null) {
  let vu = !des; w.takeEvents();
  for (let t = 0; t < 14; t += dt) {
    w.step(dt);
    for (const e of w.takeEvents()) { if (!vu && des(e)) vu = true; if (vu && ['scoop', 'rampEnter', 'manege'].includes(e.type)) return 'autre'; }
    if (surFlipper(w, b)) return vu ? 'flipper' : 'rate';
    if (b.y < 4) return !vu ? 'rate' : b.x > 10 && b.x < 37 ? 'centre' : 'cote';
    if (!vu && t > 2.5) return 'rate';
  }
  return 'autre';
}
// une part du travail : un accessoire sur `parts`
function mesurer(nom, part, parts) {
  let num = 0;
  const T = plans[nom](), L = [];
  const w = new World(T), neuf = () => { w.balls.length = 0; w.events.length = 0; w.time = 0; w.slingCooldown = {}; for (const q of w.kickbacks) q.lit = false; for (const d of T.drops) w.setDrop(d.id, true); for (const m of w.mobiles) { m.t = entre(0, 60); m.actif = true; } for (const a of w.helices) a.angle = entre(0, 6); };
  const essai = (genre, id, n, fn) => {
    if (num++ % parts !== part) return;
    tirage = hasard([...(nom + id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1e6, 7));      // même tirage quel que soit l'ordre des essais
    const c = { flipper: 0, centre: 0, cote: 0, autre: 0 }; let k = 0;
    for (let i = 0; i < n || (k > 0 && k < 60 && i < n * 3); i++) { neuf();      // accessoire rarement atteint : essais prolongés
      const r = fn(w); if (r !== 'rate') { c[r]++; k++; } }
    if (k) L.push({ genre, id, k, p: (100 * c.centre) / k, c });
  };
  const poser = (w, x, y, vx, vy) => w.addBall(x, y, vx, vy);
  // ── rendus ──
  for (const r of T.ramps) essai('rendu', 'sortie ' + r.id, 200, (w) => { const b = poser(w, 10, 50, 0, 0), def = w.rampDefs.find((q) => q.id === r.id); b.state = 'ramp'; b.ramp = { def, s: def.len - 6, v: entre(40, 175), dir: 1, top: true }; return sort(w, b); });
  let ne = 0; if (T.scoop.kick) essai('rendu', 'trou ' + T.scoop.id, 400, (w) => { const b = poser(w, T.scoop.x, T.scoop.y, 0, 0); w.eject(b, ...ejection(T, ne++, rnd)); return sort(w, b); });
  for (const k of T.kickbacks) if (k.hop) essai('rendu', 'sauveteur ' + k.id, 200, (w) => { const b = poser(w, k.x, k.y, 0, 0); w.hop(b, k.hop[0], k.hop[1], 8, 0.65); return sort(w, b); }); else essai('rendu', 'sauveteur ' + k.id, 200, (w) => { const b = poser(w, k.x + 0.35 * k.dir, k.y, 38 * k.dir * entre(0.9, 1.1), 390); return sort(w, b); });
  if (T.disc && nom !== 'olympe') for (const c of [0, 1]) essai('rendu', 'manège ' + (c ? 'gauche' : 'droite'), 100, (w) => { const b = poser(w, T.disc.x, T.disc.y, 0, 0); w.disc.angle = entre(0, 6); w.hop(b, ...retourManege(T, c)); return sort(w, b); });
  if (nom !== 'olympe') for (const p of T.portals || []) essai('rebond', 'galerie ' + p.id, 300, (w) => { const e = p.exit; return sort(w, poser(w, e.x, e.y, e.vx * entre(0.95, 1.05), e.vy * entre(0.95, 1.05))); });
  if (nom !== 'olympe') essai('rendu', 'déblocage', 200, (w) => { const b = poser(w, entre(8, 39), entre(25, 60), 0, 0); w.hop(b, ...retourDeblocage(rnd)); return sort(w, b); });
  // ── rebonds ── la bille part d'un flipper vers l'accessoire, comme en jeu
  const tir = (w, x, y) => { const cg = rnd() < 0.5, x0 = cg ? entre(15, 21) : entre(26, 32), y0 = 16.5, a = Math.atan2(y - y0, x - x0) + entre(-0.05, 0.05), v = entre(220, 520); return poser(w, x0, y0, Math.cos(a) * v, Math.sin(a) * v); };
  const mil = (s) => [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2];
  for (const s of [...T.standups.map((q) => ['standup', q]), ...T.drops.map((q) => ['drop', q])]) essai('rebond', s[0] + ' ' + s[1].id, 500, (w) => { const m = mil(s[1]); return sort(w, tir(w, m[0] + entre(-1, 1), m[1] + entre(-1, 1)), (e) => e.type === s[0] && e.id === s[1].id); });
  for (const b of T.bumpers) essai('rebond', 'bumper ' + b.id, 500, (w) => { const a = entre(0, Math.PI * 2), q = b.r + R + 0.05; return sort(w, poser(w, b.x + Math.cos(a) * q, b.y + Math.sin(a) * q, Math.cos(a) * 185, Math.sin(a) * 185)); });
  // mécanismes des mondes : moulin, cibles qui se promènent, canon, trompe, crocodile
  for (const h of T.helices || []) essai('rebond', 'hélice ' + h.id, 600, (w) => sort(w, tir(w, h.x + entre(-h.r, h.r), h.y), (e) => e.type === 'helice'));
  for (const m of T.mobiles || []) if (m.y === undefined && !m.id.startsWith('cratere')) essai('rebond', 'mobile ' + m.id, 600, (w) => { const q = w.mobiles.find((o) => o.id === m.id), [x, y] = q.traj(q.t + 0.17); return sort(w, tir(w, x, y), (e) => e.type === 'mobile' && e.id === m.id); });
  const pr = (id) => (T.prises || []).find((p) => p.id === id);
  if (pr('trompe')) essai('rendu', 'lancer de trompe', 300, (w) => { const b = poser(w, 23.4, 48, 0, 0); w.hop(b, 36.6, 67, 15, 1.05, [10, -25]); return sort(w, b); });
  if (pr('marteau')) essai('rendu', 'stand du marteau', 300, (w) => { const b = poser(w, 23, 59.6, 0, 0); w.eject(b, (rnd() < 0.5 ? 1 : -1) * 95, -80); return sort(w, b); });
  if (pr('canon')) essai('rebond', 'tir de canon', 600, (w) => { const a = (entre(59, 89) * Math.PI) / 180; w.zones[0].ax = entre(-125, 125); return sort(w, poser(w, 8.6 + Math.cos(a) * 2.6, 46.5 + Math.sin(a) * 2.6, Math.cos(a) * 430, Math.sin(a) * 430)); });
  if ((T.zones || []).some((z) => z.id === 'maree')) for (const s of [-1, 1]) essai('rebond', 'marée ' + (s < 0 ? 'gauche' : 'droite'), 300, (w) => { w.zones[0].ax = s * 125; return sort(w, poser(w, entre(9, 38), entre(66, 86), entre(-60, 60), entre(-40, 40))); });
  if (T.rails) for (const [ir, r] of T.rails.entries()) if (!T.mini) essai('rendu', 'grand rail ' + r.id, 200, (w) => { const def = w.rails[ir], b = poser(w, 10, 50, 0, 0); b.state = 'sky'; b.sky = { s: def.len - 4, v: entre(...def.v), sun: true, def }; return sort(w, b); });
  for (const s of T.slings) essai('rebond', s.id, 400, (w) => { const k = entre(0.1, 0.9), nx = s.side * (s.a[1] - s.c[1]), ny = s.c[0] - s.a[0] > 0 ? s.c[0] - s.a[0] : s.a[0] - s.c[0], n = Math.hypot(nx, ny), q = R + 0.3; return sort(w, poser(w, s.a[0] + (s.c[0] - s.a[0]) * k + (nx / n) * q, s.a[1] + (s.c[1] - s.a[1]) * k + (ny / n) * q, (nx / n) * 160 + entre(-40, 40), (ny / n) * 160 + entre(-60, 20))); });
  for (const r of T.ramps) essai('rebond', 'ratée ' + r.id, 400, (w) => { const b = poser(w, 10, 50, 0, 0), def = w.rampDefs.find((q) => q.id === r.id); b.state = 'ramp'; b.ramp = { def, s: 0.5, v: entre(20, 170), dir: -1, top: false }; return sort(w, b); });
  T.lanes.forEach((x, i) => essai('rebond', 'couloir ' + (i + 1), 400, (w) => sort(w, poser(w, x + entre(-0.6, 0.6), T.laneY ?? 91, entre(-10, 10), entre(-60, -10)))));
  // obstacles propres à la table (poteaux, murs, îlots)
  for (const p of T.posts) if (!/^post[LR]$/.test(p.id)) essai('rebond', 'poteau ' + p.id, 400, (w) => sort(w, tir(w, p.x + entre(-1.5, 1.5), p.y), (e) => e.type === 'wall' && e.id === p.id));
  for (const m of T.walls) if (!/^(lune|outer|shooterWall|plungerFloor|gate|div|sling|orbitGuide|laneGuide)/.test(m.id)) essai('rebond', 'mur ' + m.id, 500, (w) => { const i = Math.floor(rnd() * (m.pts.length - 1)), k = rnd(), a = m.pts[i], b = m.pts[i + 1]; return sort(w, tir(w, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k), (e) => e.type === 'wall' && e.id === m.id); });
  for (const o of ['L', 'R']) essai('rebond', 'orbite ' + o, 300, (w) => sort(w, poser(w, o === 'L' ? entre(1.6, 3.9) : entre(43, 45.5), 66, 0, entre(-300, -60))));
  return L;
}
const part = (process.argv.find((a) => a.startsWith('--part=')) || '').slice(7).split('/').map(Number);
if (!isMainThread) { parentPort.on('message', (m) => parentPort.postMessage({ nom: m[0], L: mesurer(...m) })); } else {
  const noms = arg.length ? arg : Object.keys(plans), PARTS = part[1] || 6, file = part[1] ? noms.map((n) => [n, part[0], PARTS]) : noms.flatMap((n) => Array.from({ length: PARTS }, (_, i) => [n, i, PARTS])), R = Object.fromEntries(noms.map((n) => [n, []]));
  await Promise.all(Array.from({ length: Math.min(file.length, Math.max(1, availableParallelism() - 1)) }, () => new Promise((ok, non) => { const t = new Worker(new URL(import.meta.url)), suite = () => { const m = file.shift(); if (m) t.postMessage(m); else { t.terminate(); ok(); } }; t.on('message', (m) => { R[m.nom].push(...m.L); suite(); }); t.on('error', non); suite(); })));
  let ko = 0; const lim = { rendu: 2, rebond: 14 };
  for (const nom of noms) {
    const L = R[nom].sort((a, b) => b.p - a.p), mauvais = L.filter((e) => e.k >= 20 && e.p > lim[e.genre]), moy = (q) => { const l = L.filter((e) => e.genre === q); return (l.reduce((a, e) => a + e.p, 0) / l.length).toFixed(1); }; ko += mauvais.length;
    console.log(`${mauvais.length ? 'ÉCHEC ' : 'OK    '} ${nom} : ${L.length} accessoires, droit entre les palettes : rendus ${moy('rendu')} %, rebonds ${moy('rebond')} % en moyenne`);
    for (const e of detail ? L : mauvais.length ? mauvais : L.slice(0, 2)) console.log(`   ${mauvais.includes(e) ? '✗' : ' '} ${e.genre} ${e.id} : ${e.p.toFixed(1)} % (${e.c.centre}/${e.k}) · flipper ${e.c.flipper}, côté ${e.c.cote}, repris ${e.c.autre}`);
  }
  process.exit(ko ? 1 : 0);
}
