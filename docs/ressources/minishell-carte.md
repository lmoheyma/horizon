# minishell : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les mécanismes, on fait expérimenter dans un vrai bash, on ne donne **jamais** la solution ni de code C qui résout le sujet.
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet v7.1.
> - **[fiche]** : lu dans la copie publique de la feuille de correction.
> - **[man]** : lu dans une man page ou un manuel officiel (lien donné).
> - **[testé]** : exécuté par moi dans un conteneur Docker `ubuntu:24.04`, GNU bash **5.2.21**. Pour le mode interactif (ctrl-C, ctrl-D, ctrl-\), j'ai piloté `bash --norc --noprofile -i` dans un pseudo-terminal avec `script`.
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-10-23.

---

## 1. Sujet

### 1.0 Version de l'intra : 10.0 (PDF fourni par l'auteur le 2026-10-23) [sujet v10]

Comparée à la v7.1 ci-dessous :
- **Inchangé** : liste des fonctions autorisées (identique mot pour mot), partie obligatoire, builtins, règle de la variable globale (« Use at most one global variable to indicate a received signal »), tolérance des leaks de readline, bonus.
- **Nouveau, chapitre III « AI Instructions »** : l'IA est permise pour les tâches répétitives, mais « Only use AI-generated content that you fully understand and can take responsibility for ». Exemple d'échec cité : du code généré pour les pipes que l'étudiant ne sait pas expliquer en soutenance, donc projet raté. Le sujet pousse explicitement le peer learning.
- **Nouveau, chapitre V « Readme Requirements »** : README.md en anglais, première ligne en italique avec les logins, sections Description, Instructions et **Resources**, qui doit lister les références et **décrire comment l'IA a été utilisée** (pour quelles tâches, quelles parties).
- **Nouveau, chapitre VII** : pendant la soutenance, le correcteur **peut demander une petite modification du code** (comportement, quelques lignes, une petite fonctionnalité), à faire en quelques minutes. Le but affiché : vérifier la compréhension réelle.

Conséquence pour Horizon : la page « Vue d'ensemble » de minishell doit dire tout ça, et chaque concept peut finir par un défi « modification en soutenance » (ex. « fais afficher le status de chaque commande du pipeline »), à préparer sans IA.

### 1.1 Version (copies publiques)

- **Version la plus récente trouvée : 7.1** [sujet]. Copie publique du PDF officiel : <https://github.com/ARuzgar/42-Subjects/blob/main/Cursus/minishell/en.subject.pdf> (fichier commité le 2023-11-07). L'en-tête indique « Version: 7.1 ».
- Recoupement : le tester LeaYeh (mis à jour en avril 2026) dit avoir des « test cases updated for subject v7.1 » <https://github.com/LeaYeh/42_minishell_tester>.
- Une copie plus ancienne en **Version: 6** existe (<https://github.com/Apex-droid/all-42-subjects>, fichier `minishell.pdf`). Je n'ai trouvé aucune trace publique d'une v8. **L'intra peut avoir une version plus récente** : c'est l'incertitude n°1.

### 1.2 Partie obligatoire (v7.1) [sujet]

Programme `minishell`, rendu `Makefile, *.h, *.c`, règles `NAME, all, clean, fclean, re`, libft autorisée. Le shell doit :

- **Prompt** : afficher un prompt quand il attend une commande.
- **History** : avoir un historique qui fonctionne.
- **Recherche de l'exécutable** : lancer le bon exécutable, trouvé via la variable `PATH` ou via un chemin relatif ou absolu.
- **Variable globale** : « Avoid using more than one global variable to indicate a received signal. » Le sujet en donne la raison : le signal handler n'accède ainsi pas aux structures de données principales. Il ajoute un encadré : cette variable globale ne doit fournir aucune autre information ni accès que le **numéro du signal reçu**, et les structures « norm » en global sont interdites.
- **Quotes** : ne pas interpréter les quotes non fermées, ni les caractères spéciaux non demandés comme `\` (backslash) ou `;` (point-virgule).
  - `'` (single quote) empêche le shell d'interpréter les metacharacters de la séquence entre quotes.
  - `"` (double quote) fait de même, **sauf pour `$`**.
- **Redirections** :
  - `<` redirige l'entrée.
  - `>` redirige la sortie.
  - `<<` reçoit un delimiter, puis lit l'entrée jusqu'à une ligne qui contient ce delimiter. Le heredoc **n'a pas à mettre à jour l'history**.
  - `>>` redirige la sortie en mode append.
- **Pipes** (`|`) : la sortie de chaque commande du pipeline est connectée à l'entrée de la suivante par un pipe.
- **Variables d'environnement** : `$` suivi d'une suite de caractères s'expand en sa valeur.
- **`$?`** : s'expand en l'exit status du **dernier foreground pipeline** exécuté.
- **Signals** : ctrl-C, ctrl-D et ctrl-\ doivent se comporter comme dans bash. En mode interactif :
  - ctrl-C affiche un nouveau prompt sur une nouvelle ligne ;
  - ctrl-D quitte le shell ;
  - ctrl-\ ne fait rien.
- **Builtins** (liste exacte) :
  - `echo` avec l'option `-n`
  - `cd` avec seulement un chemin relatif ou absolu
  - `pwd` sans option
  - `export` sans option
  - `unset` sans option
  - `env` sans option ni argument
  - `exit` sans option
- **Leaks de readline** : « The readline() function can cause memory leaks. You don't have to fix them. » Le sujet précise aussitôt que cela n'excuse pas les leaks dans le code écrit par l'étudiant.
- **Périmètre** : se limiter à la description du sujet, ce qui n'est pas demandé n'est pas requis. En cas de doute, **bash est la référence**.
- **Règles communes** (chapitre II) : C, Norm, aucun crash (segfault, bus error, double free…) sous peine de 0, aucun leak toléré, Makefile avec `-Wall -Wextra -Werror` et `cc`, sans relink.

### 1.3 Fonctions externes autorisées (liste complète, v7.1) [sujet]

`readline`, `rl_clear_history`, `rl_on_new_line`, `rl_replace_line`, `rl_redisplay`, `add_history`, `printf`, `malloc`, `free`, `write`, `access`, `open`, `read`, `close`, `fork`, `wait`, `waitpid`, `wait3`, `wait4`, `signal`, `sigaction`, `sigemptyset`, `sigaddset`, `kill`, `exit`, `getcwd`, `chdir`, `stat`, `lstat`, `fstat`, `unlink`, `execve`, `dup`, `dup2`, `pipe`, `opendir`, `readdir`, `closedir`, `strerror`, `perror`, `isatty`, `ttyname`, `ttyslot`, `ioctl`, `getenv`, `tcsetattr`, `tcgetattr`, `tgetent`, `tgetflag`, `tgetnum`, `tgetstr`, `tgoto`, `tputs`.

Plus la libft.

Remarques :
- `opendir`, `readdir` et `closedir` sont là pour le wildcard du bonus [déduit].
- `unlink` sert typiquement aux fichiers temporaires de heredoc [déduit].
- `lex`/`yacc` ne sont pas dans la liste, donc tout générateur de parser est exclu [déduit].

### 1.4 Partie bonus (v7.1) [sujet]

- `&&` et `||` avec des parenthèses pour les priorités.
- Wildcards `*` qui fonctionnent pour le **current working directory**.
- Le bonus n'est évalué que si la partie obligatoire est « PERFECT ».

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Copie publique non officielle : <https://wormav.github.io/42_eval/Cursus/Minishell/index.html> (pas de date ni de numéro de version sur la page, donc impossible de savoir si elle correspond à v7.1). Contenu, paraphrasé [fiche] :

- **Compile** : `-Wall -Wextra -Werror`, pas de relink.
- **Simple command & global variables** : commande en chemin absolu sans option, ligne vide, ligne faite seulement d'espaces ou de tabs. Le correcteur demande combien il y a de variables globales et pourquoi, puis vérifie qu'elles ne portent que le numéro d'un signal.
- **Arguments** : commandes avec arguments, sans quotes.
- **echo** : avec et sans arguments, avec `-n`.
- **exit** : avec et sans arguments, plusieurs fois avec des arguments différents, en relançant minishell à chaque fois.
- **Return value of a process** : `echo $?` comparé à bash, avec une commande qui échoue (`/bin/ls filethatdoesntexist`) et `expr $? + $?`.
- **Signals** :
  - ctrl-C sur un prompt vide : nouvelle ligne et nouveau prompt.
  - ctrl-\ sur un prompt vide : rien.
  - ctrl-D sur un prompt vide : quitte minishell.
  - ctrl-C après avoir tapé du texte : nouvelle ligne, nouveau prompt, buffer vidé.
  - ctrl-D après avoir tapé du texte : rien.
  - ctrl-C / ctrl-\ / ctrl-D pendant une commande bloquante (`cat` sans argument, `grep "something"`). La fiche ne précise pas le résultat attendu, c'est donc bash qui fait foi.
- **Double quotes** : `$` reste interprété. **Single quotes** : rien n'est interprété.
- **env / export / unset / cd / pwd** : `cd` avec `.` et `..`, contrôle avec `/bin/ls` ; `pwd` dans plusieurs répertoires.
- **Relative path, environment path** : `unset PATH` puis la commande ne doit plus marcher ; `PATH` avec plusieurs répertoires, parcouru de gauche à droite.
- **Redirection** : `<`, `>`, `>>`, `<<` (« it doesn't have to update the history »).
- **Pipes** : pipes mélangés à des redirections, commandes qui échouent dans un pipeline.
- **Go Crazy and history** : ctrl-C puis Entrée (rien ne doit s'exécuter), navigation Up/Down dans l'history, commande inexistante, **`cat | cat | ls`**, commande très longue.
- **Environment variables** : `echo $VAR`, `$` dans des double quotes, `echo "$USER"`.
- **Bonus** : `&&`, `||` et parenthèses comme bash, wildcard dans le répertoire courant, et les tests `echo "'$USER'"` (affiche la valeur) et `echo '"$USER"'` (affiche `"$USER"`).
- **Flags** : Leaks, Crash, Forbidden function, Can't support/explain code, etc.

### 2.2 Testers publics

| Tester | URL | Ce qu'il teste | Remarques |
|---|---|---|---|
| **42_minishell_tester** (LeaYeh & itislu, 42 Vienna ; fork du tester de zstenger93) | <https://github.com/LeaYeh/42_minishell_tester> | Compare stdout, stderr et exit code avec `bash --posix`. Valgrind (leaks, y compris dans les enfants), **fd leaks** avec `--track-fds=all` (fd 0/1/2 compris), détection des crashs, tests no-env, bonus, subshells. Fichiers de tests : `cmds/mand/*` (builtins, pipelines, redirs, variables, syntax_errors, parsing_hell, expansion, path_check, correction), `cmds/bonus/*`, `cmds/no_env/*` | Le plus à jour (push avril 2026, tests « v7.1 »). Il signale que `cd > outfile` peut faire apparaître un leak de fd standard si stdout n'est pas restauré, et que le format de sortie de `export` en mode POSIX diffère du mode par défaut. |
| **42_minishell_tester** (zstenger93, original) | <https://github.com/zstenger93/42_minishell_tester> | « 1000+ tests » | Base du précédent. Dernier push en février 2025. |
| **minitester** (mcombeau) | <https://github.com/mcombeau/minitester-minishell-tester> | 600+ tests : chemins, pipes, syntax errors, quotes, expansion, builtins, `<` `>` `>>`, `$?`, no-env. Compare stdout, stderr, exit code et fichiers produits | Exige `-c` et `;`, ce qui sort du sujet. Ne teste ni les leaks, ni les signals, ni ctrl-D, ni le heredoc. |
| **minishell_test** (cacharle) | <https://github.com/cacharle/minishell_test> | Suite Python (`pip3 install minishell-test`), option valgrind, bonus | Exige `-c`. Dernier push en 2022, donc antérieur à v7.1. |

Liste de commandes de test faite par un étudiant (sans code) : <https://github-wiki-see.page/m/lmangall/Shell_implementation/wiki/TEST-Commands-for-minishell>.

### 2.3 Pièges récurrents : confirmés ou infirmés

Tous les résultats ci-dessous sont **[testé]** sauf mention contraire.

| Cas | Comportement bash | Pourquoi c'est un piège |
|---|---|---|
| `cat \| cat \| ls` (fiche) | `ls` affiche tout de suite, puis le shell attend **deux** Entrée avant de rendre le prompt. `$?` vaut 0 et `${PIPESTATUS[@]}` vaut `141 141 0` | Les trois commandes démarrent **en même temps**, le shell attend **toutes** les commandes. Chaque `cat` meurt de SIGPIPE (141 = 128+13) quand il écrit dans un pipe sans lecteur. Si le shell attend chaque commande avant de lancer la suivante, ou s'il laisse un bout de pipe ouvert, ça bloque. |
| `echo $?` après un signal | `sleep 5` puis ctrl-C, puis `echo $?` donne **130**. Une commande tuée par SIGQUIT donne **131** (`sh -c 'kill -QUIT $$'; echo $?`). SIGKILL donne 137, SIGSEGV 139 | Règle 128+N [man bash(1) EXIT STATUS]. |
| ctrl-C sur un prompt vide | Nouveau prompt, et **`$?` passe à 130** | Pas écrit dans le sujet, mais bash le fait. C'est la raison d'être de la variable globale [déduit]. |
| Heredoc + ctrl-C | `cat <<EOF`, une ligne, ctrl-C : retour au prompt, **la commande ne s'exécute pas**, `$?` = 130 | Le heredoc se lit avant l'exécution. Il faut savoir l'interrompre proprement. |
| Heredoc + ctrl-D | Avertissement `bash: warning: here-document at line 1 delimited by end-of-file (wanted `EOF')`, puis la commande **s'exécute** avec ce qui a été lu. `$?` = 0 | ctrl-D n'est pas un signal, c'est une fin de fichier (EOF) à la lecture. |
| `export` sans argument | Liste **triée** au format `declare -x NOM="valeur"`. Une variable exportée sans valeur apparaît `declare -x B`, mais **pas** dans `env`. En `bash --posix`, le format devient `export A="1"` | Le sujet dit « export with no options », sans préciser la sortie sans argument. Les correcteurs comparent souvent avec bash. |
| `export 1A=x` | `not a valid identifier`, status 1 | Règle des identifiants. Le tester LeaYeh en contient des dizaines (`export TE-ST=100`, `export =`, `export ''=''`…). |
| `exit abc` | Affiche `exit`, puis `numeric argument required`, et **quitte** avec le status 2 | |
| `exit 1 2` (interactif) | Affiche `exit`, puis `too many arguments`, et **ne quitte pas** (`$?` = 1) | Piège : en `bash -c`, le même cas termine le script. Il faut comparer avec bash **interactif**. |
| `exit abc 2` | `numeric argument required`, quitte avec 2 | L'argument non numérique l'emporte sur « too many ». |
| `exit 256`, `exit -1`, `exit 300` | Statuts 0, 255, 44 | Le status est réduit modulo 256. |
| Quotes non fermées | bash interactif ouvre une continuation `> ` et attend la suite. En `bash -c` : `unexpected EOF while looking for matching '"'`, status 2 | **Divergence sujet/bash** : le sujet demande de ne pas interpréter les quotes non fermées. Afficher une erreur est le choix habituel [déduit]. |
| `$` seul | `echo $` et `echo "$"` affichent `$` | |
| `$"HOME"` et `"$"HOME` | `echo $"HOME"` affiche `HOME`, `echo "$"HOME` affiche `$HOME` | Le premier est une traduction de locale propre à bash, hors sujet. Les testers « parsing hell » l'utilisent [à vérifier]. |
| `'$USER'` | `echo '$USER'` affiche `$USER` ; `echo "'$USER'"` affiche `'alice'` ; `echo '"$USER"'` affiche `"$USER"` | C'est la quote la plus externe qui décide. |
| Redirections multiples | `echo hello > a > b` : **`a` est créé vide**, `b` contient `hello` | Toutes les redirections s'appliquent de gauche à droite et c'est la dernière qui gagne [man bash(1) REDIRECTION]. |
| Redirection qui échoue | `cat < nofile > out` : erreur, status 1, **`out` n'est pas créé** | On s'arrête à la première redirection qui échoue. |
| `cd` sans argument | Va dans `$HOME`. Avec `unset HOME; cd` : `cd: HOME not set`, status 1 | **Pas exigé par le sujet** (« only a relative or absolute path »), et la fiche ne le teste pas. |
| `cd a b` | `too many arguments`, status 1 | Bash 5.x. |
| `cd` dans un pipe | `cd /tmp \| true` ne change pas le répertoire courant | Chaque commande d'un pipeline tourne dans un subshell [man bash(1) Pipelines]. |
| `export Z=1 \| true` | `$Z` reste vide | Même raison. |
| Commande inexistante | `nosuchcmd` donne `command not found`, 127 | |
| Fichier non exécutable / répertoire | `./f` donne `Permission denied`, 126 ; `./d` donne `Is a directory`, 126 | |
| `unset PATH; ls` | `ls: No such file or directory`, 127 | Le message diffère de « command not found ». |
| Syntax errors | `\| ls`, `echo hi >`, `ls \|` donnent `syntax error near unexpected token ...`, **status 2** (en interactif aussi) | Rien ne doit s'exécuter. |
| Variable vide comme commande | `$UNSET_VAR` seul donne status 0, sans erreur ; `""` seul donne `: command not found`, 127 | Un mot vide qui vient d'une expansion disparaît, alors qu'un `""` explicite reste un argument. |
| fd leaks | Non visible depuis bash. Le tester LeaYeh lance valgrind `--track-fds=all` | Risque typique : un bout de pipe non fermé dans un enfant (`cat` ne reçoit jamais EOF et bloque), ou stdout pas restauré après un builtin redirigé [déduit, et README LeaYeh]. |
| Builtin redirigé dans le parent | `cd > outfile` | Cité par LeaYeh : il faut restaurer les fd standard du parent. |
| `env -i ./minishell` | Ne doit pas crasher | LeaYeh : « the goal is simply not to crash ». `env -i bash -c env` affiche quand même `PWD`, `SHLVL`, `_` [testé]. |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet minishell v7.1 (copie) | <https://github.com/ARuzgar/42-Subjects/blob/main/Cursus/minishell/en.subject.pdf> | Exigences exactes | Source primaire. |
| R2 | Feuille de correction (copie) | <https://wormav.github.io/42_eval/Cursus/Minishell/index.html> | Ce que le correcteur va taper | Aucune solution, seulement des tests. |
| R3 | `bash(1)`, GNU Bash 5.3 (2025-04-07), sur man7 | <https://man7.org/linux/man-pages/man1/bash.1.html> | Sections QUOTING, EXPANSION (ordre des expansions, Pathname Expansion), REDIRECTION (Here Documents), Pipelines, COMMAND EXECUTION, ENVIRONMENT, EXIT STATUS, SIGNALS, SHELL BUILTIN COMMANDS (`cd`, `echo`, `exit`, `export`, `pwd`, `unset`) | La référence de comportement que le sujet désigne. |
| R4 | GNU Bash Manual, Shell Operation | <https://www.gnu.org/software/bash/manual/html_node/Shell-Operation.html> | Les étapes lecture, tokens, parsing, expansions, redirections, exécution, attente | La meilleure carte du pipeline interne en une page. |
| R5 | GNU Bash Manual, Quoting / Single Quotes / Double Quotes | <https://www.gnu.org/software/bash/manual/html_node/Quoting.html>, <https://www.gnu.org/software/bash/manual/html_node/Single-Quotes.html>, <https://www.gnu.org/software/bash/manual/html_node/Double-Quotes.html> | Ce que chaque quote protège | Court et exact. |
| R6 | GNU Bash Manual, Shell Expansions / Shell Parameter Expansion | <https://www.gnu.org/software/bash/manual/html_node/Shell-Expansions.html>, <https://www.gnu.org/software/bash/manual/html_node/Shell-Parameter-Expansion.html> | Ordre des expansions, ce qu'est un paramètre | Dans le sujet, seules `$VAR` et `$?` sont requises : à lire en filtrant. |
| R7 | POSIX.1-2024, Shell Command Language | <https://pubs.opengroup.org/onlinepubs/9799919799/utilities/V3_chap02.html> | 2.2 Quoting, **2.3 Token Recognition** (règles exactes du lexer), 2.6 Word Expansions, 2.7 Redirection (2.7.4 Here-Document), 2.8 Exit Status, 2.9.2 Pipelines, 2.10 Shell Grammar | La spécification qui permet de concevoir un lexer et une grammaire soi-même, sans code. |
| R8 | Chet Ramey, « The Bourne-Again Shell », *The Architecture of Open Source Applications* vol. 1 | <https://aosabook.org/en/v1/bash.html> | Architecture réelle de bash par son mainteneur : input (readline), parsing, word expansions, exécution, redirection, job control | Explique les choix de conception. Les extraits de code sont des structs internes de bash, pas une solution. |
| R9 | OSTEP, chap. « Interlude: Process API » (Arpaci-Dusseau) | <https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-api.pdf> | `fork`, `exec`, `wait`, et **pourquoi la séparation fork/exec permet les redirections et les pipes** (exemple `wc p3.c > newfile.txt`). Exercices en fin de chapitre | Manuel universitaire. Le petit exemple `p4.c` illustre une redirection isolée, pas un shell. |
| R10 | CMU 15-213, « Exceptional Control Flow: Signals and Nonlocal Jumps » (slides, 2012) | <https://www.cs.cmu.edu/afs/cs/academic/class/15213-s12/www/lectures/14-signals-1up.pdf> | Signaux, process groups, shells, handlers sûrs, races | Cours universitaire sur la théorie. |
| R11 | Mia Combeau (codequoi), « Créer et tuer des processus fils en C » | <https://www.codequoi.com/creer-et-tuer-des-processus-fils-en-c/> | `fork`, `wait`/`waitpid`, zombies, `WIFEXITED`/`WEXITSTATUS`/`WIFSIGNALED`/`WTERMSIG`, `kill` | En français, exemples génériques sans rapport direct avec minishell. |
| R12 | codequoi, « Pipe : une méthode de communication inter-processus » | <https://www.codequoi.com/pipe-une-methode-de-communication-inter-processus/> | Bouts lecture/écriture, blocage, **pourquoi un bout non fermé empêche l'EOF** | Décrit `cat \| wc -l` en concept, sans le coder. |
| R13 | codequoi, « Manipuler un fichier à l'aide de son descripteur en C » | <https://www.codequoi.com/manipuler-un-fichier-a-laide-de-son-descripteur-en-c/> | Table des fd et open file table, `O_TRUNC`/`O_APPEND`/`O_CREAT`, `dup`/`dup2`, `unlink` | Générique. |
| R14 | codequoi, « Envoyer et intercepter un signal en C » | <https://www.codequoi.com/envoyer-et-intercepter-un-signal-en-c/> | `sigaction`, masques, **async-signal-safety**, `sig_atomic_t` | Générique. Le lien avec la règle de la variable globale est direct. |
| R15 | codequoi, « errno et la gestion d'erreur en C » | <https://www.codequoi.com/errno-et-la-gestion-derreur-en-c/> | `errno`, `perror`, `strerror` | Pour des messages d'erreur fidèles à bash. |
| R16 | codequoi, « Différence entre terminal, console et shell » | <https://www.codequoi.com/difference-entre-terminal-console-et-shell/> | Vocabulaire de base | Bonne page d'entrée. |
| R17 | GNU Readline manual (Chet Ramey) | <https://tiswww.case.edu/php/chet/readline/readline.html> | `rl_on_new_line`, `rl_replace_line`, `rl_redisplay`, `rl_clear_history`, et la variable `rl_catch_signals` (readline installe ses propres handlers par défaut) | Documentation officielle de la bibliothèque autorisée. |
| R18 | man7 : `fork(2)`, `execve(2)`, `wait(2)`, `pipe(2)`, `pipe(7)`, `dup(2)`, `open(2)`, `close(2)`, `access(2)`, `stat(2)`, `chdir(2)`, `getcwd(3)`, `unlink(2)`, `kill(2)`, `signal(7)`, `sigaction(2)`, `signal-safety(7)`, `termios(3)`, `tcsetattr(3)`, `isatty(3)`, `readline(3)`, `environ(7)`, `exec(3)`, `opendir(3)`, `readdir(3)`, `glob(7)`, `strerror(3)` | <https://man7.org/linux/man-pages/man2/fork.2.html>, <https://man7.org/linux/man-pages/man2/execve.2.html>, <https://man7.org/linux/man-pages/man2/wait.2.html>, <https://man7.org/linux/man-pages/man2/pipe.2.html>, <https://man7.org/linux/man-pages/man7/pipe.7.html>, <https://man7.org/linux/man-pages/man2/dup.2.html>, <https://man7.org/linux/man-pages/man2/open.2.html>, <https://man7.org/linux/man-pages/man2/close.2.html>, <https://man7.org/linux/man-pages/man2/access.2.html>, <https://man7.org/linux/man-pages/man2/stat.2.html>, <https://man7.org/linux/man-pages/man2/chdir.2.html>, <https://man7.org/linux/man-pages/man3/getcwd.3.html>, <https://man7.org/linux/man-pages/man2/unlink.2.html>, <https://man7.org/linux/man-pages/man2/kill.2.html>, <https://man7.org/linux/man-pages/man7/signal.7.html>, <https://man7.org/linux/man-pages/man2/sigaction.2.html>, <https://man7.org/linux/man-pages/man7/signal-safety.7.html>, <https://man7.org/linux/man-pages/man3/termios.3.html>, <https://man7.org/linux/man-pages/man3/tcsetattr.3.html>, <https://man7.org/linux/man-pages/man3/isatty.3.html>, <https://man7.org/linux/man-pages/man3/readline.3.html>, <https://man7.org/linux/man-pages/man7/environ.7.html>, <https://man7.org/linux/man-pages/man3/exec.3.html>, <https://man7.org/linux/man-pages/man3/opendir.3.html>, <https://man7.org/linux/man-pages/man3/readdir.3.html>, <https://man7.org/linux/man-pages/man7/glob.7.html>, <https://man7.org/linux/man-pages/man3/strerror.3.html> | Les contrats exacts des fonctions autorisées | Source primaire. |
| R19 | 42 Docs (harm-smits), page minishell | <https://harm-smits.github.io/42docs/projects/minishell> | Prérequis (fd leaks y compris dans les enfants), découpage lexer, parser, expander, executor | Aucun code. Attention : elle renvoie vers un dépôt de solution (voir « écartées »). |
| R20 | 42 cursus gitbook, minishell / Functions | <https://42-cursus.gitbook.io/guide/rank-03/minishell>, <https://42-cursus.gitbook.io/guide/rank-03/minishell/functions> | Prototype et rôle de chaque fonction autorisée, liens vers les man pages | Les mini-démos (un `readline` qui affiche un prompt, un `chdir`) ne résolvent rien. Deux liens internes sont cassés (`stat`, `perror`). |
| R21 | CodeVault, playlist YouTube « Unix Processes in C » | <https://www.youtube.com/playlist?list=PLfqABt5AS4FkW5mOn2Tn9ZZLLDwA3kZUY> | Vidéos sur fork, wait, exec, dup/dup2, pipes | **Vérifié seulement : titre et chaîne.** Le contenu des vidéos n'a pas été regardé. |
| R22 | Testers (LeaYeh, zstenger93, mcombeau, cacharle) | voir 2.2 | Cas limites | Ils testent sans donner de solution. À utiliser **après** avoir réfléchi soi-même. |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| Stephen Brennan, « Tutorial - Write a Shell in C » | <https://brennan.io/2015/01/16/write-a-shell-in-c/> | Donne une boucle de shell complète et copiable (lecture, découpage, `fork`/`execvp`/`waitpid`, builtins `cd`/`exit`). L'auteur écrit lui-même que les étudiants ne devraient pas copier ce code. |
| Purdue, *Systems Programming*, chap. 5 « Writing Your Own Shell » (G. Rodriguez-Rivera) | <https://www.cs.purdue.edu/homes/grr/SystemsProgrammingBook/Book/Chapter5-WritingYourOwnShell.pdf> | Contient le code de l'executor (boucle de pipes et redirections avec `dup2`, sauvegarde et restauration de stdin/stdout), très proche d'une solution. Il repose en plus sur lex/yacc, interdits par la liste des fonctions. |
| mcombeau/minishell | <https://github.com/mcombeau/minishell> | Projet minishell complet (corrigé). Les articles codequoi de la même autrice restent gardés. |
| Swoorup/mysh (lié depuis 42 Docs) | <https://github.com/Swoorup/mysh> | Shell complet en C avec un recursive descent parser : du code copiable. |
| Dépôts GitHub d'étudiants (titouanck, tdameros, zstenger93/minishell, etc.) | ex. <https://github.com/titouanck/42-Minishell> | Corrigés. |
| Articles Medium sur minishell | (non cités) | Accès refusé (HTTP 403) pendant la recherche, contenu non vérifiable. Ces articles contiennent d'habitude du code de projet [à vérifier]. |

---

## 4. Concepts

Découpage en 10 pages. Les expériences se font dans un vrai bash sous Linux. Sauf mention contraire, chaque résultat attendu a été **[testé]** (Ubuntu 24.04, bash 5.2.21). Sur macOS, `/bin/bash` est en 3.2 et certains résultats changent.

---

### Concept 1 : Processes, fork et wait

**À comprendre**
1. Un process a un PID et un parent (PPID). `fork(2)` crée une copie du process appelant. Les deux continuent après l'appel, et la valeur de retour permet de savoir lequel est l'enfant (0) et lequel est le parent (le PID de l'enfant) [man fork(2)].
2. Après un `fork`, la mémoire est **copiée, pas partagée**. Une variable modifiée dans l'enfant ne change pas dans le parent. C'est pourquoi `cd` ou `export` lancés dans un enfant n'ont aucun effet sur le shell.
3. L'enfant **hérite d'une copie de la table des fd** du parent. Les deux copies pointent vers les mêmes fichiers ouverts. C'est la base des pipes et des redirections.
4. Le parent doit attendre ses enfants (`wait`/`waitpid`). Sinon ils restent zombies. `waitpid` rend un status brut qu'on décode avec `WIFEXITED`/`WEXITSTATUS` ou `WIFSIGNALED`/`WTERMSIG` [man wait(2)].
5. Dans un pipeline, toutes les commandes tournent **en même temps**, chacune dans son process. Le shell attend la fin de toutes les commandes [man bash(1) Pipelines].

**Man pages** : `fork(2)`, `wait(2)` (couvre `waitpid`), `wait4(2)`, `exit(3)`, `_exit(2)`, `credentials(7)`.

**Expériences**
1. `echo $$ $BASHPID; ( echo $$ $BASHPID )` affiche deux lignes, par exemple `7 7` puis `7 8`. `$$` garde la valeur du shell principal, alors que `$BASHPID` montre que la parenthèse tourne dans un autre process. [testé]
2. `cd /tmp | true; pwd` n'affiche pas `/tmp` (le `cd` a eu lieu dans un enfant). Même chose avec `export Z=1 | true; echo "[$Z]"`, qui affiche `[]`. [testé]
3. `TIMEFORMAT=%R; time (sleep 1 | sleep 1)` affiche environ `1.0` et non `2.0` : les commandes du pipeline tournent en parallèle. [testé]
4. Dans un terminal : `sleep 100 &` puis `ps -o pid,ppid,stat,cmd`. Le `sleep` a pour PPID le PID de ton bash. [certain, sortie exacte non testée]

**Atelier interactif** : « L'arbre des process ». L'étudiant tape une ligne (`ls | wc`, `cd /tmp`, `(cd /tmp) ; pwd`). Le simulateur dessine le shell parent et les enfants créés, avec une copie de la mémoire (le cwd, une variable) dans chaque bulle. L'étudiant prédit d'abord le résultat de `pwd` ou `echo $Z`, puis on anime : la modification reste dans la bulle de l'enfant et disparaît quand il meurt.

**Quiz**
1. *Après `fork`, l'enfant modifie une variable globale. Le parent voit-il la nouvelle valeur ?* **Non.** L'enfant a une copie de l'espace mémoire, rien n'est partagé.
2. *Pourquoi `cd` doit-il être exécuté dans le process du shell et pas dans un enfant ?* Parce que le répertoire courant est un attribut **du process**. Changé dans un enfant, il disparaît quand l'enfant se termine.
3. *Que devient un enfant terminé que le parent n'a jamais attendu ?* Un **zombie** : son entrée reste dans la table des process jusqu'à ce que le parent appelle `wait`/`waitpid`.
4. *Dans `sleep 1 | sleep 1`, combien de temps attend-on à peu près ?* **1 seconde**, car les deux commandes tournent en même temps.

**Ressources** : R9 (OSTEP), R11 (codequoi processus), R18 (`fork(2)`, `wait(2)`), R21 (CodeVault).

---

### Concept 2 : execve et la recherche dans le PATH

**À comprendre**
1. `execve(2)` **remplace** le programme du process courant. Si l'appel réussit, il ne revient jamais. Les fd ouverts restent ouverts (sauf `O_CLOEXEC`) [man execve(2)].
2. `execve` ne cherche rien dans le `PATH` : il lui faut un chemin. C'est le shell qui parcourt les répertoires de `PATH` **de gauche à droite** et prend le premier fichier exécutable trouvé. Si le nom contient un `/`, il n'y a pas de recherche [man bash(1) COMMAND EXECUTION ; POSIX 2.9.1.4].
3. `execve` reçoit trois choses : le chemin, `argv` (avec `argv[0]`) et l'environnement (`envp`). L'environnement d'un programme lancé, c'est **ce qu'on lui passe**, rien de plus [man environ(7)].
4. Les codes d'échec ont un sens : commande introuvable = **127**, trouvée mais non exécutable = **126** [man bash(1) EXIT STATUS].
5. Un builtin n'est pas un fichier : `echo` existe à la fois comme builtin et comme `/usr/bin/echo`, et c'est le builtin qui a la priorité.

**Man pages** : `execve(2)`, `exec(3)`, `access(2)`, `stat(2)`, `environ(7)`.

**Expériences**
1. `type -a echo; type cd` affiche `echo is a shell builtin`, `echo is /usr/bin/echo`, `echo is /bin/echo`, puis `cd is a shell builtin`. [testé]
2. `PATH=/nope:/bin; command -v ls` affiche `/bin/ls` : le répertoire inexistant est simplement sauté. [testé]
3. `unset PATH; ls; echo $?` affiche `ls: No such file or directory` puis `127`. Ensuite, `/bin/ls` marche toujours (chemin absolu). [testé]
4. `nosuchcmd; echo $?` donne `command not found`, 127. `touch f; chmod -x f; ./f; echo $?` donne `Permission denied`, 126. `mkdir d; ./d` donne `Is a directory`, 126. [testé]
5. `a=1; bash -c 'echo [$a]'; export a; bash -c 'echo [$a]'` affiche `[]` puis `[1]` : seule une variable **exportée** passe dans l'environnement de l'enfant. [testé]

**Atelier interactif** : « Le détective du PATH ». On donne un `PATH` modifiable (`/usr/local/bin:/usr/bin:/bin`) et un faux système de fichiers où certains fichiers sont exécutables et d'autres non. L'étudiant tape un nom de commande et prédit le fichier choisi (ou 126/127). Le simulateur montre ensuite le parcours répertoire par répertoire. Variantes : un `PATH` vide, un nom qui contient `/`, un répertoire qui porte le nom de la commande.

**Quiz**
1. *`execve` réussit. Que se passe-t-il pour le code situé juste après l'appel ?* Il **ne s'exécute jamais** : le programme du process a été remplacé.
2. *`PATH=/a:/b`, et `ls` existe dans les deux. Lequel est lancé ?* `/a/ls`, car le parcours se fait de gauche à droite.
3. *`./script` sans droit d'exécution : quel status ?* **126** (trouvé mais non exécutable).
4. *Pourquoi une variable non exportée n'apparaît-elle pas dans `env` lancé par le shell ?* Parce que `env` est un programme qui ne voit que l'environnement transmis par `execve`.

**Ressources** : R18 (`execve(2)`, `environ(7)`, `access(2)`), R7 (POSIX 2.9.1.4), R3 (bash(1) COMMAND EXECUTION), R9.

---

### Concept 3 : File descriptors et pipes

**À comprendre**
1. Un file descriptor est un petit entier, un index dans la **table des fd du process**. 0 = stdin, 1 = stdout, 2 = stderr. `open` renvoie le plus petit numéro libre [man open(2)].
2. `pipe(2)` crée deux fd : un bout lecture, un bout écriture. Les données sont mises en tampon par le noyau et lues dans l'ordre où elles ont été écrites [man pipe(7)].
3. **EOF sur un pipe** : `read` renvoie 0 seulement quand **tous** les fd qui pointent vers le bout écriture sont fermés, dans tous les process. Un seul bout oublié ouvert suffit pour qu'un `cat` ou un `wc` attende indéfiniment [man pipe(7)].
4. Écrire dans un pipe qui n'a plus de lecteur provoque **SIGPIPE** (et l'erreur `EPIPE`). C'est ainsi que `yes | head -2` s'arrête [man pipe(7)].
5. Le parent qui crée les pipes doit aussi fermer ses propres copies. Les fd non fermés sont des **fd leaks**, que les testers mesurent avec valgrind `--track-fds`.

**Man pages** : `pipe(2)`, `pipe(7)`, `open(2)`, `close(2)`, `dup(2)`.

**Expériences**
1. `ls -l /proc/self/fd` montre les fd de `ls` lui-même : 0, 1, 2 (et 3, le répertoire que `ls` est en train de lire). Dans un terminal, 0 à 2 pointent vers `/dev/pts/N`. [testé dans un conteneur : la liste ; l'affichage `/dev/pts/N` dans un vrai terminal est certain]
2. `ls -l /proc/self/fd | cat` : cette fois le fd **1 pointe vers `pipe:[...]`**. `echo hi | ls -l /proc/self/fd/0` : le fd 0 pointe vers `pipe:[...]`. [testé]
3. `yes | head -2` affiche `y` deux fois puis s'arrête, alors que `yes` est une boucle infinie. Il meurt de SIGPIPE. [testé]
4. `cat | cat | ls` (dans un terminal) : `ls` affiche tout de suite, puis il faut deux Entrée. `echo ${PIPESTATUS[@]}` affiche ensuite `141 141 0`. [testé]

**Atelier interactif** : « Plomberie ». On voit une table des fd par process (des cases 0, 1, 2, 3…) et des « tuyaux » entre elles. L'étudiant clique pour créer un pipe, forker, fermer un fd. Le simulateur montre en direct le **compteur de bouts écriture ouverts** du pipe et indique si le lecteur recevra EOF ou restera bloqué. Le défi : brancher `ls | wc -l` sans aucun fd en trop, puis la même chose avec trois commandes.

**Quiz**
1. *`wc -l` lit un pipe et ne se termine jamais alors que la commande d'avant a fini. Cause la plus probable ?* Un fd du bout **écriture** est resté ouvert quelque part (dans le parent ou dans `wc` lui-même), donc pas d'EOF.
2. *Que reçoit un process qui écrit dans un pipe sans lecteur ?* **SIGPIPE** (status 141 = 128+13 s'il en meurt).
3. *Pourquoi `cat | cat | ls` demande-t-il deux Entrée ?* `ls` n'a pas besoin de stdin et se termine tout de suite. Chaque Entrée réveille un `cat`, qui écrit dans un pipe dont le lecteur est mort et meurt de SIGPIPE. Le shell attend les trois process.
4. *`open` renvoie 3 alors que 0, 1 et 2 sont ouverts. Que renverra-t-il si on ferme 0 avant ?* **0**, le plus petit numéro libre.

**Ressources** : R12 (codequoi pipe), R13 (codequoi fd), R18 (`pipe(7)`), R9, R21.

---

### Concept 4 : Redirections et dup2

**À comprendre**
1. Une redirection, c'est « ouvrir un fichier, puis faire pointer le fd 0 ou 1 vers ce fichier » **avant** d'exécuter la commande. `dup2(old, new)` fait de `new` une copie de `old` (en fermant `new` d'abord s'il était ouvert) [man dup(2)].
2. `>` ouvre avec troncature (`O_TRUNC`), `>>` en ajout (`O_APPEND`), et les deux créent le fichier s'il n'existe pas (`O_CREAT`). `<` ouvre en lecture et échoue si le fichier n'existe pas [man open(2)].
3. Les redirections sont traitées **de gauche à droite**. La dernière gagne, mais les précédentes ont déjà été ouvertes, donc les fichiers ont été créés ou tronqués [man bash(1) REDIRECTION].
4. Le pipe est branché **avant** les redirections de la commande. Dans `cmd > f | cat`, c'est donc `f` qui reçoit la sortie et `cat` ne reçoit rien [man bash(1) Pipelines].
5. Un builtin redirigé qui tourne dans le shell lui-même (par exemple `cd > out`, `echo hi > f` sans pipe) modifie les fd **du shell**. Il faut donc pouvoir les remettre en place ensuite (cas cité par le tester LeaYeh).
6. Si une redirection échoue, la commande ne s'exécute pas et le status est supérieur à 0 [man bash(1) EXIT STATUS].

**Man pages** : `dup(2)` (couvre `dup2`), `open(2)`, `close(2)`, `unlink(2)`.

**Expériences**
1. `echo hello > a > b; cat a; echo ---; cat b` : `a` est vide, `b` contient `hello`. [testé]
2. `echo un > f1; echo deux >> f1; cat f1; echo trois > f1; cat f1` affiche `un`, `deux`, puis seulement `trois`. [testé]
3. `cat < nofile > out; echo $?; ls out` : erreur `nofile`, `1`, puis `ls: cannot access 'out'` (jamais créé). [testé]
4. `echo x > f2 | cat; cat f2` : le premier `cat` n'affiche rien, `f2` contient `x`. [testé]
5. `> vide; ls -l vide` : un fichier de 0 octet est créé sans aucune commande. [testé]
6. `< /etc/hostname cat` : une redirection peut se placer **avant** la commande. [testé]

**Atelier interactif** : « Table des fd pas à pas ». L'étudiant tape une ligne de redirections (`cat < a > b >> c`). Le simulateur montre la table des fd du futur enfant et applique chaque redirection une par une, de gauche à droite, avec l'état des fichiers (créé, tronqué, ajouté). Mode défi : prédire le contenu final de chaque fichier avant de lancer l'animation. Option : un fichier sans droits, pour voir à quel moment tout s'arrête.

**Quiz**
1. *`echo a > x > y` : que contient `x` ?* **Rien.** Il a été créé ou tronqué, mais la sortie est allée dans `y`.
2. *`cat < absent > out` : `out` existe-t-il après ?* **Non**, la première redirection a échoué et on s'est arrêté là.
3. *Différence entre `>` et `>>` au niveau de `open` ?* `O_TRUNC` contre `O_APPEND`.
4. *Pourquoi faut-il restaurer stdout après `echo hi > f` exécuté comme builtin dans le shell ?* Sinon le prompt et toutes les commandes suivantes écrivent dans `f`, et le fd sauvegardé fuit.

**Ressources** : R13, R18 (`dup(2)`, `open(2)`), R3 (bash(1) REDIRECTION), R7 (POSIX 2.7), R9 (exemple `wc > newfile.txt`).

---

### Concept 5 : Heredoc

**À comprendre**
1. `<< DELIM` lit des lignes jusqu'à une ligne qui contient **exactement** le delimiter. Tout ce qui a été lu devient le stdin de la commande [man bash(1) Here Documents ; sujet].
2. Si une partie du delimiter est quotée (`'EOF'`, `"EOF"`, `E"O"F`), le delimiter est le mot sans ses quotes et les lignes **ne sont pas expandées**. Sinon, `$VAR` est expandé dans les lignes [man bash(1)].
3. Tous les heredocs d'une ligne sont **lus avant l'exécution**, y compris dans un pipeline. Quand une commande en a plusieurs, c'est le dernier qui devient son stdin.
4. Le heredoc n'a pas à apparaître dans l'history [sujet].
5. Pendant la lecture : ctrl-C annule toute la ligne de commande (status 130). ctrl-D termine la lecture avec un warning, et la commande s'exécute quand même [testé].
6. Choix de conception à faire seul : où stocker le contenu (fichier temporaire supprimé avec `unlink`, ou pipe) et ce que ça implique pour un très gros heredoc. Un pipe a une capacité limitée [man pipe(7)].

**Man pages** : `pipe(7)` (section « Pipe capacity »), `unlink(2)`, `open(2)`, `readline(3)`.

**Expériences**
1. `cat <<EOF` puis `$HOME`, puis `EOF` affiche le chemin du home. Avec `cat <<'EOF'`, la même saisie affiche `$HOME` tel quel. [testé]
2. `cat <<"E"F` puis `x $HOME`, puis `EF` affiche `x $HOME` : le delimiter est `EF` et le texte n'est pas expandé. [testé]
3. `cat <<a <<b` puis `un`, `a`, `deux`, `b` : seul `deux` s'affiche (le dernier heredoc gagne), mais il faut quand même taper les deux. [testé]
4. `cat <<EOF`, taper `line1`, puis ctrl-C : retour au prompt sans rien afficher, et `echo $?` donne `130`. Recommencer avec ctrl-D : `bash: warning: here-document at line 1 delimited by end-of-file (wanted `EOF')`, puis `line1` s'affiche et `$?` vaut `0`. [testé]
5. `echo a | cat << EOF` puis `from heredoc`, puis `EOF` : seul `from heredoc` s'affiche. La redirection du heredoc l'emporte sur le pipe. [testé]

**Atelier interactif** : « Le guichet heredoc ». L'étudiant écrit une commande avec un ou plusieurs heredocs. Le simulateur ouvre une fenêtre de saisie `> ` pour chacun, dans l'ordre, et surligne en direct ce qui sera expandé selon que le delimiter est quoté ou non. Des boutons « ctrl-C » et « ctrl-D » montrent les deux issues (annulation avec status 130, ou warning puis exécution).

**Quiz**
1. *`cat << 'X'` puis une ligne `$USER` : que s'affiche-t-il ?* `$USER` littéral, car le delimiter est quoté.
2. *`cat <<a <<b` : quel heredoc devient le stdin de `cat` ?* **Le dernier** (`b`). Les deux sont lus quand même.
3. *ctrl-D au milieu d'un heredoc : la commande s'exécute-t-elle ?* **Oui**, avec un warning et le texte lu jusque-là.
4. *Une ligne `EOF ` (avec un espace à la fin) termine-t-elle un heredoc dont le delimiter est `EOF` ?* **Non** : la ligne doit contenir exactement le delimiter (« with no trailing blanks », bash(1)).

**Ressources** : R3 (bash(1) Here Documents), R7 (POSIX 2.7.4), R18 (`pipe(7)`, `unlink(2)`).

---

### Concept 6 : Signals et le terminal

**À comprendre**
1. ctrl-C et ctrl-\ ne sont pas des caractères que le programme lit : le **driver du terminal** les transforme en SIGINT et SIGQUIT envoyés au **foreground process group**. ctrl-D n'est pas un signal : c'est la fin de fichier sur une lecture, et readline renvoie alors « pas de ligne » [man termios(3), sections ISIG, VINTR, VQUIT, VEOF].
2. Bash interactif « catches and handles SIGINT » et « ignores SIGQUIT ». Les commandes qu'il lance repartent avec les réglages par défaut, c'est pourquoi `cat` meurt sur ctrl-\ alors que le shell ne bouge pas [man bash(1) SIGNALS].
3. Un handler s'exécute n'importe quand, au milieu de n'importe quelle instruction. Il ne doit appeler que des fonctions **async-signal-safe** (`write` l'est, `printf` et `malloc` ne le sont pas) et ne doit toucher qu'une variable de type `volatile sig_atomic_t`. C'est la raison de la règle du sujet sur la variable globale unique [man signal-safety(7) ; sujet].
4. Readline installe ses propres handlers par défaut (`rl_catch_signals` vaut 1). Les fonctions autorisées `rl_on_new_line`, `rl_replace_line` et `rl_redisplay` servent à redessiner proprement la ligne [readline manual].
5. Le comportement attendu dépend du **contexte** : sur le prompt, pendant une commande, ou pendant un heredoc. Les trois cas ne réagissent pas pareil.

**Man pages** : `signal(7)`, `sigaction(2)`, `signal-safety(7)`, `kill(2)`, `termios(3)`, `tcsetattr(3)`, `isatty(3)`, `readline(3)`.

**Tableau de référence (bash 5.2 interactif)** [testé] :

| Contexte | ctrl-C | ctrl-\ | ctrl-D |
|---|---|---|---|
| Prompt vide | nouvelle ligne et prompt, `$?` = 130 | rien, `$?` inchangé | affiche `exit` et quitte |
| Texte déjà tapé | `^C`, nouveau prompt, buffer vidé, `$?` = 130 | rien | rien (bip) |
| `cat` qui attend | `^C`, `cat` meurt, `$?` = 130 | `^\Quit`, `$?` = 131 | EOF : `cat` se termine normalement, `$?` = 0 |
| Heredoc en cours | annule la ligne, `$?` = 130 | rien, la saisie continue | warning, puis exécution |

**Expériences**
1. `sleep 5`, ctrl-C, puis `echo $?` affiche `130`. [testé]
2. `cat`, ctrl-\, puis `echo $?` : `^\Quit` et `131`. Selon `ulimit -c`, bash peut ajouter `(core dumped)` [à vérifier sur la machine de l'étudiant].
3. `sh -c 'kill -QUIT $$'; echo $?` donne `Quit` et 131 ; `sh -c 'kill -INT $$'; echo $?` donne 130 ; `sh -c 'kill -KILL $$'; echo $?` donne `Killed` et 137. [testé]
4. `stty -a | grep -o 'intr = [^;]*\|quit = [^;]*\|eof = [^;]*'` affiche `intr = ^C`, `quit = ^\`, `eof = ^D` : ce sont des réglages du terminal, pas du shell. [testé]

**Atelier interactif** : « Qui reçoit le signal ? ». On voit un terminal, le shell et ses enfants rangés dans des process groups. L'étudiant choisit un contexte (prompt, `cat` en cours, `cat | cat`, heredoc) et appuie sur ctrl-C, ctrl-\ ou ctrl-D. Le simulateur anime le trajet : le driver du terminal envoie le signal à tout le foreground process group, chaque process réagit selon son réglage (défaut, ignoré, handler), puis le `$?` final s'affiche. Mode quiz : prédire `$?` avant l'animation.

**Quiz**
1. *ctrl-D est-il un signal ?* **Non.** C'est l'indication de fin de fichier sur l'entrée, que readline remonte comme « pas de ligne ».
2. *Pourquoi ne pas appeler `printf` dans un signal handler ?* `printf` n'est pas async-signal-safe : s'il interrompt un autre `printf` ou un `malloc`, l'état interne peut être corrompu.
3. *Après ctrl-C sur un prompt vide, que vaut `$?` dans bash ?* **130.**
4. *Pourquoi le sujet limite-t-il la variable globale au seul numéro de signal ?* Pour que le handler reste minimal et ne touche jamais aux structures du programme : le reste du travail se fait dans le flux normal.

**Ressources** : R14 (codequoi signaux), R10 (CMU), R17 (readline), R18 (`signal(7)`, `signal-safety(7)`, `termios(3)`), R3 (bash(1) SIGNALS).

---

### Concept 7 : Parsing (lexer, quotes, syntax errors et expansion)

**À comprendre**
1. Bash traite une ligne en étapes : découpage en **tokens** (mots et operators `|`, `<`, `>`, `<<`, `>>`), parsing en commandes, **expansions**, redirections, exécution [GNU Bash Manual, Shell Operation]. Le sujet demande les mêmes étapes, avec un jeu réduit.
2. Les quotes s'appliquent **caractère par caractère** dans un même mot : `"a"b'c'"d"` donne un seul mot, `abcd`. `'...'` protège tout. `"..."` protège tout sauf `$` [sujet ; Quoting]. La quote la plus externe décide : dans `"'$USER'"`, les single quotes sont du texte ordinaire.
3. Ordre des expansions dans bash : … parameter expansion, **word splitting**, pathname expansion (wildcards), **quote removal** [man bash(1) EXPANSION]. Le résultat d'une expansion non quotée est découpé en mots (`$X` avec `X="a   b"` donne deux mots). Entre double quotes, il reste un seul mot.
4. Une variable inexistante s'expand en **chaîne vide**. Un mot qui devient entièrement vide après une expansion non quotée disparaît, alors qu'un `""` explicite reste un argument vide.
5. Une erreur de syntaxe (operator en tête, operator sans mot derrière, pipe vide) empêche **toute** la ligne de s'exécuter. Le status vaut 2 dans bash.
6. Penser le parsing comme une grammaire (POSIX 2.10) plutôt que comme une suite de cas particuliers : c'est le meilleur garde-fou contre la combinatoire des testers « parsing hell » [déduit].

**Man pages / lectures** : `bash(1)` sections QUOTING, EXPANSION ; POSIX 2.3 Token Recognition et 2.10 Shell Grammar.

**Expériences**
1. `echo "a" "b"c'd' e` affiche `a bcd e` ; `echo "a"b'c'"d" | wc -c` affiche `5` (un mot de 4 lettres plus le retour à la ligne). [testé]
2. `export X="a   b"; echo $X; echo "$X"` affiche `a b` puis `a   b`. [testé]
3. `export X="ls -l"; $X /etc/hostname` lance vraiment `ls -l` : le word splitting a lieu après l'expansion. [testé]
4. `echo $NOPE_UNSET end` affiche `end`. `$NOPE_UNSET` seul donne status 0 sans erreur, alors que `""` seul donne `: command not found`, 127. [testé]
5. `| ls`, `echo hi >`, `ls |` : `syntax error near unexpected token ...`, puis `echo $?` donne `2`. [testé]
6. `echo $`, `echo "$"`, `echo '$USER'`, `echo "'$USER'"`, `echo '"$USER"'`, `echo "$USER"'$USER'` affichent `$`, `$`, `$USER`, `'alice'`, `"$USER"`, `alice$USER` (avec USER=alice). [testé]

**Atelier interactif** : « Le découpeur ». L'étudiant tape une ligne. Le simulateur colore chaque caractère selon son état (hors quotes, dans `'`, dans `"`), montre les tokens produits, puis les étapes une par une : expansion, word splitting, quote removal. On termine sur l'`argv` final, présenté comme une liste de cases. Mode défi : on donne un `argv` cible et l'étudiant doit écrire une ligne qui le produit.

**Quiz**
1. *Combien d'arguments `echo` reçoit-il pour `echo "a b"c 'd'` ?* **Deux** : `a bc` et `d`.
2. *Que produit `echo '$HOME'` ?* `$HOME`, car les single quotes protègent le `$`.
3. *`X="1 2 3"`. Combien d'arguments pour `printf '%s\n' $X` ? Et pour `"$X"` ?* **3**, puis **1**.
4. *`echo hi |` : quelle partie s'exécute ?* **Aucune** : c'est une erreur de syntaxe et le status vaut 2.

**Ressources** : R4 (Shell Operation), R5 (Quoting), R6 (Expansions), R7 (POSIX 2.3, 2.6, 2.10), R8 (AOSA bash, Parsing et Word Expansions), R3.

---

### Concept 8 : Builtins et l'environnement

**À comprendre**
1. Certains builtins **doivent** tourner dans le process du shell parce qu'ils modifient son état : `cd` (cwd), `export` et `unset` (variables), `exit` (fin du shell). `echo`, `pwd` et `env` pourraient tourner ailleurs. Dans un pipeline, tout builtin tourne dans un enfant [man bash(1) Pipelines].
2. L'environnement est une liste de chaînes `NOM=valeur` passée à chaque `execve`. `export` marque une variable pour qu'elle soit transmise. Une variable exportée **sans valeur** apparaît dans `export`, pas dans `env` [testé].
3. Un nom de variable valide commence par une lettre ou `_`, puis contient des lettres, chiffres et `_` (POSIX, « Name »). Sinon `export` répond `not a valid identifier`, status 1.
4. `echo -n` : bash accepte `-n` répété et `-nnn`, mais pas `-nX` [testé]. Le sujet ne demande que `-n` : à toi de décider jusqu'où imiter.
5. `exit [n]` : le status est `n` modulo 256. Un argument non numérique quitte avec 2. Trop d'arguments n'entraîne **pas** de sortie en mode interactif [testé].
6. `cd` doit mettre à jour `PWD` et `OLDPWD` (bash le fait) ; `pwd` utilise le vrai répertoire courant (`getcwd`) et ne dépend pas de `$PWD` [déduit de l'expérience 5].

**Man pages** : `chdir(2)`, `getcwd(3)`, `environ(7)`, `getenv(3)` ; `bash(1)` SHELL BUILTIN COMMANDS.

**Expériences**
1. `export A=1 B; export | grep -E " (A|B)(=|$)"` affiche `declare -x A="1"` et `declare -x B`. `env | grep -c "^B"` affiche `0`. `export C=; env | grep "^C"` affiche `C=`. [testé]
2. `export | head -3` : la liste est triée par nom. [testé]
3. `export 1A=x; echo $?` donne `not a valid identifier` puis `1`. [testé]
4. `echo -n -n -nnn hello; echo` affiche `hello` sans retour à la ligne en trop ; `echo -nX hello` affiche `-nX hello`. [testé]
5. `unset PWD; pwd` affiche toujours le bon répertoire. `unset HOME; cd` donne `cd: HOME not set`. `cd a b` donne `too many arguments`. `cd ""` ne fait rien et renvoie 0. [testé]
6. Dans un terminal : `exit 1 2` (affiche `exit` puis `too many arguments`, le shell reste ouvert), puis `exit abc` (quitte), puis `bash -c 'exit 300'; echo $?` qui affiche `44`. [testé]

**Atelier interactif** : « Deux tables ». Le simulateur affiche côte à côte la table des variables du shell (avec un drapeau « exporté ») et l'environnement qu'un enfant recevrait. L'étudiant tape `export`, `unset`, `A=1` (hors sujet mais instructif), `export B`, et voit ce qui change dans chaque table. Un second onglet est consacré à `exit` : on choisit des arguments (`42`, `-1`, `abc`, `1 2`, `+5`) et on prédit le status et le fait que le shell quitte ou non.

**Quiz**
1. *`export B` sans valeur : `B` apparaît-il dans `env` ?* **Non**, seulement dans `export`.
2. *`exit 256` : quel status ?* **0** (modulo 256).
3. *Pourquoi `cd /tmp | cat` ne change-t-il pas ton répertoire ?* Dans un pipeline, le builtin tourne dans un enfant.
4. *`export TE-ST=1` : valide ?* **Non**, `-` n'est pas autorisé dans un nom : `not a valid identifier`.

**Ressources** : R3 (bash(1) SHELL BUILTIN COMMANDS), R18 (`chdir(2)`, `getcwd(3)`, `environ(7)`), R22 (fichiers `1_builtins_*.sh` du tester LeaYeh).

---

### Concept 9 : Exit status

**À comprendre**
1. Un status de sortie va de 0 à 255. 0 signifie succès, tout le reste est un échec [man bash(1) EXIT STATUS].
2. Les valeurs spéciales : **127** = commande introuvable, **126** = trouvée mais non exécutable, **128+N** = tuée par le signal N, **2** = mauvais usage d'un builtin ou erreur de syntaxe, **1** (ou plus) = erreur d'expansion ou de redirection [man bash(1) EXIT STATUS].
3. Le status d'un pipeline est celui de la **dernière** commande (hors `pipefail`, qui n'est pas au sujet) [man bash(1) Pipelines].
4. `$?` vaut le status du dernier **foreground pipeline** [sujet]. Il faut donc le mettre à jour aussi après un builtin, une erreur de syntaxe ou un ctrl-C sur le prompt.
5. Le status brut que renvoie `waitpid` n'est pas directement le `$?` : il faut le décoder (sortie normale ou signal) [man wait(2)].

**Man pages** : `wait(2)` (macros `WIFEXITED`, `WEXITSTATUS`, `WIFSIGNALED`, `WTERMSIG`), `signal(7)` (numéros des signaux), `bash(1)` EXIT STATUS.

**Expériences**
1. `ls /nonexistent; echo $?` donne `2` (le code propre à `ls`). `nosuchcmd; echo $?` donne `127`. [testé]
2. `false | true; echo $?` donne `0` ; `true | false; echo $?` donne `1` ; `nosuchcmd | echo hi; echo $?` affiche `hi` puis `0`. [testé]
3. `/bin/ls filethatdoesntexist` puis `expr $? + $?` (le test de la fiche) affiche `4`, car `ls` renvoie 2 sous Linux et `2 + 2 = 4`. [testé]
4. `sh -c 'kill -SEGV $$'; echo $?` donne `Segmentation fault` puis `139`. [testé]

**Atelier interactif** : « Le décodeur de status ». Le simulateur affiche un status brut de `waitpid` sous forme de bits. L'étudiant choisit un scénario (exit 3, tué par SIGINT, tué par SIGQUIT, commande introuvable) et doit prédire le `$?`. L'animation montre quels bits encodent quoi, puis la règle 128+N. Un second mode propose une ligne de pipeline, où l'étudiant indique quelle commande détermine `$?`.

**Quiz**
1. *Une commande tuée par SIGINT : `$?` ?* **130** (128+2).
2. *`false | true` : `$?` ?* **0**, celui de la dernière commande.
3. *Que vaut `$?` juste après `| ls` ?* **2** (erreur de syntaxe).
4. *Le fichier existe mais n'est pas exécutable : 126 ou 127 ?* **126.**

**Ressources** : R3 (bash(1) EXIT STATUS), R11 (codequoi, macros W*), R18 (`wait(2)`), R2 (section « Return value »).

---

### Concept 10 : Bonus (&&, ||, parenthèses et wildcard *)

**À comprendre**
1. `a && b` lance `b` seulement si `a` réussit (status 0). `a || b` lance `b` seulement si `a` échoue. Les deux ont la **même priorité** et s'évaluent de gauche à droite. `|` lie plus fort que `&&` et `||` [man bash(1) Lists].
2. Les parenthèses groupent et créent un **subshell** : un `cd` à l'intérieur ne touche pas le shell parent, et le status du groupe est celui de sa dernière commande.
3. Le wildcard `*` (bonus : current working directory seulement) est remplacé par les noms de fichiers qui correspondent, **triés**. S'il n'y a aucune correspondance, le mot reste tel quel. Les fichiers cachés (commençant par `.`) ne sont pas inclus sauf si le motif commence par `.` [man bash(1) Pathname Expansion ; man glob(7)].
4. Un `*` entre quotes n'est pas un wildcard.
5. Le bonus n'est évalué que si la partie obligatoire est parfaite [sujet].

**Man pages** : `glob(7)`, `opendir(3)`, `readdir(3)`, `bash(1)` (Lists, Pathname Expansion, Compound Commands).

**Expériences**
1. `echo a && echo b || echo c` affiche `a`, `b`. `false && echo b || echo c` affiche `c`. [testé]
2. `(exit 3) || echo "got $?"` affiche `got 3`. [testé]
3. `cd /etc; echo host*` affiche `host.conf hostname hosts` ; `echo zzz*` affiche `zzz*` ; `echo "host*"` affiche `host*`. [testé]
4. `cd /etc; echo .*` : en bash 5.2, `.` et `..` ne sont **pas** listés (option `globskipdots`). Ils l'étaient dans les versions plus anciennes. [testé en 5.2 ; documenté dans bash(1) 5.3]
5. `(cd /tmp); pwd` : le répertoire courant n'a pas changé. [certain]

**Atelier interactif** : « L'arbre logique ». L'étudiant tape une ligne avec `&&`, `||`, `|` et des parenthèses. Le simulateur construit l'arbre de syntaxe, puis l'exécute nœud par nœud avec des statuses choisis par l'étudiant (chaque commande réussit ou échoue). On voit alors quelles branches sont sautées. Second onglet : un faux répertoire où l'étudiant écrit des motifs (`*.c`, `a*b`, `*`, `.*`) et voit la liste triée, ou le motif laissé tel quel.

**Quiz**
1. *`false || false && echo ok` : affiche-t-il `ok` ?* **Non.** Évaluation de gauche à droite : `false || false` échoue, donc le `&& echo ok` est sauté.
2. *`echo *.xyz` sans fichier correspondant ?* Affiche `*.xyz` littéralement.
3. *`(cd /tmp && pwd); pwd` : la seconde commande affiche-t-elle `/tmp` ?* **Non**, la parenthèse tourne dans un subshell.
4. *`echo "*"` ?* Affiche `*`, car le motif est quoté.

**Ressources** : R3 (bash(1) Lists, Pathname Expansion), R7 (POSIX 2.6.6, 2.9.3), R18 (`glob(7)`, `opendir(3)`, `readdir(3)`), R22 (fichiers `cmds/bonus/*` du tester LeaYeh).

---

## 5. Incertitudes et points à vérifier

1. **Version du sujet** : RÉSOLU, l'intra est en 10.0 (voir 1.0), fonctions et partie obligatoire identiques à la 7.1. Note d'origine : 7.1 est la plus récente trouvée publiquement (copie commitée en novembre 2023, confirmée par un tester mis à jour en 2026). Une version plus récente peut exister sur l'intra, surtout si le tronc commun a été remanié. **À vérifier sur l'intra avant publication**, en particulier la liste des fonctions autorisées et la règle sur la variable globale.
2. **Feuille de correction** : la copie wormav n'a ni date ni version. La fiche réelle sur l'intra peut différer, par exemple sur l'attendu de ctrl-C ou ctrl-\ pendant une commande bloquante, qu'elle ne précise pas.
3. **Version de bash de référence** : mes tests ont tourné en bash 5.2.21 (Ubuntu 24.04), le man consulté est en 5.3. Les postes 42 tournent souvent sous Ubuntu 22.04 (bash 5.1) [non vérifié]. Différences possibles sur `.*` (globskipdots, introduit en 5.2), sur certains messages d'erreur et sur le format de `export`. **Mise à jour (pages Comprendre, 2026-10-25)** : le banc des pages tourne en bash 5.1.16 (`bash --posix -c`, Ubuntu 22.04) ; les écarts réellement trouvés sont au point 11, les erreurs de cette carte au point 12.
4. **Comparaison interactif / `bash -c`** : certains comportements diffèrent (`exit 1 2`, quotes non fermées). Les testers comparent avec `bash --posix` en non-interactif : un étudiant peut donc être « KO » au tester tout en ayant raison face à un correcteur, ou l'inverse.
5. **`cd` sans argument, `cd -`, `~`** : hors sujet strict (« only a relative or absolute path »). La fiche ne les teste pas, mais beaucoup d'étudiants les implémentent. Il faut le dire clairement aux étudiants.
6. **`(core dumped)`** après ctrl-\ dépend de `ulimit -c` : non vérifié sur un poste 42.
7. **CodeVault** : seuls le titre et la chaîne de la playlist ont été vérifiés, pas le contenu des vidéos. Certaines vidéos peuvent montrer du code proche de pipex : à visionner avant de la recommander.
8. **Pages du GNU Bash Manual** autres que Shell-Operation, Quoting, Single/Double Quotes, Shell-Expansions et Shell-Parameter-Expansion : gnu.org ne répondait plus pendant la recherche. Les sections équivalentes sont citées via `bash(1)` sur man7. Les liens html_node pour Redirections, Exit Status, Signals et Pipelines n'ont **pas** été ouverts, donc ne sont pas cités.
9. **Medium et Reddit** : les articles Medium étaient bloqués (403) et aucun fil Reddit pertinent n'a été trouvé par la recherche. Les « pièges récurrents » s'appuient donc sur la fiche, les README et fichiers de tests des testers, et mes propres tests, pas sur des témoignages d'étudiants.
10. **Règle « 0 si leak »** : le sujet tolère les leaks de readline, mais la manière dont les correcteurs filtrent valgrind (fichier de suppression) varie. Les testers ont leurs propres filtres [non vérifié].
11. **Écarts bash 5.2 (carte) / bash 5.1 (banc des pages)**, et ce que dit la page :
    - **`.*`** : en 5.1, `echo .*` liste `.` et `..` (pas de `globskipdots`, introduit en 5.2). Page bonus : montre la sortie 5.1 (`. .. .env`), dit que bash 5.2+ ne rend que `.env` et que macOS (bash 3.2) liste aussi `.` et `..` ; la `verif` accepte les deux.
    - **Préfixe des erreurs en `bash -c`** : pas d'écart entre 5.1.16 et 5.2.21. Une erreur d'exécution (`exit: too many arguments`, `command not found`) s'écrit `bash: line 1: …` (warning heredoc : `bash: line 2:`) ; seule une erreur de syntaxe s'écrit `bash: -c: line N: …`. Le bash 3.2 de macOS écrit `bash: line 0:`. 5.3 non testée. En stdin (`bash --posix` du tester de LeaYeh), le préfixe est `bash: line N:` et le tester le retire. Toutes les pages montrent la forme interactive `bash: …`, le signalent quand c'est utile (builtins `exit-trop-c`, parsing, exit-status) et leurs `verif` ne dépendent pas du préfixe.
    - **Format de `export`** sans argument : `export A="1"` avec `--posix`, `declare -x A="1"` en bash normal (indépendant de la version). Page builtins : montre `declare -x`, signale la forme posix ; la `verif` accepte les deux.
    - **`type`** en `--posix` : `export`, `unset`, `exit` sont des « special shell builtin ». Page vue d'ensemble : montre la sortie normale, la `verif` accepte les deux.
    - **`unset 1A`** : en 5.1, status 0 et aucun message (seul `unset -v 1A` répond `not a valid identifier`). Page builtins : n'en dit rien, garde la règle des noms pour `export`.
    - **Messages d'un child tué** (`Segmentation fault`, `Terminated`, `Quit`, `Killed`) : affichés en interactif seulement, jamais en `bash -c`. Pages signals et exit-status : le disent ; les `verif` rendent ces lignes optionnelles. macOS (bash 3.2) écrit `Quit: 3`.
    - **`(core dumped)`** : `ulimit -c` vaut 0 dans le conteneur, donc pas de `(core dumped)` (point 6 toujours ouvert pour le cluster).
    - **Locale** : le banc est en `POSIX` (majuscules d'abord dans le tri du glob), le cluster probablement en `en_US.UTF-8`. Page bonus : prédictions en minuscules seulement, l'encadré cite les deux ordres.
    - **`env -i bash -c env`** : `SHLVL=0` au banc (la carte, 2.3, ne donne pas la valeur) ; non affiché.
    - Aucun écart sur les expériences des concepts 1 à 5 et 9 (processes, execve, pipes, redirections, heredoc, exit status) : mêmes résultats en 5.1.
12. **Errata de cette carte** (trouvés au banc et en interactif pendant l'écriture des pages ; le texte des sections 2 et 4 n'a pas été réécrit) :
    - **`ls |`** (2.3 « Syntax errors », concept 7 expérience 5) ne donne **pas** `syntax error near unexpected token`. En `bash -c` : `syntax error: unexpected end of file`, status 2 ; en interactif : prompt de continuation `> `, et la ligne suivante complète le pipe. `| ls` et `echo hi >` donnent bien `near unexpected token`. Page parsing : exemples `echo hi >` et `ls | | wc`, encadré sur la continuation. Même erreur dans le **quiz n°4 du concept 7** (`echo hi |`) : pas défendable en interactif ; la page le reformule en `echo hi | | wc`.
    - **Quote non fermée en `bash -c`** (2.3) : le message est ``unexpected EOF while looking for matching `"'`` (backtick ouvrant, pas `'"'`), suivi de `syntax error: unexpected end of file`. Page parsing : l'étape `suite-c` montre et surligne les deux lignes (``unexpected EOF while looking for matching `"'`` puis `syntax error: unexpected end of file`).
    - **`sh -c 'kill -INT $$'; echo $?` → 130** (concept 6 expérience 3) : vrai en `bash -c` seulement. En interactif, bash voit le child mourir de SIGINT, fait comme si ctrl-C avait été tapé et abandonne le reste de la ligne : rien ne s'affiche, et le 130 n'apparaît qu'au `echo $?` suivant. Page signals : prend SIGQUIT → 131 pour l'exemple et fait de ce cas la prédiction `int-ligne` de l'onglet Essaie.
    - **`exit 1 2`** (2.3 et concept 8 expérience 6) : « en `bash -c`, le même cas termine le script » est imprécis. Bash abandonne **toute la ligne en cours** (même après `;`) : en interactif `exit 1 2; echo after` n'affiche pas `after` et rend le prompt avec `$?` = 1 ; en `bash -c` la ligne est toute la chaîne, donc bash se termine avec 1 ; en script ou par stdin, la ligne suivante s'exécute. Page builtins : « abandonne toute la ligne », montre `bash -c` dans Essaie.
    - **`pwd` et `$PWD`** (concept 8, point 6, marqué [déduit]) : confirmé au test. `cd /usr; PWD=/etc; pwd` affiche `/usr` (5.1, et 3.2 sous macOS) : bash ne lit pas la variable réassignée. Page builtins : le dit et propose `PWD=/etc; pwd`.
    - **`.*` en 5.1** (concept 10 expérience 4) : « ils l'étaient dans les versions plus anciennes » vaut pour la 5.1 du banc et probablement du cluster : `.` et `..` sont listés (voir point 11).
    - **`^C` sur un prompt vide** (concept 6) : la carte dit « nouvelle ligne et prompt » ; le terminal affiche aussi `^C` (echoctl). Page signals : montre `^C`.
