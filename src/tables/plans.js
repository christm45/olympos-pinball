// Plans des tables à thème. Même repère que table.js (x 0..52, y -8..106) et même meuble : arche, couloir de
// lancement, flippers, orbites ; tout l'intérieur change d'une table à l'autre.
import { PFW, L, Y_MIN, mirror } from '../table.js';

const mp = ([x, y]) => [mirror(x), y];
const mir = (pts) => pts.map(([x, y, h]) => (h === undefined ? [mirror(x), y] : [mirror(x), y, h]));
function arcPts(cx, cy, r, a0, a1, n) { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; }

// meuble commun ; guideL / guideR : hauteur du bas des murs d'orbite
function meuble({ guideL = 48, guideR = 50 }) {
  const walls = [], posts = [];
  const wall = (id, kind, pts, o = {}) => walls.push({ id, kind, e: 0.3, h: 2.4, pts, ...o });
  wall('outer', 'outer', [[0, Y_MIN + 2], [0, 80], ...arcPts(26, 80, 26, Math.PI, 0, 56).slice(1, -1), [52, 80], [52, Y_MIN + 2]], { e: 0.22, h: 3.6 });
  wall('shooterWall', 'rail', [[47, Y_MIN + 2], [47, 71]], { e: 0.25, h: 3 });
  wall('plungerFloor', 'hidden', [[47, 1.5], [52, 1.5]], { e: 0.1, h: 0 });
  wall('gateR', 'gate', [[47, 71], [52, 75.5]], { e: 0.2, oneWay: true });
  wall('gateL', 'gate', [[0.2, 81.8], [5.5, 78]], { e: 0.2, oneWay: true });
  wall('orbitGuideL', 'rail', [[5.5, guideL], [5.5, 78]], { h: 2.6 });
  wall('orbitGuideR', 'rail', [[41.5, guideR], [41.5, 71]], { h: 2.6 });
  const div = [[4.5, 28.5], [4.5, 19.5], [12.6, 14.8]];
  wall('divL', 'guide', div); wall('divR', 'guide', div.map(mp));
  posts.push({ id: 'postL', x: 4.5, y: 28.5, r: 0.75, e: 0.65 }, { id: 'postR', x: mirror(4.5), y: 28.5, r: 0.75, e: 0.65 });
  const sl = { id: 'slingL', a: [8.5, 28], b: [8.5, 21.5], c: [12.8, 18.5], side: 1 };
  const sr = { id: 'slingR', a: mp(sl.a), b: mp(sl.b), c: mp(sl.c), side: -1 };
  for (const s of [sl, sr]) wall(s.id + 'Body', 'slingBody', [s.a, s.b, s.c], { e: 0.35 });
  const flippers = [
    { id: 'L', x: 13.5, y: 13, len: 8.5, r0: 1.1, r1: 0.62, side: 1 },
    { id: 'R', x: mirror(13.5), y: 13, len: 8.5, r0: 1.1, r1: 0.62, side: -1 },
  ];
  const sensors = [
    { id: 'outL', type: 'circle', x: 2.25, y: 22, r: 1.8 }, { id: 'inL', type: 'circle', x: 6.5, y: 23.5, r: 1.6 },
    { id: 'inR', type: 'circle', x: mirror(6.5), y: 23.5, r: 1.6 }, { id: 'outR', type: 'circle', x: mirror(2.25), y: 22, r: 1.8 },
    { id: 'orbitL', type: 'rect', x0: 0, x1: 5.5, y0: 66, y1: 68, dir: 1 }, { id: 'orbitR', type: 'rect', x0: 41.5, x1: 47, y0: 60, y1: 62, dir: 1 },
    { id: 'shooter', type: 'rect', x0: 47, x1: 52, y0: 62, y1: 66, dir: 1 },
  ];
  const kickbacks = [{ id: 'kbL', x: 2.25, y: 13, dir: 1 }, { id: 'kbR', x: mirror(2.25), y: 13, dir: -1, hop: [37.5, 35] }];
  // failJitter : une rampe ratée rend la bille un peu de travers (sinon elle peut tourner en rond indéfiniment)
  return { failJitter: 90, walls, wall, posts, slings: [sl, sr], flippers, sensors, kickbacks, plunger: { x: 49.5, y: 1.5 }, drops: [], standups: [], bumpers: [], ramps: [], portals: [], magnets: [] };
}
// couloirs du haut : n passages entre n + 1 guides
function couloirs(T, xs, y = 91) {
  xs.forEach((x, i) => T.wall('laneGuide' + i, 'laneGuide', [[x, y - 3], [x, y + 3]], { e: 0.35, h: 2.2 }));
  T.lanes = xs.slice(1).map((x, i) => (x + xs[i]) / 2);
  T.lanes.forEach((x, i) => T.sensors.push({ id: 'lane' + i, type: 'circle', x, y, r: 1.7 }));
}
const bouche = (T, id, x, y) => {     // deux joues de verre et un fond en pointe autour d'une entrée de rampe
  T.wall(id + '1', 'rampWall', [[x - 2.5, y - 3.5], [x - 2.5, y + 3]], { h: 2.2, god: id });
  T.wall(id + '2', 'rampWall', [[x + 2.5, y - 3.5], [x + 2.5, y + 3]], { h: 2.2, god: id });
  return { x0: x - 2.2, x1: x + 2.2, y0: y - 0.9, y1: y + 2.5 };
};
const RETOUR_G = [[3, 56, 5.1], [3.1, 46, 4.2], [3.6, 38.5, 3.2], [4.9, 32.5, 1.9], [6.2, 28.2, 0.6], [6.5, 25.8, 0]];

// ═════════ TURBO MESA : piste centrale, garage à gauche, barrage de cibles, vibreurs à droite ═════════
export function planMesa() {
  const T = meuble({ guideL: 50, guideR: 48 });
  // garage (trou) à gauche ; la bille qui redescend l'orbite gauche est renvoyée vers le centre
  T.scoop = { id: 'garage', x: mirror(39.6), y: 41, r: 1.15, kick: [60, -150], bruit: 20 };
  const fer = arcPts(39.6, 41, 2.9, (-67.5 * Math.PI) / 180, (172.5 * Math.PI) / 180, 14);
  T.wall('garage', 'guide', mir(fer), { e: 0.25 });
  T.wall('retourG', 'guide', mir([[47, 49], [39.6 + 2.9 * Math.cos(2), 41 + 2.9 * Math.sin(2)]]), { e: 0.25 });
  // tremplin central : monte, vire à gauche au-dessus des pneus et rentre par la gauche
  const mC = bouche(T, 'rampA', 23.5, 51.5);
  T.ramps.push({ id: 'rampA', god: 'rampA', mouth: mC, pts: [[23.5, 51.5, 0], [23.5, 57, 1.6], [23.5, 64, 3.8], [22.4, 71, 5.6], [18.8, 76.6, 6.6], [13.4, 78.6, 6.9], [8.2, 76, 6.7], [4.6, 70, 6.2], [3.1, 63, 5.7], ...RETOUR_G] });
  // canyon : rampe droite, retour à droite
  const mR = bouche(T, 'rampB', 34.5, 54.5);
  T.wall('fondB', 'hidden', [[32, 57.5], [34.5, 59.3], [37, 57.5]], { h: 0 });
  T.ramps.push({ id: 'rampB', god: 'rampB', mouth: mR, pts: mir([[12.5, 54.5, 0], [12.5, 60, 1.6], [12.5, 67, 3.6], [12.3, 74, 5.4], [11, 79.5, 6.4], [8.2, 82.5, 6.8], [5.2, 81.2, 6.8], [3.4, 76.5, 6.6], [3, 68, 6], ...RETOUR_G]) });
  // barrage : 4 cibles tombantes en biais ; toit en pente derrière (rien ne s'y pose)
  const A = [9.4, 51.2], B = [20.6, 54.2], at = (k, d = 0) => [A[0] + (B[0] - A[0]) * k - d * 0.259, A[1] + (B[1] - A[1]) * k + d * 0.966];
  for (let i = 0; i < 4; i++) T.drops.push({ id: 'd' + (i + 1), a: at(i / 4 + 0.012), b: at((i + 1) / 4 - 0.012) });
  T.wall('barrageToit', 'roof', [at(0, -0.3), at(0, 3.4), [23.5, 60.6], [26, 54.5]], { h: 2.4 });
  T.wall('barrageFond', 'hidden', [at(0, 1), at(1, 1)], { h: 0 });
  // vibreurs : 3 cibles fixes contre le mur droit
  [32.5, 36.5, 40.5].forEach((y, i) => T.standups.push({ id: 's' + (i + 1), a: [45.4, y - 1.3], b: [45.4, y + 1.3], e: 0.2 }));
  T.wall('vibBas', 'rail', [[46.75, 27.6], [45.38, 30.9]], { h: 2 }); T.wall('vibHaut', 'rail', [[45.25, 42.1], [47, 44.6]], { h: 2 });
  // la barrière du garage rabat beaucoup de billes vers la sortie gauche (54 à 61 % des pertes) : un déflecteur en
  // écarte une partie, et le kickback gauche, qui saute par-dessus, se rallume seul 7 s après usage
  T.kickbacks[0].hop = [6.5, 25.5]; T.kickbacks[1].hop = [40.5, 25.5]; T.relance = { kbL: 7 };
  T.wall('retenueG', 'rail', [[0.2, 39.5], [1.75, 31.2], [0.25, 27.6]], { h: 2, e: 0.2 });
  T.bumpers = [{ id: 'b1', x: 29.4, y: 66.8, r: 2.4 }, { id: 'b2', x: 29, y: 77.5, r: 2.5 }, { id: 'b3', x: 21.5, y: 84, r: 2.5 }];
  couloirs(T, [15, 21, 27, 33]);
  T.spinner = { id: 'spinner', x0: 41.5, x1: 47, y: 54 };
  T.sensors.push({ id: 'spinner', type: 'rect', x0: 41.5, x1: 47, y0: 53.4, y1: 54.6, dir: 0 });
  return T;
}

// ═════════ MINUIT AU GRENIER : malle au centre, rampes qui se croisent, manège tournant, deux rangées de cubes ═════════
export function planGrenier() {
  const T = meuble({ guideL: 48, guideR: 48 });
  // déflecteurs sous les cubes : plus longs, deux billes s'y calaient ; les sauveteurs se rallument donc seuls
  T.kickbacks[0].hop = [6.5, 25.5]; T.kickbacks[1].hop = [40.5, 25.5]; T.relance = { kbL: 90, kbR: 90 };
  // la malle aux jouets, au centre ; toit en pente jusqu'aux rampes
  T.scoop = { id: 'malle', x: 23.5, y: 61.6, r: 1.25, kick: [90, -110], alterne: true, bruit: 20 };
  T.wall('malle', 'chest', [[20.6, 57.6], [20.6, 64], [26.4, 64], [26.4, 57.6]]);
  T.wall('toit', 'hidden', [[10, 57.5], [12.5, 59.6], [23.5, 67.8], [34.5, 59.6], [37, 57.5]], { h: 0 });
  const mL = bouche(T, 'rampA', 12.5, 54.5), mR = bouche(T, 'rampB', 34.5, 54.5);
  // les deux rampes se croisent en haut, l'une passe au-dessus de l'autre
  T.ramps.push({ id: 'rampA', god: 'rampA', mouth: mL, pts: [[12.5, 54.5, 0], [12.5, 60, 1.6], [12.8, 67, 3.6], [14.8, 74.4, 5.6], [19.6, 79.4, 6.7], [26.4, 80.8, 7], [33.4, 79.6, 6.9], [39.4, 75.4, 6.6], [42.9, 68, 6.1], ...mir(RETOUR_G)] });
  T.ramps.push({ id: 'rampB', god: 'rampB', mouth: mR, pts: [[34.5, 54.5, 0], [34.5, 60, 1.8], [34.2, 67, 4.2], [32.2, 74.4, 7.3], [27.4, 79.4, 9.9], [20.6, 81.6, 10.8], [13.6, 80.6, 10.6], [7.6, 76, 9.4], [4.1, 68, 7.6], ...RETOUR_G] });
  // jambages entre la malle et les rampes : 4 cibles fixes
  // (tournées un rien vers l'extérieur : à plat, elles renvoyaient la bille entre les palettes)
  [[15.3, 17.7, -1], [18, 20.4, -1], [26.6, 29, 1], [29.3, 31.7, 1]].forEach(([a, b, s], i) => T.standups.push({ id: 's' + (i + 1), a: [b, 57.4 - s * 0.2], b: [a, 57.4 + s * 0.2] }));
  // cubes alphabet : 3 à gauche, 3 à droite
  const cubes = [[31, 34], [35, 38], [39, 42]];
  cubes.forEach(([a, b], i) => T.drops.push({ id: 'd' + (i + 1), a: [1.6, a], b: [1.6, b] }));
  cubes.forEach(([a, b], i) => T.drops.push({ id: 'd' + (i + 4), a: [mirror(1.6), a], b: [mirror(1.6), b] }));
  for (const [n, f] of [['G', (p) => p], ['D', mir]]) { T.wall('cubeBas' + n, 'rail', f([[0.25, 28], [1.85, 31.1], [1.62, 31.1]]), { h: 2 }); T.wall('cubeHaut' + n, 'rail', f([[1.75, 42.2], [0, 44.6]]), { h: 2 }); }
  T.bumpers = [{ id: 'b1', x: 15.6, y: 73, r: 2.3 }, { id: 'b2', x: 31.4, y: 73, r: 2.3 }, { id: 'b3', x: 19.6, y: 84, r: 2.3 }, { id: 'b4', x: 27.4, y: 84, r: 2.3 }];
  couloirs(T, [13, 18.5, 24, 29.5, 35]);
  T.disc = { id: 'manege', x: 23.5, y: 39, r: 3.6, omega: 5, grip: 1.7 };
  T.spinner = { id: 'spinner', x0: 0, x1: 5.5, y: 58 };
  T.sensors.push({ id: 'spinner', type: 'rect', x0: 0, x1: 5.5, y0: 57.4, y1: 58.6, dir: 0 });
  return T;
}

// ───────── outils des mondes ─────────
const legers = (T) => { T.kickbacks[0].hop = [6.5, 25.5]; T.kickbacks[1].hop = [40.5, 25.5]; };
const murDroit = (T, n = 's') => { [32.5, 36.5, 40.5].forEach((y, i) => T.standups.push({ id: n + (i + 1), a: [45.4, y - 1.3], b: [45.4, y + 1.3], e: 0.2 })); T.wall('murBas', 'rail', [[46.75, 27.6], [45.38, 30.9]], { h: 2 }); T.wall('murHaut', 'rail', [[45.25, 42.1], [47, 44.6]], { h: 2 }); };
const PAN = [[31, 34], [35, 38], [39, 42]];
const murGauche = (T, k0 = 1) => { PAN.forEach(([a, b], i) => T.drops.push({ id: 'd' + (i + k0), a: [1.6, a], b: [1.6, b] })); T.wall('panBasG', 'rail', [[0.25, 28], [1.85, 31.1], [1.62, 31.1]], { h: 2 }); T.wall('panHautG', 'rail', [[1.75, 42.2], [0, 44.6]], { h: 2 }); };
const spinner = (T, cote, y) => { const x0 = cote < 0 ? 0 : 41.5, x1 = cote < 0 ? 5.5 : 47; T.spinner = { id: 'spinner', x0, x1, y }; T.sensors.push({ id: 'spinner', type: 'rect', x0, x1, y0: y - 0.6, y1: y + 0.6, dir: 0 }); };
// hélice de rail : n tours autour de (cx, cy)
const spirale = (cx, cy, r, h0, h1, a0, tours, pas = 8) => Array.from({ length: Math.round(tours * pas) + 1 }, (_, i) => { const u = i / (tours * pas), a = a0 + u * tours * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, h0 + (h1 - h0) * u]; });

// ═════════ LA FERME : le moulin garde la grange, les moutons se promènent dans le pré du haut ═════════
export function planFerme() {
  const T = meuble({ guideL: 50, guideR: 50 }); legers(T); T.relance = { kbL: 20, kbR: 20 };
  const mA = bouche(T, 'rampA', 10.6, 57), mB = bouche(T, 'rampB', 36.4, 57);
  T.ramps.push({ id: 'rampA', god: 'rampA', mouth: mA, pts: [[10.6, 57, 0], [10.6, 62, 1.6], [10.6, 68, 3.6], [10.6, 74.5, 5.4], [9.6, 79.8, 6.4], [7.4, 82.3, 6.8], [4.9, 80.8, 6.8], [3.3, 76, 6.6], [3, 68, 6], ...RETOUR_G] });
  T.ramps.push({ id: 'rampB', god: 'rampB', mouth: mB, pts: mir([[10.6, 57, 0], [10.6, 62, 1.6], [10.6, 68, 3.6], [10.6, 74.5, 5.4], [9.6, 79.8, 6.4], [7.4, 82.3, 6.8], [4.9, 80.8, 6.8], [3.3, 76, 6.6], [3, 68, 6], ...RETOUR_G]) });
  T.wall('fondA', 'hidden', [[5.5, 65.5], [10.6, 61.5], [13.1, 60]], { h: 0 }); T.wall('fondB', 'hidden', [[33.9, 60], [36.4, 61.5], [41.5, 65.5]], { h: 0 });
  // la grange, derrière les ailes du moulin : il faut passer entre deux pales
  T.scoop = { id: 'grange', x: 23.5, y: 70.4, r: 1.3, saut: true };      // la bille ressort par-dessus le moulin
  T.wall('grange', 'chest', [[20.7, 67.4], [20.7, 72.8], [26.3, 72.8], [26.3, 67.4]]); T.wall('grangeToit', 'hidden', [[20.4, 72.4], [23.5, 77.6], [26.6, 72.4]], { h: 0 });
  T.helices = [{ id: 'moulin', x: 23.5, y: 57.5, r: 4.6, n: 4, omega: 1.05, moyeu: 1.15 }];
  // le troupeau : quatre moutons en promenade
  T.mobiles = [0, 1, 2, 3].map((i) => ({ id: 'mouton' + (i + 1), genre: 'bumper', coup: 120, r: 1.35, e: 0.4, t0: i * 9, traj: (t) => { const a = (t / 36) * Math.PI * 2; return [23.5 + Math.cos(a) * 9.6 + Math.sin(a * 3) * 0.6, 80.4 + Math.sin(a) * 4]; } }));
  murDroit(T); murGauche(T);
  T.portals = [{ id: 'terrier', x: 33.6, y: 45.4, r: 1.5, exit: { x: 13, y: 86.5, vx: 90, vy: -60 }, path: [[33.6, 45.4], [44, 55], [40, 80], [26, 96], [13, 86.5]] }];
  couloirs(T, [14.5, 20.5, 26.5, 32.5]); spinner(T, -1, 58);
  // toboggan du silo : le fenil de droite mène à une spirale, puis passe derrière la ferme
  T.rails = [{ id: 'rail', from: 'rampB', fromXY: [39.6, 82.3, 6.8], v: [58, 92], sun: [60, 84, 19], pts: [[39.6, 82.3, 6.8], [45, 87, 9], [52, 90, 13], ...spirale(63, 80, 7, 20, 6, 2.2, 2.25), [65, 95, 9], [58, 106, 15], [44, 111, 21], [26, 112, 23], [8, 111, 20], [-6, 102, 15], [-11, 86, 11], [-10, 70, 14], [-12, 54, 9], [-9, 40, 8], [-1, 31.5, 6], [4.8, 29.4, 3], [6.4, 26.6, 0.5], [6.5, 25.6, 0]] }];
  return T;
}

// ═════════ LE ZOO : l'éléphant attrape la bille et la lance au troisième flipper, qui vise la gueule du crocodile ═════════
export function planZoo() {
  const T = meuble({ guideL: 50, guideR: 62 }); legers(T); T.relance = { kbL: 9, kbR: 9 };
  T.scoop = { id: 'taniere', x: mirror(39.6), y: 41, r: 1.15, kick: [60, -150], bruit: 20 };
  T.wall('taniere', 'guide', mir(arcPts(39.6, 41, 2.9, (-67.5 * Math.PI) / 180, (172.5 * Math.PI) / 180, 14)), { e: 0.25 });
  T.wall('retourG', 'guide', mir([[47, 49], [39.6 + 2.9 * Math.cos(2), 41 + 2.9 * Math.sin(2)]]), { e: 0.25 });
  T.wall('retenueG', 'rail', [[0.2, 39.5], [1.75, 31.2], [0.25, 27.6]], { h: 2, e: 0.2 });
  // troisième flipper, à mi-hauteur contre l'orbite droite
  T.flippers.push({ id: 'R2', x: 40.2, y: 56, len: 6.6, r0: 0.95, r1: 0.55, side: -1 }); T.wall('socleHaut', 'guide', [[41.5, 62], [41.5, 55], [40.6, 54.2]], { e: 0.3 });
  const mA = bouche(T, 'rampA', 16.4, 58), mB = bouche(T, 'rampB', 30.4, 65);
  T.ramps.push({ id: 'rampA', god: 'rampA', mouth: mA, pts: [[16.4, 58, 0], [16.4, 63, 1.6], [16.6, 69, 3.7], [18.4, 75, 5.7], [22.6, 79.4, 6.7], [28.6, 81, 7], [35, 79.6, 6.9], [40.2, 75.2, 6.6], [43, 68, 6.1], ...mir(RETOUR_G)] });
  T.ramps.push({ id: 'rampB', god: 'rampB', mouth: mB, pts: [[30.4, 65, 0], [30.4, 69, 1.7], [30, 74, 4.4], [27.4, 79.6, 7.6], [22, 83, 9.9], [15.6, 83, 10.6], [9.4, 79.6, 10.2], [5.2, 74, 8.8], [3.3, 66, 7], ...RETOUR_G] });
  T.wall('fondB', 'hidden', [[27.9, 69.8], [32.9, 68]], { h: 0 });
  // enclos de l'éléphant : trois barrières sous ses pieds, sa trompe pend devant
  [[19.2, 21.8], [22.1, 24.7], [25, 27.6]].forEach(([a, b], i) => T.drops.push({ id: 'd' + (i + 1), a: [a, 60.6], b: [b, 60.6] }));
  T.wall('enclos', 'roof', [[18.9, 61], [13.9, 61], [16.4, 66], [22.6, 71.6], [27.9, 69.8]], { h: 2.4 });
  T.wall('enclosFond', 'hidden', [[18.9, 62], [27.9, 62]], { h: 0 });
  T.prises = [{ id: 'trompe', x: 23.4, y: 48, r: 1.7 }, { id: 'croco', x: 8.2, y: 64.6, r: 1.5 }];
  // mâchoires du crocodile sur la glissière gauche ; la mâchoire du bas laisse ressortir la bille
  T.wall('machoireBas', 'guide', [[5.5, 62.2], [10.2, 59.8]], { e: 0.2 }); T.wall('machoireHaut', 'guide', [[5.5, 69.6], [10.4, 67.8]], { e: 0.2 });
  murDroit(T);
  T.bumpers = [{ id: 'b1', x: 36.2, y: 73, r: 2.2 }, { id: 'b2', x: 12.4, y: 78, r: 2.2 }, { id: 'b3', x: 22, y: 78.4, r: 2.2 }];
  couloirs(T, [13, 18.5, 24, 29.5, 35]); spinner(T, 1, 66);
  // le python : rail vert qui ondule à gauche de la table, fait un looping et revient par la droite
  T.rails = [{ id: 'rail', from: 'rampB', fromXY: [9.4, 79.6, 10.2], v: [58, 92], sun: [-12, 57, 21], pts: [[9.4, 79.6, 10.2], [3, 82, 11], [-5, 84, 11], [-11, 78, 9], [-11.5, 69, 7], [-11.5, 60, 7.2], [-11.8, 53.6, 11], [-12.2, 53, 17], [-12.6, 60, 21], [-13, 67, 17], [-13.4, 65, 10], [-13.6, 56, 6.5], [-15, 44, 8], [-19, 40, 10], [-23, 48, 12], [-20, 62, 9], [-23, 76, 12], [-18, 92, 17], [-6, 106, 21], [12, 112, 23], [30, 111, 19], [48, 110, 23], [60, 100, 17], [64, 86, 11], [59, 72, 14], [63, 58, 10], [58, 44, 10], [50, 34, 7], [43, 30, 3.2], [40.7, 27, 0.5], [40.5, 25.6, 0]] }];
  return T;
}

// ═════════ CAP CORAIL : le canon de la plage tire sur le galion qui croise au large ; la marée pousse la bille ═════════
export function planCaraibes() {
  const T = meuble({ guideL: 53, guideR: 50 }); legers(T); T.relance = { kbL: 12, kbR: 12 };
  T.scoop = { id: 'coffre', x: 39.6, y: 41, r: 1.15, kick: [-60, -150], bruit: 20 };
  T.wall('coffre', 'guide', arcPts(39.6, 41, 2.9, (-67.5 * Math.PI) / 180, (172.5 * Math.PI) / 180, 14), { e: 0.25 });
  T.wall('retourD', 'guide', [[47, 49], [39.6 + 2.9 * Math.cos(2), 41 + 2.9 * Math.sin(2)]], { e: 0.25 });
  T.wall('retenueD', 'rail', [[46.8, 39.5], [45.25, 31.2], [46.75, 27.6]], { h: 2, e: 0.2 });
  const mA = bouche(T, 'rampA', 27.2, 55), mB = bouche(T, 'rampB', 35.2, 57);
  T.ramps.push({ id: 'rampA', god: 'rampA', mouth: mA, pts: [[27.2, 55, 0], [27.2, 60.5, 1.8], [27.2, 67, 4.4], [26, 74, 7.4], [22, 79.6, 9.6], [15.6, 82, 10.4], [9.2, 80, 10], [5, 74.4, 8.8], [3.3, 66, 7], ...RETOUR_G] });
  T.ramps.push({ id: 'rampB', god: 'rampB', mouth: mB, pts: mir([[11.8, 57, 0], [11.8, 62, 1.6], [11.8, 68, 3.6], [11.7, 74.5, 5.4], [10.6, 79.8, 6.4], [8.1, 82.5, 6.8], [5.2, 81.2, 6.8], [3.4, 76.5, 6.6], [3, 68, 6], ...RETOUR_G]) });
  T.wall('fondB', 'hidden', [[32.7, 60], [35.2, 62], [37.7, 60]], { h: 0 });
  // l'îlot aux coquillages, adossé au ponton du galion
  [[15.6, 18.2], [18.6, 21.2], [21.6, 24.2]].forEach(([a, b], i) => T.standups.push({ id: 's' + (i + 1), a: [a, 57.6 - i * 0.35], b: [b, 57.4 - i * 0.35], e: 0.25 }));
  T.wall('ilot', 'roof', [[15.2, 57.7], [15.8, 60.2], [25.6, 65.4], [29.7, 58]], { h: 2 }); T.wall('ilotFond', 'hidden', [[15.3, 58.9], [24.7, 57.9]], { h: 0 });
  T.prises = [{ id: 'canon', x: 8.6, y: 46.5, r: 1.8 }];
  // le galion : proue, mât et poupe avancent ensemble
  const cap = (t) => 16.2 + 7 * Math.sin(t * 0.55), tangage = (t) => 73 + Math.sin(t * 1.1) * 0.5;
  T.mobiles = [-2.6, 0, 2.6].map((d, i) => ({ id: 'galion' + i, r: i === 1 ? 1.75 : 1.3, e: 0.45, traj: (t) => [cap(t) + d, tangage(t)] }));
  // la marée : pousse vers la gauche puis vers la droite (sens et force réglés par le jeu)
  T.zones = [{ id: 'maree', genre: 'courant', x0: 6, x1: 41, y0: 64, y1: 88, ax: 0, ay: 0 }];
  murGauche(T); T.disc = { id: 'tourbillon', x: 23.5, y: 41, r: 3.8, omega: 6, grip: 1.9 };
  T.bumpers = [{ id: 'b1', x: 33.6, y: 74, r: 2.3 }, { id: 'b2', x: 29, y: 82.4, r: 2.3 }, { id: 'b3', x: 36.6, y: 83, r: 2 }];
  couloirs(T, [12.5, 18, 23.5, 29, 34.5]); spinner(T, -1, 60);
  // le volcan : la vague de droite grimpe en spirale jusqu'au cratère, puis plonge dans le lagon
  T.rails = [{ id: 'rail', from: 'rampB', fromXY: [38.9, 82.5, 6.8], v: [58, 96], sun: [68, 75, 27], pts: [[38.9, 82.5, 6.8], [45, 87, 8], [53, 90, 8], [62, 91, 8], ...spirale(68, 75, 12, 9, 22, 1.7, -1.25), [70, 76, 27], [64, 74, 26], [58, 82, 17], [56, 94, 7], [48, 106, 3], [38, 110, 7], [28, 109, 2.6], [17, 110, 8], [6, 108, 3], [-6, 100, 6], [-12, 86, 10], [-10, 70, 6], [-13, 55, 10], [-9, 40, 7], [-1, 31.5, 6], [4.8, 29.4, 3], [6.4, 26.6, 0.5], [6.5, 25.6, 0]] }];
  return T;
}

// ═════════ STATION COMÈTE : pesanteur réduite, planète qui attire la bille, astéroïdes en orbite, petite table lunaire ═════════
export function planEspace() {
  const T = meuble({ guideL: 48, guideR: 48 }); legers(T); T.relance = { kbL: 14, kbR: 14 };
  const mA = bouche(T, 'rampA', 35.6, 54.5), mB = bouche(T, 'rampB', 11.4, 54.5);
  const bord = [[11.4, 54.5, 0], [11.4, 60, 1.6], [11.4, 67, 3.6], [11.3, 74, 5.4], [10.4, 79.5, 6.4], [8.2, 82.5, 6.8], [5.2, 81.2, 6.8], [3.4, 76.5, 6.6], [3, 68, 6], ...RETOUR_G];
  T.ramps.push({ id: 'rampA', god: 'rampA', mouth: mA, pts: mir(bord) }); T.ramps.push({ id: 'rampB', god: 'rampB', mouth: mB, pts: bord });
  // le sas, au centre, entre deux paires d'antennes
  T.scoop = { id: 'sas', x: 23.5, y: 58.6, r: 1.3, kick: [-104, -90], bruit: 14, alterne: true };
  T.wall('sas', 'chest', [[20.6, 55], [20.6, 61], [26.4, 61], [26.4, 55]]);
  [[15.4, 17.6], [18, 20.2]].forEach(([a, b], i) => { T.standups.push({ id: 's' + (i + 1), a: [b, 55.4 - i * 0.3], b: [a, 55.7 - i * 0.3] }); });
  [[26.8, 29], [29.4, 31.6]].forEach(([a, b], i) => { T.standups.push({ id: 's' + (i + 3), a: [b, 55.7 - (1 - i) * 0.3], b: [a, 55.4 - (1 - i) * 0.3] }); });
  T.wall('toit', 'hidden', [[8.9, 57.5], [11.4, 59.6], [23.5, 65.6], [35.6, 59.6], [38.1, 57.5]], { h: 0 });
  murGauche(T); PAN.forEach(([a, b], i) => T.drops.push({ id: 'd' + (i + 4), a: [mirror(1.6), a], b: [mirror(1.6), b] })); T.wall('panBasD', 'rail', mir([[0.25, 28], [1.85, 31.1], [1.62, 31.1]]), { h: 2 }); T.wall('panHautD', 'rail', mir([[1.75, 42.2], [0, 44.6]]), { h: 2 });
  T.portals = [{ id: 'ver', x: 34.6, y: 43.6, r: 1.5, exit: { x: 12.6, y: 86, vx: 95, vy: -50 }, path: [[34.6, 43.6], [44, 55], [40, 80], [26, 96], [12.6, 86]] }];
  // la planète et sa ceinture
  T.bumpers = [{ id: 'b1', x: 23.5, y: 75, r: 2.7 }];
  T.mobiles = [0, 1, 2, 3, 4].map((i) => ({ id: 'ast' + (i + 1), genre: 'bumper', coup: 100, r: 1.05, e: 0.5, t0: (i * 17) / 5, traj: (t) => { const a = (t / 17) * Math.PI * 2; return [23.5 + Math.cos(a) * 8.3, 75 + Math.sin(a) * 7.4]; } }));
  T.zones = [{ genre: 'legere', x0: 5.5, x1: 41.5, y0: 62, y1: 88, g: 0.5, frein: 0.1 }, { id: 'puits', genre: 'puits', x: 23.5, y: 75, r: 12, force: 170 }];
  couloirs(T, [12, 18, 24, 30, 36]); spinner(T, 1, 54);
  // la Lune : petite table séparée, à droite, avec ses deux flippers et trois cratères
  const lx = 80, m2 = ([x, y]) => [2 * lx - x, y], bordL = [[69.4, 42], [66, 45], ...arcPts(lx, 66, 14, Math.PI, Math.PI / 2, 12)];
  T.mini = { x0: 64, x1: 96, y0: 36, y1: 82, bas: 34, entree: [80, 74], nom: 'lune' };
  T.wall('luneG', 'lune', bordL, { e: 0.4 }); T.wall('luneD', 'lune', bordL.map(m2), { e: 0.4 });
  T.flippers.push({ id: 'L3', x: 71.2, y: 42.6, len: 7.2, r0: 1, r1: 0.58, side: 1 }, { id: 'R3', x: 88.8, y: 42.6, len: 7.2, r0: 1, r1: 0.58, side: -1 });
  T.mobiles.push(...[[73.6, 62], [86.4, 62], [80, 70]].map(([x, y], i) => ({ id: 'cratere' + (i + 1), genre: 'bumper', coup: 110, r: 1.9, e: 0.5, traj: (t) => [x, y + Math.sin(t * 0.7 + i * 2) * (i === 2 ? 0 : 1.6)] })));
  T.zones.push({ genre: 'legere', x0: 64, x1: 96, y0: 30, y1: 84, g: 0.42, frein: 0.12 });
  // rail d'hyperespace : de la catapulte à la Lune ; et la fusée de retour
  T.rails = [{ id: 'rail', from: 'rampA', fromXY: [38.8, 82.5, 6.8], v: [60, 100], sun: [66, 104, 22], pts: [[38.8, 82.5, 6.8], [44, 87, 10], [50, 95, 15], ...spirale(64, 104, 8, 18, 24, 3.4, -1.5), [76, 100, 21], [84, 92, 15], [84, 84, 9], [82, 78, 4], [80, 74.4, 0]] }];
  return T;
}

// ═════════ NUIT FORAINE : autos tamponneuses, grande roue, coup de marteau, deux grands rails ═════════
export function planFete() {
  const T = meuble({ guideL: 50, guideR: 50 }); legers(T); T.relance = { kbL: 12, kbR: 12 };
  T.scoop = { id: 'fantome', x: 39.6, y: 41, r: 1.15, kick: [-60, -150], bruit: 20 };
  T.wall('fantome', 'guide', arcPts(39.6, 41, 2.9, (-67.5 * Math.PI) / 180, (172.5 * Math.PI) / 180, 14), { e: 0.25 });
  T.wall('retourD', 'guide', [[47, 49], [39.6 + 2.9 * Math.cos(2), 41 + 2.9 * Math.sin(2)]], { e: 0.25 }); T.wall('retenueD', 'rail', [[46.8, 39.5], [45.25, 31.2], [46.75, 27.6]], { h: 2, e: 0.2 });
  const mA = bouche(T, 'rampA', 14, 55), mB = bouche(T, 'rampB', 32, 55);
  T.ramps.push({ id: 'rampA', god: 'rampA', mouth: mA, pts: [[14, 55, 0], [14, 60.5, 1.7], [13.8, 67, 4], [12.6, 74, 6.2], [10.2, 79.4, 7.4], [7.2, 80.8, 7.8], [4.6, 77.6, 7.6], [3.3, 70, 6.8], [3, 64, 6], ...RETOUR_G] });
  T.ramps.push({ id: 'rampB', god: 'rampB', mouth: mB, pts: [[32, 55, 0], [32, 60.5, 1.7], [32.3, 67, 4], [33.8, 74, 6.2], [36.4, 79.4, 7.4], [39.6, 80.8, 7.8], [42.3, 77.6, 7.6], [43.7, 70, 6.8], [44, 64, 6], ...mir(RETOUR_G)] });
  // stand du marteau, au milieu : la bille est posée sur l'enclume ; un ballon de chaque côté
  T.wall('stand', 'chest', [[20.5, 56], [20.5, 62], [25.5, 62], [25.5, 56]]); T.prises = [{ id: 'marteau', x: 23, y: 59.6, r: 1.4 }, { id: 'roue', x: 38.3, y: 61, r: 1.7 }];
  T.standups.push({ id: 's1', a: [20.2, 56], b: [16.8, 57.3], e: 0.2 }, { id: 's2', a: [29.2, 57.5], b: [25.8, 56], e: 0.2 });
  T.wall('toit', 'hidden', [[11.5, 58], [14, 60.2], [23, 67], [32, 60.2], [34.5, 58]], { h: 0 });
  murGauche(T); T.disc = { id: 'carrousel', x: 23, y: 41, r: 4, omega: 4, grip: 1.7 };
  // cinq autos tamponneuses sur leur piste
  T.mobiles = [0, 1, 2, 3, 4].map((i) => ({ id: 'auto' + (i + 1), genre: 'bumper', coup: 130, r: 1.5, e: 0.5, t0: i * 7.3, traj: (t) => [23.5 + 11.5 * Math.sin(t * 0.43 + i * 1.257), 78.4 + 5 * Math.sin(t * 0.67 + i * 2.1)] }));
  couloirs(T, [12.5, 18, 23.5, 29, 34.5]); spinner(T, -1, 58);
  T.rails = [
    // montagnes russes : par-derrière jusqu'à droite, retour en altitude, deux loopings à gauche
    { id: 'russes', from: 'rampA', fromXY: [7.2, 80.8, 7.8], v: [60, 104], sun: [26, 121, 29], pts: [[7.2, 80.8, 7.8], [1, 84, 10], [-4, 94, 13], [2, 106, 13], [18, 110, 10], [36, 110, 13], [50, 113, 20], [46, 121, 27], [26, 121, 29], [4, 120, 28], [-12, 112, 25], [-18, 96, 13], [-18, 84, 7], [-18, 76, 9], [-18.6, 71, 16], [-19.2, 77, 22], [-19.8, 84, 16], [-20, 79, 8], [-20, 66, 7], [-20, 57, 9], [-20.6, 52, 15], [-21, 58, 20], [-21.4, 64, 15], [-21, 58, 8], [-19, 45, 7], [-14, 35, 8], [-5, 30.6, 7], [3.6, 30, 3.8], [6.3, 27, 0.6], [6.5, 25.6, 0]] },
    // rivière des bûches : montée à crémaillère, grand plongeon, éclaboussures
    { id: 'buches', from: 'rampB', fromXY: [39.6, 80.8, 7.8], v: [54, 108], sun: [57, 100, 26], pts: [[39.6, 80.8, 7.8], [46, 85, 9], [52, 93, 13], [54.5, 102, 21], [57, 101, 26], [59, 93, 25], [59.6, 82, 13], [60, 72, 5], [60, 62, 5.5], [61, 52, 8], [59, 42, 5], [52, 33, 6.4], [44.5, 30, 3.8], [40.8, 27, 0.6], [40.5, 25.6, 0]] },
  ];
  return T;
}
