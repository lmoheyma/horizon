// Page « Decouper en sous-reseaux » : matiere dans docs/ressources/netpractice-carte.md, concept 6, §2.3 (ligne chevauchement de sous-reseaux), §5.C, Annexe A (sorties `chevauchement`, `decoupage 10.20.0.0/24 en /26 puis en /27`, `taille par prefixe`).
// Les sorties sont celles du banc (Ubuntu 22.04, bc 1.07.1, ipcalc 0.5 (paquet 0.42-2), Python 3.10.12) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier), sans toucher au reseau de l'hote (`--network none`).
// Anti-corrige (carte 5.C) : une seule plage jouette (10.20.0.0/24 et son /26 .64) coupee a la main, bit par bit ; `bc` pour relire, puis deux controles Python seulement, apres le calcul a la main et sur la plage de la page. Aucun « decoupeur » : pas de commande qui enumere les sous-reseaux d'un enonce, pas de recette « taille de bloc fois i ».
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const BC_BITS = `echo 'obase=2; 64; 96; 127' | bc`

const BC_COMBIEN = `echo '2^(26-24); 2^(27-24); 2^(27-26)' | bc`

const PY_DEUX = `python3 -c 'import ipaddress as i; print([str(s) for s in i.ip_network("10.20.0.64/26").subnets(new_prefix=27)])'`

const BC_ALIGNE = `echo '80 % 32; 96 % 32; 100 % 32' | bc`

const BC_FINS = `echo '64 + 64 - 1; 96 + 32 - 1' | bc`

const PY_CHEVAUCHE = `python3 -c '
import ipaddress as i
for a, b in [("10.20.0.0/25", "10.20.0.128/25"), ("10.20.0.0/24", "10.20.0.128/26"), ("10.20.0.64/26", "10.20.0.96/27")]:
    print(a, b, "chevauchent" if i.ip_network(a).overlaps(i.ip_network(b)) else "disjoints")
'`

const BC_LIEN = `echo '2^(32-30) - 2; 2^(32-29) - 2' | bc`

const EX_BITS = `echo 'obase=2; 128; 160' | bc`

const EX_ALIGNE = `echo '20 % 16; 32 % 16' | bc`

const EX_FINS = `echo '32 + 32 - 1; 48 + 16 - 1; 64 + 16 - 1' | bc`

export const decouperEnSousReseaux: DocsPage = {
  projet: 'netpractice',
  slug: 'decouper-en-sous-reseaux',
  titre: 'Découper en sous-réseaux',
  intro: `Après cette page, tu sauras couper **à la main** une plage jouette en deux moitiés, dire pourquoi un bloc commence toujours sur un multiple de sa taille, et voir d'un coup d'œil si deux plages se chevauchent. Tout se fait sur une seule plage inventée, \`10.20.0.0/24\`${N}; le reste est en questions.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'reseau-broadcast-hotes', titre: "Réseau, broadcast et nombre d'hôtes" },
  mans: ['man 1 bc', 'man 1 ipcalc'],
  comprendre: [
    { type: 'titre', id: 'un-bit-de-plus', texte: `Un bit de masque en plus${N}: deux moitiés` },
    {
      type: 'texte',
      texte: `Découper un réseau, c'est **allonger son masque**. Chaque bit qu'on ajoute au masque est un bit qu'on prend à la partie machine pour en faire un bit de réseau. Ce bit peut valoir 0 ou 1${N}: le réseau de départ se coupe en **deux** moitiés égales, l'une où ce bit vaut 0, l'autre où il vaut 1. C'est l'idée de la [RFC 950](https://www.rfc-editor.org/rfc/rfc950), qui a introduit le masque de sous-réseau.`,
    },
    {
      type: 'texte',
      texte: `Prends le réseau jouet \`10.20.0.64/26\`. La [page précédente](/comprendre/netpractice/reseau-broadcast-hotes) a montré qu'il va de \`.64\` à \`.127\`${N}: dans le dernier octet, les 2 premiers bits (\`01\`) sont du réseau, les 6 autres de la machine. Coupe-le en \`/27\` sur papier${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Écrire le début du réseau', texte: `64 = \`01 000000\`${N}: deux bits de réseau, puis six bits de machine à 0.` },
        { titre: 'Prendre un bit de plus', texte: `En \`/27\`, le troisième bit de l'octet passe côté réseau. Il vaut 0 ou 1${N}: \`010 00000\` ou \`011 00000\`.` },
        { titre: 'Revenir en décimal', texte: `\`01000000\` = 64 et \`01100000\` = 64 + 32 = 96. Les deux moitiés sont \`10.20.0.64/27\` et \`10.20.0.96/27\`, de 32 adresses chacune.` },
        { titre: 'Trouver les fins', texte: `La première moitié s'arrête juste avant la seconde, à \`.95\`. La seconde finit là où finissait le \`/26\`, à \`.127\` (\`011 11111\`).` },
      ],
    },
    {
      type: 'texte',
      texte: `Relis les trois octets en binaire avec \`bc\`. Combien de chiffres par ligne, et lequel change entre les deux premières${N}?`,
    },
    {
      type: 'prediction',
      id: 'bc-bits',
      terminal: 'bash',
      commande: BC_BITS,
      placeholder: 'Trois nombres en binaire',
      sortie: '1000000\n1100000\n1111111',
      surligner: ['1000000', '1100000'],
      explication: `Sept chiffres${N}: \`bc\` n'écrit pas le 0 de tête, complète à \`01000000\`, \`01100000\`, \`01111111\`. Entre 64 et 96, un seul bit change, celui de valeur 32${N}: c'est le bit que le \`/27\` a pris à la machine.`,
      verif: { commande: BC_BITS, attendu: '(?<![\\s\\S])1000000\\n1100000\\n1111111\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Chaque bit ajouté double le nombre de morceaux. De \`/24\` à \`/26\`, on ajoute deux bits${N}: chacun coupe en deux ce que le précédent a laissé. De \`/24\` à \`/27\`, trois bits. Prédis les trois lignes${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-combien',
      terminal: 'bash',
      commande: BC_COMBIEN,
      placeholder: 'Trois nombres de morceaux',
      sortie: '4\n8\n2',
      surligner: ['4', '8', '2'],
      explication: `\`10.20.0.0/24\` donne 4 morceaux en \`/26\` (deux bits${N}: 00, 01, 10, 11) et 8 en \`/27\`. Un \`/26\` donne 2 \`/27\`${N}: c'est la coupe faite plus haut. Le nombre de morceaux ne dit pas **où** ils commencent${N}; pour ça, il faut écrire les bits.`,
      verif: { commande: BC_COMBIEN, attendu: '(?<![\\s\\S])4\\n8\\n2\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Python et \`ipcalc\` sont **interdits en soutenance**${N}: «${N}The use of a simple calculator such as bc is tolerated, but it will be the limit.${N}» La commande suivante sert seulement à **contrôler** chez toi une coupe déjà faite sur papier, et seulement sur la plage de cette page.`,
    },
    {
      type: 'texte',
      texte: `Tu as trouvé deux moitiés à la main. Python sait couper un réseau donné (\`subnets\`)${N}; écris d'abord les deux réseaux qu'il doit afficher, puis lance${N}:`,
    },
    {
      type: 'prediction',
      id: 'py-deux',
      terminal: 'bash',
      commande: PY_DEUX,
      placeholder: 'Une liste de deux réseaux',
      sortie: "['10.20.0.64/27', '10.20.0.96/27']",
      surligner: ['10.20.0.64/27', '10.20.0.96/27'],
      explication: `Mêmes deux moitiés. Si ta seconde moitié commençait ailleurs qu'à \`.96\`, reprends l'écriture binaire de 64${N}: c'est presque toujours le 0 de tête oublié, qui décale le bit pris à la machine.`,
      verif: { commande: PY_DEUX, attendu: "(?<![\\s\\S])\\['10\\.20\\.0\\.64/27', '10\\.20\\.0\\.96/27'\\]\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'alignement', texte: `Alignement${N}: un bloc commence sur un multiple de sa taille` },
    {
      type: 'texte',
      texte: `L'adresse de réseau a **tous ses bits de machine à 0**. Un \`/27\` a 5 bits de machine${N}: les 5 derniers bits de son début valent \`00000\`. Or un nombre dont les 5 derniers bits valent 0 est un multiple de 2⁵ = 32. Un bloc de 32 adresses ne peut donc commencer que sur un multiple de 32 dans l'octet (0, 32, 64…), jamais à 80 ni à 100. C'est l'**alignement**${N}: un bloc de taille 2^k commence toujours sur un multiple de 2^k.`,
    },
    {
      type: 'texte',
      texte: `Un étudiant veut placer un \`/27\` à \`10.20.0.80\`. Écris 80 en binaire (\`01010000\`)${N}: les 5 derniers bits sont-ils à 0${N}? Décide, puis contrôle avec le reste de la division par 32, pour 80, 96 et 100${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-aligne',
      terminal: 'bash',
      commande: BC_ALIGNE,
      placeholder: 'Trois restes',
      sortie: '16\n0\n4',
      surligner: ['16', '0', '4'],
      explication: `80 % 32 = 16${N}: le bit de valeur 16 est à 1 dans \`010 10000\`, donc \`10.20.0.80\` n'est pas un début de \`/27\`${N}; c'est une machine du bloc \`.64/27\`. Seul 96 donne un reste nul. Un bloc «${N}à cheval${N}», de \`.80\` à \`.111\`, n'existe pas${N}: aucun masque ne le décrit.`,
      verif: { commande: BC_ALIGNE, attendu: '(?<![\\s\\S])16\\n0\\n4\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `L'alignement a une conséquence que la suite utilise${N}: deux blocs alignés ne peuvent pas se recouvrir «${N}à moitié${N}». Ou bien l'un est **entièrement dans** l'autre, ou bien ils sont **disjoints**. Pourquoi${N}? Coupe le grand bloc en deux, puis chaque moitié en deux, et ainsi de suite jusqu'à la taille du petit${N}: les morceaux obtenus sont **tous** les blocs alignés de cette taille dans le grand. Si le petit bloc est l'un d'eux, il est entièrement dedans${N}; sinon, il est entièrement dehors. Il n'a aucun moyen de dépasser d'un bord.`,
    },

    { type: 'titre', id: 'chevauchement', texte: 'Voir un chevauchement' },
    {
      type: 'texte',
      texte: `Deux plages **se chevauchent** si une adresse appartient aux deux. Pour le voir, écris chaque plage comme un intervalle${N}: son début (l'adresse de réseau) et sa fin (début + taille − 1). Prends \`10.20.0.64/26\` (taille 64) et \`10.20.0.96/27\` (taille 32). Calcule les deux fins de tête, puis vérifie${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-fins',
      terminal: 'bash',
      commande: BC_FINS,
      placeholder: 'Deux fins de bloc',
      sortie: '127\n127',
      surligner: ['127'],
      explication: `\`.64\` à \`.127\` et \`.96\` à \`.127\`${N}: le second est **dedans**, c'est la seconde moitié trouvée plus haut. Les deux se chevauchent. Donner \`10.20.0.64/26\` à un lien et \`10.20.0.96/27\` à un autre, c'est donner les adresses \`.96\` à \`.127\` à deux liens à la fois.`,
      verif: { commande: BC_FINS, attendu: '(?<![\\s\\S])127\\n127\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Fais de même sur papier pour deux autres paires de la plage, avant de lancer le contrôle${N}: \`10.20.0.0/25\` et \`10.20.0.128/25\`${N}; \`10.20.0.0/24\` et \`10.20.0.128/26\`. Pour chaque paire, écris les deux intervalles et décide${N}: chevauchent ou disjoints${N}?`,
    },
    {
      type: 'prediction',
      id: 'py-chevauche',
      terminal: 'bash',
      commande: PY_CHEVAUCHE,
      placeholder: 'Trois verdicts',
      sortie: '10.20.0.0/25 10.20.0.128/25 disjoints\n10.20.0.0/24 10.20.0.128/26 chevauchent\n10.20.0.64/26 10.20.0.96/27 chevauchent',
      surligner: ['disjoints', 'chevauchent'],
      explication: `\`.0\` à \`.127\` et \`.128\` à \`.255\`${N}: côte à côte, sans adresse commune. \`.0\` à \`.255\` contient \`.128\` à \`.191\`${N}: le \`/24\` englobe tout ce qu'il touche. Dans les trois cas, un des deux est dedans ou ils sont disjoints${N}; jamais un recouvrement partiel, comme annoncé par l'alignement.`,
      verif: { commande: PY_CHEVAUCHE, attendu: '(?<![\\s\\S])10\\.20\\.0\\.0/25 10\\.20\\.0\\.128/25 disjoints\\n10\\.20\\.0\\.0/24 10\\.20\\.0\\.128/26 chevauchent\\n10\\.20\\.0\\.64/26 10\\.20\\.0\\.96/27 chevauchent\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le piège le plus courant n'est pas un calcul faux, c'est un **masque plus court** que prévu${N}: un \`/24\` posé sur un lien «${N}mange${N}» tous les petits blocs de la même plage. Avant de valider deux plages, écris leurs deux intervalles et regarde si l'un contient l'autre. L'intervalle marche aussi quand le masque s'arrête dans le troisième octet${N}: \`10.20.2.0/23\` va de \`10.20.2.0\` à \`10.20.3.255\` (blocs de 2 sur le troisième octet, calcul de la [page sur le réseau et le broadcast](/comprendre/netpractice/reseau-broadcast-hotes)).`,
    },

    { type: 'titre', id: 'un-lien-un-reseau', texte: 'Un lien, un réseau' },
    {
      type: 'texte',
      texte: `Pourquoi découper${N}? Parce que chaque **lien** (un câble entre deux machines, ou toutes les machines d'un même switch) forme **un** réseau, et que deux liens différents ne doivent pas se chevaucher. Sinon, une adresse de la zone commune appartiendrait aux deux liens, et une machine ne saurait plus de quel côté l'envoyer. Les [switchs et routeurs](/comprendre/netpractice/switch-et-routeur) ont leur page${N}; retiens ici qu'à chaque lien correspond un bloc à lui.`,
    },
    {
      type: 'texte',
      texte: `La taille d'un bloc se choisit d'après le nombre d'interfaces du lien, **plus deux** (le réseau et le broadcast). Un lien de 3 interfaces tient-il dans un \`/30\`${N}? Dans un \`/29\`${N}? Prédis le nombre de machines de chacun${N}:`,
    },
    {
      type: 'prediction',
      id: 'bc-lien',
      terminal: 'bash',
      commande: BC_LIEN,
      placeholder: 'Machines en /30, machines en /29',
      sortie: '2\n6',
      surligner: ['2', '6'],
      explication: `\`/30\`${N}: 2 machines, trop peu pour 3 interfaces. \`/29\`${N}: 6, ça tient, avec de la place en trop. Un bloc trop grand n'est pas faux, mais il occupe une plus grande part de la plage et laisse moins de place aux autres liens.`,
      verif: { commande: BC_LIEN, attendu: '(?<![\\s\\S])2\\n6\\s*(?![\\s\\S])' },
    },
  ],
  essaie: [
    { type: 'titre', id: 'ex-moities', texte: "L'autre moitié" },
    {
      type: 'texte',
      texte: `Sur papier${N}: coupe \`10.20.0.128/26\` en deux \`/27\`. Écris 128 sur 8 bits, repère les 2 bits de réseau, prends le troisième, et donne les deux débuts et les deux fins. Ensuite seulement, relis les deux débuts en binaire${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-bits',
      terminal: 'bash',
      commande: EX_BITS,
      placeholder: 'Deux débuts en binaire',
      sortie: '10000000\n10100000',
      surligner: ['10000000', '10100000'],
      explication: `\`10 0 00000\` = 128 et \`10 1 00000\` = 160${N}: les moitiés sont \`10.20.0.128/27\` (\`.128\` à \`.159\`) et \`10.20.0.160/27\` (\`.160\` à \`.191\`). Ici, huit chiffres${N}: le premier bit vaut 1, \`bc\` n'a rien à omettre.`,
      verif: { commande: EX_BITS, attendu: '(?<![\\s\\S])10000000\\n10100000\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ex-aligne', texte: 'Un /28 à .20' },
    {
      type: 'texte',
      texte: `Un \`/28\` peut-il commencer à \`10.20.0.20\`${N}? Et à \`10.20.0.32\`${N}? Combien de bits de machine a un \`/28\`, et que doivent valoir les derniers bits de son début${N}? Décide sans rien lancer, puis contrôle${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-aligne-bc',
      terminal: 'bash',
      commande: EX_ALIGNE,
      placeholder: 'Deux restes',
      sortie: '4\n0',
      surligner: ['4', '0'],
      explication: `Un \`/28\` a 4 bits de machine, son début est un multiple de 16. 20 = \`0001 0100\`${N}: le bit de valeur 4 est à 1, reste 4, refusé. 32 = \`0010 0000\`${N}: reste 0, accepté. \`10.20.0.20\` est une machine du bloc \`.16/28\`.`,
      verif: { commande: EX_ALIGNE, attendu: '(?<![\\s\\S])4\\n0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'ex-chevauche', texte: 'Dedans, à côté' },
    {
      type: 'texte',
      texte: `Trois plages${N}: \`10.20.0.32/27\`, \`10.20.0.48/28\`, \`10.20.0.64/28\`. Écris l'intervalle de chacune et dis quelles paires se chevauchent. Puis contrôle les trois fins${N}:`,
    },
    {
      type: 'prediction',
      id: 'ex-fins',
      terminal: 'bash',
      commande: EX_FINS,
      placeholder: 'Trois fins',
      sortie: '63\n63\n79',
      surligner: ['63', '79'],
      explication: `\`.32\` à \`.63\`, \`.48\` à \`.63\`, \`.64\` à \`.79\`. Le \`.48/28\` est **dans** le \`.32/27\`${N}: chevauchement. Le \`.64/28\` commence juste après \`.63\`${N}: disjoint des deux autres. Pour poser les trois sur des liens différents, il faut renoncer à l'un des deux premiers.`,
      verif: { commande: EX_FINS, attendu: '(?<![\\s\\S])63\\n63\\n79\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'astuce',
      texte: `Invente ta propre plage dans \`10.0.0.0/8\` ou \`198.51.100.0/24\`, coupe-la sur papier en deux, puis coupe une des moitiés encore en deux, et dessine les morceaux sur une règle de 0 à 255. Quand le dessin est fait, et seulement là, contrôle une paire avec \`overlaps\` comme plus haut.`,
    },
  ],
  verifie: [
    {
      question: `\`10.20.0.0/24\` découpé en \`/27\`${N}: combien de blocs${N}?`,
      options: ['4', '8', '16', '32'],
      bonne: 1,
      explication: `Trois bits ajoutés (24 → 27), chacun double le nombre de morceaux${N}: 2³ = 8 blocs de 32 adresses.`,
      revoir: 'un-bit-de-plus',
    },
    {
      question: `Un \`/28\` peut-il commencer à \`.20\`${N}?`,
      options: [
        `Oui${N}: n'importe quelle adresse peut être un début de réseau`,
        `Oui${N}: 20 est pair`,
        `Non${N}: un début de \`/28\` est un multiple de 16, et 20 % 16 = 4`,
      ],
      bonne: 2,
      explication: `4 bits de machine, tous à 0 au début du bloc${N}: le début est un multiple de 2⁴ = 16. \`.20\` est une machine de \`.16/28\`.`,
      revoir: 'alignement',
    },
    {
      question: `\`192.168.4.0/23\` contient-il \`192.168.5.10\`${N}?`,
      options: [
        `Oui${N}: un \`/23\` couvre \`192.168.4.0\` à \`192.168.5.255\``,
        `Non${N}: le troisième octet diffère`,
        `Non${N}: un \`/23\` s'arrête à \`192.168.4.255\``,
      ],
      bonne: 0,
      explication: `\`/23\`${N}: le masque s'arrête dans le troisième octet, blocs de 2 sur cet octet. 4 est un multiple de 2, la taille du bloc${N}: le bloc couvre 4 et 5.`,
      revoir: 'chevauchement',
    },
    {
      question: `Trois interfaces sur un lien${N}: quel masque donne le plus petit bloc qui convient${N}?`,
      options: ['`/30`', '`/29`', '`/31`', '`/28`'],
      bonne: 1,
      explication: `\`/30\`${N}: 4 − 2 = 2 machines, trop peu. \`/29\`${N}: 8 − 2 = 6, ça tient. \`/28\` tient aussi, mais son bloc (16) est plus grand.`,
      revoir: 'un-lien-un-reseau',
    },
    {
      question: `Deux blocs alignés peuvent-ils se recouvrir «${N}à moitié${N}» (chacun dépasse de l'autre)${N}?`,
      options: [
        `Oui, c'est le cas le plus courant`,
        `Non${N}: soit l'un est dans l'autre, soit ils sont disjoints`,
        `Seulement si les deux masques sont égaux`,
      ],
      bonne: 1,
      explication: `En coupant le grand bloc en deux, encore et encore, on obtient tous les blocs alignés plus petits qu'il contient${N}: le petit bloc est l'un d'eux, ou il est dehors. Avec deux masques égaux, deux blocs alignés sont identiques ou disjoints.`,
      revoir: 'alignement',
    },
  ],
  defi: `Défi chrono${N}: trois liens jouets de 2, 5 et 20 machines, dans \`10.50.0.0/24\`${N}: propose trois plages sans chevauchement, en trois minutes, avec un papier et \`bc\` seulement. Pour chaque plage, écris son intervalle. Hors soutenance, contrôle tes trois paires avec \`overlaps\`. Question du correcteur${N}: «${N}Pourquoi le lien de 5 machines ne peut-il pas être un \`/30\`${N}?${N}» Réponds à voix haute, en une phrase, sans lire la page.`,
  precedent: { slug: 'plages-privees-reservees', titre: 'Adresses privées et réservées' },
  suivant: { slug: 'switch-et-routeur', titre: 'Switch et routeur' },
}
