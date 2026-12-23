// Banc de fluidité : une vraie partie en temps réel (Chrome, carte graphique) où l'on déclenche les bonus.
// Relève par phase : intervalle entre images, temps processeur par image, et côté son la charge du fil audio.
// usage : node tests/perf.mjs [fichier.html]     (Q=?mobile, GPU=intel, ESSAI=image ou son)
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const url = pathToFileURL(resolve(process.argv[2] || 'index.html')).href + (process.env.Q || '');
const port = 9700 + Math.floor(Math.random() * 200), prof = 'C:/tmpc/olperf' + port;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`,
  '--window-size=1600,900', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', process.env.GPU === 'intel' ? '--force_low_power_gpu' : '--force_high_performance_gpu',
  '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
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
await send('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('olympos.mute','0');localStorage.setItem('olympos.music','1');` });
await send('Page.navigate', { url });
for (let i = 0; i < 240 && !(await ev('window.__bootMs')); i++) await sleep(250);
const statues = `Object.values(__olympos.view.gods.gods).every((s) => s.sculpted && s.fig.visible)`;
const silence = `(() => { const s = __olympos.sound; return !s.bank || !s.bank.jobs.size; })()`;
const essai = process.env.ESSAI || 'tout';      // image | son | tout
for (let i = 0; i < 160 && !((essai === 'son' || await ev(statues)) && await ev(silence)); i++) await sleep(250);
console.log('démarrage', await ev('window.__bootMs'), 'ms ·', await ev(`(()=>{const g=__olympos.view.renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(e.UNMASKED_RENDERER_WEBGL)})()`));
if (essai !== 'son') {
await ev(`(() => {
  const O = __olympos, V = O.view, G = O.game; window.P = { phase: 'titre', d: {} };
  const rec = (k, v) => { const d = P.d[P.phase] || (P.d[P.phase] = {}); (d[k] || (d[k] = [])).push(v); };
  const wrap = (o, n, k) => { const f = o[n].bind(o); o[n] = (...a) => { const t = performance.now(); try { return f(...a); } finally { rec(k, performance.now() - t); } }; };
  wrap(V, 'update', 'vue'); wrap(V.composer, 'render', 'rendu'); wrap(V, 'fx', 'fx'); wrap(O.sound, 'play', 'son');
  let l = 0; const tick = (n) => { if (l) rec('image', n - l); l = n; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  const R = V.renderer; R.info.autoReset = false; const r0 = V.update; V.update = (...a) => { R.info.reset(); r0(...a); rec('appels', R.info.render.calls); rec('tris', R.info.render.triangles); };
  document.getElementById('playBtn').click();
  setInterval(() => { for (const f of O.world.flippers) f.pressed = false; for (const b of O.world.balls) if (b.y < 16 && b.vy < 0) { G.flipper(b.x < 23.5 ? 'L' : 'R', true); } if (O.world.ballsInShooter().length) { G.plunger(true); setTimeout(() => G.plunger(false), 500); } G.saveUntil = G.time + 20; }, 120);
})()`);
await sleep(3500);
const phases = [
  ['jeu', '0', 4000],
  ['jackpots', `for(let i=0;i<3;i++)setTimeout(()=>{__olympos.sound.play(i==2?'superJackpot':'jackpot');__olympos.view.fx('jackpot',{god:['zeus','ares','hades'][i],big:i==2});__olympos.view.fx('title',{text:'JACKPOT',sub:'x'+i+' '+Math.random(),big:true})},i*1100)`, 4000],
  ['faveurs', `['poseidon','athena','apollon','hermes'].forEach((g,i)=>setTimeout(()=>{__olympos.sound.play('god',{god:g});__olympos.view.fx('god',{god:g})},i*1000))`, 4500],
  ['sauvetages', `['hades','poseidon','athena'].forEach((g,i)=>setTimeout(()=>{const b=__olympos.world.balls[0];if(!b)return;__olympos.sound.play('rescue',{god:g});__olympos.view.fx('rescue',{god:g,ball:b});setTimeout(()=>{__olympos.sound.play('rescueAct',{god:g});__olympos.view.fx('rescueAct',{god:g,ball:b,act:1})},900)},i*1700))`, 5200],
  ['titanomachie', `__olympos.game.startMultiball()`, 4500],
  ['conseil', `__olympos.game.startDivineMB()`, 4500],
  ['deluge', `__olympos.game.startDeluge([])`, 5000],
];
for (const [n, js, ms] of phases) { await ev(`P.phase=${JSON.stringify(n)};${js};0`); await sleep(ms); }
const res = await ev(`(() => { const q = (a, p) => { a = [...a].sort((x, y) => x - y); return a.length ? +a[Math.min(a.length - 1, Math.floor(a.length * p))].toFixed(1) : null; };
  return Object.entries(P.d).map(([n, d]) => ({ phase: n, ips: d.image ? +(1000 * d.image.length / d.image.reduce((a, b) => a + b, 0)).toFixed(1) : 0, img99: q(d.image || [], .99), imgMax: q(d.image || [], 1), sup25: (d.image || []).filter((x) => x > 25).length,
    vue50: q(d.vue || [], .5), vue99: q(d.vue || [], .99), vueMax: q(d.vue || [], 1), rendu50: q(d.rendu || [], .5), fxMax: q(d.fx || [], 1), sonMax: q(d.son || [], 1), appels: q(d.appels || [], .5), ktris: Math.round(q(d.tris || [], .5) / 1000) })); })()`);
console.table(res);
console.log('qualité', await ev('__olympos.view.qualityLevel||0'), '· latence audio', await ev('(c=>[c.baseLatency,c.outputLatency,c.sampleRate,c.state])(__olympos.sound.ctx)'), '· décrochages', await ev('(s=>s?{evts:s.underrunEvents,duree:s.underrunDuration,total:s.totalDuration}:"non mesurable")(__olympos.sound.ctx.playbackStats||__olympos.sound.ctx.playoutStats)'));
console.log(await ev('JSON.stringify(__olympos.sound.stats?__olympos.sound.stats():null)'), logs.length ? [...new Set(logs)].join('\n') : 'aucune erreur');
}
if (essai !== 'image') console.table(JSON.parse(await ev(await (await import('node:fs')).promises.readFile(new URL('./charge_son.js', import.meta.url), 'utf8')) || '[]'));
ws.close(); chrome.kill(); process.exit(0);
