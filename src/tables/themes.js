// Fiches des tables à thème : quêtes, textes, moment fort, couleurs. Personnages et univers originaux.
import { GODS, GOD } from '../table.js';
import { planMesa, planGrenier } from './plans.js';

export const THEMES = {
  mesa: {
    id: 'mesa', titre: 'TURBO MESA', sous: 'La course à travers la ville', sur: 'GRAND PRIX DE LA VILLE', accroche: 'MOTEURS !', tilt: 'TÊTE-À-QUEUE', accent: '#ffb02e', plan: planMesa, rangee: 4,
    metas: { teinte: '#1a0a12', or: '#ff9d3c', or2: '#ffd9a0' },
    vue: { ciel: '#1c0f24', sol: '#c9743c', hemi: ['#ffc9a0', '#6a2a30', 0.85], key: ['#ffdcae', 1.9, [-26, -10, 95]], rim: '#ff8a70' },
    presentation: 'La ville entière est un circuit, et trois pilotes veulent la coupe : <b>Zaz</b> la fennec, <b>Brick</b> le tatou et <b>Lézarde</b> la lézarde.<br>Entre au <b>garage</b> pour prendre le départ, puis double tes huit rivaux avant la fin du chrono.',
    quetes: [
      { id: 'bumpers', name: 'PNEUS', goal: 25, color: '#ff5a3c', what: 'Piles de pneus', gagne: 'GOMME CHAUDE', motif: 'ares' },
      { id: 'rampA', name: 'TREMPLIN', goal: 3, color: '#ffc02e', what: 'Rampe centrale', gagne: 'SAUT PARFAIT', motif: 'apollon' },
      { id: 'rampB', name: 'CANYON', goal: 3, color: '#3fd6c8', what: 'Rampe droite', gagne: 'LE VENT EST À TOI', motif: 'hermes' },
      { id: 'orbits', name: 'CIRCUIT', goal: 3, color: '#ff8ad0', what: 'Orbites', gagne: 'TOUR RECORD', motif: 'athena' },
      { id: 'drops', name: 'BARRAGE', goal: 2, color: '#b98cff', what: 'Cibles tombantes', gagne: 'LA VOIE EST LIBRE', motif: 'zeus' },
      { id: 'stands', name: 'VIBREURS', goal: 2, color: '#8fe04a', what: 'Cibles de droite', gagne: 'TRAJECTOIRE IDÉALE', motif: 'poseidon' },
    ],
    textes: { drops: 'BARRAGE FORCÉ', stands: 'VIBREURS MORDUS', couloirs: 'STANDS PASSÉS', kick: 'COUP DE CLAXON', rampA: 'TREMPLIN', rampB: 'CANYON', orbitL: 'CIRCUIT', orbitR: 'CIRCUIT', scoop: 'GARAGE', superOu: 'AU GARAGE', multi: 'DÉPART GROUPÉ', finale: 'GRANDE FINALE', sauve: 'DÉPANNAGE EXPRESS' },
    moment: { titre: 'LA COURSE', sous: 'DOUBLE HUIT RIVAUX', gagne: 'VICTOIRE', perdu: 'COURSE TERMINÉE', couleur: '#ffc02e', duree: 45, but: 8, pas: { tir: 2, cible: 0.5, bumper: 0.2 }, etape: (n) => `${9 - n}e PLACE` },
    mots: { bumper: ['BOING !', 'POUËT !', 'SCRIIII !'], sling: 'VLAN !', scoop: 'VROUM !', jackpot: 'NITRO !', big: 'KA-BOUM !', kick: 'TUUUT !' },
  },
  grenier: {
    id: 'grenier', titre: 'MINUIT AU GRENIER', sous: 'Quand la maison dort, les jouets veillent', sur: 'IL ÉTAIT UNE NUIT', accroche: 'CHUT… ILS SE RÉVEILLENT', tilt: 'TOUT EST PAR TERRE', accent: '#ffd27a', plan: planGrenier, rangee: 3,
    metas: { teinte: '#0a0b1e', or: '#e8b45c', or2: '#ffe6b0' },
    vue: { ciel: '#0a0a1e', sol: '#3a3050', hemi: ['#a8b4ff', '#4a2c30', 0.75], key: ['#ffe4bc', 1.5, [40, -20, 95]], rim: '#7f98ff' },
    presentation: 'Les jouets oubliés ont une vie secrète : <b>Filou</b> la pieuvre en tricot, <b>Tic</b> le robot-réveil et <b>Pompon</b> l’éléphant en patchwork.<br>Ouvre la <b>malle</b>, puis fais avancer la pendule jusqu’à <b>minuit</b> avant que quelqu’un ne monte.',
    quetes: [
      { id: 'bumpers', name: 'TOUPIES', goal: 25, color: '#ff6f91', what: 'Les quatre toupies', gagne: 'LE GRAND VERTIGE', motif: 'hermes' },
      { id: 'rampA', name: 'PETIT TRAIN', goal: 3, color: '#ff9f43', what: 'Rampe gauche', gagne: 'TERMINUS, LA LUNE', motif: 'apollon' },
      { id: 'rampB', name: 'CERF-VOLANT', goal: 3, color: '#54c8ff', what: 'Rampe droite', gagne: 'PAR LA LUCARNE', motif: 'poseidon' },
      { id: 'orbits', name: 'BILLES', goal: 3, color: '#7be08a', what: 'Orbites', gagne: 'LE GRAND TOUR', motif: 'athena' },
      { id: 'drops', name: 'CUBES', goal: 2, color: '#c79bff', what: 'Cubes alphabet', gagne: 'LA TOUR EST FINIE', motif: 'zeus' },
      { id: 'stands', name: 'TAMBOURS', goal: 2, color: '#ffe066', what: 'Cibles de la malle', gagne: 'RAPLAPLA', motif: 'ares' },
    ],
    textes: { drops: 'TOUR DE CUBES', stands: 'ROULEMENT DE TAMBOUR', couloirs: 'ÉTOILES ALLUMÉES', kick: 'RESSORT CACHÉ', rampA: 'PETIT TRAIN', rampB: 'CERF-VOLANT', orbitL: 'BILLES', orbitR: 'BILLES', scoop: 'MALLE AUX JOUETS', superOu: 'DANS LA MALLE', multi: 'LA GRANDE RÉCRÉ', finale: 'LE BAL DE MINUIT', sauve: 'FILOU L’ATTRAPE' },
    moment: { titre: 'MINUIT APPROCHE', sous: 'AVANCE LA PENDULE', gagne: 'IL EST MINUIT', perdu: 'QUELQU’UN MONTE…', couleur: '#ffd27a', duree: 50, but: 12, pas: { tir: 2, cible: 1, bumper: 0.25 }, etape: (n) => `23 H ${String(n * 5).padStart(2, '0')}` },
    mots: { bumper: ['DRELIN !', 'TOURNICOTI !', 'POUIC !'], sling: 'BOING !', scoop: 'CLAC !', jackpot: 'HOURRA !', big: 'TADAAA !', kick: 'DZOING !' },
  },
};

// remplace les sept dieux par les quêtes du thème : HUD, lampes, couleurs et sons lisent tous GODS / GOD
export function activer(th) {
  GODS.length = 0; for (const k of Object.keys(GOD)) delete GOD[k];
  for (const q of th.quetes) { q.greek = q.name; GODS.push(q); GOD[q.id] = q; }
  GOD.scoop = { id: 'scoop', name: th.textes.scoop, greek: th.textes.scoop, color: th.accent, goal: 1, motif: 'zeus' };
}
