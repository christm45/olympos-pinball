// Point d'entrée : assemble physique, règles, son, afficheur, rendu et commandes.
import { realisme } from './realisme.js';
import { buildTable, GODS, GOD } from './table.js';
import { World } from './physics.js';
import { Game, fmt } from './game.js';
import { Sound } from './audio.js';
import { DMD } from './dmd.js';
import { View } from './render.js';
import { iconCanvas, ICONES } from './art.js';
import { loadScores, rankOf, addScore, lastName, rememberName, tableScores } from './scores.js';
import { THEMES, activer } from './tables/themes.js';
import { creerJeu } from './tables/mondes/regles.js';
import { VueTheme } from './tables/vue.js';
import { VueMonde, MONDES } from './tables/mondes/vue_monde.js';
import { SonTheme } from './tables/sons.js';
import { ICONES_TH } from './tables/peintures.js';
import { habiller, choixTables } from './tables/accueil.js';

const $ = (id) => document.getElementById(id);
// table choisie par l'adresse (?table=mesa) ; sans rien, l'Olympe
const tid = new URLSearchParams(location.search).get('table'), th = Object.hasOwn(THEMES, tid || '') ? THEMES[tid] : null;
if (th) { activer(th); Object.assign(ICONES, ICONES_TH[th.id]); tableScores(th.id); habiller(th); }
choixTables(th);
const NOM = th ? th.titre : 'OLYMPOS', NB = th ? 6 : 7, FAVEUR = th ? 'quêtes' : 'faveurs';
const table = th ? th.plan() : buildTable();
const world = new World(table);
const sound = th ? new SonTheme(th) : new Sound();
const dmd = new DMD($('dmd'));
let view = null;
let paused = false;
let partie = 0;      // numéro de la partie en cours

const hooks = {
  sfx: (n, o) => { sound.play(n, o); padRumble(n); },
  fx: (n, o) => view && view.fx(n, o),
  dmd,
  // l'écran de fin n'arrive que si la partie est toujours terminée (une nouvelle partie a pu être lancée entre-temps)
  onGameOver: (record) => { const n = partie; setTimeout(() => { if (n === partie && game.state === 'over') endOfGame(record); }, 3500); },
};
const game = th ? creerJeu(world, table, hooks, th) : new Game(world, table, hooks);
view = new (!th ? View : MONDES[th.id] ? VueMonde : VueTheme)($('stage'), table, world, game, th);
view.onThunder = () => sound.play('zap');
view.onSound = (n, o) => sound.play(n, o);
window.__olympos = {
  game, world, view, sound,
  // avance le temps du jeu sans dépendre de la cadence d'affichage (tests)
  advance(sec, fn) { for (let t = 0; t < sec; t += 1 / 120) { fn && fn(t); world.step(1 / 120); game.update(1 / 120); dmd.update(1 / 120, idle); view.update(1 / 120, true); } },
};

// ───────────────────────── HUD des dieux ─────────────────────────
const godEls = {};
for (const g of GODS) {
  const el = document.createElement('div');
  el.className = 'god';
  el.style.setProperty('--c', g.color);
  const img = document.createElement('img');
  img.src = iconCanvas(g.id, 96, g.color).toDataURL();
  el.innerHTML = `<div class="gname">${g.name}</div><div class="bar"><i></i></div><div class="what">${g.what}</div>`;
  el.prepend(img);
  $('gods').appendChild(el);
  godEls[g.id] = el;
}
{ const rs = document.createElement('div'); rs.id = 'rescueHud'; $('gods').appendChild(rs); }
// le DOM n'est touché que si une valeur change (chaque écriture relance style et mise en page)
const hudLast = {};
const changed = (k, v) => hudLast[k] !== v && ((hudLast[k] = v), true);
function updateHud() {
  for (const g of GODS) {
    const el = godEls[g.id];
    const p = (Math.min(1, game.godProg[g.id] / g.goal) * 100).toFixed(0) + '%';
    if (changed('p' + g.id, p)) el.querySelector('i').style.width = p;
    if (changed('d' + g.id, !!game.godDone[g.id])) el.classList.toggle('done', !!game.godDone[g.id]);
  }
  if (changed('level', game.level)) $('level').textContent = game.level > 1 ? `NIVEAU ${game.level}` : '';
  const n = game.state === 'play' ? (th ? game.sauvetages : game.rescues) || 0 : 0, rs = $('rescueHud');
  if (rs && changed('rescues', n)) { rs.innerHTML = `<b>${th ? 'SAUVETAGES' : 'SAUVETAGE DIVIN'}</b><span>${'✦'.repeat(n) || '—'}</span>`; rs.classList.toggle('on', n > 0); }
}

// ───────────────────────── afficheur au repos ─────────────────────────
function idle(c, t) {
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
  if (game.state === 'play') {
    const s = fmt(game.score);
    c.font = `bold ${s.length > 11 ? 17 : 21}px "Arial Narrow", Arial, sans-serif`;
    c.fillText(s, 64, 12);
    c.font = '9px "Arial Narrow", Arial, sans-serif';
    const left = `BALLE ${game.ball}`;
    const right = game.mbActive ? 'MULTIBALL' : `BONUS ×${game.bonusMult}`;
    c.textAlign = 'left'; c.fillText(left, 3, 27);
    c.textAlign = 'right'; c.fillText(right, 125, 27);
    c.textAlign = 'center';
    c.fillText(game.moment ? `${Math.ceil(game.moment.left)} s` : `${game.godsCompleted}/${NB}`, 64, 27);
    if (world.ballsInShooter().length && game.plungerPull > 0) {
      c.fillRect(30, 30, 68 * game.plungerPull, 2);
    }
  } else {
    const k = Math.floor(t / 2.5) % 4;
    if (k === 0) { c.font = `bold ${NOM.length > 10 ? 12 : 21}px Georgia, serif`; c.fillText(NOM, 64, 17); }
    else if (k === 1) { c.font = 'bold 12px "Arial Narrow", Arial, sans-serif'; c.fillText('APPUYEZ SUR ENTRÉE', 64, 11); c.font = '10px "Arial Narrow", Arial'; c.fillText(th ? th.accroche : 'POUR DÉFIER LES DIEUX', 64, 24); }
    else if (k === 2) { c.font = 'bold 11px "Arial Narrow", Arial, sans-serif'; c.fillText('RECORD', 64, 9); c.font = 'bold 15px "Arial Narrow", Arial'; c.fillText(fmt(game.high), 64, 23); }
    else { c.font = 'bold 11px "Arial Narrow", Arial, sans-serif'; c.fillText('DERNIER SCORE', 64, 9); c.font = 'bold 15px "Arial Narrow", Arial'; c.fillText(fmt(game.score), 64, 23); }
  }
}

// ───────────────────────── écrans ─────────────────────────
function showTitle(sub, meId) {
  const top = loadScores()[0];
  if (top && top.score > game.high) game.high = top.score;
  $('title').classList.remove('hidden');
  $('titleSub').textContent = sub || (th ? th.sous : 'Le flipper des dieux');
  $('record').textContent = game.high ? `Record : ${fmt(game.high)}` : '';
  renderHof(meId);
}
// tableau d'honneur (10 meilleures parties)
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function renderHof(meId) {
  const list = loadScores();
  if (!list.length) { $('hof').innerHTML = ''; return; }
  const day = (d) => (d ? d.split('-').reverse().join('/') : '');
  $('hof').innerHTML = `<h3>TABLEAU D'HONNEUR</h3><table>${list.map((s, i) => `<tr class="${s.id && s.id === meId ? 'me' : ''}">
    <td class="r">${i + 1}</td><td>${esc(s.name)}</td><td class="s">${fmt(s.score)}</td>
    <td class="g">${s.asc ? (th ? 'Finale' : 'Ascension') : s.gods != null ? `${s.gods}/${NB} ${FAVEUR}` : ''}</td><td class="d">${day(s.date)}</td></tr>`).join('')}</table>`;
}
// fin de partie : si le score entre au tableau, on demande le nom du joueur
let naming = null;
function endOfGame(record) {
  const score = game.score, rank = rankOf(score);
  const gods = Object.values(game.godDone || {}).filter(Boolean).length;
  if (rank < 0) { showTitle('Fin de partie'); return; }
  naming = { score, gods, asc: !!(game.finales || game.ascension) };
  showTitle(record ? 'Nouveau record !' : 'Fin de partie');
  $('neTitle').textContent = `${fmt(score)} : ${rank + 1}${rank ? 'e' : 'er'} au Tableau d'honneur. Ton nom :`;
  $('nameEntry').classList.remove('hidden');
  const inp = $('nameInput');
  inp.value = lastName();
  setTimeout(() => { inp.focus(); inp.select(); }, 50);
}
function submitName() {
  if (!naming) return;
  const name = $('nameInput').value.trim() || 'Héros';
  rememberName(name);
  const r = addScore({ name, score: naming.score, gods: naming.gods, asc: naming.asc });
  const me = loadScores()[r];
  naming = null;
  $('nameEntry').classList.add('hidden');
  $('nameInput').blur();
  renderHof(me && me.id);
}
$('nameBtn').addEventListener('click', submitName);
$('nameInput').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Enter' || e.code === 'NumpadEnter') submitName(); });
function startGame() {
  if (naming) submitName();   // le score est gravé avec le nom affiché
  sound.init();
  $('title').classList.add('hidden');
  $('pause').classList.add('hidden');
  paused = false;
  partie++;
  dmd.clearQueue();
  activePointers.clear();
  view.remiseAZero();
  game.start();
  view.warmShaders();
}
function togglePause(force) {
  if (game.state !== 'play') return;
  paused = force !== undefined ? force : !paused;
  $('pause').classList.toggle('hidden', !paused);
  if (paused) lacher();
}
// commandes relâchées (pause, fenêtre quittée) : sans cela, un relâchement perdu laissait le lanceur tiré ou un flipper levé
function lacher() {
  for (const f of world.flippers) f.pressed = false;
  game.plungerHeld = false; game.plungerPull = 0;
  activePointers.clear();
}
$('playBtn').addEventListener('click', startGame);
$('resumeBtn').addEventListener('click', () => togglePause(false));
$('quitBtn').addEventListener('click', () => { togglePause(false); partie++; game.state = 'attract'; game.timers.length = 0; world.balls.length = 0; world.takeEvents(); dmd.clearQueue(); view.remiseAZero(); showTitle(); });
// un bouton cliqué garde le focus : Entrée (lanceur) l'actionnait de nouveau en pleine partie
$('corner').addEventListener('click', () => document.activeElement?.blur?.());
document.addEventListener('visibilitychange', () => { if (document.hidden) togglePause(true); });

// boutons du coin
const camNames = ['Caméra dynamique', 'Caméra fixe', 'Vue de dessus'];
function refreshButtons() {
  $('btnSound').textContent = sound.muted ? '🔇' : '🔊';
  $('btnMusic').classList.toggle('off', !sound.musicOn);
  $('btnCam').title = camNames[view.camMode];
}
$('btnSound').addEventListener('click', () => { sound.init(); sound.setMuted(!sound.muted); refreshButtons(); });
$('btnMusic').addEventListener('click', () => { sound.init(); sound.setMusic(!sound.musicOn); refreshButtons(); });
$('btnCam').addEventListener('click', () => { view.setCamMode((view.camMode + 1) % 3); refreshButtons(); toast(camNames[view.camMode]); });
$('btnFull').addEventListener('click', () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.(); });
refreshButtons();

// carte graphique réellement utilisée par WebGL (pour vérifier l'accélération matérielle)
let gpuCache = null;
function gpuName() {
  if (gpuCache) return gpuCache;
  try {
    const gl = view.renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    let n = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    n = String(n).replace(/^ANGLE \((.*)\)$/, '$1').replace(/Direct3D11.*|vs_\d.*|\(0x[0-9A-F]+\)/gi, '').replace(/,\s*$/, '').trim();
    gpuCache = /swiftshader|basic render|llvmpipe|software/i.test(n) ? `⚠ ${n} (accélération désactivée)` : n;
  } catch { gpuCache = 'GPU inconnu'; }
  return gpuCache;
}
let toastT = 0;
function toast(s) { const el = $('toast'); el.textContent = s; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1400); }

// ───────────────────────── clavier ─────────────────────────
const LEFT_KEYS = new Set(['q', 'a', 'z', 'w']);
const RIGHT_KEYS = new Set(['m', 'l', 'p', 'ù', ':', '/']);
function side(e) {
  if (e.code === 'ShiftLeft' || e.code === 'ControlLeft' || e.code === 'ArrowLeft') return 'L';
  if (e.code === 'ShiftRight' || e.code === 'ControlRight' || e.code === 'ArrowRight') return 'R';
  const k = e.key.toLowerCase();
  if (LEFT_KEYS.has(k)) return 'L';
  if (RIGHT_KEYS.has(k) && k !== 'p') return 'R';
  return null;
}
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  const enJeu = game.state === 'play';
  if (e.code === 'Space' || e.code.startsWith('Arrow') || (enJeu && (e.code === 'Tab' || (e.code === 'Enter' && !paused)))) e.preventDefault();
  if (e.repeat) return;
  // écran titre ou pause : un bouton choisi au clavier garde son action
  if ((!enJeu || paused) && (e.code === 'Enter' || e.code === 'NumpadEnter') && document.activeElement?.closest?.('button, a')) return;
  sound.init();
  if (game.state !== 'play') {
    if (naming) return;
    if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter') startGame();
    return;
  }
  if (k === 'f') { fpsOn = !fpsOn; $('fps').style.display = fpsOn ? 'block' : 'none'; return; }
  if (k === 'p' || e.code === 'Escape') { togglePause(); return; }
  if (paused) { if (e.code === 'Enter') togglePause(false); return; }
  const s = side(e);
  if (s) { game.flipper(s, true); return; }
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown' || e.code === 'NumpadEnter') game.plunger(true);
  else if (k === 'x') game.nudge(-1, 0.3);
  else if (k === 'v') game.nudge(1, 0.3);
  else if (k === 'c' || e.code === 'ArrowUp') game.nudge(0, 1);
  else if (e.code === 'Digit1' || e.code === 'Numpad1') { view.setCamMode(0); toast(camNames[0]); }
  else if (e.code === 'Digit2' || e.code === 'Numpad2') { view.setCamMode(1); toast(camNames[1]); }
  else if (e.code === 'Digit3' || e.code === 'Numpad3') { view.setCamMode(2); toast(camNames[2]); }
  else if (e.code === 'Tab') { view.setCamMode((view.camMode + 1) % 3); toast(camNames[view.camMode]); }
});
window.addEventListener('keyup', (e) => {
  if (game.state !== 'play') return;
  const s = side(e);
  if (s) { game.flipper(s, false); return; }
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown' || e.code === 'NumpadEnter') game.plunger(false);
});
window.addEventListener('blur', lacher);

// ───────────────────────── tactile ─────────────────────────
const touchMode = matchMedia('(pointer: coarse)').matches;
if (touchMode) document.body.classList.add('touch');
const activePointers = new Map();
function zoneOf(e) {
  if (e.target.closest('#plungeBtn')) return 'P';
  return e.clientX < window.innerWidth / 2 ? 'L' : 'R';
}
$('touch').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  sound.init();
  if (game.state !== 'play') return;
  const z = zoneOf(e);
  activePointers.set(e.pointerId, z);
  if (z === 'P') game.plunger(true); else game.flipper(z, true);
});
const release = (e) => {
  const z = activePointers.get(e.pointerId);
  if (!z) return;
  activePointers.delete(e.pointerId);
  if (z === 'P') game.plunger(false);
  else if (![...activePointers.values()].includes(z)) game.flipper(z, false);
};
$('touch').addEventListener('pointerup', release);
$('touch').addEventListener('pointercancel', release);

// ───────────────────────── manette (Xbox, PlayStation… en Bluetooth ou USB) ─────────────────────────
// LB / LT = flipper gauche · RB / RT = flipper droit · A = lanceur (maintenir) / jouer
// X / B = secouer à gauche / à droite · Y = secouer vers le haut · Menu = pause · Affichage = caméra
const padPrev = {};
let padIdx = null;
window.addEventListener('gamepadconnected', (e) => { padIdx = e.gamepad.index; toast('Manette connectée'); });
window.addEventListener('gamepaddisconnected', (e) => { if (padIdx === e.gamepad.index) padIdx = null; toast('Manette déconnectée'); for (const f of world.flippers) f.pressed = false; });
function getPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  if (padIdx !== null && pads[padIdx]) return pads[padIdx];
  for (const p of pads) if (p && p.connected) { padIdx = p.index; return p; }
  return null;
}
const RUMBLE = {
  flipperUp: [40, 0.0, 0.25], bumper: [70, 0.35, 0.5], sling: [60, 0.25, 0.4], kickback: [180, 0.8, 0.6], portalIn: [260, 0.4, 0.2],
  portalOut: [120, 0.5, 0.6], lock: [300, 0.9, 0.5], jackpot: [450, 1, 1], superJackpot: [800, 1, 1], multiball: [700, 1, 0.8],
  drain: [500, 0.9, 0.3], tilt: [900, 1, 1], tiltWarn: [250, 0.7, 0.4], god: [500, 0.7, 0.9], rescue: [400, 0.6, 0.8], rescueAct: [350, 1, 0.7], magnet: [300, 0.5, 0.3], pillarHit: [120, 0.6, 0.4],
};
function padRumble(name) {
  const r = RUMBLE[name];
  if (!r) return;
  const p = getPad();
  const act = p && p.vibrationActuator;
  if (act && act.playEffect) act.playEffect('dual-rumble', { duration: r[0], strongMagnitude: r[1], weakMagnitude: r[2] }).catch(() => {});
}
function pollPad() {
  const p = getPad();
  if (!p) return;
  const b = (i) => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.35));
  const st = {
    L: b(4) || b(6) || b(14), R: b(5) || b(7) || b(15), A: b(0), X: b(2), B: b(1), Y: b(3) || b(12), menu: b(9), view: b(8), down: b(13),
  };
  const down = (k) => st[k] && !padPrev[k], up = (k) => !st[k] && padPrev[k];
  if (down('A') || down('L') || down('R') || down('menu')) sound.init();
  if (game.state !== 'play') {
    if (naming) { if (down('A') || down('menu')) submitName(); }
    else if (down('A') || down('menu')) startGame();
  } else if (paused) {
    if (down('menu') || down('A')) togglePause(false);
  } else {
    if (down('L')) game.flipper('L', true); else if (up('L')) game.flipper('L', false);
    if (down('R')) game.flipper('R', true); else if (up('R')) game.flipper('R', false);
    const pl = st.A || st.down, plPrev = padPrev.A || padPrev.down;
    if (pl && !plPrev) game.plunger(true); else if (!pl && plPrev) game.plunger(false);
    if (down('X')) game.nudge(-1, 0.3);
    if (down('B')) game.nudge(1, 0.3);
    if (down('Y')) game.nudge(0, 1);
    if (down('menu')) togglePause();
    if (down('view')) { view.setCamMode((view.camMode + 1) % 3); refreshButtons(); toast(camNames[view.camMode]); }
  }
  Object.assign(padPrev, st);
}

// ───────────────────────── boucle ─────────────────────────
// vitesse du jeu : toute la physique tourne à 80 % du temps réel (bille plus lisible, trajectoires inchangées)
const PHYS_SPEED = 0.8;
let last = performance.now();
let hudTick = 0;
let fpsOn = false;
// la boucle ne doit jamais s'arrêter : une erreur est journalisée (une fois par message), l'image suivante est quand même demandée
const frameErrors = new Map();
window.__frameErrors = frameErrors;
let lastDraw = 0;
let underT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  // mobile : 30 i/s régulières derrière l'écran titre (inutile d'y chauffer la puce) et quand le
  // téléphone ne tient plus 60 (view.halfRate) ; le temps sauté est rattrapé par la physique (1 kHz)
  view.throttled = view.mobile && (view.halfRate || game.state !== 'play');
  if (view.throttled && now - lastDraw < 25) return;
  lastDraw = now;
  try { frameBody(now); } catch (e) {
    const k = String(e && e.message);
    frameErrors.set(k, (frameErrors.get(k) || 0) + 1);
    if (frameErrors.get(k) === 1) { console.error('image', e); window.__lastStack = e && e.stack; }
  }
}
function frameBody(now) {
  const raw = Math.max(0, (now - last) / 1000);
  const dt = Math.min(0.1, raw);       // la physique (1 kHz) rattrape le temps réel jusqu'à 10 i/s
  last = now;
  pollPad();
  const ts = view.timeScale();
  if (!paused) {
    if (game.state === 'play') world.step(dt * ts * PHYS_SPEED);
    game.update(dt * ts);
  }
  // grondement de la bille
  let sp = 0, ramp = false;
  for (const b of world.balls) { if (b.state === 'play' && b.speed > sp) sp = b.speed; if (b.state === 'ramp') { ramp = true; sp = Math.max(sp, b.ramp.v); } }
  sound.setRoll(paused ? 0 : sp, ramp);
  if (sound.music) {
    // tunnel, cage, gouffre : la musique passe « sous terre » par le timbre ; le vrai morceau des Enfers ne vient
    // que si la bille y reste (avant : une mesure lente de 4 s à chaque passage, le rythme semblait se casser)
    underT = !paused && world.balls.length && world.balls.every((b) => b.state === 'tunnel' || b.state === 'held') ? underT + dt : 0;
    const mstate = game.state !== 'play' ? 'attract' : game.mbActive ? (game.finale ? 'ascension' : 'battle') : underT > 3 ? 'underworld' : 'play';
    sound.music.update({ state: mstate, under: underT > 0.15, gods: game.godDone, level: game.level, slow: !!view.slow });
  }
  dmd.update(dt, idle);
  view.rawDt = paused ? 0 : raw;
  view.update(paused ? 0 : dt * (0.35 + 0.65 * ts), false, paused ? 0 : dt);
  { const cine = view.letterbox(); if (changed('cine', cine)) document.body.classList.toggle('cine', cine); }
  if (++hudTick % 6 === 0) updateHud();
  if (fpsOn && hudTick % 20 === 0) $('fps').textContent = `${Math.round(view.fps || 0)} i/s${view.halfRate ? ' (mode 30)' : ''} · netteté ${7 - (view.qualityLevel || 0)}/7 · détails ${4 - (view.detailLevel || 0)}/4${view.mobile ? ' · mobile' : ''} · ${gpuName()}`;
}
// la carte graphique a redémarré (pilote, mise en veille, carte saturée) : la partie attend au lieu de continuer sans image
view.renderer.domElement.addEventListener('webglcontextlost', () => { togglePause(true); toast('Carte graphique interrompue…'); });
view.renderer.domElement.addEventListener('webglcontextrestored', () => { view.rallumer().catch((e) => console.error('reprise', e)); toast('Affichage rétabli'); });
showTitle();
// démarrage : fusion des objets immobiles, puis compilation des shaders en parallèle (la page reste
// réactive) ; la boucle d'affichage démarre quand tout est prêt (20 s au plus)
(async () => {
  await new Promise((r) => setTimeout(r, 30));
  try { await realisme(view); } catch (e) { console.error('réalisme', e); }
  try { if (!/nofusion/.test(location.search)) view.optimize(); } catch (e) { console.error('fusion', e); }
  try { await view.precompile(); } catch (e) { console.error('précompilation', e); }
  view.uploadFx();
  sound.warm();      // sons et notes préparés en tâche de fond pendant l'écran titre
  window.__bootMs = Math.round(performance.now());
  requestAnimationFrame(frame);
})();
