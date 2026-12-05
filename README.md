# Dernière Ligne

Jeu d’arcade coopératif web, 1 à 4 joueurs. Sources statiques dans dist/.

## Jouer
Ouvrir le site sur l’écran principal, créer une salle, scanner son QR avec chaque téléphone, activer les capteurs, pointer le haut du téléphone tenu en portrait vers le centre de la télé et toucher RECALIBRER. Démarrer la vague sur la télé. Recalibrer à tout moment. Le tactile fonctionne sans capteurs. Entraînement : souris + R pour recharger.

## Réseau et limites
PeerJS 1.5.5 utilise son service public de signalisation et WebRTC pour les commandes directes. Internet requis pour la mise en relation; aucun serveur TURN dédié n’est fourni. Certains réseaux isolés ou restrictifs peuvent empêcher la connexion : essayer le même Wi-Fi sans isolation des clients. Ne pas fermer la page de la télé. Reconnexion du téléphone possible avec le bouton dédié; recharger la télé crée une nouvelle partie. Maximum 4 identités par salle, les places des téléphones déconnectés sont réservées jusqu’à la prochaine salle. Aucun compte joueur ni score durable.

La version GitHub Pages est publique : https://tommyaudetcontact-wq.github.io/ZombieArcade/ . Créer une salle depuis cette adresse puis scanner son QR. Sur télé sans navigateur WebRTC, utiliser un ordinateur HDMI. HTTPS nécessaire pour les capteurs; calibration relative, dérive possible, pas de suivi optique de l’écran. Capteurs physiques Pixel/Motorola et télé non vérifiés sur matériel réel.

## Validation
`node test.mjs` et `node --check dist/app.js`. Test navigateur : création de salle, QR, connexion d’un contrôleur, calibration, lancement, tir (munitions), recharge et pause.

## Aperçu local
`python -m http.server 8765 --directory dist`. Localhost sur ordinateur seulement; pour les téléphones employer le site HTTPS déployé.

Bibliothèques distribuées dans dist/vendor avec leurs licences intégrées : PeerJS (MIT), qrcode-generator (MIT). Polices Google Fonts Barlow et Barlow Condensed, avec remplacement système si indisponibles. Visuels dessinés par Canvas.
