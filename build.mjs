// Construit index.html (le jeu, servi aussi par GitHub Pages) : un seul fichier autonome (three.js inclus), ouvrable en double-clic.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

// le Worker de sculpture est compilé à part puis injecté comme texte
const wk = await build({ entryPoints: ['src/sculptWorker.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none' });
// photos, matières et objets numérisés (src/ressources) : inclus en base64, décodés seulement pour la table affichée
const ressources = { name: 'ressources', setup(b) {
  b.onResolve({ filter: /^ressources$/ }, () => ({ path: 'ressources', namespace: 'res' }));
  b.onLoad({ filter: /.*/, namespace: 'res' }, () => { const o = {}; for (const f of readdirSync('src/ressources')) { const [n, e] = f.split('.'); o[e === 'glb' ? 'obj_' + n : n] = readFileSync('src/ressources/' + f).toString('base64'); } return { contents: 'export default ' + JSON.stringify(o), loader: 'js' }; });
} };
const res = await build({
  plugins: [ressources],
  define: { __SCULPT_WORKER__: JSON.stringify(wk.outputFiles[0].text) },
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: !process.env.DEV,
  format: 'iife',
  target: 'es2020',
  write: false,
  legalComments: 'none',
  alias: { 'three/addons': './node_modules/three/examples/jsm' },
});
let js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = readFileSync('src/index.html', 'utf8').replace('<!--APP-->', () => `<script>${js}</script>`);
const sortie = process.env.SORTIE || 'index.html';
writeFileSync(sortie, html);
console.log(`${sortie} : ${(html.length / 1024).toFixed(0)} Ko`);
