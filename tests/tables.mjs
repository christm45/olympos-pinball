// Tous les bancs des tables à thème, répartis sur les cœurs du processeur.
// usage : node tests/tables.mjs [tables…]   (sans rien : toutes)
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { THEMES } from '../src/tables/themes.js';
const noms = process.argv[2] ? process.argv.slice(2) : Object.keys(THEMES), lancer = (a) => new Promise((ok) => { const p = spawn(process.execPath, a, { cwd: new URL('..', import.meta.url) }); let s = ''; p.stdout.on('data', (d) => (s += d)); p.stderr.on('data', (d) => (s += d)); p.on('close', (c) => ok([c, s])); });
let ko = 0; const dire = ([c, s]) => { if (c) ko++; process.stdout.write(s); };
// les plus longs d'abord (parties complètes), pour que la file se vide d'un coup ; un seul fil par banc
// 20 min de jeu et 24 min de durée de bille par table, en parts ; parties complètes avec les vraies règles
const tour = (f) => noms.flatMap(f), file = [...tour((n) => [0, 1, 2, 3, 4, 5].map((g) => ['tests/partie_tables.mjs', n, g, 1])), ...tour((n) => [0, 1, 2, 3, 4, 5].map((k) => ['tests/entre_palettes.mjs', n, `--part=${k}/6`])), ...tour((n) => [1, 2].map((g) => ['tests/duree_bille.mjs', n, g, 12])), ...tour((n) => [0, 1, 2, 3].map((g) => ['tests/sim_tables.mjs', n, g, 5]))], res = [], tous = [...file];
await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, async () => { for (let a; (a = file.shift());) { const t0 = Date.now(), r = await lancer(a); res.push([a, r]); if (process.env.TEMPS) console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s', a.join(' ')); } }));
for (const [, r] of res.sort((a, b) => tous.indexOf(a[0]) - tous.indexOf(b[0]))) dire(r);
console.log(ko ? `${ko} banc(s) en échec` : 'tous les bancs passent'); process.exit(ko ? 1 : 0);
