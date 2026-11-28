// Page « Passerelle et table de routage » : matiere dans docs/ressources/netpractice-carte.md, concept 8, §2.3 (lignes passerelle hors du reseau, passerelle du routeur, pas de route, ordre des routes, destination avec bits d'hote), §5.A.5, §5.C, Annexe A (routage-a.sh, RA).
// Les sorties sont celles du banc (Ubuntu 22.04, iproute2 5.15, bc 1.07.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier), une seule machine (le namespace du conteneur), interfaces dummy creees dans la commande meme, stderr ramene par `2>&1`.
// La regle « premiere route qui correspond » de l'interface est lue dans son code, jamais executee : la page la dit « d'apres l'interface », comme une difference de regle et non comme une regle des routeurs ; rien n'est dit du nombre de routes dans les niveaux (carte 5.A.5).
// Anti-corrige (carte 5.C) : reseaux jouets RFC 1918 et RFC 5737 ; une seule table jouette, d'une seule machine ; aucune table d'une topologie entiere, aucune recette « pour chaque machine… ».
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const A = `ip link add d0 type dummy && ip link set d0 up && ip addr add 192.168.50.10/24 dev d0`

const SANS_ROUTE = `${A}
ip -4 route
ip route get 192.168.50.77 | head -1
ip route get 203.0.113.5 2>&1; echo "exit $?"`

const BC_DEFAULT = `echo '2^32' | bc`

const DEFAULT = `${A}
ip route add default via 192.168.50.1
ip -4 route
ip route get 203.0.113.5 | head -1
ip route get 192.168.50.77 | head -1`

const HORS = `${A}
ip route add default via 10.9.9.9 2>&1; echo "exit $?"
ip -4 route | wc -l`

const COTE = `ip link add a0 type dummy && ip link set a0 up && ip addr add 192.168.1.10/24 dev a0
ip route add default via 172.16.2.1 2>&1; echo "exit $?"
ip route add default via 192.168.1.1 2>&1; echo "exit $?"
ip route get 172.16.2.20 | head -1`

const ORDRE_1 = `${A}
ip route add default via 192.168.50.1
ip route add 198.51.100.0/24 via 192.168.50.254
ip route add 198.51.100.128/25 via 192.168.50.253
for d in 198.51.100.200 198.51.100.7 203.0.113.5; do ip route get $d | head -1; done`

const ORDRE_2 = `${A}
ip route add 198.51.100.128/25 via 192.168.50.253
ip route add 198.51.100.0/24 via 192.168.50.254
ip route add default via 192.168.50.1
ip -4 route
for d in 198.51.100.200 198.51.100.7 203.0.113.5; do ip route get $d | head -1; done`

const EX_GUICHET = `ip link add e0 type dummy && ip link set e0 up && ip addr add 192.168.60.10/24 dev e0
ip route add default via 192.168.60.1
ip route add 10.20.0.0/16 via 192.168.60.2
ip route add 10.20.30.0/24 via 192.168.60.3
for d in 10.20.30.40 10.20.99.1 10.99.0.1; do ip route get $d | head -1; done`

const EX_BC30 = `echo '10 - 10 % 4; 10 - 10 % 4 + 4 - 1' | bc`

const EX_SLASH30 = `ip link add d0 type dummy && ip link set d0 up && ip addr add 192.168.50.10/30 dev d0
ip -4 route
ip route add default via 192.168.50.1 2>&1; echo "exit $?"
ip route add default via 192.168.50.9 2>&1; echo "exit $?"`

const EX_BITS = `${A}
ip route add 198.51.100.77/24 via 192.168.50.254 2>&1; echo "exit $?"
ip route add 198.51.100.0/24 via 192.168.50.254 2>&1; echo "exit $?"`

export const passerelleEtRoutage: DocsPage = {
  projet: 'netpractice',
  slug: 'passerelle-et-routage',
  titre: 'Passerelle et table de routage',
  intro: `Après cette page, tu sauras lire une ligne \`destination => next hop\`, dire ce que veut dire \`default\`, pourquoi une passerelle doit être «${N}à côté${N}» de la machine, et quelle ligne d'une table s'applique à une destination${N}: chez Linux, et d'après l'interface de NetPractice, qui ne suit pas la même règle.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'switch-et-routeur', titre: 'Switch et routeur' },
  mans: ['man 8 ip-route', 'man 1 bc'],
  comprendre: [
    { type: 'titre', id: 'table', texte: `Ce qui n'est pas à côté${N}: la table de routage` },
    {
      type: 'texte',
      texte: `La [page précédente](/comprendre/netpractice/switch-et-routeur) s'est arrêtée sur un refus${N}: une machine qui n'a que son adresse ne joint que son propre réseau. Le sujet nomme la pièce qui manque${N}: «${N}concepts such as the subnet mask and the default gateway${N}». Pour tout ce qui n'est pas dans ses réseaux, une machine consulte sa **table de routage**${N}: une liste de lignes «${N}pour aller vers telle destination, confie le paquet à telle machine${N}». Dans l'interface de NetPractice, chaque ligne s'écrit \`destination => next hop\`${N}; le **next hop** (saut suivant), c'est la **passerelle** (gateway). Sous Linux, la même ligne s'écrit \`ip route add <destination> via <next hop>\`.`,
    },
    {
      type: 'texte',
      texte: `Point de départ${N}: une machine jouette \`A\` en \`192.168.50.10/24\`, aucune route écrite à la main. Que contient sa table, et que répond le noyau pour un voisin puis pour \`203.0.113.5\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'sans-route',
      terminal: 'bash',
      commande: SANS_ROUTE,
      placeholder: 'Une ligne de table, puis deux réponses',
      sortie: '192.168.50.0/24 dev d0 proto kernel scope link src 192.168.50.10 \n192.168.50.77 dev d0 src 192.168.50.10 uid 0 \nRTNETLINK answers: Network is unreachable\nexit 2',
      surligner: ['proto kernel scope link', 'Network is unreachable'],
      explication: `Une seule ligne, créée par le noyau avec l'adresse (\`proto kernel\`)${N}: le réseau connecté, sans \`via\`, puisque ses machines sont joignables directement. \`192.168.50.77\` y tombe${N}: envoi direct. \`203.0.113.5\` ne tombe dans aucune ligne${N}: refus. L'interface dit la même chose avec ses mots${N}: «${N}destination does not match any route${N}» (message de l'interface).`,
      verif: { commande: SANS_ROUTE, attendu: '(?<![\\s\\S])192\\.168\\.50\\.0/24 dev d0 proto kernel scope link src 192\\.168\\.50\\.10\\s*\\n192\\.168\\.50\\.77 dev d0 src 192\\.168\\.50\\.10 uid 0\\s*\\nRTNETLINK answers: Network is unreachable\\nexit 2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'default', texte: `default${N}: toutes les destinations` },
    {
      type: 'texte',
      texte: `La destination la plus large s'écrit \`default\`, et vaut \`0.0.0.0/0\`${N}: un masque de **zéro** bit. Aucun bit à comparer, donc aucune destination ne peut être «${N}en dehors${N}». Combien d'adresses ce bloc contient-il${N}? Avec la formule des pages précédentes, \`2^(32-0)\`, à la main puis avec \`bc\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-default',
      terminal: 'bash',
      commande: BC_DEFAULT,
      placeholder: 'Un nombre',
      sortie: '4294967296',
      surligner: ['4294967296'],
      explication: `2³² = 4${N}294${N}967${N}296${N}: **toutes** les adresses IPv4. Une route \`default\` correspond donc à n'importe quelle destination, \`203.0.113.9\` comme \`10.1.2.3\`.`,
      verif: { commande: BC_DEFAULT, attendu: '(?<![\\s\\S])4294967296\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `On donne à \`A\` une route \`default\` vers \`192.168.50.1\`, une machine jouette de son réseau (un routeur, par exemple). Que devient la table, et que répond maintenant le noyau pour \`203.0.113.5\` et pour le voisin \`192.168.50.77\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'avec-default',
      terminal: 'bash',
      commande: DEFAULT,
      placeholder: 'Deux lignes de table, puis deux décisions',
      sortie: 'default via 192.168.50.1 dev d0 \n192.168.50.0/24 dev d0 proto kernel scope link src 192.168.50.10 \n203.0.113.5 via 192.168.50.1 dev d0 src 192.168.50.10 uid 0 \n192.168.50.77 dev d0 src 192.168.50.10 uid 0',
      surligner: ['via 192.168.50.1'],
      explication: `\`203.0.113.5\` part maintenant **via** \`192.168.50.1\`${N}: \`A\` envoie le paquet à la passerelle, à charge pour elle de le faire avancer. Le voisin \`192.168.50.77\`, lui, part toujours en direct, sans \`via\`${N}: la ligne du réseau connecté est plus précise que \`default\` (la raison exacte est plus bas, à «${N}Quelle ligne gagne${N}»).`,
      verif: { commande: DEFAULT, attendu: '(?<![\\s\\S])default via 192\\.168\\.50\\.1 dev d0\\s*\\n192\\.168\\.50\\.0/24 dev d0 proto kernel scope link src 192\\.168\\.50\\.10\\s*\\n203\\.0\\.113\\.5 via 192\\.168\\.50\\.1 dev d0 src 192\\.168\\.50\\.10 uid 0\\s*\\n192\\.168\\.50\\.77 dev d0 src 192\\.168\\.50\\.10 uid 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Chaque machine ne décide que **du saut suivant**. \`A\` ne sait pas où est \`203.0.113.5\`${N}; elle sait seulement à qui le confier. La passerelle, à son tour, consulte **sa** table. Un routeur est une machine comme une autre${N}: ses réseaux connectés, plus les routes qu'on lui donne. Et la réponse doit faire le chemin inverse${N}: c'est la [page suivante](/comprendre/netpractice/internet-et-retour).`,
    },

    { type: 'titre', id: 'joignable', texte: 'Une passerelle à côté de la machine' },
    {
      type: 'texte',
      texte: `Pour confier un paquet à sa passerelle, la machine doit pouvoir la joindre **directement**, sans passerelle${N}: sinon il faudrait une passerelle pour joindre la passerelle. Le next hop doit donc être dans un **réseau connecté** de la machine. On essaie de donner à \`A\` la passerelle \`10.9.9.9\`. Que répond Linux, et combien de lignes reste-t-il dans la table${N}?`,
    },
    {
      type: 'prediction',
      id: 'hors-reseau',
      terminal: 'bash',
      commande: HORS,
      placeholder: 'Un message, un code, un nombre de lignes',
      sortie: 'Error: Nexthop has invalid gateway.\nexit 2\n1',
      surligner: ['Nexthop has invalid gateway'],
      explication: `Refus dès l'écriture${N}: \`10.9.9.9\` n'est pas dans \`192.168.50.0/24\`, le seul réseau de \`A\`. La table garde sa ligne unique. D'après l'interface (lu, pas testé), une passerelle qu'aucune interface de la machine ne peut joindre donne le message «${N}route match but no interface for gateway${N}».`,
      verif: { commande: HORS, attendu: '(?<![\\s\\S])Error: Nexthop has invalid gateway\\.\\nexit 2\\n1\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Un routeur a **deux** adresses (une par réseau, page précédente). Laquelle donner comme passerelle${N}? Reprends le routeur jouet entre \`192.168.1.0/24\` (son adresse \`192.168.1.1\`) et \`172.16.2.0/24\` (son adresse \`172.16.2.1\`). Une machine \`192.168.1.10/24\` essaie l'une, puis l'autre${N}:`,
    },
    {
      type: 'prediction',
      id: 'cote-machine',
      terminal: 'bash',
      commande: COTE,
      placeholder: 'Deux essais, puis une décision',
      sortie: 'Error: Nexthop has invalid gateway.\nexit 2\nexit 0\n172.16.2.20 via 192.168.1.1 dev a0 src 192.168.1.10 uid 0',
      surligner: ['exit 0', 'via 192.168.1.1'],
      explication: `\`172.16.2.1\` est bien une adresse du routeur, mais pas dans le réseau de la machine${N}: refusée. \`192.168.1.1\`, l'interface du routeur **du côté de la machine**, est acceptée. D'après l'interface (déduit de la carte, pas testé), \`172.16.2.1\` donnerait le même message qu'au-dessus («${N}route match but no interface for gateway${N}»)${N}; «${N}packet not for me${N}» apparaît quand la passerelle est bien dans le réseau de la machine, mais que le paquet arrive sur une interface dont l'adresse n'est pas celle-là.`,
      verif: { commande: COTE, attendu: '(?<![\\s\\S])Error: Nexthop has invalid gateway\\.\\nexit 2\\nexit 0\\n172\\.16\\.2\\.20 via 192\\.168\\.1\\.1 dev a0 src 192\\.168\\.1\\.10 uid 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `«${N}Dans le réseau de la machine${N}» se calcule avec **son** masque. Une adresse de passerelle qui semble proche (même début) peut tomber hors du bloc si le masque est petit${N}: refais le calcul de bloc de la [page sur le réseau et le broadcast](/comprendre/netpractice/reseau-broadcast-hotes) avant d'écrire la ligne. Un exercice plus bas le montre.`,
    },

    { type: 'titre', id: 'plus-long', texte: `Quelle ligne gagne${N}: chez Linux` },
    {
      type: 'texte',
      texte: `Une destination peut correspondre à plusieurs lignes${N}: \`default\` correspond à tout. Linux choisit le **préfixe le plus long**${N}: parmi les lignes qui correspondent, celle dont le \`/n\` est le plus grand, donc le bloc le plus petit, la plus précise. On donne à \`A\` trois routes jouettes, de la plus large à la plus précise${N}: \`default\` via \`.1\`, \`198.51.100.0/24\` via \`.254\`, \`198.51.100.128/25\` via \`.253\`. Par où partent \`198.51.100.200\`, \`198.51.100.7\` et \`203.0.113.5\`${N}? Fais d'abord le calcul${N}: 200 et 7 sont-ils dans le bloc \`.128/25\` (de 128 à 255)${N}?`,
    },
    {
      type: 'prediction',
      id: 'ordre-large-precis',
      terminal: 'bash',
      commande: ORDRE_1,
      placeholder: 'Trois passerelles',
      sortie: '198.51.100.200 via 192.168.50.253 dev d0 src 192.168.50.10 uid 0 \n198.51.100.7 via 192.168.50.254 dev d0 src 192.168.50.10 uid 0 \n203.0.113.5 via 192.168.50.1 dev d0 src 192.168.50.10 uid 0',
      surligner: ['via 192.168.50.253', 'via 192.168.50.254', 'via 192.168.50.1'],
      explication: `\`198.51.100.200\` correspond aux trois lignes${N}; la \`/25\` est la plus longue${N}: \`.253\`. \`198.51.100.7\` n'est pas dans la \`/25\` (7 < 128)${N}; il reste la \`/24\` et \`default\`${N}: \`.254\`. \`203.0.113.5\` ne correspond qu'à \`default\`${N}: \`.1\`.`,
      verif: { commande: ORDRE_1, attendu: '(?<![\\s\\S])198\\.51\\.100\\.200 via 192\\.168\\.50\\.253 dev d0 src 192\\.168\\.50\\.10 uid 0\\s*\\n198\\.51\\.100\\.7 via 192\\.168\\.50\\.254 dev d0 src 192\\.168\\.50\\.10 uid 0\\s*\\n203\\.0\\.113\\.5 via 192\\.168\\.50\\.1 dev d0 src 192\\.168\\.50\\.10 uid 0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Et si on ajoute les mêmes routes dans l'ordre **inverse** (la \`/25\` d'abord, \`default\` en dernier)${N}? Prédis la table affichée, puis les trois décisions${N}:`,
    },
    {
      type: 'prediction',
      id: 'ordre-precis-large',
      terminal: 'bash',
      commande: ORDRE_2,
      placeholder: 'La table, puis trois passerelles',
      sortie: 'default via 192.168.50.1 dev d0 \n192.168.50.0/24 dev d0 proto kernel scope link src 192.168.50.10 \n198.51.100.0/24 via 192.168.50.254 dev d0 \n198.51.100.128/25 via 192.168.50.253 dev d0 \n198.51.100.200 via 192.168.50.253 dev d0 src 192.168.50.10 uid 0 \n198.51.100.7 via 192.168.50.254 dev d0 src 192.168.50.10 uid 0 \n203.0.113.5 via 192.168.50.1 dev d0 src 192.168.50.10 uid 0',
      surligner: ['default via 192.168.50.1', '198.51.100.128/25'],
      explication: `Mêmes décisions${N}: chez Linux, l'ordre d'ajout ne change rien, seule la longueur du préfixe compte. Note aussi que \`ip -4 route\` **n'affiche pas** l'ordre d'ajout${N}: \`default\` en tête, la \`/25\` ajoutée en premier apparaît en dernier. La liste affichée ne dit rien de l'ordre dans lequel les lignes ont été écrites.`,
      verif: { commande: ORDRE_2, attendu: '(?<![\\s\\S])default via 192\\.168\\.50\\.1 dev d0\\s*\\n192\\.168\\.50\\.0/24 dev d0 proto kernel scope link src 192\\.168\\.50\\.10\\s*\\n198\\.51\\.100\\.0/24 via 192\\.168\\.50\\.254 dev d0\\s*\\n198\\.51\\.100\\.128/25 via 192\\.168\\.50\\.253 dev d0\\s*\\n198\\.51\\.100\\.200 via 192\\.168\\.50\\.253 dev d0 src 192\\.168\\.50\\.10 uid 0\\s*\\n198\\.51\\.100\\.7 via 192\\.168\\.50\\.254 dev d0 src 192\\.168\\.50\\.10 uid 0\\s*\\n203\\.0\\.113\\.5 via 192\\.168\\.50\\.1 dev d0 src 192\\.168\\.50\\.10 uid 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'premiere-route', texte: `Quelle ligne gagne${N}: d'après l'interface` },
    {
      type: 'texte',
      texte: `L'interface de NetPractice ne suit pas cette règle. D'après l'interface (règle lue, pas testée${N}: aucune sortie sur cette page ne vient d'elle), elle parcourt les routes d'une machine **dans l'ordre où elles sont écrites** et n'essaie que **la première qui correspond**. Avec la table de \`A\` écrite \`default\` d'abord, l'interface enverrait donc \`198.51.100.200\` vers \`.1\`, là où Linux choisit \`.253\`.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ce n'est **pas** une règle générale des routeurs${N}: c'est celle du simulateur, d'après sa lecture. Les deux règles donnent le même résultat quand **une seule** ligne correspond à la destination${N}; elles divergent quand une ligne large (\`default\`, par exemple) est écrite avant une ligne plus précise qui correspond aussi. En soutenance, c'est l'interface qui juge${N}; sur un vrai réseau Linux, c'est le noyau. Devant une table, pose les deux questions${N}: quelles lignes correspondent${N}? Laquelle chaque règle retient-elle${N}?`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ex-guichet', texte: 'Le guichet' },
    {
      type: 'texte',
      texte: `Une machine jouette en \`192.168.60.10/24\`, trois routes${N}: \`default\` via \`192.168.60.1\`, \`10.20.0.0/16\` via \`192.168.60.2\`, \`10.20.30.0/24\` via \`192.168.60.3\`. Pour \`10.20.30.40\`, \`10.20.99.1\` et \`10.99.0.1\`, dis d'abord **quelles** lignes correspondent, puis laquelle Linux retient${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-guichet-linux',
      terminal: 'bash',
      commande: EX_GUICHET,
      placeholder: 'Trois passerelles',
      sortie: '10.20.30.40 via 192.168.60.3 dev e0 src 192.168.60.10 uid 0 \n10.20.99.1 via 192.168.60.2 dev e0 src 192.168.60.10 uid 0 \n10.99.0.1 via 192.168.60.1 dev e0 src 192.168.60.10 uid 0',
      surligner: ['via 192.168.60.3', 'via 192.168.60.2', 'via 192.168.60.1'],
      explication: `\`10.20.30.40\`${N}: les trois lignes, la \`/24\` gagne. \`10.20.99.1\`${N}: \`/16\` et \`default\`, la \`/16\` gagne. \`10.99.0.1\`${N}: seulement \`default\`. Question sans banc${N}: si l'interface lisait ces trois lignes dans l'ordre écrit plus haut, \`default\` en tête, laquelle prendrait-elle pour chacune des trois destinations, d'après sa règle${N}? Et dans quel ordre faudrait-il les écrire pour qu'elle décide comme Linux${N}?`,
      verif: { commande: EX_GUICHET, attendu: '(?<![\\s\\S])10\\.20\\.30\\.40 via 192\\.168\\.60\\.3 dev e0 src 192\\.168\\.60\\.10 uid 0\\s*\\n10\\.20\\.99\\.1 via 192\\.168\\.60\\.2 dev e0 src 192\\.168\\.60\\.10 uid 0\\s*\\n10\\.99\\.0\\.1 via 192\\.168\\.60\\.1 dev e0 src 192\\.168\\.60\\.10 uid 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ex-masque', texte: 'Une passerelle hors du bloc' },
    {
      type: 'texte',
      texte: `La machine \`192.168.50.10\` reçoit cette fois un masque \`/30\`. Les passerelles \`192.168.50.1\` et \`192.168.50.9\` sont-elles dans son réseau${N}? À la main d'abord (\`/30\`${N}: blocs de 4), puis le début et la fin du bloc avec \`bc\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-bc30',
      terminal: 'bash',
      commande: EX_BC30,
      placeholder: 'Début et fin du bloc',
      sortie: '8\n11',
      surligner: ['8', '11'],
      explication: `Le bloc va de \`.8\` à \`.11\`${N}: \`.9\` est dedans, \`.1\` dehors, malgré le même début \`192.168.50\`.`,
      verif: { commande: EX_BC30, attendu: '(?<![\\s\\S])8\\n11\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'ex-slash30',
      terminal: 'bash',
      commande: EX_SLASH30,
      placeholder: 'La table, puis deux essais',
      sortie: '192.168.50.8/30 dev d0 proto kernel scope link src 192.168.50.10 \nError: Nexthop has invalid gateway.\nexit 2\nexit 0',
      surligner: ['192.168.50.8/30', 'Nexthop has invalid gateway', 'exit 0'],
      explication: `Le noyau a fait le même calcul${N}: réseau connecté \`192.168.50.8/30\`, \`.1\` refusée, \`.9\` acceptée. Une passerelle juste mais un masque trop petit, et la ligne de route devient impossible.`,
      verif: { commande: EX_SLASH30, attendu: '(?<![\\s\\S])192\\.168\\.50\\.8/30 dev d0 proto kernel scope link src 192\\.168\\.50\\.10\\s*\\nError: Nexthop has invalid gateway\\.\\nexit 2\\nexit 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ex-destination', texte: 'Écrire la destination' },
    {
      type: 'texte',
      texte: `La destination d'une route est un **réseau**${N}: elle s'écrit avec son adresse de réseau, bits de machine à 0. Que fait Linux d'une destination \`198.51.100.77/24\`, puis de \`198.51.100.0/24\`${N}?`,
    },
    {
      type: 'prediction',
      id: 'ex-bits-hote',
      terminal: 'bash',
      commande: EX_BITS,
      placeholder: 'Deux essais',
      sortie: 'Error: Invalid prefix for given prefix length.\nexit 2\nexit 0',
      surligner: ['Invalid prefix for given prefix length'],
      explication: `\`.77\` a des bits de machine à 1 dans une \`/24\`${N}: refusée. \`198.51.100.0/24\` passe. D'après l'interface (déduit de la lecture, pas testé), elle compare après avoir appliqué le masque et accepterait les deux${N}; écrire l'adresse de réseau reste la seule forme juste partout, et la plus lisible.`,
      verif: { commande: EX_BITS, attendu: '(?<![\\s\\S])Error: Invalid prefix for given prefix length\\.\\nexit 2\\nexit 0\\s*(?![\\s\\S])' },
    },
  ],
  verifie: [
    {
      question: `\`A\` est en \`192.168.50.10/24\`. Peut-elle avoir \`10.9.9.9\` comme passerelle${N}?`,
      options: [`Oui${N}: toute adresse privée convient`, `Non${N}: la passerelle doit être dans un réseau connecté de A`, `Oui, si la route est \`default\``],
      bonne: 1,
      explication: `Linux refuse («${N}Nexthop has invalid gateway${N}»)${N}: \`A\` doit joindre sa passerelle directement.`,
      revoir: 'joignable',
    },
    {
      question: `Routes ajoutées dans cet ordre${N}: \`default\` via \`.1\`, puis \`198.51.100.0/24\` via \`.254\`. Sous Linux, par où part \`198.51.100.7\`${N}?`,
      options: ['Par `.1`, la route `default`', 'Par `.254`, le préfixe le plus long', 'Par la première route ajoutée'],
      bonne: 1,
      explication: `Les deux lignes correspondent${N}; Linux retient la plus précise, \`/24\`, quel que soit l'ordre d'ajout.`,
      revoir: 'plus-long',
    },
    {
      question: `Même table, écrite \`default\` d'abord, puis \`198.51.100.0/24\`. D'après l'interface de NetPractice, par où part \`198.51.100.7\`${N}?`,
      options: ['Par `.254`, le préfixe le plus long', 'Par `.1`, la première ligne qui correspond', 'Nulle part, deux lignes correspondent'],
      bonne: 1,
      explication: `D'après l'interface (règle lue, pas testée), elle n'essaie que la première ligne qui correspond${N}: \`default\` correspond à tout.`,
      revoir: 'premiere-route',
    },
    {
      question: `\`default\` correspond-il à \`203.0.113.9\`${N}?`,
      options: [`Oui${N}: \`0.0.0.0/0\` correspond à toute adresse`, `Non${N}: seulement aux adresses privées`, `Seulement si aucun réseau connecté ne correspond`],
      bonne: 0,
      explication: `Zéro bit de masque, aucun bit à comparer${N}: les 2³² adresses. Qu'une autre ligne plus précise soit choisie est une autre question.`,
      revoir: 'default',
    },
    {
      question: `Un routeur a \`192.168.1.1\` et \`172.16.2.1\`. Quelle passerelle pour une machine en \`192.168.1.10/24\`${N}?`,
      options: ['`172.16.2.1`, le côté de la destination', '`192.168.1.1`, le côté de la machine', 'Les deux conviennent'],
      bonne: 1,
      explication: `Seule l'interface du routeur dans le réseau de la machine est joignable directement${N}; Linux refuse l'autre.`,
      revoir: 'joignable',
    },
  ],
  defi: `Défi chrono${N}: en deux minutes, avec \`bc\` seulement. Une machine jouette en \`10.40.7.130/26\` a une seule ligne, \`default => 10.40.7.62\`. La ligne est-elle possible${N}? Calcule le bloc de la machine, et dis quelle adresse de passerelle tu chercherais sur le routeur, sans en inventer une. Puis, pour une table jouette \`default\` via \`.1\` et \`10.0.0.0/8\` via \`.2\`, écrite dans cet ordre${N}: par où part \`10.5.5.5\` chez Linux, et d'après l'interface${N}? Question du correcteur${N}: «${N}Pourquoi ta passerelle est-elle cette adresse et pas l'autre interface du routeur${N}?${N}» Réponds à voix haute, en une phrase, sans lire la page.`,
  precedent: { slug: 'switch-et-routeur', titre: 'Switch et routeur' },
  suivant: { slug: 'internet-et-retour', titre: 'Internet et chemin de retour' },
}
