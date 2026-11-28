# ft_irc : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les mécanismes (socket TCP, non bloquant, `poll`, flux d'octets, format d'un message IRC, enregistrement, canaux, modes) et on les fait **observer sur des originaux** : un `nc -l` local qu'on interroge, un serveur IRC réel (**ngircd**) qu'on interroge avec `nc` ou un petit client de test Python, ce qu'envoient deux clients réels (**irssi**, **WeeChat**) capturé sur le loopback, et quelques jouets C++98 qui font **une** chose chacun (un `bind`, un `recv`, un `poll` sur un seul socket, des `send` jusqu'au refus). On ne donne **jamais** de boucle de serveur, de parser de message IRC, de classe du projet (`Server`, `Client`, `Channel`, `Command`…) ni son interface, ni le traitement d'une commande. Le découpage des messages dans un tampon, la gestion des modes et la diffusion dans un canal restent des **questions**. Voir §5.C « Règle anti-corrigé ».
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet **v11.0** fourni par l'auteur (version de l'intra, 13 pages, créé le 2026-06-30, md5 `a0115015f6400aa07068dad5051a05e0`).
> - **[fiche]** : lu dans la copie publique de la feuille de correction (dépôt `wormav/42_eval`, dossier `Cursus/Ft_irc`, **non datée**, voir 2.1). **À revérifier sur l'intra.**
> - **[RFC]** : lu dans le texte d'une RFC (1459, 2810 à 2813) ou d'une spécification publique du protocole (IRCv3, « Modern IRC » d'ircdocs), liens en §3.
> - **[man]** : lu dans une man page Ubuntu jammy (man-pages **5.10**, celles du banc ; `nc_openbsd(1)` du paquet netcat-openbsd 1.218), liens en §3.
> - **[réf]** : comportement **observé au banc sur un logiciel IRC réel** : le serveur ngircd 26.1, ou les clients irssi 1.2.3 et WeeChat 3.5. C'est **un** comportement possible d'un « official IRC server » ou d'un client, pas une règle : quand il s'écarte d'une RFC ou du sujet, c'est dit.
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous (programmes jouets, `nc`, noyau Linux).
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite les 2026-11-12 et 2026-11-13.
>
> **Banc de test** : image `horizon-docs-verif-ft_irc:22.04`, construite par `scripts/verifier-docs-ft_irc.Dockerfile` (Ubuntu **22.04.5**, **amd64**, émulée par Rosetta sur un Mac à puce Apple, comme les cartes C).
> - **Versions** [testé, scénario `versions`] : `c++` = g++ **11.4.0**, glibc **2.35**, Python **3.10.12**, netcat-openbsd **1.218-4ubuntu1**, ngircd **26.1-1**, irssi **1.2.3-1ubuntu4**, weechat-headless **3.5-1**. Ces quatre derniers sont épinglés dans le Dockerfile ; `apt-cache policy` confirme qu'ils viennent de la poche `jammy` (et non `jammy-updates`), donc figés [testé].
> - **Noyau** : `6.12.69-linuxkit`, celui de la VM Docker Desktop. **Tout ce qui touche aux sockets (TIME_WAIT, tailles de tampons, RST, `SO_REUSEADDR`) est le comportement de ce noyau**, pas celui d'« Ubuntu 22.04 » ni du cluster (§5.A.2).
> - **Lancement** : `docker run --rm --init --platform linux/amd64 --network none IMAGE …`. **Aucune capacité ajoutée**, pas de `--privileged`, pas de socket Docker : le conteneur n'a que l'interface `lo` (`127.0.0.1/8`, `::1/128`) et tout se passe sur le loopback [testé]. Chaque scénario part d'un conteneur neuf (un port en TIME_WAIT ne gêne pas le suivant) et utilise le port fixe **6667** : rien ne dépend d'un port aléatoire, sauf le port d'écoute DCC choisi par irssi (concept 10), lu par une regex.
> - **Pas de durée** : on attend qu'un port écoute (`ss -ltn`), qu'un fichier contienne un mot ou qu'un `PING` ait reçu son `PONG`, jamais un temps fixe. Seule exception assumée : le test « `recv` bloquant » (concept 3) s'arrête par `timeout 2` et vérifie le code 124.
> - **Attente de ngircd** (pages) : ngircd passe sous l'utilisateur `nobody`, et `ss -p` (root du conteneur, sans `CAP_SYS_PTRACE`) n'affiche pas son processus [testé ; cause déduite]. Les pages l'attendent donc sur la ligne « ready » de son journal, avec `kill -0` sur son pid et la borne `[ $SECONDS -lt 12 ] || exit 1` (`SECONDS=0` en tête de commande), puis l'arrêtent et l'attendent (`wait`) en fin de commande. `ngircd.sh` (annexe A) attend encore sur `ss -ltn`, sans `-p`, ce qui marche aussi.
> - **ngircd** est lancé avec `MaxPenaltyTime = 0` (§A, `ngircd.sh`) : sans ce réglage, il ralentit volontairement les clients bavards (anti-flood) et un scénario à trois clients prenait **29 s** ; avec, **0,5 s** [testé]. Les sorties ne changent pas, seulement leur rythme. ngircd le signale lui-même : « Maximum penalty increase ('MaxPenaltyTime') is set to 0, this is not recommended! ».
> - **Durées** : chaque scénario de l'Annexe A, lancé comme une page le lancerait (un `docker run` par commande, compilation C++ comprise), a pris **0 à 4 s** au dernier passage, lancé en `bash --posix` comme le vérificateur (jusqu'à 6 s lors d'un passage précédent ; le premier lancement après une construction d'image : 21 s, chargement de l'image) [testé]. Une commande de page autonome (`bash --posix -c`, sans volume, fichiers écrits par heredoc) a pris 2 à 4 s [testé].
> - **macOS** : un seul résultat vient de l'hôte (macOS 26.3.1, `/usr/bin/python3` 3.9.6) : l'héritage de `O_NONBLOCK` par `accept`, avec le même `herite.py` (concept 3).

---

## 1. Sujet

### 1.0 Version de l'intra : 11.0 (PDF fourni par l'auteur) [sujet]

Le PDF fait 13 pages. Titre « ft_irc », sous-titre « Internet Relay Chat », « Version: 11.0 ». Résumé : « This project is about creating your own IRC server. You will use an actual IRC client to connect to your server and test it. The Internet is governed by solid standard protocols that allow connected computers to interact with each other. It's always beneficial to understand these protocols. »

| Chapitre | Titre | Page |
|---|---|---|
| I | Introduction | 2 |
| II | General rules | 3 |
| III | AI Instructions | 4 |
| IV | Mandatory Part (IV.1 Requirements, IV.2 For MacOS only, IV.3 Test example) | 6 à 9 |
| V | Readme Requirements | 10 |
| VI | Bonus part | 11 |
| VII | Submission and peer-evaluation | 12 |

**Ce qui change par rapport aux projets C et aux modules C++ (à dire en tête de la Vue d'ensemble)** [sujet] :
- **Un programme réseau en C++98** : `ircserv <port> <password>`, un Makefile (`$(NAME)`, `all`, `clean`, `fclean`, `re`, sans « unnecessary relinking »), `c++ -Wall -Wextra -Werror`, et le code « should still compile if you add the flag -std=c++98 ». Pas de Norme ; pas de règle « -42 » des modules C++ (`using namespace`, `friend`) : le chapitre II de ft_irc n'en parle pas [sujet ; relu en entier].
- **Le correcteur se sert d'un vrai client IRC**, celui que l'équipe a choisi comme « reference client », et de `nc`.
- **Trois règles notées 0 d'office** : `read/recv` ou `write/send` sans passer par `poll()` (« your grade will be 0 ») ; décider de la suite d'après `errno` après un `recv`/`send` (« Doing so will set your grade to 0 ») ; un crash, « even when it runs out of memory » (« your project will be considered non-functional and your grade will be 0 »).
- **Un seul `poll()`** (ou équivalent) pour tout : lecture, écriture, écoute.

### 1.1 Copies publiques et écarts

- **v8** (copie `ARuzgar/42-Subjects`, `Cursus/ft_irc/en.subject.pdf`, PDF créé le 2023-08-30, 9 pages) [lu]. Écarts avec la v11.0, relevés par `diff` des deux textes :
  - la v8 n'a ni « AI Instructions », ni « Readme Requirements », ni le paragraphe sur la modification en soutenance ;
  - la v8 ne contient **pas** l'encadré sur `errno` ; la v11.0 l'ajoute (la fiche le contenait déjà, 2.1) ;
  - fonctions autorisées : la v11.0 ajoute `inet_ntop`, `sigemptyset`, `sigfillset`, `sigaddset`, `sigdelset`, `sigismember` ;
  - test d'exemple : la v8 écrit `nc 127.0.0.1 6667`, la v11.0 `nc -C 127.0.0.1 6667` (concept 6) ;
  - le reste est reformulé sans changement de fond (« Forking is not allowed » → « Forking is prohibited », etc.).
- **Ancien ft_irc** (copie `agavrel/42_Subjects`, PDF de 2015, en français) : un autre projet (serveur **et** client en C, `select`, IPv6 en bonus, « pas de fcntl(s, O_NONBLOCK) »). Ne pas s'en servir.
- Je n'ai pas reconstitué l'historique entre v8 et v11.0 : la v11.0 est la référence.

### 1.2 Partie obligatoire (v11.0) [sujet]

**Tableau de rendu** (mot pour mot) :

| | |
|---|---|
| Program Name | `ircserv` |
| Files to Submit | `Makefile, *.{h, hpp}, *.cpp, *.tpp, *.ipp, an optional configuration file` |
| Makefile | `NAME, all, clean, fclean, re` |
| Arguments | `port: The listening port` / `password: The connection password` |
| External Function | `Everything in C++ 98.` puis la liste de 1.3 |
| Libft authorized | `n/a` |
| Description | « An IRC server in C++ 98 » |

Texte (mot pour mot) :
- « You are required to develop an IRC server using the C++ 98 standard. »
- « You must not develop an IRC client. » ; « You must not implement server-to-server communication. »
- « Your executable will be run as follows: `./ircserv <port> <password>` » ; « port: The port number on which your IRC server will be listening for incoming IRC connections. » ; « password: The connection password. It will be needed by any IRC client that tries to connect to your server. »
- Encadré : « Even though poll() is mentioned in the subject and the evaluation scale, you may use any equivalent such as select(), kqueue(), or epoll(). »

**IV.1 Requirements** (liste exacte) :
- « The server must be capable of handling multiple clients simultaneously without hanging. »
- « Forking is prohibited. All I/O operations must be non-blocking. »
- « Only 1 poll() (or equivalent) can be used for handling all these operations (read, write, but also listen, and so forth). »
- Encadré : « Because you have to use non-blocking file descriptors, it is possible to use read/recv or write/send functions with no poll() (or equivalent), and your server wouldn't be blocking. However, it would consume more system resources. Therefore, if you attempt to read/recv or write/send in any file descriptor without using poll() (or equivalent), your grade will be 0. »
- Encadré : « After a read/recv or a write/send, you must not rely on errno to decide what to do next (for instance, reading again after errno == EAGAIN). Doing so will set your grade to 0. »
- « Several IRC clients exist. You have to choose one of them as a reference. Your reference client will be used during the evaluation process. »
- « Your reference client must be able to connect to your server without encountering any error. »
- « Communication between client and server has to be done via TCP/IP (v4 or v6). »
- « Using your reference client with your server must be similar to using it with any official IRC server. However, you only have to implement the following features: »
  - « You must be able to authenticate, set a nickname, a username, join a channel, send and receive private messages using your reference client. »
  - « All the messages sent from one client to a channel have to be forwarded to every other client that joined the channel. »
  - « You must have operators and regular users. »
  - « Then, you have to implement the commands that are specific to channel operators: » KICK « Eject a client from the channel », INVITE « Invite a client to a channel », TOPIC « Change or view the channel topic », MODE « Change the channel's mode: » i « Set/remove Invite-only channel », t « Set/remove the restrictions of the TOPIC command to channel operators », k « Set/remove the channel key (password) », o « Give/take channel operator privilege », l « Set/remove the user limit to channel ».
- « Of course, you are expected to write a clean code. »

**IV.2 For MacOS only** : « Since MacOS does not implement write() in the same way as other Unix OSes, you are permitted to use fcntl(). You must use file descriptors in non-blocking mode in order to get a behavior similar to the one of other Unix OSes. » Encadré : « However, you are allowed to use fcntl() only as follows: fcntl(fd, F_SETFL, O_NONBLOCK); Any other flag is forbidden. »

**IV.3 Test example** : « Verify every possible error and issue, such as receiving partial data, low bandwidth, etc. To ensure that your server correctly processes all data sent to it, the following simple test using nc can be performed: `\$> nc -C 127.0.0.1 6667` / `com^Dman^Dd` / `\$>` Use ctrl+D to send the command in several parts: 'com', then 'man', then 'd\n'. In order to process a command, you have to first aggregate the received packets in order to rebuild it. »

Remarque [déduit] : le PDF écrit `\$>` (un `\` resté du LaTeX) ; et la commande à reconstruire est `command`, qui n'est **pas** une commande IRC : le serveur doit répondre comme à toute commande inconnue (concept 6).

### 1.3 Fonctions externes autorisées [sujet]

« Everything in C++ 98. » puis : `socket, close, setsockopt, getsockname, getprotobyname, gethostbyname, getaddrinfo, freeaddrinfo, bind, connect, listen, accept, htons, htonl, ntohs, ntohl, inet_addr, inet_ntoa, inet_ntop, send, recv, signal, sigaction, sigemptyset, sigfillset, sigaddset, sigdelset, sigismember, lseek, fstat, fcntl, poll (or equivalent)`.

Lecture [déduit] :
- « poll (or equivalent) » : `select`, `epoll_*` (Linux) ou `kqueue`/`kevent` (macOS) remplacent `poll`, ils ne s'y ajoutent pas (« Only 1 poll() (or equivalent) »). `select` ne surveille que les fd **inférieurs à `FD_SETSIZE`** (« select() can monitor only file descriptors numbers that are less than FD_SETSIZE; poll(2) and epoll(7) do not have this limitation ») [man select(2)].
- `fcntl` : seul `fcntl(fd, F_SETFL, O_NONBLOCK)`. Le chapitre IV.2 est titré « For MacOS only », mais la fiche l'applique à **tout** appel de `fcntl` (2.1) ; `fcntl` est d'ailleurs dans la liste générale. `F_GETFL` (lire les drapeaux) est donc interdit dans le projet ; la carte ne s'en sert que pour **observer** (concept 3).
- **`read` et `write` ne sont pas dans la liste** : seuls `recv` et `send` y sont, alors que l'encadré de IV.1 dit « read/recv or write/send ». Appeler `read`/`write` sur un socket expose au flag « Forbidden function » de la fiche [sujet ; fiche ; déduit].
- Pas de `accept4`, `getsockopt`, `getnameinfo`, `recvfrom`, `shutdown`, `select` n'est pas listé nommément (il l'est par « or equivalent »). Pas de `fork` (« Forking is prohibited »). `errno` reste lisible, mais pas pour décider de la suite après `recv`/`send` (encadré).
- `lseek` et `fstat` : listés, sans usage évident pour un serveur IRC ; peut-être pour le transfert de fichier ou un fichier de configuration [déduit].

### 1.4 Bonus (chapitre VI) [sujet]

« Here are additional features you may add to your IRC server to make it resemble an actual IRC server more closely: » « Handle file transfer. » ; « A bot. » Encadré : « The bonus part will only be assessed if the mandatory part is PERFECT. Perfect means the mandatory part has been integrally done and works without malfunctioning. If you have not passed ALL the mandatory requirements, your bonus part will not be evaluated at all. »

Le sujet ne dit **pas** : si le bot est un programme séparé (un client) ou une partie du serveur ; ce que « handle file transfer » demande au serveur, alors que le transfert DCC passe **directement** d'un client à l'autre (concept 10) [RFC, Modern IRC « DCC » ; réf ; déduit].

### 1.5 Chapitres III, V, VII [sujet]

- **III « AI Instructions »** : texte générique (règles « Learner rules », exemples bons et mauvais sur un tri, un parser, une fonction recopiée, des pipes générés par Copilot). Rien de propre à ft_irc.
- **V « Readme Requirements »** : `README.md` à la racine, en anglais ; première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec l'usage de l'IA). Aucun ajout propre à ft_irc : sous « Any required additions will be explicitly listed below. », il n'y a que l'encadré « Your README must be written in English. ».
- **VII « Submission and peer-evaluation »** : « You are encouraged to create test programs for your project even though they will not be submitted or graded. Those tests could be especially useful to test your server during defense, but also your peer's if you have to evaluate another ft_irc one day. » ; « Your reference client will be used during the evaluation process. » ; paragraphe sur la modification en soutenance (« a minor behaviour change, a few lines of code to write or rewrite, or an easy-to-add feature », « feasible within a few minutes »), identique aux autres projets.

### 1.6 Règles communes (chapitre II) [sujet]

- « Your program should not crash in any circumstances (even when it runs out of memory), and should not quit unexpectedly. If it happens, your project will be considered non-functional and your grade will be 0. »
- Makefile sans « unnecessary relinking », règles `$(NAME)`, `all`, `clean`, `fclean`, `re`.
- « Compile your code with c++ using the flags -Wall -Wextra -Werror. » ; « Your code must comply with the C++ 98 standard. Then, it should still compile if you add the flag -std=c++98. » Sans `-std=c++98`, g++ 11 compile en C++17 et laisse passer le C++11 (carte C++ §1.2, renvoyer plutôt que répéter).
- « Try to always code using C++ features when available (for example, choose <cstring> over <string.h>). You are allowed to use C functions, but always prefer their C++ versions if possible. »
- « Any external library and Boost libraries are forbidden. »

### 1.7 Ce que le sujet ne dit pas [sujet ; relu en entier]

- **Aucune réponse numérique** (`001`, `433`, `482`…), aucun format de message : tout vient des RFC et du comportement du client de référence. Le sujet ne cite **aucune RFC**.
- Rien sur l'ordre `PASS`/`NICK`/`USER`, sur ce qui se passe avec un mauvais mot de passe, ni sur un mot de passe vide.
- « operators » : le sujet parle des **opérateurs de canal** (« commands that are specific to channel operators ») ; il ne demande ni `OPER` ni opérateur de serveur. Il ne dit pas **qui** devient opérateur (le premier entré dans le canal, selon RFC 2811 §3.1) ni ce qui se passe quand le dernier opérateur part.
- Rien sur `PING`/`PONG`, `QUIT`, `NOTICE`, `NAMES`, `WHO`, `CAP`, alors que les clients réels en envoient (concept 10).
- Rien sur la validation du port (`./ircserv 70000 x`, `./ircserv abc x`), le nombre maximal de clients, la longueur des pseudos, ni l'arrêt du serveur (Ctrl-C, `SIGINT`) : les fonctions de signal sont autorisées, sans exigence.
- IPv4 **ou** IPv6 : au choix (« TCP/IP (v4 or v6) »).
- « similar to using it with any official IRC server » : aucun serveur n'est nommé, et les serveurs réels diffèrent entre eux (exemples en 2.3).

---

## 2. Pièges et questions de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, dossier `Cursus/Ft_irc` (<https://github.com/wormav/42_eval/tree/main/Cursus/Ft_irc>), ajouté le 2025-01-30 (commit unique pour ce dossier). Il contient une transcription `index.html` et un `README.md` qui pointe vers une capture `img/all.jpg` **absente** du dossier : **non datée, transcription non recoupée** (contrairement aux cartes gnl et C++). Elle contient la règle sur `errno`, que le sujet v8 n'a pas et que la v11.0 a ; la v8 renvoyait déjà à « the evaluation scale » : on ne peut pas en déduire laquelle a précédé l'autre [déduit]. Contenu [fiche] :

- **Introduction et Guidelines** : les mêmes que les autres projets, plus : « You should never have to edit any file except the configuration file if it exists. » ; fuites vérifiées avec « leaks, valgrind, or e_fence » ; « no segfault, no other unexpected, premature, uncontrolled or unexpected termination of the program, else the final grade is 0 ». En tête : « You should evaluate 2 students in this team » (propre à l'équipe capturée, pas une règle).
- **Pièces jointes** : `subject.pdf` et **`bircd.tar.gz`** : un squelette de serveur en C de 2014 (285 lignes, `select`, tampons de lecture et d'écriture par fd) [lu : liste des fichiers et en-tête seulement]. C'est une boucle de serveur : **écarté** des pages (§3.2, §5.C).
- **Basic checks** (Yes/No, éliminatoire : « If any of these points is wrong, the evaluation ends now and the final mark is 0. ») :
  - « There is a Makefile, the project compiles correctly with the required options, is written in C++, and the executable is called as expected. »
  - « Ask and check how many poll() (or equivalent) are present in the code. There must be only one. »
  - « Verify that the poll() (or equivalent) is called every time before each accept, read/recv, write/send. After these calls, errno should not be used to trigger specific action (e.g. like reading again after errno == EAGAIN). »
  - « Verify that each call to fcntl() is done as follows: fcntl(fd, F_SETFL, O_NONBLOCK); Any other use of fcntl() is forbidden. »
- **Networking** (Yes/No) : « The server starts, and listens on all network interfaces on the port given from the command line. » ; « Using the 'nc' tool, you can connect to the server, send commands, and the server answers you back. » ; « Ask the team what is their reference IRC client. » ; « Using this IRC client, you can connect to the server. » ; « The server can handle multiple connections at the same time. The server should not block. It should be able to answer all demands. Do some test with the IRC client and nc at the same time. » ; « Join a channel thanks to the appropriate command. Ensure that all messages from one client on that channel are sent to all other clients that joined the channel. »
- **Networking specials** (Yes/No) : « Network communications can be disturbed by many strange situations. » ; « Just like in the subject, using nc, try to send partial commands. Check that the server answers correctly. With a partial command sent, ensure that other connections still run fine. » ; « Unexpectedly kill a client. Then check that the server is still operational for the other connections and for any new incoming client. » ; « Unexpectedly kill a nc with just half of a command sent. Check again that the server is not in an odd state or blocked. » ; « Stop a client (^-Z) connected on a channel. Then flood the channel using another client. The server should not hang. When the client is live again, all stored commands should be processed normally. Also, check for memory leaks during this operation. »
- **Client Commands basic** (Yes/No) : « With both nc and the reference IRC client, check that you can authenticate, set a nickname, a username, join a channel. » ; « Verify that private messages (PRIVMSG) are fully functional with different parameters. »
- **Client Commands channel operator** (note de 0 à 5) : « With both nc and the reference IRC client, check that a regular user does not have privileges to do channel operator actions. Then test with an operator. All the channel operation commands should be tested (remove one point for each feature that is not working). »
- **Bonus** : « Evaluate the bonus part if, and only if, the mandatory part has been entirely and perfectly done, and the error management handles unexpected or bad usage. » ; « File transfer works with the reference IRC client. » ; « There's an IRC bot. »
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Invalid compilation, Cheat, Crash, Incomplete group, Concerning situation, Leaks, Forbidden function, Can't support / explain code.

**Ce que la fiche seule demande** (le sujet ne le dit pas, ou pas comme ça) [fiche ; déduit] :

| Exigence de la fiche | Ce qu'en dit le sujet |
|---|---|
| `poll` appelé **avant chaque** `accept`, `recv`, `send` | Le sujet parle de `read/recv` et `write/send` ; la fiche ajoute **`accept`**. |
| Toute utilisation de `fcntl` autre que `F_SETFL, O_NONBLOCK` | Le sujet le dit dans la section « For MacOS only » ; la fiche l'applique partout. |
| « listens on all network interfaces » | Le sujet dit seulement « The port number on which your IRC server will be listening ». Un serveur lié à `127.0.0.1` seulement échouerait à ce point (concept 2). |
| Tester **avec `nc` et avec le client de référence**, les deux, y compris en même temps | Le sujet ne nomme `nc` que dans le test d'exemple. |
| Tuer un client, tuer un `nc` au milieu d'une commande | « Verify every possible error and issue » (sans détail). |
| `^Z` sur un client dans un canal, inonder le canal, puis « all stored commands should be processed normally », sans fuite | Rien. La phrase est ambiguë : les commandes **tapées** par le client stoppé (qui partent à la reprise) ou les messages **reçus** pendant l'arrêt ? Un serveur réel peut au contraire **déconnecter** un client trop lent (ngircd le fait au-delà de 32 768 octets en attente, 2.3) [réf]. §5.B.5. |
| PRIVMSG « with different parameters » | Rien (paramètres non précisés). |
| Commandes d'opérateur notées de 0 à 5, « remove one point for each feature that is not working » | Le sujet liste KICK, INVITE, TOPIC, MODE i/t/k/o/l, soit **plus de cinq** « features » [déduit]. |
| Bonus : seulement si « the error management handles unexpected or bad usage » | Le sujet dit « PERFECT ». |
| Fuites mémoire vérifiées pendant l'inondation | « should not crash … even when it runs out of memory ». |

### 2.2 Testers et outils publics

| Outil | URL | Ce qu'il fait | Remarques |
|---|---|---|---|
| **irctest** (progval) | <https://github.com/progval/irctest> | « Semi-automated conformance checking for IRC implementations (RFC1459/RFC2812, the "modern spec" by ircdocs, and IRCv3) » ; un contrôleur `external_server` permet de viser n'importe quel serveur | Dernier push **2026-10-31**. **Non lancé** [lu : description et liste des contrôleurs]. Il teste bien plus que le sujet (IRCv3, services) : beaucoup d'échecs y seraient hors sujet. À présenter comme outil avancé, pas comme verdict. |
| **ngircd** | <https://ngircd.barton.de/> | Un vrai serveur IRC, paquet Ubuntu/Debian | Le banc s'en sert comme « official IRC server » de comparaison. L'étudiant peut faire pareil chez lui (Docker ou VM) pour comparer les réponses de son serveur. |
| Testers d'étudiants « ft_irc tester » | (nombreux) | Scripts `nc` ou Python qui envoient des commandes | Non lus. Beaucoup embarquent les réponses d'**un** serveur d'étudiant comme vérité : à éviter comme référence [déduit]. |

Je n'ai pas trouvé de tester de référence maintenu pour ft_irc, à la manière de Tripouille pour get_next_line [à vérifier].

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes sur le noyau (`bind`, `recv`, `send`, `poll`, `accept`), `nc`, ngircd, irssi et WeeChat sont **[testé]** ou **[réf]** (scénarios en Annexe A). Les lignes « pourquoi c'est un piège » disent ce qu'attendent le sujet, la fiche ou les RFC.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| `nc` sans `-C` envoie `\n` seul | `printf 'NICK alice\n' \| nc` → octets `N I C K   a l i c e \n` ; avec `-C` : `… \r \n` [testé, `crlf`] | Le sujet passe de `nc` (v8) à `nc -C` (v11.0). Sans `-C`, il n'y a pas de `\r`. ngircd accepte les deux (une connexion en `\n` seul reçoit `001`) [réf, `ref-entree`], et même `\r` seul [réf, page `protocole-irc`, `lf-cr-seuls`] ; la RFC prévoit `\r\n` mais RFC 1459 §8 note que les implémentations acceptent « any LF or CR anywhere in a message » [RFC]. Accepter `\n` seul est un **choix** à défendre. |
| Le test `com^Dman^Dd` du sujet | `nc -C` dans un pseudo-terminal, chaque morceau envoyé après réception du précédent : `recv` rend `com`, puis `man`, puis `d` et `\r\n` (en un ou deux `recv` selon les passages) [testé, `morceaux:ctrld`] | Une commande peut arriver en **plusieurs** `recv`. Sans terminal (`printf 'com\004man\004d\r\n' \| nc -N`, `\r\n` explicite : avec `nc -C -N`, `nc` écrit `\r\n` à part et le bloc arrive parfois en 9 puis 2 octets), `^D` n'est qu'un octet `\x04` et tout part en un bloc de 11 octets : le test n'a de sens qu'**au clavier** [testé, `morceaux:sanspty`]. |
| Deux commandes dans un seul `recv` | `printf 'NICK alice\r\nUSER alice 0 * :Alice\r\n' \| nc` → **un** `recv` de 35 octets qui contient les deux [testé, `morceaux:deux`] | Inverse du cas précédent : un `recv` peut contenir plusieurs commandes, et la fin d'une autre. Les quatre premières lignes d'irssi sont arrivées en **un** `recv` de 65 octets dans 2 passages sur 3, `CAP LS` seul d'abord dans le troisième [réf, `client-irssi-recv`]. |
| Un `recv` trop petit coupe n'importe où | `recv(8)` sur `PRIVMSG #banc :bonjour\r\n` → `PRIVMSG `, `#banc :b`, `onjour\r\n` [testé, `morceaux:petit`] | Ce n'est pas la taille du tampon qui fixe les frontières des messages, c'est `\r\n` (RFC 2812 §2.3 : « The protocol messages must be extracted from the contiguous stream of octets ») [RFC]. |
| 510 / 511 octets avant `\r\n` | ngircd : 510 → répond (`PONG`) ; 511 (soit 513 octets avec `\r\n`) → `ERROR :Request too long` et ferme ; journal : « 519 bytes (max. 512 expected) », le `QUIT` qui suivait compris [réf, `ref-long`] | RFC 2812 §2.3 : « SHALL NOT exceed 512 characters in length, counting all characters including the trailing CR-LF. Thus, there are 510 characters maximum allowed for the command and its parameters. » [RFC]. Fermer la connexion est le choix de ngircd ; Modern IRC définit `417 ERR_INPUTTOOLONG` [RFC]. Que fait **ton** serveur d'un client qui envoie 10 Mo sans `\r\n` ? |
| Lignes vides, commande en minuscules | `ping :x` → `PONG` ; ligne vide : ignorée ; ligne de deux espaces : `421 alice  :Unknown command` [réf, `ref-erreurs`] | « Empty messages are silently ignored » [RFC 2812 §2.3.1]. |
| Préfixe d'un autre client | alice envoie `:alice PRIVMSG …` : accepté, préfixe remplacé par le préfixe complet ; `:bob PRIVMSG …` : `ERROR :Invalid prefix "bob"`, **sans** fermeture (le `PONG` suit), journal « Ignoring command… » [réf, page `protocole-irc`, `prefixe-emprunte`] | « Clients SHOULD NOT use a prefix » [RFC 2812 §2.3] ; la RFC 1459 (§2.3) demande d'ignorer un tel message « silently » : ngircd répond `ERROR`. |
| Commande avant l'enregistrement | ngircd : `JOIN #a` et `FOO` → `451 * :Connection not registered` [réf] | RFC : `451 ERR_NOTREGISTERED` [RFC 2812 §5.2]. |
| Mauvais `PASS`, ou pas de `PASS` | ngircd : `ERROR :Access denied: Bad password?` puis fermeture, **sans** numérique `464` [réf, `ref-entree`] | RFC 2812 : `464 ERR_PASSWDMISMATCH` « Returned to indicate a failed attempt at registering a connection for which a password was required and was either not given or incorrect. » [RFC]. ngircd s'écarte de la RFC : envoyer `464` puis fermer, ou seulement fermer, sont deux choix (§5.B.6). |
| Pseudo pris, invalide, trop long | `433 * alice :Nickname already in use`, `432 * 1abc :Erroneous nickname`, `432 * unpseudotroplong :Nickname too long, max. 9 characters` ; puis `NICK x2` réussit et l'enregistrement se termine [réf] | RFC 2812 : `nickname = ( letter / special ) *8( letter / digit / special / "-" )` (9 caractères, pas de chiffre en tête) [RFC]. Le client peut réessayer `NICK` sans se reconnecter. |
| `PRIVMSG bob un mot` (texte sans `:`) | ngircd : `461 alice PRIVMSG :Syntax error` [réf] | Sans `:`, `un` et `mot` sont deux paramètres ; seul le dernier paramètre peut contenir des espaces s'il commence par `:` (« trailing ») [RFC 2812 §2.3.1]. D'autres serveurs prennent `un` comme texte [à vérifier]. « PRIVMSG … with different parameters » (fiche). |
| `PRIVMSG` vide, sans cible, cible inconnue, deux cibles | `411` (« No recipient given »), `412` (« No text to send », pour `PRIVMSG bob` sans texte ; `PRIVMSG bob :`, texte vide après `:`, est transmis vide, **sans** `412` [réf, page `protocole-irc`, `cinq-privmsg`]), `401` (« No such nick or channel name ») ; `PRIVMSG bob,x2 :a deux` : bob reçoit `PRIVMSG bob :a deux`, x2 reçoit `PRIVMSG x2 :a deux` (la cible est réécrite pour chacun) [réf] | RFC 2812 §3.3.1 : `msgtarget` accepte une liste séparée par des virgules [RFC]. |
| Le message d'un canal revient-il à son auteur ? | bob envoie `PRIVMSG #banc :salut` : alice le reçoit, **bob ne reçoit rien** [réf, `ref-canal`] | « forwarded to every other client that joined the channel » [sujet]. |
| Message vers un canal **sans** en être membre | Sans `+n` (canal créé par ngircd avec les modes `+`), bob, sorti du canal, y écrit encore ; après `MODE #banc +n` : `404 bob #banc :Cannot send to channel` [réf] | Le mode `n` (« No Messages To Channel From Clients On The Outside », RFC 2811 §4.2.4) n'est **pas** demandé par le sujet. Accepter ou refuser un message de l'extérieur est un choix (§5.B.7). |
| Un membre ordinaire et `INVITE` | ngircd : bob (pas opérateur) invite carol dans `#banc` **sans `+i`** : accepté (`341`), carol reçoit l'`INVITE` [réf, `ref-modes`] | RFC 2812 §3.2.7 : « if the channel exists, only members of the channel are allowed to invite other users. When the channel has invite-only flag set, only channel operators may issue INVITE command. » [RFC]. Le sujet range INVITE parmi « the commands that are specific to channel operators » : **écart sujet/RFC** (§5.B.8). |
| Commandes d'opérateur par un non-opérateur | `MODE #banc +i` → `482 … :You are not channel operator` ; `KICK` → `482 … :Your privileges are too low` ; `TOPIC` sous `+t` → `482` [réf] | `482 ERR_CHANOPRIVSNEEDED` [RFC 2812 §5.2]. C'est **le** test de la fiche « regular user ». |
| `+i`, `+k`, `+l` | `JOIN` refusé : `473 … (+i) -- Invited users only` ; `475 … (+k) -- Wrong channel key` (sans clé ou mauvaise clé) ; `471 … (+l) -- Channel is full, try later`. Après `INVITE`, `JOIN` passe sous `+i` ; `JOIN #banc cle` passe sous `+k` [réf] | RFC 2811 §4.2.2, §4.2.9, §4.2.10 [RFC]. |
| `MODE` sans le paramètre attendu | ngircd : `MODE #c +k`, `+l`, `+o` sans paramètre → **aucune réponse** [réf] | La RFC liste `461 ERR_NEEDMOREPARAMS` parmi les réponses de MODE [RFC 2812 §3.2.3]. ngircd se tait : répondre `461` est plus utile au client [déduit]. |
| Plusieurs modes à la fois, mode inutile | `MODE #c +itkl cle 5` appliqué et diffusé en une ligne ; `MODE #c -l+t-i` (avec `+t` déjà posé) → diffusé `-l-i` ; mode inconnu → `472 alice y :is unknown mode char for #c` [réf] | Le serveur ne diffuse que ce qui **change**. `-k` est diffusé `MODE #banc -k *` par ngircd (clé masquée) [réf]. |
| Premier entré = opérateur | `353 … = #banc :@alice` pour le créateur ; bob, entré après, sans `@` [réf] | RFC 2811 §3.1 : « The user creating a channel automatically becomes channel operator » [RFC]. Le sujet ne le dit pas. |
| `JOIN 0`, `JOIN #a,#b` | `#a,#b` : deux `JOIN`, `353`, `366` ; `JOIN 0` : `PART` de tous les canaux [réf] | RFC 2812 §3.2.1 [RFC]. Hors du minimum du sujet. |
| Ce qu'envoie irssi en se connectant | `CAP LS`, `PASS secret`, `NICK alice`, `USER root root 127.0.0.1 :root` ; après un `001` seul : `MODE alice +i` ; après le `JOIN` : `MODE #banc`, puis `WHO #banc` [réf, `client-irssi`, `irssi-001`, `irssi-join` ; `WHO` vu sur ngircd, page `client-de-reference-et-bonus`, `journal-brut`] | `CAP` et `MODE <pseudo>` (mode **utilisateur**) ne sont pas dans le sujet, mais arrivent dès la première seconde. irssi termine son enregistrement **sans** réponse à `CAP` dès qu'il reçoit `001` [réf]. `USER` à la mode RFC 1459 (`<username> <hostname> <servername> <realname>`) [RFC]. |
| Ce qu'envoie WeeChat | `PASS secret`, `CAP LS 302`, `NICK bob`, `USER bob 0 * :Bob` [réf, `client-weechat`] | L'ordre diffère d'irssi (`PASS` avant `CAP`) ; `USER` à la mode RFC 2812 (`<user> <mode> <unused> <realname>`). Après un `001`, WeeChat n'a rien envoyé de plus dans les 3 s observées : **rien n'est prouvé** sur sa réaction à un serveur sans `CAP` [réf ; à vérifier]. |
| Port déjà pris | `bind` → `-1 (Address already in use)`, avec ou sans `SO_REUSEADDR`, quand un `nc -l` écoute sur le port [testé, `lier`] | `SO_REUSEADDR` ne permet pas d'écouter à deux sur le même port : « a socket may bind, except when there is an active listening socket bound to the address » [man socket(7)]. |
| Relancer le serveur juste après l'avoir arrêté | Le côté qui ferme en premier garde la connexion en `TIME_WAIT` (`timer:(timewait,59sec,0)`). `bind` échoue alors **même avec** `SO_REUSEADDR` si l'**ancien** serveur ne l'avait pas posé ; réussit si les deux l'ont posé [testé, `timewait:0`, `timewait:1`, noyau 6.12] | « Address already in use » au deuxième lancement en soutenance : le serveur doit poser `SO_REUSEADDR` sur son socket d'écoute, **à chaque lancement** [testé ; déduit]. `socket(7)`, NOTES, le décrit : « Linux will allow port reuse only with the SO_REUSEADDR option when this option was set both in the previous program that performed a bind(2) to the port and in the program that wants to reuse the port. » [man socket(7)]. Ce n'est donc pas un détail du noyau 6.12. |
| « listens on all network interfaces » | `nc -l 6667` → `LISTEN … 0.0.0.0:6667` ; `nc -l 127.0.0.1 6668` → `127.0.0.1:6668` [testé, `adresses`] | Lié à `127.0.0.1`, le serveur n'est pas joignable depuis une autre machine : la fiche le refuse. `INADDR_ANY` (« the socket will be bound to all local interfaces ») [man ip(7)], ou `getaddrinfo` avec `AI_PASSIVE` et `node` à `NULL` [man getaddrinfo(3)]. |
| Port hors limites | `htons(70000)` donne **4464** (70000 − 65536) : le port est tronqué sans erreur [testé, `octets`] | `./ircserv 70000 pass` écouterait sur 4464. Le sujet ne dit rien : valider le port est un choix (§1.7). |
| Port < 1024 | Au banc, `ip_unprivileged_port_start` vaut **0** (Docker l'abaisse) : tout port est permis [testé] | Hors conteneur : « Only a privileged process … may bind(2) to these sockets » [man ip(7)]. Au cluster, `./ircserv 80 x` échouera avec `EACCES` [man bind(2) ; à vérifier]. |
| `recv` sur un socket bloquant sans données | Le programme reste bloqué : arrêté par `timeout 2`, code **124** [testé, `attendre`] | Un seul client muet bloquerait tout le serveur : « All I/O operations must be non-blocking » [sujet]. |
| `recv` sur un socket non bloquant sans données | `-1 (Resource temporarily unavailable)`, tout de suite [testé, `attendre`] | `EAGAIN` [man recv(2)]. Le sujet interdit de **décider d'après** `errno` : il faut demander à `poll` avant, pas réessayer après [sujet ; fiche]. Le jouet affiche `errno` pour observer, ce que le projet n'a pas le droit de faire pour décider. |
| `accept` et `O_NONBLOCK` | Socket d'écoute non bloquant, `poll` → `POLLIN` sur le socket d'écoute quand un client arrive ; le socket rendu par `accept` : `O_NONBLOCK = 0` sous **Linux**, `= 1` sous **macOS** [testé, `herite` ; macOS 26.3.1] | « On Linux, the new socket returned by accept() does not inherit file status flags such as O_NONBLOCK … This behavior differs from the canonical BSD sockets implementation. » [man accept(2)]. Un serveur testé seulement sur Mac oublie de rendre non bloquant chaque client. |
| Le client part proprement | `poll` → `POLLIN`, `recv` → **0** [testé, `sonde:ferme`] | « When a stream socket peer has performed an orderly shutdown, the return value will be 0 » [man recv(2)]. `POLLIN` ne veut pas dire « il y a des données ». |
| Le client est tué (`kill -9`) | Même chose : `POLLIN`, `recv` → 0 [testé, page `deconnexions-et-sigpipe`, `tue`, `accept` attendu avant le `kill` ; le scénario `sonde:tue` de l'annexe a une course, voir 5.D] | La fiche « Unexpectedly kill a client » : pour le serveur, c'est une déconnexion comme une autre. |
| Le client est tué avec des octets non lus | `nc -l` stoppé (`kill -STOP`), on lui envoie `abc` (`Recv-Q` 3), puis `kill -9` : `poll` → `POLLIN POLLHUP POLLERR`, `recv` → `-1 (Connection reset by peer)` [testé, page `deconnexions-et-sigpipe`, `tue` ; `sonde:stoppe-tue` stoppait `nc` avant son `accept`, ce qui suffit seul à produire le RST, voir 5.D] | Une déconnexion peut aussi arriver en **erreur** (`ECONNRESET`), pas seulement en 0. |
| Écrire à un client parti | Après `recv` = 0, un premier `send` réussit (9 octets) ; `poll` montre alors `POLLHUP` et `POLLERR` ; le deuxième `send` **tue le programme** : code **141** (128 + 13, `SIGPIPE`). Avec `signal(SIGPIPE, SIG_IGN)` : `send` → `-1 (Broken pipe)`, le programme continue [testé, `sigpipe`, `sigpipe:ignore`] | Le serveur meurt sans message ni core : « Crash » à la fiche, 0. `MSG_NOSIGNAL` (Linux) : « Don't generate a SIGPIPE signal … The EPIPE error is still returned » [man send(2)] ; `signal` est autorisé [sujet]. `POLLHUP`/`POLLERR` sont rendus même si on ne les a pas demandés (`events` = 0) [man poll(2) ; testé]. |
| Un client qui ne lit plus (`^Z`) | Socket non bloquant vers un `nc` stoppé : 2 651 `send` de 1000 octets acceptés, puis **un `send` partiel de 400 octets**, puis `-1 (Resource temporarily unavailable)` ; 2 651 400 octets en tout, presque tout dans les tampons du noyau (`Send-Q` 2,6 Mo, `Recv-Q` 90 Ko) [testé, `plein`] | Sur le loopback, il faut **plusieurs mégaoctets** avant qu'un `send` refuse : une « inondation » de quelques messages ne teste rien. Un `send` peut écrire **moins** que demandé : ce qui reste doit attendre `POLLOUT` [man send(2) ; déduit]. Le jouet appelle `send` sans `poll`, ce que le projet n'a pas le droit de faire. |
| Ce que fait un vrai serveur d'un client trop lent | ngircd : alice ne lit plus, bob envoie 10 000 messages de 400 octets au canal ; ngircd : « Write buffer space exhausted (connection 16, limit is 32768 bytes, … pending) », ferme alice, bob reçoit `QUIT` ; bob obtient toujours son `PONG` [réf, `ref-inonde`] | Un serveur ne doit ni bloquer ni grossir sans fin. Couper un client lent est un choix ; la fiche semble attendre que ses messages soient remis à la reprise (2.1, §5.B.5). |
| Fichier joint (DCC) | irssi `/dcc send bob /tmp/fichier.txt` : le **serveur** ne relaie que `PRIVMSG bob :\x01DCC SEND fichier.txt 2130706433 <port> 23\x01` ; irssi écoute lui-même sur `0.0.0.0:<port>` ; `2130706433` = `127.0.0.1` [réf, `dcc`] | Le fichier ne passe **pas** par le serveur [RFC, Modern IRC « DCC »]. Modern IRC donne `DCC SEND <filename> <host> <port>`, sans taille : le `23` est un champ qu'irssi ajoute. Le serveur doit seulement transmettre l'octet `\x01` intact (concept 10). |

### 2.4 Questions de soutenance transverses

Questions qu'un correcteur peut poser, et que les pages préparent sans donner de réponse de code [fiche ; déduit] :
1. « Montre-moi ton `poll`. Pourquoi un seul ? Qu'est-ce qu'il surveille ? » (fiche, Basic checks).
2. « Où appelles-tu `recv` ? Est-ce toujours après un `POLLIN` ? Et `send` après un `POLLOUT` ? Et `accept` ? »
3. « Que fais-tu quand `recv` rend 0 ? -1 ? Moins que la taille du tampon ? »
4. « Je tape `com`, Ctrl-D, `man`, Ctrl-D, `d`, Entrée : où sont `com` et `man` pendant que j'attends ? » (sujet IV.3).
5. « Un client ne lit plus et j'inonde le canal : où vont les messages ? Jusqu'à quand ? » (fiche, `^Z`).
6. « Je tue un client : que deviennent sa mémoire, ses canaux, son statut d'opérateur ? »
7. « Pourquoi ton serveur ne meurt-il pas quand il écrit à un client parti ? » (`SIGPIPE`).
8. « Comment sais-tu qu'un client est enregistré ? Que réponds-tu à `JOIN` avant ? Et à un deuxième `USER` ? »
9. « Qui est opérateur d'un canal ? Que se passe-t-il quand il part ? »
10. « Que répond ton serveur à `CAP LS` ? À `MODE alice +i` ? À `PING` ? » (ce que le client de référence envoie).

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet ft_irc v11.0 | PDF de l'intra (fourni par l'auteur, non public) | Exigences exactes | Source primaire. |
| R2 | Feuille de correction (copie wormav, non datée) | <https://github.com/wormav/42_eval/tree/main/Cursus/Ft_irc> | Basic checks éliminatoires, Networking specials, notation des commandes d'opérateur | Seule copie publique trouvée. Sans sa pièce jointe `bircd.tar.gz` (écartée, 3.2). |
| R3 | RFC 1459, « Internet Relay Chat Protocol » (1993) | <https://www.rfc-editor.org/rfc/rfc1459> | §2.3 (messages, 512, CR-LF), §4.1 (`PASS`, `NICK`, `USER`), §8.2 « Command Parsing » (un tampon d'entrée privé par connexion), §8.3 « Message delivery » | La RFC d'origine, celle que suivent irssi (`USER` à quatre champs) et beaucoup de tutoriels. Les §8.2-8.3 décrivent le **principe** du tampon par client sans code. |
| R4 | RFC 2812, « Internet Relay Chat: Client Protocol » (2000) | <https://www.rfc-editor.org/rfc/rfc2812> | §2.3 et §2.3.1 (format, grammaire ABNF, « Empty messages are silently ignored »), §3.1 (enregistrement, « RECOMMENDED order »), §3.2 (`JOIN`, `PART`, `MODE`, `TOPIC`, `INVITE`, `KICK`), §3.3.1 (`PRIVMSG`), §5 (réponses numériques) | La référence des commandes du sujet. **Erratum** : §2.3 (pas §2.3.1) écrit « (':', 0x3b) » ; c'est `0x3a` (erratum 384, « Verified », <https://www.rfc-editor.org/errata/rfc2812>). La RFC 1459 §2.3 a la même coquille. Ne pas recopier `0x3b`. |
| R5 | RFC 2811, « Internet Relay Chat: Channel Management » | <https://www.rfc-editor.org/rfc/rfc2811> | §2.4.1 (opérateurs, `@`), §3.1 (le créateur devient opérateur), §4.2.2 `i`, §4.2.4 `n`, §4.2.8 `t`, §4.2.9 `l`, §4.2.10 `k` | Le sens exact des cinq modes du sujet. |
| R6 | « Modern IRC Client Protocol » (ircdocs) | <https://modern.ircdocs.horse/> | Le protocole tel que les serveurs actuels l'implémentent ; « Most IRC servers limit messages to 512 bytes in length, including the trailing CR-LF characters » ; numériques modernes (`329`, `417`) | Bien écrit et à jour. Le document se dit lui-même « a heavy work in progress » : le citer **après** les RFC, comme description de l'usage. |
| R7 | IRCv3, « Client Capability Negotiation » | <https://ircv3.net/specs/extensions/capability-negotiation.html> | Pourquoi les clients envoient `CAP LS` ; « registration will complete immediately, indicating that the server doesn't support capability negotiation » | Explique la première ligne d'irssi et de WeeChat, sans obliger à l'implémenter. |
| R8 | Modern IRC, « DCC » et « CTCP » | <https://modern.ircdocs.horse/dcc.html>, <https://modern.ircdocs.horse/ctcp.html> | `\x01` délimiteur CTCP ; `DCC SEND <nom> <hôte> <port>` (sans taille : le dernier champ d'irssi est un ajout) ; l'hôte IPv4 en entier (« 127.0.0.1 is represented as 2130706433 ») | Bonus « file transfer ». |
| R9 | Man pages sockets (man-pages 5.10, jammy) | <https://manpages.ubuntu.com/manpages/jammy/man2/socket.2.html>, `bind.2`, `listen.2`, `accept.2`, `connect.2`, `recv.2`, `send.2`, `poll.2`, `select.2`, `fcntl.2`, `socket.7`, `tcp.7`, `ip.7`, `getaddrinfo.3`, `byteorder.3`, `inet.3` | Retours et erreurs de chaque appel ; `accept` et `O_NONBLOCK` ; `POLLHUP`/`POLLERR` ; `MSG_NOSIGNAL` ; `SO_REUSEADDR` ; ports privilégiés ; `FD_SETSIZE` | Versions = celles du banc. L'exemple de `bind(2)` (section EXAMPLES) enchaîne `socket`, `bind`, `listen`, `accept` sur un socket Unix : il est public, mais les pages n'y renvoient pas pour la séquence (§5.C). |
| R10 | `nc(1)` (netcat-openbsd) | <https://manpages.ubuntu.com/manpages/jammy/man1/nc_openbsd.1.html> | `-C` « Send CRLF as line-ending », `-N` « shutdown(2) the network socket after EOF on the input », `-l` | L'outil de la fiche et du sujet. |
| R11 | Beej's Guide to Network Programming, chapitres 1 à 6 | <https://beej.us/guide/bgnet/html/split/> | Sockets, ordre des octets, `getaddrinfo`, `bind`/`listen`/`accept`, `send`/`recv` expliqués pas à pas, en anglais | Le classique. **Mais** le §7.2 (`poll`) contient `pollserver.c`, « a cheezy multiperson chat server » complet, et le §7.3 `selectserver.c` : c'est la boucle de ft_irc. Beej n'est lié nulle part, parce que sa navigation mène au chapitre 7 : la table des matières `html/split/` y conduit en un clic (relecture finale, §5.D). |
| R12 | Documentation d'irssi | <https://irssi.org/documentation/> ; `/help rawlog`, `/help dcc` | `/rawlog` (voir les octets échangés), `/dcc send` | Client de référence le plus courant [à vérifier : aucun chiffre]. `/rawlog` permet à l'étudiant de voir ce que **son** client envoie à **son** serveur. |
| R13 | Guide de WeeChat ; documentation de HexChat | <https://weechat.org/files/doc/weechat/stable/weechat_user.en.html>, <https://hexchat.readthedocs.io/en/latest/> | Ajouter un serveur avec mot de passe, voir les messages bruts (WeeChat : tampon `irc_raw`) | Autres clients de référence possibles. HexChat non testé au banc (graphique). |
| R14 | ngircd | <https://ngircd.barton.de/> | Un serveur réel à lancer chez soi pour comparer | Le « official IRC server » du banc. |
| R15 | Cartes Horizon voisines | `docs/ressources/cpp-carte.md` (branche `concepts-cpp` : C++98, `-std=c++98`, forme canonique), `minitalk-carte.md` (`signal`, `sigaction`), `netpractice-carte.md` (adresses, `127.0.0.0/8`), `webserv-carte.md` (en préparation : sockets et `poll`) | Renvoyer au lieu de répéter | Voir §5.B.1 (pages communes avec webserv). |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| `bircd.tar.gz` (pièce jointe de la fiche) | intra ; copie `ARuzgar/42-Subjects/Cursus/ft_irc/Extras/` | Squelette de serveur C complet (boucle `select`, tampons par fd, `accept`, lecture, écriture). C'est la structure du projet : aucune page ne le décrit ni ne le cite (§5.C). |
| Beej, §7.2 `pollserver.c` et §7.3 `selectserver.c` | <https://beej.us/guide/bgnet/html/split/slightly-advanced-techniques.html> | Serveur de discussion multi-clients complet avec `poll` : la boucle de ft_irc, recopiable. |
| Dépôts GitHub d'étudiants « ft_irc » | (nombreux) | Corrigés. |
| Articles et tutoriels « build ft_irc » / « IRC server in C++ step by step » (Medium, blogs, vidéos) | — | Ceux que donnent les recherches décrivent la classe `Server`, la boucle et le parser pas à pas ; écartés sans être listés un par un. |
| 42 cursus gitbook | <https://42-cursus.gitbook.io/guide> | Pas de page ft_irc trouvée ce jour. |
| Ancien sujet ft_irc (2015, en C) | copie `agavrel/42_Subjects` | Autre projet (client et serveur, `select`). |
| Testers d'étudiants | — | Non lus ; souvent calqués sur un seul serveur d'étudiant (2.2). |

---

## 4. Concepts

Découpage en **10 pages**. L'ordre suit le travail d'un étudiant : d'abord le réseau (un socket, puis plusieurs sans bloquer, puis les déconnexions), ensuite le protocole (le format, les messages en morceaux), puis ce que le serveur doit faire (enregistrement, canaux, opérateurs), enfin le client réel et le bonus. Les pages 2, 3 et 4 n'ont rien de propre à IRC : elles peuvent être **communes avec webserv** (§5.B.1). Chaque page répond à au moins un piège de 2.3.

Les expériences se font dans le banc ou sur un poste Linux 42. Les programmes **appellent** le noyau (`bind`, `recv`, `send`, `poll`) ou **interrogent** des originaux (`nc`, ngircd, irssi, WeeChat) ; aucun n'est un serveur IRC. Sauf mention, chaque résultat attendu est **[testé]** ou **[réf]** en amd64, et la page cite le nom du scénario de l'Annexe A.

**Atelier interactif** : le type `atelier` des pages n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Les idées ci-dessous sont des pistes ; à défaut, des étapes « prédis puis teste » suffisent.

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de ft_irc v11.0 | Ce que demande le sujet (et ce qu'il ne dit pas), les trois règles à 0, la fiche (Basic checks, Networking specials), le client de référence, ce qui vient des RFC et pas du sujet. |
| 2 | `sockets-tcp` | Sockets TCP : un port, une adresse, un flux d'octets | `socket`, `bind`, `listen`, `accept`, `connect` un par un ; port et ordre des octets ; `0.0.0.0` contre `127.0.0.1` ; `EADDRINUSE`, `SO_REUSEADDR` et `TIME_WAIT`. **Commune avec webserv.** |
| 3 | `non-bloquant-et-poll` | Non bloquant et un seul `poll` | `recv` qui bloque, `O_NONBLOCK`, `EAGAIN` et la règle sur `errno`, ce que rend `poll` (`POLLIN`, `POLLOUT`, `POLLHUP`, `POLLERR`), `accept` sous Linux et macOS, `select` et `FD_SETSIZE`. **Commune avec webserv.** |
| 4 | `deconnexions-et-sigpipe` | Déconnexions : `recv` à 0, `ECONNRESET`, `SIGPIPE` | Les tests « kill a client » de la fiche ; écrire à un client parti ; ne jamais mourir. **Commune avec webserv** (en grande partie). |
| 5 | `protocole-irc` | Le protocole IRC : une ligne, un préfixe, une commande, des paramètres | Format RFC, `:` final, `\r\n`, 512 octets, réponses numériques, ce qui est ignoré ; `nc -C`. |
| 6 | `messages-partiels-et-tampons` | Messages en morceaux et tampons par client | Le test `com^Dman^Dd`, flux TCP, plusieurs commandes par `recv`, `send` partiel, client qui ne lit plus ; **questions** sur le découpage. |
| 7 | `enregistrement` | Enregistrement : `PASS`, `NICK`, `USER`, puis `001` | Ordre, mot de passe, pseudo pris ou invalide, avant l'enregistrement, ce qui fait qu'un client se croit connecté. |
| 8 | `canaux-et-messages` | Canaux : `JOIN`, `PART`, `PRIVMSG`, `TOPIC` | Qui reçoit quoi, `353`/`366`, message privé, sujet, `QUIT` vu par les autres ; **question** sur la diffusion. |
| 9 | `operateurs-et-modes` | Opérateurs et modes : `KICK`, `INVITE`, `MODE` i/t/k/o/l | Premier entré opérateur, `482`, chaque mode et son refus, paramètres, ce qu'on diffuse ; écart `INVITE`. |
| 10 | `client-de-reference-et-bonus` | Le client de référence, et le bonus (fichier, bot) | Ce qu'envoient irssi et WeeChat (`CAP`, `MODE`, `PING`), comment le voir, DCC, bot. |

---

### Concept 1 : Vue d'ensemble de ft_irc v11.0

**À comprendre**
1. On rend un **serveur** IRC en C++98, `ircserv <port> <password>`, avec un Makefile ; pas de client, pas de liaison entre serveurs [sujet].
2. Trois règles notées 0 : `recv`/`send` sans `poll` avant ; décider d'après `errno` après `recv`/`send` ; un crash, même à court de mémoire [sujet]. La fiche ajoute : **un seul** `poll` dans le code, appelé avant chaque `accept`, `recv`, `send`, et `fcntl(fd, F_SETFL, O_NONBLOCK)` comme seul usage de `fcntl` ; un point raté arrête la soutenance [fiche].
3. Le correcteur utilise **votre** client de référence **et** `nc`, en même temps [sujet ; fiche]. « similar to using it with any official IRC server » : le sujet ne donne aucune réponse numérique ; elles viennent des **RFC 1459, 2811 et 2812** [sujet ; RFC].
4. Minimum fonctionnel : s'authentifier (`PASS`), choisir un pseudo et un nom d'utilisateur, entrer dans un canal, messages privés et de canal, opérateurs et `KICK`, `INVITE`, `TOPIC`, `MODE` i/t/k/o/l [sujet].
5. La fiche teste des situations réseau que le sujet ne détaille pas : commande en morceaux, client tué, `nc` tué au milieu d'une commande, client stoppé par `^Z` pendant qu'on inonde son canal [fiche].
6. Ce que le sujet ne dit pas (1.7) : à décider et à savoir défendre (validation du port, mauvais mot de passe, `CAP`, `PING`).
7. Bonus seulement si l'obligatoire est « PERFECT » [sujet].

**Man pages / RFC** : `man 2 poll` (premier paragraphe) ; RFC 2812 §1 et §2.3 (lecture rapide).

**Expériences**
1. Lancer ngircd au banc (scénario `ref-entree`) et s'enregistrer avec `nc` : `001` à `005`, `251` à `266`, MOTD (`375`, `372`, `376`). Voilà ce qu'un client réel reçoit d'un serveur réel. [réf]
2. Lister, **avant de coder**, les tests de la fiche (2.1) sous forme de commandes `nc` à rejouer. [à faire par l'étudiant]

**Atelier interactif** : pas utile. Une checklist (Makefile, un seul `poll`, `fcntl` unique, client de référence choisi, README en anglais, cinq blocs de la fiche) suffit.

**Quiz**
1. *Combien d'appels à `poll` (ou équivalent) peut-on écrire dans le code ?* **Un.**
2. *`fcntl(fd, F_GETFL)` est-il permis ?* **Non** : seul `fcntl(fd, F_SETFL, O_NONBLOCK)`.
3. *Le sujet dit-il ce que le serveur répond à un mauvais mot de passe ?* **Non** ; la RFC 2812 prévoit `464`.
4. *Le correcteur doit-il tester avec `nc` ?* **Oui**, et avec le client de référence (fiche).

**Défi modification en soutenance** : « Fais afficher par le serveur, sur sa sortie, chaque connexion et chaque déconnexion avec l'adresse du client » ou « Change le message de bienvenue ».

**Ressources** : R1, R2, R4, R14.

---

### Concept 2 : Sockets TCP : un port, une adresse, un flux d'octets

**À comprendre**
1. Un socket est un **fd** (carte libft, concept 11) : `socket(AF_INET, SOCK_STREAM, 0)` en crée un ; `close` le ferme [man socket(2)].
2. Côté serveur, quatre appels **distincts** : `bind` attache une adresse et un port ; `listen` le passe en écoute ; `accept` rend un **nouveau fd** par client ; le fd d'écoute reste pour les suivants [man bind(2), listen(2), accept(2)]. Côté client : `connect` [man connect(2)]. La page montre chaque appel séparément (jouets `lier`, `attendre`) ; elle n'écrit jamais la séquence complète d'un serveur (§5.C).
3. Le port et l'adresse sont rangés en **ordre réseau** (gros-boutiste) : `6667` = `0x1A0B` est rangé `0b 1a` en mémoire sur x86, `htons(6667)` le range `1a 0b` [testé, `octets`] ; `inet_addr("127.0.0.1")` donne `7f 0 0 1` [testé ; man byteorder(3), inet(3)].
4. `htons` prend 16 bits : `htons(70000)` donne 4464 sans erreur [testé]. Valider le port reçu en argument est à la charge du programme [déduit].
5. « listens on all network interfaces » (fiche) : lier à `INADDR_ANY` (`0.0.0.0`), pas à `127.0.0.1` ; `ss -ltn` le montre [testé, `adresses` ; man ip(7)]. `getaddrinfo` avec `AI_PASSIVE` rend cette adresse « wildcard » [man getaddrinfo(3)].
6. `bind` échoue avec `EADDRINUSE` si un autre socket écoute déjà sur le port, `SO_REUSEADDR` ou pas [testé, `lier` ; man socket(7)].
7. Après l'arrêt du serveur, ses connexions fermées les premières restent en `TIME_WAIT` (environ 60 s ici). Relancer le serveur échoue (`EADDRINUSE`) sauf si **l'ancien et le nouveau** socket d'écoute ont posé `SO_REUSEADDR` [testé, `timewait:0`, `timewait:1`, noyau 6.12 ; déduit]. `setsockopt` est autorisé [sujet].
8. TCP transporte un **flux d'octets** : aucune frontière de message n'est conservée (concept 6) [RFC 2812 §2.3.1 : « extracted from the contiguous stream of octets »].
9. Ports < 1024 : réservés aux processus privilégiés [man ip(7)] ; au banc Docker ne l'impose pas (`ip_unprivileged_port_start` = 0) [testé].

**Man pages** : `socket(2)`, `bind(2)` (ERRORS : `EADDRINUSE`, `EACCES`), `ip(7)` (`INADDR_ANY`, ports privilégiés), `socket(7)` (`SO_REUSEADDR`), `byteorder(3)`.

**Expériences**
1. `crlf` : `nc -l 127.0.0.1 6667 > r` d'un côté, `printf 'NICK alice\n' | nc -N 127.0.0.1 6667` de l'autre ; `od -c r`. [testé]
2. `octets` : `./t` puis `./t 70000` : prédire les octets avant. [testé]
3. `lier` : `bind` sur un port libre → `0` ; pendant qu'un `nc -l` écoute → `-1 (Address already in use)`, avec et sans `reuse`. [testé]
4. `timewait:0` puis `timewait:1` : un serveur Python ferme une connexion, puis `lier` et `lier reuse`. Prédire les quatre résultats. `ss -tano state time-wait` montre le minuteur. [testé]
5. `adresses` : `ss -ltn` pendant que `nc -l 6667` et `nc -l 127.0.0.1 6668` écoutent : `0.0.0.0:6667` et `127.0.0.1:6668`. [testé]

**Atelier interactif** : « Le guichet ». Un bâtiment (la machine) avec des portes numérotées (ports) ; `bind` pose une enseigne, `listen` ouvre le guichet, chaque `accept` ouvre une ligne privée (nouveau fd). Un bouton « arrêter et relancer » montre l'enseigne restée accrochée (TIME_WAIT) tant que `SO_REUSEADDR` n'a pas été posé des deux fois. À défaut, les expériences 3 et 4 en étapes.

**Quiz**
1. *`bind` sur un port où `nc -l` écoute déjà, avec `SO_REUSEADDR` : succès ?* **Non** (`EADDRINUSE`).
2. *Combien de fd utilise un serveur avec trois clients connectés, sans compter 0, 1, 2 ?* **Quatre** : l'écoute et un par client.
3. *`htons(70000)` ?* **4464**.
4. *Un serveur lié à `127.0.0.1` passe-t-il « listens on all network interfaces » ?* **Non.**

**Défi modification en soutenance** : « Fais refuser au démarrage un port hors de 1 à 65535 avec un message clair » ou « Fais écouter le serveur seulement sur `127.0.0.1`, puis reviens en arrière ».

**Ressources** : R9, R11 (chapitres 1 à 6), R15 (netpractice, libft).

---

### Concept 3 : Non bloquant et un seul `poll`

**À comprendre**
1. Par défaut, `recv` **attend** des données : un client muet bloquerait tout le serveur [testé, `attendre` : bloqué jusqu'au `timeout`, code 124 ; man recv(2)].
2. `fcntl(fd, F_SETFL, O_NONBLOCK)` rend le fd non bloquant : `recv` sans données rend alors `-1` tout de suite, avec `errno` = `EAGAIN` [testé ; man recv(2), fcntl(2)].
3. Le sujet interdit de **réagir à** `EAGAIN` (« reading again after errno == EAGAIN ») : on ne lit, n'écrit ou n'accepte que ce que `poll` a annoncé prêt [sujet ; fiche]. Les jouets de la page affichent `errno` pour **observer** ; dans le projet, c'est 0 à la soutenance.
4. `poll` reçoit un tableau de `pollfd` (fd, `events` demandés) et remplit `revents`. `POLLIN` sur le socket d'écoute veut dire « un client attend `accept` » [testé, `herite` ; man poll(2)]. `POLLOUT` : on peut écrire sans bloquer [man poll(2), socket(7)].
5. `POLLERR`, `POLLHUP` (et `POLLNVAL`) sont rendus **même si on ne les a pas demandés** : « These three bits are meaningless in the events field, and will be set in the revents field whenever the corresponding condition is true » [man poll(2) ; testé, `sigpipe`]. `poll(2)` et `socket(7)` disent que `POLLHUP` signale un pair qui a fermé ; le banc le contredit pour TCP (`POLLIN` seul, `recv` 0 ; voir concept 4).
6. Sous **Linux**, le socket rendu par `accept` **n'hérite pas** de `O_NONBLOCK` ; sous **macOS**, si [man accept(2) ; testé, Linux et macOS]. Chaque socket client doit être rendu non bloquant lui-même [déduit].
7. Un seul `poll` pour tout (« read, write, but also listen ») [sujet]. `select` est un équivalent permis, limité aux fd < `FD_SETSIZE` [man select(2)] ; `epoll` (Linux) et `kqueue` (macOS) aussi. ngircd utilise `epoll` (« IO subsystem: epoll » dans son journal) [réf].
8. Question que la page pose et **ne résout pas** : *quand faut-il demander `POLLOUT` pour un client, et quand faut-il arrêter de le demander ?* (concept 6).

**Man pages** : `poll(2)` (DESCRIPTION en entier), `fcntl(2)` (`F_SETFL`), `accept(2)` (NOTES : héritage), `recv(2)` (RETURN VALUE, `EAGAIN`), `select(2)` (`FD_SETSIZE`).

**Expériences**
1. `attendre` sans argument : `recv...` puis rien, code 124. Avec `nb` : `recv -> -1 (Resource temporarily unavailable)`. [testé]
2. `herite` (Python, lit les drapeaux du noyau) : `ecoute : O_NONBLOCK = 1`, `POLLIN sur le socket d'ecoute`, `accept : O_NONBLOCK = 0`. Le même script sur macOS affiche `accept : O_NONBLOCK = 1`. [testé, Linux et macOS]
3. `sonde:donnees` : un seul `poll` puis un seul `recv` sur un socket où le pair a écrit `PING :x\r\n` : `POLLIN`, `recv -> 9`. [testé]

**Atelier interactif** : « La tour de contrôle ». Plusieurs pistes (fd) ; l'étudiant coche ce qu'il demande (`POLLIN`, `POLLOUT`) pour chacune ; des événements arrivent (un client se connecte, envoie, se tait, part) ; à chaque `poll`, la tour allume les pistes prêtes, et l'étudiant choisit l'appel à faire (`accept`, `recv`, `send`). Un appel sur une piste éteinte affiche « 0 en soutenance ». À défaut, les expériences en étapes.

**Quiz**
1. *`recv` sur un socket non bloquant sans données ?* **-1**, `EAGAIN`.
2. *Peut-on appeler `recv` à nouveau parce que `errno == EAGAIN` ?* **Non** (0).
3. *Sous Linux, le fd rendu par `accept` est-il non bloquant si le socket d'écoute l'est ?* **Non.**
4. *Faut-il mettre `POLLHUP` dans `events` pour le recevoir ?* **Non.**

**Défi modification en soutenance** : « Ajoute un délai : `poll` doit rendre la main toutes les 5 secondes même sans activité, et le serveur affiche "tic" » (prépare un `PING` envoyé par le serveur).

**Ressources** : R9 (`poll.2`, `accept.2`, `fcntl.2`, `select.2`), R11 (chapitres 1 à 6), R15 (webserv).

---

### Concept 4 : Déconnexions : `recv` à 0, `ECONNRESET`, `SIGPIPE`

**À comprendre**
1. Un client qui part proprement (`QUIT` côté client, fermeture du terminal) ou qui est **tué** (`kill -9`) : le noyau ferme sa connexion ; côté serveur, `poll` signale `POLLIN` et `recv` rend **0** [testé, `sonde:ferme`, `sonde:tue` ; man recv(2)]. `POLLIN` ne garantit donc pas qu'il y a des données [déduit].
2. Si le client meurt avec des octets **non lus** dans son tampon, sa connexion est réinitialisée : `POLLIN POLLHUP POLLERR`, `recv` → `-1` (`ECONNRESET`) [testé, `sonde:stoppe-tue`].
3. **Écrire** à un client parti : le premier `send` peut réussir (les octets partent, le pair répond par un refus) ; le suivant déclenche `SIGPIPE`, dont l'action par défaut **tue** le serveur (code 141) [testé, `sigpipe` ; man signal(7)]. C'est un « Crash » à la fiche [fiche].
4. Deux parades autorisées : ignorer `SIGPIPE` (`signal` ou `sigaction`, autorisés) ou passer `MSG_NOSIGNAL` à `send` (Linux) ; `send` rend alors `-1` (`EPIPE`) [man send(2) ; testé, `sigpipe:ignore`]. Sur macOS, `MSG_NOSIGNAL` n'existait pas historiquement [à vérifier sur la version du Mac du cluster].
5. Ce que la fiche fait : tuer un client, tuer un `nc` qui a envoyé **une moitié** de commande, puis vérifier que le serveur sert les autres et accepte de nouveaux clients [fiche]. La moitié de commande restée dans le tampon du client mort : **question** de la page (concept 6).
6. Question que la page pose et **ne résout pas** : *quand un client disparaît, qu'est-ce qui doit disparaître avec lui dans le serveur (son fd dans le tableau de `poll`, ses canaux, ce qu'il restait à lui envoyer, ce qu'il restait à lire) et qui doit en être prévenu ?* La RFC 1459 §4.1.6 (`QUIT`) dit ce que voient les autres : « If, for some other reason, a client connection is closed without the client issuing a QUIT command (e.g. client dies and EOF occurs on socket), the server is required to fill in the quit message with some sort of message reflecting the nature of the event which caused it to happen. » (la RFC 2812 §3.1.7 n'a pas cette phrase).
7. Arrêter le serveur (Ctrl-C) sans fuite : `sigaction` est autorisé ; ce qu'un handler peut faire est traité dans la carte minitalk (concepts 4 et 5) [R15].

**Man pages** : `recv(2)` (RETURN VALUE), `send(2)` (`EPIPE`, `MSG_NOSIGNAL`), `poll(2)` (`POLLHUP`), `signal(7)` (`SIGPIPE`, action « Term »), `socket(7)` (tableau des événements `POLLHUP`, « When the socket is written SIGPIPE is also sent »). **Attention** : `poll(2)` (« this event merely indicates that the peer closed its end of the channel ») et `socket(7)` (« A disconnection request has been initiated by the other end ») annoncent `POLLHUP` à la fermeture par le pair ; pour un socket TCP, le banc (noyau 6.12) ne le montre pas : `POLLIN` seul, `recv` 0 ; `POLLHUP` seulement après une écriture vers un pair parti ou un reset [testé, `sonde:ferme`, `sigpipe`, `sonde:stoppe-tue`].

**Expériences**
1. `sonde:ferme`, `sonde:tue`, `sonde:stoppe-tue` : prédire `revents` et le retour de `recv` dans les trois cas. [testé]
2. `sigpipe` : `send 1 -> 9`, `POLLHUP 1, POLLERR 1`, puis plus rien, `exit 141`. `sigpipe:ignore` : `send 2 -> -1 (Broken pipe)`, `toujours vivant`. [testé]
3. Avec ngircd (`ref-erreurs`) : bob envoie `QUIT :bye` ; alice reçoit `:bob!~bob@127.0.0.1 QUIT :"bye"` (ngircd ajoute des guillemets autour du motif) [réf]. Que doit voir alice quand bob est **tué** au lieu de quitter ? [à faire par l'étudiant sur ngircd]

**Atelier interactif** : « Le fil coupé ». Un serveur et trois clients ; l'étudiant coupe un client de trois façons (QUIT, kill, kill avec données en attente) et choisit ce que le serveur fait ensuite (`recv`, `send`, rien) ; l'atelier montre `revents`, le retour, et le crâne `SIGPIPE` si on écrit au mauvais moment. À défaut, l'expérience 2 en étapes.

**Quiz**
1. *Un client est tué par `kill -9`. Que rend `recv` côté serveur, en général ?* **0.**
2. *Code de sortie d'un programme tué par `SIGPIPE` dans bash ?* **141.**
3. *Avec `SIGPIPE` ignoré, que rend `send` vers un client parti ?* **-1**, `EPIPE`.
4. *`poll` peut-il rendre `POLLIN` alors qu'il n'y a rien à lire ?* **Oui** : la fin de connexion se lit comme un `recv` à 0.

**Défi modification en soutenance** : « Quand un client se déconnecte sans `QUIT`, fais envoyer aux membres de ses canaux un `QUIT` avec le motif "Connexion perdue" ».

**Ressources** : R9 (`recv.2`, `send.2`, `poll.2`, `socket.7`), R3 §4.1.6, R15 (minitalk).

---

### Concept 5 : Le protocole IRC : une ligne, un préfixe, une commande, des paramètres

**À comprendre**
1. Un message IRC est **une ligne** terminée par `\r\n` : un préfixe facultatif (`:` collé au début), une commande (lettres, ou trois chiffres pour une réponse numérique), jusqu'à 15 paramètres séparés par une espace ; seul le **dernier** peut contenir des espaces s'il commence par `:` [RFC 2812 §2.3, §2.3.1 : `message = [ ":" prefix SPACE ] command [ params ] crlf`].
2. Le préfixe dit **qui** parle : `irc.banc.test` (le serveur) ou `alice!~alice@127.0.0.1` (pseudo, utilisateur, hôte) [RFC 2812 §2.3 ; réf]. Un client n'en met pas (« Clients SHOULD NOT use a prefix ») [RFC].
3. **512 octets** au plus, `\r\n` compris, donc 510 pour la commande et ses paramètres [RFC 2812 §2.3]. ngircd : 510 passe, 511 → `ERROR :Request too long` et fermeture [réf, `ref-long`].
4. Les réponses numériques : `:serveur 433 * alice :Nickname already in use` = préfixe, numéro, **destinataire** (le pseudo, ou `*` s'il n'est pas encore connu), paramètres [RFC 2812 §2.4 ; réf]. La liste utile au sujet est au tableau ci-dessous.
5. Ce qui est ignoré ou toléré : lignes vides (« Empty messages are silently ignored ») [RFC 2812 §2.3.1] ; commandes en minuscules (`ping :x` → `PONG`) [réf] ; `\n` sans `\r` accepté par ngircd [réf], et même `\r` seul [réf, `lf-cr-seuls`], et par l'usage (RFC 1459 §8) : à décider (§5.B.4).
6. `nc -C` traduit chaque `\n` tapé en `\r\n` (« Send CRLF as line-ending ») [man nc ; testé, `crlf`].
7. Pseudos et canaux : 9 caractères pour un pseudo en RFC 2812 (ngircd : `NICKLEN=9`) ; noms de canaux commençant par `#` (aussi `&`, `+`, `!` dans la RFC) ; `{}|^` sont les minuscules de `[]\~` (« Because of IRC's Scandinavian origin ») [RFC 2812 §1.2.1, §2.2 ; réf].
8. Question que la page pose et **ne résout pas** : *comment distinguer, dans `PRIVMSG #a :salut à tous`, la commande, la cible et le texte, et que faire de `PRIVMSG #a salut à tous` ?* (ngircd répond `461`, 2.3).

Réponses numériques des commandes du sujet (RFC 2812 §5, sauf mention) :

| Numéro | Nom | Quand (exemple réel ngircd) |
|---|---|---|
| `001`-`004` | `RPL_WELCOME`… `RPL_MYINFO` | Enregistrement réussi ; « The server sends Replies 001 to 004 to a user upon successful registration. » |
| `324` / `329` | `RPL_CHANNELMODEIS` / `RPL_CREATIONTIME` (Modern IRC, pas dans RFC 2812) | Réponse à `MODE #canal` : `324 bob #banc +t` |
| `331` / `332` | `RPL_NOTOPIC` / `RPL_TOPIC` | `TOPIC #banc` : `331 alice #banc :No topic is set` |
| `341` | `RPL_INVITING` | `INVITE` accepté |
| `353` / `366` | `RPL_NAMREPLY` / `RPL_ENDOFNAMES` | Après un `JOIN` : `353 bob = #banc :bob @alice`, `366 … :End of NAMES list` |
| `401` / `403` / `404` | `ERR_NOSUCHNICK` / `ERR_NOSUCHCHANNEL` / `ERR_CANNOTSENDTOCHAN` | Cible inconnue, canal inconnu, canal `+n` |
| `411` / `412` | `ERR_NORECIPIENT` / `ERR_NOTEXTTOSEND` | `PRIVMSG` sans cible ou sans texte |
| `421` | `ERR_UNKNOWNCOMMAND` | Commande inconnue (après l'enregistrement) |
| `431` / `432` / `433` | `ERR_NONICKNAMEGIVEN` / `ERR_ERRONEUSNICKNAME` / `ERR_NICKNAMEINUSE` | `NICK` |
| `441` / `442` / `443` | `ERR_USERNOTINCHANNEL` / `ERR_NOTONCHANNEL` / `ERR_USERONCHANNEL` | `KICK` d'un absent, commande sur un canal dont on n'est pas membre, `INVITE` d'un membre |
| `451` | `ERR_NOTREGISTERED` | Commande avant l'enregistrement |
| `461` / `462` / `464` | `ERR_NEEDMOREPARAMS` / `ERR_ALREADYREGISTRED` / `ERR_PASSWDMISMATCH` | Paramètre manquant, deuxième `USER`, mauvais `PASS` |
| `471` / `472` / `473` / `475` | `ERR_CHANNELISFULL` / `ERR_UNKNOWNMODE` / `ERR_INVITEONLYCHAN` / `ERR_BADCHANNELKEY` | `+l`, mode inconnu, `+i`, `+k` |
| `482` | `ERR_CHANOPRIVSNEEDED` | Commande d'opérateur par un membre ordinaire |
| `417` | `ERR_INPUTTOOLONG` (Modern IRC) | Ligne trop longue (ngircd ferme au lieu de répondre) |

**Man pages / RFC** : RFC 2812 §2.3 et §2.3.1 (à lire en entier, une page et demie), §2.4, §5 ; `nc(1)` (`-C`).

**Expériences**
1. `crlf` : `od -c` de ce que reçoit `nc -l` avec et sans `-C`. [testé]
2. `ref-entree` : `PASS`, `NICK`, `USER`, `QUIT` en une fois à ngircd ; repérer dans chaque ligne le préfixe, la commande, le destinataire, le paramètre final. [réf]
3. `ref-long` : 510 puis 511 octets avant `\r\n`. Prédire. [réf]
4. `ref-erreurs` : `ping :minuscules`, ligne vide, ligne d'espaces. [réf]

**Atelier interactif** : « Le découpeur ». Une ligne IRC réelle (issue des sorties du banc) affichée octet par octet ; l'étudiant colore le préfixe, la commande, chaque paramètre et le paramètre final ; l'atelier compare avec la grammaire de la RFC. Il ne propose **aucun** algorithme de découpage. À défaut, l'expérience 2 sur papier.

**Quiz**
1. *Longueur maximale d'un message, `\r\n` compris ?* **512.**
2. *Dans `:alice!~alice@127.0.0.1 PRIVMSG #banc :salut tout le monde`, combien de paramètres ?* **Deux** : `#banc` et `salut tout le monde`.
3. *Un client doit-il mettre un préfixe ?* **Non** (« SHOULD NOT »).
4. *Que fait la RFC d'une ligne vide ?* Elle est **ignorée**.

**Défi modification en soutenance** : « Fais accepter au serveur des commandes en minuscules » (s'il ne le fait pas) ou « Fais répondre `417` au lieu de couper une ligne trop longue ».

**Ressources** : R4, R3 §2.3, R6, R10.

---

### Concept 6 : Messages en morceaux et tampons par client

**À comprendre**
1. TCP ne garde pas les frontières : un `recv` peut contenir **un morceau** de commande, **une** commande, ou **plusieurs** commandes et le début de la suivante [testé, `morceaux:ctrld`, `morceaux:deux`, `morceaux:petit` ; RFC 2812 §2.3.1].
2. Le test du sujet : avec `nc -C` dans un terminal, `com`, Ctrl-D, `man`, Ctrl-D, `d`, Entrée : le serveur reçoit `com`, puis `man`, puis `d\r\n` (parfois `d` et `\r\n` séparés) [testé]. Ctrl-D sur une ligne non vide fait rendre au terminal ce qui est tapé, sans `\n` (carte get_next_line, concept 2) [déduit]. ngircd reçoit `NI^DCK ali^Dce` et enregistre bien `alice` [réf, `ref-ctrld`]. ngircd répond à une commande inconnue par `451` avant l'enregistrement et `421` après [réf] : c'est ce que recevrait `command` une fois reconstruit [déduit].
3. Les morceaux d'un client ne doivent pas se mélanger à ceux d'un autre, ni bloquer les autres (« With a partial command sent, ensure that other connections still run fine ») [fiche]. La RFC 1459 §8.2 décrit le principe : « each connection is given its own private 'input buffer' » [RFC]. **Comment** ce tampon est rempli, découpé et vidé : question de la page, pas de réponse.
4. Dans l'autre sens aussi : `send` peut accepter **moins** que demandé (au banc : un `send` de 1000 octets accepté pour 400) puis refuser (`EAGAIN`) quand le client ne lit plus [testé, `plein` ; man send(2)]. Ce qui n'est pas parti doit attendre que `poll` annonce `POLLOUT` [déduit ; RFC 1459 §8.3 « Message delivery »].
5. Sur le loopback, le noyau absorbe environ **2,6 Mo** pour un client stoppé avant de refuser [testé, `plein`] : le test `^Z` de la fiche ne met le serveur à l'épreuve que si l'inondation dépasse ces tampons [déduit].
6. Un serveur réel ne garde pas tout : ngircd coupe un client dont la file d'attente dépasse **32 768 octets** (« Write buffer space exhausted ») [réf, `ref-inonde`]. La fiche attend que « all stored commands should be processed normally » à la reprise [fiche] : jusqu'où garder, et que faire au-delà, est un **choix** à défendre (§5.B.5).
7. Questions que la page pose et **ne résout pas** : *où vivent les octets reçus d'un client tant qu'ils ne forment pas une ligne complète ? que se passe-t-il si un client envoie 1 Mo sans `\r\n` ? un `recv` contient trois commandes dont la deuxième déconnecte le client : que devient la troisième ?* (RFC 1459 §8.2 : « care should be taken in case one happens to cause the client to be 'removed' »).

**Man pages / RFC** : `recv(2)` (« The receive calls normally return any data available, up to the requested amount »), `send(2)` (« When the message does not fit into the send buffer of the socket… »), RFC 1459 §8.2 et §8.3.

**Expériences**
1. `morceaux:ctrld` : prédire le nombre de `recv` avant de lancer ; relancer plusieurs fois : la fin varie (`d` + `\r\n` ou `d\r\n`), le début non. [testé]
2. Le même test **sans** terminal : `printf 'com\004man\004d\r\n' | nc -N 127.0.0.1 6667` vers `morceaux.py` (`\r\n` explicite, sans `-C` : `nc -C` écrit `\r\n` à part, d'où parfois 9 puis 2 octets) : un seul `recv` de 11 octets, `\x04` compris (`morceaux:sanspty`). Pourquoi ? [testé]
3. `morceaux:deux` et `morceaux:petit` : deux commandes dans un `recv` ; une commande coupée en trois par un `recv(8)`. [testé]
4. `plein` : combien d'octets avant le premier refus ? Le chiffre change avec la machine ; la présence d'un `send` partiel aussi [testé : 2 651 blocs + 400 octets]. Le jouet appelle `send` en boucle **sans `poll`** : interdit dans le projet, utile pour voir.
5. `ref-inonde` : le journal de ngircd quand un membre d'un canal ne lit plus. [réf]

**Atelier interactif** : « Le tapis roulant » (repris de get_next_line). Les octets de plusieurs clients arrivent par paquets de tailles aléatoires ; l'étudiant voit chaque paquet tomber dans **le** bac du bon client et dit, à chaque arrivée, « une commande est complète » ou « j'attends ». L'atelier ne montre pas comment découper. Version sortie : un client stoppé, un compteur d'octets en attente qui monte. À défaut, les expériences 1 à 3.

**Quiz**
1. *Un `recv` peut-il rendre deux commandes ?* **Oui.**
2. *Un `recv` peut-il rendre la moitié d'une commande ?* **Oui.**
3. *`send(fd, buf, 1000, 0)` sur un socket non bloquant rend 400. Erreur ?* **Non** : 400 octets sont partis, 600 restent à envoyer.
4. *Sans terminal, `printf 'com\004man\004d\r\n' | nc` envoie-t-il la commande en trois morceaux ?* **Non** : `\004` n'est qu'un octet.

**Défi modification en soutenance** : « Limite à 512 octets ce qu'un client peut accumuler sans `\r\n` : au-delà, envoie-lui une erreur et vide son tampon » ou « Affiche, pour chaque client, combien d'octets attendent d'être envoyés ».

**Ressources** : R3 §8.2-8.3, R4 §2.3.1, R9 (`recv.2`, `send.2`), R15 (get_next_line : même problème avec `read`).

---

### Concept 7 : Enregistrement : `PASS`, `NICK`, `USER`, puis `001`

**À comprendre**
1. Un client devient « registered » après `NICK` **et** `USER` ; `PASS`, s'il est exigé, doit venir avant (« it MUST precede the latter of the NICK/USER combination ») ; ordre recommandé : `PASS`, `NICK`, `USER` [RFC 2812 §3.1, §3.1.1]. Ici le mot de passe est **obligatoire** : c'est l'argument `password` de `ircserv` [sujet].
2. Le serveur annonce la réussite par `001 RPL_WELCOME` (« Welcome to the Internet Relay Network <nick>!<user>@<host> ») puis `002` à `004` [RFC 2812 §5.1]. ngircd envoie aussi `005`, `251` à `266`, le MOTD [réf, `ref-entree`].
3. **Pour le client, c'est `001` qui compte** : irssi, après un `001` seul (sans `002` à `005` ni MOTD), se considère connecté et envoie aussitôt `MODE alice +i` [réf, `irssi-001`]. Ce que le client fait du reste (`005`, MOTD) n'a pas été testé [à vérifier].
4. Erreurs prévues par la RFC : `461` (paramètre manquant), `462` (`USER` ou `PASS` une deuxième fois), `464` (mot de passe faux), `431`/`432`/`433` (pseudo absent, invalide, pris), `451` (commande avant l'enregistrement) [RFC 2812 §3.1, §5.2]. ngircd, lui, répond à un mauvais `PASS` (ou à son absence) par `ERROR :Access denied: Bad password?` et ferme, **sans `464`**, au moment où l'enregistrement se termine [réf]. Autres écarts de ngircd 26.1 [réf, page `enregistrement`] : `PASS` après `NICK` → `462`, alors que le §3.1 le permet ; second `PASS` → `462`, alors que la RFC 1459 §4.1.1 garde « only the last one sent » ; `NICK` sans paramètre → `461` au lieu de `431` ; texte de `003` « This server has been started … » au lieu de « was created ». `PING` avant l'enregistrement reçoit `451` : **pas** un écart, `451` n'est dans la liste d'aucune commande et sa définition générale (§5.2) s'applique ; la RFC demande pour `PING` un `PONG` « as soon as possible » (§3.7.2).
5. Un pseudo refusé ne ferme pas la connexion : `NICK alice` (pris) → `433`, `NICK x2` → enregistré [réf, `ref-erreurs`].
6. `USER` a deux formes dans la nature : `USER root root 127.0.0.1 :root` (irssi, forme RFC 1459) et `USER bob 0 * :Bob` (WeeChat, forme RFC 2812) [réf ; RFC 1459 §4.1.3, RFC 2812 §3.1.3]. Le nom réel, après `:`, peut contenir des espaces.
7. Questions que la page pose et **ne résout pas** : *que doit savoir le serveur d'un client entre sa connexion et son `001` ? que répondre à `NICK` après l'enregistrement ? que faire d'un client qui ne s'enregistre jamais ?*

**Man pages / RFC** : RFC 2812 §3.1.1 à §3.1.3, §5.1 (001 à 004), §5.2 (erreurs listées ci-dessus) ; IRCv3 CAP (R7) pour la première ligne des clients.

**Expériences**
1. `ref-entree` : enregistrement réussi ; mauvais `PASS` ; pas de `PASS` ; `JOIN` avant l'enregistrement (`451`) ; `\n` sans `\r`. [réf]
2. `ref-erreurs` (première partie) : `433`, `432` deux fois, puis `001` pour `x2`. [réf]
3. `irssi-001` : un faux serveur (`ecoute.py`) qui ne répond **que** `001` après `USER` : irssi envoie `MODE alice +i`. Et si on ne répond rien du tout (`client-irssi`) ? irssi attend. [réf]

**Atelier interactif** : « Le portier ». Un client arrive ; l'étudiant fait envoyer des lignes (`PASS`, `NICK`, `USER`, `JOIN`, dans l'ordre qu'il veut, justes ou fausses) et prédit la réponse de ngircd ; l'atelier affiche la vraie réponse enregistrée au banc. À défaut, l'expérience 1 en étapes « prédis puis teste ».

**Quiz**
1. *Quelle réponse marque la fin réussie de l'enregistrement ?* **`001`.**
2. *Le client envoie `JOIN #a` avant `USER`. Numéro prévu par la RFC ?* **`451`.**
3. *`NICK` déjà pris : la connexion est-elle fermée ?* **Non** (`433`, le client réessaie).
4. *ngircd envoie-t-il `464` pour un mauvais mot de passe ?* **Non** : `ERROR` puis fermeture.

**Défi modification en soutenance** : « Refuse les pseudos de plus de 9 caractères avec `432` » ou « Après 3 mauvais `PASS`, ferme la connexion ».

**Ressources** : R4 §3.1, §5 ; R3 §4.1 ; R7 ; R14.

---

### Concept 8 : Canaux : `JOIN`, `PART`, `PRIVMSG`, `TOPIC`

**À comprendre**
1. Un canal naît quand le premier client y entre et disparaît quand le dernier part ; le créateur en devient opérateur (`@` dans `353`) [RFC 2811 §3.1, §2.4.1 ; réf].
2. `JOIN #banc` : le serveur renvoie le `JOIN` à l'arrivant **et** aux membres, puis à l'arrivant `353` (la liste, opérateurs préfixés `@`) et `366` ; `332` s'il y a un sujet [RFC 2812 §3.2.1 ; réf, `ref-canal`].
3. `PRIVMSG #banc :texte` est transmis à **tous les autres** membres, **pas** à l'auteur [sujet : « forwarded to every other client » ; réf]. `PRIVMSG bob :texte` ne va qu'à bob ; plusieurs cibles séparées par des virgules sont permises par la RFC [RFC 2812 §3.3.1 ; réf].
4. Envoyer à un canal **sans** en être membre : ngircd l'accepte tant que le canal n'a pas `+n`, refuse ensuite (`404`) [réf]. Le sujet ne demande pas `+n` (§5.B.7).
5. `TOPIC #banc` lit le sujet (`331`/`332`) ; `TOPIC #banc :texte` le change et le diffuse à tous les membres, auteur compris ; sous `+t`, réservé aux opérateurs (concept 9) [RFC 2812 §3.2.4 ; réf].
6. `PART #banc :motif` : diffusé à tous, auteur compris [réf]. `QUIT` : chaque membre des canaux communs reçoit `:bob!… QUIT :motif` [réf].
7. Question que la page pose et **ne résout pas** : *à qui envoyer quoi* : pour chaque commande (`JOIN`, `PRIVMSG`, `TOPIC`, `PART`, `QUIT`, `KICK`), qui reçoit la ligne, auteur compris ou non ? L'étudiant remplit le tableau à partir des sorties de ngircd, puis décide pour son serveur.

**Man pages / RFC** : RFC 2812 §3.2.1, §3.2.2, §3.2.4, §3.3.1 ; RFC 2811 §2.4.1, §3.1.

**Expériences**
1. `ref-canal` : alice crée `#banc`, bob entre : prédire ce que reçoit **chacun**. [réf]
2. `ref-canal` (suite) : bob écrit au canal, alice écrit à bob, bob change le sujet, bob part, bob écrit de l'extérieur, alice pose `+n`, bob réessaie (`404`). [réf]
3. `ref-erreurs` : `JOIN` sans paramètre (`461`), `JOIN sansdiese` (`403`), `JOIN #a,#b`, `JOIN 0`. [réf]

**Atelier interactif** : « Qui reçoit quoi ? ». Trois clients, un canal ; l'étudiant choisit une commande et coche, pour chaque client, s'il reçoit la ligne ; l'atelier compare avec les sorties de ngircd du banc. Ne montre aucune structure de données. À défaut, le tableau de la question 7 à remplir.

**Quiz**
1. *bob envoie `PRIVMSG #banc :salut`. bob reçoit-il sa ligne ?* **Non.**
2. *alice crée `#banc`. Comment le voit-on dans `353` ?* **`@alice`.**
3. *`TOPIC #banc :x` réussi : qui reçoit la ligne `TOPIC` ?* **Tous les membres**, auteur compris (ngircd).
4. *Le sujet exige-t-il qu'un non-membre ne puisse pas écrire au canal ?* **Non** (mode `n`, hors sujet).

**Défi modification en soutenance** : « Fais renvoyer à l'auteur sa propre ligne `PRIVMSG` de canal » ou « Ajoute la commande `NAMES #canal` ».

**Ressources** : R4 §3.2, §3.3 ; R5 ; R14.

---

### Concept 9 : Opérateurs et modes : `KICK`, `INVITE`, `MODE` i/t/k/o/l

**À comprendre**
1. Un opérateur de canal (« chanop ») « owns » le canal ; il est marqué `@` [RFC 2811 §2.4.1]. Le sujet demande « operators and regular users » et cinq commandes ou modes [sujet].
2. Membre ordinaire qui tente `MODE +i`, `KICK`, ou `TOPIC` sous `+t` : `482` [réf, `ref-modes` ; RFC 2812 §5.2]. C'est le premier test de la fiche (« a regular user does not have privileges ») [fiche].
3. Les modes [RFC 2811 §4.2 ; réf] :
   - `i` : `JOIN` refusé (`473`) sauf invitation (`INVITE`, puis `JOIN` accepté) ;
   - `t` : `TOPIC` réservé aux opérateurs (`482` sinon) ;
   - `k <clé>` : `JOIN #c` et `JOIN #c mauvaise` → `475` ; `JOIN #c cle` passe ; ngircd diffuse `-k` sous la forme `MODE #banc -k *` ;
   - `o <pseudo>` : donne ou retire `@` ; le nouvel opérateur peut `KICK` ;
   - `l <n>` : au-delà de `n` membres, `JOIN` → `471`.
4. `k`, `l` (en `+`) et `o` prennent un **paramètre** ; `MODE #c +itkl cle 5` applique quatre modes et deux paramètres dans l'ordre [réf]. Sans le paramètre attendu, la RFC prévoit `461` ; ngircd ne répond rien [RFC 2812 §3.2.3 ; réf].
5. Le serveur diffuse aux membres ce qui a **changé** : `MODE #c -l+t-i` avec `+t` déjà posé → `-l-i` [réf]. `MODE #c` (sans modes) répond `324` (et `329` chez ngircd) [réf].
6. **`INVITE`** : selon la RFC, tout **membre** peut inviter si le canal n'est pas `+i` ; seul un opérateur le peut sous `+i` [RFC 2812 §3.2.7]. ngircd suit la RFC (bob, ordinaire, invite carol sans `+i` : `341`) [réf]. Le sujet range `INVITE` parmi les commandes d'opérateur [sujet] : écart à trancher (§5.B.8).
7. `KICK #c bob :motif` : diffusé à tous, bob compris ; `441` si bob n'est pas dans le canal, `403` si le canal n'existe pas [réf ; RFC 2812 §3.2.8].
8. Questions que la page pose et **ne résout pas** : *que garder pour chaque canal afin de répondre à ces commandes ? un opérateur se retire `-o` alors qu'il est seul opérateur : que se passe-t-il ? le dernier opérateur part : le canal reste-t-il sans opérateur ?* (le sujet ne dit rien ; RFC 2811 §4.2.7 et §5.2.5 décrivent un mécanisme de « reop » propre aux canaux `!`, hors sujet).

**Man pages / RFC** : RFC 2811 §2.4, §4.2.2, §4.2.8, §4.2.9, §4.2.10 ; RFC 2812 §3.2.3, §3.2.7, §3.2.8.

**Expériences**
1. `ref-modes` en entier, étape par étape : prédire, pour chaque ligne envoyée, la réponse **et** qui la reçoit. [réf]
2. `ref-erreurs` (partie MODE et KICK) : paramètres manquants, mode inconnu `+y` (`472`), plusieurs modes, `441`, `443`, `401`. [réf]
3. Avec son client de référence et `nc` en même temps (comme la fiche) : un utilisateur ordinaire sous `nc`, un opérateur sous irssi. [à faire par l'étudiant]

**Atelier interactif** : « Le tableau de bord du canal ». Cinq interrupteurs `i`, `t`, `k`, `o`, `l` ; trois personnages (opérateur, membre, extérieur) ; chaque action d'un personnage (`JOIN`, `TOPIC`, `KICK`, `INVITE`) donne la réponse numérique attendue et dit qui reçoit quoi. L'atelier ne montre aucune structure de données ni aucun code. À défaut, l'expérience 1 en étapes.

**Quiz**
1. *Canal `+k cle`. `JOIN #c` sans clé ?* **`475`.**
2. *Canal `+l 2` avec deux membres. Un troisième entre ?* **Non**, `471`.
3. *Selon la RFC, un membre ordinaire peut-il `INVITE` sur un canal sans `+i` ?* **Oui.**
4. *`MODE #c +k` sans clé : que prévoit la RFC ?* **`461`** (ngircd ne répond rien).

**Défi modification en soutenance** : « Ajoute le mode `n` (pas de message de l'extérieur) » ou « Quand le dernier opérateur part, donne `@` au plus ancien membre ».

**Ressources** : R5, R4 §3.2, R14.

---

### Concept 10 : Le client de référence, et le bonus (fichier, bot)

**À comprendre**
1. Le correcteur se sert du client que l'équipe a choisi [sujet ; fiche]. Il faut savoir **ce qu'il envoie**, octet par octet. Capturé au banc avec un faux serveur qui n'écoute qu'une connexion [réf] :
   - irssi 1.2.3 : `CAP LS`, `PASS secret`, `NICK alice`, `USER root root 127.0.0.1 :root` ; après `001` : `MODE alice +i` ; après un `JOIN` réussi : `MODE #banc` (configuration avec `autojoin`) ;
   - WeeChat 3.5 : `PASS secret`, `CAP LS 302`, `NICK bob`, `USER bob 0 * :Bob`.
2. `CAP` vient d'IRCv3, hors sujet. La spec IRCv3 ne parle ni d'« ignorer » `CAP` ni de `421` ; elle dit seulement, d'un serveur sans négociation : « registration will complete immediately, indicating that the server doesn't support capability negotiation » [RFC, R7]. Ce que répond un serveur qui ne connaît pas `CAP` (rien, `421`…) est donc un choix [déduit]. ngircd 26.1 répond à `CAP LS` par `CAP * LS :multi-prefix` et suspend l'enregistrement jusqu'à `CAP END` [réf, page `client-de-reference-et-bonus`, `cap-end`]. irssi termine bien son enregistrement à la réception de `001` sans aucune réponse à `CAP` [réf, `irssi-001`]. Pour WeeChat, ce n'est **pas** démontré au banc [à vérifier].
3. `MODE alice +i` est un mode **utilisateur** (pas de canal) ; `MODE #banc` est une **demande** de modes de canal (réponse `324`) [RFC 2812 §3.1.5, §3.2.3]. Le serveur doit au moins ne pas s'y perdre ; quoi répondre est un choix [déduit].
4. Les clients envoient aussi `PING` (irssi l'a fait dans les 3 s suivant `001` lors de l'exploration, sans garantie de délai) ; sans `PONG`, un client peut finir par se déconnecter [réf ; à vérifier : délai d'irssi].
5. Voir son propre trafic : irssi `/rawlog open fichier` [R12], WeeChat tampon `irc_raw` [R13], ou un `nc -l` à la place du serveur (comme au banc).
6. **Bonus « file transfer »** : irssi `/dcc send bob fichier` envoie au **serveur** `PRIVMSG bob :\x01DCC SEND fichier.txt 2130706433 <port> 23\x01` (le `23` final, la taille, est un ajout d'irssi au format de Modern IRC) et **écoute lui-même** sur `0.0.0.0:<port>` ; bob se connecte directement à alice : le fichier ne passe pas par le serveur [réf, `dcc` ; RFC, Modern IRC DCC]. `2130706433` est `127.0.0.1` écrit comme un entier (ordre réseau) [RFC ; testé].
7. Conséquence [déduit] : côté serveur, « handle file transfer » revient surtout à relayer un `PRIVMSG` sans abîmer l'octet `\x01` ni le texte ; la fiche vérifie « File transfer works with the reference IRC client » [fiche]. Ce que l'équipe montre en plus est un choix (§5.B.9).
8. **Bonus « a bot »** : le sujet ne dit pas si c'est un programme à part (un **client** qui se connecte comme un autre) ou une partie du serveur [sujet]. Les deux se défendent ; « You must not develop an IRC client » [sujet] vise le rendu principal, pas forcément un bot de bonus [déduit ; §5.B.9].

**Man pages / RFC** : IRCv3 CAP (R7) ; Modern IRC « DCC » et « CTCP » (R8) ; `/help rawlog` et `/help dcc` d'irssi (R12).

**Expériences**
1. `client-irssi` et `client-weechat` : ce qu'envoient deux clients réels à un serveur qui ne répond rien. Comparer l'ordre. [réf]
2. `irssi-001` : on répond `001` et seulement `001`. Que fait irssi ? [réf]
3. `irssi-join` : on répond au `JOIN` (`JOIN`, `353`, `366`) : irssi demande `MODE #banc`, puis `WHO #banc` (vu sur ngircd ; la page montre le journal brut d'irssi sur ngircd à la place de ce scénario). [réf]
4. `dcc` : `/dcc send` d'irssi vers bob sur ngircd ; le `PRIVMSG` tel que bob le reçoit, et qui écoute (`ss -ltnp`). [réf]
5. Chez soi : brancher son client de référence sur son serveur avec `/rawlog` ouvert. [à faire par l'étudiant]

**Atelier interactif** : « Ce que dit ton client ». Une capture réelle (irssi ou WeeChat) défile ligne par ligne ; pour chaque ligne, l'étudiant dit si le sujet l'exige, si la RFC la décrit, et ce qu'il compte répondre. Pour le DCC, un schéma à trois (alice, serveur, bob) où l'étudiant trace le chemin du `PRIVMSG` puis celui du fichier. À défaut, les expériences 1 et 4.

**Quiz**
1. *Première ligne envoyée par irssi 1.2.3 ?* **`CAP LS`.**
2. *irssi a-t-il besoin d'une réponse à `CAP` pour s'enregistrer ?* **Non** : `001` suffit.
3. *Le fichier d'un `DCC SEND` passe-t-il par le serveur IRC ?* **Non.**
4. *`2130706433` ?* **`127.0.0.1`.**

**Défi modification en soutenance** : « Fais répondre au serveur `421` à toute commande inconnue en recopiant le nom de la commande » ou (bonus) « Fais dire bonjour au bot à chaque nouveau membre d'un canal ».

**Ressources** : R7, R8, R12, R13, R14.

---

## 5. Incertitudes et décisions

### 5.A Incertitudes factuelles

1. **Feuille de correction** : copie non datée, transcription seule (la capture citée par le README est absente). La fiche actuelle de l'intra peut avoir ajouté la modification en soutenance et le contrôle du README. **À vérifier sur l'intra**, ainsi que le contenu de `bircd.tar.gz` joint aujourd'hui.
2. **Noyau** : tout le comportement des sockets vient du noyau de la VM Docker Desktop (`6.12.69-linuxkit`). Le cluster (Linux, version inconnue) peut différer sur les tailles de tampons (`plein` : 2 651 400 octets), la durée de `TIME_WAIT` et la règle `SO_REUSEADDR` en `TIME_WAIT` [à vérifier]. Les pages donnent ces nombres comme ordres de grandeur.
3. **Ports privilégiés** : non testables au banc (`ip_unprivileged_port_start` = 0 dans le conteneur). L'échec de `bind` sur un port < 1024 au cluster vient du man, pas d'un test [à vérifier].
4. **WeeChat** : après un `001`, WeeChat n'a rien envoyé pendant les 3 s observées (exploration) ; on ne sait pas comment il réagit à un serveur sans `CAP` ni à un `005` absent. Ne rien affirmer sur WeeChat au-delà de ses quatre premières lignes.
5. **irssi** : le `PING` d'irssi après `001` a été vu deux fois en exploration (moins de 3 s), puis retiré du scénario `irssi-001` parce que son délai n'est pas garanti. La capture `USER root root 127.0.0.1 :root` reflète le compte `root` du conteneur ; avec un fichier de configuration (`irssi-join`), `USER alice alice 127.0.0.1 :Alice`.
6. **HexChat** : non testé (graphique). Le client le plus choisi à 42 n'est pas connu (irssi, d'après l'usage courant) [à vérifier auprès de l'auteur].
7. **macOS** : un seul résultat (`accept` hérite de `O_NONBLOCK` sur macOS 26.3.1), obtenu avec `herite.py` (Python 3.9.6 de l'hôte) et, avant, avec un programme C++98 équivalent non publié (§5.C). `MSG_NOSIGNAL` sur macOS non vérifié.
8. **ngircd n'est pas « la » référence** (relevés complétés pendant la rédaction, 5.D). **Écarts avec les RFC** : pas de `464` ; silence sur `MODE +k`, `+l`, `+o` sans paramètre ; `461` sur `PRIVMSG bob un mot` ; `QUIT :"bye"` entre guillemets ; `341` en `<nick> <channel>` (RFC 2812 : `<channel> <nick>`) ; `PASS` après `NICK`, et second `PASS`, refusés par `462` ; `NICK` sans paramètre → `461` au lieu de `431` ; préfixe d'un autre client → `ERROR :Invalid prefix` (RFC 1459 §2.3 : ignorer « silently ») ; ligne trop longue : fermeture au lieu de `417` (Modern IRC) ; `MODE #c +kkkk a b c d` accepté et diffusé, au-delà des trois changements à paramètre du §3.2.3. **Écarts de texte** : `003` (« has been started »), `433` (« already in use »), `442` (« You are not on that channel », RFC « You're not on that channel »), `451`, `401`, `461`. **Pas des écarts** (la RFC ne fixe rien, ou la définition générale du §5.2 s'applique, les listes de réponses n'étant pas exhaustives) : canal créé sans `+n` (rien ne fixe les modes de naissance d'un canal) ; `451` sur `PING` avant l'enregistrement ; `403` sur `TOPIC #nulle` (hors de la liste du §3.2.4, conforme au sens général de `403`) ; `401` sur `MODE #c +o personne` (la liste du §3.2.3 a `441`) ; pas de `467` sur `+k autre` d'un canal à clé (le §3.2.3 liste `467` sans dire quand l'envoyer) ; `-k *` diffusé, clé masquée ; `324` vu de dehors sans la clé ; aucun écho au `PRIVMSG` de canal (5.A.9). **Propre à ngircd, hors RFC 2812** : `333` et `329` ; au `QUIT`, un `NOTICE … :Connection statistics: …` au partant avant `ERROR` (c'est aussi la ligne `NOTICE` de la fin d'enregistrement de la page `vue-ensemble`, qui répond au `QUIT` de la commande) ; `PART` sans motif diffusé `PART #c :` (vide), alors que `JOIN 0` met le pseudo en motif ; `TOPIC #c` refusé en lecture à un non-membre (`442`) ; un client qui partage deux canaux avec le partant reçoit **une** ligne `NICK` et **une** ligne `QUIT`. Un autre serveur (InspIRCd, Solanum, UnrealIRCd) répondrait autrement sur ces points [à vérifier si une page compare].
9. **Inondation et écho (tranché au bouclage)** : ngircd 26.1 ne renvoie pas à l'auteur son `PRIVMSG` de canal [réf, `ref-canal` ; page `canaux-et-messages`, `qui-recoit`], comme le veulent le sujet (« every other client ») et la RFC 1459 §3.2.2 (« Any channel with 1 client in it. Messages to the channel go to the server and then nowhere else. »). La copie vue dans `ref-inonde` est une anomalie de l'inondation, pas un écho : rejouée avec la commande `ngircd-inonde` de la page `messages-partiels-et-tampons`, bob reçoit **une seule** copie de ses 10 000 messages, toujours juste après le `QUIT` d'alice, au moment où ngircd la coupe (3 passages sur 3) [réf]. Cause probable : alice retirée du canal au milieu d'une diffusion [déduit ; code de ngircd non lu]. Aucune page ne montre cette copie (la sortie de `ngircd-inonde` ne garde que `QUIT`, `PONG` et le journal) et aucune ne contredit la règle « pas d'écho ».
10. **ngircd et la ligne trop longue** : une première exploration avec une ligne de 600 octets suivie d'un `QUIT` a vu `nc` rester bloqué jusqu'au `timeout` ; un second passage a bien reçu `ERROR :Request too long`. Probable fermeture par réinitialisation (données non lues) qui fait perdre la fin de la réponse [déduit ; à vérifier]. Le scénario retenu (`ref-long`, 510/511) a donné la même sortie à chaque passage.
11. **Man pages** : lues sur manpages.ubuntu.com (jammy, man-pages 5.10, `nc_openbsd(1)` de netcat-openbsd 1.218), pas dans l'image (elle n'installe pas les pages). Même version que le banc.
12. **RFC 2812 §2.3** (et non §2.3.1) : le texte imprime « (':', 0x3b) » ; erratum 384 publié (`0x3a`, « Verified »). La RFC 1459 §2.3 a la même coquille.
13. **irctest** : non lancé ; ce qu'il donnerait sur un ft_irc n'est pas connu.

### 5.B Décisions à faire valider par l'auteur

Propositions écrites avec la carte ; ce qui a été tranché ensuite est en 5.D.

1. **Pages communes avec webserv** : `sockets-tcp`, `non-bloquant-et-poll` et la plus grande part de `deconnexions-et-sigpipe` n'ont rien d'IRC. Proposition : les écrire **une fois** (dans le projet qui passe en premier) et les relier aux deux projets par le registre, comme les alias de projets. À arbitrer avec la carte webserv (même image ou deux images ; mêmes jouets).
2. **Montrer les réponses d'un vrai serveur (ngircd)** : je propose de le faire (c'est l'« official IRC server » du sujet, comme `getline` était l'original de get_next_line), en étiquetant chaque sortie « ngircd 26.1 » et en signalant ses écarts avec la RFC. Risque : que des étudiants recopient les textes de ngircd. Ce sont des chaînes de protocole, pas du code ; elles sont aussi dans la RFC. À valider.
3. **Beej** : garder les chapitres 1 à 6 comme ressource (R11) **sans** lien vers le chapitre 7, qui contient `pollserver.c` (la boucle du projet) ? Ou l'écarter entièrement ? Je propose de le garder avec un avertissement, le guide étant la référence la plus citée.
4. **`\n` sans `\r`** : la page `protocole-irc` présente « accepter `\n` seul » comme un choix (ngircd et l'usage l'acceptent, `nc` sans `-C` l'envoie) et ne recommande rien. À valider.
5. **Client stoppé (`^Z`) et mémoire** : la fiche attend que les messages soient remis à la reprise ; ngircd coupe au-delà de 32 Ko. Je propose de présenter les deux et de laisser l'étudiant choisir et défendre (garder tout, garder jusqu'à une limite puis couper), en rappelant « should not crash … even when it runs out of memory ».
6. **Mauvais mot de passe** : RFC (`464`, sans dire s'il faut fermer) contre ngircd (`ERROR` et fermeture, sans `464`). Présenter les deux, ne pas trancher.
7. **Mode `n`** : hors sujet. La page canaux le montre (pour expliquer pourquoi un non-membre peut écrire chez ngircd) sans le recommander. Ou ne pas en parler du tout ?
8. **`INVITE` par un membre ordinaire** : la RFC et ngircd l'autorisent hors `+i` ; le sujet le range parmi les commandes d'opérateur. Je propose de dire les deux et de conseiller à l'étudiant de **justifier** son choix devant la fiche (« check that a regular user does not have privileges to do channel operator actions »). À trancher : faut-il recommander « opérateur seulement » pour rester du côté du sujet ?
9. **Bonus** : DCC présenté comme « le serveur relaie, les clients transfèrent » ; bot présenté comme un choix (client séparé ou interne). Pas de recommandation. À valider.
10. **Découpage** : 10 pages. Variante possible : une page « Bonus » à part, et `client-de-reference` fusionné dans `enregistrement`. Je garde le client de référence à part parce que la fiche le teste à chaque bloc.
11. **Scénarios irssi dans les pages** : irssi tourne dans un pseudo-terminal (`script`) et coûte environ 1 s ; les pages qui le lancent ont besoin du paquet `irssi` (et de `weechat-headless` pour une seule expérience). Si l'image doit maigrir, WeeChat peut sortir (une ligne de tableau perdue).
12. **`attendre`, `plein`, `sigpipe` font ce que le sujet note 0** (`recv` sans `poll`, boucle de `send` sans `poll`, lecture de `errno` après `recv`/`send`). Ce sont des expériences d'observation ; chaque page qui les cite doit le dire en clair dans le texte (pas seulement en commentaire du code). À valider.
13. **Lignes exactes du projet dans les jouets** : `lier.cpp` contient `setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, …)` et `sigpipe.cpp` `signal(SIGPIPE, SIG_IGN)`, c'est-à-dire des lignes qui iront telles quelles dans `ircserv`. La carte get_next_line (§5.B.4) avait refusé d'écrire la ligne `#ifndef BUFFER_SIZE`. Ici je les ai gardées (une ligne isolée, documentée dans les man pages, sans la séquence autour), mais c'est le même cas : garder, ou ne montrer que le résultat et renvoyer au man ?
14. **Le petit client de test Python** (`irc.py`) : il ne découpe rien lui-même (`socket.makefile().readline()` de la bibliothèque standard fait le travail) et attend un `PONG` pour savoir quand s'arrêter. Il est utile tel quel aux étudiants pour tester leur serveur (le sujet encourage « test programs »). À valider : faut-il le donner dans une page, ou seulement s'en servir pour produire les sorties ?

### 5.C Règle anti-corrigé (propre à ft_irc)

1. **Jamais dans une page** : une boucle de serveur (`poll` + `accept` + `recv` + `send` enchaînés), un parser de message IRC, une classe ou une interface du projet (`Server`, `Client`, `User`, `Channel`, `Command`, `Message`…), le traitement d'une commande (ce que le serveur fait en recevant `JOIN`, `MODE`…), une structure de données pour les canaux ou les clients, la séquence complète `socket` → `bind` → `listen` → `accept` en C++.
2. **Autorisé** : chaque appel système **seul**, sur un jouet qui fait une chose (`lier.cpp` : un `bind` ; `attendre.cpp` : un `recv` ; `sonde.cpp` : un `poll` sur un seul socket ; `plein.cpp` : des `send` jusqu'au refus ; `partiel.cpp` : un `send` après un `POLLOUT` ; `sigpipe.cpp` : écrire à un pair parti ; `octets.cpp` : `htons`). L'outil commun `connecte.hpp` ne fait qu'un `connect` (côté **client**). Ce qui exige une écoute et un `accept` (héritage de `O_NONBLOCK`) est montré en **Python** (`herite.py`), qui ne se recopie pas dans un projet C++98, et le résultat C++ équivalent n'est pas publié.
3. **Le protocole se montre sur des originaux** : ngircd interrogé par `nc` ou par le client de test, captures d'irssi et de WeeChat, RFC citées. Les faux serveurs du banc (`ecoute.py`, `morceaux.py`) n'acceptent **qu'une** connexion et n'interprètent rien : réponses écrites d'avance, déclenchées par un motif.
4. **Restent des questions** : le découpage des messages dans un tampon (concept 6), la diffusion dans un canal (concept 8), l'état d'un canal et la gestion des modes (concept 9), le nettoyage à la déconnexion (concept 4), la file d'envoi (concept 6). Les pages posent la question, montrent ce que fait ngircd, et s'arrêtent là.
5. **Écartés** : `bircd.tar.gz` (pièce jointe de la fiche), Beej §7.2-7.3, dépôts et tutoriels du projet (§3.2).
6. Bout à bout, les dix pages ne doivent pas permettre d'écrire `ircserv` par assemblage : à relire dans ce sens avant la PR.

### 5.D Errata et rulings de la rédaction

Trouvés en écrivant et en relisant les dix pages (tâches 2 à 12 du plan de rédaction). Corrigé sur place quand la carte le disait faux ; l'annexe A, elle, garde les scénarios tels qu'ils ont tourné.

**Errata**
1. **`POLLHUP`** (relevé sur la carte webserv, tâche 4) : `poll(2)` et `socket(7)` l'annoncent quand le pair ferme ; pour TCP, le banc montre `POLLIN` seul et `recv` 0, `POLLHUP`/`POLLERR` seulement après une écriture vers un pair parti ou un reset. Déjà écrit ainsi au concept 3 point 5 et au concept 4 ; aucune autre ligne ne dit « `POLLHUP` = le pair a fermé ».
2. **Course `sonde:tue`, `sonde:stoppe-tue`** (tâche 5) : l'annexe attend `ESTAB` n'importe où, et `stoppe-tue` stoppe `nc` avant son `accept`. Tuer `nc` avant `accept` donne un RST au lieu d'un FIN : le RST de `stoppe-tue` a donc deux causes, et la première suffit seule (testé : `nc -l` stoppé avant tout `connect`, puis tué : `POLLIN POLLHUP POLLERR`, `recv` → `-1`). La page attend l'`accept` par le pid de `nc` (`ss -tnp state established`). Que les octets non lus suffisent est montré sur ngircd : bob tué sans rien de non lu, « Client closed connection » ; avec 51 octets non lus, « Read error … Connection reset by peer ». `sigpipe.cpp` est aussi découpé en deux jouets (`sonde`, `ecrit`), l'attente faite dehors.
3. **`QUIT` d'un client mort** (tâche 5) : la phrase « client dies » est dans la RFC 1459 §4.1.6, pas dans la RFC 2812 §3.1.7 (corrigé au concept 4).
4. **`0x3b`** (tâche 6) : coquille du §2.3 de la RFC 2812 (pas du §2.3.1), aussi présente dans la RFC 1459 §2.3 (corrigé en R4 et 5.A.12).
5. **`\r` seul** (tâche 6) : ngircd l'accepte comme `\n` seul (corrigé en 2.3 et au concept 5).
6. **`PRIVMSG` vide** (tâche 6) : `PRIVMSG alice :` est transmis vide, sans `412` ; `412` reste pour l'absence de texte (corrigé en 2.3).
7. **Préfixe d'un autre** (tâche 6) : `ERROR :Invalid prefix "bob"`, sans fermeture (ligne ajoutée en 2.3).
8. **`nc -N` puis `QUIT`** (tâche 6) : avec beaucoup de lignes, ngircd lit la fin du flux et ferme (« Client closed connection ») avant de traiter les lignes en attente, et des réponses se perdent. Les scénarios `ref-*` de l'annexe utilisent encore `-N`. À partir de `protocole-irc`, les pages finissent chaque `nc` vers ngircd par `QUIT`, **sans** `-N`, sous `timeout 5`, et affichent son code (`0` : ngircd a fermé). `vue-ensemble` garde `nc -C -N` (trois ou quatre lignes, ou un mauvais mot de passe que ngircd coupe) : la page est stable, elle a été rejouée 8 fois à la relecture finale, chaque fois dans un conteneur neuf ; `entre()` de `deconnexions-et-sigpipe` garde aussi `-N`, avec `QUIT`.
9. **ngircd sous `nobody`, attente « ready »** (tâche 6, bornée au bouclage) : voir l'en-tête « Attente de ngircd ».
10. **`PASS`, `NICK`, `PING`, `003`** (tâche 8) : écarts de ngircd ajoutés au concept 7 et en 5.A.8 ; `451` sur `PING` n'est pas un écart.
11. **« Sans `+n` »** (tâche 9) n'est pas un écart à la RFC : rien n'y fixe les modes de naissance d'un canal (corrigé en 5.A.8).
12. **`442`, `403`, `PART`, `333`/`329`, `NOTICE`, `NICK`/`QUIT`** (tâche 9) : ajoutés en 5.A.8, `403` sur `TOPIC` classé hors écart.
13. **Écho** (relecture de la tâche 9, bouclage) : tranché en 5.A.9, d'après la RFC 1459 §3.2.2 ; la RFC 2812 §3.2.1 ne doit pas être présentée comme ambiguë.
14. **`341`, `467`, `+o` → `401`, `+kkkk`** (tâche 10) : en 5.A.8 ; `401` et `467` ne sont pas des écarts.
15. **`CAP`** (tâche 11) : la spec IRCv3 ne parle ni d'« ignorer » ni de `421` (corrigé au concept 10, point 2) ; ngircd suspend l'enregistrement jusqu'à `CAP END`.
16. **`DCC SEND` sans taille** (tâche 11) : Modern IRC donne `<filename> <host> <port>` ; le `23` est un ajout d'irssi (corrigé en R8, 2.3 et au concept 10).
17. **`WHO`** (tâche 11) : irssi envoie `WHO #banc` après `MODE #banc` (corrigé en 2.3 et au concept 10).
18. **`NOTICE` de fin d'enregistrement** (bouclage) : dans `vue-ensemble`, la seizième ligne, `NOTICE … Connection statistics`, répond au `QUIT` de la commande ; ngircd envoie quinze lignes à l'enregistrement, sans `252` ni `253`.

**Rulings du plan** (pris en écrivant le plan)
- **Pages communes avec webserv (§5.B.1)** : non. Chaque projet garde ses pages sockets, `poll` et déconnexions : l'étudiant ne fait que l'un des deux, une PR couvre un projet, et une page partagée lierait l'ordre de fusion. Coût : un contenu proche écrit deux fois.
- **ngircd montré (§5.B.2)**, étiqueté « ngircd 26.1 », avec ses écarts à la RFC.
- **Beej (§5.B.3)** : chapitres 1 à 6 seulement, sans lien vers le chapitre 7. Revu à la relecture finale : Beej n'est lié nulle part (voir « Retiré à la relecture finale »).
- **`\n` seul, client stoppé, mauvais `PASS`, mode `n`, `INVITE`, bonus (§5.B.4 à 9)** : les deux lectures présentées, aucune recommandation ; pour `INVITE`, l'étudiant justifie son choix devant la fiche.
- **Lignes d'API exactes (§5.B.13)** : `setsockopt(… SO_REUSEADDR …)` et `signal(SIGPIPE, SIG_IGN)` peuvent apparaître dans un jouet qui ne fait qu'une chose ; ce sont des appels documentés par le man, pas une partie du serveur.
- **Client de test Python (§5.B.14)** : utilisé dans les commandes des pages ; il ne découpe rien lui-même et n'est pas présenté comme un outil à reprendre.

**Décisions prises en cours de route** : ngircd attendu sur « ready » plutôt que par son pid (`ss -p` ne le voit pas ; aucune capacité ajoutée au banc) ; borne de 12 s depuis le début de la commande (sous 18 à 24 conteneurs, un passage a pris 9 à 14 s ; le vérificateur lance une commande à la fois) ; défi `417` gardé pour `protocole-irc` ; défi « Connexion perdue / Erreur de lecture » de `deconnexions-et-sigpipe` accepté par la revue.

**À faire valider par l'auteur (dans la PR)**
1. **Pas de pages communes avec webserv** : contenu proche écrit deux fois (sockets, `poll`, déconnexions).
2. **ngircd montré** : ses réponses sont des chaînes de protocole, étiquetées « ngircd 26.1 » avec leurs écarts (5.A.8) ; risque qu'un étudiant recopie ses textes.
3. **Beej** : n'est lié nulle part, parce que sa navigation mène au chapitre 7 (la table des matières `html/split/` y conduit en un clic, et le chapitre 7 contient `pollserver.c`). L'outil est remplacé par `nc(1)` (R10).
4. **`\n` seul, client stoppé, mauvais `PASS`, mode `n`, `INVITE`, bonus** : deux lectures à chaque fois, aucune recommandation.
5. **Lignes d'API exactes** : `SO_REUSEADDR`, `signal(SIGPIPE, SIG_IGN)` et `MSG_NOSIGNAL`, chacun dans un jouet qui ne fait qu'une chose.
6. **Client de test Python** : `irc.py` n'apparaît finalement dans aucune page (les pages parlent à ngircd par `nc`) ; seuls les faux serveurs `ecoute.py` et `morceaux.py` (une connexion, aucune interprétation) et `herite.py` (`O_NONBLOCK` après `accept`) y figurent, en Python.
7. **L'expérience `cpp98` de la vue d'ensemble** : hors carte (la carte renvoie à la carte C++, sur une autre branche, sans page dans l'app) ; « it should still compile if you add the flag -std=c++98 » est cité au mot près, la seule piste donnée est `<sstream>`. À remplacer par un lien quand la page C++ existera.
8. **Le §8.3 de la RFC 1459 n'est plus nommé** (`messages-partiels-et-tampons`) : il décrit la file d'envoi (une « send queue » FIFO), ce qui répond à la question « dans quel ordre partent-ils ? ». La page ne cite que le §8.2.

**Retiré à la relecture finale**
1. **Beej** : retiré des outils (`index.ts`), car sa table des matières `html/split/` mène en un clic au chapitre 7 (`pollserver.c`, `sendall`). Remplacé par `nc(1)` de netcat-openbsd (R10, manpages.ubuntu.com, jammy) : ni code ni serveur, liens vers `shutdown(2)`, `sendmsg(2)`, `ssh(1)`. `poll(2)` sur man7.org n'est pas en §3 (R9 pointe manpages.ubuntu.com) ; sa version jammy a un exemple qui boucle sur `poll` et `read` (`poll_input.c`) et un lien vers `select_tut(2)` : écarté pour la même raison que Beej. Aucune page ne citait Beej.
2. **RFC 1459 §8.3** : la phrase de renvoi de `messages-partiels-et-tampons` est supprimée (elle répondait à la question de l'ordre d'envoi) ; le §8.2 reste, l'en-tête du fichier est à jour.
3. **Nettoyage d'un client** (`deconnexions-et-sigpipe`) : la question ne donne plus sa liste (entrée de `poll`, canaux, envoi en attente, moitié de commande). Elle devient « qu'est-ce qui doit disparaître avec lui, et qui doit l'apprendre ? ». Le défi ne redonne pas la liste ; il nomme seulement le `QUIT` reçu par les autres membres, qui est l'objet de la modification demandée.
4. **`herite.py`** (`non-bloquant-et-poll`) : plus de `poll` dans le script. Il lit une ligne sur une fifo ; dehors, `ss` attend la connexion du `nc` dans la file de `listen` (`Recv-Q` de la ligne `LISTEN` à 1), puis donne le feu vert, et le script fait un seul `accept`. Sortie au banc : `ecoute -> O_NONBLOCK = 1`, `ss -> file de listen (Recv-Q) = 1`, `accept -> O_NONBLOCK = 0` (2 passages sur 2 dans un conteneur). Le même script Python sur l'hôte (macOS 26.3.1, Python 3.9.6, attente par `netstat -L` au lieu de `ss`) : `accept -> O_NONBLOCK = 1`. L'annexe A garde l'ancien `herite.py`, avec son `poll`, tel qu'il a tourné.
5. **`revoir` de la question sur le client stoppé** : laissé à `null`. L'id `client-stoppe` existe, mais dans l'onglet Essaie ; le test (`docs.test.ts`) et l'écran (`Comprendre.tsx`, qui bascule sur Comprendre) n'acceptent qu'un titre de Comprendre.
6. **Borne de 12 s** : `SECONDS=0` en tête de commande et `[ $SECONDS -lt 12 ] || exit 1` dans chaque attente de `vue-ensemble`, `sockets-tcp`, `non-bloquant-et-poll` et `deconnexions-et-sigpipe`.
7. **`nc -C -N` de `vue-ensemble`** : gardé, la phrase de l'erratum 8 est corrigée (page stable, rejouée 8 fois).
8. **Tableau « Qui reçoit quoi »** (`canaux-et-messages`) : « Remplis-le pour ton serveur, puis compare avec les sorties de cette page ».

---

## Annexe A : programmes et commandes du banc

Ils **appellent** le noyau sur un jouet, ou **interrogent** des originaux (`nc`, ngircd, irssi, WeeChat). Aucun n'est un serveur IRC ; les deux faux serveurs Python n'acceptent qu'une connexion et ne font que répondre des lignes écrites d'avance. Les fichiers sont dans le dossier de travail de la session (`banc/`, non versionné) ; les pages les recopieront dans leurs commandes (heredocs), sans volume.

Lancement : `./run.sh` (tous les scénarios, un conteneur neuf chacun) ou `./run.sh sonde:tue ref-modes` ; chaque scénario tourne dans `docker run --rm --init --platform linux/amd64 --network none -v "$PWD":/w -w /w horizon-docs-verif-ft_irc:22.04 timeout 20 bash --posix verif.sh SCENARIO [ARG]` (mode POSIX, comme le vérificateur des pages). Options : `c++ -Wall -Wextra -Werror -std=c++98` (`CXX`). Dernier passage complet : 2026-11-13, 33 scénarios, tous en code 0, 4 s au plus chacun.

### `run.sh`

Un conteneur neuf par scénario ; le nom `irc-carte-…` sert seulement au banc (les pages n'en donnent pas).

```sh
#!/bin/bash
# usage : ./run.sh [scenario [argument]]... ; sans argument : tous. Un conteneur neuf par scenario.
d=$(cd "$(dirname "$0")" && pwd)
IMAGE=horizon-docs-verif-ft_irc:22.04
TOUS="versions crlf adresses octets lier timewait:0 timewait:1 attendre herite sonde:donnees sonde:ferme sonde:tue sonde:stoppe-tue plein partiel sigpipe sigpipe:ignore morceaux:ctrld morceaux:sanspty morceaux:deux morceaux:petit ref-ctrld ref-entree ref-long ref-canal ref-modes ref-erreurs ref-inonde client-irssi client-irssi-recv client-weechat irssi-001 irssi-join dcc"
for s in ${@:-$TOUS}; do
  debut=$(date +%s)
  echo "######## $s"
  docker run --rm --init --name "irc-carte-${s//:/-}" --platform linux/amd64 --network none -v "$d":/w -w /w "$IMAGE" timeout 20 bash --posix verif.sh ${s/:/ } 2>&1
  echo "######## $s : exit $?, $(( $(date +%s) - debut )) s"
done
```

### `verif.sh`

Lancé dans le conteneur, depuis `/w`, en `bash --posix`.

```sh
#!/bin/bash
# Lance dans le conteneur (--network none), depuis /w : bash verif.sh SCENARIO
# Chaque scenario part d'un conteneur neuf (ports, TIME_WAIT). Aucun ne depend d'une duree :
# on attend qu'un port ecoute, qu'un fichier contienne un mot, jamais un temps fixe.
CXX="c++ -Wall -Wextra -Werror -std=c++98"
ecoute() { until ss -ltn | grep -q "127.0.0.1:${1:-6667} "; do sleep 0.05; done; }
attend_mot() { until grep -q "$1" "$2" 2>/dev/null; do sleep 0.05; done; }
filtre() { grep -a -v -E ' (00[2-5]|25[0-9]|26[56]|37[256]) ' | tr -d '\r'; }
case $1 in
versions)
  grep VERSION= /etc/os-release; uname -m; uname -r; $CXX --version | head -1; python3 --version
  dpkg-query -W -f '${Package} ${Version}\n' netcat-openbsd ngircd irssi weechat-headless libc6
  echo "ulimit -n = $(ulimit -n) ; ports sans privilege a partir de $(cat /proc/sys/net/ipv4/ip_unprivileged_port_start)"; ip -br addr show lo ;;
crlf)
  for o in "" "-C"; do
    nc -l 127.0.0.1 6667 > /tmp/r & N=$!; ecoute
    printf 'NICK alice\n' | nc $o -N 127.0.0.1 6667; wait $N
    echo "-- nc $o"; od -c /tmp/r | head -1
  done ;;
adresses)
  nc -l 6667 & ecoute6667() { until ss -ltn | grep -q ":6667 "; do sleep 0.05; done; }; ecoute6667
  nc -l 127.0.0.1 6668 & ecoute 6668
  ss -ltn | grep -E 'Local|666[78]' ;;
octets) $CXX octets.cpp -o /tmp/t && /tmp/t && /tmp/t 70000 ;;
lier)
  $CXX lier.cpp -o /tmp/t; echo "-- port libre"; /tmp/t
  nc -l 127.0.0.1 6667 & ecoute
  echo "-- nc -l ecoute deja"; /tmp/t; /tmp/t reuse ;;
timewait)
  # $2 = 1 si l'ancien serveur posait SO_REUSEADDR
  $CXX lier.cpp -o /tmp/t
  python3 -c '
import socket, sys
s = socket.socket()
if sys.argv[1] == "1": s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
s.bind(("127.0.0.1", 6667)); s.listen(1); print("ecoute", flush=True)
c, _ = s.accept(); c.close(); s.close()' "${2:-0}" > /tmp/tw & P=$!
  attend_mot ecoute /tmp/tw; nc 127.0.0.1 6667 < /dev/null; wait $P
  ss -tano state time-wait | grep '127.0.0.1:6667 ' | tr -s ' '
  echo "-- sans SO_REUSEADDR"; /tmp/t; echo "-- avec SO_REUSEADDR"; /tmp/t reuse ;;
attendre)
  $CXX attendre.cpp -o /tmp/t
  nc -l 127.0.0.1 6667 > /dev/null & ecoute
  echo "-- bloquant"; timeout 2 /tmp/t; echo "exit $?"
  nc -l 127.0.0.1 6667 > /dev/null & ecoute
  echo "-- O_NONBLOCK"; /tmp/t nb; echo "exit $?" ;;
herite)
  python3 herite.py > /tmp/h & T=$!; attend_mot ecoute /tmp/h; nc 127.0.0.1 6667 < /dev/null; wait $T; cat /tmp/h ;;
sonde)
  $CXX sonde.cpp -o /tmp/t
  case $2 in
  donnees) printf 'PING :x\r\n' | nc -l 127.0.0.1 6667 & ecoute; /tmp/t ;;
  ferme) nc -N -l 127.0.0.1 6667 < /dev/null & ecoute; /tmp/t ;;
  tue) nc -l 127.0.0.1 6667 & N=$!; ecoute; /tmp/t > /tmp/s & T=$!
       attend_mot pret /tmp/s; until ss -tn | grep -q ESTAB; do sleep 0.05; done
       kill -9 $N; wait $T; cat /tmp/s ;;
  stoppe-tue) nc -l 127.0.0.1 6667 & N=$!; ecoute; kill -STOP $N; /tmp/t envoie > /tmp/s & T=$!
       attend_mot pret /tmp/s; ss -tn | grep ':6667 ' | tr -s ' '; kill -9 $N; wait $T; cat /tmp/s ;;
  esac 2>/dev/null ;;
plein)
  $CXX plein.cpp -o /tmp/t; nc -l 127.0.0.1 6667 > /dev/null & N=$!; ecoute; kill -STOP $N
  /tmp/t; ss -tn | grep ':6667 ' | tr -s ' '; kill -9 $N ;;
partiel)
  $CXX partiel.cpp -o /tmp/t; nc -l 127.0.0.1 6667 > /dev/null & N=$!; ecoute; kill -STOP $N
  /tmp/t; kill -9 $N ;;
sigpipe)
  $CXX sigpipe.cpp -o /tmp/t; nc -l 127.0.0.1 6667 & N=$!; ecoute
  /tmp/t $2 & T=$!; until ss -tn | grep -q ESTAB; do sleep 0.05; done; kill -9 $N
  wait $T; echo "exit $?" ;;
morceaux)
  case $2 in
  ctrld) python3 morceaux.py > /tmp/m & P=$!; attend_mot ecoute /tmp/m
     mkfifo /tmp/clavier; script -qc 'nc -C 127.0.0.1 6667' /dev/null < /tmp/clavier > /dev/null 2>&1 &
     exec 3> /tmp/clavier
     printf 'com\004' >&3; until [ "$(grep -c recv /tmp/m)" -ge 1 ]; do sleep 0.05; done
     printf 'man\004' >&3; until [ "$(grep -c recv /tmp/m)" -ge 2 ]; do sleep 0.05; done
     printf 'd\n' >&3; wait $P; exec 3>&-; cat /tmp/m ;;
  sanspty) python3 morceaux.py > /tmp/m & P=$!; attend_mot ecoute /tmp/m
     printf 'com\004man\004d\r\n' | nc -N 127.0.0.1 6667; wait $P; cat /tmp/m ;;
  deux) python3 morceaux.py > /tmp/m & P=$!; attend_mot ecoute /tmp/m
     printf 'NICK alice\r\nUSER alice 0 * :Alice\r\n' | nc -N 127.0.0.1 6667; wait $P; cat /tmp/m ;;
  petit) python3 morceaux.py 8 > /tmp/m & P=$!; attend_mot ecoute /tmp/m
     printf 'PRIVMSG #banc :bonjour\r\n' | nc -N 127.0.0.1 6667; wait $P; cat /tmp/m ;;
  esac ;;
ref-ctrld)
  . ./ngircd.sh; mkfifo /tmp/clavier
  script -qc 'nc -C 127.0.0.1 6667' /dev/null < /tmp/clavier > /tmp/sortie 2>&1 &
  exec 3> /tmp/clavier
  printf 'PASS secret\nNI\004CK ali\004ce\nUSER alice 0 * :A\n' >&3
  attend_mot ' 376 ' /tmp/sortie; exec 3>&-; grep -a ' 001 ' /tmp/sortie | tr -d '\r' ;;
ref-entree)
  . ./ngircd.sh
  echo "-- PASS NICK USER"; printf 'PASS secret\r\nNICK alice\r\nUSER alice 0 * :Alice\r\nQUIT\r\n' | nc -N 127.0.0.1 6667 | tr -d '\r'
  echo "-- mauvais PASS"; printf 'PASS faux\r\nNICK bob\r\nUSER bob 0 * :Bob\r\n' | nc -N 127.0.0.1 6667 | tr -d '\r'
  echo "-- sans PASS"; printf 'NICK bob\r\nUSER bob 0 * :Bob\r\n' | nc -N 127.0.0.1 6667 | tr -d '\r'
  echo "-- avant l'enregistrement"; printf 'JOIN #a\r\nFOO\r\nQUIT\r\n' | nc -N 127.0.0.1 6667 | tr -d '\r'
  echo "-- LF seul (sans \\r)"; printf 'PASS secret\nNICK carol\nUSER carol 0 * :C\nQUIT\n' | nc -N 127.0.0.1 6667 | filtre ;;
ref-long)
  . ./ngircd.sh
  for n in 510 511; do echo "-- commande de $n octets avant \\r\\n"
    { printf 'PASS secret\r\nNICK a%s\r\nUSER a 0 * :A\r\nPING :' $n; head -c $((n-6)) /dev/zero | tr '\0' x; printf '\r\nQUIT\r\n'; } \
      | nc -N 127.0.0.1 6667 | filtre | cut -c1-60; done
  grep -o 'Request too long.*' /tmp/ngircd.log | head -1 ;;
ref-canal) . ./ngircd.sh; python3 canal.py ;;
ref-modes) . ./ngircd.sh; python3 modes.py ;;
ref-erreurs) . ./ngircd.sh; python3 erreurs.py | cut -c1-110 ;;
ref-inonde) . ./ngircd.sh; python3 inonde.py | grep -v -E '(>>|<<) .*PRIVMSG' | tail -2; grep -o -E '(Write buffer|Shutting down connection 16).*' /tmp/ngircd.log ;;
client-irssi-recv)
  python3 morceaux.py > /tmp/m & P=$!; attend_mot ecoute /tmp/m
  export TERM=xterm HOME=/tmp/h; mkdir -p $HOME
  script -qfc "irssi --connect=127.0.0.1 --port=6667 --password=secret --nick=alice" /dev/null > /dev/null 2>&1 & C=$!
  wait $P; kill $C; cat /tmp/m ;;
client-irssi | client-weechat)
  python3 ecoute.py USER > /tmp/cap & P=$!; attend_mot ecoute /tmp/cap
  export TERM=xterm HOME=/tmp/h; mkdir -p $HOME
  if [ $1 = client-irssi ]; then script -qfc "irssi --connect=127.0.0.1 --port=6667 --password=secret --nick=alice" /dev/null > /dev/null 2>&1 & C=$!
  else weechat-headless --dir /tmp/h -r '/server add banc 127.0.0.1/6667 -notls -password=secret -nicks=bob -username=bob -realname=Bob;/connect banc' > /dev/null 2>&1 & C=$!; fi
  wait $P; kill $C; cat /tmp/cap ;;
irssi-001)
  python3 ecoute.py USER ':irc.banc.test 001 alice :Welcome alice\r\n' 'MODE alice' > /tmp/cap & P=$!; attend_mot ecoute /tmp/cap
  export TERM=xterm HOME=/tmp/h; mkdir -p $HOME
  script -qfc "irssi --connect=127.0.0.1 --port=6667 --password=secret --nick=alice" /dev/null > /dev/null 2>&1 & C=$!
  wait $P; kill $C; cat /tmp/cap ;;
irssi-join)
  python3 ecoute.py USER ':irc.banc.test 001 alice :Welcome alice\r\n:irc.banc.test 376 alice :End of MOTD\r\n' 'JOIN' \
    ':alice!alice@127.0.0.1 JOIN :#banc\r\n:irc.banc.test 353 alice = #banc :@alice\r\n:irc.banc.test 366 alice #banc :End of NAMES list\r\n' 'MODE #banc' > /tmp/cap & P=$!
  attend_mot ecoute /tmp/cap; export TERM=xterm; cp -r ih /tmp/ih
  script -qfc "irssi --home=/tmp/ih" /dev/null > /dev/null 2>&1 & C=$!
  wait $P; kill $C; cat /tmp/cap ;;
dcc)
  . ./ngircd.sh; python3 dcc.py > /tmp/bob & B=$!; attend_mot "bob pret" /tmp/bob
  export TERM=xterm HOME=/tmp/h; mkdir -p $HOME; cp fichier.txt /tmp/
  mkfifo /tmp/clavier
  script -qfc "irssi --connect=127.0.0.1 --port=6667 --password=secret --nick=alice" /dev/null < /tmp/clavier > /dev/null 2>&1 &
  exec 3> /tmp/clavier; attend_mot 'User "alice' /tmp/ngircd.log
  printf '/dcc send bob /tmp/fichier.txt\r' >&3
  wait $B; cat /tmp/bob; echo "-- qui ecoute, a part le serveur ?"; ss -ltnp | grep -v -E ':6667 |Local' | tr -s ' '
  python3 -c 'import socket, struct; print("2130706433 ->", socket.inet_ntoa(struct.pack("!I", 2130706433)))'; exec 3>&- ;;
*) echo "scenario inconnu : $1"; exit 2 ;;
esac
```

### `ngircd.sh`

Configuration du serveur de référence (sourcée par les scénarios `ref-*` et `dcc`). `DNS`, `Ident` et `PAM` coupés : pas de réseau extérieur ; `MaxPenaltyTime = 0` : voir l'en-tête.

```sh
# source ngircd.sh : lance ngircd (serveur IRC de reference) sur 127.0.0.1:6667, mot de passe "secret".
cat > /tmp/ngircd.conf <<'C'
[Global]
Name = irc.banc.test
Info = serveur de reference du banc
Password = secret
Ports = 6667
Listen = 127.0.0.1
MotdPhrase = banc
[Limits]
MaxPenaltyTime = 0
[Options]
DNS = no
Ident = no
PAM = no
C
ngircd -n -f /tmp/ngircd.conf >/tmp/ngircd.log 2>&1 &
until ss -ltn | grep -q '127.0.0.1:6667 '; do sleep 0.05; done
```

### `irc.py`

Client de test (pas un serveur). Le découpage en lignes est fait par `socket.makefile().readline()` de la bibliothèque standard ; `voir()` s'arrête au `PONG` de son propre `PING`.

```python
# Petit client de test (pas un serveur) pour interroger le serveur de reference du banc.
# envoie() ecrit des lignes terminees par \r\n. voir() envoie un PING et affiche les lignes
# arrivees avant le PONG ; le decoupage en lignes est fait par la bibliotheque (makefile).
import socket

class Client:
    def __init__(self, nom, port=6667):
        self.nom = nom
        self.s = socket.create_connection(("127.0.0.1", port))
        self.f = self.s.makefile("rb")
        self.n = 0

    def envoie(self, *lignes):
        for l in lignes:
            print("%s >> %s" % (self.nom, l))
        self.s.sendall(b"".join(l.encode() + b"\r\n" for l in lignes))

    def voir(self):
        self.n += 1
        jeton = "sync%d" % self.n
        self.s.sendall(("PING %s\r\n" % jeton).encode())
        for l in iter(self.f.readline, b""):
            l = l.decode(errors="replace").rstrip("\r\n")
            if "PONG" in l and jeton in l:
                return
            print("%s << %s" % (self.nom, l))

    def entre(self, mdp="secret"):
        self.envoie("PASS " + mdp, "NICK " + self.nom, "USER %s 0 * :%s" % (self.nom, self.nom))
        for l in iter(self.f.readline, b""):
            if b" 376 " in l or b" 422 " in l:
                break
        print("%s : enregistre" % self.nom)

def voir(*clients):
    for c in clients:
        c.voir()
```

### `canal.py`

```python
from irc import Client, voir
a = Client("alice"); a.entre()
b = Client("bob"); b.entre()
print("--- JOIN")
a.envoie("JOIN #banc"); voir(a, b)
b.envoie("JOIN #banc"); voir(b, a)
print("--- PRIVMSG vers le canal : qui le recoit ?")
b.envoie("PRIVMSG #banc :salut tout le monde"); voir(b, a)
print("--- PRIVMSG prive")
a.envoie("PRIVMSG bob :juste pour toi"); voir(a, b)
print("--- MODE et TOPIC")
a.envoie("MODE #banc", "TOPIC #banc"); voir(a, b)
b.envoie("TOPIC #banc :sujet de bob"); voir(b, a)
print("--- PART, puis message de l'exterieur")
b.envoie("PART #banc :a plus"); voir(b, a)
b.envoie("PRIVMSG #banc :je suis dehors"); voir(b, a)
a.envoie("MODE #banc +n"); voir(a, b)
b.envoie("PRIVMSG #banc :et maintenant ?"); voir(b, a)
```

### `modes.py`

```python
from irc import Client, voir
a = Client("alice"); a.entre()
b = Client("bob"); b.entre()
c = Client("carol"); c.entre()
a.envoie("JOIN #banc"); voir(a)
b.envoie("JOIN #banc"); voir(b, a)
print("--- bob (pas operateur) essaie MODE, KICK, INVITE")
b.envoie("MODE #banc +i", "KICK #banc alice", "INVITE carol #banc"); voir(b, a, c)
print("--- +t : TOPIC reserve aux operateurs")
a.envoie("MODE #banc +t"); voir(a, b)
b.envoie("TOPIC #banc :essai"); voir(b, a)
print("--- +i : sur invitation")
a.envoie("MODE #banc +i"); voir(a, b)
c.envoie("JOIN #banc"); voir(c)
a.envoie("INVITE carol #banc"); voir(a, c)
c.envoie("JOIN #banc"); voir(c, a, b)
b.envoie("INVITE dave #banc"); voir(b)
a.envoie("MODE #banc -i"); voir(a, b, c)
print("--- +k : cle")
a.envoie("MODE #banc +k cle"); voir(a, b, c)
c.envoie("PART #banc"); voir(c, a, b)
c.envoie("JOIN #banc", "JOIN #banc mauvaise"); voir(c)
c.envoie("JOIN #banc cle"); voir(c, a, b)
a.envoie("MODE #banc -k cle"); voir(a, b, c)
print("--- +l : limite")
c.envoie("PART #banc"); voir(c, a, b)
a.envoie("MODE #banc +l 2"); voir(a, b)
c.envoie("JOIN #banc"); voir(c)
a.envoie("MODE #banc -l"); voir(a, b)
print("--- +o, puis KICK par le nouvel operateur")
a.envoie("MODE #banc +o bob"); voir(a, b)
b.envoie("KICK #banc alice :au revoir"); voir(b, a)
b.envoie("MODE #banc"); voir(b)
```

### `erreurs.py`

```python
from irc import Client, voir
a = Client("alice"); a.entre()
b = Client("bob"); b.entre()
print("--- enregistrement : pseudo pris, pseudo invalide")
x = Client("x"); x.envoie("PASS secret", "NICK alice", "NICK 1abc", "NICK unpseudotroplong", "NICK x2", "USER x 0 * :X"); x.voir()
print("--- casse, lignes vides")
a.envoie("ping :minuscules", "", "  "); a.voir()
print("--- PRIVMSG")
a.envoie("PRIVMSG", "PRIVMSG bob", "PRIVMSG personne :y", "PRIVMSG bob un mot", "PRIVMSG bob :plusieurs mots ici", "PRIVMSG bob,x2 :a deux"); voir(a, b, x)
print("--- JOIN et canaux")
a.envoie("JOIN", "JOIN sansdiese", "JOIN #a,#b", "JOIN 0"); a.voir()
print("--- MODE : parametres manquants, mode inconnu, plusieurs a la fois")
a.envoie("JOIN #c"); a.voir()
a.envoie("MODE #c +k", "MODE #c +l", "MODE #c +o", "MODE #c +o personne", "MODE #c +y", "MODE #c +itkl cle 5", "MODE #c", "MODE #c -l+t-i"); a.voir()
print("--- KICK, INVITE, TOPIC : cas d'erreur")
a.envoie("KICK #c bob", "KICK #nulle bob", "INVITE alice #c", "INVITE personne #c", "TOPIC #nulle", "PART #nulle"); a.voir()
print("--- QUIT vu par les autres")
b.envoie("JOIN #c cle"); voir(b, a)
b.envoie("QUIT :bye"); a.voir()
```

### `inonde.py`

```python
# alice entre dans #banc puis ne lit plus rien (comme un client stoppe par ^Z) ;
# bob envoie 10000 messages de 400 octets au canal, puis demande un PING.
from irc import Client, voir
a = Client("alice"); a.entre(); a.envoie("JOIN #banc"); voir(a)
b = Client("bob"); b.entre(); b.envoie("JOIN #banc"); voir(b)
print("--- bob inonde le canal (alice ne lit plus)")
ligne = "PRIVMSG #banc :" + "x" * 385
b.s.sendall(("".join(ligne + "\r\n" for _ in range(10000))).encode())
voir(b)
print("bob a toujours sa reponse : le serveur n'est pas bloque")
```

### `ecoute.py`

Faux serveur à réponses écrites d'avance : une seule connexion, aucune interprétation.

```python
# Faux serveur a reponses ecrites d'avance (pas un serveur IRC) : accepte UNE connexion sur
# 127.0.0.1:6667, lit les lignes jusqu'a celle qui contient le premier motif, envoie la
# premiere reponse telle quelle, lit jusqu'au motif suivant, etc. Affiche les lignes recues (repr).
# Usage : python3 ecoute.py MOTIF [REPONSE MOTIF]...   (\r et \n s'ecrivent \\r \\n)
import socket, sys
etapes = [a.encode().decode("unicode_escape").encode("latin-1") for a in sys.argv[1:]] or [b"USER"]
s = socket.socket()
s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
s.bind(("127.0.0.1", 6667))
s.listen(1)
print("ecoute", flush=True)
c, _ = s.accept()
f = c.makefile("rb")
for i, e in enumerate(etapes):
    if i % 2:
        c.sendall(e)
        continue
    for l in iter(f.readline, b""):
        print(repr(l), flush=True)
        if e in l:
            break
```

### `morceaux.py`

Affiche chaque `recv` séparément, jusqu'au premier bloc qui finit par `\n` ; ne répond rien.

```python
# Accepte UNE connexion sur 127.0.0.1:6667 et affiche chaque recv() separement
# (taille et octets), jusqu'a recevoir un \n ou la fermeture. Ne repond rien.
import socket, sys
taille = int(sys.argv[1]) if len(sys.argv) > 1 else 512
s = socket.socket()
s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
s.bind(("127.0.0.1", 6667))
s.listen(1)
print("ecoute", flush=True)
c, _ = s.accept()
while True:
    d = c.recv(taille)
    print("recv -> %d %r" % (len(d), d), flush=True)
    if not d or d.endswith(b"\n"):
        break
```

### `dcc.py`

```python
# bob (client de test) s'enregistre, puis affiche tel quel (repr) le premier PRIVMSG recu.
import socket
s = socket.create_connection(("127.0.0.1", 6667))
f = s.makefile("rb")
s.sendall(b"PASS secret\r\nNICK bob\r\nUSER bob 0 * :Bob\r\n")
for l in iter(f.readline, b""):
    if b" 376 " in l:
        break
print("bob pret", flush=True)
for l in iter(f.readline, b""):
    if b"PRIVMSG" in l:
        print(repr(l))
        break
```

### `herite.py`

En Python exprès (§5.C) : lit les drapeaux du noyau avec `F_GETFL` pour observer.

```python
# Le socket rendu par accept() herite-t-il de O_NONBLOCK pose sur le socket d'ecoute ?
# En Python expres : on lit les drapeaux du noyau avec fcntl(F_GETFL), pour OBSERVER
# (le sujet n'autorise que fcntl(fd, F_SETFL, O_NONBLOCK)).
import fcntl, os, select, socket
e = socket.socket()
e.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
e.bind(("127.0.0.1", 6667))
e.listen(1)
e.setblocking(False)
nb = lambda fd: int(bool(fcntl.fcntl(fd, fcntl.F_GETFL) & os.O_NONBLOCK))
print("ecoute : O_NONBLOCK =", nb(e.fileno()), flush=True)
p = select.poll()
p.register(e, select.POLLIN)
print("poll ->", p.poll(10000) and "POLLIN sur le socket d'ecoute", flush=True)
c, _ = e.accept()
print("accept : O_NONBLOCK =", nb(c.fileno()))
```

### `ih/config`

Configuration d'irssi pour `irssi-join` (connexion et entrée automatique dans `#banc`).

```text
servers = ( { address = "127.0.0.1"; chatnet = "banc"; port = "6667"; password = "secret"; autoconnect = "yes"; } );
chatnets = { banc = { type = "IRC"; }; };
channels = ( { name = "#banc"; chatnet = "banc"; autojoin = "yes"; } );
settings = { core = { nick = "alice"; user_name = "alice"; real_name = "Alice"; }; };
```

### `fichier.txt`

Le fichier envoyé par `/dcc send` (23 octets).

```text
Bonjour depuis le banc
```

### `connecte.hpp`

Seul outil commun aux jouets C++ : un `connect` côté client vers `127.0.0.1:6667`.

```cpp
// Outil commun aux jouets : un socket TCP connecte a 127.0.0.1:6667 (ou -1).
#ifndef CONNECTE_HPP
#define CONNECTE_HPP
#include <arpa/inet.h>
#include <cstring>
#include <netinet/in.h>
#include <sys/socket.h>

static int connecte()
{
	int fd = socket(AF_INET, SOCK_STREAM, 0);
	sockaddr_in a;
	std::memset(&a, 0, sizeof a);
	a.sin_family = AF_INET;
	a.sin_port = htons(6667);
	a.sin_addr.s_addr = inet_addr("127.0.0.1");
	if (connect(fd, reinterpret_cast<sockaddr *>(&a), sizeof a) < 0)
		return -1;
	return fd;
}
#endif
```

### `octets.cpp`

```cpp
// Ordre des octets : comment 6667 est range en memoire, avant et apres htons.
#include <arpa/inet.h>
#include <cstdlib>
#include <iostream>

static void montre(const char *nom, const void *p, size_t n)
{
	const unsigned char *o = static_cast<const unsigned char *>(p);
	std::cout << nom << " :";
	for (size_t i = 0; i < n; i++)
		std::cout << ' ' << std::hex << static_cast<int>(o[i]);
	std::cout << std::dec << '\n';
}

int main(int argc, char **argv)
{
	int port = argc > 1 ? std::atoi(argv[1]) : 6667;
	unsigned short hote = port;
	unsigned short reseau = htons(port);
	in_addr_t ip = inet_addr("127.0.0.1");
	montre("port tel quel   ", &hote, sizeof hote);
	montre("htons(port)     ", &reseau, sizeof reseau);
	montre("inet_addr(127.0.0.1)", &ip, sizeof ip);
	std::cout << "ntohs(htons(port)) = " << ntohs(reseau) << '\n';
	return 0;
}
```

### `lier.cpp`

```cpp
// bind sur 127.0.0.1:6667, avec ou sans SO_REUSEADDR, et rien d'autre.
#include <arpa/inet.h>
#include <cerrno>
#include <cstring>
#include <iostream>
#include <netinet/in.h>
#include <sys/socket.h>
#include <unistd.h>

int main(int argc, char **argv)
{
	int fd = socket(AF_INET, SOCK_STREAM, 0);
	if (argc > 1 && std::strcmp(argv[1], "reuse") == 0)
	{
		int oui = 1;
		setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &oui, sizeof oui);
	}
	sockaddr_in a;
	std::memset(&a, 0, sizeof a);
	a.sin_family = AF_INET;
	a.sin_port = htons(6667);
	a.sin_addr.s_addr = inet_addr("127.0.0.1");
	if (bind(fd, reinterpret_cast<sockaddr *>(&a), sizeof a) < 0)
		std::cout << "bind : -1 (" << std::strerror(errno) << ")\n";
	else
		std::cout << "bind : 0\n";
	close(fd);
	return 0;
}
```

### `attendre.cpp`

Fait exprès ce que le sujet note 0 (`recv` sans `poll`, `errno` lu après) : observation seulement.

```cpp
// Se connecte a 127.0.0.1:6667 puis appelle recv une fois, sur un socket bloquant
// ou non bloquant (argument "nb"). Le pair n'envoie rien.
#include <arpa/inet.h>
#include <cerrno>
#include <cstring>
#include <fcntl.h>
#include <iostream>
#include <netinet/in.h>
#include <sys/socket.h>
#include <unistd.h>

int main(int argc, char **argv)
{
	int fd = socket(AF_INET, SOCK_STREAM, 0);
	sockaddr_in a;
	std::memset(&a, 0, sizeof a);
	a.sin_family = AF_INET;
	a.sin_port = htons(6667);
	a.sin_addr.s_addr = inet_addr("127.0.0.1");
	if (connect(fd, reinterpret_cast<sockaddr *>(&a), sizeof a) < 0)
		return (std::cout << "connect : " << std::strerror(errno) << '\n', 1);
	if (argc > 1 && std::strcmp(argv[1], "nb") == 0)
		fcntl(fd, F_SETFL, O_NONBLOCK);
	std::cout << "recv..." << std::endl;
	char buf[512];
	ssize_t n = recv(fd, buf, sizeof buf, 0);
	std::cout << "recv -> " << n;
	if (n < 0)
		std::cout << " (" << std::strerror(errno) << ")";
	std::cout << std::endl;
	close(fd);
	return 0;
}
```

### `sonde.cpp`

```cpp
// Un seul poll() sur un socket connecte, puis un seul recv() : que dit poll, que rend recv ?
// Argument "envoie" : envoie d'abord "abc" au pair (qui ne le lira pas).
#include "connecte.hpp"
#include <cerrno>
#include <iostream>
#include <poll.h>
#include <unistd.h>

int main(int argc, char **argv)
{
	int fd = connecte();
	if (fd < 0)
		return 1;
	if (argc > 1 && std::strcmp(argv[1], "envoie") == 0)
		send(fd, "abc", 3, 0);
	std::cout << "pret" << std::endl;
	pollfd p;
	p.fd = fd;
	p.events = POLLIN;
	p.revents = 0;
	int r = poll(&p, 1, 10000);
	std::cout << "poll -> " << r << ", revents :";
	if (p.revents & POLLIN) std::cout << " POLLIN";
	if (p.revents & POLLHUP) std::cout << " POLLHUP";
	if (p.revents & POLLERR) std::cout << " POLLERR";
	std::cout << '\n';
	char buf[512];
	ssize_t n = recv(fd, buf, sizeof buf, 0);
	std::cout << "recv -> " << n;
	if (n < 0)
		std::cout << " (" << std::strerror(errno) << ")";
	if (n > 0)
		std::cout << " [" << std::string(buf, n) << "]";
	std::cout << std::endl;
	close(fd);
	return 0;
}
```

### `plein.cpp`

Fait exprès ce que le sujet note 0 (`send` en boucle sans `poll`, `errno` lu après) : observation seulement.

```cpp
// Socket non bloquant vers un pair qui ne lit plus : combien send() accepte-t-il
// avant de refuser ? On envoie des blocs de 1000 octets, sans poll, pour observer.
#include "connecte.hpp"
#include <cerrno>
#include <fcntl.h>
#include <iostream>
#include <unistd.h>

int main()
{
	int fd = connecte();
	if (fd < 0)
		return 1;
	fcntl(fd, F_SETFL, O_NONBLOCK);
	char bloc[1000];
	std::memset(bloc, 'x', sizeof bloc);
	long total = 0;
	int complets = 0;
	for (;;)
	{
		ssize_t n = send(fd, bloc, sizeof bloc, 0);
		if (n == static_cast<ssize_t>(sizeof bloc))
		{
			complets++;
			total += n;
			continue;
		}
		if (n > 0)
		{
			std::cout << "send partiel : " << n << " octets sur 1000\n";
			total += n;
			continue;
		}
		std::cout << "send -> " << n << " (" << std::strerror(errno) << ")\n";
		break;
	}
	std::cout << complets << " blocs complets, " << total << " octets acceptes en tout\n";
	close(fd);
	return 0;
}
```

### `partiel.cpp`

Variante de `plein.cpp` pour la page `messages-partiels-et-tampons` : un `poll` qui demande `POLLOUT`, **un seul** `send` de 4 Mo vers un `nc` stoppé, puis un `poll` à délai 0. Respecte la règle du sujet (`poll` avant `send`, `errno` jamais lu). Au banc : `poll -> 1, POLLOUT`, `send` → 2 625 195 octets, `poll -> 0` [testé].

```cpp
// Un poll() qui demande POLLOUT, puis UN send() de 4 Mo, puis un poll() qui n'attend pas.
#include "connecte.hpp"
#include <fcntl.h>
#include <iostream>
#include <poll.h>
#include <vector>

int	main()
{
	pollfd				p;
	std::vector<char>	gros(4000000, 'x');

	p.fd = connecte();
	if (p.fd < 0)
		return (1);
	fcntl(p.fd, F_SETFL, O_NONBLOCK);
	p.events = POLLOUT;
	std::cout << "poll -> " << poll(&p, 1, 10000) << (p.revents & POLLOUT ? ", POLLOUT" : "") << std::endl;
	std::cout << "send de " << gros.size() << " octets -> " << send(p.fd, &gros[0], gros.size(), 0) << std::endl;
	p.revents = 0;
	std::cout << "poll -> " << poll(&p, 1, 0) << (p.revents & POLLOUT ? ", POLLOUT" : "") << std::endl;
	return (0);
}
```

### `sigpipe.cpp`

Lit `errno` après `send` pour l'afficher : observation seulement.

```cpp
// Ecrire a un pair qui a disparu. Argument "ignore" : signal(SIGPIPE, SIG_IGN) d'abord.
#include "connecte.hpp"
#include <cerrno>
#include <csignal>
#include <iostream>
#include <poll.h>
#include <unistd.h>

static void ecrit(int fd, int i)
{
	ssize_t n = send(fd, "PRIVMSG\r\n", 9, 0);
	std::cout << "send " << i << " -> " << n;
	if (n < 0)
		std::cout << " (" << std::strerror(errno) << ")";
	std::cout << std::endl;
}

int main(int argc, char **argv)
{
	if (argc > 1 && std::strcmp(argv[1], "ignore") == 0)
		signal(SIGPIPE, SIG_IGN);
	int fd = connecte();
	if (fd < 0)
		return 1;
	pollfd p;
	p.fd = fd;
	p.events = POLLIN;
	poll(&p, 1, 10000);
	char c;
	std::cout << "le pair est parti : recv -> " << recv(fd, &c, 1, 0) << std::endl;
	ecrit(fd, 1);
	p.events = 0;
	poll(&p, 1, 10000);
	std::cout << "poll : POLLHUP " << ((p.revents & POLLHUP) != 0) << ", POLLERR " << ((p.revents & POLLERR) != 0) << std::endl;
	ecrit(fd, 2);
	std::cout << "toujours vivant" << std::endl;
	close(fd);
	return 0;
}
```
