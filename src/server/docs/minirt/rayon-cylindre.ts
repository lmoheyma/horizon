// Page « Rayon-cylindre » : matiere dans docs/ressources/minirt-carte.md, concept 7 (R1, R2, R3 de t3.sh), §1.2 (« center of the cylinder »), §2.1 (fiche), §2.3 et §5.B.1, 5.B.2, 5.B.6.
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5, ruling §5.B.2) : UN cylindre (cy 0,0,0 0,1,0 2 4, axe selon y) et un rayon a la fois. L'idee seule : oublier y ramene a un cercle,
// donc au second degre de la sphere en 2D ; la projection orthogonale (retirer la composante selon l'axe) est nommee et calculee sur l'exemple aligne, jamais ecrite
// en formule ; l'axe quelconque reste une question. Hauteur bornee (R3), rayon parallele a l'axe (R2), disques comme plans bornes : trois sections, trois exemples.
// Chaque awk ne fait qu'un calcul, nombres en dur, sans variable, sans -v, sans boucle (les lignes de t3.sh, a variables, ne sont pas reprises). Aucune fonction
// d'intersection, ni equation du cylindre d'axe quelconque developpee en a, b, c, ni ordre « corps puis disques, garder le plus proche » : questions. Pas de normale.
// « center » (milieu ou base) laisse au choix (ruling §5.B.6).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

// R1 : O = (0, 0, -5), D = (0, 0, 1) ; dans (x, z) : a = 1, b = -10, c = 24 calcules a la main.
const DELTA_R1 = `awk 'BEGIN { print (-10)*(-10) - 4*1*24 }'
awk 'BEGIN { print (10 - sqrt(4)) / 2, (10 + sqrt(4)) / 2 }'`

const DELTA_R1_SORTIE = `4
4 6`

// Les points (0, 0, -1) et (0, 0, 1) : distance a l'axe y, sans leur y.
const CONTROLE_R1 = `awk 'BEGIN { print sqrt(0*0 + (-1)*(-1)), sqrt(0*0 + 1*1) }'`

// Oblique : O = (0, -3, -5), D = (0, 0.6, 0.8) ; sans y : (0, -5) et (0, 0.8) ; a = 0.64, b = -8, c = 24.
const OBLIQUE = `awk 'BEGIN { print (-8)*(-8) - 4*0.64*24, (8 - sqrt(2.56)) / (2*0.64), (8 + sqrt(2.56)) / (2*0.64) }'`

// Les hauteurs des deux points : y de O + t D.
const HAUTEURS_OBLIQUE = `awk 'BEGIN { print -3 + 5*0.6, -3 + 7.5*0.6 }'`

// R3 : O = (0, 3, -5), D = (0, 0, 1) ; memes t que R1, hauteur des points.
const HAUTEUR_R3 = `awk 'BEGIN { print 3 + 4*0, 3 + 6*0 }'`

// R2 : O = (0, 10, 0), D = (0, -1, 0) ; sans y : (0, 0) et (0, 0) ; a = 0, b = 0, c = -1.
const PARALLELE = `awk 'BEGIN { print 0*0 - 4*0*(-1), (0 + sqrt(0)) / (2*0) }'; echo "code $?"`

// R2, disque du haut : plan P0 = (0, 2, 0), n = (0, 1, 0) ; P0 - O = (0, -8, 0).
const DISQUE = `awk 'BEGIN { print (0*0 + (-8)*1 + 0*0) / (0*0 + (-1)*1 + 0*0) }'`

// O = (1.2, 10, 1.6), meme direction : le point (1.2, 2, 1.6), distance au centre (0, 2, 0) du disque.
const HORS_DISQUE = `awk 'BEGIN { print sqrt(1.2*1.2 + 0*0 + 1.6*1.6) }'`

export const rayonCylindre: DocsPage = {
  projet: 'minirt',
  slug: 'rayon-cylindre',
  titre: 'Rayon-cylindre',
  intro: `Après cette page, tu sauras pourquoi un cylindre, une fois son axe oublié, redevient un cercle, et donc une équation du second degré comme la sphère${N}; pourquoi un cylindre fini demande en plus une hauteur et deux disques${N}; et ce que deviennent les calculs quand le rayon est parallèle à l'axe. Tout se calcule à la main sur un seul cylindre, posé le long de l'axe y, et un rayon à la fois. Elle ne te donne pas le calcul pour un axe quelconque, ni l'ordre dans lequel regarder le corps et les disques${N}: c'est la partie à construire.`,
  duree: '30 min avec les calculs à la main',
  prerequis: { slug: 'rayon-plan', titre: 'Rayon-plan' },
  mans: [],
  comprendre: [
    { type: 'titre', id: 'cylindre', texte: `Le cylindre du sujet${N}: un corps et deux disques` },
    {
      type: 'texte',
      texte: `Le sujet décrit la ligne \`cy\` par «${N}x, y, z coordinates of the center of the cylinder${N}», «${N}3D normalized vector of axis of cylinder, in the range [-1,1] for each x, y, z axis${N}», «${N}the cylinder diameter${N}», «${N}the cylinder height${N}». Un centre C, un axe A de longueur 1, un **diamètre** et une hauteur. Comme pour la sphère, le diamètre est deux fois le rayon r${N}: le piège de la [page Rayon-sphère](/comprendre/minirt/rayon-sphere) revient ici à l'identique.`,
    },
    {
      type: 'texte',
      texte: `Une hauteur, donc un cylindre **fini**${N}: un tube, le **corps**, fermé à chaque bout par un **disque** (ce découpage n'est pas écrit dans le sujet, il se déduit de la forme). Le sujet exige aussi${N}: «${N}If applicable, all possible intersections and the insides of the objects must be handled correctly.${N}» Un rayon peut toucher le corps deux fois, un disque puis le corps, les deux disques, ou rien. La page prend les morceaux un par un, toujours sur le même cylindre${N}: \`cy 0,0,0 0,1,0 2 4\`, centre (0, 0, 0), axe (0, 1, 0), diamètre 2, donc **r = 1**, hauteur 4.`,
    },

    { type: 'titre', id: 'cercle', texte: `Oublier l'axe${N}: un cercle` },
    {
      type: 'texte',
      texte: `Commence par un cylindre **infini**, sans hauteur, le long de l'axe y. Ses points sont ceux qui sont à la distance r de l'axe y. Cette distance ne dépend pas de y${N}: monter ou descendre le long de l'axe ne rapproche ni n'éloigne de lui. Elle se calcule avec x et z seulement, √(x² + z²). Le cylindre infini s'écrit donc **x² + z² = r²**, et y n'apparaît pas.`,
    },
    {
      type: 'texte',
      texte: `Regarde la scène d'au-dessus, le long de l'axe${N}: le cylindre devient un **cercle** de rayon r dans le plan (x, z), et le rayon O + t·D devient une droite de ce plan, celle des points (Ox + t·Dx, Oz + t·Dz). C'est le problème de la [page Rayon-sphère](/comprendre/minirt/rayon-sphere), une droite et un cercle au lieu d'une droite et d'une sphère${N}: les mêmes produits scalaires, avec deux composantes au lieu de trois. Une équation du second degré en t, encore. Prends une feuille et écris-la pour le premier exemple avant de lire la suite.`,
    },

    { type: 'titre', id: 'exemple', texte: 'Un rayon, un cylindre, des nombres' },
    {
      type: 'texte',
      texte: `Le rayon part de O = (0, 0, -5) dans la direction D = (0, 0, 1), droit vers l'axe. Dans le plan (x, z), il part de (0, -5) vers (0, 1), et le cercle a pour centre (0, 0) et pour rayon 1. Calcule comme pour la sphère, avec deux composantes${N}: a = 0 × 0 + 1 × 1 = **1**${N}; b = 2 × (0 × 0 + 1 × (-5)) = **-10**${N}; c = 0 × 0 + (-5) × (-5) - 1 = **24**. Prédis Δ, puis les deux solutions.`,
    },
    {
      type: 'prediction',
      id: 'delta-r1',
      terminal: 'bash',
      commande: DELTA_R1,
      placeholder: 'Δ = b² - 4ac, puis les deux solutions',
      sortie: DELTA_R1_SORTIE,
      surligner: ['4 6'],
      explication: `Δ = 100 - 96 = 4, √4 = 2, et t = (10 - 2) / 2 = **4** ou (10 + 2) / 2 = **6**. Les points${N}: O + 4·D = (0, 0, -1), O + 6·D = (0, 0, 1). Le rayon entre dans le tube à z = -1 et en ressort à z = 1, de l'autre côté de l'axe. Développe aussi sans formule${N}: (-5 + t)² = 1, soit t² - 10t + 24 = 0${N}; le même contrôle que pour la sphère.`,
      verif: { commande: DELTA_R1, attendu: exacte(DELTA_R1_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Ces deux points sont-ils sur le cylindre${N}? Pour la sphère, le contrôle était la distance au centre${N}; ici, c'est la distance à l'**axe**, calculée sans le y. Prédis-la pour (0, 0, -1) et (0, 0, 1).`,
    },
    {
      type: 'prediction',
      id: 'controle-r1',
      terminal: 'bash',
      commande: CONTROLE_R1,
      placeholder: 'La distance à l\'axe y de (0, 0, -1), puis de (0, 0, 1)',
      sortie: '1 1',
      surligner: ['1 1'],
      explication: `**1** et **1**, le rayon du cylindre${N}: les deux points sont sur le tube. Avec le diamètre 2 pris pour le rayon, c = 25 - 4 = 21, et les solutions deviennent 3 et 7${N}: un tube deux fois trop large, sans rien qui plante.`,
      verif: { commande: CONTROLE_R1, attendu: exacte('1 1') },
    },

    { type: 'titre', id: 'projection', texte: `Retirer la composante selon l'axe` },
    {
      type: 'texte',
      texte: `«${N}Oublier y${N}» a un nom${N}: c'est une **projection orthogonale**. Un vecteur se coupe en deux morceaux, l'un le long de l'axe, l'autre perpendiculaire à lui${N}; seul le second compte pour la distance à l'axe. La [page Vecteurs](/comprendre/minirt/vecteurs-en-c) a l'outil qui mesure le premier morceau${N}: le produit scalaire avec un vecteur de longueur 1. Dans le premier exemple, il ne retirait rien${N}: ni O ni D n'avaient de y. Prends un rayon qui monte.`,
    },
    {
      type: 'texte',
      texte: `O = (0, -3, -5), D = (0, 0.6, 0.8), de longueur 1 (0.36 + 0.64). Avec A = (0, 1, 0)${N}: D·A = **0.6**, la part de D le long de l'axe${N}; la retirer laisse (0, 0, 0.8). O aussi a un y, -3${N}: sans lui, il reste (0, 0, -5). Dans le plan (x, z)${N}: a = 0 × 0 + 0.8 × 0.8 = **0.64**${N}; b = 2 × (0 × 0 + (-5) × 0.8) = **-8**${N}; c = 0 + 25 - 1 = **24**. D était de longueur 1, et a ne vaut pas 1${N}: pourquoi${N}? Prédis Δ et les solutions.`,
    },
    {
      type: 'prediction',
      id: 'oblique',
      terminal: 'bash',
      commande: OBLIQUE,
      placeholder: 'Δ, puis les deux solutions avec a = 0.64',
      sortie: '2.56 5 7.5',
      surligner: ['5 7.5'],
      explication: `Δ = 64 - 61.44 = 2.56, √2.56 = 1.6, t = 6.4 / 1.28 = **5** et 9.6 / 1.28 = **7.5**. Retirer la part le long de l'axe raccourcit D${N}: ce qui reste mesure 0.8, et a = 0.64. Le raccourci a = 1 de la sphère ne tient plus, même pour une direction normalisée. t, lui, se lit toujours sur le rayon entier${N}: O + 5·D = (0, 0, -1), à la distance 5 de O, puisque √(3² + 4²) = 5.`,
      verif: { commande: OBLIQUE, attendu: exacte('2.56 5 7.5') },
    },
    {
      type: 'texte',
      texte: `Le y retiré ne disparaît pas pour autant${N}: le cylindre infini l'ignore, le cylindre fini va en avoir besoin. Calcule le y des deux points, Oy + t·Dy, avant de lancer.`,
    },
    {
      type: 'prediction',
      id: 'hauteurs-oblique',
      terminal: 'bash',
      commande: HAUTEURS_OBLIQUE,
      placeholder: 'Le y de O + 5·D, puis de O + 7.5·D',
      sortie: '0 1.5',
      surligner: ['0 1.5'],
      explication: `y = **0** et y = **1.5**${N}: les points (0, 0, -1) et (0, 1.5, 1). Le rayon entre dans le tube et en ressort plus haut, en montant. Les deux hauteurs restent entre -2 et 2${N}: garde ce test pour la section suivante.`,
      verif: { commande: HAUTEURS_OBLIQUE, attendu: exacte('0 1.5') },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ici l'axe était (0, 1, 0), et retirer sa composante revenait à effacer y. Le fichier \`.rt\` peut donner n'importe quel axe normalisé, (0.6, 0.8, 0) par exemple${N}: aucune coordonnée ne s'efface alors. Pour D = (0, 0, 1) et cet axe, que vaut D·A${N}? Pour D = (0.6, 0.8, 0)${N}? Ce nombre dit combien de D est le long de l'axe${N}; quel **vecteur** retires-tu de D pour ne garder que le reste, et comment vérifies-tu que ce reste est bien perpendiculaire à l'axe${N}? Et O, quand le centre n'est pas l'origine${N}? Et la hauteur d'un point, sans coordonnée à lire${N}? Écrire l'équation complète pour un axe quelconque, c'est le cœur de ton cylindre${N}: fais-le sur papier, puis contrôle-la sur les exemples de cette page, qui doivent redonner les mêmes t.`,
    },

    { type: 'titre', id: 'hauteur', texte: 'Borner la hauteur' },
    {
      type: 'texte',
      texte: `Reprends le premier rayon, glissé de 3 vers le haut${N}: O = (0, 3, -5), D = (0, 0, 1). Sans y, rien ne change${N}: (0, -5) vers (0, 1), donc les mêmes a, b, c, et les mêmes t, **4** et **6**. Le cylindre infini est touché. Le cylindre de hauteur 4 l'est-il${N}? Avec un centre au milieu de l'axe, ses points vont de y = -2 à y = 2. Prédis la hauteur des deux points.`,
    },
    {
      type: 'prediction',
      id: 'hauteur-r3',
      terminal: 'bash',
      commande: HAUTEUR_R3,
      placeholder: 'Le y de O + 4·D, puis de O + 6·D',
      sortie: '3 3',
      surligner: ['3 3'],
      explication: `y = **3** pour les deux${N}: les points (0, 3, -1) et (0, 3, 1) sont sur le tube infini, au-dessus du cylindre fini. Le corps n'est pas touché. Et les disques${N}? D = (0, 0, 1) est perpendiculaire à l'axe, donc parallèle aux deux disques${N}: la [page Rayon-plan](/comprendre/minirt/rayon-plan) l'a montré, D·n = 0, aucun point. Ce rayon ne touche **rien**, alors que le second degré lui a donné deux solutions positives.`,
      verif: { commande: HAUTEUR_R3, attendu: exacte('3 3') },
    },

    { type: 'titre', id: 'center', texte: `«${N}center${N}»${N}: le milieu ou la base${N}?` },
    {
      type: 'texte',
      texte: `L'intervalle [-2, 2] supposait que «${N}the center of the cylinder${N}» est le milieu de son axe. Le sujet ne le dit pas${N}: ce peut être le centre d'une des deux bases, et la hauteur irait alors de 0 à 4 le long de l'axe (ou de -4 à 0, selon la base). Rien d'autre ne change dans le calcul, mais R3 change d'issue${N}: y = 3 est dans [0, 4], et le corps est **touché** à t = 4. La même ligne \`cy\` donne deux images différentes.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Aucune des deux lectures n'est imposée par le texte. Choisis la tienne, écris-la dans ton README, et prépare-toi à la dire en soutenance${N}: un correcteur qui pense l'autre verra tes cylindres décalés d'une demi-hauteur. Avec la lecture «${N}base${N}», laquelle des deux bases${N}? Le sens de l'axe le dit-il${N}?`,
    },

    { type: 'titre', id: 'parallele', texte: `Un rayon parallèle à l'axe` },
    {
      type: 'texte',
      texte: `Un rayon qui descend le long de l'axe, depuis le dessus${N}: O = (0, 10, 0), D = (0, -1, 0). Retire le y${N}: O devient (0, 0), D devient **(0, 0)**. Toute la direction était le long de l'axe. À la main${N}: a = 0 × 0 + 0 × 0 = **0**, b = **0**, c = 0 - 1 = **-1**. La formule du second degré divise par 2a${N}: prédis ce qu'elle rend, et le code de sortie.`,
    },
    {
      type: 'prediction',
      id: 'parallele-r2',
      terminal: 'bash',
      commande: PARALLELE,
      placeholder: 'Δ, puis (-b + √Δ) / (2a), puis le code de sortie',
      sortie: '0 nan\ncode 0',
      surligner: ['nan', 'code 0'],
      explication: `Δ = **0**, et la solution vaut \`nan\` (selon la machine, \`-nan\`), sans erreur ni arrêt${N}: 0 / 0, comme la caméra couchée dans le plan de la page précédente. Δ = 0 ne veut pas dire «${N}tangent${N}» ici${N}: avec a = 0, l'équation n'est plus du second degré, elle se réduit à -1 = 0, qui n'a aucune solution. Vu d'au-dessus, le rayon est un point immobile au centre du cercle${N}: il ne s'approche jamais du tube. Un rayon parallèle à l'axe ne touche **jamais** le corps${N}; seuls les disques restent possibles. Et s'il glissait le long du tube lui-même, à la distance 1 de l'axe${N}?`,
      verif: { commande: PARALLELE, attendu: '(?<![\\s\\S])0 -?nan\\ncode 0\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'disques', texte: 'Les disques, des plans bornés' },
    {
      type: 'texte',
      texte: `Un disque est un morceau de plan${N}: le t de la [page Rayon-plan](/comprendre/minirt/rayon-plan) s'applique tel quel, puis il faut savoir si le point touché tombe dans le disque. Avec le centre au milieu, le disque du haut est dans le plan y = 2${N}: P0 = (0, 2, 0), son centre, et n = (0, 1, 0), l'axe. Pour R2${N}: P0 - O = (0, -8, 0), (P0 - O)·n = **-8**, D·n = **-1**. Prédis t.`,
    },
    {
      type: 'prediction',
      id: 'disque-haut',
      terminal: 'bash',
      commande: DISQUE,
      placeholder: 't = ((P0 - O)·n) / (D·n) pour le plan y = 2',
      sortie: '8',
      surligner: ['8'],
      explication: `t = **8**, le point O + 8·D = (0, 2, 0)${N}: le centre même du disque, à la distance 0 de lui. 0 est inférieur au rayon 1${N}: le disque est touché. Le plan infini y = 2, lui, l'aurait été pour n'importe quel rayon vertical${N}; c'est la distance au centre qui le borne.`,
      verif: { commande: DISQUE, attendu: exacte('8') },
    },
    {
      type: 'texte',
      texte: `Déplace le rayon de côté, même direction${N}: O = (1.2, 10, 1.6). Le numérateur et D·n ne changent pas (la normale ne voit que les y), donc t = 8 encore, et le point (1.2, 2, 1.6) est sur le plan. Est-il dans le disque${N}? Prédis sa distance au centre (0, 2, 0).`,
    },
    {
      type: 'prediction',
      id: 'hors-disque',
      terminal: 'bash',
      commande: HORS_DISQUE,
      placeholder: 'La distance de (1.2, 2, 1.6) à (0, 2, 0)',
      sortie: '2',
      surligner: ['2'],
      explication: `**2**, plus que le rayon 1${N}: le plan est touché, le disque non. Ce rayon est aussi parallèle à l'axe, donc il ne touche pas le corps${N}: il passe à côté du cylindre, à la distance 2 de l'axe. Un disque, pour le calcul, c'est un plan, puis une distance au centre comparée à r. Et un point exactement à la distance 1, sur le bord, tu le comptes${N}?`,
      verif: { commande: HORS_DISQUE, attendu: exacte('2') },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `R2 traverse aussi le plan y = -2, celui du disque du bas, à un autre t. Le corps, le disque du haut, le disque du bas${N}: chaque morceau donne ses propres t, ou aucun. Combien de t un cylindre peut-il donner au plus pour un rayon${N}? Lequel est le point que la caméra voit, et que deviennent les autres${N}? Les pages [Rayon-sphère](/comprendre/minirt/rayon-sphere) et [Rayon-plan](/comprendre/minirt/rayon-plan) ont laissé la même question ouverte${N}: ta réponse doit valoir pour un objet fait de trois morceaux, et pour une caméra placée dans le cylindre.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'sur-papier', texte: 'Sur papier, puis vérifié' },
    {
      type: 'texte',
      texte: `Pour chaque cas, dessine d'abord la scène vue de côté, l'axe vertical, puis calcule à la main et vérifie l'arithmétique en changeant les nombres d'une des lignes \`awk\` de la page${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un rayon qui entre par un disque', texte: `Trouve un rayon qui entre dans \`cy 0,0,0 0,1,0 2 4\` par le disque du haut et ressort par le corps. Dessine-le d'abord, puis calcule ses deux points${N}: le t du disque, celui du corps, et vérifie la hauteur de l'un et la distance au centre de l'autre.` },
        { titre: 'Le cylindre de la fiche, tourné', texte: `La fiche fait placer «${N}a cylinder extending along the y axis${N}», puis lui applique «${N}a 90° rotation (PI/2 radian) along the z axis${N}»${N}: l'axe (0, 1, 0) devient (-1, 0, 0). Quelle coordonnée oublies-tu alors${N}? Reprends le rayon O = (0, 0, -5), D = (0, 0, 1)${N}: que valent a, b, c et t, et où se lit la hauteur${N}?` },
        { titre: `R3 avec la lecture «${N}base${N}»`, texte: `Le centre (0, 0, 0) est celui de la base du bas, la hauteur va de 0 à 4. Quels t, quels points, et quel disque R2 touche-t-il en premier${N}?` },
        { titre: 'Un rayon dans le tube', texte: `O = (0, 0, 0), D = (0, 0, 1), au centre du cylindre. Calcule a, b, c${N}: que disent les signes des deux solutions, comme pour la caméra dans la sphère${N}?` },
        { titre: 'Ton code', texte: `Quand ton calcul existe, fais-lui afficher a, b, c et Δ pour R1, le rayon oblique, R2 et R3, une seule fois chacun, et compare aux sorties de cette page${N}; puis les mêmes rayons avec l'axe écrit (0, -1, 0)${N}: les t changent-ils${N}?` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `La page [Lumière et couleurs](/comprendre/minirt/lumiere-et-couleurs) aura besoin, en un point de la surface, d'une direction perpendiculaire à elle. Sur le corps et sur un disque, est-ce la même${N}? Dessine-la sur ta vue de côté, en un point du tube et en un point d'un disque, avant d'ouvrir la page.`,
    },
  ],
  verifie: [
    {
      question: `Un rayon est parallèle à l'axe du cylindre. Peut-il toucher le corps${N}?`,
      options: [
        `Oui, deux fois`,
        `Non${N}: seulement un disque, ou rien`,
        `Oui, une fois, car Δ = 0`,
      ],
      bonne: 1,
      explication: `Sans sa composante le long de l'axe, sa direction est nulle${N}: a = 0, il ne se rapproche jamais du tube. Le Δ = 0 de R2 ne veut rien dire, l'équation n'est plus du second degré.`,
      revoir: 'parallele',
    },
    {
      question: `Hauteur 4, centre au milieu de l'axe, axe (0, 1, 0) en (0, 0, 0)${N}: le rayon touche le tube infini en un point de hauteur y = 3. Le corps est-il touché${N}?`,
      options: [
        `Oui`,
        `Non, 3 est hors de [-2, 2]`,
        `Seulement si le rayon monte`,
      ],
      bonne: 1,
      explication: `Avec le centre au milieu, la hauteur va de -2 à 2. Le second degré ne connaît que le cylindre infini${N}: la hauteur se contrôle à part (R3).`,
      revoir: 'hauteur',
    },
    {
      question: `Le sujet dit-il si le «${N}center${N}» d'un cylindre est le milieu de son axe${N}?`,
      options: [
        `Oui, le milieu`,
        `Oui, le centre de la base`,
        `Non, c'est à toi de choisir et de l'écrire`,
      ],
      bonne: 2,
      explication: `«${N}x, y, z coordinates of the center of the cylinder${N}», sans plus. Les deux lectures changent l'image${N}: R3 touche avec l'une, pas avec l'autre.`,
      revoir: 'center',
    },
    {
      question: `Quelle forme a un disque du cylindre pour le calcul${N}?`,
      options: [
        `Une sphère aplatie`,
        `Un plan, puis une distance au centre du disque`,
        `Un second cylindre de hauteur nulle`,
      ],
      bonne: 1,
      explication: `Le t de la page Rayon-plan donne le point sur le plan du disque${N}; sa distance au centre, comparée au rayon, dit s'il est dans le disque (0 pour R2, 2 pour le rayon déplacé).`,
      revoir: 'disques',
    },
    {
      question: `D = (0, 0.6, 0.8) est de longueur 1, l'axe est (0, 1, 0). Que vaut a dans le plan (x, z)${N}?`,
      options: [
        `1`,
        `0.64`,
        `0.36`,
      ],
      bonne: 1,
      explication: `La composante le long de l'axe, 0.6, est retirée${N}: il reste (0, 0, 0.8), et a = 0.8² = 0.64. La direction normalisée ne garantit plus a = 1.`,
      revoir: 'projection',
    },
  ],
  defi: `Ton correcteur te demande de dessiner les disques d'un cylindre d'une autre couleur que son corps. Fais-le dans ton miniRT, sans IA, et chronomètre-toi${N}: une caméra placée sur l'axe, au-dessus du cylindre, qui regarde vers lui, doit-elle voir une seule couleur, ou deux${N}?`,
  precedent: { slug: 'rayon-plan', titre: 'Rayon-plan' },
  suivant: { slug: 'lumiere-et-couleurs', titre: 'Lumière et couleurs' },
}
