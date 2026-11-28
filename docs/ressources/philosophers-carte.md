# philosophers : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les mécanismes, on fait expérimenter avec les **originaux** (`pthread_create`, `pthread_join`, `pthread_detach`, les fonctions `pthread_mutex_*`, `usleep`, `gettimeofday`, `sem_open` et compagnie, `fork`, `kill`, `waitpid`, valgrind `helgrind` et `drd`) sur des **programmes jouets** qui n'ont rien à voir avec le sujet : un compteur partagé, un drapeau, deux mutex pris dans un ordre différent, des threads bavards, un parking à deux places. On ne donne **jamais** la solution ni de code C qui résout une partie du sujet : aucun programme ne simule des philosophes, ne prend deux « fourchettes », n'alterne manger, dormir et penser, ne surveille une mort ; pas de stratégie de prise des fourchettes, pas de boucle de surveillance, pas de fonction qui dort « précisément », pas de fonction qui convertit `gettimeofday` en millisecondes. Les questions de stratégie restent des **questions** (règle complète en §5).
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet **v13.0** fourni par l'auteur (version de l'intra).
> - **[fiche]** : lu dans la copie publique de la feuille de correction (capture du **2023-01-25**, voir 2.1).
> - **[man]** : lu dans une man page d'Ubuntu 22.04 : `manpages` et `manpages-dev` **5.10**-1ubuntu1, `manpages-posix-dev` **2017a**-2 (pages `3posix`), `glibc-doc` **2.35**-0ubuntu3.15 (pages `pthread_mutex_*` de LinuxThreads), extraites au banc (liens en §3).
> - **[lu]** : lu dans le code d'un tester, un manuel en ligne ou une page web citée.
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous. Quand le résultat dépend de la plateforme, je précise laquelle (amd64, arm64).
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-11-08.
>
> **Banc de test** : deux plateformes, mêmes commandes (Annexe A).
> - **amd64** : image `horizon-docs-verif-libft:22.04-amd64` (Dockerfile `scripts/verifier-docs-libft.Dockerfile` : Ubuntu 22.04, `build-essential valgrind libbsd-dev clang make binutils`), lancée avec `--platform linux/amd64` sur un Mac à puce Apple, donc **émulée par Rosetta**. `cc` = gcc **11.4.0**, glibc **2.35**, valgrind **3.18.1**, bash **5.1.16**, noyau de la VM Docker **6.12.69-linuxkit**, `nproc` = **8**. `libtsan0` est déjà installé (paquet tiré par gcc) : **aucune nouvelle image n'est nécessaire**, `scripts/verifier-docs-philosophers.Dockerfile` n'a pas été créé. C'est la référence (le cluster est en Linux x86_64 [déduit, comme pour les cartes précédentes]).
> - **arm64** : image `horizon-libft-verif:22.04`, même contenu, native **aarch64**. Sert à repérer ce qui dépend de l'émulation, et seule plateforme où ThreadSanitizer a pu tourner (voir ci-dessous).
> - **macOS** : **non utilisé**. valgrind n'existe pas sur un Mac à puce Apple et le sujet se corrige sous Linux.
>
> **Chaque expérience est écrite comme une vérification de page** : une seule commande, lancée par `docker run --rm --init --platform linux/amd64 horizon-docs-verif-libft:22.04-amd64 bash --posix -c '<commande>'`, programmes écrits par heredoc dans `"$(mktemp -d)"`, compilés en `-Wall -Wextra -Werror -pthread`, délai externe de 25 s. **Chaque expérience a été lancée 5 fois en amd64** et une fois en arm64 (durées et résultats en Annexe A).
>
> **ThreadSanitizer (`-fsanitize=thread`) ne tourne pas au banc des pages** [testé] :
> - **amd64 (Rosetta)** : le programme compile, puis meurt au démarrage, code 66 : `FATAL: ThreadSanitizer: unexpected memory mapping 0x800000000000-0x800000026000`. Même chose avec clang 14 et avec `--security-opt seccomp=unconfined`. Rosetta place de la mémoire à une adresse que TSan ne prévoit pas : rien à régler dans l'image.
> - **arm64 natif** : meurt aussi, code 66 : `ThreadSanitizer CHECK failed: … personality(old_personality | ADDR_NO_RANDOMIZE) …`. TSan veut désactiver l'ASLR par l'appel système `personality`, que le profil seccomp par défaut de Docker refuse (`setarch -R` échoue de même : `Operation not permitted`).
> - **arm64 avec `--security-opt seccomp=unconfined`** : **marche**. `WARNING: ThreadSanitizer: data race`, `SUMMARY: ThreadSanitizer: data race …/ou.c:13 in ajouter`, code 66 [testé].
> - Conséquence : une page ne peut pas vérifier une sortie de TSan avec `npm run docs:verifier` tel qu'il est (il lance `docker run --rm` avec la plateforme, sans option seccomp). Les sorties TSan des pages sont `verif: null`, avec la sortie arm64 du banc. Proposition pour l'auteur en §5.B.1.
>
> **Écart entre le brief et le banc des pages** : le brief lance `docker run --rm --init …` ; `scripts/verifier-docs.ts` (ligne 55) lance `docker run --rm` **sans `--init`**. Avec `--init`, le PID 1 du conteneur est `docker-init` (vu par `ps`) ; sans, c'est `bash`. Ça ne change que les expériences du bonus qui laissent un orphelin (20) : l'orphelin est adopté par le PID 1 dans les deux cas, mais seul `docker-init` est fait pour faire `wait` sur les orphelins [déduit ; man waitpid(2), NOTES]. Les expériences de la carte ont été lancées avec `--init` ; 20 a été relancée sans (§5.A.9).
>
> **Ce qui est propre au banc, et ne doit jamais être donné comme une vérité du cluster** :
> - **Le temps** : sous Rosetta, lancer un programme coûte environ **25 ms** ; dans la VM Docker (amd64 **et** arm64), `usleep` ne dort **jamais moins d'environ 1 ms** (1 000 × `usleep(100)` ≈ 1 060 ms) ; c'est déjà relevé par la carte minitalk (§5.A.3) [testé]. Toute durée est un **ordre de grandeur du banc**, vérifiée par une regex large.
> - **Les PID** : minuscules dans un conteneur (14, 15…). Toute sortie qui affiche un PID se vérifie par une regex, jamais par une valeur.
> - **L'ordonnancement** : 8 cœurs au banc. Combien de fois une course se produit, combien de lignes se mélangent, dépend de la machine, de la charge et de l'essai.
>
> Lancement type : `./run.sh amd64|arm64 exp/NN-nom.sh [N]` (Annexe A). Les man pages ont été extraites des paquets cités plus haut (`apt-get download` dans le conteneur amd64 ; l'image n'installe pas les pages), puis rendues avec `mandoc`.

---

## 1. Sujet

### 1.0 Version de l'intra : 13.0 (PDF fourni par l'auteur) [sujet]

Le PDF fait 13 pages. Titre « Philosophers », sous-titre « I never thought philosophy would be so deadly », « Version: 13.0 ». Résumé : « In this project, you will learn the basics of threading a process. You will learn how to create threads and explore the use of mutexes. »

| Chapitre | Titre | Page |
|---|---|---|
| I | Introduction (histoire de la philosophie, rien de technique) | 2 |
| II | Common Instructions | 3 |
| III | AI Instructions | 5 |
| IV | Overview | 7 |
| V | Global rules | 8 |
| VI | Mandatory part | 10 |
| VII | Readme Requirements | 11 |
| VIII | Bonus part | 12 |
| IX | Submission and peer-evaluation | 13 |

**Ce qui change par rapport aux projets précédents (à dire en tête de la Vue d'ensemble)** :
- **Deux programmes dans deux dossiers** : `philo/` (obligatoire) et `philo_bonus/` (bonus), chacun avec son Makefile (`NAME, all, clean, fclean, re`) [sujet].
- **La libft est interdite** (« Libft authorized: No ») dans les deux [sujet].
- **Pas de comportement à imiter** : il n'y a pas d'original (`printf`, `getline`…) à comparer. Les seules références sont le sujet, la fiche et les man pages des fonctions autorisées [déduit].
- **Le temps fait partie du résultat** : un programme peut être juste sur une machine et faux sur une autre plus lente ; la fiche le reconnaît (« On some slow hardware, the project might not work properly ») [fiche].
- **« Your program must not have any data races. »** est une exigence écrite, et la fiche arrête la soutenance à la première data race [sujet ; fiche].

### 1.1 Versions (copies publiques) et écarts

- **v13.0** : copie dans `tdanielsousa/42_School` (`Subjects/philosophers_subject.pdf`, ajoutée le 2026-07-15). Texte **identique** à celui de l'auteur, mot pour mot après normalisation des blancs (`diff` vide) [testé].
- **v11** : copie dans `tomjoy75/Philosophers` (`docs/philo.pdf`, ajoutée le 2024-04-28) [lu].
- **Version plus ancienne, sans numéro lisible** : `tozggg/Philosophers` (`subject.pdf`, ajouté le 2022-11-17). Trois chapitres seulement (Introduction, Mandatory part, Bonus), « Turn in files philo/ », « philosopher with threads and mutex », « You can't have more than 10 ms between the death of a philosopher and when it will print its death. » [lu]. Pas d'encadré sur les data races trouvé dans le texte extrait [lu ; à vérifier sur le PDF].
- Le dépôt `TheoM-e/All-42-subject` ne contient que les en-têtes de dizaines de versions (8, 9, 10) : inutilisable pour comparer le texte [lu].
- **Écarts v11 → v13.0** [lu ; comparé ligne à ligne] :
  - **mêmes fonctions autorisées**, mêmes arguments, mêmes cinq messages, même encadré « Your program must not have any data races. », même bonus ;
  - la v13.0 ajoute les chapitres III (IA), VII (README) et le paragraphe de modification en soutenance (IX) ;
  - tournures : « If a philosopher didn't start eating time_to_die milliseconds since the beginning of their last meal or the beginning of the simulation, they die. » → « If a philosopher has not started eating within time_to_die milliseconds since the start of their last meal or the start of the simulation, they die. » ; « should not be mixed up with another message » → « should not overlap with another message » ; « should be displayed no more than 10 ms after the actual death » → « must be displayed within 10 ms of their actual death » ; « Each philosopher should be a thread. » → « Each philosopher must be represented as a separate thread. » ; un seul philosophe : « there should be only one fork on the table » → « they will have access to just one fork » ; « protect the forks state with a mutex for each of them » → « protect each fork's state with a mutex » ; bonus : « Each philosopher should be a process. But the main process should not be a philosopher. » → « Each philosopher must be represented as a separate process. However, the main process should not act as a philosopher. ».
  - Aucun écart ne change ce qu'il faut faire [déduit].

### 1.2 Règles communes aux deux programmes (chapitre V « Global rules ») [sujet]

Mot pour mot :
- « Global variables are forbidden! »
- « Your program(s) must take the following arguments: number_of_philosophers time_to_die time_to_eat time_to_sleep [number_of_times_each_philosopher_must_eat] »
  - « number_of_philosophers: The number of philosophers and also the number of forks. »
  - « time_to_die (in milliseconds): If a philosopher has not started eating within time_to_die milliseconds since the start of their last meal or the start of the simulation, they die. »
  - « time_to_eat (in milliseconds): The time it takes for a philosopher to eat. During that time, they will need to hold two forks. »
  - « time_to_sleep (in milliseconds): The time a philosopher will spend sleeping. »
  - « number_of_times_each_philosopher_must_eat (optional argument): If all philosophers have eaten at least number_of_times_each_philosopher_must_eat times, the simulation stops. If not specified, the simulation stops when a philosopher dies. »
- « Each philosopher has a number ranging from 1 to number_of_philosophers. »
- « Philosopher number 1 sits next to philosopher number number_of_philosophers. Any other philosopher, numbered N, sits between philosopher N - 1 and philosopher N + 1. »

**Les logs** (mot pour mot) :
- « Any state change of a philosopher must be formatted as follows: »
  - `timestamp_in_ms X has taken a fork`
  - `timestamp_in_ms X is eating`
  - `timestamp_in_ms X is sleeping`
  - `timestamp_in_ms X is thinking`
  - `timestamp_in_ms X died`
- « Replace timestamp_in_ms with the current timestamp in milliseconds and X with the philosopher number. »
- « A displayed state message should not overlap with another message. »
- « A message announcing a philosopher's death must be displayed within 10 ms of their actual death. »
- « Again, philosophers should avoid dying! »
- Encadré : « Your program must not have any data races. »

**Chapitre IV « Overview »** (le décor, pas des règles numérotées) : une table ronde, un bol de spaghettis, « as many forks as philosophers » ; « a philosopher must pick up both the fork to their right and the fork to their left before eating » ; manger, puis reposer les fourchettes et dormir, puis penser ; « The simulation stops when a philosopher dies of starvation. » ; « Philosophers do not communicate with each other. » ; « Philosophers do not know if another philosopher is about to die. » [sujet].

### 1.3 Partie obligatoire : `philo` (chapitre VI) [sujet]

| | |
|---|---|
| Program Name | `philo` |
| Files to Submit | `Makefile, *.h, *.c, in directory philo/` |
| Makefile | `NAME, all, clean, fclean, re` |
| Arguments | `number_of_philosophers time_to_die time_to_eat time_to_sleep [number_of_times_each_philosopher_must_eat]` |
| External Function | `memset, printf, malloc, free, write, usleep, gettimeofday, pthread_create, pthread_detach, pthread_join, pthread_mutex_init, pthread_mutex_destroy, pthread_mutex_lock, pthread_mutex_unlock` |
| Libft authorized | No |
| Description | Philosophers with threads and mutexes |

Règles propres (mot pour mot) :
- « Each philosopher must be represented as a separate thread. »
- « There is one fork between each pair of philosophers. Therefore, if there are several philosophers, each philosopher has a fork on their left side and a fork on their right side. If there is only one philosopher, they will have access to just one fork. »
- « To prevent philosophers from duplicating forks, you should protect each fork's state with a mutex. »

**Ce que la liste des fonctions exclut** [sujet ; déduit] : `pthread_mutex_trylock`, `pthread_mutexattr_*` (donc pas de mutex « error checking » ni récursif), `pthread_cond_*`, `pthread_exit`, `pthread_cancel`, `clock_gettime`, `nanosleep`, `sleep`, `atoi`, `strtol`, `exit`. Les programmes jouets de cette carte utilisent parfois `atoi`, `sleep`, `fflush` ou `exit` pour observer un mécanisme : les pages le signalent (« non autorisée dans philo »).

### 1.4 Bonus : `philo_bonus` (chapitre VIII) [sujet]

| | |
|---|---|
| Program Name | `philo_bonus` |
| Files to Submit | `Makefile, *.h, *.c, in directory philo_bonus/` |
| Makefile | `NAME, all, clean, fclean, re` |
| Arguments | les mêmes |
| External Function | `memset, printf, malloc, free, write, fork, kill, exit, pthread_create, pthread_detach, pthread_join, usleep, gettimeofday, waitpid, sem_open, sem_close, sem_post, sem_wait, sem_unlink` |
| Libft authorized | No |
| Description | Philosophers with processes and semaphores |

- « The program of the bonus part takes the same arguments as the mandatory program. It has to comply with the requirements of the Global rules chapter. »
- « All the forks are put in the middle of the table. »
- « They have no states in memory, but the number of available forks is represented by a semaphore. »
- « Each philosopher must be represented as a separate process. However, the main process should not act as a philosopher. »
- Encadré : « The bonus part will only be assessed if the mandatory part is PERFECT. … If you have not passed ALL the mandatory requirements, your bonus part will not be evaluated at all. »

À noter [sujet ; déduit] : le bonus autorise `pthread_create`, `pthread_detach`, `pthread_join` mais **aucune** fonction `pthread_mutex_*` ; il autorise `exit` (absent de l'obligatoire) ; il n'autorise ni `sem_init`, ni `sem_getvalue`, ni `sem_trywait`, ni `wait` (seulement `waitpid`). La règle commune du chapitre II « Bonuses must be placed in _bonus.{c/h} files » est remplacée par le dossier `philo_bonus/` (« unless the subject specifies otherwise »).

### 1.5 Chapitres III, VII, IX [sujet]

- **III « AI Instructions »** : même texte que les autres sujets récents (libft v19.3, get_next_line v14.3, minitalk v5.0) ; rien de propre à philosophers.
- **VII « Readme Requirements »** : `README.md` à la racine, **en anglais** ; première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec l'usage de l'IA). Aucune section propre au projet (« Any required additions will be explicitly listed below. » : rien n'est listé).
- **IX « Submission and peer-evaluation »** : « Mandatory part directory: philo/ », « Bonus part directory: philo_bonus/ » ; paragraphe sur la modification en soutenance, le même que dans les autres sujets (« a minor behavior change, a few lines of code to write or rewrite, or an easy-to-add feature », « feasible within a few minutes »), « if it is mentioned in the evaluation guidelines ».

### 1.6 Règles communes (chapitre II) qui comptent pour philosophers [sujet]

- Norm, bonus compris ; une erreur de norme = 0.
- « Your functions should not quit unexpectedly (segmentation fault, bus error, double free, etc.) except for undefined behavior. »
- « All heap-allocated memory must be properly freed when necessary. Memory leaks will not be tolerated. »
- Makefile avec `-Wall -Wextra -Werror`, `cc`, sans relink.
- La règle `bonus` du Makefile : le sujet demande un Makefile **dans** `philo_bonus/`, avec `NAME, all, clean, fclean, re` ; il ne dit pas si `philo/Makefile` doit avoir une règle `bonus` [à vérifier sur la fiche actuelle].

### 1.7 Ce que le sujet ne dit pas (pour ne rien lui attribuer) [sujet ; relu en entier]

- **Arguments invalides** : rien sur un nombre négatif, nul, non numérique, trop grand, ni sur le nombre d'arguments faux. Rien sur `number_of_philosophers` = 0, ni sur `number_of_times_each_philosopher_must_eat` = 0. Les testers en font des cas d'erreur (2.2) : **convention de tester**.
- **Le point de départ du timestamp** : « the current timestamp in milliseconds » ; le sujet ne dit pas si c'est depuis le début de la simulation ou depuis 1970. La fiche ne le dit pas non plus [fiche].
- **Messages après la mort** : « The simulation stops when a philosopher dies » [sujet] ; rien n'interdit **écrit** qu'un autre message apparaisse après `died`. Les testers lisent le premier `died` (2.2). Ce qu'il faut afficher après une mort est une question que la page pose (§5.B.5).
- **Ordre des messages** : rien n'exige que les timestamps soient croissants d'une ligne à l'autre [à vérifier sur la fiche actuelle].
- **Fin par repas** : « at least » N fois ; rien sur un message de fin.
- **Philosophe seul** : « they will have access to just one fork » ; la fiche dit qu'il « should not eat and should die » (2.1). Le sujet ne dit pas comment.
- **Combien de philosophes** : aucune limite ; c'est la fiche qui dit « Do not test with more than 200 philosophers » (2.1).
- **Bonus et orphelins** : le sujet ne parle pas d'orphelins ; la fiche si (2.1).

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, dossier `Cursus/Philosophers` (<https://github.com/wormav/42_eval/tree/main/Cursus/Philosophers>). Une **capture d'écran** (`img/all.jpg`, 1080 × 13721, prise sur Android) de l'intra, **en anglais**, datée par ses métadonnées EXIF du **2023-01-25**, et une transcription `index.html` ; ajoutées au dépôt le 2025-01-30 (deux commits). J'ai vérifié sur un extrait de la capture (Guidelines, Error Handling, Global variables, philo code, début de philo testing) que la transcription concorde [lu]. Elle **précède** la v13.0 (pas de README ni de modification en soutenance). Contenu [fiche] :

- **Introduction** : les mêmes que les autres fiches.
- **Guidelines**, deux points propres au projet :
  - « You must verify the absence of data races. You are allowed to use any of the different tools available on the computer, such as valgrind with "--tool=helgrind" and "--tool=drd". In case of any data-race, the evaluation stops here. »
  - « You must also verify the absence of memory leaks. Any memory allocated on the heap must be properly freed before the end of execution. You are allowed to use any of the different tools available on the computer, such as leaks, valgrind, or e_fence. »
- **Partie obligatoire** :
  - « Error Handling » : « Any crash, undefined behavior, memory leak, or norm error means 0 to the project. On some slow hardware, the project might not work properly. If some tests don't work on your machine try to discuss it honestly before counting it as false. »
  - « Global variables » : « Check if there is any global variable which is used to manage the shared resources among the philosophers. If you find such a nasty thing, the evaluation stops here. »
  - « philo code » : « Check there is one thread per philosopher. » ; « Check there is only one fork per philosopher. » ; « Check if there is a mutex per fork and that it's used to check the fork value and/or change it. » ; « Check the outputs are never mixed up. » ; « Check how the death of a philosopher is verified and if there is a mutex to prevent a philosopher from dying and starting eating at the same time. »
  - « philo testing » : « Do not test with more than 200 philosophers. » ; « Do not test with time_to_die or time_to_eat or time_to_sleep set to values lower than 60 ms. » ; « Test 1 800 200 200. The philosopher should not eat and should die. » ; « Test 5 800 200 200. No philosopher should die. » ; « Test 5 800 200 200 7. No philosopher should die and the simulation should stop when every philosopher has eaten at least 7 times. » ; « Test 4 410 200 200. No philosopher should die. » ; « Test 4 310 200 100. One philosopher should die. » ; « Test with 2 philosophers and check the different times: a death delayed by more than 10 ms is unacceptable. » ; « Test with any values of your choice to verify all the requirements. Ensure philosophers die at the right time, that they don't steal forks, and so forth. »
- **Partie bonus** :
  - « philo_bonus code » : « Check that there is one process per philosopher and that the main process is not a philosopher. » ; « Check that there are no orphan processes at the end of the execution of this program. » ; « Check if there is a single semaphore that represents the number of forks. » ; « Check the output is protected against multiple access. To avoid a scrambled display. » ; « Check how the death of a philosopher is verified and if there is a semaphore to prevent a philosopher from dying and starting eating at the same time. »
  - « philo_bonus testing » : les mêmes tests, **sans** `1 800 200 200`.
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Invalid compilation, Norme, Cheat, Crash, Concerning situation, Leaks, Forbidden function, Can't support / explain code.

Conséquences [déduit] :
- La fiche ne cite **pas** `-fsanitize=thread` : ses outils sont helgrind et drd. Or drd ne regarde pas les variables de la pile par défaut (2.3, concept 9) : « drd ne dit rien » ne prouve rien si les données partagées sont sur la pile de `main`.
- « a mutex to prevent a philosopher from dying and starting eating at the same time » et « a semaphore to prevent … » décrivent **ce que le correcteur va chercher**. Les pages citent la phrase et posent la question (« quelles données sont lues par un thread et écrites par un autre au même moment ? ») sans dire où mettre ce verrou (§5).
- « Do not test … lower than 60 ms » et « more than 200 philosophers » bornent la soutenance, pas le programme.
- Les tests de la fiche ne précisent pas **comment** on mesure le retard de la mort (« a death delayed by more than 10 ms ») : en pratique, en lisant les timestamps (dernier `is eating` du philosophe + `time_to_die`, comparé à la ligne `died`) [déduit].

### 2.2 Testers publics

| Tester | URL | Ce qu'il teste réellement | Remarques |
|---|---|---|---|
| **LazyPhilosophersTester** (MichelleJiam) | <https://github.com/MichelleJiam/LazyPhilosophersTester> | « semi-automatic » (README) : `no-die.txt` (`5 800 200 200`, `5 600 150 150`, `4 410 200 200`, `100 800 200 200`, `105 800 200 200`, `200 800 200 200`) lancés pendant un délai choisi (10 s par défaut) par `PhilosophersChecker.py`, qui dit seulement si quelqu'un est mort ; `yes-die.txt` (`1 800 200 200`, `4 310 200 100`, `4 200 205 200`, `5 800 200 200 7`, `4 410 200 200 10`, et cinq cas à un argument négatif : « should error and not run (no crashing) ») à **juger à l'œil** [lu dans les fichiers]. | Dernier push 2024-11-07. Le README dit « 2021 curriculum ». Les arguments négatifs « should error » sont une **convention de tester** (1.7). Ne regarde ni les data races ni le retard de la mort. |
| **Philosphers-42Project-Tester** (newlinuxbot) | <https://github.com/newlinuxbot/Philosphers-42Project-Tester> | `start.sh` : test 1 `4 310 200 100` doit écrire `died` ; tests 2 et 3 `4 410 200 200` et `5 800 200 200` doivent tourner encore après 10 s (`pgrep`) ; test 4 `4 410 200 200 N` doit s'arrêter seul, avec au moins `N × 4` lignes `eating` ; test 5 lance 10 fois `2 60 60 60` et compare le **timestamp du premier `died` d'un lancement à l'autre** (écart > 10 → échec) ; test 6 (bonus) `10 410 200 200` doit donner **11** processus `philo_bonus` (`pgrep … \| wc -l`) [lu dans `start.sh`]. | Dernier push 2023-07-24. Le test 5 mesure la **régularité** de l'heure de mort d'un lancement à l'autre, pas le retard par rapport à la mort réelle : **convention de tester**. Il suppose des timestamps **relatifs au début** (sinon les valeurs de deux lancements ne se comparent pas) [déduit]. Le test 6 fixe « un processus par philosophe plus le principal » ; un `philo_bonus` qui crée d'autres processus échouerait [déduit]. Utilise `sleep 10` et `pgrep` : dépend de la machine. |
| philosophers-visualizer (nafuka11) | <https://github.com/nafuka11/philosophers-visualizer> | Page web : on colle la sortie de son programme, elle dessine une frise par philosophe (manger, dormir, penser, mort) [lu, README]. | Dernier push 2025-10-13. Un outil pour **lire** ses logs, pas un tester. Ne vérifie rien. |
| 42-philosophers-tester (dantonik) | <https://github.com/dantonik/42-philosophers-tester> | — | Dernier push 2022-12. Non lu [à vérifier avant de le citer]. |
| concurrency-stress-tester (AbdallahZerfaoui) | <https://github.com/AbdallahZerfaoui/concurrency-stress-tester> | « Validates mutex locking logic, detects deadlocks, and benchmarks timestamp accuracy » (description) | Dernier push 2026-01. Non lu [à vérifier]. |

Aucun tester lu ne lance helgrind, drd ou TSan : la vérification des data races est faite **à la main** par le correcteur (fiche) [lu ; déduit].

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes sur `pthread_*`, `usleep`, `gettimeofday`, `sem_*`, `fork`, `waitpid`, `atoi`, gcc ou valgrind sont **[testé]** (programmes en Annexe A, numéros entre parenthèses), en amd64 sauf mention. Les lignes sur `philo` décrivent ce qu'attendent le sujet, la fiche ou les testers.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| `main` rend la main sans `pthread_join` (02) | Un thread qui dort 1 s puis écrit : avec `join`, la ligne `thread : j'ai fini` apparaît ; sans, **rien** : le thread meurt avec le processus | « the main thread performs a return from main(). This causes the termination of all threads in the process. » [man pthread_create(3)]. Les messages qu'un thread n'a pas encore écrits sont perdus [déduit]. |
| Thread jamais joint, valgrind (04) | `--leak-check=full` : thread joint → « All heap blocks were freed » ; jamais joint → « possibly lost: 272 bytes in 1 blocks » (amd64 et arm64) | Ce bloc vient de `pthread_create` (la pile et la structure du thread). « Failure to join with a thread that is joinable … produces a "zombie thread" » [man pthread_join(3)]. Une fuite signalée au correcteur, sans `malloc` de l'étudiant [déduit]. |
| `pthread_join` sur un thread détaché (03) | `pthread_detach` → 0 ; `pthread_join` ensuite → **22** (`Invalid argument`, EINVAL), le thread dormant encore | « EINVAL thread is not a joinable thread » [man pthread_join(3)]. Un thread détaché ne s'attend plus : comment savoir qu'il a fini avant de libérer ce qu'il utilise ? [déduit ; question de page]. Si le thread est **déjà terminé**, son identifiant peut avoir été réutilisé : comportement indéfini [man pthreads(7)] ; l'expérience garde le thread vivant pour cette raison. |
| Compiler sans `-pthread` (01) | Compile et marche (glibc **2.35** : les fonctions `pthread_*` et `sem_*` sont dans la libc) | Les man pages disent « Compile and link with -pthread » ; d'autres systèmes en ont besoin. Le Makefile devrait le garder [man ; déduit]. |
| Compteur partagé sans mutex, 2 threads × 1 000 000 (05) | Jamais 2 000 000 en 50 lancements amd64 et 5 arm64 : entre **1 006 972** et **1 656 986** ; avec un mutex : **2 000 000** à chaque fois | `n++` lit, ajoute, écrit : deux threads peuvent lire la même valeur. C'est la data race type. La valeur obtenue n'a **aucun sens** et change à chaque lancement. |
| Le même programme en `-O2` (07) | **2 000 000** à chaque lancement (40 sur 40, amd64 et arm64) | Le compilateur transforme la boucle ; le résultat **paraît** juste, la data race est toujours là (comportement indéfini, N1570 5.1.2.4p25) [testé ; lu]. Un résultat juste ne prouve rien : seul un outil le dit. |
| Lire une variable qu'un autre thread écrit (09) | helgrind : « Possible data race during read of size 4 » ; avec le même mutex des deux côtés : 0 erreur | « Je ne fais que lire » n'empêche pas la data race : il suffit qu'un autre thread écrive au même moment. Un drapeau « quelqu'un est mort » lu sans mutex est exactement ce cas [déduit]. |
| helgrind sur le compteur (06) | Sans mutex : « Possible data race during read of size 8 » et « … write of size 8 », `ERROR SUMMARY: 2 errors from 2 contexts` ; avec : 0 erreur | Outil cité par la fiche. 1 000 itérations suffisent : helgrind ne dépend pas d'une course réelle, il regarde l'ordre des accès et des verrous [manuel Helgrind ; testé]. |
| drd sur une variable de la **pile** (08) | drd par défaut : **0 erreur** ; même programme, variable sur le **tas** : 2 000 erreurs ; `--check-stack-var=yes` sur la pile : 2 000 erreurs ; helgrind sur la pile : 2 erreurs | `--check-stack-var=yes|no  Whether or not to report data races on stack variables [no].` [lu, `valgrind --tool=drd --help`]. Des données partagées rangées sur la pile de `main` passent sous drd sans option. |
| `-fsanitize=thread` | amd64 sous Rosetta : `FATAL: ThreadSanitizer: unexpected memory mapping`, code 66 ; arm64 : refusé par seccomp ; arm64 avec `seccomp=unconfined` : « WARNING: ThreadSanitizer: data race » (22) | Ne tourne pas au banc des pages (en-tête). Le compteur affiche **2000** (juste) sous TSan : TSan ralentit, la course ne se voit pas dans la valeur, l'outil la voit quand même. TSan et valgrind ne se combinent pas [lu, codequoi]. |
| Même mutex verrouillé deux fois par le même thread (10) | `timeout 2` → code **124** (blocage) | Mutex par défaut (« fast ») : « the calling thread is suspended until the mutex is unlocked, thus effectively causing the calling thread to deadlock » [man pthread_mutex_lock(3), glibc-doc]. POSIX : `PTHREAD_MUTEX_DEFAULT` relock → « undefined behavior » [man 3posix]. |
| Mutex jamais rendu (10) | Un thread verrouille puis se termine ; `main` le demande après `join` → code **124** | Un `lock` attend **pour toujours** ; pas de délai, pas d'erreur. Un thread bloqué dans `lock` ne voit rien d'autre (une mort, une fin de simulation) [déduit]. Lien avec le philosophe seul (1.7) : la page pose la question sans y répondre. |
| Deux mutex pris dans un ordre différent, threads **l'un après l'autre** (11) | `fini sans blocage` ; helgrind : `lock order "0x… before 0x…" violated`, 1 erreur ; drd : 0 erreur | helgrind signale l'ordre incohérent **même quand le blocage ne s'est pas produit** [manuel Helgrind, « Inconsistent Lock Orderings »]. drd ne le signale pas. |
| Les mêmes threads **en même temps**, pause entre les deux `lock` (13) | 40 lancements sur 40 (amd64 et arm64) → code **124** | Le deadlock à deux verrous. Sans la pause, il est plus rare et dépend de l'ordonnancement : un programme peut passer 100 tests et bloquer en soutenance [déduit]. Non vérifiable comme valeur : `verif` sur le code 124 seulement avec la pause. |
| Famine : un mutex ne promet aucun ordre | Pas d'expérience (dépendrait de l'ordonnancement) | « If there are threads blocked on the mutex object … when pthread_mutex_unlock() is called, … the scheduling policy shall determine which thread shall acquire the mutex. » [man pthread_mutex_lock(3posix)]. Le premier arrivé n'est pas forcément servi le premier : un thread peut attendre pendant que d'autres reprennent le mutex encore et encore [déduit]. Différent du deadlock : le programme **avance**, `timeout` ne voit rien, et quelqu'un finit par « mourir normalement ». « Every philosopher needs to eat and should never starve » [sujet] ; `5 800 200 200` « No philosopher should die » [fiche]. |
| `pthread_mutex_destroy` d'un mutex verrouillé (12) | → **16** (`Device or resource busy`, EBUSY) ; après `unlock` → 0 ; helgrind : « pthread_mutex_destroy of a locked mutex » | Le `destroy` échoue en silence si on ne teste pas son retour [man pthread_mutex_lock(3) : « EBUSY the mutex is currently locked »]. |
| `usleep(200000)` une fois (14) | Mesuré **244 à 262 ms** en amd64, dont 24 à 47 ms de lancement du programme ; **208 à 212 ms** en arm64 | « suspends execution … for (at least) usec microseconds. The sleep may be lengthened slightly by any system activity … or by the granularity of system timers. » [man usleep(3)]. Jamais moins, parfois plus. |
| 100 × `usleep(1000)` / 1 000 × `usleep(100)` (14) | 248 à 267 ms au lieu de 100 / 1 049 à 1 092 ms au lieu de 100 (amd64) ; 209 à 221 / 1 005 à 1 022 ms (arm64) | Chaque appel coûte au moins ~1 ms **dans la VM Docker** ; ce plancher n'est pas celui d'un Linux natif (carte minitalk §5.A.3) [à vérifier au cluster]. Additionner beaucoup de petits sommeils additionne aussi les retards [déduit]. |
| `usleep` quand la machine est chargée (24) | 100 × `usleep(1000)` : machine calme 227 à 250 ms, avec 32 boucles actives **532 à 956 ms** (amd64, Rosetta) ; en arm64 natif, **218 ms** dans les deux cas | La charge peut allonger les sommeils, ou pas : ça dépend de la machine (ici, de l'émulation). Des threads qui tournent sans jamais dormir chargent la machine comme ces boucles [déduit]. Un programme juste « sur ma machine » peut mourir sur celle du correcteur (fiche : « slow hardware »). |
| `gettimeofday` (15) | `tv_sec` ≈ **1,79 milliard** (secondes depuis 1970), `tv_usec` de 0 à 999 999 ; `sizeof(tv_sec)` = `sizeof(tv_usec)` = **8**, `sizeof(int)` = 4 | Des millisecondes depuis 1970 (≈ 1,79 × 10¹²) **ne tiennent pas dans un `int`** (max 2 147 483 647) [testé ; déduit]. La conversion en millisecondes est à écrire par l'étudiant (question de page). `gettimeofday` peut sauter si l'heure système change (« affected by discontinuous jumps in the system time ») [man gettimeofday(2)]. |
| 8 threads × 2 000 lignes, un `printf` par ligne (16) | 16 000 lignes, **0** mal formée (5 lancements sur 5) | `printf` sur un même `FILE` est thread-safe : POSIX exige que les fonctions de stdio le soient [man pthreads(7) ; testé]. Une ligne écrite d'un seul appel ne se coupe pas. |
| Une ligne en deux `write` (16) | 16 000 lignes dont **3 631 à 10 451** mal formées selon l'essai (11 lancements) | Entre deux appels, un autre thread peut écrire. « Check the outputs are never mixed up » (fiche). Le nombre exact dépend de l'ordonnancement : non vérifiable comme valeur. |
| `atoi` de la libc (21) | `"abc"` → 0 ; `"12abc"` → 12 ; `""` → 0 ; `" +7"` → 7 ; `"2147483648"` → **-2147483648** ; `"99999999999"` → **1215752191** | `atoi` n'est pas autorisée (ni la libft) ; un `ft_atoi` copié de la libft se comporte comme ça. Le sujet ne dit rien des arguments invalides ; les testers attendent une erreur sans crash (convention, 1.7). « 0 » pour « abc » se confond avec un vrai 0 [déduit]. |
| Sémaphore nommé qui reste (17) | `sem_open("/horizon_demo", O_CREAT \| O_EXCL, …)` → créé, `/dev/shm/sem.horizon_demo` existe après la fin du programme ; second lancement → `SEM_FAILED (File exists)` ; après `sem_unlink` → recréé | « The semaphore name is removed immediately » par `sem_unlink`, pas par `sem_close` ni par la fin du processus [man sem_unlink(3), sem_overview(7)]. Un `philo_bonus` qui plante laisse ses sémaphores, avec **leur valeur** [déduit]. |
| Sémaphore de valeur 2, 5 processus (18) | Journal : jamais plus de **2** places prises en même temps (5 sur 5) | `sem_wait` bloque à 0 [man sem_wait(3)] ; le sémaphore nommé est partagé entre processus après `fork` [man sem_overview(7)]. |
| Variable modifiée dans un thread / dans un enfant (23) | Thread : `42` vu par `main` ; enfant : `42` dans l'enfant, `0` chez le parent | Les threads partagent la mémoire ; après `fork`, chaque processus a **sa copie**. C'est pourquoi le bonus n'a ni mutex ni « état en mémoire » des fourchettes [déduit ; sujet]. |
| `printf` avant `fork`, sortie redirigée (23) | La ligne `apres le thread : valeur = 42`, écrite **avant** le `fork`, sort **deux fois** quand stdout est un pipe (à chaque lancement, amd64 et arm64) ; une seule fois vers un terminal (`script`) | Le tampon de stdio pas encore vidé est copié dans l'enfant, qui le vide à `exit` [déduit ; carte ft_printf concept 4]. Les testers lisent la sortie par un pipe ou un fichier : des messages en double peuvent apparaître chez eux et pas dans le terminal [déduit]. |
| `waitpid` et `kill` (19) | Enfant `exit(3)` → « exit, code 3 » ; enfant tué par `SIGKILL` → « tue par le signal 9 » ; `waitpid(-1, …)` sans enfant → **-1** | `WIFEXITED`/`WEXITSTATUS`, `WIFSIGNALED`/`WTERMSIG` [man waitpid(2)]. Le parent sait **comment** un enfant a fini. |
| Parent qui se termine avant son enfant (20) | L'enfant voit son parent passer de 15 à **1** ; un `sleep` laissé par un `sh` termine a pour parent **1** | « its "zombie" children (if any) are adopted by init(1) » [man waitpid(2)]. C'est l'orphelin que la fiche bonus interdit à la fin (« no orphan processes ») [fiche]. |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet philosophers v13.0 | PDF de l'intra (fourni par l'auteur) ; copie identique : `tdanielsousa/42_School`, `Subjects/philosophers_subject.pdf` | Exigences exactes | Source primaire. |
| R2 | Feuille de correction (copie wormav, capture 2023-01-25) | <https://github.com/wormav/42_eval/tree/main/Cursus/Philosophers> | helgrind/drd, tests `1 800 200 200` à `4 310 200 100`, 200 philosophes, 60 ms, orphelins | Seule copie publique trouvée ; antérieure à la v13.0. |
| R3 | `pthread_create(3)`, `pthread_join(3)`, `pthread_detach(3)` (man-pages 5.10) | <https://manpages.ubuntu.com/manpages/jammy/man3/pthread_create.3.html>, <https://manpages.ubuntu.com/manpages/jammy/man3/pthread_join.3.html>, <https://manpages.ubuntu.com/manpages/jammy/man3/pthread_detach.3.html> | Les quatre façons dont un thread finit (dont « return from main() »), « zombie thread », EINVAL, « automatically released » | Les fonctions autorisées. La section EXAMPLE de `pthread_create(3)` crée des threads qui affichent leurs arguments : générique, sans danger. |
| R4 | `pthreads(7)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man7/pthreads.7.html> | Ce que les threads partagent (« the same global memory ») et non (la pile) ; thread-safety de stdio ; identifiants réutilisés | Vue d'ensemble officielle. |
| R5 | `pthread_mutex_lock(3posix)`, `pthread_mutex_init(3posix)`, `pthread_mutex_destroy(3posix)` (POSIX 2017, manpages-posix-dev) | <https://manpages.ubuntu.com/manpages/jammy/man3/pthread_mutex_lock.3posix.html> | Tableau « Relock / Unlock When Not Owner » par type de mutex ; `DEFAULT` → comportement indéfini | Sur Ubuntu, `man pthread_mutex_lock` ouvre la page de **glibc-doc** (LinuxThreads, « fast » mutex) si elle est installée, sinon rien : les pages donnent l'URL [testé : `manpages-dev` 5.10 ne contient pas `pthread_mutex_lock.3`]. |
| R6 | `pthread_mutex_lock(3)` (glibc-doc 2.35) | <https://manpages.ubuntu.com/manpages/jammy/man3/pthread_mutex_lock.3.html> | « fast » mutex : relock → « deadlock » ; EBUSY de `destroy` | Plus lisible que la page POSIX ; décrit une ancienne implémentation (LinuxThreads), dont les noms de types ne sont plus ceux de POSIX. À citer avec cette réserve. Sa section EXAMPLE protège une variable globale `x` : générique. |
| R7 | `usleep(3)`, `gettimeofday(2)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man3/usleep.3.html>, <https://manpages.ubuntu.com/manpages/jammy/man2/gettimeofday.2.html> | « (at least) usec microseconds », « lengthened slightly » ; `struct timeval`, « discontinuous jumps » | Les deux fonctions de temps autorisées. |
| R8 | `sem_overview(7)`, `sem_open(3)`, `sem_wait(3)`, `sem_post(3)`, `sem_close(3)`, `sem_unlink(3)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man7/sem_overview.7.html> (et les pages de chaque fonction) | Sémaphores nommés `/somename`, `/dev/shm/sem.somename`, valeur, blocage à 0, `sem_close` ≠ `sem_unlink`, EEXIST | Le bonus. |
| R9 | `fork(2)`, `waitpid(2)`, `kill(2)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man2/waitpid.2.html> | Statuts, zombies, adoption par init | Le bonus ; renvoi aux cartes pipex et minitalk (R15). |
| R10 | Manuel Valgrind, Helgrind | <https://valgrind.org/docs/manual/hg-manual.html> | « Detected errors: Data Races », « Inconsistent Lock Orderings », conseils pour lire un rapport | Outil cité par la fiche. Version en ligne, plus récente que 3.18 ; les messages cités sont ceux du banc [testé]. |
| R11 | Manuel Valgrind, DRD | <https://valgrind.org/docs/manual/drd-manual.html> | `--check-stack-var`, messages « Conflicting load/store » | Outil cité par la fiche ; l'option de la pile est le piège. |
| R12 | ThreadSanitizer (documentation clang) | <https://clang.llvm.org/docs/ThreadSanitizer.html> | Usage `-fsanitize=thread -g`, surcoût, rapports | Outil courant, absent de la fiche ; à présenter avec ses limites (ne tourne pas au banc, peut ne pas tourner selon le noyau, §5.A.2). |
| R13 | LLNL, « POSIX Threads Programming » (B. Barney) | <https://hpc-tutorials.llnl.gov/posix/> | Création, `join`/`detach`, passage d'arguments, mutex, en anglais | Tutoriel de référence, ne parle pas des philosophes [lu] ; marqué « no longer supported », gardé à titre d'archive. Il présente aussi les condition variables, **non autorisées** : le dire. |
| R14 | codequoi, « Threads, mutex et programmation concurrente en C » | <https://www.codequoi.com/threads-mutex-et-programmation-concurrente-en-c/> | En français : threads, compteur partagé, mutex, deadlock à deux mutex, helgrind, drd, `-fsanitize=thread` | Ne parle pas du projet ni des philosophes dans le texte [lu]. **Réserve** : sa partie deadlock cite des façons de l'éviter, dont imposer un ordre de prise des verrous : c'est une piste de stratégie (§5.B.3). |
| R15 | Cartes pipex, minitalk, get_next_line d'Horizon | `docs/ressources/pipex-carte.md` (processus, `fork`, `waitpid`), `minitalk-carte.md` (`kill`, signaux, `usleep` dans la VM Docker), `get_next_line-carte.md` (valgrind memcheck) | Processus, signaux, fuites | Les pages renvoient au lieu de répéter. |
| R16 | `write(2)`, `flockfile(3)`, `setbuf(3)` (5.10) | <https://manpages.ubuntu.com/manpages/jammy/man2/write.2.html>, <https://manpages.ubuntu.com/manpages/jammy/man3/flockfile.3.html>, <https://manpages.ubuntu.com/manpages/jammy/man3/setbuf.3.html> | `write` : un appel système, sans verrou de stdio ; `flockfile` : le verrou du `FILE` que prend chaque fonction de stdio ; `setbuf` : tampon par ligne vers un terminal, par bloc vers un fichier ou un pipe | Liens de la page `afficher-sans-melanger` (ajoutés au bouclage, tâche 12). Même hôte et même version que R3-R9. |
| R17 | `timeout(1)` (coreutils, jammy) | <https://manpages.ubuntu.com/manpages/jammy/man1/timeout.1.html> | EXIT STATUS : 124 quand la commande dépasse le délai | Lien de la page `deadlock` (ajouté au bouclage, tâche 12) ; c'est l'outil qui rend un deadlock vérifiable. |

### 3.2 Écartées (ou réservées à la décision de l'auteur)

| Ressource | URL | Raison |
|---|---|---|
| Dijkstra, EWD310 « Hierarchical ordering of sequential processes » (1971) | <https://www.cs.utexas.edu/~EWD/transcriptions/EWD03xx/EWD310.html> | Source **historique** du problème (« We now turn to the problem of the Five Dining Philosophers. ») ; mais elle donne une **solution complète** à sémaphores (états thinking/hungry/eating, un sémaphore privé par philosophe) [lu]. À ne pas lier depuis les pages avant la soutenance ; citable dans la Vue d'ensemble comme origine du problème, sans lien (§5.B.4). |
| Wikipédia, « Dining philosophers problem » | <https://en.wikipedia.org/wiki/Dining_philosophers_problem> | Décrit les solutions classiques (hiérarchie des ressources, arbitre, Chandy/Misra) : c'est la stratégie du projet. Écartée (§5.B.4). |
| Dépôts GitHub d'étudiants « philosophers » | (nombreux) | Corrigés. Les copies du sujet qu'ils contiennent ont servi au recoupement (1.1), rien d'autre. |
| Articles et vidéos « philosophers 42 expliqué » | — | Décrivent la stratégie et le moniteur pas à pas ; écartés sans être listés. |
| dantonik/42-philosophers-tester, AbdallahZerfaoui/concurrency-stress-tester | voir 2.2 | Non lus. |

---

## 4. Concepts

Découpage en **10 pages**. L'ordre suit le travail d'un étudiant : comprendre ce qu'est un thread, voir une data race, la corriger avec un mutex, voir le prix d'un mutex mal utilisé (deadlock), puis le temps, la surveillance de la mort, l'affichage, les outils, et le bonus. Chaque page répond à au moins un piège de 2.3.

Les expériences se font dans le banc ou sur un poste Linux 42. Les programmes C sont des **jouets** (compteur, drapeau, deux mutex, threads bavards, parking) ; aucun ne contient de philosophe, de fourchette, de repas ni de mort. Sauf mention contraire, chaque résultat attendu est **[testé]** 5 fois en amd64 et une fois en arm64.

**Atelier interactif** : le type `atelier` des pages n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Les idées ci-dessous sont des pistes ; à défaut, des étapes « prédis puis teste » suffisent.

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de philosophers v13.0 | Deux programmes, arguments, cinq messages, 10 ms, pas de data race, fiche (tests, 200, 60 ms), arguments invalides, ce que le sujet ne dit pas. |
| 2 | `threads` | Threads : `pthread_create`, `pthread_join`, `pthread_detach` | Créer, attendre, détacher ; `main` qui rend la main tue tout ; thread non joint et valgrind. |
| 3 | `data-races` | Mémoire partagée et data race | Ce que les threads partagent ; compteur faux ; `-O2` qui cache ; lire aussi est une course. |
| 4 | `mutex` | Mutex : un seul thread à la fois | `init`/`lock`/`unlock`/`destroy` ; compteur juste ; même mutex des deux côtés ; EBUSY. |
| 5 | `deadlock` | Deadlock et famine : attendre pour toujours, ou trop longtemps | Relock, mutex jamais rendu, deux mutex dans un ordre différent ; `timeout` et 124 ; helgrind « lock order » ; famine (aucun ordre garanti). |
| 6 | `temps-et-usleep` | Mesurer le temps et dormir : `gettimeofday` et `usleep` | `struct timeval`, millisecondes et `int`, `usleep` dort au moins, plancher de la VM, charge. |
| 7 | `surveiller-la-mort` | Mourir à l'heure : qui regarde, et quand ? | Définition de `time_to_die`, 10 ms, données lues et écrites par plusieurs threads, arrêter tous les threads, philosophe seul ; **questions** seulement. |
| 8 | `afficher-sans-melanger` | Afficher sans mélanger les lignes | `printf` thread-safe, deux `write` qui se mélangent, format exact, ordre et timestamps. |
| 9 | `outils-data-races` | Les outils : helgrind, drd, ThreadSanitizer | Lire un rapport ; drd et la pile ; TSan et ses limites ; fuites des threads. |
| 10 | `bonus-processus-semaphores` | Bonus : processus et sémaphores nommés | `fork` et la copie de la mémoire, `sem_open`/`sem_unlink`, valeur, `waitpid`/`kill`, orphelins. |

---

### Concept 1 : Vue d'ensemble de philosophers v13.0

**À comprendre**
1. Deux programmes, deux dossiers : `philo/` (threads et mutex) et, en bonus, `philo_bonus/` (processus et sémaphores), chacun avec son Makefile. Libft interdite, variables globales interdites [sujet].
2. Les arguments : `number_of_philosophers time_to_die time_to_eat time_to_sleep [number_of_times_each_philosopher_must_eat]`, durées en **millisecondes** [sujet].
3. Un philosophe meurt s'il n'a pas **commencé** à manger dans les `time_to_die` ms qui suivent le **début** de son dernier repas (ou le début de la simulation) [sujet]. Lire la phrase lentement : le compte part du début du repas, pas de la fin [déduit].
4. Cinq messages, au format exact `timestamp_in_ms X has taken a fork` / `is eating` / `is sleeping` / `is thinking` / `died` ; aucun message ne doit en chevaucher un autre ; `died` à moins de **10 ms** de la mort réelle [sujet].
5. « Your program must not have any data races. » ; la fiche les cherche avec helgrind et drd et arrête la soutenance à la première [sujet ; fiche].
6. Les tests de la fiche : `1 800 200 200` (meurt), `5 800 200 200` (personne ne meurt), `5 800 200 200 7` (s'arrête après 7 repas chacun), `4 410 200 200` (personne), `4 310 200 100` (un meurt), 2 philosophes et le retard de la mort ; jamais plus de 200 philosophes ni de durée sous 60 ms [fiche].
7. Ce que le sujet ne dit pas : arguments invalides, timestamp relatif ou absolu, messages après `died` (1.7). Les testers attendent une erreur sans crash pour un argument négatif : **convention de tester** [lu].
8. Le bonus n'est corrigé que si l'obligatoire est « PERFECT » [sujet].

**Man pages** : aucune pour cette page ; la liste des fonctions autorisées du sujet (1.3, 1.4) est le plan des pages suivantes.

**Expériences**
1. Relire le sujet et écrire, **avant de coder**, pour chaque test de la fiche, ce qu'on doit voir à la fin de la sortie. [à faire par l'étudiant]
2. `nombres.c` (21) : ce que rend `atoi` de la libc pour `200`, `abc`, `12abc`, `""`, `-5`, `" +7"`, `2147483648`, `99999999999` → `200`, `0`, `12`, `0`, `-5`, `7`, `-2147483648`, `1215752191`. Question : lesquels de ces arguments ton programme doit-il refuser, et comment le sais-tu ? (encadré : `atoi` n'est pas autorisée dans philo) [testé]

**Atelier interactif** : pas utile. Une checklist (deux dossiers, deux Makefiles, pas de globale, pas de libft, cinq messages, README en anglais, tests de la fiche) suffit.

**Quiz**
1. *Combien de programmes faut-il rendre si on fait le bonus ?* **Deux** : `philo` dans `philo/`, `philo_bonus` dans `philo_bonus/`.
2. *Un philosophe a commencé à manger à 1 000 ms, `time_to_die` vaut 800, `time_to_eat` 200. À partir de quand meurt-il s'il ne remange pas ?* **1 800 ms** (début du dernier repas + 800).
3. *Le sujet dit-il ce que doit faire `./philo 5 -800 200 200` ?* **Non** ; les testers attendent une erreur sans crash.
4. *Dans combien de temps au plus le message `died` doit-il apparaître ?* **10 ms** après la mort réelle.

**Défi modification en soutenance** : « Ajoute un message `X is done` quand un philosophe a mangé `number_of_times_each_philosopher_must_eat` fois » ou « change le format des messages en `[timestamp] X ...` ». Combien d'endroits du code faut-il toucher ?

**Ressources** : R1, R2, LazyPhilosophersTester et newlinuxbot (2.2) présentés comme conventions.

---

### Concept 2 : Threads : `pthread_create`, `pthread_join`, `pthread_detach`

**À comprendre**
1. Un thread est un fil d'exécution **dans** le processus : il partage la mémoire (le tas, les variables `static`, les fd), mais a sa propre pile [man pthreads(7)].
2. `pthread_create(&t, NULL, fonction, arg)` lance `fonction(arg)` dans un nouveau thread et rend **0** si tout va bien, un **numéro d'erreur** sinon (pas `-1` ni `errno`) [man pthread_create(3)].
3. L'ordre dans lequel les threads s'exécutent n'est pas celui de leur création : `bonjour.c` (01) trie sa sortie pour la comparer [déduit ; testé].
4. Un thread finit quand sa fonction rend la main ; **tous** les threads finissent si `main` rend la main ou si un thread appelle `exit` [man pthread_create(3) ; testé, 02].
5. `pthread_join(t, &retour)` attend la fin de `t` et récupère ce qu'il a rendu. Un thread joignable qui n'est jamais joint devient un « zombie thread » ; valgrind montre 272 octets « possibly lost » [man pthread_join(3) ; testé, 04].
6. `pthread_detach(t)` : le thread libérera ses ressources tout seul en finissant ; on ne peut **plus** le joindre (EINVAL) [man pthread_detach(3), pthread_join(3) ; testé, 03]. Question que la page pose : si personne n'attend un thread détaché, qui sait qu'il a fini avant de libérer ce qu'il utilise ? [déduit]
7. L'argument `arg` est un **pointeur** : chaque thread doit recevoir l'adresse de **sa** donnée, qui doit exister tant que le thread s'en sert (`numeros[i]` de `bonjour.c`, pas une variable locale qui change à chaque tour de boucle) [déduit ; testé].
8. Sur la glibc 2.35, compiler sans `-pthread` marche ; les man pages le demandent, un Makefile le garde [man ; testé, 01].

**Man pages** : `pthread_create(3)` (DESCRIPTION : les quatre fins d'un thread ; RETURN VALUE), `pthread_join(3)` (NOTES : « zombie thread »), `pthread_detach(3)`.

**Expériences**
1. `bonjour.c` (01) : 4 threads, sortie triée → `main : les 4 threads sont joints`, puis `thread 1 : bonjour` … `thread 4 : bonjour`. Lancer plusieurs fois **sans** trier : l'ordre change-t-il ? [testé ; l'ordre non trié n'est pas vérifiable]
2. `oubli.c` (02) : `./oubli join` → `thread : j'ai fini` puis `main : je rends la main (join)` ; `./oubli rien` → seulement `main : je rends la main (rien)`. [testé, 5 fois]
3. `detache.c` (03) : `pthread_detach -> 0`, `pthread_join sur un thread detache -> 22 (Invalid argument)`. [testé]
4. `fuite.c` (04) sous `valgrind --leak-check=full` : `join` → « All heap blocks were freed -- no leaks are possible » ; `oubli` → « possibly lost: 272 bytes in 1 blocks ». [testé, amd64 et arm64]

**Atelier interactif** : « La ligne de vie ». Une frise par thread ; boutons `create`, `join`, `detach`, `return de main` ; on voit quel thread vit, lequel attend, lequel est tué avec le processus, lequel reste « zombie ». À défaut, les expériences 2 et 4 en étapes.

**Quiz**
1. *Que rend `pthread_create` en cas d'erreur ?* **Un numéro d'erreur** (non nul), pas -1.
2. *`main` fait `return (0)` alors qu'un thread tourne encore. Que devient le thread ?* **Il est terminé** avec le processus.
3. *Peut-on faire `pthread_join` sur un thread détaché ?* **Non** (EINVAL).
4. *valgrind signale 272 octets « possibly lost » venant de `pthread_create`. Cause la plus probable ?* **Un thread jamais joint.**

**Défi modification en soutenance** : « Fais afficher par `main`, après les `join`, combien de threads ont été créés » ou « remplace les `join` par des `detach` : que faut-il vérifier pour que le programme reste juste ? ».

**Ressources** : R3, R4, R13, R14.

---

### Concept 3 : Mémoire partagée et data race

**À comprendre**
1. Deux threads du même processus voient la **même** mémoire : une donnée passée par pointeur à deux threads est une donnée partagée [man pthreads(7) ; testé, 23].
2. Une **data race** : deux threads accèdent à la même donnée en même temps, au moins un des deux **écrit**, et rien ne les ordonne (pas de mutex). En C, c'est un comportement indéfini (N1570 5.1.2.4p25) [lu].
3. `compteur++` n'est pas une seule action : lire, ajouter 1, écrire. Deux threads peuvent lire la même valeur et écrire le même résultat : un ajout est perdu [déduit]. Au banc, 2 × 1 000 000 ajouts donnent entre ~1 000 000 et ~1 650 000, jamais 2 000 000 en 25 lancements [testé, 05].
4. Le résultat **change** à chaque lancement ; une valeur juste ne prouve pas l'absence de course : en `-O2`, le même programme affiche 2 000 000 à chaque fois et la course est toujours là [testé, 07].
5. **Lire** une donnée qu'un autre thread écrit est aussi une data race : `drapeau.c` (09), helgrind « Possible data race during read » [testé].
6. Ce qui ne se partage pas : les variables locales d'un thread (sa pile), tant que leur adresse ne sort pas du thread [man pthreads(7) ; déduit].
7. Question que la page pose et **ne résout pas** : dans ton programme, fais la liste des données que plus d'un thread lit ou écrit. Pour chacune : qui écrit, qui lit, quand ?

**Man pages** : `pthreads(7)` (premiers paragraphes : ce que les threads partagent).

**Expériences**
1. `compteur.c` (05) sans mutex, 5 lancements de `./sans_verrou 1000000` : `attendu 2000000, obtenu N` avec N ≠ 2000000 (valeur différente à chaque fois). Prédire avant. [testé, 25 lancements ; `verif` : au moins une ligne dont la valeur n'est pas 2000000, jamais une valeur précise]
2. Le même en `-O2` (07) : `obtenu 2000000` 5 fois. Question : la course a-t-elle disparu ? [testé]
3. `drapeau.c` (09) sous helgrind : une erreur « Possible data race during read of size 4 » sans mutex. [testé]

**Atelier interactif** : « Deux mains, un compteur ». Deux threads, trois étapes chacun (lire, ajouter, écrire) ; l'étudiant choisit l'ordre des six étapes et voit la valeur finale ; un bouton « mutex » interdit d'entrelacer. À défaut, l'expérience 1 en étapes.

**Quiz**
1. *Deux threads ajoutent 1 000 000 chacun à un compteur partagé sans mutex. Le résultat ?* **Imprévisible**, souvent moins de 2 000 000.
2. *Le programme affiche le bon résultat 10 fois de suite. Est-il sans data race ?* **Non**, on ne peut pas le savoir comme ça.
3. *Un thread écrit un drapeau, un autre le lit seulement. Data race ?* **Oui**, s'il n'y a rien pour les ordonner.
4. *Une variable locale d'un thread, jamais passée à un autre, peut-elle être dans une data race ?* **Non.**

**Défi modification en soutenance** : « Ajoute un compteur du nombre total de messages affichés, lu par `main` à la fin » : sans data race.

**Ressources** : R4, R10, R14.

---

### Concept 4 : Mutex : un seul thread à la fois

**À comprendre**
1. Un mutex est un verrou : entre `pthread_mutex_lock(&m)` et `pthread_mutex_unlock(&m)`, **un seul** thread à la fois. Les autres attendent dans `lock` [man pthread_mutex_lock(3)].
2. Cycle de vie : `pthread_mutex_init` avant tout usage, `pthread_mutex_destroy` quand plus personne ne s'en sert ; toutes rendent **0** ou un numéro d'erreur [man].
3. Le compteur protégé (05, `-D VERROU`) donne **2 000 000** à chaque fois [testé].
4. Un mutex ne protège que si **tous** les accès à la donnée passent par **le même** mutex, lectures comprises (09) [testé ; déduit].
5. Le mutex protège une **donnée**, pas une fonction : la question est « quelles données ce mutex garde-t-il ? » [déduit]. La fiche demande « a mutex per fork and that it's used to check the fork value and/or change it » [fiche].
6. `pthread_mutex_destroy` sur un mutex verrouillé échoue (EBUSY) ; détruire puis réutiliser est un comportement indéfini [man ; testé, 12].
7. `unlock` d'un mutex qu'on ne tient pas : comportement indéfini pour le type par défaut [man 3posix, tableau]. Les types « error checking » qui le détectent passent par `pthread_mutexattr_*`, **non autorisées** [sujet ; man].
8. Garder un mutex longtemps fait attendre tous les autres threads qui le demandent [déduit ; man : « suspends the calling thread until the mutex is unlocked »]. Question de page : que se passe-t-il pour les autres threads si l'un dort (`usleep`) en tenant un mutex ?

**Man pages** : `pthread_mutex_lock(3posix)` (DESCRIPTION, le tableau des types), `pthread_mutex_init(3posix)`, `pthread_mutex_destroy(3posix)` ; ou `pthread_mutex_lock(3)` de glibc-doc (R6, avec sa réserve).

**Expériences**
1. `compteur.c` avec `-D VERROU` (05) : `attendu 2000000, obtenu 2000000`, 5 fois sur 5. [testé, 25 lancements]
2. `drapeau.c -D VERROU` (09) sous helgrind : `ERROR SUMMARY: 0 errors`. [testé]
3. `detruire.c` (12) : `destroy d'un mutex verrouille -> 16 (Device or resource busy)`, `destroy apres unlock -> 0 (Success)`. [testé]

**Atelier interactif** : « La clé des toilettes ». Trois threads, une ressource, une clé ; on voit qui attend dans `lock`, qui tient la clé ; un bouton « oublier `unlock` ». À défaut, les expériences en étapes.

**Quiz**
1. *Deux threads utilisent deux mutex différents pour protéger la même variable. Est-ce protégé ?* **Non.**
2. *Que rend `pthread_mutex_destroy` sur un mutex verrouillé (glibc) ?* **EBUSY** (16).
3. *Faut-il un mutex pour une donnée que plusieurs threads lisent mais que personne n'écrit après le lancement des threads ?* **Non** (aucune écriture concurrente).
4. *`pthread_mutexattr_settype` est-elle autorisée dans philo ?* **Non.**

**Défi modification en soutenance** : « Ajoute un compteur partagé du nombre de repas pris par tous, protégé, et affiche-le à la fin » ou « ajoute une statistique qui demande de lire deux données protégées par deux mutex différents ».

**Ressources** : R5, R6, R13, R14.

---

### Concept 5 : Deadlock et famine : attendre pour toujours, ou trop longtemps

**À comprendre**
1. `pthread_mutex_lock` attend **sans limite** : pas de délai, pas d'erreur, pour le type par défaut [man]. Un thread bloqué ne fait plus rien d'autre [déduit].
2. Trois façons de bloquer, toutes vues au banc [testé] :
   - verrouiller deux fois le même mutex dans le même thread (10, `deux_fois.c`) ;
   - un mutex que son propriétaire ne rend jamais (10, `jamais_rendu.c`, le thread se termine en le tenant) ;
   - deux threads qui prennent deux mutex dans un **ordre différent** et se retrouvent chacun à attendre celui de l'autre (13, `croise.c`).
3. Un blocage se montre avec `timeout` : la commande est tuée au bout du délai et `timeout` rend **124** [testé].
4. Le blocage à deux mutex dépend de l'ordonnancement : avec une pause entre les deux `lock`, 40 lancements sur 40 bloquent ; sans pause, il peut ne jamais se produire en test et arriver en soutenance [testé ; déduit].
5. helgrind repère l'**ordre incohérent** même quand le blocage ne s'est **pas** produit (11 : les deux threads tournent l'un après l'autre, helgrind dit quand même `lock order … violated`) ; drd ne le signale pas [testé ; manuel Helgrind].
6. **Famine ≠ deadlock** : dans un deadlock, plus personne n'avance ; dans une famine, le programme tourne, mais un thread n'obtient jamais (ou trop tard) ce qu'il attend. Un mutex ne garantit pas que le thread qui attend depuis le plus longtemps passe le premier : « the scheduling policy shall determine which thread shall acquire the mutex » [man pthread_mutex_lock(3posix)]. `timeout` attrape un deadlock, pas une famine [déduit]. « Every philosopher needs to eat and should never starve » [sujet]. Question de page, sans réponse : un thread peut-il attendre un mutex indéfiniment pendant que ses voisins le prennent et le rendent sans arrêt ?
7. Le **philosophe seul** : « they will have access to just one fork », et la fiche attend qu'il meure sans manger [sujet ; fiche]. Question de page, sans réponse : s'il attend une seconde fourchette qui n'existe pas, qu'arrive-t-il à son thread, et le programme se termine-t-il ?
8. Questions de stratégie que la page pose **sans y répondre** : quand deux threads ont besoin de deux mutex, comment éviter que chacun en tienne un et attende l'autre ? Que se passe-t-il avec N threads en cercle ? Ces questions **sont** le cœur du projet (§5).

**Man pages** : `pthread_mutex_lock(3posix)` (colonne « Relock » du tableau) ; `pthread_mutex_lock(3)` glibc-doc (« effectively causing the calling thread to deadlock ») ; `timeout(1)` (EXIT STATUS : 124).

**Expériences**
1. `deux_fois.c` (10) : `premier lock : obtenu`, puis `timeout 2` → `code : 124`. [testé, 5 fois]
2. `jamais_rendu.c` (10) : `thread joint, main demande le mutex`, puis `code : 124`. [testé, 5 fois]
3. `ordre.c` (11) : `fini sans blocage` ; helgrind : `lock order "0x… before 0x…" violated`, `ERROR SUMMARY: 1 errors`. [testé, 5 fois]
4. `croise.c` (13) : `timeout 1` → `code : 124`, 5 fois sur 5 dans chacun des 8 lancements. Retirer les `usleep` et relancer 20 fois : combien de blocages ? [testé avec la pause ; sans pause non vérifiable]

**Atelier interactif** : « Le carrefour ». Deux (puis trois, puis N) threads et autant de mutex disposés en cercle ; l'étudiant choisit pour chaque thread l'ordre de prise et avance pas à pas ; l'atelier montre l'attente circulaire quand elle apparaît. Il **ne propose pas** de règle d'ordre (§5.B.3). À défaut, les expériences 3 et 4 en étapes.

**Quiz**
1. *Un thread verrouille deux fois le même mutex (type par défaut). Que se passe-t-il ?* **Il bloque** (deadlock), ou comportement indéfini selon POSIX.
2. *Que rend `timeout 2 ./programme` si le programme bloque ?* **124.**
3. *helgrind signale « lock order violated » mais le programme n'a jamais bloqué en test. Faut-il s'en soucier ?* **Oui** : le blocage est possible.
4. *Un thread se termine en tenant un mutex. Un autre fait `lock` sur ce mutex : que se passe-t-il ?* **Il attend pour toujours.**
5. *Le programme tourne, personne n'est bloqué, mais un thread n'obtient presque jamais le mutex. Deadlock ?* **Non** : famine ; `timeout` ne la détecte pas.

**Défi modification en soutenance** : « Ajoute un troisième mutex, utilisé par deux threads avec l'un des deux premiers : vérifie avec helgrind qu'aucun ordre incohérent n'apparaît ».

**Ressources** : R5, R6, R10, R14 (avec sa réserve).

---

### Concept 6 : Mesurer le temps et dormir : `gettimeofday` et `usleep`

**À comprendre**
1. `gettimeofday(&tv, NULL)` remplit une `struct timeval` : `tv_sec` (secondes depuis le 1ᵉʳ janvier 1970) et `tv_usec` (microsecondes, de 0 à 999 999) [man gettimeofday(2) ; testé, 15].
2. Le sujet parle en **millisecondes** ; la conversion est à écrire par l'étudiant. La page donne les unités (1 s = 1 000 ms = 1 000 000 µs) et les deux champs bruts de `horloge.c`, puis demande : combien de ms se sont écoulées entre `t0` et `t1` ? [déduit ; §5.B.2]
3. Des millisecondes depuis 1970 font environ 1,79 × 10¹² : **trop grand pour un `int`** (`sizeof(int)` = 4, max 2 147 483 647) ; `tv_sec` et `tv_usec` sont sur 8 octets au banc [testé]. Question : quel type choisis-tu, et as-tu besoin de compter depuis 1970 ? (1.7 : le sujet ne fixe pas l'origine.)
4. `usleep(n)` dort **au moins** `n` µs, souvent plus : « The sleep may be lengthened slightly by any system activity or by the time spent processing the call or by the granularity of system timers. » [man usleep(3)]. Au banc : `usleep(200000)` → 208 à 212 ms (arm64), 244 à 262 ms en amd64 dont 24 à 47 ms de lancement [testé, 14].
5. Beaucoup de petits sommeils additionnent leurs retards : dans la VM Docker, aucun `usleep` ne dure moins d'~1 ms (100 × `usleep(1000)` : 248 à 267 ms en amd64, 209 à 221 ms en arm64) [testé ; carte minitalk §5.A.3]. Sur un Linux natif le plancher est bien plus bas [à vérifier au cluster].
6. Quand la machine est chargée (beaucoup de threads qui ne dorment pas), les retards **peuvent** grandir : ×2 à ×4 en amd64 sous Rosetta avec 32 boucles actives, rien en arm64 natif [testé, 24]. Ça dépend de la machine : ne rien promettre, tester avec 200 threads.
7. `usleep` peut renvoyer -1 (EINVAL) pour 1 000 000 µs ou plus « On systems where that is considered an error » ; pas sur la glibc [man ; à vérifier : non testé au-delà de 200 000].
8. `gettimeofday` n'est pas monotone : elle peut sauter si l'heure système change [man]. `clock_gettime` serait mieux mais **n'est pas autorisée** [sujet].
9. Questions que la page pose **sans y répondre** : si un thread doit dormir 200 ms mais pouvoir réagir avant, un seul `usleep(200000)` convient-il ? Si `usleep` dépasse toujours un peu, comment le programme sait-il quelle heure il est vraiment ? (la réponse attendue par les étudiants, une fonction de sommeil « précis », est hors carte : §5).

**Man pages** : `gettimeofday(2)` (DESCRIPTION : `struct timeval` ; NOTES : « discontinuous jumps »), `usleep(3)` (DESCRIPTION, ERRORS).

**Expériences**
1. `horloge.c` (15) : deux lignes `tv_sec = …, tv_usec = …` ; calculer à la main l'écart en ms (environ 250 et un peu plus). `sizeof(tv_sec) = 8, sizeof(tv_usec) = 8, sizeof(int) = 4`. [testé ; `verif` sur la forme des lignes et `tv_usec` < 1 000 000]
2. `dodo.c` (14) : `0 x usleep(0)` (le coût du lancement), `1 x usleep(200000)`, `100 x usleep(1000)`, `1000 x usleep(100)` : comparer « demandé » et « mesuré ». [testé ; `verif` : mesuré ≥ demandé, regex large]
3. `charge` (24) : la même mesure avec 32 boucles actives. [banc seulement, non vérifiable]

**Atelier interactif** : « Le réveil en retard ». Une frise en ms ; l'étudiant demande des sommeils (un long, dix courts) et voit le réveil réel (valeurs du banc) ; un curseur « charge de la machine ». Il ne montre **pas** comment rattraper le retard. À défaut, l'expérience 2.

**Quiz**
1. *`tv_sec = 10, tv_usec = 900000` puis `tv_sec = 11, tv_usec = 100000`. Combien de ms se sont écoulées ?* **200.**
2. *`usleep(1000)` peut-il durer moins de 1 ms ?* **Non** (au moins `usec`).
3. *Un `int` peut-il contenir le nombre de ms depuis 1970 ?* **Non.**
4. *`clock_gettime` est-elle autorisée dans philo ?* **Non.**

**Défi modification en soutenance** : « Affiche les timestamps en dixièmes de seconde au lieu des millisecondes » ou « fais partir les timestamps de 1000 au lieu de 0 ».

**Ressources** : R7, R15 (carte minitalk, `usleep` dans la VM Docker).

---

### Concept 7 : Mourir à l'heure : qui regarde, et quand ?

Page **à questions** : elle rassemble les règles et les mécanismes déjà vus, et pose les questions de conception sans y répondre (§5.B.5). Aucune expérience ne contient de surveillance.

**À comprendre**
1. La règle : mort si le philosophe n'a pas **commencé** à manger dans les `time_to_die` ms depuis le **début** de son dernier repas ou du début de la simulation ; message `died` à moins de **10 ms** de la mort réelle [sujet].
2. « Philosophers do not communicate with each other. » et « Philosophers do not know if another philosopher is about to die. » [sujet]. Question de page : alors **qui** sait qu'un philosophe est mort ?
3. Un thread qui dort (`usleep`) ou qui attend (`lock`) ne voit rien pendant ce temps (concepts 5 et 6) [déduit]. Question : si celui qui doit remarquer la mort est occupé 200 ms, quand le message sortira-t-il ?
4. L'heure du dernier repas est **écrite** par un thread et **lue** par un autre : c'est le cas de `drapeau.c` (09), une data race si rien ne protège les deux accès [testé ; déduit]. La fiche demande « a mutex to prevent a philosopher from dying and starting eating at the same time » [fiche]. Question : quelles données faut-il lire **ensemble**, sous le même verrou ?
5. Quand une mort est constatée, **tous** les threads doivent finir, et `main` doit pouvoir les joindre (concept 2) ; un thread bloqué dans `lock` pour toujours ne finit pas (10) [testé ; déduit]. Questions : comment un thread apprend-il que la simulation est finie ? Que doit-il ne plus faire ?
6. Messages après `died` : le sujet ne l'écrit pas, mais « The simulation stops when a philosopher dies » ; les testers lisent le premier `died` [sujet ; lu]. Question : un `is eating` imprimé 1 ms après un `died` est-il acceptable ? (§5.B.5)
7. Le test « 2 philosophes, a death delayed by more than 10 ms is unacceptable » se juge **en lisant les timestamps** : dernier `is eating` du mort + `time_to_die`, comparé à la ligne `died` [fiche ; déduit]. Le test 5 de newlinuxbot compare, lui, l'heure de mort d'un lancement à l'autre (**convention de tester**, 2.2).
8. Philosophe seul (`1 800 200 200`) : il « should not eat and should die » [fiche] ; le programme doit **se terminer** [déduit].
9. Famine (concept 5) : un philosophe peut-il attendre pendant que ses voisins mangent tour à tour, jusqu'à mourir ? Question seulement.
10. Questions de conception, **sans réponse** : qui vérifie ? à quelle fréquence ? que coûte une vérification trop fréquente (charge, concept 6) et trop rare (10 ms) ? que se passe-t-il à 200 philosophes ?

**Man pages** : aucune nouvelle ; relire `pthread_join(3)` et `usleep(3)`.

**Expériences**
1. Avec sa propre sortie : lancer `./philo 2 400 200 200` puis `./philo 4 310 200 100`, et pour chaque `died`, retrouver à la main le dernier `is eating` du même philosophe ; calculer l'écart avec `time_to_die`. [à faire par l'étudiant]
2. Relancer `drapeau.c` (09) : remplacer mentalement « drapeau » par « heure du dernier repas ». Où sont l'écriture et la lecture dans ton code ? [testé pour drapeau.c ; le reste à faire par l'étudiant]
3. `philosophers-visualizer` (2.2) sur sa propre sortie : la mort tombe-t-elle là où on l'attend ? [à faire par l'étudiant]

**Atelier interactif** : « La frise du jugement ». On colle une sortie (la sienne ou un exemple **fabriqué à la main**, pas produit par un programme de philosophes) ; l'atelier calcule pour chaque `died` l'heure de mort réelle d'après les lignes `is eating` et affiche l'écart (≤ 10 ms ou non). Il ne dit rien du code. À défaut, l'expérience 1.

**Quiz**
1. *Dernier `is eating` du philosophe 2 à 400 ms, `time_to_die` 310, `died` affiché à 722. Acceptable ?* **Non** : mort réelle à 710, message 12 ms après.
2. *Lire l'heure du dernier repas pendant qu'un autre thread l'écrit, sans mutex : data race ?* **Oui.**
3. *Le sujet interdit-il explicitement un message après `died` ?* **Non** (il dit que la simulation s'arrête).
4. *`./philo 1 800 200 200` : le philosophe doit-il manger ?* **Non** ; il doit mourir (fiche).

**Défi modification en soutenance** : « Fais afficher, au moment de la mort, depuis combien de ms le philosophe n'avait pas mangé » ou « ajoute un argument qui fait s'arrêter la simulation au bout de N ms même si personne n'est mort ».

**Ressources** : R1, R2, nafuka11 (2.2).

---

### Concept 8 : Afficher sans mélanger les lignes

**À comprendre**
1. « A displayed state message should not overlap with another message. » [sujet] ; « Check the outputs are never mixed up. » [fiche].
2. Une ligne écrite en **un seul** appel à `printf` ne se coupe pas : stdio verrouille le `FILE` pendant l'appel (POSIX exige des fonctions de stdio thread-safe) ; au banc, 8 threads × 2 000 lignes → 0 ligne mal formée [man pthreads(7) ; testé, 16].
3. Une ligne écrite en **deux** appels (`write` du début, `write` de la fin) se mélange : 3 631 à 10 451 lignes cassées sur 16 000 au banc [testé, 16]. Le nombre dépend de l'ordonnancement [déduit].
4. « Pas mélangé » ne suffit pas : l'**ordre** compte aussi. Deux threads qui prennent l'heure puis affichent peuvent afficher dans l'ordre inverse de leurs timestamps [déduit]. Question de page : est-ce que ton programme peut afficher `200 1 is eating` après `201 2 is sleeping` ? Est-ce grave ? (1.7)
5. Le format est exact : `timestamp_in_ms X has taken a fork`, une espace entre chaque champ, pas de couleur ni de texte en plus [sujet]. Les testers cherchent `died`, `eating` avec `grep` (2.2) [lu].
6. stdout redirigé vers un fichier ou un pipe est **tamponné** par stdio : les lignes sortent par blocs, l'ordre entre threads reste celui des appels [carte ft_printf concept 4 ; déduit]. Si le programme se termine sans vider le tampon (thread tué, `exit` non autorisé dans philo), des lignes peuvent manquer [déduit].
7. Bonus : plusieurs **processus** écrivent sur le même terminal ; chaque processus a son propre tampon stdio, le verrou de stdio ne les coordonne pas. La fiche : « Check the output is protected against multiple access. To avoid a scrambled display. » [fiche ; déduit]. Question de page : avec quoi ?

**Man pages** : `printf(3)` (pas de section sur les threads ; renvoyer à `pthreads(7)`, « Thread-safe functions »), `write(2)`.

**Expériences**
1. `bavards.c` (16) : `-- un : 16000 lignes, dont 0 mal formees`. [testé, 5 fois ; `verif` sur « 0 mal formees » pour `un`]
2. `bavards.c -D DEUX` : `-- deux : 16000 lignes, dont N mal formees`, N différent à chaque lancement. [testé ; non vérifiable comme valeur]
3. Sur sa propre sortie : `./philo 5 800 200 200 7 | grep -cvE '^[0-9]+ [0-9]+ (has taken a fork|is eating|is sleeping|is thinking|died)$'` doit afficher 0. [à faire par l'étudiant ; la commande ne fait que compter les lignes hors format]

**Atelier interactif** : « Deux stylos, une feuille ». Deux threads écrivent la même phrase, mot par mot ou d'un bloc ; l'étudiant choisit l'entrelacement. À défaut, les expériences 1 et 2.

**Quiz**
1. *8 threads appellent chacun `printf("%d ligne\n", n)` 1 000 fois. Une ligne peut-elle être coupée par une autre ?* **Non.**
2. *Une ligne écrite en deux `write` ?* **Oui**, elle peut être coupée.
3. *Le sujet autorise-t-il des couleurs dans les messages ?* **Non** : le format est donné tel quel.
4. *Dans le bonus, le verrou de stdio protège-t-il les lignes de deux processus différents ?* **Non.**

**Défi modification en soutenance** : « Ajoute la couleur du philosophe en début de ligne, sans casser la règle de non-mélange » ou « écris chaque message avec `write` au lieu de `printf` ».

**Ressources** : R4, R1, R2, R15 (carte ft_printf, tampon de stdio).

---

### Concept 9 : Les outils : helgrind, drd, ThreadSanitizer

**À comprendre**
1. Une data race ne se voit pas toujours dans le résultat (concept 3) : il faut un **outil**. La fiche cite `valgrind --tool=helgrind` et `--tool=drd` [fiche].
2. **helgrind** : `Possible data race during read of size 8 at 0x… by thread #3`, puis la pile de l'accès et `This conflicts with a previous write of size 8 by thread #2` ; `ERROR SUMMARY: N errors` à la fin [testé ; manuel Helgrind]. Il repère aussi les **ordres de verrouillage incohérents** (`lock order … violated`, concept 5) et les erreurs d'usage (`pthread_mutex_destroy of a locked mutex`, 12) [testé].
3. **drd** : `Conflicting load by thread 3 at 0x… size 4` ; **ne regarde pas les variables de la pile par défaut** : 0 erreur sur une donnée partagée rangée sur la pile de `main`, 2 000 avec `--check-stack-var=yes` ou si la donnée est sur le tas (08). Il ne signale pas l'ordre incohérent de `ordre.c` (11) [testé ; `drd --help`].
4. Compiler avec `-g` pour avoir les numéros de ligne dans les rapports [testé ; manuel].
5. valgrind ralentit beaucoup : garder des boucles courtes (1 000 tours suffisent à helgrind et drd, 06, 08), et ne pas juger le **temps** (morts, 10 ms) sous valgrind [testé ; déduit]. La fiche demande quand même de vérifier sous valgrind ; un programme qui « meurt » sous valgrind et pas sans n'est pas forcément faux (« On some slow hardware… », fiche) [fiche ; déduit].
6. **ThreadSanitizer** (`cc -fsanitize=thread -g`) : rapport `WARNING: ThreadSanitizer: data race`, puis `SUMMARY: … in ajouter`, code de sortie 66 ; ne se combine pas avec valgrind [testé en arm64 ; lu, codequoi]. **Ne tourne pas** au banc amd64 (Rosetta) ni en arm64 sous le seccomp par défaut de Docker (en-tête) ; sur certains noyaux récents il refuse aussi de démarrer (§5.A.2). La page le présente comme un outil en plus, pas comme celui de la fiche.
7. Les outils signalent ce qui **s'est exécuté** : un chemin du programme qui n'a pas tourné pendant le test n'est pas vérifié (la mort, la fin par repas, le philosophe seul : chacun à tester) [déduit ; manuel Helgrind].
8. Fuites : `valgrind --leak-check=full` ; un thread non joint laisse 272 octets « possibly lost » (04) [testé].

**Man pages** : pas de man page installée au banc pour valgrind ; manuels en ligne R10, R11 ; R12 pour TSan.

**Expériences**
1. `compteur.c` (06) sous helgrind, sans puis avec mutex : `ERROR SUMMARY: 2 errors from 2 contexts` puis `0 errors`. [testé, 5 fois]
2. `ou.c` (08) : drd `pile` → 0 erreur ; `tas` → 2 000 ; `--check-stack-var=yes` → 2 000 ; helgrind `pile` → 2. [testé, 5 fois]
3. `ordre.c` (11) sous helgrind et drd. [testé]
4. `ou.c` sous TSan (22) : au banc des pages, `FATAL: ThreadSanitizer: unexpected memory mapping` (amd64) ; sortie arm64 avec `seccomp=unconfined` montrée telle quelle. [testé ; `verif: null`]
5. Sur son propre `philo` : `valgrind --tool=helgrind ./philo 5 800 200 200 3` puis `--tool=drd --check-stack-var=yes`. [à faire par l'étudiant]

**Atelier interactif** : « Lire un rapport ». Un rapport helgrind réel (celui de 06) et le source ; l'étudiant clique sur les deux lignes en conflit. À défaut, l'expérience 1 annotée.

**Quiz**
1. *drd ne signale rien. Le programme est-il sans data race ?* **Pas forcément** : par défaut drd ignore la pile.
2. *helgrind dit « lock order violated » : de quel problème s'agit-il ?* **Un risque de deadlock.**
3. *Quelle option de compilation aide à lire les rapports ?* **`-g`.**
4. *Peut-on lancer un programme compilé avec `-fsanitize=thread` sous valgrind ?* **Non.**

**Défi modification en soutenance** : « Introduis volontairement une data race (une lecture non protégée), montre-la avec helgrind, puis corrige-la ».

**Ressources** : R10, R11, R12, R14.

---

### Concept 10 : Bonus : processus et sémaphores nommés

**À comprendre**
1. Dans le bonus, chaque philosophe est un **processus** (`fork`), et le processus principal n'en est pas un [sujet]. La fiche vérifie « one process per philosopher and that the main process is not a philosopher » ; newlinuxbot compte N + 1 processus (convention, 2.2) [fiche ; lu].
2. Après `fork`, l'enfant a une **copie** de la mémoire : une variable modifiée dans l'enfant ne change pas chez le parent (23), contrairement à un thread [testé ; man fork(2)]. D'où « no states in memory » : un mutex ou une variable ne peuvent plus servir entre processus [sujet ; déduit].
3. Un **sémaphore** est un compteur partagé : `sem_wait` le diminue de 1, et **bloque** s'il vaut 0 ; `sem_post` l'augmente de 1 et réveille un processus en attente [man sem_wait(3), sem_post(3)]. Le parking à 2 places (18) : jamais plus de 2 processus dedans [testé].
4. **Nommé** : `sem_open("/nom", O_CREAT, mode, valeur)` le crée ou l'ouvre ; il vit dans `/dev/shm/sem.nom` **après la fin des processus**, jusqu'à `sem_unlink` ; `sem_close` ferme seulement l'accès du processus [man sem_overview(7), sem_unlink(3), sem_close(3) ; testé, 17].
5. `O_CREAT | O_EXCL` échoue avec EEXIST si le nom existe déjà [man sem_open(3) ; testé]. Un sémaphore resté d'un lancement précédent (programme tué) garde **sa valeur** [déduit]. Question de page : que doit faire ton programme au démarrage pour ne pas hériter d'un vieux sémaphore ?
6. `waitpid` dit comment un enfant a fini : `exit` et son code, ou un signal (19) ; `kill(pid, SIGKILL)` termine un enfant [man waitpid(2), kill(2) ; testé]. Renvoi aux cartes pipex et minitalk (R15).
7. `printf` puis `fork` avec stdout redirigé : ce qui était dans le tampon de stdio sort **deux fois** (une fois par processus) ; dans un terminal (simulé par `script`), une seule fois : stdio vide son tampon à chaque ligne vers un terminal [testé, 23 ; carte ft_printf concept 4]. Question de page : à quel moment ton programme écrit-il, par rapport à ses `fork` ?
8. Un enfant dont le parent finit avant lui est **adopté** par le PID 1 (20) : c'est l'« orphan process » de la fiche (« no orphan processes at the end ») [man waitpid(2) ; fiche ; testé].
9. Le bonus autorise aussi `pthread_create`/`join`/`detach`, mais **pas** de mutex [sujet]. Questions de page, **sans réponse** : dans un processus, qui peut remarquer la mort de ce philosophe ? Comment le parent apprend-il qu'un enfant est mort, et que fait-il des autres ? Avec quoi protège-t-on l'affichage entre processus ?
10. La fiche cherche « a single semaphore that represents the number of forks » et « a semaphore to prevent a philosopher from dying and starting eating at the same time » [fiche] : citer, ne pas résoudre.

**Man pages** : `sem_overview(7)` (en entier), `sem_open(3)` (ERRORS : EEXIST), `sem_unlink(3)`, `sem_close(3)`, `sem_wait(3)`, `sem_post(3)`, `fork(2)`, `waitpid(2)` (NOTES : zombies et adoption), `kill(2)`.

**Expériences**
1. `copie.c` (23) : `apres le thread : valeur = 42`, `dans l'enfant : valeur = 42`, `apres l'enfant : valeur = 0`, et la première ligne **en double** quand la sortie passe par un pipe (`./copie | cat`), une seule fois dans un terminal (`script -qc ./copie /dev/null`). Prédire avant. [testé, 5 fois amd64 ; pipe aussi en arm64]
2. `nomme.c` (17) : `cree`, `sem.horizon_demo` dans `/dev/shm`, puis `SEM_FAILED (File exists)`, `sem_unlink -> 0`, `0` fichier, `sem_unlink -> -1 (No such file or directory)`, `cree`, `sem_unlink -> 0`. [testé, 5 fois]
3. `parking.c` (18) : `lignes : 10, au plus 2 places prises en meme temps`, puis `0` fichier dans `/dev/shm`. [testé, 5 fois ; `verif` : « au plus [12] »]
4. `statuts.c` (19) : `enfant 1 : exit, code 3`, `enfant 2 : tue par le signal 9`, `waitpid sans enfant -> -1`. [testé, 5 fois]
5. `orphelin.c` (20) : l'enfant voit son parent passer d'un PID à **1** ; `sh -c 'sleep 30 & exit 0'` laisse un `sleep` de parent 1. [testé ; PID par regex]

**Atelier interactif** : « Le parking ». Un compteur de places (le sémaphore), des voitures (processus) qui demandent et rendent une place ; un bouton « le programme plante » laisse le compteur dans `/dev/shm` avec sa valeur. Pas de fourchettes ni de philosophes. À défaut, les expériences 2 et 3.

**Quiz**
1. *Un enfant met une variable à 42 après `fork`. Le parent voit-il 42 ?* **Non.**
2. *`sem_close` supprime-t-il le sémaphore nommé ?* **Non** : c'est `sem_unlink`.
3. *`sem_open` avec `O_CREAT | O_EXCL` sur un nom qui existe déjà ?* **`SEM_FAILED`, EEXIST.**
4. *Le parent se termine pendant qu'un enfant tourne encore. Qui devient le parent de l'enfant ?* **Le PID 1** (init).

**Défi modification en soutenance** : « Fais afficher par le processus principal, à la fin, comment chaque enfant s'est terminé (code ou signal) » ou « change le nom des sémaphores et vérifie qu'il n'en reste aucun dans `/dev/shm` après un Ctrl-C ».

**Ressources** : R8, R9, R15 (cartes pipex et minitalk).

---

## 5. Incertitudes et décisions

### Règle anti-corrigé (appliquée à toute la carte et aux futures pages)

- **Jamais de programme qui simule des philosophes** : ni table, ni fourchettes, ni repas, ni cycle manger/dormir/penser, ni mort, même « pour montrer ». Les mécanismes se montrent sur des **jouets** : compteur partagé, drapeau, deux mutex pris dans un ordre différent, threads bavards, parking, enfants qui sortent ou sont tués.
- **Jamais la stratégie de prise des fourchettes** écrite pour le projet : ni ordre de prise (pairs/impairs, plus petit d'abord, hiérarchie), ni décalage de départ, ni arbitre, ni limite du nombre de mangeurs. Le deadlock se montre et se détecte ; comment l'éviter avec N threads en cercle reste une **question** (concept 5).
- **Jamais la boucle du moniteur** : ni « qui vérifie », ni fréquence, ni où mettre le verrou du dernier repas, ni comment arrêter les threads. Le concept 7 est une page de questions.
- **Jamais de fonction de sommeil « précis »** (boucle de petits `usleep` jusqu'à une échéance) ni de fonction qui rend l'heure en millisecondes : on mesure le dépassement de `usleep` avec `date` dans le shell, on montre les champs bruts de `gettimeofday`, et on pose les questions (concept 6).
- **Jamais de validation d'arguments écrite** : on montre ce que rend `atoi` de la libc et on pose la question.
- Les phrases de la fiche qui décrivent ce que le correcteur cherche (« a mutex to prevent a philosopher from dying and starting eating at the same time », « a single semaphore that represents the number of forks ») sont **citées**, jamais expliquées en termes de code.
- Règle héritée de minitalk (5.C.9) : chaque morceau autorisé peut rester, mais **aucune phrase de liaison** entre pages ne doit reconstituer la stratégie (par exemple relier « ordre incohérent » + « N threads en cercle » + « donc numérotez vos mutex »).

### 5.A Incertitudes factuelles

1. **Feuille de correction actuelle** : la seule copie publique est une capture de janvier 2023. La fiche v13.0 peut avoir ajouté la modification en soutenance, le README, `-fsanitize=thread`, ou changé les tests. **À vérifier sur l'intra.**
2. **TSan au cluster** : au banc, TSan ne démarre ni sous Rosetta (mapping mémoire) ni sous le seccomp par défaut de Docker (`personality`). Sur un Ubuntu 22.04 natif, il dépend du noyau : gcc 11 / clang 14 refusent de démarrer quand `vm.mmap_rnd_bits` vaut 32 (noyaux récents d'Ubuntu), problème connu corrigé dans les versions plus récentes de LLVM [à vérifier ; non testé au banc, qui n'a pas accès à ce réglage]. Les pages ne promettent pas que TSan marche au cluster.
3. **Temps** : toutes les durées viennent de la VM Docker (amd64 émulé : lancement ~25 ms, `usleep` ≥ ~1 ms ; arm64 : `usleep` ≥ ~1 ms). Sur un Linux natif, `usleep` est plus fin [à vérifier au cluster]. Ne citer aucune durée comme celle du cluster.
4. **Compteur sans mutex** : 25 lancements sur 25 faux au banc, avec 8 cœurs. Sur une machine à **un** cœur, la course serait plus rare [déduit]. La `verif` d'une page demande « au moins une valeur ≠ 2000000 sur 5 lancements », jamais une valeur.
5. **Deux `write` par ligne** (16) : 3 631 à 10 451 lignes cassées ; en théorie 0 est possible. Jamais une `verif` de valeur ; seulement la variante `printf` (0 mal formée).
6. **Deadlock à deux mutex** (13) : 35 sur 35 en amd64 et 5 sur 5 en arm64 avec la pause de 100 ms ; c'est un ordre de grandeur, pas une garantie. La `verif` (code 124) n'est sûre qu'avec la pause ; `timeout 1` borne chaque lancement, donc le délai de 20 s du banc n'est jamais atteint.
7. **N1570** : 5.1.2.4p25 relu dans le texte : « The execution of a program contains a data race if it contains two conflicting actions in different threads, at least one of which is not atomic, and neither happens before the other. Any such data race results in undefined behavior. » ; p4 définit « conflict » : « if one of them modifies a memory location and the other one reads or modifies the same memory location » (d'où « lire aussi », concept 3).
8. **Valeur EXIF de la fiche** : `DateTime` 2023-01-25 15:47:41, logiciel Android ; c'est la date de la capture, pas celle de la version de la fiche.
9. **`--init`** : toutes les expériences ont été lancées avec `--init` (brief) ; `npm run docs:verifier` n'en met pas. L'expérience 20 relancée **sans** `--init` (2 fois) : mêmes sorties, mais le PID 1 est `bash` au lieu de `docker-init` ; l'orphelin est adopté par le PID 1 dans les deux cas [testé]. Les autres expériences n'affichent rien qui dépende du PID 1 [déduit] ; à rejouer avec `npm run docs:verifier` au moment d'écrire les pages.
10. **Man pages des mutex** : `manpages-dev` 5.10 ne contient pas `pthread_mutex_lock(3)` ; sur un poste, `man pthread_mutex_lock` dépend de ce qui est installé (`glibc-doc` ou `manpages-posix-dev`) [à vérifier au cluster]. Les pages donnent l'URL.
11. **Testers non lus** : dantonik, AbdallahZerfaoui.
12. **Réponses des quiz** : toutes celles qui portent sur un original (`pthread_*`, `usleep`, `gettimeofday`, `sem_*`, `fork`, `waitpid`, valgrind) sont mesurées ou lues dans le man. Celles qui portent sur le projet viennent du sujet ou de la fiche ; aucune ne tranche un point où le sujet se tait.
13. **Durée de helgrind** : en arm64, 11 et 12 ont pris une fois **54 s** et **72 s** (au lieu de ~1,3 s à la relance), pendant que d'autres conteneurs tournaient sur la machine [testé]. Le délai de 20 s du banc des pages peut donc être dépassé par une commande valgrind quand l'hôte est chargé : garder les boucles courtes, une seule exécution valgrind par `verif` si possible [déduit].

### 5.B Décisions ouvertes pour l'auteur (proposition entre parenthèses)

1. **TSan dans les pages** : (a) `verif: null` avec la sortie arm64 du banc ; (b) ajouter au banc un mode « arm64 natif + `--security-opt seccomp=unconfined` » pour la seule page `outils-data-races`, ce qui demande de changer `scripts/verifier-docs.ts` (une option `dockerArgs` par banc) ; (c) ne pas parler de TSan. (Proposition : (a) pour cette PR ; (b) plus tard si d'autres projets en ont besoin. Ne pas lancer de conteneur `seccomp=unconfined` sans accord.)
2. **`gettimeofday` → millisecondes** : la page montre les champs bruts et les unités, et pose la conversion en exercice (quiz 1 du concept 6 avec des nombres). Faut-il aller jusqu'à écrire la formule ? (Proposition : non, c'est une ligne du projet.)
3. **Ordre de prise des verrous** : codequoi (R14) et toute ressource sur les deadlocks citent « imposer un ordre » comme remède. Garder R14 avec sa réserve, ou l'écarter ? (Proposition : garder, c'est une bonne ressource générale en français ; la page `deadlock` ne relie pas ce remède au cercle de N threads.)
4. **Dijkstra et Wikipédia** : les citer comme origine du problème dans la Vue d'ensemble (sans lien), ou pas du tout ? (Proposition : une phrase « problème posé par Dijkstra en 1965-1971 », sans lien ; les deux sources donnent la solution.)
5. **Page `surveiller-la-mort`** : une page entière de questions est inhabituelle. La garder (le correcteur pose ces questions, fiche), ou la fondre dans `temps-et-usleep` et `afficher-sans-melanger` ? Et faut-il dire que « messages après `died` » est toléré ou non ? (Proposition : garder la page ; ne pas trancher sur les messages après `died` tant que la fiche actuelle n'est pas lue, 5.A.1.)
6. **`jamais_rendu.c` et le philosophe seul** : le rapprochement « un thread qui attend un mutex jamais rendu ne finit pas » ↔ « le philosophe seul » est presque une indication. (Proposition : garder le fait dans `deadlock`, poser la question du philosophe seul dans `surveiller-la-mort`, sans phrase qui relie les deux.)
7. **Nombre de pages** : 10. `afficher-sans-melanger` est courte ; elle pourrait rejoindre `mutex`. (Proposition : 10, l'affichage est un critère à part de la fiche.)
8. **Programmes jouets qui utilisent des fonctions non autorisées** (`atoi`, `sleep`, `fflush`, `exit` dans un programme de `philo`, `fopen`, `pipe`, `ps`) : encadré « non autorisée dans philo » à chaque fois (comme minitalk 5.C.5). (Proposition : oui.)
9. **Questions qui orientent** : « si un thread doit dormir 200 ms mais pouvoir réagir avant, un seul `usleep(200000)` convient-il ? » (concept 6) et « si celui qui doit remarquer la mort est occupé 200 ms, quand le message sortira-t-il ? » (concept 7) mènent tout droit à la réponse habituelle. Les garder (ce sont les questions de soutenance) ou les retirer ? (Proposition : garder la seconde, qui part de la règle des 10 ms ; réécrire la première sans « mais pouvoir réagir avant ».)


### 5.C Errata et rulings de la branche `concepts-philosophers` (écriture des pages, tâches 1 à 12)

Errata de cette carte, trouvés en écrivant ou en relisant les pages :

1. **Compteur sans mutex (5.A.4, concept 3)** : sur **un seul cœur** (`--cpuset-cpus=0`), 10 lancements sur 10 donnent 2000000 [testé, relecture tâche 4]. La `verif` de la page `data-races` accepte donc toute valeur ; la preuve de la course passe par helgrind (au moins une « Possible data race », en `-O0` et en `-O2`). Plage mesurée en écrivant la page : jusqu'à 1 757 654, au-dessus du maximum de 1 656 986 relevé ici.
2. **Deux `write` par ligne (5.A.5, concept 8)** : jusqu'à 10 542 lignes cassées sur 16 000 mesurées en écrivant `afficher-sans-melanger` (ici : 10 451). La page dit « de 3 631 à plus de 10 000 ».
3. **`usleep` « au moins » (concept 6)** : vrai sauf interruption par un signal (`EINTR`, cité par le man) ; la page `temps-et-usleep` et son QCM 2 portent la réserve (relecture tâche 7). Les ~260 ms d'un `usleep(200000)` au banc comprennent le lancement du programme (25 à 70 ms) : la page ne les attribue plus au seul `usleep`.
4. **R13 (LLNL)** : le sommaire n'a pas de section sur les barrières (seulement « Condition Variables » puis « Topics Not Covered ») [lu, tâche 6].
5. **drd (concept 9)** : 200 erreurs pour 100 ajouts par thread dans la page `outils-data-races` (ici 2 000 pour 1 000) : même proportion, regex « tout nombre non nul ».
6. **`atoi` au-delà de `INT_MAX` (vue d'ensemble)** : comportement indéfini selon le standard ; les valeurs montrées sont celles de la glibc 2.35 (relecture tâche 2).
7. **`--init`** (5.A.9) : rejoué par `npm run docs:verifier`, qui lance chaque commande avec `--init` (tâche 1) ; l'orphelin du bonus est adopté par le PID 1 (`docker-init` au banc).

Rulings pris pendant l'écriture (en plus de ceux du plan) :

8. **Coffman** : le paragraphe sur les quatre conditions de Coffman a été supprimé de `deadlock`, parce qu'il précédait la question « Que peux-tu changer pour qu'il ne puisse plus se former ? » et désignait les leviers (relecture stricte tâche 6). Coffman n'apparaît sur aucune page.
9. **Lignes helgrind « Observed (incorrect) order » / « Required order was established »** gardées dans `deadlock` : l'étudiant les lira sur son propre code.
10. **Questions retirées parce qu'elles orientaient** : « un thread qui doit remarquer quelque chose à temps, mais qui attend dans `lock` » (`mutex`, tâche 5) ; la phrase qui rapprochait le philosophe seul d'un mutex jamais rendu (`surveiller-la-mort`, tâche 8, 5.B.6) ; la question qui composait la fonction d'affichage protégée (`afficher-sans-melanger`, tâche 9) ; « sachant que `pthread_create` est autorisée et aucun mutex » dans la question « La mort » du bonus (tâche 11).
11. **Jouets écartés** : le « parking » (5 enfants, sémaphore de valeur 2) n'est pas sur la page bonus, sa structure étant celle du bonus ; `relais.c` (enfant bloqué sur un sémaphore jusqu'au `sem_post` du parent) a été testé puis retiré (tâche 11).
12. **TSan** : `verif: null`, `sortie: null`, lignes de la carte citées une par une dans l'explication, étiquetées « banc arm64, seccomp=unconfined » ; `verifier-docs.ts` n'est pas modifié (5.B.1 (a)).
13. **Typographie** : titres de l'index « Les outils », « Bonus » et leurs copies (titre, precedent, suivant) passés en gabarits avec `${N}` au bouclage, avec les autres espaces ordinaires avant « : ; ? ! » des chaînes affichées (sorties de programmes exceptées).
14. **Outils de l'index** (au bouclage) : `pthreads(7)`, `pthread_mutex_lock(3posix)`, `usleep(3)`, `sem_overview(7)`, manuel Helgrind, tutoriel LLNL. Ni codequoi (R14, réserve 5.B.3), ni EWD310, ni Wikipédia, ni dépôt d'étudiant.

### 5.D À faire valider par l'auteur (état au bouclage)

1. **TSan en `verif: null`** (5.B.1) : il ne démarre pas au banc (Rosetta : « unexpected memory mapping » ; arm64 : seccomp refuse `personality`). Les lignes affichées par `outils-data-races` viennent de l'expérience 22, non rejouées par le banc des pages.
2. **« TSan et valgrind ne se combinent pas »** : lu chez codequoi, non rejoué ; la page le dit avec cette réserve, et le QCM 3 d'`outils-data-races` repose dessus.
3. **Lien du manuel Helgrind §7.3 dans `data-races`** (et citation dans `deadlock`) : le manuel décrit « Inconsistent Lock Orderings », donc la règle d'ordre des verrous (5.B.3). Le manuel Helgrind est aussi dans les outils de l'index. Ruling appliqué après la relecture finale : voir 13.
4. **Messages après `died`** : non tranchés, posés en questions (`vue-ensemble`, `afficher-sans-melanger`, `surveiller-la-mort`) tant que la fiche v13.0 n'est pas lue (5.A.1, 5.B.5).
5. **Conversion `gettimeofday` → millisecondes** : exercice sans formule (5.B.2).
6. **`pthread_barrier_*` dans des jouets** : non autorisées dans `philo`. `deadlock` le dit dans un encadré ; `afficher-sans-melanger` le dit par une incise dans le texte de `stylos.c` (« ne sont pas autorisées dans `philo` : elles ne servent qu'à rendre le jouet certain », avec renvoi à `deadlock`), qui couvre aussi `ordre.c`. Même fond, forme différente (encadré d'un côté, incise de l'autre) : à accepter, ou à passer en encadré « note » pour l'uniformité (relecture finale, M6).
7. **Sémaphore partagé après `fork`** : la page bonus pose la question (l'enfant peut-il se servir tel quel d'un sémaphore ouvert avant `fork` ?) et renvoie à `fork(3posix)`, qui y répond (« Any semaphores that are open in the parent process shall also be open in the child process ») ; `fork(2)` et `sem_overview(7)`, cités auparavant, n'en disent rien (relecture finale, M2).
8. **Question « Les fourchettes » du bonus** (« que représente la valeur de ce sémaphore à chaque instant ») : proche de la phrase du sujet qu'elle cite.
9. **`mans: ['man 3 pthread_create']` dans `vue-ensemble`** : la carte disait « aucune » (relecture tâche 2, M6).
10. **Défi de `deadlock`** : il porte sur le programme de l'étudiant (« et si un cycle peut se former ») au lieu du « troisième mutex » abstrait de la carte (relecture tâche 6, M2).
11. **`prendre-rendre` (bonus)** : ~11 s en 4 lancements parallèles sous émulation amd64, la `verif` la plus proche du plafond de 20 s du banc.
12. **Fiche v13.0 non relue** (5.A.1) : toutes les citations de la fiche viennent de la capture de janvier 2023.
13. **Manuel Helgrind et règle d'ordre des verrous** (relecture finale, I3) : le manuel reste dans les outils de l'index et dans les encadrés de `data-races` et `outils-data-races`, lié à l'ancre de la section data races (`hg-manual.html#hg-manual.data-races`). Retirés : dans `deadlock`, la citation du manuel (« whilst actual deadlocks are fairly obvious… », tirée de §7.3) et « « Required » ne veut pas dire que cet ordre-là est le bon » (remplacé par « « Required » désigne l'ordre que helgrind a vu en premier ») ; dans `outils-data-races`, « ordre incohérent » devient « ordres différents ». La page §7.3 reste à un clic de l'ancre et donne la règle générale (« all threads in the program must acquire the two locks in the order first L1 then L2 »), pas la façon de casser le cercle de N fourchettes. À confirmer, ou sortir le manuel des outils de l'index.

---

## Annexe A : programmes du banc

Chaque expérience est **une seule commande** `bash --posix -c`, telle qu'une vérification de page la lancerait : elle se place dans `"$(mktemp -d)"`, écrit ses sources par heredoc, compile en `-Wall -Wextra -Werror` (avec `-pthread` quand il y a des threads ou des sémaphores, `-g` sous valgrind) et lance. Aucune ne simule de philosophe.

Précautions communes :
- **Tout ce qui peut bloquer porte son `timeout`** dans la commande (10, 13) : le délai de 20 s du banc arrête le client `docker` sans forcément arrêter le conteneur (carte minitalk §5.A.15).
- **Pas de valeur qui dépend d'une course** : les `verif` portent sur un outil (helgrind, drd), sur un code de sortie (124), sur une propriété stable (« 0 mal formees », « au plus [12] places »), ou sur « au moins une valeur fausse sur 5 ».
- **valgrind** : boucles de 1 000 tours, pas plus.
- **Sémaphores** : chaque programme fait `sem_unlink` de ses noms (préfixe `horizon_`) ; le conteneur est jeté après chaque commande (`--rm`), `/dev/shm` avec.

Lancement : `./run.sh amd64|arm64 exp/NN-nom.sh [N]`.

Résultats de référence : 5 lancements en amd64 (log complet `log-amd64.txt`), 1 en arm64 (`log-arm64.txt`), dans le dossier du banc. Durées par lancement de `run.sh` en amd64 (client `docker` compris).

### `run.sh`

```sh
#!/bin/bash
# usage: ./run.sh amd64|arm64 exp/x.sh [N]  -- rejoue comme le banc des pages (bash --posix -c, --init), N fois, avec durée et code
c=$(cat "$2"); n=${3:-1}
case "$1" in amd64) set -- --platform linux/amd64 horizon-docs-verif-libft:22.04-amd64;; arm64) set -- horizon-libft-verif:22.04;; esac
for i in $(seq $n); do
  t0=$(perl -MTime::HiRes=time -e 'printf "%.2f", time')
  out=$(perl -e 'alarm 25; exec @ARGV' docker run --rm --init "$@" bash --posix -c "$c" 2>&1); st=$?
  t1=$(perl -MTime::HiRes=time -e 'printf "%.2f", time')
  echo "== essai $i : exit $st, $(echo "$t1 - $t0" | bc) s"; echo "$out"
done
```

### `00-env.sh`

Versions et outils du conteneur. Résultat : `nproc` 8, noyau 6.12.69-linuxkit, gcc 11.4.0, glibc 2.35, valgrind 3.18.1, bash 5.1.16, `/dev/shm` 64 Mo, PID 1 `docker-init`, `libtsan0` installé ; amd64 et arm64.

```sh
nproc; uname -m; uname -r; cc --version | head -1; ldd --version | head -1; valgrind --version; bash --version | head -1; command -v ps pgrep timeout setpriv; df -h /dev/shm | tail -1; ps -o pid,comm 1 2>/dev/null; dpkg -l | grep -E "libtsan|manpages" | awk '{print $2, $3}'
```

### `01-threads.sh`

Quatre threads, chacun reçoit l'adresse de son numéro ; sortie triée ; même programme sans `-pthread` (concept 2). Durée amd64 : 1,2 à 1,4 s.

```sh
cd "$(mktemp -d)" && cat > bonjour.c <<'FIN'
#include <pthread.h>
#include <stdio.h>

/* Chaque thread reçoit l'adresse de son propre numéro et l'affiche. */
static void	*dire_bonjour(void *arg)
{
	int	*numero;

	numero = arg;
	printf("thread %d : bonjour\n", *numero);
	return (NULL);
}

int	main(void)
{
	pthread_t	t[4];
	int			numeros[4];
	int			i;

	i = 0;
	while (i < 4)
	{
		numeros[i] = i + 1;
		if (pthread_create(&t[i], NULL, dire_bonjour, &numeros[i]) != 0)
			return (1);
		i++;
	}
	i = 0;
	while (i < 4)
		pthread_join(t[i++], NULL);
	printf("main : les 4 threads sont joints\n");
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread bonjour.c -o bonjour && ./bonjour > sortie && sort sortie && echo "--- sans -pthread :" && cc -Wall -Wextra -Werror bonjour.c -o sans && ./sans | tail -1
```

Résultat : {d[2]}

### `02-sans-join.sh`

Un thread qui dort 1 s : joint, puis jamais joint (concept 2). Durée amd64 : 1,9 à 2,0 s.

```sh
cd "$(mktemp -d)" && cat > oubli.c <<'FIN'
#include <pthread.h>
#include <stdio.h>
#include <unistd.h>

static void	*lent(void *arg)
{
	(void)arg;
	sleep(1);
	printf("thread : j'ai fini\n");
	return (NULL);
}

/* ./oubli join | ./oubli rien */
int	main(int argc, char **argv)
{
	pthread_t	t;

	(void)argc;
	pthread_create(&t, NULL, lent, NULL);
	if (argv[1][0] == 'j')
		pthread_join(t, NULL);
	printf("main : je rends la main (%s)\n", argv[1]);
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread oubli.c -o oubli && ./oubli join && echo "---" && ./oubli rien
```

Résultat : {d[2]}

### `03-detach.sh`

`pthread_join` sur un thread détaché encore vivant (concept 2). Durée amd64 : 0,9 à 1,6 s.

```sh
cd "$(mktemp -d)" && cat > detache.c <<'FIN'
#include <pthread.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

static void	*dort(void *arg)
{
	(void)arg;
	sleep(2);
	return (NULL);
}

int	main(void)
{
	pthread_t	t;
	int			r;

	pthread_create(&t, NULL, dort, NULL);
	r = pthread_detach(t);
	printf("pthread_detach -> %d\n", r);
	r = pthread_join(t, NULL);
	printf("pthread_join sur un thread detache -> %d (%s)\n", r, strerror(r));
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread detache.c -o detache && ./detache
```

Résultat : {d[2]}

### `04-valgrind-join.sh`

Thread joint ou jamais joint, sous memcheck (concepts 2, 9). Durée amd64 : 3,5 à 3,9 s.

```sh
cd "$(mktemp -d)" && cat > fuite.c <<'FIN'
#include <pthread.h>
#include <unistd.h>

static void	*rien(void *arg)
{
	return (arg);
}

/* ./fuite join : le thread est joint ; ./fuite oubli : il ne l'est jamais. */
int	main(int argc, char **argv)
{
	pthread_t	t;

	(void)argc;
	pthread_create(&t, NULL, rien, NULL);
	if (argv[1][0] == 'j')
		pthread_join(t, NULL);
	else
		usleep(200000);
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread -g fuite.c -o fuite && for m in join oubli; do echo "-- $m"; valgrind --leak-check=full ./fuite $m 2>&1 | grep -E "definitely lost:|possibly lost:|in use at exit|All heap blocks"; done
```

Résultat : {d[2]}

### `05-compteur.sh`

Compteur partagé, 2 threads × N, sans puis avec mutex, 5 lancements chacun (concepts 3, 4). Durée amd64 : 2,0 à 2,3 s.

```sh
cd "$(mktemp -d)" && cat > compteur.c <<'FIN'
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

/* Deux threads ajoutent 1 au même compteur, N fois chacun.
   Compilé avec -D VERROU, chaque ajout se fait sous un mutex. */
typedef struct s_partage
{
	long			compteur;
	long			n;
	pthread_mutex_t	verrou;
}	t_partage;

static void	*ajouter(void *arg)
{
	t_partage	*p;
	long		i;

	p = arg;
	i = 0;
	while (i < p->n)
	{
#ifdef VERROU
		pthread_mutex_lock(&p->verrou);
#endif
		p->compteur++;
#ifdef VERROU
		pthread_mutex_unlock(&p->verrou);
#endif
		i++;
	}
	return (NULL);
}

int	main(int argc, char **argv)
{
	t_partage	p;
	pthread_t	a;
	pthread_t	b;

	if (argc != 2)
		return (1);
	p.compteur = 0;
	p.n = atol(argv[1]);
	pthread_mutex_init(&p.verrou, NULL);
	pthread_create(&a, NULL, ajouter, &p);
	pthread_create(&b, NULL, ajouter, &p);
	pthread_join(a, NULL);
	pthread_join(b, NULL);
	pthread_mutex_destroy(&p.verrou);
	printf("attendu %ld, obtenu %ld\n", 2 * p.n, p.compteur);
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread compteur.c -o sans_verrou && cc -Wall -Wextra -Werror -pthread -D VERROU compteur.c -o avec_verrou || exit 1
echo "-- sans mutex"; for i in 1 2 3 4 5; do ./sans_verrou 1000000; done
echo "-- avec mutex"; for i in 1 2 3 4 5; do ./avec_verrou 1000000; done
```

Résultat : {d[2]}

### `06-outils.sh`

Le même compteur (1 000 tours) sous helgrind et drd (concept 9). Durée amd64 : 5,5 à 6,4 s.

```sh
cd "$(mktemp -d)" && cat > compteur.c <<'FIN'
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

/* Deux threads ajoutent 1 au même compteur, N fois chacun.
   Compilé avec -D VERROU, chaque ajout se fait sous un mutex. */
typedef struct s_partage
{
	long			compteur;
	long			n;
	pthread_mutex_t	verrou;
}	t_partage;

static void	*ajouter(void *arg)
{
	t_partage	*p;
	long		i;

	p = arg;
	i = 0;
	while (i < p->n)
	{
#ifdef VERROU
		pthread_mutex_lock(&p->verrou);
#endif
		p->compteur++;
#ifdef VERROU
		pthread_mutex_unlock(&p->verrou);
#endif
		i++;
	}
	return (NULL);
}

int	main(int argc, char **argv)
{
	t_partage	p;
	pthread_t	a;
	pthread_t	b;

	if (argc != 2)
		return (1);
	p.compteur = 0;
	p.n = atol(argv[1]);
	pthread_mutex_init(&p.verrou, NULL);
	pthread_create(&a, NULL, ajouter, &p);
	pthread_create(&b, NULL, ajouter, &p);
	pthread_join(a, NULL);
	pthread_join(b, NULL);
	pthread_mutex_destroy(&p.verrou);
	printf("attendu %ld, obtenu %ld\n", 2 * p.n, p.compteur);
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread -g compteur.c -o sans_verrou && cc -Wall -Wextra -Werror -pthread -g -D VERROU compteur.c -o avec_verrou || exit 1
for prog in sans_verrou avec_verrou; do
	echo "-- helgrind, $prog"; valgrind --tool=helgrind ./$prog 1000 2>&1 | grep -E "Possible data race|ERROR SUMMARY" | sort | uniq -c
	echo "-- drd, $prog"; valgrind --tool=drd ./$prog 1000 2>&1 | grep -E "Conflicting (load|store)|ERROR SUMMARY" | sort | uniq -c
done
```

Résultat : {d[2]}

### `07-O2.sh`

Le compteur sans mutex compilé en `-O2` (concept 3). Durée amd64 : 0,9 à 1,2 s.

```sh
cd "$(mktemp -d)" && cat > compteur.c <<'FIN'
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

/* Deux threads ajoutent 1 au même compteur, N fois chacun.
   Compilé avec -D VERROU, chaque ajout se fait sous un mutex. */
typedef struct s_partage
{
	long			compteur;
	long			n;
	pthread_mutex_t	verrou;
}	t_partage;

static void	*ajouter(void *arg)
{
	t_partage	*p;
	long		i;

	p = arg;
	i = 0;
	while (i < p->n)
	{
#ifdef VERROU
		pthread_mutex_lock(&p->verrou);
#endif
		p->compteur++;
#ifdef VERROU
		pthread_mutex_unlock(&p->verrou);
#endif
		i++;
	}
	return (NULL);
}

int	main(int argc, char **argv)
{
	t_partage	p;
	pthread_t	a;
	pthread_t	b;

	if (argc != 2)
		return (1);
	p.compteur = 0;
	p.n = atol(argv[1]);
	pthread_mutex_init(&p.verrou, NULL);
	pthread_create(&a, NULL, ajouter, &p);
	pthread_create(&b, NULL, ajouter, &p);
	pthread_join(a, NULL);
	pthread_join(b, NULL);
	pthread_mutex_destroy(&p.verrou);
	printf("attendu %ld, obtenu %ld\n", 2 * p.n, p.compteur);
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread -O2 compteur.c -o o2 && for i in 1 2 3 4 5; do ./o2 1000000; done
```

Résultat : {d[2]}

### `08-drd-pile.sh`

drd et une donnée partagée sur la pile ou sur le tas (concept 9). Durée amd64 : 5,5 à 9,4 s.

```sh
cd "$(mktemp -d)" && cat > ou.c <<'FIN'
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

/* Le même compteur sans mutex, rangé sur la pile de main (./ou pile)
   ou sur le tas (./ou tas). */
static void	*ajouter(void *arg)
{
	long	*compteur;
	int		i;

	compteur = arg;
	i = 0;
	while (i++ < 1000)
		(*compteur)++;
	return (NULL);
}

int	main(int argc, char **argv)
{
	long		sur_la_pile;
	long		*compteur;
	pthread_t	a;
	pthread_t	b;

	sur_la_pile = 0;
	compteur = &sur_la_pile;
	if (argc > 1 && argv[1][0] == 't')
		compteur = calloc(1, sizeof(long));
	if (compteur == NULL)
		return (1);
	pthread_create(&a, NULL, ajouter, compteur);
	pthread_create(&b, NULL, ajouter, compteur);
	pthread_join(a, NULL);
	pthread_join(b, NULL);
	printf("compteur = %ld\n", *compteur);
	if (compteur != &sur_la_pile)
		free(compteur);
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread -g ou.c -o ou || exit 1
for o in pile tas; do
	echo "-- drd, compteur : $o"; valgrind --tool=drd ./ou $o 2>&1 | grep -E "ERROR SUMMARY"
done
echo "-- drd --check-stack-var=yes, compteur sur la pile"; valgrind --tool=drd --check-stack-var=yes ./ou pile 2>&1 | grep -E "ERROR SUMMARY"
echo "-- helgrind, compteur sur la pile"; valgrind --tool=helgrind ./ou pile 2>&1 | grep -E "ERROR SUMMARY"
```

Résultat : {d[2]}

### `09-lecture.sh`

Un thread écrit un drapeau, l'autre le lit, sans puis avec mutex, sous helgrind (concepts 3, 4, 7). Durée amd64 : 3,2 à 3,4 s.

```sh
cd "$(mktemp -d)" && cat > drapeau.c <<'FIN'
#include <pthread.h>
#include <stdio.h>

/* Un thread écrit un drapeau, l'autre ne fait que le lire.
   -D VERROU : lecture et écriture sous le même mutex. */
typedef struct s_drapeau
{
	int				leve;
	pthread_mutex_t	verrou;
}	t_drapeau;

static void	*lever(void *arg)
{
	t_drapeau	*d;

	d = arg;
#ifdef VERROU
	pthread_mutex_lock(&d->verrou);
#endif
	d->leve = 1;
#ifdef VERROU
	pthread_mutex_unlock(&d->verrou);
#endif
	return (NULL);
}

static void	*regarder(void *arg)
{
	t_drapeau	*d;
	int			vu;

	d = arg;
#ifdef VERROU
	pthread_mutex_lock(&d->verrou);
#endif
	vu = d->leve;
#ifdef VERROU
	pthread_mutex_unlock(&d->verrou);
#endif
	return ((void *)(long)vu);
}

int	main(void)
{
	t_drapeau	d;
	pthread_t	a;
	pthread_t	b;

	d.leve = 0;
	pthread_mutex_init(&d.verrou, NULL);
	pthread_create(&a, NULL, lever, &d);
	pthread_create(&b, NULL, regarder, &d);
	pthread_join(a, NULL);
	pthread_join(b, NULL);
	pthread_mutex_destroy(&d.verrou);
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread -g drapeau.c -o sans && cc -Wall -Wextra -Werror -pthread -g -D VERROU drapeau.c -o avec || exit 1
for p in sans avec; do echo "-- helgrind, $p mutex"; valgrind --tool=helgrind ./$p 2>&1 | grep -E "Possible data race|ERROR SUMMARY"; done
```

Résultat : {d[2]}

### `10-deadlock.sh`

Relock du même mutex ; mutex jamais rendu ; `timeout 2` (concept 5). Durée amd64 : 5,3 s.

```sh
cd "$(mktemp -d)" && cat > deux_fois.c <<'FIN'
#include <pthread.h>
#include <stdio.h>

/* Le même thread verrouille deux fois le même mutex. */
int	main(void)
{
	pthread_mutex_t	m;

	pthread_mutex_init(&m, NULL);
	pthread_mutex_lock(&m);
	printf("premier lock : obtenu\n");
	fflush(stdout);
	pthread_mutex_lock(&m);
	printf("second lock : obtenu\n");
	return (0);
}
FIN
cat > jamais_rendu.c <<'FIN'
#include <pthread.h>
#include <stdio.h>

/* Un thread prend le mutex et se termine sans le rendre. */
static void	*prendre(void *arg)
{
	pthread_mutex_lock(arg);
	return (NULL);
}

int	main(void)
{
	pthread_mutex_t	m;
	pthread_t		t;

	pthread_mutex_init(&m, NULL);
	pthread_create(&t, NULL, prendre, &m);
	pthread_join(t, NULL);
	printf("thread joint, main demande le mutex\n");
	fflush(stdout);
	pthread_mutex_lock(&m);
	printf("main : obtenu\n");
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread deux_fois.c -o deux_fois && cc -Wall -Wextra -Werror -pthread jamais_rendu.c -o jamais_rendu || exit 1
timeout 2 ./deux_fois; echo "code : $?"
timeout 2 ./jamais_rendu; echo "code : $?"
```

Résultat : {d[2]}

### `11-ordre.sh`

Deux mutex pris dans l'ordre inverse par deux threads **successifs** ; helgrind et drd (concepts 5, 9). Durée amd64 : 3,1 à 3,7 s (arm64 : 1,4 s, une fois 54 s, §5.A.13).

```sh
cd "$(mktemp -d)" && cat > ordre.c <<'FIN'
#include <pthread.h>
#include <stdio.h>

/* Deux mutex, deux threads. Le premier prend A puis B, le second B puis A.
   Les threads ne tournent JAMAIS en même temps : main attend la fin
   du premier avant de lancer le second. Aucun blocage possible ici. */
typedef struct s_deux
{
	pthread_mutex_t	a;
	pthread_mutex_t	b;
}	t_deux;

static void	*a_puis_b(void *arg)
{
	t_deux	*d;

	d = arg;
	pthread_mutex_lock(&d->a);
	pthread_mutex_lock(&d->b);
	pthread_mutex_unlock(&d->b);
	pthread_mutex_unlock(&d->a);
	return (NULL);
}

static void	*b_puis_a(void *arg)
{
	t_deux	*d;

	d = arg;
	pthread_mutex_lock(&d->b);
	pthread_mutex_lock(&d->a);
	pthread_mutex_unlock(&d->a);
	pthread_mutex_unlock(&d->b);
	return (NULL);
}

int	main(void)
{
	t_deux		d;
	pthread_t	t;

	pthread_mutex_init(&d.a, NULL);
	pthread_mutex_init(&d.b, NULL);
	pthread_create(&t, NULL, a_puis_b, &d);
	pthread_join(t, NULL);
	pthread_create(&t, NULL, b_puis_a, &d);
	pthread_join(t, NULL);
	pthread_mutex_destroy(&d.a);
	pthread_mutex_destroy(&d.b);
	printf("fini sans blocage\n");
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread -g ordre.c -o ordre || exit 1
./ordre
echo "-- helgrind"; valgrind --tool=helgrind ./ordre 2>&1 | grep -E "lock order|ERROR SUMMARY|followed by a later acquisition" | sort | uniq -c
echo "-- drd"; valgrind --tool=drd ./ordre 2>&1 | grep -E "ERROR SUMMARY"
```

Résultat : {d[2]}

### `12-destroy.sh`

`pthread_mutex_destroy` d'un mutex verrouillé (concept 4). Durée amd64 : 2,0 à 2,4 s (arm64 : 1,0 s, une fois 72 s).

```sh
cd "$(mktemp -d)" && cat > detruire.c <<'FIN'
#include <pthread.h>
#include <stdio.h>
#include <string.h>

int	main(void)
{
	pthread_mutex_t	m;
	int				r;

	pthread_mutex_init(&m, NULL);
	pthread_mutex_lock(&m);
	r = pthread_mutex_destroy(&m);
	printf("destroy d'un mutex verrouille -> %d (%s)\n", r, strerror(r));
	pthread_mutex_unlock(&m);
	r = pthread_mutex_destroy(&m);
	printf("destroy apres unlock -> %d (%s)\n", r, strerror(r));
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread -g detruire.c -o detruire && ./detruire && echo "-- helgrind" && valgrind --tool=helgrind ./detruire 2>&1 | grep -E "destroy|ERROR SUMMARY" | grep -v "^destroy"
```

Résultat : {d[2]}

### `13-abba.sh`

Les deux mêmes threads **en même temps**, pause de 100 ms entre les deux `lock`, 5 fois avec `timeout 1` (concept 5). Durée amd64 : 6,2 à 6,5 s.

```sh
cd "$(mktemp -d)" && cat > croise.c <<'FIN'
#include <pthread.h>
#include <stdio.h>
#include <unistd.h>

/* Comme ordre.c, mais les deux threads tournent EN MÊME TEMPS,
   avec une pause entre le premier et le second lock. */
typedef struct s_deux
{
	pthread_mutex_t	a;
	pthread_mutex_t	b;
}	t_deux;

static void	*a_puis_b(void *arg)
{
	t_deux	*d;

	d = arg;
	pthread_mutex_lock(&d->a);
	usleep(100000);
	pthread_mutex_lock(&d->b);
	pthread_mutex_unlock(&d->b);
	pthread_mutex_unlock(&d->a);
	return (NULL);
}

static void	*b_puis_a(void *arg)
{
	t_deux	*d;

	d = arg;
	pthread_mutex_lock(&d->b);
	usleep(100000);
	pthread_mutex_lock(&d->a);
	pthread_mutex_unlock(&d->a);
	pthread_mutex_unlock(&d->b);
	return (NULL);
}

int	main(void)
{
	t_deux		d;
	pthread_t	t1;
	pthread_t	t2;

	pthread_mutex_init(&d.a, NULL);
	pthread_mutex_init(&d.b, NULL);
	pthread_create(&t1, NULL, a_puis_b, &d);
	pthread_create(&t2, NULL, b_puis_a, &d);
	pthread_join(t1, NULL);
	pthread_join(t2, NULL);
	printf("fini sans blocage\n");
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread croise.c -o croise || exit 1
for i in 1 2 3 4 5; do timeout 1 ./croise; echo "code : $?"; done
```

Résultat : {d[2]}

### `14-usleep.sh`

Durée de N `usleep(D)`, mesurée par `date +%s%N` dans le shell (concept 6). Ordre de grandeur seulement. Durée amd64 : 2,6 à 2,9 s.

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
for essai in "0 0" "1 200000" "100 1000" "1000 100"; do
	set -- $essai
	t0=$(date +%s%N); ./dodo $1 $2; t1=$(date +%s%N)
	echo "$1 x usleep($2) : demande $(( $1 * $2 / 1000 )) ms, mesure $(( (t1 - t0) / 1000000 )) ms"
done
```

Résultat : {d[2]}

### `15-gettimeofday.sh`

Champs bruts de deux `gettimeofday` séparés par `usleep(250000)`, tailles des types (concept 6). Durée amd64 : 1,0 à 1,5 s.

```sh
cd "$(mktemp -d)" && cat > horloge.c <<'FIN'
#include <stdio.h>
#include <sys/time.h>
#include <unistd.h>

/* Deux lectures de gettimeofday, séparées par usleep(250000).
   Le programme n'affiche que les champs bruts : à toi de calculer. */
int	main(void)
{
	struct timeval	t0;
	struct timeval	t1;

	gettimeofday(&t0, NULL);
	usleep(250000);
	gettimeofday(&t1, NULL);
	printf("t0 : tv_sec = %ld, tv_usec = %ld\n", (long)t0.tv_sec, (long)t0.tv_usec);
	printf("t1 : tv_sec = %ld, tv_usec = %ld\n", (long)t1.tv_sec, (long)t1.tv_usec);
	printf("sizeof(tv_sec) = %zu, sizeof(tv_usec) = %zu, sizeof(int) = %zu\n",
		sizeof(t0.tv_sec), sizeof(t0.tv_usec), sizeof(int));
	return (0);
}
FIN
cc -Wall -Wextra -Werror horloge.c -o horloge && ./horloge && date +%s
```

Résultat : {d[2]}

### `16-lignes.sh`

8 threads × 2 000 lignes, un `printf` ou deux `write` par ligne (concept 8). Durée amd64 : 1,3 à 1,6 s.

```sh
cd "$(mktemp -d)" && cat > bavards.c <<'FIN'
#include <pthread.h>
#include <stdio.h>
#include <string.h>
#include <unistd.h>

/* 8 threads écrivent chacun 2000 lignes « T<n> ligne complete ».
   Par défaut : une ligne = un seul printf.
   Compilé avec -D DEUX : une ligne = deux write (le début, puis la fin). */

static void	*parler(void *arg)
{
	char	debut[8];
	int		i;

	debut[0] = 'T';
	debut[1] = '0' + *(int *)arg;
	debut[2] = '\0';
	i = 0;
	while (i++ < 2000)
	{
#ifdef DEUX
		write(1, debut, strlen(debut));
		write(1, " ligne complete\n", 16);
#else
		printf("%s ligne complete\n", debut);
#endif
	}
	return (NULL);
}

int	main(void)
{
	pthread_t	t[8];
	int			n[8];
	int			i;

	i = 0;
	while (i < 8)
	{
		n[i] = i;
		pthread_create(&t[i], NULL, parler, &n[i]);
		i++;
	}
	i = 0;
	while (i < 8)
		pthread_join(t[i++], NULL);
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread bavards.c -o un && cc -Wall -Wextra -Werror -pthread -D DEUX bavards.c -o deux || exit 1
for m in un deux; do
	./$m > sortie_$m
	echo "-- $m : $(wc -l < sortie_$m) lignes, dont $(grep -cvE '^T[0-7] ligne complete$' sortie_$m) mal formees"
done
```

Résultat : {d[2]}

### `17-semaphore.sh`

Sémaphore nommé : création exclusive, reste dans `/dev/shm`, `sem_unlink` ; compilé sans `-pthread` (concept 10). Durée amd64 : 0,9 à 1,0 s.

```sh
cd "$(mktemp -d)" && cat > nomme.c <<'FIN'
#include <errno.h>
#include <fcntl.h>
#include <semaphore.h>
#include <stdio.h>
#include <string.h>

/* Un sémaphore nommé survit au processus qui l'a créé, jusqu'à sem_unlink. */
int	main(int argc, char **argv)
{
	sem_t	*s;

	if (argc < 2)
		return (1);
	if (argv[1][0] == 'c')
	{
		s = sem_open("/horizon_demo", O_CREAT | O_EXCL, 0644, 3);
		if (s == SEM_FAILED)
			return (printf("sem_open(O_CREAT | O_EXCL) -> SEM_FAILED (%s)\n", strerror(errno)), 1);
		printf("sem_open(O_CREAT | O_EXCL) -> cree\n");
		sem_close(s);
	}
	else if (argv[1][0] == 'u')
	{
		if (sem_unlink("/horizon_demo") == -1)
			return (printf("sem_unlink -> -1 (%s)\n", strerror(errno)), 1);
		printf("sem_unlink -> 0\n");
	}
	return (0);
}
FIN
cc -Wall -Wextra -Werror nomme.c -o nomme || exit 1; echo "compile sans -pthread : ok"
./nomme creer; ls /dev/shm
./nomme creer
./nomme unlink; ls /dev/shm | wc -l
./nomme unlink
./nomme creer && ./nomme unlink
```

Résultat : {d[2]}

### `18-sem-fork.sh`

Parking à deux places : sémaphore de valeur 2, 5 enfants, journal commun (concept 10). Durée amd64 : 1,5 à 1,7 s.

```sh
cd "$(mktemp -d)" && cat > parking.c <<'FIN'
#include <fcntl.h>
#include <semaphore.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/wait.h>
#include <unistd.h>

/* Un parking de 2 places : un sémaphore de valeur 2, 5 processus enfants.
   Chaque enfant prend une place, écrit « +1 » dans un fichier commun,
   attend 0,2 s, écrit « -1 », rend la place. Le parent ne prend rien. */
int	main(void)
{
	sem_t	*s;
	pid_t	pid;
	int		i;
	FILE	*f;

	sem_unlink("/horizon_parking");
	s = sem_open("/horizon_parking", O_CREAT | O_EXCL, 0644, 2);
	if (s == SEM_FAILED)
		return (1);
	i = 0;
	while (i++ < 5)
	{
		pid = fork();
		if (pid == 0)
		{
			sem_wait(s);
			f = fopen("journal", "a");
			fprintf(f, "+1\n");
			fclose(f);
			usleep(200000);
			f = fopen("journal", "a");
			fprintf(f, "-1\n");
			fclose(f);
			sem_post(s);
			sem_close(s);
			exit(0);
		}
	}
	while (waitpid(-1, NULL, 0) > 0)
		;
	sem_close(s);
	sem_unlink("/horizon_parking");
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread parking.c -o parking && ./parking || exit 1
awk '{ n += $1; if (n > max) max = n } END { print "lignes : " NR ", au plus " max " places prises en meme temps" }' journal
ls /dev/shm | wc -l
```

Résultat : {d[2]}

### `19-fork-kill.sh`

Statuts de `waitpid` : `exit(3)` et `SIGKILL` (concept 10). Durée amd64 : 0,8 à 1,0 s.

```sh
cd "$(mktemp -d)" && cat > statuts.c <<'FIN'
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/wait.h>
#include <unistd.h>

/* Deux enfants : le premier sort avec exit(3), le second dort
   jusqu'à ce que le parent le tue avec SIGKILL. */
static void	decrire(pid_t pid, int statut, pid_t premier)
{
	const char	*qui;

	qui = (pid == premier) ? "enfant 1" : "enfant 2";
	if (WIFEXITED(statut))
		printf("%s : exit, code %d\n", qui, WEXITSTATUS(statut));
	else if (WIFSIGNALED(statut))
		printf("%s : tue par le signal %d\n", qui, WTERMSIG(statut));
}

int	main(void)
{
	pid_t	p1;
	pid_t	p2;
	pid_t	pid;
	int		statut;

	p1 = fork();
	if (p1 == 0)
		exit(3);
	p2 = fork();
	if (p2 == 0)
	{
		sleep(30);
		exit(0);
	}
	pid = waitpid(p1, &statut, 0);
	decrire(pid, statut, p1);
	kill(p2, SIGKILL);
	pid = waitpid(p2, &statut, 0);
	decrire(pid, statut, p1);
	printf("waitpid sans enfant -> %d\n", waitpid(-1, &statut, 0));
	return (0);
}
FIN
cc -Wall -Wextra -Werror statuts.c -o statuts && ./statuts
```

Résultat : {d[2]}

### `20-orphelin.sh`

Parent qui se termine avant son enfant ; `sleep` laissé par un `sh` (concept 10). Durée amd64 : 1,5 à 1,7 s.

```sh
cd "$(mktemp -d)" && cat > orphelin.c <<'FIN'
#include <stdio.h>
#include <stdlib.h>
#include <unistd.h>

/* Le parent crée un enfant et se termine sans l'attendre.
   L'enfant attend que le parent soit parti (fin de fichier sur un pipe),
   puis affiche qui est devenu son parent. */
int	main(void)
{
	int		p[2];
	char	c;

	if (pipe(p) == -1)
		return (1);
	if (fork() == 0)
	{
		close(p[1]);
		printf("enfant : mon parent est %d\n", getppid());
		fflush(stdout);
		read(p[0], &c, 1);
		printf("enfant : parent parti, mon parent est maintenant %d\n", getppid());
		exit(0);
	}
	close(p[0]);
	usleep(100000);
	printf("parent (%d) : je me termine sans waitpid\n", getpid());
	return (0);
}
FIN
cc -Wall -Wextra -Werror orphelin.c -o orphelin && ./orphelin; sleep 0.5; echo "--- PID 1 du conteneur :"; ps -o pid,comm -p 1 | tail -1
echo "--- un sleep laisse derriere lui par un sh qui se termine :"
sh -c 'sleep 30 & exit 0'; ps -o ppid=,comm= -C sleep
```

Résultat : {d[2]}

### `21-atoi.sh`

Ce que rend `atoi` de la libc (concept 1). Durée amd64 : 0,7 à 1,0 s.

```sh
cd "$(mktemp -d)" && cat > nombres.c <<'FIN'
#include <stdio.h>
#include <stdlib.h>

/* Ce que rend atoi de la libc (référence de comportement : la libft
   est interdite dans philo, et atoi n'est pas dans les fonctions autorisées). */
int	main(int argc, char **argv)
{
	int	i;

	i = 1;
	while (i < argc)
	{
		printf("atoi(\"%s\") = %d\n", argv[i], atoi(argv[i]));
		i++;
	}
	return (0);
}
FIN
cc -Wall -Wextra -Werror nombres.c -o nombres && ./nombres 200 abc 12abc "" -5 " +7" 2147483647 2147483648 99999999999
```

Résultat : {d[2]}

### `22-tsan.sh`

Le compteur sur le tas compilé avec `-fsanitize=thread` (concept 9). Durée amd64 : 0,9 s.

```sh
cd "$(mktemp -d)" && cat > ou.c <<'FIN'
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

static void	*ajouter(void *arg)
{
	long	*compteur;
	int		i;

	compteur = arg;
	i = 0;
	while (i++ < 1000)
		(*compteur)++;
	return (NULL);
}

int	main(void)
{
	long		*compteur;
	pthread_t	a;
	pthread_t	b;

	compteur = calloc(1, sizeof(long));
	if (compteur == NULL)
		return (1);
	pthread_create(&a, NULL, ajouter, compteur);
	pthread_create(&b, NULL, ajouter, compteur);
	pthread_join(a, NULL);
	pthread_join(b, NULL);
	printf("compteur = %ld\n", *compteur);
	free(compteur);
	return (0);
}
FIN
uname -m; cc -Wall -Wextra -Werror -pthread -g -fsanitize=thread ou.c -o ou && ./ou 2>&1 | grep -E "FATAL|CHECK failed|WARNING: ThreadSanitizer|SUMMARY|compteur ="; echo "code : ${PIPESTATUS[0]}"
```

Résultat : {d[2]}

### `23-copie.sh`

Une variable modifiée par un thread, puis par un enfant ; sortie vers un pipe, puis vers un terminal simulé (concept 10). Durée amd64 : 0,8 à 1,3 s.

```sh
cd "$(mktemp -d)" && cat > copie.c <<'FIN'
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/wait.h>
#include <unistd.h>

/* La même variable modifiée par un thread, puis par un processus enfant. */
static void	*changer(void *arg)
{
	*(int *)arg = 42;
	return (NULL);
}

int	main(void)
{
	int			valeur;
	pthread_t	t;

	valeur = 0;
	pthread_create(&t, NULL, changer, &valeur);
	pthread_join(t, NULL);
	printf("apres le thread : valeur = %d\n", valeur);
	valeur = 0;
	if (fork() == 0)
	{
		valeur = 42;
		printf("dans l'enfant : valeur = %d\n", valeur);
		exit(0);
	}
	wait(NULL);
	printf("apres l'enfant : valeur = %d\n", valeur);
	return (0);
}
FIN
cc -Wall -Wextra -Werror -pthread copie.c -o copie && { echo "-- pipe :"; ./copie | cat; echo "-- terminal (script) :"; script -qc ./copie /dev/null; }
```

Résultat : {d[2]}

### `24-charge.sh`

100 × `usleep(1000)`, machine calme puis avec 32 boucles actives (concept 6). Banc seulement. Durée amd64 : 3,0 à 3,3 s.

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
mesure() { t0=$(date +%s%N); ./dodo 100 1000; t1=$(date +%s%N); echo "$1 : 100 x usleep(1000) en $(( (t1 - t0) / 1000000 )) ms"; }
mesure "machine calme"
for i in $(seq 32); do (while :; do :; done) & done
sleep 0.5; mesure "32 boucles actives"
kill $(jobs -p)
```

Résultat : {d[2]}
