# fract-ol : carte pédagogique (matière pour Horizon)

> Règle de cette carte (« règle anti-corrigé ») : on explique les mécanismes, on montre la **formule mathématique** (z → z² + c, le module, le changement de repère), et on fait **calculer à la main** quelques itérations pour deux ou trois points. Un petit script `awk` qui calcule l'orbite d'**un seul point**, sans test d'arrêt, sert de vérification au banc. On ne donne **jamais** une fonction qui calcule une fractale sur une image, ni la boucle « pixel → nombre complexe → itérations → couleur » assemblée, ni la formule du zoom qui suit la souris (on en donne la **contrainte**, pas l'équation), ni le code qui convertit une chaîne en `double`. La MiniLibX se montre sur des programmes jouets (une fenêtre qui affiche ce que reçoit un hook de souris, un carré gris) ; tout ce que so_long explique déjà (fenêtre, images, `size_line`, couleurs `0xRRGGBB`, touches, croix, fermeture, valgrind) est **renvoyé** vers ses pages, pas répété.
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet **v5.0** fourni par l'auteur (version de l'intra).
> - **[fiche]** : lu dans la capture publique de la feuille de correction (EXIF du 2022-12-23, voir 2.1).
> - **[man]** : lu dans une man page (manpages 5.10-1ubuntu1 d'Ubuntu 22.04, extraites au banc ; `math(3)` de macOS pour ce que cite le sujet), dans `mlx.h` ou dans les man pages de la MiniLibX.
> - **[source]** : lu dans le code source de la MiniLibX : Linux au commit `f07d00f` (banc) et archive `minilibx-linux.tgz` de l'intra (commit `7dc53a4`) ; macOS dans les archives `minilibx_opengl_20191021` et `minilibx_mms_20191025_beta` de l'intra.
> - **[lu]** : lu dans une ressource publique citée en §3.
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous.
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-11-07.
>
> **Banc de test** : le banc de so_long, **partagé**, sans paquet ajouté (pas de `scripts/verifier-docs-fract-ol.Dockerfile`).
> - **amd64 + X11** : image `horizon-docs-verif-so_long:22.04-amd64` (Dockerfile `scripts/verifier-docs-so_long.Dockerfile` de la branche `concepts-so_long`) : Ubuntu 22.04, gcc **11.4.0**, valgrind 3.18.1, **mawk 1.3.4** (le seul `awk` de l'image ; ni `bc` ni `python3`), Xvfb, `xdotool`, MiniLibX Linux au commit **`f07d00f`** dans `/opt/minilibx-linux`. Lancée avec `--platform linux/amd64 --init` sur un Mac à puce Apple, donc **émulée par Rosetta**.
> - **arm64** : image `horizon-libft-verif:22.04`, native, pour un seul point : la taille de `long double`.
> - **macOS** : l'hôte, macOS **26.3.1**, Apple clang **17.0.0**, pour `long double`, `-lm` et `strtod`. La MiniLibX macOS n'est **ni compilée ni lancée** : tout ce qui la concerne est [source] ou [à vérifier].
> - **norminette 3.3.60** (PyPI, lancée par `uvx` sur l'hôte) pour un seul point : une déclaration `double complex`.
>
> **Ce que le banc sait faire** [testé] : compiler avec `-lmlx -lXext -lX11 -lm`, ouvrir une fenêtre, recevoir de vrais clics et de vrais crans de molette envoyés par `xdotool` (XTest), lire `mlx_mouse_get_pos`, mesurer un temps avec `gettimeofday`. Une commande de page non graphique (`awk` sur un point) prend **0,5 s** ; une page graphique de so_long prend 1,3 à 1,6 s (carte so_long). Loin des 20 s.
>
> **Ce qu'il ne sait pas faire** : ni écran, ni gestionnaire de fenêtres, ni œil. On ne voit pas l'image d'une fractale, et cette carte n'en dessine aucune (règle ci-dessus). Les essais à la souris passent par `xdotool` et des `sleep` : **preuve au banc**, pas de `verif` de page (le brief exclut l'interaction et les durées exactes), comme les touches de so_long (so_long §5.B.8).
>
> Lancement : `./run.sh tN.sh` (Annexe A).

---

## 1. Sujet

### 1.0 Version de l'intra : 5.0 (PDF fourni par l'auteur) [sujet]

Le PDF fait **14 pages** (13 numérotées ; `pdfinfo` : créé le 2026-01-07). Titre « fract'ol », sous-titre « Computer Graphics Fractals », « Version: 5.0 ». Résumé : « This project involves creating graphically beautiful fractals. »

| Chapitre | Titre | Page |
|---|---|---|
| I | Foreword (la fracturation hydraulique : « This project is not called fract'oil ») | 2 |
| II | Introduction (Mandelbrot, 1974, *fractus*) | 3 |
| III | Objectives | 4 |
| IV | Common Instructions | 5 |
| V | AI Instructions | 7 |
| VI | Mandatory part (VI.1 Rendering, VI.2 Graphic management) | 9 |
| VII | Readme Requirements | 11 |
| VIII | Bonus part | 12 |
| IX | Submission and peer-evaluation | 13 |

Chapitre III, ce que le projet doit apprendre : « become familiar with the MiniLibX library, discover or use the mathematical concept of complex numbers, explore computer graphics optimization, and practice event handling. » [sujet]. Ce sont les quatre fils de la carte : MiniLibX (renvoi so_long), nombres complexes (concepts 3 à 5), optimisation (concepts 6, 7, 9), événements (concept 8).

**Ce qui change par rapport à so_long v5.0 (à dire en tête de la Vue d'ensemble)** [sujet ; déduit] :
- **Pas de fichier à lire** : l'entrée, ce sont les **arguments** de la ligne de commande. `open`, `read`, `close` sont autorisés mais n'ont pas d'usage évident.
- **La bibliothèque mathématique** est autorisée en entier (`-lm`, « man 3 math »), et **`gettimeofday()`** aussi.
- La **souris** entre en jeu (molette obligatoire), le clavier se réduit à ESC dans la partie obligatoire.
- Tout le reste de la MiniLibX (fenêtre, images obligatoires, ESC, croix, fermeture propre, fenêtre « smooth ») est **le même contrat** que so_long : renvoi.

### 1.1 Versions publiques et écarts

- **Copie publique v3** : dépôt `ARuzgar/42-Subjects`, `Cursus/fract-ol/en.subject.pdf` (11 pages, PDF créé le 2023-08-30, dépôt mis à jour le 2023-11-07), avec les archives MiniLibX de l'intra dans `Extras/`. Je n'ai pas trouvé de v4.
- **Écarts v3 → v5.0** [lu ; sujet] :
  - `gettimeofday()` **ajouté** aux fonctions autorisées (absent en v3) ;
  - chapitres **« AI Instructions »** et **« Readme Requirements »** ajoutés ;
  - paragraphe de **modification en soutenance** ajouté au chapitre « Submission and peer-evaluation » ;
  - règles communes : « Additionally, your Makefile must not perform unnecessary relinking. » ajouté ;
  - reformulations sans changement de fond : « The mouse wheel zooms in and out, almost infinitely (within the limits of the computer) » devient « The mouse wheel allows zooming in and out almost infinitely (within the computer's limits) » ; « It's even better if you hack away on psychedelic effects » devient « Experimenting with psychedelic effects is encouraged » ; « ft_printf and any equivalent YOU coded » devient « ft_printf or any equivalent YOU coded ».
- Les règles de rendu, de fenêtre et le bonus sont **les mêmes** dans les deux versions [lu].

### 1.2 Partie obligatoire (v5.0) [sujet]

**Tableau de rendu** (mot pour mot) :

| | |
|---|---|
| Program Name | `fractol` |
| Files to Submit | `Makefile, *.h, *.c` |
| Makefile | `NAME, all, clean, fclean, re` |
| Arguments | « The type of fractal to display and any other option available » |
| External Function | « open, close, read, write, malloc, free, perror, strerror, exit. » ; « All functions of the math library (-lm compiler option, man 3 math). » ; « All functions of the MiniLibX library. » ; « gettimeofday() » ; « ft_printf or any equivalent YOU coded. » |
| Libft authorized | Yes |
| Description | « This project is about creating a small fractal exploration program. First, you need to understand what a fractal is. » |

Règles (liste exacte) :
- « You must use the MiniLibX library. Either the version available on the school machines, or installing it using its sources. »
- « You have to turn in a Makefile which will compile your source files. It must not relink. »
- « Global variables are forbidden. »

**VI.1 Rendering** :
- « Your program must offer the Julia set and the Mandelbrot set. »
- « The mouse wheel allows zooming in and out almost infinitely (within the computer's limits). This is the very principle of fractals. »
- « You must be able to create different Julia sets by passing different parameters to the program. »
- « A parameter is passed on the command line to define what type of fractal will be displayed in a window. » ; « You can handle more parameters to use them as rendering options. » ; « If no parameter is provided, or if the parameter is invalid, the program displays a list of available parameters and exits properly. »
- « You must use at least a few colors to reveal the depth of each fractal. Experimenting with psychedelic effects is encouraged. »

**VI.2 Graphic management** :
- « Your program has to display the image in a window. »
- « Window management must remain smooth (e.g., switching to another window, minimizing, etc.). »
- « Pressing ESC must close the window and quit the program in a clean way. »
- « Clicking on the cross on the window's frame must close the window and quit the program in a clean way. »
- « The use of the images of the MiniLibX library is mandatory. »

**Ce que le sujet ne dit pas** (important pour ne rien lui attribuer) [sujet ; relu en entier] :
- **Le zoom n'est pas dit « centré »**. Le sujet dit seulement que la molette zoome ; c'est le **bonus** (« The zoom follows the actual mouse position ») et la fiche (« not only at the center of the image ») qui font comprendre qu'un zoom vers le centre de l'image suffit pour l'obligatoire [déduit]. Le brief de cette carte disait « zoom à la molette centré » : c'est une lecture, pas le texte.
- Ni la **taille** de la fenêtre, ni le **nombre d'itérations**, ni la **zone** du plan à afficher au départ, ni le **sens** de la molette (quel cran zoome).
- Ni le **format** des paramètres de Julia (deux nombres ? lesquels ? combien de décimales ? notation `1e-3` ?), ni le nom des fractales sur la ligne de commande (`mandelbrot`, `Mandelbrot`, `m`, `1` ?), ni ce qu'est un paramètre « invalide » (trop d'arguments ? nombre mal écrit ? valeur hors de [-2, 2] ?).
- Ni **où** afficher la liste des paramètres (stdout ou stderr), ni le **code de sortie** de « exits properly ».
- Ni la **palette** : « at least a few colors to reveal the depth ».
- Rien sur `complex.h` (voir 1.3).

### 1.3 Fonctions externes autorisées [sujet ; déduit]

- `open, close, read, write, malloc, free, perror, strerror, exit`, la libm entière, la MiniLibX entière, `gettimeofday`, la libft, un `ft_printf` à soi.
- **`atof`, `strtod`, `sscanf` ne sont pas autorisés** : ce ne sont pas des fonctions de la libm mais de la libc (`<stdlib.h>`, `<stdio.h>`) [man strtod(3), atof(3) : « #include <stdlib.h> »]. Convertir `"0.285"` en `double` est donc à écrire soi-même (concept 2). **`printf` non plus** : seulement « ft_printf or any equivalent YOU coded ». Les programmes du banc utilisent `printf` et `strtod` pour **observer**, pas comme modèles.
- **« man 3 math »** : cette page existe sur **macOS** (« math – mathematical library functions ») ; elle **n'existe pas** dans les man pages Ubuntu 22.04 (paquets `manpages` et `manpages-dev` 5.10 : ni `math.3` ni `math.7` ; il y a `complex.7` et `math_error.7`) [testé : `dpkg -c`]. Sur Linux, on lit `man 7 complex` et la page de chaque fonction.
- **`complex.h`** : le sujet ne l'interdit pas. Les fonctions `cabs`, `creal`, `cimag`… sont dans la **libm** de la glibc (`cabs` demande `-lm` : `undefined reference to 'cabs'` sans) [testé]. Les opérateurs `+`, `*` sur un `double complex` sont du **langage** (C99), pas des fonctions ; gcc compile le produit en un appel à **`__muldc3`**, une fonction de la bibliothèque du compilateur (libgcc), liée dans l'exécutable (`t __muldc3` dans `nm`, aussi en `-O2`) [testé]. norminette 3.3.60 accepte la déclaration `double complex a;` [testé]. Lecture prudente : autorisé à la lettre, mais l'étudiant doit savoir dire ce que fait `*` sur deux complexes ; Horizon fait calculer avec deux `double` (concept 3) et laisse le choix (§5.B.3).
- **`-lm`** : sous Linux, `sqrt` et `log` sur une valeur lue à l'exécution donnent `undefined reference to 'log'`, `'sqrt'` **sans `-lm`**, et aussi avec `-lm` placé **avant** le `.c` ; sur macOS, aucun `-lm` n'est nécessaire (la libm est dans la libSystem) [testé]. Un Makefile écrit sur Mac peut donc ne pas lier au cluster [déduit].

### 1.4 Bonus (chapitre VIII) [sujet]

« Typically, you would be encouraged to develop your own original additional features; however, more interesting graphic projects await you in the future. Don't spend too much time on this assignment! » Liste exacte :
- « One more different fractal (more than a hundred different types of fractals are referenced online). »
- « The zoom follows the actual mouse position. »
- « In addition to zooming, allow moving the view using the arrow keys. »
- « Make the color range shift. »

Encadré : bonus évalué seulement si l'obligatoire est « PERFECT ». Règles communes : fichiers `_bonus.{c/h}` « unless the subject specifies otherwise », règle `bonus` dans le Makefile.

### 1.5 Chapitres V, VII, IX [sujet]

- **V « AI Instructions »** : le texte commun (même texte que so_long v5.0) ; rien de propre à fract-ol.
- **VII « Readme Requirements »** : `README.md` à la racine ; première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec l'usage de l'IA). « Any required additions will be explicitly listed below. » : **aucun ajout** n'est listé pour fract-ol.
- **IX « Submission and peer-evaluation »** : « As these assignments are not verified by a program, feel free to organize your files as you wish » ; paragraphe sur la **modification en soutenance** (« a minor behavior change, a few lines of code to write or rewrite, or an easy-to-add feature », « feasible within a few minutes », « if it is mentioned in the evaluation guidelines »).

### 1.6 Règles communes (chapitre IV) qui comptent pour fract-ol [sujet]

- Norm, bonus compris ; une erreur de norme = 0.
- Pas de crash « except for undefined behavior » ; « Memory leaks will not be tolerated ».
- Makefile : `-Wall -Wextra -Werror`, `cc`, pas de relink, règles `$(NAME)`, `all`, `clean`, `fclean`, `re` ; libft copiée dans un dossier `libft` et compilée par son Makefile. Le relink à cause d'une règle `.PHONY` qui recompile la MiniLibX : carte so_long §2.3.

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, dossier `Cursus/Fract-ol` (<https://github.com/wormav/42_eval/tree/main/Cursus/Fract-ol>). Une **capture d'écran** (`img/all.jpg`, 540 × 6996) de l'intra, en anglais, datée par ses métadonnées EXIF du **2022-12-23** ; le dépôt Git affiché est sur `vogsphere.42lausanne.ch`. Plus une transcription `index.html`. Ajoutées le 2025-01-30 (commit unique). Elle précède la v3 (2023-08) et la v5.0. J'ai relu la capture en entier, par morceaux de 1000 pixels.

**La transcription diffère de la capture sur un point** [lu] : elle ajoute le flag « Can't support / explain code », **absent** de la capture. Le reste concorde. La carte cite la capture.

Contenu de la capture [fiche] :
- **Introduction, Guidelines** : les règles habituelles ; fuites vérifiées avec « leaks, valgrind, or e_fence ».
- **Attachments** : `subject.pdf`, `minilibx_mms_beta.tgz`, `minilibx-linux.tgz`, `minilibx_opengl.tgz` (mêmes archives que so_long ; voir 2.3 pour la version de l'archive Linux).
- **Preliminary tests** : « Search for Julia and Mandelbrot sets on Wikipedia, or watch the e-learning videos, to have an idea of what the rendering must look like. » ; « Minimal requirements » (Yes/No) : dépôt non vide, Norminette, pas de triche, « No forbidden function/library », « There is no global variable », compile avec les options, nom de l'exécutable, pas de crash, « No memory leaks ».
- **Partie obligatoire**, blocs Yes/No :
  - « Graphic management » : « When the program runs, there is at least a graphic window open. » ; « Pressing the key ESC exits the program properly (no leaks). » ; « There is a visual change when using the mouse wheel (even if wrong, this part is about checking the event management only). » ;
  - « Julia » : « Does it looks like it should? » ; « Is it possible to zoom in and out and the basic pattern repeats? » ; « Search for some different Julia sets. You should be able to recreate them by passing different parameters to the program. » ; « Are there colors to represent the depth of the fractal? » ;
  - « Mandelbrot » : les mêmes questions, et « Compare the result with some reference pictures: they all look alike, you can't miss them. » ;
  - « Parameters management » : « Is the parameter's management implemented according to the subject? Are wrong parameters correctly handled? (Some optional parameters could be handled, for example for the bonus part.) » ;
  - « MiniLibX images » : « check whether the student uses the images from the MLX to draw the image instead of putting pixels one by one. ;) ».
- **Bonus** : « Zoom follows the mouse » (« The zoom works where the mouse is and not only at the center of the image. ») ; « Arrows » (« It should also work with the zoom: if an arrow is pressed, the view should move if the user didn't zoom in or out, but also if they did. ») ; « Colors » (« Either you say Ouhaaa because it's very beautiful. Either you say Ouhaaa because it's insanely psychedelic. Either you say Ouhaaa because the colors change. ») ; « A third fractal » (« Working, nice, and that is actually a fractal different than the two mandatory ones. »).
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Invalid compilation, Norme, Cheat, Crash, Concerning situation, Leaks, Forbidden function.

Conséquences [déduit] :
- La fiche ne teste **pas la croix** (seulement ESC) alors que le sujet l'exige ; un correcteur qui a lu le sujet la testera. Elle ne teste pas non plus la fenêtre masquée ou minimisée (« smooth »).
- « Search for some different Julia sets. You should be able to recreate them » : le correcteur va chercher des valeurs de `c` sur Internet (Wikipedia en liste une douzaine, 2.3) et les taper. Un format d'arguments qui n'accepte que des entiers ou une seule décimale échoue à ce test.
- « Are wrong parameters correctly handled? » sans dire lesquels : chaque étudiant fixe sa règle et doit la défendre (§5.B.1).
- « even if wrong » : pour la case « Graphic management », un changement visible suffit ; le zoom juste est jugé dans les cases Julia et Mandelbrot (« zoom in and out and the basic pattern repeats »).
- « Arrows […] also if they did » : un déplacement d'une quantité fixe dans le plan complexe devient énorme après un zoom, invisible avant un dézoom. La fiche demande que les flèches restent utilisables à **tout** niveau de zoom [déduit].
- La fiche (2022) précède la v5.0 : rien sur le README, l'IA ni la modification en soutenance [à vérifier sur la fiche actuelle].

### 2.2 Testers publics

**Aucun tester** trouvé : le sujet le dit (« these assignments are not verified by a program ») ; les recherches GitHub « fractol tester » et « fract-ol tester » ne rendent rien (2026-11-07). Les dépôts « fractol » les plus étoilés (`pbondoer/42-fractol`, `mcombeau/fract-ol`…) sont des **rendus d'étudiants** : écartés (3.2). Conséquence : l'étudiant teste à l'œil, contre des images de référence, et avec valgrind (carte so_long) [déduit].

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes sur la MiniLibX, gcc, `awk`, `strtod`, les `double` et valgrind sont **[testé]** (Annexe A, banc amd64 sauf mention). Les lignes sur fract-ol décrivent ce qu'attendent le sujet ou la fiche.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| Molette : quel bouton ? | `mlx_mouse_hook` reçoit **4** pour un cran vers le haut, **5** vers le bas ; **6** et **7** pour la molette horizontale (gauche, droite) ; **1** pour le clic gauche. Chaque cran est un **clic** complet : avec un hook sur `ButtonRelease` (5, `1L<<3`), chaque cran donne `ButtonPress` **puis** `ButtonRelease` du même bouton | Sous X11, la molette n'est pas un axe : ce sont des boutons 4 à 7 [testé avec `xdotool click 4…7`]. Un hook qui zoome à chaque événement reçu sans regarder le bouton zoome deux fois par cran s'il écoute aussi le relâchement, et zoome sur un clic gauche [déduit]. Le **sens** (4 = zoom avant ?) n'est pas fixé par le sujet ; le « défilement naturel » d'un bureau inverse 4 et 5 [à vérifier sur un poste 42]. |
| Coordonnées reçues | `xdotool mousemove --window id 100 50` puis un cran : `bouton 4, x 100, y 50` ; après `300 250` : `x 300, y 250` | Origine en **haut à gauche** de la fenêtre, `y` vers le **bas**, comme les pixels (man `mlx_pixel_put.3`). L'axe imaginaire, lui, monte : le changement de repère doit **retourner** `y` (concept 5) [déduit]. |
| `mlx_hook(win, 4, 0, f, p)` (masque 0) | **Rien** : quatre crans et un clic envoyés, aucune ligne ; avec le masque `1L<<2` (`ButtonPressMask`), les sept événements arrivent, comme avec `mlx_mouse_hook` | Même cause que les touches de so_long : la MiniLibX Linux recalcule le masque d'événements de la fenêtre au début de `mlx_loop` à partir des masques des hooks [source : `mlx_int_set_win_event_mask.c`], bien que `mlx_new_window` ait d'abord demandé `ButtonPressMask` [source : `mlx_new_window.c`]. Recopier « masque 0 » de 42docs (écrit pour macOS) rend la molette **muette** sous Linux. |
| `mlx_mouse_get_pos` | Dans le hook du clic à `(300, 250)` : `mlx_mouse_get_pos : x 300, y 250` | Prototype Linux `mlx_mouse_get_pos(mlx, win, &x, &y)` ; macOS (opengl et mms) `mlx_mouse_get_pos(win, &x, &y)` [source]. Un appel copié d'un projet Mac ne compile pas sous Linux. Inutile pour le zoom : le hook reçoit déjà `x` et `y` [déduit]. |
| Prototype du hook de souris | `int f(int, int, int, t_app *)` passé à `mlx_mouse_hook` : **erreur** `incompatible pointer type` avec le `mlx.h` du banc (`f07d00f`) ; **compile** avec le `mlx.h` de l'archive de l'intra (`7dc53a4`) | Le `mlx.h` récent déclare `int (*)(int button, int x, int y, void *param)` ; celui de l'archive de l'intra déclare `int (*)()` pour `mlx_mouse_hook`, `mlx_key_hook` et `mlx_expose_hook` [source ; testé]. Le même code compile au cluster (si c'est l'archive) et casse sur un poste qui a cloné le dépôt GitHub. Écrire `void *param` marche partout. **Ceci nuance la carte so_long** (§5.A.10). |
| macOS : molette et `y` | opengl et mms rendent 4/5 (vertical) et 6/7 (horizontal) au-delà d'un seuil de 0,2 ; **opengl** retourne `y` (`size_y - 1 - y`), **mms** passe `locationInWindow` tel quel | [source : `mlx_new_window.m`, `mlx_window.swift`]. Dans le repère de Cocoa, l'origine est en bas à gauche : sous mms, le `y` reçu à la molette serait compté depuis le bas [déduit ; à vérifier, non lancé]. |
| Itération : un point qui s'échappe | c = 1 (Mandelbrot, z₀ = 0) : 0, 1, 2, 5, 26, 677, 458 330 | |z| dépasse 2 à z₃ = 5 ; ensuite la suite explose. « if that absolute value exceeds 2, the sequence will escape to infinity » [lu, Wikipedia]. |
| Un point qui reste | c = -1 : 0, -1, 0, -1… ; c = i : 0, i, -1+i, -i, -1+i, -i… (|z| ≤ 1,414) ; c = 0 : toujours 0 | Bornés, donc dans l'ensemble de Mandelbrot. Aucun nombre d'itérations ne le « prouve » : on s'arrête à un maximum [déduit]. |
| Bord : |z| = 2 exactement | c = -2 : 0, -2, 2, 2, 2… | |z| vaut 2 pour toujours sans le **dépasser** : -2 est dans l'ensemble (« The intersection of M with the real axis is the interval [−2, 1/4] » [lu]). Un test `>= 2` le classe dehors, `> 2` dedans [déduit]. Sur une image, un seul point : ça ne se voit pas, mais c'est une bonne question de soutenance. |
| Le nombre d'itérations change l'image | c = 0,26 : |z| dépasse 2 à **z₃₀** ; c = 0,251 : à **z₉₇** ; c = 0,2501 : à **z₃₁₂** ; c = 0,25 : jamais en 400 | Avec un maximum de 20, 0,26 est classé « dedans » ; avec 50, « dehors ». Plus on zoome près du bord, plus il faut d'itérations pour voir la frontière [déduit]. C'est un réglage, pas une constante du sujet. |
| Julia : même formule, autre départ | c = -1 fixé : z₀ = 1,5 → 1,25, 0,5625, -0,68, -0,53, -0,72 (reste) ; z₀ = 1,7 → 1,89, 2,57 (dépasse 2 à z₂), 5,6, 30,5 | Mandelbrot : `c` = le point, `z₀` = 0 ; Julia : `c` = le paramètre, `z₀` = le point [lu ; déduit]. C'est la seule différence de calcul entre les deux obligatoires. |
| Valeurs de Julia « connues » | Wikipedia (« Julia set », galerie) : -0,4+0,6i, 0,285+0i, 0,285+0,01i, 0,45+0,1428i, -0,70176-0,3842i, -0,835-0,2321i, -0,8+0,156i, -0,7269+0,1889i, -0,8i, 0,35+0,35i, 0,4+0,4i | [lu]. Ce sont celles qu'un correcteur tapera (2.1) : quatre ou cinq décimales, signes négatifs, partie réelle nulle. |
| Pixel → complexe : y à l'envers | Fenêtre 800 × 600, zone [-2, 1] × [-1,2, 1,2] : pixel (0, 0) → -2 + 1,2i ; (400, 300) → -0,5 + 0i ; le bord bas (y = 600, sous la dernière ligne 599) → -2 - 1,2i | La ligne 0 de l'écran est en **haut** ; la partie imaginaire la plus grande aussi. Oublier de retourner donne une image renversée, invisible sur Mandelbrot (symétrique par rapport à l'axe réel) mais pas sur une Julia comme -0,8+0,156i [déduit]. |
| Le dernier pixel | Même fenêtre : pixel (799, 599) → 0,99625 - 1,196i, pas 1 - 1,2i | Diviser par la largeur ou par la largeur - 1 décale d'un pixel. Ni l'un ni l'autre n'est faux ; il faut savoir lequel on a choisi [déduit]. |
| Rapport largeur / hauteur | 800 × 800 avec la même zone [-2, 1] × [-1,2, 1,2] : un pixel vaut **0,00375** en largeur et **0,003** en hauteur | Les pixels ne sont plus carrés dans le plan : l'image est **étirée**. Un cercle de |z| = 2 serait une ellipse [déduit]. |
| Division entière | `int x = 400, w = 800;` : `x / w` = **0**, `(double)x / w` = 0,5 | Les coordonnées des hooks sont des `int`. Une division entière dans le changement de repère écrase toute l'image sur un point [N1570 6.5.5 ; testé]. |
| Précision des `double` | `DBL_EPSILON` 2,22e-16, `DBL_DIG` 15 ; `0.1` vaut en réalité 0,10000000000000000555 ; `0.1 + 0.2 == 0.3` est **faux** (0,30000000000000004) ; l'écart entre -0,75 et le `double` suivant : 1,11e-16 | « Within the computer's limits » [sujet] : un `double` n'a que 53 bits de mantisse (IEEE 754) ; le pas entre deux nombres représentables grandit avec la valeur [lu ; testé]. |
| Limite du zoom | Partant d'une largeur de 3 sur 800 pixels (pas 0,00375), `x + pas == x` pour x = -0,75 après **46** divisions par 2 du pas (pas 5,3e-17) | Vers un zoom de 2⁴⁵ ≈ 3,5 × 10¹³, deux pixels voisins tombent sur le **même** `double` : l'image devient des **blocs**, puis ne change plus [testé ; déduit]. C'est le « almost infinitely » du sujet. Le même calcul en `float` (`FLT_EPSILON` 1,19e-7) s'arrête après **17** divisions [testé : `flottant.c`]. |
| `long double` | amd64 : 16 octets, `LDBL_EPSILON` 1,08e-19, `LDBL_DIG` 18 (80 bits x87) ; arm64 Linux : 16 octets, `LDBL_DIG` **33** (128 bits, en logiciel) ; macOS arm64 : **8 octets**, identique à `double` | Passer en `long double` repousse la limite de quelques puissances de 10 sur le cluster, pas du tout sur un Mac à puce Apple [testé, trois plateformes ; la page math(3) de macOS le dit pour les processeurs ARM d'iOS : « On iOS devices using ARM processors, long double is mapped to double »]. Et c'est plus lent [à vérifier, non mesuré]. |
| Convertir un argument : ce que fait l'original | `strtod` : `"0.285"` → 0,28499999999999998 ; `"1e3"` → 1000 ; `"abc"` → 0, reste `abc` ; `"0.1.2"` → 0,1, reste `.2` ; `"."` → 0, reste `.` ; `""` → 0 ; `"1,5"` → 1, reste `,5` ; `" 0.5"`, `"+.5"` → 0,5 ; `"nan"`, `"inf"`, `"0x1p-2"` acceptés | `atof` rend la même valeur **sans dire** qu'il s'est arrêté : `"abc"` et `"0"` donnent tous deux 0 [testé]. C'est la question du concept 2 : qu'appelle-t-on un nombre **invalide** ? `"1,5"` (virgule française) est un piège réel pour un correcteur francophone [déduit]. Les deux fonctions sont interdites (1.3). |
| `0.285` n'est pas 0,285 | Même avec `strtod`, la valeur stockée est 0,28499999999999998 | Une conversion faite main peut différer de `strtod` sur le dernier bit ; à cette échelle, invisible à l'écran [déduit]. Inutile de viser l'exactitude de la libc. |
| `-lm` | Linux : `undefined reference to 'sqrt'`, `'log'` sans `-lm` ou avec `-lm` avant le `.c` ; macOS : rien à ajouter | 1.3. Même règle d'ordre que `-lmlx -lXext -lX11` (carte so_long §2.3). |
| `mlx_pixel_put` contre image | 160 000 `mlx_pixel_put` (400 × 400) : **212 à 229 ms (puis 217 à 225 ms à la relance finale)** ; les mêmes pixels écrits dans une image puis un `mlx_put_image_to_window` : **0 à 2 ms** (trois mesures, Xvfb local, amd64 émulé) | Facteur 100 à 200 ici, et à **chaque** image recalculée. La fiche le vérifie dans le code (« instead of putting pixels one by one ») ; so_long compte les envois au serveur (1 par `mlx_pixel_put`, 1 pour l'image) [testé ; carte so_long §5.D.3]. Durées : ordre de grandeur, dépend de la machine. |
| Coût d'une image | 800 × 800 = 640 000 pixels ; avec un maximum de 100 itérations, jusqu'à **64 millions** d'itérations par image, atteintes pour chaque point **dedans** (noir), qui va toujours au maximum | Une vue où l'ensemble occupe la moitié de l'écran coûte au moins la moitié du pire cas. Recalculer à chaque tour de `mlx_loop` (`loop_hook`) au lieu de le faire après un événement fait tourner le processeur pour rien [déduit ; carte so_long §5.A.8, `loop_hook` ne dort jamais]. |
| Fuites d'un programme MiniLibX | `lent.c` (fenêtre, image, `mlx_destroy_image`, `mlx_destroy_window`, `mlx_destroy_display`, `free`) : « in use at exit: 0 bytes », « All heap blocks were freed » | Ordre de destruction et `free(mlx)` : carte so_long §2.3 et page `fermer-proprement`. fract-ol a en général **une** image, recalculée en place [déduit]. |
| Flèches (bonus) | `XK_Left` 0xff51 (65361), `XK_Up` 0xff52, `XK_Right` 0xff53, `XK_Down` 0xff54 ; `XK_plus` 0x2b, `XK_minus` 0x2d, `XK_KP_Add` 0xffab, `XK_KP_Subtract` 0xffad | [lu, `keysymdef.h` du banc]. Les codes macOS diffèrent (carte so_long §2.3). `mlx_key_hook` répond au **relâchement** : un déplacement qui doit se répéter en gardant la touche enfoncée passe par `mlx_hook(win, 2, 1L<<0, …)` [carte so_long, testé là-bas]. |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet fract-ol v5.0 | PDF de l'intra (fourni par l'auteur) ; copie publique v3 : <https://github.com/ARuzgar/42-Subjects/tree/main/Cursus/fract-ol> | Exigences exactes | Source primaire ; la v3 sert à dater les ajouts (1.1). Le dépôt ARuzgar contient aussi les **archives MiniLibX de l'intra**. |
| R2 | Feuille de correction (capture wormav, 2022-12-23) | <https://github.com/wormav/42_eval/tree/main/Cursus/Fract-ol> (`img/all.jpg`) | Tests de la soutenance, bonus, flags | Seule copie trouvée ; citer la capture (2.1). |
| R3 | MiniLibX Linux (42Paris) et ses man pages | <https://github.com/42Paris/minilibx-linux> ; `man/man3/mlx_loop.3`, `mlx_new_image.3`, `mlx_pixel_put.3` | `mlx_mouse_hook`, `mlx_hook`, `mlx_mouse_get_pos`, images | Mêmes réserves que so_long (R3, R4 de sa carte) ; plus l'écart de prototypes avec l'archive de l'intra (2.3). |
| R4 | 42 Docs, MiniLibX, « Events » et « Hooks » | <https://harm-smits.github.io/42docs/libs/minilibx/events.html> | Table des événements X11 (`ButtonPress` 04, `ButtonRelease` 05, `MotionNotify` 06, `DestroyNotify` 17) ; « mlx_mouse_hook » = appui d'un bouton | Ne parle **pas** des boutons 4 et 5 de la molette ; dit que le masque est inutile **sur macOS** (« keep it at 0 ») : faux sous Linux (2.3). Pas de code de fractale [lu]. |
| R5 | Pages so_long d'Horizon | `/comprendre/so_long/minilibx-compiler-et-ouvrir`, `images-et-tuiles`, `evenements-et-boucle`, `fermer-proprement` | Compiler et lier, `DISPLAY`, images et `size_line`, couleurs, `mlx_pixel_put`, touches, croix, `mlx_loop_end`, ordre de destruction, valgrind | **Renvoi** plutôt que répétition. Les pages fract-ol ne redisent que ce qui change. |
| R6 | BetterExplained, « A Visual, Intuitive Guide to Imaginary Numbers » | <https://betterexplained.com/articles/a-visual-intuitive-guide-to-imaginary-numbers/> | `i` comme rotation d'un quart de tour (« Multiplying i is a rotation by 90 degrees counter-clockwise ») ; multiplier = tourner et agrandir ; module par Pythagore | Aucune ligne de code, aucune fractale [lu]. La meilleure intuition de ce que fait z² (doubler l'angle, élever le module au carré). |
| R7 | Numberphile, « The Mandelbrot Set » (Holly Krieger) | <https://numberphile.com/videos/the-mandelbrot-set> (vidéo YouTube, ~9 min) | Ce qu'est l'ensemble, l'itération sur quelques valeurs de `c` | Vidéo de mathématicienne, sans programme. **Non revue pour cette carte** : contenu décrit de mémoire [à vérifier avant de la citer en page]. |
| R8 | Wikipedia, « Mandelbrot set » et « Julia set » | <https://en.wikipedia.org/wiki/Mandelbrot_set>, <https://en.wikipedia.org/wiki/Julia_set> | Définitions, disque de rayon 2, intersection avec l'axe réel [-2, 1/4], **galerie de valeurs de `c`** pour Julia, images de référence | La fiche y renvoie (« Search for Julia and Mandelbrot sets on Wikipedia »). **Mais** les deux articles contiennent un **pseudo-code** qui boucle sur les pixels (« for each pixel (Px, Py) on the screen do » ; « Pseudocode for normal Julia sets »), et « Mandelbrot set » un programme **Python** complet [lu]. Proposition : lecture de l'auteur seulement, pas de lien dans les pages (§5.B.6). |
| R9 | « The Floating-Point Guide » | <https://floating-point-gui.de/> | « Why don't my numbers add up? » : `0.1 + 0.2` = `0.30000000000000004`, pourquoi, que faire | Court, sans fractale [lu]. Pour le concept 7. |
| R10 | Man pages Linux : `complex(7)`, `cabs(3)`, `strtod(3)`, `atof(3)`, `gettimeofday(2)` | <https://manpages.ubuntu.com/manpages/jammy/man7/complex.7.html>, …/man3/strtod.3.html, …/man3/atof.3.html, …/man2/gettimeofday.2.html | Le type complexe du C99 ; ce que fait l'original de la conversion (pour **observer**) ; mesurer un temps | Version jammy = celle du banc. `strtod` et `atof` : pour comparer, pas pour s'en servir (interdits). |
| R11 | Brouillon C11 (N1570) | <https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf> | 5.2.4.2.2 (caractéristiques des flottants, `DBL_EPSILON`, `DBL_DIG`) ; 6.5.5 (division entière, tronquée vers zéro) ; 6.2.5p11 et 7.3 (types complexes, `<complex.h>`) | Source primaire. Sections citées par leur numéro ; seul 6.5.5 a été relu pour cette carte [à vérifier pour les autres avant citation mot pour mot]. |
| R12 | `keysymdef.h` (X11) | `/usr/include/X11/keysymdef.h` | Flèches, `+`, `-` (bonus) | Comme so_long. |
| R13 | Cartes so_long, get_next_line et libft d'Horizon | `docs/ressources/so_long-carte.md` (branche `concepts-so_long`), `docs/ressources/libft-carte.md` (`ft_atoi`) | MiniLibX, relink, valgrind ; `ft_atoi` comme point de départ de la conversion | Les pages renvoient au lieu de répéter. |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| Wikipedia, « Plotting algorithms for the Mandelbrot set » | <https://en.wikipedia.org/wiki/Plotting_algorithms_for_the_Mandelbrot_set> | Le cœur du projet écrit en pseudo-code (temps d'échappement, coloration lissée, optimisations) : un corrigé en langage naturel. Non relue pour cette carte ; écartée sur son objet. |
| Articles et shaders de coloration « smooth » (Inigo Quilez et autres) | — | Code de rendu de Mandelbrot complet. |
| Tutoriels « fract-ol step by step » (Medium, blogs, vidéos YouTube de 42) | — | Ceux que donnent les recherches écrivent le programme. Écartés sans être listés. |
| Dépôts GitHub d'étudiants (`pbondoer/42-fractol`, `mcombeau/fract-ol`…) | — | Corrigés. |
| Vidéos « e-learning » citées par la fiche | intra | Non publiques, non vues. |
| MiniLibX macOS (`minilibx_opengl`, `minilibx_mms`) | archives de l'intra (R1) | Lues pour la molette (2.3), non compilées ni lancées. |

---

## 4. Concepts

Découpage en **10 pages**. L'ordre suit le travail d'un étudiant : comprendre ce que le programme reçoit (les arguments), puis la mathématique sans fenêtre (nombres complexes, itération, changement de repère, couleurs, précision), puis la fenêtre (souris, image et coût du rendu), puis le bonus. Les concepts 2 à 7 se font **sans MiniLibX** : un étudiant peut tout comprendre et tout vérifier à la main et au terminal avant d'ouvrir une fenêtre [déduit]. La MiniLibX elle-même est apprise dans so_long (ou FdF) : la Vue d'ensemble y renvoie dès le début.

Les expériences se font dans le banc ou sur un poste Linux 42. Les programmes **appellent** la MiniLibX, `strtod`, `printf`, ou calculent **un seul point** en `awk` ; aucun ne parcourt une image de pixels en calculant une fractale. Sauf mention contraire, chaque résultat est **[testé]** dans le banc amd64.

**Vérification des pages** (proposition, §5.B.8) : les calculs `awk` d'un point, `precision.c`, `conv.c`, l'édition de liens (`-lm`, prototypes) et `lent.c` (format seulement, pas les durées) gardent une vraie `verif`. Tout ce qui demande la souris ou une touche est `verif: null`, avec la preuve du banc (`xdotool`) citée en commentaire.

**Atelier interactif** : le type `atelier` des pages n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Les idées ci-dessous sont des pistes ; à défaut, des étapes « prédis puis teste ». Aucun atelier ne doit **dessiner** une fractale (ce serait la solution en JavaScript) : ils manipulent un point, un repère ou une palette.

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de fract-ol v5.0 | Ce que demande le sujet (et ce qu'il ne dit pas), fonctions autorisées (`-lm`, pas d'`atof` ni de `printf`), fiche, pas de tester, renvois so_long. |
| 2 | `arguments-et-aide` | Arguments, message d'aide et nombres à virgule | Choisir la fractale, lire les paramètres de Julia, « invalid parameter », sortir proprement ; ce que fait `strtod` et pourquoi on ne peut pas l'appeler. |
| 3 | `nombres-complexes` | Nombres complexes : calculer avec deux `double` | `a + bi`, somme, produit, carré, module ; `i` comme rotation ; `complex.h` permis ou non. |
| 4 | `iteration-et-echappement` | z → z² + c : itérer et s'échapper | Calculs à la main sur 0, 1, -1, i, -2 ; le seuil |z| > 2 ; Mandelbrot contre Julia ; nombre d'itérations maximum. |
| 5 | `du-pixel-au-plan` | Du pixel au plan complexe : changer de repère | Deux repères, `y` retourné, rapport largeur / hauteur, dernier pixel, division entière, ce qu'est un zoom. |
| 6 | `iterations-et-couleurs` | Des itérations aux couleurs | Le nombre d'itérations comme profondeur, `0xRRGGBB` (renvoi so_long), dégradés, points « dedans », bandes. |
| 7 | `precision-des-double` | Précision des `double` et limites du zoom | 53 bits, `DBL_EPSILON`, pas entre deux `double`, zoom 2⁴⁵, `float`, `long double` selon la plateforme. |
| 8 | `souris-et-molette` | La souris et la molette | `mlx_mouse_hook`, boutons 4 à 7, coordonnées, masque `1L<<2`, prototype selon la version, `mlx_mouse_get_pos`, macOS. |
| 9 | `image-et-rendu` | Une image, et le prix d'un rendu | Renvoi so_long pour l'image ; mesure `mlx_pixel_put` contre image ; coût en itérations ; quand recalculer ; une seule image. |
| 10 | `bonus` | Bonus : zoom vers la souris, flèches, couleurs, troisième fractale | La contrainte du zoom vers la souris, des flèches à tout niveau de zoom, faire bouger une palette, choisir une autre fractale. |

---

### Concept 1 : Vue d'ensemble de fract-ol v5.0

**À comprendre**
1. On rend un **programme**, `fractol`, avec un Makefile (`NAME`, `all`, `clean`, `fclean`, `re`, sans relink) ; libft permise [sujet].
2. Il affiche **au moins** Mandelbrot et Julia, choisis par un paramètre ; Julia accepte des paramètres qui changent l'ensemble. Sans paramètre ou avec un paramètre invalide : la **liste des paramètres** disponibles, puis une sortie propre [sujet].
3. Molette = zoom « almost infinitely (within the computer's limits) » ; au moins quelques couleurs selon la « profondeur » ; images MiniLibX obligatoires ; ESC et croix ferment proprement ; la fenêtre reste « smooth » [sujet].
4. Fonctions : la libm entière (`-lm`), `gettimeofday`, la MiniLibX, la libft ; **pas** `atof`, `strtod` ni `printf` (seulement un `ft_printf` à soi) [sujet ; déduit, 1.3].
5. Ce que le sujet **ne fixe pas** : taille de fenêtre, nombre d'itérations, centre du zoom, format des paramètres, sortie d'erreur (1.2). Chaque choix se défend en soutenance.
6. La fiche : une fenêtre, ESC sans fuite, « a visual change when using the mouse wheel (even if wrong) », Julia et Mandelbrot qui ressemblent aux images de référence, « recreate » des Julia trouvées en ligne, couleurs, paramètres faux bien gérés, images MLX [fiche]. Pas de test de la croix dans la fiche, mais le sujet l'exige.
7. Pas de tester automatique (2.2) : on vérifie à l'œil et avec valgrind.
8. La MiniLibX (compiler, lier, ouvrir, images, touches, croix, fermer) est expliquée dans so_long : renvois [R5].

**Man pages** : `mlx.3` de la MiniLibX ; `man 7 complex` (Linux) ou `man 3 math` (macOS, celle que cite le sujet).

**Expériences**
1. Lire le sujet, puis écrire **avant de coder** : la liste des arguments acceptés, ce qui est « invalide », ce que le programme affiche dans ce cas et où (stdout ou stderr). [à faire par l'étudiant]
2. Chercher trois Julia sur Wikipedia (2.3) et les noter : c'est ce que fera le correcteur. [à faire par l'étudiant]
3. `lm.c` sans puis avec `-lm` (Linux) : `undefined reference to 'sqrt'` puis `sqrt 1.41421, log 0.693147`. [testé]

**Atelier interactif** : pas utile. Une checklist (Makefile, deux fractales, paramètres de Julia, aide, molette, couleurs, image MLX, ESC, croix, valgrind, README) suffit.

**Quiz**
1. *Peut-on appeler `atof` pour lire `0.285` ?* **Non** : ni `atof` ni `strtod` ne sont dans la liste (libc, pas libm).
2. *Le sujet dit-il que le zoom doit être centré sur l'image ?* **Non** : il dit seulement que la molette zoome ; zoomer vers la souris est un bonus.
3. *Faut-il `-lm` sous Linux pour `sqrt` ?* **Oui**, après les fichiers sources ou objets.
4. *La fiche publique teste-t-elle la croix ?* **Non**, mais le sujet l'exige.

**Défi modification en soutenance** : « Ajoute une troisième valeur de Julia nommée sur la ligne de commande (`./fractol julia3`) » ou « fais afficher la liste des paramètres sur stderr au lieu de stdout ».

**Ressources** : R1, R2, R5.

---

### Concept 2 : Arguments, message d'aide et nombres à virgule

**À comprendre**
1. `argv` est un tableau de chaînes : `./fractol julia -0.8 0.156` donne `argc` = 4 et trois chaînes ; aucune n'est un nombre [déduit].
2. Le sujet : un paramètre choisit la fractale ; d'autres peuvent être des options ; sans paramètre ou paramètre invalide → liste des paramètres et sortie propre [sujet]. **Le format est libre** : nommer les fractales, l'ordre, le nombre de paramètres de Julia (souvent deux : parties réelle et imaginaire) [déduit].
3. Ce que fait l'original, pour **comparer** : `strtod("0.285", &fin)` → 0,28499999999999998, `fin` sur la fin de chaîne ; `"abc"` → 0 et `fin` = `"abc"` ; `"0.1.2"` → 0,1 et `fin` = `".2"` ; `"1,5"` → 1 et `fin` = `",5"` ; `"."` et `""` → 0 [testé]. `atof` rend la valeur sans dire où il s'est arrêté : `"abc"` et `"0"` sont indiscernables [man atof(3) : « except that atof() does not detect errors » ; testé].
4. D'où la question que la page **pose sans y répondre** : quelles chaînes ton programme accepte-t-il comme nombre ? Le signe, le point seul, `.5`, `5.`, plusieurs points, la virgule, les espaces, `1e3`, `nan`, une valeur énorme… `strtod` en accepte beaucoup plus que ce dont fract-ol a besoin [testé ; déduit].
5. La conversion est à écrire : le point de départ est ce que fait `ft_atoi` (carte libft), plus une partie après le point. La page ne donne **ni** l'algorithme **ni** sa boucle [§5 règle].
6. Une conversion faite main peut différer de `strtod` sur le dernier bit (0,285 n'est de toute façon pas représentable exactement) : invisible à l'écran, inutile d'y passer du temps [testé ; déduit].
7. Valeurs utiles pour Julia : les exemples de Wikipedia ont jusqu'à 5 décimales et des signes négatifs (2.3) ; la fiche demande de les « recreate » [fiche].
8. « exits properly » : rien n'est encore alloué au moment de lire les arguments si on les lit **avant** `mlx_init` ; l'ordre des étapes simplifie la sortie [déduit]. Où écrire la liste (stdout ou stderr) et avec quel code de sortie : le sujet se tait (§5.B.1).

**Man pages** : `strtod(3)` (DESCRIPTION, RETURN VALUE, pour observer), `atof(3)`.

**Expériences**
1. `conv.c` sur `0.285 -0.01 1e3 abc 0.1.2 " 0.5" +.5 . -0 nan inf 0x1p-2 "" 1,5` : noter pour chaque chaîne la valeur et le « reste ». Prédire avant. [testé]
2. Écrire dans un tableau, pour les mêmes chaînes, ce que **ton** programme doit faire (accepter, refuser) ; garder ce tableau comme jeu de tests. [à faire par l'étudiant]
3. Taper les valeurs de Julia de Wikipedia telles quelles sur la ligne de commande de son programme, une fois écrit. [à faire par l'étudiant]

**Atelier interactif** : « Le guichet ». Une chaîne à taper ; l'atelier montre caractère par caractère où `strtod` s'arrête et ce qui reste, puis demande à l'étudiant « valide pour toi ? ». Il ne montre pas comment calculer la valeur. À défaut, l'expérience 1 en étapes.

**Quiz**
1. *`atof("abc")` vaut ?* **0**, comme `atof("0")`.
2. *`strtod("1,5", &fin)` : que vaut `fin` ?* **`",5"`** (la virgule arrête la lecture).
3. *`./fractol` sans argument : que doit faire le programme ?* Afficher la liste des paramètres et sortir proprement.
4. *Le sujet fixe-t-il le nombre de paramètres de Julia ?* **Non**.

**Défi modification en soutenance** : « Accepte aussi la virgule comme séparateur décimal » ou « refuse une partie réelle hors de [-2, 2] avec un message ».

**Ressources** : R1, R10, R13 (`ft_atoi`).

---

### Concept 3 : Nombres complexes : calculer avec deux `double`

**À comprendre**
1. Un complexe `z = a + bi` est un **couple** de réels : partie réelle `a`, partie imaginaire `b`, avec i² = -1. On le dessine comme le point `(a, b)` d'un plan [lu, R6].
2. Somme : (a + bi) + (c + di) = (a + c) + (b + d)i. Produit : on développe, et i² = -1 donne (ac - bd) + (ad + bc)i [déduit ; à faire à la main sur la page].
3. **Le carré** se déduit du produit ; la page fait trouver à l'étudiant les deux parties de z² à partir de (a + bi)(a + bi), puis les vérifie sur un exemple : (1 + 2i)² = -3 + 4i [testé : `cplx.c`, produit du C99]. La page ne l'écrit pas en C.
4. **Module** : |a + bi| = √(a² + b²), la distance à l'origine (Pythagore) [lu, R6]. |1 + 2i| = √5 ≈ 2,236 [testé]. Comparer |z| > 2 revient à comparer a² + b² > 4 : pas besoin de `sqrt` [déduit].
5. Intuition géométrique : multiplier par `i` tourne d'un quart de tour (« Multiplying i is a rotation by 90 degrees counter-clockwise ») ; élever au carré **double l'angle** et met le module **au carré** [lu, R6 ; déduit]. D'où : un point de module > 1 s'éloigne à chaque carré, un point de module < 1 se rapproche de 0.
6. En C : rien d'obligé. Deux `double` (dans une `struct` ou non) suffisent. `complex.h` existe (C99) : `double complex`, `I`, `creal`, `cimag`, `cabs` (cette dernière demande `-lm`) ; le produit est compilé en appel à `__muldc3` (libgcc) ; norminette 3.3.60 accepte la déclaration [testé]. Le sujet ne l'interdit pas ; il faut savoir expliquer ce que fait `*` (§5.B.3).

**Man pages** : `complex(7)` (Linux), `cabs(3)`.

**Expériences**
1. À la main : (2 + i) + (1 - 3i) ; (2 + i)(1 - 3i) ; (1 + 2i)² ; |3 + 4i|. [à faire ; réponses : 3 - 2i, 5 - 5i, -3 + 4i, 5]
2. `cplx.c` (avec `-lm`) : `./x` → `a = 1+2i, a*a = -3+4i, |a| = 2.23607` ; `./x 1` → `a = 2+2i, a*a = 0+8i, |a| = 2.82843` ; vérifier les deux carrés à la main. [testé ; `cplx.c` fait a = argc + 2i]
3. Compiler `cplx.c` **sans** `-lm` : `undefined reference to 'cabs'`. [testé]
4. `nm` sur l'exécutable : `t __muldc3`, `U cabs@GLIBC_2.2.5`. [testé]

**Atelier interactif** : « Le cadran ». Un point qu'on déplace dans le plan ; l'atelier affiche son module et son angle, et le point z² avec les siens ; l'étudiant voit l'angle doubler et le module passer au carré. À défaut, l'expérience 1 et un dessin sur papier.

**Quiz**
1. *(1 + 2i)² = ?* **-3 + 4i**.
2. *|3 + 4i| = ?* **5**.
3. *Pour tester |z| > 2, faut-il `sqrt` ?* **Non** : a² + b² > 4.
4. *`complex.h` est-il interdit par le sujet ?* **Non** (rien ne l'interdit ; `cabs` est dans la libm).

**Défi modification en soutenance** : « Remplace z² par z³ » (il faut redévelopper le produit) ou « affiche dans le terminal le module du point sous la souris à chaque clic ».

**Ressources** : R6, R10 (`complex(7)`), R11.

---

### Concept 4 : z → z² + c : itérer et s'échapper

**À comprendre**
1. On part de z₀ et on applique z ← z² + c, encore et encore : z₁, z₂, z₃… Pour certains `c`, la suite reste près de 0 ; pour d'autres, elle part à l'infini [lu, R8].
2. **Mandelbrot** : on part toujours de z₀ = 0, et le point étudié est `c`. M = les `c` pour lesquels la suite reste **bornée** [lu, R8].
3. **Julia** : `c` est **fixé** (le paramètre du programme), et le point étudié est z₀. Chaque `c` donne un ensemble de Julia différent [lu, R8 ; sujet : « create different Julia sets by passing different parameters »]. Même formule, rôles échangés [déduit].
4. **Le seuil 2** : si |z| dépasse 2, la suite part à l'infini (« if that absolute value exceeds 2, the sequence will escape to infinity ») ; M est contenu dans le disque de rayon 2 [lu, R8]. Pour Julia, Wikipedia donne un rayon `R` tel que R² - R ≥ |c|, ce qui vaut 2 pour |c| ≤ 2 [lu, R8 ; déduit].
5. Calculs à la main (c pour Mandelbrot, z₀ = 0) [testé : `orbite.sh`] :
   - c = 1 : 0, 1, 2, 5, 26… → **dehors** (|z₃| = 5 > 2) ;
   - c = -1 : 0, -1, 0, -1… → **dedans** (cycle) ;
   - c = i : 0, i, -1 + i, -i, -1 + i, -i… → **dedans** (|z| ≤ √2) ;
   - c = -2 : 0, -2, 2, 2, 2… → **dedans**, |z| = 2 sans jamais le dépasser : `> 2` ou `>= 2` change le verdict de ce point.
6. **Combien d'itérations ?** On ne peut pas itérer à l'infini : on s'arrête à un maximum. Près du bord, la sortie arrive tard : c = 0,26 sort à z₃₀, c = 0,251 à z₉₇, c = 0,2501 à z₃₁₂, c = 0,25 jamais en 400 [testé]. Un maximum trop petit fait paraître « dedans » des points qui sont dehors ; trop grand, tout devient lent (concept 9) [déduit]. Le sujet ne fixe pas ce nombre [sujet].
7. Julia, c = -1 : z₀ = 1,5 → 1,25, 0,5625, -0,68… (reste) ; z₀ = 1,7 → 1,89, 2,57 (sort à z₂) [testé].
8. Le « nombre d'itérations avant de sortir » est l'information qui servira aux couleurs (concept 6) [déduit].

**Man pages** : aucune ; R8 (sections de définition seulement), R7.

**Expériences**
1. À la main, sur papier : c = 1, puis c = -1, puis c = i, cinq itérations chacun. Dire « dedans » ou « dehors ». Vérifier avec `sh orbite.sh 1 0 6`, `-1 0 6`, `0 1 6`. [testé]
2. `sh orbite.sh -2 0 6` : prédire avant. [testé]
3. `sh orbite.sh 0.26 0 30 | tail -6` : à quelle ligne |z| dépasse 2 ? (z₃₀, 3,998). Puis 0,251 et 0,2501 avec 400 itérations et un `awk` qui cherche la première ligne. [testé]
4. Julia c = -1 : `sh orbite.sh -1 0 5 1.5 0` et `sh orbite.sh -1 0 5 1.7 0`. [testé]

Le script `orbite.sh` affiche une orbite d'un point **sans** s'arrêter ni décider ; c'est l'étudiant qui lit la colonne |z|. En page, la commande se tape dans un `awk` d'une ligne (0,5 s au banc).

**Atelier interactif** : « Le ricochet ». L'étudiant pose **un** point `c` dans le plan ; l'atelier trace z₀, z₁, z₂… reliés, et le cercle de rayon 2 ; un curseur règle le nombre d'itérations. On voit le point s'échapper ou tourner. Un seul point à la fois, jamais une grille (§5.B.7). À défaut, les expériences 1 à 3.

**Quiz**
1. *c = 1 (Mandelbrot) : dedans ou dehors ?* **Dehors** (0, 1, 2, 5…).
2. *c = -1 ?* **Dedans** (cycle 0, -1).
3. *Pour Julia, qu'est-ce qui change d'un point de l'écran à l'autre : `c` ou z₀ ?* **z₀**.
4. *Avec 20 itérations au plus, c = 0,26 est classé ?* **Dedans** (il ne sort qu'à z₃₀).

**Défi modification en soutenance** : « Fais du nombre maximum d'itérations un argument optionnel » ou « change le seuil 2 en 4 : qu'est-ce qui change à l'écran ? ».

**Ressources** : R7, R8 (définitions), R6.

---

### Concept 5 : Du pixel au plan complexe : changer de repère

**À comprendre**
1. Deux repères : l'écran, en pixels entiers, origine en **haut à gauche**, `y` vers le **bas** (« The origin (0,0) is the upper left corner of the window, the x and y axis respectively pointing right and down » [man mlx_pixel_put.3]) ; le plan complexe, en réels, partie imaginaire vers le **haut** [déduit].
2. On choisit une **zone** du plan à montrer (par exemple réels de -2 à 1, imaginaires de -1,2 à 1,2) ; chaque pixel correspond à un point de cette zone, par une règle de proportion sur chaque axe (un produit en croix) [déduit]. La page fait faire le calcul **à la main** sur quelques pixels, sans l'écrire en C.
3. Exemples [testé : `pixel.sh`, 800 × 600, zone [-2, 1] × [-1,2, 1,2]] : pixel (0, 0) → -2 + 1,2i ; (400, 300) → -0,5 + 0i ; le bord bas (y = 600, sous la dernière ligne) → -2 - 1,2i ; le dernier pixel (799, 599) → 0,99625 - 1,196i.
4. **`y` retourné** : la ligne 0 est en haut, donc la partie imaginaire la plus **grande**. Sans retourner, l'image est renversée : invisible sur Mandelbrot (symétrique), visible sur la plupart des Julia [déduit].
5. **Rapport largeur / hauteur** : la zone et la fenêtre doivent avoir le même rapport, sinon un pixel ne couvre pas la même distance en `x` et en `y` (800 × 800 avec [-2, 1] × [-1,2, 1,2] : 0,00375 contre 0,003) et l'image est étirée [testé ; déduit].
6. **Le dernier pixel** : avec une largeur de 800, les pixels vont de 0 à 799 ; diviser par 800 ou par 799 change le point du dernier pixel. Deux choix possibles, à connaître [testé ; déduit].
7. **Division entière** : `x / largeur` avec deux `int` vaut 0 [testé]. Un seul `int` mal placé et toute l'image correspond au même point [déduit].
8. **Zoomer, c'est changer la zone** : une zone deux fois plus petite autour du même centre montre le même nombre de pixels sur une portion deux fois plus petite du plan [déduit]. Le **centre** du zoom (milieu de l'image dans l'obligatoire, souris dans le bonus) décide quelle portion reste à l'écran (concept 10).

**Man pages** : `mlx_pixel_put.3` (le repère de la fenêtre).

**Expériences**
1. À la main : fenêtre 800 × 600, zone [-2, 1] × [-1,2, 1,2]. Quel point pour le pixel (400, 300) ? (200, 150) ? Le centre de l'image ? Vérifier avec `sh pixel.sh 800 600 400 300 -2 1 -1.2 1.2`. [testé]
2. Même calcul avec une fenêtre 800 × 800 : combien vaut un pixel en largeur, en hauteur ? (`pixel.sh 800 800 1 0 …`, `0 1 …`) [testé]
3. `d.c` : `x / w = 0, (double)x / w = 0.5`. [testé]
4. Sur papier : la zone [-2, 1] × [-1,2, 1,2], zoomée d'un facteur 2 autour de son centre (-0,5 + 0i) : quelle nouvelle zone ? [déduit ; réponse : [-1,25, 0,25] × [-0,6, 0,6]]

**Atelier interactif** : « Deux règles ». Une fenêtre en pixels et un rectangle du plan complexe côte à côte ; un clic sur un pixel montre son point complexe, et inversement ; des poignées changent la zone et la taille de la fenêtre et montrent quand l'image s'étire. Pas de fractale dessinée dedans. À défaut, les expériences 1, 2 et 4.

**Quiz**
1. *Le pixel (0, 0) correspond-il à la plus grande ou à la plus petite partie imaginaire de la zone ?* **La plus grande** (haut).
2. *`400 / 800` en C, avec deux `int` ?* **0**.
3. *Fenêtre carrée, zone 3 de large et 2,4 de haut : que voit-on ?* Une image **étirée**.
4. *Zoomer d'un facteur 2 autour du centre : la largeur de la zone devient ?* **La moitié**.

**Défi modification en soutenance** : « Change la taille de la fenêtre en 1200 × 600 sans déformer l'image » ou « affiche dans le terminal le nombre complexe sous la souris au clic gauche ».

**Ressources** : R3 (`mlx_pixel_put.3`), R5 (`images-et-tuiles` : case → pixel, l'opération inverse).

---

### Concept 6 : Des itérations aux couleurs

**À comprendre**
1. Le sujet : « at least a few colors to reveal the depth of each fractal » [sujet]. La « profondeur » d'un point dehors, c'est **le nombre d'itérations avant de sortir** (concept 4) : 3 pour c = 1, 30 pour c = 0,26 [testé ; déduit].
2. Les points **dedans** atteignent le maximum ; on leur donne en général une couleur à part (souvent le noir) [déduit ; images de référence R8].
3. Une couleur MiniLibX est un entier `0xRRGGBB` : rouge, vert, bleu sur un octet chacun (renvoi so_long `images-et-tuiles`, où le bleu est l'octet de poids faible) [man mlx_pixel_put.3 ; testé dans so_long].
4. Passer d'un nombre `n` (de 0 au maximum) à une couleur, c'est choisir une **palette** : par exemple aller du bleu au blanc en proportion de `n`, ou une table de quelques couleurs. La page fait calculer **à la main** une couleur intermédiaire (la moitié entre `0x000080` et `0xFFFFFF` : chaque octet à mi-chemin, `0x7F7FBF`) et ne donne pas de fonction de palette [déduit ; §5 règle].
5. Avec des nombres entiers d'itérations, les couleurs forment des **bandes** ; des techniques « lissées » existent (lecture hors Horizon, R8 et 3.2) [lu ; déduit].
6. La palette dépend du maximum : si la couleur est « `n` divisé par le maximum », changer le maximum change toutes les couleurs [déduit]. C'est souvent ce qui fait dire « après un zoom, tout est devenu noir » (le maximum est trop petit pour la nouvelle zone, concept 4) [déduit].
7. Bonus « Make the color range shift » : décaler la palette (dans le temps ou par une touche) [sujet ; concept 10].

**Man pages** : `mlx_pixel_put.3` (format de la couleur).

**Expériences**
1. À la main : maximum 50 ; un point sort à n = 10, un autre à n = 40 ; avec une palette « du noir au rouge en proportion », quelles couleurs ? (`0x330000` et `0xCC0000`, en arrondissant 255 × 10/50 = 51 et 255 × 40/50 = 204) [déduit]
2. `printf '%06X\n' $(( (51 << 16) ))` dans le terminal : `330000`. [à faire ; arithmétique du shell]
3. Avec les orbites du concept 4 : classer c = 1, 0,26, 0,251 et -1 du plus clair au plus foncé selon une palette choisie. [déduit]

**Atelier interactif** : « Le nuancier ». Une barre de 0 au maximum ; l'étudiant pose deux ou trois couleurs-repères et voit la palette obtenue ; un curseur « maximum » montre comment une même valeur de `n` change de couleur. Pas d'image de fractale. À défaut, l'expérience 1.

**Quiz**
1. *Que représente la couleur d'un point dehors ?* Le **nombre d'itérations** avant de dépasser 2.
2. *`0x00FF00` est quelle couleur ?* **Vert**.
3. *Pourquoi les points dedans ont-ils tous la même couleur ?* Ils atteignent tous le **maximum** d'itérations.
4. *On double le maximum sans changer la formule de couleur : que devient la couleur d'un point sorti à n = 10 ?* Elle change (plus foncée ou plus claire selon la palette).

**Défi modification en soutenance** : « Inverse la palette » ou « colore les points dedans en blanc ».

**Ressources** : R5 (`images-et-tuiles`), R8 (images de référence).

---

### Concept 7 : Précision des `double` et limites du zoom

**À comprendre**
1. Un `double` (IEEE 754, 64 bits) garde **53 bits** de mantisse, environ 15 chiffres décimaux (`DBL_DIG` 15) [testé ; R11 5.2.4.2.2].
2. Beaucoup de décimales ne sont pas représentables : `0.1` vaut 0,10000000000000000555, et `0.1 + 0.2 == 0.3` est faux [testé ; R9].
3. L'écart entre un `double` et le suivant dépend de sa taille : 2,22e-16 après 1,0 (`DBL_EPSILON`), 1,11e-16 près de -0,75 [testé : `nextafter`].
4. **Zoomer, c'est réduire le pas entre deux pixels.** Quand ce pas devient plus petit que l'écart entre deux `double`, deux pixels voisins tombent sur le même nombre : l'image devient des **blocs**, puis ne change plus. Partant d'une largeur de 3 sur 800 pixels, pour x = -0,75, `x + pas == x` après **46** divisions par 2 [testé]. C'est le « almost infinitely (within the computer's limits) » du sujet.
5. En `float` (24 bits de mantisse, `FLT_EPSILON` 1,19e-7), la même mesure s'arrête après **17** divisions par 2 au lieu de 46 : `float` est un mauvais choix pour fract-ol [testé : `flottant.c`].
6. `long double` dépend de la plateforme : 80 bits sur le cluster (amd64, `LDBL_DIG` 18), 128 bits en logiciel sur arm64 Linux (`LDBL_DIG` 33), **identique à `double`** sur un Mac à puce Apple [testé ; la page math(3) de macOS le dit pour iOS sur ARM]. Le gain est limité et pas portable [déduit].
7. La précision s'use aussi **en route** : chaque zoom qui multiplie la zone par 0,9 accumule de petites erreurs d'arrondi [déduit ; non mesuré, §5.A.6].
8. Ce n'est pas un bug à corriger : il suffit de savoir l'expliquer en soutenance [déduit].

**Man pages** : `float.h` n'a pas de page ; R11 (5.2.4.2.2), R9 ; `nextafter(3)`.

**Expériences**
1. `precision.c` (avec `-lm`) : relever `DBL_EPSILON`, `0.1 = 0.10000000000000000555`, `0.1 + 0.2 == 0.3 ? 0`, et « après 46 divisions par 2 » ; `flottant.c` : « après 17 divisions par 2 ». [testé, amd64 et macOS pour `precision.c`, amd64 pour `flottant.c`]
2. `awk 'BEGIN { print (1 + 1e-16 == 1), (1 + 1e-15 == 1) }'` → `1 0`. Prédire avant. [testé]
3. Sur son poste : compiler `precision.c` et comparer la ligne `long double` avec celle du banc. [testé : amd64 16 octets, arm64 16 octets (`LDBL_DIG` 33), macOS 8 octets]
4. Calcul : 2⁴⁶ ≈ 7 × 10¹³. Combien de crans de molette faut-il pour y arriver si chaque cran zoome de 10 % ? (log(7 × 10¹³) / log(1/0,9) ≈ 303) [déduit]

**Atelier interactif** : « La règle graduée ». Une règle qu'on zoome ; les graduations sont les `double` représentables ; à fort zoom, plusieurs pixels tombent sur la même graduation et se colorent pareil. Pas de fractale. À défaut, les expériences 1 et 4.

**Quiz**
1. *`0.1 + 0.2 == 0.3` en C ?* **Faux**.
2. *Combien de chiffres décimaux fiables pour un `double` ?* **Environ 15**.
3. *Que se passe-t-il à l'écran quand le pas entre pixels passe sous l'écart entre deux `double` ?* Des **blocs** de pixels identiques.
4. *`long double` sur un Mac à puce Apple ?* **Le même** que `double`.

**Défi modification en soutenance** : « Affiche dans le terminal le facteur de zoom courant à chaque cran » ou « bloque le zoom avant quand la largeur de la zone passe sous 1e-13 ».

**Ressources** : R9, R11, R10.

---

### Concept 8 : La souris et la molette

**À comprendre**
1. Sous X11, la molette n'est pas un axe : chaque cran est un **clic** d'un bouton. Vers le haut **4**, vers le bas **5**, horizontal **6** et **7** ; clic gauche 1, milieu 2, droit 3 [testé : 4, 5, 6, 7, 1].
2. `mlx_mouse_hook(win, f, param)` enregistre `f` pour l'**appui** d'un bouton (`ButtonPress`, événement 4, `ButtonPressMask`) ; `f` reçoit `(bouton, x, y, param)` [source : `mlx_mouse_hook.c`, `mlx.h` ; testé].
3. `x`, `y` sont la position de la souris **dans la fenêtre**, origine en haut à gauche [testé : `(100, 50)`, `(300, 250)`]. C'est ce qu'il faut pour le bonus « zoom vers la souris » [déduit].
4. Chaque cran donne aussi un **relâchement** (`ButtonRelease`, événement 5) du même bouton : un hook enregistré sur les deux reçoit chaque cran deux fois [testé].
5. `mlx_hook(win, 4, 1L<<2, f, param)` équivaut à `mlx_mouse_hook` ; avec un masque **0**, rien n'arrive sous Linux [testé ; source]. Même piège que les touches (renvoi so_long `evenements-et-boucle`).
6. **Prototype** : avec le `mlx.h` récent (GitHub, banc), `f` doit être exactement `int f(int, int, int, void *)` ; un `t_app *` à la place ne compile pas avec `-Werror`. Avec l'archive de l'intra (`7dc53a4`), le prototype n'est pas vérifié et tout compile [testé]. Écrire `void *param` marche avec les deux [déduit].
7. `mlx_mouse_get_pos(mlx, win, &x, &y)` (Linux) lit la position à tout moment ; sur macOS, sa signature n'a pas `mlx` [source ; testé sous Linux]. Inutile dans le hook de la molette, qui reçoit déjà la position [déduit].
8. **Le sens du zoom** (4 = avant ?) n'est fixé ni par le sujet ni par X11 ; un bureau en « défilement naturel » inverse les deux [sujet ; à vérifier]. La fiche accepte un changement « even if wrong » pour la case de gestion des événements [fiche].
9. macOS : opengl et mms rendent aussi 4/5/6/7 ; mms ne retourne pas `y` [source ; non lancé].
10. Ce que fait le hook : changer l'état de la vue (la zone, concept 5), puis faire **recalculer** l'image (concept 9). La page n'écrit pas le hook [§5 règle].

**Man pages** : `mlx_loop.3` (section sur les hooks), `mlx.h` (commentaire « mouse_hook(int button, int x,int y, void *param) »).

**Expériences**
1. `souris.c mouse` + `xdotool` (crans 4, 5, déplacement, 4, clic 1, 6, 7, ESC) : `bouton 4, x 100, y 50`, `bouton 5, x 100, y 50`, `bouton 4, x 300, y 250`, `bouton 1, x 300, y 250`, `mlx_mouse_get_pos : x 300, y 250`, `bouton 6…`, `bouton 7…`, `ESC : mlx_loop_end`, `sortie propre`. [testé au banc ; `verif: null`]
2. `souris.c hook0` : seulement `ESC : mlx_loop_end`, `sortie propre`. `souris.c hook4` : comme `mouse`. [testé au banc ; `verif: null`]
3. `souris.c relache` : chaque cran donne `ButtonPress` puis `ButtonRelease`. [testé au banc ; `verif: null`]
4. Compiler `type.c` contre le `mlx.h` du banc : `incompatible pointer type`, « expected 'int (*)(int,  int,  int,  void *)' ». [testé, sans interaction : `verif` possible]
5. Sur un poste 42 : lancer `souris.c mouse`, tourner la molette : quel bouton pour « vers soi » ? Noter si le bureau inverse. [à faire par l'étudiant]

**Atelier interactif** : « La molette ». Une fenêtre où l'étudiant fait tourner une molette dessinée et clique ; l'atelier montre l'événement reçu (bouton, x, y), et ce qui se passe avec masque 0, avec un hook sur l'appui et le relâchement. Intérêt réel : le double appel et le masque. À défaut, les expériences 1 à 3 en étapes.

**Quiz**
1. *Quel bouton reçoit le hook pour un cran de molette vers le haut, sous Linux ?* **4**.
2. *`mlx_hook(win, 4, 0, f, p)` : quand `f` est-elle appelée ?* **Jamais** (masque 0).
3. *Le hook de souris reçoit `y = 0` : où est la souris ?* En **haut** de la fenêtre.
4. *Un hook sur `ButtonPress` et un sur `ButtonRelease` : combien d'appels par cran ?* **Deux**.

**Défi modification en soutenance** : « Inverse le sens du zoom » ou « fais que le clic droit remette la vue de départ ».

**Ressources** : R3, R4, R5 (`evenements-et-boucle`).

---

### Concept 9 : Une image, et le prix d'un rendu

**À comprendre**
1. Images obligatoires [sujet ; fiche] : créer une image, écrire ses pixels en mémoire avec `size_line` et `bits_per_pixel`, l'envoyer avec `mlx_put_image_to_window`. Tout cela est dans so_long `images-et-tuiles` : renvoi [R5].
2. Mesure au banc, même carré gris de 400 × 400 : 160 000 `mlx_pixel_put` en 212 à 229 ms (puis 217 à 225 ms à la relance finale) ; écriture dans l'image et un envoi en 0 à 2 ms [testé, trois mesures]. Pour fract-ol, ce coût revient à **chaque** zoom [déduit].
3. Le vrai coût est ailleurs : le **calcul**. 800 × 800 pixels × un maximum de 100 itérations = jusqu'à 64 millions d'itérations par image, atteint pour chaque point dedans [déduit]. Le temps grandit comme la surface de la fenêtre et comme le maximum d'itérations [déduit].
4. **Quand recalculer** : après un événement qui change la vue (cran, flèche, changement de palette), pas à chaque tour de boucle. Un `loop_hook` qui recalcule tout en permanence occupe le processeur même quand rien ne bouge [déduit ; carte so_long §5.A.8].
5. **Une image suffit** : on la recalcule en place et on la renvoie ; créer une nouvelle image à chaque zoom sans détruire l'ancienne est une fuite (« definitely lost » par image, carte so_long §2.3) [déduit ; testé dans so_long].
6. **Expose** : quand la fenêtre est découverte, il suffit de **renvoyer** l'image déjà calculée, pas de la recalculer [déduit ; man mlx_loop.3 : « it is your program's job to handle it »]. Non mesurable au banc (pas de gestionnaire de fenêtres, carte so_long §5.A.3).
7. Mesurer soi-même : `gettimeofday` est autorisé en v5.0 [sujet] ; `lent.c` montre comment lire un temps en millisecondes autour d'un bloc [testé]. L'étudiant mesure son propre rendu ; la page ne donne pas de chiffre de rendu de fractale (aucune n'est calculée ici).
8. Optimisations classiques, à l'état d'idées : comparer a² + b² à 4 sans `sqrt` (concept 3), réduire la fenêtre, régler le maximum, compiler en `-O2` si le Makefile le permet (le sujet impose `-Wall -Wextra -Werror`, n'interdit pas d'autres options) [déduit ; sujet].

**Man pages** : `mlx_new_image.3`, `gettimeofday(2)`.

**Expériences**
1. `lent.c` sous Xvfb : `160000 mlx_pixel_put : 2xx ms`, `160000 pixels dans l'image + 1 mlx_put_image_to_window : 0 à 2 ms`. [testé ; `verif` sur le format seulement, pas sur les durées]
2. `valgrind ./lent` : « All heap blocks were freed ». [testé]
3. Calcul : fenêtre 800 × 800, maximum 100 ; si la moitié des points sont dedans, combien d'itérations au moins ? (32 millions) [déduit]
4. Une fois son programme écrit : mesurer le temps d'un rendu avec `gettimeofday`, puis doubler le maximum d'itérations, puis la taille de la fenêtre. [à faire par l'étudiant]

**Atelier interactif** : pas utile ; l'expérience 1 et un calcul suffisent.

**Quiz**
1. *Pourquoi pas `mlx_pixel_put` ?* Chaque pixel est une requête au serveur ; une image part en une fois ; et la fiche le vérifie.
2. *Fenêtre deux fois plus large et deux fois plus haute : le calcul coûte ?* **Quatre fois** plus.
3. *La fenêtre a été cachée puis découverte : faut-il recalculer la fractale ?* **Non**, renvoyer l'image suffit.
4. *Peut-on mesurer un temps avec `gettimeofday` dans fract-ol v5.0 ?* **Oui**.

**Défi modification en soutenance** : « Affiche dans le terminal la durée de chaque rendu » ou « divise le maximum d'itérations par 2 pendant que la molette tourne ».

**Ressources** : R5 (`images-et-tuiles`, `fermer-proprement`), R3, R10 (`gettimeofday`).

---

### Concept 10 : Bonus : zoom vers la souris, flèches, couleurs, troisième fractale

**À comprendre**
1. Bonus évalué seulement si l'obligatoire est « PERFECT » [sujet] ; fichiers `_bonus`, règle `bonus` [sujet, chapitre IV].
2. **Zoom vers la souris** : la contrainte est que **le point du plan sous le curseur reste sous le curseur** après le zoom (« The zoom works where the mouse is and not only at the center of the image » [fiche]). La page pose la contrainte et fait vérifier à la main sur un exemple (zone [-2, 1] × [-1,2, 1,2], souris sur le pixel (200, 150) d'une fenêtre 800 × 600, zoom ×2 : où doit être ce même point dans la nouvelle zone ?) ; elle ne donne pas la formule [§5 règle].
3. **Flèches** : déplacer la zone. La fiche exige que ça marche « if the user didn't zoom in or out, but also if they did » : un déplacement fixe dans le plan devient énorme après un zoom avant, invisible après un zoom arrière [fiche ; déduit]. Question posée : en quelle unité exprimer le déplacement ? Keysyms : flèches 65361 à 65364 [lu, `keysymdef.h`] ; appui ou relâchement : renvoi so_long.
4. **Couleurs qui bougent** (« Make the color range shift ») : décaler la palette par une touche ou au fil du temps (`mlx_loop_hook` et `gettimeofday`, renvoi so_long `bonus-ennemis-animation`) ; un décalage oblige à **recalculer** les couleurs, pas forcément les itérations [déduit ; question pour l'étudiant : faut-il garder les `n` de chaque pixel ?].
5. **Troisième fractale** : « more than a hundred different types of fractals are referenced online » [sujet] ; la fiche veut « actually a fractal different than the two mandatory ones » [fiche]. Exemples fréquents : une autre puissance (z³ + c), le « Burning Ship » (valeurs absolues avant le carré), Newton [lu, R8 ; déduit]. Une Julia d'un autre `c` n'est **pas** une autre fractale [déduit].

**Man pages** : `keysymdef.h` ; `gettimeofday(2)`.

**Expériences**
1. Sur papier, l'exemple du point 2 : calculer le point complexe sous (200, 150) avant le zoom (avec `pixel.sh`), puis chercher la zone deux fois plus petite qui le laisse sous (200, 150). [déduit ; vérifiable avec `pixel.sh` sur la zone trouvée]
2. `grep -E '#define XK_(Left|Up|Right|Down) ' /usr/include/X11/keysymdef.h` → `0xff51` à `0xff54`. [testé, sans interaction : `verif` possible]
3. Sur papier : zone de largeur 3, flèche = déplacer de 0,5 ; après dix zooms ×2, la zone fait 0,003 de large : que devient le déplacement ? [déduit]

**Atelier interactif** : « La loupe ». Un rectangle de zone dans le plan, un curseur ; à chaque cran la zone rétrécit, et l'atelier marque si le point sous le curseur est resté au même endroit, sans montrer de calcul. À défaut, l'expérience 1.

**Quiz**
1. *Zoom vers la souris : quel point ne doit pas bouger à l'écran ?* Le point du plan **sous le curseur**.
2. *Une Julia avec un autre `c` compte-t-elle comme troisième fractale ?* **Non**.
3. *Après un fort zoom avant, une flèche qui déplace de 0,5 dans le plan : que voit-on ?* Un saut **énorme** (bien plus large que la zone).
4. *Le bonus est-il évalué si la croix ne ferme pas proprement ?* **Non** (obligatoire pas parfait).

**Défi modification en soutenance** : « Fais que la touche `+` zoome vers le centre et la molette vers la souris » ou « ajoute une touche qui change la puissance de z² à z³ ».

**Ressources** : R2, R8, R12, R5 (`evenements-et-boucle`, `bonus-ennemis-animation`).

---

## 5. Incertitudes et décisions

### 5.A Incertitudes factuelles

1. **Feuille de correction actuelle** : la seule copie est une capture de décembre 2022 (Lausanne). La fiche v5.0 peut avoir ajouté la croix, le README et la modification en soutenance. **À vérifier sur l'intra.**
2. **Version de la MiniLibX au cluster** : l'archive `minilibx-linux.tgz` publiée dans `ARuzgar/42-Subjects` (2023-11) contient un `.git` au commit **`7dc53a4`** (2021-10-30, « Add apt-get update in CI ») ; l'intra de l'auteur peut fournir une autre archive [à vérifier]. Par rapport au banc (`f07d00f`), elle diffère sur : prototypes non typés des hooks (`mlx.h`), appels de hooks sans conversion (`mlx_loop.c`, `mlx_int_param_event.c`), `memset` des `XSizeHints` (`mlx_int_anti_resize_win.c`), gestionnaire d'erreurs X (`mlx_new_image.c`), contrôle de l'en-tête xpm (`mlx_xpm.c`, le correctif du plantage de so_long). Le masque d'événements (`mlx_int_set_win_event_mask.c`) et `mlx_mouse_hook.c` sont **identiques** : boutons, coordonnées et masque 0 se comportent pareil [source]. L'archive n'a pas été compilée au banc ; seul son `mlx.h` a servi (expérience `type.c`).
3. **Sens de la molette sur un poste 42** : 4 = haut au banc (XTest) ; un bureau en « défilement naturel » peut inverser [à vérifier].
4. **MiniLibX macOS** : lue, ni compilée ni lancée. Le `y` non retourné de mms à la molette est déduit de la source et de la convention de Cocoa [à vérifier].
5. **R7 (Numberphile)** : non revue ; à regarder avant de la citer en page.
6. **Erreurs d'arrondi cumulées** par les zooms successifs (concept 7, point 7) : non mesurées ; seule la limite d'un pas est mesurée.
7. **Durées** (`lent.c`) : Xvfb local, amd64 émulé par Rosetta, machine chargée (un autre banc tournait en parallèle). Ordre de grandeur seulement ; sur un vrai serveur X à travers le réseau, `mlx_pixel_put` serait plus lent encore [déduit].
8. **`long double` plus lent** : non mesuré.
9. **N1570** : seul 6.5.5 (division entière tronquée) a été relu pour cette carte ; 5.2.4.2.2, 6.2.5p11 et 7.3 sont cités par leur numéro [à vérifier avant citation mot pour mot].
10. **Erratum candidat pour la carte so_long** : §2.3 et concept 8 de so_long disent que `mlx_key_hook` avec une fonction `int f(int, t_app *)` est une **erreur de compilation** avec `-Werror`. C'est vrai avec le `mlx.h` du dépôt GitHub (banc), **faux** avec celui de l'archive de l'intra (`7dc53a4`), qui déclare `int (*)()` [testé ici pour `mlx_mouse_hook` ; même déclaration pour `mlx_key_hook`, source]. À signaler à l'auteur pour so_long (et FdF).
11. **Testers** : aucun ; la recherche GitHub a pu en manquer (dépôts mal nommés).
12. **« man 3 math »** : absente d'Ubuntu 22.04 (vérifié dans les paquets) ; peut exister au cluster si d'autres paquets y sont installés [à vérifier].

### 5.B Décisions à prendre (propositions)

1. **Message d'aide : stdout ou stderr, code de sortie, ce qui est « invalide »** (à l'auteur) : proposition : dire que le sujet ne tranche pas ; donner les cas à décider (nombre d'arguments, nom inconnu, nombre mal écrit, virgule, valeur hors de [-2, 2]) sans réponse ; l'étudiant décide et défend. Répercuté : §1.2, concepts 1 et 2.
2. **Zoom « centré »** (à l'auteur) : proposition : écrire que le sujet ne dit pas « centré », que le bonus et la fiche laissent comprendre qu'un zoom vers le centre suffit pour l'obligatoire. Répercuté : §1.2, concepts 1, 5, 10.
3. **`complex.h`** (à l'auteur) : proposition : « permis à la lettre » (rien ne l'interdit, `cabs` est dans la libm), Horizon explique avec deux `double`, l'étudiant choisit et doit savoir expliquer ce que fait `*`. Alternative plus prudente : déconseiller, faute de savoir ce qu'en pense chaque correcteur. Répercuté : §1.3, concept 3.
4. **Montrer les deux parties de z²** : proposition : la page fait **trouver** (a² - b²) et (2ab) à l'étudiant par le développement, et ne les donne qu'en réponse cachée d'un « prédis puis teste ». C'est de la mathématique, mais c'est aussi la ligne centrale du calcul. Le script `orbite.sh` de l'annexe les contient ; en page, la commande `awk` d'une ligne aussi. De même, `pixel.sh` contient le **changement de repère complet** (la règle de proportion des deux axes, `y` retourné) en une ligne `awk`. À trancher ensemble : acceptable (formules mathématiques, permises par le brief) ou à cacher derrière la réponse d'un « prédis puis teste » ?
5. **Le script `awk` d'orbite** : proposition : le garder comme vérification (un point, nombre d'itérations fixe, **sans** test d'arrêt ni décision), jamais un programme C qui itère. Le brief permettait un petit programme C d'un point ; je l'ai évité parce qu'une boucle C d'itération sur un point se recopie telle quelle dans le projet.
6. **Wikipedia (R8)** : proposition : comme so_long 5.C.3, pas de lien dans les pages (pseudo-code par pixel, programme Python complet), mais citer les **valeurs de `c`** de sa galerie comme données et dire « cherche Julia set sur Wikipedia » comme le fait la fiche. À trancher : la fiche elle-même renvoie à Wikipedia ; interdire le lien peut sembler excessif.
7. **Ateliers** : proposition : aucun atelier ne dessine une fractale, même petite (ce serait le rendu complet en JavaScript, lisible dans le bundle) ; ils manipulent un point, une zone, une palette.
8. **`verif` des pages** : proposition : vraie `verif` pour `awk` (un point), `precision.c`, `conv.c`, `cplx.c`, `-lm`, `type.c`, `keysymdef.h`, `lent.c` (format et « exit 0 », pas les durées) ; `verif: null` pour la souris et les touches, preuve `xdotool` en commentaire. Ajouter `fract-ol` à `BANCS` dans `scripts/verifier-docs.ts` avec l'image so_long (le banc est partagé).
9. **Nombre de pages** : 10, dont 6 sans MiniLibX. Fusion possible si l'auteur veut 9 : `iterations-et-couleurs` dans `iteration-et-echappement`.
10. **Registre** : clé `fract-ol` (slug intra `42cursus-fract-ol`) ; `TRONC_COMMUN` liste aussi `42adv-fract-ol` : à relier en alias.
11. **Erratum so_long (5.A.10)** : à décider par l'auteur (corriger la page `evenements-et-boucle` et la carte so_long, ou ajouter une note « selon la version de la MiniLibX »).

### 5.C Errata et rulings de la branche `concepts-fractol`

Tirés des relectures des tâches 2 à 11. Le corps de la carte n'est pas réécrit : les errata ci-dessous l'emportent sur lui.

**Errata de la carte**

1. **§1.3 et concept 3, point 6 : `creal` et `cimag` ne demandent pas `-lm`.** Le compilateur les remplace par un accès direct : `nm` ne les trouve pas, et un programme qui n'appelle que `creal` et `cimag` se lie sans `-lm`. Seul `cabs` est appelé dans la libm [testé, relecture tâche 4, `6edcc09`].
2. **Concept 4 et annexe `orbite.sh` (§5.B.5 tranché) : pas de script d'orbite en page.** La relecture stricte de la tâche 5 a classé l'`awk` d'orbite **critique** : avec la prose de la page (s'arrêter à un maximum, classer « borné »), il redonnait la fonction d'itération. Ruling : il est remplacé par `tour`, un seul pas de z² + c en `awk`, sans boucle, sans variable réaffectée, sans module ; chaque appel est écrit à la main avec le résultat du précédent (`7b22d9e`, re-relecture approuvée). `orbite.sh` reste un outil de l'auteur (annexe), jamais en page. La prédiction c = 0.26 sur 30 tours devient de la prose avec les valeurs du banc.
3. **Concept 5, expérience 3 (`div.c`) : seulement `x / w`, `(double)(x / w)` et `(double)x / w`.** Une version `(double)x / w * 3` avec `x` et `w` en variables donnait la ligne de conversion du projet, moins le décalage (relecture tâche 6, I2, `e01167c`).
4. **Concept 5 : le changement de repère en `awk` s'écrit avec le pixel en nombres** (`-2 + 799 * 3 / 800`), sans `-v x -v y` : avec un pixel en paramètre, c'était une fonction de conversion (relecture tâche 6, I1).
5. **Concept 9, annexe `lent.c` : la boucle (x, y) à la taille de la fenêtre laisse la place du rendu.** La relecture stricte de la tâche 10 demande de mesurer sans adresse de pixel : `memset` d'une image entière, et 480 000 `mlx_pixel_put` sur le même pixel (0, 0). Correction en cours au moment du bouclage (autre agent, `image-et-rendu.ts`).
6. **Concept 4, point 4 : « si |z| dépasse 2, la suite part » suppose |c| ≤ 2.** Pour |c| > 2, il faut R² − R ≥ |c| ; « Et ça accélère » donne |zₙ| ≥ |z₀|(|z₀| − 1)ⁿ (relecture tâche 5, I1).
7. **Concept 7, point 1 (précision, pas une erreur) : `DBL_DIG` vaut 15 pour un `double` IEEE 754 ; la norme C n'impose qu'un minimum de 10**, ce que la page dit (relecture tâche 8, M1).

**Errata des pages, corrigés pendant la branche** (pour mémoire)

- `arguments-et-aide` : « au dernier chiffre près » devenu « à une dizaine de décimales près » ; « certains correcteurs acceptent le still reachable » retiré (non sourcé) ; citation de `strtod(3)` réduite à la phrase vérifiée sur manpages.ubuntu.com jammy (le banc n'a pas de man pages).
- `iterations-et-couleurs` : la composante 281 donne `9999119` (sept chiffres) avec `printf "%02X"`, et `999919` avec `<<` et `|`, pas `9999D9`.
- `precision-des-double` : `voisins.c` ramené à deux pixels, sans boucle ; « Mac à puce Apple (relevé hors banc) » ; le `long double` 128 bits de Linux ARM est une donnée de cette carte, non remesurée.
- `souris-et-molette` : bornes des `verif` graphiques resserrées (pire cas mesuré 11 s, docker compris).

**Rulings du contrôleur**

1. **`mul.c` (nombres-complexes) accepté** : une calculatrice de contrôle, un produit par lancement avec le `*` de `<complex.h>`, sans boucle, sans struct, sans `+ c`.
2. **`__muldc3`** : « appel » vrai avec gcc sous Linux aux options par défaut ; la page ajoute `___muldc3` côté clang/macOS et `-ffast-math` qui supprime l'appel.
3. **`<<` et `|` gardés** (iterations-et-couleurs) : notion générale de C, définition du format `0xRRGGBB` ; la relecture d'un octet (`>> 8 & 0xFF`) devient une question papier sans commande ni réponse.
4. **Lien Wikipedia « Double-precision floating-point format » gardé** dans precision-des-double, hors §3 : page générale, sans code de fractale. Coût : un lien à retirer si refusé.
5. **`prerequis` de du-pixel-au-plan = nombres-complexes**, pas iteration-et-echappement : la page dépend du plan, pas de l'itération, et l'ordre pixel → itération n'est pas suggéré.
6. **Renvoi à `/comprendre/so_long/bonus-ennemis-animation`** (image-et-rendu, `gettimeofday` et `mlx_loop_hook`) gardé, hors de la liste R5.
7. **Pas de re-relecture ciblée** pour des corrections de formulation (tâches 2, 3, 6) : la relecture finale couvre.
8. **QCM « renvoyer l'image suffit » (Expose)** gardé dans image-et-rendu : c'est le quiz 3 du concept 9.
9. Rulings du plan appliqués : zoom vers la souris = bonus (§5.B.2) ; `complex.h` permis, expliqué avec deux `double` (§5.B.3) ; a² − b² et 2ab montrés comme définition de z² (§5.B.4) ; pas de lien Wikipedia Mandelbrot/Julia, seulement des valeurs de `c` (§5.B.6) ; prototype des hooks selon la version de la MiniLibX ; la souris par `xdotool` ou `verif: null`.

**Outils de l'index** (tâche 12, 6 au plus, tous de §3.1, aucun avec du code de fractale) : R3 MiniLibX Linux, R4 42 Docs (événements), R6 BetterExplained, R9 Floating-Point Guide, R10 `complex(7)` et `strtod(3)`. Écartés : R7 Numberphile (non revue), R8 Wikipedia (pseudo-code), R2 (déjà cité dans vue-ensemble), R11 (PDF de la norme, cité par numéro de section).

### 5.D À faire valider par l'auteur (description de la PR)

1. Le lien Wikipedia IEEE 754 de precision-des-double (ruling 4).
2. `mul.c` dans nombres-complexes, que la page invite à recopier (ruling 1).
3. `<<` et `|` dans iterations-et-couleurs (ruling 3), **et** le dégradé linéaire rang / maximum entre deux couleurs, donné en prose pas à pas sur un exemple (c = 0.26, max 50 : « chaque composante avance de la même fraction de son propre écart », « la fraction était rang de sortie sur maximum »). Si refus : retirer la phrase générale et garder l'exemple chiffré (QCM 5 à reformuler sur les nombres).
4. La fonction `tour` d'iteration-et-echappement : un pas de z² + c en `awk`, c'est-à-dire la ligne centrale du calcul (§5.B.4), même sans boucle.
5. `___muldc3` (clang) et `-ffast-math` : écrits en page **sans vérification au banc**.
6. Le prérequis nombres-complexes de du-pixel-au-plan (ruling 5).
7. Le changement de repère complet sur deux pixels en une ligne `awk` (du-pixel-au-plan, §5.B.4).
8. Le renvoi à `bonus-ennemis-animation` (ruling 6).
9. Les liens so_long, qui attendent la fusion de la PR so_long (les slugs existent sur `concepts-so_long`) : `/comprendre/so_long/minilibx-compiler-et-ouvrir`, `images-et-tuiles`, `evenements-et-boucle`, `fermer-proprement`, `bonus-ennemis-animation`.
10. L'erratum so_long sur le prototype des hooks (5.A.10, 5.B.11), toujours ouvert.
11. Bonus : l'explication d'un QCM donne un bon rectangle chiffré du zoom vers la souris, et un indice (« fraction de la largeur ») guide la méthode ; « les images du Burning Ship en ligne ne sont pas toutes dans le même sens » n'est pas sourcé. (Le constat non sourcé a été retiré depuis ; la relecture stricte a gardé le rectangle et l'indice.)
12. image-et-rendu : relecture stricte corrigée (erratum 5) ; `remplir()` remplacée par un `memset` et 4 800 appels sur le pixel (0, 0) ; l'espace de « Crash » est corrigée.
13. Pire cas des `verif` graphiques, calculé sur les commandes (relecture finale M5, M6) : ramené sous ~15 s, compilation comprise. `masque-0` : programme `timeout 6` (3 + 2 × 6) ; `envois` : `timeout 4` sur chaque programme (3 + 4 + 4), et le mode `pixel` ne fait plus que 4 800 `mlx_pixel_put` (6 lignes) au lieu de 480 000, qui restent un calcul en prose : la sortie ne dépend plus d'aucune durée ; `image-neuve` : valgrind sous `timeout 12` (3 + 12 ; 6 à 7 s mesurées à 4 bancs en parallèle).
14. Les 6 outils retenus.
15. Le test d'arrêt se déduit des pages, en prose comme mathématiques : seuil 2 (« dès que |z| dépasse 2 »), `>` et pas `≥`, un maximum de tours (iteration-et-echappement), et a² + b² > 4 dans la réponse d'un QCM de nombres-complexes, repris par image-et-rendu et precision-des-double. Aucune boucle écrite. La forme « |z|² > 16 si tu compares les carrés » a été retirée du défi d'iteration-et-echappement.
16. La boucle sur tous les pixels et l'adresse `y × size_line + x × (bits_per_pixel / 8)` sont fournies par so_long images-et-tuiles (`voir()`, l. 31-37, et la prose l. 257 sur `concepts-so_long`), vers laquelle renvoient image-et-rendu, du-pixel-au-plan et iterations-et-couleurs : c'est le maillon qui ferme la chaîne de bout en bout. Rien n'est changé dans so_long sur cette branche ; l'auteur décide s'il adoucit `voir()` dans la PR so_long (par exemple en ne relisant que quelques pixels nommés).
17. Zoom vers le centre (du-pixel-au-plan) : deux exemples chiffrés (largeur 3 / 2 autour de -0.5, et ZOOM4 `-0.5 - 3 / 8`, `-0.5 + 3 / 8`), dont la règle « centre ± largeur / (2 × facteur) » se lit directement.
18. Ordre de fusion : fusionner la PR so_long **avant** celle-ci. Les 5 slugs so_long et les titres de section cités n'existent que sur `concepts-so_long` (point 9), et `scripts/verifier-docs.ts` (`BANCS`, `versions`) comme `src/partage/docs.ts` (`PROJETS_DOCS`) sont modifiés aux mêmes lignes par les deux branches : conflit textuel à la seconde fusion, à résoudre en gardant les deux entrées. Le Dockerfile du banc so_long est identique octet pour octet (pas de conflit de contenu).

---

## Annexe A : programmes du banc

Ils **appellent** la MiniLibX, `strtod`, `atof`, `printf`, `nextafter`, `sqrt`, `log`, `cabs`, ou calculent l'orbite d'**un seul point** en `awk`. Aucun ne parcourt une image en calculant une fractale ; `lent.c` remplit une image d'**une seule** couleur.

Lancement : un script par groupe, dans l'image `horizon-docs-verif-so_long:22.04-amd64`, dossier du banc monté en `/w` :

```sh
#!/bin/bash
# run.sh : usage ./run.sh tN.sh
d=$(cd "$(dirname "$0")" && pwd)
docker run --rm --init --platform linux/amd64 -v "$d":/w -w /w horizon-docs-verif-so_long:22.04-amd64 timeout 120 bash --posix "$1"
```

- `t1.sh` : souris (`souris.c`, `xdotool`), prototype du hook (`type.c`) contre les deux `mlx.h` ;
- `t2.sh` : orbites, pixels, division entière, précision (`double`, puis `float`), `strtod`, `-lm`, `complex.h`, keysyms ;
- `t3.sh` : `lent.c`, valgrind.

`mlx-intra/` est le contenu de `minilibx-linux.tgz` du dépôt `ARuzgar/42-Subjects` (`Cursus/fract-ol/Extras/`), sans son `.git`. Hors banc : `precision.c`, `lm.c`, `conv.c` relancés sur l'hôte macOS (`cc -Wall -Wextra -Werror`), `precision.c` dans `horizon-libft-verif:22.04` (arm64) ; `uvx norminette cplx.c souris.c` (norminette 3.3.60) : seulement `INVALID_HEADER` pour `cplx.c` (les erreurs de `souris.c`, `typedef` et fonction trop longue, sont celles d'un programme jouet).

Mesure d'une commande de page (0,49 s) :

```sh
docker run --rm --init --platform linux/amd64 horizon-docs-verif-so_long:22.04-amd64 bash --posix -c "awk -v cr=1 -v ci=0 'BEGIN { zr = 0; zi = 0; for (k = 0; k <= 4; k++) { printf \"z%d = %g %+gi\n\", k, zr, zi; t = zr*zr - zi*zi + cr; zi = 2*zr*zi + ci; zr = t } }'"
# z0 = 0 +0i / z1 = 1 +0i / z2 = 2 +0i / z3 = 5 +0i / z4 = 26 +0i
```


### `t1.sh`

```sh
set -u
M="-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11"
CC="cc -Wall -Wextra -Werror"
Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done
$CC souris.c -o /tmp/s $M || exit 1
for mode in mouse hook0 hook4 relache; do
  echo "== $mode"
  timeout 10 /tmp/s $mode > /tmp/out 2>&1 & P=$!
  id=$(xdotool search --sync --name '^souris$' | head -1)
  sleep 0.5
  xdotool mousemove --window $id 100 50; sleep 0.2
  xdotool click 4; sleep 0.2; xdotool click 5; sleep 0.2
  xdotool mousemove --window $id 300 250; sleep 0.2
  xdotool click 4; sleep 0.2; xdotool click 1; sleep 0.2
  xdotool click 6; sleep 0.2; xdotool click 7; sleep 0.2
  xdotool windowfocus --sync $id 2>/dev/null; xdotool key --window $id Escape; sleep 0.5
  wait $P; echo "exit $?"; cat /tmp/out
done
echo "== type.c, mlx.h du banc (f07d00f)"; $CC -c type.c -I/opt/minilibx-linux -o /tmp/t.o 2>&1 | grep -E 'error|note' | head -3; echo "code $?"
echo "== type.c, mlx.h de l'archive de l'intra (7dc53a4)"; $CC -c type.c -Imlx-intra -o /tmp/t.o 2>&1 | head -3 && echo "compile : OK"
kill $x
```

### `t2.sh`

```sh
set -u
CC="cc -Wall -Wextra -Werror"
echo "### versions"; cc --version | head -1; awk -W version 2>&1 | head -1; uname -m
for c in "0 0" "-1 0" "1 0" "0 1" "-2 0" "0.25 0"; do echo "### orbite c = $c, 6 iterations"; sh orbite.sh $c 6; done
echo "### orbite c = 0.26 0, 30 iterations (dernieres lignes)"; sh orbite.sh 0.26 0 30 | tail -6
echo "### premier |z| > 2 (lu par un second awk sur 400 lignes)"; for c in 0.26 0.251 0.2501 0.25; do sh orbite.sh $c 0 400 | awk -v c=$c '$NF > 2 { print "c = " c " : " $1; t = 1; exit } END { if (!t) print "c = " c " : jamais en 400" }'; done
echo "### Julia c = -1 : z0 = 1.5"; sh orbite.sh -1 0 5 1.5 0
echo "### Julia c = -1 : z0 = 1.7"; sh orbite.sh -1 0 5 1.7 0
echo "### pixels 800x600, [-2,1] x [-1.2,1.2]"; for p in "0 0" "799 599" "400 300" "0 600"; do sh pixel.sh 800 600 $p -2 1 -1.2 1.2; done
echo "### pixels 800x800, [-2,1] x [-1.2,1.2]"; sh pixel.sh 800 800 1 0 -2 1 -1.2 1.2; sh pixel.sh 800 800 0 1 -2 1 -1.2 1.2
echo "### division entiere"; printf '#include <stdio.h>\nint main(void){int x = 400, w = 800; printf("x / w = %%d, (double)x / w = %%g\\n", x / w, (double)x / w); return 0;}\n' > /tmp/d.c; $CC /tmp/d.c -o /tmp/d && /tmp/d
echo "### precision"; $CC precision.c -o /tmp/p -lm && /tmp/p
echo "### awk 1 + 1e-16 == 1"; awk 'BEGIN { print (1 + 1e-16 == 1), (1 + 1e-15 == 1) }'
echo "### conv"; $CC conv.c -o /tmp/c && /tmp/c 0.285 -0.01 1e3 abc 0.1.2 " 0.5" +.5 . -0 nan inf 0x1p-2 "" 1,5
echo "### lm sans -lm"; $CC lm.c -o /tmp/l 2>&1 | grep -E 'undefined' | head -2
echo "### lm avec -lm"; $CC lm.c -o /tmp/l -lm && /tmp/l 2
echo "### -lm avant le .c"; $CC -lm lm.c -o /tmp/l2 2>&1 | grep -E 'undefined' | head -1
echo "### complexe"; $CC cplx.c -o /tmp/x 2>&1 | grep undefined; $CC cplx.c -o /tmp/x -lm && /tmp/x && /tmp/x 1 && nm /tmp/x | grep -E 'muldc3|cabs'
echo "### fleches"; grep -E '#define XK_(Left|Up|Right|Down|KP_Add|KP_Subtract|plus|minus) ' /usr/include/X11/keysymdef.h
echo "### float"; $CC flottant.c -o /tmp/f && /tmp/f
```

### `t3.sh`

```sh
M="-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11"
Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
for k in 1 2 3 4 5 6 7 8 9 10; do xdpyinfo >/dev/null 2>&1 && break; sleep 0.5; done
cc -Wall -Wextra -Werror lent.c -o /tmp/lent $M && for r in 1 2 3; do /tmp/lent; done
echo "### valgrind"; valgrind /tmp/lent 2>&1 | grep -E 'in use at exit|All heap'
for c in 0.26 0.2501 0.251; do sh orbite.sh $c 0 400 | awk '$NF>2{print "c='$c' : premier |z|>2 a", $1; exit}'; done
kill $x
```

### `souris.c`

```c
/* Affiche ce que reçoit un hook de souris. Rien à voir avec une fractale.
   ./souris mouse | hook0 | hook4 | relache ; ESC quitte. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "mlx.h"

typedef struct s_app
{
	void	*mlx;
	void	*win;
}	t_app;

static int	appui(int b, int x, int y, void *p)
{
	t_app	*a;
	int		px;
	int		py;

	a = p;
	printf("ButtonPress : bouton %d, x %d, y %d\n", b, x, y);
	if (b == 1)
	{
		mlx_mouse_get_pos(a->mlx, a->win, &px, &py);
		printf("mlx_mouse_get_pos : x %d, y %d\n", px, py);
	}
	fflush(stdout);
	return (0);
}

static int	relache(int b, int x, int y, void *p)
{
	(void)p;
	printf("ButtonRelease : bouton %d, x %d, y %d\n", b, x, y);
	fflush(stdout);
	return (0);
}

static int	touche(int k, void *p)
{
	t_app	*a;

	a = p;
	if (k == 65307)
	{
		printf("ESC : mlx_loop_end\n");
		mlx_loop_end(a->mlx);
	}
	return (0);
}

int	main(int ac, char **av)
{
	t_app	a;

	if (ac != 2)
		return (2);
	a.mlx = mlx_init();
	if (!a.mlx)
		return (1);
	a.win = mlx_new_window(a.mlx, 400, 300, "souris");
	if (!strcmp(av[1], "mouse"))
		mlx_mouse_hook(a.win, appui, &a);
	else if (!strcmp(av[1], "hook0"))
		mlx_hook(a.win, 4, 0, appui, &a);
	else if (!strcmp(av[1], "hook4"))
		mlx_hook(a.win, 4, 1L << 2, appui, &a);
	else if (!strcmp(av[1], "relache"))
	{
		mlx_mouse_hook(a.win, appui, &a);
		mlx_hook(a.win, 5, 1L << 3, relache, &a);
	}
	mlx_key_hook(a.win, touche, &a);
	mlx_loop(a.mlx);
	mlx_destroy_window(a.mlx, a.win);
	mlx_destroy_display(a.mlx);
	free(a.mlx);
	printf("sortie propre\n");
	return (0);
}
```

### `type.c`

```c
/* Un hook de souris qui prend directement un pointeur de structure. */
#include "mlx.h"

typedef struct s_app
{
	void	*mlx;
}	t_app;

static int	molette(int b, int x, int y, t_app *a)
{
	(void)b;
	(void)x;
	(void)y;
	(void)a;
	return (0);
}

int	enregistrer(void *win, t_app *a)
{
	return (mlx_mouse_hook(win, molette, a));
}
```

### `orbite.sh`

```sh
# usage : sh orbite.sh re_c im_c N [re_z0 im_z0]
# Affiche z0, z1 ... zN de z -> z^2 + c pour UN point, sans s'arreter.
awk -v cr="$1" -v ci="$2" -v n="$3" -v zr="${4:-0}" -v zi="${5:-0}" 'BEGIN {
  for (k = 0; k <= n; k++) {
    printf "z%-2d = %12.6f %+12.6f i   |z| = %.6f\n", k, zr, zi, sqrt(zr*zr + zi*zi)
    t = zr*zr - zi*zi + cr; zi = 2*zr*zi + ci; zr = t
  }
}'
```

### `pixel.sh`

```sh
# usage : sh pixel.sh largeur hauteur px py re_min re_max im_min im_max
# Le nombre complexe qui correspond au coin haut-gauche d'UN pixel.
awk -v w="$1" -v h="$2" -v px="$3" -v py="$4" -v a="$5" -v b="$6" -v c="$7" -v d="$8" 'BEGIN {
  printf "pixel (%d, %d) -> %.6f %+.6f i\n", px, py, a + px * (b - a) / w, d - py * (d - c) / h
}'
```

### `precision.c`

```c
/* Ce que peut représenter un double. Pas de fractale ici. */
#include <stdio.h>
#include <float.h>
#include <math.h>

int	main(void)
{
	double	x;
	double	pas;
	int		k;

	printf("sizeof float %zu, double %zu, long double %zu\n",
		sizeof(float), sizeof(double), sizeof(long double));
	printf("FLT_EPSILON %g, DBL_EPSILON %g, LDBL_EPSILON %Lg\n",
		FLT_EPSILON, DBL_EPSILON, LDBL_EPSILON);
	printf("FLT_DIG %d, DBL_DIG %d, LDBL_DIG %d\n", FLT_DIG, DBL_DIG, LDBL_DIG);
	printf("0.1 = %.20f\n", 0.1);
	printf("0.1 + 0.2 == 0.3 ? %d (0.1 + 0.2 = %.17g)\n", 0.1 + 0.2 == 0.3, 0.1 + 0.2);
	printf("nextafter(1.0, 2.0) - 1.0 = %g\n", nextafter(1.0, 2.0) - 1.0);
	printf("nextafter(-0.75, 0) + 0.75 = %g\n", nextafter(-0.75, 0.0) + 0.75);
	x = -0.75;
	pas = 3.0 / 800;
	k = 0;
	while (x + pas != x)
	{
		pas /= 2;
		k++;
	}
	printf("x = -0.75, pas de depart 3/800 : x + pas == x apres %d divisions par 2 (pas = %g)\n", k, pas);
	return (0);
}
```

### `flottant.c`

```c
/* Même mesure que precision.c, en float. */
#include <stdio.h>

int	main(void)
{
	float	x;
	float	pas;
	int		k;

	x = -0.75f;
	pas = 3.0f / 800;
	k = 0;
	while (x + pas != x)
	{
		pas /= 2;
		k++;
	}
	printf("float : x + pas == x apres %d divisions par 2 (pas = %g)\n", k, pas);
	return (0);
}
```

### `conv.c`

```c
/* strtod de la libc, pour observer : ce que le sujet n'autorise pas dans fractol. */
#include <stdio.h>
#include <stdlib.h>

int	main(int ac, char **av)
{
	char	*fin;
	double	v;
	int		i;

	i = 1;
	while (i < ac)
	{
		v = strtod(av[i], &fin);
		printf("[%s] -> %.17g, reste [%s], atof %.17g\n", av[i], v, fin, atof(av[i]));
		i++;
	}
	return (0);
}
```

### `lm.c`

```c
#include <stdio.h>
#include <stdlib.h>
#include <math.h>

int	main(int ac, char **av)
{
	double	x;

	x = 0;
	if (ac > 1)
		x = atoi(av[1]);
	printf("sqrt %g, log %g\n", sqrt(x), log(x));
	return (0);
}
```

### `cplx.c`

```c
/* Le type complexe du C99, pour observer : produit, module, parties. */
#include <stdio.h>
#include <complex.h>

int	main(int ac, char **av)
{
	double complex	a;
	double complex	b;

	(void)av;
	a = ac + 2.0 * I;
	b = a * a;
	printf("a = %g%+gi, a*a = %g%+gi, |a| = %g\n",
		creal(a), cimag(a), creal(b), cimag(b), cabs(a));
	return (0);
}
```

### `lent.c`

```c
/* Le même carré gris de 400 x 400 : pixel par pixel dans la fenêtre,
   puis dans une image envoyée d'un coup. Une seule couleur, pas de fractale. */
#include <stdio.h>
#include <stdlib.h>
#include <sys/time.h>
#include "mlx.h"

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
	if (!mlx)
		return (1);
	win = mlx_new_window(mlx, 400, 400, "lent");
	img = mlx_new_image(mlx, 400, 400);
	p = mlx_get_data_addr(img, &v[0], &v[1], &v[2]);
	t = ms();
	i = -1;
	while (++i < 400 * 400)
		mlx_pixel_put(mlx, win, i % 400, i / 400, 0x808080);
	printf("160000 mlx_pixel_put : %ld ms\n", ms() - t);
	t = ms();
	i = -1;
	while (++i < 400 * 400)
		*(unsigned int *)(p + (i / 400) * v[1] + (i % 400) * (v[0] / 8)) = 0x808080;
	mlx_put_image_to_window(mlx, win, img, 0, 0);
	mlx_do_sync(mlx);
	printf("160000 pixels dans l'image + 1 mlx_put_image_to_window : %ld ms\n", ms() - t);
	mlx_destroy_image(mlx, img);
	mlx_destroy_window(mlx, win);
	mlx_destroy_display(mlx);
	free(mlx);
	return (0);
}
```
