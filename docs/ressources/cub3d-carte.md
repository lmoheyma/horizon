# cub3D : carte pédagogique (matière pour Horizon)

> Règle de cette carte (« règle anti-corrigé ») : on explique les mathématiques et les mécanismes, on fait **calculer à la main** sur **un seul rayon** et une ou deux cases, et on fait expérimenter la MiniLibX sur des programmes **jouets** qui ne sont pas cub3D (une texture qu'on lit, une touche tenue, la souris, une boucle qu'on chronomètre). On ne donne **jamais** la solution ni du code C qui résout une partie du sujet : pas de raycaster (pas de boucle sur les colonnes de l'écran, pas de DDA écrit qui avance de case en case dans une carte, pas de calcul de distance perpendiculaire assemblé), pas de parser `.cub` (ni lecture des éléments, ni découpage des couleurs, ni contrôle de carte fermée), pas de déplacement du joueur ni de tracé de colonne de mur. Un script `awk` qui calcule les intersections d'**un** rayon passé en dur avec les lignes de la grille, sans carte et sans test de mur, sert de vérification : la fusion des deux listes, le test de mur et le choix de la face se font **à la main**. Les fichiers `.cub` du banc ne sont lus que par `cat -A` et `awk length`, pour **observer** ce qu'ils contiennent. La MiniLibX (compiler, fenêtre, images, événements, fermeture) **renvoie** aux pages so_long au lieu d'être répétée. Bout à bout, les pages ne doivent pas redonner le programme (§5.B.1).
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet **v12.0** fourni par l'auteur (version de l'intra, 19 pages, PDF créé le 2026-01-07).
> - **[fiche]** : lu dans la **capture** publique de la feuille de correction (EXIF du 2023-01-31, voir 2.1).
> - **[man]** : lu dans une man page de la MiniLibX (`man/man3` du dépôt 42Paris/minilibx-linux), dans `mlx.h`, ou dans une man page Linux.
> - **[source]** : lu dans le code source de la MiniLibX Linux (commit `f07d00f`, celui du banc).
> - **[lu]** : lu dans une ressource publique citée en §3 (tutoriels, Wikipedia, testers, cartes Horizon).
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous.
> - **[déduit]** : mon raisonnement ou un calcul fait à la main, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-11-08.
>
> **Banc de test** : le banc de so_long, **partagé**, sans paquet ajouté (pas de `scripts/verifier-docs-cub3d.Dockerfile`).
> - **amd64 + X11** : image `horizon-docs-verif-so_long:22.04-amd64` (Dockerfile `scripts/verifier-docs-so_long.Dockerfile` de la branche `concepts-so_long`) : Ubuntu 22.04, `cc` = gcc **11.4.0**, glibc **2.35**, valgrind **3.18.1**, **mawk 1.3.4** (le seul `awk` de l'image ; ni `bc` ni `python3`), Xvfb, `xdotool`, `x11-utils` (sans `xset`), et la **MiniLibX Linux** de 42Paris au commit **`f07d00f`** compilée dans `/opt/minilibx-linux`. Lancée avec `--platform linux/amd64 --init` sur un Mac à puce Apple, donc **émulée par Rosetta**.
> - Pas d'arm64 ni de macOS : rien ici ne dépend des numéros de fd ; la MiniLibX macOS n'est ni compilée ni lancée (même réserve que les cartes so_long §5.A.6 et fract-ol). Tout ce qui la concerne est [lu] ou [à vérifier].
> - **Forme de lancement des pages** : `docker run --rm --init --platform linux/amd64 IMAGE bash --posix -c '<commande>'`, timeout 20 s. Une commande graphique lance `Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9`, attend `xdpyinfo` (au plus 10 essais de 0,5 s), lance le programme, puis `kill $x`. Jamais `xvfb-run` en fin de commande (piège de banc, carte so_long en-tête).
> - **Durées mesurées sous la forme exacte d'une page**, le 2026-11-08, sous la charge du moment : compiler et lancer `texel.c` (MiniLibX, Xvfb) **1,33 s, 1,16 s, 1,17 s** ; un `awk` sur un rayon **0,58 s** [testé]. Loin des 20 s.
>
> **Ce que le banc sait faire** [testé] : compiler avec `-lmlx -lXext -lX11 -lm`, charger des xpm et lire leurs texels, recevoir de vraies touches et de vrais mouvements de souris envoyés par `xdotool` (XTest), lire l'état de la répétition des touches du serveur X, chronométrer `mlx_loop` avec `gettimeofday`.
>
> **Ce qu'il ne sait pas faire** : ni écran, ni gestionnaire de fenêtres, ni œil. On ne voit aucune image, et cette carte n'en dessine aucune de cub3D (règle ci-dessus). Les essais au clavier et à la souris passent par `xdotool` et des `sleep` bornés : **preuve au banc**, pas de `verif` de page (le brief exclut l'interaction et les durées exactes), comme les touches de so_long (so_long §5.B.8).
>
> Lancement : `./run.sh tN.sh` (Annexe A), un script par groupe d'essais, chaque programme sous `timeout`.

---

## 1. Sujet

### 1.0 Version de l'intra : 12.0 (PDF fourni par l'auteur) [sujet]

Le PDF fait 19 pages (18 numérotées), créé le **2026-01-07** (métadonnées, le même jour que so_long, FdF et fract-ol v5.0). Titre « cub3D », sous-titre « My first RayCaster with miniLibX », « Version: 12.0 ». Résumé : « This project is inspired by the world-famous Wolfenstein 3D game, which is considered the first FPS ever created. It will enable you to explore ray-casting. Your goal will be to make a dynamic view inside a maze, where you will have to find your way. »

| Chapitre | Titre | Page |
|---|---|---|
| I | Foreword (Wolfenstein 3D, avec un encadré sur le contexte historique du jeu) | 2 |
| II | Goals | 4 |
| III | Common Instructions | 5 |
| IV | AI Instructions | 7 |
| V | Mandatory part - cub3D | 9-12 |
| VI | Readme Requirements | 13 |
| VII | Bonus part | 14 |
| VIII | Examples (cinq images) | 15-17 |
| IX | Submission and peer-evaluation (modification du code pendant la soutenance) | 18 |

**Ce qui change par rapport aux projets précédents (à dire en tête de la Vue d'ensemble)** :
- **Peut se faire à deux** : la capture de la fiche montre une équipe de deux (« You should evaluate 2 students in this team ») et un flag « Incomplete group » [fiche] ; le sujet ne dit rien de la taille du groupe [sujet]. Seul ou à deux : [à vérifier sur l'intra] (§5.A.10).
- **Des mathématiques sans les « specifics »** : « cub3D is a remarkable playground to explore the playful practical applications of mathematics without having to understand the specifics. With the help of numerous documents available on the internet, you will use mathematics as a tool to create elegant and efficient algorithms. » [sujet]. Le sujet ne décrit **pas** l'algorithme : il renvoie à « the ray-casting principles mentioned earlier » (le résumé) et à Internet.
- **`printf` est autorisé** (contrairement à so_long, qui ne permet que `ft_printf` ou un équivalent recodé) ; `-lm` aussi, comme FdF et fract-ol [sujet].
- **Le Makefile a une règle `bonus` dans le tableau** : « Makefile: all, clean, fclean, re, bonus » [sujet].
- **« Files to Submit: All your files »** : pas de liste ; les cartes `.cub` et les textures ne sont pas exigées par le tableau [sujet].
- **Un format de fichier à six éléments**, avec ordre libre, lignes vides et espaces permis, et une carte non rectangulaire où les espaces sont « up to you to handle » (1.2).

### 1.1 Versions publiques et écarts

Cinq versions lues :

| Version | Source | Date du PDF |
|---|---|---|
| (sans numéro) | `cub3D.en.subject.pdf` du dépôt public llefranc/42_cub3D | 2020-03-03 |
| 9 | `misc/en.subject (v9).pdf` du dépôt jesuserr/42Cursus_cub3D | 2022-12-01 |
| 10 | `misc/en.subject (v10).pdf` du même dépôt | 2023-08-30 |
| 11.0 | `subject.txt` (texte extrait) du dépôt VelaAndLedioAreThem/Cub3d (poussé le 2025-12-10) | — |
| 12.0 | PDF de l'intra (l'auteur) | 2026-01-07 |

Comparaison mot à mot (texte extrait par `pdftotext -layout`, césures recollées, puis `diff`) [lu ; déduit] :
- **Version de 2020** : un autre projet sur trois points. Élément **`R 1920 1080`** (résolution de la fenêtre), élément **`S`** (texture d'un sprite) et caractère **`2`** dans la carte (« The map must be composed of only 4 possible characters: 0 for an empty space, 1 for a wall, 2 for an item and N,S,E or W […] » ; « Your program must be able to display an item (sprite) instead of a wall. ») ; option **`--save`** (« must save the first rendered image in bmp format when its second argument is "--save" ») ; pas de `printf` ; une liste de bonus de plus de quinze lignes (skybox, HUD, regarder en haut et en bas, sauter, vie, objets, portes secrètes…).
- **De la version 2020 à la v9** : `R`, `S`, `2` et `--save` disparaissent ; `printf` entre dans les fonctions autorisées ; la liste des bonus devient celle d'aujourd'hui (collisions, minimap, portes, sprite animé, souris).
- **De v9 à v10** : un seul ajout, le chapitre « Submission and peer-evaluation ».
- **De v10 à v11.0** : le chapitre **AI Instructions** ; l'encadré sur le contexte historique de Wolfenstein 3D ; **`gettimeofday`** dans les fonctions autorisées ; le paragraphe sur la **modification en soutenance** ; « PERFECT » devient « perfect » ; reformulations sans effet (« Each element (except the map) firsts information is the type identifier » devient « Except for the map, each element must begin with its type identifier »).
- **De v11.0 à v12.0** : le chapitre **Readme Requirements**, et l'en-tête du tableau (« Turn in files », « External functs. » deviennent « Files to Submit », « External Function »). Le reste est identique, mot pour mot.
- **Conséquence** : les règles du `.cub` et de l'affichage n'ont pas changé depuis la v9 (fin 2022). Les tutoriels et testers de **2020-2021** parlent souvent de l'**ancien** format (`R`, `S`, `2`, `--save`) : à reconnaître (2.2) [déduit].

### 1.2 Partie obligatoire (v12.0) [sujet]

**Tableau de rendu** (mot pour mot) :

| | |
|---|---|
| Program Name | `cub3D` |
| Files to Submit | `All your files` |
| Makefile | `all, clean, fclean, re, bonus` |
| Arguments | `a map in format *.cub` |
| External Function | « open, close, read, write, printf, malloc, free, perror, strerror, exit, gettimeofday. » ; « All functions of the math library (-lm man man 3 math). » ; « gettimeofday() » ; « All functions of the MinilibX library. » |
| Libft authorized | Yes |
| Description | « You must create a "realistic" 3D graphical representation of the inside of a maze from a first-person perspective. You have to create this representation using the ray-casting principles mentioned earlier. » |

`gettimeofday` apparaît **deux fois** dans la liste (fin de la première puce, puis puce à part) : coquille sans conséquence [sujet ; déduit].

**Contraintes** (liste exacte) :
- « You must use the miniLibX. Either the version that is available on the operating system, or from its sources. If you choose to work with the sources, you will need to apply the same rules for your libft as those written above in Common Instructions part. »
- « The management of your window must remain smooth: changing to another window, minimizing, etc. »
- « Display different wall textures (the choice is yours) that vary depending on which side the wall is facing (North, South, East, West). »
- « Your program must be able to set the floor and ceiling colors to two different ones. »
- « The program displays the image in a window and respects the following rules: »
  - « The left and right arrow keys of the keyboard must allow you to look left and right in the maze. »
  - « The W, A, S, and D keys must allow you to move the point of view through the maze. »
  - « Pressing ESC must close the window and quit the program cleanly. »
  - « Clicking on the red cross on the window's frame must close the window and quit the program cleanly. »
  - « The use of images of the minilibX library is strongly recommended. »
- « Your program must take as a first argument a scene description file with the .cub extension. »
  - « The map must be composed of only 6 possible characters: 0 for an empty space, 1 for a wall, and N,S,E or W for the player's start position and spawning orientation. » Exemple (5 lignes de 6 caractères) : `111111` / `100101` / `101001` / `1100N1` / `111111`.
  - « The map must be closed/surrounded by walls, if not the program must return an error. »
  - « Except for the map content, each type of element can be separated by one or more empty lines. »
  - « Except for the map content which always has to be the last, each type of element can be set in any order in the file. »
  - « Except for the map, each type of information from an element can be separated by one or more spaces. »
  - « The map must be parsed as it looks in the file. Spaces are a valid part of the map and are up to you to handle. You must be able to parse any kind of map, as long as it respects the rules of the map. »
  - « Except for the map, each element must begin with its type identifier (composed by one or two characters), followed by its specific information in a strict order: » `NO ./path_to_the_north_texture`, `SO ./path_to_the_south_texture`, `WE ./path_to_the_west_texture`, `EA ./path_to_the_east_texture` ; « Floor color: F 220,100,0 · identifier: F · R,G,B colors in range [0,255]: 0, 255, 255 » ; « Ceiling color: C 225,30,0 » (même texte).
  - Exemple « minimalist » : les quatre textures, une ligne vide, `F` et `C`, une ligne vide, puis une carte de **14 lignes** de longueurs **différentes** (29 à 33 caractères, les quatre premières précédées de 8 espaces, deux espaces **à l'intérieur** des deux dernières lignes : `11110111 1110101 101111010001`), joueur `N`.
  - « If any misconfiguration of any kind is encountered in the file, the program must exit properly and return "Error\n" followed by an explicit error message of your choice. »

**Ce que le sujet ne dit pas** (important pour ne rien lui attribuer) [sujet ; relu en entier] :
- **La taille de la fenêtre** : rien (la version 2020 avait `R`). Ni minimum, ni maximum, ni redimensionnement [§5.B.9].
- **L'angle de vue (FOV)**, la vitesse de déplacement et de rotation : rien.
- **Quelle texture va sur quelle face** : « vary depending on which side the wall is facing (North, South, East, West) ». « Facing » peut se lire « la face orientée vers le nord » ou « le mur qu'on voit en regardant vers le nord » : ce sont deux faces opposées (concept 7, §5.B.4).
- **Où écrire `Error\n`** (stdout ou stderr) et **le code de retour** : « exit properly and return "Error\n" » seulement. `perror` et `strerror` (autorisés) écrivent ou préparent pour stderr [sujet ; déduit ; §5.B.5].
- **Le nombre de joueurs** : « N,S,E or W for the player's start position » au singulier ; le sujet n'écrit pas « exactly one » ni « at least one » [§5.B.6].
- **Les lignes vides** dans ou après la carte : le sujet permet les lignes vides entre éléments « Except for the map content » ; il ne dit rien des lignes vides **après** la carte [§5.B.6].
- **Les tabulations**, le `\r` (fins de ligne Windows), l'absence de `\n` final, les espaces **avant** l'identifiant ou **après** le chemin de texture : rien.
- **« one or more spaces »** : la triple `220,100,0` est-elle **une** information (pas d'espace permis à l'intérieur) ou trois (`220, 100, 0`) ? Rien [§5.B.7].
- **Le format des textures** : « wall textures (the choice is yours) » ; rien n'impose le xpm, mais la MiniLibX Linux ne charge que du xpm (`mlx_xpm_file_to_image`, `mlx_xpm_to_image` ; aucune fonction png dans `mlx.h`) [source ; testé : `grep -c png mlx.h` → 0].
- **L'extension** : « with the .cub extension » ; rien sur `.cub` seul, `carte.cub.cub`, `carte.CUB` [§5.B.8]. La fiche précise « if the filename doesn't end with the .cub extension » (2.1).
- **Les collisions** : elles sont dans le **bonus** (« Wall collisions. »). Le sujet obligatoire ne dit pas que le joueur doit être arrêté par les murs. Mais « Your functions should not quit unexpectedly » : un joueur qui sort de la carte fait lire hors du tableau (concept 8) [sujet ; déduit ; §5.B.10].
- **La vitesse d'affichage** : « smooth » pour la fenêtre seulement ; c'est la fiche qui demande que l'affichage soit « smooth » pendant les déplacements (2.1).

### 1.3 Fonctions externes autorisées [sujet]

`open, close, read, write, printf, malloc, free, perror, strerror, exit, gettimeofday`, toute la bibliothèque mathématique (`-lm` : `cos`, `sin`, `sqrt`, `fabs`, `floor`, `atan2`…), **toutes** les fonctions de la MiniLibX, et la libft. Pas de `fopen`/`getline` (ceux du banc ne servent qu'à observer), pas de `strtod`/`atof` de la libc [sujet ; déduit]. Pour lire le `.cub`, la get_next_line de l'étudiant convient (`read`, `malloc`, `free`) [déduit ; carte get_next_line].

« All functions of the MinilibX library » : même question que so_long sur les fonctions internes `mlx_int_*` (carte so_long §1.3, §5.A.7). Les fonctions de **X11** appelées directement (`XAutoRepeatOff`…) ne sont pas dans la liste [déduit].

### 1.4 Bonus (chapitre VII) [sujet]

Encadré : « Bonuses will be evaluated only if your mandatory part is perfect. By perfect we naturally mean that it needs to be complete, that it cannot fail, even in cases of nasty mistakes such as incorrect usage, etc. It means that if your mandatory part does not obtain ALL the points during the grading, your bonuses will be entirely IGNORED. »

Liste exacte : « Wall collisions. », « A minimap system. », « Doors which can open and close. », « Animated sprites. », « Rotate the point of view with the mouse. »

Encadrés : « You will be able to create better games later do not waste too much time! » ; « You are allowed to use other functions or add symbols on the map to complete the bonus part as long as their use is justified during your evaluation. You are also allowed to modify the expected scene file format to fit your needs. Be smart! »

Les images du chapitre VIII montrent des bonus **hors liste** (sol et plafond texturés, HUD, barre de vie, ombre, arme) : ce sont des exemples, pas des exigences [sujet ; déduit].

### 1.5 Chapitres IV, VI, IX [sujet]

- **IV « AI Instructions »** : même texte que libft, ft_printf, get_next_line et so_long. Rien de propre à cub3D.
- **VI « Readme Requirements »** : `README.md` à la racine ; première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec l'usage de l'IA) ; « Your README must be written in English. » ; « Any required additions will be explicitly listed below. » : **aucun ajout** n'est listé pour cub3D.
- **IX « Submission and peer-evaluation »** : modification en soutenance possible « if it is mentioned in the evaluation guidelines », « feasible within a few minutes », par exemple « modify a display, or adjust a data structure to store new information ».

### 1.6 Règles communes (chapitre III) qui comptent pour cub3D [sujet]

- Norm, bonus compris ; une erreur de norme = 0.
- Pas de crash « except for undefined behavior » : le sujet n'en déclare **aucun** ; un `.cub` invalide doit donner `Error\n` et une sortie propre.
- « All heap-allocated memory must be properly freed when necessary. Memory leaks will not be tolerated. » : la MiniLibX alloue aussi (connexion, fenêtre, images, textures) ; carte so_long §2.3 et page `fermer-proprement`.
- Makefile : `-Wall -Wextra -Werror`, `cc`, pas de relink, règles `$(NAME) all clean fclean re`, règle `bonus` « which will add all the various headers, libraries, or functions that are not allowed in the main part of the project ». Fichiers `_bonus.{c/h}` « unless the subject specifies otherwise » : le chapitre VII ne dit rien des fichiers [déduit : garder `_bonus`].
- **libft et MiniLibX** : la libft se copie dans un dossier `libft` avec son Makefile ; si l'étudiant compile la MiniLibX depuis ses sources, « the same rules » s'appliquent (dossier, Makefile appelé par le sien) [sujet]. Le relink par une règle `.PHONY` qui lance le `make` de la MiniLibX est le piège classique (carte so_long §2.3).

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, dossier `Cursus/Cub3d` (<https://github.com/wormav/42_eval/tree/main/Cursus/Cub3d>). Une **capture d'écran** (`img/all.jpg`, 540 × 9256) de l'intra, en anglais, datée par ses métadonnées EXIF du **2023-01-31** ; le dépôt Git affiché est sur `vogsphere.42lausanne.ch`. Plus une transcription `index.html`. Ajoutées au dépôt le 2025-01-30. J'ai relu la capture en entier, par morceaux.

**La transcription n'est pas fidèle à la capture** [lu] :
- elle écrit deux fois « A window must open at the launch of the program. » et **perd** la phrase de la capture « It must stay open during the whole execution. » ;
- elle ajoute le flag « Can't support / explain code », absent de la capture, et **oublie** le flag « Incomplete group » ;
- son formulaire HTML pointe vers une URL de Philosophers (copie d'une autre fiche).
La carte cite donc la **capture**.

Contenu de la capture [fiche] :
- **Introduction et Guidelines** : les règles habituelles, dont « Remember that for the duration of the defense, no segfault, no other unexpected, premature, uncontrolled or unexpected termination of the program, else the final grade is 0. » ; « You should never have to edit any file except the configuration file if it exists. » ; « Any memory allocated on the heap must be properly freed before the end of execution. You are allowed to use any of the different tools available on the computer, such as leaks, valgrind, or e_fence. »
- **Attachments** : `subject.pdf`, **`minilibx_opengl.tgz`**, **`minilibx_mms_20200219_beta.tgz`**. Deux MiniLibX **macOS**, **pas** d'archive Linux (la fiche so_long de 2023 en fournissait une).
- **Partie obligatoire**, blocs Yes/No :
  - « Executable name » : « Check that the project compiles well (without re-link) when you execute the make command and that the executable name is cub3D. » ;
  - « Configuration file » : « Check that you can configure ALL the following elements in the configuration file. The formating has to be as described in the subject. » (NO, EA, SO, WE, F, C, la carte) ; « Also, check that the program returns an error and exits properly when the configuration file is misconfigured (for example an unknown key, double keys, an invalid path..) or if the filename doesn't end with the .cub extension. If not, the defense is over and use the appropriate flag incomplete work, crash... » ;
  - « Technical elements of the display » : fenêtre ouverte au lancement et pendant toute l'exécution ; « An image representing the inside of a maze must be displayed inside the window. » ; cacher, minimiser, réafficher : « the content of the window must remain consistent » ;
  - « User basic events » (3 tests) : la croix (« at the top left of the window ») ; ESC (« we will accept that another key exits the program, for example, Q ») ; « Press the four movement keys (we'll accept WASD or ZQSD keys) in the order of your liking. Each key press must render a visible result on the window, such as a player's movement/rotation. » ;
  - « Movements » (5 tests) : « The player's spawning orientation on the first image must be in accordance with the configuration file, test for each cardinal orientation (N, S, E, W). » ; « Press the left arrow then the right arrow. The player's view must rotate to the left then to the right as if the player's head was moving. » ; « Press W (or Z) then S. The player's view must go forward and then backward in a straight line. » ; « Press A (or Q) then D. The player's view must go to the left and then to the right in a straight line. » ; « During those four movements, was the display smooth? By smooth we mean is the game "playable" or is it slow. » ;
  - « Walls » (4 tests) : « The wall's texture vary depending on which compass point the wall is facing (north, south, east, west). Check that the textures on the walls and perspective are visible and correct. » ; changer le chemin d'une texture change le rendu ; « Also check that if you set a non-existent path it raises an error. » ; couleurs du sol et du plafond ;
  - « Error management » (4 tests) : « Run the program using numerous arguments and random values. » ; « Check that there are no memory leaks. You can use the top or leaks command in another shell to monitor that the memory use is stable. The memory used must not increase each time an action is made. » ; « Roll either your arm or your face on the keyboard. The program must not show any strange behaviors and it must stay functional. » ; « Modify the map. The program must not show any strange behaviors and it must stay functional if the map is well configured, if not it must raise an error. »
- **Bonus** : « When I'll be older I'll be John Carmack » : « Look at the subject bonus part and add one point for each bonus implemented and fully functional. », note de 0 à 5.
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Invalid compilation, Norme, Cheat, Crash, Incomplete group, Concerning situation, Leaks, Forbidden function.

Conséquences [déduit] :
- **A et D déplacent latéralement** (« go to the left and then to the right in a straight line ») ; ce ne sont **pas** des rotations. Les flèches tournent. Un programme où A/D tournent rate « Movements ».
- **La fiche ne teste pas les murs franchissables** : rien dans « Movements » ne demande de buter contre un mur (c'est le bonus « Wall collisions »). Mais « Modify the map… must stay functional » et le segfault éliminatoire font qu'un joueur qui **sort** de la carte ne doit pas planter (concept 8).
- **« The memory used must not increase each time an action is made »** : une texture chargée, une image créée ou une ligne lue **à chaque image ou à chaque touche** est vue par `top`, même si tout est libéré à la fin.
- **« test for each cardinal orientation »** : le correcteur édite le `.cub` pour mettre `N`, `S`, `E`, `W` ; c'est le test qui attrape le nord et le sud inversés (y vers le bas, concept 4).
- **« invalid path »** et « non-existent path » : un chemin de texture absent doit donner `Error`, **au lancement** (et pas au premier mur affiché).
- **Pas de modification en soutenance, pas de README** : la fiche (2023) précède la v11.0 [à vérifier sur la fiche actuelle].
- **Équipe** : la capture montre deux étudiants évalués et un flag « Incomplete group » ; en équipe, chacun doit pouvoir expliquer tout le code [déduit ; §5.A.10].

### 2.2 Testers publics

| Tester | URL | Ce qu'il teste réellement | Remarques |
|---|---|---|---|
| **Cub3D_tester** (VestaManuyko) | <https://github.com/VestaManuyko/Cub3D_tester> | Tests Criterion (`libcriterion-dev`), 36 fichiers invalides (dont `invalid_extension.cubbb` et `invalid_extension.txt`), 16 valides (dont les fichiers cachés `.a.cub` et `.cub.cub`) [testé : `ls -A`]. Chaque test lance `valgrind --quiet --leak-check=full --error-exitcode=42 --errors-for-leak-kinds=all --trace-children=yes ./cub3D carte`. Invalide : code de sortie **≠ 0** (et ≠ 42, ≠ 255), et **stderr doit commencer par `Error\n`**. Valide : code de sortie **0**. | Le plus récent (dernier commit **2026-04-29**, 28 commits). **Trois conventions de tester** : `Error\n` **sur stderr** ; un code de sortie non nul ; `--errors-for-leak-kinds=all` compte les blocs **still reachable** comme des erreurs. Pas de timeout : `waitpid` sans limite [lu, `tests/exec_program.c`] : pour chaque carte **valide**, une fenêtre s'ouvre et **il faut la fermer à la main** pour que le test se termine. Cartes notables : `F 123, 123, 123` **valide** ; `F 220,1 00,0` invalide ; `F 123, 0000123, 25` (zéros en tête) valide ; chemin de texture **avec un espace** (`./textures/space in filename.xpm`) **valide** ; `diagonal_wall_edge.cub` (coins de la carte en espace, une case `0` touchant un espace **en diagonale** seulement) **valide** ; `N` dans le coin haut gauche de la carte invalide ; extension `.lol` d'une texture invalide. |
| **cub3d_tester** (Tapeky) | <https://github.com/Tapeky/cub3d_tester> | Un script bash de 856 lignes qui **génère** une cinquantaine de `.cub` (textures passées en arguments), lance `./cub3D fichier 2>&1`, vérifie un code de sortie **≠ 0** et que la sortie contient « Error » ; option `--check-leaks` (valgrind, « definitely lost » seulement). | Dernier commit **2025-03-02**. stdout **ou** stderr. **Contredit** Cub3D_tester sur un point : « Texture path with spaces » est attendu **en erreur** (mais le fichier `north texture.xpm` n'existe pas : l'erreur peut venir du chemin absent). Son test « Map with non-rectangular shape » contient une **carte ouverte** (`1001` sous `111111`) : il ne teste pas la forme, mais la fermeture ; une carte non rectangulaire **fermée** est valide (exemple du sujet). Teste aussi BOM, `\r\n`, caractères de contrôle, Unicode, commentaires `#`, `.cub.txt`, `.cubcub`, `.cu`, texture sans droits ou dossier. |
| **cub3D_map_tester** (humblEgo) | <https://github.com/humblEgo/cub3D_map_tester> | 56 cartes invalides (7 textures, 14 couleurs, 35 cartes) passées au programme ; le résultat est à **lire soi-même** (« Return 메세지를 직접 확인 ») ; valgrind en option. | Le plus étoilé (62), créé en **juin 2020**, dernier commit **2022-04-03** (« README에 20220403 기준 과제 내용 반영 »). Fait pour l'**ancien** format : **25 des 35** cartes « MAP » contiennent le caractère **`2`** (sprite de la version 2020), et deux fichiers une ligne `S` [testé : `awk` et `grep` sur le dépôt cloné, hors du banc, commande en Annexe A]. Ces cartes sont invalides en v12.0 **à cause du `2`**, quelle que soit la raison que le test voulait viser (carte ouverte, joueur en double…) : un programme qui refuse le `2` les « réussit » toutes. Les 21 cas de textures et couleurs restent utiles. README : « `F 255, 255, 255`로 주어지는 등 인자 사이에 공백이 있는 경우에는 제대로 작동하도록 처리해주세요! » (accepter les espaces dans la couleur). |
| mlaraki/cub3D_leaks_maps_tester, adbenoit-9/42_cub3D_tester, MichelleJiam/cub3D_tester, romslf/cub3d-tester | voir GitHub | — | Derniers commits **2020-2021** : ancien format (`R`, `S`). Non lus [à vérifier avant de les citer]. |

Conséquences [déduit] :
- Aucun tester ne vérifie le **rendu** (fisheye, textures orientées, déplacements) : c'est le travail du correcteur et de l'étudiant.
- Les testers se **contredisent** (chemin avec espace ; stderr obligatoire ou non) et l'un est **périmé** (format 2020) : on les présente comme des jeux d'essai, avec leurs conventions étiquetées (§5.B.5, §5.B.7).

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes sur la MiniLibX, gcc, glibc, mawk, valgrind et les fichiers sont **[testé]** (programmes en Annexe A, banc amd64). Les lignes sur cub3D décrivent ce qu'attendent le sujet, la fiche ou les testers, ou un calcul fait à la main.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| Effet fisheye | Mur droit à `x = 5`, joueur en `(1,5 ; 2,5)` regardant l'est, écran de 480 px : distance **euclidienne** 3,500 au centre, **3,686** à mi-bord, **4,194** au bord → hauteurs 137, 130, **114** px ; distance au **plan caméra** 3,500 partout → **137** px partout [testé, `fisheye.awk`] | Avec la distance euclidienne, un mur droit s'affiche **bombé** (plus haut au centre). C'est la question de soutenance la plus fréquente. Permadi corrige en multipliant par cos(β) : 4,194 × cos(atan 0,66) = **3,500** [testé ; lu]. |
| FOV « 66° » | Plan de longueur 0,66 et direction de longueur 1 : FOV = 2·atan(0,66) = **66,85°** ; plan 1 → 90° ; 0,577 → 59,97° ; 0,5 → 53,13° [testé, `fov.awk`] | lodev écrit « 2 * atan(0.66/1.0)=66° » [lu] : c'est 66,85°. Le rapport des longueurs fixe l'angle ; si la direction n'est **pas** de longueur 1, le FOV change sans qu'on le voie [déduit]. |
| Rotation à l'envers | Matrice `[cos a, −sin a ; sin a, cos a]` sur `(0, −1)` (le nord, y vers le bas) : a = +0,1 → `(0,0998 ; −0,9950)`, vers l'**est** ; a = −0,1 → vers l'**ouest** [testé, `rot.awk`] | La matrice tourne dans le sens **inverse des aiguilles** quand y monte (Wikipedia, « counterclockwise in a right-handed coordinate system ») [lu]. Dans un tableau de lignes, y **descend** : le même angle positif tourne dans le sens des **aiguilles d'une montre** à l'écran. Flèche gauche avec un angle positif = la vue part à droite. |
| Nord et sud inversés | Avec y vers le bas, le nord est `(0, −1)` ; tourner la direction de +90° donne le côté **droit** de l'écran : N → `(1, 0)`, S → `(−1, 0)`, E → `(0, 1)`, W → `(0, −1)` [testé, `rot.awk`] | Prendre N = `(0, 1)` « parce que le nord est en haut » fait démarrer face au sud ; la fiche teste « each cardinal orientation ». Un plan caméra du **mauvais côté** donne une image **en miroir** (gauche et droite inversées, textures retournées, A et D qui paraissent inversés) [déduit]. |
| Rayon parallèle à un axe | `1.0 / 0` = **inf** en C (double IEEE, pas d'arrêt) ; `inf < 3.0` = 0, `3.0 < inf` = 1 ; mawk : `int(480 / 0)` = **2147483647** sans erreur ; l'`awk` de macOS s'arrête sur « division by zero » [testé en C et mawk ; l'awk de macOS vu sur l'hôte seulement] | Le rayon du centre de l'écran, face au nord, a une composante x **nulle** : « 1 / composante » vaut l'infini, ce qui est **correct** (le rayon ne coupe jamais de ligne verticale). lodev le rappelle : « supports the IEEE 754 floating point standard, which gives the result Infinity » [lu]. |
| 0 × infini | `0 * (1.0 / 0)` = **nan** ; `nan < 3.0`, `nan > 3.0`, `nan == nan` valent **tous 0** [testé, `flottants.c`] | Un joueur **exactement** sur une ligne de la grille (x entier) avec un rayon parallèle à cette ligne : « distance jusqu'à la première ligne » = 0 × inf = NaN, et toute comparaison avec NaN est fausse : le choix « x ou y d'abord » part dans une branche fixe [déduit]. Un départ au centre des cases (x,5) l'évite au premier rendu, pas après un déplacement. |
| `(int)` d'un négatif | `(int)-0.3` = **0** ; `(int)floor(-0.3)` = **−1** ; `(int)2.999999` = 2 [testé] | La conversion **tronque vers zéro** (N1570 6.3.1.4) : une position à −0,3 tombe dans la case 0, pas −1. Ne concerne qu'un joueur ou un rayon sorti de la carte, mais c'est justement là que ça plante [déduit]. |
| Mur très proche | Hauteur `H / d` pour H = 480 : d = 3 → 160 px (lignes 160 à 319) ; d = 1 → 480 ; d = 0,5 → **960** (lignes −240 à 719) ; d = 0,25 → **1 920** [testé, `hauteur.awk`] | Dès que le mur est plus près que 1, la colonne dépasse l'écran : il faut **ramener** début et fin dans `[0, H − 1]` avant d'écrire dans l'image, sinon on écrit hors de l'image (carte FdF, `pixels-dans-une-image`) [déduit]. |
| Distance presque nulle | `480 / 1e-9` = 4,8·10¹¹ ; `(int)` de cette valeur = **−2147483648** (gcc 11 amd64, en -O0 et -O2) [testé] | Convertir en `int` un `double` hors des `int` est un **comportement indéfini** (N1570 6.3.1.4p1) ; sur ce banc il donne INT_MIN, une hauteur **négative** [testé ; lu]. Un joueur collé au mur sans marge peut produire ce cas [déduit]. |
| Ligne de carte plus courte | Grille jouet `111111` / `101` / `111111` : lire `g[1][2]` → `'1'` ; lire `g[1][5]` → valgrind « Invalid read of size 1 », « 1 bytes after a block of size 4 alloc'd » [testé, `ligne_courte.c`] | La carte du sujet a des lignes de 29 à 33 caractères. Regarder la case voisine d'une ligne plus courte, c'est lire **après son `\0`** : valgrind le voit, le programme peut ne rien montrer. Une case au-delà de la fin d'une ligne se traite comme un espace (ou « hors carte ») [déduit]. |
| Lignes de la carte du sujet | `f/sujet.cub` (exemple du sujet recopié) : longueurs `30 30 29 29 0 11 10 0 33 33 33 33 33 33 29 29 29 29 29 31 29 29` ; `wc -l` = 22 [testé] | La carte n'est **pas rectangulaire** et commence par des espaces : « The map must be parsed as it looks in the file ». La ligne du joueur (31) dépasse ses voisines (29) : ses deux dernières cases sont des `1`, qui ont le droit de toucher le vide ; seules les cases `0` et le joueur ne l'ont pas [déduit, relu à la main]. |
| Espaces, tabulation, `\r` | `cat -A f/piege.cub` : `EA ./x/quatre.xpm   $` (espaces après le chemin), `F   220 ,100,0$`, `SO^I./x/quatre.xpm$` (tabulation), deux lignes vides, dernière ligne sans `$` (pas de `\n` final), `wc -l` = 12 pour 13 lignes ; `f/crlf.cub` : `NO ./x/quatre.xpm^M$` [testé] | Ce qu'on ne voit pas dans un éditeur. Le sujet permet « one or more spaces » entre informations ; il ne dit rien des espaces **en fin** de ligne, des tabulations ni du `\r` (§5.B.7). Tapeky teste `\r\n`, BOM et tabulations [lu]. |
| Chemin de texture avec espace final | `mlx_xpm_file_to_image("x/quatre.xpm ")` → **NULL** (le fichier `x/quatre.xpm` existe) [testé, `texel.c`] | `open` cherche un fichier dont le nom finit par un espace. Une ligne `EA ./x/quatre.xpm   ` donne « texture introuvable » si les espaces de fin ne sont pas retirés ; un chemin **avec** un espace au milieu est valide pour Cub3D_tester, erreur pour Tapeky (2.2, §5.B.7). |
| Texture absente, vide, pas xpm, dossier | `mlx_xpm_file_to_image` rend **NULL** dans les quatre cas ; `w` et `h` restent à −1 ; valgrind : « All heap blocks were freed » [testé] | « will return NULL if an error occurs » [man mlx_new_image]. Charger les quatre textures **au démarrage**, tester chaque `NULL`, puis afficher `Error\n` : la fiche demande l'erreur pour un chemin inexistant. Avec une MiniLibX plus ancienne, un xpm **mal formé** pouvait planter au lieu de rendre NULL (carte so_long §2.3, commit `b8de9b4`). |
| Texture de largeur impaire | xpm 13 × 1 : `size_line` **52** ; xpm 4 × 2 : 16 [testé] | Lire un texel avec `size_line` et `bits_per_pixel`, pas `largeur × 4` (carte so_long §2.3, `images-et-tuiles`). |
| Couleur `None` d'un xpm | Pixel `None` lu à **`0xFF000000`** ; rouge `0x00FF0000`, bleu `0x000000FF` [testé, `texel.c` ; source : `mlx_xpm.c`, « if (col==-1) col = 0xFF000000; »] | L'octet de poids fort marque le transparent : utile pour les **sprites** du bonus, piège si on compare les couleurs sans le masquer [déduit]. |
| PNG | `mlx.h` (Linux) : aucune fonction png [source ; testé] | Une texture `.png` ne se charge pas avec la MiniLibX Linux : convertir en xpm. Les archives macOS de la fiche ont leurs propres fonctions [à vérifier]. |
| Couleur hors limites | glibc `atoi` : `"256"` → 256, `"-0"` → 0, `"+12"` → 12, `"  7"` → 7, `"0000123"` → 123, `"12abc"` → **12**, `""` → **0**, `"4294967296"` → **0**, `"4294967551"` → **255**, `"99999999999"` → 1215752191 [testé, glibc 2.35] | Le dépassement d'`atoi` est **indéfini** (N1570 7.22.1) ; la glibc rend ici les 32 bits du bas : `4294967551` passe un contrôle « entre 0 et 255 » et `12abc`, `""` aussi. Le `ft_atoi` de l'étudiant peut se comporter autrement : c'est **le contrôle des caractères** qui protège, pas la valeur rendue [déduit]. Cub3D_tester a `overflow_rgb_value.cub` [lu]. |
| Couleur en entier | `F 220,100,0` → `(220 << 16) \| (100 << 8) \| 0` = **14443520** = `0xDC6400` [testé, arithmétique du shell] | Même codage `0xRRGGBB` que so_long, FdF et fract-ol : renvoi FdF `couleurs-et-degrades`. |
| Touche tenue | `w` tenu 1,5 s (XTest) : **22** KeyPress et **22** KeyRelease ; après `mlx_do_key_autorepeatoff` : **1** et **1** [testé, `tenue.c`, preuve de banc] | Le serveur X **répète** une touche tenue (une paire relâché-appuyé à chaque répétition) après un délai. Déplacer le joueur **dans le hook de touche** donne un pas, une pause, puis une rafale : saccadé. Garder l'état « enfoncée » entre KeyPress et KeyRelease et bouger dans le `loop_hook` donne un mouvement régulier [déduit]. |
| `mlx_do_key_autorepeatoff` | Xvfb sans reset : `global_auto_repeat = On`, puis après un programme qui appelle `mlx_do_key_autorepeatoff` et quitte : **Off** [testé, `repetition.c`] | `XAutoRepeatOff` agit sur **tout le serveur X**, pas sur la fenêtre [source : `mlx_hook.c`]. Sur un bureau, toutes les applications perdent la répétition après la fin du programme, s'il n'appelle pas `mlx_do_key_autorepeaton` sur **chaque** chemin de sortie, erreurs comprises [déduit]. Dans un Xvfb qui se réinitialise au départ du dernier client (réglage par défaut), l'effet disparaît : le premier essai du banc avait l'air propre pour cette raison [testé]. |
| Souris : événement 6 | `mlx_hook(win, 6, 0, …)` : **aucun** appel ; masque `1L << 6` (PointerMotionMask) : `x = 10, y = 20`, puis `30, 40` [testé, `souris.c`, preuve de banc] | Comme pour les touches (carte so_long §2.3), le masque compte sous Linux. |
| `mlx_mouse_move` | Après `mlx_mouse_move(mlx, win, 100, 50)`, `mlx_mouse_get_pos` → `100, 50`, **et** un événement 6 `x = 100, y = 50` arrive [testé] | Bonus souris : recentrer le pointeur **produit un mouvement**. Si chaque mouvement fait tourner la vue de « position − centre », le recentrage lui-même donne un écart nul et c'est sans effet ; mais un calcul « position − position précédente » le compte comme un vrai mouvement [déduit]. Sur Linux, `mlx_mouse_move`, `mlx_mouse_hide` et `mlx_mouse_get_pos` prennent `(mlx, win, …)` [source] ; sur macOS les prototypes diffèrent [à vérifier]. |
| `mlx_mouse_hide` et valgrind | `mlx_mouse_hide` puis `mlx_mouse_show`, tout détruit : « All heap blocks were freed » [testé] | Au commit `f07d00f`, le curseur et le pixmap sont libérés dans la fonction [source : `mlx_mouse.c`]. |
| Coût d'une image | `loop_hook` vide : environ **20 600** tours par seconde ; remplir une image d'une couleur et l'envoyer : ~**6 500** tours/s en 320 × 200, ~**1 960** en 640 × 480, ~**690** en 1280 × 720 ; sous valgrind (320 × 200) : ~380 [testé, `boucle.c`, deux mesures, banc émulé] | Remplir et envoyer une image plein écran coûte de l'ordre de **1,5 ms** ici, loin des 16,7 ms d'une image à 60 par seconde : quand le jeu rame, c'est le **calcul** (un rayon par colonne, un texel par pixel) ou un `mlx_pixel_put` par pixel (160 000 en ~220 ms, carte fract-ol concept 9), pas l'envoi de l'image [déduit]. Un `loop_hook` qui redessine sans arrêt occupe le processeur même quand rien ne bouge [déduit]. |
| Pas trop long | À la main : pas de 0,2 vers l'est depuis `(1,9 ; 2,5)` → `(2,1 ; 2,5)`, case 2 ; un pas ≥ 1 peut **sauter** une case de mur entière [déduit] | Tester seulement la case **d'arrivée** laisse traverser un mur d'une case si le pas est grand (ou si le programme rame et multiplie le pas par le temps écoulé) [déduit]. |
| DDA : deux sens | — | Dans FdF, « DDA » est un algorithme de **tracé de segment** (page `tracer-un-segment`) ; dans cub3D, on appelle DDA le **parcours d'une grille** case par case le long d'un rayon (Amanatides et Woo, 1987, « a variant of the DDA line algorithm ») [lu]. Même nom, deux usages. |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet cub3D v12.0 | PDF de l'intra (fourni par l'auteur) | Exigences exactes | Source primaire. Copies publiques v9, v10, v11.0 : voir 1.1. |
| R2 | Feuille de correction (capture wormav, 2023-01-31) | <https://github.com/wormav/42_eval/tree/main/Cursus/Cub3d> (`img/all.jpg`) | Tests de la soutenance, A/D latéraux, orientations, mémoire stable, archives MiniLibX macOS | Seule copie trouvée ; citer la **capture**, pas `index.html` (2.1). |
| R3 | Lode Vandevenne, « Raycasting » (Lode's Computer Graphics Tutorial) | <https://lodev.org/cgtutor/raycasting.html> | Direction et **plan caméra** comme vecteurs, FOV par le rapport des longueurs, DDA sur une grille avec images, **pourquoi la distance au plan caméra et pas l'euclidienne** (« The fisheye effect is an effect you see if you use the real distance »), rotation par la matrice, textures, note IEEE sur la division par zéro | La référence que tout le monde cite, y compris 42 Docs. **Mais la page contient un raycaster complet** : 25 blocs de code C++ (carte, boucle sur les colonnes, DDA, distance, hauteur de colonne, déplacements avec collisions, textures) qui se traduisent en C presque ligne à ligne [lu]. À ne lire qu'**après** les traces à la main, pour la prose et les figures ; les blocs de code sont un corrigé. Décision ouverte : lien avec cet avertissement, ou principe cité sans lien (§5.B.2). |
| R4 | F. Permadi, « Ray-Casting Tutorial For Game Development And Other Purposes » (1996) | <https://permadi.com/1996/05/ray-casting-tutorial-table-of-contents/> | Version **par angles** (60°, 320 colonnes) : plan de projection, intersections avec les lignes de la grille, distance, « fishbowl effect » corrigé par cos(β), murs texturés, déplacements | Prose et figures ; dans les pages lues (parties 6, 8, 9, 10), le seul bloc préformaté est une formule (« Projected Slice Height = Actual Slice Height / Distance to the Slice * Distance to Projection Plane », partie 9), pas de code [lu]. Une autre façon de penser le même calcul : bon pour vérifier qu'on a compris. La table des matières renvoie à des **démos avec code source** (Java, JavaScript sur GitHub) : ne pas les ouvrir avant d'avoir écrit les siennes. |
| R5 | Amanatides et Woo, « A Fast Voxel Traversal Algorithm for Ray Tracing » (Eurographics 1987) | <http://www.cse.yorku.ca/~amana/research/grid.pdf> | L'origine du parcours de grille utilisé dans les raycasters : en 2D d'abord, `tMaxX`, `tDeltaX`, « a variant of the DDA line algorithm » | Six pages, générique (lancer de rayons en 3D, pas de carte ni de jeu). Contient le **pseudo-code** de la boucle de parcours : à lire après les traces à la main, comme Red Blob Games pour le flood fill de so_long (§5.B.2). |
| R6 | Wikipedia, « Ray casting » (section « Ray casting in early computer games », *Wolfenstein 3D*) | <https://en.wikipedia.org/wiki/Ray_casting> | « a single ray was traced for every column of screen pixels and a vertical slice of wall texture was selected and scaled according to where in the world the ray hits a wall and how far it travels before doing so » | Résumé historique et vocabulaire, sans code [lu]. |
| R7 | Wikipedia, « Rotation matrix » | <https://en.wikipedia.org/wiki/Rotation_matrix> | La matrice 2D et son sens (« counterclockwise […] in a right-handed coordinate system ») | Pour le piège de la rotation inversée quand y descend (2.3) [lu]. |
| R8 | MiniLibX Linux, dépôt 42Paris, et ses man pages | <https://github.com/42Paris/minilibx-linux> (`mlx.h`, `man/man3`) | `mlx_xpm_file_to_image`, `mlx_get_data_addr`, hooks, `mlx_mouse_*`, `mlx_do_key_autorepeat*` | Comme so_long (R3, R4) ; lire `mlx.h` en entier. |
| R9 | 42 Docs, MiniLibX (harm-smits) | <https://harm-smits.github.io/42docs/libs/minilibx> ; page projet <https://harm-smits.github.io/42docs/projects/cub3d> | Événements X11, masques, images | Avec les réserves de la carte so_long (R5 : masque sous Linux, `-Werror`). La page cub3d ne fait que renvoyer aux quatre parties de lodev [lu]. |
| R10 | Cartes et pages so_long d'Horizon (branche `concepts-so_long`) | `docs/ressources/so_long-carte.md` ; `src/server/docs/so_long/` : `lire-le-fichier-ber`, `grille-en-memoire`, `valider-une-carte`, `chemin-valide`, `minilibx-compiler-et-ouvrir`, `images-et-tuiles`, `evenements-et-boucle`, `fermer-proprement` | Lire un fichier de carte, grille `[y][x]`, `Error\n`, parcours d'une grille, MiniLibX de bout en bout | Les pages cub3D **renvoient** au lieu de répéter. |
| R11 | Cartes et pages FdF (branche `concepts-fdf`) et fract-ol (branche `concepts-fractol`) | `docs/ressources/fdf-carte.md` (`reperes-et-coordonnees`, `pixels-dans-une-image`, `couleurs-et-degrades`, `bonus-transformations`) ; `docs/ressources/fract-ol-carte.md` (`image-et-rendu`, `souris-et-molette`, `precision-des-double`) | Repères, écrire dans une image sans en sortir, `0xRRGGBB`, matrice de rotation et dérive, coût d'un rendu, souris | Renvois. |
| R12 | Carte get_next_line d'Horizon | `docs/ressources/get_next_line-carte.md` | Lire un fichier en lignes, dernière ligne sans `\n`, erreurs d'`open`/`read` | Renvoi pour la lecture du `.cub`. |
| R13 | Manuel Valgrind, Memcheck | <https://valgrind.org/docs/manual/mc-manual.html> | « Invalid read », still reachable, `--errors-for-leak-kinds` | Pour la ligne courte et pour comprendre Cub3D_tester. |
| R14 | Cub3D_tester (VestaManuyko) | voir 2.2 | 52 fichiers d'essai, valgrind strict | Le plus récent ; conventions à signaler (stderr, code de sortie, still reachable, fenêtres à fermer à la main). |
| R15 | cub3d_tester (Tapeky) | voir 2.2 | Cas d'encodage (BOM, `\r\n`, Unicode), extensions pièges | À lancer en sachant qu'il contredit R14 sur les espaces dans un chemin. |
| R16 | Brouillon C11 (N1570) | <https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf> | 6.3.1.4 (conversion d'un flottant en entier : troncature, indéfini hors limites), 7.22.1 (`atoi`) | Pour `(int)` d'un négatif et d'un résultat énorme. |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| Transcription `index.html` de la fiche wormav | voir R2 | Non fidèle à la capture (2.1). |
| l-yohai/cub3d, « Porting Lode's Computer Graphics Tutorial - Raycasting to C and Minilibx for 42 Subject Cub3D » | <https://github.com/l-yohai/cub3d> | Un corrigé (le tutoriel lodev traduit en C avec la MiniLibX), recommandé par le README de humblEgo. |
| terry-yes/mlx_example | <https://github.com/terry-yes/mlx_example> | « Some examples for those who try to use MLX library for 42 subject CUB3D » : exemples orientés vers le projet ; non lus en détail, écartés par prudence [à vérifier si l'auteur veut un exemple MiniLibX de plus]. |
| PlayfulJS, « A first-person engine in 265 lines » | <https://www.playfuljs.com/a-first-person-engine-in-265-lines/> | Un raycaster complet en JavaScript (le titre le dit). |
| Vidéos « raycasting » (3DSage, javidx9 / OneLoneCoder, etc.) | YouTube | Elles écrivent le raycaster à l'écran ; non vues en entier, écartées sans être listées une par une. |
| Fabien Sanglard, *Game Engine Black Book: Wolfenstein 3D* | <https://fabiensanglard.net/gebbwolf3d/> | Pas lu (la page refuse la requête, code 406) ; livre sur le moteur original en virgule fixe, hors du niveau du projet [à vérifier]. |
| Tutoriels « cub3D step by step » (Medium, gitbook, blogs) et dépôts d'étudiants « cub3D » | — | Ceux que donnent les recherches écrivent le parser et le raycaster pour le projet : des corrigés. Écartés sans être listés un par un. |
| Testers 2020-2021 (mlaraki, adbenoit-9, MichelleJiam, romslf) | voir 2.2 | Ancien format ; non lus. |

---

## 4. Concepts

Découpage en **10 pages**. L'ordre suit le travail d'un étudiant : d'abord le fichier, sans fenêtre (lire le `.cub`, valider la carte), puis les mathématiques sur papier (repère du joueur, un rayon, la distance et la hauteur, les textures), puis le mouvement, puis l'image et le rendu, puis le bonus. Les trois premières pages se font sans MiniLibX ; les pages 4 à 7 se font **sur papier et avec `awk`**, sans écrire de raycaster [déduit].

Les expériences se font dans le banc ou sur un poste Linux 42. Les programmes **appellent** la MiniLibX, `atoi`, ou calculent **un** point ; aucun ne lit un `.cub`, ne lance plus d'un rayon ni ne dessine une colonne. Sauf mention contraire, chaque résultat attendu est **[testé]** dans le banc amd64.

**Vérification des pages** (proposition, même règle que so_long §5.B.8) : les calculs `awk` d'un point, `flottants.c`, `atoi.c`, `ligne_courte.c` (sous valgrind) et `texel.c` (Xvfb, 1,2 à 1,3 s) ont une vraie `verif` ; `boucle.c` a une `verif` sur le **format** de la ligne seulement (les nombres dépendent de la machine) ; `tenue.c` et `souris.c` (clavier, souris) sont `verif: null`, avec la preuve du banc (`xdotool`) citée en commentaire.

**Atelier interactif** : le type `atelier` des pages n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Les idées ci-dessous sont des pistes ; à défaut, des étapes « prédis puis teste ».

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de cub3D v12.0 | Ce que demande le sujet (et ce qu'il ne dit pas), équipe de deux (à vérifier), fiche (A/D latéraux, orientations, mémoire stable), testers et leurs conventions, renvois so_long, ordre conseillé. |
| 2 | `lire-le-fichier-cub` | Lire le `.cub` : six éléments, ordre libre, puis la carte | Renvoi so_long `lire-le-fichier-ber` et gnl ; identifiants, espaces, lignes vides, couleurs, chemins de texture, ce que le sujet ne dit pas, `Error\n`. |
| 3 | `valider-une-carte-fermee` | Une carte fermée : espaces, bords, un joueur | Ce que veut dire « closed » quand la carte n'est pas rectangulaire ; voisins d'une case `0` ; espace et bord ; 4 ou 8 voisins ; lignes courtes ; renvoi so_long `valider-une-carte`, `chemin-valide`. |
| 4 | `joueur-direction-et-plan` | Le joueur : position, direction et plan caméra | Repère de la carte (y vers le bas), N/S/E/W, vecteur direction, plan perpendiculaire, FOV, ce que représente chaque colonne de l'écran. |
| 5 | `lancer-un-rayon` | Lancer un rayon : traverser la grille case par case | L'idée du DDA de grille, trace à la main sur 2-3 cases avec les intersections calculées par `awk`, face x ou face y, rayon parallèle à un axe. |
| 6 | `distance-et-fisheye` | Distance perpendiculaire, fisheye et hauteur du mur | Euclidienne contre plan caméra, d'où vient la courbure, hauteur `H / d`, mur trop proche, distance nulle, plafond et sol. |
| 7 | `textures-des-murs` | Textures : quelle face, quelle colonne, quelle ligne | Choisir la texture selon la face touchée, les deux lectures de « facing », position sur le mur → colonne de texture, miroir, échantillonnage vertical, lire un texel. |
| 8 | `deplacement-et-rotation` | Se déplacer et tourner | Avancer, reculer, pas de côté, matrice de rotation (renvoi FdF `bonus-transformations`), sens quand y descend, touches tenues, sortir de la carte. |
| 9 | `image-et-rendu` | Une image par vue : rendu, boucle et fluidité | Renvois so_long `images-et-tuiles`, `evenements-et-boucle`, `fermer-proprement` et fract-ol `image-et-rendu` ; quand redessiner, coût mesuré, `gettimeofday`, mémoire stable, Expose. |
| 10 | `bonus` | Bonus : collisions, minimap, portes, sprites, souris | Ce que chaque bonus demande de comprendre, sans le coder : marge de collision, deuxième dessin dans la même image, case spéciale, profondeur par colonne, événement 6 et recentrage. |

---

### Concept 1 : Vue d'ensemble de cub3D v12.0

**À comprendre**
1. Un **programme** `cub3D` qui prend un fichier `.cub` et affiche une vue à la première personne d'un labyrinthe, par **ray-casting** ; MiniLibX obligatoire, libft permise, `printf` et `-lm` permis, Makefile avec règle `bonus` [sujet].
2. Le `.cub` contient **six éléments** (NO, SO, WE, EA, F, C) dans n'importe quel ordre, puis **la carte, toujours en dernier** ; toute erreur → `Error\n` et un message « of your choice » [sujet].
3. À l'écran : textures **différentes selon la face** du mur, sol et plafond de deux couleurs, flèches = tourner, **W A S D = se déplacer** (A et D : pas de côté, fiche), ESC et la croix ferment proprement, fenêtre qui reste « smooth » [sujet ; fiche].
4. La fiche : nom `cub3D`, pas de relink ; chaque élément configurable ; erreur pour une clé inconnue, une clé en double, un chemin invalide, une extension autre que `.cub` ; chaque orientation de départ ; affichage fluide ; mémoire **stable** à chaque action ; « roll your face on the keyboard » [fiche].
5. Se fait **à deux** dans la capture de la fiche (deux étudiants évalués, flag « Incomplete group ») ; le sujet ne fixe pas la taille du groupe [fiche ; sujet ; §5.A.10].
6. Ce que le sujet **ne dit pas** : taille de fenêtre, FOV, vitesse, stdout ou stderr, code de retour, nombre exact de joueurs, tabulations, espaces dans la couleur (1.2). Chaque choix doit pouvoir se **défendre** [déduit].
7. Les versions de 2020 (`R`, `S`, `--save`) traînent dans les tutoriels et testers : le format v12.0 n'a que six éléments (1.1) [lu].
8. La MiniLibX (compiler, fenêtre, images, touches, croix, fermeture) est **déjà expliquée** dans les pages so_long : ces pages-ci ne parlent que de ce qui est nouveau [déduit].

**Man pages** : `mlx.3`, `mlx_new_image.3` (R8) ; `math(3)` pour la liste de la libm.

**Expériences**
1. Lire le sujet, puis écrire **avant de coder** une dizaine de `.cub` d'essai : le minimal du sujet, chaque élément manquant, chaque élément en double, une couleur à 256, une carte ouverte, deux joueurs, aucun joueur, une extension `.cu`. [à faire par l'étudiant]
2. `cat -A f/piege.cub` : repérer les espaces de fin, la tabulation, les lignes vides et la dernière ligne sans `\n` [testé].
3. Lancer Cub3D_tester **en sachant** qu'il veut `Error\n` sur stderr et qu'il faut fermer chaque fenêtre valide à la main. [à faire par l'étudiant]

**Atelier interactif** : pas utile ; une checklist (éléments, carte, touches, fermeture, mémoire stable, chaque orientation) suffit.

**Quiz**
1. *A et D doivent-ils faire tourner la vue ?* **Non** : ils déplacent à gauche et à droite « in a straight line » (fiche) ; ce sont les flèches qui tournent.
2. *La carte peut-elle être avant la ligne `F` ?* **Non** : « the map content which always has to be the last ».
3. *Le sujet impose-t-il une taille de fenêtre ?* **Non** (la version 2020 avait l'élément `R`).
4. *Le joueur doit-il être arrêté par les murs dans la partie obligatoire ?* Le sujet range les collisions dans le **bonus** ; mais sortir de la carte ne doit jamais planter.

**Défi modification en soutenance** : « Ajoute un sixième identifiant facultatif dans le `.cub` (par exemple une vitesse) » ou « fais démarrer le joueur tourné de 45° par rapport à sa lettre ».

**Ressources** : R1, R2, R10, R14, R15.

---

### Concept 2 : Lire le `.cub` : six éléments, ordre libre, puis la carte

**À comprendre**
1. Lire le fichier ligne par ligne : la get_next_line de l'étudiant suffit ; dernière ligne sans `\n`, `\r`, lignes vides : carte get_next_line (concept 3) et page so_long `lire-le-fichier-ber` [lu]. Ici, on ne refait pas cette page.
2. Deux parties : des **éléments** (une ligne chacun, ordre libre, lignes vides permises entre eux), puis la **carte** (le reste du fichier) [sujet]. Question de conception (pas de réponse ici) : à quel moment sait-on que la carte commence ? [déduit]
3. Un élément = un **identifiant** d'un ou deux caractères, puis ses informations « in a strict order » ; « each type of information from an element can be separated by one or more spaces » [sujet]. Ce que le sujet ne tranche pas : espaces **avant** l'identifiant, **après** le chemin, **dans** la couleur (`220, 100, 0`), tabulations (§5.B.7).
4. **Chemin de texture** : ce qui suit l'identifiant. Un espace de fin fait chercher un autre fichier : `mlx_xpm_file_to_image("x/quatre.xpm ")` → NULL alors que `x/quatre.xpm` existe [testé]. Charger les **quatre** textures au démarrage et tester chaque `NULL` : la fiche veut une erreur pour un chemin inexistant [fiche ; testé].
5. **Couleur** : trois entiers de 0 à 255 séparés par des virgules. Pièges : `256`, `-1`, `12abc`, champ vide (`255,,255`), quatre valeurs, deux valeurs, dépassement (`4294967551` → 255 avec `atoi` de la glibc) [testé ; lu, testers]. Le contrôle porte sur les **caractères**, pas seulement sur la valeur [déduit]. Codage : `0xRRGGBB` (FdF `couleurs-et-degrades`) ; `F 220,100,0` = `0xDC6400` [testé].
6. **Doublons et manques** : un identifiant deux fois, un identifiant absent, un identifiant inconnu (`NOO`, `N0`, `FF`) → erreur (fiche : « unknown key, double keys ») [fiche ; lu, testers].
7. **Extension** : la fiche dit « doesn't end with the .cub extension » ; `carte.cub.txt`, `carte.CUB`, `carte.cubb` ne finissent pas par `.cub` ; `.cub` seul et `x.cub.cub` oui [testé : `case` du shell]. Les testers acceptent `.a.cub` et `.cub.cub` (Cub3D_tester) [lu] ; `.cub` seul : §5.B.8.
8. `Error\n` : sur quelle sortie, avec quel code de retour ? Le sujet se tait ; Cub3D_tester exige **stderr** et un code **non nul** (convention de tester) ; Tapeky accepte les deux sorties [lu ; §5.B.5].
9. Tout ce qui a été alloué avant l'erreur (lignes, chemins, textures déjà chargées, connexion MiniLibX) se libère avant de sortir (so_long `fermer-proprement`) [lu].

**Man pages** : `open(2)` (ENOENT, EISDIR via `read`), `atoi(3)` (« The behavior is the same as strtol(nptr, NULL, 10); except that atoi() does not detect errors »), `mlx_new_image.3` (`mlx_xpm_file_to_image`).

**Expériences**
1. `cat -A f/piege.cub` : `EA ./x/quatre.xpm   $`, `F   220 ,100,0$`, `SO^I./x/quatre.xpm$`, dernière ligne sans `$` ; `wc -l` = 12 [testé].
2. `cat -A f/crlf.cub | head -3` : `^M$` à chaque fin de ligne [testé].
3. `atoi.c` : prédire chaque valeur avant de lancer, en particulier `"12abc"`, `""`, `"4294967551"` [testé].
4. `texel.c x/quatre.xpm "x/quatre.xpm " x/absent.xpm x/vide.xpm x/pas_xpm.xpm x/dossier.xpm` : une image, puis cinq `NULL` [testé, Xvfb].
5. Sur papier : pour chacun des `.cub` du concept 1, écrire **quelle ligne** est fautive et quel message on affichera. [à faire par l'étudiant]

**Atelier interactif** : « Le tri ». Un `.cub` affiché ligne par ligne, caractères invisibles visibles (espace, tabulation, `\r`) ; l'étudiant étiquette chaque ligne (élément, vide, carte, erreur) et l'atelier compare avec le sujet, en marquant « le sujet se tait » là où c'est le cas. À défaut, les expériences 1 et 2 en étapes.

**Quiz**
1. *`F 255,255,255` puis plus loin `F 0,0,0` : valide ?* **Non** : clé en double (fiche).
2. *`atoi("12abc")` rend ?* **12** : `atoi` ne signale pas les caractères en trop.
3. *`carte.cub.txt` finit-il par `.cub` ?* **Non**.
4. *La couleur `F 220, 100, 0` (espaces après les virgules) est-elle autorisée par le sujet ?* Le sujet **ne tranche pas** ; Cub3D_tester et humblEgo l'acceptent.

**Défi modification en soutenance** : « Accepte les couleurs en hexadécimal (`F #DC6400`) » ou « affiche le numéro de la ligne fautive dans le message d'erreur ».

**Ressources** : R12, R10 (`lire-le-fichier-ber`), R14, R15, R8.

---

### Concept 3 : Une carte fermée : espaces, bords, un joueur

**À comprendre**
1. Six caractères permis : `0`, `1`, `N`, `S`, `E`, `W` ; plus l'**espace**, « a valid part of the map », « up to you to handle » [sujet]. Tout autre caractère (dont le `2` des anciennes cartes, la tabulation, le `\r`) : erreur [sujet ; déduit ; §5.B.7].
2. La carte **n'est pas rectangulaire** : lignes de longueurs différentes, espaces en tête (`f/sujet.cub` : 29 à 33 caractères) [sujet ; testé]. On ne peut pas exiger un rectangle comme dans so_long [déduit].
3. « Closed/surrounded by walls » : idée, sans code. Une case où le joueur peut se trouver (`0` ou la lettre du joueur) ne doit **jamais** toucher l'**extérieur** : ni le bord de la carte, ni un espace, ni une case au-delà de la fin d'une ligne plus courte [déduit]. Les `1` ont le droit de toucher le vide (la ligne du joueur dans l'exemple du sujet dépasse ses voisines de deux `1`) [déduit, relu à la main].
4. **Quels voisins ?** Les 4 voisins (haut, bas, gauche, droite) ou les 8 (avec les diagonales) ? Un rayon traverse la grille **case par case** en passant toujours par un côté (concept 5) : il ne passe d'une case à sa diagonale qu'en traversant l'une des deux cases voisines [déduit]. Cub3D_tester considère valide une case `0` qui touche un espace **seulement en diagonale** (`diagonal_wall_edge.cub`) [lu] : convention de tester, §5.B.11.
5. Une **ligne plus courte** que sa voisine : regarder `carte[y][x]` au-delà de sa fin lit après son `\0` (`ligne_courte.c` : valgrind « Invalid read of size 1 ») [testé]. Une case au-delà de la fin se traite comme un espace [déduit].
6. **Un espace à l'intérieur** (entouré de `1`, comme `11110111 1110101`) n'est pas une ouverture ; un espace qui touche un `0` en est une [déduit, relu sur l'exemple du sujet].
7. **Un joueur** : `N`, `S`, `E` ou `W`, une fois. Zéro ou deux : erreur pour tous les testers lus ; le sujet dit « the player's start position » au singulier [sujet ; lu ; §5.B.6]. Un joueur sur le bord de la carte : il touche l'extérieur, donc carte ouverte (Cub3D_tester `player_out_of_map.cub`) [lu ; déduit].
8. **Ligne vide dans la carte** : les lignes vides sont permises « Except for the map content » [sujet] : une ligne vide au milieu de la carte est une erreur ; après la carte : §5.B.6.
9. Pour aller plus loin que les voisins (« toutes les cases atteignables depuis le joueur sont-elles fermées ? »), le parcours d'une grille est dans la page so_long `chemin-valide` (flood fill, BFS), à faire à la main sur une grille jouet [lu].

**Man pages** : aucune ; valgrind (R13) pour la ligne courte.

**Expériences**
1. `awk '{ printf "%d ", length($0) }' f/sujet.cub` : `30 30 29 29 0 11 10 0 33 33 33 33 33 33 29 29 29 29 29 31 29 29` [testé]. Où commence la carte ? Quelle ligne contient le joueur ?
2. `ligne_courte.c 2` puis `valgrind ./a.out 5` : `g[1][2] = 49`, puis « Invalid read of size 1 » [testé].
3. Sur papier, grille jouet (pas une carte du sujet) :
   ```
    111
   1101
   1001
   1111
   ```
   Pour chaque case `0`, noter ses 4 voisins ; y a-t-il un espace ou un « hors ligne » ? Puis ajouter un espace au milieu de la dernière ligne et recommencer. [déduit, à faire par l'étudiant]
4. Sur papier : la case `(1, 1)` d'une grille dont le coin `(0, 0)` est un espace, `(1, 0)` et `(0, 1)` des `1`. Ouverte avec 4 voisins ? avec 8 ? Un rayon peut-il passer de `(1, 1)` à `(0, 0)` ? [déduit]

**Atelier interactif** : « Fuite d'eau ». Une petite carte non rectangulaire, éditable case par case (`0`, `1`, espace) ; un bouton verse de l'eau depuis le joueur et montre par où elle s'échappe (4 voisins, puis 8). L'atelier ne montre pas de code. À défaut, les expériences 3 et 4.

**Quiz**
1. *Une carte non rectangulaire peut-elle être valide ?* **Oui** (l'exemple du sujet).
2. *Un `1` peut-il toucher un espace ?* **Oui** ; c'est un `0` ou le joueur qui ne le peut pas.
3. *Le caractère `2` est-il permis en v12.0 ?* **Non** (il désignait un sprite en 2020).
4. *Lire `ligne[7]` sur une ligne de 4 caractères : que dit valgrind ?* « Invalid read ».

**Défi modification en soutenance** : « Accepte aussi la tabulation comme espace » ou « affiche les coordonnées de la première case ouverte dans le message d'erreur ».

**Ressources** : R1, R10 (`valider-une-carte`, `chemin-valide`, `grille-en-memoire`), R13, R14.

---

### Concept 4 : Le joueur : position, direction et plan caméra

**À comprendre**
1. **Repère de la carte** : `x` = colonne (vers la droite), `y` = ligne (vers le **bas**), comme `carte[y][x]` (so_long `grille-en-memoire`, FdF `reperes-et-coordonnees`) [lu]. La case `(x, y)` occupe le carré `[x, x+1] × [y, y+1]` ; son centre est `(x + 0,5 ; y + 0,5)` [déduit].
2. **Position** : deux `double`, pas deux entiers : le joueur peut être n'importe où dans une case. La case où il se trouve est la partie entière (attention aux négatifs : `(int)-0.3` = 0, `floor` = −1) [testé ; déduit].
3. **Direction** : un vecteur de longueur 1. Avec y vers le bas : N = `(0, −1)`, S = `(0, 1)`, E = `(1, 0)`, W = `(−1, 0)` [déduit]. Inverser N et S « parce que le nord est en haut » est le piège que la fiche attrape (« test for each cardinal orientation ») [fiche].
4. **Plan caméra** : un vecteur **perpendiculaire** à la direction, qui représente l'écran. Le bout droit de l'écran est « direction + plan », le bout gauche « direction − plan » ; une colonne au milieu correspond à « direction + c × plan », c allant de −1 à 1 [lu, R3 ; déduit]. Le plan pointe vers la **droite** du joueur : la direction tournée de +90° quand y descend (N → `(1, 0)`, E → `(0, 1)`) [testé, `rot.awk`].
5. **FOV** : fixé par le rapport des longueurs. Direction 1, plan 0,66 → 66,85° ; plan 1 → 90° ; 0,577 → 60° [testé, `fov.awk`]. Le sujet n'impose rien [sujet].
6. Un plan du mauvais côté : l'image est en **miroir** (ce qui est à droite s'affiche à gauche) ; on le voit aux textures retournées et aux pas de côté qui semblent inversés [déduit].
7. Chaque **colonne** de l'écran correspond à un rayon ; une image de L colonnes = L rayons. Comment passer de la colonne au c entre −1 et 1 : même idée que le changement de repère de fract-ol (`du-pixel-au-plan`), à refaire soi-même [lu ; déduit].

**Man pages** : `cos(3)`, `sin(3)`, `atan2(3)` (rappel : radians).

**Expériences**
1. `fov.awk` avec p = 0,66, 1, 0,577, 0,5 : prédire avant [testé].
2. `rot.awk` sur `(0, −1)`, `(0, 1)`, `(1, 0)`, `(−1, 0)` avec a = π/2 : on obtient le côté droit de chaque orientation [testé].
3. Sur papier : joueur `E` en `(1,5 ; 2,5)`, plan `(0 ; 0,66)`. Quelle est la direction du rayon de la colonne la plus à gauche (c = −1) ? de la plus à droite ? Vers quel point cardinal pointe chacun ? (Réponse : `(1 ; −0,66)` vers le nord-est, `(1 ; 0,66)` vers le sud-est.) [déduit ; vérifiable avec `fisheye.awk`]
4. Sur papier : pour un écran de 640 colonnes, quel c pour la colonne 0 ? 320 ? 639 ? [à faire par l'étudiant]

**Atelier interactif** : « La boussole ». Une vue de dessus : le joueur, sa direction, son plan et le cône de vue ; quatre boutons N, S, E, W et un curseur de longueur du plan ; l'atelier affiche le FOV et signale « miroir » si le plan est à gauche. À défaut, les expériences 2 et 3.

**Quiz**
1. *Avec y vers le bas, quel vecteur pour un joueur `N` ?* `(0, −1)`.
2. *Plan de longueur 1, direction de longueur 1 : FOV ?* **90°**.
3. *Que se passe-t-il si le plan est du mauvais côté ?* L'image est en miroir.
4. *Pourquoi la position est-elle en `double` ?* Le joueur se déplace par petits pas à l'intérieur d'une case.

**Défi modification en soutenance** : « Ajoute deux touches qui élargissent et rétrécissent le FOV » ou « fais démarrer le joueur au centre exact de sa case ».

**Ressources** : R3 (prose et figures), R4, R7, R11 (`reperes-et-coordonnees`, `du-pixel-au-plan`).

---

### Concept 5 : Lancer un rayon : traverser la grille case par case

**À comprendre**
1. Un rayon part de la position du joueur dans une direction. Les murs sont des **cases** : il suffit de savoir **quelle ligne de la grille** le rayon coupe en premier, puis la suivante, etc. (Permadi : « instead of checking each pixels, we only have to check each grid ») [lu, R4].
2. Le rayon coupe deux familles de lignes : les **verticales** (x entier) et les **horizontales** (y entier). Pour chaque famille, l'écart entre deux lignes successives, mesuré le long du rayon, est **constant** : `|1 / composante x|` pour les verticales, `|1 / composante y|` pour les horizontales [lu, R3, R5 ; testé, `rayon.awk`].
3. L'idée du **DDA de grille** (Amanatides et Woo) : à chaque étape, on avance jusqu'à la **plus proche** des deux prochaines lignes ; on entre dans la case voisine (à gauche ou à droite si c'était une verticale, en haut ou en bas si c'était une horizontale) ; on regarde si cette case est un mur [lu, R5]. La page fait faire ces étapes **à la main** ; elle ne donne pas la boucle.
4. Ce qu'on retient au moment du mur : **quelle famille** de ligne a été franchie en dernier (face « x » ou face « y » du mur, utile pour la texture, concept 7) et **le paramètre t** du point touché (utile pour la distance, concept 6) [lu ; déduit].
5. **Rayon parallèle à un axe** : une composante nulle, « 1 / 0 » = infini en `double` : le rayon ne franchit jamais de ligne de cette famille, ce qui est juste [testé, `flottants.c` ; lu, R3]. Mais 0 × infini = NaN, et toute comparaison avec NaN est fausse (2.3) [testé].
6. **Carte fermée** : le rayon finit toujours par trouver un mur… si la carte est vraiment fermée et si le joueur est dedans. Sinon, il sort du tableau (concept 3, concept 8) [déduit].
7. Le mot « DDA » désigne autre chose dans FdF (tracer un segment) : même famille d'idées (avancer par pas réguliers), pas le même algorithme [lu].

**Man pages** : aucune ; `fabs(3)` pour la valeur absolue.

**Expériences**
1. Grille jouet (pas un `.cub`) : bord de `1`, intérieur de `0`, 6 colonnes × 5 lignes (`111111` / `100001` / `100001` / `100001` / `111111`). Joueur en `(1,5 ; 2,5)`, rayon `(1 ; −0,5)`. `awk -v px=1.5 -v py=2.5 -v rx=1 -v ry=-0.5 -f rayon.awk` donne [testé] :
   - lignes verticales : x = 2 à t = 0,5 ; x = 3 à 1,5 ; x = 4 à 2,5 ; x = 5 à 3,5 (écart 1) ;
   - lignes horizontales : y = 2 à t = 1 ; y = 1 à 3 ; y = 0 à 5 (écart 2).
   À la main : fusionner les deux listes par t croissant et noter chaque case traversée. (Réponse : t = 0,5 → case (2, 2) ; t = 1 → (2, 1) ; t = 1,5 → (3, 1) ; t = 2,5 → (4, 1) ; t = 3 → (4, 0), un **mur**, franchi par une ligne **horizontale**, au point (4,5 ; 1).) [déduit]
2. Même chose avec `rx=0 ry=-1` depuis `(2,5 ; 3,5)` : « rx = 0 : le rayon ne coupe aucune ligne x », lignes y à 0,5 ; 1,5 ; 2,5 ; 3,5 [testé]. Quelle case est le mur ?
3. `flottants.c` : `1.0 / 0 = inf`, `0 * (1.0 / 0) = nan`, comparaisons avec nan toutes à 0 [testé].
4. Sur papier : départ `(1,5 ; 2,5)`, rayon `(1 ; 1)` (diagonale exacte). Les deux listes ont-elles des t égaux ? Que choisir en cas d'égalité, et cela change-t-il la case touchée ? [à faire par l'étudiant]

**Atelier interactif** : « Le rayon pas à pas ». Une grille, un joueur et un rayon qu'on oriente à la souris ; les intersections avec les verticales (en bleu) et les horizontales (en orange) s'affichent avec leur t ; l'étudiant clique la **prochaine** intersection, l'atelier valide et colore la case. Pas de code affiché. À défaut, l'expérience 1 en étapes.

**Quiz**
1. *Rayon `(1 ; −0,5)` : écart entre deux lignes horizontales le long du rayon ?* **2**.
2. *À l'étape suivante, faut-il franchir une ligne verticale ou horizontale ?* Celle dont le t est le **plus petit**.
3. *Un rayon `(0 ; −1)` coupe-t-il des lignes verticales ?* **Non** (`1 / 0` = infini).
4. *Que vaut `0 * (1.0 / 0)` ?* **NaN**, et toute comparaison avec lui est fausse.

**Défi modification en soutenance** : « Affiche dans le terminal, pour le rayon du centre de l'écran, la case du mur touché et sa face » (une ligne de `printf` au bon endroit).

**Ressources** : R5, R3 (prose et figures), R4, R6.

---

### Concept 6 : Distance perpendiculaire, fisheye et hauteur du mur

**À comprendre**
1. Plus un mur est loin, plus il paraît petit : sa hauteur à l'écran est **inversement proportionnelle** à sa distance (`H / d` pour un écran de H pixels et des murs d'une case de haut) [lu, R3, R4 ; testé, `hauteur.awk`].
2. **Quelle distance ?** La distance **euclidienne** (longueur réelle du rayon) donne un mur droit **bombé** : au bord de l'écran, le rayon est plus long qu'au centre pour un mur pourtant à la même profondeur. C'est l'effet **fisheye** (« fishbowl » chez Permadi) [lu, R3, R4].
3. La bonne distance est la distance au **plan caméra** (la « profondeur ») : c'est la projection du point touché sur la direction du regard [lu, R3]. Mesure : mur droit à `x = 5`, joueur en `(1,5 ; 2,5)` face à l'est : euclidienne 3,500 / 3,686 / 4,194 du centre au bord, perpendiculaire 3,500 partout ; hauteurs 137 / 130 / 114 px contre 137 partout [testé, `fisheye.awk`].
4. Deux façons d'arriver au même nombre : multiplier l'euclidienne par cos(β), β étant l'angle entre le rayon et le regard (Permadi : 4,194 × cos(atan 0,66) = 3,500) [lu ; testé] ; ou remarquer qu'avec une direction de longueur 1 et un plan perpendiculaire, le rayon « direction + c × plan » avance **toujours de 1** dans la direction du regard pour t = 1 : le paramètre t du point touché **est** déjà la profondeur [déduit ; vérifié sur l'exemple : t = 3, point (4,5 ; 1), profondeur 4,5 − 1,5 = 3, euclidienne 3,354].
5. **Mur trop proche** : d < 1 → colonne plus haute que l'écran (d = 0,5 → 960 px pour un écran de 480, lignes −240 à 719) : ramener début et fin dans l'écran avant d'écrire [testé ; déduit ; FdF `pixels-dans-une-image`].
6. **Distance nulle ou presque** : `480 / 1e-9` → 4,8·10¹¹, et sa conversion en `int` est **indéfinie** (INT_MIN au banc) [testé ; lu, N1570]. Garder le joueur à une petite distance des murs (concept 8) évite ce cas [déduit].
7. **Plafond et sol** : au-dessus de la colonne de mur, la couleur `C` ; en dessous, la couleur `F` [sujet ; déduit]. Le mur est centré sur la ligne du milieu de l'écran (le regard est horizontal) [lu, R4].

**Man pages** : `sqrt(3)`, `cos(3)`.

**Expériences**
1. `fisheye.awk` avec c = −1, −0,5, 0, 0,5, 1 : **prédire** les cinq hauteurs euclidiennes avant de lancer [testé].
2. `hauteur.awk` avec d = 10, 3, 1, 0,5, 0,25 (H = 480) : à partir de quelle distance la colonne dépasse-t-elle l'écran ? [testé]
3. `awk 'BEGIN { printf "%.3f\n", 4.19413 * cos(atan2(0.66, 1)) }'` → 3,500 [testé].
4. Sur papier, avec le rayon du concept 5 (t = 3, point (4,5 ; 1)) et le joueur regardant l'est : calculer la distance euclidienne (3,354) et la profondeur (3) ; laquelle donne une hauteur de 160 px sur 480 ? [déduit]
5. `flottants.c` : `(int)(480 / 1e-09) = -2147483648` [testé ; comportement indéfini].

**Atelier interactif** : « Le mur bombé ». Une vue de dessus avec un mur droit et le cône de vue, et à côté la vue en perspective ; un interrupteur « euclidienne / perpendiculaire ». L'étudiant voit le mur se courber. À défaut, les expériences 1 et 4.

**Quiz**
1. *Pourquoi un mur droit paraît-il bombé avec la distance euclidienne ?* Les rayons du bord sont plus longs que celui du centre pour une même profondeur.
2. *Distance 3, écran de 480 px : hauteur du mur ?* **160 px**.
3. *Mur à 0,5 : que faut-il faire avant d'écrire la colonne dans l'image ?* Ramener début et fin dans `[0, H − 1]`.
4. *Que vaut `(int)` d'un `double` plus grand que `INT_MAX` ?* **Comportement indéfini**.

**Défi modification en soutenance** : « Ajoute une touche qui bascule entre distance euclidienne et perpendiculaire » (montre en direct le fisheye) ou « assombris les murs selon leur distance ».

**Ressources** : R3 (prose et figures), R4 (partie 8), R16, R11 (`pixels-dans-une-image`).

---

### Concept 7 : Textures : quelle face, quelle colonne, quelle ligne

**À comprendre**
1. **Quelle texture** : elle dépend de la **face** du mur touchée, connue par la famille de ligne franchie (verticale ou horizontale, concept 5) et le **sens** du rayon (vers le nord ou le sud, l'est ou l'ouest) [lu, R3 ; déduit].
2. **Deux lectures de « facing »** [sujet ; déduit] :
   - en regardant vers le nord, on voit la face **sud** d'un mur (la face orientée vers le sud) ;
   - lecture A, « ce que je vois quand je regarde vers le nord » : texture `NO` ;
   - lecture B, « la face orientée vers le nord » : texture `SO`, puisque la face vue est orientée vers le sud.
   La fiche vérifie que les textures « vary depending on which compass point the wall is facing » et sont « correct » : elle ne tranche pas non plus [fiche]. L'étudiant choisit, reste **cohérent** et sait le dire (§5.B.4).
3. **Quelle colonne de la texture** : la position du point touché **le long du mur**, entre 0 et 1 (la partie après la virgule de x pour une face horizontale, de y pour une face verticale), multipliée par la largeur de la texture [lu, R3 ; déduit]. Exemple : point (4,5 ; 1) sur une face horizontale → 0,5 → colonne 32 d'une texture de 64 [déduit].
4. **Miroir** : en regardant vers le **nord**, le bord gauche de l'écran touche le mur en `(1,51 ; 1)` et le bord droit en `(3,49 ; 1)` : x **croît** de gauche à droite. En regardant vers le **sud**, le bord gauche touche en `(3,49 ; 3)` et le droit en `(1,51 ; 3)` : x **décroît** [testé, `rayon.awk`]. Avec la même règle « colonne = partie après la virgule », une des deux faces s'affiche **retournée** (un texte dans la texture se lit à l'envers). Même chose pour l'est et l'ouest. Deux faces sur quatre sont à retourner [déduit].
5. **Quelle ligne de la texture** : chaque pixel de la colonne de mur à l'écran correspond à une ligne de la texture, proportionnellement à sa place dans la colonne **entière**, même la partie hors de l'écran quand le mur est proche [déduit]. Commencer à la ligne 0 de la texture au premier pixel **visible** fait « glisser » la texture quand on s'approche (piège visible en soutenance) [déduit].
6. **Lire un texel** : `mlx_get_data_addr` sur l'image chargée, puis l'octet `y × size_line + x × (bits_per_pixel / 8)` (so_long `images-et-tuiles`) ; un xpm 4 × 2 : rouge `0x00FF0000` en (0, 0), bleu `0x000000FF` en (3, 0), `None` → `0xFF000000` en (0, 1) ; `size_line` 52 pour 13 pixels de large [testé, `texel.c`].
7. Charger les textures **une fois**, au démarrage, et les détruire à la fin ; les recharger à chaque image fait grimper la mémoire vue par `top` (fiche) et ralentit [fiche ; déduit].
8. Les textures peuvent avoir n'importe quelle taille (« the choice is yours ») ; ne pas supposer 64 × 64 [sujet ; déduit].

**Man pages** : `mlx_new_image.3` (`mlx_xpm_file_to_image`, `mlx_get_data_addr`).

**Expériences**
1. `texel.c x/quatre.xpm x/treize.xpm` : prédire les couleurs des trois texels de `quatre.xpm` en lisant le fichier xpm, puis lancer [testé, Xvfb].
2. `rayon.awk` depuis `(2,5 ; 2,5)` avec `(−0,66 ; −1)` et `(0,66 ; −1)` : points `(1,51 ; 1)` et `(3,49 ; 1)` ; depuis `(2,5 ; 1,5)` avec `(0,66 ; 1)` et `(−0,66 ; 1)` : `(3,49 ; 3)` et `(1,51 ; 3)` [testé]. Dans quel cas x croît-il de gauche à droite de l'écran ?
3. Sur papier : texture de 64 de large, point touché en `(4,25 ; 1)` sur une face horizontale vue en regardant vers le nord. Quelle colonne ? Et si on regardait vers le sud ? [déduit]
4. Faire une texture xpm avec une flèche ou des lettres, la mettre sur les quatre faces et vérifier dans son programme qu'aucune n'est retournée. [à faire par l'étudiant]

**Atelier interactif** : « Papier peint ». Un mur vu de dessus et la texture « ABCD » ; l'étudiant déplace le point touché sur le mur et choisit la face ; l'atelier montre quelle colonne de la texture est prise et la vue obtenue, avec un interrupteur « retourner ». À défaut, l'expérience 2 et une feuille.

**Quiz**
1. *En regardant vers le nord, quelle face du mur voit-on ?* Sa face **sud**.
2. *Point touché (4,5 ; 1), texture de 64 : quelle colonne ?* **32**.
3. *Que vaut un pixel `None` d'un xpm lu par la MiniLibX Linux ?* `0xFF000000`.
4. *Pourquoi `size_line` et pas `largeur × 4` ?* La MiniLibX ne promet pas l'absence de remplissage.

**Défi modification en soutenance** : « Échange les textures est et ouest sans toucher au `.cub` » ou « affiche les murs nord en un seul ton plus sombre ».

**Ressources** : R3 (partie « Textured Raycaster », prose), R8, R10 (`images-et-tuiles`).

---

### Concept 8 : Se déplacer et tourner

**À comprendre**
1. **Avancer** : ajouter à la position la direction multipliée par un pas ; **reculer** : la retrancher ; **pas de côté** (A, D) : utiliser le vecteur perpendiculaire (le plan caméra, ou la direction tournée de 90°) [lu, R3 ; fiche : « in a straight line »]. Le sens « droite » avec y vers le bas : N `(0, −1)` → droite `(1, 0)` [testé, `rot.awk`].
2. **Tourner** : appliquer la **même** rotation à la direction **et** au plan, pour qu'ils restent perpendiculaires et de même longueur (lodev : « they'll always remain perpendicular and keep the same length ») [lu, R3]. Matrice 2D : renvoi FdF `bonus-transformations` (ordre des rotations, dérive des arrondis).
3. **Sens** : la matrice standard tourne dans le sens inverse des aiguilles quand y monte ; quand y **descend**, un angle positif tourne vers la **droite** à l'écran (`(0, −1)` → `(0,0998 ; −0,995)` pour 0,1 rad) [testé ; lu, R7].
4. **Dérive** : en `double`, 100 000 rotations de 0,05 rad laissent les longueurs à 10⁻¹¹ près ; en `float`, l'écart atteint 9·10⁻⁴ [testé, `derive.c`]. En `double`, tourner les vecteurs eux-mêmes à chaque appui est sans danger ; arrondir à l'entier, comme dans FdF, ne l'est pas [testé ; lu].
5. **Touches tenues** : le serveur X répète une touche tenue (22 KeyPress en 1,5 s au banc) ; bouger dans le hook de touche donne un mouvement saccadé. Mémoriser « enfoncée / relâchée » (événements 2 et 3, masques `1L<<0` et `1L<<1`, so_long `evenements-et-boucle`) et bouger dans le `loop_hook` [testé, preuve de banc ; déduit].
6. `mlx_do_key_autorepeatoff` coupe la répétition **pour tout le serveur X**, même après la fin du programme (2.3) : à éviter, ou à défaire sur chaque sortie [testé ; source].
7. **Murs et sortie de carte** : les collisions sont un bonus [sujet] ; mais un joueur qui traverse un mur et **sort** de la carte fait lire `carte[y][x]` hors du tableau (ou avec des indices négatifs) au rayon suivant : crash possible, donc 0 (fiche) [fiche ; déduit]. Tester seulement la case d'arrivée laisse sauter un mur si le pas est ≥ 1 [déduit, 2.3].
8. **Diagonale** : W et D tenus ensemble font avancer de √2 fois le pas si on additionne les deux mouvements [déduit].
9. **Vitesse et temps** : un pas fixe par tour de boucle dépend de la vitesse de la machine (20 000 tours par seconde à vide au banc, beaucoup moins pendant un rendu) ; mesurer le temps avec `gettimeofday` et multiplier le pas par le temps écoulé rend la vitesse régulière [testé ; déduit].

**Man pages** : `cos(3)`, `sin(3)` ; `mlx_loop.3` (hooks) ; `gettimeofday(2)`.

**Expériences**
1. `rot.awk` sur `(0, −1)` avec a = 0,1 puis −0,1 : lequel tourne vers l'est ? [testé]
2. `derive.c 1`, `126`, `1000`, `100000` : comparer `double` et `float` [testé].
3. `tenue.c` : sur un poste, tenir W deux secondes et lire le nombre de KeyPress ; au banc : 22 et 22, puis 1 et 1 avec `off` [testé, `verif: null`].
4. Sur papier : joueur en `(1,9 ; 2,5)` face à l'est, case `(2, 2)` = mur ; pas de 0,2 : où arrive-t-il ? Avec un pas de 1,2 depuis `(0,9 ; 2,5)` et un mur d'une case en `(1, 2)` : la case d'arrivée est-elle un mur ? [déduit]

**Atelier interactif** : « Le volant ». Vue de dessus, la direction et le plan ; deux boutons « flèche gauche / droite » avec un angle choisi, et un interrupteur « y vers le haut / y vers le bas ». L'étudiant voit la vue tourner du mauvais côté quand l'interrupteur ne correspond pas à son repère. À défaut, l'expérience 1.

**Quiz**
1. *Faut-il tourner le plan caméra en même temps que la direction ?* **Oui**, du même angle.
2. *Avec y vers le bas, la matrice standard et un angle positif tournent vers ?* La **droite** à l'écran.
3. *Pourquoi le mouvement est-il saccadé si l'on bouge dans le hook de touche ?* La répétition du serveur X envoie un appui, une pause, puis une rafale.
4. *Les collisions sont-elles obligatoires ?* Non (bonus), mais sortir de la carte ne doit pas planter.

**Défi modification en soutenance** : « Ajoute une touche de course (vitesse doublée tant qu'elle est tenue) » ou « inverse le sens des flèches ».

**Ressources** : R3 (prose), R7, R11 (`bonus-transformations`, `precision-des-double`), R10 (`evenements-et-boucle`), R8.

---

### Concept 9 : Une image par vue : rendu, boucle et fluidité

**À comprendre**
1. Une vue = **une image** MiniLibX qu'on remplit (plafond, colonnes de mur, sol) puis qu'on envoie avec `mlx_put_image_to_window` ; « The use of images of the minilibX library is strongly recommended » [sujet]. Créer l'image, écrire un pixel avec `size_line`, l'envoyer : so_long `images-et-tuiles` ; ne pas écrire hors de l'image : FdF `pixels-dans-une-image` ; coût de `mlx_pixel_put` : fract-ol `image-et-rendu` [lu].
2. **Une seule image**, réutilisée : en créer une nouvelle à chaque vue sans détruire l'ancienne fait monter la mémoire (fiche : « must not increase each time an action is made ») [fiche ; carte so_long §2.3].
3. **Mesure** : remplir une image d'une couleur et l'envoyer coûte environ 1,5 ms en 1280 × 720 au banc (~690 par seconde), 0,5 ms en 640 × 480 (~1 960), contre ~20 600 tours par seconde à vide [testé, `boucle.c`, ordre de grandeur]. Ce qui rend un cub3D lent, c'est le travail par colonne et par pixel (un rayon par colonne, un texel par pixel), ou `mlx_pixel_put` [déduit ; fract-ol concept 9].
4. **Quand redessiner** : après un changement (touche tenue, souris), pas forcément à chaque tour. Redessiner sans arrêt dans le `loop_hook` occupe le processeur même immobile ; c'est acceptable mais à savoir défendre [déduit].
5. **Expose et fenêtre cachée** : renvoyer l'image déjà calculée suffit (so_long `evenements-et-boucle`, fract-ol concept 9) ; le banc ne peut pas le tester (pas de gestionnaire de fenêtres) [lu].
6. **Fluidité** (« playable or is it slow ») : mesurer son propre rendu avec `gettimeofday` ; 60 images par seconde = 16,7 ms par image [déduit]. Compiler en `-O2` est permis par le sujet (il impose `-Wall -Wextra -Werror`, n'interdit pas d'autres options) [sujet ; déduit].
7. **Fermer proprement** : textures, image, fenêtre, affichage, puis `free(mlx)`, sur **tous** les chemins (ESC, croix, erreur au chargement) : so_long `fermer-proprement` [lu].

**Man pages** : `mlx_new_image.3`, `mlx_loop.3`, `gettimeofday(2)`.

**Expériences**
1. `boucle.c vide`, puis `image 320 200`, `image 640 480`, `image 1280 720` : noter les tours par seconde, puis calculer le temps par image [testé ; `verif` sur le format seulement].
2. `valgrind ./boucle image 320 200` : « All heap blocks were freed » [testé].
3. Une fois son programme écrit : mesurer le temps d'une vue avec `gettimeofday`, puis doubler la largeur de la fenêtre. Le temps double-t-il ? [à faire par l'étudiant]
4. Une fois son programme écrit : `top` dans un autre terminal, tenir une touche 30 secondes ; la mémoire doit rester stable (fiche). [à faire par l'étudiant]

**Atelier interactif** : pas utile ; l'expérience 1 et un calcul suffisent.

**Quiz**
1. *Combien de millisecondes par image pour 60 images par seconde ?* **16,7**.
2. *Créer une image à chaque vue sans la détruire : que voit le correcteur ?* La mémoire qui monte (`top`).
3. *La fenêtre est cachée puis découverte : faut-il relancer tous les rayons ?* **Non**, renvoyer l'image suffit.
4. *Peut-on utiliser `gettimeofday` dans cub3D v12.0 ?* **Oui**.

**Défi modification en soutenance** : « Affiche le nombre d'images par seconde dans le terminal, une fois par seconde » ou « réduis de moitié la résolution du rendu ».

**Ressources** : R10 (`images-et-tuiles`, `evenements-et-boucle`, `fermer-proprement`), R11 (`image-et-rendu`, `pixels-dans-une-image`), R8.

---

### Concept 10 : Bonus : collisions, minimap, portes, sprites, souris

**À comprendre**
1. **Bonus évalués seulement si l'obligatoire est parfait** ; la fiche donne un point par bonus « implemented and fully functional », de 0 à 5 [sujet ; fiche]. On peut ajouter des symboles et changer le format du `.cub` « as long as their use is justified » [sujet].
2. **Collisions** : refuser un pas qui ferait entrer dans un mur ; garder une **marge** (le joueur n'est pas un point) évite la distance nulle du concept 6 et le pas qui saute un mur ; tester x et y **séparément** permet de glisser le long d'un mur au lieu de s'arrêter net [déduit ; lu, R3].
3. **Minimap** : un second dessin (cases, joueur, éventuellement rayons) dans la **même** image, après la vue ; même passage case → pixel que so_long (`images-et-tuiles`) [lu ; déduit].
4. **Portes** : un nouveau symbole de carte, une case qui arrête les rayons quand elle est fermée et pas quand elle est ouverte ; une touche qui change son état si le joueur est à côté. Les règles de carte fermée (concept 3) doivent dire ce qu'est une porte au bord [déduit].
5. **Sprites animés** : un objet qui n'est pas un mur. Le dessiner **après** les murs, colonne par colonne, seulement là où il est **plus proche** que le mur de cette colonne : il faut donc **garder la profondeur** de chaque colonne [lu, lodev partie III ; déduit]. Les pixels `None` d'un xpm valent `0xFF000000` : la transparence se teste sur l'octet de poids fort [testé]. L'animation change d'image selon le temps (`gettimeofday`) : so_long `bonus-ennemis-animation` [lu].
6. **Souris** : événement 6 (MotionNotify) avec le masque `1L << 6` ; sans masque, rien [testé, preuve de banc]. Tourner selon l'écart au centre, puis recentrer avec `mlx_mouse_move` : ce recentrage **produit** lui-même un événement 6 (au centre) [testé]. `mlx_mouse_hide` / `mlx_mouse_show` sous Linux prennent `(mlx, win)`, sans fuite au banc [testé ; source]. Molette et boutons : fract-ol `souris-et-molette` [lu].

**Man pages** : `mlx.h` (`mlx_mouse_*`), `mlx_loop.3`.

**Expériences**
1. `souris.c 0` puis `souris.c 1` : aucun événement 6, puis `x = 10, y = 20`, `30, 40`, et après `mlx_mouse_move(100, 50)` un événement `100, 50` [testé, `verif: null`].
2. `texel.c x/quatre.xpm` : le texel `None` vaut `0xFF000000` [testé].
3. Sur papier : trois colonnes où le mur est à 2, 4 et 1 ; un sprite à 3 qui couvre ces trois colonnes. Dans quelles colonnes est-il visible ? [déduit : la deuxième seulement]

**Atelier interactif** : « Derrière le pilier ». Vue de dessus avec deux murs et un sprite ; l'étudiant déplace le sprite et voit quelles colonnes le montrent, d'après la profondeur gardée. À défaut, l'expérience 3.

**Quiz**
1. *Les bonus sont-ils évalués si un test obligatoire échoue ?* **Non**.
2. *Que faut-il garder pour savoir si un sprite est caché par un mur ?* La profondeur du mur dans **chaque colonne**.
3. *`mlx_hook(win, 6, 0, f, p)` sous Linux : `f` est-elle appelée quand la souris bouge ?* **Non**.
4. *`mlx_mouse_move` produit-il un événement de mouvement ?* **Oui** (au banc).

**Défi modification en soutenance** : « Fais clignoter la minimap quand le joueur touche un mur » ou « ralentis l'animation du sprite de moitié ».

**Ressources** : lodev partie III, « Sprites » (<https://lodev.org/cgtutor/raycasting3.html> : « While raycasting the walls, store the perpendicular distance of each vertical stripe in a 1D ZBuffer », 14 blocs de code, même réserve que R3) [lu], R8, R10 (`bonus-ennemis-animation`), R11 (`souris-et-molette`).

---

## 5. Incertitudes et décisions

### 5.A Incertitudes factuelles

1. **Feuille de correction actuelle** : la seule copie est une capture de janvier 2023 (Lausanne, en anglais), antérieure à la v11.0 : rien sur le README, l'IA ni la modification en soutenance. **À vérifier sur l'intra.**
2. **MiniLibX du cluster** : la fiche de 2023 ne fournit que deux archives **macOS** (`minilibx_opengl.tgz`, `minilibx_mms_20200219_beta.tgz`) ; le banc a la MiniLibX Linux `f07d00f` (2026). Si le cluster est sous Linux, sa MiniLibX peut être plus ancienne (xpm mal formé qui plante, carte so_long §2.3) [à vérifier].
3. **macOS** : prototypes de `mlx_mouse_*`, fonctions png de la version mms, effet de `mlx_do_key_autorepeatoff` : non vérifiés (MiniLibX macOS ni compilée ni lancée).
4. **Durées** : tours de boucle et temps par image mesurés sous Rosetta, pendant que d'autres conteneurs tournaient ; à donner comme ordres de grandeur. Les pages n'affichent pas ces nombres comme sortie attendue.
5. **Répétition des touches** : 22 KeyPress en 1,5 s dépend du délai et de la cadence du serveur (Xvfb par défaut) ; un bureau du cluster peut avoir d'autres réglages.
6. **`(int)` hors limites et `atoi` en dépassement** : comportements indéfinis ; valeurs observées sur gcc 11 / glibc 2.35 amd64 seulement.
7. **Version 11.0** : lue dans un texte extrait (dépôt VelaAndLedioAreThem), pas dans le PDF ; la comparaison v11.0 → v12.0 porte sur le texte, pas sur la mise en page.
8. **Lodev** : citation « 66° » et nombre de blocs de code relevés sur la page en ligne le 2026-11-08 (« Last edited: 2020 »).
9. **Testers non lus** : mlaraki, adbenoit-9, MichelleJiam, romslf, croueAlec/cub3D_tester ; terry-yes/mlx_example ; les démos de Permadi ; le livre de Sanglard.
10. **Seul ou à deux** : la seule source est la capture de 2023 (une équipe de deux, flag « Incomplete group ») ; le sujet v12.0 ne fixe pas la taille du groupe. **À vérifier sur l'intra** avant de l'écrire dans la Vue d'ensemble.

### 5.B Décisions à prendre (propositions pour l'auteur)

1. **Règle anti-corrigé** (proposition) : jamais de raycaster (boucle sur les colonnes, DDA écrit qui avance dans une carte, distance perpendiculaire assemblée), ni de parser `.cub` (lecture des éléments, découpage des couleurs, contrôle de carte fermée), ni de déplacement du joueur, ni de tracé de colonne. Les calculs se font **à la main** sur **un** rayon et une ou deux cases ; un `awk` ou un C d'**un** rayon passé en dur est permis (`rayon.awk` : intersections avec les lignes, sans carte, sans test de mur, sans fusion ; `fisheye.awk`, `hauteur.awk` : un point). La MiniLibX renvoie à so_long. **Bout à bout**, les pages ne doivent pas redonner le programme : la page 5 ne donne pas la fusion des deux listes en code, la page 6 ne relie pas la distance à la colonne en code, la page 7 ne donne pas le calcul de colonne de texture en code. `derive.c` tourne deux vecteurs génériques (u, v) pour mesurer la dérive ; il ressemble au code d'une rotation de caméra : à garder (c'est la matrice que la page FdF montre déjà) ou à remplacer par la seule expérience `rot.awk` ?
2. **Lodev, Amanatides et Woo, Permadi** (proposition) : garder lodev (R3) **avec un avertissement** dans la page (« lis la prose et les figures ; les blocs de code sont un raycaster complet »), Amanatides et Woo (R5) comme lecture d'après les traces (pseudo-code générique), Permadi (R4) sans réserve (sauf ses démos). Alternative pour lodev : ne citer que son principe (plan caméra, FOV, fisheye) **sans lien**. À trancher.
3. **Ordre des pages** (proposition) : fichier et carte d'abord (pages 2-3, sans fenêtre), mathématiques ensuite (4-7). Alternative : commencer par le repère et le rayon (le « cœur ») et finir par le parser.
4. **Texture et « facing »** (proposition) : présenter les deux lectures (A : texture `NO` sur ce qu'on voit en regardant vers le nord ; B : texture `NO` sur la face orientée vers le nord), dire que ni le sujet ni la fiche ne tranchent, demander la cohérence. Ne pas donner de « bonne réponse ».
5. **`Error\n`, sortie et code de retour** (proposition) : le sujet se tait ; recommander stderr (là où écrivent `perror` et `strerror`) et un code non nul, en étiquetant Cub3D_tester (stderr, code ≠ 0) comme **convention de tester**.
6. **Joueurs et lignes vides** (proposition) : exactement un joueur (lecture du singulier, tous les testers) ; ligne vide **dans** la carte = erreur (sujet) ; lignes vides **après** la carte : laisser au choix de l'étudiant, à défendre.
7. **Espaces et tabulations dans les éléments** (proposition) : la couleur avec espaces (`220, 100, 0`) acceptée ou refusée au choix de l'étudiant, en citant les deux testers qui l'acceptent ; espaces de fin de ligne à retirer ; tabulation, `\r` : au choix, à défendre ; chemin de texture avec un espace au milieu : Cub3D_tester le veut valide, Tapeky en erreur (et son fichier n'existe pas) : présenter la contradiction.
8. **Extension** (proposition) : « finit par `.cub` » (fiche) ; `.cub` seul (fichier caché sans nom) laissé au choix, signalé comme cas limite.
9. **Taille de la fenêtre** (proposition) : libre (sujet muet) ; signaler `mlx_get_screen_size` (carte so_long) et la fenêtre non redimensionnable de la MiniLibX Linux (`mlx_int_anti_resize_win`, tailles min = max) [source].
10. **Murs franchissables dans l'obligatoire** (proposition) : dire que les collisions sont un bonus, mais que sortir de la carte doit être impossible ou sans danger (sinon crash = 0).
11. **4 ou 8 voisins** (proposition) : présenter l'argument du rayon qui passe toujours par un côté (4 voisins suffisent pour les rayons) et la convention de Cub3D_tester (`diagonal_wall_edge.cub` valide) ; l'étudiant choisit et défend. Le 8 voisins refuse cette carte.
12. **Atelier** : aucun des ateliers proposés n'existe ; le type `atelier` n'accepte que `pipes | pipeline`. Le plus utile serait « Le rayon pas à pas » (concept 5), puis « Le mur bombé » (concept 6). À décider avec le reste du chantier des ateliers.

### 5.C Errata et rulings de la rédaction (branche `concepts-cub3d`, 2026-11-08)

Ce que les dix pages ont changé ou tranché par rapport à cette carte.

**Errata (la page fait foi, pas la carte)**

1. **`rayon.awk`** (Annexe A) : non repris tel quel. La page `lancer-un-rayon` le remplace par des `printf` d'un `t` littéral par ligne (`(2 - 1.5) / 1`…), **sans fonction** : la première version (`v(x)`, `h(y)` appelées ligne par ligne) donnait la forme du `sideDist` réutilisable et le pas de la boucle (relecture stricte tâche 6, I1). La trace à la main n'énonce plus la règle de choix à chaque pas (I2) et la sortie est rangée par famille, pas par `t` (N1).
2. **Rayon de la colonne aux trois quarts** : `distance-et-fisheye` et `textures-des-murs` utilisent `(1 ; 0,33)` (point d'écran `(2,5 ; 2,83)`), qui touche `x = 5` en `(5 ; 3,655)` à `t = 3,5` (avant `y = 4`, `t ≈ 4,55`) ; euclidienne 3,686, perpendiculaire 3,5. Le rayon `(1 ; −0,33)` de la colonne au quart reste à `lancer-un-rayon`, où sa trace jusqu'au mur est un exercice : aucune page ne donne plus son point d'arrivée `(5 ; 1,345)` (relectures tâches 7 et 8).
3. **`distance-et-fisheye`** : la question qui reliait le `t` du mur au nombre du parcours de grille (« distance perpendiculaire = `sideDist` de la famille franchie ») est supprimée (tâche 7, I2). « Coïncidence ? » et la question sur le `x` du rayon `(1 ; −0,5)` : retirés à la relecture finale ; seul reste l'essai du rayon ramené à 1, comparé aux deux distances, sans lien avec le `t` de la dernière ligne franchie.
4. **`valider-une-carte-fermee`** : l'awk `FENETRE` (lecture des voisins avec garde des bornes, brique de validateur) est remplacé par `sed -n`, `cut -c` et `cat -A` (tâche 4, C1).
5. **Défi de la Vue d'ensemble** : « septième identifiant » (la carte disait « sixième », mais six éléments existent déjà).
6. **Défi de `joueur-direction-et-plan`** : inversé (démarrer dans un coin et expliquer ce qui change), la page enseignant déjà le centre de la case.
7. **`image-et-rendu`** : le « 1 écriture » de `mlx_put_image_to_window` vaut pour un envoi isolé, hors `mlx_loop` (la MiniLibX vide le tampon à chaque appel) ; dans `mlx_loop`, les requêtes sont regroupées. La page le dit (tâche 10, I1).
8. **§5.B.5** : remplacée par le ruling du plan, ci-dessous (stdout ou stderr au choix, pas de recommandation de stderr).

**Rulings appliqués**

- Règle anti-corrigé §5.B.1 tenue : aucun raycaster, aucun DDA écrit, aucune hauteur assemblée, aucun parser ni validateur ; chaque maillon colonne → rayon → DDA → distance → hauteur → texture s'arrête à une question (relectures strictes 4, 6, 7, 8 ; relecture finale à venir).
- **lodev** : principe et citations sans lien (pages 4, 5, 6, 8 et bonus). **Permadi** (pages 5 et 6 : « fishbowl », cosinus) et **Amanatides et Woo** (origine du parcours de grille) : cités par leur nom, sans lien (démos avec code ; pseudo-code de la boucle).
- **« Facing »** : deux lectures (A et B) présentées, aucune tranchée, cohérence sur les quatre faces exigée (§5.B.4).
- **`Error\n`** : stdout ou stderr et code de sortie au choix de l'étudiant, comme so_long ; Cub3D_tester (stderr, code ≠ 0) étiqueté convention de tester.
- **4 ou 8 voisins** : posé en question avec `diag.cub` ; argument pour 4 (rayon qui passe par un côté) et deux arguments pour 8 propres à la page (rayon par le coin, trou dans le dessin) ; aucune règle.
- **Collisions** : bonus selon le sujet ; le joueur qui sort de la carte et fait planter le programme est dit tel quel (`(int)-0.3` vaut 0).
- **Groupe** : « peut-être à deux », seule source la capture de 2023, à vérifier sur l'intra (§5.A.10).
- **Outils de l'index** (6, tous `https://`, aucun code de raycaster) : Cub3D_tester (R14), MiniLibX Linux (R8), 42 Docs MiniLibX (R9), Wikipedia « Ray casting » (R6) et « Rotation matrix » (R7), Memcheck (R13). Ni lodev, ni Permadi, ni Amanatides et Woo (R5 n'est d'ailleurs qu'en `http://`), ni dépôt d'étudiant.

**À faire valider par l'auteur (dans la PR)**

1. `rayon.awk` réécrit sans fonctions (`printf` littéraux) : la carte l'autorisait avec sa boucle ; la page est plus stricte que la carte.
2. lodev sans lien (alternative §5.B.2 : lien avec avertissement).
3. Permadi et Amanatides et Woo cités sans lien (la relecture FdF M1 avait retiré les références bibliographiques).
4. « Facing » : cohérence seule, pas de bonne réponse.
5. `Error\n` : stdout ou stderr au choix (et non stderr recommandé comme en §5.B.5).
6. 4 ou 8 voisins laissé ouvert ; les deux arguments pour 8 viennent de la page, pas de la carte.
7. Collisions : bonus ; sortie de carte dite telle quelle.
8. `derive.c` (`deplacement-et-rotation`) : gardé, un seul vecteur, sans fonction ; ressemble à une boucle de rotation (§5.B.1, question ouverte).
9. `mlx_loop_hook` nommé dans la question de la touche tenue (`deplacement-et-rotation`) : indice fort vers l'architecture du concept 8, aucune solution écrite.
10. Projet à deux : seule source la fiche 2023 ; à vérifier sur l'intra avant la mise en ligne.
11. `atoi.c` sur `lire-le-fichier-cub` : seul programme C d'une page sinon shell.
12. Bout de l'écran et point au quart chiffrés sur l'exemple (pages 4 et 5) : donnent `direction + c × plan` pour un seul `c` ; la loi colonne → `c` reste une question.
13. La face « horizontale + `ry < 0` → sud » donnée sur un cas (page 7) ; les trois autres restent des questions.
14. Section de comptage d'`image-et-rendu` (rayons, lignes franchies, pixels) : un coût, pas un plan, selon la relecture.
15. Renvois en attente de leurs PR : so_long (`lire-le-fichier-ber`, `grille-en-memoire`, `valider-une-carte`, `chemin-valide`, `minilibx-compiler-et-ouvrir`, `images-et-tuiles`, `evenements-et-boucle`, `fermer-proprement`, `bonus-ennemis-animation`), FdF (`reperes-et-coordonnees`, `pixels-dans-une-image`, `couleurs-et-degrades`, `tracer-un-segment`, `bonus-transformations`), fract-ol (`image-et-rendu`, `souris-et-molette`) ; chiffres fract-ol d'`image-et-rendu` à revérifier à la fusion.

---

## Annexe A : programmes du banc

Ils **appellent** la MiniLibX, Xlib, `atoi`, `strdup`, ou calculent **un** point avec `awk`. Aucun ne lit un `.cub`, ne vérifie une carte, ne lance plus d'un rayon, ne déplace un joueur ni ne dessine une colonne de mur. `boucle.c` remplit une image d'une seule couleur grise pour chronométrer l'envoi.

Lancement : un script par groupe, dans l'image `horizon-docs-verif-so_long:22.04-amd64`, dossier du banc monté en `/w`, chaque programme sous `timeout` (garde-fou global de 60 s dans le conteneur, 70 s côté hôte) :

- `t1.sh` : calculs (`rayon.awk`, `fisheye.awk`, `fov.awk`, `rot.awk`, `hauteur.awk`), `flottants.c`, `derive.c`, `ligne_courte.c`, `atoi.c`, couleur ;
- `t2.sh` : `texel.c` et valgrind, `grep png` ;
- `t3.sh` : touche tenue (`tenue.c`, `xdotool`), état de la répétition (`repetition.c`) ;
- `t3b.sh` : même chose dans un Xvfb `-noreset` ;
- `t4.sh` : `boucle.c` (deux mesures, puis valgrind), `souris.c` (masques 0 et 1, puis valgrind) ;
- `t5.sh` : fichiers `.cub` observés (`awk length`, `cat -A`), extensions ;
- `t7.sh` : plan de chaque orientation, points touchés pour le miroir des textures.

Mesure de durée d'une page (trois fois : 1,33 s, 1,16 s, 1,17 s ; `awk` seul : 0,58 s) :

```sh
docker run --rm --init --platform linux/amd64 horizon-docs-verif-so_long:22.04-amd64 bash --posix -c "cd /tmp && cat > texel.c <<'EOF'
<contenu de texel.c>
EOF
cat > quatre.xpm <<'EOF'
<contenu de x/quatre.xpm>
EOF
Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=\$!; export DISPLAY=:9; cc -Wall -Wextra -Werror texel.c -I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11 -o t && { for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done; ./t quatre.xpm absent.xpm; }; kill \$x"
```

Comptage dans humblEgo/cub3D_map_tester (dépôt cloné le 2026-11-08, hors du dossier du banc, sur l'hôte) :

```sh
cd hb/maps; grep -lE '^R |^S ' *.cub    # test_bonus_map.cub test_MAP11.cub
n=0; for f in test_*.cub; do m=$(awk 'f||/^[ \t]*[01]+[ 01NSEW2]*$/{f=1; print}' $f); echo "$m" | grep -q 2 && n=$((n+1)); done; echo $n    # 25
```

Fichiers de données, créés avec `printf` (et `mkdir` pour le dossier) :

```sh
# f/sujet.cub : l'exemple « minimalist » du sujet, recopié tel quel (22 lignes)
printf 'NO ./path_to_the_north_texture\nSO ./path_to_the_south_texture\nWE ./path_to_the_west_texture\nEA ./path_to_the_east_texture\n\nF 220,100,0\nC 225,30,0\n\n        1111111111111111111111111\n        1000000000110000000000001\n        1011000001110000000000001\n        1001000000000000000000001\n111111111011000001110000000000001\n100000000011000001110111111111111\n11110111111111011100000010001\n11110111111111011101010010001\n11000000110101011100000010001\n10000000000000001100000010001\n10000000000000001101010010001\n11000001110101011111011110N0111\n11110111 1110101 101111010001\n11111111 1111111 111111111111\n' > f/sujet.cub
printf 'C 225,30,0\nEA ./x/quatre.xpm   \n\n\nF   220 ,100,0\nNO ./x/quatre.xpm\nSO\t./x/quatre.xpm\nWE ./x/quatre.xpm\n111111\n100101\n101001\n1100N1\n111111' > f/piege.cub
printf 'NO ./x/quatre.xpm\r\nSO ./x/quatre.xpm\r\nWE ./x/quatre.xpm\r\nEA ./x/quatre.xpm\r\nF 220,100,0\r\nC 225,30,0\r\n\r\n111111\r\n1100N1\r\n111111\r\n' > f/crlf.cub
printf '/* XPM */\nstatic char *treize[] = {\n"13 1 1 1",\n"g c #00FF00",\n"ggggggggggggg"\n};\n' > x/treize.xpm
: > x/vide.xpm; printf 'bonjour\n' > x/pas_xpm.xpm; mkdir -p x/dossier.xpm
```

### `run.sh`

```sh
#!/bin/bash
# run.sh : usage ./run.sh tN.sh   (garde-fou : 60 s au total, chaque programme a son propre timeout)
d=$(cd "$(dirname "$0")" && pwd)
n="cub3d-carte-$(basename "$1" .sh)-$$"
perl -e 'alarm shift; exec @ARGV' 70 docker run --rm --init --name "$n" --platform linux/amd64 -v "$d":/w -w /w horizon-docs-verif-so_long:22.04-amd64 timeout 60 bash --posix "$1"
```

### `xvfb.sh`

```sh
# à sourcer : lance un Xvfb et attend qu'il réponde (10 essais de 0,5 s, borné)
Xvfb :9 -screen 0 1280x1024x24 >/dev/null 2>&1 & XPID=$!
export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done
```

### `t1.sh`

```sh
set -u
CC="cc -Wall -Wextra -Werror"
echo "### versions"; cc --version | head -1; ldd --version | head -1; valgrind --version; awk -W version 2>&1 | head -1; uname -m
echo "### rayon"; awk -v px=1.5 -v py=2.5 -v rx=1 -v ry=-0.5 -f rayon.awk
echo "### rayon vertical"; awk -v px=2.5 -v py=3.5 -v rx=0 -v ry=-1 -f rayon.awk
echo "### fisheye"; for c in -1 -0.5 0 0.5 1; do awk -v c=$c -v px=1.5 -v py=2.5 -v mx=5 -v H=480 -f fisheye.awk; done
echo "### permadi : euclidienne x cos(beta)"; awk 'BEGIN { printf "4.194 x cos(atan(0.66)) = %.3f\n", 4.19413 * cos(atan2(0.66, 1)) }'
echo "### fov"; for p in 0.66 1 0.577 0.5; do awk -v p=$p -f fov.awk; done
echo "### rot"; awk -v x=0 -v y=-1 -v a=0.1 -f rot.awk; awk -v x=0 -v y=-1 -v a=-0.1 -f rot.awk; awk -v x=0 -v y=-1 -v a=1.5707963 -f rot.awk; awk -v x=0.66 -v y=0 -v a=1.5707963 -f rot.awk
echo "### hauteur"; for d in 3 1 0.5 0.25 10; do awk -v d=$d -v H=480 -f hauteur.awk; done; awk -v d=0 -v H=480 -f hauteur.awk; echo "exit $?"
echo "### flottants"; $CC flottants.c -o /tmp/fl -lm && /tmp/fl 0; echo "-- -O2"; $CC -O2 flottants.c -o /tmp/fl2 -lm && /tmp/fl2 0 | tail -1
echo "### derive"; $CC derive.c -o /tmp/dr -lm && for n in 1 126 1000 100000; do /tmp/dr $n; done
echo "### ligne_courte"; $CC -g ligne_courte.c -o /tmp/lc && { /tmp/lc 2; valgrind -q /tmp/lc 2 2>&1 | head -3; echo "-- x = 5"; valgrind /tmp/lc 5 2>&1 | grep -E 'Invalid read|bytes after|g\[1\]|ERROR SUMMARY' | head -4; }
echo "### atoi"; $CC atoi.c -o /tmp/at && /tmp/at
echo "### couleur 220,100,0"; printf '%d 0x%06X\n' $(( (220 << 16) | (100 << 8) | 0 )) $(( (220 << 16) | (100 << 8) | 0 ))
```

### `t2.sh`

```sh
set -u
M="-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11"
CC="cc -Wall -Wextra -Werror"
. ./xvfb.sh
$CC -g texel.c -o /tmp/tx $M || exit 1
echo "### texel"; timeout 10 /tmp/tx x/quatre.xpm x/treize.xpm "x/quatre.xpm " x/absent.xpm x/vide.xpm x/pas_xpm.xpm x/dossier.xpm; echo "exit $?"
echo "### texel valgrind"; timeout 30 valgrind --leak-check=full --show-leak-kinds=all /tmp/tx x/quatre.xpm x/vide.xpm x/dossier.xpm x/absent.xpm 2>&1 | grep -E 'in use at exit|definitely lost:|indirectly lost:|still reachable:|ERROR SUMMARY|All heap'
echo "### png ?"; grep -c png /opt/minilibx-linux/mlx.h
kill $XPID
```

### `t3.sh`

```sh
set -u
M="-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11"
CC="cc -Wall -Wextra -Werror"
. ./xvfb.sh
$CC tenue.c -o /tmp/te $M && cc repetition.c -o /tmp/rp -lX11 || exit 1
fen() { timeout 5 xdotool search --sync --name "^$1\$" | head -1; }
tenir() { # $1 = option de tenue
  timeout 10 /tmp/te $1 > /tmp/out 2>&1 & P=$!
  id=$(fen tenue); timeout 3 xdotool windowfocus --sync $id 2>/dev/null
  xdotool keydown w; sleep 1.5; xdotool keyup w; sleep 0.2; xdotool key Escape
  wait $P; echo "exit $?"; cat /tmp/out
}
echo "### repetition au depart"; /tmp/rp
echo "### touche w tenue 1,5 s"; tenir x
echo "### touche w tenue 1,5 s, apres mlx_do_key_autorepeatoff"; tenir off
echo "### repetition apres la fin du programme"; /tmp/rp
kill $XPID
```

### `t3b.sh`

```sh
set -u
M="-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11"
Xvfb :9 -noreset -screen 0 1280x1024x24 >/dev/null 2>&1 & XPID=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done
cc -Wall -Wextra -Werror tenue.c -o /tmp/te $M && cc repetition.c -o /tmp/rp -lX11 || exit 1
echo "### Xvfb -noreset (comme un bureau)"; /tmp/rp
timeout 10 /tmp/te off > /tmp/out 2>&1 & P=$!
id=$(timeout 5 xdotool search --sync --name '^tenue$' | head -1); timeout 3 xdotool windowfocus --sync $id 2>/dev/null; xdotool key Escape; wait $P; echo "exit $?"
echo "-- apres un programme qui a appele mlx_do_key_autorepeatoff"; /tmp/rp
kill $XPID
```

### `t4.sh`

```sh
set -u
M="-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11"
CC="cc -Wall -Wextra -Werror"
. ./xvfb.sh
$CC boucle.c -o /tmp/bo $M && $CC -g souris.c -o /tmp/so $M || exit 1
echo "### boucle"; for i in 1 2; do timeout 8 /tmp/bo vide; timeout 8 /tmp/bo image 320 200; timeout 8 /tmp/bo image 640 480; timeout 8 /tmp/bo image 1280 720; done
echo "### boucle valgrind (image 320 200)"; timeout 20 valgrind --leak-check=full --show-leak-kinds=all /tmp/bo image 320 200 2>&1 | grep -E 'tours|in use at exit|definitely lost:|All heap|ERROR SUMMARY'
fen() { timeout 5 xdotool search --sync --name "^$1\$" | head -1; }
for m in 0 1; do echo "### souris, masque $m"
  timeout 10 /tmp/so $m > /tmp/out 2>&1 & P=$!
  id=$(fen souris); timeout 3 xdotool windowfocus --sync $id 2>/dev/null
  xdotool mousemove --window $id 10 20; sleep 0.2; xdotool mousemove --window $id 30 40; sleep 0.2; xdotool key m; sleep 0.2; xdotool key Escape
  wait $P; echo "exit $?"; cat /tmp/out; done
echo "### souris valgrind (masque 1, mlx_mouse_hide)"
timeout 25 valgrind --leak-check=full /tmp/so 1 > /tmp/out 2>&1 & P=$!
id=$(timeout 15 xdotool search --sync --name '^souris$' | head -1); timeout 5 xdotool windowfocus --sync $id 2>/dev/null; sleep 0.5; xdotool key m; sleep 0.5; xdotool key Escape; wait $P
grep -E 'mouse_get_pos|definitely lost:|in use at exit|All heap|ERROR SUMMARY' /tmp/out
kill $XPID
```

### `t5.sh`

```sh
echo "### f/sujet.cub : longueur de chaque ligne"; awk '{ printf "%d ", length($0) } END { print "" }' f/sujet.cub; echo "wc -l = $(wc -l < f/sujet.cub)"
echo "### f/piege.cub (cat -A)"; cat -A f/piege.cub; echo; echo "wc -l = $(wc -l < f/piege.cub)"
echo "### f/crlf.cub (cat -A, 3 lignes)"; cat -A f/crlf.cub | head -3
echo "### extensions"; for n in carte.cub .cub carte.cub.txt carte.CUB carte.cubb x.cub.cub; do case "$n" in *.cub) r="finit par .cub";; *) r="ne finit pas par .cub";; esac; printf '%-14s : %s\n' "$n" "$r"; done
```

### `t7.sh`

```sh
echo "### plan = direction tournee de +90 degres (y vers le bas), pour N S E W"; for v in "0 -1" "0 1" "1 0" "-1 0"; do set -- $v; awk -v x=$1 -v y=$2 -v a=1.5707963 -f rot.awk; done
echo "### textures : regard vers le nord (on voit la face sud d'un mur), bords gauche et droit"; awk -v px=2.5 -v py=2.5 -v rx=-0.66 -v ry=-1 -f rayon.awk | grep -E 'depart|ligne y = 1 '; awk -v px=2.5 -v py=2.5 -v rx=0.66 -v ry=-1 -f rayon.awk | grep -E 'depart|ligne y = 1 '
echo "### textures : regard vers le sud (on voit la face nord d'un mur), bords gauche et droit"; awk -v px=2.5 -v py=1.5 -v rx=0.66 -v ry=1 -f rayon.awk | grep -E 'depart|ligne y = 3 '; awk -v px=2.5 -v py=1.5 -v rx=-0.66 -v ry=1 -f rayon.awk | grep -E 'depart|ligne y = 3 '
```

### `rayon.awk`

```awk
# UN rayon, passé en dur : départ (px, py), direction (rx, ry).
# Affiche où il coupe les 4 premières lignes verticales (x entier) et les
# 4 premières lignes horizontales (y entier), avec le paramètre t.
# Pas de carte, pas de test de mur : la fusion des deux listes se fait à la main.
# usage : awk -v px=1.5 -v py=2.5 -v rx=1 -v ry=-0.5 -f rayon.awk
function abs(v) { return v < 0 ? -v : v }
BEGIN {
	printf "depart (%g, %g), direction (%g, %g)\n", px, py, rx, ry
	if (rx != 0) {
		printf "t pour passer d'une ligne x a la suivante : %g\n", abs(1 / rx)
		bx = (rx > 0) ? int(px) + 1 : int(px)
		for (k = 0; k < 4; k++) {
			x = (rx > 0) ? bx + k : bx - k
			t = (x - px) / rx
			printf "  ligne x = %d : t = %g, point (%g, %g)\n", x, t, px + t * rx, py + t * ry
		}
	} else
		print "rx = 0 : le rayon ne coupe aucune ligne x"
	if (ry != 0) {
		printf "t pour passer d'une ligne y a la suivante : %g\n", abs(1 / ry)
		by = (ry > 0) ? int(py) + 1 : int(py)
		for (k = 0; k < 4; k++) {
			y = (ry > 0) ? by + k : by - k
			t = (y - py) / ry
			printf "  ligne y = %d : t = %g, point (%g, %g)\n", y, t, px + t * rx, py + t * ry
		}
	} else
		print "ry = 0 : le rayon ne coupe aucune ligne y"
}
```

### `fisheye.awk`

```awk
# UN rayon vers un mur droit : la ligne x = mx (un mur vu de face).
# Joueur en (px, py), regard vers l'est : dir = (1, 0), plan caméra = (0, 0.66).
# c = position dans l'écran, de -1 (bord gauche) à 1 (bord droit).
# Compare la distance euclidienne et la distance au plan caméra, puis la
# hauteur à l'écran (H / distance) pour un écran de H pixels de haut.
# usage : awk -v c=-1 -v px=1.5 -v py=2.5 -v mx=5 -v H=480 -f fisheye.awk
BEGIN {
	rx = 1; ry = 0.66 * c
	t = (mx - px) / rx
	hx = px + t * rx; hy = py + t * ry
	eu = sqrt((hx - px) ^ 2 + (hy - py) ^ 2)
	pe = (hx - px) * 1 + (hy - py) * 0
	printf "c = %5.2f : rayon (%g, %g), touche (%g, %.3f)\n", c, rx, ry, hx, hy
	printf "  euclidienne %.3f -> %d px ; perpendiculaire %.3f -> %d px\n", eu, int(H / eu), pe, int(H / pe)
}
```

### `fov.awk`

```awk
# Angle de vue (FOV) pour un vecteur direction de longueur 1 et un plan de longueur p.
# usage : awk -v p=0.66 -f fov.awk
BEGIN { pi = atan2(0, -1); printf "plan %g -> FOV %.2f degres\n", p, 2 * atan2(p, 1) * 180 / pi }
```

### `rot.awk`

```awk
# Tourne le vecteur (x, y) d'un angle a (en radians) avec la matrice
# [cos a, -sin a ; sin a, cos a]. Dans un tableau de lignes, y grandit vers le BAS.
# usage : awk -v x=0 -v y=-1 -v a=0.1 -f rot.awk
BEGIN { printf "(%g, %g) tourne de %g rad -> (%.4f, %.4f)\n", x, y, a, x * cos(a) - y * sin(a), x * sin(a) + y * cos(a) }
```

### `hauteur.awk`

```awk
# Hauteur à l'écran d'un mur à la distance (perpendiculaire) d, écran de H pixels.
# Le mur est centré sur la ligne du milieu ; on affiche la première et la dernière
# ligne d'écran qu'il couvrirait, avant de les ramener dans [0, H - 1].
# usage : awk -v d=3 -v H=480 -f hauteur.awk
BEGIN {
	h = int(H / d)
	printf "d = %g : hauteur %d px, de la ligne %d a la ligne %d", d, h, int(H / 2 - h / 2), int(H / 2 + h / 2) - 1
	if (h > H) printf " (plus haut que l'ecran)"
	printf "\n"
}
```

### `flottants.c`

```c
/* Ce que font les double de la machine (IEEE 754) dans les cas limites
   d'un calcul de rayon : division par zéro, 0 × infini, NaN, troncature
   d'un négatif, et conversion d'un résultat énorme en int.
   Aucun rayon n'est lancé ici : ce sont des opérations isolées. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

int	main(int argc, char **argv)
{
	double	zero;
	double	inf;
	double	nan_;
	double	h;

	zero = atof(argc > 1 ? argv[1] : "0");
	inf = 1.0 / zero;
	nan_ = zero * inf;
	printf("1.0 / %g = %f ; fabs(1.0 / -%g) = %f\n", zero, inf, zero, fabs(1.0 / -zero));
	printf("%g * (1.0 / %g) = %f\n", zero, zero, nan_);
	printf("inf < 3.0 : %d ; 3.0 < inf : %d\n", inf < 3.0, 3.0 < inf);
	printf("nan < 3.0 : %d ; nan > 3.0 : %d ; nan == nan : %d\n", nan_ < 3.0, nan_ > 3.0, nan_ == nan_);
	printf("(int)-0.3 = %d ; (int)floor(-0.3) = %d ; (int)2.999999 = %d\n", (int)-0.3, (int)floor(-0.3), (int)2.999999);
	h = 480.0 / (zero + 1e-9);
	printf("480 / %g = %g ; INT_MAX = %d\n", zero + 1e-9, h, 2147483647);
	printf("(int)(480 / %g) = %d   <- hors des int : comportement indefini\n", zero + 1e-9, (int)h);
	return (0);
}
```

### `derive.c`

```c
/* Tourner deux vecteurs perpendiculaires u = (1, 0) et v = (0, 0.5) n fois
   d'un petit angle, en float et en double : leurs longueurs et leur angle
   droit (produit scalaire nul) dérivent-ils ? Mesure de précision seulement. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>

static void	tourner_d(double *x, double *y, double a)
{
	double	ox;

	ox = *x;
	*x = ox * cos(a) - *y * sin(a);
	*y = ox * sin(a) + *y * cos(a);
}

static void	tourner_f(float *x, float *y, float a)
{
	float	ox;

	ox = *x;
	*x = ox * cosf(a) - *y * sinf(a);
	*y = ox * sinf(a) + *y * cosf(a);
}

int	main(int argc, char **argv)
{
	int		n;
	int		i;
	double	d[4];
	float	f[4];

	n = atoi(argc > 1 ? argv[1] : "1");
	d[0] = 1; d[1] = 0; d[2] = 0; d[3] = 0.5;
	f[0] = 1; f[1] = 0; f[2] = 0; f[3] = 0.5f;
	i = 0;
	while (i++ < n)
	{
		tourner_d(&d[0], &d[1], 0.05);
		tourner_d(&d[2], &d[3], 0.05);
		tourner_f(&f[0], &f[1], 0.05f);
		tourner_f(&f[2], &f[3], 0.05f);
	}
	printf("%d rotations de 0.05 rad\n", n);
	printf("double : |u| = %.12f, |v| = %.12f, u.v = %.3e\n",
		hypot(d[0], d[1]), hypot(d[2], d[3]), d[0] * d[2] + d[1] * d[3]);
	printf("float  : |u| = %.12f, |v| = %.12f, u.v = %.3e\n",
		hypot(f[0], f[1]), hypot(f[2], f[3]), (double)(f[0] * f[2] + f[1] * f[3]));
	return (0);
}
```

### `ligne_courte.c`

```c
/* Une grille jouet dont les lignes n'ont pas la même longueur, comme une
   carte où des lignes sont plus courtes. Lire après la fin d'une ligne
   courte : valgrind le voit. Ce n'est pas un parseur : la grille est en dur. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int	main(int argc, char **argv)
{
	char	*g[3];
	int		x;
	int		i;

	g[0] = strdup("111111");
	g[1] = strdup("101");
	g[2] = strdup("111111");
	x = atoi(argc > 1 ? argv[1] : "2");
	printf("longueurs : %zu %zu %zu ; on lit g[1][%d]\n", strlen(g[0]), strlen(g[1]), strlen(g[2]), x);
	printf("g[1][%d] = %d\n", x, g[1][x]);
	i = 0;
	while (i < 3)
		free(g[i++]);
	return (0);
}
```

### `atoi.c`

```c
/* atoi de la libc sur des composantes de couleur suspectes. Pas un parseur :
   on montre seulement ce que rend la fonction. */
#include <stdio.h>
#include <stdlib.h>

int	main(void)
{
	const char	*t[] = {"220", "255", "256", "-0", "+12", "  7", "0000123", "12abc",
		"", "4294967296", "4294967551", "99999999999", NULL};
	int			i;

	i = 0;
	while (t[i])
	{
		printf("atoi(\"%s\") = %d\n", t[i], atoi(t[i]));
		i++;
	}
	return (0);
}
```

### `texel.c`

```c
/* Charge des fichiers xpm avec la MiniLibX et lit la couleur de quelques
   texels avec mlx_get_data_addr. Rien à voir avec un rendu : pas de mur,
   pas de rayon. argv : fichiers xpm. */
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>

static void	lire(char *addr, int bpp, int sl, int x, int y)
{
	unsigned int	c;

	c = *(unsigned int *)(addr + y * sl + x * (bpp / 8));
	printf("  texel (%d, %d) = 0x%08X\n", x, y, c);
}

int	main(int argc, char **argv)
{
	void	*mlx;
	void	*img;
	char	*addr;
	int		i;
	int		w;
	int		h;
	int		bpp;
	int		sl;
	int		en;

	mlx = mlx_init();
	if (mlx == NULL)
		return (printf("mlx_init -> NULL\n"), 1);
	i = 0;
	while (++i < argc)
	{
		w = -1;
		h = -1;
		img = mlx_xpm_file_to_image(mlx, argv[i], &w, &h);
		printf("[%s] -> %s", argv[i], img ? "image" : "NULL");
		if (img == NULL)
		{
			printf(" (w = %d, h = %d)\n", w, h);
			continue ;
		}
		addr = mlx_get_data_addr(img, &bpp, &sl, &en);
		printf(", %d x %d, bits_per_pixel %d, size_line %d, endian %d\n", w, h, bpp, sl, en);
		lire(addr, bpp, sl, 0, 0);
		lire(addr, bpp, sl, w - 1, 0);
		lire(addr, bpp, sl, 0, h - 1);
		mlx_destroy_image(mlx, img);
	}
	mlx_destroy_display(mlx);
	return (free(mlx), 0);
}
```

### `tenue.c`

```c
/* Compte les KeyPress et KeyRelease reçus pendant qu'une touche reste enfoncée.
   argv[1] = off : appelle mlx_do_key_autorepeatoff avant la boucle (et ne
   rétablit rien en sortant). ESC termine. Pas de joueur, pas de rendu. */
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct s_app
{
	void	*mlx;
	void	*win;
	int		appuis;
	int		relaches;
}	t_app;

static int	appui(int key, void *param)
{
	t_app	*a;

	a = param;
	if (key == 65307)
		mlx_loop_end(a->mlx);
	else if (key == 119)
		a->appuis++;
	return (0);
}

static int	relache(int key, void *param)
{
	t_app	*a;

	a = param;
	if (key == 119)
		a->relaches++;
	return (0);
}

int	main(int argc, char **argv)
{
	t_app	a;

	memset(&a, 0, sizeof(a));
	a.mlx = mlx_init();
	if (a.mlx == NULL)
		return (1);
	a.win = mlx_new_window(a.mlx, 200, 100, "tenue");
	if (argc > 1 && strcmp(argv[1], "off") == 0)
		mlx_do_key_autorepeatoff(a.mlx);
	mlx_hook(a.win, 2, 1L << 0, appui, &a);
	mlx_hook(a.win, 3, 1L << 1, relache, &a);
	mlx_loop(a.mlx);
	printf("w : %d KeyPress, %d KeyRelease\n", a.appuis, a.relaches);
	mlx_destroy_window(a.mlx, a.win);
	mlx_destroy_display(a.mlx);
	free(a.mlx);
	return (0);
}
```

### `repetition.c`

```c
/* Lit l'état global de la répétition automatique des touches du serveur X. */
#include <X11/Xlib.h>
#include <stdio.h>

int	main(void)
{
	Display			*d;
	XKeyboardState	s;

	d = XOpenDisplay(NULL);
	if (d == NULL)
		return (1);
	XGetKeyboardControl(d, &s);
	printf("global_auto_repeat = %s\n", s.global_auto_repeat == AutoRepeatModeOn ? "On" : "Off");
	XCloseDisplay(d);
	return (0);
}
```

### `boucle.c`

```c
/* Combien de fois mlx_loop appelle le loop_hook en une seconde ?
   argv[1] = vide : le hook ne fait rien.
   argv[1] = image L H : le hook remplit une image L x H d'une seule couleur
   (gris) et l'envoie dans la fenêtre. Pas de rayon, pas de scène. */
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/time.h>

typedef struct s_app
{
	void	*mlx;
	void	*win;
	void	*img;
	char	*addr;
	int		bpp;
	int		sl;
	int		en;
	int		w;
	int		h;
	long	tours;
	long	debut;
}	t_app;

static long	ms(void)
{
	struct timeval	tv;

	gettimeofday(&tv, NULL);
	return (tv.tv_sec * 1000 + tv.tv_usec / 1000);
}

static void	remplir(t_app *a)
{
	int	x;
	int	y;

	y = 0;
	while (y < a->h)
	{
		x = 0;
		while (x < a->w)
		{
			*(unsigned int *)(a->addr + y * a->sl + x * (a->bpp / 8))
				= 0x808080;
			x++;
		}
		y++;
	}
}

static int	tour(void *param)
{
	t_app	*a;

	a = param;
	if (a->img)
	{
		remplir(a);
		mlx_put_image_to_window(a->mlx, a->win, a->img, 0, 0);
	}
	a->tours++;
	if (ms() - a->debut >= 1000)
		mlx_loop_end(a->mlx);
	return (0);
}

int	main(int argc, char **argv)
{
	t_app	a;

	memset(&a, 0, sizeof(a));
	a.w = 320;
	a.h = 200;
	if (argc > 3)
	{
		a.w = atoi(argv[2]);
		a.h = atoi(argv[3]);
	}
	a.mlx = mlx_init();
	if (a.mlx == NULL)
		return (1);
	a.win = mlx_new_window(a.mlx, a.w, a.h, "boucle");
	if (argc > 1 && strcmp(argv[1], "image") == 0)
	{
		a.img = mlx_new_image(a.mlx, a.w, a.h);
		a.addr = mlx_get_data_addr(a.img, &a.bpp, &a.sl, &a.en);
	}
	mlx_loop_hook(a.mlx, tour, &a);
	a.debut = ms();
	mlx_loop(a.mlx);
	printf("%s %dx%d : %ld tours de boucle en %ld ms\n", a.img ? "image" : "vide", a.w, a.h, a.tours, ms() - a.debut);
	if (a.img)
		mlx_destroy_image(a.mlx, a.img);
	mlx_destroy_window(a.mlx, a.win);
	mlx_destroy_display(a.mlx);
	return (free(a.mlx), 0);
}
```

### `souris.c`

```c
/* La souris : MotionNotify (événement 6) avec ou sans masque, puis
   mlx_mouse_move, mlx_mouse_get_pos, mlx_mouse_hide et mlx_mouse_show.
   argv[1] = 0 ou 1 : masque 0 ou PointerMotionMask (1L << 6). ESC termine. */
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct s_app
{
	void	*mlx;
	void	*win;
	int		n;
}	t_app;

static int	bouge(int x, int y, void *param)
{
	t_app	*a;

	a = param;
	if (a->n++ < 4)
		printf("evenement 6 : x = %d, y = %d\n", x, y);
	return (0);
}

static int	touche(int key, void *param)
{
	t_app	*a;
	int		x;
	int		y;

	a = param;
	if (key == 65307)
		mlx_loop_end(a->mlx);
	if (key == 109)
	{
		mlx_mouse_move(a->mlx, a->win, 100, 50);
		mlx_mouse_get_pos(a->mlx, a->win, &x, &y);
		printf("apres mlx_mouse_move(100, 50) : mlx_mouse_get_pos -> %d, %d\n", x, y);
		mlx_mouse_hide(a->mlx, a->win);
		mlx_mouse_show(a->mlx, a->win);
	}
	return (0);
}

int	main(int argc, char **argv)
{
	t_app	a;

	memset(&a, 0, sizeof(a));
	a.mlx = mlx_init();
	if (a.mlx == NULL)
		return (1);
	a.win = mlx_new_window(a.mlx, 320, 200, "souris");
	mlx_hook(a.win, 6, (argc > 1 && argv[1][0] == '1') ? 1L << 6 : 0, bouge, &a);
	mlx_hook(a.win, 2, 1L << 0, touche, &a);
	mlx_loop(a.mlx);
	printf("evenements 6 recus : %d\n", a.n);
	mlx_destroy_window(a.mlx, a.win);
	mlx_destroy_display(a.mlx);
	return (free(a.mlx), 0);
}
```

### `x/quatre.xpm`

```c
/* XPM */
static char *quatre[] = {
"4 2 3 1",
"r c #FF0000",
"b c #0000FF",
". c None",
"rrbb",
"..rb"
};
```
