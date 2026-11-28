// Page « Images et conteneurs » : matiere dans docs/ressources/inception-carte.md, concept 2, pieges 2.3 (noyau, image, cache, latest, avant-derniere).
// Banc (horizon-docs-verif-inception:12, Debian 12.15 arm64, sans demon Docker) : chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Hote (Docker Desktop 4.62.0, Engine 29.2.1, Compose v5.0.2) : ce qui exige un demon est en `verif: null`, sortie citee, noms prefixes inception-page-.
// Anti-corrige (carte 5.C) : aucun Dockerfile d'un service du sujet, meme reduit au FROM ; les jouets partent d'alpine:3.23.8 et ecrivent un mot dans un fichier.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const HOTE = `Exige un démon Docker, que le banc n'a pas${N}: lancé sur l'hôte (Docker Desktop 4.62.0, Engine 29.2.1, Compose v5.0.2, VM linuxkit arm64), commande telle quelle dans bash.`

const SANS_NOYAU = `ps -e -o pid,comm
ls -A /boot | wc -l
dpkg -l 'linux-image*' 2>&1 | tail -1`

const SANS_SYSTEMD = `systemctl list-units 2>&1
echo "exit=$?"
ps -p 1 -o pid=,comm=`

const ECRIT = `docker run --name inception-page-ecrit alpine:3.23.8 sh -c 'echo salut > /note.txt'
docker diff inception-page-ecrit
docker run --rm alpine:3.23.8 cat /note.txt
docker rm inception-page-ecrit
docker diff inception-page-ecrit`

const CACHE = `cd "$(mktemp -d)"
cat > Dockerfile <<'FIN'
FROM alpine:3.23.8
RUN echo pile > /pile.txt
COPY note.txt /note.txt
CMD ["cat", "/pile.txt", "/note.txt"]
FIN
echo premiere > note.txt
docker build -q -t inception-page-calques:essai . > /dev/null
echo "== rien n'a change"
docker build --progress=plain -t inception-page-calques:essai . 2>&1 | grep -E '\\[[0-9]/3\\]|CACHED' | sed 's/@sha256.*//'
date > note.txt
echo "== note.txt modifie"
docker build --progress=plain -t inception-page-calques:essai . 2>&1 | grep -E '\\[[0-9]/3\\]|CACHED' | sed 's/@sha256.*//'`

const ETIQUETTE = `docker image inspect alpine > /dev/null
docker tag alpine:3.23.8 inception-page-etiquette
docker image ls --format '{{.Repository}}:{{.Tag}} {{.ID}}' inception-page-etiquette
docker image ls --format '{{.Repository}}:{{.Tag}} {{.ID}}' alpine:3.23.8
docker rmi inception-page-etiquette`

const HADOLINT = `cd "$(mktemp -d)"
for f in 'FROM alpine' 'FROM alpine:latest' 'FROM alpine:3.23.8'; do
\tprintf '%s\\nCMD ["echo", "bonjour"]\\n' "$f" > Dockerfile
\techo "-- $f"
\thadolint --no-color Dockerfile
\techo "exit=$?"
done`

const VERSION = `cat /etc/debian_version
grep -E '^(VERSION_ID|VERSION_CODENAME)=' /etc/os-release`

const HISTORIQUE = `docker history --no-trunc --format '{{.Size}}  {{.CreatedBy}}' inception-page-calques:essai
docker image inspect -f '{{len .RootFS.Layers}} couche(s)' alpine:3.23.8 inception-page-calques:essai`

const ORDRE = `cd "$(mktemp -d)"
cat > Dockerfile <<'FIN'
FROM alpine:3.23.8
COPY note.txt /note.txt
RUN echo pile > /pile.txt
CMD ["cat", "/pile.txt", "/note.txt"]
FIN
echo premiere > note.txt
docker build -q -t inception-page-ordre:essai . > /dev/null
date > note.txt
docker build --progress=plain -t inception-page-ordre:essai . 2>&1 | grep -E '\\[[0-9]/3\\]|CACHED' | sed 's/@sha256.*//'`

export const imagesEtConteneurs: DocsPage = {
  projet: 'inception',
  slug: 'images-et-conteneurs',
  titre: 'Images et conteneurs',
  intro: `Après cette page, tu sauras dire ce qui sépare un conteneur d'une machine virtuelle, ce qu'est une image et pourquoi elle ne change pas quand un conteneur écrit, comment les couches et le cache décident de ce que \`docker build\` refait, ce que veut dire un tag (et \`latest\`), et comment trouver «${N}the penultimate stable version${N}» d'Alpine ou de Debian le jour de ta soutenance.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 1 uname', 'docker image history --help', 'docker image tag --help'],
  comprendre: [
    { type: 'titre', id: 'pas-une-vm', texte: "Un conteneur n'est pas une VM" },
    {
      type: 'texte',
      texte: `Le sujet le dit dans un encadré${N}: «${N}A Docker container is not a virtual machine.${N}» Une machine virtuelle émule une machine entière${N}: elle a **son propre noyau** et démarre un système complet, avec son init (systemd sur une Debian) et ses services. Un conteneur n'émule rien. C'est un groupe de processus de la machine hôte, isolés (ils ne voient que leurs processus, leur réseau, leurs fichiers) et limités, qui tournent **sur le noyau de l'hôte**. L'image apporte des fichiers (programmes, bibliothèques, \`/etc\`), pas de noyau.`,
    },
    {
      type: 'texte',
      texte: `La Vue d'ensemble a montré le noyau \`linuxkit\` sous un conteneur Debian 12.15. Le même banc regarde maintenant ce qu'un système démarré aurait${N}: des fichiers dans \`/boot\`, un paquet de noyau, des dizaines de processus.`,
    },
    {
      type: 'prediction',
      id: 'sans-noyau',
      terminal: 'bash',
      commande: SANS_NOYAU,
      placeholder: 'Les processus, le nombre de fichiers dans /boot, le paquet de noyau',
      sortie: "  PID COMMAND\n    1 docker-init\n    7 bash\n    8 ps\n0\ndpkg-query: no packages found matching linux-image*",
      surligner: ['no packages found', 'docker-init'],
      explication: `\`/boot\` est vide et aucun paquet \`linux-image\` n'est installé${N}: rien dans ce conteneur ne pourrait démarrer une machine. Trois processus en tout${N}: \`docker-init\`, le \`bash\` qui lit la commande et \`ps\` lui-même. \`docker-init\` est là parce que le banc lance ses conteneurs avec \`--init\`${N}; sans cette option, le PID 1 est la commande du conteneur. Ce que devient PID 1, et pourquoi cela compte, c'est la page suivante. Les processus sont des processus ordinaires de l'hôte, comme ceux de la page [Processes, fork et wait](/comprendre/minishell/processes) de minishell${N}: ils ne voient simplement pas les autres.`,
      verif: { commande: SANS_NOYAU, attendu: '(?<![\\s\\S]) +PID COMMAND\\n +1 docker-init\\n +\\d+ bash\\n +\\d+ ps\\n0\\ndpkg-query: no packages found matching linux-image\\*\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Sur une VM Debian, \`systemctl\` démarre et arrête les services. Le programme est présent dans l'image du banc. Que dit-il${N}?`,
    },
    {
      type: 'prediction',
      id: 'sans-systemd',
      terminal: 'bash',
      commande: SANS_SYSTEMD,
      placeholder: 'La réponse de systemctl, son code de sortie, puis le PID 1',
      sortie: "System has not been booted with systemd as init system (PID 1). Can't operate.\nFailed to connect to bus: Host is down\nexit=1\n    1 docker-init",
      surligner: ['System has not been booted with systemd', 'docker-init'],
      explication: `\`systemctl\` ne fait rien lui-même${N}: il parle à systemd, qui doit être le PID 1 de la machine. Ici, le PID 1 est \`docker-init\`, et aucun systemd ne tourne. Les réflexes d'une VM (\`systemctl start\`, \`service … start\`) ne servent donc à rien dans un conteneur${N}: personne ne démarre les services à ta place. Ce qui tourne, c'est la commande que tu donnes au conteneur, et rien d'autre.`,
      verif: { commande: SANS_SYSTEMD, attendu: "(?<![\\s\\S])System has not been booted with systemd as init system \\(PID 1\\)\\. Can't operate\\.\\nFailed to connect to bus: Host is down\\nexit=1\\n +1 docker-init\\s*(?![\\s\\S])" },
    },
    {
      type: 'texte',
      texte: `Ces deux sorties sont la matière de la première comparaison du README, «${N}Virtual Machines vs Docker${N}», et de la question orale de la fiche «${N}The benefit of Docker compared to VMs${N}». Trois axes s'en dégagent${N}: le noyau (le sien, ou celui de l'hôte), le démarrage (un système complet, ou un seul programme), et ce qui tourne en PID 1. Un quatrième, l'isolement, ne se mesure pas ici${N}; on peut seulement le déduire du premier${N}: un défaut du noyau de l'hôte concerne tous ses conteneurs, alors que deux VM ont chacune le leur. Écris la comparaison avec tes mots et tes mesures. Et dans ton projet, les deux ne s'opposent pas${N}: «${N}This project needs to be done on a Virtual Machine.${N}» Docker tourne **dans** ta VM, et tes conteneurs utilisent le noyau de ta VM.`,
    },

    { type: 'titre', id: 'image-et-conteneur', texte: 'Image figée, conteneur jetable' },
    {
      type: 'texte',
      texte: `Une **image** est un système de fichiers figé, fait de couches empilées, plus des métadonnées (la commande par défaut, des variables d'environnement…). Un **conteneur**, c'est une image, une couche inscriptible posée dessus, et un processus. Tout ce que le conteneur écrit va dans sa couche à lui${N}; l'image ne bouge pas, et dix conteneurs peuvent partir de la même.`,
    },
    {
      type: 'texte',
      texte: `L'expérience exige un démon Docker${N}: elle est faite sur l'hôte et se refait sur ta VM. Un conteneur jouet écrit \`salut\` dans \`/note.txt\`, puis un second conteneur de la même image cherche ce fichier. Enfin le premier conteneur est supprimé.`,
    },
    {
      type: 'prediction',
      id: 'ecrire',
      terminal: 'VM',
      commande: ECRIT,
      placeholder: 'Ce que montre docker diff, puis ce que voit le second conteneur, puis après docker rm',
      sortie: "A /note.txt\ncat: can't open '/note.txt': No such file or directory\ninception-page-ecrit\nError response from daemon: No such container: inception-page-ecrit",
      surligner: ['A /note.txt', "can't open '/note.txt'", 'No such container'],
      explication: `\`docker diff\` liste ce qu'un conteneur a changé par rapport à son image${N}: \`A\` pour un fichier ajouté. Le second conteneur part de l'image, pas du premier conteneur${N}: il ne trouve pas \`/note.txt\`. Le premier, arrêté, existe encore et garde sa couche jusqu'à \`docker rm\`${N}; après, il n'y a plus rien à regarder (\`--rm\` fait ce \`docker rm\` dès que le conteneur s'arrête). Un conteneur est jetable${N}: ce qui doit survivre ne peut pas vivre dans sa couche. C'est la question de la page [Volumes et persistance](/comprendre/inception/volumes-et-persistance).`,
      verif: null,
      noteVerif: `${HOTE} Sortie identique sur deux lancements.`,
    },

    { type: 'titre', id: 'couches', texte: 'Couches et cache' },
    {
      type: 'texte',
      texte: `Chaque instruction d'un Dockerfile qui modifie des fichiers (\`RUN\`, \`COPY\`, \`ADD\`) ajoute une **couche**${N}; les autres (\`CMD\`, \`ENV\`…) ne changent que les métadonnées. À la construction suivante, \`docker build\` réutilise une couche si l'instruction et ce qu'elle lit n'ont pas changé, et si tout ce qui est en dessous est aussi réutilisé. Dès qu'une étape change, elle et **toutes les suivantes** sont refaites. La [page sur le cache](https://docs.docker.com/build/cache/) de la documentation de Docker le détaille.`,
    },
    {
      type: 'texte',
      texte: `Un Dockerfile jouet de quatre lignes, sur l'hôte${N}: une étape \`RUN\` qui écrit un mot, une étape \`COPY\` qui copie \`note.txt\`. Une première construction est faite en silence (\`-q\`). Regarde les deux suivantes${N}: sans rien changer, puis après avoir modifié \`note.txt\`. \`grep\` ne garde que les étapes et le mot \`CACHED\`, qui veut dire «${N}couche réutilisée${N}».`,
    },
    {
      type: 'prediction',
      id: 'cache',
      terminal: 'VM',
      commande: CACHE,
      placeholder: 'Quelles étapes sont CACHED, avant et après la modification',
      sortie: "== rien n'a change\n#5 [1/3] FROM docker.io/library/alpine:3.23.8\n#6 [2/3] RUN echo pile > /pile.txt\n#6 CACHED\n#7 [3/3] COPY note.txt /note.txt\n#7 CACHED\n== note.txt modifie\n#5 [1/3] FROM docker.io/library/alpine:3.23.8\n#6 [2/3] RUN echo pile > /pile.txt\n#6 CACHED\n#7 [3/3] COPY note.txt /note.txt",
      surligner: ['#7 CACHED', '#7 [3/3] COPY note.txt /note.txt'],
      explication: `Sans changement, les deux étapes sont \`CACHED\`${N}: rien n'est refait. Après la modification, \`RUN\` est encore \`CACHED\` (ni l'instruction ni ce qui est en dessous n'a changé), mais \`COPY\` n'a plus de ligne \`CACHED\`${N}: le contenu de \`note.txt\` fait partie de ce que l'étape lit, elle est refaite. La ligne \`FROM\` est l'image de base, déjà présente${N}: elle n'est pas construite. Les numéros \`#5\`, \`#6\`, \`#7\` changent d'une machine à l'autre. Et le cache est partagé entre constructions${N}: même la première, en silence, peut trouver ses couches déjà faites par une construction précédente qui avait les mêmes étapes sur la même base.`,
      verif: null,
      noteVerif: `${HOTE} Lancé trois fois, chaque fois dans un dossier neuf${N}: même sortie. La première construction n'est pas citée, parce que le cache, partagé, la rend \`CACHED\` dès le deuxième essai. \`docker build --no-cache\`, cité plus bas, a été lancé une fois sur ce jouet (image \`inception-page-nocache:essai\`, supprimée ensuite)${N}: \`RUN\` et \`COPY\` sans ligne \`CACHED\`.`,
    },
    {
      type: 'texte',
      texte: `Deux conséquences pour tes Dockerfiles. L'**ordre** compte${N}: ce qui change souvent se place après ce qui change rarement, sinon chaque petite modification refait tout ce qui suit. Et une couche en cache garde ce qu'elle a produit le jour de sa construction${N}: une étape qui met à jour la liste des paquets, réutilisée telle quelle, garde une liste ancienne. Les [bonnes pratiques de construction](https://docs.docker.com/build/building/best-practices/), que le sujet t'envoie lire («${N}Read about PID 1 and the best practices for writing Dockerfiles.${N}»), expliquent comment écrire l'installation de paquets pour éviter ce piège. Pour reconstruire sans le cache, \`docker build --no-cache\`${N}: lancé une fois sur le même jouet, plus aucune étape n'est \`CACHED\`.`,
    },

    { type: 'titre', id: 'tags', texte: 'Tags et latest' },
    {
      type: 'texte',
      texte: `Un nom d'image s'écrit \`nom:tag\`${N}: \`alpine:3.23.8\`, \`debian:12.15\`. Le **tag** est une étiquette posée sur une image${N}; plusieurs étiquettes peuvent désigner la même image, et une étiquette peut être déplacée vers une autre. Quand tu n'écris pas de tag, Docker en met un pour toi. Sur la machine où la sortie a été prise, seule \`alpine:3.23.8\` était présente${N}; la commande ne télécharge rien.`,
    },
    {
      type: 'prediction',
      id: 'sans-tag',
      terminal: 'VM',
      commande: ETIQUETTE,
      placeholder: `Ce que Docker cherche pour «${N}alpine${N}», puis les deux noms et leur identifiant`,
      sortie: "Error response from daemon: No such image: alpine:latest\ninception-page-etiquette:latest 469c9ea410b9\nalpine:3.23.8 469c9ea410b9\nUntagged: inception-page-etiquette:latest",
      surligner: ['alpine:latest', 'inception-page-etiquette:latest', '469c9ea410b9'],
      explication: `\`alpine\` tout court veut dire \`alpine:latest\`, et cette image-là n'est pas sur la machine, même si \`alpine:3.23.8\` y est. \`latest\` n'est donc pas «${N}la plus récente${N}»${N}: c'est le tag qu'on obtient quand on n'en écrit pas. \`docker tag\` sans tag pose \`latest\`, et les deux noms ont le même identifiant${N}: c'est la même image, avec deux étiquettes. \`docker rmi\` retire ici l'étiquette (\`Untagged\`), pas l'image, qu'un autre nom désigne encore. Sur ta VM, l'identifiant sera sans doute un autre (il dépend de l'image et de l'architecture)${N}; si tu as déjà téléchargé \`alpine:latest\`, la ligne d'erreur n'apparaîtra pas. Le libellé exact des erreurs varie selon la version de Docker${N}; ce qui compte, c'est le nom cherché, \`alpine:latest\`.`,
      verif: null,
      noteVerif: `${HOTE} \`docker image inspect\` ne télécharge rien. Identifiant de \`alpine:3.23.8\` en arm64 sur cet hôte. Sortie identique sur deux lancements.`,
    },
    {
      type: 'texte',
      texte: `Le sujet est net${N}: «${N}The latest tag is prohibited.${N}» Un outil de relecture de Dockerfile, [hadolint](https://github.com/hadolint/hadolint), signale les deux façons de tomber dessus. Le banc l'essaie sur trois lignes \`FROM\`.`,
    },
    {
      type: 'prediction',
      id: 'hadolint-tags',
      terminal: 'bash',
      commande: HADOLINT,
      placeholder: 'Ce que dit hadolint pour chacune des trois lignes FROM',
      sortie: "-- FROM alpine\nDockerfile:1 DL3006 warning: Always tag the version of an image explicitly\nexit=1\n-- FROM alpine:latest\nDockerfile:1 DL3007 warning: Using latest is prone to errors if the image will ever update. Pin the version explicitly to a release tag\nexit=1\n-- FROM alpine:3.23.8\nexit=0",
      surligner: ['DL3006', 'DL3007', 'exit=0'],
      explication: `Sans tag (DL3006) et avec \`latest\` (DL3007), même problème${N}: l'image désignée change le jour où quelqu'un déplace l'étiquette, et ta construction avec. Un tag écrit en entier ne déclenche rien. hadolint donne des conseils, pas les règles du sujet${N}: il ne sait pas si ta version est l'avant-dernière. Une question reste ouverte${N}: le sujet ne dit pas si «${N}The latest tag is prohibited.${N}» vise seulement la ligne \`FROM\`, ou aussi le tag des images que tu construis. \`docker tag\` vient de montrer qu'un \`latest\` peut apparaître sans que tu l'écrives${N}; la page [docker compose](/comprendre/inception/docker-compose) montre où cela arrive dans un projet.`,
      verif: { commande: HADOLINT, attendu: '(?<![\\s\\S])-- FROM alpine\\nDockerfile:1 DL3006 [^\\n]*\\nexit=1\\n-- FROM alpine:latest\\nDockerfile:1 DL3007 [^\\n]*\\nexit=1\\n-- FROM alpine:3\\.23\\.8\\nexit=0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'avant-derniere', texte: `«${N}Penultimate stable${N}»` },
    {
      type: 'texte',
      texte: `Le chapitre V${N}: «${N}For performance reasons, the containers must be built either from the penultimate stable version of Alpine or Debian. The choice is yours.${N}» Et «${N}This means you have to build the Docker images of your project yourself. It is then forbidden to pull ready-made Docker images, as well as using services such as DockerHub (Alpine/Debian being excluded from this rule).${N}» Ton \`FROM\` part donc d'Alpine, de Debian ou d'une image que tu as construite toi-même. La fiche publique, seule, ajoute la forme attendue${N}: «${N}If a Dockerfile does not start with 'FROM alpine:X.X.X' or 'FROM debian:XXXXX', or any other local image, the evaluation process ends now.${N}»`,
    },
    {
      type: 'texte',
      texte: `«${N}Penultimate stable${N}», c'est l'**avant-dernière** version stable, **au moment où l'on regarde**. Elle change avec le temps. Relevé du 13 novembre 2026${N}: Debian 13 est la stable, l'avant-dernière est donc Debian 12${N}; la dernière branche d'Alpine publiée est 3.24, l'avant-dernière est 3.23. À la date du PDF de la version 5.3 du sujet (mai 2026), l'avant-dernière Alpine était encore 3.22. La méthode compte plus que les chiffres${N}: les pages de versions de [Debian](https://www.debian.org/releases/) et d'[Alpine](https://alpinelinux.org/releases/) disent quelle version est stable et depuis quand.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Une branche Alpine 3.25 est en préparation. Le jour où elle sortira, l'avant-dernière Alpine deviendra 3.24, et un \`FROM\` juste à la création de ton projet peut être faux le jour de la soutenance. Debian 12, elle, restera l'avant-dernière jusqu'à la sortie de Debian 14. Vérifie le jour de ta soutenance, et sache dire pourquoi ta version est l'avant-dernière.`,
    },
    {
      type: 'texte',
      texte: `Une même version porte plusieurs noms. Le banc, construit depuis \`debian:12.15\`, les affiche${N}:`,
    },
    {
      type: 'prediction',
      id: 'noms-de-version',
      terminal: 'bash',
      commande: VERSION,
      placeholder: 'La version précise, le numéro et le nom de code',
      sortie: '12.15\nVERSION_ID="12"\nVERSION_CODENAME=bookworm',
      surligner: ['12.15', 'bookworm'],
      explication: `\`12.15\`, \`12\` et \`bookworm\` désignent tous Debian 12, à des degrés de précision différents. Côté images, chacun de ces noms peut être une étiquette, et une étiquette se déplace${N}: laquelle désignera encore exactement la même image dans six mois, et laquelle suivra les mises à jour${N}? À toi de le vérifier sur la page de l'image, et d'en tirer ton choix. La fiche écrit \`debian:XXXXX\` sans dire lequel.`,
      verif: { commande: VERSION, attendu: '(?<![\\s\\S])12\\.\\d+\\nVERSION_ID="12"\\nVERSION_CODENAME=bookworm\\s*(?![\\s\\S])' },
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-ta-vm', texte: 'Refaire sur ta VM' },
    {
      type: 'texte',
      texte: `Les expériences avec \`docker\` se refont sur ta VM. Tout ce qu'elles créent porte le préfixe \`inception-page-\`, et la dernière étape le supprime nommément${N}: jamais de commande qui efface tout, ni de \`prune\`. Commence par l'image \`inception-page-calques:essai\` construite plus haut${N}: combien de lignes dans son historique, et combien de couches${N}?`,
    },
    {
      type: 'prediction',
      id: 'historique',
      terminal: 'VM',
      commande: HISTORIQUE,
      placeholder: "Une ligne par instruction avec sa taille, puis le nombre de couches des deux images",
      sortie: '0B  CMD ["cat" "/pile.txt" "/note.txt"]\n8.19kB  COPY note.txt /note.txt # buildkit\n8.19kB  RUN /bin/sh -c echo pile > /pile.txt # buildkit\n0B  CMD ["/bin/sh"]\n9.31MB  ADD alpine-minirootfs-3.23.8-aarch64.tar.gz / # buildkit\n1 couche(s)\n3 couche(s)',
      surligner: ['0B  CMD', '1 couche(s)', '3 couche(s)'],
      explication: `\`docker history\` donne une ligne par instruction, de la plus récente à la plus ancienne, avec ce qu'elle a ajouté. Les deux dernières lignes viennent de l'image \`alpine:3.23.8\`${N}: une archive du système de fichiers et sa commande par défaut. Les \`CMD\` pèsent \`0B\`${N}: ce sont des métadonnées, pas des couches. D'où le compte${N}: une couche pour \`alpine:3.23.8\`, trois pour le jouet (la même, plus \`RUN\` et \`COPY\`). La couche d'Alpine n'est pas copiée, elle est partagée. Remarque aussi \`RUN /bin/sh -c echo pile\`${N}: ce que tu as écrit a été confié à un shell. La page suivante dit pourquoi cela compte. Les tailles et \`aarch64\` dépendent de la machine.`,
      verif: null,
      noteVerif: `${HOTE} Sortie identique sur deux lancements${N}; les tailles (\`8.19kB\`) dépendent du stockage de la machine.`,
    },
    {
      type: 'texte',
      texte: `Même jouet, deux lignes inversées${N}: \`COPY\` passe avant \`RUN\`. Une construction en silence, puis \`note.txt\` modifié, puis une nouvelle construction. Prédis d'abord quelles étapes seront \`CACHED\`.`,
    },
    {
      type: 'prediction',
      id: 'ordre',
      terminal: 'VM',
      commande: ORDRE,
      placeholder: 'Quelles étapes sont refaites',
      sortie: '#5 [1/3] FROM docker.io/library/alpine:3.23.8\n#5 CACHED\n#6 [2/3] COPY note.txt /note.txt\n#7 [3/3] RUN echo pile > /pile.txt',
      surligner: ['#7 [3/3] RUN echo pile > /pile.txt'],
      explication: `Cette fois, aucune des deux étapes n'est \`CACHED\`${N}: \`COPY\` est refaite parce que \`note.txt\` a changé, et \`RUN\`, qui n'a pas changé, est refaite quand même, parce que la couche en dessous d'elle est nouvelle. C'est la règle «${N}elle et toutes les suivantes${N}». Sur un \`RUN\` qui met une minute, l'ordre des lignes se paie à chaque construction.`,
      verif: null,
      noteVerif: `${HOTE} Lancé trois fois, chaque fois dans un dossier neuf${N}: même sortie.`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Nettoyer',
          texte: `Retire les deux images jouets, par leur nom. Puis vérifie qu'il ne reste rien qui commence par \`inception-page-\` dans \`docker images\` ni dans \`docker ps -a\`.`,
          commande: { terminal: 'VM', commande: 'docker rmi inception-page-calques:essai inception-page-ordre:essai' },
        },
        {
          titre: 'Tes Dockerfiles',
          texte: `Pour chacun${N}: quelle étape change le plus souvent pendant que tu mets ton service au point, et où est-elle placée${N}? Que refait \`docker build\` quand tu la modifies${N}?`,
        },
        {
          titre: 'Ton README',
          texte: `Relis ta comparaison «${N}Virtual Machines vs Docker${N}»${N}: s'appuie-t-elle sur quelque chose que tu as mesuré toi-même, comme le noyau ou le PID 1${N}?`,
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Un conteneur construit depuis \`debian:12.15\` tourne sur une VM Alpine. Quel noyau utilise-t-il${N}?`,
      options: [
        `Un noyau Debian 12, fourni par l'image`,
        `Celui de la VM Alpine, qui fait tourner Docker`,
        `Aucun${N}: Docker émule le matériel`,
      ],
      bonne: 1,
      explication: `Un conteneur n'apporte pas de noyau${N}: \`/boot\` est vide et aucun paquet \`linux-image\` n'est installé. Ses processus tournent sur le noyau de la machine qui fait tourner Docker.`,
      revoir: 'pas-une-vm',
    },
    {
      question: `Un conteneur écrit \`/note.txt\`, puis s'arrête. Un nouveau conteneur lancé depuis la même image voit-il ce fichier${N}?`,
      options: [
        `Oui${N}: le conteneur a modifié l'image`,
        `Oui, mais seulement tant que le premier conteneur n'est pas supprimé`,
        `Non${N}: le fichier est dans la couche du premier conteneur, pas dans l'image`,
      ],
      bonne: 2,
      explication: `Ce qu'un conteneur écrit va dans sa couche inscriptible (\`docker diff\` l'affiche en \`A /note.txt\`). Un nouveau conteneur part de l'image, qui n'a pas changé${N}: «${N}can't open '/note.txt'${N}».`,
      revoir: 'image-et-conteneur',
    },
    {
      question: `Dans un Dockerfile de six instructions déjà construit, tu modifies la deuxième. Que refait \`docker build\`${N}?`,
      options: [
        `La deuxième et toutes les suivantes`,
        `La deuxième seulement`,
        `Tout, \`FROM\` compris`,
      ],
      bonne: 0,
      explication: `Une couche n'est réutilisée que si son instruction, ce qu'elle lit et tout ce qui est en dessous n'ont pas changé. La deuxième change, donc chaque couche au-dessus repose sur une base nouvelle${N}: l'expérience où \`COPY\` passe avant \`RUN\` le montre. L'image de base, elle, n'est pas reconstruite.`,
      revoir: 'couches',
    },
    {
      question: `Un Dockerfile commence par \`FROM debian\`, sans tag. Quelle image est utilisée${N}?`,
      options: [
        `L'avant-dernière Debian stable`,
        `La Debian déjà présente sur la machine, quelle que soit sa version`,
        `\`debian:latest\`, interdit par le sujet`,
      ],
      bonne: 2,
      explication: `Sans tag, Docker complète par \`latest\`${N}: \`docker image inspect alpine\` cherche \`alpine:latest\`, même quand \`alpine:3.23.8\` est présente. Et «${N}The latest tag is prohibited.${N}» hadolint le signale (DL3006).`,
      revoir: 'tags',
    },
    {
      question: `Le jour où Debian 14 devient la stable, quelle Debian est «${N}the penultimate stable version${N}»${N}?`,
      options: [
        `Debian 12, comme dans le relevé de cette page`,
        `Debian 13`,
        `Debian 14`,
      ],
      bonne: 1,
      explication: `L'avant-dernière stable se lit au moment où l'on regarde${N}: si 14 est la stable, c'est 13. Les valeurs de cette page sont datées${N}; la méthode (les pages de versions de Debian et d'Alpine) reste.`,
      revoir: 'avant-derniere',
    },
  ],
  defi: `Ton correcteur te demande de changer la version de base d'une de tes images (par exemple, passer à la version mineure suivante de ta distribution). Fais-le sans IA${N}: quelles étapes \`docker build\` refait-il, et par quelle sortie le montres-tu${N}? Ensuite, montre la taille de chaque couche de cette image${N}: laquelle pèse le plus, et pourquoi${N}?`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'dockerfile-et-pid-1', titre: 'Dockerfile et PID 1' },
}
