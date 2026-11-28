// Page « Le masque et la notation /n » : matiere dans docs/ressources/netpractice-carte.md, concept 3, §2.3 (lignes masque et destination de route), §5.B.3, §5.C.
// Les sorties sont celles du banc (Ubuntu 22.04, bc 1.07.1, ipcalc 0.5 (paquet 0.42-2), iproute2 5.15) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Anti-corrige (carte 5.C) : masques et adresses jouets RFC 1918 et RFC 5737 seulement ; calcul a la main d'abord, puis `bc`, puis `ipcalc` en controle.
// Pas de tableau /0 a /32 : la page donne la regle (8 bits par octet, 256 - 2^(8-k)) qui le reconstruit. Les regles de l'interface (champ Mask, champ route) sont lues, pas testees.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const BC_VALEURS = `echo 'obase=2; 255; 254; 252; 248; 240; 224; 192; 128; 0' | bc`

const BC_REGLE = `echo '256 - 2^(8-4); 256 - 2^(8-6); 256 - 2^(8-1)' | bc`

const NON_CONTIGU = `ipcalc -n 192.168.10.77 255.255.0.255`

const BC_SLASH20 = `echo 'obase=2; 255; 255; 240; 0' | bc`

const IPCALC_DEUX = `ipcalc -n 192.168.10.77/26 | sed -n 2p
ipcalc -n 192.168.10.77 255.255.255.192 | sed -n 2p`

const BC_BLOC = `echo '256 - 192; 2^6' | bc`

const LINUX_ROUTE = `ip link add d0 type dummy && ip link set d0 up
ip addr add 10.70.0.1/24 dev d0
ip route add 10.80.0.0/255.255.0.0 dev d0
ip route show 10.80.0.0/16`

const EX_SLASH = `ipcalc -n 10.0.0.1/29 | sed -n 2p
ipcalc -n 172.16.0.1/21 | sed -n 2p`

const EX_BC_POINTE = `echo 'obase=2; 224; 252' | bc`

const EX_POINTE = `ipcalc -n 172.16.0.1 255.255.255.224 | sed -n 2p
ipcalc -n 172.16.0.1 255.255.252.0 | sed -n 2p`

const EX_MASQUE = `ipcalc -n 10.0.0.1 255.255.255.100 2>&1 | head -1
ipcalc -n 10.0.0.1 255.255.128.0 | sed -n 2p
ipcalc -n 10.0.0.1 255.0.255.0 2>&1 | head -1`

export const masqueEtCidr: DocsPage = {
  projet: 'netpractice',
  slug: 'masque-et-cidr',
  titre: 'Le masque et la notation /n',
  intro: `Après cette page, tu sauras ce que dit un masque de sous-réseau, pourquoi il s'écrit toujours «${N}des 1 puis des 0${N}», retrouver de tête les neuf valeurs possibles d'un octet de masque, passer de \`/n\` au masque pointé et retour **à la main**, et reconnaître un masque invalide.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'ipv4-et-binaire', titre: "Une adresse IPv4, c'est 32 bits" },
  mans: ['man 1 bc', 'man 1 ipcalc'],
  comprendre: [
    { type: 'titre', id: 'role-du-masque', texte: 'Ce que dit le masque' },
    {
      type: 'texte',
      texte: `Le sujet nomme le masque dès le chapitre IV${N}: «${N}concepts such as the subnet mask and the default gateway${N}». Un masque, c'est **32 bits**, comme une adresse, et il s'écrit de la même façon, en quatre octets décimaux${N}: \`255.255.255.192\`. Il ne désigne aucune machine${N}: il se pose **sur** une adresse et dit, bit par bit, quelle partie désigne le **réseau** (les bits à 1) et quelle partie désigne la **machine** dans ce réseau (les bits à 0). L'idée vient de la [RFC 950](https://www.rfc-editor.org/rfc/rfc950), qui a introduit le «${N}subnet mask${N}».`,
    },
    {
      type: 'texte',
      texte: `Posé sur l'adresse jouette \`192.168.10.77\`, le masque \`255.255.255.192\` coupe les 32 bits en deux. L'adresse s'écrit \`11000000.10101000.00001010.01|001101\` et le masque \`11111111.11111111.11111111.11|000000\`${N}: la barre marque l'endroit où les 1 du masque s'arrêtent, après le 26ᵉ bit. Les 26 premiers bits de l'adresse disent «${N}quel réseau${N}», les 6 derniers «${N}quelle machine${N}». Ce que l'on tire de ce découpage (adresse de réseau, broadcast, nombre de machines) est l'objet de la [page suivante](/comprendre/netpractice/reseau-broadcast-hotes). Ici, on apprend à lire et à écrire le masque lui-même.`,
    },
    {
      type: 'texte',
      texte: `Comme à la page précédente, toutes les adresses et tous les masques de cette page sont des jouets (RFC 1918 et RFC 5737)${N}; aucun ne vient d'un niveau.`,
    },

    { type: 'titre', id: 'contigu', texte: 'Des 1, puis des 0' },
    {
      type: 'texte',
      texte: `Un masque a une forme imposée${N}: **une suite de 1, puis une suite de 0**, jamais de 0 entre deux 1. On dit qu'il est **contigu**. La partie réseau est donc toujours un **préfixe**${N}: les \`n\` premiers bits de l'adresse, d'un seul tenant. C'est ce qui rend possible la notation \`/n\` plus bas${N}: un seul nombre suffit à décrire le masque, parce qu'il n'y a qu'un endroit où les 1 s'arrêtent.`,
    },
    {
      type: 'texte',
      texte: `Conséquence directe${N}: un octet de masque ne peut pas valoir n'importe quoi. Ses 1 sont collés à gauche. Il en a 0, 1, 2… ou 8, donc il n'existe que **neuf** octets de masque possibles. Reconstruis-les à la main avec les poids de la page précédente, en ajoutant un 1 à la fois par la gauche${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Aucun 1', texte: `\`00000000\` = 0.` },
        { titre: 'Un 1 de plus à chaque ligne', texte: `\`10000000\` = 128${N}; \`11000000\` = 128 + 64 = 192${N}; \`11100000\` = 192 + 32 = 224${N}; \`11110000\` = 224 + 16 = 240${N}; \`11111000\` = 240 + 8 = 248${N}; \`11111100\` = 248 + 4 = 252${N}; \`11111110\` = 252 + 2 = 254.` },
        { titre: 'Huit 1', texte: `\`11111111\` = 254 + 1 = 255.` },
        { titre: 'Pour les retrouver sans liste', texte: `Avec \`k\` bits à 1, il reste \`8 − k\` bits à 0, qui valent ensemble 2^(8 − k) − 1. L'octet vaut donc **256 − 2^(8 − k)**. Pour \`k = 4\`${N}: 256 − 16 = 240. Ne retiens pas la liste comme une antisèche${N}: retiens la règle, et la liste se reconstruit en dix secondes.` },
      ],
    },
    {
      type: 'texte',
      texte: `Vérifie la liste avec \`bc\`. Une ligne fera exception à la règle «${N}huit chiffres${N}» de la page précédente${N}: laquelle${N}?`,
    },
    {
      type: 'prediction',
      id: 'bc-valeurs',
      terminal: 'bash',
      commande: BC_VALEURS,
      placeholder: 'Neuf lignes',
      sortie: '11111111\n11111110\n11111100\n11111000\n11110000\n11100000\n11000000\n10000000\n0',
      surligner: ['11111110', '0'],
      explication: `Les huit premiers commencent par 1, donc \`bc\` les écrit en entier${N}: on voit les 1 reculer d'un cran à chaque ligne et les 0 avancer. La dernière ligne est \`0\`, un seul chiffre${N}: c'est l'octet \`00000000\`. Toute autre valeur, par exemple 100, 253 ou 15, n'est **pas** un octet de masque.`,
      verif: { commande: BC_VALEURS, attendu: '(?<![\\s\\S])11111111\\n11111110\\n11111100\\n11111000\\n11110000\\n11100000\\n11000000\\n10000000\\n0\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `La règle se vérifie aussi avec \`bc\`, qui connaît \`^\`. Calcule d'abord à la main l'octet qui a 4, puis 6, puis 1 bits à 1${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-regle',
      terminal: 'bash',
      commande: BC_REGLE,
      placeholder: 'Trois octets de masque',
      sortie: '240\n252\n128',
      surligner: ['240', '252', '128'],
      explication: `256 − 16 = 240, 256 − 4 = 252, 256 − 128 = 128. Les mêmes valeurs que la liste. En soutenance, \`bc\` est permis${N}: si une valeur t'échappe, c'est cette ligne qui la redonne, pas une liste copiée.`,
      verif: { commande: BC_REGLE, attendu: '(?<![\\s\\S])240\\n252\\n128\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Et un masque qui n'est pas contigu${N}? \`255.255.0.255\` a ses quatre octets dans la liste, mais en binaire${N}: \`11111111.11111111.00000000.11111111\`, des 1 **après** des 0. D'après l'interface, un tel masque est refusé. \`ipcalc\` aussi (son usage est encadré plus bas)${N}:`,
    },
    {
      type: 'prediction',
      id: 'non-contigu',
      terminal: 'bash',
      commande: NON_CONTIGU,
      placeholder: 'Que dit ipcalc',
      sortie: 'INVALID NETMASK\nINVALID MASK1:   255.255.0.255',
      surligner: ['INVALID NETMASK'],
      explication: `Chaque octet pris seul est une valeur de la liste${N}: ce n'est pas suffisant. Le masque se lit sur **32 bits d'un seul tenant**${N}: après le premier 0, plus aucun 1. Pour juger un masque, regarde l'octet où les 1 s'arrêtent${N}: tout ce qui est à sa gauche vaut 255, tout ce qui est à sa droite vaut 0.`,
      verif: { commande: NON_CONTIGU, attendu: '(?<![\\s\\S])INVALID NETMASK\\nINVALID MASK1:\\s+255\\.255\\.0\\.255\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'notation-n', texte: `/n${N}: compter les 1` },
    {
      type: 'texte',
      texte: `Puisque le masque est des 1 puis des 0, il suffit de dire **combien de 1**. C'est la notation \`/n\`, définie avec le CIDR ([RFC 4632](https://www.rfc-editor.org/rfc/rfc4632))${N}: \`192.168.10.77/26\` veut dire «${N}l'adresse \`192.168.10.77\` avec un masque de 26 bits à 1${N}». \`/26\` et \`255.255.255.192\` sont **le même masque**, écrit de deux façons. \`n\` va de 0 (\`0.0.0.0\`, aucun bit de réseau) à 32 (\`255.255.255.255\`, aucun bit de machine).`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `De /n au masque pointé${N}: découper n par 8`, texte: `Chaque octet plein vaut 8 bits à 1. Pour \`/20\`${N}: 20 = 8 + 8 + 4. Deux octets à 255, puis un octet à 4 bits à 1 (240), puis le reste à 0${N}: \`255.255.240.0\`. Pour \`/26\`${N}: 26 = 8 + 8 + 8 + 2, soit \`255.255.255.192\`.` },
        { titre: `Du masque pointé à /n${N}: additionner les 1`, texte: `255 compte 8, et l'octet où les 1 s'arrêtent compte sa position dans la liste (192${N}: 2, 240${N}: 4, 248${N}: 5…). \`255.255.255.224\`${N}: 8 + 8 + 8 + 3 = \`/27\`. \`255.255.248.0\`${N}: 8 + 8 + 5 + 0 = \`/21\`.` },
        { titre: 'Les multiples de 8', texte: `\`/8\`, \`/16\`, \`/24\`${N}: le masque s'arrête pile à la fin d'un octet, il n'y a pas d'octet partiel. \`/16\` = \`255.255.0.0\`. Avec \`/0\` (\`0.0.0.0\`) et \`/32\` (\`255.255.255.255\`), ils complètent la liste des cas sans octet partiel${N}: le masque se lit directement.` },
      ],
    },
    {
      type: 'texte',
      texte: `Vérifie \`/20\` avec \`bc\`, octet par octet. Combien de bits à 1 en tout${N}?`,
    },
    {
      type: 'prediction',
      id: 'bc-slash20',
      terminal: 'bash',
      commande: BC_SLASH20,
      placeholder: 'Quatre lignes',
      sortie: '11111111\n11111111\n11110000\n0',
      surligner: ['11110000', '0'],
      explication: `8 + 8 + 4 + 0 = 20. Le dernier octet sort en \`0\`${N}: un seul chiffre, à compléter en \`00000000\` comme à la page précédente. Mis bout à bout${N}: \`11111111.11111111.11110000.00000000\`, vingt 1 puis douze 0.`,
      verif: { commande: BC_SLASH20, attendu: '(?<![\\s\\S])11111111\\n11111111\\n11110000\\n0\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `\`ipcalc\` est **interdit en soutenance**${N}: «${N}The use of a simple calculator such as bc is tolerated, but it will be the limit.${N}» Il sert ici à **contrôler**, chez toi, un masque déjà converti à la main et vérifié avec \`bc\`. Le jour J, c'est la règle de cette page qui te donne \`/26\` ou \`255.255.255.192\`, pas un outil.`,
    },
    {
      type: 'texte',
      texte: `\`ipcalc\` accepte les deux écritures. Que vont afficher ces deux lignes, l'une avec \`/26\`, l'autre avec le masque pointé${N}?`,
    },
    {
      type: 'prediction',
      id: 'ipcalc-deux',
      terminal: 'bash',
      commande: IPCALC_DEUX,
      placeholder: 'Deux lignes Netmask',
      sortie: 'Netmask:   255.255.255.192 = 26 11111111.11111111.11111111.11 000000\nNetmask:   255.255.255.192 = 26 11111111.11111111.11111111.11 000000',
      surligner: ['255.255.255.192 = 26'],
      explication: `Deux lignes identiques${N}: c'est le même masque. \`ipcalc\` écrit lui-même l'égalité \`255.255.255.192 = 26\`, puis les 32 bits avec une espace à l'endroit où les 1 s'arrêtent, après le 26ᵉ bit.`,
      verif: { commande: IPCALC_DEUX, attendu: '(?<![\\s\\S])Netmask:\\s+255\\.255\\.255\\.192 = 26\\s+11111111\\.11111111\\.11111111\\.11 000000\\nNetmask:\\s+255\\.255\\.255\\.192 = 26\\s+11111111\\.11111111\\.11111111\\.11 000000\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'taille-bloc', texte: "L'octet où le masque s'arrête" },
    {
      type: 'texte',
      texte: `Dans \`255.255.255.192\`, tout se joue dans le dernier octet${N}: les trois premiers sont entièrement «${N}réseau${N}». Les 0 de cet octet, au nombre de 6, laissent 2⁶ combinaisons pour la machine. Le même nombre s'obtient d'un coup d'œil${N}: **256 moins l'octet du masque**. Prédis les deux lignes${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-bloc',
      terminal: 'bash',
      commande: BC_BLOC,
      placeholder: 'Deux nombres',
      sortie: '64\n64',
      surligner: ['64'],
      explication: `256 − 192 = 64 = 2⁶${N}: la taille d'un bloc, utilisée à la [page suivante](/comprendre/netpractice/reseau-broadcast-hotes).`,
      verif: { commande: BC_BLOC, attendu: '(?<![\\s\\S])64\\n64\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'interface', texte: "Deux champs, deux écritures" },
    {
      type: 'texte',
      texte: `D'après l'interface (règle lue, pas testée)${N}: le champ **Mask** d'une interface accepte les deux écritures, \`/26\` ou \`255.255.255.192\`. Le champ **destination** d'une route, lui, n'accepte que \`adresse/n\` ou le mot \`default\`${N}: \`203.0.113.0/255.255.255.0\` y est refusé, et le message de l'interface est «${N}invalid route on host${N}». Les routes ont leur [propre page](/comprendre/netpractice/passerelle-et-routage)${N}; retiens ici qu'il faut savoir écrire le même masque dans les deux notations.`,
    },
    {
      type: 'texte',
      texte: `Linux est plus tolérant. Sur un poste Linux (ou dans le banc, avec une interface factice), une route écrite avec un masque pointé est acceptée. Comment l'affiche-t-il${N}?`,
    },
    {
      type: 'prediction',
      id: 'linux-route',
      terminal: 'bash',
      commande: LINUX_ROUTE,
      placeholder: 'La route telle que Linux la range',
      sortie: '10.80.0.0/16 dev d0 scope link',
      surligner: ['10.80.0.0/16'],
      explication: `Linux accepte \`10.80.0.0/255.255.0.0\` et le range en \`/16\`${N}: 8 + 8 = 16. Même lui ne garde qu'une écriture, le \`/n\`. Ne conclus pas «${N}Linux l'accepte, donc l'interface aussi${N}»${N}: dans le champ route de l'interface, écris \`/16\`.`,
      verif: { commande: LINUX_ROUTE, attendu: '(?<![\\s\\S])10\\.80\\.0\\.0/16 dev d0 scope link\\s*(?![\\s\\S])' },
    },
  ],
  essaie: [
    { type: 'titre', id: 'vers-pointe', texte: 'De /n au masque pointé' },
    {
      type: 'texte',
      texte: `Sur papier, écris \`/29\` et \`/21\` en notation pointée. Découpe \`n\` par 8, puis trouve l'octet partiel avec la règle 256 − 2^(8 − k). Ensuite seulement, contrôle chez toi${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-slash',
      terminal: 'bash',
      commande: EX_SLASH,
      placeholder: 'Deux lignes Netmask',
      sortie: 'Netmask:   255.255.255.248 = 29 11111111.11111111.11111111.11111 000\nNetmask:   255.255.248.0 = 21   11111111.11111111.11111 000.00000000',
      surligner: ['255.255.255.248', '255.255.248.0'],
      explication: `29 = 8 + 8 + 8 + 5${N}: l'octet à 5 bits à 1 vaut 256 − 2³ = 248, d'où \`255.255.255.248\`. 21 = 8 + 8 + 5${N}: le même 248, mais dans le troisième octet, suivi d'un octet à 0${N}: \`255.255.248.0\`. Le même nombre de 1 dans l'octet partiel donne la même valeur${N}; seule sa place change.`,
      verif: { commande: EX_SLASH, attendu: '(?<![\\s\\S])Netmask:\\s+255\\.255\\.255\\.248 = 29\\s+11111111\\.11111111\\.11111111\\.11111 000\\nNetmask:\\s+255\\.255\\.248\\.0 = 21\\s+11111111\\.11111111\\.11111 000\\.00000000\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'vers-n', texte: 'Du masque pointé à /n' },
    {
      type: 'texte',
      texte: `Sur papier, trouve le \`/n\` de \`255.255.255.224\` et de \`255.255.252.0\`. Compte les 1 de l'octet partiel, puis vérifie-le avec \`bc\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-bc-pointe',
      terminal: 'bash',
      commande: EX_BC_POINTE,
      placeholder: '224 et 252 en binaire',
      sortie: '11100000\n11111100',
      surligner: ['11100000', '11111100'],
      explication: `224 a trois 1, 252 en a six. Donc \`255.255.255.224\` = 8 + 8 + 8 + 3 = \`/27\`, et \`255.255.252.0\` = 8 + 8 + 6 + 0 = \`/22\`.`,
      verif: { commande: EX_BC_POINTE, attendu: '(?<![\\s\\S])11100000\\n11111100\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'ex-pointe',
      terminal: 'bash',
      commande: EX_POINTE,
      placeholder: 'Deux lignes Netmask',
      sortie: 'Netmask:   255.255.255.224 = 27 11111111.11111111.11111111.111 00000\nNetmask:   255.255.252.0 = 22   11111111.11111111.111111 00.00000000',
      surligner: ['= 27', '= 22'],
      explication: `\`ipcalc\` confirme \`/27\` et \`/22\`. Si ton compte différait, recompte les 1 de l'octet partiel avec les poids, pas avec \`ipcalc\`.`,
      verif: { commande: EX_POINTE, attendu: '(?<![\\s\\S])Netmask:\\s+255\\.255\\.255\\.224 = 27\\s+11111111\\.11111111\\.11111111\\.111 00000\\nNetmask:\\s+255\\.255\\.252\\.0 = 22\\s+11111111\\.11111111\\.111111 00\\.00000000\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'est-ce-un-masque', texte: 'Masque ou pas masque' },
    {
      type: 'texte',
      texte: `Sans rien lancer, décide pour chacun${N}: \`255.255.255.100\`, \`255.255.128.0\`, \`255.0.255.0\`. Pour chaque octet, est-il dans la liste des neuf${N}? Et les 1 s'arrêtent-ils une seule fois${N}? Puis contrôle${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-masque',
      terminal: 'bash',
      commande: EX_MASQUE,
      placeholder: 'Trois verdicts',
      sortie: 'INVALID NETMASK\nNetmask:   255.255.128.0 = 17   11111111.11111111.1 0000000.00000000\nINVALID NETMASK',
      surligner: ['INVALID NETMASK', '= 17'],
      explication: `100 = \`01100100\`${N}: il n'est pas dans la liste, les 1 ne sont pas collés à gauche. \`255.255.128.0\` est un masque${N}: 8 + 8 + 1 = \`/17\`. \`255.0.255.0\` n'a que des octets de la liste, mais un 255 **après** un 0${N}: les 1 s'arrêtent, puis reprennent. Deux tests, dans cet ordre${N}: chaque octet est une des neuf valeurs, et après le premier octet qui n'est pas 255, il n'y a plus que des 0.`,
      verif: { commande: EX_MASQUE, attendu: '(?<![\\s\\S])INVALID NETMASK\\nNetmask:\\s+255\\.255\\.128\\.0 = 17\\s+11111111\\.11111111\\.1 0000000\\.00000000\\nINVALID NETMASK\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Entraîne-toi en tirant un \`n\` au hasard entre 1 et 32 et en écrivant le masque pointé, puis l'inverse, jusqu'à ne plus hésiter. Le [cours de Cisco sur l'adressage IP](https://www.cisco.com/c/en/us/support/docs/ip/routing-information-protocol-rip/13788-3.html) a des exercices sur les masques${N}; ignore ses commandes de configuration.`,
    },
  ],
  verifie: [
    {
      question: `Comment s'écrit \`/20\` en notation pointée${N}?`,
      options: ['`255.255.20.0`', '`255.255.240.0`', '`255.255.255.240`', '`255.240.0.0`'],
      bonne: 1,
      explication: `20 = 8 + 8 + 4${N}: deux octets à 255, un octet à quatre 1 (256 − 16 = 240), puis 0.`,
      revoir: 'notation-n',
    },
    {
      question: `Quel est le \`/n\` de \`255.255.255.224\`${N}?`,
      options: ['`/24`', '`/28`', '`/29`', '`/27`'],
      bonne: 3,
      explication: `224 = \`11100000\`, trois 1${N}: 8 + 8 + 8 + 3 = 27.`,
      revoir: 'notation-n',
    },
    {
      question: `\`255.255.255.100\` est-il un masque${N}?`,
      options: [
        `Oui${N}: chaque octet est entre 0 et 255`,
        `Oui${N}: c'est un \`/25\``,
        `Non${N}: 100 = \`01100100\`, il y a des 0 entre des 1`,
      ],
      bonne: 2,
      explication: `Un octet de masque ne peut valoir que 0, 128, 192, 224, 240, 248, 252, 254 ou 255. \`ipcalc\` répond \`INVALID NETMASK\`.`,
      revoir: 'contigu',
    },
    {
      question: `Combien de valeurs différentes un octet de masque peut-il prendre${N}?`,
      options: ['9', '8', '256', '255'],
      bonne: 0,
      explication: `De zéro à huit bits à 1, collés à gauche${N}: neuf valeurs, de 0 à 255.`,
      revoir: 'contigu',
    },
    {
      question: `D'après l'interface, que peut-on écrire comme destination d'une route${N}?`,
      options: [
        '`198.51.100.0/255.255.255.0` ou `198.51.100.0/24`',
        '`198.51.100.0/24` ou `default`',
        '`198.51.100.0` seul, le masque se déduit',
      ],
      bonne: 1,
      explication: `Le champ route n'accepte que \`adresse/n\` ou \`default\`${N}; le masque pointé n'est accepté que dans le champ Mask d'une interface.`,
      revoir: 'interface',
    },
  ],
  defi: `Défi chrono${N}: en une minute, de tête, écris les masques \`/25\` à \`/30\` en notation pointée, puis vérifie avec \`bc\` que le dernier octet de chacun a bien le nombre de 1 attendu. Question du correcteur${N}: «${N}Pourquoi un masque ne peut-il pas avoir un 0 entre deux 1${N}?${N}» Réponds à voix haute, en une phrase, sans lire la page.`,
  precedent: { slug: 'ipv4-et-binaire', titre: "Une adresse IPv4, c'est 32 bits" },
  suivant: { slug: 'reseau-broadcast-hotes', titre: "Réseau, broadcast et nombre d'hôtes" },
}
