// Page « Tracer un segment » : matiere dans docs/ressources/fdf-carte.md, concept 6, §2.3 (pente quand dx vaut 0, double vers int), §5.B.5 et §5.B.6, annexe A (t2.sh, division.c).
// Les sorties sont celles de l'image amd64 du banc so_long (gcc 11.4, glibc 2.35) ; chaque `verif` est rejouee par `bash --posix -c` (npm run docs:verifier).
// Regle anti-corrigé (carte §5, relecture stricte) : DDA et Bresenham sont donnes par leur IDEE (avancer d'un pixel sur l'axe le plus long ; position ideale
// arrondie, ou ecart suivi en entiers), puis par une trace a la main de (0, 0) a (5, 2), un pas par etape, ou chaque ecart est recalcule depuis la droite
// ideale (jamais une regle de mise a jour). Aucun algorithme ecrit : ni C, ni pseudo-code, ni prose pas a pas, ni forme entiere, aucune boucle.
// Les outils de verification ne contiennent pas l'algorithme (relecture, C1) : chaque `awk` calcule la hauteur ideale d'UNE colonne d'UN segment, pente
// ecrite en dur, sans arrondi (modele : t2.sh) ; le C jouet `arrondi` arrondit UNE valeur litterale (round, rint), sans notion de segment. Le C jouet `pente`
// divise dy par dx une fois, en double puis en int (dx = 0 : inf, puis SIGFPE sur le banc, exit 136). Les pieges (ligne raide, dx = 0, droite a gauche,
// egalites) sont des questions sur des cas chiffres ; la ligne raide ne dit pas comment s'y prendre. Pas de lien vers Wikipedia Bresenham/DDA ni Red Blob
// Games (§5.B.6), pas de reference bibliographique (relecture, M1).
import type { DocsPage } from '../../../partage/docs.js'

const N = ' ' // espace insecable avant : ; ? ! » et apres «

const TRACE = `awk 'BEGIN { x = 2; printf "x=%d y=%.2f\\n", x, x * 2 / 5 }'`
const RAIDE_X = `awk 'BEGIN { x = 1; printf "x=%d y=%.2f\\n", x, x * 5 / 2 }'`
const SENS = `awk 'BEGIN { x = 2; printf "x=%d y=%.2f\\n", x, 2 + 0.4 * (x - 5) }'`
const RAIDE_ESSAI = `awk 'BEGIN { y = 3; printf "y=%d x=%.2f\\n", y, y * 2 / 5 }'`
const MONTE_ESSAI = `awk 'BEGIN { x = 2; printf "x=%d y=%.2f\\n", x, 4 - 0.6 * x }'`

const SOURCE_ARRONDI = `cd "$(mktemp -d)" && cat > a.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>
#include <math.h>

int	main(int argc, char **argv)
{
	double	v;

	if (argc != 2)
		return (1);
	v = atof(argv[1]);
	printf("v = %.2f : round %d, rint %d\\n", v, (int)round(v), (int)rint(v));
	return (0);
}
EOF
cc -Wall -Wextra -Werror a.c -lm`

const EGALITE = `${SOURCE_ARRONDI} && ./a.out 0.5`
const EGALITE_ESSAI = `${SOURCE_ARRONDI} && ./a.out 1.5`

const PENTE = `cd "$(mktemp -d)" && cat > p.c <<'EOF'
#include <stdio.h>
#include <stdlib.h>

int	main(int argc, char **argv)
{
	int	dx;
	int	dy;

	if (argc != 5)
		return (1);
	dx = atoi(argv[3]) - atoi(argv[1]);
	dy = atoi(argv[4]) - atoi(argv[2]);
	printf("dx = %d, dy = %d\\n", dx, dy);
	printf("en double : %f\\n", (double)dy / dx);
	fflush(stdout);
	printf("en int : %d\\n", dy / dx);
	return (0);
}
EOF
cc -Wall -Wextra -Werror p.c && ./a.out 3 0 3 4; echo "exit $?"`

const ligne = (attendu: string) => `(?<![\\s\\S])${attendu}\\s*(?![\\s\\S])`

export const tracerUnSegment: DocsPage = {
  projet: 'fdf',
  slug: 'tracer-un-segment',
  titre: 'Tracer un segment',
  intro: `Après cette page, tu sauras pourquoi un segment, sur un écran, devient une suite de pixels, l'idée commune à DDA et à Bresenham (un pixel à la fois sur l'axe le plus long), ce qui les distingue, et tu auras tracé à la main les six pixels d'un segment de cinq de large. Tu sauras aussi reconnaître quatre pièges${N}: la ligne raide, \`dx = 0\`, le segment parcouru de droite à gauche, et la position idéale qui tombe pile entre deux pixels. La page ne donne aucun algorithme${N}: ni boucle, ni pseudo-code. Ta fonction de tracé, c'est toi qui l'écris.`,
  duree: '15 min avec les tests',
  prerequis: { slug: 'projection-isometrique', titre: 'La projection isométrique' },
  mans: ['man 3 round', 'man 3 rint'],
  comprendre: [
    { type: 'titre', id: 'sujet', texte: 'Ce que dit le sujet' },
    {
      type: 'texte',
      texte: `Le sujet décrit le fil de fer comme des points «${N}(x, y, z)${N}» reliés «${N}thanks to line segments (edges)${N}». Il ne dit pas comment tracer un segment, et n'impose aucun algorithme. Une fois projetés, deux points voisins de la carte deviennent deux pixels, \`(x0, y0)\` et \`(x1, y1)\`${N}: il reste à allumer les pixels **entre** les deux.`,
    },
    {
      type: 'texte',
      texte: `Un écran est une grille. La droite idéale qui relie deux pixels passe presque toujours **entre** les pixels${N}: on ne peut pas l'allumer telle quelle. Tracer un segment, c'est choisir une suite de pixels voisins, chacun le plus près possible de cette droite, sans trou ni pixel en trop. Deux nombres résument le segment${N}: \`dx = x1 − x0\` et \`dy = y1 − y0\`, et leur rapport \`dy / dx\`, la **pente**.`,
    },

    { type: 'titre', id: 'idee', texte: 'Un pixel par colonne' },
    {
      type: 'texte',
      texte: `L'idée commune aux méthodes classiques${N}: avancer d'**un pixel à la fois sur l'axe le plus long**. Pour un segment plus large que haut (\`|dx| ≥ |dy|\`), chaque colonne entre \`x0\` et \`x1\` reçoit exactement un pixel. Dans une colonne, la droite idéale passe à une hauteur qui n'est en général pas entière${N}: deux pixels sont candidats, celui juste en dessous et celui juste au-dessus. On garde le plus proche de la droite.`,
    },
    {
      type: 'texte',
      texte: `Toute la différence entre les méthodes est dans la façon de **décider** entre ces deux candidats.`,
    },

    { type: 'titre', id: 'dda-bresenham', texte: 'DDA et Bresenham, deux façons de décider' },
    {
      type: 'texte',
      texte: `**DDA** (digital differential analyzer)${N}: dans chaque colonne, on connaît la hauteur idéale de la droite, un nombre à virgule, et on l'**arrondit**. La décision est un arrondi${N}; elle demande des \`double\`, et une règle d'arrondi.`,
    },
    {
      type: 'texte',
      texte: `**Bresenham** (du nom de Jack Bresenham, qui l'a publié en 1965)${N}: au lieu de recalculer la hauteur idéale, on garde d'une colonne à l'autre l'**écart** entre le pixel allumé et la droite, et c'est cet écart qui dit s'il faut changer de ligne. L'intérêt${N}: la même décision se prend avec des **entiers** seulement, sans \`double\` ni arrondi. Comment tenir cet écart en entiers, c'est la part du travail que cette page te laisse.`,
    },
    {
      type: 'texte',
      texte: `Sur un même segment, les deux choisissent les **mêmes pixels**, sauf quand la droite passe pile entre deux candidats${N}: là, chacun suit sa règle d'égalité (section «${N}Pile entre deux pixels${N}»). Le sujet n'impose ni l'une ni l'autre${N}; en soutenance, on te demandera surtout d'expliquer la tienne.`,
    },

    { type: 'titre', id: 'trace', texte: 'Six pixels, à la main' },
    {
      type: 'texte',
      texte: `Le segment de \`(0, 0)\` à \`(5, 2)\`${N}: \`dx = 5\`, \`dy = 2\`, plus large que haut, on avance en \`x\`. La pente vaut \`2 / 5 = 0,4\`${N}: la hauteur idéale en colonne \`x\` est \`0,4 × x\`. Le pixel \`(0, 0)\` est donné${N}; il reste cinq colonnes, et la dernière est l'extrémité \`(5, 2)\`, donnée elle aussi${N}: **quatre** vrais choix. Sur papier quadrillé, avant de lire${N}: pour chaque colonne, la hauteur idéale, les deux candidats, et lequel est le plus proche. La fin de chaque étape donne l'**écart**${N}: hauteur idéale moins ligne du pixel choisi, recalculé dans chaque colonne depuis la droite.`,
    },
    {
      type: 'etapes',
      etapes: [
        { titre: `x = 1${N}: on reste`, texte: `Hauteur idéale 0,4. Candidats \`y = 0\` (à 0,4) et \`y = 1\` (à 0,6). Pixel \`(1, 0)\`. Écart \`0,4 − 0 = 0,4\`.` },
        { titre: `x = 2${N}: on monte`, texte: `Hauteur idéale 0,8. Candidats \`y = 0\` (à 0,8) et \`y = 1\` (à 0,2). Pixel \`(2, 1)\`. Écart \`0,8 − 1 = −0,2\`${N}: le pixel est passé **de l'autre côté** de la droite.` },
        { titre: `x = 3${N}: on reste`, texte: `Hauteur idéale 1,2. Candidats \`y = 1\` (à 0,2) et \`y = 2\` (à 0,8). Pixel \`(3, 1)\`. Écart \`1,2 − 1 = 0,2\`.` },
        { titre: `x = 4${N}: on monte`, texte: `Hauteur idéale 1,6. Candidats \`y = 1\` (à 0,6) et \`y = 2\` (à 0,4). Pixel \`(4, 2)\`. Écart \`1,6 − 2 = −0,4\`.` },
        { titre: `x = 5${N}: on arrive`, texte: `Hauteur idéale 2, un entier${N}: pixel \`(5, 2)\`, l'extrémité. Écart 0, comme au départ.` },
      ],
    },
    {
      type: 'texte',
      texte: `Les pixels allumés${N}: \`(0, 0)\`, \`(1, 0)\`, \`(2, 1)\`, \`(3, 1)\`, \`(4, 2)\`, \`(5, 2)\`. **Six pixels** pour un segment de 5 de large${N}: un par colonne, les deux extrémités comprises. Chaque pixel choisi est à au plus 0,5 de la droite${N}: c'est ce que veut dire «${N}le plus proche${N}». Ce \`awk\` calcule la hauteur idéale d'**une** colonne, \`x = 2\`, avec la pente de **ce** segment écrite en dur. Il n'arrondit pas et ne trace rien${N}: il vérifie une ligne de ta trace. Colonne 2${N}?`,
    },
    {
      type: 'prediction',
      id: 'colonne-2',
      terminal: 'bash',
      commande: TRACE,
      placeholder: 'La hauteur idéale en x = 2',
      sortie: 'x=2 y=0.80',
      surligner: ['y=0.80'],
      explication: `\`0,4 × 2 = 0,8\`${N}: entre les candidats 0 et 1, le plus proche est 1, d'où le pixel \`(2, 1)\` de la trace. Chaque segment a sa pente${N}: les sections suivantes reprennent le même genre de calcul, un point à la fois, sur d'autres segments.`,
      verif: { commande: TRACE, attendu: ligne('x=2 y=0\\.80') },
    },

    { type: 'titre', id: 'raide', texte: 'Une ligne raide' },
    {
      type: 'texte',
      texte: `Sur une carte en relief, un segment qui monte d'une altitude 0 à 10 est souvent **plus haut que large**. Prends \`(0, 0)\` → \`(2, 5)\`${N}: \`dx = 2\`, \`dy = 5\`. Avant de lancer${N}: si tu avances en \`x\`, combien de pixels allumes-tu, et où tombe le pixel de la colonne 1${N}?`,
    },
    {
      type: 'prediction',
      id: 'raide-en-x',
      terminal: 'bash',
      commande: RAIDE_X,
      placeholder: 'La hauteur idéale en x = 1, et le nombre de pixels',
      sortie: 'x=1 y=2.50',
      surligner: ['y=2.50'],
      explication: `En avançant en \`x\`, il n'y a que trois colonnes${N}: \`x = 0, 1, 2\`, donc **trois pixels**, en \`y = 0\`, \`2\` ou \`3\`, et \`5\`. Le segment couvre pourtant six lignes, de 0 à 5${N}: au moins trois lignes restent vides, ce sont des **trous**. Un pixel par colonne ne suffit plus${N}: il en faut un par **ligne**. Au passage, 2,5 tombe pile entre deux pixels${N}: on y revient plus bas.`,
      verif: { commande: RAIDE_X, attendu: ligne('x=1 y=2\\.50') },
    },
    {
      type: 'texte',
      texte: `D'où «${N}l'axe le plus long${N}»${N}: quand \`|dy| > |dx|\`, c'est sur \`y\` qu'il faut avancer, une ligne à la fois. Comment ton code sait-il sur quel axe avancer, et combien de cas distincts traite-t-il${N}? La trace de ce segment en avançant en \`y\` t'attend dans «${N}Essaie${N}».`,
    },

    { type: 'titre', id: 'dx-zero', texte: '`dx = 0`' },
    {
      type: 'texte',
      texte: `Un segment **vertical**${N}: \`(3, 0)\` → \`(3, 4)\`. Dans la vue isométrique, il est rare${N}; mais une vue de dessus, une rotation, ou un petit zoom qui pose deux points voisins sur la même colonne de pixels en fabriquent. Ce programme jouet calcule une fois \`dy / dx\`, d'abord en \`double\`, puis en \`int\`. Prédis chaque ligne, et le code de sortie.`,
    },
    {
      type: 'prediction',
      id: 'pente-dx-zero',
      terminal: 'bash',
      commande: PENTE,
      placeholder: 'dx et dy, la pente en double, la pente en int, le code de sortie',
      sortie: 'dx = 0, dy = 4\nen double : inf\nexit 136',
      surligner: ['en double : inf', 'exit 136'],
      explication: `En \`double\`, \`4 / 0\` ne plante pas${N}: il vaut \`inf\`, l'infini. Mais tout calcul qui le suit se dégrade${N}: \`inf × 0\` donne \`nan\`, qui n'est plus un nombre, et le convertir en \`int\` n'a pas de sens. En \`int\`, la division par zéro est un comportement indéfini en C${N}; sur le banc (x86-64, Linux), le processeur lève un signal qui **tue** le programme${N}: \`SIGFPE\`, «${N}Floating point exception${N}», code de sortie 136 (128 + 8). La ligne «${N}en int${N}» n'est jamais écrite${N}; le \`fflush\` est là pour que la ligne «${N}en double${N}» sorte avant le crash. Dans un fil de fer, c'est un crash dès le premier segment vertical.`,
      verif: { commande: PENTE, attendu: ligne('dx = 0, dy = 4\\nen double : inf\\n(?:.*Floating point exception.*\\n)?exit 136') },
    },
    {
      type: 'texte',
      texte: `Deux questions pour ta fonction. Un segment vertical est plus haut que large${N}: d'après la section précédente, sur quel axe avances-tu${N}? Ta fonction divise-t-elle encore par \`dx\` dans ce cas${N}? Et un segment d'**un seul point**, \`(3, 2)\` → \`(3, 2)\`, \`dx = dy = 0\`${N}: deux points voisins de la carte projetés sur le même pixel. Combien de pixels doit-il allumer, et ta fonction divise-t-elle par zéro${N}?`,
    },

    { type: 'titre', id: 'sens', texte: 'De droite à gauche' },
    {
      type: 'texte',
      texte: `Rien ne garantit que \`x0 < x1\`. Dans la vue isométrique, la moitié des segments partent vers la gauche${N}: un pas en \`y\` sur la carte part vers le bas à gauche de l'écran. Prends \`(5, 2)\` → \`(0, 0)\`${N}: \`dx = −5\`, \`dy = −2\`. C'est le segment de la trace, parcouru dans l'autre sens. La pente \`dy / dx\` vaut toujours 0,4. La position idéale en colonne 2, calculée depuis l'autre extrémité${N}?`,
    },
    {
      type: 'prediction',
      id: 'droite-a-gauche',
      terminal: 'bash',
      commande: SENS,
      placeholder: 'La hauteur idéale en x = 2, depuis (5, 2)',
      sortie: 'x=2 y=0.80',
      surligner: ['y=0.80'],
      explication: `\`2 + 0,4 × (2 − 5) = 2 − 1,2 = 0,8\`. La même droite, la même hauteur, le même pixel. Le segment doit allumer **les mêmes pixels** dans les deux sens. Mais si ton code suppose que \`x\` augmente, que fait-il quand \`dx\` vaut −5${N}: il trace à l'envers, il ne trace rien, ou il part dans l'autre direction sans s'arrêter${N}? Même question pour \`dy < 0\`, un segment qui monte à l'écran, comme \`(0, 4)\` → \`(5, 1)\`.`,
      verif: { commande: SENS, attendu: ligne('x=2 y=0\\.80') },
    },

    { type: 'titre', id: 'egalites', texte: 'Pile entre deux pixels' },
    {
      type: 'texte',
      texte: `Le segment \`(0, 0)\` → \`(4, 2)\`, pente 0,5. En colonne 1, la hauteur idéale vaut exactement 0,5${N}: les deux candidats, \`y = 0\` et \`y = 1\`, sont à la même distance. Lequel choisir${N}? [Repères et coordonnées](/comprendre/fdf/reperes-et-coordonnees) a montré \`(int)\`, \`round\` et \`floor\`${N}; voici \`rint\`, qui arrondit selon le mode courant${N}: par défaut au plus proche, et à égalité vers l'entier **pair**. La hauteur, à la main${N}: \`1 × 2 / 4 = 0,5\`. Ce programme jouet arrondit **une** valeur passée en argument, sans rien savoir du segment.`,
    },
    {
      type: 'prediction',
      id: 'egalite',
      terminal: 'bash',
      commande: EGALITE,
      placeholder: 'round et rint de 0,5',
      sortie: 'v = 0.50 : round 1, rint 0',
      surligner: ['round 1, rint 0'],
      explication: `\`round\` écarte la demie de zéro${N}: il monte, pixel \`(1, 1)\`. \`rint\` va au pair${N}: il reste, pixel \`(1, 0)\`. Aucun des deux n'est faux${N}: les deux pixels sont aussi proches de la droite. Le dessin diffère d'un pixel. Ce qui compte, c'est que la règle soit **la même partout**, et que tu saches laquelle tu as prise.`,
      verif: { commande: EGALITE, attendu: ligne('v = 0\\.50 : round 1, rint 0') },
    },
    {
      type: 'texte',
      texte: `Deux questions sur ce même segment. Avec \`round\`, la colonne 1 monte${N}; et la colonne 3, où la hauteur idéale vaut 1,5${N}? Le segment est-il symétrique autour de son milieu \`(2, 1)\`${N}? Et avec \`rint\`${N}? Ensuite, le sens${N}: si ta règle d'égalité se formule par rapport au pixel précédent («${N}à égalité, je garde la même ligne${N}»), le segment \`(0, 0)\` → \`(4, 2)\` et le segment \`(4, 2)\` → \`(0, 0)\` allument-ils les mêmes pixels en colonne 1${N}? Fais les deux traces sur papier.`,
    },

    { type: 'titre', id: 'bords', texte: 'Des extrémités hors de la fenêtre' },
    {
      type: 'texte',
      texte: `Avec un zoom ou une translation, une extrémité, ou les deux, peuvent tomber hors de la fenêtre, à des coordonnées négatives ou plus grandes que l'image. Le segment, lui, peut encore la traverser. Chaque pixel calculé doit donc être contrôlé avant d'être écrit${N}: [Pixels dans une image](/comprendre/fdf/pixels-dans-une-image) montre ce que devient un pixel écrit hors de l'image. Et un segment dont les deux extrémités sont à 10${N}000 pixels l'une de l'autre${N}: combien de pixels ta fonction calcule-t-elle, et combien en écrit-elle${N}?`,
    },
    {
      type: 'encadre',
      ton: 'note',
      texte: `Cette page donne l'idée, une trace et des pièges${N}; elle ne donne ni la boucle, ni la règle de mise à jour de l'écart, ni sa forme en entiers. Les programmes jouets calculent **une** hauteur, sur un segment dont la pente est écrite en dur, ou arrondissent **un** nombre${N}: ils vérifient ta trace, ils ne tracent pas. Ta fonction de tracé, avec ses choix (DDA ou Bresenham, règle d'égalité, cas \`dx = 0\`), c'est la tienne, et c'est elle qu'on te demandera d'expliquer.`,
    },
  ],
  essaie: [
    { type: 'titre', id: 'raide-a-la-main', texte: 'La ligne raide, à la main' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'Six lignes', texte: `Sur papier, trace \`(0, 0)\` → \`(2, 5)\` en avançant en \`y\`${N}: pour \`y = 1\` à \`4\`, la position de la droite sur cette ligne, les deux candidats, le plus proche, et l'écart.` },
        { titre: 'Le compte', texte: `Combien de pixels en tout, extrémités comprises${N}? Combien en avançant en \`x\`${N}? Tu dois trouver 6 contre 3.` },
      ],
    },
    {
      type: 'prediction',
      id: 'raide-essai',
      terminal: 'bash',
      commande: RAIDE_ESSAI,
      placeholder: 'La position de la droite en y = 3',
      sortie: 'y=3 x=1.20',
      surligner: ['x=1.20'],
      explication: `Pixel \`(1, 3)\`, écart \`1,2 − 1 = 0,2\`. Les six pixels${N}: \`(0, 0)\`, \`(0, 1)\`, \`(1, 2)\`, \`(1, 3)\`, \`(2, 4)\`, \`(2, 5)\`. Compare-les aux six pixels de la trace \`(0, 0)\` → \`(5, 2)\`${N}: que remarques-tu, et ton code en tire-t-il parti${N}?`,
      verif: { commande: RAIDE_ESSAI, attendu: ligne('y=3 x=1\\.20') },
    },

    { type: 'titre', id: 'qui-monte', texte: 'Un segment qui monte à l\'écran' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'La trace', texte: `\`(0, 4)\` → \`(5, 1)\`${N}: \`dx = 5\`, \`dy = −3\`. Plus large que haut, on avance en \`x\`. Pour \`x = 1\` à \`4\`, la hauteur idéale \`4 − 0,6 × x\`, les deux candidats, le pixel choisi. Sur l'écran, \`Y\` diminue${N}: le segment monte vers la droite.` },
        { titre: 'Le résultat', texte: `Tu dois trouver \`(0, 4)\`, \`(1, 3)\`, \`(2, 3)\`, \`(3, 2)\`, \`(4, 2)\`, \`(5, 1)\`. Vérifie la colonne 2 avec ce \`awk\`, qui a la pente de ce segment en dur.` },
      ],
    },
    {
      type: 'prediction',
      id: 'qui-monte-essai',
      terminal: 'bash',
      commande: MONTE_ESSAI,
      placeholder: 'La hauteur idéale en x = 2',
      sortie: 'x=2 y=2.80',
      surligner: ['y=2.80'],
      explication: `\`4 − 0,6 × 2 = 2,8\`${N}: pixel \`(2, 3)\`, écart \`2,8 − 3 = −0,2\`. Ici, «${N}changer de ligne${N}» veut dire **diminuer** \`y\` d'un cran${N}: ta fonction gère-t-elle ce sens-là autant que l'autre${N}?`,
      verif: { commande: MONTE_ESSAI, attendu: ligne('x=2 y=2\\.80') },
    },

    { type: 'titre', id: 'egalite-a-la-main', texte: 'L\'égalité, jusqu\'au bout' },
    {
      type: 'texte',
      texte: `Reprends \`(0, 0)\` → \`(4, 2)\`. Écris les cinq pixels avec \`round\`, puis avec \`rint\`. Avant de lancer, la colonne 3, où la hauteur vaut \`3 × 2 / 4 = 1,5\`${N}:`,
    },
    {
      type: 'prediction',
      id: 'egalite-essai',
      terminal: 'bash',
      commande: EGALITE_ESSAI,
      placeholder: 'round et rint de 1,5',
      sortie: 'v = 1.50 : round 2, rint 2',
      surligner: ['round 2, rint 2'],
      explication: `1,5${N}: \`round\` monte à 2, \`rint\` aussi, parce que 2 est pair. Avec \`round\`${N}: \`(0, 0)\`, \`(1, 1)\`, \`(2, 1)\`, \`(3, 2)\`, \`(4, 2)\`${N}: une marche d'un pixel, puis deux de deux, le segment n'est pas symétrique. Avec \`rint\`${N}: \`(0, 0)\`, \`(1, 0)\`, \`(2, 1)\`, \`(3, 2)\`, \`(4, 2)\`${N}: deux, un, deux, symétrique autour de \`(2, 1)\`. Les deux sont corrects${N}; lequel préfères-tu à l'œil, et que choisirait Bresenham avec ta règle d'égalité${N}?`,
      verif: { commande: EGALITE_ESSAI, attendu: ligne('v = 1\\.50 : round 2, rint 2') },
    },

    { type: 'titre', id: 'tes-choix', texte: 'Tes choix, par écrit' },
    {
      type: 'etapes',
      etapes: [
        { titre: 'La méthode', texte: `DDA ou Bresenham, en une phrase avec ta raison. Si DDA${N}: quel arrondi, et pourquoi${N}? Si Bresenham${N}: que représente ton écart, en entiers${N}?` },
        { titre: 'Les cas', texte: `Écris la liste des cas que ta fonction distingue (plus large que haut, plus haut que large, \`dx\` ou \`dy\` négatif, \`dx = 0\`, un seul point), et pour chacun le segment chiffré qui le teste.` },
        { titre: 'Les égalités', texte: `Ta règle quand la droite passe pile entre deux pixels${N}; et la preuve sur papier que \`(0, 0)\` → \`(4, 2)\` et \`(4, 2)\` → \`(0, 0)\` donnent, ou non, les mêmes pixels.` },
      ],
    },
  ],
  verifie: [
    {
      question: `Segment de \`(0, 0)\` à \`(5, 2)\`${N}: combien de pixels sont allumés, extrémités comprises${N}?`,
      options: [`5`, `6`, `7`],
      bonne: 1,
      explication: `On avance en \`x\`, un pixel par colonne, de 0 à 5${N}: six colonnes, six pixels.`,
      revoir: 'trace',
    },
    {
      question: `Segment de \`(0, 0)\` à \`(2, 5)\`, en avançant en \`x\`${N}: que se passe-t-il${N}?`,
      options: [
        `Rien de spécial${N}: six pixels`,
        `Des trous${N}: trois pixels pour six lignes`,
        `Un crash${N}: la pente dépasse 1`,
      ],
      bonne: 1,
      explication: `Trois colonnes, donc trois pixels, sur un segment haut de six lignes. Quand \`|dy| > |dx|\`, il faut avancer en \`y\`.`,
      revoir: 'raide',
    },
    {
      question: `\`dy / dx\` en \`int\`, avec \`dx = 0\`${N}:`,
      options: [
        `vaut 0`,
        `vaut \`inf\``,
        `tue le programme sur le banc${N}: \`SIGFPE\`, code de sortie 136`,
      ],
      bonne: 2,
      explication: `La division entière par zéro déclenche \`SIGFPE\`. En \`double\`, on obtient \`inf\`, qui ne plante pas mais empoisonne la suite du calcul.`,
      revoir: 'dx-zero',
    },
    {
      question: `Segment de \`(0, 0)\` à \`(4, 2)\`${N}: en colonne 1, la hauteur idéale vaut exactement 0,5. Quel pixel${N}?`,
      options: [
        `\`(1, 1)\`, seul correct`,
        `\`(1, 0)\`, seul correct`,
        `L'un ou l'autre${N}: ils sont à égale distance, il faut une règle et s'y tenir`,
      ],
      bonne: 2,
      explication: `\`round\` donne 1, \`rint\` donne 0. Les deux pixels sont aussi proches de la droite${N}; le dessin change d'un pixel, la règle doit être la même partout.`,
      revoir: 'egalites',
    },
    {
      question: `Qu'est-ce qui distingue Bresenham de DDA${N}?`,
      options: [
        `Bresenham suit l'écart à la droite et décide avec des entiers${N}; DDA arrondit une position calculée en \`double\``,
        `Bresenham allume deux pixels par colonne`,
        `DDA ne sait pas tracer les lignes raides`,
      ],
      bonne: 0,
      explication: `Les deux avancent d'un pixel sur l'axe le plus long et choisissent les mêmes pixels, sauf aux égalités. Seule la façon de décider change.`,
      revoir: 'dda-bresenham',
    },
  ],
  defi: `Ton correcteur te demande de dessiner les segments en pointillés (un pixel sur deux), ou seulement les segments horizontaux de la carte. Fais l'un des deux, sans IA, et chronomètre-toi. Sur un segment raide, tes pointillés gardent-ils le même espacement${N}?`,
  precedent: { slug: 'projection-isometrique', titre: 'La projection isométrique' },
  suivant: { slug: 'pixels-dans-une-image', titre: 'Pixels dans une image' },
}
