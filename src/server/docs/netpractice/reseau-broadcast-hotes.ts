// Page « Reseau, broadcast et nombre d'hotes » : matiere dans docs/ressources/netpractice-carte.md, concept 4, §2.3 (lignes reseau, broadcast, hotes, /31 /32, adresse sur une interface), §5.A.4, §5.C.
// Les sorties sont celles du banc (Ubuntu 22.04, bc 1.07.1, ipcalc 0.5 (paquet 0.42-2), iproute2 5.15) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier), les interfaces dummy sont creees dans la commande meme.
// Anti-corrige (carte 5.C) : adresses jouets RFC 1918 et RFC 5737 seulement ; ET et OU a la main d'abord, puis `bc`, puis `ipcalc` en controle.
// Le refus du reseau et du broadcast par l'interface est lu, pas teste ; le refus de /31 et /32 est deduit de la lecture (carte 5.A.4) : la page le dit.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const BC_BINAIRE = `echo 'obase=2; 77; 192' | bc`

const BC_RETOUR = `echo 'ibase=2; 01000000; 01111111' | bc`

const BC_BLOC = `echo '77 - 77 % 64; 77 - 77 % 64 + 64 - 1' | bc`

const BC_HOTES = `echo '2^(32-26); 2^(32-26) - 2; 2^(32-24) - 2' | bc`

const IPCALC_26 = `ipcalc -n 192.168.10.77/26 | sed -n '5,9p'`

const BC_MEME = `echo '60 - 60 % 64; 70 - 70 % 64' | bc`

const BC_TROISIEME = `echo '256 - 248; 77 - 77 % 8; 77 - 77 % 8 + 8 - 1; 2^(32-21) - 2' | bc`

const BC_PETITS = `echo '2^(32-30) - 2; 2^(32-31) - 2; 2^(32-32) - 2' | bc`

const IPCALC_PETITS = `for p in 30 31 32; do echo "-- /$p"; ipcalc -n 10.9.8.5/$p | grep -E '^(Network|Host|Broad)'; done`

const LINUX_IF = `ip link add d1 type dummy && ip link set d1 up
ip addr add 10.60.0.0/24 dev d1; echo "10.60.0.0/24 exit $?"
ip addr add 10.61.0.255/24 dev d1; echo "10.61.0.255/24 exit $?"
ip addr add 10.62.0.0/31 dev d1; echo "10.62.0.0/31 exit $?"
ip addr add 10.63.0.1/32 dev d1; echo "10.63.0.1/32 exit $?"
ip -4 -br addr show dev d1`

const EX_BC = `echo '100 - 100 % 32; 100 - 100 % 32 + 32 - 1; 2^(32-27) - 2' | bc`

const EX_IPCALC = `ipcalc -n 10.20.30.100/27 | grep -E '^(Network|Broadcast|Hosts)'`

const EX_MEME = `echo '130 - 130 % 128; 120 - 120 % 128' | bc`

const EX_INTERFACE = `for a in 10.1.1.64 10.1.1.63 10.1.1.65; do ipcalc -n $a/26 | grep -E '^(Network|Broadcast)'; done`

export const reseauBroadcastHotes: DocsPage = {
  projet: 'netpractice',
  slug: 'reseau-broadcast-hotes',
  titre: "Réseau, broadcast et nombre d'hôtes",
  intro: `Après cette page, tu sauras trouver **à la main** l'adresse de réseau et l'adresse de broadcast d'une adresse jouette, dire pourquoi un réseau de 64 adresses n'a que 62 machines, ce que deviennent \`/30\`, \`/31\` et \`/32\`, et pourquoi une adresse que Linux accepte sur une interface peut être refusée par l'interface de NetPractice.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'masque-et-cidr', titre: 'Le masque et la notation /n' },
  mans: ['man 1 bc', 'man 1 ipcalc', 'man 8 ip-address'],
  comprendre: [
    { type: 'titre', id: 'adresse-reseau', texte: `Adresse de réseau${N}: un ET bit à bit` },
    {
      type: 'texte',
      texte: `La page précédente a coupé \`192.168.10.77/26\` en deux${N}: 26 bits de réseau, 6 bits de machine. L'**adresse de réseau** est l'adresse où l'on garde les bits de réseau et où l'on met **tous les bits de machine à 0**. L'opération qui fait ça s'appelle le **ET bit à bit** (AND)${N}: on pose le masque sous l'adresse et, colonne par colonne, le résultat vaut 1 seulement si les deux bits valent 1. Un 1 du masque laisse passer le bit de l'adresse, un 0 l'efface.`,
    },
    {
      type: 'texte',
      texte: `Les trois premiers octets du masque valent 255${N}: ils laissent passer \`192.168.10\` tel quel. Tout se joue dans le dernier octet, celui où le masque s'arrête. Fais le calcul sur papier, avec les poids 128, 64, 32, 16, 8, 4, 2, 1${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Écrire les deux octets sur 8 bits', texte: `77 = 64 + 8 + 4 + 1 = \`01001101\`. 192 = 128 + 64 = \`11000000\`.` },
        { titre: 'Colonne par colonne', texte: `\`01001101\` ET \`11000000\`${N}: les deux premières colonnes donnent 0 ET 1 = 0, puis 1 ET 1 = 1${N}; les six suivantes sont effacées par les 0 du masque. Résultat${N}: \`01000000\`.` },
        { titre: 'Revenir en décimal', texte: `\`01000000\` = 64. L'adresse de réseau est \`192.168.10.64\`, et on l'écrit avec son masque${N}: \`192.168.10.64/26\`.` },
      ],
    },
    {
      type: 'texte',
      texte: `Vérifie l'écriture binaire avec \`bc\`. Combien de chiffres pour chaque ligne${N}?`,
    },
    {
      type: 'prediction',
      id: 'bc-binaire',
      terminal: 'bash',
      commande: BC_BINAIRE,
      placeholder: 'Deux nombres en binaire',
      sortie: '1001101\n11000000',
      surligner: ['1001101'],
      explication: `\`1001101\` n'a que **sept** chiffres${N}: \`bc\` n'écrit pas le 0 de tête, comme à la [page sur le binaire](/comprendre/netpractice/ipv4-et-binaire). Pour poser le ET, complète à \`01001101\`, sinon les colonnes sont décalées d'un cran et le résultat est faux.`,
      verif: { commande: BC_BINAIRE, attendu: '(?<![\\s\\S])1001101\\n11000000\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'broadcast', texte: `Broadcast${N}: un OU bit à bit` },
    {
      type: 'texte',
      texte: `L'**adresse de broadcast** est l'inverse${N}: bits de réseau gardés, **tous les bits de machine à 1**. Un paquet envoyé à cette adresse s'adresse à toutes les machines du réseau. L'opération est le **OU bit à bit** (OR), avec le complément du masque${N}: on inverse chaque bit du masque (\`11000000\` devient \`00111111\` = 63, soit 255 − 192), et, colonne par colonne, le résultat vaut 1 si l'un des deux bits vaut 1.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le complément', texte: `255 − 192 = 63 = \`00111111\`. \`ipcalc\` l'appelle **Wildcard**.` },
        { titre: 'Le OU', texte: `\`01001101\` OU \`00111111\`${N}: les deux premières colonnes gardent \`01\`, les six suivantes passent à 1. Résultat${N}: \`01111111\`.` },
        { titre: 'En décimal', texte: `\`01111111\` = 64 + 63 = 127. Le broadcast est \`192.168.10.127\`.` },
      ],
    },
    {
      type: 'texte',
      texte: `\`bc\` n'a pas d'opérateur ET ni OU. Il sert à relire les deux résultats binaires en décimal (les 0 de tête sont acceptés à l'entrée)${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-retour',
      terminal: 'bash',
      commande: BC_RETOUR,
      placeholder: 'Réseau et broadcast, dernier octet',
      sortie: '64\n127',
      surligner: ['64', '127'],
      explication: `64 pour le réseau, 127 pour le broadcast. Les deux ont les mêmes deux premiers bits, \`01\`${N}: c'est la partie réseau de cet octet. Seuls les six bits de machine changent, tout à 0 ou tout à 1.`,
      verif: { commande: BC_RETOUR, attendu: '(?<![\\s\\S])64\\n127\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Il y a un raccourci, qui tient en une ligne de \`bc\`. La page sur le masque a montré que \`/26\` découpe l'octet en [blocs de 64](/comprendre/netpractice/masque-et-cidr) (section «${N}L'octet où le masque s'arrête${N}»). Le réseau est le début du bloc qui contient 77${N}: on retire le reste de la division par 64 (\`%\` dans \`bc\`). Le broadcast est la dernière adresse de ce bloc. Prédis${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-bloc',
      terminal: 'bash',
      commande: BC_BLOC,
      placeholder: 'Deux nombres',
      sortie: '64\n127',
      surligner: ['64', '127'],
      explication: `77 = 64 + 13, donc 77 % 64 = 13 et 77 − 13 = 64. Le bloc va de 64 à 64 + 64 − 1 = 127. Mêmes valeurs que le ET et le OU${N}: les deux méthodes disent la même chose, l'une en bits, l'autre en blocs. En soutenance, \`bc\` est permis${N}; cette ligne-là y marche.`,
      verif: { commande: BC_BLOC, attendu: '(?<![\\s\\S])64\\n127\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Quand le masque s'arrête dans le **troisième** octet, le calcul se fait sur le troisième octet, et le quatrième vaut 0 pour le réseau, 255 pour le broadcast. Pour \`10.4.77.9/21\`${N}: 21 = 8 + 8 + 5, l'octet du masque est 248, les blocs font 256 − 248 = 8 sur le troisième octet. Prédis les quatre lignes (taille du bloc, début, fin, puis le nombre de machines, expliqué plus bas)${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-troisieme',
      terminal: 'bash',
      commande: BC_TROISIEME,
      placeholder: 'Quatre nombres',
      sortie: '8\n72\n79\n2046',
      surligner: ['72', '79'],
      explication: `77 % 8 = 5, donc le bloc commence à 72 et finit à 79. Réseau \`10.4.72.0/21\`, broadcast \`10.4.79.255\`${N}: le quatrième octet est entièrement «${N}machine${N}», tout à 0 d'un côté, tout à 1 de l'autre. Les 11 bits de machine (3 + 8) donnent 2¹¹ − 2 = 2046 machines.`,
      verif: { commande: BC_TROISIEME, attendu: '(?<![\\s\\S])8\\n72\\n79\\n2046\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'moins-deux', texte: `Combien de machines${N}: le «${N}− 2${N}»` },
    {
      type: 'texte',
      texte: `Avec \`n\` bits de réseau, il reste \`32 − n\` bits de machine, donc **2^(32 − n) adresses** dans le réseau. Deux sont prises${N}: l'adresse de réseau (tout à 0) et le broadcast (tout à 1). Il reste **2^(32 − n) − 2** adresses pour les machines. Pour \`/26\`${N}: 64 − 2 = 62, de \`.65\` à \`.126\`. La [RFC 1122](https://www.rfc-editor.org/rfc/rfc1122) (§3.2.1.3) traite ces deux formes à part${N}; pour le broadcast dirigé, elle dit${N}: «${N}Directed broadcast to the specified network. It MUST NOT be used as a source address.${N}»`,
    },
    {
      type: 'prediction',
      id: 'bc-hotes',
      terminal: 'bash',
      commande: BC_HOTES,
      placeholder: 'Adresses en /26, machines en /26, machines en /24',
      sortie: '64\n62\n254',
      surligner: ['62', '254'],
      explication: `64 adresses en \`/26\`, dont 62 pour des machines. En \`/24\`${N}: 256 − 2 = 254. Retiens la formule, pas un tableau${N}: c'est elle que le correcteur peut te demander de justifier.`,
      verif: { commande: BC_HOTES, attendu: '(?<![\\s\\S])64\\n62\\n254\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `\`ipcalc\` est **interdit en soutenance**${N}: «${N}The use of a simple calculator such as bc is tolerated, but it will be the limit.${N}» Il sert ici à **contrôler**, chez toi, un réseau et un broadcast déjà trouvés à la main et vérifiés avec \`bc\`.`,
    },
    {
      type: 'texte',
      texte: `\`ipcalc\` donne tout d'un coup. Avant de lancer, écris les cinq valeurs attendues${N}: réseau, première machine, dernière machine, broadcast, nombre de machines.`,
    },
    {
      type: 'prediction',
      id: 'ipcalc-26',
      terminal: 'bash',
      commande: IPCALC_26,
      placeholder: 'Network, HostMin, HostMax, Broadcast, Hosts/Net',
      sortie: 'Network:   192.168.10.64/26     11000000.10101000.00001010.01 000000\nHostMin:   192.168.10.65        11000000.10101000.00001010.01 000001\nHostMax:   192.168.10.126       11000000.10101000.00001010.01 111110\nBroadcast: 192.168.10.127       11000000.10101000.00001010.01 111111\nHosts/Net: 62                    Class C, Private Internet',
      surligner: ['192.168.10.64/26', '192.168.10.127', '62'],
      explication: `Regarde la colonne binaire, après l'espace${N}: \`000000\` pour le réseau, \`111111\` pour le broadcast, et les machines entre les deux, de \`000001\` à \`111110\`. Les bits avant l'espace ne bougent jamais${N}: c'est la partie réseau.`,
      verif: { commande: IPCALC_26, attendu: '(?<![\\s\\S])Network:\\s+192\\.168\\.10\\.64/26\\s+11000000\\.10101000\\.00001010\\.01 000000\\nHostMin:\\s+192\\.168\\.10\\.65\\s+11000000\\.10101000\\.00001010\\.01 000001\\nHostMax:\\s+192\\.168\\.10\\.126\\s+11000000\\.10101000\\.00001010\\.01 111110\\nBroadcast:\\s+192\\.168\\.10\\.127\\s+11000000\\.10101000\\.00001010\\.01 111111\\nHosts/Net:\\s+62\\s+Class C, Private Internet\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'meme-reseau', texte: `Deux adresses, même réseau${N}?` },
    {
      type: 'texte',
      texte: `Deux adresses sont dans le même réseau si, **avec le même masque**, elles ont la même adresse de réseau. Les trois premiers octets égaux ne suffisent pas. \`192.168.10.60/26\` et \`192.168.10.70/26\`${N}: même réseau ou pas${N}? Décide, puis vérifie avec les blocs de 64${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-meme',
      terminal: 'bash',
      commande: BC_MEME,
      placeholder: 'Deux débuts de bloc',
      sortie: '0\n64',
      surligner: ['0', '64'],
      explication: `60 est dans le bloc 0 à 63, 70 dans le bloc 64 à 127${N}: **réseaux différents** (\`.0/26\` et \`.64/26\`). Avec \`/24\`, le bloc fait 256 et les deux tombent dans \`.0/24\`${N}: même réseau. C'est le masque qui décide, pas les octets qui se ressemblent.`,
      verif: { commande: BC_MEME, attendu: '(?<![\\s\\S])0\\n64\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'petits-masques', texte: `/30, /31, /32${N}: quand le «${N}− 2${N}» ne marche plus` },
    {
      type: 'texte',
      texte: `Plus le masque est long, moins il reste de bits de machine. Applique la formule à \`/30\`, \`/31\` et \`/32\`, de tête, avant de lancer${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-petits',
      terminal: 'bash',
      commande: BC_PETITS,
      placeholder: 'Trois nombres, dont un étrange',
      sortie: '2\n0\n-1',
      surligner: ['0', '-1'],
      explication: `\`/30\`${N}: 4 adresses, 2 machines, le plus petit réseau où la règle du «${N}− 2${N}» laisse de la place à deux machines. \`/31\`${N}: 0 machine. \`/32\`${N}: −1, ce qui n'a pas de sens. La formule suppose qu'il y a un réseau **et** un broadcast distincts${N}; avec 1 ou 0 bit de machine, ce n'est plus vrai.`,
      verif: { commande: BC_PETITS, attendu: '(?<![\\s\\S])2\\n0\\n-1\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `\`ipcalc\` ne suit pas la formule pour ces deux masques. Que va-t-il afficher pour \`10.9.8.5\` dans les trois cas${N}?`,
    },
    {
      type: 'prediction',
      id: 'ipcalc-petits',
      terminal: 'bash',
      commande: IPCALC_PETITS,
      placeholder: 'Trois blocs de lignes',
      sortie: '-- /30\nNetwork:   10.9.8.4/30          00001010.00001001.00001000.000001 00\nHostMin:   10.9.8.5             00001010.00001001.00001000.000001 01\nHostMax:   10.9.8.6             00001010.00001001.00001000.000001 10\nBroadcast: 10.9.8.7             00001010.00001001.00001000.000001 11\nHosts/Net: 2                     Class A, Private Internet\n-- /31\nNetwork:   10.9.8.4/31          00001010.00001001.00001000.0000010 0\nHostMin:   10.9.8.4             00001010.00001001.00001000.0000010 0\nHostMax:   10.9.8.5             00001010.00001001.00001000.0000010 1\nHosts/Net: 2                     Class A, Private Internet, PtP Link RFC 3021\n-- /32\nHostroute: 10.9.8.5             00001010.00001001.00001000.00000101\nHosts/Net: 1                     Class A, Private Internet',
      surligner: ['Broadcast: 10.9.8.7', 'PtP Link RFC 3021', 'Hostroute'],
      explication: `En \`/30\`, tout suit la règle${N}: réseau \`.4\`, machines \`.5\` et \`.6\`, broadcast \`.7\`. En \`/31\`, plus de ligne Broadcast${N}: les deux adresses sont des machines, sur un lien **point à point** (deux machines seules), ce que permet la [RFC 3021](https://www.rfc-editor.org/rfc/rfc3021). En \`/32\`, une seule adresse, «${N}Hostroute${N}»${N}: une machine seule, sans réseau autour.`,
      verif: { commande: IPCALC_PETITS, attendu: '(?<![\\s\\S])-- /30\\nNetwork:\\s+10\\.9\\.8\\.4/30\\s+\\S+ 00\\nHostMin:\\s+10\\.9\\.8\\.5\\s+\\S+ 01\\nHostMax:\\s+10\\.9\\.8\\.6\\s+\\S+ 10\\nBroadcast:\\s+10\\.9\\.8\\.7\\s+\\S+ 11\\nHosts/Net:\\s+2\\s+Class A, Private Internet\\n-- /31\\nNetwork:\\s+10\\.9\\.8\\.4/31\\s+\\S+ 0\\nHostMin:\\s+10\\.9\\.8\\.4\\s+\\S+ 0\\nHostMax:\\s+10\\.9\\.8\\.5\\s+\\S+ 1\\nHosts/Net:\\s+2\\s+Class A, Private Internet, PtP Link RFC 3021\\n-- /32\\nHostroute:\\s+10\\.9\\.8\\.5\\s+\\S+\\s*\\nHosts/Net:\\s+1\\s+Class A, Private Internet\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `L'interface de NetPractice, elle, suit la règle classique. D'après l'interface, une adresse est refusée si sa partie machine est tout à 0 ou tout à 1. En \`/31\`, le seul bit de machine vaut 0 ou 1${N}: toute adresse tombe dans l'un des deux cas. En \`/32\`, il n'y a aucun bit de machine, et le test «${N}tout à 0${N}» est toujours vrai. Que \`/31\` et \`/32\` soient **toujours** refusés est une **déduction** tirée de la lecture du code de l'interface, ni testée ni observée${N}; retiens surtout qu'un lien entre deux machines demande au moins un \`/30\` si tu veux rester dans la règle du «${N}− 2${N}».`,
    },

    { type: 'titre', id: 'sur-une-interface', texte: 'Réseau ou broadcast sur une interface' },
    {
      type: 'texte',
      texte: `Peut-on donner à une interface l'adresse de réseau ou de broadcast de son propre réseau${N}? D'après l'interface (règle lue, pas testée)${N}: non, l'adresse est refusée et le message de l'interface est «${N}invalid IP address${N}». Linux, lui, ne contrôle rien. Dans le banc, sur une interface factice, essaie les deux, plus un \`/31\` et un \`/32\`. Combien de refus${N}?`,
    },
    {
      type: 'prediction',
      id: 'linux-interface',
      terminal: 'bash',
      commande: LINUX_IF,
      placeholder: 'Quatre codes de sortie, puis les adresses de d1',
      sortie: '10.60.0.0/24 exit 0\n10.61.0.255/24 exit 0\n10.62.0.0/31 exit 0\n10.63.0.1/32 exit 0\nd1               UNKNOWN        10.60.0.0/24 10.61.0.255/24 10.62.0.0/31 10.63.0.1/32',
      surligner: ['exit 0'],
      explication: `Aucun refus${N}: \`10.60.0.0/24\` est une adresse de réseau, \`10.61.0.255/24\` un broadcast, et Linux les pose sans un mot (code de sortie 0). Ne conclus pas «${N}ça passe sous Linux, donc c'est bon${N}»${N}: dans NetPractice, c'est l'interface qui juge, et elle refuse les deux premières. Avant de valider une adresse, calcule le réseau et le broadcast de son réseau et vérifie qu'elle n'est ni l'un ni l'autre.`,
      verif: { commande: LINUX_IF, attendu: '(?<![\\s\\S])10\\.60\\.0\\.0/24 exit 0\\n10\\.61\\.0\\.255/24 exit 0\\n10\\.62\\.0\\.0/31 exit 0\\n10\\.63\\.0\\.1/32 exit 0\\nd1\\s+\\S+\\s+10\\.60\\.0\\.0/24 10\\.61\\.0\\.255/24 10\\.62\\.0\\.0/31 10\\.63\\.0\\.1/32\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Deux sources, deux statuts${N}: les quatre \`exit 0\` sont **testés** (banc, iproute2 5.15). Le refus du réseau et du broadcast par l'interface est **lu** dans son code, pas exécuté${N}; le refus de \`/31\` et \`/32\` est **déduit** de cette lecture. Quand les deux divergent, c'est l'interface qui compte en soutenance.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'ex-calcul', texte: 'Réseau, broadcast, machines' },
    {
      type: 'texte',
      texte: `Sur papier, pour \`10.20.30.100/27\`${N}: écris 100 et l'octet du masque sur 8 bits, fais le ET et le OU, puis compte les machines. Ensuite seulement, vérifie avec \`bc\` (blocs de 256 − 224 = 32)${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-bc',
      terminal: 'bash',
      commande: EX_BC,
      placeholder: 'Réseau, broadcast (dernier octet), machines',
      sortie: '96\n127\n30',
      surligner: ['96', '127', '30'],
      explication: `100 = \`01100100\`, masque \`11100000\`${N}: ET → \`01100000\` = 96${N}; OU avec \`00011111\` → \`01111111\` = 127. 2⁵ − 2 = 30 machines, de \`.97\` à \`.126\`.`,
      verif: { commande: EX_BC, attendu: '(?<![\\s\\S])96\\n127\\n30\\s*(?![\\s\\S])' },
    },
    {
      type: 'prediction',
      id: 'ex-ipcalc',
      terminal: 'bash',
      commande: EX_IPCALC,
      placeholder: 'Contrôle chez toi',
      sortie: 'Network:   10.20.30.96/27       00001010.00010100.00011110.011 00000\nBroadcast: 10.20.30.127         00001010.00010100.00011110.011 11111\nHosts/Net: 30                    Class A, Private Internet',
      surligner: ['10.20.30.96/27', '10.20.30.127', '30'],
      explication: `Mêmes valeurs. Si ton calcul différait, cherche l'erreur dans l'écriture binaire de 100 (un 0 de tête oublié), pas dans \`ipcalc\`.`,
      verif: { commande: EX_IPCALC, attendu: '(?<![\\s\\S])Network:\\s+10\\.20\\.30\\.96/27\\s+00001010\\.00010100\\.00011110\\.011 00000\\nBroadcast:\\s+10\\.20\\.30\\.127\\s+00001010\\.00010100\\.00011110\\.011 11111\\nHosts/Net:\\s+30\\s+Class A, Private Internet\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ex-meme', texte: 'Voisins ou pas' },
    {
      type: 'texte',
      texte: `\`192.168.40.130/25\` et \`192.168.40.120/25\` sont-ils dans le même réseau${N}? Décide sans rien lancer (\`/25\`${N}: blocs de 128), puis contrôle${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-meme-bc',
      terminal: 'bash',
      commande: EX_MEME,
      placeholder: 'Deux débuts de bloc',
      sortie: '128\n0',
      surligner: ['128', '0'],
      explication: `130 est dans le bloc 128 à 255, 120 dans le bloc 0 à 127${N}: réseaux différents, \`.128/25\` et \`.0/25\`, même si les adresses ne diffèrent que de 10.`,
      verif: { commande: EX_MEME, attendu: '(?<![\\s\\S])128\\n0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ex-interface', texte: 'Laquelle peut aller sur une interface' },
    {
      type: 'texte',
      texte: `Toutes en \`/26\`${N}: \`10.1.1.64\`, \`10.1.1.63\`, \`10.1.1.65\`. Pour chacune, trouve à la main le réseau et le broadcast de son bloc, puis dis si l'interface de NetPractice l'accepterait. Contrôle${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-interface-ipcalc',
      terminal: 'bash',
      commande: EX_INTERFACE,
      placeholder: 'Réseau et broadcast de chacune',
      sortie: 'Network:   10.1.1.64/26         00001010.00000001.00000001.01 000000\nBroadcast: 10.1.1.127           00001010.00000001.00000001.01 111111\nNetwork:   10.1.1.0/26          00001010.00000001.00000001.00 000000\nBroadcast: 10.1.1.63            00001010.00000001.00000001.00 111111\nNetwork:   10.1.1.64/26         00001010.00000001.00000001.01 000000\nBroadcast: 10.1.1.127           00001010.00000001.00000001.01 111111',
      surligner: ['10.1.1.64/26', '10.1.1.63'],
      explication: `\`10.1.1.64\` **est** l'adresse de réseau de \`10.1.1.64/26\`${N}: refusée. \`10.1.1.63\` **est** le broadcast de \`10.1.1.0/26\`${N}: refusée. Seule \`10.1.1.65\` est une machine (bits de machine \`000001\`). Les trois se suivent, et deux tombent pile sur une frontière de bloc${N}: c'est là que se cachent les adresses interdites.`,
      verif: { commande: EX_INTERFACE, attendu: '(?<![\\s\\S])Network:\\s+10\\.1\\.1\\.64/26\\s+\\S+ 000000\\nBroadcast:\\s+10\\.1\\.1\\.127\\s+\\S+ 111111\\nNetwork:\\s+10\\.1\\.1\\.0/26\\s+\\S+ 000000\\nBroadcast:\\s+10\\.1\\.1\\.63\\s+\\S+ 111111\\nNetwork:\\s+10\\.1\\.1\\.64/26\\s+\\S+ 000000\\nBroadcast:\\s+10\\.1\\.1\\.127\\s+\\S+ 111111\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Invente tes propres adresses jouettes (dans \`10.0.0.0/8\` ou \`198.51.100.0/24\`), avec un masque au hasard entre \`/20\` et \`/30\`, et trouve réseau, broadcast et nombre de machines avec \`bc\` seul. Le [cours de Cisco sur l'adressage IP](https://www.cisco.com/c/en/us/support/docs/ip/routing-information-protocol-rip/13788-3.html) a d'autres exercices${N}; ignore ses commandes de configuration.`,
    },
  ],
  verifie: [
    {
      question: `Quels sont le réseau et le broadcast de \`10.9.8.5/30\`${N}?`,
      options: ['`10.9.8.0` et `10.9.8.255`', '`10.9.8.4` et `10.9.8.7`', '`10.9.8.5` et `10.9.8.6`', '`10.9.8.4` et `10.9.8.8`'],
      bonne: 1,
      explication: `\`/30\`${N}: blocs de 4. 5 % 4 = 1, le bloc va de 4 à 7. \`.5\` et \`.6\` sont les deux machines.`,
      revoir: 'adresse-reseau',
    },
    {
      question: `Combien de machines dans un \`/28\`${N}?`,
      options: ['16', '14', '15', '30'],
      bonne: 1,
      explication: `2^(32 − 28) = 16 adresses, moins le réseau et le broadcast${N}: 14.`,
      revoir: 'moins-deux',
    },
    {
      question: `Peut-on donner \`192.168.10.64/26\` à une interface dans NetPractice${N}?`,
      options: [
        `Oui${N}: Linux l'accepte, donc l'interface aussi`,
        `Non${N}: c'est l'adresse de réseau de \`192.168.10.64/26\``,
        `Non${N}: c'est le broadcast de \`192.168.10.0/26\``,
      ],
      bonne: 1,
      explication: `64 % 64 = 0${N}: ses six bits de machine sont à 0, c'est l'adresse de réseau. Linux l'accepterait (\`exit 0\`)${N}; d'après l'interface, elle est refusée.`,
      revoir: 'sur-une-interface',
    },
    {
      question: `\`10.0.0.1/30\` et \`10.0.0.5/30\` sont-ils dans le même réseau${N}?`,
      options: [
        `Oui${N}: les trois premiers octets sont égaux`,
        `Non${N}: leurs réseaux sont \`10.0.0.0/30\` et \`10.0.0.4/30\``,
        `Oui${N}: ils diffèrent de moins de 8`,
      ],
      bonne: 1,
      explication: `Blocs de 4${N}: 1 est dans 0 à 3, 5 dans 4 à 7. Deux réseaux différents.`,
      revoir: 'meme-reseau',
    },
    {
      question: `Que vaut la formule 2^(32 − n) − 2 pour \`/31\`, et qu'en fait l'interface de NetPractice${N}?`,
      options: [
        `0${N}; d'après la lecture de son code, elle refuse toute adresse en \`/31\` (déduit, pas testé)`,
        `2${N}; elle accepte le \`/31\` comme Linux et \`ipcalc\``,
        `1${N}; elle n'accepte qu'une adresse`,
      ],
      bonne: 0,
      explication: `2¹ − 2 = 0. Linux et \`ipcalc\` acceptent \`/31\` (RFC 3021, lien point à point)${N}; l'interface suit la règle du «${N}− 2${N}», d'après la lecture de son code.`,
      revoir: 'petits-masques',
    },
  ],
  defi: `Défi chrono${N}: en trois minutes, avec \`bc\` seulement, donne le réseau, le broadcast et le nombre de machines de \`172.16.5.200/20\`. Attention, le masque s'arrête dans le troisième octet. Hors soutenance, contrôle avec \`ipcalc\`. Question du correcteur${N}: «${N}Pourquoi “${N}− 2${N}”${N}?${N}» Réponds à voix haute, en une phrase, sans lire la page.`,
  precedent: { slug: 'masque-et-cidr', titre: 'Le masque et la notation /n' },
  suivant: { slug: 'plages-privees-reservees', titre: 'Adresses privées et réservées' },
}
