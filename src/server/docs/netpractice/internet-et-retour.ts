// Page « Internet et chemin de retour » : matiere dans docs/ressources/netpractice-carte.md, concept 9, §2.3 (lignes chemin de retour, adresse privee vers Internet, route par defaut sur Internet), §5.A.4, §5.B.1, §5.C, Annexe A (routage-b.sh, RB, etapes 3, 4 et 6).
// Les sorties testees ici sont celles du banc (Ubuntu 22.04, iproute2 5.15, bc 1.07.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier), une seule machine (le namespace du conteneur), interfaces dummy creees dans la commande meme, stderr ramene par `2>&1`.
// Le banc tourne sans SYS_ADMIN : `ip netns` y echoue. L'aller et le retour entre trois machines sont en `verif: null` ; leurs sorties sont celles de la carte (Annexe A, routage-b.sh, lance par l'auteur de la carte avec SYS_ADMIN), etiquetees comme telles. Ce qui tient dans une machine (route de retour presente, absente ou trop etroite ; adresse privee sans route) est verifie.
// Les regles du noeud Internet de l'interface (prive non route, pas de default, pas de NAT) sont lues dans son code, jamais executees : la page dit « d'apres l'interface ».
// Anti-corrige (carte 5.C) : reseaux jouets RFC 1918 et RFC 5737 ; aucune table d'une topologie entiere, aucune recette « ajoute une route sur chaque machine… » : la page pose la question du retour saut par saut et ne donne jamais la ligne qui manque dans un exercice.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const B = `ip link add b0 type dummy && ip link set b0 up && ip addr add 172.16.2.20/24 dev b0`

const B_SANS = `${B}
ip -4 route
ip route get 192.168.1.10 2>&1; echo "exit $?"`

const RB_ALLER = `ip -n A route add default via 192.168.1.1
ip -n A route get 172.16.2.20 | head -1
ip -n R route get 172.16.2.20 | head -1
ip -n B route get 192.168.1.10 2>&1
p A 172.16.2.20`

const B_DEFAULT = `${B}
ip route add default via 172.16.2.1
ip route get 192.168.1.10 | head -1`

const RB_RETOUR = `ip -n B route add default via 172.16.2.1
p A 172.16.2.20
p B 192.168.1.10
ip -n B route del default
ip -n B route add 192.168.1.0/24 via 172.16.2.1
p A 172.16.2.20`

const B_PRECISE = `${B}
ip route add 192.168.1.0/24 via 172.16.2.1
ip -4 route
ip route get 192.168.1.10 | head -1
ip route get 10.0.0.1 2>&1; echo "exit $?"`

const INTERNET = `ip link add w0 type dummy && ip link set w0 up && ip addr add 203.0.113.2/30 dev w0
ip route add 198.51.100.0/24 via 203.0.113.1
ip route get 198.51.100.7 | head -1
ip route get 192.168.1.10 2>&1; echo "exit $?"
ip route add 10.0.0.0/8 via 203.0.113.1 2>&1; echo "exit $?"`

const EX_BC25 = `echo '10 - 10 % 128; 200 - 200 % 128' | bc`

const EX_ETROIT = `${B}
ip route add 192.168.1.0/25 via 172.16.2.1
ip route get 192.168.1.10 2>&1 | head -1
ip route get 192.168.1.200 2>&1; echo "exit $?"`

const EX_BORD = `ip link add w0 type dummy && ip link set w0 up && ip addr add 203.0.113.2/30 dev w0
ip link add i0 type dummy && ip link set i0 up && ip addr add 10.0.0.1/30 dev i0
ip route add default via 203.0.113.1
ip route get 10.0.0.2 | head -1
ip route get 192.168.5.20 | head -1`

export const internetEtRetour: DocsPage = {
  projet: 'netpractice',
  slug: 'internet-et-retour',
  titre: 'Internet et chemin de retour',
  intro: `Après cette page, tu sauras pourquoi un paquet qui arrive ne suffit pas, ce que veut dire «${N}No reverse way${N}» (message de l'interface), comment vérifier qu'une machine sait répondre, et ce que le nœud Internet de NetPractice refuse de transporter${N}: les adresses privées, et une route \`default\` chez lui.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'passerelle-et-routage', titre: 'Passerelle et table de routage' },
  mans: ['man 8 ip-route', 'man 1 bc'],
  comprendre: [
    { type: 'titre', id: 'aller-retour', texte: `Communiquer${N}: un aller et un retour` },
    {
      type: 'texte',
      texte: `Un objectif NetPractice a la forme «${N}host <A> needs to communicate with host <B>${N}». Communiquer, c'est **deux** trajets${N}: le paquet de \`A\` doit arriver à \`B\`, et la réponse de \`B\` doit revenir à \`A\`. Les logs ont une ligne de départ par sens, \`Forward way\` et \`Reverse way\` (voir la [Vue d'ensemble](/comprendre/netpractice/vue-ensemble)), et, d'après l'interface, l'objectif ne passe à OK que si les deux aboutissent. Quand l'aller arrive mais que la réponse se perd, l'interface le dit${N}: «${N}KO - No reverse way, try again...${N}» (message de l'interface).`,
    },
    {
      type: 'texte',
      texte: `Pourquoi le retour pourrait-il échouer, si l'aller passe${N}? Parce que le retour n'est pas l'aller «${N}à l'envers${N}». La [page précédente](/comprendre/netpractice/passerelle-et-routage) l'a dit${N}: chaque machine ne décide que du saut suivant, avec **sa** table. À l'aller, la destination est \`B\`${N}; au retour, c'est \`A\`. Une autre destination, donc d'autres lignes à consulter, sur chaque machine que la réponse traverse. Personne ne garde la trace du chemin suivi à l'aller.`,
    },
    {
      type: 'texte',
      texte: `Reprends le réseau jouet des pages précédentes${N}: \`A\` en \`192.168.1.10/24\`, un routeur \`R\` en \`192.168.1.1/24\` et \`172.16.2.1/24\`, \`B\` en \`172.16.2.20/24\`. \`B\` n'a aucune route écrite à la main. Que contient sa table, et que répond son noyau quand il doit envoyer quelque chose à \`A\`${N}? Une seule machine${N}: le banc peut la montrer.`,
    },
    {
      type: 'prediction',
      id: 'b-sans-retour',
      terminal: 'bash',
      commande: B_SANS,
      placeholder: 'Une ligne de table, puis une réponse',
      sortie: '172.16.2.0/24 dev b0 proto kernel scope link src 172.16.2.20 \nRTNETLINK answers: Network is unreachable\nexit 2',
      surligner: ['Network is unreachable'],
      explication: `\`B\` ne connaît que son réseau. \`192.168.1.10\` n'y est pas, et aucune ligne ne la couvre${N}: \`B\` ne saurait pas où envoyer une réponse à \`A\`. C'est exactement le refus vu à la page précédente, mais **dans l'autre sens**.`,
      verif: { commande: B_SANS, attendu: '(?<![\\s\\S])172\\.16\\.2\\.0/24 dev b0 proto kernel scope link src 172\\.16\\.2\\.20\\s*\\nRTNETLINK answers: Network is unreachable\\nexit 2\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Maintenant les trois machines ensemble. On donne à \`A\` sa passerelle (\`default\` via \`192.168.1.1\`), rien à \`B\`. On demande à chaque machine ce qu'elle ferait, puis \`A\` envoie un ping à \`B\`. Prédis les quatre lignes${N}: qui trouve son chemin, et le ping revient-il${N}?`,
    },
    {
      type: 'prediction',
      id: 'rb-aller-seul',
      terminal: 'bash',
      commande: RB_ALLER,
      placeholder: 'Trois décisions, puis un ping',
      sortie: '172.16.2.20 via 192.168.1.1 dev a0 src 192.168.1.10 uid 0 \n172.16.2.20 dev r2 src 172.16.2.1 uid 0 \nRTNETLINK answers: Network is unreachable\nping A -> 172.16.2.20 : exit 1 : 0 received',
      surligner: ['via 192.168.1.1', 'dev r2', 'Network is unreachable', '0 received'],
      explication: `\`A\` confie le paquet à \`R\`${N}; \`R\` est voisin direct de \`B\` par \`r2\`${N}: l'aller est complet. Mais \`B\`, pour répondre à \`192.168.1.10\`, n'a aucune ligne${N}: **0 reçu**. Le code \`exit 1\` dit «${N}envoyé, mais rien n'est revenu${N}», pas «${N}impossible d'envoyer${N}» (\`exit 2\`). Chaque test de l'aller était juste${N}: c'est le retour qui manque. Dans NetPractice, c'est la situation de «${N}No reverse way${N}».`,
      verif: null,
      noteVerif: `Banc sans SYS_ADMIN${N}: trois machines demandent trois namespaces (\`ip netns\`), que le banc refuse. Sorties de la carte (Annexe A, \`routage-b.sh\`, étape 3, lancé par l'auteur de la carte avec \`--cap-add SYS_ADMIN\`, trois passages identiques)${N}; la fonction \`p\` est celle de la page Switch et routeur (un ping, puis le code de sortie et le nombre de réponses).`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Un aller qui arrive ne prouve rien. Quand un objectif reste en KO, ne t'arrête pas au premier sens qui marche${N}: refais le trajet de la réponse, depuis \`B\`, machine par machine, avec la même question qu'à l'aller${N}: «${N}pour aller vers \`A\`, quelle ligne de **ma** table s'applique${N}?${N}»`,
    },

    { type: 'titre', id: 'route-retour', texte: 'Une ligne qui couvre A' },
    {
      type: 'texte',
      texte: `Ce qui manque à \`B\`, c'est une ligne dont la destination contient \`192.168.1.10\`, vers un next hop qu'elle joint directement. Dans ce réseau jouet, le seul voisin de \`B\` qui mène ailleurs est \`R\`, côté \`172.16.2.1\`. Avec une ligne \`default\` vers lui, que répond le noyau de \`B\` pour \`A\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'b-default',
      terminal: 'bash',
      commande: B_DEFAULT,
      placeholder: 'Une décision',
      sortie: '192.168.1.10 via 172.16.2.1 dev b0 src 172.16.2.20 uid 0',
      surligner: ['via 172.16.2.1'],
      explication: `\`B\` confie maintenant la réponse à \`R\`. Et \`R\`, a-t-il besoin d'une ligne pour \`A\`${N}? Non ici${N}: \`192.168.1.0/24\` est un de ses réseaux connectés (page Switch et routeur). Sur un trajet plus long, chaque routeur du retour se pose la même question, et la réponse n'est pas toujours «${N}connecté${N}».`,
      verif: { commande: B_DEFAULT, attendu: '(?<![\\s\\S])192\\.168\\.1\\.10 via 172\\.16\\.2\\.1 dev b0 src 172\\.16\\.2\\.20 uid 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Les trois machines à nouveau. \`B\` reçoit sa ligne \`default\`${N}; ping de \`A\` vers \`B\`, puis de \`B\` vers \`A\`. Ensuite on remplace le \`default\` de \`B\` par une ligne plus précise, \`192.168.1.0/24\` via \`172.16.2.1\`, et \`A\` refait son ping. Combien de réponses à chaque fois${N}?`,
    },
    {
      type: 'prediction',
      id: 'rb-retour',
      terminal: 'bash',
      commande: RB_RETOUR,
      placeholder: 'Trois pings',
      sortie: 'ping A -> 172.16.2.20 : exit 0 : 1 received\nping B -> 192.168.1.10 : exit 0 : 1 received\nping A -> 172.16.2.20 : exit 0 : 1 received',
      surligner: ['1 received'],
      explication: `Avec la ligne de retour, le ping revient, dans les deux sens. Et la ligne précise suffit autant que \`default\`${N}: ce qui compte, c'est que la destination de la ligne **contienne** l'adresse de \`A\`. Rien n'a changé sur \`A\` ni sur \`R\` entre le premier ping de l'étape précédente (0 reçu) et celui-ci (1 reçu).`,
      verif: null,
      noteVerif: `Banc sans SYS_ADMIN${N}: trois namespaces. Sorties de la carte (Annexe A, \`routage-b.sh\`, étapes 4 et 6, avec \`--cap-add SYS_ADMIN\`)${N}; l'étape 5 de la carte (relais coupé sur \`R\`) se place entre les deux et n'est pas reprise ici, la carte rallume le relais avant l'étape 6.`,
    },
    {
      type: 'texte',
      texte: `\`default\` et ligne précise ne couvrent pas les mêmes destinations. Avec seulement \`192.168.1.0/24\` via \`172.16.2.1\`, que répond \`B\` pour \`A\`, et pour une machine \`10.0.0.1\` qui serait ailleurs${N}?`,
    },
    {
      type: 'prediction',
      id: 'b-precise',
      terminal: 'bash',
      commande: B_PRECISE,
      placeholder: 'La table, puis deux réponses',
      sortie: '172.16.2.0/24 dev b0 proto kernel scope link src 172.16.2.20 \n192.168.1.0/24 via 172.16.2.1 dev b0 \n192.168.1.10 via 172.16.2.1 dev b0 src 172.16.2.20 uid 0 \nRTNETLINK answers: Network is unreachable\nexit 2',
      surligner: ['192.168.1.0/24 via 172.16.2.1', 'Network is unreachable'],
      explication: `La ligne précise couvre \`A\`, et seulement le réseau de \`A\`${N}: \`10.0.0.1\` reste injoignable. Une ligne de retour se juge donc sur une question${N}: quelles adresses d'origine doivent pouvoir recevoir une réponse, et ta ligne les contient-elle toutes${N}? Le calcul de bloc de la [page sur le réseau et le broadcast](/comprendre/netpractice/reseau-broadcast-hotes) y répond.`,
      verif: { commande: B_PRECISE, attendu: '(?<![\\s\\S])172\\.16\\.2\\.0/24 dev b0 proto kernel scope link src 172\\.16\\.2\\.20\\s*\\n192\\.168\\.1\\.0/24 via 172\\.16\\.2\\.1 dev b0\\s*\\n192\\.168\\.1\\.10 via 172\\.16\\.2\\.1 dev b0 src 172\\.16\\.2\\.20 uid 0\\s*\\nRTNETLINK answers: Network is unreachable\\nexit 2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'internet', texte: `Internet ne transporte pas les adresses privées` },
    {
      type: 'texte',
      texte: `Certains niveaux ont un nœud **Internet**${N}: une machine qui représente tout ce qui est au-delà de ton réseau. La [page sur les adresses privées](/comprendre/netpractice/plages-privees-reservees) l'a annoncé${N}: les plages de la RFC 1918 ne sont pas routées sur Internet${N}; «${N}routing information about private networks shall not be propagated on inter-enterprise links${N}» (RFC 1918, §3). Une machine jouette côté Internet, en \`203.0.113.2/30\`, connaît un réseau public, \`198.51.100.0/24\`. Que répond-elle pour \`198.51.100.7\`, puis pour \`192.168.1.10\`${N}? Et Linux accepte-t-il qu'on lui écrive une route vers \`10.0.0.0/8\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'internet-prive',
      terminal: 'bash',
      commande: INTERNET,
      placeholder: 'Deux décisions, puis un essai',
      sortie: '198.51.100.7 via 203.0.113.1 dev w0 src 203.0.113.2 uid 0 \nRTNETLINK answers: Network is unreachable\nexit 2\nexit 0',
      surligner: ['Network is unreachable', 'exit 0'],
      explication: `Sans ligne qui la couvre, \`192.168.1.10\` est injoignable, comme n'importe quelle adresse. Mais Linux **accepte** la route vers \`10.0.0.0/8\` (exit 0)${N}: le noyau ne fait aucune différence entre privé et public. Le refus vient d'ailleurs${N}: dans le vrai Internet, des opérateurs qui n'annoncent pas ces plages${N}; dans NetPractice, d'une règle de l'interface (lue, pas testée)${N}: une destination privée sur le nœud Internet donne «${N}private subnets not routed over internet${N}» (message de l'interface).`,
      verif: { commande: INTERNET, attendu: '(?<![\\s\\S])198\\.51\\.100\\.7 via 203\\.0\\.113\\.1 dev w0 src 203\\.0\\.113\\.2 uid 0\\s*\\nRTNETLINK answers: Network is unreachable\\nexit 2\\nexit 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Chez toi, ta machine a pourtant une adresse privée et joint Internet. C'est grâce à la **traduction d'adresses** (NAT) de ta box${N}: elle remplace l'adresse privée par la sienne, publique, à la sortie, et fait l'inverse au retour. D'après l'interface (lu dans son code, déduit de l'absence de toute traduction)${N}: **NetPractice ne simule pas de NAT**. Une machine qu'on doit joindre à travers Internet, ou qui doit recevoir une réponse venue d'Internet, a donc besoin d'une adresse que le nœud Internet accepte de router (déduit).`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le retour existe aussi côté Internet. Une réponse qui revient d'Internet arrive d'abord sur le routeur qui le touche${N}: lui doit savoir vers où renvoyer chaque réseau interne qui attend une réponse. S'il n'en est pas voisin direct, sa table seule le dit (déduit). Un exercice plus bas montre ce que fait un tel routeur quand il ne le sait pas.`,
    },

    { type: 'titre', id: 'pas-de-default', texte: `Pas de default sur Internet` },
    {
      type: 'texte',
      texte: `Une machine de ton réseau peut tout envoyer vers Internet avec une ligne \`default\`${N}: «${N}tout ce que je ne connais pas, là-bas${N}». Le nœud Internet, lui, **est** «${N}là-bas${N}»${N}: il n'a pas de sortie par défaut. D'après l'interface (lu, **pas testé**), une ligne \`default\` (ou \`0.0.0.0/0\`) sur le nœud Internet donne «${N}invalid default route on internet${N}» (message de l'interface). Internet a besoin d'une ligne **précise** vers chaque réseau qu'il doit joindre (déduit), et cette destination ne peut pas être une plage privée (section précédente).`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Trois statuts sur cette page. Les tables de \`B\`, de la machine côté Internet et du routeur de bord sont **testées** dans le banc. Les pings entre trois machines viennent de la carte, **testés** par son auteur avec une capacité de plus. Les règles du nœud Internet (privé non routé, pas de \`default\`, pas de NAT) et le message «${N}No reverse way${N}» sont **lus** dans le code de l'interface, jamais exécutés.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ex-etroit', texte: 'Une ligne de retour trop étroite' },
    {
      type: 'texte',
      texte: `\`B\` (\`172.16.2.20/24\`) a pour seule ligne \`192.168.1.0/25\` via \`172.16.2.1\`. Deux machines attendent une réponse${N}: \`192.168.1.10\` et \`192.168.1.200\`. Leurs adresses sont-elles dans le bloc de la ligne${N}? À la main d'abord (\`/25\`${N}: blocs de 128), puis le début de bloc de chacune avec \`bc\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-bc25',
      terminal: 'bash',
      commande: EX_BC25,
      placeholder: 'Deux débuts de bloc',
      sortie: '0\n128',
      surligner: ['128'],
      explication: `\`.10\` est dans le bloc 0 à 127, celui de la ligne. \`.200\` est dans le bloc 128 à 255${N}: hors de la ligne.`,
      verif: { commande: EX_BC25, attendu: '(?<![\\s\\S])0\\n128\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'ex-etroit-route',
      terminal: 'bash',
      commande: EX_ETROIT,
      placeholder: 'Deux réponses du noyau',
      sortie: '192.168.1.10 via 172.16.2.1 dev b0 src 172.16.2.20 uid 0 \nRTNETLINK answers: Network is unreachable\nexit 2',
      surligner: ['Network is unreachable'],
      explication: `\`B\` sait répondre à \`.10\`, pas à \`.200\`. Si les deux sont dans le même réseau derrière \`R\`, un objectif vers l'une passe et l'autre reste en KO, avec un aller identique. Questions sans banc${N}: quel masque, dans la ligne de \`B\`, couvrirait les deux${N}? Et si \`.200\` était dans un **autre** réseau que \`.10\`, qu'est-ce que \`B\` devrait savoir de plus${N}?`,
      verif: { commande: EX_ETROIT, attendu: '(?<![\\s\\S])192\\.168\\.1\\.10 via 172\\.16\\.2\\.1 dev b0 src 172\\.16\\.2\\.20 uid 0\\s*\\nRTNETLINK answers: Network is unreachable\\nexit 2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ex-bord', texte: 'Le routeur de bord' },
    {
      type: 'texte',
      texte: `Un routeur jouet touche Internet par \`203.0.113.2/30\` et, de l'autre côté, un lien \`10.0.0.1/30\` vers un second routeur en \`10.0.0.2\`, derrière lequel se trouve un réseau interne \`192.168.5.0/24\`. Il a une seule ligne${N}: \`default\` via \`203.0.113.1\`, vers Internet. Une réponse doit revenir à \`192.168.5.20\`. Par où le routeur l'envoie-t-il${N}? Prédis aussi la décision pour \`10.0.0.2\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-bord-route',
      terminal: 'bash',
      commande: EX_BORD,
      placeholder: 'Deux décisions',
      sortie: '10.0.0.2 dev i0 src 10.0.0.1 uid 0 \n192.168.5.20 via 203.0.113.1 dev w0 src 203.0.113.2 uid 0',
      surligner: ['via 203.0.113.1 dev w0'],
      explication: `\`10.0.0.2\` est voisin direct par \`i0\`. Mais \`192.168.5.20\` n'est dans aucun réseau connecté${N}: seule \`default\` correspond, et la réponse repart **vers Internet**, du mauvais côté. Le noyau ne refuse rien${N}: une table qui a une réponse pour tout peut quand même avoir la mauvaise. Questions sans banc${N}: de quelle information ce routeur manque-t-il${N}? Si une ligne vers ce réseau interne était écrite **après** \`default\`, Linux la prendrait-il pour \`192.168.5.20\`${N}? Et l'interface, d'après sa règle (première ligne qui correspond, page précédente)${N}?`,
      verif: { commande: EX_BORD, attendu: '(?<![\\s\\S])10\\.0\\.0\\.2 dev i0 src 10\\.0\\.0\\.1 uid 0\\s*\\n192\\.168\\.5\\.20 via 203\\.0\\.113\\.1 dev w0 src 203\\.0\\.113\\.2 uid 0\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `\`A\` joint \`B\` à l'aller, mais la réponse ne revient pas. Quel message de l'interface décrit ce cas${N}?`,
      options: [`«${N}destination does not match any route${N}» sur A`, `«${N}KO - No reverse way, try again...${N}»`, `«${N}packet not for me${N}»`],
      bonne: 1,
      explication: `L'aller est complet${N}; c'est le trajet de la réponse, de \`B\` vers \`A\`, qui échoue.`,
      revoir: 'aller-retour',
    },
    {
      question: `\`A\` a sa passerelle, \`R\` est voisin de \`B\`, \`B\` n'a aucune route écrite à la main. Le ping de \`A\` vers \`B\`${N}?`,
      options: [`Revient${N}: l'aller est juste`, `Ne part pas${N}: A refuse d'envoyer`, `Ne revient pas${N}: B ne sait pas où envoyer la réponse`],
      bonne: 2,
      explication: `Sorties de la carte${N}: 0 reçu, \`exit 1\`. Le paquet est parti et arrivé${N}; la réponse n'a pas de chemin.`,
      revoir: 'aller-retour',
    },
    {
      question: `\`B\` a pour seule ligne \`192.168.1.0/24\` via \`172.16.2.1\`. Peut-elle répondre à \`10.0.0.1\`${N}?`,
      options: [`Oui${N}: une ligne de retour suffit pour tout`, `Non${N}: la ligne ne couvre que \`192.168.1.0/24\``, `Oui, si \`R\` connaît \`10.0.0.1\``],
      bonne: 1,
      explication: `\`B\` décide seule, avec sa table${N}: «${N}Network is unreachable${N}» avant même d'envoyer.`,
      revoir: 'route-retour',
    },
    {
      question: `D'après l'interface, le nœud Internet peut-il avoir une ligne \`default\`${N}?`,
      options: [`Non${N}: «${N}invalid default route on internet${N}»`, `Oui${N}: comme toute machine`, `Oui, si elle est écrite en dernier`],
      bonne: 0,
      explication: `Règle lue dans le code de l'interface, pas testée. Internet a besoin de lignes précises.`,
      revoir: 'pas-de-default',
    },
    {
      question: `Dans NetPractice, une machine en \`192.168.1.10\` peut-elle être la destination d'un paquet qui traverse le nœud Internet${N}?`,
      options: [`Oui${N}: sa box fait la traduction d'adresses`, `Non${N}: les plages privées ne sont pas routées sur Internet, et l'interface ne simule pas de NAT`, `Oui, si le masque est \`/16\``],
      bonne: 1,
      explication: `D'après l'interface (lu)${N}: «${N}private subnets not routed over internet${N}», et aucune traduction d'adresse dans son code.`,
      revoir: 'internet',
    },
  ],
  defi: `Défi chrono${N}: en deux minutes, avec \`bc\` seulement. Réseau jouet${N}: \`A\` en \`10.10.1.10/24\` avec \`default => 10.10.1.1\`${N}; un routeur en \`10.10.1.1/24\` et \`10.10.2.1/26\`${N}; \`B\` en \`10.10.2.50/26\` avec une seule ligne, \`10.10.1.128/25 => 10.10.2.1\`. L'aller passe-t-il${N}? Le retour${N}? Pour chaque machine traversée par la réponse, dis quelle ligne s'applique, ou qu'aucune ne s'applique, sans écrire la correction. Question du correcteur${N}: «${N}Pourquoi le retour ne passe-t-il pas automatiquement par le même chemin que l'aller${N}?${N}» Réponds à voix haute, en une phrase, sans lire la page.`,
  precedent: { slug: 'passerelle-et-routage', titre: 'Passerelle et table de routage' },
  suivant: { slug: 'lire-un-niveau', titre: `Méthode${N}: lire un niveau` },
}
