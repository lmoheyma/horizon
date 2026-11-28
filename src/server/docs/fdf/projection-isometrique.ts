// Page « La projection isométrique » : matiere dans docs/ressources/fdf-carte.md, concept 5, §2.3 (radians, M_PI, altitudes), §3.1 R6, §5.B.3 et §5.B.4, annexe A (point.awk, radians.c).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrigé (carte §5, relecture stricte) : la forme X = a·x + b·y + c·z, Y = d·x + e·y + f·z et la formule a 30° sont des maths publiques (R6) ;
// elles se montrent par des traces a la main sur 3 points (les trois pas unite). Les programmes calculent UN point : le C jouet lit (x, y, z) en argument
// et ecrit le calcul dans son main, sans fonction ; awk compare deux formules sur (1, 0, 0) et deux signes sur (0, 0, -10). Aucune fonction de projection,
// aucune boucle sur les points d'une carte, aucune struct. L'ordre echelle / decalage n'est pas donne ; le facteur d'altitude et le choix 30° / 2:1 restent
// des questions. Les coins de 42.fdf sont un exercice papier dont les valeurs viennent de point.awk (carte, annexe A, t2.sh).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const RADIANS = `cd "$(mktemp -d)" && cat > r.c <<'EOF'
#include <stdio.h>
#include <math.h>

int	main(void)
{
	printf("cos(30) = %.4f, cos(M_PI / 6) = %.4f\\n", cos(30), cos(M_PI / 6));
	printf("sin(30) = %.4f, sin(M_PI / 6) = %.4f\\n", sin(30), sin(M_PI / 6));
	return (0);
}
EOF
cc -Wall -Wextra -Werror r.c -lm && ./a.out
cc -Wall -Wextra -Werror -std=c99 r.c -lm 2>&1 | grep -m1 -o "error: 'M_PI' undeclared"`

const SOURCE_POINT = `cd "$(mktemp -d)" && cat > p.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <math.h>

int	main(int argc, char **argv)
{
	double	x;
	double	y;
	double	z;

	if (argc != 4)
		return (1);
	x = atof(argv[1]);
	y = atof(argv[2]);
	z = atof(argv[3]);
	printf("x - y = %g, x + y = %g\\n", x - y, x + y);
	printf("X = %.4f, Y = %.4f\\n", (x - y) * cos(M_PI / 6), (x + y) * sin(M_PI / 6) - z);
	return (0);
}
EOF
cc -Wall -Wextra -Werror p.c -lm`

const COIN = `${SOURCE_POINT} && ./a.out 0 10 0`

const COIN_ESSAI = `${SOURCE_POINT} && ./a.out 18 10 0`

const COMPARER = `awk 'BEGIN {
	pi = atan2(0, -1); x = 1; y = 0; z = 0
	X = (x - y) * cos(pi / 6); Y = (x + y) * sin(pi / 6) - z
	printf "30 deg : X = %.4f, Y = %.4f, longueur %.4f, angle %.3f\\n", X, Y, sqrt(X * X + Y * Y), atan2(Y, X) * 180 / pi
	X = x - y; Y = (x + y) / 2 - z
	printf "2:1    : X = %.4f, Y = %.4f, longueur %.4f, angle %.3f\\n", X, Y, sqrt(X * X + Y * Y), atan2(Y, X) * 180 / pi
}'`

const ALTITUDE = `awk 'BEGIN {
	x = 0; y = 0; z = -10
	printf "Y avec - z : %g\\n", (x + y) * 0.5 - z
	printf "Y avec + z : %g\\n", (x + y) * 0.5 + z
}'`

export const projectionIsometrique: DocsPage = {
  projet: 'fdf',
  slug: 'projection-isometrique',
  titre: 'La projection isométrique',
  intro: `Après cette page, tu sauras ce que veut dire «${N}isométrique${N}» (trois axes de même longueur, à 120° deux à deux), écrire une projection parallèle sous sa forme à six coefficients, la vérifier à la main sur trois points, dire pourquoi le «${N}2:1${N}» du pixel art n'est pas isométrique, et pourquoi \`cos(30)\` ne vaut pas 0,866 en C. Le choix de la projection, le signe et le facteur de l'altitude restent les tiens${N}: la page calcule un point à la fois, jamais une carte.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'reperes-et-coordonnees', titre: 'Repères et coordonnées' },
  mans: ['man 3 cos', 'man 3 sin'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Une phrase${N}: «${N}Your program has to represent the model in isometric projection.${N}» Aucun angle, aucune formule. «${N}Isometric${N}» est un mot de géométrie, et la [page Wikipedia «${N}Isometric projection${N}»](https://en.wikipedia.org/wiki/Isometric_projection) le définit${N}: «${N}the three coordinate axes appear equally foreshortened and the angle between any two of them is 120 degrees${N}». Deux conditions, donc${N}: les trois axes \`x\`, \`y\`, \`z\` sont **raccourcis pareil** à l'écran, et ils font **120°** deux à deux.`,
    },
    {
      type: 'texte',
      texte: `L'image du sujet, elle, n'est qu'«${N}similar to${N}»${N}: ses bords font environ 40° avec l'horizontale (mesure à l'œil), pas les 30° d'une isométrique exacte. Le sujet exige le mot${N}; ce qu'il veut dire, c'est à toi de le savoir en soutenance.`,
    },

    { type: 'titre', id: 'six-coefficients', texte: 'Six coefficients' },
    {
      type: 'texte',
      texte: `Une projection **parallèle** (on oublie la profondeur, sans perspective) s'écrit toujours sous la même forme${N}: \`X = a·x + b·y + c·z\` et \`Y = d·x + e·y + f·z\`. Six nombres. Chacun dit où va **un pas** le long d'un axe${N}: le point \`(1, 0, 0)\` tombe en \`(a, d)\`, le point \`(0, 1, 0)\` en \`(b, e)\`, le point \`(0, 0, 1)\` en \`(c, f)\`. Choisir une projection, c'est choisir où vont ces trois pas${N}; tout le reste suit.`,
    },
    {
      type: 'texte',
      texte: `Une forme très répandue, pas la seule${N}: \`X = (x − y)·cos 30°\` et \`Y = (x + y)·sin 30° − z\`, pour un écran dont le \`Y\` descend. Avec \`cos 30° = √3 / 2 ≈ 0,8660\` et \`sin 30° = 0,5\`. Pourquoi \`− z\`${N}? Garde la question${N}: la section sur l'altitude, plus bas, y revient. Il n'y a pas de terme constant${N}: l'échelle et le décalage de [Repères et coordonnées](/comprendre/fdf/reperes-et-coordonnees) s'y ajoutent, et où, dans quel ordre, sous quelle forme, c'est à toi.`,
    },

    { type: 'titre', id: 'trois-points', texte: 'Trois points, à la main' },
    {
      type: 'texte',
      texte: `Avant tout programme, la formule se vérifie sur papier, sur les trois pas. Calcule \`x − y\` et \`x + y\`, puis \`X\` et \`Y\`, puis la longueur \`√(X² + Y²)\`.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `(1, 0, 0)${N}: un pas en x`, texte: `\`x − y = 1\`, \`x + y = 1\`. \`X = 1 × 0,8660 = 0,8660\`, \`Y = 1 × 0,5 − 0 = 0,5\`. Longueur \`√(0,75 + 0,25) = 1\`. Le pas part vers la droite et vers le bas de l'écran, à 30° sous l'horizontale.` },
        { titre: `(0, 1, 0)${N}: un pas en y`, texte: `\`x − y = −1\`, \`x + y = 1\`. \`X = −0,8660\`, \`Y = 0,5\`. Longueur 1. Vers la gauche et vers le bas, à 30° sous l'horizontale de l'autre côté${N}: 150° depuis la droite.` },
        { titre: `(0, 0, 1)${N}: un pas en z`, texte: `\`x − y = 0\`, \`x + y = 0\`. \`X = 0\`, \`Y = 0 − 1 = −1\`. Longueur 1. \`Y\` diminue${N}: le pas monte, droit vers le haut, à 270° depuis la droite.` },
      ],
    },
    {
      type: 'texte',
      texte: `Trois longueurs de 1${N}: les axes sont raccourcis pareil. Trois directions à 30°, 150° et 270°${N}: 120° d'écart chaque fois. Les deux conditions tiennent${N}: c'est une isométrique. Sur ton dessin, la ligne 0 de la carte descend vers la droite, la colonne 0 descend vers la gauche, et le coin \`(0, 0)\` est en haut, comme sur l'image du sujet.`,
    },
    {
      type: 'texte',
      texte: `La version «${N}exacte${N}» de Wikipedia tourne la carte de 45° autour de la verticale, puis l'incline d'environ 35,264° (\`arcsin(tan 30°)\`) vers soi. Elle donne **les mêmes angles**, avec des longueurs de 0,8165 au lieu de 1${N}: la même image, un peu plus petite. L'écart entre les deux n'est qu'une échelle, et l'échelle, tu la choisis de toute façon.`,
    },

    { type: 'titre', id: 'un-point-en-c', texte: 'Un point, en C' },
    {
      type: 'texte',
      texte: `Ce programme jouet lit **un** point \`(x, y, z)\` en argument, affiche les deux sommes intermédiaires de la trace, puis \`X\` et \`Y\`. Il ne lit aucune carte et ne calcule rien d'autre. Le point est le coin \`(0, 10, 0)\` de \`42.fdf\`, en bas à gauche de la carte${N}: [Repères et coordonnées](/comprendre/fdf/reperes-et-coordonnees) l'a annoncé en \`X = -8,66\`. Fais la trace sur papier d'abord.`,
    },
    {
      type: 'prediction',
      id: 'coin-en-c',
      terminal: 'bash',
      commande: COIN,
      placeholder: 'Les deux sommes, puis X et Y',
      sortie: 'x - y = -10, x + y = 10\nX = -8.6603, Y = 5.0000',
      surligner: ['X = -8.6603'],
      explication: `À la main${N}: \`x − y = −10\`, \`x + y = 10\`, \`X = −10 × 0,8660 = −8,660\`, \`Y = 10 × 0,5 = 5\`. Le coin passe **à gauche** de l'origine${N}: c'est le \`X\` négatif de la page précédente, qu'un décalage devra rattraper. \`M_PI / 6\` est 30° en radians${N}; avec \`cos(30)\`, le résultat serait faux sans aucun avertissement, comme le montre la section suivante.`,
      verif: { commande: COIN, attendu: '(?<![\\s\\S])x - y = -10, x \\+ y = 10\\nX = -8\\.6603, Y = 5\\.0000\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'radians', texte: 'Degrés ou radians' },
    {
      type: 'texte',
      texte: `\`cos\` et \`sin\` prennent leur angle en **radians**, et [le man](https://manpages.ubuntu.com/manpages/jammy/man3/cos.3.html) le dit${N}: «${N}where x is given in radians${N}». Un tour fait 2π radians${N}; 30° valent π / 6. Ce programme compare \`cos(30)\` et \`cos(M_PI / 6)\`, puis recompile le même fichier avec \`-std=c99\`.`,
    },
    {
      type: 'prediction',
      id: 'radians-et-m-pi',
      terminal: 'bash',
      commande: RADIANS,
      placeholder: 'Les quatre valeurs, puis ce que dit la seconde compilation',
      sortie: "cos(30) = 0.1543, cos(M_PI / 6) = 0.8660\nsin(30) = -0.9880, sin(M_PI / 6) = 0.5000\nerror: 'M_PI' undeclared",
      surligner: ['cos(30) = 0.1543', "error: 'M_PI' undeclared"],
      explication: `\`cos(30)\` calcule le cosinus de 30 **radians**, presque cinq tours${N}: 0,1543. Le compilateur ne prévient pas, le nombre est valide, seule l'image est fausse (des axes à de drôles d'angles, une carte écrasée). \`M_PI\`, lui, n'est **pas dans le C standard**${N}: c'est une extension POSIX et GNU de \`math.h\`. Avec le \`cc\` par défaut, il existe${N}; avec \`-std=c99\`, il disparaît. Le sujet n'impose aucun \`-std\`, mais une machine ou une option différente peut te le retirer. Ta constante, tu peux aussi la définir toi-même.`,
      verif: { commande: RADIANS, attendu: "(?<![\\s\\S])cos\\(30\\) = 0\\.1543, cos\\(M_PI / 6\\) = 0\\.8660\\nsin\\(30\\) = -0\\.9880, sin\\(M_PI / 6\\) = 0\\.5000\\nerror: 'M_PI' undeclared\\s*(?![\\s\\S])" },
    },

    { type: 'titre', id: 'vraie-ou-2-1', texte: 'Vraie isométrie ou 2:1' },
    {
      type: 'texte',
      texte: `Le pixel art utilise souvent une autre forme, dite «${N}2:1${N}»${N}: \`X = x − y\` et \`Y = (x + y) / 2 − z\`. Plus de \`cos\` ni de \`sin\`${N}: un pas en \`x\`, c'est 2 pixels à droite pour 1 en bas, une pente de 1/2. Ce \`awk\` calcule **un** point, le pas \`(1, 0, 0)\`, avec les deux formes, et affiche sa longueur et son angle.`,
    },
    {
      type: 'prediction',
      id: 'trente-contre-deux-un',
      terminal: 'bash',
      commande: COMPARER,
      placeholder: 'X, Y, longueur et angle pour chaque forme',
      sortie: '30 deg : X = 0.8660, Y = 0.5000, longueur 1.0000, angle 30.000\n2:1    : X = 1.0000, Y = 0.5000, longueur 1.1180, angle 26.565',
      surligner: ['longueur 1.1180', 'angle 26.565'],
      explication: `À la main, en 2:1${N}: \`X = 1\`, \`Y = 0,5\`, longueur \`√(1 + 0,25) ≈ 1,118\`, et un angle de 26,565° au lieu de 30. Le pas \`(0, 0, 1)\`, lui, donne \`(0, −1)\` dans les deux formes, longueur 1. En 2:1, \`x\` et \`y\` mesurent 1,118 et \`z\` mesure 1${N}: les trois axes ne sont plus raccourcis pareil, et leurs angles ne font plus 120°. Wikipedia la range parmi les projections **dimétriques**${N}: «${N}isometric computer graphics are not necessarily truly isometric${N}».`,
      verif: { commande: COMPARER, attendu: '(?<![\\s\\S])30 deg : X = 0\\.8660, Y = 0\\.5000, longueur 1\\.0000, angle 30\\.000\\n2:1 {4}: X = 1\\.0000, Y = 0\\.5000, longueur 1\\.1180, angle 26\\.565\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Laquelle prendre${N}? La page ne tranche pas. La forme à 30° est isométrique au sens de la définition${N}; le 2:1 a une pente de 1/2 (sur un bord de la grille, des marches de deux pixels) et se calcule sans \`cos\`, mais il faut savoir dire en soutenance pourquoi ce n'est pas, au sens strict, ce que demande le sujet. Ce qui compte${N}: connaître ton choix, ses angles, et pouvoir les montrer sur un point.`,
    },

    { type: 'titre', id: 'altitude', texte: 'L\'altitude' },
    {
      type: 'texte',
      texte: `Dans la carte, \`z\` monte. Sur l'écran MiniLibX, \`Y\` descend. Pour qu'un sommet soit dessiné **au-dessus** de sa base, son \`Y\` doit être plus petit. Avant de lancer${N}: vers le haut de l'écran, c'est \`+ z\` ou \`− z\`${N}? Ce \`awk\` essaie les deux sur **un** point, \`(0, 0, -10)\`, un creux de 10 sous l'origine.`,
    },
    {
      type: 'prediction',
      id: 'signe-altitude',
      terminal: 'bash',
      commande: ALTITUDE,
      placeholder: 'Y avec chaque signe, et lequel met le creux sous l\'origine',
      sortie: 'Y avec - z : 10\nY avec + z : -10',
      surligner: ['Y avec - z : 10'],
      explication: `Avec \`− z\`, le creux tombe en \`Y = 10\`, **sous** l'origine${N}: c'est bien un creux, la valeur annoncée par la page précédente. Avec \`+ z\`, il remonte en \`Y = −10\`${N}: toute la carte est retournée, les montagnes en creux et les creux en montagnes. Si ton dessin a l'air «${N}à l'envers${N}», regarde ce signe avant le reste.`,
      verif: { commande: ALTITUDE, attendu: '(?<![\\s\\S])Y avec - z : 10\\nY avec \\+ z : -10\\s*(?![\\s\\S])' },
    },
    {
      type: 'texte',
      texte: `Reste le **facteur**. Dans la forme à 30°, \`z\` passe tel quel dans \`Y\`. Sur \`42.fdf\` (altitudes de 0 à 10, 19 × 11 points), ça se lit. Sur \`t1.fdf\` (200 × 200 points, altitudes jusqu'à 252), la carte projetée fait environ \`(199 + 199) × 0,866 ≈ 345\` unités de large, et son sommet monte de 252${N}: une aiguille. Sur \`10-70.fdf\`, les altitudes vont de -67 à 69 pour 10 × 10 points. Le sujet ne fixe rien${N}; quelques questions, sans réponse imposée${N}:`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Fixe ou calculé', texte: `Un même facteur pour toutes les cartes, ou un facteur calculé d'après la carte (sa largeur, son altitude la plus grande)${N}? \`42.fdf\` et \`t1.fdf\` doivent-elles avoir le même relief à l'œil${N}?` },
        { titre: 'Négatifs', texte: `Ton facteur garde-t-il le signe des altitudes${N}? Sur \`10-70.fdf\`, les creux restent-ils des creux${N}?` },
        { titre: 'Plat', texte: `Une carte où toutes les altitudes valent 0, ou un facteur de 0${N}: à quoi ressemble le dessin${N}? Et ton calcul de facteur, divise-t-il par l'altitude la plus grande${N}?` },
      ],
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Cette page ne projette qu'**un** point à la fois, à la main ou par un programme jouet. Appliquer la formule à toute la carte, ranger les résultats ou les recalculer, c'est ton programme${N}; [Tracer un segment](/comprendre/fdf/tracer-un-segment) relie ensuite deux points projetés, et [Bonus${N}: transformations](/comprendre/fdf/bonus-transformations) revient sur les autres projections.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'coins', texte: 'Les coins de 42.fdf' },
    {
      type: 'texte',
      texte: `[Repères et coordonnées](/comprendre/fdf/reperes-et-coordonnees) t'a demandé de faire tenir \`42.fdf\` dans une fenêtre${N}; après projection, son étendue n'est plus la même. Ses quatre coins sont \`(0, 0, 0)\`, \`(18, 0, 0)\`, \`(0, 10, 0)\` et \`(18, 10, 0)\`. Projette-les sur papier avec la forme à 30°, sans échelle ni décalage.`,
    },
    {
      type: 'texte',
      texte: `Tu dois trouver \`(0${N}; 0)\`, \`(15,59${N}; 9)\`, \`(−8,66${N}; 5)\` et \`(6,93${N}; 14)\`. La largeur projetée va de −8,66 à 15,59, environ 24,25 unités${N}; la hauteur, de 0 à 14, avant toute altitude. Vérifie le quatrième coin avec le programme jouet${N}:`,
    },
    {
      type: 'prediction',
      id: 'coin-essai',
      terminal: 'bash',
      commande: COIN_ESSAI,
      placeholder: 'Les deux sommes, puis X et Y du coin (18, 10, 0)',
      sortie: 'x - y = 8, x + y = 28\nX = 6.9282, Y = 14.0000',
      surligner: ['X = 6.9282, Y = 14.0000'],
      explication: `\`x − y = 8\`, \`x + y = 28\`, \`X = 8 × 0,8660 = 6,928\`, \`Y = 28 × 0,5 = 14\`. Ce coin, en bas de la carte, a le plus grand \`Y\` des quatre${N}: il est en bas de l'écran. Reprends maintenant les questions d'échelle de la page précédente avec ces 24,25 × 14 unités${N}: et avec les altitudes, de combien la hauteur grandit-elle${N}?`,
      verif: { commande: COIN_ESSAI, attendu: '(?<![\\s\\S])x - y = 8, x \\+ y = 28\\nX = 6\\.9282, Y = 14\\.0000\\s*(?![\\s\\S])' },
    },

    { type: 'titre', id: 'point-sureleve', texte: 'Un point surélevé' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'À plat', texte: `Sur une carte de 4 × 4, projette à la main \`(1, 1, 0)\` avec la forme à 30°.` },
        { titre: 'Surélevé', texte: `Même point avec une altitude de 10${N}: \`(1, 1, 10)\`. Où est-il par rapport au premier${N}? Tu dois trouver \`(0${N}; 1)\` puis \`(0${N}; −9)\`${N}: même \`X\`, 10 unités plus haut à l'écran.` },
        { titre: 'Avec ton facteur', texte: `Refais le second avec le facteur d'altitude que tu as choisi. Le point reste-t-il à la verticale du premier${N}? Pourquoi${N}?` },
      ],
    },

    { type: 'titre', id: 'deux-un-a-la-main', texte: 'Le 2:1, à la main' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Le pas en y', texte: `Projette \`(0, 1, 0)\` avec \`X = x − y\`, \`Y = (x + y) / 2 − z\`. Calcule sa longueur. Tu dois trouver \`(−1${N}; 0,5)\` et 1,118.` },
        { titre: 'Les angles', texte: `Entre le pas en \`x\` (26,565° sous l'horizontale, vers la droite) et le pas en \`y\`, quel angle${N}? Entre le pas en \`x\` et le pas en \`z\`${N}? Font-ils 120°${N}?` },
        { titre: 'Le coin', texte: `Projette \`(0, 10, 0)\` en 2:1 et compare avec \`(−8,66${N}; 5)\`. La carte est-elle plus large ou plus étroite${N}?` },
      ],
    },

    { type: 'titre', id: 'tes-choix', texte: 'Tes choix, par écrit' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'La forme', texte: `30°, version «${N}exacte${N}», 2:1 ou autre${N}: écris tes six coefficients, et la trace d'un pas en \`x\` qui prouve tes angles.` },
        { titre: 'L\'altitude', texte: `Ton signe, ton facteur, et ce qu'ils donnent sur \`t1.fdf\` et \`10-70.fdf\`.` },
        { titre: 'L\'angle en radians', texte: `D'où vient ta constante π${N}: \`M_PI\`, ou une valeur à toi${N}? Compile ton projet avec \`-std=c99\` une fois, pour savoir.` },
      ],
    },
  ],
  verifie: [
    {
      question: `En projection isométrique, quel angle font deux axes à l'écran${N}?`,
      options: [`90°`, `120°`, `30°`],
      bonne: 1,
      explication: `Les trois axes, raccourcis pareil, font 120° deux à deux. Les 30° sont l'angle des axes \`x\` et \`y\` avec l'horizontale.`,
      revoir: 'trois-points',
    },
    {
      question: `Avec \`X = (x − y)·cos 30°\` et \`Y = (x + y)·sin 30° − z\`, où tombe \`(0, 0, 1)\`${N}?`,
      options: [
        `\`(0, −1)\`${N}: droit vers le haut`,
        `\`(0, 1)\`${N}: droit vers le bas`,
        `\`(0,866, 0,5)\``,
      ],
      bonne: 0,
      explication: `\`x − y\` et \`x + y\` valent 0, il reste \`Y = −1\`. Sur l'écran, \`Y\` plus petit veut dire plus haut.`,
      revoir: 'trois-points',
    },
    {
      question: `\`X = x − y\`, \`Y = (x + y) / 2 − z\` est-elle une projection isométrique${N}?`,
      options: [
        `Oui${N}: c'est celle des jeux vidéo`,
        `Oui, si l'altitude est nulle`,
        `Non${N}: \`x\` et \`y\` mesurent 1,118 et \`z\` mesure 1, à 26,565° de l'horizontale`,
      ],
      bonne: 2,
      explication: `Les axes ne sont pas raccourcis pareil et ne font pas 120°${N}: c'est une projection dimétrique. Elle peut se défendre, à condition de le savoir.`,
      revoir: 'vraie-ou-2-1',
    },
    {
      question: `En C, \`cos(30)\` vaut-il 0,866${N}?`,
      options: [
        `Oui`,
        `Non${N}: 30 est lu en radians, il vaut 0,1543`,
        `Non${N}: le compilateur refuse un entier`,
      ],
      bonne: 1,
      explication: `\`cos\` prend des radians. 30° s'écrivent \`M_PI / 6\` ou \`30 * M_PI / 180\`.`,
      revoir: 'radians',
    },
    {
      question: `Compilé avec \`-std=c99\`, un fichier qui utilise \`M_PI\`${N}:`,
      options: [
        `échoue sur \`'M_PI' undeclared\`${N}: ce n'est pas du C standard`,
        `compile${N}: \`M_PI\` est dans \`math.h\` depuis C89`,
        `compile, mais seulement avec \`-lm\``,
      ],
      bonne: 0,
      explication: `\`M_PI\` est une extension POSIX et GNU. Le \`cc\` par défaut la fournit, \`-std=c99\` la retire.`,
      revoir: 'radians',
    },
  ],
  defi: `Ton correcteur te demande d'ajouter une touche qui double le relief, ou de faire pivoter la vue de 45° de plus autour de la verticale. Fais l'un des deux, sans IA, et chronomètre-toi. Sur \`42.fdf\`, le coin \`(0, 0)\` est-il toujours là où tu l'attendais${N}?`,
  precedent: { slug: 'reperes-et-coordonnees', titre: 'Repères et coordonnées' },
  suivant: { slug: 'tracer-un-segment', titre: 'Tracer un segment' },
}
