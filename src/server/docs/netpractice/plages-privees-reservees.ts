// Page « Adresses privees et reservees » : matiere dans docs/ressources/netpractice-carte.md, concept 5, §2.3 (lignes plages privees, is_private, adresse privee vers Internet, 127.0.0.0/8, premier octet > 223), §5.C, Annexe A (sorties `plages`, `1918 explicitement`, `route locale sans capacite`).
// Les sorties sont celles du banc (Ubuntu 22.04, bc 1.07.1, ipcalc 0.5 (paquet 0.42-2), iproute2 5.15, Python 3.10.12) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier), sans toucher au reseau de l'hote (`--network none`).
// Anti-corrige (carte 5.C) : adresses jouets seulement ; 172.16.0.0/12 calcule a la main d'abord, puis `bc`, puis `ipcalc` en controle ; aucun script qui classe un enonce.
// Les refus de l'interface (127, > 223, plages privees vers Internet) sont lus dans son code, pas testes : la page dit « d'apres l'interface ».
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const BC_172 = `echo 'obase=2; 16; 31; 32' | bc`

const BC_BLOC = `echo '256 - 240; 31 - 31 % 16; 32 - 32 % 16' | bc`

const IPCALC_12 = `ipcalc -n 172.16.0.0/12 | grep -E '^(Netmask|Network|Broadcast|Hosts)'
ipcalc -n 172.32.0.1/12 | grep -E '^(Network|Hosts)'`

const LOOPBACK = `ip -4 -br addr show lo
ip route get 127.42.42.42 | head -1
ip route get 127.200.1.1 | head -1
ip route show table local | grep -E '^local 127'`

const BC_223 = `echo 'obase=2; 127; 191; 223; 224; 239; 240' | bc`

const CLASSES = `for a in 172.16.0.1 223.1.1.1 224.0.0.1 239.255.255.250 240.0.0.1; do printf '%s ' $a; ipcalc -n $a | grep -o 'Class.*'; done`

const IS_PRIVATE = `python3 -c 'import ipaddress as ip
r = [ip.ip_network(s) for s in ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")]
for a in ("172.31.0.1", "172.32.0.1", "127.0.0.1", "169.254.1.1", "203.0.113.9", "100.64.0.1"):
    x = ip.ip_address(a)
    print(a, "is_private=" + str(x.is_private), "RFC1918=" + str(any(x in n for n in r)))'`

const EX_BC = `echo '15 - 15 % 16; 20 - 20 % 16; 33 - 33 % 16' | bc`

const EX_CLASSER = `for a in 172.20.5.5 172.33.1.1 192.168.200.1 192.169.0.1 127.0.0.2 230.1.1.1 10.255.0.9; do printf '%s ' $a; ipcalc -n $a | grep -o 'Class.*'; done`

const EX_LOCAL = `ip route get 127.255.255.254 | head -1
ip route get 126.255.255.254 2>&1 | head -1
ip route get 128.0.0.1 2>&1 | head -1`

export const plagesPriveesReservees: DocsPage = {
  projet: 'netpractice',
  slug: 'plages-privees-reservees',
  titre: 'Adresses privées et réservées',
  intro: `Après cette page, tu sauras reconnaître les trois plages privées de la RFC 1918 (et dire **à la main** où s'arrête \`172.16.0.0/12\`), pourquoi \`127.42.42.42\` est aussi «${N}la machine elle-même${N}» que \`127.0.0.1\`, ce que sont les adresses au-delà de 223, et pourquoi \`is_private\` de Python ne répond pas à la question «${N}est-ce une adresse privée RFC 1918${N}?${N}».`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'reseau-broadcast-hotes', titre: "Réseau, broadcast et nombre d'hôtes" },
  mans: ['man 1 ipcalc', 'man 8 ip-route'],
  comprendre: [
    { type: 'titre', id: 'trois-plages', texte: 'Trois plages privées' },
    {
      type: 'texte',
      texte: `Le sujet ne parle pas des plages privées${N}; l'interface, si. Toutes les adresses IPv4 ne se valent pas${N}: certaines sont réservées à un usage précis, et une machine ne peut pas les porter n'importe où. Les plus courantes sont les adresses **privées**, définies par la [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918) (§3)${N}: «${N}The Internet Assigned Numbers Authority (IANA) has reserved the following three blocks of the IP address space for private internets${N}»${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `\`10.0.0.0/8\``, texte: `De \`10.0.0.0\` à \`10.255.255.255\`. Le masque s'arrête pile après le premier octet${N}: tout ce qui commence par 10 est privé.` },
        { titre: `\`172.16.0.0/12\``, texte: `De \`172.16.0.0\` à \`172.31.255.255\`. Le masque s'arrête **au milieu** du deuxième octet${N}: c'est la plage où l'on se trompe, détaillée plus bas.` },
        { titre: `\`192.168.0.0/16\``, texte: `De \`192.168.0.0\` à \`192.168.255.255\`. Le masque s'arrête après le deuxième octet${N}: tout ce qui commence par \`192.168\` est privé, et \`192.169.0.1\` ne l'est pas.` },
      ],
    },
    {
      type: 'texte',
      texte: `«${N}Privée${N}» veut dire deux choses. D'abord, n'importe qui peut s'en servir dans un réseau interne, sans rien demander à personne${N}: deux entreprises peuvent toutes deux utiliser \`10.0.0.0/8\` chez elles. Ensuite, et c'est la contrepartie, ces adresses **ne sont pas routées sur Internet**. La RFC 1918 le dit ainsi${N}: «${N}routing information about private networks shall not be propagated on inter-enterprise links${N}». Une machine en \`10.1.1.5\` ne peut donc pas être jointe depuis Internet sans rien d'autre. D'après l'interface (règle lue, pas testée), le nœud Internet refuse lui aussi de router vers une destination dans l'une de ces trois plages, avec le message de l'interface «${N}private subnets not routed over internet${N}». Le chemin vers Internet et le retour ont leur [propre page](/comprendre/netpractice/internet-et-retour).`,
    },

    { type: 'titre', id: 'slash-12', texte: `172.16.0.0/12${N}: jusqu'à 172.31.255.255` },
    {
      type: 'texte',
      texte: `L'erreur classique est de lire \`172.16.0.0/12\` comme «${N}tout ce qui commence par \`172.16\`${N}». C'est \`/16\` qui dirait ça. Avec \`/12\`, le masque s'arrête quatre bits plus tôt, dans le deuxième octet${N}: la plage est seize fois plus grande. Fais le calcul sur papier, avec la méthode des blocs de la [page précédente](/comprendre/netpractice/reseau-broadcast-hotes)${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le masque', texte: `12 = 8 + 4${N}: un octet à 255, puis un octet à quatre 1, soit 256 − 2⁴ = 240. Le masque est \`255.240.0.0\`.` },
        { titre: 'La taille du bloc', texte: `Dans le deuxième octet, les blocs font 256 − 240 = 16${N}: 0 à 15, 16 à 31, 32 à 47…` },
        { titre: 'Le bloc de 16', texte: `16 % 16 = 0${N}: le bloc commence à 16 et finit à 16 + 16 − 1 = 31. Les deux derniers octets sont entièrement «${N}machine${N}»${N}: 0 au début, 255 à la fin.` },
        { titre: 'La plage', texte: `De \`172.16.0.0\` à \`172.31.255.255\`. \`172.20.5.5\` et \`172.31.0.1\` sont privées${N}; \`172.15.0.1\` et \`172.32.0.1\` ne le sont pas.` },
      ],
    },
    {
      type: 'texte',
      texte: `En binaire, les quatre premiers bits du deuxième octet sont la partie réseau. Écris 16, 31 et 32 sur 8 bits, puis vérifie avec \`bc\`. Lesquels ont les quatre mêmes premiers bits${N}?`,
    },
    {
      type: 'prediction',
      id: 'bc-172',
      terminal: 'bash',
      commande: BC_172,
      placeholder: 'Trois nombres en binaire',
      sortie: '10000\n11111\n100000',
      surligner: ['10000', '11111', '100000'],
      explication: `\`bc\` n'écrit pas les 0 de tête${N}: complète à 8 bits. 16 = \`0001 0000\`, 31 = \`0001 1111\`, 32 = \`0010 0000\`. 16 et 31 partagent \`0001\`${N}: même réseau. 32 commence par \`0010\`${N}: autre réseau. Entre les deux, les quatre bits de droite passent de \`0000\` à \`1111\`, d'où les seize valeurs 16 à 31.`,
      verif: { commande: BC_172, attendu: '(?<![\\s\\S])10000\\n11111\\n100000\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Avec les blocs, une ligne de \`bc\` suffit. Prédis la taille du bloc, puis le début du bloc de \`172.31\` et celui de \`172.32\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-bloc',
      terminal: 'bash',
      commande: BC_BLOC,
      placeholder: 'Trois nombres',
      sortie: '16\n16\n32',
      surligner: ['16', '32'],
      explication: `\`172.31\` tombe dans le bloc qui commence à 16, celui de \`172.16.0.0/12\`${N}: privée. \`172.32\` tombe dans le bloc suivant, qui commence à 32${N}: \`172.32.0.0/12\`, une plage publique. Cette ligne marche en soutenance, où \`bc\` est permis.`,
      verif: { commande: BC_BLOC, attendu: '(?<![\\s\\S])16\\n16\\n32\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `\`ipcalc\` est **interdit en soutenance**${N}: «${N}The use of a simple calculator such as bc is tolerated, but it will be the limit.${N}» Il sert ici à **contrôler**, chez toi, une plage déjà trouvée à la main.`,
    },
    {
      type: 'texte',
      texte: `\`ipcalc\` indique en fin de ligne si un réseau est privé. Que dira-t-il de \`172.16.0.0/12\`, et de \`172.32.0.1/12\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'ipcalc-12',
      terminal: 'bash',
      commande: IPCALC_12,
      placeholder: 'Masque, réseau, broadcast, puis le voisin',
      sortie: 'Netmask:   255.240.0.0 = 12     11111111.1111 0000.00000000.00000000\nNetwork:   172.16.0.0/12        10101100.0001 0000.00000000.00000000\nBroadcast: 172.31.255.255       10101100.0001 1111.11111111.11111111\nHosts/Net: 1048574               Class B, Private Internet\nNetwork:   172.32.0.0/12        10101100.0010 0000.00000000.00000000\nHosts/Net: 1048574               Class B',
      surligner: ['172.31.255.255', 'Private Internet', '0010'],
      explication: `Le broadcast de \`172.16.0.0/12\` est \`172.31.255.255\`${N}: la dernière adresse de la plage. La colonne binaire montre l'espace après \`0001\`, au 12ᵉ bit. Pour \`172.32.0.0/12\`, les bits de réseau deviennent \`0010\` et la mention «${N}Private Internet${N}» disparaît. 2²⁰ − 2 = 1${N}048${N}574 machines${N}: la plage est grande, mais ses limites tiennent en un octet.`,
      verif: { commande: IPCALC_12, attendu: '(?<![\\s\\S])Netmask:\\s+255\\.240\\.0\\.0 = 12\\s+11111111\\.1111 0000\\.00000000\\.00000000\\nNetwork:\\s+172\\.16\\.0\\.0/12\\s+10101100\\.0001 0000\\.00000000\\.00000000\\nBroadcast:\\s+172\\.31\\.255\\.255\\s+10101100\\.0001 1111\\.11111111\\.11111111\\nHosts/Net:\\s+1048574\\s+Class B, Private Internet\\nNetwork:\\s+172\\.32\\.0\\.0/12\\s+10101100\\.0010 0000\\.00000000\\.00000000\\nHosts/Net:\\s+1048574\\s+Class B\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'loopback', texte: `127.0.0.0/8${N}: la boucle locale, en entier` },
    {
      type: 'texte',
      texte: `\`127.0.0.1\` désigne «${N}cette machine-ci${N}»${N}: un paquet envoyé à cette adresse ne quitte jamais la machine, il repasse par l'interface de boucle \`lo\`. Ce n'est pas seulement \`127.0.0.1\`${N}: c'est **tout** \`127.0.0.0/8\`, plus de seize millions d'adresses. La [RFC 1122](https://www.rfc-editor.org/rfc/rfc1122) (§3.2.1.3) le dit sans détour${N}: «${N}Internal host loopback address. Addresses of this form MUST NOT appear outside a host.${N}»`,
    },
    {
      type: 'texte',
      texte: `Dans le banc, \`lo\` ne porte qu'une adresse, \`127.0.0.1/8\`. Que va répondre Linux pour \`127.42.42.42\` et \`127.200.1.1\`, que personne n'a configurées${N}? Et quelle route de la table \`local\` l'explique${N}?`,
    },
    {
      type: 'prediction',
      id: 'loopback-linux',
      terminal: 'bash',
      commande: LOOPBACK,
      placeholder: 'Adresse de lo, deux réponses, deux routes',
      sortie: 'lo               UNKNOWN        127.0.0.1/8 \nlocal 127.42.42.42 dev lo src 127.0.0.1 uid 0 \nlocal 127.200.1.1 dev lo src 127.0.0.1 uid 0 \nlocal 127.0.0.0/8 dev lo proto kernel scope host src 127.0.0.1 \nlocal 127.0.0.1 dev lo proto kernel scope host src 127.0.0.1 ',
      surligner: ['local 127.42.42.42 dev lo', 'local 127.0.0.0/8'],
      explication: `Les deux adresses sont \`local\`, livrées à la machine elle-même par \`lo\`. La raison est la route \`local 127.0.0.0/8 dev lo\`${N}: le noyau la crée avec l'adresse \`127.0.0.1/8\`, et elle couvre les 2²⁴ adresses de la plage. Il n'y a rien à configurer${N}: toute adresse qui commence par 127 reste dans la machine.`,
      verif: { commande: LOOPBACK, attendu: '(?<![\\s\\S])lo\\s+\\S+\\s+127\\.0\\.0\\.1/8\\s*\\nlocal 127\\.42\\.42\\.42 dev lo src 127\\.0\\.0\\.1 uid 0\\s*\\nlocal 127\\.200\\.1\\.1 dev lo src 127\\.0\\.0\\.1 uid 0\\s*\\nlocal 127\\.0\\.0\\.0/8 dev lo proto kernel scope host src 127\\.0\\.0\\.1\\s*\\nlocal 127\\.0\\.0\\.1 dev lo proto kernel scope host src 127\\.0\\.0\\.1\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Conséquence pour NetPractice${N}: une adresse en 127 ne peut pas désigner une machine **sur un lien**, puisqu'elle désigne toujours la machine elle-même. D'après l'interface (règle lue, pas testée), une adresse dont le premier octet vaut 127 est refusée sur une interface, avec le message de l'interface «${N}loopback address detected on outside interface${N}». \`127.0.0.2\` ne vaut pas mieux que \`127.0.0.1\`${N}: c'est le premier octet qui compte.`,
    },

    { type: 'titre', id: 'au-dela-223', texte: `Au-delà de 223${N}: multicast et réservé` },
    {
      type: 'texte',
      texte: `Avant le CIDR, les adresses étaient rangées en **classes**, d'après les premiers bits du premier octet. Les masques par classe ont disparu avec le CIDR (RFC 1519, remplacée par la [RFC 4632](https://www.rfc-editor.org/rfc/rfc4632)), mais le vocabulaire est resté (\`ipcalc\` écrit encore «${N}Class B${N}»), et deux classes gardent un sens${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Classes A, B, C (0 à 223)', texte: `Premier octet \`0xxxxxxx\` (0 à 127), \`10xxxxxx\` (128 à 191), \`110xxxxx\` (192 à 223)${N}: des adresses de machines, hormis les plages spéciales de cette page.` },
        { titre: 'Classe D (224 à 239)', texte: `\`1110xxxx\`${N}: le **multicast**, une adresse qui désigne un groupe de machines abonnées, pas une machine.` },
        { titre: 'Classe E (240 à 255)', texte: `\`1111xxxx\`${N}: **réservé**, jamais attribué à une machine ([RFC 6890](https://www.rfc-editor.org/rfc/rfc6890), le registre des adresses spéciales).` },
      ],
    },
    {
      type: 'texte',
      texte: `La frontière tient en un bit. Écris 223, 224 et 240 sur 8 bits avec les poids 128, 64, 32, 16, puis vérifie. Où passe-t-on de \`110\` à \`1110\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'bc-223',
      terminal: 'bash',
      commande: BC_223,
      placeholder: 'Six octets en binaire',
      sortie: '1111111\n10111111\n11011111\n11100000\n11101111\n11110000',
      surligner: ['11011111', '11100000', '11110000'],
      explication: `127 = \`01111111\` (le 0 de tête manque), le plus grand premier octet qui commence par 0. 191 = \`10111111\`, 223 = \`11011111\`${N}: la fin de chaque classe, tous les bits suivants à 1. 224 = \`11100000\` ouvre le multicast, 239 = \`11101111\` le ferme, 240 = \`11110000\` ouvre le réservé. «${N}Premier octet > 223${N}» et «${N}les trois premiers bits valent 111${N}» disent la même chose.`,
      verif: { commande: BC_223, attendu: '(?<![\\s\\S])1111111\\n10111111\\n11011111\\n11100000\\n11101111\\n11110000\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `\`ipcalc\` nomme la classe de chaque adresse. Prédis les cinq mentions${N}:`,
    },
    {
      type: 'prediction',
      id: 'ipcalc-classes',
      terminal: 'bash',
      commande: CLASSES,
      placeholder: 'Cinq classes',
      sortie: '172.16.0.1 Class B, Private Internet\n223.1.1.1 Class C\n224.0.0.1 Class D, Multicast\n239.255.255.250 Class D, Multicast\n240.0.0.1 Class E',
      surligner: ['Class D, Multicast', 'Class E'],
      explication: `\`223.1.1.1\` est encore une adresse ordinaire, \`224.0.0.1\` n'en est plus une. D'après l'interface (règle lue, pas testée), une adresse dont le premier octet dépasse 223 est refusée sur une interface${N}: ni groupe, ni réservé ne désigne une machine sur un lien.`,
      verif: { commande: CLASSES, attendu: '(?<![\\s\\S])172\\.16\\.0\\.1 Class B, Private Internet\\n223\\.1\\.1\\.1 Class C\\n224\\.0\\.0\\.1 Class D, Multicast\\n239\\.255\\.255\\.250 Class D, Multicast\\n240\\.0\\.0\\.1 Class E\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'autres-plages', texte: "D'autres plages à reconnaître" },
    {
      type: 'texte',
      texte: `Le registre de la RFC 6890 en liste d'autres, à reconnaître si tu les croises${N}: \`0.0.0.0/8\` («${N}cette machine${N}» avant d'avoir une adresse), \`169.254.0.0/16\` (link-local, l'adresse qu'une machine se donne seule faute de configuration${N}; \`ipcalc\` écrit «${N}APIPA${N}»), \`100.64.0.0/10\` (partagée, réservée aux opérateurs), et les trois plages de documentation de la [RFC 5737](https://www.rfc-editor.org/rfc/rfc5737), \`192.0.2.0/24\`, \`198.51.100.0/24\` et \`203.0.113.0/24\`, d'où viennent les jouets de ces pages. D'après l'interface, parmi ces plages spéciales, seuls 127, le premier octet > 223 et les trois plages privées vers Internet sont bloqués (règle lue, pas testée).`,
    },

    { type: 'titre', id: 'is-private', texte: `is_private ne veut pas dire «${N}RFC 1918${N}»` },
    {
      type: 'texte',
      texte: `Pour vérifier une classification chez toi, le module Python \`ipaddress\` a une propriété \`is_private\`. Le nom est trompeur${N}: elle s'appuie sur le registre de la RFC 6890, avec ses propres exceptions, et pas sur la seule RFC 1918. Pour tester «${N}privée RFC 1918${N}», il faut comparer l'adresse aux trois blocs. Pour chaque adresse, prédis les deux réponses, puis lance${N}:`,
    },
    {
      type: 'prediction',
      id: 'is-private-py',
      terminal: 'bash',
      commande: IS_PRIVATE,
      placeholder: 'Six lignes, deux colonnes',
      sortie: '172.31.0.1 is_private=True RFC1918=True\n172.32.0.1 is_private=False RFC1918=False\n127.0.0.1 is_private=True RFC1918=False\n169.254.1.1 is_private=True RFC1918=False\n203.0.113.9 is_private=True RFC1918=False\n100.64.0.1 is_private=False RFC1918=False',
      surligner: ['127.0.0.1 is_private=True RFC1918=False', '203.0.113.9 is_private=True RFC1918=False'],
      explication: `Les deux colonnes s'accordent sur \`172.31.0.1\` et \`172.32.0.1\`. Elles divergent sur la boucle locale, le link-local et la documentation${N}: \`is_private\` vaut \`True\` pour des adresses qui ne sont pas dans la RFC 1918. Et \`100.64.0.1\`, partagée, n'est ni l'un ni l'autre. Quand la question est «${N}cette adresse est-elle routée sur Internet${N}?${N}», c'est la colonne \`RFC1918\` qui répond pour les trois plages privées, pas \`is_private\`.`,
      verif: { commande: IS_PRIVATE, attendu: '(?<![\\s\\S])172\\.31\\.0\\.1 is_private=True RFC1918=True\\n172\\.32\\.0\\.1 is_private=False RFC1918=False\\n127\\.0\\.0\\.1 is_private=True RFC1918=False\\n169\\.254\\.1\\.1 is_private=True RFC1918=False\\n203\\.0\\.113\\.9 is_private=True RFC1918=False\\n100\\.64\\.0\\.1 is_private=False RFC1918=False\\s*(?![\\s\\S])' },
    },
  ],
  essaie: [
    { type: 'titre', id: 'ex-bornes', texte: 'Dedans ou dehors' },
    {
      type: 'texte',
      texte: `Sur papier, dis si \`172.15.0.1\`, \`172.20.0.1\` et \`172.33.0.1\` sont dans \`172.16.0.0/12\`${N}: cherche le début du bloc de 16 qui contient le deuxième octet. Puis vérifie avec \`bc\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-bc',
      terminal: 'bash',
      commande: EX_BC,
      placeholder: 'Trois débuts de bloc',
      sortie: '0\n16\n32',
      surligner: ['16'],
      explication: `Seul 20 tombe dans le bloc qui commence à 16${N}: \`172.20.0.1\` est privée. 15 est dans le bloc 0 à 15, 33 dans le bloc 32 à 47${N}: \`172.15.0.1\` et \`172.33.0.1\` sont publiques, bien qu'elles commencent par 172.`,
      verif: { commande: EX_BC, attendu: '(?<![\\s\\S])0\\n16\\n32\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ex-classer', texte: 'Classer sept adresses' },
    {
      type: 'texte',
      texte: `Sans rien lancer, range chacune dans «${N}privée RFC 1918${N}», «${N}boucle locale${N}», «${N}multicast ou réservé${N}» ou «${N}ni l'un ni l'autre${N}»${N}: \`172.20.5.5\`, \`172.33.1.1\`, \`192.168.200.1\`, \`192.169.0.1\`, \`127.0.0.2\`, \`230.1.1.1\`, \`10.255.0.9\`. Écris ta réponse, puis contrôle chez toi${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-classer-ipcalc',
      terminal: 'bash',
      commande: EX_CLASSER,
      placeholder: 'Sept mentions',
      sortie: '172.20.5.5 Class B, Private Internet\n172.33.1.1 Class B\n192.168.200.1 Class C, Private Internet\n192.169.0.1 Class C\n127.0.0.2 Class A, Loopback\n230.1.1.1 Class D, Multicast\n10.255.0.9 Class A, Private Internet',
      surligner: ['Private Internet', 'Loopback', 'Multicast'],
      explication: `Trois privées (\`172.20\` est entre 16 et 31, \`192.168\`, \`10\`), une boucle locale (127), un multicast (230 est entre 224 et 239), et deux adresses ordinaires${N}: \`172.33.1.1\` (33 > 31) et \`192.169.0.1\` (pas \`192.168\`). Les deux pièges sont des voisines immédiates d'une plage privée.`,
      verif: { commande: EX_CLASSER, attendu: '(?<![\\s\\S])172\\.20\\.5\\.5 Class B, Private Internet\\n172\\.33\\.1\\.1 Class B\\n192\\.168\\.200\\.1 Class C, Private Internet\\n192\\.169\\.0\\.1 Class C\\n127\\.0\\.0\\.2 Class A, Loopback\\n230\\.1\\.1\\.1 Class D, Multicast\\n10\\.255\\.0\\.9 Class A, Private Internet\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ex-local', texte: 'Les bords de 127.0.0.0/8' },
    {
      type: 'texte',
      texte: `Dans le banc, sans aucune route vers l'extérieur (\`--network none\`), que répond \`ip route get\` pour \`127.255.255.254\`, la dernière adresse de machine de \`127.0.0.0/8\`, et pour ses deux voisines hors de la plage${N}?`,
    },
    {
      type: 'prediction',
      id: 'ex-local-ip',
      terminal: 'bash',
      commande: EX_LOCAL,
      placeholder: 'Une réponse local, deux erreurs',
      sortie: 'local 127.255.255.254 dev lo src 127.0.0.1 uid 0 \nRTNETLINK answers: Network is unreachable\nRTNETLINK answers: Network is unreachable',
      surligner: ['local 127.255.255.254', 'Network is unreachable'],
      explication: `\`127.255.255.254\` est locale, comme \`127.0.0.1\`${N}: la route \`local 127.0.0.0/8\` couvre la plage jusqu'au bout. \`126.255.255.254\` et \`128.0.0.1\` sont des adresses ordinaires${N}; sans route vers l'extérieur, le noyau ne sait pas où les envoyer. Sur ton poste, avec une route par défaut, il proposerait ta passerelle.`,
      verif: { commande: EX_LOCAL, attendu: '(?<![\\s\\S])local 127\\.255\\.255\\.254 dev lo src 127\\.0\\.0\\.1 uid 0\\s*\\nRTNETLINK answers: Network is unreachable\\nRTNETLINK answers: Network is unreachable\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Entraîne-toi en écrivant dix adresses au hasard, dont quelques voisines des bornes (\`172.15\`, \`172.32\`, \`192.167\`, \`223\`, \`224\`), et en les classant de tête avant de contrôler. La [RFC 6890](https://www.rfc-editor.org/rfc/rfc6890) liste toutes les plages spéciales${N}; retiens surtout les trois privées, 127 et la frontière de 223.`,
    },
  ],
  verifie: [
    {
      question: `\`172.31.0.1\` est-elle une adresse privée RFC 1918${N}?`,
      options: [
        `Non${N}: seule \`172.16.x.x\` est privée`,
        `Oui${N}: \`172.16.0.0/12\` va jusqu'à \`172.31.255.255\``,
        `Non${N}: seules \`10.0.0.0/8\` et \`192.168.0.0/16\` sont privées`,
      ],
      bonne: 1,
      explication: `\`/12\`${N}: blocs de 16 sur le deuxième octet, de 16 à 31. 31 est dedans.`,
      revoir: 'slash-12',
    },
    {
      question: `\`192.169.1.1\` est-elle privée${N}?`,
      options: [`Oui${N}: elle commence par 192`, `Non${N}: \`192.168.0.0/16\` s'arrête à \`192.168.255.255\``, `Oui${N}: tout \`192.0.0.0/8\` est privé`],
      bonne: 1,
      explication: `\`/16\`${N}: les deux premiers octets doivent valoir exactement \`192.168\`. \`ipcalc\` écrit «${N}Class C${N}», sans «${N}Private Internet${N}».`,
      revoir: 'trois-plages',
    },
    {
      question: `D'après l'interface, peut-on mettre \`127.0.0.2\` sur l'interface d'une machine NetPractice${N}?`,
      options: [
        `Oui${N}: seule \`127.0.0.1\` est la boucle locale`,
        `Non${N}: tout \`127.0.0.0/8\` est la boucle locale, et l'interface refuse le premier octet 127`,
        `Oui, si le masque est \`/8\``,
      ],
      bonne: 1,
      explication: `Linux traite toute la plage comme locale (\`local 127.0.0.0/8 dev lo\`). D'après l'interface (lu, pas testé), le message est «${N}loopback address detected on outside interface${N}».`,
      revoir: 'loopback',
    },
    {
      question: `Une machine en \`10.1.1.5\` peut-elle être jointe depuis Internet sans rien d'autre${N}?`,
      options: [
        `Oui${N}: toute adresse IPv4 est joignable`,
        `Oui, si son masque est \`/8\``,
        `Non${N}: les adresses RFC 1918 ne sont pas routées sur Internet`,
      ],
      bonne: 2,
      explication: `«${N}routing information about private networks shall not be propagated on inter-enterprise links${N}» (RFC 1918).`,
      revoir: 'trois-plages',
    },
    {
      question: `Pourquoi \`224.0.0.1\` ne peut-elle pas aller sur une interface${N}?`,
      options: [
        `Son premier octet dépasse 223${N}: c'est une adresse multicast, qui désigne un groupe`,
        `C'est une adresse privée RFC 1918`,
        `C'est l'adresse de broadcast de \`224.0.0.0/24\``,
      ],
      bonne: 0,
      explication: `224 = \`11100000\`${N}: classe D, multicast (224 à 239). 240 à 255 est réservé.`,
      revoir: 'au-dela-223',
    },
    {
      question: `En Python, \`ipaddress.ip_address('203.0.113.9').is_private\` vaut \`True\`. Qu'en conclure${N}?`,
      options: [
        `Qu'elle est dans une des trois plages RFC 1918`,
        `Rien sur la RFC 1918${N}: \`is_private\` s'appuie sur le registre RFC 6890, avec ses propres exceptions${N}; \`203.0.113.0/24\` y est une plage de documentation`,
        `Que Python se trompe`,
      ],
      bonne: 1,
      explication: `Pour tester «${N}RFC 1918${N}», compare l'adresse aux trois blocs (\`in\`)${N}; \`is_private\` répond à une autre question.`,
      revoir: 'is-private',
    },
  ],
  defi: `Défi chrono${N}: en une minute, de tête, classe \`172.30.9.9\`, \`172.48.0.1\`, \`192.168.0.255\`, \`127.10.0.1\`, \`239.1.2.3\` et \`198.51.100.7\` (privée RFC 1918, boucle locale, multicast ou réservé, autre). Puis contrôle avec \`bc\` le bloc de 16 des deux adresses en 172. Question du correcteur${N}: «${N}Pourquoi \`172.32.0.1\` n'est-elle pas une adresse privée${N}?${N}» Réponds à voix haute, en une phrase, sans lire la page.`,
  precedent: { slug: 'reseau-broadcast-hotes', titre: "Réseau, broadcast et nombre d'hôtes" },
  suivant: { slug: 'decouper-en-sous-reseaux', titre: 'Découper en sous-réseaux' },
}
