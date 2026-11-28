// Page « Repères et coordonnées » : matiere dans docs/ressources/fdf-carte.md, concept 4, §2.3 (double vers int, -lm, fenetre et ecran), §5.B.3 et annexe A (arrondi.c, point.awk).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Les valeurs projetees (-8,66 pour le coin (0, 10, 0) de 42.fdf, Y = 10 pour (0, 0, -10)) viennent de point.awk (carte, annexe A, t2.sh) : la formule n'est pas
// donnee ici, c'est la page suivante. Regle anti-corrigé (carte §5) : tout se montre sur UN point, calcule a la main puis par un C jouet (echelle, decalage,
// division entiere, cast double vers int, negatif). Aucune fonction « grille vers ecran », aucune boucle sur les points d'une carte. L'ecran jouet
// est fait de quatre printf fixes (aucune boucle de dessin) : il ne lit ni ne projette rien. L'echelle, le centrage, l'ordre des operations et la regle d'arrondi
// restent des questions ; les nombres des exemples (30, 40, 2,5, 10) sont arbitraires et le disent.
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const ECRAN = `{
	printf '%-8s\\n' ''
	printf '%6s%2s\\n' A ''
	printf '%-8s\\n' ''
	printf '%3s%5s\\n' B ''
} | tr ' ' '.'`

const ECHELLE = `cd "$(mktemp -d)" && cat > e.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	int	x;
	int	echelle;
	int	decalage;

	x = 18;
	echelle = 30;
	decalage = 40;
	printf("x * echelle + decalage = %d\\n", x * echelle + decalage);
	printf("(x + decalage) * echelle = %d\\n", (x + decalage) * echelle);
	return (0);
}
EOF
cc -Wall -Wextra -Werror e.c && ./a.out`

const DIVISION = `cd "$(mktemp -d)" && cat > d.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	int		x;
	int		e_int;
	double	e_double;

	x = 7;
	e_int = 5 / 2;
	e_double = 5 / 2;
	printf("5 / 2 : int %d, double %.2f\\n", e_int, e_double);
	printf("x * 5 / 2 = %d\\n", x * 5 / 2);
	printf("x / 2 * 5 = %d\\n", x / 2 * 5);
	printf("x * 2.5 = %.2f, (int) %d\\n", x * 2.5, (int)(x * 2.5));
	return (0);
}
EOF
cc -Wall -Wextra -Werror d.c && ./a.out`

const ARRONDI = `cd "$(mktemp -d)" && cat > a.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <math.h>

int	main(int argc, char **argv)
{
	double	v;
	int		i;

	printf("%6s %6s %6s %6s\\n", "v", "(int)", "round", "floor");
	i = 1;
	while (i < argc)
	{
		v = atof(argv[i]);
		printf("%6.2f %6d %6d %6d\\n", v, (int)v, (int)round(v), (int)floor(v));
		i++;
	}
	return (0);
}
EOF
cc -Wall -Wextra -Werror a.c -lm && ./a.out 0.4 0.6 1.5 2.5 -0.4 -0.6 -1.5`

const NEGATIF = `cd "$(mktemp -d)" && cat > n.c <<'EOF'
#include <stdio.h>

int	main(void)
{
	double	X;
	int		decalage;

	X = -8.6603;
	decalage = 0;
	printf("decalage %d : %.4f -> pixel %d\\n", decalage, X + decalage, (int)(X + decalage));
	decalage = 10;
	printf("decalage %d : %.4f -> pixel %d\\n", decalage, X + decalage, (int)(X + decalage));
	return (0);
}
EOF
cc -Wall -Wextra -Werror n.c && ./a.out`

const ESSAI = `cd "$(mktemp -d)" && cat > p.c <<'EOF'
#include <stdio.h>
#include <math.h>

int	main(void)
{
	double	X;
	double	Y;

	X = -2.4 * 4 + 9;
	Y = 7.5 * 4 + 9;
	printf("X = %.2f : (int) %d, floor %d\\n", X, (int)X, (int)floor(X));
	printf("Y = %.2f : (int) %d, floor %d\\n", Y, (int)Y, (int)floor(Y));
	return (0);
}
EOF
cc -Wall -Wextra -Werror p.c -lm && ./a.out`

export const reperesEtCoordonnees: DocsPage = {
  projet: 'fdf',
  slug: 'reperes-et-coordonnees',
  titre: 'Repères et coordonnées',
  intro: `Après cette page, tu sauras distinguer le repère de la carte de celui de l'écran, où est l'origine d'une fenêtre et dans quel sens va son \`Y\`, ce que font une échelle et un décalage à **un** point, pourquoi \`5 / 2\` vaut 2 même rangé dans un \`double\`, comment \`(int)\` traite un pixel négatif, et ce que devient un point qui sort à gauche. L'échelle et le centrage de ton programme restent les tiens${N}: la page pose les questions, elle ne donne aucune fonction qui envoie une carte à l'écran.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'grille-de-hauteurs', titre: 'Une grille de hauteurs' },
  mans: ['man ./man/man3/mlx_pixel_put.3', 'man 3 round', 'man 3 floor'],
  comprendre: [
    { type: 'titre', id: 'deux-reperes', texte: 'Deux repères' },
    {
      type: 'texte',
      texte: `Un point de la carte vit dans le repère du **monde**${N}: \`(x, y, z)\`, en unités de grille, \`x\` le rang dans la ligne, \`y\` le numéro de ligne, \`z\` l'altitude, qui monte. Un pixel vit dans le repère de l'**écran**${N}: \`(X, Y)\`, en pixels, des entiers. Le man de la MiniLibX fixe ce second repère${N}: «${N}The origin (0,0) is the upper left corner of the window, the x and y axis respectively pointing right and down.${N}» L'origine est **en haut à gauche**, et \`Y\` grandit **vers le bas**.`,
    },
    {
      type: 'texte',
      texte: `Ces quatre \`printf\` écrivent un écran jouet de 8 × 4 caractères, une ligne par \`Y\`, un caractère par pixel, les vides en espaces changés en points par \`tr\`. \`%6s\` met \`A\` en sixième position, \`%3s\` met \`B\` en troisième. Deux pixels${N}: \`A\` en \`(X = 5, Y = 1)\`, \`B\` en \`(2, 3)\`. Aucune carte n'est lue.`,
    },
    {
      type: 'prediction',
      id: 'ecran-jouet',
      terminal: 'bash',
      commande: ECRAN,
      placeholder: 'Les quatre lignes de l\'écran jouet',
      sortie: '........\n.....A..\n........\n..B.....',
      surligner: ['.....A..', '..B.....'],
      explication: `\`A\`, de \`Y\` plus petit, est **au-dessus** de \`B\`. Le pixel \`(0, 0)\` est le premier caractère de la première ligne, et la dernière ligne a le plus grand \`Y\`. En maths, \`y\` monte${N}; sur un écran, il descend. Dans le monde, l'altitude \`z\` monte aussi${N}: un sommet doit finir avec un \`Y\` **plus petit** que sa base. Si tes montagnes sortent en creux, c'est ce signe-là. [La projection isométrique](/comprendre/fdf/projection-isometrique) y revient.`,
      verif: { commande: ECRAN, attendu: '(?<![\\s\\S])\\.{8}\\n\\.{5}A\\.\\.\\n\\.{8}\\n\\.\\.B\\.{5}\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'trois-temps', texte: 'Du monde à l\'écran, en trois temps' },
    {
      type: 'texte',
      texte: `Passer d'un point du monde à un pixel se découpe en trois opérations qu'on peut séparer${N}: **projeter** (décider où tombe \`(x, y, z)\` sur un plan, la page suivante), **mettre à l'échelle** (combien de pixels pour une unité de grille), **décaler** (où poser l'origine dans la fenêtre). Cette section met la projection de côté et regarde la carte **de dessus**, comme so_long posait ses tuiles${N}: un seul point, \`x = 18\`, le dernier de la première ligne de \`42.fdf\`. L'échelle 30 et le décalage 40 sont des nombres pris au hasard, pas une recommandation.`,
    },
    {
      type: 'prediction',
      id: 'echelle-decalage',
      terminal: 'bash',
      commande: ECHELLE,
      placeholder: 'Les deux valeurs de X',
      sortie: 'x * echelle + decalage = 580\n(x + decalage) * echelle = 1740',
      surligner: ['= 580', '= 1740'],
      explication: `À la main${N}: 18 × 30 + 40 = 580, puis (18 + 40) × 30 = 1740. Mêmes nombres, ordre différent, et l'écart est énorme. Dans la première ligne, le décalage s'ajoute **après** l'échelle${N}: il compte en pixels. Dans la seconde, il s'ajoute avant${N}: il compte en unités de grille, et l'échelle le multiplie. Aucun des deux n'est faux${N}; ce qui est faux, c'est de croire décaler de 40 pixels et de décaler de 1200. Dans ton programme, ton décalage est-il en pixels ou en unités${N}? Et, quand le zoom changera l'échelle, ta carte doit-elle rester ancrée au même endroit${N}?`,
      verif: { commande: ECHELLE, attendu: '(?<![\\s\\S])x \\* echelle \\+ decalage = 580\\n\\(x \\+ decalage\\) \\* echelle = 1740\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Le sujet ne fixe ni la taille de la fenêtre, ni l'écart entre deux points, ni le centrage. Quelques questions à te poser, sans réponse imposée${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Faire tenir 42.fdf', texte: `Une fenêtre de 1280 × 720, 19 × 11 points. Vue de dessus, combien de pixels au plus entre deux voisins pour que les 19 points tiennent en largeur${N}? Et les 11 en hauteur${N}? Laquelle des deux limites l'emporte${N}? Veux-tu une marge${N}?` },
        { titre: 'Faire tenir julia.fdf', texte: `500 × 500 points dans la même fenêtre${N}: combien de pixels entre deux voisins${N}? Que vaut-il mieux${N}: une échelle calculée d'après la carte, ou la même pour toutes${N}? La carte de 19 × 11 doit-elle remplir la fenêtre autant que celle de 500 × 500${N}?` },
        { titre: 'Centrer', texte: `Où tombe le milieu de la carte, et où est le milieu de la fenêtre${N}? Le décalage, c'est l'écart entre les deux. Mais après projection, quel point est le «${N}milieu${N}»${N}?` },
        { titre: 'Ce que la projection change', texte: `Vue de dessus, l'étendue de la carte se lit sur ses coins. Projetée, elle n'a plus la même largeur ni la même hauteur, et l'altitude s'en mêle. [La projection isométrique](/comprendre/fdf/projection-isometrique) te donne les coins projetés de \`42.fdf\`${N}: refais alors ces questions.` },
      ],
    },

    { type: 'titre', id: 'double-int', texte: '`double` contre `int`' },
    {
      type: 'texte',
      texte: `Une échelle n'est pas forcément un entier, et la projection calcule avec \`cos\` et \`sin\`${N}: des \`double\`. Un pixel, lui, est un \`int\`. Entre les deux, la division entière tend un piège. Un seul point encore, \`x = 7\`, et une échelle de 2,5 pixels par unité, écrite de trois façons.`,
    },
    {
      type: 'prediction',
      id: 'division-entiere',
      terminal: 'bash',
      commande: DIVISION,
      placeholder: 'Les deux échelles, puis les trois valeurs de X',
      sortie: '5 / 2 : int 2, double 2.00\nx * 5 / 2 = 17\nx / 2 * 5 = 15\nx * 2.5 = 17.50, (int) 17',
      surligner: ['double 2.00', 'x / 2 * 5 = 15'],
      explication: `\`5 / 2\` divise deux \`int\`${N}: le résultat est l'\`int\` 2, **puis** il est rangé dans le \`double\`. Le type de la variable de gauche ne change rien au calcul de droite${N}; il faut un \`double\` dans l'opération (\`5.0 / 2\`). \`x * 5 / 2\` se lit de gauche à droite${N}: 35, puis 17. \`x / 2 * 5\`${N}: 7 / 2 = 3, puis 15, deux pixels de moins. En \`double\`, 17,5${N}; seul le passage final à l'\`int\` perd la demie. Ces écarts-là restent petits${N}: entre \`x / 2 * 5\` et \`x * 2.5\`, 0 pour un \`x\` pair, 2,5 pour un impair (à \`x = 18\` ou 490, aucun). Le vrai danger est l'échelle tronquée **avant** le produit, comme \`e_int\`${N}: 2 au lieu de 2,5, une demi-unité perdue par point. À \`x = 7\`, 14 au lieu de 17,5${N}; à \`x = 490\`, 980 au lieu de 1225, 245 pixels de moins${N}: la carte se tasse.`,
      verif: { commande: DIVISION, attendu: '(?<![\\s\\S])5 / 2 : int 2, double 2\\.00\\nx \\* 5 / 2 = 17\\nx / 2 \\* 5 = 15\\nx \\* 2\\.5 = 17\\.50, \\(int\\) 17\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'arrondir', texte: 'Arrondir un pixel' },
    {
      type: 'texte',
      texte: `Au bout du calcul, il faut un entier. \`(int)\` est le plus court, mais il n'arrondit pas${N}: il **tronque**. \`round\` et \`floor\` sont dans la bibliothèque mathématique, que le sujet autorise${N}: «${N}All functions of the math library (-lm compiler option, man 3 math on some operating systems).${N}» Sans \`-lm\`, l'édition de liens échoue sur \`undefined reference to 'round'\`. Ce programme appelle les trois sur des valeurs passées en argument${N}; prédis surtout les lignes négatives.`,
    },
    {
      type: 'prediction',
      id: 'trois-arrondis',
      terminal: 'bash',
      commande: ARRONDI,
      placeholder: '(int), round et floor de chaque valeur',
      sortie: '     v  (int)  round  floor\n  0.40      0      0      0\n  0.60      0      1      0\n  1.50      1      2      1\n  2.50      2      3      2\n -0.40      0      0     -1\n -0.60      0     -1     -1\n -1.50     -1     -2     -2',
      surligner: ['-0.60      0', '-0.40      0      0     -1'],
      explication: `\`(int)\` tronque **vers zéro**${N}: \`0.6\` donne 0, et \`-0.6\` aussi. Toutes les valeurs de -0,99 à 0,99 tombent sur le pixel 0${N}: une colonne deux fois plus large que les autres, juste à l'origine. \`floor\` descend toujours${N}: \`-0.4\` donne -1, et chaque pixel reçoit une tranche d'une unité. \`round\` prend l'entier le plus proche et écarte les demies de zéro (\`2.5\` → 3, \`-1.5\` → -2). Laquelle choisir n'est pas imposé${N}; à l'œil, l'écart est d'un pixel, mais il doit être le même partout, et tu dois savoir lequel tu as pris.`,
      verif: { commande: ARRONDI, attendu: '(?<![\\s\\S])\\s*v\\s+\\(int\\)\\s+round\\s+floor\\n\\s*0\\.40\\s+0\\s+0\\s+0\\n\\s*0\\.60\\s+0\\s+1\\s+0\\n\\s*1\\.50\\s+1\\s+2\\s+1\\n\\s*2\\.50\\s+2\\s+3\\s+2\\n\\s*-0\\.40\\s+0\\s+0\\s+-1\\n\\s*-0\\.60\\s+0\\s+-1\\s+-1\\n\\s*-1\\.50\\s+-1\\s+-2\\s+-2\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'negatifs', texte: 'Des X négatifs' },
    {
      type: 'texte',
      texte: `Vue de dessus, tous les \`x\` et \`y\` d'une carte sont positifs. Après projection, non${N}: avec la formule de la page suivante, le coin \`(0, 10, 0)\` de \`42.fdf\`, en bas à gauche de la carte, tombe en \`X = -8,66\`${N}; et un point d'altitude -10 descend sous l'origine, en \`Y = 10\`. Ces valeurs viennent de la page suivante${N}; ici, on prend \`X = -8,6603\` comme donné et on le décale.`,
    },
    {
      type: 'prediction',
      id: 'x-negatif',
      terminal: 'bash',
      commande: NEGATIF,
      placeholder: 'La valeur décalée et le pixel, pour chaque décalage',
      sortie: 'decalage 0 : -8.6603 -> pixel -8\ndecalage 10 : 1.3397 -> pixel 1',
      surligner: ['pixel -8', 'pixel 1'],
      explication: `Sans décalage, le pixel vaut -8${N}: \`(int)\` a tronqué vers zéro, \`floor\` aurait donné -9. Une colonne d'indice -8 n'existe pas${N}: le pixel est à gauche de la fenêtre. Avec un décalage de 10, -8,6603 + 10 = 1,3397, pixel 1, dans la fenêtre. Ce décalage de 10 suffit pour ce coin-là${N}; suffit-il pour toute la carte, et pour \`t1.fdf\`, 200 × 200${N}? Le plus petit \`X\` de la carte projetée, c'est lui qui te dit de combien décaler au minimum.`,
      verif: { commande: NEGATIF, attendu: '(?<![\\s\\S])decalage 0 : -8\\.6603 -> pixel -8\\ndecalage 10 : 1\\.3397 -> pixel 1\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Même décalé, un point peut encore sortir${N}: un zoom trop fort, une altitude de 252 avec une échelle d'altitude de 1, une carte plus grande que la fenêtre. Quelles conditions un pixel doit-il remplir pour être dans l'image, et que fait ton programme des autres${N}? Le piège de \`(int)\` revient ici${N}: \`-0.6\` donne 0, un pixel qui passe le test \`X >= 0\` alors que le point est hors de l'image.`,
    },
    {
      type: 'encadre',
      ton: 'attention',
      texte: `Écrire un pixel d'indice négatif dans une image MiniLibX, c'est écrire ailleurs que dans le pixel voulu${N}: sur la ligne d'au-dessus, ou avant le début du tableau d'octets. Rien ne prévient, ou le programme plante. [Pixels dans une image](/comprendre/fdf/pixels-dans-une-image) le montre sur un pixel. Le repère et le décalage d'abord, la vérification des bornes ensuite${N}: les deux sont à toi.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'un-autre-point', texte: 'Un autre point, à la main' },
    {
      type: 'texte',
      texte: `Un point déjà projeté tombe en \`(-2,4${N}; 7,5)\`. Échelle 4, décalage 9${N}: calcule \`X\` et \`Y\` sur papier **dans les deux ordres**, puis leur pixel avec \`(int)\` et avec \`floor\`. Lequel des deux met le décalage en pixels, et lequel veux-tu${N}? Le programme ne calcule que le premier ordre, échelle puis décalage, pour l'exemple${N}: ce n'est pas une règle. Les programmes de cette page appellent \`printf\` et \`atof\` pour la démonstration${N}: le sujet ne les autorise pas dans ton rendu.`,
    },
    {
      type: 'prediction',
      id: 'point-essai',
      terminal: 'bash',
      commande: ESSAI,
      placeholder: 'X et Y, puis leurs deux pixels',
      sortie: 'X = -0.60 : (int) 0, floor -1\nY = 39.00 : (int) 39, floor 39',
      surligner: ['(int) 0, floor -1'],
      explication: `-2,4 × 4 + 9 = -0,6${N}: le point est un peu à gauche de la fenêtre. \`(int)\` le met pourtant au pixel 0, dans la fenêtre${N}; \`floor\` le met à -1, dehors. 7,5 × 4 + 9 = 39, un entier${N}: les deux s'accordent. Dans l'autre ordre, (−2,4 + 9) × 4 = 26,4 et (7,5 + 9) × 4 = 66${N}: le décalage compte en unités et l'échelle le multiplie, comme pour le point \`x = 18\` plus haut. Si tu testes les bornes **après** \`(int)\`, ce point passe${N}; avant, il ne passe pas. Où mets-tu ton test${N}?`,
      verif: { commande: ESSAI, attendu: '(?<![\\s\\S])X = -0\\.60 : \\(int\\) 0, floor -1\\nY = 39\\.00 : \\(int\\) 39, floor 39\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'papier', texte: 'Les coins de 42.fdf, sur papier' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Les coins', texte: `Vue de dessus, les quatre coins de \`42.fdf\` sont \`(0, 0)\`, \`(18, 0)\`, \`(0, 10)\` et \`(18, 10)\`. Choisis **ton** échelle et **ton** décalage pour une fenêtre de 1280 × 720, et calcule les quatre pixels.` },
        { titre: 'Le contrôle', texte: `Les quatre pixels sont-ils tous dans la fenêtre${N}? Le coin \`(0, 10)\` est-il bien en bas à gauche, avec le plus grand \`Y\` des deux coins de gauche${N}? La carte est-elle centrée, et sinon de combien de pixels est-elle décalée${N}?` },
        { titre: 'Un point au milieu', texte: `Le point \`(9, 5)\`, au milieu de la carte${N}: où tombe-t-il${N}? Est-ce le milieu de la fenêtre${N}? Si ton échelle n'est pas entière, ton pixel dépend-il de l'ordre de tes opérations${N}?` },
      ],
    },

    { type: 'titre', id: 'tes-choix', texte: 'Tes choix, par écrit' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Échelle', texte: `Fixe ou calculée d'après la carte${N}? En \`int\` ou en \`double\`${N}? Écris la valeur que tu obtiens pour \`42.fdf\` et pour \`julia.fdf\`.` },
        { titre: 'Décalage', texte: `En pixels ou en unités${N}? Choisi pour centrer, ou pour que le plus petit \`X\` soit à 0${N}? Que devient-il quand l'échelle change${N}?` },
        { titre: 'Arrondi et bornes', texte: `\`(int)\`, \`round\` ou \`floor\`, en une phrase avec ta raison. Et ce que tu fais d'un pixel hors de l'image${N}: tu le sautes, tu le ramènes au bord, ou autre chose${N}?` },
      ],
    },
  ],
  verifie: [
    {
      question: `Dans une fenêtre MiniLibX, le pixel \`(10, 50)\` est-il au-dessus ou au-dessous du pixel \`(10, 20)\`${N}?`,
      options: [
        `Au-dessus${N}: 50 est plus grand`,
        `Au-dessous${N}: \`Y\` grandit vers le bas`,
        `Ça dépend de la taille de la fenêtre`,
      ],
      bonne: 1,
      explication: `L'origine est en haut à gauche et \`Y\` va vers le bas${N}: plus \`Y\` est grand, plus le pixel est bas.`,
      revoir: 'deux-reperes',
    },
    {
      question: `\`double e = 5 / 2;\` Que vaut \`e\`${N}?`,
      options: [
        `2${N}: la division est faite entre deux \`int\` avant d'être rangée`,
        `2,5${N}: \`e\` est un \`double\``,
        `Le compilateur refuse`,
      ],
      bonne: 0,
      explication: `\`5 / 2\` est une division entière, qui donne 2, converti ensuite en 2.0. Il faut un \`double\` dans l'opération, comme \`5.0 / 2\`.`,
      revoir: 'double-int',
    },
    {
      question: `Que vaut \`(int)(-0.6)\`${N}?`,
      options: [`-1`, `0`, `1`],
      bonne: 1,
      explication: `\`(int)\` tronque vers zéro${N}: -0,6 devient 0, comme 0,6. \`floor(-0.6)\` vaut -1, \`round(-0.6)\` aussi.`,
      revoir: 'arrondir',
    },
    {
      question: `Échelle 30, décalage 40. Le point \`x = 18\` donne 580 avec \`x * 30 + 40\`. Avec \`(x + 40) * 30\`, le décalage compte en${N}:`,
      options: [
        `pixels, comme avant`,
        `rien${N}: l'addition est commutative`,
        `unités de grille${N}: il est multiplié par l'échelle, 1200 pixels`,
      ],
      bonne: 2,
      explication: `Ajouté avant l'échelle, le décalage est multiplié avec elle${N}: (18 + 40) × 30 = 1740. Ajouté après, il compte en pixels.`,
      revoir: 'trois-temps',
    },
    {
      question: `Un coin projeté tombe en \`X = -8,66\` et ton décalage vaut 0. Que se passe-t-il${N}?`,
      options: [
        `Le pixel est hors de l'image${N}: il faut un décalage, puis vérifier les bornes`,
        `Rien${N}: la MiniLibX ramène le pixel dans la fenêtre`,
        `\`(int)\` le ramène à 0`,
      ],
      bonne: 0,
      explication: `\`(int)(-8.66)\` vaut -8, un indice qui n'existe pas. Décaler d'au moins 9 pixels ramène ce coin${N}; le test des bornes reste nécessaire pour les autres points.`,
      revoir: 'negatifs',
    },
  ],
  defi: `Ton correcteur te demande de décaler toute la carte de 50 pixels vers la droite, ou de doubler l'échelle sans que le milieu de la carte bouge à l'écran. Fais l'un des deux, sans IA, et chronomètre-toi. Où as-tu touché ton code${N}: à un seul endroit, ou à plusieurs${N}?`,
  precedent: { slug: 'grille-de-hauteurs', titre: 'Une grille de hauteurs' },
  suivant: { slug: 'projection-isometrique', titre: 'La projection isométrique' },
}
