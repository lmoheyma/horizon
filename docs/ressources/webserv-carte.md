# webserv : carte pédagogique (matière pour Horizon)

> Règle de cette carte (**règle anti-corrigé**, §5.B.1) : on explique HTTP, les sockets et le multiplexage, et on fait expérimenter avec des **originaux** : `curl`, `nc`, `telnet` et `siege` comme clients ; `nginx` (la référence que cite le sujet), `python3 -m http.server` et `php-cgi` comme serveurs ou CGI de comparaison. Les programmes C++98 du banc sont des **jouets qui font une seule chose** (un `bind` sur un port pris, un `poll` sur l'entrée standard, un `send` vers un pair fermé…), sans jamais les enchaîner. On ne donne **jamais** : de boucle d'événements écrite ; de parser de requête HTTP, de corps `chunked` ou de fichier de configuration ; de classe du projet (`Server`, `Client`, `Connection`, `Request`, `Response`, `Config`, `Location`, `Router`, `CgiHandler`…) ni son interface ; de lancement de CGI assemblé (`fork` + `pipe` + `dup2` + `execve` + environnement) ; de fichier de configuration pour webserv. Le découpage d'une requête et la machine à états d'une connexion restent des **questions** posées à l'étudiant. Les configurations nginx des expériences ont **une directive** à étudier chacune, sur un `server` minimal (§5.B.3).
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet **v24.1** fourni par l'auteur (version de l'intra), cité mot pour mot quand c'est entre guillemets.
> - **[fiche]** : lu dans la copie publique de la feuille de correction (capture du 2023-06-16, voir 2.1).
> - **[man]** : lu dans une man page (manpages 5.10 d'Ubuntu 22.04, celles du banc), une RFC (9110, 9112, 3875…), POSIX.1-2024, ou une documentation officielle (nginx, Python, curl) ; liens en §3.
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous ; la sortie citée est celle du banc.
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite les 2026-11-12 et 2026-11-13.
>
> **Banc de test** : image `horizon-docs-verif-webserv:22.04`, construite depuis `scripts/verifier-docs-webserv.Dockerfile` (créé pour ce projet), **amd64** (`--platform linux/amd64`, émulé par Rosetta sur un Mac à puce Apple ; le cluster est en Linux x86_64 [déduit, comme les cartes précédentes]). Ubuntu 22.04, glibc 2.35, et [testé] :
> - noyau de la VM Docker Desktop : `6.12.69-linuxkit` ; `ulimit -n` = 1 048 576 ;
> - `c++` = g++ **11.4.0** (C++98 avec `-std=c++98`) ;
> - clients : curl **7.81.0** (`7.81.0-1ubuntu1.30`), netcat-openbsd **1.218-4ubuntu1**, telnet **0.17-44build1**, siege **4.0.7** (`4.0.7-1build3`) ;
> - serveurs de comparaison : nginx **1.18.0** (`nginx-core 1.18.0-6ubuntu14.22`), Python **3.10.12** (`http.server`), PHP **8.1.2** (`php8.1-cgi 8.1.2-1ubuntu2.28`) ;
> - observation : `ss` (iproute2 5.15), `ps` (procps). `strace` a été essayé puis retiré : sous émulation amd64, il ne trace pas (« Process … runs in x32 mode ») [testé].
>
> Les trois paquets de la poche « release » de jammy sont épinglés dans le Dockerfile (netcat-openbsd, telnet, siege), comme dans le banc ft_irc ; curl, nginx, php-cgi et g++ suivent `jammy-updates` (versions ci-dessus relevées le 2026-11-12).
>
> **Contraintes des pages** (`scripts/verifier-docs.ts`) : chaque vérification lance `docker run --rm --init --platform linux/amd64 --network none horizon-docs-verif-webserv:22.04 bash --posix -c '<commande>'`, sans montage, timeout 20 s, puis une regex sur stdout+stderr. Pour ce projet, l'entrée de `BANCS` aura `plateforme: 'linux/amd64'` et `options: ['--network', 'none']` (aucune capacité). Conséquences, toutes vérifiées :
> - **Le loopback suffit** : avec `--network none`, l'interface `lo` (127.0.0.1/8, ::1) reste là ; tout client et tout serveur des expériences tournent dans le même conteneur [testé].
> - **Un serveur jouet se lance en arrière-plan dans la même commande** ; on attend qu'il écoute avec `until ss -ltn | grep -q ':8080 '; do :; done`, jamais avec une durée fixe. Une sonde `nc -z` ne convient pas : elle consomme la seule connexion d'un `nc -l` [déduit].
> - **`nc` client** : netcat-openbsd ne ferme pas la connexion à la fin de son entrée standard ; il faut `-N` (« shutdown(2) the network socket after EOF on the input »), sinon il attend que le serveur ferme [testé : `echo hi | nc 127.0.0.1 8080` vers un `nc -l` → tué par `timeout` au bout de 5 s].
> - **Les programmes C++ sont recopiés dans la commande** (`cat > /tmp/x.cpp <<'F' … F`, puis `c++ -Wall -Wextra -Werror -std=c++98`), puisque la page ne monte rien.
> - **Durées mesurées** (`temps.sh`, Annexe A, douze commandes écrites comme une page les lancerait), deux passages : trois passages : machine peu chargée, de **0,6 à 1,7 s** pour une commande qui démarre nginx, python ou compile un jouet, **3,1 à 3,3 s** pour celle qui contient un `sleep 2`, **4,6 à 4,7 s** pour les deux qui attendent volontairement (`11-expect.sh` : `curl --max-time 4` face à un `nc -l` qui ne répond jamais ; `12-408.sh` : `sleep 4` face au `client_header_timeout 2s` de nginx) ; machine chargée (d'autres conteneurs tournaient), de **1,6 à 8,6 s**, le pire étant une compilation C++ (`01-bind.sh`) [testé]. Sorties identiques aux trois passages. **Une exception** : une commande ponctuelle (nginx + trois `nc`), lancée juste après la reconstruction de l'image et pendant que d'autres agents utilisaient Docker, a pris **38,6 s** (bornée à 18 s par `timeout` à l'intérieur ; le reste est le démarrage du conteneur). Non reproduit ensuite ; le premier `docker run` après une reconstruction peut donc dépasser les 20 s du vérificateur (§5.B.13).
> - **Ce qui dépend d'une durée** (timeouts, 100-continue) n'est montré qu'avec une marge d'au moins un facteur 2 entre le délai attendu et la limite ; la regex ne porte jamais sur une durée, seulement sur ce qui a été reçu.
> - **Rien n'utilise le réseau extérieur, le socket Docker de l'hôte, `--privileged` ni une capacité.**
>
> Lancement de la carte : `./m.sh 'bash ./verif.sh'` (tout le banc, dossier monté, Annexe A) et `./temps.sh` (forme exacte des pages). Dernier passage complet : 2026-11-13.
>
> **Rosetta** : les numéros de fd et `errno` à l'intérieur de nginx sont à lire avec prudence sous émulation. Exemples relevés : un `poll` sur l'entrée standard **fermée** (`<&-`) rend `POLLIN` au lieu de `POLLNVAL` (sans doute un fichier ouvert par Rosetta qui a pris le fd 0, comme les fd 3 à 11 de la carte get_next_line [déduit]) ; nginx écrit `bind() … failed (98: Unknown error)` au lieu de « Address already in use » [testé ; cause non établie, §5.A.7]. Aucune page ne cite ces deux sorties.

---

## 1. Sujet

### 1.0 Version de l'intra : 24.1 (PDF fourni par l'auteur) [sujet]

Le PDF fait **15 pages** ; métadonnées : `CreationDate` **2026-07-23**, pdfTeX. Titre « Webserv », sous-titre « This is when you finally understand why URLs start with HTTP », « Version: 24.1 ». Résumé : « This project is about writing your own HTTP server. You will be able to test it with an actual browser. HTTP is one of the most widely used protocols on the internet. Understanding its intricacies will be useful, even if you won't be working on a website. »

| Chapitre | Titre | Page |
|---|---|---|
| I | Introduction | 2 |
| II | General rules | 3 |
| III | AI Instructions | 4 |
| IV | Mandatory part (IV.1 Requirements, IV.2 For MacOS only, IV.3 Configuration file) | 6 |
| V | Readme Requirements | 12 |
| VI | Bonus part | 13 |
| VII | Submission and peer-evaluation | 14 |

Trois copies publiques du même sujet (dépôts `Zku11y/42_Webserv`, `gilliorem/webserv`, `ytiquarton/webserv`, lus le 2026-11-12) ont la même version, la même date de création et un **texte identique** à celui de l'auteur (`pdftotext -layout` puis `diff`) ; les trois copies publiques ont la même empreinte SHA-1, le fichier de l'auteur une autre (cause non établie : filigrane, réexport ? [à vérifier]) [testé].

**Ce qui change par rapport aux projets précédents (à dire en tête de la Vue d'ensemble)** [sujet] :
- **Un programme en C++98, pas des exercices** : un exécutable `webserv`, un Makefile, des fichiers de configuration. Les règles des modules C++ (`using namespace` et `friend` à -42, forme canonique, STL réservée aux modules 08 et 09) **ne sont pas** dans ce sujet : le chapitre II ne les reprend pas [sujet ; déduit]. La STL est donc utilisable [déduit ; à confirmer par l'auteur, §5.B.8].
- **« Your program must not crash under any circumstances (even if it runs out of memory) or terminate unexpectedly. If this occurs, your project will be considered non-functional and your grade will be 0. »**
- **Un seul `poll()` (ou équivalent) pour toutes les entrées-sorties**, et la note 0 pour toute lecture ou écriture sur une socket ou un pipe sans passer par lui.
- **Pas de Norme** (C++) ; README **en anglais** (« Your README must be written in English. »), une exigence nouvelle par rapport aux cartes C.
- **On compare à NGINX** : « Please read the RFCs defining the HTTP protocol, and perform tests with telnet and NGINX before starting this project. » ; « NGINX may be used to compare headers and answer behaviours (pay attention to differences between HTTP versions). »

### 1.1 Historique (copies publiques)

Deux anciennes versions publiques ont été lues pour situer la v24.1 (§3, R2) : une sans numéro (créée le 2020-05-12, 9 pages, dépôt `cclaude42/webserv`) et la **v19** (créée le 2022-02-07, 10 pages, dépôt `Kaydooo/Webserv_42`). Écarts entre la v19 et la v24.1 [lu dans les deux textes] :

| Point | v19 (2022) | v24.1 (intra) |
|---|---|---|
| Fonctions autorisées | « htons, htonl, ntohs, ntohl, select, poll, epoll (…), kqueue (…), socket, accept, listen, send, recv, bind, connect, inet_addr, setsockopt, getsockname, fcntl » (texte extrait ; la liste paraît coupée) | liste longue (1.3) : `execve`, `pipe`, `fork`, `waitpid`, `getaddrinfo`, `socketpair`, `opendir`… ; **`inet_addr` a disparu** |
| Fichiers ordinaires | « You don't need to use poll() (or equivalent) before reading your configuration file. » | « You are not required to use poll() (or an equivalent function) for regular disk files; read() and write() on them do not require readiness notifications. » (et l'encadré « Regular disk files are exempt. ») |
| `errno` | « Checking the value of errno is strictly forbidden after a read or a write operation. » | « Checking the value of errno to adjust the server behaviour is strictly forbidden after performing a read or write operation. » |
| macOS, `fcntl` | « only as follows: fcntl(fd, F_SETFL, O_NONBLOCK); Any other flag is forbidden. » | « only with the following flags: F_SETFL, O_NONBLOCK and, FD_CLOEXEC. Any other flag is forbidden. » (voir 2.3, §5.A.4) |
| Version d'HTTP | « We will consider that NGINX is HTTP 1.1 compliant » | « The HTTP 1.0 is suggested as a reference point, but not enforced. » |
| Noms de serveur | « Setup the server_names or not. » ; « The first server for a host:port will be the default for this host:port » | « the virtual host feature is considered out of scope. But you are allowed to implement it if you want. » |
| CGI | « Because you won't call the CGI directly, use the full path as PATH_INFO. » ; « Your program should call the CGI with the file requested as first argument. » | ces deux phrases ont **disparu** ; ajout : « The full request and arguments provided by the client must be available to the CGI. » |
| Ports | « Your server must be able to listen to multiple ports (see Configuration file). » | « …to deliver different content » ; config : « Define all the interface:port pairs on which your server will listen to » |
| README, IA | absents | chapitres III et V |

Conséquence pour les pages : `PATH_INFO` et « le fichier en premier argument » ne sont plus **dans le sujet** ; on les présente d'après la RFC 3875 (concept 8), étiquetés [man], jamais [sujet]. Les dépôts et tutoriels qui suivent la v19 (server_name obligatoire, `PATH_INFO` = chemin complet) ne sont pas une référence pour la v24.1 [déduit].

### 1.2 Partie obligatoire (v24.1) [sujet]

**Tableau de rendu** (mot pour mot) :

| | |
|---|---|
| Program Name | `webserv` |
| Files to Submit | `Makefile, *.{h, hpp}, *.cpp, *.tpp, *.ipp, configuration files` |
| Makefile | `NAME, all, clean, fclean, re` |
| Arguments | `[A configuration file]` |
| External Function | « All functionality must be implemented in C++ 98. » puis la liste de 1.3 |
| Libft authorized | `n/a` |
| Description | « An HTTP server in C++ 98 » |

« You must write an HTTP server in C++ 98. Your executable should be executed as follows: `./webserv [configuration file]` ». Encadré : « Even though poll() is mentioned in the subject and evaluation sheet, you can use any equivalent function such as select(), kqueue(), or epoll(). »

**IV.1 Requirements** (liste exacte) :
- « Your program must use a configuration file, provided as an argument on the command line, or available in a default path. »
- « You cannot execve another web server. »
- « Your server must remain non-blocking at all times and properly handle client disconnections when necessary. »
- « It must be non-blocking and use only 1 poll() (or equivalent) for all the I/O operations between the clients and the server (listen included). »
- « poll() (or equivalent) must monitor both reading and writing simultaneously. »
- « You must never do a read or a write operation without going through poll() (or equivalent). »
- « Checking the value of errno to adjust the server behaviour is strictly forbidden after performing a read or write operation. »
- « You are not required to use poll() (or an equivalent function) for regular disk files; read() and write() on them do not require readiness notifications. »
- Encadré : « I/O that can wait for data (sockets, pipes/FIFOs, etc.) must be non-blocking and driven by a single poll() (or equivalent). Calling read/recv or write/send on these descriptors without prior readiness will result in a grade of 0. Regular disk files are exempt. »
- « When using poll() or any equivalent call, you can use every associated macro or helper function (e.g., FD_SET for select()). »
- « A request to your server should never hang indefinitely. »
- « Your server must be compatible with standard web browsers of your choice. »
- « NGINX may be used to compare headers and answer behaviours (pay attention to differences between HTTP versions). »
- « Your HTTP response status codes must be accurate. »
- « Your server must have default error pages if none are provided. »
- « You can't use fork for anything other than CGI (like PHP, or Python, and so forth). »
- « You must be able to serve a fully static website. »
- « Clients must be able to upload files. »
- « You need at least the GET, POST, and DELETE methods. »
- « Stress test your server to ensure it remains available at all times. »
- « Your server must be able to listen to multiple ports to deliver different content (see Configuration file). »
- Encadré : « We deliberately chose to offer only a subset of the HTTP RFC. In this context, the virtual host feature is considered out of scope. But you are allowed to implement it if you want. »

Encadrés du chapitre IV : « Please read the RFCs defining the HTTP protocol, and perform tests with telnet and NGINX before starting this project. Although you are not required to implement the entire RFCs, reading it will help you develop the required features. The HTTP 1.0 is suggested as a reference point, but not enforced. »

**IV.2 For MacOS only** : « Since macOS handles write() differently from other Unix-based OSes, you are allowed to use fcntl(). You must use file descriptors in non-blocking mode to achieve behaviour similar to that of other Unix OSes. » ; « However, you are allowed to use fcntl() only with the following flags: F_SETFL, O_NONBLOCK and, FD_CLOEXEC. Any other flag is forbidden. »

### 1.3 Fonctions externes autorisées [sujet]

Liste exacte : `execve, pipe, strerror, gai_strerror, errno, dup, dup2, fork, socketpair, htons, htonl, ntohs, ntohl, select, poll, epoll (epoll_create, epoll_ctl, epoll_wait), kqueue (kqueue, kevent), socket, accept, listen, send, recv, shutdown, chdir, bind, connect, getaddrinfo, freeaddrinfo, setsockopt, getsockname, getprotobyname, fcntl, close, read, write, waitpid, kill, signal, access, stat, open, opendir, readdir and closedir.`

Ce que la liste implique ou n'inclut pas [déduit, sauf mention] :
- **Pas d'`inet_pton`, `inet_addr`, `inet_ntoa`** : une adresse écrite dans la configuration (`127.0.0.1`) se convertit avec `getaddrinfo` (autorisé) ou à la main. Les jouets de cette carte utilisent `inet_pton` pour faire court : **à ne pas recopier**, la page le dit.
- **Pas d'`accept4`, `epoll_create1`, `sigaction`, `ppoll`** ; `socket(AF_INET, SOCK_STREAM | SOCK_NONBLOCK, 0)` reste un appel à `socket` (drapeau Linux, [man socket(2)]) : à faire valider par l'auteur avant d'en parler (§5.B.9).
- **`fcntl` est dans la liste générale**, pas seulement pour macOS ; l'encadré IV.2 restreint les drapeaux « for MacOS only ». Sous Linux, la restriction ne s'applique pas à la lettre, mais la fiche et l'usage la reprennent [à vérifier auprès de l'auteur, §5.B.9].
- **`kill`, `waitpid`, `signal`** : de quoi arrêter un CGI qui ne finit pas et ignorer `SIGPIPE` (concepts 8 et 9). **`chdir`** : de quoi lancer le CGI « in the correct directory ». **`opendir`/`readdir`/`closedir`** : le listing de répertoire. **`stat`, `access`** : savoir si une ressource existe, est un répertoire, est lisible.
- La STL et `<fstream>` ne sont pas des « external functions » : la règle générale permet « C functions » et recommande « their C++ versions » [sujet chapitre II].

### 1.4 Fichier de configuration (IV.3) [sujet]

Encadré : « You can take inspiration from the 'server' section of the NGINX configuration file. »

« In the configuration file, you should be able to: »
- « Define all the interface:port pairs on which your server will listen to (defining multiple websites served by your program). »
- « Set up default error pages. »
- « Set the maximum allowed size for client request bodies. »
- « Specify rules or configurations on a URL/route (no regex required here), for a website, among the following: »
  - « List of accepted HTTP methods for the route. »
  - « HTTP redirection. »
  - « Directory where the requested file should be located (e.g., if URL /kapouet is rooted to /tmp/www, URL /kapouet/pouic/toto/pouet will search for /tmp/www/pouic/toto/pouet). »
  - « Enabling or disabling directory listing. »
  - « Default file to serve when the requested resource is a directory. »
  - « Uploading files from the clients to the server is authorized, and storage location is provided. »
  - « Execution of CGI, based on file extension (for example .php). Here are some specific remarks regarding CGIs: »
    - « Do you wonder what a CGI is? »
    - « Have a careful look at the environment variables involved in the web server-CGI communication. The full request and arguments provided by the client must be available to the CGI. »
    - « Just remember that, for chunked requests, your server needs to un-chunk them, the CGI will expect EOF as the end of the body. »
    - « The same applies to the output of the CGI. If no content_length is returned from the CGI, EOF will mark the end of the returned data. »
    - « The CGI should be run in the correct directory for relative path file access. »
    - « Your server should support at least one CGI (php-CGI, Python, and so forth). »
- « You must provide configuration files and default files to test and demonstrate that every feature works during the evaluation. »
- « You can have other rules or configuration information in your file (e.g., a server name for a website if you plan to implement virtual hosts). »

Encadrés de fin : « If you have a question about a specific behaviour, you can compare your program's behaviour with NGINX's. We have provided a small tester. Using it is not mandatory if everything works fine with your browser and tests, but it can help you find and fix bugs. » ; « Resilience is key. Your server must remain operational at all times. » ; « Do not test with only one program. Write your tests in a more suitable language, such as Python or Golang, among others, even in C or C++ if you prefer. »

**Piège de lecture** : l'exemple `/kapouet` → `/tmp/www/pouic/toto/pouet` **retire** le préfixe de la route. Dans nginx, c'est `alias`, pas `root` : `root /tmp/www` dans `location /kapouet` cherche `/tmp/www/kapouet/pouic/toto/pouet` [testé, 2.3 ; man nginx `root` : « A path to the file is constructed by merely adding a URI to the value of the root directive »]. Le mot « rooted » du sujet ne désigne donc pas la directive `root` de nginx [déduit].

### 1.5 Bonus (chapitre VI) [sujet]

« Here are some additional features you can implement: » « Support cookies and session management (provide simple examples). » ; « Handle multiple CGI types. » Encadré : « The bonus part will only be assessed if the mandatory part is fully completed without issues. »

### 1.6 Chapitres II, III, V, VII [sujet]

- **II « General rules »** : ne jamais planter, même à court de mémoire (grade 0) ; Makefile sans relink, règles `$(NAME), all, clean, fclean, re` ; « Compile your code with c++ and the flags -Wall -Wextra -Werror » ; « Your code must comply with the C++ 98 standard and should still compile when adding the flag -std=c++98. » ; « Make sure to leverage as many C++ features as possible (e.g., choose <cstring> over <string.h>). You are allowed to use C functions, but always prefer their C++ versions if possible. » ; « Any external library and Boost libraries are forbidden. »
- **III « AI Instructions »** : même texte que les autres sujets de 2026 (carte get_next_line 1.5). Un des exemples parle de « pipes » (« I can't explain how it handles pipes ») : texte commun, pas propre à webserv.
- **V « Readme Requirements »** : `README.md` à la racine ; première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec l'usage de l'IA) ; « Any required additions will be explicitly listed below. » : **rien n'est listé** ; « Your README must be written in English. »
- **VII « Submission and peer-evaluation »** : modification en soutenance « if it is mentioned in the evaluation guidelines », même texte que get_next_line v14.3. La fiche publique (2023) n'en parle pas (2.1).

### 1.7 Ce que le sujet ne dit pas [sujet ; relu en entier]

Pour ne rien lui attribuer :
- **Quelle version d'HTTP répondre** : « HTTP 1.0 is suggested as a reference point, but not enforced », mais les navigateurs et curl envoient `HTTP/1.1` [testé : curl] ; aucune exigence sur les connexions persistantes (keep-alive), ni sur `Transfer-Encoding: chunked` **en réponse**.
- **Aucune durée** : pas de valeur de timeout (requête, CGI, connexion inactive).
- **Aucune limite** de taille d'en-tête, d'URI, de nombre de clients.
- **Aucune liste de codes de statut** : seulement « accurate ». La fiche dit « Search for the HTTP response status codes list on the internet » (2.1).
- **`HEAD`, `PUT`** : pas demandés (« at least the GET, POST, and DELETE methods »). Le tester de l'intra, lui, exige `PUT` et mentionne `HEAD` (2.2).
- **Le format des uploads** : « Clients must be able to upload files » ; rien sur `multipart/form-data`, ni sur le code à rendre, ni sur le nom du fichier stocké.
- **Ce que fait `DELETE`** sur un répertoire, un fichier protégé, un fichier absent.
- **Le « default path »** de la configuration, et ce qu'il faut faire si la configuration est invalide (la fiche, elle, pose la question, 2.1).
- **Comment un CGI se termine mal** (boucle infinie, crash, sortie vide) : la fiche le fait tester (2.1).
- **Les cookies** ne sont demandés qu'en bonus.

---

## 2. Pièges et questions de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, dossier `Cursus/Webserv` (<https://github.com/wormav/42_eval/tree/main/Cursus/Webserv>), commit unique du 2025-01-30. Une **capture d'écran** (`img/all.jpg`, 540 × 8423) de l'intra, **en anglais**, datée par ses métadonnées EXIF du **2023-06-16** (photo d'un téléphone Android), et une transcription `index.html`. La capture vient de l'intra d'un campus (42 Lausanne, d'après l'URL du dépôt visible). Je l'ai relue en entier, par tranches (en-tête, Introduction et Guidelines comprises) : elle concorde avec la transcription, à un écart près (les drapeaux, ci-dessous) [fiche]. Elle précède la v24.1 de trois ans.

Contenu [fiche] :
- **Introduction, Guidelines** : celles des autres projets (« no segfault, no other unexpected, premature, uncontrolled or unexpected termination of the program, else the final grade is 0 » ; « You should never have to edit any file except the configuration file if it exists. » ; fuites vérifiées avec « leaks, valgrind, or e_fence »).
- **Attachments** : `subject.pdf`, `tester`, `ubuntu_cgi_tester`, `cgi_tester`, `ubuntu_tester`.
- **Mandatory Part, « Check the code and ask questions »** (mot pour mot) :
  - « Launch the installation of siege with homebrew. »
  - « Ask explanations about the basics of an HTTP server. »
  - « Ask what function the group used for I/O Multiplexing. »
  - « Ask for an explanation of how does select() (or equivalent) work. »
  - « Ask if they use only one select() (or equivalent) and how they've managed the server to accept and the client to read/write. »
  - « The select() (or equivalent) should be in the main loop and should check file descriptors for read and write AT THE SAME TIME. If not, the grade is 0 and the evaluation process ends now. »
  - « There should be only one read or one write per client per select() (or equivalent). Ask the group to show you the code from the select() (or equivalent) to the read and write of a client. »
  - « Search for all read/recv/write/send on a socket and check that, if an error is returned, the client is removed. »
  - « Search for all read/recv/write/send and check if the returned value is correctly checked (checking only -1 or 0 values is not enough, both should be checked). »
  - « If errno is checked after read/recv/write/send, the grade is 0 and the evaluation process ends now. »
  - « Writing or reading ANY file descriptor without going through the select() (or equivalent) is strictly FORBIDDEN. »
  - « The project must compile without any re-link issue. If not, use the 'Invalid compilation' flag. »
  - « If any point is unclear or is not correct, the evaluation stops. »
- **Configuration** : « Search for the HTTP response status codes list on the internet. During this evaluation, if any status codes is wrong, don't give any related points. » ; « Setup multiple servers with different ports. » ; « Setup multiple servers with different hostnames (use something like: curl --resolve example.com:80:127.0.0.1 http://example.com/). » ; « Setup default error page (try to change the error 404). » ; « Limit the client body (use: curl -X POST -H "Content-Type: plain/text" --data "BODY IS HERE write something shorter or longer than body limit"). » ; « Setup routes in a server to different directories. » ; « Setup a default file to search for if you ask for a directory. » ; « Setup a list of methods accepted for a certain route (e.g., try to delete something with and without permission). »
- **Basic checks** : « Using telnet, curl, prepared files, demonstrate that the following features work properly: » « GET, POST and DELETE requests should work. » ; « UNKNOWN requests should not result in a crash. » ; « For every test you should receive the appropriate status code. » ; « Upload some file to the server and get it back. »
- **Check CGI** : « The server is working fine using a CGI. » ; « The CGI should be run in the correct directory for relative path file access. » ; tester « with the "GET" and "POST" methods » ; « You need to test with files containing errors to see if the error handling works properly. You can use a script containing an infinite loop or an error » ; « The server should never crash and an error should be visible in case of a problem. »
- **Check with a browser** : « Use the reference browser of the team. Open the network part of it, and try to connect to the server using it. » ; « Look at the request header and response header. » ; « It should be compatible to serve a fully static website. » ; « Try a wrong URL on the server. » ; « Try to list a directory. » ; « Try a redirected URL. » ; « Try anything you want to. »
- **Port issues** : « In the configuration file setup multiple ports and use different websites. Use the browser to ensure that the configuration works as expected and shows the right website. » ; « In the configuration, try to setup the same port multiple times. It should not work. » ; « Launch multiple servers at the same time with different configurations but with common ports. Does it work? If it does, ask why the server should work if one of the configurations isn't functional. Keep going. »
- **Siege & stress test** : « Use Siege to run some stress tests. » ; « Availability should be above 99.5% for a simple GET on an empty page with a siege -b on that page. » ; « Verify there is no memory leak (Monitor the process memory usage. It should not go up indefinitely). » ; « Check if there is no hanging connection. » ; « You should be able to use siege indefinitely without having to restart the server (take a look at siege -b). »
- **Bonus** : « Cookies and session » (« There is a working session and cookies system on the webserver. ») ; « CGI » (« There is more than one CGI system. »).
- **Drapeaux** : la capture montre Ok, Outstanding project, Empty work, Incomplete work, Invalid compilation, Cheat, Crash, Incomplete group, Concerning situation, Leaks, Forbidden function ; la transcription ajoute « Can't support / explain code », **absent de la capture** [fiche].

**Ce que la fiche demande et que le sujet v24.1 ne dit pas, ou dit autrement** (à étiqueter [fiche] dans les pages) :

| Point de la fiche | Le sujet v24.1 | Lecture proposée |
|---|---|---|
| « Writing or reading **ANY** file descriptor without going through the select() » | « Regular disk files are exempt. » | Le sujet (2026) est plus récent et plus précis ; la fiche date de 2023. Les pages citent les deux et disent que la fiche actuelle est à vérifier (§5.A.1). |
| « only one read or one write per client per select() » | absent | Exigence de la fiche seule ; la page multiplexage la présente comme telle. |
| « checking only -1 or 0 values is not enough, both should be checked » | absent | La fiche veut que **0** (pair fermé) et **-1** (erreur) soient traités, et le client retiré en cas d'erreur. |
| « Setup multiple servers with different **hostnames** » (`curl --resolve`) | « the virtual host feature is considered out of scope » | Contradiction frontale : la fiche de 2023 suit la v19 (`server_names`). §5.B.6. |
| « try to setup the same port multiple times. It should not work. » | absent | nginx, lui, **accepte** deux `server` sur le même port (il garde le premier et avertit) et **refuse** deux `listen` identiques dans un même `server` [testé, 2.3]. « It should not work » est donc une exigence de la fiche, pas un comportement de la référence. |
| « Launch multiple servers at the same time … with common ports » | absent | Le second processus ne peut pas `bind` (EADDRINUSE) [testé : nginx, jouet `bind`]. La fiche demande à l'étudiant d'expliquer ce qui se passe. |
| siege, « Availability should be above 99.5% », « siege -b », « no hanging connection », mémoire qui ne monte pas | « Stress test your server to ensure it remains available at all times. » | Chiffre de la fiche seule. |
| « Launch the installation of siege with homebrew » | absent | Le cluster de 2023 était sous macOS ? Sous Ubuntu, siege est un paquet apt (banc) [à vérifier, §5.A.2]. |
| CGI avec boucle infinie ou erreur ; « an error should be visible » | « A request to your server should never hang indefinitely. » | La fiche en fait un test explicite. |
| « Upload some file to the server and get it back » | « Clients must be able to upload files. » | Le « get it back » est de la fiche. |
| modification en soutenance | chapitre VII | Absente de la fiche de 2023 [à vérifier sur la fiche actuelle]. |

### 2.2 Testers

| Tester | Où | Ce qu'il fait | Remarques |
|---|---|---|---|
| **`tester`, `ubuntu_tester`** (pièces jointes de l'intra) | Pièces jointes de la fiche (2.1). Je n'ai pas l'intra : binaires lus dans des dépôts d'étudiants (`Maxenceee/webserv-42`, `hiimgabe/42-webserv`), **pas** depuis l'intra. SHA-256 : `tester` (Mach-O x86_64) `98547c4a…02f5`, `ubuntu_tester` (ELF x86-64, Go, copie de `hiimgabe/42-webserv`) `4a0cf3f0…b3b3` [à vérifier contre l'intra, §5.A.3]. | Lancé dans le banc (`--network none`, sans serveur), `ubuntu_tester http://127.0.0.1:8080` affiche sa mise en place puis échoue au premier test (« connection refused ») [testé]. Mise en place exigée (mot pour mot) : « Create a directory YoupiBanane with: a file name youpi.bad_extension, a file name youpi.bla, a sub directory called nop (a file name youpi.bad_extension in nop, a file name other.pouic in nop), a sub directory called Yeah (a file name not_happy.bad_extension in Yeah) » ; « Setup the configuration file as follow: - / must answer to GET request ONLY - /put_test/* must answer to PUT request and save files to a directory of your choice - any file with .bla as extension must answer to POST request by calling the cgi_test executable - /post_body must answer anything to POST request with a maxBody of 100 - /directory/ must answer to GET request and the root of it would be the repository YoupiBanane and if no file are requested, it should search for youpi.bad_extension files ». Ses chaînes contiennent « Test GET », « Test POST », « Test HEAD » [lu avec `strings`]. | Il exige **`PUT`**, que le sujet v24.1 ne demande pas ; ses chaînes laissent penser qu'il essaie aussi `HEAD` [déduit de `strings`, non vu en marche]. Le sujet dit « Using it is not mandatory ». À présenter comme un outil, pas comme la spécification (§5.B.7). La copie `ubuntu_tester` de `Maxenceee/webserv-42` est un fichier texte « 404: Not Found » : il faut vérifier ce qu'on télécharge [testé]. |
| **`cgi_tester`, `ubuntu_cgi_tester`** | idem ; `ubuntu_cgi_tester` : ELF x86-64, Go, SHA-256 `dced1c6e…a36e` | Un CGI de test. Lancé à la main dans le banc [testé] : sans `REQUEST_METHOD` → « cgi: no REQUEST_METHOD in environment » ; GET → `Status: 200 OK`, `Content-Type: text/html; charset=utf-8`, corps vide ; POST `abcdef` avec `CONTENT_LENGTH=6` → corps **`ABCDEF`** (mis en majuscules) ; sans `PATH_INFO` → `Status: 500 Internal Server Error`, « PATH_INFO not found » ; `CONTENT_LENGTH=3` et 6 octets envoyés → `ABC` ; **sans `CONTENT_LENGTH`**, il lit jusqu'à EOF : si l'entrée ne se ferme jamais, il ne répond jamais (tué par `timeout` à 3 s). | Montre concrètement « the CGI will expect EOF » et l'intérêt de `CONTENT_LENGTH`. Lancé avec `env -i` et un pipe, pas par un serveur (§5.B.4). |

Autres testers publics (pas lus) : nombreux dépôts « webserv tester » d'étudiants ; aucun n'a été vérifié ; ils ne sont pas cités [à vérifier si une page veut en recommander un].

### 2.3 Pièges : confirmés ou infirmés

Toutes les lignes sont **[testé]** au banc (Annexe A, `verif.sh`, nginx 1.18.0, curl 7.81.0), sauf mention. « nginx » = la référence que cite le sujet, dans une configuration minimale (`root /tmp/www`, une directive de plus quand c'est dit). La colonne de droite dit ce que la référence **ne** tranche **pas** : nginx n'est pas la norme, la RFC l'est.

**Sockets et multiplexage**

| Cas | Observé | Pourquoi c'est un piège |
|---|---|---|
| `bind` sur un port où un `nc -l` écoute | `-1 (Address already in use)`, **même avec `SO_REUSEADDR`** ; sur `0.0.0.0:8080` aussi ; sur `127.0.0.2:8080` : `0 (ok)` | `SO_REUSEADDR` n'autorise pas deux écoutes sur la même adresse : « a socket may bind, except when there is an active listening socket bound to the address » [man socket(7)]. Tout `127.x.y.z` est du loopback : deux « interfaces » différentes pour un même port. |
| Redémarrer juste après avoir servi un client | Un serveur python qui ferme **en premier** laisse `TIME-WAIT 127.0.0.1:9080` ; puis `bind` → EADDRINUSE **avec ou sans** `SO_REUSEADDR` si le serveur précédent ne l'avait pas mis ; si le serveur précédent l'avait mis, `bind` sans → EADDRINUSE, avec → `0 (ok)` ; si c'est le **client** qui ferme en premier, le `TIME-WAIT` est de son côté et le port du serveur est libre | Le classique « Address already in use » au relancement. Sous Linux, le `SO_REUSEADDR` doit être mis **par les deux** sockets (l'ancienne et la nouvelle) [testé ; man socket(7), NOTES : « Linux will allow port reuse only with the SO_REUSEADDR option when this option was set both in the previous program that performed a bind(2) to the port and in the program that wants to reuse the port »]. Le délai après fermeture est dans ip(7) : « A TCP local socket address that has been bound is unavailable for some time after closing, unless the SO_REUSEADDR flag has been set » [man ; relu le 2026-11-13, man-pages 5.10]. |
| `listen` sans `accept` | `curl -v` affiche « Connected to 127.0.0.1 », puis « Operation timed out after 2002 milliseconds with 0 bytes received » ; `ss` montre la connexion établie côté noyau et la file d'attente du `LISTEN` à 1 | La poignée de main TCP est faite par le noyau ; `accept` ne fait que **retirer** une connexion de la file (« backlog ») [man listen(2) : « the queue of pending connections »]. Un serveur qui n'appelle pas `accept` « pend » sans erreur côté client. |
| `localhost` | `getent ahosts localhost` → `::1` et `127.0.0.1` | `getaddrinfo("localhost")` rend **deux** adresses ; une configuration qui écoute sur `localhost` doit choisir [déduit]. |
| `htons(8080)` | `8080 = 0x1f90`, en mémoire `90 1f` ; `htons(8080) = 36895`, en mémoire `1f 90` (amd64, petit-boutiste) | Le port dans `sockaddr_in` est en ordre réseau [man byteorder(3)]. Oublier `htons` fait écouter sur 36895. |
| `poll` sur un pipe qui a des données puis s'est fermé | `printf abc \| ./attente` → `poll -> 1, revents : POLLIN POLLHUP` | `POLLHUP` n'empêche pas de lire ce qui reste : « Subsequent reads from the channel will return 0 (end of file) only after all outstanding data in the channel has been consumed » [man poll(2)]. |
| `poll` sur un **fichier ordinaire** ou `/dev/null` | `./attente 100 < fichier` → `POLLIN` immédiatement | « Regular files shall always poll TRUE for reading and writing. » [POSIX poll]. D'où l'exemption du sujet : `poll` n'apprend rien sur un fichier. Et `epoll_ctl` le refuse : « EPERM … if fd refers to, for example, a regular file or a directory » [man epoll_ctl(2)]. |
| `poll` qui expire | `sleep 3 \| ./attente 200` → `poll -> 0` (le pipe reste ouvert et vide pendant les 200 ms du délai) | 0 = aucun fd prêt dans le délai : c'est ainsi qu'une boucle peut vérifier des timeouts sans bloquer [man poll(2)]. |
| `read` sur un fd en `O_NONBLOCK` sans données | `sleep 2 \| ./nonbloc` → `read -> -1 (errno : Resource temporarily unavailable)` ; avec données → 3 ; pipe fermé → 0 | Le -1/EAGAIN est la raison d'être de `poll` : sans lui, on boucle à vide. Le sujet interdit de lire `errno` après `read`/`write` : on ne peut pas « essayer et voir » [sujet ; déduit]. |
| `send` non bloquant vers un pair qui ne lit pas | `socketpair` : `send(100000) -> 100000`, puis `-> 36544` (envoi **partiel**), puis `-1 (Resource temporarily unavailable)` ; 236 544 octets acceptés au total (amd64 émulé ; le chiffre dépend du noyau) | `send` peut prendre **moins** que demandé ; `POLLOUT` dit qu'on peut écrire, pas combien : « a write larger than the available space in a socket or pipe will still block (unless O_NONBLOCK is set) » [man poll(2)]. Où garder la suite de la réponse : question pour l'étudiant. |
| `recv` quand le pair a écrit puis fermé | `recv -> 3`, puis `recv -> 0` | 0 = « orderly shutdown » [man recv(2)]. La fiche : « checking only -1 or 0 values is not enough, both should be checked ». |
| `send` vers un pair fermé | **exit 141** (tué par `SIGPIPE`, rien d'affiché après « send… ») ; avec `signal(SIGPIPE, SIG_IGN)` ou `MSG_NOSIGNAL` : `send -> -1 (errno : Broken pipe)`, exit 0 | « the process will also receive a SIGPIPE unless MSG_NOSIGNAL is set » [man send(2)]. Un client qui ferme son navigateur pendant la réponse **tue** un serveur qui n'a rien prévu : grade 0 (« must not crash ») [sujet ; déduit]. Même mécanisme que pipex (`pipe-et-fd-a-fermer`). |
| `fcntl(fd, F_SETFL, FD_CLOEXEC)` | rend **0** mais le drapeau close-on-exec reste **0** ; `fcntl(fd, F_SETFD, FD_CLOEXEC)` le met à 1 | `FD_CLOEXEC` est un drapeau de **descripteur** (`F_SETFD`), pas d'état de fichier : « On Linux, this command [F_SETFL] can change only the O_APPEND, O_ASYNC, O_DIRECT, O_NOATIME, and O_NONBLOCK flags » [man fcntl(2)]. La liste du sujet macOS (« F_SETFL, O_NONBLOCK and, FD_CLOEXEC ») ne permet donc pas, à la lettre, de poser `FD_CLOEXEC` (§5.A.4). |
| `select` et les gros numéros de fd | non testé | « glibc … makes fd_set a fixed-size type, with FD_SETSIZE defined as 1024 » [man select(2)] : au-delà du fd 1023, `select` ne convient plus ; `poll` n'a pas cette limite [man]. |
| `select`/`poll` « prêt » mais la lecture bloque | non testé | « select() may report a socket file descriptor as "ready for reading", while nevertheless a subsequent read blocks … Thus it may be safer to use O_NONBLOCK on sockets that should not block » [man select(2), BUGS]. D'où « non-blocking » **et** `poll` dans le sujet. |
| Socket rendue par `accept` | non testé (Linux) | « On Linux, the new socket returned by accept() does not inherit file status flags such as O_NONBLOCK » [man accept(2)] : chaque socket client doit être passée en non bloquant elle-même. |

**HTTP : ce que les clients envoient** (capturé par un `nc -l`)

| Cas | Observé | Pourquoi c'est un piège |
|---|---|---|
| `curl http://127.0.0.1:8080/dossier/page.html?x=1` | `GET /dossier/page.html?x=1 HTTP/1.1␍␊Host: 127.0.0.1:8080␍␊User-Agent: curl/7.81.0␍␊Accept: */*␍␊␍␊` | Chaque ligne finit par **CRLF** ; l'en-tête finit par une ligne vide ; la requête de curl est **HTTP/1.1** même si le sujet suggère 1.0. Le `?x=1` fait partie de la cible, pas du chemin du fichier. |
| `curl -d 'nom=Ada&age=36'` | `POST`, `Content-Length: 14`, `Content-Type: application/x-www-form-urlencoded`, puis le corps **sans CRLF final** | Le corps se lit au nombre d'octets, pas à la ligne [RFC 9112 §6]. |
| `curl -H 'Transfer-Encoding: chunked' --data-binary @f` | pas de `Content-Length` ; corps `e␍␊ligne1␊ligne2␊␍␊0␍␊␍␊` | Taille en **hexadécimal** (`e` = 14), données, CRLF, …, `0` puis ligne vide [RFC 9112 §7.1]. Les `␊` **dans** les données ne sont pas des fins de morceau. |
| `curl -F fichier=@petit -F titre=essai` | `Content-Type: multipart/form-data; boundary=------------------------568ecfc6…`, `Content-Length: 313` (307 dans la page `uploads`, fichier `bonjour\n` et deux champs : le nombre dépend du fichier), puis des parties séparées par `--` + boundary, chacune avec `Content-Disposition: form-data; name="fichier"; filename="petit"` | C'est ce qu'envoie un formulaire d'upload ; le contenu du fichier est **au milieu** du corps. Le sujet ne dit pas s'il faut le découper (concept 7). |
| `curl --resolve exemple.com:8080:127.0.0.1 http://exemple.com:8080/` | se connecte à 127.0.0.1, envoie `Host: exemple.com:8080` | Ce que fait le test « different hostnames » de la fiche : seul l'en-tête `Host` change. |
| `curl -X DELETE …`, `curl -T fichier URL/` | `DELETE /fichier.txt HTTP/1.1` ; `PUT /petit HTTP/1.1` | `-T` fait un **PUT**, pas un POST. |
| `curl http://127.0.0.1:8080/a/../../etc/passwd` | curl envoie `GET /etc/passwd` | curl **normalise** les `..` : tester une traversée de répertoire demande `--path-as-is` (nginx rend alors 400) ; sans, nginx rend 404 sur `/etc/passwd` sous sa racine. |
| Corps de plus de 1 Mio (`--data-binary` de 1 048 577 octets) | curl envoie `Expect: 100-continue` ; un serveur python qui ne répond pas `100 Continue` reçoit le corps **1,01 à 1,02 s** après l'en-tête ; à 1 048 576 octets, pas d'`Expect` ; `curl -T` envoie `Expect` quelle que soit la taille, même pour 8 octets [testé, page `uploads`] | Un serveur qui ne connaît pas `Expect` reçoit le corps avec une seconde de retard : pas de bug, mais une attente visible [RFC 9110 §10.1.1 : « such a client MAY proceed to send the content even if it has not yet received a response » ; manuel curl, `--expect100-timeout` : « By default curl waits one second »]. Le seuil (1 Mio) est celui de curl 7.81 ; d'autres versions diffèrent [à vérifier]. |
| `telnet` avec `printf 'GET / HTTP/1.0\r\n\r\n'` en entrée | le serveur reçoit `\r \0 \r \n` à chaque fin de ligne | Le protocole telnet transforme le CR. Avec `printf '…\n\n'`, il envoie bien `\r\n` ; le journal d'accès de nginx note `400` dans le premier cas, `200` dans le second : telnet nourri par un tube quitte avant d'afficher la réponse [testé, page `tester-son-serveur`]. Au clavier, Entrée envoie CRLF [déduit]. |

**HTTP : ce que répond nginx** (requêtes écrites à la main avec `printf … | nc -N`)

| Requête | nginx 1.18 | Ce que dit la RFC |
|---|---|---|
| `GET / HTTP/1.1` + `Host: x` | `200 OK`, `Content-Length: 8`, `Connection: keep-alive` | — |
| `GET / HTTP/1.1` **sans** `Host` | `400 Bad Request`, `Connection: close` | « A server MUST respond with a 400 (Bad Request) status code to any HTTP/1.1 request message that lacks a Host header field » [RFC 9112 §3.2]. |
| `GET / HTTP/1.0` sans `Host` | `200 OK`, `Connection: close` | HTTP/1.0 ne définit pas d'en-tête `Host` (absent de la liste du §10 de la RFC 1945) et ferme après la réponse (« closed by the server after sending the response », RFC 1945 §1.3) [man]. La réponse dit pourtant `HTTP/1.1`. |
| Lignes finies par `\n` seul | `200 OK` | « a recipient MAY recognize a single LF as a line terminator and ignore any preceding CR » [RFC 9112 §2.2]. |
| Deux en-têtes `Host` | `400 Bad Request` | « …and to any request message that contains more than one Host header field line » [RFC 9112 §3.2]. |
| Méthode inconnue `FOO` | **`405 Not Allowed`**, sans `Allow` | La RFC conseille **501** : « An origin server that receives a request method that is unrecognized or not implemented SHOULD respond with the 501 (Not Implemented) status code » [RFC 9110 §9.1]. nginx s'en écarte. |
| Méthode en minuscules `get` | `400 Bad Request` | « The method token is case-sensitive » [RFC 9110 §9.1]. |
| `POST /` (fichier statique) | `405 Not Allowed`, **sans en-tête `Allow`** | « The origin server MUST generate an Allow header field in a 405 response » [RFC 9110 §15.5.6]. nginx ne le fait pas : « compare with NGINX » a ses limites. |
| `DELETE /index.html` (sans module DAV) | `405 Not Allowed` | Statique = lecture seule chez nginx. |
| `GET / HTTP/2.0` | `505 HTTP Version Not Supported` | [RFC 9110 §15.6.6]. |
| `Content-Length: abc` | `400 Bad Request`, `Connection: close` | « the server MUST respond with a 400 (Bad Request) status code and then close the connection » [RFC 9112 §6.3]. |
| `n importe quoi` | `400 Bad Request` | Une ligne de requête invalide ne fait pas planter la référence. Python 3.10 (`http.server`) y répond sans ligne de statut, par le seul corps HTML, à la manière d'HTTP/0.9 [testé, page `robustesse` ; non montré dans la page]. |
| `HEAD /` | `200 OK`, `Content-Length: 8`, pas de corps | Les chaînes du tester de l'intra mentionnent `HEAD` (2.2). |
| `POST` de 20 octets, `client_max_body_size 10` | `413 Request Entity Too Large`, `Connection: close` | Le nom actuel est « 413 Content Too Large » [RFC 9110 §15.5.14] ; nginx 1.18 garde l'ancien. |
| `Transfer-Encoding: gzip` | `501 Not Implemented` | « A server that receives a request message with a transfer coding it does not understand SHOULD respond with 501 (Not Implemented) » [RFC 9112 §6.1]. |
| `GET /dossier` (répertoire, sans `/` final) | `301 Moved Permanently`, `Location: http://x:8080/dossier/` | Sans la redirection, les liens relatifs de la page d'index seraient faux [déduit]. |
| `GET /vide/` (répertoire sans index, `autoindex off`) | `403 Forbidden` | — |
| `GET /absent` | `404 Not Found` | — |
| `GET /../../etc/passwd` | `400 Bad Request` | nginx refuse de sortir de la racine. |
| `GET /mon%20fichier.txt` | `200 OK` (le fichier `mon fichier.txt`) | La cible est **décodée** (`%20` → espace) avant de chercher le fichier. |
| `GET /index.html?x=1` | `200 OK` | La query ne fait pas partie du nom de fichier. |
| En-tête de 10 000 octets | `400 Bad Request` | Limite de nginx (`large_client_header_buffers`) ; la RFC ne fixe pas de limite. |
| URI de 10 000 octets | `414 Request-URI Too Large` | « MUST respond with a 414 (URI Too Long) » au-delà de ce qu'on veut lire [RFC 9112 §3]. |
| Deux requêtes dans un seul envoi | deux réponses, dans l'ordre (`200`, puis `404`) | Un `recv` peut contenir **plus d'une** requête (pipelining) : « it MUST send the corresponding responses in the same order that the requests were received » [RFC 9112 §9.3.2]. Comment ne pas perdre la seconde : question pour l'étudiant. |
| Requête envoyée en deux morceaux (`GET / HT`, pause, la suite) | `200 OK` | Un `recv` peut contenir **moins** qu'une requête. |
| En-tête jamais terminé, `client_header_timeout 2s` | connexion fermée **sans aucun octet** reçu ; le journal d'accès note `"GET / HTTP/1.1" 408 0` | La documentation de nginx dit « the request is terminated with the 408 (Request Time-out) error » : le 408 est **journalisé, pas envoyé** par nginx 1.18. La RFC permet les deux : « A client or server that wishes to time out SHOULD issue a graceful close » [RFC 9112 §9.5]. |
| `curl -v URL1 URL2` | « Re-using existing connection! (#0) » ; avec `--http1.0`, « Closing connection 0 » puis une nouvelle connexion (#1) | HTTP/1.1 garde la connexion par défaut [RFC 9112 §9.3] ; le serveur doit savoir **où finit** sa réponse (Content-Length) pour que ça marche. |

**Longueur de la réponse** (serveur python qui envoie une réponse puis garde la connexion 3 s)

| Réponse envoyée | curl |
|---|---|
| `HTTP/1.1 200 OK` + ligne vide + `bonjour\n`, **sans** `Content-Length` | affiche `bonjour`, puis attend la fermeture : `exit 28` (timeout) |
| même chose avec `Content-Length: 8` | `bonjour`, `exit 0` aussitôt (70 ms, puis 302 ms au second passage) |
| `Content-Length: 20` pour 8 octets | `bonjour`, puis attend les 12 octets manquants : `exit 28` |

C'est le « never hang » vu du client : une réponse dont la longueur est fausse ou absente, sur une connexion qu'on ne ferme pas, fait attendre le navigateur [déduit].

**Corps de requête** (nginx avec `dav_methods PUT DELETE` et `client_max_body_size 10`, pour qu'il lise et range le corps)

| Requête | nginx 1.18 | Remarque |
|---|---|---|
| `PUT /a.txt`, `Content-Length: 5`, `abcde` | `201 Created`, `Location: http://x:8080/a.txt` | — |
| le même `PUT` une seconde fois | `204 No Content`, **sans** `Content-Length` | « A server MUST NOT send a Content-Length header field in any response with a status code of … 204 (No Content) » [RFC 9110 §8.6]. |
| `PUT /b.txt` en chunked `3␍␊abc␍␊4␍␊defg␍␊0␍␊␍␊` | `201`, fichier `abcdefg` (7 octets) | Le corps stocké est **dé-chunké**. |
| chunked de 20 octets (`14␍␊…`) | `413` | La limite s'applique au corps décodé, sans `Content-Length` pour l'annoncer. |
| taille de morceau `zz` | `400 Bad Request` | — |
| `Content-Length: 3` **et** `Transfer-Encoding: chunked` | `201`, fichier `abc`, **`Connection: keep-alive`** | La RFC : traiter selon `Transfer-Encoding`, et « Regardless, the server MUST close the connection after responding to such a request » [RFC 9112 §6.1]. nginx 1.18 ne ferme pas. |
| `PUT /f.txt` sans corps ni longueur | `500 Internal Server Error` (« PUT request body must be in a file ») | Bizarrerie de la référence ; un corps absent vaut longueur zéro [RFC 9112 §6.3, point 7]. |
| `DELETE /a.txt`, puis encore | `204 No Content`, puis `404 Not Found` | — |
| `DELETE` dans un répertoire sans droit d'écriture (`chmod 555`) | `403 Forbidden` | Le worker de nginx tourne sous `nobody` ; le droit d'effacer est celui du **répertoire** [déduit]. C'est le « with and without permission » de la fiche. |
| corps annoncé à 8 octets, 3 envoyés, puis plus rien (`client_body_timeout 2s`) | **aucun octet** reçu ; journal d'accès : `"PUT /x HTTP/1.1" 408 0` | Le serveur ne peut pas savoir que le client a fini : il attend, d'où un timeout ; comme pour l'en-tête, nginx 1.18 journalise 408 sans l'envoyer. |

**Configuration** (nginx, une directive à la fois)

| Directive | Observé | Pourquoi c'est un piège |
|---|---|---|
| `location /kapouet { root /tmp/www; }` | `GET /kapouet/pouic/toto/pouet` → 404, nginx a cherché `/tmp/www/kapouet/pouic/toto/pouet` | « A path to the file is constructed by merely adding a URI to the value of the root directive » [nginx] : l'exemple du sujet n'est pas `root`. |
| `location /kapouet/ { alias /tmp/www/; }` | même requête → `pouet` | `alias` remplace le préfixe : c'est l'exemple du sujet. |
| `autoindex on` | `GET /pouic/` → page `Index of /pouic/` avec `../` et `toto/` ; `GET /dossier/` (qui a un `index.html`) → 200, l'index | L'index a priorité sur le listing [nginx : « Usually a request is passed to the ngx_http_autoindex_module module when the ngx_http_index_module module cannot find an index file »]. |
| `index page.txt` | `/dossier/` → 200 `text/plain` ; `/` (pas de `page.txt`) → 403 | Sans fichier d'index et sans listing : 403, pas 404. |
| `error_page 404 /perdu.html` | corps `perso`, code **404** conservé | Une page d'erreur personnalisée garde le code d'erreur. |
| `location /ancien { return 301 /dossier/; }` | `301`, `Location: http://127.0.0.1:8080/dossier/` ; `curl -L` → 200 après 1 redirection | — |
| `limit_except GET { deny all; }` | `POST` et `DELETE` → **403**, `GET` → 200 | nginx répond 403 (accès refusé), pas 405 ; « try to delete something with and without permission » (fiche) ne dit pas lequel. La RFC réserve 405 à une méthode « known by the origin server but not supported by the target resource » [RFC 9110 §15.5.6]. |
| Types MIME (`include mime.types`) | `.html` → `text/html`, `.css` → `text/css`, `.png` → `image/png`, extension inconnue → `text/plain` | `text/plain` vient du `default_type` par défaut de nginx ; la configuration livrée par Ubuntu (`/etc/nginx/nginx.conf`, ligne 26) met `default_type application/octet-stream;` [testé]. Un mauvais `Content-Type` = page affichée en texte brut dans le navigateur. |
| Deux `server`, ports 8080 et 8081 | `site A`, `site B` | Le « multiple ports to deliver different content » du sujet. |
| Deux `server` sur le même `listen 127.0.0.1:8080` | nginx démarre, avertit `conflicting server name "" on 127.0.0.1:8080, ignored`, le premier répond | nginx accepte ; la fiche dit « It should not work » (2.1). |
| Même `listen` deux fois dans un `server` | `nginx: [emerg] a duplicate listen 127.0.0.1:8080`, exit 1 | — |
| `server_name exemple.com` sur un second `server` | sans `Host` connu → `defaut` ; `--resolve exemple.com` → `exemple` ; `Host: autre.org` → `defaut` | nginx choisit le `server` par l'en-tête `Host`, et le premier par défaut [nginx, « How nginx processes a request »]. Hors sujet en v24.1. |
| `listen 0.0.0.0:8080` **et** `listen 127.0.0.1:8080` | **une seule** socket en `LISTEN` (`0.0.0.0:8080`) ; la requête sur 127.0.0.1 va au second `server` | nginx « will bind() only to *:port … the getsockname() system call will be made in this case to determine the address that accepted the connection » [nginx `listen`]. Deux `bind` séparés auraient échoué (EADDRINUSE, comme le jouet `bind` en tête de 2.3) [déduit]. |
| Deux nginx sur le même port | le second : `bind() to 127.0.0.1:8080 failed (98: …)`, puis `still could not bind()`, exit 1 | Réponse à « Launch multiple servers … with common ports » : le second ne peut pas écouter. |

**Charge** (siege 4.0.7)

| Cas | Observé | Remarque |
|---|---|---|
| `siege -b -c 10 -r 50` sur un `index.html` vide servi par nginx | `"transactions": 500`, `"availability": 100.00`, `"failed_transactions": 0`, en 0,2 à 0,4 s ; il reste des sockets en `TIME-WAIT`, en nombre variable (~500 ici, 2 à 46 dans les essais de la page `tester-son-serveur`, nombre non cité) | siege 4.0.7 rend un **résumé JSON** ; `connection = close` et `protocol = HTTP/1.1` par défaut (`siege -C`) : une connexion par requête. `siege -C` affiche aussi `concurrent users: 25`, alors que `--help` dit « default is 10 » [testé ; non tranché, non cité]. |
| Serveur python qui ferme une connexion sur dix sans répondre, `siege -b -c 1 -r 50` | `"transactions": 45`, `"availability": 90.00`, `"failed_transactions": 5` | Ce que mesure « Availability » : la part de requêtes que siege ne compte pas comme des échecs. Un 404 compte comme transaction (100 %, avec `successful_transactions: 0`) ; un 500 ou une coupure comptent comme échecs [testé, page `tester-son-serveur`]. La fiche demande plus de 99,5 %. |
| `-t` (durée) | non utilisé | Une page ne doit pas dépendre d'une durée : `-r` (répétitions) et `-c` (clients) bornent le test. |

**CGI**

| Cas | Observé | Pourquoi c'est un piège |
|---|---|---|
| `python3 -m http.server --cgi`, `GET /cgi-bin/env.py/chemin/en/plus?x=1&y=deux` | `REQUEST_METHOD=GET`, `SCRIPT_NAME=/cgi-bin/env.py`, `PATH_INFO=/chemin/en/plus`, `PATH_TRANSLATED=/tmp/site/chemin/en/plus`, `QUERY_STRING=x=1&y=deux`, `SERVER_PROTOCOL=HTTP/1.0`, `GATEWAY_INTERFACE=CGI/1.1`, `CONTENT_LENGTH=` (vide), `HTTP_USER_AGENT=curl/7.81.0` ; `argv=['/tmp/site/cgi-bin/env.py']` ; **pas** de `HTTP_X_ESSAI` pour l'en-tête `X-Essai` envoyé ; `HTTP_COOKIE` et `HTTP_REFERER` passés vides, **pas** de `HTTP_HOST` [testé, page `cgi`] | La RFC demande de passer les en-têtes en `HTTP_*` (« The server SHOULD set meta-variables specific to the protocol », RFC 3875 §4.1.18) ; Python n'en passe que quelques-uns. La référence n'est pas complète. |
| même serveur, `POST` `a=1&b=2` | `REQUEST_METHOD=POST`, `CONTENT_LENGTH=7`, `CONTENT_TYPE=application/x-www-form-urlencoded`, le script lit `a=1&b=2` sur son entrée standard | Le corps arrive sur **stdin**, sa taille dans `CONTENT_LENGTH` [RFC 3875 §4.2]. |
| Un script qui lit **tout** stdin sur un `GET` (`toutlire.py`) | la requête ne finit pas : `curl --max-time 2` → `exit 28` après 2,1 s (la première version d'`env.py` avait fait pendre le conteneur entier) ; même en `POST` (`abc`), Python 3.10 ne donne pas d'EOF après le corps [testé, page `cgi`] | Python branche la socket du client sur le stdin du CGI : EOF n'arrive que si le client ferme [déduit du comportement ; doc Python non relue sur ce point]. « the script MUST NOT attempt to read more than CONTENT_LENGTH bytes » [RFC 3875 §4.2]. C'est aussi pourquoi le sujet veut un EOF côté CGI. |
| Répertoire courant du CGI | Python : `cwd=/tmp/site` (le dossier du **serveur**, pas `cgi-bin/`) ; `php-cgi` lancé depuis `/` : `cwd=/tmp/s` (le dossier du **script**) | « The current working directory for the script SHOULD be set to the directory containing the script » [RFC 3875 §7.2] ; le sujet et la fiche l'exigent. Python ne le fait pas ; php-cgi le fait de lui-même. |
| Réponse de Python | `HTTP/1.0 200 Script output follows`, pas de `Content-Length` ; une ligne `Status:` du script passe comme un simple en-tête, derrière ce 200 ; au banc, en root, Python lance ses CGI sous `nobody` : un script dans un dossier `mktemp -d` (700) échoue en `execve` (`Permission denied`) [testé, page `cgi`] | Python envoie le 200 **avant** d'exécuter le script : « CGI scripts run by the CGIHTTPRequestHandler class cannot execute redirects (HTTP code 302), because code 200 (script output follows) is sent prior to execution » [doc Python]. Un script qui échoue (`exit 1`, aucune sortie) donne aussi `200 Script output follows`. |
| Script en boucle infinie | `curl --max-time 2` : `exit 28` après 2,1 s ; le script tourne encore | La référence pend : le sujet (« never hang ») et la fiche (« infinite loop ») demandent mieux. La RFC : « the server MAY terminate the script process » après un timeout [RFC 3875 §6.1]. |
| `php-cgi` sans `REDIRECT_STATUS` | « **Security Alert!** The PHP CGI cannot be accessed directly. » | `cgi.force_redirect` est à `On` par défaut dans PHP (`php-cgi -i` ; la ligne du `php.ini` d'Ubuntu est commentée, corrigé le 2026-11-13) ; il faut `REDIRECT_STATUS` dès que `REQUEST_METHOD` (ou `GATEWAY_INTERFACE`) est dans l'environnement ; avec `SCRIPT_FILENAME` seul, php-cgi exécute le script [testé, page `cgi`]. Piège classique de qui choisit php-cgi. |
| `php-cgi` avec `REDIRECT_STATUS=200`, `SCRIPT_FILENAME`, `QUERY_STRING=x=1` | `Content-type: text/html; charset=UTF-8`, ligne vide, `methode=GET x=1` | Un CGI répond **des en-têtes CGI**, pas une réponse HTTP : pas de ligne de statut [RFC 3875 §6]. |
| `php-cgi` en POST avec `CONTENT_LENGTH=4` / sans | `a=42` / `a=-` (corps ignoré) | php-cgi ne lit le corps que si `CONTENT_LENGTH` est là. |
| `php-cgi` sur un fichier absent | en mode CGI (`REQUEST_METHOD` et `REDIRECT_STATUS` posés) : `Status: 404 Not Found` puis « No input file specified. » ; avec `SCRIPT_FILENAME` seul : `Status: 404 Not Found` sans corps [testé, page `cgi`] | Le CGI choisit le code par un en-tête **`Status:`** [RFC 3875 §6.3.3] ; le serveur doit en faire la ligne de statut. |
| `ubuntu_cgi_tester` sans `CONTENT_LENGTH`, entrée jamais fermée | ne répond jamais (tué à 3 s) ; même entrée close : `ABCDEF` | « the CGI will expect EOF as the end of the body » [sujet], vérifié sur le CGI de l'intra (2.2). |

### 2.4 Questions de soutenance

Tirées de la fiche (« Ask… ») ou de ses tests ; chacune renvoie à un concept.
1. « Ask explanations about the basics of an HTTP server. » → concepts 1, 4.
2. « Ask what function the group used for I/O Multiplexing » et « how does select() (or equivalent) work » → concept 3.
3. « Ask if they use only one select() … and how they've managed the server to accept and the client to read/write » ; « show you the code from the select() … to the read and write of a client » → concepts 2, 3.
4. Retours de `read`/`recv`/`write`/`send` : -1 **et** 0, client retiré ; jamais `errno` → concepts 3, 9.
5. Codes de statut « accurate » ; « UNKNOWN requests should not result in a crash » → concepts 4, 5.
6. Même port deux fois, deux serveurs sur des ports communs → concepts 2, 6.
7. CGI : répertoire courant, GET et POST, boucle infinie, script en erreur → concept 8.
8. siege : disponibilité, mémoire, connexions qui pendent → concepts 9, 10.

Questions **ajoutées par la carte** (pas dans la fiche, à poser dans les pages) :
- Que se passe-t-il si `recv` rend la moitié d'une requête ? Une requête et demie ? [testé : nginx gère les deux]
- Un client ferme pendant que tu lui envoies une grosse réponse : qu'est-ce qui empêche ton serveur de mourir ? [`SIGPIPE`, testé]
- Comment ton serveur sait-il qu'il a reçu tout le corps ? Et s'il est `chunked` ?
- Où vont les octets que `send` n'a pas pris ?
- Pourquoi un `poll` sur un fichier ordinaire ne sert à rien ?

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet webserv v24.1 | PDF de l'intra (fourni par l'auteur) ; copies publiques identiques (1.0) | Exigences exactes | Source primaire. |
| R2 | Anciennes versions publiques du sujet (v19 de 2022, version de 2020) | `Kaydooo/Webserv_42` (`subject_files/en.subject.pdf`), `cclaude42/webserv` (`en.subject.pdf`) | Ce qui a changé (1.1) | **Pour la carte seulement** : expliquer pourquoi tant de dépôts et de tutoriels parlent de `server_name` et de `PATH_INFO` = chemin complet. Pas cité dans les pages. |
| R3 | Feuille de correction (copie wormav, capture 2023-06-16) | <https://github.com/wormav/42_eval/tree/main/Cursus/Webserv> | Tests de la soutenance (2.1) | Seule copie publique trouvée ; antérieure à la v24.1. |
| R4 | RFC 9112, « HTTP/1.1 » (juin 2022) | <https://www.rfc-editor.org/rfc/rfc9112> | §2 format d'un message (CRLF, ligne vide), §3 ligne de requête et `Host`, §6 longueur du corps (`Content-Length`, `Transfer-Encoding`, §6.3 l'algorithme en 7 points), §7.1 `chunked`, §9 connexions persistantes, pipelining, timeouts | La RFC que « the RFCs defining the HTTP protocol » du sujet désigne aujourd'hui pour HTTP/1.1 [déduit]. Texte de rfc-editor.org ; les passages cités ont été relus (sections données), pas la RFC entière. |
| R5 | RFC 9110, « HTTP Semantics » | <https://www.rfc-editor.org/rfc/rfc9110> | §9 méthodes (GET, POST, DELETE, HEAD ; 501 pour une méthode inconnue), §15 codes de statut (405 + `Allow`, 413, 408, 414, 505), §8.6 `Content-Length`, §10.1.1 `Expect: 100-continue` | « Your HTTP response status codes must be accurate » : la liste de référence. |
| R6 | RFC 3875, « The Common Gateway Interface (CGI) Version 1.1 » | <https://www.rfc-editor.org/rfc/rfc3875> | §4.1 méta-variables (`REQUEST_METHOD`, `QUERY_STRING`, `PATH_INFO`, `SCRIPT_NAME`, `CONTENT_LENGTH`, `HTTP_*`…), §4.2 corps sur stdin, §6 réponse CGI (`Status:`, `Content-Type`, `Location`), §7.2 répertoire courant | « Have a careful look at the environment variables involved » [sujet]. |
| R7 | RFC 1945, « HTTP/1.0 » | <https://www.rfc-editor.org/rfc/rfc1945> | Ce qu'est HTTP/1.0 : pas d'en-tête `Host` (§10), une connexion par requête (§1.3) | « The HTTP 1.0 is suggested as a reference point » [sujet]. Historique (1996) : à lire **après** 9112. |
| R8 | RFC 6265, « HTTP State Management Mechanism » | <https://www.rfc-editor.org/rfc/rfc6265> | `Set-Cookie`, `Cookie` | Bonus « cookies and session management ». |
| R9 | Man pages réseau (manpages 5.10, jammy) | <https://manpages.ubuntu.com/manpages/jammy/man2/socket.2.html> et `bind.2`, `listen.2`, `accept.2`, `man7/socket.7`, `man7/ip.7`, `man3/getaddrinfo.3`, `man3/byteorder.3` | `SO_REUSEADDR`, EADDRINUSE, file d'attente de `listen`, `accept` qui n'hérite pas d'`O_NONBLOCK` (Linux), `AI_PASSIVE`, ordre des octets | Version du banc. Extraites du paquet `manpages-dev` 5.10 d'Ubuntu 22.04 ; les passages cités ont été relus, pas les pages entières. |
| R10 | Man pages du multiplexage (5.10) | `man2/poll.2`, `man2/select.2`, `man7/epoll.7`, `man2/epoll_ctl.2`, `man2/fcntl.2` | `POLLIN`/`POLLOUT`/`POLLHUP`/`POLLNVAL`, `FD_SETSIZE` = 1024, lecture « prête » qui bloque quand même (BUGS de `select`), level- et edge-triggered, EPERM sur un fichier ordinaire, ce que `F_SETFL` peut changer | Le cœur de la page multiplexage. |
| R11 | `recv(2)`, `send(2)` (5.10) | `man2/recv.2`, `man2/send.2` | 0 = « orderly shutdown » ; EPIPE et `SIGPIPE`, `MSG_NOSIGNAL` | Robustesse. |
| R12 | POSIX.1-2024, `poll()` | <https://pubs.opengroup.org/onlinepubs/9799919799/functions/poll.html> | « Regular files shall always poll TRUE for reading and writing. » | Explique l'exemption des fichiers ordinaires du sujet. |
| R13 | Documentation nginx | <https://nginx.org/en/docs/http/ngx_http_core_module.html> (`listen`, `location`, `root`, `alias`, `client_max_body_size`, `error_page`, `limit_except`, `client_header_timeout`), `ngx_http_index_module`, `ngx_http_autoindex_module`, `ngx_http_rewrite_module` (`return`), « How nginx processes a request » (`request_processing.html`) | La référence de configuration que cite le sujet | Directive par directive ; c'est la référence de **comportement** du sujet, à comparer à la RFC (2.3 montre où nginx s'en écarte). Version en ligne (récente) ; le banc a 1.18. |
| R14 | Documentation Python 3.10, `http.server` | <https://docs.python.org/3.10/library/http.server.html> | `python3 -m http.server`, `--cgi`, `CGIHTTPRequestHandler` (« cannot execute redirects ») | Serveur et hôte CGI de comparaison du banc. **`CGIHTTPRequestHandler` est déprécié depuis 3.13 et retiré en 3.15** (« Deprecated since version 3.13, will be removed in version 3.15 ») : la page doit dire que l'expérience suppose le Python 3.10 d'Ubuntu 22.04 [lu]. |
| R15 | Manuel de curl | <https://curl.se/docs/manpage.html> | `-v`, `-d`, `--data-binary`, `-F`, `-T`, `-X`, `-H`, `--resolve`, `--path-as-is`, `--http1.0`, `-w '%{http_code}'` | Le client de test principal (fiche : « Using telnet, curl »). |
| R16 | MDN, « Aperçu du protocole HTTP », « Messages HTTP », « HTTP response status codes » | <https://developer.mozilla.org/fr/docs/Web/HTTP/Guides/Overview>, <https://developer.mozilla.org/fr/docs/Web/HTTP/Guides/Messages>, <https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status> | Ligne de départ, en-têtes, corps ; liste commentée des codes | Une entrée en français, plus lisible que la RFC ; renvoie à la RFC pour le détail. Pages ouvertes le 2026-11-12 (HTTP 200) ; contenu survolé, pas relu en entier [à relire avant de citer une phrase]. |
| R17 | siege | `siege --help`, `siege -C` (dans le banc) ; dépôt <https://github.com/JoeDog/siege> | `-b`, `-c`, `-r`, résumé JSON, `connection = close` par défaut | L'ancien manuel (`joedog.org/siege-manual/`) répond 404 ce jour [testé] : les pages s'appuient sur `--help`. |
| R18 | Cartes Horizon voisines | pipex (`pipe-et-fd-a-fermer`, `execve-argv-et-path`, `dup2-et-fichiers`), minishell (`processes`, `pipes`, `execve`, `redirections`), minitalk (`signaux-et-kill`, `sigaction-et-handler`), modules C++ (`vue-ensemble`, `stl`), ft_irc (en préparation) | `fork`/`execve`/`dup2`/`pipe`, `SIGPIPE`, signaux, C++98 | Les pages renvoient au lieu de répéter (concept 8 surtout). |
| R19 | RFC 7578, « Returning Values from Forms: multipart/form-data » (juillet 2015) | <https://www.rfc-editor.org/rfc/rfc7578> | §4 « A multipart/form-data body contains a series of parts separated by a boundary. » ; §4.1 « the parts are delimited with a boundary delimiter, constructed using CRLF, "--", and the value of the "boundary" parameter. » ; §4.2 « a name for the file SHOULD be supplied as well, by using a "filename" parameter » et « do not use the file name blindly, check and possibly change to match local file system conventions if applicable, and do not use directory path information that may be present. » | Source primaire du format qu'envoient `curl -F` et un formulaire avec `<input type="file">` (page `uploads`). Citée, jamais paraphrasée en étapes de lecture (§5.B.1). Texte de rfc-editor.org relu le 2026-11-13 (§4 à §4.8). |
| R20 | Documentation nginx, module DAV | <https://nginx.org/en/docs/http/ngx_http_dav_module.html> | `dav_methods` (`PUT`, `DELETE`, `MKCOL`, `COPY`, `MOVE`), `create_full_put_path` | Documentation officielle de la directive qui fait lire, ranger et effacer un corps à nginx dans les expériences d'upload (201, 204, 413 en `chunked`, 500 sans droit d'écriture). Version en ligne (récente) ; le banc a 1.18. |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| Dépôts GitHub d'étudiants « webserv » | (des centaines ; 30 mis à jour entre le 2026-10-19 et le 2026-11-12) | Corrigés. Lus seulement pour y trouver les copies publiques du sujet et des pièces jointes (1.0, 2.2), jamais pour leur code. |
| Beej's Guide to Network Programming, chapitre 7 (« Slightly Advanced Techniques ») | <https://beej.us/guide/bgnet/html/split/slightly-advanced-techniques.html> | Excellent sur les sockets, mais il contient `pollserver.c` (« a cheezy multiperson chat server ») : une **boucle `poll` complète** avec `accept`, `recv`, retrait des clients. C'est exactement ce que la règle anti-corrigé interdit de donner. Les chapitres 5 et 6 (appels système, client-serveur simple) pourraient être gardés : **à trancher par l'auteur** (§5.B.5). |
| Tutoriels « build your own HTTP server in C++ » (Medium, blogs, vidéos) | — | Ceux que donnent les recherches construisent un serveur pas à pas (boucle, parser, classes) : corrigés. Écartés sans être listés un par un. |
| Guides et README fondés sur la v19 | — | `server_name` obligatoire, `PATH_INFO` = chemin complet, CGI appelé avec le fichier en argument : plus dans le sujet (1.1). |
| Testers d'étudiants (« webserv tester ») | — | Non lus ; ce que testent leurs auteurs n'est pas vérifié. Le tester de l'intra suffit (2.2). |
| RFC 2616, 7230-7235 | — | Remplacées par 9110 et 9112 (2022). Beaucoup de tutoriels les citent encore ; même contenu pour l'essentiel, numéros de section différents [déduit]. |
| Section EXAMPLE de `getaddrinfo(3)` et `epoll(7)` | man 5.10 | Elles contiennent un serveur complet (`getaddrinfo` + `bind` + boucle) et une boucle `epoll_wait` avec `accept` : à ne pas pointer. Les pages renvoient à DESCRIPTION et RETURN VALUE. |

---

## 4. Concepts

Découpage en **10 pages**, celles que liste le brief, dans l'ordre du travail d'un étudiant : comprendre ce que le noyau fait d'une connexion, puis comment en servir plusieurs sans bloquer, puis ce qui circule (HTTP), ce qu'on répond, comment on le configure, et enfin les trois sujets durs (uploads, CGI, robustesse) et les tests. Chaque page répond à au moins un piège de 2.3.

Les expériences se font dans le banc ou sur un poste Linux du cluster. Sauf mention, chaque résultat attendu est **[testé]** au banc amd64 (2.3, Annexe A). Les jouets C++ sont recopiés dans la commande de la page ; ils font une seule chose.

**Pages communes avec ft_irc** : `sockets-tcp` et `non-bloquant-et-poll` ne parlent pas d'HTTP. Le banc ft_irc (`horizon-docs-verif-ft_irc:22.04` : `build-essential`, `python3`, `iproute2`, `netcat-openbsd=1.218-4ubuntu1`…) peut rejouer les mêmes commandes ; la carte ft_irc, relue le 2026-11-13, propose les mêmes deux slugs. Proposition : une seule rédaction, deux entrées au registre (§5.B.10).

**Atelier interactif** : le type `atelier` des pages n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Les idées ci-dessous sont des pistes ; à défaut, des étapes « prédis puis teste » suffisent.

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de webserv v24.1 | Ce que demande le sujet (et ce qu'il ne dit pas), C++98, un seul `poll`, ne jamais planter, fiche et écarts, NGINX comme comparaison. |
| 2 | `sockets-tcp` | Sockets TCP : `socket`, `bind`, `listen`, `accept` | Ce que fait le noyau ; EADDRINUSE, `SO_REUSEADDR` et TIME_WAIT ; `interface:port` ; `htons` ; la file de `listen`. Commune avec ft_irc. |
| 3 | `non-bloquant-et-poll` | Non bloquant et multiplexage : un seul `poll` | `O_NONBLOCK`, EAGAIN, `POLLIN`/`POLLOUT`/`POLLHUP`, envois partiels, fichiers ordinaires, `errno` interdit, `select`/`epoll`/`kqueue`. Commune avec ft_irc. |
| 4 | `requetes-et-reponses-http` | HTTP/1.1 : requête, réponse, en-têtes et longueur du corps | Ligne de requête, CRLF, `Host`, ligne de statut, `Content-Length`, `chunked`, keep-alive, pipelining, requêtes partielles. |
| 5 | `methodes-et-codes-de-statut` | GET, POST, DELETE et codes de statut | Sémantique des trois méthodes, `HEAD`, méthodes inconnues, 2xx/3xx/4xx/5xx « accurate », `Allow`, pages d'erreur par défaut. |
| 6 | `fichier-de-configuration` | Le fichier de configuration à la NGINX | `server`, `listen`, `location` (plus long préfixe), `root` contre `alias`, `index`, `autoindex`, `client_max_body_size`, `error_page`, redirection, méthodes par route, types MIME. |
| 7 | `uploads` | Uploads : recevoir un fichier | Corps brut, `multipart/form-data`, `chunked`, limite de taille, où ranger, 201, `Expect: 100-continue`, récupérer et effacer le fichier. |
| 8 | `cgi` | CGI : variables, stdin, stdout, EOF | RFC 3875 : méta-variables, `PATH_INFO`, corps sur stdin, réponse CGI (`Status:`), répertoire courant, EOF, `php-cgi` et `REDIRECT_STATUS`, CGI qui ne finit pas. |
| 9 | `robustesse` | Ne jamais planter, ne jamais pendre | Déconnexions, `SIGPIPE`, requêtes partielles ou absurdes, timeouts (408), ressources qui fuient, mémoire sous charge. |
| 10 | `tester-son-serveur` | Tester : curl, nc, telnet, navigateur, siege, tester de l'intra | Écrire ses requêtes à la main, comparer à nginx, siege et la disponibilité, le tester et ce qu'il exige en plus du sujet. |

Bonus : pas de page propre. Les cookies (RFC 6265) vont dans la page 4 (un en-tête comme un autre) et les CGI multiples dans la page 8 (§5.B.11).

---

### Concept 1 : Vue d'ensemble de webserv v24.1

**À comprendre**
1. On rend un **programme** C++98, `webserv`, lancé avec `./webserv [configuration file]`, un Makefile (`$(NAME), all, clean, fclean, re`, sans relink) et des fichiers de configuration et de démonstration [sujet].
2. Le serveur doit servir un site statique, accepter des uploads, gérer **au moins GET, POST et DELETE**, lancer au moins un **CGI**, écouter sur **plusieurs ports**, avoir des pages d'erreur par défaut, être compatible avec un navigateur [sujet].
3. Deux règles éliminatoires : **ne jamais planter** (« even if it runs out of memory ») et **un seul `poll()`** (ou équivalent) qui surveille lecture et écriture en même temps ; toute lecture ou écriture sur une socket ou un pipe sans `poll` vaut 0, et lire `errno` après `read`/`write` est interdit [sujet ; fiche].
4. NGINX sert de **comparaison** (« you can compare your program's behaviour with NGINX's ») ; la RFC reste la référence : nginx répond 405 sans `Allow`, 405 au lieu de 501 pour une méthode inconnue, et ne ferme pas après `Content-Length` + `Transfer-Encoding` [testé, 2.3 ; RFC 9110, 9112].
5. Hors sujet en v24.1 : les virtual hosts (`server_name`) ; mais la fiche de 2023 les teste encore (2.1, §5.B.6).
6. La fiche de 2023 ajoute ses propres règles : une seule lecture ou écriture par client et par tour de `poll`, -1 **et** 0 vérifiés, siege à plus de 99,5 %, « the same port multiple times … should not work » [fiche].
7. README en anglais ; bonus (cookies et sessions, plusieurs CGI) seulement si l'obligatoire est parfait [sujet].
8. Ordre conseillé des pages : sockets, multiplexage, HTTP, méthodes, configuration, puis uploads, CGI, robustesse ; les tests tout du long [déduit].

**Man pages** : aucune ; R1, R3, R4 (§2 et §3 seulement), R13 (« How nginx processes a request »).

**Expériences**
1. Démarrer nginx avec une configuration d'une ligne (`server { listen 127.0.0.1:8080; root /tmp/www; }`) et l'interroger avec `curl -v` : lire la requête (`>`) et la réponse (`<`). [testé]
2. `printf 'GET / HTTP/1.1\r\n\r\n' | nc -N 127.0.0.1 8080 | head -1` → `HTTP/1.1 400 Bad Request` ; même chose en `HTTP/1.0` → `200 OK`. Prédire avant. [testé, `06-nginx-host.sh`]
3. Lancer `ubuntu_tester` sans serveur et lire la mise en place qu'il demande (2.2) : repérer ce qui n'est **pas** dans le sujet (`PUT`). [testé]

**Atelier interactif** : pas utile. Une checklist (Makefile, C++98, un seul `poll`, GET/POST/DELETE, upload, CGI, plusieurs ports, pages d'erreur, `client_max_body_size`, README en anglais, blocs de la fiche) suffit.

**Quiz**
1. *Peut-on utiliser `fork` pour servir chaque client dans un processus ?* **Non** : « You can't use fork for anything other than CGI ».
2. *Faut-il passer par `poll` pour lire un fichier ordinaire du site ?* **Non** d'après le sujet v24.1 (« Regular disk files are exempt ») ; la fiche de 2023 dit « ANY file descriptor » : à vérifier sur la fiche actuelle.
3. *Après un `recv` qui rend -1, peut-on regarder `errno` pour savoir si c'est EAGAIN ?* **Non** : interdit, note 0.
4. *Les virtual hosts sont-ils demandés ?* **Non** : « out of scope » (mais permis).

**Défi modification en soutenance** : « Ajoute un en-tête `Server: webserv` à toutes tes réponses, erreurs comprises. » Combien d'endroits faut-il toucher ?

**Ressources** : R1, R3, R4, R13.

---

### Concept 2 : Sockets TCP : `socket`, `bind`, `listen`, `accept`

**À comprendre**
1. Une socket est un fd [man socket(2)]. Un serveur en a de deux sortes : celle qui **écoute** (une par `interface:port`) et une par **client** accepté [déduit ; man accept(2)].
2. `bind` attache une adresse et un port ; il échoue avec **EADDRINUSE** si une socket écoute déjà sur cette adresse, même avec `SO_REUSEADDR` [man socket(7) ; testé].
3. `SO_REUSEADDR` sert au **redémarrage** : après qu'un serveur a fermé des connexions, le port reste en `TIME-WAIT` ; sans l'option, `bind` échoue. Sous Linux, l'ancienne et la nouvelle socket doivent toutes deux l'avoir mise [testé ; man socket(7), NOTES]. Le `TIME-WAIT` est du côté de celui qui ferme en premier [testé].
4. `127.0.0.1` et `127.0.0.2` sont deux adresses : on peut y écouter sur le même port. `0.0.0.0` veut dire « toutes » : il entre en conflit avec chacune [testé ; man socket(7) : « When the listening socket is bound to INADDR_ANY with a specific port then it is not possible to bind to this port for any local address »]. C'est ce que recouvre « interface:port pairs » [sujet ; déduit].
5. Le port s'écrit en **ordre réseau** : `htons` [man byteorder(3) ; testé : 8080 ↔ 36895]. `getaddrinfo` (autorisé) fait la conversion d'une adresse texte ; `inet_pton` n'est **pas** dans la liste du sujet [sujet].
6. `listen` crée une **file** de connexions établies par le noyau ; `accept` en retire une. Un client est « connecté » avant que le serveur appelle `accept` [man listen(2) ; testé : curl « Connected », puis timeout].
7. Sous Linux, la socket rendue par `accept` **n'hérite pas** d'`O_NONBLOCK` [man accept(2)] (lien vers le concept 3).
8. La fiche demande de lancer deux serveurs sur des ports communs : le second ne peut pas `bind` [fiche ; testé avec nginx].

**Man pages** : `socket(2)`, `bind(2)` (ERRORS : EADDRINUSE, EACCES), `listen(2)` (le paragraphe sur `backlog`), `accept(2)` (NOTES), `socket(7)` (`SO_REUSEADDR`), `byteorder(3)`, `getaddrinfo(3)` (DESCRIPTION, `AI_PASSIVE` ; **pas** la section EXAMPLE).

**Expériences**
1. `nc -l 127.0.0.1 8080 &`, puis le jouet `bind.cpp` (Annexe A, `01-bind.sh`) : `bind 127.0.0.1:8080 -> -1 (Address already in use)`, avec `reuse` aussi ; `127.0.0.2:8080 -> 0 (ok)`. [testé]
2. TIME_WAIT (`02-timewait.sh`) : un serveur python qui ferme en premier, puis `ss -tan | grep ':8080 '` → `TIME-WAIT` ; `bind` sans option → « Address already in use », avec → ok. Refaire avec un serveur qui **n'a pas** mis l'option : les deux échouent. [testé]
3. `python3 -c` qui fait `listen` sans jamais `accept`, puis `curl -v --max-time 2` : « Connected to », puis « Operation timed out ». `ss -ltn` montre la file (`Recv-Q` à 1). [testé]
4. `octets.cpp` : `8080 = 0x1f90 ; en memoire : 90 1f` / `htons(8080) = 36895 ; en memoire : 1f 90`. [testé, amd64]
5. `getent ahosts localhost` → `::1` et `127.0.0.1`. [testé]

**Atelier interactif** : « La file d'attente ». Un serveur avec sa socket d'écoute et sa file ; l'étudiant fait arriver des clients (la poignée de main se fait toute seule) et choisit quand appeler `accept` ; un compteur montre la file qui se remplit. Un bouton « fermer côté serveur » laisse un `TIME-WAIT` et grise le bouton « relancer » tant que `SO_REUSEADDR` est décoché. L'atelier ne montre aucune boucle. À défaut, les expériences 1 à 3 en étapes.

**Quiz**
1. *`SO_REUSEADDR` permet-il à deux programmes d'écouter sur `127.0.0.1:8080` en même temps ?* **Non** (EADDRINUSE).
2. *Un client peut-il être connecté avant que le serveur appelle `accept` ?* **Oui** : le noyau l'a mis dans la file.
3. *Que vaut `htons(8080)` sur une machine amd64 ?* **36895**.
4. *Écouter sur `0.0.0.0:8080`, puis sur `127.0.0.1:8080` dans le même programme : que rend le second `bind` ?* **-1, EADDRINUSE**.

**Défi modification en soutenance** : « Affiche dans le terminal l'adresse et le port de chaque client accepté. » Ou : « Ajoute un troisième port à ta configuration et montre-le avec `ss -ltn`. »

**Ressources** : R9, R18 (ft_irc).

---

### Concept 3 : Non bloquant et multiplexage : un seul `poll`

**À comprendre**
1. Un fd **bloquant** fait attendre le programme dans `read`/`recv`/`accept`/`send` ; un serveur bloqué sur un client ne sert plus les autres [déduit]. Passé en `O_NONBLOCK` (`fcntl(fd, F_SETFL, O_NONBLOCK)`), l'appel rend tout de suite : -1 si rien n'est possible (EAGAIN) [man fcntl(2), recv(2) ; testé : `read -> -1 (Resource temporarily unavailable)`].
2. `poll` reçoit une liste de fd et, pour chacun, ce qu'on attend (`POLLIN`, `POLLOUT`) ; il rend le nombre de fd prêts et remplit `revents` ; 0 si le délai expire [man poll(2) ; testé].
3. Le sujet veut **un seul** `poll` pour tout (« listen included ») qui surveille lecture **et** écriture, et aucune lecture ou écriture sans son feu vert [sujet]. Une socket d'écoute « prête en lecture » veut dire qu'un `accept` ne bloquera pas [POSIX poll : « A file descriptor for a socket that is listening for connections shall indicate that it is ready for reading, once connections are available »].
4. « Prêt » ne dit **pas combien** : `send` peut prendre 36 544 octets sur 100 000 puis refuser [testé] ; `recv` peut rendre une demi-requête ou une requête et demie [testé avec nginx, concept 4]. Question pour l'étudiant : où garder ce qui reste, et quand redemander `POLLOUT` ?
5. Sur un **pipe**, `POLLHUP` = l'écrivain est parti ; il peut rester des données à lire avant le 0 [man poll(2) ; testé : `POLLIN POLLHUP` sur un pipe fermé qui contient `abc`]. Sur une **socket TCP** (Linux, banc), une fermeture du pair ne donne **pas** `POLLHUP` : `POLLIN` seul, `recv` rend les octets puis 0, la socket reste en `CLOSE-WAIT` ; `POLLIN POLLHUP POLLERR` arrive par exemple après une écriture vers le pair parti [testé, page `non-bloquant-et-poll`, 2026-11-13 ; reset déduit]. POSIX ne définit `POLLHUP` que pour « a pipe or FIFO » (et les périphériques). `recv` rend 0 quand le pair a fermé proprement [man recv(2) ; testé]. Non testé sous macOS.
6. **Fichiers ordinaires** : toujours « prêts » pour `poll` [POSIX ; testé], refusés par `epoll_ctl` (EPERM) [man epoll_ctl(2)]. D'où l'exemption du sujet v24.1 ; la fiche de 2023 dit le contraire (« ANY file descriptor ») [sujet ; fiche].
7. Pourquoi l'interdiction d'`errno` après `read`/`write` ? Une hypothèse : avec `poll`, un -1 ne devrait pas être un « pas encore » ; on le traite comme une erreur et on retire le client (c'est ce que vérifie la fiche) [fiche ; déduit, §5.A.5].
8. `select` : `fd_set` limité à `FD_SETSIZE` = 1024 sous glibc ; peut signaler « prêt » à tort, d'où le non-bloquant en plus [man select(2)]. `epoll` (Linux) : level-triggered par défaut, edge-triggered en option [man epoll(7)]. `kqueue` : macOS et BSD [déduit ; non testé au banc].
9. La fiche : « only one read or one write per client per select() » [fiche].

**Man pages** : `poll(2)` (DESCRIPTION, `revents`, RETURN VALUE), `fcntl(2)` (`F_GETFL`/`F_SETFL`), `select(2)` (NOTES sur `FD_SETSIZE`, BUGS), `epoll(7)` (« Level-triggered and edge-triggered », **pas** la section d'exemple), `recv(2)`, `send(2)`.

**Expériences**
1. `attente.cpp` (`03-poll.sh`) : `sleep 2 | ./attente 200` → `poll -> 0` ; `printf abc | ./attente` → `POLLIN POLLHUP` (course entre l'écrivain et le `poll` : la page attend l'écrivain par un tube nommé et `wait`) ; `./attente < /etc/hostname` → `POLLIN` (fichier ordinaire, tout de suite). [testé]
2. `nonbloc.cpp` : `sleep 2 | ./nonbloc` → `-1 (Resource temporarily unavailable)` ; `printf abc | (sleep 0.5; ./nonbloc)` → 3 ; `< /dev/null` → 0. [testé]
3. `plein.cpp` : remplir une socket que personne ne lit → `100000`, puis `36544`, puis `-1 (Resource temporarily unavailable)`. Le nombre exact dépend du noyau : la page dit « moins que demandé », pas le chiffre. [testé, amd64]
4. `fin.cpp` : `recv -> 3`, puis `recv -> 0`. [testé]
5. Sur papier : un serveur a 3 clients ; le client A envoie la moitié d'une requête, B une requête entière, C ferme. Que dit `poll` pour chacun, et que peut-on faire **sans bloquer** ? [à faire par l'étudiant]

**Atelier interactif** : « Le tableau de bord de `poll` ». Une rangée de fd (écoute, trois clients, un pipe de CGI), chacun avec deux cases `POLLIN`/`POLLOUT` à cocher et un état réel (données en attente, tampon d'envoi plein, pair fermé) que l'étudiant fait varier ; le bouton `poll` colore les `revents`. Il ne montre pas quoi faire ensuite. À défaut, expériences 1 à 4 en étapes.

**Quiz**
1. *`poll` rend 0. Que s'est-il passé ?* Le délai a expiré, aucun fd n'est prêt.
2. *`POLLOUT` est levé : `send` de 1 Mo va-t-il tout envoyer ?* **Pas forcément** : il peut en prendre une partie.
3. *Une socket rendue par `accept` est-elle non bloquante si la socket d'écoute l'était ?* **Non** sous Linux.
4. *Que rend `poll` pour un fichier ordinaire ?* Toujours prêt.
5. *`recv` rend 0 : erreur ?* **Non** : le client a fermé.

**Défi modification en soutenance** : « Affiche, à chaque retour de `poll`, combien de fd sont surveillés et combien sont prêts. » Ou : « Au-delà de 3 clients connectés, réponds 503 aux nouveaux. »

**Ressources** : R10, R11, R12, R18 (ft_irc).

---

### Concept 4 : HTTP/1.1 : requête, réponse, en-têtes et longueur du corps

**À comprendre**
1. Un message HTTP/1.1 = une ligne de départ, des lignes d'en-tête, **une ligne vide**, un corps facultatif ; chaque ligne finit par **CRLF** [RFC 9112 §2.1 ; testé : `cat -A` montre `^M$`].
2. Ligne de requête : `method SP request-target SP HTTP-version` [RFC 9112 §3]. La méthode est sensible à la casse [RFC 9110 §9.1 ; testé : `get` → 400]. La cible contient le chemin **et** la query (`?x=1`), encodée (`%20`) [testé].
3. En HTTP/1.1, `Host` est **obligatoire** et unique : sinon 400 [RFC 9112 §3.2 ; testé]. En HTTP/1.0, non [testé].
4. Ligne de statut : `HTTP/1.1 200 OK`, puis les en-têtes, puis la ligne vide [RFC 9112 §4 ; testé].
5. **Où finit le corps ?** C'est la question centrale : `Content-Length` (en octets) ; ou `Transfer-Encoding: chunked` (morceaux préfixés par leur taille en hexadécimal, `0` pour finir) ; ou, pour une **requête** sans les deux, pas de corps [RFC 9112 §6.3 ; testé : curl en chunked]. Les deux à la fois : traiter selon `Transfer-Encoding` et fermer la connexion [RFC 9112 §6.1] (nginx 1.18 ne ferme pas [testé]).
6. Pour une **réponse**, une longueur absente ou fausse sur une connexion gardée ouverte fait **attendre** le client [testé : curl `exit 28`].
7. HTTP/1.1 garde la connexion ouverte par défaut (keep-alive) ; un client peut envoyer plusieurs requêtes à la suite, et même deux dans le même paquet [RFC 9112 §9.3 ; testé : `Re-using existing connection`, deux réponses dans l'ordre].
8. Un `recv` ne rend ni « une requête » ni « une ligne » : il peut couper au milieu, ou contenir plus d'une requête [testé ; concept 3]. **Question laissée à l'étudiant** : comment savoir, après chaque `recv`, si la requête est complète ? Quels états traverse une connexion ?
9. Cookies (bonus) : un en-tête `Set-Cookie` dans la réponse, renvoyé par le client dans `Cookie` [RFC 6265 §3, §4.1, §5.4 ; testé avec curl (page `requetes-et-reponses-http`, `cookie-jar`) : nginx avec la seule directive `add_header Set-Cookie "visite=1"`, `curl -c jar -b jar` deux URL → la seconde requête porte `Cookie: visite=1` ; navigateur non testé].

**Man pages** : pas de man ; RFC 9112 §2, §3, §4, §6, §7.1, §9.3 ; MDN « Messages HTTP » (R16).

**Expériences**
1. `nc -l 127.0.0.1 8080 > req &` puis `curl --max-time 1 http://127.0.0.1:8080/dossier/page.html?x=1` ; `cat -A req`. Repérer les `^M$` et la ligne vide. [testé]
2. Même capture avec `-d 'nom=Ada&age=36'`, puis `-H 'Transfer-Encoding: chunked' --data-binary 'bonjour'` (`05-capture.sh` : `7^M$ bonjour^M$ 0^M$ ^M$`). Prédire la taille écrite en hexadécimal. [testé]
3. nginx et `printf … | nc -N` : sans `Host` → 400, en HTTP/1.0 → 200, `\n` seuls → 200, deux `Host` → 400, `HTTP/2.0` → 505. [testé]
4. Deux requêtes dans un seul `printf` → deux réponses ; une requête en deux morceaux (`GET / HT`, pause, la suite) → 200. [testé]
5. Serveur python qui répond sans `Content-Length` et garde la connexion : `curl --max-time 1` affiche `bonjour` puis `exit 28` ; avec `Content-Length: 8` → `exit 0` aussitôt. [testé] La page remplace le one-liner python par `nc -l` qui envoie une réponse écrite en dur (`sans-longueur`), avec un quatrième cas : sans longueur mais `nc -N` ferme son côté → `exit 0` (RFC 9112 §6.3, point 8) [testé].
6. `curl -v URL1 URL2` → « Re-using existing connection! » ; avec `--http1.0` → deux connexions. [testé]
7. En-tête jamais terminé, **sans** `client_header_timeout` réglé : le client part au bout de 2 s (`timeout 2 nc`) ; nginx 1.18 n'envoie aucun octet et journalise `"GET / HTTP/1.1" 400 0` (client parti). C'est l'expiration du délai de nginx qui donne `408 0` (2.3, `client_header_timeout 2s`) [testé, page `requetes-et-reponses-http`, `en-tete-inacheve`].

**Atelier interactif** : « Où finit la requête ? ». Un flux d'octets arrive par paquets de taille variable (CR et LF visibles) ; l'étudiant clique là où finissent l'en-tête et le corps, et l'atelier lui dit d'après quelle règle (ligne vide, `Content-Length`, `chunked`) il avait raison ou tort. Il ne montre pas de code. À défaut, expériences 1, 2 et 4.

**Quiz**
1. *Une requête HTTP/1.1 sans `Host` : quel code ?* **400**.
2. *`Transfer-Encoding: chunked`, morceau `e` : combien d'octets ?* **14**.
3. *Une requête `GET` sans `Content-Length` ni `Transfer-Encoding` a-t-elle un corps ?* **Non** (longueur zéro).
4. *Un `recv` a rendu `GET / HTTP/1.1\r\nHost: x\r\n`. La requête est-elle complète ?* **Non** : la ligne vide manque.
5. *La réponse n'a pas de `Content-Length` et le serveur ne ferme pas : que fait curl ?* Il attend.

**Défi modification en soutenance** : « Ajoute à chaque réponse un en-tête `X-Requests` qui compte les requêtes servies sur cette connexion. » Bon test de ce qui est gardé par connexion.

**Ressources** : R4, R5, R7, R16, R8 (bonus).

---

### Concept 5 : GET, POST, DELETE et codes de statut

**À comprendre**
1. **GET** demande une représentation ; **POST** envoie un corps à traiter par la ressource ; **DELETE** demande de supprimer [RFC 9110 §9.3]. Le sujet en exige au moins ces trois ; `HEAD` et `PUT` ne sont pas demandés, mais le tester de l'intra exige `PUT` et mentionne `HEAD` [sujet ; 2.2].
2. « accurate » : chaque cas a son code. Ceux que la référence rend au banc : 200, 201, 204, 301, 400, 403, 404, 405, 408 (journalisé), 413, 414, 500, 501, 505 [testé, 2.3]. Les définitions sont dans RFC 9110 §15.
3. Méthode **inconnue** (`FOO`) : la RFC conseille **501** ; méthode connue mais refusée sur cette route : **405**, avec un en-tête **`Allow`** obligatoire [RFC 9110 §9.1, §15.5.6]. nginx rend 405 dans les deux cas, sans `Allow` [testé]. `limit_except` de nginx rend 403 [testé]. Lequel choisir : à l'étudiant de justifier.
4. Répertoire sans `/` final → 301 vers la même URL avec `/` ; répertoire sans index ni listing → 403 ; fichier absent → 404 [testé, nginx].
5. Version non gérée → 505 ; requête mal formée → 400 ; URI trop longue → 414 ; corps trop gros → 413 [testé ; RFC 9110 §15].
6. « Your server must have default error pages if none are provided » : un corps HTML même sans configuration [sujet]. Une page d'erreur personnalisée **garde** le code d'erreur [testé : `error_page 404` → corps `perso`, code 404].
7. `204` n'a pas de corps ni de `Content-Length` [RFC 9110 §8.6 ; testé].
8. La fiche : « if any status codes is wrong, don't give any related points » ; « UNKNOWN requests should not result in a crash » [fiche].

**Man pages** : RFC 9110 §9 (méthodes), §15 (codes), MDN « HTTP response status codes » (R16).

**Expériences**
1. La série de requêtes à la main de 2.3 contre nginx (`FOO`, `get`, `POST` sur un fichier, `DELETE` sans DAV, `/dossier`, `/vide/`, `/absent`, `HTTP/2.0`) : prédire chaque code avant. [testé]
2. `printf 'FOO / HTTP/1.1\r\nHost: x\r\n\r\n' | nc -N 127.0.0.1 8080 | grep -c '^Allow'` → **0**. Que dit la RFC ? [testé]
3. `curl -I` (HEAD) → `200`, `Content-Length: 8`, pas de corps. [testé]
4. nginx avec `limit_except GET { deny all; }` : `curl -X DELETE` → 403. [testé]

**Atelier interactif** : « Quel code ? ». Une requête et un état du serveur (fichier présent ou non, droits, route, méthodes permises, taille max) ; l'étudiant choisit le code, l'atelier compare avec la RFC et avec nginx quand ils diffèrent. À défaut, l'expérience 1 en tableau.

**Quiz**
1. *`DELETE` sur une route qui n'autorise que GET : quel code, et quel en-tête obligatoire ?* **405**, `Allow`.
2. *`FOO / HTTP/1.1` : que conseille la RFC ?* **501**.
3. *Un répertoire demandé sans `/` final ?* **301** vers l'URL avec `/`.
4. *Une réponse 204 a-t-elle un `Content-Length` ?* **Non**.

**Défi modification en soutenance** : « Ajoute l'en-tête `Allow` à tes réponses 405 » ou « fais répondre `HEAD` comme `GET`, sans corps ».

**Ressources** : R5, R13, R16, R3.

---

### Concept 6 : Le fichier de configuration à la NGINX

**À comprendre**
1. Le sujet liste ce que la configuration doit permettre (1.4) et s'inspire du bloc `server` de nginx ; le **format** est libre [sujet]. La page explique les notions avec la syntaxe de nginx, pas une syntaxe pour webserv (§5.B.3).
2. Un `server` = un ou plusieurs `interface:port`, des routes, des pages d'erreur, une taille de corps max [sujet].
3. **Choisir la route** : nginx prend la `location` au **plus long préfixe** [nginx]. Le sujet : « no regex required ».
4. **`root` contre `alias`** : `root` ajoute toute l'URI au chemin, `alias` remplace le préfixe ; l'exemple `/kapouet` du sujet est un `alias` [nginx ; testé ; 1.4].
5. **Index et listing** : un répertoire sert son fichier d'index s'il existe, sinon le listing si `autoindex on`, sinon 403 [nginx ; testé].
6. **`client_max_body_size`** : au-delà, 413. Annoncé par `Content-Length`, le corps est refusé avant tout traitement, même sur `/absent` ; en `chunked`, le 413 ne vient que si nginx lit le corps (`dav_methods PUT`, `08-nginx-413.sh`) : sur un fichier statique, un `POST` en `chunked` reçoit 405, quelle que soit sa taille [nginx ; testé ; corrigé le 2026-11-13, revue de `fichier-de-configuration`]. La fiche le teste avec `curl -X POST -H "Content-Type: plain/text" --data "…"` [fiche].
7. **Redirection** : `return 301 /ailleurs` → `Location` [nginx ; testé].
8. **Méthodes par route** : nginx `limit_except` → 403 ; webserv peut rendre 405 + `Allow` (concept 5).
9. **Types MIME** : le `Content-Type` dépend de l'extension ; le navigateur affiche mal un fichier mal typé [testé ; déduit].
10. **Ports** : deux `server` sur deux ports = deux sites ; deux `server` sur le même port, nginx les accepte (le premier répond) ; le même `listen` deux fois dans un `server` est refusé ; la fiche veut que « the same port multiple times » ne marche pas [testé ; fiche]. Une configuration invalide : que doit faire le serveur ? Le sujet ne le dit pas (1.7).
11. **Question pour l'étudiant** : comment représenter une configuration lue une fois, puis retrouver la bonne route pour chaque requête ? (Ni grammaire ni structure de données données ici.)

**Man pages** : documentation nginx (R13), directive par directive : `listen`, `location`, `root`, `alias`, `index`, `autoindex`, `client_max_body_size`, `error_page`, `return`, `limit_except`.

**Expériences** (une directive à la fois, nginx, Annexe A)
1. `root` contre `alias` (`07-nginx-alias.sh`) : `/kapouet/pouic/toto/pouet` → `pouet` avec `alias`, 404 avec `root` et le journal d'erreur montre le chemin cherché. [testé]
2. `autoindex on` : `GET /pouic/` → `Index of /pouic/` ; `GET /dossier/` (avec `index.html`) → l'index. [testé]
3. `index page.txt` : `/dossier/` → 200, `/` → 403. [testé]
4. `error_page 404 /perdu.html` → corps `perso`, code 404. [testé]
5. `return 301 /dossier/` → `Location`, `curl -L` → 200 après une redirection. [testé]
6. `client_max_body_size 10` avec `dav_methods PUT` : PUT chunked court → 201, long → 413 (`08-nginx-413.sh`) ; sans `dav_methods`, un `POST` chunked → 405, court ou long. [testé]
7. Deux `server` sur le même port → avertissement, le premier répond ; `listen` en double → `[emerg] a duplicate listen`. [testé]

**Atelier interactif** : « Quelle route ? ». Une liste de `location` (préfixes, `root` ou `alias`, `index`, `autoindex`) et une URL ; l'étudiant prédit la route choisie et le chemin du fichier cherché, puis le code. À défaut, expériences 1 à 5.

**Quiz**
1. *`location /img { root /srv; }`, requête `/img/a.png` : quel fichier ?* `/srv/img/a.png`.
2. *Même chose avec `location /img/ { alias /srv/; }` ?* `/srv/a.png`.
3. *Deux `location`, `/` et `/img/`, requête `/img/a.png` : laquelle ?* `/img/` (plus long préfixe).
4. *Répertoire sans index, listing désactivé : quel code chez nginx ?* **403**.

**Défi modification en soutenance** : « Ajoute une option de configuration qui change le fichier d'index d'une route, et montre-la » ou « ajoute une page d'erreur personnalisée pour 403 ».

**Ressources** : R13, R1 (IV.3), R3.

---

### Concept 7 : Uploads : recevoir un fichier

**À comprendre**
1. Un upload est un **corps de requête** ; le sujet n'impose ni méthode ni format, seulement « Clients must be able to upload files » et une route qui l'autorise avec un lieu de stockage [sujet].
2. Trois formes de corps rencontrées : brut (`curl --data-binary`, `curl -T` qui fait un `PUT`), `application/x-www-form-urlencoded` (`curl -d`), **`multipart/form-data`** (`curl -F`, formulaire HTML avec `<input type="file">`) [testé].
3. En `multipart/form-data`, le fichier est **une partie** du corps, entre deux lignes `--` + boundary, précédée de `Content-Disposition: form-data; name="…"; filename="…"` ; le boundary est annoncé dans `Content-Type` [testé]. Faut-il extraire le fichier ou ranger le corps tel quel ? Le sujet ne le dit pas : à décider et justifier [déduit, §5.B.12].
4. Le corps peut arriver en `chunked` ; la limite de taille vaut pour le corps **décodé** [testé, nginx avec `dav_methods` : 413 en chunked ; sans `dav_methods`, 405 avant toute limite].
5. Au-delà de 1 Mio, curl 7.81 envoie `Expect: 100-continue` et attend une réponse `100 Continue` ; sans elle, il envoie le corps au bout d'une seconde [testé : 1,01 s ; manuel curl : « By default curl waits one second » ; RFC 9110 §10.1.1]. `curl -T` l'envoie même pour 8 octets ; au-delà de sa limite, nginx répond 413 tout de suite, sans `100 Continue`, et curl n'envoie pas le corps [testé, page `uploads`].
6. Codes : nginx (DAV) rend **201 Created** + `Location` pour un nouveau fichier, **204** pour un remplacement [testé] ; RFC 9110 §15.3.2 (201).
7. Où écrire : un fichier ordinaire, exempt de `poll` [sujet]. Ce qui arrive si le dossier n'est pas inscriptible : **500** chez nginx 1.18 pour un `PUT` (`rename() … failed (13: Permission denied)` dans le journal ; dossier absent : 500 aussi) [testé 2026-11-13, page `uploads`] ; le 403 de 2.3 est celui d'un `DELETE`. Nom de fichier venu du client (`filename="../../etc/x"`) : danger de traversée [déduit].
8. La fiche : « Upload some file to the server and get it back » ; DELETE « with and without permission » [fiche].

**Man pages** : RFC 9110 §9.3.3 (POST), §9.3.5 (DELETE), §15.3.2 (201), §10.1.1 (Expect) ; MDN sur `multipart/form-data` [à relire] ; `open(2)`, `stat(2)`, `access(2)` pour le stockage.

**Expériences**
1. `curl -F 'fichier=@petit' -F 'titre=essai'` capturé par `nc -l` : repérer le boundary, `filename=`, le contenu, la fin `--`. [testé]
2. `curl -T petit URL/` capturé : `PUT /petit`. [testé]
3. 1 048 577 octets avec `--data-binary` (`11-expect.sh`) : `Expect: 100-continue^M$`. Et 1 048 576 : pas d'`Expect`. Un serveur python qui ne répond pas `100 Continue` reçoit le corps 1,01 s après l'en-tête. [testé]
4. nginx `dav_methods PUT DELETE` : `PUT` → 201 puis 204, `GET` le relit, `DELETE` → 204 puis 404 ; `PUT` dans un dossier où le worker (`nobody`) ne peut pas écrire → **500** (et non 403, corrigé le 2026-11-13) ; `DELETE` dans un dossier en `chmod 555` → 403 (2.3). [testé]

**Atelier interactif** : « Démonte un multipart ». Un corps `multipart/form-data` affiché avec ses CRLF ; l'étudiant surligne le boundary, les en-têtes de chaque partie et le contenu du fichier. Il ne montre pas d'algorithme. À défaut, l'expérience 1.

**Quiz**
1. *`curl -T fichier URL` envoie quelle méthode ?* **PUT**.
2. *Où est le nom du fichier dans un upload `-F` ?* Dans `Content-Disposition` de la partie (`filename="…"`).
3. *Pourquoi curl attend-il une seconde avant d'envoyer 2 Mo ?* `Expect: 100-continue`.
4. *Code de nginx pour un fichier créé par PUT ?* **201**.

**Défi modification en soutenance** : « Refuse un upload si un fichier du même nom existe déjà, avec un code que tu justifies » ou « change le dossier de stockage d'une route dans la configuration ».

**Ressources** : R5, R15, R16, R13 (`ngx_http_dav_module`, pour la comparaison).

---

### Concept 8 : CGI : variables, stdin, stdout, EOF

**À comprendre**
1. Un CGI est un **programme** que le serveur lance pour produire la réponse ; ils communiquent par l'**environnement** (méta-variables), l'**entrée standard** (le corps) et la **sortie standard** (la réponse CGI) [RFC 3875 §4, §6, §7.2]. `fork` n'est permis que pour ça [sujet]. Les mécanismes `fork`, `execve`, `pipe`, `dup2` sont ceux de pipex et minishell (renvoi, R18) ; la page ne les assemble pas.
2. **Méta-variables** : `REQUEST_METHOD`, `QUERY_STRING`, `CONTENT_LENGTH`, `CONTENT_TYPE`, `SCRIPT_NAME`, `PATH_INFO`, `SERVER_PROTOCOL`, `GATEWAY_INTERFACE`, et un `HTTP_*` par en-tête de la requête [RFC 3875 §4.1]. « The full request and arguments provided by the client must be available to the CGI » [sujet].
3. **`PATH_INFO`** : ce qui suit le script dans l'URL (`/cgi-bin/env.py/chemin/en/plus` → `/chemin/en/plus`) [RFC 3875 §4.1.5 ; testé avec Python]. La v19 disait « use the full path as PATH_INFO » ; **plus la v24.1** (1.1) ; le CGI de l'intra exige qu'il soit présent (500 sinon) [testé].
4. **Corps** : sur stdin, `CONTENT_LENGTH` octets ; « the script MUST NOT attempt to read more than CONTENT_LENGTH bytes » [RFC 3875 §4.2]. Le sujet : une requête `chunked` doit être **dé-chunkée**, « the CGI will expect EOF as the end of the body » [sujet] ; la RFC demande aussi de recalculer `CONTENT_LENGTH` [RFC 3875 §4.1.2]. Le CGI de l'intra sans `CONTENT_LENGTH` lit jusqu'à EOF et pend si l'entrée ne se ferme jamais [testé].
5. **Réponse CGI** : des en-têtes CGI (`Content-Type`, `Status`, `Location`), une ligne vide, le corps ; **pas** de ligne de statut HTTP ; le serveur la fabrique (200 par défaut, sinon le `Status:`) [RFC 3875 §6 ; testé : php-cgi `Status: 404 Not Found`]. Sans longueur, la fin de la sortie est l'EOF [sujet].
6. **Répertoire courant** : celui du script [RFC 3875 §7.2 ; sujet ; fiche]. Python ne le fait pas (`cwd=/tmp/site`), php-cgi le fait seul [testé].
7. **php-cgi** veut `REDIRECT_STATUS` dès qu'il voit une variable de serveur (`REQUEST_METHOD` ou `GATEWAY_INTERFACE`), sinon « Security Alert! » ; avec `SCRIPT_FILENAME` seul, il exécute le script [testé, page `cgi`]. `cgi.force_redirect` est à On par défaut dans PHP (la ligne du `php.ini` du banc est commentée). Ses en-têtes finissent par CRLF [testé]. Et `SCRIPT_FILENAME` pour trouver le script [testé].
8. **CGI qui ne finit pas ou échoue** : la référence Python pend (boucle infinie) ou rend 200 pour un script en erreur [testé]. Le sujet (« never hang ») et la fiche (« infinite loop or an error ») attendent un timeout et un code d'erreur visible ; `kill` et `waitpid` sont autorisés [sujet ; fiche ; RFC 3875 §6.1].
9. Le pipe vers le CGI est un fd « qui peut attendre » : il passe par le même `poll` [sujet : « sockets, pipes/FIFOs »].
10. Bonus : plusieurs CGI = plusieurs interpréteurs selon l'extension [sujet].

**Man pages** : RFC 3875 §4.1 (en entier), §4.2, §6, §7.2 ; pipex `execve-argv-et-path` et `pipe-et-fd-a-fermer`, minishell `processes` (R18).

**Expériences**
1. `python3 -m http.server --cgi` + `cgi-bin/env.py` (`10-cgi-env.sh`) : `GET /cgi-bin/env.py/en/plus?x=1` → `PATH_INFO=/en/plus`, `QUERY_STRING=x=1`, `CONTENT_LENGTH=` vide. [testé]
2. Même serveur, `curl -d 'a=1&b=2'` → `REQUEST_METHOD=POST`, `CONTENT_LENGTH=7`, stdin `a=1&b=2`. Envoyer un en-tête `X-Essai` : est-il passé ? (Non chez Python.) [testé]
3. `cgi-bin/boucle.py` (`while True: pass`) → `curl --max-time 2` : exit 28, la référence pend. [testé]
4. `php-cgi` à la main avec `env -i` : sans `REDIRECT_STATUS` → « Security Alert! » ; avec → `methode=GET x=1` ; fichier absent → `Status: 404 Not Found`, sans corps avec `SCRIPT_FILENAME` seul, suivi de « No input file specified. » en mode CGI (§5.B.4 : à garder ou non dans une page). [testé]

**Atelier interactif** : « De l'URL à l'environnement ». Une URL, une méthode, des en-têtes et un corps ; l'étudiant remplit `SCRIPT_NAME`, `PATH_INFO`, `QUERY_STRING`, `CONTENT_LENGTH`, `HTTP_*` et l'atelier compare avec la sortie de `env.py` du banc. Il ne montre ni `fork` ni `execve` (§5.B.4). À défaut, l'expérience 1 avec plusieurs URL.

**Quiz**
1. *`/cgi-bin/x.py/a/b?c=1` : `PATH_INFO` ?* `/a/b`.
2. *Un CGI peut-il écrire `HTTP/1.1 200 OK` en première ligne ?* **Non** (sauf scripts NPH) : il écrit des en-têtes CGI, `Status:` pour le code.
3. *Une requête chunked de 3 morceaux : que reçoit le CGI sur stdin ?* Le corps **décodé**, puis EOF.
4. *Dans quel répertoire lancer le CGI ?* Celui du script.
5. *Que faut-il à php-cgi pour accepter d'exécuter un script ?* `REDIRECT_STATUS` (et `SCRIPT_FILENAME`).

**Défi modification en soutenance** : « Ajoute `SERVER_SOFTWARE` à l'environnement de tes CGI » ou « tue un CGI qui dépasse 5 s et réponds 504 ».

**Ressources** : R6, R14, R18 (pipex, minishell), R1 (IV.3).

---

### Concept 9 : Ne jamais planter, ne jamais pendre

**À comprendre**
1. « must not crash under any circumstances (even if it runs out of memory) » et « A request to your server should never hang indefinitely » [sujet] : deux exigences distinctes.
2. **Déconnexions** : un client peut fermer à tout moment ; `recv` rend 0 [testé]. Sur TCP sous Linux, `poll` donne alors `POLLIN`, **pas** `POLLHUP` ; `POLLHUP POLLERR` vient par exemple après une écriture vers le client parti (voir concept 3, point 5) [testé]. La fiche veut que le client soit **retiré** sur erreur [fiche].
3. **`SIGPIPE`** : écrire vers un client parti **tue** le processus (exit 141) ; `signal(SIGPIPE, SIG_IGN)` ou `MSG_NOSIGNAL` le transforme en -1 (EPIPE) [man send(2) ; testé]. Lien : pipex `pipe-et-fd-a-fermer`, minitalk `signaux-et-kill`.
4. **Requêtes partielles, absurdes, géantes** : ligne de requête invalide → 400 ; en-tête de 10 000 octets → 400 ; URI géante → 414 ; corps trop grand → 413 [testé, nginx]. Aucune ne doit faire planter ni faire grossir la mémoire sans limite [sujet ; déduit].
5. **Timeouts** : un client qui n'envoie jamais la fin de son en-tête ou de son corps occupe une connexion ; nginx coupe après `client_header_timeout`/`client_body_timeout` et journalise 408 sans rien envoyer [testé] ; la RFC décrit 408 et le « graceful close » [RFC 9110 §15.5.9, RFC 9112 §9.5]. Le sujet ne fixe aucune durée (1.7). `poll` avec un délai (rend 0) permet de vérifier les horloges sans bloquer [man ; testé].
6. **Ressources** : chaque connexion fermée doit libérer son fd et sa mémoire ; la fiche fait surveiller la mémoire sous siege (« It should not go up indefinitely ») [fiche]. `ulimit -n` = 1 048 576 au banc [testé] ; sur le cluster, inconnu [à vérifier].
7. **CGI** : boucle infinie, crash, sortie vide (concept 8).
8. **Erreurs d'allocation** : « even if it runs out of memory » : un `new` qui lance `std::bad_alloc` non rattrapé termine le programme [déduit ; carte C++ concept 7, exceptions]. Au banc (Rosetta), seule une taille au-dessus de PTRDIFF_MAX le montre proprement (5.A.7).

**Man pages** : `send(2)` (EPIPE, `MSG_NOSIGNAL`), `signal(2)`, `recv(2)`, `poll(2)` (timeout), RFC 9112 §9.5, RFC 9110 §15.5.9.

**Expériences**
1. `sigpipe.cpp` (`04-sigpipe.sh`) : sans rien → `exit 141` ; avec `SIG_IGN` → `send -> -1 (Broken pipe)`, exit 0. [testé]
2. nginx avec `client_header_timeout 2s` et un en-tête jamais fini (`12-408.sh`) : `0` octet reçu, journal `"GET / HTTP/1.1" 408 0`. [testé]
3. Envoyer à nginx `n importe quoi`, un en-tête de 10 000 octets, une URI de 10 000 octets : 400, 400, 414, et nginx répond encore à la requête suivante. [testé] Et sous `ulimit -n 32`, face à 41 connexions muettes (EMFILE) : curl sort en 28, le journal note `accept4() failed (24: Too many open files)`, puis nginx répond `bonjour` une fois les clients muets partis [testé, page `robustesse`].
4. Corps annoncé à 8 octets, 3 envoyés : pas de réponse, connexion fermée au timeout. [testé]

**Atelier interactif** : « Le client pénible ». Un serveur et un client qu'on fait mal se conduire (couper au milieu, ne plus rien envoyer, fermer pendant la réponse, envoyer 1 Go) ; pour chaque cas, l'étudiant choisit ce que doit faire le serveur et voit ce que fait nginx. À défaut, expériences 1 à 4.

**Quiz**
1. *Un client ferme pendant qu'on lui envoie la réponse ; rien n'est prévu : que devient le serveur ?* **Tué par `SIGPIPE`**.
2. *Quel flag de `send` évite `SIGPIPE` ?* **`MSG_NOSIGNAL`**.
3. *nginx envoie-t-il un 408 au client trop lent ?* **Non** (1.18 : journalisé, connexion fermée).
4. *Comment une boucle sur `poll` peut-elle vérifier des timeouts si aucun client ne bouge ?* Avec le délai de `poll`, qui rend 0.

**Défi modification en soutenance** : « Ferme toute connexion restée 10 s sans rien envoyer » ou « affiche dans le terminal chaque client retiré et la raison ».

**Ressources** : R11, R4 (§9), R5 (§15.5), R18 (pipex, minitalk, C++).

---

### Concept 10 : Tester : curl, nc, telnet, navigateur, siege, tester de l'intra

**À comprendre**
1. Le sujet : « Do not test with only one program. Write your tests in a more suitable language » ; « compare your program's behaviour with NGINX's » [sujet].
2. **curl** voit tout avec `-v` ; `-w '%{http_code}'` donne le code ; `--resolve` change `Host` ; `--path-as-is` garde les `..` ; `-T` fait un PUT ; `-F` un multipart [man curl ; testé]. Il **normalise** les URL et envoie `Expect` au-delà de 1 Mio avec `--data-binary`, et à chaque `-T` [testé]. `-d @fichier` retire les fins de ligne du fichier [testé, page `tester-son-serveur`].
3. **nc** envoie exactement les octets qu'on écrit (`printf 'GET / HTTP/1.1\r\nHost: x\r\n\r\n' | nc -N 127.0.0.1 8080`) ; `nc -l` montre ce qu'envoie un client [testé]. Sans `-N`, il ne ferme pas à la fin de l'entrée [testé].
4. **telnet** : la fiche le cite ; il transforme `\r` en `\r\0` quand on lui envoie un `printf` avec `\r\n`, et `\n` en `\r\n` [testé]. Nourri par un tube, il quitte avant d'afficher la réponse : la page lit le journal de nginx [testé]. Au clavier, Entrée fait CRLF [déduit].
5. **Navigateur** : onglet réseau, en-têtes de requête et de réponse, page de listing, redirection, URL fausse [fiche]. Non testé au banc (§5.A.8).
6. **siege** : `-b` (sans pause), `-c` (clients), `-r` (répétitions) ; résumé JSON avec `availability` ; une connexion par requête par défaut [testé]. La fiche veut plus de 99,5 % sur une page vide [fiche]. Un serveur qui laisse tomber une connexion sur dix → 90 % [testé]. Un 404 n'y est pas un échec (100 %) ; un 500 ou une coupure, si [testé, page `tester-son-serveur`].
7. **Tester de l'intra** : sa mise en place exige `PUT`, un CGI `.bla`, `/post_body` limité à 100 octets (et ses chaînes mentionnent `HEAD`) ; c'est **son** cahier des charges, pas celui du sujet (2.2) [testé].
8. Écrire ses tests : une suite de requêtes et de codes attendus, rejouée après chaque modification ; Python (`socket`, `http.client`) est cité par le sujet [sujet ; déduit].

**Man pages** : `curl(1)` (R15), `nc(1)`, `siege --help`, `telnet(1)`.

**Expériences**
1. `siege -b -c 10 -r 50` sur un fichier vide servi par nginx (`09-siege.sh`) → `"transactions": 500`, `"availability": 100.00`. [testé]
2. Même siege contre un serveur python qui ferme une connexion sur dix → `"availability": 90.00`. [testé]
3. `curl -v http://127.0.0.1:8080/a/../../etc/passwd` → curl envoie `GET /etc/passwd` ; avec `--path-as-is`, nginx → 400. [testé]
4. Capturer un `telnet` avec `nc -l` puis `od -c` : `\r \0`. [testé]
5. `ubuntu_tester` : lire sa mise en place et noter ce qui sort du sujet. [testé]

**Atelier interactif** : pas utile ; une grille « requête → code attendu (RFC) → code nginx → code de mon serveur » à remplir fait mieux le travail.

**Quiz**
1. *`curl http://h/a/../b` envoie quel chemin ?* `/b`.
2. *Que mesure `availability` dans siege ?* La part de transactions que siege ne compte pas comme des échecs : au banc, un 404 donne 100 % (avec `successful_transactions: 0`), un 500 ou une coupure, 0 %.
3. *Pourquoi `nc` sans `-N` ne rend-il pas la main après la réponse ?* Il ne ferme pas sa sortie à la fin de son entrée ; le serveur garde la connexion.
4. *Le tester de l'intra demande-t-il une méthode que le sujet n'exige pas ?* **Oui** : `PUT`.

**Défi modification en soutenance** : « Ajoute un journal (une ligne par requête : méthode, cible, code, durée) » et l'utiliser pendant un siege.

**Ressources** : R15, R17, R13, R3, 2.2.

---

## 5. Incertitudes et décisions

### 5.A Incertitudes factuelles

1. **Feuille de correction actuelle** : la seule copie publique est une capture de juin 2023, antérieure de trois ans à la v24.1. Points à vérifier sur l'intra : « ANY file descriptor » ou exemption des fichiers ordinaires ; test des « different hostnames » alors que le sujet met les virtual hosts hors sujet ; présence d'une modification en soutenance ; drapeau « Can't support / explain code ». **À vérifier sur l'intra.**
2. **Système du cluster** : la fiche fait installer siege « with homebrew » (macOS ?), le sujet a un chapitre « For MacOS only », les cartes précédentes supposent Linux x86_64. Le banc est Linux amd64 ; `kqueue` et le comportement de `write` sous macOS n'ont pas été essayés. Le compilateur et les versions (curl, siege, Python, nginx) du cluster ne sont pas connus. **À demander à l'auteur.**
3. **Pièces jointes de l'intra** (`tester`, `ubuntu_tester`, `cgi_tester`, `ubuntu_cgi_tester`) : lues dans des dépôts d'étudiants, pas sur l'intra ; empreintes SHA-256 en 2.2. Il faut les comparer à celles de l'intra avant de citer leur sortie dans une page. Les binaires ont été lancés **dans le conteneur** (`--network none`, copie en lecture seule), jamais sur l'hôte.
4. **`fcntl` et `FD_CLOEXEC`** : la liste du sujet (« F_SETFL, O_NONBLOCK and, FD_CLOEXEC ») ne permet pas de poser `FD_CLOEXEC`, qui se pose avec `F_SETFD` [man fcntl(2) ; testé : `F_SETFL` rend 0 et ne change rien]. Coquille du sujet ou interdiction voulue de `F_SETFD` ? Et cette restriction « For MacOS only » vaut-elle sous Linux ? **À trancher avec l'auteur** (ou la pédagogie) avant qu'une page en parle.
5. **Pourquoi `errno` est interdit après `read`/`write`** : ni le sujet ni la fiche ne l'expliquent. L'explication du concept 3 (avec `poll`, un -1 se traite comme une erreur et le client est retiré) est **une hypothèse** [déduit] ; elle est cohérente avec la fiche (« if an error is returned, the client is removed »).
6. **Banc** : amd64 émulé seulement ; pas de passe arm64 ni macOS (l'image n'existe qu'en amd64). Le nombre d'octets acceptés par `send` avant EAGAIN (236 544 avec un `socketpair` AF_UNIX) dépend du noyau (6.12.69-linuxkit ici) : les pages ne citent pas le chiffre.
7. **Artefacts de Rosetta** : `poll` sur fd 0 fermé → `POLLIN` au lieu de `POLLNVAL` ; nginx affiche `98: Unknown error` pour EADDRINUSE. Non expliqué pour le second (table `strerror` de nginx sous émulation ?) [à vérifier en arm64 natif]. Aucune page ne cite ces sorties. Sous Rosetta encore, `ulimit -v` fait planter l'émulateur (« mmap_anonymous_rw mmap failed »), comme un `new` sous PTRDIFF_MAX (« could not find free space », exit 133) ; seule une taille au-dessus de PTRDIFF_MAX donne un `bad_alloc` propre [testé, page `robustesse`], et c'est le seul cas que la page montre.
8. **Navigateur** : rien n'a été testé avec un navigateur (pas d'interface au banc). Ce que la fiche fait regarder (onglet réseau, listing, redirection) est décrit, pas vérifié.
9. **Seuil d'`Expect: 100-continue`** : 1 Mio dans curl 7.81 pour `--data-binary`, toujours pour `-T` [testé] ; d'autres versions de curl ont d'autres seuils [à vérifier ; ne pas donner le chiffre comme universel].
10. **nginx 1.18** (2020, Ubuntu 22.04) : les écarts à la RFC relevés en 2.3 (405 sans `Allow`, 405 pour une méthode inconnue, `Content-Length` + `Transfer-Encoding` sans fermeture, 408 non envoyé, PUT vide → 500) sont ceux de **cette version** ; une version récente peut différer [à vérifier avant de les présenter comme « ce que fait nginx »]. Les pages diront « nginx 1.18 ».
11. **Python** : `CGIHTTPRequestHandler` est retiré en 3.15 ; si le cluster a un Python récent, `python3 -m http.server --cgi` n'existe plus. Les pages qui l'utilisent doivent dire « au banc (Python 3.10) ».
12. **TIME_WAIT et `SO_REUSEADDR` des deux côtés** : levée le 2026-11-13. socket(7) le dit (NOTES, « set both in the previous program … and in the program that wants to reuse the port »), et ip(7) le délai après fermeture (« unavailable for some time after closing, unless the SO_REUSEADDR flag has been set ») [man-pages 5.10] ; concorde avec les essais (2.3). La page `sockets-tcp` cite les deux.
13. **MDN** (R16) : pages ouvertes, pas relues phrase à phrase. Le passage sur `multipart/form-data` n'a pas été lu.
14. **Lecture de la capture de la fiche** : faite par tranches (en-tête compris) ; concordance avec la transcription vérifiée sur toutes les sections, pas mot à mot sur chaque ligne. La capture vient d'un campus (Lausanne) qui installait siege avec homebrew : le « with homebrew » de la fiche est peut-être propre aux postes macOS de 2023 [déduit].
15. **Réponses des quiz** : celles qui portent sur un original (curl, nginx, poll, send, bind, php-cgi, siege) sont mesurées ; celles qui portent sur la RFC sont citées ; aucune ne tranche un point où le sujet se tait (code d'un upload, timeouts, format de la configuration).

### 5.B Décisions (proposées le 2026-11-13, à valider par l'auteur)

1. **Règle anti-corrigé propre à webserv** : aucune boucle d'événements écrite (ni `poll`, ni `select`, ni `epoll_wait` dans une boucle avec `accept`/`recv`/`send`) ; aucun parser de requête HTTP, de corps `chunked`, de `multipart` ni de fichier de configuration ; aucune classe du projet (`Server`, `Client`, `Connection`, `Request`, `Response`, `Config`, `Location`, `Router`, `CgiHandler`…) ni son interface ; aucun lancement de CGI assemblé (`fork` + `pipe` + `dup2` + `chdir` + `execve` + environnement) ; aucun fichier de configuration pour webserv ; aucune machine à états. Les mécanismes se montrent sur des **originaux** (curl, nc, telnet, siege, nginx, `python3 -m http.server`, php-cgi) et sur des **jouets C++98 qui font une seule chose** (Annexe A : `bind`, `poll` sur stdin, `read` non bloquant, `send` jusqu'au refus, `recv` jusqu'à 0, `send` vers un pair fermé, `fcntl`, `htons`) ; aucun jouet n'enchaîne `socket` + `bind` + `listen` + `accept` (les serveurs d'essai sont des one-liners python ou nc). Deux de ces one-liners python sont de petits serveurs **bloquants** (un `accept`, une réponse écrite en dur, puis `close`) : celui qui ferme une connexion sur dix pour siege, et celui qui répond sans `Content-Length` (remplacé par `nc -l` et une réponse écrite en dur dans la page `requetes-et-reponses-http`) ; ils sont séquentiels, sans `poll` ni analyse de la requête, et ne servent qu'à fabriquer un mauvais comportement. À garder dans les pages ? Le découpage d'une requête, la fin du corps et les états d'une connexion restent des **questions** (concepts 3, 4, 7). Bout à bout, les dix pages ne doivent pas permettre d'assembler un serveur : à relire dans ce sens avant la PR.
2. **Ce que la fiche demande** : contrairement aux modules C++, la fiche webserv ne révèle pas de solution ; ses exigences (une lecture ou écriture par client et par tour, -1 et 0, 99,5 %, même port deux fois) vont **dans les pages**, étiquetées [fiche] et datées.
3. **Configurations nginx dans les pages** : une notion étudiée par expérience (une directive, ou deux `location` qui comparent `root` et `alias` dans `07-nginx-alias.sh`), sur un `server` d'une ligne (`listen 127.0.0.1:8080; root /tmp/www;`), jamais un `server` qui réunit routes, CGI, upload et pages d'erreur. Elles décrivent nginx, pas un format pour webserv. Oui ou non ?
4. **php-cgi lancé à la main** (`env -i REDIRECT_STATUS=200 REQUEST_METHOD=GET SCRIPT_FILENAME=… php-cgi`) et **`ubuntu_cgi_tester` lancé avec `env -i` et un pipe** : ils montrent l'interface CGI (variables, stdin, `Status:`) sans `fork` ni `execve` écrits, mais ils sont à un pas de « l'environnement à construire ». Proposition : dans les pages, garder l'hôte de référence (`python3 -m http.server --cgi`, concept 8, expériences 1 à 3) et, pour php-cgi, seulement le message « Security Alert! » et le rôle de `REDIRECT_STATUS` ; garder les commandes `env -i` dans la carte. L'atelier « De l'URL à l'environnement » reste une table URL → variables (RFC 3875), sans code.
5. **Beej's Guide** : écarté à cause de `pollserver.c` (3.2) ; la carte ft_irc propose au contraire de garder les chapitres 1 à 6 avec un avertissement : à trancher une fois pour les deux projets. Garder les chapitres 5 et 6 (appels système, `getaddrinfo`, un client et un serveur simples, **sans** `poll`) ? Ils contiennent aussi un serveur `fork` complet (`server.c`) : je propose de ne pas le citer du tout.
6. **Virtual hosts** : les pages suivent le sujet v24.1 (« out of scope », permis) et signalent que la fiche de 2023 les teste encore avec `curl --resolve`. À confirmer selon la fiche actuelle (5.A.1).
7. **Tester de l'intra** : présenté comme un outil (« Using it is not mandatory »), avec ce qu'il exige en plus du sujet (`PUT`, `.bla`, `/post_body` ; `HEAD` seulement d'après ses chaînes). Sa mise en place est citée mot pour mot dans la carte ; dans une page, résumée.
8. **STL** : le sujet webserv ne reprend pas l'interdiction des modules C++ ; les pages peuvent dire que `std::map`, `std::string`, `std::vector` sont utilisables (C++98). À confirmer.
9. **`SOCK_NONBLOCK`, `fcntl` sous Linux** : les pages montrent `fcntl(fd, F_SETFL, O_NONBLOCK)` (le seul usage que le sujet décrit) et ne parlent pas de `SOCK_NONBLOCK` ni d'`accept4` (absent de la liste). `inet_pton` des jouets : gardé pour la brièveté, avec la mention « pas dans la liste du sujet, utilise `getaddrinfo` » ; le remplacer par `getaddrinfo` rendrait le jouet plus proche du code du projet.
10. **Pages communes avec ft_irc** : `sockets-tcp` et `non-bloquant-et-poll` n'ont rien d'HTTP ; une seule rédaction servie aux deux projets (deux entrées au registre, ou un renvoi). Les commandes de ces deux pages tournent aussi dans `horizon-docs-verif-ft_irc:22.04` (g++, nc, python3, iproute2), sauf siege et nginx, qu'elles n'utilisent pas [déduit du Dockerfile ft_irc ; non rejoué]. La carte ft_irc (relue le 2026-11-13) propose les **mêmes slugs** `sockets-tcp` et `non-bloquant-et-poll`, plus `deconnexions-et-sigpipe` « commune avec webserv (en grande partie) », qui recoupe le début de `robustesse` (déconnexions, `SIGPIPE`) : à fusionner ou à faire renvoyer l'une à l'autre.
11. **Bonus** : pas de page ; cookies dans le concept 4, CGI multiples dans le concept 8. Une onzième page « Cookies et sessions » si l'auteur préfère.
12. **Uploads** : la page ne dit pas s'il faut extraire le fichier d'un `multipart` ou ranger le corps entier ; elle montre les deux formes et laisse le choix, à justifier en soutenance.
13. **Durées dans les vérifications** : quatre expériences dépendent d'un délai voulu (`poll` qui expire, `Expect` d'environ 1 s, `client_header_timeout 2s`, CGI en boucle coupé par `curl --max-time 2`) ; la regex porte sur ce qui est reçu, jamais sur la durée ; pire cas mesuré 8,6 s machine chargée, sauf une commande ponctuelle à 38,6 s juste après la reconstruction de l'image, Docker partagé (en-tête). Acceptable, ou faut-il préchauffer l'image avant `npm run docs:verifier` ?
14. **Slugs** : `vue-ensemble`, `sockets-tcp`, `non-bloquant-et-poll`, `requetes-et-reponses-http`, `methodes-et-codes-de-statut`, `fichier-de-configuration`, `uploads`, `cgi`, `robustesse`, `tester-son-serveur`. Clé du projet `webserv`.
15. **Image du banc** : nouvelle image `horizon-docs-verif-webserv:22.04` (amd64, `--network none`, aucune capacité). Entrée à ajouter dans `BANCS` de `scripts/verifier-docs.ts` : `{ image: 'horizon-docs-verif-webserv:22.04', dockerfile: 'scripts/verifier-docs-webserv.Dockerfile', plateforme: 'linux/amd64', options: ['--network', 'none'] }` (le champ `options` existe sur la branche netpractice, pas encore sur celle-ci). Rien ne demande de démon Docker : aucune vérification n'est en `verif: null` pour cette raison ; seules celles qui demandent un navigateur le seraient.

### 5.C Errata et rulings de la rédaction (2026-11-13)

**Errata** relevés en écrivant les pages ; chacun est corrigé à l'endroit indiqué de cette carte.

1. **`POLLHUP` sur TCP** (page `non-bloquant-et-poll`) : une fermeture du pair donne `POLLIN`, pas `POLLHUP` ; `POLLHUP POLLERR` vient par exemple après une écriture vers le pair parti. Concept 3 point 5, concept 9 point 2. À reporter aussi dans la carte ft_irc.
2. **`chunked` et `client_max_body_size`** (revue de `fichier-de-configuration`) : sans `dav_methods`, un `POST` en `chunked` reçoit 405, quelle que soit sa taille ; le 413 sur `Content-Length` vient avant tout traitement. Concept 6 point 6 et expérience 6, concept 7 point 4.
3. **`PUT` dans un dossier non inscriptible** (page `uploads`) : 500, pas 403 ; le 403 est celui d'un `DELETE`. Concept 7 point 7 et expérience 4.
4. **`Content-Length` du multipart** (page `uploads`) : 307 au banc de la page, 313 dans la capture de la carte ; le nombre dépend du fichier. 2.3.
5. **`curl -T` et `Expect`** (page `uploads`) : `Expect: 100-continue` même pour 8 octets ; au-delà de sa limite, nginx répond 413 sans `100 Continue`. 2.3, concept 7 point 5, concept 10 point 2, 5.A.9.
6. **php-cgi** (page `cgi`) : `REDIRECT_STATUS` n'est exigé qu'avec `REQUEST_METHOD` (ou `GATEWAY_INTERFACE`) ; `cgi.force_redirect` est à On par défaut dans PHP, pas par le paquet Ubuntu ; fichier absent avec `SCRIPT_FILENAME` seul : `Status: 404` sans corps ; en-têtes en CRLF. Concept 8 point 7 et expérience 4, 2.3 (CGI).
7. **Python, hôte CGI** (page `cgi`) : pas d'EOF après le corps, même en `POST` ; `Status:` passé comme un en-tête derrière le 200 ; scripts lancés sous `nobody` ; `HTTP_COOKIE` et `HTTP_REFERER` vides, pas de `HTTP_HOST`. 2.3 (CGI).
8. **Python sans ligne de statut** (page `robustesse`) : réponse à `n importe quoi` par le seul corps HTML. 2.3 (ce que répond nginx).
9. **Rosetta** (page `robustesse`) : `ulimit -v` et un `new` sous PTRDIFF_MAX font planter l'émulateur (exit 133). 5.A.7, concept 9 point 8.
10. **`EMFILE`** (page `robustesse`) : nginx sous `ulimit -n 32` face à 41 connexions muettes. Concept 9 expérience 3.
11. **siege** (page `tester-son-serveur`) : `availability` compte un 404 comme transaction (100 %) ; nombre de `TIME-WAIT` variable ; `siege -C` affiche 25 clients, `--help` dit 10 (non tranché). 2.3 (Charge), concept 10 point 6, quiz 2.
12. **telnet par un tube** (page `tester-son-serveur`) : il quitte avant d'afficher la réponse ; la page lit le journal de nginx. 2.3, concept 10 point 4.
13. **`curl -d @fichier`** (page `tester-son-serveur`) : retire les fins de ligne du fichier. Concept 10 point 2.

**Rulings** (lignes `Ruling` du suivi de la rédaction)

- Tâche 1 faite par le contrôleur ; revue de la page N en parallèle de l'écriture de N+1 ; relecture stricte pour `non-bloquant-et-poll`, `requetes-et-reponses-http`, `fichier-de-configuration`, `cgi` et la relecture finale.
- Pages `requetes-et-reponses-http` et `uploads` : les encadrés sur la RFC 9112 ne renvoient pas à §7.1 (`chunked`), dont §7.1.3 donne le pseudo-code de décodage, et aucune page ne signale que la RFC décrit une façon de lire un message. Coût : un renvoi précis de moins.
- Page `uploads` : la RFC 7578 et le module DAV de nginx, liés par la page, sont ajoutés à §3.1 (R19, R20) comme sources primaires. Coût : deux liens de plus à valider par l'auteur.
- Index : les `outils` remplis avec la page `tester-son-serveur` sont gardés (R4, R5, R6, R13, R15, R3) ; la copie de la fiche (R3) est acceptée, comme dans les `outils` de libft et minishell.

**Retiré à la relecture finale**

1. Retiré à la relecture finale : le port 8080 des sondes `CLOSE-WAIT` (`non-bloquant-et-poll`, 8111 ; `robustesse` garde 8142) et leurs attentes sans fin ; un port déjà pris fait sortir la commande en échec (`kill -0 $n || exit 1`), les boucles `CLOSE-WAIT` abandonnent après 5 s.
2. Retiré à la relecture finale : les renvois au pseudo-code `chunked` (la phrase « La RFC décrit aussi une façon de lire un message » de `requetes-et-reponses-http`, le §7.1 des encadrés de `requetes-et-reponses-http` et `uploads`).
3. Retiré à la relecture finale : l'essai `QUERY_STRING` de php-cgi (page `cgi`) ; avec les autres variables, il redonnait l'invocation minimale. Texte, QCM et verif ajustés.
4. Retiré à la relecture finale : le lien « How nginx processes a request » de `fichier-de-configuration` ; le nom reste, sans lien.
5. Retiré à la relecture finale : la phrase de `sockets-tcp` qui disait que `non-bloquant-et-poll` répond à « quand appeler `accept` » ; elle dit maintenant ce que `poll` annonce pour une socket d'écoute.
6. Retiré à la relecture finale : le U+00A0 littéral de `const N` dans `cgi`, `robustesse` et `uploads`, remplacé par `'\u00a0'` comme les autres pages.
7. Retiré à la relecture finale : le test des liens « Comprendre » (`tests/web/projets.test.tsx`) qui ne vérifiait pas le texte de la ligne Webserv.

**À faire valider par l'auteur (dans la PR)**

1. **Pas de pages communes avec ft_irc** (§5.B.10) : chaque projet garde ses pages sockets et `poll`. Coût : un contenu proche écrit deux fois.
2. **Beej** (§5.B.5) : le plan autorise les chapitres 1 à 6, jamais le chapitre 7. Dans les faits, aucune page webserv ne le cite, et §3.2 le classe encore parmi les ressources écartées : le laisser hors des pages, ou l'ajouter ?
3. **Fiche de 2023** (§5.B.2, 5.B.6) : ses exigences sont dans les pages, étiquetées et datées ; les virtual hosts suivent le sujet (hors sujet, permis), l'écart est signalé. À confronter à la fiche de l'intra (5.A.1).
4. **Encadrés RFC 9112 sans §7.1** (`requetes-et-reponses-http`, `uploads`, ruling ci-dessus).
5. **R19 et R20** (RFC 7578, module DAV de nginx), ajoutés à §3.1 pour la page `uploads`.
6. **Les outils de l'index** : RFC 9112, RFC 9110, RFC 3875, nginx `ngx_http_core_module`, manuel de curl, et la copie de la fiche (wormav, juin 2023), seule copie publique, antérieure au sujet 24.1. Aucune ne donne de solution.
7. **Héritage `server` → `location`** : aucune page ne l'énonce (vérifié au bouclage) ; il se voit en creux dans `fichier-de-configuration` (`return-301`, `index-page`, `taille-max` : nginx applique les réglages du `server` sans `location`). À surveiller dans les révisions, pour qu'aucune page ne donne la règle.
8. **Types MIME absents** : concept 6 point 9 et 2.3 les portent, mais aucune page ; le sujet veut « a fully static website », et la fiche le fait ouvrir dans un navigateur. Proposition de la revue : une expérience d'une directive dans `fichier-de-configuration` (un `.css` sans puis avec `include /etc/nginx/mime.types`), ou une étape du navigateur dans `tester-son-serveur`. À trancher.
9. **RFC 9112 dans les outils de l'index** : elle contient le pseudo-code de décodage `chunked` (§7.1.3). Gardée parce qu'elle fait foi pour HTTP/1.1 ; les pages n'y renvoient pas.

---

## Annexe A : programmes et commandes du banc

Dossier de travail de la session (`banc/`), monté en `/w` pour `verif.sh` ; les commandes de `temps/` sont écrites comme une page (sans montage). Les jouets C++98 font **une** chose chacun ; aucun n'écoute ni n'accepte de connexion. Les serveurs d'essai sont des one-liners `python3 -c` ou `nc -l`, et nginx avec un `server` d'une ligne.

Compilation : `c++ -Wall -Wextra -Werror -std=c++98` (`CXX` de `verif.sh`).

### `m.sh`, `temps.sh`

```sh
#!/bin/bash
# m.sh : ./m.sh 'commande' ; conteneur du banc, dossier courant monté en /w, --network none
docker run --rm --init --name webserv-carte-m-$$-$RANDOM --platform linux/amd64 --network none \
  -v "$PWD":/w -w /w horizon-docs-verif-webserv:22.04 timeout 150 bash -c "$1"
```

```sh
#!/bin/bash
# temps.sh : chaque commande de temps/ comme une page la lancerait : un docker run sans montage, bash --posix -c, --network none.
cd "$(dirname "$0")/temps"
for f in *.sh; do
  s=$(python3 -c 'import time; print(time.time())')
  out=$(docker run --rm --init --name "webserv-carte-t-$$-${f%.sh}" --platform linux/amd64 --network none horizon-docs-verif-webserv:22.04 bash --posix -c "$(cat "$f")" 2>&1)
  r=$?
  e=$(python3 -c 'import time; print(time.time())')
  printf '== %s : exit %s, %s s\n' "$f" "$r" "$(python3 -c "print(round($e - $s, 1))")"
  printf '%s\n' "$out" | sed 's/^/  | /'
done
```

### `verif.sh`

```sh
#!/bin/bash
# Lancé dans le conteneur depuis /w : ./m.sh 'bash ./verif.sh'
# Image horizon-docs-verif-webserv:22.04 (amd64), --network none : tout passe par le loopback.
set -u
CXX="c++ -Wall -Wextra -Werror -std=c++98"
attendre() { until ss -ltn | grep -q ":$1 "; do :; done; }
libre() { while ss -ltn | grep -q ":$1 "; do :; done; }
ms() { echo $(( ($(date +%s%N) - $1) / 1000000 )); }

echo "### versions"
c++ --version | head -1; curl --version | head -1; nginx -v 2>&1; php-cgi -v | head -1; python3 --version
siege -V 2>&1 | grep -m1 SIEGE; dpkg -l netcat-openbsd telnet | awk '/^ii/{print $2, $3}'; uname -m; uname -r; ulimit -n

echo "### jouets C++98"
mkdir -p /tmp/b; for f in *.cpp; do $CXX "$f" -o "/tmp/b/${f%.cpp}" || echo "ECHEC $f"; done

echo "### octets (htons)"; /tmp/b/octets

echo "### bind : port pris par nc -l"
/tmp/b/bind 127.0.0.1 8080
nc -l 127.0.0.1 8080 & attendre 8080
/tmp/b/bind 127.0.0.1 8080; /tmp/b/bind 127.0.0.1 8080 reuse; /tmp/b/bind 0.0.0.0 8080 reuse; /tmp/b/bind 127.0.0.2 8080
kill %1; wait; libre 8080

echo "### bind : TIME_WAIT laissé par un serveur sans SO_REUSEADDR"
python3 -c '
import socket
s = socket.socket(); s.bind(("127.0.0.1", 9080)); s.listen(1)
c, _ = s.accept(); c.close(); s.close()' & attendre 9080
nc 127.0.0.1 9080 < /dev/null; wait
ss -tan | grep ':9080 ' | awk '{print $1, $4, $5}'
/tmp/b/bind 127.0.0.1 9080; /tmp/b/bind 127.0.0.1 9080 reuse

echo "### bind : TIME_WAIT laissé par un serveur avec SO_REUSEADDR"
python3 -c '
import socket
s = socket.socket(); s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1); s.bind(("127.0.0.1", 9081)); s.listen(1)
c, _ = s.accept(); c.close(); s.close()' & attendre 9081
nc 127.0.0.1 9081 < /dev/null; wait
ss -tan | grep ':9081 ' | awk '{print $1, $4, $5}'
/tmp/b/bind 127.0.0.1 9081; /tmp/b/bind 127.0.0.1 9081 reuse

echo "### bind : le client ferme en premier"
python3 -c '
import socket
s = socket.socket(); s.bind(("127.0.0.1", 9082)); s.listen(1)
c, _ = s.accept(); c.recv(10); c.close(); s.close()' & attendre 9082
nc -N 127.0.0.1 9082 < /dev/null; wait
ss -tan | grep ':9082 ' | awk '{print $1, $4, $5}'; /tmp/b/bind 127.0.0.1 9082

echo "### listen sans accept : la connexion est établie quand même"
python3 -c '
import socket, time
s = socket.socket(); s.bind(("127.0.0.1", 9083)); s.listen(5); time.sleep(4)' & attendre 9083
curl -sv --max-time 2 http://127.0.0.1:9083/ 2>&1 | grep -E 'Connected|timed out'
ss -tn | grep ':9083 ' | awk '{print $1, $2, $4, $5}'; ss -ltn | grep ':9083 ' | awk '{print $1, $2, $3, $4}'; kill %1; wait

echo "### getaddrinfo : localhost"; getent ahosts localhost | awk '$2 == "STREAM" {print $1}'

echo "### poll sur l'entrée standard (attente)"
printf abc | /tmp/b/attente 1000
/tmp/b/attente 100 < /dev/null
/tmp/b/attente 100 < /w/bind.cpp
s=$(date +%s%N); sleep 3 | /tmp/b/attente 200; echo "  ($(ms $s) ms)"
s=$(date +%s%N); (sleep 0.3; printf x) | /tmp/b/attente 5000; echo "  ($(ms $s) ms)"

echo "### read non bloquant (nonbloc)"
sleep 2 | /tmp/b/nonbloc
printf abc | (sleep 0.5; /tmp/b/nonbloc)
/tmp/b/nonbloc < /dev/null

echo "### send non bloquant, tampon plein (plein)"; /tmp/b/plein | tail -3

echo "### recv : octets puis 0 (fin)"; /tmp/b/fin

echo "### SIGPIPE (sigpipe)"
/tmp/b/sigpipe; echo "exit $?"; /tmp/b/sigpipe ignore; echo "exit $?"; /tmp/b/sigpipe nosignal; echo "exit $?"

echo "### fcntl et FD_CLOEXEC (cloexec)"; /tmp/b/cloexec

echo "### ce que curl envoie (capturé par nc -l)"
capture() { nc -l 127.0.0.1 8080 > /tmp/req & attendre 8080; "$@" > /dev/null 2>&1; echo "curl exit $?"; wait; }
capture curl -s --max-time 1 'http://127.0.0.1:8080/dossier/page.html?x=1'; cat -A /tmp/req
echo "-- -d"; capture curl -s --max-time 1 -d 'nom=Ada&age=36' http://127.0.0.1:8080/form; cat -A /tmp/req; echo
echo "-- chunked"; printf 'ligne1\nligne2\n' > /tmp/petit
capture curl -s --max-time 1 -H 'Transfer-Encoding: chunked' --data-binary @/tmp/petit http://127.0.0.1:8080/up; cat -A /tmp/req
echo "-- -F"; capture curl -s --max-time 1 -F 'fichier=@/tmp/petit' -F 'titre=essai' http://127.0.0.1:8080/up; cat -A /tmp/req | sed 's/-\{20,\}[0-9a-f]*/<boundary>/g'
echo "-- --resolve"; capture curl -s --max-time 1 --resolve exemple.com:8080:127.0.0.1 http://exemple.com:8080/; sed -n 1,2p /tmp/req | cat -A
echo "-- -X DELETE"; capture curl -s --max-time 1 -X DELETE http://127.0.0.1:8080/fichier.txt; head -1 /tmp/req | cat -A
echo "-- -T"; capture curl -s --max-time 1 -T /tmp/petit http://127.0.0.1:8080/; head -1 /tmp/req | cat -A
echo "-- .. sans --path-as-is"; capture curl -s --max-time 1 http://127.0.0.1:8080/a/../../etc/passwd; head -1 /tmp/req | cat -A
echo "-- Expect"
for n in 1048576 1048577; do head -c $n /dev/zero > /tmp/g; nc -l 127.0.0.1 8080 > /tmp/req & attendre 8080; s=$(date +%s%N)
  curl -s --max-time 4 --data-binary @/tmp/g http://127.0.0.1:8080/up > /dev/null; t=$(ms $s); wait
  echo "$n octets : $(grep -ac '^Expect: 100-continue' /tmp/req) ligne Expect, $(wc -c < /tmp/req) octets recus, ${t} ms"; done
echo "-- delai entre l'en-tete et le corps (Expect: 100-continue, aucun 100 Continue envoye)"
python3 -c '
import socket, time
s = socket.socket(); s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1); s.bind(("127.0.0.1", 8080)); s.listen(1)
c, _ = s.accept(); d = b""
while b"\r\n\r\n" not in d: d += c.recv(65536)
t0 = time.time(); reste = d.split(b"\r\n\r\n", 1)[1]
if not reste: c.recv(65536)
print("Expect" in d.decode(), "corps apres %.2f s" % (time.time() - t0))
c.sendall(b"HTTP/1.1 200 OK\r\nContent-Length: 0\r\nConnection: close\r\n\r\n"); c.close()' > /tmp/delai & attendre 8080
curl -s --data-binary @/tmp/g http://127.0.0.1:8080/up > /dev/null; wait; cat /tmp/delai
echo "-- telnet"
nc -l 127.0.0.1 8080 > /tmp/req & attendre 8080; (printf 'GET / HTTP/1.0\r\n\r\n'; sleep 1) | telnet 127.0.0.1 8080 > /dev/null 2>&1; wait; od -c /tmp/req | head -3
nc -l 127.0.0.1 8080 > /tmp/req & attendre 8080; (printf 'GET / HTTP/1.0\n\n'; sleep 1) | telnet 127.0.0.1 8080 > /dev/null 2>&1; wait; od -c /tmp/req | head -3

echo "### réponses sans Content-Length (serveur python qui garde la connexion)"
repond() { python3 -c '
import socket, sys, time
s = socket.socket(); s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1); s.bind(("127.0.0.1", 8080)); s.listen(1)
c, _ = s.accept(); c.recv(4096); c.sendall(sys.argv[1].encode().decode("unicode_escape").encode()); time.sleep(3)' "$1" & attendre 8080; }
for r in 'HTTP/1.1 200 OK\r\n\r\nbonjour\n' 'HTTP/1.1 200 OK\r\nContent-Length: 8\r\n\r\nbonjour\n' 'HTTP/1.1 200 OK\r\nContent-Length: 20\r\n\r\nbonjour\n'; do
  repond "$r"; s=$(date +%s%N); b=$(curl -s --max-time 1 http://127.0.0.1:8080/); echo "[$r] corps=$b curl exit $? apres $(ms $s) ms"; wait; libre 8080; done

echo "### nginx : requêtes écrites à la main"
mkdir -p /tmp/www/dossier /tmp/www/vide /tmp/www/pouic/toto
echo bonjour > /tmp/www/index.html; echo dans le dossier > /tmp/www/dossier/index.html; echo page > /tmp/www/dossier/page.txt
echo pouet > /tmp/www/pouic/toto/pouet; echo perso > /tmp/www/perdu.html; echo 'avec espace' > '/tmp/www/mon fichier.txt'; chmod 777 /tmp/www
serveur() { printf 'pid /tmp/n.pid; error_log /tmp/err.log; events {}\nhttp { access_log /tmp/acc.log; include /etc/nginx/mime.types; %s }\n' "$1" > /tmp/n.conf; nginx -c /tmp/n.conf 2>&1; }
arret() { nginx -s stop -c /tmp/n.conf; libre 8080; libre 8081; }
envoie() { printf "$1" | timeout 5 nc -N 127.0.0.1 8080 | tr -d '\r' | grep -E '^HTTP/|^Content-Length|^Location|^Allow|^Connection' | tr '\n' ' '; echo; }
serveur 'server { listen 127.0.0.1:8080; root /tmp/www; client_max_body_size 10; client_header_timeout 2s; client_body_timeout 2s; }'; attendre 8080
for q in 'GET / HTTP/1.1\r\nHost: x\r\n\r\n' 'GET / HTTP/1.1\r\n\r\n' 'GET / HTTP/1.0\r\n\r\n' 'GET / HTTP/1.1\nHost: x\n\n' \
  'FOO / HTTP/1.1\r\nHost: x\r\n\r\n' 'get / HTTP/1.1\r\nHost: x\r\n\r\n' 'GET / HTTP/2.0\r\nHost: x\r\n\r\n' 'GET / HTTP/1.1\r\nHost: x\r\nHost: y\r\n\r\n' \
  'GET / HTTP/1.1\r\nHost: x\r\nContent-Length: abc\r\n\r\n' 'n importe quoi\r\n\r\n' 'HEAD / HTTP/1.1\r\nHost: x\r\n\r\n' \
  'POST / HTTP/1.1\r\nHost: x\r\nContent-Length: 3\r\n\r\nabc' 'POST / HTTP/1.1\r\nHost: x\r\nContent-Length: 20\r\n\r\n01234567890123456789' \
  'DELETE /index.html HTTP/1.1\r\nHost: x\r\n\r\n' 'GET /absent HTTP/1.1\r\nHost: x\r\n\r\n' 'GET /dossier HTTP/1.1\r\nHost: x\r\n\r\n' \
  'GET /vide/ HTTP/1.1\r\nHost: x\r\n\r\n' 'GET /../../etc/passwd HTTP/1.1\r\nHost: x\r\n\r\n' 'GET /mon%%20fichier.txt HTTP/1.1\r\nHost: x\r\n\r\n' \
  'POST / HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: gzip\r\n\r\n' 'GET /index.html?x=1 HTTP/1.1\r\nHost: x\r\n\r\n' \
  'GET / HTTP/1.1\r\nHost: x\r\n\r\nGET /absent HTTP/1.1\r\nHost: x\r\n\r\n'; do
  printf '%-50.50s => ' "$(printf '%s' "$q" | sed 's/\\r\\n/|/g')"; envoie "$q"; done
L=$(head -c 10000 /dev/zero | tr '\0' a)
curl -s -o /dev/null -w '%{http_code} en-tete de 10000 octets\n' -H "X-Long: $L" http://127.0.0.1:8080/
curl -s -o /dev/null -w '%{http_code} URI de 10000 octets\n' "http://127.0.0.1:8080/$L"
curl -s -o /dev/null -w '%{http_code} curl sans --path-as-is\n' http://127.0.0.1:8080/a/../../etc/passwd
curl -s -o /dev/null -w '%{http_code} curl --path-as-is\n' --path-as-is http://127.0.0.1:8080/a/../../etc/passwd
echo "-- telnet vers nginx"; (printf 'GET / HTTP/1.0\r\n\r\n'; sleep 1) | telnet 127.0.0.1 8080 2>/dev/null | tr -d '\r' | grep '^HTTP/'
(printf 'GET / HTTP/1.0\n\n'; sleep 1) | telnet 127.0.0.1 8080 2>/dev/null | tr -d '\r' | grep '^HTTP/'
echo "-- requete en deux morceaux"; (printf 'GET / HT'; sleep 0.5; printf 'TP/1.1\r\nHost: x\r\n\r\n') | timeout 5 nc -N 127.0.0.1 8080 | head -1
echo "-- en-tete jamais fini (client_header_timeout 2s)"; : > /tmp/acc.log
(printf 'GET / HTTP/1.1\r\nHost: x\r\n'; sleep 4) | timeout 6 nc 127.0.0.1 8080 | wc -c; cat /tmp/acc.log
echo "-- reutilisation de connexion"; curl -sv http://127.0.0.1:8080/ http://127.0.0.1:8080/dossier/ 2>&1 | grep -E 'Connected|Re-using|left intact|Closing'
curl -sv --http1.0 http://127.0.0.1:8080/ http://127.0.0.1:8080/dossier/ 2>&1 | grep -E 'Connected|Re-using|left intact|Closing'
echo "-- HEAD"; curl -sI http://127.0.0.1:8080/ | tr -d '\r' | grep -E 'HTTP/|Content-Length'
arret

echo "### nginx : corps (dav_methods PUT DELETE, client_max_body_size 10)"
serveur 'server { listen 127.0.0.1:8080; root /tmp/www; client_max_body_size 10; dav_methods PUT DELETE; client_body_timeout 2s; }'; attendre 8080
echo "-- corps annonce a 8, 3 envoyes (client_body_timeout 2s)"; : > /tmp/acc.log
(printf 'PUT /x HTTP/1.1\r\nHost: x\r\nContent-Length: 8\r\n\r\nabc'; sleep 4) | timeout 6 nc 127.0.0.1 8080 | wc -c; cat /tmp/acc.log
for q in 'PUT /a.txt HTTP/1.1\r\nHost: x\r\nContent-Length: 5\r\n\r\nabcde' 'PUT /a.txt HTTP/1.1\r\nHost: x\r\nContent-Length: 5\r\n\r\nvwxyz' \
  'PUT /b.txt HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\n3\r\nabc\r\n4\r\ndefg\r\n0\r\n\r\n' \
  'PUT /c.txt HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\n14\r\n01234567890123456789\r\n0\r\n\r\n' \
  'PUT /d.txt HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\n\r\nzz\r\nabc\r\n0\r\n\r\n' \
  'PUT /e.txt HTTP/1.1\r\nHost: x\r\nContent-Length: 3\r\nTransfer-Encoding: chunked\r\n\r\n3\r\nabc\r\n0\r\n\r\n' \
  'PUT /f.txt HTTP/1.1\r\nHost: x\r\n\r\n' 'DELETE /a.txt HTTP/1.1\r\nHost: x\r\n\r\n' 'DELETE /a.txt HTTP/1.1\r\nHost: x\r\n\r\n'; do
  printf '%-50.50s => ' "$(printf '%s' "$q" | sed 's/\\r\\n/|/g')"; envoie "$q"; done
printf 'b.txt : '; od -c /tmp/www/b.txt | head -1; printf 'e.txt : '; cat /tmp/www/e.txt; echo
mkdir -p /tmp/www/ferme && echo x > /tmp/www/ferme/f.txt && chmod 555 /tmp/www/ferme
curl -s -o /dev/null -w '%{http_code} DELETE dans un dossier non inscriptible\n' -X DELETE http://127.0.0.1:8080/ferme/f.txt
ps -o user= -C nginx | sort | uniq -c | tr '\n' ' '; echo
curl -s -o /dev/null -w '%{http_code} PUT -T\n' -T /tmp/www/index.html http://127.0.0.1:8080/copie.html; curl -s http://127.0.0.1:8080/copie.html
arret

echo "### nginx : une directive à la fois"
code() { curl -s -o /dev/null -w "%{http_code} %{content_type} %{redirect_url}\n" "$@"; }
echo "-- root"; serveur 'server { listen 127.0.0.1:8080; location /kapouet { root /tmp/www; } }'; attendre 8080; : > /tmp/err.log
code http://127.0.0.1:8080/kapouet/pouic/toto/pouet; grep -o 'open() "[^"]*"' /tmp/err.log; arret
echo "-- alias"; serveur 'server { listen 127.0.0.1:8080; location /kapouet/ { alias /tmp/www/; } }'; attendre 8080; curl -s http://127.0.0.1:8080/kapouet/pouic/toto/pouet; arret
echo "-- autoindex"; serveur 'server { listen 127.0.0.1:8080; root /tmp/www; autoindex on; }'; attendre 8080; curl -s http://127.0.0.1:8080/pouic/; code http://127.0.0.1:8080/dossier/; arret
echo "-- index"; serveur 'server { listen 127.0.0.1:8080; root /tmp/www; index page.txt; }'; attendre 8080; code http://127.0.0.1:8080/dossier/; code http://127.0.0.1:8080/; arret
echo "-- error_page"; serveur 'server { listen 127.0.0.1:8080; root /tmp/www; error_page 404 /perdu.html; }'; attendre 8080; curl -s -w '%{http_code}\n' http://127.0.0.1:8080/nulle-part; arret
echo "-- return"; serveur 'server { listen 127.0.0.1:8080; root /tmp/www; location /ancien { return 301 /dossier/; } }'; attendre 8080; code http://127.0.0.1:8080/ancien; curl -sL -w '%{http_code} %{num_redirects}\n' http://127.0.0.1:8080/ancien; arret
echo "-- limit_except"; serveur 'server { listen 127.0.0.1:8080; root /tmp/www; location / { limit_except GET { deny all; } } }'; attendre 8080; code -X POST -d x http://127.0.0.1:8080/; code -X DELETE http://127.0.0.1:8080/index.html; code http://127.0.0.1:8080/; arret
echo "-- types"; serveur 'server { listen 127.0.0.1:8080; root /tmp/www; }'; attendre 8080; for e in css png inconnu; do cp /tmp/www/index.html /tmp/www/x.$e; done
for f in index.html x.css x.png x.inconnu dossier/page.txt; do printf '%s : ' $f; code http://127.0.0.1:8080/$f; done; arret
echo "-- deux ports"; serveur 'server { listen 127.0.0.1:8080; return 200 "site A\n"; } server { listen 127.0.0.1:8081; return 200 "site B\n"; }'; attendre 8081; curl -s http://127.0.0.1:8080/ http://127.0.0.1:8081/; arret
echo "-- deux server, meme port"; : > /tmp/err.log; serveur 'server { listen 127.0.0.1:8080; return 200 "premier\n"; } server { listen 127.0.0.1:8080; return 200 "second\n"; }'; attendre 8080; curl -s http://127.0.0.1:8080/; arret
echo "-- meme listen deux fois"; serveur 'server { listen 127.0.0.1:8080; listen 127.0.0.1:8080; }'; echo "exit $?"
echo "-- server_name"; serveur 'server { listen 127.0.0.1:8080; return 200 "defaut\n"; } server { listen 127.0.0.1:8080; server_name exemple.com; return 200 "exemple\n"; }'; attendre 8080
curl -s http://127.0.0.1:8080/; curl -s --resolve exemple.com:8080:127.0.0.1 http://exemple.com:8080/; curl -s -H 'Host: autre.org' http://127.0.0.1:8080/; arret
echo "-- 0.0.0.0 et 127.0.0.1"; serveur 'server { listen 0.0.0.0:8080; return 200 "toutes\n"; } server { listen 127.0.0.1:8080; return 200 "loopback\n"; }'; attendre 8080
curl -s http://127.0.0.1:8080/; ss -ltn | grep ':8080 ' | awk '{print $1, $4}'; arret
echo "-- deux instances"; serveur 'server { listen 127.0.0.1:8080; }'; attendre 8080
sed 's|/tmp/n.pid|/tmp/n2.pid|; s|error_log /tmp/err.log|error_log stderr|' /tmp/n.conf > /tmp/n2.conf; timeout 10 nginx -c /tmp/n2.conf > /tmp/n2.out 2>&1; echo "exit $?"; head -1 /tmp/n2.out; tail -1 /tmp/n2.out; arret

echo "### siege"
serveur 'server { listen 127.0.0.1:8080; root /tmp/www; }'; attendre 8080
s=$(date +%s%N); siege -b -c 10 -r 50 http://127.0.0.1:8080/ 2>&1 | grep -E '"(transactions|availability|successful_transactions|failed_transactions)"'; echo "($(ms $s) ms)"
ss -tan | awk 'NR>1{print $1}' | sort | uniq -c | tr '\n' ' '; echo; arret
python3 -c '
import socket
s = socket.socket(); s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1); s.bind(("127.0.0.1", 8080)); s.listen(64)
n = 0
while True:
    c, _ = s.accept(); n += 1; c.recv(4096)
    if n % 10 != 0:
        c.sendall(b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\nok")
    c.close()' & attendre 8080
echo "-- serveur qui ferme une connexion sur dix sans répondre"; siege -b -c 1 -r 50 http://127.0.0.1:8080/ 2>&1 | grep -E '"(transactions|availability|failed_transactions)"'; kill %1; wait; libre 8080
siege -C 2>&1 | grep -E '^(protocol|connection):'

echo "### CGI : python3 -m http.server --cgi"
mkdir -p /tmp/site/cgi-bin && cd /tmp/site
cat > cgi-bin/env.py <<'F'
#!/usr/bin/python3
import os, sys
print("Content-Type: text/plain")
print()
for k in sorted(os.environ):
    print(k + "=" + os.environ[k])
print("cwd=" + os.getcwd())
print("argv=" + repr(sys.argv))
print("stdin=" + repr(sys.stdin.read(int(os.environ.get("CONTENT_LENGTH") or 0))))
F
printf '#!/usr/bin/python3\nwhile True:\n    pass\n' > cgi-bin/boucle.py
printf '#!/usr/bin/python3\nimport sys\nd = sys.stdin.read()\nprint("Content-Type: text/plain")\nprint()\nprint(len(d))\n' > cgi-bin/toutlire.py
printf '#!/usr/bin/python3\nimport sys\nsys.exit(1)\n' > cgi-bin/echec.py
chmod +x cgi-bin/*.py
python3 -m http.server --cgi --bind 127.0.0.1 8080 > /tmp/py.log 2>&1 & attendre 8080
curl -s 'http://127.0.0.1:8080/cgi-bin/env.py/chemin/en/plus?x=1&y=deux' -H 'X-Essai: oui' | grep -vE '^(HOSTNAME|HOME|LC_|OLDPWD|PATH=|PWD|SHLVL|_|DEBIAN)'
echo "-- POST"; curl -s -d 'a=1&b=2' http://127.0.0.1:8080/cgi-bin/env.py | grep -E 'REQUEST_METHOD|CONTENT_|stdin'
echo "-- en-tetes de reponse"; curl -si http://127.0.0.1:8080/cgi-bin/env.py | tr -d '\r' | sed -n '1,4p'
echo "-- boucle infinie"; s=$(date +%s%N); curl -s -o /dev/null -w '%{http_code}' --max-time 2 http://127.0.0.1:8080/cgi-bin/boucle.py; echo " curl exit $? apres $(ms $s) ms"
echo "-- GET vers un script qui lit tout stdin"; s=$(date +%s%N); curl -s -o /dev/null -w '%{http_code}' --max-time 2 http://127.0.0.1:8080/cgi-bin/toutlire.py; echo " curl exit $? apres $(ms $s) ms"
echo "-- script qui echoue"; curl -si http://127.0.0.1:8080/cgi-bin/echec.py | tr -d '\r' | head -1; sleep 0.3; grep -a 'exit status' /tmp/py.log
cd /w; kill %1; wait; pkill -f boucle.py; pkill -f toutlire.py

echo "### CGI : php-cgi appelé à la main"
mkdir -p /tmp/s && printf '<?php echo "methode=".$_SERVER["REQUEST_METHOD"]." x=".($_GET["x"] ?? "-")." a=".($_POST["a"] ?? "-")." cwd=".getcwd()."\\n"; ?>\n' > /tmp/s/p.php
php-cgi -i | grep -oE 'cgi.force_redirect</td><td class="v">[^<]*' ; grep -n default_type /etc/nginx/nginx.conf
echo "-- sans REDIRECT_STATUS"; env -i REQUEST_METHOD=GET SCRIPT_FILENAME=/tmp/s/p.php QUERY_STRING=x=1 /usr/bin/php-cgi | tr -d '\r' | head -1
echo "-- GET"; (cd / && env -i REDIRECT_STATUS=200 REQUEST_METHOD=GET SCRIPT_FILENAME=/tmp/s/p.php QUERY_STRING=x=1 /usr/bin/php-cgi | tr -d '\r')
echo "-- POST"; printf 'a=42' | env -i REDIRECT_STATUS=200 REQUEST_METHOD=POST SCRIPT_FILENAME=/tmp/s/p.php CONTENT_TYPE=application/x-www-form-urlencoded CONTENT_LENGTH=4 /usr/bin/php-cgi | tr -d '\r' | tail -1
echo "-- POST sans CONTENT_LENGTH"; printf 'a=42' | env -i REDIRECT_STATUS=200 REQUEST_METHOD=POST SCRIPT_FILENAME=/tmp/s/p.php CONTENT_TYPE=application/x-www-form-urlencoded /usr/bin/php-cgi | tr -d '\r' | tail -1
echo "-- fichier absent"; env -i REDIRECT_STATUS=200 REQUEST_METHOD=GET SCRIPT_FILENAME=/tmp/s/absent.php /usr/bin/php-cgi | tr -d '\r'
```

### `octets.cpp`

```cpp
// htons : le port 8080 en mémoire, avant et après.
#include <cstdio>
#include <netinet/in.h>

int main()
{
	unsigned short h = 8080;
	unsigned short n = htons(h);
	unsigned char *p = (unsigned char *)&h;
	unsigned char *q = (unsigned char *)&n;
	std::printf("8080 = 0x%04x ; en memoire : %02x %02x\n", h, p[0], p[1]);
	std::printf("htons(8080) = %u ; en memoire : %02x %02x\n", n, q[0], q[1]);
	return 0;
}
```

### `bind.cpp`

```cpp
// Un seul bind : ./bind ADRESSE PORT [reuse]. Rien d'autre (ni listen, ni accept).
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cerrno>
#include <unistd.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>

int main(int argc, char **argv)
{
	if (argc < 3)
		return 2;
	int s = socket(AF_INET, SOCK_STREAM, 0);
	int un = 1;
	if (argc > 3)
		setsockopt(s, SOL_SOCKET, SO_REUSEADDR, &un, sizeof(un));
	struct sockaddr_in a;
	std::memset(&a, 0, sizeof(a));
	a.sin_family = AF_INET;
	a.sin_port = htons(std::atoi(argv[2]));
	inet_pton(AF_INET, argv[1], &a.sin_addr);
	int r = bind(s, (struct sockaddr *)&a, sizeof(a));
	std::printf("bind %s:%s%s -> %d (%s)\n", argv[1], argv[2], argc > 3 ? " avec SO_REUSEADDR" : "", r, r ? std::strerror(errno) : "ok");
	close(s);
	return 0;
}
```

### `attente.cpp`

```cpp
// Un seul poll sur l'entrée standard : ./attente MS. Affiche le retour et revents.
#include <cstdio>
#include <cstdlib>
#include <poll.h>

int main(int argc, char **argv)
{
	struct pollfd p;
	p.fd = 0;
	p.events = POLLIN;
	p.revents = 0;
	int r = poll(&p, 1, argc > 1 ? std::atoi(argv[1]) : 1000);
	std::printf("poll -> %d, revents :%s%s%s%s\n", r, (p.revents & POLLIN) ? " POLLIN" : "",
		(p.revents & POLLHUP) ? " POLLHUP" : "", (p.revents & POLLERR) ? " POLLERR" : "",
		(p.revents & POLLNVAL) ? " POLLNVAL" : "");
	return 0;
}
```

### `nonbloc.cpp`

```cpp
// Un seul read, sur l'entrée standard passée en O_NONBLOCK : ./nonbloc
#include <cstdio>
#include <cstring>
#include <cerrno>
#include <fcntl.h>
#include <unistd.h>

int main()
{
	char b[64];
	fcntl(0, F_SETFL, O_NONBLOCK);
	errno = 0;
	ssize_t r = read(0, b, sizeof(b));
	std::printf("read -> %zd (errno : %s)\n", r, std::strerror(errno));
	return 0;
}
```

### `plein.cpp`

```cpp
// Remplir le tampon d'envoi d'une socket non bloquante dont personne ne lit l'autre bout.
#include <cstdio>
#include <cstring>
#include <cerrno>
#include <fcntl.h>
#include <unistd.h>
#include <sys/socket.h>

int main()
{
	int sv[2];
	static char bloc[100000];
	socketpair(AF_UNIX, SOCK_STREAM, 0, sv);
	fcntl(sv[0], F_SETFL, O_NONBLOCK);
	long total = 0;
	int appels = 0;
	ssize_t r;
	while ((r = send(sv[0], bloc, sizeof(bloc), 0)) > 0)
	{
		appels++;
		total += r;
		std::printf("send(%zu) -> %zd\n", sizeof(bloc), r);
	}
	std::printf("send -> %zd (errno : %s) apres %d envois, %ld octets acceptes\n", r, std::strerror(errno), appels, total);
	return 0;
}
```

### `fin.cpp`

```cpp
// recv quand l'autre bout a écrit puis fermé : d'abord les octets, puis 0.
#include <cstdio>
#include <unistd.h>
#include <sys/socket.h>

int main()
{
	int sv[2];
	char b[64];
	socketpair(AF_UNIX, SOCK_STREAM, 0, sv);
	send(sv[1], "abc", 3, 0);
	close(sv[1]);
	std::printf("recv -> %zd\n", recv(sv[0], b, sizeof(b), 0));
	std::printf("recv -> %zd\n", recv(sv[0], b, sizeof(b), 0));
	return 0;
}
```

### `sigpipe.cpp`

```cpp
// send vers une socket dont l'autre bout est fermé : ./sigpipe [ignore|nosignal]
#include <cstdio>
#include <cstring>
#include <cerrno>
#include <csignal>
#include <unistd.h>
#include <sys/socket.h>

int main(int argc, char **argv)
{
	int sv[2];
	int flags = 0;
	socketpair(AF_UNIX, SOCK_STREAM, 0, sv);
	close(sv[1]);
	if (argc > 1 && argv[1][0] == 'i')
		signal(SIGPIPE, SIG_IGN);
	if (argc > 1 && argv[1][0] == 'n')
		flags = MSG_NOSIGNAL;
	std::printf("send...\n");
	std::fflush(stdout);
	ssize_t r = send(sv[0], "abc", 3, flags);
	std::printf("send -> %zd (errno : %s)\n", r, std::strerror(errno));
	return 0;
}
```

### `cloexec.cpp`

```cpp
// FD_CLOEXEC passé à F_SETFL (seule commande citée par le sujet) ou à F_SETFD.
#include <cstdio>
#include <fcntl.h>
#include <unistd.h>

int main()
{
	int fd = dup(1);
	int r = fcntl(fd, F_SETFL, FD_CLOEXEC);
	std::printf("fcntl(fd, F_SETFL, FD_CLOEXEC) -> %d ; F_GETFD & FD_CLOEXEC = %d\n", r, fcntl(fd, F_GETFD) & FD_CLOEXEC);
	r = fcntl(fd, F_SETFD, FD_CLOEXEC);
	std::printf("fcntl(fd, F_SETFD, FD_CLOEXEC) -> %d ; F_GETFD & FD_CLOEXEC = %d\n", r, fcntl(fd, F_GETFD) & FD_CLOEXEC);
	return 0;
}
```

### Pièces jointes de l'intra (copies d'étudiants), lancées dans le conteneur

```sh
# dossier testers/ monté en lecture seule, --network none ; jamais lancés sur l'hôte
docker run --rm --init --name webserv-carte-cgit --platform linux/amd64 --network none -v "$PWD":/t:ro horizon-docs-verif-webserv:22.04 timeout 40 bash -c '
cp /t/ubuntu_cgi_tester /tmp/c && cp /t/ubuntu_tester /tmp/u && chmod +x /tmp/c /tmp/u && cd /tmp
env -i REQUEST_METHOD=GET SERVER_PROTOCOL=HTTP/1.1 PATH_INFO=/x ./c < /dev/null
printf abcdef | env -i REQUEST_METHOD=POST SERVER_PROTOCOL=HTTP/1.1 PATH_INFO=/x CONTENT_LENGTH=6 ./c
printf abcdef | env -i REQUEST_METHOD=POST SERVER_PROTOCOL=HTTP/1.1 CONTENT_LENGTH=6 ./c
(printf abcdef; sleep 4) | env -i REQUEST_METHOD=POST SERVER_PROTOCOL=HTTP/1.1 PATH_INFO=/x timeout 3 ./c; echo "exit $?"
printf "\n\n\n" | timeout 5 ./u http://127.0.0.1:8080'
```

### Commandes de `temps/` (forme exacte d'une page)

#### `01-bind.sh`

```sh
cat > /tmp/bind.cpp <<'F'
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cerrno>
#include <unistd.h>
#include <sys/socket.h>
#include <netinet/in.h>
#include <arpa/inet.h>
int main(int argc, char **argv)
{
	int s = socket(AF_INET, SOCK_STREAM, 0);
	int un = 1;
	if (argc > 3)
		setsockopt(s, SOL_SOCKET, SO_REUSEADDR, &un, sizeof(un));
	struct sockaddr_in a;
	std::memset(&a, 0, sizeof(a));
	a.sin_family = AF_INET;
	a.sin_port = htons(std::atoi(argv[2]));
	inet_pton(AF_INET, argv[1], &a.sin_addr);
	int r = bind(s, (struct sockaddr *)&a, sizeof(a));
	std::printf("bind %s:%s -> %d (%s)\n", argv[1], argv[2], r, r ? std::strerror(errno) : "ok");
	close(s);
	return 0;
}
F
c++ -Wall -Wextra -Werror -std=c++98 /tmp/bind.cpp -o /tmp/bind
nc -l 127.0.0.1 8080 & until ss -ltn | grep -q ':8080 '; do :; done
/tmp/bind 127.0.0.1 8080; /tmp/bind 127.0.0.1 8080 reuse; /tmp/bind 127.0.0.2 8080
```

#### `02-timewait.sh`

```sh
python3 -c '
import socket
s = socket.socket(); s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1); s.bind(("127.0.0.1", 8080)); s.listen(1)
c, _ = s.accept(); c.close(); s.close()' & until ss -ltn | grep -q ':8080 '; do :; done
nc 127.0.0.1 8080 < /dev/null; wait
ss -tan | grep ':8080 '
python3 -c '
import socket, sys
s = socket.socket()
if len(sys.argv) > 1: s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
try: s.bind(("127.0.0.1", 8080)); print("bind ok")
except OSError as e: print("bind :", e.strerror)' ; python3 -c '
import socket
s = socket.socket(); s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1); s.bind(("127.0.0.1", 8080)); print("bind avec SO_REUSEADDR ok")'
```

#### `03-poll.sh`

```sh
cat > /tmp/attente.cpp <<'F'
#include <cstdio>
#include <cstdlib>
#include <poll.h>
int main(int argc, char **argv)
{
	struct pollfd p;
	p.fd = 0;
	p.events = POLLIN;
	p.revents = 0;
	int r = poll(&p, 1, argc > 1 ? std::atoi(argv[1]) : 1000);
	std::printf("poll -> %d, revents :%s%s\n", r, (p.revents & POLLIN) ? " POLLIN" : "", (p.revents & POLLHUP) ? " POLLHUP" : "");
	return 0;
}
F
c++ -Wall -Wextra -Werror -std=c++98 /tmp/attente.cpp -o /tmp/attente
sleep 2 | /tmp/attente 200; printf abc | /tmp/attente; /tmp/attente < /etc/hostname
```

#### `04-sigpipe.sh`

```sh
cat > /tmp/sigpipe.cpp <<'F'
#include <cstdio>
#include <cstring>
#include <cerrno>
#include <csignal>
#include <unistd.h>
#include <sys/socket.h>
int main(int argc, char **)
{
	int sv[2];
	socketpair(AF_UNIX, SOCK_STREAM, 0, sv);
	close(sv[1]);
	if (argc > 1)
		signal(SIGPIPE, SIG_IGN);
	ssize_t r = send(sv[0], "abc", 3, 0);
	std::printf("send -> %zd (%s)\n", r, std::strerror(errno));
	return 0;
}
F
c++ -Wall -Wextra -Werror -std=c++98 /tmp/sigpipe.cpp -o /tmp/sigpipe
/tmp/sigpipe; echo "exit $?"; /tmp/sigpipe ignore; echo "exit $?"
```

#### `05-capture.sh`

```sh
nc -l 127.0.0.1 8080 > /tmp/req & until ss -ltn | grep -q ':8080 '; do :; done
curl -s --max-time 1 -H 'Transfer-Encoding: chunked' --data-binary 'bonjour' http://127.0.0.1:8080/up; wait; cat -A /tmp/req
```

#### `06-nginx-host.sh`

```sh
mkdir -p /tmp/www && echo bonjour > /tmp/www/index.html
printf 'pid /tmp/n.pid; error_log /tmp/e.log; events {}\nhttp { access_log off; server { listen 127.0.0.1:8080; root /tmp/www; } }\n' > /tmp/n.conf
nginx -c /tmp/n.conf; until ss -ltn | grep -q ':8080 '; do :; done
printf 'GET / HTTP/1.1\r\n\r\n' | nc -N 127.0.0.1 8080 | head -1; printf 'GET / HTTP/1.0\r\n\r\n' | nc -N 127.0.0.1 8080 | head -1
```

#### `07-nginx-alias.sh`

```sh
mkdir -p /tmp/www/pouic/toto && echo pouet > /tmp/www/pouic/toto/pouet
printf 'pid /tmp/n.pid; error_log /tmp/e.log; events {}\nhttp { access_log off; server { listen 127.0.0.1:8080; location /kapouet/ { alias /tmp/www/; } location /racine/ { root /tmp/www; } } }\n' > /tmp/n.conf
nginx -c /tmp/n.conf; until ss -ltn | grep -q ':8080 '; do :; done
curl -s -w ' %{http_code}\n' http://127.0.0.1:8080/kapouet/pouic/toto/pouet; curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8080/racine/pouic/toto/pouet; grep -o 'open() "[^"]*"' /tmp/e.log
```

#### `08-nginx-413.sh`

```sh
mkdir -p /tmp/www && chmod 777 /tmp/www
printf 'pid /tmp/n.pid; error_log /tmp/e.log; events {}\nhttp { access_log off; server { listen 127.0.0.1:8080; root /tmp/www; client_max_body_size 10; dav_methods PUT; } }\n' > /tmp/n.conf
nginx -c /tmp/n.conf; until ss -ltn | grep -q ':8080 '; do :; done
curl -s -o /dev/null -w '%{http_code}\n' -T - -H 'Transfer-Encoding: chunked' http://127.0.0.1:8080/a.txt <<F
court
F
curl -s -o /dev/null -w '%{http_code}\n' -T - -H 'Transfer-Encoding: chunked' http://127.0.0.1:8080/b.txt <<F
bien plus long que dix octets
F
```

#### `09-siege.sh`

```sh
mkdir -p /tmp/www && : > /tmp/www/index.html
printf 'pid /tmp/n.pid; error_log /tmp/e.log; events {}\nhttp { access_log off; server { listen 127.0.0.1:8080; root /tmp/www; } }\n' > /tmp/n.conf
nginx -c /tmp/n.conf; until ss -ltn | grep -q ':8080 '; do :; done
siege -b -c 10 -r 50 http://127.0.0.1:8080/ 2>&1 | grep -E 'transactions|availability'
```

#### `10-cgi-env.sh`

```sh
mkdir -p /tmp/site/cgi-bin && cd /tmp/site
printf '#!/usr/bin/python3\nimport os\nprint("Content-Type: text/plain")\nprint()\nfor k in ("REQUEST_METHOD", "SCRIPT_NAME", "PATH_INFO", "QUERY_STRING", "CONTENT_LENGTH", "SERVER_PROTOCOL"):\n    print(k + "=" + os.environ.get(k, "(absente)"))\n' > cgi-bin/env.py && chmod +x cgi-bin/env.py
python3 -m http.server --cgi --bind 127.0.0.1 8080 > /dev/null 2>&1 & until ss -ltn | grep -q ':8080 '; do :; done
curl -s 'http://127.0.0.1:8080/cgi-bin/env.py/en/plus?x=1'
```

#### `11-expect.sh`

```sh
head -c 1048577 /dev/zero > /tmp/g
nc -l 127.0.0.1 8080 > /tmp/req & until ss -ltn | grep -q ':8080 '; do :; done
curl -s --max-time 4 --data-binary @/tmp/g http://127.0.0.1:8080/up; wait; grep -a -m1 Expect /tmp/req | cat -A
```

#### `12-408.sh`

```sh
mkdir -p /tmp/www && echo bonjour > /tmp/www/index.html
printf 'pid /tmp/n.pid; error_log /tmp/e.log; events {}\nhttp { access_log /tmp/a.log; server { listen 127.0.0.1:8080; root /tmp/www; client_header_timeout 2s; } }\n' > /tmp/n.conf
nginx -c /tmp/n.conf; until ss -ltn | grep -q ':8080 '; do :; done
(printf 'GET / HTTP/1.1\r\nHost: x\r\n'; sleep 4) | nc 127.0.0.1 8080 | wc -c; cat /tmp/a.log
```

