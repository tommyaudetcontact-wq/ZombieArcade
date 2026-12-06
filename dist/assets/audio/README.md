# Son de tir standard

`standard-gunshot.mp3` est la copie exacte du fichier fourni par l’utilisateur : `freesound_community-single-pistol-gunshot-42-40781.mp3`.

Utilisation : arme standard (munitions infinies par défaut) et bonus Tir turbo. Le son est joué sur le grand écran lorsque le bouton Son est activé. Les tirs simultanés utilisent des voix indépendantes; le fichier est décodé une seule fois. Le niveau de lecture est réduit et un compresseur limite les accumulations.

SHA-256 : `1f0c2a92dddd76c63f07d617def63d61e76f10ffb4c49660f817b7357b21df0c`.

## Lance-flammes

Source utilisateur : `freesound_community-084303_hq-flamethrower-87072.mp3`, conservée dans `flamethrower-source.mp3`. Boucle PCM : `flamethrower-loop.wav`. Source de 1,3061 s, boucle de 1,2262 s; retrait du début presque silencieux et jonction croisée de 40 ms. Analyse en fenêtres de 10 ms, seuil de −36,67 dBFS, suppression des plages silencieuses de 50 ms ou plus. Mesures dans `flamethrower-processing.json`.

Une source Web Audio en boucle par joueur reste active pendant le tir maintenu, sans redémarrage à chaque message réseau. Elle s’arrête au relâchement avec un fondu de 25 ms, ainsi qu’à la pause, à l’expiration du bonus ou à la déconnexion. Une absence de tir supérieure à 250 ms arrête la boucle de secours.

## Lance-grenades

`grenade-launch.mp3` : copie du fichier fourni `freesound_community-bottle-pop-45531.mp3`, joué au lancement. `grenade-explosion.mp3` : copie du fichier fourni `daviddumaisaudio-grenade-explosion-14-190266.mp3`, joué à la détonation après le trajet de la grenade.

## Shotgun

Source utilisateur : `freesound_community-080902_shotgun-39753.mp3`, conservée dans `shotgun-source.mp3`. `shotgun.wav` retire 43 ms de silence initial; le coup et sa fin sont conservés. Micro-fondu d’entrée de 1 ms. Mesures dans `shotgun-processing.json`.

## Musiques et mixage

`haunted-arcade.mp3` et `shadows-ascension.mp3` sont les fichiers fournis Haunted Arcade et Shadow’s Ascension, copiés sans modification. La liste de lecture passe automatiquement à l’autre piste à la fin de chaque chanson et répète la séquence. Le menu Audio permet également de choisir la piste courante et de régler les deux volumes indépendamment.

Réglages initiaux : musique 65 %, effets 30 %, courbe de gain quadratique. Les gains d’armes sont ensuite multipliés par ce gain d’effets (0,09), ce qui place notamment le tir standard à 0,0315 contre 0,4225 pour la musique. Les synthèses d’effets sont réduites par la même commande. Ces valeurs sont des gains, pas une mesure de sonie sur les haut-parleurs du joueur. La musique passe en pause avec le jeu; le bouton Son coupe musique et effets. Réglages mémorisés localement.
