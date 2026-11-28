// Page « docker compose » : matiere dans docs/ressources/inception-carte.md, concept 4, pieges 2.3 (nom du projet, image construite, depends_on, restart), 5.A.6, 5.B.5.
// Banc (Debian 12.15 arm64, --init, sans demon) : `docker compose config` seulement, chaque `verif` rejouee par npm run docs:verifier ; hote (Docker Desktop 4.62.0) : `verif: null`, projets inception-page-.
// Anti-corrige (carte 5.C) : composes jouets d'une notion, deux services alpine au plus (toile, horloge, curieux, chute, fin, tenace) ; aucun service, volume ou reseau du sujet,
// aucune facon d'attendre qu'un service soit pret, aucun Makefile, aucun jouet qui porte `build:` et `image:` ensemble (le nom de l'image reste une question).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const HOTE = `Exige un démon Docker, que le banc n'a pas${N}: lancé sur l'hôte (Docker Desktop 4.62.0, Engine 29.2.1, Compose v5.0.2, VM linuxkit arm64), commande telle quelle dans bash.`

const FORME = `mkdir -p /tmp/jouet/toile && cd /tmp/jouet
printf 'services:\\n  toile:\\n    build: ./toile\\n  horloge:\\n    image: alpine:3.23.8\\n' > compose.yaml
docker compose config`

const NOMS = `mkdir -p /tmp/noms/jouet /tmp/noms/srcs && cd /tmp/noms
printf 'services:\\n  toile:\\n    build: ./toile\\n  horloge:\\n    image: alpine:3.23.8\\n' > jouet/compose.yaml
cp jouet/compose.yaml srcs/compose.yaml
for o in '-f jouet/compose.yaml' '-f srcs/compose.yaml' '-p essai -f srcs/compose.yaml'; do
\techo "-- docker compose $o"
\tdocker compose $o config | grep -E '^name:|_default$'
\tdocker compose $o config --images | sort
done`

const IMAGE = `cd "$(mktemp -d)"
mkdir toile
printf 'FROM alpine:3.23.8\\nCMD ["echo", "une toile"]\\n' > toile/Dockerfile
printf 'services:\\n  toile:\\n    build: ./toile\\n' > compose.yaml
P='docker compose -p inception-page-nom'
$P up --build 2>&1 | grep -E 'toile-1 +\\|'
$P ps -a --format '{{.Name}} -> image {{.Image}}'
docker images --format '{{.Repository}}:{{.Tag}}' | grep inception-page-nom
$P down --rmi local > /dev/null 2>&1`

const COMPOSE_ORDRE = `cat > compose.yaml <<'FIN'
services:
  horloge:
    image: alpine:3.23.8
    command: ["sh", "-c", "sleep 5; nc -lk -p 8080 -e echo tic"]
  curieux:
    image: alpine:3.23.8
    depends_on:
      - horloge
    command: ["sh", "-c", "nc -w 1 horloge 8080 < /dev/null; echo curieux exit=$$?"]
FIN`

const CONFIG_ORDRE = `mkdir -p /tmp/ordre && cd /tmp/ordre
${COMPOSE_ORDRE}
docker compose config | grep -A 3 'depends_on:'`

const ORDRE = `cd "$(mktemp -d)"
${COMPOSE_ORDRE}
P='docker compose -p inception-page-ordre'
$P up -d 2>&1 | awk '/Started/ {print $2, $3}'
docker wait $($P ps -aq curieux) > /dev/null
$P logs --no-log-prefix curieux
$P ps -a --format '{{.Service}} {{.State}}' | sort
$P down -t 1 > /dev/null 2>&1`

const CHUTE = `cd "$(mktemp -d)"
cat > compose.yaml <<'FIN'
services:
  chute:
    image: alpine:3.23.8
    command: ["sh", "-c", "echo depart; exit 3"]
    restart: on-failure:2
  fin:
    image: alpine:3.23.8
    command: ["sh", "-c", "echo depart; exit 0"]
    restart: on-failure:2
FIN
P='docker compose -p inception-page-chute'
$P up -d > /dev/null 2>&1
for s in chute fin; do
\tid=$($P ps -aq $s)
\tfor i in $(seq 50); do [ "$(docker inspect -f '{{.State.Status}}' $id)" = exited ] && break; sleep 0.2; done
\tdocker inspect -f "$s -> Status={{.State.Status}} ExitCode={{.State.ExitCode}} RestartCount={{.RestartCount}}" $id
\techo "$s -> $($P logs --no-log-prefix $s | grep -c depart) fois depart"
done
$P down > /dev/null 2>&1`

const TENACE = `cd "$(mktemp -d)"
printf 'services:\\n  tenace:\\n    image: alpine:3.23.8\\n    command: ["sleep", "300"]\\n    restart: always\\n' > compose.yaml
P='docker compose -p inception-page-tenace'
$P up -d > /dev/null 2>&1
id=$($P ps -q tenace)
$P kill tenace > /dev/null 2>&1
sleep 5
docker inspect -f '5 s après docker compose kill -> Status={{.State.Status}} ExitCode={{.State.ExitCode}} RestartCount={{.RestartCount}}' $id
$P down > /dev/null 2>&1`

const POLITIQUE = `mkdir -p /tmp/politique && cd /tmp/politique
for r in on-failure:2 toujours; do
\tprintf 'services:\\n  horloge:\\n    image: alpine:3.23.8\\n    restart: %s\\n' $r > compose.yaml
\techo "-- restart: $r"
\tdocker compose config > forme.yaml
\techo "config exit=$?"
\tgrep restart forme.yaml
done`

const TOUJOURS = `cd "$(mktemp -d)"
printf 'services:\\n  horloge:\\n    image: alpine:3.23.8\\n    restart: toujours\\n' > compose.yaml
P='docker compose -p inception-page-toujours'
$P config > /dev/null; echo "config exit=$?"
$P up -d 2>&1 | tail -1; echo "up exit=\${PIPESTATUS[0]}"
$P down > /dev/null 2>&1`

export const dockerCompose: DocsPage = {
  projet: 'inception',
  slug: 'docker-compose',
  titre: 'docker compose',
  intro: `Après cette page, tu sauras lire un fichier compose comme compose le lit, d'où viennent le nom du projet et celui des images qu'il construit (tag compris), ce qu'une image change à être lancée par compose, pourquoi \`depends_on\` n'attend pas qu'un service soit prêt, ce que fait chaque politique \`restart\` et pourquoi un \`docker stop\` n'est pas un crash, et ce que le sujet demande au Makefile.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'dockerfile-et-pid-1', titre: 'Dockerfile et PID 1' },
  mans: ['docker compose config --help', 'docker compose up --help', 'docker compose down --help'],
  comprendre: [
    { type: 'titre', id: 'services', texte: 'Un fichier, des services' },
    {
      type: 'texte',
      texte: `Le chapitre V commence par l'outil${N}: «${N}You have to use docker compose.${N}» Puis${N}: «${N}Each service has to run in a dedicated container.${N}» Un fichier compose décrit des **services**${N}; pour chacun, compose crée un conteneur. L'image de ce conteneur se règle par deux clés de la [référence des services](https://docs.docker.com/reference/compose-file/services/)${N}: \`build\`, un dossier qui contient un Dockerfile, que compose construit${N}; \`image\`, le nom d'une image, que compose télécharge si elle manque. Le sujet dit d'où viennent les tiennes${N}: «${N}You also have to write your own Dockerfiles, one per service. The Dockerfiles must be called in your docker-compose.yml by your Makefile.${N}» et «${N}It is then forbidden to pull ready-made Docker images, as well as using services such as DockerHub (Alpine/Debian being excluded from this rule).${N}»`,
    },
    {
      type: 'texte',
      texte: `Avant de lancer quoi que ce soit, \`docker compose config\` lit le fichier et écrit sa **forme complète**, telle que compose la comprend. Elle n'a pas besoin du démon${N}: le banc, qui n'en a pas, la lance. Un jouet de deux services dans un dossier \`jouet\`${N}: \`toile\`, construit depuis \`./toile\`, et \`horloge\`, l'image \`alpine:3.23.8\`. Le fichier s'appelle \`compose.yaml\`, un des noms que compose cherche seul${N}; le sujet nomme le sien \`docker-compose.yml\`.`,
    },
    {
      type: 'prediction',
      id: 'forme',
      terminal: 'bash',
      commande: FORME,
      placeholder: "Ce que compose ajoute à ces cinq lignes",
      sortie: 'name: jouet\nservices:\n  horloge:\n    image: alpine:3.23.8\n    networks:\n      default: null\n  toile:\n    build:\n      context: /tmp/jouet/toile\n      dockerfile: Dockerfile\n    networks:\n      default: null\nnetworks:\n  default:\n    name: jouet_default',
      surligner: ['name: jouet', 'context: /tmp/jouet/toile', 'name: jouet_default'],
      explication: `Compose a ajouté ce que tu n'as pas écrit. Un nom de projet, \`jouet\`, pris au dossier. Un réseau \`default\`, nommé \`jouet_default\`, auquel chaque service est relié${N}: la page [Réseaux Docker](/comprendre/inception/reseaux-docker) en parle. Le chemin absolu du contexte de construction et le nom du Dockerfile, que tu n'as pas écrit non plus. \`config\` montre ce que compose a compris${N}; il vérifie la forme du fichier, pas le sens de chaque valeur (l'essai \`restart: toujours\`, plus bas, le montre).`,
      verif: { commande: FORME, attendu: '(?<![\\s\\S])name: jouet\\nservices:\\n  horloge:\\n    image: alpine:3\\.23\\.8\\n    networks:\\n      default: null\\n  toile:\\n    build:\\n      context: /tmp/jouet/toile\\n      dockerfile: Dockerfile\\n    networks:\\n      default: null\\nnetworks:\\n  default:\\n    name: jouet_default\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'noms', texte: 'Nom du projet, nom des images' },
    {
      type: 'texte',
      texte: `Par défaut, tout ce que compose crée porte le **nom du projet** en préfixe${N}: conteneurs, réseaux, volumes, images construites. Sauf choix contraire, ce nom est celui du dossier qui contient le fichier compose${N}; l'option \`-p\` le remplace, et la page [nom du projet](https://docs.docker.com/compose/how-tos/project-name/) donne les autres façons et leur ordre de priorité. Au banc, le même jouet (\`toile\` en \`build\`, \`horloge\` en \`image\`) copié dans deux dossiers, \`jouet\` et \`srcs\`, lu depuis leur dossier parent, puis avec \`-p essai\`. \`config --images\` donne le nom de l'image de chaque service (les lignes sont triées ici, parce que leur ordre de sortie varie).`,
    },
    {
      type: 'prediction',
      id: 'noms-projet',
      terminal: 'bash',
      commande: NOMS,
      placeholder: 'Pour chaque cas, le nom du projet, du réseau et des images',
      sortie: '-- docker compose -f jouet/compose.yaml\nname: jouet\n    name: jouet_default\nalpine:3.23.8\njouet-toile\n-- docker compose -f srcs/compose.yaml\nname: srcs\n    name: srcs_default\nalpine:3.23.8\nsrcs-toile\n-- docker compose -p essai -f srcs/compose.yaml\nname: essai\n    name: essai_default\nalpine:3.23.8\nessai-toile',
      surligner: ['name: srcs', 'srcs-toile'],
      explication: `La commande est lancée depuis \`/tmp/noms\`, et pourtant le projet ne s'appelle pas \`noms\`${N}: c'est le dossier **du fichier** qui compte, pas celui où tu es. Dans l'arborescence du sujet, le fichier compose est dans \`srcs\`${N}: sans autre choix, ton projet s'appelle \`srcs\`, ses réseaux, volumes et images en porteront le préfixe, et c'est ce que \`docker network ls\` et \`docker volume ls\` afficheront en soutenance. Le service en \`image\` garde le nom de son image. Le service en \`build\` reçoit un nom fabriqué, \`<projet>-<service>\`${N}: \`jouet-toile\`, \`srcs-toile\`, \`essai-toile\`.`,
      verif: { commande: NOMS, attendu: '(?<![\\s\\S])-- docker compose -f jouet/compose\\.yaml\\nname: jouet\\n    name: jouet_default\\nalpine:3\\.23\\.8\\njouet-toile\\n-- docker compose -f srcs/compose\\.yaml\\nname: srcs\\n    name: srcs_default\\nalpine:3\\.23\\.8\\nsrcs-toile\\n-- docker compose -p essai -f srcs/compose\\.yaml\\nname: essai\\n    name: essai_default\\nalpine:3\\.23\\.8\\nessai-toile\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `\`config --images\` ne montre pas le tag. Sur l'hôte, un projet \`inception-page-nom\` d'un seul service \`toile\`, construit depuis un Dockerfile jouet de deux lignes qui affiche une phrase${N}: \`up --build\` construit et lance, puis le nom du conteneur, son image, et l'image telle que \`docker images\` la liste. La commande supprime l'image à la fin (\`down --rmi local\`).`,
    },
    {
      type: 'prediction',
      id: 'image-construite',
      terminal: 'VM',
      commande: IMAGE,
      placeholder: "Le nom du conteneur, celui de l'image, et son tag",
      sortie: 'toile-1  | une toile\ninception-page-nom-toile-1 -> image inception-page-nom-toile\ninception-page-nom-toile:latest',
      surligner: ['inception-page-nom-toile-1', ':latest'],
      explication: `Le conteneur s'appelle \`<projet>-<service>-1\` (le numéro compte les conteneurs du service), l'image \`<projet>-<service>\`, et son tag est **\`latest\`**${N}: personne ne l'a écrit, c'est le tag qu'on obtient quand on n'en donne pas (page [Images et conteneurs](/comprendre/inception/images-et-conteneurs)).`,
      verif: null,
      noteVerif: `${HOTE} Sortie identique sur deux lancements${N}; l'image construite est supprimée par la commande elle-même.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Deux questions pour ton projet. Le sujet${N}: «${N}Each Docker image must have the same name as its corresponding service.${N}» Avec \`srcs-toile\`, le compte n'y est pas. Qu'est-ce qui, dans la [référence des services](https://docs.docker.com/reference/compose-file/services/), fixe le nom d'une image que compose construit${N}? Et le sujet dit aussi «${N}The latest tag is prohibited.${N}» Vise-t-il seulement la ligne \`FROM\` de tes Dockerfiles, ou aussi les images que compose construit pour toi${N}? Il ne le précise pas, et la fiche publique ne contrôle que le \`FROM\` et le nom. À toi de choisir, et de savoir le défendre.`,
    },

    { type: 'titre', id: 'avec-ou-sans', texte: 'Une image avec ou sans compose' },
    {
      type: 'texte',
      texte: `La fiche publique pose la question à l'oral${N}: «${N}The difference between a Docker image used with docker compose and without docker compose${N}». Ce que les sorties de cette page montrent, sans être une réponse toute faite${N}: l'image est la même sorte d'objet, construite et lancée par le même démon${N}; sans compose, \`docker build -t\` et \`docker run\` te font choisir chaque nom, créer chaque réseau et lancer chaque conteneur dans l'ordre, à la main. Compose décrit tout dans un fichier, préfixe tout du nom du projet, ajoute un réseau par défaut, nomme les images qu'il construit et démarre les services selon \`depends_on\`. La formulation, pour ta soutenance, reste la tienne.`,
    },

    { type: 'titre', id: 'ordre', texte: "depends_on règle l'ordre, pas l'attente" },
    {
      type: 'texte',
      texte: `Le jouet de cette section a deux services. \`horloge\` répond \`tic\` sur son port 8080, mais seulement après 5 secondes${N}: le \`sleep 5\` simule un service lent à démarrer, il n'a rien d'un modèle. \`curieux\` dépend d'\`horloge\` (\`depends_on\`), l'appelle une fois par son nom, et affiche le code de \`nc\`. D'abord au banc, sans démon${N}: ce que \`config\` fait de la liste \`depends_on\`.`,
    },
    {
      type: 'prediction',
      id: 'config-ordre',
      terminal: 'bash',
      commande: CONFIG_ORDRE,
      placeholder: 'La forme complète du bloc depends_on',
      sortie: '    depends_on:\n      horloge:\n        condition: service_started\n        required: true',
      surligner: ['condition: service_started'],
      explication: `La liste d'un nom est devenue une forme longue, avec une condition que tu n'as pas écrite${N}: \`service_started\`, «${N}service démarré${N}». Retiens le mot «${N}started${N}».`,
      verif: { commande: CONFIG_ORDRE, attendu: '(?<![\\s\\S]) {4}depends_on:\\n {6}horloge:\\n {8}condition: service_started\\n {8}required: true\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `La page [ordre de démarrage](https://docs.docker.com/compose/how-tos/startup-order/) de Docker${N}: «${N}On startup, Compose does not wait until a container is "ready", only until it's running.${N}» Sur l'hôte, le même jouet, lancé. \`docker wait\` attend la fin de \`curieux\`, puis la commande affiche l'état des deux services.`,
    },
    {
      type: 'prediction',
      id: 'depends-on',
      terminal: 'VM',
      commande: ORDRE,
      placeholder: "L'ordre de démarrage, ce que reçoit curieux, l'état d'horloge",
      sortie: 'inception-page-ordre-horloge-1 Started\ninception-page-ordre-curieux-1 Started\ncurieux exit=1\ncurieux exited\nhorloge running',
      surligner: ['curieux exit=1', 'horloge running'],
      explication: `L'ordre est respecté${N}: \`horloge\` démarre avant \`curieux\`. Mais «${N}démarré${N}» veut dire que son processus principal tourne, pas qu'il écoute${N}: \`curieux\` frappe à un port encore fermé, \`nc\` échoue (\`exit=1\`), et \`curieux\` s'arrête alors que \`horloge\` est \`running\`. Rien n'a planté côté \`horloge\`${N}; il n'était pas **prêt**.`,
      verif: null,
      noteVerif: `${HOTE} Sortie identique sur deux lancements${N}; \`docker wait\` remplace une attente. Le résultat suppose que \`curieux\` démarre moins de 5 s après \`horloge\`${N}: sur une machine très chargée, \`curieux\` pourrait arriver après et réussir. \`down -t 1\` raccourcit l'arrêt, puisque \`sh\` est PID 1 d'\`horloge\` (page précédente).`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Dans ton projet, un service a besoin qu'un autre réponde. Que fait-il s'il démarre avant que l'autre soit prêt${N}: il s'arrête, il réessaie, il attend${N}? La forme longue de \`depends_on\` a une clé \`condition\`${N}; la page Docker sur l'ordre de démarrage dit quelles valeurs elle accepte et ce qu'elles demandent. Est-ce suffisant, et que se passe-t-il si l'autre service redémarre plus tard, une fois tout lancé${N}? À toi de trancher, et de l'expliquer.`,
    },

    { type: 'titre', id: 'restart', texte: `restart${N}: un crash, pas un arrêt` },
    {
      type: 'texte',
      texte: `Le sujet, sans plus de détail${N}: «${N}Your containers have to restart in case of a crash.${N}» Il n'impose aucune politique. La clé \`restart\` d'un service prend les politiques du démon, décrites dans la page [redémarrage automatique](https://docs.docker.com/engine/containers/start-containers-automatically/)${N}: \`no\` (le défaut, jamais), \`on-failure[:max-retries]\` (si le code de sortie n'est pas 0, au plus \`max-retries\` fois), \`always\` (toujours), \`unless-stopped\` (comme \`always\`, sauf qu'un conteneur arrêté n'est pas relancé, même au redémarrage du démon). Sur l'hôte, deux jouets en \`on-failure:2\`${N}: \`chute\` affiche \`depart\` et sort avec le code 3, \`fin\` fait de même avec le code 0.`,
    },
    {
      type: 'prediction',
      id: 'on-failure',
      terminal: 'VM',
      commande: CHUTE,
      placeholder: 'Pour chacun, le nombre de redémarrages et de départs',
      sortie: 'chute -> Status=exited ExitCode=3 RestartCount=2\nchute -> 3 fois depart\nfin -> Status=exited ExitCode=0 RestartCount=0\nfin -> 1 fois depart',
      surligner: ['RestartCount=2', '3 fois depart', 'RestartCount=0'],
      explication: `\`chute\` est relancé deux fois, la limite écrite, donc trois départs, puis il reste arrêté avec son code 3. \`fin\` est sorti avec 0${N}: pour \`on-failure\`, ce n'est pas un échec, il n'est pas relancé.`,
      verif: null,
      noteVerif: `${HOTE} La boucle attend l'état \`exited\`, au plus 10 s par service${N}; entre deux relances, l'état est \`restarting\`. Sortie identique sur deux lancements.`,
    },
    {
      type: 'texte',
      texte: `Un arrêt demandé n'est pas un crash. La même page${N}: «${N}If you manually stop a container, the restart policy is ignored until the Docker daemon restarts or the container is manually restarted.${N}» Sur l'hôte, \`tenace\` en \`restart: always\`, tué par \`docker compose kill\` (SIGKILL), puis observé 5 secondes plus tard.`,
    },
    {
      type: 'prediction',
      id: 'arret-manuel',
      terminal: 'VM',
      commande: TENACE,
      placeholder: "L'état de tenace, son code et ses redémarrages",
      sortie: '5 s après docker compose kill -> Status=exited ExitCode=137 RestartCount=0',
      surligner: ['Status=exited', 'RestartCount=0'],
      explication: `Code 137 (128 + 9, SIGKILL), un code d'échec, et pourtant aucun redémarrage, même avec \`always\`${N}: le démon sait que l'arrêt vient de toi. En soutenance, \`docker stop\` ou \`docker kill\` ne montrent donc **pas** ce que fait ta politique en cas de crash. La différence entre \`always\` et \`unless-stopped\` n'apparaît, elle, qu'au redémarrage du démon${N}: c'est ce que la page Docker décrit, non mesuré ici (le démon de l'hôte sert à d'autres travaux).`,
      verif: null,
      noteVerif: `${HOTE} Les 5 s sont une marge d'observation, pas une mesure${N}: plus haut, les deux relances de \`chute\` tiennent dans une commande entière qui dure moins de 4 s sur cet hôte. Sortie identique sur deux lancements.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Le bloc «${N}Persistence!${N}» de la fiche fait redémarrer la **VM**, donc le démon, puis «${N}launch docker compose again${N}». Quelle politique choisis-tu pour chaque service, et que devient chacune au redémarrage du démon${N}? Et comment montres-tu un vrai crash à ton correcteur, puisqu'un \`docker stop\` n'en est pas un${N}?`,
    },

    { type: 'titre', id: 'makefile', texte: 'Le Makefile' },
    {
      type: 'texte',
      texte: `Le chapitre III${N}: «${N}A Makefile is also required and must be located at the root of your directory. It must set up your entire application (i.e., it has to build the Docker images using docker-compose.yml).${N}» Le Makefile est à la racine, le fichier compose dans \`srcs\`. La fiche publique lance la commande de nettoyage (qui supprime conteneurs, images, volumes et les réseaux que Docker laisse supprimer), puis${N}: «${N}Run the Makefile.${N}» Ton \`make\` part donc d'un Docker sans image, conteneur ni volume, avec seulement les réseaux prédéfinis de Docker (effet lu dans les commandes de la fiche, pas mesuré ici). Plus loin, elle fait lancer \`docker compose ps\` et ajoute${N}: «${N}using the flag '-p' is authorized if necessary${N}».`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Questions pour ton Makefile, sans modèle${N}: quelles règles lui donnes-tu, et que fait chacune${N}? Que fait un second \`make\` quand tout tourne déjà${N}? Ton correcteur tape \`docker compose ps\` à la racine du dépôt${N}: compose y trouve-t-il ton fichier, et sinon, quel nom de projet lui donnes-tu avec \`-p\`${N}? Et quelle règle arrête tout, en gardant ou non les données${N}?`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-ta-vm', texte: 'Refaire sur ta VM' },
    {
      type: 'texte',
      texte: `Les expériences de l'hôte se refont sur ta VM. Chaque projet compose s'appelle \`inception-page-…\`, chaque commande se termine par \`docker compose down\`${N}; après coup, \`docker ps -a --filter name=inception-page-\` et \`docker images --filter reference='inception-page-*'\` ne doivent rien montrer. Les formats de sortie de \`docker compose\` (préfixes des journaux, messages de \`up\`, gabarits de \`--format\`) varient d'une version à l'autre${N}: \`docker compose version\` d'abord, et si une sortie diffère, compare le sens, pas la forme. D'abord au banc${N}: \`config\` vérifie-t-il les valeurs${N}? Deux politiques, une valide, une inventée.`,
    },
    {
      type: 'prediction',
      id: 'politique',
      terminal: 'bash',
      commande: POLITIQUE,
      placeholder: 'Le code de sortie de config pour chaque politique',
      sortie: '-- restart: on-failure:2\nconfig exit=0\n    restart: on-failure:2\n-- restart: toujours\nconfig exit=0\n    restart: toujours',
      surligner: ['    restart: toujours'],
      explication: `\`config\` accepte \`toujours\` sans un mot${N}: il vérifie la forme du fichier, pas le sens de chaque valeur. Que dira le démon${N}?`,
      verif: { commande: POLITIQUE, attendu: '(?<![\\s\\S])-- restart: on-failure:2\\nconfig exit=0\\n    restart: on-failure:2\\n-- restart: toujours\\nconfig exit=0\\n    restart: toujours\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'toujours-up',
      terminal: 'VM',
      commande: TOUJOURS,
      placeholder: 'config, puis up',
      sortie: "config exit=0\nError response from daemon: invalid restart policy: unknown policy 'toujours'; use one of 'no', 'always', 'on-failure', or 'unless-stopped'\nup exit=1",
      surligner: ["unknown policy 'toujours'", 'up exit=1'],
      explication: `Le refus vient du démon, au moment de créer le conteneur. Un \`config\` propre ne garantit donc pas un \`up\` qui passe${N}: ton \`make\` doit aller jusqu'au bout sur un Docker vide, et c'est là seulement que tu le sais.`,
      verif: null,
      noteVerif: `${HOTE} Le libellé de l'erreur dépend de la version du démon (Engine 29.2.1 ici, qui ajoute la liste des politiques valides).`,
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Ton compose, lu par compose',
          texte: `\`docker compose config\` sur ton fichier${N}: quel nom de projet, quels réseaux, quelles images avec \`--images\`${N}? Chaque image porte-t-elle le nom de son service, et avec quel tag${N}?`,
        },
        {
          titre: 'Ton ordre',
          texte: `Quels services dépendent de quels autres${N}? Pour chacun, que fait-il si celui dont il dépend n'est pas encore prêt, et l'as-tu vu arriver au moins une fois${N}?`,
        },
        {
          titre: 'Ton redémarrage',
          texte: `Quelle politique \`restart\` pour chaque service, et pourquoi${N}? \`docker inspect -f '{{.RestartCount}}'\` sur chacun de tes conteneurs après un crash que tu as provoqué toi-même${N}: comment l'as-tu provoqué sans \`docker stop\` ni \`docker kill\`${N}?`,
        },
        {
          titre: 'Ton make sur un Docker vide',
          texte: `Sur une VM qui ne sert qu'à ce projet, la commande de nettoyage de la fiche, puis \`make\`${N}: tout se construit-il et démarre-t-il sans autre geste${N}?`,
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Le fichier compose est dans \`srcs/\`, lancé depuis la racine avec \`-f\`, sans \`-p\` ni autre choix de nom. Comment s'appelle le réseau par défaut${N}?`,
      options: [
        `\`srcs_default\``,
        `le nom du dossier racine, suivi de \`_default\``,
        `\`default\`, sans préfixe`,
      ],
      bonne: 0,
      explication: `Le nom du projet vient du dossier **du fichier** compose, pas du dossier courant${N}: \`srcs\`. Tout ce que compose crée en porte le préfixe.`,
      revoir: 'noms',
    },
    {
      question: `Projet \`jouet\`, service \`toile\` écrit avec \`build:\` seulement. Quelle image compose construit-il${N}?`,
      options: [
        `\`toile:latest\``,
        `\`jouet-toile:latest\``,
        `\`jouet-toile\`, sans tag`,
      ],
      bonne: 1,
      explication: `\`<projet>-<service>\`, et \`latest\` puisque aucun tag n'est donné. Ce n'est pas le nom du service que le sujet demande pour l'image.`,
      revoir: 'noms',
    },
    {
      question: `\`curieux\` a \`depends_on: [horloge]\`. Compose attend-il qu'\`horloge\` accepte des connexions avant de lancer \`curieux\`${N}?`,
      options: [
        `Oui, c'est le rôle de \`depends_on\``,
        `Non${N}: il attend seulement que le conteneur d'\`horloge\` soit lancé`,
        `Non${N}: \`depends_on\` ne change même pas l'ordre de démarrage`,
      ],
      bonne: 1,
      explication: `La forme complète le dit${N}: \`condition: service_started\`. L'ordre est respecté, mais «${N}On startup, Compose does not wait until a container is "ready", only until it's running.${N}»`,
      revoir: 'ordre',
    },
    {
      question: `Un service a \`restart: always\`. Tu fais \`docker kill\` sur son conteneur. Que se passe-t-il${N}?`,
      options: [
        `Il redémarre aussitôt, puisque la politique est \`always\``,
        `Il redémarre, puisque le code 137 est un échec`,
        `Il reste arrêté${N}: un arrêt manuel n'est pas un crash`,
      ],
      bonne: 2,
      explication: `«${N}If you manually stop a container, the restart policy is ignored until the Docker daemon restarts or the container is manually restarted.${N}» \`docker stop\` et \`docker kill\` ne simulent donc pas un crash.`,
      revoir: 'restart',
    },
    {
      question: `Un service a \`restart: on-failure:2\`, et son processus principal sort avec le code 0. Combien de fois démarre-t-il en tout${N}?`,
      options: [`Une fois`, `Trois fois`, `Sans fin`],
      bonne: 0,
      explication: `\`on-failure\` ne relance que sur un code différent de 0. Avec le code 3, il aurait démarré trois fois (le premier départ et deux relances).`,
      revoir: 'restart',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter à ton Makefile une règle qui affiche l'état de tes services, puis de la lancer. Fais-le sans IA. Ensuite, il te demande de changer la politique de redémarrage d'un service et de lui montrer la différence entre un crash et un \`docker stop\`${N}: comment provoques-tu le crash, et qu'affiche \`RestartCount\` dans chaque cas${N}?`,
  precedent: { slug: 'dockerfile-et-pid-1', titre: 'Dockerfile et PID 1' },
  suivant: { slug: 'reseaux-docker', titre: 'Réseaux Docker' },
}
