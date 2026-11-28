# miniRT : carte pédagogique (matière pour Horizon)

> Règle de cette carte (« règle anti-corrigé ») : on explique les mathématiques et les mécanismes, on fait **calculer à la main** sur **un** rayon et **un** objet, et on vérifie l'arithmétique au banc par une ligne `awk` (ou un petit `main` C) **aux nombres écrits en dur**, sans paramètre, sans boucle, sans fonction réutilisable. On ne donne **jamais** : un ray tracer (ni la boucle sur les pixels, ni une fonction d'intersection qui prend un rayon et un objet, ni une fonction d'éclairage assemblée, ni le calcul du repère de la caméra pour une direction quelconque), ni un parser de `.rt` (ni découpage d'une ligne, ni conversion d'un champ, ni contrôle des bornes écrit en code). Les fichiers `.rt` du banc ne sont lus que par `od` et `awk '{print NF}'`, pour **observer**. La MiniLibX se montre sur des programmes jouets ; tout ce que so_long, FdF et fract-ol expliquent déjà (fenêtre, images, `size_line`, `0xRRGGBB`, touches, croix, fermeture, valgrind, conversion d'un nombre à virgule, précision des `double`) est **renvoyé** vers leurs pages, pas répété. Bout à bout, les pages ne doivent pas redonner le programme (§5.B.1).
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet **v10.0** fourni par l'auteur (version de l'intra, PDF créé le 2026-01-07).
> - **[fiche]** : lu dans la **transcription** publique de la feuille de correction (dépôt wormav, voir 2.1 ; pas de capture pour ce projet).
> - **[man]** : lu dans une man page de la MiniLibX (dossier `man/man3` de 42Paris/minilibx-linux), dans `mlx.h`, ou dans une man page Linux (lien en §3).
> - **[source]** : lu dans le code source de la MiniLibX Linux (commit `f07d00f`, celui du banc).
> - **[lu]** : lu dans une ressource publique citée en §3 (Wikipedia, Ray Tracing in One Weekend, copies du sujet, tester, cartes Horizon).
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous.
> - **[déduit]** : mon raisonnement ou un calcul fait à la main, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-11-08.
>
> **Banc de test** : le banc de so_long, **partagé**, sans paquet ajouté (pas de `scripts/verifier-docs-minirt.Dockerfile`).
> - **amd64 + X11** : image `horizon-docs-verif-so_long:22.04-amd64` (Dockerfile `scripts/verifier-docs-so_long.Dockerfile` de la branche `concepts-so_long`, non recopié ici). Ubuntu 22.04, `cc` = gcc **11.4.0**, glibc **2.35**, valgrind **3.18.1**, bash **5.1.16**, **mawk 1.3.4 20200120** (le seul `awk` de l'image ; ni `bc`, ni `python3`, ni `xwd`), Xvfb, `xdotool`, `x11-utils`, et la **MiniLibX Linux** de 42Paris au commit **`f07d00f07c5c`** compilée dans `/opt/minilibx-linux` (le dossier n'a plus son `.git` : le commit vient de l'`ARG MLX_COMMIT` du Dockerfile). Lancée avec `--platform linux/amd64` sur un Mac à puce Apple, donc **émulée par Rosetta**.
> - Pas d'arm64 ni de macOS : rien de ce qui est mesuré ici ne dépend de l'architecture ou des numéros de fd ; la MiniLibX macOS n'est ni compilée ni lancée (même réserve que so_long §5.A.6).
> - Forme de lancement des pages : `docker run --rm --init --platform linux/amd64 IMAGE bash --posix -c '<commande>'`. Une commande graphique lance `Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9`, attend `xdpyinfo` (10 essais de 0,5 s, puis `|| { echo "Xvfb absent"; exit 1; }`), lance le programme sous `timeout`, puis `kill $x`. Jamais `xvfb-run` en fin de commande (piège de banc, carte so_long en-tête).
> - **Durées mesurées** (machine chargée : load average 4 à 7, d'autres bancs tournaient en parallèle) : un script `awk` de calculs **0,9 à 1,6 s** docker compris ; compiler et lancer quatre petits programmes C **2,4 à 3,9 s** ; la seule expérience graphique (`t5.sh`, Xvfb + `xdotool`) **3,4 à 3,7 s**, mesurée six fois (pire cas des attentes : environ 17 s, Annexe A). Toutes sous les 20 s du vérificateur, avec des attentes bornées (`timeout`, boucles de 10 ou 20 essais).
>
> **Ce que le banc ne sait pas faire** : voir une image (pas d'écran), minimiser, recouvrir ou redimensionner une fenêtre comme le fait la fiche (pas de gestionnaire de fenêtres), juger si un rendu est « without glitching ». Et cette carte **ne rend aucune scène** (règle ci-dessus) : aucune image de miniRT n'est calculée au banc.
>
> Lancement : `./run.sh ./tN.sh` (Annexe A), un script par groupe d'essais.

---

## 1. Sujet

### 1.0 Version de l'intra : 10.0 (PDF fourni par l'auteur) [sujet]

Le PDF fait **21 pages** (20 numérotées ; `pdfinfo` : créé le 2026-01-07, comme les PDF de so_long, FdF et fract-ol). Titre « miniRT », sous-titre « My first RayTracer with MiniLibX », « Version: 10.0 ». Résumé : « This project is an introduction to the beautiful world of Raytracing. Once completed, you will be able to render simple computer-generated images, and you will never be afraid of implementing mathematical formulas again. »

| Chapitre | Titre | Page |
|---|---|---|
| I | Introduction (rasterization contre ray tracing, 1968) | 2 |
| II | Common Instructions | 3 |
| III | AI Instructions | 5 |
| IV | Mandatory part - miniRT | 7 |
| V | Readme Requirements | 12 |
| VI | Bonus part | 13 |
| VII | Examples (huit figures, sans texte technique) | 15 |
| VIII | Submission and peer-evaluation (modification du code pendant la soutenance) | 20 |

Chapitre I, phrase à citer en tête de la Vue d'ensemble : « The main goal of miniRT is to prove to yourself that you can implement any mathematical or physical formulas without being a mathematician. » [sujet]

**Ce qui change par rapport à so_long, FdF et fract-ol v5.0 (à dire en tête de la Vue d'ensemble)** :
- **Une scène décrite dans un fichier**, avec un format imposé « in a strict order » et une exigence d'erreur pour « any misconfiguration of any kind » (1.2) : le parsing pèse ici plus lourd que dans FdF [sujet ; déduit].
- **Un programme de calcul 3D** : rayons, intersections, éclairage, ombres. La MiniLibX ne sert qu'à afficher une image calculée [sujet].
- **`gettimeofday()` autorisé** et « All functions of the math library » (`-lm`) [sujet].
- Rendu : « All your files », Makefile avec `all, clean, fclean, re, bonus` ; libft autorisée [sujet].

### 1.1 Versions (copies publiques)

| Version | Copie | Date | Ce qui diffère de la v10.0 |
|---|---|---|---|
| **8** | PDF, dépôt `ARuzgar/42-Subjects`, `Cursus/miniRT/en.subject.pdf` | `pdfinfo` : 2023-08-30 ; commit du 2023-11-07 | Pas de chapitres « AI Instructions » ni « Readme Requirements », pas de modification en soutenance ; **pas de `gettimeofday()`** ; une règle en plus : « When you change the resolution of the window, the content of the window must remain unchanged and be adjusted accordingly. » ; la scène d'exemple écrit la caméra **`C -50,0,20 0,0,0 70`**, un vecteur d'orientation **nul**, donc impossible à normaliser [lu ; déduit] |
| **8.2** | transcription Markdown, dépôt `Melis-Pablo/minirt`, `minirt.md` | dernier push 2025-02-28 | La règle de résolution a disparu ; la scène d'exemple écrit `C -50,0,20 0,0,1 70` (corrigé) ; toujours pas de `gettimeofday()` [lu] |
| **10.0** | PDF de l'intra (l'auteur) ; une transcription existe chez `gdtknight/miniRT` (non relue) | 2026-01-07 | Référence |

Le reste du texte technique (format de scène, objets, bornes, bonus) est **identique** entre la v8 et la v10.0, à la reformulation près (diff des deux textes, `pdftotext -layout`) [lu]. Écarts à signaler aux étudiants : une copie v8 trouvée en ligne donne une caméra `0,0,0` qu'un parser correct doit **refuser**, et demande une fenêtre redimensionnable que la v10.0 ne demande plus [lu ; déduit].

### 1.2 Partie obligatoire (v10.0) [sujet]

**Tableau de rendu** (mot pour mot) :

| | |
|---|---|
| Program Name | `miniRT` |
| Files to Submit | `All your files` |
| Makefile | `all, clean, fclean, re, bonus` |
| Arguments | `a scene in format *.rt` |
| External Function | `open, close, read, write, printf, malloc, free, perror, strerror, exit.` ; « All functions of the math library. (Man page: man math.h or man 3 math. Don't forget to compile with the -lm flag). » ; « All functions of the MinilibX library. » ; `gettimeofday()` |
| Libft authorized | `Yes` |
| Description | « The goal of your program is to generate images using the Raytracing protocol. Those computer-generated images will each represent a scene, as seen from a specific angle and position, defined by simple geometric objects, and each with its own lighting system. » |

**Contraintes** (liste exacte, mot pour mot) :
- « You must use the miniLibX library, either the version that is available on the operating system, or from its sources. If you choose to work with the sources, you will need to apply the same rules for your libft as those written above in Common Instructions part. »
- « The management of your window must remain fluid: switching to another window, minimization, etc. »
- « You need at least these three simple geometric objects: plane, sphere, cylinder. »
- « If applicable, all possible intersections and the insides of the objects must be handled correctly. »
- « Your program must be able to resize the unique properties of objects: diameter for a sphere and the width and height for a cylinder. »
- « Your program must be able to apply translation and rotation transformations to objects, lights, and cameras (except for spheres and lights that cannot be rotated). »
- « Light management: spot brightness, hard shadows, ambient lighting (objects are never completely in the dark). You must implement ambient and diffuse lighting. »
- Fenêtre : « Pressing ESC must close the window and quit the program cleanly. » ; « Clicking on the red cross on the window frame must close the window and quit the program cleanly. » ; « The use of images from the minilibX library is strongly recommended. »
- « Your program must take as its first argument a scene description file with the .rt extension. »

**Format de la scène** (mot pour mot) :
- « Each type of element can be separated by one or more line breaks. »
- « Each type of information from an element can be separated by one or more spaces. »
- « Each type of element can be set in any order in the file. »
- « Elements defined by a capital letter can only be declared once in the scene. »
- « The first piece of information for each element is the type identifier (composed of one or two characters), followed by all specific information for each object in a strict order such as: »

| Élément | Exemple du sujet | Champs, dans l'ordre (mot pour mot) |
|---|---|---|
| Ambient lighting | `A 0.2 255,255,255` | « ambient lighting ratio in the range [0.0,1.0] » ; « R, G, B colors in the range [0-255] » |
| Camera | `C -50.0,0,20 0,0,1 70` | « x, y, z coordinates of the viewpoint » ; « 3D normalized orientation vector, in the range [-1,1] for each x, y, z axis: 0.0,0.0,1.0 » ; « FOV: Horizontal field of view in degrees in the range [0,180] » |
| Light | `L -40.0,50.0,0.0 0.6 10,0,255` | « x, y, z coordinates of the light point » ; « the light brightness ratio in the range [0.0,1.0] » ; « (unused in mandatory part) R, G, B colors in the range [0-255] » |
| Sphere | `sp 0.0,0.0,20.6 12.6 10,0,255` | « x, y, z coordinates of the sphere center » ; « the sphere diameter » ; « R,G,B colors in the range [0-255] » |
| Plane | `pl 0.0,0.0,-10.0 0.0,1.0,0.0 0,0,225` | « x, y, z coordinates of a point in the plane » ; « 3D normalized normal vector, in the range [-1,1] for each x, y, z axis » ; « R,G,B colors in the range [0-255] » |
| Cylinder | `cy 50.0,0.0,20.6 0.0,0.0,1.0 14.2 21.42 10,0,255` | « x, y, z coordinates of the center of the cylinder » ; « 3D normalized vector of axis of cylinder, in the range [-1,1] for each x, y, z axis » ; « the cylinder diameter » ; « the cylinder height » ; « R, G, B colors in the range [0,255] » |

**Scène minimale du sujet** (mot pour mot, espacements compris à l'alignement près) :

```
A    0.2                                    255,255,255

C    -50,0,20     0,0,1      70
L    -40,0,30                0.7            255,255,255

pl   0,0,0        0,1.0,0                   255,0,225
sp   0,0,20                  20             255,0,0
cy   50.0,0.0,20.6 0,0,1.0   14.2   21.42   10,0,255
```

- Erreurs : « If any misconfiguration of any kind is encountered in the file, the program must exit properly and return "Error\n" followed by an explicit error message of your choice. »
- Soutenance : « For the defense, it would be ideal for you to have a whole set of scenes focused on what is functional, to facilitate the control of the elements to create. »

**Ce que montre vraiment la scène minimale** [déduit ; arithmétique testée, `t2.sh`] : la caméra est en (-50, 0, 20) et regarde vers +z. Le centre de la sphère est en (0, 0, 20) : vu de la caméra, à **90°** de la direction de visée, avec un rayon apparent de **11,54°** ; le cylindre est à **89,66°**. Le FOV horizontal de 70° ne couvre que 35° de chaque côté : **ni la sphère ni le cylindre ne sont dans l'image**. Le plan `pl 0,0,0 0,1.0,0` est le plan y = 0, et la caméra (y = 0) est **dans** ce plan : (P0 - O)·n = 0, la lumière aussi. Ce calcul ne dépend d'aucune convention d'axes (seulement d'angles entre vecteurs). Conséquence pour les pages : la scène du sujet n'est **pas** une scène de test ; une image vide ou presque n'y prouve rien [déduit].

**Ce que le sujet ne dit pas** (relu en entier, pour ne rien lui attribuer) [sujet ; déduit] :
- **Orientation des axes** : ni quel axe est « en haut », ni main droite ou gauche, ni où est le haut de l'image quand la caméra regarde vers le haut. La scène d'exemple suggère y vers le haut (plan de normale `0,1,0` sous la sphère), sans le dire.
- **« normalized » avec trois décimales** : `0.577,0.577,0.577` a pour norme **0,999393** ; aucune tolérance n'est donnée, ni s'il faut refuser ou renormaliser un vecteur de norme ≠ 1 [testé, `t1.sh`].
- **Bornes du FOV** : `[0,180]` en notation fermée, mais 0 et 180 sont dégénérés (concept 4).
- **Présence obligatoire** de `A`, `C`, `L` : « can only be declared once » interdit les doublons, rien n'impose leur présence. Sans `C`, pas d'image possible [déduit].
- **Diamètre, hauteur, coordonnées** : aucune borne (zéro, négatif, énorme) ; **couleurs** : « [0-255] » sans dire « entiers » ; **lumière** : la couleur doit être présente dans le format mais est « unused » dans la partie obligatoire.
- **« center of the cylinder »** : milieu de l'axe ou centre d'une base ? Le texte ne tranche pas ; les deux lectures donnent des images différentes (concept 7) [déduit ; testé `t3.sh` R3].
- **Tabulations, commentaires, `\r`, champs collés** : seul « one or more spaces » est écrit.
- **Espaces après les virgules** : le texte descriptif écrit les couleurs « 255, 255, 255 » et « 10, 0, 255 » (avec espaces), toutes les lignes d'exemple `255,255,255` (sans). Avec « one or more spaces » comme séparateur de champs, `255, 255, 255` ferait trois champs. Les exemples font foi pour le format [sujet ; déduit].
- **« return "Error\n" »** : ni le flux (stdout ou stderr), ni le code de sortie ; le verbe « return » ne décrit pas un retour de fonction (même formule que so_long, so_long §5.C.1).
- **Transformations** : « must be able to apply translation and rotation transformations » ne dit pas si c'est **en éditant la scène** ou **en direct au clavier**. Les tests de la fiche se font en écrivant la scène (2.1) [fiche ; déduit].
- **Intérieur des objets** : « the insides of the objects must be handled correctly » ne dit pas ce qu'on doit voir depuis l'intérieur d'une sphère (concept 5).
- **Taille de la fenêtre** : libre ; aucune résolution imposée en v10.0 (la v8 parlait de redimensionner, 1.1).

### 1.3 Fonctions externes autorisées [sujet]

`open, close, read, write, printf, malloc, free, perror, strerror, exit`, toute la bibliothèque mathématique (`-lm`), toute la MiniLibX, `gettimeofday`, la libft. Pas d'`atof`, pas de `strtod` : la conversion des nombres à virgule est à écrire (renvoi fract-ol `arguments-et-aide`, même interdiction) [sujet ; déduit].

- **`-lm`** : un `sqrt` sur une valeur connue à l'exécution ne se lie pas sans `-lm` : `undefined reference to 'sqrt'` [testé, `lm.c`]. (fract-ol a montré la même chose pour `cabs`, fract-ol §1.3.)
- **« man 3 math »** : absente d'Ubuntu 22.04 (fract-ol §5.A.12) ; `man math.h` (`math.h(0P)`) vient du paquet `manpages-posix-dev` [à vérifier au cluster].
- **`tan`** : présent dans la libm, **absent de mawk** (« function tan never defined ») : les pages calculent sin/cos en `awk` [testé, `t1.sh`].

### 1.4 Bonus (chapitre VI) [sujet]

Liste exacte : « Add specular reflection to achieve a full Phong reflection model. » ; « Color disruption: checkerboard pattern. » ; « Colored and multi-spot lights. » ; « One other second-degree object: cone, hyperboloid, paraboloid.. » ; « Handle bump map textures. »

- Encadré : « Bonuses will be evaluated only if your mandatory part is perfect. By perfect we naturally mean that it needs to be complete, that it cannot fail, even in cases of nasty mistakes like wrong uses, etc. »
- Encadré : « You are allowed to use other functions and add features to your scene description to complete the bonus part, as long as their use is justified during your evaluation. You are also allowed to modify the expected scene file format to fit your needs. Be smart! »
- Introduction du chapitre : « If you want to do bigger bonuses, we strongly advise you to recode a new ray tracer later in your developer life after this little one is finished and fully functional. »

### 1.5 Chapitres III, V, VII, VIII [sujet]

- **III « AI Instructions »** : texte générique, le même que dans les cartes gnl et minishell ; son dernier exemple parle encore de pipes (« It compiles, but I can't explain how it handles pipes »). Rien de propre à miniRT.
- **V « Readme Requirements »** : première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec l'usage de l'IA) ; « Your README must be written in English. » « Any required additions will be explicitly listed below. » : **rien n'est listé** pour miniRT.
- **VII « Examples »** : huit figures légendées (« A sphere, one spot, some shine (optional). », « A cylinder, one spot. », « A cone (optional), a plane, one spot. », « A bit of everything, including 2 planes. », « Same scene different camera. », « This time with shadows. », « With multiple spots. », « And finally, with multiple spots and a shiny checkered (optional) sphere in the middle. »). La fiche renvoie à l'une d'elles (2.1).
- **VIII « Submission and peer-evaluation »** : modification possible en soutenance, « a minor behavior change, a few lines of code to write or rewrite, or an easy-to-add feature », « feasible within a few minutes », « if it is mentioned in the evaluation guidelines ».

### 1.6 Règles communes (chapitre II) qui comptent pour miniRT [sujet]

- Norm, bonus compris ; une erreur = 0.
- « Your functions should not quit unexpectedly (segmentation fault, bus error, double free, etc.) except for undefined behavior. » Une scène piégée ne doit donc jamais faire planter le programme.
- « All heap-allocated memory must be properly freed when necessary. Memory leaks will not be tolerated. » : chemins d'erreur du parsing compris (une scène refusée à la ligne 40 a déjà alloué les 39 premières) [déduit].
- Makefile : `-Wall -Wextra -Werror`, `cc`, pas de relink ; règle `bonus` ; « Bonuses must be placed in _bonus.{c/h} files » ; libft compilée par son propre Makefile ; MiniLibX en sources : « the same rules » [sujet].

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, dossier `Cursus/MiniRT` (<https://github.com/wormav/42_eval/tree/main/Cursus/MiniRT>). Contrairement à get_next_line (capture datée), il n'y a **que** la transcription `index.html`, **en anglais**, **sans capture ni date** ; commit unique du **2025-01-30**. Indice d'âge : elle renvoie à « illustration V.6 page 10 of the subject » ; dans la v8, « Figure V.6: This time with shadows » est à la page 15 ; dans la v10.0, c'est la Figure **VII.6**, page 18. La fiche est donc **antérieure à la v8** [fiche ; lu ; déduit]. Pièces jointes listées : `subject.pdf`, `minilibx_opengl.tgz`, `minilibx_mms_20200219_beta.tgz` (deux archives **macOS**). Contenu [fiche] :

- **Introduction et Guidelines** : les mêmes que les autres projets (dépôt cloné, alias, fuites vérifiées avec « leaks, valgrind, or e_fence »).
- **Mandatory part**, blocs Yes/No :
  - « Executable name » : compile « without re-link », exécutable `miniRT`.
  - « Configuration file » : « Check that you can configure camera, light, the ambient light ratio and simple objects in the configuration file in accordance with the format described in the subject. Also check that the program returns an error and exits properly when the configuration file is misconfigured or if the filename doesn't end with the `.rt` extension. » **Éliminatoire** : « If not, the defence is over and the final grade will be 0. »
  - « Technical elements of the display » : une fenêtre s'ouvre et reste ouverte ; la cacher en partie ou en entier par une autre fenêtre ou le bord de l'écran, la minimiser puis la restaurer : « the window's content must remain consistant » ; « When you change the window resolution, the window's content must remain consistant. » ; ESC ou la croix : « exits the program properly ».
  - « The Basic Shapes » : « Place a sphere at the coordinates {0, 0, 0} » ; « Place a plane with a 'z' value of null » ; « Place a cylinder extending along the y axis » ; caméra face à l'objet, « visible and displayed without glitching ».
  - « Translations and rotations » : deux sphères en {0, 0, 0}, puis « put a translation on one of the two spheres oriented in a direction parallel to the camera's, of a greater distance than the sphere's diameter » ; un cylindre selon y, puis « put a 90° rotation (PI/2 radian) along the z axis ».
  - « Multi-objects » : objets qui se coupent (« especially where both object intersect ») ; le même objet plusieurs fois (« two cylinders, two spheres and a plane »).
  - « Camera's position and direction » : caméra sur l'axe **x**, sur l'axe **y**, sur l'axe **z**, puis « at a random location which isn't on any axis or a diagonal », chaque fois « pointed towards the coordinates {0, 0, 0} ».
  - « Brightness 1/2 » : sphère éclairée de côté ; sphère translatée : « Properly means that the halo of light should be computed after translation not before. »
  - « Brightness 2/2 » : « Place a vertical spot, a sphere and a plane » pour une ombre de la sphère sur le plan ; puis « a complex scene together with several objects like on illustration V.6 page 10 of the subject. Shadows must be properly displayed without glitching. »
- **Bonus** : « Many bonuses? One point per bonus. » : spéculaire, damier, lumières colorées et multiples, autre objet du second degré, bump map ; « Rate it from 0 (failed) through 5 (excellent) ».
- **Flags** listés : Ok, Outstanding project, Empty work, Incomplete work, Cheat, Crash, Concerning situation, Can't support / explain code. **Pas** de flag « Leaks », « Norme » ni « Forbidden function » dans cette transcription, alors que les Guidelines disent « In case of memory leaks, tick the appropriate flag » [fiche] : transcription incomplète ou fiche ancienne [à vérifier].

Conséquences [déduit] :
- Le bloc « Configuration file » est **éliminatoire** : le parsing et ses erreurs sont le premier contrôle, avant toute image.
- « camera … along the y axis pointed towards {0, 0, 0} » est **le** test qui casse le repère de caméra construit avec un vecteur « haut » fixe `(0,1,0)` : le produit vectoriel de deux vecteurs parallèles est nul (concept 3, concept 4) [testé, `t1.sh`].
- « along the z axis » pour un cylindre dont l'axe est `(0,1,0)` : la rotation de 90° de (0, 1, 0) autour de z donne (-1, 6.12e-17, 0) au calcul, pas exactement (-1, 0, 0) [testé, `t1.sh`]. L'étudiant écrit `-1,0,0` (ou `1,0,0`, même cylindre) dans sa scène [déduit].
- « change the window resolution » : règle **v8**, retirée en v10.0 (1.1) ; et la fenêtre de la MiniLibX Linux refuse d'être redimensionnée (2.3). À présenter comme un point de fiche ancienne.
- « a 'z' value of null » pour un plan est ambigu : un point de z = 0, ou une normale selon z ? Le correcteur et l'étudiant doivent se mettre d'accord [déduit].
- « the halo of light should be computed after translation » : l'éclairage se calcule avec la position **finale** des objets (rien à « translater » après coup si la scène est lue telle quelle) [déduit].
- La fiche ne prévoit pas de modification en soutenance ; la v10.0 le permet « if it is mentioned in the evaluation guidelines » [à vérifier sur la fiche actuelle].

### 2.2 Testers publics

| Tester | URL | Ce qu'il teste réellement | Remarques |
|---|---|---|---|
| **OrbitingBucket/minirt_tester** | <https://github.com/OrbitingBucket/minirt_tester> | « A torture suite for miniRT » : `make` et relink, norminette, fonctions interdites (sources et symboles), arguments (aucun, deux, `Makefile`, `.rt`, `rt`, `scenes.rt.txt`, fichier absent), **46 scènes invalides** fixes et 22 générées (lien vers `/dev/zero` et `/dev/urandom`, jeton de 6000 caractères, 10 000 objets, octets nuls, `\r\n`, `nan`, `inf`, `1e3`, 400 chiffres, fichier illisible, répertoire), valgrind sur chaque chemin d'erreur, ESC et croix avec **exit 0**, sondes de pixels sous Xvfb (`xwd`), séparation obligatoire/bonus [lu dans le dépôt] | **0 étoile**, créé le 2026-08-07, dernier push 2026-09-08 : récent et peu éprouvé. Ses règles sont des **conventions de tester** : la **première ligne de stderr** doit être `Error` ; FOV `0` et `180` **refusés** (`21_fov_0.rt`, `22_fov_180.rt`), alors que le sujet écrit `[0,180]` ; `.5`, `5.` et une couleur `25.5` **refusés** ; `1e3`, `nan`, `inf` refusés ; vecteur `0,0,2` et `0,0,0` refusés ; diamètre et hauteur nuls ou négatifs refusés ; absence de `A`, `C` ou `L` refusée. Une sonde suppose un **fond en dégradé** (« sky gradient present at the top ») : propre à la cible de son auteur, pas au sujet. Son README décrit une « race » : une image posée **une seule fois** au lancement peut ne jamais apparaître sous Xvfb (2.3, « Expose »). |
| GlaceCoding/project42_minirt_tester | <https://github.com/GlaceCoding/project42_minirt_tester> | « Check render with Cinema4D of Maxon » | 2 étoiles, dernier push 2022-07. Non lu ; compare à un rendu d'un logiciel commercial [à vérifier avant de le citer]. |

Pas de tester de référence (pas d'équivalent de Tripouille). Le premier jeu d'essai reste celui que demande le sujet : « a whole set of scenes focused on what is functional » [sujet].

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes sur `awk`, `sqrt`, `tan`, les `double`, la MiniLibX et Xvfb sont **[testé]** (programmes en Annexe A). Les lignes sur miniRT décrivent ce qu'attendent le sujet, la fiche ou le tester, ou un calcul fait à la main sur **un** cas.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| Vecteur « normalisé » à trois décimales | norme de `0.577,0.577,0.577` = **0,999393** ; direction de (3, 7, -11) vers l'origine arrondie à 4 décimales (`-0.2242,-0.5232,0.8222`) : norme **1,000008** | Une égalité stricte « norme == 1 » refuse les scènes des correcteurs ; ne rien contrôler accepte `1,1,0` (norme **1,414214**), dont chaque composante est pourtant dans [-1, 1]. Tolérance ou renormalisation : à décider et à défendre (§5.B.4). |
| Vecteur nul | `0,0,0` : composantes dans [-1, 1], norme 0 ; normaliser donne 0/0 = **`nan`** (mawk ne s'arrête pas, C non plus) | La scène d'exemple de la **v8** l'écrit pour la caméra (1.1). « [-1,1] » ne suffit pas comme contrôle [testé ; lu]. |
| Caméra selon l'axe y (fiche) | (0, 0, 1) × (0, 1, 0) = **(-1, 0, 0)** ; (0, -1, 0) × (0, 1, 0) = **(0, 0, 0)** | Un repère de caméra fabriqué avec un « haut » fixe (0, 1, 0) s'effondre quand la caméra regarde vers le haut ou le bas : vecteur nul, puis `nan` partout. La fiche le teste explicitement [fiche ; testé]. |
| `nan` dans une comparaison | `nan < 1` : **0** ; `nan > 1` : **0** ; `nan == nan` : **0** ; `isnan` : 1 | Un `t` à `nan` n'est ni « plus proche » ni « plus loin » : l'objet disparaît sans erreur visible [testé, `nan.c`]. |
| Racine d'un discriminant négatif | `sqrt(-1)` = **`nan`** ; 1.0 / 0.0 = **`inf`** | Tester le signe du discriminant **avant** `sqrt` [testé]. |
| FOV en degrés | `tan(35)` sans conversion = **0,473815** ; `tan(35°)` = **0,700208** | Les fonctions de `<math.h>` prennent des **radians** [testé, `tan.c` ; man tan(3)]. |
| FOV 0 et 180 | `tan(0)` = **0** ; `tan(90°)` = **16 331 239 353 195 370** (pas `inf`) ; 179° → 114,59 | Bornes écrites par le sujet, dégénérées en pratique : écran de largeur nulle (tous les rayons identiques) ou rayons presque parallèles à l'écran. Le tester les refuse (convention) [testé ; lu]. |
| Demi-pixel | fenêtre 800 × 600, FOV 70 : le pixel (400, 300) visé en son **centre** donne la direction (0,000875 ; -0,000875 ; 1), pas (0, 0, 1) | Avec une largeur paire, **aucun** pixel n'est au centre de l'image ; viser le coin ou le centre d'un pixel décale l'image d'un demi-pixel. Invisible, mais à savoir expliquer [testé, `t2.sh`]. |
| Diamètre pris pour le rayon | sphère (0, 0, 20) de **diamètre** 20 lue comme rayon 20 : caméra à l'origine **sur** la surface, racines **0** et **40** | Le `.rt` donne des **diamètres** (sphère, cylindre). L'erreur double la taille et peut placer la caméra dans l'objet [testé, `t3.sh` E]. |
| Caméra dans une sphère | caméra au centre : discriminant 400, racines **-10** et **10** | Une racine négative est **derrière** la caméra : la bonne est la plus petite **positive**. « the insides of the objects must be handled correctly » [sujet ; testé]. |
| Rayon tangent | discriminant **0**, une racine double (20) | Cas limite d'égalité ; sans importance visuelle, mais à classer (touché ou non) [testé]. |
| Plan vu de dos | t = **30** que la normale soit (0, 0, -1) ou (0, 0, 1) | Un plan n'a pas de « dessus » géométrique : l'intersection ne dépend pas du sens de la normale. L'**éclairage**, si (concept 8) [testé]. |
| Rayon parallèle au plan | dénominateur d·n = 0 : mawk rend **`-inf`** (numérateur -30) ou **`nan`** (0/0), sans erreur | Division par zéro silencieuse en `double` : tester d·n (à un epsilon près) [testé ; déduit]. |
| Caméra dans le plan | scène du sujet : (P0 - O)·n = **0** pour la caméra (-50, 0, 20) et le plan y = 0 | Tous les rayons touchent le plan à t = 0 : rien n'est visible proprement (1.2) [testé ; déduit]. |
| Rayon parallèle à l'axe du cylindre | équation du corps : a = **0**, mawk rend **`nan`** | La formule du second degré divise par `2a` : ce rayon ne peut toucher que les **disques**. Rayon (0, 10, 0) vers le bas : disque du haut à t = **8** [testé, `t3.sh` R2]. |
| Hauteur du cylindre | rayon (0, 3, -5) vers +z, cylindre de hauteur 4 centré en (0, 0, 0) : corps touché à t = 4 et 6, mais à la hauteur **y = 3**, hors de [-2, 2] → rien ; si le « center » est le **centre de la base**, [0, 4] → touché | Le cylindre infini ne suffit pas ; et la lecture de « center » change l'image (1.2) [testé ; déduit]. |
| Acné d'ombre | rayon de l'origine vers (-0,16 ; 0,1 ; 1), sphère du sujet `sp 0,0,20 20`, lumière `-40,50,0` : point d'impact P avec \|P − C\|² − r² = **-7,11e-14** (P est **dans** la sphère) ; le rayon d'ombre de P vers la lumière ressort à t = **1,07e-14** | Le point calculé n'est jamais exactement sur la surface. S'il tombe à l'intérieur, le rayon d'ombre « touche » l'objet lui-même : taches noires. Il faut un **epsilon** (ignorer les t trop petits ou décaler le point) [testé, `acne.c`]. En `float`, sur ce rayon : reste **0** et racine **-3,53e-08** (pas d'acné sur ce rayon-là, mais des erreurs de l'ordre de 1e-8 au lieu de 1e-14) [testé]. |
| Couleur au-delà de 255 | 0,2 × 255 + 0,7 × 255 = **229,5** ; deux spots à 0,7 : **408** ; `(300 << 16)` = **0x12C0000**, dont les 24 bits bas valent **0x2C0000** (rouge 44) ; vert à 300 : **0x012C00** (déborde dans le rouge) | Sans plafonner chaque canal, un objet très éclairé devient **sombre** ou change de teinte. La partie obligatoire ne l'atteint pas avec un seul spot (229,5) ; les bonus « multi-spot » si [testé]. |
| Troncature | `int(229.5)` = **229** | Tronquer ou arrondir : même choix sur les trois canaux (FdF 5.C.1) [testé]. |
| Ombre noire | ambiante 0,2 blanche sur une sphère rouge (255, 0, 0) : **(51, 0, 0)** | « objects are never completely in the dark » : une zone à l'ombre garde la part ambiante ; le tester vérifie qu'elle n'est pas noire [sujet ; testé ; lu]. |
| Sans `-lm` | `undefined reference to 'sqrt'` | Le sujet le rappelle : « Don't forget to compile with the -lm flag » [testé ; sujet]. |
| Fenêtre redimensionnée (fiche) | `mlx_int_anti_resize_win` fixe `min_width = max_width = w` et `min_height = max_height = h` à la création de chaque fenêtre | La MiniLibX Linux demande au gestionnaire de fenêtres une **taille fixe** : le test « change the window resolution » de la fiche (règle v8) ne peut pas se faire à la souris sur un bureau qui respecte ces indications [source ; à vérifier sur un poste 42]. |
| Expose (fenêtre cachée puis montrée) | hook `mlx_expose_hook` : **`expose 1`** au lancement, **`expose 2`** après `xdotool windowunmap` puis `windowmap` (six fois sur six) | La fenêtre est prévenue chaque fois qu'elle doit être redessinée : « it is your program's job to handle it » [man mlx_loop.3]. Il suffit de **reposer** l'image déjà calculée, pas de recalculer la scène (fract-ol `image-et-rendu`) [testé ; déduit]. |
| Image posée trop tôt (banc) | sous Xvfb, une image posée juste après `mlx_new_window` (ou au premier Expose) laisse la fenêtre **noire** à la lecture (Xlib `XGetImage`, outil de l'auteur) ; la même image posée quelques millisecondes plus tard depuis un `loop_hook` s'affiche | Non expliqué (artefact de Xvfb sous Rosetta ?) ; le README du tester décrit la même « race ». **À ne pas citer en page** comme une règle (§5.A.6) [testé ; lu]. |
| Temps de rendu | 800 × 600 = **480 000** rayons primaires ; avec 6 objets, 2 880 000 tests d'intersection, puis jusqu'à autant pour les rayons d'ombre d'un spot | Le coût grandit comme la surface de la fenêtre × le nombre d'objets × (1 + nombre de spots). D'où : calculer **une fois**, reposer l'image à chaque Expose [déduit]. `gettimeofday` (autorisé) permet de le mesurer soi-même. |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet miniRT v10.0 | PDF de l'intra (fourni par l'auteur, non public) | Exigences exactes, format de scène | Source primaire. |
| R2 | Feuille de correction (transcription wormav) | <https://github.com/wormav/42_eval/tree/main/Cursus/MiniRT> | Bloc éliminatoire du fichier de configuration ; formes de base ; caméra selon x, y, z ; ombres | Seule copie publique trouvée ; antérieure à la v8 (2.1). |
| R3 | Copies du sujet v8 et v8.2 | `ARuzgar/42-Subjects` (`Cursus/miniRT/en.subject.pdf`), `Melis-Pablo/minirt` (`minirt.md`) | Ce qui a changé (1.1) | Pour expliquer les écarts trouvés en ligne ; pas à lier depuis les pages (dépôts d'étudiants). |
| R4 | MiniLibX Linux (42Paris) | <https://github.com/42Paris/minilibx-linux> | `mlx.h`, `man/man3/mlx_loop.3` (événement Expose), `mlx_int_anti_resize_win.c` | Même dépôt que so_long, FdF, fract-ol. L'archive `minilibx-linux.tgz` publiée avec les sujets est **la même** pour so_long, FdF, fract-ol, cub3D et miniRT (blob git `cb7c5a4`, dans `ARuzgar/42-Subjects`) : commit `7dc53a4` d'après la carte fract-ol §5.A.2 [lu]. |
| R5 | Pages so_long d'Horizon | `/comprendre/so_long/minilibx-compiler-et-ouvrir`, `images-et-tuiles`, `evenements-et-boucle`, `fermer-proprement` (branche `concepts-so_long`) | Compiler et lier la MiniLibX, images et `size_line`, ESC et croix, ordre de destruction, valgrind | Renvoyer au lieu de répéter. |
| R6 | Pages fract-ol et FdF d'Horizon | fract-ol : `arguments-et-aide` (nombres à virgule, `strtod` pour comparer), `precision-des-double`, `image-et-rendu` ; FdF : `reperes-et-coordonnees`, `couleurs-et-degrades`, `bonus-transformations` (matrices de rotation) | Conversion de nombres, `DBL_EPSILON`, coût d'un rendu et Expose, `0xRRGGBB`, rotations | Idem. |
| R7 | Wikipedia, « Line–sphere intersection » | <https://en.wikipedia.org/wiki/Line%E2%80%93sphere_intersection> | Équation de la sphère \|x − c\|² = r², droite x = o + d·u, solution avec le produit scalaire, les trois cas (0, 1, 2 points) | Mathématiques seules : **aucun** bloc de code dans le wikitext (vérifié). Contient la solution fermée : c'est la mathématique publique que la page fait **retrouver** sur un rayon (§5.B.2). |
| R8 | Wikipedia, « Line–plane intersection » | <https://en.wikipedia.org/wiki/Line%E2%80%93plane_intersection> | t = ((p0 − l0)·n) / (l·n), cas parallèle et droite dans le plan | Mathématiques seules, sans code (vérifié). |
| R9 | Wikipedia, « Lambertian reflectance » | <https://en.wikipedia.org/wiki/Lambertian_reflectance> | « The reflection is calculated by taking the dot product of the surface's unit normal vector, N, and a normalized light-direction vector, L » ; B = L·N C I | Le modèle diffus du sujet, en une formule ; sans code. |
| R10 | Wikipedia, « Phong reflection model » | <https://en.wikipedia.org/wiki/Phong_reflection_model> | Terme ambiant, diffus, spéculaire ; « The model also includes an ambient term » | Le bonus « full Phong » ; sans code (vérifié). |
| R11 | BetterExplained, produit scalaire et produit vectoriel | <https://betterexplained.com/articles/vector-calculus-understanding-the-dot-product/>, <https://betterexplained.com/articles/cross-product/> | Intuition du produit scalaire (projection), du produit vectoriel (perpendiculaire), règle de la main droite | Explications sans code de rendu (un seul bloc `<pre>`, un calcul de prix). |
| R12 | Ray Tracing in One Weekend, v4.0.2 (2025-04-25) | <https://raytracing.github.io/books/RayTracingInOneWeekend.html> | Section « Ray-Sphere Intersection » (dérivation vectorielle de l'équation) ; section « Fixing Shadow Acne » (« The simplest hack to address this is just to ignore hits that are very close to the calculated intersection point », `interval(0.001, infinity)`) | **Jugement** : c'est un **programme C++ complet** (72 `#include` dans la page, caméra, boucle sur les pixels, classes `hittable`), donc un corrigé partiel en C++. Mais il ne fait **ni** plan, **ni** cylindre, **ni** spot ponctuel avec rayon d'ombre : son « Lambertian » est un rebond aléatoire (path tracing), pas le diffus de miniRT. Proposition : lecture de l'auteur, citée par le nom de deux sections, **pas de lien** dans les pages (§5.B.3). |
| R13 | `math.h`, `sqrt(3)`, `tan(3)`, `atan2(3)` (manpages 5.10) | <https://manpages.ubuntu.com/manpages/jammy/man3/sqrt.3.html>, <https://manpages.ubuntu.com/manpages/jammy/man3/tan.3.html> | `tan` : « given in radians » ; `sqrt` : « If x is less than -0, a domain error occurs, and a NaN is returned. » | Les fonctions de calcul autorisées. Le banc n'a pas les man pages : phrases relues sur manpages.ubuntu.com (jammy) le 2026-11-08. |
| R14 | Cartes Horizon so_long, FdF, fract-ol | `docs/ressources/so_long-carte.md`, `fdf-carte.md`, `fract-ol-carte.md` (branches `concepts-so_long`, `concepts-fdf`, `concepts-fractol`) | Banc partagé, MiniLibX, Expose, précision, conversion de nombres | Les pages renvoient au lieu de répéter. |
| R15 | OrbitingBucket/minirt_tester | voir 2.2 | Corpus de scènes invalides, ESC et croix, valgrind sur les erreurs | À présenter comme **conventions de tester** ; utile comme liste de cas à décider, pas comme règle. |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| Wikipedia, « Ray tracing (graphics) », section sur les rayons d'un viewport | <https://en.wikipedia.org/wiki/Ray_tracing_(graphics)> | Donne en formules **la fonction pixel → rayon complète** (repère de la caméra, vecteurs b et v, décalage par pixel) : c'est le calcul de la caméra pour une direction quelconque, que les pages ne donnent pas. Lecture de l'auteur seulement. |
| Wikipedia, « Blinn–Phong reflection model » | <https://en.wikipedia.org/wiki/Blinn%E2%80%93Phong_reflection_model> | Contient du code (HLSL et C) d'une fonction d'éclairage (6 balises `syntaxhighlight`). |
| Scratchapixel (« ray-sphere intersection », « generating camera rays ») | <https://www.scratchapixel.com/> | Réponse **403** au banc ; non lu. Connu pour contenir du C++ [à vérifier avant de le citer]. |
| Dépôts GitHub d'étudiants « miniRT », articles « miniRT expliqué » | (nombreux) | Corrigés. |
| GlaceCoding/project42_minirt_tester | voir 2.2 | Non lu. |
| 42 Docs (harm-smits) | <https://harm-smits.github.io/42docs/> | Pas de page miniRT (404 sur `projects/minirt`) ; ses pages MiniLibX sont déjà citées par so_long. |

---

## 4. Concepts

Découpage en **10 pages**. L'ordre suit le travail d'un étudiant : comprendre ce que le programme reçoit (la scène), se donner les outils (vecteurs), lancer un rayon (caméra), le faire toucher un objet (sphère, plan, cylindre), puis éclairer (lumière, couleurs, ombres), et enfin le bonus. Les concepts 3 à 9 se font **sans MiniLibX** : papier, `awk` sur un calcul, petits `main` C aux valeurs en dur. Tout ce qui concerne la fenêtre (ouvrir, image, ESC, croix, Expose, fermer, valgrind) **renvoie** aux pages so_long et à fract-ol `image-et-rendu` ; la Vue d'ensemble le dit dès le début (pas de page « fenêtre » propre, §5.B.8).

Les expériences se font dans le banc ou sur un poste Linux 42. Les programmes calculent **un** rayon, **un** objet, **un** point, **un** pixel, avec des nombres écrits dans la commande ; aucun ne lit une scène, ne boucle sur des pixels, ni ne prend un rayon ou un objet en paramètre. Sauf mention contraire, chaque résultat est **[testé]** dans le banc amd64.

**Vérification des pages** (proposition, §5.B.9) : vraie `verif` pour les `awk`, `tan.c`, `nan.c`, `lm.c`, `acne.c` (non graphiques, 1 à 4 s) et pour `t5.sh` (Expose, Xvfb + `xdotool`, sortie déterministe, 3,4 à 3,7 s). Il faudra ajouter `minirt` à `BANCS` dans `scripts/verifier-docs.ts` avec l'image so_long : à faire avec les pages, pas dans cette carte.

**Atelier interactif** : le type `atelier` n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Les idées ci-dessous sont des pistes ; à défaut, des étapes « prédis puis teste ». **Aucun atelier ne rend une image** de scène, même petite : ce serait le ray tracer en JavaScript, lisible dans le bundle (§5.B.7). Ils manipulent un rayon, un objet, un vecteur.

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de miniRT v10.0 | Ce que demande le sujet (et ce qu'il ne dit pas), la scène d'exemple qui ne montre rien, fiche (bloc éliminatoire, caméra selon y), tester et ses conventions, renvois so_long et fract-ol pour la fenêtre. |
| 2 | `lire-une-scene-rt` | Lire une scène `.rt` : identifiants, champs, bornes, erreurs | Renvois gnl/so_long (lignes) et fract-ol (nombres à virgule) ; ce qui est écrit, ce qui ne l'est pas (normalisé, bornes, présence, tabulations), « Error\n », ce qu'il faut libérer. |
| 3 | `vecteurs-en-c` | Vecteurs : somme, produit scalaire, produit vectoriel, norme | Les opérations sur un exemple chacune ; ce que dit le signe d'un produit scalaire ; produit vectoriel nul ; `nan`. |
| 4 | `camera-et-rayons` | La caméra : du pixel au rayon | FOV horizontal et radians, demi-largeur, rapport largeur / hauteur, centre du pixel, sur un ou deux pixels avec la caméra vers +z ; la caméra selon y. |
| 5 | `rayon-sphere` | Rayon-sphère : une équation du second degré | Développer \|O + tD − C\|² = r² à la main, discriminant, trois cas, racine négative (caméra dedans), diamètre contre rayon. |
| 6 | `rayon-plan` | Rayon-plan : un produit scalaire et une division | t = ((P0 − O)·n) / (D·n), parallèle, normale dans les deux sens, caméra dans le plan. |
| 7 | `rayon-cylindre` | Rayon-cylindre : le corps et les deux disques | L'idée : retirer la composante selon l'axe, borner la hauteur, les disques comme des plans bornés ; rayon parallèle à l'axe ; « center ». |
| 8 | `lumiere-et-couleurs` | Lumière ambiante, lumière diffuse et couleurs | Lambert sur un point (N·L), valeur négative, ratio, couleur ambiante, produit canal par canal, plafond à 255 (renvoi FdF/fract-ol pour `0xRRGGBB`). |
| 9 | `ombres-et-epsilon` | Ombres : le rayon vers la lumière, et l'epsilon | Rayon d'ombre, objets **au-delà** de la lumière, acné d'ombre mesurée, `double` contre `float`, choisir un epsilon. |
| 10 | `bonus` | Bonus : spéculaire, damier, spots colorés, cône, bump map | Le terme spéculaire de Phong, le damier comme fonction de la position, plusieurs spots et le plafond, le cône comme second degré, la normale perturbée ; format de scène modifiable. |

---

### Concept 1 : Vue d'ensemble de miniRT v10.0

**À comprendre**
1. Le programme `miniRT` prend **une** scène `.rt` en argument et affiche, dans une fenêtre MiniLibX, l'image de cette scène vue depuis une caméra, avec au moins des plans, des sphères et des cylindres, une lumière ambiante et un spot, des ombres « hard » [sujet].
2. Le principe, en une phrase : pour chaque pixel, un rayon part de la caméra ; on cherche le premier objet qu'il touche ; on calcule la lumière en ce point (ambiante, diffuse, ombre). Les pages expliquent **chaque morceau sur un exemple**, jamais l'assemblage (§5.B.1) [déduit].
3. Fonctions autorisées : I/O de base, `malloc`/`free`, `perror`/`strerror`/`exit`, toute la libm (`-lm`), toute la MiniLibX, `gettimeofday`, la libft. **Ni `atof` ni `strtod`** [sujet].
4. La scène d'exemple du sujet **ne montre presque rien** : la sphère et le cylindre sont hors du champ, la caméra est dans le plan (1.2) [déduit ; testé]. Il faut écrire ses propres scènes, ce que le sujet conseille (« a whole set of scenes ») [sujet].
5. La fiche commence par un bloc **éliminatoire** : la scène doit être lue selon le format, et toute erreur de fichier ou d'extension doit donner une erreur et une sortie propre [fiche].
6. La fiche essaie la caméra selon **x**, **y** et **z** vers l'origine, puis d'un point quelconque : le test selon y casse les repères bâtis sur un « haut » fixe (concept 4) [fiche ; testé].
7. La fenêtre : tout est dans so_long (ouvrir, image, ESC, croix, fermer, valgrind) et fract-ol `image-et-rendu` (une image calculée une fois, reposée à chaque Expose) [renvoi]. La fenêtre de la MiniLibX Linux a une taille fixe (2.3) ; le « change the window resolution » de la fiche est une règle v8 (1.1).
8. Le tester public le plus complet impose des conventions que le sujet n'écrit pas (FOV 0 et 180 refusés, `Error` sur stderr, `.5` refusé…) : à lire comme des choix d'un auteur (2.2).

**Man pages** : `mlx_loop.3` (« expose »), `math.h`.

**Expériences**
1. Lire le sujet, puis écrire **avant de coder** une scène par bloc de la fiche (sphère en {0, 0, 0}, plan, cylindre selon y, deux sphères, caméra selon x, y, z, ombre d'une sphère sur un plan). [à faire par l'étudiant]
2. `t2.sh`, dernière partie : les angles de la sphère (90°, rayon apparent 11,54°) et du cylindre (89,66°) dans la scène d'exemple, comparés aux 35° du demi-FOV. [testé]

**Atelier interactif** : pas utile. Une checklist (fichiers, Makefile avec `bonus`, `-lm`, ESC, croix, Expose, une scène par bloc de la fiche, README) suffit.

**Quiz**
1. *`atof` est-il autorisé ?* **Non** (pas dans la liste) ; la libft l'est.
2. *Que montre la scène d'exemple du sujet ?* Ni la sphère ni le cylindre (hors du champ), et la caméra est dans le plan.
3. *Le bloc « Configuration file » de la fiche échoue : que devient la note ?* **0**, la soutenance s'arrête.
4. *Une fenêtre cachée puis montrée : faut-il recalculer l'image ?* **Non**, la reposer suffit.

**Défi modification en soutenance** : « Affiche dans le terminal le temps du rendu, en millisecondes, avec `gettimeofday` » ou « change la taille de la fenêtre et recompile : qu'est-ce qui bouge dans l'image ? ».

**Ressources** : R1, R2, R5, R6, R15.

---

### Concept 2 : Lire une scène `.rt` : identifiants, champs, bornes, erreurs

**À comprendre**
1. Une scène est un fichier texte : une ligne par élément, des lignes vides permises (« one or more line breaks »), des champs séparés par « one or more spaces », des triplets séparés par des virgules **sans** espace (`255,255,255`, dans toutes les lignes d'exemple ; le texte descriptif, lui, écrit « 255, 255, 255 », piège de lecture, 1.2) [sujet]. Lire des lignes : renvoi gnl et so_long `lire-le-fichier-ber` ; ce que contient vraiment un fichier (`\n` final ou non, `\r`) se voit avec `od -c` [renvoi].
2. Six identifiants : `A`, `C`, `L` (majuscules : « only be declared once ») et `sp`, `pl`, `cy`, chacun avec un nombre **fixe** de champs dans un ordre strict (tableau 1.2) [sujet]. La couleur de `L` est présente même si « unused in mandatory part » [sujet].
3. Les nombres à virgule : `atof` et `strtod` sont interdits ; la conversion est à écrire. Ce que fait l'original et ce qu'il accepte (`.5`, `5.`, `1e3`, `nan`, `1,5`) : renvoi fract-ol `arguments-et-aide`, qui pose la question « quelles chaînes acceptes-tu ? » sans y répondre [renvoi].
4. Les bornes écrites : ratios dans [0.0, 1.0], couleurs dans [0-255], composantes des vecteurs dans [-1, 1], FOV dans [0, 180] [sujet]. Les bornes **non écrites** sont à décider : diamètre ou hauteur nuls ou négatifs, couleur non entière, vecteur de norme ≠ 1, présence de `A`, `C`, `L` (1.2) [déduit].
5. « normalized » ne se vérifie pas composante par composante : `1,1,0` passe le test « [-1,1] » et vaut 1,414 de long ; `0.577,0.577,0.577` vaut 0,999393 ; `0,0,0` passe aussi et ne peut pas se normaliser [testé]. Refuser hors tolérance ou renormaliser : à défendre (§5.B.4).
6. « Error\n » puis un message « explicit » ; le flux et le code de sortie ne sont pas imposés ; le tester lit la première ligne de **stderr** (convention) [sujet ; lu].
7. Une erreur à la ligne 40 arrive après 39 éléments rangés : tout ce qui a été alloué doit être libéré, et le fichier fermé [sujet : « Memory leaks will not be tolerated » ; déduit]. Le tester passe valgrind sur chaque chemin d'erreur [lu].
8. L'extension : « with the .rt extension » [sujet] ; la fiche le fait vérifier [fiche] ; `scenes.rt.txt`, `.rt` seul, `rt` sont des cas à décider (le tester les refuse) [lu].

**Man pages** : `open(2)`, `read(2)` (renvoi gnl), `strerror(3)`, `perror(3)`.

**Expériences**
1. Écrire une scène valide avec des tabulations entre les champs, une autre avec une ligne vide en tête, une autre sans `\n` final ; les regarder avec `od -c`. Ton programme doit-il les accepter ? (le sujet ne parle que d'espaces) [à faire par l'étudiant ; `od` comme so_long]
2. `t1.sh`, première partie : normes de `1,1,0`, `0.577,0.577,0.577`, et de la direction arrondie `-0.2242,-0.5232,0.8222` → 1,414214, 0,999393, 1,000008. [testé]
3. Dresser le tableau de ses règles : pour chaque champ, la plage acceptée et le message d'erreur ; y ajouter les cas du tester (2.2) en marquant ceux où l'on est d'accord. [à faire par l'étudiant]

**Atelier interactif** : « Le contrôleur ». Une ligne de scène à taper ; l'atelier découpe en champs (affichage seulement), colore chaque champ selon la règle **écrite** du sujet (bornes, nombre de champs) et laisse en gris ce que le sujet ne dit pas, en demandant « accepté ou refusé pour toi ? ». Il ne montre pas comment convertir. À défaut, l'expérience 3.

**Quiz**
1. *`C 0,0,0 1,1,0 70` : chaque composante est dans [-1, 1]. Le vecteur est-il normalisé ?* **Non** (norme 1,414).
2. *Deux lignes `A` dans la scène ?* **Erreur** : « only be declared once ».
3. *Le sujet impose-t-il stderr pour le message d'erreur ?* **Non**.
4. *La couleur de `L` sert-elle dans la partie obligatoire ?* **Non**, mais elle fait partie du format.

**Défi modification en soutenance** : « Accepte les lignes qui commencent par `#` comme commentaires » ou « ajoute le numéro de la ligne fautive au message d'erreur ».

**Ressources** : R1, R2, R6 (fract-ol `arguments-et-aide`), R15.

---

### Concept 3 : Vecteurs : somme, produit scalaire, produit vectoriel, norme

**À comprendre**
1. Un point et une direction s'écrivent pareil, trois `double` (x, y, z). Somme, différence, produit par un nombre : composante par composante [déduit]. En C, rien n'est imposé : trois `double` dans une `struct` est l'usage [déduit].
2. **Norme** : \|v\| = √(x² + y² + z²). **Normaliser** : diviser chaque composante par la norme ; impossible pour le vecteur nul (0/0 = `nan`) [testé, `t1.sh`, `nan.c`].
3. **Produit scalaire** : a·b = ax·bx + ay·by + az·bz = \|a\| \|b\| cos θ. Pour deux vecteurs unitaires, c'est le cosinus de l'angle : 1 (même sens), 0 (perpendiculaires), -1 (opposés). Exemple : (0, 0, -1)·(0,6 ; 0 ; -0,8) = **0,8** [testé ; R11].
4. Le produit scalaire sert partout dans miniRT : la longueur au carré (v·v), la projection sur un axe (cylindre), la lumière diffuse (N·L), le test « devant ou derrière » [déduit].
5. **Produit vectoriel** : a × b = (ay·bz − az·by, az·bx − ax·bz, ax·by − ay·bx), perpendiculaire aux deux, de longueur \|a\| \|b\| sin θ. (0, 0, 1) × (0, 1, 0) = **(-1, 0, 0)** ; deux vecteurs parallèles donnent **(0, 0, 0)** [testé]. Son sens dépend de l'ordre (a × b = −(b × a)) et de la convention « main droite » [R11].
6. `nan` se propage et ne se compare à rien : `nan < 1` et `nan > 1` valent 0 [testé]. Un vecteur nul normalisé empoisonne tous les calculs suivants sans message [déduit].
7. Arrondis : cos(π/2) vaut 6,12e-17, pas 0 ; la rotation de (0, 1, 0) de 90° autour de z donne (-1 ; 6,12e-17 ; 0) [testé]. Comparer des `double` à 0 exactement est rarement une bonne idée (renvoi fract-ol `precision-des-double`).

**Man pages** : `sqrt(3)`, `cos(3)`.

**Expériences**
1. Calculer à la main (0, 0, -1)·(0,6 ; 0 ; -0,8), (0, 0, -1)·(0, 0, 1), (1, 0, 0)·(0, 1, 0) ; vérifier : `awk 'BEGIN { print 0*0.6 + 0*0 + (-1)*(-0.8), 0*0 + 0*0 + (-1)*1, 1*0 + 0*1 + 0*0 }'` → `0.8 -1 0`. [testé]
2. Calculer à la main (0, 0, 1) × (0, 1, 0) puis (0, -1, 0) × (0, 1, 0) ; vérifier avec `t1.sh` → `-1 0 0` puis `0 0 0`. [testé]
3. `nan.c 0 -1` : `nan`, `inf`, `nan`, puis les comparaisons à 0. Prédire avant. [testé]

**Atelier interactif** : « Deux flèches ». Deux vecteurs à faire tourner dans le plan ; l'atelier affiche leur produit scalaire, l'angle, et en 3D le produit vectoriel qui rétrécit jusqu'à zéro quand ils s'alignent. À défaut, les expériences 1 et 2.

**Quiz**
1. *Produit scalaire de deux vecteurs unitaires perpendiculaires ?* **0**.
2. *(0, 1, 0) × (0, 1, 0) ?* **(0, 0, 0)**.
3. *Que vaut `nan == nan` ?* **0** (faux).
4. *a × b et b × a ?* **Opposés**.

**Défi modification en soutenance** : « Affiche la norme de chaque vecteur de la scène au chargement » ou « refuse un vecteur dont la norme s'écarte de 1 de plus de 0,01 ».

**Ressources** : R11, R6 (fract-ol `precision-des-double`, FdF `bonus-transformations`), R13.

---

### Concept 4 : La caméra : du pixel au rayon

**À comprendre**
1. Un rayon = une origine O (la caméra) et une direction D : les points O + t·D, t > 0 devant la caméra [déduit ; R7].
2. On imagine un écran rectangulaire à distance 1 devant la caméra, perpendiculaire à sa direction ; chaque pixel de la fenêtre correspond à un point de cet écran ; le rayon va de la caméra vers ce point [déduit].
3. Le FOV du sujet est **horizontal**, en **degrés** : la demi-largeur de l'écran à distance 1 vaut tan(FOV/2). Pour 70° : **0,700208** ; sans conversion en radians, `tan(35)` donne 0,473815 [testé, `tan.c`, `t2.sh`]. La demi-hauteur suit le rapport hauteur / largeur de la fenêtre (800 × 600 : × 0,75) [déduit].
4. Exemple sur **deux pixels**, caméra en (0, 0, 0) vers (0, 0, 1), fenêtre 800 × 600, FOV 70, axe y vers le haut de l'image, pixel visé en son **centre** : pixel (0, 0) → direction (-0,699333 ; 0,524281 ; 1) ; pixel (400, 300) → (0,000875 ; -0,000875 ; 1) [testé, `t2.sh`]. Avec une largeur paire, aucun pixel n'est au centre [déduit].
5. Une caméra qui ne regarde pas vers +z : il faut deux directions perpendiculaires à la sienne pour « droite » et « haut » de l'écran. La page **ne donne pas** cette construction ; elle pose le problème : un produit vectoriel avec un « haut » fixe (0, 1, 0) donne un vecteur nul quand la caméra regarde selon y, exactement le test de la fiche [fiche ; testé ; §5.B.5].
6. FOV 0 : écran de largeur nulle, tous les rayons identiques ; FOV 180 : tan(90°) = 1,6e16, l'écran est infiniment large [testé]. Le sujet écrit `[0,180]` ; le tester refuse 0 et 180 (convention) [sujet ; lu].
7. La direction de la caméra est « normalized » dans la scène, mais un vecteur à trois décimales ne l'est jamais tout à fait (concept 2) [testé].

**Man pages** : `tan(3)` (radians), `atan2(3)`.

**Expériences**
1. `tan.c 0 70 90 179 180` : prédire tan(FOV/2) avant ; noter 0,70020753820970971 pour 70 et 0,99999999999999989 pour 90. [testé]
2. Sur papier, pour le pixel (0, 0) d'une fenêtre 800 × 600 à FOV 70 : où est son centre sur l'écran ? Vérifier avec la ligne `awk` de `t2.sh` (`-0.699333 0.524281 1`). [testé]
3. Même chose pour le pixel (400, 300) : pourquoi n'obtient-on pas (0, 0, 1) ? [testé]
4. `t1.sh` : (0, -1, 0) × (0, 1, 0) = (0, 0, 0). Quelle scène de la fiche y mène ? [testé]

**Atelier interactif** : « La pyramide ». Une caméra, son écran à distance 1, un curseur de FOV ; l'étudiant clique **un** pixel d'une petite grille et voit le rayon correspondant, avec ses composantes. L'atelier ne tourne pas la caméra (pas de repère calculé pour une direction quelconque). À défaut, les expériences 1 à 3.

**Quiz**
1. *FOV 90 : demi-largeur de l'écran à distance 1 ?* **1** (tan 45°).
2. *`tan(35)` en C : degrés ou radians ?* **Radians** (35 rad).
3. *Fenêtre de 800 pixels de large : y a-t-il un pixel exactement au centre ?* **Non**.
4. *Caméra en (0, 10, 0) vers (0, -1, 0), « haut » fixe (0, 1, 0) : que donne leur produit vectoriel ?* **(0, 0, 0)**.

**Défi modification en soutenance** : « Change le FOV avec deux touches et réaffiche » ou « fais que le FOV de la scène soit vertical au lieu d'horizontal ».

**Ressources** : R13, R6 (fract-ol `du-pixel-au-plan` pour l'idée de changement de repère, FdF `reperes-et-coordonnees`).

---

### Concept 5 : Rayon-sphère : une équation du second degré

**À comprendre**
1. Une sphère de centre C et de rayon r : les points P tels que \|P − C\|² = r² [R7]. Le `.rt` donne le **diamètre** : r = diamètre / 2 [sujet].
2. On remplace P par O + t·D et on développe (avec le produit scalaire) : on obtient a·t² + b·t + c = 0, avec a = D·D, b = 2 D·(O − C), c = (O − C)·(O − C) − r² [R7 ; déduit]. La page fait faire ce développement **à la main**, puis l'applique à **un** rayon (§5.B.2).
3. Discriminant Δ = b² − 4ac : Δ < 0, le rayon passe à côté ; Δ = 0, il frôle ; Δ > 0, il entre et ressort (deux t) [R7].
4. Exemple **A** : O = (0, 0, 0), D = (0, 0, 1), sphère (0, 0, 20), r = 10 (`sp 0,0,20 20` du sujet) : a = 1, b = -40, c = 300, Δ = 400, t = **10** et **30** [testé, `t3.sh`].
5. Exemple **B** : D = (0,6 ; 0 ; 0,8) : b = -32, Δ = **-176** : manqué (la sphère est à 12 du rayon, plus que r = 10) [testé ; déduit].
6. **Caméra dedans** (C) : O au centre, b = 0, c = -100, t = **-10** et **10**. Une racine négative est derrière : on garde la plus petite **positive** [testé ; déduit]. Ce qu'on « voit » de l'intérieur (la face intérieure, éclairée ou non) : le sujet dit seulement « handled correctly » (§5.B.6).
7. **Tangent** (D) : O = (10, 0, 0) vers +z : Δ = **0**, t = 20 [testé].
8. **Diamètre pris pour rayon** (E) : r = 20 au lieu de 10 : c = 0, t = **0** et **40** : la caméra est sur la surface [testé].
9. Si D est unitaire, a = 1 et la formule se simplifie ; si on oublie de normaliser D, a ≠ 1 et il faut le garder [déduit].
10. La normale en un point P de la sphère : (P − C) / r, utile au concept 8 [R7 ; déduit].

**Man pages** : `sqrt(3)` (« If x is less than -0, a domain error occurs, and a NaN is returned. »).

**Expériences**
1. Sur papier : développer \|O + tD − C\|² = r² jusqu'à a, b, c. Comparer avec Wikipedia (R7). [à faire par l'étudiant]
2. Calculer à la main a, b, c pour l'exemple A, puis vérifier l'arithmétique : `awk 'BEGIN { b = -40; c = 300; D = b*b - 4*c; print D, (-b - sqrt(D)) / 2, (-b + sqrt(D)) / 2 }'` → `400 10 30`. [testé]
3. Même chose pour B (`-176`), C (`400 -10 10`), D (`0 20`), E (`1600 0 40`). Prédire le signe de Δ avant. [testé]

**Atelier interactif** : « Le cercle et la flèche ». Une coupe en 2D : un cercle, une flèche à déplacer et tourner ; l'atelier affiche a, b, c, Δ et les deux t, marque en rouge un t négatif. Un seul rayon, un seul cercle. À défaut, les expériences 2 et 3.

**Quiz**
1. *Δ = -176 : combien de points d'intersection ?* **Aucun**.
2. *t = -10 et t = 10 : où est la caméra ?* **Dans** la sphère.
3. *`sp 0,0,20 20` : quel rayon ?* **10**.
4. *D n'est pas normalisé : peut-on prendre a = 1 ?* **Non**.

**Défi modification en soutenance** : « Fais que les sphères vues de l'intérieur soient dessinées en noir » ou « affiche la distance du premier objet touché par le rayon du pixel central ».

**Ressources** : R7, R12 (section « Ray-Sphere Intersection », lecture de l'auteur), R13.

---

### Concept 6 : Rayon-plan : un produit scalaire et une division

**À comprendre**
1. Un plan passant par P0 de normale n : les points P tels que (P − P0)·n = 0 [R8].
2. Avec P = O + t·D : t = ((P0 − O)·n) / (D·n) [R8 ; déduit]. Exemple : O = (0, 0, 0), D = (0, 0, 1), P0 = (0, 0, 30), n = (0, 0, -1) : t = (-30) / (-1) = **30** [testé].
3. Le **sens de la normale** ne change pas t : avec n = (0, 0, 1), t = 30 / 1 = **30** [testé]. Il change l'éclairage : la face vue de la caméra peut être « de dos » (concept 8) [déduit].
4. **D·n = 0** : le rayon est parallèle au plan ; en `double`, la division ne plante pas : mawk rend `-inf` (numérateur -30) ou `nan` (0/0) [testé]. Il faut tester D·n, à un epsilon près [déduit].
5. **(P0 − O)·n = 0** : la caméra est dans le plan ; tous les rayons non parallèles le touchent à t = 0. C'est le cas de la scène d'exemple du sujet [testé ; 1.2].
6. t négatif : le plan est derrière la caméra [déduit].
7. Les disques du cylindre (concept 7) sont des plans bornés : même calcul, puis distance au centre du disque [déduit].

**Man pages** : aucune ; R8.

**Expériences**
1. Calculer t à la main pour l'exemple, avec les deux sens de normale ; vérifier : `awk 'BEGIN { print (0*0 + 0*0 + 30*(-1)) / (0*0 + 0*0 + 1*(-1)), (0*0 + 0*0 + 30*1) / (0*0 + 0*0 + 1*1) }'` → `30 30`. [testé]
2. Rayon D = (1, 0, 0) : `… / (1*0 + 0*0 + 0*(-1))` → `-inf`, exit 0. Prédire avant. [testé]
3. Scène du sujet : calculer (P0 − O)·n pour la caméra (-50, 0, 20) et `pl 0,0,0 0,1.0,0` → `0`. [testé]

**Atelier interactif** : « Le sol ». Une coupe 2D : une droite (le plan), une flèche à tourner ; l'atelier affiche D·n, t, et « parallèle » quand D·n s'annule. À défaut, les expériences 1 et 2.

**Quiz**
1. *D·n = 0 et (P0 − O)·n ≠ 0 ?* Rayon **parallèle**, pas d'intersection.
2. *Inverser la normale change-t-il t ?* **Non**.
3. *t = -5 ?* Le plan est **derrière** la caméra.
4. *La caméra de la scène du sujet est-elle au-dessus du plan ?* **Non**, dedans.

**Défi modification en soutenance** : « Dessine les plans en damier noir et blanc » (c'est un bonus : à garder pour l'entraînement) ou « refuse une scène où la caméra est dans un plan ».

**Ressources** : R8.

---

### Concept 7 : Rayon-cylindre : le corps et les deux disques

**À comprendre**
1. Le cylindre du sujet : un centre, un axe (vecteur normalisé), un diamètre, une hauteur [sujet]. Un cylindre **fini** = un corps (tube) + deux disques (« caps ») [déduit]. « all possible intersections » : un rayon peut toucher le corps, un disque, ou entrer par l'un et ressortir par l'autre [sujet ; déduit].
2. **L'idée** pour le corps : si l'axe est (0, 1, 0), oublier y ramène au problème d'un rayon et d'un **cercle** dans le plan (x, z) : même équation du second degré qu'au concept 5, en 2D [déduit]. Pour un axe quelconque, on retire de chaque vecteur sa composante le long de l'axe (un produit scalaire, concept 3) ; la page le dit en prose, sans formule assemblée (§5.B.2).
3. Exemple R1 : cylindre centre (0, 0, 0), axe (0, 1, 0), diamètre 2, hauteur 4 ; rayon O = (0, 0, -5), D = (0, 0, 1). Dans (x, z) : a = 1, b = -10, c = 24, Δ = 4, t = **4** et **6** ; hauteur du point y = 0 : dans [-2, 2], touché [testé, `t3.sh`].
4. **Borner la hauteur** : R3, O = (0, 3, -5) : mêmes t, mais y = **3** : hors de [-2, 2], le corps n'est pas touché ; le rayon est parallèle aux disques : rien [testé ; déduit].
5. **Rayon parallèle à l'axe** : R2, O = (0, 10, 0), D = (0, -1, 0) : dans (x, z), D devient (0, 0) : a = **0**, la formule divise par 0 (mawk : `nan`). Seuls les disques peuvent être touchés : disque du haut (plan y = 2) à t = **8**, à distance 0 de son centre [testé].
6. **« center of the cylinder »** : si c'est le centre de la **base**, la hauteur va de 0 à 4 et R3 **touche** (y = 3) : la lecture change l'image. Le sujet ne tranche pas ; l'étudiant choisit, l'écrit dans son README, et le dit en soutenance (§5.B.6) [déduit].
7. La normale du corps est perpendiculaire à l'axe ; celle d'un disque est l'axe (ou son opposé) [déduit].
8. Fiche : cylindre selon y, puis tourné de 90° autour de z : l'axe (0, 1, 0) devient (-1, 0, 0) [fiche ; testé, `t1.sh`].

**Man pages** : aucune ; R7, R8.

**Expériences**
1. Sur papier, R1 : écrire le rayon et le cercle dans (x, z), calculer a, b, c ; vérifier avec `t3.sh` (`4 4 6`). [testé]
2. R2 : prédire a ; vérifier (`0 nan`) ; puis le disque du haut (`8 0`). [testé]
3. R3 : calculer la hauteur des deux points (`3 3`) ; touché ou non, selon les deux lectures de « center » ? [testé ; déduit]
4. Dessiner sur papier un rayon qui entre par un disque et ressort par le corps. [à faire par l'étudiant]

**Atelier interactif** : « La boîte de conserve ». Une vue de côté (coupe contenant l'axe) : un rectangle (le cylindre), une flèche à placer ; l'atelier dit ce qu'elle touche (corps, disque du haut, du bas, rien) et à quel t, avec un interrupteur « center = milieu / base ». À défaut, les expériences 1 à 3.

**Quiz**
1. *Un rayon parallèle à l'axe peut-il toucher le corps ?* **Non**, seulement un disque (ou rien).
2. *R3 touche le corps à y = 3, hauteur 4, centre au milieu : touché ?* **Non** (hors de [-2, 2]).
3. *Le sujet dit-il si le « center » est le milieu de l'axe ?* **Non**.
4. *Quelle forme a un disque pour le calcul ?* Un **plan**, puis une distance au centre.

**Défi modification en soutenance** : « Fais une scène où un cylindre traverse une sphère, et vérifie l'intersection » (fiche « Multi-objects ») ou « dessine les disques d'une autre couleur que le corps ».

**Ressources** : R7, R8, R2.

---

### Concept 8 : Lumière ambiante, lumière diffuse et couleurs

**À comprendre**
1. Le sujet : « ambient lighting (objects are never completely in the dark) » et « You must implement ambient and diffuse lighting » ; les ratios sont dans [0.0, 1.0] [sujet].
2. **Diffuse** (Lambert) : la lumière reçue dépend du cosinus entre la normale N et la direction vers la lumière L, tous deux unitaires : N·L [R9]. Exemple : N = (0, 0, -1), L = (0,6 ; 0 ; -0,8) : N·L = **0,8** [testé]. Si N·L < 0, la face tourne le dos à la lumière : contribution **0**, pas négative [R9 ; déduit].
3. **Ambiante** : une part constante, la même partout, qui empêche le noir complet [R10 ; sujet]. Exemple : ambiante 0,2 blanche sur une sphère rouge (255, 0, 0) : **(51, 0, 0)** [testé]. C'est ce qui reste dans une ombre (concept 9).
4. **Couleurs** : chaque canal se calcule séparément ; la couleur de la lumière (ou de l'ambiante) multiplie celle de l'objet canal par canal, en ramenant 255 à 1 [R10 ; déduit]. Un exemple chiffré sur un point se trouve en page ; la combinaison générale reste la formule de Phong (R10), pas une fonction (§5.B.1).
5. **Plafond** : 0,2 × 255 + 0,7 × 255 = 229,5 (pas de débordement avec un spot) ; deux spots à 0,7 : 408 [testé]. Sans plafond, `(300 << 16)` vaut 0x12C0000 : le rouge visible devient 0x2C (44) ; un vert à 300 déborde dans le rouge (0x012C00) [testé]. `0xRRGGBB`, `<<`, `|` : renvoi FdF `couleurs-et-degrades` et fract-ol `iterations-et-couleurs`.
6. Troncature ou arrondi (229 contre 230) : même choix pour les trois canaux [testé ; FdF 5.C.1].
7. La normale doit être **unitaire** et du bon côté : pour un plan vu de dos ou l'intérieur d'une sphère, N·L peut changer de signe selon le sens choisi pour N [déduit ; concept 6].
8. La lumière se calcule avec les positions de la scène telles qu'écrites (fiche : « the halo of light should be computed after translation not before ») [fiche ; déduit].
9. La couleur de `L` : « unused in mandatory part » ; elle sert au bonus « Colored and multi-spot lights » [sujet].

**Man pages** : aucune ; R9, R10.

**Expériences**
1. Calculer à la main N·L pour N = (0, 0, -1) et L = (0,6 ; 0 ; -0,8), puis pour L = (0, 0, 1) : `0.8` et `-1` (`t1.sh`). Que vaut la contribution diffuse dans le second cas ? [testé ; déduit]
2. `awk 'BEGIN { print 0.2*255 + 0.7*255*1, int(0.2*255 + 0.7*255*1), 0.2*255 + 0.7*255 + 0.7*255 }'` → `229.5 229 408`. [testé]
3. `printf '0x%06X 0x%06X 0x%06X\n' $(( (300 << 16) | (0 << 8) | 0 )) $(( ((300 << 16) | (0 << 8) | 0) & 0xFFFFFF )) $(( (0 << 16) | (300 << 8) | 0 ))` → `0x12C0000 0x2C0000 0x012C00`. Prédire avant. [testé]

**Atelier interactif** : « La lampe ». Une coupe : un point d'une surface avec sa normale, une lampe à déplacer, deux curseurs (ratio ambiant, ratio du spot) ; l'atelier affiche N·L, la part ambiante, la part diffuse et la couleur du **seul** point, avec un avertissement quand un canal dépasse 255. À défaut, les expériences 1 à 3.

**Quiz**
1. *N·L = -0,5 : contribution diffuse ?* **0**.
2. *Ambiante 0,2 blanche, objet (255, 0, 0), dans l'ombre : couleur ?* **(51, 0, 0)**.
3. *Un canal calculé à 300, écrit sans plafond dans `0xRRGGBB` : que voit-on ?* Une teinte fausse (44 sur ce canal, et un bit dans le canal voisin ou au-delà).
4. *La couleur du spot sert-elle dans la partie obligatoire ?* **Non**.

**Défi modification en soutenance** : « Ajoute une touche qui coupe la lumière diffuse et ne garde que l'ambiante » ou « divise par deux le ratio du spot et explique la nouvelle couleur d'un point ».

**Ressources** : R9, R10, R6 (FdF `couleurs-et-degrades`).

---

### Concept 9 : Ombres : le rayon vers la lumière, et l'epsilon

**À comprendre**
1. Un point est à l'ombre si un objet se trouve **entre** lui et le spot : on lance un rayon du point vers la lumière [déduit ; R12 pour l'idée de rayon secondaire]. Le sujet demande des « hard shadows » [sujet].
2. Un objet touché **au-delà** de la lumière ne fait pas d'ombre : il faut comparer le t trouvé à la **distance** jusqu'au spot [déduit].
3. **Acné d'ombre** : le point d'impact calculé n'est jamais exactement sur la surface. Mesure sur **un** rayon (sphère du sujet `sp 0,0,20 20`, lumière `-40,50,0`, rayon de l'origine vers (-0,16 ; 0,1 ; 1)) : \|P − C\|² − r² = **-7,11e-14**, P est **dedans** ; le rayon d'ombre ressort de la sphère à t = **1,07e-14** : la sphère s'ombre elle-même [testé, `acne.c`].
4. Lien avec le concept 5 : pour le rayon d'ombre parti de P, le « c » de l'équation **est** \|P − C\|² − r² ; s'il est négatif, le produit des racines (c / a) est négatif : une racine est positive, ici minuscule [déduit].
5. Remède : ignorer les t plus petits qu'un **epsilon**, ou décaler le point de départ d'un epsilon le long de la normale ; Ray Tracing in One Weekend ignore les t sous 0,001 (« The simplest hack ») [R12 ; déduit]. La valeur se choisit selon l'échelle de la scène : trop petite, l'acné reste ; trop grande, des ombres de contact disparaissent [déduit ; §5.B.10].
6. En `float`, sur le même rayon : reste **0**, racine **-3,53e-08** (pas d'acné sur ce rayon, mais des erreurs de l'ordre de 1e-8 au lieu de 1e-14) [testé]. Précision des `double` : renvoi fract-ol `precision-des-double`.
7. Dans l'ombre, il reste l'ambiante : jamais de noir pur (concept 8) [sujet].
8. Fiche : « Place a vertical spot, a sphere and a plane » pour voir l'ombre de la sphère sur le plan ; puis une scène complexe « like on illustration V.6 » (Figure VII.6 de la v10.0) [fiche ; sujet].

**Man pages** : aucune ; R12 (section « Fixing Shadow Acne », lecture de l'auteur).

**Expériences**
1. `acne.c` : prédire le signe de \|P − C\|² − r² avant ; lire `-7.11e-14`, puis les racines du rayon d'ombre `-6.74` et `1.07e-14`. [testé]
2. `cc -D T=float acne.c -lm` : comparer. [testé]
3. Sur papier : spot en (0, 10, 0), point P = (0, 0, 0), une sphère de rayon 1 en (0, 20, 0). Le rayon vers le spot la touche-t-il ? Fait-elle de l'ombre ? (non : elle est au-delà du spot) [déduit]

**Atelier interactif** : « Le fil tendu ». Une coupe : un point, un spot, deux ou trois cercles à déplacer ; l'atelier trace le segment point → spot et dit si un cercle le coupe **avant** le spot. Un interrupteur « epsilon » montre le point qui s'ombre lui-même quand il est juste sous la surface. À défaut, les expériences 1 et 3.

**Quiz**
1. *Un objet coupe le rayon vers la lumière, mais au-delà du spot : ombre ?* **Non**.
2. *Pourquoi un point peut-il s'ombrer lui-même ?* Son calcul le place un peu sous la surface (arrondis).
3. *Un point à l'ombre est-il noir ?* **Non** : il garde l'ambiante.
4. *Que vaut, ici, le « c » du rayon d'ombre ?* \|P − C\|² − r², le reste mesuré.

**Défi modification en soutenance** : « Fais que les ombres soient colorées en bleu foncé au lieu de garder l'ambiante » ou « multiplie ton epsilon par 1000 et montre ce qui change ».

**Ressources** : R12, R6 (fract-ol `precision-des-double`), R2.

---

### Concept 10 : Bonus : spéculaire, damier, spots colorés, cône, bump map

**À comprendre**
1. Évalué seulement si l'obligatoire est « perfect » ; le format de scène peut être modifié (« Be smart! ») ; fichiers `_bonus.{c/h}` et règle `bonus` [sujet]. La fiche : un point par bonus [fiche].
2. **Spéculaire** (Phong complet) : un reflet qui dépend de l'angle entre la direction de vue et la direction de la lumière réfléchie, élevé à une puissance (« shininess ») [R10]. La page montre le calcul sur **un** point, pas la fonction (§5.B.1).
3. **Damier** : la couleur dépend de la position du point (par exemple de la partie entière de ses coordonnées) ; sur une sphère, il faut d'abord des coordonnées de surface [déduit]. La page pose la question « quelle grandeur change de parité ? » sans la réponse.
4. **Spots colorés et multiples** : une contribution diffuse par spot (avec son propre rayon d'ombre), la couleur du spot multipliée canal par canal ; c'est là que le **plafond** à 255 devient indispensable (408 avec deux spots à 0,7) [testé ; déduit]. `L` peut apparaître plusieurs fois : le format bonus le permet [sujet].
5. **Autre objet du second degré** (cône, hyperboloïde, paraboloïde) : même démarche que la sphère, une équation en t de degré 2 ; le cône est un cylindre dont le rayon varie avec la hauteur [déduit]. La page fait écrire l'équation implicite, pas sa solution.
6. **Bump map** : on perturbe la **normale** (pas la géométrie) selon une texture ; l'éclairage suit. Charger une image : `mlx_xpm_file_to_image` (renvoi so_long `images-et-tuiles`) [déduit ; renvoi].
7. Rappel du sujet : « If you want to do bigger bonuses, we strongly advise you to recode a new ray tracer later » [sujet].

**Man pages** : `mlx_new_image.3` (xpm), R10.

**Expériences**
1. Sur papier : deux spots à 0,7 sur un objet blanc, N·L = 1 pour les deux, ambiante 0,2 : quelle valeur avant plafond ? (`408`, `t4.sh`) [testé]
2. Écrire l'équation implicite d'un cône d'axe y et de sommet à l'origine, puis y remplacer un rayon (sans résoudre). [à faire par l'étudiant]

**Atelier interactif** : pas utile ; les ateliers des concepts 5 et 8 couvrent les mécanismes.

**Quiz**
1. *Les bonus sont-ils notés si l'obligatoire perd un point ?* **Non**.
2. *Peut-on changer le format de scène pour le bonus ?* **Oui**, si on le justifie.
3. *Un bump map change-t-il la forme de l'objet ?* **Non**, seulement sa normale.
4. *Pourquoi le plafond à 255 devient-il indispensable avec plusieurs spots ?* Les contributions s'additionnent au-delà de 255.

**Défi modification en soutenance** : « Ajoute une touche qui active ou coupe le spéculaire » ou « change la taille des cases du damier ».

**Ressources** : R10, R5 (`images-et-tuiles`), R1.

---

## 5. Incertitudes et décisions

### 5.A Incertitudes factuelles

1. **Feuille de correction actuelle** : la seule copie est une transcription sans date ni capture, antérieure à la v8 (renvoi à « illustration V.6 page 10 »), avec deux archives MiniLibX **macOS** seulement. La fiche v10.0 peut avoir retiré le « change the window resolution », ajouté le README et la modification en soutenance, et rétabli les flags « Leaks », « Norme », « Forbidden function ». **À vérifier sur l'intra.**
2. **Archive MiniLibX de l'intra** : celle publiée avec les sujets est commune aux cinq projets graphiques (blob `cb7c5a4`) ; d'après la carte fract-ol, commit `7dc53a4` (2021), dont le `mlx.h` déclare les hooks `int (*)()`. Le banc (`f07d00f`) déclare `int (*)(void *)` : `expose.c` a dû prendre un `void *` (erreur `incompatible-pointer-types` sinon). Même réserve que fract-ol §5.A.10 [testé ; lu].
3. **Fenêtre de taille fixe** : lu dans `mlx_int_anti_resize_win.c` ; l'effet sur un vrai bureau (GNOME au cluster ?) n'est pas mesuré : pas de gestionnaire de fenêtres au banc [à vérifier].
4. **Expose sur un vrai bureau** : au banc, `xdotool windowunmap` puis `windowmap` déclenche un second Expose (six fois sur six). Minimiser sur un bureau avec compositeur peut conserver le contenu sans Expose ; non mesuré [à vérifier].
5. **Orientation des axes, « center » du cylindre, sens de l'écran** : le sujet ne les fixe pas ; aucune source officielle trouvée. Les correcteurs peuvent avoir une attente (y vers le haut, centre au milieu) [à vérifier auprès de l'auteur ou de l'intra].
6. **Image posée trop tôt** (2.3) : fenêtre noire sous Xvfb quand l'image est posée juste après `mlx_new_window`, au premier Expose, ou avant `mlx_loop` (même avec `mlx_do_sync` ou un `loop_hook` vide), alors qu'une image posée à la 50e itération d'un `loop_hook` s'affiche. La première version de `t5.sh`, qui lisait un pixel, a lu **noir aussi après unmap/map**, alors que le hook avait reposé l'image au second Expose : le banc n'a donc **pas** pu confirmer visuellement que « reposer l'image à l'Expose » suffit ; seul l'appel du hook est mesuré (2.3, concept 1 : [déduit]). Non expliqué ; peut tenir à Xvfb sous Rosetta. Les programmes de diagnostic sont gardés hors de l'annexe (outil de l'auteur). **Ne pas en faire une règle en page** ; la fiche, elle, vérifie qu'une fenêtre recouverte reste correcte.
7. **Tester OrbitingBucket** : lu, **pas lancé** (il faudrait un miniRT, que cette carte n'écrit pas) ; 0 étoile, deux mois d'existence.
8. **Durées** : machine chargée (load average 4 à 7, autres bancs en parallèle), amd64 émulé : ordres de grandeur.
9. **Man pages** : le banc n'en a pas ; les phrases de `sqrt(3)` et `tan(3)` ont été relues sur manpages.ubuntu.com (jammy, même version qu'Ubuntu 22.04) ; `mlx_loop.3` est lu dans le banc.
10. **Ray Tracing in One Weekend** : relu en surface (titres de sections, section « Fixing Shadow Acne », comptage des `#include`) ; la dérivation de la sphère n'a pas été relue phrase par phrase.
11. **Scratchapixel** : 403 au banc, non lu.
12. **Copie v10.0 de gdtknight** : non relue ; la v10.0 de référence est le PDF de l'auteur.
13. **`float` et acné** : un seul rayon essayé en `float` (pas d'acné sur ce rayon) ; « l'acné est pire en `float` » n'est **pas** établi ici. La page s'en tient aux deux ordres de grandeur mesurés.

### 5.B Décisions à prendre (propositions)

1. **Règle anti-corrigé** (à l'auteur, à appliquer à toutes les pages) : jamais de ray tracer (boucle sur les pixels, fonction d'intersection réutilisable, fonction d'éclairage assemblée, repère de caméra pour une direction quelconque), ni de parser `.rt` (découpage, conversion, bornes en code). Les maths se montrent sur **un** rayon et **un** objet calculés à la main ; une ligne `awk` ou un `main` C d'**un seul** calcul, nombres en dur, sans `-v`, sans paramètre, sans boucle, est permis comme vérification (précédents : fract-ol 5.C.2 et 5.C.4, FdF 5.C.4). Test de chaque script : « un étudiant peut-il l'appeler avec d'autres nombres ? » Si oui, c'est la fonction, on le retire. **Bout à bout** : la chaîne pixel → rayon → intersection → lumière ne doit jamais se lire d'un seul tenant dans une page ; la Vue d'ensemble décrit le principe en une phrase, sans liste ordonnée d'étapes de programme (précédent so_long 5.C.4).
2. **Formules publiques données en clair ?** (à l'auteur) : a, b, c de la sphère, t du plan, N·L. Proposition : la page fait **développer** a, b, c à la main (prédis puis teste) et montre l'arithmétique sur un rayon ; la solution fermée existe sur Wikipedia (R7), qui reste liée. Pour le cylindre, seulement l'idée en prose (« retirer la composante le long de l'axe »), pas la formule assemblée pour un axe quelconque. Précédent : FdF 5.B.4 (formule isométrique gardée comme définition mathématique).
3. **Ray Tracing in One Weekend** (à l'auteur) : programme C++ complet ; proposition : pas de lien dans les pages ni dans les outils, citation par le nom de deux sections (« Ray-Sphere Intersection », « Fixing Shadow Acne ») comme lecture de l'auteur. Alternative : lien avec l'avertissement « contient un programme complet ; lis les maths, pas le code » (la fiche de fract-ol renvoyait bien à Wikipedia).
4. **Vecteur « normalized »** (à l'auteur) : proposition : dire que le sujet ne donne pas de tolérance, montrer 0,999393 et 1,414214, présenter les deux choix défendables (refuser au-delà d'une tolérance annoncée ; accepter et renormaliser), refuser en tout cas le vecteur nul. L'étudiant choisit et défend.
5. **Repère de la caméra** (à l'auteur) : proposition : la page ne donne pas la construction pour une direction quelconque ; elle montre la caméra vers +z sur deux pixels, puis pose le cas « regarde selon y » et le produit vectoriel nul, sans dire quoi faire. Risque : un étudiant bloqué. Alternative : nommer le procédé (« choisir un autre vecteur haut quand ils sont parallèles ») sans formule.
6. **Ambiguïtés du sujet** (à l'auteur) : « center » du cylindre, intérieur des objets, orientation des axes, FOV 0 et 180, présence de `A`/`C`/`L`, couleur non entière, flux de « Error\n ». Proposition : la page liste la question, montre ce que change chaque lecture (R3 du cylindre), cite le tester comme convention, et laisse l'étudiant décider et écrire son choix dans le README.
7. **Ateliers** : proposition : aucun ne calcule une image de scène, même 16 × 16 (ce serait le rendu en JavaScript, lisible dans le bundle) ; ils manipulent un rayon, un cercle, un vecteur, un point éclairé.
8. **Pas de page « fenêtre et rendu »** (à l'auteur) : proposition : la Vue d'ensemble renvoie à so_long (fenêtre, ESC, croix, fermeture, valgrind) et à fract-ol `image-et-rendu` (Expose, coût d'un rendu) ; Expose et `gettimeofday` y sont rappelés en deux points. Alternative : une 11e page `fenetre-et-rendu` (Expose mesuré par `t5.sh`, temps de rendu, fenêtre de taille fixe), au prix d'une redite.
9. **`verif` des pages** : proposition : vraie `verif` pour `t1.sh` à `t4.sh` (calculs, `acne.c`, `nan.c`, `tan.c`, `lm.c`) et pour `t5.sh` (Expose : sortie `expose 1` / `expose 2`, déterministe six fois sur six, 3,4 à 3,7 s, attentes bornées, pire cas environ 17 s). Ajouter `minirt` à `BANCS` dans `scripts/verifier-docs.ts` avec l'image so_long (banc partagé).
10. **Epsilon** (à l'auteur) : proposition : montrer l'acné mesurée et le remède en mots (« ignorer les t trop petits » / « décaler le point »), citer 0,001 comme la valeur de RTIOW **pour sa scène**, ne pas recommander de valeur pour miniRT (dépend de l'échelle des scènes).
11. **Slug et registre** : `TRONC_COMMUN` (`src/partage/rncp/regles.ts`, l. 191) connaît deux slugs, `minirt` et `42cursus-minirt` ; la clé du registre, sans le préfixe, est donc `minirt`. La ligne 169 (`PREDECESSEURS`) les donne comme prédécesseurs de `42cursus-rt` : rien à relier en alias de plus, sauf si une variante `42adv-` apparaît.
12. **Nombre de pages** : 10. Fusion possible si l'auteur veut 9 : `rayon-plan` dans `rayon-cylindre` (les disques sont des plans).

### 5.C Errata (constatés en écrivant les pages, 2026-11-08)

1. **`acne.c` en `float`** (§5.A.13, concept 9 point 6, annexe `t4.sh`) : la page « Ombres et epsilon » écrit P en dur (17 chiffres de la sortie `double` de l'annexe) au lieu de calculer l'intersection, puis le seul rayon d'ombre (relecture tâche 10, I-1). En `double`, rien ne change (`-7.11e-14`, `1.07e-14`). En `float`, la plus grande racine vaut **`9.37e-09`** (positive : une acné aussi), et non `-3.53e-08` comme ici [testé deux fois au banc]. L'ordre de grandeur 1e-8 contre 1e-14 tient ; « pas d'acné sur ce rayon en `float` » ne vaut que pour la version de l'annexe.
2. **Deux spots à 0,7** (§2.3, concept 8 point 5, concept 10 point 4 et exercice 1) : la page « Bonus » montre **357** (les deux parts de spot seules, 0,7 × 255 × 2), pas 408 ; 408 suppose l'ambiante ajoutée, combinaison que « Lumière et couleurs » laisse en question. 357 dépasse 255 quelle que soit la façon d'y ajouter l'ambiante.
3. **Lignes awk pixel → direction** (annexe `t2.sh`, concept 4) : la variable interne `h = 0.700208` est retirée ; les deux lignes de la page sont écrites dans la forme des étapes (`-0.700208 + 0.5 / 800 * 1.400416`, `0.525156 - 0.5 / 600 * 1.050312`), mêmes sorties `-0.699333 0.524281 1` et `0.000875 -0.000875 1` (relecture tâche 5, I1). La consigne « change les nombres d'une ligne awk » pour d'autres pixels est retirée (C1) : les exercices de pixels se font sur papier.
4. **Sphère prise au double de sa taille** : dans la scène du sujet, vue de (-50, 0, 20) vers +z, la sphère est hors de l'image avec r = 10 comme avec r = 20 (bord à environ 66,4°, au-delà des 35° du demi-FOV) ; la phrase « chaque sphère est dessinée avec le double de sa taille » a été corrigée dans « Rayon-sphère » (relecture tâche 6, I1).
5. **Cylindre** : nommer (O − C)·A « hauteur » rendait la forme (P − C)·A déductible ; retiré de « Rayon-cylindre » (relecture tâche 8, I1). La normale y est dite « en un point de la surface », plus « au point touché » (relecture tâche 9, M3).
6. **Ordre stdout / stderr** (« Lire une scène .rt ») : la sortie brute du banc est `code 1`, `code 1`, `Error`, `A declared twice` ; la page affiche l'ordre d'un terminal, et la `verif` accepte les deux ordres (relecture tâche 3).
7. **Dockerfile** (en-tête de la carte) : il est finalement **recopié** dans la branche (`scripts/verifier-docs-so_long.Dockerfile`, tâche 1), pour que la branche soit autonome.
8. **Banc** : `npm run docs:verifier -- minirt` donne 76/76 au bouclage ; sous charge (vérificateur et `npm test` en parallèle), un passage a donné 75/76, rejoué seul à 76/76.

### 5.D Rulings appliqués (à faire valider par l'auteur dans la PR)

1. **`acne.c`** (§5.B.1) : variante prudente de l'annexe, puis réduite à la relecture : P en dur, rayon d'ombre seul, N·L en prose. Conséquence : la valeur `float` `9.37e-09` diffère de §5.A.13 (5.C.1). Alternative : garder l'`acne.c` de l'annexe et ses nombres, en acceptant la couture intersection + ombre dans un même programme.
2. **pixel → direction** (§5.B.2) : deux lignes awk, deux pixels, caméra en (0, 0, 0) vers **+z** seulement ; le cas général reste une question.
3. **Développement général de la sphère** (§5.B.2) : a = D·D, b = 2 D·V, c = V·V − r², Δ et les racines sont écrits en lettres dans « Rayon-sphère », appliqués à un seul rayon et une seule sphère (Wikipedia R7 lié donne la même forme) ; le choix de la racine reste une question. Avec la formule du lycée, c'est la mathématique complète : à confirmer.
4. **Ray Tracing in One Weekend** (§5.B.3) : cité par ses sections (« Fixing Shadow Acne ») sans lien, ni dans les pages ni dans les outils.
5. **Caméra selon y** (§5.B.5) : posée en problème dans « La caméra » (produit vectoriel avec un « haut » fixe, (0, -20, 0) puis 0 0 0, `nan`), procédé de contournement non nommé.
6. **« center » du cylindre, FOV 0 et 180, tolérance de normalisation** (§5.B.4, 5.B.6) : laissés au choix de l'étudiant, à écrire dans le README ; FOV 180 montré à 1.63312e+16 (π / 2 inexact), FOV 0 comme écran de largeur nulle.
7. **Epsilon** (§5.B.10) : aucune valeur recommandée ; 0,001 cité comme celle de RTIOW pour sa scène. **Point à regarder** : la question 5 du QCM d'« Ombres et epsilon » pose « un epsilon de 0.001 » (pour montrer qu'il est trop grand avec une petite sphère à t = 0.0003 et 0.0007) ; un lecteur pressé peut y lire une valeur à utiliser.
8. **357 au lieu de 408** dans « Bonus » (5.C.2).
9. **R = 2 (L·N) N − L écrit en clair** dans « Bonus » : identité publique (Wikipedia Phong, R10), montrée sur un seul point ; l'assemblage du spéculaire avec l'éclairage obligatoire reste une question. Alternative : faire construire R sur papier.
10. **Damier et cône** (« Bonus ») : `floor` et la parité ne sont pas nommés ; le cône se résout à la main sur un seul rayon, sans solution écrite.
11. **Liens internes en attente** : les pages renvoient à so_long (`minilibx-compiler-et-ouvrir`, `images-et-tuiles`, `evenements-et-boucle`, `fermer-proprement`, `lire-le-fichier-ber`), fract-ol (`vue-ensemble`, `arguments-et-aide`, `du-pixel-au-plan`, `image-et-rendu`, `iterations-et-couleurs`, `precision-des-double`) et FdF (`couleurs-et-degrades`) ; ces slugs existent dans les branches `concepts-so_long`, `concepts-fractol` et `concepts-fdf`, pas encore sur `main` : à fusionner avant ou avec cette PR.
12. **Outils** : six entrées de §3.1 (R2, R4, R7, R8, R9, R11) ; ni RTIOW (R12), ni tester ou dépôt d'étudiant.

---

## Annexe A : programmes du banc

Ils calculent **un** rayon, **un** objet, **un** pixel ou **une** couleur, nombres en dur ; ou appellent la libm (`sqrt`, `tan`) et la MiniLibX sur un programme jouet. Aucun ne lit une scène, ne boucle sur des pixels ni ne prend un rayon ou un objet en paramètre. Les `awk` reçoivent b et c **calculés à la main** dans la carte : ils ne vérifient que l'arithmétique.

Lancement : `./run.sh ./tN.sh` depuis le dossier du banc, monté en `/w`. Tout en `-Wall -Wextra -Werror`. Outils de l'auteur gardés **hors** de l'annexe (pas pour les pages) : `cherche_acne.c` (balayage de directions pour trouver un rayon dont l'impact tombe dans la sphère) et les programmes de diagnostic de §5.A.6 (lecture d'un pixel par Xlib).

### `run.sh`

```sh
#!/bin/bash
# usage: ./run.sh 'commande' [budget_s]   (forme des pages : bash --posix, --init, amd64)
d=$(cd "$(dirname "$0")" && pwd)
n=minirt-carte-$$-$RANDOM
budget=${2:-20}
start=$(perl -MTime::HiRes=time -e 'printf "%.2f", time')
perl -e 'alarm shift; exec @ARGV' "$budget" docker run --rm --init --name "$n" --platform linux/amd64 \
  -v "$d":/w -w /w horizon-docs-verif-so_long:22.04-amd64 bash --posix -c "$1"
rc=$?
end=$(perl -MTime::HiRes=time -e 'printf "%.2f", time')
[ $rc -eq 142 ] && { echo "!! budget ${budget}s depasse"; docker kill "$n" >/dev/null 2>&1; }
echo "== exit $rc, $(perl -e "printf '%.1f', $end-$start") s"
```

### `t1.sh` (vecteurs)

```sh
#!/bin/bash
# Vecteurs : un calcul par ligne, nombres en dur.
echo "### norme de 1,1,0 et de 0.577,0.577,0.577"
awk 'BEGIN { printf "%.6f %.6f\n", sqrt(1*1 + 1*1 + 0*0), sqrt(3 * 0.577 * 0.577) }'
echo "### direction de (3,7,-11) vers (0,0,0) : longueur, puis composantes a 4 decimales, puis leur norme"
awk 'BEGIN { n = sqrt(3*3 + 7*7 + 11*11); printf "%.6f\n%.4f,%.4f,%.4f\n", n, -3/n, -7/n, 11/n }'
awk 'BEGIN { printf "%.6f\n", sqrt(0.2242*0.2242 + 0.5232*0.5232 + 0.8222*0.8222) }'
echo "### produits scalaires"
awk 'BEGIN { print 0*0.6 + 0*0 + (-1)*(-0.8), 0*0 + 0*0 + (-1)*1, 1*0 + 0*1 + 0*0 }'
echo "### produits vectoriels (0,0,1)x(0,1,0) et (0,-1,0)x(0,1,0)"
awk 'BEGIN { print 0*0 - 1*1, 1*0 - 0*0, 0*1 - 0*0 }'
awk 'BEGIN { print (-1)*0 - 0*1, 0*0 - 0*0, 0*1 - (-1)*0 }'
echo "### normaliser (0,0,0) en awk"
awk 'BEGIN { n = sqrt(0); print 0 / n }'; echo "exit $?"
echo "### rotation de (0,1,0) de 90 degres autour de z"
awk 'BEGIN { a = atan2(1, 0); printf "%.17g %.17g 0\n", 0*cos(a) - 1*sin(a), 0*sin(a) + 1*cos(a) }'
echo "### fonctions de mawk"
awk 'BEGIN { print sin(1)/cos(1) }'; awk 'BEGIN { print tan(1) }' 2>&1; echo "exit $?"
```

Sortie (2026-11-08) :

```
### norme de 1,1,0 et de 0.577,0.577,0.577
1.414214 0.999393
### direction de (3,7,-11) vers (0,0,0) : longueur, puis composantes a 4 decimales, puis leur norme
13.379088
-0.2242,-0.5232,0.8222
1.000008
### produits scalaires
0.8 -1 0
### produits vectoriels (0,0,1)x(0,1,0) et (0,-1,0)x(0,1,0)
-1 0 0
0 0 0
### normaliser (0,0,0) en awk
nan
exit 0
### rotation de (0,1,0) de 90 degres autour de z
-1 6.123233995736766e-17 0
### fonctions de mawk
1.55741
awk: line 2: function tan never defined
exit 2
```

### `t2.sh` (caméra, FOV, scène d'exemple)

```sh
#!/bin/bash
# Camera, FOV, un ou deux pixels.
echo "### demi-largeur pour FOV 70 (mawk n'a pas tan)"
awk 'BEGIN { a = 35 * atan2(0, -1) / 180; printf "%.6f\n", sin(a) / cos(a) }'
echo "### tan.c"
cc -Wall -Wextra -Werror tan.c -o /tmp/t -lm && /tmp/t 0 70 90 179 180
echo "### fenetre 800 x 600, FOV 70 : pixels (0, 0) et (400, 300), centre du pixel, camera vers (0,0,1)"
awk 'BEGIN { h = 0.700208; printf "%.6f %.6f 1\n", (2 * 0.5 / 800 - 1) * h, (1 - 2 * 0.5 / 600) * h * 600 / 800 }'
awk 'BEGIN { h = 0.700208; printf "%.6f %.6f 1\n", (2 * 400.5 / 800 - 1) * h, (1 - 2 * 300.5 / 600) * h * 600 / 800 }'
echo "### scene d'exemple du sujet : angle entre la direction de la camera (0,0,1) et chaque objet, vu de (-50,0,20)"
awk 'BEGIN { pi = atan2(0, -1); printf "sphere : centre a %.2f deg, rayon apparent %.2f deg\n", atan2(50, 0) * 180 / pi, atan2(10, sqrt(50*50 - 10*10)) * 180 / pi }'
awk 'BEGIN { pi = atan2(0, -1); printf "cylindre : centre a %.2f deg\n", atan2(100, 0.6) * 180 / pi }'
awk 'BEGIN { printf "plan : (P0 - O).n = %g\n", (0 - -50)*0 + (0 - 0)*1 + (0 - 20)*0 }'
```

Sortie :

```
### demi-largeur pour FOV 70 (mawk n'a pas tan)
0.700208
### tan.c
FOV 0     : tan(FOV/2 en radians) = 0 ; tan(FOV/2 sans conversion) = 0.000000
FOV 70    : tan(FOV/2 en radians) = 0.70020753820970971 ; tan(FOV/2 sans conversion) = 0.473815
FOV 90    : tan(FOV/2 en radians) = 0.99999999999999989 ; tan(FOV/2 sans conversion) = 1.619775
FOV 179   : tan(FOV/2 en radians) = 114.58865012931011 ; tan(FOV/2 sans conversion) = 28.244271
FOV 180   : tan(FOV/2 en radians) = 16331239353195370 ; tan(FOV/2 sans conversion) = -1.995200
### fenetre 800 x 600, FOV 70 : pixels (0, 0) et (400, 300), centre du pixel, camera vers (0,0,1)
-0.699333 0.524281 1
0.000875 -0.000875 1
### scene d'exemple du sujet : angle entre la direction de la camera (0,0,1) et chaque objet, vu de (-50,0,20)
sphere : centre a 90.00 deg, rayon apparent 11.54 deg
cylindre : centre a 89.66 deg
plan : (P0 - O).n = 0
```

Les deux lignes « pixel » écrivent le changement de repère pixel → écran **pour une caméra vers +z**, pixel en nombres (précédent fract-ol 5.C.4) ; à faire valider (§5.B.2, §5.B.5).

### `t3.sh` (sphère, plan, cylindre)

```sh
#!/bin/bash
# Rayon-sphere : b et c calcules a la main dans la carte, awk ne fait que l'arithmetique.
echo "### A : O=(0,0,0) d=(0,0,1), sphere (0,0,20) r=10 : b=-40, c=300"
awk 'BEGIN { b = -40; c = 300; D = b*b - 4*c; print D, (-b - sqrt(D)) / 2, (-b + sqrt(D)) / 2 }'
echo "### B : d=(0.6,0,0.8) : b=-32, c=300"
awk 'BEGIN { b = -32; c = 300; print b*b - 4*c }'
echo "### C : O=(0,0,20) au centre : b=0, c=-100"
awk 'BEGIN { b = 0; c = -100; D = b*b - 4*c; print D, (-b - sqrt(D)) / 2, (-b + sqrt(D)) / 2 }'
echo "### D : O=(10,0,0) d=(0,0,1) : b=-40, c=400"
awk 'BEGIN { b = -40; c = 400; D = b*b - 4*c; print D, (-b - sqrt(D)) / 2 }'
echo "### E : diametre 20 pris pour rayon : b=-40, c=0"
awk 'BEGIN { b = -40; c = 0; D = b*b - 4*c; print D, (-b - sqrt(D)) / 2, (-b + sqrt(D)) / 2 }'
echo "### rayon-plan : t = 30, puis rayon parallele"
awk 'BEGIN { print (0*0 + 0*0 + 30*(-1)) / (0*0 + 0*0 + 1*(-1)), (0*0 + 0*0 + 30*1) / (0*0 + 0*0 + 1*1) }'
awk 'BEGIN { print (0*0 + 0*0 + 30*(-1)) / (1*0 + 0*0 + 0*(-1)) }'; echo "exit $?"
echo "### cylindre (0,0,0), axe (0,1,0), diametre 2, hauteur 4"
echo "-- R1 : O=(0,0,-5) d=(0,0,1), cercle dans (x,z) : a=1, b=-10, c=24"
awk 'BEGIN { a = 1; b = -10; c = 24; D = b*b - 4*a*c; print D, (-b - sqrt(D)) / (2*a), (-b + sqrt(D)) / (2*a) }'
echo "-- R2 : O=(0,10,0) d=(0,-1,0) : a = 0*0 + 0*0"
awk 'BEGIN { a = 0*0 + 0*0; b = 0; c = 0 - 1; D = b*b - 4*a*c; print D, (-b + sqrt(D)) / (2*a) }'; echo "exit $?"
echo "-- R2, disque du haut y=2 : t, puis distance au centre du disque"
awk 'BEGIN { t = (2 - 10) / -1; print t, sqrt(0*0 + 0*0) }'
echo "-- R3 : O=(0,3,-5) d=(0,0,1) : memes t que R1, hauteur du point"
awk 'BEGIN { print 3 + 4*0, 3 + 6*0 }'
```

Sortie :

```
### A : O=(0,0,0) d=(0,0,1), sphere (0,0,20) r=10 : b=-40, c=300
400 10 30
### B : d=(0.6,0,0.8) : b=-32, c=300
-176
### C : O=(0,0,20) au centre : b=0, c=-100
400 -10 10
### D : O=(10,0,0) d=(0,0,1) : b=-40, c=400
0 20
### E : diametre 20 pris pour rayon : b=-40, c=0
1600 0 40
### rayon-plan : t = 30, puis rayon parallele
30 30
-inf
exit 0
### cylindre (0,0,0), axe (0,1,0), diametre 2, hauteur 4
-- R1 : O=(0,0,-5) d=(0,0,1), cercle dans (x,z) : a=1, b=-10, c=24
4 4 6
-- R2 : O=(0,10,0) d=(0,-1,0) : a = 0*0 + 0*0
0 nan
exit 0
-- R2, disque du haut y=2 : t, puis distance au centre du disque
8 0
-- R3 : O=(0,3,-5) d=(0,0,1) : memes t que R1, hauteur du point
3 3
```

### `t4.sh` (acné, `nan`, `-lm`, couleurs)

```sh
#!/bin/bash
echo "### acne (double)"; cc -Wall -Wextra -Werror acne.c -o /tmp/a -lm && /tmp/a
echo "### acne (float)"; cc -Wall -Wextra -Werror -D T=float acne.c -o /tmp/f -lm && /tmp/f
echo "### nan"; cc -Wall -Wextra -Werror nan.c -o /tmp/n -lm && /tmp/n 0 -1
echo "### lm : sans -lm puis avec"; cc -Wall -Wextra -Werror lm.c -o /tmp/l 2>&1 | grep -m1 -E 'undefined|error' ; [ -x /tmp/l ] && /tmp/l 2; cc -Wall -Wextra -Werror lm.c -o /tmp/l -lm && /tmp/l 2
echo "### couleurs"
awk 'BEGIN { print 0.2*255 + 0.7*255*1, int(0.2*255 + 0.7*255*1), 0.2*255 + 0.7*255 + 0.7*255 }'
printf '0x%06X 0x%06X 0x%06X\n' $(( (300 << 16) | (0 << 8) | 0 )) $(( ((300 << 16) | (0 << 8) | 0) & 0xFFFFFF )) $(( (0 << 16) | (300 << 8) | 0 ))
echo "### lumiere ambiante seule : 0.2 x (255,255,255)/255 x (255,0,0)"
awk 'BEGIN { print 0.2 * 255/255 * 255, 0.2 * 255/255 * 0, 0.2 * 255/255 * 0 }'
```

Sortie :

```
### acne (double)
t = 10.366169907019302
P = (-1.6298299141647705, 1.0186436963529815, 10.186436963529815)
|P - C|^2 - r^2 = -7.11e-14
N.L = 0.337
rayon d'ombre : racines -6.74 et 1.07e-14
### acne (float)
t = 10.366168975830078
P = (-1.6298298835754395, 1.0186436176300049, 10.186436653137207)
|P - C|^2 - r^2 = 0
N.L = 0.337
rayon d'ombre : racines -6.74 et -3.53e-08
### nan
0.0 / 0.0      = nan
1.0 / 0.0      = inf
sqrt(-1)       = nan
nan < 1 : 0 ; nan > 1 : 0 ; nan == nan : 0 ; isnan : 1
### lm : sans -lm puis avec
lm.c:(.text+0x31): undefined reference to `sqrt'
1.414214
### couleurs
229.5 229 408
0x12C0000 0x2C0000 0x012C00
### lumiere ambiante seule : 0.2 x (255,255,255)/255 x (255,0,0)
51 0 0
```

### `t5.sh` (Expose)

```sh
#!/bin/bash
# Expose : combien d'événements reçoit un hook, au lancement puis après unmap/map (xdotool, sans gestionnaire de fenêtres).
M="-I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11"
cc -Wall -Wextra -Werror expose.c -o /tmp/e $M || exit 1
Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & x=$!; export DISPLAY=:9
i=0; while [ $i -lt 10 ] && ! xdpyinfo >/dev/null 2>&1; do sleep 0.5; i=$((i+1)); done
xdpyinfo >/dev/null 2>&1 || { echo "Xvfb absent"; exit 1; }
timeout 8 /tmp/e avec > /tmp/sortie & p=$!
i=0; while [ $i -lt 10 ] && ! grep -q pret /tmp/sortie 2>/dev/null; do sleep 0.25; i=$((i+1)); done
w=$(timeout 2 xdotool search --name '^expose$' | head -1)
[ -n "$w" ] || { echo "fenetre introuvable"; kill $p $x; exit 1; }
sleep 0.5; echo "-- avant unmap"; grep expose /tmp/sortie
timeout 2 xdotool windowunmap --sync $w; timeout 2 xdotool windowmap --sync $w
sleep 0.5; echo "-- apres unmap + map"; grep expose /tmp/sortie
kill $p 2>/dev/null; wait $p 2>/dev/null; kill $x
```

Sortie (identique à chaque lancement : six lancements en tout, dont trois avec la version finale ci-dessus, 3,5 à 3,7 s docker compris) :

```
-- avant unmap
expose 1
-- apres unmap + map
expose 1
expose 2
```

Pire cas des attentes : 5 s (Xvfb) + 2,5 s (« pret ») + 2 s (`search`) + 0,5 + 2 + 2 + 0,5 s = 14,5 s, plus la compilation et le démarrage de docker (environ 2 à 3 s mesurés) : sous les 20 s. `expose 1` est l'Expose que `mlx_new_window` attend puis remet dans la file (`mlx_int_wait_first_expose` : `XWindowEvent` puis `XPutBackEvent`) [source].

### `acne.c`

```c
/* Acné d'ombre sur UN rayon et UNE sphère, valeurs en dur (scène du sujet :
   sp 0,0,20 20 et L -40,50,0). Pas de fonction, pas de boucle.
   cc acne.c -lm ; cc -D T=float acne.c -lm */
#include <stdio.h>
#include <math.h>
#ifndef T
# define T double
#endif

int	main(void)
{
	T	n;
	T	d[3];
	T	b;
	T	c;
	T	t;
	T	p[3];
	T	reste;
	T	l[3];
	T	b2;

	n = sqrt(0.16 * 0.16 + 0.1 * 0.1 + 1.0);
	d[0] = -0.16 / n;
	d[1] = 0.1 / n;
	d[2] = 1.0 / n;
	b = 2 * (d[2] * -20);
	c = 20 * 20 - 10 * 10;
	t = (-b - sqrt(b * b - 4 * c)) / 2;
	p[0] = t * d[0];
	p[1] = t * d[1];
	p[2] = t * d[2];
	printf("t = %.17g\nP = (%.17g, %.17g, %.17g)\n", t, p[0], p[1], p[2]);
	reste = p[0] * p[0] + p[1] * p[1] + (p[2] - 20) * (p[2] - 20) - 10 * 10;
	printf("|P - C|^2 - r^2 = %.3g\n", reste);
	n = sqrt((-40 - p[0]) * (-40 - p[0]) + (50 - p[1]) * (50 - p[1])
			+ (0 - p[2]) * (0 - p[2]));
	l[0] = (-40 - p[0]) / n;
	l[1] = (50 - p[1]) / n;
	l[2] = (0 - p[2]) / n;
	printf("N.L = %.3f\n", (p[0] * l[0] + p[1] * l[1] + (p[2] - 20) * l[2]) / 10);
	b2 = 2 * (l[0] * p[0] + l[1] * p[1] + l[2] * (p[2] - 20));
	printf("rayon d'ombre : racines %.3g et %.3g\n",
		(-b2 - sqrt(b2 * b2 - 4 * reste)) / 2, (-b2 + sqrt(b2 * b2 - 4 * reste)) / 2);
	return (0);
}
```

Ce programme contient, écrits en dur, un calcul d'intersection rayon-sphère et un calcul d'éclairage N·L **sur un point** : c'est le plus proche du corrigé de toute l'annexe. Il reste un `main` sans paramètre, sans boucle, à valeurs fixes ; à faire valider avant de le mettre en page (§5.B.1). Variante prudente pour la page : n'afficher que `reste` et la racine positive, et laisser N·L en prose.

### `nan.c`

```c
/* Ce que rendent les calculs impossibles en double (IEEE 754). Valeurs lues
   dans argv pour que le compilateur ne calcule pas à l'avance : ./t 0 -1 */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>

int	main(int argc, char **argv)
{
	double	zero;
	double	moins_un;
	double	x;

	if (argc < 3)
		return (1);
	zero = atof(argv[1]);
	moins_un = atof(argv[2]);
	x = zero / zero;
	printf("0.0 / 0.0      = %f\n", x);
	printf("1.0 / 0.0      = %f\n", 1.0 / zero);
	printf("sqrt(-1)       = %f\n", sqrt(moins_un));
	printf("nan < 1 : %d ; nan > 1 : %d ; nan == nan : %d ; isnan : %d\n",
		x < 1, x > 1, x == x, isnan(x) != 0);
	return (0);
}
```

(`atof` sert ici à l'outil de banc, pas au projet, où il est interdit.)

### `tan.c`

```c
/* tan() en radians, aux bornes du FOV du sujet [0,180]. ./t 0 70 180 */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>

int	main(int argc, char **argv)
{
	int		i;
	double	fov;

	i = 1;
	while (i < argc)
	{
		fov = atof(argv[i]);
		printf("FOV %-5s : tan(FOV/2 en radians) = %.17g ; tan(FOV/2 sans conversion) = %.6f\n",
			argv[i], tan(fov / 2 * M_PI / 180), tan(fov / 2));
		i++;
	}
	return (0);
}
```

### `lm.c`

```c
/* sqrt d'une valeur connue seulement à l'exécution : faut-il -lm ? */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>

int	main(int argc, char **argv)
{
	(void)argc;
	printf("%f\n", sqrt(atof(argv[1])));
	return (0);
}
```

### `expose.c`

```c
/* Une fenêtre, une image blanche posée UNE fois. Avec l'argument « avec »,
   un hook Expose compte les événements et repose l'image. Rien de miniRT.
   Le programme ne s'arrête pas seul : le banc le tue. */
#include <stdio.h>
#include <string.h>
#include <mlx.h>

typedef struct s_app
{
	void	*mlx;
	void	*win;
	void	*img;
	int		n;
}	t_app;

static int	sur_expose(void *param)
{
	t_app	*a;

	a = param;
	a->n++;
	printf("expose %d\n", a->n);
	fflush(stdout);
	mlx_put_image_to_window(a->mlx, a->win, a->img, 0, 0);
	return (0);
}

int	main(int argc, char **argv)
{
	t_app	a;
	int		bpp;
	int		ligne;
	int		boutisme;

	a.n = 0;
	a.mlx = mlx_init();
	if (a.mlx == NULL)
		return (1);
	a.win = mlx_new_window(a.mlx, 200, 100, "expose");
	a.img = mlx_new_image(a.mlx, 200, 100);
	memset(mlx_get_data_addr(a.img, &bpp, &ligne, &boutisme), 0xFF, 100 * ligne);
	mlx_put_image_to_window(a.mlx, a.win, a.img, 0, 0);
	if (argc > 1 && strcmp(argv[1], "avec") == 0)
		mlx_expose_hook(a.win, sur_expose, &a);
	printf("pret\n");
	fflush(stdout);
	mlx_loop(a.mlx);
	return (0);
}
```

Le prototype `int (*)(void *)` du hook est celui du `mlx.h` du banc ; avec celui de l'archive de l'intra (`int (*)()`), une fonction `int f(t_app *)` compilerait aussi (5.A.2).
