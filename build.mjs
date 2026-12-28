// Construit index.html (le jeu, servi aussi par GitHub Pages) : un seul fichier autonome (three.js inclus), ouvrable en double-clic.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

// le Worker de sculpture est compilé à part puis injecté comme texte
const wk = await build({ entryPoints: ['src/sculptWorker.js'], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'none' });
const res = await build({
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
