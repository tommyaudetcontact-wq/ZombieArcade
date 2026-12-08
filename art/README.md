# Références et fabrication — version 13

Images générées avec l’outil intégré `image_gen` le 7 décembre 2026, puis conservées dans ce dépôt.

- `bowling/reference.png` : référence d’ambiance et de proportions pour le bowling. L’architecture est une interprétation procédurale stylisée, et non une reconstruction photographique exacte.
- `wizards-reference.png` : huit personnages originaux. Les huit cellules normalisées sont exportées dans `dist/assets/wizards/0.webp` à `7.webp`. Un maillage 2D continu est animé par treize articulations Three.js; le ragdoll réutilise les mêmes repères anatomiques.
- `bowling/pin-spec.json` et `bowling/state.json` : spécification et suivi img2threejs de la quille. Le module de jeu adapté à cette spécification est `dist/bowling-models.mjs`. `generatedPin.ts` conserve l’échafaudage généré, pas le module chargé dans le jeu.

Les autres côtés de la quille sont inférés par symétrie de révolution. La matière de la boule reprend la famille de couleurs et de marbrures de la référence sans chercher à copier exactement ses pixels. Les collisions utilisent des volumes simplifiés distincts des maillages visibles.

Le contrôle d’auto-intersection ne trouve pas d’intersection sur les 720 sommets échantillonnés sur 1879; ce n’est pas une preuve exhaustive. La couverture des quatre pièces, les dimensions, les normales, la sélection et l’éclaté réversible sont vérifiés séparément. Certaines captures sont réutilisées explicitement entre des passes sans modification visuelle.

## Prompts de génération

### Bowling

Use case: stylized-concept. Production reference board for reconstructing a beautiful mobile browser 3D bowling game using procedural meshes. Wide composition with three clearly separated panels, no text: left two thirds a sublime boutique bowling alley from bowler eye height looking down a polished honey maple lane towards ten white pins, walnut wall panels, charcoal ceiling with warm suspended linear lighting, restrained turquoise light accents, stepped geometric art-deco back wall, sophisticated warm family-friendly atmosphere, two adjacent lanes, dark teal upholstered seating off lane, realistic architectural proportions. Upper right isolated full-height standard tenpin in orthographic front view on neutral gray: smooth continuous pear-shaped ivory body, narrow neck, rounded head, two crisp red collar rings, glossy ceramic-like lacquer. Lower right isolated magnificent spherical bowling ball, deep cobalt resin with flowing turquoise and ivory marbled swirls, three deeply recessed dark finger holes, polished glossy finish, neutral gray background. All three consistent physically based stylized 3D render, elegant material detail, clean silhouette, strong readable lighting. No people, no UI, no labels or logos. This is an art reference, not a screenshot or finished game.

### Sorciers

Production game character sprite atlas, transparent background, exactly EIGHT different ORIGINAL friendly fantasy sorcerers in a strictly regular FOUR COLUMNS by TWO ROWS grid. Each cell equal size, generous transparent padding, each figure full body from pointed hat or hair to boots, no cropping, standing three-quarter facing viewer, arms slightly away from body, magic wand held outward in right hand, readable silhouette. Premium hand-painted 2D game art, dimensional modeled forms, beautiful face design, rich fabric folds, luminous embroidery, soft rim lighting, family arcade fantasy. Cohesive painterly rendering, no text, no labels, no borders, no ground, no overlapping cells. Row 1 left to right: young girl spellcaster with dark skin curly hair violet coat and crescent wand; young boy spellcaster with freckles tousled auburn hair teal hood and star wand; adult woman spellcaster east Asian features black bob burgundy long coat gold trim; adult man spellcaster brown skin short beard blue robe silver trim. Row 2 left to right: elderly male archmage long white beard midnight blue robe pointed hat; elderly female archmage long silver hair elaborate emerald robe celestial hat; athletic adult woman with red braided hair copper armor over amber robe; adult male wizard with wavy black hair plum cloak and silver monocle. All fully original characters, no resemblance to franchise actors or copyrighted character designs. Wands and limbs inside own cells. Exactly four equal columns and two equal rows, isolated characters.

## Audio fourni par l’utilisateur

- `Deadpan Vamp.mp3` → `dist/assets/audio/deadpan-vamp.mp3`, musique bowling en boucle.
- `The Stately Waltz.mp3` → `dist/assets/audio/stately-waltz.mp3`, musique magique en boucle.
- `freesound_community-bowling-strike-40456.mp3` → `bowling-impact.mp3`, premier contact boule/quille.
- `the-ball-is-rolling.mp3` → `bowling-roll.wav`, extrait 0,04–2,48 s; intro de choc jouée une fois; boucle à partir de 0,76 s; raccord fondu de 80 ms; arrêt au contact des quilles. Après une pause, reprise directement dans le roulement.
- `dragon-studio-elemental-spell-impact-electric-448567.mp3` → `magic-loop.ogg`, extrait 0,12–7,70 s; silences exclus; raccord de 80 ms; arrêt à la victoire, pause, changement de mode ou retour au menu.
- Les fichiers de lancement et d’explosion des grenades précédemment fournis sont conservés. Leurs voix alternent sans bip synthétique de remplacement et sans empilement des longues queues d’explosion.

Les fichiers `*-processing.json` conservent les bornes de coupe et le hash de la source. La fourniture de ces médias par l’utilisateur n’est pas une certification indépendante de leurs droits.

## Dimensions et validation

Une unité de simulation et de rendu vaut un mètre. Dimensions du [manuel USBC](https://bowl.com/getmedia/08ef148d-c0e4-4e00-9e0d-855ba4729ad5/equipment-specs-manual.pdf), pages 31–32 : largeur 41,5 pouces, première quille à 60 pieds, approche de 15 pieds minimum. Espacement des quilles de 12 pouces. Ces constantes sont partagées entre la scène, la simulation et les tests.

Les lancers à 3, 6, 9 et 13,5 m/s atteignent la première quille en environ 6,30, 3,08, 2,04 et 1,36 seconde. Les murs invisibles sont optionnels et ne touchent que la boule. Les collisions sont calculées à 120 Hz; le score reste stable dans le test 30/120 Hz.

Mesure locale du navigateur de bureau : 101 appels de rendu, environ 60 000 triangles et 16,7 ms/image. Ce relevé ne constitue pas un test sur Pixel 9 ou Motorola G Play. Les téléphones servant de manettes ne chargent pas les rendus 3D. Le rendu du bowling limite sa densité de pixels et réduit sa résolution si les images restent trop lentes.

Trois modes contrôlés localement; connexion de deux manettes via PeerJS, choix de personnages et compte à rebours vérifiés dans le navigateur. Les traces de capteurs, les scores, les tournois à 2/3/4 joueurs, la déconnexion, les séquences sonores et les boucles sont vérifiés par les tests du dépôt. Le ressenti réel en main reste à vérifier sur les appareils de l’utilisateur.

## Version 15 — geste et effet au bowling

Le bouton Recalibrer reste disponible pendant les lancers. La référence se prend téléphone parallèle au sol (tolérance de 25 degrés) et reste fixe jusqu’à la prochaine recalibration. L’élan est mesuré dans ce repère, pas par la visée sur la télé. Le roulis est extrait par une décomposition swing/twist du quaternion autour de l’axe longitudinal du téléphone; le pitch de l’élan et le yaw ne donnent pas de faux effet. Un quart de tour produit une courbe bornée, environ 15,5 cm à 17 m dans le test à 9 m/s. La vitesse reste identique pour un même élan avec ou sans torsion.

## Version 16 — risque de courbe excessive

La réponse au roulis devient progressive : zone neutre de 4 degrés, petite correction pour une petite rotation, puis augmentation plus rapide de l’effet. Le plafond serveur passe de ±0,3 à ±1,4; un quart de tour donne désormais ±1,1 au lieu de ±0,3. En test, 15 degrés restent jouables; 90 ou 135 degrés envoient la boule dans la gouttière avant les quilles, des deux côtés. Les murs invisibles continuent de protéger la boule. La puissance et l’angle initial du lancer ne sont pas modifiés.

## Version 17 — connexions, sélection avant tournoi et impact bowling

La télé conserve les choix et les validations Prêt du lobby et les transfère au tournoi. Le téléphone conserve les intentions non acquittées pendant une reconnexion; une page rechargée reprend son siège avant de fermer l’ancien canal. Les messages/erreurs du canal remplacé sont ignorés. Trois reprises automatiques bornées et un bouton Reconnecter visible sont prévus. Test manuel navigateur : deux manettes choisissent Eldora et Orion avant le départ; la première est rechargée, reprend J1 et Eldora, J2 conserve Orion; le départ affiche ces deux personnages prêts.

Le bowling prend désormais l’angle final exact, relu au pointerup, y compris si le dernier événement d’orientation arrive après le dernier événement de mouvement. La boule passe à 7,2 kg et les quilles à 1,2 kg, avec un amortissement réduit pour une réaction arcade plus vive; leurs dimensions et la gravité restent identiques.
# Bowling v23 : basculement des quilles

Référence : [manuel USBC, novembre 2026, page 20](https://images.bowl.com/bowl/media/assets/usbc/equipment%20specs/es_manual.pdf#page=20).
Le rayon de giration transversal au carré cible est de 13,90 pouces carrés,
soit 0,008967724 m². L'inertie de basculement est désormais masse × cette valeur,
au lieu de l'approximation par une boîte pleine de Cannon. La masse arcade de
1,2 kg et le centre de masse à 0,145 m sont conservés; ce dernier est dans la
plage USBC de 5,625 à 5,937 pouces. Il ne s'agit pas d'une simulation certifiée.
La résistance à la torsion de la base utilise le couple de frottement d'un
disque de contact : (2/3) × coefficient × masse × gravité × rayon de base.
Les tests couvrent les impacts décentrés des deux côtés, le basculement visible
et les quilles qui restent debout lorsqu'elles ne reçoivent aucun choc.
