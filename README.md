# OLYMPOS — le flipper des dieux

Flipper 3D en Three.js sur le thème des dieux de l'Olympe. Tout est généré par le code :
pas d'image ni de son externes, et le jeu fonctionne hors ligne.

## ▶ [Jouer en ligne](https://christm45.github.io/olympos-pinball/)

Dans n'importe quel navigateur récent (Chrome, Edge, Firefox, Safari) avec WebGL 2, sur PC, Mac, tablette ou téléphone.
La qualité graphique s'adapte toute seule à la machine pour rester à 60 images/s.

**Hors ligne :** télécharger [`index.html`](index.html) (un seul fichier d'environ 1 Mo, three.js inclus) et l'ouvrir d'un double-clic.

## Commandes
| Touche | Action |
|---|---|
| Maj gauche · Q · ← | flipper gauche |
| Maj droite · M · → | flipper droit |
| Espace / Entrée (maintenir puis relâcher) | lanceur |
| X · C · V | secouer la table (attention au TILT) |
| 1 · 2 · 3 · Tab | caméra dynamique / fixe / vue de dessus |
| P · Échap | pause |
| F | i/s, niveau de qualité et carte graphique utilisée |

**Manette Xbox** (Bluetooth ou USB) : LB/LT flipper gauche · RB/RT flipper droit · A lanceur (ou démarrer) · X B Y secouer ·
Menu pause · Affichage caméra. Vibrations sur bumpers, jackpots, drain.

Sur écran tactile : moitié gauche ou droite de l'écran pour les flippers, bouton LANCER pour le lanceur.

## Règles
- **Zeus** : bumpers et couloirs Ζ Ε Υ Σ (les 4 couloirs allumés montent le bonus jusqu'à ×6 ; les flippers décalent les couloirs allumés).
- **Poséidon** : rampe gauche. **Hermès** : rampe droite. **Apollon** : orbites (spinner).
- **Athéna** : 3 cibles tombantes. **Arès** : 3 cibles centrales. **Hadès** : portail (trou d'éjection).
- 3 faveurs : **Titanomachie** (multiball 3 billes) au portail d'Hadès. Les rampes et les orbites valent un JACKPOT ;
  une fois les quatre jackpots pris, le SUPER JACKPOT s'allume au portail.
- 5 faveurs : balle supplémentaire au portail. 7 faveurs : **Ascension** (multiball 4 billes, jackpots doublés), puis niveau suivant (scores multipliés).
- Tir de précision : un lancement doux qui fait tomber la bille dans le couloir clignotant rapporte 500 000.

## Mécanismes
- **Forge d'Héphaïstos** (cibles d'Arès complétées) : un aimant au centre capte la bille et la relance vers la rampe d'un dieu encore à conquérir.
- **Égide d'Athéna** (cibles tombantes complétées) : deux aimants au-dessus des couloirs de sortie rattrapent la bille et la font sauter vers l'intérieur.
- **Charybde** : disque tournant devant la rampe de Poséidon, qui dévie la bille.
- **Tunnel d'Hadès** : le portail avale la bille, qui traverse un tube de verre et le mont Olympe avant de retomber en haut de la table.
- **Pilier de Zeus** : une colonne escamotable monte entre les flippers (4 couloirs ΖΕΥΣ, perte de bille protégée, ou don de Zeus).
- **Gouffres souterrains** : passer un couloir de retour (inlane) ouvre pendant 7 s les deux gouffres (l'iris de bronze s'écarte).
  Le **Tartare** (gauche) ressort en haut à droite, le **gouffre d'Hermès** (droite) ressort en haut à gauche ;
  une veine lumineuse suit la bille sous le plateau. Une bille trop rapide (> 300) passe par-dessus.
- **Cage de Cronos** (billes retenues) : chaque traversée allume le verrou ; le Tartare verrou allumé **capture** la bille
  (elle flotte dans la cage sur le rail gauche) et une nouvelle bille est lancée. La 3ᵉ capture déclenche le Conseil des dieux.
- **Kickbacks** : bas des couloirs de sortie, allumés à chaque bille. Gauche = Bouclier d'Athéna (renvoi vers le haut),
  droite = Catapulte d'Hermès (bond en arc vers la table). Rechargés toutes les 3 Lances d'Arès.
- **Le Conseil des dieux** (multibille divin) : 3ᵉ bille capturée, ou tous les 3 dons divins. Les billes de la cage sont libérées
  et les statues **lancent** des billes sur la table (traînée et onomatopée du dieu à l'atterrissage). Jackpots × 2.
- **Sauvetage divin** : une bille qui file au drain peut être rattrapée par un dieu (charge gagnée à 3 et 7 faveurs, 2 au plus),
  avec une mise en scène par dieu ; frapper un flipper pendant le sauvetage donne la **Puissance divine** (+250 000).
- **Portail de l'Olympe** (temple du centre) : ouvert 20 s au début de chaque bille et 30 s après chaque Lance d'Arès.
  Le vortex aspire une bille qui monte vers le temple ; capturée, elle déclenche le **Déluge divin** :
  les dieux lancent 10 billes sur la table (+500 000, jackpots × 2).

## Décor et animations
- Sanctuaire autour de la table : îles flottantes avec temples (Athéna, Poséidon, Apollon, Arès, Hermès, Hadès, ruines de Zeus),
  mont Olympe enneigé, mer de nuages (texture de bruit précalculée), cumulus en volume, oiseaux, débris en orbite.
- Créatures : Pégase fait le tour du ciel (et survole la table aux grands moments), aigle de Zeus, chouette d'Athéna,
  hippocampes de Poséidon, Cerbère sur l'île d'Hadès.
- La bille est dorée et scintillante ; la physique tourne à 80 % de sa vitesse d'origine (`PHYS_SPEED` dans `src/main.js`).

## Performances
- Au chargement, `src/batch.js` **fusionne les objets immobiles** par matériau (~1 500 → ~400 appels de dessin par image) ;
  un objet référencé par le code ou qui bouge pendant une animation d'essai n'est jamais fusionné. `?nofusion` dans l'URL la désactive.
- Tous les shaders sont précompilés **pour le tampon du compositeur** (linéaire, sans tone mapping : compilés pour l'écran,
  ils ne servaient à rien et le Déluge figeait 2 s), effets éphémères et avatars des sauvetages compris ;
  les programmes compilés sont ensuite gardés (`pinPrograms`) : un effet qui jette ses matériaux ne force plus de recompilation.
- Une erreur dans une image est journalisée sans arrêter la boucle (`window.__frameErrors`).
- Qualité adaptative : seules les vraies images comptent (les essais du chargement la faisaient tomber au minimum
  à chaque lancement) et une image isolée de plus de 50 ms (compilation, ramasse-miettes) ne la fait pas baisser.
- Cube de reflets de la bille : une face par image (cube complet toutes les 6 images) au lieu des 6 faces d'un coup,
  qui doublaient le temps d'une image sur six.
- Titres 3D : les 70 glyphes sont extrudés une fois au chargement puis assemblés (19 à 30 ms → 3 ms par titre neuf,
  0,2 ms pour un titre déjà vu, 48 gardés). `node tests/titres.mjs` vérifie qu'ils restent identiques à `TextGeometry`.
- **Profil mobile** (écran tactile ; `?mobile` / `?pc` dans l'adresse pour forcer) : mesuré sur un Galaxy S10 (Adreno 640),
  le MSAA du tampon (20 → 34 i/s), les 8 lumières ponctuelles (→ 44) et les ombres (→ 54) écrasaient la puce. Sur téléphone :
  pas de MSAA ni d'ombres ni de cube de reflets, 2 lumières (Zeus, basse), le halo (bloom) est coupé avant de baisser la netteté
  (résolution jamais sous 0,85), écran titre à 30 i/s, et si le téléphone ne tient plus 45 i/s même au plus bas (bridage par la
  chaleur), le jeu passe en **mode 30 i/s régulier** plutôt que de sauter entre 11 et 40 (la physique à 1 kHz n'est pas touchée).
- **Son pré-rendu** (`src/bank.js`) : chaque bruitage et chaque note est synthétisé une fois hors ligne pendant l'écran
  titre, puis rejoué ; un bonus n'allume plus une centaine d'oscillateurs (charge du fil audio : 99 % → 16 % au pire).
  Musique programmée 0,6 s d'avance (0,8 s sur téléphone), compresseurs séparés pour la musique et les bruitages ;
  environ 100 Mo d'échantillons (67 Mo sur téléphone), synthèse en direct en secours.
- **Rendu** : verres dessinés en une passe, accessoires des statues fusionnés, lueurs éteintes non dessinées
  (environ 25 % de temps processeur en moins par image).
- Sur un portable à deux cartes graphiques, Windows doit attribuer Chrome à la carte « hautes performances »
  (Paramètres → Système → Affichage → Graphiques) ; la touche F affiche la carte réellement utilisée.

## Installer sur téléphone (application)
Ouvrir https://christm45.github.io/olympos-pinball/ dans Chrome (Android) → menu ⋮ → **Installer l'application**
(ou « Ajouter à l'écran d'accueil ») ; sur iPhone, Safari → Partager → **Sur l'écran d'accueil**.
Le jeu s'ouvre alors en plein écran, sans barre d'adresse, et fonctionne hors ligne (`sw.js` garde une copie ; quand le réseau
est là, c'est toujours la dernière version publiée qui se charge).

## Statues des dieux
Les 7 statues (sculptées par le code au chargement) suivent la bille du regard, se tournent quand elle approche et réagissent quand elle passe vite devant elles.
- **Appel divin** : régulièrement, un dieu appelle (colonne de lumière, flèche de son tir qui clignote, feux follets qui montrent le tir).
  Réussir son tir dans les 14 s accorde un **don** : Zeus = pilier, Poséidon = balle sauvée 15 s, Athéna = Égide armée,
  Arès = Forge armée, Apollon = bonus +1, Hermès = score ×2 pendant 20 s, Hadès = 500 000.
- Pendant qu'un bonus est actif, la statue du dieu concerné pulse dans sa couleur.
- Un dieu dont la faveur est obtenue reste **éveillé** (veines teintées de sa couleur).
- En Titanomachie, les dieux foudroient les billes.
- Effets « dessin animé » : bulles d'onomatopées (BOUM !, ZAP !, SPLASH !, CLANG !, GLOUP !, POP !…), nuages de fumée,
  statues qui bondissent en s'écrasant (squash & stretch), étoiles de vertige quand une bille est perdue.

## Char d'Hélios
Rail doré à quatre fils qui quitte la table : l'orbite droite, quand le char est **prêt** (au début de chaque bille,
puis toutes les 2 orbites ; flèche de l'orbite droite qui clignote, porte d'Hélios et rail qui pulsent), envoie la bille
au-dessus du tube d'Hadès, dans une spirale montante autour d'une colonne de marbre (dehors, à droite), au-dessus de
Zeus et d'Apollon devant un soleil géant, puis dans une spirale descendante (dehors, à gauche) ; elle revient par
l'orbite gauche vers le flipper. Le rail s'illumine au passage de la bille, traînée de feu, portes solaires,
caméra qui suit la course. Anneau du soleil : 500 000 × nombre de courses de la partie ; arrivée : 100 000.
`src/helios.js` (décor), `table.sky` (tracé), `World.sendSky / skyStep` (physique), `node tests/helios.mjs` (banc).
Piège : le fronton peint (y 129, jusqu'à h 35) masque tout ce qui passe derrière lui.

## Ailes d'Hermès
Looping en tire-bouchon hors de la table, côté droit, entre les statues d'Hermès et d'Hadès. Quand les ailes sont
**prêtes** (début de bille, puis toutes les 2 rampes d'Hermès ; flèche de la rampe droite qui clignote), la bille
quitte la rampe d'Hermès dans sa descente, fait le looping (rail argenté à lueur verte, ailes qui battent) et
rejoint la rampe, qui compte le tir à l'arrivée. Sommet du looping : 300 000 × nombre de loopings de la partie.
Caméra fixe de trois quarts sur le looping. `table.hermesLoop`, `World.divert` (déviation de rampe), `buildHermesLoop`.

## Tableau d'honneur
Les 10 meilleures parties sont gardées dans le navigateur (`localStorage`, clé `olympos.scores`) et affichées sur l'écran titre :
rang, nom, score, faveurs obtenues (ou Ascension), date. Une partie qui entre au tableau demande le nom du joueur
(le dernier nom saisi est proposé ; Entrée ou bouton A pour valider, JOUER grave le score avec le nom affiché).
L'ancien record unique est repris dans le tableau. `src/scores.js`.

## Musique
« La guerre des dieux » : partition originale générée en direct, en mode hijaz (phrygien dominant) et en mesures
boiteuses grecques. Thème « Hymne de guerre » sur 8 mesures, tambours de guerre, cordes martelées, cuivres, enclume,
cris du chœur (« HA ! », « HEY ! »), aulos, lyre et crotales.
- **Titre** : prélude lent (battement de cœur, thème à l'aulos).
- **Jeu** : marche des Titans en 7/8 (2+2+3) à 140 ; l'énergie de la bille ajoute caisses claires, enclume, cris,
  octave des cordes, cuivres ; roulement de toms toutes les 4 mesures ; complainte et silence des tambours à la perte d'une bille.
- **Titanomachie** : bataille à 166, tambours en tresillo, cors héroïques, chœur.
- **Ascension** : fanfare lydienne en 6/8. **Tunnel d'Hadès** : battement de cœur, cuivres graves, son étouffé.
- Chaque dieu conquis ajoute son instrument (timbales et enclume de Zeus, cithare de Poséidon, tambours d'Arès…).
- `node tests/shot.mjs <dossier> '[{"js":<tests/musique.js>,"wait":1000},{"js":"window.__wav","save":"musique.wav","wait":40000}]'`
  rend un pot-pourri hors ligne (titre → jeu → bataille → ascension → enfers) en WAV.

## Développement
```
npm install          # three + esbuild (une seule fois)
npm run build        # src/ → index.html (fichier unique)
npm run sim          # banc physique sans affichage (fuites, billes coincées)
node tests/sim.mjs --meca             # idem, gouffres ouverts et kickbacks allumés en permanence
node tests/sauvetage.mjs              # sauvetage divin : 7 dieux × 5 positions, survie sans flipper après le retour en jeu
node tests/partie.mjs                 # parties complètes simulées
node tests/deluge.mjs                 # portail du temple → Déluge divin (10 billes)
node tests/helios.mjs                 # Char d'Hélios : départ, anneau du soleil, retour en jeu
node tests/perf.mjs                   # fluidité et décrochages du son pendant les bonus (ESSAI=image|son, Q=?mobile)
node tests/titres.mjs                 # titres 3D identiques à TextGeometry, sans NaN
GPU=1 node tests/shot.mjs …           # captures sur la vraie carte graphique (GPU=intel : puce intégrée)
node tests/shot.mjs <dossier> '<json>'  # captures dans Chrome headless
```
- `src/table.js` : plan de la table (repère 2D, x 0..52, y 0..106)
- `src/physics.js` : physique 2D à 1 kHz, flippers, rampes en 3D
- `src/game.js` : règles et scores. `src/render.js` : scène Three.js. `src/art.js` : illustrations procédurales
- `src/architecture.js` : temples (colonnes, frises, frontons), textures des rampes. `src/rescue.js` : sauvetage divin
- `src/cartoon.js` : onomatopées, fumée, étoiles, squash & stretch. `src/gouffres.js` : gouffres, kickbacks, cage de Cronos
- `src/audio.js` : sons synthétisés (WebAudio). `src/bank.js` : échantillons pré-rendus. `src/music.js` : musique adaptative. `src/dmd.js` : afficheur matriciel
- `src/gods3d.js` : statues (squelette, gestes). `src/anatomy.js` + `src/sculpt.js` : sculpture SDF, calculée dans `src/sculptWorker.js`
- `src/sanctuaire.js` : ciel, nuages, îles et temples autour de la table. `src/creatures.js` : Pégase et les autres créatures
- `src/batch.js` : fusion des objets immobiles
- `src/toys.js` : mont Olympe, temple d'Arès, tunnel, portail. `src/titles.js` : titres 3D

## Licence
Jeu : [CC BY-NC 4.0](LICENSE), christm45. three.js (MIT) et la police Cinzel (SIL OFL 1.1) gardent leur licence :
voir [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Trois tables (2026-12-28)

Choix par les cartes de l'écran titre, ou par l'adresse : [Olympe](https://christm45.github.io/olympos-pinball/), [Turbo Mesa](https://christm45.github.io/olympos-pinball/?table=mesa), [Minuit au grenier](https://christm45.github.io/olympos-pinball/?table=grenier).

- **Turbo Mesa** : flipper de course, univers original. Voitures sur les bords du plateau, et grand circuit hors table (looping, saut derrière le fronton, hélice, tunnel de néon).
- **Minuit au grenier** : jouets, univers original. Au centre, un manège : il s'ouvre tous les trois tirs, la bille monte à bord, fait ses tours, puis est reposée vers un flipper.
- **Films** (`src/tables/films.js`) : le plateau est figé pendant un film, puis le temps repart en douceur (« PRÊT ? ») avec 9 s de balle sauvée. La touche du lanceur abrège. Après une rampe : un film au plus toutes les 22 s, jamais en multibille.
- Sur l'Olympe, les rampes suivies par la caméra passent au ralenti, et le temps s'arrête presque pendant le retour de la caméra (`View.garde()`).
- Code : `src/tables/` (plans, règles `jeu.js`, thèmes, peintures, modèles, `course.js`, `manege.js`, `vue.js`, `sons.js`) ; `src/fxbatch.js` regroupe les effets en peu d'appels de dessin.
- Bancs : `node tests/sim_tables.mjs [mesa|grenier]` (fuites, billes coincées), `partie_tables.mjs` (parties complètes), `duree_bille.mjs` (durée de vie et sorties d'une bille), `charge_fx.mjs` (tous les effets à la fois ; `Q=`, `FREIN=4`).
