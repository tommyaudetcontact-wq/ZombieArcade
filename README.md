# Zombie Party

Jeu d’arcade coopératif web, 1 à 4 joueurs. Sources statiques dans dist/.

## Bowling au téléphone

Choisir Bowling dans l’accueil ou dans la salle. Les participants connectés au démarrage jouent chacun leur tour, sur dix manches avec strikes, spares et boules de bonification de la dixième manche. Sur le téléphone, activer les capteurs et recalibrer, puis maintenir la surface de l’écran : le personnage avance pendant l’approche. Balancer le téléphone en le gardant en main et relâcher pour lancer. Un indicateur d’élan donne la puissance estimée. Le joueur actif est indiqué sur la télé et les manettes.

La vitesse est estimée à partir de l’accélération et des vitesses angulaires des 320 dernières millisecondes; l’orientation au relâchement influe sur l’angle et la hauteur, la rotation sur l’effet. La position absolue de la main n’est pas mesurée. Les données réseau sont bornées et seuls le joueur actif et un relâchement après l’approche peuvent lancer. Une annulation de contact, une perte de focus ou une déconnexion annule l’approche. La physique tourne à 120 Hz : gravité, rebond, gouttières, impulsions boule/quilles et quilles entre elles. Les quilles restantes sont conservées entre deux lancers et pour un joueur momentanément déconnecté.

Entraînement à la souris : maintenir, déplacer la souris vers le haut et relâcher. Lancer au téléphone réel à ajuster au besoin : aucun Pixel/Motorola physique n’est disponible dans cet environnement de vérification.

## Variété des ennemis

Une rencontre de boss s’ajoute après les vagues 5, 10, 15, etc., avant la vague suivante. Sa santé augmente selon la vague et le nombre de joueurs. Des volants apparaissent occasionnellement à partir de la deuxième vague et se déplacent latéralement et verticalement. Chaque ambiance dispose de son boss et de son volant avec visuels originaux générés : six nouveaux personnages dans `dist/assets/special-enemies.png`.

Tous les ennemis ont treize points articulés et des contraintes de membres lors de leur mort; les ailes suivent aussi les articulations des volants. Les impacts appliquent une courte teinte rouge à 32 % en conservant les détails. Les ragdolls reçoivent une impulsion renforcée, variant avec l’origine du tir, l’arme et des paramètres aléatoires de rotation et de vitesse des membres. Les corps restent trois secondes de jeu.

## Jouer
Ouvrir le site sur l’écran principal, créer une salle, scanner son QR avec chaque téléphone. Sur le téléphone, toucher « Activer ma manette », pointer le haut du téléphone vers le centre de la télé et toucher « Recalibrer » en bas à droite. Démarrer la vague sur la télé.

La visée vient uniquement des mouvements du téléphone. Garder le doigt sur la surface de l’écran pour tirer en continu; le relâcher arrête les tirs. Le bouton inférieur droit recale le centre sans tirer et interrompt une rafale en cours. Munitions infinies dès le départ, sans aucun rechargement; sensibilité et reconnexion dans Réglages. Aucun déplacement du viseur au toucher. Entraînement sur ordinateur : souris, clic maintenu pour tirer.

Les événements d’orientation utilisent la fusion des capteurs fournie par le navigateur. La visée relative utilise des quaternions sur trois axes. Si l’orientation fusionnée est indisponible mais le gyroscope est accessible, les vitesses angulaires sont intégrées. Dans ce mode une dérive est possible : recalibrer au besoin. Le tir s’arrête si les capteurs ne répondent plus, si la page perd le focus ou si le contact est annulé.

Les zombies sont projetés à chaque impact. À leur élimination, une physique ragdoll 2D à articulations et collision au sol prend le relais à pas fixe de 120 Hz. Les corps restent trois secondes de jeu avant disparition. Le rendu est cartoon, sans sang.

## Bonus rares, thèmes et menus

Tir turbo (16 s), lance-flammes (11 s), méga shotgun (13 s), minigun (12 s) et lance-grenades (11 s) : tous ont des munitions infinies pendant leur durée. Les grenades sont de vrais projectiles temporisés à dégâts de zone; le shotgun et le feu touchent plusieurs cibles. Tirer sur une capsule pour la récupérer. Elle disparaît après 16 secondes si personne ne la récupère.

Apparition : chance de 4,5 % à chaque élimination éligible, au moins douze éliminations entre deux capsules, délai global de 45 secondes; aucun nouveau bonus si une capsule ou une arme bonus est déjà active. Pas de bonus garanti à chaque vague. Les durées utilisent le temps de jeu et s’arrêtent pendant la pause.

Chaque capsule d’arme équipe toute l’équipe avec la même arme et la même échéance. Les joueurs déconnectés conservent ce bonus à leur retour, et un joueur qui rejoint la partie pendant le bonus reçoit sa durée restante. Les trousses de soins restaurent 35 points de santé commune, jusqu’à 100, sans remplacer une arme bonus. Elles appartiennent au même tirage rare : les cinq armes et la trousse ont chacune une chance sur six d’être choisies lorsqu’une capsule apparaît. La fréquence globale des capsules reste inchangée.

Trois ambiances : Quartier cartoon, Bunker et Station orbitale. Choix conservé localement sur le grand écran et transmis aux téléphones. Images originales générées et utilisées pour les personnages 2D articulés : détails dans `dist/assets/ART-DIRECTION.md`.

## Audio et positions des joueurs

Activer Son sur le grand écran pour autoriser la lecture. Les deux musiques fournies, Haunted Arcade et Shadow’s Ascension, jouent l’une après l’autre puis recommencent. Le menu Audio est disponible dans l’accueil et en partie : musique 65 %, effets 30 % par défaut, avec gains quadratiques et niveaux d’armes atténués. Les deux volumes et le choix de piste sont mémorisés localement. Tous les fichiers d’armes fournis sont utilisés; les sons ne sont joués que sur le grand écran. Voir `dist/assets/audio/README.md` pour les coupes de silence et l’affectation des sons.

Les armes et les trajectoires partent de positions réparties selon les joueurs connectés : solo au centre; à deux, J1 à 75 % de la largeur et J2 à 25 %; à trois ou quatre, chaque joueur occupe le centre de sa portion, de droite à gauche dans l’ordre des numéros. Les grenades, le feu, les rafales du shotgun et les tirs ordinaires utilisent tous le point de départ du joueur. Les viseurs restent libres sur tout l’écran. Les positions se réorganisent après une déconnexion; un projectile déjà lancé conserve son origine.

Le joueur 1 peut choisir un thème, démarrer, mettre en pause, reprendre et relancer en visant les boutons de la télé et en tirant. Les autres joueurs ne peuvent pas activer ces menus. Le bouton visé se surligne; les sélections ont une temporisation de 700 ms. Les viseurs sont bleu, rose, violet et orange, avec contour noir et blanc.

## Réseau et limites
PeerJS 1.5.5 utilise son service public de signalisation et WebRTC pour les commandes directes. Internet requis pour la mise en relation; aucun serveur TURN dédié n’est fourni. Certains réseaux isolés ou restrictifs peuvent empêcher la connexion : essayer le même Wi-Fi sans isolation des clients. Ne pas fermer la page de la télé. Reconnexion du téléphone possible avec le bouton dédié; recharger la télé crée une nouvelle partie. Maximum 4 identités par salle, les places des téléphones déconnectés sont réservées jusqu’à la prochaine salle. Aucun compte joueur ni score durable.

La version GitHub Pages est publique : https://tommyaudetcontact-wq.github.io/ZombieArcade/ . Créer une salle depuis cette adresse puis scanner son QR. Sur télé sans navigateur WebRTC, utiliser un ordinateur HDMI. HTTPS nécessaire pour les capteurs; calibration relative, dérive possible, pas de suivi optique de l’écran. Capteurs physiques Pixel/Motorola et télé non vérifiés sur matériel réel.

## Validation
`node test.mjs`, `node controller-test.mjs`, `node ragdoll-test.mjs`, `node powerups-test.mjs` et `node --check dist/app.js`. Vérifications des angles/quaternions, tir maintenu et arrêt, recalibration sans tir, capteurs périmés, ragdoll de trois secondes, stabilité à 30/120 Hz, rareté des bonus, dégâts de zone, grenades, récupération et restriction des menus au joueur 1. Tests navigateur : présentation des trois thèmes et sélection de thème/démarrage/pause par un contrôleur connecté via WebRTC. Matériel physique non disponible.

## Aperçu local
`python -m http.server 8765 --directory dist`. Localhost sur ordinateur seulement; pour les téléphones employer le site HTTPS déployé.

Bibliothèques distribuées dans dist/vendor avec leurs licences intégrées : PeerJS (MIT), qrcode-generator (MIT). Polices Google Fonts Baloo 2 et Nunito, avec remplacement système si indisponibles. Visuels originaux dessinés par Canvas.
