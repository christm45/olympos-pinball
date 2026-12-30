// Tous les films d'une table en écran vertical de téléphone (384x666), une planche par table : rien ne doit boucher la vue.
// usage : node tests/films_vertical.mjs <table> <dossier>     (rendu logiciel ; signale les images presque unies)
import { spawnSync } from 'node:child_process';
const [table, dossier] = process.argv.slice(2);
async function planche() {
  const o = window.__olympos, g = o.game, v = o.view; window.requestAnimationFrame = () => 0; await new Promise((r) => setTimeout(r, 1200)); g.start(); document.body.querySelectorAll('.screen').forEach((e) => e.classList.add('hidden'));
  const noms = Object.keys(v.projo.films), c = document.createElement('canvas'), N = 7, W = 154, H = 266, x = c.getContext('2d', { willReadFrequently: true }), R = []; c.width = W * N; c.height = (H + 14) * noms.length; x.fillStyle = '#fff'; x.font = '11px sans-serif';
  noms.forEach((nom, l) => { v.projo.lancer(nom); const f = v.projo.f, dur = f ? (f.dur || f.f?.dur || 6) : 0; let t = 0; const plat = [];
    for (let i = 0; i < N; i++) { const but = 0.7 + ((dur - 1.4) * i) / (N - 1); while (t < but && v.projo.f) { v.update(1 / 30, true, 1 / 30); t += 1 / 30; } v.composer.render(1 / 30); x.drawImage(v.renderer.domElement, i * W, l * (H + 14) + 14, W, H);
      const d = x.getImageData(i * W, l * (H + 14) + 14, W, H).data; let s = 0, q = 0, n = 0; for (let k = 0; k < d.length; k += 16) { const u = d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11; s += u; q += u * u; n++; } const e = Math.sqrt(q / n - (s / n) ** 2); if (v.projo.f && e < 11) plat.push(t.toFixed(1) + 's'); x.fillText(t.toFixed(1) + ' s · ' + e.toFixed(0), i * W + 3, l * (H + 14) + 11); }
    x.fillText(nom, W - 50, l * (H + 14) + 11); R.push(nom + (plat.length ? ' PRESQUE UNI à ' + plat.join(' ') : ' ok')); if (v.projo.f) v.projo.finir(); v.cine = null; for (let i = 0; i < 20; i++) v.update(1 / 30, true, 1 / 30); });
  window.__planche = c.toDataURL('image/jpeg', 0.85).split(',')[1]; return R.join(' | ');
}
const r = spawnSync(process.execPath, ['tests/shot.mjs', dossier, JSON.stringify([{ js: `(${planche})()` }, { js: 'window.__planche', save: `vertical_${table}.jpg` }])], { encoding: 'utf8', env: { ...process.env, GPU: '', MOBILE: '384x666', TAILLE: '400,700', Q: '?mobile&table=' + table }, maxBuffer: 1e8 });
console.log(table, '·', r.stdout.split('\n').filter((l) => /→|exception|error/i.test(l)).map((l) => l.slice(l.indexOf('→') + 1, 600)).join('\n') || r.stderr.slice(-400) || r.stdout.slice(-400));
