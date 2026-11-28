# push_swap : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les idées, les compromis et les mesures ; on fait expérimenter avec des **traces sur de petites piles**, un **simulateur d'opérations écrit pour l'expérience** (en awk, il applique une suite d'opérations **donnée** et compte), les outils du shell (`shuf`, `seq`, `wc -l`), les **originaux** de la libc pour comparer (`atoi`, `strtol`, `read`) et valgrind. On ne donne **jamais** la solution ni de code qui résout une partie du sujet : pas de code qui trie, qui choisit les opérations, qui calcule un coût, qui valide les arguments, ni de séquence d'opérations qui trie une famille de cas (par exemple « les 6 ordres de 3 nombres »). Les seules séquences données sont celles **du sujet et de la feuille de correction**. Voir §5.C « Règle anti-corrigé ».
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet **v10.1** fourni par l'auteur (version de l'intra). Il est **identique octet pour octet** aux deux copies publiques trouvées (§1.1).
> - **[fiche]** : lu dans la copie publique de la feuille de correction (dépôt `wormav/42_eval`, ajoutée le 2025-01-30, date de la capture inconnue), recoupée avec le gitbook 42-guide (voir 2.1).
> - **[v1.2]** : lu dans un **autre** sujet push_swap, « Version: 1.2 » (PDF du 2026-06-19), sans doute celui du nouveau cursus (42next) : voir 1.7. Jamais utilisé comme référence pour le sujet classique.
> - **[man]** : lu dans une man page (manpages-dev 5.10 d'Ubuntu 22.04, lien jammy en §3), le standard C (brouillon **N1570**) ou un manuel officiel (valgrind).
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous.
> - **[lu]** : lu dans le code ou le README d'un tester public.
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-11-07. **Sujet** : la v10.1 de l'intra (fournie par l'auteur) fait foi. **Feuille de correction** : copie publique non datée, **à revérifier sur l'intra** quand l'auteur la fournit.
>
> **Banc de test** : image `horizon-docs-verif-libft:22.04-amd64` (Ubuntu 22.04, `build-essential valgrind libbsd-dev clang make binutils`, Dockerfile `scripts/verifier-docs-libft.Dockerfile`), lancée avec `--platform linux/amd64 --network none`, dossier des programmes monté **en lecture seule**, sous `bash --posix`, travail dans `"$(mktemp -d)"`. Sur un Mac à puce Apple, donc **émulée par Rosetta**. `cc` = gcc **11.4.0**, glibc **2.35**, valgrind **3.18.1**, `awk` = **mawk**. C'est la référence : le cluster est en Linux x86_64 [déduit, comme pour les cartes précédentes]. Programmes et commande en Annexe A ; une seule exécution, sortie relue en entier.
>
> **Rosetta et les fd** (carte get_next_line) : sous émulation, les fd 3 à 11 sont déjà ouverts dans chaque process. Aucune expérience de cette carte n'affiche de numéro de fd : sans effet ici. Pas de banc arm64 ni macOS pour ce projet : aucun résultat ne dépend de l'architecture, sauf `sizeof(long)` (8 sur Linux x86_64 et sur macOS arm64 [déduit]).

---

## 1. Sujet

### 1.0 Version de l'intra : 10.1 (PDF fourni par l'auteur) [sujet]

Le PDF fait 19 pages (créé le 2025-12-15). Titre « Push_swap », sous-titre « Because Swap_push doesn't feel as natural », « Version: 10.1 ». Résumé : « In this project, you will sort data in a stack using a limited set of instructions, aiming to achieve the lowest possible number of actions. To succeed, you will need to work with various algorithms and choose the most appropriate one for optimized data sorting. »

| Chapitre | Titre | Page |
|---|---|---|
| I | Foreword (« hello world » en neuf langages) | 2 |
| II | Introduction | 4 |
| III | Objectives | 5 |
| IV | Common Instructions | 6 |
| V | AI Instructions | 8 |
| VI | Mandatory part (VI.1 The rules, VI.2 Example, VI.3 The "push_swap" program, VI.4 Benchmark) | 10 |
| VII | Readme Requirements | 15 |
| VIII | Bonus part (VIII.1 The "checker" program) | 16 |
| IX | Submission and peer-evaluation | 18 |

**Ce qui change par rapport aux projets précédents (libft v19.3, ft_printf v12.1, get_next_line v14.3)** :
- **Un programme**, pas une fonction ni une bibliothèque : `push_swap`, qui lit ses **arguments** (`argv`) et écrit sur stdout [sujet].
- **La libft est autorisée** (comme ft_printf, l'inverse de get_next_line), et **ft_printf** aussi : « ft_printf or any equivalent YOU coded » [sujet].
- **Le Makefile revient** : `NAME, all, clean, fclean, re`, pas de relink ; règle `bonus` pour le `checker` [sujet].
- **La note dépend d'une mesure** : le nombre d'opérations affichées, comparé à des seuils (VI.4 et fiche). C'est le premier projet du tronc commun où « ça marche » ne suffit pas [déduit].
- Chapitre III : « Writing a sorting algorithm is always a crucial step in a developer's journey. It is often the first encounter with the concept of complexity. » ; « The learning objectives of this project are rigor, proficiency in C, and the application of basic algorithms, with a particular focus on their complexity. » ; « The most efficient sorting method can vary depending on the arrangement of integers. » [sujet]

### 1.1 Versions trouvées (copies publiques)

| Copie | Version | Date (PDF / dépôt) | Remarque |
|---|---|---|---|
| `sknefi/42_subjects`, `02.pushswap.en.subject.pdf` (<https://github.com/sknefi/42_subjects>) | **10.1**, 19 p. | PDF 2025-12-15 ; commit 2026-03-03 (« snapshot 03.03.2026 ») | MD5 `16470a0e5c053f36e2d084d28e962740` |
| `Quentin-Kaedehara/42-Subjects-New-Common-Core-2026-Python`, `Cercle_1/Push_swap.pdf` (<https://github.com/Quentin-Kaedehara/42-Subjects-New-Common-Core-2026-Python>) | **10.1**, 19 p. | PDF 2025-12-15 ; commit 2026-08-20 | même MD5 |
| PDF de l'intra fourni par l'auteur | **10.1**, 19 p. | PDF 2025-12-15 | **même MD5** : aucun écart entre l'intra et les copies |
| `fsalinas96/Push_Swap`, `en.subject.pdf` | **1.0**, 22 p. | PDF 2025-11-27 | **autre sujet** (binôme, quatre stratégies) : 1.7 |
| `0xfarco/push_swap`, `SimaLeSeul/Push_Swap-42` | **1.2**, 22 p. | PDF 2026-06-19 ; dépôts actifs en novembre 2026 | même MD5 entre eux (`fd3b7b34…`) ; **autre sujet** : 1.7 |

- Je n'ai pas reconstitué l'historique des numéros de la lignée classique (des copies « v6 » existent dans des dépôts d'étudiants) : la v10.1 est la référence.
- Le dépôt « New Common Core 2026 » range la **v10.1** dans son « Cercle 1 » : un indice que la v10.1 sert aussi au nouveau tronc commun, contradictoire avec l'hypothèse de 1.7 [à vérifier, §5.A.1].

### 1.2 Partie obligatoire (v10.1) [sujet]

**Les règles (VI.1)**, mot pour mot :
- « You have 2 stacks named a and b. »
- « At the beginning: The stack a contains a random number of unique negative and/or positive integers. The stack b is empty. »
- « The goal is to sort the numbers in stack a in ascending order. »

| Op. | Définition (mot pour mot) |
|---|---|
| `sa` | « (swap a): Swap the first 2 elements at the top of stack a. Do nothing if there is only one element or none. » |
| `sb` | « (swap b): Swap the first 2 elements at the top of stack b. Do nothing if there is only one element or none. » |
| `ss` | « sa and sb at the same time. » |
| `pa` | « (push a): Take the first element at the top of b and put it at the top of a. Do nothing if b is empty. » |
| `pb` | « (push b): Take the first element at the top of a and put it at the top of b. Do nothing if a is empty. » |
| `ra` | « (rotate a): Shift up all elements of stack a by 1. The first element becomes the last one. » |
| `rb` | « (rotate b): Shift up all elements of stack b by 1. The first element becomes the last one. » |
| `rr` | « ra and rb at the same time. » |
| `rra` | « (reverse rotate a): Shift down all elements of stack a by 1. The last element becomes the first one. » |
| `rrb` | « (reverse rotate b): Shift down all elements of stack b by 1. The last element becomes the first one. » |
| `rrr` | « rra and rrb at the same time. » |

**Exemple (VI.2)** : `2 1 3 6 5 8` trié par `sa`, `pb pb pb`, `ra rb` (« equiv. to rr »), `rra rrb` (« equiv. to rrr »), `sa`, `pa pa pa` : « The integers in stack a get sorted in 12 instructions. Can you do better? » [sujet]. Rejoué au simulateur : 12 opérations, `a` triée, `b` vide ; écrit avec `rr` et `rrr`, **10** lignes [testé]. Le sujet précise « we'll consider that both stacks grow from the right » alors que ses schémas montrent le sommet **en haut** de chaque colonne : à ne pas recopier tel quel dans une page [déduit].

**Tableau du programme (VI.3)** :

| | |
|---|---|
| Program Name | `push_swap` |
| Files to Submit | `Makefile, *.h, *.c` |
| Makefile | `NAME, all, clean, fclean, re` |
| Arguments | `stack a: A list of integers` |
| External Function | `read, write, malloc, free, exit` ; « ft_printf or any equivalent YOU coded » |
| Libft authorized | Yes |
| Description | Sort stacks |

Règles (liste exacte) :
- « You have to turn in a Makefile which will compile your source files. It must not relink. »
- « Global variables are forbidden. »
- « You have to write a program named push_swap that takes as an argument the stack a formatted as a list of integers. The first argument should be at the top of the stack (be careful about the order). »
- « The program must display the shortest sequence of instructions needed to sort stack a with the smallest number at the top. »
- « Instructions must be separated by a '\n' and nothing else. »
- « The goal is to sort the stack with the lowest possible number of operations. During the evaluation process, the number of instructions found by your program will be compared against a limit: the maximum number of operations tolerated. If your program either displays a longer list or if the numbers aren't sorted properly, your grade will be 0. »
- « If no parameters are specified, the program must not display anything and should return to the prompt. »
- « In case of error, it must display "Error" followed by an '\n' on the standard error. Errors include, for example: some arguments not being integers, some arguments exceeding the integer limits, and/or the presence of duplicates. »

Exemples du sujet : `./push_swap 2 1 3 6 5 8` → `sa pb pb pb sa pa pa pa` (8 lignes ; rejoué au simulateur : trié [testé]) ; `./push_swap 0 one 2 3` → `Error`. Puis : « During the evaluation process, a binary will be provided in order to properly check your program. » : `ARG="4 67 3 87 23"; ./push_swap $ARG | wc -l` → `6` ; `ARG="4 67 3 87 23"; ./push_swap $ARG | ./checker_OS $ARG` → `OK`. « If the program checker_OS displays "KO", it means that your push_swap came up with a list of instructions that doesn't sort the numbers. » Encadré : « The checker_OS program is available in the resources of the project in the intranet. » [sujet]

**Benchmark (VI.4)**, mot pour mot :
- « For maximum project validation (100%) and eligibility for bonuses, you must: Sort 100 random numbers in fewer than 700 operations. Sort 500 random numbers in no more than 5500 operations. »
- « For minimal project validation (which implies a minimum grade of 80%), you can succeed with different averages: 100 numbers in under 1100 operations and 500 numbers in under 8500 operations ; 100 numbers in under 700 operations and 500 numbers in under 11500 operations ; 100 numbers in under 1300 operations and 500 numbers in under 5500 operations ; ... »
- « All of this will be verified during your evaluation. »
- Encadré : « If you wish to complete the bonus part, you must thoroughly validate the project with each benchmark step achieving the highest possible score. »

**Ce que le sujet ne dit pas** (pour ne rien lui attribuer) [sujet ; relu en entier] :
- Aucun seuil pour **3** ou **5** nombres : ils viennent de la **fiche** (2.1).
- Rien sur un argument qui contient **plusieurs nombres** (`./push_swap "3 2 1"`) pour `push_swap`. Seul l'encadré du `checker` dit : « It is mandatory to manage errors but it is up to you to decide how you want to parse the arguments. »
- Rien sur `+42`, `-0`, `00042`, les espaces autour d'un nombre, la chaîne vide (sauf l'exemple du checker `./checker "" 1` → `Error`).
- Rien sur la **durée** d'exécution (seul le nombre d'opérations est mesuré). Des testers ont un délai (2.2).
- « the shortest sequence » est un idéal : la note se joue sur des **seuils**, pas sur l'optimalité [sujet ; déduit]. Trouver la suite la plus courte pour 100 nombres n'est demandé par personne.
- Rien sur une liste **déjà triée** : la fiche exige 0 instruction (2.1).

### 1.3 Fonctions externes autorisées [sujet]

`read`, `write`, `malloc`, `free`, `exit`, plus « ft_printf or any equivalent YOU coded » et la libft. **Ni `atoi` ni `strtol` de la libc** : la conversion des arguments se recode (ou vient de sa libft : le `ft_atoi` de libft v19.3 imite `atoi`, qui ne détecte pas les dépassements, carte libft §2.3) [sujet ; déduit]. `read` ne sert qu'au `checker` (lire les opérations sur stdin) [déduit].

### 1.4 Bonus (chapitre VIII) [sujet]

« Due to its simplicity, this project offers limited opportunities for additional features. However, why not create your own checker? »

| | |
|---|---|
| Program Name | `checker` |
| Files to Submit | `*.h, *.c` |
| Makefile | `bonus` |
| Arguments | `stack a: A list of integers` |
| External Function | `read, write, malloc, free, exit` ; ft_printf maison |
| Libft authorized | Yes |
| Description | Execute the sorting instructions |

- « Write a program named checker that takes as an argument the stack a formatted as a list of integers. The first argument should be at the top of the stack (be careful about the order). If no argument is given, it stops and displays nothing. »
- « It will then wait and read instructions from the standard input, with each instruction followed by '\n'. Once all the instructions have been read, the program has to execute them on the stack received as an argument. »
- « If after executing those instructions, the stack a is actually sorted and the stack b is empty, then the program must display "OK" followed by a '\n' on the standard output. »
- « In every other case, it must display "KO" followed by a '\n' on the standard output. »
- « In case of error, you must display "Error" followed by a '\n' on the standard error. Errors include for example: some arguments are not integers, some arguments are bigger than an integer, there are duplicates, an instruction doesn't exist and/or is incorrectly formatted. »
- Exemples : `./checker 3 2 1 0` + `rra pb sa rra pa` → `OK` ; + `sa rra pb` → `KO` ; `./checker 3 2 one 0` → `Error` ; `./checker "" 1` → `Error` (les deux premiers rejoués au simulateur [testé]).
- Encadré : « You DO NOT have to reproduce the exact same behavior as the provided binary. It is mandatory to manage errors but it is up to you to decide how you want to parse the arguments. »
- Encadré : « The bonus part will only be assessed if the mandatory part is perfect. Perfect means the mandatory part has been fully completed and functions without errors. In this project, this entails validating all benchmarks without exception. »

### 1.5 Chapitres V, VII, IX [sujet]

- **V « AI Instructions »** : même texte que les sujets précédents ; exemple de bonne pratique propre à ce sujet : « I ask AI: "How do I test a sorting function?" It gives me a few ideas. I try them out and review the results with a peer. »
- **VII « Readme Requirements »** : `README.md` à la racine, première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. », sections « Description », « Instructions », « Resources » (avec l'usage de l'IA). « Any required additions will be explicitly listed below. » : **rien n'est listé** dans la v10.1 (la v1.2 ajoute l'explication des algorithmes, 1.7).
- **IX « Submission and peer-evaluation »** : paragraphe sur la modification en soutenance, identique à get_next_line (« a minor behavior change, a few lines of code to write or rewrite, or an easy-to-add feature », « feasible within a few minutes », « if it is mentioned in the evaluation guidelines »).

### 1.6 Règles communes (chapitre IV) qui comptent ici [sujet]

- Norm, bonus compris ; une erreur de norme = 0.
- « Your functions should not quit unexpectedly (segmentation fault, bus error, double free, etc.) except for undefined behavior. »
- « All heap-allocated memory must be properly freed when necessary. Memory leaks will not be tolerated. » : y compris sur le chemin « Error » (concept 9).
- Makefile `cc -Wall -Wextra -Werror`, sans relink ; « If your project allows you to use your libft, you must copy its sources and its associated Makefile into a libft folder. Your project's Makefile must compile the library by using its Makefile, then compile the project. »
- Bonus dans des fichiers `_bonus.{c/h}` « unless the subject specifies otherwise » ; le tableau du checker ne précise rien d'autre que `*.h, *.c` [sujet ; déduit : la règle `_bonus` s'applique].

### 1.7 L'autre sujet : push_swap « Version 1.2 » (probablement 42next) [v1.2]

Trouvé dans trois dépôts actifs en novembre 2026 (1.1). **Ce n'est pas une version plus récente de la v10.1, c'est un autre sujet** :
- « This is a group activity to be completed by exactly 2 learners. »
- « you must implement four distinct sorting strategies and integrate them into your push_swap program » : simple en O(n²), moyenne en O(n√n), complexe en O(n log n), et une **adaptative** qui choisit selon une **mesure de désordre** (proportion de paires inversées, entre 0 et 1, pseudo-code donné au §VI.3.2 du sujet, non recopié ici), avec des seuils 0,2 et 0,5.
- « When you state a complexity class, it must reflect the cost measured in number of Push_swap operations generated, not the theoretical complexity of a classical array-based algorithm. »
- Sélecteurs `--simple`, `--medium`, `--complex`, `--adaptive` (défaut) et mode `--bench` (désordre, stratégie, nombre total et par opération, sur **stderr**).
- Seuils : 100 nombres « Less than 2000 operations to pass », 1500 « good », 700 « excellent » ; 500 nombres 12000 / 8000 / 5500.
- README : « A detailed explanation and justification of the algorithms selected for this project must also be included. »
- Mêmes onze opérations, même checker en bonus, mêmes fonctions autorisées.
- Écart v1.0 → v1.2 : régime de faible désordre « O(n) » devenu « O(n²) », fautes corrigées [lu, `diff` des deux textes].

Le registre d'Horizon connaît deux slugs : `42cursus-push_swap` et `42next-push_swap` (`src/partage/rncp/regles.ts`). L'association « v10.1 = classique, v1.2 = 42next » est une **hypothèse** [déduit] ; le dépôt « New Common Core 2026 » range pourtant la v10.1 dans son « Cercle 1 ». **Décision §5.B.1.** Si les deux sujets coexistent, la plupart des concepts ci-dessous servent aux deux ; la mesure de désordre et les quatre stratégies demanderaient une page de plus (§5.B.1).

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, dossier `Cursus/Push_swap` (<https://github.com/wormav/42_eval/tree/main/Cursus/Push_swap>), commit unique du 2025-01-30. Deux transcriptions HTML (`index.html`, et `push_swap.html` annoncée « ⚠️ New evaluation is available here ⚠️ ») : **même texte** (le `diff` ne montre que la mise en forme et un bloc « Conclusion » de flags en plus dans la seconde). L'image `img/all.jpg` (540 × 11 627) est un **rendu** de cette page, pas une capture de l'intra, sans métadonnées de date : **date de la fiche inconnue**. Recoupée avec le gitbook 42-guide (<https://42-guide.gitbook.io/42-guide/core-curriculum/rank-02/push-swap/push-swap-eval-question>) : mêmes sections, mêmes seuils, même texte résumé. Pièces jointes listées : `subject.pdf`, `checker_Mac`, `checker_linux`. En anglais. Contenu [fiche] :

- **Introduction et Guidelines** : les mêmes que les projets précédents (dépôt cloné dans un dossier vide, alias, flags), et « You must also verify the absence of memory leaks. Any memory allocated on the heap must be properly freed before the end of execution. You are allowed to use any of the different tools available on the computer, such as leaks, valgrind, or e_fence. »
- **Memory leaks** (Yes/No) : « Throughout the defence, pay attention to the amount of memory used by push_swap (using the command top for example) in order to detect any anomalies and ensure that allocated memory is properly freed. If there is one memory leak (or more), the final grade is 0. »
- **Error management** (Yes/No) : « Run push_swap with non numeric parameters. The program must display "Error". » ; « with a duplicate numeric parameter » ; « with only numeric parameters including one greater than MAXINT » ; « without any parameters. The program must not display anything and give the prompt back. »
- **Identity test** (Yes/No) : `./push_swap 42`, `./push_swap 2 3`, `./push_swap 0 1 2 3`, `./push_swap 0 1 2 3 4 5 6 7 8 9`, et « 'Between 0 and 9 randomly sorted values chosen>' » : « The program should display nothing (0 instruction). »
- **Simple version** (Yes/No) : `ARG="2 1 0"` : `OK` et « the size of the list of instructions from push_swap is 2 OR 3 » ; puis « 'Between 0 and 3 randomly values chosen' » : « between 0 AND 3 ». Texte ambigu : je le lis « 3 valeurs au hasard, de 0 à 3 opérations » [déduit].
- **Another simple version** (Yes/No) : `ARG="1 5 2 4 3"` : « isn't more than 12. Kudos if the size of the list of instructions is 8. » ; puis 5 valeurs au hasard, « isn't more than 12 », « You'll have to specifically check that the program wasn't developed to only answer correctly on the test included in this scale. You should repeat this test couple of times with several permutations before you validate it. »
- **Middle version** (note 0 à 5) : 100 valeurs au hasard ; « less than 700: 5 », « less than 900: 4 », « less than 1100: 3 », « less than 1300: 2 », « less than 1500: 1 ».
- **Advanced version** (note 0 à 5) : 500 valeurs (« One is not called John/Jane Script for nothing ») ; « less than 5500: 5 », « less than 7000: 4 », « less than 8500: 3 », « less than 10000: 2 », « less than 11500: 1 ».
- **Bonus** (« if and only if your mandatory part is EXCELLENT », « your error management needs to be flawless, even in cases of twisted or bad usage ») :
  - **Checker program - Error management** : mêmes quatre cas que push_swap, plus « write an action that doesn't exist during the instruction phase » et « write an action with one or several spaces before and/or after the action » → `Error` ;
  - **False tests** : `./checker 0 9 1 8 2 7 3 6 4 5` puis `[sa, pb, rrr]` → `KO` (rejoué au simulateur : `a` non triée, `b` = `9` [testé]) ; puis une liste au choix qui ne trie pas → `KO` ; « Don't forget to press CTRL+D to stop reading during the intruction phase. » ;
  - **Right tests** : `./checker 0 1 2` puis CTRL+D sans instruction → `OK` ; `./checker 0 9 1 8 2` puis `[pb, ra, pb, ra, sa, ra, pa, pa]` → `OK` (rejoué : trié en 8 [testé]) ; puis une liste au choix qui trie.
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Invalid compilation, Norme, Cheat, Crash, Concerning situation, Leaks, Forbidden function, Can't support / explain code.

**Écarts entre le sujet v10.1 et la fiche** (à dire dans la Vue d'ensemble) [sujet ; fiche ; déduit] :
| Point | Sujet v10.1 | Fiche |
|---|---|---|
| 500 nombres, meilleure note | « no more than 5500 » (5500 passe) | « less than 5500: 5 » (5500 ne passe pas) |
| 100 nombres, meilleure note | « fewer than 700 » | « less than 700: 5 » (concordant) |
| Seuils 3 et 5 nombres | aucun | 2 ou 3 pour `2 1 0`, ≤ 3 pour 3 valeurs, ≤ 12 pour 5 |
| Dépassement | « exceeding the integer limits » (les deux bornes) | « greater than MAXINT » seulement (le côté négatif n'est pas testé par la fiche, mais l'est par laisarena, 2.2) |
| Barème | 100 % = < 700 et ≤ 5500 ; « 80 % » = trois combinaisons et « ... » | deux notes de 0 à 5 (100 et 500 nombres) |
| Combinaisons « 80 % » traduites en points de la fiche | (1100, 8500) = 3 + 3 ; (700, 11500) = 5 + 1 ; (1300, 5500) = 2 + 5 | la troisième fait 7 points, les deux autres 6 : la règle exacte (moyenne ? total ≥ 6 ?) n'est pas écrite [à vérifier sur l'intra] |
| Modification en soutenance | possible « if it is mentioned in the evaluation guidelines » | rien dans la copie (antérieure ou non à la v10.1 ?) [à vérifier] |

Conséquences [déduit] :
- « Kudos if … 8 » n'est **pas** un seuil : seul « isn't more than 12 » compte.
- Le correcteur **change les entrées** (« several permutations ») : un programme qui ne marche que sur `1 5 2 4 3` échoue.
- « using the command top » : la fiche n'impose pas valgrind ; mais un seul leak = 0.
- La fiche teste le bonus **seulement** si l'obligatoire est parfait, ce qui veut dire, d'après le sujet, < 700 et ≤ 5500 (ou < 5500 pour la fiche).

### 2.2 Testers et visualiseurs publics

| Outil | URL | Ce qu'il fait réellement | Remarques |
|---|---|---|---|
| **push_swap_visualizer** (o-reo) | <https://github.com/o-reo/push_swap_visualizer> | Interface graphique (C++17, SFML, ImGui, CMake) : tire des valeurs, lance **votre** `push_swap`, rejoue les opérations pas à pas en barres [lu, README] | Le plus cité (406 étoiles), dernier push 2024-02-18. Dépendances lourdes (paquets X11/GL listés pour Debian) ; non compilé ici. Ne contient pas de solution d'après le README (il lance le programme de l'étudiant) [déduit ; arborescence non lue en entier]. |
| **Push-Swap-Tester** (gemartin99) | <https://github.com/gemartin99/Push-Swap-Tester> | `push_swap_test_linux.sh` : ~45 cas d'erreur (`"a"`, `""`, `"0 0"`, `"-01 -001"`, `"8 008 12"`, `"1 +1 -1"`, `"0 -0 1 -1"`, `"2147483648"`, `"-2147483649"`, `"-"`, `"+"`, `"--123 1 321"`, `"3+3"`…), tailles 2 à 5 exhaustives, séries de 100 et 500 (200 par défaut), min/max/moyenne, bonus, visualiseur « pro checker » (ailopez-o) [lu] | Dernier push 2024-12-09. **Ses tests de fuite ne détectent rien** : `R=$(valgrind --leak-check=full ./push_swap $ARG …); R=$?` sans `--error-exitcode` → valgrind rend le code du programme, 0 même avec une fuite (« When set to the default value (zero), the return value from Valgrind will always be the return value of the process being simulated » [man valgrind] ; vérifié au banc, concept 9 [testé]). Une partie de ses tests de fuite lance même valgrind sur `checker_linux`, pas sur `push_swap` [lu, lignes 3549 et suivantes]. Embarque des binaires `checker_linux`/`checker_Mac` (copies tierces). |
| **push_swap_tester** (laisarena) | <https://github.com/laisarena/push_swap_tester> | `tester.sh` : erreurs (`3 aa 1`, `3 3 1`, `3 1 2147483648`, `3 1 -2147483649`), identité, 2, 3, 5 nombres, 100 nombres tirés dans **-50..49**, 500 dans **0..499** ; compare la sortie `2>&1` à la chaîne exacte `Error` [lu] | Dernier push 2022-04. Tire des **intervalles contigus** : un programme qui supposerait des valeurs 0..n-1 passerait ici et pas en soutenance (« random valid values ») [déduit]. Utilise `ruby` pour mélanger si présent [lu]. |
| **push_swap_tester** (LeoFu9487, 42 Lyon) | <https://github.com/LeoFu9487/push_swap_tester> | `basic_test.sh` (erreurs, identité, 3 et 5), `loop.sh <taille> <fois>`, `debug.sh` (affiche les piles), verdicts OK/KO/TLE (délai) [lu, README] | Dernier push 2023-10. Le dossier `files/` contient un `algo.cpp` et une libft : **non lus** ; à vérifier qu'ils ne contiennent pas un solveur avant de recommander l'outil [à vérifier]. |
| **complexity** (SimonCROS) | <https://github.com/SimonCROS/push_swap_tester> | `./complexity [-s seed] <nombres> <itérations> [objectif] [checker]` : moyenne, pire, meilleur cas sur N tirages ; graine reproductible ; README en français [lu] | Le plus récent (push 2025-11-29, v2 bêta). Écrit en C++, à compiler. |
| Francinette (fsoares) | <https://github.com/xicodomingues/francinette> | — | Archivé (2024-12-06) ; pas de module push_swap repéré [à vérifier]. |
| `checker_linux` / `checker_Mac` | intra (pièces jointes de la fiche) | Le binaire officiel : `OK`/`KO`/`Error` | Le lien de la fiche (`cdn.intra.42.fr/document/document/20814/checker_linux`) rend **403** hors session. Les copies des dépôts de testers ont des **MD5 différents** (gemartin99 `6f152064…`, 38 Ko ; laisarena `09ac6103…`, 1,6 Mo) : provenance non établie, **non exécutées** ici. Les pages renvoient au binaire de l'intra. |

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes sur `atoi`, `strtol`, `read`, `wc`, `shuf`, le shell ou valgrind sont **[testé]** (Annexe A). Les lignes sur les opérations sont rejouées au **simulateur** (qui applique des suites données). Les lignes sur ce que doit faire `push_swap` viennent du sujet, de la fiche ou des testers.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| Ordre des arguments | Le premier argument est le **sommet** de `a` [sujet] | « be careful about the order » : `./push_swap 1 2 3` est déjà trié, `./push_swap 3 2 1` non. |
| Opération sans effet | `sa`, `ra`, `rra` sur une pile d'un élément, `pa` avec `b` vide, `sb`/`rrb` avec `b` vide : rien ne bouge, mais **la ligne compte** (6 lignes affichées, piles inchangées) | « Do nothing if… » [sujet] : l'opération est valide, elle coûte une ligne pour rien. |
| `ra` puis `rra` | Retour à l'état de départ, 2 lignes | Deux lignes perdues ; même chose pour `ra` répété n fois sur n éléments (4 `ra` sur 4 éléments : piles inchangées). |
| Amener un élément au sommet | Sur `10 20 30 40 50`, le 4e élément (`40`) arrive au sommet en `ra ra ra` (3 lignes) ou en `rra rra` (2 lignes), même état final | Le sens de rotation change le nombre d'opérations ; question de soutenance classique [déduit]. |
| `ss`, `rr`, `rrr` | `pb pb ss` : 3 lignes ; `pb pb sa sb` : même état, 4 lignes ; l'exemple du sujet passe de 12 à 10 lignes avec `rr` et `rrr` | Une opération double compte **une** ligne [sujet : « sa and sb at the same time »]. |
| Opération mal écrite | `sx`, `sa ` (espace final), ligne vide : refusées par le simulateur | Pour le `checker`, la fiche exige `Error` sur une action inconnue ou entourée d'espaces [fiche]. |
| Compter avec `wc -l` | `printf 'sa\npb\n' \| wc -l` → **2** ; `printf 'sa\npb' \| wc -l` → **1** ; sortie vide → 0 | `wc -l` compte les `\n`. Une dernière opération sans `\n` n'est pas comptée, et le sujet exige « separated by a '\n' » ; l'exemple `\| wc -l` → `6` suppose un `\n` après chaque ligne [sujet ; déduit]. |
| `Error` et le pipe | `printf 'Error\n' >&2` dans un pipe : `wc -l` → 0, `Error` reste à l'écran | L'erreur doit aller sur **stderr** [sujet] ; sur stdout, elle serait comptée comme une opération et lue par le checker. laisarena compare `2>&1` à `Error` exactement [lu]. |
| `ARG` avec ou sans guillemets | `ARG="4 67 3 87 23"; a $ARG` → **5** arguments ; `a "$ARG"` → **1** argument `[4 67 3 87 23]` | Le sujet et la fiche écrivent `$ARG` **sans** guillemets : le shell découpe. `./push_swap "3 2 1"` (un seul argument) : le sujet se tait pour `push_swap` (§5.B.4). |
| Chaîne vide | `a ""` → 1 argument `[]` ; `ARG=""; a $ARG` → **0** argument | `./push_swap ""` : gemartin99 attend `Error` [lu] ; `ARG=""; ./push_swap $ARG` : aucun argument, donc rien à afficher [sujet]. Le sujet donne `./checker "" 1` → `Error`. |
| Espaces dans un argument | `a " 1  2 "` → 1 argument `[ 1  2 ]` | Si on accepte plusieurs nombres par argument, que faire des espaces multiples ? Choix à justifier (§5.B.4). |
| `*` non protégé | Dans un dossier avec `f1 f2`, `a *` → 2 arguments `[f1] [f2]` | Le shell développe avant le programme ; à savoir pour lire un test de soutenance [déduit]. |
| `atoi("2147483648")` | **-2147483648** (glibc 2.35) ; `atoi("-2147483649")` → 2147483647 ; `atoi("4294967296")` → 0 | Un dépassement **accepté en silence** et transformé en un autre entier valide (voire en doublon). Le standard dit : « If the value of the result cannot be represented, the behavior is undefined » (N1570 7.22.1) [man ; testé]. |
| `strtol("2147483648")` | **2147483648**, `errno` = 0 (long sur 64 bits) ; `(int)` de ce résultat → -2147483648 | `strtol` ne signale `ERANGE` qu'au-delà de `LONG_MAX` (9223372036854775807) : la borne de l'`int` est à vérifier soi-même [man ; testé]. |
| `strtol` au-delà de `LONG_MAX` | `9223372036854775808`, `99999999999999999999` → `LONG_MAX`, `ERANGE` | « If an overflow occurs, strtol() returns LONG_MAX. In both cases, errno is set to ERANGE. » [man strtol(3)]. Un long 64 bits ne suffit donc pas à « attraper » tous les dépassements par un simple calcul [déduit]. |
| `INT_MIN` | `-2147483648` : `atoi` et `strtol` le lisent exactement | C'est un entier **valide** : le refuser serait une erreur [déduit]. Piège classique : calculer la valeur absolue en `int` avant d'appliquer le signe (2147483648 ne tient pas dans un `int`) [déduit]. |
| Caractères en trop | `strtol("12abc")` → 12, reste `abc` ; `"3+3"` → 3, reste `+3` ; `"42 "` → 42, reste ` ` ; `atoi` rend 12, 3, 42 sans rien signaler | « 12abc » n'est pas un entier : un convertisseur qui s'arrête au premier caractère non chiffre l'accepte en silence. |
| Signe seul, double signe | `"+"`, `"-"`, `"--1"`, `"+-1"` → 0, aucun chiffre lu (reste = toute la chaîne) | `atoi` rend **0** : « - » deviendrait le nombre 0. gemartin99 attend `Error` pour `-`, `+`, `--123` [lu]. |
| Espaces en tête | `strtol(" 42")` → 42 (« The string may begin with an arbitrary amount of white space ») | Le sujet ne dit pas si `" 42"` est valide (§5.B.4). |
| Bases et notations | `"0x1A"` → 0, reste `x1A` (base 10) ; `"1e3"` → 1, reste `e3` | Rien de cela n'est un entier décimal. |
| Doublons « déguisés » | `00042` → 42 ; `-0` et `0` → 0 ; `+42` → 42 | Un doublon se juge sur la **valeur**, pas sur l'écriture : gemartin99 attend `Error` pour `8 008 12`, `0 -0 1 -1`, `1 +1 -1`, `-01 -001` [lu ; déduit]. |
| Générer des entrées | `shuf -i 0-9999 -n 500` : 500 nombres, **0 doublon** ; `shuf -r -i 1-50 -n 20` : des doublons (3 au tirage relevé) | `shuf -i` tire **sans remise** [man shuf(1)] ; `-r` répète. Pour tester les erreurs, `-r` est utile ; pour mesurer, non. |
| Ligne de commande | 500 nombres de 0 à 9999 : 2 448 caractères ; `getconf ARG_MAX` = 2 097 152 | Aucune limite du shell n'est en jeu pour 500 nombres [testé]. |
| Opérations sur stdin (checker) | `printf 'sa\npb\npa\n'` dans un pipe : **un** `read` rend les 9 octets ; avec `read` de 4 : `sa\np`, `b\npa`, `\n` ; écrivain lent : `sa\n`, `p`, `b\n` ; dernière ligne sans `\n` : `sa\npb` | Un `read` ne rend pas « une opération » : une opération peut être coupée en deux `read` (carte get_next_line, concept 2). |
| Terminal (checker) | Via `script` : `sa⏎` → 3 octets, `pb⏎` → 3, Ctrl-D → 0 | Au clavier, une ligne par `read` ; la fiche fait taper les opérations puis CTRL+D. |
| Leak et code de retour de valgrind | Programme qui fuit 400 octets et rend 0 : valgrind rend **0** ; avec `--error-exitcode=42` → 42 | Un script qui juge les fuites sur `$?` sans `--error-exitcode` ne voit rien (gemartin99) [testé ; lu]. |
| `exit` sur erreur sans `free` | `exit(1)` depuis une fonction, bloc encore pointé par une variable de `main` : « still reachable: 400 bytes » ; `return` de `main` sans `free` : « definitely lost: 400 bytes » | Le chemin « Error » est un chemin comme un autre : la fiche demande que tout soit libéré « before the end of execution » (concept 9). |
| Mesure de désordre (v1.2) | — | N'existe que dans la v1.2 [v1.2] : ne pas en parler dans les pages du sujet classique. |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet push_swap v10.1 | PDF de l'intra (fourni par l'auteur) ; copies identiques : <https://github.com/sknefi/42_subjects> | Exigences exactes, benchmark | Source primaire. |
| R2 | Feuille de correction (copie wormav) | <https://github.com/wormav/42_eval/tree/main/Cursus/Push_swap> | Tests de soutenance, seuils 3/5/100/500, checker | Seule copie détaillée trouvée ; non datée. |
| R3 | Résumé de la fiche (42-guide) | <https://42-guide.gitbook.io/42-guide/core-curriculum/rank-02/push-swap/push-swap-eval-question> | Mêmes seuils | Recoupement de R2. |
| R4 | `strtol(3)`, `atoi(3)` (man-pages 5.10) | <https://manpages.ubuntu.com/manpages/jammy/man3/strtol.3.html>, <https://manpages.ubuntu.com/manpages/jammy/man3/atoi.3.html> | `ERANGE`, `LONG_MAX`, `endptr`, espaces en tête ; « atoi() does not detect errors » | **Comparaison** : ces fonctions sont interdites dans le projet, mais montrent ce qu'un bon convertisseur doit signaler. |
| R5 | Brouillon C11 (N1570) | <https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf> | 5.2.4.2.1 (`INT_MAX`, `INT_MIN`), 7.22.1 (UB de `atoi` hors limites), 6.3.1.3 (conversion vers un type signé plus petit : « implementation-defined ») | Source primaire pour le dépassement. |
| R6 | Manuel valgrind, options de base | <https://valgrind.org/docs/manual/manual-core.html> | `--error-exitcode` (« the return value from Valgrind will always be the return value of the process being simulated ») | Explique pourquoi certains testers ne voient pas les fuites. |
| R7 | Manuel Memcheck | <https://valgrind.org/docs/manual/mc-manual.html> | definitely lost / still reachable, `--errors-for-leak-kinds`, `--show-leak-kinds` | Lire un rapport ; carte get_next_line R11. |
| R8 | `shuf(1)` (coreutils, jammy) | <https://manpages.ubuntu.com/manpages/jammy/man1/shuf.1.html> | `-i LO-HI`, `-n`, `-r` | Générer des entrées sans doublon. |
| R9 | Wikipedia, « Sorting algorithm » / « Algorithme de tri » | <https://en.wikipedia.org/wiki/Sorting_algorithm>, <https://fr.wikipedia.org/wiki/Algorithme_de_tri> | Familles de tris, tableau des complexités, stabilité | Vue générale, sans rapport avec le modèle à deux piles : à transposer soi-même. |
| R10 | Wikipedia, « Comparison sort » | <https://en.wikipedia.org/wiki/Comparison_sort> | Borne inférieure log2(n!) ≈ n log2 n des tris par comparaison | Base du concept 6. |
| R11 | Wikipedia, « Big O notation » / « Comparaison asymptotique » | <https://en.wikipedia.org/wiki/Big_O_notation>, <https://fr.wikipedia.org/wiki/Comparaison_asymptotique> | O(n²), O(n log n), constantes cachées | Vocabulaire de complexité. |
| R12 | Wikipedia, « Radix sort » | <https://en.wikipedia.org/wiki/Radix_sort> | LSD/MSD, passes par chiffre ou par bit, coût proportionnel au nombre de passes | Idée générale ; ne parle pas de push_swap (vérifié). |
| R13 | Wikipedia, « Stack-sortable permutation » | <https://en.wikipedia.org/wiki/Stack-sortable_permutation> | Knuth (TAOCP vol. 1) : quels ordres une **seule** pile sait trier, motif 231 | Culture : pourquoi une pile seule ne suffit pas, et pourquoi le sujet donne deux piles et des rotations [déduit]. |
| R14 | Wikipedia, « Circular buffer » | <https://en.wikipedia.org/wiki/Circular_buffer> | Indices de début et de fin, rotation sans déplacer les données | Concept 8. |
| R15 | Wikipedia, « Inversion (discrete mathematics) » | <https://en.wikipedia.org/wiki/Inversion_(discrete_mathematics)> | Paires inversées, au plus n(n-1)/2 | Mesurer le « désordre » d'une entrée (utile aux deux sujets ; c'est la métrique imposée par la v1.2). |
| R16 | VisuAlgo, Sorting | <https://visualgo.net/en/sorting> | Animation des tris classiques (insertion, sélection, fusion, rapide, radix…) sur tableau | Visualiseur réputé (NUS), pour comprendre les idées **avant** de les transposer aux deux piles. |
| R17 | o-reo/push_swap_visualizer | voir 2.2 | Voir **son** programme travailler | À utiliser une fois qu'on a un `push_swap`. |
| R18 | Testers : gemartin99, laisarena, SimonCROS | voir 2.2 | Erreurs, séries de 100 et 500 | À lancer **après** ses propres tests ; limites connues (fuites, intervalles contigus). |
| R19 | Cartes d'Horizon | `docs/ressources/libft-carte.md` (`ft_atoi`, listes chaînées du bonus), `docs/ressources/get_next_line-carte.md` (concept 2 `read`, concept 7 valgrind), `docs/ressources/ft_printf-carte.md` | `read` sur un pipe, rapports valgrind, `ft_atoi` sans détection de dépassement | Les pages renvoient au lieu de répéter. |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| A. Y. Ogun, « Push Swap — A journey to find most efficient sorting algorithm » (Medium) | <https://medium.com/@ayogun/push-swap-c1f5d2d41e97> | Origine du nom « algorithme turc » (« Turk »), repris par beaucoup d'étudiants ; décrit l'algorithme **pas à pas** : un corrigé en prose. Page bloquée (403) pour le banc ; résumé lu dans les résultats de recherche. Les pages peuvent **nommer** l'idée (concept 7), pas renvoyer à l'article. |
| Articles et tutoriels « push_swap radix / chunks » (Medium, blogs, mintlify) | — | Décrivent ou donnent le code d'une solution complète ; écartés sans être listés un par un. |
| elijahkash/push_swap_gui | <https://github.com/elijahkash/push_swap_gui> | C'est une **implémentation** de push_swap (en Python) avec interface : contient une solution. |
| Dépôts d'étudiants (y compris ceux qui hébergent les copies du sujet) | (nombreux) | Corrigés. Les copies du sujet ont été lues dans les PDF seuls. |
| LeoFu9487/push_swap_tester | voir 2.2 | Gardé en 2.2 mais **pas recommandé** tant que `files/algo.cpp` n'est pas lu. |
| Binaires `checker_linux` des dépôts de testers | voir 2.2 | Provenance inconnue, MD5 différents : non exécutés. |

---

## 4. Concepts

Découpage en **10 pages**. L'ordre suit le travail d'un étudiant : comprendre le jeu (piles, opérations), lire les entrées, savoir mesurer, résoudre à la main les petits cas, puis comprendre **combien** d'opérations attendre avant de choisir une **famille** d'idées, la représentation en mémoire, la mémoire, et le bonus. Chaque page répond à au moins un piège de 2.3.

Les expériences se font dans le banc ou sur un poste Linux 42. Elles **appliquent** des suites d'opérations données (simulateur awk, Annexe A), **appellent** les originaux (`atoi`, `strtol`, `read`) ou des outils (`shuf`, `wc`, valgrind). Sauf mention contraire, chaque résultat attendu est **[testé]** en amd64.

**Atelier interactif** : le type `atelier` des pages n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Un atelier « deux piles » (cliquer une opération, voir les piles et le compteur) servirait à plusieurs pages : à décider (§5.B.6). À défaut, des étapes « prédis puis teste » avec le simulateur.

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de push_swap v10.1 | Ce que demande le sujet (et ce qu'il ne dit pas), benchmark, fiche, écarts sujet ↔ fiche, checker fourni, bonus. |
| 2 | `piles-et-operations` | Deux piles, onze opérations | Les opérations exactes, ce qui ne fait rien, opérations doubles, ordre des arguments, traces. |
| 3 | `arguments-et-erreurs` | Lire les arguments : entiers, dépassements, doublons, « Error » | `argv` et le shell, `atoi`/`strtol` comme références, `INT_MIN`/`INT_MAX`, doublons par valeur, stderr. |
| 4 | `mesurer-et-verifier` | Mesurer : compter, vérifier, générer des entrées | `wc -l`, `checker_OS`, `shuf`, séries, moyenne et pire cas, ce que la fiche mesure. |
| 5 | `petits-cas` | Petites piles : 2, 3 et 5 nombres | Les seuils de la fiche, compter les ordres possibles, raisonner à la main sans table de réponses. |
| 6 | `complexite-et-bornes` | Complexité : combien d'opérations attendre ? | O(n²) vs O(n log n), log2(n!), la borne propre au modèle (11 opérations), seuils 700/5500. |
| 7 | `familles-d-algorithmes` | Trois familles d'idées et leurs compromis | Rangs, radix par bits, découpage en blocs, coût minimal (« turc ») : idées, ordres de grandeur, compromis, sans recette. |
| 8 | `representer-une-pile` | Représenter une pile : tableau, tableau circulaire, liste chaînée | Coût de chaque opération selon la structure ; le nombre d'opérations affichées n'en dépend pas. |
| 9 | `memoire-et-sorties` | Mémoire : libérer sur tous les chemins, y compris « Error » | `exit` vs `return`, still reachable, `top`, code de retour de valgrind. |
| 10 | `bonus-checker` | Bonus : le checker et la lecture sur stdin | Lire des opérations avec `read`, lignes coupées, espaces, CTRL+D, OK/KO/Error. |

---

### Concept 1 : Vue d'ensemble de push_swap v10.1

**À comprendre**
1. On rend un **programme** `push_swap` (Makefile, `*.h`, `*.c`) qui reçoit des entiers en arguments, le premier au sommet de `a`, et **affiche** une suite d'opérations qui trie `a` par ordre croissant, le plus petit au sommet, `b` vide à la fin (le checker l'exige) [sujet].
2. Il ne trie pas « pour de vrai » une structure à rendre : ce qui est noté, c'est **la liste affichée**, rejouée par `checker_OS` (OK/KO) et comptée par `wc -l` [sujet].
3. Deux conditions : la liste **trie** et elle reste **sous un seuil**. Le sujet dit « your grade will be 0 » dans les deux cas ; la fiche, elle, note chaque section (0 point pour la section ratée) [sujet ; fiche].
4. Seuils : sujet « 100 % » = 100 nombres en moins de 700, 500 nombres en au plus 5500 ; fiche : notes de 0 à 5 par tranches (700/900/1100/1300/1500 et 5500/7000/8500/10000/11500), plus 3 nombres en 2 ou 3, 5 nombres en 12 au plus [sujet ; fiche]. Les écarts (5500 inclus ou non, 80 %) sont dans le tableau de 2.1.
5. Erreurs : `Error\n` sur **stderr** pour un argument non entier, hors des limites de l'`int`, ou en double ; rien du tout sans argument [sujet] ; une liste déjà triée → 0 opération [fiche].
6. Fonctions : `read, write, malloc, free, exit`, ft_printf maison, libft. Pas de globales [sujet].
7. Bonus : un `checker` qui lit des opérations sur stdin et répond OK/KO, évalué seulement si **tous** les seuils maximaux sont atteints [sujet].
8. README sans section imposée en plus des trois habituelles dans la v10.1 [sujet].

**Man pages** : aucune pour le jeu lui-même ; `man 1 wc`, `man 1 shuf`.

**Expériences**
1. Lire VI.1 et VI.2 ; rejouer l'exemple du sujet au simulateur avec trace : 12 opérations, `a: 1 2 3 5 6 8`, `b` vide. [testé]
2. Rejouer la sortie du sujet pour `./push_swap 2 1 3 6 5 8` (`sa pb pb pb sa pa pa pa`) : 8 opérations, triée. Quelle opération de l'exemple à 12 était inutile ? [testé ; la réponse se lit dans les deux traces]
3. Écrire **avant de coder** la liste des tests de la fiche (2.1) sous forme de commandes. [à faire par l'étudiant]

**Ce qu'on ne montre pas** : aucune stratégie, aucun ordre de grandeur « que fait la meilleure solution » au-delà des seuils.

**Atelier interactif** : pas utile ; une checklist (Makefile sans relink, `Error` sur stderr, rien sans argument, 0 ligne si trié, seuils, bonus conditionnel) suffit.

**Quiz**
1. *`./push_swap 1 2 3` : combien de lignes ?* **0** (déjà trié, fiche « Identity test »).
2. *Où écrire `Error` ?* Sur la **sortie d'erreur**, suivi de `\n`.
3. *Le bonus est-il évalué avec 800 opérations pour 100 nombres ?* **Non** : il faut tous les seuils maximaux.
4. *Le sujet donne-t-il un seuil pour 5 nombres ?* **Non** : c'est la fiche (12 au plus).

**Défi modification en soutenance** : « Fais afficher le nombre total d'opérations sur stderr à la fin » (sans casser `| wc -l` ni le checker), ou « fais que `push_swap` trie par ordre **décroissant** ». Combien d'endroits faut-il toucher ?

**Ressources** : R1, R2, R3.

---

### Concept 2 : Deux piles, onze opérations

**À comprendre**
1. Une pile n'expose que son **sommet** ; ici, les rotations donnent aussi accès au **fond** (`rra` amène le dernier au sommet) [sujet ; déduit].
2. Trois familles : échanger les deux du sommet (`sa sb ss`), passer le sommet d'une pile à l'autre (`pa pb`), tourner (`ra rb rr`, `rra rrb rrr`) [sujet].
3. Une opération impossible **ne fait rien** mais **compte** : `sa` sur un élément, `pa` avec `b` vide [sujet ; testé].
4. `ss`, `rr`, `rrr` font deux mouvements pour **une** ligne [sujet ; testé : 3 lignes contre 4 pour le même état].
5. `ra` et `rra` sont inverses ; n rotations d'une pile de n éléments la remettent dans son état [testé]. Amener l'élément en position k (sur n) au sommet coûte k-1 `ra` ou n-k+1 `rra` [déduit ; vérifié sur un cas : 3 `ra` ou 2 `rra` pour le 4e de 5].
6. `pb` puis `pa` ramène l'élément : 2 lignes « pour rien », sauf si la pile a changé entre-temps [déduit].
7. L'ordre des arguments : le premier est le sommet. Les schémas du sujet montrent le sommet en haut des colonnes [sujet].

**Man pages** : aucune ; le texte de VI.1 est la référence.

**Expériences**
1. Simulateur sur `7` : `sa rra ra pa sb rb` → piles inchangées, 6 lignes. [testé]
2. Simulateur sur `1 2 3 4` : `pb pb ss` (3 lignes) puis `pb pb sa sb` (4 lignes) : même état `a: 4 3 | b: 1 2`. [testé]
3. Simulateur sur `10 20 30 40 50` : `ra ra ra` puis `rra rra` : même état `40 50 10 20 30`, 3 lignes contre 2. Prédire avant. [testé]
4. Sur papier : appliquer à la main l'exemple du sujet ligne par ligne, puis comparer avec la trace du simulateur. [testé, trace en Annexe A, sortie section 1]

**Ce qu'on ne montre pas** : quelle opération choisir pour trier ; la page ne donne que des **états** à atteindre sans lien avec un tri (par exemple « mets 40 au sommet »).

**Atelier interactif** : « Deux piles ». Une entrée choisie, onze boutons, un compteur de lignes ; les opérations sans effet clignotent ; un historique annulable. **L'atelier n'a pas de bouton « trier » ni d'indice.** À défaut, le simulateur en étapes.

**Quiz**
1. *`pa` alors que `b` est vide : erreur ?* **Non**, rien ne se passe, mais la ligne compte.
2. *`a: 1 2 3`, après `ra` ?* `2 3 1`.
3. *`a: 1 2 3`, après `rra` ?* `3 1 2`.
4. *`ra rb` et `rr` : même état ? même nombre de lignes ?* Même état ; 2 lignes contre **1**.

**Défi modification en soutenance** : « Ton programme affiche `ra` puis `rb` à la suite : fais-le afficher `rr` à la place » (sans changer l'état final) ; « ajoute une opération imaginaire `sab` qui échange les sommets de `a` et `b` » dans ton `checker`.

**Ressources** : R1, R16 (pour l'idée de pile), R13.

---

### Concept 3 : Lire les arguments : entiers, dépassements, doublons, « Error »

> Encadré à mettre en tête : `atoi` et `strtol` sont **interdites** dans le projet (seuls `read, write, malloc, free, exit` et la libft). On les **observe** pour savoir ce qu'un convertisseur doit signaler, comme `getline` dans get_next_line.

**À comprendre**
1. Les arguments arrivent dans `argv` **après** le travail du shell : découpage sur les espaces quand `$ARG` n'est pas entre guillemets, développement de `*`, guillemets retirés [testé].
2. Un « entier » au sens du sujet tient dans un `int` : `INT_MIN` = -2147483648 à `INT_MAX` = 2147483647 sur le banc (N1570 5.2.4.2.1 ne garantit que ±32767 ; 32 bits partout sur les machines de 42) [man ; testé ; déduit].
3. `atoi` ne signale rien : `"2147483648"` → -2147483648, `"12abc"` → 12, `"-"` → 0 ; et le standard déclare le dépassement **indéfini** [man atoi(3) : « does not detect errors » ; N1570 7.22.1 ; testé].
4. `strtol` dit **où** il s'est arrêté (`endptr`) et met `ERANGE` au-delà de `LONG_MAX` ; mais sur 64 bits, `"2147483648"` passe sans erreur : la borne `int` est une vérification **en plus** [man ; testé].
5. Un nombre très long (`99999999999999999999`) dépasse même un `long` : il faut détecter le dépassement **pendant** la lecture des chiffres, pas après [déduit ; testé : `ERANGE` chez `strtol`].
6. Un doublon se juge sur la **valeur** : `42`, `+42`, `0042` sont le même entier ; `-0` et `0` aussi [testé ; lu chez gemartin99].
7. `Error\n` va sur **stderr**, rien sur stdout ; une erreur n'est pas « une liste vide » [sujet ; testé : stderr ne passe pas dans le pipe].
8. Ce que le sujet laisse ouvert : `+42`, espaces en tête (`strtol` les accepte), plusieurs nombres dans un argument, la chaîne vide pour `push_swap`. L'étudiant choisit et défend (§5.B.4).

**Man pages** : `strtol(3)` (DESCRIPTION, RETURN VALUE, NOTES sur `errno`), `atoi(3)` ; `limits.h` (N1570 5.2.4.2.1).

**Expériences**
1. `conv.c` sur `2147483647 -2147483648 2147483648 -2147483649` : `atoi` → 2147483647, -2147483648, **-2147483648**, **2147483647** ; `strtol` → valeurs exactes, `errno` 0. [testé]
2. `conv.c` sur `9223372036854775808 99999999999999999999` : `strtol` → 9223372036854775807, `ERANGE`. [testé]
3. `conv.c` sur `"" " 42" "42 " "3+3" "+" "-" "--1" "12abc" "0x1A" "1e3"` : noter pour chacun `reste=[…]`. Lesquels un programme doit-il refuser ? [testé ; la réponse dépend du choix de l'étudiant pour `" 42"`]
4. `conv.c` sur `00042 -0 0 +42` : 42, 0, 0, 42 : trouver les doublons. [testé]
5. Dans un shell : `ARG="4 67 3 87 23"; printf '[%s]\n' $ARG` puis `printf '[%s]\n' "$ARG"` : 5 lignes contre 1. [testé, fonction `a` de `verif.sh`]
6. `./push_swap 2>/dev/null 1 1 | wc -l` doit afficher 0 et `./push_swap 1 1` doit montrer `Error` : les deux canaux sont séparés. [à faire par l'étudiant sur son programme]

**Ce qu'on ne montre pas** : aucun convertisseur ni vérificateur écrit (ni en C, ni en pseudo-code) ; pas de recherche de doublons écrite ; seulement les **cas** à tester et les originaux.

**Atelier interactif** : « La douane ». Une liste d'arguments à classer « accepté / Error » ; pour chacun, l'atelier montre ce que rendraient `atoi` et `strtol` (valeurs du banc) et ce que dit le sujet ou la fiche, ou « le sujet se tait : à toi de choisir ». À défaut, l'expérience 3 en tableau à remplir.

**Quiz**
1. *`atoi("2147483648")` sur le banc ?* **-2147483648**.
2. *`strtol("2147483648", …)` met-il `errno` à `ERANGE` sur Linux x86_64 ?* **Non** (le long fait 64 bits).
3. *`./push_swap 1 01` : valide ?* **Non** : 1 et 01 sont la même valeur, donc un doublon.
4. *`-2147483648` est-il un argument valide ?* **Oui** (`INT_MIN`).
5. *Le sujet dit-il si `"+5"` est valide ?* **Non**.

**Défi modification en soutenance** : « Fais que ton programme accepte aussi les nombres écrits en hexadécimal (`0x1A`) » ou « fais afficher sur stderr **quel** argument a provoqué l'erreur, avant `Error` » (attention : la fiche attend `Error` seul en temps normal).

**Ressources** : R4, R5, R19 (libft, `ft_atoi`), R18 (liste d'erreurs de gemartin99).

---

### Concept 4 : Mesurer : compter, vérifier, générer des entrées

**À comprendre**
1. `wc -l` compte les `\n` : chaque opération doit finir par `\n`, sinon la dernière n'est pas comptée (et le checker, lui, attend « each instruction followed by '\n' ») [testé ; sujet].
2. `checker_OS` (intra) dit si la liste trie ; `wc -l` dit combien elle coûte. Les deux ensemble, sur la **même** entrée : `ARG=…; ./push_swap $ARG | ./checker_OS $ARG` [sujet].
3. Générer des entrées : `shuf -i 0-9999 -n 500` (sans doublon), `seq -5 4 | shuf` (négatifs), `shuf -r` (avec doublons, pour les erreurs) [testé ; man shuf(1)].
4. Une mesure sur **une** entrée ne dit rien : le correcteur répète « with several permutations ». Il faut le **pire** cas sur une série, pas la moyenne seule [fiche ; déduit].
5. Le seuil se joue au pire tirage observé en soutenance : un programme à 690 en moyenne et 720 au pire perd des points certains jours [déduit].
6. Les testers tirent parfois des intervalles **contigus** (-50..49, 0..499) : penser à tester aussi des valeurs éparses et négatives, et `INT_MIN`/`INT_MAX` [lu ; déduit].
7. Le temps d'exécution n'est pas noté, mais un testeur peut couper (LeoFu9487 : verdict TLE) [lu].

**Man pages** : `wc(1)`, `shuf(1)`, `seq(1)`.

**Expériences**
1. `printf 'sa\npb\n' | wc -l` → 2 ; `printf 'sa\npb' | wc -l` → 1. [testé]
2. `( printf 'Error\n' >&2 ) | wc -l` → `Error` à l'écran, `0`. [testé]
3. `shuf -i 0-9999 -n 500 > args.txt ; sort -n args.txt | uniq -d | wc -l` → 0. Avec `shuf -r -i 1-50 -n 20` → des doublons. [testé]
4. Simulateur : `printf 'sa\npb\nrrr\n' | awk -f sim.awk -v PILE="0 9 1 8 2 7 3 6 4 5"` → 3 opérations, `a croissante : non`. C'est ce que vérifie un checker. [testé]
5. Une boucle shell de 100 tirages qui garde le maximum de `./push_swap $ARG | wc -l` et vérifie `OK` à chaque fois : à écrire par l'étudiant pour **son** programme (ou SimonCROS/complexity). [à faire par l'étudiant]

**Ce qu'on ne montre pas** : aucun nombre d'opérations « typique » d'une méthode particulière.

**Atelier interactif** : pas utile ; un bloc « prédis puis teste » sur `wc -l` et le pipe suffit.

**Quiz**
1. *`printf 'ra\nrb' | wc -l` ?* **1**.
2. *L'`Error` envoyé sur stderr est-il compté par `| wc -l` ?* **Non**.
3. *`shuf -i 1-5 -n 5` peut-il produire un doublon ?* **Non** (tirage sans remise).
4. *Pourquoi tester 100 tirages et pas un seul ?* Le correcteur change d'entrée ; seul le pire cas compte pour le seuil.

**Défi modification en soutenance** : « Ajoute une option qui affiche, à la place des opérations, seulement leur nombre » ; ou « fais afficher les opérations deux par ligne » (et explique pourquoi le checker refusera).

**Ressources** : R8, R2, R18.

---

### Concept 5 : Petites piles : 2, 3 et 5 nombres

**À comprendre**
1. La fiche : `2 1 0` en **2 ou 3** opérations ; 3 valeurs au hasard en **0 à 3** (lecture d'un texte ambigu, voir 2.1) ; `1 5 2 4 3` en **12** au plus (« Kudos » à 8) ; 5 valeurs au hasard en 12 au plus, plusieurs fois [fiche]. Le sujet ne fixe aucun de ces seuils [sujet].
2. Combien d'ordres possibles : 3! = 6 pour 3 nombres, 5! = 120 pour 5 [testé, calcul awk]. Pour 3, on peut tous les **dessiner** et chercher chacun à la main au simulateur ; pour 5, non : il faut une idée [déduit].
3. Seul l'**ordre** compte, pas les valeurs : `2 1 0`, `30 10 -5` et `100 7 3` demandent la même suite [déduit]. Les cas de la fiche « Between 0 and 3 randomly values chosen » le testent.
4. Pour 3 nombres, avec seulement `sa`, `ra`, `rra` : depuis l'état trié, une opération atteint 3 ordres différents ; les 2 ordres restants (hors le trié) demandent donc au moins 2 opérations, et 2 suffisent [déduit, raisonnement à refaire par l'étudiant ; non énuméré par un programme, §5.C]. Le « 2 OR 3 » de la fiche pour `2 1 0` tolère une opération de plus.
5. Pour 5 : l'idée générale est de **ramener le problème** à un plus petit (mettre de côté dans `b`, résoudre le reste, ramener) [déduit] ; la page s'arrête là. Le « Kudos 8 » de la fiche n'est pas un seuil.
6. Piège : un programme qui ne gère que les cas de la fiche (« developed to only answer correctly on the test included in this scale ») échoue aux tirages du correcteur [fiche].
7. 2 nombres : déjà triés (0 ligne) ou une seule opération ; 1 nombre : 0 ligne (`./push_swap 42`) [fiche ; déduit].

**Man pages** : aucune.

**Expériences**
1. Écrire les 6 ordres de `1 2 3` sur papier. Pour chacun, chercher **à la main** une suite courte, puis la vérifier au simulateur (`a croissante : oui`, nombre d'opérations). Noter le maximum trouvé. [à faire par l'étudiant ; le simulateur est testé]
2. Simulateur : vérifier que `pb pb … pa pa` sur une pile de 5 laisse bien `b` vide à la fin, sinon le checker dirait KO (l'exemple de la fiche `0 9 1 8 2` + `pb ra pb ra sa ra pa pa` le montre : trié en 8, `b` vide). [testé]
3. `shuf -i 0-100 -n 3`, dix fois : combien d'ordres différents a-t-on vus ? (au plus 6) [à faire ; `shuf` testé]

**Ce qu'on ne montre pas** : **aucune** table « ordre → suite » pour 3 ou 5 ; aucune suite qui trie un ordre de 3 autre que les exemples du sujet et de la fiche ; aucun programme qui énumère les suites (ce serait choisir à la place de l'étudiant).

**Atelier interactif** : « Les six ordres ». Six cartes (les ordres de 3 nombres) ; l'étudiant résout chacune avec les boutons du simulateur ; l'atelier affiche son nombre d'opérations, et seulement **après** coup « on peut faire en ≤ 2 » sans montrer comment. À défaut, l'expérience 1.

**Quiz**
1. *Combien d'ordres différents pour 3 nombres distincts ?* **6**.
2. *`./push_swap 5 -3 100` et `./push_swap 2 0 3` : même nombre d'opérations ?* **Oui** (même ordre relatif).
3. *La fiche accepte-t-elle 3 opérations pour `2 1 0` ?* **Oui** (« 2 OR 3 »).
4. *Le « Kudos 8 » pour `1 5 2 4 3` est-il obligatoire ?* **Non** : la limite est 12.

**Défi modification en soutenance** : « Fais que ton programme gère spécialement le cas de 4 nombres » ou « fais afficher sur stderr quelle branche (petit cas ou cas général) a été prise ».

**Ressources** : R2, R3.

---

### Concept 6 : Complexité : combien d'opérations attendre ?

**À comprendre**
1. La complexité compte ici des **opérations affichées**, pas des instructions du processeur ni des comparaisons [sujet : « the number of instructions found by your program will be compared against a limit » ; v1.2 le dit explicitement].
2. O(n²) : pour n = 100, de l'ordre de 10 000 ; pour 500, 250 000 : loin des seuils 700 et 5500 [déduit]. O(n log n) : n log2 n ≈ **664** pour 100 et **4 483** pour 500 [testé, calcul awk] : le même ordre que les seuils.
3. Borne des tris par comparaison : il y a n! ordres possibles, il faut distinguer chacun ; log2(n!) ≈ **524,8** pour 100, **3 767,4** pour 500 [testé ; R10].
4. Cette borne ne s'applique pas telle quelle à push_swap : le programme connaît **toutes** les valeurs dès le départ (il ne « compare » pas en aveugle) ; ce qui est limité, c'est le nombre de **mouvements** [déduit].
5. Une borne propre au modèle : chaque ligne est l'une des 11 opérations, donc k lignes forment au plus 11^k suites ; pour trier n! ordres différents, il faut au moins log11(n!) lignes au pire : **151,7** pour 100, **1 089,0** pour 500 [testé, calcul ; raisonnement déduit]. Une borne inférieure grossière : personne n'atteint ces nombres [déduit].
6. Les seuils du sujet (700, 5500) sont donc entre « ce qui est impossible de battre » et « une méthode quadratique » : il faut une méthode en n log n ou proche, avec de bonnes constantes [déduit]. La v1.2 parle aussi de O(n√n) : √n × n = 1 000 pour 100, ~11 180 pour 500 [déduit].
7. Les constantes comptent : 2 × 664 = 1 328 dépasse déjà 1 300 [déduit].

**Man pages** : aucune ; R10, R11.

**Expériences**
1. `awk` du banc (section 8) : n! pour 3 et 5 (6, 120), log2(n!), log11(n!), n log2 n pour 3, 5, 100, 500. [testé]
2. Sur papier : combien vaudrait n² / 2 pour 100 et 500 ? Comparer aux seuils. [déduit]
3. Avec son programme : tracer le nombre d'opérations pour n = 10, 50, 100, 200, 500 et regarder la forme de la courbe. [à faire par l'étudiant]

**Ce qu'on ne montre pas** : quelle méthode atteint quel nombre ; aucune mesure d'une solution.

**Atelier interactif** : « Les courbes ». Un graphe n ↦ opérations avec n², n log2 n, n√n, log2(n!) et log11(n!) ; les seuils de la fiche en lignes horizontales ; un curseur n. À défaut, un tableau.

**Quiz**
1. *n log2 n pour n = 100 ?* Environ **664**.
2. *Une méthode qui fait environ n²/2 opérations passe-t-elle à 500 nombres ?* **Non** (~125 000).
3. *Pourquoi log11 ?* 11 opérations possibles par ligne.
4. *La borne log2(n!) des tris par comparaison s'applique-t-elle directement ?* **Non** (le modèle compte des mouvements, et toutes les valeurs sont connues).

**Défi modification en soutenance** : « Fais afficher sur stderr le nombre d'opérations divisé par n log2 n » ; explique pourquoi ce rapport bouge peu quand n double.

**Ressources** : R10, R11, R9, R16.

---

### Concept 7 : Trois familles d'idées et leurs compromis

> Page la plus délicate : voir §5.C. Elle présente des **idées** et leurs **compromis**, avec des schémas sur des piles de 4 à 8 éléments ; jamais une recette complète, jamais de code ni de pseudo-code, jamais de suite d'opérations qui trie un cas.

**À comprendre**
1. **Travailler sur les rangs** : remplacer chaque valeur par sa place dans l'ordre trié (0 à n-1) ne change rien au problème (concept 5 : seul l'ordre compte) et rend les valeurs petites et contiguës [déduit]. Les trois idées ci-dessous s'en servent souvent.
2. **Radix sur les bits des rangs** : avec des rangs de 0 à n-1, il faut ⌈log2 n⌉ bits (7 pour 100, 9 pour 500) ; une « passe » par bit sépare les éléments selon ce bit en utilisant `b` comme seconde case [R12 ; déduit]. Compromis : simple et régulier, mais chaque passe touche **tous** les éléments (un `pb` ou un `ra` chacun, puis les retours) : de l'ordre de 1,5 n par passe, soit environ 1 000 pour 100 et 6 700 pour 500, au-dessus des seuils maximaux 700 et 5500 [déduit, estimation grossière, §5.A.6 ; **[à vérifier]** par l'étudiant sur sa propre implémentation]. Le nombre de passes, lui, ne dépend pas de l'ordre de départ : une entrée presque triée coûte autant [déduit].
3. **Découpage en blocs (« chunks »)** : envoyer les éléments dans `b` par **tranches** de rangs, puis les rapatrier dans l'ordre ; la taille des tranches est le réglage : trop petites, on tourne beaucoup pour trouver chaque tranche ; trop grandes, on retrouve le désordre [déduit]. La v1.2 range ce type d'idée en O(n√n) [v1.2].
4. **Coût minimal (« algorithme turc »)** : à chaque étape, pour chaque élément candidat, estimer combien de rotations il faudrait pour le placer au bon endroit de l'autre pile (en combinant `rr`/`rrr` quand les deux piles tournent dans le même sens), et choisir le moins cher [déduit ; nom répandu, §3.2]. Compromis : moins d'opérations, mais plus de calcul par étape (O(n) candidats à chaque fois) et plus de code à défendre [déduit].
5. Points communs : ramener tout dans `a` à la fin, tourner `a` pour que le plus petit soit au sommet, exploiter les opérations doubles (concept 2) [déduit].
6. « The most efficient sorting method can vary depending on the arrangement of integers » [sujet] : une entrée presque triée et une entrée aléatoire ne coûtent pas pareil. Le nombre de **paires inversées** (R15) mesure ce désordre ; c'est exactement la métrique imposée par la v1.2 [v1.2 ; déduit].
7. Le choix se défend en soutenance : savoir dire **pourquoi** cette idée, combien elle coûte à peu près, et ce qu'on a essayé [sujet IX ; déduit].

**Man pages** : aucune ; R12, R16.

**Expériences**
1. Sur papier : écrire les rangs de `42 -7 1000 3` (`2 0 3 1`), puis leurs écritures en binaire sur 2 bits. Combien de bits pour 100 rangs ? pour 500 ? [déduit]
2. Simulateur avec trace sur une pile de 6 : faire **à la main** une passe « tous les éléments dont le rang est pair vont dans `b` » en choisissant soi-même `pb` ou `ra` à chaque ligne, puis tout ramener ; compter. [à faire par l'étudiant ; simulateur testé]
3. Simulateur : comparer `ra rb` (2 lignes) et `rr` (1 ligne) pour le même état, puis estimer combien une méthode qui tourne les deux piles en même temps peut économiser sur 100 éléments. [testé pour la première partie]
4. Avec son programme : mesurer sur des entrées triées, inversées, presque triées et aléatoires (concept 4). [à faire]

**Ce qu'on ne montre pas** : aucune implémentation, aucun pseudo-code, aucune règle complète « quand faire `pb` / `ra` », aucun calcul de coût écrit, aucun nombre d'opérations mesuré d'une solution, aucun réglage de taille de bloc ; les traces ne montrent que des **fragments** choisis à la main sur 4 à 8 éléments, qui ne trient pas.

**Atelier interactif** : « Les rangs ». Une liste de valeurs ; l'étudiant les remplace par leurs rangs, puis voit les bits de chaque rang en colonnes. Rien ne s'anime en opérations. À défaut, l'expérience 1.

**Quiz**
1. *Rangs de `10 -3 7` ?* `2 0 1`.
2. *Combien de bits pour des rangs de 0 à 499 ?* **9**.
3. *Dans l'idée « coût minimal », que coûte de plus chaque étape ?* Le calcul du coût de **chaque** candidat.
4. *Pourquoi `rr` intéresse-t-il les méthodes qui préparent les deux piles ?* Une ligne au lieu de deux.

**Défi modification en soutenance** : « Change le réglage principal de ta méthode (taille des blocs, nombre de bits traités, critère de choix) et mesure l'effet sur 100 et 500 nombres » ; « fais afficher sur stderr, à chaque étape, l'élément choisi ».

**Ressources** : R12, R15, R16, R9, R13.

---

### Concept 8 : Représenter une pile : tableau, tableau circulaire, liste chaînée

**À comprendre**
1. Le nombre d'opérations **affichées** ne dépend pas de la structure en mémoire ; seul le **temps de calcul** en dépend [déduit].
2. **Tableau avec le sommet en fin** : `pb`/`pa` = retirer ou ajouter en fin, O(1) ; `ra`/`rra` = décaler tout le tableau, O(n) [déduit].
3. **Tableau circulaire** (indice de début qui tourne, modulo la taille) : rotation en O(1), push/pop en O(1) ; il faut gérer le « tour » des indices [R14 ; déduit]. Les deux piles ensemble ne contiennent jamais plus de n éléments : une capacité n par pile suffit [déduit].
4. **Liste chaînée** : simple (rotation = déplacer un maillon, mais `rra` doit trouver l'avant-dernier : O(n)) ; doublement chaînée circulaire : tout en O(1), plus de pointeurs à tenir, un `malloc` par élément [déduit]. La libft v19.3 a des listes simplement chaînées (`t_list`, partie obligatoire de cette version) [carte libft].
5. Ce qui compte vraiment pour le temps : les **calculs** de la méthode (concept 7) font souvent beaucoup plus que l'application des opérations [déduit].
6. Mémoire : un tableau = deux `malloc` ; une liste = n `malloc`, n `free`, plus de chemins d'erreur [déduit ; concept 9].

**Man pages** : `malloc(3)`.

**Expériences**
1. Simulateur (il utilise des tableaux qu'il décale) : lire `sim.awk` et repérer quelles opérations font une boucle sur toute la pile (`ra`, `rra`, `pa`, `pb`) et lesquelles non (`sa`). [lu ; c'est de l'awk, pas du C à recopier]
2. Sur papier : tableau circulaire de capacité 5 contenant `10 20 30` à partir de l'indice 3 ; où est le sommet après `ra` ? après `rra` ? [déduit]
3. Dessiner une liste doublement chaînée circulaire de 4 maillons et la modifier pour `ra`, puis pour `sa` : combien de pointeurs changent ? [déduit]

**Ce qu'on ne montre pas** : aucune structure C (`struct`), aucune fonction d'opération en C.

**Atelier interactif** : « Trois boîtes ». La même pile dessinée en tableau, en anneau et en liste ; un clic sur `ra` montre ce qui bouge dans chacune (tout, un indice, quelques pointeurs). À défaut, les dessins des expériences 2 et 3.

**Quiz**
1. *Le choix de la structure change-t-il la sortie de `push_swap` ?* **Non**.
2. *`ra` sur un tableau ordinaire de n éléments ?* O(n) (décalage).
3. *`rra` sur une liste simplement chaînée sans pointeur de queue ?* O(n) (trouver l'avant-dernier).
4. *Capacité nécessaire pour `b` ?* n (au pire tout passe dans `b`).

**Défi modification en soutenance** : « Ajoute à chaque élément un champ qui retient sa valeur d'origine en plus de son rang » (« adjust a data structure to store new information », exemple du chapitre IX).

**Ressources** : R14, R19 (libft, listes), R9.

---

### Concept 9 : Mémoire : libérer sur tous les chemins, y compris « Error »

**À comprendre**
1. La fiche : « If there is one memory leak (or more), the final grade is 0. » ; elle suggère `top` pendant la soutenance, et autorise leaks, valgrind, e_fence [fiche].
2. Chemins de sortie : fin normale, `Error` (argument refusé), `malloc` qui échoue au milieu. Chacun doit libérer ce qui a été alloué **avant** [sujet ; déduit].
3. `exit` est autorisé ; `exit(1)` depuis une fonction laisse les blocs encore pointés par les variables de `main` : valgrind les classe « still reachable » ; un `return` de `main` sans `free` donne « definitely lost » sur le banc [testé]. Les deux restent de la mémoire non libérée « before the end of execution » (fiche) [déduit ; même décision que get_next_line : n'en laisser aucun].
4. valgrind rend par défaut le **code de retour du programme** : une fuite avec `return 0` donne 0 ; avec `--error-exitcode=N`, N si une erreur (fuite « definite » avec `--errors-for-leak-kinds=definite`) est vue [man ; testé]. Les scripts qui ne regardent que `$?` (gemartin99) ne voient pas les fuites [lu ; testé].
5. `--show-leak-kinds=all` affiche aussi les « still reachable » (carte get_next_line, concept 7) [man].
6. Le `checker` lit stdin : sa mémoire de lecture compte aussi [déduit].

**Man pages** : `malloc(3)`, `exit(3)` ; manuel valgrind (R6, R7).

**Expériences**
1. `fuite.c 1` sous `valgrind --leak-check=full` : « definitely lost: 400 bytes in 1 blocks » ; `echo $?` après valgrind : **0** ; avec `--error-exitcode=42 --errors-for-leak-kinds=definite` : **42**. [testé]
2. `fuite.c 2` (`exit(1)` depuis une fonction, après `write(2, "Error\n", 6)`) : « still reachable: 400 bytes in 1 blocks », code de retour **1** dans les deux cas. [testé]
3. `fuite.c 3` (pointeur écrasé) : « definitely lost: 400 bytes » ; `fuite.c 4` (libéré) : « All heap blocks were freed -- no leaks are possible ». [testé]
4. Sur son programme : `valgrind --leak-check=full --show-leak-kinds=all ./push_swap 3 2 1`, puis avec `1 1` (chemin Error), puis avec `1 abc`. [à faire]

**Ce qu'on ne montre pas** : aucune fonction de libération du projet ; `fuite.c` alloue un tableau sans rapport avec des piles.

**Atelier interactif** : pas utile ; un tableau « chemin de sortie × ce qui a été alloué × ce qui doit être libéré » à remplir.

**Quiz**
1. *Un programme qui fuit et rend 0 : que rend `valgrind --leak-check=full ./prog` ?* **0**.
2. *Que montre valgrind après `exit(1)` appelé dans une fonction alors que `main` pointe encore un bloc ?* « still reachable ».
3. *La fiche impose-t-elle valgrind ?* **Non** (`top`, leaks, valgrind ou e_fence).
4. *Faut-il libérer avant d'afficher `Error` et quitter ?* **Oui** (aucune fuite tolérée).

**Défi modification en soutenance** : « Fais qu'un argument invalide n'arrête plus le programme mais soit ignoré avec un avertissement sur stderr » : quels `free` changent de place ?

**Ressources** : R6, R7, R2, R19 (get_next_line, concept 7).

---

### Concept 10 : Bonus : le checker et la lecture sur stdin

**À comprendre**
1. Le `checker` reçoit la pile en arguments (mêmes erreurs que `push_swap`), lit des opérations sur stdin jusqu'à la fin, les applique, puis écrit `OK` si `a` est triée **et** `b` vide, `KO` sinon, `Error` sur stderr pour une opération inconnue ou mal formée [sujet ; fiche].
2. La fin de stdin, c'est `read` qui rend 0 : CTRL+D au clavier, fin du pipe quand `push_swap` se termine [man read(2) ; testé].
3. Un `read` ne rend pas une opération : 9 octets d'un coup, ou `sa\np` puis `b\npa`, ou `p` puis `b\n` selon l'écrivain [testé]. Il faut **reconstituer les lignes** : c'est le problème de get_next_line (le sujet suggère d'ajouter `get_next_line` à sa libft une fois validé) [carte get_next_line ; sujet gnl VII].
4. Format strict : « each instruction followed by '\n' » ; une action avec des espaces avant ou après → `Error` [sujet ; fiche]. Une dernière ligne sans `\n` (`sa\npb`) : le sujet ne tranche pas explicitement (« followed by '\n' » plaide pour `Error`) [à décider par l'étudiant, §5.B.5].
5. Une ligne vide : pas une opération → `Error` d'après « doesn't exist and/or is incorrectly formatted » [sujet ; déduit].
6. Aucune opération et pile déjà triée → `OK` (fiche : `./checker 0 1 2` puis CTRL+D) ; pile non triée sans opération → `KO` [fiche ; déduit].
7. Ordre des vérifications : une erreur d'argument doit sortir **avant** de lire stdin ; une erreur d'opération après une partie de la lecture : faut-il lire jusqu'au bout ? Le sujet se tait [déduit].
8. « You DO NOT have to reproduce the exact same behavior as the provided binary » [sujet].

**Man pages** : `read(2)` (RETURN VALUE), `pipe(7)` (carte get_next_line).

**Expériences**
1. `printf 'sa\npb\npa\n' | ./l` → `read -> 9 [sa\npb\npa\n]`, `read -> 0`. [testé]
2. `printf 'sa\npb\npa\n' | ./l 4` → `sa\np`, `b\npa`, `\n`, 0. Où sont coupées les opérations ? [testé]
3. `(printf 'sa\n'; sleep 0.3; printf 'p'; sleep 0.3; printf 'b\n') | ./l` → `sa\n`, `p`, `b\n`, 0. [testé]
4. `printf 'sa\npb' | ./l` → `sa\npb` (5 octets), 0 : la dernière opération n'a pas de `\n`. [testé]
5. Terminal (via `script`) : `sa⏎` → 3, `pb⏎` → 3, CTRL+D → 0. [testé]
6. Simulateur : les exemples du sujet (`3 2 1 0` + `rra pb sa rra pa` → trié ; + `sa rra pb` → non trié, `b` non vide) et de la fiche (`0 9 1 8 2` + `pb ra pb ra sa ra pa pa` → trié ; `0 9 1 8 2 7 3 6 4 5` + `sa pb rrr` → non trié). [testé]
7. Simulateur : `sx`, `sa ` (espace), ligne vide → refusés. [testé]

**Ce qu'on ne montre pas** : aucun code de lecture ligne par ligne ni de reconnaissance d'opération en C ; le simulateur est en awk, qui découpe les lignes lui-même (c'est justement ce que le `checker` doit faire avec `read`).

**Atelier interactif** : « Le guichet ». Des octets arrivent par paquets (taille réglable, ou écrivain lent) ; l'étudiant voit où tombent les `\n` et quelles opérations sont complètes à chaque `read`. Réutilise l'idée « Le robinet » de get_next_line. À défaut, les expériences 1 à 4.

**Quiz**
1. *`./checker 0 1 2` puis CTRL+D tout de suite ?* **OK**.
2. *`./checker 2 1` puis `sa ` (avec un espace) ?* **Error**.
3. *`a` triée mais `b` non vide à la fin ?* **KO**.
4. *Un `read(0, buf, 4)` sur `sa\npb\npa\n` rend-il une opération entière ?* **Non** (`sa\np`).

**Défi modification en soutenance** : « Fais afficher par ton checker l'état des deux piles après chaque opération » (option `-v`) ; « fais-lui accepter une opération par ligne **ou** plusieurs séparées par des espaces ».

**Ressources** : R1, R2, R19 (get_next_line, concepts 2 et 4).

---

## 5. Incertitudes et décisions

### 5.A Incertitudes factuelles

1. **Quel sujet pour quels étudiants** : l'intra de l'auteur montre la v10.1 (classique). Une v1.2 très différente (binôme, quatre stratégies, désordre, `--bench`, seuils 2000/1500/700 et 12000/8000/5500) circule depuis fin 2025 ; elle correspond probablement au slug `42next-push_swap`, mais le dépôt « New Common Core 2026 » range la v10.1 dans son « Cercle 1 ». **À vérifier** (§5.B.1).
2. **Feuille de correction** : une seule copie détaillée, non datée (wormav, ajoutée le 2025-01-30), recoupée avec un résumé (42-guide). Elle peut précéder la v10.1 (pas de modification en soutenance, « less than 5500 » contre « no more than 5500 »). **À revérifier sur l'intra** quand l'auteur la fournit.
3. **Règle exacte des « 80 % »** du sujet (trois combinaisons et « ... ») : la traduction en points de la fiche donne 6, 6 et 7 ; la règle n'est écrite nulle part.
4. **`checker_linux` officiel** : non obtenu (403 hors session) ; les copies tierces n'ont pas été exécutées. Le comportement exact du binaire officiel (espaces, ligne vide, dernière ligne sans `\n`, `push_swap "3 2 1"`) n'est donc pas connu. Le sujet dit qu'on n'a pas à le reproduire.
5. **Borne « ≤ 2 opérations pour 3 nombres »** (concept 5) : raisonnement à la main sur `sa`, `ra`, `rra`, non vérifié par énumération (volontairement, §5.C). Une erreur de raisonnement est possible ; à faire relire.
6. **Ordres de grandeur du radix** (concept 7, « environ 1,5 n par passe, 1 000 pour 100, 6 700 pour 500 ») : déduits, non mesurés (mesurer exigerait d'écrire la méthode). Les pages doivent les donner comme estimation, ou s'en passer (§5.B.3).
7. **Testers non lus en entier** : LeoFu9487 (`files/algo.cpp`), Francinette (module push_swap ?), hu8813/tester_push_swap, nafuka11/push_swap_tester, Vinni-Cedraz/push_swap_averager. Le visualiseur o-reo n'a pas été compilé.
8. **`cc` au cluster** : gcc 11.4 au banc ; sans effet ici (aucun résultat ne dépend du compilateur) sauf `sizeof(long)` = 8 [testé, Linux x86_64].
9. **`atoi` hors limites** : le wrap observé (glibc 2.35) est un comportement **indéfini** selon le standard ; une autre libc peut faire autre chose. Les pages doivent le dire.
10. **Man pages** : citations de `strtol(3)`, `atoi(3)` relues sur manpages.ubuntu.com (jammy, 5.10) ; manuel valgrind en ligne (plus récent que 3.18.1 ; `--error-exitcode` se comporte comme décrit au banc).
11. **Article Ogun (Medium)** : lu seulement à travers les résultats de recherche (403 pour le banc).
12. **Réponses des quiz** : celles qui portent sur un original (`atoi`, `strtol`, `read`, `wc`, `shuf`, valgrind) ou sur les opérations sont mesurées ; celles qui portent sur `push_swap` viennent du sujet ou de la fiche, **sauf** le quiz 3 du concept 3 (`1 01` = doublon), qui est une lecture « par valeur » [déduit] confortée par une convention de tester (gemartin99), le sujet ne le disant pas.

### 5.B Décisions à prendre (proposées le 2026-11-07)

1. **Deux sujets** (décision de l'auteur) : proposition par défaut : les pages suivent la **v10.1** ; **ne pas** relier `42next-push_swap` aux mêmes pages par alias tant que l'auteur n'a pas confirmé quel sujet reçoivent ces étudiants. Si c'est la v1.2 : garder les 10 pages (toutes servent), ajouter dans la Vue d'ensemble un encadré « Si ton sujet est la v1.2 » et une page 11 « Mesurer le désordre et choisir une stratégie » (paires inversées sur de petites piles, régimes, `--bench` sur stderr), sans recopier le pseudo-code du sujet.
   - **Ruling d'écriture (2026-11-07)** : les 10 pages suivent la **v10.1 seule**. Aucune mention de la v1.2 dans les pages (ni n√n, ni désordre, ni `--bench`) ; pas d'alias `42next-push_swap`. Le choix final reste à l'auteur.
   - **Amendement (relecture finale, 2026-11-07, à valider par l'auteur)** : les **paires inversées** restent dans Familles (section « Toutes les entrées ne se valent pas » et deux étapes d'Essaie), parce qu'elles s'appuient sur le chapitre III de la **v10.1** (« The most efficient sorting method can vary depending on the arrangement of integers. ») et non sur la mesure de désordre de la v1.2, qui n'est pas recopiée. n√n est retiré de toutes les pages, y compris Complexité.
2. **Le simulateur est un quasi-checker** (décision de l'auteur) : il applique, compte et dit « a croissante / b vide ». C'est presque le bonus. Proposition : le garder en **awk** (rien à recopier en C), le présenter comme outil d'expérience, et dire franchement dans la page bonus que le `checker` à écrire fait la même chose **en C, avec `read` et la gestion d'erreurs**, ce que le simulateur ne fait pas. Alternative : retirer la ligne « a croissante / b vide » et n'afficher que les piles.
   - **Ruling d'écriture (2026-11-07)** : alternative retenue. Le simulateur des pages (`src/server/docs/push_swap/sim.ts`, une seule copie importée par toutes les pages) affiche les piles et le compte, **sans verdict** : la ligne `a croissante / b vide` de l'annexe A n'y est plus, l'étudiant lit l'état final. La page Bonus le présente comme « ce que le simulateur ne fait pas » (verdict, `Error` sur stderr, `read`). L'annexe A et les expériences 4 (concept 4) et 1 (concept 5) gardent l'ancienne sortie : elles décrivent le banc de la carte, pas les pages.
3. **Chiffres sur les méthodes** (décision de l'auteur) : donner ou non des ordres de grandeur par famille (concept 7). Proposition : seulement des estimations **déduites** et étiquetées comme telles (« de l'ordre de n log2 n »), jamais un nombre mesuré d'une implémentation.
   - **Ruling d'écriture (2026-11-07)** : proposition retenue. Familles ne donne que des estimations **déduites et étiquetées** (radix ≈ 1 050 pour 100, ≈ 6 750 pour 500, de §5.A.6, « non mesuré ») ; aucun nombre mesuré sur une implémentation ; blocs : « meilleure que n², moins bonne que n log2 n (déduit) », sans n√n ni taille de bloc.
4. **Arguments ambigus** (décision de l'auteur) : `"3 2 1"` en un seul argument, `+5`, `" 42"`, `""` pour `push_swap`. Proposition : la page dit ce que dit le sujet (rien, sauf `checker "" 1` → `Error`), ce que font les testers (gemartin99 refuse `""`, `-`, `+`), et laisse le choix à l'étudiant, à défendre.
5. **Dernière opération sans `\n` dans le checker** : proposition : présenter « followed by '\n' » et laisser le choix (refuser ou accepter), à justifier.
6. **Atelier « Deux piles »** (décision de l'auteur) : un seul composant réutilisé dans les concepts 2, 5 et 7 (boutons, compteur, historique, **sans** bouton de tri ni indice). Demande d'élargir le type `atelier` (aujourd'hui `pipes | pipeline`).
7. **Ordre des pages** : proposition : garder `mesurer-et-verifier` avant `petits-cas`, pour que l'étudiant sache vérifier ses suites avant de les chercher.
8. **Concept 5, borne pour 3 nombres** : dire « 2 au plus » (raisonnement) ou seulement « la fiche accepte 2 ou 3 » ? Proposition : la seconde, et poser la première comme question ouverte du quiz « Essaie ».
   - **Ruling d'écriture (2026-11-07)** : seconde option. Petites piles dit « la fiche accepte 2 ou 3 » ; « 2 au plus pour chacun des six ordres ? » est une question ouverte de l'onglet Essaie, sans réponse ni argument de comptage.

### 5.C Règle anti-corrigé

Comment parler des algorithmes sans donner de solution recopiable. Proposition par défaut, à valider :

**Permis**
- Expliquer les **idées** (rangs, passes par bit, tranches, coût d'un placement) et leurs **compromis** (opérations, calcul, code à défendre), avec des **schémas** et des **traces sur 4 à 8 éléments** qui montrent un **fragment** choisi à la main (une passe, un placement), jamais un tri complet produit par une règle.
- Donner les **séquences du sujet et de la fiche** (exemple à 12 opérations, sortie à 8, exemples du checker) et des **états à atteindre** sans lien avec un tri (« amène 40 au sommet »).
- Faire expérimenter avec le **simulateur** : il applique une suite **écrite par l'étudiant** et compte. Il ne propose rien, ne cherche rien, ne calcule aucun coût, ne vérifie pas les arguments (aucun parsing utile au projet), et il est en awk.
- Faire mesurer **le programme de l'étudiant** (testers publics, `wc -l`, boucles shell).
- Donner des bornes **générales** (n log2 n, log2(n!), log11(n!)) et les seuils officiels.

**Interdit**
- Du code (C, pseudo-code, awk ou autre) qui trie, qui choisit la prochaine opération, qui calcule un coût de placement, qui convertit ou valide les arguments, qui lit stdin ligne par ligne pour le checker.
- Une table « ordre → suite » pour 3 ou 5 nombres, ou une énumération automatique (recherche exhaustive, BFS) même pour 3 : elle **choisit** à la place de l'étudiant.
- Une règle complète d'une méthode (« tant que… si… alors `pb` sinon `ra` »), un réglage optimal (taille des blocs), un nombre d'opérations mesuré sur une implémentation.
- Des liens vers des articles qui décrivent un algorithme pas à pas (Ogun, tutoriels radix/chunks) ou vers des dépôts de solutions.

**Cas limites tranchés dans cette carte** : le calcul des rangs n'est montré que **sur papier** (4 valeurs) ; la mesure de désordre de la v1.2 n'est pas recopiée ; le raisonnement « ≤ 2 pour 3 nombres » est donné sans les suites ; `fuite.c` et `conv.c` n'ont aucun lien avec les piles ; `lecture.c` affiche les octets reçus sans découper de lignes.

**Rulings anti-corrigé pris pendant l'écriture (relectures strictes, 2026-11-07)**
- **Petites piles** : la page ne fixe pas **combien** de nombres mettre de côté pour 5 (première version : « deux », retirée avec l'étape « Compte ton budget (k = 1, 2, 3) ») ; le fragment `mettre-de-cote` (5 opérations) ne trie rien.
- **Right test de la fiche** (relecture finale) : ses 8 opérations sur `0 9 1 8 2` trient 5 nombres et montrent combien en mettre de côté ; elles ne sont **listées dans aucune page** et ne sont rejouées par aucune `verif`. Mesurer et Bonus le nomment seulement (« une suite de 8 opérations sur `0 9 1 8 2`, qui doit donner `OK` ; ton correcteur la tapera »). Exception à la permission « séquences de la fiche » ci-dessus. Seul le Right test sans opération (`./checker 0 1 2`, CTRL+D) est montré.
- **Familles d'idées** : la trace d'une passe radix sur 6 éléments reste, mais la **règle** de la passe (« les pairs partent dans `b`, les impairs tournent, puis tout revient »), la stabilité et l'ordre des bits ne sont plus écrits en prose ; pour les blocs, le critère de choix **dans** une tranche est laissé à l'étudiant (« plusieurs éléments font l'affaire : lequel, c'est à toi »). Le coût minimal est décrit au niveau de l'idée (« choisir le placement le moins cher »), sans dire comment trouver la place ni combiner les coûts : **à signaler à l'auteur dans la PR**, avec la trace radix restante.
- **Relecture finale (2026-11-07), lecture des 10 pages ensemble** :
  - *Radix* : aucune page ne décrit ce que fait une passe (ni « un groupe part dans `b`, l'autre tourne, tout revient », ni « une ligne par élément plus une par retour »), ni de formule de coût d'une passe (le quiz « combien de lignes pour une passe » est retiré) ; l'estimation 1,5 n par passe est posée comme hypothèse grossière, sans décomposition. La trace d'une passe reste, soumise à l'auteur.
  - *Blocs* : ni la suite des étapes (« une tranche puis la suivante dans `b` »), ni le rapatriement ; le compromis de la taille des tranches est dit sans décrire où vont les éléments.
  - *Coût minimal* : pas de formule générale du coût d'une rotation (Deux piles garde l'exemple de `40`, sans « position k sur n ») ; l'étudiant généralise.
  - *Bornes* : ni n√n ni autre croissance intermédiaire, pour ne pas suggérer où ranger les blocs.
  - *Petits cas* : les quiz `ra`, `rra`, `sa` sur `1 2 3` (Deux piles) restent : ce sont les définitions, signalé à l'auteur.
  - *Une seule mention* de [Stack-sortable permutation] (Deux piles).
- **Représenter une pile** : `tourner.c` (une fonction C qui décale un tableau d'un cran, c'est-à-dire un `ra`) est **retiré** ; le coût d'un décalage se lit dans la boucle `rot` de `sim.awk` (awk), et « même état, travail différent » passe par le simulateur (`ra` puis `rra`). Aucune fonction d'opération en C dans les pages.

### 5.D Errata trouvés en écrivant les pages (2026-11-07)

1. **Concept 6, borne du modèle** : la page compte les suites d'**au plus** k lignes (11^0 + … + 11^k) et donne k ≥ log11(10·n!) − 1, arrondi au-dessus : **152** pour 100, **1 089** pour 500. Le simple plafond de log11(n!) de la carte (151,7 / 1 089,0) donnerait 1 090 pour 500. Même fond ; la page fait foi.
2. **Concept 4 et 5, sortie du simulateur** : voir §5.B.2, plus de ligne `a croissante`.
3. **Concept 5, tirages** : `tirage.awk` (tirer des ordres de lettres, jamais des suites) remplace une boucle de 100 à 200 `shuf` qui dépassait le timeout de 20 s du banc sous émulation ; il n'est pas dans l'annexe A.
4. **Concept 7** : la carte cite O(n√n) pour les blocs d'après la v1.2 ; retiré des pages (§5.B.1), y compris du calcul de Complexité (relecture finale).
5. **Concept 8** : l'expérience « décalage contre déplacement d'indice » en C est retirée (§5.C, rulings) ; l'anneau reste montré au shell (arithmétique d'indices, piège `(0 - 1) % 5 = -1`).
6. **Concept 9, banc** : chaque `verif` de Mémoire et sorties lance **un seul** valgrind (une étape par cas ou par option) : deux ou trois valgrind sous Rosetta dans une même commande dépassaient 20 s quand plusieurs bancs tournaient. Sorties inchangées, découpées par lancement.
7. **Concept 10** : la fiche écrit « intruction » ; la page la cite telle quelle. La ligne vide reçue par le checker = `Error` est une lecture du sujet, étiquetée.
8. **`exacte`** (`sim.ts`) échappe tous les métacaractères (texte littéral) ; `exacteMotif` prend des lignes déjà écrites en regex (sorties variables : tirages, comptes). Le pré-échappement local `toutLeTexte` des pages est retiré (relecture finale). Toutes les regex `attendu` portent sur toute la sortie et sont ancrées des deux côtés.

---

## Annexe A : programmes du banc

Aucun ne trie, ne choisit d'opération, ne calcule de coût ni ne valide d'arguments. `sim.awk` applique une suite donnée ; `conv.c` appelle `atoi`/`strtol` (interdites dans le projet) pour comparer ; `lecture.c` affiche ce que rend `read` ; `fuite.c` alloue un tableau sans rapport avec des piles.

Lancement (une exécution le 2026-11-07, sortie relue en entier) :

```sh
cd banc && docker run --rm --platform linux/amd64 --network none -v "$PWD":/w:ro \
  horizon-docs-verif-libft:22.04-amd64 bash --posix /w/verif.sh > sortie.txt 2>&1
```

Pour les pages, chaque vérification sera rejouée au format du banc des pages (`docker run --rm --platform linux/amd64 IMAGE bash --posix -c '<commande>'`, programme écrit par heredoc dans `"$(mktemp -d)"`, délai 20 s) ; `verif.sh` copie déjà les programmes dans `"$(mktemp -d)"`.

### `verif.sh`

```sh
#!/bin/bash --posix
# Lance dans le conteneur, /w monte en lecture seule. Travail dans "$(mktemp -d)".
set -u
D=$(mktemp -d); cp /w/*.c /w/sim.awk "$D"; cd "$D"
CC="cc -Wall -Wextra -Werror"
S() { awk -f sim.awk -v PILE="$1" ${2:+-v TRACE=1}; }
echo "### versions"; cc --version | head -1; ldd --version | head -1; valgrind --version; uname -m; echo "awk = $(readlink -f "$(command -v awk)")"; echo "INT_MAX=$(getconf INT_MAX) INT_MIN=$(getconf INT_MIN)"

echo; echo "### 1. exemple du sujet (12 operations), trace"
printf 'sa\npb\npb\npb\nra\nrb\nrra\nrrb\nsa\npa\npa\npa\n' | S "2 1 3 6 5 8" t
echo "-- meme exemple ecrit avec rr et rrr"
printf 'sa\npb\npb\npb\nrr\nrrr\nsa\npa\npa\npa\n' | S "2 1 3 6 5 8"
echo "-- sortie montree par le sujet pour ./push_swap 2 1 3 6 5 8 (8 lignes)"
printf 'sa\npb\npb\npb\nsa\npa\npa\npa\n' | S "2 1 3 6 5 8" t

echo; echo "### 2. exemples du checker (sujet, bonus) et de la fiche"
printf 'rra\npb\nsa\nrra\npa\n' | S "3 2 1 0" t
printf 'sa\nrra\npb\n' | S "3 2 1 0"
printf 'pb\nra\npb\nra\nsa\nra\npa\npa\n' | S "0 9 1 8 2" t
printf 'sa\npb\nrrr\n' | S "0 9 1 8 2 7 3 6 4 5"
printf '' | S "0 1 2"

echo; echo "### 3. operations qui ne font rien"
printf 'sa\nrra\nra\npa\nsb\nrb\n' | S "7" t
printf 'pa\nsb\nrrb\n' | S "4 5" t
echo "-- ra puis rra : retour au depart ; ra n fois sur n elements"
printf 'ra\nrra\n' | S "1 2 3 4"
printf 'ra\nra\nra\nra\n' | S "1 2 3 4"
echo "-- deux chemins pour amener le 4e element au sommet de 5 : ra x3 ou rra x2"
printf 'ra\nra\nra\n' | S "10 20 30 40 50"
printf 'rra\nrra\n' | S "10 20 30 40 50"
echo "-- ss = sa + sb, rr = ra + rb (une seule ligne comptee)"
printf 'pb\npb\nss\n' | S "1 2 3 4" t
printf 'pb\npb\nsa\nsb\n' | S "1 2 3 4"
echo "-- operation inconnue / espace en trop / ligne vide"
printf 'sa\nsx\n' | S "2 1"; echo "exit $?"
printf 'sa \n' | S "2 1"; echo "exit $?"
printf 'sa\n\n' | S "2 1"; echo "exit $?"

echo; echo "### 4. compter : wc -l"
printf 'sa\npb\n' | wc -l
printf 'sa\npb' | wc -l
printf '' | wc -l
( printf 'Error\n' >&2 ) 2>/dev/null | wc -l
echo "-- l'Error sur stderr ne passe pas dans le pipe :"; ( printf 'Error\n' >&2 ) | wc -l

echo; echo "### 5. arguments et shell"
a() { printf '%s arguments :' "$#"; for x in "$@"; do printf ' [%s]' "$x"; done; echo; }
ARG="4 67 3 87 23"; a $ARG; a "$ARG"; a ""; ARG=""; a $ARG; a "1 2" 3; a " 1  2 "; a $(printf '%s\n' 5 4 3)
echo "-- set -f absent : un argument * serait developpe par le shell"; cd "$(mktemp -d)"; touch f1 f2; a *; cd "$D"

echo; echo "### 6. generer des entrees"
shuf -i 0-9999 -n 500 > args.txt; printf 'nombres : %s ; doublons : %s\n' "$(wc -l < args.txt)" "$(sort -n args.txt | uniq -d | wc -l)"
shuf -i 1-5 | tr '\n' ' '; echo
seq -5 4 | shuf | tr '\n' ' '; echo
echo "-- avec repetition (shuf -r) : des doublons apparaissent"; shuf -r -i 1-50 -n 20 | sort -n | uniq -d | wc -l
echo "-- longueur de la ligne de commande pour 500 nombres :"; printf '%s ' $(cat args.txt) | wc -c; getconf ARG_MAX

echo; echo "### 7. atoi / strtol (originaux, pour comparer)"
$CC conv.c -o conv && ./conv 42 -42 +42 2147483647 -2147483648 2147483648 -2147483649 4294967296 9223372036854775807 9223372036854775808 99999999999999999999 "" " 42" "42 " "3+3" "+" "-" "--1" "+-1" "00042" "-0" "0" "abc" "12abc" "0x1A" "1e3"

echo; echo "### 8. bornes : log2(n!), log11(n!), n log2 n"
awk 'BEGIN { split("3 5 100 500", ns, " "); for (k = 1; k <= 4; k++) { n = ns[k]; s = 0; for (i = 2; i <= n; i++) s += log(i); f = 1; for (i = 2; i <= n && n <= 10; i++) f *= i; printf "n=%d : n! = %s ; log2(n!) = %.1f ; log11(n!) = %.1f ; n*log2(n) = %.1f\n", n, (n <= 10 ? f : "-"), s / log(2), s / log(11), n * log(n) / log(2) } }'

echo; echo "### 9. lecture de stdin"
$CC lecture.c -o l
printf 'sa\npb\npa\n' | ./l
printf 'sa\npb\npa\n' | ./l 4
(printf 'sa\n'; sleep 0.3; printf 'p'; sleep 0.3; printf 'b\n') | ./l
printf 'sa\npb' | ./l
echo "-- terminal simule (script) : sa, pb, Ctrl-D"
(sleep 0.5; printf 'sa\n'; sleep 0.3; printf 'pb\n'; sleep 0.3; printf '\004') | script -qc "./l" /dev/null

echo; echo "### 10. valgrind : ce qu'il voit et son code de retour"
$CC -g fuite.c -o fu
for c in 1 2 3 4; do
	echo "-- cas $c"
	valgrind --leak-check=full ./fu $c 2>&1 | grep -E 'definitely lost:|indirectly lost:|possibly lost:|still reachable:|All heap blocks|in use at exit' | sed 's/==[0-9]*== *//'
	valgrind -q --leak-check=full ./fu $c >/dev/null 2>&1; printf 'code de retour valgrind (sans --error-exitcode) : %s ; ' $?
	valgrind -q --leak-check=full --errors-for-leak-kinds=definite --error-exitcode=42 ./fu $c >/dev/null 2>&1; printf 'avec --error-exitcode=42 : %s\n' $?
done
```

### `sim.awk`

```awk
# sim.awk : simulateur d'operations push_swap ecrit pour l'experience.
# Il APPLIQUE une suite d'operations donnee et COMPTE. Il ne choisit rien,
# ne trie rien, ne calcule aucun cout. Ecrit en awk expres : rien a recopier en C.
# Usage : printf 'sa\npb\n' | awk -f sim.awk -v PILE="2 1 3" [-v TRACE=1]
# Le premier nombre de PILE est le sommet de a. Aucune verification d'erreur
# sur PILE (doublons, depassement) : ce n'est pas un parseur.
function montre(   i, s) {
	s = "a:"; for (i = 1; i <= na; i++) s = s " " a[i]
	s = s "  |  b:"; for (i = 1; i <= nb; i++) s = s " " b[i]
	return s
}
function sw(t,  n,   x) { if (n < 2) return; x = t[1]; t[1] = t[2]; t[2] = x }
function rot(t, n,   i, x) { if (n < 2) return; x = t[1]; for (i = 1; i < n; i++) t[i] = t[i + 1]; t[n] = x }
function rrot(t, n,  i, x) { if (n < 2) return; x = t[n]; for (i = n; i > 1; i--) t[i] = t[i - 1]; t[1] = x }
BEGIN {
	na = split(PILE, a, " "); nb = 0; total = 0
	split("sa sb ss pa pb ra rb rr rra rrb rrr", noms, " ")
	for (k in noms) { connu[noms[k]] = 1; cpt[noms[k]] = 0 }
	if (TRACE) print "init      " montre()
}
{
	op = $0
	if (!(op in connu)) { printf "ligne %d : operation inconnue [%s]\n", NR, op; inconnue = 1; exit 2 }
	if (op == "sa" || op == "ss") sw(a, na)
	if (op == "sb" || op == "ss") sw(b, nb)
	if (op == "ra" || op == "rr") rot(a, na)
	if (op == "rb" || op == "rr") rot(b, nb)
	if (op == "rra" || op == "rrr") rrot(a, na)
	if (op == "rrb" || op == "rrr") rrot(b, nb)
	if (op == "pa" && nb > 0) { for (i = na; i >= 1; i--) a[i + 1] = a[i]; a[1] = b[1]; na++; for (i = 1; i < nb; i++) b[i] = b[i + 1]; nb-- }
	else if (op == "pb" && na > 0) { for (i = nb; i >= 1; i--) b[i + 1] = b[i]; b[1] = a[1]; nb++; for (i = 1; i < na; i++) a[i] = a[i + 1]; na-- }
	cpt[op]++; total++
	if (TRACE) printf "%-9s %s\n", op, montre()
}
END {
	if (inconnue) exit 2
	ordre = 1; for (i = 1; i < na; i++) if (a[i] + 0 > a[i + 1] + 0) ordre = 0
	print "final     " montre()
	printf "operations : %d (", total
	for (k = 1; k <= 11; k++) if (cpt[noms[k]]) printf " %s=%d", noms[k], cpt[noms[k]]
	print " )"
	printf "a croissante : %s ; b vide : %s\n", ordre ? "oui" : "non", nb == 0 ? "oui" : "non"
}
```

### `conv.c`

```c
/* conv.c : observe atoi et strtol de la libc sur des chaines limites.
   Ces fonctions sont INTERDITES dans push_swap (seuls read, write, malloc,
   free, exit, et la libft). On les appelle pour comparer, comme getline
   dans la carte get_next_line. Ne valide rien, ne decide rien. */
#include <errno.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>

int	main(int argc, char **argv)
{
	int		i;
	long	l;
	char	*fin;

	printf("INT_MIN = %d, INT_MAX = %d, LONG_MAX = %ld, sizeof(long) = %zu\n",
		INT_MIN, INT_MAX, LONG_MAX, sizeof(long));
	i = 1;
	while (i < argc)
	{
		errno = 0;
		l = strtol(argv[i], &fin, 10);
		printf("[%s] atoi=%d | strtol=%ld errno=%s reste=[%s] | (int)strtol=%d\n",
			argv[i], atoi(argv[i]), l, errno == ERANGE ? "ERANGE" : "0",
			fin, (int)l);
		i++;
	}
	return (0);
}
```

### `lecture.c`

```c
/* lecture.c : affiche ce que rend chaque read(0, buf, N) et les octets recus
   (\n affiche \n). Observe comment des operations arrivent sur stdin. */
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int	main(int argc, char **argv)
{
	char	buf[4096];
	ssize_t	r;
	ssize_t	i;
	int		n;

	n = 4096;
	if (argc > 1)
		n = atoi(argv[1]);
	if (n < 1 || n > 4096)
		return (1);
	r = 1;
	while (r > 0)
	{
		r = read(0, buf, n);
		fprintf(stderr, "read -> %zd [", r);
		i = 0;
		while (i < r)
		{
			if (buf[i] == '\n')
				fprintf(stderr, "\\n");
			else
				fputc(buf[i], stderr);
			i++;
		}
		fprintf(stderr, "]\n");
	}
	return (0);
}
```

### `fuite.c`

```c
/* fuite.c : ce que valgrind voit selon la facon de quitter, et son code de retour.
   Cas 1 : malloc puis return 0 sans free.
   Cas 2 : malloc puis exit(1) depuis une autre fonction (sortie sur erreur).
   Cas 3 : malloc, pointeur ecrase, return 0.
   Cas 4 : malloc et free, return 0.  Rien a voir avec un tri. */
#include <stdlib.h>
#include <unistd.h>

static void	sortir_sur_erreur(void)
{
	write(2, "Error\n", 6);
	exit(1);
}

int	main(int argc, char **argv)
{
	int	*t;

	if (argc < 2)
		return (0);
	t = malloc(100 * sizeof(int));
	if (!t)
		return (1);
	t[0] = 1;
	if (argv[1][0] == '2')
		sortir_sur_erreur();
	if (argv[1][0] == '3')
		t = NULL;
	if (argv[1][0] == '4')
		free(t);
	return (0);
}
```

### Extraits de la sortie (2026-11-07)

```text
### versions
cc (Ubuntu 11.4.0-1ubuntu1~22.04.3) 11.4.0
ldd (Ubuntu GLIBC 2.35-0ubuntu3.15) 2.35
valgrind-3.18.1
x86_64
awk = /usr/bin/mawk
INT_MAX=2147483647 INT_MIN=-2147483648

### 7. atoi / strtol (originaux, pour comparer)
INT_MIN = -2147483648, INT_MAX = 2147483647, LONG_MAX = 9223372036854775807, sizeof(long) = 8
[2147483648] atoi=-2147483648 | strtol=2147483648 errno=0 reste=[] | (int)strtol=-2147483648
[-2147483649] atoi=2147483647 | strtol=-2147483649 errno=0 reste=[] | (int)strtol=2147483647
[9223372036854775808] atoi=-1 | strtol=9223372036854775807 errno=ERANGE reste=[] | (int)strtol=-1
[3+3] atoi=3 | strtol=3 errno=0 reste=[+3] | (int)strtol=3
[--1] atoi=0 | strtol=0 errno=0 reste=[--1] | (int)strtol=0

### 8. bornes : log2(n!), log11(n!), n log2 n
n=3 : n! = 6 ; log2(n!) = 2.6 ; log11(n!) = 0.7 ; n*log2(n) = 4.8
n=5 : n! = 120 ; log2(n!) = 6.9 ; log11(n!) = 2.0 ; n*log2(n) = 11.6
n=100 : n! = - ; log2(n!) = 524.8 ; log11(n!) = 151.7 ; n*log2(n) = 664.4
n=500 : n! = - ; log2(n!) = 3767.4 ; log11(n!) = 1089.0 ; n*log2(n) = 4482.9

### 10. valgrind (cas 1 et 2)
-- cas 1
definitely lost: 400 bytes in 1 blocks
code de retour valgrind (sans --error-exitcode) : 0 ; avec --error-exitcode=42 : 42
-- cas 2
still reachable: 400 bytes in 1 blocks
code de retour valgrind (sans --error-exitcode) : 1 ; avec --error-exitcode=42 : 1
```
