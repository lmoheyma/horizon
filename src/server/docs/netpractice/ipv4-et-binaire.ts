// Page « Une adresse IPv4, c'est 32 bits » : matiere dans docs/ressources/netpractice-carte.md, concept 2, §2.3 (premiere ligne) et §5.B.3, §5.C.
// Les sorties sont celles du banc (Ubuntu 22.04, bc 1.07.1, ipcalc 0.5 (paquet 0.42-2), Python 3.10.12) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Anti-corrige (carte 5.C) : adresses jouets RFC 1918 et RFC 5737 seulement ; calcul a la main d'abord, puis `bc` (seul outil de soutenance), puis `ipcalc` / Python en controle.
// Aucun script ne convertit a la place de l'etudiant : chaque `bc` verifie des octets deja calcules. La regle « quatre nombres, 255 au plus » de l'interface est lue, pas testee.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const BC_77 = `echo 'obase=2; 77' | bc`

const BC_ADRESSE = `echo 'obase=2; 192; 168; 10; 77' | bc`

const BC_RETOUR = `echo 'ibase=2; 01001101' | bc`

const BC_PIEGE = `echo 'ibase=2; obase=10; 11000000' | bc
echo 'obase=10; ibase=2; 11000000' | bc`

const BC_255 = `echo 'obase=2; 255; 256' | bc`

const IPCALC = `ipcalc -n 192.168.10.77/32 | head -1`

const INVALIDE = `ipcalc -n 10.0.0.256 2>&1 | head -1
python3 -c "import ipaddress; ipaddress.ip_address('10.0.0.256')" 2>&1 | tail -1`

const EX_ALLER = `echo 'obase=2; 172; 16; 5; 200' | bc`

const EX_RETOUR = `echo 'ibase=2; 11001011; 00000000; 01110001; 00001001' | bc`

const EX_IPCALC = `ipcalc -n 203.0.113.9/32 | head -1`

export const ipv4EtBinaire: DocsPage = {
  projet: 'netpractice',
  slug: 'ipv4-et-binaire',
  titre: "Une adresse IPv4, c'est 32 bits",
  intro: `Après cette page, tu sauras ce que cachent les quatre nombres d'une adresse IPv4, passer un octet du décimal au binaire et retour **à la main**, vérifier ce calcul avec \`bc\` sans tomber dans ses deux pièges, et dire pourquoi un octet ne dépasse jamais 255.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  mans: ['man 1 bc', 'man 1 ipcalc'],
  comprendre: [
    { type: 'titre', id: 'trente-deux-bits', texte: 'Quatre nombres, 32 bits' },
    {
      type: 'texte',
      texte: `Une adresse IPv4 est **un seul nombre de 32 bits**. Pour qu'un humain puisse la lire, on la coupe en quatre morceaux de 8 bits, les **octets**, on écrit chaque octet en décimal et on les sépare par des points${N}: c'est l'écriture «${N}dotted decimal${N}». \`192.168.10.77\` se lit donc «${N}l'octet 192, puis l'octet 168, puis 10, puis 77${N}». Le format vient de la [RFC 791](https://www.rfc-editor.org/rfc/rfc791), le texte qui définit IPv4.`,
    },
    {
      type: 'texte',
      texte: `Les adresses de cette page sont des jouets${N}: \`192.168.x.x\`, \`172.16.x.x\` et \`10.x.x.x\` sont des plages privées (RFC 1918), \`203.0.113.x\` est réservée aux exemples de documentation (RFC 5737). Aucune ne vient d'un niveau.`,
    },
    {
      type: 'texte',
      texte: `Pourquoi s'embêter avec le binaire, puisque l'interface n'affiche que du décimal${N}? Parce que le masque, l'adresse de réseau, le broadcast et le découpage en sous-réseaux sont des opérations **sur les bits**. En décimal, \`192.168.10.77\` et \`192.168.10.60\` ont l'air voisines${N}; en binaire, on voit à partir de quel bit elles diffèrent, et c'est ce bit qu'il faut comparer au masque ([page suivante](/comprendre/netpractice/masque-et-cidr)) pour savoir si elles sont sur le même réseau. Les pages suivantes en dépendent toutes.`,
    },

    { type: 'titre', id: 'un-octet', texte: 'Un octet, huit poids' },
    {
      type: 'texte',
      texte: `Un octet, ce sont 8 bits, chacun à 0 ou à 1. Chaque position a un **poids**, une puissance de 2${N}: de gauche à droite, 128, 64, 32, 16, 8, 4, 2, 1. La valeur de l'octet est la somme des poids des bits à 1. Ces huit nombres sont à connaître par cœur${N}: en soutenance, ils remplacent tout outil.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `Du décimal au binaire${N}: retirer les poids`, texte: `Prends 77. Parcours les poids du plus grand au plus petit${N}: si le poids tient dans ce qui reste, écris 1 et retire-le, sinon écris 0. 128 ne tient pas (0)${N}; 64 tient, reste 13 (1)${N}; 32 non (0)${N}; 16 non (0)${N}; 8 tient, reste 5 (1)${N}; 4 tient, reste 1 (1)${N}; 2 non (0)${N}; 1 tient, reste 0 (1). Résultat${N}: \`01001101\`.` },
        { titre: `Du binaire au décimal${N}: additionner les poids`, texte: `Dans \`11000000\`, les deux bits à 1 sont ceux de 128 et 64${N}: 128 + 64 = 192. Dans \`01001101\`${N}: 64 + 8 + 4 + 1 = 77.` },
        { titre: 'Toujours huit chiffres', texte: `Un octet s'écrit sur 8 bits, zéros de tête compris. \`01001101\` et \`1001101\` valent tous deux 77, mais seul le premier se place correctement à côté des trois autres octets.` },
      ],
    },
    {
      type: 'texte',
      texte: `Une fois le calcul fait sur papier, vérifie-le. Que va afficher \`bc\` pour 77${N}?`,
    },
    {
      type: 'prediction',
      id: 'bc-77',
      terminal: 'bash',
      commande: BC_77,
      placeholder: '77 écrit en binaire par bc',
      sortie: '1001101',
      surligner: ['1001101'],
      explication: `Sept chiffres, pas huit${N}: \`bc\` n'écrit jamais les zéros de tête. Le calcul à la main donnait \`01001101\`${N}: c'est le même nombre, mais si tu recopies la sortie de \`bc\` telle quelle à côté d'autres octets, tous les bits suivants sont décalés d'un cran. C'est le premier piège de \`bc\`${N}: **compte les chiffres** et complète à gauche par des 0 jusqu'à huit.`,
      verif: { commande: BC_77, attendu: '(?<![\\s\\S])1001101\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'adresse-entiere', texte: 'Une adresse entière, octet par octet' },
    {
      type: 'texte',
      texte: `Pour \`192.168.10.77\`, convertis les quatre octets à la main avant d'aller plus loin, avec les poids 128, 64, 32, 16, 8, 4, 2, 1. 77, tu l'as déjà. \`bc\` accepte plusieurs nombres séparés par \`;\` et écrit un résultat par ligne. Combien de lignes auront moins de huit chiffres${N}?`,
    },
    {
      type: 'prediction',
      id: 'bc-adresse',
      terminal: 'bash',
      commande: BC_ADRESSE,
      placeholder: 'Quatre lignes, une par octet',
      sortie: '11000000\n10101000\n1010\n1001101',
      surligner: ['1010', '1001101'],
      explication: `192 = 128 + 64, 168 = 128 + 32 + 8, 10 = 8 + 2, 77 = 64 + 8 + 4 + 1. Deux lignes trop courtes${N}: \`1010\` (4 chiffres) et \`1001101\` (7 chiffres). Complétés à huit, cela donne \`11000000.10101000.00001010.01001101\`, soit 4 octets × 8 bits = 32 bits. Un octet plus petit que 128 commence toujours par au moins un 0, que \`bc\` ne montre pas${N}; un octet de 128 ou plus commence par 1 et s'affiche en entier.`,
      verif: { commande: BC_ADRESSE, attendu: '(?<![\\s\\S])11000000\\n10101000\\n1010\\n1001101\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Dans l'autre sens, \`ibase=2\` fait lire l'entrée en binaire. Les zéros de tête y sont acceptés${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-retour',
      terminal: 'bash',
      commande: BC_RETOUR,
      placeholder: '01001101 écrit en décimal',
      sortie: '77',
      surligner: ['77'],
      explication: `64 + 8 + 4 + 1 = 77, comme à la main. \`obase\` n'a pas changé, la sortie reste en base 10. Que tu tapes \`01001101\` ou \`1001101\`, le résultat est le même${N}: les zéros de tête ne comptent que pour l'alignement, pas pour la valeur.`,
      verif: { commande: BC_RETOUR, attendu: '(?<![\\s\\S])77\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Deuxième piège${N}: l'ordre de \`ibase\` et \`obase\`. Les deux lignes ci-dessous ne diffèrent que par cet ordre. Que donne chacune${N}?`,
    },
    {
      type: 'prediction',
      id: 'bc-ordre',
      terminal: 'bash',
      commande: BC_PIEGE,
      placeholder: 'Deux lignes',
      sortie: '11000000\n192',
      surligner: ['11000000'],
      explication: `La première ligne rend le binaire qu'on lui a donné. Une fois \`ibase=2\` lu, **tout** ce qui suit est lu en base 2, y compris le \`10\` de \`obase=10\`${N}: en binaire, \`10\` vaut 2, et \`bc\` écrit donc en base 2. Dans la seconde ligne, \`obase=10\` est lu pendant que l'entrée est encore en base 10, puis \`ibase=2\` s'applique au nombre${N}: 192. Règle simple${N}: si tu dois écrire les deux, \`obase\` d'abord, \`ibase\` ensuite.`,
      verif: { commande: BC_PIEGE, attendu: '(?<![\\s\\S])11000000\\n192\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'limite-255', texte: 'Pourquoi 255 au plus' },
    {
      type: 'texte',
      texte: `Le plus grand octet a ses huit bits à 1${N}: 128 + 64 + 32 + 16 + 8 + 4 + 2 + 1 = 255. Huit bits donnent 2${N}× 2${N}× …${N}× 2 = 2⁸ = 256 valeurs, de 0 à 255. Et 256${N}?`,
    },
    {
      type: 'prediction',
      id: 'bc-256',
      terminal: 'bash',
      commande: BC_255,
      placeholder: '255 et 256 en binaire',
      sortie: '11111111\n100000000',
      surligner: ['100000000'],
      explication: `255 remplit les huit bits. 256 en demande **neuf**${N}: un 1 suivi de huit 0. Il ne tient pas dans un octet, donc pas dans une adresse IPv4. C'est la réponse à la question «${N}pourquoi pas 256${N}?${N}»${N}: ce n'est pas une convention arbitraire, c'est la taille de la case.`,
      verif: { commande: BC_255, attendu: '(?<![\\s\\S])11111111\\n100000000\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `D'après l'interface, une adresse qui n'a pas exactement quatre nombres, ou dont un nombre dépasse 255, est refusée. Les outils de vérification, à lancer chez toi et jamais en soutenance, disent la même chose (le \`2>&1\` ramène le message d'erreur dans la sortie)${N}:`,
    },
    {
      type: 'prediction',
      id: 'invalide',
      terminal: 'bash',
      commande: INVALIDE,
      placeholder: 'Que disent ipcalc et Python de 10.0.0.256',
      sortie: "INVALID ADDRESS: 10.0.0.256\nValueError: '10.0.0.256' does not appear to be an IPv4 or IPv6 address",
      surligner: ['INVALID ADDRESS', 'ValueError'],
      explication: `Les deux refusent${N}: le dernier octet demanderait neuf bits. Ce n'est pas une adresse «${N}presque bonne${N}», ce n'est pas une adresse du tout.`,
      verif: { commande: INVALIDE, attendu: "(?<![\\s\\S])INVALID ADDRESS: 10\\.0\\.0\\.256\\nValueError: '10\\.0\\.0\\.256' does not appear to be an IPv4 or IPv6 address\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'verifier', texte: 'Vérifier chez soi avec ipcalc' },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `\`ipcalc\` et Python sont **interdits en soutenance**${N}: «${N}The use of a simple calculator such as bc is tolerated, but it will be the limit.${N}» Ils servent ici à **contrôler**, chez toi, un calcul déjà fait à la main et vérifié avec \`bc\`. Si tu les lances avant de calculer, tu n'apprends rien que tu puisses refaire le jour J.`,
    },
    {
      type: 'texte',
      texte: `\`ipcalc\` écrit les quatre octets en binaire côte à côte, zéros de tête compris. Avec \`/32\`, tous les bits sont du côté réseau, donc \`ipcalc\` n'insère aucune coupure dans la ligne binaire${N}: cette notation est expliquée à la page suivante. Compare avec ta ligne de huit chiffres par octet${N}:`,
    },
    {
      type: 'prediction',
      id: 'ipcalc',
      terminal: 'bash',
      commande: IPCALC,
      placeholder: 'La ligne Address',
      sortie: 'Address:   192.168.10.77        11000000.10101000.00001010.01001101',
      surligner: ['00001010', '01001101'],
      explication: `Les mêmes 32 bits que ton calcul, avec les zéros que \`bc\` taisait${N}: \`00001010\` et \`01001101\`. Si ta ligne diffère, reprends l'octet fautif avec la méthode des poids, pas avec \`ipcalc\`.`,
      verif: { commande: IPCALC, attendu: '(?<![\\s\\S])Address:\\s+192\\.168\\.10\\.77\\s+11000000\\.10101000\\.00001010\\.01001101\\s*(?![\\s\\S])' },
    },
  ],
  essaie: [
    { type: 'titre', id: 'aller', texte: 'Du décimal au binaire, à la main' },
    {
      type: 'texte',
      texte: `Sur papier, sans rien lancer, écris \`172.16.5.200\` en binaire, huit chiffres par octet. Méthode des poids pour chaque octet. Puis seulement, vérifie avec \`bc\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-aller',
      terminal: 'bash',
      commande: EX_ALLER,
      placeholder: 'Quatre lignes',
      sortie: '10101100\n10000\n101\n11001000',
      surligner: ['10000', '101'],
      explication: `172 = 128 + 32 + 8 + 4, 16 = 16, 5 = 4 + 1, 200 = 128 + 64 + 8. Deux lignes trop courtes${N}: \`10000\` (5 chiffres) et \`101\` (3 chiffres). L'adresse complète est \`10101100.00010000.00000101.11001000\`. Si tu avais écrit \`10000\` tel quel pour le deuxième octet, ton 1 serait au poids 128 du suivant${N}: tout le reste serait faux.`,
      verif: { commande: EX_ALLER, attendu: '(?<![\\s\\S])10101100\\n10000\\n101\\n11001000\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'retour', texte: 'Du binaire au décimal, à la main' },
    {
      type: 'texte',
      texte: `Voici une adresse en binaire${N}: \`11001011.00000000.01110001.00001001\`. Additionne les poids de chaque octet sur papier, écris l'adresse en décimal, puis vérifie${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-retour',
      terminal: 'bash',
      commande: EX_RETOUR,
      placeholder: 'Quatre nombres',
      sortie: '203\n0\n113\n9',
      surligner: ['203', '113'],
      explication: `128 + 64 + 8 + 2 + 1 = 203${N}; aucun bit à 1, 0${N}; 64 + 32 + 16 + 1 = 113${N}; 8 + 1 = 9. L'adresse est \`203.0.113.9\`, une adresse de documentation (RFC 5737). Un octet à 0 reste un octet${N}: il s'écrit \`0\` en décimal et \`00000000\` en binaire, il ne disparaît pas.`,
      verif: { commande: EX_RETOUR, attendu: '(?<![\\s\\S])203\\n0\\n113\\n9\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Contrôle final, chez toi seulement${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-ipcalc',
      terminal: 'bash',
      commande: EX_IPCALC,
      placeholder: 'La ligne Address',
      sortie: 'Address:   203.0.113.9          11001011.00000000.01110001.00001001',
      surligner: ['11001011.00000000.01110001.00001001'],
      explication: `La ligne binaire est celle de l'énoncé, bit pour bit. Recommence avec tes propres adresses jouettes jusqu'à ce que chaque octet vienne sans hésiter${N}: les masques et les découpages des pages suivantes reposent sur ces conversions, et le jour J le temps est compté.`,
      verif: { commande: EX_IPCALC, attendu: '(?<![\\s\\S])Address:\\s+203\\.0\\.113\\.9\\s+11001011\\.00000000\\.01110001\\.00001001\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Pour t'entraîner sans outil, le [cours de Cisco sur l'adressage IP](https://www.cisco.com/c/en/us/support/docs/ip/routing-information-protocol-rip/13788-3.html) commence par le binaire et donne des exercices. Ignore ses commandes de configuration, propres au matériel Cisco.`,
    },
  ],
  verifie: [
    {
      question: `Combien de bits compte une adresse IPv4${N}?`,
      options: ['8', '32', '4', '128'],
      bonne: 1,
      explication: `Quatre octets de 8 bits${N}: 32 bits. Les quatre nombres séparés par des points sont une façon de les écrire, pas quatre adresses.`,
      revoir: 'trente-deux-bits',
    },
    {
      question: `\`echo 'obase=2; 5' | bc\` affiche \`101\`. Comment s'écrit cet octet sur 8 bits${N}?`,
      options: ['`10100000`', '`00000101`', '`101`', '`00000111`'],
      bonne: 1,
      explication: `\`bc\` n'écrit pas les zéros de tête${N}: on complète **à gauche**. Compléter à droite multiplierait la valeur (\`10100000\` = 160).`,
      revoir: 'un-octet',
    },
    {
      question: `\`10.0.0.256\` est-elle une adresse IPv4${N}?`,
      options: [
        `Oui${N}: elle a bien quatre nombres`,
        `Oui${N}: c'est une adresse privée de la plage \`10.x.x.x\``,
        `Non${N}: 256 demande neuf bits, un octet n'en a que huit`,
      ],
      bonne: 2,
      explication: `Un octet va de 0 à 255. \`ipcalc\` répond \`INVALID ADDRESS\`, Python lève \`ValueError\`, et, d'après l'interface, l'adresse est refusée.`,
      revoir: 'limite-255',
    },
    {
      question: `Que donne \`echo 'ibase=2; obase=10; 11000000' | bc\`${N}?`,
      options: [
        '`192`',
        '`11000000`, car `obase=10` est lu en base 2 et vaut 2',
        'Une erreur de syntaxe',
      ],
      bonne: 1,
      explication: `Après \`ibase=2\`, tout est lu en binaire, \`10\` compris${N}: la sortie reste en base 2. Écris \`obase\` avant \`ibase\`.`,
      revoir: 'adresse-entiere',
    },
    {
      question: `Pendant la soutenance, quel outil peut vérifier une conversion${N}?`,
      options: ['`ipcalc`', 'Le module Python `ipaddress`', '`bc`', 'Un calculateur de sous-réseau en ligne'],
      bonne: 2,
      explication: `«${N}The use of a simple calculator such as bc is tolerated, but it will be the limit.${N}» Les autres servent chez toi, pour contrôler.`,
      revoir: 'verifier',
    },
  ],
  defi: `Défi chrono${N}: en une minute, à la main, écris \`10.20.30.40\` en binaire, huit chiffres par octet, puis vérifie chaque octet avec \`bc\` et dis combien de zéros de tête il a fallu ajouter. Question du correcteur${N}: «${N}Pourquoi un octet ne dépasse-t-il pas 255${N}?${N}» Réponds à voix haute, en une phrase, sans lire la page.`,
  precedent: { slug: 'vue-ensemble', titre: "Vue d'ensemble" },
  suivant: { slug: 'masque-et-cidr', titre: 'Le masque et la notation /n' },
}
