// Travail du processeur par image SANS dessin (aucune carte graphique) : temps et mémoire jetée.
// usage : [PAGE=file:///…] node tests/cout_image.mjs [table…]
import { spawnSync } from 'node:child_process';
async function mesure() {
  const o = window.__olympos, g = o.game, w = o.world, v = o.view; window.requestAnimationFrame = () => 0; await new Promise((r) => setTimeout(r, 4000)); g.start(); v.cine = null; const R = {};
  for (const [nom, n] of [['jeu', 1], ['multibille', 6]]) {
    w.balls.length = 0; for (let i = 0; i < n; i++) w.addBall(8 + i * 6, 60, 60, 120); g.saveUntil = 1e9; const T = []; let jete = 0, m0 = performance.memory.usedJSHeapSize;
    for (let i = 0; i < 2400; i++) { for (const b of w.balls) if (b.y < 14 || b.state !== 'play') { w.place(b, 23, 60, (i % 7) * 20 - 60, 150); } w.step(1 / 60); w.takeEvents(); const t = performance.now(); v.update(1 / 60, true, 1 / 60); T.push(performance.now() - t); const m = performance.memory.usedJSHeapSize; if (m > m0) jete += m - m0; m0 = m; }
    let s = 0; const U = T.slice(600); for (const x of U) s += x; R[nom] = `${((1000 * s) / U.length).toFixed(0)} µs, ${(jete / 2400 / 1024).toFixed(1)} Ko jetés`;
  } return JSON.stringify(R);
}
for (const t of process.argv.slice(2).length ? process.argv.slice(2) : ['olympe', 'mesa', 'ferme']) { const r = spawnSync(process.execPath, ['tests/shot.mjs', process.env.TEMP + '/cout', JSON.stringify([{ js: `(${mesure})()` }])], { encoding: 'utf8', env: { TAILLE: '320,180', ...process.env, GPU: '', Q: t === 'olympe' ? '' : '?table=' + t } }), l = r.stdout.split('\n').find((x) => x.includes('→ ')); console.log(t, l ? JSON.parse(l.slice(l.indexOf('→ ') + 2)) : r.stdout.slice(-500)); }
