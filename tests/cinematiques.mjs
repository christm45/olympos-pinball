// Toutes les cinématiques d'une table, déclenchées par le vrai chemin dans Chrome : démarrage, fin, retour de la bille,
// bille visible à l'image, éblouissement. Une planche d'images par partie.
// usage : node tests/cinematiques.mjs <table|olympe> <dossier> [part/parts]
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const [table, dossier, part = '0/1'] = process.argv.slice(2);

async function audit(table, part, parts) {
  const o = window.__olympos, g = o.game, w = o.world, v = o.view, V3 = v.camera.position.constructor, T = g.t || g.T || v.T;
  document.getElementById('title').classList.add('hidden');
  // horloge virtuelle : 60 pas par seconde simulée quelle que soit la machine, et seules les images contrôlées sont
  // dessinées. En temps réel, une puce lente ne montrait que 2 images par seconde et tout paraissait en défaut.
  { const vrai = window.setTimeout.bind(window), setImage = (f) => vrai(f, 4);      // l'horloge attend que la boucle du jeu soit raccrochée (long en rendu logiciel)
    let T = performance.now(), n = 0; const file = [], minut = new Map(), canal = new MessageChannel(); performance.now = () => T;
    window.requestAnimationFrame = (f) => { file.push(f); return ++n; }; window.setTimeout = (f, d = 0, ...a) => { minut.set(++n, { t: T + (+d || 0), f, a }); return n; }; window.clearTimeout = (i) => minut.delete(i);
    canal.port1.onmessage = () => { if (!file.length) return void setImage(() => canal.port2.postMessage(0)); T += 1000 / 60; for (const [i, m] of [...minut].sort((a, b) => a[1].t - b[1].t)) if (m.t <= T) { minut.delete(i); m.f(...m.a); } for (const f of file.splice(0)) f(T); canal.port2.postMessage(0); }; canal.port2.postMessage(0); }
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms)), P = (x, y) => { const b = w.balls[0]; b.noPriseUntil = 0; b.noMagUntil = 0; b.vue = null; w.place(b, x, y, 0, 0); return b; };
  const tir = (id) => { const r = T.ramps.find((q) => q.id === id), [a, c] = r.pts, n = Math.hypot(c[0] - a[0], c[1] - a[1]), dx = (c[0] - a[0]) / n, dy = (c[1] - a[1]) / n; w.place(P(23, 50), a[0] - dx * 4, a[1] - dy * 4, dx * 270, dy * 270); };
  const trou = () => { const s = T.scoop; w.place(P(23, 50), s.x, s.y, 0, 0); w.balls[0].noScoopUntil = 0; };
  const S = [], ol = table === 'olympe';
  if (ol) {
    S.push(['rampe A', () => tir(T.ramps[0].id)], ['rampe B', () => tir(T.ramps[1].id)], ['trou', trou], ['tunnel', () => w.sendTunnel(P(23, 50))], ['helios', () => w.sendSky(P(23, 50))]);
    for (const d of w.skyDefs || []) S.push(['ciel ' + d.id, () => w.sendSky(P(23, 50), d)]);
    for (const d of ['zeus', 'poseidon', 'athena', 'ares', 'apollon', 'hermes', 'hades']) S.push(['sauvetage ' + d, () => { for (const k of Object.keys(g.godDone)) g.godDone[k] = k === d; g.rescues = 1; g.saveUntil = 0; g.saveArmed = false; w.place(P(23, 50), 23.5, 4, 0, -60); }]);
    S.push(['multibille', () => { P(23, 50).state = 'held'; g.startMultiball(); }]);
  } else {
    S.push(['trajet et mode', () => { g.moment = null; trou(); }]);
    for (const r of T.ramps) S.push(['film ' + r.id, () => { g.moment = null; g.dernierFilm = -99; tir(r.id); }]);
    for (const r of w.rails || []) S.push(['rail ' + r.id, () => { g.dernierFilm = g.time; w.divert[r.from] = r; tir(r.from); }]);
    if (T.disc || (T.portals || []).length) S.push(['secret', () => { g.moment = null; const D = w.disc; if (D) { D.ouvert = true; w.place(P(23, 50), D.x, D.y, 0, 0); w.balls[0].noMagUntil = 0; } else { const p = w.portals[0]; p.open = true; w.place(P(23, 50), p.x, p.y, 0, 0); w.balls[0].noMagUntil = 0; } }]);
    for (const p of T.prises || []) S.push(['prise ' + p.id, () => { w.place(P(23, 50), p.x, p.y, 0, 0); w.balls[0].noMagUntil = 0; if (p.id === 'canon') setTimeout(() => g.canon && g.feu(), 900); if (p.id === 'marteau') setTimeout(() => g.flipper('L', true), 900); }]);
    if (table === 'espace') S.push(['fusée', () => { g.moment = null; g.plein = 6; g.fusee = true; trou(); }, 22], ['navette', () => { const b = P(23, 50); w.place(b, 80, 37, 0, -40); }]);
    S.push(['sauvetage', () => { g.sauvetages = 1; g.saveUntil = 0; g.saveArmed = false; g.sauveeCetteBalle = false; w.place(P(23, 50), 23, 6, 0, -20); }], ['victoire', () => { P(23, 50).state = 'held'; const b = w.balls[0]; g.fx('momentWin', { film: true }); setTimeout(() => w.place(b, 23, 60, 0, 0), 300); }], ['multibille', () => { g.moment = null; g.mbReady = true; trou(); }]);
  }
  const mien = S.filter((_, i) => i % parts === part), L = [], vig = [], R = 320, H = 180, cv = document.createElement('canvas'); cv.width = R; cv.height = H; const c2 = cv.getContext('2d', { willReadFrequently: true });
  const gl = v.renderer.domElement; let voir = null; { const r0 = v.composer.render.bind(v.composer); v.composer.render = (d) => { if (voir) { r0(d); const f = voir; voir = null; f(); } }; }
  for (const [nom, lancer, max = 26] of mien) {
    if (g.state !== 'play') { g.start(); await attendre(400); }
    g.saveUntil = 0; g.tilted = false; g.endingBall = false; g.rescueBusy = false; if (v.projo && v.projo.f) v.projo.finir(); v.cine = null; if (!ol) { g.mbActive = false; g.mbReady = false; g.canon = null; g.marteau = null; }
    while (w.balls.length > 1) w.balls.pop(); if (!w.balls.length) w.addBall(23, 60, 0, 0); g.pendingLaunches = 0;
    const balle = g.ball, e = { nom, genres: [], duree: 0, vis: 0, hors: 0, n: 0, clair: 0, nan: false, im: [] }; try { lancer(); } catch (x) { e.err = String(x); }
    const t0 = performance.now(); let deb = null, fin = null, retour = null, der = 0; const q = new V3();
    await new Promise((ok) => { const pas = () => {
      const t = (performance.now() - t0) / 1000, k = v.projo && v.projo.f ? 'film:' + v.projo.f.nom : v.cine && v.cine.w > 0.25 ? v.cine.kind : null;
      if (k) { if (deb === null) deb = t; fin = null; if (!e.genres.includes(k)) e.genres.push(k); e.duree = t - deb; } else if (deb !== null && fin === null) fin = t;
      for (const b of w.balls) if (!Number.isFinite(b.x + b.y)) e.nan = true; if (!Number.isFinite(v.camera.position.x + v.camera.position.y)) e.nan = true;
      if (t > 0.5 && retour === null && w.balls.some((b) => b.state === 'play') && (deb === null || t > deb + 0.6)) retour = t;
      if (k && !k.startsWith('film') && w.balls.length === 1) { const m = v.balls.get(w.balls[0].id); if (m) { m.getWorldPosition(q); q.project(v.camera); e.n++; if (!(k === 'gros' && w.balls[0].state === 'hop') && (Math.abs(q.x) > 1 || Math.abs(q.y) > 1 || q.z > 1)) { e.hors++; const s = `${w.balls[0].state}@${Math.round(w.balls[0].x)},${Math.round(w.balls[0].y)}`; (e.ou ||= []).at(-1) === s || e.ou.push(s); } } }
      if (t - der > 0.45 && (k || deb === null)) { der = t; const im = e.im; voir = () => { c2.drawImage(gl, 0, 0, R, H); const d = c2.getImageData(0, 0, R, H).data; let s = 0, h = 0; for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; s += l; if (l > 235) h++; } const n = d.length / 4, z = document.createElement('canvas'); z.width = R; z.height = H; z.getContext('2d').drawImage(cv, 0, 0); e.clair = Math.max(e.clair, (100 * h) / n); im.push([t, k || '-', s / n, (100 * h) / n, z]); }; }
      if (g.ball !== balle && retour === null) e.perdue = true; if (t > max || (t > 2.5 && fin !== null && t > fin + 0.4 && retour !== null && !v.cine) || (t > 5 && deb === null && retour !== null)) return ok(); requestAnimationFrame(pas);
    }; requestAnimationFrame(pas); });
    e.fin = fin; e.deb = deb; e.retour = retour; e.reste = !!(v.cine && v.cine.kind) || !!(v.projo && v.projo.f); L.push(e);
  }
  const N = 8, f = document.createElement('canvas'); f.width = N * R; f.height = L.length * (H + 18); const x = f.getContext('2d'); x.font = '13px sans-serif';
  L.forEach((e, j) => { const im = e.im, y = j * (H + 18); x.fillStyle = '#fff'; x.fillText(`${e.nom} [${e.genres.join(' ')}] ${e.duree.toFixed(1)} s`, 4, y + 13); for (let i = 0; i < N; i++) { const a = im[Math.round((i * (im.length - 1)) / (N - 1))]; if (a) { x.drawImage(a[4], i * R, y + 18); x.fillText(`${a[0].toFixed(1)} s · ${a[1]} · ${a[2].toFixed(0)} · ${a[3].toFixed(1)}%`, i * R + 4, y + 34); } } delete e.im; });
  window.__planche = f.toDataURL('image/jpeg', 0.85).split(',')[1]; return JSON.stringify(L);
}

const [p, n] = part.split('/').map(Number), etapes = [{ js: `(${audit})(${JSON.stringify(table)}, ${p}, ${n})` }, { js: 'window.__planche', save: `cine_${table}_${p}.jpg` }];
const r = spawnSync(process.execPath, ['tests/shot.mjs', dossier, JSON.stringify(etapes)], { encoding: 'utf8', env: { TAILLE: '800,450', ...process.env, Q: table === 'olympe' ? '' : '?table=' + table }, maxBuffer: 1e8 });
const li = r.stdout.split('\n').find((l) => l.includes(' → ')); if (!li) { console.log(table, part, 'PAS DE RÉSULTAT', r.stdout.slice(-900), r.stderr.slice(-400)); process.exit(1); }
const s = (x) => (x === null ? '—' : x.toFixed(1)); let ko = 0;
for (const e of JSON.parse(JSON.parse(li.slice(li.indexOf(' → ') + 3)))) {
  const d = []; if (e.err) d.push(e.err); if (e.deb === null) d.push('ne démarre pas'); if (e.reste) d.push('ne finit pas'); if (e.retour === null) d.push('la bille ne revient pas'); if (e.nan) d.push('NaN'); if (e.perdue) d.push('bille perdue'); if (e.n > 20 && e.hors / e.n > 0.25) d.push(`bille hors champ ${Math.round((100 * e.hors) / e.n)} % (${e.ou.slice(0, 6).join(' ')})`); if (e.clair > 4) d.push(`éblouissant ${e.clair.toFixed(1)} %`);
  if (d.length) ko++; console.log(`${d.length ? '✗' : ' '} ${table} · ${e.nom} [${e.genres.join(' ')}] début ${s(e.deb)} durée ${s(e.duree)} retour ${s(e.retour)} ${d.join(', ')}`);
}
const err = r.stdout.split('\n').slice(r.stdout.split('\n').indexOf(li) + 1).join('\n').trim(); if (!err.startsWith('aucune erreur')) console.log(table, 'CONSOLE', err.slice(0, 500)); process.exit(ko ? 1 : 0);
