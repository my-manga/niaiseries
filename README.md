# Niaiseries

Jeu de party en français québécois, 2 à 10 joueurs. Chacun complète une phrase absurde sur son cell, puis tout le monde vote pour la réponse la plus drôle. Deuxième jeu de Folleries, après Menteries.

Mêmes modes, mêmes mots et même ordre que Menteries (règle de JS : garder ça pareil dans tous les jeux de Folleries) :

- **Un seul téléphone** : on se le passe.
- **Écran télé + cells** : l'écran principal crée la partie, affiche le code et le code QR, et joue pas.
- **Tout sur les cells** : un joueur ouvre la partie (son cell la tient et il joue aussi), les autres entrent avec le code ou le code QR.
- **Rejoindre avec un code**.

Catégories : **Entre adultes** (par défaut) et **P'tits tannants** (8 à 12 ans). Dans `langues/`, `c:'b'` va dans les deux et `c:'k'` seulement chez les enfants.

## Règles choisies

- Même pointage que Menteries : 500 points par vote reçu, ×1 la première moitié, ×2 la deuxième, ×3 la finale. À égalité, les gagnants se partagent la victoire. Un vote chacun, jamais pour soi.
- Pas d'équivalent aux 1000 points de Menteries pour la vraie réponse : ici, il y en a pas.
- Moins de 4 réponses (3 joueurs, ou quelqu'un a rien écrit) : le raton complète jusqu'à 4 choix, sans points. À 3, chacun choisit donc entre 3 réponses au lieu de 2, et c'est plus dur de deviner qui a écrit quoi.
- Deux réponses identiques sont fusionnées, et les deux auteurs ont les points.

## Pause, « Je reviens » et rythme

Pareil dans tous les jeux (`js/temps.js`, `langues/temps.fr-CA.js`, fin de `finition.css`).

- **Pause** : l'hôte arrête le temps pour tout le monde (bouton à deux barres, en haut) et repart quand il veut, avec au moins 10 s devant lui. Les réponses et les votes passent quand même pendant ce temps-là.
- **Je reviens** : un joueur se retire un moment (bouton au bas de son écran). La partie continue sans l'attendre; son nom, sa place et ses points l'attendent.
- **Rythme** : Relax, Normal ou Vite, choisi au salon et retenu pour tous les jeux. Vite raccourcit surtout l'écriture, jamais le vote.

## Fichiers

- `langues/fr-CA.js` : tous les textes et les phrases. Autre langue : copier, traduire, changer la clé, ajouter une ligne `<script>` dans `index.html`. Le choix de langue apparaît tout seul.
- `js/reseau.js` : connexion entre les cells, réutilisable par les autres jeux (`FolleriesReseau.joindre(jeu, code, role)`).
- Déconnexions : un cell coupé a 30 s pour revenir avant que la partie continue sans lui, et garde sa place, ses points, sa réponse et son vote même après. Si l'appareil qui tient la partie perd le réseau, le temps arrête. `VERSION` dans `js/niaiseries.js` est à changer quand les échanges entre cells changent : les cells pas à jour voient un bouton Recharger.
- « Retour à Folleries » : à l'accueil et à la fin d'une partie seulement (`FOLLERIES` dans le code du jeu, texte `b_folleries`). À plusieurs cells, il demande « Quitter la partie? » avant, parce que l'hôte qui s'en va la ferme pour tout le monde. Caché sur une page Claude.
- « Changer de jeu » : l'hôte (ou le cell qu'on se passe) amène la gang dans un autre jeu de Folleries, même code et mêmes noms, sans refaire les invitations. `js/groupe.js` et `langues/groupe.fr-CA.js` sont des copies communes à tous les jeux; la liste des jeux vient de `groupe.json`, dans le dépôt folleries. Sans cette liste, pas de bouton. Caché sur une page Claude.
- `js/moteur.js` : règles, sans affichage. `js/niaiseries.js` : écrans et déroulement, `Niaiseries.monter(element, { langue, quitter })`.
- `js/orthographe.js` et `lib/fr-mots-v1.txt` : le correcteur de Menteries, copiés tels quels. `js/correction.js` l'appelle avec prudence (dans le doute, on touche à rien) et ajoute `lib/mots-blagues-v1.txt` : joual, sacres doux, prénoms, villes, marques et anglais courant à laisser tranquilles. Un mot corrigé à tort? L'ajouter dans ce fichier. Sans dictionnaire, le jeu marche pareil, sans correction.
- `style.css` : tout est sous `.nia`.
- `lib/` : MQTT.js 5.17.0 (MIT), qrcode-generator 1.4.4 (MIT) et la liste de mots `fr-mots-v1.txt` (CC BY-SA 4.0, tirée de FrequencyWords de Hermit Dave et de dictionary-fr, voir `lib/fr-mots-v1.LICENSE.txt`).

Sur le site public, les noms et les réponses passent par des serveurs de messages publics et gratuits (Eclipse, HiveMQ, EMQX); le jeu n'y laisse rien d'enregistré. Sur une page Claude, la connexion passe par la page elle-même.

## Tests

`NODE_PATH=<dossier avec jsdom, aedes, ws et jsqr> node tests/moteur.test.js`, `tests/claude.test.js` et `tests/partie.test.js [scénario]` (parties complètes simulées, un processus par cell).
- Classement de la soirée : les victoires suivent la gang d'un jeu à l'autre (`victoire` et `tableauSoir` dans `js/groupe.js`). Le tableau sort à partir de la deuxième partie.
- `sw.js` garde une copie du jeu : « Un seul téléphone » marche sans Internet. Un nouveau fichier dans `index.html` s'ajoute aussi à `BASE`, et le nom de la copie (`-copie-1`) monte. Essai : `groupe-commun/tests/horsligne.test.js`.
- Une invitation ouverte dans le navigateur d'un Android offre « Ouvrir dans l'application ». Pas installée : on revient au jeu, avec un mot pour le dire.
