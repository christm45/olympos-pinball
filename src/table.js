// Plan de la table « OLYMPOS ».
// Repère 2D du plateau : x de 0 (gauche) à 52 (droite), y de 0 (bas, flippers) à 106 (haut).
// Unité ≈ 1 cm. Le couloir de lancement occupe x 47..52.

export const W = 52;
export const L = 106;
export const Y_MIN = -8;      // bas du plateau visible (tablier)
export const PFW = 47;        // largeur du plateau de jeu sans le couloir de lancement
export const R = 1.35;        // rayon de la bille

export const mirror = (x) => PFW - x;
const mp = ([x, y]) => [mirror(x), y];

function arcPts(cx, cy, r, a0, a1, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * (i / n);
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

// Couleurs des dieux (partagées par le rendu, le HUD et l'écran matriciel)
export const GODS = [
  { id: 'zeus',     name: 'ZEUS',     greek: 'ΖΕΥΣ',     color: '#ffd23f', goal: 30, what: 'Bumpers' },
  { id: 'poseidon', name: 'POSÉIDON', greek: 'ΠΟΣΕΙΔΩΝ', color: '#2fd5ff', goal: 3,  what: 'Rampe gauche' },
  { id: 'athena',   name: 'ATHÉNA',   greek: 'ΑΘΗΝΑ',    color: '#b8c8ff', goal: 2,  what: 'Cibles tombantes' },
  { id: 'ares',     name: 'ARÈS',     greek: 'ΑΡΗΣ',     color: '#ff3b2f', goal: 2,  what: 'Cibles centrales' },
  { id: 'apollon',  name: 'APOLLON',  greek: 'ΑΠΟΛΛΩΝ',  color: '#ff9a1f', goal: 3,  what: 'Orbites' },
  { id: 'hermes',   name: 'HERMÈS',   greek: 'ΕΡΜΗΣ',    color: '#5dffa8', goal: 3,  what: 'Rampe droite' },
  { id: 'hades',    name: 'HADÈS',    greek: 'ΑΔΗΣ',     color: '#b45cff', goal: 2,  what: 'Portail des Enfers' },
];
export const GOD = Object.fromEntries(GODS.map((g) => [g.id, g]));

export function buildTable() {
  const walls = [];
  const posts = [];

  // Mur extérieur : côté gauche, arche du sommet, côté droit
  const arc = arcPts(26, 80, 26, Math.PI, 0, 56).slice(1, -1);
  walls.push({ id: 'outer', kind: 'outer', e: 0.22, h: 3.6,
    pts: [[0, Y_MIN + 2], [0, 80], ...arc, [52, 80], [52, Y_MIN + 2]] });

  // Couloir de lancement
  walls.push({ id: 'shooterWall', kind: 'rail', e: 0.25, h: 3.0, pts: [[47, Y_MIN + 2], [47, 71]] });
  walls.push({ id: 'plungerFloor', kind: 'hidden', e: 0.1, h: 0, pts: [[47, 1.5], [52, 1.5]] });
  // Portillons à sens unique (bloquent la bille qui arrive par le haut)
  walls.push({ id: 'gateR', kind: 'gate', e: 0.2, h: 2.2, oneWay: true, pts: [[47, 71], [52, 75.5]] });
  walls.push({ id: 'gateL', kind: 'gate', e: 0.2, h: 2.2, oneWay: true, pts: [[0.2, 81.8], [5.5, 78]] });

  // Couloirs d'orbite
  walls.push({ id: 'orbitGuideL', kind: 'rail', e: 0.3, h: 2.6, pts: [[5.5, 48], [5.5, 78]] });
  walls.push({ id: 'orbitGuideR', kind: 'rail', e: 0.3, h: 2.6, pts: [[41.5, 50], [41.5, 71]] });

  // Séparations couloir de retour / couloir de sortie
  const divL = [[4.5, 28.5], [4.5, 19.5], [12.6, 14.8]];
  walls.push({ id: 'divL', kind: 'marble', e: 0.3, h: 2.4, pts: divL });
  walls.push({ id: 'divR', kind: 'marble', e: 0.3, h: 2.4, pts: divL.map(mp) });
  posts.push({ id: 'postL', x: 4.5, y: 28.5, r: 0.75, e: 0.65 });
  posts.push({ id: 'postR', x: mirror(4.5), y: 28.5, r: 0.75, e: 0.65 });

  // Lance-pierres (slingshots) : face A→C = élastique actif
  const slingL = { id: 'slingL', a: [8.5, 28], b: [8.5, 21.5], c: [12.8, 18.5], side: 1 };
  const slingR = { id: 'slingR', a: mp(slingL.a), b: mp(slingL.b), c: mp(slingL.c), side: -1 };
  for (const s of [slingL, slingR]) {
    walls.push({ id: s.id + 'Body', kind: 'slingBody', e: 0.35, h: 2.4, pts: [s.a, s.b, s.c] });
  }

  // Bouches des rampes (le fond est invisible : la rampe passe au-dessus)
  const mouthL = [[10, 51], [10, 57.5]];
  const mouthL2 = [[15, 51], [15, 57.5]];
  walls.push({ id: 'mouthL1', kind: 'rampWall', god: 'poseidon', e: 0.3, h: 2.2, pts: mouthL });
  walls.push({ id: 'mouthL2', kind: 'rampWall', god: 'poseidon', e: 0.3, h: 2.2, pts: mouthL2 });
  walls.push({ id: 'mouthLb', kind: 'hidden', e: 0.2, h: 0, pts: [[10, 57.5], [12.5, 59.3], [15, 57.5]] });
  walls.push({ id: 'mouthR1', kind: 'rampWall', god: 'hermes', e: 0.3, h: 2.2, pts: mouthL.map(mp) });
  walls.push({ id: 'mouthR2', kind: 'rampWall', god: 'hermes', e: 0.3, h: 2.2, pts: mouthL2.map(mp) });
  walls.push({ id: 'mouthRb', kind: 'hidden', e: 0.2, h: 0, pts: [[37, 57.5], [34.5, 59.3], [32, 57.5]] });

  // Couloirs du haut Ζ Ε Υ Σ
  const laneX = [13, 18.5, 24, 29.5, 35];
  laneX.forEach((x, i) => walls.push({ id: 'laneGuide' + i, kind: 'laneGuide', e: 0.35, h: 2.2, pts: [[x, 88], [x, 94]] }));
  const lanes = [15.75, 21.25, 26.75, 32.25];

  // Portail d'Hadès (trou d'éjection) entouré d'un fer à cheval
  const scoop = { id: 'hades', x: 39.6, y: 41, r: 1.15 };
  const hs = arcPts(scoop.x, scoop.y, 2.9, (-67.5 * Math.PI) / 180, (172.5 * Math.PI) / 180, 14);
  walls.push({ id: 'horseshoe', kind: 'obsidian', e: 0.25, h: 2.4, pts: hs });
  // Déflecteur : la bille qui redescend l'orbite droite est renvoyée vers le centre
  const hsTop = [scoop.x + 2.9 * Math.cos(2.0), scoop.y + 2.9 * Math.sin(2.0)];
  walls.push({ id: 'returnR', kind: 'obsidian', e: 0.25, h: 2.4, pts: [[47, 49], hsTop] });

  // Bumpers de Zeus
  const bumpers = [
    { id: 'b1', x: 17.5, y: 74, r: 2.5 },
    { id: 'b2', x: 29.5, y: 74, r: 2.5 },
    { id: 'b3', x: 23.5, y: 82.5, r: 2.5 },
  ];

  // Flippers
  const flippers = [
    { id: 'L', x: 13.5, y: 13, len: 8.5, r0: 1.1, r1: 0.62, side: 1 },
    { id: 'R', x: mirror(13.5), y: 13, len: 8.5, r0: 1.1, r1: 0.62, side: -1 },
  ];

  // Cibles tombantes d'Athéna (contre le mur gauche, face vers la droite)
  const drops = [
    { id: 'd1', a: [1.6, 31], b: [1.6, 34] },
    { id: 'd2', a: [1.6, 35], b: [1.6, 38] },
    { id: 'd3', a: [1.6, 39], b: [1.6, 42] },
  ];
  // déflecteurs aux deux bouts du banc : une bille qui longe le mur ne se glisse pas derrière les cibles
  walls.push({ id: 'dropGuideLo', kind: 'rail', e: 0.3, h: 2.0, pts: [[0.25, 27.6], [1.62, 31.0]] });
  walls.push({ id: 'dropGuideHi', kind: 'rail', e: 0.3, h: 2.0, pts: [[1.75, 42.2], [0, 44.6]] });


  // Cibles fixes d'Arès (face vers le bas)
  const standups = [19.5, 23.5, 27.5].map((x, i) => ({ id: 's' + (i + 1), a: [x + 1.3, 61], b: [x - 1.3, 61] }));
  // toit invisible derrière les cibles : la bille ne peut pas s'y poser
  // emprise du temple d'Arès derrière les cibles (toit en pente : la bille ne s'y pose pas)
  walls.push({ id: 'aresTemple', kind: 'aresTemple', e: 0.3, h: 2.4, pts: [[18.2, 61.05], [18.2, 65], [23.5, 67.6], [28.8, 65], [28.8, 61.05]] });

  // Spinner d'Apollon dans l'orbite gauche
  const spinner = { id: 'spinner', x0: 0, x1: 5.5, y: 62 };

  // Capteurs (passages)
  const sensors = [
    ...lanes.map((x, i) => ({ id: 'lane' + i, type: 'circle', x, y: 91, r: 1.7 })),
    { id: 'outL', type: 'circle', x: 2.25, y: 22, r: 1.8 },
    { id: 'inL', type: 'circle', x: 6.5, y: 23.5, r: 1.6 },
    { id: 'inR', type: 'circle', x: mirror(6.5), y: 23.5, r: 1.6 },
    { id: 'outR', type: 'circle', x: mirror(2.25), y: 22, r: 1.8 },
    { id: 'orbitL', type: 'rect', x0: 0, x1: 5.5, y0: 66, y1: 68, dir: 1 },
    { id: 'orbitR', type: 'rect', x0: 41.5, x1: 47, y0: 60, y1: 62, dir: 1 },
    { id: 'spinner', type: 'rect', x0: 0, x1: 5.5, y0: 61.4, y1: 62.6, dir: 0 },
    { id: 'shooter', type: 'rect', x0: 47, x1: 52, y0: 62, y1: 66, dir: 1 },
  ];

  // Rampes : courbes 3D (x, y, hauteur de la surface)
  const rampLPts = [
    [12.5, 54.5, 0], [12.5, 60, 1.6], [12.5, 67, 3.6], [12.3, 74, 5.4], [11, 79.5, 6.4],
    [8.2, 82.5, 6.8], [5.2, 81.2, 6.8], [3.4, 76.5, 6.6], [3, 68, 6.0], [3, 56, 5.1],
    [3.1, 46, 4.2], [3.6, 38.5, 3.2], [4.9, 32.5, 1.9], [6.2, 28.2, 0.6], [6.5, 25.8, 0],
  ];
  const ramps = [
    { id: 'rampL', god: 'poseidon', mouth: { x0: 10.3, x1: 14.7, y0: 53.6, y1: 57 }, pts: rampLPts },
    { id: 'rampR', god: 'hermes', mouth: { x0: 32.3, x1: 36.7, y0: 53.6, y1: 57 },
      pts: rampLPts.map(([x, y, h]) => [mirror(x), y, h]) },
  ];

  const plunger = { x: 49.5, y: 1.5 };

  // Tunnel d'Hadès : la bille avalée par le portail remonte (VUK), file dans un tube de verre
  // le long du couloir de lancement, traverse le mont Olympe (caché), descend une spirale
  // dans le coin haut gauche et retombe au-dessus des couloirs ΖΕΥΣ. h = hauteur du centre de la bille.
  const tunnelPts = [
    [scoop.x, scoop.y, -1.2], [scoop.x, scoop.y, 3.5], [scoop.x, scoop.y + 0.3, 8.5], [41.6, 43.2, 11],
    [45.2, 46.5, 11.6], [49.5, 53, 11.6], [49.6, 70, 11.6], [49.6, 88, 11.4], [49.2, 101, 11.2],
    [46.6, 108.6, 10.6], [41.5, 112.8, 9.4], [35, 114.6, 7.6],
    [30, 116, 6.6], [26, 116.4, 6.2], [21, 116, 6.6], [17, 114.6, 7.6],
    [12, 112.6, 8.4],
  ];
  const hiddenFrom = 11, hiddenTo = 15;     // indices des points entre les deux portails
  const SC = [4.4, 104.6], SR = 3.1;        // spirale
  const a0 = Math.atan2(112.6 - SC[1], 12 - SC[0]);
  for (let k = 1; k <= 22; k++) {
    const t = k / 22, a = a0 + t * Math.PI * 3.1;
    tunnelPts.push([SC[0] + Math.cos(a) * SR, SC[1] + Math.sin(a) * SR, 8.4 - t * 4.4]);
  }
  tunnelPts.push([8.4, 97.5, 3.0], [10.2, 92.4, 1.8], [11, 89.6, R]);
  const tunnel = { pts: tunnelPts, hiddenFrom, hiddenTo };

  // Char d'Hélios : rail doré hors de la table. Départ dans l'orbite droite, montée au-dessus du tube d'Hadès,
  // spirale montante à droite (dehors), traversée au-dessus de Zeus et d'Apollon par l'anneau solaire
  // (devant le fronton, qui masquerait tout ce qui passe derrière lui en y 129), spirale descendante à gauche,
  // retour dans l'orbite gauche vers le flipper. h = hauteur du centre de la bille.
  const skyPts = [[44.25, 61, R], [44.25, 70, R + 0.5], [44.4, 80, 3], [45, 88, 7], [46, 95, 11.5], [48, 101, 15],
    [52, 105.5, 17.5], [57, 108.5, 19.5]];
  const helix = (cx, cy, r, a0, a1, h0, h1, n) => { for (let k = 1; k <= n; k++) { const t = k / n, a = a0 + (a1 - a0) * t; skyPts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, h0 + (h1 - h0) * t]); } };
  { const a0 = Math.atan2(108.5 - 117, 57 - 65); skyPts.length--; skyPts.push([57, 108.5, 19.5]); helix(65, 117, 8.5, a0, Math.PI / 2 + Math.PI * 2, 20, 31, 30); }
  skyPts.push([54, 124.4, 31.8], [40, 123.2, 32.8], [26, 122.6, 33.4], [12, 123.2, 32.8], [-1, 124.4, 31.8]);
  helix(-12, 117, 8.5, Math.PI / 2, Math.PI * 3, 31, 17, 26);
  skyPts.push([-19.5, 107.5, 14.6], [-15, 99, 12.2], [-8.5, 92.5, 9.6], [-3.2, 88.4, 7.4], [0.4, 85.4, 5.4],
    [1.9, 82.6, 3.6], [1.9, 80.2, 2.1], [1.9, 77.8, R]);
  const sky = { id: 'helios', pts: skyPts, sun: [26, 122.6, 33.4] };

  // Ailes d'Hermès : looping hors de la table, côté droit, entre les statues d'Hermès et d'Hadès. La bille quitte
  // la rampe d'Hermès dans sa descente (y 66), sort par-dessus la paroi, fait un looping en tire-bouchon et
  // rejoint la rampe plus bas (y 46). h = hauteur du centre de la bille.
  const loopPts = [[44, 66, 7.2], [45, 64, 9], [48, 62, 9.6], [52, 60.5, 9.6], [55.4, 58.6, 9.3], [57.6, 55.4, 9.05]];
  { const yc = 52, hb = 9, r = 5.5, n = 30;
    for (let k = 0; k <= n; k++) { const t = k / n, th = t * Math.PI * 2; loopPts.push([58.5 + 3 * t, yc - r * Math.sin(th), hb + r - r * Math.cos(th)]); } }
  loopPts.push([61.6, 48.6, 9], [59.8, 46.6, 8.7], [55.5, 46.2, 8.2], [50.5, 46.4, 7.3], [46.6, 46.4, 6.2]);
  const hermesLoop = { id: 'hermes', pts: loopPts, sun: [60, 46.5, 20], from: 'rampR', fromXY: [44, 66], joinXY: [43.9, 46], loopIdx: [6, 36] };

  // Aimants : Forge d'Héphaïstos (centre de l'emblème) et Égide d'Athéna (sauvetage des couloirs de sortie)
  const magnets = [
    { id: 'forge', x: 23.5, y: 36, r: 4.4, pull: 1100, grab: 1.1 },
    { id: 'aegisL', x: 2.3, y: 25, r: 3.2, pull: 2600, grab: 1.6, to: [6.5, 26.6] },
    { id: 'aegisR', x: mirror(2.3), y: 25, r: 3.2, pull: 2600, grab: 1.6, to: [mirror(6.5), 26.6] },
  ];
  // Tourbillon de Charybde : disque tournant sous la boucle de la rampe de Poséidon
  // gouffres (galeries souterraines) : ouverts quand ils sont allumés, la bille ressort par un portail en haut
  const portals = [
    { id: 'tartare', god: 'hades', x: 8.5, y: 45, r: 1.35, exit: { x: 37, y: 84, vx: -95, vy: -120 },
      path: [[8.5, 45], [5, 58], [6, 80], [16, 99], [30, 100], [37, 84]] },
    { id: 'hermes', god: 'hermes', x: 33, y: 32, r: 1.35, exit: { x: 11, y: 84, vx: 95, vy: -120 },
      path: [[33, 32], [44, 44], [44, 70], [36, 98], [20, 101], [11, 84]] },
  ];
  // portail magique au cœur du temple d'Arès (la cible centrale s'efface quand il s'ouvre)
  const templePortal = { x: 23.5, y: 62.3, r: 2.7 };
  // kickbacks au bas des couloirs de sortie : renvoient la bille en jeu
  const kickbacks = [
    { id: 'kbL', x: 2.25, y: 13, dir: 1 },
    { id: 'kbR', x: mirror(2.25), y: 13, dir: -1, hop: [37.5, 35] },   // côté droit : catapulte en arc (le haut du couloir est fermé)
  ];
  const disc = { id: 'charybde', x: 8.3, y: 67, r: 2.6, omega: 7, grip: 3.2 };

  return { walls, posts, bumpers, slings: [slingL, slingR], flippers, drops, standups, spinner,
    sensors, ramps, scoop, plunger, lanes, tunnel, sky, hermesLoop, magnets, disc, portals, kickbacks, templePortal };
}
