# minitalk : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les mécanismes, on fait expérimenter avec les **originaux** (`kill` du shell, `kill(2)`, `sigaction`, `signal`, `pause`, `sleep`, `usleep`, `od`, `wc`) et avec des signaux envoyés à des programmes qui **ne transmettent rien** : un compteur de signaux reçus, un programme qui s'envoie des signaux à lui-même, un programme qui affiche qui l'a signalé. On ne donne **jamais** la solution ni de code C qui résout une partie du sujet : pas de client ni de serveur, pas de programme qui fait correspondre SIGUSR1 et SIGUSR2 à des bits, pas de découpage d'un octet en bits écrit en C, pas de reconstruction d'octets ni de chaîne à partir de signaux, pas de protocole d'accusé de réception. Les bits se montrent avec `od` et l'arithmétique de bash sur des nombres qui n'ont rien à voir (des droits de fichier).
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet **v5.0** fourni par l'auteur (version de l'intra).
> - **[fiche]** : lu dans la copie publique de la feuille de correction (capture du 2022-12-23, voir 2.1).
> - **[man]** : lu dans une man page (manpages et manpages-dev **5.10**-1ubuntu1 d'Ubuntu 22.04, celles du banc), dans le standard C (brouillon **N1570**) ou un manuel officiel (lien en §3).
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous. Quand le résultat dépend de la plateforme, je précise laquelle (amd64, arm64, macOS).
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-11-07.
>
> **Banc de test** : trois plateformes, mêmes programmes (Annexe A).
> - **amd64** : image `horizon-docs-verif-libft:22.04-amd64` (Ubuntu 22.04, `build-essential valgrind libbsd-dev clang make binutils`), lancée avec `--platform linux/amd64` sur un Mac à puce Apple, donc **émulée par Rosetta**. `cc` = gcc **11.4.0**, glibc **2.35**, bash **5.1.16**, noyau de la VM Docker **6.12.69-linuxkit**. C'est la référence : le cluster est en Linux x86_64 [déduit, comme pour les cartes précédentes].
> - **arm64** : image `horizon-libft-verif:22.04`, même contenu, native **aarch64**. Sert à repérer ce qui dépend de l'architecture ou de l'émulation.
> - **macOS** : l'hôte, macOS **26.3.1** sur Mac à puce Apple, `cc` = **Apple clang 17.0.0**, `/bin/bash` 3.2.
>
> **Chaque expérience est écrite comme une vérification de page** : une seule commande, lancée par `docker run --rm --platform linux/amd64 horizon-docs-verif-libft:22.04-amd64 bash --posix -c '<commande>'`, programmes écrits par heredoc dans `"$(mktemp -d)"`, compilés en `-Wall -Wextra -Werror`. Durée mesurée au banc : 0,3 à 4,6 s, sauf l'expérience 15 (`usleep`, 8,9 s) ; toutes sous les 20 s du banc des pages [testé]. L'expérience 16 peut bloquer : elle n'est jamais une vérification (§5.A.15).
>
> **Ce qui est propre au banc, et ne doit jamais être donné comme une vérité du cluster** :
> - **Les PID** : dans un conteneur, le `bash` lancé est le **PID 1** et les programmes reçoivent des PID minuscules (13 à 17) ; `/proc/sys/kernel/pid_max` vaut **99999** dans la VM Docker [testé]. Toute sortie qui affiche un PID se vérifie par une expression régulière, jamais par une valeur.
> - **Le temps** : dans la VM Docker (amd64 **et** arm64), `usleep` ne dort **jamais moins d'environ 1 ms**, même `usleep(0)` ou `usleep(1)` ; sur l'hôte macOS, `usleep(100)` dure environ 156 µs [testé, expérience 15]. Les vitesses de transmission, les nombres de signaux perdus et toute durée sont des **ordres de grandeur du banc**, pas des valeurs à annoncer (§5.A.3).
> - **Rosetta et les fd** (carte libft §5.13) : sans objet ici, aucune expérience n'affiche de numéro de fd.
>
> Lancement type : `./run.sh amd64|arm64|both exp/NN-nom.sh` (Docker) et `./mac.sh exp/NN-nom.sh` sur l'hôte. Les man pages 5.10 ont été extraites des paquets `manpages` et `manpages-dev` 5.10-1ubuntu1 (`apt-get download` dans le conteneur amd64 ; l'image n'installe pas les pages), puis rendues avec `mandoc`.

---

## 1. Sujet

### 1.0 Version de l'intra : 5.0 (PDF fourni par l'auteur) [sujet]

Le PDF fait 11 pages. Titre « Minitalk », « Version: 5.0 ». Résumé : « The purpose of this project is to code a small data exchange program using UNIX signals. »

| Chapitre | Titre | Page |
|---|---|---|
| I | Foreword (le cis-3-hexen-1-ol, l'odeur d'herbe coupée) | 2 |
| II | Common Instructions | 3 |
| III | AI Instructions | 5 |
| IV | Project instructions | 7 |
| V | Mandatory Part | 8 |
| VI | Readme Requirements | 9 |
| VII | Bonus part | 10 |
| VIII | Submission and peer-evaluation (modification du code pendant la soutenance) | 11 |

**Ce qui change par rapport à get_next_line v14.3 (à dire en tête de la Vue d'ensemble)** :
- **Deux programmes**, pas une fonction : « Name your executable files client and server. » [sujet].
- **Makefile exigé** : « You must submit a Makefile that compiles your source files. It must not perform unnecessary relinking. » [sujet]. La fiche donne 1 point à « The Makefile compiles both executables » [fiche].
- **La libft est permise** (« You are allowed to use your libft. »), l'inverse de get_next_line [sujet].
- **Une variable globale est permise**, une seule par programme, à justifier (1.2) : l'inverse de get_next_line (« Global variables are forbidden ») [sujet].
- Le projet ne parle pas de fichiers ni de mémoire, mais de **processus** et de **signaux** : premier projet du tronc commun où deux programmes doivent se parler [déduit].

### 1.1 Versions (copies publiques) et écarts

- **v5.0** : copie dans `tdanielsousa/42_School` (`Subjects/minitalk_subject.pdf`). Texte **identique** à celui de l'auteur, espaces près (`diff` après normalisation des blancs) [testé].
- **v2** : trois copies (`pvaladares/42cursus-02-minitalk`, `pdf/42cursus_Minitalk_v2.pdf`, ajoutée le 2022-06-23 ; `bnidia/minitalk` et `angelamcosta/minitalk`, `en.subject.pdf`). Même contenu technique, mise en page et petites tournures près [lu].
- **Écarts v2 → v5.0** [lu ; comparé ligne à ligne] :
  - vitesse : v2 « The server has to display the string pretty quickly. Quickly means that if you think it takes too long, then it is probably too long. » et l'encadré « 1 second for displaying 100 characters is way too much! » ; v5.0 « The server must display the string without delay. If it seems slow, it is likely too slow. » et « If displaying 100 characters takes 1 second, the program is too slow! ». Même seuil ;
  - la liste des fonctions autorisées est **la même** (la v2 ajoutait une description courte après chaque nom, par exemple « kill -- send signal to a process ») ;
  - la v5.0 ajoute les chapitres III (IA), VI (README) et le paragraphe de modification en soutenance (VIII) ;
  - les deux versions ont l'encadré « Linux system does NOT queue signals when you already have pending signals of this type! Bonus time? » et les deux mêmes bonus.
- Je n'ai pas trouvé de v3 ni de v4 publiques ; l'historique entre v2 et v5.0 n'est pas reconstitué [à vérifier].

### 1.2 Partie obligatoire (v5.0) [sujet]

**Instructions du projet (chapitre IV)**, mot pour mot :
- « Name your executable files client and server. »
- « You must submit a Makefile that compiles your source files. It must not perform unnecessary relinking. »
- « You are allowed to use your libft. »
- « You have to handle errors thoroughly. Under no circumstances should your program quit unexpectedly (segmentation fault, bus error, double free, and so forth). »
- « Your program must be free of memory leaks. »
- « You are allowed to use one global variable per program (one for the client and one for the server), but its usage must be justified. »

**Partie obligatoire (chapitre V)**, mot pour mot :
- « You must create a communication program in the form of a client and a server. »
- « The server must be started first. Upon launch, it must print its PID. »
- « The client takes two parameters: ◦ The server PID. ◦ The string to send. »
- « The client must send the specified string to the server. Once received, the server must print it. »
- « The server must display the string without delay. If it seems slow, it is likely too slow. » Encadré : « If displaying 100 characters takes 1 second, the program is too slow! »
- « Your server should be able to receive strings from several clients in a row without needing to restart. »
- « Communication between the client and server must exclusively use UNIX signals. »
- « You can only use these two signals: SIGUSR1 and SIGUSR2. »
- Encadré : « Linux system does NOT queue signals when you already have pending signals of this type! Bonus time? »

### 1.3 Fonctions autorisées [sujet]

`write`, `ft_printf` « or any equivalent YOU coded », `signal`, `sigemptyset`, `sigaddset`, `sigaction`, `kill`, `getpid`, `malloc`, `free`, `pause`, `sleep`, `usleep`, `exit`. Plus la libft.

Ce que la liste **n'a pas**, et que les tutoriels utilisent souvent [déduit ; comparé à codequoi R11 et aux man pages] :
- `sigprocmask` (bloquer un signal hors d'un handler), `sigsuspend` (attendre sans course), `sigqueue` et les signaux temps réel, `getppid`, `strerror`/`perror`, `printf` de la libc, `fflush`, `bzero`/`memset` de la libc (ceux de la libft sont permis), `nanosleep`, `alarm`.
- Conséquence : le seul moyen de **bloquer** un signal est le champ `sa_mask` de `sigaction` (pendant l'exécution d'un handler), et le seul moyen d'**attendre** un signal est `pause`, `sleep` ou `usleep` [déduit ; man sigaction(2)].

Et parmi les fonctions permises, celles qui sont **async-signal-safe** (appelables dans un handler) d'après la liste POSIX de `signal-safety(7)` : `write`, `kill`, `getpid`, `pause`, `sleep`, `sigaction`, `signal`, `sigemptyset`, `sigaddset` (et `_exit`, qui n'est pas dans la liste du sujet). **Ne le sont pas** : `malloc`, `free`, `exit`, `usleep`, et `printf` de la libc [man signal-safety(7)]. `ft_printf` dépend de la façon dont il est écrit (tampon `static` ou non) [déduit].

### 1.4 Bonus (chapitre VII) [sujet]

« Bonus list: »
- « The server must acknowledge each received message by sending a signal to the client. »
- « Unicode characters support! »

Encadré : « The bonus part will only be assessed if the mandatory part is PERFECT. Perfect means the mandatory part has been fully completed and functions without any errors. If you have not met ALL the mandatory requirements, the bonus part will not be evaluated. »

Le chapitre II ajoute : « Bonuses must be placed in _bonus.{c/h} files, unless the subject specifies otherwise. » et une règle `bonus` dans le Makefile [sujet]. Le sujet ne nomme pas les exécutables bonus (même `client`/`server` ou `client_bonus`/`server_bonus`) [à vérifier sur l'intra ; décision §5.B.6].

### 1.5 Chapitres III, VI, VIII [sujet]

- **III « AI Instructions »** : même texte que les sujets précédents (exemples de bonne et mauvaise pratique, « Only use AI-generated content that you fully understand and can take responsibility for. »). Rien de propre à minitalk ; l'un des exemples cite un étudiant qui ne sait pas expliquer « how it handles pipes » (repris de minishell).
- **VI « Readme Requirements »** : `README.md` à la racine ; première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec l'usage de l'IA). Pas d'ajout propre à minitalk (get_next_line demandait d'expliquer l'algorithme ; minitalk non).
- **VIII « Submission and peer-evaluation »** : paragraphe sur la modification en soutenance, identique aux autres sujets (« a minor behavior change, a few lines of code to write or rewrite, or an easy-to-add feature », « feasible within a few minutes »), « if it is mentioned in the evaluation guidelines ».

### 1.6 Règles communes (chapitre II) qui comptent pour minitalk [sujet]

- Norm, bonus compris ; une erreur de norme = 0.
- Makefile : `-Wall -Wextra -Werror`, `cc`, pas de relink, règles `$(NAME)`, `all`, `clean`, `fclean`, `re`. Ici deux exécutables : le sujet ne dit pas ce que vaut `$(NAME)` [déduit].
- libft : « you must copy its sources and its associated Makefile into a libft folder. Your project's Makefile must compile the library by using its Makefile, then compile the project. »
- « All heap-allocated memory must be properly freed when necessary. Memory leaks will not be tolerated. » `malloc` est permis : si le serveur alloue, il doit libérer, y compris entre deux clients [déduit].

**Norme et variable globale** : la Norme 4.1 dit « Using global variables that are not marked const or static is forbidden and is considered a norm error, unless the project explicitly allows them. » [lu, carte gnl §1.6]. Ici le projet les permet explicitement : **une par programme**, et « its usage must be justified » [sujet]. La fiche demande « Only one global variable per program is allowed, or no global. Ask for explanations. » [fiche]. Une globale `static` (portée fichier) reste une globale : elle compte [déduit].

### 1.7 Ce que le sujet ne dit pas (pour ne rien lui attribuer) [sujet ; relu en entier]

- Rien sur la **taille** du message ; la fiche, elle, dit « It's possible to pass on a message of any size. » [fiche].
- Rien sur la **chaîne vide** (`./client PID ""`) ; un tester l'envoie (2.2).
- Rien sur ce que le serveur affiche **entre deux messages** (retour à la ligne ou non).
- Rien sur la **validation du PID** ni sur ce que le client fait si le serveur n'existe pas ; seulement « handle errors thoroughly » et « Under no circumstances should your program quit unexpectedly » [sujet]. La fiche conditionne le bonus à « the error management handles unexpected or bad usage » [fiche].
- « several clients **in a row** » : à la suite, pas **en même temps**. Deux clients simultanés ne sont pas exigés [sujet ; déduit].
- Le sujet ne dit pas **dans quel sens** passent les signaux : « Communication between the client and server must exclusively use UNIX signals » vaut dans les deux sens. Il ne dit pas si le serveur peut signaler le client **dans la partie obligatoire** ; le bonus demande un accusé de réception « for each received message » (par message, pas par signal) [sujet ; déduit ; décision §5.B.3].
- Rien sur une vitesse minimale autre que l'encadré « 100 characters » en 1 seconde = trop lent ; la fiche ne mesure pas la vitesse (2.1).

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, dossier `Cursus/Minitalk` (<https://github.com/wormav/42_eval/tree/main/Cursus/Minitalk>). Une **capture d'écran** (`img/all.jpg`, 1080 × 12431) de l'intra, **en français**, datée par ses métadonnées EXIF du **2022-12-23**, plus une transcription `index.html` **en anglais** ; ajoutées au dépôt le 2025-01-30 (commit unique). J'ai comparé le haut, le milieu et le bas de la capture avec la transcription : même contenu, sauf le flag « Can't support / explain code » présent dans la transcription et **absent** de la capture. Elle précède la v5.0 (ni README, ni modification en soutenance) [fiche ; déduit]. Contenu [fiche] :

- **Introduction et Guidelines** : les mêmes que les autres projets (dépôt cloné, alias malveillants, flags).
- **Prérequis** (Yes/No) : pas de dépôt vide, pas d'erreur de Norme, triche = -42, « No compilation error. Also, the Makefile must not re-link. »
- **General instructions** (note de 0 à 5) :
  - « The Makefile compiles both executables -> 1 point » ;
  - « The server name is 'server' and it prints his PID at launch -> 2 points » ;
  - « The client name is 'client' and is run as follows: './client PID_SERVER STRING_TO_PASS' -> 2 points ».
- **Mandatory part** : « This project is an introduction to signals. Check the code and ensure the signals are used only for the communication between the server and the client. »
  - « Message transmission » (Yes/No) : « It's possible to pass on a message of any size. Received messages must be displayed by the server, and must be obviously corrects! The server should never get stuck or print wrong characters. » ;
  - « Simple setup » (note de 0 à 5) : « The server can receive multiple strings without needing to be restarted. -> 1 point » ; « Only one global variable per program is allowed, or no global. Ask for explanations. -> 1 point » ; « The communication is done only using the signals SIGUSR1 and SIGUSR2. -> 3 points ».
- **Bonus** : « Evaluate the bonus part if, and only if, the mandatory part has been entirely and perfectly done, and the error management handles unexpected or bad usage. »
  - « Unicode characters support » (Yes/No) : « Unicode characters are supported both by the client and the server. » ;
  - « Acknowledgement » (Yes/No) : « The server acknowledges every message received by sending back a signal to the client. »
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Invalid compilation, Norme, Cheat, Crash, Concerning situation, Leaks, Forbidden function (et Can't support / explain code dans la transcription seulement).

Conséquences [déduit] :
- « any size » + « never get stuck or print wrong characters » : c'est là que se jouent les signaux perdus ou fusionnés (§2.3, concept 6). Un message court qui passe ne prouve rien.
- La fiche **ne chronomètre pas** : la vitesse vient du sujet seul.
- « Ask for explanations » sur la globale : il faut savoir dire **pourquoi** une globale (un handler n'a pas d'autre moyen de parler au reste du programme, concept 5).
- « Check the code and ensure the signals are used only for the communication » : le correcteur lit le code ; un `usleep` n'est pas une communication, un fichier ou un pipe le serait.

### 2.2 Testers publics

| Tester | URL | Ce qu'il teste réellement | Remarques |
|---|---|---|---|
| **minitalk-Tester** (ThibaudM13) | <https://github.com/ThibaudM13/minitalk-Tester> | Script **zsh** `tester.sh <PID> [-m] [-b] [-1..-6]` qui lance `../client` (chemin à éditer, `PATH_TO_CLIENT`). Par défaut : `time` sur l'envoi de 1 000 caractères. `-m` : une phrase, la **chaîne vide**, une chaîne de **20 000** caractères, 15 envois de 3 000 caractères à la suite, 10 envois de 5 300 caractères. `-b` : emojis et blocs Unicode. | 36 étoiles, dernier commit **2023-01-13** [lu]. Ne compare rien : l'étudiant regarde le terminal du serveur (« If all was corrrectly display on your server terminal: Perfect »). Les envois répétés sont **séquentiels** (« several clients in a row »), jamais simultanés. Ne teste ni l'accusé de réception, ni un PID invalide. |
| **minitalk_tester** (tdanielsousa) | <https://github.com/tdanielsousa/minitalk_tester> | Python. Lance `make`, démarre `server` avec stdout **dans un pipe**, lit le PID sur **la deuxième ligne** d'une bannière de trois lignes, envoie six messages (texte, espaces et tabulations, caractères spéciaux, emojis, 100 et 1 000 caractères), attend `0.1 s + 1 ms par caractère`, puis lit ce qui est arrivé. | Dernier commit **2026-07-15** [lu]. Deux **conventions de tester** que le sujet n'écrit pas : le format de la bannière, et un délai fixe après l'envoi (un serveur plus lent échoue). stdout dans un pipe : un PID affiché avec le `printf` de la libc sans `fflush` n'arrive jamais (expérience 13, §2.3). |
| Autres (sailingteam4, MalwarePup, Stafpecc, gecarval…) | recherche GitHub « minitalk tester » | — | Une étoile ou moins, non lus [à vérifier avant de les citer]. |

Aucun tester ne vérifie ce que la fiche demande vraiment de lire dans le code : une seule globale, seulement SIGUSR1 et SIGUSR2, pas d'autre canal [déduit].

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes sur `kill`, `sigaction`, `signal`, `pause`, `sleep`, `usleep`, `printf`, `od`, gcc ou clang sont **[testé]** (expériences de l'Annexe A, numéro entre parenthèses). Les lignes sur le client et le serveur décrivent ce qu'attendent le sujet ou la fiche.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| Signal reçu **sans handler** | `sleep 5 &` puis `kill -USR1` : status **138** (128 + 10) ; `kill -USR2` : **140**. Un shell interactif affiche « User defined signal 1 » ; `bash -c` n'affiche rien. macOS : 158 et 159 (SIGUSR1 = 30, SIGUSR2 = 31) (02) | L'action par défaut de SIGUSR1 et SIGUSR2 est **Term** [man signal(7)]. Un signal qui arrive **avant** que le handler soit posé tue le programme : serveur pas encore prêt, ou client qui reçoit une réponse avant d'avoir posé son propre handler [déduit]. |
| Numéros des signaux | Linux x86 et ARM : SIGUSR1 = 10, SIGUSR2 = 12 ; macOS : 30 et 31 ; `kill -l 10 12` sur macOS → `BUS SYS` (02) | Écrire `10` au lieu de `SIGUSR1` casse le programme sur une autre plateforme [man signal(7), tableau des numéros]. |
| Signaux envoyés **lentement** | Compteur : 5 SIGUSR1 puis 3 SIGUSR2, espacés de 0,1 s → reçus 5 et 3, trois plateformes, 6 essais sur 6 (03) | Quand le récepteur a le temps de traiter chaque signal, rien ne se perd. Un test « à la main » ne montre donc pas le problème. |
| Signaux envoyés **en rafale** | 1 000 `kill(pid, SIGUSR1)` d'affilée depuis un programme C : reçus **2 à 20** (amd64), **53 à 68** (arm64), **40 à 428** (macOS) ; 1 000 `kill` depuis une boucle bash : 504 à 941, 681 à 824, 868 à 974 (14) | « Standard signals do not queue » [man signal(7)]. Le nombre reçu varie d'un essai à l'autre et d'une machine à l'autre : seul « moins de 1 000 » est stable. C'est l'encadré du sujet. |
| **Fusion** pendant un handler | Le handler de SIGUSR1 s'envoie 5 SIGUSR1 à son premier appel : handler appelé **2 fois** ; avec `SA_NODEFER` : **6** ; SIGRTMIN (temps réel) : **6** (Linux ; macOS n'a pas de signaux temps réel) (04) | Pendant son handler, un signal est bloqué (« unless the SA_NODEFER flag is used » [man sigaction(2)]) ; les 5 envois deviennent **un** signal en attente. Un signal temps réel, lui, est mis en file, mais il n'est pas autorisé. |
| **Ordre** de deux signaux en attente | SIGUSR1 et SIGUSR2 bloqués, envoyés dans un ordre puis dans l'autre : avec `sa_mask` vide, le handler de **SIGUSR2 s'exécute en premier dans les deux cas** ; avec l'autre signal dans `sa_mask`, **SIGUSR1 d'abord dans les deux cas** ; trois plateformes (05) | L'ordre d'envoi est **perdu** dès que les deux sont en attente : « the order in which they are delivered is unspecified » [man signal(7)]. Lecture : le noyau prépare un handler pour chaque signal en attente, le dernier préparé s'exécute le premier [déduit, cohérent avec signal(7) « Execution of signal handlers »]. |
| Variable partagée **sans `volatile`** | Boucle `while (!g_recu) ;` compilée en `-O2` : **gcc 11** reste dans la boucle après le signal (lecture sortie de la boucle) ; **clang 14 (banc arm64) et Apple clang 17 suppriment la boucle** et finissent tout de suite, **sans attendre de signal** ; avec `volatile sig_atomic_t` : fin normale (06) | Le compilateur ne sait pas qu'un handler peut changer la variable. Deux symptômes opposés selon le compilateur : blocage ou aucune attente [testé ; man ; N1570 7.14.1.1p5]. |
| `printf` dans un handler | Le handler fait `printf` pendant que `main` fait 3 000 000 `printf`, rafale de 200 000 signaux : amd64, lignes **en double** (3 000 340 lignes « main » pour 3 000 000) et lignes abîmées ; arm64 natif et macOS : programme **bloqué** (futex, tué au bout du délai) (16) | « all of whose functions are not async-signal-safe » [man signal-safety(7)]. Non déterministe : explication seulement, pas de vérification (`verif: null`). |
| `sleep`, `usleep`, `pause` **interrompus** | Signal 0,5 s après le début : `sleep(5)` rend **4** (Linux) ou **5** (macOS) ; `usleep(3000000)` rend **-1 EINTR** ; `pause()` rend **-1 EINTR** ; les trois attentes durent 1,5 s en tout (07) | « never restarted after being interrupted by a signal handler, regardless of the use of SA_RESTART » (pause, usleep) ; sleep « gives a success return: the number of seconds remaining » [man signal(7)]. Un `usleep` peut finir **bien avant** son délai [déduit]. |
| Précision de `usleep` | VM Docker (amd64 et arm64) : `usleep(0)`, `(1)`, `(10)`, `(100)` durent tous **≈ 1,0 à 1,1 ms**, `usleep(1000)` ≈ 2,1 ms ; macOS : `usleep(1)` ≈ 6 µs, `(100)` ≈ 156 µs, `(1000)` ≈ 1,5 ms (15) | « for (at least) usec microseconds. The sleep may be lengthened slightly by […] the granularity of system timers » [man usleep(3)]. La même valeur ne donne pas le même temps d'une machine à l'autre ; mesurer sur le poste du cluster [déduit]. |
| Vitesse exigée | — | 100 caractères en 1 s est « too slow » [sujet]. Avec deux signaux, un signal porte au plus un choix entre deux : il faut au moins 8 signaux par octet, donc 800 signaux pour 100 caractères ASCII, soit **moins de 1,25 ms par signal** en moyenne [déduit]. Dans la VM Docker, un seul `usleep` dure déjà environ 1 ms. |
| PID affiché avec `printf` de la libc | `printf` du PID puis `pause()`, stdout dans un pipe, arrêté au bout de 1 s : **rien** n'arrive ; avec `write` : la ligne arrive (Linux amd64 et arm64) (13) | stdout vers un pipe est entièrement tamponné (carte ft_printf concept 4) ; le programme meurt avant de vider son tampon. Le tester tdanielsousa lit le PID par un pipe. `printf` de la libc n'est de toute façon pas autorisé ; un `ft_printf` qui appelle `write` n'a pas ce problème [déduit]. |
| Attendre avec `pause` ou en boucle | Après 1 s : programme en `pause()` → état `S`, 0 s de CPU ; boucle vide → état `R`, ~1 s de CPU (amd64, arm64 ; macOS `R` 0,72 s) (18) | Un serveur qui tourne en boucle sans `pause` occupe un cœur à 100 % [déduit]. |
| PID invalide : `atoi` | `atoi("abc")` = `atoi("")` = 0 → `kill(0, 0)` réussit ; `atoi("2147483648")` = -2147483648 → ESRCH ; PID d'un processus fini ou 99999999 → **-1 ESRCH** « No such process » ; `kill(-1, 0)` : ESRCH dans le conteneur (aucun autre processus), **0** sur macOS ; utilisateur `nobody` vers le PID 1 : **-1 EPERM** (08) | « If pid equals 0, then sig is sent to every process in the process group of the calling process. If pid equals -1, then sig is sent to every process for which the calling process has permission » [man kill(2)]. Un client qui passe `atoi(argv[1])` sans vérifier enverrait SIGUSR1 à **son propre groupe** (et se tuerait, avec le shell s'il est dans le même groupe) ou à **tous ses processus** [déduit ; non lancé avec un vrai signal]. `kill(pid, 0)` « no signal is sent, but existence and permission checks are still performed » [man kill(2)]. |
| `signal()` au lieu de `sigaction` | Handler posé une fois avec `signal()`, deux SIGUSR1 : `cc` par défaut → handler appelé 2 fois ; `cc -std=c99 -D_POSIX_C_SOURCE=200809L` → **status 138** au deuxième (le handler a été retiré après le premier) ; macOS : 2 fois dans les deux cas (10) | « the behavior of signal() varies across UNIX versions […] Avoid its use: use sigaction(2) instead. » [man signal(2)]. La glibc donne la sémantique BSD seulement si `_DEFAULT_SOURCE` est défini (c'est le cas par défaut avec `cc`) [man signal(2), « Portability »]. |
| Qui a envoyé le signal ? | Handler `SA_SIGINFO` : `si_pid` vaut le PID du shell pour `kill` (builtin), celui du `sh` intermédiaire pour `sh -c 'kill …'` ; trois plateformes (09) | « Signals sent with kill(2) and sigqueue(3) fill in si_pid and si_uid. » [man sigaction(2)]. Quand un signal standard est déjà en attente, « the process will receive the information associated with the first instance » [man signal(7)] : avec deux expéditeurs, l'information du second peut être perdue [déduit]. |
| `é` en octets | `A` : 1 octet `41` ; `é` : 2 octets `c3 a9` ; `€` : 3 `e2 82 ac` ; `🙂` : 4 `f0 9f 99 82` ; `é€🙂` : `wc -c` = 9, `wc -m` = 3 en `C.UTF-8`, 9 en `C` ; `printf '\303'` puis `printf '\251'` affichent `é` (11) | Une chaîne C en UTF-8 est une suite d'octets ; un caractère peut en prendre plusieurs [man utf-8(7)]. |
| `char` signé ou non | Premier octet de `é` lu dans un `char` : **-61** sur amd64 et macOS (arm64 Apple), **195** sur Linux arm64 ; dans un `unsigned char` : 195 partout (12) | Le signe de `char` dépend de la plateforme [N1570 6.2.5p15 : « implementation-defined »]. Comparer ou décaler un `char` qui contient un octet ≥ 0x80 ne donne pas la même chose partout [déduit]. |
| Plusieurs clients **en même temps** | Non lancé | Non exigé (« in a row ») [sujet]. Si deux clients envoient en même temps, le serveur reçoit les signaux des deux mélangés et ne peut pas savoir lequel vient d'où sans `si_pid` [déduit]. Rien à vérifier au banc de façon stable. |
| PID du serveur **réutilisé** | Non lancé | Un PID libéré est réattribué plus tard (`pid_max` = 99999 dans la VM ; la valeur du cluster est [à vérifier]). Un client lancé avec l'ancien PID d'un serveur arrêté peut signaler un **autre** programme, qui meurt (action Term) [déduit ; man kill(2)]. |
| Chaîne vide | Non lancé (il faudrait un client) | Envoyée par ThibaudM13 (test 2). Le sujet ne dit pas ce que le serveur doit afficher ; il ne doit ni planter ni rester bloqué [sujet ; fiche ; déduit]. |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet minitalk v5.0 | PDF de l'intra (fourni par l'auteur) ; copie identique : <https://github.com/tdanielsousa/42_School/blob/main/Subjects/minitalk_subject.pdf> | Exigences exactes | Source primaire. |
| R2 | Feuille de correction (copie wormav, capture 2022-12-23) | <https://github.com/wormav/42_eval/tree/main/Cursus/Minitalk> | Barème : Makefile, PID, message de toute taille, une globale, SIGUSR1/SIGUSR2 seulement, bonus | Seule copie publique trouvée ; antérieure à la v5.0. |
| R3 | `signal(7)` (man-pages 5.10) | <https://manpages.ubuntu.com/manpages/jammy/man7/signal.7.html> | Actions par défaut (Term pour SIGUSR1/2), numéros par architecture, « Signal mask and pending signals », « Execution of signal handlers », « Standard signals do not queue », signaux temps réel, interruption des appels (pause, sleep, usleep) | La page de référence du projet. Version jammy = celle du banc. |
| R4 | `sigaction(2)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man2/sigaction.2.html> | `struct sigaction`, `sa_handler`/`sa_sigaction`, `sa_mask`, `SA_SIGINFO`, `SA_NODEFER`, `SA_RESTART`, `siginfo_t` et `si_pid` | La fonction centrale. |
| R5 | `signal-safety(7)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man7/signal-safety.7.html> | Pourquoi stdio est dangereux dans un handler ; la liste des fonctions async-signal-safe ; `errno` | Ce qu'un handler a le droit d'appeler. |
| R6 | `kill(2)`, `kill(1)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man2/kill.2.html> | Sens de pid > 0, 0, -1, < -1 ; signal 0 ; EPERM, ESRCH | Envoyer, et vérifier un PID. |
| R7 | `signal(2)`, `sigsetops(3)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man2/signal.2.html>, <https://manpages.ubuntu.com/manpages/jammy/man3/sigsetops.3.html> | « Avoid its use », sémantiques System V et BSD ; `sigemptyset`, `sigaddset` | `signal` est autorisé ; savoir pourquoi préférer `sigaction`. |
| R8 | `pause(2)`, `sleep(3)`, `usleep(3)`, `getpid(2)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man2/pause.2.html>, <https://manpages.ubuntu.com/manpages/jammy/man3/sleep.3.html>, <https://manpages.ubuntu.com/manpages/jammy/man3/usleep.3.html>, <https://manpages.ubuntu.com/manpages/jammy/man2/getpid.2.html> | Retours (EINTR, secondes restantes), « (at least) usec microseconds », usleep « obsolete » pour POSIX | Les autres fonctions autorisées. |
| R9 | `utf-8(7)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man7/utf-8.7.html> | Tableau d'encodage, compatibilité ASCII, « no ASCII byte can appear as part of another character and there are no problems with, for example, '\0' » | Bonus Unicode. |
| R10 | Brouillon C11 (N1570) | <https://www.open-std.org/jtc1/sc22/wg14/www/docs/n1570.pdf> | 7.14 (`sig_atomic_t`), 7.14.1.1p5 (ce qu'un handler peut toucher), 5.1.2.3p5, 6.2.5p15 (signe de `char`), 6.7.3 (`volatile`) | Source primaire pour `volatile sig_atomic_t`. |
| R11 | codequoi, « Envoyer et intercepter un signal en C » (2022-11-11) | <https://www.codequoi.com/envoyer-et-intercepter-un-signal-en-c/> | Signaux, `kill`, `sigaction`, recommandations pour les handlers (courts, fonctions sûres, `errno`, `volatile`, `sig_atomic_t`), blocage | En français, ne parle pas de minitalk (vérifié). **Réserves** : son premier exemple appelle `printf` dans le handler et tourne en boucle active (elle le signale elle-même plus bas) ; elle utilise `sigprocmask` et `bzero`/`memset` de la libc, absents de la liste du sujet ; elle explique `volatile` par une « mémoire cache », c'est plutôt un registre [déduit]. Déjà R14 de la carte minishell. |
| R12 | CMU 15-213, « Exceptional Control Flow: Signals and Nonlocal Jumps » | <https://www.cs.cmu.edu/afs/cs/academic/class/15213-s12/www/lectures/14-signals-1up.pdf> | Signaux en attente et bloqués, « pending signals are not queued », handlers sûrs, courses | Cours universitaire. Déjà R10 de la carte minishell. |
| R13 | Cartes d'Horizon | `docs/ressources/minishell-carte.md` (concept 6, signaux et terminal), `docs/ressources/ft_printf-carte.md` (concept 4, tampon de stdio), `docs/ressources/libft-carte.md` (opérateurs, `write`) | Pages à lier plutôt que répéter | Cohérence. |
| R14 | minitalk-Tester (ThibaudM13) | voir 2.2 | Messages longs, chaîne vide, envois répétés, emojis | Le plus cité ; à lancer **après** ses propres essais. |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| tdanielsousa/minitalk_tester | voir 2.2 | Impose un format de bannière et un délai fixe : à présenter comme convention de tester, pas à recommander. |
| Section EXAMPLE de `sigaction(2)` (5.10) | man | Un exemple `SA_SIGINFO` générique ; pas dangereux, mais les expériences 03 et 09 montrent la même chose. Les pages renvoient à DESCRIPTION. |
| `sigprocmask(2)`, `sigsuspend(2)`, `sigqueue(3)` | man | Utiles pour comprendre (l'expérience 05 se sert de `sigprocmask`), mais **non autorisées** : les pages les citent comme « ce que le sujet ne te donne pas ». |
| Dépôts GitHub d'étudiants « minitalk » | (nombreux) | Corrigés. |
| Articles « minitalk expliqué » (Medium, blogs, vidéos) | — | Ceux que donnent les recherches décrivent l'encodage bit par bit et l'accusé de réception pas à pas ; écartés sans être listés un par un. |
| The Linux Programming Interface (Kerrisk), chapitres 20 à 22 | livre | Excellente référence, mais payante ; les man pages du même auteur suffisent. |

---

## 4. Concepts

Découpage en **9 pages**. L'ordre suit le travail d'un étudiant : ce qu'est un processus et son PID, ce qu'est un signal et comment l'envoyer, comment l'attraper, ce qu'on a le droit de faire en l'attrapant, pourquoi des signaux se perdent, comment un octet devient des bits, comment deux programmes se synchronisent, puis l'Unicode. Chaque page répond à au moins un piège de 2.3.

Les expériences se font dans le banc ou sur un poste Linux 42. Les programmes C **appellent** `kill`, `sigaction`, `signal`, `pause`, `sleep`, `usleep`, comptent des signaux ou affichent leur expéditeur ; aucun ne transmet de données. Sauf mention contraire, chaque résultat attendu est **[testé]** en amd64 et arm64 ; les écarts macOS sont donnés quand ils existent. Le numéro entre parenthèses renvoie à l'Annexe A.

**Atelier interactif** : le type `atelier` des pages n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Les idées ci-dessous sont des pistes ; à défaut, des étapes « prédis puis teste » suffisent.

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de minitalk v5.0 | Ce que demande le sujet (et ce qu'il ne dit pas), deux exécutables, Makefile, une globale par programme, fonctions autorisées, fiche, vitesse. |
| 2 | `processus-et-pid` | Processus et PID : qui est qui | `getpid`, `$$`, `$!`, `ps`, un PID change à chaque lancement, l'afficher sans le perdre dans un tampon, attendre sans brûler le CPU. |
| 3 | `signaux-et-kill` | Les signaux et `kill` : envoyer un événement à un PID | Action par défaut (Term), numéros, `kill` du shell et `kill(2)`, pid 0 et -1, signal 0, ESRCH, EPERM, `atoi`. |
| 4 | `sigaction-et-handler` | `sigaction` : poser un handler | `struct sigaction`, `sa_mask`, `sa_flags`, `signal()` et ses deux sémantiques, `SA_SIGINFO` et `si_pid`, appels interrompus. |
| 5 | `handler-async-signal-safe` | Ce qu'un handler a le droit de faire | async-signal-safe, `volatile sig_atomic_t`, la globale unique et sa justification, `printf` dans un handler. |
| 6 | `signaux-non-mis-en-file` | Les signaux standard ne font pas la queue | Un bit « en attente » par signal, fusion, rafale, ordre perdu, signaux temps réel (non autorisés). |
| 7 | `octets-et-bits` | Un octet, huit bits : `od`, hexadécimal et opérateurs | `od -tx1`, binaire à la main, `>>`, `&`, `|`, `<<` en bash sur des droits de fichier, signe de `char`, le calcul de vitesse. |
| 8 | `synchronisation-accuse-reception` | Se synchroniser : attendre, laisser du temps, confirmer | Pourquoi un délai fixe est fragile, `usleep` interrompu, la course « je vérifie puis j'attends », ce que le bonus appelle accusé de réception. |
| 9 | `unicode-utf8` | Unicode et UTF-8 : des caractères de plusieurs octets | UTF-8 en octets, `wc -c` et `wc -m`, pas d'octet nul dans un caractère, `char` signé. |

---

### Concept 1 : Vue d'ensemble de minitalk v5.0

**À comprendre**
1. On rend **deux programmes**, `server` et `client`, et un Makefile qui les compile sans relink ; la libft est permise [sujet].
2. Le serveur démarre le premier et **affiche son PID** ; le client reçoit ce PID et une chaîne, et la fait passer au serveur, qui l'affiche [sujet].
3. La communication passe **seulement** par des signaux, et seulement **SIGUSR1** et **SIGUSR2** [sujet]. La fiche y met 3 points sur 5 et demande de lire le code [fiche].
4. Le serveur doit recevoir plusieurs chaînes **à la suite** sans être relancé ; pas en même temps [sujet].
5. Vitesse : « If displaying 100 characters takes 1 second, the program is too slow! » [sujet] ; la fiche ne chronomètre pas, mais exige un message « of any size » affiché sans erreur et un serveur qui ne reste jamais bloqué [fiche].
6. Une **variable globale par programme** au plus, à justifier ; la fiche demande de l'expliquer [sujet ; fiche].
7. Fonctions : `write`, `ft_printf`, `signal`, `sigemptyset`, `sigaddset`, `sigaction`, `kill`, `getpid`, `malloc`, `free`, `pause`, `sleep`, `usleep`, `exit` (1.3). Pas de `sigprocmask`, pas de signaux temps réel [sujet].
8. Bonus : accusé de réception de chaque message, Unicode ; évalué seulement si l'obligatoire est « PERFECT » et si la gestion d'erreurs tient face à un mauvais usage [sujet ; fiche].
9. L'encadré du sujet annonce la difficulté centrale : « Linux system does NOT queue signals when you already have pending signals of this type! » (concept 6) [sujet].

**Man pages** : `signal(7)` (DESCRIPTION, « Standard signals »), `kill(2)`.

**Expériences**
1. Lire le sujet et la fiche (2.1), puis écrire **avant de coder** la liste des cas : message court, chaîne vide, 20 000 caractères, dix envois à la suite, PID faux, PID non numérique, emojis (bonus). [à faire par l'étudiant]
2. `compte.c` (03) : un programme qui compte les SIGUSR1 et SIGUSR2 qu'il reçoit ; le lancer et lui envoyer des signaux depuis le shell. Premier contact avec « un PID, des signaux ». [testé]

**Atelier interactif** : pas utile. Une checklist (deux exécutables, PID affiché, SIGUSR1/SIGUSR2 seulement, une globale justifiée, messages à la suite, longs messages, erreurs d'arguments, README) suffit.

**Quiz**
1. *Combien de variables globales le client peut-il avoir ?* **Une** au plus, à justifier.
2. *Le serveur doit-il gérer deux clients qui envoient en même temps ?* **Non** : « several clients in a row ».
3. *Peut-on utiliser SIGINT pour signaler la fin d'un message ?* **Non** : seulement SIGUSR1 et SIGUSR2.
4. *`sigprocmask` est-il autorisé ?* **Non**.

**Défi modification en soutenance** : « Fais afficher par le serveur le nombre de caractères reçus après chaque message » ou « fais afficher par le client un message d'erreur si le PID ne correspond à aucun processus ».

**Ressources** : R1, R2, R3, R14.

---

### Concept 2 : Processus et PID : qui est qui

**À comprendre**
1. Un programme lancé devient un **processus**, identifié par un numéro, son **PID** ; `getpid()` le rend [man getpid(2)]. Le shell en a un aussi (`$$`), et `$!` donne celui du dernier programme lancé en arrière-plan avec `&` [man bash].
2. Le PID **change à chaque lancement** : deux lancements successifs du même programme ont deux PID différents (14 puis 15 dans le conteneur ; 24529 puis 24530 sur macOS) [testé]. C'est pour ça que le serveur doit l'afficher, et que le client le reçoit en argument [sujet ; déduit].
3. Les PID sont recyclés une fois libérés, jusqu'à une limite (`/proc/sys/kernel/pid_max` : 99999 dans la VM Docker [testé] ; la valeur du cluster est [à vérifier]). Un vieux PID peut désigner un autre programme [déduit].
4. Afficher le PID : avec `write`, la ligne part tout de suite ; avec le `printf` de la libc et stdout dans un pipe, elle reste dans le tampon et se perd si le programme est tué (13). `printf` n'est pas autorisé, mais c'est la raison pour laquelle un `ft_printf` maison qui appelle `write` convient (carte ft_printf concept 4) [testé ; déduit].
5. Attendre : un programme en `pause()` dort (état `S`, pas de CPU) jusqu'au prochain signal ; une boucle vide tourne (état `R`, un cœur occupé) (18) [testé ; man pause(2)].
6. Ordre de lancement : le serveur d'abord, puis le client avec son PID [sujet]. Lancer le serveur en arrière-plan (`./server &`) dans le même terminal mélange ses affichages avec ceux du shell : deux terminaux sont plus clairs [déduit].

**Man pages** : `getpid(2)`, `pause(2)`, `ps(1)` (`-o pid,stat,time,args`).

**Expériences**
1. `pid.c` (01) : lancé deux fois → deux PID différents ; `echo $$` donne celui du shell. [testé]
2. `affiche_pid.c` (13) : avec `printf`, `timeout 1 ./affiche_pid | cat` n'affiche **rien** ; compilé avec `-D AVEC_WRITE`, la ligne arrive. Prédire avant. [testé, Linux]
3. `attend.c` (18) : `./attend p &` et `./attend b &`, puis `ps -o stat=,time=,args=` → `S 00:00:00 ./attend p` et `R 00:00:01 ./attend b`. [testé, trois plateformes ; macOS affiche `0:00.72`]

**Atelier interactif** : « Deux terminaux ». Un terminal serveur et un terminal client côte à côte ; l'étudiant lance le serveur, voit son PID, le recopie dans la commande du client ; s'il lance le client avant le serveur, ou avec un vieux PID, l'atelier montre ce qui arrive (concept 3). À défaut, l'expérience 1 en étapes.

**Quiz**
1. *Deux lancements de `./server` ont-ils le même PID ?* **Non**.
2. *Que contient `$!` après `./server &` ?* Le PID du serveur.
3. *Un programme bloqué dans `pause()` consomme-t-il du CPU ?* **Non**.
4. *Pourquoi un PID affiché avec `printf` peut-il ne jamais apparaître dans un pipe ?* Il reste dans le tampon de stdio.

**Défi modification en soutenance** : « Fais afficher par le serveur son PID **et** un message “En attente…” chaque fois qu'un message est terminé ».

**Ressources** : R8, R13 (ft_printf concept 4).

---

### Concept 3 : Les signaux et `kill` : envoyer un événement à un PID

**À comprendre**
1. Un signal est une notification envoyée à un processus ; il ne transporte **pas de donnée** (seulement son numéro, et des informations sur l'expéditeur, concept 4) [man signal(7) ; déduit].
2. Chaque signal a une **action par défaut** : pour SIGUSR1 et SIGUSR2, c'est **Term** (« terminate the process ») [man signal(7)]. Un programme qui n'a rien prévu meurt : status 138 (SIGUSR1) ou 140 (SIGUSR2) sous Linux, 158 et 159 sous macOS (128 + numéro) [testé]. Un shell interactif affiche « User defined signal 1 » [testé via `script`].
3. Les numéros changent : SIGUSR1 = 10 et SIGUSR2 = 12 sous Linux x86 et ARM, 30 et 31 sous macOS ; `kill -l 10 12` affiche `USR1 USR2` sous Linux, `BUS SYS` sous macOS [man signal(7) ; testé]. Toujours écrire les noms [déduit].
4. Envoyer : `kill -USR1 PID` dans le shell, `kill(pid, sig)` en C [man kill(2)].
5. Le sens de `pid` [man kill(2)] :
   - `pid > 0` : ce processus ;
   - `pid == 0` : **tout le groupe de processus** de l'appelant ;
   - `pid == -1` : **tous les processus** que l'appelant a le droit de signaler, sauf init ;
   - `pid < -1` : le groupe `-pid`.
6. `kill(pid, 0)` n'envoie rien mais vérifie que le PID existe et qu'on a le droit : 0, ou -1 avec **ESRCH** (« No such process ») ou **EPERM** (« Operation not permitted ») [man kill(2) ; testé].
7. `atoi` ne signale pas d'erreur : `"abc"` et `""` donnent 0 → `kill(0, …)` vise le propre groupe du client ; `"-1"` vise tous ses processus ; `"2147483648"` déborde (comportement indéfini pour `atoi` ; la glibc rend -2147483648) [testé ; N1570 7.22.1p1]. Valider l'argument **avant** d'envoyer [déduit].
8. Dans le conteneur, on est root : EPERM n'apparaît qu'en changeant d'utilisateur (`setpriv` vers `nobody`) [testé]. Sur le cluster, signaler le processus d'un autre étudiant donne EPERM [man kill(2) ; déduit].

**Man pages** : `signal(7)` (« Signal dispositions », « Standard signals », tableau des numéros), `kill(2)` (DESCRIPTION, ERRORS), `kill(1)`.

**Expériences**
1. `02-defaut.sh` : `sleep 5 &`, `kill -USR1 $!`, `wait` → `status : 138` ; avec `-USR2` → 140 ; `kill -l 10 12` → `USR1`, `USR2`. Prédire le status avant. [testé ; macOS 158, 159, `BUS SYS`]
2. `existe.c` (08) : `./existe $$ <pid d'un processus fini> 99999999 abc "" 0 -1 2147483648` → 0, ESRCH, ESRCH, `atoi : 0 -> kill(0, 0) = 0` trois fois, puis ESRCH pour -1 (conteneur) et pour -2147483648. [testé]
3. Même programme lancé par `nobody` vers le PID 1 → `-1 (Operation not permitted)`. [testé, Linux]
4. Dans un terminal interactif du cluster : `sleep 30 &` puis `kill -USR1 %1` → « User defined signal 1 ». [testé via `script` au banc]

**Atelier interactif** : « La boîte aux lettres ». Une rangée de processus avec leur PID et leur groupe ; l'étudiant choisit une valeur de `pid` (un PID, 0, -1, un PID mort) et un signal ; l'atelier montre qui reçoit, qui meurt (action Term) et ce que rend `kill`. À défaut, l'expérience 2 en tableau « prédis puis teste ».

**Quiz**
1. *Un processus sans handler reçoit SIGUSR1. Que se passe-t-il ?* Il **se termine**.
2. *`kill(0, SIGUSR1)` : qui reçoit le signal ?* Tout le **groupe** de l'appelant, l'appelant compris.
3. *Comment savoir si un PID existe sans lui envoyer de signal ?* `kill(pid, 0)`.
4. *Que rend `atoi("abc")` ?* **0**.

**Défi modification en soutenance** : « Fais refuser par le client un PID qui n'est pas un nombre strictement positif, avec un message d'erreur » ou « fais afficher par le client “serveur introuvable” si le PID n'existe pas ».

**Ressources** : R3, R6, R11.

---

### Concept 4 : `sigaction` : poser un handler

**À comprendre**
1. Un **handler** est une fonction que le noyau fait exécuter quand le signal arrive, au milieu de ce que faisait le programme [man signal(7) « Execution of signal handlers »].
2. `sigaction(sig, &act, &ancien)` pose le handler ; la `struct sigaction` contient [man sigaction(2)] :
   - `sa_handler` (`void f(int)`) **ou** `sa_sigaction` (`void f(int, siginfo_t *, void *)`, avec `SA_SIGINFO`), pas les deux ;
   - `sa_mask` : les signaux bloqués **pendant** le handler, à remplir avec `sigemptyset` et `sigaddset` ; « In addition, the signal which triggered the handler will be blocked, unless the SA_NODEFER flag is used » ;
   - `sa_flags` : `SA_SIGINFO`, `SA_NODEFER`, `SA_RESTART`…
3. Les champs non remplis contiennent n'importe quoi si la structure est une variable locale : `sigemptyset` pour le masque, une valeur explicite pour `sa_flags` (ou mettre la structure à zéro avec la libft) [déduit ; codequoi R11].
4. `signal(sig, f)` est autorisé, mais sa sémantique dépend du système : la glibc donne la sémantique BSD (le handler reste) **si** `_DEFAULT_SOURCE` est défini, ce que fait `cc` par défaut ; avec `-std=c99` et `_POSIX_C_SOURCE`, sémantique System V : le handler est retiré après le premier signal, et le second tue le programme (status 138) [man signal(2) ; testé]. macOS : toujours BSD [testé]. D'où « Avoid its use: use sigaction(2) instead » [man signal(2)].
5. Avec `SA_SIGINFO`, le handler reçoit un `siginfo_t` ; pour un signal envoyé par `kill`, `si_pid` est le PID de l'expéditeur [man sigaction(2) ; testé, expérience 09].
6. Un handler **interrompt** les attentes : `pause()` et `usleep()` rendent -1 avec EINTR, `sleep()` rend les secondes restantes, même avec `SA_RESTART` [man signal(7) ; testé, expérience 07].
7. Le handler doit être posé **avant** que les signaux arrivent : sinon, action par défaut (concept 3) [déduit].
8. Un même handler peut servir pour SIGUSR1 et SIGUSR2 : son argument `sig` dit lequel est arrivé [man sigaction(2) ; testé, expérience 03].

**Man pages** : `sigaction(2)` (DESCRIPTION en entier, `siginfo_t`), `sigsetops(3)`, `signal(2)` (« Portability »), `signal(7)` (« Interruption of system calls and library functions by signal handlers »).

**Expériences**
1. `compte.c` (03) : 5 SIGUSR1 puis 3 SIGUSR2 depuis le shell, espacés de 0,1 s → `SIGUSR1 recus : 5`, `SIGUSR2 recus : 3`. Le programme attend son tour avec `pause()` et finit sur SIGTERM. [testé, trois plateformes, 6 essais sur 6]
2. `deux_fois.c` (10) : `signal()` puis deux SIGUSR1 → `handler appele 2 fois` ; recompilé avec `-std=c99 -D_POSIX_C_SOURCE=200809L` → `status 138`. [testé ; macOS : 2 fois dans les deux cas]
3. `qui.c` (09) : `SA_SIGINFO`, deux SIGUSR1 (du shell, puis d'un `sh -c`) → `SIGUSR1 envoye par le PID <PID du shell>` puis `<PID du sh>`. [testé, trois plateformes ; décision §5.B.2]
4. `interrompu.c` (07) : un SIGUSR1 toutes les 0,5 s → `sleep(5) a rendu 4`, `usleep(3000000) a rendu -1 (Interrupted system call)`, `pause() a rendu -1 (Interrupted system call)`, 1,5 s en tout. [testé ; macOS : `sleep(5) a rendu 5`]

**Atelier interactif** : « Le standard téléphonique ». Le programme principal avance ligne par ligne ; l'étudiant envoie SIGUSR1 ou SIGUSR2 à n'importe quel moment ; l'atelier montre le saut vers le handler, le masque appliqué pendant le handler, le retour, et ce que rendent `pause`/`sleep`/`usleep` interrompus. À défaut, les expériences 1 et 4 en étapes.

**Quiz**
1. *Pendant le handler de SIGUSR1, un second SIGUSR1 arrive. Est-il exécuté tout de suite ?* **Non** (bloqué), sauf avec `SA_NODEFER`.
2. *Quel champ remplir pour recevoir le PID de l'expéditeur ?* `sa_sigaction`, avec `SA_SIGINFO` dans `sa_flags`.
3. *`usleep(500000)` est interrompu par un signal au bout de 0,1 s. Que rend-il ?* **-1**, `errno` = EINTR.
4. *Pourquoi préférer `sigaction` à `signal` ?* La sémantique de `signal` change selon le système et les options de compilation.

**Défi modification en soutenance** : « Fais afficher par le serveur le PID du client au début de chaque message » ou « remplace ton appel à `signal` par `sigaction` (ou l'inverse) sans changer le comportement ».

**Ressources** : R4, R7, R8, R11.

---

### Concept 5 : Ce qu'un handler a le droit de faire

**À comprendre**
1. Le handler peut interrompre le programme **n'importe où**, y compris au milieu d'un `malloc` ou d'un `printf` [man signal-safety(7)].
2. Il ne doit appeler que des fonctions **async-signal-safe**. Parmi celles du sujet : `write`, `kill`, `getpid`, `pause`, `sleep`, `sigaction`, `signal`, `sigemptyset`, `sigaddset`. **Pas** `malloc`, `free`, `exit`, `usleep`, ni `printf` [man signal-safety(7) ; 1.3]. `ft_printf` : à juger selon son code (tampon `static`, `malloc`) [déduit].
3. Ce qui arrive sinon n'est pas reproductible : au banc, `printf` dans un handler pendant que `main` fait `printf` a donné des lignes **en double** et abîmées (amd64) et un programme **bloqué** (arm64, macOS) (16) [testé ; `verif: null`].
4. Le standard C : le comportement est indéfini si le handler touche une variable statique « other than by assigning a value to an object declared as volatile sig_atomic_t » [N1570 7.14.1.1p5]. POSIX ajoute la liste des fonctions sûres [man signal-safety(7)]. Incrémenter (`n++`) lit la variable avant de l'écrire : c'est plus que ce que le standard C garantit ; ça marche au banc et c'est courant, mais la forme la plus sûre reste l'affectation [N1570 ; testé ; déduit ; §5.A.6].
5. `volatile` dit au compilateur que la variable peut changer sans qu'il le voie ; `sig_atomic_t` est un entier lu et écrit d'un seul coup (« accessed as an atomic entity, even in the presence of asynchronous interrupts ») [N1570 7.14p2, 6.7.3]. Sans `volatile`, en `-O2` : gcc reste bloqué dans `while (!g_recu) ;`, clang supprime la boucle et n'attend pas du tout (06) [testé].
6. La **globale unique** : le handler ne reçoit que le numéro du signal (et un `siginfo_t`) ; pour que le reste du programme sache ce qui est arrivé, il faut une variable visible des deux, donc globale. C'est la justification attendue par « Ask for explanations » [fiche ; déduit]. minishell a la même règle, avec la même raison (carte minishell concept 6).
7. Garder le handler court : noter, et laisser le programme principal faire le travail [codequoi R11 ; man signal-safety(7) « the first choice is taken »]. Sauvegarder et restaurer `errno` si le handler appelle une fonction qui peut le changer [man signal-safety(7)].

**Man pages** : `signal-safety(7)` (DESCRIPTION en entier, la liste, « errno »), N1570 7.14 et 7.14.1.1 (R10).

**Expériences**
1. `attente.c` (06) : compilé en `-O2` sans `volatile` → `toujours dans la boucle 1 s apres le signal` (gcc) ; avec `-D AVEC_VOLATILE` → `signal vu, fin`. [testé, amd64 et arm64]
2. Même source avec clang (`clang -O2`, au banc arm64 ou sur macOS) sans signal du tout → `pret` puis `signal vu, fin` immédiatement : la boucle a disparu. [testé, clang 14 et Apple clang 17]
3. Lire `objdump -d` de la version gcc sans `volatile` : la variable est lue **une fois**, avant une boucle sans fin. [à faire par l'étudiant ; déduit]
4. `non_sur.c` (16) : à lire, pas à lancer en vérification (non déterministe, peut bloquer). [testé, résultats en 2.3]

**Atelier interactif** : « Le handler indiscret ». Le programme principal est au milieu d'un `printf` (tampon à moitié rempli, compteur à moitié mis à jour) ; l'étudiant déclenche un handler qui fait `printf` à son tour et voit le tampon se corrompre ou le verrou se bloquer ; puis il remplace le handler par « écrire 1 dans une variable » et voit que plus rien ne casse. À défaut, les expériences 1 et 2.

**Quiz**
1. *`malloc` est-il async-signal-safe ?* **Non**.
2. *`write` l'est-il ?* **Oui**.
3. *Sans `volatile`, que peut faire gcc en `-O2` d'une boucle qui attend qu'un handler change une variable ?* Lire la variable une seule fois : la boucle ne finit jamais.
4. *Pourquoi le sujet tolère-t-il une globale ?* Le handler n'a pas d'autre moyen de transmettre ce qu'il a vu au reste du programme.

**Défi modification en soutenance** : « Ajoute un compteur de signaux reçus, affiché à la fin de chaque message, sans ajouter de deuxième globale ».

**Ressources** : R5, R10, R11, R13 (minishell concept 6).

---

### Concept 6 : Les signaux standard ne font pas la queue

**À comprendre**
1. Entre son envoi et son exécution, un signal est **en attente** (pending) ; tant qu'il est bloqué, il reste en attente [man signal(7) « Signal mask and pending signals »].
2. « Standard signals do not queue. If multiple instances of a standard signal are generated while that signal is blocked, then only one instance of the signal is marked as pending » [man signal(7)]. Il y a **une case par signal**, pas un compteur [déduit].
3. Démonstration déterministe (04) : un handler qui s'envoie 5 fois son signal pendant son premier appel est appelé **2 fois** en tout ; avec `SA_NODEFER`, **6 fois** ; un signal temps réel (SIGRTMIN), **6 fois** [testé]. Les signaux temps réel sont mis en file, mais **non autorisés** (seulement SIGUSR1 et SIGUSR2) [sujet ; man signal(7)].
4. Sans blocage aussi : si l'expéditeur envoie plus vite que le récepteur n'est exécuté, les signaux se fusionnent. 1 000 `kill` en rafale → 2 à 20 reçus (amd64), 53 à 68 (arm64), 40 à 428 (macOS) (14) [testé]. Le nombre change à chaque essai [testé].
5. L'**ordre** est perdu quand deux signaux différents sont en attente ensemble : le handler de SIGUSR2 s'exécute d'abord, quel que soit l'ordre d'envoi (sa_mask vide) ; SIGUSR1 d'abord si chacun bloque l'autre (05) [testé ; man signal(7) « unspecified »].
6. Le `siginfo_t` d'un signal fusionné est celui de la **première** occurrence [man signal(7)] : si deux expéditeurs envoient le même signal, l'un des deux disparaît sans trace [déduit].
7. Question que la page pose et **ne résout pas** : *puisque deux signaux identiques envoyés trop vite n'en font qu'un, comment l'expéditeur peut-il être sûr que chaque signal a été vu ?* Lien avec le concept 8 (et l'encadré du sujet : « Bonus time? »).

**Man pages** : `signal(7)` (« Signal mask and pending signals », « Queueing and delivery semantics for standard signals », « Real-time signals »), `sigaction(2)` (`SA_NODEFER`).

**Expériences**
1. `fusion.c` (04) : `SIGUSR1 : handler appele 2 fois`, `SIGUSR1 + SA_NODEFER : 6 fois`, `SIGRTMIN (temps reel) : 6 fois`. Prédire avant. [testé ; macOS : pas de ligne SIGRTMIN]
2. `rafale.c` + `compte.c` (14) : 1 000 SIGUSR1 d'affilée → un nombre **inférieur à 1 000**, différent à chaque essai. Une vérification de page ne peut porter que sur « moins de 1 000 ». [testé]
3. `ordre.c` (05) : les quatre lignes « envoyes … : vus … ». [testé, trois plateformes ; utilise `sigprocmask`, non autorisé dans le projet, pour fabriquer la situation]
4. Variante à faire : remplacer la rafale C par une boucle bash de 1 000 `kill` : plus de signaux arrivent (500 à 970), mais toujours pas tous. [testé]

**Atelier interactif** : « La boîte à un seul jeton ». Deux cases, SIGUSR1 et SIGUSR2, qui ne peuvent contenir qu'un jeton chacune ; l'expéditeur pose des jetons à la vitesse choisie par un curseur, le récepteur les retire à son rythme ; un compteur « envoyés / vus » montre la perte, et l'ordre de sortie quand les deux cases sont pleines. L'atelier ne propose pas de remède. À défaut, les expériences 1 et 2.

**Quiz**
1. *SIGUSR1 est bloqué ; on l'envoie 5 fois puis on le débloque. Combien de fois le handler tourne-t-il ?* **Une**.
2. *Même question avec un signal temps réel.* **Cinq**.
3. *SIGUSR2 puis SIGUSR1 sont en attente ensemble. L'ordre d'exécution est-il garanti ?* **Non**.
4. *1 000 SIGUSR1 envoyés d'affilée : combien de handlers au minimum ?* **Un** ; le nombre réel varie.

**Défi modification en soutenance** : « Fais afficher par le serveur, à la fin d'un message, le nombre de signaux reçus, et compare avec le nombre que le client pense avoir envoyés ».

**Ressources** : R3, R4, R12.

---

### Concept 7 : Un octet, huit bits : `od`, hexadécimal et opérateurs

**À comprendre**
1. Un `char` est un **octet** : 8 bits, 256 valeurs [N1570 5.2.4.2.1 `CHAR_BIT` ; déduit pour « 8 » sur les plateformes du banc]. `A` vaut 65, soit `0x41`, `0101` en octal [testé, `od`].
2. L'hexadécimal se lit par groupes de 4 bits : `0x41` = `0100 0001` ; `0xc3` = `1100 0011` [déduit].
3. Les opérateurs de bits : `>>` (décaler à droite), `<<` (à gauche), `&` (garder certains bits), `|` (en ajouter), `^` (en inverser) [N1570 6.5.7, 6.5.10-12]. On les essaie dans bash sur des **droits de fichier**, qui sont déjà des bits : `0754` → `(m >> 6) & 7` = 7 (propriétaire), `(m >> 3) & 7` = 5, `m & 7` = 4, `m & 0100` = 64 (non nul : exécutable par le propriétaire) [testé, expérience 17].
4. **Le signe de `char`** : un octet ≥ 0x80 lu dans un `char` vaut -61 sur amd64 et macOS, 195 sur Linux arm64 ; dans un `unsigned char`, 195 partout (12) [testé ; N1570 6.2.5p15]. Décaler à droite une valeur négative n'est pas défini de la même façon partout (« implementation-defined », N1570 6.5.7p5) [man ; déduit]. C'est un piège pour tout ce qui manipule les bits d'un octet non ASCII.
5. Avec deux signaux possibles, chaque signal porte une information binaire ; un octet en demande au moins 8, et 100 caractères au moins 800 : moins de 1,25 ms par signal pour rester sous la seconde [déduit ; sujet].
6. Questions que la page pose et **ne résout pas** : *dans quel ordre envoyer les bits d'un octet ? Comment le récepteur sait-il qu'il a reçu un octet entier ? Comment sait-il que la chaîne est finie ?* (Indice à chercher soi-même : comment une chaîne C se termine-t-elle ?)

**Man pages** : `od(1)` (`-t x1`, `-t o1`, `-t u1`), `ascii(7)`, `bash(1)` (« ARITHMETIC EVALUATION »), `chmod(1)`.

**Expériences**
1. `11-utf8.sh` (dernière ligne) : `printf 'A' | od -An -to1 -tu1` → `101 65`. Écrire `0x41` en binaire à la main, puis vérifier avec `ascii(7)`. [testé]
2. `17-bits.sh` : les droits `0754` décortiqués par `>>` et `&` ; `chmod 754 f && stat -c '%a %A' f` → `754 -rwxr-xr--`. Prédire chaque ligne avant. [testé, amd64 et arm64 ; macOS sans `stat -c`]
3. `signe.c` (12) : `./signe é` → `char -61, unsigned char 195` (amd64), `char 195` (arm64). [testé, trois plateformes]

**Atelier interactif** : « Le tableau d'interrupteurs ». Huit interrupteurs qui forment un octet ; l'étudiant voit en direct la valeur décimale, hexadécimale, le caractère ASCII et le résultat de `>>`, `&`, `|` choisis dans une liste. Pas de lien avec des signaux. À défaut, l'expérience 2.

**Quiz**
1. *`0x41` en binaire ?* `01000001`.
2. *Que vaut `(0754 >> 3) & 7` ?* **5**.
3. *Le premier octet de `é` lu dans un `char` sur le cluster (x86_64) ?* **-61** (un `char` y est signé).
4. *Combien de signaux au minimum pour 100 caractères ASCII, avec deux signaux possibles ?* **800**.

**Défi modification en soutenance** : « Fais afficher par le serveur, en plus du message, la valeur hexadécimale de chaque octet reçu ».

**Ressources** : R10, R13 (libft), R9.

---

### Concept 8 : Se synchroniser : attendre, laisser du temps, confirmer

**À comprendre**
1. Le problème, mesuré au concept 6 : un expéditeur trop rapide perd des signaux. L'expéditeur doit donc **ralentir** ou **savoir** quand le récepteur est prêt [testé ; déduit].
2. **Laisser du temps** (un `usleep` entre deux signaux) dépend de la machine : dans la VM Docker, aucun `usleep` ne dure moins d'environ 1 ms ; sur macOS, `usleep(100)` dure environ 156 µs (15). Une valeur qui marche sur un poste peut être trop courte (signaux perdus) ou trop longue (message trop lent) sur un autre [testé ; man usleep(3) ; déduit].
3. Un `usleep` **s'arrête** dès qu'un handler s'exécute (EINTR) : il ne garantit pas une durée minimale si des signaux arrivent pendant l'attente (07) [testé ; man signal(7)].
4. **Attendre un signal** avec `pause()` a une course classique : le programme vérifie sa variable, voit « rien reçu », et le signal arrive **entre** la vérification et l'appel à `pause()` ; `pause()` attend alors le signal suivant, qui ne viendra peut-être jamais [man pause(2) ; déduit]. La fonction faite pour ça, `sigsuspend`, n'est pas autorisée [1.3]. Rien de stable à montrer au banc : explication seulement (`verif: null`).
5. Pour répondre à quelqu'un, il faut son PID : `si_pid` le donne dans un handler `SA_SIGINFO` (concept 4) [man sigaction(2) ; testé].
6. Ce que le **bonus** appelle accusé de réception : « The server must acknowledge each received message by sending a signal to the client » [sujet] ; la fiche : « The server acknowledges every message received by sending back a signal to the client. » [fiche]. Par **message** [sujet ; déduit].
7. Questions que la page pose et **ne résout pas** : *quand le client sait-il qu'il peut envoyer le signal suivant ? Que se passe-t-il si la réponse du serveur arrive avant que le client ait posé son handler ? Si le client est tué en plein message, dans quel état est le serveur pour le client suivant ?*

**Man pages** : `pause(2)`, `usleep(3)`, `sleep(3)`, `signal(7)` (« Interruption of system calls »), `sigaction(2)` (`si_pid`).

**Expériences**
1. `dodo.c` (15) : 1 000 × `usleep(d)` pour d = 0, 1, 10, 50, 100, 1000, sur **son** poste. Au banc : ≈ 1 000 à 1 100 ms pour d ≤ 100, ≈ 2 100 ms pour 1000 ; macOS : 6, 20, 80, 156, 1 500 ms. Ordre de grandeur seulement (`verif: null`). [testé]
2. `interrompu.c` (07) : un `usleep(3000000)` coupé au bout de 0,5 s. [testé]
3. Sur papier : dessiner la frise « je vérifie la variable » → « le signal arrive » → « j'appelle pause() » et dire combien de temps le programme attend. [déduit]

**Atelier interactif** : « Le talkie-walkie ». Deux personnages sur une frise du temps ; l'étudiant règle la vitesse de l'un et le temps de réaction de l'autre, et choisit une stratégie : « j'attends un temps fixe » ou « j'attends une réponse ». L'atelier montre les signaux perdus, la course `pause()`, et une réponse qui arrive avant qu'on l'écoute. Il ne montre ni bits ni octets, et ne donne pas de protocole complet. À défaut, l'expérience 3 en étapes.

**Quiz**
1. *Un `usleep(100)` dure-t-il 100 µs ?* **Au moins** 100 µs, et souvent bien plus (ou moins s'il est interrompu).
2. *`pause()` peut-il attendre indéfiniment alors que le signal attendu a déjà été reçu ?* **Oui**, s'il est arrivé juste avant l'appel.
3. *Le bonus demande-t-il un accusé de réception par signal ?* **Non** : par message.
4. *Comment le serveur connaît-il le PID du client ?* Par `si_pid` (`SA_SIGINFO`).

**Défi modification en soutenance** : « Fais afficher par le client “message reçu par le serveur” quand l'accusé de réception arrive, et un message d'erreur s'il n'arrive pas dans les 5 secondes ».

**Ressources** : R3, R4, R8, R12.

---

### Concept 9 : Unicode et UTF-8 : des caractères de plusieurs octets

**À comprendre**
1. UTF-8 code chaque caractère sur **1 à 4 octets** : `A` → `41` ; `é` → `c3 a9` ; `€` → `e2 82 ac` ; `🙂` → `f0 9f 99 82` [man utf-8(7) ; testé].
2. Les caractères ASCII gardent leur octet unique ; les autres n'utilisent que des octets ≥ 0x80 : « no ASCII byte can appear as part of another character and there are no problems with, for example, '\0' or '/' » [man utf-8(7)]. Une chaîne UTF-8 se termine donc par `'\0'` comme une autre [déduit].
3. Le premier octet annonce la longueur (`110xxxxx` : 2 octets, `1110xxxx` : 3, `11110xxx` : 4), les suivants commencent par `10` [man utf-8(7)].
4. `wc -c` compte les octets, `wc -m` les caractères **selon la locale** : `é€🙂` → 9 octets ; 3 caractères en `C.UTF-8`, 9 en `C` [testé].
5. Le terminal assemble les octets : `printf '\303'` puis `printf '\251'`, deux écritures séparées, affichent `é` [testé].
6. Un octet ≥ 0x80 dans un `char` est **négatif** sur x86_64 (concept 7) [testé].
7. Question que la page pose et **ne résout pas** : *ton programme traite-t-il des caractères ou des octets ? Que faut-il changer, ou ne pas changer, pour qu'un emoji arrive intact ?*

**Man pages** : `utf-8(7)` (« Properties », « Encoding »), `unicode(7)`, `locale(7)`.

**Expériences**
1. `11-utf8.sh` : octets et nombre d'octets de `A`, `é`, `€`, `🙂` ; `wc -c` et `wc -m` selon la locale ; `é` écrit en deux fois. [testé, trois plateformes]
2. `signe.c` (12) : `./signe é`. [testé]
3. Sur son poste : `echo $LANG`, puis `printf 'é' | wc -m` : le résultat dépend de la locale du terminal. [à faire par l'étudiant ; la locale du cluster est [à vérifier]]

**Atelier interactif** : « Le découpeur ». L'étudiant tape un texte avec accents et emojis ; l'atelier affiche chaque octet en hexadécimal et en binaire, colorie les octets de tête et de suite, et compte octets et caractères. À défaut, l'expérience 1.

**Quiz**
1. *Combien d'octets pour `€` en UTF-8 ?* **3**.
2. *Un caractère non ASCII peut-il contenir l'octet `0x00` ?* **Non**.
3. *`printf 'é€🙂' | wc -c` ?* **9**.
4. *Un octet qui commence par `10` en binaire est-il le début d'un caractère ?* **Non** : c'est un octet de suite.

**Défi modification en soutenance** : « Fais afficher par le serveur le nombre de caractères **et** le nombre d'octets de chaque message reçu ».

**Ressources** : R9, R10, R14 (test emojis).

---

## 5. Incertitudes et décisions

### Règle anti-corrigé (appliquée à toute la carte et aux futures pages)

- Les expériences envoient des signaux avec le `kill` du shell ou avec `kill(2)` à des programmes qui **comptent** des signaux, **affichent** leur expéditeur, ou **s'envoient** des signaux à eux-mêmes. Aucun programme de la carte ne fait correspondre SIGUSR1 et SIGUSR2 à 0 et 1, ne découpe un octet en bits en C, ne reconstruit d'octet ni de chaîne, n'attend une réponse avant d'envoyer la suite.
- Les bits se montrent avec `od` et l'arithmétique de bash sur des droits de fichier, jamais sur un caractère qu'on enverrait.
- Les pages posent les questions de conception (ordre des bits, fin d'octet, fin de chaîne, quand envoyer le suivant) **sans y répondre**.
- Un programme dont le comportement dépend de l'ordonnanceur ou du temps (rafale, `printf` dans un handler, précision de `usleep`, course `pause`) est **expliqué** avec les résultats du banc, sans vérification de valeur (`verif: null`), ou vérifié seulement sur une propriété stable (« moins de 1 000 »).

### 5.A Incertitudes factuelles

1. **Feuille de correction actuelle** : la seule copie publique est une capture de décembre 2022 (en français ; transcription en anglais). La fiche v5.0 peut avoir ajouté la modification en soutenance, le README, un test de vitesse ou de PID invalide. **À vérifier sur l'intra.**
2. **Versions v3 et v4** du sujet : non trouvées ; l'écart v2 → v5.0 est connu, les étapes intermédiaires non.
3. **Temps** : toutes les durées viennent de la VM Docker (`usleep` jamais sous ~1 ms, amd64 comme arm64) ou de macOS. Sur un Linux natif, `usleep` est beaucoup plus fin (ordre de grandeur attendu : quelques dizaines de µs de plus que demandé) [à vérifier sur un poste du cluster]. Ne citer aucune durée comme celle du cluster.
4. **Rafale** : le nombre de signaux reçus dépend de l'émulation (amd64 sous Rosetta : 2 à 20 sur 1 000 ; arm64 natif : 53 à 68), de la machine et de l'essai. Ne citer que « moins de 1 000 ».
5. **`printf` dans un handler** (16) : lignes en double sous Rosetta, blocage en natif (arm64, macOS). Le blocage observé est un futex (verrou de stdio) [lu dans `ps -o wchan`]. Les deux symptômes sont réels, aucun n'est garanti.
6. **`n++` dans un handler** : le standard C ne garantit que l'**affectation** d'une `volatile sig_atomic_t` (N1570 7.14.1.1p5) ; les programmes du banc (03, 04, 05) incrémentent un compteur, ce qui lit la variable. Ça marche au banc et c'est un usage répandu, mais c'est au-delà du texte du standard. Les pages le disent dans le concept 5.
7. **`sig_atomic_t`** : `int` au banc (glibc) ; sa plage n'est garantie que de -127 à 127 (ou 0 à 255) par le standard (N1570 7.20.3) [lu]. Un compteur qui dépasse cette plage n'est pas portable en théorie.
8. **Ordre de deux signaux en attente** (05) : même résultat sur les trois plateformes, mais « unspecified » selon signal(7). L'explication par l'empilement des handlers est [déduit].
9. **Message « User defined signal 1 »** : affiché par un bash 5.1 **interactif** (via `script`), pas par `bash -c` ni dans un pipeline ; macOS bash 3.2 l'affiche même en `bash -c`. Le shell des postes (zsh ?) n'a pas été essayé [à vérifier].
10. **`pid_max`** : 99999 dans la VM Docker ; Ubuntu 22.04 natif en 64 bits utilise souvent 4 194 304 [à vérifier sur le cluster]. Sans effet sur les pages, qui ne citent pas de PID.
11. **Exécutables bonus** : le sujet ne dit pas s'ils s'appellent `client`/`server` ou `client_bonus`/`server_bonus` [à vérifier sur la fiche actuelle].
12. **Locale du cluster** : `wc -m` en dépend ; non connue [à vérifier].
13. **Testers non lus** : sailingteam4, MalwarePup, The-Tests-at-the-End-of-the-Universe, Stafpecc, gecarval, Univers42, etc.
14. **Man pages** : toutes les citations viennent des paquets `manpages` et `manpages-dev` 5.10-1ubuntu1 (extraits au banc le 2026-11-07) ; les liens pointent vers manpages.ubuntu.com/jammy (même version). N1570 : 7.14p2, 7.14.1.1p5, 5.1.2.3p5, 6.2.5p15 (« either signed char or unsigned char »), 6.5.7p5 (décalage à droite d'une valeur négative : « implementation-defined »), 7.20.3p3 (plage de `sig_atomic_t`) et 7.22.1p1 (`atoi` : « If the value of the result cannot be represented, the behavior is undefined ») relus dans le texte ; 5.2.4.2.1, 6.5.10-12 et 6.7.3 cités d'après leur objet.
15. **Le banc des pages et un programme qui bloque** : en lançant l'expérience 16 en arm64, le conteneur a continué à tourner après l'arrêt du client `docker` (il a fallu `docker kill`). Une vérification de page qui peut bloquer doit donc porter son propre `timeout` dans la commande, sinon le délai de 20 s du banc arrête le client sans arrêter le conteneur [testé avec un délai externe ; déduit pour `npm run docs:verifier`].
16. **Réponses des quiz** : toutes celles qui portent sur un original (`kill`, `sigaction`, `signal`, `pause`, `usleep`, `od`, `wc`, gcc, clang) sont mesurées ou lues dans le man. Celles qui portent sur le projet (« une globale », « in a row », « par message ») viennent du sujet ou de la fiche ; aucune ne tranche un point où le sujet se tait.

### 5.B Décisions ouvertes pour l'auteur (proposition entre parenthèses)

1. **Jusqu'où aller sur la synchronisation (concept 8)** : la page explique pourquoi un délai fixe est fragile, la course `pause()`, `si_pid`, et pose la question « quand envoyer le signal suivant ? » sans y répondre. Faut-il nommer l'idée d'une réponse **par signal** (ce que font la plupart des projets réussis), ou la laisser à l'étudiant ? (Proposition : la laisser ; c'est le cœur du projet.)
2. **`si_pid` (expérience 09)** : c'est le mécanisme qui permet de répondre au client. La page le montre sur un programme qui affiche l'expéditeur, sans jamais répondre. (Proposition : garder ; c'est dans `sigaction(2)` et l'étudiant le trouvera en lisant le man de la fonction autorisée.)
3. **Le serveur peut-il signaler le client dans la partie obligatoire ?** Le sujet ne l'interdit pas (« exclusively use UNIX signals », sans sens imposé) et le bonus parle d'accusé « for each received message ». (Proposition : le dire tel quel, sans conseiller.)
4. **« é écrit en deux fois » (concept 9, expérience 11)** : montre qu'un terminal assemble les octets, ce qui répond presque à la question du bonus Unicode. (Proposition : garder, en le présentant comme une propriété du terminal, et poser la question « que faut-il changer ? » sans réponse.)
5. **`sigprocmask` dans l'expérience 05** : la fonction n'est pas autorisée ; elle sert seulement à fabriquer deux signaux en attente ensemble. (Proposition : garder, avec un encadré « non autorisée dans le projet ».) Même question pour SIGRTMIN dans l'expérience 04.
6. **Noms des exécutables bonus** : à confirmer sur la fiche actuelle avant d'écrire la Vue d'ensemble (5.A.11).
7. **Nombre de pages** : 9, comme proposé. Une 10ᵉ page « Arguments et erreurs du client » (validation du PID, `kill(pid, 0)`, `atoi`) est possible ; pour l'instant c'est une partie du concept 3. (Proposition : 9.)
8. **Page de vitesse** : l'encadré « 100 characters » et le calcul « 800 signaux, < 1,25 ms chacun » sont dans les concepts 1 et 7 ; aucune page ne donne de valeur de `usleep`. (Proposition : ne jamais en donner.)

### 5.C Errata et décisions prises en écrivant les pages (2026-11-07)

**Rulings du contrôleur sur 5.B** (appliqués dans les 9 pages, à relire par l'auteur dans la PR) :

1. **Synchronisation sans réponse** (5.B.1) : `synchronisation-accuse-reception` explique le délai fixe fragile, `usleep` interrompu, la course « je vérifie puis j'attends » (`pause()`), ce que le bonus appelle accusé de réception (« for each received message »), et finit sur « Quand peut-il envoyer le suivant ? » **sans nommer** de réponse par signal.
2. **`si_pid` sans réponse** (5.B.2) : montré par `qui.c` (`sigaction-et-handler`), qui affiche l'expéditeur et ne lui envoie jamais rien.
3. **Le serveur peut signaler le client** (5.B.3) : dit tel quel, sans conseil.
4. **« é écrit en deux fois »** (5.B.4) : gardé dans `unicode-utf8` comme propriété du terminal, suivi de « que faut-il changer ? » sans réponse.
5. **Encadrés « non autorisée dans le projet »** (5.B.5) : `sigprocmask` (`bloque.c`, `ordre.c`, exp. 05) et SIGRTMIN (`-D TEMPS_REEL`) dans `signaux-non-mis-en-file`, avec la citation « You can only use these two signals: SIGUSR1 and SIGUSR2. » ; `printf`/`fflush` des programmes du banc signalés de même dans `vue-ensemble`.
6. **Exécutables bonus** (5.B.6) : aucune page n'affirme leurs noms (5.A.11 reste ouvert).
7. **9 pages** (5.B.7) : la validation du PID reste dans `signaux-et-kill` (questions sans réponse, aucun code de validation).
8. **Aucune valeur de `usleep`** (5.B.8) : confirmé ; le budget « 1 250 µs par signal au plus » de `octets-et-bits` est suivi de l'encadré « ce budget n'est pas un délai à attendre ».
9. **Phrases-ponts retirées** : la relecture de `synchronisation-accuse-reception` a trouvé trois phrases propres à la page (« deux leviers : ralentir, ou savoir quand le récepteur a fini avec le signal précédent », « l'autre levier : attendre qu'un signal arrive », « une seconde de réaction par signal est des centaines de fois trop lente ») qui, mises bout à bout avec `si_pid` et 5.B.3, reconstruisaient « le serveur répond à chaque signal ». Retirées (6180de5), plus une quatrième par l'auteur. Règle pour les futures pages : chaque morceau autorisé peut rester, mais **aucune phrase de liaison** ne doit fixer la granularité au signal ni rattacher l'attente à un signal du récepteur.
10. **Extraction hexadécimale retirée** : `195 >> 4` → `0xc`, « le premier chiffre de `c3` », isolait un chiffre de l'octet de `é` (la moitié du défi d'affichage hexadécimal) ; le signe se montre maintenant sans valeur qui ait un sens en hexadécimal (e365727).
11. **Lien écarté retiré** : `processus-et-pid` liait tdanielsousa/minitalk_tester (§3.2) ; le tester est cité comme convention, sans lien (815fbc7).
12. **Outils de l'index** : ThibaudM13 (R14), `signal(7)` (R3), `sigaction(2)` (R4), `signal-safety(7)` (R5), `kill(2)` (R6), codequoi (R11, avec ses réserves notées en §3.1).
13. **Synchronisation reconstituée entre les pages** (relecture finale, C1) : quatre morceaux dispersés redonnaient « le serveur répond à chaque signal ». Corrigés : la question de `signaux-non-mis-en-file` ne fixe plus la granularité au signal (« comment l'expéditeur peut-il être sûr que ce qu'il envoie arrive ? ») ; `synchronisation-accuse-reception` ne répète plus « dans la partie obligatoire ? » après `si_pid` (le fait reste dit une seule fois, dans la Vue d'ensemble, ruling 3) ; l'encadré de `sigaction-et-handler` qui reliait `si_pid` au sens des signaux est supprimé ; `handler-async-signal-safe` ne souligne plus que `kill` est dans la liste des fonctions sûres (la liste reste). Les rulings 1 à 3 ne changent pas : `si_pid` montré sans réponse, « le serveur peut signaler le client » dit tel quel dans la Vue d'ensemble, « Quand peut-il envoyer le suivant ? » sans réponse. Laissé à l'auteur : « ce qui compte se passe chez le récepteur. A-t-il eu la main ? » (`synchronisation-accuse-reception`, délai fixe) et le conseil d'architecture du handler (`handler-async-signal-safe`, section globale).
14. **Fin de message** (I1) : l'indice « comment une chaîne C se termine-t-elle ? » est retiré de `octets-et-bits` ; la question « Quand la chaîne est finie » reste seule. L'absence d'octet nul dans un caractère UTF-8 reste un fait de `unicode-utf8`, sans lien vers la fin de message.
15. **Signe de `char`** (I3) : montré comme un fait (`signe.c`, quiz), sans indice vers un type ni vers un correctif. Retirés : « Un octet lu dans un `char` signé, puis décalé, ne donne donc pas forcément ce que tu attends. Quel type veux-tu… ? » (`octets-et-bits`), « rangé dans un `char` signé » de la question « Et é », « Où ton code range-t-il un octet, et dans quel type ? » (`unicode-utf8`). La démonstration `decale-negatif` (`>>` sur −61 et 195 en bash, N1570 6.5.7p5) et son paragraphe d'introduction sont retirés aussi : ils reliaient le décalage au signe d'un `char`. Les opérateurs restent montrés sur des droits de fichier ; le banc passe de 41 à 40 `verif`.
16. **Attentes des `verif`** : l'attente de `pret` de la Vue d'ensemble est bornée (50 essais) et échoue explicitement (`compte ne demarre pas`) ; `attentes-interrompues` (`sigaction-et-handler`) porte une garde `(sleep 15; kill -KILL $p)` avant `wait`. Application de l'erratum 7.

**Errata de cette carte** (les pages font foi) :

1. **« 800 signaux pour 100 caractères ASCII »** (§2.3, concept 7 point 5, quiz 4) : faux tel quel. Un caractère ASCII n'a que 128 valeurs, 7 signaux suffiraient. Le minimum de 8 vaut pour un octet **quelconque** (256 valeurs, `é` compris), ce dont le serveur a besoin. La page dit « au moins 8 signaux pour un octet quelconque », et la question du quiz porte sur « 100 octets, chacun pouvant prendre ses 256 valeurs ».
2. **`compte.c` (03, 14) et la course `pause()`** : la note de l'annexe A (« sans effet grâce aux 0,1 à 0,3 s ») ne tient pas sous charge. Mesuré pendant la relecture de `vue-ensemble` : 2 échecs sur 12 (blocage jusqu'au délai du banc) avec 32 boucles actives. La plupart des programmes des pages attendent avec `sleep(1)` en boucle (un signal attrapé l'interrompt, la boucle relit la globale). `pause()` reste là où la course est le sujet, et dans deux programmes que la commande arrête sans condition : `attend p` (`processus-et-pid`, SIGTERM) et le `compte.c` de la rafale (`signaux-non-mis-en-file`, SIGTERM répété puis SIGKILL).
3. **`attente.c` (06)** : le `kill -0 $p` une seconde après le signal est fragile sous charge. La page attend 5 s puis `kill -KILL` et `wait` (status 137).
4. **`ShdPnd` dans `/proc`** (expérience propre à `signaux-non-mis-en-file`, absente de l'annexe) : un `sh` gelé dont l'enfant `sleep 1` se termine reçoit SIGCHLD, et le bit 17 (`0x10000`) s'ajoute à la ligne attendue (21/22, puis de nombreux échecs sur 150 sous charge). Corrigé par `sleep 30`, `pkill -KILL -P $p` et une attente bornée de l'état `T` avant l'envoi (b065a6a) : 0 échec sur 150.
5. **`existe.c` (08), `kill(-1, 0)`** : ESRCH seulement si l'appelant est seul dans le conteneur. La page garde un `sleep 30 &` vivant (le PID du shell vaut 1 dans le conteneur), et `kill(-1, 0)` rend alors **0** ; la page s'en sert (« avec SIGUSR1, il serait mort, et tous les autres processus »).
6. **PID recyclés** (concept 2 point 3) : « en montant puis repart du bas » et « il revient toujours » sont des déductions ; la page ne garde que ce qui est testé (un numéro libéré peut être réattribué ; `pid_max` = 99 999 dans la VM Docker du banc).
7. **Attentes bornées** : toute attente de `pret` dans une commande vérifiée est une boucle bornée (`for i in $(seq 50) … break`), jamais un `until` sans fin ; une commande qui peut bloquer porte sa garde (`(sleep 20; kill -KILL $p) &`), conformément à 5.A.15.
8. **`sleep` et `SA_RESTART`** : la carte (§2.3) distingue bien `pause`/`usleep` (« never restarted… ») de `sleep` (« the number of seconds remaining ») ; une première version de `sigaction-et-handler` les confondait, corrigée (d548b9e). Pas un erratum de la carte, une règle de citation.

---

## Annexe A : programmes du banc

Chaque expérience est **une seule commande** `bash --posix -c`, telle qu'une vérification de page la lancerait : elle se place dans `"$(mktemp -d)"`, écrit ses sources par heredoc, compile en `-Wall -Wextra -Werror` et lance. Aucune ne transmet de chaîne ni d'octet : elles comptent des signaux, affichent un expéditeur, s'envoient des signaux à elles-mêmes, ou mesurent une attente.

Précautions communes (pièges de banc, pas seulement de projet) :
- **Course au démarrage** : un récepteur lancé en arrière-plan n'a pas encore posé son handler quand le shell reprend la main ; un signal envoyé trop tôt le tue (action Term). Les scripts attendent que le récepteur écrive `pret` (`until grep -q pret sortie; do sleep 0.1; done`) avant d'envoyer.
- **Sorties perdues** : stdout est un fichier, donc tamponné ; le récepteur fait `fflush` après `pret`, n'appelle jamais `printf` dans un handler, et finit de lui-même (SIGTERM attrapé, ou nombre de signaux atteint) pour que ses `printf` de fin partent.
- **Root dans le conteneur** : EPERM n'apparaît qu'avec `setpriv --reuid=65534` (`nobody`) ; le dossier temporaire est alors rendu lisible (`chmod 755`).
- **La course `pause()` du concept 8 est dans `compte.c` (03, 14)** : `while (!g_compte[2]) pause();` peut manquer le SIGTERM s'il tombe entre le test et `pause()`. Sans effet ici grâce aux 0,1 à 0,3 s entre les envois ; une vérification de page qui reprend ce programme doit garder cette marge ou un `timeout`.
- **Jamais de `kill` vers 0 ou un PID négatif avec un vrai signal** : seule la forme `kill(pid, 0)` est utilisée pour ces valeurs.

Lancement : `./run.sh amd64|arm64|both exp/NN-nom.sh` (Docker, `bash --posix -c`, délai externe de 25 s, qui arrête le client `docker` mais pas le conteneur, §5.A.15) et `./mac.sh exp/NN-nom.sh` sur l'hôte (`/bin/bash --posix -c`).

Résultats de référence (amd64 sauf mention) : voir §2.3 et les concepts. Durées mesurées par `run.sh` en amd64 : 01 0,7 s ; 02 0,3 s ; 03 1,7 s ; 04 0,9 s ; 05 0,9 s ; 06 3,8 s ; 07 2,5 s ; 08 1,0 s ; 09 1,2 s ; 10 1,3 s ; 11 0,7 s ; 12 0,8 s ; 13 3,2 s ; 14 4,6 s ; 15 8,9 s ; 17 0,8 s ; 18 2,2 s ; 16 non borné (peut bloquer).

### `run.sh`

```sh
#!/bin/bash
# usage: ./run.sh amd64|arm64|both exp/x.sh   (rejoue comme le banc des pages : bash --posix -c, timeout 20 s)
d=$(cd "$(dirname "$0")" && pwd)
c=$(cat "$2")
a() { echo "== amd64"; perl -e "alarm 25; exec @ARGV" docker run --rm --platform linux/amd64 horizon-docs-verif-libft:22.04-amd64 bash --posix -c "$c"; echo "[exit $?]"; }
b() { echo "== arm64"; perl -e "alarm 25; exec @ARGV" docker run --rm horizon-libft-verif:22.04 bash --posix -c "$c"; echo "[exit $?]"; }
case "$1" in amd64) a;; arm64) b;; *) a; b;; esac
```

### `mac.sh`

```sh
#!/bin/bash
# macOS hôte : même script, /bin/bash --posix (bash 3.2)
for f in "$@"; do echo "== macOS $f"; /bin/bash --posix -c "$(cat "$f")"; echo "[exit $?]"; done
```

### `01-pid.sh`

PID d'un programme, deux lancements, PID du shell (concept 2).

```sh
cd "$(mktemp -d)" && cat > pid.c <<'FIN'
#include <stdio.h>
#include <unistd.h>

int	main(void)
{
	printf("mon PID : %d\n", getpid());
	return (0);
}
FIN
cc -Wall -Wextra -Werror pid.c -o pid && ./pid && ./pid && echo "PID du shell : $$"
```

### `02-defaut.sh`

Action par défaut de SIGUSR1 et SIGUSR2 sur un programme sans handler, numéros des signaux (concept 3).

```sh
sleep 5 & p=$!
kill -USR1 $p
wait $p
echo "status : $?"
sleep 5 & p=$!
kill -USR2 $p
wait $p
echo "status : $?"
kill -l 10 12
```

### `03-compte.sh`

Compteur de SIGUSR1 et SIGUSR2 reçus, envois lents depuis le shell (concepts 1, 4).

```sh
cd "$(mktemp -d)" && cat > compte.c <<'FIN'
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

/* Une seule globale : [0] SIGUSR1 reçus, [1] SIGUSR2 reçus, [2] fin demandée. */
static volatile sig_atomic_t	g_compte[3];

static void	noter(int sig)
{
	if (sig == SIGUSR1)
		g_compte[0]++;
	else if (sig == SIGUSR2)
		g_compte[1]++;
	else
		g_compte[2] = 1;
}

int	main(void)
{
	struct sigaction	sa;

	sa.sa_handler = noter;
	sigemptyset(&sa.sa_mask);
	sa.sa_flags = 0;
	sigaction(SIGUSR1, &sa, NULL);
	sigaction(SIGUSR2, &sa, NULL);
	sigaction(SIGTERM, &sa, NULL);
	printf("pret, PID %d\n", getpid());
	fflush(stdout);
	while (!g_compte[2])
		pause();
	printf("SIGUSR1 recus : %d\nSIGUSR2 recus : %d\n", g_compte[0], g_compte[1]);
	return (0);
}
FIN
cc -Wall -Wextra -Werror compte.c -o compte || exit 1
./compte > sortie & p=$!
until grep -q pret sortie; do sleep 0.1; done
for i in 1 2 3 4 5; do kill -USR1 $p; sleep 0.1; done
for i in 1 2 3; do kill -USR2 $p; sleep 0.1; done
kill -TERM $p; wait $p
cat sortie
```

### `04-fusion.sh`

Fusion déterministe : un handler qui s'envoie 5 fois son signal ; SA_NODEFER ; SIGRTMIN (concept 6).

```sh
cd "$(mktemp -d)" && cat > fusion.c <<'FIN'
#include <signal.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

/* Le handler compte ses appels. Au premier appel, le programme
   s'envoie 5 fois le même signal : combien d'appels en tout ? */
static volatile sig_atomic_t	g_appels;

static void	noter(int sig)
{
	int	i;

	g_appels++;
	if (g_appels == 1)
	{
		i = 0;
		while (i++ < 5)
			kill(getpid(), sig);
	}
}

static void	essai(const char *nom, int sig, int flags)
{
	struct sigaction	sa;

	g_appels = 0;
	sa.sa_handler = noter;
	sigemptyset(&sa.sa_mask);
	sa.sa_flags = flags;
	sigaction(sig, &sa, NULL);
	kill(getpid(), sig);
	printf("%-28s : handler appele %d fois\n", nom, g_appels);
}

int	main(void)
{
	essai("SIGUSR1", SIGUSR1, 0);
	essai("SIGUSR1 + SA_NODEFER", SIGUSR1, SA_NODEFER);
#ifdef SIGRTMIN
	essai("SIGRTMIN (temps reel)", SIGRTMIN, 0);
#endif
	return (0);
}
FIN
cc -Wall -Wextra -Werror fusion.c -o fusion && ./fusion
```

### `05-ordre.sh`

Ordre d'exécution de deux signaux en attente ensemble. Utilise sigprocmask, non autorisé dans le projet (concept 6, §5.B.5).

```sh
cd "$(mktemp -d)" && cat > ordre.c <<'FIN'
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

/* SIGUSR1 et SIGUSR2 sont bloqués, on en envoie un puis l'autre,
   on débloque : dans quel ordre les handlers s'exécutent-ils ? */
static volatile sig_atomic_t	g_vus[3];

static void	noter(int sig)
{
	if (g_vus[0] < 2)
		g_vus[++g_vus[0]] = sig;
}

static const char	*nom(int sig)
{
	if (sig == SIGUSR1)
		return ("SIGUSR1");
	return ("SIGUSR2");
}

static void	essai(int premier, int second, int masquer_l_autre)
{
	struct sigaction	sa;
	sigset_t			deux;

	sigemptyset(&deux);
	sigaddset(&deux, SIGUSR1);
	sigaddset(&deux, SIGUSR2);
	sa.sa_handler = noter;
	sa.sa_mask = deux;
	if (!masquer_l_autre)
		sigemptyset(&sa.sa_mask);
	sa.sa_flags = 0;
	sigaction(SIGUSR1, &sa, NULL);
	sigaction(SIGUSR2, &sa, NULL);
	g_vus[0] = 0;
	sigprocmask(SIG_BLOCK, &deux, NULL);
	kill(getpid(), premier);
	kill(getpid(), second);
	sigprocmask(SIG_UNBLOCK, &deux, NULL);
	printf("envoyes %s puis %s, sa_mask %s : vus %s puis %s\n",
		nom(premier), nom(second), masquer_l_autre ? "avec l'autre" : "vide  ",
		nom(g_vus[1]), nom(g_vus[2]));
}

int	main(void)
{
	essai(SIGUSR2, SIGUSR1, 0);
	essai(SIGUSR1, SIGUSR2, 0);
	essai(SIGUSR2, SIGUSR1, 1);
	essai(SIGUSR1, SIGUSR2, 1);
	return (0);
}
FIN
cc -Wall -Wextra -Werror ordre.c -o ordre && ./ordre
```

### `06-volatile.sh`

Boucle d'attente en -O2 avec et sans volatile sig_atomic_t (concept 5). Pour clang : même source, `clang -O2`, sans envoyer de signal.

```sh
cd "$(mktemp -d)" && cat > attente.c <<'FIN'
#include <signal.h>
#include <unistd.h>

#ifdef AVEC_VOLATILE
static volatile sig_atomic_t	g_recu;
#else
static int						g_recu;
#endif

static void	noter(int sig)
{
	(void)sig;
	g_recu = 1;
}

int	main(void)
{
	signal(SIGUSR1, noter);
	if (write(1, "pret\n", 5) < 0)
		return (1);
	while (!g_recu)
		;
	if (write(1, "signal vu, fin\n", 15) < 0)
		return (1);
	return (0);
}
FIN
for v in "" "-D AVEC_VOLATILE"; do
	cc -Wall -Wextra -Werror -O2 $v attente.c -o attente || exit 1
	./attente > sortie & p=$!
	until grep -q pret sortie; do sleep 0.1; done
	kill -USR1 $p; sleep 1
	if kill -0 $p 2>/dev/null; then
		echo "-O2 ${v:-sans volatile} : toujours dans la boucle 1 s apres le signal"; kill -KILL $p
	else
		echo "-O2 ${v:-sans volatile} : $(tail -1 sortie)"
	fi
	wait $p 2>/dev/null
done
```

### `07-interrompu.sh`

sleep, usleep et pause interrompus par un handler (concepts 4, 8).

```sh
cd "$(mktemp -d)" && cat > interrompu.c <<'FIN'
#include <errno.h>
#include <signal.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

static void	rien(int sig)
{
	(void)sig;
}

int	main(void)
{
	struct sigaction	sa;
	unsigned int		reste;
	int					r;

	sa.sa_handler = rien;
	sigemptyset(&sa.sa_mask);
	sa.sa_flags = 0;
	sigaction(SIGUSR1, &sa, NULL);
	write(1, "pret\n", 5);
	reste = sleep(5);
	printf("sleep(5) a rendu %u\n", reste);
	r = usleep(3000000);
	printf("usleep(3000000) a rendu %d (%s)\n", r, strerror(errno));
	r = pause();
	printf("pause() a rendu %d (%s)\n", r, strerror(errno));
	return (0);
}
FIN
cc -Wall -Wextra -Werror interrompu.c -o interrompu || exit 1
./interrompu > sortie & p=$!
until grep -q pret sortie; do sleep 0.1; done
debut=$(date +%s%N)
for i in 1 2 3; do sleep 0.5; kill -USR1 $p; done
wait $p; fin=$(date +%s%N)
cat sortie
echo "duree totale : environ $(( (fin - debut) / 100000000 )) dixiemes de seconde"
```

### `08-kill-erreurs.sh`

kill(pid, 0) sur des PID valides, morts, absurdes, issus d'atoi ; EPERM en nobody (concept 3).

```sh
cd "$(mktemp -d)" && cat > existe.c <<'FIN'
#include <errno.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* kill(pid, 0) n'envoie rien : il dit seulement si l'envoi serait possible. */
int	main(int argc, char **argv)
{
	int	i;
	int	pid;

	i = 1;
	while (i < argc)
	{
		pid = atoi(argv[i]);
		errno = 0;
		if (kill(pid, 0) == 0)
			printf("\"%s\" -> atoi : %d -> kill(%d, 0) = 0\n", argv[i], pid, pid);
		else
			printf("\"%s\" -> atoi : %d -> kill(%d, 0) = -1 (%s)\n",
				argv[i], pid, pid, strerror(errno));
		i++;
	}
	return (0);
}
FIN
cc -Wall -Wextra -Werror existe.c -o existe || exit 1
sleep 0.1 & mort=$!; wait $mort
./existe $$ $mort 99999999 abc "" 0 -1 2147483648
echo "-- utilisateur nobody :"
chmod 755 . existe; setpriv --reuid=65534 --regid=65534 --clear-groups ./existe 1 2>&1
```

### `09-qui.sh`

SA_SIGINFO : le handler note si_pid, main l'affiche (concept 4, §5.B.2).

```sh
cd "$(mktemp -d)" && cat > qui.c <<'FIN'
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

/* Avec SA_SIGINFO, le handler reçoit aussi une description du signal,
   dont le PID de l'expéditeur. Le programme l'affiche, c'est tout. */
static volatile sig_atomic_t	g_expediteur;

static void	noter(int sig, siginfo_t *info, void *contexte)
{
	(void)sig;
	(void)contexte;
	g_expediteur = info->si_pid;
}

int	main(void)
{
	struct sigaction	sa;
	int					n;

	sa.sa_sigaction = noter;
	sigemptyset(&sa.sa_mask);
	sa.sa_flags = SA_SIGINFO;
	sigaction(SIGUSR1, &sa, NULL);
	printf("pret\n");
	fflush(stdout);
	n = 0;
	while (n < 2)
	{
		pause();
		printf("SIGUSR1 envoye par le PID %d\n", g_expediteur);
		n++;
	}
	return (0);
}
FIN
cc -Wall -Wextra -Werror qui.c -o qui || exit 1
./qui > sortie & p=$!
until grep -q pret sortie; do sleep 0.1; done
kill -USR1 $p; sleep 0.2
sh -c 'echo "PID du sh qui envoie : $$"; kill -USR1 '$p
wait $p
echo "PID du shell : $$"
cat sortie
```

### `10-signal-sysv.sh`

signal() : sémantique BSD (cc par défaut) ou System V (-std=c99 -D_POSIX_C_SOURCE) (concept 4).

```sh
cd "$(mktemp -d)" && cat > deux_fois.c <<'FIN'
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

static volatile sig_atomic_t	g_appels;

static void	noter(int sig)
{
	(void)sig;
	g_appels++;
}

/* Handler posé UNE fois avec signal(), puis deux SIGUSR1. */
int	main(void)
{
	signal(SIGUSR1, noter);
	kill(getpid(), SIGUSR1);
	kill(getpid(), SIGUSR1);
	printf("handler appele %d fois\n", g_appels);
	return (0);
}
FIN
for std in "" "-std=c99 -D_POSIX_C_SOURCE=200809L"; do
	cc -Wall -Wextra -Werror $std deux_fois.c -o deux_fois || exit 1
	printf 'cc %s : ' "${std:-(sans -std)}"
	./deux_fois
	echo "status $?"
done
```

### `11-utf8.sh`

Octets UTF-8, wc -c et wc -m, é écrit en deux fois, A en octal et décimal (concepts 7, 9). Pas de C.

```sh
for s in A é € 🙂; do printf '%s : %s octet(s) :%s\n' "$s" "$(printf '%s' "$s" | wc -c | tr -d ' ')" "$(printf '%s' "$s" | od -An -tx1)"; done
printf 'é€🙂 : wc -c = %s, ' "$(printf 'é€🙂' | wc -c | tr -d ' ')"
printf 'wc -m (C.UTF-8) = %s, ' "$(printf 'é€🙂' | LC_ALL=C.UTF-8 wc -m | tr -d ' ')"
printf 'wc -m (C) = %s\n' "$(printf 'é€🙂' | LC_ALL=C wc -m | tr -d ' ')"
printf '\303'; printf '\251'; printf '\n'
printf 'A en octal, decimal : %s\n' "$(printf 'A' | od -An -to1 -tu1 | tr -s ' \n' ' ')"
```

### `12-char.sh`

Signe de char pour un octet ≥ 0x80 (concepts 7, 9).

```sh
cd "$(mktemp -d)" && cat > signe.c <<'FIN'
#include <stdio.h>

int	main(int argc, char **argv)
{
	char			c;
	unsigned char	u;

	if (argc != 2)
		return (1);
	c = argv[1][0];
	u = argv[1][0];
	printf("premier octet de \"%s\" : char %d, unsigned char %d\n", argv[1], c, u);
	return (0);
}
FIN
cc -Wall -Wextra -Werror signe.c -o signe && ./signe A && ./signe é
```

### `13-tampon.sh`

PID affiché avec printf ou write, stdout dans un pipe (concept 2). Linux seulement (timeout).

```sh
cd "$(mktemp -d)" && cat > affiche_pid.c <<'FIN'
#include <stdio.h>
#include <unistd.h>

int	main(void)
{
#ifdef AVEC_WRITE
	char	msg[] = "PID affiche avec write\n";

	if (write(1, msg, sizeof(msg) - 1) < 0)
		return (1);
#else
	printf("PID affiche avec printf : %d\n", getpid());
#endif
	pause();
	return (0);
}
FIN
for v in "" "-D AVEC_WRITE"; do
	cc -Wall -Wextra -Werror $v affiche_pid.c -o affiche_pid || exit 1
	echo "-- ${v:-printf}, stdout dans un pipe, arrete au bout de 1 s :"
	timeout 1 ./affiche_pid | cat
done
```

### `14-rafale.sh`

1 000 SIGUSR1 en rafale (programme C, puis boucle bash) vers le compteur de l'expérience 03 (concept 6). Non déterministe : vérifier seulement « moins de 1 000 ».

```sh
cd "$(mktemp -d)" && cat > compte.c <<'FIN'
#include <signal.h>
#include <stdio.h>
#include <unistd.h>

/* Une seule globale : [0] SIGUSR1 reçus, [1] SIGUSR2 reçus, [2] fin demandée. */
static volatile sig_atomic_t	g_compte[3];

static void	noter(int sig)
{
	if (sig == SIGUSR1)
		g_compte[0]++;
	else if (sig == SIGUSR2)
		g_compte[1]++;
	else
		g_compte[2] = 1;
}

int	main(void)
{
	struct sigaction	sa;

	sa.sa_handler = noter;
	sigemptyset(&sa.sa_mask);
	sa.sa_flags = 0;
	sigaction(SIGUSR1, &sa, NULL);
	sigaction(SIGUSR2, &sa, NULL);
	sigaction(SIGTERM, &sa, NULL);
	printf("pret, PID %d\n", getpid());
	fflush(stdout);
	while (!g_compte[2])
		pause();
	printf("SIGUSR1 recus : %d\nSIGUSR2 recus : %d\n", g_compte[0], g_compte[1]);
	return (0);
}
FIN
cc -Wall -Wextra -Werror compte.c -o compte || exit 1
cat > rafale.c <<'FIN'
#include <signal.h>
#include <stdlib.h>

/* Envoie N fois SIGUSR1 à un PID, sans attendre : rien d'autre. */
int	main(int argc, char **argv)
{
	int	n;

	if (argc != 3)
		return (1);
	n = atoi(argv[2]);
	while (n-- > 0)
		kill(atoi(argv[1]), SIGUSR1);
	return (0);
}
FIN
cc -Wall -Wextra -Werror rafale.c -o rafale || exit 1
for essai in 1 2 3 4 5; do
	./compte > sortie & p=$!
	until grep -q pret sortie; do sleep 0.05; done
	./rafale $p 1000
	sleep 0.3; kill -TERM $p; wait $p
	printf 'rafale C, 1000 envois : %s\n' "$(grep USR1 sortie)"
done
for essai in 1 2 3; do
	./compte > sortie & p=$!
	until grep -q pret sortie; do sleep 0.05; done
	i=0; while [ $i -lt 1000 ]; do kill -USR1 $p; i=$((i+1)); done
	sleep 0.3; kill -TERM $p; wait $p
	printf 'boucle bash, 1000 kill : %s\n' "$(grep USR1 sortie)"
done
```

### `15-usleep.sh`

Durée de 1 000 usleep(d) (concept 8). Non déterministe ; ordre de grandeur seulement. Sur macOS, mesuré avec perl Time::HiRes (date n'a pas %N).

```sh
cd "$(mktemp -d)" && cat > dodo.c <<'FIN'
#include <stdlib.h>
#include <unistd.h>

/* ./dodo N D : N appels à usleep(D), rien d'autre. */
int	main(int argc, char **argv)
{
	int	n;

	if (argc != 3)
		return (1);
	n = atoi(argv[1]);
	while (n-- > 0)
		usleep(atoi(argv[2]));
	return (0);
}
FIN
cc -Wall -Wextra -Werror dodo.c -o dodo || exit 1
for d in 0 1 10 50 100 1000; do
	t0=$(date +%s%N); ./dodo 1000 $d; t1=$(date +%s%N)
	echo "1000 x usleep($d) : $(( (t1 - t0) / 1000000 )) ms, soit $(( (t1 - t0) / 1000000 )) us par appel"
done
```

### `16-non-sur.sh`

À NE PAS FAIRE : printf dans un handler (concept 5). Peut bloquer : jamais en vérification de page ; sur macOS, lancé avec un garde-fou qui tue le programme après 8 s.

```sh
cd "$(mktemp -d)" && cat > non_sur.c <<'FIN'
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

/* À NE PAS FAIRE : printf dans le handler, pendant que main fait printf. */
static void	bavard(int sig)
{
	(void)sig;
	printf("[handler]\n");
}

int	main(void)
{
	long	i;

	signal(SIGUSR1, bavard);
	printf("pret\n");
	fflush(stdout);
	i = 0;
	while (i < 3000000)
		printf("main %ld\n", i++);
	return (0);
}
FIN
cat > rafale.c <<'FIN'
#include <signal.h>
#include <stdlib.h>

int	main(int argc, char **argv)
{
	int	n;

	if (argc != 3)
		return (1);
	n = atoi(argv[2]);
	while (n-- > 0)
		if (kill(atoi(argv[1]), SIGUSR1) < 0)
			return (0);
	return (0);
}
FIN
cc -Wall -Wextra -Werror non_sur.c -o non_sur && cc -Wall -Wextra -Werror rafale.c -o rafale || exit 1
for essai in 1 2 3; do
	./non_sur > sortie & p=$!
	until grep -q pret sortie 2>/dev/null; do sleep 0.01; done
	./rafale $p 200000
	wait $p; st=$?
	echo "essai $essai : status $st, lignes main $(grep -c '^main [0-9]*$' sortie), [handler] $(grep -c '^\[handler\]$' sortie), lignes abimees $(grep -vc -e '^main [0-9]*$' -e '^\[handler\]$' -e '^pret$' sortie)"
done
```

### `17-bits.sh`

Opérateurs de bits en bash sur des droits de fichier (concept 7). Pas de C.

```sh
m=0754
echo "0754 (octal) = $((m)) en decimal"
echo "(m >> 6) & 7 = $(( (m >> 6) & 7 ))   (droits du proprietaire)"
echo "(m >> 3) & 7 = $(( (m >> 3) & 7 ))   (droits du groupe)"
echo "m & 7        = $(( m & 7 ))   (droits des autres)"
echo "m & 0100     = $(( m & 0100 ))  (non nul : le proprietaire peut executer)"
echo "m & 0002     = $(( m & 0002 ))    (nul : les autres ne peuvent pas ecrire)"
echo "1 << 7 = $((1 << 7)) ; 0x80 = $((0x80)) ; 5 | 2 = $((5 | 2)) ; 6 ^ 3 = $((6 ^ 3))"
cd "$(mktemp -d)" && touch f && chmod 754 f && stat -c '%a %A' f
```

### `18-attente.sh`

pause() contre boucle vide : état et temps CPU dans ps (concept 2).

```sh
cd "$(mktemp -d)" && cat > attend.c <<'FIN'
#include <signal.h>
#include <unistd.h>

static volatile sig_atomic_t	g_recu;

static void	noter(int sig)
{
	(void)sig;
	g_recu = 1;
}

/* ./attend p : attend avec pause() ; ./attend b : boucle sans rien faire. */
int	main(int argc, char **argv)
{
	signal(SIGUSR1, noter);
	while (!g_recu)
		if (argc > 1 && argv[1][0] == 'p')
			pause();
	return (0);
}
FIN
cc -Wall -Wextra -Werror attend.c -o attend || exit 1
./attend p & a=$!
./attend b & b=$!
sleep 1
ps -o stat=,time=,args= -p $a,$b | sed 's/ *$//'
kill -USR1 $a $b; wait $a $b; echo "les deux sont finis"
```

