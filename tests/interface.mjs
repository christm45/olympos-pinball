// Parcours d'interface dans Chrome : quitter, relancer pendant la fin de partie, clavier, perte de focus, reprise après
// une perte de la carte graphique. usage : node tests/interface.mjs [table…]
import { spawnSync } from 'node:child_process';
async function parcours() {
  const o = window.__olympos, g = o.game, w = o.world, v = o.view, R = [], dit = (ok, q) => R.push((ok ? 'OK   ' : 'KO   ') + q), $ = (s) => document.getElementById(s);
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms)), touche = (code, type = 'keydown', cible = document.body) => { const e = new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }); cible.dispatchEvent(e); return e; };
  const images = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); };
  const debut = async () => { touche('Enter'); await images(3); };
  await debut(); dit(g.state === 'play' && w.balls.length === 1, 'Entrée lance la partie');
  // bouton du coin puis Entrée : le bouton ne doit pas être actionné de nouveau
  const b = $('corner').querySelector('button'); b.focus(); b.click(); dit(document.activeElement !== b, 'le bouton cliqué rend le focus'); b.click();
  dit(touche('Enter').defaultPrevented, 'Entrée réservée au lanceur en jeu'); dit(g.plungerHeld, 'lanceur tiré'); window.dispatchEvent(new Event('blur')); dit(!g.plungerHeld && w.flippers.every((f) => !f.pressed), 'fenêtre quittée : lanceur et flippers relâchés'); touche('Enter', 'keyup');
  // sauvetage ou film en cours, minuteurs en attente, puis on quitte
  g.after(0.05, () => { window.__fantome = true; }); if (v.projo) v.projo.lancer(Object.keys(v.projo.films)[0]); v.slowmo(5, 0.2); touche('Escape'); await images(2); $('quitBtn').click(); await images(4); await attendre(300);
  dit(!window.__fantome && g.state === 'attract' && !w.balls.length, 'partie quittée : plus rien ne se déclenche'); dit(!(v.projo && v.projo.f) && !v.slow && !(v.cine && v.cine.ball), 'film et ralenti arrêtés');
  await debut(); dit(g.state === 'play' && v.timeScale() > 0.9, 'nouvelle partie à vitesse normale');
  // fin de partie, puis relance avant l'écran de fin
  w.balls.length = 0; g.score = 123456; g.gameOver(); await images(2); g.state === 'over' && touche('Enter'); await images(3); const relance = g.state === 'play'; if (!relance) { $('playBtn').click(); await images(3); }
  await attendre(3900); dit(g.state === 'play' && $('title').classList.contains('hidden'), "l'écran de fin ne recouvre pas la partie relancée");
  // titre : tous les plans, sans erreur
  touche('Escape'); await images(2); $('quitBtn').click(); await images(2); const t0 = v.t; for (let i = 0; i < 160; i++) v.update(0.45, true, 0.05); dit(v.t > t0 + 60 && Number.isFinite(v.camera.position.x), 'plans de l’écran titre');
  // carte graphique interrompue puis rétablie
  await debut(); const ext = v.renderer.getContext().getExtension('WEBGL_lose_context'); ext.loseContext(); await attendre(400); dit(!$('pause').classList.contains('hidden'), 'carte graphique perdue : partie en pause'); ext.restoreContext(); await attendre(2500); touche('Escape'); await images(6);
  const c = document.createElement('canvas'); c.width = 160; c.height = 90; const x = c.getContext('2d'); v.composer.render(0.016); x.drawImage(v.renderer.domElement, 0, 0, 160, 90); const d = x.getImageData(0, 0, 160, 90).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; s /= d.length * 0.75; dit(g.state === 'play' && s > 25, `image rétablie (luminosité ${s.toFixed(0)})`);
  dit(!window.__frameErrors.size, 'aucune erreur dans la boucle ' + [...window.__frameErrors.keys()].join(' | ')); return JSON.stringify(R);
}
let ko = 0; for (const t of process.argv.slice(2).length ? process.argv.slice(2) : ['olympe', 'fete']) {
  const r = spawnSync(process.execPath, ['tests/shot.mjs', process.env.TEMP + '/interface_' + t, JSON.stringify([{ js: `(${parcours})()` }])], { encoding: 'utf8', env: { TAILLE: '640,360', ...process.env, Q: t === 'olympe' ? '' : '?table=' + t }, maxBuffer: 1e8 }), li = r.stdout.split('\n').find((l) => l.includes('→ '));
  if (!li) { console.log(t, 'PAS DE RÉSULTAT', r.stdout.slice(-800), r.stderr.slice(-300)); ko++; continue; }
  for (const l of JSON.parse(JSON.parse(li.slice(li.indexOf('→ ') + 2)))) { if (l.startsWith('KO')) ko++; console.log(t, '·', l); } console.log(t, '· console :', r.stdout.slice(r.stdout.indexOf(li) + li.length).trim().slice(0, 400));
} process.exit(ko ? 1 : 0);
