# libft : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les mécanismes, on fait expérimenter avec les **originaux** de la libc (et la libbsd) ou avec le shell, on ne donne **jamais** la solution ni de code C qui résout une partie du sujet. Les petits programmes des expériences **appellent** `memcpy`, `strlcpy`, `calloc`… pour observer leur comportement : ils ne réécrivent aucune fonction de la libft.
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet v19.3 fourni par l'auteur (version de l'intra).
> - **[fiche]** : lu dans la copie publique de la feuille de correction.
> - **[man]** : lu dans une man page, un standard ou un manuel officiel (lien donné).
> - **[testé]** : exécuté par moi dans le banc Docker décrit ci-dessous. Quand le résultat dépend de l'architecture, je précise l'image (arm64 ou amd64).
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-10-25.
>
> **Banc de test** (à reconstruire tel quel pour vérifier une page) :
>
> ```dockerfile
> FROM ubuntu:22.04
> ENV DEBIAN_FRONTEND=noninteractive
> RUN apt-get update && apt-get install -y --no-install-recommends build-essential valgrind libbsd-dev clang make binutils && rm -rf /var/lib/apt/lists/*
> WORKDIR /w
> ```
>
> Construit deux fois : `docker build -t horizon-libft-verif:22.04 - < Dockerfile` (natif **aarch64**, Mac Apple Silicon) et `docker build --platform linux/amd64 -t horizon-libft-verif:22.04-amd64 - < Dockerfile` (**x86_64**, émulé par Rosetta). Contenu identique dans les deux :
> - `cc` = gcc **11.4.0** (Ubuntu 11.4.0-1ubuntu1~22.04.3), standard par défaut `__STDC_VERSION__ 201710L` (gnu17) ;
> - glibc **2.35** (2.35-0ubuntu3.15) ;
> - valgrind **3.18.1** ; libbsd-dev **0.11.5-1** ; GNU ar (binutils) **2.38** ; GNU Make **4.3** ; clang **14.0.0** (installé, non utilisé pour les résultats).
>
> Pourquoi deux images : sous Linux **arm64, `char` est non signé** ; sous **x86_64 (le cluster), `char` est signé**. `char c = 200; printf("%d", c)` affiche `200` en arm64 et `-56` en amd64 [testé]. Tout ce qui touche au signe d'un `char` doit donc être vérifié en amd64. Limite de l'émulation : une allocation géante (`calloc(INT_MAX, INT_MAX)`) fait planter Rosetta (`rosetta error: could not find free space for allocation`), ce cas n'a été mesuré qu'en arm64.

---

## 1. Sujet

### 1.0 Version de l'intra : 19.3 (PDF fourni par l'auteur) [sujet]

Le PDF fait 19 pages. Titre « Libft – Your very first own library », « Version: 19.3 ». Chapitres :

| Chapitre | Titre | Page |
|---|---|---|
| I | Introduction | 2 |
| II | Common Instructions | 3 |
| III | **AI Instructions** | 5 |
| IV | Mandatory part (IV.1 Technical considerations, IV.2 Part 1 - Libc functions, IV.3 Part 2 - Additional functions, **IV.4 Part 3 - linked list**) | 7 |
| V | **Readme Requirements** | 17 |
| VI | **Submission and peer-evaluation** (modification du code pendant la soutenance) | 18 |

**Ce qui change par rapport aux copies plus anciennes (à dire en tête de la Vue d'ensemble)** :
- **Les listes chaînées sont dans la partie obligatoire** (IV.4 « Part 3 - linked list »). Le PDF n'a **aucun chapitre Bonus**, et le tableau de rendu ne demande que `NAME, all, clean, fclean, re` (pas de règle `bonus`) [sujet]. Recoupements : la feuille de correction publique (2.1) range encore les `ft_lst*` en « Bonus Part », elle correspond donc à une version antérieure [fiche] ; le tester de Tripouille est passé en « v19.1 » le 2026-01-15 avec le commit « Update Makefile/README for new libft where list functions are mandatory (#60) » (vu avec `gh api`).
- **`ft_lstsize` renvoie `unsigned int`** dans ce PDF (`unsigned int ft_lstsize(t_list *lst);`). Les anciennes versions donnaient `int` [à vérifier sur une copie ancienne : je n'en ai pas ouvert].
- **Règle 1 / 0 des fonctions de classification** (encadré bleu, voir 1.2) et **règle de `calloc` avec 0** (encadré jaune) : absentes des souvenirs habituels des anciennes versions [à vérifier].
- **Chapitre III « AI Instructions »**, **chapitre V « Readme Requirements »**, **chapitre VI « Submission and peer-evaluation »** : mêmes nouveautés de forme que minishell v10, avec des textes différents (détails en 1.5).

### 1.1 Version (copies publiques)

- Je n'ai pas cherché à reconstituer l'historique des numéros de version : la v19.3 est la référence. Les dépôts d'étudiants trouvés par recherche web décrivent tous l'ancienne structure (listes en bonus) et ne sont pas des sources fiables du sujet actuel.
- Le README de Tripouille (v19.1) dit : « Bonus-only targets were removed because list functions are now part of mandatory libft ». C'est la seule trace publique datée (janvier 2026) du passage des listes en obligatoire que j'ai trouvée.

### 1.2 Partie obligatoire (v19.3) [sujet]

**Tableau de rendu** : Program Name `libft.a` ; Files to Submit `Makefile, libft.h, ft_*.c` ; Makefile `NAME, all, clean, fclean, re` ; External Function « Detailed below » ; Libft authorized `n/a` ; Description « Create your own library: a collection of functions that will be a useful tool for your curriculum. »

**IV.1 Technical considerations** (liste exacte) :
- « Declaring global variables is strictly forbidden. »
- Les fonctions auxiliaires doivent être déclarées **`static`** « to restrict their scope to the appropriate file ».
- Tous les fichiers à la **racine** du dépôt.
- « Submitting unused files is not allowed. »
- Chaque `.c` compile avec `-Wall -Wextra -Werror`.
- « You must use the `ar` command to create your library. The use of `libtool` is strictly forbidden. »
- `libft.a` doit être créé à la racine du dépôt.

**IV.2 Part 1 - Libc functions.** Même prototype et même comportement que l'original, « adhering strictly to their definitions in the `man` page », seul le nom change (préfixe `ft_`). Elles ne doivent dépendre d'**aucune fonction externe**, sauf `calloc` et `strdup` qui utilisent `malloc`. Encadrés :
- **`restrict`** : « Some of the function prototypes you need to reimplement use the 'restrict' qualifier. This keyword is part of the C99 standard. Therefore, it is forbidden to include it in your own prototypes and to compile your code with the -std=c99 flag. »
- **Retour 1 / 0** : « For the character classification functions (isalpha, isdigit, isalnum, isascii, isprint), the return value must be: 1 if the character matches the tested class ; 0 if the character does not match. »
- **calloc** : « Depending on your current operating system, the 'calloc' function's behavior may differ from its man page description. You must follow this rule: If nmemb or size is 0, then calloc() returns a unique pointer value that can be successfully passed to free(). »
- **libbsd** : « Some functions that you must reimplement, such as strlcpy, strlcat, and bzero, are not included by default in the GNU C Library (glibc). To test them against the system standard, you may need to include <bsd/string.h> and compile with the -lbsd flag. This behaviour is specific to glibc systems. If you are curious, take the opportunity to explore the differences between glibc and BSD libc. » (voir 2.3 : `bzero` **est** dans la glibc 2.35 [testé]).

Liste (le PDF ne donne que les noms ; prototypes recopiés des man pages, sans `restrict`) [man] :

| Fonction | Prototype de l'original | Man page |
|---|---|---|
| isalpha, isdigit, isalnum, isascii, isprint | `int isalpha(int c);` (idem pour les autres) | `isalpha(3)` |
| strlen | `size_t strlen(const char *s);` | `strlen(3)` |
| memset | `void *memset(void *s, int c, size_t n);` | `memset(3)` |
| bzero | `void bzero(void *s, size_t n);` | `bzero(3)` |
| memcpy | `void *memcpy(void *dest, const void *src, size_t n);` | `memcpy(3)` |
| memmove | `void *memmove(void *dest, const void *src, size_t n);` | `memmove(3)` |
| strlcpy | `size_t strlcpy(char *dst, const char *src, size_t size);` | `strlcpy(3)` |
| strlcat | `size_t strlcat(char *dst, const char *src, size_t size);` | `strlcat(3)` |
| toupper, tolower | `int toupper(int c);` | `toupper(3)` |
| strchr, strrchr | `char *strchr(const char *s, int c);` | `strchr(3)` |
| strncmp | `int strncmp(const char *s1, const char *s2, size_t n);` | `strncmp(3)` |
| memchr | `void *memchr(const void *s, int c, size_t n);` | `memchr(3)` |
| memcmp | `int memcmp(const void *s1, const void *s2, size_t n);` | `memcmp(3)` |
| strnstr | `char *strnstr(const char *big, const char *little, size_t len);` | `strnstr(3)` BSD (absent de la glibc) |
| atoi | `int atoi(const char *nptr);` | `atoi(3)` |
| calloc | `void *calloc(size_t nmemb, size_t size);` | `malloc(3)` |
| strdup | `char *strdup(const char *s);` | `strdup(3)` |

Remarque : le PDF liste 23 fonctions en Part 1 (les 21 de la liste puis `calloc` et `strdup`). Pas de `memccpy`, `strcat`, `strcpy`, `strncpy` ni `strstr` dans cette version [sujet] (le tester de Tripouille garde un vieux fichier `ft_memccpy_test.cpp`, absent de la liste `MANDATORY` de son Makefile, donc jamais lancé par `make m`).

**IV.3 Part 2 - Additional functions.** Encadré : « Some of the functions from Part 1 may be useful for implementing the functions below. » Prototypes **exacts du PDF** (`char const *`, et non `const char *`) :

| Fonction | Prototype (PDF) | Externes | Ce que dit le PDF |
|---|---|---|---|
| ft_substr | `char *ft_substr(char const *s, unsigned int start, size_t len);` | malloc | Sous-chaîne qui commence à l'index `start`, de longueur **maximale** `len`. NULL si l'allocation échoue. |
| ft_strjoin | `char *ft_strjoin(char const *s1, char const *s2);` | malloc | Nouvelle chaîne `s1` + `s2`. |
| ft_strtrim | `char *ft_strtrim(char const *s1, char const *set);` | malloc | Copie de `s1` sans les caractères de `set` au **début et à la fin**. |
| ft_split | `char **ft_split(char const *s, char c);` | malloc, free | Tableau de chaînes découpées par `c`. « NULL if any allocation fails. » Chaque chaîne est allouée séparément, le tableau aussi, et il doit être « NULL terminated ». Libération prévue : `free()` de chaque chaîne, puis du tableau. |
| ft_itoa | `char *ft_itoa(int n);` | malloc | « Negative numbers must be handled. » |
| ft_strmapi | `char *ft_strmapi(char const *s, char (*f)(unsigned int, char));` | malloc | Applique `f(index, caractère)` et stocke les résultats dans une **nouvelle** chaîne. |
| ft_striteri | `void ft_striteri(char *s, void (*f)(unsigned int, char*));` | None | Applique `f(index, adresse du caractère)` : modification **sur place**. |
| ft_putchar_fd | `void ft_putchar_fd(char c, int fd);` | write | |
| ft_putstr_fd | `void ft_putstr_fd(char *s, int fd);` | write | |
| ft_putendl_fd | `void ft_putendl_fd(char *s, int fd);` | write | Suivie d'un newline. |
| ft_putnbr_fd | `void ft_putnbr_fd(int n, int fd);` | write | |

**IV.4 Part 3 - linked list.** Structure à mettre dans `libft.h` :

```c
typedef struct s_list
{
	void			*content;
	struct s_list	*next;
}	t_list;
```

`content` : « Using `void *` allows you to store any type of data » ; `next` : adresse du nœud suivant, `NULL` pour le dernier.

| Fonction | Prototype (PDF) | Externes | Ce que dit le PDF |
|---|---|---|---|
| ft_lstnew | `t_list *ft_lstnew(void *content);` | malloc | `content` initialisé avec le paramètre, `next` à NULL. (Le PDF ne mentionne pas de retour NULL.) |
| ft_lstadd_front | `void ft_lstadd_front(t_list **lst, t_list *new);` | None | Ajoute `new` au début. |
| ft_lstsize | `unsigned int ft_lstsize(t_list *lst);` | None | Nombre de nœuds. |
| ft_lstlast | `t_list *ft_lstlast(t_list *lst);` | None | Dernier nœud. |
| ft_lstadd_back | `void ft_lstadd_back(t_list **lst, t_list *new);` | None | Ajoute `new` à la fin. |
| ft_lstdelone | `void ft_lstdelone(t_list *lst, void (*del)(void *));` | free | Libère le contenu avec `del`, libère le nœud, « does NOT free the next node ». |
| ft_lstclear | `void ft_lstclear(t_list **lst, void (*del)(void *));` | free | Supprime le nœud et **tous ses successeurs**, puis « set the pointer to the list to NULL ». |
| ft_lstiter | `void ft_lstiter(t_list *lst, void (*f)(void *));` | None | Applique `f` au contenu de chaque nœud. |
| ft_lstmap | `t_list *ft_lstmap(t_list *lst, void *(*f)(void *), void (*del)(void *));` | malloc, free | Nouvelle liste faite des résultats de `f` ; `del` sert à supprimer un contenu « if needed ». NULL si l'allocation échoue. |

Incohérences de rédaction du PDF (à signaler aux étudiants pour qu'ils ne se perdent pas) [sujet] :
- `ft_lstadd_front` et `ft_lstadd_back` : le paramètre `new` est décrit comme « The address of a pointer to the node to be added », alors que son type est `t_list *` (l'adresse **du nœud**).
- `ft_lstiter` et `ft_lstmap` : `lst` est décrit comme « The address of a pointer to a node », alors que son type est `t_list *`.

### 1.3 Fonctions externes autorisées (v19.3) [sujet]

Pas de liste globale : la ligne « External Function » renvoie au détail. En pratique :
- Part 1 : **aucune**, sauf `malloc` pour `calloc` et `strdup`.
- Part 2 : `malloc` (substr, strjoin, strtrim, itoa, strmapi), `malloc` + `free` (split), `write` (les quatre `put*_fd`), aucune pour `striteri`.
- Part 3 : `malloc` (lstnew), `free` (lstdelone, lstclear), `malloc` + `free` (lstmap), aucune pour les autres.
- « Libft authorized : n/a ».

Conséquences [déduit] : aucune fonction de la libc (`strlen`, `memcpy`…) dans les fichiers rendus ; `free` n'est **pas** listé pour `substr`, `strjoin`, `strtrim`, `itoa`, `strmapi` ni `lstnew` (une seule allocation, rien à libérer en cas d'échec) ; un helper `static` peut appeler une autre fonction `ft_` de la lib.

### 1.4 Bonus

**Aucun** dans la v19.3 [sujet]. Le chapitre II garde la phrase générique sur la règle `bonus` et les fichiers `_bonus.{c/h}` (« To submit bonuses for your project… »), mais aucun bonus n'est défini pour libft.

### 1.5 Chapitres « nouveaux » (III, V, VI) [sujet]

- **III « AI Instructions »** : contexte « discover the fundamental building blocks » ; « Main message » (build strong foundations without shortcuts, real peer-learning, « The learning journey is more important than the result ») ; **Learner rules** : « You should apply reasoning to your assigned tasks, especially before turning to AI », « **You should not ask for direct answers to the AI** », « You should learn about 42 global approach on AI ». « Phase outcomes » : « Know why and how AI can be dangerous during this phase. » Rappel que l'examen se passe sans IA. Exemple de mauvaise pratique : copier du code qui « looks right », ne pas savoir l'expliquer en peer-evaluation, échouer, puis échouer à l'examen. Différence avec minishell v10 : ici, **pas de** « only use AI-generated content that you fully understand » ; le message est plus fermé (phase de fondations).
- **V « Readme Requirements »** : `README.md` à la racine ; première ligne en italique « *This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]].* » ; sections **Description**, **Instructions**, **Resources** (références + « a description of how AI was used — specifying for which tasks and which parts of the project ») ; ajout propre à libft : « **A detailed description of the library created for this project must also be included.** » Anglais recommandé, ou langue principale du campus.
- Attention [déduit] : « Submitting unused files is not allowed » (IV.1) et « Files to Submit: Makefile, libft.h, ft_*.c » ne citent pas `README.md`, que le chapitre V exige. Les deux coexistent : le README est demandé explicitement.
- **VI « Submission and peer-evaluation »** : tout à la racine du dépôt. « During the evaluation, a brief **modification of the project** may occasionally be requested » (petit changement de comportement, quelques lignes, fonctionnalité facile), faisable en quelques minutes, dans l'environnement de son choix. « While this step may not be applicable to every project, you must be prepared for it **if it is mentioned in the evaluation guidelines**. » La copie publique de la fiche (2.1) ne le mentionne pas [fiche] : on ne sait pas si la fiche actuelle de libft le prévoit [à vérifier].

### 1.6 Règles communes (chapitre II) qui comptent pour libft [sujet]

- Norm, bonus compris ; une erreur de norme = 0.
- « Your functions should not quit unexpectedly (segmentation fault, bus error, double free, etc.) **except for undefined behavior**. » C'est la phrase qui tranche le débat « faut-il protéger contre NULL » (voir 2.3).
- Aucun leak toléré.
- Makefile avec `-Wall -Wextra -Werror`, `cc`, **sans relink** ; règles `$(NAME)`, `all`, `clean`, `fclean`, `re`.
- Tests : non rendus, non notés, mais encouragés ; utilisables pendant la soutenance (les siens et ceux du correcteur).

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Copie publique non officielle : <https://wormav.github.io/42_eval/Cursus/Libft/index.html>. Pas de date ni de version, et elle range les listes en « Bonus Part » : elle **précède la v19.3**. Contenu, paraphrasé [fiche] :

- **Guidelines** : noter seulement le dépôt cloné ; vérifier les alias ; ne pas faire confiance aveuglément aux scripts de test de l'évalué. **Makefile : pas de wildcard, pas de relink inutile, sinon 0** ; vérifier avec `make` et `make --debug`. Segfault ou arrêt inattendu = 0. Leaks vérifiés avec valgrind, `leaks` ou e_fence.
- **Mandatory Part**, par blocs Yes/No :
  - Libc #1 : strlen, memcpy, memset, bzero, memmove, memcmp, memchr.
  - Libc #2 : isalpha, isdigit, isalnum, isascii, isprint.
  - Libc #3 : toupper, tolower, strchr, strrchr.
  - Libc #4 : strlcat, strlcpy, atoi, strnstr, strncmp, calloc, strdup.
  - Additional #1 : substr, strjoin, putchar_fd, putstr_fd, putendl_fd, putnbr_fd.
  - Additional #2 : strmapi, striteri, strtrim, split, itoa.
- **Bonus Part** (dans cette copie) : les neuf `ft_lst*`, comptés seulement si l'obligatoire est excellent.
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Cheat, Crash, Concerning situation, Can't support/explain code.

Conséquence [déduit] : chaque bloc est un Yes/No. **Une seule fonction fausse dans un bloc fait perdre le bloc entier.** Avec la v19.3, les listes sont probablement devenues un bloc obligatoire [à vérifier sur la fiche de l'intra].

### 2.2 Testers publics

| Tester | URL | Ce qu'il teste | Remarques |
|---|---|---|---|
| **libftTester** (Tripouille) | <https://github.com/Tripouille/libftTester> | Un fichier de test par fonction, **listes comprises dans `make m`** depuis la v19.1. Valgrind sous Linux (`make dockerm` pour Docker). **MOK/MKO** : compare la taille réellement allouée (`malloc_usable_size`) à la taille attendue, pour strdup, substr, strtrim, split, calloc, lstnew. | Le plus à jour (commit 2026-06-27, passage aux listes obligatoires le 2026-01-15). Le README dit lui-même que MOK/MKO « shouldn't be tested by moulinette ». Ne vérifie **pas** que `isalpha` renvoie exactement 1 (seulement vrai/faux). |
| **libft-unit-test** (alelievr) | <https://github.com/alelievr/libft-unit-test> | Tests + benchmark contre la libc. Sous Linux, demande `libbsd-dev`, `libncurses-dev` et une règle `so` qui produit `libft.so`. Distingue `[CRASH]`/`[FAIL]` (faux) et `[KO]` (cas extrême hors barème). | Plus maintenu par l'auteur (bot de merge), dernier push 2023-05. Certains tests **attendent un segfault** : `ft_memcpy(NULL, "segfaulter tu dois", 17)` et `ft_memset(NULL, 'a', 12)` sont dans `SANDBOX_IRAISE`, qui classe « no crash » une fonction qui ne plante pas. À l'inverse `ft_memcpy(NULL, NULL, 3)` est dans `SANDBOX_RAISE` : un crash y est compté comme `crash`. |
| **Francinette** (xicodomingues) | <https://github.com/xicodomingues/francinette> | Lance ses propres tests (fsoares) puis Tripouille, war-machine et alelievr. Les tests `ctype` de fsoares balaient **0 à 255 et EOF** et comparent la vérité (`!fn(c) != !ft_fn(c)`) avec la libc. Mode `--strict` : « NULL_CHECK » fait **échouer chaque `malloc`** pour vérifier qu'on renvoie NULL **sans fuite**. | **Archivé** (dernier push 2024-12). Ses copies des autres testers sont antérieures à la v19 : comportement sur les listes obligatoires [à vérifier]. |
| **libft-war-machine** (y3ll0w42, d'après jtoty) | <https://github.com/y3ll0w42/libft-war-machine> | Fichier auteur, norme de `libft.h`, règles et flags du Makefile, compilation, norminette, **fonctions interdites**, puis tests. | Dernier push 2024-07. Cherche encore un fichier `author` (ancienne exigence) : ignorer cette ligne. |

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes qui décrivent un original de la glibc 2.35 ou de la libbsd 0.11.5 (ou `make`, `ar`, `gcc`) sont **[testé]** dans le banc (arm64, et amd64 quand le signe des `char` ou l'architecture compte) ; les programmes sont dans l'annexe A. Les lignes qui portent sur une fonction `ft_*` (substr, split, strtrim, lstadd_back, lstclear, MOK/MKO, « protéger contre NULL ») décrivent ce qu'**attendent les testers**, lu dans leurs fichiers de test, et non un comportement mesuré : il n'existe pas d'original à exécuter.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| `isalpha('a')` | **1024** (glibc) ; `isdigit('5')` = 2048, `isalnum('z')` = 8, `isprint(' ')` = 16384, `isascii(127)` = 1 | La man page dit seulement « nonzero » [man isalpha(3)]. **Le sujet impose 1** : copier le comportement de la glibc serait faux. Aucun tester public ne le vérifie (ils testent vrai/faux), un correcteur peut le faire. |
| `isalpha(EOF)`, `isalpha(200)` | 0 et 0 (locale C) | Le paramètre est un `int` qui doit valoir `EOF` ou une valeur d'`unsigned char`, sinon comportement indéfini [man isalpha(3)]. fsoares teste 0 à 255 et EOF. |
| `isalpha(256 + 'a')` | 0 sur la glibc | Hors domaine, donc UB : ce résultat n'est pas une règle. |
| `toupper(-1)`, `toupper(300)` | -1, 300 (rendus tels quels) | Seules les minuscules changent ; le reste est renvoyé inchangé. |
| `bzero` « absent de la glibc » (encadré du sujet) | **Infirmé** : `bzero` compile avec `<strings.h>` sans `-lbsd`, et `nm -D libc.so.6` montre `bzero@@GLIBC_2.17` (arm64) / `GLIBC_2.2.5` (amd64) | Seuls `strlcpy`, `strlcat`, `strnstr` manquent. `bzero` est marqué LEGACY dans POSIX.1-2001 et retiré en POSIX.1-2008 [man bzero(3)], mais la glibc le fournit toujours. |
| `strlcpy` sans libbsd | `-Werror` : `implicit declaration of function 'strlcpy'; did you mean 'strncpy'?`. Avec `#include <bsd/string.h>` mais sans `-lbsd` : `undefined reference to 'strlcpy'` au lien | Il faut l'en-tête **et** la bibliothèque. Ajoutés dans la glibc **2.38** [man strlcpy(3) HISTORY ; NEWS glibc 2.38] et dans **POSIX.1-2024** ; Ubuntu 22.04 a la 2.35. |
| `cc -lbsd test.c` | `undefined reference to 'strlcpy'` ; `cc test.c -lbsd` marche | L'ordre sur la ligne de commande compte : une bibliothèque statique ou `--as-needed` n'est utilisée que pour les symboles déjà demandés **avant** elle. Même piège avec `-lft`. |
| `strlcpy(d, "coucou", 0)` | Renvoie 6, `d` **intact** | La taille 0 n'écrit rien, pas même `\0`. |
| `strlcpy(d, "coucou", 1)` / `4` | Renvoie 6 ; `d` = `""` / `"cou"` | Retour = longueur de `src`, **toujours** [man ; POSIX]. |
| `strlcat` avec `dst="B"`, src 9 octets, taille 0 / 1 | Renvoie **9** / **10**, `dst` inchangé | Quand la taille est plus petite que `strlen(dst)`, le retour vaut **taille + strlen(src)** : POSIX le décrit comme `strnlen(dst, dstsize) + strlen(src)`. C'est le cas que tout le monde rate. |
| `strlcat` avec `dst="BBBB"`, taille 3 / 6 | Renvoie 12 / 13 ; `dst` = `"BBBB"` / `"BBBBA"` | Tests 3 et 4 de Tripouille, reproduits avec l'original. |
| `strlcat("abc", "def", 5)` | Renvoie 6, `dst` = `"abcd"` | La taille compte le `dst` existant **et** le `\0`. |
| `strnstr(h, "", 0)` | Renvoie `h` | Aiguille vide : renvoie la meule, même avec `len` = 0. |
| `strnstr("aaabcabcd", "cd", 8)` | NULL ; avec 9 on trouve `abcd` à l'index 5 | L'aiguille doit tenir **entièrement** dans les `len` premiers octets. |
| `strchr(s, 't' + 256)` | Trouve le `t` (index 0) | `c` est converti en `char` [man strchr(3)]. Testé par Tripouille (strchr et strrchr). |
| `strchr(s, '\0')` | Pointe sur le `\0` final (index = `strlen(s)`) | Le terminateur fait partie de la chaîne. Testé par Tripouille. |
| `memchr(m, 2 + 256, 3)` | Trouve l'octet 2 | `c` est « interpreted as unsigned char » [man memchr(3)]. |
| `memset(z, 'A' + 256, 3)` | `"AAA"` | Même conversion. |
| `memcmp({-128}, {0}, 1)` et `strncmp("\200", "a", 1)` | **> 0** (amd64 et arm64) | Comparaison en `unsigned char` : 0x80 = 128 > 0. Un code qui compare des `char` donne le signe inverse sur x86_64 (où `char` est signé), et le bon résultat par hasard sur Linux arm64. Tripouille (tests 17-18 de strncmp, test de memcmp) le vérifie. |
| `strncmp("a", "b", 1)` | -1 en amd64, **-64** en arm64 | Seul le **signe** est garanti [man strncmp(3)] : un correcteur qui exige `-1` a tort. |
| `strncmp("abc", "abd", (size_t)-1)` | < 0 | Un `n` énorme s'arrête au premier `\0`. |
| `calloc(0, 0)`, `calloc(0, -5)`, `malloc(0)` | Non NULL (glibc) | Conforme à la règle du sujet. valgrind signale `Argument 'size' of function calloc has a fishy (possibly negative) value: -5`. |
| `calloc(SIZE_MAX, SIZE_MAX)`, `calloc(3, -5)` | NULL ; `errno` = « Cannot allocate memory » pour le premier | `3 × (size_t)-5` déborde aussi `size_t` : dans les deux cas, la multiplication déborde et calloc doit le détecter [man malloc(3)]. Tripouille teste aussi `(-5, 3)`, `(-5, -5)`, `(INT_MIN, INT_MIN)`. |
| `calloc(INT_MAX, INT_MAX)` | NULL (arm64) | Ce n'est **pas** un débordement en 64 bits (≈ 4,6 × 10¹⁸ < `SIZE_MAX`) : c'est l'allocation qui échoue, faute de mémoire. Non mesuré en amd64 (Rosetta plante). |
| Débordement de `size_t` | `(SIZE_MAX/2 + 2) * 2` vaut **2** | Silencieux : une multiplication non vérifiée donne une petite taille, puis on écrit hors du bloc. |
| `calloc(0, (size_t)-5)` écrit en dur | gcc refuse : `argument 2 value '18446744073709551611' exceeds maximum object size … [-Werror=alloc-size-larger-than=]` | Un test « en dur » peut ne pas compiler avec `-Werror` ; passer par une variable. |
| `atoi` : espaces `\t\n\v\f\r`, `+42`, `-42` | 42, 42, -42 | Blancs = ceux de `isspace` [déduit de `strtol(3)`]. |
| `atoi("+-42")`, `"-+42"`, `"--42"`, `"  - 42"`, `"abc42"`, `"\x1b42"`, `""` | 0 partout | **Un seul** signe, collé aux chiffres. Tripouille teste `"-+42"`, `"+-42"`, `"--1"`, `"++1"`. |
| `atoi("42abc")` | 42 | S'arrête au premier non-chiffre. |
| `atoi("2147483648")`, `"-2147483649"`, `"9999999999"`, `"99999999999999999999"` | -2147483648, 2147483647, 1410065407, -1 | Hors limites : **UB selon le standard** (« no checks for overflow or underflow » [man atoi(3)]). La glibc fait `(int)strtol(...)`, d'où ces valeurs ; `LONG_MAX` et `LONG_MIN` écrits en décimal donnent `-1` et `0` [testé, amd64]. **Convention d'un tester** : le libft-unit-test d'alelievr (`src/test_functions.c`, `test_ft_atoi_max_long` / `test_ft_atoi_min_long`, lancé aussi par Francinette) compare `ft_atoi` à l'`atoi` de la machine sur `LONG_MAX` et `LONG_MIN` (KO s'ils diffèrent). Ni le sujet ni le standard n'imposent ces valeurs (UB) : le présenter comme une convention de ce tester. |
| `-INT_MIN` | Donne `-2147483648` ; avec `-fsanitize=undefined` : `runtime error: negation of -2147483648 cannot be represented in type 'int'` | Le piège de `itoa(INT_MIN)` et `putnbr_fd(INT_MIN)`, testés par Tripouille. En `long`, `-(long)INT_MIN` vaut bien `2147483648`. |
| `memcpy` avec chevauchement (`dst = src + 2`, 5 octets ; et 200 octets décalés de ±1) | **Même résultat que `memmove`** sur la glibc 2.35, arm64 et amd64 émulé. valgrind : `Source and destination overlap in memcpy(...)` | Comparer son `ft_memcpy` à `memcpy` sur un chevauchement ne prouve rien : c'est un UB [man memcpy(3)], et la glibc a déjà changé d'ordre de copie (2.13, x86-64). Seul `memmove` est défini. Tripouille teste `memmove` dans les deux sens. |
| `strlen(NULL)`, `memcpy(d, NULL, 3)` | **Segfault** (exit 139) | La libc ne protège pas : c'est un UB. Le sujet tolère un crash « for undefined behavior ». |
| `memcpy(NULL, NULL, 0)`, `memcpy(d, NULL, 0)` | Pas de crash ; renvoie `dst` | Tripouille teste `ft_memcpy(dest, NULL, 0)` (doit renvoyer `dest` sans rien changer). Formellement, un pointeur NULL reste un UB même avec 0 octet en C17 [man ; cppreference memcpy]. |
| `free(NULL)` | Ne fait rien | Utile pour les chemins d'erreur. |
| Protéger contre NULL ou pas ? | — | **Infirmé** comme règle : le sujet ne le demande pas, la libc ne le fait pas, alelievr **attend** un crash sur `memcpy(NULL, "…", 17)`. Ce qui compte : savoir expliquer son choix en soutenance [déduit]. |
| `write(-1, "a", 1)`, `write(42, …)` | -1, `errno` = `Bad file descriptor`, pas de crash | Les `put*_fd` n'ont pas de valeur de retour : une erreur passe inaperçue. |
| `write(1, "abc", 0)` | 0 | Écrire 0 octet n'est pas une erreur. |
| Fuite : struct allouée qui contient une chaîne allouée, jamais libérée | valgrind : `19 (8 direct, 11 indirect) bytes in 1 blocks are definitely lost` puis `definitely lost: 50 bytes in 2 blocks`, `indirectly lost: 11 bytes in 1 blocks` | « indirectly lost » = perdu parce que son seul pointeur était dans un bloc perdu. C'est ce qu'affiche une liste mal libérée. |
| MOK / MKO de Tripouille | `malloc_usable_size` vaut 24 pour `malloc(1)` à `malloc(24)`, 40 pour 25 à 40, 42008 pour 42000 | Un octet de trop passe souvent inaperçu, mais `ft_substr("tripouille", 0, 42000)` qui alloue `len + 1` donne MKO (attendu : 11 octets). Le sujet dit « maximum length of 'len' » [sujet]. |
| `ft_substr` avec `start` après la fin | Tripouille attend `""` (chaîne vide allouée, 1 octet), **pas NULL** | Le sujet ne dit rien de ce cas : c'est la convention des testers [à expliquer comme telle]. |
| `ft_split` | Tripouille attend : `"  tripouille  42  "` → `{"tripouille", "42", NULL}` ; `"     "` → `{NULL}` ; `""` → `{NULL}` ; `c = '\0'` → la chaîne entière | Délimiteurs consécutifs = **pas** de chaîne vide. Le sujet ne le précise pas : c'est la convention partagée par les testers [déduit des fichiers de test]. fsoares en `--strict` fait échouer un `malloc` au milieu : il faut tout libérer et renvoyer NULL. |
| `ft_strtrim` | `("abcdba", "acb")` → `"d"`, `("   xxx   xxx", " x")` → `""`, `("123", "")` → `"123"` (Tripouille) | On ne retire **qu'aux bords**, et `set` est un **ensemble** de caractères, pas une sous-chaîne. |
| `ft_lstadd_back` sur liste vide | Tripouille part de `t_list *l = NULL` puis `ft_lstadd_back(&l, …)` | D'où le `t_list **` : la fonction doit pouvoir changer la tête. |
| `ft_lstclear` | Tripouille vérifie que le pointeur vaut NULL après | Exigé par le sujet. |
| Relink | `make` deux fois : `make: 'libdemo.a' is up to date.` ; après `touch` d'un `.c`, `make -n` ne montre que **ce** fichier et `ar` | Testé sur une bibliothèque factice sans rapport avec libft. La fiche (ancienne) demande de vérifier avec `make --debug`. |
| Index de l'archive | GNU ar crée l'index même avec `ar rc` (sans `s`) : `nm -s` affiche `Archive index:` | Le `s` de `ar rcs` est l'habitude portable ; sous macOS, le comportement de `ar`/`ranlib` diffère [à vérifier]. |
| `restrict` dans un prototype | `-std=c89` : `error: expected ';', ',' or ')' before 'p'` ; `-std=c99` : accepté ; défaut gcc 11 = gnu17 | Explique l'encadré du sujet : on enlève `restrict` des prototypes. |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet libft v19.3 | PDF de l'intra (fourni par l'auteur, non public) | Exigences exactes | Source primaire. |
| R2 | Feuille de correction (copie) | <https://wormav.github.io/42_eval/Cursus/Libft/index.html> | Blocs Yes/No, relink, wildcards, leaks | Aucune solution. **Antérieure à v19.3** (listes en bonus). |
| R3 | man7 : `isalpha(3)`, `toupper(3)`, `strlen(3)`, `memset(3)`, `bzero(3)`, `memcpy(3)`, `memmove(3)`, `memchr(3)`, `memcmp(3)`, `strchr(3)`, `strncmp(3)`, `strlcpy(3)`, `strlcat(3)`, `atoi(3)`, `malloc(3)` (couvre `calloc`), `strdup(3)`, `write(2)`, `string_copying(7)` | <https://man7.org/linux/man-pages/man3/isalpha.3.html>, <https://man7.org/linux/man-pages/man3/toupper.3.html>, <https://man7.org/linux/man-pages/man3/strlen.3.html>, <https://man7.org/linux/man-pages/man3/memset.3.html>, <https://man7.org/linux/man-pages/man3/bzero.3.html>, <https://man7.org/linux/man-pages/man3/memcpy.3.html>, <https://man7.org/linux/man-pages/man3/memmove.3.html>, <https://man7.org/linux/man-pages/man3/memchr.3.html>, <https://man7.org/linux/man-pages/man3/memcmp.3.html>, <https://man7.org/linux/man-pages/man3/strchr.3.html>, <https://man7.org/linux/man-pages/man3/strncmp.3.html>, <https://man7.org/linux/man-pages/man3/strlcpy.3.html>, <https://man7.org/linux/man-pages/man3/strlcat.3.html>, <https://man7.org/linux/man-pages/man3/atoi.3.html>, <https://man7.org/linux/man-pages/man3/malloc.3.html>, <https://man7.org/linux/man-pages/man3/strdup.3.html>, <https://man7.org/linux/man-pages/man2/write.2.html>, <https://man7.org/linux/man-pages/man7/string_copying.7.html> | Les contrats exacts : domaine `unsigned char`/EOF des `is*`, conversion de `c` en `unsigned char` dans `memchr`, chevauchement interdit dans `memcpy` (avec l'histoire du bug glibc 2.13), « unique pointer value » de `calloc` et détection du débordement, absence de contrôle d'overflow d'`atoi` | Le sujet renvoie explicitement aux man pages. `string_copying(7)` compare toutes les fonctions de copie (strcpy, strncpy, strlcpy…). |
| R4 | POSIX.1-2024 (Issue 8) : `strlcpy`/`strlcat`, `memcpy`, `isalpha` | <https://pubs.opengroup.org/onlinepubs/9799919799/functions/strlcpy.html>, <https://pubs.opengroup.org/onlinepubs/9799919799/functions/memcpy.html>, <https://pubs.opengroup.org/onlinepubs/9799919799/functions/isalpha.html> | Le retour de `strlcat` défini comme `strnlen(dst, dstsize) + strlen(src)` | La formulation la plus nette du cas « taille < strlen(dst) ». |
| R5 | OpenBSD `strlcpy(3)` | <https://man.openbsd.org/strlcpy.3> | La man page d'origine (les fonctions viennent d'OpenBSD 2.4), avec la façon de détecter la troncature | La référence historique de `strlcpy`/`strlcat`. |
| R6 | FreeBSD `strnstr(3)` | <https://man.freebsd.org/cgi/man.cgi?query=strnstr> | Le contrat de `strnstr` (absente de la glibc et de man7) | Seule man page officielle de cette fonction BSD. |
| R7 | cppreference : `memcpy`, `restrict`, Undefined behavior, `isalpha`, `atoi`, `calloc` | <https://en.cppreference.com/w/c/string/byte/memcpy>, <https://en.cppreference.com/w/c/language/restrict>, <https://en.cppreference.com/w/c/language/behavior>, <https://en.cppreference.com/w/c/string/byte/isalpha>, <https://en.cppreference.com/w/c/string/byte/atoi>, <https://en.cppreference.com/w/c/memory/calloc> | Ce que garantit le **standard** (et non la glibc) ; ce qu'est un UB | Clair, daté par version du standard, sans code de libft. |
| R8 | Brouillon du standard C11 (N1570) | <https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf> | 7.4 (`<ctype.h>`), 7.24 (`<string.h>`), 7.22.3 (gestion mémoire), 6.3.1.3 (conversions vers un type non signé) | Pour les lecteurs curieux ; source primaire des [man] cppreference. |
| R9 | libbsd | <https://libbsd.freedesktop.org/wiki/> | Ce que fournit `-lbsd` sur une glibc | Cité par le sujet. |
| R10 | Mia Combeau (codequoi), « Allouer de la mémoire en C : malloc » (2021) | <https://www.codequoi.com/malloc-allouer-memoire-en-c/> | Pile et tas, `malloc`, `sizeof`, `free`, leaks, valgrind | En français. Montre des **allocations** (`strlen(str) + 1`, un `char **` de 3 + 1 cases) sans boucle de copie ni découpage : ce n'est ni `strdup` ni `split`. |
| R11 | codequoi, « Variables locales, globales et statiques en C » (2022) | <https://www.codequoi.com/variables-locales-globales-statiques-en-c/> | `static` sur une fonction ou une variable, portée, `extern`, « undefined reference » | Justifie la règle « helpers en `static` » et « pas de globale ». |
| R12 | codequoi, « Binaire 001 : compter et calculer comme un ordinateur » | <https://www.codequoi.com/binaire-001-compter-et-calculer-comme-un-ordinateur/> | Complément à deux, pourquoi le minimum d'un `int` n'a pas d'opposé | Aucun code. Base de `itoa(INT_MIN)`. |
| R13 | codequoi, « Manipuler un fichier à l'aide de son descripteur en C » ; « errno et la gestion d'erreur en C » | <https://www.codequoi.com/manipuler-un-fichier-a-laide-de-son-descripteur-en-c/>, <https://www.codequoi.com/errno-et-la-gestion-derreur-en-c/> | Les fd, `write`, `errno` | Génériques (déjà gardés pour minishell). |
| R14 | Beej's Guide to C, chapitre Pointers | <https://beej.us/guide/bgc/html/split/pointers.html> | Adresses, `*`, `&`, `NULL`, pointeurs en paramètre | Guide gratuit, sans rapport direct avec libft. |
| R15 | CMU 15-213, « Linking » (slides, 2015) | <https://www.cs.cmu.edu/afs/cs/academic/class/15213-f15/www/lectures/13-linking.pdf> | Bibliothèques statiques (`.a`), `ar rs`, résolution des symboles, **« Command line order matters! »** | Cours universitaire : explique pourquoi `-lft` doit venir après les `.c`. |
| R16 | man7 : `ar(1)`, `nm(1)` | <https://man7.org/linux/man-pages/man1/ar.1.html>, <https://man7.org/linux/man-pages/man1/nm.1.html> | Options `r`, `c`, `s`, `t` ; lire les symboles d'une archive (`T`, `t`, `U`) | Outils imposés par le sujet. |
| R17 | Valgrind, Quick Start et Memcheck manual | <https://valgrind.org/docs/manual/quick-start.html>, <https://valgrind.org/docs/manual/mc-manual.html> | `--leak-check=full`, « definitely / indirectly lost », overlap | Outil de la fiche et des testers. |
| R18 | Norme 42 (dépôt norminette) | <https://github.com/42School/norminette>, <https://github.com/42School/norminette/blob/master/pdf/en.norm.pdf> | Règles de forme (25 lignes, 5 fonctions par fichier, etc.) | Une erreur de norme = 0 [sujet]. Version du PDF de norme non vérifiée [à vérifier]. |
| R19 | Testers (Tripouille, alelievr, Francinette, war-machine) | voir 2.2 | Cas limites | À lancer **après** avoir écrit ses propres tests. |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| 42 cursus gitbook, pages libft | <https://42-cursus.gitbook.io/guide/0-rank-00/libft/libc-functions/ft_strlcpy.md> (une page par fonction) | Chaque page a une section « Hints » avec un squelette commenté de la fonction, puis une section **« Commented solution »**. La page d'accueil seule (<https://42-cursus.gitbook.io/guide/rank-00/libft>) est neutre mais ne mène qu'à ces pages. |
| 42 Docs (harm-smits), page libft | <https://harm-smits.github.io/42docs/projects/libft> | **404** pendant la recherche. |
| Dépôts GitHub d'étudiants « libft » | ex. <https://github.com/pvaladares/42cursus-00-Libft> | Corrigés, et presque tous dans l'ancienne structure (listes en bonus). |
| Tutoriel OpenClassrooms « listes chaînées » | <https://openclassrooms.com/fr/courses/19980-apprenez-a-programmer-en-c/19733-stockez-les-donnees-avec-les-listes-chainees> | D'après le résumé de recherche, il montre l'initialisation et l'ajout en tête en code, très proches de `ft_lstnew`/`ft_lstadd_front`. **Non ouvert** en entier [à vérifier avant tout usage]. |
| GNU Make manual, « Archive Members as Targets » | <https://www.gnu.org/software/make/manual/html_node/Archives.html> | gnu.org ne répondait pas pendant la recherche : **non ouvert**, donc pas cité. À réévaluer (contenu utile a priori, sans code de libft). |

---

## 4. Concepts

Découpage en **12 pages**. L'ordre suit l'ordre de travail d'un étudiant : comprendre la mémoire, savoir compiler et tester, puis les familles de fonctions, puis l'allocation, puis les listes. Chaque page répond à au moins un piège de 2.3.

Les expériences se font dans le banc (ou sur un poste Linux 42). Les programmes C **appellent les fonctions de la libc** pour observer leur comportement : l'étudiant ne réécrit rien. Sauf mention contraire, chaque résultat attendu a été **[testé]** (Ubuntu 22.04, glibc 2.35, gcc 11.4).

**Différences macOS** (étudiants qui travaillent sur leur Mac) [à vérifier, non testé] : `cc` y est clang ; la libc de macOS fournit `strlcpy`, `strlcat` et `strnstr` dans `<string.h>` sans libbsd ; `char` est signé sur macOS, même sur Apple Silicon (contrairement à Linux arm64) ; valgrind n'existe pas sur les Mac récents, on utilise `leaks --atExit --` ou `-fsanitize=address` ; les valeurs exactes renvoyées par `isalpha` et `strncmp` peuvent différer de la glibc.

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de libft v19.3 | Les listes passent en obligatoire, les chapitres IA/README/modification en soutenance, les blocs Yes/No de la fiche. |
| 2 | `memoire-et-pointeurs` | Mémoire, pointeurs, `void *` et `size_t` | Base de toutes les fonctions `mem*` et de toutes les allocations. |
| 3 | `makefile-et-bibliotheque` | Makefile, `ar` et bibliothèque statique | Relink = 0, `ar` imposé, `-lft`/`-lbsd` et l'ordre du lien. Nécessaire pour tester dès le premier jour. |
| 4 | `octets-et-classification` | Octets, `unsigned char` et les fonctions `is*`/`to*` | Règle 1 / 0, domaine `unsigned char` ou EOF, signe des `char`. |
| 5 | `mem-et-str` | La famille `mem*` face à la famille `str*` | Longueur explicite contre `\0`, conversions de `c`, comparaisons non signées, `strchr(s, '\0')`, `strnstr`. |
| 6 | `memcpy-et-memmove` | Chevauchement : `memcpy`, `memmove` et le comportement indéfini | Question classique de soutenance ; on ne peut pas la trancher en comparant à la libc. |
| 7 | `strlcpy-et-strlcat` | Copie bornée : `strlcpy` et `strlcat` | Le retour de `strlcat` quand la taille est petite, la libbsd. |
| 8 | `allocation-et-propriete` | `malloc`, `calloc` et à qui appartient la mémoire | Règle `calloc(0, …)`, débordement de `size_t`, tailles exactes (MOK/MKO), NULL en cas d'échec, leaks. |
| 9 | `tableaux-de-chaines` | `char **` et `ft_split` | Tableau terminé par NULL, allocations multiples, libération en cas d'échec au milieu. |
| 10 | `nombres-et-texte` | Nombres et texte : `atoi`, `itoa`, `putnbr_fd` | Signe unique, overflow (UB), `INT_MIN`. |
| 11 | `file-descriptors-et-write` | File descriptors et `write` | Les `put*_fd`, stdout/stderr, erreurs silencieuses. |
| 12 | `pointeurs-de-fonction-et-listes` | Pointeurs de fonction et listes chaînées | `strmapi`, `striteri`, `del`, `f`, `t_list **`, `lstclear`, `lstmap` qui échoue. |

---

### Concept 1 : Vue d'ensemble de libft v19.3

**À comprendre**
1. Le rendu est **une bibliothèque statique** `libft.a`, pas un programme : il n'y a pas de `main`, on la teste depuis ses propres programmes [sujet].
2. Trois parties, toutes **obligatoires** en v19.3 : 23 fonctions de la libc (Part 1), 11 fonctions additionnelles (Part 2), 9 fonctions de listes chaînées (Part 3). Pas de bonus [sujet].
3. Contraintes de forme : Norm, `-Wall -Wextra -Werror`, `ar` (pas `libtool`), aucun relink, aucune globale, helpers en `static`, tous les fichiers à la racine, aucun fichier inutile, un `README.md` avec une description détaillée de la bibliothèque et de l'usage de l'IA [sujet].
4. « Même comportement que le man » : pour la Part 1, la référence est la man page, **sauf** deux règles du sujet qui la remplacent (`is*` renvoient 1 ou 0 ; `calloc` avec 0 renvoie un pointeur unique) [sujet].
5. Un crash = 0, **sauf** pour un comportement indéfini [sujet, chapitre II]. Savoir dire ce qui est indéfini (NULL passé à `strlen`, chevauchement dans `memcpy`, overflow d'`atoi`) fait partie de la soutenance.
6. La fiche (ancienne) note par **blocs Yes/No** : une fonction fausse fait perdre tout son bloc [fiche ; déduit].
7. Chapitre VI : une **petite modification** peut être demandée en soutenance si la fiche le prévoit. Chapitre III : « You should not ask for direct answers to the AI » [sujet].

**Man pages** : `man 3 intro`, `man 7 string_copying`.

**Expériences**
1. `nm -D /lib/$(uname -m)-linux-gnu/libc.so.6 | grep -wE "strlcpy|strlcat|strnstr|bzero"` : seul `bzero` apparaît sur Ubuntu 22.04. Les trois autres viennent de la libbsd. [testé]
2. Lister ses fichiers et repérer les intrus : `git ls-files` doit montrer seulement `Makefile`, `libft.h`, des `ft_*.c` et le `README.md`. [déduit]

**Atelier interactif** : pas utile ici. Une checklist cochable (forme, Makefile, README, blocs de la fiche) suffit.

**Quiz**
1. *En v19.3, les fonctions `ft_lst*` sont-elles un bonus ?* **Non**, elles sont dans la partie obligatoire (Part 3), et il n'y a aucun bonus.
2. *`ft_isalpha('a')` peut-il renvoyer 1024 comme la glibc ?* **Non** : le sujet impose 1.
3. *Un helper `count_words` peut-il être une fonction normale (non `static`) dans `ft_split.c` ?* **Non**, le sujet demande `static`.
4. *Ta fonction plante sur `ft_strlen(NULL)`. Est-ce un 0 automatique ?* **Non** si tu sais montrer que c'est un comportement indéfini (l'original plante aussi). Le sujet excepte l'UB.

**Ressources** : R1, R2, R3 (`string_copying(7)`), R18, R19.

---

### Concept 2 : Mémoire, pointeurs, `void *` et `size_t`

**À comprendre**
1. La mémoire est une suite d'**octets** numérotés. Un pointeur contient une adresse ; son **type** dit combien d'octets lire et comment avancer (`p + 1` avance de `sizeof(*p)` octets) [Beej, Pointers].
2. `void *` est une adresse « sans type » : on ne peut ni la déréférencer ni faire d'arithmétique dessus en C standard. Les fonctions `mem*` la reçoivent et travaillent sur les octets en passant par un pointeur vers `unsigned char` [man memchr(3) ; déduit].
3. `size_t` est un entier **non signé** fait pour les tailles. Sur Linux 64 bits, `sizeof(size_t)` = 8 et `sizeof(int)` = 4 [testé]. Un `size_t` ne peut pas être négatif : `(size_t)-5` vaut 18446744073709551611 [testé].
4. `const` dans `const char *s` promet qu'on ne modifiera pas ce qui est pointé. Le prototype de `strchr` renvoie pourtant un `char *` non const : c'est un choix historique du standard [man strchr(3) ; cppreference].
5. Pile et tas : une variable locale disparaît à la fin de la fonction ; ce qui est alloué avec `malloc` reste jusqu'au `free` [codequoi malloc].

**Man pages** : `malloc(3)`, `string(3)`.

**Expériences**
1. Programme qui affiche `sizeof(void *)`, `sizeof(size_t)`, `sizeof(int)`, `sizeof(long)` : `8 8 4 8`. [testé]
2. `printf '\200A' | od -An -tu1 -td1` affiche `128 65` puis `-128 65` : les **mêmes octets** lus en non signé ou en signé. [testé]
3. Programme : `printf("%zu\n", (size_t)-5);` affiche `18446744073709551611`. [testé]
4. Avec `-Wall -Wextra`, `strlen(s) - 2 < 0` déclenche `comparison of unsigned expression in '< 0' is always false [-Wtype-limits]` : une soustraction de `size_t` ne devient jamais négative. [testé]

**Atelier interactif** : « La rangée d'octets ». Une bande de 16 cases mémoire avec leurs adresses. L'étudiant pose un pointeur `char *`, `int *` ou `unsigned char *` et clique `p + 1` : la flèche saute de 1 ou 4 cases. Second onglet : une case contient `0x80`, l'étudiant choisit le type de lecture (`char` signé, `unsigned char`) et prédit la valeur.

**Quiz**
1. *Peut-on écrire `*p` si `p` est un `void *` ?* **Non**, il faut d'abord le convertir vers un type complet (par exemple `unsigned char *`).
2. *`size_t n = 0; n - 1` vaut quoi ?* La plus grande valeur de `size_t` (`SIZE_MAX`), pas -1.
3. *Pourquoi les fonctions `mem*` prennent-elles des `void *` ?* Pour accepter n'importe quel type de données : elles copient ou comparent des **octets**.
4. *Une chaîne de 5 lettres occupe combien d'octets ?* **6**, avec le `\0`.

**Ressources** : R14 (Beej), R10 (codequoi malloc), R7 (cppreference), R8 (N1570 6.3.1.3).

---

### Concept 3 : Makefile, `ar` et bibliothèque statique

**À comprendre**
1. Une bibliothèque statique est une **archive** de fichiers objets `.o`, avec un index des symboles. `ar` la crée (`r` insérer ou remplacer, `c` créer sans message, `s` écrire l'index) [man ar(1)].
2. Au lien, l'éditeur de liens parcourt les fichiers **dans l'ordre de la ligne de commande** et ne prend dans une archive que les `.o` qui résolvent des symboles **déjà demandés**. D'où `cc main.c -L. -lft` et non `cc -L. -lft main.c` [CMU Linking ; testé].
3. `make` compare des **dates** : une cible n'est refaite que si une dépendance est plus récente. Un Makefile qui « relink » refait `ar` (ou recompile) alors que rien n'a changé : c'est 0 à la fiche [fiche].
4. La fiche interdit les **wildcards** dans le Makefile (lister les `.c` à la main) [fiche, version ancienne].
5. Une fonction `static` n'apparaît pas comme symbole exporté : dans `nm`, elle est en minuscule (`t`), une fonction visible en majuscule (`T`) [testé].
6. `-Wall -Wextra -Werror` transforme chaque warning en erreur : un test qui compile ailleurs peut échouer ici (exemple : `calloc(0, (size_t)-5)` écrit en dur) [testé].

**Man pages** : `ar(1)`, `nm(1)`, `make(1)`.

**Expériences** (sur une bibliothèque **factice**, deux petits fichiers sans rapport avec libft, par exemple `double_it` et `plus_un` qui appelle un helper `static aide`) :
1. Compiler les deux `.c` en `.o` avec `cc -c`, puis `ar rcs libdemo.a un.o deux.o`, puis `ar t libdemo.a` : `un.o`, `deux.o`. [testé]
2. `nm libdemo.a` : `T double_it`, `T plus_un`, `t aide` (le helper `static` est local). [testé]
3. `cc main.c -L. -ldemo -o prog && ./prog` affiche `42` ; `cc -L. -ldemo main.c` donne `undefined reference to 'double_it'`. [testé]
4. Sur **son propre** Makefile : `make`, puis `make` encore → `make: 'libft.a' is up to date.` (ou `Nothing to be done`). Puis `touch ft_strlen.c && make -n` : seule la compilation de `ft_strlen.c` et l'appel à `ar` doivent apparaître. [testé sur la bibliothèque factice]
5. `make --debug=b` (ou `make --debug`) explique pourquoi chaque cible est refaite. [certain, sortie non reproduite ici]

**Atelier interactif** : « Make et les horloges ». Un graphe `.c → .o → libft.a` avec la date de chaque fichier. L'étudiant « touche » un fichier, puis prédit ce que `make` va refaire. Mode piège : on ajoute une règle qui dépend d'une cible `.PHONY` ou qui lance `clean` avant, et l'étudiant doit voir le relink.

**Quiz**
1. *Que fait le `s` de `ar rcs` ?* Il écrit l'**index** des symboles de l'archive.
2. *Pourquoi `cc -lft main.c` échoue-t-il alors que `cc main.c -lft` marche ?* Au moment où l'archive est lue, aucun symbole n'est encore demandé, donc rien n'est pris dedans.
3. *Tu tapes `make` deux fois de suite et la deuxième fois `ar` se relance. Problème ?* **Oui**, c'est un relink : 0 à la fiche.
4. *Dans `nm`, ton helper apparaît en `T`. Qu'as-tu oublié ?* Le mot-clé `static`.

**Ressources** : R15 (CMU Linking), R16 (`ar(1)`, `nm(1)`), R11 (codequoi static), R2 (fiche, Makefile).

---

### Concept 4 : Octets, `unsigned char` et les fonctions `is*`/`to*`

**À comprendre**
1. Les fonctions `isalpha`, `isdigit`, `isalnum`, `isascii`, `isprint`, `toupper`, `tolower` prennent un **`int`**, qui doit valoir `EOF` ou une valeur représentable en `unsigned char` (0 à 255). Sinon, comportement indéfini [man isalpha(3) ; man toupper(3)].
2. La glibc renvoie une valeur « non nulle » quelconque (un bit de table : 1024, 2048…). **Le sujet exige exactement 1 ou 0** [sujet ; testé].
3. `char` peut être signé ou non selon la plateforme : signé sur x86_64 Linux et sur macOS, non signé sur Linux arm64 [testé pour Linux ; à vérifier pour macOS]. Passer un `char` négatif (un octet ≥ 128) à `isalpha` est un UB : la man page conseille de convertir en `unsigned char` d'abord [man toupper(3)].
4. `isascii` teste 0 à 127 ; `isprint` teste les caractères imprimables, espace compris (32 à 126) en locale C [testé : `isprint(' ')` vrai, `isprint(127)` faux, `isprint(126)` vrai].
5. `toupper` et `tolower` renvoient le caractère **inchangé** s'il n'est pas une lettre de la bonne casse [testé].

**Man pages** : `isalpha(3)` (couvre toutes les `is*`), `toupper(3)`, `ascii(7)`.

**Expériences**
1. Programme qui affiche `isalpha('a')`, `isdigit('5')`, `isalnum('z')`, `isprint(' ')`, `isascii(127)` : `1024 2048 8 16384 1`. [testé]
2. Même programme avec `isalpha(EOF)`, `isalpha(200)`, `isprint(127)`, `isascii(128)` : tout à 0. [testé]
3. `toupper('a')`, `toupper('A')`, `toupper(-1)`, `toupper(300)`, `tolower('Z')` : `65 65 -1 300 122`. [testé]
4. `char c = 200; printf("%d\n", c);` : `-56` sur x86_64, `200` sur Linux arm64. [testé, deux images]
5. `man 7 ascii` : repérer 32 (espace), 48 (`0`), 65 (`A`), 97 (`a`), 126 (`~`), 127 (DEL). [certain]

**Atelier interactif** : « La table des 256 ». Une grille de 0 à 255 (plus EOF). L'étudiant choisit une fonction (`isalpha`, `isprint`…) et colorie les cases qu'il pense vraies ; on révèle ensuite la vraie réponse. Un second mode montre le même octet vu comme `char` signé (x86_64) et non signé (arm64).

**Quiz**
1. *`ft_isdigit('7')` doit renvoyer quoi ?* **1** (règle du sujet), même si la glibc renvoie 2048.
2. *`isprint(' ')` ?* **Vrai** : l'espace est imprimable.
3. *`toupper('5')` ?* `'5'`, inchangé.
4. *Pourquoi `isalpha(c)` avec `char c = 200` est-il risqué sur x86_64 ?* `c` vaut -56, ni EOF ni un `unsigned char` : comportement indéfini.

**Ressources** : R3 (`isalpha(3)`, `toupper(3)`), R7 (cppreference isalpha), R8 (N1570 7.4), R19 (fsoares balaie 0-255 et EOF).

---

### Concept 5 : La famille `mem*` face à la famille `str*`

**À comprendre**
1. Une fonction `str*` s'arrête au **`\0`** ; une fonction `mem*` travaille sur **exactement `n` octets**, `\0` compris, sans s'y arrêter [man string(3), memchr(3)].
2. Les paramètres « caractère » sont des `int` convertis : `memset`, `memchr` utilisent `(unsigned char)c`, `strchr` utilise `(char)c`. `strchr(s, 't' + 256)` trouve donc le `t` [man ; testé].
3. `strchr(s, '\0')` renvoie l'adresse du terminateur, pas NULL. `strrchr` cherche la **dernière** occurrence [man strchr(3) ; testé].
4. `memcmp` et `strncmp` comparent les octets comme des **`unsigned char`**. Seul le **signe** du résultat est garanti, pas sa valeur [man ; testé : -1 en amd64, -64 en arm64 pour `strncmp("a", "b", 1)`].
5. `strncmp(a, b, 0)` vaut 0 ; avec un `n` énorme, la comparaison s'arrête au premier `\0` ou à la première différence [testé].
6. `strnstr(big, little, len)` cherche `little` dans les `len` premiers octets de `big`, et l'occurrence doit y tenir **entièrement** ; si `little` est vide, on renvoie `big` [man FreeBSD strnstr(3) ; testé].
7. `bzero(s, n)` équivaut à remplir de zéros ; elle est LEGACY dans POSIX mais présente dans la glibc [man bzero(3) ; testé].

**Man pages** : `memset(3)`, `bzero(3)`, `memchr(3)`, `memcmp(3)`, `strlen(3)`, `strchr(3)`, `strncmp(3)`, `strnstr(3)` (FreeBSD).

**Expériences**
1. `strchr(s, 't' + 256) - s` donne 0 ; `strchr(s, '\0') - s` donne 10 pour `s = "tripouille"` ; `strrchr(s, 'l') - s` donne 8. [testé]
2. Avec `char m[] = {0, 1, 2, 3, 4, 5}` : `memchr(m, 2 + 256, 3) - m` donne 2 ; `memchr(m, 0, 0)` donne NULL. [testé]
3. `memset(z, 'A' + 256, 3)` remplit avec `AAA`. [testé]
4. `memcmp` de `{-128}` contre `{0}` sur 1 octet : **positif**, sur les deux architectures. [testé]
5. Avec la libbsd (`#include <bsd/string.h>`, `-lbsd`), `h = "aaabcabcd"` : `strnstr(h, "cd", 8)` = NULL, `strnstr(h, "abcd", 9) - h` = 5, `strnstr(h, "", 0) == h`. [testé]
6. `printf 'ab\0cd' | od -c` : les octets après le `\0` existent bien ; seule une fonction `mem*` les verra. [certain]

**Atelier interactif** : « Deux lecteurs ». Une bande d'octets qui contient un `\0` au milieu. L'étudiant lance `strlen`, `strchr`, `memchr` avec un `n`, `strncmp`, `memcmp` : un curseur avance case par case et s'arrête là où la fonction s'arrête vraiment. Mode piège : un octet 0x80, pour voir le signe de la comparaison.

**Quiz**
1. *`strchr("abc", '\0')` renvoie-t-il NULL ?* **Non**, l'adresse du `\0`.
2. *`memcmp("a\0b", "a\0c", 3)` vaut-il 0 ?* **Non** : `memcmp` ne s'arrête pas au `\0` et voit `b` contre `c`.
3. *Un correcteur exige que `ft_strncmp("a", "b", 1)` renvoie -1. A-t-il raison ?* **Non**, seul le signe est garanti.
4. *`strnstr("abcdef", "cd", 3)` ?* **NULL** : `cd` ne tient pas dans les 3 premiers octets.

**Ressources** : R3 (man7), R6 (FreeBSD strnstr), R7 (cppreference), R19 (Tripouille : strchr, strrchr, memchr, strncmp, memcmp, strnstr).

---

### Concept 6 : Chevauchement : `memcpy`, `memmove` et le comportement indéfini

**À comprendre**
1. `memcpy` exige que les zones source et destination **ne se chevauchent pas** ; sinon, comportement indéfini. `memmove` accepte le chevauchement : le résultat est le même que si l'on passait par un tampon temporaire [man memcpy(3), memmove(3)].
2. « Comportement indéfini » ne veut pas dire « plante » : le programme peut donner le bon résultat, un mauvais, ou planter, et cela peut changer d'une version à l'autre. La glibc 2.13 a changé l'ordre de copie de `memcpy` sur x86-64, ce qui a cassé des programmes qui comptaient sur l'ancien comportement [man memcpy(3)].
3. Conséquence pratique : comparer son `ft_memcpy` à `memcpy` sur des zones qui se chevauchent **ne prouve rien**. Sur la glibc 2.35, `memcpy` a donné le même résultat que `memmove` dans tous nos essais [testé].
4. La question de soutenance est géométrique : si la destination commence **après** la source et que les zones se recouvrent, une copie de gauche à droite écrase des octets avant de les lire [déduit].
5. Le mot-clé `restrict` des prototypes officiels exprime cette promesse « pas de chevauchement » (et c'est pour ça que le sujet interdit de l'écrire) [cppreference restrict ; sujet].

**Man pages** : `memcpy(3)`, `memmove(3)`.

**Expériences**
1. `char a[] = "0123456789"` : `memcpy(a + 2, a, 5)` et, sur une copie, `memmove(b + 2, b, 5)` affichent tous les deux `0101234789` sur la glibc 2.35 (arm64 et amd64). [testé]
2. Le même programme sous `valgrind` : `Source and destination overlap in memcpy(...)`. [testé]
3. Sur papier d'abord : copier `0123456789` vers `+2` octet par octet de gauche à droite, et voir ce qu'on obtient. Puis comparer avec la sortie de `memmove`. [déduit]

**Atelier interactif** : « Le tapis roulant ». Deux rubans d'octets qui se recouvrent (source en bleu, destination en orange). L'étudiant choisit le sens de copie (gauche → droite ou droite → gauche) et lance l'animation, octet par octet : quand une case de la source est écrasée avant d'être lue, elle clignote. Le défi : trouver, pour chaque décalage (`dst < src`, `dst > src`, pas de recouvrement), le sens qui marche.

**Quiz**
1. *`memcpy` avec chevauchement donne le bon résultat chez toi. Ton `ft_memcpy` doit-il faire pareil ?* **Non**, c'est un UB : aucun résultat n'est garanti.
2. *`dst = src + 2` et les zones se recouvrent : dans quel sens faut-il copier pour ne rien écraser ?* **De droite à gauche** (de la fin vers le début).
3. *Et si `dst < src` ?* De gauche à droite fonctionne.
4. *Quel outil signale un `memcpy` avec chevauchement ?* **valgrind** (Memcheck).

**Ressources** : R3 (`memcpy(3)`, `memmove(3)`), R7 (cppreference memcpy, restrict, behavior), R17 (valgrind), R19 (Tripouille memmove).

---

### Concept 7 : Copie bornée : `strlcpy` et `strlcat`

**À comprendre**
1. `size` est la **taille totale du tampon** de destination, `\0` compris. `strlcpy` copie au plus `size - 1` caractères et termine par `\0` **si `size` > 0** [man strlcpy(3) ; POSIX].
2. Le retour est la longueur de la chaîne qu'on **aurait voulu** créer : `strlen(src)` pour `strlcpy`, et pour `strlcat` `strnlen(dst, size) + strlen(src)` [POSIX]. Si le retour est ≥ `size`, il y a eu troncature [man OpenBSD].
3. Le cas difficile de `strlcat` : si `size` ≤ `strlen(dst)`, rien n'est ajouté et le retour vaut **`size + strlen(src)`** [POSIX ; testé].
4. `strlcpy` avec `size` = 0 n'écrit **rien**, même pas `\0` [testé].
5. Ces fonctions ne sont pas dans la glibc 2.35 (ajoutées en 2.38, et standardisées par POSIX.1-2024) : sous Ubuntu 22.04, il faut `#include <bsd/string.h>` et `-lbsd` **après** le fichier source [sujet ; testé].
6. Pourquoi elles existent : `strncpy` ne garantit pas le `\0` final et remplit de zéros ; `strlcpy` garantit la terminaison et permet de détecter la troncature [man string_copying(7)].

**Man pages** : `strlcpy(3)` (couvre `strlcat`), `string_copying(7)`, OpenBSD `strlcpy(3)`.

**Expériences** (avec `-lbsd`)
1. `d` rempli de `A` : `strlcpy(d, "coucou", 0)` → 6, `d[0]` vaut toujours `A`. Puis tailles 1, 4, 10 → 6 à chaque fois, `d` = `""`, `"cou"`, `"coucou"`. [testé]
2. `dst = "B"`, `src` = 9 `A` : `strlcat` avec taille 0 → **9**, taille 1 → **10**, `dst` inchangé. [testé]
3. `dst = "BBBB"` : taille 3 → 12 (`"BBBB"`), taille 6 → 13 (`"BBBBA"`). [testé]
4. `dst = "abc"` : `strlcat(dst, "def", 30)` → 6, `"abcdef"` ; taille 5 → 6, `"abcd"`. [testé]
5. Sans `-lbsd` : erreur `implicit declaration` (sans l'en-tête) ou `undefined reference` (sans la bibliothèque). Avec `-lbsd` **avant** le `.c` : `undefined reference`. [testé]

**Atelier interactif** : « La boîte de taille `size` ». Un tampon de `size` cases, avec `dst` déjà dedans. L'étudiant règle `size`, `dst` et `src` avec des curseurs, prédit le contenu final et la valeur de retour, puis l'animation remplit les cases et montre la formule du retour. Les cas `size` = 0 et `size` < `strlen(dst)` sont mis en avant.

**Quiz**
1. *`strlcpy(d, "hello", 3)` : contenu et retour ?* `"he"`, retour **5**.
2. *`dst = "abcd"`, `strlcat(dst, "xy", 2)` : retour ?* **4** (`2 + strlen("xy")`), `dst` inchangé.
3. *Comment savoir après coup qu'une copie a été tronquée ?* Retour ≥ `size`.
4. *Pourquoi le test compile mais ne se lie pas sans `-lbsd` ?* L'en-tête déclare la fonction, mais son code est dans `libbsd`, pas dans la glibc 2.35.

**Ressources** : R3 (`strlcpy(3)`, `string_copying(7)`), R4 (POSIX), R5 (OpenBSD), R9 (libbsd), R19 (Tripouille strlcpy, strlcat).

---

### Concept 8 : `malloc`, `calloc` et à qui appartient la mémoire

**À comprendre**
1. Une fonction qui fait `malloc` et renvoie le pointeur **transfère la propriété** : c'est l'appelant qui doit faire `free`. C'est le cas de `strdup`, `substr`, `strjoin`, `strtrim`, `split`, `itoa`, `strmapi`, `lstnew`, `lstmap` [sujet ; déduit].
2. `malloc` peut échouer et renvoyer NULL. Le sujet demande « NULL if the allocation fails » : ne pas tester le retour mène au crash. Francinette en `--strict` fait échouer chaque `malloc` pour le vérifier [sujet ; README Francinette].
3. `calloc(nmemb, size)` alloue `nmemb * size` octets **mis à zéro**. Si le produit déborde, `calloc` doit renvoyer NULL ; `malloc(nmemb * size)` ne le détecterait pas [man malloc(3)]. En `size_t`, `(SIZE_MAX/2 + 2) * 2` vaut 2 [testé].
4. Règle du sujet : si `nmemb` ou `size` vaut 0, `calloc` renvoie un **pointeur unique** qu'on peut passer à `free` (la glibc le fait aussi) [sujet ; testé].
5. Taille exacte : une chaîne de longueur L demande **L + 1** octets. Allouer trop ne casse rien à l'exécution, mais Tripouille le signale (MKO) quand l'écart dépasse la granularité de `malloc` (24 octets utilisables pour `malloc(1)` à `malloc(24)`) [testé].
6. Fuites : valgrind distingue **definitely lost** (plus aucun pointeur vers le bloc) et **indirectly lost** (le seul pointeur était dans un bloc perdu) [man valgrind ; testé].

**Man pages** : `malloc(3)` (couvre `calloc`, `free`), `strdup(3)`.

**Expériences**
1. `malloc(0)`, `calloc(0, 0)` : non NULL. `calloc(SIZE_MAX, SIZE_MAX)` : NULL avec `errno` = « Cannot allocate memory ». [testé]
2. Programme qui alloue une struct contenant un pointeur vers une chaîne `strdup`, plus un bloc de 42 octets, et ne libère rien, puis `valgrind --leak-check=full` : `definitely lost: 50 bytes in 2 blocks`, `indirectly lost: 11 bytes in 1 blocks`. [testé]
3. Programme qui affiche `malloc_usable_size` pour `malloc(1)`, `malloc(24)`, `malloc(25)`, `malloc(42000)` : 24, 24, 40, 42008. [testé]
4. `calloc` avec une taille « négative » écrite en dur ne compile pas sous `-Werror` (`alloc-size-larger-than`) ; avec une variable, valgrind dit `fishy (possibly negative) value`. [testé]

**Atelier interactif** : « Qui libère ? ». Un schéma d'appels (`main` appelle `ft_strjoin`, puis `ft_strtrim` sur le résultat, puis `ft_split`…) avec des blocs mémoire qui apparaissent sur le tas. L'étudiant place les `free` au bon endroit ; à la fin, on lance un « valgrind » simulé qui colore les blocs perdus (direct ou indirect). Variante : on coupe un `malloc` au hasard et l'étudiant doit dire ce qui fuit.

**Quiz**
1. *`ft_strjoin(ft_strjoin(a, b), c)` : combien de fuites si personne ne libère ?* **Deux** blocs : le résultat intermédiaire est perdu tout de suite, le final à la fin.
2. *Pourquoi `calloc` ne fait-il pas simplement `malloc(nmemb * size)` ?* Le produit peut déborder et donner une petite taille sans erreur.
3. *Combien d'octets pour copier `"coucou"` ?* **7**.
4. *`ft_substr("hello", 10, 3)` : NULL ou `""` ?* Le sujet ne dit rien ; les testers attendent une chaîne vide allouée. À décider et à savoir justifier.

**Ressources** : R3 (`malloc(3)`, `strdup(3)`), R10 (codequoi malloc), R7 (cppreference calloc), R17 (valgrind), R19 (Tripouille MOK/MKO, Francinette strict).

---

### Concept 9 : `char **` et `ft_split`

**À comprendre**
1. `ft_split` renvoie un **tableau de pointeurs** vers des chaînes, terminé par un pointeur **NULL** (comme `argv`). Il y a donc 1 + (nombre de mots) allocations [sujet].
2. Il faut connaître le nombre de mots **avant** d'allouer le tableau, et la longueur de chaque mot avant d'allouer chaque chaîne [déduit].
3. Si une allocation échoue au milieu, il faut **libérer tout ce qui a déjà été alloué** puis renvoyer NULL : le sujet dit « NULL if any allocation fails » et interdit les fuites. `free` est d'ailleurs listé comme fonction externe de `split`, et seulement d'elle dans la Part 2 [sujet].
4. Convention des testers : des délimiteurs consécutifs, en tête ou en fin ne produisent **pas** de chaîne vide ; une chaîne vide ou faite seulement de délimiteurs donne `{NULL}` ; avec `c = '\0'`, toute la chaîne est un seul mot [Tripouille ; le sujet ne le précise pas].
5. Les outils Unix n'ont pas tous cette convention : c'est un bon moyen de comprendre qu'il y a un **choix** [testé, expérience 1].

**Man pages** : `malloc(3)` ; lecture : `man 3 exec` (forme de `argv`, terminé par NULL).

**Expériences**
1. Dans bash : `IFS=" " read -ra t <<< "  tripouille  42  "; echo ${#t[@]}` affiche `2` ; `IFS="," read -ra t <<< ",,a,,b,,"; echo ${#t[@]}` affiche `6` (champs vides gardés, le dernier vide est perdu) ; `printf ",,a,,b,," | awk -F, '{print NF}'` affiche `7`. Trois outils, trois conventions. [testé]
2. `printf "%s\n" "  tripouille  42  " | tr -s " " "\n" | grep -c .` affiche `2` : la convention attendue de `ft_split`. [testé]
3. Dessiner sur papier la mémoire de `{"tripouille", "42", NULL}` : un bloc de 3 pointeurs, plus deux blocs de 11 et 3 octets. Comparer avec les tailles vérifiées par Tripouille (MOK). [déduit]

**Atelier interactif** : « Le découpeur ». L'étudiant tape une chaîne et choisit le délimiteur. Le simulateur surligne les mots trouvés, compte les cases du tableau (avec la case NULL), puis dessine les blocs alloués. Un bouton « malloc échoue ici » coupe l'allocation n°k : l'étudiant doit cliquer les blocs à libérer avant de renvoyer NULL.

**Quiz**
1. *`ft_split("", ' ')` : NULL ou un tableau ?* Un tableau qui contient seulement NULL (convention des testers).
2. *`ft_split("a,,b", ',')` : combien de chaînes ?* **2** (`a`, `b`).
3. *La 3ᵉ allocation de chaîne échoue. Que libérer ?* Les deux chaînes déjà allouées **et** le tableau.
4. *Combien d'appels à `free` pour libérer un résultat de 4 mots ?* **5**.

**Ressources** : R10 (codequoi malloc, tableau de chaînes), R3 (`malloc(3)`), R19 (Tripouille split, fsoares strict).

---

### Concept 10 : Nombres et texte : `atoi`, `itoa`, `putnbr_fd`

**À comprendre**
1. `atoi` saute les blancs du début (`' '`, `\t`, `\n`, `\v`, `\f`, `\r`), accepte **un seul** signe `+` ou `-`, puis lit des chiffres jusqu'au premier non-chiffre [man atoi(3), strtol(3) ; testé].
2. `atoi` ne détecte pas les débordements : un nombre hors de l'intervalle d'un `int` donne un **comportement indéfini** [man atoi(3)]. La glibc renvoie `(int)strtol(...)`, d'où des valeurs étranges (`"9999999999"` → 1410065407) que ni le sujet ni le standard n'imposent [testé] ; le tester d'alelievr exige pourtant la valeur de la libc pour `LONG_MAX` et `LONG_MIN` (convention de ce tester, voir §2).
3. Un `int` (32 bits, complément à deux) va de -2147483648 à 2147483647 : **`INT_MIN` n'a pas d'opposé** dans un `int`. `-INT_MIN` déborde (UB) [codequoi binaire ; testé avec `-fsanitize=undefined`].
4. `itoa` et `putnbr_fd` doivent donc traiter `INT_MIN` sans calculer son opposé dans un `int` (Tripouille teste `INT_MIN` pour les deux) [déduit].
5. Pour `itoa`, il faut connaître le **nombre de caractères** avant d'allouer : signe, chiffres, `\0` [déduit].

**Man pages** : `atoi(3)`, `strtol(3)`, `limits.h(0p)`.

**Expériences**
1. Programme qui appelle `atoi` sur `" \t\n\v\f\r42"`, `"+42"`, `"-42"`, `"+-42"`, `"-+42"`, `"--42"`, `"  - 42"`, `"42abc"`, `"abc42"` : `42 42 -42 0 0 0 0 42 0`. [testé]
2. Même programme avec `"2147483647"`, `"-2147483648"`, `"2147483648"`, `"9999999999"` : `2147483647`, `-2147483648`, `-2147483648`, `1410065407`. Les deux derniers sont des UB : ne pas les prendre comme référence. [testé]
3. Compiler avec `-fsanitize=undefined` un programme qui calcule `-n` avec `volatile int n = INT_MIN` : `runtime error: negation of -2147483648 cannot be represented in type 'int'`. [testé]
4. Dans le shell : `printf '%d\n' -2147483648 2147483648` affiche les deux nombres (le shell calcule en 64 bits) : la limite est celle du type `int`, pas des nombres eux-mêmes. [testé]

**Atelier interactif** : « Le compteur 32 bits ». Un compteur binaire de 32 bits avec sa valeur décimale. L'étudiant clique `+1` depuis `INT_MAX`, `×(-1)` depuis `INT_MIN`, `×10 + chiffre` pendant un `atoi` simulé : on voit l'instant où la valeur « fait le tour ». Second onglet : un `atoi` pas à pas où l'étudiant prédit à quel caractère la lecture s'arrête.

**Quiz**
1. *`atoi("  -0012ab")` ?* **-12**.
2. *`atoi("- 5")` ?* **0** : un blanc après le signe arrête tout.
3. *Pourquoi `n = -n` est-il faux pour `n = INT_MIN` ?* Le résultat (2147483648) n'existe pas dans un `int` : débordement signé, UB.
4. *Combien d'octets pour `ft_itoa(-42)` ?* **4** (`-`, `4`, `2`, `\0`).

**Ressources** : R3 (`atoi(3)`), R12 (codequoi binaire), R7 (cppreference atoi), R19 (Tripouille atoi, itoa, putnbr_fd).

---

### Concept 11 : File descriptors et `write`

**À comprendre**
1. Un file descriptor est un petit entier qui désigne un fichier ouvert du process : 0 = stdin, 1 = stdout, 2 = stderr [man write(2) ; codequoi fd].
2. `write(fd, buf, n)` écrit **des octets**, pas une chaîne : elle ne connaît pas le `\0`, c'est l'appelant qui donne `n`. Elle renvoie le nombre d'octets écrits, ou -1 avec `errno` [man write(2)].
3. Sur un fd invalide, `write` renvoie -1 et `errno` = `EBADF`, **sans planter**. Les `put*_fd` ne renvoient rien : l'erreur est perdue [testé].
4. `write(fd, s, 0)` est valide et renvoie 0 [testé].
5. Écrire caractère par caractère ou en un seul appel donne le même résultat à l'écran, mais pas le même nombre d'appels système [déduit ; observable avec `strace`, non installé dans le banc].

**Man pages** : `write(2)`, `stdin(3)`, `errno(3)`.

**Expériences**
1. `(printf "out\n"; printf "err\n" >&2) 2>/dev/null` affiche seulement `out` ; avec `>/dev/null`, seulement `err`. [testé]
2. `exec 3>/tmp/f; printf "x\n" >&3; exec 3>&-; cat /tmp/f` affiche `x` : un fd 3 ouvert sur un fichier. [testé]
3. `printf x >&5` : `bash: 5: Bad file descriptor`, status 1. [testé]
4. Programme qui appelle `write(-1, "a", 1)` et `write(1, "abc", 0)` : `-1` (`Bad file descriptor`) et `0`. [testé]

**Atelier interactif** : pas indispensable. Une table des fd 0/1/2/3 avec des flèches vers terminal, fichier ou `/dev/null`, où l'étudiant redirige et voit où arrive chaque `write`, peut servir de rappel avant pipex et minishell.

**Quiz**
1. *`ft_putstr_fd("hello", 2)` : où va le texte ?* Sur la **sortie d'erreur** (stderr).
2. *`write` s'arrête-t-elle au `\0` ?* **Non**, elle écrit exactement `n` octets.
3. *`ft_putchar_fd('a', -1)` doit-il planter ?* **Non** : `write` renvoie -1, rien de plus.
4. *Que faut-il écrire en plus avec `ft_putendl_fd` ?* Un `\n` après la chaîne.

**Ressources** : R13 (codequoi fd et errno), R3 (`write(2)`), R19 (Tripouille put*_fd).

---

### Concept 12 : Pointeurs de fonction et listes chaînées

**À comprendre**
1. Un **pointeur de fonction** contient l'adresse d'une fonction ; on l'appelle comme une fonction. `char (*f)(unsigned int, char)` se lit : « `f` est un pointeur vers une fonction qui prend un `unsigned int` et un `char` et renvoie un `char` » [cppreference ; sujet].
2. `ft_strmapi` crée une **nouvelle** chaîne avec `f(i, s[i])` ; `ft_striteri` modifie **sur place** en passant l'adresse `&s[i]` [sujet].
3. Une liste chaînée : chaque nœud (`t_list`) contient `content` (un `void *` vers n'importe quoi) et `next` (le nœud suivant, NULL pour le dernier). On tient la liste par l'adresse de son **premier** nœud [sujet].
4. Les fonctions qui peuvent changer le premier nœud reçoivent un `t_list **` (l'adresse du pointeur de tête) : `lstadd_front`, `lstadd_back` (liste vide au départ), `lstclear` (qui doit remettre la tête à NULL) [sujet ; Tripouille].
5. `del` est fourni par l'appelant parce que seul l'appelant sait **comment** libérer `content` (un `free`, ou rien si le contenu n'est pas alloué). `lstdelone` libère un nœud et son contenu, **pas** le suivant [sujet].
6. `lstmap` construit une nouvelle liste ; si une allocation échoue en route, il faut libérer la nouvelle liste **et** le contenu produit par `f` qui n'a pas pu être placé, puis renvoyer NULL [sujet ; déduit].
7. Une liste mal libérée apparaît dans valgrind en « definitely lost » (la tête) et « indirectly lost » (le reste) [testé, concept 8].

**Man pages** : `qsort(3)` (exemple standard de callback), `malloc(3)`.

**Expériences**
1. Programme qui appelle `qsort` sur `{3, 1, 2}` avec un comparateur croissant puis décroissant, passés par pointeur de fonction : `1 2 3` puis `3 2 1`. La même fonction `qsort`, deux comportements selon la fonction passée. [testé]
2. Le même comparateur stocké dans une variable `int (*f)(const void *, const void *) = croissant;` puis passé à `qsort` : même résultat. [testé]
3. Sur papier, puis avec ses propres fonctions : partir de `t_list *l = NULL`, ajouter en fin, ajouter en tête, et dessiner les flèches à chaque étape (exactement ce que fait Tripouille dans `ft_lstadd_back_test.cpp`). [déduit]
4. Lancer son propre test de `ft_lstclear` sous `valgrind --leak-check=full` avec des contenus alloués : 0 octet perdu attendu. [à faire par l'étudiant, sortie de référence au concept 8]

**Atelier interactif** : « Boîtes et flèches ». Une liste dessinée en boîtes (content, next) avec une variable `head`. L'étudiant exécute pas à pas `lstadd_front`, `lstadd_back`, `lstdelone`, `lstclear`, `lstmap` ; chaque étape modifie les flèches et la mémoire (blocs alloués, libérés, perdus). Pièges proposés : `lstadd_back` sur une liste vide, `lstclear` qui ne remet pas `head` à NULL, `lstmap` dont le 3ᵉ `malloc` échoue. Ici manipuler aide vraiment, car les erreurs de listes sont des erreurs de flèches.

**Quiz**
1. *Pourquoi `ft_lstadd_front` prend-il un `t_list **` ?* Pour modifier le pointeur de tête de l'appelant.
2. *`ft_lstdelone` libère-t-il `next` ?* **Non**, seulement le nœud donné et son contenu (via `del`).
3. *Différence entre `strmapi` et `striteri` ?* `strmapi` alloue une nouvelle chaîne ; `striteri` modifie la chaîne d'origine.
4. *Après `ft_lstclear(&l, free)`, que vaut `l` ?* **NULL**.

**Ressources** : R7 (cppreference), R14 (Beej, pointeurs), R17 (valgrind), R19 (Tripouille lst*).

---

## 5. Incertitudes et points à vérifier

1. **Feuille de correction v19.3** : la seule copie publique (wormav) n'a ni date ni version et range les listes en bonus. La fiche réelle peut avoir changé : listes en bloc obligatoire, étape « modification en soutenance » (chapitre VI), contrôle du README, éventuellement de la règle 1 / 0. **À vérifier sur l'intra.**
2. **Changements depuis les anciennes versions** : je n'ai pas ouvert de copie ancienne du sujet. Que `ft_lstsize` renvoyait `int` et que les encadrés « 1 / 0 » et « calloc » sont nouveaux vient de mémoire et du contexte (testers), pas d'une lecture. Le passage des listes en obligatoire est, lui, confirmé par le PDF et par le commit de Tripouille.
3. **Architecture** : le banc tourne sur un Mac Apple Silicon. Les résultats amd64 viennent d'une **émulation Rosetta**, pas d'un vrai x86_64. En particulier : `memcpy` avec chevauchement identique à `memmove` (la glibc choisit son implémentation selon le processeur, le résultat peut différer sur les postes du cluster) ; `calloc(INT_MAX, INT_MAX)` non mesuré en amd64. **Mise à jour (pages Comprendre, 2026-10-26)** : les écarts réellement trouvés sont au point 13, les erreurs de cette carte au point 14.
4. **Poste 42** : je suppose Ubuntu 22.04, glibc 2.35, `cc` = gcc. Si `cc` est clang au cluster, certains warnings changent (par exemple `alloc-size-larger-than` est propre à gcc) [à vérifier]. Les différences gcc / clang mesurées (clang 14 du banc) sont au point 13 ; les pages renvoient à `cc --version`.
5. **macOS** : toutes les affirmations sur macOS (strlcpy natif, `leaks`, valeurs de `isalpha`) sont **non testées** ; `char` signé et `va_list` en `char *` sur Apple Silicon sont [testés] (Apple clang 17, carte ft_printf §5.12).
6. **Bug d'encadré du sujet** : il dit que `bzero` n'est pas dans la glibc ; c'est faux sur la 2.35 [testé]. À formuler avec tact dans la page (le sujet reste juste pour `strlcpy`, `strlcat`, et pour `strnstr` qu'il ne cite pas).
7. **NULL et taille 0** : `memcpy(dst, NULL, 0)` ne plante pas sur la glibc et Tripouille l'exige, mais c'est formellement un UB en C17 (C2y prévoit de le définir [à vérifier]). La page doit présenter ça comme une convention de tester, pas comme une règle du langage.
8. **Conventions de testers non écrites dans le sujet** : `ft_substr` hors limites → `""`, `ft_split` sans chaînes vides, `ft_split("", c)` → `{NULL}`, tailles exactes (MOK). Un correcteur peut en attendre d'autres. Les pages doivent dire « convention partagée par les testers » et pousser l'étudiant à justifier son choix.
9. **Testers et v19.3** : seul Tripouille est à jour (v19.1). Francinette (archivé), war-machine (fichier `author`) et alelievr (règle `so`, tests NULL qui attendent un crash) datent de l'ancienne structure. Comportement de Francinette quand il ne trouve pas de règle `bonus` : non testé.
10. **Ressources non ouvertes** : GNU Make manual (gnu.org injoignable), tutoriel OpenClassrooms sur les listes (écarté d'après un résumé, pas lu en entier), PDF de la norme (version non vérifiée). harm-smits 42docs libft : 404.
11. **`strace`** : non installé dans le banc, l'affirmation du concept 11 sur le nombre d'appels système n'est pas vérifiée par une sortie.
12. **Typographie** : comme la carte minishell, ce fichier utilise des espaces ordinaires avant `:`, `;`, `?` et `»`. Si Horizon exige des espaces insécables, la conversion se fera à l'écriture des pages. **Mise à jour** : les 12 pages utilisent `const N` = U+00A0 (octets `c2 a0`) ; les citations anglaises du sujet gardent sa ponctuation (« tested class ; 0 if… »).
13. **Écarts amd64 / arm64 / macOS / gcc-clang** (trouvés pendant l'écriture des pages, 2026-10-25/26 ; banc = image `horizon-docs-verif-libft:22.04-amd64`, gcc 11.4, clang 14, glibc 2.35, valgrind 3.18, **sous émulation Rosetta**) :
    - **Rosetta laisse les fd 3 à 8 ouverts** dans chaque process (`/usr/bin/bash`, `/run/rosetta/rosetta`…) : le premier `open` rend 9 au banc, 3 en natif. Page file-descriptors : la sortie montre 3, la regex accepte `fd \d+`, une `noteVerif` le dit ; `printf x >&5` (concept 11, exp. 3) n'est pas utilisable au banc (fd 5 ouvert en lecture). Adresses de pile en `0x7ffffffc…` sous Rosetta (`0x7ffd…` sur un vrai x86_64) : les regex acceptent toute adresse.
    - **Rosetta et `ulimit -v`** : Rosetta plante ; la démo d'un `malloc` qui échoue (page allocation, `limite`) est en `verif: null`, mesurée en arm64 seulement. `calloc(INT_MAX, INT_MAX)` reste non mesuré en amd64 (`geant`, `verif: null`). Les sanitizers sortent bien en amd64 pour ASan (`memcpy-param-overlap`) et UBSan, mais `-fsanitize=address,undefined` ne dit rien sur les `is*` hors domaine sous émulation.
    - **valgrind muet sur `memcpy` qui chevauche en amd64** : la glibc x86_64 résout `memcpy` vers `__memcpy_avx_unaligned_erms`, que valgrind 3.18 redirige vers son `memmove` ; le message « Source and destination overlap » n'apparaît qu'en arm64. Page memcpy : propose `-fsanitize=address`. Vu sous Rosetta seulement ; sur un vrai x86_64 l'IFUNC choisit une variante du même type, non mesuré.
    - **`calloc` sous valgrind** : pour `calloc(0, -5)`, la glibc renvoie un pointeur non NULL, le `calloc` de valgrind renvoie NULL (avec l'avertissement « fishy »). Page allocation, section `sous-valgrind`.
    - **`strncmp("a", "b", 1)` = -64 en arm64** (carte §2.3, §4 c.5) : c'est **gcc** qui plie l'appel à la compilation (chaînes constantes) ; la glibc arm64 appelée sur des chaînes d'argv renvoie -1, comme en amd64. clang donne `-1 -1`. Page mem-et-str : seul le signe est garanti.
    - **Signe de `char`** : `char` non signé sur Linux arm64, donc `s[0] == EOF` ne compile pas avec `-Wextra` (`-Wtype-limits`) ; signé sur x86_64 et, d'après l'ABI d'Apple, sur macOS arm64 [testé : Apple clang 17, carte ft_printf §5.12].
    - **gcc / clang** (le `cc` du cluster peut être l'un ou l'autre : les pages renvoient à `cc --version`) : `-Wtype-limits` (`strlen(s) - 2 < 0`) signalé par gcc seulement ; arithmétique sur `void *` acceptée par les deux sans `-Wpointer-arith` ; `char c = 200` refusé par clang (`-Wconstant-conversion`), accepté par gcc ; `-Wsign-compare` vient de `-Wextra` chez gcc ; messages de lien différents (`collect2` / `linker command failed`) ; clang 14 ne signale pas `snprintf(buf, 4, "%d", -2024)`.
    - **Chevauchement observable** : la carte dit « même résultat que memmove dans tous nos essais » ; vrai pour gcc -O0 (appel à la glibc), faux pour **clang -O0** et **gcc -O2** (copie inlinée) : `0101232789`. gcc `-O1`, `-O2`, `-Os`, `-O3` avec `-Wall -Wextra -Werror` refusent le cas constant (`-Werror=restrict`) ; `-O0` et clang (même `-O2`) ne disent rien.
    - **macOS** : toujours non testé, sauf `mempcpy` absente de la libc d'Apple (erreur `call to undeclared library function`). Les pages formulent le reste au conditionnel (strlcpy natif, `strerror(0)`, valgrind indisponible sur les versions récentes, `ar`/`nm` d'Apple).
    - **`strace`** (point 11) : toujours absent du banc ; aucune page n'en dépend.
14. **Errata de cette carte** (le texte des sections 2 et 4 n'a pas été réécrit, sauf mention) :
    - **alelievr teste `atoi` au-delà des bornes** (`LONG_MAX`, `LONG_MIN`, `src/test_functions.c` l. 4404-4435, vérifié par `gh api`) : la carte disait qu'aucun tester ne le faisait. Corrigé en §2.3 et §4 c.10 (commit 159f293). Page nombres-et-texte : convention de ce tester, pas règle.
    - **`man 3 string`** ne liste **aucune** fonction `mem*` (man-pages 5.10) : ne pas l'utiliser pour comparer les deux familles ; les pages citent `man 3 memchr` / `man 3 strchr`.
    - **`string_copying(7)`** est entré dans man-pages 6.03 : absent d'Ubuntu 22.04 (5.10). Cité par son lien man7.org seulement, jamais en `man 7`.
    - **`man 3 strlcpy`** n'existe pas sur 22.04 : la page vient de libbsd-dev (`strlcpy.3bsd`, `man 3bsd strlcpy`, couvre `strlcat`), idem `strnstr.3bsd`. Sans libbsd-dev, renvoyer à OpenBSD (R5) et FreeBSD (R6).
    - **« `c` est converti en `char` [man strchr(3)] »** (§2.3) : le man 5.10 ne le dit pas, c'est le standard (N1570 7.24.5.2) ; idem pour `memset` (« constant byte c »).
    - **« comportement indéfini [man atoi(3)] »** (§4 c.10) : le man dit seulement « No checks for overflow or underflow are done » et « POSIX.1 leaves the return value … unspecified » ; « undefined » vient de N1570 7.22.1.
    - **`limits.h(0p)`** (§4 c.10) vient de manpages-posix-dev, pas garanti au cluster : non cité.
    - **`write(fd, s, 0)` renvoie 0** (§4 c.11) : vrai sur un fichier ordinaire ; pour un autre type de fichier, le man dit « results are not specified ».
    - **Arithmétique sur `void *`** (§4 c.2) : interdite par le standard, mais gcc et clang l'acceptent comme extension GNU sans avertissement avec `-Wall -Wextra -Werror`.
    - **`toupper(300)` « rendu tel quel »** (§4 c.4) : hors domaine, donc indéfini ; `toupper(-61)` rend 195 sur la glibc. Non repris comme règle.
    - **Quiz « quel outil détecte le chevauchement »** (§4 c.6) : valgrind ne détecte rien en amd64 (voir 13) ; quiz remplacé (ASan). Les quiz « sens de copie » ne sont pas repris : ils donnent la solution de `ft_memmove`.
    - **`read -ra … <<<`** (§4 c.9, exp. 1) : bashismes, remplacés par `set -- $s` avec `IFS` (mêmes nombres en `bash --posix` et dash).
    - **Ateliers** (« compteur 32 bits », « boîtes et flèches ») : le type `atelier` n'accepte que `pipes | pipeline` ; remplacés par des étapes.
    - **`ft_lstsize` renvoyait `int`** (§5.2) : toujours non vérifié, donc absent des pages.

---

## Annexe A : programmes du banc

Sources exactes des programmes cités en [testé]. Ils **appellent** la libc ou la libbsd et ne réimplémentent rien. Lancement type, depuis le dossier qui les contient :

```sh
docker run --rm -v "$PWD":/w horizon-libft-verif:22.04 sh -c 'cc -Wall -Wextra -Werror conv.c -o /tmp/t && /tmp/t'
docker run --rm --platform linux/amd64 -v "$PWD":/w horizon-libft-verif:22.04-amd64 sh -c 'cc -Wall -Wextra -Werror conv.c -o /tmp/t && /tmp/t'
```

Options particulières : `lcpy.c` se lie avec `-lbsd` (après le `.c`) ; `avail.c` se compile aussi avec `-DTRY_L` et `-DTRY_N` pour voir les erreurs ; `atoi.c` avec `-Wno-overflow` ; `wr.c` une seconde fois avec `-fsanitize=undefined` ; `overlap.c` et `fuite.c` (compilé avec `-g`) sous `valgrind --leak-check=full` ; `nul.c` prend le numéro du cas en argument (`/tmp/t 1` … `/tmp/t 5`).

### `ctype.c`

```c
#include <ctype.h>
#include <stdio.h>
int main(void){
 printf("isalpha('a')=%d isalpha('A')=%d isdigit('5')=%d isalnum('z')=%d isprint(' ')=%d isascii(127)=%d\n",
  isalpha('a'),isalpha('A'),isdigit('5'),isalnum('z'),isprint(' '),isascii(127));
 printf("isalpha(EOF)=%d isalpha(256+'a')=%d isprint(127)=%d isprint(126)=%d isascii(128)=%d isalpha(200)=%d\n",
  isalpha(EOF),isalpha(256+'a'),isprint(127),isprint(126),isascii(128),isalpha(200));
 printf("toupper('a')=%d toupper('A')=%d toupper(-1)=%d toupper(300)=%d tolower('Z')=%d\n",toupper('a'),toupper('A'),toupper(-1),toupper(300),tolower('Z'));
 char c=200; printf("(char)200 -> %d ; sizeof(char)=%zu\n", c, sizeof(char));
 return 0;}
```

### `avail.c`

```c
#include <string.h>
#include <strings.h>
#include <stdio.h>
int main(void){ char d[8]; bzero(d,8); printf("bzero ok\n");
#ifdef TRY_L
 printf("%zu\n", strlcpy(d,"abc",8));
#endif
#ifdef TRY_N
 printf("%p\n", (void*)strnstr("abc","b",3));
#endif
 return 0;}
```

### `lcpy.c`

```c
#include <bsd/string.h>
#include <stdio.h>
static void show(const char *t, size_t r, const char *d){ printf("%-34s -> retour %zu, dst=\"%s\"\n", t, r, d); }
int main(void){
 char d[10]; size_t r;
 memset(d,'A',10); r=strlcpy(d,"coucou",0); printf("%-34s -> retour %zu, d[0]='%c' (intact)\n","strlcpy(d,\"coucou\",0)",r,d[0]);
 r=strlcpy(d,"coucou",1); show("strlcpy(d,\"coucou\",1)",r,d);
 r=strlcpy(d,"coucou",4); show("strlcpy(d,\"coucou\",4)",r,d);
 r=strlcpy(d,"coucou",sizeof d); show("strlcpy(d,\"coucou\",10)",r,d);
 char e[30]; memset(e,0,30); e[0]='B'; r=strlcat(e,"AAAAAAAAA",0); show("dst=\"B\" strlcat(..,\"AAAAAAAAA\",0)",r,e);
 r=strlcat(e,"AAAAAAAAA",1); show("dst=\"B\" strlcat(..,9xA,1)",r,e);
 memset(e,0,30); memset(e,'B',4); r=strlcat(e,"AAAAAAAAA",3); show("dst=\"BBBB\" strlcat(..,9xA,3)",r,e);
 r=strlcat(e,"AAAAAAAAA",6); show("dst=\"BBBB\" strlcat(..,9xA,6)",r,e);
 memset(e,0,30); strcpy(e,"abc"); r=strlcat(e,"def",sizeof e); show("dst=\"abc\" strlcat(..,\"def\",30)",r,e);
 memset(e,0,30); strcpy(e,"abc"); r=strlcat(e,"def",5); show("dst=\"abc\" strlcat(..,\"def\",5)",r,e);
 const char *h="aaabcabcd";
 printf("strnstr(h,\"aabc\",0)=%p ; strnstr(h,\"\",0)==h : %d ; strnstr(h,\"cd\",8)=%p ; strnstr(h,\"abcd\",9)-h=%td\n",
   (void*)strnstr(h,"aabc",0), strnstr(h,"",0)==h, (void*)strnstr(h,"cd",8), strnstr(h,"abcd",9)-h);
 return 0;}
```

### `conv.c`

```c
#include <string.h>
#include <stdio.h>
int main(void){
 char s[]="tripouille";
 printf("strchr(s,'t'+256)-s=%td ; strchr(s,'\\0')-s=%td (strlen=%zu) ; strrchr(s,'l')-s=%td\n", strchr(s,'t'+256)-s, strchr(s,0)-s, strlen(s), strrchr(s,'l')-s);
 char m[]={0,1,2,3,4,5}; printf("memchr(m,2+256,3)-m=%td ; memchr(m,0,0)=%p\n", (char*)memchr(m,2+256,3)-m, memchr(m,0,0));
 char z[4]; memset(z,'A'+256,3); z[3]=0; printf("memset(z,'A'+256,3) -> \"%s\"\n", z);
 char a[]={-128,0}, b[]={0,0};
 printf("memcmp({-128},{0},1)=%d (>0 : compare en unsigned char) ; strncmp(\"\\200\",\"a\",1)=%d\n", memcmp(a,b,1)>0?1:-1, strncmp("\200","a",1)>0?1:-1);
 printf("strncmp(\"abc\",\"abd\",2)=%d ; strncmp(\"abc\",\"abd\",(size_t)-1)<0 : %d ; strncmp(\"t\",\"\",0)=%d\n", strncmp("abc","abd",2), strncmp("abc","abd",(size_t)-1)<0, strncmp("t","",0));
 printf("strncmp(\"a\",\"b\",1) = %d ; memcmp(\"a\",\"c\",1) = %d  (seul le signe est garanti)\n", strncmp("a","b",1), memcmp("a","c",1));
 char x=-56; unsigned char ux=(unsigned char)x; printf("char -56 -> unsigned char %d\n", ux);
 return 0;}
```

### `alloc.c`

```c
#include <stdlib.h>
#include <stdio.h>
#include <stdint.h>
#include <limits.h>
#include <errno.h>
#include <string.h>
int main(void){
 void *p; volatile size_t m5 = (size_t)-5, smax = SIZE_MAX; volatile int imax = INT_MAX;
 p=malloc(0); printf("malloc(0)=%s\n", p?"non-NULL":"NULL"); free(p);
 p=calloc(0,0); printf("calloc(0,0)=%s\n", p?"non-NULL":"NULL"); free(p);
 p=calloc(0,m5); printf("calloc(0,-5)=%s\n", p?"non-NULL":"NULL"); free(p);
 errno=0; p=calloc(smax,smax); printf("calloc(SIZE_MAX,SIZE_MAX)=%s errno=%s\n", p?"non-NULL":"NULL", strerror(errno));
 p=calloc(imax,imax); printf("calloc(INT_MAX,INT_MAX)=%s\n", p?"non-NULL":"NULL"); free(p);
 p=calloc(3,m5); printf("calloc(3,-5)=%s\n", p?"non-NULL":"NULL");
 printf("(size_t)-5 = %zu ; SIZE_MAX = %zu\n", (size_t)-5, SIZE_MAX);
 size_t a=SIZE_MAX/2+2, b=2; printf("(SIZE_MAX/2+2)*2 en size_t = %zu  (debordement silencieux)\n", a*b);
 return 0;}
```

### `atoi.c`

```c
#include <stdlib.h>
#include <stdio.h>
int main(void){
 const char *t[]={" \t\n\v\f\r42","+42","-42","+-42","-+42","--42","  - 42","42abc","abc42","2147483647","-2147483648","2147483648","-2147483649","9999999999","99999999999999999999","\x1b" "42",""};
 for (unsigned i=0;i<sizeof t/sizeof *t;i++) printf("atoi(\"%s\") = %d\n", t[i][0]==' '?"<espaces>42":t[i], atoi(t[i]));
 return 0;}
```

### `overlap.c`

```c
#include <string.h>
#include <stdio.h>
int main(void){
 char a[]="0123456789", b[]="0123456789";
 volatile size_t n = 5;
 memcpy(a+2, a, n); memmove(b+2, b, n);
 printf("memcpy (chevauchement)  : %s\nmemmove (chevauchement) : %s\n", a, b);
 return 0;}
```

### `overlap2.c`

```c
#include <string.h>
#include <stdio.h>
int main(void){
 char big[300], ref[300]; volatile size_t n = 200;
 for (int i=0;i<300;i++) big[i]=ref[i]='a'+i%26;
 memcpy(big+1, big, n); memmove(ref+1, ref, n);
 printf("n=200, dst=src+1 : memcpy %s memmove\n", memcmp(big,ref,300)?"DIFFERE de":"identique a");
 for (int i=0;i<300;i++) big[i]=ref[i]='a'+i%26;
 memcpy(big, big+1, n); memmove(ref, ref+1, n);
 printf("n=200, dst=src-1 : memcpy %s memmove\n", memcmp(big,ref,300)?"DIFFERE de":"identique a");
 return 0;}
```

### `nul.c`

```c
#include <string.h>
#include <stdio.h>
#include <stdlib.h>
int main(int ac, char **av){
 volatile char *np = NULL; (void)ac;
 if (av[1][0]=='1') printf("strlen(NULL) = %zu\n", strlen((char*)np));
 if (av[1][0]=='2') { char d[4]; memcpy(d, (char*)np, 3); puts("memcpy(d,NULL,3) n'a pas crashe"); }
 if (av[1][0]=='3') { printf("memcpy(NULL,NULL,0) -> %p\n", memcpy((char*)np,(char*)np,0)); }
 if (av[1][0]=='4') { char d[4]="abc"; printf("memcpy(d,NULL,0) -> d=\"%s\"\n", (char*)memcpy(d,(char*)np,0)); }
 if (av[1][0]=='5') { free((void*)np); puts("free(NULL) : rien"); }
 return 0;}
```

### `wr.c`

```c
#include <unistd.h>
#include <stdio.h>
#include <errno.h>
#include <string.h>
#include <limits.h>
int main(void){
 ssize_t r = write(-1, "a", 1); printf("write(-1,\"a\",1) = %zd, errno = %s\n", r, strerror(errno));
 r = write(1, "abc", 0); printf("write(1,\"abc\",0) = %zd\n", r);
 r = write(42, "a", 1); printf("write(42,...) = %zd, errno = %s\n", r, strerror(errno));
 volatile int n = INT_MIN; int m = -n; printf("INT_MIN=%d, -INT_MIN=%d\n", n, m);
 long l = n; printf("-(long)INT_MIN = %ld\n", -l);
 return 0;}
```

### `fuite.c`

```c
#include <stdlib.h>
#include <string.h>
struct boite { char *nom; };
int main(void){
 struct boite *b = malloc(sizeof *b);
 b->nom = strdup("tripouille");
 char *s = malloc(42); (void)s;
 b = NULL;
 return 0;}
```

### `usable.c`

```c
#include <malloc.h>
#include <stdlib.h>
#include <stdio.h>
int main(void){ size_t t[]={1,2,11,24,25,40,42000}; for (int i=0;i<7;i++){ void *p=malloc(t[i]); printf("malloc(%zu) -> malloc_usable_size = %zu\n", t[i], malloc_usable_size(p)); free(p);} return 0;}
```

### `cb.c`

```c
#include <stdlib.h>
#include <stdio.h>
static int	croissant(const void *a, const void *b) { return (*(const int *)a - *(const int *)b); }
static int	decroissant(const void *a, const void *b) { return (*(const int *)b - *(const int *)a); }
int main(void){
 int t[] = {3, 1, 2};
 int (*f)(const void *, const void *) = croissant;
 qsort(t, 3, sizeof *t, f); printf("%d %d %d\n", t[0], t[1], t[2]);
 qsort(t, 3, sizeof *t, decroissant); printf("%d %d %d\n", t[0], t[1], t[2]);
 printf("sizeof(void *)=%zu sizeof(size_t)=%zu sizeof(int)=%zu sizeof(long)=%zu\n", sizeof(void *), sizeof(size_t), sizeof(int), sizeof(long));
 return 0;}
```

### Bibliothèque factice (concept 3)

`un.c` :

```c
int	double_it(int x)
{
	return (x * 2);
}
```

`deux.c` :

```c
static int	aide(int x)
{
	return (x + 1);
}

int	plus_un(int x)
{
	return (aide(x));
}
```

`main.c` :

```c
#include <stdio.h>
int double_it(int x);
int main(void){ printf("%d\n", double_it(21)); return 0; }
```

Commandes : `cc -Wall -Wextra -Werror -c un.c deux.c`, `ar rcs libdemo.a un.o deux.o`, `ar t libdemo.a`, `nm libdemo.a`, `cc main.c -L. -ldemo -o prog`, `cc -L. -ldemo main.c -o prog2`. Le test de relink a utilisé un Makefile minimal de deux règles, volontairement non reproduit ici : écrire son Makefile fait partie du rendu.
