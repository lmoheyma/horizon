# so_long : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les mécanismes et on fait expérimenter la MiniLibX sur des programmes qui **ne sont pas so_long** : une fenêtre qui s'ouvre et se ferme, une image, un xpm, une touche, la croix. On ne donne **jamais** la solution ni du code C qui résout une partie du sujet : pas de lecture de carte, pas de contrôle de carte (rectangle, murs, caractères, nombre de `P`/`E`/`C`), pas de parcours (flood fill, BFS) écrit en code, pas de déplacement du joueur, pas de boucle qui dessine une carte. Le flood fill est expliqué **en idée**, sur une grille jouet qui n'utilise ni `P`, ni `E`, ni `C`, avec des traces faites à la main. Les fichiers `.ber` du banc ne sont lus que par `getline` et `od`, pour **observer** ce qu'ils contiennent.
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet v5.0 fourni par l'auteur (version de l'intra).
> - **[fiche]** : lu dans la copie publique de la feuille de correction (capture du 2023-04-14, voir 2.1).
> - **[man]** : lu dans une man page de la MiniLibX (dossier `man/man3` du dépôt 42Paris/minilibx-linux), dans `mlx.h`, ou dans une man page Linux (lien en §3).
> - **[source]** : lu dans le code source de la MiniLibX Linux (commit `f07d00f`, voir le banc).
> - **[lu]** : lu dans une ressource publique citée en §3 (42docs, en-têtes système, testers).
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous.
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-11-07.
>
> **Banc de test** : un banc dédié, une plateforme pour l'affichage, plus l'hôte pour deux points de C pur.
> - **amd64 + X11** : image `horizon-docs-verif-so_long:22.04-amd64`, construite par `scripts/verifier-docs-so_long.Dockerfile` (Ubuntu 22.04, mêmes paquets que le banc libft plus `libx11-dev` 2:1.7.5-1ubuntu0.4, `libxext-dev` 2:1.3.4-1build1, `xvfb` 2:21.1.4-2ubuntu1.7~22.04.16, `xauth`, `x11-utils`, `xdotool` 1:3.20160805.1-4, `git`). La **MiniLibX Linux** est clonée depuis <https://github.com/42Paris/minilibx-linux> au commit **`f07d00f`** (2026-06-20, « fix: prevent segfault when parsing xpm with malformed header »), compilée par son `make` (qui lance `configure`), dans `/opt/minilibx-linux`. Lancée avec `--platform linux/amd64` sur un Mac à puce Apple, donc **émulée par Rosetta**. `cc` = gcc **11.4.0**, valgrind **3.18.1**. L'affichage est un **Xvfb** (serveur X virtuel, sans écran, sans gestionnaire de fenêtres), écran 1920×1080 ou 1280×1024 en 24 bits.
> - **macOS** : l'hôte, macOS **26.3.1**, Apple clang **17.0.0**, SDK 26.2 ; seulement pour `grille.c` (écriture dans un littéral) et pour lire les codes de touches Apple dans `Events.h`. La MiniLibX macOS n'a **pas** été compilée ni lancée (elle ouvrirait une fenêtre sur l'écran de l'auteur) : tout ce qui la concerne est [lu] ou [à vérifier].
> - Pas d'arm64 cette fois : rien de ce qui est mesuré ici ne dépend des numéros de fd.
>
> **Ce que le banc sait faire** [testé] : compiler avec `-lmlx -lXext -lX11`, ouvrir une fenêtre, créer des images, charger des xpm, lancer `mlx_loop` et en sortir par `mlx_loop_end`, tout fermer et passer valgrind ; avec `xdotool`, envoyer de vraies touches (XTest) ; avec un petit outil (`croix.c`), envoyer le message que le gestionnaire de fenêtres envoie quand on clique sur la croix. Une page qui compile et lance un programme MiniLibX dans le banc prend **1,3 à 1,6 s** (mesuré deux fois), loin des 20 s du vérificateur.
>
> **Ce qu'il ne sait pas faire** : il n'y a ni écran réel ni gestionnaire de fenêtres. On ne peut ni minimiser, ni cacher une fenêtre sous une autre comme le fait la fiche, ni voir ce que l'œil voit. Les essais au clavier et à la croix passent par `xdotool` et `sleep 1` : ils servent de **preuve au banc**, pas de `verif` de page (le brief exclut toute interaction et toute durée exacte). Pour les pages, les valeurs des touches se vérifient sans interaction dans `keysymdef.h` (§2.3).
>
> **Piège du banc** [testé] : `bash --posix -c '... && xvfb-run -a ./prog'` **ne rend jamais la main** dans `docker run` : bash exécute la dernière commande en PID 1 et `xvfb-run` attend sans fin le signal de Xvfb (394 s avant que je l'arrête). Les pages lancent donc Xvfb elles-mêmes : `Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & export DISPLAY=:9`, puis attendent que `xdpyinfo` réponde (boucle de 10 essais), puis lancent le programme. Le vérificateur (`scripts/verifier-docs.ts`) n'a pas encore d'entrée `so_long` dans `BANCS` : à ajouter avec les pages, pas dans cette carte.
>
> Lancement type : `./run.sh tN.sh` (Annexe A), un script par groupe d'essais.

---

## 1. Sujet

### 1.0 Version de l'intra : 5.0 (PDF fourni par l'auteur) [sujet]

Le PDF fait 15 pages (14 numérotées), créé le **2026-01-07** (métadonnées). Titre « So Long », sous-titre « And thanks for all the fish! », « Version: 5.0 ». Résumé : « This project is a small 2D game. Its purpose is to have you work with textures, sprites, and other basic gameplay elements. »

| Chapitre | Titre | Page |
|---|---|---|
| I | Foreword | 2 |
| II | Objectives | 3 |
| III | Common Instructions | 4 |
| IV | AI Instructions | 6 |
| V | Mandatory part (V.1 Game, V.2 Graphic management, V.3 Map) | 8-10 |
| VI | Readme Requirements | 11 |
| VII | Bonus part | 12 |
| VIII | Examples (une image) | 13 |
| IX | Submission and peer-evaluation (modification du code pendant la soutenance) | 14 |

**Ce qui change par rapport aux projets précédents (à dire en tête de la Vue d'ensemble)** :
- **Un programme, avec une bibliothèque graphique** : `so_long` est un exécutable qui ouvre une fenêtre ; la MiniLibX est obligatoire (« You must use MiniLibX, using either the version on the school machines or by installing it using its sources. ») [sujet].
- **La libft est autorisée** (« Libft authorized: Yes »), ainsi que `ft_printf` « and any equivalent YOU coded » [sujet] : l'inverse de get_next_line.
- **On rend des données** : « Files to Submit: Makefile, *.h, *.c, maps, textures » [sujet]. Les cartes et les images font partie du rendu.
- **Le correcteur ne lance pas de moulinette** : « Since these assignments are not verified by a program, feel free to organize your files as you wish » [sujet].
- Le bonus est explicitement découragé : « Don't spend too much time on this assignment! » [sujet].

### 1.1 Versions publiques et écarts

Trois versions lues en entier :

| Version | Source | Date du PDF |
|---|---|---|
| 2.2 | `en.subject.pdf` du dépôt public Develoi89/So_Long_42 (`readmedata/`) | 2022-10-21 |
| 4.0 | `en.subject.pdf` du dépôt public aymane5554/so_long-42 | 2025-07-30 |
| 5.0 | PDF de l'intra (l'auteur) ; transcription publique identique : visual-gh/so_long, `Subject.md` | 2026-01-07 |

Comparaison ligne à ligne (texte extrait par `pdftotext -layout`, puis `diff`) [lu ; déduit] :
- **De 2.2 à 4.0** : reformulations sans effet sur les règles (« closed/surrounded » devient « enclosed/surrounded », « You have to check if there's a valid path » devient « You must verify if there is a valid path »), et quatre ajouts : le chapitre **AI Instructions** ; **`gettimeofday()`** dans les fonctions autorisées ; **`textures`** dans les fichiers à rendre ; le paragraphe sur la **modification en soutenance** au chapitre de rendu ; et « You can add files/folders based on bonuses as needed. ».
- **De 4.0 à 5.0** : un seul ajout, le chapitre **Readme Requirements**. Le reste est identique, mot pour mot.
- **Les règles techniques (jeu, fenêtre, carte, erreurs, bonus) n'ont pas changé depuis 2022** : les testers et les tutoriels de 2022-2024 parlent du même projet.
- Le dépôt TheoM-e/All-42-subject ne garde que les résumés de 108 versions (de « Version: 1 » à « Version: 2.2 ») : pas utile au-delà.

### 1.2 Partie obligatoire (v5.0) [sujet]

**Tableau de rendu** (mot pour mot) :

| | |
|---|---|
| Program Name | `so_long` |
| Files to Submit | `Makefile, *.h, *.c, maps, textures` |
| Makefile | `NAME, all, clean, fclean, re` |
| Arguments | `A map in format *.ber` |
| External Function | `open, close, read, write, malloc, free, perror, strerror, exit` ; « All functions of the math library (-lm compiler option, man man 3 math) » ; « All functions of the MiniLibX » ; `gettimeofday()` ; « ft_printf and any equivalent YOU coded » |
| Libft authorized | Yes |
| Description | « You must create a basic 2D game in which a dolphin escapes Earth after eating some fish. Instead of a dolphin, fish, and the Earth, you can use any character, any collectible and any place you want. » |

Règles générales : « You must use MiniLibX […] » ; « You have to turn in a Makefile which will compile your source files. It must not relink. » ; « Your program must take a map description file with the extension .ber as a parameter. »

**V.1 Game** (liste exacte) :
- « The player's goal is to collect all collectibles on the map and then escape by choosing the shortest possible route. »
- « The W, A, S, and D keys must be used to move the main character. »
- « The player should be able to move in these four directions: up, down, left, and right. »
- « The player should not be able to move into walls. »
- « At every move, the current number of movements must be displayed in the shell. »
- « You have to use a 2D view (top-down or profile). »
- « The game does not have to be in real time. »
- « Although the given examples show a dolphin theme, you can create the world you want. »
- Encadré : « If you prefer, you can use ZQSD or the arrow keys on your keyboard to move your main character. »

**V.2 Graphic management** :
- « Your program has to display the image in a window. »
- « Window management must remain smooth (switching to another window, minimizing, etc.). »
- « Pressing ESC must close the window and quit the program in a clean way. »
- « Clicking on the cross on the window's frame must close the window and quit the program in a clean way. »
- « The use of the images of the MiniLibX is mandatory. »

**V.3 Map** :
- « The map has to be constructed with 3 components: walls, collectibles, and free space. »
- « The map can be composed of only these 5 characters: 0 for an empty space, 1 for a wall, C for a collectible, E for a map exit, P for the player's starting position. »
- Carte d'exemple (5 lignes de 13 caractères) :
  ```
  1111111111111
  10010000000C1
  1000011111001
  1P0011E000001
  1111111111111
  ```
- « To be valid, a map must contain 1 exit, 1 starting position and at least 1 collectible. »
- Encadré : « If the map contains duplicate characters (exit/start), an error message should be displayed. »
- « The map must be rectangular. »
- « The map must be enclosed/surrounded by walls. If it is not, the program must return an error. »
- « You must verify if there is a valid path in the map. »
- « You must be able to parse any kind of map, as long as it respects the above rules. »
- Second exemple « minimal » (6 lignes de 34 caractères, un `E`, un `P`, quatre `C`).
- « If any misconfiguration is encountered in the file, the program must exit cleanly, and return "Error\n" followed by an explicit error message of your choice. »

**Ce que le sujet ne dit pas** (important pour ne rien lui attribuer) [sujet ; relu en entier] :
- **« valid path »** n'est pas défini : chemin du départ vers la sortie ? vers **chaque** collectible ? Le but du joueur (« collect all collectibles […] and then escape ») suggère : tous les `C` et le `E` atteignables depuis `P` [déduit]. Rien ne dit si la case `E` se **traverse** avant d'avoir tout ramassé (voir 2.3 et §5.B.2).
- **« shortest possible route »** décrit le but du joueur ; rien ne demande au programme de calculer un plus court chemin ni de compter des points [déduit ; §5.B.3].
- **Où écrire `Error\n`** : « return "Error\n" » ne dit ni stdout ni stderr. `perror` et `strerror` sont autorisés (ils visent stderr) ; les deux testers lus en 2.2 ne lisent que **stdout** [lu].
- **Ce qu'est l'extension** : `carte.ber.txt`, un fichier nommé `.ber`, `carte.BER` ? Rien [§5.B.4].
- **Les fins de ligne** : rien sur `\r\n` (fichiers écrits sous Windows), sur une **ligne vide** en fin de fichier, ni sur l'absence de `\n` final.
- **La taille** : rien sur une carte plus grande que l'écran, ni sur une taille maximale.
- **Le nombre d'arguments** : seulement « A map in format *.ber » ; rien sur zéro ou deux arguments.
- **Le code de retour** en cas d'erreur : « exit cleanly » seulement.
- **Les touches** : WASD, ZQSD ou flèches au choix ; ESC pour quitter. Rien sur les autres touches.
- **Ce que fait la sortie** quand on y arrive trop tôt, ni ce qu'affiche le jeu en fin de partie.

### 1.3 Fonctions externes autorisées [sujet]

`open, close, read, write, malloc, free, perror, strerror, exit`, toute la bibliothèque mathématique (`-lm`), **toutes** les fonctions de la MiniLibX, `gettimeofday`, `ft_printf` ou équivalent, et la libft. Pas de `printf` de la libc, pas de `fopen`/`getline` (ceux du banc ne servent qu'à observer) [sujet ; déduit]. Pour lire la carte, la get_next_line de l'étudiant convient : elle n'utilise que `read`, `malloc`, `free` [déduit ; carte get_next_line].

« All functions of the MiniLibX » comprend les fonctions **internes** de la Linux (`mlx_int_*`) ? Le sujet ne le précise pas ; ce sont des fonctions de la bibliothèque, pas de son API publique (`mlx.h`) [déduit ; §5.A.7]. Les fonctions de **X11** appelées directement (`XStoreName`…) ne sont pas dans la liste [déduit].

### 1.4 Bonus (chapitre VII) [sujet]

« You are allowed to use other functions to complete the bonus part, provided their use is justified during your evaluation. Be smart! » Points en plus si :
- « Make the player lose when they touch an enemy patrol. »
- « Add some sprite animation. »
- « Display the movement count directly on screen instead of writing it in the shell. »

« You can add files/folders based on bonuses as needed. » ; encadré « The bonus part will only be assessed if the mandatory part is PERFECT. »

Le chapitre III exige une règle `bonus` dans le Makefile et des fichiers `_bonus.{c/h}` « unless the subject specifies otherwise » ; le chapitre VII dit seulement qu'on peut ajouter des fichiers et dossiers [sujet]. Lecture prudente : garder `_bonus` et la règle `bonus` [déduit].

### 1.5 Chapitres IV, VI, IX [sujet]

- **IV « AI Instructions »** : même texte que libft, ft_printf et get_next_line (exemples de bonne et mauvaise pratique, dont « I let Copilot generate my code […] I can't explain how it handles pipes »). Rien de propre à so_long.
- **VI « Readme Requirements »** : `README.md` à la racine ; première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec l'usage de l'IA). « Any required additions will be explicitly listed below. » : **aucun ajout** n'est listé pour so_long (contrairement à get_next_line et son algorithme).
- **IX « Submission and peer-evaluation »** : modification en soutenance possible « if it is mentioned in the evaluation guidelines », « feasible within a few minutes », par exemple « modify a display, or adjust a data structure to store new information ».

### 1.6 Règles communes (chapitre III) qui comptent pour so_long [sujet]

- Norm, bonus compris ; une erreur de norme = 0.
- Pas de crash « except for undefined behavior » : le sujet n'en déclare **aucun** ; une carte invalide doit donner `Error\n` et une sortie propre.
- « All heap-allocated memory must be properly freed when necessary. Memory leaks will not be tolerated. » : la MiniLibX alloue aussi (fenêtres, images, connexion), §2.3 et concept 9.
- Makefile : `-Wall -Wextra -Werror`, `cc`, « must not perform unnecessary relinking », règles `$(NAME) all clean fclean re`, règle `bonus`.
- **libft** : « you must copy its sources and its associated Makefile into a libft folder. Your project's Makefile must compile the library by using its Makefile, then compile the project. » Le sujet ne dit pas la même chose de la MiniLibX ; la fiche fournit trois archives (2.1).

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, dossier `Cursus/So_long` (<https://github.com/wormav/42_eval/tree/main/Cursus/So_long>). Une **capture d'écran** (`img/all.jpg`, 540 × 8520) de l'intra, en anglais, datée par ses métadonnées EXIF du **2023-04-14** ; le dépôt Git affiché dans la capture est sur `vogsphere.42lausanne.ch`. Plus une transcription `index.html`. Ajoutées au dépôt le 2025-01-30. J'ai relu la capture en entier, par morceaux.

**La transcription n'est pas fidèle à la capture** [lu] :
- elle ajoute aux Guidelines trois paragraphes **absents** de la capture : « no segfault […] final grade is 0 », « You should never have to edit any file except the configuration file », et « You must verify the absence of data races […] helgrind […] drd » (copiés d'une autre fiche, sans doute) ;
- elle **oublie** la dernière section du bonus, « Counter on screen » ;
- elle ajoute le flag « Can't support / explain code », absent de la capture.
La carte cite donc la **capture**.

Contenu de la capture [fiche] :
- **Introduction et Guidelines** : les règles habituelles ; « Any memory allocated on the heap must be properly freed before the end of execution. You are allowed to use any of the different tools available on the computer, such as leaks, valgrind, or e_fence. »
- **Attachments** : `subject.pdf`, **`minilibx-linux.tgz`**, **`minilibx_opengl.tgz`**, **`minilibx_mms_20200219_beta.tgz`**. L'école fournit **ses** archives, pas le dépôt GitHub : la version du cluster peut être plus ancienne que celle du banc (2.3, xpm cassé).
- **Partie obligatoire**, blocs Yes/No :
  - « Executable name » : « Execute the make command. The project should compile as expected (the Makefile should not re-link). Verify that the executable name is so_long. » ;
  - « Parsing » : « Use different maps. », « Test different sizes. », « Test different line sizes. » ; « Also, check that the program returns an error and exits properly when the configuration file is misconfigured (e.g., an unknown character, duplicates, an invalid file path, and so forth). » ;
  - « Technical elements of the display » : « Check that the level is an accurate representation of the map used as parameter. » ; « A window must open at the launch of the program. It must remain open during the whole execution. » ; « Hide all or parts of the window either by using another window or by using the screen's borders. Then, minimize the window and maximize it back. In all cases, the content of the window must remain consistent. » ;
  - « Basic user events » (3 tests, un échec = 0 pour la section) : « Click the cross at the top of the window. The window must close and the program must exit cleanly. » ; « Press the ESC key. […] In the case of this test, you can accept that another key exits the program, for example, Q. » ; « Press the four arrow keys (it is acceptable to use the WASD or ZQSD keys instead) in the order of your choice. Each key press must render a visible result on the window (player's movement). » ;
  - « Movements » (annonce « the 5 following tests », n'en liste que 3) : position de départ conforme au fichier ; se déplacer dans toutes les directions ; « Is the game "playable"? » ;
  - « Walls & Sprites » : texture du mur bien placée et mur infranchissable ; collectible ramassé « by walking on it » ; « The Exit texture is correctly placed and the player can finish the game by walking on it but only after picking every collectible. » ; joueur « can move in every direction except into the walls » ;
  - « Counter » : « There's a small counter displayed on the shell that counts how many movements the player does. » ; « The counter can be displayed directly on the game screen (see Bonus part). » ;
  - « MiniLibX images » : « Take a look at the code and check whether the student uses the images from the MLX to draw the image instead of putting pixels one by one. ;) ».
- **Bonus** (« if, and only if, the mandatory part has been entirely and perfectly done, and the error management handles unexpected or bad usage ») : « Enemies » (Yes/No) ; « Sprite animation » : « The evaluated student has to explain what it is and how they did it. », note de 0 à 5 ; « Counter on screen » : « The counter of movements is rendered on the screen using texture or mlx_string_put(). », note de 0 à 5.
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Invalid compilation, Norme, Cheat, Crash, Concerning situation, Leaks, Forbidden function.

Conséquences [déduit] :
- La fiche ne demande **pas** au correcteur de tester une carte sans chemin valide : ses exemples sont « an unknown character, duplicates, an invalid file path ». Le sujet, lui, l'exige : un correcteur qui a lu le sujet le testera.
- « Test different line sizes » = cartes dont les lignes n'ont pas la même longueur (non rectangulaires).
- « an invalid file path » : fichier absent, sans droits, répertoire. `open` donne l'erreur (`ENOENT`, `EACCES`) ; `read` sur un répertoire donne `EISDIR` (carte get_next_line, concept 8) [man ; testé dans la carte gnl].
- « Hide […] minimize […] maximize » : le contenu doit survivre à un masquage. Ce que fait le serveur X d'une fenêtre cachée dépend du bureau ; le banc (Xvfb, sans gestionnaire de fenêtres) ne peut pas le reproduire [§5.A.3].
- « the player can finish the game by walking on it but only after picking every collectible » : la fiche ne dit pas ce qui se passe si l'on marche sur la sortie **avant** ; bloquer le joueur ou le laisser passer sans finir sont deux lectures possibles [déduit ; §5.B.2].
- La fiche (2023) précède la v4.0 : rien sur le README, l'IA ni la modification en soutenance [à vérifier sur la fiche actuelle].

### 2.2 Testers publics

| Tester | URL | Ce qu'il teste réellement | Remarques |
|---|---|---|---|
| **so_long_tester** (augustobecker) | <https://github.com/augustobecker/so_long_tester> | `make -C ..` puis 13 scripts : pas de carte, pas d'argument, plusieurs arguments, extension invalide, ligne vide, carte non rectangulaire, caractère inconnu, mur manquant, `C`/`E`/`P` manquants, `P` et `E` en double. Chaque test lance `./../so_long carte \| grep "Error" \| wc -l` : **stdout seulement**, OK si au moins une ligne contient « Error ». Un test passe par `valgrind --leak-check=full --show-leak-kinds=all`. | Le plus étoilé (45). Dernier commit **2023-08-17**. **Les 37 cartes invalides sont toutes en fins de ligne Windows `\r\n`** ; les 5 valides en `\n` [testé : `grep -l $'\r'`]. Un programme qui refuse le `\r` comme caractère inconnu « réussit » donc tous les tests d'invalidité, quelle que soit sa vraie vérification : le test « mur manquant » ne teste peut-être que le `\r`. Ne teste pas le chemin ; fournit 5 cartes valides, mais aucun des 13 scripts ne vérifie qu'une carte valide est acceptée. |
| **So_long-Tester** (gemartin99) | <https://github.com/gemartin99/So_long-Tester> | 55 cas d'erreur (fichier sans droits, fichier absent, extension, rectangle, `P`/`E`/`C`, doublons, murs, caractères, **16 cartes sans chemin valide**), 16 valides. Erreur : `./so_long carte > fichier` (**stdout seulement**), la **première ligne doit être exactement `Error`** et la deuxième un message de plus d'un caractère ; exit 139 = KO SEGFAULT. Carte valide : le programme doit être encore vivant après 0,35 s. Fuites : `leaks --atExit` (**macOS seulement**). | Dernier commit **2024-11-12**. Les messages « attendus » qu'il affiche sont indicatifs (et faux pour les cartes sans chemin : « Duplicate exit ») ; il ne les compare pas. **Convention de tester sur la sortie** : `no_valid_road7.ber` (`1PEC0000C0000C1`, une seule ligne entre deux murs) est attendue invalide ; le seul chemin vers les `C` passe **par** la case `E`. Le tester considère donc la sortie comme **infranchissable** pendant le parcours. Même chose pour `no_valid_road12.ber` (un `C` qu'on n'atteint que par `E`) [lu]. |
| so_long_tester (icr4m), « so_long_destroyer.sh » | <https://github.com/icr4m/so_long_tester> | Un seul script. | Dernier push 2024-10. Non lu [à vérifier avant de le citer]. |

Conséquences [déduit] :
- Deux conventions de tester que le sujet n'écrit pas : **`Error` sur stdout** (les deux), et **`E` infranchissable pendant la vérification du chemin** (gemartin99). On les présente comme telles (§5.B.1, §5.B.2).
- Aucun tester ne vérifie qu'une carte valide **s'affiche correctement** ni que la croix ferme proprement : c'est le travail du correcteur.

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes sur la MiniLibX, gcc, make, valgrind, `getline` et les fichiers sont **[testé]** (programmes en Annexe A, banc amd64 sauf mention). Les lignes sur so_long décrivent ce qu'attendent le sujet, la fiche ou les testers.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| Pas de serveur X (`DISPLAY` absent) | `mlx_init` rend **NULL**, exit 1 dans `fenetre.c` | « If mlx_init() fails to set up the connection to the X server, it will return NULL » [man mlx]. À tester : en SSH sans affichage, sous WSL sans serveur X. Un programme qui ne teste pas le retour plante plus loin. |
| Compiler sans `-I` vers la MiniLibX | `fatal error: mlx.h: No such file or directory` | L'en-tête n'est pas dans `/usr/include` ; le Makefile doit dire où il est. |
| Oublier `-lXext` | `undefined reference to 'XShmPixmapFormat'`, `'XShmQueryVersion'` | La MiniLibX Linux utilise l'extension MIT-SHM de X : « -lmlx -lXext -lX11 » [man mlx]. `-lz`, que cite 42docs, n'est **pas** nécessaire : le banc lie sans [testé ; lu]. |
| Bibliothèques **avant** le `.o` | `cc -L... -lmlx -lXext -lX11 f.o` : `undefined reference to 'mlx_init'`, `'mlx_destroy_window'`… | L'éditeur de liens ne prend dans une bibliothèque statique que ce qui manque **déjà** ; les `-l` vont après les objets. |
| `mlx_key_hook` avec une fonction `int f(int, t_app *)` | **Erreur de compilation** avec `-Wall -Wextra -Werror` : `passing argument 2 of 'mlx_key_hook' from incompatible pointer type` | Dans le `mlx.h` Linux, `mlx_key_hook`, `mlx_mouse_hook` et `mlx_expose_hook` ont un prototype complet (`int (*)(int keycode, void *param)`) ; `mlx_hook` et `mlx_loop_hook` prennent `int (*)()` et acceptent n'importe quoi [source]. L'exemple « Hooks » de 42docs (`int key_hook(int keycode, t_vars *vars)`) ne compile donc pas tel quel avec `-Werror` sur Linux. On écrit `void *param` et on convertit dans la fonction. |
| `mlx_key_hook` : appui ou relâchement ? | Le hook est appelé au **relâchement** (`KeyRelease`) | `mlx_key_hook` enregistre l'événement 3 (`KeyRelease`) avec `KeyReleaseMask` [source]. Pour réagir à l'appui : `mlx_hook(win, 2, 1L<<0, f, p)`. |
| `mlx_hook(win, 2, 0, f, p)` (masque 0) | Le hook n'est **jamais** appelé : 9 touches envoyées, seul `mlx_key_hook` répond ; avec le masque `1L<<0`, chaque appui arrive | La MiniLibX Linux calcule le masque d'événements de la fenêtre au début de `mlx_loop`, à partir des masques passés aux hooks [source : `mlx_int_set_win_event_mask.c`]. 42docs dit que le masque est ignoré **sur macOS** (« keep it at 0 ») [lu] : recopié sous Linux, ça ne marche pas. |
| Valeurs des touches (Linux) | `w` 119, `a` 97, `s` 115, `d` 100, `z` 122, `q` 113, ESC 65307, ← 65361, ↑ 65362, → 65363, ↓ 65364 ; Maj+W donne **119** (et un événement séparé 65505 pour Maj) | Ce sont des **keysyms X11** (`XK_w` = 0x0077, `XK_Escape` = 0xff1b, `XK_Left` = 0xff51…) [lu : `keysymdef.h`], obtenus avec `XkbKeycodeToKeysym(…, 0, 0)` : niveau 0, donc toujours la minuscule [source]. Ils suivent la **disposition** du clavier : sur un AZERTY, la touche marquée Z donne 122 [déduit]. |
| Valeurs des touches (macOS) | `kVK_ANSI_W` 13, `A` 0, `S` 1, `D` 2, `Q` 12, `Z` 6, ESC 53, ← 123, → 124, ↓ 125, ↑ 126 | Codes Apple **de position** (`Events.h` du SDK : « Those constants with "ANSI" in the name are labeled according to the key position on an ANSI-standard US keyboard. […] Other keyboard layouts may have the 'A' key label on a different physical key; in this case, pressing 'A' will generate a different virtual keycode. ») [lu]. Des `#define` de touches recopiés d'un projet macOS sont faux sous Linux, et inversement. Sur un AZERTY, la touche marquée Z donne 13 sur macOS [déduit]. |
| Clic sur la croix | Le gestionnaire de fenêtres envoie un `ClientMessage` `WM_DELETE_WINDOW` ; la MiniLibX Linux appelle alors le hook enregistré pour l'**événement 17** (`DestroyNotify`), quel que soit le masque : « evenement 17 : mlx_loop_end », puis « sortie propre » | `mlx_new_window` déclare `WM_DELETE_WINDOW` et `mlx_loop` détourne ce message vers `hooks[DestroyNotify]` [source : `mlx_loop.c`]. Sans hook 17, la croix **ne fait rien** : le programme était toujours vivant 1 s après (Xvfb n'a pas de gestionnaire de fenêtres qui tuerait le client ; sur un bureau, certains proposent ensuite de forcer la fermeture [à vérifier]). |
| `mlx_loop` « never returns » ? | `mlx_loop_end` dans un hook : `mlx_loop` **rend la main** (« mlx_loop rendu apres 3 tours ») | La man page dit « This function never returns. » [man mlx_loop] ; elle date de 2002. La version Linux a `mlx_loop_end` (dans `mlx.h`, sans man page) et sort aussi quand il n'y a plus de fenêtre [source]. Sur macOS : [à vérifier], §5.A.6. |
| Détruire la fenêtre dans le hook, sans `mlx_loop_end` | Sans `loop_hook` : le programme **reste bloqué** (toujours vivant 1 s après, fenêtre détruite) ; avec un `loop_hook`, même vide : `mlx_loop` rend la main | La boucle interne attend le prochain événement (`XNextEvent`) et ne recompte les fenêtres qu'après [source : `mlx_loop.c`]. D'où la fenêtre qui disparaît et le terminal qui ne rend pas la main. |
| Fenêtre plus grande que l'écran | Écran 1920×1080 : `mlx_new_window(5000, 4000)` rend une fenêtre, `xwininfo` : 5000 × 4000 ; `40000 × 10` aussi | Rien ne limite la taille : une carte trop grande s'ouvre, déborde de l'écran et devient injouable. `mlx_get_screen_size` donne la taille de l'écran (1920 × 1080, 1280 × 1024 selon le Xvfb) [testé ; source]. Que faire d'une carte trop grande (refuser, faire défiler, réduire les tuiles) : le sujet se tait, §5.B.5. Sur un vrai bureau, le gestionnaire de fenêtres peut la recadrer [à vérifier]. |
| Fenêtre de taille 0 | `mlx_new_window(0, 0)` : `X Error of failed request: BadValue`, le programme **meurt** (exit 1) sans repasser par son code | Le gestionnaire d'erreurs par défaut de Xlib termine le process. Une carte vide qui donnerait une fenêtre de 0 pixel n'affiche pas `Error\n` : il faut la refuser **avant** [déduit]. |
| Taille négative | `mlx_new_window(-5, 10)` : fenêtre de **65 531** pixels de large | Le `int` est converti en entier X non signé de 16 bits [testé ; déduit]. |
| Ce que valgrind voit d'un programme MiniLibX | Tout libéré (`mlx_destroy_window`, `mlx_destroy_display`, `free(mlx)`) : « in use at exit: 0 bytes » ; fenêtre détruite mais pas l'affichage : « definitely lost: 136 bytes in 1 blocks », « still reachable: 77,357 bytes in 43 blocks » ; rien détruit : en plus « indirectly lost: 1,096 bytes » | `mlx_destroy_display` n'appelle que `XCloseDisplay` : il **ne libère pas** la structure rendue par `mlx_init` (allouée par `malloc`) ; c'est à l'appelant de faire `free(mlx)` [source]. Les 77 Ko « still reachable » sont ceux de Xlib, libérés par `XCloseDisplay` [testé ; déduit]. |
| Images non détruites | 2 images + 1 xpm gardés : « definitely lost: 264 bytes in 3 blocks », « indirectly lost: 408 bytes in 3 blocks » ; détruits : « All heap blocks were freed » | Chaque `mlx_new_image` / `mlx_xpm_file_to_image` réussi demande son `mlx_destroy_image`, **avant** `mlx_destroy_display`. |
| xpm absent ou cassé | `mlx_xpm_file_to_image` rend **NULL** pour un fichier absent et pour un en-tête cassé (`"4 4"`) ; `w` et `h` ne sont pas touchés (restent à -1) | « will return NULL if an error occurs » [man mlx_new_image]. Un programme qui ne teste pas ce `NULL` plante au premier `mlx_put_image_to_window`. |
| xpm cassé, **MiniLibX plus ancienne** | Même programme lié à la MiniLibX du commit `b8de9b4` (2026-05-15) : **Segmentation fault** (exit 139) sur le xpm cassé | Le correctif date du 2026-06-20 [source : historique du dépôt]. La fiche fournit une archive `minilibx-linux.tgz` de l'école, peut-être plus ancienne : un xpm mal formé peut faire **planter** la bibliothèque au lieu de rendre `NULL` [déduit ; §5.A.2]. Ne rendre que des xpm testés. |
| Image : octets par ligne | `mlx_new_image(10, 10)` : `bits_per_pixel 32, size_line 40, endian 0` ; `(13, 7)` : `size_line 52` | « size_line is the number of bytes used to store one line of the image in memory » [man]. Ici 4 octets × largeur ; la man page ne promet pas qu'il n'y a jamais de remplissage : on utilise `size_line`, pas `largeur × 4` [déduit]. |
| Écran en 8 bits | Xvfb `640x480x8` : `mlx_init` marche (le serveur propose aussi un visuel 24 bits) | Le message `ERR_NO_TRUECOLOR` (« MinilibX Error : No TrueColor Visual available. ») suivi d'un `exit(1)` existe [source], mais je n'ai pas réussi à le provoquer : hors sujet pour les pages. |
| Fichier `.ber` sans `\n` final | `m/sans_nl_final.ber` : 5 lignes lues, la dernière de 13 octets **sans** `\n` ; `wc -l` dit **4** | Comme dans get_next_line : la dernière ligne n'a pas toujours de `\n`. Compter les lignes avec `wc -l` ou en comptant les `\n` donne une ligne de moins. |
| Ligne vide en fin de fichier | `m/ligne_vide_fin.ber` : une 6e ligne de 1 octet (`\n` seul) | Ligne vide = ligne de longueur 0 (sans le `\n`) : elle casse le rectangle. La refuser ou l'ignorer : le sujet se tait ; augustobecker a 4 cartes « empty line » (vide au début, au milieu, à la fin) attendues invalides [lu ; §5.B.6]. |
| Fins de ligne Windows | `m/crlf.ber` : chaque ligne fait 15 octets (13 + `\r\n`), `od -c` montre `1 \r \n` | Le `\r` est un 6e caractère, invisible dans un éditeur. Toutes les cartes invalides d'augustobecker sont ainsi (2.2). |
| Fichier vide, fichier `\n` seul | 0 ligne ; 1 ligne de 1 octet | Une carte vide doit donner `Error\n`, pas une fenêtre de taille 0 (ligne plus haut). |
| Grille en dur : `jouet[y][x]` | `jouet[1][3]` = case de la **ligne 1**, colonne 3 ; `jouet[3][1]` est une autre case | Un tableau de chaînes s'indexe **ligne d'abord** ; à l'écran, `x` est l'abscisse. Inverser donne une carte transposée ou une lecture hors des lignes [déduit]. |
| Écrire dans un littéral de chaîne | `char *jouet[] = {"#####", …}` puis `jouet[1][1] = '*'` : **Segmentation fault** (Linux, exit 139), **Bus error** (macOS, exit 138) ; sur une copie (`strdup`) : OK | Un littéral n'est pas modifiable (N1570 6.4.5p7 : comportement indéfini) [testé ; lu]. Une grille de test écrite en dur ne se « remplit » pas ; une vérification qui marque des cases travaille sur une **copie** [déduit]. |
| Makefile qui relink | Règles normales : second `make` → « Nothing to be done for 'all'. » ; si `$(NAME)` dépend d'une règle `.PHONY` (par exemple `lib:` qui lance le `make` de la MiniLibX) : second `make` → la commande d'édition de liens **repasse** | Une cible `.PHONY` est toujours « refaite », donc tout ce qui en dépend aussi. C'est la forme la plus courante du relink quand on compile la MiniLibX depuis son Makefile [testé ; déduit]. La fiche : « the Makefile should not re-link ». |
| `xvfb-run` en fin de `bash -c` dans Docker | Ne rend jamais la main (PID 1) | Piège du **banc**, pas du projet (en-tête de la carte). |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet so_long v5.0 | PDF de l'intra (fourni par l'auteur) ; transcription publique : <https://github.com/visual-gh/so_long/blob/main/Subject.md> | Exigences exactes | Source primaire. La transcription publique est identique (vérifié). |
| R2 | Feuille de correction (capture wormav, 2023-04-14) | <https://github.com/wormav/42_eval/tree/main/Cursus/So_long> (`img/all.jpg`) | Tests de la soutenance, archives MiniLibX fournies, bonus notés | Seule copie trouvée ; citer la **capture**, pas `index.html` (2.1). |
| R3 | MiniLibX Linux, dépôt 42Paris | <https://github.com/42Paris/minilibx-linux> | Sources, `mlx.h` commenté, `configure`, programme de test (`test/main.c`) | La version que compilent la plupart des étudiants sous Linux. Licence BSD-2. Lire `mlx.h` en entier : c'est court. |
| R4 | Man pages de la MiniLibX | dossier `man/man3` de R3 : `mlx.3`, `mlx_new_window.3`, `mlx_new_image.3`, `mlx_loop.3`, `mlx_pixel_put.3` ; `man ./man/man3/mlx_loop.3` | Connexion au serveur X, fenêtres, images, xpm, hooks, retours `NULL` | La seule doc « officielle ». Datée de 2002 : ne parle ni de `mlx_loop_end` ni de `mlx_destroy_display` (§2.3). |
| R5 | 42 Docs, section MiniLibX (harm-smits) | <https://harm-smits.github.io/42docs/libs/minilibx> (source <https://github.com/harm-smits/42docs>) | Introduction, installation Linux et macOS, images, couleurs, événements X11 (table des numéros et des masques), hooks, boucles | La référence que tout le monde cite. Mise à jour en 2024-01. **À lire avec la carte** : sur Linux le masque de `mlx_hook` compte (§2.3) ; l'exemple de `mlx_key_hook` avec `t_vars *` ne compile pas avec `-Werror` ; `-lz` est inutile ; le dépôt Linux est appelé « Codam provided zip ». Ses exemples (fenêtre, pixel dans une image, cercle qu'on déplace) ne sont pas so_long. |
| R6 | Xlib, chapitres sur les événements (Tronche) | <https://tronche.com/gui/x/xlib/events/> | Ce que sont `KeyPress`, `KeyRelease`, `Expose`, `ClientMessage`, `DestroyNotify` | 42docs y renvoie. Pour comprendre d'où viennent les numéros 2, 3, 12, 17. |
| R7 | `keysymdef.h` (X11) | `/usr/include/X11/keysymdef.h` (paquet `x11proto-dev`) | Valeurs des touches sous Linux (`XK_Escape` 0xff1b…) | « look for the X11 include file "keysymdef.h" » [man mlx_loop]. |
| R8 | `Events.h` (HIToolbox, macOS) | SDK macOS : `Carbon.framework/…/HIToolbox.framework/Headers/Events.h` | `kVK_ANSI_W` 0x0D, `kVK_Escape` 0x35… | Pour expliquer pourquoi les codes macOS diffèrent. |
| R9 | Red Blob Games, « Introduction to the A* Algorithm » (parties Breadth First Search) et « Implementation of A* » | <https://www.redblobgames.com/pathfinding/a-star/introduction.html> | Le parcours en largeur sur une grille, animé ; frontière, cases visitées ; on clique pour placer des murs | La meilleure explication visuelle du parcours d'une grille. Elle contient du code Python **générique** (`frontier`, `came_from`, sur un graphe quelconque) : pas une solution de so_long (pas de lecture de carte, pas de collectibles), mais à présenter comme lecture « après avoir fait les traces à la main » [§5.B.7]. |
| R10 | Wikipedia, « Flood fill » | <https://en.wikipedia.org/wiki/Flood_fill> | Le remplissage par diffusion (4 ou 8 voisins), versions récursive et avec file, coût de la récursion | Définitions et vocabulaire ; même réserve que R9 sur le pseudo-code. |
| R11 | Manuel GNU make, « Phony Targets » et « Rule Syntax » | <https://www.gnu.org/software/make/manual/make.html#Phony-Targets> | Pourquoi une dépendance vers une cible `.PHONY` refait tout ; prérequis « order-only » | Pour le relink (§2.3, concept 6). |
| R12 | Manuel Valgrind, Memcheck | <https://valgrind.org/docs/manual/mc-manual.html> | definitely / indirectly / still reachable | Pour lire le rapport d'un programme MiniLibX. |
| R13 | augustobecker/so_long_tester | <https://github.com/augustobecker/so_long_tester> | Cartes invalides classiques | À utiliser en sachant que ses cartes invalides sont en `\r\n` et qu'il lit stdout (2.2). |
| R14 | gemartin99/So_long-Tester | <https://github.com/gemartin99/So_long-Tester> | 71 cartes, dont 16 sans chemin valide | Ses cartes sans chemin sont un bon jeu d'essai ; sa convention « `E` infranchissable » est à signaler (2.2). |
| R15 | Cartes get_next_line et libft d'Horizon | `docs/ressources/get_next_line-carte.md` (lignes, `\n` final, fichier vide, erreurs de `open`/`read`), `docs/ressources/libft-carte.md` | Lire un fichier en lignes, fd | Les pages renvoient au lieu de répéter. |
| R16 | itch.io, assets gratuits | <https://itch.io/game-assets/free> | Tuiles et sprites | Cité par le sujet (« platforms like: itch.io ») ; vérifier la licence de chaque asset (« ensure that you respect other people's work »). |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| Transcription `index.html` de la fiche wormav | voir R2 | Non fidèle à la capture (2.1). |
| Tutoriels « so_long step by step » (Medium, blogs, gitbook) | — | Ceux que donnent les recherches écrivent la lecture de carte, la vérification et le flood fill pour le projet : des corrigés. Écartés sans être listés un par un. |
| Dépôts GitHub d'étudiants « so_long » | (nombreux) | Corrigés. |
| icr4m/so_long_tester et les autres testers de moins de 10 étoiles | voir 2.2 | Non lus. |
| MiniLibX macOS (`minilibx_opengl`, `minilibx_mms`) | archives de l'intra | Pas de copie publique officielle trouvée ; non compilées (§5.A.6). |

---

## 4. Concepts

Découpage en **10 pages**. L'ordre suit le travail d'un étudiant : d'abord la carte, sans fenêtre (lire le fichier, le ranger en mémoire, appliquer les règles, vérifier le chemin), puis la MiniLibX (compiler et ouvrir, images, événements), puis la fermeture et le bonus. Les quatre premières pages se font sans MiniLibX : un étudiant peut écrire et tester toute sa vérification de carte avant d'ouvrir une fenêtre [déduit].

Les expériences se font dans le banc ou sur un poste Linux 42. Les programmes **appellent** la MiniLibX, `getline`, `make`, ou montrent une grille jouet ; aucun ne lit ni ne vérifie une carte so_long. Sauf mention contraire, chaque résultat attendu est **[testé]** dans le banc amd64.

**Vérification des pages** (proposition, §5.B.8) : les expériences sans clavier (fenêtre, image, xpm, valgrind, édition de liens, Makefile, `getline`, grille) gardent une vraie `verif`, avec Xvfb lancé par la commande (1,3 à 1,6 s). Celles qui demandent une touche ou la croix sont `verif: null`, avec la preuve du banc (`xdotool`) citée en commentaire ; les valeurs des touches se vérifient par `grep` dans `keysymdef.h`.

**Atelier interactif** : le type `atelier` des pages n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Les idées ci-dessous sont des pistes ; à défaut, des étapes « prédis puis teste ».

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de so_long v5.0 | Ce que demande le sujet (et ce qu'il ne dit pas), MiniLibX obligatoire, libft permise, fiche, testers et leurs conventions, ordre conseillé. |
| 2 | `lire-le-fichier-ber` | Lire le fichier `.ber` : lignes, `\n` final, `\r`, lignes vides | Renvoi à get_next_line ; ce que contient vraiment un fichier ; `wc -l` ; extension et chemin invalide. |
| 3 | `grille-en-memoire` | Ranger une carte en mémoire : un tableau de chaînes | `[y][x]`, hauteur et largeur, copie avant de marquer, littéraux, libération. |
| 4 | `valider-une-carte` | Les règles d'une carte valide, et `Error\n` | Les règles du sujet une par une, ce qu'il ne dit pas, messages explicites, stdout ou stderr, testers. |
| 5 | `chemin-valide` | Chemin valide : parcourir une grille (flood fill, BFS) | L'idée du parcours, traces à la main sur une grille jouet, 4 voisins, récursion contre file, la question de la sortie. |
| 6 | `minilibx-compiler-et-ouvrir` | La MiniLibX : compiler, se connecter, ouvrir une fenêtre | Serveur X et `DISPLAY`, `mlx_init`, `-lmlx -lXext -lX11`, ordre des `-l`, Makefile sans relink, Linux contre macOS. |
| 7 | `images-et-tuiles` | Images, xpm et tuiles : dessiner une carte | `mlx_new_image`, `mlx_xpm_file_to_image`, `size_line`, pourquoi pas `mlx_pixel_put`, coordonnées case → pixel, taille de l'écran, redessiner. |
| 8 | `evenements-et-boucle` | Événements : la boucle, les touches, la croix | `mlx_loop`, hooks, `KeyRelease` contre `KeyPress` et masque, keysyms, événement 17, `mlx_loop_end`, compteur dans le shell. |
| 9 | `fermer-proprement` | Fermer proprement : ESC, croix, erreurs et valgrind | Ordre de destruction, `free(mlx)`, tous les chemins de sortie, sortie après une erreur à moitié initialisée. |
| 10 | `bonus-ennemis-animation` | Bonus : ennemis, animation, compteur à l'écran | `loop_hook`, `gettimeofday`, `mlx_string_put`, ce que la fiche note. |

---

### Concept 1 : Vue d'ensemble de so_long v5.0

**À comprendre**
1. On rend un **programme**, `so_long`, qui prend **une carte `.ber`** en argument, l'affiche dans une fenêtre avec la **MiniLibX**, et laisse jouer : déplacer le joueur (WASD, ZQSD ou flèches), ramasser tous les collectibles, sortir [sujet].
2. À chaque mouvement, le **nombre de mouvements** s'affiche dans le shell [sujet].
3. ESC **et** la croix de la fenêtre ferment proprement [sujet ; fiche].
4. Une carte invalide (caractère inconnu, pas rectangulaire, pas entourée de murs, `P` ou `E` absent ou en double, aucun `C`, pas de chemin valide) donne `Error\n` puis un message explicite, et une sortie propre [sujet].
5. La libft et `ft_printf` sont permis ; les images de la MiniLibX sont **obligatoires** (pas de dessin pixel par pixel : la fiche le contrôle dans le code) [sujet ; fiche].
6. On rend aussi ses **cartes** et ses **textures** [sujet].
7. La fiche : `make` sans relink, cartes de tailles et de largeurs de ligne différentes, fichier mal configuré ou introuvable, fenêtre qui survit au masquage, croix, ESC, déplacements, murs, sortie seulement après tous les collectibles, compteur, images de la MLX [fiche].
8. Ordre conseillé : la carte sans fenêtre (concepts 2 à 5), puis la MiniLibX (6 à 8), puis la fermeture (9) [déduit].

**Man pages** : `man ./man/man3/mlx.3` dans le dépôt de la MiniLibX.

**Expériences**
1. Lire le sujet, puis écrire **avant de coder** un dossier de cartes de test : une valide, une par règle cassée, une sans `\n` final, une en `\r\n`, une très grande. [à faire par l'étudiant]
2. `od -c` sur la carte d'exemple du sujet recopiée dans un fichier : 70 octets, 5 lignes de 13 caractères plus `\n`. [testé]

**Atelier interactif** : pas utile. Une checklist (Makefile et règles, pas de relink, `.ber` en argument, règles de carte, `Error\n`, ESC, croix, compteur, images, README) suffit.

**Quiz**
1. *La libft est-elle permise ?* **Oui**.
2. *Peut-on dessiner chaque case avec `mlx_pixel_put` ?* **Non** : « The use of the images of the MiniLibX is mandatory », la fiche le vérifie.
3. *Où s'affiche le compteur de mouvements dans la partie obligatoire ?* **Dans le shell**.
4. *Le programme doit-il calculer le plus court chemin ?* **Non** : c'est le but du joueur ; le programme vérifie qu'un chemin **existe**.

**Défi modification en soutenance** : « Fais afficher le compteur toutes les deux cases seulement » ou « ajoute la touche Q pour quitter ». Combien d'endroits du code faut-il toucher ?

**Ressources** : R1, R2, R13, R14.

---

### Concept 2 : Lire le fichier `.ber` : lignes, `\n` final, `\r`, lignes vides

**À comprendre**
1. Une carte est un fichier texte ; on le lit avec `open` et `read`, souvent avec sa get_next_line (fonctions autorisées : `open, close, read`) [sujet ; carte get_next_line].
2. Ce qu'il y a dans le fichier n'est pas toujours ce qu'on croit [testé] :
   - la dernière ligne peut ne **pas** finir par `\n` ;
   - une **ligne vide** en fin de fichier est une ligne de plus (un `\n` seul) ;
   - un fichier écrit sous Windows a des fins de ligne **`\r\n`** : un caractère `\r` de plus par ligne, invisible ;
   - un fichier peut être vide.
3. `wc -l` compte les `\n`, pas les lignes : 4 pour une carte de 5 lignes sans `\n` final [testé].
4. Le sujet ne dit rien des `\r`, des lignes vides ni du `\n` final ; il dit seulement que la carte ne contient que `0 1 C E P` (le `\n` sépare les lignes) [sujet ; déduit]. Décider et savoir le justifier (§5.B.6).
5. Avant de lire : l'argument. « with the extension .ber » [sujet] ; la fiche teste « an invalid file path » [fiche]. `open` échoue sur un fichier absent (`ENOENT`) ou sans droits (`EACCES`) ; `read` échoue sur un répertoire (`EISDIR`) : `perror` et `strerror` donnent le message [man ; carte get_next_line concept 8].
6. Lire **toute** la carte avant d'ouvrir la fenêtre : la taille de la fenêtre dépend de la carte, et une carte invalide ne doit pas ouvrir de fenêtre [déduit].

**Man pages** : `open(2)` (ERRORS), `read(2)`, `perror(3)`, `strerror(3)`.

**Expériences**
1. `lignes.c` sur `m/sujet.ber` : 5 lignes de 14 octets, toutes avec `\n` ; `wc -l` → 5. [testé]
2. `lignes.c m/sans_nl_final.ber` : la 5e ligne fait 13 octets, sans `\n` ; `wc -l` → **4**. [testé]
3. `lignes.c m/ligne_vide_fin.ber` : 6 lignes, la 6e d'un octet. [testé]
4. `lignes.c m/crlf.ber` : 5 lignes de **15** octets, `\r : oui` ; `od -c m/crlf.ber | head -2` montre `\r  \n`. [testé]
5. `lignes.c m/vide.ber` → `0 lignes lues`. [testé]
6. `grep -c $'\r'` sur les cartes du tester augustobecker : les 37 invalides contiennent des `\r`. [testé, sur le dépôt cloné le 2026-11-07]

**Atelier interactif** : « Rayons X ». Un fichier affiché caractère par caractère, `\n`, `\r` et fin de fichier visibles ; l'étudiant devine combien de lignes, de quelle longueur, puis on montre la sortie de `lignes.c` et de `wc -l`. À défaut, les expériences 1 à 4.

**Quiz**
1. *Une carte de 5 lignes sans `\n` final : que dit `wc -l` ?* **4**.
2. *Une ligne `1P0E1\r\n` contient combien de caractères avant le `\n` ?* **6** (le `\r` compte).
3. *Le sujet dit-il quoi faire d'une ligne vide en fin de fichier ?* **Non**.
4. *`open("cartes", O_RDONLY)` sur un répertoire échoue-t-il ?* **Non** : c'est `read` qui échoue (EISDIR) (carte get_next_line).

**Défi modification en soutenance** : « Fais accepter les cartes en `\r\n` » ou « fais afficher le numéro de la ligne fautive dans le message d'erreur ».

**Ressources** : R15, R13.

---

### Concept 3 : Ranger une carte en mémoire : un tableau de chaînes

**À comprendre**
1. La représentation la plus simple : un **tableau de chaînes** terminé par `NULL`, une chaîne par ligne [déduit]. D'autres existent (un seul bloc de `largeur × hauteur` caractères) ; le sujet n'impose rien.
2. `grille[y][x]` : **ligne d'abord**, colonne ensuite. `y` descend, `x` va à droite ; c'est aussi le repère de la MiniLibX (« origin for x & y is top left corner of the window, y down is positive ») [testé ; man : `mlx.h`].
3. Hauteur = nombre de chaînes ; largeur = longueur d'une ligne (sans `\n`). Une carte rectangulaire a toutes ses lignes de la même longueur [déduit].
4. Un **littéral** de chaîne (`"#####"`) n'est pas modifiable : écrire dedans est un comportement indéfini ; au banc : Segmentation fault (Linux), Bus error (macOS) [N1570 6.4.5p7 ; testé]. Une grille construite en lisant un fichier est allouée avec `malloc` : elle se modifie [déduit].
5. Un parcours qui **marque** les cases visitées abîme la grille : on marque une **copie** (concept 5), et on libère la copie et l'originale [déduit ; testé sur la grille jouet : `copie[1]` modifiée, `jouet[1]` intacte, valgrind propre].
6. Une case hors de la grille (`y` < 0, `y` ≥ hauteur, `x` ≥ longueur de la ligne) n'existe pas : y lire est un accès hors limites. Sur une carte entourée de murs, un parcours qui s'arrête aux murs ne sort jamais : c'est une raison de vérifier les murs **avant** le chemin [déduit].
7. Penser à ce qu'on garde à côté de la grille : position du joueur, nombre de collectibles restants, nombre de mouvements. Une structure regroupe tout et se passe aux hooks par `param` (concept 8) [déduit ; man mlx_loop].

**Man pages** : `strdup(3)`, `malloc(3)`. N1570 6.4.5 (littéraux de chaîne).

**Expériences**
1. `grille.c` : `jouet[1][3] = '.'`, `jouet[3][1] = '#'`, `hauteur = 4 lignes, largeur = 5 colonnes`. Prédire avant. [testé]
2. `grille.c` : `copie[1] apres ecriture : #*..# ; jouet[1] : #a..#` ; `valgrind -q --leak-check=full` : rien. [testé]
3. `grille.c litteral` → Segmentation fault, exit 139 (Linux) ; Bus error, exit 138 (macOS). [testé]

**Atelier interactif** : « Coordonnées ». Une petite grille ; l'étudiant clique sur une case et doit écrire `grille[?][?]`, ou l'inverse. À défaut, l'expérience 1.

**Quiz**
1. *Dans `char *g[] = {"111", "1a1", "111", NULL}`, où est `a` ?* **`g[1][1]`**.
2. *Quelle est la case de la ligne 2, colonne 0 ?* **`g[2][0]`**.
3. *Peut-on écrire `g[1][1] = 'x';` ?* **Non** : littéral, comportement indéfini (plantage au banc).
4. *Pourquoi faire un parcours sur une copie ?* Pour garder la carte intacte pour le jeu.

**Défi modification en soutenance** : « Fais afficher la carte dans le shell à chaque mouvement » ou « garde aussi le nombre de pas faits sur chaque case ».

**Ressources** : R15.

---

### Concept 4 : Les règles d'une carte valide, et `Error\n`

**À comprendre**
1. Les règles du sujet, une par une [sujet] :
   - seulement `0`, `1`, `C`, `E`, `P` ;
   - **exactement** un `E`, **exactement** un `P`, **au moins** un `C` (« If the map contains duplicate characters (exit/start), an error message should be displayed ») ;
   - **rectangulaire** ;
   - **entourée de murs** ;
   - un **chemin valide** (concept 5).
2. « Rectangulaire » : toutes les lignes ont la même longueur. Un carré est un rectangle ; une carte d'une ligne ne peut pas être entourée de murs avec un `P` dedans [déduit].
3. « Entourée de murs » : la première et la dernière ligne, la première et la dernière colonne ne contiennent que `1` [déduit du sujet].
4. L'ordre des vérifications compte : on ne peut pas parler des bords d'une carte qui n'est pas un rectangle, ni la parcourir sans bords fermés (concept 3) [déduit].
5. La sortie : « exit cleanly, and return "Error\n" followed by an explicit error message of your choice » [sujet]. `Error` seul sur sa ligne, puis le message. **Où** ? Le sujet ne dit pas stdout ou stderr ; les testers lisent **stdout** (convention de tester) ; stderr est l'usage pour une erreur, et `perror` y écrit (§5.B.1) [lu ; déduit].
6. « explicit » : le message dit **quelle** règle est cassée (« la carte n'est pas rectangulaire »), pas seulement « carte invalide » [déduit]. gemartin99 exige une deuxième ligne de plus d'un caractère [lu].
7. « exit cleanly » : tout ce qui a été alloué est libéré avant de sortir, même si l'erreur arrive au milieu de la lecture [sujet ; déduit] (concept 9).
8. Ce qui reste à décider (le sujet se tait) : extension (`.ber.txt`, fichier `.ber`), zéro ou deux arguments, lignes vides, `\r`, carte trop grande pour l'écran (§5.B).

**Man pages** : `write(2)`, `perror(3)`, `exit(3)`.

**Expériences**
1. Sur papier : pour chacune des cartes des testers (R13, R14), dire quelle règle elle casse, puis comparer au nom du fichier. [à faire par l'étudiant]
2. Sur la carte `no_valid_road7.ber` de gemartin99 (`1PEC0000C0000C1` entre deux lignes de murs) : la carte respecte-t-elle les quatre premières règles ? [lu ; déduit : oui, c'est le chemin qui est en cause]
3. Avec son propre programme : `./so_long carte_invalide.ber > out 2> err`, puis regarder où est allé `Error`. [à faire par l'étudiant]

**Atelier interactif** : « Le contrôleur ». Une carte affichée, éditable case par case ; l'étudiant prédit si elle est valide et quelle règle tombe en premier, puis l'atelier montre la liste des règles cassées (calculée par l'atelier, jamais montrée en code). À défaut, l'expérience 1.

**Quiz**
1. *Une carte avec deux `C` et un `E` mais pas de `P` ?* **Invalide** (un seul `P` exigé).
2. *Une carte avec deux `P` ?* **Invalide**, avec un message d'erreur (encadré du sujet).
3. *`Error\n` doit-il être sur stderr ?* **Le sujet ne le dit pas** ; les testers lisent stdout.
4. *Une carte non rectangulaire mais bien entourée de murs ?* **Invalide**.

**Défi modification en soutenance** : « Autorise une deuxième sortie » ou « refuse les cartes de plus de 20 colonnes, avec un message explicite ».

**Ressources** : R1, R2, R13, R14.

---

### Concept 5 : Chemin valide : parcourir une grille (flood fill, BFS)

**À comprendre**
1. « You must verify if there is a valid path in the map. » [sujet]. Lecture usuelle : depuis `P`, on doit pouvoir atteindre **chaque** `C` **et** le `E`, en ne passant que par des cases qui ne sont pas des murs, en quatre directions [déduit du but du joueur, V.1].
2. L'idée du **parcours** : partir d'une case, marquer chaque voisine atteignable, puis les voisines des voisines, jusqu'à ce qu'il n'y ait plus rien de nouveau. À la fin, une case est atteignable si et seulement si elle est marquée. On appelle ça un **flood fill** (remplissage par diffusion, comme l'outil « pot de peinture ») ou, quand on traite les cases dans l'ordre où on les découvre, un **parcours en largeur** (BFS) [R9 ; R10].
3. **Voisins** : 4 (haut, bas, gauche, droite), puisque le joueur ne va pas en diagonale [sujet : « up, down, left, and right »]. Avec 8 voisins, on trouverait des chemins qui n'existent pas [déduit].
4. Ce qu'on doit retenir pendant le parcours : quelles cases sont **déjà marquées** (sinon on tourne en rond), et lesquelles restent **à traiter**. Les deux façons classiques [R10] :
   - **récursive** : chaque case traite elle-même ses voisines ; la pile d'appels garde ce qui reste à faire ; sur une grande carte, la profondeur peut atteindre le nombre de cases (pile limitée à environ 8 Mio, carte get_next_line concept 6) [déduit] ;
   - **avec une file** : on range les cases découvertes et on les traite dans l'ordre ; c'est le BFS, qui donne en plus la **distance** de chaque case au départ.
5. La question que le sujet ne tranche pas : **la sortie se traverse-t-elle** pendant le parcours ? Si oui, `P E C` sur une ligne est valide ; si non, invalide. gemartin99 la traite comme un **mur** (convention de tester, 2.2) ; la fiche dit seulement qu'on finit en marchant dessus « only after picking every collectible » [lu ; fiche]. Le choix dépend aussi de ce que fait **le jeu** quand on marche sur `E` trop tôt (bloqué ou pas) : il faut que la vérification et le jeu disent la même chose (§5.B.2) [déduit].
6. Le parcours **marque** des cases : il travaille sur une copie de la grille (concept 3).
7. Cette page n'écrit **pas** le parcours : elle le fait faire à la main. Le code est l'objet même du projet [règle de la carte].

**Trace à la main** (grille jouet ; `#` = mur, `.` = libre, `a` = départ, `b` = cible ; ce ne sont pas des cartes so_long) [déduit, à refaire par l'étudiant] :

```
  x 0123456
y
0   #######
1   #a..#.#
2   #.#.#.#
3   #...#b#
4   #######
```

Départ `a` en (x=1, y=1). Ordre des voisins : haut, bas, gauche, droite. File au départ : (1,1), distance 0.

| Étape | Case traitée | Voisins nouveaux (marqués et ajoutés) | File après |
|---|---|---|---|
| 1 | (1,1) | (1,2), (2,1) | (1,2) (2,1) |
| 2 | (1,2) | (1,3) | (2,1) (1,3) |
| 3 | (2,1) | (3,1) | (1,3) (3,1) |
| 4 | (1,3) | (2,3) | (3,1) (2,3) |
| 5 | (3,1) | (3,2) | (2,3) (3,2) |
| 6 | (2,3) | (3,3) | (3,2) (3,3) |
| 7 | (3,2) | aucun ((3,3) est déjà marquée) | (3,3) |
| 8 | (3,3) | aucun | vide |

Résultat : 8 cases marquées, dont `a`. La colonne x = 5 ((5,1), (5,2), (5,3) = `b`) n'est jamais atteinte : la colonne x = 4 est un mur sur toute sa hauteur. **`b` est inatteignable.** Distances : `a` 0 ; (1,2) et (2,1) 1 ; (1,3) et (3,1) 2 ; (2,3) et (3,2) 3 ; (3,3) 4.

Variante à faire à la main : remplacer le mur (4,1) par `.`. Combien d'étapes de plus ? À quelle distance est `b` ? [réponse : (4,1) est atteinte depuis (3,1) à la distance 3, puis (5,1) à 4, (5,2) à 5, `b` à **6** ; déduit]

Variante « porte » : dans `#a+b#`, `+` est une case spéciale. Si `+` se traverse, `b` est atteignable ; sinon, non. C'est exactement la question de la sortie (point 5).

**Man pages** : aucune ; R9 (animation du parcours en largeur), R10.

**Expériences**
1. Refaire la trace ci-dessus sur papier, puis la variante sans le mur (4,1). [à faire par l'étudiant]
2. Sur Red Blob Games (R9), placer des murs pour isoler une case et regarder la frontière s'arrêter. [lu]
3. Prendre les 16 cartes `no_valid_road*.ber` de gemartin99 et dire, pour chacune, quelle case est inatteignable, et si la réponse change quand `E` se traverse. [lu ; à faire par l'étudiant]

**Atelier interactif** : « Pot de peinture ». Une grille jouet où l'on pose des murs ; un bouton « étape » colore une case de plus (la prochaine de la file), la file est affichée à côté ; un interrupteur « la case spéciale se traverse ». L'atelier ne montre pas de code. Fort intérêt pédagogique : c'est le concept le plus difficile du projet. À défaut, la trace en étapes « prédis puis teste ».

**Quiz**
1. *Combien de voisins a une case pour so_long ?* **4**.
2. *Que se passe-t-il si on ne marque pas les cases déjà vues ?* Le parcours repasse sans fin par les mêmes cases.
3. *Dans la grille jouet, `b` est-il atteignable ?* **Non**.
4. *Le sujet dit-il si la sortie se traverse pendant la vérification ?* **Non** (un tester le suppose ; à décider et à défendre).

**Défi modification en soutenance** : « Affiche dans le shell le nombre de cases atteignables depuis le départ » ou « refuse aussi les cartes où un collectible est à plus de 30 pas du départ ».

**Ressources** : R9, R10, R14.

---

### Concept 6 : La MiniLibX : compiler, se connecter, ouvrir une fenêtre

**À comprendre**
1. X11 est un système client-serveur : le **serveur X** gère l'écran, le clavier et la souris ; le programme est un client qui lui envoie des ordres de dessin et reçoit des événements. « A network connection must be established between these two entities » [man mlx].
2. `mlx_init()` ouvre cette connexion (le serveur est désigné par la variable `DISPLAY`) et rend un identifiant `void *`, ou **NULL** si la connexion échoue [man mlx ; source]. Sans `DISPLAY` : NULL [testé].
3. `mlx_new_window(mlx, largeur, hauteur, titre)` rend un identifiant de fenêtre ou NULL [man mlx_new_window]. Rien ne limite la taille : une fenêtre de 5000 × 4000 s'ouvre sur un écran de 1920 × 1080 ; une taille 0 fait mourir le programme (erreur X `BadValue`) [testé].
4. Compiler : `-I` vers `mlx.h` ; lier avec `-lmlx -lXext -lX11` **après** les objets [man mlx ; testé]. Oublier `-lXext` ou mettre les `-l` avant les `.o` donne des `undefined reference` [testé].
5. La MiniLibX Linux se compile par son propre `make` (qui lance `configure`) [source ; testé]. Le Makefile du projet appelle ce `make`, comme pour la libft [sujet, règle libft ; déduit]. **Relink** : si `$(NAME)` dépend d'une règle `.PHONY` qui lance ce `make`, l'édition de liens repasse à chaque `make` [testé ; R11].
6. **Linux contre macOS** [lu ; déduit] :
   - la fiche fournit trois archives : `minilibx-linux.tgz` (X11), `minilibx_opengl.tgz` et `minilibx_mms_20200219_beta.tgz` (macOS) [fiche] ;
   - sur macOS, on lie avec `-framework OpenGL -framework AppKit`, et la version mms est une bibliothèque dynamique (`libmlx.dylib` à côté de l'exécutable) [R5] ;
   - les codes de touches, le masque de `mlx_hook` et certaines fonctions (`mlx_loop_end`, `mlx_destroy_display`, `mlx_get_screen_size`) diffèrent ou manquent selon la version [R5 ; §5.A.6]. Un projet écrit sur un Mac se recompile et se reteste sur le poste où il sera corrigé.
7. `mlx.h` déclare encore des fonctions sans prototype (`void *mlx_init();`) : gcc 11 accepte avec `-Wall -Wextra -Werror` [testé] ; le dépôt a reçu un correctif « fix compilation for gcc 15.2.1 » en 2026-04 [source : historique].

**Man pages** : `mlx.3` (LINKING MiniLibX, RETURN VALUES), `mlx_new_window.3`.

**Expériences**
1. `fenetre.c` sans serveur X (`env -u DISPLAY ./f 320 200 tout`) : `mlx_init -> NULL`, exit 1. [testé]
2. `fenetre.c` avec Xvfb : `mlx_init -> ok`, `ecran : 1280 x 1024`, `mlx_new_window(320, 200) -> ok`, `mlx_loop rendu apres 3 tours`. [testé, 1,3 à 1,6 s compilation comprise]
3. Compiler `fenetre.c` sans `-I`, sans `-lXext`, puis avec les `-l` avant le `.o` : lire les trois erreurs. [testé]
4. `fenetre.c 5000 4000 tout attendre` + `xwininfo` : `Width: 5000`, `Height: 4000` ; `fenetre.c 0 0 tout` : `BadValue`, exit 1 ; `-5 10` : `Width: 65531`. [testé]
5. Dossier `mk/` : `make -f Makefile.bon` deux fois → « Nothing to be done for 'all'. » ; `make -f Makefile.relink` deux fois → la ligne `cc … -o hello` repasse. [testé]

**Atelier interactif** : « Client et serveur ». Deux boîtes, le programme et le serveur X ; chaque appel (`mlx_init`, `mlx_new_window`, `mlx_put_image_to_window`) envoie une flèche vers le serveur, chaque touche une flèche retour ; un interrupteur « DISPLAY défini » coupe la connexion. Intérêt moyen ; à défaut, les expériences 1 et 2.

**Quiz**
1. *Que rend `mlx_init` sans serveur X ?* **NULL**.
2. *Quelles bibliothèques faut-il sous Linux ?* **`-lmlx -lXext -lX11`**, après les objets.
3. *`mlx_new_window(5000, 4000)` échoue-t-elle sur un écran 1920 × 1080 ?* **Non**.
4. *Pourquoi un second `make` refait-il l'édition de liens quand `$(NAME)` dépend d'une règle `.PHONY` ?* Une cible `.PHONY` est toujours considérée comme à refaire.

**Défi modification en soutenance** : « Mets le nombre de mouvements dans le titre de la fenêtre » (que faut-il recréer ?) ou « change la taille des tuiles et recompile sans relink inutile ».

**Ressources** : R3, R4, R5, R11.

---

### Concept 7 : Images, xpm et tuiles : dessiner une carte

**À comprendre**
1. Une **image** MiniLibX est un tableau de pixels en mémoire, qu'on envoie d'un coup dans la fenêtre avec `mlx_put_image_to_window(mlx, win, img, x, y)` ; `(x, y)` est le coin haut-gauche de l'image dans la fenêtre [man mlx_new_image].
2. Deux façons d'en obtenir une [man] :
   - `mlx_new_image(mlx, l, h)` : une image vide ; `mlx_get_data_addr` donne l'adresse des pixels, `bits_per_pixel`, `size_line` (« the number of bytes used to store one line of the image in memory ») et `endian` ;
   - `mlx_xpm_file_to_image(mlx, fichier, &l, &h)` : une image chargée depuis un fichier **XPM** (format texte), et sa taille.
3. Le XPM de la MiniLibX n'est pas la bibliothèque Xpm standard : « You may not be able to read all types of xpm images. It however handles transparency. » [man]. Fichier absent ou cassé : NULL [testé] ; sur une MiniLibX plus ancienne, un en-tête cassé fait **planter** (Segmentation fault au commit `b8de9b4`) [testé].
4. Pourquoi des images et pas `mlx_pixel_put` : chaque `mlx_pixel_put` est un ordre envoyé au serveur ; une image envoie tous ses pixels en une fois [déduit ; man : « The user can draw inside the image […] and can dump the image inside a specified window at any time »]. La fiche le contrôle (« instead of putting pixels one by one ») [fiche].
5. **Tuiles** : chaque case de la carte devient une image carrée de `T` pixels ; la case `(x, y)` se dessine au pixel `(x × T, y × T)` ; la fenêtre fait `largeur × T` sur `hauteur × T` [déduit]. Avec `T` = 64 et un écran de 1920 × 1080, ça fait au plus 30 colonnes et 16 lignes [déduit] ; au-delà, la fenêtre déborde (concept 6). `mlx_get_screen_size` donne la taille de l'écran (Linux) [source ; testé].
6. Charger chaque texture **une fois**, au début, pas à chaque dessin ; chaque image chargée sera détruite à la fin (concept 9) [déduit ; testé : images gardées = fuite].
7. **Redessiner** : la fiche cache et minimise la fenêtre. Ce qu'un serveur X garde d'une fenêtre cachée dépend du bureau ; redessiner sur l'événement `Expose` (12, `mlx_expose_hook`) ou après chaque mouvement évite une fenêtre noire [man mlx_loop : « this is called an "expose" event, and it is your program's job to handle it » ; à vérifier sur un poste 42, §5.A.3].
8. Les assets : le sujet cite itch.io et demande de respecter le travail des autres (licences) [sujet].

**Man pages** : `mlx_new_image.3` (en entier), `mlx_pixel_put.3`.

**Expériences**
1. `image.c` : `mlx_new_image(10, 10) : bits_per_pixel 32, size_line 40, endian 0` ; `(13, 7)` : `size_line 52` ; `x/carre.xpm` → `ok, 4 x 4` ; `x/absent.xpm` → `NULL, -1 x -1` ; `x/casse.xpm` → `NULL, -1 x -1`. [testé]
2. Ouvrir `x/carre.xpm` dans un éditeur : en-tête `"4 4 2 1"` (largeur, hauteur, nombre de couleurs, caractères par pixel), table des couleurs, puis les lignes de pixels. [lu]
3. Calcul à la main : la carte d'exemple du sujet (13 × 5) avec des tuiles de 32 px : quelle taille de fenêtre ? (416 × 160) ; la carte « minimale » (34 × 6) en 64 px ? (2176 × 384, plus large qu'un écran 1920). [déduit]

**Atelier interactif** : « Damier ». Une petite grille et un curseur de taille de tuile ; l'atelier dessine le cadre de la fenêtre par-dessus un écran de 1920 × 1080 et montre quand il déborde ; un clic sur une case affiche ses coordonnées en case et en pixel. À défaut, l'expérience 3.

**Quiz**
1. *Que rend `mlx_xpm_file_to_image` pour un fichier absent ?* **NULL**.
2. *Où se dessine la case (x = 3, y = 2) avec des tuiles de 32 px ?* Au pixel **(96, 64)**.
3. *Pour aller à la ligne suivante dans les pixels d'une image, on ajoute quoi ?* **`size_line`**.
4. *Peut-on dessiner la carte avec `mlx_pixel_put` ?* **Non** (images obligatoires).

**Défi modification en soutenance** : « Change la texture du joueur selon sa direction » ou « dessine les collectibles déjà ramassés en gris ».

**Ressources** : R4, R5, R16.

---

### Concept 8 : Événements : la boucle, les touches, la croix

**À comprendre**
1. `mlx_loop(mlx)` attend les événements et appelle la fonction associée à chacun [man mlx_loop]. Tout ce qui se passe après l'ouverture de la fenêtre arrive **par des hooks**.
2. Un hook reçoit un `param` choisi à l'enregistrement : « This address is never used nor modified by the MiniLibX » [man]. On y passe l'adresse d'une structure avec tout l'état du jeu [déduit].
3. Les fonctions d'enregistrement (Linux) [source ; testé] :
   - `mlx_key_hook(win, f, param)` : `f(int keysym, void *param)` appelée au **relâchement** de la touche (événement 3, `KeyRelease`) ;
   - `mlx_hook(win, 2, 1L<<0, f, param)` : au **appui** (`KeyPress`) ; **avec un masque 0, rien n'arrive** ;
   - `mlx_hook(win, 17, 0, f, param)` : la **croix** (le message `WM_DELETE_WINDOW` du gestionnaire de fenêtres est détourné vers l'événement 17) ;
   - `mlx_loop_hook(mlx, f, param)` : appelée quand il n'y a pas d'événement (animation, bonus) ;
   - `mlx_expose_hook(win, f, param)` : quand la fenêtre doit être redessinée.
4. Le prototype compte : `mlx_key_hook` attend exactement `int (*)(int, void *)` ; une fonction qui prend un `t_jeu *` ne compile pas avec `-Werror` avec le `mlx.h` du banc (GitHub, `f07d00f`) [testé] ; avec l'archive de l'intra (commit `7dc53a4`, 2021), les hooks sont déclarés en `int (*)()` et tout compile (erratum relevé par la carte fract-ol). `mlx_hook` accepte n'importe quel pointeur de fonction, sans vérifier [source].
5. Les **valeurs** des touches sous Linux sont des keysyms X11 (`w` 119, ESC 65307, flèches 65361 à 65364), minuscules même avec Maj, et suivent la disposition du clavier ; sur macOS ce sont des codes de position Apple (`W` 13, ESC 53, flèches 123 à 126) [lu ; testé pour Linux].
6. **Sortir de la boucle** : `mlx_loop_end(mlx)` (Linux) fait rendre la main à `mlx_loop` ; la man page de 2002 dit encore « This function never returns. » [man ; testé]. Détruire la fenêtre dans un hook sans `mlx_loop_end` : sans `loop_hook`, le programme reste bloqué [testé]. Appeler `exit` depuis le hook est l'autre façon, à condition d'avoir tout libéré avant (concept 9) [déduit].
7. **Compteur** : « At every move, the current number of movements must be displayed in the shell. » Un appui sur une touche vers un mur n'est pas un mouvement [sujet ; déduit]. Le hook de touche est l'endroit naturel pour compter et afficher [déduit].
8. « The game does not have to be in real time » : le jeu peut ne rien faire entre deux touches ; pas besoin de `loop_hook` dans la partie obligatoire [sujet ; déduit].

**Man pages** : `mlx_loop.3` (en entier) ; `mlx.h` (commentaires « hook funct are called as follow ») ; `keysymdef.h`.

**Expériences**
1. `grep -E '#define XK_(Escape|w|a|s|d|Left|Up|Right|Down) ' /usr/include/X11/keysymdef.h` : `0xff1b`, `0x0077`… ; convertir en décimal (65307, 119). [testé, sans interaction : `verif` possible]
2. `touches.c 0` + touches `w a s d ← ↑ → ↓ Esc` : neuf lignes `KeyRelease (mlx_key_hook)` (119, 97, 115, 100, 65361, 65362, 65363, 65364, 65307), **aucune** ligne `KeyPress`, puis `ESC : mlx_loop_end`, `sortie propre`. [testé au banc avec `xdotool` ; `verif: null`]
3. `touches.c 1` + `w`, Maj+W, `z`, `q`, Esc : chaque touche donne `KeyPress` puis `KeyRelease` ; Maj+W donne 65505 puis **119**. [testé au banc avec `xdotool` ; `verif: null`]
4. `touches.c 1` + croix (`croix.c`) : `evenement 17 : mlx_loop_end`, `sortie propre` ; `touches.c 1 sans17` + croix : le programme ne réagit pas. [testé au banc ; `verif: null`]
5. `boucle.c` (ESC détruit la fenêtre sans `mlx_loop_end`) : bloqué ; `boucle.c avec_loop_hook` : `mlx_loop a rendu la main`. [testé au banc ; `verif: null`]
6. Compiler `touches_typed.c` : `incompatible pointer type`. [testé, sans interaction : `verif` possible]
7. Sur un poste 42 : lancer `touches.c 1`, taper, cliquer sur la croix. [à faire par l'étudiant]

**Atelier interactif** : « Standard téléphonique ». Une fenêtre et des événements qui arrivent (appui, relâchement, croix, expose) ; l'étudiant branche ou débranche les hooks et règle le masque ; l'atelier montre quel hook est appelé, avec quel nombre, et si la boucle continue. Intérêt fort pour le masque et l'événement 17. À défaut, les expériences 2 à 4 en étapes.

**Quiz**
1. *`mlx_key_hook` appelle sa fonction à l'appui ou au relâchement (Linux) ?* **Au relâchement**.
2. *`mlx_hook(win, 2, 0, f, p)` : quand `f` est-elle appelée ?* **Jamais** (masque 0).
3. *Quelle valeur reçoit le hook pour ESC sous Linux ?* **65307** (`XK_Escape`).
4. *Sans hook sur l'événement 17, que fait la croix ?* **Rien** dans le programme.

**Défi modification en soutenance** : « Fais avancer le joueur de deux cases avec Maj » (que reçoit le hook ?) ou « affiche “mur !” quand on tente d'y entrer, sans compter le mouvement ».

**Ressources** : R4, R5, R6, R7, R8.

---

### Concept 9 : Fermer proprement : ESC, croix, erreurs et valgrind

**À comprendre**
1. « quit the program in a clean way » (ESC et croix) et « exit cleanly » (carte invalide) [sujet] ; la fiche vérifie les fuites avec « leaks, valgrind, or e_fence » [fiche].
2. Ce qu'il faut rendre, dans l'ordre inverse de la création [man ; source ; testé] :
   - chaque image (`mlx_destroy_image`) ;
   - la fenêtre (`mlx_destroy_window`) ;
   - la connexion (`mlx_destroy_display`, Linux) ;
   - puis **`free(mlx)`** : `mlx_destroy_display` ne fait que `XCloseDisplay`, il ne libère pas la structure rendue par `mlx_init` ;
   - enfin ce que le programme a alloué lui-même (la grille, ses copies).
3. Au banc : tout rendu → « in use at exit: 0 bytes » ; sans `mlx_destroy_display` ni `free` → 136 octets « definitely lost » et 77 Ko « still reachable » ; images gardées → « definitely lost » et « indirectly lost » [testé].
4. **Tous les chemins de sortie** : ESC, croix, victoire, défaite (bonus), et chaque erreur. Une erreur peut arriver quand tout n'est pas encore créé (fenêtre ouverte mais texture absente) : la fonction de sortie ne détruit que ce qui existe [déduit ; testé : `mlx_xpm_file_to_image` rend NULL].
5. Une fonction de sortie unique, appelée par tous les chemins, évite d'en oublier un ; elle reçoit l'état du jeu par `param` comme les hooks [déduit]. Non repris dans les pages : voir 5.C.8.
6. `exit` dans un hook est permis (fonction autorisée) ; il ne libère rien : la mémoire allouée est rendue au système, mais valgrind la compte [déduit ; carte get_next_line concept 7 pour les catégories].
7. Les blocs « still reachable » de Xlib disparaissent avec `mlx_destroy_display` [testé]. Sur macOS, pas de valgrind ; `leaks` [R2] et la MiniLibX macOS n'ont pas été mesurés [§5.A.6].

**Man pages** : `mlx_new_window.3` (`mlx_destroy_window`), `mlx_new_image.3` (`mlx_destroy_image`) ; `mlx.h` (`mlx_destroy_display`, sans man page) ; manuel Memcheck (R12).

**Expériences**
1. `valgrind --leak-check=full --show-leak-kinds=all ./f 320 200 tout` : `in use at exit: 0 bytes in 0 blocks`, `ERROR SUMMARY: 0 errors`. [testé]
2. Même chose avec `fenetre` : `definitely lost: 136 bytes in 1 blocks`, `still reachable: 77,357 bytes in 43 blocks` ; avec `rien` : en plus `indirectly lost: 1,096 bytes in 2 blocks`. [testé]
3. `valgrind --leak-check=full ./i garde` (images gardées) : `definitely lost: 264 bytes in 3 blocks`, `indirectly lost: 408 bytes in 3 blocks` ; `./i` : `All heap blocks were freed -- no leaks are possible`. [testé]
4. Sur son propre programme : valgrind après ESC, après la croix, après une carte invalide, après une texture renommée. [à faire par l'étudiant]

**Atelier interactif** : « Démontage ». Les objets créés (connexion, fenêtre, trois images, grille) en pile ; l'étudiant les retire dans l'ordre de son choix et voit le rapport valgrind correspondant (valeurs du banc). À défaut, les expériences 1 à 3.

**Quiz**
1. *`mlx_destroy_display` libère-t-il le pointeur rendu par `mlx_init` ?* **Non** : `free(mlx)` après.
2. *Faut-il détruire les images avant ou après la connexion ?* **Avant**.
3. *Une texture manque : que doit faire le programme ?* `Error\n`, un message, et libérer ce qui a déjà été créé.
4. *Combien de chemins de sortie a la partie obligatoire ?* Au moins **quatre** : ESC, croix, victoire, erreur.

**Défi modification en soutenance** : « Ajoute la touche R qui recharge la carte depuis le fichier » (que faut-il libérer avant ?) ou « affiche le nombre de mouvements final en quittant, quel que soit le chemin de sortie ».

**Ressources** : R4, R12, R15.

---

### Concept 10 : Bonus : ennemis, animation, compteur à l'écran

**À comprendre**
1. Trois points [sujet] : perdre au contact d'une « enemy patrol », une animation de sprite, le compteur affiché **dans la fenêtre**. La fiche : « Enemies » (oui/non), « Sprite animation » (0 à 5, « The evaluated student has to explain what it is and how they did it »), « Counter on screen » (0 à 5, « using texture or mlx_string_put() ») [fiche].
2. Évalué seulement si l'obligatoire est parfait, « and the error management handles unexpected or bad usage » [sujet ; fiche].
3. **Animation** : changer d'image au fil du temps, donc faire quelque chose **sans** touche : c'est le rôle de `mlx_loop_hook` (« called when no event occurs ») [man mlx_loop]. `gettimeofday` (autorisé depuis la v4.0) mesure le temps écoulé ; compter les appels du `loop_hook` dépend de la vitesse de la machine [sujet ; déduit]. Un `loop_hook` tourne sans arrêt : la boucle utilise tout un cœur si on ne fait rien pour l'en empêcher [source : la boucle ne bloque plus quand un `loop_hook` existe ; à mesurer, §5.A.8].
4. **Ennemis** : une nouvelle lettre dans la carte (le sujet n'en définit aucune : à choisir et documenter), ou des ennemis placés par le programme. Une patrouille qui bouge demande le temps (point 3) ou les mouvements du joueur [déduit]. Le chemin valide doit-il éviter les ennemis ? Le sujet se tait [déduit].
5. **Compteur à l'écran** : `mlx_string_put(mlx, win, x, y, couleur, chaîne)` écrit du texte dans la fenêtre [man : `mlx.h`] ; il dessine par-dessus, il faut donc redessiner la case dessous à chaque changement [déduit ; à vérifier au banc]. L'effacement n'est pas repris dans les pages : voir 5.C.9.
6. « You are allowed to use other functions to complete the bonus part, provided their use is justified » [sujet].
7. Fichiers `_bonus` et règle `bonus` (§1.4).

**Man pages** : `mlx_loop.3` (`mlx_loop_hook`), `gettimeofday(2)`, `mlx.h` (`mlx_string_put`).

**Expériences**
1. `fenetre.c` montre qu'un `loop_hook` est appelé sans aucun événement : « mlx_loop rendu apres 3 tours ». [testé]
2. Sur papier : une animation de 4 images à 4 images par seconde ; combien de microsecondes entre deux changements ? (250 000) [déduit]
3. Sur son propre projet : afficher le compteur avec `mlx_string_put`, puis bouger dix fois ; le texte se superpose-t-il ? [à faire par l'étudiant ; à vérifier]

**Atelier interactif** : pas utile ; une frise du temps avec les appels du `loop_hook` et les changements d'image suffirait.

**Quiz**
1. *Quelle fonction de la MiniLibX permet de faire bouger quelque chose sans touche ?* **`mlx_loop_hook`**.
2. *`gettimeofday` est-il autorisé ?* **Oui** (depuis la v4.0).
3. *Le bonus est-il évalué si la croix ne ferme pas proprement ?* **Non**.
4. *Le sujet définit-il une lettre pour les ennemis dans la carte ?* **Non**.

**Défi modification en soutenance** : « Fais clignoter la sortie quand tous les collectibles sont ramassés » ou « accélère l'animation à chaque collectible ».

**Ressources** : R4, R5.

---

## 5. Incertitudes et décisions

### 5.A Incertitudes factuelles

1. **Feuille de correction actuelle** : la seule copie est une capture d'avril 2023 (campus de Lausanne). La fiche v5.0 peut avoir ajouté le README, la modification en soutenance, et corrigé « the 5 following tests » (3 listés). **À vérifier sur l'intra.**
2. **Version de la MiniLibX au cluster** : la fiche fournit `minilibx-linux.tgz` sans date ; le banc utilise le commit `f07d00f` (2026-06-20). Le plantage sur un xpm cassé a été observé au commit précédent (`b8de9b4`) ; je n'ai pas cherché depuis quand il existe. Les autres comportements cités (`mlx_key_hook` au relâchement, masque, événement 17, `mlx_destroy_display` sans `free`) viennent de fichiers qui n'ont pas bougé depuis des années d'après leurs en-têtes [à vérifier dans l'archive de l'intra].
3. **Pas de gestionnaire de fenêtres au banc** : masquer, minimiser, déplacer hors de l'écran (fiche, « Technical elements of the display »), le comportement d'une fenêtre plus grande que l'écran, et ce qui reste d'une fenêtre recouverte ne sont **pas** mesurés. La croix est simulée par `croix.c`, qui envoie le même message qu'un gestionnaire de fenêtres (`WM_PROTOCOLS` / `WM_DELETE_WINDOW`) ; le comportement réel d'un bureau Ubuntu (par exemple une proposition de « forcer à quitter » quand le programme ne répond pas) est [à vérifier].
4. **Émulation Rosetta** : tout le banc graphique est amd64 émulé. Les durées (1,3 à 1,6 s par page) varient selon la machine ; la machine était chargée (autres bancs en parallèle).
5. **Clavier** : les essais au clavier passent par `xdotool` (extension XTest) avec une disposition US. Les valeurs pour un AZERTY (touche Z → 122 sous Linux, 13 sous macOS) sont **déduites** des sources, pas mesurées.
6. **MiniLibX macOS** : non compilée ni lancée. D'après 42docs, le masque de `mlx_hook` y est ignoré et les événements 2, 3, 4, 5, 6, 12, 17 sont gérés [lu]. Je n'ai pas vérifié la présence de `mlx_loop_end`, `mlx_destroy_display` et `mlx_get_screen_size` dans les archives `opengl` et `mms` [à vérifier], ni le comportement de `leaks` sur un programme MiniLibX.
7. **« All functions of the MiniLibX »** : les fonctions internes (`mlx_int_*`) en font-elles partie ? Interprétation laissée ouverte (§1.3).
8. **`loop_hook` et processeur** : la lecture de `mlx_loop.c` montre qu'avec un `loop_hook`, la boucle ne s'endort jamais ; la charge processeur n'a pas été mesurée.
9. **`mlx_string_put`** : non essayé au banc (superposition du texte, police par défaut de Xvfb). Dépassé : voir 5.D.4.
10. **Écran 8 bits** : je n'ai pas réussi à provoquer `ERR_NO_TRUECOLOR` (Xvfb propose toujours un visuel 24 bits) ; hors sujet.
11. **Testers non lus** : icr4m/so_long_tester et les testers de moins de 10 étoiles.
12. **N1570 6.4.5p7** (« If the program attempts to modify such an array, the behavior is undefined ») : cité de mémoire du standard, pas relu pour cette carte [à vérifier avant de le citer mot pour mot].

### 5.B Décisions à prendre (propositions)

1. **`Error\n` sur stdout ou stderr** (à l'auteur) : proposition : dire que le sujet ne tranche pas, que stderr est l'usage pour une erreur, et que les deux testers lisent stdout (**convention de tester**) ; l'étudiant choisit et sait défendre. Répercuté : §1.2, §2.2, concept 4.
2. **La sortie se traverse-t-elle pendant la vérification du chemin ?** (à l'auteur) : proposition : présenter les deux lectures, la convention de gemartin99 (`E` infranchissable) étiquetée comme telle, et insister sur la cohérence avec le jeu (bloquer le joueur sur `E` ou le laisser passer). Répercuté : §2.1, §2.2, concept 5.
3. **« shortest possible route »** (à l'auteur) : proposition : « décrit le but du joueur ; le programme n'a pas à calculer un plus court chemin ». Répercuté : §1.2, concept 1.
4. **Extension `.ber`** : proposition : renvoyer au sujet (« with the extension .ber »), citer les cas de gemartin99 (`.ber.txt`, `.bber`, fichier nommé `.ber`) comme jeu d'essai, laisser l'étudiant décider. Répercuté : concepts 2 et 4.
5. **Carte plus grande que l'écran** : proposition : montrer que la MiniLibX ne l'empêche pas (fenêtre 5000 × 4000) et que `mlx_get_screen_size` existe sous Linux ; refuser avec un message, faire défiler ou réduire les tuiles sont trois choix défendables. Répercuté : §2.3, concepts 6 et 7.
6. **Lignes vides, `\r`, `\n` final** : proposition : le sujet se tait ; présenter ce que contient le fichier (expériences de `lignes.c`) et les attentes des testers (ligne vide invalide chez augustobecker), sans trancher. Répercuté : concept 2.
7. **Red Blob Games et Wikipedia** (pseudo-code générique de parcours) : proposition : les garder, cités **après** la trace à la main, avec la mention « pseudo-code générique, pas so_long ». À trancher par l'auteur : si la règle anti-corrigé doit exclure tout pseudo-code de parcours, garder seulement les animations (R9) et retirer R10.
8. **`verif` des pages graphiques** : proposition : vraie `verif` pour tout ce qui ne demande pas de touche (Xvfb lancé dans la commande, jamais `xvfb-run` en dernière commande) ; `verif: null` pour le clavier et la croix, avec la preuve du banc en commentaire. Il faudra ajouter `so_long` à `BANCS` dans `scripts/verifier-docs.ts` (image `horizon-docs-verif-so_long:22.04-amd64`) et une commande de versions.
9. **Ordre des pages** : la carte d'abord (2 à 5), la MiniLibX ensuite (6 à 8) : un étudiant peut tout vérifier sans fenêtre. À l'inverse, on pourrait commencer par la fenêtre pour motiver. Proposition : garder l'ordre du tableau.
10. **Nombre de pages** : 10, dont 4 sans MiniLibX. Fusion possible si l'auteur veut 9 : `grille-en-memoire` dans `lire-le-fichier-ber`.

### 5.C Rulings retenus pour les pages (à relire par l'auteur dans la PR)

Pris pendant la rédaction, appliqués dans les 10 pages.

1. **`Error\n` sur stdout ou stderr** (5.B.1) : laissé au choix. Le sujet ne le dit pas ; la page le dit, montre que les deux testers lus ne regardent que stdout (convention de tester), et laisse l'étudiant choisir et défendre son choix (`vue-ensemble`, `valider-une-carte`).
2. **La sortie `E` pendant la vérification du chemin** (5.B.2) : non tranchée. `chemin-valide` pose la question sur une case spéciale de grille jouet sans la résoudre ; la carte `1PEC0000C0000C1` de gemartin99 est montrée comme une convention de tester (`E` traité comme un mur), pas comme une règle.
3. **Aucun lien de parcours** (5.B.7, tranché contre la proposition) : ni Red Blob Games (R9) ni Wikipedia « Flood fill » (R10), ni dans les pages ni dans les outils, parce qu'elles contiennent du code ou du pseudo-code de parcours. Le parcours s'explique dans `chemin-valide`, par des traces à la main, sans code. R9 et R10 restent en 3.1 comme lectures de l'auteur, pas comme liens d'Horizon.
4. **Le parcours de la Vue d'ensemble sans numéros** : le bloc `etapes` de `vue-ensemble` s'affichait en liste numérotée 1 à 9 (lire, tableau, règles, chemin, fenêtre, images, événements, fermer, bonus), ce qui redonnait le plan du programme. Il est devenu une suite de paragraphes, un par page, sans ordre de construction.
5. **MiniLibX** : les pages suivent la version Linux du banc (commit `f07d00f`). La MiniLibX macOS (`minilibx_opengl`, `minilibx_mms`) n'a été ni compilée ni lancée : tout ce qui la concerne est dit non vérifié (5.A.6). La date de l'archive de l'intra n'est pas connue ; un xpm cassé fait planter l'ancienne version (`b8de9b4`).
6. **Clavier et croix** : simulés par `xdotool` (et `croix.c`) quand c'est déterministe, sinon `verif: null` avec une note.
7. **Outils de l'index** : six liens de 3.1, en `https://` : R3 (MiniLibX Linux), R5 (42 Docs), R6 (Tronche), R14 (tester gemartin99), R11 (GNU make, `.PHONY`), R12 (Valgrind). Écartés des outils : R9 et R10 (point 3), R1 (la transcription du sujet est dans un dépôt d'étudiant nommé `so_long`), R2 (capture, citée dans la page), R13 (cartes en `\r\n`, déjà cité dans `vue-ensemble`), R16 (itch.io, hors apprentissage).
8. **La sortie du programme** (relecture finale, I1) : les pages ne recommandent pas de fonction de sortie unique et n'en donnent pas le contrat. `fermer-proprement` garde une seule question ouverte (« combien d'endroits de ton code peuvent terminer le programme ? ») et la consigne de lister, pour chaque moment d'échec, ce qui existe déjà, sans la liste des phases ni la façon de le savoir. L'ordre de destruction (ce qui dépend de la connexion, puis `mlx_destroy_display`, puis `free(mlx)`) reste : c'est un fait de l'API. `evenements-et-boucle` garde `touches.c` tel quel (la structure `{mlx, win, detruit}` est le minimum pour appeler `mlx_loop_end` depuis un hook), mais ne présente plus les deux variantes de sortie ni la structure en `param` comme modèle ; `grille-en-memoire` ne relie plus la structure du jeu à `void *param`.
9. **Le bonus** (relecture finale, I2) : plus d'animation de sprite au banc. `anime.c` est devenu `tours.c` : son `loop_hook` ne fait que compter ses appels et sort au 10 000e ; `main` lit l'heure avant et après `mlx_loop`. Le hook ne lit pas l'heure, ne compare rien à un seuil et ne pose aucune image. `texte.c` écrit une chaîne fixe, `"texte"`, à `y = 25` et à `y = 0` (ligne de base) ; la superposition, l'effacement par une image et la conversion du nombre en chaîne (`ft_itoa`) ne sont plus montrés ni dits. L'effacement de l'ancien nombre reste une question posée à l'étudiant.

### 5.D Errata et phrases retirées à la relecture

1. **`valider-une-carte` : le raccourci des murs.** Deux phrases disaient que les murs du bord gardent un parcours dans la grille (« qu'arrive-t-il quand il atteint `g[2][6]` dans `trou_a.ber` ») : elles donnaient l'ordre « murs avant chemin » et la simplification « pas de test de bornes si les murs sont vérifiés ». Retirées. De même, l'encadré de `bancale.ber` poussait vers « rectangle avant murs » : sa fin dit maintenant seulement que la carte n'est pas rectangulaire, donc refusée. La question des bords reste ouverte, posée dans `grille-en-memoire`.
2. **`chemin-valide` : le retour du raccourci et le choix d'implémentation de la file.** La consigne « essaie-la sur une carte dont le bord a un trou » faisait retrouver la phrase retirée en 5.D.1 : remplacée par « Écris ta réponse avant ton code. » Deux phrases sur la file donnaient deux décisions d'implémentation (marquer une case en l'entrant dans la file ; une file en tableau de `hauteur × largeur` places, fixée d'avance) : retirées. La page garde seulement le coût : la pile se compte en kilo-octets, le tas en mégaoctets.
3. **`images-et-tuiles` : l'instrument de mesure `/proc/self/io`.** Le premier `compte.c` comptait les requêtes X en lisant un champ interne de la MiniLibX par un cast et en appelant Xlib : recopiable, et hors des fonctions autorisées. Il compte maintenant les écritures du programme par la ligne `syscw:` de `/proc/self/io` (1024 `mlx_pixel_put` : 1024 écritures ; 1024 pixels dans l'image : 0 ; 1 `mlx_put_image_to_window` : 1). Ce qui se passe à l'intérieur de `mlx_loop` (requêtes groupées) et la requête de plus sans mémoire partagée sont lus dans la source, pas mesurés.
4. **5.A.9 dépassé** : `mlx_string_put` a été mesuré au banc par `bonus-ennemis-animation` (pixels allumés par colonnes, `y` = ligne de base, appel à `XDrawString` lu dans la source). La police par défaut de Xvfb reste une propriété du banc.
5. **`chemin-valide`** : « partagée par les testers et par la plupart des correcteurs » était faux pour augustobecker, qui ne teste pas le chemin (2.2) : corrigé.
6. **Banc** : `scripts/verifier-docs.ts` lance les conteneurs avec `docker run --init`. Sans lui, le `bash` en PID 1 ignorait le SIGTERM du délai de 20 s et le conteneur continuait de tourner, en chargeant les `verif` suivantes. Le filet `timeout` du cas `detruit` d'`evenements-et-boucle` est passé de 30 à 10 s, sous ce délai ; ceux de `bonus-ennemis-animation` étaient déjà passés de 20 à 10 s. Les `timeout 20 ./touches` des autres cas d'`evenements-et-boucle` sont passés à 10 s eux aussi (66/66 deux fois au banc).
7. **Relecture finale : `fermer-proprement`.** Retirés : les questions de l'encadré sur la fonction unique, sa façon de savoir ce qui existe, `param` et la valeur rendue (I1) ; la parenthèse « un pointeur resté à `NULL`, un compteur, l'endroit où l'erreur arrive » (I1) ; la liste des phases « avant `mlx_init` (le fichier, la carte, un `malloc`), `mlx_init` lui-même, la fenêtre, chaque texture » et « la grille existe avant la connexion » (M1). Hors rapport : « s'il y a trois ménages écrits à trois endroits, l'un des trois finira par oublier une ligne » (recommandation de la fonction unique, devenue une question) ; les deux variantes de sortie redites en tête de la section `exit` ; « avec la structure de `param` dans la pile de `main` » ; dans l'étape « Démontage sur papier », la liste ordonnée des ressources et la méthode « barre les lignes du bas une à une » (le démontage en cascade).
8. **Relecture finale : `evenements-et-boucle`.** Retirés : « Deux sorties propres se défendent : `mlx_loop_end`, puis le ménage après `mlx_loop` ; ou le ménage dans le hook, puis `exit` » (I1) ; la promesse « la page Fermer proprement les compare avec valgrind », devenue un renvoi à ce que valgrind voit d'un `exit` (M5). Hors rapport : « (la connexion, la fenêtre, et tout ce que ton programme garde) … une structure, et son adresse en `param` » et « comme `touches.c` le fait ». `touches.c` ne change pas.
9. **Relecture finale : `grille-en-memoire`.** Retirée : « Une `struct` qui regroupe la grille et ces valeurs se passe en un seul pointeur … un `void *param` » (I1).
10. **Relecture finale : `bonus-ennemis-animation`.** Retirés (I2) : le mode `couleurs` et sa prédiction (bascule d'image au seuil, remise à zéro de la référence de temps) ; la règle « il ne repose pas l'image à chaque tour » ; les trois premiers essais de `texte.c` (superposition, effacement par une image noire) ; « pour effacer, on pose d'abord une image par-dessus » ; « ton `ft_itoa`, et la chaîne à libérer » ; la question de Vérifie sur la superposition, remplacée par la ligne de base. Hors rapport : « La texture, ce sont dix images de chiffres posées côte à côte » (recette du compteur en textures) ; « chacune se charge une fois, au début » dans la section sur l'animation ; l'étape « Quelle taille doit faire l'image posée dessous » (recette de l'effacement). En-tête : §5.A.9 remplacé par §5.D.4 (M9).
11. **Relecture finale : `chemin-valide`.** Retirée : « si tu traites la sortie comme un mur, il faut tout de même pouvoir l'atteindre … » (M2 ; 5.C.2 reste non tranché). « une allocation de plus » devient « de la mémoire que tu alloues, qui peut manquer » (M3). `compte.c` reçoit la profondeur en argument (`compte(n, d)`, cadre toujours de 32 octets à -O0) : plus de forme `1 + compte(n - 1)` (M4).
12. **Relecture finale : `vue-ensemble`.** augustobecker « fournit cinq cartes valides, mais aucun de ses scripts ne vérifie qu'une carte valide est acceptée » (M6, et §2.2). « Sur un Mac à puce Apple » devient « Sur macOS », pour le préfixe `_` de Mach-O (M7).
13. **Relecture finale : banc.** Les attentes de Xvfb d'`images-et-tuiles` (deux) et de `bonus-ennemis-animation` passent de 30 à 10 itérations de 0,5 s, comme les autres pages ; l'attente de la ligne « dessine » de `texte` passe de 40 à 20 fois 0,25 s (M8). `pret` (60 × 0,25 s) et le `sleep 3` de `DETRUIT` restent.

---

## Annexe A : programmes du banc

Ils **appellent** la MiniLibX, `getline`, `strdup`, `make`, ou envoient un message X (outil `croix.c`). Aucun ne lit, ne vérifie ni ne dessine une carte so_long ; `lignes.c` ne fait qu'afficher la longueur des lignes d'un fichier.

Lancement : un script par groupe, dans l'image `horizon-docs-verif-so_long:22.04-amd64`, dossier du banc monté en `/w` :

```sh
#!/bin/bash
# run.sh : usage ./run.sh tN.sh
d=$(cd "$(dirname "$0")" && pwd)
docker run --rm --platform linux/amd64 -v "$d":/w -w /w horizon-docs-verif-so_long:22.04-amd64 timeout 300 bash --posix "$1"
```

- `t1.sh` : touches et croix (`touches.c`, `croix.c`, `xdotool`) ;
- `t2.sh` : prototype de `mlx_key_hook`, `boucle.c` ;
- `t3.sh` : écran 8 bits, tailles, valgrind, `image.c`, ordre d'édition de liens ;
- `t4.sh` : tailles avec code de sortie, `xwininfo`, MiniLibX `b8de9b4` et xpm cassé ;
- `t5.sh` : `lignes.c`, `grille.c`, Makefiles.

Mesure de durée d'une page (deux fois : 1,55 s et 1,34 s) :

```sh
docker run --rm --platform linux/amd64 horizon-docs-verif-so_long:22.04-amd64 bash --posix -c "cd /tmp && cat > fenetre.c <<'EOF'
<contenu de fenetre.c>
EOF
Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & export DISPLAY=:9; cc -Wall -Wextra -Werror fenetre.c -I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11 -o f && { for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.2; done; ./f 320 200 tout; }"
```

`touches_typed.c` est `touches.c` dont la fonction `relache` prend `t_app *param` au lieu de `void *param` (une ligne changée) : il sert seulement à montrer l'erreur de compilation.

Fichiers `.ber` de `m/`, créés avec `printf` :

```sh
printf '1111111111111\n10010000000C1\n1000011111001\n1P0011E000001\n1111111111111\n' > m/sujet.ber
printf '1111111111111\n10010000000C1\n1000011111001\n1P0011E000001\n1111111111111' > m/sans_nl_final.ber
printf '1111111111111\n10010000000C1\n1000011111001\n1P0011E000001\n1111111111111\n\n' > m/ligne_vide_fin.ber
printf '1111111111111\r\n10010000000C1\r\n1000011111001\r\n1P0011E000001\r\n1111111111111\r\n' > m/crlf.ber
printf '' > m/vide.ber
printf '\n' > m/nl.ber
```

Comptage des `\r` dans les testers (dépôts clonés le 2026-11-07, hors du dossier du banc) :

```sh
for d in ab/maps/valid ab/maps/invalid gm/maps_valid gm/maps_err; do echo "$d : $(ls $d | wc -l) fichiers, $(grep -l $'\r' $d/* | wc -l) avec \\r"; done
# ab/maps/valid : 5 fichiers, 0 ; ab/maps/invalid : 37, 37 ; gm/maps_valid : 16, 0 ; gm/maps_err : 51, 0
```

Note : la ligne « taille reelle de la fenetre 5000x4000 (xwininfo) » de `t3.sh` a échoué (`/tmp/k` absent) ; la mesure a été refaite dans `t4.sh`.

### `t1.sh`

```sh
set -u
M="-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11"
CC="cc -Wall -Wextra -Werror"
Xvfb :99 -screen 0 1920x1080x24 >/dev/null 2>&1 & export DISPLAY=:99
xdpyinfo >/dev/null 2>&1 || sleep 1; xdpyinfo | grep -E 'dimensions|depths' 
$CC touches.c -o /tmp/k $M && cc croix.c -o /tmp/croix -lX11 || exit 1
essai() { # $1 masque, $2 option, $3 touches, $4 croix oui/non
  /tmp/k $1 $2 > /tmp/out 2>&1 & P=$!
  id=$(xdotool search --sync --name '^touches$' | head -1)
  xdotool windowfocus --sync $id 2>/dev/null
  for t in $3; do xdotool key --delay 50 $t; done
  [ "$4" = oui ] && /tmp/croix $id
  sleep 1; if kill -0 $P 2>/dev/null; then echo "(toujours en vie apres 1 s, on le tue)"; kill $P; fi; wait $P; echo "exit $?"; cat /tmp/out
}
echo "### masque 0, touches w a s d Left Up Escape"; essai 0 x "w a s d Left Up Right Down Escape" non
echo "### masque 1 (KeyPressMask), w W(shift) z Escape"; essai 1 x "w shift+w z q Escape" non
echo "### croix, evenement 17 enregistre"; essai 1 x "" oui
echo "### croix, evenement 17 non enregistre"; essai 1 sans17 "" oui
```

### `t2.sh`

```sh
set -u
M="-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11"
CC="cc -Wall -Wextra -Werror"
Xvfb :99 -screen 0 1920x1080x24 >/dev/null 2>&1 & export DISPLAY=:99
sleep 1
echo "### key_hook avec un parametre t_app *"; $CC touches_typed.c -o /tmp/kt $M 2>&1 | grep -E 'error' | head -2
$CC boucle.c -o /tmp/b $M || exit 1
for o in sans avec_loop_hook; do echo "### boucle $o"; /tmp/b $o > /tmp/out 2>&1 & P=$!; id=$(xdotool search --sync --name '^boucle$' | head -1); xdotool windowfocus --sync $id; xdotool key Escape; sleep 1; if kill -0 $P 2>/dev/null; then echo "(toujours en vie apres 1 s, on le tue)"; kill $P; fi; wait $P; echo "exit $?"; cat /tmp/out; done
```

### `t3.sh`

```sh
set -u
M="-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11"
CC="cc -Wall -Wextra -Werror"
Xvfb :99 -screen 0 1920x1080x24 >/dev/null 2>&1 & export DISPLAY=:99
Xvfb :98 -screen 0 640x480x8 >/dev/null 2>&1 &
sleep 1
$CC -g fenetre.c -o /tmp/f $M || exit 1
echo "### ecran 8 bits"; DISPLAY=:98 /tmp/f 100 100 tout; echo "exit $?"
echo "### tailles"; for s in "5000 4000" "0 0" "-5 10"; do /tmp/f $s tout 2>&1 | grep -vE 'mlx_init|ecran'; echo "exit $?"; done
echo "### taille reelle de la fenetre 5000x4000 (xwininfo)"; ( /tmp/k 1 >/dev/null & ) ; true
echo "### valgrind"; for m in tout fenetre rien; do echo "-- $m"; valgrind --leak-check=full --show-leak-kinds=all /tmp/f 320 200 $m 2>&1 | grep -E 'in use at exit|definitely lost:|indirectly lost:|possibly lost:|still reachable:|ERROR SUMMARY'; done
echo "-- tout, valgrind -q --leak-check=full"; valgrind -q --leak-check=full /tmp/f 320 200 tout 2>&1 | grep -vE 'mlx_|ecran'
echo "### image"; $CC -g image.c -o /tmp/i $M && /tmp/i; echo "exit $?"
echo "-- valgrind, images gardees"; valgrind --leak-check=full /tmp/i garde 2>&1 | grep -E 'definitely lost:|indirectly lost:|still reachable:|in use at exit'
echo "-- valgrind, images detruites"; valgrind --leak-check=full /tmp/i 2>&1 | grep -E 'definitely lost:|indirectly lost:|still reachable:|in use at exit|All heap'
echo "### ordre d'edition de liens"; cc -c fenetre.c -I/opt/minilibx-linux -o /tmp/f.o
echo "-- -lXext oublie"; cc /tmp/f.o -L/opt/minilibx-linux -lmlx -lX11 -o /tmp/x 2>&1 | grep -oE "undefined reference to \`[A-Za-z_]+'" | sort -u | head -4
echo "-- bibliotheques avant le .o"; cc -L/opt/minilibx-linux -lmlx -lXext -lX11 /tmp/f.o -o /tmp/x 2>&1 | grep -oE "undefined reference to \`[A-Za-z_]+'" | sort -u | head -4
echo "-- ordre correct"; cc /tmp/f.o -L/opt/minilibx-linux -lmlx -lXext -lX11 -o /tmp/x && echo OK
echo "-- sans -I"; cc -c fenetre.c -o /tmp/y.o 2>&1 | grep -m1 error
```

### `t4.sh`

```sh
set -u
M="-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11"
CC="cc -Wall -Wextra -Werror"
Xvfb :99 -screen 0 1920x1080x24 >/dev/null 2>&1 & export DISPLAY=:99
sleep 1
$CC fenetre.c -o /tmp/f $M || exit 1
for s in "5000 4000" "0 0" "-5 10" "40000 10"; do echo "### $s"; /tmp/f $s tout > /tmp/o 2>&1; e=$?; grep -vE 'mlx_init|ecran|Major|serial|Serial' /tmp/o; echo "exit $e"; done
for s in "5000 4000" "-5 10"; do echo "### xwininfo $s"; /tmp/f $s tout attendre >/dev/null 2>&1 & P=$!; id=$(xdotool search --sync --name '^fenetre$' | head -1); xwininfo -id $id | grep -E 'Width|Height|Map State'; kill $P; wait $P 2>/dev/null; done
echo "### MiniLibX plus ancienne (b8de9b4) et xpm casse"; git clone -q https://github.com/42Paris/minilibx-linux.git /tmp/old && cd /tmp/old && git checkout -q b8de9b411818f2e56dd2f4f23c5aa9bffc18a612 && make >/dev/null 2>&1; cd /w; ls /tmp/old/libmlx.a && $CC image.c -o /tmp/io -I/tmp/old -L/tmp/old -lmlx -lXext -lX11 && /tmp/io; echo "exit $?"
```

### `t5.sh`

```sh
set -u
CC="cc -Wall -Wextra -Werror"
$CC lignes.c -o /tmp/l || exit 1
for f in sujet sans_nl_final ligne_vide_fin crlf vide nl; do echo "### m/$f.ber ($(wc -c < m/$f.ber) octets, wc -l = $(wc -l < m/$f.ber))"; /tmp/l m/$f.ber; done
echo "### od -c crlf (debut)"; od -c m/crlf.ber | head -2
echo "### grille"; $CC -g grille.c -o /tmp/g && /tmp/g && valgrind -q --leak-check=full /tmp/g && echo "valgrind : rien a signaler"; /tmp/g litteral; echo "exit $?"
echo "### make : bon Makefile"; cd mk; rm -f hello hello.o; make -f Makefile.bon; echo "-- second make"; make -f Makefile.bon; echo "-- apres touch hello.c"; touch hello.c; make -f Makefile.bon
echo "### make : dependance vers une regle .PHONY"; make -f Makefile.relink fclean >/dev/null; make -f Makefile.relink; echo "-- second make"; make -f Makefile.relink; cd ..
```

### `fenetre.c`

```c
/* Ouvre une fenêtre, laisse la boucle tourner 3 tours, puis ferme.
   argv : largeur hauteur et ce qu'on libère (tout | fenetre | rien) ;
   un 4e argument (attendre) laisse la fenêtre ouverte jusqu'à ce qu'on tue le programme.
   Rien à voir avec so_long : pas de carte, pas de jeu. */
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct s_app
{
	void	*mlx;
	void	*win;
	int		tours;
	int		attendre;
}	t_app;

static int	tour(t_app *a)
{
	a->tours++;
	if (a->tours == 3 && !a->attendre)
		mlx_loop_end(a->mlx);
	return (0);
}

int	main(int ac, char **av)
{
	t_app	a;
	int		w;
	int		h;

	if (ac < 4)
		return (printf("usage : ./fenetre largeur hauteur tout|fenetre|rien [attendre]\n"), 2);
	a.tours = 0;
	a.attendre = (ac > 4);
	a.mlx = mlx_init();
	printf("mlx_init -> %s\n", a.mlx ? "ok" : "NULL");
	if (!a.mlx)
		return (1);
	mlx_get_screen_size(a.mlx, &w, &h);
	printf("ecran : %d x %d\n", w, h);
	a.win = mlx_new_window(a.mlx, atoi(av[1]), atoi(av[2]), "fenetre");
	printf("mlx_new_window(%s, %s) -> %s\n", av[1], av[2], a.win ? "ok" : "NULL");
	mlx_loop_hook(a.mlx, tour, &a);
	mlx_loop(a.mlx);
	printf("mlx_loop rendu apres %d tours\n", a.tours);
	if (strcmp(av[3], "rien") != 0)
		mlx_destroy_window(a.mlx, a.win);
	if (strcmp(av[3], "tout") == 0)
	{
		mlx_destroy_display(a.mlx);
		free(a.mlx);
	}
	return (0);
}
```

### `touches.c`

```c
/* Affiche ce que la MiniLibX transmet pour chaque touche et pour la croix.
   argv[1] : masque passé à mlx_hook pour KeyPress (0 ou 1, soit 1L<<0).
   argv[2] (facultatif) : "sans17" n'enregistre pas l'événement 17.
   ESC et la croix terminent la boucle avec mlx_loop_end. Rien à voir avec so_long. */
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

typedef struct s_app
{
	void	*mlx;
	void	*win;
}	t_app;

static int	appui(int keysym, t_app *a)
{
	(void)a;
	printf("KeyPress   (mlx_hook 2)    : %d\n", keysym);
	return (0);
}

static int	relache(int keysym, void *param)
{
	t_app	*a;

	a = param;
	printf("KeyRelease (mlx_key_hook)  : %d\n", keysym);
	if (keysym == 65307)
	{
		printf("ESC : mlx_loop_end\n");
		mlx_loop_end(a->mlx);
	}
	return (0);
}

static int	croix(t_app *a)
{
	printf("evenement 17 : mlx_loop_end\n");
	mlx_loop_end(a->mlx);
	return (0);
}

int	main(int ac, char **av)
{
	t_app	a;

	setbuf(stdout, NULL);
	if (ac < 2)
		return (2);
	a.mlx = mlx_init();
	if (!a.mlx)
		return (printf("mlx_init -> NULL\n"), 1);
	a.win = mlx_new_window(a.mlx, 200, 100, "touches");
	mlx_key_hook(a.win, relache, &a);
	mlx_hook(a.win, 2, atoi(av[1]), appui, &a);
	if (ac < 3 || strcmp(av[2], "sans17") != 0)
		mlx_hook(a.win, 17, 0, croix, &a);
	printf("pret\n");
	mlx_loop(a.mlx);
	mlx_destroy_window(a.mlx, a.win);
	mlx_destroy_display(a.mlx);
	free(a.mlx);
	printf("sortie propre\n");
	return (0);
}
```

### `croix.c`

```c
/* Outil de banc : fait ce que fait un gestionnaire de fenêtres quand on clique
   sur la croix : il envoie à la fenêtre un ClientMessage WM_PROTOCOLS /
   WM_DELETE_WINDOW. argv[1] : identifiant de la fenêtre (xdotool search). */
#include <X11/Xlib.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int	main(int ac, char **av)
{
	Display	*d;
	XEvent	ev;

	if (ac != 2 || !(d = XOpenDisplay(NULL)))
		return (1);
	memset(&ev, 0, sizeof(ev));
	ev.xclient.type = ClientMessage;
	ev.xclient.window = strtoul(av[1], NULL, 0);
	ev.xclient.message_type = XInternAtom(d, "WM_PROTOCOLS", False);
	ev.xclient.format = 32;
	ev.xclient.data.l[0] = XInternAtom(d, "WM_DELETE_WINDOW", False);
	ev.xclient.data.l[1] = CurrentTime;
	XSendEvent(d, ev.xclient.window, False, NoEventMask, &ev);
	XCloseDisplay(d);
	printf("croix envoyee a %s\n", av[1]);
	return (0);
}
```

### `boucle.c`

```c
/* ESC détruit la fenêtre SANS appeler mlx_loop_end. mlx_loop rend-il la main ?
   argv[1] = "avec_loop_hook" enregistre aussi un loop_hook (vide).
   Rien à voir avec so_long. */
#include <mlx.h>
#include <stdio.h>
#include <string.h>

typedef struct s_app
{
	void	*mlx;
	void	*win;
}	t_app;

static int	rien(void *param)
{
	(void)param;
	return (0);
}

static int	touche(int keysym, void *param)
{
	t_app	*a;

	a = param;
	if (keysym == 65307 && a->win)
	{
		mlx_destroy_window(a->mlx, a->win);
		a->win = NULL;
		printf("ESC : fenetre detruite, pas de mlx_loop_end\n");
	}
	return (0);
}

int	main(int ac, char **av)
{
	t_app	a;

	setbuf(stdout, NULL);
	a.mlx = mlx_init();
	if (!a.mlx)
		return (1);
	a.win = mlx_new_window(a.mlx, 200, 100, "boucle");
	mlx_key_hook(a.win, touche, &a);
	if (ac > 1 && strcmp(av[1], "avec_loop_hook") == 0)
		mlx_loop_hook(a.mlx, rien, &a);
	mlx_loop(a.mlx);
	printf("mlx_loop a rendu la main\n");
	return (0);
}
```

### `image.c`

```c
/* Crée des images, charge des xpm, puis détruit tout (sauf si argv[1] = "garde").
   Rien à voir avec so_long : pas de carte, pas de tuile de jeu. */
#include <mlx.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static void	*charger(void *mlx, char *fichier)
{
	void	*img;
	int		w;
	int		h;

	w = -1;
	h = -1;
	img = mlx_xpm_file_to_image(mlx, fichier, &w, &h);
	printf("mlx_xpm_file_to_image(%s) -> %s, %d x %d\n", fichier,
		img ? "ok" : "NULL", w, h);
	return (img);
}

static void	*nouvelle(void *mlx, int w, int h)
{
	void	*img;
	int		bpp;
	int		ligne;
	int		endian;

	img = mlx_new_image(mlx, w, h);
	mlx_get_data_addr(img, &bpp, &ligne, &endian);
	printf("mlx_new_image(%d, %d) : bits_per_pixel %d, size_line %d, endian %d\n",
		w, h, bpp, ligne, endian);
	return (img);
}

int	main(int ac, char **av)
{
	void	*mlx;
	void	*win;
	void	*img[5];
	int		i;

	mlx = mlx_init();
	if (!mlx)
		return (1);
	win = mlx_new_window(mlx, 64, 64, "image");
	img[0] = nouvelle(mlx, 10, 10);
	img[1] = nouvelle(mlx, 13, 7);
	img[2] = charger(mlx, "x/carre.xpm");
	img[3] = charger(mlx, "x/absent.xpm");
	img[4] = charger(mlx, "x/casse.xpm");
	if (img[2])
		mlx_put_image_to_window(mlx, win, img[2], 0, 0);
	i = 0;
	while (ac < 2 && i < 5)
	{
		if (img[i])
			mlx_destroy_image(mlx, img[i]);
		i++;
	}
	mlx_destroy_window(mlx, win);
	mlx_destroy_display(mlx);
	free(mlx);
	printf("fin\n");
	(void)av;
	return (0);
}
```

### `x/carre.xpm`

```text
/* XPM */
static char *carre[] = {
"4 4 2 1",
". c #000000",
"# c #FF0000",
"####",
"#..#",
"#..#",
"####"
};
```

### `x/casse.xpm`

```text
/* XPM */
static char *casse[] = {
"4 4",
"####"
};
```

### `lignes.c`

```c
/* Lit un fichier ligne par ligne avec getline (libc) et montre, pour chaque
   ligne, sa longueur, si elle finit par \n et si elle contient un \r.
   Observation seulement : aucun contrôle de carte. */
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int	main(int ac, char **av)
{
	FILE	*f;
	char	*l;
	size_t	cap;
	ssize_t	n;
	int		i;

	if (ac != 2 || !(f = fopen(av[1], "r")))
		return (perror("fopen"), 1);
	l = NULL;
	cap = 0;
	i = 0;
	while ((n = getline(&l, &cap, f)) != -1)
		printf("ligne %d : %2zd octets, \\n final : %-3s, \\r : %s\n", ++i, n,
			(n > 0 && l[n - 1] == '\n') ? "oui" : "non",
			strchr(l, '\r') ? "oui" : "non");
	printf("%d lignes lues\n", i);
	free(l);
	fclose(f);
	return (0);
}
```

### `grille.c`

```c
/* Une grille jouet écrite en dur : où est la case (x, y) ? Peut-on la modifier ?
   argv[1] = "litteral" tente d'écrire dans un littéral de chaîne.
   Rien à voir avec so_long : pas de lecture de fichier, pas de contrôle. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int	main(int ac, char **av)
{
	char	*jouet[] = {"#####", "#a..#", "#..b#", "#####", NULL};
	char	*copie[5];
	int		y;

	printf("jouet[1][3] = '%c' (ligne y = 1, colonne x = 3)\n", jouet[1][3]);
	printf("jouet[3][1] = '%c'\n", jouet[3][1]);
	y = 0;
	while (jouet[y])
		y++;
	printf("hauteur = %d lignes, largeur = %zu colonnes\n", y, strlen(jouet[0]));
	y = -1;
	while (jouet[++y])
		copie[y] = strdup(jouet[y]);
	copie[y] = NULL;
	copie[1][1] = '*';
	printf("copie[1] apres ecriture : %s ; jouet[1] : %s\n", copie[1], jouet[1]);
	y = -1;
	while (copie[++y])
		free(copie[y]);
	if (ac > 1 && strcmp(av[1], "litteral") == 0)
	{
		printf("ecriture dans le litteral...\n");
		fflush(stdout);
		jouet[1][1] = '*';
		printf("pas de plantage\n");
	}
	return (0);
}
```

### `mk/hello.c`

```c
#include <unistd.h>

int	main(void)
{
	write(1, "hello\n", 6);
	return (0);
}
```

### `mk/Makefile.bon`

```make
NAME = hello

all: $(NAME)

$(NAME): hello.o
	cc -Wall -Wextra -Werror hello.o -o $(NAME)

hello.o: hello.c
	cc -Wall -Wextra -Werror -c hello.c -o hello.o

clean:
	rm -f hello.o

fclean: clean
	rm -f $(NAME)

re: fclean all

.PHONY: all clean fclean re
```

### `mk/Makefile.relink`

```make
NAME = hello

all: $(NAME)

$(NAME): lib hello.o
	cc -Wall -Wextra -Werror hello.o -o $(NAME)

lib:
	@echo "(la bibliotheque est deja a jour)"

hello.o: hello.c
	cc -Wall -Wextra -Werror -c hello.c -o hello.o

clean:
	rm -f hello.o

fclean: clean
	rm -f $(NAME)

re: fclean all

.PHONY: all clean fclean re lib
```
