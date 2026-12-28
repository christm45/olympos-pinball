// Pire cas de fluidité : TOUS les effets spéciaux en même temps (déluge + super jackpots + faveurs + tempêtes…).
// Relève : intervalle entre images, temps processeur, temps GPU réel (minuteur WebGL), appels de dessin.
// usage : node tests/charge_fx.mjs [fichier.html]    (Q='?table=canyon', GPU=intel, DUREE=12, LIBRE=1 sans synchro d'écran, FREIN=4 processeur 4 fois plus lent, DETAIL=1 causes, PROFIL=1 fonctions les plus lourdes, à lancer sur une construction DEV=1 SORTIE=…)
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const url = pathToFileURL(resolve(process.argv[2] || 'index.html')).href + (process.env.Q || '');
const DUREE = Number(process.env.DUREE || 12) * 1000;
const port = 9900 + Math.floor(Math.random() * 90);
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=C:/tmpc/olfx${port}`,
  '--window-size=1600,900', '--enable-precise-memory-info', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', process.env.GPU === 'intel' ? '--force_low_power_gpu' : '--force_high_performance_gpu',
  ...(process.env.LIBRE ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : []), '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 60 && !ws; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); ws = new WebSocket(l.find((p) => p.type === 'page').webSocketDebuggerUrl); } catch { await sleep(250); } }
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(), logs = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') logs.push(d.params.args.map((a) => a.value ?? a.description).join(' ')); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => { const r = (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result; if (r?.exceptionDetails) logs.push('EVAL ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r?.result?.value; };
await send('Runtime.enable'); await send('Page.enable');
await send('Page.navigate', { url });
for (let i = 0; i < 160 && !(await ev('window.__bootMs')); i++) await sleep(250);
for (let i = 0; i < 100 && !(await ev(`(() => { const g = __olympos.view.gods && __olympos.view.gods.gods; return !g || Object.values(g).every((s) => s.sculpted && s.fig.visible); })()`)); i++) await sleep(250);
console.log('démarrage', await ev('window.__bootMs'), 'ms ·', await ev(`(()=>{const g=__olympos.view.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)})()`));
await ev(`(() => {
  const O = __olympos, V = O.view, G = O.game, R = V.renderer, gl = R.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  window.P = { phase: 'chauffe', d: {} }; const qs = [];
  const rec = (k, v, ph) => { const d = P.d[ph || P.phase] || (P.d[ph || P.phase] = {}); (d[k] || (d[k] = [])).push(v); };
  let l = 0; const tick = (n) => { if (l) rec('image', n - l); l = n; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  R.info.autoReset = false; const u0 = V.update.bind(V), r0 = V.composer.render.bind(V.composer);
  V.composer.render = (...a) => { const t = performance.now(); r0(...a); rec('rendu', performance.now() - t); };
  V.update = (...a) => {
    R.info.reset(); let q = null;
    if (ext && qs.length < 8) { q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); }
    const t = performance.now(); try { u0(...a); } finally { rec('vue', performance.now() - t); if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); qs.push([q, P.phase]); } }
    rec('appels', R.info.render.calls); rec('tris', R.info.render.triangles);
    while (qs.length && gl.getQueryParameter(qs[0][0], gl.QUERY_RESULT_AVAILABLE)) { const [x, ph] = qs.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) rec('gpu', gl.getQueryParameter(x, gl.QUERY_RESULT) / 1e6, ph); gl.deleteQuery(x); }
  };
  document.getElementById('playBtn').click();
  setInterval(() => { for (const f of O.world.flippers) f.pressed = false; for (const b of O.world.balls) if (b.y < 16 && b.vy < 0) G.flipper(b.x < 23.5 ? 'L' : 'R', true); if (O.world.ballsInShooter().length) { G.plunger(true); setTimeout(() => G.plunger(false), 500); } G.saveUntil = G.time + 20; }, 120);
})()`);
if (process.env.DETAIL) await ev(`(() => { const V = __olympos.view, R = V.renderer, sm = R.shadowMap, s0 = sm.render.bind(sm);
  window.D = { long: [], fx: {}, passes: {} }; const add = (k, c, ms) => { const e = D.passes[k] || (D.passes[k] = { n: 0, appels: 0, ms: 0 }); e.n++; e.appels += c; e.ms += ms; };
  sm.render = (...a) => { const c = R.info.render.calls, t = performance.now(); s0(...a); add('ombres', R.info.render.calls - c, performance.now() - t); };
  for (const p of V.composer.passes) { const r = p.render.bind(p); p.render = (...a) => { const c = R.info.render.calls, t = performance.now(); r(...a); add(p.constructor.name + '#' + V.composer.passes.indexOf(p), R.info.render.calls - c, performance.now() - t); }; }
  for (const [o, n, k] of [[V, 'updateReflections', 'reflets'], [V.gods, 'update', 'statues.maj'], [V.sanct, 'update', 'sanctuaire.maj'], [V.beasts, 'update', 'creatures.maj'], [V.cartoon, 'update', 'cartoon.maj'], [V.titles, 'update', 'titres.maj'], [V, 'updateParticles', 'particules.maj'], [V, 'skipFaded', 'skipFaded']]) { if (!o || !o[n]) continue; const f = o[n].bind(o); o[n] = (...a) => { const c = R.info.render.calls, t = performance.now(); const r = f(...a); add(k, R.info.render.calls - c, performance.now() - t); return r; }; }
  // temps de tout le script de l'image (physique, jeu, interface comprises) et mémoire libérée par le ramasse-miettes
  let script = 0, tas = 0; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((n) => { const t = performance.now(); f(n); script += performance.now() - t; });
  let ms = 0, names = []; const f0 = V.fx.bind(V); V.fx = (n, d) => { const t = performance.now(); f0(n, d); const e = performance.now() - t; ms += e; names.push(n + ':' + e.toFixed(1)); };
  let last = 0, mem = [0, 0, 0]; const t = (n) => { const i = R.info, m = [i.programs.length, i.memory.textures, i.memory.geometries]; if (last && n - last > 20) D.long.push([P.phase, +(n - last).toFixed(0), 'fx ' + ms.toFixed(1), 'script ' + script.toFixed(1), 'tas ' + ((performance.memory.usedJSHeapSize - tas) / 1e6).toFixed(1) + ' Mo', names.slice(0, 9).join(' '), 'prog+' + (m[0] - mem[0]), 'tex+' + (m[1] - mem[1]), 'geo+' + (m[2] - mem[2])].join(' | ')); mem = m; last = n; ms = 0; names = []; script = 0; tas = performance.memory.usedJSHeapSize; requestAnimationFrame(t); }; requestAnimationFrame(t); })()`);
if (process.env.FREIN) await send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.FREIN) });
await sleep(3000); await ev(`P.phase='calme';0`); await sleep(4000);
await ev(`(() => { P.phase = 'tout'; const O = __olympos, V = O.view, G = O.game; let n = 0;
  if (V.stress) { G.startStress(); setInterval(() => V.stress(n++), 700); return; }
  G.startDeluge([]);
  const gods = ['zeus', 'poseidon', 'athena', 'ares', 'apollon', 'hermes', 'hades'];
  setInterval(() => { const g = gods[n % 7], h = gods[(n + 3) % 7]; n++;
    V.fx('jackpot', { god: g, big: n % 2 === 0 }); V.fx('god', { god: h }); V.fx('title', { text: 'JACKPOT', sub: 'x' + n, big: true }); V.storm(8); V.fx('deluge');
    for (const id of ['b1', 'b2', 'b3']) V.fx('bumper', { id }); V.fx('portalOut', { id: 'tartare', x: 37, y: 84 }); V.fx('templePortal', {}); V.slow = null; }, 700);
})()`);
if (process.env.PROFIL) { await send('Profiler.enable'); await send('Profiler.setSamplingInterval', { interval: 250 }); await send('Profiler.start'); }
await sleep(DUREE);
if (process.env.PROFIL) {
  const pr = (await send('Profiler.stop')).result.profile, self = new Map(), total = new Map(), by = new Map(pr.nodes.map((n) => [n.id, n])), par = new Map();
  for (const n of pr.nodes) for (const c of n.children || []) par.set(c, n.id);
  const name = (n) => n.callFrame.functionName + ':' + (n.callFrame.lineNumber + 1); let sum = 0;
  pr.samples.forEach((sid, i) => { const dt = pr.timeDeltas[i] / 1000, n = by.get(sid); sum += dt; self.set(name(n), (self.get(name(n)) || 0) + dt); const vu = new Set(); for (let q = sid; q; q = par.get(q)) { const k = name(by.get(q)); if (!vu.has(k)) { vu.add(k); total.set(k, (total.get(k) || 0) + dt); } } });
  const top = (m, k) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, t]) => `${(100 * t / sum).toFixed(1)}%  ${n}`);
  const a = top(self, 26), b = top(total, 40); console.log('PROPRE'.padEnd(52) + 'TOTAL'); for (let i = 0; i < 40; i++) console.log((a[i] || '').padEnd(52) + (b[i] || ''));
}
console.table(await ev(`(() => { const q = (a, p) => { a = [...(a || [])].sort((x, y) => x - y); return a.length ? +a[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(1) : null; };
  return Object.entries(P.d).filter(([n]) => n !== 'chauffe').map(([n, d]) => ({ phase: n, ips: +(1000 * d.image.length / d.image.reduce((a, b) => a + b, 0)).toFixed(1), img95: q(d.image, .95), img99: q(d.image, .99), imgMax: q(d.image, 1), 'sup20': d.image.filter((x) => x > 20).length,
    vue50: q(d.vue, .5), vue99: q(d.vue, .99), rendu50: q(d.rendu, .5), gpu50: q(d.gpu, .5), gpu95: q(d.gpu, .95), appels50: q(d.appels, .5), appelsMax: q(d.appels, 1), ktris: Math.round(q(d.tris, .5) / 1000) })); })()`));
console.log('niveau de qualité', await ev('__olympos.view.qualityLevel||0'), '· billes', await ev('__olympos.world.balls.length'), '·', logs.length ? [...new Set(logs)].join('\n') : 'aucune erreur');
if (process.env.DETAIL) { console.table(await ev(`Object.fromEntries(Object.entries(D.passes).map(([k, e]) => [k, { parImage: +(e.n / D.passes.ombres.n).toFixed(2), appels: Math.round(e.appels / e.n), ms: +(e.ms / e.n).toFixed(2) }]))`)); console.log((await ev('D.long') || []).join('\n')); }
ws.close(); chrome.kill(); process.exit(0);
