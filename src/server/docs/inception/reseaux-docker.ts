// Page « Réseaux Docker » : matiere dans docs/ressources/inception-carte.md, concept 5, pieges 2.3 (bridge, network line, ports/expose, host et links, nom de domaine), 5.A.1.
// Banc (Debian 12.15 arm64, --init, --network none, sans demon) : `docker compose config`, python3 -m http.server et /etc/hosts, chaque `verif` rejouee par npm run docs:verifier ;
// hote (Docker Desktop 4.62.0) : `verif: null`, conteneurs et reseaux inception-page-, supprimes par chaque commande.
// Anti-corrige (carte 5.C) : jouets alpine (phare, ilot, vitrine, arriere) et python3 sur des ports jouets ; aucun bloc `networks:`, aucun service, port ou adresse du sujet ;
// le nombre de `ports`, l'adresse d'ecoute des services et la facon de faire pointer login.42.fr vers la VM restent des questions.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const HOTE = `Exige un démon Docker, que le banc n'a pas${N}: lancé sur l'hôte (Docker Desktop 4.62.0, Engine 29.2.1, Compose v5.0.2, VM linuxkit arm64), commande telle quelle dans bash.`

const NOM = `docker network create inception-page-reseau > /dev/null
docker run -d --name inception-page-phare --network inception-page-reseau alpine:3.23.8 sleep 300 > /dev/null
docker run --rm --network inception-page-reseau alpine:3.23.8 sh -c 'grep nameserver /etc/resolv.conf; ping -c 1 -W 2 inception-page-phare | grep -E "^PING|packets"'
docker network ls --format '{{.Name}} {{.Driver}}' | grep -E '^(bridge|host|none|inception-page-reseau)'
docker rm -f inception-page-phare > /dev/null
docker network rm inception-page-reseau > /dev/null`

const DEFAUT = `docker run -d --name inception-page-ilot alpine:3.23.8 sleep 300 > /dev/null
ip=$(docker inspect -f '{{.NetworkSettings.Networks.bridge.IPAddress}}' inception-page-ilot)
docker run --rm alpine:3.23.8 sh -c "grep nameserver /etc/resolv.conf; ping -c 1 -W 2 inception-page-ilot; echo '-- par l adresse $ip'; ping -c 1 -W 2 $ip | grep packets"
docker rm -f inception-page-ilot > /dev/null`

const ISOLE = `docker network create inception-page-ouest > /dev/null
docker network create inception-page-est > /dev/null
docker run -d --name inception-page-phare --network inception-page-ouest alpine:3.23.8 sleep 300 > /dev/null
ip=$(docker inspect -f '{{(index .NetworkSettings.Networks "inception-page-ouest").IPAddress}}' inception-page-phare)
docker run --rm --network inception-page-est alpine:3.23.8 sh -c "ping -c 1 -W 2 inception-page-phare; echo '-- par l adresse $ip'; ping -c 1 -W 2 $ip | grep packets"
docker rm -f inception-page-phare > /dev/null
docker network rm inception-page-ouest inception-page-est > /dev/null`

const PORTS_CONFIG = `mkdir -p /tmp/quai && cd /tmp/quai
printf 'services:\\n  arriere:\\n    image: alpine:3.23.8\\n    expose:\\n      - "8080"\\n  vitrine:\\n    image: alpine:3.23.8\\n    ports:\\n      - "127.0.0.1:18080:8080"\\n' > compose.yaml
docker compose config`

const PORTS = `docker network create inception-page-quai > /dev/null
docker run -d --name inception-page-vitrine --network inception-page-quai -p 127.0.0.1:18080:8080 alpine:3.23.8 nc -lk -p 8080 -e echo bonjour de vitrine > /dev/null
docker run -d --name inception-page-arriere --network inception-page-quai alpine:3.23.8 nc -lk -p 8080 -e echo bonjour d arriere > /dev/null
docker ps --filter name=inception-page-vitrine --filter name=inception-page-arriere --format '{{.Names}} -> ports: {{.Ports}}' | sort
docker image inspect -f 'ExposedPorts={{json .Config.ExposedPorts}}' alpine:3.23.8
echo '-- depuis la machine, 127.0.0.1:18080'
nc -w 2 127.0.0.1 18080 < /dev/null
echo '-- depuis un conteneur du réseau, arriere:8080'
docker run --rm --network inception-page-quai alpine:3.23.8 nc -w 2 inception-page-arriere 8080 < /dev/null
docker rm -f inception-page-vitrine inception-page-arriere > /dev/null
docker network rm inception-page-quai > /dev/null`

const INTERDITS = `mkdir -p /tmp/interdits && cd /tmp/interdits
printf 'services:\\n  un:\\n    image: alpine:3.23.8\\n    network_mode: host\\n  deux:\\n    image: alpine:3.23.8\\n    links:\\n      - trois\\n  trois:\\n    image: alpine:3.23.8\\n' > compose.yaml
docker compose config
echo "config exit=$?"`

const MODE_HOST = `docker network create inception-page-reseau > /dev/null
for r in inception-page-reseau host; do
\techo "-- --network $r"
\tdocker run --rm --network $r -p 127.0.0.1:18081:8080 alpine:3.23.8 sh -c 'grep nameserver /etc/resolv.conf; ls /sys/class/net | grep -x docker0 || echo "pas de docker0"' 2>&1
done
docker network rm inception-page-reseau > /dev/null`

const DOMAINE = `mkdir -p /tmp/domaine && cd /tmp/domaine && echo "une page jouet" > index.html
python3 -m http.server --bind 127.0.0.1 8003 > /dev/null 2>&1 & s=$!
for i in $(seq 100); do kill -0 $s || break; curl -s -o /dev/null http://127.0.0.1:8003/ && break; sleep 0.1; done
echo "-- avant"; curl -sS http://jouet.test:8003/ 2>&1; echo "exit=$?"
echo "127.0.0.1 jouet.test" >> /etc/hosts
echo "-- après"; getent hosts jouet.test; curl -sS http://jouet.test:8003/
grep -v jouet.test /etc/hosts > /tmp/hosts; cat /tmp/hosts > /etc/hosts
kill $s; wait`

const ADRESSE = `mkdir -p /tmp/adresse && cd /tmp/adresse
python3 -m http.server --bind 127.0.0.1 8001 > /dev/null 2>&1 & a=$!
python3 -m http.server 8002 > /dev/null 2>&1 & b=$!
for i in $(seq 100); do kill -0 $a && kill -0 $b || break; [ "$(ss -Htln '( sport = :8001 or sport = :8002 )' | wc -l)" = 2 ] && break; sleep 0.1; done
ss -Htln '( sport = :8001 or sport = :8002 )' | awk '{print $4}' | sort
kill $a $b; wait`

export const reseauxDocker: DocsPage = {
  projet: 'inception',
  slug: 'reseaux-docker',
  titre: 'Réseaux Docker',
  intro: `Après cette page, tu sauras pourquoi deux conteneurs se trouvent par leur nom sur un réseau créé et pas sur le bridge par défaut, quel serveur DNS leur répond, ce qui sépare deux réseaux, ce que publie \`ports\` et ce que \`expose\` ne publie pas, ce que fait \`network_mode: host\` et pourquoi le sujet l'interdit avec \`links\`, et comment un nom comme \`jouet.test\` devient une adresse.`,
  duree: '25 min avec les tests',
  prerequis: { slug: 'docker-compose', titre: 'docker compose' },
  mans: ['docker network create --help', 'docker network ls --help', 'man 5 hosts'],
  comprendre: [
    { type: 'titre', id: 'reseau', texte: 'Chaque conteneur a son réseau' },
    {
      type: 'texte',
      texte: `Le sujet demande, dans sa liste de la partie obligatoire${N}: «${N}A docker-network that establishes the connection between your containers.${N}» Un conteneur n'a pas seulement ses propres processus (page [Images et conteneurs](/comprendre/inception/images-et-conteneurs))${N}: il a aussi sa propre **pile réseau**, ses interfaces, ses adresses, ses ports. Le banc de ces pages en donne le cas extrême${N}: il tourne avec \`--network none\`, et \`ip -br addr show up\` n'y montre qu'une interface, \`lo\`, en \`127.0.0.1\`. Personne ne peut le joindre, il ne joint personne.`,
    },
    {
      type: 'texte',
      texte: `Pour que des conteneurs se parlent, Docker les branche sur un **réseau**. Le plus courant, le pilote \`bridge\`, est un commutateur virtuel dans la machine qui fait tourner Docker${N}: chaque conteneur branché reçoit une interface \`eth0\` et une adresse privée dans la plage du réseau (\`172.17.0.0/16\` pour le bridge par défaut sur l'hôte de ces mesures). Docker crée trois réseaux à l'installation, \`bridge\`, \`host\` et \`none\`${N}; les autres, c'est toi qui les crées, avec \`docker network create\` ou par compose.`,
    },

    { type: 'titre', id: 'nom', texte: `Un réseau créé${N}: on se trouve par le nom` },
    {
      type: 'texte',
      texte: `Sur l'hôte, un réseau \`inception-page-reseau\`, un conteneur \`inception-page-phare\` qui ne fait que dormir, et un second conteneur, jetable, branché sur le même réseau${N}: il affiche son serveur DNS, puis envoie un \`ping\` au premier **par son nom**. Enfin, \`docker network ls\`, la commande que la fiche fait lancer en soutenance («${N}run the 'docker network ls' command to verify that a network is visible${N}»).`,
    },
    {
      type: 'prediction',
      id: 'reseau-cree',
      terminal: 'VM',
      commande: NOM,
      placeholder: 'Le serveur DNS, la réponse au ping, les réseaux listés',
      sortie: 'nameserver 127.0.0.11\nPING inception-page-phare (172.19.0.2): 56 data bytes\n1 packets transmitted, 1 packets received, 0% packet loss\nbridge bridge\nhost host\ninception-page-reseau bridge\nnone null',
      surligner: ['nameserver 127.0.0.11', 'PING inception-page-phare (172.19.0.2)'],
      explication: `Le nom \`inception-page-phare\` est devenu une adresse, \`172.19.0.2\`. Ce n'est pas le DNS de ta box qui a répondu, mais \`127.0.0.11\`, le serveur DNS intégré de Docker. La page [Networking overview](https://docs.docker.com/engine/network/) de Docker${N}: «${N}Containers that attach to a custom network use Docker's embedded DNS server.${N}» et «${N}The embedded DNS server address is \`127.0.0.11\`.${N}» Il connaît le nom de chaque conteneur du réseau (et, dans compose, le nom de chaque service). \`docker network ls\` montre les trois réseaux de l'installation et le tien, avec son pilote.`,
      verif: null,
      noteVerif: `${HOTE} L'adresse \`172.19.0.2\` dépend des réseaux qui existent déjà sur la machine (ici, un autre réseau occupait \`172.18.0.0/16\`)${N}: sur ta VM, elle peut être différente${N}; le reste de la sortie est identique sur deux lancements. Le conteneur et le réseau sont supprimés par la commande.`,
    },

    { type: 'titre', id: 'defaut', texte: 'Le bridge par défaut ne connaît pas les noms' },
    {
      type: 'texte',
      texte: `Un conteneur lancé sans \`--network\` est branché sur le réseau \`bridge\`, le **bridge par défaut**. Sur l'hôte, \`inception-page-ilot\` y dort${N}; un conteneur jetable, branché lui aussi par défaut, affiche son serveur DNS, essaie \`ilot\` par son nom, puis par l'adresse que \`docker inspect\` donne.`,
    },
    {
      type: 'prediction',
      id: 'bridge-defaut',
      terminal: 'VM',
      commande: DEFAUT,
      placeholder: "Par le nom, puis par l'adresse",
      sortie: "nameserver 192.168.65.7\nping: bad address 'inception-page-ilot'\n-- par l adresse 172.17.0.2\n1 packets transmitted, 1 packets received, 0% packet loss",
      surligner: ["ping: bad address 'inception-page-ilot'", '1 packets received'],
      explication: `Pas de \`127.0.0.11\` ici${N}: le conteneur a reçu une copie du \`/etc/resolv.conf\` de la machine qui fait tourner Docker, et ce serveur-là n'a jamais entendu parler d'\`ilot\`. Par l'adresse, le \`ping\` passe${N}: les deux conteneurs sont bien sur le même commutateur, seul le nom manque. La page [bridge](https://docs.docker.com/engine/network/drivers/bridge/) de Docker${N}: «${N}Containers on the default bridge network can only access each other by IP addresses, unless you use the --link option, which is considered legacy.${N}» Et une adresse est attribuée au branchement${N}: d'une machine à l'autre, d'un démarrage à l'autre, rien ne la garantit. Le nom, lui, ne bouge pas.`,
      verif: null,
      noteVerif: `${HOTE} \`192.168.65.7\` est le serveur DNS de Docker Desktop${N}; sur ta VM, tu verras celui de la VM. L'adresse \`172.17.0.2\` dépend des conteneurs déjà branchés sur le bridge par défaut. Le conteneur est supprimé par la commande.`,
    },
    {
      type: 'texte',
      texte: `\`--link\` et la clé \`links\` de compose sont ce moyen «${N}legacy${N}»${N}: sur le bridge par défaut, \`--link\` ajoute le nom d'un conteneur au \`/etc/hosts\` d'un autre. Le sujet les interdit («${N}Of course, using network: host or --link or links: is forbidden.${N}»), et la fiche les cherche, dans le fichier compose et aussi dans le Makefile et les scripts («${N}There musn't be '--link' in any of them.${N}»). Sur un réseau créé, ils ne sont pas nécessaires pour se trouver, comme le dit la [référence des services](https://docs.docker.com/reference/compose-file/services/) de compose${N}: «${N}Links are not required to enable services to communicate.${N}»`,
    },

    { type: 'titre', id: 'isolement', texte: 'Deux réseaux ne se voient pas' },
    {
      type: 'texte',
      texte: `Sur l'hôte, deux réseaux créés, \`inception-page-ouest\` et \`inception-page-est\`. \`phare\` est branché sur \`ouest\`${N}; un conteneur jetable branché sur \`est\` essaie de le joindre par son nom, puis par son adresse.`,
    },
    {
      type: 'prediction',
      id: 'deux-reseaux',
      terminal: 'VM',
      commande: ISOLE,
      placeholder: "Par le nom, puis par l'adresse, d'un réseau à l'autre",
      sortie: "ping: bad address 'inception-page-phare'\n-- par l adresse 172.19.0.2\n1 packets transmitted, 0 packets received, 100% packet loss",
      surligner: ["bad address 'inception-page-phare'", '100% packet loss'],
      explication: `Deux refus différents. Le nom${N}: le DNS de \`est\` ne connaît que les conteneurs de \`est\`. L'adresse${N}: le paquet part et rien ne revient${N}; Docker ne laisse pas passer le trafic d'un réseau à l'autre. Un réseau est donc aussi une frontière${N}: seuls les conteneurs qui y sont branchés se parlent. Un conteneur peut être branché sur plusieurs réseaux à la fois (\`docker network connect\`)${N}; il voit alors les deux.`,
      verif: null,
      noteVerif: `${HOTE} Adresse variable comme plus haut${N}; le reste est identique sur deux lancements. \`-W 2\` borne l'attente du \`ping\` à 2 s. Conteneur et réseaux supprimés par la commande.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Compose crée de lui-même un réseau \`<projet>_default\` et y branche chaque service (page [docker compose](/comprendre/inception/docker-compose)). Ta pile fonctionnerait donc sans que tu écrives un mot sur le réseau. Le sujet exige pourtant «${N}The network line must be present in your docker-compose.yml file.${N}», et la fiche${N}: «${N}There must be 'network(s)' in it.${N}» Que dois-tu écrire, à quel endroit du fichier, et qu'est-ce que ça change par rapport au réseau par défaut${N}? La [référence des services](https://docs.docker.com/reference/compose-file/services/) décrit la clé \`networks\`. Et combien de réseaux ta pile demande-t-elle${N}: qui doit parler à qui${N}?`,
    },

    { type: 'titre', id: 'ports', texte: 'ports publie, expose documente' },
    {
      type: 'texte',
      texte: `Être branché sur un réseau ne rend un conteneur joignable que par les conteneurs de ce réseau. Pour qu'on l'atteigne depuis l'extérieur, il faut **publier** un port${N}: un port de la machine qui renvoie vers un port du conteneur. Compose a deux clés qui se ressemblent, \`ports\` et \`expose\`. Au banc, deux services jouets${N}: \`arriere\` avec \`expose\`, \`vitrine\` avec \`ports\`, et la forme complète que compose en tire.`,
    },
    {
      type: 'prediction',
      id: 'ports-config',
      terminal: 'bash',
      commande: PORTS_CONFIG,
      placeholder: "Ce que compose garde d'expose et ce qu'il développe de ports",
      sortie: 'name: quai\nservices:\n  arriere:\n    expose:\n      - "8080"\n    image: alpine:3.23.8\n    networks:\n      default: null\n  vitrine:\n    image: alpine:3.23.8\n    networks:\n      default: null\n    ports:\n      - mode: ingress\n        host_ip: 127.0.0.1\n        target: 8080\n        published: "18080"\n        protocol: tcp\nnetworks:\n  default:\n    name: quai_default',
      surligner: ['host_ip: 127.0.0.1', 'published: "18080"', 'target: 8080'],
      explication: `\`ports\` devient une correspondance${N}: \`published\`, le port de la machine, \`target\`, celui du conteneur, et \`host_ip\`, l'adresse de la machine sur laquelle écouter (ici la boucle locale${N}; sans elle, toutes les adresses de la machine). \`expose\` reste une liste de ports, sans côté machine. La [référence](https://docs.docker.com/reference/compose-file/services/) le dit${N}: ces ports «${N}should not be published to the host machine${N}». L'instruction \`EXPOSE\` d'un Dockerfile, de même${N}: «${N}The EXPOSE instruction doesn't actually publish the port. It functions as a type of documentation between the person who builds the image and the person who runs the container, about which ports are intended to be published.${N}» ([référence Dockerfile](https://docs.docker.com/reference/dockerfile/)).`,
      verif: { commande: PORTS_CONFIG, attendu: '(?<![\\s\\S])name: quai\\nservices:\\n  arriere:\\n    expose:\\n      - "8080"\\n    image: alpine:3\\.23\\.8\\n    networks:\\n      default: null\\n  vitrine:\\n    image: alpine:3\\.23\\.8\\n    networks:\\n      default: null\\n    ports:\\n      - mode: ingress\\n        host_ip: 127\\.0\\.0\\.1\\n        target: 8080\\n        published: "18080"\\n        protocol: tcp\\nnetworks:\\n  default:\\n    name: quai_default\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Sur l'hôte, les mêmes jouets lancés pour de vrai, sur un réseau \`inception-page-quai\`${N}: deux serveurs \`nc\` qui répondent une phrase sur leur port 8080, \`vitrine\` publié sur \`127.0.0.1:18080\`, \`arriere\` sans rien. L'image \`alpine\` n'a aucun \`EXPOSE\`. On les appelle depuis la machine, puis depuis un conteneur du réseau.`,
    },
    {
      type: 'prediction',
      id: 'ports-publies',
      terminal: 'VM',
      commande: PORTS,
      placeholder: 'Ce que montre docker ps, et qui répond à qui',
      sortie: 'inception-page-arriere -> ports: \ninception-page-vitrine -> ports: 127.0.0.1:18080->8080/tcp\nExposedPorts=null\n-- depuis la machine, 127.0.0.1:18080\nbonjour de vitrine\n-- depuis un conteneur du réseau, arriere:8080\nbonjour d arriere',
      surligner: ['127.0.0.1:18080->8080/tcp', 'ExposedPorts=null', 'bonjour d arriere'],
      explication: `Seul \`vitrine\` a une flèche dans sa colonne \`ports\` (\`->\`, un port de la machine vers un port du conteneur), et c'est par \`127.0.0.1:18080\`, un port **de la machine**, qu'on l'atteint. \`arriere\` n'expose rien et ne publie rien, et pourtant un conteneur du même réseau joint son port 8080${N}: entre conteneurs d'un même réseau, tout port où un programme écoute est joignable. \`expose\` n'ouvre rien et ne ferme rien.`,
      verif: null,
      noteVerif: `${HOTE} Ici, «${N}la machine${N}» est le Mac, qui joint les ports publiés de Docker Desktop${N}; sur ta VM, c'est la VM. Les serveurs sont interrogés juste après \`docker run -d\`, sans attente${N}: \`nc\` écoute en quelques millisecondes, et la sortie a été identique sur deux lancements. Conteneurs et réseau supprimés par la commande.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Le sujet${N}: «${N}Your NGINX container must be the only entrypoint into your infrastructure via the port 443 only, using the TLSv1.2 or TLSv1.3 protocol.${N}» Combien de lignes \`ports\` ta pile doit-elle contenir, et sur quels services${N}? Les autres services, comment les joint-on, et qui peut les joindre${N}? Le schéma du sujet porte d'autres numéros de port${N}: lesquels sortent de la machine${N}?`,
    },

    { type: 'titre', id: 'host-links', texte: 'Le mode host et links, interdits' },
    {
      type: 'texte',
      texte: `Le sujet écrit «${N}network: host${N}», la fiche aussi («${N}There musn't be 'network: host' in it or 'links:'. Otherwise, the evaluation ends now.${N}»). Dans un fichier compose, la clé s'appelle \`network_mode\`${N}; \`network_mode: host\` est l'équivalent de \`docker run --network host\`. Au banc, un compose jouet qui contient les deux interdits${N}: \`un\` en \`network_mode: host\`, \`deux\` relié à \`trois\` par \`links\`.`,
    },
    {
      type: 'prediction',
      id: 'interdits-config',
      terminal: 'bash',
      commande: INTERDITS,
      placeholder: 'compose accepte-t-il ces lignes',
      sortie: 'name: interdits\nservices:\n  deux:\n    depends_on:\n      trois:\n        condition: service_started\n        restart: true\n        required: true\n    image: alpine:3.23.8\n    links:\n      - trois\n    networks:\n      default: null\n  trois:\n    image: alpine:3.23.8\n    networks:\n      default: null\n  un:\n    image: alpine:3.23.8\n    network_mode: host\nnetworks:\n  default:\n    name: interdits_default\nconfig exit=0',
      surligner: ['network_mode: host', 'config exit=0'],
      explication: `Tout passe, sans un avertissement. \`links\` a même ajouté une dépendance que personne n'a écrite${N}: \`deux\` dépend de \`trois\`. Et \`un\` n'a plus de \`networks\`${N}: il n'est branché sur aucun réseau de compose. Rien, techniquement, ne refuse ces lignes. Qui les refuse, alors${N}?`,
      verif: { commande: INTERDITS, attendu: '(?<![\\s\\S])name: interdits\\nservices:\\n  deux:\\n    depends_on:\\n      trois:\\n        condition: service_started\\n        restart: true\\n        required: true\\n    image: alpine:3\\.23\\.8\\n    links:\\n      - trois\\n    networks:\\n      default: null\\n  trois:\\n    image: alpine:3\\.23\\.8\\n    networks:\\n      default: null\\n  un:\\n    image: alpine:3\\.23\\.8\\n    network_mode: host\\nnetworks:\\n  default:\\n    name: interdits_default\\nconfig exit=0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Ce que \`host\` change, sur l'hôte${N}: le même conteneur jetable, avec un port publié, lancé sur un réseau créé puis en \`--network host\`. Il affiche son serveur DNS et cherche l'interface \`docker0\`, qui n'existe que dans la pile réseau de la machine elle-même.`,
    },
    {
      type: 'prediction',
      id: 'mode-host',
      terminal: 'VM',
      commande: MODE_HOST,
      placeholder: 'Le DNS, docker0 et le port publié dans chaque cas',
      sortie: '-- --network inception-page-reseau\nnameserver 127.0.0.11\npas de docker0\n-- --network host\nWARNING: Published ports are discarded when using host network mode\nnameserver 192.168.65.7\ndocker0',
      surligner: ['WARNING: Published ports are discarded when using host network mode', 'docker0'],
      explication: `En \`host\`, le conteneur n'a plus de pile réseau à lui${N}: il voit les interfaces de la machine, \`docker0\` comprise, il n'a plus le DNS de Docker (donc plus les noms des autres conteneurs), et \`-p\` est ignoré, puisque tout port où il écoute est **déjà** un port de la machine. La page [Host network driver](https://docs.docker.com/engine/network/drivers/host/) de Docker${N}: «${N}that container's network stack isn't isolated from the Docker host (the container shares the host's networking namespace)${N}». Plus d'isolement, plus de noms, plus de contrôle de ce qui sort${N}: c'est ce que le sujet interdit.`,
      verif: null,
      noteVerif: `${HOTE} Sur Docker Desktop, «${N}la machine${N}» de \`host\` est la VM linuxkit qui fait tourner Docker, pas le Mac${N}; sur ta VM, c'est ta VM. \`192.168.65.7\` est le DNS de Docker Desktop. Sortie identique sur deux lancements${N}; réseau supprimé par la commande.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ni \`docker compose config\` ni le démon ne refusent \`network_mode: host\` ou \`links\`${N}: c'est la relecture du correcteur qui arrête la soutenance. Et ton README doit comparer «${N}Docker Network vs Host Network${N}» (chapitre VI). Avec ce que tu as vu ici, qu'écris-tu, en anglais et avec tes mots${N}: qui voit qui, par quel nom, et qu'est-ce qui est joignable de l'extérieur dans chaque cas${N}?`,
    },

    { type: 'titre', id: 'domaine', texte: `Un nom, une adresse${N}: /etc/hosts` },
    {
      type: 'texte',
      texte: `Le sujet${N}: «${N}To make things simpler, you have to configure your domain name so it points to your local IP address. This domain name must be login.42.fr. Again, you have to use your own login.${N}» Avant d'interroger un DNS, un programme lit le fichier \`/etc/hosts\` (\`man 5 hosts\`)${N}: une adresse, puis un ou plusieurs noms. Au banc, avec un nom jouet, \`jouet.test\`, et un serveur jouet, \`python3 -m http.server\`, qui sert une page sur \`127.0.0.1:8003\`${N}: un \`curl\` par le nom, une ligne ajoutée à \`/etc/hosts\`, \`getent hosts\` qui montre ce que le système résout, et le même \`curl\`. La commande retire la ligne et arrête le serveur à la fin.`,
    },
    {
      type: 'prediction',
      id: 'etc-hosts',
      terminal: 'bash',
      commande: DOMAINE,
      placeholder: 'curl avant et après la ligne',
      sortie: '-- avant\ncurl: (6) Could not resolve host: jouet.test\nexit=6\n-- après\n127.0.0.1       jouet.test\nune page jouet',
      surligner: ['Could not resolve host: jouet.test', 'une page jouet'],
      explication: `Avant, \`jouet.test\` n'existe nulle part${N}: \`curl\` échoue avant même de se connecter (code 6). Une ligne de \`/etc/hosts\` suffit, et aucun serveur DNS n'a été consulté (le banc n'a d'ailleurs aucun réseau). Ce fichier n'est lu que par la machine qui le porte${N}: chaque conteneur a le sien, ta VM a le sien, la machine qui fait tourner ta VM a le sien.`,
      verif: { commande: DOMAINE, attendu: '(?<![\\s\\S])-- avant\\ncurl: \\(6\\) Could not resolve host: jouet\\.test\\nexit=6\\n-- après\\n127\\.0\\.0\\.1 +jouet\\.test\\nune page jouet\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Pour ton \`login.42.fr\`${N}: sur quelle machine tourne le navigateur qui ouvrira ton site, en soutenance${N}? C'est le fichier de **cette** machine qu'il lit. Quelle adresse doit-il trouver pour arriver jusqu'au port publié de ta pile${N}? Et la fiche demande «${N}You shouldn't be able to access the site via http://login.42.fr.${N}»${N}: que doit-il se passer, et pourquoi${N}?`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-ta-vm', texte: 'Refaire sur ta VM' },
    {
      type: 'texte',
      texte: `Les expériences de l'hôte se refont telles quelles sur ta VM${N}: chaque conteneur et chaque réseau s'appelle \`inception-page-…\`, chaque commande les supprime. Après coup, \`docker ps -a --filter name=inception-page-\` et \`docker network ls --filter name=inception-page-\` ne doivent rien montrer. Compare tes adresses et ton serveur DNS à ceux de la page${N}: qu'est-ce qui change, qu'est-ce qui ne change pas${N}?`,
    },
    {
      type: 'texte',
      texte: `Une dernière notion, au banc${N}: un programme qui écoute choisit **sur quelle adresse**. Deux serveurs jouets, l'un lié à \`127.0.0.1\` sur le port 8001, l'autre lancé sans \`--bind\` sur le port 8002, puis \`ss -tln\`, qui liste les ports en écoute (attente bornée, serveurs arrêtés à la fin).`,
    },
    {
      type: 'prediction',
      id: 'adresse-ecoute',
      terminal: 'bash',
      commande: ADRESSE,
      placeholder: "L'adresse d'écoute de chaque serveur",
      sortie: '0.0.0.0:8002\n127.0.0.1:8001',
      surligner: ['127.0.0.1:8001', '0.0.0.0:8002'],
      explication: `\`0.0.0.0\` veut dire «${N}toutes les adresses IPv4 de cette pile réseau${N}» (sur une machine où Python choisit IPv6, le même serveur sans \`--bind\` s'affiche \`[::]:8002\`, toutes les adresses aussi), \`127.0.0.1\` seulement la boucle locale. Dans un conteneur, la boucle locale est **la sienne**${N}: un autre conteneur du même réseau arrive par l'adresse de \`eth0\`, pas par \`127.0.0.1\`. Mesuré sur l'hôte avec deux serveurs \`nc\` sur un même réseau, l'un lié à \`127.0.0.1\`, l'autre à toutes les adresses${N}: un voisin n'obtient rien du premier (\`nc\` sort avec le code 1), le second lui répond. Sur quelle adresse écoutent, par défaut, les programmes que tu installes dans tes conteneurs, et qui doit pouvoir les joindre${N}? Lis leur configuration avant de la changer.`,
      verif: { commande: ADRESSE, attendu: '(?<![\\s\\S])0\\.0\\.0\\.0:8002\\n127\\.0\\.0\\.1:8001\\s*(?![\\s\\S])' },
    },
    {
      type: 'etapes',
      etapes: [
        {
          titre: 'Ton réseau, lu par compose',
          texte: `\`docker compose config\` sur ton fichier${N}: combien de réseaux, quels noms complets, et quel service est branché sur lequel${N}? La ligne que le sujet exige y est-elle${N}?`,
        },
        {
          titre: 'Tes ports',
          texte: `\`docker compose ps\`${N}: quels conteneurs ont une flèche \`->\` dans leur colonne \`PORTS\`${N}? Un port sans flèche (\`8080/tcp\`) est seulement exposé. Est-ce exactement ce que dit le sujet${N}?`,
        },
        {
          titre: 'Tes noms',
          texte: `Depuis un de tes conteneurs, comment vérifies-tu que le nom d'un autre service se résout, en quelle adresse, et par quel serveur DNS${N}?`,
        },
        {
          titre: 'Ta relecture',
          texte: `Cherche \`host\`, \`links\` et \`--link\` dans ton fichier compose, ton Makefile et tes scripts. Un \`grep\` ne suffit pas à relire${N}: quelle autre forme d'écriture laisserait passer la même chose${N}?`,
        },
      ],
    },
  ],
  verifie: [
    {
      question: `Deux conteneurs sont lancés sans \`--network\`. L'un peut-il joindre l'autre par son nom${N}?`,
      options: [
        `Oui, Docker résout toujours le nom des conteneurs`,
        `Non${N}: sur le bridge par défaut, seulement par l'adresse`,
        `Non${N}: sur le bridge par défaut, ils ne peuvent pas se joindre du tout`,
      ],
      bonne: 1,
      explication: `«${N}bad address${N}» par le nom, mais le \`ping\` par l'adresse passe. Seul un réseau créé a le DNS de Docker.`,
      revoir: 'defaut',
    },
    {
      question: `Quel serveur DNS un conteneur d'un réseau créé trouve-t-il dans son \`/etc/resolv.conf\`${N}?`,
      options: [`\`127.0.0.11\``, `Celui de la machine`, `\`127.0.0.1\``],
      bonne: 0,
      explication: `\`127.0.0.11\`, le serveur DNS intégré de Docker, qui connaît les noms des conteneurs du réseau et transmet le reste aux serveurs de la machine.`,
      revoir: 'nom',
    },
    {
      question: `Un conteneur est branché seulement sur le réseau \`ouest\`, un autre seulement sur \`est\`. Le second joint-il le premier par son adresse${N}?`,
      options: [
        `Oui, l'adresse suffit toujours`,
        `Non${N}: Docker ne laisse pas passer le trafic d'un réseau à l'autre`,
        `Oui, si le premier publie un port avec \`expose\``,
      ],
      bonne: 1,
      explication: `\`100% packet loss\`. Pour qu'ils se parlent, il faut un réseau commun${N}; \`expose\` ne publie rien.`,
      revoir: 'isolement',
    },
    {
      question: `Une image a \`EXPOSE 8080\`. Le port 8080 du conteneur est-il joignable depuis l'extérieur de la machine${N}?`,
      options: [
        `Oui, c'est le rôle d'\`EXPOSE\``,
        `Oui, mais seulement en TCP`,
        `Non${N}: seul un port publié (\`-p\`, \`ports\`) l'est`,
      ],
      bonne: 2,
      explication: `\`EXPOSE\` et \`expose\` documentent. Seul \`ports\` relie un port de la machine à celui du conteneur.`,
      revoir: 'ports',
    },
    {
      question: `Un fichier compose contient \`network_mode: host\`. Que fait \`docker compose config\`${N}?`,
      options: [
        `Il l'accepte et sort avec le code 0`,
        `Il refuse le fichier, puisque le sujet l'interdit`,
        `Il affiche un avertissement`,
      ],
      bonne: 0,
      explication: `Rien ne refuse techniquement \`network_mode: host\` ni \`links\`${N}: c'est la relecture du correcteur qui arrête la soutenance.`,
      revoir: 'host-links',
    },
  ],
  defi: `Ton correcteur te demande de montrer, depuis ton conteneur NGINX, que le nom de ton conteneur WordPress se résout, et de donner son adresse. Fais-le sans IA. Ensuite, il te demande d'ajouter un deuxième réseau et de montrer qu'un conteneur qui n'y est pas branché ne joint plus les autres${N}: qu'as-tu changé, et comment le prouves-tu${N}?`,
  precedent: { slug: 'docker-compose', titre: 'docker compose' },
  suivant: { slug: 'volumes-et-persistance', titre: 'Volumes et persistance' },
}
