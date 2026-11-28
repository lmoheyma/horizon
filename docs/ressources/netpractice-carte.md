# NetPractice : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les mécanismes (adresse IPv4 en binaire, masque, CIDR, adresse de réseau et de broadcast, plages privées et réservées, découpage en sous-réseaux, switch et routeur, passerelle, table de routage, chemin de retour) et on les fait manipuler sur des **réseaux jouets inventés**, jamais sur un niveau NetPractice. On ne donne **jamais** la configuration d'un niveau : ni capture, ni adresse, ni masque, ni route d'un niveau, pas même celles des captures du sujet ; pas de fichier `levelN.json` ; pas de « méthode niveau par niveau ». Pas de calculateur fourni comme solution : `ipcalc`, `sipcalc` et Python `ipaddress` servent à **vérifier** un calcul fait à la main, et la soutenance n'autorise que `bc` (1.0, §5.C). Voir §5.C « Règle anti-corrigé ».
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet **v6.3** fourni par l'auteur (version de l'intra, 16 pages, md5 `885b412a6c67e197b80651601a0b8a2f`, créé le 2026-04-09 par pdfTeX).
> - **[fiche]** : lu dans la copie publique de la feuille de correction (dépôt `wormav/42_eval`, ajoutée le 2025-01-30, voir 2.1). Antérieure à la v6.3 : **à revérifier sur l'intra**.
> - **[simu]** : lu dans le code de l'interface d'entraînement (copie publique de `js/sim.js`, `js/intro.js`, `js/show.js`, `index.html`, voir 2.2). Ce n'est pas le sujet : c'est le programme qui décide « OK » ou « KO ». **Lu, pas exécuté** (§5.A.4). Je n'ai ouvert **aucun** fichier `level*.js` ni `level*.html` (§5.C).
> - **[RFC]** : lu dans le texte d'une RFC (lien en §3).
> - **[man]** : man page d'iproute2 5.15 (Ubuntu 22.04, celle du banc) ou documentation officielle (lien en §3).
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous. Les sorties brutes sont en Annexe A, rangées par script et par étape (`C`, `RA`, `RB`, `SW`).
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé.
>
> Recherche faite le 2026-11-08.
>
> **Banc de test** : image `horizon-docs-verif-netpractice:22.04`, construite par `scripts/verifier-docs-netpractice.Dockerfile` (Ubuntu **22.04.5**, **native arm64** sur un Mac à puce Apple ; rien de ce qui est testé ne dépend de l'architecture : ce sont des calculs et la table de routage du noyau). Paquets : `iproute2 iputils-ping iputils-arping ipcalc sipcalc python3 bc`, `--no-install-recommends`.
> - **Versions** [testé C] : iproute2 **5.15.0** (`ip -V` : `ip utility, iproute2-5.15.0, libbpf 0.5.0`), ipcalc **0.42**, sipcalc **1.1.6**, Python **3.10.12**, bc **1.07.1**, bash **5.1.16**, iputils **20211215**. Noyau : `6.12.69-linuxkit` (celui de la VM Docker Desktop).
> - **Trois conditions de lancement**, parce que le réseau demande des droits que le vérificateur actuel ne donne pas (§5.B.1) :
>   - **C (calculs)** : `docker run --rm --init IMAGE bash --posix …`, les conditions des pages aujourd'hui, plus `--init` que le vérificateur ne passe pas (§5.B.2) (capacités Docker par défaut, `CapEff: 00000000a80425fb`). `ipcalc`, `sipcalc`, `python3 -c 'import ipaddress…'`, `bc`, arithmétique bash, et `ip route get 127.x` (table locale) y sont déterministes. Le réseau par défaut du conteneur (`eth0`, 172.17.0.x, attribué par Docker) **n'est jamais lu** : son adresse change selon les conteneurs déjà lancés [testé ; déduit].
>   - **RA (une machine)** : `--network none --cap-add NET_ADMIN`. Table de routage vide au départ ; on crée des interfaces `dummy`, on ajoute des adresses et des routes, on interroge le noyau avec `ip route get`. Aucune durée en jeu.
>   - **RB et SW (plusieurs machines)** : `--network none --cap-add NET_ADMIN --cap-add SYS_ADMIN`. Chaque machine est un **network namespace** (`ip netns`), reliées par des paires `veth` ; le switch est un **bridge** Linux. `ip netns add` échoue avec NET_ADMIN seul (« mount --make-shared /run/netns failed: Operation not permitted ») [testé]. `/proc/sys` est en lecture seule dans un conteneur, même avec SYS_ADMIN : le script le remonte en écriture pour fixer `ip_forward` (§5.A.6). Les `ping -c1 -W1` attendent au plus 1 s quand le paquet se perd ; un script entier prend environ 2,6 s, trois passages ont donné des sorties identiques [testé].
> - **Toutes les adresses sont des jouets** : RFC 1918 (`192.168.x`, `172.16.x`, `10.x`) pour le privé, RFC 5737 (`192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`, réservées à la documentation) pour ce qui joue « Internet ». Aucune ne vient d'un niveau ni des captures du sujet.
>
> Lancement type (scripts en Annexe A) : `docker run --rm --init -v "$PWD":/w IMAGE bash --posix /w/calc.sh`, puis `routage-a.sh` avec les options RA, `routage-b.sh` et `switch.sh` avec les options RB.

---

## 1. Sujet

### 1.0 Version de l'intra : 6.3 (PDF fourni par l'auteur) [sujet]

Le PDF fait 16 pages. Titre « NetPractice », résumé « Discover the basics of networking. », « Version: 6.3 ».

| Chapitre | Titre | Page |
|---|---|---|
| I | Preamble | 2 (vide) |
| II | Introduction | 3 |
| III | AI Instructions | 4 |
| IV | General guidelines | 6 |
| V | Mandatory part | 7 |
| VI | Readme Requirements | 13 |
| VII | Submission and peer-evaluation | 15 |

**Ce qui change par rapport aux projets C du tronc commun (à dire en tête de la Vue d'ensemble)** :
- **Rien à compiler, rien à coder** : pas de Makefile, pas de Norme, pas de fonction autorisée ou interdite, pas de bonus. Le chapitre « Common Instructions » des projets C n'existe pas ; il est remplacé par « General guidelines » [sujet].
- **Le rendu est 10 fichiers exportés** par l'interface, un par niveau, à la racine du dépôt, plus le `README.md` [sujet].
- **La soutenance est un exercice en direct** : « you will have to successfully complete three random levels », « a limited amount of time », sans outil externe, `bc` toléré [sujet]. Ce qu'on a rendu ne suffit pas : il faut savoir refaire.
- Le projet ne parle **que d'IPv4** (rien sur IPv6) [sujet ; simu : `ip_to_int` découpe en quatre nombres].

### 1.1 Version (copies publiques) et écarts

- Je n'ai trouvé **aucune copie publique de la v6.3** à comparer octet pour octet ; les dépôts d'étudiants citent le sujet sans le reproduire [à vérifier].
- La feuille de correction publique (2.1) décrit une version **antérieure** : « run the index.html file », « solve correctly all of the levels in 15 minutes maximum », pièce jointe `net_practice.1.4.tgz`. La v6.3 dit « run the run.sh file » et « three random levels » [fiche ; sujet]. Les trois blocs « Level 1 / Level 2 / Level 3 » de la fiche correspondent aux trois niveaux tirés, pas aux niveaux 1 à 3 [déduit].
- L'interface actuelle (copie publique, 2.2) précise ce que le sujet laisse vague : « In this evaluation mode, three random levels from 6 to 10 will be offered to be solved in 15 minutes. » et un compte à rebours de `15 * 60` secondes [simu]. Le sujet v6.3 ne dit ni « 6 to 10 » ni « 15 minutes » : **écart à signaler**, la page doit attribuer ces deux précisions à l'interface et à la fiche, pas au sujet.
- Le **nom des fichiers** exportés (`level1.json` … `level10.json`) vient du code (`my_download('level'+level+'.json', …)`), pas du sujet, qui dit seulement « one file per level » [simu ; sujet].

### 1.2 Partie obligatoire (v6.3) [sujet]

**Chapitre IV « General guidelines »** (mot pour mot) :
- « You will configure small-scale networks. To do so, it is necessary to understand how TCP/IP addressing works, including concepts such as the subnet mask and the default gateway. »
- « You must complete 10 levels (i.e., 10 exercises) and submit them to your Git repository. »
- Encadré : « In this activity, the networks you will work with are simulated and are not real networks. They will be available via a training interface that you will open in your web browser. »

**Chapitre V « Mandatory part »** :
- « This project involves solving networking problems to make a network function properly. »
- Télécharger le fichier joint à la page du projet, l'extraire, lancer `run.sh` : « This shell script will launch a web server and open your preferred web browser to the dedicated page. »
- Encadré : si `run.sh` ne marche pas, « first run "python3 -m http.server 49242" (you may change the port number), then in your web browser navigate to the URL "http://localhost:49242" ».
- Deux modes : « You can practice by entering your login in the field to use your personal configuration. » ; « Alternatively, you can use the "evaluation" tab to generate a random configuration, also suitable for evaluations. »
- « There are 10 levels available for training. » ; « For each level, a non-functioning network diagram is displayed. » ; en haut, « one or more objectives that you must achieve by adjusting the available configuration ».
- Boutons : « [Check again] to verify whether your configuration is correct. » ; « [Get my config] to download your configuration whenever you need to; you will need it when submitting your assignment. » ; un bouton « Next level » apparaît quand le niveau est réussi.
- Encadré : « Before moving to the next level, don't forget to export your configuration using the Get my config button so you can add it to your Git repository. »
- « At the bottom of the page, you will see logs. They can help you understand why your configuration is incorrect, for example, if a gateway is missing or an IP address is invalid. »
- « To succeed, modify the unshaded fields until your network configuration is correct. »
- « To complete this assignment, it is strongly recommended that you understand how addressing works in a network that includes devices such as routers and switches. Read about TCP/IP addressing to strengthen your understanding of these concepts. »

**Les captures du sujet** (page d'accueil, un niveau 7 complet, la barre d'objectif, le panneau de logs) contiennent des adresses et un login. On les décrit **par leur structure**, sans recopier une seule valeur (§5.C.2) :
- page d'accueil : onglets « Training » et « Evaluation », champ « Enter your intranet login », mention « Moulinette will use it to know your own configuration. » et « Note: the architecture and addresses used in the following levels are fictitious and are not connected to real world configurations. » ;
- un niveau : des **hosts** (ordinateurs) et des **routers**, chacun avec une ou plusieurs **interfaces** (champs `IP` et `Mask`) et un bloc **Routes** (une ligne `destination => next hop`) ; des liens entre interfaces ; des champs grisés (non modifiables) et des champs blancs ;
- barre d'objectif : « Goal 1: host … needs to communicate with host … - Status: KO - … », boutons « Check again », « Get my config » ;
- logs : « Forward way: A -> B (adresse) », « on A: packet accepted », « on A: destination does not match any interface. pass through routing table », « on A: destination does not match any route ».

**Ce que le sujet ne dit pas** [sujet ; relu en entier] :
- Il ne nomme **pas** les notions à maîtriser au-delà de « TCP/IP addressing », « subnet mask », « default gateway », « routers and switches » (et « OSI layers » au chapitre VI). Plages privées, `127.0.0.0/8`, broadcast, chemin de retour, ordre des routes : rien. Ces règles sont dans le simulateur (2.3) et les RFC (§3).
- Rien sur la durée de la soutenance (« a limited amount of time ») ni sur les niveaux tirés (« three random levels »).
- Rien sur ce que contient un fichier exporté ni sur son nom.

### 1.3 Chapitre VI « Readme Requirements » [sujet]

Commun : `README.md` à la racine ; première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec l'usage de l'IA). Ajouts propres à NetPractice (mot pour mot) :
- « The Resources section must explicitly mention the networking concepts studied, such as TCP/IP addressing, subnet masks, default gateways, routers and switches, OSI layers, etc. »
- « The Instructions section must explain how to run the training interface (e.g., using run.sh), how to export configurations, and submission requirements. »
- « Submission details must state that 10 exported configuration files (one per level) must be placed at the repository root. »
- Encadré : « Your README must be written in English. »

« OSI layers » n'apparaît **que** dans cette liste : rien dans le projet ne le manipule. La page Vue d'ensemble le situe en deux lignes (l'interface ne simule que l'adressage IP, couche 3, et le switch, couche 2) [déduit].

### 1.4 Chapitre VII « Submission and peer-evaluation » [sujet]

- « Because there are 10 levels available in the training interface, you will have to submit 10 files in your repository (one file per level). Place them at the root of your repository. Don't forget to enter your login in the training interface. Export a file per level using the Get my config button. »
- Encadré : « It is very important that you enter your login in the interface. »
- « During the defense, you will have to successfully complete three random levels, as mentioned on the training platform. You will have a limited amount of time to do so. »
- Encadré : « You are not allowed to use external tools during your evaluation. The use of a simple calculator such as bc is tolerated, but it will be the limit. »

Pourquoi le login compte : la configuration de chaque niveau est tirée par un générateur pseudo-aléatoire initialisé avec le numéro du niveau et un hachage du login (`g_rand_prev = level + hash_login(g_my_login)`) ; login vide = tirage libre, c'est le mode évaluation [simu]. Les fichiers rendus correspondent donc au login de l'étudiant [déduit].

### 1.5 Chapitre III « AI Instructions » [sujet]

Même texte que les autres sujets récents (« Only use AI-generated content that you fully understand and can take responsibility for. », exemples de bonne et mauvaise pratique ; les exemples parlent de fonctions et de pipes, pas de réseau). Conséquence propre à NetPractice : la soutenance se fait sans outil, une configuration obtenue par une IA ne sert à rien le jour J [déduit].

---

## 2. Cas limites de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, dossier `Cursus/NetPractice` (<https://github.com/wormav/42_eval/tree/main/Cursus/NetPractice>), transcription `index.html` et capture `img/all.jpg` (1080 × 10212), ajoutées le **2025-01-30** (commit unique) ; même texte dans d'autres dépôts (`NomanMunir/42_evals`, `hamzabsst/42_evalution_sheet`). La date de la capture elle-même n'a pas été établie [à vérifier]. Pièces jointes listées : `subject.pdf`, `net_practice.1.4.tgz`. Contenu [fiche] :

- **Introduction et Guidelines** : les mêmes que les autres projets (dépôt cloné dans un dossier vide, alias, flags).
- **Simple preliminaries** : présence de l'étudiant ; « Nothing submitted (or wrong file or directory) means 0 ».
- **General instructions** : « Ensure that 10 files (1 per level) are present at the root of the repository. Ensure that they are not empty. »
- **Mandatory part** :
  - « This project is about configuring small-scale networks that have issues to make them run. […] Then, run the index.html file. A page will open in your web browser. Leave the login field empty to start the 'correction' mode. »
  - « The evaluated student must solve correctly all of the levels in 15 minutes maximum. »
  - « Using internet or any external resource to find answers is, of course, forbidden. The use of a simple calculator such as "bc" is tolerated but it will be the limit. »
  - « **You can ask questions about the different levels to the evaluated student.** »
  - Trois blocs Yes/No « Level 1 », « Level 2 », « Level 3 » : « If something does not work as expected or is not clearly explained, the evaluation process ends now. »
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Cheat, Crash, Concerning situation, Can't support / explain code.

Conséquences [déduit] :
- « all of the levels in 15 minutes » : 15 minutes pour **les trois** niveaux, pas par niveau ; l'interface affiche un seul compte à rebours (2.2).
- « or is not clearly explained » : réussir ne suffit pas, il faut **expliquer** ; le correcteur peut poser des questions. C'est le vrai « défi » de ce projet (§4, adaptation des défis).
- La fiche ne vérifie **pas** le contenu des fichiers rendus (seulement leur présence et qu'ils ne sont pas vides) ; le sujet dit que la Moulinette utilise le login (capture de l'accueil) : contrôle automatique probable [à vérifier].

### 2.2 L'interface d'entraînement (copies publiques)

L'archive du projet est publique dans de nombreux dépôts d'étudiants. J'ai lu **seulement** `index.html`, `js/intro.js`, `js/show.js` et `js/sim.js` de `terminal-42s/netpractice` (dernier push 2026-05-04). `js/sim.js` est **identique** (empreinte SHA-1 `33cf14df7fc8…`) dans quatre dépôts créés entre avril 2025 et mai 2026 (`terminal-42s`, `pibouill`, `loenasci`, `ourhouchmohamed97`) ; la version de la fiche (`drill/` chez wormav, archive 1.4) diffère (`311b0e91c3e5…`) par des corrections de lecture des nombres (`isNaN`, masque `/32`), avec les mêmes règles et les mêmes messages [simu ; diff lu]. La copie `terminal-42s` ajoute un onglet « All Levels » que la capture du sujet n'a pas : modification d'étudiant probable, on ne s'y fie pas.

Ce qu'on y apprend (comportements, pas de solution) [simu] :
- **Mode évaluation** : trois niveaux distincts tirés **entre 6 et 10** (rangés par `levels.sort()`, tri de chaînes : `10` passe avant `6`), compte à rebours de 15 minutes (`15 * 60`), couleur qui change sous 60 s puis 30 s (`intro.js`, `show.js`).
- **Export** : `levelN.json` qui contient seulement les champs modifiables (routes et interfaces éditables) (`dl_config`).
- **Vérification** : pour chaque objectif, le simulateur suit le paquet à l'**aller** (« Forward way ») puis au **retour** (« Reverse way ») ; il faut les deux pour « OK - Congratulations!! » (`sim_reach_gen`).
- Les règles qui produisent chaque message de log sont listées en 2.3, confrontées à Linux.

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes **[testé]** viennent du banc (Annexe A) ; **[simu]** du code de l'interface ; **[RFC]** des textes. Quand Linux et le simulateur divergent, les deux sont donnés : en soutenance, c'est le simulateur qui juge ; dans un vrai réseau, c'est le noyau.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| Une adresse, c'est 32 bits | `echo 'obase=2; 77' \| bc` → `1001101` (7 chiffres : il manque le `0` de tête pour faire un octet) ; `ipcalc` affiche `192.168.10.77` comme `11000000.10101000.00001010.01 001101` [testé C] | `bc` n'écrit pas les zéros de tête : `77` = `01001101` sur 8 bits. Oublier ce zéro décale tout le calcul. `bc` est le seul outil toléré en soutenance [sujet]. |
| Masque = des 1 puis des 0 | `ipcalc 192.168.10.77 255.255.0.255` → `INVALID NETMASK` [testé C] ; le simulateur refuse aussi un masque non contigu (« magic trick to check if we have continuity of 1 then 0 ») [simu] | Les seules valeurs possibles d'un octet de masque : 255, 254, 252, 248, 240, 224, 192, 128, 0 (`bc` les donne en binaire) [testé C]. |
| `/26` et `255.255.255.192` | Même masque ; `ipcalc` écrit `255.255.255.192 = 26` [testé C]. Le simulateur accepte les deux écritures **dans le champ Mask** d'une interface (`/26` ou pointé) [simu] | Les deux notations désignent la même chose (RFC 4632). Savoir passer de l'une à l'autre de tête. |
| Écriture d'une **destination** de route | Simulateur : seulement `adresse/n` ou `default` ; `203.0.113.0/255.255.255.0` ou une adresse sans `/` → « invalid route on host » [simu]. Linux, lui, accepte `ip route add 10.70.0.0/255.255.0.0 …` et l'affiche `10.70.0.0/16` [testé RA] | Le champ route n'accepte pas la même syntaxe que le champ masque. `default` = `0.0.0.0/0` dans les deux [simu ; testé RA]. |
| Adresse de réseau | `192.168.10.77/26` → réseau `192.168.10.64/26` (`77 & 192 = 64`) [testé C] | C'est un ET bit à bit entre l'adresse et le masque. L'arithmétique de bash le fait aussi : `$(( 77 & 192 ))` [testé C]. |
| Adresse de broadcast | `192.168.10.127` pour `/26` (`77 \| 63 = 127`) [testé C] | Tous les bits d'hôte à 1. RFC 1122 : « Directed broadcast to the specified network. It MUST NOT be used as a source address. » [RFC] |
| Adresse de réseau ou de broadcast **sur une interface** | Simulateur : refusées, le log dit « invalid IP address » (`get_if_ip` rend `null` si les bits d'hôte sont tous à 0 ou tous à 1) [simu]. Linux : `ip addr add 10.60.0.0/24` et `10.61.0.255/24` **acceptés** (exit 0) [testé RA] | RFC 1122 interdit 0 et -1 dans le champ hôte [RFC] ; Linux ne contrôle pas, le simulateur si. Ne pas conclure « ça passe sous Linux, donc c'est bon ». |
| Combien d'hôtes ? | `/24` : 256 adresses, 254 hôtes ; `/26` : 64 et 62 ; `/30` : 4 et 2 ; `2^(32-26) - 2 = 62` [testé C] | Le « - 2 » retire le réseau et le broadcast. |
| `/31` et `/32` | Python `hosts()` : 2 pour `/31`, 1 pour `/32` ; `ipcalc` : « PtP Link RFC 3021 » pour `/31` ; Linux accepte `10.62.0.0/31` et `10.63.0.1/32` sur une interface [testé C, RA]. Simulateur : avec `/31`, le seul bit d'hôte vaut 0 (réseau) ou 1 (broadcast), toute adresse est refusée ; avec `/32`, la partie hôte est vide et le test « bits d'hôte à 0 » est toujours vrai : toute adresse est refusée [simu ; déduit de la lecture de `get_if_ip`] | RFC 3021 permet `/31` sur un lien point à point [RFC]. Le simulateur suit la règle classique du « - 2 » : un lien entre deux routeurs demande au moins `/30` dans NetPractice [simu ; déduit, à vérifier en exécutant §5.A.4]. |
| Deux machines « dans le même réseau » ? | `192.168.10.60/26` et `.70/26` : **réseaux différents** (`.0/26` et `.64/26`) ; les mêmes en `/24` : même réseau [testé C] | Les trois premiers octets égaux ne suffisent pas : tout dépend du masque. |
| Masques différents des deux côtés | A en `192.168.1.10/16`, routeur en `/24` : le ping vers le routeur passe, mais A croit que `192.168.7.7` est « à côté » (`dev a0`, sans passerelle) [testé RB 8] | Un masque trop large fait croire à une machine que des adresses lointaines sont sur son réseau : elle ne les envoie pas à la passerelle [déduit]. |
| Plages privées (RFC 1918) | `10.0.0.0/8`, `172.16.0.0/12` (`172.16.0.0` → `172.31.255.255`, masque `255.240.0.0`), `192.168.0.0/16` [RFC ; testé C]. `172.32.0.1` et `192.169.0.1` : **hors** plage [testé C] | `172.16/12` ne s'arrête pas à `172.16.255.255`. |
| Python `is_private` ≠ RFC 1918 | `is_private=True` aussi pour `127.0.0.1`, `169.254.1.1`, `0.0.0.0`, `255.255.255.255` et `203.0.113.9` (documentation) ; `False` pour `100.64.0.1` (et `is_global=False`) [testé C] | `is_private` suit le registre IANA des adresses spéciales (RFC 6890), pas la seule RFC 1918. Pour tester « RFC 1918 », comparer aux trois blocs [testé C]. |
| Adresse privée vers « Internet » | Simulateur : sur le nœud Internet, une destination dans `10/8`, `172.16/12` ou `192.168/16` → « private subnets not routed over internet » [simu] | RFC 1918 : « routing information about private networks shall not be propagated on inter-enterprise links » [RFC]. |
| Route par défaut **sur Internet** | Simulateur : `0.0.0.0/0` (ou `default`) sur le nœud Internet → « invalid default route on internet » [simu] | Internet n'a pas de « sortie par défaut » : il lui faut une route précise vers le réseau à joindre [déduit]. |
| `127.0.0.0/8` | Linux : **toute** la plage est locale (`ip route get 127.42.42.42` → `local … dev lo`, table `local 127.0.0.0/8 dev lo`) [testé C, RA]. Simulateur : premier octet 127 → « loopback address detected on outside interface », adresse refusée [simu] | RFC 1122 : « Internal host loopback address. Addresses of this form MUST NOT appear outside a host. » [RFC] |
| Premier octet > 223 | Simulateur : refusé (`tab[0] > 223`) [simu] | 224 à 239 = multicast, 240 à 255 = réservé (RFC 6890) : pas des adresses d'hôte [RFC ; testé C : `224.0.0.1` `multicast=True`]. |
| Chevauchement de sous-réseaux | `10.20.0.0/24` et `10.20.0.128/26` : **chevauchent** ; `10.20.0.0/25` et `.128/25` : disjoints [testé C] | Deux liens dont les plages se recouvrent rendent l'aiguillage ambigu. |
| Une machine, deux interfaces sur le même réseau | Linux : deux routes `192.168.50.0/24` (dev d0, dev d2), il prend la première [testé RA]. Simulateur : « error on destination ip - multiple interface match » (ou « error on gate ip … ») [simu] | Le simulateur interdit ce que Linux tolère. |
| Adresse déjà prise | Bridge Linux, deux machines avec `192.168.3.12` : `arping` reçoit des réponses de **2 adresses MAC différentes** ; `arping -D` (détection de doublon) → exit 1 [testé SW]. Simulateur : une destination ou une passerelle égale à une adresse de la machine émettrice → « duplicate IP » (`ip_match_if`) ; deux machines qui répondent → « KO - Multiple destination hosts match » [simu] | Deux machines avec la même adresse dans un même réseau : les paquets vont à l'une ou à l'autre [déduit]. Pour une `verif`, se fier au code de sortie de `arping -D`, pas au nombre de MAC (deux réponses à un même broadcast peuvent se croiser) [déduit]. |
| Passerelle hors du réseau de la machine | Linux : `ip route add default via 10.9.9.9` → « Error: Nexthop has invalid gateway. » [testé RA] ; masque `/30` qui exclut la passerelle → même erreur [testé RB 7]. Simulateur : « route match but no interface for gateway » [simu] | La passerelle doit être **joignable directement** : dans le réseau d'une des interfaces de la machine. |
| La passerelle doit être l'adresse **du routeur** | Simulateur : le paquet arrive sur une interface dont l'adresse n'est pas le next hop → « packet not for me » [simu] | Le next hop est l'adresse de l'interface du routeur **du côté de la machine**, pas celle de l'autre côté [déduit]. |
| Pas de route | Linux : `ip route get 203.0.113.5` → « RTNETLINK answers: Network is unreachable » ; `ping` échoue tout de suite (exit 2) [testé RA, RB 2]. Simulateur : « destination does not match any route » [simu] | Une machine sans passerelle ne joint que son réseau. |
| Ordre des routes | Linux : **le préfixe le plus long gagne**, quel que soit l'ordre d'ajout (`198.51.100.200` part par la `/25`, `198.51.100.7` par la `/24`, le reste par `default`) [testé RA]. Simulateur : **seule la première route qui correspond, dans l'ordre de la table**, est essayée (`// only first route is explored.`) [simu] | En soutenance, une route `default` placée avant une route précise masque celle-ci [simu ; déduit]. Dans les niveaux, chaque machine a en général une seule ligne de route [à vérifier sans ouvrir les niveaux, §5.A.5]. |
| Destination écrite avec des bits d'hôte | Linux : `ip route add 198.51.100.77/24 …` → « Error: Invalid prefix for given prefix length. » [testé RA] ; Python `ip_network("192.168.10.77/26")` → `ValueError: … has host bits set` [testé C]. Simulateur : la comparaison se fait après masquage (`(rip & rmask) == (ip & rmask)`), donc `198.51.100.77/24` correspond comme `198.51.100.0/24` [simu ; déduit] | Écrire la destination avec l'adresse de réseau : c'est ce qu'exigent Linux et Python, et c'est lisible. |
| Switch contre routeur | Le bridge n'a **aucune adresse IP** ; deux machines du même réseau sur le même switch se joignent ; une machine d'un autre réseau, branchée sur le **même** switch, est injoignable (« Network is unreachable ») [testé SW]. Simulateur : « on switch …: pass to all connections » [simu] | Un switch relie des machines d'un **même** réseau ; passer d'un réseau à l'autre demande un routeur [déduit]. |
| Le routeur doit relayer | Routeur avec `ip_forward=0` : ping A → B, 0 reçu ; avec `1` : 1 reçu [testé RB 4, 5] | Sous Linux, une machine à deux interfaces ne devient routeur que si le relais est activé. Le simulateur n'a pas ce réglage : un « router » relaie toujours [simu]. |
| Chemin de retour | A a sa passerelle, B n'en a pas : `ip route get` sur A et R trouvent le chemin, sur B « Network is unreachable » vers A ; `ping` A → B : **0 reçu** ; on ajoute la route de retour sur B : 1 reçu [testé RB 3, 4]. Simulateur : « KO - No reverse way, try again... » [simu] | L'aller qui marche ne prouve rien : la réponse doit revenir. Le retour peut passer par une route précise au lieu de `default` [testé RB 6]. |
| « Correct IP reached but wrong host » | Simulateur : l'adresse visée est atteinte, mais sur une autre machine que celle de l'objectif [simu] | L'objectif nomme une machine, pas une adresse [déduit]. |
| Boucle | Simulateur : « loop detected » si le paquet repasse par une machine déjà visitée [simu] | Deux routeurs qui se renvoient le paquet. |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet NetPractice v6.3 | PDF de l'intra (fourni par l'auteur, non public) | Exigences exactes, rendu, soutenance | Source primaire. |
| R2 | Feuille de correction (copie wormav, 2025-01-30) | <https://github.com/wormav/42_eval/tree/main/Cursus/NetPractice> | 10 fichiers non vides, mode correction, 15 minutes, `bc`, questions du correcteur | Seule copie trouvée ; antérieure à la v6.3. |
| R3 | RFC 791, Internet Protocol | <https://www.rfc-editor.org/rfc/rfc791> | Ce qu'est une adresse IPv4 (32 bits), l'en-tête, le rôle des passerelles | Texte de référence d'IPv4 ; la page n'en cite que l'essentiel. |
| R4 | RFC 950, Internet Standard Subnetting Procedure | <https://www.rfc-editor.org/rfc/rfc950> | Origine du masque de sous-réseau, découpage d'un réseau | Source primaire du « subnet mask ». Ancienne (1985) : vocabulaire de classes. |
| R5 | RFC 1918, Address Allocation for Private Internets | <https://www.rfc-editor.org/rfc/rfc1918> | Les trois blocs privés ; « routing information about private networks shall not be propagated on inter-enterprise links » | Explique le message « private subnets not routed over internet ». |
| R6 | RFC 4632, CIDR | <https://www.rfc-editor.org/rfc/rfc4632> | Notation `/n`, agrégation, fin des classes | Base de la notation CIDR. |
| R7 | RFC 1122, Requirements for Internet Hosts (§3.2.1.3, §3.3.1) | <https://www.rfc-editor.org/rfc/rfc1122> | Adresses interdites (0 et -1 dans les champs, `127/8` « MUST NOT appear outside a host », broadcast) ; envoi au next hop | Justifie les refus du simulateur. |
| R8 | RFC 3021, 31-bit prefixes on point-to-point links | <https://www.rfc-editor.org/rfc/rfc3021> | `/31` permis sur un lien point à point | Pour expliquer pourquoi Linux et ipcalc acceptent `/31`, et pas NetPractice. |
| R9 | RFC 5737 (adresses de documentation) et RFC 6890 (registre des adresses spéciales) | <https://www.rfc-editor.org/rfc/rfc5737>, <https://www.rfc-editor.org/rfc/rfc6890> | `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24` ; liste des plages réservées | Les jouets des pages viennent de RFC 5737 ; RFC 6890 explique `is_private`. |
| R10 | `ip-address(8)`, `ip-route(8)` (iproute2 5.15) | <https://manpages.ubuntu.com/manpages/jammy/man8/ip-address.8.html>, <https://manpages.ubuntu.com/manpages/jammy/man8/ip-route.8.html> | `ip addr add`, `ip route add … via …`, `ip route get` | Version jammy = celle du banc. Pour expérimenter sur un poste Linux. |
| R11 | `ipcalc(1)` (0.42) | <https://manpages.ubuntu.com/manpages/jammy/man1/ipcalc.1.html> | Affichage binaire de l'adresse, du masque, du réseau | **Pour vérifier** un calcul fait à la main, pas pour le faire (§5.B.3). |
| R12 | Python, module `ipaddress` | <https://docs.python.org/3.10/library/ipaddress.html> | `ip_interface`, `network`, `hosts()`, `overlaps`, `subnets`, `is_private` | Même rôle de vérification ; `is_private` à manier avec soin (2.3). |
| R13 | Cisco, « Configure IP Addresses and Unique Subnets for New Users » (Document ID 13788, mis à jour 2023-07-07) | <https://www.cisco.com/c/en/us/support/docs/ip/routing-information-protocol-rip/13788-3.html> | Binaire, masque, subnetting avec exercices, VLSM, CIDR, `/31` et `/32` ; « host ids of all zeros or all ones are not allowed » | Cours public sérieux, sans rapport avec les niveaux. Exemples en syntaxe Cisco : ignorer les commandes de configuration. |
| R14 | Interface NetPractice, copie publique (`index.html`, `js/sim.js`, `js/intro.js`, `js/show.js`) | <https://github.com/terminal-42s/netpractice> (`js/sim.js`) | Ce que vérifie le simulateur, messages de log, mode évaluation | Pour **l'auteur** des pages, pas pour les étudiants : le même dépôt contient les niveaux (§5.C.3). |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| 42 cursus gitbook, page NetPractice | <https://42-cursus.gitbook.io/guide/4-rank-04/netpractice> | Une introduction de quelques lignes et une capture du niveau 1 : rien à apprendre, et la capture contient des valeurs de niveau. |
| Dépôts GitHub « NetPractice » d'étudiants | (nombreux) | Ils contiennent presque tous les 10 fichiers `levelN.json` d'un login, et souvent des solutions commentées niveau par niveau. |
| Articles et vidéos « NetPractice expliqué » (Medium, blogs, YouTube) | — | Ceux qu'on trouve parcourent les niveaux un par un. Écartés sans être listés. |
| Calculateurs de sous-réseau en ligne | — | Font le calcul à la place de l'étudiant, interdits en soutenance ; `ipcalc` sur son poste suffit pour vérifier. |

---

## 4. Concepts

Découpage en **10 pages**. L'ordre suit le travail : lire une adresse en binaire, appliquer un masque, en tirer réseau, broadcast et nombre d'hôtes, savoir quelles adresses sont permises, découper, puis relier (switch, routeur, passerelle), aller sur Internet et revenir, enfin lire un niveau avec méthode. Chaque page répond à au moins un piège de 2.3.

Les calculs se font **à la main**, puis se vérifient avec `bc` (seul outil toléré en soutenance), puis avec `ipcalc` ou Python. Les expériences réseau se font dans le banc ou sur un poste Linux. Sauf mention contraire, chaque résultat attendu est **[testé]** (Annexe A).

**Adaptation des défis** : il n'y a pas de code à modifier en soutenance. Le « défi modification en soutenance » devient un **défi chrono** : un réseau jouet à résoudre à la main avec `bc` seulement, en un temps donné, plus la **question du correcteur** que la fiche autorise (« You can ask questions about the different levels to the evaluated student »). Jamais sur un niveau réel (§5.C).

**Atelier interactif** : le type `atelier` des pages n'accepte aujourd'hui que `pipes | pipeline` (`src/partage/docs.ts`). Les idées ci-dessous sont des pistes ; à défaut, des étapes « prédis puis teste ».

| # | Slug | Titre | Pourquoi une page | Banc |
|---|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble de NetPractice v6.3 | Rendu (10 fichiers, login, README en anglais), soutenance (3 niveaux, temps limité, `bc`), l'interface et ses logs. | C |
| 2 | `ipv4-et-binaire` | Une adresse IPv4, c'est 32 bits | Quatre octets, passage décimal ↔ binaire avec `bc`, zéros de tête. | C |
| 3 | `masque-et-cidr` | Le masque et la notation `/n` | Masque contigu, valeurs possibles d'un octet, `/26` = `255.255.255.192`. | C |
| 4 | `reseau-broadcast-hotes` | Adresse de réseau, de broadcast, et combien d'hôtes | ET et OU bit à bit, « - 2 », `/30`, `/31` et `/32`, adresse interdite sur une interface. | C, RA |
| 5 | `plages-privees-reservees` | Adresses privées, réservées, et `127.0.0.0/8` | RFC 1918, `172.16/12`, loopback, > 223, `is_private` ≠ privé. | C |
| 6 | `decouper-en-sous-reseaux` | Découper un réseau en sous-réseaux sans chevauchement | Diviser une plage, aligner, détecter un recouvrement. | C |
| 7 | `switch-et-routeur` | Switch et routeur : qui relie quoi | Même réseau → switch ; réseaux différents → routeur, une adresse par réseau, relais. | SW, RB |
| 8 | `passerelle-et-routage` | Passerelle et table de routage | `destination => next hop`, `default`, passerelle joignable, préfixe le plus long contre « première route ». | RA, RB |
| 9 | `internet-et-retour` | Internet, adresses privées et chemin de retour | Aller et retour, « No reverse way », privé non routé, pas de `default` sur Internet. | RB |
| 10 | `lire-un-niveau` | Méthode : lire un niveau et ses logs | Objectifs, champs grisés, ordre de vérification, sens de chaque ligne de log, sur un réseau inventé. | RB |

---

### Concept 1 : Vue d'ensemble de NetPractice v6.3

**À comprendre**
1. Pas de code : on configure des **réseaux simulés** dans une interface web lancée par `run.sh` (ou `python3 -m http.server`), 10 niveaux [sujet].
2. On rend **10 fichiers** exportés par « Get my config », un par niveau, **à la racine** du dépôt, plus un `README.md` **en anglais** [sujet]. L'interface les nomme `level1.json` … `level10.json` [simu]. La fiche vérifie qu'ils sont là et non vides [fiche].
3. Le **login** doit être saisi : la configuration de chaque niveau dépend du login [sujet ; simu].
4. Soutenance : réussir **trois niveaux tirés au hasard** en temps limité, sans outil, `bc` toléré [sujet] ; l'interface tire entre les niveaux 6 et 10 et compte 15 minutes pour les trois [simu ; fiche]. Le correcteur peut poser des questions, et « not clearly explained » arrête l'évaluation [fiche].
5. Lire l'interface : machines (hosts, routers, switch, Internet), interfaces avec `IP` et `Mask`, lignes de routes `destination => next hop`, champs grisés non modifiables, objectifs, logs en bas [sujet].
6. Le README doit citer les notions étudiées : « TCP/IP addressing, subnet masks, default gateways, routers and switches, OSI layers » [sujet]. OSI en deux lignes : l'interface ne travaille qu'au niveau des adresses IP (couche 3), le switch au niveau des liens (couche 2) [déduit].

**Man pages** : aucune ; R1, R2.

**Expériences**
1. Lancer l'interface, saisir son login, ouvrir le niveau 1 et **ne rien changer** : lire les objectifs, cliquer « Check again », lire les logs. [à faire par l'étudiant, sur ses propres niveaux]
2. Ouvrir l'onglet Evaluation pour voir le compte à rebours. [à faire par l'étudiant]
3. Dans le banc : `echo 'obase=2; 200' | bc` → `11001000`. C'est l'outil du jour J. [testé]

**Atelier interactif** : pas utile. Une checklist (10 fichiers à la racine, non vides, login saisi, README en anglais avec les cinq notions et les instructions d'export) suffit.

**Quiz**
1. *Combien de fichiers faut-il rendre, et où ?* **10, à la racine**.
2. *Peut-on utiliser `ipcalc` pendant la soutenance ?* **Non** : seul un calculateur simple comme `bc` est toléré.
3. *Pourquoi saisir son login ?* La configuration des niveaux en dépend (et la Moulinette l'utilise, d'après l'accueil).
4. *Réussir le niveau suffit-il en soutenance ?* **Non** : il faut aussi expliquer.

**Défi chrono** : « En 2 minutes, avec `bc` seulement, écris `172.20.0.0` et `255.255.240.0` en binaire. » **Question du correcteur** : « Explique ce que veut dire la dernière ligne rouge de tes logs. »

**Ressources** : R1, R2, R14 (auteur seulement).

---

### Concept 2 : Une adresse IPv4, c'est 32 bits

**À comprendre**
1. Une adresse IPv4 est un nombre de **32 bits**, écrit en quatre octets décimaux séparés par des points (« dotted decimal ») [RFC 791].
2. Chaque octet va de 0 à 255 (8 bits). Poids des bits : 128, 64, 32, 16, 8, 4, 2, 1 [déduit].
3. Passer en binaire avec `bc` : `obase=2`. **Attention** : `bc` n'écrit pas les zéros de tête (`77` → `1001101`, 7 chiffres) [testé C].
4. Revenir en décimal : `ibase=2` (`11000000` → `192`) [testé C].
5. `ipcalc` montre les quatre octets en binaire côte à côte : utile pour **vérifier** [testé C].
6. Le simulateur refuse une adresse qui n'a pas quatre nombres, ou un nombre > 255 [simu].

**Man pages** : `bc(1)` (`obase`, `ibase`), `ipcalc(1)`.

**Expériences**
1. `echo 'obase=2; 77' | bc` → `1001101`. Combien de bits ? Compléter à 8. [testé]
2. `echo 'ibase=2; 11000000' | bc` → `192`. [testé]
3. `ipcalc -n 192.168.10.77/26` : lire la ligne `Address`. [testé]

**Atelier interactif** : « Huit interrupteurs ». Un octet = 8 interrupteurs étiquetés 128 … 1 ; on allume, la valeur décimale suit ; quatre octets côte à côte forment une adresse. À défaut, les expériences 1 et 2.

**Quiz**
1. *`echo 'obase=2; 5' | bc` affiche `101`. Sur 8 bits ?* `00000101`.
2. *Plus grande valeur d'un octet ?* **255**.
3. *`10.0.0.256` est-elle une adresse ?* **Non**.
4. *Combien de bits dans une adresse IPv4 ?* **32**.

**Défi chrono** : « Convertis `10.20.30.40` en binaire, à la main, puis vérifie avec `bc`. » **Question du correcteur** : « Pourquoi un octet ne dépasse-t-il pas 255 ? »

**Ressources** : R3, R11, R13.

---

### Concept 3 : Le masque et la notation `/n`

**À comprendre**
1. Le masque dit quels bits de l'adresse désignent le **réseau** (les 1) et lesquels désignent la machine (les 0) [RFC 950].
2. Un masque est **contigu** : des 1, puis des 0. `255.255.0.255` n'est pas un masque (`ipcalc` : `INVALID NETMASK`) [testé C ; simu].
3. Valeurs possibles d'un octet de masque : 255, 254, 252, 248, 240, 224, 192, 128, 0 [testé C].
4. `/n` = nombre de 1 : `/26` = `255.255.255.192` [RFC 4632 ; testé C]. Le champ Mask de l'interface accepte les deux écritures ; le champ destination d'une route n'accepte que `/n` ou `default` [simu].
5. `256 - 192 = 64` : la taille d'un bloc dans l'octet où le masque s'arrête [testé C ; déduit].

**Man pages** : `ipcalc(1)` ; RFC 4632 §3.1.

**Expériences**
1. `echo 'obase=2; 255; 254; 252; 248; 240; 224; 192; 128' | bc`. [testé]
2. `ipcalc -n 192.168.10.77 255.255.255.192 | head -3` : même sortie qu'avec `/26`. [testé]
3. `ipcalc -n 192.168.10.77 255.255.0.255` → `INVALID NETMASK`. [testé]

**Atelier interactif** : « Le curseur `/n` ». Un curseur de 0 à 32 remplit le masque de 1 de gauche à droite ; les quatre octets décimaux et la taille de bloc s'affichent. À défaut, les expériences.

**Quiz**
1. *`/20` en notation pointée ?* `255.255.240.0`.
2. *`255.255.255.224` en `/n` ?* `/27`.
3. *`255.255.255.100` est-il un masque ?* **Non** (`100` = `01100100`).
4. *Le champ route accepte-t-il `198.51.100.0/255.255.255.0` dans NetPractice ?* **Non** (`/24` ou `default`).

**Défi chrono** : « Donne de tête les masques `/25` à `/30` en notation pointée. » **Question du correcteur** : « Pourquoi un masque ne peut-il pas avoir un 0 entre deux 1 ? »

**Ressources** : R4, R6, R11, R13.

---

### Concept 4 : Adresse de réseau, de broadcast, et combien d'hôtes

**À comprendre**
1. **Adresse de réseau** = adresse ET masque (bits d'hôte à 0) : `192.168.10.77/26` → `192.168.10.64` (`77 & 192 = 64`) [testé C].
2. **Broadcast** = bits d'hôte à 1 : `192.168.10.127` (`77 | 63 = 127`, 63 = complément du masque) [testé C].
3. **Hôtes** = `2^(32-n) - 2` : on retire le réseau et le broadcast (`/26` : 62, de `.65` à `.126`) [testé C].
4. Ni le réseau ni le broadcast ne se mettent sur une interface : le simulateur les refuse (« invalid IP address ») ; Linux les accepte sans rien dire [simu ; testé RA ; RFC 1122].
5. `/31` et `/32` : Linux et `ipcalc` les acceptent (`/31` sur un lien point à point, RFC 3021) ; le simulateur refuse toute adresse avec ces masques [testé C, RA ; simu, §5.A.4].
6. Deux adresses sont dans le même réseau si **leurs adresses de réseau** sont égales avec **le même masque** : `.60/26` et `.70/26` ne le sont pas [testé C].

**Man pages** : `ipcalc(1)` ; RFC 1122 §3.2.1.3.

**Expériences**
1. `echo $(( 77 & 192 )) $(( 77 | 63 ))` → `64 127`. [testé]
2. `ipcalc -n 192.168.10.77/26` : `Network`, `HostMin`, `HostMax`, `Broadcast`, `Hosts/Net: 62`. [testé]
3. `python3 -c 'import ipaddress as i; n=i.ip_interface("192.168.10.60/26").network; print(n, i.ip_interface("192.168.10.70/26").network)'` → deux réseaux. [testé, même calcul que C]
4. RA : `ip addr add 10.60.0.0/24 dev d1` → exit 0 (Linux accepte une adresse de réseau). [testé]

**Atelier interactif** : « La règle graduée ». Une plage de 256 adresses ; le masque découpe des blocs ; on clique une adresse, l'atelier colore son bloc, son réseau, son broadcast. À défaut, les expériences 1 et 2.

**Quiz**
1. *Réseau et broadcast de `10.9.8.5/30` ?* `10.9.8.4` et `10.9.8.7`.
2. *Combien d'hôtes dans un `/28` ?* **14**.
3. *Peut-on donner `192.168.10.64/26` à une interface dans NetPractice ?* **Non** : c'est l'adresse de réseau.
4. *`10.0.0.1/30` et `10.0.0.5/30` : même réseau ?* **Non** (`.0` et `.4`).

**Défi chrono** : « Pour `172.16.5.200/20`, donne réseau, broadcast et nombre d'hôtes avec `bc` seulement, puis vérifie avec `sipcalc` hors soutenance » (`172.16.0.0`, `172.16.15.255`, 4094). [testé C pour les valeurs] **Question du correcteur** : « Pourquoi “- 2” ? »

**Ressources** : R7, R8, R11, R12, R13.

---

### Concept 5 : Adresses privées, réservées, et `127.0.0.0/8`

**À comprendre**
1. RFC 1918 : `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` sont **privées** : libres d'usage dans un réseau interne, **pas routées** sur Internet [RFC].
2. `172.16.0.0/12` va de `172.16.0.0` à `172.31.255.255` (masque `255.240.0.0`) : `172.32.0.1` est publique [testé C].
3. Le simulateur refuse d'acheminer une destination privée à travers le nœud Internet (« private subnets not routed over internet ») [simu].
4. `127.0.0.0/8` (toute la plage) est la **boucle locale** : sous Linux, `127.42.42.42` est local (`dev lo`) ; RFC 1122 : « MUST NOT appear outside a host » ; le simulateur la refuse sur une interface [testé C ; RFC ; simu].
5. Au-delà de 223 : multicast (224-239) et réservé (240-255) ; le simulateur refuse [simu ; RFC 6890].
6. Autres plages spéciales à reconnaître : `0.0.0.0/8`, `169.254.0.0/16` (link-local), `100.64.0.0/10` (partagée, opérateurs), `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24` (documentation) [RFC 6890, 5737]. Le simulateur ne bloque que 127, > 223 et les trois blocs privés vers Internet [simu].
7. Python `is_private` ne veut pas dire « RFC 1918 » : il vaut `True` pour `127.0.0.1`, `169.254.1.1`, `203.0.113.9` [testé C].

**Man pages** : RFC 1918 §3, RFC 1122 §3.2.1.3.

**Expériences**
1. Le tableau « plages » de `calc.sh` (Python `ipaddress`). Prédire chaque ligne avant. [testé]
2. `ip route get 127.42.42.42 | head -1` → `local 127.42.42.42 dev lo …` (sans capacité). [testé]

**Atelier interactif** : « Tri d'adresses ». Quinze adresses à glisser dans « privée RFC 1918 », « loopback », « réservée ou spéciale », « publique » ; correction immédiate. À défaut, l'expérience 1.

**Quiz**
1. *`172.31.0.1` est-elle privée ?* **Oui**.
2. *`192.169.1.1` ?* **Non**.
3. *Peut-on mettre `127.0.0.2` sur l'interface d'un host NetPractice ?* **Non**.
4. *Un host en `10.1.1.5` peut-il être joint depuis Internet sans rien d'autre ?* **Non** : les adresses privées ne sont pas routées sur Internet.

**Défi chrono** : « Classe ces six adresses en 1 minute : … » (adresses jouets choisies par la page). **Question du correcteur** : « Pourquoi cette adresse est-elle refusée sur ce lien vers Internet ? »

**Ressources** : R5, R7, R9, R12.

---

### Concept 6 : Découper un réseau en sous-réseaux sans chevauchement

**À comprendre**
1. Allonger le masque coupe une plage en blocs égaux : `10.20.0.0/24` → quatre `/26` (`.0`, `.64`, `.128`, `.192`) ou huit `/27` [testé C].
2. Un bloc de taille `2^k` commence toujours à un multiple de `2^k` (alignement) [déduit ; testé C].
3. Deux plages **chevauchent** si l'une contient une adresse de l'autre : `10.20.0.0/24` et `10.20.0.128/26` oui ; `10.20.0.64/26` et `10.20.0.96/27` oui ; `.0/25` et `.128/25` non [testé C].
4. Chaque lien (chaque câble ou switch entre machines) est **un** réseau ; deux liens différents ne doivent pas se chevaucher [déduit].
5. Choisir la taille : assez d'adresses pour toutes les interfaces du lien, + 2 [déduit].

**Man pages** : RFC 950 ; R13 (exercices de subnetting, VLSM).

**Expériences**
1. Sur papier : découper `10.20.0.0/24` en `/26`, puis vérifier avec `python3 -c 'import ipaddress as i; print(list(i.ip_network("10.20.0.0/24").subnets(new_prefix=26)))'`. [testé, même calcul que C]
2. Prédire puis vérifier les trois paires de « chevauchement » de `calc.sh`. [testé]

**Atelier interactif** : « Tetris d'adresses ». Une barre de 256 adresses ; on y pose des blocs `/25` à `/30` ; un bloc mal aligné ou qui recouvre un autre devient rouge. À défaut, les expériences.

**Quiz**
1. *`10.20.0.0/24` découpé en `/27` : combien de blocs ?* **8**.
2. *Un `/28` peut-il commencer à `.20` ?* **Non** (multiple de 16).
3. *`192.168.4.0/23` contient-il `192.168.5.10` ?* **Oui**.
4. *Trois interfaces sur un lien : plus petit masque qui convient ?* `/29` (6 hôtes) ; `/30` n'en a que 2.

**Défi chrono** : « Trois liens jouets de 2, 5 et 20 machines, dans `10.50.0.0/24` : propose trois plages sans chevauchement, en 3 minutes. » **Question du correcteur** : « Pourquoi ce lien ne peut-il pas être un `/30` ? »

**Ressources** : R4, R6, R12, R13.

---

### Concept 7 : Switch et routeur : qui relie quoi

**À comprendre**
1. Un **switch** relie des machines d'un **même** réseau ; il n'a **pas d'adresse IP** dans ce rôle (le bridge du banc n'en a aucune) [testé SW]. Le simulateur le traverse sans contrôle (« pass to all connections ») [simu].
2. Deux machines d'un même réseau sur un même switch se joignent directement ; une machine d'un autre réseau branchée sur le même switch reste **injoignable** sans route [testé SW].
3. Un **routeur** a **une interface par réseau**, avec une adresse dans chacun (le banc : `192.168.1.1/24` côté A, `172.16.2.1/24` côté B) [testé RB].
4. Sous Linux, une machine à deux interfaces ne relaie que si `ip_forward` vaut 1 : à 0, le ping A → B ne revient pas [testé RB 5]. Le simulateur n'a pas ce réglage [simu].
5. Deux machines avec la même adresse sur un switch : deux réponses ARP de deux MAC différentes ; `arping -D` le détecte [testé SW]. Dans le simulateur : « Multiple destination hosts match » [simu].

**Man pages** : `ip-link(8)` (type `bridge`, `veth`), `ip-address(8)`.

**Expériences**
1. `switch.sh` : prédire chaque ping avant. [testé]
2. `routage-b.sh` étape 5 : couper le relais du routeur. [testé]

**Atelier interactif** : « Câbler ». Des machines, un switch, un routeur ; l'étudiant branche et donne les adresses, l'atelier dit qui joint qui et pourquoi (même réseau, routeur, pas de route). Ne montre jamais un niveau. À défaut, les expériences.

**Quiz**
1. *Un switch a-t-il besoin d'une adresse IP pour relier deux machines ?* **Non**.
2. *Deux machines en `192.168.3.11/24` et `10.4.4.13/24` sur le même switch se joignent-elles ?* **Non**.
3. *Combien d'adresses IP a un routeur relié à trois réseaux ?* **Trois** (une par interface).
4. *Que vérifie `arping -D` ?* Si l'adresse est déjà prise sur le lien.

**Défi chrono** : « Un switch jouet avec quatre machines et un routeur : donne une adresse à chaque interface dans `192.168.40.0/29`. Ça tient ? » (5 interfaces, 6 hôtes : oui). **Question du correcteur** : « Pourquoi le routeur a-t-il deux adresses ? »

**Ressources** : R10, R13.

---

### Concept 8 : Passerelle et table de routage

**À comprendre**
1. Une machine livre directement ce qui est dans **ses** réseaux (route `proto kernel scope link` créée avec l'adresse) ; pour le reste, elle consulte sa **table de routage** : `destination => next hop` [testé RA ; simu].
2. `default` = `0.0.0.0/0` : correspond à **toute** destination (`num_addresses` = 4294967296) [testé C].
3. Le **next hop** (passerelle) doit être **dans un réseau directement connecté** : sinon Linux refuse (« Nexthop has invalid gateway ») et le simulateur logue « route match but no interface for gateway » [testé RA, RB 7 ; simu].
4. Le next hop est l'adresse de l'interface du routeur **de son côté** ; sinon le simulateur logue « packet not for me » [simu].
5. **Ordre** : Linux prend le **préfixe le plus long** (une `/25` l'emporte sur une `/24`, qui l'emporte sur `default`, quel que soit l'ordre d'ajout) [testé RA]. Le simulateur n'essaie **que la première route qui correspond**, dans l'ordre de la table [simu]. Les deux règles donnent le même résultat quand il n'y a qu'une route qui correspond [déduit].
6. Une destination de route s'écrit avec l'adresse de réseau : Linux et Python refusent les bits d'hôte [testé RA, C].
7. Les routeurs ont aussi des routes : chaque saut décide seul [testé RB : `ip route get` sur A, puis sur R].

**Man pages** : `ip-route(8)` (`ip route add`, `via`, `ip route get`).

**Expériences**
1. `routage-a.sh` : prédire chaque `ip route get` avant. [testé]
2. `routage-b.sh` étapes 2 et 3 : sans passerelle « Network is unreachable » ; avec, `via 192.168.1.1`. [testé]

**Atelier interactif** : « Le guichet ». Une table de routage jouette (3 lignes), une adresse de destination ; l'étudiant dit quelle ligne s'applique ; deux interrupteurs « Linux (préfixe le plus long) » et « NetPractice (première ligne) ». À défaut, l'expérience 1.

**Quiz**
1. *A est en `192.168.50.10/24`. Peut-elle avoir `10.9.9.9` comme passerelle ?* **Non**.
2. *Table : `198.51.100.0/24 via .254` et `default via .1`. Sous Linux, `198.51.100.7` part où ?* Par `.254`.
3. *Même table, ordre `default` puis `198.51.100.0/24`, dans NetPractice ?* Par la **première** : `default`.
4. *`default` correspond-il à `203.0.113.9` ?* **Oui**, à toute adresse.

**Défi chrono** : « Sur ce réseau jouet à deux routeurs, écris la table de chaque host en 3 minutes. » **Question du correcteur** : « Pourquoi ta passerelle est-elle cette adresse et pas l'autre interface du routeur ? »

**Ressources** : R7, R10, R13.

---

### Concept 9 : Internet, adresses privées et chemin de retour

**À comprendre**
1. Un objectif « A doit communiquer avec B » demande un **aller** et un **retour** : le simulateur teste les deux, et « KO - No reverse way » dit que la réponse ne revient pas [simu].
2. Le banc le montre : A a sa passerelle, B non ; tout le monde trouve l'aller, B ne trouve pas le chemin vers A ; le ping ne revient pas. Une route de retour sur B (par `default` ou par la route précise `192.168.1.0/24`) suffit [testé RB 3, 4, 6].
3. Le nœud **Internet** du simulateur ne route pas les plages privées vers leur destination (« private subnets not routed over internet ») et refuse une route `default` chez lui (« invalid default route on internet ») [simu ; RFC 1918].
4. Dans le vrai Internet, une machine en adresse privée sort grâce à la traduction d'adresses (NAT) de sa box ; **NetPractice ne simule pas de NAT** : le code ne contient aucune traduction d'adresse [simu, lu ; déduit]. Ce qui doit être joint depuis Internet a une adresse publique dans le simulateur [déduit].
5. Le routeur qui touche Internet doit savoir renvoyer vers les réseaux internes : c'est le chemin de retour vu côté routeur [déduit].

**Man pages** : RFC 1918 §3 ; `ip-route(8)`.

**Expériences**
1. `routage-b.sh` étapes 3, 4 et 6 : prédire avant chaque ping. [testé]
2. `ip -n B route get 192.168.1.10` avant et après la route de retour. [testé]

**Atelier interactif** : « L'aller-retour ». Deux machines et un routeur ; l'étudiant coche les routes ; une enveloppe part et revient, ou se perd, en montrant à quel saut. À défaut, l'expérience 1.

**Quiz**
1. *A joint B à l'aller mais pas au retour : quel message dans NetPractice ?* « No reverse way ».
2. *Le nœud Internet peut-il avoir une route `default` ?* **Non** (refusée par le simulateur).
3. *Une machine en `192.168.1.10` peut-elle être la destination d'un paquet qui traverse Internet dans le simulateur ?* **Non**.
4. *NetPractice simule-t-il le NAT ?* **Non**.

**Défi chrono** : « Ce réseau jouet marche à l'aller : trouve en 2 minutes la route qui manque pour le retour. » **Question du correcteur** : « Pourquoi le retour ne passe-t-il pas par le même chemin automatiquement ? »

**Ressources** : R5, R7, R10, R14 (auteur).

---

### Concept 10 : Méthode : lire un niveau et ses logs

Page la plus risquée pour la règle anti-corrigé : tout se fait sur un **réseau inventé par la page**, dessiné comme dans l'interface, jamais sur un niveau (§5.C).

**À comprendre**
1. Lire d'abord **les objectifs** (qui doit joindre qui), puis repérer les **champs grisés** : ils sont fixes et contraignent tout le reste [sujet ; déduit].
2. Partir des contraintes : un champ grisé fixe un réseau ; les autres interfaces du même lien doivent être dans ce réseau, sans réseau ni broadcast, sans doublon [simu ; déduit].
3. Puis les routes, machine par machine, à l'aller **et** au retour [simu].
4. Vérifier à la main avec `bc` (binaire, ET) avant de cliquer « Check again » [sujet].
5. Lire les logs dans l'ordre : « Forward way: A -> B » (quel objectif), « packet accepted » (le paquet est entré), « destination does not match any interface. pass through routing table » (pas dans ses réseaux, il cherche une route), « route match … », « send to gateway … through interface … », « destination IP reached » (vert) ; puis les messages rouges de 2.3 [simu].
6. Un « KO » n'indique que le **premier** problème trouvé : en corriger un peut en révéler un autre [simu : chaque fonction rend à la première erreur ; déduit].

**Man pages** : aucune ; R1 (captures des logs), 2.3.

**Expériences**
1. La page fournit un réseau jouet (3 machines, 1 routeur, 2 champs grisés) avec des logs **fabriqués** à partir des messages réels de 2.3 ; l'étudiant dit ce qui est faux. [déduit ; messages lus dans le code]
2. Reproduire le même réseau dans le banc (`routage-b.sh` modifié) et comparer `ip route get` saut par saut. [à écrire pour la page, à tester]

**Atelier interactif** : « Le traducteur de logs ». Une ligne de log cliquée affiche ce qu'elle signifie et la notion à revoir (lien vers le concept). À défaut, un tableau « message → cause → concept ».

**Quiz**
1. *« destination does not match any interface. pass through routing table » : erreur ?* **Non** : la machine cherche une route.
2. *« packet not for me » : que vérifier ?* Le next hop : est-ce l'adresse de l'interface du routeur de ce côté ?
3. *« invalid IP address » sur une interface dont l'adresse a l'air normale ?* Réseau ou broadcast avec ce masque, 127, ou > 223.
4. *Par quoi commencer ?* Les objectifs et les champs grisés.

**Défi chrono** : « Ce réseau jouet en 5 minutes, `bc` seulement. » (le format de la soutenance). **Question du correcteur** : « Explique chaque ligne de ce log. »

**Ressources** : R1, R2, 2.3.

---

## 5. Incertitudes et décisions

### 5.A Incertitudes factuelles

1. **Feuille de correction actuelle** : la seule copie publique (2025-01-30) décrit l'ancienne version (index.html, archive 1.4, « all of the levels in 15 minutes »). La fiche v6.3 peut avoir changé (README, `run.sh`). **À vérifier sur l'intra.**
2. **« 6 to 10 » et « 15 minutes »** : viennent de l'interface (copie publique) et de la fiche, pas du sujet v6.3. Si l'archive de l'intra diffère des copies publiques, ces chiffres peuvent changer. **À vérifier** en ouvrant l'archive téléchargée depuis la page du projet (l'auteur).
3. **Copie publique de l'interface = archive de l'intra ?** Quatre dépôts ont le même `sim.js`, mais aucun n'est l'intra. Hypothèse raisonnable, non prouvée [à vérifier].
4. **Le simulateur n'a pas été exécuté** : faire tourner `js/sim.js` (code téléchargé) sur l'hôte a été refusé par la politique de sécurité de la session. Toutes les lignes **[simu]** sont des **lectures** du code. Deux sont des déductions à confirmer en l'exécutant : `/31` et `/32` toujours refusés sur une interface ; destination de route avec bits d'hôte acceptée. Proposition : un petit script node qui charge `sim.js` et appelle `ip_to_int`, `mask_to_int`, `get_if_ip`, `ip_match_route` sur des valeurs jouets (sans ouvrir de niveau), lancé par l'auteur ou dans un conteneur sans réseau s'il l'autorise.
5. **Une seule route par machine dans les niveaux ?** Pas vérifié : il faudrait ouvrir les niveaux, ce que la règle interdit. La différence « première route » / « préfixe le plus long » n'a peut-être aucun effet pratique dans NetPractice ; la page la présente comme une **différence de règle**, pas comme une astuce de niveau.
6. **`ip_forward` dans un nouveau namespace** : il valait 1 au banc sans qu'on le règle (noyau de la VM Docker Desktop) ; sur un Linux ordinaire il vaut en général 0 [à vérifier]. Le script le fixe explicitement (0 sur les hosts, 1 sur le routeur), ce qui demande de remonter `/proc/sys` en écriture (SYS_ADMIN).
7. **Durées** : seul `ping -W1` attend (1 s par paquet perdu, deux pertes dans `routage-b.sh`). Une `verif` ne doit dépendre que du compte de paquets reçus, pas d'une durée.
8. **Man pages non installées dans l'image** (`--no-install-recommends`, image minimale) : les citations [man] renvoient aux pages jammy en ligne, même version qu'au banc ; rien n'est cité mot pour mot d'une man page dans cette carte.
9. **RFC** : citations relues dans le texte pour RFC 1918 (§3), RFC 1122 (§3.2.1.3) et RFC 3021 (résumé) ; RFC 791, 950, 4632, 5737 et 6890 citées pour leur objet seulement.
10. **Python `is_global` de `224.0.0.1`** vaut `True` au banc (Python 3.10.12) : comportement du module, non utilisé dans les pages.
11. **Rien de testé en amd64 ni sur macOS** : calculs et routage ne dépendent pas de l'architecture ; macOS n'a ni `ip` ni namespaces (les commandes RA, RB, SW ne s'y transposent pas). Les pages visent un poste Linux ou le banc.
12. **Date de la capture de la fiche** : non établie (pas d'EXIF lisible au banc) ; seul le commit (2025-01-30) date la copie.

### 5.B Décisions à prendre (l'auteur)

1. **Capacités du banc** (bloquant pour les pages 4, 7, 8, 9, 10). Le vérificateur lance aujourd'hui `docker run --rm [--platform] IMAGE bash --posix -c` (le brief parle aussi de `--init` : **absent du code** de `scripts/verifier-docs.ts` lu le 2026-11-08). Sans capacité, seuls les calculs se vérifient. Proposition, sans modifier le fichier :
   - ajouter `options?: string[]` au type `Banc`, et `...(b.options ?? [])` dans les **deux** appels `docker run` (version et `verif`) ;
   - entrée `netpractice: { image: 'horizon-docs-verif-netpractice:22.04', dockerfile: 'scripts/verifier-docs-netpractice.Dockerfile', options: ['--network', 'none', '--cap-add', 'NET_ADMIN', '--cap-add', 'SYS_ADMIN'] }` et `versions.netpractice = 'ip -V'` ;
   - `netpractice` à ajouter à `PROJETS_DOCS` (`src/partage/docs.ts`) dans la PR des pages.
   - Variante plus étroite : `NET_ADMIN` seul (niveau RA : une machine, routes et `ip route get`), au prix des démonstrations à plusieurs machines (switch, routeur, retour), qui passeraient en `verif: null`.
   - **Pour qui écrira les `verif`** : le vérificateur ne monte aucun volume ; chaque `verif` RB ou SW doit reconstruire sa topologie jouette dans la chaîne `-c` (une dizaine de commandes, 2 à 3 s, dans la limite de 20 s) : les scripts de l'Annexe A ne se réutilisent pas tels quels. Il concatène `stdout + stderr` : l'ordre entrelacé des sorties de l'Annexe ne sera pas reproduit, les `attendu` doivent viser des lignes indépendantes (ou la commande fait elle-même `2>&1`).
   - `--network none` rend aussi les sorties indépendantes du réseau Docker de l'hôte. Ces options ne donnent aucun accès à l'hôte au-delà du conteneur jetable, mais SYS_ADMIN est large : c'est un choix de l'auteur.
2. **`--init`** : à ajouter au vérificateur ou à retirer du brief, pour que les pages et le banc parlent des mêmes conditions.
3. **`ipcalc` dans les pages** : proposé comme **outil de vérification** après un calcul à la main (et `bc` comme seul outil de soutenance). Alternative plus stricte : n'utiliser que `bc` et l'arithmétique bash dans les pages, et `ipcalc` seulement dans les `verif`. Je recommande la première, avec un encadré « interdit en soutenance ».
4. **Défi chrono et question du correcteur** à la place du « défi modification en soutenance » (pas de code dans ce projet). À valider.
5. **Concept 10 `lire-un-niveau`** : garder (méthode sur réseau inventé, logs fabriqués) ou le fondre dans la Vue d'ensemble si l'auteur le juge trop proche d'un corrigé.
6. **Citer l'interface (R14) dans les pages ?** Je propose non : la citer seulement ici, pour l'auteur, parce que le même dépôt contient les niveaux. Les pages citent les messages de log comme « messages de l'interface ».

### 5.C Règle anti-corrigé

1. **Jamais** la configuration d'un niveau NetPractice : ni capture, ni adresse, ni masque, ni route, ni fichier `levelN.json`, ni « au niveau 7, il faut… ». Les calculs se montrent sur des réseaux jouets inventés (RFC 1918 et RFC 5737). Une page ne dit jamais quel niveau illustre quel concept.
2. **Les captures du sujet** contiennent des adresses de niveau et un login : on les décrit par leur structure (types de machines, champs, boutons, forme des logs), sans recopier une valeur, même si la carte peut citer le sujet.
3. **Sources de l'auteur** : je n'ai lu que `index.html`, `js/intro.js`, `js/show.js`, `js/sim.js` de l'interface publique, jamais `level*.js` ni `level*.html`. Les pages ne renvoient pas vers ces dépôts.
4. **Pas de calculateur fourni comme solution** : `ipcalc`, `sipcalc` et `ipaddress` vérifient un calcul déjà fait ; aucune page ne propose un script qui « trouve » une adresse ou une table de routage à partir d'un énoncé.
5. **Défis chrono** : énoncés jouets écrits pour la page ; jamais un niveau « reconstruit ».

### 5.D Errata et rulings de la branche `concepts-netpractice` (2026-11-08)

Relevés pendant l'écriture des dix pages (registre SDD et relectures). La carte au-dessus n'est pas réécrite : ce qui suit la corrige ou la complète.

**Errata de la carte**

1. **Message pour 127 : §2.3 contre concept 10.** §2.3 donne, pour une adresse en 127 sur une interface, « loopback address detected on outside interface » [simu] ; le concept 10 (quiz 3) range 127 sous « invalid IP address ». Les pages suivent §2.3 (`plages-privees-reservees`, `lire-un-niveau` : « premier octet 127 (message propre) »), étiqueté « d'après l'interface ». Non tranché en exécutant `sim.js` (§5.A.4) : à confirmer à la prochaine lecture du code ou exécution.
2. **Version d'`ipcalc`.** Le banc a le paquet `0.42-2` (dpkg), mais `ipcalc -v` affiche `0.5`. R11 et l'en-tête du banc disent « 0.42 » (version du paquet). Les en-têtes des pages disent « ipcalc 0.5 (paquet 0.42-2) », `lire-un-niveau.ts` compris (harmonisé en 82a0a2c). Rien de visible par l'étudiant.
3. **`--init`** (§5.B.2) : ajouté au vérificateur avec le banc NetPractice (`0ff0efd`), pour tous les projets. Le point est clos.
4. **Message du switch** : la carte (2.3 et concept 7) ne connaît que la fin, « … pass to all connections » ; les pages le citent en fragment.
5. **`exit 1` de `ping`** veut seulement dire « envoyé, aucune réponse » : il sort aussi quand le routeur relaie mais que la route de retour manque (Annexe A, RB étape 3). La cause se déduit du seul réglage changé, pas du code (relecture tâche 8).
6. **Défi de `passerelle-et-routage`** : celui de la carte (« écris la table de chaque host » d'un réseau à deux routeurs) a été remplacé, parce qu'une table complète d'une topologie est un corrigé (§5.C).
7. **`// only first route is explored.`** (cité en 2.3) est une ligne de code de l'interface, pas un message de log : les pages la paraphrasent (une chaîne de code exacte mène aux dépôts qui contiennent les niveaux).

**Rulings pris sur la branche**

1. **Capacités : `NET_ADMIN` seul** (variante étroite de §5.B.1) : `--network none --cap-add NET_ADMIN`. Une machine (interfaces dummy, bridge et veth dans le seul namespace du conteneur, `ip route add`, `ip route get`) est vérifiée ; les démonstrations à plusieurs machines (`ip netns`, `sysctl` dans un namespace : chemin de retour, relais d'un routeur, doublon d'adresse) sont en `verif: null` avec une `noteVerif` qui renvoie aux sorties de l'Annexe A (obtenues avec `SYS_ADMIN`). Pages concernées : `switch-et-routeur`, `internet-et-retour`. **`SYS_ADMIN` reste à décider par l'auteur** ; s'il l'accepte, ajouter `'--cap-add', 'SYS_ADMIN'` au banc et transformer ces `verif: null` en vraies `verif`.
2. **Type `Banc` du vérificateur** : `options?: string[]` ajouté (`scripts/verifier-docs.ts`), passé aux deux `docker run` (version et `verif`) par `enOptions`. Les autres projets n'en ont pas : leurs conditions ne changent pas (hors `--init`, point 3 ci-dessus).
3. **R14 non citée** dans les pages ni dans les commentaires des fichiers ; ses messages sont cités comme « messages de l'interface », toute règle lue dans son code est dite « d'après l'interface ».
4. **Outils de l'index** : six entrées de §3.1 sans rapport avec les niveaux (R5, R6, R7, R10 `ip-route`, R12, R13). Écartées : R14 (contient les niveaux), R2 (fiche de correction, pas un outil d'apprentissage), R11 `ipcalc` (point à valider ci-dessous).
5. **Exemple entier unique retiré** de `ipv4-et-binaire` (relecture tâche 3) ; **pas de tableau `/0` à `/32`** dans `masque-et-cidr` : la règle, pas la liste.

**À faire valider par l'auteur**

1. **`ipcalc` dans les pages** (§5.B.3) : présent comme outil de contrôle après le calcul à la main, avec l'encadré « interdit en soutenance, seul `bc` est toléré ».
2. **Défi chrono et question du correcteur** à la place du défi de modification (§5.B.4), sur toutes les pages.
3. **`lire-un-niveau` gardée** comme page à part (§5.B.5), sur un réseau inventé avec des logs fabriqués ; sa relecture stricte a été faite (relecture finale de la branche).
4. **R14 non citée** (§5.B.6).
5. **Règles [simu] non testées** : aucune n'a été exécutée (§5.A.4) ; les pages les étiquettent « d'après l'interface ». Les déductions `/31` et `/32` toujours refusés et destination de route avec bits d'hôte acceptée restent à confirmer.
6. **Lignes de log reconstruites** dans `lire-un-niveau` : préfixe `on <machine>:` devant `destination IP reached` et `packet accepted`, `Reverse way: … -> …` sur le modèle de `Forward way`, ligne du switch sans début ; l'encadré final de la page donne les statuts (testé / fabriqué / lu). Où « invalid IP address » apparaît dans un log n'est pas montré.
7. **Liste de contrôles mise bout à bout** : calcul de bloc (`x - x % taille`, page 4), un lien = un réseau (page 6), passerelle et première ligne (page 8), retour (page 9), ordre de lecture et dictionnaire message → notion (page 10). Les relectures n'y voient pas de recette (questions et causes multiples, aucune configuration corrigée d'un réseau entier), mais c'est le premier risque de la relecture finale.
8. **`packet accepted`** : la Vue d'ensemble dit « quand le paquet lui était destiné », `lire-un-niveau` l'emploie aussi sur un routeur passerelle (d'après la carte, « le paquet est entré ») : formulation harmonisée (`vue-ensemble.ts`, « il lui est destiné, ou elle est la passerelle choisie »), sans relecture de `sim.js`.
9. **Module `dummy`** du noyau de l'hôte Docker : requis par les `verif` d'interfaces ; à surveiller si le banc tourne sur un autre hôte.

---

## Annexe A : programmes du banc et sorties

Image `horizon-docs-verif-netpractice:22.04`. Les scripts sont dans un dossier monté en `/w`. Aucun n'ouvre de connexion hors du conteneur (`--network none` pour RA, RB, SW ; C ne lit pas `eth0`).

- `calc.sh` : `docker run --rm --init -v "$PWD":/w IMAGE bash --posix /w/calc.sh` (conditions actuelles des pages) ;
- `routage-a.sh` : `docker run --rm --init --network none --cap-add NET_ADMIN -v "$PWD":/w IMAGE bash --posix /w/routage-a.sh` ;
- `routage-b.sh`, `switch.sh` : `docker run --rm --init --network none --cap-add NET_ADMIN --cap-add SYS_ADMIN -v "$PWD":/w IMAGE bash --posix /w/<script>`.

Deux passages de `calc.sh` et de `routage-a.sh`, trois de `routage-b.sh` et de `switch.sh` : sorties identiques.

### `calc.sh` (C)

```sh
#!/bin/bash
# Calculs sur des réseaux jouets, sans aucune capacité. Lancé par : docker run --rm --init IMAGE bash --posix /w/calc.sh
echo "### versions"; uname -m; grep VERSION= /etc/os-release; ip -V; python3 --version; bash --version | head -1; dpkg -l ipcalc sipcalc bc | awk '/^ii/{print $2, $3}'
echo "### binaire avec bc"; echo 'obase=2; 77' | bc; echo 'obase=2; 192' | bc; echo 'ibase=2; 11000000' | bc; echo 'obase=2; 255; 254; 252; 248; 240; 224; 192; 128' | bc | tr '\n' ' '; echo
echo "### arithmetique bash"; echo "77 & 192 = $(( 77 & 192 ))"; echo "77 | 63 = $(( 77 | 63 ))"; echo "2^(32-26) - 2 = $(( (1 << (32-26)) - 2 ))"; echo "2^(32-24) = $(( 1 << 8 ))"; echo "256 - 192 = $(( 256 - 192 ))"
echo "### ipcalc 192.168.10.77/26"; ipcalc -n 192.168.10.77/26
echo "### ipcalc masque pointe"; ipcalc -n 192.168.10.77 255.255.255.192 | head -3
echo "### ipcalc masque non contigu"; ipcalc -n 192.168.10.77 255.255.0.255 2>&1 | head -3; echo "exit $?"
echo "### ipcalc /30 /31 /32"; for p in 30 31 32; do echo "-- /$p"; ipcalc -n -b 10.9.8.5/$p | grep -E 'Network|HostMin|HostMax|Broadcast|Hosts'; done
echo "### sipcalc"; sipcalc 172.16.5.200/20 | grep -E 'Network address|Network mask \(bits\)|Network mask  |Broadcast|Usable range|Addresses in network'
python3 - <<'PY'
import ipaddress as ip
print("### python ipaddress")
i = ip.ip_interface("192.168.10.77/26")
n = i.network
print("interface", i, "-> network", n, "netmask", n.netmask, "broadcast", n.broadcast_address)
h = list(n.hosts()); print("hosts", len(h), "first", h[0], "last", h[-1], "num_addresses", n.num_addresses)
print("### meme reseau ?")
for a, b in [("192.168.10.77/26", "192.168.10.100/26"), ("192.168.10.60/26", "192.168.10.70/26"), ("192.168.10.60/24", "192.168.10.70/24")]:
    x, y = ip.ip_interface(a), ip.ip_interface(b)
    print(a, b, "meme reseau" if x.network == y.network else "reseaux differents", x.network, y.network)
print("### chevauchement")
for a, b in [("10.20.0.0/25", "10.20.0.128/25"), ("10.20.0.0/24", "10.20.0.128/26"), ("10.20.0.64/26", "10.20.0.96/27")]:
    print(a, b, "chevauchent" if ip.ip_network(a).overlaps(ip.ip_network(b)) else "disjoints")
print("### adresse d'hote avec bits d'hote : refus en strict")
try:
    ip.ip_network("192.168.10.77/26")
except ValueError as e:
    print("ValueError:", e)
print(ip.ip_network("192.168.10.77/26", strict=False))
print("### decoupage 10.20.0.0/24 en /26 puis en /27")
print([str(s) for s in ip.ip_network("10.20.0.0/24").subnets(new_prefix=26)])
print([str(s) for s in ip.ip_network("10.20.0.0/24").subnets(new_prefix=27)][:3], "...")
print("### taille par prefixe : adresses, hotes utilisables")
for p in (24, 25, 26, 27, 28, 29, 30, 31, 32):
    n = ip.ip_network(f"10.0.0.0/{p}")
    print(f"/{p} {n.netmask} adresses={n.num_addresses} hosts()={len(list(n.hosts()))}")
print("### plages")
for a in ("10.1.2.3", "172.16.0.1", "172.31.255.254", "172.32.0.1", "192.168.255.1", "192.169.0.1", "127.0.0.1", "169.254.1.1", "100.64.0.1", "203.0.113.9", "8.8.8.8", "224.0.0.1", "0.0.0.0", "255.255.255.255"):
    x = ip.ip_address(a)
    print(f"{a:16} private={x.is_private!s:5} global={x.is_global!s:5} loopback={x.is_loopback!s:5} link_local={x.is_link_local!s:5} multicast={x.is_multicast!s:5} reserved={x.is_reserved}")
print("### 1918 explicitement")
r = [ip.ip_network(s) for s in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")]
for a in ("172.16.0.1", "172.31.255.254", "172.32.0.1", "100.64.0.1", "169.254.1.1"):
    print(a, "dans RFC 1918" if any(ip.ip_address(a) in n for n in r) else "hors RFC 1918")
print("### 172.16.0.0/12 en clair :", ip.ip_network("172.16.0.0/12").netmask, ip.ip_network("172.16.0.0/12")[0], "->", ip.ip_network("172.16.0.0/12")[-1])
print("### route par defaut")
d = ip.ip_network("0.0.0.0/0"); print(d, d.netmask, d.num_addresses, ip.ip_address("203.0.113.9") in d)
PY
echo "### route locale sans capacite"; ip route get 127.0.0.1 | head -1; ip route get 127.42.42.42 | head -1; ip route show table local | grep -E '^local 127' 
```

Sortie (C) :

```text
### versions
aarch64
VERSION="22.04.5 LTS (Jammy Jellyfish)"
ip utility, iproute2-5.15.0, libbpf 0.5.0
Python 3.10.12
GNU bash, version 5.1.16(1)-release (aarch64-unknown-linux-gnu)
bc 1.07.1-3build1
ipcalc 0.42-2
sipcalc 1.1.6-1
### binaire avec bc
1001101
11000000
192
11111111 11111110 11111100 11111000 11110000 11100000 11000000 10000000 
### arithmetique bash
77 & 192 = 64
77 | 63 = 127
2^(32-26) - 2 = 62
2^(32-24) = 256
256 - 192 = 64
### ipcalc 192.168.10.77/26
Address:   192.168.10.77        11000000.10101000.00001010.01 001101
Netmask:   255.255.255.192 = 26 11111111.11111111.11111111.11 000000
Wildcard:  0.0.0.63             00000000.00000000.00000000.00 111111
=>
Network:   192.168.10.64/26     11000000.10101000.00001010.01 000000
HostMin:   192.168.10.65        11000000.10101000.00001010.01 000001
HostMax:   192.168.10.126       11000000.10101000.00001010.01 111110
Broadcast: 192.168.10.127       11000000.10101000.00001010.01 111111
Hosts/Net: 62                    Class C, Private Internet

### ipcalc masque pointe
Address:   192.168.10.77        11000000.10101000.00001010.01 001101
Netmask:   255.255.255.192 = 26 11111111.11111111.11111111.11 000000
Wildcard:  0.0.0.63             00000000.00000000.00000000.00 111111
### ipcalc masque non contigu
INVALID NETMASK
INVALID MASK1:   255.255.0.255

exit 0
### ipcalc /30 /31 /32
-- /30
Network:   10.9.8.4/30          
HostMin:   10.9.8.5             
HostMax:   10.9.8.6             
Broadcast: 10.9.8.7             
Hosts/Net: 2                     Class A, Private Internet
-- /31
Network:   10.9.8.4/31          
HostMin:   10.9.8.4             
HostMax:   10.9.8.5             
Hosts/Net: 2                     Class A, Private Internet, PtP Link RFC 3021
-- /32
Hosts/Net: 1                     Class A, Private Internet
### sipcalc
Network address		- 172.16.0.0
Network mask (bits)	- 20
Broadcast address	- 172.16.15.255
Addresses in network	- 4096
Usable range		- 172.16.0.1 - 172.16.15.254
### python ipaddress
interface 192.168.10.77/26 -> network 192.168.10.64/26 netmask 255.255.255.192 broadcast 192.168.10.127
hosts 62 first 192.168.10.65 last 192.168.10.126 num_addresses 64
### meme reseau ?
192.168.10.77/26 192.168.10.100/26 meme reseau 192.168.10.64/26 192.168.10.64/26
192.168.10.60/26 192.168.10.70/26 reseaux differents 192.168.10.0/26 192.168.10.64/26
192.168.10.60/24 192.168.10.70/24 meme reseau 192.168.10.0/24 192.168.10.0/24
### chevauchement
10.20.0.0/25 10.20.0.128/25 disjoints
10.20.0.0/24 10.20.0.128/26 chevauchent
10.20.0.64/26 10.20.0.96/27 chevauchent
### adresse d'hote avec bits d'hote : refus en strict
ValueError: 192.168.10.77/26 has host bits set
192.168.10.64/26
### decoupage 10.20.0.0/24 en /26 puis en /27
['10.20.0.0/26', '10.20.0.64/26', '10.20.0.128/26', '10.20.0.192/26']
['10.20.0.0/27', '10.20.0.32/27', '10.20.0.64/27'] ...
### taille par prefixe : adresses, hotes utilisables
/24 255.255.255.0 adresses=256 hosts()=254
/25 255.255.255.128 adresses=128 hosts()=126
/26 255.255.255.192 adresses=64 hosts()=62
/27 255.255.255.224 adresses=32 hosts()=30
/28 255.255.255.240 adresses=16 hosts()=14
/29 255.255.255.248 adresses=8 hosts()=6
/30 255.255.255.252 adresses=4 hosts()=2
/31 255.255.255.254 adresses=2 hosts()=2
/32 255.255.255.255 adresses=1 hosts()=1
### plages
10.1.2.3         private=True  global=False loopback=False link_local=False multicast=False reserved=False
172.16.0.1       private=True  global=False loopback=False link_local=False multicast=False reserved=False
172.31.255.254   private=True  global=False loopback=False link_local=False multicast=False reserved=False
172.32.0.1       private=False global=True  loopback=False link_local=False multicast=False reserved=False
192.168.255.1    private=True  global=False loopback=False link_local=False multicast=False reserved=False
192.169.0.1      private=False global=True  loopback=False link_local=False multicast=False reserved=False
127.0.0.1        private=True  global=False loopback=True  link_local=False multicast=False reserved=False
169.254.1.1      private=True  global=False loopback=False link_local=True  multicast=False reserved=False
100.64.0.1       private=False global=False loopback=False link_local=False multicast=False reserved=False
203.0.113.9      private=True  global=False loopback=False link_local=False multicast=False reserved=False
8.8.8.8          private=False global=True  loopback=False link_local=False multicast=False reserved=False
224.0.0.1        private=False global=True  loopback=False link_local=False multicast=True  reserved=False
0.0.0.0          private=True  global=False loopback=False link_local=False multicast=False reserved=False
255.255.255.255  private=True  global=False loopback=False link_local=False multicast=False reserved=True
### 1918 explicitement
172.16.0.1 dans RFC 1918
172.31.255.254 dans RFC 1918
172.32.0.1 hors RFC 1918
100.64.0.1 hors RFC 1918
169.254.1.1 hors RFC 1918
### 172.16.0.0/12 en clair : 255.240.0.0 172.16.0.0 -> 172.31.255.255
### route par defaut
0.0.0.0/0 0.0.0.0 4294967296 True
### route locale sans capacite
local 127.0.0.1 dev lo src 127.0.0.1 uid 0 
local 127.42.42.42 dev lo src 127.0.0.1 uid 0 
local 127.0.0.0/8 dev lo proto kernel scope host src 127.0.0.1 
local 127.0.0.1 dev lo proto kernel scope host src 127.0.0.1 
```

### `routage-a.sh` (RA)

```sh
#!/bin/bash
# Niveau A : un seul namespace (celui du conteneur), interfaces dummy, routes à la main.
# docker run --rm --init --network none --cap-add NET_ADMIN IMAGE bash --posix /w/routage-a.sh
echo "### table vide au depart (--network none)"; ip -4 route; echo "(fin de table)"
ip link add d0 type dummy && ip link set d0 up && ip addr add 192.168.50.10/24 dev d0
echo "### apres ip addr add 192.168.50.10/24"; ip -4 -br addr show dev d0; ip -4 route
echo "### meme reseau : livre directement"; ip route get 192.168.50.77 | head -1
echo "### autre reseau, pas de route"; ip route get 203.0.113.5; echo "exit $?"
echo "### passerelle hors de tout reseau connecte"; ip route add default via 10.9.9.9; echo "exit $?"
echo "### passerelle dans le reseau connecte"; ip route add default via 192.168.50.1 && ip -4 route; ip route get 203.0.113.5 | head -1
echo "### prefixe le plus long, ajoute APRES la route par defaut"; ip route add 198.51.100.0/24 via 192.168.50.254; ip route get 198.51.100.7 | head -1; ip route get 203.0.113.5 | head -1
echo "### deux routes vers des prefixes imbriques, ordre d'ajout inverse"; ip route add 198.51.100.128/25 via 192.168.50.253; ip route get 198.51.100.200 | head -1; ip route get 198.51.100.7 | head -1
echo "### destination ecrite avec des bits d'hote"; ip route add 198.51.100.77/24 via 192.168.50.254; echo "exit $?"
echo "### masque pointe dans ip route"; ip route add 10.70.0.0/255.255.0.0 via 192.168.50.1; echo "exit $?"; ip -4 route | grep 10.70
echo "### adresse de reseau / de broadcast / /31 / /32 sur une interface : Linux accepte"
ip link add d1 type dummy && ip link set d1 up
ip addr add 10.60.0.0/24 dev d1; echo "10.60.0.0/24 exit $?"; ip addr add 10.61.0.255/24 dev d1; echo "10.61.0.255/24 exit $?"; ip addr add 10.62.0.0/31 dev d1; echo "10.62.0.0/31 exit $?"; ip addr add 10.63.0.1/32 dev d1; echo "10.63.0.1/32 exit $?"; ip -4 -br addr show dev d1
echo "### 127.0.0.0/8 est local en entier"; ip route get 127.200.1.1 | head -1
echo "### deux interfaces sur le meme reseau"; ip link add d2 type dummy && ip link set d2 up && ip addr add 192.168.50.20/24 dev d2; ip -4 route | grep '^192.168.50.0'; ip route get 192.168.50.77 | head -1
```

Sortie (RA) :

```text
### table vide au depart (--network none)
(fin de table)
### apres ip addr add 192.168.50.10/24
d0               UNKNOWN        192.168.50.10/24 
192.168.50.0/24 dev d0 proto kernel scope link src 192.168.50.10 
### meme reseau : livre directement
192.168.50.77 dev d0 src 192.168.50.10 uid 0 
### autre reseau, pas de route
RTNETLINK answers: Network is unreachable
exit 2
### passerelle hors de tout reseau connecte
Error: Nexthop has invalid gateway.
exit 2
### passerelle dans le reseau connecte
default via 192.168.50.1 dev d0 
192.168.50.0/24 dev d0 proto kernel scope link src 192.168.50.10 
203.0.113.5 via 192.168.50.1 dev d0 src 192.168.50.10 uid 0 
### prefixe le plus long, ajoute APRES la route par defaut
198.51.100.7 via 192.168.50.254 dev d0 src 192.168.50.10 uid 0 
203.0.113.5 via 192.168.50.1 dev d0 src 192.168.50.10 uid 0 
### deux routes vers des prefixes imbriques, ordre d'ajout inverse
198.51.100.200 via 192.168.50.253 dev d0 src 192.168.50.10 uid 0 
198.51.100.7 via 192.168.50.254 dev d0 src 192.168.50.10 uid 0 
### destination ecrite avec des bits d'hote
Error: Invalid prefix for given prefix length.
exit 2
### masque pointe dans ip route
exit 0
10.70.0.0/16 via 192.168.50.1 dev d0 
### adresse de reseau / de broadcast / /31 / /32 sur une interface : Linux accepte
10.60.0.0/24 exit 0
10.61.0.255/24 exit 0
10.62.0.0/31 exit 0
10.63.0.1/32 exit 0
d1               UNKNOWN        10.60.0.0/24 10.61.0.255/24 10.62.0.0/31 10.63.0.1/32 
### 127.0.0.0/8 est local en entier
local 127.200.1.1 dev lo src 127.0.0.1 uid 0 
### deux interfaces sur le meme reseau
192.168.50.0/24 dev d0 proto kernel scope link src 192.168.50.10 
192.168.50.0/24 dev d2 proto kernel scope link src 192.168.50.20 
192.168.50.77 dev d0 src 192.168.50.10 uid 0 
```

### `routage-b.sh` (RB)

```sh
#!/bin/bash
# Niveau B : plusieurs namespaces = plusieurs machines. A (LAN1) -- R (routeur) -- B (LAN2).
# docker run --rm --init --network none --cap-add NET_ADMIN --cap-add SYS_ADMIN IMAGE bash --posix /w/routage-b.sh
mount -o remount,rw /proc/sys  # /proc/sys est en lecture seule dans un conteneur, même avec SYS_ADMIN
for n in A R B; do ip netns add $n; ip -n $n link set lo up; done
# ip_forward d'un nouveau namespace dépend du noyau de l'hôte : on le fixe. Hôtes à 0, routeur à 1.
ip netns exec A sysctl -qw net.ipv4.ip_forward=0; ip netns exec B sysctl -qw net.ipv4.ip_forward=0; ip netns exec R sysctl -qw net.ipv4.ip_forward=1
ip link add a0 netns A type veth peer name r1 netns R
ip link add b0 netns B type veth peer name r2 netns R
ip -n A addr add 192.168.1.10/24 dev a0; ip -n A link set a0 up
ip -n R addr add 192.168.1.1/24 dev r1;  ip -n R link set r1 up
ip -n R addr add 172.16.2.1/24 dev r2;   ip -n R link set r2 up
ip -n B addr add 172.16.2.20/24 dev b0;  ip -n B link set b0 up
p() { ip netns exec "$1" ping -n -c1 -W1 "$2" >/tmp/p 2>&1; echo "ping $1 -> $2 : exit $? : $(grep -oE '[0-9]+ received|Network is unreachable|Destination Host Unreachable' /tmp/p | head -1)"; }
echo "### ip_forward"; for n in A R B; do printf "%s=%s " $n $(ip netns exec $n cat /proc/sys/net/ipv4/ip_forward); done; echo
echo "### tables"; for n in A R B; do echo "-- $n"; ip -n $n -4 route; done
echo "### 1. A vers son voisin R (meme reseau)"; p A 192.168.1.1
echo "### 2. A vers B sans passerelle"; ip -n A route get 172.16.2.20 2>&1; p A 172.16.2.20
echo "### 3. A a une passerelle, B n'a pas de route de retour"; ip -n A route add default via 192.168.1.1
ip -n A route get 172.16.2.20 | head -1; ip -n R route get 172.16.2.20 | head -1; ip -n B route get 192.168.1.10 2>&1; p A 172.16.2.20
echo "### 4. B a sa route de retour"; ip -n B route add default via 172.16.2.1; ip -n B route get 192.168.1.10 | head -1; p A 172.16.2.20; p B 192.168.1.10
echo "### 5. ip_forward a 0 dans R"; ip netns exec R sysctl -qw net.ipv4.ip_forward=0; p A 172.16.2.20; ip netns exec R sysctl -qw net.ipv4.ip_forward=1
echo "### 6. route de retour plus precise au lieu du default"; ip -n B route del default; ip -n B route add 192.168.1.0/24 via 172.16.2.1; p A 172.16.2.20
echo "### 7. masque trop petit sur A : la passerelle sort du reseau de A"; ip -n A addr flush dev a0; ip -n A addr add 192.168.1.10/30 dev a0; ip -n A -4 route; ip -n A route add default via 192.168.1.1; echo "exit $?"; p A 172.16.2.20
echo "### 8. masques differents des deux cotes d'un lien"; ip -n A addr flush dev a0; ip -n A addr add 192.168.1.10/16 dev a0; ip -n A route add default via 192.168.1.1; ip -n A -4 route; p A 192.168.1.1; ip -n A route get 192.168.7.7 | head -1
```

Sortie (RB) :

```text
### ip_forward
A=0 R=1 B=0 
### tables
-- A
192.168.1.0/24 dev a0 proto kernel scope link src 192.168.1.10 
-- R
172.16.2.0/24 dev r2 proto kernel scope link src 172.16.2.1 
192.168.1.0/24 dev r1 proto kernel scope link src 192.168.1.1 
-- B
172.16.2.0/24 dev b0 proto kernel scope link src 172.16.2.20 
### 1. A vers son voisin R (meme reseau)
ping A -> 192.168.1.1 : exit 0 : 1 received
### 2. A vers B sans passerelle
RTNETLINK answers: Network is unreachable
ping A -> 172.16.2.20 : exit 2 : Network is unreachable
### 3. A a une passerelle, B n'a pas de route de retour
172.16.2.20 via 192.168.1.1 dev a0 src 192.168.1.10 uid 0 
172.16.2.20 dev r2 src 172.16.2.1 uid 0 
RTNETLINK answers: Network is unreachable
ping A -> 172.16.2.20 : exit 1 : 0 received
### 4. B a sa route de retour
192.168.1.10 via 172.16.2.1 dev b0 src 172.16.2.20 uid 0 
ping A -> 172.16.2.20 : exit 0 : 1 received
ping B -> 192.168.1.10 : exit 0 : 1 received
### 5. ip_forward a 0 dans R
ping A -> 172.16.2.20 : exit 1 : 0 received
### 6. route de retour plus precise au lieu du default
ping A -> 172.16.2.20 : exit 0 : 1 received
### 7. masque trop petit sur A : la passerelle sort du reseau de A
192.168.1.8/30 dev a0 proto kernel scope link src 192.168.1.10 
Error: Nexthop has invalid gateway.
exit 2
ping A -> 172.16.2.20 : exit 2 : Network is unreachable
### 8. masques differents des deux cotes d'un lien
default via 192.168.1.1 dev a0 
192.168.0.0/16 dev a0 proto kernel scope link src 192.168.1.10 
ping A -> 192.168.1.1 : exit 0 : 1 received
192.168.7.7 dev a0 src 192.168.1.10 uid 0 
```

### `switch.sh` (SW)

```sh
#!/bin/bash
# Un switch (bridge Linux dans son propre namespace S) et quatre machines branchées dessus.
# docker run --rm --init --network none --cap-add NET_ADMIN --cap-add SYS_ADMIN IMAGE bash --posix /w/switch.sh
ip netns add S; ip -n S link add br0 type bridge; ip -n S link set br0 up
for i in 1 2 3 4; do ip netns add H$i; ip -n H$i link set lo up; ip link add e0 netns H$i type veth peer name p$i netns S; ip -n S link set p$i master br0; ip -n S link set p$i up; ip -n H$i link set e0 up; done
ip -n H1 addr add 192.168.3.11/24 dev e0; ip -n H2 addr add 192.168.3.12/24 dev e0; ip -n H3 addr add 10.4.4.13/24 dev e0
p() { ip netns exec "$1" ping -n -c1 -W1 "$2" >/tmp/p 2>&1; echo "ping $1 -> $2 : exit $? : $(grep -oE '[0-9]+ received|Network is unreachable' /tmp/p | head -1)"; }
echo "### le switch n'a aucune adresse IP"; ip -n S -4 addr show; echo "(rien)"; ip -n S -br link show master br0 | awk '{sub(/@.*/,"",$1); print $1}' | tr '\n' ' '; echo
echo "### H1 et H2 : meme reseau, meme switch"; p H1 192.168.3.12
echo "### H1 et H3 : meme switch, reseaux differents"; ip -n H1 route get 10.4.4.13 2>&1; p H1 10.4.4.13
echo "### H4 prend la meme adresse que H2"; ip -n H4 addr add 192.168.3.12/24 dev e0
ip netns exec H1 arping -c 2 -w 3 -I e0 192.168.3.12 | grep -oiE 'from 192.168.3.12 \[[0-9a-f:]+\]' | sort -u | wc -l | sed 's/$/ adresses MAC differentes repondent pour 192.168.3.12/'
ip netns exec H4 arping -D -c 2 -w 3 -I e0 192.168.3.12 >/dev/null; echo "arping -D (detection de doublon) depuis H4 : exit $? (1 = adresse deja prise)"
```

Sortie (SW) :

```text
### le switch n'a aucune adresse IP
(rien)
p1 p2 p3 p4 
### H1 et H2 : meme reseau, meme switch
ping H1 -> 192.168.3.12 : exit 0 : 1 received
### H1 et H3 : meme switch, reseaux differents
RTNETLINK answers: Network is unreachable
ping H1 -> 10.4.4.13 : exit 2 : Network is unreachable
### H4 prend la meme adresse que H2
2 adresses MAC differentes repondent pour 192.168.3.12
arping -D (detection de doublon) depuis H4 : exit 1 (1 = adresse deja prise)
```

