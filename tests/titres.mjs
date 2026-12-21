// Titres 3D : les géométries assemblées à partir des glyphes en cache doivent être identiques
// (au centrage près) à celles de TextGeometry, et ne jamais contenir de NaN (espaces, accents, grec…).
import { build } from 'esbuild';

const entry = `
import * as THREE from 'three';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { Titles } from './src/titles.js';
export function check(strings) {
  const cam = new THREE.PerspectiveCamera(42, 1.6, 0.5, 700);
  const T = new Titles(cam, null);
  T.prewarm();
  const out = [];
  for (const [str, size] of strings) {
    const ref = new TextGeometry(str, { font: T.font, size, depth: size * 0.32, curveSegments: 5,
      bevelEnabled: true, bevelThickness: size * 0.06, bevelSize: size * 0.035, bevelSegments: 3 });
    ref.computeBoundingBox();
    const c = ref.boundingBox.getCenter(new THREE.Vector3());
    const g = T.textGeometry(str, size);
    const P = g.attributes.position ? g.attributes.position.array : [];
    let nan = 0; for (const v of P) if (!Number.isFinite(v)) nan++;
    // mêmes sommets matériau par matériau : chaque sommet a son jumeau (< 0,001) dans l'autre géométrie.
    // (l'ordre et le découpage en triangles peuvent varier : glyphe extrudé à l'origine puis déplacé)
    const list = (geo, mi, off) => { const a = geo.attributes.position.array, r = [];
      for (const gr of geo.groups) if ((gr.materialIndex || 0) === mi) for (let i = gr.start; i < gr.start + gr.count; i++)
        r.push([a[i * 3] - off.x, a[i * 3 + 1] - off.y, a[i * 3 + 2] - off.z]);
      return r.sort((p, q) => p[0] - q[0]); };
    const near = (A, B) => { let worst = 0;            // distance au plus proche voisin, la pire
      for (const p of A) {
        let lo = 0, hi = B.length; while (lo < hi) { const m = (lo + hi) >> 1; if (B[m][0] < p[0] - 1e-3) lo = m + 1; else hi = m; }
        let best = Infinity;
        for (let j = lo; j < B.length && B[j][0] <= p[0] + 1e-3; j++) best = Math.min(best, Math.hypot(B[j][0] - p[0], B[j][1] - p[1], B[j][2] - p[2]));
        worst = Math.max(worst, best);
      }
      return worst; };
    const zero = new THREE.Vector3();
    let same = true, maxErr = 0;
    if (!ref.attributes.position.count) same = P.length === 0;
    else for (const mi of [0, 1]) {
      const A = list(ref, mi, c), B = list(g, mi, zero);
      if (A.length !== B.length) { same = false; continue; }
      maxErr = Math.max(maxErr, near(A, B), near(B, A));
    }
    if (!(maxErr < 1e-3)) same = false;
    const w = g.boundingBox ? g.boundingBox.max.x - g.boundingBox.min.x : 0, wr = ref.boundingBox.max.x - ref.boundingBox.min.x;
    out.push({ str, size, nan, same, maxErr, dw: Number.isFinite(wr) ? Math.abs(w - wr) : 0 });
  }
  return out;
}`;
const res = await build({
  stdin: { contents: entry, resolveDir: process.cwd(), loader: 'js' },
  bundle: true, format: 'esm', platform: 'node', write: false, logLevel: 'error',
  alias: { 'three/addons': './node_modules/three/examples/jsm' },
});
const { check } = await import('data:text/javascript;base64,' + Buffer.from(res.outputFiles[0].text).toString('base64'));
const strings = [
  ['JACKPOT', 4.6], ["ÉGIDE D'ATHÉNA", 3.6], ['LE FLIPPER DES DIEUX', 1.3], ['SUPER JACKPOT', 4.6],
  ["FORGE D'HÉPHAÏSTOS", 3.6], ['1 234 567', 2.6], ['ΖΕΥΣ', 3.6], ['ASCENSION !', 4.6], ['« TITANOMACHIE »', 3.6],
  ['NIVEAU 2\nBRAVO', 3.6], [' ', 3.6], ['×2 PENDANT 20 S…', 1.3],
];
let fails = 0;
for (const r of check(strings)) {
  const ok = !r.nan && r.same && r.dw < 1e-3;
  if (!ok) fails++;
  console.log(`${JSON.stringify(r.str).padEnd(26)} ${r.size}  NaN ${r.nan}  identique ${r.same} (écart max ${(r.maxErr||0).toExponential(1)})  écart largeur ${r.dw.toFixed(5)}  ${ok ? 'OK' : 'ÉCHEC'}`);
}
console.log(fails ? `${fails} échec(s)` : 'titres OK');
process.exit(fails ? 1 : 0);
