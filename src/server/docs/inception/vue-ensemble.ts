// Page « Vue d'ensemble » : matiere dans docs/ressources/inception-carte.md, sections 1, 2 et concept 1.
// Les sorties sont celles du banc (horizon-docs-verif-inception:12, Debian 12.15 arm64, sans demon Docker) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Anti-corrige (carte 5.C) : aucun fichier du projet, aucun ordre de montage ; les jouets ne servent ni WordPress ni une base.
// Les citations du sujet viennent du PDF v5.3 (pdftotext -layout) ; celles de la fiche, de la transcription publique relevee par la carte (2.1).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const NOYAU = `cat /etc/debian_version; uname -sr`

const NOMS = `cd "$(mktemp -d)" && mkdir srcs
touch Makefile README.md User_doc.md DEV_DOC.md srcs/docker-compose.yaml
for f in Makefile README.md USER_DOC.md DEV_DOC.md srcs/docker-compose.yml; do
\tif [ -e "$f" ]; then echo "present $f"; else echo "absent  $f"; fi
done`

const RELIRE = `cd "$(mktemp -d)"
cat > horloge.sh <<'EOF'
#!/bin/bash
while :; do
\tdate
\tsleep 60
done
EOF
grep -rnE 'network: host|links:|--link|tail -f|sleep infinity|while true|bash' .`

export const vueDEnsemble: DocsPage = {
  projet: 'inception',
  slug: 'vue-ensemble',
  titre: "Vue d'ensemble",
  intro: `Après cette page, tu sauras ce que le sujet 5.3 d'Inception te demande de rendre, ce qui change par rapport aux projets en C, ce que la feuille de correction fait faire, ce que le sujet ne dit pas, ce qu'exigent le README et les deux autres fichiers de documentation, et dans quel ordre lire les concepts.`,
  duree: '15 min avec les tests',
  prerequis: null,
  mans: ['man 1 uname', 'man 1 grep'],
  comprendre: [
    { type: 'titre', id: 'rendu', texte: 'Ce que le sujet 5.3 demande de rendre' },
    {
      type: 'texte',
      texte: `Cette fois, tu ne rends ni fonction ni programme${N}: tu rends **une infrastructure**. Le chapitre V commence ainsi${N}: «${N}This project consists of having you set up a small infrastructure composed of different services under specific rules. The whole project has to be done in a virtual machine. You have to use docker compose.${N}» Ce que tu écris, ce sont des fichiers qui décrivent des services${N}: un \`Makefile\`, un \`docker-compose.yml\`, un Dockerfile par service, des fichiers de configuration et des scripts.`,
    },
    {
      type: 'texte',
      texte: `Le chapitre III fixe leur place${N}: «${N}All the files required for the configuration of your project must be placed in a srcs folder.${N}» et «${N}A Makefile is also required and must be located at the root of your directory. It must set up your entire application (i.e., it has to build the Docker images using docker-compose.yml).${N}» L'arborescence donnée en exemple met à la racine le \`Makefile\`, un dossier \`secrets\` et \`srcs\`${N}; dans \`srcs\`, le \`docker-compose.yml\`, un fichier \`.env\` et un dossier \`requirements\` qui contient un dossier par service (\`mariadb\`, \`nginx\`, \`wordpress\`), plus \`bonus\` et \`tools\`${N}; dans chaque service, un \`Dockerfile\`, un \`.dockerignore\` et deux dossiers, \`conf\` et \`tools\`.`,
    },
    {
      type: 'texte',
      texte: `Ce qui change par rapport aux projets précédents${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une machine virtuelle', texte: `«${N}This project needs to be done on a Virtual Machine.${N}» Docker tourne dans ta VM, et c'est elle que la feuille de correction fait redémarrer. Sur un Mac, Docker Desktop fait tourner sa propre VM Linux${N}: ce n'est pas la VM que demande le sujet.` },
        { titre: 'Ni Norme ni fonctions autorisées', texte: `Les règles portent sur des outils et des pratiques${N}: d'où viennent les images, quels tags, où vont les mots de passe, quel réseau, quels volumes, ce qui tourne en PID 1.` },
        { titre: 'Rien n\'est fourni tout fait', texte: `«${N}This means you have to build the Docker images of your project yourself. It is then forbidden to pull ready-made Docker images, as well as using services such as DockerHub (Alpine/Debian being excluded from this rule).${N}» Seules les images de base Alpine et Debian se téléchargent.` },
        { titre: 'Trois fichiers de documentation', texte: `\`README.md\`, \`USER_DOC.md\` et \`DEV_DOC.md\`, à la racine (voir plus bas).` },
        { titre: 'Un mot de passe dans git fait échouer le projet', texte: `«${N}Any credentials, API keys, or passwords found in your Git repository (outside of properly configured secrets) will result in project failure.${N}»` },
      ],
    },
    {
      type: 'texte',
      texte: `Le sujet liste ce qu'il faut mettre en place${N}: «${N}A Docker container that contains NGINX with TLSv1.2 or TLSv1.3 only.${N}», «${N}A Docker container that contains WordPress + php-fpm (it must be installed and configured) only, without nginx.${N}», «${N}A Docker container that contains MariaDB only, without nginx.${N}», un volume pour la base, un second pour les fichiers du site, «${N}You must use Docker named volumes for these two persistent storages. Bind mounts are not allowed for these volumes.${N}», et «${N}A docker-network that establishes the connection between your containers.${N}» Puis${N}: «${N}Your containers have to restart in case of a crash.${N}»`,
    },
    {
      type: 'texte',
      texte: `Les règles générales du chapitre V, mot pour mot${N}: «${N}Each Docker image must have the same name as its corresponding service.${N}», «${N}Each service has to run in a dedicated container.${N}», «${N}For performance reasons, the containers must be built either from the penultimate stable version of Alpine or Debian. The choice is yours.${N}» et «${N}You also have to write your own Dockerfiles, one per service.${N}» L'avant-dernière version stable change avec le temps${N}: la page [Images et conteneurs](/comprendre/inception/images-et-conteneurs) dit comment la vérifier le jour de ta soutenance.`,
    },
    {
      type: 'texte',
      texte: `Un encadré du sujet prévient${N}: «${N}A Docker container is not a virtual machine.${N}» Le banc de ces pages est un conteneur construit depuis \`debian:12.15\`. Il affiche sa version de Debian, puis le système et la version du noyau qui le font tourner.`,
    },
    {
      type: 'prediction',
      id: 'noyau',
      terminal: 'bash',
      commande: NOYAU,
      placeholder: 'La version de Debian, puis le noyau',
      sortie: '12.15\nLinux 6.12.69-linuxkit',
      surligner: ['linuxkit'],
      explication: `Les fichiers sont ceux de Debian 12.15, mais le noyau n'est pas un noyau Debian${N}: \`linuxkit\` est celui de la VM de Docker Desktop, sur la machine qui a fait tourner le banc. Un conteneur n'apporte pas de noyau${N}; il utilise celui de la machine qui fait tourner Docker. Sur ta VM, tu devrais voir le noyau de ta VM, quelle que soit l'image (déduit, à vérifier sur ta VM). C'est la première des quatre comparaisons que le README impose («${N}Virtual Machines vs Docker${N}»)${N}; la page [Images et conteneurs](/comprendre/inception/images-et-conteneurs) la reprend.`,
      verif: { commande: NOYAU, attendu: '(?<![\\s\\S])12\\.15\\nLinux \\S+\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le chapitre IX ajoute une phrase à prendre au mot${N}: «${N}Don’t hesitate to double-check the names of your folders and files to ensure they are correct.${N}» Ce petit script crée quelques fichiers vides, puis cherche ceux que le sujet nomme. Deux noms ont été tapés un peu différemment.`,
    },
    {
      type: 'prediction',
      id: 'noms',
      terminal: 'bash',
      commande: NOMS,
      placeholder: 'present ou absent, pour chacun des cinq noms',
      sortie: 'present Makefile\npresent README.md\nabsent  USER_DOC.md\npresent DEV_DOC.md\nabsent  srcs/docker-compose.yml',
      surligner: ['absent  USER_DOC.md', 'absent  srcs/docker-compose.yml'],
      explication: `Sous Linux, \`User_doc.md\` et \`USER_DOC.md\` sont deux noms différents${N}: la casse compte. Et \`docker-compose.yaml\` n'est pas \`docker-compose.yml\`. docker compose accepte plusieurs noms de fichier, mais le sujet et la feuille de correction n'en citent qu'un. Ce genre d'écart ne se voit pas à l'œil sur une liste de fichiers${N}: un test qui cherche les noms exacts le voit.`,
      verif: { commande: NOMS, attendu: '(?<![\\s\\S])present Makefile\\npresent README\\.md\\nabsent  USER_DOC\\.md\\npresent DEV_DOC\\.md\\nabsent  srcs/docker-compose\\.yml\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'interdits', texte: 'Les interdits et les obligations' },
    {
      type: 'texte',
      texte: `Les interdits sont dans des encadrés. Le premier${N}: «${N}A Docker container is not a virtual machine. Thus, it is not recommended to use any hacky patches based on ’tail -f’ and similar methods when trying to run it. Read about how daemons work and whether it’s a good idea to use them or not.${N}» Le deuxième${N}: «${N}Of course, using network: host or --link or links: is forbidden. The network line must be present in your docker-compose.yml file. Your containers must not be started with a command running an infinite loop. Thus, this also applies to any command used as entrypoint, or used in entrypoint scripts. The following are a few prohibited hacky patches: tail -f, bash, sleep infinity, while true.${N}» Le troisième renvoie à la lecture${N}: «${N}Read about PID 1 and the best practices for writing Dockerfiles.${N}» Ces trois encadrés sont le sujet des pages [Dockerfile et PID 1](/comprendre/inception/dockerfile-et-pid-1) et [Réseaux Docker](/comprendre/inception/reseaux-docker).`,
    },
    {
      type: 'texte',
      texte: `Un dernier encadré regroupe les obligations sur les secrets et l'entrée${N}: «${N}The latest tag is prohibited.${N}», «${N}No password must be present in your Dockerfiles.${N}», «${N}It is mandatory to use environment variables.${N}», «${N}Also, it is mandatory to use a .env file to store environment variables. It is strongly recommended that you use Docker secrets to store any confidential information.${N}» et «${N}Your NGINX container must be the only entrypoint into your infrastructure via the port 443 only, using the TLSv1.2 or TLSv1.3 protocol.${N}»`,
    },
    {
      type: 'texte',
      texte: `Deux exigences touchent WordPress et le nom de domaine. «${N}In your WordPress database, there must be two users, one of them being the administrator.${N}» Le nom de l'administrateur ne peut contenir ni \`admin\`, ni \`Admin\`, ni \`administrator\`, ni \`Administrator\` (le sujet cite \`admin-123\` en exemple de nom refusé). Et «${N}This domain name must be login.42.fr. Again, you have to use your own login.${N}», avec ce domaine qui pointe vers l'adresse IP locale.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `L'arborescence d'exemple montre \`secrets/credentials.txt\`, \`secrets/db_password.txt\`, \`secrets/db_root_password.txt\` et \`srcs/.env\`. Le texte, lui, dit${N}: «${N}For obvious security reasons, any credentials, API keys, passwords, etc., must be saved locally in various ways/files and ignored by git.${N}» L'exemple montre des fichiers locaux, que le texte demande d'ignorer par git. La feuille de correction le contrôle dès ses tests préliminaires${N}: «${N}In case any credentials, API keys are available in the git repository and outside of the .env file created during the evaluation, the evaluation stop and the mark is 0.${N}» Comment recréer ces valeurs sur le poste du correcteur, c'est à toi de le prévoir. Et un fichier déjà commité ne disparaît pas parce que tu l'ajoutes ensuite au \`.gitignore\`${N}: «${N}Files already tracked by Git are not affected${N}» (\`man gitignore\`).`,
    },

    { type: 'titre', id: 'fiche', texte: 'Ce que la feuille de correction fait faire' },
    {
      type: 'texte',
      texte: `La seule copie publique de la feuille de correction, [une transcription en anglais](https://github.com/wormav/42_eval/tree/main/Cursus/Inception), n'a ni capture ni date. Elle ne parle ni des Docker secrets, ni du README, ni de \`USER_DOC.md\` et \`DEV_DOC.md\`, ni de la modification en soutenance${N}: elle est plus ancienne que la 5.3, et celle de l'intra peut différer. Ce qu'elle fait faire tient en quatre temps${N}: tout effacer, relire, construire, puis contrôler chaque service et redémarrer la VM.`,
    },
    {
      type: 'texte',
      texte: `**Tout effacer.** Avant de commencer, le correcteur lance${N}: \`docker stop $(docker ps -qa); docker rm $(docker ps -qa); docker rmi -f $(docker images -qa); docker volume rm $(docker volume ls -q); docker network rm $(docker network ls -q) 2>/dev/null\`. Cette ligne arrête et supprime tous les conteneurs, toutes les images, tous les volumes et tous les réseaux créés sur la machine (\`bridge\`, \`host\` et \`none\` ne se suppriment pas, d'où le \`2>/dev/null\` final). Ta pile doit donc se reconstruire de zéro avec \`make\`, sans image en cache ni volume Docker déjà rempli.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Cette commande ne trie pas${N}: elle efface aussi tout ce qui n'a rien à voir avec Inception. Ne la lance que dans la VM du projet, jamais sur une machine qui sert à autre chose.`,
    },
    {
      type: 'texte',
      texte: `**Relire.** Le correcteur lit tes fichiers, et plusieurs lignes interdites arrêtent la correction sur-le-champ («${N}the evaluation ends now${N}»). Dans le \`docker-compose.yml\`${N}: «${N}There musn't be 'network: host' in it or 'links:'. Otherwise, the evaluation ends now.${N}» et «${N}There must be 'network(s)' in it.${N}» Dans le \`Makefile\` et les scripts, pas de \`--link\`. Dans les Dockerfiles, ni \`tail -f\` ni «${N}any command run in background${N}» dans l'ENTRYPOINT, ni \`bash\` ou \`sh\` utilisés «${N}but not for running a script${N}» (la fiche cite «${N}nginx & bash${N}»). Dans tous les scripts du dépôt, aucune boucle infinie. \`sh\` et le programme lancé en arrière-plan viennent de la fiche, pas du sujet. Puis${N}: «${N}Run the Makefile.${N}»`,
    },
    {
      type: 'texte',
      texte: `**Contrôler.** Viennent les questions orales («${N}How Docker and docker compose work${N}», «${N}The benefit of Docker compared to VMs${N}», «${N}The pertinence of the directory structure required for this project${N}», la différence entre une image utilisée avec et sans compose), puis un bloc par service. La fiche fait ouvrir le site par le port 443 et vérifie qu'un certificat TLS est utilisé${N}; elle fait essayer le port 80 et attend qu'on ne puisse **pas** s'y connecter, un test que le sujet ne décrit pas («${N}via the port 443 only${N}»). Elle fait lancer \`docker network ls\` et demande d'expliquer le réseau${N}; elle fait lancer \`docker volume inspect\` et vérifie que la sortie contient \`/home/login/data/\`${N}; elle fait ajouter un commentaire avec l'utilisateur WordPress, modifier une page avec l'administrateur, et expliquer comment se connecter à la base. La fiche refuse aussi tout Dockerfile qui ne commence pas par \`FROM alpine:X.X.X\` ou \`FROM debian:XXXXX\` («${N}or any other local image${N}»).`,
    },
    {
      type: 'texte',
      texte: `**Redémarrer.** Le bloc «${N}Persistence!${N}» dit${N}: «${N}You have to reboot the virtual machine. Once it has restarted, launch docker compose again. Then, verify that everything is functional, and that both WordPress and MariaDB are configured. The changes you made previously to the WordPress website should still be here.${N}» C'est la VM qui redémarre, pas seulement les conteneurs${N}: le commentaire et la page modifiée doivent avoir survécu. La page [Volumes et persistance](/comprendre/inception/volumes-et-persistance) pose les questions que ce test soulève.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Ce que la fiche publique ne contrôle pas${N}: la politique de redémarrage, les Docker secrets, le refus de TLS 1.0 et 1.1. Sur TLS, elle dit seulement «${N}The use of a TLS v1.2/v1.3 certificate is mandatory and must be demonstrated.${N}»${N}: l'outil de la démonstration est à ton choix, et la page [NGINX et TLS](/comprendre/inception/nginx-et-tls) montre ce qu'un test prouve vraiment.`,
    },

    { type: 'titre', id: 'non-dit', texte: 'Ce que le sujet ne dit pas' },
    {
      type: 'texte',
      texte: `Le sujet laisse beaucoup de choix, et la soutenance te demandera de les défendre. Il ne donne **aucune version précise**${N}: ni numéro d'Alpine ou de Debian («${N}penultimate stable${N}», qui bouge), ni version de NGINX, de PHP, de MariaDB ou de WordPress. Il ne dit rien de la forme de \`CMD\` ou d'\`ENTRYPOINT\`, ni s'il faut un script d'entrée${N}: il ne donne que des interdits. «${N}restart in case of a crash${N}» n'impose aucune politique de redémarrage précise.`,
    },
    {
      type: 'texte',
      texte: `Les ports internes n'apparaissent que sur le schéma («${N}Here is an example diagram of the expected result${N}», une image)${N}: trois conteneurs dans un réseau Docker, 3306 entre la base et WordPress, 9000 entre WordPress et NGINX, 443 vers l'extérieur, et deux volumes. Le texte ne les cite pas. Il ne dit pas comment installer WordPress ni comment créer la base («${N}it must be installed and configured${N}»), ni comment nommer les volumes, le réseau ou le projet compose. Les quatre «${N}hacky patches${N}» sont des exemples («${N}a few prohibited hacky patches${N}»), pas une liste complète. Enfin, «${N}The latest tag is prohibited.${N}» ne précise pas s'il vise seulement les images de base ou aussi le tag des images que tu construis${N}: la page [docker compose](/comprendre/inception/docker-compose) montre pourquoi la question se pose.`,
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Pour chacun de ces silences, prépare une phrase${N}: ce que tu as choisi, et pourquoi. «${N}Le sujet ne l'interdisait pas${N}» n'est pas une raison${N}; citer la documentation lue et dire ce que ce choix change, si.`,
    },

    { type: 'titre', id: 'versions', texte: 'Version 5.3, version 5.4' },
    {
      type: 'texte',
      texte: `Ces pages citent la version **5.3** du sujet, celle de l'intra au moment où elles ont été écrites. Une version 5.4 circule en copie publique. Une seule phrase de fond change, celle qui place les volumes. En 5.3${N}: «${N}Both named volumes must store their data inside /home/login/data on the host machine. Replace "login" with your learner’s username.${N}» En 5.4${N}: «${N}These named volumes must be configured so that their data ends up in /home/login/data on the host machine. They remain Docker named volumes, not bind mounts. Replace "login" with your learner's username.${N}»`,
    },
    {
      type: 'texte',
      texte: `La 5.4 ne change pas l'exigence, elle précise une tension de la 5.3${N}: des volumes **nommés**, «${N}Bind mounts are not allowed for these volumes.${N}», et pourtant des données dans un dossier précis de la machine hôte, que la fiche vérifie dans la sortie de \`docker volume inspect\`. Comment concilier les trois${N}? C'est une question que tu dois résoudre${N}; la page [Volumes et persistance](/comprendre/inception/volumes-et-persistance) t'aide à la poser. Quelle version l'intra te sert aujourd'hui${N}: à vérifier sur l'intra, en tête du PDF («${N}Version: 5.3${N}»).`,
    },

    { type: 'titre', id: 'documentation', texte: 'README, USER_DOC et DEV_DOC' },
    {
      type: 'texte',
      texte: `Le README suit les règles du chapitre VI, communes aux projets du tronc commun${N}: un \`README.md\` à la racine, une première ligne en italique («${N}This project has been created as part of the 42 curriculum by <login1>[, <login2>[, <login3>[...]]].${N}»), des sections Description, Instructions et Resources, et l'usage de l'IA décrit dans Resources. Inception ajoute${N}: «${N}A Project description section must also explain the use of Docker and the sources included in the project. It must indicate the main design choices, as well as a comparison between${N}» quatre couples. «${N}Your README must be written in English.${N}»`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Virtual Machines vs Docker', texte: `Noyau, démarrage, isolement. [Images et conteneurs](/comprendre/inception/images-et-conteneurs).` },
        { titre: 'Secrets vs Environment Variables', texte: `Qui peut lire une valeur, et par quelle commande. [Secrets et variables](/comprendre/inception/secrets-et-variables).` },
        { titre: 'Docker Network vs Host Network', texte: `Qui se voit, par quel nom, et ce qui est joignable de l'extérieur. [Réseaux Docker](/comprendre/inception/reseaux-docker).` },
        { titre: 'Docker Volumes vs Bind Mounts', texte: `Qui gère le dossier, et ce qu'on voit au premier montage. [Volumes et persistance](/comprendre/inception/volumes-et-persistance).` },
      ],
    },
    {
      type: 'texte',
      texte: `Le chapitre VII, «${N}Prerequisites for validation${N}», exige deux fichiers de plus à la racine, en Markdown. \`USER_DOC.md\` explique à un utilisateur ou un administrateur comment comprendre les services fournis, démarrer et arrêter le projet, accéder au site et au panneau d'administration, «${N}Locate and manage credentials${N}» et vérifier que les services tournent. \`DEV_DOC.md\` explique à un développeur comment «${N}Set up the environment from scratch (prerequisites, configuration files, secrets)${N}», construire et lancer le projet avec le \`Makefile\` et docker compose, gérer conteneurs et volumes, et «${N}Identify where the project data is stored and how it persists.${N}» Ce dernier point est la question de la page sur les volumes${N}; le premier, celle des secrets recréés à la correction.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le titre du chapitre laisse entendre que sans ces deux fichiers le projet n'est pas validé. La fiche publique, plus ancienne, n'en parle pas${N}: à vérifier sur la fiche de l'intra. Le chapitre IV sur l'IA est le même que dans les autres projets, et le chapitre IX prévoit une courte modification en soutenance «${N}if it is mentioned in the evaluation guidelines${N}».`,
    },

    { type: 'titre', id: 'bonus', texte: 'Le bonus' },
    {
      type: 'texte',
      texte: `«${N}For this project, the bonus part is intended to be simple.${N}» Chaque service bonus a son Dockerfile et son conteneur${N}: «${N}A Dockerfile must be written for each additional service. Thus, each service will run inside its own container and will have, if necessary, its dedicated volume.${N}» La liste${N}: «${N}Set up redis cache for your WordPress website in order to properly manage the cache.${N}», «${N}Set up a FTP server container pointing to the volume of your WordPress website.${N}», «${N}Create a simple static website in the language of your choice except PHP (yes, PHP is excluded).${N}», «${N}Set up Adminer.${N}» et «${N}Set up a service of your choice that you think is useful. During the defense, you will have to justify your choice.${N}» Pour le bonus seulement, «${N}you may open more ports to suit your needs${N}».`,
    },
    {
      type: 'texte',
      texte: `Le bonus n'a pas de page à lui${N}: chaque service bonus demande les mêmes notions que l'obligatoire (une image, un Dockerfile, un service compose, parfois un volume ou un port). La fiche publique compte un point par bonus autorisé par le sujet, de 0 à 5.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}The bonus part will only be assessed if the mandatory part is completed perfectly. Perfect means the mandatory part has been fully completed and functions without any malfunctions. If you have not passed ALL the mandatory requirements, your bonus part will not be evaluated at all.${N}» Un commentaire WordPress perdu au redémarrage de la VM, et le bonus n'est pas regardé.`,
    },

    { type: 'titre', id: 'parcours', texte: 'Par où commencer' },
    {
      type: 'texte',
      texte: `Les concepts se lisent dans cet ordre${N}: ce qu'est un conteneur, puis ce qui le fait vivre, puis comment plusieurs conteneurs se trouvent et gardent leurs données, puis les trois services, et enfin les mots de passe. C'est un ordre de **lecture**, pas un ordre de montage${N}: chaque page montre un mécanisme sur un jouet, et c'est à toi d'en tirer ta pile.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Images et conteneurs', texte: `Un conteneur n'est pas une VM${N}; image figée, conteneur jetable, couches, tags. [Lire la page](/comprendre/inception/images-et-conteneurs).` },
        { titre: 'Dockerfile et PID 1', texte: `\`CMD\`, \`ENTRYPOINT\`, signaux, démons qui se détachent, et pourquoi \`tail -f\` est interdit. [Lire la page](/comprendre/inception/dockerfile-et-pid-1).` },
        { titre: 'docker compose', texte: `Services, noms des images et du projet, ordre de démarrage, redémarrage. [Lire la page](/comprendre/inception/docker-compose).` },
        { titre: 'Réseaux Docker', texte: `Se trouver par le nom, n'ouvrir qu'un port, \`host\` et \`links\`. [Lire la page](/comprendre/inception/reseaux-docker).` },
        { titre: 'Volumes et persistance', texte: `Volumes nommés, bind mounts, ce qui survit à quoi, et la question de \`/home/login/data\`. [Lire la page](/comprendre/inception/volumes-et-persistance).` },
        { titre: 'NGINX et TLS', texte: `Certificat auto-signé, versions négociées, ce que prouve un refus. [Lire la page](/comprendre/inception/nginx-et-tls).` },
        { titre: 'MariaDB', texte: `Le serveur, son dossier de données, ses comptes, l'adresse qu'il écoute. [Lire la page](/comprendre/inception/mariadb).` },
        { titre: 'WordPress et PHP-FPM', texte: `NGINX ne parle pas PHP${N}: FastCGI, et ce qu'il faut partager. [Lire la page](/comprendre/inception/wordpress-et-php-fpm).` },
        { titre: 'Secrets et variables', texte: `\`.env\`, variables d'environnement, secrets, et qui peut les lire. [Lire la page](/comprendre/inception/secrets-et-variables).` },
      ],
    },
  ],
  essaie: [
    { type: 'titre', id: 'relire', texte: 'Relire comme le correcteur' },
    {
      type: 'texte',
      texte: `Le sujet et la fiche citent des mots interdits${N}: \`network: host\`, \`links:\`, \`--link\`, \`tail -f\`, \`sleep infinity\`, \`while true\`, \`bash\`. Il est tentant de confier la relecture à \`grep\`. Voici un script jouet qui affiche l'heure en boucle, sans fin${N}: la fiche le refuserait («${N}Ensure none of them runs an infinite loop.${N}»). Le \`grep\` cherche tous les mots de la liste, dans tout le dossier.`,
    },
    {
      type: 'prediction',
      id: 'grep-relecture',
      terminal: 'bash',
      commande: RELIRE,
      placeholder: 'Les lignes que grep affiche',
      sortie: './horloge.sh:1:#!/bin/bash',
      surligner: ['#!/bin/bash'],
      explication: `\`grep\` ne trouve qu'une ligne, et c'est la seule qui ne pose pas de problème${N}: un \`#!/bin/bash\` qui dit quel interpréteur lit le script. La fiche ne refuse \`bash\` que s'il sert à autre chose qu'à lancer un script («${N}but not for running a script${N}»). La vraie faute passe${N}: \`while :\` est une boucle infinie qui n'écrit pas \`while true\`. D'autres interdits ont aussi des variantes que leur mot exact ne reconnaît pas${N}; la page [Réseaux Docker](/comprendre/inception/reseaux-docker) en montre une. Les interdits du sujet sont des exemples d'une règle («${N}must not be started with a command running an infinite loop${N}»)${N}: le correcteur relit, il ne cherche pas seulement des mots. Relis tes fichiers de la même façon.`,
      verif: { commande: RELIRE, attendu: '(?<![\\s\\S])\\./horloge\\.sh:1:#!/bin/bash\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'controles', texte: 'Écrire ses contrôles avant de construire' },
    {
      type: 'texte',
      texte: `La fiche est une liste de gestes. Écris-la **avant** de construire, sous forme de questions auxquelles ta pile devra répondre à la fin${N}; tu sauras ce que chaque service doit permettre avant d'écrire son Dockerfile. Pour chaque ligne, note la commande que tu lanceras et ce que tu attends${N}: c'est à toi de les trouver dans les pages et les documentations.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Après la commande de nettoyage', texte: `\`make\` reconstruit-il tout, sans image ni volume Docker déjà là${N}? Et la page d'installation de WordPress reste-t-elle invisible${N}?` },
        { titre: 'Les services', texte: `Quelle commande montre que les trois conteneurs tournent${N}? Que montre \`docker network ls\`, et comment expliques-tu ce réseau en deux phrases${N}?` },
        { titre: 'L\'entrée', texte: `Comment montres-tu que seul le port 443 répond, qu'une connexion en \`http://\` échoue, et quelle version de TLS est négociée${N}?` },
        { titre: 'Les données', texte: `Que doit afficher \`docker volume inspect\` pour chaque volume${N}? Comment te connectes-tu à la base, et comment montres-tu qu'elle n'est pas vide${N}?` },
        { titre: 'Le redémarrage', texte: `Après un reboot de la VM puis la relance de la pile, le commentaire et la page modifiée sont-ils toujours là${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Peut-on construire le conteneur NGINX à partir de l'image officielle \`nginx\` du Docker Hub${N}?`,
      options: [
        `Oui${N}: c'est la façon la plus sûre d'avoir une version récente`,
        `Non${N}: seules les images de base Alpine et Debian peuvent être téléchargées`,
        `Oui${N}: à condition de choisir un tag qui n'est pas \`latest\``,
      ],
      bonne: 1,
      explication: `«${N}It is then forbidden to pull ready-made Docker images, as well as using services such as DockerHub (Alpine/Debian being excluded from this rule).${N}» Chaque image du projet part de l'avant-dernière version stable d'Alpine ou de Debian, avec ton propre Dockerfile.`,
      revoir: 'rendu',
    },
    {
      question: `Dans la partie obligatoire, combien de ports la pile ouvre-t-elle vers l'extérieur${N}?`,
      options: [
        `Trois${N}: 443, 9000 et 3306, ceux du schéma`,
        `Deux${N}: 80 et 443, pour rediriger le HTTP vers le HTTPS`,
        `Un seul${N}: 443, par le conteneur NGINX`,
      ],
      bonne: 2,
      explication: `«${N}Your NGINX container must be the only entrypoint into your infrastructure via the port 443 only${N}». 9000 et 3306 relient des conteneurs entre eux sur le schéma${N}; ils ne sortent pas du réseau Docker. Et la fiche vérifie qu'on ne peut pas se connecter par le port 80.`,
      revoir: 'interdits',
    },
    {
      question: `Après le reboot de la VM, le commentaire ajouté sur WordPress a disparu. Le bonus est-il évalué${N}?`,
      options: [
        `Oui${N}: le bonus est noté à part, de 0 à 5`,
        `Non${N}: l'obligatoire n'est pas parfait`,
        `Oui${N}: si les services bonus, eux, ont gardé leurs données`,
      ],
      bonne: 1,
      explication: `La fiche fait redémarrer la VM et attend que «${N}The changes you made previously to the WordPress website should still be here.${N}» Une perte de données est un défaut de l'obligatoire, et «${N}If you have not passed ALL the mandatory requirements, your bonus part will not be evaluated at all.${N}»`,
      revoir: 'bonus',
    },
  ],
  defi: `Ton correcteur te demande de remplacer le domaine \`login.42.fr\` par \`login.42.paris\`. Fais-le sans IA, et chronomètre-toi${N}: qu'est-ce qui, dans ta pile, dépendait de l'ancien nom${N}? Que montre le navigateur au premier essai, et qu'est-ce qui l'explique${N}?`,
  precedent: null,
  suivant: { slug: 'images-et-conteneurs', titre: 'Images et conteneurs' },
}
