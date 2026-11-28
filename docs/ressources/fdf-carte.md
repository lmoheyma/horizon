# FdF : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les mathématiques et les mécanismes, on fait expérimenter la MiniLibX sur des programmes **jouets** qui ne sont pas FdF, et on montre les calculs (projection, segment, couleur, rotation) par des **traces faites à la main sur 2 ou 3 points**, présentées en tableaux. On ne donne **jamais** la solution ni du code C qui résout une partie du sujet : pas de lecture ni de découpage d'une carte `.fdf`, pas de fonction qui range une grille, pas de fonction de projection d'une grille entière, pas de fonction de tracé de segment (ni Bresenham ni DDA écrits en code), pas de boucle qui dessine le fil de fer, pas de gestion du zoom ou de la rotation. Les programmes du banc **appellent** des originaux (`atoi`, `strtol`, `strtok`, `round`, `cos`, la MiniLibX) sur **une** valeur, **un** mot ou **un** point, pour observer leur comportement. Les cartes `.fdf` du banc ne sont lues que par `wc`, `awk '{print NF}'`, `grep` et `od`.
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet **v5.0** fourni par l'auteur (version de l'intra, PDF créé le 2026-01-07).
> - **[fiche]** : lu dans la **capture** publique de la feuille de correction (2023-01-20, voir 2.1).
> - **[man]** : lu dans une man page de la MiniLibX (dossier `man/man3` du dépôt 42Paris/minilibx-linux), dans `mlx.h`, ou dans une man page Linux.
> - **[source]** : lu dans le code source de la MiniLibX Linux (commit `f07d00f`, celui du banc).
> - **[lu]** : lu dans une ressource publique citée en §3 (Wikipedia, cartes publiques, cartes Horizon).
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous.
> - **[déduit]** : mon raisonnement ou un calcul fait à la main, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-11-07.
>
> **Banc de test** : le banc de so_long, **partagé**, sans changement.
> - **amd64 + X11** : image `horizon-docs-verif-so_long:22.04-amd64` (Dockerfile `scripts/verifier-docs-so_long.Dockerfile` de la branche `concepts-so_long`, non recopié ici : aucun paquet à ajouter). Ubuntu 22.04, `cc` = gcc **11.4.0**, glibc **2.35**, valgrind **3.18.1**, bash **5.1.16**, Xvfb, `xdotool`, `x11-utils`, et la **MiniLibX Linux** de 42Paris au commit **`f07d00f`** compilée dans `/opt/minilibx-linux`. Lancée avec `--platform linux/amd64` sur un Mac à puce Apple, donc **émulée par Rosetta**. Écran Xvfb 1280×1024 en 24 bits.
> - Pas d'arm64 ni de macOS : rien de ce qui est mesuré ici ne dépend des numéros de fd, et la MiniLibX macOS n'a pas été compilée (même réserve que la carte so_long §5.A.6).
> - Forme de lancement des pages : `docker run --rm --init --platform linux/amd64 IMAGE bash --posix -c '<commande>'`. Une commande graphique lance `Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9`, attend `xdpyinfo` (10 essais de 0,5 s), lance le programme, puis `kill $x`. Jamais `xvfb-run` en fin de commande (piège de banc, carte so_long en-tête).
> - **Durées mesurées** : une commande shell seule (couleur en arithmétique) **0,3 s** ; compiler et lancer un programme MiniLibX (`bornes.c`) **1,0 s**, loin des 20 s du vérificateur [testé].
>
> **Ce que le banc ne sait pas faire** : voir l'image (pas d'écran), minimiser ou recouvrir une fenêtre (pas de gestionnaire de fenêtres), juger si un rendu est « fluide ». Les essais à la souris passent par `xdotool` : preuve de banc, pas `verif` de page.
>
> Lancement type : `./run.sh tN.sh` (Annexe A), un script par groupe d'essais.

---

## 1. Sujet

### 1.0 Version de l'intra : 5.0 (PDF fourni par l'auteur) [sujet]

Le PDF fait 19 pages. Titre « FDF », sous-titre « Wireframe model », « Version: 5.0 ». Résumé : « This project involves representing a wireframe landscape in 3D. » Encadré du chapitre II : « FDF is short for 'fil de fer' in French which means 'wireframe model'. »

| Chapitre | Titre | Page |
|---|---|---|
| I | Foreword (Ghosts'n Goblins, sans rapport technique) | 2 |
| II | Introduction | 5 |
| III | Objectives | 6 |
| IV | Common Instructions | 7 |
| V | AI Instructions | 9 |
| VI | Mandatory part (VI.1 Rendering, VI.2 Graphic management) | 11 |
| VII | Readme Requirements | 16 |
| VIII | Bonus part | 17 |
| IX | Submission and peer-evaluation | 18 |

Chapitre III (le but pédagogique, mot pour mot) : « This will be an opportunity for you to become familiar with the MiniLibX library, discover the basics of graphics programming, particularly how to place points in space, connect them, and most importantly, how to view the scene from a specific viewpoint. »

**Ce qui distingue FdF de so_long v5.0 (à dire en tête de la Vue d'ensemble)** :
- **On calcule où va chaque point** : so_long pose des tuiles sur une grille droite ; FdF projette une grille 3D sur l'écran, puis relie les points par des segments qu'il faut **tracer soi-même**, pixel par pixel, dans une image [sujet ; déduit].
- **La bibliothèque mathématique est autorisée** (`-lm`), et `gettimeofday()` [sujet].
- **Le parsing n'est pas le but** : « Keep in mind that the goal of this project is not to parse maps! […] we assume the map contained in the file is properly formatted. » [sujet] ; so_long, lui, demande de refuser chaque carte invalide.
- **Des cartes de démonstration sont à rendre** : « Files to Submit : Makefile, *.h, *.c, demo .fdf files » [sujet].

### 1.1 Versions publiques et écarts

- **Copie publique v2** : `en.subject.pdf` du dépôt 20AAP02/42_Fdf (PDF créé le **2022-02-01**, « Version: 2 ») [lu]. Je n'ai pas trouvé de v3 ni de v4 publiques.
- **Ce que la v5.0 ajoute à la v2** [sujet ; lu] :
  - chapitre V « AI Instructions » (même texte que les autres sujets v2025-2026) ;
  - chapitre VII « Readme Requirements » ;
  - au chapitre IX, le paragraphe sur la **modification en soutenance** (« a minor behavior change, a few lines of code to write or rewrite, or an easy-to-add feature », « feasible within a few minutes ») ;
  - « **demo .fdf files** » dans les fichiers à rendre ;
  - « **gettimeofday()** » dans les fonctions autorisées ;
  - « The horizontal position corresponds to its **abscissa** » (la v2 disait « to its axis ») ;
  - `ft_printf or any equivalent YOU coded` (la v2 : « and any equivalent »).
- **Rien d'autre ne change** : même tableau de fonctions (hors `gettimeofday`), même `42.fdf`, mêmes cinq points de « Graphic management », même liste de bonus [lu, comparaison des deux textes].
- **Écart avec le brief de cette carte** : ni la v5.0 ni la v2 ne parlent de **couleurs**. Pas de format `,0xRRGGBB` dans le sujet, pas de bonus « couleurs » (le cinquième bonus est « Add one more bonus of your choice »). Les couleurs viennent des **cartes de l'intra** (2.3) et de la fiche (« des couleurs en plus par ex », 2.1). Voir §5.B.1.

### 1.2 Partie obligatoire (v5.0) [sujet]

**Tableau de rendu** (mot pour mot) :

| | |
|---|---|
| Program Name | `fdf` |
| Files to Submit | `Makefile, *.h, *.c, demo .fdf files` |
| Makefile | `NAME, all, clean, fclean, re` |
| Arguments | `A file in format *.fdf` |
| External Function | `open, close, read, write, malloc, free, perror, strerror, exit.` ; « All functions of the math library (-lm compiler option, man 3 math on some operating systems). » ; « All functions of the MiniLibX library. » ; `gettimeofday()` ; « ft_printf or any equivalent YOU coded. » |
| Libft authorized | `Yes` |
| Description | « This project involves creating a simple wireframe model of a landscape. » |

Règles (liste exacte) :
- « This project is about creating a simple wireframe model representation of a 3D landscape by linking various points (x, y, z) thanks to line segments (edges). »
- « You must use the MiniLibX library, either the version available on school machines, or by installing it using its sources. »
- « You have to turn in a Makefile which will compile your source files. It must not relink. »
- « Global variables are forbidden. »

**VI.1 Rendering** :
- « Your program has to represent the model in isometric projection. »
- « The coordinates of the landscape are stored in a .fdf file, provided as a command line parameter to your program. » Suit `cat 42.fdf` : 11 lignes de 19 nombres, `0` et `10`.
- « Each number represents a point in space: • The horizontal position corresponds to its abscissa. • The vertical position corresponds to its ordinate. • The value corresponds to its altitude. »
- `./fdf 42.fdf` « Should render a landscape similar to: » et une image (page 14).
- « Remember to use your libft in the best way possible! Using get_next_line(), ft_split() and other functions will allow you to read data from the file in a quick and simple way. »
- « Keep in mind that the goal of this project is not to parse maps! However, this doesn't mean that your program should crash when run. It means that we assume the map contained in the file is properly formatted. »

**L'image de référence** (extraite du PDF, 771 × 625) [sujet ; mesure à l'œil] : fond noir, grille blanche, pentes et sommets colorés (jaune, magenta) alors que le sujet ne parle pas de couleur. Le coin `(0, 0)` est **en haut** ; les 19 colonnes descendent vers la droite, les 11 lignes vers la gauche ; le « 42 » se lit. Les bords de la grille font **environ 40°** avec l'horizontale, pas les 30° d'une isométrique exacte : le sujet dit « similar to », pas « identical » [déduit].

**VI.2 Graphic management** :
- « Your program has to display the image in a window. »
- « Window management must remain smooth (e.g., switching to another window, minimizing, etc.). »
- « Pressing ESC must close the window and quit the program in a clean way. »
- « Clicking on the cross on the window's frame must close the window and quit the program in a clean way. »
- « The use of the images of the MiniLibX library is mandatory. »
- Encadré : « On the intranet project page, a binary file called fdf as well as the example file 42.fdf inside a fdf.zip are available to download. »

**Ce que le sujet ne dit pas** (relu en entier) [sujet ; déduit] :
- Rien sur les **couleurs** (format, valeur par défaut, dégradé).
- Rien sur la **taille de la fenêtre**, l'**échelle**, le **centrage**, ni l'échelle de l'**altitude** (une carte où `z` va de 0 à 252 et une autre de 0 à 10 doivent-elles se ressembler ?).
- Rien sur les **valeurs négatives** (les cartes de l'intra en ont, 2.3).
- Rien sur une **carte irrégulière** (lignes de longueurs différentes) ni sur une carte **vide** : « we assume the map contained in the file is properly formatted », mais « this doesn't mean that your program should crash ».
- Rien sur les **angles** de l'isométrique : c'est à l'étudiant de savoir ce que veut dire « isometric » (concept 5).
- Rien sur le **message d'erreur** (sortie, texte) ; `perror` et `strerror` sont autorisés.

### 1.3 Fonctions externes autorisées [sujet]

`open`, `close`, `read`, `write`, `malloc`, `free`, `perror`, `strerror`, `exit`, toute la bibliothèque mathématique (`-lm`), toute la MiniLibX, `gettimeofday`, `ft_printf` ou équivalent, la libft. **Pas** `strtol`, `atoi`, `strtok`, `printf` de la libc : les programmes du banc qui les appellent sont des **références de comportement**, comme `getline` dans la carte get_next_line [déduit]. Bonus : « You are allowed to use other functions to complete the bonus part, as long as their use is justified during your evaluation. Be smart! »

### 1.4 Bonus (chapitre VIII) [sujet]

« Typically, you would be encouraged to develop your own original additional features; however, more interesting graphic projects await you in the future. Don't spend too much time on this assignment! » Liste exacte :
- « Include one extra projection (such as parallel or conic)! »
- « Zoom in and out. »
- « Translate your model. »
- « Rotate your model. »
- « Add one more bonus of your choice. »

Encadré : « The bonus part will only be assessed if the mandatory part is PERFECT. » Règle commune : bonus dans des fichiers `_bonus.{c/h}` et une règle `bonus` dans le Makefile [sujet, chapitre IV].

### 1.5 Chapitres V, VII, IX [sujet]

- **V « AI Instructions »** : même texte que so_long v5.0 et get_next_line v14.3 (bonnes et mauvaises pratiques, « I can't explain how it handles pipes »). Rien de propre à FdF.
- **VII « Readme Requirements »** : `README.md` à la racine ; première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec l'usage de l'IA). « Any required additions will be explicitly listed below. » : rien n'est listé pour FdF.
- **IX « Submission and peer-evaluation »** : « As these assignments are not verified by a program, feel free to organize your files as you wish » ; paragraphe sur la modification en soutenance (« You can, for example, be asked to make a small update to a function or script, modify a display, or adjust a data structure to store new information »), « if it is mentioned in the evaluation guidelines ».

### 1.6 Règles communes (chapitre IV) qui comptent pour FdF [sujet]

- Norme, bonus compris ; une erreur de norme = 0.
- « Your functions should not quit unexpectedly (segmentation fault, bus error, double free, etc.) except for undefined behavior. » : une division entière par zéro (exit 136) ou une écriture hors de l'image (exit 139) sont des **crashs** (2.3).
- « All heap-allocated memory must be properly freed when necessary. Memory leaks will not be tolerated. »
- Makefile `-Wall -Wextra -Werror`, `cc`, pas de relink, règles `$(NAME) all clean fclean re` ; la libft copiée dans un dossier `libft` et compilée par son Makefile.
- Le relink et la MiniLibX compilée depuis le Makefile : même piège que so_long (`.PHONY`), carte so_long §2.3 et page `minilibx-compiler-et-ouvrir`.

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, dossier `Cursus/FdF` (<https://github.com/wormav/42_eval/tree/main/Cursus/FdF>). Une **capture d'écran** (`img/all.jpg`, 540 × 7829) d'un téléphone Android, datée par ses métadonnées EXIF du **2023-01-20** ; intra **en français** ; dépôt Git sur `vogsphere.42lausanne.ch`. Plus une transcription `index.html`, **en anglais**. Ajoutées au dépôt le 2025-01-30. J'ai relu la capture en entier, par morceaux.

**La transcription n'est pas fidèle à la capture** [lu] :
- elle ajoute à « Graphic management » le test « Clicking on the cross on the window's frame closes the window and exits the program in a clean way (no leaks). », **absent** de la capture (qui ne cite que ESC) ;
- elle ajoute le flag « Can't support / explain code », absent de la capture ;
- elle est en anglais, la capture en français.
La carte cite donc la **capture** (traduite quand la page doit être en français ; texte français d'origine entre guillemets ci-dessous).

Contenu de la capture [fiche] :
- **Introduction et Guidelines** : les règles habituelles ; « Vous devez aussi vérifier l'absence de fuites mémoire. Toute mémoire allouée sur le tas doit être libérée proprement avant la fin de l'exécution du programme. Vous avez le droit d'utiliser tout outil disponible sur la machine tel que leaks, valgrind ou e_fence. »
- **Attachments** : `subject.pdf`, `maps.zip`, `fdf_linux`, `minilibx_mms_20191025_beta.tgz`, `minilibx-linux.tgz`, `minilibx_macos_sierra_20161017.tgz`, `sources.tgz`, `fdf`. L'école fournit un **binaire de référence** (`fdf`, `fdf_linux`) et ses archives de MiniLibX, plus anciennes que le dépôt GitHub [déduit] ; je n'ai pas ces fichiers.
- **Vérifications préliminaires**, « Minimum vital » : dépôt non vide, Norminette, pas de triche, aucune fonction interdite, nom de l'exécutable, compilation avec les options demandées, « aucune erreur non-gérée ou crash inattendu (faute de segmentation, bus error, etc.) », aucune fuite.
- **Partie obligatoire**, blocs Yes/No :
  - « Gestion des erreurs » : « Testez le fdf sans paramètres, avec trop de paramètres, un fichier qui n'existe pas ou sur lequel vous n'avez pas les droits. Si la gestion des erreurs est correcte, alors c'est bon. C'est la seule gestion d'erreur qui est demandée. Pour le reste de l'évaluation, les cartes doivent être formatées correctement à l'intérieur des fichiers passés au programme. »
  - « Gestion Graphique » : avec la carte 42, « Une fenêtre s'ouvre », « Quelque chose est dessiné dans la fenêtre », « On peut voir une projection isométrique de la carte 42 », « Appuyer sur 'ESC' ferme la fenêtre et quitte proprement le programme (pas de fuites de mémoire). »
  - « Tracé » : « Utilisez une carte plate avec que des 0, de taille 4x4. On a une grille fil de fer plate avec une projection qui est utilisée pour donner une idée de 3D. » ; « Même carte mais avec 1 point à une altitude différente. Vérifiez que le rendu correspond et que l'impression de relief est présente. »
  - « Du lourd » : « Vérifiez que le programme gère le rendu de carte plus conséquente et une carte aléatoire de 16x16. »
  - « Du plus lourd » : « Testez avec des cartes plus conséquentes, plus lourdes. Soit parmi celles fournies avec le sujet, soit celles de la personne évaluée, soit les vôtres. Soyez logiques et gardez en tête les demandes du sujet quant à ce que pourrait contenir vos cartes (des couleurs en plus par ex). »
  - « Graphic responsive » : « Si lors du test précédent avec des cartes lourdes le rendu graphique reste fluide et agréable, c'est cool ! »
  - « MiniLibX images » : « Regardez le code. Vérifiez que les images MLX sont bien utilisées pour dessiner l'image et non en mettant les pixels un par un. ;) (pixel put) »
- **Partie bonus** (« A lot of nice extras. ») : « Une projection supplémentaire » (« ex : parallèle ou conique »), « Zoooooooom » (« à l'aide du clavier ou de la souris »), « Translation », « Rotation » (clavier ou souris), « Soyez fou ! » (« Accordez un point s'il y a un bonus supplémentaire que vous considérez comme bon »).
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Invalid compilation, Norme, Cheat, Crash, Concerning situation, Leaks, Forbidden function.

Conséquences [déduit] :
- La gestion d'erreurs exigée tient en **quatre cas** : pas d'argument, trop d'arguments, fichier absent, fichier sans droits. Les erreurs de `open` (`ENOENT`, `EACCES`) et ce que rend `read` sur un répertoire sont dans la carte get_next_line (concept 8) et so_long (« an invalid file path »).
- « Les cartes doivent être formatées correctement » (fiche) et « we assume the map […] is properly formatted » (sujet) s'opposent à « this doesn't mean that your program should crash » (sujet) et au flag Crash. Une carte de l'intra, `pylone.fdf`, est elle-même irrégulière (2.3). Décision ouverte, §5.B.2.
- « Des couleurs en plus » : la fiche suppose que le sujet parle de couleurs ; la v5.0 n'en parle pas (1.1). Un correcteur testera sans doute `elem-col.fdf`, `t1.fdf` ou `julia.fdf`.
- La carte 4 × 4 plate puis « 1 point à une altitude différente » : le test le plus simple de la projection ; une page peut le faire faire sur papier (concept 5).
- La croix : absente de la capture (2023) mais exigée par le sujet v5.0 et la v2. Un correcteur qui lit le sujet la testera.
- La fiche (2023) précède la v5.0 : rien sur le README, l'IA ni la modification en soutenance [à vérifier sur la fiche actuelle].

### 2.2 Testers publics

Je n'ai **pas trouvé** de tester FdF reconnu (recherche GitHub et web du 2026-11-07) : le sujet le dit, « these assignments are not verified by a program ». Ce qui en tient lieu :

| Ressource | URL | Ce qu'elle apporte | Remarques |
|---|---|---|---|
| **Cartes de l'intra** (copies publiques) | p. ex. <https://github.com/luna7111/Topographic-Visualizer-v0/tree/main/maps/intra> (22 fichiers) ; mêmes fichiers dans VBrazhnik/FdF, nmei-42/42-FdF, thebrisly/42_Cursus-Piscine, LeoBelda/fdf | Le jeu d'essai que la fiche appelle « celles fournies avec le sujet » : `42`, `10-2`, `10-70`, `20-60`, `50-4`, `100-6`, `basictest`, `basictest1`, `elem`, `elem2`, `elem-col`, `elem-fract`, `julia`, `mars`, `pentenegpos`, `plat`, `pnp_flat`, `pylone`, `pyra`, `pyramide`, `t1`, `t2` | **Provenance** : mêmes empreintes Git dans au moins cinq dépôts sans lien (`42.fdf` c15deb04, `pylone.fdf` b09ecd04, `t1.fdf` 5b7beda4, `mars.fdf` 25379027, `elem-col.fdf` 52630d06, `plat.fdf` 209dd9a2) : c'est très probablement le `maps.zip` de l'intra [déduit ; à vérifier sur l'archive]. LeoBelda a un `pylone.fdf` de 4 708 octets (un de plus) : quelqu'un l'a corrigé. luna7111 a un `42.fdf` aux espaces différents (même taille). Le banc utilise la version majoritaire. Ce sont des **dépôts d'étudiants** : on ne lie que le dossier de cartes, jamais le code. |
| Binaire de référence `fdf` | intra (fiche, encadré du sujet) | Ce que l'école considère comme correct | Non public ; non lancé [à vérifier : comportement sur une carte irrégulière, couleurs, échelle]. |

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes sur les cartes, `atoi`, `strtol`, `strtok`, la bibliothèque mathématique, l'arithmétique entière, la MiniLibX et valgrind sont **[testé]** (programmes en Annexe A, banc amd64). Les lignes sur FdF décrivent ce que demandent le sujet ou la fiche.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| Plusieurs espaces entre deux nombres | `42.fdf` : `0  0 10 10  0` (nombres alignés en colonnes) ; découpé sur `' '` : `[0] [0] [10] [10]` | Les délimiteurs consécutifs ne doivent pas créer de mot vide. C'est la convention de `ft_split` attendue par les testers de libft (carte libft §2.3) [lu]. |
| Espaces **en début** de ligne | `julia`, `elem-fract`, `t1`, `t2` : chaque ligne commence par une espace ; `pyra` : 2 lignes | Même remarque : une espace en tête ne doit pas créer de premier mot vide. |
| Espace **en fin** de ligne, puis `\n` | `10-2` (10 lignes sur 10), `10-70` (10 sur 10), `20-60` (19 sur 20), `50-4` (50 sur 50), `100-6` (100 sur 100), `mars` (1), `pylone` (1). Découper `"0 1 2 \n"` sur `' '` seul : `[0] [1] [2] [\n]` : **4 morceaux** ; `"0 1 2\n"` : `[0] [1] [2\n]` : 3 | Un découpage sur l'espace seul compte un nombre de plus sur ces lignes. Sur `20-60.fdf`, la ligne 1 donne 20 morceaux et la ligne 2 en donne 21 : une carte régulière **paraît irrégulière** [testé avec `strtok`, comportement de découpage identique sur ce point [déduit]]. Le `\n` reste collé au dernier nombre sinon (`[2\n]`). |
| Carte **irrégulière** dans le jeu de l'intra | `pylone.fdf` : 46 lignes de 48 nombres, la **ligne 20 en a 47** (et finit par une espace) ; découpée sur `' '`, elle donne 48 morceaux, le dernier étant `[\n]` | Le sujet suppose la carte « properly formatted », la fiche aussi ; la carte fournie ne l'est pas. Lire 48 valeurs sur une ligne qui en a 47 = lire hors du tableau [déduit]. Et le découpage naïf la fait paraître régulière par hasard. Décision ouverte, §5.B.2. |
| Pas de `\n` final | `plat.fdf` : `wc -l` dit **13**, il y a **14** lignes de 10 ; `pyramide.fdf` : 33 contre 34 | Comme dans get_next_line (concept 3) et so_long : compter les `\n` donne une ligne de moins. |
| Altitudes négatives | `10-70` : de -67 à 69 ; `20-60` : -59 à 59 ; `pentenegpos` : -10 à 10 ; `pylone` : -7 à 7 ; `pyra` : -13 à 13 | Le sujet n'en parle pas ; un point bas se projette **plus bas** à l'écran (concept 5) ; une carte qui n'a que des 0 et des 10 ne teste rien de ça. |
| Écarts d'altitude | `42.fdf` : 0 à 10 sur 19 × 11 ; `t1.fdf` : 0 à **252** sur 200 × 200 ; `mars.fdf` : 0 à 15 sur 200 × 116 ; `10-70` : 136 d'écart sur 10 × 10 | Une même échelle pour `z` donne une carte écrasée ou une aiguille hors de l'écran. Le sujet ne fixe rien (§5.B.3). |
| Couleur collée au nombre | `elem-col.fdf` : `20,0xFF0000` sur certains points seulement ; `basictest1.fdf` : un seul point, `0,0xFF0000` | `atoi("10,0xFF0000")` → **10** (s'arrête à la virgule) ; `strtol` laisse `,0xFF0000` comme reste. Un point sans couleur n'a rien après le nombre : il faut une couleur par défaut (§5.B.1). |
| Couleurs de 2, 4 ou 6 chiffres, en minuscules | `t1.fdf` : 16 969 couleurs de 2 chiffres (`0xff`), 8 928 de 4 (`0xff00`), 14 103 de 6, toutes en minuscules ; `elem-fract` et `julia` : 6 chiffres, majuscules et minuscules mêlées ; jamais `0X` | `strtol(…, 16)` : `0xff` → 255 = `0x0000FF` (**bleu**, pas rouge) ; `0xff00` → `0x00FF00` (vert) ; `0xFF0000` et `0xff0000` → 16 711 680. `atoi("0xFF0000")` → **0**. Un lecteur qui suppose 6 chiffres, ou des majuscules, se trompe sur `t1.fdf` [testé ; déduit]. |
| `\n` collé à une couleur | `strtol("0xFF0000\n", …, 16)` → 16 711 680, reste `\n` | Un lecteur hexadécimal fait main qui refuse tout caractère inconnu échoue sur le dernier point de chaque ligne si le `\n` n'a pas été retiré [déduit]. |
| Nombre hors des `int` | `atoi("2147483648")` → **-2147483648** | Comportement indéfini selon le standard (carte libft concept 10). Aucune carte de l'intra ne dépasse 252 ; hors sujet (« properly formatted »). |
| Très grandes cartes | `julia.fdf` et `elem-fract.fdf` : 500 × 500 = 250 000 points, 2,8 Mo ; `t1.fdf` : 40 000 points | 2 × 500 × 499 = **499 000 segments** à tracer [déduit, calcul] ; si chaque point garde deux `int` (altitude, couleur), 2 Mo [déduit]. Lire 2,8 Mo avec `get_next_line` à petite `BUFFER_SIZE` : un appel système par octet (carte gnl concept 6). C'est le test « Du plus lourd » et « Graphic responsive ». |
| `mlx_pixel_put` contre une image | 102 400 `mlx_pixel_put` : **137 à 147 ms** (3 mesures) ; les mêmes pixels écrits dans une image puis un `mlx_put_image_to_window` : **moins de 1 ms** (résolution de la mesure : 1 ms) | Ordre de grandeur sous Rosetta et Xvfb, à ne pas citer comme une durée. Le comptage exact des envois au serveur est dans so_long (`images-et-tuiles`, `compte.c` : 1 024 envois contre 1). Images obligatoires [sujet], contrôlées dans le code [fiche]. |
| Pixel juste à droite de l'image | Image 10 × 10 : écrire au pixel `(10, 0)` modifie le pixel **`(0, 1)`** (relu : `00ffffff`) | L'octet `y × size_line + x × 4` ne connaît pas la largeur : un `x` trop grand déborde sur la ligne suivante. À l'écran : un segment qui sort à droite réapparaît à gauche, une ligne plus bas [déduit]. |
| Pixel sous l'image | Image 10 × 10 (400 octets) : pixels `(0, 10)`, `(41, 10)`, `(0, 41)`, `(0, 100)`, `(0, 1000)` (octets 400 à 40 000) : **aucun crash**, exit 0 | La MiniLibX alloue `(largeur + 32) × hauteur × 4` octets [source : `mlx_new_image.c`], puis la mémoire voisine est ce qu'elle est. Écrire hors de l'image peut ne rien montrer… |
| Pixel à gauche ou au-dessus | `(-1, 0)`, `(0, -1)`, `(0, -1000)` : **Segmentation fault**, exit 139 | … ou planter. Une projection donne des `X` **négatifs** (concept 5) : sans décalage ni contrôle, c'est un crash au premier dessin [déduit]. |
| valgrind et une image MiniLibX | Avec la mémoire partagée (MIT-SHM, le cas du banc) : écritures aux octets 400, 1 640, 1 680, 4 000 : **0 erreur** ; octet 40 000 : « Invalid write », SIGSEGV (sous valgrind seulement, la disposition de la mémoire change). Sans MIT-SHM (`Xvfb -extension MIT-SHM`) : octet 400 : 0 erreur ; octet 1 680 : « Invalid write of size 4 », « 0 bytes after a block of size 1,680 alloc'd » ; `(0, -1)` : « Invalid write » | Avec MIT-SHM, l'image est un segment `shmget`/`shmat`, pas un bloc de `malloc` [source] : valgrind ne voit pas un débordement. Sans, il voit seulement ce qui dépasse les 32 pixels de marge. **valgrind propre ne prouve pas qu'on reste dans l'image** [testé ; déduit]. |
| Pente quand `dx` vaut 0 | `3 / 0` en `int` : **Floating point exception**, exit **136** ; en `double` : `inf` ; `-3 / 0` : `-inf` ; `0 / 0` : `nan` | Un segment vertical, ou deux points voisins projetés sur la même colonne, donne `dx = 0` : en entier, c'est un crash (flag Crash) ; en `double`, une valeur qui n'est plus un nombre [testé ; déduit]. |
| Passer de `double` à `int` | `0.5` : `(int)` 0, `round` 1, `rint` 0, `floor(v + 0.5)` 1 ; `2.5` : 2, 3, 2, 3 ; `-0.5` : 0, -1, 0, 0 ; `-1.5` : -1, -2, -2, -1 ; `-0.6` : 0, -1, -1, -1 | `(int)` tronque vers zéro : de part et d'autre de 0, les pixels ne sont pas répartis pareil ; `rint` arrondit au pair (mode par défaut). Quatre choix, quatre dessins légèrement différents [testé]. |
| Oublier `-lm` | `undefined reference to 'floor'`, `'rint'`, `'round'` | Les fonctions mathématiques sont dans `libm` ; le sujet le dit (« -lm compiler option ») [sujet ; testé]. Avec des constantes, gcc peut calculer à la compilation et l'oubli ne se voit pas [déduit]. |
| Degrés ou radians | `cos(30)` = **0,1543**, `cos(30 × M_PI / 180)` = 0,8660 ; `sin(90)` = **0,8940** | `cos` et `sin` prennent des **radians** [man cos(3)]. |
| `M_PI` | Défini avec le `cc` par défaut (gnu17) ; avec `-std=c99` : `'M_PI' undeclared` | `M_PI` n'est pas dans le standard C, c'est une extension POSIX/GNU de `math.h` [déduit ; testé]. Le sujet n'impose pas de `-std`. |
| Moyenne de deux couleurs | Milieu de `0xFF0000` (rouge) et `0x0000FF` (bleu) : en entier `0x7F807F` (gris-vert) ; canal par canal `0x7F007F` (violet). Au quart : `0xBF4040` contre `0xC0003F` | Une couleur est trois nombres rangés dans un `int` ; la moyenne de l'`int` mélange les canaux (la retenue du bleu passe dans le vert) [testé en arithmétique shell ; déduit]. |
| Rotations successives arrondies | `(100, 0)` tourné 360 fois de 1° en réutilisant le résultat : `double` → `(100.000000, -0.000000)` ; `float` → `(100.000496, -0.000027)` ; arrondi à l'`int` à chaque pas → **`(98, 32)`** ; une seule rotation de 360° → `(100, 0)` | Accumuler des rotations sur des coordonnées déjà arrondies déforme le modèle. Garder les données de la carte intactes et recalculer depuis elles évite la dérive [testé ; déduit]. Bonus. |
| Ordre des rotations | `(1, 0, 0)` : 90° autour de `z` puis 90° autour de `x` → `(0, 0, 1)` ; 90° autour de `x` puis autour de `z` → `(0, 1, 0)` | Les rotations ne commutent pas [testé ; lu : Wikipedia « Rotation matrix »]. |
| Molette de la souris | `mlx_mouse_hook` reçoit `bouton 4` et `bouton 5` pour la molette (`xdotool click 4`, `click 5`), 1, 2, 3 pour les boutons, avec `(x, y)` dans la fenêtre | Pour le zoom à la souris (bonus) : sous X11, la molette est un **bouton** [testé, preuve de banc]. Prototype Linux : `int (*)(int button, int x, int y, void *param)` [source : `mlx.h`] ; macOS [à vérifier]. |
| ESC, croix, fermeture, valgrind | voir carte so_long §2.3 (keysym 65307, événement 17, `mlx_loop_end`, `mlx_destroy_display` puis `free(mlx)`) | Renvoyer aux pages so_long `evenements-et-boucle` et `fermer-proprement` plutôt que répéter. |
| Fenêtre et écran | Écran du banc : 1280 × 1024 ; `mlx_new_window` accepte une fenêtre plus grande que l'écran (carte so_long §2.3) | Le sujet ne fixe pas la taille ; à 1 pixel par unité, `julia.fdf` projetée fait déjà `(499 + 499) × cos 30°` ≈ 864 pixels de large [déduit, calcul] : l'échelle et la taille de fenêtre sont des choix (§5.B.3). |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet FdF v5.0 | PDF de l'intra (fourni par l'auteur, non public) ; copie publique v2 : <https://github.com/20AAP02/42_Fdf/blob/main/en.subject.pdf> | Exigences exactes | Source primaire. La v2 est dans un dépôt d'étudiant : ne pas la lier dans les pages (1.1 suffit). |
| R2 | Feuille de correction (capture wormav, 2023-01-20) | <https://github.com/wormav/42_eval/tree/main/Cursus/FdF> (`img/all.jpg`) | Tests de la soutenance : erreurs, carte 4 × 4, cartes lourdes, images, bonus | Seule copie trouvée ; citer la **capture**, pas `index.html` (2.1). |
| R3 | MiniLibX Linux, dépôt 42Paris | <https://github.com/42Paris/minilibx-linux> | `mlx.h`, `mlx_new_image.c` (MIT-SHM, marge de 32 pixels), `mlx_mouse_hook` | Même source que so_long. |
| R4 | Man pages de la MiniLibX | dossier `man/man3` de R3 : `mlx_new_image.3`, `mlx_pixel_put.3`, `mlx_loop.3` | Images, `size_line`, couleur `0x00RRGGBB`, repère (origine en haut à gauche, `y` vers le bas), hooks | Doc « officielle », datée. |
| R5 | 42 Docs, MiniLibX (harm-smits) | <https://harm-smits.github.io/42docs/libs/minilibx> | Images, couleurs, événements | Mêmes réserves que la carte so_long R5. Sa page sur les images contient une fonction d'écriture de pixel (`my_mlx_pixel_put`) : la page « Pixels dans une image » renvoie à so_long, qui l'explique sans la recopier. |
| R6 | Wikipedia, « Isometric projection » | <https://en.wikipedia.org/wiki/Isometric_projection> | « the three coordinate axes appear equally foreshortened and the angle between any two of them is 120 degrees » ; rotation de ±45° autour de la verticale puis d'environ 35,264° (`arcsin(tan 30°)`) ; matrices de rotation ; « Despite the name, isometric computer graphics are not necessarily truly isometric » ; le 2:1 du pixel art est **dimétrique** | Lu le 2026-11-07. La définition et les angles, sans code. |
| R7 | Wikipedia, « Axonometric projection » et « 3D projection » | <https://en.wikipedia.org/wiki/Axonometric_projection>, <https://en.wikipedia.org/wiki/3D_projection> | Familles de projections : orthographique (dont isométrique, dimétrique), oblique, perspective (« conic » du sujet) | Pour le bonus « extra projection » [à relire avant de citer une phrase]. |
| R8 | Wikipedia, « Rotation matrix » | <https://en.wikipedia.org/wiki/Rotation_matrix> | Matrices de rotation autour de `x`, `y`, `z` ; non-commutativité | Bonus. Formules mathématiques, pas de code C. |
| R9 | Wikipedia, « Bresenham's line algorithm » et « Digital differential analyzer (graphics algorithm) » | <https://en.wikipedia.org/wiki/Bresenham%27s_line_algorithm>, <https://en.wikipedia.org/wiki/Digital_differential_analyzer_(graphics_algorithm)> | L'idée : avancer d'un pixel sur l'axe le plus long, décider sur l'autre axe d'après l'écart à la droite idéale | **Contiennent du pseudo-code et du code** de tracé de segment, c'est-à-dire une partie du sujet. Proposition : lectures d'auteur seulement, pas de lien dans les pages (même règle que so_long 5.C.3), §5.B.6. |
| R10 | Red Blob Games, « Line drawing on a grid » | <https://www.redblobgames.com/grids/line-drawing/> | Segment sur une grille par interpolation, animé : on déplace les extrémités et on voit les cases choisies | La meilleure visualisation ; contient aussi du code (JavaScript) d'interpolation : même réserve que R9 [à relire]. |
| R11 | Man pages Linux `math.h` | <https://manpages.ubuntu.com/manpages/jammy/man3/cos.3.html>, `round(3)`, `rint(3)`, `floor(3)` | Radians ; arrondis ; `-lm` | Version jammy = celle du banc. |
| R12 | Cartes de l'intra (copie publique) | voir 2.2 | Jeu d'essai : espaces, couleurs, négatifs, carte irrégulière, très grandes cartes | Lier le **dossier de cartes**, pas le dépôt. |
| R13 | Cartes Horizon get_next_line, libft, so_long | `docs/ressources/get_next_line-carte.md` (lignes, `\n` final, erreurs de `open`/`read`), `docs/ressources/libft-carte.md` (concepts 9 `ft_split`, 10 `atoi`), carte so_long (branche `concepts-so_long`, concepts 6 à 9) | Lire un fichier, découper, convertir, MiniLibX | Les pages renvoient au lieu de répéter. |
| R14 | Manuel Valgrind, Memcheck | <https://valgrind.org/docs/manual/mc-manual.html> | « Invalid write », catégories de fuites | Pour lire ce que valgrind voit (et ne voit pas) d'une image. |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| Transcription `index.html` de la fiche wormav | voir R2 | Non fidèle à la capture (2.1). |
| Tutoriels « fdf step by step » (Medium, gitbook, blogs) | — | Ceux que donnent les recherches écrivent la lecture de carte, la projection de toute la grille et Bresenham pour le projet : des corrigés. Écartés sans être listés un par un. |
| Dépôts GitHub d'étudiants « fdf » | (nombreux) | Corrigés ; seul leur dossier de cartes est cité (R12). |
| MiniLibX macOS | archives de l'intra | Non compilée (comme so_long). |

---

## 4. Concepts

Découpage en **9 pages**. L'ordre suit le travail d'un étudiant : lire la carte, la ranger, comprendre les repères, projeter un point, relier deux points, poser des pixels dans une image, colorer, puis le bonus. Tout ce qui concerne la fenêtre, les touches, la croix et la fermeture **renvoie aux pages so_long** (`minilibx-compiler-et-ouvrir`, `images-et-tuiles`, `evenements-et-boucle`, `fermer-proprement`), citées par leur chemin `/comprendre/so_long/<slug>`. Les pages 4 à 6 se font **sans MiniLibX** : papier, `awk` sur un point, petits programmes C.

Les expériences se font dans le banc ou sur un poste Linux 42. Les programmes **appellent** `atoi`, `strtol`, `strtok`, `round`, `cos`, la MiniLibX, ou calculent **un point** ; aucun ne lit une carte, ne projette une grille ni ne trace un segment. Sauf mention contraire, chaque résultat attendu est **[testé]** dans le banc amd64.

**Vérification des pages** : vraie `verif` pour tout ce qui ne demande pas d'interaction (calculs, compilation, image, valgrind) ; `verif: null` pour la souris (preuve de banc `xdotool`). Il faudra ajouter `fdf` à `BANCS` dans `scripts/verifier-docs.ts` avec l'image so_long : à faire avec les pages, pas dans cette carte.

**Atelier interactif** : le type `atelier` n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Les idées ci-dessous sont des pistes ; à défaut, des étapes « prédis puis teste » et des tableaux à remplir.

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de FdF v5.0 | Ce que demande le sujet (et ce qu'il ne dit pas : couleurs, échelle, cartes irrégulières), `-lm`, cartes de démo, fiche (quatre erreurs, 4 × 4, cartes lourdes, images), pas de tester, renvois so_long. |
| 2 | `lire-une-carte-fdf` | Lire un fichier de nombres : espaces, `\n`, couleurs collées | Renvoi gnl et libft ; ce que contiennent vraiment les cartes de l'intra (espaces en tête et en fin, pas de `\n` final, `,0xff`) ; `atoi` et la virgule. |
| 3 | `grille-de-hauteurs` | Une grille de hauteurs en mémoire | Largeur, hauteur, `[y][x]`, ce qu'il faut garder par point, taille des grandes cartes, la ligne 20 de `pylone.fdf`. |
| 4 | `reperes-et-coordonnees` | Repères : le monde, l'écran, et le passage de l'un à l'autre | Origine en haut à gauche, `y` vers le bas, unités, échelle, décalage, `double` contre `int`, arrondis, valeurs négatives. |
| 5 | `projection-isometrique` | La projection isométrique : de (x, y, z) à (X, Y) | Ce que veut dire « isométrique » (120°), forme générale `X = a·x + b·y + c·z`, traces sur 3 points, isométrique vraie contre 2:1, altitude, radians. |
| 6 | `tracer-un-segment` | Tracer un segment pixel par pixel | L'idée de DDA et de Bresenham, traces à la main sur 5 pixels, lignes raides, `dx = 0`, arrondi des égalités. |
| 7 | `pixels-dans-une-image` | Écrire des pixels dans une image, sans en sortir | Renvoi so_long (`size_line`, images contre `mlx_pixel_put`) ; débordement à droite, sous, au-dessus ; ce que valgrind ne voit pas ; effacer et redessiner. |
| 8 | `couleurs-et-degrades` | Couleurs et dégradés | `0xRRGGBB`, trois canaux, couleurs de 2 à 6 chiffres, couleur par défaut, interpolation canal par canal, couleur par altitude. |
| 9 | `bonus-transformations` | Bonus : zoom, translation, rotation, autre projection | Matrices de rotation, ordre, dérive des rotations arrondies, molette = boutons 4 et 5, projection parallèle ou conique. |

---

### Concept 1 : Vue d'ensemble de FdF v5.0

**À comprendre**
1. On rend un **programme** `fdf`, un Makefile sans relink (`NAME all clean fclean re`), des `.c`, des `.h`, et **des cartes `.fdf` de démonstration** [sujet].
2. `./fdf carte.fdf` : chaque nombre de la carte est un point ; sa colonne donne `x`, sa ligne `y`, sa valeur l'altitude `z`. Le programme affiche le **fil de fer** de ces points (chaque point relié à ses voisins par des segments) en **projection isométrique**, dans une **image** MiniLibX posée dans une fenêtre [sujet].
3. ESC et la croix ferment « in a clean way » ; la fenêtre reste correcte quand on la cache ou la minimise [sujet]. Tout ça est le terrain de so_long : renvoi aux pages `evenements-et-boucle` et `fermer-proprement` [déduit].
4. Fonctions : celles de so_long plus **toute la bibliothèque mathématique** (`-lm`) et `gettimeofday` ; libft permise [sujet].
5. **Le parsing n'est pas le but** : la carte est supposée bien formée, mais le programme ne doit pas planter [sujet]. La fiche ne demande que quatre erreurs : pas d'argument, trop d'arguments, fichier absent, fichier sans droits [fiche].
6. Ce que le sujet **ne dit pas** : couleurs, taille de fenêtre, échelle, échelle de l'altitude, valeurs négatives, angles exacts (1.2). Ce sont des **choix** à défendre en soutenance [déduit].
7. La fiche teste une carte plate 4 × 4, puis la même avec un point surélevé, puis des cartes lourdes et colorées, la fluidité, et vérifie dans le code qu'on n'utilise pas `mlx_pixel_put` [fiche].
8. Pas de tester public : les cartes de l'intra (R12) sont le jeu d'essai [lu].

**Man pages** : `man ./man/man3/mlx_new_image.3` (dans le dépôt de la MiniLibX), `man 3 cos`.

**Expériences**
1. Lire le sujet, puis écrire **avant de coder** les cartes de la fiche : `4x4.fdf` (seize 0), la même avec un 10 au milieu, une carte 16 × 16 au hasard. [à faire par l'étudiant ; ce sont aussi des « demo .fdf files »]
2. `wc -l` et `awk '{print NF}' carte | sort -n | uniq -c` sur les cartes de l'intra : `plat.fdf` → `wc -l` 13, « 14 lignes de 10 » ; `pylone.fdf` → « 1 lignes de 47, 46 lignes de 48 ». [testé]

**Atelier interactif** : pas utile. Une checklist (Makefile sans relink, `-lm`, cartes de démo, quatre erreurs, ESC, croix, images, README) suffit.

**Quiz**
1. *Le sujet impose-t-il un format de couleur ?* **Non** : il ne parle pas de couleur ; les cartes de l'intra en ont.
2. *Que doit faire `./fdf` sans argument ?* Une erreur propre (fiche), sans crash.
3. *Peut-on dessiner avec `mlx_pixel_put` ?* **Non** : « The use of the images of the MiniLibX library is mandatory. »
4. *Faut-il gérer une carte mal formée ?* Le sujet la suppose bien formée, mais interdit le crash : à toi de dire ce que fait ton programme.

**Défi modification en soutenance** : « Affiche le nombre de points de la carte dans le terminal au lancement » ou « change la couleur de fond ».

**Ressources** : R1, R2, R12, R13 (so_long).

---

### Concept 2 : Lire un fichier de nombres : espaces, `\n`, couleurs collées

**À comprendre**
1. Le sujet propose `get_next_line()` et `ft_split()` [sujet]. Lire une ligne (et son `\n`), la dernière sans `\n`, un fichier vide : carte get_next_line, concept 3 ; erreurs de `open` et `read` : concept 8 [lu].
2. Ce que contiennent les cartes de l'intra [testé] :
   - des **suites d'espaces** entre les nombres (`42.fdf`, colonnes alignées) ;
   - des **espaces en tête** de chaque ligne (`julia`, `t1`…) ;
   - des **espaces en fin** de ligne, avant le `\n` (`20-60` : 19 lignes sur 20) ;
   - parfois **pas de `\n` final** (`plat`, `pyramide`) ;
   - des **couleurs collées** au nombre par une virgule (`20,0xFF0000`).
3. `ft_split` ne crée pas de mot vide entre deux délimiteurs consécutifs (convention des testers de libft) [lu, carte libft §2.3]. Mais découper sur `' '` seul laisse le `\n` : soit collé au dernier nombre (`[2\n]`), soit **seul** quand la ligne finit par une espace (`[\n]`, un mot de plus) [testé avec `strtok`, même règle de découpage [déduit]].
4. `atoi` (et un `ft_atoi` qui l'imite) s'arrête au premier caractère qui n'est pas un chiffre : `atoi("10,0xFF0000")` → 10, `atoi("0xFF0000")` → 0, `atoi(" 12")` → 12, `atoi("+7")` → 7 [testé ; carte libft concept 10].
5. `strtol` n'est pas autorisé, mais il montre ce qu'un bon lecteur rend : le nombre **et** où il s'est arrêté (`reste=[,0xFF0000]`) [testé]. Comment savoir, avec ses propres fonctions, où commence la couleur : question laissée à l'étudiant.
6. « Not to parse maps » : pas besoin de refuser chaque défaut, mais une ligne plus courte que les autres ne doit pas faire lire hors d'un tableau (concept 3) [sujet ; déduit].

**Man pages** : `atoi(3)`, `strtol(3)` (comme référence de comportement).

**Expériences**
1. `head -c 24 20-60.fdf | od -c` : nombres négatifs et espaces ; `tail -c 12 plat.fdf | od -c` : la fin sans `\n` ; `head -c 20 t1.fdf | od -c` : l'espace en tête et `0,0xff`. [testé]
2. `grep -c ' $' carte` sur chaque carte : 10, 19, 0… [testé]
3. `jetons.c` sur `"0  0 10 10"` → 4 morceaux ; `$'0 1 2\n'` → `[0] [1] [2\n]` ; `$'0 1 2 \n'` → `[0] [1] [2] [\n]`. Puis sur les lignes 1 et 2 de `20-60.fdf` (avec leur `\n`) : 20 et 21 morceaux. Prédire avant. [testé]
4. `nombre.c` sur `10`, `-5`, `10,0xFF0000`, `0xff`, `0xFF0000`, `2147483648` : lire `atoi`, `strtol` base 10 et base 16, et le reste. [testé]

**Atelier interactif** : « Le découpeur ». Une ligne de carte affichée caractère par caractère (espaces, `\n`, virgules visibles) ; l'étudiant clique où commence et finit chaque nombre, l'atelier compte les morceaux et signale le `[\n]` final. À défaut, l'expérience 3.

**Quiz**
1. *`atoi("10,0xFF0000")` ?* **10**.
2. *Une ligne `"0 1 2 \n"` découpée sur l'espace seul : combien de morceaux ?* **4** (le dernier est `"\n"`).
3. *`plat.fdf` : `wc -l` dit 13. Combien de lignes de points ?* **14** (pas de `\n` final).
4. *`atoi("0xff")` ?* **0**.

**Défi modification en soutenance** : « Fais accepter aussi les tabulations comme séparateurs » ou « fais afficher la largeur et la hauteur de la carte lue ».

**Ressources** : R12, R13 (gnl concepts 3 et 8, libft concepts 9 et 10).

---

### Concept 3 : Une grille de hauteurs en mémoire

**À comprendre**
1. Une carte, c'est `hauteur` lignes de `largeur` points ; le point de la colonne `x`, ligne `y` a une altitude (et peut-être une couleur) [sujet ; déduit]. Comme dans so_long, un tableau à deux dimensions s'indexe **ligne d'abord** : `[y][x]` (carte so_long §2.3, page `grille-en-memoire`) [lu].
2. Le texte de la carte n'est plus utile une fois les nombres lus ; ce qu'on garde par point (altitude, couleur, et la carte de départ intacte pour le bonus, concept 9) est un choix [déduit].
3. **Largeur** : le sujet suppose toutes les lignes de même longueur [sujet]. `pylone.fdf`, carte de l'intra, a une ligne de 47 pour 48 [testé] : lire `largeur` valeurs sur cette ligne = lire après la fin de ce qui a été rangé [déduit]. Que faire (refuser, compléter, prendre le minimum) : §5.B.2.
4. **Taille** : `julia.fdf` = 250 000 points [testé] ; avec deux `int` par point, 2 Mo, sans problème sur le tas. Un tableau **local** n'a que la pile (~8 Mio, `ulimit -s` 8192, carte gnl concept 6) : à deux `int` par point, la limite tombe vers un million de points, sans compter le reste de la pile [déduit, non mesuré pour FdF].
5. **Libérer** : chaque ligne allouée, puis le tableau ; sur un échec de `malloc` au milieu, ce qui a déjà été alloué (carte libft concept 9) [lu ; déduit].
6. Une carte vide ou une ligne vide donne une largeur ou une hauteur de 0 : une fenêtre ou une image de taille 0 fait mourir le programme (`BadValue`, carte so_long §2.3) [lu].

**Man pages** : `malloc(3)`.

**Expériences**
1. `awk '{print NF}' pylone.fdf | sort -n | uniq -c` → `1 47`, `46 48` ; `awk 'NF==47{print NR}' pylone.fdf` → ligne 20. [testé]
2. Calcul à la main : `t1.fdf` (200 × 200), `mars.fdf` (200 × 116), `julia.fdf` (500 × 500) : combien de points, combien d'octets avec deux `int` par point ? (40 000 / 320 000 ; 23 200 / 185 600 ; 250 000 / 2 000 000) [déduit]
3. Combien de segments dans une grille `L × H` ? Le compter à la main sur 3 × 2 (7), puis trouver la formule et l'appliquer à `julia.fdf` (499 000). [déduit]

**Atelier interactif** : « Grille ». Une petite carte affichée en texte et en tableau ; un clic sur un nombre montre `(x, y, z)` et sa case `[y][x]`. À défaut, l'expérience 3 sur papier.

**Quiz**
1. *Le point de la 3e colonne, 2e ligne (en comptant à partir de 0) : `[2][3]` ou `[3][2]` ?* **`[2][3]`** si l'on range ligne d'abord.
2. *Combien de segments relient les points d'une grille 3 × 2 ?* **7**.
3. *`pylone.fdf` est-elle régulière ?* **Non** : la ligne 20 a 47 valeurs.

**Défi modification en soutenance** : « Affiche l'altitude minimale et maximale de la carte » ou « garde aussi, pour chaque point, si une couleur était écrite dans le fichier ».

**Ressources** : R12, R13 (so_long `grille-en-memoire`, libft concept 9, gnl concept 6).

---

### Concept 4 : Repères : le monde, l'écran, et le passage de l'un à l'autre

**À comprendre**
1. Deux repères [man ; déduit] :
   - le **monde** : `(x, y, z)` de la carte, en unités de grille, `z` vers le haut ;
   - l'**écran** : `(X, Y)` en pixels ; « The origin (0,0) is the upper left corner of the window, the x and y axis respectively pointing right and down. » [man mlx_pixel_put].
2. Le passage du monde à l'écran se fait en trois temps qu'on peut séparer : **projeter** (concept 5), **mettre à l'échelle** (combien de pixels pour une unité), **décaler** (où mettre l'origine dans la fenêtre) [déduit].
3. Après la projection, des `X` sont **négatifs** : avec la formule à 30°, le coin `(0, 10, 0)` de `42.fdf` va en `X = -8,66` ; un point d'altitude -10 descend de 10 vers le bas [testé, `point.awk`]. Sans décalage, ces pixels sont hors de l'image (concept 7) [déduit].
4. Les calculs se font en `double` (cos, sin), les pixels sont des `int` : le passage tronque ou arrondit, et `(int)` tronque **vers zéro** (`-0.6` → 0, `0.6` → 0) : les pixels de part et d'autre de 0 ne sont pas traités pareil [testé, `arrondi.c`].
5. Quelle échelle pour que toute la carte tienne dans la fenêtre ? Le sujet ne le dit pas [sujet]. Les quatre coins de la carte projetés donnent l'étendue en `X` ; l'altitude, l'étendue en `Y` [déduit]. La page pose la question sur `42.fdf` et laisse l'étudiant écrire sa règle.

**Man pages** : `mlx_pixel_put.3` (repère), `round(3)`, `rint(3)`.

**Expériences**
1. Sur papier : `42.fdf` (19 × 11), formule du concept 5. Où vont `(0, 0, 0)`, `(18, 0, 0)`, `(0, 10, 0)`, `(18, 10, 0)` ? Vérifier avec `point.awk` : `(0, 0)`, `(15.5885, 9.0000)`, `(-8.6603, 5.0000)`, `(6.9282, 14.0000)`. Quelle largeur en unités ? (≈ 24,25) [testé]
2. `arrondi.c 0.4 0.5 1.5 2.5 -0.5 -1.5 -0.6` : comparer les quatre colonnes ; prédire `(int)(-0.6)`. [testé]
3. `point.awk` avec `(0, 0, -10)` : `Y = 10`, sous l'origine. [testé]

**Atelier interactif** : « Deux repères ». À gauche la grille vue de dessus, à droite la fenêtre ; deux curseurs (échelle, décalage) ; un point choisi est suivi d'un repère à l'autre, et l'atelier rougit quand il sort de la fenêtre. À défaut, l'expérience 1.

**Quiz**
1. *Dans la fenêtre MiniLibX, `Y` augmente vers le haut ou vers le bas ?* **Vers le bas**.
2. *`(int)(-0.6)` ?* **0**.
3. *Après la projection, un `X` négatif est-il possible ?* **Oui** : il faut décaler.
4. *`round(2.5)` et `rint(2.5)` ?* **3** et **2**.

**Défi modification en soutenance** : « Place la carte dans le coin en haut à gauche au lieu du centre » ou « double l'espacement entre les points ».

**Ressources** : R4, R11.

---

### Concept 5 : La projection isométrique : de (x, y, z) à (X, Y)

**À comprendre**
1. « Isométrique » : vue de façon que les trois axes soient **raccourcis de la même façon** et fassent **120°** deux à deux [lu, R6]. Le dessin : on tourne la carte de 45° autour de la verticale, puis on l'incline d'environ 35,264° (`arcsin(tan 30°)`) vers soi, et on oublie la profondeur (projection orthogonale) [lu, R6].
2. Une projection **parallèle** (orthographique, isométrique, oblique…) s'écrit toujours sous la forme `X = a·x + b·y + c·z`, `Y = d·x + e·y + f·z` : six coefficients, chacun dit où va **un pas** le long d'un axe [déduit ; R7]. Trouver les coefficients, c'est trouver où vont `(1, 0, 0)`, `(0, 1, 0)`, `(0, 0, 1)`.
3. Une forme très répandue : `X = (x − y)·cos 30°`, `Y = (x + y)·sin 30° − z` (écran, `Y` vers le bas). Traces sur trois points [testé, `point.awk`] :

   | Point | X | Y | Longueur | Angle |
   |---|---|---|---|---|
   | `(1, 0, 0)` | 0,8660 | 0,5000 | 1 | 30° (vers le bas à droite) |
   | `(0, 1, 0)` | -0,8660 | 0,5000 | 1 | 150° (vers le bas à gauche) |
   | `(0, 0, 1)` | 0 | -1 | 1 | -90° (vers le haut) |

   Trois axes de même longueur, à 120° : c'est bien une isométrique.
4. La version « exacte » (rotation de 45°, puis 35,264°, projection) donne **les mêmes angles** et des longueurs de **0,8165** : la même image, réduite de 0,8165 = 1 / 1,2247 [testé]. Les deux sont isométriques ; seule l'échelle change [déduit].
5. Le « 2:1 » du pixel art (`X = x − y`, `Y = (x + y) / 2 − z`) donne des axes à **26,565°**, de longueur 1,118 en `x` et `y` mais 1 en `z` : ce n'est **pas** isométrique, c'est dimétrique [testé ; lu, R6]. À savoir défendre si on le choisit.
6. L'altitude : `z` passe tel quel dans `Y` ; avec `t1.fdf` (`z` jusqu'à 252 pour 200 colonnes), la carte devient une aiguille ; avec `42.fdf` (0 à 10), ça va. Un facteur sur `z` est un choix (§5.B.3) [déduit].
7. Angles en **radians** pour `cos` et `sin` (`cos(30)` = 0,1543) ; `M_PI` existe avec le `cc` par défaut, pas avec `-std=c99` [testé].
8. L'image du sujet a des bords à environ 40° : « similar to » laisse de la marge [sujet ; déduit].

**Man pages** : `cos(3)`, `sin(3)`.

**Expériences**
1. `point.awk` pour `f=30`, `f=vrai`, `f=21` sur les trois vecteurs unités : remplir le tableau du point 3 pour chaque formule, puis comparer les angles. [testé]
2. Sur papier, la carte 4 × 4 de la fiche : projeter les 4 coins avec `f=30`, puis le point `(1, 1, 10)` : où est-il par rapport à `(1, 1, 0)` ? (10 unités plus haut, même `X`) [déduit ; vérifiable avec `point.awk`]
3. `radians.c 30` puis `radians.c 90` ; compiler avec `-std=c99`. [testé]

**Atelier interactif** : « Le cube ». Un cube unité et ses trois axes ; deux curseurs (rotation autour de la verticale, inclinaison) ; l'atelier affiche les angles entre axes projetés et allume « isométrique » quand ils valent 120° (45° et 35,26°). Un bouton « 2:1 » montre la différence. À défaut, l'expérience 1.

**Quiz**
1. *Angle entre deux axes en projection isométrique ?* **120°**.
2. *`X = x − y`, `Y = (x + y)/2 − z` est-elle isométrique ?* **Non** : dimétrique (26,565°).
3. *Où va `(0, 0, 1)` avec la formule à 30° ?* **`(0, −1)`** : droit vers le haut.
4. *`cos(30)` en C vaut-il 0,866 ?* **Non** : 30 est lu en radians.

**Défi modification en soutenance** : « Ajoute une touche qui multiplie l'altitude par 2 » ou « fais pivoter la vue de 45° de plus autour de la verticale ».

**Ressources** : R6, R7, R11.

---

### Concept 6 : Tracer un segment pixel par pixel

**À comprendre**
1. L'écran est une grille de pixels : un segment entre deux points projetés devient une **suite de pixels** voisins, choisis le plus près possible de la droite idéale [lu, R9 ; déduit].
2. Idée commune à DDA et Bresenham : avancer d'**un pixel à la fois sur l'axe le plus long**, et décider sur l'autre axe si l'on monte d'un cran [lu, R9]. DDA calcule la position idéale (avec des `double`) et l'arrondit ; Bresenham suit l'**écart** entre le pixel et la droite, et prend la même décision avec des entiers seulement [lu, R9].
3. Trace à la main, de `(0, 0)` à `(5, 2)` (`dx = 5`, `dy = 2`, on avance en `x`) [testé pour x = 1, 2, 3 ; le reste est le même calcul] :

   | x | y idéal (`x × 2/5`) | pixel choisi | écart cumulé (idée de Bresenham) |
   |---|---|---|---|
   | 0 | 0 | 0 | 0 |
   | 1 | 0,4 | 0 | 0,4 < 0,5 : on reste |
   | 2 | 0,8 | 1 | 0,8 ≥ 0,5 : on monte, l'écart devient −0,2 |
   | 3 | 1,2 | 1 | 0,2 : on reste |
   | 4 | 1,6 | 2 | 0,6 : on monte, −0,4 |
   | 5 | 2 | 2 | 0 |

   Six pixels pour un segment de 5 de large : un par colonne.
4. **Ligne raide** : de `(0, 0)` à `(2, 5)`, si l'on avance en `x`, `x = 1` donne `y = 2,5` : trois pixels seulement, avec des **trous** [testé]. En avançant en `y` : `y = 1, 2, 3` donnent `x = 0,4 ; 0,8 ; 1,2` → 0, 1, 1 [testé]. D'où « l'axe le plus long » [déduit].
5. **Égalités** : de `(0, 0)` à `(4, 2)`, `x = 1` donne exactement `y = 0,5` [testé]. Monter ou rester ? `round` monte, `rint` reste (concept 4) ; les deux se défendent, le dessin diffère d'un pixel [déduit].
6. **`dx = 0`** (segment vertical, ou deux points projetés sur la même colonne) : une pente `dy / dx` en `int` fait **planter** (SIGFPE, exit 136) ; en `double`, elle vaut `inf` ou `nan` [testé]. Un segment d'**un seul point** (`dx = dy = 0`) existe aussi [déduit].
7. Les extrémités peuvent être **hors de la fenêtre** (zoom, translation) : chaque pixel calculé doit être contrôlé avant d'être écrit (concept 7) [déduit].
8. La page ne donne **ni** la boucle **ni** les formules entières de Bresenham : elle donne l'idée, la trace, et les pièges ; l'étudiant écrit sa fonction (§5.B.5).

**Man pages** : aucune ; R9 et R10 en lecture d'auteur (§5.B.6).

**Expériences**
1. Sur papier quadrillé : `(0, 0)` → `(5, 2)`, remplir le tableau du point 3 ; vérifier trois lignes avec `awk` (`x=1 y=0.40 arrondi=0`, `x=2 y=0.80 arrondi=1`, `x=3 y=1.20 arrondi=1`). [testé]
2. Sur papier : `(0, 0)` → `(2, 5)` en avançant en `x`, puis en `y` ; compter les pixels (3 contre 6). [testé pour les valeurs]
3. `division.c 3 0 double` → `inf` ; `division.c 3 0 int` → `Floating point exception`, `exit 136`. Prédire avant. [testé]
4. Sur papier : `(5, 2)` → `(0, 0)` (dans l'autre sens). Les mêmes pixels ? Qu'est-ce qui change dans la trace ? [à faire par l'étudiant]

**Atelier interactif** : « Papier quadrillé ». Deux extrémités qu'on déplace sur une grille de pixels ; l'étudiant clique les pixels qu'il choisirait, l'atelier montre la droite idéale et la distance de chaque pixel choisi ; un interrupteur « avancer en x / en y » montre les trous des lignes raides. L'atelier ne montre pas de code. À défaut, les expériences 1 et 2.

**Quiz**
1. *Segment `(0, 0)` → `(5, 2)` : combien de pixels ?* **6**.
2. *Segment `(0, 0)` → `(2, 5)`, en avançant en `x` : que se passe-t-il ?* Des **trous** (3 pixels pour 6 lignes).
3. *`dy / dx` avec `dx = 0` en `int` ?* **Crash** (SIGFPE).
4. *Pourquoi Bresenham n'a-t-il pas besoin de `double` ?* Il suit l'écart avec des entiers (on peut tout multiplier par `2·dx`) : la page laisse l'étudiant le montrer.

**Défi modification en soutenance** : « Dessine les segments en pointillés (un pixel sur deux) » ou « dessine seulement les segments horizontaux de la grille ».

**Ressources** : R9, R10 (lecture d'auteur), R11.

---

### Concept 7 : Écrire des pixels dans une image, sans en sortir

**À comprendre**
1. Créer une image, trouver l'octet du pixel `(x, y)` avec `size_line` et `bits_per_pixel`, l'envoyer avec `mlx_put_image_to_window`, et pourquoi pas `mlx_pixel_put` : page so_long `images-et-tuiles` (expériences `image.c`, `compte.c`) [lu]. Ici, ce qui est **propre à FdF** : on écrit des pixels **un par un** dans l'image (les segments), et certains tombent **dehors** [déduit].
2. L'octet `y × size_line + x × 4` ne sait rien de la largeur ni de la hauteur [testé] :
   - `x` trop grand → le pixel `(10, 0)` d'une image 10 × 10 **est** le pixel `(0, 1)` ;
   - `y` trop grand → mémoire après l'image : **pas de crash** au banc jusqu'à l'octet 40 000 ;
   - `x` ou `y` négatif → mémoire avant l'image : **Segmentation fault**.
3. La MiniLibX alloue `(largeur + 32) × hauteur × 4` octets, en mémoire partagée (MIT-SHM) quand le serveur le permet [source]. **valgrind ne voit pas** une écriture hors de l'image en mémoire partagée (0 erreur à l'octet 4 000) ; sans MIT-SHM, il la voit seulement au-delà de la marge [testé]. Un valgrind propre ne prouve rien ici : il faut **contrôler** chaque pixel avant de l'écrire [déduit].
4. Où contrôler (dans l'écriture de chaque pixel, ou en coupant le segment aux bords) : choix de l'étudiant [déduit].
5. **Redessiner** : pour le bonus (zoom, rotation), l'image doit être **effacée** avant d'être redessinée, sinon l'ancien dessin reste [déduit]. Créer une nouvelle image à chaque image affichée sans détruire l'ancienne = fuite (carte so_long §2.3, « Images non détruites ») [lu].
6. Fluidité (« Graphic responsive ») : `julia.fdf` a 499 000 segments [déduit]. La preuve chiffrée « image contre `mlx_pixel_put` » est le `compte.c` de so_long ; la durée relevée ici (102 400 `mlx_pixel_put` ≈ 140 ms, image < 1 ms) reste hors de la page (ordre de grandeur, §5.B.9) [testé].

**Man pages** : `mlx_new_image.3` (renvoi so_long), `mlx_pixel_put.3`.

**Expériences**
1. `bornes.c 3 2` (dans l'image) ; `bornes.c 10 0` : `pixel (0, 1) = 00ffffff`. Prédire avant. [testé]
2. `bornes.c 0 41`, `0 100` : exit 0, rien ; `bornes.c -1 0`, `0 -1` : exit 139. [testé]
3. `valgrind ./b 0 41` : « ERROR SUMMARY: 0 errors » ; même chose avec un Xvfb lancé avec `-extension MIT-SHM` et `./b 0 42` : « Invalid write of size 4 ». [testé]

**Atelier interactif** : « La mémoire de l'image ». Une image 10 × 10 dessinée à côté de sa mémoire (une longue bande de 400 octets, plus la marge) ; on clique un pixel, même hors de l'image, et l'atelier montre l'octet touché, et dit « ligne suivante », « marge », « avant l'image ». À défaut, les expériences 1 et 2.

**Quiz**
1. *Image 10 × 10 : écrire au pixel `(10, 0)` touche quel pixel ?* **`(0, 1)`**.
2. *Écrire au pixel `(0, −1)` ?* Avant l'image : au banc, **Segmentation fault**.
3. *valgrind ne signale rien : mes pixels restent-ils dans l'image ?* **Pas forcément** (mémoire partagée).
4. *Pourquoi effacer l'image avant de redessiner ?* Sinon l'ancien dessin reste dessous.

**Défi modification en soutenance** : « Ajoute un cadre d'un pixel autour de l'image » ou « fais que seule la moitié gauche de la fenêtre soit dessinée ».

**Ressources** : R3, R4, R14, R13 (so_long `images-et-tuiles`, `fermer-proprement`).

---

### Concept 8 : Couleurs et dégradés

**À comprendre**
1. Une couleur MiniLibX est un `int` `0x00RRGGBB` : rouge, vert, bleu sur un octet chacun (page so_long `images-et-tuiles` : `00ff0000` rouge, `000000ff` bleu) [lu ; man mlx_pixel_put].
2. Dans les cartes de l'intra, la couleur suit l'altitude après une virgule : `20,0xFF0000`. Elle est **facultative** point par point (`elem-col.fdf`), en **minuscules ou majuscules**, de **2, 4 ou 6 chiffres** (`0xff` = bleu `0x0000FF`, `0xff00` = vert) [testé]. Le sujet n'en dit rien (1.1, §5.B.1).
3. Un point sans couleur : il faut une couleur par défaut (le blanc de l'image du sujet, par exemple) [sujet, image ; déduit].
4. **Dégradé** le long d'un segment : chaque canal passe de sa valeur de départ à sa valeur d'arrivée. Interpoler l'`int` entier mélange les canaux : milieu rouge-bleu = `0x7F807F` (faux) contre `0x7F007F` canal par canal ; au quart : `0xBF4040` contre `0xC0003F` [testé]. Extraire un canal : décalages et masques, à l'étudiant [déduit].
5. Couleur **par altitude** (pour les cartes sans couleur, comme dans l'image du sujet) : un choix, pas une exigence ; c'est souvent le « bonus de votre choix » [sujet ; déduit].
6. `endian` de `mlx_get_data_addr` dit dans quel ordre les octets de la couleur sont rangés dans l'image ; au banc, 0 (petit-boutiste) [lu, so_long].

**Man pages** : `mlx_pixel_put.3` (couleur), `mlx_new_image.3` (`endian`).

**Expériences**
1. `printf '0x%06X\n' $(( (0xFF0000 + 0x0000FF) / 2 ))` → `0x7F807F` ; canal par canal → `0x7F007F`. Prédire la couleur avant. [testé]
2. `nombre.c 0xff 0xff00 0xFF0000 0xff0000` : 255, 65 280, 16 711 680, 16 711 680. [testé]
3. `grep -o ',0x[0-9a-fA-F]*' t1.fdf | awk '{print length($0)-3}' | sort | uniq -c` : 2, 4 et 6 chiffres. [testé]

**Atelier interactif** : « Mélangeur ». Deux couleurs et un curseur de 0 à 1 ; l'atelier affiche la couleur interpolée **en entier** et **canal par canal**, côte à côte, avec leurs valeurs hexadécimales. À défaut, l'expérience 1.

**Quiz**
1. *`0xff` dans une carte : quelle couleur ?* **Bleu** (`0x0000FF`).
2. *Le milieu de `0xFF0000` et `0x0000FF`, canal par canal ?* **`0x7F007F`**.
3. *Le sujet v5.0 impose-t-il des couleurs ?* **Non**.

**Défi modification en soutenance** : « Colore en bleu tous les points d'altitude négative » ou « inverse le dégradé ».

**Ressources** : R4, R12, R13 (so_long `images-et-tuiles`).

---

### Concept 9 : Bonus : zoom, translation, rotation, autre projection

**À comprendre**
1. Les quatre bonus de la liste sont des **transformations** appliquées avant ou après la projection : zoom = multiplier, translation = ajouter, rotation = matrice, autre projection = autres coefficients (concept 5) [sujet ; déduit].
2. Rotation autour de `z` d'un angle `θ` : `x' = x·cos θ − y·sin θ`, `y' = x·sin θ + y·cos θ` ; idem autour de `x` et de `y` [lu, R8]. Trace : `(1, 0, 0)` tourné de 45° autour de `z` → `(0,7071, 0,7071, 0)` [testé, `rot.awk`].
3. **L'ordre compte** : 90° autour de `z` puis de `x` envoie `(1, 0, 0)` en `(0, 0, 1)` ; dans l'autre ordre, en `(0, 1, 0)` [testé].
4. **Ne pas accumuler** sur des coordonnées arrondies : 360 rotations de 1° arrondies à l'entier envoient `(100, 0)` en `(98, 32)` ; en `double`, `(100, 0)` [testé, `derive.c`]. Garder la carte d'origine et des **paramètres** (angles, zoom, décalage) qu'on modifie, puis tout recalculer, évite ça [déduit].
5. Zoom à la souris : sous X11, la molette arrive comme les **boutons 4 et 5** dans `mlx_mouse_hook`, avec la position du pointeur [testé, preuve de banc]. Touches, masques, hooks : page so_long `evenements-et-boucle` [lu].
6. Autre projection : **parallèle** (vue de dessus, de face : des coefficients 0 et 1), **conique** (perspective : on divise par la profondeur, donc ce n'est plus de la forme du concept 5) [lu, R7 ; déduit].
7. Chaque changement redessine tout : l'image doit être effacée (concept 7), et le dessin doit rester fluide sur les grandes cartes [fiche ; déduit].

**Man pages** : `mlx_loop.3` (hooks), `mlx.h` (`mlx_mouse_hook`).

**Expériences**
1. `rot.awk` : `(1, 0, 0)` 90° autour de `z` puis de `x`, et l'inverse. Prédire avant. [testé]
2. `derive.c` : quatre lignes, `double`, `float`, `int`, une seule rotation. [testé]
3. `souris.c` : la molette donne 4 et 5. Preuve de banc avec `xdotool click 4` ; sur un poste, à la main. [testé, `verif: null`]
4. Sur papier : quels coefficients pour une vue de dessus ? Pour une vue de face ? [à faire par l'étudiant]

**Atelier interactif** : « Deux rotations ». Un repère 3D et deux boutons « 90° autour de x » et « 90° autour de z » ; l'atelier suit le point `(1, 0, 0)` et montre que l'ordre change le résultat. À défaut, l'expérience 1.

**Quiz**
1. *Les rotations autour de deux axes différents commutent-elles ?* **Non**.
2. *Quel bouton reçoit `mlx_mouse_hook` pour la molette vers le haut ?* **4** (vers le bas : 5).
3. *Pourquoi ne pas tourner les coordonnées déjà arrondies à chaque appui ?* La forme dérive (`(98, 32)` au lieu de `(100, 0)` après 360 × 1°).
4. *Une projection conique est-elle de la forme `X = a·x + b·y + c·z` ?* **Non** (division par la profondeur).

**Défi modification en soutenance** : « Ajoute une touche qui remet la vue de départ » ou « inverse le sens de la molette ».

**Ressources** : R7, R8, R13 (so_long `evenements-et-boucle`).

---

## 5. Incertitudes et décisions

### 5.A Incertitudes factuelles

1. **Feuille de correction actuelle** : la seule copie est une capture de janvier 2023 (Lausanne, en français), sans la croix. La fiche v5.0 peut avoir ajouté la croix, le README, la modification en soutenance. **À vérifier sur l'intra.**
2. **`maps.zip`** : les 22 cartes viennent de dépôts d'étudiants ; les empreintes identiques dans cinq dépôts rendent très probable qu'elles soient celles de l'intra, mais je n'ai pas l'archive [à vérifier]. En particulier, la ligne de 47 valeurs de `pylone.fdf` est-elle dans l'archive actuelle ?
3. **Binaire de référence** (`fdf`, `fdf_linux`) : non public, non lancé. On ne sait pas ce qu'il fait d'une carte irrégulière, quelle couleur par défaut il prend, ni quelle échelle [à vérifier].
4. **MiniLibX de l'intra** : la fiche fournit `minilibx-linux.tgz`, `minilibx_mms_20191025_beta.tgz`, `minilibx_macos_sierra_20161017.tgz` ; le banc a le commit `f07d00f` (2026). La marge de 32 pixels et MIT-SHM sont dans `mlx_new_image.c`, fichier ancien d'après son en-tête [à vérifier dans l'archive].
5. **Débordement d'image** : « pas de crash jusqu'à l'octet 40 000 » dépend de la disposition de la mémoire (sous valgrind, l'octet 40 000 plante). À présenter comme « peut ne rien montrer ou planter », jamais comme un seuil.
6. **Durées** : 137-147 ms pour 102 400 `mlx_pixel_put`, sous Rosetta et Xvfb, machine chargée (un autre banc en parallèle) ; « < 1 ms » à la résolution de la milliseconde. Ordre de grandeur seulement.
7. **Souris** : boutons 4 et 5 mesurés avec `xdotool` (XTest) ; un pavé tactile ou macOS [à vérifier].
8. **Angle de l'image du sujet** : « environ 40° » mesuré à l'œil sur l'image extraite (771 × 625), pas calculé.
9. **R7 et R10** non relus phrase par phrase pour cette carte : à relire avant d'en citer une phrase.
10. **Pas de tester** : recherche du 2026-11-07 (GitHub, web) ; un tester peu connu peut exister.
11. **`strtok` pour imiter `ft_split`** : `strtok` saute aussi les délimiteurs consécutifs ; sur le point montré (un `\n` isolé après une espace finale), les deux se comportent pareil [déduit de la convention de `ft_split`, carte libft §2.3] ; aucune `ft_split` n'a été lancée (le banc n'a pas de libft).

### 5.B Décisions à prendre (propositions)

1. **Couleurs** (à l'auteur) : le sujet v5.0 n'en parle pas, la fiche et les cartes de l'intra en ont. Proposition : la page le dit, décrit le format **observé** (`z,0xHEX`, 2 à 6 chiffres, casse libre, facultatif) comme une convention des cartes de l'intra, et laisse le choix de la couleur par défaut. Répercuté : §1.1, §2.3, concepts 2 et 8.
2. **Carte irrégulière** (à l'auteur) : sujet et fiche la supposent impossible, le sujet interdit le crash, et `pylone.fdf` en est une. Proposition : présenter les trois positions défendables (refuser avec un message, prendre la plus courte, compléter), dire qu'aucune n'est imposée, et exiger seulement « pas de lecture hors du tableau ». Répercuté : §2.3, concepts 2 et 3.
3. **Échelle, centrage, altitude** (à l'auteur) : le sujet ne fixe rien. Proposition : poser la question sur `42.fdf`, `t1.fdf` et `julia.fdf`, montrer les coins projetés, ne donner aucune règle. Répercuté : concepts 4 et 5.
4. **La formule à 30°** (à l'auteur) : la donner (concept 5, point 3) est-il trop près du corrigé ? Proposition : la donner **comme exemple de forme générale**, avec la trace sur les trois axes et la version exacte, parce que c'est une définition mathématique (R6) et que le sujet exige « isometric » sans dire ce que c'est ; ne jamais montrer son application à une grille.
5. **Bresenham** : proposition : idée, trace en tableau sur `(0, 0)` → `(5, 2)` avec l'« écart cumulé » en décimales, ligne raide, égalités, `dx = 0` ; **pas** la forme entière (`2·dy`, `2·dx`), pas de boucle, pas de pseudo-code. Le quiz 4 du concept 6 évoque la multiplication par `2·dx` sans la faire : à retirer si l'auteur la juge trop indicative.
6. **Liens R9 et R10** (pseudo-code et code de tracé) : proposition : comme so_long 5.C.3, pas de lien dans les pages ni dans les outils ; R6, R8 (mathématiques sans code) peuvent être liés. À trancher par l'auteur.
7. **Page « fenêtre et fermeture »** : proposition : **pas** de page propre ; la Vue d'ensemble renvoie à `evenements-et-boucle` et `fermer-proprement` de so_long. Si l'auteur veut que FdF se lise sans so_long, une 10e page `fenetre-et-fermeture` reprendrait l'essentiel (ESC, croix, `mlx_loop_end`, ordre de destruction) avec renvois.
8. **Cartes de démo** : proposition : la Vue d'ensemble conseille de rendre la 4 × 4 plate, la même avec un point surélevé et une carte avec négatifs et couleurs, sans en fixer la liste.
9. **Mesure de durée** (`temps.c`) : proposition : ne pas la mettre dans une page (dépend de la machine) ; renvoyer à `compte.c` de so_long pour la preuve chiffrée. Gardée ici comme ordre de grandeur.
10. **Vérificateur** : ajouter `fdf` à `BANCS` (image so_long) avec les pages ; les expériences souris restent `verif: null`.

### 5.C Errata et rulings de la branche `concepts-fdf`

Relevés pendant l'écriture des neuf pages (registre SDD et relectures). Ce qui corrige la carte est marqué **erratum** ; le reste est une décision du contrôleur, déjà appliquée dans les pages.

1. **Erratum, concept 8.4 et 2.3 (couleur au quart)** : « canal par canal `0xC0003F` » n'est vrai que si l'on tronque l'**écart** (−63,75 → −63) avant de l'ajouter à 255. En tronquant la **valeur** (191,25 → 191), le banc donne `0xBF003F`. La page « Couleurs et dégradés » présente les deux comme défendables, avec la règle : la même (troncature ou arrondi) pour les trois canaux, à savoir dire en soutenance.
2. **Erratum, §5.B.10 (molette)** : la carte prévoyait `verif: null` pour la souris. La page « Bonus : transformations » a une vraie `verif` (Xvfb + `xdotool`, `souris.c` qui affiche le bouton reçu), stable 6 fois sur 6, sur le modèle so_long. Les boutons 4 et 5 restent une convention X11 que le banc ne prouve pas (5.A.7).
3. **Erratum, §5.B.5 (quiz « 2·dx »)** : l'évocation de la multiplication par `2·dx` n'est plus dans la page « Tracer un segment ».
4. **Ruling, tracé (tâche 7)** : l'outil `valeur` (deux extrémités, un axe, une valeur → position exacte et arrondis) était le corps d'un DDA pour tous les octants. Remplacé par des `awk` d'**un seul point**, pente du segment en dur, sans arrondi (modèle `t2.sh`). Retirés aussi : « les rôles s'échangent », la pente `dx / dy`, la prédiction « raide en y ». Les écarts de la trace sont écrits en soustraction (« hauteur idéale moins ligne », recalculés à chaque colonne), jamais accumulés.
5. **Ruling, repères (tâche 5)** : l'écran jouet `awk` à double boucle est remplacé par des `printf` fixes ; aucune boucle de dessin dans les pages. Erratum de page corrigé : l'écart entre `x / 2 * 5` et `x * 2.5` vaut 0 ou 2,5 et ne croît pas ; le tassement vient d'une échelle tronquée **avant** le produit (x = 490 → 980 contre 1225).
6. **Ruling, ordre échelle/décalage (tâche 6, I1)** : « Repères et coordonnées » demande les deux ordres, les calcule tous deux dans l'explication (décalage en pixels ou en unités) et précise que le programme n'en calcule qu'un « pour l'exemple : ce n'est pas une règle ».
7. **Ruling, projection (tâche 6)** : la ligne C du `printf` de `projection-isometrique` (expression `(x - y) * cos(M_PI / 6), (x + y) * sin(M_PI / 6) - z` sur un point lu en argument) est gardée, au titre de §5.B.4 ; le signe de `z` (déduit du repère) est donné, le facteur reste ouvert. Le relevé de la carte §1.2 sur l'orientation de l'image de référence est confirmé (refus fondé du constat M4).
8. **Ruling, couleurs (tâche 9)** : l'extraction des canaux (`>> 16`, `>> 8`, `& 0xFF`) reste, nécessaire à la prédiction ; la recomposition devient une question (« comment remettre trois octets dans un `int` ? »). La `verif` affiche les trois octets côte à côte (`printf '0x%02X%02X%02X\n' 127 0 127`) : aucune recomposition n'est visible (relecture finale, I1 ; la commande `127 << 16 | 0 << 8 | 127` est retirée). Formule `a + (b − a) × t` en prose, sur un exemple.
9. **Ruling, image (tâche 8)** : écrire hors de l'image est un comportement indéfini ; le plantage (`exit 139`) et le silence sont deux résultats possibles, jamais un seuil ni une promesse (confirme 5.A.5). Le prédicat « dans l'image » n'est plus écrit en entier : relecture finale (I2), les deux formulations restantes (`reperes-et-coordonnees`, général ; `pixels-dans-une-image`, sur le 4 × 3) deviennent des questions ; la démonstration chiffrée d'un pixel hors image reste. Une division entière par zéro est dite « comportement indéfini (au banc, elle tue le programme) » dans la Vue d'ensemble (M1).
10. **Ruling, vue d'ensemble (tâche 2)** : provenance des cartes toujours dite « copies publiques des cartes de l'intra », « très probablement » celles de `maps.zip` (5.A.2) ; angle de l'image du sujet « environ 40° », à l'œil ; aucune page n'emploie la première personne.
11. **Ruling, outils de l'index** : six liens de §3.1 sans code de tracé ni de lecture de carte : R3, R4 (`mlx_new_image.3`), R6, R8, R11 (`cos(3)`), R14. Exclus : R5 (fonction `my_mlx_pixel_put`), R7 (non relu, 5.A.9 ; ses deux liens sont aussi retirés de `bonus-transformations`, relecture finale M3), R9 et R10 (pseudo-code et code de tracé, §5.B.6), R1 v2 et R2 (dépôts d'étudiants).

12. **Ruling, `verif` valgrind (relecture finale, I4 et M4)** : `jouet-sous-valgrind` passe de 4 lancements à 2 (`./t 4 0 -1 2 0 3`, puis `./t 0 -1` seul, parce que valgrind regroupe les erreurs d'une même ligne de code et n'en détaille que la première). `mlx-sous-valgrind` perd le cas `(0, 10)` et, pour tenir sous charge, est scindée en deux prédictions : `mlx-shm-valgrind` (avec MIT-SHM, `(0, 41)`) et `mlx-sous-valgrind` (sans, `(0, 42)`), chacune avec son budget de 20 s. Chaque attente de Xvfb est suivie de `xdpyinfo … || { echo "Xvfb absent"; exit 1; }`, pour qu'un échec sous charge dise sa cause.

### 5.D À faire valider par l'auteur (PR)

1. **Formule isométrique dans un `printf`** (`projection-isometrique`, C jouet sur un point) : copiable telle quelle. Si c'est trop, ne garder que l'`awk` à coefficients en dur ou la seule trace (§5.B.4).
2. **Ordre échelle/décalage** (`reperes-et-coordonnees`) : les deux ordres calculés ; une fois la formule de la page suivante connue, la chaîne monde → écran se lit sur un point. Trop indicatif ?
3. **`0xC0003F` contre `0xBF003F`** (`couleurs-et-degrades`) : les deux présentés comme défendables (5.C.1).
4. **Molette avec une vraie `verif`** au lieu de `verif: null` (5.C.2) : à repasser en `verif: null` avec une `noteVerif` si la dépendance à `xdotool` gêne.
5. **Formule conique** `X = x·d / (d + p)` (`bonus-transformations`) : « une forme courante », montrée sur un point, sans fonction. Trop près d'un corrigé du bonus ?
6. **C jouets à formule** : `p.c` (projection) et `d.c` (bonus) écrivent chacun une formule publique dans `main`, sur un point.
7. **Interpolation `a + (b − a) × t`** en prose (`couleurs-et-degrades`) : sinon, ne garder que la trace numérique.
8. **Signe de `z`** dans la projection : déductible dès « Repères et coordonnées » (`Y = 10` pour une altitude −10).
9. **Deux formes de grille nommées** (`grille-de-hauteurs` : lignes allouées ou un bloc `y × largeur + x`), sans code.
10. **Lecteur hexadécimal** (`lire-une-carte-fdf`, dernier mot `"5,0xff\n"`) : une question, sans code ; et la boucle shell de relevé des cartes dans une `commande`.
11. **Décisions §5.B.1 à 5.B.4, 5.B.6 et 5.B.7** (couleurs hors sujet, carte irrégulière, échelle, formule à 30°, liens R9/R10, pas de page « fenêtre et fermeture ») : appliquées telles que proposées, à confirmer.
12. **Liens so_long** : six pages fdf renvoient à `/comprendre/so_long/…` (`vue-ensemble`, `lire-le-fichier-ber`, `grille-en-memoire`, `minilibx-compiler-et-ouvrir`, `images-et-tuiles`, `evenements-et-boucle`, `fermer-proprement`) ; ces slugs existent dans `concepts-so_long`, ils attendent la fusion de cette PR. Fusionner so_long d'abord : `PROJETS_DOCS` (`src/partage/docs.ts`), `BANCS` et `versions` (`scripts/verifier-docs.ts`) et `tests/unit/docs.test.ts` entrent en conflit sur une ligne chacun ; résoudre en `['libft', 'ft_printf', 'get_next_line', 'so_long', 'fdf', 'minishell']`. `scripts/verifier-docs-so_long.Dockerfile` est identique dans les deux branches (relecture finale, M5).
13. **Formule de la droite dans `tracer-un-segment`** : `y0 + pente × (x − x0)` (hauteur d'un point, pente en dur, `:17` et `:195`), gardée comme équation de droite. Avec la définition du DDA en prose (un pixel par pas sur l'axe le plus long, hauteur idéale arrondie, nombre de pixels `max(|dx|, |dy|) + 1`), elle permet de reconstituer un DDA : à trancher par l'auteur (relecture finale, I3).

---

## Annexe A : programmes du banc

Ils **appellent** `atoi`, `strtol`, `strtok`, `round`, `rint`, `floor`, `cos`, `sin`, la MiniLibX, ou calculent **un point** (`point.awk`, `rot.awk`). Aucun ne lit, ne découpe ni ne range une carte `.fdf` ; aucun ne projette une grille ni ne trace un segment. `jetons.c` découpe **une** chaîne passée en argument ; `bornes.c` écrit **un** pixel ; `temps.c` remplit un carré uni (mesure). Les cartes sont lues seulement par `wc`, `awk '{print NF}'`, `grep`, `tail` et `od`.

Dossier du banc créé par `mktemp -d`, monté en `/w`. Cartes copiées dans `m/` depuis les copies publiques (2.2) : `42.fdf` (empreinte c15deb04, copie de VBrazhnik/FdF), `plat`, `pylone`, `20-60`, `t1`, `elem-col`, `10-70`, `julia`, `mars`, `pyramide` (luna7111, `maps/intra`). Le relevé complet des 22 cartes (nombre de lignes, de mots par ligne, espaces en tête et en fin, couleurs, altitudes) a été fait sur l'hôte avec les mêmes commandes (`awk '{print NF}'`, `grep -c ' $'`, `grep -o ',0[xX][0-9A-Fa-f]*'`).

```sh
#!/bin/bash
# run.sh : usage ./run.sh tN.sh (dossier du banc monté en /w)
d=$(cd "$(dirname "$0")" && pwd)
docker run --rm --init --platform linux/amd64 -v "$d":/w -w /w horizon-docs-verif-so_long:22.04-amd64 timeout 300 bash --posix "$1"
```

- `t1.sh` : versions, `nombre.c`, `jetons.c`, `arrondi.c` (avec et sans `-lm`), `radians.c` (avec `-std=c99`), `division.c`, relevé des cartes ;
- `t2.sh` : `point.awk`, `rot.awk`, points de segment, couleurs, `jetons.c` sur les lignes de `pylone.fdf` et `20-60.fdf` ;
- `t3.sh` : `bornes.c`, `bornes.c` sous valgrind, `temps.c`, `souris.c` (`xdotool`) ;
- `t4.sh` : MIT-SHM annoncé ou non, valgrind avec et sans mémoire partagée ;
- `t5.sh` : `derive.c`.

Mesure de durée d'une page (1,0 s ; commande shell seule : 0,3 s) :

```sh
docker run --rm --init --platform linux/amd64 horizon-docs-verif-so_long:22.04-amd64 bash --posix -c "cd /tmp && cat > bornes.c <<'EOF'
<contenu de bornes.c>
EOF
Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=\$!; export DISPLAY=:9; cc -Wall -Wextra -Werror bornes.c -I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11 -o b && { for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done; ./b 10 0; }; kill \$x"
# size_line 40, pixel (10, 0) -> octet 40 (l'image en a 400)
# pixel (0, 1) = 00ffffff
```

### `t1.sh`

```sh
set -u
CC="cc -Wall -Wextra -Werror"
echo "### versions"; cc --version | head -1; ldd --version | head -1; valgrind --version; uname -m; bash --version | head -1
echo "### nombre"; $CC nombre.c -o /tmp/n && /tmp/n 10 -5 "10,0xFF0000" "0xFF0000" "0xff" "ff" "0xff00" "FF0000" "0xFFFFFF" "0xff0000" "2147483648" "+7" " 12" $'0xFF0000\n'
echo "### jetons"; $CC jetons.c -o /tmp/j && /tmp/j "0  0 10 10" && /tmp/j $'0 1 2\n' && /tmp/j $'0 1 2 \n' && /tmp/j $' 0,0xff 1,0xff\n'
echo "### arrondi"; $CC arrondi.c -o /tmp/a -lm && /tmp/a 0.4 0.5 1.5 2.5 -0.5 -1.5 -0.6
echo "### arrondi sans -lm"; $CC arrondi.c -o /tmp/a 2>&1 | grep -E "undefined|error" | head -3
echo "### radians"; $CC radians.c -o /tmp/r -lm && /tmp/r 30 && /tmp/r 90
echo "### radians -std=c99"; $CC -std=c99 radians.c -o /tmp/r -lm 2>&1 | grep -m1 error
echo "### division"; $CC division.c -o /tmp/d && { /tmp/d 3 0 double; /tmp/d 3 0 int; echo "exit $?"; /tmp/d -3 0 double; /tmp/d 0 0 double; }
echo "### cartes"; for f in m/*.fdf; do printf '%-16s %7s octets, wc -l %4s, ' $f "$(wc -c < $f)" "$(wc -l < $f)"; printf 'mots par ligne : %s; dernier octet : %s\n' "$(awk '{print NF}' $f | sort -n | uniq -c | awk '{printf "%s lignes de %s, ", $1, $2}')" "$(tail -c1 $f | od -An -c | tr -d ' ')"; done
echo "### pylone ligne 20"; awk 'NF==47{print "ligne " NR " : " NF " mots"}' m/pylone.fdf
echo "### espace en fin de ligne"; for f in m/*.fdf; do printf '%s : %s lignes finissent par une espace\n' $f "$(grep -c ' $' $f)"; done
echo "### od"; head -c 24 m/20-60.fdf | od -c | head -2; tail -c 12 m/plat.fdf | od -c | head -2; head -c 20 m/t1.fdf | od -c | head -2
echo "### couleurs t1"; grep -o ',0x[0-9a-fA-F]*' m/t1.fdf | awk '{print length($0)-3 " chiffres"}' | sort | uniq -c
```

Sortie relevée (extraits ; le reste est cité en §2.3) :

```
cc (Ubuntu 11.4.0-1ubuntu1~22.04.3) 11.4.0
ldd (Ubuntu GLIBC 2.35-0ubuntu3.15) 2.35
valgrind-3.18.1
x86_64
GNU bash, version 5.1.16(1)-release (x86_64-pc-linux-gnu)
### nombre
[10,0xFF0000] atoi=10 strtol10=10 reste=[,0xFF0000] strtol16=16 (0x000010) reste=[,0xFF0000]
[0xFF0000] atoi=0 strtol10=0 reste=[xFF0000] strtol16=16711680 (0xFF0000) reste=[]
[0xff] atoi=0 strtol10=0 reste=[xff] strtol16=255 (0x0000FF) reste=[]
[0xff00] atoi=0 strtol10=0 reste=[xff00] strtol16=65280 (0x00FF00) reste=[]
[2147483648] atoi=-2147483648 strtol10=2147483648 reste=[] strtol16=142929835592 (0x2147483648) reste=[]
### jetons
[0] [0] [10] [10] : 4 morceaux
[0] [1] [2\n] : 3 morceaux
[0] [1] [2] [\n] : 4 morceaux
[0,0xff] [1,0xff\n] : 2 morceaux
### arrondi
     v  (int)  round   rint floor+.5
  0.40      0      0      0      0
  0.50      0      1      0      1
  1.50      1      2      2      2
  2.50      2      3      2      3
 -0.50      0     -1      0      0
 -1.50     -1     -2     -2     -1
 -0.60      0     -1     -1     -1
### arrondi sans -lm
arrondi.c:(.text+0xa6): undefined reference to `floor'
/usr/bin/ld: arrondi.c:(.text+0xb9): undefined reference to `rint'
/usr/bin/ld: arrondi.c:(.text+0xcb): undefined reference to `round'
### radians
cos(30) = 0.1543 ; cos(30 * M_PI / 180) = 0.8660
sin(30) = -0.9880 ; sin(30 * M_PI / 180) = 0.5000
cos(90) = -0.4481 ; cos(90 * M_PI / 180) = 0.0000
sin(90) = 0.8940 ; sin(90 * M_PI / 180) = 1.0000
### radians -std=c99
radians.c:14:88: error: 'M_PI' undeclared (first use in this function)
### division
double : 3 / 0 = inf
exit 136
t1.sh: line 10:    61 Floating point exception/tmp/d 3 0 int
double : -3 / 0 = -inf
double : 0 / 0 = nan
### cartes
m/plat.fdf           279 octets, wc -l   13, mots par ligne : 14 lignes de 10, ; dernier octet : 0
m/pylone.fdf        4707 octets, wc -l   47, mots par ligne : 1 lignes de 47, 46 lignes de 48, ; dernier octet : \n
m/pyramide.fdf      1997 octets, wc -l   33, mots par ligne : 34 lignes de 27, ; dernier octet : 0
### couleurs t1
  16969 2 chiffres
   8928 4 chiffres
  14103 6 chiffres
```

### `t2.sh`

```sh
set -u
echo "### axes, trois formules"; for f in 30 21 vrai; do for p in "1 0 0" "0 1 0" "0 0 1"; do set -- $p; awk -v f=$f -v x=$1 -v y=$2 -v z=$3 -f point.awk; done; done
echo "### coins de 42.fdf (19 x 11), f=30"; for p in "0 0 0" "18 0 0" "0 10 0" "18 10 0" "2 2 10"; do set -- $p; awk -v f=30 -v x=$1 -v y=$2 -v z=$3 -f point.awk; done
echo "### point negatif"; awk -v f=30 -v x=0 -v y=0 -v z=-10 -f point.awk
echo "### rotation: z 90 puis x 90"; p=$(awk -v axe=z -v d=90 -v x=1 -v y=0 -v z=0 -f rot.awk); echo "apres z : $p"; set -- $p; awk -v axe=x -v d=90 -v x=$1 -v y=$2 -v z=$3 -f rot.awk
echo "### rotation: x 90 puis z 90"; p=$(awk -v axe=x -v d=90 -v x=1 -v y=0 -v z=0 -f rot.awk); echo "apres x : $p"; set -- $p; awk -v axe=z -v d=90 -v x=$1 -v y=$2 -v z=$3 -f rot.awk
echo "### rotation 45 autour de z de (1,0,0)"; awk -v axe=z -v d=45 -v x=1 -v y=0 -v z=0 -f rot.awk
echo "### segment (0,0)->(5,2), y ideal en x=1,2,3"; for x in 1 2 3; do awk -v x=$x 'BEGIN{y=x*2/5; printf "x=%d y=%.2f arrondi=%d\n", x, y, int(y+0.5)}'; done
echo "### segment (0,0)->(4,2), x=1"; awk 'BEGIN{x=1; y=x*2/4; printf "x=%d y=%.2f\n", x, y}'
echo "### segment raide (0,0)->(2,5), x=1"; awk 'BEGIN{x=1; printf "x=1 y=%.2f\n", x*5/2}'
echo "### segment raide (0,0)->(2,5), y=1,2,3"; for y in 1 2 3; do awk -v y=$y 'BEGIN{x=y*2/5; printf "y=%d x=%.2f arrondi=%d\n", y, x, int(x+0.5)}'; done
echo "### couleurs, milieu rouge-bleu"; printf 'entier : 0x%06X\n' $(( (0xFF0000 + 0x0000FF) / 2 )); r=$(( (0xFF + 0x00) / 2 )); g=0; b=$(( (0x00 + 0xFF) / 2 )); printf 'par canal : 0x%02X%02X%02X\n' $r $g $b
echo "### couleurs, au quart rouge->bleu (t=0.25)"; printf 'entier : 0x%06X\n' $(( 0xFF0000 + (0x0000FF - 0xFF0000) / 4 )); printf 'par canal : 0x%02X%02X%02X\n' $(( 255 - 255 / 4 )) 0 $(( 255 / 4 ))
echo "### jetons pylone ligne 20 et 21"; cc -Wall -Wextra -Werror jetons.c -o /tmp/j && /tmp/j "$(sed -n 20p m/pylone.fdf)"$'\n' | tail -c 40 && /tmp/j "$(sed -n 21p m/pylone.fdf)"$'\n' | tail -c 40
echo "### 20-60 lignes 1 et 2"; /tmp/j "$(sed -n 1p m/20-60.fdf)"$'\n' | tail -c 30; /tmp/j "$(sed -n 2p m/20-60.fdf)"$'\n' | tail -c 30
```

Les trois boucles `for x in 1 2 3` / `for y in 1 2 3` appellent `awk` **une fois par point**, sur trois points choisis : ce n'est pas un tracé. Sortie :

```
### axes, trois formules
f=30 (1,0,0) -> (0.8660, 0.5000) longueur 1.0000 angle 30.000 deg
f=30 (0,1,0) -> (-0.8660, 0.5000) longueur 1.0000 angle 150.000 deg
f=30 (0,0,1) -> (0.0000, -1.0000) longueur 1.0000 angle -90.000 deg
f=21 (1,0,0) -> (1.0000, 0.5000) longueur 1.1180 angle 26.565 deg
f=21 (0,1,0) -> (-1.0000, 0.5000) longueur 1.1180 angle 153.435 deg
f=21 (0,0,1) -> (0.0000, -1.0000) longueur 1.0000 angle -90.000 deg
f=vrai (1,0,0) -> (0.7071, 0.4082) longueur 0.8165 angle 30.000 deg
f=vrai (0,1,0) -> (-0.7071, 0.4082) longueur 0.8165 angle 150.000 deg
f=vrai (0,0,1) -> (0.0000, -0.8165) longueur 0.8165 angle -90.000 deg
### coins de 42.fdf (19 x 11), f=30
f=30 (0,0,0) -> (0.0000, 0.0000) longueur 0.0000 angle 0.000 deg
f=30 (18,0,0) -> (15.5885, 9.0000) longueur 18.0000 angle 30.000 deg
f=30 (0,10,0) -> (-8.6603, 5.0000) longueur 10.0000 angle 150.000 deg
f=30 (18,10,0) -> (6.9282, 14.0000) longueur 15.6205 angle 63.670 deg
f=30 (2,2,10) -> (0.0000, -8.0000) longueur 8.0000 angle -90.000 deg
### point negatif
f=30 (0,0,-10) -> (0.0000, 10.0000) longueur 10.0000 angle 90.000 deg
### rotation: z 90 puis x 90
apres z : 0.0000 1.0000 0.0000
0.0000 0.0000 1.0000
### rotation: x 90 puis z 90
apres x : 1.0000 0.0000 0.0000
0.0000 1.0000 0.0000
### rotation 45 autour de z de (1,0,0)
0.7071 0.7071 0.0000
### segment (0,0)->(5,2), y ideal en x=1,2,3
x=1 y=0.40 arrondi=0
x=2 y=0.80 arrondi=1
x=3 y=1.20 arrondi=1
### segment (0,0)->(4,2), x=1
x=1 y=0.50
### segment raide (0,0)->(2,5), x=1
x=1 y=2.50
### segment raide (0,0)->(2,5), y=1,2,3
y=1 x=0.40 arrondi=0
y=2 x=0.80 arrondi=1
y=3 x=1.20 arrondi=1
### couleurs, milieu rouge-bleu
entier : 0x7F807F
par canal : 0x7F007F
### couleurs, au quart rouge->bleu (t=0.25)
entier : 0xBF4040
par canal : 0xC0003F
### jetons pylone ligne 20 et 21
 [2] [1] [0] [0] [0] [\n] : 48 morceaux
[2] [1] [0] [0] [0] [0\n] : 48 morceaux
### 20-60 lignes 1 et 2
0] [-21] [18\n] : 20 morceaux
[-55] [52] [\n] : 21 morceaux
```

### `t3.sh`

```sh
set -u
M="-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11"
CC="cc -Wall -Wextra -Werror"
Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done
$CC bornes.c -o /tmp/b $M && $CC temps.c -o /tmp/t $M && $CC souris.c -o /tmp/s $M || exit 1
echo "### bornes"; for p in "3 2" "10 0" "0 10" "41 10" "0 41" "0 100" "0 1000" "-1 0" "0 -1" "0 -1000"; do echo "-- ($p)"; /tmp/b $p; echo "exit $?"; done
echo "### bornes sous valgrind"; for p in "0 10" "0 41" "0 -1"; do echo "-- ($p)"; valgrind --leak-check=full /tmp/b $p 2>&1 | grep -E "size_line|pixel \(0|Invalid|ERROR SUMMARY|in use at exit|Process terminating"; done
echo "### temps (3 fois)"; for i in 1 2 3; do /tmp/t; done
echo "### souris"; /tmp/s > /tmp/out 2>&1 & P=$!; id=$(xdotool search --sync --name '^souris$' | head -1); xdotool mousemove --window $id 50 60; sleep 0.3; for b in 1 4 5 2 3; do xdotool click $b; sleep 0.3; done; sleep 0.5; cat /tmp/out; kill $P 2>/dev/null; wait $P 2>/dev/null; echo "exit $?"
echo "### ecran"; xdpyinfo | grep dimensions
kill $x
```

Sortie (extraits) :

```
-- (10 0)
size_line 40, pixel (10, 0) -> octet 40 (l'image en a 400)
pixel (0, 1) = 00ffffff
exit 0
-- (0 1000)
size_line 40, pixel (0, 1000) -> octet 40000 (l'image en a 400)
pixel (0, 1) = 00000000
exit 0
-- (-1 0)
size_line 40, pixel (-1, 0) -> octet -4 (l'image en a 400)
exit 139
### bornes sous valgrind
-- (0 41)
size_line 40, pixel (0, 41) -> octet 1640 (l'image en a 400)
pixel (0, 1) = 00000000
==66==     in use at exit: 0 bytes in 0 blocks
==66== ERROR SUMMARY: 0 errors from 0 contexts (suppressed: 0 from 0)
-- (0 -1)
==70== Process terminating with default action of signal 11 (SIGSEGV)
### temps (3 fois)
102400 mlx_pixel_put : 147 ms
102400 pixels dans l'image + 1 mlx_put_image_to_window : 0 ms
102400 mlx_pixel_put : 143 ms
102400 pixels dans l'image + 1 mlx_put_image_to_window : 0 ms
102400 mlx_pixel_put : 137 ms
102400 pixels dans l'image + 1 mlx_put_image_to_window : 0 ms
### souris
bouton 1 en (50, 60)
bouton 4 en (50, 60)
bouton 5 en (50, 60)
bouton 2 en (50, 60)
bouton 3 en (50, 60)
sortie propre
exit 0
### ecran
  dimensions:    1280x1024 pixels (325x260 millimeters)
```

### `t4.sh`

```sh
set -u
M="-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11"
Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done
cc -Wall -Wextra -Werror bornes.c -o /tmp/b $M || exit 1
echo "### MIT-SHM annonce par le serveur"; xdpyinfo | grep -c MIT-SHM
echo "### valgrind, au-dela de (W+32)*H*4 = 1680"; for p in "0 42" "0 100" "0 1000"; do echo "-- ($p)"; valgrind /tmp/b $p 2>&1 | grep -E "pixel \(0|Invalid|ERROR SUMMARY|SIGSEGV"; done
echo "### sans memoire partagee (Xvfb -extension MIT-SHM)"; kill $x; sleep 0.5; Xvfb :8 -screen 0 1280x1024x24 -extension MIT-SHM 2>/dev/null & x=$!; export DISPLAY=:8
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done; xdpyinfo | grep -c MIT-SHM
for p in "0 10" "0 42" "0 -1"; do echo "-- ($p)"; valgrind /tmp/b $p 2>&1 | grep -E "pixel \(0|Invalid|ERROR SUMMARY|SIGSEGV|Address .* is"; done
kill $x
```

Sortie :

```
### MIT-SHM annonce par le serveur
1
### valgrind, au-dela de (W+32)*H*4 = 1680
-- (0 42)
size_line 40, pixel (0, 42) -> octet 1680 (l'image en a 400)
pixel (0, 1) = 00000000
==24== ERROR SUMMARY: 0 errors from 0 contexts (suppressed: 0 from 0)
-- (0 100)
size_line 40, pixel (0, 100) -> octet 4000 (l'image en a 400)
pixel (0, 1) = 00000000
==30== ERROR SUMMARY: 0 errors from 0 contexts (suppressed: 0 from 0)
-- (0 1000)
size_line 40, pixel (0, 1000) -> octet 40000 (l'image en a 400)
==34== Invalid write of size 4
==34== Process terminating with default action of signal 11 (SIGSEGV)
==34== ERROR SUMMARY: 1 errors from 1 contexts (suppressed: 0 from 0)
### sans memoire partagee (Xvfb -extension MIT-SHM)
0
-- (0 10)
size_line 40, pixel (0, 10) -> octet 400 (l'image en a 400)
pixel (0, 1) = 00000000
==47== ERROR SUMMARY: 0 errors from 0 contexts (suppressed: 0 from 0)
-- (0 42)
size_line 40, pixel (0, 42) -> octet 1680 (l'image en a 400)
==53== Invalid write of size 4
==53==  Address 0x4c52190 is 0 bytes after a block of size 1,680 alloc'd
pixel (0, 1) = 00000000
==53== ERROR SUMMARY: 1 errors from 1 contexts (suppressed: 0 from 0)
-- (0 -1)
size_line 40, pixel (0, -1) -> octet -40 (l'image en a 400)
==57== Invalid write of size 4
==57==  Address 0x4c51ad8 is 24 bytes after a block of size 96 in arena "client"
pixel (0, 1) = 00000000
==57== ERROR SUMMARY: 1 errors from 1 contexts (suppressed: 0 from 0)
```

### `t5.sh`

```sh
cc -Wall -Wextra -Werror derive.c -o /tmp/d -lm && /tmp/d
# 360 pas, double : (100.000000, -0.000000)
# 360 pas, float  : (100.000496, -0.000027)
# 360 pas, int    : (98, 32)
# 1 pas de 360    : (100.000000, -0.000000)
```

### `nombre.c`

```c
/* Ce que rendent atoi et strtol (originaux de la libc) sur UN mot passé en argument.
   strtol n'est pas autorisé dans fdf : c'est une référence de comportement. */
#include <stdio.h>
#include <stdlib.h>

int	main(int argc, char **argv)
{
	char	*fin;
	long	v;
	int		i;

	i = 1;
	while (i < argc)
	{
		v = strtol(argv[i], &fin, 10);
		printf("[%s] atoi=%d strtol10=%ld reste=[%s]", argv[i], atoi(argv[i]), v, fin);
		v = strtol(argv[i], &fin, 16);
		printf(" strtol16=%ld (0x%06lX) reste=[%s]\n", v, (unsigned long)v, fin);
		i++;
	}
	return (0);
}
```

### `jetons.c`

```c
/* Découpe UNE chaîne (argv[1]) avec strtok sur le seul caractère ' ',
   comme le ferait un découpage sur l'espace, et montre chaque morceau entre crochets.
   Les \n de la chaîne sont affichés \n. */
#include <stdio.h>
#include <string.h>

int	main(int argc, char **argv)
{
	char	*m;
	char	*p;
	int		n;

	if (argc < 2)
		return (1);
	n = 0;
	m = strtok(argv[1], " ");
	while (m)
	{
		printf("[");
		p = m;
		while (*p)
		{
			if (*p == '\n')
				printf("\\n");
			else
				putchar(*p);
			p++;
		}
		printf("] ");
		n++;
		m = strtok(NULL, " ");
	}
	printf(": %d morceaux\n", n);
	return (0);
}
```

### `arrondi.c`

```c
/* Quatre façons de passer d'un double à un int, sur des valeurs passées en argument.
   cc arrondi.c -lm */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>

int	main(int argc, char **argv)
{
	double	v;
	int		i;

	printf("%6s %6s %6s %6s %6s\n", "v", "(int)", "round", "rint", "floor+.5");
	i = 1;
	while (i < argc)
	{
		v = atof(argv[i]);
		printf("%6.2f %6d %6d %6d %6d\n", v, (int)v, (int)round(v), (int)rint(v),
			(int)floor(v + 0.5));
		i++;
	}
	return (0);
}
```

### `division.c`

```c
/* Une pente dy / dx quand dx vaut 0 : en int, puis en double.
   ./d 3 0 double ; ./d 3 0 int */
#include <stdio.h>
#include <stdlib.h>

int	main(int argc, char **argv)
{
	int	dy;
	int	dx;

	if (argc < 4)
		return (1);
	dy = atoi(argv[1]);
	dx = atoi(argv[2]);
	if (argv[3][0] == 'd')
		printf("double : %d / %d = %f\n", dy, dx, (double)dy / dx);
	else
		printf("int : %d / %d = %d\n", dy, dx, dy / dx);
	return (0);
}
```

### `radians.c`

```c
/* cos et sin prennent des radians. L'angle est lu en argument (degrés).
   cc radians.c -lm */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>

int	main(int argc, char **argv)
{
	double	d;

	if (argc < 2)
		return (1);
	d = atof(argv[1]);
	printf("cos(%g) = %.4f ; cos(%g * M_PI / 180) = %.4f\n", d, cos(d), d, cos(d * M_PI / 180));
	printf("sin(%g) = %.4f ; sin(%g * M_PI / 180) = %.4f\n", d, sin(d), d, sin(d * M_PI / 180));
	return (0);
}
```

### `point.awk`

```awk
# Projette UN point (x, y, z) passé par -v, selon la formule choisie par -v f=.
#   f=30  : X = (x - y) cos 30°, Y = (x + y) sin 30° - z      (axe des y écran vers le bas)
#   f=21  : X = x - y,          Y = (x + y) / 2 - z           (« 2:1 » du pixel art)
#   f=vrai: rotation de 45° autour de z, puis inclinaison de a = asin(tan 30°) vers l'observateur ;
#           X = x1, Y = y1 sin a - z cos a (on ne garde que deux coordonnées : projection orthogonale)
BEGIN {
	pi = atan2(0, -1); c = cos(pi / 6); s = sin(pi / 6)
	if (f == "30") { X = (x - y) * c; Y = (x + y) * s - z }
	else if (f == "21") { X = x - y; Y = (x + y) / 2 - z }
	else {
		b = pi / 4; t = s / c; a = atan2(t, sqrt(1 - t * t))
		x1 = x * cos(b) - y * sin(b); y1 = x * sin(b) + y * cos(b); z1 = z
		X = x1; Y = y1 * sin(a) - z1 * cos(a)
	}
	printf "f=%s (%g,%g,%g) -> (%.4f, %.4f) longueur %.4f angle %.3f deg\n", f, x, y, z, X, Y, sqrt(X*X+Y*Y), atan2(Y, X) * 180 / pi
}
```

### `rot.awk`

```awk
# Tourne UN point (x, y, z) de d degrés autour d'un axe (-v axe=x|y|z), puis affiche le résultat.
BEGIN {
	pi = atan2(0, -1); r = d * pi / 180; c = cos(r); s = sin(r)
	if (axe == "z") { X = x * c - y * s; Y = x * s + y * c; Z = z }
	else if (axe == "x") { X = x; Y = y * c - z * s; Z = y * s + z * c }
	else { X = x * c + z * s; Y = y; Z = -x * s + z * c }
	printf "%.4f %.4f %.4f\n", X + 0, Y + 0, Z + 0
}
```

### `bornes.c`

```c
/* Une image de 10 x 10. On écrit UN pixel blanc au point (x, y) donné en argument,
   sans vérifier qu'il est dans l'image, puis on relit le pixel (0, 1).
   ./b x y   (Xvfb lancé, DISPLAY réglé) */
#include <stdio.h>
#include <stdlib.h>
#include <mlx.h>

int	main(int argc, char **argv)
{
	void	*mlx;
	void	*img;
	char	*p;
	int		v[3];
	long	o;

	if (argc < 3)
		return (1);
	mlx = mlx_init();
	if (mlx == NULL)
		return (1);
	img = mlx_new_image(mlx, 10, 10);
	p = mlx_get_data_addr(img, &v[0], &v[1], &v[2]);
	o = (long)atoi(argv[2]) * v[1] + (long)atoi(argv[1]) * (v[0] / 8);
	printf("size_line %d, pixel (%s, %s) -> octet %ld (l'image en a %d)\n",
		v[1], argv[1], argv[2], o, v[1] * 10);
	fflush(stdout);
	*(unsigned int *)(p + o) = 0x00FFFFFF;
	printf("pixel (0, 1) = %08x\n", *(unsigned int *)(p + v[1]));
	mlx_destroy_image(mlx, img);
	mlx_destroy_display(mlx);
	free(mlx);
	return (0);
}
```

### `temps.c`

```c
/* Durée d'un carré de 320 x 320 pixels (102 400) : avec mlx_pixel_put, puis écrit dans
   une image envoyée une fois. gettimeofday est autorisé par le sujet. */
#include <stdio.h>
#include <stdlib.h>
#include <sys/time.h>
#include <mlx.h>

static long	ms(void)
{
	struct timeval	t;

	gettimeofday(&t, NULL);
	return (t.tv_sec * 1000 + t.tv_usec / 1000);
}

int	main(void)
{
	void	*mlx;
	void	*win;
	void	*img;
	char	*p;
	int		v[3];
	int		i;
	long	t;

	mlx = mlx_init();
	if (mlx == NULL)
		return (1);
	win = mlx_new_window(mlx, 320, 320, "temps");
	img = mlx_new_image(mlx, 320, 320);
	p = mlx_get_data_addr(img, &v[0], &v[1], &v[2]);
	t = ms();
	i = -1;
	while (++i < 320 * 320)
		mlx_pixel_put(mlx, win, i % 320, i / 320, 0xFF0000);
	printf("102400 mlx_pixel_put : %ld ms\n", ms() - t);
	t = ms();
	i = -1;
	while (++i < 320 * 320)
		*(unsigned int *)(p + (i / 320) * v[1] + (i % 320) * 4) = 0x0000FF;
	mlx_put_image_to_window(mlx, win, img, 0, 0);
	printf("102400 pixels dans l'image + 1 mlx_put_image_to_window : %ld ms\n", ms() - t);
	mlx_destroy_image(mlx, img);
	mlx_destroy_window(mlx, win);
	mlx_destroy_display(mlx);
	free(mlx);
	return (0);
}
```

### `souris.c`

```c
/* Quel numéro de bouton reçoit un hook de souris ? Affiche bouton, x, y.
   Sort au clic droit (bouton 3) par mlx_loop_end. Preuve de banc (xdotool). */
#include <stdio.h>
#include <stdlib.h>
#include <mlx.h>

static int	clic(int bouton, int x, int y, void *mlx)
{
	printf("bouton %d en (%d, %d)\n", bouton, x, y);
	fflush(stdout);
	if (bouton == 3)
		mlx_loop_end(mlx);
	return (0);
}

int	main(void)
{
	void	*mlx;
	void	*win;

	mlx = mlx_init();
	if (mlx == NULL)
		return (1);
	win = mlx_new_window(mlx, 200, 200, "souris");
	mlx_mouse_hook(win, clic, mlx);
	mlx_loop(mlx);
	mlx_destroy_window(mlx, win);
	mlx_destroy_display(mlx);
	free(mlx);
	printf("sortie propre\n");
	return (0);
}
```

### `derive.c`

```c
/* UN point (100, 0) tourné 360 fois de 1 degré autour de l'origine, en ré-utilisant
   à chaque fois le résultat précédent : en double, en float, et arrondi à l'entier
   à chaque pas. Puis le même point tourné une seule fois de 360 degrés.
   cc derive.c -lm */
#include <stdio.h>
#include <math.h>

int	main(void)
{
	double	d[2];
	float	f[2];
	int		e[2];
	double	t;
	int		i;

	d[0] = 100; d[1] = 0; f[0] = 100; f[1] = 0; e[0] = 100; e[1] = 0;
	i = 0;
	while (i++ < 360)
	{
		t = d[0]; d[0] = t * cos(M_PI / 180) - d[1] * sin(M_PI / 180);
		d[1] = t * sin(M_PI / 180) + d[1] * cos(M_PI / 180);
		t = f[0]; f[0] = (float)t * cosf(M_PI / 180) - f[1] * sinf(M_PI / 180);
		f[1] = (float)t * sinf(M_PI / 180) + f[1] * cosf(M_PI / 180);
		t = e[0]; e[0] = (int)round(t * cos(M_PI / 180) - e[1] * sin(M_PI / 180));
		e[1] = (int)round(t * sin(M_PI / 180) + e[1] * cos(M_PI / 180));
	}
	printf("360 pas, double : (%.6f, %.6f)\n", d[0], d[1]);
	printf("360 pas, float  : (%.6f, %.6f)\n", f[0], f[1]);
	printf("360 pas, int    : (%d, %d)\n", e[0], e[1]);
	printf("1 pas de 360    : (%.6f, %.6f)\n", 100 * cos(2 * M_PI), 100 * sin(2 * M_PI));
	return (0);
}
```

`derive.c` n'est pas à la Norme (plusieurs instructions par ligne) : c'est un instrument de banc, pas un exemple.
