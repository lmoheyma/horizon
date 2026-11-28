# ft_printf : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les mécanismes, on fait expérimenter avec les **originaux** de la libc (`printf`, `snprintf`, `dprintf`, `write`) et avec les macros `va_*` dans des fonctions qui **ne sont pas** des printf, on ne donne **jamais** la solution ni de code C qui résout une partie du sujet (pas de `ft_printf`, pas de parcours du format, pas de dispatch sur le caractère de conversion, pas de conversion en base écrite à la main). Les petits programmes des expériences **appellent** l'original pour observer son comportement.
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet v12.1 fourni par l'auteur (version de l'intra).
> - **[fiche]** : lu dans la copie publique de la feuille de correction (capture de 2023, voir 2.1).
> - **[man]** : lu dans une man page, un standard ou un manuel officiel (lien donné en §3).
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous. Quand le résultat dépend de la plateforme, je précise laquelle (amd64, arm64, macOS).
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-10-27.
>
> **Banc de test** : trois plateformes.
> - **amd64** : image `horizon-docs-verif-libft:22.04-amd64` (Dockerfile `scripts/verifier-docs-libft.Dockerfile` : Ubuntu 22.04, `build-essential valgrind libbsd-dev clang make binutils`), lancée avec `--platform linux/amd64` sur un Mac Apple Silicon, donc **émulée par Rosetta**. `cc` = gcc **11.4.0**, glibc **2.35**, clang **14.0.0**. C'est la référence (le cluster est en x86_64).
> - **arm64** : image `horizon-libft-verif:22.04`, même contenu, native **aarch64**. Sert à repérer ce qui dépend de l'architecture.
> - **macOS** : l'hôte lui-même, macOS **26.3.1** (arm64), `cc` = **Apple clang 17.0.0**, libc d'Apple. Contrairement à la carte libft, les comportements macOS de cette carte sont **mesurés**, pas supposés.
>
> Lancement type (script `run.sh` du dossier scratch) : `docker run --rm --platform linux/amd64 -v "$PWD":/w -w /w horizon-docs-verif-libft:22.04-amd64 bash -c 'cc -Wall -Wextra -Werror ret.c -o /tmp/t && /tmp/t'`. Sources exactes et options de compilation en Annexe A.
>
> Limites de Rosetta déjà connues (carte libft §5.13) : fd 3 à 8 ouverts dans chaque process, adresses de pile en `0x7ffffffc…`. Aucune expérience de cette carte n'en dépend : les adresses `%p` affichées sont des constantes choisies (`(void *)0x2a`, `(void *)1`…), pas des adresses réelles.

---

## 1. Sujet

### 1.0 Version de l'intra : 12.1 (PDF fourni par l'auteur) [sujet]

Le PDF fait 11 pages. Titre « ft_printf », sous-titre « Because ft_putnbr() and ft_putstr() aren't enough », « Version: 12.1 ». Résumé : « The goal of this project is pretty straightforward. You will recode printf(). You will mainly learn about using a variable number of arguments. »

| Chapitre | Titre | Page |
|---|---|---|
| I | Introduction | 2 |
| II | Common Instructions | 3 |
| III | **AI Instructions** | 5 |
| IV | Mandatory part | 7 |
| V | **Readme Requirements** | 9 |
| VI | Bonus part | 10 |
| VII | **Submission and peer-evaluation** (modification du code pendant la soutenance) | 11 |

**Ce qui change par rapport à libft v19.3 (à dire en tête de la Vue d'ensemble)** :
- **Sous-dossiers permis** : « Turn in files: Makefile, *.h, */*.h, *.c, */*.c ». libft exigeait tout à la racine. Un niveau de sous-dossier est donc accepté [sujet ; « un niveau » est ma lecture du motif `*/*.c`, déduit].
- **La libft est autorisée** (« Libft authorized: Yes »), avec la règle du chapitre II sur le dossier `libft` (voir 1.6).
- **Il y a un bonus** (chapitre VI), absent de libft v19.3.
- **Le README demande en plus** « A detailed explanation and justification of the chosen algorithm and data structure » (libft demandait une description de la bibliothèque).

### 1.1 Version (copies publiques)

- Je n'ai pas reconstitué l'historique des numéros de version : la v12.1 est la référence.
- Recoupement : la feuille de correction publique (2.1) date de mars 2023 et ne parle ni du README ni de la modification en soutenance : elle précède les chapitres III, V et VII de cette version [fiche ; déduit].
- Tripouille/printfTester n'a pas de commit lié à un changement de sujet récent (derniers commits 2025-12 et 2026-03 : Docker et `extern "C"`) : le contenu technique (conversions, flags) n'a apparemment pas changé depuis les anciennes versions [déduit].

### 1.2 Partie obligatoire (v12.1) [sujet]

**Tableau de rendu** (mot pour mot) :

| | |
|---|---|
| Program name | `libftprintf.a` |
| Turn in files | `Makefile, *.h, */*.h, *.c, */*.c` |
| Makefile | `NAME, all, clean, fclean, re` |
| External functs. | `malloc, free, write, va_start, va_arg, va_copy, va_end` |
| Libft authorized | Yes |
| Description | « Write a library that contains ft_printf(), a function that will mimic the original printf() » |

« You have to recode the printf() function from libc. »

**Le prototype est donné** par le sujet : « The prototype of ft_printf() is: `int ft_printf(const char *, ...);` » (sans nom de paramètre). C'est l'inverse de libft, où le PDF ne donnait que les noms des fonctions de la Part 1.

**Requirements** (liste exacte) :
- « Do not implement the buffer management of the original printf(). »
- « Your function has to handle the following conversions: cspdiuxX% »
- « Your function will be compared against the original printf(). »
- « You must use the command ar to create your library. Using the libtool command is forbidden. »
- « Your libftprintf.a has to be created at the root of your repository. »
- « Your header file must be named ft_printf.h and must contain the prototype of your ft_printf() function. »

**Conversions** (mot pour mot) :
- `%c` « Prints a single character. »
- `%s` « Prints a string (as defined by the common C convention). »
- `%p` « The void * pointer argument has to be printed in hexadecimal format. »
- `%d` « Prints a decimal (base 10) number. »
- `%i` « Prints an integer in base 10. »
- `%u` « Prints an unsigned decimal (base 10) number. »
- `%x` « Prints a number in hexadecimal (base 16) lowercase format. »
- `%X` « Prints a number in hexadecimal (base 16) uppercase format. »
- `%%` « Prints a percent sign. »

**Ce que le sujet ne dit pas** (important pour ne rien lui attribuer) [sujet ; relu en entier] :
- Rien sur la **valeur de retour** : elle découle de « will be compared against the original printf() ».
- Rien sur `NULL` passé à `%s` ou `%p`, rien sur un `%` final ou une conversion inconnue, rien sur les longueurs (`l`, `h`), rien sur `%n`, `%o` ni les flottants.
- Rien sur ce que doit faire `ft_printf` si `write` échoue.
- « Do not implement the buffer management » : le sujet ne dit pas si un tampon **interne à un appel** (vidé avant le retour) est interdit. La lecture la plus sûre : la sortie doit être écrite avant que `ft_printf` rende la main, de sorte qu'un `write` qui suit apparaisse après [déduit ; à trancher par l'auteur, voir §5].

### 1.3 Fonctions externes autorisées [sujet]

`malloc`, `free`, `write`, `va_start`, `va_arg`, `va_copy`, `va_end`. Plus la libft (« Libft authorized: Yes »).

Conséquences [déduit] :
- Aucune fonction de `<stdio.h>` dans les fichiers rendus : ni `printf`, ni `vprintf`, ni `snprintf`, ni `putchar`.
- `malloc` et `free` sont permis mais rien ne les rend nécessaires ; s'en servir ajoute un chemin d'erreur (Francinette `--strict` fait échouer les `malloc`, voir 2.2).
- `va_copy` est listé : utile seulement si l'on parcourt les arguments deux fois.

### 1.4 Bonus (chapitre VI) [sujet]

« You don't have to do all the bonuses. » Liste exacte :
- « Manage any combination of the following flags: '-0.' and the field minimum width under all conversions. »
- « Manage all the following flags: '# +' (Yes, one of them is a space) »

Encadrés :
- « If you plan to complete the bonus part, consider the implementation of your additional features from the beginning. This will help you avoid the pitfalls of a naive approach. »
- « The bonus part will only be assessed if the mandatory part is PERFECT. To be considered perfect, the mandatory part must be fully implemented and function correctly without any errors. If you have not passed ALL the mandatory requirements, your bonus part will not be evaluated at all. »

Hors bonus [sujet] : la largeur ou la précision données par `*` (`%*d`), les longueurs `l`, `ll`, `h`, l'apostrophe. Le banc mesure `%*d` une fois pour comparaison : c'est **hors sujet**.

Règle `bonus` et fichiers `_bonus` : le tableau de rendu ne cite que `NAME, all, clean, fclean, re`, mais le chapitre II dit : « To submit bonuses for your project, you must include a bonus rule in your Makefile […]. Bonuses must be placed in _bonus.{c/h} files, unless the subject specifies otherwise. » Le sujet ne spécifie rien d'autre [sujet]. Tripouille lance `make bonus -C ..` puis lie `-lftprintf` : la règle `bonus` doit donc produire un `libftprintf.a` qui contient le bonus [lu dans son Makefile ; déduit].

### 1.5 Chapitres III, V, VII [sujet]

- **I « Introduction »** : « You will discover variadic functions in C. » ; « **The key to a successful ft_printf is well-structured and extensible code.** » ; « Once this assignment is passed, you will be allowed to add your ft_printf() to your libft so you can use it in your C projects at 42. » (phrase répétée au chapitre VII).
- **III « AI Instructions »** : texte identique à celui de libft v19.3 (même « Main message », mêmes « Learner rules », dont « You should not ask for direct answers to the AI », mêmes exemples). Rien de propre à ft_printf.
- **V « Readme Requirements »** : `README.md` à la racine ; première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec « a description of how AI was used — specifying for which tasks and which parts of the project ») ; ajout propre à ft_printf : « **A detailed explanation and justification of the chosen algorithm and data structure must also be included.** » Anglais recommandé, ou langue principale du campus.
- **VII « Submission and peer-evaluation »** : « During the evaluation, a brief modification of the project may occasionally be requested. This could involve a minor behavior change, a few lines of code to write or rewrite, or an easy-to-add feature. » ; « you must be prepared for it if it is mentioned in the evaluation guidelines » ; faisable « within a few minutes », dans l'environnement de son choix. La fiche publique (2023) n'en parle pas [à vérifier sur la fiche actuelle].

Lien entre I et VII [déduit] : « well-structured and extensible code » est exactement ce que teste une modification en soutenance (ajouter une conversion, changer la sortie). C'est l'angle des défis de §4.

### 1.6 Règles communes (chapitre II) qui comptent pour ft_printf [sujet]

- Norm, bonus compris ; une erreur de norme = 0.
- « Your functions should not quit unexpectedly (segmentation fault, bus error, double free, etc.) except for undefined behavior. » Utile pour `printf("%s", (char *)42)` ou un argument manquant (voir 2.3).
- Aucun leak toléré.
- Makefile : `-Wall -Wextra -Werror`, `cc`, pas de relink, règles `$(NAME)`, `all`, `clean`, `fclean`, `re`.
- « If your project allows you to use your libft, you must copy its sources and its associated Makefile into a libft folder. Your project's Makefile must compile the library by using its Makefile, then compile the project. »
- Tests non rendus mais encouragés, utilisables en soutenance.
- « If Deepthought is assigned to grade your work, it will occur after your peer-evaluations. »

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, dossier `Cursus/Ft_printf` (<https://github.com/wormav/42_eval/tree/main/Cursus/Ft_printf>). Ce n'est **pas** un texte mais une **capture d'écran** (`img/all.jpg`, 1080 × 11329) de l'intra de 42 Lausanne, en français, datée par ses métadonnées EXIF du **2023-03-17**, ajoutée au dépôt le 2025-01-30. Elle précède donc la v12.1. Contenu, paraphrasé [fiche] :

- **Introduction et Guidelines** : les mêmes que libft (noter seulement le dépôt cloné, vérifier les alias, ne pas faire confiance aveuglément aux tests, segfault = 0, leaks vérifiés avec `leaks`, valgrind ou e_fence). La capture ne contient **pas** de ligne sur le Makefile ni sur le relink (contrairement à la copie libft).
- **Partie obligatoire**, deux blocs Yes/No :
  - « Gestion de conversion simple » : tester chaque conversion `cspdiuxX%` sans flag ; « les cas spéciaux, comme 0, le plus petit int, une chaîne de caractères vide ou un pointeur NULL » ; plusieurs arguments et conversions ; « au milieu d'une phrase ».
  - « Soyons fous » : refaire tous les tests en vérifiant que **la valeur de retour correspond à celle du printf original** ; n'importe quelle combinaison ; « des conversions identiques à la suite ».
- **Partie bonus** (« examinés que si la partie obligatoire est excellente ») : deux curseurs de 0 à 5.
  - « Gestion simple des flags » : `.`, `-` et `0` ; « Vérifier %-d avec INT_MIN » ; `0` « avec par exemple %04d » ; `.` avec plusieurs précisions ; valeur de retour identique ; 1 point par flag, 2 de plus si tous marchent.
  - « # , +, espace » : n'importe quelle combinaison ; 1 point par flag, 2 de plus si tous marchent.
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Norme, Cheat, Crash, Concerning situation, Leaks, Forbidden function.

Conséquences [déduit] :
- La valeur de retour a son **propre bloc** : une sortie juste avec un retour faux fait perdre « Soyons fous ».
- « un pointeur NULL » est explicitement demandé, sans dire s'il s'agit de `%s` ou de `%p` : l'étudiant doit savoir ce que fait l'original pour les deux, et que c'est propre à la libc (voir 2.3).
- La fiche ne prévoit pas de modification en soutenance ; la v12.1 le permet « if it is mentioned in the evaluation guidelines » [à vérifier sur la fiche actuelle].

### 2.2 Testers publics

| Tester | URL | Ce qu'il teste réellement | Remarques |
|---|---|---|---|
| **printfTester** (Tripouille) | <https://github.com/Tripouille/printfTester> | Catégories obligatoires `c s p d i u x upperx percent mix`, bonus `minus 0 dot sharp space +` (variable `MANDATORY`/`BONUS` du Makefile). Chaque test **forke**, redirige stdout vers un pipe, appelle `printf` puis `ft_printf` avec les mêmes arguments et compare **la sortie et le retour** (`!strcmp(ft_printfStr, printfStr) && printfRet == ft_printfRet`, `utils/print.hpp`). Valgrind sous Linux. Timeout 400 ms par test. | Dernier push 2026-03-14. La référence est **le printf de la machine** : `(nil)` sous Linux, `0x0` sous macOS. Il compile avec `clang++ -std=c11 -Wno-everything` et lie **seulement** `-L.. -lftprintf`. Il fait `setbuf(stdout, NULL)` : son `printf` de référence n'est pas bufferisé. Comparaison par `strcmp` : ce qui suit un octet nul n'est pas comparé (cas `%c` de 0), seul le retour le trahit [déduit du code]. Le README dit « no undefined behavior tests », mais `p_test.cpp` passe des `int` et des `long` à `%p` (`print(" %p ", -1)`, `LONG_MIN`…), `0_test.cpp` passe `LONG_MAX` à `%d`, `minus_test.cpp` teste `%-0s` : ce sont des UB (voir 2.3). |
| **fsoares** (dans Francinette) | <https://github.com/xicodomingues/francinette> (`tests/printf/fsoares`) | Compare la sortie **octet par octet** (`same_mem`) et le retour avec `printf`. Teste `%s` de `(char *)NULL`, `%p` de `NULL` et de `(void *)-14523`, des chaînes et entiers aléatoires. Mode `--strict` : fait échouer chaque `malloc` puis **chaque `write` tour à tour**, et exige « Printf should return -1 if it encounters errors. » sans fuite. | Francinette est **archivé** (dernier push 2024-12). Le « -1 en cas d'erreur d'écriture » est une **convention de ce tester** ; elle est cohérente avec `man 3 printf` (manpages-dev 5.10 d'Ubuntu 22.04 : « If an output error is encountered, a negative value is returned. » ; la formulation « On error, a negative value is returned » est celle de man7.org 6.x, pas du man du cluster) mais le sujet n'en parle pas. Francinette lance aussi Tripouille, cacharle et un `unit-test`. |
| **ft_printf_tester** (paulo-santana) | <https://github.com/paulo-santana/ft_printf_tester> | Compare avec `printf`, compile avec AddressSanitizer, `sh test m`, `b1` (`-0.` et largeur), `b2` (`# +`). | Dernier push 2022-05. Son README conseille d'écrire ses propres tests d'abord et de ne l'utiliser qu'« after being KOed by the moulinette ». |
| **ft_printf_test** (cacharle) | <https://github.com/cacharle/ft_printf_test> | Tests générés contre `printf`. | Dernier push 2024-12. Non lu en détail [à vérifier avant de le citer dans une page]. |

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes sur `printf`, `snprintf`, `write`, gcc, clang ou `ar` sont **[testé]** (programmes en Annexe A). Les lignes sur `ft_printf` décrivent ce qu'attendent les testers, lu dans leur code.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| Retour de `printf("abc")` | 3 ; `printf("")` → 0 ; `%%` → 1 ; `"%d%%%s", 1, "z"` → 3 | Le retour compte les octets **écrits**, pas les arguments ni les `%`. La fiche a un bloc entier pour le retour. |
| `%c` de `'\0'` | Écrit un octet nul (`od -c` montre `\0`), retour **1** | Un code qui traite le caractère comme une chaîne n'écrit rien et renvoie 0. Tripouille compare par `strcmp` (ne voit pas l'octet), mais compare le retour ; fsoares compare les octets. |
| `%c` de `256 + 'A'` | `A` | L'argument est un `int`, converti en `unsigned char` [man printf(3) : « the int argument is converted to an unsigned char »]. Tripouille teste `'0' - 256` et `'0' + 256`. |
| `printf("abc")` avec stdout **fermé** (`./t >&-`) | glibc : `printf` → **3**, puis `fflush` → -1 (`Bad file descriptor`) ; `write` → -1. Même chose avec `>/dev/full` (`No space left on device`). macOS : idem pour `>&-` (`/dev/full` non testé) | L'original **bufferise** : l'erreur n'arrive qu'au vidage du tampon. Avec `setvbuf(stdout, NULL, _IONBF, 0)`, `printf` renvoie **-1** tout de suite (glibc et macOS). Un `ft_printf` sans tampon (exigé par le sujet) se comporte comme la version non bufferisée. Tripouille désactive le tampon de son `printf` de référence. |
| Ordre `printf` / `write` mélangés | Terminal : `2-write 1-printf 3-printf` puis `4-write`, `6-write`, `5-printf` (tampon vidé à chaque `\n`). Pipe ou fichier : tous les `write` d'abord, puis tout le texte de `printf` à la fin. `stdbuf -o0` : ordre du code | C'est le « buffer management » que le sujet interdit de reproduire. Explique aussi pourquoi un test qui mélange `printf` et `ft_printf` sans `fflush` donne un ordre trompeur. |
| `%s` de `NULL` | glibc : `(null)`, retour 6 ; **avec une précision < 6** (`%.3s`) : rien ; `%.6s` : `(null)` ; `%10s` : `    (null)`. macOS : `(null)`, mais `%.3s` → `(nu` | **UB selon le standard** (C11 7.21.6.1 : `%s` attend un pointeur vers un tableau). `(null)` est une **extension** des deux libc, et elles ne s'accordent pas dès qu'il y a une précision. Les testers (Tripouille test 10 de `s`, fsoares) attendent la sortie de la machine. La fiche dit « un pointeur NULL ». |
| `printf("%s\n", s)` avec `s == NULL`, retour ignoré | gcc **-O0** et -O2 : **segfault** (exit 139) ; l'appel compilé est `puts`. clang -O0 : `(null)` ; clang -O2 : segfault (`puts`). macOS clang -O0 : `(null)` | Les compilateurs remplacent `printf("%s\n", s)` par `puts(s)`, qui ne connaît pas `(null)`. Preuve que `(null)` n'est pas une règle du langage. |
| `printf("%s", NULL)` écrit en dur | gcc et clang : refusé par `-Wformat` (`NULL` est un `void *`). Avec `(char *)0` et gcc -O2 : `'%s' directive argument is null [-Werror=format-overflow=]` | Un test « en dur » peut ne pas compiler ; passer par une variable. |
| `printf(NULL)` (format NULL) | glibc : rien, retour **-1**. macOS : **segfault** | UB. Certains étudiants « protègent » `ft_printf(NULL)` en renvoyant -1 : c'est un choix, pas une exigence du sujet. |
| `%p` de `NULL` | glibc : `(nil)` (5 caractères) ; macOS : `0x0` (3). `%5p` : `(nil)` / `  0x0` | `man 3 printf` dit « printed in hexadecimal (as if by %#x or %#lx) » ; or `%#x` de 0 donne `0` [testé] : ni `(nil)` ni `0x0` ne suivent cette règle. Le standard dit seulement « implementation-defined ». **Le résultat attendu dépend du poste où l'on corrige** : x86_64 Linux au cluster, donc `(nil)` [déduit]. |
| `%p` d'un pointeur non nul | `(void *)1` → `0x1` ; `(void *)-1` → `0xffffffffffffffff` (18 caractères) ; `(void *)0x2a` → `0x2a` | Pas de zéros à gauche ; l'adresse fait 64 bits, elle ne tient pas dans un `unsigned int`. |
| `%p` avec un `int` (`print(" %p ", -1)` de Tripouille) | glibc amd64 et arm64 : `0xffffffff` ; macOS : `0xffffffffffffffff`. `INT_MIN` : `0x80000000` / `0xffffffff80000000` | **UB** (mauvais type). Le résultat dépend de la façon dont la plateforme range un `int` dans un emplacement de 64 bits. Le test 1 de `p` de Tripouille repose sur ce UB : **convention de tester**, juste « par accident » sur une plateforme donnée. |
| `%u` de -1, `%u` de `INT_MIN` | `4294967295`, `2147483648` | Les mêmes 32 bits lus sans signe. Formellement, `va_arg` ne tolère l'échange signé/non signé que si la valeur tient dans les deux types (N1570 7.16.1.1) : -1 n'y tient pas, mais toutes les plateformes mesurées donnent le même résultat. |
| `%x` de -1, de `INT_MIN`, de 0 ; `%X` de 255 | `ffffffff`, `80000000`, `0`, `FF` | Représentation en complément à deux sur 32 bits. `%x` de 0 écrit `0`, pas une chaîne vide. |
| `%x` de `(char)-1` | amd64 et macOS : `ffffffff` ; Linux arm64 : `ff` | Le `char` est promu en `int` **avec son signe** : signé sur x86_64 et macOS, non signé sur Linux arm64. Même piège que libft. |
| `%i` de `052` | `42` | `%i` et `%d` sont identiques **dans printf** ; la différence (lecture de `0x`, `0`) n'existe que dans `scanf`. `052` est un littéral octal du **source C**, pas un traitement de printf. |
| `%d` de `INT_MIN` | `-2147483648`, retour 11 | Le cas « plus petit int » de la fiche ; `-INT_MIN` déborde (carte libft concept 10). |
| Ce que refuse `-Wall -Wextra -Werror` (gcc 11 / clang 14 / Apple clang 17, les 25 cas de `warn.c` passés sur les trois) | Refusé par les trois : argument manquant (`"%d\n"`), mauvais type (`%d` + `char *`, `%s` + `int`, `%p` + `int`, `%x` + `double`, `%c` + `char *`), `%` final, `%k`, argument en trop, format non littéral (`printf(s)`), `%-05d`, `%+u`, `%#d`, `% +d`, `%.3c`, `%05s`, `%#p`, `%05p`. **gcc seulement** : `%05.2d` (`'0' flag ignored with precision`), `printf("")` (`-Wformat-zero-length`). **Accepté par tous** : `%x` de -1, `%d` de `3000000000u` | Ces diagnostics viennent de ce que le compilateur **connaît** `printf`. Sans `-Werror`, un format non littéral avertit même sans aucune option sous Ubuntu (gcc y active `-Wformat -Wformat-security` par défaut). |
| `ft_printf("%d\n")`, `ft_printf("%s\n", 42)` | **Aucun diagnostic** (gcc, clang, Apple clang) | Le compilateur ne sait pas que `ft_printf` est un printf : le filet de `-Wformat` disparaît. Une erreur de type dans un test passe la compilation et donne un UB à l'exécution. |
| `printf("%d %d\n", 7)` (argument manquant) | amd64 et arm64 : `7 0` ; macOS : `7 -149910064` | UB : on lit ce qui traîne dans un registre ou sur la pile. Un `0` « propre » sous Linux n'est pas une garantie. |
| `printf("%d", 3.0)` | amd64 : `-246664`, arm64 : `-935768440`, macOS : `0` (lors d'un essai) | UB : un `double` voyage dans un registre flottant, `%d` lit un registre entier. |
| `printf("%d", (1L << 32) + 5)` | `5` partout | UB qui « marche » : on lit les 32 bits du bas. C'est ce qui fait passer les tests `LONG_MAX` de Tripouille. |
| Promotions : `char`, `unsigned char`, `short` passés dans `...` | Lus avec `va_arg(ap, int)` : corrects. `char c = -3` donne -3 en amd64 et **253** en arm64 | Règle des « default argument promotions » : tout type plus petit qu'`int` arrive en `int`, `float` arrive en `double` [man stdarg(3) ; N1570 6.5.2.2]. |
| `va_arg(ap, char)`, `va_arg(ap, short)`, `va_arg(ap, float)` | gcc : `'char' is promoted to 'int' when passed through '...'` + note « (so you should pass 'int' not 'char' to 'va_arg') », erreur sous `-Werror` ; **sans** `-Werror`, gcc compile un piège : **SIGILL** (exit 132) en amd64, **SIGTRAP** (133) en arm64. clang : erreur `-Wvarargs` ; sans `-Werror`, il exécute et rend `65` (`char`) mais `0` (`float`) | Le compilateur protège ici, mais seulement si l'on garde `-Werror` et un type écrit en dur. |
| Entiers passés là où la fonction lit des `double` (`moyenne(2, 1, 2)`) | Compile **sans diagnostic** ; amd64 : `2` (valeurs restées dans les registres flottants), arm64 : `4.76641e-130` | UB invisible pour le compilateur, et qui peut « marcher » sur x86_64. |
| `va_list` passé **par valeur** à une fonction qui fait `va_arg` | Deux appels successifs : amd64 `10 puis 20` ; **arm64 Linux et macOS `10 puis 10`** | Sur x86_64, `va_list` est un **tableau** d'un élément (`sizeof` = 24), qui se dégrade en pointeur quand on le passe : la fonction appelée avance la liste de l'appelant. Sur arm64 Linux c'est une structure de 32 octets, sur macOS un `char *` de 8 octets : copiés, ils n'avancent pas. Le standard dit que la liste de l'appelant est **indéterminée** après un tel appel (N1570 7.16p3 ; man stdarg(3)). Code qui passe au cluster et casse sur un Mac. Passer l'**adresse** (`va_list *`) donne `10 puis 20` partout (N1570 note 253 l'autorise). |
| `va_copy` | Deux parcours complets (`1 2 3 | 1 2 3`) sur les trois plateformes | `va_list aq = ap;` n'est pas portable : la man page cite les systèmes où c'est un tableau [man stdarg(3)]. |
| Flags incompatibles (bonus) | `%-05d` → `42   ` (`0` ignoré) ; `%08.5d` → `   00042` (`0` ignoré avec précision) ; `%+ d` → `+42` | Comportement **défini** par la man page (« If the 0 and - flags both appear, the 0 flag is ignored », « A + overrides a space »), mais refusé par `-Wformat` quand on l'écrit à la main dans un test. |
| `%.0d` de 0, `%.0x` de 0, `%5.0d` de 0 | Vide (retour 0), vide, 5 espaces | « When 0 is printed with an explicit precision 0, the output is empty. » [man printf(3)]. Piège classique du bonus `.`. |
| `%#x` de 0 ; `%#x` de 42 ; `%#X` | `0` ; `0x2a` ; `0X2A` | « a nonzero result has the string "0x" […] prepended » [man]. Tripouille test 1 de `sharp`. |
| `%+u`, `% u` | glibc et macOS : `42` (flag ignoré) | Le `+` et l'espace ne concernent que les conversions **signées** ; clang qualifie `%+u` d'« undefined behavior ». |
| `%3c` de `'\0'` | deux espaces + octet nul, retour 3 | La largeur compte le caractère nul. |
| `%5%`, `%-5%` | glibc : `%` (largeur ignorée) ; macOS : `    %`, `%    ` | **UB** (« The complete conversion specification is '%%' » [man]) : les deux libc divergent. À ne pas tester. |
| `%05s`, `%.3c`, `%05p`, `%#p` | Refusés par `-Wformat` ; « undefined » pour `0` hors conversions entières [man] | Le bonus dit « under all conversions » pour `-0.` et la largeur, mais `0` et `.` n'ont de sens défini que pour certaines conversions. Le sujet ne tranche pas : à expliquer comme un choix [déduit]. |
| Retour au-delà de `INT_MAX` | glibc : `INT_MAX` caractères → 2147483647, un de plus → **-1**, `errno` = `Value too large for defined data type` (EOVERFLOW). macOS : -1 dès `INT_MAX` | Mesuré avec `snprintf(NULL, 0, "%*d", …)`. Le retour d'un printf est un `int` : il ne peut pas compter plus. gcc refuse le cas écrit en dur (`-Wformat-truncation`). |
| `libftprintf.a` qui appelle la libft | Archive `libb.a` (b.o appelle une fonction de `liba.a`) : `cc main.c -lb` → `undefined reference` ; `-lb -la` → OK. **Archive dans une archive** (`ar rcs libnid.a b.o liba.a`) : `ar t` montre `liba.a` comme membre, le lien échoue. Les deux `.o` dans la même archive → OK. `ar rcs` sur une archive existante **ajoute** des membres | Tripouille lie **seulement** `-lftprintf` : un `libftprintf.a` qui compte sur un `libft.a` séparé ne se lie pas. Testé sur des bibliothèques factices (`double_it`, `quadruple`). |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet ft_printf v12.1 | PDF de l'intra (fourni par l'auteur, non public) | Exigences exactes | Source primaire. |
| R2 | **Tripouille/printfTester** | <https://github.com/Tripouille/printfTester> | Comment comparer à l'original : fork, pipe, `setbuf(stdout, NULL)`, comparaison sortie + retour ; quels cas sont testés | Le tester le plus utilisé et maintenu (2026-03). Son `utils/print.hpp` est une bonne leçon de test, sans code de ft_printf. À lancer **après** ses propres tests. |
| R3 | man7 `printf(3)` | <https://man7.org/linux/man-pages/man3/printf.3.html> | Syntaxe d'une conversion (flags, largeur, précision, longueur, conversion), effet de chaque flag, « RETURN VALUE », `EOVERFLOW` | Le contrat de l'original. Version lue : man-pages 6.19. |
| R4 | man7 `stdarg(3)` | <https://man7.org/linux/man-pages/man3/stdarg.3.html> | `va_start`, `va_arg`, `va_end`, `va_copy` ; « random errors » si le type ne correspond pas « as promoted according to the default argument promotions » ; `ap` indéfini après passage à une fonction ; `va_list` tableau sur certains systèmes | **Attention** : sa section EXAMPLES est une petite fonction `foo(const char *fmt, ...)` qui parcourt un format et choisit selon `s`, `d`, `c` : c'est un mini-dispatch. Les pages **renvoient** au man et ne recopient pas cet exemple. |
| R5 | man7 `write(2)`, `setbuf(3)`, `stdio(3)` | <https://man7.org/linux/man-pages/man2/write.2.html>, <https://man7.org/linux/man-pages/man3/setbuf.3.html>, <https://man7.org/linux/man-pages/man3/stdio.3.html> | Retour de `write`, modes de tampon (non bufferisé, par ligne, complet), quand stdout est bufferisé | Explique « Do not implement the buffer management ». |
| R6 | Brouillon du standard C11 (N1570) | <https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf> | 7.16 (`<stdarg.h>`, note 253 sur le pointeur vers `va_list`), 7.16.1.1 (`va_arg`, tolérance signé/non signé), 6.5.2.2 p6-7 (promotions par défaut), 7.21.6.1 (`fprintf` : flags, « If a conversion specification is invalid, the behavior is undefined », `%p` « implementation-defined ») | Source primaire de ce qui est **indéfini**. |
| R7 | cppreference : `printf`, variadic, `va_arg`, `va_copy`, conversions implicites | <https://en.cppreference.com/w/c/io/fprintf>, <https://en.cppreference.com/w/c/variadic>, <https://en.cppreference.com/w/c/variadic/va_arg>, <https://en.cppreference.com/w/c/variadic/va_copy>, <https://en.cppreference.com/w/c/language/conversion> | Tableau des conversions et des types attendus ; « default argument promotions » | Plus lisible que N1570, par version du standard. |
| R8 | POSIX.1-2024 `fprintf` | <https://pubs.opengroup.org/onlinepubs/9799919799/functions/fprintf.html> | Flags, `%p`, erreurs (`EOVERFLOW`) côté POSIX | Complète le man Linux. |
| R9 | GNU C Library manual : Variadic Functions ; Output Conversion Syntax | <https://www.gnu.org/software/libc/manual/html_node/Variadic-Functions.html>, <https://www.gnu.org/software/libc/manual/html_node/Output-Conversion-Syntax.html> | Comment marchent les variadiques, pourquoi la fonction appelée ne connaît ni le nombre ni le type des arguments | Manuel officiel de la glibc (le printf de référence au cluster). Ouvert (HTTP 200) ; non relu en entier [à vérifier avant de citer un passage précis]. |
| R10 | Beej's Guide to C, chapitre 25 « Variadic Functions » | <https://beej.us/guide/bgc/html/split/variadic-functions.html> | `...`, `va_start`/`va_arg`/`va_end` sur un exemple de somme, puis passer un `va_list` à `vprintf` | Aucun parcours de format ni conversion écrite à la main : son `my_printf` délègue tout à `vprintf`. |
| R11 | codequoi, « Binaire 001 : compter et calculer comme un ordinateur » | <https://www.codequoi.com/binaire-001-compter-et-calculer-comme-un-ordinateur/> | Bases, binaire, hexadécimal, complément à deux | En français, sans code. Base de `%x` et `%u` de négatifs. |
| R12 | System V AMD64 ABI ; AAPCS64 (Arm) | <https://gitlab.com/x86-psABIs/x86-64-ABI>, <https://github.com/ARM-software/abi-aa/blob/main/aapcs64/aapcs64.rst> | Définition de `va_list` (tableau de `__va_list_tag` sur x86_64, structure sur AArch64), registres utilisés pour les arguments | Pour le lecteur curieux qui veut comprendre **pourquoi** `va_list` se passe différemment. Lecture difficile : ne pas en faire une lecture obligatoire. |
| R13 | 42 cursus gitbook, page « Variadic functions » | <https://42-cursus.gitbook.io/guide/1-rank-01/ft_printf/variadic-functions.md> | `va_list`, `va_start`, `va_arg`, `va_end` illustrés | Pas de code de ft_printf. Ne parle **ni** des promotions **ni** du passage d'un `va_list` à une fonction : à compléter par R4. Les autres pages du même guide sont écartées (3.2). |
| R14 | Testers (fsoares/Francinette, paulo-santana) | voir 2.2 | Cas limites, erreurs d'écriture, fuites | À lancer **après** ses propres tests. Francinette est archivé. |
| R15 | Norme 42 | <https://github.com/42School/norminette> | Règles de forme | Une erreur de norme = 0 [sujet]. |
| R16 | Carte et pages libft d'Horizon | `docs/ressources/libft-carte.md` | `ar`, ordre du lien, complément à deux, signe de `char`, `write` | ft_printf réutilise la libft ; les pages renvoient aux pages libft au lieu de répéter. |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| 42 cursus gitbook, « Building the thing » (et la page d'accueil ft_printf qui y mène) | <https://42-cursus.gitbook.io/guide/1-rank-01/ft_printf/building-the-thing.md> | Donne l'**algorithme** pas à pas (écrire jusqu'au `%`, regarder le caractère suivant, appeler la fonction d'affichage correspondante, compter) et demande de « translate the next sentences into code ». C'est le squelette de la solution. |
| harm-smits 42docs, page ft_printf | <https://harm-smits.github.io/42docs/projects/ft_printf> | **404** pendant la recherche. |
| codequoi, article sur les fonctions variadiques | <https://www.codequoi.com/les-fonctions-variadiques-en-c/> (URL supposée) | **404** ; je n'ai pas trouvé l'URL exacte. Non cité [à vérifier]. |
| Page Apple « Writing ARM64 code for Apple platforms » | <https://developer.apple.com/documentation/xcode/writing-arm64-code-for-apple-platforms> | Rendue en JavaScript, contenu illisible par mes outils : **non lue**, donc pas citée. Ce qu'elle dirait (`va_list` = `char *`, `char` signé) est **mesuré** dans le banc à la place. |
| Dépôts GitHub d'étudiants « ft_printf » | (nombreux) | Corrigés. |
| gavinfielder/pft | <https://github.com/gavinfielder/pft> | Dépôt introuvable (404 via l'API GitHub) ; vieux tester de l'ancienne version (flottants, `%n`). |
| alelievr/printf-unit-test | <https://github.com/alelievr/printf-unit-test> | Dernier push 2023-07, pensé pour l'ancien sujet ; non lu [à vérifier avant tout usage]. |

---

## 4. Concepts

Découpage en **9 pages**. L'ordre suit l'ordre de travail d'un étudiant : comprendre ce qu'est une fonction variadique, puis ce qui arrive aux arguments, puis écrire et compter, puis les familles de conversions, puis l'intégration en bibliothèque, puis le bonus. Chaque page répond à au moins un piège de 2.3.

Les expériences se font dans le banc ou sur un poste Linux 42. Les programmes C **appellent** `printf`, `snprintf`, `write`, ou utilisent `va_*` dans des fonctions qui ne sont pas des printf (somme, moyenne). Sauf mention contraire, chaque résultat attendu est **[testé]** en amd64 ; les écarts arm64 et macOS sont donnés quand ils existent.

**Atelier interactif** : le type `atelier` des pages n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Les idées ci-dessous sont donc des pistes ; à défaut, des étapes « prédis puis teste » suffisent.

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de ft_printf v12.1 | Ce que demande le sujet (et ce qu'il ne dit pas), libft autorisée, sous-dossiers, README, bonus « PERFECT », fiche avec un bloc pour le retour. |
| 2 | `fonctions-variadiques` | Fonctions variadiques : `...` et les macros `va_*` | Le nouveau concept du projet ; `va_list` passé à une fonction (cluster vs Mac), `va_copy`. |
| 3 | `promotions-et-types` | Ce qui arrive dans `...` : promotions et types | `va_arg(ap, char)`, `float` → `double`, UB de type, `-Wformat` aveugle sur `ft_printf`. |
| 4 | `ecrire-et-compter` | Écrire avec `write` et compter : la valeur de retour | Bloc « Soyons fous », `%c` de `'\0'`, pas de tampon, `>&-`, ordre printf/write, `EOVERFLOW`. |
| 5 | `bases-et-representation` | Bases et représentation : `%d %i %u %x %X` | Complément à deux, `%u` de -1, `%x` de négatifs, signe de `char`, `INT_MIN`. |
| 6 | `pointeurs-chaines-et-null` | `%p`, `%s` et `NULL` : ce qui dépend de la libc | `(nil)` vs `0x0`, `(null)` extension, `puts`, `%p` avec un `int`. |
| 7 | `libftprintf-et-makefile` | `libftprintf.a`, la libft et le Makefile | Archive autonome, dossier `libft`, règle `bonus`, relink. |
| 8 | `bonus-largeur-precision` | Bonus 1 : largeur, `-`, `0` et `.` | Interactions des flags, `%.0d` de 0, `0` ignoré. |
| 9 | `bonus-signes-et-diese` | Bonus 2 : `#`, `+` et espace | `%#x` de 0, `+` contre espace, flags sans effet sur `%u`. |

---

### Concept 1 : Vue d'ensemble de ft_printf v12.1

**À comprendre**
1. Le rendu est une **bibliothèque statique** `libftprintf.a`, créée avec `ar` à la racine du dépôt, avec un en-tête `ft_printf.h` qui contient le prototype donné par le sujet : `int ft_printf(const char *, ...);` [sujet].
2. Neuf conversions obligatoires : `cspdiuxX%`. Pas de flags, pas de largeur, pas de `l` dans l'obligatoire [sujet].
3. « Your function will be compared against the original printf() » : c'est cette phrase, et pas une règle écrite, qui impose la **valeur de retour** et les cas `NULL`. La fiche consacre un bloc entier (« Soyons fous ») au retour [sujet ; fiche].
4. « Do not implement the buffer management of the original printf() » : l'original garde le texte dans un tampon et l'écrit plus tard ; `ft_printf` ne doit pas [sujet] (concept 4).
5. Fonctions autorisées : `malloc, free, write, va_start, va_arg, va_copy, va_end`, plus la libft, copiée dans un dossier `libft` avec son Makefile. Fichiers rendus : un niveau de sous-dossier permis (`*/*.c`) [sujet].
6. Bonus évalué seulement si l'obligatoire est « PERFECT » ; le sujet conseille d'y penser « from the beginning » [sujet].
7. README : en plus des sections communes, « A detailed explanation and justification of the chosen algorithm and data structure » [sujet]. Et l'introduction : « The key to a successful ft_printf is well-structured and extensible code. »
8. Comme pour libft : crash = 0 **sauf** comportement indéfini ; savoir dire ce qui est indéfini (`%s` d'un `int`, argument manquant, `%5%`) fait partie de la soutenance [sujet].

**Man pages** : `man 3 printf` (sections DESCRIPTION et RETURN VALUE).

**Expériences**
1. Programme qui affiche le retour de `printf` pour `"abc"`, `"%c"` de `'\0'`, `"%s"` de `""`, `"%%"`, `""` : `3 1 0 1 0`. Prédire avant. [testé]
2. Le même programme compilé sur un Mac (si on en a un) puis au cluster : `%p` de `NULL` donne `0x0` puis `(nil)`. Conclusion : la référence est la machine de correction. [testé, macOS et amd64]

**Atelier interactif** : pas utile. Une checklist (fichiers, en-tête, `ar`, règle `bonus`, README avec algorithme et structures de données, blocs de la fiche) suffit.

**Quiz**
1. *Le sujet dit-il ce que doit renvoyer `ft_printf` ?* **Non**, pas en toutes lettres : il dit que la fonction sera comparée à l'original, et l'original renvoie le nombre d'octets écrits.
2. *Peut-on utiliser `vprintf` dans `ft_printf` ?* **Non** : il n'est pas dans les fonctions autorisées.
3. *Le bonus est-il noté si `%p` de `NULL` est faux ?* **Non** : l'obligatoire doit être parfait.
4. *Peut-on ranger ses `.c` dans un dossier `src/` ?* **Oui** d'après le motif `*/*.c` du tableau de rendu (lecture d'un niveau de sous-dossier, déduite).

**Défi modification en soutenance** : « Ajoute la conversion `%b` (binaire) » ou « fais renvoyer à `ft_printf` le nombre de conversions au lieu du nombre de caractères ». Chronométrer : combien de fichiers faut-il toucher ? C'est ce que veut dire « extensible ».

**Ressources** : R1, R3, R2, fiche (2.1).

---

### Concept 2 : Fonctions variadiques : `...` et les macros `va_*`

**À comprendre**
1. Une fonction variadique a au moins un paramètre nommé, puis `...`. Elle **ne connaît ni le nombre ni le type** des arguments suivants : c'est au premier paramètre (le format, pour printf ; un compteur, pour une somme) de le dire [man stdarg(3) ; GNU libc manual].
2. `va_start(ap, dernier_nommé)` prépare la lecture ; chaque `va_arg(ap, type)` rend l'argument suivant et **avance** ; `va_end(ap)` termine, dans la même fonction que `va_start` [man stdarg(3)].
3. Rien n'empêche de lire trop loin : `va_arg` après le dernier argument est un UB (« random errors ») [man stdarg(3)].
4. `va_copy(copie, ap)` fait un second curseur au même point. `copie = ap` n'est pas portable : sur certains systèmes `va_list` est un tableau [man stdarg(3)].
5. **Passer un `va_list` à une autre fonction** : après un appel qui a fait `va_arg`, la liste de l'appelant est **indéterminée** [N1570 7.16p3 ; man stdarg(3) : « the value of ap is undefined after the return of that function »]. En pratique :
   - x86_64 Linux : `va_list` est un tableau d'une structure (`sizeof` 24) ; passé en paramètre, il devient un pointeur, et la fonction appelée **fait avancer** la liste de l'appelant ;
   - Linux arm64 : une structure de 32 octets, **copiée** ;
   - macOS arm64 : un `char *` de 8 octets, **copié**.
   Un code qui compte sur l'avancée « marche » au cluster et casse sur un Mac. Passer l'adresse de la liste (`va_list *`) donne le même comportement partout ; le standard le permet explicitement (N1570 note 253) [testé, trois plateformes].
6. Le sujet autorise `va_copy` mais ne l'impose pas [sujet].

**Man pages** : `stdarg(3)` (lire DESCRIPTION ; ne pas désigner la section EXAMPLES, qui est un mini-printf : voir §5.11).

**Expériences**
1. Programme `somme_int(4, c, uc, sh, 'A')` (somme de `n` `int`, ce n'est pas un printf) : `-738` en amd64. [testé]
2. Programme `valist.c` : `sizeof(va_list)` = `24` (amd64), `32` (arm64), `8` (macOS). [testé]
3. Même programme, fonction `lire_un(va_list ap)` appelée deux fois : `10 puis 20` en amd64, **`10 puis 10`** en arm64 et sur macOS. Avec `lire_un_p(va_list *ap)` : `10 puis 20` partout. [testé]
4. `deux_passes(3, 1, 2, 3)` avec `va_copy` : `1 2 3 | 1 2 3`. [testé]
5. Pour les curieux : sur x86_64, `va_list x; x[0]` compile (c'est un tableau) ; sur arm64, `subscripted value is neither array nor pointer nor vector`. [testé]

**Atelier interactif** : « Le curseur ». Une rangée d'arguments (cases colorées par type) et un curseur `ap`. L'étudiant clique `va_arg(int)`, `va_arg(double)`… et voit le curseur avancer ; un bouton « passer ap à une fonction » montre deux variantes, x86_64 (le curseur de l'appelant bouge) et Mac (une copie bouge seule). À défaut, étapes numérotées.

**Quiz**
1. *Comment une fonction variadique sait-elle combien d'arguments elle a reçus ?* Elle ne le sait pas : il faut le déduire du premier paramètre.
2. *`va_end` peut-il être appelé dans une autre fonction que celle qui a fait `va_start` ?* **Non**.
3. *Ton code passe `va_list` par valeur à une fonction d'aide et marche au cluster. Correct ?* **Non** : la liste de l'appelant est indéterminée ; sur un Mac, la même lecture donne deux fois le même argument.
4. *À quoi sert `va_copy` ?* À parcourir les mêmes arguments une seconde fois.

**Défi modification en soutenance** : « Ajoute une fonction `ft_dprintf(int fd, const char *, ...)` qui écrit sur `fd` » (repose sur la façon dont on fait circuler la liste d'arguments).

**Ressources** : R4, R6 (7.16), R7 (variadic, `va_arg`, `va_copy`), R10 (Beej), R13 (gitbook variadic), R12 (ABI, pour les curieux).

---

### Concept 3 : Ce qui arrive dans `...` : promotions et types

**À comprendre**
1. **Promotions par défaut** : dans `...`, un `char`, un `unsigned char`, un `short` (et `_Bool`) arrivent comme des `int` ; un `float` arrive comme un `double` [N1570 6.5.2.2 p6-7 ; cppreference conversion]. C'est pour ça que `%c` est décrit comme prenant « the int argument » [man printf(3)].
2. `va_arg` doit recevoir le type **après promotion**. `va_arg(ap, char)`, `va_arg(ap, short)`, `va_arg(ap, float)` sont des UB : gcc et clang le signalent, et gcc place un piège qui arrête le programme [testé].
3. Le type lu doit correspondre au type passé : `%d` avec un `double`, `%s` avec un `int`, un argument manquant sont des **UB**. Le résultat change selon la plateforme (registres entiers et flottants séparés sur x86_64 et arm64) [N1570 7.21.6.1p9 ; testé].
4. Pour `printf`, le compilateur **vérifie** le format (`-Wformat`, activé par `-Wall`). Pour `ft_printf`, il ne vérifie rien : les tests d'un étudiant peuvent contenir des UB sans qu'il le sache [testé].
5. Le signe d'un `char` promu dépend de la plateforme : `char c = -3` arrive comme -3 en amd64, comme 253 en arm64 (où `char` est non signé) [testé ; carte libft concept 4].
6. Les testers ne sont pas exempts d'UB : Tripouille passe `LONG_MAX` à `%d` et des `int` à `%p` ; cela « marche » sur la plateforme de référence parce qu'on lit les bits du bas [lu dans `0_test.cpp`, `p_test.cpp` ; testé pour `printf`].

**Man pages** : `stdarg(3)` (paragraphe « as promoted according to the default argument promotions »), `printf(3)` (description de `c` : « the int argument »).

**Expériences**
1. `printf("%zu %zu\n", sizeof('a'), sizeof(c))` avec `char c` : `4 1`. Un littéral `'a'` est déjà un `int` en C. [testé]
2. `vachar.c` compilé avec `-DTYPE=char` et `-Wall -Wextra -Werror` : erreur `'char' is promoted to 'int' when passed through '...'`. Sans `-Werror`, gcc compile, et l'exécution s'arrête : `Illegal instruction` (exit 132) en amd64. clang refuse avec `-Wvarargs`. [testé]
3. `moyenne(2, 1, 2)` (passe des `int` à une fonction qui lit des `double`) : compile sans un mot ; affiche `2` en amd64, `4.76641e-130` en arm64. [testé]
4. `warn.c` : `printf("%d\n")` → `format '%d' expects a matching 'int' argument` ; `ft_printf("%d\n")` (déclaré, compilé avec `-c`) → aucun diagnostic. [testé, gcc et clang]
5. `printf("%d %d\n", 7)` : `7 0` sous Linux, `7` suivi d'une valeur arbitraire sur macOS. [testé]

**Atelier interactif** : « Le guichet des promotions ». L'étudiant dépose un argument (`char`, `short`, `float`, `long`, `char *`) dans `...` et le voit ressortir promu ; il choisit ensuite le type de `va_arg` et le guichet dit « défini » ou « UB ». À défaut, un tableau à compléter.

**Quiz**
1. *Quel type donner à `va_arg` pour récupérer un argument passé comme `char` ?* `int`.
2. *`ft_printf("%s", 42)` compile sans warning. Pourquoi ?* Le compilateur ne sait pas que `ft_printf` lit un format.
3. *`printf("%d", 3.0)` affiche une valeur différente sur deux machines. Bug de la libc ?* **Non**, UB.
4. *Un `float` passé à une fonction variadique arrive comme quoi ?* Un `double`.

**Défi modification en soutenance** : « Fais en sorte que `%c` affiche aussi le code du caractère entre parenthèses » (oblige à savoir quel type on a lu).

**Ressources** : R4, R6 (6.5.2.2, 7.16.1.1, 7.21.6.1), R7 (conversion, `va_arg`), R16 (signe de `char`).

---

### Concept 4 : Écrire avec `write` et compter : la valeur de retour

**À comprendre**
1. `printf` renvoie « the number of bytes printed », ou une valeur négative en cas d'erreur, avec `errno` [man printf(3)]. Ce sont des **octets** : `%c` de `'\0'` en écrit un et compte 1 [testé].
2. `write(fd, buf, n)` écrit `n` octets ou renvoie -1 (carte libft concept 11). Il n'a pas de tampon : chaque appel est un appel système [man write(2)].
3. L'original **bufferise** : sur un terminal, stdout est vidé à chaque `\n` ; sur un pipe ou un fichier, seulement quand le tampon est plein ou à la fin [man setbuf(3) ; testé]. D'où l'ordre surprenant quand on mélange `printf` et `write`.
4. Le sujet interdit de reproduire ce tampon [sujet]. Conséquence observable : quand stdout est fermé, l'original bufferisé renvoie 3 pour `"abc"` (l'erreur arrive plus tard, au `fflush`) ; l'original **non** bufferisé renvoie -1 tout de suite [testé]. Un `ft_printf` à base de `write` correspond au second cas.
5. Ce que doit renvoyer `ft_printf` si un `write` échoue : le sujet ne le dit pas. Le man (5.10, Ubuntu 22.04) dit « If an output error is encountered, a negative value is returned. » ; fsoares (`--strict`) exige -1 [man ; convention de tester].
6. Le retour est un `int` : au-delà de `INT_MAX` octets, `printf` renvoie -1 avec `EOVERFLOW` [man printf(3) ; testé avec `snprintf`].

**Man pages** : `printf(3)` (RETURN VALUE, ERRORS), `write(2)`, `setbuf(3)`.

**Expériences**
1. `ordre.c` (`printf` et `write` alternés) lancé dans un terminal, puis `| cat`, puis avec `stdbuf -o0` : trois ordres différents (voir 2.3). Prédire avant. [testé]
2. `ferme.c` : `./t >&-` → `printf -> 3`, `fflush -> -1 (Bad file descriptor)`, `write -> -1`. `./t nobuf >&-` → `printf -> -1`. Même chose avec `>/dev/full` (`No space left on device`). [testé, amd64 et macOS]
3. `ret.c | od -c` : repérer l'octet `\0` écrit par `%c`. [testé]
4. `debord.c` : `snprintf(NULL, 0, "%*d", largeur, 1)` avec une largeur `INT_MAX` passée **par une variable** (gcc refuse le littéral, `-Wformat-truncation`) → 2147483647 ; un caractère de plus → -1 (`Value too large for defined data type`). Sur macOS : -1 dès `INT_MAX`. [testé]

**Atelier interactif** : « Deux sorties ». Deux colonnes : le tampon de stdio et l'écran. L'étudiant exécute pas à pas `printf("A")`, `write(1, "B", 1)`, `printf("C\n")` et choisit le mode (terminal, pipe) : il voit où chaque lettre attend. À défaut, l'expérience 1 en étapes.

**Quiz**
1. *`printf("%c", 0)` renvoie ?* **1**.
2. *Pourquoi `printf("abc")` peut-il renvoyer 3 alors que rien n'a été écrit ?* Le texte est dans le tampon ; l'erreur n'apparaîtra qu'au vidage.
3. *Dans un pipe, `printf("1 "); write(1, "2 ", 2);` affiche ?* `2 1 ` (le `printf` sort à la fin).
4. *Un `ft_printf` qui écrit caractère par caractère avec `write` doit-il appeler `fflush` ?* **Non** : il n'a pas de tampon stdio.

**Défi modification en soutenance** : « Fais renvoyer -1 à `ft_printf` dès qu'un `write` échoue, sans rien écrire de plus » ou « Ajoute un compteur global de caractères écrits depuis le début du programme » (interdit par la Norme : savoir dire pourquoi, et proposer autre chose).

**Ressources** : R3, R5, R2 (le `setbuf(stdout, NULL)` de Tripouille), R14 (fsoares strict), R16 (`write`).

---

### Concept 5 : Bases et représentation : `%d %i %u %x %X`

**À comprendre**
1. Un nombre n'a pas « une » écriture : la même valeur s'écrit en base 10, 16, 2. Les chiffres hexadécimaux vont de `0` à `f` (`%x`) ou `F` (`%X`) [man printf(3) ; codequoi binaire].
2. Un `int` est une suite de 32 bits ; un `unsigned int` lit **les mêmes bits** sans signe. En complément à deux, -1 a tous ses bits à 1 : `%u` donne `4294967295`, `%x` donne `ffffffff` [testé ; codequoi binaire].
3. `%x` et `%X` prennent un `unsigned int` : un `int` négatif passé à `%x` est lu comme un non signé, d'où `80000000` pour `INT_MIN`. Le standard ne garantit cet échange signé/non signé que si la valeur tient dans les deux types ; en pratique toutes les plateformes mesurées le font [N1570 7.16.1.1 ; testé].
4. `%d` et `%i` sont identiques dans `printf` [man printf(3)] ; ils diffèrent dans `scanf` seulement.
5. `INT_MIN` n'a pas d'opposé dans un `int` (carte libft concept 10) : `%d` de `INT_MIN` doit afficher `-2147483648` (11 caractères) [testé].
6. `%x` de 0 affiche `0`, pas une chaîne vide [testé]. Un `char` négatif passé à `%x` donne `ffffffff` sur x86_64 (promotion avec signe) [testé].

**Man pages** : `printf(3)` (conversions `d, i` et `o, u, x, X`), `ascii(7)` (repérer `0`-`9`, `a`-`f`, `A`-`F`).

**Expériences**
1. Dans le shell : `printf '%x %X %u\n' 255 255 42` → `ff FF 42` ; `printf '%d\n' 0x2a` → `42`. Le shell a son propre `printf` qui suit les mêmes conversions (même sortie en bash, `bash --posix` et dash). [testé]
2. `ret.c` : `%u` de -1 → `4294967295` ; `%u` de `INT_MIN` → `2147483648` ; `%x` de -1 → `ffffffff` ; `%x` de `INT_MIN` → `80000000` ; `%X` de 255 → `FF` ; `%x` de 0 → `0`. [testé]
3. `ub.c` : `%x` de `(char)-1` → `ffffffff` en amd64, `ff` en arm64 ; `(unsigned char)-1` → `ff` partout. [testé]
4. Sur papier : écrire 255, 256 et 4096 en base 16, puis vérifier avec `printf '%x\n'`. [déduit]

**Atelier interactif** : « Les 32 interrupteurs ». 32 bits cliquables, avec en face la lecture `%d`, `%u`, `%x` et `%X` de la même suite de bits. Défis : obtenir `-1`, `INT_MIN`, `ffffffff`. Ne montre **pas** de méthode de conversion, seulement les lectures.

**Quiz**
1. *`printf("%u", -1)` ?* `4294967295`.
2. *`printf("%x", INT_MIN)` ?* `80000000`.
3. *`printf("%i", 052)` ?* `42` : `052` est un littéral octal du code source.
4. *Combien de caractères pour `%x` de -1 ?* **8**.

**Défi modification en soutenance** : « Ajoute `%o` (octal) » ou « Ajoute `%b` (binaire) ». Bonne mesure de la part de code partagée entre les bases.

**Ressources** : R3, R11 (codequoi binaire), R6 (7.16.1.1), R16 (complément à deux, signe de `char`).

---

### Concept 6 : `%p`, `%s` et `NULL` : ce qui dépend de la libc

**À comprendre**
1. `%p` attend un `void *` et l'écrit en hexadécimal avec `0x` (« as if by %#x or %#lx ») [man printf(3)]. Une adresse fait 64 bits : `(void *)-1` donne `0xffffffffffffffff` (18 caractères), ce qui ne tient pas dans un `unsigned int` [testé].
2. `%p` de `NULL` : glibc écrit `(nil)`, macOS `0x0`. Le standard dit que la forme est « implementation-defined » ; la règle « as if by %#x » du man donnerait `0`. Aucune des trois formes n'est « la vraie » ; la référence est la machine de correction, x86_64 Linux au cluster [man ; N1570 7.21.6.1 ; testé].
3. `%s` de `NULL` est un **UB** pour le standard. glibc et macOS écrivent `(null)` (6 caractères), mais divergent avec une précision : `%.3s` → rien (glibc), `(nu` (macOS) [testé]. Les compilateurs remplacent `printf("%s\n", s)` par `puts(s)`, qui plante sur `NULL` : `(null)` n'est donc même pas garanti avec la glibc [testé].
4. Les testers attendent la sortie de la machine (`(null)`, `(nil)` sous Linux) ; la fiche demande de tester « un pointeur NULL » [lu ; fiche]. C'est une **convention** fondée sur une extension, à savoir expliquer.
5. `%p` avec un `int` (tests de Tripouille) est un UB : `-1` donne `0xffffffff` sous Linux et `0xffffffffffffffff` sur macOS [testé].
6. `%s` d'une chaîne vide écrit 0 caractère, retour 0 [testé].

**Man pages** : `printf(3)` (conversions `s` et `p`).

**Expériences**
1. `ret.c` : `%p` de `NULL` → `(nil)` (retour 5) en amd64, `0x0` (retour 3) sur macOS ; `%p` de `(void *)1` → `0x1`. [testé]
2. `snull.c 1`, `2`, `3` : `[(null)]`, `[]`, `[(null)]` sous Linux ; `[(null)]`, `[(nu]`, `[(null)]` sur macOS. [testé]
3. `puts.c` compilé avec gcc, même en `-O0` : `Segmentation fault`, et `objdump -d` montre un appel à `puts`. Avec clang `-O0` : `(null)`. [testé]
4. `pint.c` : `%p` de `-1`, `INT_MIN`, `LONG_MIN` sous Linux puis macOS (voir 2.3). [testé]
5. `printf("%#lx\n", (unsigned long)p)` et `printf("%p\n", p)` pour `p = (void *)0x2a` : `0x2a` deux fois. Pour `NULL` : `0` contre `(nil)`. [testé, `quiz.c`]

**Atelier interactif** : pas utile ; un tableau « plateforme × cas » à remplir par prédiction (glibc, macOS, standard) fait mieux le travail.

**Quiz**
1. *`printf("%p", NULL)` au cluster ?* `(nil)`.
2. *Le standard C impose-t-il `(null)` pour `%s` de `NULL` ?* **Non**, c'est un comportement indéfini ; `(null)` est une extension.
3. *Pourquoi `printf("%s\n", NULL)` peut-il planter avec gcc ?* Il est compilé en `puts(NULL)`.
4. *Combien de caractères pour `%p` de `(void *)255` ?* **4** (`0xff`).

**Défi modification en soutenance** : « Fais afficher `[vide]` pour `%s` de `NULL` » ou « Fais afficher `%p` avec 16 chiffres, zéros compris ».

**Ressources** : R3, R6 (7.21.6.1), R7 (fprintf), R2 (tests `s` et `p`), R14 (fsoares).

---

### Concept 7 : `libftprintf.a`, la libft et le Makefile

**À comprendre**
1. Une archive `.a` est une collection de `.o` ; l'éditeur de liens ne prend dans une archive que les `.o` qui résolvent des symboles **déjà demandés**, dans l'ordre de la ligne de commande (carte libft concept 3) [testé].
2. Si le code de `libftprintf.a` appelle des fonctions de la libft, elles doivent être **dans** `libftprintf.a` : le correcteur et les testers lient seulement `-lftprintf` (Makefile de Tripouille : `-L.. -lftprintf`) [lu ; testé sur bibliothèques factices].
3. Une archive placée **dans** une autre archive n'est pas lue par l'éditeur de liens : elle devient un simple membre [testé]. `ar rcs` sur une archive existante y **ajoute** des membres [man ar(1) ; testé].
4. Chapitre II : la libft doit être copiée dans un dossier `libft` avec son Makefile, et le Makefile du projet doit appeler ce Makefile, puis compiler le projet [sujet].
5. Pas de relink : un deuxième `make` ne doit rien refaire, y compris dans `libft/` [sujet ; carte libft concept 3].
6. Règle `bonus` : Tripouille fait `make bonus` puis lie `libftprintf.a`. La règle doit donc produire le **même** nom d'archive, avec le bonus dedans, sans relink si on la relance [lu ; déduit].

**Man pages** : `ar(1)`, `nm(1)`, `make(1)`.

**Expériences** (bibliothèques **factices** `liba.a` = `double_it`, `libb.a` = `quadruple` qui appelle `double_it`) :
1. `cc main.c -L. -lb` → `undefined reference to 'double_it'` ; `cc main.c -L. -lb -la` → `40`. [testé]
2. `ar rcs libnid.a b.o liba.a ; ar t libnid.a` → `b.o`, `liba.a` ; le lien échoue comme en 1. [testé]
3. `ar rcs libtout.a a.o b.o` puis `nm libtout.a` : `T double_it`, `U double_it` (dans `b.o`), `T quadruple` ; le lien avec `-ltout` seul marche. [testé]
4. Sur son propre dépôt : `make && make` (rien à refaire), `make bonus && make bonus`, puis `ar t libftprintf.a` pour vérifier que les `.o` attendus y sont. [à faire par l'étudiant]

**Atelier interactif** : « Le linker et ses sacs ». Des sacs (archives) contenant des cartes (`.o`) avec leurs symboles définis et demandés ; l'étudiant les met dans l'ordre de la ligne de commande et voit quelles cartes sont prises. À défaut, les expériences 1 à 3 en étapes.

**Quiz**
1. *Le correcteur compile `cc main.c libftprintf.a` et obtient `undefined reference to 'ft_strlen'`. Pourquoi ?* Les `.o` de la libft ne sont pas dans `libftprintf.a`.
2. *Peut-on mettre `libft.a` dans `libftprintf.a` avec `ar` ?* Ça crée un membre, pas un ajout de ses `.o` : le lien échoue.
3. *`make bonus` deux fois de suite relance `ar`. Problème ?* **Oui**, relink.
4. *Où doit se trouver `libftprintf.a` ?* À la racine du dépôt.

**Défi modification en soutenance** : « Ajoute une fonction `ft_putnbr_base` à ta libft et utilise-la dans `ft_printf` » : vérifier que la recompilation passe par le Makefile de `libft/` sans relink.

**Ressources** : R16 (libft concept 3, CMU Linking R15 de libft), `ar(1)`, R2 (Makefile de Tripouille).

---

### Concept 8 : Bonus 1 : largeur, `-`, `0` et `.`

**À comprendre**
1. Une conversion complète s'écrit `%[flags][largeur][.précision]conversion` [man printf(3)]. Le bonus demande `-`, `0`, `.` et la largeur « under all conversions » [sujet].
2. **Largeur** = nombre **minimum** de caractères ; on complète par des espaces à gauche, ou à droite avec `-` [man]. `%5d` de 42 → `   42`, `%-5d` → `42   ` [testé].
3. **`0`** : complète avec des zéros, **après** le signe (`%05d` de -42 → `-0042`). Ignoré avec `-` et avec une précision sur un entier [man ; testé].
4. **Précision** sur un entier = nombre minimum de **chiffres** (`%.5d` de -42 → `-00042`) ; sur `%s` = nombre **maximum** de caractères (`%.2s` de `hello` → `he`) [man ; testé].
5. Cas limite : `%.0d` de 0 et `%.d` de 0 n'écrivent **rien** ; `%5.0d` de 0 écrit 5 espaces [man : « When 0 is printed with an explicit precision 0, the output is empty » ; testé].
6. Hors définition : `0` avec `%s`, `%c`, `%p` ; précision avec `%c` et `%p` ; largeur sur `%%`. glibc et macOS divergent sur `%5%` [man ; testé]. Le sujet dit « under all conversions » : savoir dire où le comportement de l'original est défini [déduit].
7. `%-d` avec `INT_MIN` est cité par la fiche [fiche].

**Man pages** : `printf(3)` (« Flag characters », « Field width », « Precision »).

**Expériences**
1. `flags.c` : prédire puis lancer les lignes `%5d`, `%-5d`, `%05d`, `%05d` de -42, `%-05d`, `%.5d`, `%8.5d`, `%08.5d`, `%.0d` de 0, `%5.0d` de 0 (sorties en 2.3). [testé ; compilé avec `-Wno-format` parce que `-Wformat` refuse `%-05d` et `%08.5d`, ce qui est déjà une information]
2. Même programme sur `%.2s`, `%.s`, `%7.2s`, `%-7s`, `%5c`, `%-5c`, `%3c` de `'\0'`, `%20p`, `%-20p`, `%5p` de `NULL`. [testé]
3. Comparer `flags.c` en glibc et sur macOS : seules les lignes `%5%`, `%-5%` et `%5p` de `NULL` diffèrent. [testé]
4. Vérifier chaque retour (dernière colonne de `flags.c`) : la largeur compte dans le retour. [testé]

**Atelier interactif** : « La boîte de largeur ». L'étudiant règle largeur, précision, `-` et `0` avec des curseurs pour une valeur donnée ; la case montre la sortie de l'original (précalculée au banc) et colore signe, zéros de précision, remplissage. Bonne candidate si le type `atelier` s'élargit.

**Quiz**
1. *`printf("%08.3d", 7)` ?* `     007` (le `0` est ignoré avec une précision).
2. *`printf("%.0d", 0)` renvoie ?* **0**.
3. *`printf("%-05d|", 1)` ?* `1    |`.
4. *`printf("%.3s", "abcdef")` ?* `abc`.

**Défi modification en soutenance** : « Ajoute la largeur `*` lue dans les arguments » (hors sujet, donc bon test d'extensibilité) ou « Fais compléter avec `.` au lieu d'espaces ».

**Ressources** : R3, R7 (fprintf), R8 (POSIX), R2 (catégories `minus`, `0`, `dot`), fiche (bonus).

---

### Concept 9 : Bonus 2 : `#`, `+` et espace

**À comprendre**
1. **`+`** : toujours un signe devant un nombre **signé** (`%+d` de 0 → `+0`) [man ; testé].
2. **Espace** : un espace devant un nombre signé positif (`% d` de 42 → ` 42`) ; `+` l'emporte si les deux sont là (`%+ d` → `+42`) [man : « A + overrides a space if both are used » ; testé].
3. `+` et espace n'agissent pas sur `%u`, `%x` (conversions non signées) : glibc et macOS les ignorent, clang parle d'« undefined behavior » [testé].
4. **`#`** avec `%x`/`%X` : préfixe `0x`/`0X` pour une valeur **non nulle** seulement (`%#x` de 0 → `0`) [man ; testé]. Avec `%d`, `%s`, `%c`, `%p` : « the result is undefined » [man].
5. Interactions avec le bonus 1 : `%#08x` → `0x00002a` (zéros après le préfixe) ; `%#.3x` de 1 → `0x001` ; `% 05d` → ` 0042` ; `%-+5d` → `+7   ` [testé].
6. La fiche note chaque flag séparément puis « n'importe quelle combinaison » [fiche].

**Man pages** : `printf(3)` (« Flag characters »).

**Expériences**
1. `flags.c` : prédire `%+d` de 42 et de 0, `% d` de 42 et de -42, `%+ d`, `% 05d`, `%+.3d` de 7 (sorties en 2.3). [testé]
2. `%#x` de 42, 0 ; `%#X` ; `%#.3x` de 1 ; `%#08x` ; `%#-8x`. [testé]
3. `%+u`, `% u` : `42` ; puis compiler la même ligne sans `-Wno-format` : `'+' flag used with '%u'` (gcc). [testé]

**Atelier interactif** : même boîte que le concept 8, avec trois interrupteurs `#`, `+`, espace.

**Quiz**
1. *`printf("%#x", 0)` ?* `0`.
2. *`printf("% +d", 5)` ?* `+5`.
3. *`printf("%+u", 5)` ?* `5` (sur glibc et macOS).
4. *`printf("%#06x", 255)` ?* `0x00ff`.

**Défi modification en soutenance** : « Fais que `#` ajoute aussi `0b` devant `%b` » (si `%b` existe) ou « Ajoute le flag `'` qui groupe les milliers ».

**Ressources** : R3, R6 (7.21.6.1), R2 (catégories `sharp`, `space`, `+`), fiche (bonus).

---

## 5. Incertitudes et points à vérifier

1. **Feuille de correction actuelle** : la seule copie publique est une capture de mars 2023 (42 Lausanne, en français). La fiche v12.1 peut avoir ajouté la modification en soutenance, le contrôle du README, un contrôle du Makefile. **À vérifier sur l'intra.**
2. **`cc` au cluster** : gcc ou clang ? Les diagnostics diffèrent (`%05.2d`, `printf("")` refusés par gcc seulement ; gcc pose un piège à l'exécution pour `va_arg(ap, char)`, clang non ; gcc remplace `printf("%s\n", s)` par `puts` dès `-O0`, clang seulement en `-O2`). Les pages doivent renvoyer à `cc --version`.
3. **Émulation** : les résultats amd64 viennent de Rosetta, pas d'un vrai x86_64. Les points qui dépendent des registres (valeurs des UB `%d` de `3.0`, argument manquant, `moyenne(2, 1, 2)` qui rend `2`) peuvent différer sur un poste du cluster. Ils sont donnés comme des exemples d'UB, jamais comme des valeurs à retenir.
4. **« Do not implement the buffer management »** : un tampon interne vidé avant la fin de chaque appel est-il accepté ? Le sujet ne le dit pas, et je n'ai pas de fiche récente. **Tranché par l'auteur (2026-10-27) : laisser ouvert.** La page explique le tampon de l'original et la phrase du sujet, et dit que l'interprétation d'un tampon interne se discute en soutenance, sans trancher.
5. **Retour de `ft_printf` quand `write` échoue** : -1 est la convention de fsoares et la lecture naturelle du man (5.10 : « If an output error is encountered, a negative value is returned. »). Le sujet ne dit rien, et le `printf` bufferisé renvoie 3 dans le même cas. À présenter comme un choix à justifier.
6. **`%p` avec un `int`** (Tripouille `p` 1 à 8, `minus` 20 à 28) : le résultat attendu repose sur un UB ; il est le même sous Linux amd64 et arm64, différent sur macOS. Un étudiant qui passe sur Mac et échoue au cluster (ou l'inverse) n'a pas forcément tort. À vérifier : ce que donne le test au cluster avec la version de clang++ du poste.
7. **Tripouille sur Linux et `NULL` en C++** : ses tests passent `NULL` (en C++ : `__null`, un entier de la taille d'un pointeur) à `%s` et `%p` ; non mesuré dans son harnais. Je n'ai pas lancé Tripouille (il faudrait un `ft_printf`, ce que cette carte n'écrit pas).
8. **Réponses des quiz** : toutes passées sur l'original (`quiz.c`, amd64), y compris `%08.3d`, `%#06x`, `%.0d` de 0. Les quiz qui portent sur `ft_printf` lui-même (« doit renvoyer… ») restent des conventions, pas des mesures.
9. **Ressources non lues en entier** : GNU libc manual (R9), cacharle/ft_printf_test, alelievr/printf-unit-test, page Apple arm64 (illisible). L'article codequoi sur les variadiques n'a pas été trouvé (404 sur l'URL supposée).
10. **Man pages au banc** : Ubuntu 22.04 a man-pages 5.10 et l'image n'installe pas les pages ; les citations viennent de man7.org (6.19). Les passages cités (RETURN VALUE, flags, `stdarg` sur `ap` indéfini) existaient déjà en 5.10 d'après mes souvenirs [à vérifier au banc avec `manpages-dev`]. **Vérifié pour RETURN VALUE (2026-10-30, `apt-get download manpages-dev`, paquet 5.10-1ubuntu1) : la phrase d'erreur diffère.** 5.10 : « If an output error is encountered, a negative value is returned. » ; 6.x (man7.org) : « On error, a negative value is returned ». Les pages citent la 5.10, celle du cluster.
11. **Exemple de `stdarg(3)`** : c'est un petit parcours de format avec un choix selon le caractère. **Tranché par l'auteur (2026-10-27) :** les pages renvoient à `man 3 stdarg` pour `va_start`, `va_arg`, `va_end` et `va_copy`, mais ne désignent jamais la section EXAMPLES, qui est le squelette du sujet.
12. **Carte libft, point levé** : `char` est bien **signé sur macOS arm64** (`char c = 200` → `-56`) et `va_list` y est un `char *` [testé ici, Apple clang 17]. Le point 5 et le point 13 (« Signe de `char` ») de la carte libft peuvent passer de [non testé] à [testé].
13. **Errata trouvés en écrivant les pages** (le texte des sections 2 et 4 n'a pas été réécrit, sauf mention) :
    - **Citation de `man 3 printf`, RETURN VALUE** : la page cite la 5.10 du cluster (« If an output error is encountered, a negative value is returned. »), pas la formulation 6.x de man7.org (voir 10).
    - **`printf("%s\n", NULL)` en `-O2`** : gcc le refuse sous `-Werror=format-overflow` au lieu de planter ; la démonstration du plantage passe par un pointeur non constant ou par `-O0`.
    - **`%b`** : rejeté par gcc 11 (`-Wformat`) ; ce n'est pas une conversion de `printf` de ce banc.
    - **`+` et espace sur une conversion non signée** (`%+u`, `% x`) : indéfini par omission (C11 4p2, le standard ne les liste que pour les conversions signées), pas interdit ; les pages ne donnent aucune valeur.
    - **Flag `'`** : sans effet dans la locale C, donc pas de comportement à décrire sans `setlocale`.
    - **`0` avec une précision** (`%05.2d`) : refusé par gcc sous `-Werror`, accepté par clang 14 (voir 2).

---

## Annexe A : programmes du banc

Ils **appellent** `printf`, `snprintf`, `dprintf`, `write`, ou utilisent `va_*` dans des fonctions qui ne sont pas des printf. Aucun ne parcourt un format ni ne convertit un nombre à la main.

Lancement : `./run.sh amd64|arm64|both '<commande>'` (Docker), et directement `cc` sur l'hôte pour macOS. Options par fichier :
- `-Wall -Wextra -Werror` partout ;
- `-Wno-format` en plus pour `ret.c`, `flags.c`, `ub.c`, `pint.c` : ces programmes contiennent volontairement des formats que `-Wformat` refuse (voir `warn.c`) ;
- `-Wno-format-security` pour `snull.c` (cas `printf(nul)`) ;
- `warn.c` est compilé seul avec `-DCAS=1` … `-DCAS=25` et `-c` par `warn.sh`, avec gcc puis clang ;
- `vachar.c` avec `-DTYPE=char`, `short`, `float`, une fois avec `-Werror`, une fois sans ;
- `promo.c` une fois avec `-DPIEGE` ;
- `ferme.c` : `./t`, `./t >&-`, `./t >/dev/full`, puis les mêmes avec un argument (`nobuf`) ;
- `ordre.c` : `script -qc ./t /dev/null` (terminal), `./t | cat`, `./t > f`, `stdbuf -o0 ./t | cat` ;
- `snull.c` prend le numéro du cas en argument ; `puts.c` compilé avec gcc et clang, `-O0` et `-O2`, puis `objdump -d` ;
- `quiz.c` (`-Wno-format`) : réponses des quiz ;
- `signe.c` : macOS seulement ;
- `lib/` : bibliothèques factices, commandes en concept 7.

### `run.sh`

```sh
#!/bin/bash
# usage: ./run.sh amd64|arm64|both 'commande'
d=$(cd "$(dirname "$0")" && pwd)
a() { echo "== amd64"; docker run --rm --platform linux/amd64 -v "$d":/w -w /w horizon-docs-verif-libft:22.04-amd64 bash -c "$1"; }
b() { echo "== arm64"; docker run --rm -v "$d":/w -w /w horizon-libft-verif:22.04 bash -c "$1"; }
case "$1" in amd64) a "$2";; arm64) b "$2";; *) a "$2"; b "$2";; esac
```

### `ret.c`

```c
/* Valeur de retour de printf pour chaque conversion du sujet.
   La sortie de printf va sur stdout, le retour sur stderr. */
#include <stdio.h>
#include <limits.h>
#include <unistd.h>
#define R(...) do { int r = printf(__VA_ARGS__); fflush(stdout); dprintf(2, "  <- %d\n", r); } while (0)
int main(void)
{
	char *nul = NULL;
	void *pnul = NULL;
	int x = 42;

	R("abc");
	R("%c", 'A');
	R("%c", '\0');
	R("%c", 256 + 'A');
	R("%s", "");
	R("%s", nul);
	R("%p", pnul);
	R("%p", (void *)1);
	R("%p", (void *)-1);
	R("%p", (void *)&x == NULL ? NULL : (void *)0x7ffc1234abcd);
	R("%d", INT_MIN);
	R("%i", INT_MAX);
	R("%i", 052);
	R("%u", -1);
	R("%u", INT_MIN);
	R("%x", -1);
	R("%X", 255);
	R("%x", INT_MIN);
	R("%x", 0);
	R("%%");
	R("%d%%%s", 1, "z");
	R("");
	return 0;
}
```

### `warn.c`

```c
/* Chaque cas est compilé seul : cc -Wall -Wextra -Werror -DCAS=n -c warn.c */
#include <stdio.h>
int ft_printf(const char *, ...);
int main(int argc, char **argv)
{
	char *s = argv[0];
	(void)argc; (void)s;
#if CAS == 1
	printf("%d\n");
#elif CAS == 2
	printf("%d\n", "texte");
#elif CAS == 3
	printf("%s\n", 42);
#elif CAS == 4
	printf("abc%");
#elif CAS == 5
	printf("%k\n", 1);
#elif CAS == 6
	printf(s);
#elif CAS == 7
	printf("%d %d\n", 1, 2, 3);
#elif CAS == 8
	printf("%-05d\n", 1);
#elif CAS == 9
	printf("%+u\n", 1u);
#elif CAS == 10
	printf("%#d\n", 1);
#elif CAS == 11
	printf("% +d\n", 1);
#elif CAS == 12
	printf("%.3c\n", 'a');
#elif CAS == 13
	printf("%05s\n", "a");
#elif CAS == 14
	printf("%05.2d\n", 1);
#elif CAS == 15
	printf("%s\n", NULL);
#elif CAS == 16
	printf("%p\n", 42);
#elif CAS == 17
	printf("%x\n", 3.0);
#elif CAS == 18
	printf("");
#elif CAS == 19
	ft_printf("%d\n");
#elif CAS == 20
	ft_printf("%s\n", 42);
#elif CAS == 21
	printf("%#p\n", (void *)s);
#elif CAS == 22
	printf("%x\n", -1);
#elif CAS == 23
	printf("%d\n", 3000000000u);
#elif CAS == 24
	printf("%05p\n", (void *)s);
#elif CAS == 25
	printf("%c\n", "a");
#endif
	return 0;
}
```

### `warn.sh`

```sh
for c in $(seq 1 25); do
  printf 'CAS %s: ' $c; sed -n "/CAS == $c\$/{n;p}" warn.c | tr -d '\t'
  for k in gcc clang; do
    o=$($k -Wall -Wextra -Werror -DCAS=$c -c warn.c -o /tmp/w.o 2>&1 | grep -E 'error|warning' | sed 's/^warn.c:[0-9]*:[0-9]*: //' | head -2 | tr '\n' '|')
    echo "   $k: ${o:-OK (aucun diagnostic)}"
  done
done
```

### `ferme.c`

```c
/* Que renvoient printf et write quand la sortie est fermée ou pleine ?
   Lancer : ./t ; ./t >&- ; ./t >/dev/full ; ./t nobuf >&- ; ./t nobuf >/dev/full */
#include <stdio.h>
#include <string.h>
#include <errno.h>
#include <unistd.h>
int main(int argc, char **argv)
{
	int r;

	(void)argv;
	if (argc > 1)
		setvbuf(stdout, NULL, _IONBF, 0);
	errno = 0;
	r = printf("abc");
	dprintf(2, "printf -> %d (errno: %s)\n", r, strerror(errno));
	errno = 0;
	r = fflush(stdout);
	dprintf(2, "fflush -> %d (errno: %s)\n", r, strerror(errno));
	errno = 0;
	r = write(1, "abc", 3);
	dprintf(2, "write  -> %d (errno: %s)\n", r, strerror(errno));
	return 0;
}
```

### `ordre.c`

```c
/* printf (bufferisé par stdio) et write (direct) mélangés. */
#include <stdio.h>
#include <unistd.h>
int main(void)
{
	printf("1-printf ");
	write(1, "2-write ", 8);
	printf("3-printf\n");
	write(1, "4-write\n", 8);
	printf("5-printf ");
	write(1, "6-write\n", 8);
	return 0;
}
```

### `promo.c`

```c
/* Promotions des arguments par défaut : ce qui arrive dans « ... ».
   somme_int lit n int, moyenne lit n double. Rien à voir avec printf. */
#include <stdarg.h>
#include <stdio.h>
static long	somme_int(int n, ...)
{
	va_list	ap;
	long	total;

	total = 0;
	va_start(ap, n);
	while (n-- > 0)
		total += va_arg(ap, int);
	va_end(ap);
	return (total);
}

static double	moyenne(int n, ...)
{
	va_list	ap;
	double	total;
	int		i;

	total = 0;
	i = 0;
	va_start(ap, n);
	while (i++ < n)
		total += va_arg(ap, double);
	va_end(ap);
	return (total / n);
}

int	main(void)
{
	char			c = -3;
	unsigned char	uc = 200;
	short			sh = -1000;
	float			f = 1.5f;

	printf("sizeof('a') = %zu, sizeof(c) = %zu\n", sizeof('a'), sizeof(c));
	printf("somme_int(c, uc, sh, 'A') = %ld\n", somme_int(4, c, uc, sh, 'A'));
	printf("moyenne(f, 2.5f) = %g\n", moyenne(2, f, 2.5f));
#ifdef PIEGE
	printf("moyenne(1, 2) = %g\n", moyenne(2, 1, 2));
#endif
	return (0);
}
```

### `vachar.c`

```c
/* va_arg avec un type qui ne survit pas à la promotion. */
#include <stdarg.h>
#include <stdio.h>
static int	premier(int n, ...)
{
	va_list	ap;
	int		r;

	va_start(ap, n);
	r = va_arg(ap, TYPE);
	va_end(ap);
	return (r);
}

int	main(void)
{
	printf("%d\n", premier(1, 'A'));
	return (0);
}
```

### `valist.c`

```c
/* Passer un va_list à une autre fonction : par valeur ou par adresse.
   lire_un() consomme un int de la liste qu'on lui donne. */
#include <stdarg.h>
#include <stdio.h>
static int	lire_un(va_list ap)
{
	return (va_arg(ap, int));
}

static int	lire_un_p(va_list *ap)
{
	return (va_arg(*ap, int));
}

static void	par_valeur(int n, ...)
{
	va_list	ap;
	int		a;
	int		b;

	va_start(ap, n);
	a = lire_un(ap);
	b = lire_un(ap);
	printf("par valeur  : %d puis %d\n", a, b);
	va_end(ap);
}

static void	par_adresse(int n, ...)
{
	va_list	ap;
	int		a;
	int		b;

	va_start(ap, n);
	a = lire_un_p(&ap);
	b = lire_un_p(&ap);
	printf("par adresse : %d puis %d\n", a, b);
	va_end(ap);
}

static void	deux_passes(int n, ...)
{
	va_list	ap;
	va_list	copie;
	int		i;

	va_start(ap, n);
	va_copy(copie, ap);
	i = 0;
	while (i++ < n)
		printf("%d ", va_arg(ap, int));
	printf("| ");
	i = 0;
	while (i++ < n)
		printf("%d ", va_arg(copie, int));
	printf("\n");
	va_end(copie);
	va_end(ap);
}

int	main(void)
{
	printf("sizeof(va_list) = %zu\n", sizeof(va_list));
	par_valeur(2, 10, 20);
	par_adresse(2, 10, 20);
	deux_passes(3, 1, 2, 3);
	return (0);
}
```

### `snull.c`

```c
/* NULL passé à %s, et format NULL. Cas choisi par argv[1]. */
#include <stdio.h>
#include <stdlib.h>
int	main(int argc, char **argv)
{
	char	*nul;
	int		r;

	nul = getenv("HORIZON_VARIABLE_ABSENTE");
	if (argc < 2)
		return (1);
	r = -2;
	if (argv[1][0] == '1')
		r = printf("[%s]", nul);
	else if (argv[1][0] == '2')
		r = printf("[%.3s]", nul);
	else if (argv[1][0] == '3')
		r = printf("[%.6s]", nul);
	else if (argv[1][0] == '4')
		r = printf("%s\n", nul);
	else if (argv[1][0] == '5')
		r = printf(nul);
	else if (argv[1][0] == '6')
		r = printf("[%10s]", nul);
	fflush(stdout);
	fprintf(stderr, " <- %d\n", r);
	return (0);
}
```

### `puts.c`

```c
/* printf("%s\n", s) dont on ignore le retour, avec s == NULL. */
#include <stdio.h>
#include <stdlib.h>
int	main(void)
{
	char	*nul;

	nul = getenv("HORIZON_VARIABLE_ABSENTE");
	printf("%s\n", nul);
	return (0);
}
```

### `flags.c`

```c
/* Flags du bonus. Compiler avec -Wno-format : certains cas sont refusés
   par -Wformat (voir warn.c), c'est voulu. */
#include <stdio.h>
#include <limits.h>
#define F(fmt, ...) do { int r = printf("%-12s [" fmt "]", #fmt, __VA_ARGS__); printf(" %d\n", r - 15); } while (0)
int	main(void)
{
	F("%5d", 42);
	F("%-5d", 42);
	F("%05d", 42);
	F("%05d", -42);
	F("%-05d", 42);
	F("%.5d", -42);
	F("%8.5d", 42);
	F("%08.5d", 42);
	F("%.0d", 0);
	F("%5.0d", 0);
	F("%.d", 0);
	F("%.0x", 0);
	F("%+d", 42);
	F("%+d", 0);
	F("% d", 42);
	F("% d", -42);
	F("%+ d", 42);
	F("% 05d", 42);
	F("%+.3d", 7);
	F("%#x", 42);
	F("%#X", 42);
	F("%#x", 0);
	F("%#.3x", 1);
	F("%#08x", 42);
	F("%#-8x|", 42);
	F("%+u", 42u);
	F("% u", 42u);
	F("%5c", 'a');
	F("%-5c|", 'a');
	F("%3c", '\0');
	F("%.2s", "hello");
	F("%.s", "hello");
	F("%7.2s", "hello");
	F("%-7s|", "hi");
	F("%5%", 0);
	F("%-5%|", 0);
	F("%20p", (void *)0x2a);
	F("%-20p|", (void *)0x2a);
	F("%5p", (void *)0);
	F("%.0d", INT_MIN);
	F("%012d", INT_MIN);
	F("%-+5d|", 7);
	F("%*d", 6, 42);
	F("%-*d|", 6, 42);
	return (0);
}
```

### `debord.c`

```c
/* Une sortie de plus de INT_MAX caractères ne tient pas dans le int renvoyé.
   snprintf(NULL, 0, ...) compte sans rien écrire. */
#include <stdio.h>
#include <string.h>
#include <errno.h>
#include <limits.h>
int	main(int argc, char **argv)
{
	int	r;
	int	largeur;

	(void)argv;
	largeur = INT_MAX - argc + 1;
	errno = 0;
	r = snprintf(NULL, 0, "%*d", largeur - 1, 1);
	printf("INT_MAX - 1 caracteres -> %d (errno: %s)\n", r, strerror(errno));
	errno = 0;
	r = snprintf(NULL, 0, "%*d", largeur, 1);
	printf("INT_MAX caracteres     -> %d (errno: %s)\n", r, strerror(errno));
	errno = 0;
	r = snprintf(NULL, 0, "%*d%d", largeur, 1, 2);
	printf("INT_MAX + 1 caracteres -> %d (errno: %s)\n", r, strerror(errno));
	return (0);
}
```

### `ub.c`

```c
/* Mauvais type ou argument manquant : comportement indéfini.
   Compiler avec -Wno-format (sinon -Wformat refuse, c'est le but). */
#include <stdio.h>
int	main(void)
{
	printf("1. %%d avec 3.0         : %d\n", 3.0);
	printf("2. %%d avec (1L<<32)+5  : %d\n", (1L << 32) + 5);
	printf("3. %%s avec 42 : (pas lance, segfault probable)\n");
	printf("4. %%d %%d avec un seul  : %d %d\n", 7);
	printf("5. %%c avec 'A'+256     : %c\n", 'A' + 256);
	printf("6. %%u avec -1          : %u\n", -1);
	printf("7. %%x avec (char)-1    : %x\n", (char)-1);
	printf("8. %%x avec (unsigned char)-1 : %x\n", (unsigned char)-1);
	return (0);
}
```

### `pint.c`

```c
/* %p avec un int ou un long au lieu d'un void * (cas des tests p1-p9 de
   Tripouille) : comportement indéfini. Compiler avec -Wno-format. */
#include <stdio.h>
#include <limits.h>
int	main(void)
{
	printf("[%p] [%p] [%p]\n", -1, 1, 16);
	printf("[%p] [%p]\n", INT_MIN, INT_MAX);
	printf("[%p] [%p]\n", LONG_MIN, LONG_MAX);
	printf("[%p] [%p]\n", 0, 0L);
	return (0);
}
```

### `quiz.c`

```c
/* Réponses des quiz de la carte, vérifiées sur l'original. -Wno-format. */
#include <stdio.h>
int	main(void)
{
	void	*p;
	int		r;

	p = (void *)0x2a;
	printf("[%08.3d] [%-05d|] [%.3s] [% +d] [%+u] [%#06x] [%#x]\n", 7, 1, "abcdef", 5, 5u, 255, 0);
	r = printf("%.0d", 0);
	printf("[retour %%.0d de 0 = %d] [%p]\n", r, (void *)255);
	printf("[%#lx] [%p] [%#lx] [%p]\n", (unsigned long)p, p, 0UL, (void *)0);
	printf("[%x %X %u] [%i]\n", 255, 255, 42, 052);
	return (0);
}
```

### `signe.c`

```c
#include <stdio.h>
#include <stdarg.h>
int main(void){char c=(char)200; printf("char 200 -> %d ; va_list is char*: %d\n", c, __builtin_types_compatible_p(va_list, char *));return 0;}
```

### `lib/a.c`

```c
int	double_it(int n)
{
	return (n * 2);
}
```

### `lib/b.c`

```c
int	double_it(int n);

int	quadruple(int n)
{
	return (double_it(double_it(n)));
}
```

### `lib/main.c`

```c
#include <stdio.h>

int	quadruple(int n);

int	main(void)
{
	printf("%d\n", quadruple(10));
	return (0);
}
```

