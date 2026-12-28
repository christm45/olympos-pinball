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
  T.scoop = { id: 'garage', x: mirror(39.6), y: 41, r: 1.15, kick: [150, -140] };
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
  T.kickbacks[0].hop = [10.5, 36]; T.relance = { kbL: 7 };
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
  T.kickbacks[0].hop = [10.5, 36]; T.relance = { kbL: 6, kbR: 6 };
  // la malle aux jouets, au centre ; toit en pente jusqu'aux rampes
  T.scoop = { id: 'malle', x: 23.5, y: 61.6, r: 1.25, kick: [0, -170] };
  T.wall('malle', 'chest', [[20.6, 57.6], [20.6, 64], [26.4, 64], [26.4, 57.6]]);
  T.wall('toit', 'hidden', [[10, 57.5], [12.5, 59.6], [23.5, 67.8], [34.5, 59.6], [37, 57.5]], { h: 0 });
  const mL = bouche(T, 'rampA', 12.5, 54.5), mR = bouche(T, 'rampB', 34.5, 54.5);
  // les deux rampes se croisent en haut, l'une passe au-dessus de l'autre
  T.ramps.push({ id: 'rampA', god: 'rampA', mouth: mL, pts: [[12.5, 54.5, 0], [12.5, 60, 1.6], [12.8, 67, 3.6], [14.8, 74.4, 5.6], [19.6, 79.4, 6.7], [26.4, 80.8, 7], [33.4, 79.6, 6.9], [39.4, 75.4, 6.6], [42.9, 68, 6.1], ...mir(RETOUR_G)] });
  T.ramps.push({ id: 'rampB', god: 'rampB', mouth: mR, pts: [[34.5, 54.5, 0], [34.5, 60, 1.8], [34.2, 67, 4.2], [32.2, 74.4, 7.3], [27.4, 79.4, 9.9], [20.6, 81.6, 10.8], [13.6, 80.6, 10.6], [7.6, 76, 9.4], [4.1, 68, 7.6], ...RETOUR_G] });
  // jambages entre la malle et les rampes : 4 cibles fixes
  [[15.3, 17.7], [18, 20.4], [26.6, 29], [29.3, 31.7]].forEach(([a, b], i) => T.standups.push({ id: 's' + (i + 1), a: [b, 57.4], b: [a, 57.4] }));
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
