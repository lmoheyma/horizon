// Page « La caméra : du pixel au rayon » : matiere dans docs/ressources/minirt-carte.md, concept 4, §2.1 (camera selon y), §2.3 (FOV en degres, FOV 0 et 180, demi-pixel) et §5.B.2, 5.B.5, 5.B.6.
// Les sorties sont celles de l'image amd64 du banc so_long, partage (gcc 11.4, glibc 2.35, mawk 1.3.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5, rulings §5.B.2 et §5.B.5) : le passage pixel -> direction se montre sur DEUX pixels seulement, (0, 0) et (400, 300), d'une fenetre
// 800 x 600 a FOV 70, camera en (0, 0, 0) vers +z ; calcul a la main, puis une ligne awk par pixel qui refait les etapes a la main, chaque nombre en dur, sans variable. Aucune forme generale (ni C, ni prose,
// ni pseudo-code), aucune boucle sur les pixels, aucun repere de camera pour une direction quelconque. La camera selon y est posee en probleme (produit vectoriel nul,
// calcule) sans nommer de procede qui le contourne ; le cas general reste une question. Les pieges du repere ecran (y retourne, rapport, division entiere) renvoient a fract-ol.
// tan.c : deux appels de tan sur 35 ecrit en dur, sans argument ; la carte en garde une version a argv, ecartee ici.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

// Le meme nombre, 35, donne a tan sans conversion puis converti en radians.
const TAN_C = `cd "$(mktemp -d)" && cat > tan.c <<'EOF'
#include <math.h>
#include <stdio.h>

int	main(void)
{
	printf("tan(35) = %f\\n", tan(35.0));
	printf("tan(35 * M_PI / 180) = %f\\n", tan(35.0 * M_PI / 180.0));
	return (0);
}
EOF
cc -Wall -Wextra -Werror tan.c -o tan -lm && ./tan`

const TAN_C_SORTIE = `tan(35) = 0.473815
tan(35 * M_PI / 180) = 0.700208`

// mawk n'a pas tan : sin / cos, angle de 45 degres ecrit en dur.
const FOV_90 = `awk 'BEGIN { a = 45 * atan2(0, -1) / 180; printf "%.6f\\n", sin(a) / cos(a) }'`

// La demi-hauteur, puis la largeur et la hauteur d'un pixel sur l'ecran : aucune direction calculee.
const RAPPORT = `awk 'BEGIN { printf "%.6f\\n", 0.700208 * 600 / 800 }'
awk 'BEGIN { printf "%.6f %.6f\\n", 1.400416 / 800, 1.050312 / 600 }'`

const RAPPORT_SORTIE = `0.525156
0.001751 0.001751`

// Un pixel par ligne, dans la forme des etapes a la main : bord de l'ecran + fraction de pixel x largeur, chaque nombre en dur, aucune variable
// (relecture I1 : la forme de t2.sh, avec `h`, isolait le FOV en parametre). Memes sorties que t2.sh au banc.
const PIXEL_0 = `awk 'BEGIN { printf "%.6f %.6f 1\\n", -0.700208 + 0.5 / 800 * 1.400416, 0.525156 - 0.5 / 600 * 1.050312 }'`

const PIXEL_CENTRE = `awk 'BEGIN { printf "%.6f %.6f 1\\n", -0.700208 + 400.5 / 800 * 1.400416, 0.525156 - 300.5 / 600 * 1.050312 }'`

// Camera en (0, 20, 0) qui vise (0, 0, 0) : la difference, puis son produit vectoriel avec (0, 1, 0).
const SELON_Y = `awk 'BEGIN { print 0 - 0, 0 - 20, 0 - 0 }'
awk 'BEGIN { print (-20)*0 - 0*1, 0*0 - 0*0, 0*1 - (-20)*0 }'`

const FOV_180 = `awk 'BEGIN { a = 90 * atan2(0, -1) / 180; printf "%g\\n", sin(a) / cos(a) }'`

export const cameraEtRayons: DocsPage = {
  projet: 'minirt',
  slug: 'camera-et-rayons',
  titre: `La caméra${N}: du pixel au rayon`,
  intro: `Après cette page, tu sauras ce que veut dire le «${N}FOV${N}» de la caméra, pourquoi \`tan(35)\` ne donne pas l'écran d'un champ de 70°, comment la hauteur de l'écran suit la forme de la fenêtre, et quelle direction part de la caméra vers le centre d'un pixel, calculée à la main sur deux pixels pour une caméra qui regarde vers +z. Tu verras aussi pourquoi une caméra qui regarde vers le haut ou vers le bas pose un problème. Elle ne te dit pas comment le résoudre, ni comment orienter l'écran d'une caméra qui regarde ailleurs${N}: la fiche le teste en plaçant la caméra sur chacun des trois axes.`,
  duree: '25 min avec les calculs à la main',
  prerequis: { slug: 'vecteurs-en-c', titre: 'Vecteurs' },
  mans: ['man 3 tan', 'man 3 atan2'],
  comprendre: [
    { type: 'titre', id: 'rayon', texte: `Un rayon${N}: une origine et une direction` },
    {
      type: 'texte',
      texte: `Le sujet décrit la caméra en trois champs${N}: «${N}x, y, z coordinates of the viewpoint${N}», «${N}3D normalized orientation vector, in the range [-1,1] for each x, y, z axis${N}» et «${N}FOV: Horizontal field of view in degrees in the range [0,180]${N}». Un **rayon** part du point de vue O dans une direction D${N}: ce sont les points O + t·D, et t > 0 les place devant la caméra. Avec la [page précédente](/comprendre/minirt/vecteurs-en-c), tu sais déjà additionner O et t·D${N}; il reste à savoir **quelle** direction correspond à un pixel de ta fenêtre.`,
    },
    {
      type: 'texte',
      texte: `Une image aide${N}: un écran rectangulaire, posé à une distance de 1 devant la caméra, perpendiculaire à sa direction. Chaque pixel de la fenêtre correspond à un petit rectangle de cet écran, et le rayon de ce pixel va de la caméra vers un point de ce rectangle. La distance 1 est un choix, pas une règle${N}: elle rend les calculs plus simples, et le sujet n'impose rien à cet endroit.`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Toute la page se place dans un cas simple${N}: la caméra en (0, 0, 0), tournée vers (0, 0, 1), avec x vers la droite de l'image et y vers le **haut**. Le sujet ne fixe aucune de ces conventions d'axes${N}; celle-ci est un choix, à écrire dans ton README si c'est le tien. L'écran est alors le plan z = 1, et un point de l'écran s'écrit (x, y, 1).`,
    },

    { type: 'titre', id: 'fov', texte: `70 degrés, et une tangente qui compte en radians` },
    {
      type: 'texte',
      texte: `Le FOV est un angle **horizontal**${N}: de 70°, il couvre 35° à gauche de la direction de visée et 35° à droite. Coupe la scène vue de dessus${N}: un triangle rectangle, la caméra au sommet, l'écran à distance 1, l'angle de 35° au sommet. Le côté opposé à cet angle, la moitié de la largeur de l'écran, vaut tan(35°) × 1. La **demi-largeur** de l'écran est donc tan(FOV / 2). Encore faut-il donner 35° à \`tan\` dans la bonne unité. Prédis les deux lignes${N}: le même nombre, 35, sans conversion puis converti en radians.`,
    },
    {
      type: 'prediction',
      id: 'tan-degres',
      terminal: 'bash',
      commande: TAN_C,
      placeholder: 'tan(35), puis tan(35 × π / 180)',
      sortie: TAN_C_SORTIE,
      surligner: ['0.473815', '0.700208'],
      explication: `La man page de [tan(3)](https://manpages.ubuntu.com/manpages/jammy/man3/tan.3.html) le dit${N}: l'angle est «${N}given in radians${N}». \`tan(35)\` calcule la tangente de 35 **radians**, un peu plus de cinq tours et demi, et rend 0.473815, une valeur plausible qui ne déclenche rien. Ton écran serait alors un tiers plus étroit, et l'image zoomée, sans erreur ni avertissement. Un tour vaut 360° ou 2π radians${N}: multiplier par π / 180 convertit, et 0.700208 est la vraie demi-largeur pour 70°. \`M_PI\` vient de \`math.h\` (absent si tu compiles en \`-std=c99\` strict, présent avec \`cc\` sans option).`,
      verif: { commande: TAN_C, attendu: exacte(TAN_C_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Un cas se fait de tête${N}: pour un FOV de 90°, l'angle au sommet vaut 45°, et le triangle rectangle a deux côtés égaux. Quelle demi-largeur${N}? \`awk\` n'a pas de \`tan\`, mais \`sin(a) / cos(a)\` en est la définition.`,
    },
    {
      type: 'prediction',
      id: 'fov-90',
      terminal: 'bash',
      commande: FOV_90,
      placeholder: 'La demi-largeur de l\'écran pour un FOV de 90°',
      sortie: '1.000000',
      surligner: ['1.000000'],
      explication: `**1**${N}: l'écran va de -1 à 1, deux fois sa distance à la caméra. Plus le FOV grandit, plus l'écran est large à distance 1, et plus la scène entre dans l'image, chaque objet plus petit. À six décimales, la valeur tombe juste${N}; à dix-sept, elle vaut 0.99999999999999989, comme le cosinus de la page précédente qui ne valait pas tout à fait 0.`,
      verif: { commande: FOV_90, attendu: exacte('1.000000') },
    },

    { type: 'titre', id: 'rapport', texte: 'La hauteur suit la fenêtre' },
    {
      type: 'texte',
      texte: `Le sujet ne donne qu'un angle, l'horizontal. La hauteur de l'écran, tu la tires de la **forme** de ta fenêtre${N}: pour 800 × 600, l'écran doit être, lui aussi, trois quarts moins haut que large. Pour 70°, la largeur vaut 2 × 0.700208 = 1.400416${N}; la demi-hauteur vaut 0.700208 × 600 / 800. Prédis-la, puis la largeur et la hauteur d'un pixel sur l'écran${N}: la largeur de l'écran divisée par 800, sa hauteur divisée par 600.`,
    },
    {
      type: 'prediction',
      id: 'demi-hauteur',
      terminal: 'bash',
      commande: RAPPORT,
      placeholder: 'La demi-hauteur, puis la largeur et la hauteur d\'un pixel sur l\'écran',
      sortie: RAPPORT_SORTIE,
      surligner: ['0.525156', '0.001751 0.001751'],
      explication: `Demi-hauteur 0.525156${N}; un pixel fait 0.001751 de large **et** de haut${N}: il est carré sur l'écran comme dans la fenêtre, et une sphère restera ronde. Une demi-hauteur prise égale à la demi-largeur, 0.700208, donnerait des pixels plus hauts que larges${N}: l'image écrasée en hauteur. C'est le même piège que dans fract-ol, entre une fenêtre et un rectangle du plan, expliqué dans [Du pixel au plan complexe](/comprendre/fract-ol/du-pixel-au-plan)${N}; ici, le rectangle est l'écran.`,
      verif: { commande: RAPPORT, attendu: exacte(RAPPORT_SORTIE) },
    },

    { type: 'titre', id: 'deux-pixels', texte: 'Le pixel (0, 0), à la main' },
    {
      type: 'texte',
      texte: `Fenêtre 800 × 600, FOV 70${N}: l'écran va de -0.700208 à 0.700208 en largeur, de -0.525156 à 0.525156 en hauteur. Le pixel (0, 0) est en haut à gauche de la fenêtre${N}; à quel point de l'écran le relier${N}? Un pixel couvre un petit carré, et la page vise son **centre**, un demi-pixel à droite de son bord gauche et un demi-pixel sous son bord du haut.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'En largeur', texte: `Le centre du pixel 0 est à 0.5 pixel du bord gauche, soit 0.5 / 800 de la largeur de l'écran${N}: 0.5 / 800 × 1.400416 = 0.000875. En partant du bord gauche, -0.700208 + 0.000875 = **-0.699333**.` },
        { titre: 'En hauteur', texte: `La ligne 0 de la fenêtre est en **haut**, et y monte sur l'écran${N}: on part du bord du haut, 0.525156, et on **retire** un demi-pixel, 0.5 / 600 × 1.050312 = 0.000875. Soit 0.525156 - 0.000875 = **0.524281**.` },
        { titre: 'Le point de l\'écran', texte: `L'écran est le plan z = 1${N}: le point est (-0.699333, 0.524281, 1). La caméra est en (0, 0, 0)${N}: la flèche de la caméra vers ce point, point moins origine, est ce même triplet.` },
      ],
    },
    {
      type: 'prediction',
      id: 'pixel-0-0',
      terminal: 'bash',
      commande: PIXEL_0,
      placeholder: 'La direction du rayon du pixel (0, 0)',
      sortie: '-0.699333 0.524281 1',
      surligner: ['-0.699333 0.524281 1'],
      explication: `Les trois nombres des étapes. La ligne refait les trois étapes, nombre pour nombre. Le pixel, la fenêtre et le FOV y sont écrits en dur${N}: c'est ton calcul à la main, pour ce pixel-là. Deux pièges guettent ce calcul en C, et fract-ol les a déjà montrés dans [Du pixel au plan complexe](/comprendre/fract-ol/du-pixel-au-plan)${N}: le y qui compte à l'envers, et la division entière, où \`1 / 800\` entre deux \`int\` vaut 0.`,
      verif: { commande: PIXEL_0, attendu: exacte('-0.699333 0.524281 1') },
    },

    { type: 'titre', id: 'centre', texte: 'Le centre de l\'image n\'est sur aucun pixel' },
    {
      type: 'texte',
      texte: `Le pixel (400, 300) a l'air d'être au milieu d'une fenêtre 800 × 600. Le rayon de son centre devrait-il valoir (0, 0, 1), droit devant${N}? Calcule-le à la main comme le premier, avant de lancer la ligne.`,
    },
    {
      type: 'prediction',
      id: 'pixel-centre',
      terminal: 'bash',
      commande: PIXEL_CENTRE,
      placeholder: 'La direction du rayon du pixel (400, 300)',
      sortie: '0.000875 -0.000875 1',
      surligner: ['0.000875 -0.000875 1'],
      explication: `Pas (0, 0, 1)${N}: un demi-pixel à droite et un demi-pixel en dessous. Avec 800 colonnes numérotées de 0 à 799, le milieu de l'image tombe **entre** la colonne 399 et la colonne 400${N}; de même entre les lignes 299 et 300. Avec une largeur paire, aucun pixel n'est au centre de l'image. Viser le coin haut gauche du pixel, au lieu de son centre, donnerait exactement (0, 0, 1) pour ce pixel, et décalerait toute l'image d'un demi-pixel. Les deux choix se défendent${N}; fract-ol, dans ses étapes, relie le coin de chaque pixel au plan. L'écart est invisible à l'œil${N}: ce qui compte, c'est de savoir lequel tu as écrit, et de l'expliquer en soutenance.`,
      verif: { commande: PIXEL_CENTRE, attendu: exacte('0.000875 -0.000875 1') },
    },

    { type: 'titre', id: 'longueur', texte: `Une direction de longueur 1${N}?` },
    {
      type: 'texte',
      texte: `Les deux directions obtenues finissent par 1${N}: ce sont des points du plan z = 1, pas des vecteurs de longueur 1. La première a pour norme √(0.699333² + 0.524281² + 1), environ 1,33${N}; la seconde, à peine plus de 1. Les points O + t·D restent les mêmes points, mais t ne se lit plus de la même façon selon que D est normalisée ou non. Faut-il normaliser ces directions, et à quel moment${N}? La réponse dépend de ce que ton programme fera de t, et les pages suivantes te donnent de quoi trancher${N}; garde la question en tête.`,
    },
    {
      type: 'texte',
      texte: `Autre question à te poser${N}: la caméra de la scène du sujet est en (-50, 0, 20), toujours tournée vers (0, 0, 1). L'écran se déplace avec elle. Pour le pixel (0, 0), qu'est-ce qui change, l'origine du rayon, sa direction, ou les deux${N}?`,
    },

    { type: 'titre', id: 'selon-y', texte: 'Une caméra qui regarde vers le haut' },
    {
      type: 'texte',
      texte: `Tout ce qui précède s'appuie sur le cas +z${N}: la droite de l'écran est +x et son haut est +y, sans rien calculer. Une caméra tournée ailleurs a besoin, elle aussi, de deux directions perpendiculaires à la sienne, l'une pour la droite de l'écran, l'autre pour son haut. La fiche ne te laisse pas l'éviter${N}: au bloc «${N}Camera's position and direction${N}», la caméra est placée sur l'axe x, sur l'axe y, sur l'axe z, puis «${N}at a random location which isn't on any axis or a diagonal${N}», chaque fois «${N}pointed towards the coordinates {0, 0, 0}${N}».`,
    },
    {
      type: 'texte',
      texte: `Prends la caméra sur l'axe y, en (0, 20, 0), qui vise (0, 0, 0). Sa direction est la flèche de la caméra vers l'origine. Suppose maintenant que ton programme fabrique une direction de l'écran par un produit vectoriel entre cette direction et un «${N}haut${N}» fixe, (0, 1, 0). Calcule les deux à la main${N}: la différence, puis le produit vectoriel, composante par composante comme à la [page précédente](/comprendre/minirt/vecteurs-en-c).`,
    },
    {
      type: 'prediction',
      id: 'camera-selon-y',
      terminal: 'bash',
      commande: SELON_Y,
      placeholder: 'La direction de visée, puis son produit vectoriel avec (0, 1, 0)',
      sortie: '0 -20 0\n0 0 0',
      surligner: ['0 0 0'],
      explication: `La direction (0, -20, 0) est **parallèle** à (0, 1, 0)${N}: même droite, sens opposés. Leur produit vectoriel est le vecteur nul, et le normaliser rend \`nan\`, que [Vecteurs](/comprendre/minirt/vecteurs-en-c) a montré se propager sans bruit${N}: image vide ou noire, aucun message. Normaliser la direction d'abord ne sauve rien${N}: (0, -1, 0) est tout aussi parallèle. Une caméra en (0, -20, 0), qui regarde vers le haut, tombe dans le même cas.`,
      verif: { commande: SELON_Y, attendu: exacte('0 -20 0\n0 0 0') },
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Ce test de la fiche ne prévient pas${N}: tes scènes avec une caméra sur l'axe x ou z peuvent toutes passer, et l'image disparaître seulement sur l'axe y. Avant d'écrire ta caméra, demande-toi${N}: d'où viennent la droite et le haut de ton écran, pour **n'importe quelle** direction de visée${N}? Existe-t-il une direction pour laquelle ton calcul ne donne plus rien${N}? Et que fait ton programme ce jour-là${N}? La réponse est à toi${N}; tu dois pouvoir la défendre devant la caméra de la fiche placée «${N}at a random location${N}».`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'bornes', texte: 'FOV 0 et FOV 180' },
    {
      type: 'texte',
      texte: `Le sujet écrit «${N}in the range [0,180]${N}», bornes comprises. À FOV 0, la demi-largeur vaut tan(0) = 0${N}: un écran de largeur nulle, et tous les rayons identiques. À FOV 180, l'angle au sommet vaut 90°${N}: prédis tan(90°), qu'aucun triangle rectangle ne permet de dessiner.`,
    },
    {
      type: 'prediction',
      id: 'fov-180',
      terminal: 'bash',
      commande: FOV_180,
      placeholder: 'La demi-largeur de l\'écran pour un FOV de 180°',
      sortie: '1.63312e+16',
      surligner: ['1.63312e+16'],
      explication: `Ni une erreur ni l'infini${N}: environ 1,6 × 10¹⁶, parce que π / 2 n'est pas exact en \`double\` et que son cosinus vaut 6,12 × 10⁻¹⁷ au lieu de 0. Un écran aussi large rend des rayons presque parallèles à l'écran${N}; FOV 179 donne déjà 114,59. Le tester public le plus complet refuse 0 et 180${N}: c'est la convention de son auteur, pas une phrase du sujet. Accepter ces bornes ou les refuser est ton choix${N}; décide-le, et écris-le dans ton README.`,
      verif: { commande: FOV_180, attendu: exacte('1.63312e+16') },
    },

    { type: 'titre', id: 'sur-papier', texte: 'Sur papier' },
    {
      type: 'texte',
      texte: `Fais ces calculs et ces raisonnements sur papier, sans machine${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Un FOV de 60', texte: `La demi-largeur à distance 1 (tan 30°), puis la demi-hauteur pour une fenêtre 800 × 600. L'écran est-il plus large ou plus étroit qu'à 70°${N}?` },
        { titre: 'Une fenêtre carrée', texte: `600 × 600 à FOV 70${N}: la demi-hauteur, puis la largeur et la hauteur d'un pixel sur l'écran. Le pixel est-il toujours carré${N}?` },
        { titre: 'Les signes', texte: `Pour un pixel du coin bas droit d'une fenêtre 800 × 600, sans rien calculer${N}: quel signe pour x, quel signe pour y${N}? Qu'est-ce qu'un signe inversé ferait à l'image${N}?` },
        { titre: 'Une largeur impaire', texte: `Une fenêtre de 801 pixels de large${N}: un pixel est-il cette fois au centre de l'image, et lequel${N}?` },
        { titre: 'Ton code', texte: `Quand ton calcul existe, fais-lui afficher la direction des pixels (0, 0) et (400, 300) pour 800 × 600 à FOV 70, une seule fois, et compare aux deux lignes de cette page.` },
      ],
    },
  ],
  verifie: [
    {
      question: `FOV 90${N}: quelle est la demi-largeur de l'écran à distance 1${N}?`,
      options: [
        `0.5`,
        `1`,
        `90 / 2 = 45`,
      ],
      bonne: 1,
      explication: `tan(45°) = 1${N}: le triangle rectangle a deux côtés égaux, l'écran va de -1 à 1.`,
      revoir: 'fov',
    },
    {
      question: `En C, \`tan(35)\` calcule la tangente de${N}:`,
      options: [
        `35 degrés`,
        `35 radians`,
        `35 pour cent d'un tour`,
      ],
      bonne: 1,
      explication: `Les fonctions de \`math.h\` prennent des radians («${N}given in radians${N}», man tan). \`tan(35)\` vaut 0.473815, \`tan(35 * M_PI / 180)\` vaut 0.700208.`,
      revoir: 'fov',
    },
    {
      question: `Fenêtre 800 × 600, FOV 70 horizontal${N}: quelle demi-hauteur d'écran garde les pixels carrés${N}?`,
      options: [
        `0.700208, comme la demi-largeur`,
        `0.525156`,
        `0.933611`,
      ],
      bonne: 1,
      explication: `0.700208 × 600 / 800 = 0.525156${N}: l'écran a la forme de la fenêtre. 0.700208 écraserait l'image en hauteur (des pixels plus hauts que larges)${N}; 0.933611, le rapport pris à l'envers (× 800 / 600), l'écraserait encore plus.`,
      revoir: 'rapport',
    },
    {
      question: `Une fenêtre fait 800 pixels de large. Un pixel est-il exactement au centre de l'image${N}?`,
      options: [
        `Oui, le pixel 400`,
        `Oui, le pixel 399`,
        `Non, le centre tombe entre deux pixels`,
      ],
      bonne: 2,
      explication: `Colonnes 0 à 799${N}: le milieu est entre 399 et 400. Le centre du pixel 400 donne une direction décalée d'un demi-pixel, (0.000875, …, 1) à FOV 70.`,
      revoir: 'centre',
    },
    {
      question: `Caméra en (0, 10, 0) tournée vers (0, -1, 0), «${N}haut${N}» fixe (0, 1, 0)${N}: que vaut leur produit vectoriel${N}?`,
      options: [
        `(1, 0, 0)`,
        `(0, 0, 0)`,
        `(0, 0, -1)`,
      ],
      bonne: 1,
      explication: `Deux vecteurs parallèles${N}: le produit vectoriel est nul, et sa normalisation donne \`nan\`. C'est la caméra «${N}along the y axis${N}» de la fiche.`,
      revoir: 'selon-y',
    },
  ],
  defi: `Ton correcteur te demande que le FOV de la scène soit **vertical** au lieu d'horizontal. Fais-le dans ton miniRT, sans IA, et chronomètre-toi${N}: pour une fenêtre 800 × 600 et un FOV de 70, l'image doit-elle montrer plus ou moins de la scène qu'avant${N}?`,
  precedent: { slug: 'vecteurs-en-c', titre: 'Vecteurs' },
  suivant: { slug: 'rayon-sphere', titre: 'Rayon-sphère' },
}
