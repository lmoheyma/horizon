# pipex : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les mécanismes, on fait expérimenter avec **bash** (la référence que désigne le sujet : « It must behave exactly like the following shell command ») et avec de petits programmes C qui montrent **un appel système à la fois** sur des situations qui ne sont pas pipex : un pipe sans lecteur, un child qui lit un pipe avec `read`, un `dup2` sur son propre stdout, un `execve` tel quel, un `access`, un zombie, un `unlink`. On ne donne **jamais** la solution ni de code C qui résout une partie du sujet : aucun programme ne combine `pipe` + `fork` + `dup2` + `execve`, aucun ne cherche une commande dans le PATH, aucun ne découpe `"ls -l"` en `argv`, aucun ne lit un here_doc jusqu'à un délimiteur. Le pipeline complet, on le **regarde faire par bash** et on compare.
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet **v5.0** fourni par l'auteur (version de l'intra, créé le 2026-01-07).
> - **[fiche]** : lu dans la copie publique de la feuille de correction (capture du 2023-02-18, en français, voir 2.1).
> - **[man]** : lu dans une man page (manpages-dev et manpages **5.10**-1ubuntu1, bash **5.1**-6ubuntu1.1, paquets d'Ubuntu 22.04 extraits au banc ; liens en §3).
> - **[lu]** : lu dans le code d'un tester ou dans une page web citée.
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous.
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-11-07.
>
> **Banc de test** : deux plateformes, mêmes commandes (Annexe A).
> - **amd64** : image `horizon-docs-verif-libft:22.04-amd64` (Dockerfile `scripts/verifier-docs-libft.Dockerfile` : Ubuntu 22.04, `build-essential valgrind libbsd-dev clang make binutils`), lancée avec `--platform linux/amd64` sur un Mac à puce Apple, donc **émulée par Rosetta**. bash **5.1.16**, `cc` = gcc **11.4.0**, glibc **2.35**, valgrind **3.18.1**. C'est la référence (le cluster est en Linux x86_64 [déduit, comme pour les cartes précédentes]). Chaque vérification est lancée **exactement comme le banc des pages** : `docker run --rm --platform linux/amd64 IMAGE bash --posix -c '<commande>'`, programmes C écrits par heredoc dans `"$(mktemp -d)"` (script `lancer.sh`, Annexe A).
> - **arm64** : image `horizon-libft-verif:22.04`, même contenu, native **aarch64**. Sert à lire ce qui affiche des **numéros de fd** (voir ci-dessous).
> - **macOS** : **non utilisé** pour cette carte. pipex se teste au cluster (Linux) ; `/proc`, `setpriv` et valgrind n'existent pas sur macOS. Les pages doivent le dire.
>
> **Rosetta et les fd** (carte libft §5.13, carte gnl) : sous émulation amd64, les fd **3 à 14** environ sont déjà ouverts dans chaque process (`/usr/bin/bash`, `/run/rosetta/rosetta`, `/usr/bin/dash`…). `valgrind --track-fds=yes` sur un programme qui oublie un fichier et un write end : **17 fd ouverts** en amd64 dont 12 « inherited from parent », **5** en arm64 (0, 1, 2, le fichier, le write end) [testé]. Une `verif` de page qui parle de fd doit filtrer (`grep pipe`, `grep hostname`) ou ne pas afficher de numéro.
>
> **Le banc tourne en root.** `open` et `access` ignorent alors les bits de droits (sauf `X_OK` sur un fichier sans aucun bit `x`) : `< secret cat` réussit même avec `chmod 000 secret` [testé]. Toutes les expériences de droits passent par `setpriv --reuid=65534 --regid=65534 --clear-groups` (utilisateur `nobody`), dans un dossier `chmod 777`. Au cluster, l'étudiant n'est pas root : les commandes des pages peuvent se taper sans `setpriv`, mais les `verif` doivent le garder.
>
> **Ordre des messages d'erreur** : les deux commandes d'un pipeline tournent en même temps ; quand les deux échouent, l'ordre de leurs messages sur stderr **change d'une exécution à l'autre** (`< nofile cat | nosuchcmd` : 5 fois `nofile` d'abord, 4 fois `nosuchcmd` d'abord, sur 9 essais amd64 et arm64) [testé]. De même, l'ordre entre une ligne de stdout et une ligne de stderr n'est pas fiable dans la sortie de `docker run`. **Aucune `verif` ne doit dépendre de cet ordre** : une regex par message, ou `[\s\S]*` entre les deux.

---

## 1. Sujet

### 1.0 Version de l'intra : 5.0 (PDF fourni par l'auteur) [sujet]

Le PDF fait 12 pages (« LaTeX with hyperref », créé le **2026-01-07**). Titre « Pipex », résumé : « This project will allow you to explore a UNIX mechanism in detail, one that you are already familiar with, by implementing it in your program. » « Version: 5.0 ».

| Chapitre | Titre | Page |
|---|---|---|
| I | Foreword (« Cristina: "Go dance salsa somewhere! :)" ») | 2 |
| II | Common Instructions | 3 |
| III | AI Instructions | 5 |
| IV | Mandatory part (IV.1 Examples, IV.2 Requirements) | 7 |
| V | Readme Requirements | 9 |
| VI | Bonus part | 10 |
| VII | Submission and peer-evaluation | 11 |

**Ce qui change par rapport à libft, ft_printf et get_next_line (à dire en tête de la Vue d'ensemble)** :
- **Le rendu est un programme**, `pipex`, avec un **Makefile** (règles `NAME, all, clean, fclean, re`), pas une fonction ni une bibliothèque [sujet].
- **La libft est autorisée** (« Libft authorized: Yes ») ; et « ft_printf or any equivalent YOU coded » [sujet]. Règle commune : la copier dans un dossier `libft` avec son Makefile, compilée par le Makefile du projet [sujet, chapitre II].
- **La référence de comportement est un shell** : « It must behave exactly like the following shell command: `$> < file1 cmd1 | cmd2 > file2` » ; et pour les erreurs : « If you are unsure, handle errors the same way as the shell command » [sujet]. Le sujet ne dit pas **quel** shell ; la fiche dit « la commande shell » [fiche]. Horizon prend `bash --posix` (spec du 2026-10-23, décision 9).
- **Premier projet où l'on crée des processes** : `fork`, `pipe`, `dup2`, `execve`, `waitpid` sont dans la liste [sujet].

### 1.1 Versions publiques et écarts

- **Copie publique du sujet** : dépôt `ARuzgar/42-Subjects`, `Cursus/pipex/en.subject.pdf` (<https://github.com/ARuzgar/42-Subjects/blob/main/Cursus/pipex/en.subject.pdf>) : **« Version: 3 »**, 9 pages, PDF créé le 2023-08-30, ajouté au dépôt le 2023-11-07 [lu]. C'est la même copie que la carte minishell utilisait pour minishell v7.1.
- **Écarts v3 → v5.0** (comparaison faite ligne à ligne sur les deux `pdftotext -layout`) :
  - v5.0 ajoute les chapitres **III « AI Instructions »**, **V « Readme Requirements »**, et dans **VII** le paragraphe sur la **modification en soutenance** ;
  - v3 disait dans Requirements « **You have to handle errors thoroughly.** In no way your program should quit unexpectedly (segmentation fault, bus error, double free, and so forth). » ; v5.0 ne garde que « Your program must never terminate unexpectedly (e.g., segmentation fault, bus error, double free, etc.). » : **l'exigence explicite de gestion d'erreurs a disparu** du chapitre IV, il reste « If you are unsure, handle errors the same way as the shell command » ;
  - « If you have any doubt, handle the errors like the shell command » (v3) devient « If you are unsure, handle errors the same way as the shell command » (v5.0) ;
  - « ft_printf **and** any equivalent YOU coded » (v3) devient « ft_printf **or** any equivalent YOU coded » (v5.0) ;
  - « This project is about handling pipes. » devient « This project focuses on handling pipes. » ; « Should behave like » devient « Its behavior should be equivalent to » dans IV.1 ;
  - liste des fonctions, arguments, exemples et bonus **identiques**.
- Je n'ai pas trouvé de v4 publique [à vérifier]. La v5.0 est la référence.

### 1.2 Partie obligatoire (v5.0) [sujet]

**Tableau de rendu** (mot pour mot) :

| | |
|---|---|
| Program Name | `pipex` |
| Files to Submit | `Makefile, *.h, *.c` |
| Makefile | `NAME, all, clean, fclean, re` |
| Arguments | `file1 cmd1 cmd2 file2` |
| External Function | `open, close, read, write, malloc, free, perror, strerror, access, dup, dup2, execve, exit, fork, pipe, unlink, wait, waitpid` ; `ft_printf or any equivalent YOU coded` |
| Libft authorized | `Yes` |
| Description | « This project focuses on handling pipes. » |

Texte (mot pour mot) :
- « Your program should be executed as follows: `./pipex file1 cmd1 cmd2 file2` »
- « It must take 4 arguments: • file1 and file2 are file names. • cmd1 and cmd2 are shell commands with their parameters. »
- « It must behave exactly like the following shell command: `$> < file1 cmd1 | cmd2 > file2` »
- IV.1 Examples : « `$> ./pipex infile "ls -l" "wc -l" outfile` Its behavior should be equivalent to: `< infile ls -l | wc -l > outfile` » ; « `$> ./pipex infile "grep a1" "wc -w" outfile` Its behavior should be equivalent to: `< infile grep a1 | wc -w > outfile` »
- IV.2 Requirements : « You must submit a Makefile that compiles your source files. It must not perform unnecessary relinking. » ; « Your program must never terminate unexpectedly (e.g., segmentation fault, bus error, double free, etc.). » ; « Your program must not have memory leaks. » ; « If you are unsure, handle errors the same way as the shell command: `< file1 cmd1 | cmd2 > file2` »

**Ce que le sujet ne dit pas** (important pour ne rien lui attribuer) [sujet ; relu en entier] :
- Rien sur ce que fait le programme avec **plus ou moins de 4 arguments** (« It must take 4 arguments » seulement). La fiche demande « 4 arguments, ni plus, ni moins » [fiche] ; le comportement (message, code de sortie) est libre.
- Rien sur les **quotes** dans `cmd1`/`cmd2` (`"grep 'a b'"`, `"awk '{print $1}'"`) : « shell commands with their parameters », et les deux exemples n'ont que des mots séparés par des espaces.
- Rien sur le **format des messages d'erreur**, ni sur le **code de sortie** du programme. « Like the shell » implique le status de la dernière commande [déduit ; bash(1), §2.3].
- Rien sur un **PATH absent** de l'environnement (`env -i ./pipex …`, `unset PATH`), ni sur les **chemins absolus** (`/bin/cat`).
- Rien sur une commande **vide** (`""`) ou faite d'espaces.
- Rien sur `file1` = `file2`.
- Le mot « file » : `file1` peut être `/dev/null`, `/dev/urandom` (un tester s'en sert, 2.2), un répertoire.
- Le sujet ne nomme ni `bash` ni `sh` [sujet] : la fiche dit « la commande shell » [fiche].

### 1.3 Fonctions externes autorisées [sujet]

`open, close, read, write, malloc, free, perror, strerror, access, dup, dup2, execve, exit, fork, pipe, unlink, wait, waitpid`, plus « ft_printf or any equivalent YOU coded » et la libft.

À noter [déduit] :
- **Pas de `execvp`/`execlp`** : seul `execve` est permis, et il **ne cherche pas dans le PATH** (`execve("echo", …)` → ENOENT, §2.3). La recherche est à écrire soi-même, à partir de `envp` (troisième paramètre de `main`) : `getenv` n'est pas dans la liste.
- **`access`** sert à tester un chemin avant `execve` ; il ne remplace pas la lecture de l'erreur d'`execve` (un répertoire passe `X_OK`, §2.3).
- **`unlink`** n'a d'usage évident que pour un fichier temporaire : un indice pour le here_doc du bonus, pas une obligation (§5.B.4).
- **`perror`, `strerror`** : pour des messages d'erreur dans le style du shell.
- **`dup`** en plus de `dup2`.
- **Pas de `fcntl`, `stat`, `opendir`, `isatty`, `signal`, `kill`** : rien pour tester le type d'un fichier autrement qu'en essayant [déduit].

### 1.4 Bonus (chapitre VI) [sujet]

« You can earn extra points if you: »
- « Handle multiple pipes. This: `$> ./pipex file1 cmd1 cmd2 cmd3 ... cmdn file2` Should behave like: `< file1 cmd1 | cmd2 | cmd3 ... | cmdn > file2` »
- « Support « and » when the first parameter is "here_doc". This: `$> ./pipex here_doc LIMITER cmd cmd1 file` Should behave like: `cmd << LIMITER | cmd1 >> file` »

**Les guillemets « et » sont dans le PDF** : le rendu de la page 10 affiche bien « Support « and » » [testé : `pdftoppm` de la page, lue à l'œil], en v5.0 comme en v3. C'est un artefact de LaTeX (`<<` et `>>` deviennent des guillemets en police T1) ; les blocs de code de la même page écrivent bien `<<` et `>>`, et la fiche dit « << et >> avec le paramètre here_doc » [fiche]. Les pages citent « `<<` and `>>` » et signalent l'artefact une fois.

Encadré : « The bonus part will only be assessed if the mandatory part is PERFECT. Perfect means the mandatory part has been integrally done and works without malfunctioning. If you have not passed ALL the mandatory requirements, your bonus part will not be evaluated at all. »

Règle commune (chapitre II) : « Bonuses must be placed in _bonus.{c/h} files, unless the subject specifies otherwise » ; règle `bonus` du Makefile.

Ce que le sujet ne dit pas sur le bonus : rien sur l'**expansion** des `$VAR` dans le here_doc (bash les expanse, §2.3), rien sur `<<-`, rien sur un délimiteur jamais tapé (fin de stdin), rien sur un prompt affiché pendant la lecture, rien sur le nombre maximal de commandes.

### 1.5 Chapitres III, V, VII [sujet]

- **III « AI Instructions »** : même texte que libft, ft_printf et get_next_line. L'exemple de mauvaise pratique tombe pile sur le projet : « I let Copilot generate my code for a key part of my project. It compiles, but I can't explain how it handles pipes. During the evaluation, I fail to justify and I fail my project. »
- **V « Readme Requirements »** : `README.md` à la racine ; première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec l'usage de l'IA). « Any required additions will be explicitly listed below. » : **aucune** addition n'est listée pour pipex (contrairement à get_next_line et son algorithme).
- **VII « Submission and peer-evaluation »** : modification en soutenance possible « if it is mentioned in the evaluation guidelines », « feasible within a few minutes ». La fiche publique (2023) n'en parle pas (2.1).

### 1.6 Règles communes (chapitre II) qui comptent pour pipex [sujet]

- Norm, bonus compris ; une erreur = 0.
- « Your functions should not quit unexpectedly (segmentation fault, bus error, double free, etc.) except for undefined behavior. » ; IV.2 le répète **sans** l'exception « undefined behavior » : « Your program must never terminate unexpectedly » [sujet]. Avec 0, 1, 2, 3 ou 5 arguments, le programme ne doit pas planter (michmos le teste, 2.2).
- « All heap-allocated memory must be properly freed when necessary. Memory leaks will not be tolerated. » : y compris dans un child qui n'a pas pu faire `execve` (commande introuvable) et qui sort [déduit].
- Makefile avec `cc`, `-Wall -Wextra -Werror`, sans relink ; règles `$(NAME), all, clean, fclean, re`, `bonus` pour le bonus.
- libft copiée dans `libft/` avec son Makefile, compilée par le Makefile du projet.

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, dossier `Cursus/Pipex` (<https://github.com/wormav/42_eval/tree/main/Cursus/Pipex>). Une **capture d'écran** (`img/all.jpg`, 1080 × 12922) de l'intra **en français**, URL `projects.intra.42.fr/scale_teams/5081437/edit`, campus **42 Lausanne** (dépôt `vogsphere.42lausanne.ch`), datée par ses métadonnées EXIF du **2023-02-18** ; ajoutée au dépôt le 2025-01-30 (commit unique). La page `index.html` du même dossier est **vide** (pas de transcription, contrairement à get_next_line). Elle précède la v3 (août 2023) et la v5.0 [fiche ; déduit].

Contenu [fiche] :
- **Introduction et Guidelines** : les mêmes que les autres projets (dépôt cloné, alias, scripts de test, flags).
- **Tests préliminaires** : rendu non vide, Norme, triche (-42), « Pas d'erreur de compilation ni de Makefile qui relink ».
- **Instructions générales** : « Si un crash ou une erreur se produit de manière inattendue (erreur de segmentation, bus error, affichage anormal, etc.), utilisez le flag "Crash" ! » ; « Le Makefile compile l'exécutable avec les options demandées. » ; « L'exécutable est nommé "pipex". » ; « Aucune fonction interdite n'est utilisée. »
- **Partie obligatoire** : « La commande "./pipex file1 cmd1 cmd2 file2" doit se comporter comme cette commande : "< file1 cmd1 | cmd2 > fichier2" ».
  - **Gestion des erreurs et des arguments** : « Le programme prend 4 arguments, ni plus, ni moins (sauf pour la partie bonus) et uniquement dans le bon ordre. » ; « La gestion des erreurs est correcte : fichiers (in)existants, droits des fichiers, binaire de commande (in)existants, etc. » Sinon « l'évaluation s'arrête ici ».
  - **Le programme** : « Le programme fait ce qui est demandé dans le sujet sans afficher des informations/étapes supplémentaires par rapport à la commande shell. » ; « Faites vos propres tests et comparez les résultats du programme avec ceux de la sortie de la commande originale. »
- **Partie bonus** (« Les bonus ne seront examinés que si la partie obligatoire est excellente […] avec une gestion d'erreur parfaite même en cas d'usage inattendu ») :
  - **Plusieurs pipes** : « Le programme gère l'utilisation de plusieurs pipes les uns après les autres. […] Si c'est bon seulement pour 2 pipes dans la même commande mais pas pour 5, ce bonus ne doit pas être compté. »
  - **<< et >> avec le paramètre here_doc** : « Le programme réplique l'utilisation de << et >>. Testez plusieurs fois quelque chose comme : "CMD << STOP_VALUE | CMD1 >> fichier1" »
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Invalid compilation, Norme, Cheat, Crash, Concerning situation, Leaks, Forbidden function. (Pas de « Can't support / explain code » sur cette capture.)

Conséquences [déduit] :
- Tout est **comparatif** : le correcteur tape la commande shell et la compare au programme. Ce qui compte : le contenu de `file2`, ce qui s'affiche (« sans afficher des informations/étapes supplémentaires » : pas de messages de débogage), et ce que le shell affiche en cas d'erreur. Le **code de sortie** n'est pas cité par la fiche, mais un correcteur qui tape `echo $?` le verra.
- « fichiers (in)existants, droits des fichiers, binaire de commande (in)existants » : les trois familles de cas du §2.3.
- « Testez plusieurs fois » le here_doc : `>>` doit **ajouter** à chaque fois, pas écraser.
- La fiche ne prévoit pas de modification en soutenance ; la v5.0 le permet « if it is mentioned in the evaluation guidelines » [à vérifier sur la fiche actuelle].

### 2.2 Testers publics

| Tester | URL | Ce qu'il teste réellement | Remarques |
|---|---|---|---|
| **pipex-tester** (vfurmane) | <https://github.com/vfurmane/pipex-tester> | Script bash `run.sh` : compilation, `nm -u` contre la liste des fonctions autorisées, pas de crash avec 0 à 3 paramètres, « exits with the last command's status code » (`exit 5` via un script `assets/exit` mis dans le PATH → attend 5), infile introuvable (`not-existing/deepthought.txt`), outfile impossible (`not-existing/…`), commande non exécutable, `PATH=/not/existing:$PATH`, variables d'environnement transmises (`VAR1`, `VAR2` lus par un script), `notexisting` en cmd1 puis en cmd2 (stderr doit contenir « command not found », status 127 attendu en cmd2), chemin absolu (`$(which cat)`), `/dev/urandom` + `head -1` (timeout). valgrind `--leak-check=full --show-leak-kinds=all --errors-for-leak-kinds=all` sous Linux, désactivé sur macOS [lu dans `run.sh`]. | Dernier push **2022-06-26**, 77 étoiles. **Indulgent sur le status** : tout code < 128 compte OK ; un code différent de l'attendu n'est qu'un avertissement jaune [lu]. Pour l'infile absent, la sortie attendue est celle de `< /dev/null grep Now \| wc -w` : **cmd2 doit tourner sur une entrée vide** [lu]. |
| **42_pipex_tester** (michmos) | <https://github.com/michmos/42_pipex_tester> | « for linux ». Compare avec la vraie commande shell, rejouée par `eval` : **contenu de l'outfile**, **status exact**, **durée** (± 1 s : « differences here may indicate that your parent is not waiting for all children to terminate »), leaks du **parent seulement** (`valgrind --leak-check=full --errors-for-leak-kinds=all`, sans `--trace-children`). Cas : `cat -e`, `ls -la`, options séparées ou collées, outfile inexistant, `grep` sans résultat, infile vide, `sleep 3` en cmd1, `cat \| head -2` sur un gros fichier, infile introuvable (dont `cat` puis `sleep 3`), infile et outfile en `chmod 000`, commande introuvable en cmd1 et cmd2, option invalide (`cat -nonexistingflag`), 0 à 3 arguments et chaînes vides (leaks seulement), bonus 3 commandes et **~100 `cat -e`**, here_doc `EOF` [lu dans `run.sh`, `test.sh`]. | Dernier push **2025-03-30**, 51 étoiles. Timeout 7 s. Un status entre 129 et 249 est classé « FATAL ERROR » [lu]. Remplit l'outfile existant d'un texte avant chaque test pour vérifier `>` (écrase) et `>>` (ajoute). |
| **pipexMedic** (gmarcha) | <https://github.com/gmarcha/pipexMedic> | Programme C : compare outfile, **stdout, stderr** et exit code avec `bash -c "< input … > outputBash"` ; sous-ensembles de tests, droits de fichiers, parallélisme [lu dans `src/test.c`, README]. | Dernier push 2023-08-29, Linux seulement. Remplace `bash` par `pipex` dans le stderr de bash avant de comparer (`sed 's/bash/pipex/g'`) : il attend des messages **au format de bash** préfixés `pipex:` ; **convention de tester**, le sujet ne l'exige pas. Le README le dit : « Error tests are very punitive. There is no need to pass them to validate the project. » |
| Autres | Yoo0lh/pipex_tester_42 (2022-01), denisgodoy/pipex-tester (2022-01), bastienkody/pipex_tester (2023-10), ael-bekk/PIPEX_TESTER (2023-08), Fren2804/42_pipex_tester (2025-05) | — | Non lus [à vérifier avant de les citer]. Francinette n'a pas de tests pipex lus ici (archivé le 2024-12-06). |

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes sur bash, `execve`, `access`, `pipe`, `dup2`, `waitpid`, `unlink` sont **[testé]** en amd64 (programmes et commandes en Annexe A). Les lignes sur `pipex` décrivent ce qu'implique « like the shell », ce qu'attendent la fiche ou les testers.

| Cas | Comportement de bash (ou de l'appel système) | Pourquoi c'est un piège |
|---|---|---|
| Cas de base | `< infile grep a1 \| wc -l > outfile` sur `a1 b / a2 / b3 a1` : status 0, outfile `2` | Exemple du sujet ; référence pour un harnais de comparaison. |
| **infile absent** | `bash: line 1: nofile: No such file or directory` ; **`wc -l` tourne quand même** sur une entrée vide ; outfile contient `0` ; **status 0** | Le piège n°1. L'échec de la redirection ne touche **que** cmd1 ; cmd2 lit un pipe que personne n'écrit, reçoit EOF et écrit son résultat. Le status est celui de **cmd2**. Un pipex qui s'arrête au premier fichier manquant (ou qui rend 1) ne fait pas « like the shell ». vfurmane compare la sortie avec `< /dev/null grep Now \| wc -w` ; michmos compare le status exact. |
| infile absent, outfile existant | outfile **tronqué** puis rempli par cmd2 (`ancien` → `0`), status 0 | `> outfile` est fait par cmd2, indépendamment de cmd1. |
| infile sans droit de lecture (`chmod 000`, utilisateur `nobody`) | `bash: line 1: secret: Permission denied`, status 0 (cmd2 tourne) | Même logique que l'infile absent. **En root, aucune erreur** : tester en utilisateur normal. |
| infile = répertoire | `< /tmp cat` : la **redirection réussit** (`open` d'un répertoire en lecture marche), c'est `cat` qui échoue : `cat: -: Is a directory` ; `PIPESTATUS` = `1 0` | Une ouverture réussie ne garantit pas une lecture réussie (carte gnl, `EISDIR`). |
| `< nofile nosuchcmd` | **Un seul message** (`nofile: No such file or directory`) : bash ne signale pas la commande introuvable | « command not found » n'est écrit que si les redirections de la commande ont réussi. La **recherche**, elle, a lieu avant les redirections (mesure FIFO, §5.C.9) ; seul le message vient après [testé]. |
| outfile impossible à créer (`nope/out`) | `bash: line 1: nope/out: No such file or directory`, **status 1** ; cmd1 a tourné | Le status vient de la redirection ratée de cmd2 : « If a command fails because of an error during expansion or redirection, the exit status is greater than zero » [man bash(1)]. |
| outfile sans droit d'écriture (`chmod 444`, `nobody`) | `bash: line 1: ferme: Permission denied`, **status 1** | Idem. |
| outfile = répertoire | `bash: line 1: d: Is a directory`, status 1 | Idem. |
| Les deux fichiers en erreur | Deux messages (ordre variable), status 1 | Les deux redirections sont tentées, chacune dans sa commande. |
| outfile créé | `> outfile` crée le fichier et le **tronque** ; `>>` crée de même et **ajoute**. Droits : `-rw-r--r--` avec `umask 022`, mais **`-rw-rw-rw-`** avec `umask 000` et `-rw-rw-r--` avec `umask 002` : bash demande le mode **0666** | « the mode of the created file is (mode & ~umask) » [man open(2)]. Un pipex qui passe 0644 à `open` donne `-rw-r--r--` quel que soit l'`umask` : un `ls -l` des deux outfiles le montre dès que l'`umask` n'est pas 022 [testé ; déduit]. |
| **cmd2 introuvable** | `bash: line 1: nosuchcmd: command not found`, **status 127**, outfile **créé, vide** | L'outfile est ouvert (créé, vidé) avant que bash signale la commande introuvable (§5.C.9). vfurmane attend 127 et « command not found » dans stderr. |
| **cmd1 introuvable** | `command not found`, puis `wc -l` affiche `0` ; **status 0** | Le status est celui de la dernière commande [man bash(1) : « The return status of a pipeline is the exit status of the last command, unless the pipefail option is enabled. »]. |
| Status = dernière commande | `< infile cat \| sh -c "exit 5"` → 5 ; `< infile sh -c "exit 5" \| cat` → 0 | vfurmane : « exits with the last command's status code ». |
| **Ordre de fin ≠ ordre des commandes** | `sh -c "sleep 1; exit 3" \| sh -c "exit 4"` → 4 ; `sh -c "exit 3" \| sh -c "sleep 1; exit 4"` → 4 | Le status est celui de la dernière commande **du pipeline**, pas du dernier process à finir. Un `wait` qui garde « le dernier qui finit » se trompe [déduit]. |
| La dernière commande tuée par un signal | `echo x \| sh -c 'kill -TERM $$'` → **143** (128 + 15) | Règle 128 + n de bash ; michmos classe 129-249 en « FATAL ERROR » côté pipex [lu]. Voir minishell, Exit status. |
| **Le shell attend toutes les commandes** | `time (< /etc/hostname sleep 1 \| true)` → **1,04 s** ; `time (< nofile cat \| sleep 1)` → 1,04 s | « The shell waits for all commands in the pipeline to terminate before returning a value. » [man bash(1)]. michmos mesure la durée (± 1 s) pour le vérifier. |
| cmd1 sans fin, cmd2 qui s'arrête | `< /dev/urandom cat \| head -c 5` : se termine, 5 octets ; `PIPESTATUS` = `141 0` : `cat` est tué par **SIGPIPE** (128 + 13) ; `$?` = 0 | « If all file descriptors referring to the read end of a pipe have been closed, then a write(2) will cause a SIGPIPE signal to be generated for the calling process. » [man pipe(7)]. Si un process garde un read end ouvert, `cat` ne reçoit jamais SIGPIPE et le programme ne se termine pas (timeout de vfurmane) [déduit]. |
| **Write end oublié** | `eof.c` : le child lit jusqu'à EOF ; si le child **ou** le parent garde un write end ouvert, `read` ne rend jamais 0 : bloqué, `timeout 3` → **exit 124** | « If all file descriptors referring to the write end of a pipe have been closed, then an attempt to read(2) from the pipe will see end-of-file (read(2) will return 0). » [man pipe(7)]. Dans pipex, cmd2 (un `wc`, un `cat`) attend EOF : un write end resté ouvert dans **n'importe quel** process le bloque [déduit]. |
| Capacité d'un pipe | `capacite.c` : 65 536 octets écrits sans lecteur ; à 65 537, `write` **bloque** (`timeout 2` → 124) | « the pipe capacity is 16 pages (i.e., 65,536 bytes in a system with a page size of 4096 bytes) » [man pipe(7)]. Conséquence : lancer cmd1, **attendre qu'il finisse**, puis lancer cmd2, bloque dès que cmd1 écrit plus de 64 Kio [déduit]. Le gros fichier de michmos (`big_text.txt`) et `/dev/urandom` le révèlent. |
| Gros flux | `< gros cat \| wc -c` sur 1 000 000 octets : `1000000` | Les deux commandes tournent en parallèle ; le pipe ne contient jamais plus de 64 Kio [déduit]. |
| Zombie | `zombie.c` : un child fini mais pas attendu est en état **`Z`** dans `/proc/<pid>/stat` ; après `waitpid`, `WEXITSTATUS` 3 et `/proc/<pid>` a disparu | « A child that terminates, but has not been waited for becomes a "zombie". » [man wait(2)]. Un pipex qui n'attend que le dernier child laisse l'autre zombie jusqu'à sa propre fin [déduit]. |
| Commande en chemin absolu | `< infile /bin/cat \| /usr/bin/wc -l` → `1`, status 0 | Un mot qui contient un `/` n'est pas cherché dans le PATH [man bash(1) « COMMAND EXECUTION »]. vfurmane teste `$(which cat)`. |
| Chemin absolu inexistant | `/nope/cat` : `bash: line 1: /nope/cat: No such file or directory` (pas « command not found »), 127 | Deux messages différents selon qu'il y a un `/` ou non. |
| **PATH absent** (`unset PATH`) | `cat: No such file or directory`, `wc: No such file or directory` (pas « command not found »), **status 127** ; avec chemins absolus, tout marche | Sans PATH, bash cherche le mot dans le répertoire courant [déduit du message]. Le sujet ne dit rien ; un pipex doit au moins **ne pas planter** quand `PATH=` manque dans `envp`. |
| `PATH=` vide | Même résultat que `unset PATH` | |
| **`env -i`** | `env -i ./envp` : **0 variable** dans `envp`, PATH absent. Mais `env -i bash --posix -c env` affiche `PWD`, `SHLVL`, `_` : bash ajoute ces variables, **pas PATH** ; et bash trouve quand même `ls` (il a un PATH par défaut, non exporté : « The default path is system-dependent ») | `env -i ./pipex infile cat wc outfile` : `envp` est vide. Comparer à `env -i bash -c '< infile cat \| wc > outfile'` est trompeur : bash a son PATH interne. C'est un cas où « like the shell » ne se transpose pas (§5.B.3). |
| Commande vide `""` | `bash: line 1: : command not found`, 127 (en cmd2) ; `" "` : `bash: line 1:  : command not found` | michmos passe `""` en cmd1 et cmd2 (leaks seulement). Un découpage de `""` donne un tableau vide : `argv[0]` n'existe pas [déduit]. |
| Fichier non exécutable | `./s` : `Permission denied`, **126** | « If a command is found but is not executable, the return status is 126. » [man bash(1)] |
| Répertoire comme commande | `./d` : `Is a directory`, **126** ; mais `execve("./d")` rend **EACCES** (« Permission denied ») | bash affiche un message plus précis que `strerror(errno)`. Un pipex qui fait `perror` après `execve` dira « Permission denied » [testé ; déduit]. |
| `access` sur un répertoire | `access("./d", X_OK)` → **0** ; `execve("./d")` → -1 EACCES | `access` ne dit pas « exécutable », il dit « le bit `x` est là ». « EACCES The file or a script interpreter is not a regular file. » [man execve(2)] |
| `access` en root | `access("./s", X_OK)` → -1 pour un fichier **sans aucun** bit `x`, même en root | « If the calling process is privileged (i.e., its real UID is zero), then an X_OK check is successful for a regular file if execute permission is enabled for any of the file owner, group, or other. » [man access(2)] |
| `execve` ne cherche pas | `execve("echo", …)` → -1, **ENOENT** ; `execve("/bin/echo", …)` → `salut` | `execve` prend un **chemin**. La recherche dans le PATH, c'est le shell (ou `execvp`, interdit). |
| `execve` ne découpe pas | `execve("/bin/ls -l", …)` → ENOENT : le fichier `/bin/ls -l` (avec l'espace) n'existe pas | `"ls -l"` est **un** argument de pipex ; il faut en faire un chemin et un `argv` [déduit]. |
| `execve` réussi | Le code après `execve` ne s'exécute pas ; `/bin/sh -c 'echo "un argument"'` reçoit bien un argument contenant un espace | « execve() does not return on success » [man execve(2)]. Rien de ce qui suit `execve` n'est exécuté **si** l'appel réussit : ce qui suit est donc le chemin d'erreur. |
| **Quotes dans une commande** | bash : `< infile awk '{print $1}'` → `a1`, `a2` ; `< infile grep "a1 b"` → 1 ligne | Le sujet n'en parle pas. Un découpage sur les espaces (`ft_split`) passe `'{print` et `$1}'` à `awk` : erreur de syntaxe d'awk [déduit]. Aucun des trois testers lus n'utilise de quotes [lu]. Hors sujet (§5.B.2). |
| `file1` = `file2` | `< f cat \| cat > f` → `f` vide (taille 0) au banc | `> f` tronque pendant que cmd1 lit : le résultat dépend de qui passe en premier ; **ne pas le citer comme comportement garanti** [testé une fois ; déduit]. |
| Tronque vs ajoute | `echo un \| cat > out` puis `echo deux \| cat >> out` : `un`, puis `un` `deux` | `O_TRUNC` vs `O_APPEND` [man open(2)]. michmos préremplit l'outfile pour le vérifier. |
| here_doc : délimiteur exact | `cat << FIN \| wc -l` avec les lignes `un`, `  FIN`, `FIN ` puis `FIN` : **3** lignes comptées | « until a line containing only delimiter (with no trailing blanks) is seen » [man bash(1)]. Espaces avant ou après : ce n'est pas le délimiteur. |
| here_doc : `>>` deux fois | Deux heredocs `… \| wc -l >> outfile` : outfile contient `3` puis `1` | Fiche : « Testez plusieurs fois ». |
| here_doc : expansion | Délimiteur non quoté : `HOME vaut $HOME` → `HOME vaut /root` ; délimiteur quoté (`"FIN"`) : rien n'est remplacé | « If word is unquoted, all lines of the here-document are subjected to parameter expansion » [man bash(1)]. Le sujet n'en dit rien ; aucun tester lu ne le vérifie (§5.B.5). |
| here_doc : fin de l'entrée sans délimiteur | `bash: line 3: warning: here-document at line 1 delimited by end-of-file (wanted `FIN')`, la commande **s'exécute** avec ce qui a été lu (`2`), status 0 | Ctrl-D au clavier = fin de l'entrée. Voir minishell, Heredoc. |
| here_doc et cmd qui ne lit pas | `ls -d / << L \| cat` : `/` | La commande n'est pas obligée de lire son entrée ; le texte est lu quand même par le shell avant [déduit]. |
| `unlink` d'un fichier ouvert | `efface.c` : après `unlink`, `access` → -1, mais `read` sur un fd déjà ouvert rend encore les 12 octets | « If the name was the last link to a file but any processes still have the file open, the file will remain in existence until the last file descriptor referring to it is closed. » [man unlink(2)] |
| `dup2` | `dup2.c` : après `dup2(fd, 1)`, `write(1, …)` va dans le fichier ; stderr ne bouge pas | « If the file descriptor newfd was previously open, it is silently closed before being reused. » [man dup(2)] |
| fd oublié | valgrind `--track-fds=yes` sur `fdfuite.c` (arm64) : « FILE DESCRIPTORS: 5 open (3 std) at exit. », « Open file descriptor 5: » (le write end, `pipe (pipe.c:29)`), « Open file descriptor 3: /etc/hostname » | valgrind 3.18 compte les 3 std. Sous Rosetta : 17 fd, dont 12 hérités : lire en arm64 ou au cluster. |
| Beaucoup de pipes | bash avec `ulimit -n 12` : 19 `cat` en pipeline → `1`, status 0 (amd64, alors qu'une dizaine de fd sont déjà pris par Rosetta ; même résultat en arm64) | bash ne garde pas tous les pipes ouverts en même temps [déduit]. michmos lance ~100 `cat -e` (bonus). |
| Cinq pipes | `< /etc/hostname cat \| cat \| cat \| cat \| cat \| wc -l` → `1` | La fiche bonus : « bon seulement pour 2 pipes […] mais pas pour 5 » = pas compté. |
| Messages d'erreur dans l'ordre | Ordre **variable** quand les deux commandes échouent (voir le banc) | Ne pas comparer l'ordre des lignes de stderr avec bash. |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet pipex v5.0 | PDF de l'intra (fourni par l'auteur, non public) | Exigences exactes | Source primaire. |
| R2 | Sujet pipex v3 (copie ARuzgar) | <https://github.com/ARuzgar/42-Subjects/blob/main/Cursus/pipex/en.subject.pdf> | Le même sujet sans III, V, VII ; « You have to handle errors thoroughly » | Pour recouper ; écarts en 1.1. |
| R3 | Feuille de correction (copie wormav, capture 2023-02-18, FR) | <https://github.com/wormav/42_eval/tree/main/Cursus/Pipex> | 4 arguments ; fichiers et droits ; binaires (in)existants ; comparer au shell ; bonus 5 pipes et here_doc | Seule copie publique trouvée ; antérieure aux v3 et v5.0. |
| R4 | `bash(1)` 5.1 (paquet `bash` 5.1-6ubuntu1.1) ; en ligne : <https://manpages.ubuntu.com/manpages/jammy/man1/bash.1.html> | idem | « Pipelines » (status de la dernière commande, l'attente de toutes, subshells), « COMMAND EXECUTION » (recherche dans le PATH), « EXIT STATUS » (126, 127, 128 + n), « REDIRECTION » (`<`, `>`, `>>`, « Here Documents ») | La référence de comportement. |
| R5 | `pipe(2)`, `pipe(7)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man2/pipe.2.html>, <https://manpages.ubuntu.com/manpages/jammy/man7/pipe.7.html> | `pipefd[0]` read end, `pipefd[1]` write end ; EOF quand tous les write ends sont fermés ; SIGPIPE ; capacité 65 536 ; « no concept of message boundaries » | Le cœur du projet. |
| R6 | `fork(2)`, `wait(2)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man2/fork.2.html>, <https://manpages.ubuntu.com/manpages/jammy/man2/wait.2.html> | « The child inherits copies of the parent's set of open file descriptors. » ; `waitpid(pid, …)` ; zombie ; `WIFEXITED`, `WEXITSTATUS`, `WIFSIGNALED`, `WTERMSIG` | Deux children, deux attentes, un status à rendre. |
| R7 | `dup(2)`, `open(2)`, `close(2)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man2/dup.2.html>, <https://manpages.ubuntu.com/manpages/jammy/man2/open.2.html> | `dup2` ferme `newfd` puis le réutilise ; `O_CREAT`, `O_TRUNC`, `O_APPEND`, `mode` et `umask` | Redirections. |
| R8 | `execve(2)`, `access(2)`, `environ(7)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man2/execve.2.html>, <https://manpages.ubuntu.com/manpages/jammy/man2/access.2.html>, <https://manpages.ubuntu.com/manpages/jammy/man7/environ.7.html> | « does not return on success » ; ENOENT, EACCES (« not a regular file ») ; `F_OK`, `X_OK`, cas de root ; `envp` et PATH | Lancer une commande, et pourquoi elle échoue. |
| R9 | `unlink(2)`, `perror(3)`, `strerror(3)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man2/unlink.2.html>, <https://manpages.ubuntu.com/manpages/jammy/man3/perror.3.html> | Un fichier ouvert survit à `unlink` ; format `préfixe: message` de `perror` | Bonus here_doc, messages d'erreur. |
| R10 | codequoi, « Créer et tuer des processus fils en C » (2022-10-22) | <https://www.codequoi.com/creer-et-tuer-des-processus-fils-en-c/> | `fork`, mémoire dupliquée, orphelin, **zombie**, `wait`/`waitpid`, macros de status | En français ; aucun `pipe`, `dup2` ni `execve` dans ses exemples, ne parle pas de pipex (vérifié). |
| R11 | codequoi, « Pipe : une méthode de communication inter-processus » (2022-10-31) | <https://www.codequoi.com/pipe-une-methode-de-communication-inter-processus/> | Read end, write end, blocage, **pourquoi une extrémité non fermée empêche l'EOF** ; `cat test.txt \| wc -l` en schéma | Un seul exemple de code : parent qui écrit, child qui lit avec `read`, sans `dup2` ni `execve` (vérifié). Ne parle pas de pipex. |
| R12 | codequoi, « Manipuler un fichier à l'aide de son descripteur en C » | <https://www.codequoi.com/manipuler-un-fichier-a-laide-de-son-descripteur-en-c/> | Tables du noyau, `open` et ses flags, `dup`/`dup2`, `unlink` | Générique (déjà R10 de la carte gnl). |
| R13 | codequoi, « errno et la gestion d'erreur en C » (2022-11-01) | <https://www.codequoi.com/errno-et-la-gestion-derreur-en-c/> | `errno`, `perror` (`open: <message>`), `strerror` | Pour des messages dans le style du shell. |
| R14 | OSTEP, « Interlude: Process API » | <https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-api.pdf> | `fork`, `exec`, `wait`, et **pourquoi la séparation fork/exec permet les redirections** (exemple `wc p3.c > newfile.txt`) | Déjà gardé par la carte minishell (R9) ; son `p4.c` fait une redirection isolée, pas un pipeline [à relire avant de le citer dans une page pipex]. |
| R15 | vfurmane/pipex-tester | <https://github.com/vfurmane/pipex-tester> | Cas d'erreurs, status de la dernière commande, PATH modifié, `/dev/urandom` | Le plus connu ; indulgent sur le status. |
| R16 | michmos/42_pipex_tester | <https://github.com/michmos/42_pipex_tester> | Comparaison exacte avec le shell (outfile, status, durée), droits, bonus long, here_doc | Le plus récent (2025) et le plus strict sur le status. |
| R17 | gmarcha/pipexMedic | <https://github.com/gmarcha/pipexMedic> | Comparaison de stderr avec bash | Ses tests d'erreur sont des **conventions de tester** (son README le dit). |
| R18 | Pages Horizon existantes | `/comprendre/minishell/processes`, `execve`, `pipes`, `redirections`, `heredoc`, `exit-status` ; `/comprendre/libft/file-descriptors-et-write`, `/comprendre/libft/tableaux-de-chaines` ; `/comprendre/get_next_line/fd-et-read`, `erreurs-et-fd-invalides` | fd, pipes, `dup2`, `execve` et PATH, 126/127, zombies, heredoc, `ft_split` | Les pages pipex **renvoient** au lieu de répéter (§4). Attention à l'ordre du cursus : pipex vient **avant** minishell (spec du 2026-10-25) ; un renvoi doit rester facultatif (la page pipex se lit seule, la page minishell approfondit). |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| 42 cursus gitbook, pipex « Functions used » | <https://42-cursus.gitbook.io/guide/2-rank-02/pipex/functions-used> | L'exemple de `pipe()` construit un pipeline `cat \| grep` complet avec `fork`, `dup2` et `execve` en chemin absolu : la moitié du projet en un bloc. |
| 42 cursus gitbook, pipex « Building the thing » | <https://42-cursus.gitbook.io/guide/2-rank-02/pipex/building-the-thing> | Renvoie au dépôt complet de l'auteur (corrigé) ; et sa checklist contient deux conseils contraires au comportement de bash : « Check the existence of infile and outfile » (en tête) et « Wait for all the processes to end before writing to the outfile ». |
| 42 cursus gitbook, « Understand pipex » | <https://42-cursus.gitbook.io/guide/2-rank-02/pipex/understand-pipex> | Pas de code, explications des opérateurs `<`, `\|`, `>`, `>>`, `<<` : inoffensive mais n'apporte rien de plus que bash(1) et les pages minishell. Peut être citée [décision de l'auteur]. |
| mcombeau/pipex (autrice de codequoi) | <https://github.com/mcombeau/pipex> | Projet complet (corrigé). Les articles codequoi restent gardés. Aucun article codequoi « pipex » n'existe à l'adresse supposée (404). |
| Dépôts GitHub d'étudiants « pipex » | (nombreux : Kuninoto, f-corvaro, dpetrosy, jhesso…) | Corrigés. |
| Articles Medium « pipex explained » | — | Ceux que donnent les recherches décrivent le pipeline pas à pas avec le code ; écartés sans être listés un par un. |
| Purdue, « Writing Your Own Shell » ; Brennan, « Write a Shell in C » | voir carte minishell §3.2 | Même raison que pour minishell : code d'executor copiable. |
| Testers non lus | voir 2.2 | Non lus. |

---

## 4. Concepts

Découpage en **9 pages**. L'ordre suit le travail d'un étudiant : savoir ce que doit faire le programme et **comment le comparer à bash**, puis les briques une par une (processes, pipe, `dup2` et fichiers, `execve`), puis les erreurs et le status (le gros de la soutenance), puis les deux bonus.

**Ce qui est déjà couvert ailleurs** (les pages renvoient au lieu de répéter, tableau ci-dessous). pipex vient **avant** minishell dans le cursus : la page pipex doit se suffire à elle-même pour pipex, et dire « pour aller plus loin, la page minishell X » [déduit ; §5.B.8].

| Page pipex | Déjà couvert | Ce que la page pipex ajoute |
|---|---|---|
| `vue-ensemble` | Règles IA, README, modification en soutenance (vue d'ensemble des autres projets) | Le programme `pipex`, 4 arguments, « like the shell », fiche 2023, testers. |
| `comparer-a-bash` | — | Construire son harnais de comparaison (outfile, status, stderr, durée). |
| `processes-et-waitpid` | minishell `processes` (fork, wait, zombie, parallélisme, « le shell attend tout le monde ») | Deux children à attendre, `waitpid` d'un pid précis, le status du **dernier**, l'ordre de fin. |
| `pipe-et-fd-a-fermer` | minishell `pipes` (table des fd, EOF, SIGPIPE, atelier `pipes`, `cat \| cat \| ls`) ; libft `file-descriptors-et-write` ; gnl `fd-et-read` (`read` sur un pipe) | Capacité 64 Kio et blocage ; `valgrind --track-fds` ; compter les extrémités dans **trois** process. |
| `dup2-et-fichiers` | minishell `redirections` (`dup2`, `<`, `>`, `>>`, redirection qui échoue, ordre) | Qui ouvre `file1` et `file2`, et quand ; outfile créé même si cmd2 échoue ; mode 0666 et `umask`. |
| `execve-argv-et-path` | minishell `execve` (PATH, ordre, `unset PATH`, 126/127, `type`) ; libft `tableaux-de-chaines` (`ft_split`) | `execve` sans recherche, `"ls -l"` en `argv`, `access` vs erreurs d'`execve`, `envp` sous `env -i`, quotes hors sujet. |
| `erreurs-et-exit-status` | minishell `exit-status` (status brut, 128 + n, PIPESTATUS) ; gnl `erreurs-et-fd-invalides` (`errno`) | Le tableau complet cas × message × status × outfile ; `perror`/`strerror` ; infile absent = 0. |
| `bonus-plusieurs-pipes` | minishell `pipes` (atelier `pipeline`) | n commandes, n - 1 pipes, toutes les extrémités ; 5 pipes ; ~100 commandes. |
| `bonus-here-doc` | minishell `heredoc` (expansion, ctrl-C/ctrl-D, où ranger le texte : pipe ou fichier) ; gnl (lire une ligne) | `here_doc LIMITER`, `>>`, délimiteur exact, expansion hors sujet, 5 arguments. |

Les expériences se font dans le banc ou sur un poste Linux 42. Chaque résultat attendu est **[testé]** en amd64 sous `bash --posix -c`, sauf mention ; « arm64 » quand un numéro de fd compte.

**Atelier interactif** : le type `atelier` accepte `pipes | pipeline` (`src/partage/docs.ts`). Ces deux ateliers de minishell servent tels quels pour pipex (concepts 4 et 8). Les autres idées sont des pistes ; à défaut, des étapes « prédis puis teste ».

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de pipex v5.0 | Ce que demande le sujet (et ce qu'il ne dit pas), fonctions autorisées, libft permise, fiche, testers. |
| 2 | `comparer-a-bash` | « Exactly like the shell » : bash comme référence | Le sujet donne un oracle ; apprendre à comparer outfile, status, stderr et durée avant d'écrire une ligne. |
| 3 | `processes-et-waitpid` | Deux processes, deux attentes : `fork` et `waitpid` | Parallélisme, attente de tous, status du dernier, zombies. |
| 4 | `pipe-et-fd-a-fermer` | Un pipe entre deux commandes, et les fd à fermer | EOF, SIGPIPE, capacité, blocage, fd qui fuient. |
| 5 | `dup2-et-fichiers` | `dup2`, `file1` et `file2` | Brancher un fichier sur stdin/stdout ; qui ouvre quoi ; créer, tronquer, droits. |
| 6 | `execve-argv-et-path` | `execve`, `argv` et la recherche dans le PATH | Un chemin, un `argv`, un `envp` ; ce qu'`execve` ne fait pas. |
| 7 | `erreurs-et-exit-status` | Erreurs, messages et exit status comme bash | Le cœur de la fiche : fichiers, droits, commandes (in)existantes. |
| 8 | `bonus-plusieurs-pipes` | Bonus : plusieurs pipes | n commandes en parallèle, n - 1 pipes. |
| 9 | `bonus-here-doc` | Bonus : `here_doc`, `<<` et `>>` | Lire jusqu'au délimiteur, ajouter à l'outfile. |

---

### Concept 1 : Vue d'ensemble de pipex v5.0

**À comprendre**
1. On rend **un programme**, `pipex`, avec un Makefile (`NAME, all, clean, fclean, re`), des `.h` et des `.c`. La libft est **autorisée** [sujet].
2. `./pipex file1 cmd1 cmd2 file2` doit se comporter **exactement** comme `< file1 cmd1 | cmd2 > file2` [sujet]. Ce n'est pas « faire quelque chose de proche » : la fiche fait comparer avec la commande shell [fiche].
3. Fonctions : `open, close, read, write, malloc, free, perror, strerror, access, dup, dup2, execve, exit, fork, pipe, unlink, wait, waitpid` [sujet]. Ni `execvp`, ni `getenv`, ni `system` : la recherche de la commande est à faire soi-même [déduit].
4. Exigences : Makefile sans relink, aucun crash, aucune fuite ; « If you are unsure, handle errors the same way as the shell command » [sujet]. La v3 ajoutait « You have to handle errors thoroughly » ; la v5.0 l'a retiré, mais la fiche (2023) bloque toujours la soutenance sur « La gestion des erreurs est correcte : fichiers (in)existants, droits des fichiers, binaire de commande (in)existants » [sujet ; fiche].
5. La fiche : 4 arguments ni plus ni moins ; erreurs ; comparer au shell ; « sans afficher des informations/étapes supplémentaires » [fiche].
6. Bonus (seulement si l'obligatoire est « PERFECT ») : plusieurs pipes, et `here_doc LIMITER` qui se comporte comme `cmd << LIMITER | cmd1 >> file` [sujet]. Le PDF écrit « Support « and » » : lire `<<` et `>>` (artefact de LaTeX, §1.4).
7. Pas d'addition au README pour ce projet [sujet].

**Man pages** : `man 2 pipe` (DESCRIPTION), `man 2 fork`, `man 2 execve` (premier paragraphe), `man 1 bash` (section « Pipelines »).

**Expériences**
1. Taper les deux exemples du sujet dans bash : `< infile ls -l | wc -l > outfile` et `< infile grep a1 | wc -w > outfile`, puis `cat outfile` et `echo $?`. [testé : `grep a1 | wc -l` sur `a1 b / a2 / b3 a1` → `2`, status 0]
2. Lister les trois familles de cas de la fiche (fichiers, droits, commandes) et écrire la commande shell de chacune **avant de coder** (concept 7). [à faire par l'étudiant]

**Atelier interactif** : pas utile. Une checklist (Makefile et règles, nom `pipex`, 4 arguments, aucune sortie en plus du shell, pas de fuite, pas de fonction interdite, blocs de la fiche) suffit.

**Quiz**
1. *pipex a-t-il le droit d'utiliser sa libft ?* **Oui** (« Libft authorized: Yes »).
2. *Peut-on appeler `execvp` pour ne pas chercher dans le PATH ?* **Non** : seul `execve` est autorisé.
3. *Que doit faire pipex en cas d'erreur, d'après le sujet ?* Comme la commande shell (« If you are unsure »).
4. *Le bonus est-il évalué si un test obligatoire échoue ?* **Non**.

**Défi modification en soutenance** : « Fais afficher par pipex, sur stderr, le pid de chaque child qu'il crée » ou « fais rendre à pipex le status de la **première** commande au lieu de la dernière ». Combien d'endroits faut-il toucher ?

**Ressources** : R1, R3, R4, R15.

---

### Concept 2 : « Exactly like the shell » : bash comme référence

**À comprendre**
1. Le sujet donne un **oracle** : pour toute entrée, la bonne réponse est ce que fait `< file1 cmd1 | cmd2 > file2` [sujet]. Avant d'écrire pipex, on peut écrire ses tests : la commande shell d'un côté, `./pipex` de l'autre, et comparer [déduit ; chapitre II : « We encourage you to create test programs »].
2. Quatre choses à comparer [déduit ; ce que font les testers, 2.2] :
   - le **contenu de `file2`** (michmos, vfurmane : `diff`) ;
   - le **status** (`echo $?` juste après ; michmos exige le même, vfurmane accepte tout < 128) ;
   - **stderr** (« command not found » chez vfurmane ; le message exact chez pipexMedic, **convention de tester**) ;
   - la **durée** (michmos : ± 1 s ; un écart montre qu'un child n'est pas attendu).
3. Le shell de référence : le sujet ne le nomme pas. Horizon prend `bash --posix` (Ubuntu 22.04, bash 5.1). Les messages de bash en mode `-c` commencent par `bash: line 1:` ; dans un terminal interactif, par `bash:` [testé ; déduit]. Un pipex écrira `pipex:` ou rien : comparer le **sens** du message, pas le préfixe (§5.B.6).
4. Deux pièges de comparaison [testé] :
   - l'**ordre** des messages de stderr change d'une exécution à l'autre quand les deux commandes échouent : comparer l'ensemble des lignes, pas leur ordre ;
   - comparer **sur un fichier qui existe déjà** : `> file2` tronque ; michmos préremplit l'outfile pour voir si on tronque bien.
5. Ce qu'on ne peut pas comparer à bash : `env -i` (bash a un PATH par défaut que pipex n'a pas, concept 6) ; le comportement avec un nombre d'arguments faux (la commande shell n'a pas d'équivalent) [testé ; déduit].
6. Les testers servent **après** ses propres tests ; leurs exigences qui dépassent bash (format exact de stderr) sont des conventions [lu ; déduit].

**Man pages** : `man 1 bash` (« Pipelines », « EXIT STATUS »).

**Expériences**
1. `cd "$(mktemp -d)"; printf "a1 b\na2\nb3 a1\n" > infile; < infile grep a1 | wc -l > outfile; echo "status $?"; cat outfile` → `status 0`, `2`. [testé]
2. Le même avec `nofile` à la place de `infile` : prédire le status et le contenu de `outfile` avant de lancer (→ message, `status 0`, `0`). [testé]
3. `< nofile cat | nosuchcmd` lancé plusieurs fois : l'ordre des deux messages change. [testé, 9 essais] (`verif: null` pour l'ordre ; une `verif` avec une regex par message est possible.)
4. `TIMEFORMAT=%R; time (< nofile cat | sleep 1)` → environ `1.04` : bash attend aussi la commande dont l'entrée a échoué. [testé]
5. Écrire un petit script de comparaison à soi (deux commandes, deux outfiles, `diff`, deux `$?`). [à faire par l'étudiant ; la page ne le donne pas]

**Atelier interactif** : « Le comparateur ». Deux colonnes, « bash » et « ton pipex » : l'étudiant choisit un cas (infile absent, cmd2 introuvable, outfile en lecture seule…) et doit prédire, pour la colonne bash, l'outfile, le status et le message ; l'atelier révèle la sortie du banc. Pas de colonne pipex remplie : c'est la sienne. À défaut, les expériences 1, 2 et 4 en étapes.

**Quiz**
1. *`< nofile cat | wc -l > out` : que vaut `$?` ?* **0**.
2. *Et que contient `out` ?* **`0`** (cmd2 a tourné sur une entrée vide).
3. *Quand les deux commandes échouent, l'ordre des messages est-il fixe ?* **Non**.
4. *michmos accepte-t-il un status différent de bash ?* **Non** (vfurmane, si, avec un avertissement).

**Défi modification en soutenance** : « Ajoute une option de débogage, activée par une macro à la compilation, qui affiche sur stderr la commande lancée par chaque child ; sans la macro, rien ne doit changer » (la fiche interdit les affichages en plus).

**Ressources** : R4, R15, R16, R17, R3.

---

### Concept 3 : Deux processes, deux attentes : `fork` et `waitpid`

**Déjà couvert** : minishell `processes` (PID, copie, `wait`, parallélisme `sleep 1 | sleep 1`, zombie, « le shell attend tout le monde »). La page pipex résume en quelques lignes et ajoute ce qui suit.

**À comprendre**
1. Une commande lancée = un process. `< file1 cmd1 | cmd2 > file2` fait tourner **deux** commandes **en même temps** [man bash(1) : « Each command in a pipeline is executed as a separate process (i.e., in a subshell). »].
2. `execve` **remplace** le programme du process qui l'appelle [man execve(2) : « execve() does not return on success »] : pour lancer une commande sans disparaître, un process crée d'abord un child avec `fork`, et c'est le child qui fait `execve` [déduit ; R14 explique pourquoi `fork` et `exec` sont séparés].
3. Le shell attend **toutes** les commandes : « The shell waits for all commands in the pipeline to terminate before returning a value. » [man bash(1)] ; `time (< /etc/hostname sleep 1 | true)` → 1,04 s [testé]. michmos mesure ce temps [lu].
4. Le status rendu est celui de la **dernière commande du pipeline**, pas du dernier process à finir : `sh -c "sleep 1; exit 3" | sh -c "exit 4"` → 4, et `sh -c "exit 3" | sh -c "sleep 1; exit 4"` → 4 [testé]. `wait` rend « un child qui a fini », dans l'ordre de fin ; `waitpid(pid, …)` attend **un child précis** [man wait(2)]. Question laissée à l'étudiant : comment savoir, à la fin, quel status rendre ?
5. Un child fini mais pas attendu devient un **zombie** (état `Z`) jusqu'au `wait` qui le concerne [man wait(2) ; testé `zombie.c`]. Un programme qui n'attend qu'un child laisse l'autre zombie jusqu'à sa propre fin [déduit].
6. Le status brut de `waitpid` n'est pas le code de sortie : il se lit avec `WIFEXITED`/`WEXITSTATUS`, `WIFSIGNALED`/`WTERMSIG` (`zombie.c` : `WEXITSTATUS` 3). Une commande tuée par un signal donne 128 + n dans bash (`kill -TERM` → 143) [testé ; minishell `exit-status`].

**Man pages** : `fork(2)` (DESCRIPTION : ce qui est copié), `wait(2)` (`waitpid`, « NOTES » sur les zombies, macros).

**Expériences**
1. `TIMEFORMAT=%R; time (< /etc/hostname sleep 1 | true); time (< nofile cat | sleep 1)` → `1.0x` deux fois. [testé]
2. `sh -c "sleep 1; exit 3" < /etc/hostname | sh -c "exit 4"; echo "status $?"` puis l'inverse : `status 4` les deux fois. [testé]
3. `zombie.c` : `child fini, pas encore attendu : etat Z`, puis `apres waitpid : WIFEXITED 1, WEXITSTATUS 3, etat - (plus de /proc/N)`. Le programme attend que l'état passe à `Z` (lecture de `/proc`, au plus 2 s) : déterministe. [testé, amd64 et arm64 ; Linux seulement]
4. `echo x | sh -c 'kill -TERM $$'; echo "status $?"` → `status 143`. [testé]

**Atelier interactif** : « La ligne du temps ». Deux barres (cmd1, cmd2) de durées réglables, un bouton « wait » et un bouton « waitpid(pid de cmd2) » ; l'atelier montre quel child est rendu par chaque appel, les zombies entre deux, et le status final rendu par bash. À défaut, l'expérience 2 en étapes.

**Quiz**
1. *`sleep 2 | sleep 2` dure combien ?* **Environ 2 s** (en parallèle).
2. *`sh -c "exit 3" | sh -c "sleep 1; exit 4"` : status ?* **4**.
3. *Un child a fini, le parent n'a pas encore appelé `wait`. Dans quel état est-il ?* **Zombie** (`Z`).
4. *Le code après un `execve` réussi est-il exécuté ?* **Non**.

**Défi modification en soutenance** : « Fais rendre à pipex le status de cmd1 si cmd2 a réussi » ou « affiche sur stderr l'ordre dans lequel les children se terminent ».

**Ressources** : R6, R10, R14, R18 (minishell `processes`).

---

### Concept 4 : Un pipe entre deux commandes, et les fd à fermer

**Déjà couvert** : minishell `pipes` (table des fd, read end et write end, `fork` copie la table, EOF, SIGPIPE, `/proc/<pid>/fd`, `cat | cat | ls`, atelier `pipes`) ; libft `file-descriptors-et-write` ; gnl `fd-et-read` (un `read` sur un pipe rend ce qui est disponible). La page pipex renvoie à minishell `pipes` pour le mécanisme et ajoute ce qui suit.

**À comprendre**
1. `pipe(fd)` rend deux fd : « pipefd[0] refers to the read end of the pipe. pipefd[1] refers to the write end of the pipe. » [man pipe(2)]. `fork` en donne une copie au child : « The child inherits copies of the parent's set of open file descriptors. » [man fork(2)].
2. **EOF n'arrive que quand plus aucun write end n'est ouvert, dans aucun process** [man pipe(7)]. Dans `cmd1 | cmd2`, cmd2 (un `wc`, un `cat`) lit jusqu'à EOF : si **n'importe quel** process (le parent, le child de cmd2 lui-même) garde un write end, cmd2 ne finit jamais, et le parent qui l'attend non plus [déduit ; testé `eof.c` : `timeout` → 124 quand le child **ou** le parent oublie].
3. Inverse : quand tous les read ends sont fermés, l'écrivain reçoit **SIGPIPE** : `< /dev/urandom cat | head -c 5` se termine, `cat` meurt (141) [man pipe(7) ; testé]. Si un process garde un read end ouvert, `cat` écrit pour toujours (le test `/dev/urandom` de vfurmane passe en timeout) [déduit].
4. Un pipe a une **capacité** : 65 536 octets [man pipe(7)]. Au-delà, `write` bloque tant que personne ne lit [testé `capacite.c`]. Conséquence : les deux commandes doivent tourner **en même temps** ; attendre la fin de cmd1 avant de lancer cmd2 marche sur un petit fichier et bloque sur un gros [déduit]. C'est pour ça que les testers utilisent un gros fichier et `/dev/urandom`.
5. Un fd non fermé ne bloque pas toujours, mais il **fuit** : `valgrind --track-fds=yes` liste les fd encore ouverts à la sortie (en arm64 : « FILE DESCRIPTORS: 5 open (3 std) at exit. », le write end et le fichier) [testé]. Sous Rosetta, 12 fd hérités s'ajoutent : lire au cluster.
6. Combien de process tiennent des extrémités ? Le parent **et** les deux children : compter chaque extrémité dans chaque process (l'atelier `pipes` de minishell montre deux process ; ici il y en a trois) [déduit].

**Man pages** : `pipe(2)`, `pipe(7)` (« I/O on pipes and FIFOs », « Pipe capacity », « SIGPIPE »).

**Expériences**
1. `eof.c` (un child lit le pipe avec `read` jusqu'à EOF ; pas d'`execve`) : sans argument → `child : read -> 0 (EOF), 8 octets recus`, `parent : child termine`, exit 0 ; `oubli_child` et `oubli_parent` → `timeout 3` coupe, **exit 124**. [testé, amd64 et arm64]
2. `capacite.c 65536` → `ecrit 65536 octets sans lecteur` ; `timeout 2 ./capacite 65537` → exit 124. [testé]
3. `< /dev/urandom cat | head -c 5 | wc -c; < /dev/urandom cat | head -c 5 > /dev/null; echo "${PIPESTATUS[@]}"` → `5`, `141 0`. [testé ; `PIPESTATUS` marche en `--posix`]
4. `valgrind --track-fds=yes ./fdfuite` → « Open file descriptor … » pour le pipe et `/etc/hostname`. [testé ; numéros lus en arm64]
5. `sleep 300 | cat` puis `ls -l /proc/$(pgrep -n cat)/fd` : renvoyer à l'expérience de minishell `pipes` plutôt que la refaire.

**Atelier interactif** : **`pipes`** (celui de minishell) pour la règle EOF/SIGPIPE ; une variante à trois process (parent + deux children) serait l'idéal [à concevoir]. À défaut, les expériences 1 et 2 en étapes.

**Quiz**
1. *cmd2 attend EOF ; le parent a gardé le write end du pipe. Que se passe-t-il ?* **cmd2 bloque**, et le parent aussi s'il l'attend.
2. *`yes | head -1` se termine-t-il ?* **Oui** : `yes` reçoit SIGPIPE.
3. *Combien d'octets un pipe Linux garde-t-il sans lecteur ?* **65 536**.
4. *Lancer cmd1, attendre sa fin, puis lancer cmd2 : où ça casse ?* Quand cmd1 écrit plus que la capacité du pipe.

**Défi modification en soutenance** : « Ajoute un troisième process qui ne fait rien pendant 1 s (`sleep 1`) entre les deux commandes, sans casser l'EOF de cmd2 » ou « fais afficher par le parent, sur stderr, le nombre de fd qu'il a encore ouverts juste avant d'attendre » (sans `/proc`, avec les fonctions autorisées : comment ?).

**Ressources** : R5, R11, R12, R18 (minishell `pipes`).

---

### Concept 5 : `dup2`, `file1` et `file2`

**Déjà couvert** : minishell `redirections` (une redirection change une case de la table, `dup2`, `<`, `>`, `>>`, redirection qui échoue, `echo hello > a > b`, `2>&1`). La page pipex renvoie et ajoute ce qui suit.

**À comprendre**
1. `dup2(oldfd, newfd)` fait pointer la case `newfd` vers le même fichier ouvert que `oldfd` ; « If the file descriptor newfd was previously open, it is silently closed before being reused. » [man dup(2)]. Après `dup2(fd, 1)`, tout ce qui écrit sur 1 va dans le fichier ; `fd` reste ouvert et doit être fermé à part [testé `dup2.c` ; déduit].
2. Un programme lancé par `execve` **garde** la table des fd : c'est par là qu'un `cat` « sait » lire `file1` sans recevoir son nom [déduit ; man execve(2) : « By default, file descriptors remain open across an execve(). »].
3. Dans `< file1 cmd1 | cmd2 > file2`, `file1` est ouvert **pour cmd1**, `file2` **pour cmd2**, chacun dans sa commande, indépendamment [testé : infile absent → cmd2 écrit quand même ; outfile impossible → cmd1 a tourné].
4. `> file2` **crée** (`O_CREAT`) et **tronque** (`O_TRUNC`) avant que cmd2 s'exécute : outfile créé **vide** même si cmd2 est introuvable ; tronqué même si l'infile manque [testé]. `>>` (bonus) ajoute (`O_APPEND`) [testé].
5. Droits du fichier créé : bash demande le mode **0666**, filtré par l'`umask` du process : `-rw-r--r--` avec `umask 022`, `-rw-rw-rw-` avec `umask 000`, `-rw-rw-r--` avec `umask 002` [testé ; man open(2) : « the mode of the created file is (mode & ~umask) »]. Un correcteur qui fait `ls -l` sur les deux outfiles verra la différence avec un pipex qui passe 0644, dès que l'`umask` n'est pas 022 [déduit].
6. `file1` = `file2` (`< f cat | cat > f`) : `f` finit vide au banc, mais cela dépend de l'ordre d'exécution ; à ne pas promettre [testé une fois ; déduit].
7. `file1` peut être un répertoire : l'ouverture réussit, la lecture échoue (`cat: -: Is a directory`) [testé].

**Man pages** : `dup(2)` (`dup2`), `open(2)` (`O_CREAT`, `O_TRUNC`, `O_APPEND`, `mode`), `umask(2)`.

**Expériences**
1. `dup2.c sortie; cat sortie` → `avant dup2 : vers le terminal` et `stderr, lui, n'a pas bouge` à l'écran, `apres dup2 : dans le fichier` dans le fichier. [testé ; l'ordre stdout/stderr à l'écran n'est pas fiable dans le banc]
2. `cd "$(mktemp -d)"; echo x > infile; < infile cat | nosuchcmd > outfile; echo "status $?"; ls -l outfile | cut -d" " -f1,5` → message, `status 127`, `-rw-r--r-- 0`. [testé]
3. `cd "$(mktemp -d)"; echo ancien > outfile; < nofile cat | wc -l > outfile; echo "status $?"; cat outfile` → message, `status 0`, `0`. [testé]
4. `echo un | cat > out; cat out; echo deux | cat >> out; cat out` → `un`, `un deux`. [testé]
5. `< /tmp cat | wc -l; echo "${PIPESTATUS[@]}"` → `cat: -: Is a directory`, `0`, `1 0`. [testé]
6. `umask 000; : > f; echo x | cat > g; ls -l f g | cut -d" " -f1; umask 002; echo x | cat > h; ls -l h | cut -d" " -f1` → `-rw-rw-rw-` deux fois, puis `-rw-rw-r--`. [testé]

**Atelier interactif** : « La table des fd de chaque commande ». Trois tables (parent, cmd1, cmd2) ; l'étudiant fait des `open`, `dup2` et `close` à la souris et voit vers quoi pointent 0 et 1 de chaque commande au moment de l'`execve`. L'atelier vérifie le résultat (cmd1 lit `file1`, écrit dans le pipe ; cmd2 lit le pipe, écrit dans `file2`, aucun fd en trop) sans proposer d'ordre d'appels. À défaut, expériences 1 à 3 en étapes. **Attention** : cet atelier frôle le schéma du pipeline complet ; à soumettre à l'auteur (§5.B.7).

**Quiz**
1. *Après `dup2(fd, 1)`, faut-il encore fermer `fd` ?* **Oui**, sinon il reste ouvert.
2. *`< infile cat | nosuchcmd > outfile` : outfile existe-t-il ensuite ?* **Oui**, vide.
3. *Quels droits a un fichier créé par `>` avec `umask 000` ?* **`-rw-rw-rw-`** (bash demande 0666).
4. *Si l'infile manque, l'outfile est-il tronqué ?* **Oui**.

**Défi modification en soutenance** : « Fais que pipex ajoute à `file2` au lieu de l'écraser » (une ligne) ou « fais écrire aussi stderr de cmd2 dans `file2` ».

**Ressources** : R7, R12, R18 (minishell `redirections`).

---

### Concept 6 : `execve`, `argv` et la recherche dans le PATH

**Déjà couvert** : minishell `execve` (le PATH et son ordre, répertoire inexistant dans le PATH, `unset PATH`, `type -a`, 126/127, « détective du PATH ») ; libft `tableaux-de-chaines` (`char **`, `ft_split`). La page pipex renvoie et ajoute ce qui suit. **Règle anti-corrigé** : la page ne montre jamais une boucle sur les répertoires du PATH, ni la construction d'un chemin `répertoire/commande`.

**À comprendre**
1. `execve(chemin, argv, envp)` prend un **chemin**, un tableau d'arguments terminé par `NULL` (`argv[0]` est par convention le nom du programme) et l'environnement [man execve(2)].
2. `execve` **ne cherche pas** dans le PATH : `execve("echo", …)` → ENOENT ; il **ne découpe pas** : `execve("/bin/ls -l", …)` → ENOENT [testé `exec.c`]. Recevoir `"ls -l"` en un seul argument de pipex, c'est devoir fabriquer `argv` = `ls`, `-l` et trouver le chemin de `ls` [déduit].
3. La recherche dans le PATH, c'est ce que fait le shell : « COMMAND EXECUTION » de bash(1) : un mot **sans `/`** est cherché dans les répertoires du PATH, de gauche à droite ; un mot **avec `/`** est exécuté tel quel (`/bin/cat`, `./script`) [man bash(1) ; testé]. Le PATH vient de `envp` (troisième paramètre de `main`) ; `getenv` n'est pas autorisé [sujet ; déduit].
4. **`env -i ./pipex …`** : `envp` est **vide**, pas de PATH [testé `envp.c` : `0 variables dans envp, PATH absent`]. Le programme ne doit pas planter ; ce qu'il doit afficher, le sujet ne le dit pas. bash, lui, a un PATH par défaut interne (non exporté) : la comparaison ne marche pas ici (§5.B.3) [testé].
5. `access(chemin, X_OK)` dit si le bit d'exécution est là ; il **ne garantit pas** qu'`execve` réussira : un **répertoire** passe `X_OK` et `execve` rend EACCES [testé `acces.c`, `exec.c`]. En root, `X_OK` réussit si **un** bit `x` est présent [man access(2)]. L'erreur qui compte est celle d'`execve` (`errno`) [déduit].
6. Les **quotes** : bash découpe `awk '{print $1}'` en deux mots ; un découpage sur les espaces en fait trois. Le sujet ne demande rien ; aucun tester lu n'en utilise. Décision : hors sujet, à dire clairement (§5.B.2).
7. Une commande vide (`""`) ou faite d'espaces : bash dit `: command not found` (127) [testé]. Un découpage qui rend zéro mot ne doit pas faire planter [déduit].

**Man pages** : `execve(2)` (DESCRIPTION, RETURN VALUE, ERRORS : ENOENT, EACCES), `access(2)`, `environ(7)`.

**Expériences**
1. `exec.c` : `./p /bin/echo salut` → `salut` ; `./p echo salut` → `execve("echo") a echoue : No such file or directory` ; `./p "/bin/ls -l"` → idem. [testé]
2. `exec.c` sur un fichier sans `x` (`./s`) et sur un répertoire (`./d`) → `Permission denied` les deux fois ; comparer avec bash (`./d` : « Is a directory »). [testé]
3. `acces.c` (en `nobody`) : `/bin/ls` 0/0, `ls` -1/-1 ENOENT, `./s` 0/-1 EACCES, `./d` **0/0**. [testé]
4. `envp.c` puis `env -i ./envp` → `8 variables dans envp, PATH present` puis `0 variables dans envp, PATH absent` (le nombre de variables dépend de l'environnement). [testé]
5. `env -i bash --posix -c env` → `PWD`, `SHLVL`, `_` : pas de PATH exporté. [testé]
6. `cd "$(mktemp -d)"; echo x > infile; unset PATH; < infile cat | wc -l > outfile; echo "status $?"; < infile /bin/cat | /usr/bin/wc -l > outfile; echo "status $?"; /bin/cat outfile` → deux messages `No such file or directory` (ordre variable), `status 127`, puis `status 0`, `1`. [testé]

**Atelier interactif** : « Mot ou chemin ? » Une liste d'entrées (`ls`, `/bin/ls`, `./script`, `ls -l`, `""`, `awk '{print $1}'`, `/nope/cat`) : l'étudiant dit pour chacune ce que bash fait (cherche dans le PATH ou non, combien de mots), puis l'atelier montre la sortie du banc. À défaut, expériences 1 à 3.

**Quiz**
1. *`execve("ls", argv, envp)` trouve-t-il `/bin/ls` ?* **Non** (ENOENT).
2. *`access("/tmp", X_OK)` rend ?* **0**.
3. *Que contient `envp` sous `env -i` ?* **Rien** (aucune variable).
4. *`./pipex infile "awk '{print \$1}'" cat out` : le sujet l'exige-t-il ?* **Non**.

**Défi modification en soutenance** : « Fais que pipex essaie aussi la commande dans le répertoire courant si elle n'est pas trouvée dans le PATH » ou « fais afficher sur stderr le chemin complet choisi pour chaque commande ».

**Ressources** : R8, R4, R18 (minishell `execve`, libft `tableaux-de-chaines`).

---

### Concept 7 : Erreurs, messages et exit status comme bash

**Déjà couvert** : minishell `exit-status` (status brut, 126, 127, 128 + n, `PIPESTATUS`, « une commande introuvable dans un pipeline ») ; gnl `erreurs-et-fd-invalides` (`errno`, EBADF). La page pipex renvoie et donne le **tableau de soutenance** de pipex.

**À comprendre**
1. La fiche bloque la soutenance sur « fichiers (in)existants, droits des fichiers, binaire de commande (in)existants » [fiche]. Le sujet : « like the shell » [sujet].
2. Le tableau de référence (bash 5.1, `bash --posix -c`) [testé ligne par ligne : `v/02` à `v/07`, `v/15` à `v/22`, `v/27` (création de l'outfile pour chaque cas de cmd2), `v/29`] :

| Cas | Message de bash (préfixe `bash: line 1:`) | Status | outfile |
|---|---|---|---|
| infile absent | `nofile: No such file or directory` | **0** (celui de cmd2) | écrit par cmd2 |
| infile sans droit (`nobody`) | `secret: Permission denied` | **0** | écrit par cmd2 |
| outfile impossible (dossier absent) | `nope/out: No such file or directory` | **1** | — |
| outfile sans droit | `ferme: Permission denied` | **1** | inchangé |
| outfile = répertoire | `d: Is a directory` | **1** | — |
| cmd1 introuvable | `nosuchcmd: command not found` | **0** | écrit par cmd2 |
| cmd2 introuvable | `nosuchcmd: command not found` | **127** | créé, vide |
| cmd2 sans droit d'exécution | `./s: Permission denied` | **126** | créé |
| cmd2 = répertoire | `./d: Is a directory` | **126** | créé |
| cmd2 en chemin absolu inexistant | `/nope/cat: No such file or directory` | **127** | créé |
| PATH absent | `cat: No such file or directory` | **127** | créé |
| cmd2 vide (`""`) | `: command not found` | **127** | créé |
| cmd2 échoue (`sh -c "exit 5"`) | — | **5** | créé |
| cmd2 tuée par SIGTERM | — | **143** | créé |
| infile absent **et** cmd2 introuvable | deux messages, ordre variable | **127** | créé, vide |
| infile absent **et** cmd1 introuvable (`< nofile nosuchcmd`) | **un seul** message (`nofile`) | 0 | écrit par cmd2 |

3. Règle derrière le tableau : chaque commande fait **ses** redirections puis cherche **son** programme ; une erreur ne touche que sa commande ; le status du pipeline est celui de la **dernière** [man bash(1) « Pipelines », « EXIT STATUS » : 127 « not found », 126 « not executable », > 0 pour une redirection ratée] [déduit].
4. Messages : `perror("x")` écrit `x: ` puis le texte de `errno` ; `strerror(errno)` rend le texte seul [man perror(3) ; R13]. « command not found » **n'est pas** un texte de `errno` : c'est bash qui l'écrit quand la recherche dans le PATH échoue ; `execve` sur un mot sans `/` rendrait ENOENT, « No such file or directory » [testé ; déduit]. vfurmane cherche « command not found » dans stderr [lu].
5. Le **préfixe** : bash écrit `bash: line 1:` (mode `-c`) ou `bash:` (interactif) ; pipexMedic remplace `bash` par `pipex` et compare : **convention de tester** (§5.B.6).
6. Un child qui ne peut pas exécuter sa commande doit **sortir** (avec 127 ou 126 pour faire comme bash), sans continuer le code du parent, et sans fuite [déduit ; sujet « Memory leaks will not be tolerated »]. michmos ne suit pas les children dans valgrind (pas de `--trace-children`) ; un correcteur peut le faire [lu ; déduit].
7. Le nombre d'arguments : la fiche exige 4 exactement [fiche] ; le message et le status sont libres (pas d'équivalent shell). Ne pas planter avec 0 à 3 ou 5 arguments (michmos, vfurmane) [lu].

**Man pages** : `bash(1)` (« EXIT STATUS »), `perror(3)`, `strerror(3)`, `errno(3)`.

**Expériences** (une ligne du tableau par expérience ; toutes en `bash --posix -c`, droits en `setpriv` au banc)
1. `cd "$(mktemp -d)"; < nofile cat | wc -l > outfile; echo "status $?"; cat outfile` → message, `status 0`, `0`. [testé]
2. `cd "$(mktemp -d)"; echo x > infile; < infile nosuchcmd | wc -l > outfile; echo "status $?"; cat outfile` → `command not found`, `status 0`, `0`. [testé]
3. `cd "$(mktemp -d)"; echo x > infile; < infile cat | nosuchcmd > outfile; echo "status $?"` → `status 127`. [testé]
4. Droits (au banc : `setpriv --reuid=65534 --regid=65534 --clear-groups`) : `< secret cat | wc -l > outfile` → `Permission denied`, `status 0` ; `< infile cat | wc -l > ferme` → `Permission denied`, `status 1`. [testé]
5. `mkdir d; printf "echo hi\n" > s; < infile cat | ./d; echo "status $?"; < infile cat | ./s; echo "status $?"` → `Is a directory` 126, `Permission denied` 126. [testé]
6. `< infile cat | sh -c "exit 5" > outfile; echo "status $?"` → 5 ; l'inverse → 0. [testé]
7. `< nofile nosuchcmd | wc -l > out; echo "status $?"` → un seul message, `status 0`. [testé]

**Atelier interactif** : « Remplis le tableau ». Le tableau ci-dessus avec les colonnes message, status, outfile cachées ; l'étudiant prédit, révèle ligne par ligne. Pas besoin d'un composant nouveau : des blocs « prédis puis teste » enchaînés suffisent.

**Quiz**
1. *infile absent : status de bash ?* **0**.
2. *cmd2 introuvable : status ?* **127**, outfile créé vide.
3. *outfile dans un dossier qui n'existe pas : status ?* **1**.
4. *« command not found » est-il un message de `strerror` ?* **Non**, c'est bash qui l'écrit.

**Défi modification en soutenance** : « Fais que pipex rende 1 si n'importe laquelle des deux commandes échoue » (l'équivalent de `set -o pipefail`) ou « change le préfixe des messages d'erreur en `pipex:` partout ».

**Ressources** : R4, R9, R13, R15, R16, R17, R3, R18 (minishell `exit-status`).

---

### Concept 8 : Bonus : plusieurs pipes

**Déjà couvert** : minishell `pipes` (atelier `pipeline`, « Dessine un pipeline »). La page pipex renvoie et ajoute ce qui suit.

**À comprendre**
1. `./pipex file1 cmd1 cmd2 cmd3 ... cmdn file2` ↔ `< file1 cmd1 | cmd2 | cmd3 ... | cmdn > file2` [sujet]. n commandes, **n - 1 pipes** ; chaque commande du milieu lit un pipe et écrit dans le suivant [déduit].
2. Toutes les commandes tournent **en même temps** et le shell les attend **toutes** ; le status est celui de **cmdn** [man bash(1) ; testé avec 2 commandes, même règle].
3. La règle EOF s'applique à chaque pipe : une seule extrémité oubliée **dans n'importe lequel des n + 1 process** bloque la suite [man pipe(7) ; déduit].
4. Le nombre de fd est limité par process (`ulimit -n`) : bash fait passer 19 `cat` en pipeline avec `ulimit -n 12` [testé]. Question posée, pas résolue : combien de pipes ton programme garde-t-il ouverts **en même temps** ? (michmos lance ~100 `cat -e`.)
5. La fiche : « Si c'est bon seulement pour 2 pipes dans la même commande mais pas pour 5, ce bonus ne doit pas être compté. » [fiche]
6. Le bonus est en fichiers `_bonus.{c/h}` avec une règle `bonus` [sujet, chapitre II]. L'obligatoire doit rester à 4 arguments exactement (fiche) [déduit].

**Man pages** : `bash(1)` (« Pipelines »), `pipe(7)`, `getrlimit(2)` (`RLIMIT_NOFILE`).

**Expériences**
1. `< /etc/hostname cat | cat | cat | cat | cat | wc -l` → `1`. [testé]
2. `ulimit -n 12; < /etc/hostname cat | … (19 cat) … | wc -l; echo "status $?"` → `1`, `status 0`. [testé, amd64 et arm64]
3. Dessiner sur papier les 5 commandes, les 4 pipes et, pour chaque process, les extrémités qu'il doit garder. [à faire par l'étudiant]

**Atelier interactif** : **`pipeline`** (celui de minishell) en lui donnant 3 à 5 commandes. À défaut, l'expérience 3.

**Quiz**
1. *5 commandes : combien de pipes ?* **4**.
2. *Quelle commande donne le status ?* **La dernière**.
3. *Le bonus compte-t-il si 2 pipes marchent mais pas 5 ?* **Non** (fiche).

**Défi modification en soutenance** : « Fais afficher sur stderr, pour chaque commande, son numéro et son status à la fin » ou « accepte un seul argument de commande (`./pipex file1 cmd file2`) ».

**Ressources** : R4, R5, R3, R16, R18 (minishell `pipes`).

---

### Concept 9 : Bonus : `here_doc`, `<<` et `>>`

**Déjà couvert** : minishell `heredoc` (délimiteur quoté et expansion, plusieurs heredocs, ctrl-C/ctrl-D, « où ranger le texte » : pipe ou fichier temporaire, gros heredoc) ; gnl (lire une ligne). La page pipex renvoie et ajoute ce qui suit. **Règle anti-corrigé** : pas de boucle de lecture jusqu'au délimiteur, pas de comparaison de ligne écrite pour le projet.

**À comprendre**
1. `./pipex here_doc LIMITER cmd cmd1 file` ↔ `cmd << LIMITER | cmd1 >> file` [sujet]. Le premier argument est le **mot** `here_doc` ; le deuxième est le délimiteur ; il y a donc **5** arguments pour deux commandes [sujet ; déduit]. (« Support « and » » dans le PDF : lire `<<` et `>>`, §1.4.)
2. `<< LIMITER` : le shell lit l'entrée « until a line containing only delimiter (with no trailing blanks) is seen » [man bash(1)]. Une ligne `  FIN` ou `FIN ` n'est **pas** le délimiteur [testé : 3 lignes comptées]. Pour pipex, l'entrée est le stdin du programme [déduit].
3. Le texte est lu **avant** que la commande s'en serve, et même si elle ne le lit pas (`ls -d / << L | cat` → `/`) [testé].
4. `>> file` crée le fichier s'il manque (`-rw-r--r--`) et **ajoute** : deux exécutions donnent deux résultats l'un sous l'autre [testé]. La fiche : « Testez plusieurs fois » [fiche].
5. Fin de l'entrée sans délimiteur (ctrl-D, ou stdin qui se termine) : bash avertit (`warning: here-document at line 1 delimited by end-of-file (wanted `FIN')`), exécute quand même la commande avec ce qui a été lu, status 0 [testé]. Le sujet ne dit rien ; ne pas planter [déduit].
6. **Expansion** : bash remplace `$HOME` dans un heredoc dont le délimiteur n'est pas quoté [man bash(1) ; testé]. Le sujet n'en parle pas, aucun tester lu ne le teste ; décision proposée : hors sujet, à dire (§5.B.5).
7. Où mettre le texte en attendant cmd ? Deux options existent, et la page minishell `heredoc` montre ce que fait bash : un **pipe** (limité à 65 536 octets tant que personne ne lit, concept 4) ou un **fichier temporaire** (supprimé avec `unlink`, qui est dans la liste des fonctions ; un fichier ouvert survit à `unlink`) [man pipe(7) ; man unlink(2) ; testé `capacite.c`, `efface.c`]. La page ne tranche pas (§5.B.4).
8. Prompt : bash interactif affiche `> ` (PS2) avant chaque ligne d'un heredoc ; le sujet ne demande rien ; mcombeau a perdu le bonus pour un prompt en trop selon son README [lu ; à vérifier sur la fiche actuelle].

**Man pages** : `bash(1)` (« Here Documents »), `unlink(2)`, `open(2)` (`O_APPEND`).

**Expériences** (bash lit le script sur son stdin, comme pipex lirait le sien)
1. `cd "$(mktemp -d)"; printf 'cat << FIN | wc -l >> outfile\nun\n  FIN\nFIN \nFIN\ncat << FIN | wc -l >> outfile\ndeux\nFIN\ncat outfile\n' | bash --posix` → `3`, `1`. [testé]
2. `printf 'cat << FIN\nHOME vaut $HOME\nFIN\ncat << "FIN"\nHOME vaut $HOME\nFIN\n' | bash --posix` → `HOME vaut /root` (au cluster : ton `$HOME`), `HOME vaut $HOME`. [testé]
3. `printf 'cat << FIN | wc -l\nun\ndeux\n' | bash --posix; echo "status $?"` → warning, `2`, `status 0`. [testé]
4. `efface.c` → `apres unlink : access -> -1`, `read sur le fd deja ouvert -> 12 : toujours la`. [testé]
5. Au clavier : `cat << FIN | wc -l >> out`, taper trois lignes dont `FIN ` (avec un espace), puis `FIN`. [à faire par l'étudiant]

**Atelier interactif** : pas utile ; les expériences 1 et 3 en étapes « prédis puis teste » suffisent.

**Quiz**
1. *Combien d'arguments pour `./pipex here_doc FIN cat wc out` ?* **5**.
2. *La ligne `FIN ` (avec un espace) termine-t-elle le heredoc ?* **Non**.
3. *`>>` sur un fichier qui n'existe pas ?* Il est **créé**.
4. *bash remplace-t-il `$HOME` dans `cat << FIN` ?* **Oui** ; dans `cat << "FIN"`, **non**.

**Défi modification en soutenance** : « Fais afficher `heredoc> ` avant chaque ligne lue » ou « fais que le délimiteur soit reconnu même suivi d'espaces ».

**Ressources** : R4, R9, R5, R16, R18 (minishell `heredoc`).

---

## 5. Incertitudes et décisions

### 5.A Incertitudes factuelles

1. **Feuille de correction actuelle** : la seule copie publique est une capture de février 2023 (Lausanne, en français), antérieure aux v3 et v5.0. La fiche actuelle peut avoir ajouté la modification en soutenance, le README, un contrôle du status. **À vérifier sur l'intra.**
2. **Shell de référence** : le sujet ne nomme pas le shell ; le cluster lance zsh par défaut sur certains campus [à vérifier]. zsh n'a pas les mêmes messages (`zsh: command not found: x`) ni toujours le même comportement. Horizon prend `bash --posix` 5.1 ; à remplacer par la version d'un poste quand l'auteur la donne.
3. **Émulation Rosetta** : 12 fd hérités sous amd64 (`valgrind --track-fds` voit 17 fd ouverts au lieu de 5) ; les numéros de fd sont lus en arm64. Les durées (`sleep 1` → 1,03-1,04 s) varient selon la machine : regex `^1\.[0-9]`.
4. **Droits** : testés en `nobody` via `setpriv` ; au cluster, un étudiant n'est pas root, le comportement devrait être celui de `nobody` [déduit].
5. **`file1` = `file2`** : `f` vide sur un essai ; c'est une course entre la troncature et la lecture. Non cité comme comportement garanti ; `verif: null` si une page en parle.
6. **Ordre des messages** : variable (9 essais). Les `verif` ne doivent pas en dépendre.
7. **`PIPESTATUS` de `cat | nosuchcmd`** : `141 127` sur un essai : `cat` a reçu SIGPIPE parce que `nosuchcmd` avait déjà fini ; sur un petit fichier, `cat` peut aussi finir avant (0). **Course** : ne pas citer.
8. **Prompt du here_doc** : le README de mcombeau dit « here_doc bonus failed: prints an extra prompt line after LIMITER is given as input » [lu] ; ce que la fiche actuelle attend d'un prompt n'est pas connu [à vérifier].
9. **Testers non lus** : Yoo0lh, denisgodoy, bastienkody, ael-bekk, Fren2804.
10. **Man pages** : citations tirées des paquets `manpages-dev`/`manpages` 5.10-1ubuntu1 et `bash` 5.1-6ubuntu1.1 (arm64), extraits au banc le 2026-11-07 (`apt-get download`, `dpkg -x` ; texte troff lu sans `man`, l'image n'installe pas les pages). Liens vers manpages.ubuntu.com/jammy (même version). `perror(3)`, `strerror(3)`, `umask(2)`, `getrlimit(2)` cités par leur titre ou par la carte gnl, pas relus ce jour. « the mode of the created file is (mode & ~umask) » et « By default, file descriptors remain open across an execve(). » relus dans open(2) et execve(2).
11. **OSTEP `p4.c`** : la carte minishell le dit inoffensif (une redirection, pas un pipeline) ; non relu pour pipex.
12. **Réponses des quiz** : toutes celles qui portent sur bash ou un appel système sont mesurées. Celles qui portent sur pipex (« 5 arguments », « 4 pipes ») viennent du sujet ou de la fiche.

### 5.B Décisions à prendre (propositions du 2026-11-07, à valider par l'auteur)

1. **infile absent ou illisible** : faire comme bash (message, cmd2 tourne sur une entrée vide, outfile écrit, **status de cmd2**, donc souvent 0). C'est ce qu'exigent michmos (status exact) et vfurmane (sortie de `< /dev/null cmd2`). Proposition : le présenter comme **le** comportement attendu (« like the shell »), et signaler que beaucoup de pipex rendent 1 et s'arrêtent, ce qui n'est pas ce que fait le shell.
2. **Quotes dans les commandes** : hors sujet (le sujet n'en parle pas, aucun tester lu n'en met). Proposition : le dire, montrer ce que fait bash avec `awk '{print $1}'`, et laisser l'étudiant décider ; un correcteur peut le tester, l'étudiant doit savoir expliquer sa limite.
3. **`env -i` / PATH absent** : le sujet se tait ; la comparaison avec bash est trompeuse (PATH interne). Proposition : exiger seulement « ne pas planter, ne pas fuir, afficher une erreur » ; montrer `env -i ./envp` et `env -i bash -c env`.
4. **here_doc : pipe ou fichier temporaire** : ne pas trancher ; renvoyer à minishell `heredoc` (ce que fait bash) et poser la question de la capacité du pipe (concept 4) et de `unlink`.
5. **here_doc : expansion des `$VAR`** : hors sujet (aucune fonction pour lire l'environnement autrement que `envp`, aucun tester). Proposition : le signaler en une ligne.
6. **Format des messages** : le sens doit être celui de bash ; le préfixe (`pipex:`, `bash:`, rien) est libre ; la comparaison exacte de pipexMedic est une **convention de tester**.
7. **Atelier « table des fd de chaque commande »** (concept 5) : utile mais proche du schéma complet de la solution. À valider ou à remplacer par des étapes « prédis puis teste ».
8. **Renvois vers minishell alors que pipex vient avant** : chaque page pipex garde un résumé suffisant (deux à cinq phrases) et renvoie à minishell pour approfondir ; à valider (sinon il faut dupliquer les expériences de minishell `processes` et `pipes`).
9. **« You have to handle errors thoroughly » retiré en v5.0** : le dire dans la Vue d'ensemble sans en conclure que les erreurs comptent moins (la fiche 2023 bloque dessus).
10. **Règle anti-corrigé** (appliquée dans cette carte) : on montre `pipe`, `fork`, `dup2`, `execve`, `waitpid`, `access`, `unlink` chacun sur une expérience qui n'est pas pipex ; jamais le pipeline complet en C, jamais la recherche dans le PATH écrite pour le projet, jamais le découpage d'une commande, jamais la boucle de lecture du here_doc ; le pipeline, on le regarde faire par bash.

### 5.C Errata et décisions prises pendant l'écriture des pages (2026-11-07)

**Errata**

1. **La recherche de la commande se fait dans le child, pas avant le `fork`** : une note de travail disait « bash cherche la commande avant le fork ». C'est faux dans un pipeline : chaque commande d'un pipeline tourne dans un subshell, qui cherche la commande dans le PATH (mesuré au banc avec `hash`) [testé]. Aucune page ne l'a écrit (grep vérifié). Conséquence pour le texte : `nosuchcmd: command not found` vient du child de la commande, en parallèle de l'autre commande ; c'est l'une des raisons de l'ordre variable des messages (§5.A.6) [déduit].
2. **README d'un projet public anonymisé** : la page `bonus-here-doc` citait le README de mcombeau (prompt en trop, §5.A.8) en nommant le dépôt, alors que §3.2 écarte ce dépôt (corrigé complet). La page dit désormais « le README d'un projet pipex public » ; la source reste nommée ici et dans le commentaire de tête de la page, pas dans le texte lu par l'étudiant.

**Décisions appliquées dans les pages** (propositions §5.B, à valider par l'auteur ; rien n'est tranché au-delà de ce qui suit)

3. **Quotes hors sujet** (§5.B.2) : `execve-argv-et-path` montre ce que fait bash avec `awk '{print $1}'` et ce qu'en fait un découpage aux espaces, dit que le sujet n'en parle pas, et laisse l'étudiant décider en sachant expliquer sa limite.
4. **infile absent comme bash** (§5.B.1) : `vue-ensemble`, `dup2-et-fichiers` et `erreurs-et-exit-status` présentent le comportement de bash (message, cmd2 tourne sur une entrée vide, outfile écrit, status de cmd2, souvent 0) comme le comportement attendu, et signalent qu'un pipex qui rend 1 et s'arrête ne fait pas comme le shell.
5. **`env -i`** (§5.B.3) : `comparer-a-bash` et `execve-argv-et-path` montrent que bash garde un PATH interne sous `env -i` (comparaison trompeuse) ; l'exigence posée est « ne pas planter, ne pas fuir, afficher une erreur ».
6. **here_doc : pipe ou fichier temporaire, sans trancher** (§5.B.4) : `bonus-here-doc` montre ce que fait bash (`/proc/self/fd/0` pointe vers un pipe ou un fichier effacé selon la taille), la capacité du pipe et `unlink`, sans recommander l'un ou l'autre.
7. **Règles retirées des pages par la relecture** (règle anti-corrigé, §5.B.10) : la recherche dans le PATH décrite en pièces détachées (découper aux « : », essayer chaque répertoire, prendre le premier exécutable) a été retirée de `execve-argv-et-path` ; la règle qui donnait, par numéros de pipe, quelle extrémité brancher sur le stdin et le stdout de chaque commande a été retirée de `bonus-plusieurs-pipes`. Les pages font mesurer le comportement (`type -a`, comptage des fd par commande) sans donner l'algorithme.
8. **Page minishell `execve` signalée à l'auteur** (hors périmètre de la PR pipex) : cette page, déjà en ligne, décrit en prose la recherche complète dans le PATH (découper aux « : », essayer chaque répertoire, prendre le premier exécutable). pipex y renvoie et vient avant minishell dans le cursus : un étudiant de pipex y trouve l'algorithme que les pages pipex s'interdisent de donner. À trancher par l'auteur : réécrire ce passage ou retirer le renvoi.

**Errata et corrections de la relecture finale** (2026-11-07)

9. **La redirection ne précède pas la recherche, seulement le message** (relecture finale, I1) : la carte (§2.3) et `comparer-a-bash` disaient que bash ouvre `> outfile` avant de chercher la commande. Faux : avec une FIFO en `> p`, l'`open` bloque, on crée le programme dans le PATH pendant le blocage, et bash affiche quand même `command not found` : le child a cherché la commande **avant** de faire ses redirections [testé, amd64]. Ce qui est vrai : l'outfile est créé et vidé avant que « command not found » soit **écrit**, et le message saute si une redirection échoue. Corrigé dans §2.3 et `comparer-a-bash` ; `dup2-et-fichiers` et `erreurs-et-exit-status` parlaient déjà de « signaler » [vérifié].

---

## Annexe A : programmes du banc

Ils appellent **un** mécanisme à la fois. Aucun ne combine `pipe` + `fork` + `dup2` + `execve`, aucun ne cherche dans le PATH, aucun ne découpe une commande, aucun ne lit jusqu'à un délimiteur.

Lancement :
- `./lancer.sh v/*.cmd` : chaque fichier `.cmd` est une commande lancée exactement comme le banc des pages (`docker run --rm --platform linux/amd64 horizon-docs-verif-libft:22.04-amd64 bash --posix -c "$(cat fichier)"`). Les `c-*.cmd` écrivent le programme par heredoc dans `"$(mktemp -d)"`, le compilent en `-Wall -Wextra -Werror` et le lancent.
- `verif.sh` (monté en `/w`) : les mêmes programmes en une passe, en amd64 et en arm64 (`docker run --rm -v "$PWD":/w horizon-libft-verif:22.04 bash --posix /w/verif.sh`).
- Droits : `setpriv --reuid=65534 --regid=65534 --clear-groups` dans un dossier `chmod 777`.
- Man pages : `apt-get download manpages-dev manpages bash` dans le conteneur arm64, `dpkg -x`, lecture du troff.

### `lancer.sh`

```sh
#!/bin/bash
# usage: lancer.sh fichier.cmd... : rejoue chaque commande comme le banc des pages
for f in "$@"; do
  echo "=== $(basename $f .cmd)"; c=$(cat "$f")
  docker run --rm --platform linux/amd64 horizon-docs-verif-libft:22.04-amd64 bash --posix -c "$c" 2>&1; echo "[exit $?]"
done
```

### Commandes (`v/*.cmd`) et sortie amd64 du 2026-11-07

Chaque commande est passée telle quelle à `bash --posix -c`. `[exit N]` est le code de `docker run`. L'ordre de deux messages d'erreur peut différer d'une exécution à l'autre. Pour les `c-*`, le heredoc qui écrit `p.c` n'est pas recopié (le programme est plus bas) ; seule la ligne qui suit est montrée.

#### `01-base`

```sh
cd "$(mktemp -d)"; printf "a1 b\na2\nb3 a1\n" > infile; < infile grep a1 | wc -l > outfile; echo "status $?"; cat outfile
```

```text
status 0
2
[exit 0]
```

#### `02-infile-absent`

```sh
cd "$(mktemp -d)"; < nofile cat | wc -l > outfile; echo "status $?"; cat outfile
```

```text
bash: line 1: nofile: No such file or directory
status 0
0
[exit 0]
```

#### `03-cmd1-introuvable`

```sh
cd "$(mktemp -d)"; echo x > infile; < infile nosuchcmd | wc -l > outfile; echo "status $?"; cat outfile
```

```text
bash: line 1: nosuchcmd: command not found
status 0
0
[exit 0]
```

#### `04-cmd2-introuvable`

```sh
cd "$(mktemp -d)"; echo x > infile; < infile cat | nosuchcmd > outfile; echo "status $?"; ls -l outfile | cut -d" " -f1,5
```

```text
bash: line 1: nosuchcmd: command not found
status 127
-rw-r--r-- 0
[exit 0]
```

#### `05-droits`

```sh
cd "$(mktemp -d)"; chmod 777 .; echo x > infile; touch secret ferme; chmod 000 secret; chmod 444 ferme; setpriv --reuid=65534 --regid=65534 --clear-groups bash --posix -c '< secret cat | wc -l > outfile; echo "status $?"; < infile cat | wc -l > ferme; echo "status $?"'
```

```text
bash: line 1: secret: Permission denied
status 0
bash: line 1: ferme: Permission denied
status 1
[exit 0]
```

#### `06-dernier`

```sh
cd "$(mktemp -d)"; echo x > infile; < infile cat | sh -c "exit 5" > outfile; echo "status $?"; < infile sh -c "exit 5" | cat > outfile; echo "status $?"
```

```text
status 5
status 0
[exit 0]
```

#### `07-path`

```sh
cd "$(mktemp -d)"; echo x > infile; unset PATH; < infile cat | wc -l > outfile; echo "status $?"; < infile /bin/cat | /usr/bin/wc -l > outfile; echo "status $?"; /bin/cat outfile
```

```text
bash: line 1: cat: No such file or directory
bash: line 1: wc: No such file or directory
status 127
status 0
1
[exit 0]
```

#### `08-env-i`

```sh
env -i bash --posix -c env
```

```text
PWD=/w
SHLVL=0
_=/usr/bin/env
[exit 0]
```

#### `09-attend`

```sh
TIMEFORMAT=%R; time (< /etc/hostname sleep 1 | true); time (< nofile cat | sleep 1)
```

```text
1.041
bash: line 1: nofile: No such file or directory
1.045
[exit 0]
```

#### `10-sigpipe`

```sh
< /dev/urandom cat | head -c 5 | wc -c; < /dev/urandom cat | head -c 5 > /dev/null; echo "${PIPESTATUS[@]}"
```

```text
5
141 0
[exit 0]
```

#### `11-heredoc`

```sh
cd "$(mktemp -d)"; printf 'cat << FIN | wc -l >> outfile\nun\n  FIN\nFIN \nFIN\ncat << FIN | wc -l >> outfile\ndeux\nFIN\ncat outfile\n' | bash --posix
```

```text
3
1
[exit 0]
```

#### `12-heredoc-expansion`

```sh
printf 'cat << FIN\nHOME vaut $HOME\nFIN\ncat << "FIN"\nHOME vaut $HOME\nFIN\n' | bash --posix
```

```text
HOME vaut /root
HOME vaut $HOME
[exit 0]
```

#### `13-heredoc-eof`

```sh
printf 'cat << FIN | wc -l\nun\ndeux\n' | bash --posix; echo "status $?"
```

```text
bash: line 3: warning: here-document at line 1 delimited by end-of-file (wanted `FIN')
2
status 0
[exit 0]
```

#### `14-trunc-append`

```sh
cd "$(mktemp -d)"; echo ancien > outfile; echo un | cat > outfile; cat outfile; echo deux | cat >> outfile; cat outfile
```

```text
un
un
deux
[exit 0]
```

#### `15-126`

```sh
cd "$(mktemp -d)"; echo x > infile; mkdir d; printf "echo hi\n" > s; < infile cat | ./d; echo "status $?"; < infile cat | ./s; echo "status $?"
```

```text
bash: line 1: ./d: Is a directory
status 126
bash: line 1: ./s: Permission denied
status 126
[exit 0]
```

#### `16-signal`

```sh
echo x | sh -c 'kill -TERM $$'; echo "status $?"
```

```text
status 143
[exit 0]
```

#### `17-vide`

```sh
cd "$(mktemp -d)"; echo x > infile; < infile cat | "" > outfile; echo "status $?"
```

```text
bash: line 1: : command not found
status 127
[exit 0]
```

#### `18-quotes`

```sh
cd "$(mktemp -d)"; printf "a1 b\na2\n" > infile; < infile awk '{print $1}' | cat > outfile; cat outfile; < infile grep "a1 b" | wc -l
```

```text
a1
a2
1
[exit 0]
```

#### `19-outfile-cree`

```sh
cd "$(mktemp -d)"; < nofile cat | nosuchcmd > outfile; echo "status $?"; ls outfile
```

```text
bash: line 1: nosuchcmd: command not found
bash: line 1: nofile: No such file or directory
status 127
outfile
[exit 0]
```

#### `20-ordre-messages`

```sh
cd "$(mktemp -d)"; < nofile nosuchcmd | wc -l > out; echo "status $?"
```

```text
bash: line 1: nofile: No such file or directory
status 0
[exit 0]
```

#### `21-ordre-fin`

```sh
sh -c "sleep 1; exit 3" < /etc/hostname | sh -c "exit 4"; echo "status $?"; sh -c "exit 3" < /etc/hostname | sh -c "sleep 1; exit 4"; echo "status $?"
```

```text
status 4
status 4
[exit 0]
```

#### `22-outfile-tronque-meme-si-erreur`

```sh
cd "$(mktemp -d)"; echo ancien > outfile; < nofile cat | wc -l > outfile; echo "status $?"; cat outfile
```

```text
bash: line 1: nofile: No such file or directory
status 0
0
[exit 0]
```

#### `23-outfile-dossier`

```sh
cd "$(mktemp -d)"; mkdir d; < /etc/hostname cat | cat > d; echo "status $?"
```

```text
bash: line 1: d: Is a directory
status 1
[exit 0]
```

#### `24-infile-dossier`

```sh
< /tmp cat | wc -l; echo "${PIPESTATUS[@]}"
```

```text
cat: -: Is a directory
0
1 0
[exit 0]
```

#### `25-ulimit`

```sh
ulimit -n 12; < /etc/hostname cat | cat | cat | cat | cat | cat | cat | cat | cat | cat | cat | cat | cat | cat | cat | cat | cat | cat | cat | wc -l; echo "status $?"
```

```text
1
status 0
[exit 0]
```

#### `26-cinq-pipes`

```sh
< /etc/hostname cat | cat | cat | cat | cat | wc -l
```

```text
1
[exit 0]
```

#### `27-outfile-par-cas`

```sh
cd "$(mktemp -d)"; echo x > infile; mkdir d; printf "echo hi\n" > s; for c in ./s ./d /nope/cat 'sh -c "exit 5"' "sh -c 'kill -TERM \$\$'"; do rm -f outfile; eval "< infile cat | $c > outfile"; echo "[$c] status $? outfile: $(ls outfile 2>&1)"; done; rm -f outfile; (unset PATH; < infile cat | wc -l > outfile; echo "[PATH absent] status $?"); ls outfile
```

```text
bash: line 1: ./s: Permission denied
[./s] status 126 outfile: outfile
bash: line 1: ./d: Is a directory
[./d] status 126 outfile: outfile
bash: line 1: /nope/cat: No such file or directory
[/nope/cat] status 127 outfile: outfile
[sh -c "exit 5"] status 5 outfile: outfile
[sh -c 'kill -TERM $$'] status 143 outfile: outfile
bash: line 1: cat: No such file or directory
bash: line 1: wc: No such file or directory
[PATH absent] status 127
outfile
[exit 0]
```

#### `28-umask`

```sh
cd "$(mktemp -d)"; umask 000; : > f; echo x | cat > g; ls -l f g | cut -d" " -f1; umask 002; echo x | cat > h; ls -l h | cut -d" " -f1
```

```text
-rw-rw-rw-
-rw-rw-rw-
-rw-rw-r--
[exit 0]
```

#### `29-vide-outfile`

```sh
cd "$(mktemp -d)"; echo x > infile; < infile cat | "" > outfile; echo "status $?"; ls -l outfile | cut -d" " -f1,5
```

```text
bash: line 1: : command not found
status 127
-rw-r--r-- 0
[exit 0]
```

#### `c-acces`

```sh
cd "$(mktemp -d)"; cat > p.c <<'FIN'
(contenu de acces.c)
FIN
cc -Wall -Wextra -Werror p.c -o p && printf "echo hi\n" > s; mkdir d; chmod 755 .; setpriv --reuid=65534 --regid=65534 --clear-groups ./p /bin/ls ls ./s ./d
```

```text
/bin/ls        F_OK ->  0   X_OK ->  0 
ls             F_OK -> -1   X_OK -> -1 No such file or directory
./s            F_OK ->  0   X_OK -> -1 Permission denied
./d            F_OK ->  0   X_OK ->  0 
[exit 0]
```

#### `c-capacite`

```sh
cd "$(mktemp -d)"; cat > p.c <<'FIN'
(contenu de capacite.c)
FIN
cc -Wall -Wextra -Werror p.c -o p && ./p 65536; timeout 2 ./p 65537; echo "exit $?"
```

```text
ecrit 65536 octets sans lecteur
exit 124
[exit 0]
```

#### `c-dup2`

```sh
cd "$(mktemp -d)"; cat > p.c <<'FIN'
(contenu de dup2.c)
FIN
cc -Wall -Wextra -Werror p.c -o p && ./p sortie; cat sortie
```

```text
avant dup2 : vers le terminal
stderr, lui, n'a pas bouge
apres dup2 : dans le fichier
[exit 0]
```

#### `c-efface`

```sh
cd "$(mktemp -d)"; cat > p.c <<'FIN'
(contenu de efface.c)
FIN
cc -Wall -Wextra -Werror p.c -o p && ./p
```

```text
apres unlink : access -> -1
read sur le fd deja ouvert -> 12 : toujours la
[exit 0]
```

#### `c-envp`

```sh
cd "$(mktemp -d)"; cat > p.c <<'FIN'
(contenu de envp.c)
FIN
cc -Wall -Wextra -Werror p.c -o p && ./p; env -i ./p
```

```text
8 variables dans envp, PATH present
0 variables dans envp, PATH absent
[exit 0]
```

#### `c-eof`

```sh
cd "$(mktemp -d)"; cat > p.c <<'FIN'
(contenu de eof.c)
FIN
cc -Wall -Wextra -Werror p.c -o p && timeout 3 ./p; echo "exit $?"; timeout 3 ./p oubli_child; echo "exit $?"; timeout 3 ./p oubli_parent; echo "exit $?"
```

```text
parent : ecrit 8 octets, attend le child
child : read -> 0 (EOF), 8 octets recus
parent : child termine
exit 0
parent : ecrit 8 octets, attend le child
exit 124
parent : ecrit 8 octets, attend le child
exit 124
[exit 0]
```

#### `c-exec`

```sh
cd "$(mktemp -d)"; cat > p.c <<'FIN'
(contenu de exec.c)
FIN
cc -Wall -Wextra -Werror p.c -o p && printf "echo hi\n" > s; mkdir d; ./p /bin/echo salut; ./p echo salut; ./p ./s; ./p ./d; ./p "/bin/ls -l"
```

```text
salut
execve("echo") a echoue : No such file or directory
execve("./s") a echoue : Permission denied
execve("./d") a echoue : Permission denied
execve("/bin/ls -l") a echoue : No such file or directory
[exit 1]
```

#### `c-fdfuite`

```sh
cd "$(mktemp -d)"; cat > p.c <<'FIN'
(contenu de fdfuite.c)
FIN
cc -Wall -Wextra -Werror p.c -o p && valgrind --track-fds=yes ./p 2>&1 | grep -A1 -E "FILE DESCRIPTORS|descriptor [0-9]+:"
```

```text
==14== FILE DESCRIPTORS: 17 open (3 std) at exit.
==14== Open file descriptor 17:
==14==    at 0x49731CD: pipe (pipe.c:29)
--
==14== Open file descriptor 15: /etc/hostname
==14==    at 0x497268B: open (open64.c:41)
--
==14== Open file descriptor 14: /run/rosetta/rosetta
==14==    <inherited from parent>
--
==14== Open file descriptor 13: /usr/libexec/valgrind/memcheck-amd64-linux
==14==    <inherited from parent>
--
==14== Open file descriptor 12: /usr/libexec/valgrind/memcheck-amd64-linux
==14==    <inherited from parent>
--
==14== Open file descriptor 11: /run/rosetta/rosetta
==14==    <inherited from parent>
--
==14== Open file descriptor 10: /usr/bin/valgrind.bin
==14==    <inherited from parent>
--
==14== Open file descriptor 9: /usr/bin/valgrind.bin
==14==    <inherited from parent>
--
==14== Open file descriptor 8: /run/rosetta/rosetta
==14==    <inherited from parent>
--
==14== Open file descriptor 7: /usr/bin/dash
==14==    <inherited from parent>
--
==14== Open file descriptor 6: /usr/bin/dash
==14==    <inherited from parent>
--
==14== Open file descriptor 5: /run/rosetta/rosetta
==14==    <inherited from parent>
--
==14== Open file descriptor 4: /usr/bin/bash
==14==    <inherited from parent>
--
==14== Open file descriptor 3: /usr/bin/bash
==14==    <inherited from parent>
[exit 0]
```

#### `c-zombie`

```sh
cd "$(mktemp -d)"; cat > p.c <<'FIN'
(contenu de zombie.c)
FIN
cc -Wall -Wextra -Werror p.c -o p && ./p
```

```text
child fini, pas encore attendu : etat Z
apres waitpid : WIFEXITED 1, WEXITSTATUS 3, etat - (plus de /proc/14)
[exit 0]
```

Sortie de `verif.sh` en **arm64** pour ce qui diffère (numéros de fd) : `fdfuite` → « FILE DESCRIPTORS: 5 open (3 std) at exit. », « Open file descriptor 5: » (`pipe (pipe.c:29)`), « Open file descriptor 3: /etc/hostname » ; les huit autres programmes donnent la même sortie qu'en amd64 (`verif.sh` complet relancé en arm64 le 2026-11-07) ; `25-ulimit` donne aussi `1`, `status 0` en arm64.

Autres essais (une fois, `verif.sh` et `shell1.sh`/`shell2.sh`, non rejoués par `lancer.sh`) : `< f cat | cat > f` → `f` de taille 0 (course, §5.A.5) ; `< in cat | nosuchcmd` → `PIPESTATUS` `141 127` (course, §5.A.7) ; `< gros cat | wc -c` sur 1 000 000 octets → `1000000` ; ordre des messages de `< nofile cat | nosuchcmd` sur 9 essais : 5 fois `nofile` d'abord.

### `verif.sh`

```sh
set -u
CC="cc -Wall -Wextra -Werror"; T=$(mktemp -d); cd "$T"; cp /w/*.c .
for p in capacite eof dup2 exec acces zombie envp fdfuite efface; do $CC $p.c -o $p || echo "COMPIL $p KO"; done
echo "### capacite"; ./capacite 65536; timeout 2 ./capacite 65537; echo "exit $?"
echo "### eof"; timeout 3 ./eof; echo "exit $?"; timeout 3 ./eof oubli_child; echo "exit $?"; timeout 3 ./eof oubli_parent; echo "exit $?"
echo "### dup2"; ./dup2 sortie; echo "-- cat sortie"; cat sortie
echo "### exec"; ./exec /bin/echo salut; ./exec echo salut; printf 'echo hi\n' > s; chmod -x s; ./exec ./s; mkdir -p d; ./exec ./d; ./exec /bin/ls -l -d /; ./exec "/bin/ls -l"; ./exec /bin/sh -c 'echo "un argument"'
echo "### acces (nobody)"; chmod 755 . ; chmod 644 s; setpriv --reuid=65534 --regid=65534 --clear-groups ./acces /bin/ls ls ./s ./d /nope/x ""
echo "### acces (root)"; ./acces ./s ./d
echo "### zombie"; ./zombie
echo "### envp"; ./envp; env -i ./envp; env -i bash --posix -c ./envp; (unset PATH; ./envp)
echo "### fdfuite"; valgrind --track-fds=yes ./fdfuite 2>&1 | grep -E 'FILE DESCRIPTORS|Open file|Open AF|Open pipe|inherited|at 0x' | head -20
echo "### efface"; ./efface
```

### `capacite.c`

```c
/* Combien d'octets un pipe accepte-t-il quand personne ne lit ?
   ./cap N : écrit N octets dans un pipe dont on garde le read end ouvert
   sans jamais lire. Pas de fork, pas d'exec. */
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

int	main(int argc, char **argv)
{
	int		fd[2];
	long	n;
	long	total;
	char	c;
	ssize_t	r;

	n = (argc > 1) ? atol(argv[1]) : 65536;
	if (pipe(fd) == -1)
		return (perror("pipe"), 1);
	c = 'x';
	total = 0;
	while (total < n)
	{
		r = write(fd[1], &c, 1);
		if (r == -1)
			return (perror("write"), 1);
		total += r;
	}
	printf("ecrit %ld octets sans lecteur\n", total);
	return (0);
}
```

### `eof.c`

```c
/* Le child lit le pipe jusqu'à EOF (read rend 0) et compte les octets.
   ./eof            : chacun ferme l'extrémité dont il ne se sert pas
   ./eof oubli_child  : le child garde son write end ouvert
   ./eof oubli_parent : le parent garde son write end ouvert, puis attend
   Le child lit avec read : pas d'exec, pas de dup2. */
#include <stdio.h>
#include <string.h>
#include <unistd.h>
#include <sys/wait.h>

static void	lecteur(int fd[2], int oubli)
{
	char	buf[64];
	ssize_t	r;
	long	total;

	if (!oubli)
		close(fd[1]);
	total = 0;
	while ((r = read(fd[0], buf, sizeof(buf))) > 0)
		total += r;
	printf("child : read -> %zd (EOF), %ld octets recus\n", r, total);
	close(fd[0]);
	fflush(stdout);
	_exit(0);
}

int	main(int argc, char **argv)
{
	int		fd[2];
	pid_t	pid;
	int		oubli_child;
	int		oubli_parent;

	oubli_child = (argc > 1 && strcmp(argv[1], "oubli_child") == 0);
	oubli_parent = (argc > 1 && strcmp(argv[1], "oubli_parent") == 0);
	if (pipe(fd) == -1)
		return (perror("pipe"), 1);
	pid = fork();
	if (pid == -1)
		return (perror("fork"), 1);
	if (pid == 0)
		lecteur(fd, oubli_child);
	close(fd[0]);
	write(fd[1], "bonjour\n", 8);
	if (!oubli_parent)
		close(fd[1]);
	printf("parent : ecrit 8 octets, attend le child\n");
	fflush(stdout);
	waitpid(pid, NULL, 0);
	printf("parent : child termine\n");
	return (0);
}
```

### `dup2.c`

```c
/* dup2 sur soi-même : stdout du programme va dans un fichier.
   ./d fichier ; cat fichier. Pas de fork, pas d'exec. */
#include <stdio.h>
#include <fcntl.h>
#include <unistd.h>

int	main(int argc, char **argv)
{
	int	fd;
	int	r;

	if (argc < 2)
		return (1);
	write(1, "avant dup2 : vers le terminal\n", 30);
	fd = open(argv[1], O_WRONLY | O_CREAT | O_TRUNC, 0644);
	if (fd == -1)
		return (perror(argv[1]), 1);
	r = dup2(fd, 1);
	close(fd);
	write(1, "apres dup2 : dans le fichier\n", 29);
	write(2, "stderr, lui, n'a pas bouge\n", 27);
	(void)r;
	return (0);
}
```

### `exec.c`

```c
/* execve tel quel : argv[1] est le chemin, argv[1..] les arguments.
   Aucune recherche dans le PATH, aucun découpage : execve fait ce qu'on lui donne. */
#include <stdio.h>
#include <string.h>
#include <errno.h>
#include <unistd.h>

int	main(int argc, char **argv, char **envp)
{
	if (argc < 2)
		return (1);
	execve(argv[1], &argv[1], envp);
	printf("execve(\"%s\") a echoue : %s\n", argv[1], strerror(errno));
	return (1);
}
```

### `acces.c`

```c
/* access(chemin, F_OK) et access(chemin, X_OK), pour chaque argument. */
#include <stdio.h>
#include <string.h>
#include <errno.h>
#include <unistd.h>

int	main(int argc, char **argv)
{
	int	i;
	int	f;
	int	x;
	int	ex;

	i = 1;
	while (i < argc)
	{
		errno = 0;
		f = access(argv[i], F_OK);
		x = access(argv[i], X_OK);
		ex = errno;
		printf("%-14s F_OK -> %2d   X_OK -> %2d %s\n", argv[i], f, x,
			x == -1 ? strerror(ex) : "");
		i++;
	}
	return (0);
}
```

### `zombie.c`

```c
/* Un child qui finit avant que le parent l'attende devient un zombie.
   L'état est lu dans /proc/<pid>/stat (3e champ), sans ps. */
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>
#include <sys/wait.h>

static char	etat(pid_t pid)
{
	char	chemin[64];
	FILE	*f;
	char	c;

	snprintf(chemin, sizeof(chemin), "/proc/%d/stat", (int)pid);
	f = fopen(chemin, "r");
	if (f == NULL)
		return ('-');
	if (fscanf(f, "%*d %*s %c", &c) != 1)
		c = '?';
	fclose(f);
	return (c);
}

int	main(void)
{
	pid_t	pid;
	int		status;
	int		i;

	pid = fork();
	if (pid == 0)
		exit(3);
	i = 0;
	while (etat(pid) != 'Z' && i++ < 200)
		usleep(10000);
	printf("child fini, pas encore attendu : etat %c\n", etat(pid));
	waitpid(pid, &status, 0);
	printf("apres waitpid : WIFEXITED %d, WEXITSTATUS %d, etat %c (plus de /proc/%d)\n",
		WIFEXITED(status), WEXITSTATUS(status), etat(pid), (int)pid);
	return (0);
}
```

### `envp.c`

```c
/* Ce que le programme reçoit dans envp. */
#include <stdio.h>
#include <string.h>

int	main(int argc, char **argv, char **envp)
{
	int	i;
	int	path;

	(void)argc;
	(void)argv;
	i = 0;
	path = 0;
	while (envp[i])
	{
		if (strncmp(envp[i], "PATH=", 5) == 0)
			path = 1;
		i++;
	}
	printf("%d variables dans envp, PATH %s\n", i, path ? "present" : "absent");
	return (0);
}
```

### `fdfuite.c`

```c
/* Un fd ouvert jamais fermé : ce que montre valgrind --track-fds=yes. */
#include <fcntl.h>
#include <unistd.h>

int	main(void)
{
	int	fd[2];

	open("/etc/hostname", O_RDONLY);
	if (pipe(fd) == -1)
		return (1);
	close(fd[0]);
	return (0);
}
```

### `efface.c`

```c
/* unlink retire le nom, pas le fichier : un fd déjà ouvert lit toujours. */
#include <stdio.h>
#include <fcntl.h>
#include <unistd.h>

int	main(void)
{
	int		w;
	int		r;
	char	buf[32];
	ssize_t	n;

	w = open("/tmp/essai_unlink", O_WRONLY | O_CREAT | O_TRUNC, 0644);
	r = open("/tmp/essai_unlink", O_RDONLY);
	write(w, "toujours la\n", 12);
	unlink("/tmp/essai_unlink");
	printf("apres unlink : access -> %d\n", access("/tmp/essai_unlink", F_OK));
	n = read(r, buf, sizeof(buf));
	printf("read sur le fd deja ouvert -> %zd : %.*s", n, (int)(n > 0 ? n : 0), buf);
	close(w);
	close(r);
	return (0);
}
```
