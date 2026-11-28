// Page « Du pixel au plan complexe » : matiere dans docs/ressources/fract-ol-carte.md, concept 5, §2.3 (lignes pixel, dernier pixel, rapport, division entiere) et §5.B.4.
// Les sorties sont celles de l'image amd64 du banc so_long, partage (mawk 1.3.4, gcc 11.4) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrige (carte §5, ruling du controleur) : le changement de repere se montre sur DEUX pixels seulement, (0, 0) et (799, 599), d'une fenetre
// jouet 800 x 600 qui montre [-2, 1] x [-1.2, 1.2] ; calcul a la main, puis un `awk` par pixel, TOUT en nombres litteraux, pixel compris
// (relecture I1 : aucun -v, aucune fonction shell, aucune forme generale avec des bornes en variables, ni en C ni en prose). Aucune boucle sur des pixels ; la page
// s'arrete au point du plan obtenu, sans dire ce qu'on en fait ni dans quel ordre. Le zoom = des bornes avant/apres, sans gestionnaire de molette.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const exacte = (sortie: string) => `(?<![\\s\\S])${sortie.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?![\\s\\S])`

// Deux lancements, un pixel chacun : pixel, fenetre (800 x 600) et rectangle sont des nombres ecrits dans la commande, aucun argument.
const DEUX_PIXELS = `awk 'BEGIN { printf "%g %+gi\\n", -2 + 0 * 3 / 800, 1.2 - 0 * 2.4 / 600 }'
awk 'BEGIN { printf "%g %+gi\\n", -2 + 799 * 3 / 800, 1.2 - 599 * 2.4 / 600 }'`

const DEUX_PIXELS_SORTIE = `-2 +1.2i
0.99625 -1.196i`

// La largeur d'un pixel et sa hauteur, dans le plan : aucun pixel converti, seulement deux divisions par fenetre.
const PAS = `awk 'BEGIN {
  printf "800 x 600 : %g de large, %g de haut\\n", 3 / 800, 2.4 / 600
  printf "800 x 800 : %g de large, %g de haut\\n", 3 / 800, 2.4 / 800
}'`

const PAS_SORTIE = `800 x 600 : 0.00375 de large, 0.004 de haut
800 x 800 : 0.00375 de large, 0.003 de haut`

// Le meme dernier pixel, en divisant par 799 et 599 au lieu de 800 et 600.
const DERNIER = `awk 'BEGIN { printf "%g %+gi\\n", -2 + 799 * 3 / 799, 1.2 - 599 * 2.4 / 599 }'`

const DERNIER_SORTIE = '1 -1.2i'

// div.c : une abscisse et une largeur en `int`, trois facons d'ecrire x / w (relecture I2 : pas de largeur de rectangle, pas de `* 3`). Aucun point du plan.
const DIV = `cd "$(mktemp -d)" && cat > div.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

int	main(int ac, char **av)
{
	int	x;
	int	w;

	if (ac != 3)
		return (1);
	x = atoi(av[1]);
	w = atoi(av[2]);
	printf("x / w = %d ; (double)(x / w) = %g ; (double)x / w = %g\\n",
		x / w, (double)(x / w), (double)x / w);
	return (0);
}
EOF
cc -Wall -Wextra -Werror div.c -o div
./div 400 800
./div 799 800`

const DIV_SORTIE = `x / w = 0 ; (double)(x / w) = 0 ; (double)x / w = 0.5
x / w = 0 ; (double)(x / w) = 0 ; (double)x / w = 0.99875`

// Les bornes d'un rectangle zoome d'un facteur 4 autour de -0.5 + 0i : de l'arithmetique sur des bornes, pas de pixel.
const ZOOM4 = `awk 'BEGIN { printf "reels [%g, %g], imaginaires [%g, %g]\\n", -0.5 - 3 / 8, -0.5 + 3 / 8, -2.4 / 8, 2.4 / 8 }'`

const ZOOM4_SORTIE = 'reels [-0.875, -0.125], imaginaires [-0.3, 0.3]'

export const duPixelAuPlan: DocsPage = {
  projet: 'fract-ol',
  slug: 'du-pixel-au-plan',
  titre: 'Du pixel au plan complexe',
  intro: `Après cette page, tu sauras dire à quel point du plan complexe correspond un pixel de ta fenêtre, en le calculant à la main, et tu sauras reconnaître quatre pièges${N}: le \`y\` qui compte à l'envers, une fenêtre qui n'a pas la forme du rectangle montré, le dernier pixel, et une division entière qui rend 0. Tu verras aussi qu'un zoom n'est rien d'autre qu'un rectangle qui change.`,
  duree: '20 min avec les calculs à la main',
  prerequis: { slug: 'nombres-complexes', titre: 'Nombres complexes' },
  mans: ['man ./man/man3/mlx_pixel_put.3'],
  comprendre: [
    { type: 'titre', id: 'deux-reperes', texte: 'Deux repères qui ne comptent pas pareil' },
    {
      type: 'texte',
      texte: `Ta fenêtre a son repère, celui de la MiniLibX. La man page de \`mlx_pixel_put\` le dit en une phrase${N}: «${N}The origin (0,0) is the upper left corner of the window, the x and y axis respectively pointing right and down.${N}» Des **entiers**, une origine **en haut à gauche**, un \`y\` qui **descend**. Ce repère, tu l'as déjà rencontré dans so_long, dans l'autre sens${N}: de la case de la carte au pixel de l'écran ([Images et tuiles](/comprendre/so_long/images-et-tuiles)).`,
    },
    {
      type: 'texte',
      texte: `Le plan complexe de [Nombres complexes](/comprendre/fract-ol/nombres-complexes) a le sien${N}: des **réels**, une origine au milieu, la partie réelle vers la droite et la partie imaginaire vers le **haut**. Rien ne relie les deux d'office${N}: c'est toi qui choisis quel **rectangle** du plan ta fenêtre montre. Le sujet ne l'impose pas. Toute la page utilise une fenêtre jouet de 800 × 600 pixels qui montre le rectangle des réels de -2 à 1 et des imaginaires de -1.2 à 1.2, noté [-2, 1] × [-1.2, 1.2]${N}: 3 de large, 2.4 de haut.`,
    },
    {
      type: 'texte',
      texte: `Le lien entre les deux est une **proportion**, sur chaque axe à part${N}: un pixel situé aux trois quarts de la largeur de la fenêtre correspond à un point situé aux trois quarts de la largeur du rectangle. C'est un produit en croix, rien de plus. Deux pixels suffisent pour le voir, et pour tomber sur tous les pièges de la page.`,
    },

    { type: 'titre', id: 'deux-pixels', texte: 'Deux pixels à la main' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le pixel (0, 0)', texte: `En largeur${N}: x = 0, il est tout à gauche, à 0 sur 800 de la largeur. Le point est donc tout à gauche du rectangle${N}: partie réelle **-2**. En hauteur${N}: y = 0, c'est la ligne du **haut** de la fenêtre. Le haut du rectangle, c'est la plus **grande** partie imaginaire${N}: **1.2**. Le pixel (0, 0) correspond à -2 + 1.2i.` },
        { titre: 'Le pixel (799, 599)', texte: `C'est le dernier, en bas à droite (800 pixels de large, numérotés de 0 à 799). En largeur${N}: 799 sur 800 de la largeur 3, c'est 799 × 3 / 800 = 2.99625 à partir de -2, soit **0.99625**. En hauteur${N}: 599 sur 600 de la hauteur 2.4, c'est 599 × 2.4 / 600 = 2.396, mais **vers le bas** à partir de 1.2, soit 1.2 - 2.396 = **-1.196**. Le pixel (799, 599) correspond à 0.99625 - 1.196i.` },
      ],
    },
    {
      type: 'texte',
      texte: `Pour vérifier ta feuille, deux lancements d'\`awk\`, un pixel chacun. Tout y est écrit en nombres, le pixel compris${N}: c'est ton calcul à la main, recopié, pour ce pixel-là et cette fenêtre-là. Chaque commande affiche la partie réelle, puis la partie imaginaire suivie de \`i\`.`,
    },
    {
      type: 'prediction',
      id: 'deux-pixels-awk',
      terminal: 'bash',
      commande: DEUX_PIXELS,
      placeholder: 'Le point du plan du pixel (0, 0), puis celui du pixel (799, 599)',
      sortie: DEUX_PIXELS_SORTIE,
      surligner: ['+1.2i', '0.99625'],
      explication: `Les deux points des étapes. Note que le dernier pixel ne tombe **pas** sur le coin 1 - 1.2i du rectangle${N}: il s'en faut d'un pixel, 0.00375 en largeur et 0.004 en hauteur. C'est voulu, ou non${N}: on y revient plus bas. Si tu as trouvé -2 - 1.2i pour le premier, tu es tombé dans le piège de la section suivante.`,
      verif: { commande: DEUX_PIXELS, attendu: exacte(DEUX_PIXELS_SORTIE) },
    },
    {
      type: 'texte',
      texte: `Le point obtenu est un nombre complexe comme ceux de [Nombres complexes](/comprendre/fract-ol/nombres-complexes). Cette page s'arrête là${N}: ce que ton programme fait de ce nombre, c'est ton travail.`,
    },

    { type: 'titre', id: 'y-retourne', texte: 'Le y à l\'envers' },
    {
      type: 'texte',
      texte: `Le \`y\` de l'écran grandit en descendant, la partie imaginaire grandit en montant. Le calcul de la hauteur doit donc partir du **haut** du rectangle (1.2) et **retirer**, là où celui de la largeur part de la gauche (-2) et **ajoute**. Oublier ce retournement donne, pour le pixel (0, 0), le point -2 - 1.2i, le coin **bas** gauche du rectangle${N}: l'image entière est renversée de haut en bas.`,
    },
    {
      type: 'texte',
      texte: `Question${N}: verrais-tu l'erreur à l'écran${N}? Renverser de haut en bas un rectangle centré sur l'axe réel, comme le rectangle jouet, c'est changer \`a + bi\` en \`a - bi\` (le **conjugué**). Calcule la suite de Mandelbrot de c = -i, comme tu l'as fait pour c = i à la page précédente${N}: z₁ = -i, z₂ = (-i)² - i = -1 - i, z₃ = (-1 - i)² - i = 2i - i = i, z₄ = i² - i = -1 - i. Un cycle entre -1 - i et i${N}: exactement les conjugués du cycle de c = i (-1 + i et -i). Ça se démontre en général, et l'ensemble de Mandelbrot est **symétrique** par rapport à l'axe réel${N}: renversé, il est identique. L'erreur ne se voit pas.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Sur une Julia, si. L'ensemble de Julia de -0.8 + 0.156i, renversé, devient celui de -0.8 - 0.156i, son reflet${N}: les spirales tournent dans l'autre sens. Un programme qui oublie de retourner \`y\` passe inaperçu tant qu'on ne regarde que Mandelbrot, ou une Julia de \`c\` réel (c = -1, symétrique elle aussi), et tant que le rectangle reste centré sur l'axe réel${N}: après un déplacement qui le décentre, l'erreur se voit aussi sur Mandelbrot. Teste ta fenêtre avec une Julia de partie imaginaire non nulle, et demande-toi${N}: le pixel (0, 0) a-t-il bien la plus **grande** partie imaginaire${N}?`,
    },

    { type: 'titre', id: 'rapport', texte: 'Une fenêtre, un rectangle, deux formes' },
    {
      type: 'texte',
      texte: `Un pixel est carré à l'écran. Dans le plan, il couvre une largeur (la largeur du rectangle divisée par celle de la fenêtre) et une hauteur (la hauteur du rectangle divisée par celle de la fenêtre). Si les deux ne sont pas égales, l'image est **étirée**${N}: un cercle du plan devient une ellipse à l'écran. Prédis les deux valeurs pour la fenêtre jouet 800 × 600, puis pour une fenêtre carrée 800 × 800 qui montrerait le même rectangle.`,
    },
    {
      type: 'prediction',
      id: 'pas-pixel',
      terminal: 'bash',
      commande: PAS,
      placeholder: 'Largeur et hauteur d\'un pixel dans le plan, pour 800 × 600 puis 800 × 800',
      sortie: PAS_SORTIE,
      surligner: ['0.004 de haut', '0.003 de haut'],
      explication: `Surprise${N}: même la fenêtre jouet est un peu étirée. 800 / 600 vaut 1.333, mais 3 / 2.4 vaut 1.25${N}: le rectangle est moins allongé que la fenêtre. Le cercle |z| = 1, de diamètre 2, fait 2 / 0.00375 ≈ 533 pixels de large et 2 / 0.004 = 500 de haut${N}: écrasé de 6 % en hauteur, presque invisible. En 800 × 800, il fait 533 de large et 2 / 0.003 ≈ 667 de haut${N}: nettement allongé en hauteur. Quelle hauteur de rectangle, centrée sur l'axe réel, rendrait les pixels de la fenêtre 800 × 600 carrés${N}? Il faut 2.4 / 600 = 3 / 800, donc une hauteur de 3 × 600 / 800 = 2.25${N}: [-1.125, 1.125].`,
      verif: { commande: PAS, attendu: exacte(PAS_SORTIE) },
    },
    {
      type: 'texte',
      texte: `La règle tient en une phrase${N}: le rectangle doit avoir **la même forme** que la fenêtre (le même rapport largeur / hauteur). Le sujet ne fixe ni la taille de la fenêtre ni le rectangle${N}: c'est à toi de les accorder, et de savoir le dire en soutenance.`,
    },

    { type: 'titre', id: 'dernier-pixel', texte: `Le dernier pixel${N}: 800 ou 799${N}?` },
    {
      type: 'texte',
      texte: `800 pixels de large, numérotés de 0 à 799. En divisant par 800 (les étapes ci-dessus), le pixel 0 tombe sur -2, et le pixel 800, qui n'existe pas, tomberait sur 1${N}: le bord droit du rectangle n'est jamais affiché, le dernier pixel s'arrête à 0.99625. Autre choix${N}: diviser par 799, le nombre d'**intervalles** entre le premier et le dernier pixel. Prédis le point du pixel (799, 599) avec 799 et 599.`,
    },
    {
      type: 'prediction',
      id: 'dernier-799',
      terminal: 'bash',
      commande: DERNIER,
      placeholder: 'Le point du pixel (799, 599), en divisant par 799 et par 599',
      sortie: DERNIER_SORTIE,
      surligner: ['1 -1.2i'],
      explication: `Le coin exact du rectangle, 1 - 1.2i${N}: 799 × 3 / 799 = 3, et 599 × 2.4 / 599 = 2.4. Les deux bords sont affichés, mais un pixel vaut alors 3 / 799 ≈ 0.0037547 en largeur, plus tout à fait 0.00375. Aucun des deux choix n'est faux. L'écart est d'un pixel, invisible à l'œil${N}; ce qui compte, c'est de savoir lequel tu as écrit, et de t'y tenir partout où ta fenêtre et le plan se rencontrent.`,
      verif: { commande: DERNIER, attendu: exacte(DERNIER_SORTIE) },
    },

    { type: 'titre', id: 'division', texte: 'Une division qui rend 0' },
    {
      type: 'texte',
      texte: `Les coordonnées d'un pixel sont des \`int\`, la taille de la fenêtre aussi. En C, \`/\` entre deux \`int\` est une division **entière**${N}: elle jette la partie après la virgule. Le petit programme suivant prend une abscisse \`x\` et une largeur \`w\`, et écrit la même division de trois façons, avec un \`(double)\` à deux places différentes, ou sans. Prédis les trois valeurs pour x = 400, w = 800, puis pour x = 799.`,
    },
    {
      type: 'prediction',
      id: 'division-entiere',
      terminal: 'bash',
      commande: DIV,
      placeholder: 'x / w, (double)(x / w) et (double)x / w, pour 400 puis 799 sur 800',
      sortie: DIV_SORTIE,
      surligner: ['x / w = 0', '(double)(x / w) = 0'],
      explication: `\`400 / 800\` vaut **0**, et \`799 / 800\` aussi${N}: en \`int\`, toute la largeur de la fenêtre tombe sur le même point, le bord gauche. Plus sournois, \`(double)(x / w)\`${N}: le \`(double)\` est bien là, mais il arrive **après** la division entière et convertit un 0 déjà tronqué. Seul le cast sur \`x\`, avant la division, donne 0.5 et 0.99875. Et \`x * 1.0 / w\`${N}? Et \`1.0 * (x / w)\`${N}? Prédis avant de compiler. Le compilateur ne dit rien${N}: \`-Wall -Wextra -Werror\` laisse passer les trois.`,
      verif: { commande: DIV, attendu: exacte(DIV_SORTIE) },
    },

    { type: 'titre', id: 'zoom', texte: 'Zoomer, c\'est changer le rectangle' },
    {
      type: 'texte',
      texte: `Le sujet dit seulement que la molette zoome («${N}The mouse wheel allows zooming in and out almost infinitely (within the computer's limits).${N}»). Avec ce que tu viens de faire, zoomer ne demande rien de nouveau${N}: la fenêtre garde ses 800 × 600 pixels, c'est le **rectangle** qui rétrécit. Les mêmes pixels montrent alors une portion plus petite du plan, donc plus de détails.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Avant', texte: `[-2, 1] × [-1.2, 1.2]${N}: 3 de large, 2.4 de haut, centre -0.5 + 0i (le milieu de -2 et 1, le milieu de -1.2 et 1.2). Un pixel vaut 0.00375 en largeur.` },
        { titre: 'Zoom avant d\'un facteur 2, autour du centre', texte: `Largeur 3 / 2 = 1.5, hauteur 2.4 / 2 = 1.2, même centre. De part et d'autre de -0.5${N}: 0.75${N}; de part et d'autre de 0${N}: 0.6. Nouveau rectangle${N}: **[-1.25, 0.25] × [-0.6, 0.6]**. Un pixel vaut 1.5 / 800 = 0.001875 en largeur, la moitié d'avant. Le pixel (0, 0) correspond maintenant au coin haut gauche du nouveau rectangle, -1.25 + 0.6i, et non plus -2 + 1.2i.` },
        { titre: 'Zoom arrière d\'un facteur 2', texte: `Le contraire${N}: largeur 6, hauteur 4.8, même centre, soit [-3.5, 2.5] × [-2.4, 2.4]. Le disque de rayon 2 de la page précédente tient alors tout entier dans la fenêtre.` },
      ],
    },
    {
      type: 'texte',
      texte: `Deux choses ne changent pas en zoomant${N}: la **forme** du rectangle (largeur et hauteur divisées par le même facteur, donc pas d'étirement nouveau) et le **centre**, ici. Le centre, justement, décide quelle portion du plan reste à l'écran. Pour la partie obligatoire, un point fixe comme le centre de l'image suffit ([Vue d'ensemble](/comprendre/fract-ol/vue-ensemble))${N}; un zoom qui garde sous la souris le point qui y était, c'est le bonus, avec sa propre contrainte, dans [Bonus](/comprendre/fract-ol/bonus). Ce que la molette envoie, et d'où partent ses coordonnées, c'est pour [La souris et la molette](/comprendre/fract-ol/souris-et-molette). Et jusqu'où on peut diviser la largeur avant que deux pixels voisins tombent sur le même \`double\`, c'est pour [Précision des double](/comprendre/fract-ol/precision-des-double).`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'zoom-4', texte: 'Un zoom d\'un facteur 4' },
    {
      type: 'texte',
      texte: `Sur papier${N}: le rectangle de départ [-2, 1] × [-1.2, 1.2], zoomé d'un facteur 4 autour de son centre -0.5 + 0i. Quelle largeur, quelle hauteur, quelles bornes${N}? Et combien vaut alors un pixel en largeur, sur 800${N}? Vérifie ensuite tes bornes avec une ligne d'arithmétique.`,
    },
    {
      type: 'prediction',
      id: 'zoom-4-bornes',
      terminal: 'bash',
      commande: ZOOM4,
      placeholder: 'Les bornes réelles et imaginaires après un zoom ×4 autour de -0.5 + 0i',
      sortie: ZOOM4_SORTIE,
      surligner: ['[-0.875, -0.125]'],
      explication: `Largeur 3 / 4 = 0.75, donc 0.375 (3 / 8) de part et d'autre de -0.5${N}; hauteur 2.4 / 4 = 0.6, donc 0.3 de part et d'autre de 0. Un pixel vaut 0.75 / 800 = 0.0009375. Deux zooms d'un facteur 2 donnent le même rectangle${N}: [-1.25, 0.25] × [-0.6, 0.6], puis encore la moitié autour de -0.5. Le centre ne bouge pas, quel que soit le nombre de crans.`,
      verif: { commande: ZOOM4, attendu: exacte(ZOOM4_SORTIE) },
    },

    { type: 'titre', id: 'sur-papier', texte: 'Trois questions sur papier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Une fenêtre carrée', texte: `Une fenêtre 600 × 600 montre [-2, 2] × [-2, 2]. Les pixels sont-ils carrés dans le plan${N}? Le disque de rayon 2 tient-il dans la fenêtre, et touche-t-il ses bords${N}?` },
        { titre: 'Une fenêtre large', texte: `Une fenêtre 1000 × 500 doit montrer des réels de -2.5 à 1.5 sans étirement. Quelle hauteur de rectangle, et quelles bornes imaginaires s'il est centré sur l'axe réel${N}?` },
        { titre: 'Une Julia renversée', texte: `Un programme qui oublie de retourner \`y\` affiche l'ensemble de Julia de 0.285 + 0.01i, dans un rectangle centré sur l'axe réel. Quelle Julia montre-t-il en réalité${N}? Et s'il affiche celle de c = -1${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Dans une fenêtre qui montre [-2, 1] × [-1.2, 1.2], le pixel (0, 0) correspond à${N}:`,
      options: ['-2 + 1.2i', '-2 - 1.2i', '1 + 1.2i', '0 + 0i'],
      bonne: 0,
      explication: `(0, 0) est en haut à gauche de la fenêtre. À gauche, la partie réelle la plus petite, -2${N}; en haut, la partie imaginaire la plus **grande**, 1.2. -2 - 1.2i, c'est l'oubli du retournement de \`y\`.`,
      revoir: 'y-retourne',
    },
    {
      question: `Que vaut \`400 / 800\` en C, avec deux \`int\`${N}?`,
      options: ['0.5', '0', '1', 'Erreur de compilation'],
      bonne: 1,
      explication: `Division entière${N}: la partie après la virgule est jetée. \`(double)400 / 800\` vaut 0.5. Le compilateur ne prévient pas, même avec \`-Wall -Wextra -Werror\`.`,
      revoir: 'division',
    },
    {
      question: `Une fenêtre 800 × 800 montre [-2, 1] × [-1.2, 1.2]. Un cercle du plan apparaît${N}:`,
      options: [
        'Rond',
        `Allongé en hauteur${N}: un pixel vaut 0.00375 en largeur mais 0.003 en hauteur`,
        `Allongé en largeur${N}: un pixel vaut 0.003 en largeur mais 0.00375 en hauteur`,
      ],
      bonne: 1,
      explication: `3 / 800 = 0.00375 et 2.4 / 800 = 0.003${N}: il faut plus de pixels pour couvrir la même distance en hauteur, le cercle |z| = 1 fait environ 533 pixels de large et 667 de haut. Le rectangle (3 sur 2.4) n'a pas la forme de la fenêtre (carrée).`,
      revoir: 'rapport',
    },
    {
      question: `Fenêtre de 800 pixels de large, rectangle de -2 à 1, division par 800. Quelle partie réelle pour le pixel x = 799${N}?`,
      options: ['1', '0.99875', 'Ça dépend de la hauteur', '0.99625'],
      bonne: 3,
      explication: `799 × 3 / 800 = 2.99625, à partir de -2${N}: 0.99625. En divisant par 799, on tomberait sur 1. Les deux choix se défendent${N}; il faut savoir lequel on a fait.`,
      revoir: 'dernier-pixel',
    },
    {
      question: `Zoom avant d'un facteur 2 autour du centre de [-2, 1] × [-1.2, 1.2]${N}: le nouveau rectangle est${N}:`,
      options: ['[-1.25, 0.25] × [-1.2, 1.2]', '[-4, 2] × [-2.4, 2.4]', '[-1.25, 0.25] × [-0.6, 0.6]', '[-2, 1] × [-0.6, 0.6]'],
      bonne: 2,
      explication: `Largeur 1.5 et hauteur 1.2 autour du centre -0.5 + 0i${N}: 0.75 de part et d'autre de -0.5, 0.6 de part et d'autre de 0. Ne diviser qu'une des deux dimensions change la forme du rectangle et étire l'image${N}; [-4, 2] × [-2.4, 2.4] double la taille au lieu de la diviser, et sans garder le centre.`,
      revoir: 'zoom',
    },
  ],
  defi: `Ton correcteur te demande de passer ta fenêtre en 1200 × 600 sans déformer l'image, ou d'afficher dans le terminal le nombre complexe qui est sous la souris au clic gauche. Fais l'une des deux dans ton fract-ol, sans IA${N}: combien d'endroits as-tu touchés, et comment vérifies-tu, sur un pixel calculé à la main, que le nombre affiché est le bon${N}?`,
  precedent: { slug: 'iteration-et-echappement', titre: "Itérer et s'échapper" },
  suivant: { slug: 'iterations-et-couleurs', titre: 'Des itérations aux couleurs' },
}
