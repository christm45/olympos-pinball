// Défauts corrigés le 2026-12-30, un contrôle chacun, sur les huit tables (règles et physique seules, sans affichage).
// usage : node tests/regressions.mjs
const magasin = {}; globalThis.localStorage = { getItem: (k) => magasin[k] ?? null, setItem: (k, v) => { magasin[k] = String(v); } };
const { buildTable, GODS, GOD } = await import('../src/table.js');
const { World } = await import('../src/physics.js');
const { Game } = await import('../src/game.js');
const { THEMES, activer } = await import('../src/tables/themes.js');
const { creerJeu } = await import('../src/tables/mondes/regles.js');
let ko = 0; const dit = (ok, quoi) => { if (!ok) ko++; console.log(ok ? 'OK  ' : 'KO  ', quoi); };
const dt = 1 / 120, H = () => ({ sfx() {}, fx() {}, dmd: { show() {}, clearQueue() {} } });

function essais(nom, creer) {
  const { w, g } = creer(), ids = () => GODS.map((q) => q.id);
  const quete = (id) => { for (let i = 0; i < 400 && !g.godDone[id]; i++) g.progress(id, 1); };
  // 1. dernière quête gagnée pendant un multibille : la finale doit attendre son tour, puis faire monter de niveau
  g.start(); const L = ids(); L.slice(0, -1).forEach(quete); g.mbReady = false; g.startMultiball(); const ordinaire = g.finale; quete(L.at(-1));
  dit(!ordinaire && g.ascension && g.mbReady, `${nom} : finale gagnée pendant un multibille, prête`);
  g.endMultiball(); dit(g.level === 1 && g.mbReady && g.ascension, `${nom} : le multibille ordinaire ne la consomme pas`);
  g.startMultiball(); dit(g.finale, `${nom} : la finale se joue`); g.endMultiball(); dit(g.level === 2 && !g.ascension && g.godsCompleted === 0, `${nom} : puis niveau 2`);
  // 2. billes perdues ensemble pendant la finale : la partie n'est pas bloquée sans finale
  ids().forEach(quete); g.startMultiball(); g.endBall(); dit(g.level === 3 && !g.ascension && !g.finale, `${nom} : finale interrompue par la perte des billes`);
  // 3. plateau figé (film) : un pas nul ne change rien, même au contact d'un obstacle mobile
  g.start(); w.balls.length = 0; for (const m of w.mobiles || []) { m.actif = true; const b = w.addBall(m.x + 0.3, m.y, 10, 5); b.state = 'play'; } if (!w.balls.length) w.addBall(23, 50, 10, 5);
  const avant = w.balls.map((b) => [b.x, b.y, b.vx, b.vy].join()); for (let i = 0; i < 20; i++) w.step(0); dit(w.balls.every((b, i) => [b.x, b.y, b.vx, b.vy].join() === avant[i]), `${nom} : pas nul sans effet`);
  w.step(dt); dit(w.balls.every((b) => Number.isFinite(b.x + b.y + b.vx + b.vy)), `${nom} : aucune bille en NaN ensuite`);
  // 4. partie quittée pendant qu'un aimant tient la bille : l'aimant resservira
  for (const m of w.magnets || []) m.held = {}; g.start(); dit((w.magnets || []).every((m) => !m.held), `${nom} : aimants libres au départ`);
  dit(!g.plungerHeld && g.timers.length < 6, `${nom} : lanceur au repos, minuteurs neufs`);
}

const T0 = buildTable(); essais('olympe', () => { const w = new World(T0); return { w, g: new Game(w, T0, H()) }; });
{ // les jackpots des dieux n'effacent plus une Titanomachie déjà gagnée
  const w = new World(T0), g = new Game(w, T0, H()); g.start(); g.mbReady = true; g.startDivineMB(); dit(g.mbReady, 'olympe : Titanomachie conservée pendant le conseil des dieux'); }
for (const th of Object.values(THEMES)) { activer(th); const T = th.plan(); essais(th.id, () => { const w = new World(T); return { w, g: creerJeu(w, T, H(), th) }; }); }

{ // 6. téléphone lent alors que les détails sont déjà au plus bas : la résolution doit baisser à son tour
  const { Governor } = await import('../src/fxbatch.js'), q = new Governor({ onDetail() {}, onPixels() {} }); for (let i = 0; i < 13 * 25; i++) q.tick(1 / 13, 40); dit(q.detail === 4 && q.pixels >= 4, 'qualité : la résolution baisse quand les détails ne suffisent pas'); }
{ // 5. tableau d'honneur : la toute première partie est bien première
  const S = await import('../src/scores.js'); S.loadScores(); magasin['olympos.high'] = '5000'; const r = S.rankOf(5000); S.addScore({ name: 'A', score: 5000 }); dit(r === 0 && S.loadScores().length === 1, 'premier score inscrit une seule fois, au premier rang'); }
console.log(ko ? `${ko} contrôle(s) en échec` : 'tout est bon'); process.exit(ko ? 1 : 0);
