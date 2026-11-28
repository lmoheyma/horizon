// Page « Des itérations aux couleurs » : matiere dans docs/ressources/fract-ol-carte.md, concept 6, §5 (pas de lien Wikipedia, pas de formule de lissage).
// Les sorties sont celles de l'image amd64 du banc so_long, partage (mawk 1.3.4, bash 5.1) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5, ruling du controleur) : la profondeur se montre sur des points dont le rang de sortie vient de la page
// iteration-et-echappement (c = 1 -> z3, c = 0.5 -> z5, c = 0.26 -> z30), jamais comme une etape du programme ; un degrade se calcule a la main,
// composante par composante, sur deux exemples, chaque `awk` calcule UNE couleur avec des nombres litteraux. Aucune fonction de palette, aucun
// tableau de palette, aucune formule de lissage, aucune image calculee ; la couleur des points dedans reste une question ; le max 50 est un exemple.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

// Une couleur : 60 % du chemin de 0x000080 a 0xFFFFFF (c = 0.26, sorti a z30, max 50), une composante par champ.
const SOIXANTE = `awk 'BEGIN { printf "%02X%02X%02X\\n", 255 * 30 / 50, 255 * 30 / 50, 128 + 127 * 30 / 50 }'`

const SOIXANTE_SORTIE = '9999CC'

// Les trois octets ranges dans un seul entier (la relecture d'un octet reste une question papier).
const RANGER = `printf '%06X\\n' $(( (153 << 16) | (153 << 8) | 204 ))`

const RANGER_SORTIE = '9999CC'

// Une couleur : la moitie du chemin de 0x000080 a 0xFFFFFF.
const MOITIE = `awk 'BEGIN { printf "%02X%02X%02X\\n", 255 / 2, 255 / 2, 128 + 127 / 2 }'`

const MOITIE_SORTIE = '7F7FBF'

// Une couleur : le meme c = 0.26 (z30), avec un max de 100 au lieu de 50.
const CENT = `awk 'BEGIN { printf "%02X%02X%02X\\n", 255 * 30 / 100, 255 * 30 / 100, 128 + 127 * 30 / 100 }'`

const CENT_SORTIE = '4C4CA6'

export const iterationsEtCouleurs: DocsPage = {
  projet: 'fract-ol',
  slug: 'iterations-et-couleurs',
  titre: 'Des itérations aux couleurs',
  intro: `Après cette page, tu sauras ce que peut vouloir dire «${N}reveal the depth${N}» pour un point qui s'échappe, calculer à la main une couleur entre deux autres, composante par composante, et la ranger dans un entier \`0xRRGGBB\`. Tu sauras aussi pourquoi la couleur d'un point change quand le nombre maximum de tours change, d'où viennent les bandes de couleur, et que la couleur des points qui ne s'échappent jamais est une décision à prendre.`,
  duree: '20 min avec les calculs à la main',
  prerequis: { slug: 'iteration-et-echappement', titre: "Itérer et s'échapper" },
  mans: ['man ./man/man3/mlx_pixel_put.3'],
  comprendre: [
    { type: 'titre', id: 'profondeur', texte: 'Ce que « depth » peut vouloir dire' },
    {
      type: 'texte',
      texte: `Le sujet, en VI.1${N}: «${N}You must use at least a few colors to reveal the depth of each fractal. Experimenting with psychedelic effects is encouraged.${N}» Il ne dit pas ce qu'est la «${N}depth${N}». La lecture habituelle, que montrent les images de référence, tient en une idée${N}: un point qui s'échappe a une **profondeur**, le rang où son module dépasse 2 pour la première fois.`,
    },
    {
      type: 'texte',
      texte: `Tu as déjà ces rangs, calculés à la page [Itérer et s'échapper](/comprendre/fract-ol/iteration-et-echappement)${N}: pour Mandelbrot, c = 1 sort à z₃ (|z₃| = 5), c = 0.5 sort à z₅, c = 0.26 sort à z₃₀ et c = 0.251 à z₉₇. Quatre points qui s'échappent tous, mais pas à la même vitesse${N}: c = 1 est loin du bord, c = 0.251 en est tout près. Leur donner quatre couleurs différentes, c'est une façon de rendre visible cette différence. Les points c = -1, c = i et c = -2, eux, n'ont pas de rang de sortie${N}: ils vont jusqu'au maximum de tours sans dépasser 2. Ils ont leur section plus bas.`,
    },
    {
      type: 'texte',
      texte: `Une précision de vocabulaire avant d'aller plus loin${N}: c = 1 sort au rang 3, après avoir calculé trois termes, z₁, z₂ et z₃. Que tu comptes «${N}3${N}» ou «${N}4${N}» (en comptant z₀) n'a pas d'importance, tant que tu comptes pareil partout. Dans toute la page, la profondeur est le rang du premier terme qui dépasse 2.`,
    },

    { type: 'titre', id: 'rrggbb', texte: 'Une couleur, trois octets' },
    {
      type: 'texte',
      texte: `Ce qu'est une couleur pour la MiniLibX, tu l'as vu dans so_long${N}: un entier \`0xRRGGBB\`, un octet pour le rouge, un pour le vert, un pour le bleu, le bleu en poids faible ([Images et tuiles](/comprendre/so_long/images-et-tuiles)). Chaque composante va de 0 (\`00\`) à 255 (\`FF\`). Deux couleurs servent dans toute la page${N}: un bleu marine, \`0x000080\` (rouge 0, vert 0, bleu 128), et le blanc, \`0xFFFFFF\` (255, 255, 255).`,
    },
    {
      type: 'texte',
      texte: `Ce qui est nouveau ici, c'est d'en **fabriquer** une. Une couleur entre le marine et le blanc ne se calcule pas sur l'entier \`0x000080\` tout entier, mais sur ses trois composantes, chacune de son côté${N}: un rouge entre 0 et 255, un vert entre 0 et 255, un bleu entre 128 et 255. Puis on range les trois octets dans un seul entier.`,
    },

    { type: 'titre', id: 'degrade', texte: 'Un dégradé, à la main' },
    {
      type: 'texte',
      texte: `Un **dégradé** (gradient) entre deux couleurs, c'est choisir une couleur à une certaine fraction du chemin${N}: à 0, la première${N}; à 1, la seconde${N}; entre les deux, chaque composante avance de la même fraction de son propre écart. Prends un exemple, et un seul${N}: le point c = 0.26, sorti à z₃₀, avec un maximum de 50 tours (une valeur d'exemple, pas un conseil). 30 sur 50, c'est 0.6${N}: 60 % du chemin du marine vers le blanc.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le rouge', texte: `De 0 à 255, un écart de 255. 60 % de 255${N}: 255 × 30 / 50 = **153**, soit \`99\` en hexadécimal (9 × 16 + 9).` },
        { titre: 'Le vert', texte: `Le même écart, de 0 à 255${N}: **153** aussi, \`99\`.` },
        { titre: 'Le bleu', texte: `De 128 à 255, un écart de 127 seulement. 60 % de 127${N}: 127 × 30 / 50 = 76.2. En partant de 128${N}: 128 + 76.2 = 204.2, qu'on tronque à **204**, soit \`CC\` (12 × 16 + 12).` },
        { titre: 'La couleur', texte: `Rouge \`99\`, vert \`99\`, bleu \`CC\`${N}: **\`0x9999CC\`**, un bleu-gris clair. Le bleu a fait moins de chemin que les deux autres, parce qu'il partait de plus haut.` },
      ],
    },
    {
      type: 'texte',
      texte: `Pour contrôler ta feuille, une ligne d'\`awk\`, qui calcule cette couleur-là et aucune autre${N}: les trois composantes, écrites en nombres, chacune affichée sur deux chiffres hexadécimaux. Le \`printf\` de \`awk\` tronque les décimales, comme ta troncature à la main. Note l'ordre des opérations${N}: 255 × 30, **puis** divisé par 50 (la division entière de la page [Du pixel au plan complexe](/comprendre/fract-ol/du-pixel-au-plan) guette en C).`,
    },
    {
      type: 'prediction',
      id: 'soixante',
      terminal: 'bash',
      commande: SOIXANTE,
      placeholder: 'Les trois octets de la couleur à 60 % du chemin, de 0x000080 vers 0xFFFFFF',
      sortie: SOIXANTE_SORTIE,
      surligner: ['9999CC'],
      explication: `Les trois octets des étapes. Si tu as trouvé \`9999FF\` ou \`999999\`, regarde le bleu${N}: il ne part pas de 0 mais de 128, et il ne parcourt que 127. Si tu as trouvé sept chiffres, \`9999119\`, tu as pris 60 % de 255 pour le bleu au lieu de 60 % de 127${N}: 128 + 153 = 281, soit \`119\` en hexadécimal, ne tient même plus dans un octet. Chaque composante a son point de départ et son écart.`,
      verif: { commande: SOIXANTE, attendu: exacte(SOIXANTE_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Reste à ranger les trois octets dans un entier. Le rouge doit finir deux octets plus haut que le bleu, le vert un octet plus haut${N}: un décalage à gauche de 16 bits, puis de 8, et un «${N}ou${N}» bit à bit pour les réunir, les mêmes opérateurs qu'en C. Prédis l'entier obtenu à partir de 153, 153 et 204.`,
    },
    {
      type: 'prediction',
      id: 'ranger',
      terminal: 'bash',
      commande: RANGER,
      placeholder: 'L\'entier qui range 153, 153 et 204',
      sortie: RANGER_SORTIE,
      surligner: ['9999CC'],
      explication: `\`153 << 16\` vaut \`0x990000\`, \`153 << 8\` vaut \`0x009900\`, et 204 vaut \`0x0000CC\`${N}: le «${N}ou${N}» les superpose sans qu'ils se gênent, puisque chacun occupe son octet. En C, le résultat se range dans un \`int\` (ou un \`unsigned int\`). Si un octet dépasse 255 (le 281 de l'erreur ci-dessus, \`0x119\`), son bit en trop tombe dans l'octet voisin, et ce qui reste du bleu, \`0x19\`, est presque nul${N}: \`0x999919\`, bien plus foncé que prévu. Question pour ta feuille, sans commande${N}: comment retrouverais-tu le vert à partir de \`0x9999CC\`${N}?`,
      verif: { commande: RANGER, attendu: exacte(RANGER_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Fais maintenant c = 1 (sorti à z₃) et c = 0.5 (sorti à z₅) avec le même maximum de 50, sur ta feuille. 3 / 50 et 5 / 50, c'est 6 % et 10 % du chemin${N}: rouge 15 contre 25. Les deux points sont très différents (l'un sort en trois tours, l'autre en cinq), mais leurs couleurs presque identiques, deux marines à peine éclaircis. Un dégradé en proportion n'est donc qu'un choix parmi d'autres${N}: plusieurs couleurs-repères au lieu de deux, une proportion qui n'est pas une droite, une petite liste de couleurs qui se répète. Lequel montre le mieux la profondeur, c'est à toi d'essayer.`,
    },

    { type: 'titre', id: 'dedans', texte: 'Les points qui ne sortent jamais' },
    {
      type: 'texte',
      texte: `c = -1, c = i, c = -2 ne s'échappent jamais. Au maximum de tours, aucun n'a dépassé 2${N}: c'est tout ce qu'on sait d'eux${N}; ils ont tous la même «${N}profondeur${N}», le maximum lui-même, qu'on soit au centre de l'ensemble ou tout près du bord. Rien ne dit quelle couleur leur donner${N}: c'est un choix.`,
    },
    {
      type: 'texte',
      texte: `Avant de choisir, regarde ce que donnerait le dégradé de la section précédente si tu l'appliquais aussi à eux. Au maximum, 50 sur 50, c'est 100 % du chemin${N}: du blanc. Et c = 0.251, sorti à z₉₇ avec un maximum de 100${N}: 97 %, presque blanc aussi. Questions${N}: veux-tu que les points de l'ensemble aient la même couleur que ceux qui en sortent tout juste${N}? Si non, laquelle leur donner, et pourquoi beaucoup d'images de référence les montrent en noir${N}? Une réponse que tu sais justifier vaut mieux que le noir par habitude.`,
    },

    { type: 'titre', id: 'maximum', texte: 'La même couleur dépend du maximum' },
    {
      type: 'texte',
      texte: `Dans le dégradé ci-dessus, la fraction était «${N}rang de sortie sur maximum${N}». Le rang de c = 0.26 ne bouge pas (z₃₀), mais si le maximum passe de 50 à 100, la fraction tombe de 0.6 à 0.3, et la couleur change, alors que le point est le même. Tu la calcules dans Essaie.`,
    },
    {
      type: 'texte',
      texte: `Et si le maximum descend à 20${N}? À la page [Itérer et s'échapper](/comprendre/fract-ol/iteration-et-echappement), c = 0.26 était alors classé borné${N}: il n'a pas de rang de sortie, il prend la couleur des points dedans. C'est l'explication de la plainte classique «${N}après quelques crans de zoom, tout est devenu noir${N}» (si le noir est ton choix pour l'ensemble)${N}: plus on zoome près du bord, plus les points y sont lents à sortir, et un maximum qui suffisait pour la vue de départ ne suffit plus. Rien n'est cassé dans les couleurs${N}; c'est le maximum qui est trop petit pour cette zone.`,
    },

    { type: 'titre', id: 'bandes', texte: 'Pourquoi des bandes' },
    {
      type: 'texte',
      texte: `Un rang de sortie est un **entier**. Entre les points qui sortent à z₂₉ et ceux qui sortent à z₃₀, il n'existe aucun point qui sort «${N}à z₂₉ et demi${N}». Avec le dégradé et le maximum 50${N}: le rouge vaut 255 × 29 / 50 = 147.9, tronqué à 147, pour l'un, et 153 pour l'autre. Aucune valeur entre les deux. Tous les points d'un même rang ont exactement la même couleur, et d'un rang au suivant la couleur saute d'un cran.`,
    },
    {
      type: 'texte',
      texte: `À l'écran, ces zones de même rang forment des **bandes** qui entourent l'ensemble, comme les lignes de niveau d'une carte. Avec un maximum petit et deux couleurs, chaque saut est grand et les bandes se voient nettement${N}; avec une petite liste de couleurs qui se répète, elles deviennent des anneaux francs. Ce n'est pas un défaut${N}: c'est l'information elle-même, un entier par point.`,
    },
    {
      type: 'texte',
      texte: `Remarque pourtant que le rang ne dit pas tout. c = 1 sort avec |z₃| = 5, c = 0.26 avec |z₃₀| ≈ 3.999${N}: l'un a dépassé 2 de loin, l'autre de moins. Des colorations dites **lissées** (smooth coloring) se servent de ce genre d'écart pour placer un point entre deux rangs et effacer les bandes. Le sujet ne les demande pas, et cette page ne les décrit pas plus${N}: si tu t'y intéresses après avoir rendu des bandes qui te conviennent, c'est une lecture à faire seul, et une formule à savoir démontrer en soutenance.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Le bonus «${N}Make the color range shift${N}» porte sur la palette, pas sur le calcul des rangs${N}: ce qu'il demande est dans [Bonus](/comprendre/fract-ol/bonus).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'moitie', texte: 'À mi-chemin' },
    {
      type: 'texte',
      texte: `Sur ta feuille${N}: la couleur à la moitié du chemin entre \`0x000080\` et \`0xFFFFFF\`, composante par composante, en tronquant. Puis la même en arrondissant au plus proche${N}: qu'est-ce qui change, et le verrais-tu à l'écran${N}?`,
    },
    {
      type: 'prediction',
      id: 'moitie-calcul',
      terminal: 'bash',
      commande: MOITIE,
      placeholder: 'Les trois octets de la couleur à mi-chemin, en tronquant',
      sortie: MOITIE_SORTIE,
      surligner: ['7F7FBF'],
      explication: `Rouge et vert${N}: 255 / 2 = 127.5, tronqué à 127, \`7F\`. Bleu${N}: 128 + 127 / 2 = 191.5, tronqué à 191, \`BF\`. En arrondissant, \`0x8080C0\`${N}: une unité de plus sur chaque composante, invisible à l'œil. Tronquer ou arrondir est un choix comme diviser par 800 ou 799 à la page précédente${N}: sache lequel tu as fait.`,
      verif: { commande: MOITIE, attendu: exacte(MOITIE_SORTIE) },
    },

    { type: 'titre', id: 'max-cent', texte: 'Le même point, un autre maximum' },
    {
      type: 'texte',
      texte: `Reprends c = 0.26, sorti à z₃₀, avec le dégradé du marine au blanc, mais un maximum de 100 au lieu de 50. Calcule les trois composantes à la main, puis compare avec \`0x9999CC\`${N}: plus clair ou plus foncé${N}?`,
    },
    {
      type: 'prediction',
      id: 'max-cent-calcul',
      terminal: 'bash',
      commande: CENT,
      placeholder: 'Les trois octets de c = 0.26 (z₃₀) avec un maximum de 100',
      sortie: CENT_SORTIE,
      surligner: ['4C4CA6'],
      explication: `30 / 100, c'est 30 % du chemin${N}: rouge et vert 255 × 30 / 100 = 76.5, tronqué à 76, \`4C\`${N}; bleu 128 + 38.1 = 166.1, tronqué à 166, \`A6\`. Plus foncé que \`0x9999CC\`, pour le même point${N}: doubler le maximum a ramené toute la partie «${N}rapide${N}» du dégradé vers le marine. Si tu changes le maximum en cours de route (un argument, une touche), toutes les couleurs bougent, sauf celle des points dedans.`,
      verif: { commande: CENT, attendu: exacte(CENT_SORTIE) },
    },

    { type: 'titre', id: 'sur-papier', texte: 'Trois questions sur papier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Ranger', texte: `Avec le dégradé marine-blanc et un maximum de 100, range du plus foncé au plus clair c = 1 (z₃), c = 0.5 (z₅), c = 0.26 (z₃₀) et c = 0.251 (z₉₇). Où places-tu c = -1, et pourquoi ta réponse dépend-elle d'un choix et pas d'un calcul${N}?` },
        { titre: 'Inverser', texte: `Le même dégradé, mais du blanc vers le marine. Que devient la couleur de c = 0.26 avec un maximum de 50${N}? Indice${N}: 60 % du chemin du blanc vers le marine, c'est 40 % du chemin du marine vers le blanc.` },
        { titre: 'Du noir au rouge', texte: `Un dégradé de \`0x000000\` à \`0xFF0000\`, maximum 50${N}: quelles couleurs pour un point sorti au rang 10 et un autre au rang 40${N}? Une seule composante bouge${N}: lesquelles restent à \`00\`, et pourquoi${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Avec la lecture habituelle de «${N}depth${N}», quelle est la profondeur du point c = 0.26 (Mandelbrot)${N}?`,
      options: ['0.26', 'Le rang où son module dépasse 2 pour la première fois, 30', 'Son module au dernier tour', 'Le maximum de tours'],
      bonne: 1,
      explication: `c = 0.26 sort à z₃₀ (page Itérer et s'échapper). Le maximum, c'est ce qu'atteignent les points qui ne sortent pas${N}; le module au dernier tour est ce dont se servent les colorations lissées, pas la profondeur elle-même.`,
      revoir: 'profondeur',
    },
    {
      question: `Quelle couleur est \`0x00FF00\`${N}?`,
      options: ['Rouge', 'Bleu', 'Noir', 'Vert'],
      bonne: 3,
      explication: `\`0xRRGGBB\`${N}: rouge \`00\`, vert \`FF\`, bleu \`00\`. Seul le vert est allumé, au maximum.`,
      revoir: 'rrggbb',
    },
    {
      question: `La couleur à mi-chemin de \`0x000000\` à \`0xFF0000\`, en tronquant${N}:`,
      options: ['0x7F7F7F', '0x7F0000', '0xFF7F00', '0x00007F'],
      bonne: 1,
      explication: `Seul le rouge a un écart, de 0 à 255${N}: 127.5, tronqué à 127, \`7F\`. Le vert et le bleu vont de 0 à 0 et restent à \`00\`. Diviser l'entier \`0xFF0000\` par 2 donnerait \`0x7F8000\`${N}: le bit du bas du rouge glisse dans le vert. On calcule composante par composante.`,
      revoir: 'degrade',
    },
    {
      question: `Pourquoi les points c = -1, c = i et c = -2 ont-ils naturellement tous la même couleur${N}?`,
      options: [
        `Parce qu'ils atteignent tous le maximum de tours sans sortir${N}: ton programme ne sait rien d'autre d'eux`,
        `Parce que leur module est le même`,
        `Parce que le sujet impose le noir`,
      ],
      bonne: 0,
      explication: `Aucun rang de sortie, la même «${N}profondeur${N}» pour tous. Le sujet n'impose aucune couleur${N}: leur donner du noir, du blanc ou autre chose est un choix à justifier.`,
      revoir: 'dedans',
    },
    {
      question: `Couleur «${N}rang sur maximum${N}», du marine au blanc. On passe le maximum de 50 à 100. Que devient la couleur de c = 0.26${N}?`,
      options: [
        `Elle ne change pas, son rang est toujours 30`,
        `Elle passe de \`0x9999CC\` à \`0x4C4CA6\`, plus foncée`,
        `Elle devient celle des points dedans`,
      ],
      bonne: 1,
      explication: `La fraction passe de 30 / 50 à 30 / 100${N}: 30 % du chemin au lieu de 60 %. C'est en **baissant** le maximum sous 30 que c = 0.26 prendrait la couleur des points dedans.`,
      revoir: 'maximum',
    },
    {
      question: `D'où viennent les bandes de couleur autour de l'ensemble${N}?`,
      options: [
        `D'une erreur d'arrondi des \`double\``,
        `De la MiniLibX, qui n'affiche que 256 couleurs`,
        `Du rang de sortie, un entier${N}: tous les points d'un même rang ont la même couleur, et la couleur saute d'un rang au suivant`,
      ],
      bonne: 2,
      explication: `Entre z₂₉ et z₃₀, aucun rang intermédiaire${N}: avec le maximum 50, le rouge passe de 147 à 153 sans rien entre les deux. Les colorations lissées existent pour effacer ces sauts${N}; le sujet ne les demande pas.`,
      revoir: 'bandes',
    },
  ],
  defi: `Ton correcteur te demande d'inverser ta palette, ou de colorer en blanc les points qui ne sortent jamais. Fais l'une des deux dans ton fract-ol, sans IA${N}: combien d'endroits as-tu touchés, et, pour le blanc, comment fais-tu pour que l'ensemble ne se confonde pas avec les points qui en sortent tout juste${N}?`,
  precedent: { slug: 'du-pixel-au-plan', titre: 'Du pixel au plan complexe' },
  suivant: { slug: 'precision-des-double', titre: 'Précision des double' },
}
