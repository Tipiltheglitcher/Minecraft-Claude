# Minecraft JS

Un clone complet de **Minecraft** jouable dans le navigateur, écrit de zéro en JavaScript et WebGL2, **sans aucune dépendance ni ressource externe** : toutes les textures, les modèles, les sons et la musique sont générés procéduralement au lancement. L'interface est en français.

Le jeu se **termine** comme l'original : on survit, on part dans le Nether chercher des bâtons de Blaze, on fabrique des yeux de l'Ender, on trouve le fort, on active le portail de l'End, on vainc l'**Ender Dragon**, puis on traverse le portail de sortie pour voir l'épilogue et le générique.

## Jouer

- **Le plus simple** : ouvrez `dist/minecraft.html` dans un navigateur récent (Chrome, Edge, Firefox, Safari 15+). C'est un fichier unique et autonome, il fonctionne même hors ligne (double-clic).
- **Version de développement** (modules ES) : servez le dossier avec un serveur statique, par exemple `npm run serve`, puis ouvrez <http://localhost:8080>.
- Reconstruire le fichier unique : `npm install` puis `npm run build`.

## Commandes

| Touche | Action |
| --- | --- |
| ZQSD / WASD (touches physiques) | Se déplacer |
| Espace | Sauter, nager ; double appui : voler (créatif) |
| Maj gauche | S'accroupir (on ne tombe pas des bords) |
| Ctrl ou double appui sur Z/W | Sprinter |
| Clic gauche | Miner, attaquer |
| Clic droit | Poser, utiliser, manger, tirer à l'arc, ouvrir |
| Clic molette | Choisir le bloc visé |
| 1-9, molette | Barre d'action |
| E | Inventaire (livre de recettes intégré) |
| Q / Ctrl+Q | Jeter un objet / la pile |
| T ou / | Chat et commandes (`/help`) |
| L | Progrès |
| C | Zoom |
| F1 / F2 / F3 / F5 | Masquer l'interface / capture / débogage / vue à la 3e personne |
| Échap | Pause, options, guide ; dans l'inventaire, un coffre, la table de craft ou le chat : ferme la fenêtre et revient au jeu |

**Toutes les touches se changent** dans *Options → Commandes*, y compris les boutons de la souris (clic, molette, boutons latéraux). Les conflits s'affichent en rouge. S'accroupir et sprinter peuvent passer en mode « basculer ».

Dans l'inventaire (comme dans Minecraft) : Maj+clic pour un déplacement rapide, clic droit pour prendre la moitié ou déposer un par un, **clic droit maintenu en glissant pour déposer un objet dans chaque case survolée**, clic gauche maintenu en glissant pour répartir la pile à parts égales, double-clic pour rassembler, touches 1-9 pour échanger avec la barre d'action. Le **livre de recettes** (à gauche) liste toutes les recettes et les place dans la grille d'un clic.

Si le navigateur refuse le verrouillage de la souris (page intégrée dans une autre), maintenez un bouton de la souris enfoncé et déplacez-la pour regarder autour de vous.

**Sur téléphone / tablette** (commandes à la Minecraft Bedrock, alignées automatiquement sans chevaucher la barre d'action). Le jeu s'affiche toujours **en paysage** : au premier appui il passe en plein écran (la barre d'adresse disparaît) et verrouille l'orientation quand le navigateur le permet (Android) ; sinon, si le téléphone est tenu en portrait, l'affichage est tourné d'un quart de tour. Sur iPhone, Safari n'a pas de plein écran : utilisez Partager → « Sur l'écran d'accueil » et lancez le jeu depuis l'icône (plein écran, sans barre d'adresse). Pour cela, gardez `manifest.webmanifest`, `icon-192.png` et `icon-512.png` à côté de `minecraft.html` sur le site.

| Geste | Action |
| --- | --- |
| Pouce gauche | Joystick qui apparaît sous le doigt ; poussé à fond vers l'avant : sprint |
| Glisser à droite | Regarder autour de soi |
| Appui bref à droite | Frapper la créature visée, sinon poser / utiliser / ouvrir |
| Doigt immobile à droite (0,35 s) | Miner le bloc visé tant que le doigt reste posé (frappe répétée sur une créature ; manger, boire ou bander l'arc si on tient cet objet) |
| ⤒ / ⇩ / ⇣ | Sauter (double appui : voler en créatif) / s'accroupir (bascule) / jeter un objet |
| Barre d'action | Toucher une case pour la choisir, appui long pour jeter un objet |
| 🎒 💬 ⛶ ⏸ | Inventaire, chat, plein écran, pause |
| Chat | Entrée : envoyer ; toucher le jeu à côté : fermer |
| Inventaire | Appui bref : prendre / poser ; appui long : prendre la moitié ou poser un objet ; glisser avec un objet en main : un objet par case ; glisser une pile : la déplacer ; ⇄ : déplacement rapide ; ✕ : fermer |

## Contenu

**Monde**
- Terrain infini généré par bruit simplex : océans, plages, rivières, plaines, forêts, forêts de bouleaux, taïgas, plaines et taïgas enneigées, déserts, marais, montagnes enneigées.
- Grottes (tunnels et cavernes), lacs de lave souterrains, minerais (charbon, fer, or, redstone, lapis, diamant, émeraude), granite / diorite / andésite.
- Arbres (chêne, bouleau, sapin, grands chênes), cactus, canne à sucre, fleurs, herbes, citrouilles, pastèques.
- Villages avec maisons, forge, bibliothèque, église, champs cultivés, puits, villageois et golem de fer.
- Donjons avec générateur de monstres et coffres, fort souterrain avec bibliothèque et salle du portail de l'End.
- Cycle jour/nuit, soleil, lune, étoiles, nuages, pluie, neige, orages.
- Éclairage par propagation (soleil et torches), occlusion ambiante, eau et lave qui s'écoulent (sources infinies, obsidienne, pierre taillée), sable et gravier qui tombent, feu qui se propage, TNT.

**Survie**
- Santé, faim et saturation, régénération, famine, dégâts de chute, noyade, lave, feu, étouffement, cactus, vide.
- Minage avec vitesses et niveaux d'outils fidèles (bois, pierre, fer, or, diamant), durabilité, outils adaptés.
- Artisanat 2×2 et 3×3 (plus de 130 recettes), four (44 cuissons) avec combustibles et expérience, coffres, coffre de l'Ender. Plus de 120 blocs et 260 objets.
- Armures (cuir, fer, or, diamant), arc et flèches, épées, haches, nourritures variées.
- Agriculture (houe, graines, blé, poudre d'os, pousses d'arbres), élevage et reproduction des animaux, cisailles, seaux (eau, lave, lait).
- Lits (passer la nuit, point d'apparition ; ils explosent dans le Nether et l'End), portes, trappes, échelles, escaliers, dalles, barrières, vitres, lanternes, gâteau.
- Expérience et niveaux, table d'enchantement avec bibliothèques (20 enchantements), livres enchantés applicables dans la grille d'artisanat.
- Alambic et potions (soin, régénération, force, rapidité, résistance au feu, vision nocturne).
- Commerce avec les villageois (fermier, bibliothécaire, prêtre, armurier, forgeron d'outils).

**Créatures** (IA avec recherche de chemin A*)
- Passives : cochon, vache, mouton (tonte, broute l'herbe), poulet (pond des œufs), villageois, golem de fer.
- Hostiles : zombie, squelette (tire à l'arc), creeper (explose), araignée (grimpe aux murs), Enderman (téléportation, n'aime pas qu'on le regarde), slime.
- Nether : piglin zombifié (colère de groupe), Ghast (boules de feu renvoyables), Blaze (rafales de feu), Wither squelette, cube de magma.
- L'**Ender Dragon** : vol circulaire, piqués, boules de feu, souffle, perchage sur la fontaine, soins par les cristaux de l'End, destruction de blocs, mort spectaculaire.

**Dimensions**
- Le **Nether** (portails d'obsidienne de 2×3 à 21×21, correspondance des coordonnées ×8), avec forteresses, générateurs de Blazes, pierre lumineuse, quartz, sable des âmes, lave.
- **L'End** : île principale, 10 piliers d'obsidienne avec cristaux (dont deux en cage), plateforme d'arrivée, portail de sortie, œuf de dragon, îles extérieures.

**Graphismes : mode shader** (*Options → Shaders*, préréglages Bas / Moyen / Élevé / Ultra)
- Rendu HDR avec correction tonale, adaptation de l'œil (on voit mieux après quelques secondes dans le noir).
- Ombres dynamiques du soleil et de la lune (carte d'ombres déformée pour plus de détails près du joueur, filtrage doux), créatures comprises.
- Eau réaliste : vagues, réflexions en espace écran, réfraction, absorption selon la profondeur, reflets du soleil.
- Feuillage, herbes et cultures qui ondulent au vent ; lumières (pierre lumineuse, lave, torches) avec halo (bloom).
- Ciel avec diffusion atmosphérique, nuages volumétriques éclairés, rayons de soleil ; brume et lumière des torches chaude.
- Réglages : portée et qualité des ombres, réflexions, ondulation, bloom, rayons, vignette, exposition, saturation.

**Méta**
- Mondes multiples sauvegardés dans le navigateur (IndexedDB) : blocs modifiés, coffres, fours, inventaire, progression, état de l'End.
- Modes survie, créatif (inventaire créatif avec recherche et œufs d'apparition) et spectateur ; 4 difficultés.
- 38 progrès qui guident jusqu'à la fin, guide de survie intégré, épilogue original et générique.
- Commandes : `/help`, `/gamemode`, `/give`, `/tp`, `/time`, `/weather`, `/locate fort|forteresse|village`, `/summon`, `/effect`, `/enchant`, `/xp`, `/difficulty`, `/gamerule`, `/spawnpoint`, `/home`, `/top`, `/seed`…
- Options en onglets (Vidéo, Shaders, Son, Commandes, Jeu) : distance d'affichage jusqu'à 32 chunks, champ de vision, luminosité, échelle de l'interface, résolution, particules, feuillage, éclairage lissé, nuages, volumes séparés (musique, effets, ambiance), sensibilité, touches, règles du jeu…
- Audio 100 % procédural : chaque bruitage est synthétisé au lancement en plusieurs variantes (grains pour le gravier, l'herbe, le sable et la neige ; synthèse modale pour le bois, la pierre, le métal et le verre ; voix à formants pour les créatures ; corde pincée pour l'arc). Tous les bruitages sont mis au même niveau de sonie perçue (pondération proche de l'oreille humaine), avec des aigus adoucis et des attaques moins sèches. Son spatialisé, réverbération dans les grottes, sons étouffés sous l'eau, ambiances de pluie, du Nether et de l'End, compresseur. Musique générative au piano (timbre additif réaliste) avec progressions d'accords, mélodies et nappes : elle joue dès l'écran titre, s'enchaîne en fondu selon l'endroit (Surface, Nether, End) et les pauses entre morceaux se règlent (aucune, courtes, longues comme Minecraft).

## Comment finir le jeu

1. Récoltez du bois, fabriquez une table de craft, des outils, un four et des torches.
2. Trouvez du fer, puis des diamants (sous la couche 16) et fabriquez une pioche en diamant.
3. Minez de l'obsidienne (ou versez de l'eau sur de la lave source), construisez un cadre de 4×5 et allumez-le avec un briquet.
4. Dans le Nether, trouvez une forteresse et tuez des Blazes pour obtenir des bâtons de Blaze.
5. Obtenez des perles de l'Ender (Endermen, prêtres des villages, coffres des forts).
6. Fabriquez des yeux de l'Ender (poudre de Blaze + perle) et lancez-les : ils volent vers le fort.
7. Dans la salle du portail, placez un œil dans chaque cadre vide.
8. Dans l'End, détruisez les cristaux (des flèches suffisent), puis frappez le dragon, surtout à la tête quand il se pose.
9. Sautez dans le portail de sortie pour voir la fin.

Astuce : `/locate fort` et `/locate forteresse` donnent les coordonnées des structures.

## Performances

- **Sons plus légers** : une fois calculés, les sons sans aigus passent à 22 kHz, les queues inaudibles sont coupées et la copie de travail est libérée dès que le son est prêt à jouer. Les bruitages occupent environ 22 Mo au lieu de 37 Mo.
- **Textures peintes par aplats** (5 tons au plus par matière) au lieu d'un grain pixel par pixel : elles scintillent moins au loin. Chaque niveau de détail part vers la carte graphique en un seul envoi.
- **Calculs en parallèle** : la génération du terrain, l'éclairage interne des chunks, le maillage des sections et la synthèse des sons tournent dans des Web Workers (jusqu'à 4 cœurs). Le fil principal ne fait plus que raccorder la lumière aux bords et envoyer la géométrie à la carte graphique. Les sections voisines du joueur sont remaillées immédiatement pour que poser ou casser un bloc reste instantané. Sans workers (très vieux navigateurs), tout repasse automatiquement sur le fil principal.
- **Grottes invisibles masquées** : chaque section de 16³ blocs connaît les faces reliées par des blocs non opaques ; un parcours depuis la caméra (comme dans Minecraft) ne dessine que ce qui peut être vu. En surface, le sous-sol n'est plus dessiné, et l'ordre avant → arrière évite de dessiner des pixels cachés.
- **Mode shader** : la carte d'ombres du terrain est gardée en cache et recalculée seulement quand le soleil bouge assez, quand le joueur change de zone ou quand un chunk proche change ; seules les créatures sont redessinées à chaque image.
- **Pas de saccades** : la sauvegarde automatique n'écrit que les chunks changés depuis la dernière fois, par petits paquets entre deux images (format compact) ; la recherche de chemin des monstres partage un budget de 2 ms par tick ; les créatures à plus de 64 blocs sont simulées un tick sur quatre ; les maillages reçus des workers sont envoyés à la carte graphique dans un budget par image ; l'interface réutilise ses éléments et ses icônes ne provoquent plus de synchronisation avec la carte graphique.
- **Résolution dynamique** (Options → Vidéo, désactivée par défaut) : baisse la résolution de rendu quand le jeu reste sous 38 images/s, puis la remonte.
- Mesures (vol rapide à 20 blocs/s, distance 10) : temps du fil principal par image **13,6 ms → 3,3 ms** en moyenne, pire image **32 ms → 14 ms** ; chargement des chunks **≈ 9 ms → 0,3 ms** par image ; raccord de la lumière **0,6 ms → 0,05 ms** par chunk.

## Architecture

```
src/
  core/      maths (matrices, frustum), bruit simplex, constantes, pool de workers
  worker/    code des workers (génération, éclairage interne, maillage, sons)
  data/      identifiants, blocs, objets, recettes
  world/     chunks, monde, lumière, fluides et comportements des blocs, explosions
  world/gen/ générateurs (Surface, Nether, End), arbres et minerais, structures
  gfx/       textures procédurales, mesher, renderer WebGL2, shaders, ciel, particules, modèles d'entités,
             mode shader (fancy.js : ombres, eau, bloom, post-traitement)
  entity/    entités, créatures et IA, projectiles, dragon, apparition, recherche de chemin
  game/      boucle de jeu, entrées et touches configurables, interactions, portails, audio (sfx.js : synthèse
             des bruitages), sauvegarde, progrès, enchantements, commandes
  ui/        interface (HUD, inventaires, menus), icônes, épilogue
tools/       build (fichier unique), tests automatisés dans Chromium
```

Le monde tourne à 20 ticks par seconde comme l'original ; le rendu interpole les positions entre deux ticks. Les chunks (16×128×16) sont découpés en sections de 16³ maillées à la demande avec éclairage lissé.

## Tests

Les tests lancent le jeu dans Chromium sans interface (Playwright). À faire une seule fois :

```
npm install
npx playwright install chromium
```

Sous Linux, s'il manque des bibliothèques système : `npx playwright install --with-deps chromium`. Pour que `logic-test`, `feature-test` et `menu-test` utilisent un Chrome déjà installé, indiquez son chemin dans la variable `CHROMIUM_PATH`.

GitHub lance aussi ces tests tout seul à chaque push et à chaque pull request (`.github/workflows/tests.yml`), sauf les mesures de vitesse (`perf-test`, `hitch-test`, `profile`, `bench`). Le résultat s'affiche dans l'onglet Actions et en bas de chaque pull request.

Ensuite :

- `node tools/logic-test.mjs` rejoue toute la progression (artisanat, four, minage, portails, yeux de l'Ender, dragon, générique, sauvegarde) ;
- `node tools/feature-test.mjs` vérifie les autres mécaniques (lit, portes, TNT, creeper, squelette, zombie, seaux, agriculture, apparitions, enchantement, commerce, alambic, mort) ;
- `node tools/menu-test.mjs` parcourt les menus avec de vrais clics (dont le changement d'une touche) ;
- `node tools/touch-test.mjs [page] [téléphone] [étape]` simule un téléphone à écran tactile (paysage, portrait, petit écran) et vérifie toutes les commandes au doigt ;
- `node tools/perf-test.mjs [page] [distance]` mesure le temps du fil principal pendant un vol rapide ; `node tools/profile.mjs` affiche les fonctions les plus coûteuses (profileur de Chrome) ; `node tools/bench.mjs` mesure génération, éclairage et maillage dans Node ;
- `node tools/hitch-test.mjs` repère les images lentes (marche, sauts, nuit avec monstres, sauvegarde) et indique quelle partie du code les cause ; `node tools/sound-analysis.mjs` affiche la sonie et la part d'aigus de chaque bruitage ;
- `node tools/music-test.mjs` vérifie que la musique joue au menu puis s'enchaîne en jeu ;
- `node tools/shader-test.mjs` synthétise tous les sons et fait des captures du mode shader (jour, coucher de soleil, nuit, eau, ombres) ;
- `node tools/smoke-test.mjs <scénario>` produit des captures (`tour`, `mobs`, `ui`, `nether`, `end`, `stronghold`, `village`, `night`, `items`…).

## Avertissement

Projet de fan non officiel, sans lien avec Mojang ni Microsoft. Aucun élément de Minecraft (textures, sons, code) n'est utilisé : tout est recréé. L'épilogue de fin est un texte original.
