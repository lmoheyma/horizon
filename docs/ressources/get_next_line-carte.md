# get_next_line : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les mécanismes, on fait expérimenter avec les **originaux** (`read`, `open`, `close`, `lseek`, et `getline`/`fgets` de la libc pour comparer), et avec `static` dans des fonctions qui **n'ont rien à voir** avec le sujet (un compteur). On ne donne **jamais** la solution ni de code C qui résout une partie du sujet : pas de `get_next_line`, pas de conservation d'octets d'un appel à l'autre, pas de recherche de `\n` dans un tampon écrite pour le projet, pas de concaténation ni d'extraction de ligne. Les petits programmes des expériences **appellent** l'original pour observer son comportement.
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet v14.3 fourni par l'auteur (version de l'intra).
> - **[fiche]** : lu dans la copie publique de la feuille de correction (capture du 2023-03-29, voir 2.1).
> - **[man]** : lu dans une man page (manpages-dev **5.10**-1ubuntu1 d'Ubuntu 22.04, celle du banc et, d'après nous, du cluster), dans le standard C (brouillon **N1570**) ou un manuel officiel (lien en §3).
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous. Quand le résultat dépend de la plateforme, je précise laquelle (amd64, arm64, macOS).
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-11-02.
>
> **Banc de test** : trois plateformes, mêmes programmes (Annexe A).
> - **amd64** : image `horizon-docs-verif-libft:22.04-amd64` (Ubuntu 22.04, `build-essential valgrind libbsd-dev clang make binutils`), lancée avec `--platform linux/amd64` sur un Mac à puce Apple, donc **émulée par Rosetta**. `cc` = gcc **11.4.0**, glibc **2.35**, valgrind **3.18.1**. C'est la référence : le cluster est en Linux x86_64 [déduit, comme pour les cartes libft et ft_printf].
> - **arm64** : image `horizon-libft-verif:22.04`, même contenu, native **aarch64**. Sert à repérer ce qui dépend de l'architecture, et à lire les **numéros de fd** (voir ci-dessous).
> - **macOS** : l'hôte, macOS **26.3.1** sur Mac à puce Apple, `cc` = **Apple clang 17.0.0**, libc d'Apple ; `leaks` à la place de valgrind.
>
> **Rosetta et les fd** (carte libft §5.13) : sous émulation amd64, les fd **3 à 11** sont déjà ouverts dans chaque process (`/usr/bin/bash`, `/run/rosetta/rosetta`, `/usr/bin/ls`) ; le premier `open` rend **12** au lieu de 3 [testé]. La carte libft en comptait 3 à 8 : le nombre dépend des shells imbriqués par `run.sh` et `verif.sh` sous Rosetta [déduit]. Ce projet manipule beaucoup de numéros de fd : **tout ce qui affiche un numéro de fd ou compte jusqu'à la limite est lu en arm64 et sur macOS**, l'amd64 est noté comme artefact.
>
> Lancement type : `./run.sh amd64|arm64|both ./verif.sh` (Docker) et `./mac.sh` sur l'hôte. Les man pages 5.10 ont été extraites du paquet `manpages-dev` 5.10-1ubuntu1 (`apt-get download` dans le conteneur arm64 ; l'image n'installe pas les pages).

---

## 1. Sujet

### 1.0 Version de l'intra : 14.3 (PDF fourni par l'auteur) [sujet]

Le PDF fait 11 pages. Titre « Get Next Line », sous-titre « Reading a line from a file descriptor is way too tedious. », « Version: 14.3 ». Résumé : « This activity is about programming a function that returns a line read from a file descriptor. »

| Chapitre | Titre | Page |
|---|---|---|
| I | Goals | 2 |
| II | Common Instructions | 3 |
| III | AI Instructions | 5 |
| IV | Mandatory part | 7 |
| V | Readme Requirements | 9 |
| VI | Bonus part | 10 |
| VII | Submission and peer-evaluation (modification du code pendant la soutenance) | 11 |

**Ce qui change par rapport à libft v19.3 et ft_printf v12.1 (à dire en tête de la Vue d'ensemble)** :
- **Le rendu est une fonction, pas une bibliothèque** : trois fichiers à la racine, pas de `.a`.
- **Pas de Makefile demandé** : le tableau de rendu n'en cite pas, et la règle du chapitre II commence par « If the subject requires it, you must submit a Makefile » [sujet]. Le correcteur compile lui-même avec la ligne donnée par le sujet (1.2).
- **La libft est interdite** (« You are not allowed to use your libft in this project. ») : l'inverse de ft_printf [sujet].
- **Le README demande** « A detailed explanation and justification of the algorithm selected for this project » [sujet].
- Chapitre I : le projet enseigne « an important concept in C programming: static variables. » [sujet].

### 1.1 Version (copies publiques)

- Je n'ai pas reconstitué l'historique des numéros de version : la v14.3 est la référence.
- La feuille de correction publique (2.1) date de mars 2023 et ne parle ni du README ni de la modification en soutenance : elle précède les chapitres III, V et VII de cette version [fiche ; déduit].
- Tripouille/gnlTester n'a pas de commit lié à un changement de sujet récent (derniers commits 2026-03-14 : vérification de l'`#include` de l'en-tête, couleurs du terminal) : le contenu technique n'a apparemment pas changé [déduit].

### 1.2 Partie obligatoire (v14.3) [sujet]

**Tableau de rendu** (mot pour mot) :

| | |
|---|---|
| Function Name | `get_next_line` |
| Prototype | `char *get_next_line(int fd);` |
| Files to Submit | `get_next_line.c, get_next_line_utils.c, get_next_line.h, all at the root of the repository` |
| Parameters | `fd: The file descriptor to read from` |
| Return Value | `Read line: correct behavior` / `NULL: there is nothing else to read, or an error occurred` |
| External Function | `read, malloc, free` |
| Description | « Write a function that returns a line read from a file descriptor » |

Exigences (liste exacte) :
- « Repeated calls (e.g., using a loop) to your get_next_line() function should let you read the text file pointed to by the file descriptor, one line at a time. »
- « Your function should return the line that was read. If there is nothing left to read or if an error occurs, it should return NULL. »
- « Make sure that your function works as expected both when reading a file and when reading from the standard input. »
- « Please note that the returned line should include the terminating \n character, except when the end of the file is reached and the file does not end with a \n character. »
- « Your header file get_next_line.h must at least contain the prototype of the get_next_line() function. »
- « Add all the helper functions you need in the get_next_line_utils.c file. »
- Encadré : « A good start would be to know what a static variable is. »

**BUFFER_SIZE** (mot pour mot) :
- « Because you will have to read files in get_next_line(), add this option to your compiler call: -D BUFFER_SIZE=n It will define the buffer size for read(). The buffer size value will be adjusted by your peer evaluators and the Moulinette to test your code. »
- Encadré : « We must be able to compile this project with and without the -D BUFFER_SIZE flag in addition to the usual flags. You may choose any default value you prefer. »
- « You will compile your code as follows (a buffer size of 42 is used as an example): `cc -Wall -Wextra -Werror -D BUFFER_SIZE=42 <files>.c` (Note: the files must be at the root of the repository). »
- Encadré : « Does your function still work if the BUFFER_SIZE value is 9999? If it is 1? 10000000? Do you know why? »
- Encadré : « Try to read as little as possible each time get_next_line() is called. If you encounter a new line, you have to return the current line. Don't read the whole file and then process each line. »

**Comportements indéfinis déclarés par le sujet** :
- « get_next_line() exhibits undefined behavior if the file associated with the file descriptor is modified after the last call, while read() has not yet reached the end of the file. »
- « get_next_line() also exhibits undefined behavior when reading a binary file. However, you can implement a logical way to handle this behavior if you want to. »

**Interdits** (encadré « Forbidden ») : « You are not allowed to use your libft in this project. » ; « lseek() is forbidden. » ; « Global variables are forbidden. »

**Ce que le sujet ne dit pas** (important pour ne rien lui attribuer) [sujet ; relu en entier] :
- Rien sur la valeur de BUFFER_SIZE **0 ou négative**, ni sur une valeur absurde ; seulement 1, 9999, 10000000 et 42 sont cités.
- Rien sur ce que deviennent les données **déjà lues** quand `read` échoue plus tard, ni sur ce qui reste en mémoire si l'appelant **arrête** de lire avant la fin.
- Rien sur un fd fermé puis rouvert (même numéro).
- Rien sur le fait que l'appelant doive libérer la ligne : c'est une conséquence de `malloc` dans les fonctions autorisées et de « Memory leaks will not be tolerated » [déduit].
- Le mot « file » : le tableau dit « read the text file pointed to by the file descriptor », mais le chapitre VII rappelle « A file descriptor does not only point to regular files. » (pipes, terminal).

### 1.3 Fonctions externes autorisées [sujet]

`read`, `malloc`, `free`. Rien d'autre : ni `open`/`close` (l'appelant ouvre), ni la libft, ni `lseek`, ni `<stdio.h>` [sujet ; déduit]. Les fonctions d'aide se recodent dans `get_next_line_utils.c`.

### 1.4 Bonus (chapitre VI) [sujet]

« This project is straightforward and does not support complex bonus features. » Liste exacte :
- « Develop get_next_line() using only one static variable. »
- « Your get_next_line() can manage multiple file descriptors at the same time. For example, if you are reading from file descriptors 3, 4, and 5, you should be able to read from a different file descriptor with each call, without losing track of the reading state of each file descriptor or returning a line from a different one. »

Fichiers : « Append the _bonus.[c\h] suffix to the bonus part files. » → `get_next_line_bonus.c`, `get_next_line_bonus.h`, `get_next_line_utils_bonus.c`, à la racine, **en plus** des fichiers obligatoires. Encadré « The bonus part will only be assessed if the mandatory part is perfect. »

Le sujet ne dit **rien** de la limite du nombre de fd (`OPEN_MAX`, `ulimit -n`) : c'est un sujet de soutenance, pas une exigence (voir concept 9).

### 1.5 Chapitres III, V, VII [sujet]

- **III « AI Instructions »** : même texte que libft v19.3 et ft_printf v12.1 (« You should not ask for direct answers to the AI », exemples de bonne et mauvaise pratique). Rien de propre à get_next_line.
- **V « Readme Requirements »** : `README.md` à la racine ; première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec l'usage de l'IA) ; ajout propre : « A detailed explanation and justification of the algorithm selected for this project must also be included. »
- **VII « Submission and peer-evaluation »** : encadré « When writing your tests, remember that: 1) Both the buffer size and the line size can be of very different values. 2) A file descriptor does not only point to regular files. » ; « Once passed, do not hesitate to add your get_next_line() to your libft. » ; paragraphe sur la modification en soutenance, identique à ft_printf (« a minor behaviour change, a few lines of code to write or rewrite », « feasible within a few minutes »).

### 1.6 Règles communes (chapitre II) qui comptent pour get_next_line [sujet]

- Norm, bonus compris ; une erreur de norme = 0.
- « Your functions should not quit unexpectedly (segmentation fault, bus error, double free, etc.) except for undefined behavior. » Utile pour le fichier binaire et le fichier modifié (UB déclarés), pas pour un fd invalide (la fiche exige `NULL`, 2.1).
- « All heap-allocated memory must be properly freed when necessary. Memory leaks will not be tolerated. »
- Makefile : seulement « If the subject requires it » : ici non.
- Bonus : « Bonuses must be placed in _bonus.{c/h} files, unless the subject specifies otherwise. » ; la règle `bonus` du Makefile ne s'applique pas faute de Makefile [déduit].
- Tests non rendus mais encouragés, utilisables en soutenance.

**Norme et « Global variables are forbidden »** : la Norme 4.1 (dépôt `42School/norminette`, `pdf/en.norm.tex`) dit « Using global variables that are not marked const or static is forbidden and is considered a norm error, unless the project explicitly allows them. » [lu]. Une variable `static` **déclarée hors de toute fonction** est donc permise par la Norme, mais le sujet interdit les « global variables » sans préciser. Le standard ne connaît pas le mot « global » : il parle de portée de fichier et de liaison interne (N1570 6.2.1, 6.2.2) [man]. Lecture prudente : une `static` locale à une fonction n'est pas une globale ; une `static` de portée fichier est **discutable** : elle reste une variable globale, à liaison interne. On recommande la `static` locale [déduit ; décision du contrôleur, §5.B.5].

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, dossier `Cursus/Get_next_line` (<https://github.com/wormav/42_eval/tree/main/Cursus/Get_next_line>). Une **capture d'écran** (`img/all.jpg`, 1080 × 13065) de l'intra, **en anglais**, datée par ses métadonnées EXIF du **2023-03-29**, plus une transcription `index.html` dont j'ai vérifié qu'elle concorde avec la capture ; ajoutées au dépôt le 2025-01-30 (commit unique). Elle précède donc la v14.3. Contenu [fiche] :

- **Introduction et Guidelines** : les mêmes que libft et ft_printf (dépôt cloné, alias, segfault = 0, fuites vérifiées avec « leaks, valgrind, or e_fence »).
- **Partie obligatoire**, quatre blocs Yes/No :
  - « Norminette » ;
  - « Compilation » : « It must be possible to compile this project with and without this flag in addition to the flags: -Wall -Wextra -Werror. » ;
  - « Error management » : « Pass an arbitrary file descriptor to the get_next_line function on which it is not possible to read, for example 42. The function must return NULL. » ; « Check the error returns for read and malloc. » ;
  - « Testing » : le correcteur fournit un `main` qui vérifie que le retour est `NULL` en cas d'erreur, et sinon « the line read, always with a \n at the end except if the end of file was reached and does not end with a \n character. » Puis « Test all the possible combinations of the following rules » : « Large BUFFER_SIZE (>1024) », « Small BUFFER_SIZE (< 8, and 1) », « BUFFER_SIZE exactly the length of the line to read », « 1 byte variant (+/-) between the line and the BUFFER_SIZE », « Read on stdin », « Read from a file », « (Multiple/Single) Long line (2k+ characters) », « (Multiple/Single) Short line (< 4 characters, even 1) », « (Multiple/Single) Empty line ».
- **Partie bonus** (« if, and only if, the mandatory part has been entirely and perfectly done ») :
  - « Multiple fd reading » : mêmes tests avec plusieurs fd, « Combine with a non-existing fd to check for errors. » ;
  - « Single static variable » : « Check the code and verify if there is indeed only one static variable. »
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Norme, Cheat, Crash, Concerning situation, Leaks, Forbidden function, Can't support / explain code.

Conséquences [déduit] :
- Le fd 42 est le test d'erreur explicite ; « Check the error returns for read and malloc » veut dire **lire le code** (chaque retour de `read` et de `malloc` est-il testé ?), pas forcément provoquer l'erreur.
- « Read on stdin » ne précise pas si stdin est un fichier redirigé, un pipe ou un terminal ; les trois se comportent différemment (concept 2). Les deux testers alimentent stdin par une **redirection de fichier** (`< files/...`), pas par un terminal.
- La fiche ne prévoit pas de modification en soutenance ; la v14.3 le permet « if it is mentioned in the evaluation guidelines » [à vérifier sur la fiche actuelle].

### 2.2 Testers publics

| Tester | URL | Ce qu'il teste réellement | Remarques |
|---|---|---|---|
| **gnlTester** (Tripouille) | <https://github.com/Tripouille/gnlTester> | `make m` (obligatoire), `make b` (bonus), `make a`. Compile les fichiers de l'étudiant avec **gcc** `-Wall -Wextra -Werror -D BUFFER_SIZE=1`, `=42`, `=10000000`, puis le harnais avec **clang++** `-Wno-everything`. Fichiers : `empty`, `nl`, lignes de 41, 42, 43 caractères avec et sans `\n` final, `multiple_nlx5`, lignes alternées, `big_line` (10 000 caractères), et stdin alimenté par `< files/alternate_line_nl_with_nl`. fd invalides : `1000`, `-1`, fd fermé. Fuites : `malloc`/`free` interceptés (MOK/MKO), et `valgrind -q --leak-check=full` **sous Linux seulement**. Timeout 1 s par test (`TIMEOUT_US = 1000000`). | Dernier push **2026-03-14** (copie lue ce jour). **Contrôle de « read as little as possible »** : avec `BUFFER_SIZE=42`, après la première ligne de `42_with_nl` (43 octets), il fait un `read(fd, &c, 1)` brut et attend `'1'` : une fonction qui a lu plus loin échoue [lu dans `tests/mandatory.cpp`]. **Compteur de static** du bonus : `cat ../*bonus.c \| grep -E 'static.*;' \| wc -l` : il compte aussi les prototypes `static` (2 sur un fichier jouet qui n'a qu'une variable `static`) [testé]. « MOK / MKO = test about your malloc size (this shouldn't be tested by moulinette) » [README]. |
| **fsoares** (dans Francinette) | <https://github.com/xicodomingues/francinette> (`tests/get_next_line/fsoares`) | `clang`, `BUFFER_SIZE` 1, 10, 1000000 ; `-fsanitize=address` sauf sous Linux. Remplace `read` par un wrapper qui **arrête le test si `read` est appelé avec une taille qui n'est ni `BUFFER_SIZE` ni 0** (« Please use the read size provided by the compile variable BUFFER_SIZE »). Simule un `read` qui renvoie -1 en cours de fichier (`read_error.txt`) et attend `NULL`, puis, après `close` et un nouvel `open`, une lecture **depuis le début** ; message d'aide : « You should clear the static buffer when a call to read returns -1 ». Mode strict : fait échouer chaque `malloc` tour à tour. Bonus : fd entrelacés, erreur sur un fd pendant qu'un autre continue. | Francinette est **archivé** (dernier push **2024-12-06**). Deux **conventions de tester** que le sujet n'écrit pas : la taille exacte passée à `read`, et « une erreur de `read` efface ce qui était déjà lu ». La seconde est l'inverse de ce que fait la glibc pour `getline` (2.3). |
| gnl-station-tester (kodpe) | <https://github.com/kodpe/gnl-station-tester> | « 42 school get next line tester - 2022 » | Dernier push 2023-11. Non lu [à vérifier avant de le citer]. |
| 42cursus_gnl_tests (mrjvs) | <https://github.com/mrjvs/42cursus_gnl_tests> | — | Dernier push 2021-03. Non lu ; probablement antérieur aux versions récentes. |

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes sur `read`, `open`, `lseek`, `getline`, `fgets`, gcc, clang ou valgrind sont **[testé]** (programmes en Annexe A). Les lignes sur `get_next_line` décrivent ce qu'attendent le sujet, la fiche ou les testers.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| Le `\n` fait partie de la ligne | `getline` sur `un\n\ndeux\ntrois` : retours 3, 1, 5, 5 ; les trois premières finissent par `\n`, la dernière non | Le sujet l'exige (« should include the terminating \n character ») ; la fiche le fait vérifier par le `main` du correcteur. Une ligne vide est donc `"\n"` (longueur 1), pas `""`. |
| Dernière ligne sans `\n` | `getline` sur `abc` : une ligne `abc` (3 octets, sans `\n`), puis -1 | Le sujet : « except when the end of the file is reached and the file does not end with a \n character ». La dernière ligne doit être rendue, pas perdue. Tripouille : fichiers `*_no_nl`. |
| Fichier vide | `read` → 0 dès le premier appel ; `getline` → -1 tout de suite | Rien à lire : `NULL` au premier appel [sujet]. Tripouille `files/empty` : deux appels, deux `NULL`. |
| Fichier qui ne contient que `\n` | `getline` : une ligne de longueur 1, puis -1 | Distinguer « ligne vide » et « fin de fichier ». |
| `read` rend moins que demandé : fichier | `read(fd, buf, 100)` sur un fichier de 43 octets → 43, puis 0 | « It is not an error if this number is smaller than the number of bytes requested » [man read(2)]. |
| `read` rend moins que demandé : pipe | Écrivain `ab` (pause) `cd\n` (pause) `ef` : `read(0, buf, 100)` → 2, 3, 2, 0, sur les trois plateformes. Écrivain de 200 000 octets, `read` de 1 000 000 : Linux amd64 10 appels, jamais plus de 65 536 octets ; arm64 14 appels ; macOS 9 appels | Un `read` ne rend pas « une ligne » ni « tout » : il rend ce qui est disponible. La capacité d'un pipe Linux est de 65 536 octets [man pipe(7)]. Un `\n` peut tomber au milieu d'un morceau ou pas du tout. |
| `read` sur un terminal | Via `script` (vrai pseudo-terminal) : `bonjour⏎` → 8, `monde⏎` → 6, Ctrl-D → 0, sur Linux et macOS | En mode canonique, le terminal rend **une ligne par `read`** quelle que soit la taille demandée : un test au clavier ne montre jamais le cas « plusieurs lignes dans un seul `read` ». C'est pour ça qu'il faut aussi tester avec un fichier et un pipe [déduit]. |
| stdin depuis `/dev/null` | `read` → 0 au premier appel | Équivaut à un fichier vide. |
| `lseek` | `lseek(0, 0, SEEK_CUR)` : 0 si stdin est un fichier redirigé, **-1 `Illegal seek`** (ESPIPE) si stdin est un pipe, sur les trois plateformes | Interdit par le sujet ; et de toute façon impossible sur un pipe [man lseek(2) : « ESPIPE fd is associated with a pipe, socket, or FIFO »]. Des octets lus ne peuvent pas être « rendus » au fd. |
| Fichier modifié entre deux `read` | Fichier `abc\n` lu jusqu'à 0 ; on ajoute `def\n` : le `read` suivant rend `def\n` ; on tronque à 0 : `read` → 0 | `read` lit ce qu'il y a à l'offset au moment de l'appel. C'est l'UB déclaré par le sujet : ce que rend `get_next_line` dépend de ce qu'il a déjà lu [sujet ; déduit]. |
| fd -1, fd 42 jamais ouvert, fd fermé | `read` → -1, `Bad file descriptor` (EBADF), sur les trois plateformes | La fiche exige `NULL` pour le fd 42 ; Tripouille teste `1000`, `-1` et un fd fermé ; fsoares `-1`, `100` et un fd fermé. |
| Répertoire ouvert en lecture | `open(".", O_RDONLY)` réussit ; `read` → -1, `Is a directory` (EISDIR) | Un fd valide où l'on ne peut pas lire. |
| fd ouvert en écriture seule | `read` → -1, EBADF | « not open for reading » [man read(2)]. |
| `read(fd, buf, 0)` | Fichier valide : **0**, et encore 0 ; fd -1 ou 42 : **-1** EBADF (Linux et macOS) | « a read() with a count of 0 returns zero and has no other effects » [man read(2)]. Avec `BUFFER_SIZE=0`, un `read` réussi ressemble exactement à une **fin de fichier** [déduit]. Que doit faire `get_next_line` ? Le sujet se tait : rendre `NULL` est un choix défendable, l'étudiant doit savoir justifier le sien (§5.B.3). |
| `-D BUFFER_SIZE` **sans valeur** | La macro vaut **1** (gcc et Apple clang) | Piège de la fiche « with and without this flag » : sans `=n`, ce n'est pas « pas de flag », c'est 1. |
| Pas de `-D BUFFER_SIZE` | Le programme doit compiler quand même : valeur par défaut au choix [sujet] | La fiche le vérifie (« Compilation »). |
| `-D BUFFER_SIZE=` (vide), `=abc` | Erreur de compilation (`expected expression`, `'abc' undeclared`) | Hors de ce que demande la fiche ; à ne pas confondre avec « sans le flag ». |
| `BUFFER_SIZE=0` dans un tableau | `char t[0]` : accepté par gcc 11, clang 14 et Apple clang 17 avec `-Wall -Wextra -Werror` ; refusé seulement avec `-pedantic` (« ISO C forbids zero-size array ») | Un tableau de taille 0 n'est pas du C standard (N1570 6.7.6.2 : la taille doit être > 0) ; les compilateurs l'acceptent en extension. |
| `BUFFER_SIZE` négatif | `char t[-5]` : erreur de compilation (gcc `size of array 't' is negative`, clang `declared as an array with a negative size`). Converti en `size_t` : `malloc((size_t)-1)` → `NULL`, ENOMEM ; `read(fd, buf, (size_t)-1)` → -1, `Bad address` (Linux) ou `Invalid argument` (macOS) | gcc refuse même de compiler `malloc((size_t)-1)` écrit en dur (`-Werror=alloc-size-larger-than=`). Ce que doit faire `get_next_line` : le sujet se tait ; choix à justifier (§5.B.3). |
| `BUFFER_SIZE=10000000` | Tableau local de 10 000 000 octets : **Segmentation fault** (exit 139) sur les trois plateformes ; même taille avec `malloc` : OK. `ulimit -s` = 8192 Kio (Linux), 8176 Kio (macOS) | La pile d'un process est limitée (~8 Mio) ; un tableau local de 10 Mo la dépasse. C'est la réponse à « 10000000? Do you know why? » [testé ; man getrlimit(2) `RLIMIT_STACK`]. Tripouille compile avec 10000000. |
| `BUFFER_SIZE=1` | 10 Mo lus par `read` de 1 octet : **10 000 001 appels**, ~3 s (amd64 émulé et arm64) ; de 9 999 octets : 1 002 appels, < 0,05 s | Chaque `read` est un appel système. Correct mais lent ; Tripouille met un timeout de 1 s par test avec une ligne de 10 000 caractères. |
| Octet nul dans le fichier | `ab\0cd\n` : `getline` rend 6 (octets lus), mais `strlen` vaut **2** | Le retour de `get_next_line` est une chaîne C sans longueur : après un `\0`, l'appelant ne voit plus rien [déduit]. Un des effets du « binary file » UB. |
| Fichier binaire | `/bin/ls` (amd64 : 138 216 octets dont 39 835 nuls) : `getline` y trouve 402 « lignes » | UB déclaré par le sujet ; « a logical way to handle this behavior » est permis, pas exigé. |
| Erreur de `read` **en cours de route** (original) | `fopen`, un `getline`, puis `close(fileno(f))` sous le `FILE` : la glibc **continue à rendre les lignes déjà dans son tampon** (`A2\n`, `A3\n`), puis -1 EBADF. Avec un tampon de 4 octets (`A1\nA` déjà lu) : glibc rend **`A` sans `\n`**, puis -1 ; **macOS rend -1 tout de suite** et perd le `A` | Ce qui a été lu avant l'erreur : l'original le garde (glibc) ou le jette (macOS, en partie). fsoares exige qu'on le jette (« clear the static buffer »). Le sujet se tait : on présente les trois comportements, la règle de fsoares comme **convention de tester** ; l'étudiant choisit et défend (§5.B.1). |
| Fuite : tableau du tas gardé par un pointeur `static` | valgrind : « **still reachable** : 40 bytes in 1 blocks » (10 `int`), « definitely lost : 0 » ; **rien affiché** avec `valgrind -q --leak-check=full` (commande valgrind de Tripouille) ; mais le compteur interne de Tripouille (`LEAKS.KO`, `utils/leaks.cpp`, tous systèmes) et `check_leaks` de fsoares signalent tout bloc non libéré, atteignable ou non [lu dans le code] ; macOS `leaks` : « 0 leaks » | valgrind ne montre par défaut que « definite,possible » [manuel Memcheck]. La fiche dit « Any memory allocated on the heap must be properly freed before the end of execution. » : un bloc encore atteignable n'est pas une fuite au sens strict, mais il est à éviter : le voir avec `--show-leak-kinds=all` et n'en laisser aucun (§5.B.2). |
| Fuite : pointeur écrasé | « **definitely lost** : 42 bytes » ; affiché par la commande de Tripouille ; macOS : « 1 leak » | La vraie fuite, sans débat. |
| Fuite : la ligne rendue n'est pas libérée par l'appelant | `getline` puis `fclose` sans `free(ligne)` : « definitely lost : 120 bytes » (glibc) ; macOS : `leaks` ne voit pas forcément ce bloc (taille et détection varient d'un programme à l'autre, voir §5.A.13) | La ligne appartient à l'appelant ; un `main` de test qui oublie `free` fait accuser la fonction à tort. |
| `fopen` sans `fclose` | « still reachable : 472 bytes in 1 blocks » (le `FILE`) | Analogie : la libc aussi garde de l'état entre deux appels de lecture, et le libère à `fclose`. `get_next_line` n'a pas de `fclose` [déduit]. |
| Numéro de fd réutilisé | `a=3 b=4 ; close(a) ; open` → **3** (arm64, macOS ; 12 sous Rosetta) | « the lowest-numbered file descriptor not currently open » [man open(2)]. Un fd fermé puis rouvert porte le **même numéro** : ce que la fonction aurait gardé pour l'ancien fichier serait servi pour le nouveau. Test « open, error, open » de fsoares (bonus). |
| `OPEN_MAX` | glibc : **non défini** par `<limits.h>` ; macOS : défini, **10240**. `sysconf(_SC_OPEN_MAX)` = limite souple `RLIMIT_NOFILE` (1 048 576 au banc et dans le shell macOS). Avec `ulimit -n 1024` : `open` échoue au fd **1024** (dernier fd obtenu 1023), EMFILE | Un tableau `[OPEN_MAX]` ne compile pas sur le banc Linux sans `#include` d'un en-tête qui le définit ; et la vraie limite est celle du process, réglable. Sans `ulimit`, `open` a échoué vers 10 219 au banc et 10 239 sur macOS malgré une limite souple de 1 048 576 : non expliqué [à vérifier]. |
| Deux `FILE` lus en alternance | `getline` alterné sur `A1 A2 A3` et `B1 B2` : `A1 B1 A2 B2 A3`, puis EOF pour le second | Chaque flux garde son propre état : c'est ce que le bonus demande pour plusieurs fd. |
| `static` locale | `compter()` appelée 3 fois : 1, 2, 3, adresse identique ; la variable locale ordinaire vaut 1 à chaque fois ; une autre fonction a sa propre `static` | « Its lifetime is the entire execution of the program and its stored value is initialized only once, prior to program startup » [N1570 6.2.4p3]. Non initialisée : 0 ou pointeur nul [N1570 6.7.9p10]. `nm` : `b` (`.bss`, initialisée à 0) et `d` (`.data`, initialisée). |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet get_next_line v14.3 | PDF de l'intra (fourni par l'auteur, non public) | Exigences exactes | Source primaire. |
| R2 | Feuille de correction (copie wormav, capture 2023-03-29) | <https://github.com/wormav/42_eval/tree/main/Cursus/Get_next_line> | Tests de la soutenance : fd 42, combinaisons de BUFFER_SIZE et de lignes, stdin, bonus | Seule copie publique trouvée ; antérieure à la v14.3. |
| R3 | `read(2)` (man-pages 5.10) | <https://manpages.ubuntu.com/manpages/jammy/man2/read.2.html> | Retour : nombre d'octets, 0 = fin de fichier, -1 + `errno` ; « It is not an error if this number is smaller than the number of bytes requested » ; `count` = 0 ; EBADF, EISDIR, EINTR | Le cœur du projet. Version jammy = celle du banc. |
| R4 | `open(2)`, `close(2)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man2/open.2.html>, <https://manpages.ubuntu.com/manpages/jammy/man2/close.2.html> | Plus petit numéro libre, offset au début ; `close` et EBADF | Pour écrire ses `main` de test. |
| R5 | `getline(3)`, `fgets(3)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man3/getline.3.html>, <https://manpages.ubuntu.com/manpages/jammy/man3/fgets.3.html> | Ce qu'est une ligne pour la libc : « includes the newline character, if one was found » ; retour qui compte les octets nuls ; `fgets` « Reading stops after an EOF or a newline » | **Comparaison** de comportement (ce qui est rendu, quand). Les pages ne montrent pas comment ces fonctions sont écrites. |
| R6 | `pipe(7)`, `lseek(2)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man7/pipe.7.html>, <https://manpages.ubuntu.com/manpages/jammy/man2/lseek.2.html> | « a byte stream: there is no concept of message boundaries » ; fin de fichier quand l'écrivain ferme ; capacité 65 536 ; ESPIPE | Pourquoi stdin ne se relit pas. |
| R7 | `getrlimit(2)`, `sysconf(3)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man2/getrlimit.2.html>, <https://manpages.ubuntu.com/manpages/jammy/man3/sysconf.3.html> | `RLIMIT_NOFILE` (« one greater than the maximum file descriptor number »), `RLIMIT_STACK`, `_SC_OPEN_MAX` | Bonus (nombre de fd) et BUFFER_SIZE 10000000 (pile). |
| R8 | Brouillon C11 (N1570) | <https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf> | 6.2.4 (durées de stockage, « lifetime »), 6.7.9p10 (initialisation à zéro des `static`), 6.2.1-6.2.2 (portée, liaison), 6.7.6.2 (taille de tableau > 0) | Source primaire pour `static`. |
| R9 | codequoi, « Variables locales, globales et statiques en C » | <https://www.codequoi.com/variables-locales-globales-statiques-en-c/> | Durée de vie, portée, initialisation à 0, compteur `static` sur cinq appels, `static` de fichier invisible des autres fichiers | En français, ne parle pas de get_next_line (vérifié). |
| R10 | codequoi, « Manipuler un fichier à l'aide de son descripteur en C » | <https://www.codequoi.com/manipuler-un-fichier-a-laide-de-son-descripteur-en-c/> | Tables du noyau, `open`/`read`/`close`, offset, `dup` | En français ; ses exemples lisent par blocs de `BUFFER_SIZE` 100 et affichent le bloc, sans découper en lignes (vérifié). Elle présente aussi `lseek` : rappeler qu'il est interdit ici. |
| R11 | Manuel Valgrind, Memcheck, « Memory leak detection » | <https://valgrind.org/docs/manual/mc-manual.html> | Définitions de definitely / indirectly / possibly lost et still reachable ; `--show-leak-kinds` (défaut `definite,possible`) | Pour lire un rapport et comprendre ce que la commande de Tripouille cache. Manuel en ligne (version récente) ; le banc a valgrind 3.18 et se comporte comme décrit [testé]. |
| R12 | Tripouille/gnlTester | <https://github.com/Tripouille/gnlTester> | Cas testés, BUFFER_SIZE 1/42/10000000, timeout, contrôle de lecture minimale | Le tester le plus utilisé et maintenu. À lancer **après** ses propres tests. |
| R13 | fsoares (Francinette) | voir 2.2 | Erreur de `read` simulée, `malloc` qui échoue, fd entrelacés | Archivé ; ses conventions sont à présenter comme telles. |
| R14 | Norme 4.1 | <https://github.com/42School/norminette> (`pdf/en.norm.tex`) | Globales « not marked const or static » interdites ; déclaration et initialisation sur la même ligne permises pour les `static` ; directives du préprocesseur indentées dans un `#ifndef` | Une erreur de norme = 0. |
| R15 | Cartes libft et ft_printf d'Horizon | `docs/ressources/libft-carte.md` (concept 11, fd et `write`), `docs/ressources/ft_printf-carte.md` (concept 4, tampon de stdio) | fd, `write`, tampon de stdio | Les pages renvoient au lieu de répéter. |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| 42 cursus gitbook, page get_next_line | <https://42-cursus.gitbook.io/guide/1-rank-01/get_next_line> | Page vide de contenu technique (un paragraphe) ; renvoie à une vidéo YouTube de 20 min que je n'ai pas vue. Non citée faute de savoir si la vidéo montre la solution [à vérifier]. |
| Section EXAMPLE de `getline(3)` | man 5.10 | C'est une boucle de lecture ligne par ligne avec `getline` : sans danger en soi, mais elle n'apporte rien de plus que l'expérience 1 du concept 3. Les pages renvoient à DESCRIPTION et RETURN VALUE. |
| Dépôts GitHub d'étudiants « get_next_line » | (nombreux) | Corrigés. |
| Articles « get_next_line expliqué » (Medium, blogs) | — | Ceux que donnent les recherches décrivent l'algorithme pas à pas ; écartés sans être listés un par un. |
| kodpe/gnl-station-tester, mrjvs/42cursus_gnl_tests | voir 2.2 | Non lus. |

---

## 4. Concepts

Découpage en **9 pages**. L'ordre suit le travail d'un étudiant : comprendre ce que fait `read`, ce qu'est une ligne, pourquoi on ne peut pas revenir en arrière (d'où le besoin de garder quelque chose), ce qu'est une `static`, ce que change BUFFER_SIZE, puis la mémoire, les erreurs, et le bonus. Chaque page répond à au moins un piège de 2.3.

Les expériences se font dans le banc ou sur un poste Linux 42. Les programmes C **appellent** `read`, `open`, `close`, `lseek`, `getline`, `fgets`, ou montrent `static` sur un compteur. Sauf mention contraire, chaque résultat attendu est **[testé]** en amd64 et arm64 ; les écarts macOS sont donnés quand ils existent.

**Atelier interactif** : le type `atelier` des pages n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Les idées ci-dessous sont des pistes ; à défaut, des étapes « prédis puis teste » suffisent.

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de get_next_line v14.3 | Ce que demande le sujet (et ce qu'il ne dit pas), pas de Makefile, libft interdite, UB déclarés, fiche (fd 42, combinaisons). |
| 2 | `fd-et-read` | File descriptors et `read` : ce qu'un appel rend vraiment | Retours de `read`, lectures courtes (fichier, pipe, terminal), 0 = fin, stdin. |
| 3 | `ligne-et-fin-de-fichier` | Qu'est-ce qu'une ligne ? Le `\n`, la dernière ligne, le fichier vide | `\n` inclus, dernière ligne sans `\n`, lignes vides, octet nul, binaire ; `getline` comme référence. |
| 4 | `lire-sans-revenir-en-arriere` | Lire peu, sans revenir en arrière | « read as little as possible », `lseek` interdit et impossible sur un pipe, fichier modifié (UB), contrôle de Tripouille. |
| 5 | `variables-static` | Les variables `static` : durée de vie et portée | Le concept annoncé par le sujet ; `static` locale vs globale interdite ; initialisation à 0 ; `nm`. |
| 6 | `buffer-size` | `BUFFER_SIZE` : `-D`, valeur par défaut et valeurs extrêmes | `-D` sans valeur = 1, 0, négatif, 1, 9999, 10000000 et la pile. |
| 7 | `memoire-et-fuites` | Qui libère quoi : la ligne, ce qui reste, valgrind | La ligne appartient à l'appelant ; still reachable vs definitely lost ; ce que cache `-q`. |
| 8 | `erreurs-et-fd-invalides` | Erreurs : fd invalide, `read` qui échoue, `malloc` qui échoue | fd 42, -1, fermé, répertoire ; erreur en cours de route ; conventions de fsoares. |
| 9 | `bonus-plusieurs-fd` | Bonus : une seule `static`, plusieurs fd | État par fd, fd réutilisé, `OPEN_MAX` et `ulimit -n`, compter ses `static`. |

---

### Concept 1 : Vue d'ensemble de get_next_line v14.3

**À comprendre**
1. On rend **une fonction**, `char *get_next_line(int fd);`, dans trois fichiers à la racine : `get_next_line.c`, `get_next_line_utils.c`, `get_next_line.h`. Pas de bibliothèque, pas de Makefile exigé [sujet].
2. Chaque appel rend **la ligne suivante**, `\n` compris, ou `NULL` quand il n'y a plus rien à lire **ou** en cas d'erreur [sujet]. Les deux cas ont le même retour : l'appelant ne peut pas les distinguer [déduit].
3. Fonctions autorisées : `read`, `malloc`, `free`. **Interdits** : la libft, `lseek`, les variables globales [sujet].
4. Le correcteur compile avec `cc -Wall -Wextra -Werror -D BUFFER_SIZE=n`, en changeant `n`, **et** sans `-D BUFFER_SIZE` : il faut une valeur par défaut [sujet ; fiche].
5. Deux UB déclarés : fichier modifié après le dernier appel, fichier binaire [sujet]. Les autres cas (fd invalide, fichier vide) sont **définis** : `NULL`, sans crash [sujet ; fiche].
6. La fiche : fd 42 → `NULL` ; « Check the error returns for read and malloc » ; toutes les combinaisons de petits et grands BUFFER_SIZE, lignes longues, courtes, vides, fichier et stdin [fiche].
7. README : expliquer et **justifier l'algorithme choisi** [sujet]. Bonus seulement si l'obligatoire est « perfect » [sujet].

**Man pages** : `man 2 read` (DESCRIPTION, RETURN VALUE).

**Expériences**
1. Lire le sujet, puis écrire **avant de coder** la liste des cas de la fiche (2.1) sous forme de fichiers de test : vide, `\n` seul, une ligne sans `\n`, une ligne de 2 000 caractères, des lignes de 1 caractère. [à faire par l'étudiant]
2. `ligne.c` (appelle `getline`) sur ces fichiers : noter pour chacun le nombre de lignes et si la dernière finit par `\n` ; ce sera la référence de comportement. [testé]

**Atelier interactif** : pas utile. Une checklist (trois fichiers, en-tête avec le prototype, valeur par défaut de BUFFER_SIZE, pas de globale, pas de libft, README avec l'algorithme, blocs de la fiche) suffit.

**Quiz**
1. *Faut-il rendre un Makefile ?* **Non** : le sujet n'en demande pas.
2. *Peut-on appeler `ft_strlen` de sa libft ?* **Non** : la libft est interdite ; on recode ce qu'il faut dans `get_next_line_utils.c`.
3. *Que doit rendre `get_next_line(42)` si le fd 42 n'est pas ouvert ?* **`NULL`** (fiche).
4. *Le sujet dit-il ce que doit faire la fonction sur un fichier binaire ?* **Non** : c'est un comportement indéfini, qu'on peut traiter « in a logical way » si on veut.

**Défi modification en soutenance** : « Fais que la ligne rendue ne contienne plus le `\n` » ou « Fais que `get_next_line` saute les lignes vides ». Combien d'endroits du code faut-il toucher ?

**Ressources** : R1, R2, R3, R12.

---

### Concept 2 : File descriptors et `read` : ce qu'un appel rend vraiment

**À comprendre**
1. Un fd est un petit entier qui désigne un fichier ouvert du process ; 0, 1, 2 sont stdin, stdout, stderr (carte libft concept 11) [man open(2)].
2. `read(fd, buf, n)` rend **le nombre d'octets lus**, de 0 à `n` ; **0 = fin de fichier** ; **-1 = erreur**, avec `errno` [man read(2)]. Il ne met pas de `\0` à la fin : `buf` n'est pas une chaîne [déduit ; man : « read() attempts to read up to count bytes »].
3. Rendre moins que demandé **n'est pas une erreur** : « this may happen for example because fewer bytes are actually available right now (maybe because we were close to end-of-file, or because we are reading from a pipe, or from a terminal), or because read() was interrupted by a signal » [man read(2)].
4. Ce qui est rendu dépend de ce qu'il y a derrière le fd [testé] :
   - fichier : tout ce qui reste jusqu'à `n` ;
   - pipe : ce que l'écrivain a déjà écrit (2 octets, puis 3, puis 2…), au plus 65 536 sous Linux ; 0 quand l'écrivain a fermé [man pipe(7)] ;
   - terminal : une ligne par `read`, jusqu'à Entrée ; Ctrl-D sur une ligne vide → 0.
5. Un pipe est « a byte stream: there is no concept of message boundaries » [man pipe(7)] : un `\n` n'arrête pas `read`, il est un octet comme les autres.
6. Chaque `read` réussi **avance** l'offset : on ne relit pas deux fois les mêmes octets sans revenir en arrière [man read(2)] (concept 4).

**Man pages** : `read(2)` (RETURN VALUE en entier), `open(2)` (premier paragraphe), `pipe(7)` (« I/O on pipes and FIFOs », « Pipe capacity »).

**Expériences**
1. `lecture.c 100 x < f/longue` (43 octets) : `read -> 43`, `read -> 0`. [testé]
2. `(printf 'ab'; sleep 0.3; printf 'cd\n'; sleep 0.3; printf 'ef') | ./lecture 100 x` : `2`, `3`, `2`, `0`. Prédire avant. [testé, trois plateformes]
3. `head -c 200000 /dev/zero | ./lecture 1000000 x` : plusieurs `read`, aucun ne rend 1 000 000. [testé]
4. `./lecture 100 x` dans un terminal : taper `bonjour`, Entrée, `monde`, Entrée, Ctrl-D → `8`, `6`, `0`. [testé via `script`, Linux et macOS]
5. `./lecture 100 x < /dev/null` → `0` au premier appel. [testé]

**Atelier interactif** : « Le robinet ». Trois sources (fichier, pipe dont l'écrivain envoie des morceaux à des moments choisis, clavier) et un seau de taille `n` ; à chaque clic sur `read`, on voit ce qui tombe dans le seau et le nombre rendu. À défaut, les expériences 1 à 4 en étapes « prédis puis teste ».

**Quiz**
1. *`read` renvoie 0. Qu'est-ce que ça veut dire ?* Fin de fichier (ou `count` = 0).
2. *Sur un pipe, `read(fd, buf, 100)` renvoie 3 alors que l'écrivain n'a pas fini. Erreur ?* **Non** : c'est ce qui était disponible.
3. *`read` ajoute-t-il un `\0` après les octets lus ?* **Non**.
4. *Au clavier, avec `read(0, buf, 1000)`, combien de lignes un seul `read` rend-il ?* **Une** (mode canonique du terminal).

**Défi modification en soutenance** : « Ton `main` lit stdin : fais-le lire depuis un fichier passé en argument, puis depuis un pipe (`cat fichier | ./a.out`) ». Les résultats doivent être identiques.

**Ressources** : R3, R4, R6, R10, R15 (libft concept 11).

---

### Concept 3 : Qu'est-ce qu'une ligne ? Le `\n`, la dernière ligne, le fichier vide

**À comprendre**
1. Une ligne = les octets jusqu'au `\n` **inclus**. La fonction rend le `\n` [sujet]. Une ligne vide est `"\n"`.
2. **Exception** : la dernière ligne d'un fichier qui ne finit pas par `\n` est rendue **sans** `\n` [sujet]. Elle ne doit pas être perdue.
3. Après la dernière ligne, l'appel suivant rend `NULL` ; un fichier vide rend `NULL` dès le premier appel [sujet ; Tripouille `files/empty`].
4. `getline` de la glibc suit la même définition : « The buffer is null-terminated and includes the newline character, if one was found » [man getline(3)] : c'est une bonne **référence de comportement** pour ses tests [testé].
5. `getline` rend aussi une **longueur**, qui compte les octets nuls (« This value can be used to handle embedded null bytes ») ; `get_next_line` ne rend qu'un `char *` : après un `\0`, la ligne paraît coupée [man ; testé ; déduit]. C'est une raison pour laquelle le sujet déclare le binaire indéfini [déduit].
6. `fgets` avec un tableau trop petit rend une longue ligne **en morceaux** (« at most one less than size characters ») : `get_next_line`, lui, rend la ligne **entière** quelle que soit BUFFER_SIZE [man fgets(3) ; sujet ; testé].
7. La fiche demande des lignes longues (2 000+), courtes (< 4, même 1), vides, une ou plusieurs [fiche].

**Man pages** : `getline(3)` (DESCRIPTION, RETURN VALUE), `fgets(3)`.

**Expériences**
1. `ligne.c` sur `f/lignes` (`un\n\ndeux\ntrois`) : retours 3, 1, 5, 5 ; « finit par \n » : oui, oui, oui, **non** ; puis -1. [testé, trois plateformes]
2. `ligne.c f/vide` → -1 tout de suite ; `f/nl` → une ligne de 1 ; `f/sansnl` → une ligne de 3 sans `\n`. [testé]
3. `ligne.c f/nul` (`ab\0cd\n` puis `ef\n`) : retour **6**, `strlen` **2**. [testé]
4. `fgets.c f/longue` (tableau de 8) : la première ligne arrive en 6 morceaux. [testé]
5. `ligne.c /bin/ls q` : des centaines de « lignes » dans un exécutable ; `tr -cd '\0' < /bin/ls | wc -c` compte les octets nuls (39 835 en amd64). [testé]

**Atelier interactif** : « Découpe ». Un texte affiché octet par octet (`\n` et `\0` visibles) ; l'étudiant clique où chaque ligne se termine, l'atelier compare avec la sortie de `getline`. À défaut, l'expérience 1 avec `od -c f/lignes`.

**Quiz**
1. *Fichier `abc` (3 octets, pas de `\n`). Combien d'appels rendent une ligne ?* **Un**, qui rend `abc`.
2. *Fichier `\n\n`. Que rendent les deux premiers appels ?* `"\n"` et `"\n"`.
3. *Fichier vide : premier appel ?* **`NULL`**.
4. *Une ligne contient un octet nul. Que vaut `strlen` de la ligne rendue ?* La position de l'octet nul (pas la longueur réelle).

**Défi modification en soutenance** : « Fais que la fonction considère aussi `\r\n` comme une fin de ligne » ou « fais rendre `"[vide]\n"` pour une ligne vide ».

**Ressources** : R5, R1, R12 (fichiers `*_no_nl`, `multiple_nlx5`).

---

### Concept 4 : Lire peu, sans revenir en arrière

**À comprendre**
1. Le sujet : « Try to read as little as possible each time get_next_line() is called. If you encounter a new line, you have to return the current line. Don't read the whole file and then process each line. » [sujet]
2. Un `read` rend un bloc de taille fixe, pas une ligne (concept 2). Un bloc peut contenir la fin d'une ligne **et** le début de la suivante [déduit].
3. Ce qui a été lu **ne peut pas être rendu au fd** : `lseek` est interdit [sujet] ; et sur un pipe il échoue de toute façon (ESPIPE, « Illegal seek ») [man lseek(2) ; testé]. stdin peut être un pipe [sujet : « reading from the standard input »].
4. Question que la page pose et **ne résout pas** : *quand un bloc contient plus que la ligne demandée, où vont les octets en trop, et qui s'en souvient au prochain appel ?* C'est le lien avec le concept 5 (le sujet lui-même dit « A good start would be to know what a static variable is »).
5. « Don't read the whole file » : sur stdin au clavier ou sur un pipe sans fin, il n'y a pas de « fin du fichier » à attendre ; lire tout d'abord bloquerait [déduit]. Tripouille vérifie qu'à `BUFFER_SIZE=42`, après une ligne de 42 octets, la fonction n'a **pas** relu : un `read` d'un octet du test doit encore trouver `'1'` [lu dans `tests/mandatory.cpp`]. C'est une **interprétation de tester** de « as little as possible ».
6. Fichier modifié pendant la lecture : `read` lit ce qu'il y a au moment de l'appel (ajout visible, troncature → 0). Ce que la fonction a déjà lu et pas encore rendu ne change pas : d'où l'UB déclaré [testé ; sujet ; déduit].

**Man pages** : `lseek(2)` (ERRORS : ESPIPE), `pipe(7)` (« byte stream »), `read(2)` (l'offset avance).

**Expériences**
1. `lseek.c < f/a` → `0` ; `echo x | ./lseek` → `-1 (Illegal seek)`. [testé, trois plateformes]
2. `modif.c` : `abc\n`, puis 0, puis après ajout `def\n`, puis après troncature 0. [testé]
3. Sur papier : fichier `ab\ncd\n`, `BUFFER_SIZE=4`. Écrire ce que rend chaque `read` (`ab\nc`, puis `d\n`, puis 0). Que doit rendre le premier appel de la fonction ? Que reste-t-il ? [déduit ; vérifiable avec `lecture.c 4 x < fichier`]

**Atelier interactif** : « Le tapis roulant ». Le fichier défile en blocs de BUFFER_SIZE ; l'étudiant voit chaque bloc arriver et doit dire, à chaque appel, « je rends maintenant » ou « je lis encore ». L'atelier ne montre pas comment garder le surplus. À défaut, l'expérience 3 en étapes.

**Quiz**
1. *Peut-on utiliser `lseek` pour revenir après le `\n` ?* **Non** : interdit par le sujet.
2. *`lseek` sur stdin quand stdin est un pipe ?* **-1, ESPIPE**.
3. *`BUFFER_SIZE=42`, la première ligne fait exactement 42 octets `\n` compris. Est-il utile d'appeler `read` une seconde fois avant de la rendre ?* **Non** : le `\n` est déjà dans le bloc. (Le sujet dit « Try to read as little as possible » ; c'est Tripouille qui en fait un test.)
4. *Pourquoi ne pas lire tout le fichier au premier appel ?* Le sujet l'interdit, et sur stdin ou un pipe la fin peut ne jamais venir.

**Défi modification en soutenance** : « Ajoute une fonction qui rend la ligne suivante **sans la consommer** (le prochain `get_next_line` rendra la même) ». Bon test de la compréhension de ce qui est gardé entre deux appels. **Plus long** qu'une modification de soutenance ordinaire (« a few minutes ») : à présenter comme un entraînement (§5.B.9).

**Ressources** : R1, R3, R6, R12.

---

### Concept 5 : Les variables `static` : durée de vie et portée

**À comprendre**
1. Une variable locale ordinaire (« automatic ») naît à chaque appel et disparaît au retour ; non initialisée, sa valeur est **indéterminée** [N1570 6.2.4p5-6, 6.7.9p10].
2. Une variable déclarée `static` dans une fonction a une **durée de stockage statique** : « Its lifetime is the entire execution of the program and its stored value is initialized only once, prior to program startup. » [N1570 6.2.4p3]. Elle garde sa dernière valeur d'un appel à l'autre, à la **même adresse** [testé].
3. Non initialisée explicitement, une `static` vaut **0**, ou un **pointeur nul** si c'est un pointeur [N1570 6.7.9p10]. `nm` la montre en `b` (`.bss`, mise à zéro) ; initialisée avec une valeur **non nulle**, en `d` (`.data`) ; `= 0` donne aussi `b` [testé].
4. Sa **portée** reste la fonction : aucune autre fonction ne la voit par son nom. Deux fonctions qui déclarent chacune `static int n;` ont deux variables distinctes [testé ; codequoi].
5. Une variable de **portée fichier** (hors de toute fonction) est ce que le sujet appelle « global ». Avec `static`, elle n'est visible que dans son fichier (liaison interne, N1570 6.2.2) ; la Norme ne l'interdit pas, le sujet interdit les « global variables » sans préciser. Elle reste une variable globale à liaison interne : **discutable** en soutenance ; on recommande la `static` **locale** à la fonction (§1.6, §5.B.5) [lu ; déduit].
6. La Norme permet de déclarer et d'initialiser une `static` sur la même ligne (« except for … static variables, and constants ») [lu, Norme 4.1].
7. Une `static` qui pointe vers de la mémoire du tas garde ce bloc **atteignable** jusqu'à la fin du programme : valgrind le classe « still reachable » (concept 7) [testé].

**Man pages** : pas de man page pour `static` ; N1570 6.2.4 et 6.7.9 (R8). codequoi (R9) en français.

**Expériences**
1. `compteur.c` : `compter()` trois fois → `static n` = 1, 2, 3, `local` = 1 à chaque fois, même adresse ; `compter_aussi()` → 101 (sa propre variable). [testé, trois plateformes]
2. `nm` sur l'exécutable : `b n.1` (la `static` sans initialisation) et `d n.0` (celle initialisée à 100). [testé, Linux]
3. Retirer `static` de `compter` : avec `-Werror`, la compilation échoue (locale non initialisée, valeur indéterminée) ; sans `-Werror`, la valeur affichée n'est pas à retenir. [testé, gcc et Apple clang]

**Atelier interactif** : « Deux étagères ». Une étagère « pile » qui se vide à chaque retour de fonction, une étagère « statique » qui reste ; l'étudiant appelle `compter()` plusieurs fois et voit où chaque variable vit. À défaut, l'expérience 1 en étapes.

**Quiz**
1. *`static int n;` dans une fonction, jamais affectée : que vaut `n` au premier appel ?* **0**.
2. *Quand l'initialisation `static int n = 100;` a-t-elle lieu ?* **Une seule fois**, avant le début du programme.
3. *Une autre fonction peut-elle lire cette `n` en écrivant `n` ?* **Non** : la portée est la fonction.
4. *Le sujet autorise-t-il une variable `int g_total;` déclarée hors de toute fonction ?* **Non** : « Global variables are forbidden ».

**Défi modification en soutenance** : « Ajoute un compteur du nombre de lignes rendues depuis le début, et affiche-le à chaque appel ». Où le mettre sans globale ?

**Ressources** : R8, R9, R14.

---

### Concept 6 : `BUFFER_SIZE` : `-D`, valeur par défaut et valeurs extrêmes

**À comprendre**
1. `-D BUFFER_SIZE=42` définit une **macro** du préprocesseur, comme un `#define BUFFER_SIZE 42` au début de chaque fichier compilé [gcc ; testé]. Elle vaut ce qui est écrit après `=`.
2. **Sans valeur**, `-D BUFFER_SIZE` définit la macro à **1** [testé, gcc et Apple clang]. « Sans le flag », c'est ne pas écrire `-D BUFFER_SIZE` du tout.
3. Le programme doit compiler **sans** le flag : il faut une valeur par défaut, « any default value you prefer » [sujet]. La page explique `-D` et `#ifndef` sur une **autre** macro (`DEBUG`, programme `debug.c`) : sans flag 0, `-D DEBUG=2` → 2, `-D DEBUG` → 1 [testé]. Elle n'écrit **jamais** la ligne pour `BUFFER_SIZE` : c'est à l'étudiant de transposer (§5.B.4).
4. **BUFFER_SIZE = 1** : correct mais un appel système par octet ; 10 Mo → 10 000 001 `read`, environ 3 s au banc. **9999** : rien de spécial pour `read` ; ~1 000 appels [testé]. La fiche demande aussi « exactly the length of the line » et « 1 byte variant (+/-) » : les cas où le `\n` tombe pile en fin de bloc, juste avant, juste après [fiche ; déduit].
5. **BUFFER_SIZE = 10000000** : un tableau **local** de cette taille dépasse la pile (~8 Mio, `ulimit -s` 8192) et le programme meurt (Segmentation fault) ; la même taille avec `malloc` passe [testé, trois plateformes]. Réponse au « Do you know why? » du sujet.
6. **BUFFER_SIZE = 0** : `read(fd, buf, 0)` rend 0, comme une fin de fichier [man ; testé]. `char t[0]` compile (extension) mais n'est pas du C standard [testé ; N1570 6.7.6.2]. **Négatif** : un tableau refuse de compiler ; converti en `size_t`, la valeur devient énorme (`malloc` → `NULL`, `read` → -1) [testé]. Le sujet ne dit rien de ces valeurs : rendre `NULL` est un choix défendable, mais l'étudiant doit savoir justifier le sien, quel qu'il soit (§5.B.3).
7. Les testers compilent avec 1, 42, 10000000 (Tripouille) et 1, 10, 1000000 (fsoares) ; fsoares exige que `read` soit appelé avec **exactement** `BUFFER_SIZE` (convention de tester) [lu].

**Man pages** : `read(2)` (paragraphe sur `count` = 0 et NOTES sur la limite de 0x7ffff000 octets), `getrlimit(2)` (`RLIMIT_STACK`).

**Expériences**
1. `bs.c` compilé sans flag, avec `-D BUFFER_SIZE=42`, `-D BUFFER_SIZE`, `-D BUFFER_SIZE=0`, `-D BUFFER_SIZE=-5`, `-D BUFFER_SIZE=` : `BUFFER_SIZE non definie`, `42`, `1`, `0`, `-5`, erreur de compilation. [testé]
2. `debug.c` (une macro `DEBUG` avec valeur par défaut via `#ifndef`) : sans flag `DEBUG = 0`, `-D DEBUG=2` → 2, `-D DEBUG` → 1. Question à l'étudiant : comment transposer à son en-tête ? [testé, amd64 et macOS]
3. `pile.c` avec `-D TAILLE=10000000` : `./t pile` → Segmentation fault (exit 139), `./t tas` → `tas : x`. Avec `TAILLE=9999` : `pile : x`. `ulimit -s` pour voir la limite. [testé, trois plateformes]
4. `zero.c` : `read(fichier, buf, 0)` → 0 deux fois ; `read(-1, buf, 0)` → -1 EBADF ; `malloc((size_t)-1)` → `NULL`. [testé]
5. `time ./lecture 1 < gros` puis `time ./lecture 9999 < gros` (fichier de 10 Mo) : compter les appels. [testé]

**Atelier interactif** : « Le curseur BUFFER_SIZE ». Un fichier fixe, un curseur de 1 à 64 ; l'atelier montre les blocs rendus par `read` et colore ceux qui contiennent un `\n`, ceux où il est en dernière position, ceux où il n'y en a pas. Fait voir les cas « longueur de ligne ± 1 » de la fiche. À défaut, `lecture.c` avec plusieurs tailles.

**Quiz**
1. *`cc -D BUFFER_SIZE get_next_line.c …` : que vaut `BUFFER_SIZE` ?* **1**.
2. *Que rend `read(fd, buf, 0)` sur un fichier ouvert non vide ?* **0**.
3. *Pourquoi `char buf[10000000];` dans une fonction plante-t-il alors que `malloc(10000000)` marche ?* La pile est limitée à environ 8 Mio.
4. *`-D BUFFER_SIZE=-5` et `char buf[BUFFER_SIZE];` : que se passe-t-il ?* **Erreur de compilation** (taille négative).

**Défi modification en soutenance** : « Fais que `get_next_line` refuse de lire et rende `NULL` si `BUFFER_SIZE` est inférieur ou égal à 0 » ou « change la valeur par défaut et recompile sans `-D` ».

**Ressources** : R1, R2, R3, R7, R12, R13.

---

### Concept 7 : Qui libère quoi : la ligne, ce qui reste, valgrind

**À comprendre**
1. La ligne rendue est allouée par la fonction (seul `malloc` est permis) et **appartient à l'appelant**, qui doit la `free` [sujet : `malloc, free` ; déduit]. Les testers font `free` sur chaque retour [lu dans `utils/gnl.cpp`].
2. Un `main` de test qui oublie `free` crée une fuite « definitely lost » qui n'est pas la faute de la fonction : l'original `getline` donne la même chose (120 octets sous glibc ; sur un Mac à puce Apple, `leaks` ne le voit pas toujours, §5.A.13) [testé].
3. valgrind range les blocs non libérés à la fin en catégories [manuel Memcheck] :
   - **definitely lost** : « no pointer to the block can be found » ;
   - **still reachable** : « A start-pointer or chain of start-pointers to the block is found » : par exemple un pointeur gardé dans une `static` [testé].
4. Par défaut, `--leak-check=full` n'affiche que `definite,possible` : **still reachable n'apparaît pas**, et avec `-q` (commande valgrind de Tripouille) rien n'est affiché du tout [manuel ; testé]. Les compteurs internes des testers, eux, signalent tout bloc non libéré, atteignable ou non : Tripouille `LEAKS.KO` à la fin de chaque `TEST` (`utils/leaks.cpp`, Linux et macOS), fsoares `check_leaks` (« Memory leak », `utils/malloc_mock.c`) [lu dans le code]. `--show-leak-kinds=all` les montre. `leaks` de macOS ne compte pas non plus un bloc encore atteignable [testé].
5. La fiche : « Any memory allocated on the heap must be properly freed before the end of execution. » [fiche]. Un bloc « still reachable » (ce qui reste quand l'appelant s'arrête avant la fin du fichier, ou après un `NULL`) n'est **pas une fuite au sens strict**, mais il est **à éviter** : le voir avec `valgrind --leak-check=full --show-leak-kinds=all` et viser zéro bloc restant (§5.B.2).
6. La libc aussi garde de l'état entre deux lectures : `fopen` sans `fclose` laisse 472 octets « still reachable » ; c'est `fclose` qui les libère [testé]. `get_next_line` n'a pas d'équivalent de `fclose` dans son interface [déduit].
7. « Check the error returns for … malloc » : un `malloc` peut rendre `NULL` ; ce qui avait été alloué avant dans le même appel doit alors être libéré [fiche ; déduit]. fsoares (mode strict) fait échouer chaque `malloc` tour à tour.

**Man pages** : `malloc(3)` (RETURN VALUE), `getline(3)` (« This buffer should be freed by the user program even if getline() failed »).

**Expériences**
1. `fuites.c 1` (un tableau de 10 `int` gardé par un pointeur `static`, jamais libéré) sous `valgrind -q --leak-check=full` (commande valgrind de Tripouille ; son compteur `LEAKS.KO` verrait le bloc) : **rien** ; sous `--show-leak-kinds=all` : « still reachable: 40 bytes in 1 blocks » ; `leaks` (macOS) : « 0 leaks ». [testé, trois plateformes]
2. `fuites.c 2` (pointeur écrasé) : « 42 bytes in 1 blocks are definitely lost » avec les deux commandes. [testé]
3. `fuites.c 3` (`fopen` sans `fclose`) : « still reachable: 472 bytes in 1 blocks ». [testé]
4. `fuites.c 4` (`getline` sans `free`) : « 120 bytes in 1 blocks are definitely lost ». Sur un Mac à puce Apple, `leaks --atExit` ne voit pas forcément ce bloc (§5.A.13). [testé]

**Atelier interactif** : « Le rapport valgrind ». Quatre petits programmes (ceux de l'expérience) et un rapport à associer à chacun ; puis deux interrupteurs `-q` et `--show-leak-kinds=all` qui montrent ce qui disparaît. À défaut, les expériences en étapes.

**Quiz**
1. *Qui doit libérer la ligne rendue ?* **L'appelant**.
2. *Un bloc encore pointé par une `static` à la fin du programme : quelle catégorie valgrind ?* **still reachable**.
3. *`valgrind -q --leak-check=full` affiche-t-il les blocs still reachable ?* **Non**.
4. *Un `malloc` échoue au milieu d'un appel. Que doit rendre la fonction ?* **`NULL`** (c'est une erreur, sujet).

**Défi modification en soutenance** : « Ton `main` lit seulement les 2 premières lignes d'un fichier de 10 lignes puis s'arrête : lance valgrind avec `--show-leak-kinds=all` et explique chaque bloc restant ».

**Ressources** : R11, R5, R12, R13, R2.

---

### Concept 8 : Erreurs : fd invalide, `read` qui échoue, `malloc` qui échoue

**À comprendre**
1. Un fd invalide ne fait pas planter `read` : il rend -1 avec EBADF (fd -1, 42 jamais ouvert, fd fermé, fd ouvert en écriture seule), EISDIR (répertoire) [man read(2) ; testé]. La fonction doit rendre `NULL` [sujet ; fiche : fd 42].
2. `read(fd_invalide, buf, 0)` rend aussi -1 EBADF sous Linux et macOS [testé] ; le man dit seulement que `read` « may detect the errors » quand `count` vaut 0 [man].
3. Une erreur peut arriver **après** des lectures réussies (fd fermé par quelqu'un d'autre, disque, signal : EINTR) [man read(2)]. Ce qui a été lu avant l'erreur et pas encore rendu : le sujet ne dit rien.
4. L'original montre deux comportements [testé] :
   - glibc (`getline`) : sert les lignes déjà dans son tampon, puis -1 ; si le tampon contient un début de ligne, il rend ce **morceau sans `\n`**, puis -1 ;
   - macOS : rend -1 dès l'erreur si la ligne est incomplète, le morceau est perdu.
5. fsoares impose une troisième lecture (**convention de tester**) : après un `read` à -1, `NULL`, puis après `close` et un nouvel `open` (souvent **le même numéro**), on doit relire depuis le début, rien de l'ancien fichier ne doit ressortir ; son message : « You should clear the static buffer when a call to read returns -1 ». **Convention de tester** [lu].
6. Aucun des trois n'est imposé par le sujet : l'étudiant **choisit** un comportement et sait le **défendre** en soutenance (§5.B.1).
7. « Check the error returns for read and malloc » (fiche) se vérifie en lisant le code : chaque `read` et chaque `malloc` a-t-il son test ? [fiche ; déduit]
8. Un fd valide où il n'y a rien (`/dev/null`) n'est **pas** une erreur : `read` → 0, fin de fichier [testé].

**Man pages** : `read(2)` (ERRORS : EBADF, EISDIR, EINTR, EIO), `close(2)`, `errno(3)`.

**Expériences**
1. `fds.c` : fd -1, 42, fermé, répertoire, `O_WRONLY` → -1 avec EBADF ou EISDIR ; `open("fichier_absent")` → -1 ENOENT ; `/dev/null` → 0. Lire les numéros de fd en arm64 ou macOS (3), pas sous Rosetta (premier fd libre : 9 ce jour). [testé]
2. `erreur.c f/a` (tampon de stdio par défaut) : `A1\n`, puis après `close` : `A2\n`, `A3\n`, puis -1 EBADF. [testé, trois plateformes]
3. `erreur.c f/a 4` (tampon de 4 octets) : glibc `A1\n`, `A`, -1 ; macOS `A1\n`, -1. [testé]
4. Pour son propre code : faire un `main` qui passe 42, -1, un fd fermé, et `open(".", O_RDONLY)`. [à faire par l'étudiant]

**Atelier interactif** : pas utile ; un tableau « cas × retour de `read` × errno × ce que doit rendre la fonction » à remplir par prédiction fait mieux le travail.

**Quiz**
1. *`read(42, buf, 10)` quand le fd 42 n'est pas ouvert ?* **-1, EBADF**.
2. *`open(".", O_RDONLY)` réussit-il ?* **Oui** ; c'est le `read` qui échoue (EISDIR).
3. *`read` sur `/dev/null` : erreur ou fin de fichier ?* **Fin de fichier** (0).
4. *La glibc perd-elle les lignes déjà lues quand le fd est fermé sous un `FILE` ?* **Non** : elle les rend avant de signaler l'erreur.

**Défi modification en soutenance** : « Fais afficher sur stderr la raison de l'erreur quand `get_next_line` rend `NULL` à cause d'un `read` à -1 » (la libc n'est pas autorisée dans la fonction : que faire de `errno` ?).

**Ressources** : R3, R4, R13, R2.

---

### Concept 9 : Bonus : une seule `static`, plusieurs fd

**À comprendre**
1. Le bonus demande deux choses : **une seule** variable `static`, et la lecture **entrelacée** de plusieurs fd (3, 4, 5, 3, 4…) « without losing track of the reading state of each file descriptor » [sujet].
2. La libc fait déjà ça : deux `FILE` lus en alternance avec `getline` donnent `A1 B1 A2 B2 A3`, chaque flux a son état [testé]. Ici, il n'y a pas de `FILE` : le seul identifiant est le **numéro** de fd [déduit].
3. Les numéros de fd sont **réutilisés** : après `close(3)`, le prochain `open` rend 3 [man open(2) ; testé]. Un état gardé pour l'ancien fd 3 serait servi au nouveau fichier si rien ne l'a effacé (test « open, error, open » de fsoares : **convention de tester**, le sujet ne le demande pas) [lu ; déduit ; §5.B.7].
4. Combien de fd ? La limite est **par process** : `RLIMIT_NOFILE` (« one greater than the maximum file descriptor number that can be opened ») ; `ulimit -n 1024` → fd 0 à 1023, `open` échoue ensuite avec EMFILE [man getrlimit(2) ; testé]. `sysconf(_SC_OPEN_MAX)` rend la limite courante [man sysconf(3) ; testé].
5. `OPEN_MAX` : **non défini** par `<limits.h>` de la glibc ; **défini à 10240** sur un Mac à puce Apple [testé]. Une solution qui compte sur cette macro ne compile pas au cluster : aucun en-tête de la glibc ne le définit (`bits/local_lim.h` fait `#undef`), et la limite réelle peut être plus grande ou plus petite [déduit]. Le sujet ne fixe aucun nombre.
6. Compter ses `static` : le grep de Tripouille (`static.*;`) compte aussi les prototypes `static` ; `nm` sur le `.o` liste les objets statiques (`b`, `d`) et les fonctions statiques (`t`) séparément [testé]. La fiche demande au correcteur de **lire** le code [fiche].
7. La fiche bonus : mêmes tests avec plusieurs fd, « Combine with a non-existing fd to check for errors » [fiche] ; Tripouille intercale `gnl(1000, NULL)` entre les lectures valides [lu].

**Man pages** : `open(2)` (« lowest-numbered file descriptor »), `getrlimit(2)` (`RLIMIT_NOFILE`), `sysconf(3)` (`OPEN_MAX - _SC_OPEN_MAX`).

**Expériences**
1. `deux.c f/a f/b` : `A1 B1 A2 B2 A3`, puis `f1 : EOF`. [testé, trois plateformes]
2. `reuse.c` en arm64 ou macOS : `a=3 b=4 ; close(a) ; nouveau open -> 3`. Sous Rosetta : `9, 10 → 9` (relevé ce jour). [testé]
3. `reuse.c` : `OPEN_MAX non defini` (Linux) / `OPEN_MAX defini : 10240` (macOS) ; `(ulimit -n 1024; ./t)` → `open reussis avant echec : 1021, dernier fd = 1023, errno : Too many open files` (arm64, macOS). [testé]
4. `grep -E 'static.*;' grep_static.c | wc -l` → **2** pour une seule variable `static` ; `nm` sur le `.o` → `b n.0` (une variable) et `t compter`. [testé]

**Atelier interactif** : « Trois tiroirs ». Trois fichiers ouverts sur les fd 3, 4, 5 ; l'étudiant choisit à chaque appel quel fd lire et voit la ligne rendue ; un bouton « close(4) puis open d'un autre fichier » montre que le numéro 4 revient. L'atelier ne montre pas comment l'état est rangé. À défaut, les expériences 1 et 2 en étapes.

**Quiz**
1. *Après `close(3)`, quel numéro rend le prochain `open` si 3 est le plus petit libre ?* **3**.
2. *`OPEN_MAX` est-il défini par `<limits.h>` sur le banc Linux (glibc 2.35) ?* **Non**.
3. *Avec `ulimit -n 1024`, quel est le plus grand numéro de fd possible ?* **1023**.
4. *Le bonus est-il évalué si l'obligatoire rate un test ?* **Non**.

**Défi modification en soutenance** : « mêle stdin (`./a.out < f`) à deux fichiers ouverts, dans un ordre irrégulier » (remplace « oublier l'état d'un fd »), ou « fais rendre `NULL` si l'on demande un fd au-delà de la limite courante ».

**Ressources** : R4, R7, R12 (`tests/bonus.cpp`), R13 (bonus fsoares), R2.

---

## 5. Incertitudes et décisions

### 5.A Incertitudes factuelles

1. **Feuille de correction actuelle** : la seule copie publique est une capture de mars 2023 (en anglais). La fiche v14.3 peut avoir ajouté la modification en soutenance et le contrôle du README. **À vérifier sur l'intra.**
2. **`cc` au cluster** : gcc ou clang ? Ici les deux acceptent `char t[0]` et refusent une taille négative ; gcc refuse `malloc((size_t)-1)` écrit en dur (`-Werror=alloc-size-larger-than=`), clang n'a pas été essayé sur ce cas. Les pages renvoient à `cc --version`.
3. **Émulation Rosetta** : les fd 3 à 11 sont occupés sous amd64 (3 à 8 dans la carte libft : dépend des shells imbriqués) ; les numéros de fd et le comptage jusqu'à EMFILE sont lus en arm64 et sur macOS. Les durées (`BUFFER_SIZE=1` : ~3 s) viennent du banc et varient selon la machine : à donner comme ordre de grandeur. **Erratum (tâche 7)** : 10 Mo lus par `read` de 1 octet, mesuré le 2026-11-02 : **2,6 s** au banc (amd64 sous Rosetta), **4,9 s** en natif sur un Mac à puce Apple (et non ~3 s partout) ; 9999 : 0,03 s et < 0,01 s.
4. **Limite de fd au banc** : avec une limite souple de 1 048 576, `open` échoue vers 10 219 (conteneur) et 10 239 (macOS, proche de `OPEN_MAX` = 10240) : cause non établie (limite du noyau de la VM Docker ? `kern.maxfilesperproc` sur macOS ?) [à vérifier]. Les pages n'utilisent que le cas `ulimit -n 1024`.
5. **Terminal** : mesuré via `script` (pseudo-terminal), pas sur un vrai terminal du cluster. Le comportement « une ligne par `read` » vient du mode canonique ; un terminal en mode brut se comporterait autrement (hors sujet).
6. **Taille des pipes sur macOS** : 9 appels pour 200 000 octets, la taille maximale par `read` n'a pas été relevée ; ne pas donner de chiffre pour macOS.
7. **Tripouille sur macOS** : pas de valgrind, détection des fuites par interception de `malloc`/`free` ; non lancé (il faudrait un `get_next_line`, ce que cette carte n'écrit pas).
8. **Testers non lus** : kodpe/gnl-station-tester, mrjvs/42cursus_gnl_tests ; la vidéo liée par le gitbook.
9. **Man pages** : toutes les citations viennent du paquet `manpages-dev` 5.10-1ubuntu1 (extrait au banc le 2026-11-02) ou de `manpages` 5.10 pour `pipe(7)` ; les liens pointent vers manpages.ubuntu.com/jammy (même version). Le manuel valgrind cité est la version en ligne (plus récente que 3.18) ; les définitions citées sont cohérentes avec le banc.
10. **N1570** : 6.2.4p3 (« initialized only once, prior to program startup »), 6.2.4p5-6 (« The initial value of the object is indeterminate », nouvelle instance à chaque entrée dans le bloc), 6.7.9p10 (zéro / pointeur nul) et 6.7.6.2p1 (« If the expression is a constant expression, it shall have a value greater than zero », une **contrainte**, d'où le diagnostic avec `-pedantic`) relus dans le texte. 6.2.1-6.2.2 (portée, liaison) cités par leur titre seulement.
11. **Réponses des quiz** : toutes celles qui portent sur un original (`read`, `lseek`, `open`, `getline`, `-D`, valgrind) sont mesurées. Celles qui portent sur `get_next_line` (« doit rendre `NULL` ») viennent du sujet ou de la fiche ; aucune ne porte sur un point où le sujet se tait.
12. **Erratum, fichiers de Tripouille** (relecture de la tâche 4, dépôt relu le 2026-11-02) : §2.2 dit « lignes de 41, 42, 43 caractères avec et sans `\n` final ». Faux pour `*_with_nl` : `41_with_nl`, `42_with_nl` et `43_with_nl` ne finissent **pas** par `\n` (une ligne et son `\n`, puis `0`, `1` ou `2` seul) ; « with_nl » veut dire « contient un `\n` ». Finissent par `\n` : `nl`, `multiple_nlx5`, `multiple_line_with_nl`, `alternate_line_nl_with_nl`, `big_line_with_nl`. Tous les `*_no_nl` finissent sans `\n`.
13. **Erratum (tâche 8)**, `leaks` sur macOS (Apple clang 17, relevé le 2026-11-02) : la taille « 160 octets » donnée auparavant pour `fuites.c 4` ne se reproduisent pas (48 octets) ; `fuites.c 2` donne « 1 leak for 64 total leaked bytes » pour un `malloc(42)` ; et la page `ligne.c` (`getline` sans `free`) donne **0 leaks**. `leaks` ne voit donc pas forcément un bloc perdu ; ne citer aucune taille macOS. Fait ajouté : la commande valgrind de Tripouille n'est pas son seul contrôle ; son compteur `LEAKS.KO` (`utils/leaks.cpp`, tous systèmes, fin de chaque `TEST`) et `check_leaks` de fsoares signalent tout bloc non libéré, atteignable ou non.
14. **Erratum (tâche 11), concept 5, `variables-static`** : l'expérience « retirer `static` → `1, 1, 1` » ne compile pas avec `-Werror` (gcc et Apple clang) : la locale non initialisée a une valeur indéterminée. « Initialisée → `d` » est faux pour `= 0`, qui donne `b` ; seule une valeur non nulle donne `d`. Texte du concept 5 corrigé.
15. **Erratum (tâche 11), concept 8, `erreurs-et-fd-invalides`** : la glibc met `ferror` à 1 dès l'appel qui rend le morceau sans `\n` (pas seulement au -1 suivant). Aucun des deux testers n'essaie un fd `O_WRONLY` (Tripouille ouvre en `O_RDWR`, fsoares en `O_RDONLY`). Le contrôle « `NULL` au -1 » de `read_error` chez fsoares ne joue qu'à `BUFFER_SIZE` ≤ 100.
16. **Erratum (tâche 11), concept 9, `bonus-plusieurs-fd`** : sous Rosetta, le premier fd libre était 9 ce jour (et non 12). Tripouille affiche `[Static = N]` sans OK ni KO. Chez fsoares, le test de limite de fd n'existe qu'en mode strict (`STRICT_MEM`) à `BUFFER_SIZE=10`. « Sans autre en-tête » corrigé : aucun en-tête de la glibc ne définit `OPEN_MAX` (`bits/local_lim.h` fait `#undef`). Le défi « oublier l'état d'un fd » est retiré, remplacé dans la page par stdin mêlé à deux fichiers.

### 5.B Décisions (prises le 2026-11-02)

1. **Données déjà lues quand `read` échoue ensuite** (décision de l'auteur) : présenter les trois comportements (glibc rend ce qui est lu, même une ligne sans `\n` ; macOS jette la ligne incomplète ; fsoares exige de tout jeter), la règle de fsoares étiquetée **convention de tester**. L'étudiant choisit et défend. Répercuté : §2.3, concept 8.
2. **« still reachable »** (décision de l'auteur) : pas une fuite au sens strict, mais à éviter. Montrer comment le voir (`--show-leak-kinds=all`) et conseiller de n'en laisser aucun. Répercuté : §2.3, concept 7.
3. **BUFFER_SIZE ≤ 0** (décision de l'auteur) : rendre `NULL` est un choix défendable ; l'étudiant doit savoir justifier le sien. Répercuté : §2.3, concept 6.
4. **`#ifndef`** (décision de l'auteur) : expliquer `-D` et `#ifndef` sur une autre macro (`DEBUG`, `debug.c`), ne jamais écrire la ligne pour `BUFFER_SIZE`. Répercuté : concept 6 ; `bs.c` réécrit sans valeur par défaut (il affiche « BUFFER_SIZE non definie » sans flag) [testé].
5. **`static` hors fonction** (décision du contrôleur) : dire « discutable » (le sujet interdit les globales ; une `static` de fichier reste une variable globale à liaison interne), recommander la `static` locale. Répercuté : §1.6, concept 5.
6. **Fichier binaire, « a logical way »** (décision du contrôleur) : laisser ouvert. Concept 3 inchangé.
7. **fd fermé puis rouvert avec le même numéro** (décision du contrôleur) : convention de tester (fsoares), étiquetée comme telle. Répercuté : concepts 8 et 9.
8. **Ordre des pages** (décision du contrôleur) : garder le problème (`lire-sans-revenir-en-arriere`) avant l'outil (`variables-static`). Tableau du §4 inchangé.
9. **Défi « ligne suivante sans la consommer »** (décision du contrôleur) : gardé, signalé comme plus long qu'une modification de soutenance ordinaire. Répercuté : concept 4.

---

## Annexe A : programmes du banc

Ils **appellent** `read`, `open`, `close`, `lseek`, `getline`, `fgets`, `malloc`, ou montrent `static` sur un compteur. Aucun ne garde d'octets lus d'un appel à l'autre, ne cherche un `\n` dans un tampon ni ne construit de ligne.

Lancement : `./run.sh amd64|arm64|both ./verif.sh` (Docker) et `./mac.sh` sur l'hôte. Options :
- `-Wall -Wextra -Werror` partout (`verif.sh`, `mac.sh`) ;
- `bs.c` compilé avec chaque variante de `-D BUFFER_SIZE` ; `debug.c` sans flag, avec `-D DEBUG=2` et `-D DEBUG` ;
- `pile.c` avec `-D TAILLE=10000000` et `-D TAILLE=9999` ;
- `fuites.c` avec `-g`, lancé sous `valgrind -q --leak-check=full` puis `valgrind --leak-check=full --show-leak-kinds=all` (Linux), sous `MallocStackLogging=1 leaks --atExit --` (macOS) ;
- `lecture.c` : `./l N x` affiche chaque retour sur stderr ; le terminal est simulé par `script -qc "./l 100 x" /dev/null` (Linux) ou `script -q /dev/null ./l 100 x` (macOS) ;
- fichiers de données dans `f/` : `vide` (0 octet), `nl` (`\n`), `sansnl` (`abc`), `lignes` (`un\n\ndeux\ntrois`), `nul` (`ab\0cd\nef\n`), `a` (`A1\nA2\nA3\n`), `b` (`B1\nB2\n`), `longue` (`une ligne bien plus longue que sept\ncourte\n`), créés avec `printf`.

### `run.sh`

```sh
#!/bin/bash
# usage: ./run.sh amd64|arm64|both 'commande'
d=$(cd "$(dirname "$0")" && pwd)
a() { echo "== amd64"; docker run --rm --platform linux/amd64 -v "$d":/w -w /w horizon-docs-verif-libft:22.04-amd64 bash -c "$1"; }
b() { echo "== arm64"; docker run --rm -v "$d":/w -w /w horizon-libft-verif:22.04 bash -c "$1"; }
case "$1" in amd64) a "$2";; arm64) b "$2";; *) a "$2"; b "$2";; esac
```

### `verif.sh`

```sh
#!/bin/bash
# Lancé dans le conteneur, depuis /w. Tout en -Wall -Wextra -Werror sauf mention.
set -u
CC="cc -Wall -Wextra -Werror"
echo "### versions"; cc --version | head -1; ldd --version | head -1; valgrind --version; uname -m; echo "ulimit -s = $(ulimit -s) ; ulimit -n = $(ulimit -n)"; which script stdbuf strace 2>&1 | tr '\n' ' '; echo
echo "### compteur"; $CC compteur.c -o /tmp/t && /tmp/t; nm /tmp/t | grep -E ' n\.'
echo "### bs"; for o in "" "-D BUFFER_SIZE=42" "-D BUFFER_SIZE" "-DBUFFER_SIZE=1" "-D BUFFER_SIZE=0" "-D BUFFER_SIZE=-5" "-D BUFFER_SIZE=10000000" "-D BUFFER_SIZE=" "-D BUFFER_SIZE=abc"; do printf '%-26s : ' "[$o]"; $CC $o bs.c -o /tmp/t 2>&1 | grep -m1 -E 'error' | sed 's/^[^ ]* //' || true; [ -x /tmp/t ] && /tmp/t; rm -f /tmp/t; done
echo "### tableau taille 0 / negative"; for k in gcc clang; do for v in 0 -5; do printf '%s TAILLE=%s : ' $k "$v"; echo "int main(void){char t[TAILLE]; (void)t; return 0;}" > /tmp/a.c; $k -Wall -Wextra -Werror -DTAILLE=$v /tmp/a.c -o /tmp/a 2>&1 | grep -m1 -E 'error|warning' | sed 's/^[^ ]* //' ; [ -x /tmp/a ] && echo OK; rm -f /tmp/a; done; done; printf 'gcc -pedantic TAILLE=0 : '; gcc -Wall -Wextra -Werror -pedantic -DTAILLE=0 /tmp/a.c -o /tmp/a 2>&1 | grep -m1 error | sed 's/^[^ ]* //'
echo "### pile"; $CC -D TAILLE=10000000 pile.c -o /tmp/t && { /tmp/t pile; echo "exit $?"; /tmp/t tas; echo "exit $?"; }; $CC -D TAILLE=9999 pile.c -o /tmp/t && /tmp/t pile
echo "### zero"; $CC zero.c -o /tmp/t 2>&1 | head -3; /tmp/t
$CC lecture.c -o /tmp/l; echo "### lecture fichier 10 Mo"; head -c 10000000 /dev/zero | tr '\0' 'a' > /tmp/gros; for n in 1 9999 10000000; do printf "N=%s : " $n; ( time -p /tmp/l $n < /tmp/gros ) 2>&1 | tr '\n' ' ' ; echo; done 2>/dev/null
echo "### lecture fichier N=100 (chaque retour)"; /tmp/l 100 x < f/longue
echo "### lecture pipe en morceaux"; (printf 'ab'; sleep 0.3; printf 'cd\n'; sleep 0.3; printf 'ef') | /tmp/l 100 x
echo "### lecture pipe gros ecrivain"; head -c 200000 /tmp/gros | /tmp/l 1000000 x
echo "### lecture stdin depuis /dev/null"; /tmp/l 100 x < /dev/null
echo "### lecture terminal (script)"; if command -v script >/dev/null; then (sleep 0.5; printf 'bonjour\n'; sleep 0.3; printf 'monde\n'; sleep 0.3; printf '\004') | script -qc "/tmp/l 100 x" /dev/null; else echo "script absent"; fi
echo "### fds"; $CC fds.c -o /tmp/t && /tmp/t
echo "### reuse"; $CC reuse.c -o /tmp/t && /tmp/t; echo "-- avec ulimit -n 1024"; (ulimit -n 1024; /tmp/t | tail -2); ls -l /proc/self/fd | awk 'NR>1{print $9, $10, $11}' | tr '\n' ';'; echo
echo "### lseek"; $CC lseek.c -o /tmp/t && { /tmp/t < f/a; echo x | /tmp/t; }
echo "### modif"; $CC modif.c -o /tmp/t && /tmp/t
echo "### ligne"; $CC ligne.c -o /tmp/t && for x in vide nl sansnl lignes nul; do echo "-- f/$x"; /tmp/t f/$x; done; echo "-- /bin/ls"; /tmp/t /bin/ls q; printf 'octets /bin/ls: '; wc -c < /bin/ls; printf 'octets nuls: '; tr -cd '\0' < /bin/ls | wc -c
echo "### fgets"; $CC fgets.c -o /tmp/t && /tmp/t f/longue
echo "### erreur"; $CC erreur.c -o /tmp/t && { echo "-- tampon par defaut"; /tmp/t f/a; echo "-- tampon de 4 octets"; /tmp/t f/a 4; }
echo "### deux"; $CC deux.c -o /tmp/t && /tmp/t f/a f/b
echo "### fuites"; $CC -g fuites.c -o /tmp/t && for c in 1 2 3 4; do echo "-- cas $c, valgrind -q --leak-check=full (Tripouille)"; valgrind -q --leak-check=full /tmp/t $c 2>&1 | grep -E 'definitely|indirectly|still|blocks are|lost in' | head -4; echo "-- cas $c, --leak-check=full --show-leak-kinds=all (resume)"; valgrind --leak-check=full --show-leak-kinds=all /tmp/t $c 2>&1 | grep -E 'definitely lost:|indirectly lost:|still reachable:|in use at exit'; done
```

### `mac.sh`

```sh
#!/bin/bash
# macOS hôte : mêmes programmes, sauf valgrind (remplacé par leaks).
M=$(mktemp -d "$TMPDIR/gnlmac.XXXX"); CC="cc -Wall -Wextra -Werror"
sw_vers -productVersion; cc --version | head -1; echo "ulimit -s=$(ulimit -s) -n=$(ulimit -n)"
echo "### compteur"; $CC compteur.c -o $M/t && $M/t
echo "### bs"; for o in "" "-D BUFFER_SIZE" "-D BUFFER_SIZE=0"; do $CC $o bs.c -o $M/t && $M/t; done
echo "### tableau 0"; echo "int main(void){char t[0]; (void)t; return 0;}" > $M/a.c; $CC $M/a.c -o $M/a && echo OK
echo "### pile"; $CC -D TAILLE=10000000 pile.c -o $M/t && { $M/t pile; echo "exit $?"; $M/t tas; }; $CC -D TAILLE=9999 pile.c -o $M/t && $M/t pile
echo "### zero"; $CC zero.c -o $M/t && $M/t
echo "### lecture"; $CC lecture.c -o $M/l && (printf 'ab'; sleep 0.3; printf 'cd\n'; sleep 0.3; printf 'ef') | $M/l 100 x; head -c 200000 /dev/zero | $M/l 1000000 x 2>&1 | tail -4
echo "-- terminal"; (sleep 0.5; printf 'bonjour\n'; sleep 0.3; printf 'monde\n'; sleep 0.3; printf '\004') | script -q /dev/null $M/l 100 x
echo "### fds"; $CC fds.c -o $M/t && $M/t
echo "### reuse"; $CC reuse.c -o $M/t && $M/t; (ulimit -n 1024; $M/t | tail -2)
echo "### lseek"; $CC lseek.c -o $M/t && { $M/t < f/a; echo x | $M/t; }
echo "### modif"; $CC modif.c -o $M/t && $M/t
echo "### ligne"; $CC ligne.c -o $M/t && for x in vide sansnl lignes nul; do echo "-- $x"; $M/t f/$x; done
echo "### erreur"; $CC erreur.c -o $M/t && { $M/t f/a; $M/t f/a 4; }
echo "### deux"; $CC deux.c -o $M/t && $M/t f/a f/b
echo "### leaks"; $CC -g fuites.c -o $M/t && for c in 1 2 3 4; do echo "-- cas $c"; MallocStackLogging=1 leaks --atExit -- $M/t $c 2>&1 | grep -E 'leaks for|total leaked' | head -2; done
```

### `compteur.c`

```c
/* Une variable locale static garde sa valeur d'un appel à l'autre.
   compter() et compter_aussi() ont chacune la leur. Rien à voir avec GNL. */
#include <stdio.h>

static int	compter(void)
{
	static int	n;
	int			local;

	local = 0;
	n++;
	local++;
	printf("compter : static n = %d, local = %d, &n = %p\n", n, local, (void *)&n);
	return (n);
}

static int	compter_aussi(void)
{
	static int	n = 100;

	n++;
	printf("compter_aussi : static n = %d, &n = %p\n", n, (void *)&n);
	return (n);
}

int	main(void)
{
	compter();
	compter();
	compter_aussi();
	compter();
	return (0);
}
```

### `bs.c`

```c
/* -D définit une macro depuis la ligne de compilation.
   cc bs.c ; cc -D BUFFER_SIZE=42 bs.c ; cc -D BUFFER_SIZE bs.c ...
   Ne donne volontairement aucune valeur par défaut à BUFFER_SIZE. */
#include <stdio.h>

int	main(void)
{
#ifdef BUFFER_SIZE
	printf("BUFFER_SIZE = %ld\n", (long)(BUFFER_SIZE));
#else
	printf("BUFFER_SIZE non definie\n");
#endif
	return (0);
}
```

### `debug.c`

```c
/* Valeur par défaut d'une macro qu'on peut aussi passer avec -D.
   cc debug.c ; cc -D DEBUG=2 debug.c ; cc -D DEBUG debug.c */
#include <stdio.h>
#ifndef DEBUG
# define DEBUG 0
#endif

int	main(void)
{
	printf("DEBUG = %d\n", DEBUG);
	return (0);
}
```

### `pile.c`

```c
/* Un tableau de TAILLE octets sur la pile, puis la même taille sur le tas.
   cc -D TAILLE=10000000 pile.c ; ./t pile ; ./t tas */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

static int	sur_la_pile(void)
{
	char	t[TAILLE];

	memset(t, 'x', sizeof(t));
	return (t[TAILLE - 1]);
}

int	main(int argc, char **argv)
{
	char	*p;

	if (argc > 1 && argv[1][0] == 'p')
		printf("pile : %c\n", sur_la_pile());
	else
	{
		p = malloc(TAILLE);
		if (p == NULL)
			return (printf("malloc -> NULL\n"), 1);
		memset(p, 'x', TAILLE);
		printf("tas : %c\n", p[TAILLE - 1]);
		free(p);
	}
	return (0);
}
```

### `zero.c`

```c
/* read avec un count de 0 ou énorme, sur un fd valide et invalide.
   La taille énorme passe par argc : gcc refuse malloc((size_t)-1) écrit en dur
   (-Werror=alloc-size-larger-than=). */
#include <stdio.h>
#include <string.h>
#include <errno.h>
#include <fcntl.h>
#include <stdlib.h>
#include <stdint.h>
#include <unistd.h>

static void	essai(const char *nom, int fd, void *buf, size_t n)
{
	ssize_t	r;

	errno = 0;
	r = read(fd, buf, n);
	printf("%-36s -> %zd (errno: %s)\n", nom, r, strerror(errno));
}

int	main(int argc, char **argv)
{
	char	buf[16];
	int		fd;
	void	*m;
	size_t	enorme;

	(void)argv;
	enorme = (size_t)0 - (size_t)argc;
	fd = open("zero.c", O_RDONLY);
	essai("read(fichier, buf, 0)", fd, buf, 0);
	essai("read(fichier, buf, 0) encore", fd, buf, 0);
	essai("read(fichier, buf, 5)", fd, buf, 5);
	essai("read(-1, buf, 0)", -1, buf, 0);
	essai("read(42, buf, 0)", 42, buf, 0);
	essai("read(fichier, buf, (size_t)-1)", fd, buf, (size_t)-1);
	essai("read(fichier, buf, SIZE_MAX/2)", fd, buf, SIZE_MAX / 2);
	m = malloc(enorme);
	printf("malloc((size_t)-1) -> %p (errno: %s)\n", m, strerror(errno));
	m = malloc(0);
	printf("malloc(0) -> %s\n", m ? "pointeur non NULL" : "NULL");
	free(m);
	close(fd);
	return (0);
}
```

### `lecture.c`

```c
/* Combien d'octets rend chaque read(fd, buf, N) ? N = argv[1], fd = 0.
   Affiche sur stderr la taille de chaque morceau, puis le nombre d'appels. */
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int	main(int argc, char **argv)
{
	size_t	n;
	char	*buf;
	ssize_t	r;
	long	appels;
	long	total;
	int		bavard;

	n = (argc > 1) ? strtoul(argv[1], NULL, 10) : 100;
	bavard = (argc > 2);
	buf = malloc(n);
	if (buf == NULL)
		return (1);
	appels = 0;
	total = 0;
	while (1)
	{
		r = read(0, buf, n);
		appels++;
		if (bavard)
			fprintf(stderr, "read -> %zd\n", r);
		if (r <= 0)
			break ;
		total += r;
	}
	fprintf(stderr, "appels = %ld, octets = %ld, dernier retour = %zd\n", appels, total, r);
	free(buf);
	return (0);
}
```

### `fds.c`

```c
/* read sur des fd où l'on ne peut pas lire. */
#include <stdio.h>
#include <string.h>
#include <errno.h>
#include <fcntl.h>
#include <unistd.h>

static void	essai(const char *nom, int fd)
{
	char	buf[8];
	ssize_t	r;

	errno = 0;
	r = read(fd, buf, sizeof(buf));
	printf("%-28s fd=%-3d -> %zd (errno: %s)\n", nom, fd, r, strerror(errno));
}

int	main(void)
{
	int	fd;

	essai("fd -1", -1);
	essai("fd 42 jamais ouvert", 42);
	fd = open("fds.c", O_RDONLY);
	close(fd);
	essai("fd ferme", fd);
	fd = open(".", O_RDONLY);
	essai("repertoire", fd);
	close(fd);
	fd = open("/tmp/gnl_ecrit", O_WRONLY | O_CREAT | O_TRUNC, 0644);
	essai("ouvert en O_WRONLY", fd);
	close(fd);
	fd = open("fichier_absent", O_RDONLY);
	printf("open(fichier_absent) -> %d (errno: %s)\n", fd, strerror(errno));
	fd = open("/dev/null", O_RDONLY);
	essai("/dev/null", fd);
	close(fd);
	return (0);
}
```

### `reuse.c`

```c
/* Numéros de fd : le plus petit libre est réutilisé ; limites. */
#include <stdio.h>
#include <string.h>
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <unistd.h>
#include <sys/resource.h>

int	main(void)
{
	int				a;
	int				b;
	int				c;
	int				n;
	int				fd;
	struct rlimit	rl;

	a = open("reuse.c", O_RDONLY);
	b = open("reuse.c", O_RDONLY);
	close(a);
	c = open("fds.c", O_RDONLY);
	printf("a=%d b=%d ; close(a) ; nouveau open -> %d\n", a, b, c);
	close(b);
	close(c);
#ifdef OPEN_MAX
	printf("OPEN_MAX defini : %d\n", OPEN_MAX);
#else
	printf("OPEN_MAX non defini par <limits.h>\n");
#endif
	printf("FOPEN_MAX = %d\n", FOPEN_MAX);
	printf("sysconf(_SC_OPEN_MAX) = %ld\n", sysconf(_SC_OPEN_MAX));
	getrlimit(RLIMIT_NOFILE, &rl);
	printf("RLIMIT_NOFILE : souple %llu, dure %llu\n",
		(unsigned long long)rl.rlim_cur, (unsigned long long)rl.rlim_max);
	n = 0;
	while ((fd = open("reuse.c", O_RDONLY)) >= 0)
	{
		n++;
		c = fd;
	}
	printf("open reussis avant echec : %d, dernier fd = %d, errno : %s\n",
		n, c, strerror(errno));
	return (0);
}
```

### `lseek.c`

```c
/* lseek est interdit par le sujet. Et sur un pipe, il ne marcherait pas. */
#include <stdio.h>
#include <string.h>
#include <errno.h>
#include <unistd.h>

int	main(void)
{
	off_t	r;

	errno = 0;
	r = lseek(0, 0, SEEK_CUR);
	printf("lseek(0, 0, SEEK_CUR) -> %lld (errno: %s)\n", (long long)r, strerror(errno));
	return (0);
}
```

### `modif.c`

```c
/* Le fichier change entre deux read : read lit ce qu'il y a à l'offset. */
#include <stdio.h>
#include <fcntl.h>
#include <unistd.h>

static void	lire(int fd, const char *quand)
{
	char	b[64];
	ssize_t	r;

	r = read(fd, b, sizeof(b));
	printf("%-28s read -> %zd [%.*s]\n", quand, r, (int)(r > 0 ? r : 0), b);
}

int	main(void)
{
	int	fd;
	int	w;

	w = open("/tmp/gnl_modif", O_WRONLY | O_CREAT | O_TRUNC, 0644);
	write(w, "abc\n", 4);
	fd = open("/tmp/gnl_modif", O_RDONLY);
	lire(fd, "apres ecriture de abc\\n");
	lire(fd, "a la fin");
	write(w, "def\n", 4);
	lire(fd, "apres ajout de def\\n");
	ftruncate(w, 0);
	lire(fd, "apres troncature a 0");
	close(fd);
	close(w);
	return (0);
}
```

### `ligne.c`

```c
/* Ce que getline() et fgets() appellent une ligne. Fichier en argv[1]. */
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int	main(int argc, char **argv)
{
	FILE	*f;
	char	*l;
	size_t	cap;
	ssize_t	r;
	int		i;

	if (argc < 2 || (f = fopen(argv[1], "r")) == NULL)
		return (1);
	l = NULL;
	cap = 0;
	i = 0;
	while ((r = getline(&l, &cap, f)) != -1)
	{
		i++;
		if (argc < 3)
		{
			printf("getline %d : retour %zd, strlen %zu, finit par \\n : %s\n",
				i, r, strlen(l), (r > 0 && l[r - 1] == '\n') ? "oui" : "non");
		}
	}
	printf("getline -> -1 apres %d lignes\n", i);
	free(l);
	fclose(f);
	return (0);
}
```

### `fgets.c`

```c
/* fgets avec un tableau de TAILLE octets : une longue ligne arrive en morceaux. */
#include <stdio.h>
#include <string.h>

int	main(int argc, char **argv)
{
	FILE	*f;
	char	t[8];
	int		i;

	if (argc < 2 || (f = fopen(argv[1], "r")) == NULL)
		return (1);
	i = 0;
	while (fgets(t, sizeof(t), f) != NULL)
		printf("fgets %d : [%s] strlen %zu\n", ++i, t[strlen(t) - 1] == '\n' ? "...\\n" : t, strlen(t));
	printf("fgets -> NULL\n");
	fclose(f);
	return (0);
}
```

### `erreur.c`

```c
/* Erreur de lecture en cours de route, sur l'original (stdio + getline).
   On lit une ligne, on ferme le fd sous le FILE, et on continue.
   ./t fichier : tampon de stdio par défaut ; ./t fichier 4 : tampon de 4 octets. */
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <errno.h>
#include <unistd.h>

static void	montrer(const char *l, ssize_t r)
{
	ssize_t	i;

	printf("[");
	i = 0;
	while (i < r)
	{
		if (l[i] == '\n')
			printf("\\n");
		else
			printf("%c", l[i]);
		i++;
	}
	printf("]\n");
}

int	main(int argc, char **argv)
{
	FILE	*f;
	char	*l;
	size_t	cap;
	ssize_t	r;
	char	tampon[4];

	if (argc < 2 || (f = fopen(argv[1], "r")) == NULL)
		return (1);
	if (argc > 2)
		setvbuf(f, tampon, _IOFBF, sizeof(tampon));
	l = NULL;
	cap = 0;
	r = getline(&l, &cap, f);
	printf("1er getline -> %zd ", r);
	montrer(l, r);
	close(fileno(f));
	printf("close(fileno(f)) fait\n");
	while (1)
	{
		errno = 0;
		r = getline(&l, &cap, f);
		printf("getline -> %zd", r);
		if (r == -1)
		{
			printf(" (errno: %s, ferror: %d)\n", strerror(errno), ferror(f));
			break ;
		}
		printf(" ");
		montrer(l, r);
	}
	free(l);
	fclose(f);
	return (0);
}
```

Note : avec `setvbuf(f, NULL, _IOFBF, 4)`, la glibc **ignore** la taille et garde son tampon par défaut (essai fait) : il faut fournir le tableau pour obtenir un tampon de 4 octets.

### `deux.c`

```c
/* Deux FILE lus en alternance avec getline : chacun a son propre tampon. */
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>

int	main(int argc, char **argv)
{
	FILE	*f[2];
	char	*l;
	size_t	cap;
	int		i;

	if (argc < 3)
		return (1);
	f[0] = fopen(argv[1], "r");
	f[1] = fopen(argv[2], "r");
	l = NULL;
	cap = 0;
	i = 0;
	while (i < 6)
	{
		if (getline(&l, &cap, f[i % 2]) == -1)
			printf("f%d : EOF\n", i % 2);
		else
			printf("f%d : %s", i % 2, l);
		i++;
	}
	free(l);
	fclose(f[0]);
	fclose(f[1]);
	return (0);
}
```

### `fuites.c`

```c
/* Quatre façons de finir un programme avec de la mémoire du tas.
   ./t 1 : tableau de 10 int gardé par un pointeur static, jamais libéré
   ./t 2 : pointeur écrasé (perdu)
   ./t 3 : fopen sans fclose (le tampon de stdio reste)
   ./t 4 : getline puis fclose, mais la ligne n'est pas libérée */
#define _GNU_SOURCE
#include <stdio.h>
#include <stdlib.h>

static int	*tableau_de_scores(size_t n)
{
	static int	*scores;

	if (scores == NULL)
		scores = malloc(n * sizeof(int));
	return (scores);
}

int	main(int argc, char **argv)
{
	char	*q;
	FILE	*f;
	size_t	cap;

	if (argc < 2)
		return (1);
	if (argv[1][0] == '1')
		tableau_de_scores(10);
	else if (argv[1][0] == '2')
	{
		q = malloc(42);
		q = malloc(43);
		free(q);
	}
	else if (argv[1][0] == '3')
	{
		f = fopen("fuites.c", "r");
		fgetc(f);
	}
	else if (argv[1][0] == '4')
	{
		f = fopen("fuites.c", "r");
		q = NULL;
		cap = 0;
		getline(&q, &cap, f);
		fclose(f);
	}
	return (0);
}
```

### `grep_static.c`

```c
/* Fichier jouet : combien de « static » le grep de Tripouille compte-t-il ? */
static int	compter(void);

static int	compter(void)
{
	static int	n;

	return (++n);
}

int	main(void)
{
	return (compter() - 1);
}
```

Commandes : `grep -E 'static.*;' grep_static.c | wc -l` → 2 ; `cc -c grep_static.c -o g.o && nm g.o` → `t compter`, `T main`, `b n.0`.
