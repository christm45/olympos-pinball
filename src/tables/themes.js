// Fiches des tables à thème : quêtes, textes, moment fort, couleurs. Personnages et univers originaux.
import { GODS, GOD } from '../table.js';
import { planMesa, planGrenier, planFerme, planZoo, planCaraibes, planEspace, planFete } from './plans.js';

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
    sauvetage: { qui: 'ZAZ TE COUVRE', titre: 'REMORQUAGE', sous: 'Zaz passe avec le crochet', couleur: '#ffb02e' },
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
    sauvetage: { qui: 'FILOU VEILLE', titre: 'AVION EN PAPIER', sous: 'Filou plonge en piqué', couleur: '#9ab8ff' },
  },
  ferme: {
    id: 'ferme', titre: 'LA FOLLE FERME', sous: 'Rentre le troupeau avant l’orage', sur: 'DEBOUT LÀ-DEDANS', accroche: 'COCORICO !', tilt: 'LES ŒUFS SONT CASSÉS', pauseTxt: 'Tout le monde rumine en t’attendant…', accent: '#ffd23a', fond: 'linear-gradient(160deg,#5fae40,#a83a2e)', plan: planFerme, rangee: 3,
    metas: { teinte: '#1c1408', or: '#ffc83a', or2: '#fff0b8', tablier: '#5a2a1c' },
    vue: { ciel: '#5a3a4a', brume: '#6a4a48', sol: '#5a6a34', hemi: ['#ffc890', '#4a4a2a', 0.62], key: ['#ffb870', 1.25, [-40, 10, 70]], rim: '#ff9a60', teinte: { sol: '#b08a68', ciel: '#8a5a68', terre: '#8a6a50', fronton: '#c89a80' }, expo: 0.82 },
    presentation: 'Le soir tombe sur la ferme. <b>Marguerite</b> la vache, <b>Cocorico</b> le coq et <b>Groin</b> le cochon comptent sur toi.<br>Passe entre les ailes du <b>moulin</b> pour entrer dans la grange : chaque visite change de <b>saison</b>. Touche les <b>moutons</b> pour les rentrer, et prends la spirale du <b>silo</b>.',
    quetes: [
      { id: 'bumpers', name: 'MOULIN', goal: 12, color: '#ffb52e', what: 'Ailes du moulin', gagne: 'LA FARINE EST PRÊTE', motif: 'ares' },
      { id: 'rampA', name: 'FENIL', goal: 3, color: '#ff8a3a', what: 'Rampe gauche', gagne: 'TOUT EN HAUT DU FENIL', motif: 'apollon' },
      { id: 'rampB', name: 'SILO', goal: 3, color: '#ff5a4a', what: 'Rampe droite', gagne: 'LE GRAIN EST AU SEC', motif: 'hermes' },
      { id: 'orbits', name: 'TRACTEUR', goal: 3, color: '#5cd05a', what: 'Orbites', gagne: 'LE CHAMP EST LABOURÉ', motif: 'athena' },
      { id: 'drops', name: 'POULAILLER', goal: 2, color: '#ff9ac0', what: 'Les trois poules', gagne: 'UNE DOUZAINE D’ŒUFS', motif: 'zeus' },
      { id: 'stands', name: 'POTAGER', goal: 2, color: '#a8e04a', what: 'Cibles de droite', gagne: 'LA SOUPE EST PRÊTE', motif: 'poseidon' },
    ],
    textes: { drops: 'POULAILLER COMPLET', stands: 'PANIER GARNI', couloirs: 'TRÈFLES CUEILLIS', kick: 'COUP DE SABOT', rampA: 'FENIL', rampB: 'SILO', orbitL: 'TRACTEUR', orbitR: 'TRACTEUR', scoop: 'GRANGE', superOu: 'DANS LA GRANGE', multi: 'LA GRANDE POURSUITE', finale: 'LA FÊTE DES MOISSONS', sauve: 'GROIN LA RATTRAPE', secret: 'LE TERRIER', secretOuvert: 'TERRIER OUVERT', secretOu: 'VISE LE LAPIN', secretMot: 'HOP, SOUS TERRE !', rail: 'LA SPIRALE DU SILO', railSous: 'ACCROCHE-TOI AUX PLUMES', railHaut: 'TOUT EN HAUT DU SILO' },
    moments: [
      { id: 'printemps', titre: 'PRINTEMPS', sous: 'SÈME LE POTAGER', gagne: 'TOUT A POUSSÉ', perdu: 'LES CORBEAUX ONT GAGNÉ', couleur: '#a8f07a', duree: 45, but: 8, pas: { cible: 1, tir: 1 }, etape: (n) => `${n} RANG${n > 1 ? 'S' : ''} SEMÉ${n > 1 ? 'S' : ''}` },
      { id: 'ete', titre: 'ÉTÉ', sous: 'FAIS TOURNER LE MOULIN', gagne: 'MOISSON TERMINÉE', perdu: 'LE BLÉ A BRÛLÉ', couleur: '#ffd23a', duree: 45, but: 10, pas: { moulin: 1, tir: 0.5 }, etape: (n) => `${n} SACS DE FARINE` },
      { id: 'automne', titre: 'L’ORAGE D’AUTOMNE', sous: 'RENTRE LES MOUTONS', gagne: 'TROUPEAU À L’ABRI', perdu: 'TOUT LE MONDE EST TREMPÉ', couleur: '#ff9a4a', duree: 55, but: 6, pas: { mouton: 1, tir: 0.5 }, etape: (n) => (n > 1 ? `${n} MOUTONS RENTRÉS` : '1 MOUTON RENTRÉ') },
      { id: 'hiver', titre: 'HIVER', sous: 'CINQ TIRS POUR LE FEU', gagne: 'VEILLÉE AU COIN DU FEU', perdu: 'LE FEU S’EST ÉTEINT', couleur: '#bfe4ff', duree: 50, but: 5, pas: { tir: 1 }, etape: (n) => `${n} BÛCHE${n > 1 ? 'S' : ''}` },
    ],
    mots: { bumper: ['PIOU !', 'POUF !', 'COT COT !'], sling: 'MEUH !', scoop: 'CLONG !', jackpot: 'YOUPLA !', big: 'COCORICO !', kick: 'HI-HAN !', secret: 'HOP !' },
    sauvetage: { qui: 'ESCADRON DE POULES', titre: 'POULES EN PIQUÉ', sous: 'Tout le poulailler s’y met', couleur: '#ffe08a' },
  },
  zoo: {
    id: 'zoo', titre: 'ZOO EN FOLIE', sous: 'Qui a laissé les cages ouvertes ?', sur: 'OUVERT TOUS LES JOURS', accroche: 'NE PAS NOURRIR LA BILLE', tilt: 'LE GARDIEN SE FÂCHE', pauseTxt: 'Le gardien fait sa ronde…', accent: '#ffb63a', fond: 'linear-gradient(160deg,#2f8f6a,#7a4a1c)', plan: planZoo, rangee: 3,
    metas: { teinte: '#0c1a12', or: '#ffb63a', or2: '#ffe8b0', tablier: '#1f4a34' },
    vue: { ciel: '#0e1a2c', brume: '#14283a', sol: '#3a4a3a', hemi: ['#8aa8e0', '#2a3a2a', 0.5], key: ['#a8c4ff', 0.95, [34, 10, 90]], rim: '#6ad0b0', teinte: { sol: '#7a90b8', ciel: '#1c2c58', terre: '#2c4460', fronton: '#6a80b0' }, expo: 0.85 },
    presentation: 'Il fait nuit, et quelqu’un a ouvert toutes les cages. <b>Léo</b> le lion, <b>Gigi</b> la girafe et <b>Pablo</b> le pingouin jurent que ce n’est pas eux.<br>Lance la bille à l’<b>éléphant</b> : il la jette au <b>flipper du haut</b>. De là, vise la gueule du <b>crocodile</b> quand elle s’ouvre. Et méfie-toi du <b>python</b>.',
    quetes: [
      { id: 'bumpers', name: 'TROMPE', goal: 4, color: '#ff8a8a', what: 'Trompe de l’éléphant', gagne: 'IL SE SOUVIENDRA DE TOI', motif: 'ares' },
      { id: 'rampA', name: 'LIANE', goal: 3, color: '#5cd06a', what: 'Rampe gauche', gagne: 'ROI DE LA JUNGLE', motif: 'hermes' },
      { id: 'rampB', name: 'PYTHON', goal: 3, color: '#a8e03a', what: 'Rampe droite', gagne: 'DIGESTION FACILE', motif: 'apollon' },
      { id: 'orbits', name: 'SAFARI', goal: 3, color: '#ff9a4a', what: 'Orbites', gagne: 'LE GRAND SAFARI', motif: 'athena' },
      { id: 'drops', name: 'ENCLOS', goal: 2, color: '#b98cff', what: 'Les trois barrières', gagne: 'TOUT LE MONDE DEDANS', motif: 'zeus' },
      { id: 'stands', name: 'SINGES', goal: 2, color: '#ffe04a', what: 'Cibles de droite', gagne: 'RÉGIME DE BANANES', motif: 'poseidon' },
    ],
    textes: { drops: 'ENCLOS REFERMÉ', stands: 'GRIMACES RENDUES', couloirs: 'TICKETS COMPOSTÉS', kick: 'COUP DE TROMPE', rampA: 'LIANE', rampB: 'PYTHON', orbitL: 'SAFARI', orbitR: 'SAFARI', scoop: 'TANIÈRE', superOu: 'DANS LA TANIÈRE', multi: 'LA RUÉE', finale: 'LA GRANDE PARADE', sauve: 'PABLO LA REPÊCHE', secret: 'LES OTARIES', secretOuvert: 'BASSIN OUVERT', secretOu: 'VISE LES OTARIES', secretMot: 'JONGLAGE !', rail: 'LE GRAND PYTHON', railSous: 'NE REGARDE PAS LA TÊTE', railHaut: 'LOOPING DE PYTHON' },
    moments: [
      { id: 'evasion', titre: 'LA GRANDE ÉVASION', sous: 'RAMÈNE HUIT FUGITIFS', gagne: 'ZOO AU COMPLET', perdu: 'ILS COURENT ENCORE', couleur: '#ffc23a', duree: 50, but: 8, pas: { tir: 2, cible: 0.7, bumper: 0.3, trompe: 1 }, etape: (n) => ['', 'ZÈBRE RETROUVÉ', 'PANDA RETROUVÉ', 'TIGRE RETROUVÉ', 'KOALA RETROUVÉ', 'FLAMANT RETROUVÉ', 'HIPPO RETROUVÉ', 'RENARD RETROUVÉ', 'OURS RETROUVÉ'][n] || '' },
      { id: 'repas', titre: 'L’HEURE DU REPAS', sous: 'NOURRIS LE CROCODILE', gagne: 'CROCO ENDORMI', perdu: 'IL A ENCORE FAIM', couleur: '#8aff6a', duree: 60, but: 6, pas: { croco: 3, trompe: 1, cible: 0.5, tir: 0.5 }, etape: (n) => `${n} POISSON${n > 1 ? 'S' : ''} AVALÉ${n > 1 ? 'S' : ''}` },
      { id: 'cirque', titre: 'NUIT DES LUCIOLES', sous: 'SIX TIRS POUR LES ALLUMER', gagne: 'LA JUNGLE S’ILLUMINE', perdu: 'EXTINCTION DES FEUX', couleur: '#d8ff7a', duree: 50, but: 6, pas: { tir: 1, trompe: 1 }, etape: (n) => `${n} LANTERNE${n > 1 ? 'S' : ''}` },
    ],
    mots: { bumper: ['BOUM !', 'TSOIN !', 'TADAM !'], sling: 'GROAR !', scoop: 'GRRR !', jackpot: 'HOURRA !', big: 'ROOOAR !', kick: 'POUËT !', secret: 'ARK ARK !' },
    sauvetage: { qui: 'LE SINGE À LA LIANE', titre: 'ATTRAPÉE AU VOL', sous: 'Un singe se balance au-dessus du vide', couleur: '#8aff6a' },
  },
  caraibes: {
    id: 'caraibes', titre: 'CAP CORAIL', sous: 'Un trésor dort sous le sable', sur: 'PLAGE DES CARAÏBES', accroche: 'À L’ABORDAGE !', tilt: 'LE BATEAU TANGUE', pauseTxt: 'Sieste dans le hamac…', accent: '#ffe05a', fond: 'linear-gradient(160deg,#18a8b8,#e08a4a)', plan: planCaraibes, rangee: 3,
    metas: { teinte: '#06202a', or: '#ffcf4a', or2: '#fff4c0', tablier: '#0f4a5a' },
    vue: { ciel: '#3a2348', brume: '#5a3a58', sol: '#7a5a50', hemi: ['#ffb090', '#3a3a5a', 0.55], key: ['#ff9a68', 1.1, [-44, 20, 60]], rim: '#ff7a8a', teinte: { sol: '#b48c88', ciel: '#a05a78', terre: '#5a5a88', fronton: '#c08c90' }, expo: 0.82 },
    presentation: 'Coucher de soleil, cocotiers et pirates à la retraite. <b>Pinço</b> le crabe, <b>Paco</b> le perroquet et <b>Tina</b> la tortue ont repéré un galion.<br>Envoie la bille dans le <b>canon</b>, vise, et tire avec un <b>flipper</b>. La <b>marée</b> pousse la bille d’un bord à l’autre, et le <b>volcan</b> cache un rail.',
    quetes: [
      { id: 'bumpers', name: 'ABORDAGE', goal: 8, color: '#ff6a5a', what: 'Coque du galion', gagne: 'LE PAVILLON EST À NOUS', motif: 'ares' },
      { id: 'rampA', name: 'GRANDE VAGUE', goal: 3, color: '#3fd8ff', what: 'Rampe du milieu', gagne: 'SURF PARFAIT', motif: 'apollon' },
      { id: 'rampB', name: 'VOLCAN', goal: 3, color: '#ff8a4a', what: 'Rampe droite', gagne: 'ÉRUPTION MAÎTRISÉE', motif: 'poseidon' },
      { id: 'orbits', name: 'CROISIÈRE', goal: 3, color: '#5cf0b0', what: 'Orbites', gagne: 'LE TOUR DE L’ÎLE', motif: 'hermes' },
      { id: 'drops', name: 'TONNEAUX', goal: 2, color: '#d89aff', what: 'Les trois tonneaux', gagne: 'LA CALE EST PLEINE', motif: 'zeus' },
      { id: 'stands', name: 'COQUILLAGES', goal: 2, color: '#ff9ad0', what: 'Cibles de l’îlot', gagne: 'COLLIER DE NACRE', motif: 'athena' },
    ],
    textes: { drops: 'TONNEAUX ROULÉS', stands: 'COQUILLAGES RAMASSÉS', couloirs: 'PERLES PÊCHÉES', kick: 'COUP DE CANON', rampA: 'GRANDE VAGUE', rampB: 'VOLCAN', orbitL: 'CROISIÈRE', orbitR: 'CROISIÈRE', scoop: 'COFFRE', superOu: 'DANS LE COFFRE', multi: 'À L’ABORDAGE', finale: 'LE CARNAVAL DES PIRATES', sauve: 'TINA LA RAMÈNE', secret: 'LE TOURBILLON', secretOuvert: 'TOURBILLON', secretOu: 'VISE LE CENTRE', secretMot: 'ÇA TOURNE !', rail: 'LE CRATÈRE', railSous: 'ÇA CHAUFFE LÀ-HAUT', railHaut: 'ÉRUPTION !' },
    moments: [
      { id: 'bataille', titre: 'BATAILLE NAVALE', sous: 'TOUCHE LE GALION', gagne: 'PAVILLON BAISSÉ', perdu: 'LE GALION S’ÉLOIGNE', couleur: '#ff7a5a', duree: 60, but: 6, pas: { navire: 1, tir: 0.5 }, etape: (n) => `${n} BOULET${n > 1 ? 'S' : ''} AU BUT` },
      { id: 'tresor', titre: 'CHASSE AU TRÉSOR', sous: 'DIX COUPS DE PELLE', gagne: 'TRÉSOR DÉTERRÉ', perdu: 'LA MARÉE EST MONTÉE', couleur: '#ffd84a', duree: 50, but: 10, pas: { tir: 2, cible: 1, bumper: 0.3 }, etape: (n) => (n >= 8 ? 'ÇA SONNE CREUX…' : `COUP DE PELLE ${n}`) },
      { id: 'tempete', titre: 'TEMPÊTE', sous: 'CINQ TIRS DANS LE COURANT', gagne: 'MER CALMÉE', perdu: 'TOUS À L’EAU', couleur: '#8ac8ff', duree: 50, but: 5, pas: { tir: 1, navire: 0.5 }, etape: (n) => `CAP TENU ${n}/5` },
    ],
    mots: { bumper: ['PLOC !', 'SPLASH !', 'POC !'], sling: 'YARR !', scoop: 'CLING !', jackpot: 'DOUBLONS !', big: 'YO-HO-HO !', kick: 'BOUM !', secret: 'GLOU GLOU !' },
    sauvetage: { qui: 'LES DAUPHINS', titre: 'SAUT DE DAUPHIN', sous: 'Elle ne coulera pas cette fois', couleur: '#5af0ff' },
  },
  espace: {
    id: 'espace', titre: 'STATION COMÈTE', sous: 'Dernière escale avant les étoiles', sur: 'CONTRÔLE AU SOL', accroche: 'MISE À FEU !', tilt: 'GRAVITÉ PERDUE', pauseTxt: 'En orbite d’attente…', accent: '#5af0ff', fond: 'linear-gradient(160deg,#3a2a8a,#0c1030)', plan: planEspace, rangee: 3,
    metas: { teinte: '#080a20', or: '#6ae0ff', or2: '#d8f8ff', tablier: '#141a44' },
    vue: { ciel: '#0a0c24', sol: '#3a3a5c', hemi: ['#b8c8ff', '#3a2a5a', 0.85], key: ['#eaf0ff', 1.6, [34, -16, 95]], rim: '#a07aff' },
    presentation: 'Ici la pesanteur est faible et la <b>planète</b> attire la bille. <b>Nova</b> la cosmonaute, <b>Bip</b> le robot et <b>Zorbi</b> veillent sur la station.<br>Brise la <b>ceinture d’astéroïdes</b>, prends le rail d’<b>hyperespace</b> et joue sur la <b>Lune</b> : une petite table à part, avec ses propres flippers.',
    quetes: [
      { id: 'bumpers', name: 'CEINTURE', goal: 14, color: '#ff8a5a', what: 'Astéroïdes et roches', gagne: 'SYSTÈME CARTOGRAPHIÉ', motif: 'zeus' },
      { id: 'rampA', name: 'CATAPULTE', goal: 3, color: '#5af0ff', what: 'Rampe droite', gagne: 'VITESSE LUMIÈRE', motif: 'hermes' },
      { id: 'rampB', name: 'VOIE LACTÉE', goal: 3, color: '#b98cff', what: 'Rampe gauche', gagne: 'AU-DELÀ DES ÉTOILES', motif: 'apollon' },
      { id: 'orbits', name: 'ORBITE', goal: 3, color: '#ff7ad0', what: 'Orbites', gagne: 'ORBITE STABLE', motif: 'athena' },
      { id: 'drops', name: 'PANNEAUX', goal: 2, color: '#5a9aff', what: 'Panneaux solaires', gagne: 'PLEINE PUISSANCE', motif: 'poseidon' },
      { id: 'stands', name: 'ANTENNES', goal: 2, color: '#8fff6a', what: 'Cibles du centre', gagne: 'SIGNAL REÇU', motif: 'ares' },
    ],
    textes: { drops: 'PANNEAUX DÉPLOYÉS', stands: 'MESSAGE DÉCODÉ', couloirs: 'BALISES ALLUMÉES', kick: 'RÉTROFUSÉE', rampA: 'CATAPULTE', rampB: 'VOIE LACTÉE', orbitL: 'ORBITE', orbitR: 'ORBITE', scoop: 'SAS', superOu: 'DANS LE SAS', multi: 'PLUIE DE COMÈTES', finale: 'SUPERNOVA', sauve: 'BIP LA RATTRAPE', secret: 'LE TROU DE VER', secretOuvert: 'TROU DE VER', secretOu: 'VISE LE VORTEX', secretMot: 'HYPERESPACE !', rail: 'HYPERESPACE', railSous: 'DESTINATION : LA LUNE', railHaut: 'VITESSE LUMIÈRE' },
    moments: [
      { id: 'compte', titre: 'COMPTE À REBOURS', sous: 'DIX ÉTAPES AVANT LE DÉPART', gagne: 'DÉCOLLAGE', perdu: 'LANCEMENT REPORTÉ', couleur: '#5af0ff', duree: 50, but: 10, pas: { tir: 2, cible: 1, asteroide: 0.5 }, etape: (n) => `T MOINS ${10 - n}` },
      { id: 'ceinture', titre: 'PLUIE D’ASTÉROÏDES', sous: 'BRISE-LES TOUS', gagne: 'CIEL DÉGAGÉ', perdu: 'BOUCLIER PERCÉ', couleur: '#ff9a6a', duree: 55, but: 8, pas: { asteroide: 1, tir: 0.5 }, etape: (n) => `${n} DÉTRUIT${n > 1 ? 'S' : ''}` },
      { id: 'signal', titre: 'SIGNAL INCONNU', sous: 'ANTENNES ET PANNEAUX', gagne: 'PREMIER CONTACT', perdu: 'SIGNAL PERDU', couleur: '#8fff6a', duree: 50, but: 8, pas: { cible: 1, lune: 1, tir: 1 }, etape: (n) => `DÉCODAGE ${Math.round(n * 12.5)} %` },
    ],
    mots: { bumper: ['BOING !', 'BLIP !', 'ZWIP !'], sling: 'PEW !', scoop: 'PSCHHH !', jackpot: 'COSMIQUE !', big: 'SUPERNOVA !', kick: 'FWOOSH !', secret: 'VWOUUUP !' },
    sauvetage: { qui: 'LA SOUCOUPE DE ZORBI', titre: 'RAYON TRACTEUR', sous: 'Zorbi remonte la bille à bord', couleur: '#8fff6a' },
  },
  fete: {
    id: 'fete', titre: 'NUIT FORAINE', sous: 'Tous les manèges sont à toi', sur: 'CE SOIR SEULEMENT', accroche: 'EN PISTE !', tilt: 'MANÈGE EN PANNE', pauseTxt: 'La fête retient son souffle…', accent: '#ff5ad0', fond: 'linear-gradient(160deg,#5a1a6a,#14104a)', plan: planFete, rangee: 3,
    metas: { teinte: '#12081e', or: '#ffb84a', or2: '#ffe8b8', tablier: '#3a1450' },
    vue: { ciel: '#0c0a24', brume: '#1a1038', sol: '#2a1c48', hemi: ['#a088ff', '#3a1a4a', 0.55], key: ['#ffc8f0', 0.9, [34, 0, 90]], rim: '#ff7ad8', expo: 0.88 },
    presentation: 'La fête s’installe pour une seule nuit. <b>Barnabé</b> l’ours en haut-de-forme, <b>Pralinette</b> la lapine et <b>Zigomar</b> le renard magicien ouvrent les grilles.<br>Pose la bille au <b>marteau</b> et frappe avec un <b>flipper</b> quand la jauge est haute. Monte dans la <b>grande roue</b>, cogne les <b>autos tamponneuses</b> et prends les <b>montagnes russes</b>.',
    quetes: [
      { id: 'bumpers', name: 'AUTOS', goal: 20, color: '#ff5a6a', what: 'Autos tamponneuses', gagne: 'ROI DU CARAMBOLAGE', motif: 'ares' },
      { id: 'rampA', name: 'RUSSES', goal: 3, color: '#ffc23a', what: 'Rampe gauche', gagne: 'LES BRAS EN L’AIR', motif: 'hermes' },
      { id: 'rampB', name: 'BÛCHES', goal: 3, color: '#4ac8ff', what: 'Rampe droite', gagne: 'TREMPÉ JUSQU’AUX OS', motif: 'poseidon' },
      { id: 'orbits', name: 'CHENILLE', goal: 3, color: '#8ae05a', what: 'Orbites', gagne: 'LA CHENILLE EST PARTIE', motif: 'athena' },
      { id: 'drops', name: 'CANARDS', goal: 2, color: '#ffe85a', what: 'Pêche aux canards', gagne: 'LE GROS LOT', motif: 'zeus' },
      { id: 'stands', name: 'BALLONS', goal: 3, color: '#d07aff', what: 'Les deux ballons', gagne: 'TOUS ÉCLATÉS', motif: 'apollon' },
    ],
    textes: { drops: 'CANARDS PÊCHÉS', stands: 'BALLONS CREVÉS', couloirs: 'TICKETS POINÇONNÉS', kick: 'BOÎTE À RESSORT', rampA: 'MONTAGNES RUSSES', rampB: 'RIVIÈRE DES BÛCHES', orbitL: 'CHENILLE', orbitR: 'CHENILLE', scoop: 'TRAIN FANTÔME', superOu: 'DANS LE TRAIN', multi: 'GRANDE PARADE', finale: 'LE BOUQUET FINAL', sauve: 'BARNABÉ LA RATTRAPE', secret: 'LE CARROUSEL', secretOuvert: 'CARROUSEL', secretOu: 'VISE LE CENTRE', secretMot: 'EN SELLE !', rail: 'GRAND TOUR', russes: 'MONTAGNES RUSSES', buches: 'RIVIÈRE DES BÛCHES', railSous: 'GARDE LES MAINS À BORD', railHaut: 'LE GRAND PLONGEON' },
    moments: [
      { id: 'fantome', titre: 'TRAIN FANTÔME', sous: 'CHASSE HUIT FANTÔMES', gagne: 'MÊME PAS PEUR', perdu: 'BOUH !', couleur: '#9affc8', duree: 50, but: 8, pas: { tir: 2, cible: 1 }, etape: (n) => `${n} FANTÔME${n > 1 ? 'S' : ''} ATTRAPÉ${n > 1 ? 'S' : ''}` },
      { id: 'autos', titre: 'DERNIER TOUR', sous: 'CARAMBOLE LES AUTOS', gagne: 'CHAMPION DE LA PISTE', perdu: 'PLUS DE JETONS', couleur: '#ff7a8a', duree: 45, but: 12, pas: { auto: 1, tir: 1 }, etape: (n) => `${n} CHOCS` },
      { id: 'artifice', titre: 'FEU D’ARTIFICE', sous: 'ALLUME SIX FUSÉES', gagne: 'QUEL SPECTACLE', perdu: 'MÈCHE MOUILLÉE', couleur: '#ffd86a', duree: 55, but: 6, pas: { tir: 1, roue: 2, cloche: 3, marteau: 1 }, etape: (n) => `FUSÉE ${n} ALLUMÉE` },
    ],
    mots: { bumper: ['POUET !', 'BING !', 'BADABOUM !'], sling: 'DZOING !', scoop: 'BOUHOU !', jackpot: 'GROS LOT !', big: 'WAOUH !', kick: 'POP !', secret: 'YOUPI !' },
    sauvetage: { qui: 'LA MONTGOLFIÈRE', titre: 'ENVOLÉE', sous: 'Barnabé passe la cueillir en ballon', couleur: '#ff9ad8' },
  },
};

// remplace les sept dieux par les quêtes du thème : HUD, lampes, couleurs et sons lisent tous GODS / GOD
for (const th of Object.values(THEMES)) if (th.moments) th.moment = th.moments[0];
export function activer(th) {
  GODS.length = 0; for (const k of Object.keys(GOD)) delete GOD[k];
  for (const q of th.quetes) { q.greek = q.name; GODS.push(q); GOD[q.id] = q; }
  GOD.scoop = { id: 'scoop', name: th.textes.scoop, greek: th.textes.scoop, color: th.accent, goal: 1, motif: 'zeus' };
}
