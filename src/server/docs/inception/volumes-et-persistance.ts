// Page « Volumes et persistance » : matiere dans docs/ressources/inception-carte.md, concept 6, 1.1 (v5.3 contre v5.4), 2.1 (fiche), 5.A.1, 5.A.5, 5.A.9, 5.B.2.
// Banc (Debian 12.15 arm64, --init, --network none, sans demon) : `docker compose config` de composes jouets, chaque `verif` rejouee par npm run docs:verifier ;
// hote (Docker Desktop 4.62.0, Engine 29.2.1, Compose v5.0.2) : `verif: null`, volumes, conteneurs, images et projets inception-page-, supprimes par chaque commande.
// Anti-corrige (carte 5.C) : jouets alpine (carnet, tiroir, etagere, menage) qui ecrivent une phrase ; aucun volume, chemin de montage ni option de pilote du projet ;
// placer les volumes nommes dans /home/login/data reste une question (renvoi a docker volume create, sans exemple) ; la commande de nettoyage de la fiche n'est jamais lancee telle quelle.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const HOTE = `Exige un démon Docker, que le banc n'a pas${N}: lancé sur l'hôte (Docker Desktop 4.62.0, Engine 29.2.1, Compose v5.0.2, VM linuxkit arm64), commande telle quelle dans bash.`

const SURVIT = `docker volume create inception-page-carnet > /dev/null
docker run --rm -v inception-page-carnet:/donnees alpine:3.23.8 sh -c 'echo "note du premier conteneur" > /donnees/note.txt'
docker run --rm -v inception-page-carnet:/donnees alpine:3.23.8 cat /donnees/note.txt
docker volume inspect -f '{{.Name}} {{.Driver}} {{.Mountpoint}}' inception-page-carnet
docker volume rm inception-page-carnet > /dev/null`

const BIND = `d=$(mktemp -d)
echo "note de la machine" > "$d/machine.txt"
docker run --rm -v "$d":/donnees alpine:3.23.8 sh -c 'cat /donnees/machine.txt; echo "note du conteneur" > /donnees/conteneur.txt'
ls "$d"
rm -rf "$d"`

const CONFIG = `mkdir -p /tmp/etagere && cd /tmp/etagere
printf 'services:\\n  carnet:\\n    image: alpine:3.23.8\\n    volumes:\\n      - pages:/pages\\n      - ./brouillon:/brouillon\\nvolumes:\\n  pages:\\n' > compose.yaml
docker compose config`

const PREMIER = `printf 'FROM alpine:3.23.8\\nRUN mkdir /donnees && echo "fourni par l image" > /donnees/image.txt\\n' | docker build -q -t inception-page-vol:1 - > /dev/null
d=$(mktemp -d)
echo '-- sans rien'; docker run --rm inception-page-vol:1 ls /donnees
echo '-- volume nommé vide'; docker run --rm -v inception-page-tiroir:/donnees inception-page-vol:1 ls /donnees
echo '-- ce volume, monté dans alpine'; docker run --rm -v inception-page-tiroir:/x alpine:3.23.8 ls /x
echo '-- bind mount d un dossier vide'; docker run --rm -v "$d":/donnees inception-page-vol:1 sh -c 'ls -A /donnees | wc -l'
docker volume rm inception-page-tiroir > /dev/null
docker rmi inception-page-vol:1 > /dev/null
rm -rf "$d"`

const REMPLI = `printf 'FROM alpine:3.23.8\\nRUN mkdir /donnees && echo "version 1" > /donnees/image.txt\\n' | docker build -q -t inception-page-vol:1 - > /dev/null
printf 'FROM alpine:3.23.8\\nRUN mkdir /donnees && echo "version 2" > /donnees/image.txt\\n' | docker build -q -t inception-page-vol:2 - > /dev/null
echo '-- image 1, volume vide'; docker run --rm -v inception-page-tiroir:/donnees inception-page-vol:1 cat /donnees/image.txt
echo '-- image 2, même volume'; docker run --rm -v inception-page-tiroir:/donnees inception-page-vol:2 cat /donnees/image.txt
echo '-- image 2, sans volume'; docker run --rm inception-page-vol:2 cat /donnees/image.txt
docker volume rm inception-page-tiroir > /dev/null
docker rmi inception-page-vol:1 inception-page-vol:2 > /dev/null`

const CYCLE = `d=$(mktemp -d) && cd "$d"
printf 'services:\\n  carnet:\\n    image: alpine:3.23.8\\n    command: ["sh", "-c", "echo ligne >> /pages/journal.txt; wc -l < /pages/journal.txt"]\\n    volumes:\\n      - pages:/pages\\nvolumes:\\n  pages:\\n' > compose.yaml
P="docker compose -p inception-page-etagere"
$P run --rm carnet 2> /dev/null
echo '-- down'; $P down 2>&1 | awk '/Removed/ {print $1, $2, $3}' | sort
echo "volumes: $(docker volume ls -q --filter name=inception-page-etagere)"
$P run --rm carnet 2> /dev/null
echo '-- down -v'; $P down -v 2>&1 | awk '/Removed/ {print $1, $2, $3}' | sort
echo "volumes: $(docker volume ls -q --filter name=inception-page-etagere)"
cd / && rm -rf "$d"`

const MENAGE = `docker volume create inception-page-menage-libre > /dev/null
docker run -d --init --name inception-page-menage-occupant -v inception-page-menage-pris:/donnees alpine:3.23.8 sleep 300 > /dev/null
f='--filter name=inception-page-menage-'
echo '-- volume rm, un conteneur encore là'
docker volume rm $(docker volume ls -q $f) 2>&1 | sed 's/ - \\[.*//'
echo '-- stop, rm, puis volume rm'
docker stop $(docker ps -qa $f) > /dev/null; docker rm $(docker ps -qa $f) > /dev/null
docker volume rm $(docker volume ls -q $f)
echo "volumes: $(docker volume ls -q $f)"`

const OUBLI = `mkdir -p /tmp/oubli && cd /tmp/oubli
printf 'services:\\n  carnet:\\n    image: alpine:3.23.8\\n    volumes:\\n      - pages:/pages\\n' > compose.yaml
docker compose config 2>&1
echo "config exit=$?"`

export const volumesEtPersistance: DocsPage = {
  projet: 'inception',
  slug: 'volumes-et-persistance',
  titre: 'Volumes et persistance',
  intro: `Après cette page, tu sauras où vont les fichiers qu'écrit un conteneur, ce qui distingue un volume nommé d'un bind mount, ce que voit un conteneur au premier montage d'un volume vide ou d'un dossier vide, ce que \`docker compose down\` garde et ce que \`down -v\` efface, ce que fait aux volumes la commande de nettoyage de la fiche, et pourquoi \`/home/login/data\` est une question à résoudre.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'reseaux-docker', titre: 'Réseaux Docker' },
  mans: ['docker volume --help', 'docker volume inspect --help', 'docker compose down --help'],
  comprendre: [
    { type: 'titre', id: 'couche', texte: 'La couche du conteneur ne survit pas' },
    {
      type: 'texte',
      texte: `La page [Images et conteneurs](/comprendre/inception/images-et-conteneurs) l'a montré${N}: ce qu'un conteneur écrit va dans sa couche à lui, et \`docker rm\` l'emporte. La documentation des [volumes](https://docs.docker.com/engine/storage/volumes/)${N}: «${N}When a container is destroyed, the writable layer is destroyed with it. Using a volume ensures that the data is persisted even if the container using it is removed.${N}» Un **volume** est un stockage monté dans le conteneur, à un chemin choisi, qui vit en dehors de lui.`,
    },
    {
      type: 'texte',
      texte: `Le sujet en demande deux${N}: «${N}A volume that contains your WordPress database.${N}», «${N}A second volume that contains your WordPress website files.${N}», puis «${N}You must use Docker named volumes for these two persistent storages. Bind mounts are not allowed for these volumes.${N}» Deux mots à comprendre, donc${N}: volume nommé et bind mount.`,
    },

    { type: 'titre', id: 'nomme', texte: 'Un volume nommé, rangé par Docker' },
    {
      type: 'texte',
      texte: `Sur l'hôte, un volume \`inception-page-carnet\` créé par \`docker volume create\`. Un premier conteneur y écrit une phrase et disparaît (\`--rm\`)${N}; un second, neuf, monte le même volume et lit la phrase. Puis \`docker volume inspect\`, la commande que la fiche fait lancer en soutenance.`,
    },
    {
      type: 'prediction',
      id: 'survit',
      terminal: 'VM',
      commande: SURVIT,
      placeholder: 'Ce que lit le second conteneur, et où Docker range le volume',
      sortie: 'note du premier conteneur\ninception-page-carnet local /var/lib/docker/volumes/inception-page-carnet/_data',
      surligner: ['note du premier conteneur', '/var/lib/docker/volumes/inception-page-carnet/_data'],
      explication: `Le premier conteneur n'existe plus, sa phrase si. Le volume a un nom, un pilote (\`local\`, celui par défaut) et un \`Mountpoint\`${N}: le dossier où Docker range ses fichiers, **choisi par Docker**, sous \`/var/lib/docker/volumes/\`. «${N}Volumes are persistent data stores for containers, created and managed by Docker.${N}» Le même volume peut aussi servir à plusieurs conteneurs en même temps${N}: «${N}A given volume can be mounted into multiple containers simultaneously.${N}» Sur le schéma du sujet, le volume WordPress est relié à deux conteneurs.`,
      verif: null,
      noteVerif: `${HOTE} Sur Docker Desktop, \`/var/lib/docker/volumes\` est dans la VM linuxkit, pas sur le disque du Mac${N}; sur ta VM Linux, ce chemin est sur le disque de la VM elle-même (non mesuré sur une VM). Sortie identique sur deux lancements${N}; le volume est supprimé par la commande.`,
    },

    { type: 'titre', id: 'bind', texte: 'Un bind mount, un dossier choisi' },
    {
      type: 'texte',
      texte: `Quand la source de \`-v\` est un chemin (elle commence par \`/\`, ou par \`.\` pour un chemin relatif, accepté par \`docker run\` dans la version mesurée, Engine 29.2.1), Docker ne crée pas de volume${N}: il monte **ce dossier de la machine** tel quel. Sur l'hôte, un dossier temporaire où la machine écrit \`machine.txt\`${N}; un conteneur le lit, écrit \`conteneur.txt\`, puis la machine liste son dossier.`,
    },
    {
      type: 'prediction',
      id: 'bind-mount',
      terminal: 'VM',
      commande: BIND,
      placeholder: 'Ce que voit le conteneur, puis ce que voit la machine',
      sortie: 'note de la machine\nconteneur.txt\nmachine.txt',
      surligner: ['note de la machine', 'conteneur.txt'],
      explication: `Un seul dossier, vu des deux côtés${N}: ce que la machine écrit, le conteneur le lit, et inversement, sans copie. La [documentation des bind mounts](https://docs.docker.com/engine/storage/bind-mounts/)${N}: «${N}When you use a bind mount, a file or directory on the host machine is mounted from the host into a container. By contrast, when you use a volume, a new directory is created within Docker's storage directory on the host machine.${N}» Avec un bind mount, c'est toi qui choisis le dossier${N}; avec un volume nommé, Docker choisit et gère l'emplacement. Et si le dossier n'existe pas${N}? «${N}If you use \`--volume\` to bind-mount a file or directory that does not yet exist on the Docker host, Docker automatically creates the directory on the host for you.${N}» Avec \`--mount\`, Docker refuse («${N}bind source path does not exist${N}», mesuré à part).`,
      verif: null,
      noteVerif: `${HOTE} Docker Desktop partage les dossiers du Mac avec sa VM («${N}Docker Desktop has built-in mechanisms that transparently handle bind mounts${N}»). Sur une VM Linux, \`conteneur.txt\` appartient sans doute à root, l'utilisateur du conteneur (non vérifié sur une VM)${N}: d'où \`rm -rf\` à la fin. Sur Docker Desktop, \`-v\` sur un dossier absent du Mac monte un dossier vide sans le créer côté Mac${N}: l'«${N}hôte${N}» du démon est sa VM linuxkit (mesuré deux fois${N}; sur ta VM, regarde où il apparaît). Sortie identique sur deux lancements.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Ton README doit comparer «${N}Docker Volumes vs Bind Mounts${N}» (chapitre VI). Avec ce que tu viens de voir, qu'écris-tu, en anglais et avec tes mots${N}: qui choisit le dossier, qui le crée, qui le gère, et que se passe-t-il si tu lances la même pile sur une autre machine${N}?`,
    },

    { type: 'titre', id: 'config', texte: 'Dans compose, un caractère fait la différence' },
    {
      type: 'texte',
      texte: `Dans un fichier compose, la forme courte \`source:cible\` sert aux deux. Au banc, un service jouet \`carnet\` avec deux lignes${N}: \`pages:/pages\` et \`./brouillon:/brouillon\`, et un bloc \`volumes:\` de premier niveau qui déclare \`pages\`. \`docker compose config\` en écrit la forme longue.`,
    },
    {
      type: 'prediction',
      id: 'compose-volumes',
      terminal: 'bash',
      commande: CONFIG,
      placeholder: 'Le type de chaque montage, et le nom complet du volume',
      sortie: 'name: etagere\nservices:\n  carnet:\n    image: alpine:3.23.8\n    networks:\n      default: null\n    volumes:\n      - type: volume\n        source: pages\n        target: /pages\n        volume: {}\n      - type: bind\n        source: /tmp/etagere/brouillon\n        target: /brouillon\n        bind: {}\nnetworks:\n  default:\n    name: etagere_default\nvolumes:\n  pages:\n    name: etagere_pages',
      surligner: ['type: volume', 'type: bind', 'name: etagere_pages'],
      explication: `Un nom donne \`type: volume\`, un chemin donne \`type: bind\` avec un chemin absolu${N}: \`./\` suffit à changer de genre. Le volume \`pages\` devient \`etagere_pages\`, préfixé par le nom du projet comme les réseaux (page [docker compose](/comprendre/inception/docker-compose)). C'est sous ce nom complet que \`docker volume ls\` le montrera. La clé \`volumes\` d'un service est décrite dans la [référence des services](https://docs.docker.com/reference/compose-file/services/). «${N}Bind mounts are not allowed for these volumes${N}»${N}: c'est cette forme longue qu'il faut relire.`,
      verif: { commande: CONFIG, attendu: '(?<![\\s\\S])name: etagere\\nservices:\\n  carnet:\\n    image: alpine:3\\.23\\.8\\n    networks:\\n      default: null\\n    volumes:\\n      - type: volume\\n        source: pages\\n        target: /pages\\n        volume: \\{\\}\\n      - type: bind\\n        source: /tmp/etagere/brouillon\\n        target: /brouillon\\n        bind: \\{\\}\\nnetworks:\\n  default:\\n    name: etagere_default\\nvolumes:\\n  pages:\\n    name: etagere_pages\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'premier-montage', texte: `Premier montage${N}: copie ou masque` },
    {
      type: 'texte',
      texte: `Que voit un conteneur quand on monte quelque chose sur un dossier que son image remplit déjà${N}? Sur l'hôte, une image jouet construite depuis l'entrée standard, avec un fichier \`/donnees/image.txt\`. On regarde \`/donnees\` sans rien monter, avec un volume nommé qui n'existe pas encore (Docker le crée vide), puis ce même volume monté dans un simple \`alpine\`, enfin avec un dossier vide de la machine.`,
    },
    {
      type: 'prediction',
      id: 'copie-ou-masque',
      terminal: 'VM',
      commande: PREMIER,
      placeholder: 'Le contenu de /donnees dans chaque cas',
      sortie: '-- sans rien\nimage.txt\n-- volume nommé vide\nimage.txt\n-- ce volume, monté dans alpine\nimage.txt\n-- bind mount d un dossier vide\n0',
      surligner: ['-- ce volume, monté dans alpine\nimage.txt', '0'],
      explication: `Le volume vide n'a pas caché le fichier de l'image${N}: il l'a **reçu**, puisqu'on le retrouve dans \`alpine\`, qui n'a pas de \`/donnees\`. La documentation des [volumes](https://docs.docker.com/engine/storage/volumes/)${N}: «${N}If you mount an empty volume into a directory in the container in which files or directories exist, these files or directories are propagated (copied) into the volume by default.${N}» Le bind mount, lui, ne copie rien${N}: le dossier vide de la machine **masque** celui de l'image, et le conteneur voit 0 fichier. «${N}the pre-existing files are obscured by the mount${N}» ([bind mounts](https://docs.docker.com/engine/storage/bind-mounts/)).`,
      verif: null,
      noteVerif: `${HOTE} \`docker build\` lit son Dockerfile jouet sur l'entrée standard (\`-\`). Sortie identique sur deux lancements${N}; volume, image et dossier supprimés par la commande.`,
    },
    {
      type: 'texte',
      texte: `La copie n'a lieu que si le volume est **vide**. Deuxième expérience${N}: deux images jouets, \`version 1\` et \`version 2\` du même fichier. L'image 1 remplit un volume neuf, puis l'image 2 monte ce volume déjà rempli.`,
    },
    {
      type: 'prediction',
      id: 'deja-rempli',
      terminal: 'VM',
      commande: REMPLI,
      placeholder: "Ce que lit l'image 2, avec et sans le volume",
      sortie: '-- image 1, volume vide\nversion 1\n-- image 2, même volume\nversion 1\n-- image 2, sans volume\nversion 2',
      surligner: ['-- image 2, même volume\nversion 1'],
      explication: `L'image 2 contient bien \`version 2\`, mais monté sur un volume déjà rempli, le conteneur lit \`version 1\`${N}: «${N}If you mount a non-empty volume into a directory in the container in which files or directories exist, the pre-existing files are obscured by the mount.${N}» Reconstruire une image ne change rien à ce qui est déjà dans un volume.`,
      verif: null,
      noteVerif: `${HOTE} Sortie identique sur deux lancements${N}; volume et images supprimés par la commande.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Pour chacun de tes volumes${N}: qu'y a-t-il dans ton image à l'endroit où tu le montes${N}? Que voit ton service au tout premier démarrage, et que voit-il après un \`make\` qui a reconstruit l'image${N}? Si tu corriges un fichier de ton image qui se trouve sous un point de montage, où arrive ta correction${N}? Et si ton service prépare ses données au premier démarrage, comment sait-il, au suivant, que c'est déjà fait${N}?`,
    },

    { type: 'titre', id: 'down', texte: 'down garde, down -v efface' },
    {
      type: 'texte',
      texte: `Sur l'hôte, un compose jouet dans un dossier temporaire${N}: un service \`carnet\` qui ajoute une ligne à \`/pages/journal.txt\` et compte les lignes, avec un volume nommé \`pages\`. On le lance, \`down\`, on regarde les volumes, on le relance, \`down -v\`, on regarde encore.`,
    },
    {
      type: 'prediction',
      id: 'down-v',
      terminal: 'VM',
      commande: CYCLE,
      placeholder: 'Le compte de lignes, et ce que supprime chaque down',
      sortie: '1\n-- down\nNetwork inception-page-etagere_default Removed\nvolumes: inception-page-etagere_pages\n2\n-- down -v\nNetwork inception-page-etagere_default Removed\nVolume inception-page-etagere_pages Removed\nvolumes: ',
      surligner: ['volumes: inception-page-etagere_pages', '2', 'Volume inception-page-etagere_pages Removed'],
      explication: `Après \`down\`, le volume est toujours là, et le second lancement compte \`2\`${N}: la ligne du premier a survécu. \`down -v\` emporte le volume, et le journal avec. L'aide de \`docker compose down\` le dit${N}: par défaut, il supprime les conteneurs et les réseaux${N}; \`-v\` ajoute «${N}Remove named volumes declared in the "volumes" section of the Compose file and anonymous volumes attached to containers${N}». Le conteneur de \`run --rm\` est déjà parti, d'où l'absence de ligne \`Container\`.`,
      verif: null,
      noteVerif: `${HOTE} Les lignes \`Removed\` de compose sont filtrées par \`awk\` et triées (compose les écrit dans un ordre qui varie). Sortie identique sur deux lancements${N}; le dossier temporaire est supprimé à la fin.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `La fiche fait redémarrer la VM («${N}Persistence!${N}»), puis relancer compose, et veut retrouver le commentaire et la page modifiée. Quelle règle de ton Makefile arrête la pile, et garde-t-elle les données${N}? En as-tu une qui les efface, et sais-tu dire laquelle en soutenance${N}?`,
    },

    { type: 'titre', id: 'nettoyage', texte: 'La commande de nettoyage de la fiche' },
    {
      type: 'texte',
      texte: `Avant de commencer, le correcteur lance${N}: \`docker stop $(docker ps -qa); docker rm $(docker ps -qa); docker rmi -f $(docker images -qa); docker volume rm $(docker volume ls -q); docker network rm $(docker network ls -q) 2>/dev/null\`. Elle n'a **pas** été lancée pour cette page${N}: sur la machine des mesures, elle aurait effacé les images, les conteneurs et les volumes de tout autre travail. Sa partie volumes est rejouée ici sur des objets jouets seulement, avec un filtre \`--filter name=inception-page-menage-\` ajouté à chaque liste${N}: un volume libre, un volume utilisé par un conteneur qui tourne.`,
    },
    {
      type: 'prediction',
      id: 'menage',
      terminal: 'VM',
      commande: MENAGE,
      placeholder: 'Quel volume part au premier essai, et pourquoi la fiche commence par stop et rm',
      sortie: '-- volume rm, un conteneur encore là\ninception-page-menage-libre\nError response from daemon: remove inception-page-menage-pris: volume is in use\n-- stop, rm, puis volume rm\ninception-page-menage-pris\nvolumes: ',
      surligner: ['volume is in use', 'volumes: '],
      explication: `\`docker volume rm\` refuse un volume tant qu'un conteneur l'utilise. Arrêté ne suffit pas${N}: mesuré à part, un conteneur arrêté mais pas supprimé le retient aussi. D'où l'ordre de la fiche${N}: \`stop\`, \`rm\`, puis \`volume rm\`. Sans filtre, la ligne de la fiche ne laisse **aucun** volume Docker sur la machine (effet lu dans la commande, pas mesuré)${N}: ce qui ne vivait que dans un volume Docker est perdu, et ton \`make\` repart sans image ni volume Docker déjà là. Le \`sed\` retire l'identifiant du conteneur, qui change à chaque lancement.`,
      verif: null,
      noteVerif: `${HOTE} \`--init\` fait s'arrêter \`sleep\` dès le \`docker stop\` (page [Dockerfile et PID 1](/comprendre/inception/dockerfile-et-pid-1)). Sortie identique sur deux lancements${N}; conteneur et volumes supprimés par la commande.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `La ligne de la fiche ne trie pas. Ne la lance telle quelle que dans la VM du projet, jamais sur une machine qui sert à autre chose${N}; pour t'entraîner ailleurs, ajoute un filtre comme ci-dessus.`,
    },

    { type: 'titre', id: 'home-login-data', texte: 'La question de /home/login/data' },
    {
      type: 'texte',
      texte: `Le sujet 5.3 ajoute${N}: «${N}Both named volumes must store their data inside /home/login/data on the host machine. Replace "login" with your learner’s username.${N}», et dans un encadré${N}: «${N}Your volumes will be available in the /home/login/data folder of the host machine using Docker. Of course, you have to replace the login with yours.${N}» La fiche, pour chaque volume${N}: «${N}Run the command 'docker volume ls' then 'docker volume inspect <volume name>'. Verify that the result in the standard output contains the path '/home/login/data/'${N}». Or le \`Mountpoint\` mesuré plus haut est sous \`/var/lib/docker/volumes/\`, et un bind mount, qui monterait le dossier voulu, est interdit.`,
    },
    {
      type: 'texte',
      texte: `C'est la seule phrase de fond qui change dans la version 5.4 du sujet, qui circule en copie publique${N}: «${N}These named volumes must be configured so that their data ends up in /home/login/data on the host machine. They remain Docker named volumes, not bind mounts. Replace "login" with your learner's username.${N}» L'écart${N}: la 5.4 dit que ces volumes doivent être **configurés** pour que leurs données arrivent là, et qu'ils restent des volumes nommés. Elle semble préciser la tension sans changer l'exigence (lecture de cette page, que le sujet ne confirme pas). Quelle version l'intra te sert${N}: à vérifier sur l'intra, en tête du PDF.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Comment un volume **nommé** peut-il ranger ses données dans un dossier que tu choisis, et que doit alors afficher \`docker volume inspect\`${N}? La page [docker volume create](https://docs.docker.com/reference/cli/docker/volume/create/) parle des pilotes de volume${N}: lis-la. Ce dossier existe-t-il sur une VM neuve, et sinon, qui le crée, et quand${N}? Que reste-t-il dans ce dossier après la commande de nettoyage, et le premier montage s'y passe-t-il comme plus haut${N}? Cette page ne l'a pas mesuré${N}: mesure-le sur ta VM.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-ta-vm', texte: 'Refaire sur ta VM' },
    {
      type: 'texte',
      texte: `Les expériences de l'hôte se refont telles quelles sur ta VM${N}: chaque volume, conteneur, image et projet s'appelle \`inception-page-…\`, chaque commande les supprime. Après coup, \`docker volume ls --filter name=inception-page-\`, \`docker ps -a --filter name=inception-page-\` et \`docker images --filter reference='inception-page-*'\` ne doivent rien montrer. Dans l'expérience du bind mount, ajoute \`ls -l "$d"\` avant le \`rm\`${N}: à qui appartient \`conteneur.txt\` sur ta VM, et pourquoi${N}?`,
    },
    {
      type: 'texte',
      texte: `Au banc, un oubli fréquent${N}: le même service \`carnet\`, avec \`pages:/pages\`, mais sans le bloc \`volumes:\` de premier niveau.`,
    },
    {
      type: 'prediction',
      id: 'volume-oublie',
      terminal: 'bash',
      commande: OUBLI,
      placeholder: 'compose accepte-t-il un volume nommé non déclaré',
      sortie: 'service "carnet" refers to undefined volume pages: invalid compose project\nconfig exit=1',
      surligner: ['refers to undefined volume pages'],
      explication: `Un volume nommé utilisé par un service doit être déclaré au premier niveau${N}; sinon \`config\` refuse le fichier. Un chemin, lui, n'a rien à déclarer${N}: une raison de plus de relire le \`type\` de chaque montage.`,
      verif: { commande: OUBLI, attendu: '(?<![\\s\\S])service "carnet" refers to undefined volume pages: invalid compose project\\nconfig exit=1\\s*(?![\\s\\S])' },
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Tes montages, lus par compose',
          texte: `\`docker compose config\` sur ton fichier${N}: quel \`type\` a chacun de tes montages, et sous quel nom complet chaque volume sera-t-il créé${N}?`,
        },
        {
          titre: 'Tes données',
          texte: `Après \`make\`, \`docker volume ls\`, puis \`docker volume inspect\` sur chaque volume${N}: la sortie contient-elle ce que la fiche cherche${N}? Depuis la VM, que trouves-tu dans ce dossier${N}?`,
        },
        {
          titre: 'Arrêter sans perdre',
          texte: `Arrête ta pile avec ta règle habituelle, relance-la${N}: tes données sont-elles là${N}? Que fait \`docker volume ls\` entre les deux${N}?`,
        },
        {
          titre: 'Persistence!',
          texte: `Ajoute un commentaire sur ton site, redémarre la VM, relance ta pile${N}: le commentaire est-il toujours là, sans réinstallation${N}? Et après la commande de nettoyage de la fiche, puis \`make\`${N}?`,
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Un volume nommé **vide** est monté sur un dossier où l'image a déjà des fichiers. Que voit le conteneur${N}?`,
      options: [`Un dossier vide`, `Les fichiers de l'image, copiés dans le volume`, `Une erreur au démarrage`],
      bonne: 1,
      explication: `Un volume vide reçoit une copie de ce que l'image avait à cet endroit${N}: un autre conteneur, monté sur ce volume, retrouve \`image.txt\`.`,
      revoir: 'premier-montage',
    },
    {
      question: `Même chose avec un bind mount d'un dossier vide de la machine${N}?`,
      options: [`Un dossier vide`, `Les fichiers de l'image, copiés dans le dossier`, `Les fichiers de l'image, sans copie`],
      bonne: 0,
      explication: `Un bind mount ne copie rien${N}: le dossier de la machine masque celui de l'image.`,
      revoir: 'premier-montage',
    },
    {
      question: `Après \`docker compose down\`, puis \`up\`, les données d'un volume nommé sont-elles encore là${N}?`,
      options: [`Oui, \`down\` garde les volumes`, `Non, \`down\` supprime tout ce que \`up\` a créé`, `Seulement si le volume est un bind mount`],
      bonne: 0,
      explication: `\`down\` supprime conteneurs et réseaux${N}; il faut \`down -v\` pour supprimer les volumes nommés déclarés.`,
      revoir: 'down',
    },
    {
      question: `Sans autre réglage, où Docker range-t-il les fichiers d'un volume nommé \`carnet\`${N}?`,
      options: [`Dans le dossier du fichier compose`, `\`/var/lib/docker/volumes/carnet/_data\``, `\`/home/login/data/carnet\``],
      bonne: 1,
      explication: `C'est le \`Mountpoint\` que montre \`docker volume inspect\`${N}: un dossier choisi par Docker. Le placer ailleurs est la question de \`/home/login/data\`.`,
      revoir: 'nomme',
    },
    {
      question: `\`docker volume rm\` sur un volume qu'utilise un conteneur arrêté mais pas supprimé${N}:`,
      options: [`Le volume est supprimé`, `Refusé${N}: «${N}volume is in use${N}»`, `Le conteneur est supprimé avec lui`],
      bonne: 1,
      explication: `Tant qu'un conteneur existe et utilise le volume, Docker refuse${N}: d'où \`docker rm\` avant \`docker volume rm\` dans la commande de la fiche.`,
      revoir: 'nettoyage',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter un fichier dans le volume des fichiers du site depuis la VM, sans passer par un conteneur, puis de le montrer depuis ton conteneur NGINX. Fais-le sans IA. Ensuite, il te demande de montrer où se trouvent physiquement, sur la VM, les fichiers de ta base de données${N}: quelle commande lances-tu, et qu'est-ce qui prouve que ce sont bien eux${N}?`,
  precedent: { slug: 'reseaux-docker', titre: 'Réseaux Docker' },
  suivant: { slug: 'nginx-et-tls', titre: 'NGINX et TLS' },
}
