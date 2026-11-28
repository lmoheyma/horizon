# Inception : carte pédagogique (matière pour Horizon)

> Règle de cette carte : on explique les mécanismes (image, conteneur, couches, PID 1, `CMD`/`ENTRYPOINT`, compose, réseaux, volumes, TLS, FastCGI, serveur de base de données, variables d'environnement et secrets) et on les fait manipuler sur des **jouets sans rapport avec la pile du sujet** : un conteneur `alpine` qui affiche un texte, le `httpd` de BusyBox, `python3 -m http.server`, un `openssl s_server`, une config NGINX qui sert une phrase en HTTP sur un port jouet, un pool PHP-FPM jouet sur le port 9123 qui exécute un `echo`. On ne donne **jamais** un Dockerfile, un `docker-compose.yml`, un `nginx.conf`, un pool `www.conf`, un script d'initialisation de MariaDB, un `wp-config.php` ou une commande `wp` du projet, même partiels ou « simplifiés », ni une suite de commandes qui, mise bout à bout entre pages, monte la pile. La configuration TLS de NGINX, la création de la base et de ses utilisateurs, l'installation de WordPress et le placement des volumes dans `/home/login/data` restent des **questions**. Voir §5.C « Règle anti-corrigé ».
>
> Légende des niveaux de preuve :
> - **[sujet]** : lu dans le PDF du sujet **v5.3** fourni par l'auteur (version de l'intra, 17 pages, md5 `4599e8fd96c1cd9bd9ef4e85c97b709a`, créé le 2026-05-06, `pdftotext -layout`). Une copie publique **v5.4** existe (créée le 2026-08-11) ; un seul paragraphe change (1.1).
> - **[fiche]** : lu dans la copie publique de la feuille de correction (dépôt `wormav/42_eval`, `Cursus/Inception/index.html`, transcription **sans capture ni date**, ajoutée le 2025-01-30 ; voir 2.1).
> - **[man]** : lu dans une man page ou l'aide d'un programme du banc (versions ci-dessous), ou dans une documentation officielle (Docker, NGINX, PHP, MariaDB, OpenSSL ; liens en §3).
> - **[testé]** : exécuté par moi dans le banc décrit ci-dessous, dans les conditions des pages (`docker run --rm --init --network none IMAGE bash --posix -c '…'`, sans socket Docker, sans privilège ni capacité ajoutée). Sorties rangées par numéro (`B10`…) en Annexe A.
> - **[hôte]** : exécuté par moi **sur l'hôte**, avec le démon de Docker Desktop (versions ci-dessous), parce que la démonstration exige un démon Docker. Ces expériences sont `verif: null` dans les pages ; sorties rangées par numéro (`H10`…) en Annexe A.
> - **[déduit]** : mon raisonnement, pas de source directe.
> - **[à vérifier]** : non confirmé (en particulier : tout ce qui dépend d'une VM Linux avec Docker Engine, que je n'ai pas).
>
> Recherche faite le 2026-11-13.
>
> **Banc de test** : image `horizon-docs-verif-inception:12`, construite par `scripts/verifier-docs-inception.Dockerfile` à partir de `debian:12.15` (Debian **12.15** « bookworm »), **native arm64** (aarch64) sur un Mac à puce Apple. Construite par un premier agent le 2026-11-12, relue et **gardée telle quelle** (contrôles B00 et B01).
> - **Pourquoi Debian 12** : le sujet impose « the penultimate stable version of Alpine or Debian » [sujet]. Debian 13 « trixie » est la stable depuis 2025-08-09 ; l'avant-dernière est donc 12 « bookworm », et le restera jusqu'à la sortie de Debian 14 [déduit ; R20]. Les paquets du banc (nginx, php8.2-fpm, mariadb-server) sont ceux qu'un étudiant obtient avec `apt-get install` dans `debian:12`. Je n'ai pas fait de banc Alpine (§5.A.3).
> - **Ce que le banc peut faire** : tout ce qui se vérifie **sans démon Docker** : `openssl` (certificat jouet, `s_server`/`s_client` sur le loopback), `nginx -t` et une config jouet servie sur 127.0.0.1, `php-fpm8.2 -t` et un pool jouet interrogé en FastCGI par `cgi-fcgi`, `mariadbd` démarré dans le conteneur et interrogé par le client `mariadb`, `docker compose config` (lecture d'un compose jouet par le plugin Compose, **sans démon**), `hadolint` (lecture d'un Dockerfile jouet).
> - **Ce qu'il ne peut pas faire** : rien qui demande un démon Docker (construire une image, lancer un conteneur, créer un réseau ou un volume). Le banc ne monte **jamais** le socket Docker de l'hôte et ne demande ni `--privileged` ni `SYS_ADMIN`. Ces démonstrations sont faites **sur l'hôte** (étiquette [hôte]), sorties citées, `verif: null` dans les pages.
> - **Hôte** : macOS 26.3.1, Docker Desktop **4.62.0** (Engine **29.2.1**, Compose **v5.0.2**, VM Linux `linuxkit` arm64). Docker Desktop n'est **pas** une VM Debian avec Docker Engine comme celle que demande le sujet : chemins des volumes, `network_mode: host`, accès aux ports depuis l'hôte diffèrent (§5.A.1). Tout ce qui en dépend est marqué [à vérifier sur une VM].
> - **Rappel du sujet** : « This project needs to be done on a Virtual Machine. » [sujet]. Les pages supposent une VM Linux avec Docker Engine et le plugin Compose ; le banc et l'hôte servent à vérifier les mécanismes, pas à reproduire la VM.

---

## 1. Sujet

### 1.0 Version de l'intra : 5.3 (PDF fourni par l'auteur) [sujet]

Le PDF fait 17 pages. Titre « Inception », résumé « This document is a System Administration related exercise. », « Version: 5.3 ». Créé le 2026-05-06 (métadonnées, `pdfTeX-1.40.28`).

| Chapitre | Titre | Page |
|---|---|---|
| I | Preamble | 2 |
| II | Introduction | 3 |
| III | General guidelines | 4 |
| IV | AI Instructions | 5 |
| V | Mandatory part | 7 |
| VI | Readme Requirements | 12 |
| VII | Prerequisites for validation | 14 |
| VIII | Bonus part | 15 |
| IX | Submission and peer-evaluation | 16 |

Le préambule est une image (aucun texte extrait) ; la copie publique v5.4 le transcrit « ONE CONTAINER IS NOT ENOUGH / WE NEED TO GO DEEPER » [non vérifié sur l'image de la v5.3].

**Ce qui change par rapport aux projets précédents (à dire en tête de la Vue d'ensemble)** [sujet] :
- **Ni code C ni C++ à rendre** : une infrastructure de services décrite par des fichiers de configuration (`Makefile`, `docker-compose.yml`, un Dockerfile par service, des fichiers de config et des scripts dans `srcs/`).
- **Tout se fait dans une machine virtuelle** : « This project needs to be done on a Virtual Machine. » ; « The whole project has to be done in a virtual machine. »
- **Pas de Norme, pas de fonctions autorisées** : les contraintes portent sur des outils et des pratiques (images de base, `latest`, mots de passe, réseau, volumes, PID 1).
- **Trois fichiers de documentation obligatoires** : `README.md` (avec quatre comparaisons imposées), `USER_DOC.md`, `DEV_DOC.md` (chapitres VI et VII).
- **Les credentials dans le dépôt font échouer le projet** : « Any credentials, API keys, or passwords found in your Git repository (outside of properly configured secrets) will result in project failure. »

### 1.1 Copies publiques, version 5.4 et historique

- **v5.4 publique** : PDF copié dans le dépôt public `Hackeemlunar/42projects` (`rank5/inception/inception.pdf`, créé le 2026-08-11, 17 pages ; je n'ai lu que le PDF du sujet, pas les fichiers de l'étudiant). `diff` de `pdftotext -layout` contre la v5.3 de l'auteur : **un seul changement de fond**, la puce sur les volumes [lu] :
  - v5.3 : « Both named volumes must store their data inside /home/login/data on the host machine. Replace "login" with your learner's username. »
  - v5.4 : « These named volumes must be configured so that their data ends up in /home/login/data on the host machine. They remain Docker named volumes, not bind mounts. Replace "login" with your learner's username. »
  - Le reste : « behavior » → « behaviour », « timeframe » → « time frame », espaces. La transcription Markdown du même dépôt écrit aussi `dockerignore` sans point dans `mariadb/` (le PDF v5.4 garde `.dockerignore`).
  - Lecture [déduit] : la v5.4 précise une **tension** de la v5.3 (des volumes nommés, « Bind mounts are not allowed », mais des données dans un dossier précis de l'hôte) sans changer l'exigence. L'auteur doit vérifier quelle version l'intra sert aujourd'hui (§5.A.2, §5.B.2).
- Autres copies publiques v5.3 relues par extraits (`M-elhouary/Inception`, `inception-subject.md`, commit du 2026-09-10 ; `Aryalexa/42_inception`, `docs/proj-requirements.md`, 2026-07-13) : mêmes phrases que le PDF de l'auteur sur les points cherchés (avant-dernière stable, bind mounts, `tail -f`, `latest`, secrets, README) [lu].
- Je n'ai pas reconstitué l'historique antérieur (versions 3.x et 4.x) : la v5.3 est la référence. La fiche publique (2.1) ne parle ni de secrets, ni du README, ni de `USER_DOC.md`/`DEV_DOC.md` : elle est **antérieure** à la v5.3 sur ces points [fiche ; déduit].

### 1.2 Partie obligatoire (v5.3) [sujet]

**Cadre** (chapitre III, mot pour mot) :
- « This project needs to be done on a Virtual Machine. »
- « All the files required for the configuration of your project must be placed in a srcs folder. »
- « A Makefile is also required and must be located at the root of your directory. It must set up your entire application (i.e., it has to build the Docker images using docker-compose.yml). »

**Règles générales** (chapitre V, mot pour mot) :
- « This project consists of having you set up a small infrastructure composed of different services under specific rules. The whole project has to be done in a virtual machine. You have to use docker compose. »
- « Each Docker image must have the same name as its corresponding service. »
- « Each service has to run in a dedicated container. »
- « For performance reasons, the containers must be built either from the penultimate stable version of Alpine or Debian. The choice is yours. »
- « You also have to write your own Dockerfiles, one per service. The Dockerfiles must be called in your docker-compose.yml by your Makefile. »
- « This means you have to build the Docker images of your project yourself. It is then forbidden to pull ready-made Docker images, as well as using services such as DockerHub (Alpine/Debian being excluded from this rule). »

**Ce qu'il faut mettre en place** (liste exacte) :
- « A Docker container that contains NGINX with TLSv1.2 or TLSv1.3 only. »
- « A Docker container that contains WordPress + php-fpm (it must be installed and configured) only, without nginx. »
- « A Docker container that contains MariaDB only, without nginx. »
- « A volume that contains your WordPress database. »
- « A second volume that contains your WordPress website files. »
- « You must use Docker named volumes for these two persistent storages. Bind mounts are not allowed for these volumes. »
- « Both named volumes must store their data inside /home/login/data on the host machine. Replace "login" with your learner's username. » (v5.4 : voir 1.1)
- « A docker-network that establishes the connection between your containers. »
- « Your containers have to restart in case of a crash. »

**Encadrés** (mot pour mot) :
- Info : « A Docker container is not a virtual machine. Thus, it is not recommended to use any hacky patches based on 'tail -f' and similar methods when trying to run it. Read about how daemons work and whether it's a good idea to use them or not. »
- Attention : « Of course, using network: host or --link or links: is forbidden. The network line must be present in your docker-compose.yml file. Your containers must not be started with a command running an infinite loop. Thus, this also applies to any command used as entrypoint, or used in entrypoint scripts. The following are a few prohibited hacky patches: tail -f, bash, sleep infinity, while true. »
- Info : « Read about PID 1 and the best practices for writing Dockerfiles. »
- Info : « Your volumes will be available in the /home/login/data folder of the host machine using Docker. Of course, you have to replace the login with yours. »

**WordPress** : « In your WordPress database, there must be two users, one of them being the administrator. The administrator's username can't contain admin/Admin or administrator/Administrator (e.g., admin, administrator, Administrator, admin-123, and so forth). »

**Nom de domaine** : « To make things simpler, you have to configure your domain name so it points to your local IP address. This domain name must be login.42.fr. Again, you have to use your own login. For example, if your login is wil, wil.42.fr will redirect to the IP address pointing to wil's website. »

**Encadré « Attention » (secrets et entrée)** (mot pour mot) :
- « The latest tag is prohibited. »
- « No password must be present in your Dockerfiles. »
- « It is mandatory to use environment variables. »
- « Also, it is mandatory to use a .env file to store environment variables. It is strongly recommended that you use Docker secrets to store any confidential information. Any credentials, API keys, or passwords found in your Git repository (outside of properly configured secrets) will result in project failure. »
- « Your NGINX container must be the only entrypoint into your infrastructure via the port 443 only, using the TLSv1.2 or TLSv1.3 protocol. »

**Schéma** (« Here is an example diagram of the expected result », page 9, décrit car c'est une image) : un cadre « Computer HOST » contient un cadre « Docker network » avec trois conteneurs, « Container DB », « Container WordPress+PHP », « Container NGINX ». Liens réseau : DB ↔ WordPress sur **3306**, WordPress ↔ NGINX sur **9000**, NGINX ↔ « WWW » sur **443** (seul lien qui sort du cadre de l'hôte). Deux volumes hors du réseau, dans l'hôte : « DB » relié au conteneur DB, « WordPress » relié au conteneur WordPress **et au conteneur NGINX**. Légende : « Image docker », « Volume », « Link network », « Port ».

**Arborescence** (exemple du sujet, résumée) : à la racine `Makefile`, `secrets/` (`credentials.txt`, `db_password.txt`, `db_root_password.txt`), `srcs/` ; dans `srcs/` : `docker-compose.yml`, `.env`, `requirements/` ; dans `requirements/` : `bonus/`, `mariadb/`, `nginx/`, `tools/`, `wordpress/` ; dans chaque service : `conf/`, `Dockerfile`, `.dockerignore`, `tools/`. Puis `cat srcs/.env` : `DOMAIN_NAME=wil.42.fr`, `# MYSQL SETUP`, `MYSQL_USER=XXXXXXXXXXXX`, `[...]`.
- Encadré après l'arborescence : « For obvious security reasons, any credentials, API keys, passwords, etc., must be saved locally in various ways/files and ignored by git. Publicly stored credentials will lead you directly to a failure of the project. »
- Encadré : « You can store your variables (as a domain name) in an environment variable file like .env »

**Ce que le sujet ne dit pas** (important pour ne rien lui attribuer) [sujet ; relu en entier] :
- **Aucune version précise** : ni numéro d'Alpine ou de Debian (« penultimate stable », qui bouge avec le temps, §2.3), ni version de NGINX, PHP, MariaDB ou WordPress.
- **Rien sur la forme de l'ENTRYPOINT ou du CMD** (exec ou shell), ni sur un script d'entrée : seulement les interdits (`tail -f`, `bash`, `sleep infinity`, `while true`, boucle infinie).
- **Rien sur la politique de redémarrage précise** : « restart in case of a crash » n'impose ni `always`, ni `unless-stopped`, ni `on-failure` [déduit].
- **Rien sur les ports internes** : 3306 et 9000 n'apparaissent que dans le **schéma** (« example diagram »), pas dans le texte [sujet].
- **Rien sur le port 80** dans le sujet : « via the port 443 only ». C'est la fiche qui fait essayer `http://` (2.1).
- **Rien sur la façon d'installer WordPress** (archive, outil en ligne de commande) ni sur la création de la base : « it must be installed and configured ».
- **Rien sur les noms des volumes ni du réseau**, ni sur le nom du projet compose.
- **Pas de liste de commandes interdites hors des encadrés** : les quatre « hacky patches » sont des exemples (« a few prohibited hacky patches »).
- L'arborescence montre `srcs/.env` et `secrets/*.txt` **dans** le dépôt (`ls -alR`) alors que le texte exige que les credentials soient « ignored by git » : l'exemple est un état du poste, pas du dépôt [déduit ; tension relevée en 2.3].

### 1.3 README, USER_DOC, DEV_DOC (chapitres VI et VII) [sujet]

- **VI « Readme Requirements »** : `README.md` à la racine ; première ligne en italique « This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]]. » ; sections « Description », « Instructions », « Resources » (avec l'usage de l'IA). Ajout propre à Inception : « A Project description section must also explain the use of Docker and the sources included in the project. It must indicate the main design choices, as well as a comparison between: Virtual Machines vs Docker ; Secrets vs Environment Variables ; Docker Network vs Host Network ; Docker Volumes vs Bind Mounts ». Encadré : « Your README must be written in English. »
- **VII « Prerequisites for validation »** : à la racine, en Markdown :
  - `USER_DOC.md` : « Understand what services are provided by the stack. », « Start and stop the project. », « Access the website and the administration panel. », « Locate and manage credentials. », « Check that the services are running correctly. » ;
  - `DEV_DOC.md` : « Set up the environment from scratch (prerequisites, configuration files, secrets). », « Build and launch the project using the Makefile and Docker Compose. », « Use relevant commands to manage the containers and volumes. », « Identify where the project data is stored and how it persists. »
- Le titre « Prerequisites for validation » laisse entendre que leur absence bloque la validation ; la fiche publique, plus ancienne, n'en parle pas [déduit ; fiche ; §5.A.4].
- **Couverture par les pages** (pour que chaque comparaison imposée ait sa page) : VM vs Docker → concept 2 ; Secrets vs Environment Variables → concept 10 ; Docker Network vs Host Network → concept 5 ; Docker Volumes vs Bind Mounts → concept 6 [déduit].

### 1.4 Bonus (chapitre VIII) [sujet]

« For this project, the bonus part is intended to be simple. » ; « A Dockerfile must be written for each additional service. Thus, each service will run inside its own container and will have, if necessary, its dedicated volume. » Liste exacte :
- « Set up redis cache for your WordPress website in order to properly manage the cache. »
- « Set up a FTP server container pointing to the volume of your WordPress website. »
- « Create a simple static website in the language of your choice except PHP (yes, PHP is excluded). For example, a showcase site or a site for presenting your resume. »
- « Set up Adminer. »
- « Set up a service of your choice that you think is useful. During the defense, you will have to justify your choice. »

Encadrés : « To complete the bonus part, you have the possibility to set up extra services. In this case, you may open more ports to suit your needs. » ; « The bonus part will only be assessed if the mandatory part is completed perfectly. Perfect means the mandatory part has been fully completed and functions without any malfunctions. If you have not passed ALL the mandatory requirements, your bonus part will not be evaluated at all. »

Le bonus n'a pas de page propre (§4, §5.B.1) : la Vue d'ensemble le présente, et chaque service bonus réutilise les notions des concepts 2 à 10 (un Dockerfile, un service compose, un volume, un port).

### 1.5 Chapitres IV et IX [sujet]

- **IV « AI Instructions »** : même texte que les autres projets du tronc commun (« Only use AI-generated content that you fully understand and can take responsibility for », exemples de bonne et mauvaise pratique, dont « I can't explain how it handles pipes »). Rien de propre à Inception.
- **IX « Submission and peer-evaluation »** : « Only the work inside your repository will be evaluated during the defense. » ; paragraphe sur la modification en soutenance, même texte que les autres projets (« a minor behavior change, a few lines of code to write or rewrite, or an easy-to-add feature », « feasible within a few minutes », « if it is mentioned in the evaluation guidelines »). La fiche publique n'en parle pas (2.1).

---

## 2. Cas limites et questions de soutenance

### 2.1 Feuille de correction (scale)

Copie publique : dépôt `wormav/42_eval`, `Cursus/Inception/index.html` (<https://github.com/wormav/42_eval/tree/main/Cursus/Inception>), transcription HTML **sans capture d'écran** (contrairement à get_next_line), ajoutée dans le commit unique du 2025-01-30. Le `README.md` du dossier renvoie à `rphlr.github.io/42-Evals` (redirige vers `42evals.com`, qui ne répond pas ce jour). **Date de la fiche inconnue** ; elle ne parle ni de secrets, ni du README, ni des fichiers `USER_DOC.md`/`DEV_DOC.md`, ni de la modification en soutenance : elle précède la v5.3 [fiche ; déduit]. Contenu [fiche] :

- **Introduction, Guidelines** : les mêmes que les autres projets (dépôt cloné dans un dossier vide, alias, flags qui mettent 0 ou -42).
- **Preliminary tests** : « Any credentials, API keys, environment variables must be set inside a .env file during the evaluation. In case any credentials, API keys are available in the git repository and outside of the .env file created during the evaluation, the evaluation stop and the mark is 0. » ; « For this project, you have to clone their Git repository on their station. »
- **General instructions** :
  - `srcs` à la racine, `Makefile` à la racine ;
  - commande à lancer **avant** l'évaluation : « docker stop $(docker ps -qa); docker rm $(docker ps -qa); docker rmi -f $(docker images -qa); docker volume rm $(docker volume ls -q); docker network rm $(docker network ls -q) 2>/dev/null » ;
  - « Read the docker-compose.yml file. There musn't be 'network: host' in it or 'links:'. Otherwise, the evaluation ends now. » ; « There must be 'network(s)' in it. » ;
  - « Examine the Makefile and all the scripts in which Docker is used. There musn't be '--link' in any of them. » ;
  - « Examine the Dockerfiles. If you see 'tail -f' or any command run in background in any of them in the ENTRYPOINT section, the evaluation ends now. Same thing if 'bash' or 'sh' are used but not for running a script (e.g, 'nginx & bash' or 'bash'). » ;
  - « If the entrypoint is a script (e.g., ENTRYPOINT ["sh", "my_entrypoint.sh"], ENTRYPOINT ["bash", "my_entrypoint.sh"]), ensure it runs no program in background (e.g, 'nginx & bash'). » ;
  - « Examine all the scripts in the repository. Ensure none of them runs an infinite loop. The following are a few examples of prohibited commands: 'sleep infinity', 'tail -f /dev/null', 'tail -f /dev/random' » ;
  - « Run the Makefile. »
- **Project overview** (oral) : « How Docker and docker compose work », « The difference between a Docker image used with docker compose and without docker compose », « The benefit of Docker compared to VMs », « The pertinence of the directory structure required for this project ».
- **Simple setup** : « Ensure that NGINX can be accessed by port 443 only. Once done, open the page. » ; « Ensure that a SSL/TLS certificate is used. » ; WordPress « properly installed and configured (you shouldn't see the WordPress Installation page) » via `https://login.42.fr` ; « You shouldn't be able to access the site via http://login.42.fr. »
- **Docker Basics** : un Dockerfile par service, non vide ; images construites par l'étudiant ; « Ensure that every container is built from the penultimate stable version of Alpine/Debian. If a Dockerfile does not start with 'FROM alpine:X.X.X' or 'FROM debian:XXXXX', or any other local image, the evaluation process ends now. » ; « The Docker images must have the same name as their corresponding service. » ; « the containers must have been built using docker compose and that no crash happened ».
- **Docker Network** : « run the 'docker network ls' command to verify that a network is visible » ; « The evaluated student has to give you a simple explanation of docker-network. »
- **NGINX with SSL/TLS** : Dockerfile présent ; `docker compose ps` (« using the flag '-p' is authorized if necessary ») ; « Try to access the service via http (port 80) and verify that you cannot connect. » ; la page WordPress configurée en https ; « The use of a TLS v1.2/v1.3 certificate is mandatory and must be demonstrated. The SSL/TLS certificate doesn't have to be recognized. A self-signed certificate warning may appear. »
- **WordPress with php-fpm and its volume** : Dockerfile, pas de NGINX dedans ; `docker compose ps` ; « Run the command 'docker volume ls' then 'docker volume inspect <volume name>'. Verify that the result in the standard output contains the path '/home/login/data/' » ; ajouter un commentaire avec l'utilisateur WordPress ; se connecter en administrateur (nom sans « admin »/« Admin ») ; modifier une page depuis le tableau de bord et voir la modification sur le site.
- **MariaDB and its volume** : Dockerfile, pas de NGINX ; `docker compose ps` ; même contrôle `docker volume inspect` ; « The evaluated student must be able to explain you how to login into the database. Verify that the database is not empty. »
- **Persistence!** : « You have to reboot the virtual machine. Once it has restarted, launch docker compose again. Then, verify that everything is functional, and that both WordPress and MariaDB are configured. The changes you made previously to the WordPress website should still be here. »
- **Bonus** : « Add 1 point per bonus authorized in the subject. » ; le service libre s'explique ; note de 0 à 5.
- **Flags** : Ok, Outstanding project, Empty work, Incomplete work, Cheat, Crash, Concerning situation, Can't support / explain code.

Conséquences [déduit] :
- **La commande de nettoyage** supprime **toutes** les images, conteneurs, volumes et réseaux Docker de la machine : la pile doit se reconstruire de zéro par `make`, sans image en cache ni volume Docker déjà rempli. Les données dans `/home/login/data` ne sont pas touchées par `docker volume rm` quand le volume les y range (à vérifier sur une VM, §5.A.1). À ne **jamais** lancer sur une machine qui sert à autre chose (les pages le disent).
- **« FROM alpine:X.X.X » ou « FROM debian:XXXXX »** : la fiche attend une version écrite après `debian:` (un numéro ou un nom de version comme `bookworm` ; « XXXXX » ne dit pas lequel) ; « or any other local image » laisse passer une image construite localement [fiche ; déduit].
- **« Try to access the service via http (port 80) »** : le sujet ne parle que de 443 ; ce test vérifie qu'**aucun** service n'écoute en clair. Une connexion refusée sur 80 est la réponse attendue, pas une redirection vers 443 [fiche ; déduit, §5.B.12].
- **« Ensure that you can add a comment »** et **« edit a page »** : il faut un WordPress réellement installé avec deux comptes ; la page d'installation ne doit jamais apparaître, même après la commande de nettoyage puis `make` [fiche ; déduit].
- **« docker volume inspect … contains the path '/home/login/data/' »** : la fiche contrôle la **sortie** de `docker volume inspect` d'un volume **nommé** : c'est ce qui rend la tension « named volumes / bind mounts / /home/login/data » concrète (§2.3, §5.B.2).
- **« Persistence! »** : redémarrer la **VM**, pas seulement les conteneurs ; relancer « docker compose » : la pile doit retrouver ses données et ne pas se réinstaller [fiche ; déduit].
- La fiche ne parle ni de `restart`, ni de secrets, ni de TLS 1.0/1.1 refusés : « must be demonstrated » laisse le choix de l'outil (navigateur, `openssl s_client`, `curl`) à l'étudiant [déduit].

### 2.2 Outils de vérification publics

Inception n'a pas de tester d'étudiants comparable à ceux des projets C : ce qu'on vérifie, c'est une pile qui tourne, et la fiche le fait à la main. Les outils utiles sont des outils **officiels** ou **génériques**, à lancer sur ses propres jouets ou sur son propre projet [déduit] :

| Outil | Ce qu'il fait | Ce qu'il ne fait pas | Banc |
|---|---|---|---|
| `docker compose config` | Lit le compose, applique `.env` et les variables du shell, écrit la forme complète : nom du projet, réseau `<projet>_default`, volumes `<projet>_<nom>`, `depends_on` développé, ports, secrets. `--images` donne le nom des images, `--services` la liste des services. **Sans démon.** | Ne vérifie pas les valeurs : `restart: toujours` passe (B04) et n'échoue qu'à `docker compose up` (H15) ; `network_mode: host` et `links` passent (B05). | B01 à B05 [testé] |
| `hadolint` 2.15.1 | Lit un Dockerfile : `FROM` sans tag (DL3006), `latest` (DL3007), forme shell de `CMD` (DL3025), listes `apt` non nettoyées (DL3009), `--no-install-recommends` (DL3015), versions non épinglées (DL3008), `RUN` consécutifs (DL3059). | Ne voit **pas** un mot de passe écrit dans `ENV` (B07, H13). Ses règles sont des conseils, pas les règles du sujet. | B06, B07 [testé] |
| `docker build --check` | Contrôles de BuildKit sans construire : `JSONArgsRecommended` (forme shell), `SecretsUsedInArgOrEnv`. | Repère un secret **par le nom** de la variable : `JOUET_PASSWORD` oui, `MOT_DE_PASSE` non (H14). Demande un démon. | H14 [hôte] |
| `openssl s_client` | Se connecte en TLS, affiche le protocole et la suite négociés, le certificat, le code de vérification ; `-tls1_2`, `-tls1_3` forcent une version. | Un refus de TLS 1.1 ne prouve pas que la configuration le refuse : OpenSSL 3.0 le refuse déjà de lui-même (B13, B14). | B13 à B15 [testé] |
| `curl -v` / `curl -k` | Affiche « SSL connection using TLSv1.3 / … », sujet et émetteur du certificat ; `-k` accepte un certificat auto-signé ; `--resolve` ou `/etc/hosts` pour un nom jouet. | Ne dit rien de la configuration du serveur. | B15 [testé] |
| `nginx -t`, `nginx -T` | Vérifie une configuration (erreur avec fichier et ligne) ; `-T` l'affiche en entier, `include` compris. | Ne vérifie pas que les fichiers de certificat ou les upstreams fonctionnent à l'exécution. | B09 à B11 [testé] |
| `php-fpm8.2 -t` | Vérifie la configuration de PHP-FPM (globale et pools). | Ne dit pas si le pool est joignable depuis un autre conteneur. | B16, B17 [testé] |
| `cgi-fcgi` (paquet `libfcgi-bin`) | Envoie une requête FastCGI à un pool, sans serveur web : montre ce que fait NGINX quand il « passe » une requête à PHP-FPM. | Rien d'autre. | B17, B18 [testé] |
| `docker inspect`, `docker history`, `docker volume inspect`, `docker network inspect` | Ce que la fiche fait lancer ; montrent l'environnement d'un conteneur, les montages, l'historique d'une image (`ENV`, `ARG`), le `Mountpoint` d'un volume. | Demandent un démon. | H10 à H13 [hôte] |

Écartés : les dépôts de « testers Inception » trouvés sur GitHub sont des scripts liés à un corrigé (ils supposent des noms de services, de volumes et de variables précis) ; non listés un par un (§3.2).

### 2.3 Pièges récurrents : confirmés ou infirmés

Les lignes marquées B sont **[testé]** au banc, celles marquées H sont **[hôte]** (Docker Desktop) ; commandes et sorties en Annexe A.

| Cas | Comportement observé | Pourquoi c'est un piège |
|---|---|---|
| Un conteneur n'a pas de noyau à lui | `uname -r` dans le conteneur Debian 12.15 : `6.12.69-linuxkit`, noyau **de la VM de Docker Desktop**, compilé par `gcc (Alpine 15.2.0)` ; `/boot` vide, aucun paquet `linux-image` ; 4 processus en tout (B25). `systemctl status nginx` : « System has not been booted with systemd as init system (PID 1). Can't operate. » (B26) | La question de la fiche « The benefit of Docker compared to VMs » et la comparaison du README : une VM a son noyau et démarre un système complet ; un conteneur est un groupe de processus isolés **sur le noyau de l'hôte**. Pas de systemd, donc pas de `systemctl start` ni de `service … start` comme sur Born2beroot. |
| Image contre conteneur | `docker run` écrit `/note.txt` ; `docker diff` : `A /note.txt` ; un second `docker run` de la même image : « can't open '/note.txt' » ; le premier conteneur, arrêté, existe encore et le contient (H01) | Une image ne change pas quand un conteneur écrit : ce qui est écrit va dans la couche du conteneur, perdue à `docker rm`. D'où les volumes (concept 6). |
| Cache de construction | Deuxième `docker build` : `CACHED` sur chaque étape ; `deux.txt` modifié : seule l'étape `COPY deux.txt` et les suivantes sont refaites (H02). Le cache est **partagé** entre images : la première construction de ce jour trouvait déjà `RUN echo un` en cache, construit par un autre Dockerfile (H02) | Un `RUN apt-get update` mis en cache garde de vieilles listes de paquets ; l'ordre des instructions décide de ce qui est reconstruit. `docker history` montre une couche par instruction. |
| `FROM` sans tag, `latest` | hadolint : `FROM alpine` → DL3006 « Always tag the version of an image explicitly » ; `FROM alpine:latest` → DL3007 (B06) | Le sujet : « The latest tag is prohibited » ; sans tag, Docker prend `latest` [man]. La fiche lit la ligne `FROM`. |
| Image construite par compose : tag `latest` | Un service avec `build:` et sans `image:` donne l'image `inception-carte-pile-horloge:latest` (H11) ; `docker compose config --images` → `jouet-toile` (B01) | Deux pièges : le nom par défaut est `<projet>-<service>`, pas `<service>` (« Each Docker image must have the same name as its corresponding service ») ; et le tag par défaut est **`latest`**. Le sujet interdit-il aussi ce `latest`-là ? Il ne le dit pas (§5.B.5). |
| Nom du projet compose | Compose dans un dossier `srcs` : projet `srcs`, réseau `srcs_default`, volume `srcs_pages` (B04) ; `-p` change le nom (H11) | Le nom vient du dossier du fichier compose : avec l'arborescence du sujet, tout s'appelle `srcs_…` sauf choix explicite [testé ; man]. À savoir pour lire `docker volume ls` et `docker network ls` en soutenance. |
| Avant-dernière stable | Debian 13 est la stable (debian.org, ce jour) → avant-dernière **12**. Alpine : dernière branche publiée **3.24** (3.24.0 le 2026-06-09 ; `v3.25/` existe sur le miroir depuis le 2026-11-09 mais sans image publiée ce jour) → avant-dernière **3.23** (3.23.8, 2026-11-05). À la date de la v5.3 (2026-05-06), l'avant-dernière Alpine était **3.22** [lu ; déduit] | « Penultimate » change avec le temps : une même `FROM alpine:3.2x` peut être juste à la création du projet et fausse le jour de la soutenance. Pour Debian, 12 le restera jusqu'à Debian 14. La fiche : « FROM alpine:X.X.X » ou « FROM debian:XXXXX » (§5.A.3, §5.B.4). |
| Forme shell de `CMD` | `CMD sleep 300` est enregistré `["/bin/sh","-c","sleep 300"]` (H04). Avec BusyBox (Alpine), `sh -c "une commande"` **remplace** le shell : PID 1 = `sleep` ; avec deux commandes (`sleep 300; echo fin`), PID 1 = `sh`, `sleep` est son enfant (H04). Avec `dash` (Debian 12), `sh -c "une commande"` **garde** le shell : PID 1 = `sh` (H04 ; B08 au banc) | « It also starts your ENTRYPOINT as a subcommand of /bin/sh -c, which does not pass signals » [man, référence Dockerfile]. Ce que devient PID 1 dépend du shell de l'image : on ne peut pas raisonner « en général ». hadolint : DL3025 (B07). |
| PID 1 et `docker stop` | `sleep 300` en PID 1 : `docker stop -t 3` attend les **3 s** puis tue, `ExitCode=137` ; avec `--init` : 0,16 s, `ExitCode=143` (H03). Même attente pour `sh -c "sleep 300; echo fin"` et pour `dash` (H04) | « Only signals for which the "init" process has established a signal handler can be sent to the "init" process by other members of the PID namespace » [man pid_namespaces(7)]. Un programme sans gestionnaire de SIGTERM, en PID 1, ignore SIGTERM ; `docker stop` attend (« 10 seconds for Linux containers » par défaut [man `docker container stop`]) puis envoie SIGKILL. 137 = 128 + 9, 143 = 128 + 15. Renvoi : minitalk (`signaux-et-kill`). |
| Démon qui se détache | `crond` (BusyBox) lancé comme commande du conteneur : le conteneur s'arrête tout de suite, `Exited (0)` ; `crond -f` : `Up` (H05). Au banc, `nginx -c jouet.conf` rend la main (code 0), le master a pour parent PID 1 (`docker-init`) (B09) ; `php-fpm8.2 -y jouet.conf` aussi (B17) ; `mariadbd`, lui, ne se détache pas : lancé avec `&`, son parent reste le shell (PPID 7), pas PID 1 (B27) | Un conteneur vit tant que **son** processus principal vit. Un serveur qui « se met en arrière-plan » termine le processus principal : le conteneur s'arrête, même si le service a démarré. C'est la question du sujet (« Read about how daemons work »). La réponse pour chaque service (une option, une directive) est laissée à l'étudiant (§5.C). |
| `tail -f` pour garder le conteneur en vie | `sh -c "nc -lk … & tail -f /dev/null"` : PID 1 = `tail`, le service est un enfant. Service tué (`kill -9`) : il reste **zombie** (`Z`), plus personne ne répond (`nc` → exit 1), le conteneur reste `Up`, `RestartCount=0` malgré `--restart on-failure` (H06). Avec `--init`, même zombie : son parent est toujours `tail` (H06) | Exactement ce que le sujet interdit (« hacky patches ») et ce que la fiche cherche (« any command run in background … in the ENTRYPOINT section »). Le conteneur a l'air sain alors que le service est mort : la politique de redémarrage ne voit rien. `tail` ne récolte pas ses enfants (`wait`). |
| `restart` | `on-failure:2` + `exit 3` : `RestartCount=2`, trois démarrages ; `always` + `exit 0` : redémarre en boucle (`RestartCount=7` en ~9 s) ; `no` : rien ; `unless-stopped` + `docker stop` et `always` + `docker kill` : **pas** redémarrés (H07). `--restart toujours` : « invalid restart policy: unknown policy 'toujours' », exit 125 (H07) ; même message à `docker compose up` alors que `docker compose config` l'acceptait (H15) | « If you manually stop a container, the restart policy is ignored until the Docker daemon restarts or the container is manually restarted. » [man]. Un `docker kill` ou `docker stop` en soutenance ne simule donc **pas** un crash. La différence `always` / `unless-stopped` se voit au redémarrage du démon (et de la VM, « Persistence! ») : non testé, le démon de l'hôte est partagé (§5.A.6). |
| `depends_on` n'attend pas | `client` dépend de `serveur` (qui met 3 s à écouter) : `client exit=1` (H11) ; `docker compose config` développe `depends_on` en `condition: service_started` (B01) | « Compose does not wait until a container is "ready", only until it's running. » [man]. WordPress qui démarre avant que MariaDB accepte des connexions : même situation. Que faire (attendre, réessayer, `healthcheck`) : question laissée à l'étudiant. |
| Bridge par défaut contre réseau créé | Réseau créé : `nslookup` répond par `127.0.0.11`, nom → `172.19.0.2`, connexion par le nom OK. Bridge par défaut : « bad address », mais connexion par l'adresse OK. D'un réseau créé vers un autre : pas de réponse (`exit=1`, H08), « Operation timed out » (H16) | « User-defined bridges provide automatic DNS resolution between containers. Containers on the default bridge network can only access each other by IP addresses, unless you use the --link option, which is considered legacy. » [man]. Le sujet interdit `--link` et `links:` ; compose crée de toute façon un réseau `<projet>_default` (B01). Plages 172.17.0.0/16 et 172.19.0.0/16 : adresses privées (NetPractice, `plages-privees-reservees`). |
| « The network line must be present » | Sans clé `networks:`, `docker compose config` montre quand même `networks: default:` et `name: jouet_default` (B01) | La pile fonctionnerait sans écrire de réseau ; le sujet et la fiche (« There must be 'network(s)' in it ») exigent la **ligne** [sujet ; fiche ; déduit]. |
| `ports` contre `expose` | Port publié `127.0.0.1:18080:8080` : joignable depuis l'hôte ; port non publié : non (H09) ; un conteneur du même réseau joint un port **non exposé** (`ExposedPorts=null` pour `alpine`) (H08) | `expose`/`EXPOSE` documentent, ils n'ouvrent rien ; seul `ports` publie vers l'hôte. « NGINX … the only entrypoint … via the port 443 only » : un seul `ports` dans toute la pile [sujet ; déduit]. |
| `network_mode: host`, `links` | Acceptés par `docker compose config` (B05) ; `links` y devient un `depends_on` implicite | Interdits par le sujet et la fiche, mais rien ne les refuse techniquement : c'est la relecture qui compte. |
| Volume nommé, bind mount | Volume nommé vide monté sur `/donnees` : le contenu de l'image y est **copié** ; bind mount d'un dossier vide : `/donnees` paraît **vide** ; volume déjà rempli + image modifiée : le volume garde l'**ancienne** version (H10). `Mountpoint=/var/lib/docker/volumes/<nom>/_data` (H10, dans la VM de Docker Desktop) | « If you mount an empty volume into a directory in the container in which files or directories exist, these files or directories are propagated (copied) into the volume by default. » ; un montage non vide « obscures » ce qui est dessous [man]. Conséquences : une image `mariadb-server` de Debian contient déjà un datadir initialisé (B20), qu'un volume vide recopiera ; et une configuration changée dans l'image n'arrive pas dans un volume déjà rempli. |
| `/home/login/data` et volumes nommés | Non testé (voir §5.C) | Le sujet veut des **volumes nommés**, « Bind mounts are not allowed », et des données dans `/home/login/data` ; la fiche contrôle que `docker volume inspect` affiche ce chemin. Par défaut un volume nommé vit dans `/var/lib/docker/volumes` (H10). La v5.4 précise « They remain Docker named volumes, not bind mounts » (1.1). Comment les concilier : **question** laissée à l'étudiant (§5.B.2). |
| `docker compose down` contre `down -v` | `down` supprime conteneurs et réseau, **garde** le volume `inception-carte-pile_carnet` ; `down -v` le supprime (H11) | La commande de nettoyage de la fiche supprime aussi les volumes (`docker volume rm $(docker volume ls -q)`) : la pile doit se recréer depuis `/home/login/data` [fiche ; déduit, à vérifier sur une VM]. |
| Le `.env` lu par compose | `docker compose -f sous/compose.yaml config` lancé depuis le dossier parent : prend `sous/.env` (`vert`), **pas** `./.env` (`rouge`) ; une variable du shell gagne (`bleu`) ; `--env-file .env` force l'autre ; sans `.env` : avertissement « variable is not set. Defaulting to a blank string. » et valeur vide (B02) | « variables from an .env file in the project directory, where the project directory is: --project-directory if set, otherwise, the directory of the first Compose file specified with -f/--file » [man]. Avec un `Makefile` à la racine et le compose dans `srcs/`, c'est `srcs/.env` qui compte. Une variable vide ne fait pas d'erreur : le service démarre avec un mot de passe vide [déduit]. |
| `.env` n'est pas secret | `docker compose config` affiche les valeurs de `.env` **en clair** (B02, B03) ; `docker inspect` affiche `Config.Env` en clair (H12) | Une variable d'environnement se lit par `docker inspect`, `/proc/<pid>/environ`, et toute commande qui affiche l'environnement. Comparaison imposée par le README (« Secrets vs Environment Variables »). |
| Secrets de compose | Fichier `gout.txt` → `/run/secrets/gout` dans le conteneur ; `docker inspect` : `bind <dossier du projet>/gout.txt -> /run/secrets/gout rw=false`, et la valeur n'apparaît **pas** dans `Env` ; droits du fichier recopiés de l'hôte (`-rw-r--r--`) (H12). `docker compose config` montre le **chemin**, pas le contenu (B03) | Sans Swarm, un secret de compose est un **montage en lecture seule** d'un fichier de l'hôte [testé ; man]. Il reste un fichier en clair sur le disque : il doit être ignoré par git comme le `.env` [sujet]. |
| Mot de passe dans le Dockerfile | `ENV MOT_DE_PASSE=tournesol` : visible par `docker image inspect` ; `ARG CODE_CADENAS` passé par `--build-arg` : visible dans `docker history` (`RUN \|1 CODE_CADENAS=4242 …`) (H13). hadolint ne dit rien (H13), sauf si le nom contient un mot-clé anglais (DL3064 : `PASSWORD`, `TOKEN`, `SECRET` ; ni `KEY` ni `MOT_DE_PASSE`, testé au banc, hadolint 2.15.1) ; `docker build --check` ne le signale que si le nom contient un mot comme `PASSWORD` (H14) | « No password must be present in your Dockerfiles » [sujet] : un `ARG` n'est pas une cachette, l'historique de l'image le garde. |
| Credentials dans le dépôt, arborescence du sujet | L'exemple `ls -alR` montre `secrets/*.txt` et `srcs/.env` ; le texte : « must be saved locally … and ignored by git » ; la fiche : credentials « set inside a .env file during the evaluation » | L'arborescence est celle du poste ; le dépôt ne contient pas ces fichiers [déduit]. Que faire en soutenance (recréer `.env` et `secrets/` sur le poste du correcteur) : à prévoir dans `DEV_DOC.md` [sujet ; fiche ; déduit]. |
| Certificat auto-signé | `openssl req -x509 … -subj /CN=jouet.test` : `subject=CN = jouet.test`, `issuer=CN = jouet.test` ; clé en `-rw-------` ; `openssl verify` : « error 18 at 0 depth lookup: self-signed certificate » (B12) ; `curl` sans `-k` : « (60) SSL certificate problem: self-signed certificate » (B15) | La fiche accepte l'avertissement (« The SSL/TLS certificate doesn't have to be recognized »). Chiffrer et prouver son identité sont deux choses ; un auto-signé chiffre sans prouver. |
| TLS 1.0 et 1.1 refusés… par OpenSSL lui-même | `openssl s_server` **sans aucune restriction de version** : `-tls1` et `-tls1_1` échouent (« tlsv1 alert internal error », `Cipher is (NONE)`), `-tls1_2` → `TLSv1.2`, `-tls1_3` → `TLSv1.3` (B13). Avec `@SECLEVEL=0` des deux côtés, TLS 1.1 passe (B14). `/etc/ssl/openssl.cnf` de Debian 12 ne fixe ni `MinProtocol` ni `SECLEVEL` (B14) | Sur Debian 12 (OpenSSL 3.0.22), le niveau de sécurité par défaut (**2**, non fixé par `openssl.cnf` [testé]) interdit les signatures SHA-1/MD5 dont TLS 1.0/1.1 ont besoin (interdites dès le niveau 1 [man SSL_CTX_set_security_level ; déduit]). Donc « je montre que `-tls1_1` échoue » **ne prouve pas** que sa configuration se limite à 1.2/1.3 : il faut aussi la lire. TLS 1.0 et 1.1 sont dépréciés par la RFC 8996 [man]. Mesuré aussi avec **nginx 1.22.1** et la ligne `ssl_protocols` de Debian (qui cite TLSv1 et TLSv1.1) : TLS 1.0 et 1.1 refusés, 1.2 et 1.3 acceptés ; refusés **seulement** tant que le niveau de sécurité n'est pas baissé dans la config (B28, config jouet non reproduite, §5.B.16). |
| La config NGINX par défaut de Debian | `nginx.conf` : `ssl_protocols TLSv1 TLSv1.1 TLSv1.2 TLSv1.3; # Dropping SSLv3, ref: POODLE` ; `user www-data;` ; `include /etc/nginx/sites-enabled/*;` ; `sites-enabled/default` : `listen 80 default_server;` (B11) | Garder les fichiers de Debian, c'est garder un serveur sur le port **80** et une ligne qui cite TLS 1.0 et 1.1 : deux points que la fiche regarde. `nginx -T` montre tout ce qui est réellement chargé. |
| http contre https | `curl http://` sur le port TLS : « (52) Empty reply from server » ; sur le port 80 sans serveur : « (7) Failed to connect … Couldn't connect to server » (B15) | La fiche : « Try to access the service via http (port 80) and verify that you cannot connect. » : la réponse attendue est la seconde [fiche ; déduit]. |
| Nom de domaine | `127.0.0.1 jouet.test` ajouté à `/etc/hosts` : `getent hosts jouet.test` le résout, `curl https://jouet.test:8443` aboutit (B15) | « configure your domain name so it points to your local IP address » : `/etc/hosts` de la VM ; le nom envoyé par le client (SNI, `Host`) n'a rien à voir avec le CN du certificat pour la connexion elle-même (curl `-k` passe) [testé ; déduit]. |
| `nginx -t` | Point-virgule manquant : « invalid parameter "return" in /tmp/j/faute.conf:5 » (l'erreur est signalée à la ligne **suivante**) ; faute de frappe : « unknown directive "listne" … :4 » ; exit 1 (B10) | Toujours tester sa config avant de reconstruire l'image. |
| PHP-FPM écoute un socket Unix | Debian 12, pool `www` : `listen = /run/php/php8.2-fpm.sock` ; `ss -xl` : socket `/run/php/php8.2-fpm.sock`, aucun port TCP (B16, B19) | Un fichier socket d'un conteneur n'est pas joignable depuis un autre conteneur (sauf volume partagé) [déduit]. Le schéma montre le port 9000 : quelle valeur de `listen` et sur quelle adresse ? **Question** (§5.C). Renvoi : webserv `sockets-tcp` (127.0.0.1 contre 0.0.0.0). |
| FastCGI sans `SCRIPT_FILENAME` | `cgi-fcgi` vers un pool jouet (127.0.0.1:9123) : avec `SCRIPT_FILENAME` → `bonjour de PHP 8.2.35` ; sans, ou fichier absent : `Primary script unknown`, `Status: 404 Not Found`, `File not found.` (B17) | NGINX n'exécute pas PHP : il transmet des paramètres FastCGI à PHP-FPM, qui ouvre le fichier **chez lui**. Le chemin doit exister dans le conteneur PHP : d'où le volume WordPress partagé du schéma [testé ; sujet ; déduit]. |
| `clear_env` | Pool par défaut : `getenv("JOUET")` → `bool(false)` alors que `JOUET` est dans l'environnement de php-fpm ; un paramètre FastCGI (`COULEUR=vert`) est vu ; avec `clear_env = no` : `string(7) "present"` (B18) | « Clear environment in FPM workers. … Default value: Yes. » [man PHP]. Une variable d'environnement passée au conteneur n'arrive pas toute seule au code PHP. Que faire de cette information : laissé à l'étudiant (§5.B.8). |
| MariaDB n'écoute que le loopback | `bind-address = 127.0.0.1` dans `50-server.cnf` (B20) ; `ss -tln` : `127.0.0.1:3306` ; `bind_address 127.0.0.1`, `skip_networking OFF` (B21, B22) | Un client d'un autre conteneur arrive par le réseau Docker, pas par le loopback : la connexion est refusée. « By default, for security, many MariaDB packages bind to 127.0.0.1 » [man MariaDB]. Quelle adresse écouter : **question**. |
| `root` sans mot de passe… par le socket | `SHOW CREATE USER root@localhost` : « IDENTIFIED VIA mysql_native_password USING 'invalid' OR unix_socket » ; `mariadb` (root du conteneur, socket) : `root@localhost` ; `mariadb -h 127.0.0.1` : « ERROR 1698 (28000): Access denied for user 'root'@'localhost' » ; utilisateur système `nobody` par le socket : « ERROR 1045 … 'nobody'@'localhost' » (B22) | « it is used by the 'root'@'localhost' user account by default » [man MariaDB, unix_socket]. « Ça marche sans mot de passe » dans le conteneur ne veut pas dire que root n'a pas de mot de passe ; par TCP, la même commande échoue. Les comptes sont des couples `'utilisateur'@'hôte'`. |
| Datadir vide | `mariadbd --datadir=/tmp/vide` : crée `ibdata1`, puis « [ERROR] Fatal error: Can't open and lock privilege tables: Table 'mysql.db' doesn't exist », exit 1 (B23) ; le datadir de l'image Debian est **déjà initialisé** par le paquet (`mysql/`, `debian-10.11.flag`…) (B20) | Avec un volume vide **qui ne reçoit pas** le contenu de l'image, le serveur s'arrête et, avec une politique de redémarrage, redémarre en boucle [déduit]. Quand initialiser, et seulement une fois : **question** (§5.C). |
| `mariadbd` en root | « Please consult the MariaDB Documentation to find out how to run mariadbd as root! », exit 1 (B24) | Le conteneur tourne en root par défaut ; le serveur refuse de tourner en root sans qu'on le lui dise [testé]. |
| Comptes WordPress | Non testé (aucune installation de WordPress au banc, §5.C) | Deux utilisateurs, l'administrateur sans `admin`/`Admin`/`administrator`/`Administrator` dans le nom [sujet] ; la fiche fait commenter avec l'utilisateur et éditer une page avec l'administrateur. |

### 2.4 Questions de soutenance (fiche) et où elles sont traitées

| Question ou geste de la fiche | Page |
|---|---|
| « How Docker and docker compose work » | 2, 4 |
| « The difference between a Docker image used with docker compose and without docker compose » | 4 |
| « The benefit of Docker compared to VMs » | 2 |
| « The pertinence of the directory structure required for this project » | 1 |
| « a simple explanation of docker-network » ; `docker network ls` | 5 |
| Port 443 seul, http refusé, certificat TLS 1.2/1.3 « demonstrated » | 7 |
| `docker volume ls`, `docker volume inspect` avec `/home/login/data/` | 6 |
| « how to login into the database. Verify that the database is not empty. » | 8 |
| Commentaire, administrateur sans « admin », page modifiée | 9 |
| « Persistence! » (reboot de la VM) | 6, 4 (`restart`) |
| Pas de `network: host`, `links:`, `--link`, `tail -f`, boucle, programme en arrière-plan | 3, 5 |
| Credentials hors du dépôt, `.env` recréé à l'évaluation | 10 |
| README : VM vs Docker, Secrets vs Environment Variables, Docker Network vs Host Network, Docker Volumes vs Bind Mounts (sujet, pas la fiche) | 2, 10, 5, 6 |

---

## 3. Ressources

### 3.1 Gardées

| # | Ressource | URL | Ce qu'on y apprend | Pourquoi on la garde |
|---|---|---|---|---|
| R1 | Sujet Inception v5.3 | PDF de l'intra (fourni par l'auteur, non public) | Exigences exactes, schéma, arborescence | Source primaire. |
| R2 | Feuille de correction (copie wormav, sans date) | <https://github.com/wormav/42_eval/tree/main/Cursus/Inception> | Les contrôles de la soutenance (2.1) | Seule copie publique trouvée ; antérieure à la v5.3. |
| R3 | Référence Dockerfile | <https://docs.docker.com/reference/dockerfile/> | `FROM`, `RUN`, `COPY`, `ENV`, `ARG`, `CMD`, `ENTRYPOINT` ; « Shell and exec form » ; « The shell form of ENTRYPOINT … starts your ENTRYPOINT as a subcommand of /bin/sh -c, which does not pass signals. This means that the executable will not be the container's PID 1, and will not receive Unix signals. » | La référence ; cite elle-même le problème de PID 1. |
| R4 | Bonnes pratiques de construction | <https://docs.docker.com/build/building/best-practices/> | Une responsabilité par conteneur, ordre des instructions et cache, `apt-get update` et `install` dans le même `RUN`, tags | Le « best practices for writing Dockerfiles » que cite le sujet. |
| R5 | Cache de construction | <https://docs.docker.com/build/cache/> | Couches, invalidation, ordre | Concept 2. |
| R6 | Référence du fichier compose, services | <https://docs.docker.com/reference/compose-file/services/> | `build`, `image`, `depends_on`, `restart`, `networks`, `volumes`, `ports`, `expose`, `env_file`, `secrets`, `init` | La référence compose. |
| R7 | Ordre de démarrage dans compose | <https://docs.docker.com/compose/how-tos/startup-order/> | « Compose does not wait until a container is "ready", only until it's running. » ; `condition` | Concept 4. La page montre un `healthcheck` avec PostgreSQL (`pg_isready`) : sans rapport direct avec MariaDB, gardée. |
| R8 | Nom du projet compose | <https://docs.docker.com/compose/how-tos/project-name/> | D'où vient le préfixe des réseaux, volumes, images | Concept 4. |
| R9 | Interpolation et `.env` | <https://docs.docker.com/compose/how-tos/environment-variables/variable-interpolation/> | Quel `.env` est lu (« the directory of the first Compose file specified with -f/--file »), priorité du shell, `docker compose config --environment` | Concept 10. |
| R10 | Secrets dans compose | <https://docs.docker.com/compose/how-tos/use-secrets/> | `/run/secrets/<nom>`, fichier source | Concept 10. **Attention** : la section « Multi-service secret sharing and password management » est un compose WordPress + MySQL avec `db_password` et `db_root_password` (les noms mêmes de l'arborescence du sujet), sur des images toutes faites `mysql:latest` et `wordpress:latest` interdites par le sujet. Les pages renvoient à la première section seulement (§5.B.9). |
| R11 | Politiques de redémarrage | <https://docs.docker.com/engine/containers/start-containers-automatically/> | `no`, `on-failure[:max]`, `always`, `unless-stopped` ; « If you manually stop a container, the restart policy is ignored… » ; démarrage réussi = 10 s | Concept 4. |
| R12 | Réseau bridge | <https://docs.docker.com/engine/network/drivers/bridge/> | Bridge par défaut contre réseau créé, DNS, `--link` « legacy » | Concept 5. |
| R13 | Volumes et bind mounts | <https://docs.docker.com/engine/storage/volumes/>, <https://docs.docker.com/engine/storage/bind-mounts/> | Persistance, copie du contenu de l'image dans un volume vide, montage qui masque | Concept 6 ; comparaison du README. |
| R14 | `docker volume create` | <https://docs.docker.com/reference/cli/docker/volume/create/> | Pilotes et options d'un volume | Concept 6 : c'est là que l'étudiant cherche comment placer un volume ; la page renvoie **à la page**, sans recopier d'exemple (§5.B.2). |
| R15 | `pid_namespaces(7)` | <https://man7.org/linux/man-pages/man7/pid_namespaces.7.html> | Le processus « init » d'un espace de PID, signaux qu'il reçoit, orphelins rattachés à lui | Concept 3. |
| R16 | tini | <https://github.com/krallin/tini> | Ce que fait un init minimal (`--init` de Docker) : relayer les signaux, récolter les zombies | Concept 3. |
| R17 | NGINX : guide de démarrage, HTTPS, module SSL, FastCGI | <https://nginx.org/en/docs/beginners_guide.html>, <https://nginx.org/en/docs/http/configuring_https_servers.html>, <https://nginx.org/en/docs/http/ngx_http_ssl_module.html>, <https://nginx.org/en/docs/http/ngx_http_fastcgi_module.html> | Structure d'une config, `server`, `listen`, `nginx -t` ; directives TLS ; `fastcgi_pass`, `fastcgi_param` | Concepts 7 et 9. La page HTTPS et la page `ngx_http_ssl_module` contiennent chacune un `server` TLS complet de quelques lignes (la configuration du projet) : **aucune des deux n'est liée** ; le module SSL est nommé sans lien (§5.B.7, erratum). Le module FastCGI est dans le même cas (**erratum, revue de la tâche 10**) : son « Example Configuration » réunit `fastcgi_pass localhost:9000;`, `fastcgi_index index.php;` et `fastcgi_param SCRIPT_FILENAME …`, le bloc du projet ; il est nommé, sans lien. Le guide de démarrage aussi (**erratum, relecture finale**) : sa section « Setting Up FastCGI Proxying » donne le bloc FastCGI (`fastcgi_pass … :9000`, `SCRIPT_FILENAME`) ; nommé, sans lien. Aucune page nginx.org n'est liée. |
| R18 | OpenSSL 3.0 : `req`, `s_client`, `x509`, niveau de sécurité | <https://docs.openssl.org/3.0/man1/openssl-req/>, <https://docs.openssl.org/3.0/man1/openssl-s_client/>, <https://docs.openssl.org/3.0/man3/SSL_CTX_set_security_level/> | Certificat auto-signé, test d'une connexion, versions ; « Level 1 … signatures using SHA1 and MD5 are also forbidden » | Concept 7. Même version qu'au banc (3.0). |
| R19 | RFC 8446 (TLS 1.3), RFC 5246 (TLS 1.2), RFC 8996 (dépréciation de TLS 1.0 et 1.1) | <https://www.rfc-editor.org/rfc/rfc8446>, <https://www.rfc-editor.org/rfc/rfc5246>, <https://www.rfc-editor.org/rfc/rfc8996> | Pourquoi « 1.2 ou 1.3 seulement » | Concept 7 (lecture choisie : le résumé de la RFC 8996). |
| R20 | Versions Debian et Alpine | <https://www.debian.org/releases/>, <https://alpinelinux.org/releases/> | Stable, oldstable ; branches Alpine et dates | Concept 2 (« penultimate stable »). |
| R21 | PHP-FPM : configuration | <https://www.php.net/manual/en/install.fpm.configuration.php> | `listen`, `daemonize`, `clear_env` (« Default value: Yes »), `pm` | Concept 9. **Nommée, sans lien** (relecture finale) : elle donne `daemonize`, `clear_env` et `env[...]`, c'est-à-dire ce que les pages laissent en questions (§5.D.2). |
| R22 | Spécification FastCGI | <https://fastcgi-archives.github.io/FastCGI_Specification.html> | Ce qu'est le protocole, les paramètres | Concept 9 (lecture choisie). Renvoi : webserv `cgi` (CGI, RFC 3875). |
| R23 | MariaDB : plugin `unix_socket`, accès distant, `CREATE USER` | <https://mariadb.com/kb/en/authentication-plugin-unix-socket/>, <https://mariadb.com/kb/en/configuring-mariadb-for-remote-client-access/>, <https://mariadb.com/kb/en/create-user/> | « it is used by the 'root'@'localhost' user account by default » ; `bind-address`, `skip-networking` ; syntaxe `'user'@'host'` | Concept 8. La page « remote client access » donne aussi un `GRANT … IDENTIFIED BY` vers un hôte distant et la valeur de `bind-address` qui ouvre le serveur : **ruling du contrôleur (tâche 9)**, elle n'est pas liée ; la page `mariadb` cite sa phrase sur `127.0.0.1` avec son titre, sans lien, et ne la présente pas comme source pour les comptes (§5.B.7). Liens gardés : `unix_socket` et `CREATE USER` (syntaxe `'user'@'host'`). |
| R24 | WordPress : `wp-config.php` | <https://developer.wordpress.org/advanced-administration/wordpress/wp-config/> | Les constantes de connexion à la base, les clés | Concept 9, pour **nommer** ce qu'il faut fournir ; pas d'exemple recopié. |
| R25 | hadolint | <https://github.com/hadolint/hadolint> | Règles DL3006, DL3007, DL3025… | Outil du banc ; concept 2 et 3. |
| R26 | Build checks de Docker | <https://docs.docker.com/reference/build-checks/secrets-used-in-arg-or-env/> | `SecretsUsedInArgOrEnv` | Concept 10. |
| R27 | Cartes et pages d'Horizon | born2beroot `machine-virtuelle-et-debian` ; minitalk `signaux-et-kill` ; minishell `processes`, `signals` ; netpractice `plages-privees-reservees`, `masque-et-cidr` ; webserv `sockets-tcp`, `fichier-de-configuration`, `cgi` | VM, signaux, processus, adresses privées, écoute sur une adresse, config à la NGINX, CGI | Les pages renvoient au lieu de répéter. |
| R28 | Vue d'ensemble des réseaux Docker | <https://docs.docker.com/engine/network/> | DNS des conteneurs : « Containers that attach to a custom network use Docker's embedded DNS server. », « The embedded DNS server address is `127.0.0.11`. » ; le bridge par défaut reçoit une copie du `/etc/resolv.conf` de la machine | Concept 5, source primaire de `127.0.0.11` (R12 ne donne pas l'adresse) ; aucun compose, aucune base, aucun WordPress (vérifié le 2026-11-13). Ajoutée à la revue de la tâche 6. |
| R29 | Pilote réseau `host` | <https://docs.docker.com/engine/network/drivers/host/> | « that container's network stack isn't isolated from the Docker host (the container shares the host's networking namespace) » ; `-p` ignoré (« Published ports are discarded when using host network mode ») ; Docker Desktop 4.34+ | Concept 5, comparaison « Docker Network vs Host Network » du README. Aucun compose ni base ; son exemple lance l'image toute faite `nginx` en `--network host`, deux choses que le sujet interdit, sans rapport avec la pile (vérifié le 2026-11-13). Ajoutée à la revue de la tâche 6. |

### 3.2 Écartées

| Ressource | URL | Raison |
|---|---|---|
| Dépôts GitHub d'étudiants « Inception » | (nombreux ; la recherche de la phrase « Bind mounts are not allowed for these volumes » en sort des dizaines) | Corrigés : Dockerfiles, compose, scripts d'initialisation, souvent avec le `.env`. Je n'ai lu que le PDF du sujet de l'un d'eux (1.1). |
| Guides « Inception 42 » pas à pas (Medium, blogs, gitbooks) | — | Décrivent la pile entière, configuration comprise ; écartés sans être listés un par un. |
| « Testers » Inception publics | — | Scripts liés à une solution (noms de services, de volumes, de variables imposés) ; non lus en détail. |
| Images officielles `nginx`, `wordpress`, `mariadb` du Docker Hub et leurs scripts d'entrée | — | Interdites par le sujet (« forbidden to pull ready-made Docker images ») ; leurs scripts d'entrée (`docker-entrypoint.sh`) sont une solution toute faite de l'initialisation. |
| Section « Multi-service secret sharing » de R10 | voir R10 | Compose WordPress + MySQL quasi complet (voir R10). |
| Page « 42 cursus gitbook » Inception | <https://42-cursus.gitbook.io/guide/rank-05/inception> | 404 ce jour. |

---

## 4. Concepts

Découpage en **10 pages**. L'ordre suit le travail d'un étudiant : comprendre ce qu'est un conteneur et une image, écrire un Dockerfile qui tient debout (PID 1), assembler plusieurs services avec compose, les relier (réseau) et garder leurs données (volumes), puis les trois services du sujet, et enfin les mots de passe. Chaque page répond à au moins un piège de 2.3.

Pour chaque concept : la **matière** (À comprendre), les **expériences**, et **ce qu'on ne montre pas**. Les expériences marquées **[testé]** tournent au banc dans les conditions des pages (`docker run --rm --init --network none horizon-docs-verif-inception:12 bash --posix -c '…'`) : elles peuvent avoir une `verif`. Celles marquées **[hôte]** exigent un démon Docker : `verif: null`, sortie citée de l'hôte (Docker Desktop 4.62.0), à refaire par l'étudiant **sur sa VM**, avec des noms préfixés et un nettoyage écrit. Les sorties qui dépendent de la machine (identifiants, adresses, dates, durées) se vérifient **par motif**, jamais par valeur.

Les jouets ne ressemblent pas à la pile : `alpine:3.23.8` qui affiche une phrase, `crond` et `nc` de BusyBox, `python3 -m http.server`, un `openssl s_server`, une config NGINX qui renvoie une phrase sur `127.0.0.1:8080`, un pool PHP-FPM `jouet` sur `127.0.0.1:9123`, un compose `jouet` avec des services `toile`, `horloge`, `serveur`, `client`, `glace`, `carnet`. Jamais `nginx`, `wordpress`, `mariadb`, `db`, `MYSQL_*` ni `WORDPRESS_*` comme noms de jouets (§5.C).

**Atelier interactif** : le type `atelier` n'accepte aujourd'hui que `pipes | pipeline` (errata libft §5.14). Les idées ci-dessous sont des pistes ; à défaut, des étapes « prédis puis teste ».

| # | Slug | Titre | Pourquoi une page |
|---|---|---|---|
| 1 | `vue-ensemble` | Vue d'ensemble d'Inception v5.3 | Rendre une infrastructure, pas du code ; ce que la fiche fait faire (commande de nettoyage, relecture, reboot) ; ce que le sujet ne dit pas ; les trois fichiers de documentation ; le bonus. |
| 2 | `images-et-conteneurs` | Image, conteneur, couches : un conteneur n'est pas une VM | Noyau partagé ; image figée, conteneur jetable ; couches, cache ; tags, `latest`, « penultimate stable ». |
| 3 | `dockerfile-et-pid-1` | Écrire un Dockerfile : `CMD`, `ENTRYPOINT` et PID 1 | Forme exec / shell ; PID 1 et signaux ; démon qui se détache ; pourquoi `tail -f`, `sleep infinity`, `while true` sont interdits ; zombies ; `--init`. |
| 4 | `docker-compose` | docker compose : services, noms, ordre et redémarrage | `build`/`image`, nom du projet et des images, `depends_on` qui n'attend pas, `restart`, `docker compose config`, le Makefile. |
| 5 | `reseaux-docker` | Réseaux Docker : se trouver par le nom, n'ouvrir qu'un port | Bridge par défaut / réseau créé, DNS 127.0.0.11, isolement, `ports` / `expose`, `network_mode: host`, `links`, `/etc/hosts` et `login.42.fr`. |
| 6 | `volumes-et-persistance` | Volumes nommés, bind mounts et persistance | Couche du conteneur perdue, volume nommé, bind mount, copie au premier montage, `down -v`, la commande de nettoyage, `/home/login/data` (question). |
| 7 | `nginx-et-tls` | NGINX et TLS 1.2/1.3 : certificat, versions, port 443 | Certificat auto-signé, `s_client`, versions négociées, ce que prouve un refus de TLS 1.1, config par défaut de Debian, `nginx -t`, http refusé. |
| 8 | `mariadb` | MariaDB : le serveur, son datadir, ses comptes, son réseau | `mariadbd` au premier plan, datadir, `bind-address`, `'user'@'host'`, `unix_socket` pour root, datadir vide, se connecter en soutenance. |
| 9 | `wordpress-et-php-fpm` | WordPress et PHP-FPM : NGINX ne parle pas PHP | FastCGI, `SCRIPT_FILENAME`, socket Unix contre port, fichiers partagés, `clear_env`, ce que WordPress doit savoir (question), deux comptes. |
| 10 | `secrets-et-variables` | Variables d'environnement, `.env` et secrets | Interpolation, quel `.env`, valeurs vides, ce que voit `docker inspect`, `ARG`/`ENV` dans l'historique, secrets de compose, git. |

Le **bonus** n'a pas de page (§5.B.1) : la Vue d'ensemble le présente ; chaque service bonus réutilise les pages 2 à 10.

---

### Concept 1 : Vue d'ensemble d'Inception v5.3

**À comprendre**
1. On rend une **infrastructure** dans un dépôt : `Makefile` à la racine, tout le reste dans `srcs/` (un Dockerfile par service, `docker-compose.yml`), plus `README.md`, `USER_DOC.md`, `DEV_DOC.md` à la racine [sujet]. Pas de Norme, pas de fonctions autorisées : des règles d'outils.
2. Trois services, chacun dans son conteneur, construits **par l'étudiant** depuis l'avant-dernière Alpine ou Debian : NGINX (TLS 1.2/1.3 seulement, seul point d'entrée, port 443), WordPress + PHP-FPM (sans NGINX), MariaDB (sans NGINX) ; deux volumes nommés ; un réseau ; redémarrage après un crash [sujet].
3. **Interdits** : images toutes faites (sauf Alpine/Debian), `latest`, mot de passe dans un Dockerfile, credentials dans git, `network: host`, `links:`, `--link`, `tail -f`, `bash`, `sleep infinity`, `while true`, toute boucle infinie dans une commande ou un script d'entrée [sujet ; fiche].
4. **Obligatoires** sans être des « services » : variables d'environnement et fichier `.env` ; Docker secrets « strongly recommended » ; domaine `login.42.fr` vers l'IP locale ; deux utilisateurs WordPress dont un administrateur sans « admin » [sujet].
5. **La fiche** : commande de nettoyage de **tout** Docker avant de commencer, relecture des fichiers (lignes interdites), `make`, puis contrôles par service, explications orales, et **reboot de la VM** (« Persistence! ») [fiche]. Elle est plus ancienne que la v5.3 : ni secrets, ni README dans la copie publique (2.1).
6. **Ce que le sujet ne dit pas** (1.2) : les ports internes (3306, 9000 ne sont que dans le schéma), la politique de redémarrage précise, la forme du `CMD`, la façon d'installer WordPress, les noms des volumes et du réseau.
7. **Bonus** (1.4) : redis, FTP vers le volume WordPress, site statique (pas en PHP), Adminer, un service au choix à justifier ; chacun son Dockerfile et son conteneur ; d'autres ports permis. Évalué seulement si l'obligatoire est parfait.
8. **La commande de nettoyage de la fiche détruit tous les conteneurs, images, volumes et réseaux Docker de la machine** : ne jamais la lancer ailleurs que sur la VM du projet [fiche ; déduit].

**Man pages / docs** : le sujet (R1), la fiche (R2), R3 et R6 pour le vocabulaire.

**Expériences**
1. Lire le sujet, puis écrire **avant de construire** la liste des contrôles de la fiche (2.1) sous forme de commandes à lancer en fin de projet (`docker compose ps`, `docker network ls`, `docker volume inspect`, `curl` sur 80 et 443…). [à faire par l'étudiant]
2. `docker compose config` sur un compose jouet de deux services (B01) : lire ce que compose ajoute de lui-même (nom de projet, réseau, `depends_on` développé). [testé B01]
3. `uname -r` dans un conteneur Debian 12 : le noyau n'est pas celui de Debian (B25). Prédire avant. [testé B25]

**Atelier interactif** : « La carte de la pile ». Le schéma du sujet (trois conteneurs, deux volumes, un réseau, un port) à reconstituer en glissant des étiquettes (`443`, `9000`, `3306`, « volume WordPress », « volume DB ») ; l'atelier explique chaque erreur (un deuxième port publié, un volume DB relié à NGINX). À défaut, une checklist.

**Quiz**
1. *Peut-on partir de l'image officielle `nginx` du Docker Hub ?* **Non** : seules Alpine et Debian sont permises.
2. *Où doivent se trouver le compose et les Dockerfiles ?* Dans `srcs/` ; le `Makefile` à la racine.
3. *Combien de ports la pile publie-t-elle vers l'extérieur dans la partie obligatoire ?* **Un**, 443, par NGINX.
4. *Le bonus est-il évalué si le reboot de la VM fait perdre les données ?* **Non** : l'obligatoire n'est pas parfait.

**Défi modification en soutenance** : « Ajoute au projet un quatrième service jouet (un conteneur qui écrit l'heure toutes les minutes dans ses logs sans boucle infinie dans son script) et montre-le dans `docker compose ps` » ; ou « change le domaine pour `login.42.paris` et dis tout ce qui doit changer ».

**Ce qu'on ne montre pas** : un ordre de travail qui ressemble à une procédure de montage (« d'abord tel Dockerfile, puis telle ligne du compose »).

**Ressources** : R1, R2, R3, R6.

---

### Concept 2 : Image, conteneur, couches : un conteneur n'est pas une VM

**À comprendre**
1. Une **VM** émule une machine : son propre noyau, son système complet (init, services). Un **conteneur** est un groupe de processus de l'hôte, isolés (espaces de noms) et limités, qui voient leur propre système de fichiers ; ils tournent **sur le noyau de l'hôte** [R3 ; déduit]. Au banc : Debian 12.15 dans le conteneur, noyau `6.12.69-linuxkit` (celui de la VM de Docker Desktop, compilé par le gcc d'Alpine), `/boot` vide, 4 processus, pas de systemd en PID 1 [testé B25, B26]. Renvoi : born2beroot `machine-virtuelle-et-debian` pour la VM.
2. Conséquences pour le README (« Virtual Machines vs Docker ») : démarrage en une fraction de seconde, pas de noyau à installer, isolation plus faible qu'une VM, pas d'init complet ; et pour le projet : la VM du sujet **contient** Docker [déduit].
3. Une **image** est un système de fichiers figé, fait de **couches** (une par instruction qui modifie des fichiers) et de métadonnées (`CMD`, `ENV`…) ; un **conteneur** est une image + une couche **inscriptible** + un processus. Ce qu'un conteneur écrit ne touche pas l'image et disparaît avec `docker rm` [testé H01].
4. **Cache** : `docker build` réutilise une couche si l'instruction et ses entrées n'ont pas changé ; dès qu'une étape change, toutes les suivantes sont refaites [testé H02 ; R5]. D'où l'ordre : ce qui change souvent en dernier ; `apt-get update` et `apt-get install` dans le même `RUN` [R4].
5. **Tags** : `FROM alpine` = `FROM alpine:latest` ; le sujet interdit `latest` ; hadolint signale les deux (DL3006, DL3007) [testé B06 ; sujet]. Une image construite par compose sans `image:` reçoit le tag `latest` (concept 4) [hôte H11].
6. **« Penultimate stable »** : avant-dernière version stable **au moment où l'on regarde**. Ce jour : Debian 12 (13 est stable) ; Alpine 3.23 (3.24 est la dernière publiée, 3.25 en préparation). À la date de la v5.3 : Alpine 3.22 [lu ; déduit, §2.3]. La fiche attend une version écrite dans `FROM` [fiche].
7. « It is then forbidden to pull ready-made Docker images » : `FROM debian:…` ou `FROM alpine:…` est permis, `FROM nginx:…` ne l'est pas [sujet].

**Man pages / docs** : R3 (`FROM`, « Understand how CMD and ENTRYPOINT interact » plus tard), R4 (« Decouple applications », « apt-get »), R5, R20 ; `docker image history --help`.

**Expériences**
1. `uname -r; cat /etc/debian_version; ls -A /boot | wc -l; ps -e --no-headers | wc -l` → `6.12.69-linuxkit` (motif `linuxkit|[0-9]+\.[0-9]+`), `12.15`, `0`, une poignée de processus. [testé B25]
2. `systemctl status nginx` → « System has not been booted with systemd as init system (PID 1). Can't operate. » [testé B26]
3. hadolint sur trois `FROM` (`alpine`, `alpine:latest`, `alpine:3.23.8`) : DL3006, DL3007, rien. [testé B06]
4. Sur sa VM : `docker run --name inception-essai alpine:3.23.8 sh -c "echo salut > /note.txt"`, puis `docker diff inception-essai`, puis `docker run --rm alpine:3.23.8 cat /note.txt` ; nettoyage `docker rm inception-essai`. Sortie : `A /note.txt`, puis « can't open '/note.txt' ». [hôte H01, `verif: null`]
5. Sur sa VM : un Dockerfile jouet (`FROM alpine:3.23.8`, `RUN echo un > /un.txt`, `COPY deux.txt /deux.txt`, `CMD ["cat", "/un.txt", "/deux.txt"]`), construit deux fois (`--progress=plain`) : `CACHED` partout ; modifier `deux.txt` : seule l'étape `COPY` est refaite. `docker history` : une ligne par instruction. [hôte H02, `verif: null`]

**Atelier interactif** : « La pile de calques ». Les instructions d'un Dockerfile jouet empilées en couches ; modifier une ligne colore en rouge cette couche et toutes celles du dessus (« à reconstruire ») ; un bouton « lancer un conteneur » pose une couche transparente inscriptible qui disparaît au `docker rm`. À défaut, l'expérience 5 en étapes.

**Quiz**
1. *Un conteneur Debian sur un hôte Alpine : quel noyau ?* Celui de **l'hôte**.
2. *Un conteneur écrit un fichier. Un autre conteneur de la même image le voit-il ?* **Non**.
3. *Je modifie la 2e instruction d'un Dockerfile de 6 : combien d'étapes sont refaites ?* La 2e et **toutes les suivantes**.
4. *`FROM debian` sans tag : quel tag ?* **`latest`**, interdit.

**Défi modification en soutenance** : « Change la version de base d'un de tes Dockerfiles et dis ce qui est reconstruit » ; « montre avec une commande la taille de chaque couche de ton image NGINX ».

**Ce qu'on ne montre pas** : un Dockerfile d'un service du sujet, même réduit au `FROM`.

**Ressources** : R3, R4, R5, R20, R25, R27 (born2beroot).

---

### Concept 3 : Écrire un Dockerfile : `CMD`, `ENTRYPOINT` et PID 1

**À comprendre**
1. Un conteneur vit tant que **son processus principal** vit ; ce processus a le PID 1 dans le conteneur [R3 ; hôte H03].
2. **Forme exec** `CMD ["prog", "arg"]` : `prog` est lancé tel quel. **Forme shell** `CMD prog arg` : Docker lance `/bin/sh -c "prog arg"` (enregistré `["/bin/sh","-c","…"]`) [hôte H04 ; R3]. Selon le shell de l'image, `sh` reste PID 1 ou se remplace par la commande : BusyBox (Alpine) se remplace pour **une** commande, pas pour deux ; `dash` (Debian 12) ne se remplace pas [hôte H04 ; testé B08].
3. **PID 1 et les signaux** : « Only signals for which the "init" process has established a signal handler can be sent to the "init" process by other members of the PID namespace » [R15]. `docker stop` envoie SIGTERM, attend (10 s par défaut pour un conteneur Linux [man `docker container stop`]), puis SIGKILL. Un PID 1 sans gestionnaire (`sleep`, un `sh` qui attend) n'est arrêté qu'au SIGKILL : `ExitCode=137` après tout le délai ; avec `--init` (un petit init qui relaie), 0,16 s et `143` [hôte H03, H04]. Renvoi : minitalk `signaux-et-kill`, minishell `signals`.
4. **Démons** : beaucoup de serveurs, lancés sans option, **se détachent** (fork, le parent rend la main, l'enfant continue) : au banc, `nginx -c jouet.conf` et `php-fpm8.2 -y jouet.conf` rendent la main avec le code 0, et leur processus maître a pour parent PID 1 [testé B09, B17]. Dans un conteneur, si la commande principale rend la main, le conteneur **s'arrête** : `crond` → `Exited (0)` ; `crond -f` → `Up` [hôte H05]. `mariadbd`, lui, ne se détache pas : lancé avec `&`, son parent reste le shell, pas PID 1 [testé B27]. Comment garder **chaque service du sujet** au premier plan : à chercher dans sa documentation (§5.B.6).
5. **Pourquoi `tail -f` et ses cousins sont interdits** : avec `sh -c "service & tail -f /dev/null"`, PID 1 est `tail`, le service un enfant. Le service meurt : il reste **zombie** (`Z`, `tail` ne récolte pas ses enfants), plus rien ne répond, mais le conteneur reste `Up` et la politique de redémarrage **ne voit rien** (`RestartCount=0`) [hôte H06]. Même chose pour `sleep infinity`, `while true`, `bash` en dernier [sujet ; déduit].
6. **Script d'entrée** : permis par la fiche (« If the entrypoint is a script … ensure it runs no program in background ») ; un script reste PID 1 tant qu'il tourne : ce que fait sa **dernière** ligne décide de qui sera PID 1 et de qui recevra SIGTERM [fiche ; déduit]. Le mot-clé qui remplace le shell par un programme est un builtin POSIX (`exec`, renvoi : minishell `execve`) ; la page le nomme comme mécanisme du shell, sans l'écrire dans un script d'entrée (§5.B.6).
7. `CMD` et `ENTRYPOINT` ensemble : `ENTRYPOINT` est la commande, `CMD` ses arguments par défaut ; « The shell form of ENTRYPOINT ignores any CMD or docker run command line arguments » [R3].

**Man pages / docs** : R3 (« Shell and exec form », « ENTRYPOINT », « Understand how CMD and ENTRYPOINT interact »), R15 (paragraphe sur les signaux du processus init), R16, `docker run --help` (`--init`).

**Expériences**
1. `sh -c "ps -o pid,ppid,comm"` puis `sh -c "ps -o pid,ppid,comm; true"` puis `bash -c "ps -o pid,ppid,comm"` : avec `dash`, `sh` reste parent de `ps` dans les deux cas ; avec `bash`, `ps` remplace le shell. Prédire avant. [testé B08]
2. `nginx -c` sur une config jouet (B09) : « nginx a rendu la main, code 0 », puis `ps` : `nginx: master process` a pour PPID **1**. Question : dans un conteneur dont c'est la commande principale, que se passe-t-il au moment où nginx rend la main ? [testé B09]
3. Sur sa VM : `docker run -d --name inception-pid1 alpine:3.23.8 sleep 300`, `time docker stop -t 3 inception-pid1`, `docker inspect -f '{{.State.ExitCode}}' inception-pid1` ; puis la même chose avec `--init`. Sorties : ~3 s et `137`, puis ~0,2 s et `143`. Nettoyage : `docker rm inception-pid1`. [hôte H03, `verif: null`]
4. Sur sa VM : `crond` contre `crond -f` comme commande d'un conteneur Alpine : `Exited (0)` contre `Up`. [hôte H05, `verif: null`]
5. Sur sa VM : le contournement `sh -c "nc -lk -p 8080 -e echo bonjour & tail -f /dev/null"` avec `--restart on-failure`, puis `docker exec … kill -9 <pid de nc>` : `ps -o pid,stat,comm` montre `Z nc`, `nc 127.0.0.1 8080` échoue, `docker ps` dit `Up`, `RestartCount=0`. [hôte H06, `verif: null`]
6. hadolint sur un `CMD` en forme shell : DL3025 « Use arguments JSON notation for CMD and ENTRYPOINT arguments ». [testé B07]

**Atelier interactif** : « Qui est PID 1 ? ». On choisit une forme (`CMD ["sleep","300"]`, `CMD sleep 300`, `CMD sh -c "sleep 300; echo fin"`, `ENTRYPOINT` script, `tail -f`) et une image (Alpine, Debian) ; l'arbre de processus s'affiche ; un bouton `docker stop` montre qui reçoit SIGTERM, le délai, le code de sortie ; un bouton « le service plante » montre si le conteneur s'arrête (et redémarre) ou reste `Up` avec un zombie. Toutes les combinaisons viennent de H03 à H06. À défaut, les expériences 3 à 5 en étapes.

**Quiz**
1. *`CMD sleep 300` dans une image Debian : qui est PID 1 ?* **`sh`** (dash), `sleep` est son enfant.
2. *Pourquoi `docker stop` met-il 10 s à arrêter `sleep 300` ?* PID 1 sans gestionnaire de SIGTERM : il attend SIGKILL.
3. *Un serveur qui se détache est la commande principale du conteneur. État du conteneur ?* **Arrêté** (Exited 0).
4. *Avec `tail -f /dev/null` en PID 1, le service meurt : le conteneur redémarre-t-il ?* **Non**, il reste `Up`.
5. *`docker stop` donne `ExitCode=137` : quel signal a tué le processus ?* **SIGKILL** (128 + 9).

**Défi modification en soutenance** : « Ton conteneur NGINX : montre qui est PID 1, puis arrête-le et dis en combien de temps et avec quel code de sortie » ; « fais écrire une ligne dans les logs du conteneur au moment où il reçoit `docker stop` ».

**Ce qu'on ne montre pas** : la ligne `CMD`/`ENTRYPOINT` d'un service du sujet ; l'option ou la directive qui garde NGINX, PHP-FPM ou MariaDB au premier plan ; un script d'entrée, même jouet, qui démarre un service puis en lance un autre (§5.C).

**Ressources** : R3, R15, R16, R25, R27 (minitalk, minishell).

---

### Concept 4 : docker compose : services, noms, ordre et redémarrage

**À comprendre**
1. Compose lit un fichier qui décrit des **services** (un conteneur chacun, construit avec `build:` ou tiré avec `image:`), des **réseaux** et des **volumes**, et crée tout avec un **nom de projet** en préfixe [R6, R8 ; testé B01].
2. `docker compose config` écrit la forme complète **sans démon** : `name: jouet`, réseau `jouet_default` ajouté même sans clé `networks:`, `depends_on` développé en `condition: service_started`, chemins absolus [testé B01, B04]. C'est le premier réflexe pour relire son compose.
3. **Nom du projet** = nom du dossier du compose, sauf `-p`/`name:` : un compose dans `srcs/` donne `srcs_default`, `srcs_pages` [testé B04]. **Nom des images** : un service `build:` sans `image:` donne `<projet>-<service>` (`jouet-toile`), tag **`latest`** [testé B01 ; hôte H11]. Le sujet : « Each Docker image must have the same name as its corresponding service » ; la fiche le contrôle. Comment l'obtenir : question (R6, clé `image`).
4. **`depends_on`** ne règle que l'**ordre de démarrage** : « Compose does not wait until a container is "ready", only until it's running. » [R7]. Au banc de l'hôte, un client qui dépend d'un serveur lent échoue (`client exit=1`) [hôte H11]. Attendre, réessayer, `healthcheck` : choix de l'étudiant (R7).
5. **`restart`** : `no` (défaut), `on-failure[:n]`, `always`, `unless-stopped` [R11]. Un arrêt **manuel** (`docker stop`, `docker kill`) n'est pas un crash : pas de redémarrage [hôte H07 ; R11]. `restart: toujours` passe `docker compose config` mais échoue à `docker compose up` (« unknown policy ») [testé B04 ; hôte H15]. « Your containers have to restart in case of a crash » : choisir et justifier [sujet].
6. **Image avec ou sans compose** (question de la fiche) : `docker build`/`docker run` font la même chose à la main ; compose ajoute le nom de projet, le réseau par défaut, l'ordre, les noms, et un seul fichier pour tout [déduit ; R6].
7. **Le Makefile** « has to build the Docker images using docker-compose.yml » : il appelle compose ; c'est aussi lui qui prépare ce que compose ne crée pas (dossiers de l'hôte) [sujet ; déduit]. `down` garde les volumes, `down -v` les supprime [hôte H11].

**Man pages / docs** : R6 (`build`, `image`, `depends_on`, `restart`), R7, R8, R11, `docker compose config --help` (`--images`, `--services`).

**Expériences**
1. Compose jouet de deux services (`toile` en `build:`, `horloge` en `image: alpine:3.23.8`) dans un dossier `jouet` : `docker compose -f jouet/compose.yaml config`, puis `config --images` → `alpine:3.23.8`, `jouet-toile`. Prédire le nom du réseau avant. [testé B01]
2. Le même dans un dossier `srcs` : `name: srcs`, `srcs_default`, volume `srcs_pages`. [testé B04]
3. `restart: toujours` : `docker compose config` → exit 0. Prédire ce que fera `up` : « invalid restart policy: unknown policy 'toujours' ». [testé B04 ; hôte H15 pour `up`]
4. Sur sa VM : le compose jouet `serveur`/`client`/`horloge` (H11), `docker compose -p inception-essai up -d --build`, puis `logs client` (`client exit=1`), `ps -a`, `docker images` (`inception-essai-horloge:latest`), `down`, `docker volume ls`, `down -v`. [hôte H11, `verif: null`]
5. Sur sa VM : quatre conteneurs `alpine:3.23.8` avec `--restart` `on-failure:2` (`exit 3`), `always` (`exit 0`), `unless-stopped` puis `docker stop`, `always` puis `docker kill` : relever `RestartCount` et `Status`. [hôte H07, `verif: null`]

**Atelier interactif** : « Le chef d'orchestre ». Trois services jouets sur une ligne de temps ; on règle `depends_on` et le temps de démarrage de chacun ; « up » montre qui démarre quand et qui échoue faute de serveur prêt ; un bouton « crash » et un bouton « docker stop » montrent l'effet de chaque politique `restart`. À défaut, les expériences 4 et 5 en étapes.

**Quiz**
1. *Compose dans `srcs/`, aucun `-p` : préfixe des volumes ?* **`srcs_`**.
2. *Service `toile` avec `build:` seulement, projet `jouet` : nom de l'image ?* **`jouet-toile`**, tag `latest`.
3. *`depends_on: [serveur]` : compose attend-il que `serveur` accepte des connexions ?* **Non**, seulement qu'il soit lancé.
4. *`restart: always` et je fais `docker stop` : le conteneur redémarre-t-il tout de suite ?* **Non**.
5. *`docker compose down` supprime-t-il les volumes nommés ?* **Non** (`-v` oui).

**Défi modification en soutenance** : « Ajoute une règle au Makefile qui affiche l'état des services » ; « change la politique de redémarrage d'un service et montre la différence avec un crash simulé ».

**Ce qu'on ne montre pas** : un compose avec les services du sujet, même en squelette (noms, `build`, `depends_on`) ; le contenu du Makefile du projet.

**Ressources** : R6, R7, R8, R11.

---

### Concept 5 : Réseaux Docker : se trouver par le nom, n'ouvrir qu'un port

**À comprendre**
1. Chaque conteneur a sa propre pile réseau (son `lo`, ses interfaces) ; un **réseau bridge** est un commutateur virtuel dans l'hôte, avec une plage privée (172.17.0.0/16 pour le bridge par défaut, 172.19.0.0/16 pour un réseau créé ici) [hôte H08]. Renvoi : NetPractice `plages-privees-reservees`, `masque-et-cidr`.
2. **Réseau créé** (par `docker network create` ou par compose) : un DNS intégré (`nameserver 127.0.0.11`) résout le **nom** des conteneurs (et, dans compose, des services). **Bridge par défaut** : pas de résolution de nom, « bad address », seulement l'adresse IP [hôte H08 ; R12]. Les adresses peuvent changer d'un démarrage à l'autre : on se parle par le nom [R12 ; déduit].
3. Deux réseaux différents ne se voient pas : pas de réponse, « Operation timed out » [hôte H08, H16].
4. `--link` et `links:` sont l'ancien moyen de se trouver sur le bridge par défaut, « considered legacy » [R12] ; interdits par le sujet. Compose crée toujours un réseau par défaut ; le sujet exige quand même la **ligne** `networks` [testé B01 ; sujet ; fiche].
5. **`network_mode: host`** : le conteneur partage la pile réseau de l'hôte (pas d'isolement, pas de DNS de Docker, ports ouverts directement) ; interdit ; rien ne le refuse techniquement [testé B05 ; sujet]. Comparaison « Docker Network vs Host Network » du README.
6. **Ports** : `ports:` publie un port vers l'hôte ; `expose`/`EXPOSE` ne fait que documenter ; un conteneur du même réseau joint n'importe quel port qui écoute [hôte H08, H09]. « The only entrypoint … via the port 443 only » = un seul `ports` dans la pile [sujet ; déduit].
7. **Écouter sur la bonne adresse** : un serveur qui écoute sur `127.0.0.1` dans son conteneur n'est joignable que depuis **ce** conteneur : depuis un autre conteneur du même réseau, « Connection refused » ; le même serveur sur toutes les adresses répond [hôte H16]. C'est le cas de MariaDB par défaut (B21). Renvoi : webserv `sockets-tcp`.
8. **`login.42.fr`** : un nom qui doit pointer vers l'IP locale ; `/etc/hosts` de la VM ; au banc, `127.0.0.1 jouet.test` dans `/etc/hosts` suffit pour `getent hosts` et `curl` [testé B15].

**Man pages / docs** : R12, `docker network --help`, `hosts(5)`, `getent(1)`.

**Expériences**
1. `echo "127.0.0.1 jouet.test" >> /etc/hosts; getent hosts jouet.test` → `127.0.0.1 jouet.test`. [testé B15]
2. `docker compose config` d'un compose avec `network_mode: host` et `links:` : accepté, exit 0. Question : qui refuse ces lignes ? [testé B05]
3. Sur sa VM : un réseau `inception-essai`, un serveur `nc -lk -p 8080 -e echo bonjour` dessus, un client sur le même réseau (`nslookup`, `nc nom 8080` → `bonjour`), un client sur le bridge par défaut (« bad address »), puis par l'IP. Nettoyage : `docker rm -f`, `docker network rm`. [hôte H08, `verif: null`]
4. Sur sa VM : un port publié `-p 127.0.0.1:18080:8080` contre un port non publié ; `nc 127.0.0.1 18080` depuis la VM → `bonjour`. [hôte H09, `verif: null`]

**Atelier interactif** : « Les prises du tableau ». Des conteneurs jouets à brancher sur des réseaux (défaut, créé, host) ; un client tente « par le nom » ou « par l'adresse » ; un interrupteur `ports` sur chaque conteneur montre ce que l'extérieur peut joindre. À défaut, l'expérience 3 en étapes.

**Quiz**
1. *Deux conteneurs sur le bridge par défaut peuvent-ils se joindre par leur nom ?* **Non**.
2. *Quel serveur DNS voit un conteneur d'un réseau créé ?* **127.0.0.11**.
3. *`EXPOSE 8080` publie-t-il le port vers l'hôte ?* **Non**.
4. *Un serveur écoute sur 127.0.0.1:3306 dans son conteneur. Un autre conteneur du même réseau peut-il s'y connecter ?* **Non**.

**Défi modification en soutenance** : « Montre depuis le conteneur NGINX que le nom du conteneur WordPress se résout, et donne son adresse » ; « ajoute un deuxième réseau et montre qu'un conteneur qui n'y est pas ne joint plus les autres ».

**Ce qu'on ne montre pas** : la section `networks` du compose du projet, l'adresse ou le port que chaque service du sujet doit écouter.

**Ressources** : R12, R28, R29, R27 (NetPractice, webserv).

---

### Concept 6 : Volumes nommés, bind mounts et persistance

**À comprendre**
1. Ce qu'un conteneur écrit dans sa couche disparaît avec `docker rm` (concept 2) ; un **volume** est un stockage géré par Docker, monté dans le conteneur, qui survit au conteneur [R13 ; hôte H10].
2. **Volume nommé** : créé et rangé par Docker (`docker volume inspect` → `Mountpoint=/var/lib/docker/volumes/<nom>/_data`) ; **bind mount** : un dossier **choisi** de l'hôte monté tel quel [R13 ; hôte H10]. Comparaison imposée par le README.
3. **Premier montage** : un volume nommé **vide** reçoit une copie de ce que l'image avait à cet endroit ; un bind mount **masque** ce qu'il y avait (dossier vide → vide) ; un volume **déjà rempli** garde son contenu même si l'image change [hôte H10 ; R13 : « propagated (copied) into the volume by default », « obscured »].
4. Conséquences pour la pile [déduit] : un datadir MariaDB vide fait s'arrêter le serveur (B23) ; une configuration modifiée dans une image n'arrive pas dans un volume déjà rempli ; « Persistence! » vérifie que tout revient **après un reboot de la VM** sans réinstallation.
5. **Cycle de vie** : `docker compose down` garde les volumes, `down -v` les supprime ; la commande de nettoyage de la fiche les supprime **tous** (`docker volume rm $(docker volume ls -q)`) [hôte H11 ; fiche].
6. **Le sujet** : des **volumes nommés**, « Bind mounts are not allowed for these volumes », et des données dans `/home/login/data` ; la fiche lit `docker volume inspect` et y cherche `/home/login/data/` ; la v5.4 précise « They remain Docker named volumes, not bind mounts » [sujet ; fiche ; 1.1]. Par défaut, un volume nommé n'est **pas** dans `/home/login/data` (H10). Comment concilier ces trois phrases : **question** de la page, avec un renvoi à la documentation des pilotes de volume (R14) (§5.B.2).
7. Le schéma relie le volume WordPress à deux conteneurs (WordPress et NGINX) : un volume peut être monté dans plusieurs conteneurs à la fois [sujet ; R13].
8. Docker Desktop range ses volumes dans sa propre VM : sur un Mac, `/var/lib/docker/volumes` n'existe pas sur le disque de macOS [hôte ; à vérifier sur la VM Linux du sujet, où le chemin est sur la VM elle-même].

**Man pages / docs** : R13, R14, `docker volume --help`.

**Expériences**
1. `docker compose config` d'un service avec un volume nommé et un bind mount : `type: volume` / `type: bind`, volume renommé `srcs_pages`. [testé B04]
2. Sur sa VM : une image jouet qui contient `/donnees/image.txt` ; un volume `inception-essai` monté sur `/donnees` (le fichier apparaît), un second conteneur y retrouve ce qu'a écrit le premier ; un bind mount d'un dossier vide (rien) ; une image modifiée sur le volume déjà rempli (ancienne version). Nettoyage : `docker volume rm inception-essai`. [hôte H10, `verif: null`]
3. Sur sa VM : `docker volume inspect` d'un volume créé par compose, `docker compose down`, `docker volume ls`, `down -v`. [hôte H11, `verif: null`]
4. Prédire puis vérifier sur sa propre pile, à la fin du projet : `docker volume inspect` de chaque volume, puis reboot de la VM et `make`. [à faire par l'étudiant]

**Atelier interactif** : « Le tiroir et la vitre ». Un conteneur avec un dossier `/donnees` ; on y branche « rien », « volume nommé vide », « volume nommé plein », « bind mount vide » ; l'atelier montre ce que voit le conteneur, puis ce qui reste après `docker rm`, `down`, `down -v`, et la commande de nettoyage de la fiche. À défaut, l'expérience 2 en étapes.

**Quiz**
1. *Un volume nommé vide est monté sur un dossier non vide de l'image : que voit le conteneur ?* Le contenu **de l'image**, copié dans le volume.
2. *Même chose avec un bind mount d'un dossier vide ?* Un dossier **vide**.
3. *`docker compose down` : les données de la base survivent-elles ?* **Oui** (le volume reste).
4. *Où Docker range-t-il un volume nommé par défaut ?* `/var/lib/docker/volumes/<nom>/_data`.

**Défi modification en soutenance** : « Ajoute un fichier dans le volume WordPress depuis la VM et montre-le depuis le conteneur NGINX » ; « montre où sont physiquement les fichiers de la base sur la VM ».

**Ce qu'on ne montre pas** : la déclaration des volumes du projet ; les options de pilote qui placent un volume nommé dans un dossier de l'hôte (§5.B.2).

**Ressources** : R13, R14, R2.

---

### Concept 7 : NGINX et TLS 1.2/1.3 : certificat, versions, port 443

**À comprendre**
1. **TLS** chiffre la connexion et permet au client de vérifier l'identité du serveur grâce à un **certificat** (clé publique + nom + signature) ; la **clé privée** reste sur le serveur [R18, R19]. HTTPS = HTTP dans TLS, port 443 par convention.
2. **Auto-signé** : le certificat est signé par sa propre clé (`subject` = `issuer`) ; il chiffre, mais aucun tiers ne garantit l'identité : `openssl verify` → « error 18 … self-signed certificate », `curl` → erreur 60 sans `-k`, le navigateur avertit [testé B12, B15]. La fiche l'accepte (« doesn't have to be recognized ») [fiche].
3. **Versions** : TLS 1.0 et 1.1 sont dépréciés (RFC 8996) ; le sujet n'accepte que 1.2 et 1.3 [R19 ; sujet]. `openssl s_client -tls1_2` / `-tls1_3` forcent une version et affichent celle négociée [testé B13].
4. **Ce que prouve un refus** : sur Debian 12, OpenSSL 3.0 **refuse déjà** TLS 1.0/1.1 au niveau de sécurité par défaut, même face à un serveur qui ne restreint rien (B13) ; ils passent si on baisse le niveau des deux côtés (B14). Démontrer « 1.2 ou 1.3 seulement » demande donc de **lire la configuration** en plus de tester [testé ; déduit]. Même résultat avec NGINX 1.22.1 et la ligne `ssl_protocols` de Debian, qui cite pourtant TLSv1 et TLSv1.1 : refusés tant que le niveau de sécurité n'est pas baissé dans la config [testé B28, config non reproduite, §5.B.16].
5. **La config par défaut de Debian** : `ssl_protocols TLSv1 TLSv1.1 TLSv1.2 TLSv1.3;` dans `nginx.conf`, et un site `default` qui écoute le port **80** [testé B11]. `nginx -T` montre la configuration réellement chargée, `include` compris.
6. **Structure d'une config NGINX** (sur un jouet qui sert une phrase en HTTP) : contextes `events`, `http`, `server`, directive `listen`, `return` ; `nginx -t` valide et donne fichier et ligne d'une erreur (souvent la ligne **après** un `;` oublié) [testé B09, B10]. Renvoi : webserv `fichier-de-configuration`.
7. **http refusé** : la fiche essaie `http://login.42.fr` (port 80) et attend « cannot connect » : rien ne doit écouter en clair, ni être publié sur 80 [fiche ; testé B15 : « Couldn't connect to server »].
8. Ce que la page laisse en **questions** : quelles directives NGINX activent TLS et limitent les versions (module SSL, nommé sans lien, §5.B.7), où ranger certificat et clé dans l'image, avec quel nom (CN) pour `login.42.fr` (§5.C).

**Man pages / docs** : R17 (beginners guide **nommé, non lié**, §5.D.2 ; `ngx_http_ssl_module` **nommé, non lié**, §5.B.7), R18 (`openssl-req`, `openssl-s_client`, `SSL_CTX_set_security_level` : niveau **2** par défaut sur Debian 12, non fixé par `openssl.cnf` [testé : RSA 1024 refusée au défaut et à `@SECLEVEL=2`, acceptée à `@SECLEVEL=1` ; RSA 2048 refusée à `@SECLEVEL=3`] ; signatures SHA-1/MD5 interdites dès le niveau 1 [man]), R19 (RFC 8996, résumé).

**Expériences**
1. `openssl req -x509 -newkey rsa:2048 -nodes -keyout jouet.key -out jouet.crt -days 30 -subj "/CN=jouet.test"`, puis `openssl x509 -noout -subject -issuer -dates`, `ls -l` (clé en `-rw-------`), `openssl verify jouet.crt` → erreur 18. [testé B12]
2. `openssl s_server` jouet sur `127.0.0.1:8443` (sans aucune option de version), puis `s_client` en `-tls1`, `-tls1_1`, `-tls1_2`, `-tls1_3` : échec, échec, `TLSv1.2`, `TLSv1.3`. Prédire avant ; puis lire pourquoi (R18 : niveau 2 par défaut sur Debian 12 [testé], SHA-1/MD5 interdits dès le niveau 1 [man]). La version négociée se lit sur `Protocol  :` (ou `Protocol version:` avec `-brief`), pas sur la ligne `New, …`. [testé B13]
3. Le même avec `-cipher "DEFAULT:@SECLEVEL=0"` des deux côtés : TLS 1.1 passe. Conclusion à écrire par l'étudiant. [testé B14]
4. `curl` : sans `-k` (erreur 60), avec `-kv` (« SSL connection using TLSv1.3 », `subject: CN=jouet.test`), en `http://` sur le port TLS (erreur 52), sur le port 80 vide (erreur 7). [testé B15]
5. `grep -n ssl_ /etc/nginx/nginx.conf` et le site `default` de Debian : la ligne qui cite TLSv1 et TLSv1.1, le `listen 80`. [testé B11]
6. `nginx -t` sur une config jouet correcte, puis avec un `;` oublié et une faute de frappe. [testé B09, B10]

**Atelier interactif** : « La poignée de main ». Un client et un serveur avec chacun une liste de versions cochables et un curseur « niveau de sécurité » ; « connecter » montre la version choisie ou l'alerte, et le certificat (auto-signé, nom) ; un bouton « http:// » montre la réponse vide ou la connexion refusée. Toutes les combinaisons viennent de B13 à B15. À défaut, les expériences 2 à 4 en étapes.

**Quiz**
1. *Un certificat auto-signé chiffre-t-il la connexion ?* **Oui** ; il ne prouve pas l'identité.
2. *Sur Debian 12, `openssl s_client -tls1_1` échoue contre un NGINX dont la config cite encore `TLSv1.1`. Cela prouve-t-il que la config interdit TLS 1.1 ?* **Non** : OpenSSL le refuse de lui-même au niveau de sécurité par défaut (B13, B28).
3. *Quel port écoute le site `default` de NGINX sur Debian ?* **80**.
4. *`curl https://…` sans `-k` sur un auto-signé : résultat ?* Erreur **60** (certificat non vérifié).

**Défi modification en soutenance** : « Montre en ligne de commande la version de TLS négociée avec ton site » ; « régénère ton certificat avec une durée de 7 jours et montre la nouvelle date d'expiration sans redémarrer autre chose que NGINX ».

**Ce qu'on ne montre pas** : un bloc `server` TLS, les directives `ssl_certificate`, `ssl_certificate_key`, `ssl_protocols` écrites dans une config, `fastcgi_pass` ; la commande `openssl` avec le CN `login.42.fr` (la page garde `jouet.test`).

**Ressources** : R17, R18, R19, R27 (webserv).

---

### Concept 8 : MariaDB : le serveur, son datadir, ses comptes, son réseau

**À comprendre**
1. **`mariadbd`** est le serveur ; il ne se détache pas (son parent reste le shell qui l'a lancé) [testé B27] ; le client `mariadb` s'y connecte par le **socket Unix** (`/run/mysqld/mysqld.sock`) ou par **TCP** (port 3306) [testé B20, B21]. Lancé en root sans `--user`, il refuse : « Please consult the MariaDB Documentation to find out how to run mariadbd as root! » [testé B24].
2. **Le datadir** (`/var/lib/mysql`) contient les bases **et** les tables système (comptes, droits). Sur Debian 12, le paquet `mariadb-server` l'**initialise à l'installation** : l'image en contient déjà un (`mysql/`, `debian-10.11.flag`…) [testé B20]. Sur un datadir **vide**, le serveur crée ses fichiers InnoDB puis s'arrête : « Can't open and lock privilege tables: Table 'mysql.db' doesn't exist », exit 1 [testé B23].
3. **Réseau** : Debian fixe `bind-address = 127.0.0.1` (`50-server.cnf`) ; le serveur n'écoute que le loopback (`127.0.0.1:3306`), `skip_networking OFF` [testé B20, B21, B22]. Un client d'un autre conteneur arrive par le réseau Docker : refusé. « By default, for security, many MariaDB packages bind to 127.0.0.1 » [R23].
4. **Comptes** : un compte est un couple `'utilisateur'@'hôte'` ; le message d'erreur le montre (« Access denied for user 'root'@'localhost' ») [testé B22 ; R23]. Comptes d'une installation neuve : `mariadb.sys`, `mysql`, `root`, tous `@localhost` [testé B21].
5. **`root` par le socket** : « IDENTIFIED VIA mysql_native_password USING 'invalid' OR unix_socket » : root du **système** connecté par le socket entre sans mot de passe ; par TCP, la même commande échoue (ERROR 1698) ; un autre utilisateur système est refusé (ERROR 1045) [testé B22 ; R23]. « Ça marche sans mot de passe dans le conteneur » ne dit rien de l'accès depuis WordPress.
6. **Une seule initialisation** : la base et ses comptes doivent exister **avant** que WordPress s'y connecte, et ne pas être recréés à chaque démarrage (le volume persiste, concept 6) [déduit]. Comment et quand le faire : **question** (§5.C).
7. **En soutenance** : « explain you how to login into the database. Verify that the database is not empty » : savoir se connecter (`docker compose exec`, client `mariadb`, quel compte) et lister bases et tables [fiche].

**Man pages / docs** : R23 (`unix_socket`, paragraphes `bind-address` et `skip-networking`, `CREATE USER` pour la syntaxe `'user'@'host'`), `mariadbd --help --verbose`, `my_print_defaults(1)`.

**Expériences**
1. `ls /var/lib/mysql`, `grep -rn bind-address /etc/mysql/`, `my_print_defaults mysqld` : datadir déjà rempli, `--bind-address=127.0.0.1`. [testé B20]
2. Démarrer `mariadbd --user=mysql &`, attendre `mariadb-admin ping` (« mysqld is alive »), puis `ss -tln` (`127.0.0.1:3306`), la liste des comptes et des bases. [testé B21 ; durée : voir §5.A.8]
3. `SHOW CREATE USER root@localhost`, puis `mariadb` par le socket (`root@localhost`), par `-h 127.0.0.1` (ERROR 1698), en `nobody` (ERROR 1045). Prédire chaque ligne. [testé B22]
4. `mariadbd --datadir=` un dossier vide : erreur fatale sur `mysql.db`. Question : que fera un conteneur avec `restart` dont le datadir est un volume vide ? [testé B23]
5. `mariadbd` sans `--user` en root : refus. [testé B24]

**Atelier interactif** : « Qui frappe à la porte ? ». Un serveur avec `bind-address` réglable (`127.0.0.1`, autre) et une liste de comptes `'user'@'hôte'` en lecture ; des clients (même conteneur par socket, même conteneur par TCP, autre conteneur) frappent ; l'atelier dit : connexion refusée (réseau), « Access denied » (compte), ou entrée. Il ne propose pas de créer de compte. À défaut, l'expérience 3.

**Quiz**
1. *Sur Debian 12, quelle adresse écoute MariaDB par défaut ?* **127.0.0.1**.
2. *`mariadb -u root` marche sans mot de passe dans le conteneur. Pourquoi ?* Plugin **`unix_socket`** : root du système par le socket.
3. *Même commande avec `-h 127.0.0.1` ?* **Refusée** (ERROR 1698).
4. *Datadir vide : le serveur démarre-t-il ?* **Non** (tables de droits absentes).

**Défi modification en soutenance** : « Connecte-toi à la base depuis le conteneur WordPress avec le compte de WordPress et liste les tables » ; « montre depuis la VM quelle adresse et quel port écoute ta MariaDB ».

**Ce qu'on ne montre pas** : `CREATE DATABASE`, `CREATE USER`, `GRANT`, `ALTER USER` avec des valeurs, même jouets ; `mariadb-install-db` ; un script d'initialisation ou de premier démarrage ; la valeur de `bind-address` à mettre (§5.C, §5.B.7).

**Ressources** : R23, R13, R27 (webserv `sockets-tcp`).

---

### Concept 9 : WordPress et PHP-FPM : NGINX ne parle pas PHP

**À comprendre**
1. NGINX sert des fichiers et **relaie** ; il n'exécute pas PHP. Pour une page `.php`, il envoie une requête **FastCGI** à PHP-FPM, avec des **paramètres** (dont le chemin du script) ; PHP-FPM exécute le script et renvoie la réponse [R17, R22]. Renvoi : webserv `cgi` (CGI, même idée, un processus par requête).
2. **PHP-FPM** = un processus maître + des **pools** de workers ; chaque pool écoute un socket Unix ou une adresse TCP (`listen`) [R21 ; testé B16, B17]. Sur Debian 12, le pool `www` écoute **`/run/php/php8.2-fpm.sock`** : un fichier, pas un port [testé B16, B19]. Le schéma du sujet montre **9000** entre NGINX et WordPress [sujet]. Quelle valeur de `listen`, sur quelle adresse : **question** (rappel concept 5 : 127.0.0.1 ne sort pas du conteneur).
3. **`SCRIPT_FILENAME`** : le chemin du script, **vu par PHP-FPM**. Sans lui, ou si le fichier n'existe pas chez PHP-FPM : « Primary script unknown », `Status: 404`, « File not found. » [testé B17]. D'où le volume WordPress monté dans les deux conteneurs (schéma) [sujet ; déduit].
4. **`clear_env`** : par défaut, les workers ne voient **pas** l'environnement du processus php-fpm (`getenv` → `false`) ; ils voient les paramètres FastCGI de la requête ; « Default value: Yes. » [testé B18 ; R21]. Une variable d'environnement donnée au conteneur n'arrive donc pas d'elle-même au code PHP (§5.B.8).
5. **php-fpm se détache** par défaut (`daemonize`, R21) : même question que le concept 3 [testé B17, B19].
6. **WordPress** : des fichiers PHP + une base. Il doit savoir où est la base, sous quel compte, et ses clés (`wp-config.php`, R24) ; tant qu'il n'est pas installé, il affiche la page d'installation, que la fiche ne doit **jamais** voir [fiche ; R24]. Comment l'installer et le configurer sans passer par le navigateur, avec deux comptes dont un administrateur sans « admin » : **question** (§5.C).
7. « WordPress + php-fpm … only, without nginx » : le conteneur WordPress ne sert pas HTTP lui-même [sujet].

**Man pages / docs** : R21 (`listen`, `daemonize`, `clear_env` ; **nommée sans lien**, §5.D.2), R22 (paramètres), R17 (`ngx_http_fastcgi_module` **nommé sans lien**, pour les noms de directives : §5.D), R24 (liste des constantes de `wp-config.php`), `php-fpm8.2 -h`.

**Expériences**
1. `php-fpm8.2 -t` ; le pool `www` de Debian sans commentaires : `listen = /run/php/php8.2-fpm.sock`, `pm = dynamic` ; les lignes commentées `;listen.allowed_clients`, `;clear_env = no`. [testé B16]
2. Lancer php-fpm avec sa config par défaut, puis `ss -xl` et `ss -tln` : un socket Unix, aucun port TCP. [testé B19]
3. Un pool **jouet** `[jouet]` sur `127.0.0.1:9123` et un script `bonjour.php` qui fait un `echo` : `cgi-fcgi -bind -connect 127.0.0.1:9123` avec `SCRIPT_FILENAME` → `bonjour de PHP 8.2.35` ; sans → « Primary script unknown ». Question : que fait NGINX à la place de `cgi-fcgi` ? [testé B17]
4. Deux pools jouets (9123 par défaut, 9124 avec `clear_env = no`), `JOUET=present` dans l'environnement de php-fpm : `getenv("JOUET")` → `bool(false)` puis `string(7) "present"` ; un paramètre de la requête (`COULEUR=vert`) est vu dans les deux. [testé B18]

**Atelier interactif** : « Le guichet FastCGI ». NGINX à gauche, PHP-FPM à droite, un formulaire de paramètres FastCGI (dont `SCRIPT_FILENAME`) ; « envoyer » montre la réponse (page, ou « Primary script unknown ») ; un interrupteur « le fichier existe chez PHP-FPM » et un réglage `listen` (socket, 127.0.0.1, toutes adresses) montrent si NGINX, **dans un autre conteneur**, peut joindre le pool. À défaut, les expériences 3 et 4 en étapes.

**Quiz**
1. *NGINX peut-il exécuter un fichier PHP lui-même ?* **Non**, il passe par FastCGI.
2. *Sur Debian 12, où écoute le pool `www` de PHP-FPM par défaut ?* Sur un **socket Unix**, `/run/php/php8.2-fpm.sock`.
3. *« Primary script unknown » : quel paramètre manque ou pointe vers un fichier absent ?* **`SCRIPT_FILENAME`**.
4. *Le conteneur a `JOUET=1` dans son environnement : `getenv("JOUET")` en PHP-FPM par défaut ?* **`false`**.

**Défi modification en soutenance** : « Change le titre du site WordPress depuis la ligne de commande, sans navigateur » ; « ajoute un troisième utilisateur WordPress avec un rôle d'auteur ».

**Ce qu'on ne montre pas** : `wp-config.php`, même en partie ; les commandes `wp` (WP-CLI) ; le pool `www` modifié ; un bloc `location ~ \.php$` ; la ligne `listen` qui sert le projet (le jouet reste sur `127.0.0.1:9123`).

**Ressources** : R21, R22, R17, R24, R27 (webserv `cgi`).

---

### Concept 10 : Variables d'environnement, `.env` et secrets

**À comprendre**
1. **Deux usages de `.env`** : compose s'en sert pour **remplacer** les `${VAR}` du fichier compose (interpolation) ; `env_file:` passe un fichier de variables **au conteneur** [R9 ; testé B02, B03]. Ce sont deux mécanismes, que le même fichier peut servir.
2. **Quel `.env`** : celui du dossier du **premier fichier compose** (`-f srcs/…` → `srcs/.env`), pas celui du dossier courant ; une variable du **shell** l'emporte ; `--env-file` force un autre fichier [testé B02 ; R9].
3. **Variable absente** : avertissement « The "COULEUR" variable is not set. Defaulting to a blank string. » et valeur **vide** ; pas d'erreur [testé B02].
4. **Une variable d'environnement n'est pas secrète** : `docker compose config` l'affiche, `docker inspect` l'affiche (`Config.Env`), tout processus du conteneur la lit [testé B02, B03 ; hôte H12]. `ENV` dans un Dockerfile reste dans l'image (`docker image inspect`) ; un `ARG` passé à la construction reste dans `docker history` (`RUN |1 CODE_CADENAS=4242 …`) [hôte H13]. D'où « No password must be present in your Dockerfiles » [sujet].
5. **Secrets de compose** : un fichier de l'hôte monté **en lecture seule** dans `/run/secrets/<nom>` ; absent de `Env` ; `docker compose config` montre le chemin, pas le contenu ; le fichier garde ses droits de l'hôte [hôte H12 ; testé B03 ; R10]. Comparaison « Secrets vs Environment Variables » du README. Le programme doit **lire le fichier** : qui le lit, et quand, est une question de conception (§5.C).
6. **Git** : `.env` et les fichiers de secrets ne doivent pas être dans le dépôt ; la fiche fait **créer** le `.env` pendant l'évaluation [sujet ; fiche]. `DEV_DOC.md` doit expliquer comment les recréer [sujet].
7. **Outils** : hadolint ne repère pas un mot de passe dans `ENV` [testé B07], sauf si le nom contient un mot-clé anglais (DL3064 : `PASSWORD`, `TOKEN`, `SECRET` ; pas `KEY` ni `MOT_DE_PASSE`) [testé au banc, hadolint 2.15.1] ; `docker build --check` le repère seulement si le nom contient un mot comme `PASSWORD` (`SecretsUsedInArgOrEnv`) [hôte H14 ; R26].

**Man pages / docs** : R9 (« .env file », « local .env file versus <project directory> .env file »), R10 (première section seulement, §5.B.9), R26, `docker compose config --environment`.

**Expériences**
1. Compose jouet dans `sous/` avec `${COULEUR}`, un `.env` dans `sous/` (`vert`) et un à la racine (`rouge`) : `vert` ; avec `COULEUR=bleu` dans le shell : `bleu` ; `--env-file .env` : `rouge` ; sans `.env` : avertissement et valeur vide. Prédire chaque ligne avant. [testé B02]
2. Compose jouet `glace` avec `env_file: .env` et un secret `gout` : `docker compose config` montre `PARFUM: vanille` en clair et `file: /tmp/b/gout.txt` pour le secret. [testé B03]
3. Sur sa VM : le même compose lancé (`-p inception-essai`), `docker inspect -f '{{json .Config.Env}}'`, `cat /run/secrets/gout`, `docker inspect` des montages (`bind … -> /run/secrets/gout rw=false`). Nettoyage : `docker compose -p inception-essai down`. [hôte H12, `verif: null`]
4. Sur sa VM : un Dockerfile jouet avec `ARG CODE_CADENAS` et `ENV MOT_DE_PASSE=tournesol`, construit avec `--build-arg CODE_CADENAS=4242` : `docker history --no-trunc`, `docker image inspect`. Puis `docker build --check` avec `MOT_DE_PASSE` et avec `JOUET_PASSWORD`. [hôte H13, H14, `verif: null`]

**Atelier interactif** : « Où fuit le mot de passe ? ». Un mot de passe jouet placé au choix dans `ENV`, `ARG`, `.env` + `environment`, `env_file`, un secret ; des « commandes d'espion » (`docker history`, `docker image inspect`, `docker inspect`, `docker compose config`, `git status`) allument celles qui le voient. Toutes les réponses viennent de B02, B03, H12, H13. À défaut, un tableau à remplir par prédiction.

**Quiz**
1. *`docker compose -f srcs/docker-compose.yml up` lancé depuis la racine : quel `.env` est lu ?* **`srcs/.env`**.
2. *Une variable de `.env` est absente du fichier : compose s'arrête-t-il ?* **Non**, valeur vide et avertissement.
3. *Un `ARG` de construction est-il visible après coup ?* **Oui**, dans `docker history`.
4. *Où apparaît un secret de compose dans le conteneur ?* Dans **`/run/secrets/<nom>`**, pas dans l'environnement.

**Défi modification en soutenance** : « Change le mot de passe d'un utilisateur de la base et dis tout ce qui doit changer pour que la pile redémarre » ; « montre qu'aucun mot de passe n'est dans tes images (`docker history`, `docker image inspect`) ».

**Ce qu'on ne montre pas** : le `.env` du projet, ses noms de variables (`MYSQL_*`, `WP_*`, `DOMAIN_NAME` au-delà de la citation du sujet), la section `secrets` du compose du projet, la façon dont un service du sujet lit ses secrets.

**Ressources** : R9, R10, R26, R2.

---

## 5. Incertitudes et décisions

### 5.A Incertitudes factuelles

1. **Docker Desktop n'est pas la VM du sujet.** Les expériences [hôte] ont tourné sur Docker Desktop 4.62.0 (macOS, VM `linuxkit` arm64). Sur une VM Linux avec Docker Engine : `Mountpoint` des volumes sur le disque de la VM elle-même, ports publiés joignables depuis la VM et (selon le réseau de l'hyperviseur) depuis l'hôte, `network_mode: host` = réseau de la VM. Les mécanismes (PID 1, restart, DNS, copie au montage, secrets) ne dépendent pas de ce point [déduit] ; les chemins et l'accès depuis l'extérieur sont **[à vérifier sur une VM]**.
2. **Version de l'intra** : l'auteur a fourni la v5.3 (2026-05-06) ; une v5.4 publique (2026-08-11) change la phrase sur les volumes (1.1). Quelle version sert l'intra aujourd'hui ? **À vérifier.** Les pages citent la v5.3 et mentionnent l'ajout de la v5.4 si l'auteur le confirme (§5.B.2).
3. **Pas de banc Alpine.** Toutes les mesures « service » (nginx 1.22.1, PHP 8.2.35, MariaDB 10.11.19, OpenSSL 3.0.22) viennent de Debian 12. Sur Alpine 3.22/3.23, noms de paquets, chemins, versions et défauts diffèrent [à vérifier] ; `alpine:3.23.8` contient OpenSSL **3.5.9** (`libssl3-3.5.9-r0`) [hôte], dont le niveau de sécurité par défaut n'a pas été mesuré. Les pages le disent quand une sortie dépend de la distribution. « Penultimate » bouge avec le temps : chiffres datés du 2026-11-13 (Alpine 3.25 imminente : l'avant-dernière deviendra 3.24).
4. **Feuille de correction actuelle** : la copie publique n'a pas de date et ignore secrets, README, `USER_DOC.md`, `DEV_DOC.md` et la modification en soutenance. **À vérifier sur l'intra.**
5. **Commande de nettoyage de la fiche** : non lancée (elle détruirait les conteneurs d'autres projets sur l'hôte, dont une base Supabase). Son effet est déduit de la lecture des commandes.
6. **`always` contre `unless-stopped` après un redémarrage du démon** (et donc après le reboot de « Persistence! ») : non testé, le démon de l'hôte est partagé avec d'autres travaux ; cité depuis R11 [man].
7. **NGINX et TLS** : mesuré une fois au banc (B28) avec une config TLS **jouet** de NGINX, lancée puis jetée, **non reproduite** dans la carte (§5.C, §5.B.16) : avec le `nginx.conf` de Debian (`ssl_protocols TLSv1 TLSv1.1 TLSv1.2 TLSv1.3`), TLS 1.0 et 1.1 refusés, 1.2 et 1.3 acceptés ; avec en plus `ssl_ciphers DEFAULT:@SECLEVEL=0`, TLS 1.0 et 1.1 acceptés (client `s_client` à `@SECLEVEL=0` dans les deux cas). Sur Alpine (OpenSSL 3.5.9) : non mesuré [à vérifier].
8. **Durée de MariaDB au banc** : démarrage de `mariadbd` jusqu'à « mysqld is alive » mesuré entre **1 s et 7 s** (B21 : 5,9 s pour la commande entière ; T8 : 6,2 s ; T9 : ~1 s ; quatre en parallèle : 2,7 à 4,1 s). Mais pendant un pic de charge de la machine (load average ~10, quatre lancements en parallèle), **six** lancements ont dépassé l'alarme de 20 s (exit 142), dont deux en séquence juste après. Le pire cas n'est pas sous 15 s sur une machine chargée (§5.B.10).
9. **Volume nommé placé dans un dossier de l'hôte** : je n'ai pas testé si le contenu de l'image est copié dans un tel volume au premier montage, ni ce que `docker volume rm` fait de ses fichiers (§5.C : ce serait écrire la réponse au sujet). Les pages n'affirment rien là-dessus [à vérifier].
10. **WordPress** : rien n'a été installé ni lancé (ni archive, ni WP-CLI) ; les affirmations sur WordPress viennent du sujet, de la fiche et de R24.
11. **Réseau `--network none` au banc** : `/etc/resolv.conf` y garde `nameserver 192.168.65.7` (Docker Desktop) sans pouvoir le joindre ; aucune commande de la carte ne dépend d'une résolution DNS (seulement `/etc/hosts`). `mariadbd` tourne avec `skip_name_resolve OFF`, et nomme `localhost` un client venu de `127.0.0.1` ; **erratum (relecture de la tâche 9)** : ce nom ne vient pas de `/etc/hosts`. Avec `/etc/hosts` réécrit (`127.0.0.1 autrenom`), et encore après `FLUSH HOSTS`, un client TCP sur `127.0.0.1` reste `'…'@'localhost'` : le serveur nomme lui-même la boucle locale [testé].
12. **Débit de redémarrage `always`** : `RestartCount=7` en environ 9 s pour un conteneur qui sort aussitôt (H07) ; le délai entre deux redémarrages croît [man R11] ; valeur propre à la machine.
13. **`sh -c` de `dash`** : `dash` 0.5.12 de Debian 12 ne remplace pas le shell par la dernière commande (B08, H04) ; d'autres versions de `dash` peuvent le faire [à vérifier] : les pages donnent le fait pour Debian 12 seulement.
14. **Zombies avec `--init`** : dans H06, le service tué reste zombie même avec `--init`, parce que son parent est `tail`, pas l'init ; `--init` ne récolte que les orphelins qui lui sont rattachés [testé H06 ; R16].

### 5.B Décisions à faire valider par l'auteur

1. **Liste des concepts** : 10 pages (§4), **sans page bonus** ; le bonus est présenté dans la Vue d'ensemble. La liste du brief en comptait onze : la fusion retenue supprime la page bonus (comme Born2beroot), parce que chaque service bonus ne demande que les notions des pages 2 à 10, et qu'une page par service bonus (redis, FTP, Adminer) pencherait vers le tutoriel. Alternative : fusionner réseaux et compose et garder une page bonus. **À valider.**
2. **`/home/login/data` et volumes nommés** : la page `volumes-et-persistance` pose la contradiction apparente (volumes nommés, pas de bind mounts, un dossier imposé, `docker volume inspect` contrôlé par la fiche) et renvoie à `docker volume create` (R14) **sans** recopier d'exemple ni nommer les options. Si l'auteur confirme la v5.4 à l'intra, la page cite aussi « They remain Docker named volumes, not bind mounts ». **À valider.**
3. **Banc** : garder `horizon-docs-verif-inception:12` (Debian 12.15, arm64 natif, `scripts/verifier-docs-inception.Dockerfile`). Dans `scripts/verifier-docs.ts`, il faudra une entrée `inception` (image, Dockerfile, sans `plateforme`), une commande de version (`cat /etc/debian_version`), et le lancement avec `--network none` (le `verifier-docs.ts` de cette branche n'a ni `--init` ni options par projet : à reprendre de la branche qui les a, le brief les décrit). Hors du périmètre de cette carte (aucun fichier de code modifié). L'image fait 1,07 Go ; `docker-ce-cli` et `docker-compose-plugin` n'y servent qu'à `docker compose config`, sans démon (B01).
4. **« Penultimate stable »** : les pages donnent la règle (« avant-dernière **au moment de la soutenance** »), la méthode pour la vérifier (R20) et les valeurs **datées** du 2026-11-13 ; pas de tag à recopier dans un `FROM` de service. **À valider.**
5. **Tag `latest` des images construites par compose** : un service `build:` sans `image:` donne `<projet>-<service>:latest` (H11). Le sujet interdit « the latest tag » sans préciser s'il s'agit du `FROM` ou des images produites ; la fiche ne contrôle que `FROM` et le nom. Proposition : la page `docker-compose` montre le fait et pose la question, sans trancher. **À trancher.**
6. **Premier plan et `exec`** : la page `dockerfile-et-pid-1` montre qu'un démon se détache (`crond`, `nginx -c jouet.conf`, `php-fpm8.2 -y jouet.conf`) et que `crond -f` reste ; elle ne donne **ni** la directive de NGINX, **ni** l'option de PHP-FPM, **ni** celle de MariaDB, et renvoie à leur documentation. Elle nomme `exec` comme builtin POSIX qui remplace le shell (renvoi minishell `execve`), sans l'écrire en dernière ligne d'un script d'entrée. Alternative plus stricte : ne pas nommer `exec`. **À trancher.**
7. **Docs officielles qui contiennent la réponse** : la page HTTPS de NGINX (R17) donne un `server` TLS complet avec `ssl_protocols TLSv1.2 TLSv1.3;` ; **erratum (relecture de la tâche 8)** : la page de référence `ngx_http_ssl_module` aussi, dans son « Example Configuration » en haut de page (`listen 443 ssl;`, `ssl_protocols TLSv1.2 TLSv1.3;`, `ssl_certificate`, `ssl_certificate_key`), c'est-à-dire la configuration du projet. **Ruling du contrôleur** : ni la page HTTPS ni `ngx_http_ssl_module` ne sont liées ; le module est **nommé**, sans lien (§5.C.4). La suite de ce point vaut pour MariaDB : la page MariaDB « remote client access » (R23) donne `bind-address` et des `GRANT` vers un hôte distant ; **ruling du contrôleur (tâche 9)** : même traitement que NGINX, la page n'est pas liée, sa phrase sur `127.0.0.1` est citée avec son titre. Proposition : les garder (ce sont les sources primaires, les cacher pousserait vers les tutoriels-corrigés), renvoyer aux **pages de référence** (`bind-address`) plutôt qu'aux guides, et ne rien en recopier. **À valider** (le volet NGINX est tranché ci-dessus).
8. **`clear_env`** : B18 montre un pool jouet avec `clear_env = no` (la ligne figure, commentée, dans le `www.conf` de Debian). C'est la ligne que certains projets ajoutent. Proposition : garder l'expérience (elle explique pourquoi `getenv` rend `false`) sur le pool jouet `127.0.0.1:9124`, sans dire si le projet en a besoin. Alternative : montrer seulement le défaut (`false`) et renvoyer à R21. **À trancher.**
9. **R10 (secrets de compose)** : la section « Multi-service secret sharing and password management » est un compose WordPress + MySQL avec les noms de secrets de l'arborescence du sujet. Proposition : renvoyer à l'ancre de la première section (« Use secrets ») et signaler dans la page que la suite montre des images toutes faites interdites. **À valider.**
10. **MariaDB au banc** : B21 à B24 tiennent en 0,6 à 7 s d'habitude, mais ont dépassé 20 s pendant un pic de charge (§5.A.8). Proposition : garder des `verif` pour B20, B23, B24 (sans attente de démarrage, < 1,2 s) ; pour B21 et B22 (serveur démarré puis interrogé), boucle d'attente bornée à 12 s et `verif` gardée, avec `noteVerif` « peut dépasser 20 s sur une machine très chargée : relancer ». Alternative : `verif: null` pour B21 et B22. **À trancher.**
11. **Configs jouets** : une config NGINX qui renvoie une phrase sur `127.0.0.1:8080` (B09), des pools PHP-FPM `[jouet]` sur `127.0.0.1:9123`/`9124` (B17, B18), des composes `jouet`/`glace`/`carnet` (B01 à B05). Ils montrent la **syntaxe** sur des valeurs sans rapport avec le sujet (règle de Born2beroot §5.C.1 et 4). Le compose `glace` montre la syntaxe `secrets:` + `env_file:` de la documentation. **À valider** (en particulier `glace`).
12. **Port 80** : la page `nginx-et-tls` dit que le test de la fiche attend « cannot connect » sur 80, donc aucun serveur en clair ni port 80 publié ; elle ne propose pas de redirection 80 → 443 (qui ouvrirait un second port, contraire à « via the port 443 only »). **À valider.**
13. **Défis « modification en soutenance »** : la fiche publique n'en prévoit pas ; le sujet IX les permet « if it is mentioned in the evaluation guidelines ». Proposition : garder un défi par page, comme les autres projets. **À valider.**
14. **Commande `openssl req -x509`** : c'est la commande générique d'un certificat auto-signé (exemples de `openssl-req`) ; la page la montre avec `CN=jouet.test`, jamais `login.42.fr`, et ne dit pas où la lancer (image, script, Makefile). **À valider.**
15. **Expériences [hôte] dans les pages** : environ la moitié des expériences demandent un démon (H01 à H14). Proposition : les garder en `verif: null`, chacune avec des noms préfixés `inception-essai`, des images `alpine:3.23.8`/`debian:12.15` seulement, et la commande de nettoyage **ciblée** (jamais un `prune` ni la commande de la fiche). **À valider.**
16. **Mesure B28 sur NGINX** : pour ne pas fonder le quiz 7.2 sur `s_server` seul, j'ai lancé au banc une config TLS jouet de NGINX (CN `jouet.test`, port 8443) le temps d'une mesure. Elle n'est ni dans la carte ni dans l'annexe ; le script est resté dans le scratchpad de la session (`inc/banc-prive/b28.sh`). Les pages ne citent que le résultat, sans `verif` (elle exigerait d'écrire la config dans la page). **À valider** (ou retirer le résultat si l'auteur préfère qu'aucune mesure ne repose sur une config TLS).

### 5.C Règle anti-corrigé (propre à Inception)

Inception n'a pas de code C à cacher : la « solution » est un ensemble de **fichiers de configuration courts** (Dockerfiles, compose, config NGINX, pool PHP-FPM, script d'initialisation de la base, `wp-config.php`) et l'**ordre** dans lequel ils s'enchaînent. La règle des projets C devient :

1. **Aucun fichier du projet, même partiel ou « simplifié »** : pas de Dockerfile d'un service du sujet (même réduit à `FROM` + `RUN apt-get install`), pas de `docker-compose.yml` avec ses services (même en squelette), pas de `nginx.conf` ou de bloc `server` TLS, pas de pool `www.conf` modifié, pas de script d'initialisation de MariaDB, pas de `wp-config.php`, pas de commande `wp`.
2. **Jouets sans rapport** : chaque notion se montre sur un jouet qui ne sert ni WordPress, ni PHP de WordPress, ni une base : `alpine` qui affiche une phrase, `crond`, `nc`, `python3 -m http.server`, `openssl s_server`, NGINX qui renvoie une phrase en HTTP sur `127.0.0.1:8080`, un pool `[jouet]` sur `127.0.0.1:9123`, des services compose `toile`, `horloge`, `serveur`, `client`, `glace`, `carnet`. Jamais les noms `nginx`, `wordpress`, `mariadb`, `db`, `MYSQL_*`, `WORDPRESS_*`, `login.42.fr` dans un jouet.
3. **Une notion par jouet** : un compose jouet montre une chose (le nom du projet, le `.env`, un secret, un volume) ; jamais réseau + volume + secret + `restart` dans le même fichier.
4. **Le nom d'un mécanisme peut être donné, la ligne du sujet non** : on nomme `listen`, `bind-address`, `clear_env`, `ssl_protocols`, `daemonize`, les volumes et leurs pilotes, parce que la documentation les nomme ; on ne les **écrit** pas avec la valeur qui sert le projet (adresse et port de PHP-FPM, `bind-address` du projet, liste de protocoles, option de premier plan de chaque service, options de pilote du volume). Cas limites : §5.B.6 (`exec`), §5.B.8 (`clear_env = no` sur un jouet), §5.B.14 (`openssl req`).
5. **Montrer les défauts, pas la réponse** : « Debian fait écouter MariaDB sur 127.0.0.1 », « le pool `www` écoute un socket Unix », « nginx se détache » sont des **lectures** du banc ; « mets telle valeur » est une réponse. Les pages disent le premier, jamais le second.
6. **Ce qui reste une question** : la configuration TLS de NGINX ; la création de la base, des comptes et de leurs droits ; l'installation et la configuration de WordPress (deux comptes) ; le placement des volumes dans `/home/login/data` ; comment chaque service reste au premier plan ; comment un service lit un secret ; quand et comment initialiser une seule fois.
7. **Pas de chaîne entre pages** : relues bout à bout, les pages ne doivent pas donner une suite de commandes qui monte la pile (par exemple : installer un paquet de service dans un Dockerfile, puis le lancer au premier plan, puis le relier par un compose). Aucune page ne montre `apt-get install`/`apk add` d'un des trois services du sujet ; le banc les a déjà, et l'étudiant les installe lui-même.
8. **Les gestes de soutenance sont des défis, sans réponse** : se connecter à la base, montrer la version TLS, changer un mot de passe, ajouter un utilisateur WordPress, montrer PID 1.
9. **Lien avec `verif`** : tout ce qui est montré au banc est un jouet dans un conteneur jetable, sans démon Docker ; tout ce qui demande un démon est `verif: null`, fait par l'étudiant sur sa VM avec des noms préfixés et un nettoyage ciblé.

### 5.D Errata et rulings de la rédaction

Relevés dans le suivi de la rédaction des dix pages (rapports, revues et rulings du contrôleur) ; chaque erratum est déjà reporté à sa place dans la carte.

**Rulings du contrôleur**

1. **R28 et R29 ajoutées à §3.1** (revue de la tâche 6) : la page `reseaux-docker` liait la vue d'ensemble des réseaux Docker (`engine/network`, source de `127.0.0.11`) et la page du pilote `host`, absentes de la carte. Ce sont des docs officielles sans compose, sans base ni WordPress : gardées. Coût : deux liens de plus.
2. **Liens retirés** : la page HTTPS de NGINX et `ngx_http_ssl_module` (tâche 8, §5.B.7), `ngx_http_fastcgi_module` (tâche 10, R17), la page MariaDB « remote client access » (tâche 9, R23), puis, à la relecture finale, le guide de démarrage de NGINX (R17 : sa section « Setting Up FastCGI Proxying » donne `fastcgi_pass … :9000` et `SCRIPT_FILENAME`) et la configuration de PHP-FPM (R21 : `daemonize`, `clear_env`, `env[...]`). Chacune contient la configuration du projet (bloc `server` TLS, `location` FastCGI, `bind-address` et `GRANT` vers un hôte distant, réglages du pool) : nommées ou citées avec leur titre, jamais liées. Plus aucun lien vers nginx.org. Coût : moins de renvois aux sources primaires.
3. **Page Docker sur les secrets (R10) jamais liée** (tâche 11) : même la première section, contre la proposition de §5.B.9, à cause du compose WordPress + MySQL de la suite. Elle n'est pas non plus dans les outils du projet.
4. **MariaDB : quatre `verif: null`** (tâche 9) au lieu des deux du plan : `reste-au-premier-plan`, `vide`, `ecoute`, `comptes-et-socket`. Le démarrage de `mariadbd` dépend de la charge (§5.A.8) ; B23 n'a pas de `verif` parce que `timeout 15` rend sa sortie dépendante de la durée. Coût : quatre sorties non rejouées par le banc. Complète §5.B.10 et §5.C.9.
5. **Pool PHP-FPM jouet** (tâche 10) : la première version recopiait le `www.conf` de Debian avec un `listen` changé, interdit par §5.C.1 ; corrigé. **À signaler** : un pool jouet minimal, même corrigé, reste recopiable en changeant ses valeurs (§5.B.11).

**Errata de la carte**

6. **OpenSSL, niveau de sécurité 2** (tâche 8) : sur Debian 12, OpenSSL 3.0.22 tourne au niveau **2** par défaut, non fixé par `openssl.cnf` ; SHA-1 et MD5 sont interdits dès le niveau 1. Corrigé en §2.3 et concept 7.
7. **Ligne `Protocol`** (tâche 8) : la ligne `New, TLSvX, Cipher is …` de `s_client` donne la version qui a introduit la suite de chiffrement, pas la version négociée ; celle-ci se lit sur `Protocol  :` (ou `Protocol version:` avec `-brief`). Corrigé en B13 et B14.
8. **`localhost` sans `/etc/hosts`** (tâche 9) : `mariadbd` nomme `localhost` un client TCP venu de `127.0.0.1` sans lire `/etc/hosts` (§5.A.11).
9. **R17, module FastCGI** (M4 de la revue de la tâche 10) : la carte le disait liable ; son exemple est le bloc du projet (point 2). Corrigé en R17 et concept 9.
10. **hadolint DL3064** (tâche 11) : hadolint 2.15.1 repère un `ENV` ou un `ARG` dont le **nom** contient `PASSWORD`, `TOKEN` ou `SECRET` ; il ne dit rien pour `KEY`, `MOT_DE_PASSE` ou `JOUET_JETON`, et ne lit jamais la valeur [testé au banc]. Corrigé en §2.3 (« Mot de passe dans le Dockerfile ») et concept 10 point 7.

**Incident**

11. **Filtre `inception-page-`** (tâche 7) : un nettoyage par `--filter name=inception-page-` était plus large que les objets de la page en cours et a pu toucher, vers 04:50, des objets de l'agent qui écrivait `reseaux-docker`. Rien constaté ; les sorties de la tâche 6 avaient déjà été relancées et restaient stables (d5f4544). Leçon : nettoyer par noms exacts, pas par préfixe partagé.

**À faire valider par l'auteur (dans la PR)**

- Les points ouverts de §5.B (1, 2, 4 à 16), avec l'état tranché ci-dessus pour 7, 9 et 10.
- R28 et R29 (point 1).
- Les liens retirés (points 2 et 3) : nommer sans lier, ou re-trancher en écrivant que ces pages contiennent la configuration du projet.
- Les quatre `verif: null` de MariaDB (point 4).
- Le pool jouet recopiable (point 5).
- Les six outils du projet : feuille de correction (copie wormav, R2), référence du Dockerfile (R3), bonnes pratiques (R4), référence des services compose (R6), `openssl s_client` (R18), hadolint (R25).
- Bonnes pratiques (R4) et référence du Dockerfile (R3), restées liées puisque le sujet y renvoie : leur section `ENTRYPOINT` montre un script d'entrée Postgres complet (initialisation si le datadir est vide, puis `exec`).
- PHP-FPM (relecture finale) : configuration (R21) nommée sans lien (point 2), et le pool jouet n'est plus affiché en entier (plus de `cat jouet.conf`, seulement ce que `ss` voit) ; le `printf` qui l'écrit reste dans chaque commande.
- M1 : les morceaux du Makefile que donnent les pages (relecture finale, page inchangée).
- M2 : la syntaxe de `ssl_protocols`, lue sur la ligne par défaut du `nginx.conf` de Debian (relecture finale, page inchangée).
- M3 : `/etc/hosts`, montré au banc avec une ligne ajoutée (relecture finale, page inchangée).
- M4 : la commande du service MariaDB, avec le premier plan, `bind-address` et `0.0.0.0` (relecture finale, page inchangée).
- M6 : la syntaxe générique de la page `unix_socket` de MariaDB, liée depuis la page MariaDB (relecture finale, page inchangée).

---

## Annexe A : programmes et commandes du banc

Deux lanceurs, sorties brutes rangées par numéro (un fichier par vérification, gardés hors dépôt, scratchpad de la session du 2026-11-13) :
- **banc (B)** : `r.sh`, conditions des pages : `docker run --rm --init --network none horizon-docs-verif-inception:12 bash --posix -c '<commande>'`, sans socket Docker, sans `--privileged`, sans `--cap-add`, alarme de 20 s (macOS n'a pas `timeout`). Chaque commande crée ses fichiers jouets elle-même : elle peut devenir une `verif` telle quelle.
- **hôte (H)** : `h.sh`, sur l'hôte avec le démon de Docker Desktop 4.62.0, alarme de 60 s. Tout ce qui est créé porte le préfixe `inception-carte-` (conteneurs, images, réseau, volumes, projets compose) et est supprimé par la commande elle-même, sauf les images jouets, supprimées à la fin du travail. Aucun `prune`, aucune commande de nettoyage globale. Images de base utilisées : `alpine:3.23.8` et `debian:12.15`, déjà présentes (pas de `pull`).

### Image du banc

`scripts/verifier-docs-inception.Dockerfile` (non suivi par git, à ajouter avec la PR) : `FROM debian:12.15` ; paquets `ca-certificates curl gnupg openssl nginx php8.2-fpm php8.2-cli libfcgi-bin mariadb-server mariadb-client procps iproute2 python3` avec `--no-install-recommends` ; `docker-ce-cli=5:29.2.1-1~debian.12~bookworm` et `docker-compose-plugin=5.0.2-1~debian.12~bookworm` depuis le dépôt de Docker (pour `docker compose config` seulement, sans démon) ; `hadolint` 2.15.1 téléchargé et vérifié par sha256 selon `TARGETARCH` ; `WORKDIR /w`. Construction : `docker build -t horizon-docs-verif-inception:12 -f scripts/verifier-docs-inception.Dockerfile scripts` (arm64 natif). Construite le 2026-11-12 par le premier agent ; contrôlée ce jour (`docker image inspect` : arm64, `WorkingDir=/w` ; versions en B00 et ci-dessous). Ce Dockerfile installe les trois serveurs dans **une seule** image de banc : il ne répond pas au sujet (un service par conteneur) et les pages ne le montrent pas (§5.C.7).

Versions relevées dans l'image [testé] : Debian 12.15, bash 5.2.15, nginx 1.22.1, PHP 8.2.35 (fpm-fcgi et cli), MariaDB 10.11.19 (`mariadbd`, client 15.1), OpenSSL 3.0.22, Docker CLI 29.2.1, Compose v5.0.2, hadolint 2.15.1, Python 3.11.2 ; noyau `6.12.69-linuxkit`. Durée d'un `docker run` du banc : 0,3 à 2,5 s hors MariaDB ; MariaDB : §5.A.8. `alpine:3.23.8` contient OpenSSL 3.5.9 (`libssl3-3.5.9-r0`) [hôte].

### `r.sh`

```sh
#!/bin/bash
# usage: ./r.sh Bnn 'commande' -> banc/Bnn.txt ; conditions des pages : --init --network none, bash --posix, alarme 20 s
I=horizon-docs-verif-inception:12
n=$1; shift
d=$(cd "$(dirname "$0")" && pwd)
t0=$(perl -MTime::HiRes=time -e 'print time')
{ echo "\$ $*"; perl -e 'alarm 20; exec @ARGV' docker run --rm --init --network none $I bash --posix -c "$*"; echo "[exit $?]"; } > "$d/banc/$n.txt" 2>&1
t1=$(perl -MTime::HiRes=time -e 'print time')
printf '[duree %.1f s]\n' "$(echo "$t1 - $t0" | bc)" >> "$d/banc/$n.txt"
cat "$d/banc/$n.txt"; echo
```

### `h.sh`

```sh
#!/bin/bash
# usage: ./h.sh Hnn 'commande' -> hote/Hnn.txt ; sur l'hote (Docker Desktop), alarme 60 s
n=$1; shift
d=$(cd "$(dirname "$0")" && pwd)
{ echo "\$ $*"; perl -e 'alarm 60; exec @ARGV' bash -c "$*"; echo "[exit $?]"; } > "$d/hote/$n.txt" 2>&1
cat "$d/hote/$n.txt"; echo
```

### Fichiers jouets de l'hôte

`hote/couches/Dockerfile` (H02), avec `deux.txt` contenant `deux` :

```dockerfile
FROM alpine:3.23.8
RUN echo un > /un.txt
COPY deux.txt /deux.txt
CMD ["cat", "/un.txt", "/deux.txt"]
```

`hote/forme/Dockerfile` (H04) : `FROM alpine:3.23.8` puis `CMD sleep 300` (forme shell, exprès).

`hote/vol/Dockerfile` (H10) : `FROM alpine:3.23.8` puis `RUN mkdir /donnees && echo "fourni par l image" > /donnees/image.txt` ; variante `h2` construite depuis stdin avec `nouvelle version`. `hote/vide/` : dossier vide.

`hote/pile/horloge/Dockerfile` (H11) : `FROM alpine:3.23.8` puis `CMD ["date", "-u", "+%Y"]`. `hote/pile/compose.yaml` (H11) :

```yaml
services:
  horloge:
    build: ./horloge
  serveur:
    image: alpine:3.23.8
    command: ["sh", "-c", "sleep 3; nc -lk -p 8080 -e echo bonjour"]
    volumes:
      - carnet:/carnet
  client:
    image: alpine:3.23.8
    depends_on:
      - serveur
    command: ["sh", "-c", "nc -w 1 serveur 8080 </dev/null; echo client exit=$$?"]
volumes:
  carnet:
```

(Le `sleep 3` simule un serveur lent à démarrer ; il n'est là que pour montrer que `depends_on` n'attend pas. Ce compose n'est pas un modèle : un `sleep` devant le vrai programme n'a pas sa place dans un projet.)

`hote/glace/compose.yaml` (H12), avec `.env` = `PARFUM=vanille` et `gout.txt` = `fraise` :

```yaml
services:
  glace:
    image: alpine:3.23.8
    command: ["sleep", "300"]
    init: true
    env_file: .env
    secrets:
      - gout
secrets:
  gout:
    file: ./gout.txt
```

`hote/fuite/Dockerfile` (H13) : `FROM alpine:3.23.8`, `ARG CODE_CADENAS`, `ENV MOT_DE_PASSE=tournesol`, `RUN echo "$CODE_CADENAS" > /dev/null`. `hote/check/Dockerfile` (H14) : `FROM alpine:3.23.8`, `ENV <variable>`, `CMD echo bonjour`.

### Liste des vérifications

| N° | Commande (résumé) | Résultat clé |
|---|---|---|
| B00 | `id`, `CapEff`, `ps`, `tty`, `ip -br addr`, `resolv.conf`, `uname`, `os-release`, socket Docker, `docker version`, `docker info` | uid 0, `CapEff 00000000a80425fb`, PID 1 `docker-init`, `not a tty`, seul `lo` actif, `6.12.69-linuxkit`, `aarch64`, Debian 12.15, pas de `/var/run/docker.sock`, client 29.2.1, « failed to connect to the docker API » |
| B01 | `docker compose config` d'un compose `jouet` (`toile` en `build`, `horloge` en `image`) ; `--images` ; `--services` | `name: jouet`, `jouet_default`, `condition: service_started`, `jouet-toile` ; exit 0 sans démon |
| B02 | `.env` dans `sous/` et à la racine ; variable du shell ; `--env-file` ; sans `.env` | `vert`, `bleu`, `rouge`, avertissement « Defaulting to a blank string. » et `""` |
| B03 | `env_file` + `secrets` (`glace`) | `PARFUM: vanille` en clair ; `target: /run/secrets/gout` ; `file: /tmp/b/gout.txt` |
| B04 | volume nommé + bind dans un dossier `srcs` ; `restart: toujours` | `name: srcs`, `srcs_default`, `srcs_pages`, `type: bind` ; `restart: toujours` → exit 0 |
| B05 | `network_mode: host`, `links`, `expose`, `ports` | tout accepté ; `links` → `depends_on` implicite ; `ports` développé (`published: "8443"`) |
| B06 | hadolint : `FROM alpine`, `alpine:latest`, `alpine:3.23.8` | DL3006 ; DL3007 ; rien |
| B07 | hadolint : `apt-get update` seul, `install` sans options, `ENV MOT_DE_PASSE`, `CMD` en forme shell | DL3009, DL3008, DL3015, DL3059, DL3025 ; rien sur `ENV` |
| B08 | `sh -c` (dash) avec une et deux commandes, `bash -c` | dash garde `sh` dans les deux cas ; bash se remplace ; `/bin/sh -> dash` |
| B09 | `nginx -t` puis `nginx -c` d'une config jouet (`return 200` sur 127.0.0.1:8080), `ps`, `curl` | « syntax is ok » ; « nginx a rendu la main, code 0 » ; master PPID 1, worker `nobody` ; « une phrase servie par un jouet » |
| B10 | `nginx -t` : `;` oublié ; directive mal écrite | « invalid parameter "return" in …:5 » ; « unknown directive "listne" in …:4 » ; exit 1 |
| B11 | `nginx.conf` et `sites-enabled/default` de Debian ; `nginx -V` | `ssl_protocols TLSv1 TLSv1.1 TLSv1.2 TLSv1.3;` ; `user www-data;` ; `listen 80 default_server;` ; `--with-http_ssl_module` |
| B12 | `openssl req -x509` jouet ; `x509 -noout` ; `verify` | `subject=CN = jouet.test` = `issuer` ; clé `-rw-------` ; « error 18 at 0 depth lookup: self-signed certificate » |
| B13 | `s_server` jouet sans restriction ; `s_client -tls1`, `-tls1_1`, `-tls1_2`, `-tls1_3` | échec (« alert internal error », `Cipher is (NONE)`) ×2 ; `TLSv1.2` ; `TLSv1.3` ; « Verify return code: 18 ». **Erratum** : la version négociée se lit sur `Protocol  :` (ou `Protocol version:` avec `-brief`) ; la ligne `New, TLSvX, Cipher is …` filtrée par la commande donne la version qui a introduit la suite de chiffrement, pas la version négociée |
| B14 | `openssl.cnf` ; `s_server` et `s_client` à `@SECLEVEL=0` | ni `MinProtocol` ni `SECLEVEL` ; TLS 1.1 refusé si le client garde son niveau (« legacy sigalg disallowed or unsupported »), accepté (`ECDHE-RSA-AES256-SHA`) sinon. **Erratum** : la ligne `New,` affiche alors `TLSv1.0` (version de la suite) ; la version négociée, `TLSv1.1`, est sur `Protocol  :` / `Protocol version:` (`-brief`, page `nginx-et-tls`) |
| B15 | `/etc/hosts` jouet ; `curl` sans `-k`, avec `-kv`, `--tlsv1.3`, `http://` sur le port TLS, port 80 | `getent` OK ; erreur 60 ; « SSL connection using TLSv1.3 » ; `200` ; erreur 52 ; erreur 7 |
| B16 | `php-fpm8.2 -t` ; `php-fpm.conf` ; `www.conf` sans commentaires | « test is successful » ; `;daemonize = yes` ; `listen = /run/php/php8.2-fpm.sock` ; `;clear_env = no` |
| B17 | pool jouet `127.0.0.1:9123` ; `cgi-fcgi` avec et sans `SCRIPT_FILENAME`, fichier absent | « php-fpm a rendu la main, code 0 » ; master PPID 1 ; `bonjour de PHP 8.2.35` ; « Primary script unknown », `Status: 404 Not Found` |
| B18 | pools jouets 9123 (défaut) et 9124 (`clear_env = no`), `JOUET=present` exporté, requêtes en `env -i` | `bool(false)` ; paramètre `COULEUR=vert` vu ; `string(7) "present"` |
| B19 | `php-fpm8.2` avec la config de Debian ; `ss -xlp`, `ss -tlnp` | socket `/run/php/php8.2-fpm.sock` (`srw-rw---- www-data`), aucun port TCP |
| B20 | `/var/lib/mysql`, `bind-address`, `my_print_defaults mysqld` | datadir déjà initialisé ; `bind-address = 127.0.0.1` (`50-server.cnf:27`) |
| B21 | `mariadbd --user=mysql &`, attente, `ss`, comptes, bases, `CURRENT_USER()` | « mysqld is alive » ; `127.0.0.1:3306` ; `mariadb.sys`, `mysql`, `root` @`localhost` ; 4 bases système ; `root@localhost` ; 5,9 s |
| B22 | `SHOW CREATE USER root@localhost` ; socket, `-h 127.0.0.1`, `nobody` ; variables réseau | « … USING 'invalid' OR unix_socket » ; `root@localhost` ; ERROR 1698 ; ERROR 1045 ; `bind_address 127.0.0.1`, `skip_networking OFF`, `skip_name_resolve OFF` |
| B23 | `mariadbd --datadir=` vide | « Fatal error: Can't open and lock privilege tables: Table 'mysql.db' doesn't exist » ; exit 1 |
| B24 | `mariadbd` en root sans `--user` ; `--help --verbose` | « Please consult the MariaDB Documentation to find out how to run mariadbd as root! » ; défauts `bind-address 127.0.0.1`, `port 3306` |
| B25 | `debian_version`, `uname -sr`, `/proc/version`, `/boot`, `linux-image*`, `ps -e` | `12.15`, `Linux 6.12.69-linuxkit`, « gcc (Alpine 15.2.0) », 0, aucun paquet, 4 processus |
| B26 | `systemctl status nginx` | « System has not been booted with systemd as init system (PID 1). Can't operate. » |
| B27 | `mariadbd --user=mysql &`, attente, `echo $$`, `ps -o pid,ppid,comm -C mariadbd` | « mysqld is alive » ; `shell : 7` ; `8 7 mariadbd` : parent = le shell, pas PID 1 |
| B28 | (non reproduite, §5.B.16) NGINX 1.22.1, `nginx.conf` de Debian, serveur TLS jouet ; `s_client` en 1.0 à 1.3 ; puis avec `ssl_ciphers DEFAULT:@SECLEVEL=0` | 1.0 et 1.1 : `Cipher is (NONE)` ; 1.2, 1.3 acceptés ; avec SECLEVEL=0 : 1.0 et 1.1 acceptés |
| H01 | `docker run` qui écrit, `docker diff`, second conteneur | `A /note.txt` ; « can't open '/note.txt' » |
| H02 | deux constructions, `deux.txt` modifié, `docker history` | `CACHED` ; seule l'étape `COPY` refaite ; une ligne par instruction |
| H03 | `sleep 300` en PID 1, `docker stop -t 3`, sans puis avec `--init` | 3,27 s, `ExitCode=137` ; 0,16 s, `ExitCode=143` |
| H04 | `CMD sleep 300` (forme shell, Alpine) ; `sh -c "sleep 300; echo fin"` (Alpine) ; `sh -c "sleep 300"` (Debian) | `Cmd = ["/bin/sh","-c","sleep 300"]` ; PID 1 `sleep` ; PID 1 `sh` ; PID 1 `sh` ; ~3,2 s et 137 dans les trois cas |
| H05 | `crond` contre `crond -f` | `Exited (0)` contre `Up` |
| H06 | `nc … & tail -f /dev/null` + `--restart on-failure`, `kill -9` du service ; idem avec `--init` | `Z nc`, plus de réponse, `Up`, `RestartCount=0` ; zombie aussi avec `--init` |
| H07 | `on-failure:2`, `always` (exit 0), `no`, `unless-stopped` + `stop`, `always` + `kill` ; `--restart toujours` | 2 ; 7 ; 0 ; 0 ; 0 ; « invalid restart policy: unknown policy 'toujours' », exit 125 |
| H08 | réseau créé contre bridge par défaut, par le nom et par l'adresse ; entre réseaux | `127.0.0.11`, `bonjour` ; « bad address » ; `bonjour` par l'IP ; refusé ; 172.19.0.0/16, 172.17.0.0/16 |
| H09 | port publié `127.0.0.1:18080:8080` contre non publié | `bonjour` ; échec |
| H10 | volume nommé (copie au premier montage, persistance), bind mount vide, image modifiée, volume anonyme | `image.txt` ; `c1.txt image.txt` ; `0` ; « fourni par l image » / « nouvelle version » ; `Mountpoint=/var/lib/docker/volumes/…/_data` |
| H11 | compose jouet : `up -d --build`, logs, `ps`, images, réseau, volume, `down`, `down -v` | `client exit=1` ; `inception-carte-pile-horloge:latest` ; `inception-carte-pile_default` ; volume gardé par `down`, supprimé par `down -v` |
| H12 | compose `glace` lancé : `Config.Env`, `/run/secrets/gout`, montages | `PARFUM=vanille` en clair ; `fraise` ; `bind … -> /run/secrets/gout rw=false` |
| H13 | `ARG` + `ENV` jouets : `docker history`, `image inspect`, hadolint | `RUN \|1 CODE_CADENAS=4242 …` ; `MOT_DE_PASSE=tournesol` ; hadolint exit 0 |
| H14 | `docker build --check` avec `MOT_DE_PASSE` puis `JOUET_PASSWORD` | `JSONArgsRecommended` seul ; puis `SecretsUsedInArgOrEnv` en plus |
| H15 | compose `restart: toujours` : `config`, puis `up -d` | `config exit=0` ; « invalid restart policy: unknown policy 'toujours' », `up exit=1` |
| H16 | réseau créé : serveur `nc -s 127.0.0.1` et serveur sur toutes les adresses ; client du même réseau ; client d'un autre réseau | `bonjour` dans le même conteneur ; `exit=1` ; `open`, `bonjour` ; « Operation timed out » |
| H16b | serveur sur 127.0.0.1 : `netstat -tln`, `nc -z -v`, `wget` depuis un autre conteneur | `127.0.0.1:8080` et `127.0.0.11:<port>` (DNS de Docker) en écoute ; « can't connect to remote host (172.19.0.2): Connection refused » |

Mesures de durée de MariaDB (T1 à T9, U1 à U4, V1 à V4) : voir §5.A.8 ; mêmes commandes que B21 avec une mesure en millisecondes (`date +%s%N`), U avec `--innodb-buffer-pool-size=16M`.

### Commandes exactes

B28 n'est pas reproduite (§5.B.16).

**B00**

```sh
id; grep CapEff /proc/self/status; ps -o pid,ppid,comm -e; tty; ip -br addr; cat /etc/resolv.conf; uname -r; uname -m; head -2 /etc/os-release; cat /etc/debian_version; ls -l /var/run/docker.sock 2>&1; docker version --format "{{.Client.Version}}" ; docker info 2>&1 | tail -3
```

**B01**

```sh
mkdir -p /tmp/atelier/jouet && cd /tmp/atelier && printf "services:\n  toile:\n    build: ./toile\n    depends_on:\n      - horloge\n  horloge:\n    image: alpine:3.23.8\n    command: [\"date\"]\n" > jouet/compose.yaml && docker compose -f jouet/compose.yaml config; echo "exit=$?"; docker compose -f jouet/compose.yaml config --images; docker compose -f jouet/compose.yaml config --services
```

**B02**

```sh
mkdir -p /tmp/a/sous && cd /tmp/a && printf "services:\n  toile:\n    image: alpine:3.23.8\n    environment:\n      COULEUR: \${COULEUR}\n" > sous/compose.yaml && echo COULEUR=vert > sous/.env && echo COULEUR=rouge > .env && echo "-- depuis /tmp/a, .env dans sous/ et a la racine"; docker compose -f sous/compose.yaml config | grep COULEUR; echo "-- variable du shell"; COULEUR=bleu docker compose -f sous/compose.yaml config | grep COULEUR; echo "-- --env-file .env"; docker compose --env-file .env -f sous/compose.yaml config | grep COULEUR; echo "-- sans aucun .env"; rm sous/.env .env; docker compose -f sous/compose.yaml config 2>&1 | grep -iE "COULEUR|warn"
```

**B03**

```sh
mkdir -p /tmp/b && cd /tmp/b && printf "PARFUM=vanille\n" > .env && printf "fraise\n" > gout.txt && printf "services:\n  glace:\n    image: alpine:3.23.8\n    env_file: .env\n    secrets:\n      - gout\nsecrets:\n  gout:\n    file: ./gout.txt\n" > compose.yaml && docker compose config
```

**B04**

```sh
mkdir -p /tmp/srcs && cd /tmp/srcs && printf "services:\n  carnet:\n    image: alpine:3.23.8\n    volumes:\n      - pages:/pages\n      - ./brouillon:/brouillon\n    restart: on-failure\nvolumes:\n  pages:\n" > compose.yaml && docker compose config; echo "-- restart: toujours"; sed -i "s/on-failure/toujours/" compose.yaml; docker compose config >/dev/null; echo "exit=$?"
```

**B05**

```sh
mkdir -p /tmp/c && cd /tmp/c && printf "services:\n  un:\n    image: alpine:3.23.8\n    network_mode: host\n  deux:\n    image: alpine:3.23.8\n    links:\n      - trois\n  trois:\n    image: alpine:3.23.8\n    expose:\n      - \"8080\"\n    ports:\n      - \"8443:8443\"\n" > compose.yaml && docker compose config; echo "exit=$?"
```

**B06**

```sh
cd /tmp; for f in "FROM alpine" "FROM alpine:latest" "FROM alpine:3.23.8"; do printf "%s\nCMD [\"echo\", \"bonjour\"]\n" "$f" > Dockerfile; echo "-- $f"; hadolint --no-color Dockerfile; echo "exit=$?"; done
```

**B07**

```sh
cd /tmp; printf "FROM debian:12.15\nRUN apt-get update\nRUN apt-get install -y python3\nENV MOT_DE_PASSE=tournesol\nCMD python3 -m http.server 8000\n" > Dockerfile; cat -n Dockerfile; hadolint --no-color Dockerfile; echo "exit=$?"
```

**B08**

```sh
echo "-- sh -c une commande"; sh -c "ps -o pid,ppid,comm"; echo "-- sh -c deux commandes"; sh -c "ps -o pid,ppid,comm; true"; echo "-- bash -c une commande"; bash -c "ps -o pid,ppid,comm"; ls -l /bin/sh
```

**B09**

```sh
mkdir -p /tmp/j && printf "pid /tmp/j/nginx.pid;\nevents {}\nhttp {\n  server {\n    listen 127.0.0.1:8080;\n    return 200 \"une phrase servie par un jouet\\\\n\";\n  }\n}\n" > /tmp/j/jouet.conf && cat -n /tmp/j/jouet.conf && nginx -t -c /tmp/j/jouet.conf; nginx -c /tmp/j/jouet.conf; echo "nginx a rendu la main, code $?"; ps -o pid,ppid,user,args -e; curl -s http://127.0.0.1:8080/
```

**B10**

```sh
mkdir -p /tmp/j && printf "events {}\nhttp {\n  server {\n    listen 127.0.0.1:8080\n    return 200 \"x\";\n  }\n}\n" > /tmp/j/faute.conf && nginx -t -c /tmp/j/faute.conf; echo "exit=$?"; printf "events {}\nhttp {\n  server {\n    listne 127.0.0.1:8080;\n  }\n}\n" > /tmp/j/faute2.conf && nginx -t -c /tmp/j/faute2.conf; echo "exit=$?"
```

**B11**

```sh
grep -n -E "ssl_|user |daemon|include|worker_processes" /etc/nginx/nginx.conf; echo "--"; grep -v -E "^\s*#|^\s*$" /etc/nginx/sites-enabled/default; echo "--"; nginx -V 2>&1 | tr " " "\n" | grep -E "ssl|built with|fastcgi" 
```

**B12**

```sh
cd /tmp && openssl req -x509 -newkey rsa:2048 -nodes -keyout jouet.key -out jouet.crt -days 30 -subj "/CN=jouet.test" 2>&1 | tail -2; ls -l jouet.key jouet.crt; openssl x509 -in jouet.crt -noout -subject -issuer -dates; head -1 jouet.crt; head -1 jouet.key; openssl verify jouet.crt; echo "exit=$?"
```

**B13**

```sh
cd /tmp && openssl req -x509 -newkey rsa:2048 -nodes -keyout j.key -out j.crt -days 30 -subj "/CN=jouet.test" 2>/dev/null; openssl s_server -accept 127.0.0.1:8443 -cert j.crt -key j.key -www -quiet & for i in $(seq 100); do openssl s_client -connect 127.0.0.1:8443 </dev/null >/dev/null 2>&1 && break; sleep 0.1; done; for v in tls1 tls1_1 tls1_2 tls1_3; do echo "-- s_client -$v"; openssl s_client -connect 127.0.0.1:8443 -servername jouet.test -$v </dev/null 2>&1 | grep -E "^New,|Protocol *:|alert|no protocols|Verify return code|wrong version|unsupported" | sort -u; done
```

**B14**

```sh
cd /tmp && grep -c . /etc/ssl/openssl.cnf; grep -n -iE "MinProtocol|CipherString|seclevel" /etc/ssl/openssl.cnf || echo "openssl.cnf : ni MinProtocol, ni CipherString, ni SECLEVEL"; openssl req -x509 -newkey rsa:2048 -nodes -keyout j.key -out j.crt -days 30 -subj "/CN=jouet.test" 2>/dev/null; openssl s_server -accept 127.0.0.1:8443 -cert j.crt -key j.key -www -quiet -cipher "DEFAULT:@SECLEVEL=0" & for i in $(seq 100); do openssl s_client -connect 127.0.0.1:8443 </dev/null >/dev/null 2>&1 && break; sleep 0.1; done; for c in "" "-cipher DEFAULT:@SECLEVEL=0"; do echo "-- client -tls1_1 $c"; openssl s_client -connect 127.0.0.1:8443 -tls1_1 $c </dev/null 2>&1 | grep -E "^New,|Protocol *:|alert" | sort -u; done
```

**B15**

```sh
cd /tmp && openssl req -x509 -newkey rsa:2048 -nodes -keyout j.key -out j.crt -days 30 -subj "/CN=jouet.test" 2>/dev/null; openssl s_server -accept 127.0.0.1:8443 -cert j.crt -key j.key -www -quiet & for i in $(seq 100); do openssl s_client -connect 127.0.0.1:8443 </dev/null >/dev/null 2>&1 && break; sleep 0.1; done; echo "127.0.0.1 jouet.test" >> /etc/hosts; getent hosts jouet.test; echo "-- curl https sans -k"; curl -sS -o /dev/null https://jouet.test:8443/; echo "exit=$?"; echo "-- curl https -k"; curl -skv -o /dev/null https://jouet.test:8443/ 2>&1 | grep -E "SSL connection|subject:|issuer:|HTTP/1"; echo "-- curl --tlsv1.3 --tls-max 1.3"; curl -sk -o /dev/null -w "%{http_code}\n" --tlsv1.3 https://jouet.test:8443/; echo "-- curl http sur le port TLS"; curl -sS http://jouet.test:8443/; echo "exit=$?"; echo "-- curl http port 80 (rien n ecoute)"; curl -sS http://jouet.test/; echo "exit=$?"
```

**B16**

```sh
php-fpm8.2 -t; echo "exit=$?"; echo "-- php-fpm.conf"; grep -n -E "^;?(daemonize|pid|error_log|include)" /etc/php/8.2/fpm/php-fpm.conf; echo "-- www.conf (lignes actives)"; grep -v -E "^\s*;|^\s*$" /etc/php/8.2/fpm/pool.d/www.conf; echo "-- www.conf, lignes commentees utiles"; grep -n -E "^;(listen.allowed_clients|clear_env|env\[)" /etc/php/8.2/fpm/pool.d/www.conf; ls -ld /run/php 2>&1
```

**B17**

```sh
mkdir -p /tmp/f && cd /tmp/f && printf "[global]\npid = /tmp/f/fpm.pid\nerror_log = /tmp/f/fpm.log\n\n[jouet]\nuser = nobody\ngroup = nogroup\nlisten = 127.0.0.1:9123\npm = static\npm.max_children = 1\n" > jouet.conf && printf "<?php\necho \"bonjour de PHP \", PHP_VERSION, \"\\\\n\";\nvar_dump(getenv(\"JOUET\"));\n" > bonjour.php && cat -n jouet.conf bonjour.php && php-fpm8.2 -t -y jouet.conf; export JOUET=present; php-fpm8.2 -y jouet.conf; echo "php-fpm a rendu la main, code $?"; ps -o pid,ppid,user,args -C php-fpm8.2; echo "-- requete FastCGI avec SCRIPT_FILENAME"; SCRIPT_FILENAME=/tmp/f/bonjour.php REQUEST_METHOD=GET cgi-fcgi -bind -connect 127.0.0.1:9123; echo; echo "-- sans SCRIPT_FILENAME"; REQUEST_METHOD=GET cgi-fcgi -bind -connect 127.0.0.1:9123; echo; echo "-- fichier absent"; SCRIPT_FILENAME=/tmp/f/absent.php REQUEST_METHOD=GET cgi-fcgi -bind -connect 127.0.0.1:9123; echo; echo "-- journal"; cat fpm.log
```

**B18**

```sh
mkdir -p /tmp/f && cd /tmp/f && for p in 9123 9124; do printf "[global]\npid = /tmp/f/fpm$p.pid\nerror_log = /tmp/f/fpm$p.log\n\n[jouet]\nuser = nobody\ngroup = nogroup\nlisten = 127.0.0.1:$p\npm = static\npm.max_children = 1\n" > j$p.conf; done; echo "clear_env = no" >> j9124.conf; printf "<?php\nvar_dump(getenv(\"JOUET\"), getenv(\"COULEUR\"));\n" > env.php; export JOUET=present; php-fpm8.2 -y j9123.conf; php-fpm8.2 -y j9124.conf; echo "-- 9123, defaut, requete nue (env -i)"; env -i SCRIPT_FILENAME=/tmp/f/env.php REQUEST_METHOD=GET cgi-fcgi -bind -connect 127.0.0.1:9123 | tail -2; echo "-- 9123, la requete porte COULEUR=vert"; env -i SCRIPT_FILENAME=/tmp/f/env.php REQUEST_METHOD=GET COULEUR=vert cgi-fcgi -bind -connect 127.0.0.1:9123 | tail -2; echo "-- 9124, clear_env = no, requete nue"; env -i SCRIPT_FILENAME=/tmp/f/env.php REQUEST_METHOD=GET cgi-fcgi -bind -connect 127.0.0.1:9124 | tail -2
```

**B19**

```sh
php-fpm8.2; echo "php-fpm (config par defaut) a rendu la main, code $?"; ss -xlp | grep -E "php|Netid"; ss -tlnp; ls -l /run/php/
```

**B20**

```sh
ls -ld /var/lib/mysql /run/mysqld 2>&1; ls /var/lib/mysql | head -20; grep -rn -E "^(bind-address|skip-networking|port|socket|datadir|user)" /etc/mysql/; my_print_defaults mysqld
```

**B21**

```sh
mariadbd --user=mysql >/tmp/m.log 2>&1 & for i in $(seq 150); do mariadb-admin ping >/dev/null 2>&1 && break; sleep 0.1; done; mariadb-admin ping; echo "-- ecoute"; ss -tlnp | grep -E "3306|State"; ss -xlp | grep mysqld.sock | cut -c1-80; echo "-- comptes"; mariadb -e "SELECT user, host, JSON_VALUE(priv, \"\$.plugin\") AS plugin FROM mysql.global_priv ORDER BY user;"; echo "-- bases"; mariadb -e "SHOW DATABASES;"; echo "-- qui suis-je"; mariadb -e "SELECT USER(), CURRENT_USER();"
```

**B22**

```sh
mariadbd --user=mysql >/tmp/m.log 2>&1 & for i in $(seq 150); do mariadb-admin ping >/dev/null 2>&1 && break; sleep 0.1; done; echo "-- SHOW CREATE USER root"; mariadb -N -e "SHOW CREATE USER root@localhost;"; echo "-- root par le socket"; mariadb -N -e "SELECT CURRENT_USER();"; echo "-- root par TCP 127.0.0.1"; mariadb -h 127.0.0.1 -N -e "SELECT CURRENT_USER();"; echo "exit=$?"; echo "-- utilisateur systeme nobody par le socket"; runuser -u nobody -- mariadb -N -e "SELECT 1;"; echo "exit=$?"; echo "-- variables reseau"; mariadb -N -e "SHOW VARIABLES WHERE Variable_name IN (\"bind_address\",\"port\",\"skip_networking\",\"skip_name_resolve\",\"socket\",\"datadir\");"
```

**B23**

```sh
mkdir /tmp/vide && chown mysql:mysql /tmp/vide && timeout 10 mariadbd --user=mysql --datadir=/tmp/vide; echo "exit=$?"; ls /tmp/vide
```

**B24**

```sh
timeout 10 mariadbd 2>&1 | grep -E "ERROR|root"; echo "exit=${PIPESTATUS[0]}"; echo "-- mariadbd --help --verbose (extraits)"; mariadbd --help --verbose 2>/dev/null | grep -E "^(bind-address|skip-networking|port|user|datadir) " 
```

**B25**

```sh
cat /etc/debian_version; uname -sr; cat /proc/version | cut -c1-90; ls -A /boot | wc -l; dpkg -l "linux-image*" 2>&1 | tail -1; ps -e --no-headers | wc -l; command -v systemctl init || echo "ni systemctl ni init"; hostname; cat /etc/hostname
```

**B26**

```sh
dpkg -S /usr/bin/systemctl; systemctl status nginx 2>&1 | head -2; echo "exit=$?"; ps -p 1 -o comm=
```

**B27**

```sh
mariadbd --user=mysql >/tmp/m.log 2>&1 & for i in $(seq 120); do mariadb-admin ping >/dev/null 2>&1 && break; sleep 0.1; done; mariadb-admin ping; echo "shell : $$"; ps -o pid,ppid,comm -C mariadbd
```

**H01**

```sh
docker run --name inception-carte-ecrit alpine:3.23.8 sh -c "echo salut > /note.txt; cat /note.txt"; docker diff inception-carte-ecrit; docker ps -a --filter name=inception-carte-ecrit --format "{{.Names}} {{.Image}} {{.Status}}"; echo "-- un autre conteneur, meme image"; docker run --rm alpine:3.23.8 cat /note.txt; echo "exit=$?"; echo "-- le premier existe toujours, arrete"; docker start -a inception-carte-ecrit; docker rm inception-carte-ecrit
```

**H02**

```sh
cd hote/couches; cat -n Dockerfile; for essai in 1 2; do echo "== construction $essai"; docker build --progress=plain -t inception-carte-couches:h . 2>&1 | grep -E "^#[0-9]+ \[[0-9]/[0-9]\]|CACHED|naming to"; done; echo "== deux.txt modifie"; echo DEUX > deux.txt; docker build --progress=plain -t inception-carte-couches:h . 2>&1 | grep -E "^#[0-9]+ \[[0-9]/[0-9]\]|CACHED"; echo deux > deux.txt; docker run --rm inception-carte-couches:h; echo "== history"; docker history --format "{{.CreatedBy}} | {{.Size}}" inception-carte-couches:h
```

**H03**

```sh
for mode in "" "--init"; do n=inception-carte-pid1; docker run -d $mode --name $n alpine:3.23.8 sleep 300 >/dev/null; echo "== docker run $mode ... sleep 300"; docker exec $n ps -o pid,comm; /usr/bin/time -p docker stop -t 3 $n 2>&1 | grep -E "real|inception"; docker inspect -f "ExitCode={{.State.ExitCode}}" $n; docker rm $n >/dev/null; done
```

**H04**

```sh
docker build -q -t inception-carte-forme:h hote/forme >/dev/null; echo "Cmd = $(docker image inspect -f "{{json .Config.Cmd}}" inception-carte-forme:h)"; n=inception-carte-forme; for c in "inception-carte-forme:h" "alpine:3.23.8 sh -c \"sleep 300; echo fin\"" "debian:12.15 sh -c \"sleep 300\""; do eval docker run -d --name $n $c >/dev/null; echo "== $c"; docker top $n -o pid,ppid,args | awk "NR>1{print \$NF\" \"\$0}" | sed "s/^[^ ]* //" | cut -c1-80 ; docker exec $n ps -o pid,ppid,comm 2>/dev/null || docker exec $n sh -c "for p in /proc/[0-9]*; do printf \"%s %s\n\" \${p#/proc/} \$(cat \$p/comm); done"; /usr/bin/time -p docker stop -t 3 $n 2>&1 | grep real; docker inspect -f "ExitCode={{.State.ExitCode}}" $n; docker rm $n >/dev/null; done
```

**H05**

```sh
p=inception-carte-; docker run -d --name ${p}demon alpine:3.23.8 crond >/dev/null; docker run -d --name ${p}premierplan alpine:3.23.8 crond -f >/dev/null; sleep 2; docker ps -a --filter name=${p}demon --filter name=${p}premierplan --format "{{.Names}} | {{.Command}} | {{.Status}}"; docker exec ${p}premierplan ps -o pid,comm; echo "== le contournement"; docker run -d --restart on-failure --name ${p}rustine alpine:3.23.8 sh -c "nc -lk -p 8080 -e echo bonjour & tail -f /dev/null" >/dev/null; sleep 1; docker exec ${p}rustine ps -o pid,comm; docker exec ${p}rustine pkill nc; sleep 2; echo "-- apres pkill nc"; docker exec ${p}rustine ps -o pid,comm; docker ps --filter name=${p}rustine --format "{{.Names}} | {{.Status}}"; docker inspect -f "RestartCount={{.RestartCount}}" ${p}rustine; docker rm -f ${p}demon ${p}premierplan ${p}rustine >/dev/null
```

**H06**

```sh
p=inception-carte-; docker run -d --restart on-failure --name ${p}rustine alpine:3.23.8 sh -c "nc -lk -p 8080 -e echo bonjour & tail -f /dev/null" >/dev/null; sleep 1; docker exec ${p}rustine sh -c "nc 127.0.0.1 8080 </dev/null"; docker exec ${p}rustine ps -o pid,stat,comm; docker exec ${p}rustine kill -9 7; sleep 2; echo "-- apres kill -9 du service (pid 7)"; docker exec ${p}rustine ps -o pid,stat,comm; docker exec ${p}rustine sh -c "nc 127.0.0.1 8080 </dev/null; echo exit=\$?"; docker ps --filter name=${p}rustine --format "{{.Names}} | {{.Status}}"; docker inspect -f "RestartCount={{.RestartCount}}" ${p}rustine; docker rm -f ${p}rustine >/dev/null; echo "== meme chose avec --init"; docker run -d --init --name ${p}rustine2 alpine:3.23.8 sh -c "nc -lk -p 8080 -e echo bonjour & tail -f /dev/null" >/dev/null; sleep 1; docker exec ${p}rustine2 ps -o pid,stat,comm; docker exec ${p}rustine2 pkill -9 nc; sleep 1; docker exec ${p}rustine2 ps -o pid,stat,comm; docker rm -f ${p}rustine2 >/dev/null
```

**H07**

```sh
p=inception-carte-r; docker run -d --name ${p}1 --restart on-failure:2 alpine:3.23.8 sh -c "echo demarre; exit 3" >/dev/null; docker run -d --name ${p}2 --restart always alpine:3.23.8 sh -c "echo demarre; exit 0" >/dev/null; docker run -d --name ${p}3 --restart no alpine:3.23.8 sh -c "echo demarre; exit 3" >/dev/null; docker run -d --name ${p}4 --restart unless-stopped alpine:3.23.8 sleep 300 >/dev/null; docker run -d --name ${p}5 --restart always alpine:3.23.8 sleep 300 >/dev/null; sleep 6; docker stop -t 1 ${p}4 >/dev/null; docker kill ${p}5 >/dev/null; sleep 3; for i in 1 2 3 4 5; do docker inspect -f "{{.Name}} policy={{.HostConfig.RestartPolicy.Name}}:{{.HostConfig.RestartPolicy.MaximumRetryCount}} RestartCount={{.RestartCount}} Status={{.State.Status}} ExitCode={{.State.ExitCode}}" ${p}$i; done; echo "-- journal de ${p}1"; docker logs ${p}1; docker rm -f ${p}1 ${p}2 ${p}3 ${p}4 ${p}5 >/dev/null; echo "== politique invalide"; docker run -d --name ${p}6 --restart toujours alpine:3.23.8 true; echo "exit=$?"; docker rm -f ${p}6 2>/dev/null
```

**H08**

```sh
p=inception-carte-; docker network create ${p}reseau >/dev/null; docker run -d --name ${p}n1 --network ${p}reseau alpine:3.23.8 nc -lk -p 8080 -e echo bonjour >/dev/null; docker run -d --name ${p}b1 alpine:3.23.8 nc -lk -p 8080 -e echo bonjour >/dev/null; sleep 1; echo "== reseau cree par l utilisateur : par le nom"; docker run --rm --network ${p}reseau alpine:3.23.8 sh -c "cat /etc/resolv.conf | grep -v ^#; nslookup ${p}n1 2>&1 | grep -E \"Server|Name|Address\"; nc -w 2 ${p}n1 8080 </dev/null"; echo "== bridge par defaut : par le nom"; docker run --rm alpine:3.23.8 sh -c "grep nameserver /etc/resolv.conf; nc -w 2 ${p}b1 8080 </dev/null; echo exit=\$?"; ip=$(docker inspect -f "{{.NetworkSettings.Networks.bridge.IPAddress}}" ${p}b1); echo "== bridge par defaut : par l adresse $ip"; docker run --rm alpine:3.23.8 nc -w 2 $ip 8080 </dev/null; echo "== depuis le reseau de l utilisateur vers le bridge par defaut"; docker run --rm --network ${p}reseau alpine:3.23.8 sh -c "nc -w 2 $ip 8080 </dev/null; echo exit=\$?"; echo "== reseaux"; docker network ls --format "{{.Name}} {{.Driver}}" | grep -E "^(bridge|host|none|${p})"; docker network inspect -f "{{range .IPAM.Config}}{{.Subnet}} {{.Gateway}}{{end}}" ${p}reseau bridge; docker rm -f ${p}n1 ${p}b1 >/dev/null; docker network rm ${p}reseau >/dev/null
```

**H09**

```sh
p=inception-carte-; docker run -d --name ${p}publie -p 127.0.0.1:18080:8080 alpine:3.23.8 nc -lk -p 8080 -e echo bonjour >/dev/null; docker run -d --name ${p}cache alpine:3.23.8 nc -lk -p 8080 -e echo bonjour >/dev/null; sleep 1; docker ps --filter name=${p}publie --filter name=${p}cache --format "{{.Names}} | ports: {{.Ports}}"; docker image inspect -f "ExposedPorts={{json .Config.ExposedPorts}}" alpine:3.23.8; echo "-- depuis l hote (macOS), port publie 18080"; nc -w 2 127.0.0.1 18080 </dev/null; echo "-- depuis l hote, port 8080 du conteneur non publie"; nc -w 2 -z 127.0.0.1 8080; echo "exit=$?"; docker rm -f ${p}publie ${p}cache >/dev/null
```

**H10**

```sh
p=inception-carte-; docker build -q -t ${p}vol:h hote/vol >/dev/null; docker volume create ${p}carnet >/dev/null; echo "== volume nomme, deux conteneurs successifs"; docker run --rm -v ${p}carnet:/donnees ${p}vol:h sh -c "ls /donnees; echo ecrit par le conteneur 1 > /donnees/c1.txt"; docker run --rm -v ${p}carnet:/donnees ${p}vol:h ls /donnees; docker volume inspect -f "Name={{.Name}} Driver={{.Driver}} Mountpoint={{.Mountpoint}}" ${p}carnet; echo "== bind mount d un dossier vide de l hote"; docker run --rm -v "$PWD/hote/vide":/donnees ${p}vol:h sh -c "ls -A /donnees | wc -l"; echo "== image modifiee, volume deja rempli"; printf "FROM alpine:3.23.8\nRUN mkdir /donnees && echo \"nouvelle version\" > /donnees/image.txt\n" | docker build -q -t ${p}vol:h2 - >/dev/null; docker run --rm -v ${p}carnet:/donnees ${p}vol:h2 cat /donnees/image.txt; docker run --rm ${p}vol:h2 cat /donnees/image.txt; docker volume rm ${p}carnet >/dev/null; echo "== volume anonyme"; docker run --name ${p}anon -v /donnees ${p}vol:h true; docker inspect -f "{{range .Mounts}}{{.Type}} {{.Name}}{{end}}" ${p}anon | cut -c1-30; docker rm -v ${p}anon >/dev/null
```

**H11**

```sh
cd hote/pile; P="docker compose -p inception-carte-pile"; $P up -d --build 2>&1 | grep -E "Started|Error" | tail -4; sleep 5; echo "== logs"; $P logs --no-color client horloge; echo "== ps"; $P ps -a --format "{{.Service}} | {{.Name}} | {{.Image}} | {{.Status}}"; docker images --format "{{.Repository}}:{{.Tag}}" | grep inception-carte-pile; docker network ls --format "{{.Name}}" | grep inception-carte-pile; docker volume ls --format "{{.Name}}" | grep inception-carte-pile; echo "== down"; $P down 2>&1 | tail -2; docker volume ls --format "{{.Name}}" | grep inception-carte-pile; echo "== down -v"; $P down -v 2>&1 | tail -2; echo "volumes restants : $(docker volume ls --format "{{.Name}}" | grep -c inception-carte-pile)"
```

**H12**

```sh
cd hote/glace; P="docker compose -p inception-carte-glace"; $P up -d 2>&1 | tail -1; c=inception-carte-glace-glace-1; echo "== docker inspect : Env"; docker inspect -f "{{json .Config.Env}}" $c; echo "== dans le conteneur"; docker exec $c sh -c "echo PARFUM=\$PARFUM; ls -l /run/secrets/; cat /run/secrets/gout; env | grep -c fraise"; echo "== docker inspect : Mounts"; docker inspect -f "{{range .Mounts}}{{.Type}} {{.Source}} -> {{.Destination}} rw={{.RW}}{{println}}{{end}}" $c | sed "s#$PWD#<dossier du projet>#"; $P down 2>&1 | tail -1
```

**H13**

```sh
cd hote/fuite; cat -n Dockerfile; docker build -q --build-arg CODE_CADENAS=4242 -t inception-carte-fuite:h . >/dev/null 2>&1; echo "== docker history"; docker history --no-trunc --format "{{.CreatedBy}}" inception-carte-fuite:h | head -3; echo "== docker image inspect : Env"; docker image inspect -f "{{json .Config.Env}}" inception-carte-fuite:h; echo "== hadolint (image du banc, sans demon)"; docker run --rm -i --network none horizon-docs-verif-inception:12 hadolint --no-color - < Dockerfile; echo "hadolint exit=$?"
```

**H14**

```sh
cd hote/check; for e in "MOT_DE_PASSE=tournesol" "JOUET_PASSWORD=tournesol"; do printf "FROM alpine:3.23.8\nENV $e\nCMD echo bonjour\n" > Dockerfile; echo "== ENV $e"; docker build --check . 2>&1 | grep -E "WARNING|Check complete|warning" ; done
```

**H15**

```sh
cd hote/toujours; cat compose.yaml; docker compose -p inception-carte-toujours config >/dev/null; echo "config exit=$?"; docker compose -p inception-carte-toujours up -d 2>&1 | tail -3; echo "up exit=${PIPESTATUS[0]}"; docker compose -p inception-carte-toujours down 2>&1 | tail -1
```

**H16**

```sh
p=inception-carte-; docker network create ${p}lo >/dev/null; docker network create ${p}autre >/dev/null; docker run -d --name ${p}boucle --network ${p}lo alpine:3.23.8 nc -lk -s 127.0.0.1 -p 8080 -e echo bonjour >/dev/null; docker run -d --name ${p}partout --network ${p}lo alpine:3.23.8 nc -lk -p 8080 -e echo bonjour >/dev/null; sleep 1; echo "-- dans le meme conteneur, 127.0.0.1"; docker exec ${p}boucle nc -w 2 127.0.0.1 8080 </dev/null; echo "-- autre conteneur, meme reseau, serveur sur 127.0.0.1"; docker run --rm --network ${p}lo alpine:3.23.8 sh -c "nc -v -w 2 ${p}boucle 8080 </dev/null; echo exit=\$?" 2>&1; echo "-- autre conteneur, meme reseau, serveur sur toutes les adresses"; docker run --rm --network ${p}lo alpine:3.23.8 sh -c "nc -v -w 2 ${p}partout 8080 </dev/null; echo exit=\$?" 2>&1; ip=$(docker inspect -f "{{(index .NetworkSettings.Networks \"${p}lo\").IPAddress}}" ${p}partout); echo "-- depuis un autre reseau, par l adresse $ip"; docker run --rm --network ${p}autre alpine:3.23.8 sh -c "nc -v -w 2 $ip 8080 </dev/null; echo exit=\$?" 2>&1; docker rm -f ${p}boucle ${p}partout >/dev/null; docker network rm ${p}lo ${p}autre >/dev/null
```

**H16b**

```sh
p=inception-carte-; docker network create ${p}lo >/dev/null; docker run -d --name ${p}boucle --network ${p}lo alpine:3.23.8 nc -lk -s 127.0.0.1 -p 8080 -e echo bonjour >/dev/null; sleep 1; docker exec ${p}boucle netstat -tln; docker run --rm --network ${p}lo alpine:3.23.8 sh -c "nc -z -v -w 2 ${p}boucle 8080; echo exit=\$?; wget -q -T 2 -O- http://${p}boucle:8080/; echo wget exit=\$?" 2>&1; docker rm -f ${p}boucle >/dev/null; docker network rm ${p}lo >/dev/null
```

