// Rendu réel dans Chrome headless (CDP) : erreurs console + captures d'écran.
// usage : node tests/shot.mjs <dossier_sortie> [script d'étapes JSON]
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const out = process.argv[2] || 'shots';
mkdirSync(out, { recursive: true });
const steps = JSON.parse(process.argv[3] || '[]');
const port = 9333 + Math.floor(Math.random() * 300);
const prof = 'C:/tmpc/olp' + port;
const url = (process.env.PAGE || new URL('../index.html', import.meta.url).href) + (process.env.Q || '');
// attention : GPU=intel n'est PAS respecté par Chrome sur certains PC à deux cartes ;
// carte graphique occupée = ne pas mettre GPU du tout (rendu logiciel, sur le processeur)
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--window-size=' + (process.env.TAILLE || '1600,900'),
  ...(process.env.GPU ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync', ...(process.env.GPU === 'intel' ? ['--force_low_power_gpu'] : ['--force_high_performance_gpu'])] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 40; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    const page = list.find((p) => p.type === 'page');
    ws = new WebSocket(page.webSocketDebuggerUrl); break;
  } catch { await sleep(250); }
}
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map(); const logs = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION ' + (d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text));
  if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) logs.push(d.params.type + ' ' + d.params.args.map((a) => a.value ?? a.description).join(' '));
};
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => {
  const r = (await send('Runtime.evaluate', { expression: '{' + expr + '}', returnByValue: true, awaitPromise: true })).result;
  if (r?.exceptionDetails) logs.push('EVAL ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r?.result?.value;
};
await send('Runtime.enable'); await send('Page.enable');
// MOBILE=412x915 : téléphone simulé (écran, tactile)
if (process.env.MOBILE) {
  const [w, h] = process.env.MOBILE.split('x').map(Number);
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
}
await send('Page.navigate', { url });
await sleep(1500); for (let i = 0; i < 100 && !(await ev("window.__bootMs")); i++) await sleep(250);
let n = 0;
const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${out}/${String(++n).padStart(2, '0')}_${name}.png`, Buffer.from(r.result.data, 'base64')); };
for (const s of steps) {
  if (s.wait) await sleep(s.wait);
  if (s.js) { const v = await ev(s.js); if (s.save && typeof v === 'string') writeFileSync(`${out}/${s.save}`, Buffer.from(v, 'base64')); else if (v !== undefined) console.log(s.js.slice(0, 60), '→', JSON.stringify(v)); }
  if (s.shot) await shot(s.shot);
}
console.log(logs.length ? logs.join('\n') : 'aucune erreur console');
ws.close(); chrome.kill();
await sleep(500);
