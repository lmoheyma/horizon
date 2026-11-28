// Page « Couleurs et dégradés » : matiere dans docs/ressources/fdf-carte.md, concept 8, §5.B.1, annexe A (t1.sh « couleurs t1 », t2.sh « couleurs »).
// Les sorties sont celles de l'image amd64 du banc so_long (bash 5.1, mawk) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Aucune ne lance de serveur X ni ne depend d'une duree : arithmetique du shell, printf et awk seulement.
// Regle anti-corrigé (carte §5) : les couleurs ecrites dans une carte sont converties par le SHELL, sur des litteraux (`printf '%d' 0xff`),
// jamais par un convertisseur ecrit ici (la lecture du texte hexadecimal reste une question de `lire-une-carte-fdf`). Extraire R, G, B d'UNE
// couleur avec `>>` et `& 0xFF` est une notion generale de C, montree sur des exemples. L'interpolation canal par canal est faite a la main sur
// UN exemple (rouge -> bleu, t = 0,5), verifiee par un awk d'une valeur ; pas de fonction de degrade ni de boucle le long d'un segment : la
// fraction de chaque pixel reste une question. Couleur par defaut et couleur par altitude : des questions, sans valeur imposee ni formule.
// Les octets d'un pixel dans l'image renvoient a so_long `images-et-tuiles`.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const CANAUX = `c=0x2A80FF
printf 'couleur %d\\n' $c
echo "R $(( c >> 16 & 0xFF ))  G $(( c >> 8 & 0xFF ))  B $(( c & 0xFF ))"`

const COURTES = `for c in 0xff 0xff00 0xFF0000 0xff0000 0xFFFFFF; do
	printf '%-8s %8d   R %3d  G %3d  B %3d\\n' $c $c $(( c >> 16 & 0xFF )) $(( c >> 8 & 0xFF )) $(( c & 0xFF ))
done`

const MOYENNE = `printf '0x%06X\\n' $(( 0xFF0000 / 2 ))
m=$(( (0xFF0000 + 0x0000FF) / 2 ))
printf '0x%06X   R %d  G %d  B %d\\n' $m $(( m >> 16 & 0xFF )) $(( m >> 8 & 0xFF )) $(( m & 0xFF ))`

const UN_CANAL = `awk 'BEGIN { v = 255 + (0 - 255) * 0.5; printf "%.1f -> %d\\n", v, v }'
printf '0x%02X%02X%02X\\n' 127 0 127`

const QUART = `q=$(( 0xFF0000 + (0x0000FF - 0xFF0000) / 4 ))
printf '0x%06X   R %d  G %d  B %d\\n' $q $(( q >> 16 & 0xFF )) $(( q >> 8 & 0xFF )) $(( q & 0xFF ))
awk 'BEGIN { v = 0 + (255 - 0) * 0.25; printf "%.2f -> %d\\n", v, v }'`

export const couleursEtDegrades: DocsPage = {
  projet: 'fdf',
  slug: 'couleurs-et-degrades',
  titre: 'Couleurs et dégradés',
  intro: `Après cette page, tu sauras comment trois couleurs tiennent dans un seul \`int\`, pourquoi \`0xff\` dans une carte est du bleu et pas du rouge, pourquoi la moyenne de deux couleurs prise sur l'entier donne du gris, et comment se calcule un dégradé canal par canal sur un exemple. La couleur d'un point sans couleur, la manière de répartir un dégradé le long d'un segment et une éventuelle couleur par altitude restent tes choix${N}: la page pose les questions.`,
  duree: '20 min avec les tests',
  prerequis: { slug: 'pixels-dans-une-image', titre: 'Pixels dans une image' },
  mans: ['man ./man/man3/mlx_pixel_put.3', 'man ./man/man3/mlx_new_image.3'],
  comprendre: [
    { type: 'titre', id: 'trois-octets', texte: 'Trois octets dans un int' },
    {
      type: 'texte',
      texte: `Le sujet 5.0 ne parle pas de couleur${N}: ni format, ni couleur par défaut, ni dégradé (voir la [Vue d'ensemble](/comprendre/fdf/vue-ensemble)). Ce que la MiniLibX attend, en revanche, est écrit dans la man page \`mlx_pixel_put.3\`${N}: «${N}All displayable colors can be split in 3 basic colors: red, green and blue. Three associated values, in the 0-255 range, represent how much of each color is mixed up to create the original color.${N}» Les trois valeurs occupent les trois octets de poids faible de l'\`int\`${N}: le rouge dans les bits 23 à 16, le vert dans les bits 15 à 8, le bleu dans les bits 7 à 0, «${N}the "blue" byte should always be the least significant one.${N}» En hexadécimal, deux chiffres par octet${N}: \`0xRRGGBB\`. Comment ces octets se rangent dans la mémoire d'une image (\`00ff0000\` pour le rouge, \`000000ff\` pour le bleu) est montré dans [Images et tuiles](/comprendre/so_long/images-et-tuiles).`,
    },
    {
      type: 'texte',
      texte: `Pour sortir un canal d'une couleur, on décale l'entier pour amener l'octet voulu tout en bas (\`>> 16\` pour le rouge, \`>> 8\` pour le vert), puis on garde ce seul octet avec \`& 0xFF\`. C'est du C ordinaire${N}; l'arithmétique du shell a la même syntaxe, ce qui permet de l'essayer sans compiler. La couleur \`0x2A80FF\`${N}: prédis ses trois canaux, en décimal.`,
    },
    {
      type: 'prediction',
      id: 'canaux',
      terminal: 'bash',
      commande: CANAUX,
      placeholder: 'La valeur de l\'entier, puis R, G et B',
      sortie: 'couleur 2785535\nR 42  G 128  B 255',
      surligner: ['R 42', 'B 255'],
      explication: `\`2A\` vaut 2 × 16 + 10 = 42, \`80\` vaut 128, \`FF\` vaut 255. La valeur de l'entier, elle, ne se lit pas d'un coup d'œil${N}: 42 × 65${N}536 + 128 × 256 + 255 = 2${N}785${N}535. Chaque paire de chiffres hexadécimaux est un canal${N}; c'est pour cela que les couleurs s'écrivent en hexadécimal.`,
      verif: { commande: CANAUX, attendu: '(?<![\\s\\S])couleur 2785535\\nR 42  G 128  B 255\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'deux-a-six', texte: 'De 2 à 6 chiffres' },
    {
      type: 'texte',
      texte: `Les cartes de l'intra (copies publiques) écrivent la couleur après une virgule, \`20,0xFF0000\`, et pas toujours avec six chiffres${N}: [Lire une carte .fdf](/comprendre/fdf/lire-une-carte-fdf) compte, sur \`t1.fdf\`, 16${N}969 couleurs de 2 chiffres, 8${N}928 de 4 et 14${N}103 de 6, en minuscules ici, en majuscules ailleurs. Que valent \`0xff\` et \`0xff00\`${N}? Ici, c'est le shell qui lit ces littéraux${N}: \`printf '%d'\` affiche leur valeur, les décalages leurs canaux. Prédis d'abord la couleur de chacune.`,
    },
    {
      type: 'prediction',
      id: 'chiffres',
      terminal: 'bash',
      commande: COURTES,
      placeholder: 'Pour chaque couleur, sa valeur et ses trois canaux',
      sortie: '0xff          255   R   0  G   0  B 255\n0xff00      65280   R   0  G 255  B   0\n0xFF0000 16711680   R 255  G   0  B   0\n0xff0000 16711680   R 255  G   0  B   0\n0xFFFFFF 16777215   R 255  G 255  B 255',
      surligner: ['B 255', 'G 255', '16711680'],
      explication: `\`0xff\` vaut 255, et 255 tient dans l'octet de poids faible${N}: c'est du **bleu**, \`0x0000FF\`, pas du rouge. Un nombre court se complète par des zéros **à gauche**, comme 7 s'écrit 007${N}; \`0xff00\` est donc \`0x00FF00\`, du vert. Lire \`ff\` comme «${N}les deux premiers chiffres, donc le rouge${N}» est l'erreur à ne pas faire. La casse ne change rien${N}: \`0xFF0000\` et \`0xff0000\` valent tous deux 16${N}711${N}680. Comment **ton** programme passe du texte \`"0xff"\` à 255, sans \`strtol\` (interdit), reste la question de [Lire une carte .fdf](/comprendre/fdf/lire-une-carte-fdf).`,
      verif: { commande: COURTES, attendu: '(?<![\\s\\S])0xff {10}255   R {3}0  G {3}0  B 255\\n0xff00 {6}65280   R {3}0  G 255  B {3}0\\n0xFF0000 16711680   R 255  G {3}0  B {3}0\\n0xff0000 16711680   R 255  G {3}0  B {3}0\\n0xFFFFFF 16777215   R 255  G 255  B 255\\s*(?![\\s\\S])' },
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Aucune carte relevée n'a de couleur de 3 ou 5 chiffres. Le sujet n'en dit rien, puisqu'il ne parle pas de couleur. Ce que ton programme fait d'un \`0xFFF\` ou d'un \`0xZZ\` est à décider, et à savoir dire en soutenance${N}: refus de la carte, couleur ignorée, ou valeur lue telle quelle.`,
    },

    { type: 'titre', id: 'par-defaut', texte: 'Un point sans couleur' },
    {
      type: 'texte',
      texte: `Dans \`elem-col.fdf\`, certains points sont écrits \`20,0xFF0000\`, d'autres simplement \`0\`${N}; \`42.fdf\` n'a aucune couleur. Pas de virgule, pas de couleur${N}: il en faut pourtant une pour dessiner. D'après l'image du sujet, un trait blanc est un candidat, mais aucune ligne du sujet ne fixe une couleur par défaut. C'est la tienne${N}; quelques questions pour la choisir${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `Quelle valeur${N}?`, texte: `Blanc, \`0xFFFFFF\`, comme l'image du sujet${N}? Et si ton fond n'est pas noir${N}: un point par défaut de la couleur du fond est invisible.` },
        { titre: `Où la poser${N}?`, texte: `À la lecture, dès qu'un mot n'a pas de virgule, ou au dessin, quand le point n'a rien${N}? Dans le second cas, il faut savoir qu'il n'avait rien${N}: [Une grille de hauteurs](/comprendre/fdf/grille-de-hauteurs) posait déjà la question de distinguer «${N}pas de couleur${N}» de «${N}blanc écrit dans le fichier${N}».` },
        { titre: 'Une virgule seule', texte: `\`5,\` ou \`5,0x\`${N}: aucune carte relevée n'en a. Couleur par défaut, ou carte refusée${N}? Le choix est défendable dans les deux sens, à condition de ne pas planter.` },
      ],
    },

    { type: 'titre', id: 'moyenne-entier', texte: 'La moyenne de deux entiers n\'est pas une couleur' },
    {
      type: 'texte',
      texte: `Un segment relie un point rouge, \`0xFF0000\`, à un point bleu, \`0x0000FF\`. Au milieu, on attend un violet. L'idée la plus courte${N}: faire la moyenne des deux entiers. La commande affiche d'abord la moitié de \`0xFF0000\` seule, puis cette moyenne et ses canaux. Prédis la couleur du milieu.`,
    },
    {
      type: 'prediction',
      id: 'moyenne',
      terminal: 'bash',
      commande: MOYENNE,
      placeholder: 'La moitié du rouge, puis la moyenne et ses canaux',
      sortie: '0x7F8000\n0x7F807F   R 127  G 128  B 127',
      surligner: ['0x7F8000', 'G 128'],
      explication: `Du **gris**${N}: 127, 128, 127. Le vert, absent des deux couleurs, vaut 128. La première ligne dit d'où il vient${N}: \`0xFF\` est impair, sa moitié est 127,5, et le demi qui reste ne disparaît pas${N}: il glisse dans l'octet d'en dessous, le vert, où il vaut 128. L'entier est un seul nombre${N}; diviser, multiplier, additionner font passer des bits d'un canal à l'autre. Pour un dégradé, chaque canal se calcule à part.`,
      verif: { commande: MOYENNE, attendu: '(?<![\\s\\S])0x7F8000\\n0x7F807F   R 127  G 128  B 127\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'canal-par-canal', texte: 'Canal par canal, à la main' },
    {
      type: 'texte',
      texte: `Une valeur qui va de \`a\` à \`b\` vaut, à la fraction \`t\` du chemin (0 au départ, 1 à l'arrivée), \`a + (b − a) × t\`. Pour le rouge \`0xFF0000\` vers le bleu \`0x0000FF\`, à \`t = 0,5\`, chaque canal à part${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Rouge', texte: `De 255 à 0${N}: 255 + (0 − 255) × 0,5 = 127,5.` },
        { titre: 'Vert', texte: `De 0 à 0${N}: 0, à toute fraction. Il n'y a pas de vert au départ ni à l'arrivée, il n'y en a pas en route.` },
        { titre: 'Bleu', texte: `De 0 à 255${N}: 0 + (255 − 0) × 0,5 = 127,5.` },
        { titre: 'Remettre les trois ensemble', texte: `Il faut d'abord un entier par canal${N}: 127,5 devient-il 127 ou 128${N}? Puis trois octets doivent redevenir un seul \`int\`${N}: comment, si l'extraction les a fait descendre${N}?` },
      ],
    },
    {
      type: 'texte',
      texte: `La commande vérifie **une** valeur, le rouge, avec awk (dont le \`%d\` tronque comme la conversion \`(int)\` du C), puis affiche les trois octets côte à côte en hexadécimal.`,
    },
    {
      type: 'prediction',
      id: 'un-canal',
      terminal: 'bash',
      commande: UN_CANAL,
      placeholder: 'Le rouge au milieu, puis la couleur reconstituée',
      sortie: '127.5 -> 127\n0x7F007F',
      surligner: ['127.5 -> 127', '0x7F007F'],
      explication: `\`0x7F007F\`${N}: un violet sombre, sans une trace de vert. Tronqué, 127,5 donne 127, soit \`0x7F\`${N}; arrondi, il donnerait 128 et \`0x800080\`. À l'œil, un cran sur 255 ne se voit pas${N}; en soutenance, savoir lequel tu fais et pourquoi se voit. Le reste du dégradé, c'est-à-dire **quelle** fraction donner à chaque pixel d'un segment (selon \`x\`, selon le nombre de pas, selon la longueur) et à quel moment la calculer, dépend de ta façon de [tracer un segment](/comprendre/fdf/tracer-un-segment)${N}: c'est à toi.`,
      verif: { commande: UN_CANAL, attendu: '(?<![\\s\\S])127\\.5 -> 127\\n0x7F007F\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'altitude', texte: 'Une couleur par altitude, en idée' },
    {
      type: 'texte',
      texte: `L'image du sujet semble colorer le relief selon la hauteur, et beaucoup de cartes, comme \`42.fdf\`, n'ont aucune couleur écrite${N}: colorer par altitude est une façon de les rendre lisibles. Le sujet ne l'exige pas, et son bonus ne le cite pas${N}; on le propose parfois comme «${N}one more bonus of your choice${N}», sans garantie que le correcteur l'accepte comme tel. Si tu le fais, quelques questions avant d'écrire une ligne${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `Par rapport à quoi${N}?`, texte: `Une altitude de 10 est haute sur \`42.fdf\` et basse ailleurs. Te faut-il le minimum et le maximum de la carte${N}? Et sur une carte plate, où ils sont égaux, que vaut ta fraction${N}?` },
        { titre: `Des paliers ou un dégradé${N}?`, texte: `Quelques couleurs fixes (eau, plaine, sommet) ou un passage continu${N}? Les altitudes négatives de \`10-70.fdf\` ont-elles leur couleur${N}?` },
        { titre: `Qui gagne${N}?`, texte: `Un point qui a une couleur écrite dans le fichier et une altitude${N}: laquelle l'emporte${N}?` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `\`mlx_get_data_addr\` rend aussi \`endian\`${N}: d'après \`mlx_new_image.3\`, il dit si la couleur se range dans l'image octet de poids faible en premier (0) ou en dernier (1). Au banc, il vaut 0, comme l'affiche [Images et tuiles](/comprendre/so_long/images-et-tuiles)${N}: une couleur écrite d'un bloc comme un \`int\` dans l'image suit alors l'ordre de la machine.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'au-quart', texte: 'Au quart du chemin' },
    {
      type: 'texte',
      texte: `Même segment, du rouge \`0xFF0000\` au bleu \`0x0000FF\`, à \`t = 0,25\`. La commande fait d'abord le calcul **sur l'entier** et affiche ses canaux, puis vérifie avec awk une valeur, le bleu, canal par canal. Avant de lancer, calcule à la main les trois canaux à \`t = 0,25\`, et devine ce que donnera l'entier.`,
    },
    {
      type: 'prediction',
      id: 'quart',
      terminal: 'bash',
      commande: QUART,
      placeholder: 'L\'entier au quart et ses canaux, puis le bleu canal par canal',
      sortie: '0xBF4040   R 191  G 64  B 64\n63.75 -> 63',
      surligner: ['G 64', '63.75 -> 63'],
      explication: `Sur l'entier, du vert apparaît encore (64), et le bleu (64) n'est pas celui du canal (63). Canal par canal${N}: rouge 255 − 63,75 = 191,25, vert 0, bleu 63,75${N}; en tronquant chaque valeur, \`0xBF003F\`. Si tu tronques l'écart (−63,75 devient −63) avant de l'ajouter à 255, le rouge vaut 192 et la couleur \`0xC0003F\`. Les deux se défendent, à condition d'appliquer **la même** règle aux trois canaux et de savoir la dire en soutenance. Attention au signe${N}: en C, la conversion \`(int)\` tronque vers zéro, donc −63,75 devient −63 (le rouge monte d'un cran) quand +63,75 devient 63 (le bleu descend)${N}; tronquer l'écart n'est pas arrondir. L'entier, lui, ne se défend pas.`,
      verif: { commande: QUART, attendu: '(?<![\\s\\S])0xBF4040   R 191  G 64  B 64\\n63\\.75 -> 63\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'sur-papier', texte: 'Sur papier, puis au shell' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Quatre couleurs', texte: `Donne R, G et B de \`0xff00\`, \`0x00FF00\`, \`0xFF\` et \`0x0000ff\`. Combien de couleurs différentes${N}? Contrôle avec \`printf '%d\\n'\` et les décalages de cette page.` },
        { titre: 'Du blanc au noir', texte: `Le milieu de \`0xFFFFFF\` et \`0x000000\`, canal par canal, puis sur l'entier${N}: \`printf '0x%06X\\n' $(( (0xFFFFFF + 0x000000) / 2 ))\`. Quelle couleur donne l'entier, et quel canal s'est fait voler un bit${N}?` },
        { titre: 'À l\'envers', texte: `Du bleu vers le rouge à \`t = 0,25\`${N}: quels canaux${N}? Compare avec le rouge vers le bleu à \`t = 0,75\`.` },
      ],
    },

    { type: 'titre', id: 'tes-choix', texte: 'Tes choix, par écrit' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'La couleur par défaut', texte: `Sa valeur, l'endroit où elle est posée, et comment tu distingues un point sans couleur d'un point blanc écrit, si tu en as besoin.` },
        { titre: 'Le dégradé', texte: `Quelle fraction pour chaque pixel d'un segment, tronquée ou arrondie${N}? Si les deux extrémités ont la même couleur, ton calcul donne-t-il bien cette couleur partout${N}?` },
        { titre: 'L\'altitude', texte: `Si tu colores par altitude${N}: par rapport à quoi, que fais-tu d'une carte plate, et qui gagne contre une couleur écrite. Une phrase pour chaque réponse.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Dans une carte, un point s'écrit \`3,0xff\`. Sa couleur${N}:`,
      options: [`Rouge${N}: \`ff\` est le premier octet`, `Bleu${N}: \`0xff\` vaut \`0x0000FF\``, `Blanc${N}: \`ff\` partout`],
      bonne: 1,
      explication: `Un nombre court se complète par des zéros à gauche${N}: 255 tient dans l'octet de poids faible, celui du bleu.`,
      revoir: 'deux-a-six',
    },
    {
      question: `Que vaut \`(0x2A80FF >> 8) & 0xFF\`${N}?`,
      options: ['128', '42', '255'],
      bonne: 0,
      explication: `Le décalage de 8 amène l'octet du vert, \`0x80\`, tout en bas${N}; le masque le garde seul${N}: 128.`,
      revoir: 'trois-octets',
    },
    {
      question: `La moyenne des entiers \`0xFF0000\` et \`0x0000FF\` vaut \`0x7F807F\`. Pourquoi le vert vaut-il 128${N}?`,
      options: [`Parce que le violet contient du vert`, `Parce que le demi du rouge (255 est impair) glisse dans l'octet du vert`, `Parce que \`printf\` arrondit`],
      bonne: 1,
      explication: `L'entier est un seul nombre${N}: la moitié de \`0xFF0000\` est \`0x7F8000\`. Canal par canal, le vert reste à 0.`,
      revoir: 'moyenne-entier',
    },
    {
      question: `Le milieu de \`0xFF0000\` et \`0x0000FF\`, canal par canal, en tronquant${N}:`,
      options: ['`0x7F007F`', '`0x7F807F`', '`0xFF00FF`'],
      bonne: 0,
      explication: `Rouge et bleu valent 127,5, tronqués à 127 (\`0x7F\`)${N}; le vert reste à 0.`,
      revoir: 'canal-par-canal',
    },
    {
      question: `Un point s'écrit \`5\`, sans virgule. Quelle couleur le sujet 5.0 impose-t-il${N}?`,
      options: [`Blanc, \`0xFFFFFF\``, `Noir, \`0x000000\``, `Aucune${N}: le sujet ne parle pas de couleur, la couleur par défaut est ton choix`],
      bonne: 2,
      explication: `Le sujet n'a pas une ligne sur la couleur. Son image n'est qu'une illustration${N}: elle ne fixe rien.`,
      revoir: 'par-defaut',
    },
    {
      question: `\`julia.fdf\` écrit \`0xFF0000\`, \`t1.fdf\` écrit \`0xff0000\`. Pour la MiniLibX${N}:`,
      options: [`Deux couleurs différentes`, `La même couleur, si ton programme lit les deux casses`, `Une erreur${N}: seules les majuscules sont valides`],
      bonne: 1,
      explication: `Les deux valent 16${N}711${N}680, du rouge pur. Les cartes de l'intra mêlent les casses${N}: un programme qui ne lit que \`A\`-\`F\` se trompe sur \`t1.fdf\`.`,
      revoir: 'deux-a-six',
    },
  ],
  defi: `Ton correcteur te demande de colorer en bleu tous les points d'altitude négative, ou d'inverser le sens des dégradés, sans IA. Sur \`10-70.fdf\`, combien d'endroits de ton code touches-tu${N}? Un segment entre un point négatif et un point positif devient-il un dégradé, ou change-t-il de couleur d'un coup${N}?`,
  precedent: { slug: 'pixels-dans-une-image', titre: 'Pixels dans une image' },
  suivant: { slug: 'bonus-transformations', titre: `Bonus${N}: transformations` },
}
